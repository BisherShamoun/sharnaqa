import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

import type { Prisma } from '../../generated/prisma/client.js';

export class CreateChildDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsDateString()
  birthDate: string;

  @IsNumber()
  @Min(0)
  height: number;

  @IsOptional()
stylePrefs?: Prisma.InputJsonValue;
}