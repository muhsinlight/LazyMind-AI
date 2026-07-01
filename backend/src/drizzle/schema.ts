import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  index,
  unique,
  real,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const activities = pgTable(
  'activities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    appName: text('app_name').notNull(),
    windowTitle: text('window_title').notNull(),
    category: text('category'),
    startTime: timestamp('start_time').notNull(),
    endTime: timestamp('end_time'),
    duration: integer('duration').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdStartTimeIdx: index('activities_user_id_start_time_idx').on(
      table.userId,
      table.startTime,
    ),
    userIdCategoryIdx: index('activities_user_id_category_idx').on(
      table.userId,
      table.category,
    ),
  }),
);

export const goals = pgTable(
  'goals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    goalType: text('goal_type').notNull(),
    targetApp: text('target_app'),
    category: text('category'),
    targetValue: integer('target_value').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userIdIsActiveIdx: index('goals_user_id_is_active_idx').on(
      table.userId,
      table.isActive,
    ),
  }),
);

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reportType: text('report_type').notNull(),
    reportText: text('report_text').notNull(),
    reportData: jsonb('report_data'),
    date: timestamp('date').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdReportTypeIdx: index('reports_user_id_report_type_idx').on(
      table.userId,
      table.reportType,
    ),
    userIdDateIdx: index('reports_user_id_date_idx').on(
      table.userId,
      table.date,
    ),
  }),
);

export const productivityScores = pgTable(
  'productivity_scores',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    score: integer('score').notNull(),
    date: timestamp('date').notNull(),
    breakdown: jsonb('breakdown'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdDateUnique: unique('productivity_scores_user_id_date_unique').on(
      table.userId,
      table.date,
    ),
    userIdDateIdx: index('productivity_scores_user_id_date_idx').on(
      table.userId,
      table.date,
    ),
  }),
);

export const categoryRules = pgTable('category_rules', {
  id: uuid('id').defaultRandom().primaryKey(),
  pattern: text('pattern').notNull().unique(),
  category: text('category').notNull(),
  source: text('source').default('manual').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userCategoryWeights = pgTable(
  'user_category_weights',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    category: text('category').notNull(),
    weight: real('weight').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userIdCategoryUnique: unique(
      'user_category_weights_user_id_category_unique',
    ).on(table.userId, table.category),
    globalCategoryUnique: uniqueIndex(
      'user_category_weights_global_category_unique',
    )
      .on(table.category)
      .where(sql`user_id IS NULL`),
  }),
);

export const dailyActivitySummaries = pgTable(
  'daily_activity_summaries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: timestamp('date').notNull(),
    appName: text('app_name').notNull(),
    category: text('category'),
    totalDuration: integer('total_duration').notNull().default(0),
    sessionCount: integer('session_count').notNull().default(0),
    firstSeen: timestamp('first_seen'),
    lastSeen: timestamp('last_seen'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdDateIdx: index('daily_summaries_user_id_date_idx').on(
      table.userId,
      table.date,
    ),
    userIdDateAppUnique: unique('daily_summaries_user_date_app_unique').on(
      table.userId,
      table.date,
      table.appName,
    ),
    userIdCategoryDateIdx: index('daily_summaries_user_category_date_idx').on(
      table.userId,
      table.category,
      table.date,
    ),
  }),
);

