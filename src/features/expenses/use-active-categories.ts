import { useEffect, useState } from 'react';

import type { Category } from '@/data/types';
import { useDatabase } from '@/features/database-provider';

export interface ActiveCategories {
  readonly categories: readonly Category[];
  readonly isLoading: boolean;
  readonly error: Error | null;
}

/** Categories offered in the picker: archived ones are deliberately excluded. */
export function useActiveCategories(): ActiveCategories {
  const database = useDatabase();
  const [categories, setCategories] = useState<readonly Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    database.categories.list().then(
      (found) => {
        if (!cancelled) {
          setCategories(found);
          setIsLoading(false);
        }
      },
      (cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause : new Error(String(cause)));
          setIsLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [database]);

  return { categories, isLoading, error };
}
