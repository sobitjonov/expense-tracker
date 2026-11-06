import { createId, type IdGenerator } from './ids';
import type { SqlValue } from './sql';

/**
 * Injected so tests can be deterministic: a fixed id sequence and a fixed
 * clock mean assertions compare exact values instead of matching patterns.
 */
export interface RepositoryOptions {
  readonly newId?: IdGenerator;
  readonly now?: () => number;
}

export interface ResolvedRepositoryOptions {
  readonly newId: IdGenerator;
  readonly now: () => number;
}

export function resolveOptions(options: RepositoryOptions = {}): ResolvedRepositoryOptions {
  return {
    newId: options.newId ?? createId,
    now: options.now ?? (() => Date.now()),
  };
}

/** A column to assign, or `undefined` to leave that column untouched. */
export type Assignment = readonly [column: string, value: SqlValue | undefined];

/**
 * Builds the SET clause of an UPDATE from the assignments that are present.
 *
 * Callers pass column names as literals rather than deriving them from patch
 * keys: nothing reaches the SQL string uncontrolled, and the compiler checks
 * each value against the column it is bound to.
 */
export function buildAssignments(assignments: readonly Assignment[]): {
  clause: string;
  values: SqlValue[];
} {
  const clause: string[] = [];
  const values: SqlValue[] = [];

  for (const [column, value] of assignments) {
    if (value === undefined) {
      continue;
    }
    clause.push(`${column} = ?`);
    values.push(value);
  }

  return { clause: clause.join(', '), values };
}
