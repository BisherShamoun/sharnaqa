import { Module } from '@nestjs/common';
import { CleaningRecordService } from './cleaning-record.service.js';
import { CleaningRecordController } from './cleaning-record.controller.js';
@Module({
  controllers: [CleaningRecordController],
  providers: [CleaningRecordService],
})
export class CleaningRecordModule {}
