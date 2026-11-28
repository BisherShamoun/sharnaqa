import { IsString, IsInt, IsNumber } from 'class-validator';
export class CreateTradeInDto {
  @IsInt() 
  userId: number;
  @IsString()
  description: string;
  @IsNumber() 
  creditValue: number;
  @IsString()
  status: string;
}
