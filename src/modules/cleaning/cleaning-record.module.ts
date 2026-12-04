import { AuthModule } from '../../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { CleaningRecordService } from './cleaning-record.service.js';
import { CleaningRecordController } from './cleaning-record.controller.js';
@Module({
  imports: [AuthModule],
  controllers: [CleaningRecordController],
  providers: [CleaningRecordService],
})
export class CleaningRecordModule {}
