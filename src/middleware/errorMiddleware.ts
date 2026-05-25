import { Request, Response, NextFunction } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { sendError } from '../utils/response';
import { StatusCodes } from 'http-status-codes';
import AppError from '../utils/AppError';

interface PgError extends Error {
  code?: string;
}

/**
 * Global Express Error Handling Middleware.
 * Handles operational errors, database constraints, JWT failures, and unexpected errors.
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  // Case 1: AppError (operational)
  if (err instanceof AppError && err.isOperational) {
    sendError(res, err.statusCode, err.message);
    return;
  }

  const pgErr = err as PgError;

  // Case 2: PostgreSQL unique violation
  if (pgErr.code === '23505') {
    sendError(res, StatusCodes.BAD_REQUEST, 'Email already registered');
    return;
  }

  // Case 3: PostgreSQL check constraint violation
  if (pgErr.code === '23514') {
    sendError(res, StatusCodes.BAD_REQUEST, 'Invalid value provided');
    return;
  }

  // Case 4: JWT errors
  if (err instanceof JsonWebTokenError) {
    sendError(res, StatusCodes.UNAUTHORIZED, 'Invalid token');
    return;
  }

  if (err instanceof TokenExpiredError) {
    sendError(res, StatusCodes.UNAUTHORIZED, 'Token has expired');
    return;
  }

  // Case 5: Malformed JSON body
  if (err instanceof SyntaxError && 'body' in err) {
    sendError(res, StatusCodes.BAD_REQUEST, 'Invalid JSON in request body');
    return;
  }

  // Case 6: Unexpected / programming errors
  if (process.env.NODE_ENV !== 'production') {
    console.error('Unexpected error:', err);
  } else {
    console.error('Unexpected error:', err.message);
  }
  sendError(
    res,
    StatusCodes.INTERNAL_SERVER_ERROR,
    'Something went wrong. Please try again later'
  );
};
