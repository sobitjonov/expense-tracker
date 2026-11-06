import { createCategoryRepository } from './category-repository';
import { createExpenseRepository } from './expense-repository';
import { openExpoDatabase } from './expo-sql-executor';
import { migrate } from './migrations';
import type { SqlExecutor } from './sql';
import type { CategoryRepository, ExpenseRepository } from './types';

export interface Database {
  readonly db: SqlExecutor;
  readonly categories: CategoryRepository;
  readonly expenses: ExpenseRepository;
}

/**
 * Opens the on-device database, applies any pending migrations, and seeds the
 * default categories on a first launch.
 *
 * Migrating here rather than at build time is deliberate: the database file
 * belongs to the installed app, so the only moment its schema can be brought
 * forward is when that app starts.
 */
export async function openDatabase(): Promise<Database> {
  const db = await openExpoDatabase();
  await migrate(db);

  const categories = createCategoryRepository(db);
  await categories.seedDefaults();

  return { db, categories, expenses: createExpenseRepository(db) };
}
