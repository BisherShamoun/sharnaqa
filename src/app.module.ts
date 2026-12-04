import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { CacheModule } from '@nestjs/cache-manager';
export const { ObserveModule, ObserveInstrument } = createObserveModule();
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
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
import { SubscriptionsModule } from './subscriptions/subscriptions.module.js';
import { BoxesModule } from './boxes/boxes.module.js';
import { ExchangesModule } from './exchanges/exchanges.module.js';
import { ShippingModule } from './shipping/shipping.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),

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
    SubscriptionsModule,
    BoxesModule,
    ExchangesModule,
    ShippingModule,
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
