import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { Category } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import type { IsoMonth } from '@/lib/dates';

import { groupExpensesByDay, type DayGroup } from './group-expenses-by-day';
import { useUndo } from './undo-provider';

export interface MonthExpenses {
  readonly groups: readonly DayGroup[];
  /** Includes archived categories: old expenses still need their name and colour. */
  readonly categoriesById: ReadonlyMap<string, Category>;
  readonly isLoading: boolean;
  readonly error: Error | null;
  /** Clears a failure and loads again, showing the loading state meanwhile. */
  retry: () => void;
}

export function useMonthExpenses(month: IsoMonth): MonthExpenses {
  const database = useDatabase();
  const { restoreCount } = useUndo();
  const [groups, setGroups] = useState<readonly DayGroup[]>([]);
  const [categories, setCategories] = useState<readonly Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async (): Promise<void> => {
    try {
      const [found, allCategories] = await Promise.all([
        database.expenses.listByMonth(month),
        database.categories.list({ includeArchived: true }),
      ]);

      setGroups(groupExpensesByDay(found));
      setCategories(allCategories);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      setIsLoading(false);
    }
  }, [database, month]);

  // Covers returning from the add or edit screen, which is the usual way the
  // data changes while this list exists.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  // An undo lands while this screen is already focused, so focus alone will
  // never fire again. The ref means this reacts to a restore actually
  // happening, rather than re-fetching whenever `load` changes identity.
  const handledRestores = useRef(restoreCount);

  useEffect(() => {
    if (handledRestores.current === restoreCount) {
      return;
    }

    handledRestores.current = restoreCount;
    void load();
  }, [restoreCount, load]);

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  return {
    groups,
    categoriesById,
    isLoading,
    error,
    retry: () => {
      setError(null);
      setIsLoading(true);
      void load();
    },
  };
}
