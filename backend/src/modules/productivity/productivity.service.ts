import { Injectable, HttpStatus, Inject, Logger } from '@nestjs/common';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq, and, gte, lte, desc, sum } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ScoreResponseDto } from './dto/index.js';
import { AppException, ErrorCode, Mapper } from '../../common/index.js';

// Category weights for productivity scoring
const CATEGORY_WEIGHTS: Record<string, number> = {
  'development': 1.0,
  'geliştirme': 1.0,
  'coding': 1.0,
  'design': 0.9,
  'tasarım': 0.9,
  'research': 0.8,
  'araştırma': 0.8,
  'communication': 0.5,
  'iletişim': 0.5,
  'meeting': 0.4,
  'toplantı': 0.4,
  'browsing': 0.2,
  'gezinme': 0.2,
  'social_media': -0.5,
  'sosyal_medya': -0.5,
  'entertainment': -0.8,
  'eğlence': -0.8,
  'gaming': -1.0,
  'oyun': -1.0,
};

const DEFAULT_WEIGHT = 0.0;

@Injectable()
export class ProductivityService {
  private readonly logger = new Logger(ProductivityService.name);

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async calculateScore(userId: string, dateStr?: string) {
    const targetDate = dateStr ? new Date(dateStr) : new Date();
    const dayStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    // Fetch day's activities
    const activities = await this.db
      .select()
      .from(schema.activities)
      .where(
        and(
          eq(schema.activities.userId, userId),
          gte(schema.activities.startTime, dayStart),
          lte(schema.activities.startTime, dayEnd),
        ),
      );

    if (activities.length === 0) {
      throw new AppException(
        ErrorCode.PRD_NOT_FOUND,
        'Bu tarih için aktivite verisi bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }

    // Calculate weighted score
    let weightedSum = 0;
    let totalDuration = 0;
    const categoryBreakdown: Record<string, { duration: number; weight: number }> = {};

    for (const activity of activities) {
      const cat = (activity.category || 'uncategorized').toLowerCase();
      const weight = CATEGORY_WEIGHTS[cat] ?? DEFAULT_WEIGHT;

      weightedSum += activity.duration * weight;
      totalDuration += activity.duration;

      if (!categoryBreakdown[cat]) {
        categoryBreakdown[cat] = { duration: 0, weight };
      }
      categoryBreakdown[cat].duration += activity.duration;
    }

    // Normalize to 0-100 scale
    // raw range is -1 to +1, map to 0-100
    const rawScore = totalDuration > 0 ? weightedSum / totalDuration : 0;
    const score = Math.round(Math.min(100, Math.max(0, (rawScore + 1) * 50)));

    const breakdown = {
      totalDuration,
      totalActivities: activities.length,
      categories: categoryBreakdown,
      rawScore: parseFloat(rawScore.toFixed(3)),
    };

    // Upsert: insert or update if score for this date already exists
    const existing = await this.db.query.productivityScores.findFirst({
      where: and(
        eq(schema.productivityScores.userId, userId),
        gte(schema.productivityScores.date, dayStart),
        lte(schema.productivityScores.date, dayEnd),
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
      [result] = await this.db.insert(schema.productivityScores).values({
        userId,
        score,
        date: dayStart,
        breakdown,
      }).returning();
    }

    return Mapper.toDto(ScoreResponseDto, result);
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

    return Mapper.toDtoList(ScoreResponseDto, scores);
  }

  async getToday(userId: string) {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const score = await this.db.query.productivityScores.findFirst({
      where: and(
        eq(schema.productivityScores.userId, userId),
        gte(schema.productivityScores.date, dayStart),
        lte(schema.productivityScores.date, dayEnd),
      ),
    });

    if (!score) {
      return { score: null, message: 'Bugün için henüz puan hesaplanmamış' };
    }

    return Mapper.toDto(ScoreResponseDto, score);
  }
}
