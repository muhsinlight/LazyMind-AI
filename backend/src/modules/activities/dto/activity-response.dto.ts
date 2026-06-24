import { Expose } from 'class-transformer';

export class ActivityResponseDto {
  @Expose()
  id: string;

  @Expose()
  appName: string;

  @Expose()
  windowTitle: string;

  @Expose()
  category: string | null;

  @Expose()
  startTime: Date;

  @Expose()
  endTime: Date | null;

  @Expose()
  duration: number;

  @Expose()
  createdAt: Date;
}
