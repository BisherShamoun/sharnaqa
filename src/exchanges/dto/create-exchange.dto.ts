import {
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateExchangeDto {
  @IsInt()
  @IsPositive()
  subscriptionId: number;

  @IsInt()
  @IsPositive()
  oldBoxId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}