import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';
import { StatusCodes } from 'http-status-codes';

export interface AppError extends Error {
  status?: number;
  errors?: unknown;
}

/**
 * Global Express Error Handling Middleware.
 * Captures all unhandled synchronous/asynchronous errors in the request pipeline.
 */
export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  const status = err.status || StatusCodes.INTERNAL_SERVER_ERROR;
  const message = err.message || 'Internal Server Error';

  // Log error stack/info on the server side
  console.error(`[Error Middleware]: ${message}`, {
    status,
    errors: err.errors,
    stack: err.stack,
  });

  sendError(res, status, message, err.errors);
};
