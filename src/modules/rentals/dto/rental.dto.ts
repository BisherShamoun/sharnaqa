import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';
import { RentalStatus } from '../../../generated/prisma/enums.js';

export class CreateRentalDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clothingItemId: number;

  @Type(() => Date)
  @IsDate()
  startDate: Date;

  @Type(() => Date)
  @IsDate()
  endDate: Date;
}

export class RentalQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(RentalStatus)
  status?: RentalStatus;
}
