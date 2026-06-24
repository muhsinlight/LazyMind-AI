import { Injectable, HttpStatus, Inject } from '@nestjs/common';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq, and, gte, lte, desc, count } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { GenerateReportDto, ReportResponseDto } from './dto/index.js';
import {
  AppException,
  ErrorCode,
  Mapper,
  GeminiService,
} from '../../common/index.js';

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
    const activities = await this.db
      .select()
      .from(schema.activities)
      .where(
        and(
          eq(schema.activities.userId, userId),
          gte(schema.activities.startTime, startDate),
          lte(schema.activities.startTime, endDate),
        ),
      );

    if (activities.length === 0) {
      throw new AppException(
        ErrorCode.RPT_NO_DATA,
        'Bu dönem için aktivite verisi bulunamadı. Rapor oluşturulamaz.',
        HttpStatus.NOT_FOUND,
      );
    }

    // Generate report via Gemini AI
    const aiResult = await this.geminiService.generateReport(
      activities.map((a) => ({
        appName: a.appName,
        windowTitle: a.windowTitle,
        category: a.category,
        duration: a.duration,
        startTime: a.startTime,
      })),
      dto.reportType,
      userName,
    );

    // Save report to DB
    const [report] = await this.db
      .insert(schema.reports)
      .values({
        userId,
        reportType: dto.reportType,
        reportText: aiResult.reportText,
        reportData: aiResult.reportData,
      })
      .returning();

    return Mapper.toDto(ReportResponseDto, report);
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
      items: Mapper.toDtoList(ReportResponseDto, items),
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
        ErrorCode.RPT_NOT_FOUND,
        'Rapor bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }

    return Mapper.toDto(ReportResponseDto, report);
  }
}
