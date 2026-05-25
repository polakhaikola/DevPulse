import { QueryResult } from 'pg';
import pool from '../../config/db';
import AppError from '../../utils/AppError';
import { StatusCodes } from 'http-status-codes';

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

export type IssueDetail = Omit<DBIssue, 'reporter_id'> & {
  reporter: {
    id: number;
    name: string;
    role: string;
  };
};

export type UpdateIssueFields = Partial<{
  title: string;
  description: string;
  type: 'bug' | 'feature_request';
  status: 'open' | 'in_progress' | 'resolved';
}>;

const mergeReporter = (
  issue: DBIssue,
  reporter: { id: number; name: string; role: string }
): IssueDetail => {
  const { reporter_id: _reporterId, ...issueWithoutReporterId } = issue;
  return {
    ...issueWithoutReporterId,
    reporter,
  };
};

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
): Promise<IssueDetail[]> => {
  const values: string[] = [];
  let queryText =
    'SELECT id, title, description, type, status, reporter_id, created_at, updated_at FROM issues WHERE 1=1';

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

  const reporterIds = Array.from(
    new Set(issues.map((issue) => issue.reporter_id))
  );

  const usersQuery = 'SELECT id, name, role FROM users WHERE id = ANY($1)';
  const usersResult: QueryResult<{ id: number; name: string; role: string }> =
    await pool.query(usersQuery, [reporterIds]);

  const reporterMap: Record<number, { id: number; name: string; role: string }> =
    {};
  for (const user of usersResult.rows) {
    reporterMap[user.id] = {
      id: user.id,
      name: user.name,
      role: user.role,
    };
  }

  return issues.map((issue) =>
    mergeReporter(
      issue,
      reporterMap[issue.reporter_id] ?? {
        id: issue.reporter_id,
        name: 'Unknown',
        role: 'contributor',
      }
    )
  );
};

/**
 * Fetches a single issue by ID with reporter resolved via a separate query (no JOINs).
 */
export const getIssueById = async (id: number): Promise<IssueDetail> => {
  const issueResult: QueryResult<DBIssue> = await pool.query(
    'SELECT * FROM issues WHERE id = $1',
    [id]
  );

  if (issueResult.rows.length === 0) {
    throw new AppError('Issue not found', StatusCodes.NOT_FOUND);
  }

  const issue = issueResult.rows[0];

  const userResult: QueryResult<{ id: number; name: string; role: string }> =
    await pool.query('SELECT id, name, role FROM users WHERE id = $1', [
      issue.reporter_id,
    ]);

  const reporter = userResult.rows[0] ?? {
    id: issue.reporter_id,
    name: 'Unknown',
    role: 'contributor',
  };

  return mergeReporter(issue, reporter);
};

/**
 * Partially updates an issue. Only provided fields are updated; updated_at is always refreshed.
 */
export const updateIssue = async (
  id: number,
  fields: UpdateIssueFields
): Promise<DBIssue> => {
  const keys = Object.keys(fields) as Array<keyof UpdateIssueFields>;

  const setClauses = keys.map((key, index) => `${String(key)} = $${index + 1}`);
  setClauses.push('updated_at = NOW()');

  const fieldValues = keys.map((key) => {
    const value = fields[key];
    if (value === undefined) {
      throw new Error('Update fields must not contain undefined values');
    }
    return value;
  });
  const values: (string | number)[] = [...fieldValues, id];

  const queryText = `
    UPDATE issues SET ${setClauses.join(', ')}
    WHERE id = $${values.length}
    RETURNING *
  `;

  const result: QueryResult<DBIssue> = await pool.query(queryText, values);
  return result.rows[0];
};

/**
 * Deletes an issue by ID.
 */
export const deleteIssue = async (id: number): Promise<void> => {
  await pool.query('DELETE FROM issues WHERE id = $1', [id]);
};
