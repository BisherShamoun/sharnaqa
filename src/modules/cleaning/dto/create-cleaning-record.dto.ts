import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { CleaningStatus } from '../../../generated/prisma/enums.js';

export class CreateCleaningRecordDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clothingItemId: number;

  @IsString()
  method: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  cleanedAt?: Date;

  @IsOptional()
  @IsEnum(CleaningStatus)
  status?: CleaningStatus;
}
