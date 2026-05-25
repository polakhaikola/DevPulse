import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { StatusCodes } from 'http-status-codes';
import authRoutes from './modules/auth/auth.routes';
import issueRoutes from './modules/issues/issues.routes';
import { errorHandler } from './middleware/errorMiddleware';
import { sendError, sendSuccess } from './utils/response';

dotenv.config();

const app = express();

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim())
  : ['http://localhost:3000', 'http://localhost:5000'];

app.use(
  cors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void
    ) => {
      if (!origin) {
        return callback(null, true);
      }
      if (
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV !== 'production'
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);

app.get('/api/health', (req: Request, res: Response) => {
  sendSuccess(res, StatusCodes.OK, 'DevPulse API is running', {
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.use('*', (req: Request, res: Response) => {
  sendError(res, StatusCodes.NOT_FOUND, `Route ${req.originalUrl} not found`);
});

app.use(errorHandler);

export default app;
