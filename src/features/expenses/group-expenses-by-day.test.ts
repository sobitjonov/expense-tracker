import type { Expense } from '@/data/types';
import type { IsoDate } from '@/lib/dates';

import { groupExpensesByDay } from './group-expenses-by-day';

let counter = 0;

function expense(spentOn: IsoDate, amountMinor: number): Expense {
  counter += 1;
  return {
    id: `id-${counter}`,
    amountMinor,
    categoryId: 'cat-1',
    spentOn,
    note: null,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
  };
}

describe('groupExpensesByDay', () => {
  it('returns nothing for an empty list', () => {
    expect(groupExpensesByDay([])).toEqual([]);
  });

  it('sums a single day exactly', () => {
    const groups = groupExpensesByDay([
      expense('2026-11-05', 1234),
      expense('2026-11-05', 866),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].spentOn).toBe('2026-11-05');
    expect(groups[0].totalMinor).toBe(2100);
    expect(groups[0].expenses).toHaveLength(2);
  });

  it('keeps the order the expenses arrived in', () => {
    const groups = groupExpensesByDay([
      expense('2026-11-05', 100),
      expense('2026-11-03', 200),
      expense('2026-11-04', 300),
    ]);

    expect(groups.map((group) => group.spentOn)).toEqual([
      '2026-11-05',
      '2026-11-03',
      '2026-11-04',
    ]);
  });

  it('regroups expenses for the same day that are not adjacent', () => {
    const groups = groupExpensesByDay([
      expense('2026-11-05', 100),
      expense('2026-11-04', 200),
      expense('2026-11-05', 300),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ spentOn: '2026-11-05', totalMinor: 400 });
    expect(groups[1]).toMatchObject({ spentOn: '2026-11-04', totalMinor: 200 });
  });

  it('keeps day totals exact across many cent-level amounts', () => {
    const many = Array.from({ length: 100 }, () => expense('2026-11-05', 1010));

    expect(groupExpensesByDay(many)[0].totalMinor).toBe(101000);
  });

  it('preserves per-expense order within a day', () => {
    const groups = groupExpensesByDay([
      expense('2026-11-05', 111),
      expense('2026-11-05', 222),
    ]);

    expect(groups[0].expenses.map((item) => item.amountMinor)).toEqual([111, 222]);
  });
});
