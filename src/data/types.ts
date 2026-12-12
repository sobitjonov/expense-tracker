import type { IsoDate, IsoMonth } from '@/lib/dates';

export interface Category {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly icon: string | null;
  readonly isArchived: boolean;
  readonly sortOrder: number;
}

export interface NewCategory {
  readonly name: string;
  readonly color: string;
  readonly icon?: string | null;
  readonly sortOrder?: number;
}

export interface CategoryPatch {
  readonly name?: string;
  readonly color?: string;
  readonly icon?: string | null;
  readonly sortOrder?: number;
}

export interface Expense {
  readonly id: string;
  /** Integer minor units (cents). Never a float. */
  readonly amountMinor: number;
  readonly categoryId: string;
  readonly spentOn: IsoDate;
  readonly note: string | null;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface NewExpense {
  readonly amountMinor: number;
  readonly categoryId: string;
  readonly spentOn: IsoDate;
  readonly note?: string | null;
}

export interface ExpensePatch {
  readonly amountMinor?: number;
  readonly categoryId?: string;
  readonly spentOn?: IsoDate;
  readonly note?: string | null;
}

export interface CategoryRepository {
  list(options?: { readonly includeArchived?: boolean }): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  create(input: NewCategory): Promise<Category>;
  update(id: string, patch: CategoryPatch): Promise<void>;
  setArchived(id: string, isArchived: boolean): Promise<void>;
  /** How many expenses reference this category, archived or not. */
  expenseCount(id: string): Promise<number>;
  /**
   * Deletes a category that nothing references.
   *
   * Throws `CategoryInUseError` when any expense uses it: deleting would
   * either orphan that expense or silently change its history. Archive instead.
   */
  remove(id: string): Promise<void>;
  /** Inserts the default set if the table is empty. Returns how many were added. */
  seedDefaults(): Promise<number>;
}

export interface ExpenseRepository {
  create(input: NewExpense): Promise<Expense>;
  findById(id: string): Promise<Expense | null>;
  update(id: string, patch: ExpensePatch): Promise<void>;
  remove(id: string): Promise<void>;
  /**
   * Re-inserts a deleted expense with its original id and timestamps.
   *
   * Undo needs the row back exactly as it was, which `create` cannot do
   * because it mints a new id and new timestamps.
   */
  restore(expense: Expense): Promise<void>;
  /** Newest first. Month is inclusive of its first day, exclusive of the next. */
  listByMonth(month: IsoMonth): Promise<Expense[]>;
}
