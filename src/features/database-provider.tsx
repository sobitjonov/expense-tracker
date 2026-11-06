import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { openDatabase, type Database } from '@/data/database';

const DatabaseContext = createContext<Database | null>(null);

export function useDatabase(): Database {
  const database = useContext(DatabaseContext);

  if (database === null) {
    throw new Error('useDatabase must be called inside a DatabaseProvider');
  }

  return database;
}

export function DatabaseProvider({ children }: { readonly children: ReactNode }) {
  const [database, setDatabase] = useState<Database | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    openDatabase().then(
      (opened) => {
        if (!cancelled) {
          setDatabase(opened);
        }
      },
      (cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause : new Error(String(cause)));
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  if (error !== null) {
    // Surfaced rather than swallowed: a failed migration must not look like an
    // empty expense list, which would read as data loss.
    return (
      <ThemedView style={styles.centre}>
        <ThemedText type="smallBold">The database could not be opened</ThemedText>
        <ThemedText type="small">{error.message}</ThemedText>
      </ThemedView>
    );
  }

  if (database === null) {
    return (
      <ThemedView style={styles.centre}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  return <DatabaseContext.Provider value={database}>{children}</DatabaseContext.Provider>;
}

const styles = StyleSheet.create({
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
});
