import { plainToInstance, ClassConstructor } from 'class-transformer';

export class Mapper {
  
  static toDto<T, V>(dto: ClassConstructor<T>, plain: V): T {
    return plainToInstance(dto, plain, { excludeExtraneousValues: true });
  }

  
  static toDtoList<T, V>(dto: ClassConstructor<T>, plain: V[]): T[] {
    return plainToInstance(dto, plain, { excludeExtraneousValues: true });
  }
}
