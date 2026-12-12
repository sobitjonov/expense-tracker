import { CategoryInUseError, LastActiveCategoryError } from './category-repository';
import { createTestDatabase, type TestDatabase } from './test-support';

let database: TestDatabase;

beforeEach(async () => {
  database = await createTestDatabase();
});

afterEach(async () => {
  await database.close();
});

describe('seedDefaults', () => {
  it('inserts the default set on an empty table', async () => {
    await expect(database.categories.seedDefaults()).resolves.toBe(8);

    const categories = await database.categories.list();

    expect(categories).toHaveLength(8);
    expect(categories.map((category) => category.name)).toEqual([
      'Groceries',
      'Eating out',
      'Transport',
      'Bills',
      'Shopping',
      'Health',
      'Entertainment',
      'Other',
    ]);
  });

  it('does nothing on a second launch', async () => {
    await database.categories.seedDefaults();

    await expect(database.categories.seedDefaults()).resolves.toBe(0);
    await expect(database.categories.list()).resolves.toHaveLength(8);
  });
});

describe('create', () => {
  it('returns the stored category', async () => {
    const created = await database.categories.create({ name: 'Coffee', color: '#000000' });

    expect(created).toEqual({
      id: 'id-001',
      name: 'Coffee',
      color: '#000000',
      icon: null,
      isArchived: false,
      sortOrder: 0,
    });
    await expect(database.categories.findById('id-001')).resolves.toEqual(created);
  });

  it('trims the name', async () => {
    const created = await database.categories.create({ name: '  Coffee  ', color: '#000000' });

    expect(created.name).toBe('Coffee');
  });

  it('assigns increasing sort orders', async () => {
    const first = await database.categories.create({ name: 'A', color: '#000000' });
    const second = await database.categories.create({ name: 'B', color: '#000000' });

    expect([first.sortOrder, second.sortOrder]).toEqual([0, 1]);
  });

  it('rejects a duplicate name regardless of case', async () => {
    await database.categories.create({ name: 'Coffee', color: '#000000' });

    await expect(
      database.categories.create({ name: 'COFFEE', color: '#111111' })
    ).rejects.toThrow();
  });
});

describe('update', () => {
  it('renames without touching other columns', async () => {
    const created = await database.categories.create({ name: 'Coffee', color: '#000000' });

    await database.categories.update(created.id, { name: 'Caffeine' });

    await expect(database.categories.findById(created.id)).resolves.toEqual({
      ...created,
      name: 'Caffeine',
    });
  });

  it('is a no-op for an empty patch', async () => {
    const created = await database.categories.create({ name: 'Coffee', color: '#000000' });

    await database.categories.update(created.id, {});

    await expect(database.categories.findById(created.id)).resolves.toEqual(created);
  });
});

describe('setArchived visibility', () => {
  it('hides the category from the picker but keeps the row', async () => {
    const created = await database.categories.create({ name: 'Coffee', color: '#000000' });
    // A second category is required: archiving the last active one is refused.
    await database.categories.create({ name: 'Tea', color: '#111111' });

    await database.categories.setArchived(created.id, true);

    await expect(database.categories.list()).resolves.toHaveLength(1);
    await expect(database.categories.list({ includeArchived: true })).resolves.toHaveLength(2);
    await expect(database.categories.findById(created.id)).resolves.toMatchObject({
      isArchived: true,
    });
  });
});

describe('findById', () => {
  it('returns null for an unknown id', async () => {
    await expect(database.categories.findById('nope')).resolves.toBeNull();
  });
});

describe('expenseCount', () => {
  it('is zero for a category nothing uses', async () => {
    const created = await database.categories.create({ name: 'Coffee', color: '#000000' });

    await expect(database.categories.expenseCount(created.id)).resolves.toBe(0);
  });

  it('counts every expense referencing the category', async () => {
    const created = await database.categories.create({ name: 'Coffee', color: '#000000' });
    const other = await database.categories.create({ name: 'Tea', color: '#111111' });

    await database.expenses.create({
      amountMinor: 100,
      categoryId: created.id,
      spentOn: '2026-11-05',
    });
    await database.expenses.create({
      amountMinor: 200,
      categoryId: created.id,
      spentOn: '2026-12-01',
    });
    await database.expenses.create({
      amountMinor: 300,
      categoryId: other.id,
      spentOn: '2026-11-05',
    });

    await expect(database.categories.expenseCount(created.id)).resolves.toBe(2);
    await expect(database.categories.expenseCount(other.id)).resolves.toBe(1);
  });
});

describe('remove', () => {
  it('deletes a category nothing references', async () => {
    const keep = await database.categories.create({ name: 'Keep', color: '#000000' });
    const doomed = await database.categories.create({ name: 'Doomed', color: '#111111' });

    await database.categories.remove(doomed.id);

    await expect(database.categories.findById(doomed.id)).resolves.toBeNull();
    await expect(database.categories.findById(keep.id)).resolves.not.toBeNull();
  });

  it('refuses to delete a category in use, and leaves it intact', async () => {
    const used = await database.categories.create({ name: 'Used', color: '#000000' });
    await database.expenses.create({
      amountMinor: 100,
      categoryId: used.id,
      spentOn: '2026-11-05',
    });

    await expect(database.categories.remove(used.id)).rejects.toThrow(CategoryInUseError);

    await expect(database.categories.findById(used.id)).resolves.toEqual(used);
  });
});

describe('setArchived', () => {
  it('refuses to archive the last active category', async () => {
    const only = await database.categories.create({ name: 'Only', color: '#000000' });

    await expect(database.categories.setArchived(only.id, true)).rejects.toThrow(
      LastActiveCategoryError
    );

    await expect(database.categories.list()).resolves.toHaveLength(1);
  });

  it('archives freely while another active category remains', async () => {
    const first = await database.categories.create({ name: 'First', color: '#000000' });
    await database.categories.create({ name: 'Second', color: '#111111' });

    await database.categories.setArchived(first.id, true);

    await expect(database.categories.list()).resolves.toHaveLength(1);
  });

  it('always allows un-archiving', async () => {
    const first = await database.categories.create({ name: 'First', color: '#000000' });
    await database.categories.create({ name: 'Second', color: '#111111' });
    await database.categories.setArchived(first.id, true);

    await database.categories.setArchived(first.id, false);

    await expect(database.categories.list()).resolves.toHaveLength(2);
  });

  it('does not block re-archiving an already archived category', async () => {
    const first = await database.categories.create({ name: 'First', color: '#000000' });
    await database.categories.create({ name: 'Second', color: '#111111' });
    await database.categories.setArchived(first.id, true);

    // Only one active category is left, but this one is already archived, so
    // the guard's "is this the last active one" test does not apply.
    await expect(database.categories.setArchived(first.id, true)).resolves.toBeUndefined();
  });

  it('keeps an archived category readable, so old expenses still show it', async () => {
    const archived = await database.categories.create({ name: 'Old habit', color: '#AB47BC' });
    await database.categories.create({ name: 'Current', color: '#111111' });
    const expense = await database.expenses.create({
      amountMinor: 450,
      categoryId: archived.id,
      spentOn: '2026-11-05',
    });

    await database.categories.setArchived(archived.id, true);

    // The picker hides it, but the row it is attached to must still render.
    await expect(database.categories.list()).resolves.toHaveLength(1);
    const all = await database.categories.list({ includeArchived: true });
    expect(all.map((category) => category.name)).toContain('Old habit');
    await expect(database.expenses.findById(expense.id)).resolves.toEqual(expense);
  });
});
