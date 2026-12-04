import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTradeInDto {
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  description: string;
}
