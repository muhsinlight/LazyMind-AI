import { Injectable, Inject, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { and, lt, gte, lte, eq, sql, count, sum, min, max } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';


@Injectable()
export class DataRollupService {
  private readonly logger = new Logger(DataRollupService.name);

  private readonly RAW_RETENTION_DAYS = 30;

  private readonly ROLLUP_LOOKBACK_DAYS = 2;

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
  ) { }


  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async runDailyRollup() {
    this.logger.log('🔄 Starting daily activity rollup...');

    try {
      const now = new Date();
      const lookbackStart = new Date(now);
      lookbackStart.setDate(lookbackStart.getDate() - this.ROLLUP_LOOKBACK_DAYS);
      lookbackStart.setHours(0, 0, 0, 0);

      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);

      const rolledUpCount = await this.rollupDateRange(lookbackStart, todayStart);

      this.logger.log(
        `✅ Daily rollup complete. ${rolledUpCount} summary rows upserted.`,
      );
    } catch (err) {
      this.logger.error('❌ Daily rollup failed:', err);
    }
  }


  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async runDataPruning() {
    this.logger.log('🗑️ Starting data pruning...');

    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.RAW_RETENTION_DAYS);
      cutoffDate.setHours(0, 0, 0, 0);

      const [rollupCheck] = await this.db
        .select({ total: count() })
        .from(schema.dailyActivitySummaries)
        .where(lt(schema.dailyActivitySummaries.date, cutoffDate));

      if (rollupCheck.total === 0) {
        this.logger.warn(
          '⚠️ No rollup summaries found before cutoff date. Skipping pruning to prevent data loss.',
        );
        return;
      }

      const result = await this.db
        .delete(schema.activities)
        .where(lt(schema.activities.startTime, cutoffDate))
        .returning({ id: schema.activities.id });

      this.logger.log(
        `✅ Data pruning complete. ${result.length} raw activity rows deleted (older than ${this.RAW_RETENTION_DAYS} days).`,
      );
    } catch (err) {
      this.logger.error('❌ Data pruning failed:', err);
    }
  }

  /**
   * Rollup raw activities for a given date range into daily summaries.
   *
   * Uses a single SQL aggregation query grouped by (userId, date, appName)
   * and performs UPSERT into daily_activity_summaries.
   *
   * @param startDate - Start of the rollup range (inclusive)
   * @param endDate - End of the rollup range (exclusive, typically today at 00:00)
   * @returns Number of summary rows upserted
   */
  async rollupDateRange(startDate: Date, endDate: Date): Promise<number> {
    const aggregated = await this.db
      .select({
        userId: schema.activities.userId,
        date: sql<Date>`date_trunc('day', ${schema.activities.startTime})`.as('summary_date'),
        appName: schema.activities.appName,
        category: schema.activities.category,
        totalDuration: sum(schema.activities.duration).mapWith(Number),
        sessionCount: count(),
        firstSeen: min(schema.activities.startTime),
        lastSeen: max(schema.activities.startTime),
      })
      .from(schema.activities)
      .where(
        and(
          gte(schema.activities.startTime, startDate),
          lt(schema.activities.startTime, endDate),
        ),
      )
      .groupBy(
        schema.activities.userId,
        sql`date_trunc('day', ${schema.activities.startTime})`,
        schema.activities.appName,
        schema.activities.category,
      );

    if (aggregated.length === 0) {
      this.logger.log('ℹ️ No raw activities found in date range for rollup.');
      return 0;
    }

    // UPSERT each aggregated row into daily_activity_summaries
    let upsertedCount = 0;

    for (const row of aggregated) {
      await this.db
        .insert(schema.dailyActivitySummaries)
        .values({
          userId: row.userId,
          date: row.date,
          appName: row.appName,
          category: row.category,
          totalDuration: row.totalDuration || 0,
          sessionCount: row.sessionCount,
          firstSeen: row.firstSeen,
          lastSeen: row.lastSeen,
        })
        .onConflictDoUpdate({
          target: [
            schema.dailyActivitySummaries.userId,
            schema.dailyActivitySummaries.date,
            schema.dailyActivitySummaries.appName,
          ],
          set: {
            totalDuration: sql`EXCLUDED.total_duration`,
            sessionCount: sql`EXCLUDED.session_count`,
            category: sql`EXCLUDED.category`,
            firstSeen: sql`EXCLUDED.first_seen`,
            lastSeen: sql`EXCLUDED.last_seen`,
          },
        });

      upsertedCount++;
    }

    return upsertedCount;
  }

  /**
   * Manual rollup trigger (for admin/debugging).
   * Rolls up all activities from a specific number of days ago until today.
   */
  async manualRollup(daysBack: number): Promise<{ rolledUp: number; message: string }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);

    const rolledUp = await this.rollupDateRange(startDate, endDate);

    return {
      rolledUp,
      message: `Rolled up activities from last ${daysBack} days into ${rolledUp} summary rows.`,
    };
  }
}
