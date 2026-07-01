import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { DataRollupService } from './data-rollup.service.js';
@Module({
  imports: [ScheduleModule.forRoot()],
  providers: [DataRollupService],
  exports: [DataRollupService],
})
export class DataRollupModule { }
