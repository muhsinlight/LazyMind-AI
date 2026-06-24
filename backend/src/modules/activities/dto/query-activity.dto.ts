import { IsOptional, IsString, IsDateString } from 'class-validator';
import { PaginationDto } from '../../../common/utils/pagination.util.js';

export class QueryActivityDto extends PaginationDto {
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  appName?: string;
}
