import { Injectable, HttpStatus, Inject } from '@nestjs/common';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq, and } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { CreateGoalDto, UpdateGoalDto, GoalResponseDto } from './dto/index.js';
import { AppException, ErrorCode, Mapper } from '../../common/index.js';

@Injectable()
export class GoalsService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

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

    return Mapper.toDto(GoalResponseDto, goal);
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

    return Mapper.toDtoList(GoalResponseDto, goals);
  }

  async findOne(userId: string, id: string) {
    const goal = await this.db.query.goals.findFirst({
      where: and(eq(schema.goals.id, id), eq(schema.goals.userId, userId)),
    });

    if (!goal) {
      throw new AppException(
        ErrorCode.GOAL_NOT_FOUND,
        'Hedef bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }

    return Mapper.toDto(GoalResponseDto, goal);
  }

  async update(userId: string, id: string, dto: UpdateGoalDto) {
    // Check ownership
    const existing = await this.db.query.goals.findFirst({
      where: and(eq(schema.goals.id, id), eq(schema.goals.userId, userId)),
    });

    if (!existing) {
      throw new AppException(
        ErrorCode.GOAL_NOT_FOUND,
        'Hedef bulunamadı',
        HttpStatus.NOT_FOUND,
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

    return Mapper.toDto(GoalResponseDto, updated);
  }

  async remove(userId: string, id: string) {
    const goal = await this.db.query.goals.findFirst({
      where: and(eq(schema.goals.id, id), eq(schema.goals.userId, userId)),
    });

    if (!goal) {
      throw new AppException(
        ErrorCode.GOAL_NOT_FOUND,
        'Hedef bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }

    await this.db.delete(schema.goals).where(eq(schema.goals.id, id));

    return { deleted: true };
  }
}
