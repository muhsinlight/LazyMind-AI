import { Expose } from 'class-transformer';

export class ReportResponseDto {
  @Expose()
  id: string;

  @Expose()
  reportType: string;

  @Expose()
  reportText: string;

  @Expose()
  reportData: any;

  @Expose()
  date: Date;

  @Expose()
  createdAt: Date;
}
