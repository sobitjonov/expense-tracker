import { toMinor } from '@/lib/money';

import { createTestDatabase, FIXED_CLOCK_START, type TestDatabase } from './test-support';
import type { Category } from './types';

let database: TestDatabase;
let category: Category;

beforeEach(async () => {
  database = await createTestDatabase();
  category = await database.categories.create({ name: 'Groceries', color: '#4CAF50' });
});

afterEach(async () => {
  await database.close();
});

describe('create', () => {
  it('round-trips an expense', async () => {
    const created = await database.expenses.create({
      amountMinor: toMinor('12.34'),
      categoryId: category.id,
      spentOn: '2026-11-05',
      note: 'Weekly shop',
    });

    expect(created).toEqual({
      id: 'id-002',
      amountMinor: 1234,
      categoryId: category.id,
      spentOn: '2026-11-05',
      note: 'Weekly shop',
      createdAt: FIXED_CLOCK_START,
      updatedAt: FIXED_CLOCK_START,
    });
    await expect(database.expenses.findById(created.id)).resolves.toEqual(created);
  });

  it('stores an empty or whitespace note as null', async () => {
    const blank = await database.expenses.create({
      amountMinor: 100,
      categoryId: category.id,
      spentOn: '2026-11-05',
      note: '   ',
    });
    const missing = await database.expenses.create({
      amountMinor: 100,
      categoryId: category.id,
      spentOn: '2026-11-05',
    });

    expect(blank.note).toBeNull();
    expect(missing.note).toBeNull();
  });

  it.each([[0], [-1], [12.5], [Number.NaN]])('rejects an amount of %p', async (amountMinor) => {
    await expect(
      database.expenses.create({ amountMinor, categoryId: category.id, spentOn: '2026-11-05' })
    ).rejects.toThrow(RangeError);
  });

  it.each([['2026-11-5'], ['05-11-2026'], ['2026-13-01'], ['']])(
    'rejects a spentOn of %p',
    async (spentOn) => {
      await expect(
        database.expenses.create({ amountMinor: 100, categoryId: category.id, spentOn })
      ).rejects.toThrow();
    }
  );

  it('rejects an unknown category, because foreign keys are enforced', async () => {
    await expect(
      database.expenses.create({
        amountMinor: 100,
        categoryId: 'does-not-exist',
        spentOn: '2026-11-05',
      })
    ).rejects.toThrow();
  });
});

describe('update', () => {
  it('changes the amount and bumps updatedAt', async () => {
    const created = await database.expenses.create({
      amountMinor: 1234,
      categoryId: category.id,
      spentOn: '2026-11-05',
    });

    database.advanceClock(60_000);
    await database.expenses.update(created.id, { amountMinor: 5000 });

    await expect(database.expenses.findById(created.id)).resolves.toEqual({
      ...created,
      amountMinor: 5000,
      updatedAt: FIXED_CLOCK_START + 60_000,
    });
  });

  it('clears a note when passed null', async () => {
    const created = await database.expenses.create({
      amountMinor: 1234,
      categoryId: category.id,
      spentOn: '2026-11-05',
      note: 'Weekly shop',
    });

    await database.expenses.update(created.id, { note: null });

    await expect(database.expenses.findById(created.id)).resolves.toMatchObject({ note: null });
  });

  it('is a no-op for an empty patch', async () => {
    const created = await database.expenses.create({
      amountMinor: 1234,
      categoryId: category.id,
      spentOn: '2026-11-05',
    });

    database.advanceClock(60_000);
    await database.expenses.update(created.id, {});

    await expect(database.expenses.findById(created.id)).resolves.toEqual(created);
  });

  it('rejects an invalid amount', async () => {
    const created = await database.expenses.create({
      amountMinor: 1234,
      categoryId: category.id,
      spentOn: '2026-11-05',
    });

    await expect(database.expenses.update(created.id, { amountMinor: 0 })).rejects.toThrow(
      RangeError
    );
  });
});

describe('remove', () => {
  it('deletes the expense', async () => {
    const created = await database.expenses.create({
      amountMinor: 1234,
      categoryId: category.id,
      spentOn: '2026-11-05',
    });

    await database.expenses.remove(created.id);

    await expect(database.expenses.findById(created.id)).resolves.toBeNull();
  });
});

describe('listByMonth', () => {
  beforeEach(async () => {
    const days = ['2026-10-31', '2026-11-01', '2026-11-15', '2026-11-30', '2026-12-01'];
    for (const spentOn of days) {
      await database.expenses.create({ amountMinor: 100, categoryId: category.id, spentOn });
    }
  });

  it('includes both edges of the month and excludes the neighbours', async () => {
    const found = await database.expenses.listByMonth('2026-11');

    expect(found.map((expense) => expense.spentOn)).toEqual([
      '2026-11-30',
      '2026-11-15',
      '2026-11-01',
    ]);
  });

  it('handles the December to January boundary', async () => {
    await expect(database.expenses.listByMonth('2026-12')).resolves.toHaveLength(1);
  });

  it('returns an empty list for a month with nothing in it', async () => {
    await expect(database.expenses.listByMonth('2025-01')).resolves.toEqual([]);
  });

  it('orders newest first, then by insertion order within a day', async () => {
    database.advanceClock(1000);
    await database.expenses.create({
      amountMinor: 999,
      categoryId: category.id,
      spentOn: '2026-11-15',
    });

    const found = await database.expenses.listByMonth('2026-11');
    const fifteenth = found.filter((expense) => expense.spentOn === '2026-11-15');

    expect(fifteenth.map((expense) => expense.amountMinor)).toEqual([999, 100]);
  });

  it('rejects a malformed month', async () => {
    await expect(database.expenses.listByMonth('2026-13')).rejects.toThrow();
  });
});

describe('restore', () => {
  it('puts a deleted expense back exactly as it was', async () => {
    const created = await database.expenses.create({
      amountMinor: 1234,
      categoryId: category.id,
      spentOn: '2026-11-05',
      note: 'Weekly shop',
    });

    await database.expenses.remove(created.id);
    await expect(database.expenses.findById(created.id)).resolves.toBeNull();

    // Time passes between the delete and the undo, so this also proves the
    // original timestamps survive rather than being reset to now.
    database.advanceClock(30_000);
    await database.expenses.restore(created);

    await expect(database.expenses.findById(created.id)).resolves.toEqual(created);
  });

  it('returns the expense to its month listing', async () => {
    const created = await database.expenses.create({
      amountMinor: 500,
      categoryId: category.id,
      spentOn: '2026-11-15',
    });

    await database.expenses.remove(created.id);
    await expect(database.expenses.listByMonth('2026-11')).resolves.toEqual([]);

    await database.expenses.restore(created);

    await expect(database.expenses.listByMonth('2026-11')).resolves.toEqual([created]);
  });

  it('refuses to restore over an id that still exists', async () => {
    const created = await database.expenses.create({
      amountMinor: 500,
      categoryId: category.id,
      spentOn: '2026-11-15',
    });

    await expect(database.expenses.restore(created)).rejects.toThrow();
  });

  it('refuses to restore an expense whose category has since gone', async () => {
    const doomed = await database.categories.create({ name: 'Temporary', color: '#000000' });
    const created = await database.expenses.create({
      amountMinor: 500,
      categoryId: doomed.id,
      spentOn: '2026-11-15',
    });

    await database.expenses.remove(created.id);
    await database.db.run('DELETE FROM categories WHERE id = ?', [doomed.id]);

    await expect(database.expenses.restore(created)).rejects.toThrow();
  });
});
