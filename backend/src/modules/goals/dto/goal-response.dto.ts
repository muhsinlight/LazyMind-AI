import { Expose } from 'class-transformer';

export class GoalResponseDto {
  @Expose()
  id: string;

  @Expose()
  goalType: string;

  @Expose()
  targetApp: string | null;

  @Expose()
  category: string | null;

  @Expose()
  targetValue: number;

  @Expose()
  isActive: boolean;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  progress?: number;
}
