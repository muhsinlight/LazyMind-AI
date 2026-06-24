import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ReportsService } from './reports.service.js';
import { GenerateReportDto } from './dto/index.js';
import { CurrentUser } from '../../common/index.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('generate')
  async generate(
    @CurrentUser() user: { id: string; name: string },
    @Body() dto: GenerateReportDto,
  ) {
    return this.reportsService.generate(user.id, user.name, dto);
  }

  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query('reportType') reportType?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reportsService.findAll(
      userId,
      reportType,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 10,
    );
  }

  @Get(':id')
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.reportsService.findOne(userId, id);
  }
}
