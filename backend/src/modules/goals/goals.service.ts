import { Injectable, HttpStatus, Inject } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq, and, gte, lt } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { CreateGoalDto, UpdateGoalDto, GoalResponseDto } from './dto/index.js';
import { AppException } from '../../common/index.js';

@Injectable()
export class GoalsService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  private async calculateGoalProgress(userId: string, goalsList: any[]) {
    if (goalsList.length === 0) return [];

    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const todayActivities = await this.db
      .select({
        appName: schema.activities.appName,
        category: schema.activities.category,
        duration: schema.activities.duration,
      })
      .from(schema.activities)
      .where(
        and(
          eq(schema.activities.userId, userId),
          gte(schema.activities.startTime, dayStart),
          lt(schema.activities.startTime, dayEnd),
        ),
      );

    return goalsList.map((goal) => {
      let matchingDurationSeconds = 0;

      for (const act of todayActivities) {
        let matchesApp = true;
        let matchesCat = true;

        if (goal.targetApp) {
          matchesApp = act.appName.toLowerCase() === goal.targetApp.toLowerCase();
        }
        if (goal.category) {
          matchesCat = !!act.category && act.category.toLowerCase() === goal.category.toLowerCase();
        }

        if (matchesApp && matchesCat) {
          matchingDurationSeconds += act.duration;
        }
      }

      const progress = Math.round(matchingDurationSeconds / 60);
      return {
        ...goal,
        progress,
      };
    });
  }

  async create(userId: string, dto: CreateGoalDto) {
    const [goal] = await this.db
      .insert(schema.goals)
      .values({
        userId,
        goalType: dto.goalType,
        targetApp: dto.targetApp || null,
        category: dto.category || null,
        targetValue: dto.targetValue,
      })
      .returning();

    const [withProgress] = await this.calculateGoalProgress(userId, [goal]);
    return plainToInstance(GoalResponseDto, withProgress, {
      excludeExtraneousValues: true,
    });
  }

  async findAll(userId: string, isActive?: boolean) {
    const conditions = [eq(schema.goals.userId, userId)];

    if (isActive !== undefined) {
      conditions.push(eq(schema.goals.isActive, isActive));
    }

    const goals = await this.db
      .select()
      .from(schema.goals)
      .where(and(...conditions))
      .orderBy(schema.goals.createdAt);

    const withProgress = await this.calculateGoalProgress(userId, goals);
    return plainToInstance(GoalResponseDto, withProgress, {
      excludeExtraneousValues: true,
    });
  }

  async findOne(userId: string, id: string) {
    const goal = await this.db.query.goals.findFirst({
      where: and(eq(schema.goals.id, id), eq(schema.goals.userId, userId)),
    });

    if (!goal) {
      throw new AppException(
        'Goal not found',
        HttpStatus.NOT_FOUND,
        'goal_not_found',
      );
    }

    const [withProgress] = await this.calculateGoalProgress(userId, [goal]);
    return plainToInstance(GoalResponseDto, withProgress, {
      excludeExtraneousValues: true,
    });
  }

  async update(userId: string, id: string, dto: UpdateGoalDto) {
    const existing = await this.db.query.goals.findFirst({
      where: and(eq(schema.goals.id, id), eq(schema.goals.userId, userId)),
    });

    if (!existing) {
      throw new AppException(
        'Goal not found',
        HttpStatus.NOT_FOUND,
        'goal_not_found',
      );
    }

    const updateData: Record<string, any> = {};
    if (dto.goalType !== undefined) updateData.goalType = dto.goalType;
    if (dto.targetApp !== undefined) updateData.targetApp = dto.targetApp;
    if (dto.category !== undefined) updateData.category = dto.category;
    if (dto.targetValue !== undefined) updateData.targetValue = dto.targetValue;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    const [updated] = await this.db
      .update(schema.goals)
      .set(updateData)
      .where(eq(schema.goals.id, id))
      .returning();

    const [withProgress] = await this.calculateGoalProgress(userId, [updated]);
    return plainToInstance(GoalResponseDto, withProgress, {
      excludeExtraneousValues: true,
    });
  }

  async remove(userId: string, id: string) {
    const goal = await this.db.query.goals.findFirst({
      where: and(eq(schema.goals.id, id), eq(schema.goals.userId, userId)),
    });

    if (!goal) {
      throw new AppException(
        'Goal not found',
        HttpStatus.NOT_FOUND,
        'goal_not_found',
      );
    }

    await this.db.delete(schema.goals).where(eq(schema.goals.id, id));

    return { deleted: true };
  }
}
