import { IsString, IsNotEmpty, IsOptional, IsIn } from 'class-validator';

export class CreateCategoryRuleDto {
  @IsString()
  @IsNotEmpty()
  pattern: string;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsOptional()
  @IsString()
  @IsIn(['manual', 'ai', 'system'])
  source?: string;
}
