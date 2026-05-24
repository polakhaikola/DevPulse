import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware';
import * as issuesController from './issues.controller';

const router = Router();

// Public endpoint to get all issues
router.get('/', issuesController.getAllIssues);

// Protected endpoint to create an issue
router.post('/', authenticate, issuesController.createIssue);

export default router;
