import { Controller, Get, Post, Delete, Body, Param, Query } from '@nestjs/common';
import { ActivitiesService } from './activities.service.js';
import { CreateActivityDto, BatchCreateActivityDto, QueryActivityDto } from './dto/index.js';
import { CurrentUser } from '../../common/index.js';

@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Post()
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateActivityDto,
  ) {
    return this.activitiesService.create(userId, dto);
  }

  @Post('batch')
  async createBatch(
    @CurrentUser('id') userId: string,
    @Body() dto: BatchCreateActivityDto,
  ) {
    return this.activitiesService.createBatch(userId, dto);
  }

  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: QueryActivityDto,
  ) {
    return this.activitiesService.findAll(userId, query);
  }

  @Get('summary')
  async getSummary(
    @CurrentUser('id') userId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.activitiesService.getSummary(userId, startDate, endDate);
  }

  @Get(':id')
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.activitiesService.findOne(userId, id);
  }

  @Delete(':id')
  async remove(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.activitiesService.remove(userId, id);
  }
}
