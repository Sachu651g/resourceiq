import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  details?: unknown;
}

export function createError(message: string, statusCode: number, code: string, details?: unknown): AppError {
  const err: AppError = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  err.details = details;
  return err;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: AppError, req: Request, res: Response, _next: NextFunction): void {
  const requestId = req.requestId || uuidv4();

  const statusCodeMap: Record<string, number> = {
    VALIDATION_FAILED: 400,
    UNAUTHENTICATED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    FILE_TOO_LARGE: 413,
    UNSUPPORTED_FORMAT: 415,
    INVALID_TRANSITION: 422,
    RATE_LIMITED: 429,
    GEMINI_UNAVAILABLE: 503,
  };

  const statusCode = err.statusCode || statusCodeMap[err.code || ''] || 500;
  const code = err.code || 'INTERNAL_ERROR';

  if (statusCode >= 500) {
    console.error(`[${requestId}] ${statusCode} ${code}: ${err.message}`, err.stack);
  }

  res.status(statusCode).json({
    error: {
      code,
      message: err.message || 'An unexpected error occurred',
      ...(err.details !== undefined && { details: err.details }),
    },
    requestId,
  });
}
