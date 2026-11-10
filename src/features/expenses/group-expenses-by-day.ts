import type { Expense } from '@/data/types';
import type { IsoDate } from '@/lib/dates';

export interface DayGroup {
  readonly spentOn: IsoDate;
  /** Exact sum in minor units. Never computed from formatted or float values. */
  readonly totalMinor: number;
  readonly expenses: readonly Expense[];
}

/**
 * Groups expenses into days, preserving the order they arrive in.
 *
 * `listByMonth` already returns newest-first, so the caller's ordering is the
 * display ordering and this does no sorting of its own. Keeping it that way
 * means there is exactly one place that decides sort order: the SQL.
 */
export function groupExpensesByDay(expenses: readonly Expense[]): DayGroup[] {
  const groups = new Map<IsoDate, { totalMinor: number; expenses: Expense[] }>();

  for (const expense of expenses) {
    const existing = groups.get(expense.spentOn);

    if (existing === undefined) {
      groups.set(expense.spentOn, { totalMinor: expense.amountMinor, expenses: [expense] });
    } else {
      existing.totalMinor += expense.amountMinor;
      existing.expenses.push(expense);
    }
  }

  return [...groups].map(([spentOn, group]) => ({
    spentOn,
    totalMinor: group.totalMinor,
    expenses: group.expenses,
  }));
}
