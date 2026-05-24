import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import * as authService from './auth.service';
import { sendSuccess, sendError } from '../../utils/response';

/**
 * Handles user registration (signup).
 * POST /api/auth/signup
 */
export const signup = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, email, password } = req.body;
    let { role } = req.body;

    // 1. Validations: required fields
    if (!name || !email || !password) {
      sendError(
        res,
        StatusCodes.BAD_REQUEST,
        'Name, email, and password are required'
      );
      return;
    }

    // 2. Validate and default role
    if (!role) {
      role = 'contributor';
    }

    if (role !== 'contributor' && role !== 'maintainer') {
      sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Role must be 'contributor' or 'maintainer'"
      );
      return;
    }

    // 3. Unique email validation
    const existingUser = await authService.findUserByEmail(email);
    if (existingUser) {
      sendError(res, StatusCodes.BAD_REQUEST, 'Email already exists');
      return;
    }

    // 4. Create user
    const newUser = await authService.createUser(
      name,
      email,
      password,
      role as 'contributor' | 'maintainer'
    );

    // 5. Send success response
    sendSuccess(
      res,
      StatusCodes.CREATED,
      'User registered successfully',
      newUser
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Handles user authentication (login).
 * POST /api/auth/login
 */
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    // 1. Validation: required fields
    if (!email || !password) {
      sendError(res, StatusCodes.BAD_REQUEST, 'Email and password are required');
      return;
    }

    // 2. Find user by email
    const user = await authService.findUserByEmail(email);
    if (!user) {
      sendError(res, StatusCodes.UNAUTHORIZED, 'Invalid credentials');
      return;
    }

    // 3. Validate password credentials
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      sendError(res, StatusCodes.UNAUTHORIZED, 'Invalid credentials');
      return;
    }

    // 4. Generate JWT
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

    // 5. Construct safe user object to return (exclude password)
    const { password: _, ...safeUser } = user;

    // 6. Send response
    sendSuccess(res, StatusCodes.OK, 'Login successful', {
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
};
