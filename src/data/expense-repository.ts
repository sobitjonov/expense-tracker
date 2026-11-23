import { assertIsoDate, firstDayOfMonth, firstDayOfNextMonth, type IsoMonth } from '@/lib/dates';

import { buildAssignments, resolveOptions, type RepositoryOptions } from './repository-options';
import {
  optionalString,
  requireNumber,
  requireString,
  type SqlExecutor,
  type SqlRow,
} from './sql';
import type { Expense, ExpensePatch, ExpenseRepository, NewExpense } from './types';

export function createExpenseRepository(
  db: SqlExecutor,
  options: RepositoryOptions = {}
): ExpenseRepository {
  const { newId, now } = resolveOptions(options);

  return {
    async create(input: NewExpense): Promise<Expense> {
      assertAmount(input.amountMinor);
      const timestamp = now();

      const expense: Expense = {
        id: newId(),
        amountMinor: input.amountMinor,
        categoryId: input.categoryId,
        spentOn: assertIsoDate(input.spentOn),
        note: normaliseNote(input.note),
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      await db.run(
        `INSERT INTO expenses (id, amount_minor, category_id, spent_on, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          expense.id,
          expense.amountMinor,
          expense.categoryId,
          expense.spentOn,
          expense.note,
          expense.createdAt,
          expense.updatedAt,
        ]
      );

      return expense;
    },

    async findById(id: string): Promise<Expense | null> {
      const row = await db.first('SELECT * FROM expenses WHERE id = ?', [id]);
      return row === null ? null : toExpense(row);
    },

    async update(id: string, patch: ExpensePatch): Promise<void> {
      if (patch.amountMinor !== undefined) {
        assertAmount(patch.amountMinor);
      }
      if (patch.spentOn !== undefined) {
        assertIsoDate(patch.spentOn);
      }

      const { clause, values } = buildAssignments([
        ['amount_minor', patch.amountMinor],
        ['category_id', patch.categoryId],
        ['spent_on', patch.spentOn],
        ['note', 'note' in patch ? normaliseNote(patch.note) : undefined],
      ]);

      if (clause === '') {
        return;
      }

      await db.run(`UPDATE expenses SET ${clause}, updated_at = ? WHERE id = ?`, [
        ...values,
        now(),
        id,
      ]);
    },

    async remove(id: string): Promise<void> {
      await db.run('DELETE FROM expenses WHERE id = ?', [id]);
    },

    async restore(expense: Expense): Promise<void> {
      await db.run(
        `INSERT INTO expenses (id, amount_minor, category_id, spent_on, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          expense.id,
          expense.amountMinor,
          expense.categoryId,
          expense.spentOn,
          expense.note,
          expense.createdAt,
          expense.updatedAt,
        ]
      );
    },

    async listByMonth(month: IsoMonth): Promise<Expense[]> {
      // Half-open range on an indexed TEXT column, rather than
      // strftime('%Y-%m', spent_on) = ?, which cannot use the index.
      const rows = await db.all(
        `SELECT * FROM expenses
         WHERE spent_on >= ? AND spent_on < ?
         ORDER BY spent_on DESC, created_at DESC`,
        [firstDayOfMonth(month), firstDayOfNextMonth(month)]
      );
      return rows.map(toExpense);
    },
  };
}

function assertAmount(amountMinor: number): void {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new RangeError(`amountMinor must be a positive integer, got ${amountMinor}`);
  }
}

function normaliseNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

function toExpense(row: SqlRow): Expense {
  return {
    id: requireString(row, 'id'),
    amountMinor: requireNumber(row, 'amount_minor'),
    categoryId: requireString(row, 'category_id'),
    spentOn: requireString(row, 'spent_on'),
    note: optionalString(row, 'note'),
    createdAt: requireNumber(row, 'created_at'),
    updatedAt: requireNumber(row, 'updated_at'),
  };
}
