import { AuthModule } from '../../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { TradeInService } from './trade-in.service.js';
import { TradeInController } from './trade-in.controller.js';
import { CreditsModule } from '../credits/credits.module.js';

@Module({
  imports: [AuthModule, CreditsModule],
  controllers: [TradeInController],
  providers: [TradeInService],
})
export class TradeInModule {}
