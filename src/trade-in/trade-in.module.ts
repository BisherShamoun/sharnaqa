import { Module } from '@nestjs/common';
import { TradeInService } from './trade-in.service.js';
import { TradeInController } from './trade-in.controller.js';

@Module({ controllers: [TradeInController], providers: [TradeInService] })
export class TradeInModule {}
