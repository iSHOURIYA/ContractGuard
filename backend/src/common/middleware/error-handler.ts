import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const requestId = req.header('x-request-id') ?? crypto.randomUUID();
  const appError = error instanceof AppError ? error : undefined;
  const statusCode = appError?.statusCode ?? 500;

  res.status(statusCode).json({
    success: false,
    error: {
      code: appError?.code ?? 'INTERNAL_ERROR',
      message: appError?.message ?? 'An unexpected error occurred',
      ...(appError?.details ? { details: appError.details } : {}),
    },
    requestId,
  });
};
