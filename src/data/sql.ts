/**
 * The seam between the repositories and whichever SQLite driver is in use.
 *
 * `expo-sqlite` is a native module and cannot run under Jest, so tests run
 * against Node's built-in `node:sqlite` instead. Both speak the same SQL
 * dialect, so the repositories are driver-agnostic and the tests exercise real
 * SQL rather than a mock.
 */

export type SqlValue = string | number | null;
export type SqlRow = Record<string, SqlValue>;
export type SqlParams = readonly SqlValue[];

export interface SqlExecutor {
  /** Runs one or more statements with no parameters and no result. */
  exec(sql: string): Promise<void>;
  /** Runs a single parameterised statement with no result. */
  run(sql: string, params?: SqlParams): Promise<void>;
  all(sql: string, params?: SqlParams): Promise<SqlRow[]>;
  first(sql: string, params?: SqlParams): Promise<SqlRow | null>;
  close(): Promise<void>;
}

export class SqlShapeError extends Error {
  constructor(column: string, expected: string, received: SqlValue | undefined) {
    super(`Column ${column} should be ${expected} but was ${JSON.stringify(received)}`);
    this.name = 'SqlShapeError';
  }
}

export function requireString(row: SqlRow, column: string): string {
  const value = row[column];
  if (typeof value !== 'string') {
    throw new SqlShapeError(column, 'a string', value);
  }
  return value;
}

export function requireNumber(row: SqlRow, column: string): number {
  const value = row[column];
  if (typeof value !== 'number') {
    throw new SqlShapeError(column, 'a number', value);
  }
  return value;
}

export function optionalString(row: SqlRow, column: string): string | null {
  const value = row[column];
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new SqlShapeError(column, 'a string or null', value);
  }
  return value;
}

export function requireBoolean(row: SqlRow, column: string): boolean {
  return requireNumber(row, column) !== 0;
}
