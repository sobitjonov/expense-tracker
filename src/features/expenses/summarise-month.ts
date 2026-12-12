import type { Category, Expense } from '@/data/types';
import { UNKNOWN_CATEGORY_COLOR } from '@/features/categories/category-palette';

export interface CategorySummary {
  readonly categoryId: string;
  readonly name: string;
  readonly color: string;
  /** The category's icon key, null where it has none. */
  readonly icon: string | null;
  readonly totalMinor: number;
  /** Share of the month total, 0 to 1, for the bar width. */
  readonly share: number;
}

export interface MonthSummary {
  readonly totalMinor: number;
  /** Biggest first; ties broken by name so the order never jitters. */
  readonly categories: readonly CategorySummary[];
}

const UNKNOWN_NAME = 'Uncategorised';

/**
 * Totals a month's expenses overall and per category.
 *
 * Summed in memory from the same expenses the list renders, rather than with a
 * SQL GROUP BY. One source of truth means the breakdown cannot disagree with
 * the list, and a month holds too few rows for the query to be worth it.
 *
 * Every total is an integer sum of integers, so the per-category totals add up
 * to `totalMinor` exactly, with no rounding to reconcile.
 */
export function summariseMonth(
  expenses: readonly Expense[],
  categoriesById: ReadonlyMap<string, Category>
): MonthSummary {
  const totals = new Map<string, number>();
  let totalMinor = 0;

  for (const expense of expenses) {
    totalMinor += expense.amountMinor;
    totals.set(expense.categoryId, (totals.get(expense.categoryId) ?? 0) + expense.amountMinor);
  }

  const categories = [...totals]
    .map(([categoryId, categoryTotal]) => {
      const category = categoriesById.get(categoryId);

      return {
        categoryId,
        name: category?.name ?? UNKNOWN_NAME,
        color: category?.color ?? UNKNOWN_CATEGORY_COLOR,
        icon: category?.icon ?? null,
        totalMinor: categoryTotal,
        // Guarded because a month with no expenses has a zero total, and the
        // bars would otherwise be NaN wide.
        share: totalMinor === 0 ? 0 : categoryTotal / totalMinor,
      };
    })
    .sort((a, b) => b.totalMinor - a.totalMinor || a.name.localeCompare(b.name));

  return { totalMinor, categories };
}
