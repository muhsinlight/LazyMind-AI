import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ActivitiesService } from './activities.service.js';
import { ActivitiesGateway } from './activities.gateway.js';
import {
  CreateActivityDto,
  BatchCreateActivityDto,
  QueryActivityDto,
  LiveActivityDto,
} from './dto/index.js';
import { CurrentUser } from '../../common/index.js';

@Controller('activities')
export class ActivitiesController {
  constructor(
    private readonly activitiesService: ActivitiesService,
    private readonly activitiesGateway: ActivitiesGateway,
  ) {}

  @Post()
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateActivityDto,
  ) {
    const result = await this.activitiesService.create(userId, dto);
    // Broadcast to the user's WebSocket room for real-time dashboard updates
    this.activitiesGateway.server
      ?.to(`user:${userId}`)
      .emit('activity:added', result);
    return result;
  }

  @Post('batch')
  async createBatch(
    @CurrentUser('id') userId: string,
    @Body() dto: BatchCreateActivityDto,
  ) {
    const result = await this.activitiesService.createBatch(userId, dto);
    // Broadcast batch results to the user's WebSocket room
    this.activitiesGateway.server
      ?.to(`user:${userId}`)
      .emit('activity:batch_added', result);
    return result;
  }

  @Post('live')
  async logLive(
    @CurrentUser('id') userId: string,
    @Body() dto: LiveActivityDto,
  ) {
    this.activitiesGateway.server
      ?.to(`user:${userId}`)
      .emit('activity:added', {
        appName: dto.appName,
        windowTitle: dto.windowTitle,
        category: null,
      });
    return { success: true };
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
  async findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.activitiesService.findOne(userId, id);
  }

  @Delete(':id')
  async remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.activitiesService.remove(userId, id);
  }
}
