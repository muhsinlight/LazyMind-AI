import {
  IsArray,
  ValidateNested,
  ArrayMaxSize,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateActivityDto } from './create-activity.dto.js';

export class BatchCreateActivityDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateActivityDto)
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  activities: CreateActivityDto[];
}
