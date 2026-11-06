import * as SQLite from 'expo-sqlite';

import type { SqlExecutor, SqlParams, SqlRow } from './sql';

export const DATABASE_NAME = 'expenses.db';

/** Opens the on-device database. Native module: never reachable from Jest. */
export async function openExpoDatabase(name: string = DATABASE_NAME): Promise<SqlExecutor> {
  const db = await SQLite.openDatabaseAsync(name);

  // Off by default on every new SQLite connection, so the REFERENCES clause on
  // expenses.category_id is not enforced without this.
  await db.execAsync('PRAGMA foreign_keys = ON');

  return {
    async exec(sql: string): Promise<void> {
      await db.execAsync(sql);
    },
    async run(sql: string, params: SqlParams = []): Promise<void> {
      await db.runAsync(sql, [...params]);
    },
    async all(sql: string, params: SqlParams = []): Promise<SqlRow[]> {
      return db.getAllAsync<SqlRow>(sql, [...params]);
    },
    async first(sql: string, params: SqlParams = []): Promise<SqlRow | null> {
      return db.getFirstAsync<SqlRow>(sql, [...params]);
    },
    async close(): Promise<void> {
      await db.closeAsync();
    },
  };
}
