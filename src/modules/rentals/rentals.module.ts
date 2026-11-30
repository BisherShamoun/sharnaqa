import { Module } from '@nestjs/common';
import { ClothingItemsModule } from '../clothing-items/clothing-items.module.js';
import { CreditsModule } from '../credits/credits.module.js';
import { RentalsService } from './rentals.service.js';
import { RentalsController } from './rentals.controller.js';

@Module({
  imports: [CreditsModule, ClothingItemsModule],
  controllers: [RentalsController],
  providers: [RentalsService],
})
export class RentalsModule {}
