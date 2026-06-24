import { ErrorCode } from '../exceptions/error-codes.js';

export interface ApiErrorResponse {
  code: ErrorCode | string;
  details?: any;
}

export class ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  error?: ApiErrorResponse;
  timestamp: string;
  correlationId?: string;

  constructor(builder: ApiResponseBuilder<T>) {
    this.success = builder.successValue;
    this.statusCode = builder.statusCodeValue;
    this.message = builder.messageValue;
    this.data = builder.dataValue;
    this.error = builder.errorValue;
    this.correlationId = builder.correlationIdValue;
    this.timestamp = new Date().toISOString();
  }

  static success<T>(data?: T): ApiResponseBuilder<T> {
    return new ApiResponseBuilder<T>(true).data(data);
  }

  static error(message: string): ApiResponseBuilder<never> {
    return new ApiResponseBuilder<never>(false).message(message);
  }
}

export class ApiResponseBuilder<T> {
  successValue: boolean;
  statusCodeValue: number = 200;
  messageValue: string = '';
  dataValue?: T;
  errorValue?: ApiErrorResponse;
  correlationIdValue?: string;

  constructor(success: boolean) {
    this.successValue = success;
    if (!success) {
      this.statusCodeValue = 400;
    }
  }

  statusCode(code: number): this {
    this.statusCodeValue = code;
    return this;
  }

  message(msg: string): this {
    this.messageValue = msg;
    return this;
  }

  data(data?: T): this {
    this.dataValue = data;
    return this;
  }

  error(code: ErrorCode | string, details?: any): this {
    this.errorValue = { code, details };
    return this;
  }

  correlationId(id?: string): this {
    this.correlationIdValue = id;
    return this;
  }

  build(): ApiResponse<T> {
    return new ApiResponse<T>(this);
  }
}
