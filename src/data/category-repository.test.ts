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

describe('setArchived', () => {
  it('hides the category from the picker but keeps the row', async () => {
    const created = await database.categories.create({ name: 'Coffee', color: '#000000' });

    await database.categories.setArchived(created.id, true);

    await expect(database.categories.list()).resolves.toEqual([]);
    await expect(database.categories.list({ includeArchived: true })).resolves.toHaveLength(1);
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
