import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import {
  ConfigModule,
} from '@nestjs/config';

import { PrismaModule } from './prisma/prisma.module.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { CleaningRecordModule } from './modules/cleaning/cleaning-record.module.js';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './user/user.module.js';
import { ChildModule } from './child/child.module.js';

export const {
  ObserveModule,
  ObserveInstrument,
} = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,
    CatalogModule,
    CleaningRecordModule,
    CacheModule.register({ isGlobal: true, ttl: 10_000 }),
  ],

    ObserveModule.forRoot({
      appKey: 'YOUR_APP_KEY',
      appSecret: 'YOUR_APP_SECRET',
      serviceId: 'sharnaqa',
    }),

    AuthModule,
    UsersModule,
    ChildModule,
  ],
})
export class AppModule {}