import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useDatabase } from '@/features/database-provider';
import type { IsoMonth } from '@/lib/dates';

import { summariseMonth, type MonthSummary } from './summarise-month';

const EMPTY: MonthSummary = { totalMinor: 0, categories: [] };

export interface MonthSummaryState {
  readonly summary: MonthSummary;
  readonly isLoading: boolean;
  readonly error: Error | null;
  /** Clears a failure and loads again, showing the loading state meanwhile. */
  retry: () => void;
}

export function useMonthSummary(month: IsoMonth): MonthSummaryState {
  const database = useDatabase();
  const [summary, setSummary] = useState<MonthSummary>(EMPTY);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const [expenses, categories] = await Promise.all([
        database.expenses.listByMonth(month),
        // Archived included: an expense from a retired category still has to
        // appear in the breakdown with its name and colour.
        database.categories.list({ includeArchived: true }),
      ]);

      setSummary(
        summariseMonth(expenses, new Map(categories.map((category) => [category.id, category])))
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      setIsLoading(false);
    }
  }, [database, month]);

  // Re-runs when `month` changes as well as on focus, because changing the
  // month gives `load` a new identity.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return {
    summary,
    isLoading,
    error,
    retry: () => {
      void load();
    },
  };
}
