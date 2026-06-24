import { IsString, IsNotEmpty, IsOptional, IsInt, Min } from 'class-validator';

export class CreateGoalDto {
  @IsString()
  @IsNotEmpty()
  goalType: string;

  @IsOptional()
  @IsString()
  targetApp?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsInt()
  @Min(1)
  targetValue: number;
}
