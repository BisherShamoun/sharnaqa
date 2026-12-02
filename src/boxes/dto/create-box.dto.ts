import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsPositive,
} from 'class-validator';

export class CreateBoxDto {
  @IsInt()
  @IsPositive()
  subscriptionId: number;

  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  clothingItemIds: number[];
}