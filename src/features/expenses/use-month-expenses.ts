import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import type { Category } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import type { IsoMonth } from '@/lib/dates';

import { groupExpensesByDay, type DayGroup } from './group-expenses-by-day';

export interface MonthExpenses {
  readonly groups: readonly DayGroup[];
  /** Includes archived categories: old expenses still need their name and colour. */
  readonly categoriesById: ReadonlyMap<string, Category>;
  readonly isLoading: boolean;
  readonly error: Error | null;
  reload: () => void;
}

export function useMonthExpenses(month: IsoMonth): MonthExpenses {
  const database = useDatabase();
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

  // Reloads whenever this screen regains focus, which is what makes a new
  // expense appear after the add screen pops.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  return {
    groups,
    categoriesById,
    isLoading,
    error,
    reload: () => {
      void load();
    },
  };
}
