import { IsString, IsOptional, IsInt, IsBoolean, Min } from 'class-validator';

export class UpdateGoalDto {
  @IsOptional()
  @IsString()
  goalType?: string;

  @IsOptional()
  @IsString()
  targetApp?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  targetValue?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
