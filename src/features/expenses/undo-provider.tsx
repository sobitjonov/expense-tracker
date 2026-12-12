import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { Expense } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import { useScreenReaderEnabled } from '@/hooks/use-screen-reader-enabled';
import { useTheme } from '@/hooks/use-theme';

/** How long the undo offer stays on screen. */
export const UNDO_WINDOW_MS = 6000;

/**
 * The same offer while VoiceOver is running. Six seconds is enough to see a
 * toast and tap it, but not to hear the announcement and then swipe through
 * the screen to reach the Undo button.
 */
export const UNDO_WINDOW_SCREEN_READER_MS = 20000;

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
  const theme = useTheme();
  const isScreenReaderEnabled = useScreenReaderEnabled();
  const [pending, setPending] = useState<Expense | null>(null);
  const [restoreCount, setRestoreCount] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);

  const windowMs = isScreenReaderEnabled ? UNDO_WINDOW_SCREEN_READER_MS : UNDO_WINDOW_MS;

  const offerUndo = useCallback((expense: Expense) => {
    setFailure(null);
    setPending(expense);
    // Queued rather than spoken at once: this fires as the edit screen closes,
    // and VoiceOver would otherwise cut it off to read the screen underneath.
    AccessibilityInfo.announceForAccessibilityWithOptions('Expense deleted. Undo is available.', {
      queue: true,
    });
  }, []);

  useEffect(() => {
    if (pending === null) {
      return;
    }

    // Letting the offer lapse is the confirmation. There is no dialog asking
    // whether the user meant it, because undo makes the mistake cheap.
    const timer = setTimeout(() => setPending(null), windowMs);

    return () => {
      clearTimeout(timer);
    };
  }, [pending, windowMs]);

  useEffect(() => {
    if (failure === null) {
      return;
    }

    const timer = setTimeout(() => setFailure(null), windowMs);

    return () => {
      clearTimeout(timer);
    };
  }, [failure, windowMs]);

  async function undo(expense: Expense): Promise<void> {
    setPending(null);

    try {
      await database.expenses.restore(expense);
      setRestoreCount((count) => count + 1);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setFailure(message);
      AccessibilityInfo.announceForAccessibility(`Could not undo: ${message}`);
    }
  }

  return (
    <UndoContext.Provider value={{ offerUndo, restoreCount }}>
      {children}

      {pending !== null ? (
        <View style={styles.toast} pointerEvents="box-none">
          <View style={[styles.pill, { backgroundColor: theme.toast }]}>
            <ThemedText type="subheadline" style={[styles.label, { color: theme.onToast }]}>
              Expense deleted
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Undo delete"
              hitSlop={10}
              onPress={() => void undo(pending)}
            >
              <ThemedText type="subheadlineEmphasized" style={{ color: theme.toastAction }}>
                Undo
              </ThemedText>
            </Pressable>
          </View>
        </View>
      ) : null}

      {failure !== null ? (
        <View style={styles.toast} pointerEvents="box-none">
          <View style={[styles.pill, { backgroundColor: theme.toast }]}>
            <ThemedText type="subheadline" style={[styles.label, { color: theme.onToast }]}>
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
    maxWidth: 480,
  },
  label: {
    flexShrink: 1,
  },
});
