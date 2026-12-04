import { Type } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';

export class ReviewTradeInDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  creditValue: number;
}
