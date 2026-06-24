import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from './error-codes.js';

export class AppException extends HttpException {
  constructor(
    public readonly errorCode: ErrorCode,
    message: string,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly details: any = null,
  ) {
    super(message, statusCode);
  }
}

export class AuthException extends AppException {
  constructor(
    errorCode: ErrorCode,
    message: string,
    statusCode: HttpStatus = HttpStatus.UNAUTHORIZED,
    details: any = null,
  ) {
    super(errorCode, message, statusCode, details);
  }
}

export class DatabaseException extends AppException {
  constructor(
    errorCode: ErrorCode,
    message: string,
    statusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    details: any = null,
  ) {
    super(errorCode, message, statusCode, details);
  }
}

export class ApiException extends AppException {
  constructor(
    errorCode: ErrorCode,
    message: string,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    details: any = null,
  ) {
    super(errorCode, message, statusCode, details);
  }
}

export class ValidationException extends AppException {
  constructor(message: string, details: any = null) {
    super(
      ErrorCode.VAL_INVALID_INPUT,
      message,
      HttpStatus.BAD_REQUEST,
      details,
    );
  }
}
