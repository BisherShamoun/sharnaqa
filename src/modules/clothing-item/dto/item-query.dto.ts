import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ClothingStatus } from '../../../generated/prisma/enums.js';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class ItemQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(ClothingStatus)
  status?: ClothingStatus;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  size?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
