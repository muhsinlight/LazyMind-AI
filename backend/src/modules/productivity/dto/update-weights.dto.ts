import { IsObject } from 'class-validator';

export class UpdateWeightsDto {
  @IsObject()
  weights: Record<string, number>;
}
