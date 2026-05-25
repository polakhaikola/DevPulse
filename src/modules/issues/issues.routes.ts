import { Router } from 'express';
import {
  authenticate,
  requireMaintainer,
} from '../../middleware/authMiddleware';
import * as issuesController from './issues.controller';

const router = Router();

// Public endpoint to get all issues
router.get('/', issuesController.getAllIssues);

// Protected endpoint to create an issue
router.post('/', authenticate, issuesController.createIssue);

// Public endpoint to get a single issue
router.get('/:id', issuesController.getIssue);

// Protected endpoint to update an issue
router.patch('/:id', authenticate, issuesController.updateIssue);

// Maintainer-only endpoint to delete an issue
router.delete(
  '/:id',
  authenticate,
  requireMaintainer,
  issuesController.deleteIssue
);

export default router;
