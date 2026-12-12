import { requireNumber, type SqlExecutor } from './sql';

interface Migration {
  readonly version: number;
  readonly statements: readonly string[];
}

const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE categories (
         id TEXT PRIMARY KEY NOT NULL,
         name TEXT NOT NULL,
         color TEXT NOT NULL,
         icon TEXT,
         is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
         sort_order INTEGER NOT NULL DEFAULT 0
       )`,
      `CREATE UNIQUE INDEX categories_name_unique ON categories (name COLLATE NOCASE)`,
      // amount_minor is cents, so a CHECK here is the last line of defence
      // against a float or a zero reaching the table.
      `CREATE TABLE expenses (
         id TEXT PRIMARY KEY NOT NULL,
         amount_minor INTEGER NOT NULL CHECK (amount_minor > 0 AND amount_minor = CAST(amount_minor AS INTEGER)),
         category_id TEXT NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
         spent_on TEXT NOT NULL CHECK (spent_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
         note TEXT,
         created_at INTEGER NOT NULL,
         updated_at INTEGER NOT NULL
       )`,
      `CREATE INDEX expenses_spent_on ON expenses (spent_on)`,
      `CREATE INDEX expenses_category_id ON expenses (category_id)`,
    ],
  },
  {
    // Installs seeded before M7 have NULL icons. Matched by the seeded name,
    // so a default the user has renamed keeps NULL and shows the generic tag;
    // a category whose icon is already set is never overwritten. The values
    // are fixed literals, mirroring DEFAULT_CATEGORIES at the time of writing.
    version: 2,
    statements: [
      ['Groceries', 'cart'],
      ['Eating out', 'fork-knife'],
      ['Transport', 'bus'],
      ['Bills', 'bolt'],
      ['Shopping', 'bag'],
      ['Health', 'heart'],
      ['Entertainment', 'ticket'],
      ['Other', 'tag'],
    ].map(
      ([name, icon]) =>
        `UPDATE categories SET icon = '${icon}' WHERE icon IS NULL AND name = '${name}'`
    ),
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

export async function currentSchemaVersion(db: SqlExecutor): Promise<number> {
  const row = await db.first('PRAGMA user_version');
  return row === null ? 0 : requireNumber(row, 'user_version');
}

/**
 * Brings the database up to `LATEST_SCHEMA_VERSION`, returning the version reached.
 *
 * Version tracking uses SQLite's own `user_version` pragma rather than a
 * metadata table: it costs nothing, cannot drift from the file it describes,
 * and needs no bootstrapping migration of its own.
 */
export async function migrate(db: SqlExecutor): Promise<number> {
  let version = await currentSchemaVersion(db);

  for (const migration of MIGRATIONS) {
    if (migration.version <= version) {
      continue;
    }

    await db.exec('BEGIN');
    try {
      for (const statement of migration.statements) {
        await db.exec(statement);
      }
      // PRAGMA cannot take a bound parameter. The value is an integer literal
      // from the list above, never user input.
      await db.exec(`PRAGMA user_version = ${migration.version}`);
      await db.exec('COMMIT');
    } catch (error) {
      await db.exec('ROLLBACK');
      throw error;
    }

    version = migration.version;
  }

  return version;
}
