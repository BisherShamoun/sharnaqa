import { IsString, IsInt, IsNumber, IsDate } from 'class-validator';
import { Type } from 'class-transformer';
export class CreateCleaningRecordDto {
  @IsInt() 
  clothingItemId: number;
  @IsString()
  method: string;
  @IsDate()
  cleanedAt: Date;
  @IsString()
  status: string;
}
