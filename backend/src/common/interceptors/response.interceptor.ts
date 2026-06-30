import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponse } from '../response/api-response.js';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest();
    const response = httpContext.getResponse();
    const correlationId = request['correlationId'];

    return next.handle().pipe(
      map((data) => {
        if (
          data &&
          typeof data === 'object' &&
          'success' in data &&
          'statusCode' in data
        ) {
          if (!data.correlationId && correlationId) {
            data.correlationId = correlationId;
          }
          return data;
        }

        const statusCode = response.statusCode || 200;
        return ApiResponse.success(data)
          .statusCode(statusCode)
          .message('Operation successful')
          .correlationId(correlationId)
          .build();
      }),
    );
  }
}
