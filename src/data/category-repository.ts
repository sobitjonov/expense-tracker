import { buildAssignments, resolveOptions, type RepositoryOptions } from './repository-options';
import {
  optionalString,
  requireBoolean,
  requireNumber,
  requireString,
  type SqlExecutor,
  type SqlRow,
} from './sql';
import type { Category, CategoryPatch, CategoryRepository, NewCategory } from './types';

/**
 * `icon` is an app-level key, not an SF Symbol name: the data layer stays
 * free of iOS vocabulary, so a future sync target or platform can map the same
 * key to its own glyph. The UI maps keys to symbols in category-icons.ts.
 */
export const DEFAULT_CATEGORIES: readonly (Omit<NewCategory, 'sortOrder' | 'icon'> & {
  readonly icon: string;
})[] = [
  { name: 'Groceries', color: '#4CAF50', icon: 'cart' },
  { name: 'Eating out', color: '#FF7043', icon: 'fork-knife' },
  { name: 'Transport', color: '#42A5F5', icon: 'bus' },
  { name: 'Bills', color: '#8D6E63', icon: 'bolt' },
  { name: 'Shopping', color: '#AB47BC', icon: 'bag' },
  { name: 'Health', color: '#EF5350', icon: 'heart' },
  { name: 'Entertainment', color: '#FFCA28', icon: 'ticket' },
  { name: 'Other', color: '#78909C', icon: 'tag' },
];

export class CategoryInUseError extends Error {
  constructor(categoryId: string, count: number) {
    super(
      `Category ${categoryId} is used by ${count} expense(s) and cannot be deleted. Archive it instead.`
    );
    this.name = 'CategoryInUseError';
  }
}

/**
 * Archiving every category would leave the add-expense form with no choices
 * and no way to record anything, so the last active one is pinned.
 */
export class LastActiveCategoryError extends Error {
  constructor() {
    super('At least one category must stay active.');
    this.name = 'LastActiveCategoryError';
  }
}

export function createCategoryRepository(
  db: SqlExecutor,
  options: RepositoryOptions = {}
): CategoryRepository {
  const { newId } = resolveOptions(options);

  async function nextSortOrder(): Promise<number> {
    const row = await db.first('SELECT COALESCE(MAX(sort_order), -1) AS highest FROM categories');
    return row === null ? 0 : requireNumber(row, 'highest') + 1;
  }

  async function countExpenses(id: string): Promise<number> {
    const row = await db.first('SELECT COUNT(*) AS total FROM expenses WHERE category_id = ?', [
      id,
    ]);
    return row === null ? 0 : requireNumber(row, 'total');
  }

  async function countActive(): Promise<number> {
    const row = await db.first('SELECT COUNT(*) AS total FROM categories WHERE is_archived = 0');
    return row === null ? 0 : requireNumber(row, 'total');
  }

  async function isActive(id: string): Promise<boolean> {
    const row = await db.first('SELECT is_archived FROM categories WHERE id = ?', [id]);
    return row !== null && !requireBoolean(row, 'is_archived');
  }

  return {
    async list({ includeArchived = false } = {}): Promise<Category[]> {
      const rows = await db.all(
        includeArchived
          ? 'SELECT * FROM categories ORDER BY sort_order, name COLLATE NOCASE'
          : 'SELECT * FROM categories WHERE is_archived = 0 ORDER BY sort_order, name COLLATE NOCASE'
      );
      return rows.map(toCategory);
    },

    async findById(id: string): Promise<Category | null> {
      const row = await db.first('SELECT * FROM categories WHERE id = ?', [id]);
      return row === null ? null : toCategory(row);
    },

    async create(input: NewCategory): Promise<Category> {
      const category: Category = {
        id: newId(),
        name: input.name.trim(),
        color: input.color,
        icon: input.icon ?? null,
        isArchived: false,
        sortOrder: input.sortOrder ?? (await nextSortOrder()),
      };

      await db.run(
        `INSERT INTO categories (id, name, color, icon, is_archived, sort_order)
         VALUES (?, ?, ?, ?, 0, ?)`,
        [category.id, category.name, category.color, category.icon, category.sortOrder]
      );

      return category;
    },

    async update(id: string, patch: CategoryPatch): Promise<void> {
      const { clause, values } = buildAssignments([
        ['name', patch.name?.trim()],
        ['color', patch.color],
        ['icon', 'icon' in patch ? (patch.icon ?? null) : undefined],
        ['sort_order', patch.sortOrder],
      ]);

      if (clause === '') {
        return;
      }

      await db.run(`UPDATE categories SET ${clause} WHERE id = ?`, [...values, id]);
    },

    async expenseCount(id: string): Promise<number> {
      return countExpenses(id);
    },

    async remove(id: string): Promise<void> {
      const used = await countExpenses(id);

      if (used > 0) {
        throw new CategoryInUseError(id, used);
      }

      await db.run('DELETE FROM categories WHERE id = ?', [id]);
    },

    async setArchived(id: string, isArchived: boolean): Promise<void> {
      if (isArchived && (await isActive(id)) && (await countActive()) <= 1) {
        throw new LastActiveCategoryError();
      }

      await db.run('UPDATE categories SET is_archived = ? WHERE id = ?', [isArchived ? 1 : 0, id]);
    },

    async seedDefaults(): Promise<number> {
      const existing = await db.first('SELECT COUNT(*) AS total FROM categories');
      if (existing !== null && requireNumber(existing, 'total') > 0) {
        return 0;
      }

      let inserted = 0;
      for (const [index, preset] of DEFAULT_CATEGORIES.entries()) {
        await db.run(
          `INSERT INTO categories (id, name, color, icon, is_archived, sort_order)
           VALUES (?, ?, ?, ?, 0, ?)`,
          [newId(), preset.name, preset.color, preset.icon, index]
        );
        inserted += 1;
      }

      return inserted;
    },
  };
}

function toCategory(row: SqlRow): Category {
  return {
    id: requireString(row, 'id'),
    name: requireString(row, 'name'),
    color: requireString(row, 'color'),
    icon: optionalString(row, 'icon'),
    isArchived: requireBoolean(row, 'is_archived'),
    sortOrder: requireNumber(row, 'sort_order'),
  };
}
