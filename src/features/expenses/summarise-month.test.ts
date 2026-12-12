import type { Category, Expense } from '@/data/types';
import type { IsoDate } from '@/lib/dates';

import { summariseMonth } from './summarise-month';

let counter = 0;

function expense(categoryId: string, amountMinor: number, spentOn: IsoDate = '2026-11-05'): Expense {
  counter += 1;
  return {
    id: `e-${counter}`,
    amountMinor,
    categoryId,
    spentOn,
    note: null,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
  };
}

function category(id: string, name: string, color = '#000000'): Category {
  return { id, name, color, icon: null, isArchived: false, sortOrder: 0 };
}

const lookup = new Map<string, Category>([
  ['food', category('food', 'Groceries', '#4CAF50')],
  ['taxi', category('taxi', 'Transport', '#42A5F5')],
  ['fun', category('fun', 'Entertainment', '#FFCA28')],
]);

describe('summariseMonth', () => {
  it('returns a zero summary for no expenses', () => {
    expect(summariseMonth([], lookup)).toEqual({ totalMinor: 0, categories: [] });
  });

  it('totals the month and each category', () => {
    const summary = summariseMonth(
      [expense('food', 1000), expense('food', 1010), expense('taxi', 450)],
      lookup
    );

    expect(summary.totalMinor).toBe(2460);
    expect(summary.categories).toHaveLength(2);
    expect(summary.categories[0]).toMatchObject({
      name: 'Groceries',
      color: '#4CAF50',
      totalMinor: 2010,
    });
    expect(summary.categories[1]).toMatchObject({ name: 'Transport', totalMinor: 450 });
  });

  it('orders biggest first', () => {
    const summary = summariseMonth(
      [expense('fun', 100), expense('food', 5000), expense('taxi', 900)],
      lookup
    );

    expect(summary.categories.map((item) => item.name)).toEqual([
      'Groceries',
      'Transport',
      'Entertainment',
    ]);
  });

  it('breaks ties by name so the order never jitters', () => {
    const summary = summariseMonth(
      [expense('taxi', 500), expense('food', 500), expense('fun', 500)],
      lookup
    );

    expect(summary.categories.map((item) => item.name)).toEqual([
      'Entertainment',
      'Groceries',
      'Transport',
    ]);
  });

  it('gives shares that describe the bar widths', () => {
    const summary = summariseMonth([expense('food', 7500), expense('taxi', 2500)], lookup);

    expect(summary.categories[0].share).toBeCloseTo(0.75);
    expect(summary.categories[1].share).toBeCloseTo(0.25);
  });

  it('falls back for a category that is missing from the lookup', () => {
    const summary = summariseMonth([expense('vanished', 100)], lookup);

    expect(summary.categories[0]).toMatchObject({
      categoryId: 'vanished',
      name: 'Uncategorised',
      totalMinor: 100,
    });
  });

  it('includes archived categories, since old expenses still reference them', () => {
    const archived = { ...category('old', 'Old habit', '#AB47BC'), isArchived: true };
    const withArchived = new Map(lookup).set('old', archived);

    const summary = summariseMonth([expense('old', 300), expense('food', 100)], withArchived);

    expect(summary.categories[0]).toMatchObject({ name: 'Old habit', totalMinor: 300 });
  });
});

describe('the per-category totals reconcile exactly', () => {
  it('sums to the month total for awkward cent amounts', () => {
    // Every one of these is a repeating fraction in binary. Summed as floats
    // the parts would not add back up to the whole.
    const amounts = [1, 3, 7, 10, 29, 33, 67, 99, 101, 333, 1010, 1999];
    const expenses = amounts.map((amount, index) =>
      expense(['food', 'taxi', 'fun'][index % 3], amount)
    );

    const summary = summariseMonth(expenses, lookup);
    const partsAddedUp = summary.categories.reduce((sum, item) => sum + item.totalMinor, 0);

    expect(summary.totalMinor).toBe(3692);
    expect(partsAddedUp).toBe(summary.totalMinor);
  });

  it('reconciles across a thousand random amounts', () => {
    const expenses = Array.from({ length: 1000 }, (unused, index) =>
      expense(['food', 'taxi', 'fun'][index % 3], ((index * 37) % 997) + 1)
    );

    const summary = summariseMonth(expenses, lookup);
    const partsAddedUp = summary.categories.reduce((sum, item) => sum + item.totalMinor, 0);

    expect(partsAddedUp).toBe(summary.totalMinor);
    expect(Number.isSafeInteger(summary.totalMinor)).toBe(true);
  });
});
