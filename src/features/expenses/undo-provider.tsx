import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { Expense } from '@/data/types';
import { useDatabase } from '@/features/database-provider';

/** How long the undo offer stays on screen. */
export const UNDO_WINDOW_MS = 6000;

export interface UndoApi {
  /** Shows the undo offer for an expense that has just been deleted. */
  offerUndo: (expense: Expense) => void;
  /**
   * Increments whenever a restore lands.
   *
   * The list reloads when it regains focus, but an undo happens while the list
   * is already focused, so it needs a separate signal that the data changed.
   */
  readonly restoreCount: number;
}

const UndoContext = createContext<UndoApi | null>(null);

export function useUndo(): UndoApi {
  const api = useContext(UndoContext);

  if (api === null) {
    throw new Error('useUndo must be called inside an UndoProvider');
  }

  return api;
}

export function UndoProvider({ children }: { readonly children: ReactNode }) {
  const database = useDatabase();
  const [pending, setPending] = useState<Expense | null>(null);
  const [restoreCount, setRestoreCount] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);

  const offerUndo = useCallback((expense: Expense) => {
    setFailure(null);
    setPending(expense);
  }, []);

  useEffect(() => {
    if (pending === null) {
      return;
    }

    // Letting the offer lapse is the confirmation. There is no dialog asking
    // whether the user meant it, because undo makes the mistake cheap.
    const timer = setTimeout(() => setPending(null), UNDO_WINDOW_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [pending]);

  async function undo(expense: Expense): Promise<void> {
    setPending(null);

    try {
      await database.expenses.restore(expense);
      setRestoreCount((count) => count + 1);
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : String(cause));
    }
  }

  return (
    <UndoContext.Provider value={{ offerUndo, restoreCount }}>
      {children}

      {pending !== null ? (
        <View style={styles.toast} pointerEvents="box-none">
          <View style={styles.pill}>
            <ThemedText type="small" style={styles.label}>
              Expense deleted
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Undo delete"
              hitSlop={10}
              onPress={() => void undo(pending)}
            >
              <ThemedText type="smallBold" style={styles.action}>
                Undo
              </ThemedText>
            </Pressable>
          </View>
        </View>
      ) : null}

      {failure !== null ? (
        <View style={styles.toast} pointerEvents="box-none">
          <View style={styles.pill}>
            <ThemedText type="small" style={styles.label}>
              Could not undo: {failure}
            </ThemedText>
          </View>
        </View>
      ) : null}
    </UndoContext.Provider>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 96,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: '#2E3135',
    maxWidth: 480,
  },
  label: {
    color: '#FFFFFF',
  },
  action: {
    color: '#5BB0FF',
  },
});
