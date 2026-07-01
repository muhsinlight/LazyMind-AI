import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { DrizzleModule } from './drizzle/drizzle.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ActivitiesModule } from './modules/activities/activities.module.js';
import { GoalsModule } from './modules/goals/goals.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { ProductivityModule } from './modules/productivity/productivity.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { DataRollupModule } from './modules/data-rollup/data-rollup.module.js';
import { CommonModule, CorrelationIdMiddleware } from './common/index.js';
import { validateEnv } from './common/config/env.validation.js';
import { JwtAuthGuard } from './common/guards/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),

    CommonModule,

    DrizzleModule,

    AuthModule,
    ActivitiesModule,
    GoalsModule,
    ReportsModule,
    ProductivityModule,
    CategoriesModule,
    DataRollupModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*splat');
  }
}
