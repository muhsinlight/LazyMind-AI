import { Controller, Get, Post, Put, Body, Query } from '@nestjs/common';
import { ProductivityService } from './productivity.service.js';
import { CalculateScoreDto, UpdateWeightsDto } from './dto/index.js';
import { CurrentUser } from '../../common/index.js';

@Controller('productivity')
export class ProductivityController {
  constructor(private readonly productivityService: ProductivityService) {}

  @Post('calculate')
  async calculateScore(
    @CurrentUser('id') userId: string,
    @Body() dto: CalculateScoreDto,
  ) {
    return this.productivityService.calculateScore(userId, dto.date);
  }

  @Get()
  async getHistory(
    @CurrentUser('id') userId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.productivityService.getHistory(userId, startDate, endDate);
  }

  @Get('today')
  async getToday(@CurrentUser('id') userId: string) {
    return this.productivityService.getToday(userId);
  }

  @Get('weights')
  async getWeights(@CurrentUser('id') userId: string) {
    return this.productivityService.getWeights(userId);
  }

  @Put('weights')
  async updateWeights(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateWeightsDto,
  ) {
    return this.productivityService.updateWeights(userId, dto.weights);
  }
}
