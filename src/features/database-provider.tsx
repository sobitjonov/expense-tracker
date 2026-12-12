import * as SplashScreen from 'expo-splash-screen';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { ErrorState, LoadingState } from '@/components/screen-states';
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

export interface DatabaseProviderProps {
  readonly children: ReactNode;
  /**
   * An already-open database. Tests pass one backed by `node:sqlite`, since
   * `expo-sqlite` is a native module that cannot load under Jest.
   */
  readonly value?: Database;
}

export function DatabaseProvider({ children, value }: DatabaseProviderProps) {
  const [opened, setOpened] = useState<Database | null>(null);
  const [error, setError] = useState<Error | null>(null);

  // Derived rather than copied into state: an injected database needs no
  // effect at all, and assigning it in one would cause a cascading render.
  const database = value ?? opened;

  useEffect(() => {
    if (value !== undefined) {
      return;
    }

    let cancelled = false;

    openDatabase().then(
      (result) => {
        if (!cancelled) {
          setOpened(result);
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
  }, [value]);

  const isSettled = database !== null || error !== null;

  // Hidden on failure as well as success. A splash that never lifts would
  // hide the error below, and look like a hung app instead of a broken one.
  useEffect(() => {
    if (isSettled) {
      SplashScreen.hide();
    }
  }, [isSettled]);

  if (error !== null) {
    // Surfaced rather than swallowed: a failed migration must not look like an
    // empty expense list, which would read as data loss.
    return (
      <ThemedView style={styles.fill}>
        <ErrorState title="The database could not be opened" error={error} />
      </ThemedView>
    );
  }

  if (database === null) {
    return (
      <ThemedView style={styles.fill}>
        <LoadingState />
      </ThemedView>
    );
  }

  return <DatabaseContext.Provider value={database}>{children}</DatabaseContext.Provider>;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
