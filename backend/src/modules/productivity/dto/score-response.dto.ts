import { Expose } from 'class-transformer';

export class ScoreResponseDto {
  @Expose()
  id: string;

  @Expose()
  score: number;

  @Expose()
  date: Date;

  @Expose()
  breakdown: any;

  @Expose()
  createdAt: Date;
}
