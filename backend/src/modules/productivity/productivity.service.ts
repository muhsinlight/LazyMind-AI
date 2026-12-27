import { Injectable, HttpStatus, Inject, Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq, and, gte, lt, lte, desc, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ScoreResponseDto } from './dto/index.js';
import { AppException } from '../../common/index.js';

@Injectable()
export class ProductivityService {
  private readonly logger = new Logger(ProductivityService.name);

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
  ) { }

  async calculateScore(userId: string, dateStr?: string) {
    const targetDate = dateStr ? new Date(dateStr) : new Date();
    const dayStart = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
    );
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const activities = await this.db
      .select()
      .from(schema.activities)
      .where(
        and(
          eq(schema.activities.userId, userId),
          gte(schema.activities.startTime, dayStart),
          lt(schema.activities.startTime, dayEnd),
        ),
      );

    if (activities.length === 0) {
      throw new AppException(
        'No activity data found for this date',
        HttpStatus.NOT_FOUND,
        'score_not_found',
      );
    }

    const dbDefaults = await this.db
      .select()
      .from(schema.userCategoryWeights)
      .where(sql`${schema.userCategoryWeights.userId} IS NULL`);

    const defaultWeights: Record<string, number> = {};
    for (const w of dbDefaults) {
      defaultWeights[w.category.toLowerCase()] = w.weight;
    }

    const customWeightsList = await this.db
      .select()
      .from(schema.userCategoryWeights)
      .where(eq(schema.userCategoryWeights.userId, userId));

    const customWeights: Record<string, number> = {};
    for (const w of customWeightsList) {
      customWeights[w.category.toLowerCase()] = w.weight;
    }

    let weightedSum = 0;
    let totalDuration = 0;
    const categoryBreakdown: Record<
      string,
      { duration: number; weight: number }
    > = {};

    for (const activity of activities) {
      const cat = (activity.category || 'uncategorized').toLowerCase();
      const weight = customWeights[cat] ?? defaultWeights[cat] ?? 0.0;

      weightedSum += activity.duration * weight;
      totalDuration += activity.duration;

      if (!categoryBreakdown[cat]) {
        categoryBreakdown[cat] = { duration: 0, weight };
      }
      categoryBreakdown[cat].duration += activity.duration;
    }

    const rawScore = totalDuration > 0 ? weightedSum / totalDuration : 0;
    const score = Math.round(Math.min(100, Math.max(0, (rawScore + 1) * 50)));

    const breakdown = {
      totalDuration,
      totalActivities: activities.length,
      categories: categoryBreakdown,
      rawScore: parseFloat(rawScore.toFixed(3)),
    };

    const existing = await this.db.query.productivityScores.findFirst({
      where: and(
        eq(schema.productivityScores.userId, userId),
        gte(schema.productivityScores.date, dayStart),
        lt(schema.productivityScores.date, dayEnd),
      ),
    });

    let result;

    if (existing) {
      [result] = await this.db
        .update(schema.productivityScores)
        .set({ score, breakdown })
        .where(eq(schema.productivityScores.id, existing.id))
        .returning();
    } else {
      [result] = await this.db
        .insert(schema.productivityScores)
        .values({
          userId,
          score,
          date: dayStart,
          breakdown,
        })
        .returning();
    }

    return plainToInstance(ScoreResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  async getHistory(userId: string, startDate: string, endDate: string) {
    const scores = await this.db
      .select()
      .from(schema.productivityScores)
      .where(
        and(
          eq(schema.productivityScores.userId, userId),
          gte(schema.productivityScores.date, new Date(startDate)),
          lte(schema.productivityScores.date, new Date(endDate)),
        ),
      )
      .orderBy(desc(schema.productivityScores.date));

    return plainToInstance(ScoreResponseDto, scores, {
      excludeExtraneousValues: true,
    });
  }

  async getToday(userId: string) {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const score = await this.db.query.productivityScores.findFirst({
      where: and(
        eq(schema.productivityScores.userId, userId),
        gte(schema.productivityScores.date, dayStart),
        lt(schema.productivityScores.date, dayEnd),
      ),
    });

    if (!score) {
      try {
        return await this.calculateScore(userId, dayStart.toISOString());
      } catch {
        return { score: null, message: 'No score has been calculated for today yet' };
      }
    }

    return plainToInstance(ScoreResponseDto, score, {
      excludeExtraneousValues: true,
    });
  }

  async getWeights(userId: string) {
    const dbDefaults = await this.db
      .select()
      .from(schema.userCategoryWeights)
      .where(sql`${schema.userCategoryWeights.userId} IS NULL`);

    const defaultWeights: Record<string, number> = {};
    for (const w of dbDefaults) {
      defaultWeights[w.category.toLowerCase()] = w.weight;
    }

    const customWeightsList = await this.db
      .select()
      .from(schema.userCategoryWeights)
      .where(eq(schema.userCategoryWeights.userId, userId));

    const customWeights: Record<string, number> = {};
    for (const w of customWeightsList) {
      customWeights[w.category.toLowerCase()] = w.weight;
    }

    const mergedWeights: Record<string, { weight: number; isCustom: boolean }> =
      {};

    for (const [cat, defaultWeight] of Object.entries(defaultWeights)) {
      mergedWeights[cat] = {
        weight: customWeights[cat] ?? defaultWeight,
        isCustom: cat in customWeights,
      };
    }

    for (const [cat, customWeight] of Object.entries(customWeights)) {
      if (!(cat in mergedWeights)) {
        mergedWeights[cat] = {
          weight: customWeight,
          isCustom: true,
        };
      }
    }

    return mergedWeights;
  }

  async updateWeights(userId: string, weights: Record<string, number>) {
    const results = [];
    for (const [category, weight] of Object.entries(weights)) {
      const catLower = category.toLowerCase();
      const existing = await this.db.query.userCategoryWeights.findFirst({
        where: and(
          eq(schema.userCategoryWeights.userId, userId),
          eq(schema.userCategoryWeights.category, catLower),
        ),
      });

      let result;
      if (existing) {
        [result] = await this.db
          .update(schema.userCategoryWeights)
          .set({ weight })
          .where(eq(schema.userCategoryWeights.id, existing.id))
          .returning();
      } else {
        [result] = await this.db
          .insert(schema.userCategoryWeights)
          .values({
            userId,
            category: catLower,
            weight,
          })
          .returning();
      }
      results.push(result);
    }
    return { success: true, updatedCount: results.length };
  }
}
