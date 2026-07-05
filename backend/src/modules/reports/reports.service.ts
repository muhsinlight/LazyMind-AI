import { Injectable, HttpStatus, Inject } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq, and, gte, lte, desc, count, lt } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { GenerateReportDto, ReportResponseDto } from './dto/index.js';
import { AppException, GeminiService } from '../../common/index.js';

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
    private readonly geminiService: GeminiService,
  ) {}

  async generate(userId: string, userName: string, dto: GenerateReportDto) {
    const now = new Date();
    let startDate: Date;
    let endDate: Date = now;

    if (dto.startDate && dto.endDate) {
      startDate = new Date(dto.startDate);
      endDate = new Date(dto.endDate);
    } else {
      switch (dto.reportType) {
        case 'daily':
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
          );
          break;
        case 'weekly':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'monthly':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }
    }

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const combined: {
      appName: string;
      windowTitle: string;
      category: string | null;
      duration: number;
      startTime: Date;
    }[] = [];

    if (startDate < todayStart) {
      const summaries = await this.db
        .select()
        .from(schema.dailyActivitySummaries)
        .where(
          and(
            eq(schema.dailyActivitySummaries.userId, userId),
            gte(schema.dailyActivitySummaries.date, startDate),
            lt(schema.dailyActivitySummaries.date, todayStart),
          ),
        );

      combined.push(
        ...summaries.map((s) => ({
          appName: s.appName,
          windowTitle: '',
          category: s.category,
          duration: s.totalDuration,
          startTime: s.date,
        })),
      );
    }

    const rawStart = startDate >= todayStart ? startDate : todayStart;
    const rawActivities = await this.db
      .select()
      .from(schema.activities)
      .where(
        and(
          eq(schema.activities.userId, userId),
          gte(schema.activities.startTime, rawStart),
          lte(schema.activities.startTime, endDate),
        ),
      );

    combined.push(
      ...rawActivities.map((a) => ({
        appName: a.appName,
        windowTitle: a.windowTitle,
        category: a.category,
        duration: a.duration,
        startTime: a.startTime,
      })),
    );

    if (combined.length === 0) {
      throw new AppException(
        'No activity data found for this period. Report cannot be generated.',
        HttpStatus.NOT_FOUND,
        'report_no_data',
      );
    }

    const aiResult = await this.geminiService.generateReport(
      combined,
      dto.reportType,
      userName,
    );

    const categoryBreakdown = this.aggregateCategoryBreakdown(combined);
    const trendData = this.aggregateTrendData(combined, dto.reportType);
    const appBreakdown = this.aggregateAppBreakdown(combined);

    const mergedReportData = {
      ...(aiResult.reportData || {}),
      categoryBreakdown,
      trendData,
      appBreakdown,
    };

    const [report] = await this.db
      .insert(schema.reports)
      .values({
        userId,
        reportType: dto.reportType,
        reportText: aiResult.reportText,
        reportData: mergedReportData,
      })
      .returning();

    return plainToInstance(ReportResponseDto, report, {
      excludeExtraneousValues: true,
    });
  }

  private aggregateCategoryBreakdown(activities: any[]) {
    const catMap = new Map<string, number>();
    for (const a of activities) {
      const cat = a.category || 'Uncategorized';
      catMap.set(cat, (catMap.get(cat) || 0) + a.duration);
    }
    return Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, seconds]) => ({
        name,
        minutes: Math.round(seconds / 60),
      }));
  }

  private aggregateAppBreakdown(activities: any[]) {
    const appMap = new Map<string, { duration: number; category: string | null }>();
    for (const a of activities) {
      const current = appMap.get(a.appName) || { duration: 0, category: a.category };
      appMap.set(a.appName, {
        duration: current.duration + a.duration,
        category: a.category || current.category,
      });
    }
    return Array.from(appMap.entries())
      .sort((a, b) => b[1].duration - a[1].duration)
      .slice(0, 5)
      .map(([name, info]) => ({
        name,
        category: info.category || 'Uncategorized',
        minutes: Math.round(info.duration / 60),
      }));
  }

  private aggregateTrendData(activities: any[], reportType: string) {
    if (reportType === 'daily') {
      const hourMap = new Map<number, number>();
      for (let i = 0; i < 24; i++) hourMap.set(i, 0);

      for (const a of activities) {
        const hour = new Date(a.startTime).getHours();
        hourMap.set(hour, (hourMap.get(hour) || 0) + a.duration);
      }
      return Array.from(hourMap.entries())
        .filter(([h]) => h >= 6 && h <= 23)
        .map(([hour, seconds]) => ({
          label: `${hour.toString().padStart(2, '0')}:00`,
          minutes: Math.round(seconds / 60),
        }));
    } else {
      const dateMap = new Map<string, number>();
      const sorted = [...activities].sort(
        (a, b) => a.startTime.getTime() - b.startTime.getTime(),
      );

      for (const a of sorted) {
        const dateStr = new Date(a.startTime).toLocaleDateString('en-US', {
          day: 'numeric',
          month: 'short',
        });
        dateMap.set(dateStr, (dateMap.get(dateStr) || 0) + a.duration);
      }

      return Array.from(dateMap.entries()).map(([dateStr, seconds]) => ({
        label: dateStr,
        minutes: Math.round(seconds / 60),
      }));
    }
  }

  async findAll(userId: string, reportType?: string, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const conditions = [eq(schema.reports.userId, userId)];
    if (reportType) {
      conditions.push(eq(schema.reports.reportType, reportType));
    }

    const whereClause = and(...conditions);

    const [{ total }] = await this.db
      .select({ total: count() })
      .from(schema.reports)
      .where(whereClause);

    const items = await this.db
      .select()
      .from(schema.reports)
      .where(whereClause)
      .orderBy(desc(schema.reports.createdAt))
      .limit(limit)
      .offset(offset);

    const totalPages = Math.ceil(total / limit);

    return {
      items: plainToInstance(ReportResponseDto, items, {
        excludeExtraneousValues: true,
      }),
      meta: {
        totalItems: total,
        itemCount: items.length,
        itemsPerPage: limit,
        totalPages,
        currentPage: page,
      },
    };
  }

  async findOne(userId: string, id: string) {
    const report = await this.db.query.reports.findFirst({
      where: and(eq(schema.reports.id, id), eq(schema.reports.userId, userId)),
    });

    if (!report) {
      throw new AppException(
        'Report not found',
        HttpStatus.NOT_FOUND,
        'report_not_found',
      );
    }

    return plainToInstance(ReportResponseDto, report, {
      excludeExtraneousValues: true,
    });
  }
}
