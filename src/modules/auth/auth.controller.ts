import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import * as authService from './auth.service';
import { sendSuccess, sendError } from '../../utils/response';
import {
  validateRequired,
  validateEmail,
  validateMinLength,
  validateMaxLength,
  validateEnum,
  collectErrors,
} from '../../utils/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import AppError from '../../utils/AppError';

const ROLES = ['contributor', 'maintainer'] as const;

/**
 * Handles user registration (signup).
 * POST /api/auth/signup
 */
export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role: roleInput } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
  };

  const validationErrors = collectErrors(
    validateRequired(name, 'Name'),
    typeof name === 'string'
      ? validateMaxLength(name.trim(), 100, 'Name')
      : null,
    validateRequired(email, 'Email'),
    typeof email === 'string' ? validateEmail(email.trim().toLowerCase()) : null,
    validateRequired(password, 'Password'),
    typeof password === 'string'
      ? validateMinLength(password, 6, 'Password')
      : null,
    roleInput !== undefined && roleInput !== null && roleInput !== ''
      ? validateEnum(String(roleInput), [...ROLES], 'Role')
      : null
  );

  if (validationErrors.length > 0) {
    sendError(res, StatusCodes.BAD_REQUEST, 'Validation failed', validationErrors);
    return;
  }

  const trimmedName = (name as string).trim();
  const normalizedEmail = (email as string).trim().toLowerCase();
  const role =
    roleInput === undefined || roleInput === null || roleInput === ''
      ? 'contributor'
      : (roleInput as 'contributor' | 'maintainer');

  const existingUser = await authService.findUserByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError('Email already registered', StatusCodes.BAD_REQUEST);
  }

  const newUser = await authService.createUser(
    trimmedName,
    normalizedEmail,
    password as string,
    role
  );

  sendSuccess(
    res,
    StatusCodes.CREATED,
    'User registered successfully',
    newUser
  );
});

/**
 * Handles user authentication (login).
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  const validationErrors = collectErrors(
    validateRequired(email, 'Email'),
    typeof email === 'string' ? validateEmail(email.trim().toLowerCase()) : null,
    validateRequired(password, 'Password')
  );

  if (validationErrors.length > 0) {
    sendError(res, StatusCodes.BAD_REQUEST, 'Validation failed', validationErrors);
    return;
  }

  const normalizedEmail = (email as string).trim().toLowerCase();

  const user = await authService.findUserByEmail(normalizedEmail);
  if (!user) {
    sendError(res, StatusCodes.UNAUTHORIZED, 'Invalid credentials');
    return;
  }

  const isPasswordValid = await bcrypt.compare(
    password as string,
    user.password
  );
  if (!isPasswordValid) {
    sendError(res, StatusCodes.UNAUTHORIZED, 'Invalid credentials');
    return;
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured in the environment variables.');
  }

  const token = jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: '7d',
    }
  );

  const { password: _password, ...safeUser } = user;

  sendSuccess(res, StatusCodes.OK, 'Login successful', {
    token,
    user: safeUser,
  });
});
