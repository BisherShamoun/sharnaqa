import { AuthModule } from '../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { ExchangesService } from './exchanges.service.js';
import { ExchangesController } from './exchanges.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [ExchangesController],
  providers: [ExchangesService],
})
export class ExchangesModule {}
