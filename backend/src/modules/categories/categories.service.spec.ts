import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from './categories.service.js';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import { GeminiService } from '../../common/index.js';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let dbMock: any;
  let geminiMock: any;

  beforeEach(async () => {
    dbMock = {
      select: jest.fn().mockReturnThis(),
      from: jest.fn(),
      insert: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      returning: jest.fn(),
      query: {
        categoryRules: {
          findFirst: jest.fn(),
        },
      },
    };

    geminiMock = {
      categorizeApp: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: DRIZZLE_DB,
          useValue: dbMock,
        },
        {
          provide: GeminiService,
          useValue: geminiMock,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  describe('categorize', () => {
    it('should match a rule from DB rules cache if it exists', async () => {
      const mockRules = [
        { id: '1', pattern: 'chrome', category: 'Browser', source: 'manual' },
        { id: '2', pattern: 'slack', category: 'Communication', source: 'manual' },
      ];

      // Mock DB rules fetch
      dbMock.from.mockResolvedValue(mockRules);

      const result = await service.categorize('chrome');

      expect(result).toBe('Browser');
      expect(dbMock.insert).not.toHaveBeenCalled(); // No fallback insert should happen
    });

    it('should use local rule-based fallback and save it if no DB rule exists', async () => {
      dbMock.from.mockResolvedValue([]); // Empty DB rules cache
      dbMock.returning.mockResolvedValue([{ id: 'new-id', pattern: 'vscode', category: 'Development' }]);

      const result = await service.categorize('vscode');

      expect(result).toBe('Development');
      expect(dbMock.insert).toHaveBeenCalled(); // Fallback rule should be inserted to DB
    });

    it('should default to Uncategorized if no keyword matches and save it', async () => {
      dbMock.from.mockResolvedValue([]);
      dbMock.returning.mockResolvedValue([{ id: 'new-id', pattern: 'randomapp', category: 'Uncategorized' }]);

      const result = await service.categorize('randomapp');

      expect(result).toBe('Uncategorized');
      expect(dbMock.insert).toHaveBeenCalled();
    });
  });
});
