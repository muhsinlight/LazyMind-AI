import { Injectable, HttpStatus, Inject } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq, and, gte, lte, sql, desc, sum, count } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  CreateActivityDto,
  BatchCreateActivityDto,
  QueryActivityDto,
  ActivityResponseDto,
} from './dto/index.js';
import { AppException } from '../../common/index.js';
import { CategoriesService } from '../categories/categories.service.js';

@Injectable()
export class ActivitiesService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
    private readonly categoriesService: CategoriesService,
  ) {}

  async create(userId: string, dto: CreateActivityDto) {
    let category = dto.category || null;
    if (!category) {
      category = await this.categoriesService.categorize(dto.appName, dto.windowTitle);
    }

    const [activity] = await this.db
      .insert(schema.activities)
      .values({
        userId,
        appName: dto.appName,
        windowTitle: dto.windowTitle,
        category,
        startTime: new Date(dto.startTime),
        endTime: dto.endTime ? new Date(dto.endTime) : null,
        duration: dto.duration,
      })
      .returning();

    return plainToInstance(ActivityResponseDto, activity, {
      excludeExtraneousValues: true,
    });
  }

  async createBatch(userId: string, dto: BatchCreateActivityDto) {
    const values = await Promise.all(
      dto.activities.map(async (a) => {
        let category = a.category || null;
        if (!category) {
          category = await this.categoriesService.categorize(a.appName, a.windowTitle);
        }
        return {
          userId,
          appName: a.appName,
          windowTitle: a.windowTitle,
          category,
          startTime: new Date(a.startTime),
          endTime: a.endTime ? new Date(a.endTime) : null,
          duration: a.duration,
        };
      })
    );

    const inserted = await this.db
      .insert(schema.activities)
      .values(values)
      .returning();

    return {
      count: inserted.length,
      activities: plainToInstance(ActivityResponseDto, inserted, {
        excludeExtraneousValues: true,
      }),
    };
  }

  async findAll(userId: string, query: QueryActivityDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(schema.activities.userId, userId)];

    if (query.startDate) {
      conditions.push(
        gte(schema.activities.startTime, new Date(query.startDate)),
      );
    }
    if (query.endDate) {
      conditions.push(
        lte(schema.activities.startTime, new Date(query.endDate)),
      );
    }
    if (query.category) {
      conditions.push(eq(schema.activities.category, query.category));
    }
    if (query.appName) {
      conditions.push(eq(schema.activities.appName, query.appName));
    }

    const whereClause = and(...conditions);

    const [{ total }] = await this.db
      .select({ total: count() })
      .from(schema.activities)
      .where(whereClause);

    const items = await this.db
      .select()
      .from(schema.activities)
      .where(whereClause)
      .orderBy(desc(schema.activities.startTime))
      .limit(limit)
      .offset(offset);

    const totalPages = Math.ceil(total / limit);

    return {
      items: plainToInstance(ActivityResponseDto, items, {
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

  async getSummary(userId: string, startDate: string, endDate: string) {
    const conditions = [
      eq(schema.activities.userId, userId),
      gte(schema.activities.startTime, new Date(startDate)),
      lte(schema.activities.startTime, new Date(endDate)),
    ];

    const categoryBreakdown = await this.db
      .select({
        category: schema.activities.category,
        totalDuration: sum(schema.activities.duration).mapWith(Number),
        activityCount: count(),
      })
      .from(schema.activities)
      .where(and(...conditions))
      .groupBy(schema.activities.category);

    const appBreakdown = await this.db
      .select({
        appName: schema.activities.appName,
        totalDuration: sum(schema.activities.duration).mapWith(Number),
        activityCount: count(),
      })
      .from(schema.activities)
      .where(and(...conditions))
      .groupBy(schema.activities.appName)
      .orderBy(sql`sum(${schema.activities.duration}) DESC`)
      .limit(10);

    const [totals] = await this.db
      .select({
        totalDuration: sum(schema.activities.duration).mapWith(Number),
        totalActivities: count(),
      })
      .from(schema.activities)
      .where(and(...conditions));

    return {
      period: { startDate, endDate },
      totalDuration: totals.totalDuration || 0,
      totalActivities: totals.totalActivities || 0,
      categoryBreakdown,
      appBreakdown,
    };
  }

  async findOne(userId: string, id: string) {
    const activity = await this.db.query.activities.findFirst({
      where: and(
        eq(schema.activities.id, id),
        eq(schema.activities.userId, userId),
      ),
    });

    if (!activity) {
      throw new AppException(
        'Activity not found',
        HttpStatus.NOT_FOUND,
        'activity_not_found',
      );
    }

    return plainToInstance(ActivityResponseDto, activity, {
      excludeExtraneousValues: true,
    });
  }

  async remove(userId: string, id: string) {
    const activity = await this.db.query.activities.findFirst({
      where: and(
        eq(schema.activities.id, id),
        eq(schema.activities.userId, userId),
      ),
    });

    if (!activity) {
      throw new AppException(
        'Activity not found',
        HttpStatus.NOT_FOUND,
        'activity_not_found',
      );
    }

    await this.db.delete(schema.activities).where(eq(schema.activities.id, id));

    return { deleted: true };
  }
}
