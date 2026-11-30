import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { PrismaModule } from './prisma/prisma.module.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { CleaningRecordModule } from './modules/cleaning/cleaning-record.module.js';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com

    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CatalogModule,
    CleaningRecordModule,
    CacheModule.register({ isGlobal: true, ttl: 10_000 }),
  ],

  controllers: [],
  providers: [],
})
export class AppModule {}
