import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsIn,
} from 'class-validator';

export class GenerateReportDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(['daily', 'weekly', 'monthly'])
  reportType: 'daily' | 'weekly' | 'monthly';

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
