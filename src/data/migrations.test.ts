import { currentSchemaVersion, LATEST_SCHEMA_VERSION, migrate } from './migrations';
import { openNodeDatabase } from './node-sql-executor';
import { requireString, type SqlExecutor } from './sql';

async function tableNames(db: SqlExecutor): Promise<string[]> {
  const rows = await db.all("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
  return rows.map((row) => requireString(row, 'name'));
}

describe('migrate', () => {
  it('starts an empty database at version 0', async () => {
    const db = openNodeDatabase();

    await expect(currentSchemaVersion(db)).resolves.toBe(0);

    await db.close();
  });

  it('brings a fresh database to the latest version', async () => {
    const db = openNodeDatabase();

    await expect(migrate(db)).resolves.toBe(LATEST_SCHEMA_VERSION);
    await expect(currentSchemaVersion(db)).resolves.toBe(LATEST_SCHEMA_VERSION);

    await db.close();
  });

  it('creates both tables', async () => {
    const db = openNodeDatabase();
    await migrate(db);

    await expect(tableNames(db)).resolves.toEqual(expect.arrayContaining(['categories', 'expenses']));

    await db.close();
  });

  it('is idempotent', async () => {
    const db = openNodeDatabase();

    await migrate(db);
    // A second run must not re-execute CREATE TABLE, which would throw.
    await expect(migrate(db)).resolves.toBe(LATEST_SCHEMA_VERSION);

    await db.close();
  });

  describe('version 2: icons for the default categories', () => {
    async function iconOf(db: SqlExecutor, name: string): Promise<string | null> {
      const row = await db.first('SELECT icon FROM categories WHERE name = ?', [name]);
      const icon = row?.icon;
      return typeof icon === 'string' ? icon : null;
    }

    // A database as M1 to M6 left it: seeded rows with NULL icons, at version 1.
    async function aVersionOneDatabase(): Promise<SqlExecutor> {
      const db = openNodeDatabase();
      await migrate(db);
      const insert = (id: string, name: string, icon: string | null) =>
        db.run(
          'INSERT INTO categories (id, name, color, icon, is_archived, sort_order) VALUES (?, ?, ?, ?, 0, 0)',
          [id, name, '#4CAF50', icon]
        );
      await insert('a', 'Groceries', null);
      await insert('b', 'Food shop', null);
      await insert('c', 'Bills', 'custom');
      await db.exec('PRAGMA user_version = 1');
      return db;
    }

    it('gives a seeded default its icon', async () => {
      const db = await aVersionOneDatabase();

      await expect(migrate(db)).resolves.toBe(LATEST_SCHEMA_VERSION);
      await expect(iconOf(db, 'Groceries')).resolves.toBe('cart');

      await db.close();
    });

    it('leaves a renamed default without one, for the generic tag', async () => {
      const db = await aVersionOneDatabase();

      await migrate(db);
      await expect(iconOf(db, 'Food shop')).resolves.toBeNull();

      await db.close();
    });

    it('never overwrites an icon that is already set', async () => {
      const db = await aVersionOneDatabase();

      await migrate(db);
      await expect(iconOf(db, 'Bills')).resolves.toBe('custom');

      await db.close();
    });
  });
});
