import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { StatusCodes } from 'http-status-codes';
import authRoutes from './modules/auth/auth.routes';
import issueRoutes from './modules/issues/issues.routes';
import { errorHandler } from './middleware/errorMiddleware';
import { sendError } from './utils/response';

dotenv.config();

const app = express();

// Enable Cross-Origin Resource Sharing
app.use(cors());

// Parse incoming JSON payloads
app.use(express.json());

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(StatusCodes.OK).json({ status: 'OK', timestamp: new Date() });
});

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);

// Catch-all route for unmatched paths (404 Handler)
app.use((req: Request, res: Response) => {
  sendError(
    res,
    StatusCodes.NOT_FOUND,
    `Cannot ${req.method} ${req.originalUrl}`
  );
});

// Global Centralized Error Handling Middleware
app.use(errorHandler);

export default app;
