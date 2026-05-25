import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/authMiddleware';
import * as issuesService from './issues.service';
import { UpdateIssueFields } from './issues.service';
import { sendSuccess, sendError } from '../../utils/response';
import {
  validateRequired,
  validateMinLength,
  validateMaxLength,
  validateEnum,
  collectErrors,
} from '../../utils/validate';
import { asyncHandler } from '../../utils/asyncHandler';

const ISSUE_TYPES = ['bug', 'feature_request'] as const;
const ISSUE_STATUSES = ['open', 'in_progress', 'resolved'] as const;
const SORT_OPTIONS = ['newest', 'oldest'] as const;

const parseIssueId = (idParam: string): number | null => {
  const id = Number(idParam);
  return Number.isNaN(id) ? null : id;
};

const isRecognizedUpdateField = (key: string): boolean =>
  key === 'title' ||
  key === 'description' ||
  key === 'type' ||
  key === 'status';

/**
 * Handles creation of a new issue.
 * POST /api/issues
 */
export const createIssue = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { title, description, type } = req.body as {
      title?: string;
      description?: string;
      type?: string;
    };

    const validationErrors = collectErrors(
      validateRequired(title, 'Title'),
      typeof title === 'string'
        ? validateMaxLength(title, 150, 'Title')
        : null,
      validateRequired(description, 'Description'),
      typeof description === 'string'
        ? validateMinLength(description, 20, 'Description')
        : null,
      validateRequired(type, 'Type'),
      typeof type === 'string'
        ? validateEnum(type, [...ISSUE_TYPES], 'Type')
        : null
    );

    if (validationErrors.length > 0) {
      sendError(
        res,
        StatusCodes.BAD_REQUEST,
        'Validation failed',
        validationErrors
      );
      return;
    }

    const newIssue = await issuesService.createIssue(
      title as string,
      description as string,
      type as 'bug' | 'feature_request',
      req.user!.id
    );

    sendSuccess(
      res,
      StatusCodes.CREATED,
      'Issue created successfully',
      newIssue
    );
  }
);

/**
 * Handles listing of all issues (public endpoint).
 * GET /api/issues
 */
export const getAllIssues = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const sortParam =
      typeof req.query.sort === 'string' ? req.query.sort : undefined;
    const typeParam =
      typeof req.query.type === 'string' ? req.query.type : undefined;
    const statusParam =
      typeof req.query.status === 'string' ? req.query.status : undefined;

    const sort =
      sortParam && SORT_OPTIONS.includes(sortParam as (typeof SORT_OPTIONS)[number])
        ? sortParam
        : undefined;

    if (
      typeParam &&
      !ISSUE_TYPES.includes(typeParam as (typeof ISSUE_TYPES)[number])
    ) {
      sendSuccess(res, StatusCodes.OK, 'Issues fetched successfully', []);
      return;
    }

    if (
      statusParam &&
      !ISSUE_STATUSES.includes(statusParam as (typeof ISSUE_STATUSES)[number])
    ) {
      sendSuccess(res, StatusCodes.OK, 'Issues fetched successfully', []);
      return;
    }

    const issues = await issuesService.getAllIssues(sort, typeParam, statusParam);
    sendSuccess(res, StatusCodes.OK, 'Issues fetched successfully', issues);
  }
);

/**
 * Handles fetching a single issue by ID (public endpoint).
 * GET /api/issues/:id
 */
export const getIssue = asyncHandler(async (req: Request, res: Response) => {
  const id = parseIssueId(req.params.id);
  if (id === null) {
    sendError(res, StatusCodes.BAD_REQUEST, 'Invalid issue ID');
    return;
  }

  const issue = await issuesService.getIssueById(id);
  sendSuccess(res, StatusCodes.OK, 'Issue fetched successfully', issue);
});

/**
 * Handles partial update of an issue with role-based permission rules.
 * PATCH /api/issues/:id
 */
export const updateIssue = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const id = parseIssueId(req.params.id);
    if (id === null) {
      sendError(res, StatusCodes.BAD_REQUEST, 'Invalid issue ID');
      return;
    }

    const body = req.body as Record<string, unknown>;
    const bodyKeys = Object.keys(body);
    const hasRecognizedField = bodyKeys.some(isRecognizedUpdateField);

    if (bodyKeys.length === 0 || !hasRecognizedField) {
      sendError(res, StatusCodes.BAD_REQUEST, 'No valid fields to update');
      return;
    }

    const issue = await issuesService.getIssueById(id);

    if (req.user!.role === 'contributor') {
      if (issue.reporter.id !== req.user!.id) {
        sendError(
          res,
          StatusCodes.FORBIDDEN,
          'You can only update your own issues'
        );
        return;
      }

      if (issue.status !== 'open') {
        sendError(
          res,
          StatusCodes.CONFLICT,
          'You can only update issues that are still open'
        );
        return;
      }

      if ('status' in body) {
        sendError(
          res,
          StatusCodes.FORBIDDEN,
          'Contributors are not allowed to change issue status'
        );
        return;
      }
    }

    const title =
      body.title !== undefined ? String(body.title) : undefined;
    const description =
      body.description !== undefined ? String(body.description) : undefined;
    const type =
      body.type !== undefined ? String(body.type) : undefined;
    const status =
      body.status !== undefined ? String(body.status) : undefined;

    const validationErrors = collectErrors(
      title !== undefined ? validateMaxLength(title, 150, 'Title') : null,
      description !== undefined
        ? validateMinLength(description, 20, 'Description')
        : null,
      type !== undefined
        ? validateEnum(type, [...ISSUE_TYPES], 'Type')
        : null,
      status !== undefined && req.user!.role === 'maintainer'
        ? validateEnum(status, [...ISSUE_STATUSES], 'Status')
        : null
    );

    if (validationErrors.length > 0) {
      sendError(
        res,
        StatusCodes.BAD_REQUEST,
        'Validation failed',
        validationErrors
      );
      return;
    }

    const fields: UpdateIssueFields = {};

    if (req.user!.role === 'maintainer') {
      if (title !== undefined) fields.title = title;
      if (description !== undefined) fields.description = description;
      if (type !== undefined) fields.type = type as 'bug' | 'feature_request';
      if (status !== undefined) {
        fields.status = status as 'open' | 'in_progress' | 'resolved';
      }
    } else {
      if (title !== undefined) fields.title = title;
      if (description !== undefined) fields.description = description;
      if (type !== undefined) fields.type = type as 'bug' | 'feature_request';
    }

    if (Object.keys(fields).length === 0) {
      sendError(res, StatusCodes.BAD_REQUEST, 'No valid fields to update');
      return;
    }

    const updatedIssue = await issuesService.updateIssue(id, fields);
    sendSuccess(res, StatusCodes.OK, 'Issue updated successfully', updatedIssue);
  }
);

/**
 * Handles deletion of an issue (maintainer only).
 * DELETE /api/issues/:id
 */
export const deleteIssue = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const id = parseIssueId(req.params.id);
    if (id === null) {
      sendError(res, StatusCodes.BAD_REQUEST, 'Invalid issue ID');
      return;
    }

    await issuesService.getIssueById(id);
    await issuesService.deleteIssue(id);
    sendSuccess(res, StatusCodes.OK, 'Issue deleted successfully');
  }
);
