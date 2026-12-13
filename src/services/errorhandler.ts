export class AppError extends Error {
  statusCode: number;
  data?: object;

  constructor(message: string, statusCode = 500,data?:object) {
    super(message);
    this.statusCode = statusCode;
    this.data=data
    Error.captureStackTrace(this, this.constructor);
  }
}