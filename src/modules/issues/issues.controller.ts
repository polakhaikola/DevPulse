import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/authMiddleware';
import * as issuesService from './issues.service';
import { sendSuccess, sendError } from '../../utils/response';

/**
 * Handles creation of a new issue.
 * POST /api/issues
 */
export const createIssue = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { title, description, type } = req.body;

    // Validate authentication
    if (!req.user || !req.user.id) {
      sendError(res, StatusCodes.UNAUTHORIZED, 'Invalid or expired token');
      return;
    }

    // 1. Validations: title is required
    if (!title) {
      sendError(res, StatusCodes.BAD_REQUEST, 'Title is required');
      return;
    }

    // 2. Validations: description is required and min 20 chars
    if (!description) {
      sendError(res, StatusCodes.BAD_REQUEST, 'Description is required');
      return;
    }

    if (description.length < 20) {
      sendError(
        res,
        StatusCodes.BAD_REQUEST,
        'Description must be at least 20 characters'
      );
      return;
    }

    // 3. Validations: type must be 'bug' or 'feature_request'
    if (type !== 'bug' && type !== 'feature_request') {
      sendError(
        res,
        StatusCodes.BAD_REQUEST,
        'Type must be bug or feature_request'
      );
      return;
    }

    // Create issue
    const newIssue = await issuesService.createIssue(
      title,
      description,
      type,
      req.user.id
    );

    sendSuccess(
      res,
      StatusCodes.CREATED,
      'Issue created successfully',
      newIssue
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Handles listing of all issues (public endpoint).
 * GET /api/issues
 */
export const getAllIssues = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { sort, type, status } = req.query;

    const issues = await issuesService.getAllIssues(
      sort as string | undefined,
      type as string | undefined,
      status as string | undefined
    );

    sendSuccess(res, StatusCodes.OK, 'Issues fetched successfully', issues);
  } catch (error) {
    next(error);
  }
};
