import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  BoxStatus,
  OrderStatus,
  SizeExchangeStatus,
  SubscriptionStatus,
} from '../../../generated/prisma/enums.js';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class CreateSubscriptionDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  childId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  planId: number;
}

export class ChangeSubscriptionStatusDto {
  @IsIn([
    SubscriptionStatus.ACTIVE,
    SubscriptionStatus.PAUSED,
    SubscriptionStatus.CANCELLED,
  ])
  status: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
}

export class PrepareBoxDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  itemIds: number[];
}

export class CreateSizeExchangeDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  oldBoxId: number;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}

export class CompleteSizeExchangeDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  newBoxId: number;
}

export class CreatePurchaseDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clothingItemId: number;
}

export class SubscriptionQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;
}

export class BoxQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(BoxStatus)
  status?: BoxStatus;
}

export class ExchangeQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(SizeExchangeStatus)
  status?: SizeExchangeStatus;
}

export class PurchaseQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
