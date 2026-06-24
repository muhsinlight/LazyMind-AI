import { Injectable, Logger } from '@nestjs/common';
import { Subject } from 'rxjs';
import { filter } from 'rxjs/operators';

export interface AppEvent<T = any> {
  name: string;
  payload: T;
  timestamp: string;
}

@Injectable()
export class EventService {
  private readonly event$ = new Subject<AppEvent>();
  private readonly logger = new Logger(EventService.name);

  emit(name: string, payload: any): void {
    this.logger.log(`Event emitted: ${name}`);
    this.event$.next({
      name,
      payload,
      timestamp: new Date().toISOString(),
    });
  }

  on<T = any>(name: string, handler: (payload: T) => void): void {
    this.event$
      .pipe(filter((event) => event.name === name))
      .subscribe((event) => {
        try {
          handler(event.payload);
        } catch (error) {
          this.logger.error(`Error in event handler for "${name}":`, error);
        }
      });
  }
}
