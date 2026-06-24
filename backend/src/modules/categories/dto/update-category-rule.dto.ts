import { IsString, IsOptional } from 'class-validator';

export class UpdateCategoryRuleDto {
  @IsOptional()
  @IsString()
  pattern?: string;

  @IsOptional()
  @IsString()
  category?: string;
}
