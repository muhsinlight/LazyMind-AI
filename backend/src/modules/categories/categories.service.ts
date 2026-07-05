import { Injectable, HttpStatus, Inject, Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  CreateCategoryRuleDto,
  UpdateCategoryRuleDto,
  CategoryRuleResponseDto,
} from './dto/index.js';
import { AppException, GeminiService } from '../../common/index.js';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);
  private rulesCache: (typeof schema.categoryRules.$inferSelect)[] | null = null;
  private pendingCategorizations = new Map<string, Promise<string | null>>();

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
    private readonly geminiService: GeminiService,
  ) { }

  async create(dto: CreateCategoryRuleDto) {
    const existing = await this.db.query.categoryRules.findFirst({
      where: eq(schema.categoryRules.pattern, dto.pattern),
    });

    if (existing) {
      throw new AppException(
        'This pattern is already defined',
        HttpStatus.CONFLICT,
        'duplicate_pattern',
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

    this.rulesCache = null;
    return plainToInstance(CategoryRuleResponseDto, rule, {
      excludeExtraneousValues: true,
    });
  }

  async findAll() {
    const rules = await this.db
      .select()
      .from(schema.categoryRules)
      .orderBy(schema.categoryRules.category);

    return plainToInstance(CategoryRuleResponseDto, rules, {
      excludeExtraneousValues: true,
    });
  }

  async update(id: string, dto: UpdateCategoryRuleDto) {
    const existing = await this.db.query.categoryRules.findFirst({
      where: eq(schema.categoryRules.id, id),
    });

    if (!existing) {
      throw new AppException(
        'Category rule not found',
        HttpStatus.NOT_FOUND,
        'category_not_found',
      );
    }
    if (dto.pattern && dto.pattern !== existing.pattern) {
      const duplicate = await this.db.query.categoryRules.findFirst({
        where: eq(schema.categoryRules.pattern, dto.pattern),
      });
      if (duplicate) {
        throw new AppException(
          'This pattern is already defined',
          HttpStatus.CONFLICT,
          'duplicate_pattern',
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

    this.rulesCache = null;
    return plainToInstance(CategoryRuleResponseDto, updated, {
      excludeExtraneousValues: true,
    });
  }

  async remove(id: string) {
    const existing = await this.db.query.categoryRules.findFirst({
      where: eq(schema.categoryRules.id, id),
    });

    if (!existing) {
      throw new AppException(
        'Category rule not found',
        HttpStatus.NOT_FOUND,
        'category_not_found',
      );
    }

    await this.db
      .delete(schema.categoryRules)
      .where(eq(schema.categoryRules.id, id));

    this.rulesCache = null;
    return { deleted: true };
  }

  private getLocalFallbackCategory(appName: string, windowTitle: string): string {
    const name = appName.toLowerCase();
    const title = windowTitle.toLowerCase();

    if (
      name.includes('code') ||
      name.includes('vscode') ||
      name.includes('studio') ||
      name.includes('idea') ||
      name.includes('eclipse') ||
      name.includes('terminal') ||
      name.includes('cmd') ||
      name.includes('powershell') ||
      name.includes('github') ||
      name.includes('git')
    ) {
      return 'Development';
    }

    if (
      name.includes('chrome') ||
      name.includes('firefox') ||
      name.includes('edge') ||
      name.includes('opera') ||
      name.includes('safari') ||
      name.includes('browser')
    ) {
      return 'Browser';
    }

    if (
      name.includes('slack') ||
      name.includes('discord') ||
      name.includes('teams') ||
      name.includes('zoom') ||
      name.includes('whatsapp') ||
      name.includes('telegram') ||
      name.includes('skype') ||
      name.includes('mail') ||
      name.includes('outlook')
    ) {
      return 'Communication';
    }

    if (
      name.includes('spotify') ||
      name.includes('netflix') ||
      name.includes('youtube') ||
      name.includes('music') ||
      name.includes('vlc') ||
      name.includes('player')
    ) {
      return 'Entertainment';
    }

    if (
      name.includes('twitter') ||
      name.includes('facebook') ||
      name.includes('instagram') ||
      name.includes('reddit') ||
      name.includes('linkedin')
    ) {
      return 'Social Media';
    }

    if (
      name.includes('steam') ||
      name.includes('game') ||
      name.includes('retroarch') ||
      name.includes('epicgames')
    ) {
      return 'Gaming';
    }

    if (
      name.includes('excel') ||
      name.includes('word') ||
      name.includes('powerpoint') ||
      name.includes('notion') ||
      name.includes('obsidian') ||
      name.includes('document') ||
      name.includes('pdf')
    ) {
      return 'Productivity';
    }

    return 'Uncategorized';
  }

  async categorize(appName: string, windowTitle = ''): Promise<string | null> {
    if (!this.rulesCache) {
      this.rulesCache = await this.db.select().from(schema.categoryRules);
    }

    const name = appName.toLowerCase();
    for (const rule of this.rulesCache) {
      const pattern = rule.pattern.toLowerCase();
      if (pattern.includes('*')) {
        const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$', 'i');
        if (regex.test(name)) {
          return rule.category;
        }
      } else if (name.includes(pattern)) {
        return rule.category;
      }
    }

    const category = this.getLocalFallbackCategory(appName, windowTitle);

    try {
      this.logger.log(`No rule found for "${appName}". Auto-assigning local fallback category "${category}"...`);
      await this.create({
        pattern: appName,
        category: category,
        source: 'system_fallback',
      });
    } catch (createErr: any) {
      const isDuplicate =
        createErr?.code === 'duplicate_pattern' ||
        createErr?.message?.includes('duplicate') ||
        createErr?.code === '23505';

      if (!isDuplicate) {
        this.logger.error(`Failed to save fallback category for "${appName}":`, createErr);
      }
    }

    return category;
  }
}
