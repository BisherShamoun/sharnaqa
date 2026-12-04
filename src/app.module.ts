import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ConfigModule } from '@nestjs/config';

import { PrismaModule } from './prisma/prisma.module.js';
import { CacheModule } from '@nestjs/cache-manager';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './user/user.module.js';
import { ChildModule } from './child/child.module.js';
import { CleaningRecordModule } from './modules/cleaning/cleaning-record.module.js';
import { RentalsModule } from './modules/rentals/rentals.module.js';
import { TradeInModule } from './modules/trade-in/trade-in.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { ClothingItemModule } from './modules/clothing-item/clothing-item.module.js';
import { CreditsModule } from './modules/credits/credits.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,
    CacheModule.register({ isGlobal: true, ttl: 10_000 }),

    ObserveModule.forRoot({
      appKey: 'YOUR_APP_KEY',
      appSecret: 'YOUR_APP_SECRET',
      serviceId: 'sharnaqa',
    }),

    AuthModule,
    UsersModule,
    ChildModule,
    CatalogModule,
    ClothingItemModule,
    CleaningRecordModule,
    RentalsModule,
    TradeInModule,
    CreditsModule,
    OrdersModule,
  ],
})
export class AppModule {}
