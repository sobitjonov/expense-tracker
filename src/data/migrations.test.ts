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
});
