import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';

import { type SqlExecutor, type SqlParams, type SqlRow, SqlShapeError } from './sql';

/**
 * Test-only driver backed by Node's built-in SQLite.
 *
 * `expo-sqlite` is a native module and cannot load under Jest, so repository
 * tests run their real SQL through this instead. It is synchronous; the async
 * signatures exist only to satisfy `SqlExecutor`.
 */
export function openNodeDatabase(location: string = ':memory:'): SqlExecutor {
  const db = new DatabaseSync(location);
  db.exec('PRAGMA foreign_keys = ON');

  return {
    async exec(sql: string): Promise<void> {
      db.exec(sql);
    },
    async run(sql: string, params: SqlParams = []): Promise<void> {
      db.prepare(sql).run(...params);
    },
    async all(sql: string, params: SqlParams = []): Promise<SqlRow[]> {
      return db.prepare(sql).all(...params).map(toSqlRow);
    },
    async first(sql: string, params: SqlParams = []): Promise<SqlRow | null> {
      const row = db.prepare(sql).get(...params);
      return row === undefined ? null : toSqlRow(row);
    },
    async close(): Promise<void> {
      db.close();
    },
  };
}

/**
 * Narrows Node's wider output union to `SqlValue`.
 *
 * Node can hand back `bigint` (for integers outside the double-safe range) and
 * `Uint8Array` (for BLOBs). This schema stores neither, so both are treated as
 * corruption rather than silently coerced.
 */
function toSqlRow(raw: Record<string, SQLOutputValue>): SqlRow {
  const row: SqlRow = {};

  for (const [column, value] of Object.entries(raw)) {
    if (value === null || typeof value === 'string' || typeof value === 'number') {
      row[column] = value;
    } else if (typeof value === 'bigint') {
      if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
        throw new SqlShapeError(column, 'within safe integer range', String(value));
      }
      row[column] = Number(value);
    } else {
      throw new SqlShapeError(column, 'a string, number or null', null);
    }
  }

  return row;
}
