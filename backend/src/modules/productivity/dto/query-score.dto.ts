import { IsDateString } from 'class-validator';

export class QueryScoreDto {
  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;
}
