import { Response } from 'express';

/**
 * Standard success response helper.
 * Uses consistent JSON shape: { success: true, message: string, data?: unknown }
 */
export const sendSuccess = (
  res: Response,
  statusCode: number,
  message: string,
  data?: unknown
): void => {
  res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
  });
};

/**
 * Standard error response helper.
 * Uses consistent JSON shape: { success: false, message: string, errors?: unknown }
 */
export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  errors?: unknown
): void => {
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors !== undefined ? { errors } : {}),
  });
};
