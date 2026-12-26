export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: readonly unknown[] | undefined;

  public constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: readonly unknown[],
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
