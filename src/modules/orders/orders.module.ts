import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { CreditsModule } from '../credits/credits.module.js';
import { BoxesService } from './boxes.service.js';
import { BoxesController } from './boxes.controller.js';
import { SizeExchangesService } from './size-exchanges.service.js';
import { SizeExchangesController } from './size-exchanges.controller.js';
import { PurchasesService } from './purchases.service.js';
import { PurchasesController } from './purchases.controller.js';

@Module({
  imports: [AuthModule, CreditsModule],
  controllers: [
    // SubscriptionsController,
    BoxesController,
    SizeExchangesController,
    PurchasesController,
  ],
  providers: [
    // SubscriptionsService,
    BoxesService,
    SizeExchangesService,
    PurchasesService,
  ],
})
export class OrdersModule {}
