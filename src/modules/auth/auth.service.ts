import { QueryResult } from 'pg';
import bcrypt from 'bcrypt';
import pool from '../../config/db';

const SALT_ROUNDS = 10;

export interface DBUser {
  id: number;
  name: string;
  email: string;
  password:  string;
  role: 'contributor' | 'maintainer';
  created_at: Date;
  updated_at: Date;
}

export type SafeUser = Omit<DBUser, 'password'>;

/**
 * Find a user by their unique email.
 */
export const findUserByEmail = async (email: string): Promise<DBUser | null> => {
  const queryText = `
    SELECT id, name, email, password, role, created_at, updated_at 
    FROM users 
    WHERE email = $1
  `;
  const result: QueryResult<DBUser> = await pool.query(queryText, [email]);
  return result.rows.length > 0 ? result.rows[0] : null;
};

/**
 * Create a new user record. Hashes the plain text password using bcrypt.
 */
export const createUser = async (
  name: string,
  email: string,
  passwordPlain: string,
  role: 'contributor' | 'maintainer'
): Promise<SafeUser> => {
  const hashedPassword = await bcrypt.hash(passwordPlain, SALT_ROUNDS);

  const queryText = `
    INSERT INTO users (name, email, password, role) 
    VALUES ($1, $2, $3, $4) 
    RETURNING id, name, email, role, created_at, updated_at
  `;
  
  const result: QueryResult<SafeUser> = await pool.query(queryText, [
    name,
    email,
    hashedPassword,
    role,
  ]);
  
  return result.rows[0];
};
