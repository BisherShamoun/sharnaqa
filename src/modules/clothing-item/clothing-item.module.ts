import { AuthModule } from '../../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { ClothingItemService } from './clothing-item.service.js';
import { ClothingItemController } from './clothing-item.controller.js';
@Module({
  imports: [AuthModule],
  controllers: [ClothingItemController],
  providers: [ClothingItemService],
})
export class ClothingItemModule {}
