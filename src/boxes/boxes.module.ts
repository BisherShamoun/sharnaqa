import { Module } from '@nestjs/common';
import { BoxesService } from './boxes.service.js';
import { BoxesController } from './boxes.controller.js';

@Module({
  controllers: [BoxesController],
  providers: [BoxesService],
})
export class BoxesModule {}
