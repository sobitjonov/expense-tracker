import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { Category } from '@/data/types';
import { useDatabase } from '@/features/database-provider';

export interface CategoryListState {
  /** Every category, archived included: the management screen shows both. */
  readonly categories: readonly Category[];
  readonly isLoading: boolean;
  readonly error: Error | null;
  reload: () => void;
}

export function useCategories(): CategoryListState {
  const database = useDatabase();
  const [categories, setCategories] = useState<readonly Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async (): Promise<void> => {
    try {
      setCategories(await database.categories.list({ includeArchived: true }));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      setIsLoading(false);
    }
  }, [database]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return {
    categories,
    isLoading,
    error,
    reload: () => {
      void load();
    },
  };
}
