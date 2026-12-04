import { AuthModule } from '../../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { CatalogService } from './catalog.service.js';
import { CatalogController } from './catalog.controller.js';
import { ClothingItemModule } from '../clothing-item/clothing-item.module.js';

@Module({
  imports: [AuthModule, ClothingItemModule],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
