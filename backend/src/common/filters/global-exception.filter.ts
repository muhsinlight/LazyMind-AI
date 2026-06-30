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
import { ErrorCode } from '../exceptions/error-codes.js';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const correlationId = request['correlationId'];

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Sunucu tarafinda beklenmeyen bir hata olustu';
    let errorCode: ErrorCode | string = ErrorCode.INTERNAL_SERVER_ERROR;
    let details: any = null;

    if (exception instanceof AppException) {
      statusCode = exception.getStatus();
      message = exception.message;
      errorCode = exception.errorCode;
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
        errorCode = ErrorCode.VAL_INVALID_INPUT;
        details = (res as any).message;
        message = 'Girdi verileri doğrulanamadı';
      } else {
        switch (statusCode) {
          case HttpStatus.UNAUTHORIZED:
            errorCode = ErrorCode.AUTH_UNAUTHORIZED;
            break;
          case HttpStatus.FORBIDDEN:
            errorCode = ErrorCode.AUTH_FORBIDDEN;
            break;
          case HttpStatus.NOT_FOUND:
            errorCode = ErrorCode.DB_RECORD_NOT_FOUND;
            break;
          default:
            errorCode = 'HTTP_ERROR';
        }
      }
    } else {
      const error = exception as Error;
      message = error.message || message;
      this.logger.error(
        `[${correlationId}] Unexpected Error: ${message}`,
        error.stack,
        `Path: ${request.url}`,
      );
    }

    const apiResponse = ApiResponse.error(message)
      .statusCode(statusCode)
      .error(errorCode, details)
      .correlationId(correlationId)
      .build();

    response.status(statusCode).json(apiResponse);
  }
}
