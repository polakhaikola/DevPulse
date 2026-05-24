import { QueryResult } from 'pg';
import pool from '../../config/db';

export interface DBIssue {
  id: number;
  title: string;
  description: string;
  type: 'bug' | 'feature_request';
  status: 'open' | 'in_progress' | 'resolved';
  reporter_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface IssueWithReporter extends DBIssue {
  reporter: {
    id: number;
    name: string;
    role: string;
  };
}

/**
 * Creates a new issue in the database.
 */
export const createIssue = async (
  title: string,
  description: string,
  type: 'bug' | 'feature_request',
  reporterId: number
): Promise<DBIssue> => {
  const queryText = `
    INSERT INTO issues (title, description, type, reporter_id) 
    VALUES ($1, $2, $3, $4) 
    RETURNING id, title, description, type, status, reporter_id, created_at, updated_at
  `;

  const result: QueryResult<DBIssue> = await pool.query(queryText, [
    title,
    description,
    type,
    reporterId,
  ]);

  return result.rows[0];
};

/**
 * Fetches all issues with optional filters (type, status) and sorting,
 * resolving the reporter data with a separate batch query (no JOINs).
 */
export const getAllIssues = async (
  sort?: string,
  type?: string,
  status?: string
): Promise<IssueWithReporter[]> => {
  const values: string[] = [];
  let queryText = 'SELECT id, title, description, type, status, reporter_id, created_at, updated_at FROM issues WHERE 1=1';

  if (type) {
    values.push(type);
    queryText += ` AND type = $${values.length}`;
  }

  if (status) {
    values.push(status);
    queryText += ` AND status = $${values.length}`;
  }

  if (sort === 'oldest') {
    queryText += ' ORDER BY created_at ASC';
  } else {
    queryText += ' ORDER BY created_at DESC';
  }

  const issuesResult: QueryResult<DBIssue> = await pool.query(queryText, values);
  const issues = issuesResult.rows;

  if (issues.length === 0) {
    return [];
  }

  // Batch query to resolve reporter data
  const reporterIds = Array.from(new Set(issues.map((issue) => issue.reporter_id)));

  const usersQuery = 'SELECT id, name, role FROM users WHERE id = ANY($1)';
  const usersResult: QueryResult<{ id: number; name: string; role: string }> = await pool.query(usersQuery, [reporterIds]);

  const reporterMap: Record<number, { id: number; name: string; role: string }> = {};
  for (const user of usersResult.rows) {
    reporterMap[user.id] = {
      id: user.id,
      name: user.name,
      role: user.role,
    };
  }

  // Merge in application code
  const issuesWithReporter: IssueWithReporter[] = issues.map((issue) => ({
    ...issue,
    reporter: reporterMap[issue.reporter_id] || {
      id: issue.reporter_id,
      name: 'Unknown',
      role: 'contributor',
    },
  }));

  return issuesWithReporter;
};
