import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { Category } from '@/data/types';
import { useDatabase } from '@/features/database-provider';

/**
 * Temporary M1 probe: proves on device that the database migrated and seeded.
 * Replaced by the real expense list in M2.
 */
export default function HomeScreen() {
  const { categories } = useDatabase();
  const [seeded, setSeeded] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    categories.list().then(
      (found) => {
        if (!cancelled) {
          setSeeded(found);
        }
      },
      (cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [categories]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="subtitle">Expense Tracker</ThemedText>

        {error !== null ? (
          <ThemedText type="small">Failed: {error}</ThemedText>
        ) : (
          <ThemedText type="smallBold">
            {seeded === null ? 'Reading categories...' : `${seeded.length} categories seeded`}
          </ThemedText>
        )}

        {seeded?.map((category) => (
          <ThemedText key={category.id} type="small" style={{ color: category.color }}>
            {category.name}
          </ThemedText>
        ))}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
