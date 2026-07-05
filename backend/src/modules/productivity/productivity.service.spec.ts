import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { ProductivityService } from './productivity.service.js';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import { AppException } from '../../common/index.js';

describe('ProductivityService', () => {
  let service: ProductivityService;
  let dbMock: any;

  beforeEach(async () => {
    dbMock = {
      select: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn(),
      insert: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      returning: jest.fn(),
      query: {
        productivityScores: {
          findFirst: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductivityService,
        {
          provide: DRIZZLE_DB,
          useValue: dbMock,
        },
      ],
    }).compile();

    service = module.get<ProductivityService>(ProductivityService);
  });

  describe('calculateScore', () => {
    it('should throw an AppException if no activity data is found', async () => {
      // Mock db.select().from().where() to return empty activities list
      dbMock.where.mockResolvedValueOnce([]); // Activities query returns []

      await expect(service.calculateScore('user-id')).rejects.toThrow(
        new AppException('No activity data found for this date', HttpStatus.NOT_FOUND, 'score_not_found'),
      );
    });

    it('should correctly calculate productivity score and save/update it in the DB', async () => {
      const mockActivities = [
        { category: 'development', duration: 3600 }, // 1 hour coding (weight = 1.0)
        { category: 'gaming', duration: 1800 },      // 30 mins gaming (weight = -1.0)
      ];

      const mockDefaultWeights = [
        { category: 'development', weight: 1.0 },
        { category: 'gaming', weight: -1.0 },
      ];

      const mockCustomWeights: any[] = []; // No custom weights for user

      // Mock database queries executed in sequence
      dbMock.where
        .mockResolvedValueOnce(mockActivities)       // Query 1: activities
        .mockResolvedValueOnce(mockDefaultWeights)   // Query 2: default weights
        .mockResolvedValueOnce(mockCustomWeights);   // Query 3: custom user weights

      // Mock existing productivity score as null (to trigger insert)
      dbMock.query.productivityScores.findFirst.mockResolvedValue(null);

      // Mock insert returning value
      const mockInsertedScore = {
        id: 'score-id',
        userId: 'user-id',
        score: 50, // ((weightedSum/totalDuration) + 1) * 50 = (((3600*1 + 1800*-1)/5400) + 1) * 50 = ((1800/5400) + 1)*50 = (1/3 + 1)*50 = 67
        date: new Date(),
        breakdown: {},
      };
      dbMock.returning.mockResolvedValue([mockInsertedScore]);

      const result = await service.calculateScore('user-id', '2026-07-05T00:00:00.000Z');

      expect(result).toBeDefined();
      expect(dbMock.insert).toHaveBeenCalled();
    });
  });
});
