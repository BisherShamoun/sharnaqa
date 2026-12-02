import {
  IsInt,
  IsNotEmpty,
  Min,
} from 'class-validator';

export class CreateSubscriptionDto {
  @IsInt()
  @Min(1)
  childId: number;

  @IsInt()
  @Min(1)
  planId: number;
}