import { AuthModule } from '../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { BoxesService } from './boxes.service.js';
import { BoxesController } from './boxes.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [BoxesController],
  providers: [BoxesService],
})
export class BoxesModule {}
