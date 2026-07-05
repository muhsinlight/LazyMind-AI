import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { AppException } from '../exceptions/app.exception.js';
import { ApiResponse } from '../response/api-response.js';

function statusToCode(status: number): string {
  switch (status) {
    case HttpStatus.UNAUTHORIZED:
      return 'unauthorized';
    case HttpStatus.FORBIDDEN:
      return 'forbidden';
    case HttpStatus.NOT_FOUND:
      return 'not_found';
    case HttpStatus.CONFLICT:
      return 'conflict';
    case HttpStatus.BAD_REQUEST:
      return 'bad_request';
    default:
      return 'internal_error';
  }
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected server error occurred';
    let code: string | undefined = 'internal_error';
    let details: unknown = null;

    if (exception instanceof AppException) {
      statusCode = exception.getStatus();
      message = exception.message;
      code = exception.code ?? statusToCode(statusCode);
      details = exception.details;
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'object' && res !== null) {
        message = (res as any).message || exception.message;
        details = (res as any).error || null;
      } else {
        message = exception.message;
      }

      if (
        statusCode === HttpStatus.BAD_REQUEST &&
        typeof res === 'object' &&
        Array.isArray((res as any).message)
      ) {
        code = 'validation_error';
        details = (res as any).message;
        message = 'Input validation failed';
      } else {
        code = statusToCode(statusCode);
      }
    } else {
      const error = exception as Error;
      message = error.message || message;
      this.logger.error(
        `Unexpected error on ${request.method} ${request.url}: ${message}`,
        error.stack,
      );
    }

    const apiResponse = ApiResponse.error(message)
      .statusCode(statusCode)
      .error(code, details)
      .build();

    response.status(statusCode).json(apiResponse);
  }
}
