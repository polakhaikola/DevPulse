import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import jwt from 'jsonwebtoken';
import { sendError } from '../utils/response';

/**
 * Custom request interface extending Express Request to safely hold the decoded user payload.
 */
export interface AuthRequest extends Request {
  user?: {
    id: number;
    name: string;
    role: string;
  };
}

/**
 * Middleware to authenticate requests via JWT.
 * Reads from Authorization header (supports "Bearer <token>" or raw token).
 */
export const authenticate = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    sendError(res, StatusCodes.UNAUTHORIZED, 'No token provided');
    return;
  }

  // Support both "Bearer <token>" and raw "<token>" formats
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.split(' ')[1]
    : authHeader;

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured in the environment variables.');
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as {
      id: number;
      name: string;
      role: string;
    };
    req.user = decoded;
    next();
  } catch (error) {
    sendError(res, StatusCodes.UNAUTHORIZED, 'Invalid or expired token');
  }
};

/**
 * Guard middleware to restrict access to users with the 'maintainer' role only.
 * Must run AFTER the authenticate middleware.
 */
export const requireMaintainer = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || req.user.role !== 'maintainer') {
    sendError(
      res,
      StatusCodes.FORBIDDEN,
      'Access denied. Maintainer role required'
    );
    return;
  }
  next();
};
