import { createCategoryRepository } from './category-repository';
import { createExpenseRepository } from './expense-repository';
import { migrate } from './migrations';
import { openNodeDatabase } from './node-sql-executor';
import type { SqlExecutor } from './sql';
import type { CategoryRepository, ExpenseRepository } from './types';

export const FIXED_CLOCK_START = 1_700_000_000_000;

export interface TestDatabase {
  readonly db: SqlExecutor;
  readonly categories: CategoryRepository;
  readonly expenses: ExpenseRepository;
  advanceClock(milliseconds: number): void;
  close(): Promise<void>;
}

/**
 * A migrated in-memory database with both repositories wired to a deterministic
 * id sequence and clock, so tests can assert exact values.
 *
 * Only ever imported from tests: it pulls in `node:sqlite`, which does not
 * exist in the React Native bundle.
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const db = openNodeDatabase(':memory:');
  await migrate(db);

  let counter = 0;
  const newId = (): string => `id-${String((counter += 1)).padStart(3, '0')}`;

  let clock = FIXED_CLOCK_START;
  const now = (): number => clock;

  return {
    db,
    categories: createCategoryRepository(db, { newId }),
    expenses: createExpenseRepository(db, { newId, now }),
    advanceClock(milliseconds: number): void {
      clock += milliseconds;
    },
    close: () => db.close(),
  };
}
