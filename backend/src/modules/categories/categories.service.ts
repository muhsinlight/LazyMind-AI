import { Injectable, HttpStatus, Inject, Logger } from '@nestjs/common';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  CreateCategoryRuleDto,
  UpdateCategoryRuleDto,
  CategoryRuleResponseDto,
} from './dto/index.js';
import { AppException, ErrorCode, Mapper } from '../../common/index.js';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async create(dto: CreateCategoryRuleDto) {
    const existing = await this.db.query.categoryRules.findFirst({
      where: eq(schema.categoryRules.pattern, dto.pattern),
    });

    if (existing) {
      throw new AppException(
        ErrorCode.CAT_DUPLICATE_PATTERN,
        'Bu pattern zaten tanımlı',
        HttpStatus.CONFLICT,
      );
    }

    const [rule] = await this.db
      .insert(schema.categoryRules)
      .values({
        pattern: dto.pattern,
        category: dto.category,
        source: dto.source || 'manual',
      })
      .returning();

    return Mapper.toDto(CategoryRuleResponseDto, rule);
  }

  async findAll() {
    const rules = await this.db
      .select()
      .from(schema.categoryRules)
      .orderBy(schema.categoryRules.category);

    return Mapper.toDtoList(CategoryRuleResponseDto, rules);
  }

  async update(id: string, dto: UpdateCategoryRuleDto) {
    const existing = await this.db.query.categoryRules.findFirst({
      where: eq(schema.categoryRules.id, id),
    });

    if (!existing) {
      throw new AppException(
        ErrorCode.CAT_NOT_FOUND,
        'Kategori kuralı bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }

    // Check pattern uniqueness if updating pattern
    if (dto.pattern && dto.pattern !== existing.pattern) {
      const duplicate = await this.db.query.categoryRules.findFirst({
        where: eq(schema.categoryRules.pattern, dto.pattern),
      });
      if (duplicate) {
        throw new AppException(
          ErrorCode.CAT_DUPLICATE_PATTERN,
          'Bu pattern zaten tanımlı',
          HttpStatus.CONFLICT,
        );
      }
    }

    const updateData: Record<string, any> = {};
    if (dto.pattern !== undefined) updateData.pattern = dto.pattern;
    if (dto.category !== undefined) updateData.category = dto.category;

    const [updated] = await this.db
      .update(schema.categoryRules)
      .set(updateData)
      .where(eq(schema.categoryRules.id, id))
      .returning();

    return Mapper.toDto(CategoryRuleResponseDto, updated);
  }

  async remove(id: string) {
    const existing = await this.db.query.categoryRules.findFirst({
      where: eq(schema.categoryRules.id, id),
    });

    if (!existing) {
      throw new AppException(
        ErrorCode.CAT_NOT_FOUND,
        'Kategori kuralı bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }

    await this.db
      .delete(schema.categoryRules)
      .where(eq(schema.categoryRules.id, id));

    return { deleted: true };
  }

  /**
   * Match an app name against category rules.
   * Returns the category if a matching pattern is found, null otherwise.
   */
  async categorize(appName: string): Promise<string | null> {
    const rules = await this.db.select().from(schema.categoryRules);

    for (const rule of rules) {
      const pattern = rule.pattern.toLowerCase();
      const name = appName.toLowerCase();

      // Support simple wildcard matching
      if (pattern.includes('*')) {
        const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$', 'i');
        if (regex.test(name)) {
          return rule.category;
        }
      } else if (name.includes(pattern)) {
        return rule.category;
      }
    }

    return null;
  }
}
