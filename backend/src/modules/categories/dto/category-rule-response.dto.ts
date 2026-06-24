import { Expose } from 'class-transformer';

export class CategoryRuleResponseDto {
  @Expose()
  id: string;

  @Expose()
  pattern: string;

  @Expose()
  category: string;

  @Expose()
  source: string;

  @Expose()
  createdAt: Date;
}
