import { IsString, IsInt, IsNumber } from 'class-validator';
export class CreateClothingItemDto {
  @IsString()
  name: string;
  @IsString()
  category: string;
  @IsString()
  size: string;
  @IsString()
  condition: string;
  @IsNumber()
  salePrice: number;
  @IsNumber()
  rentPrice: number;
  @IsString()
  status: string;
  @IsInt()
  sourceTradeInId: number;
}
