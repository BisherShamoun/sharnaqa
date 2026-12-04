import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  IsInt,
} from 'class-validator';
import { ClothingStatus } from '../../../generated/prisma/enums.js';

export class CreateClothingItemDto {
  @IsString()
  name: string;

  @IsString()
  category: string;

  @IsString()
  size: string;

  @IsString()
  condition: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  salePrice: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  rentPrice: number;

  @IsOptional()
  @IsEnum(ClothingStatus)
  status?: ClothingStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sourceTradeInId?: number;
}
