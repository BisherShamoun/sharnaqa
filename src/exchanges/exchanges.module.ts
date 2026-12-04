import { Module } from '@nestjs/common';
import { ExchangesService } from './exchanges.service.js';
import { ExchangesController } from './exchanges.controller.js';

@Module({
  controllers: [ExchangesController],
  providers: [ExchangesService],
})
export class ExchangesModule {}
