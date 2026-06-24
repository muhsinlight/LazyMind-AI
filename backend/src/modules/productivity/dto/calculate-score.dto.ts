import { IsOptional, IsDateString } from 'class-validator';

export class CalculateScoreDto {
  @IsOptional()
  @IsDateString()
  date?: string;
}
