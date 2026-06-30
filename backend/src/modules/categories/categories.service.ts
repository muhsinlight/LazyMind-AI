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
import { AppException, ErrorCode, Mapper, GeminiService } from '../../common/index.js';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);
  private rulesCache: any[] | null = null;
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
        ErrorCode.CAT_DUPLICATE_PATTERN,
        'This pattern is already defined',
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

    this.rulesCache = null;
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
        'Category rule not found',
        HttpStatus.NOT_FOUND,
      );
    }
    if (dto.pattern && dto.pattern !== existing.pattern) {
      const duplicate = await this.db.query.categoryRules.findFirst({
        where: eq(schema.categoryRules.pattern, dto.pattern),
      });
      if (duplicate) {
        throw new AppException(
          ErrorCode.CAT_DUPLICATE_PATTERN,
          'This pattern is already defined',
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

    this.rulesCache = null;
    return Mapper.toDto(CategoryRuleResponseDto, updated);
  }

  async remove(id: string) {
    const existing = await this.db.query.categoryRules.findFirst({
      where: eq(schema.categoryRules.id, id),
    });

    if (!existing) {
      throw new AppException(
        ErrorCode.CAT_NOT_FOUND,
        'Category rule not found',
        HttpStatus.NOT_FOUND,
      );
    }

    await this.db
      .delete(schema.categoryRules)
      .where(eq(schema.categoryRules.id, id));

    this.rulesCache = null;
    return { deleted: true };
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

    // Check if categorization for this app is already in-flight to prevent race conditions & duplicate API calls
    if (this.pendingCategorizations.has(name)) {
      this.logger.log(`Categorization for "${appName}" is already in-flight. Reusing pending request...`);
      return this.pendingCategorizations.get(name)!;
    }

    // Create a new in-flight categorization promise
    const categorizationPromise = (async () => {
      try {
        this.logger.log(`No rule found for "${appName}". Querying Gemini for auto-categorization...`);
        const category = await this.geminiService.categorizeApp(appName, windowTitle);
        if (category) {
          try {
            await this.create({
              pattern: appName,
              category: category,
              source: 'ai',
            });
          } catch (createErr: any) {
            const isDuplicate =
              createErr?.errorCode === ErrorCode.CAT_DUPLICATE_PATTERN ||
              createErr?.message?.includes('duplicate') ||
              createErr?.code === '23505';

            if (isDuplicate) {
              this.logger.warn(`Duplicate rule insertion ignored for "${appName}"`);
            } else {
              throw createErr;
            }
          }
          return category;
        }
      } catch (error) {
        this.logger.error(`Failed to auto-categorize "${appName}" with Gemini:`, error);
      }
      return null;
    })();

    this.pendingCategorizations.set(name, categorizationPromise);

    try {
      return await categorizationPromise;
    } finally {
      this.pendingCategorizations.delete(name);
    }
  }
}
