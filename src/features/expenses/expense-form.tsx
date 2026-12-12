import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorState, LoadingState } from '@/components/screen-states';
import { Stepper } from '@/components/stepper';
import { DISPLAY_MAX_FONT_SCALE, ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { Expense } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import { useTheme } from '@/hooks/use-theme';
import { readableTextOn } from '@/lib/contrast';
import { formatDayLabel, shiftDays, todayIso } from '@/lib/dates';
import { confirmSaved } from '@/lib/haptics';
import { fromMinor } from '@/lib/money';

import { parseAmount } from './parse-amount';
import { useActiveCategories } from './use-active-categories';
import { useUndo } from './undo-provider';

export interface ExpenseFormProps {
  /** Omitted when creating; the expense being edited otherwise. */
  readonly expenseId?: string;
}

export function ExpenseForm({ expenseId }: ExpenseFormProps) {
  const theme = useTheme();
  const database = useDatabase();
  const { offerUndo } = useUndo();
  const {
    categories,
    isLoading: isLoadingCategories,
    error: categoriesError,
    retry: retryCategories,
  } = useActiveCategories();

  const isEditing = expenseId !== undefined;
  const today = todayIso();

  const [existing, setExisting] = useState<Expense | null>(null);
  const [isLoadingExpense, setIsLoadingExpense] = useState(isEditing);
  // Kept apart from save errors: a failed load must not be mistaken for the
  // expense having been deleted.
  const [loadError, setLoadError] = useState<string | null>(null);
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [spentOn, setSpentOn] = useState(today);
  const [note, setNote] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (expenseId === undefined) {
      return;
    }

    let cancelled = false;

    database.expenses.findById(expenseId).then(
      (found) => {
        if (cancelled) {
          return;
        }
        if (found !== null) {
          setExisting(found);
          setAmountText(fromMinor(found.amountMinor).toFixed(2));
          setCategoryId(found.categoryId);
          setSpentOn(found.spentOn);
          setNote(found.note ?? '');
        }
        setIsLoadingExpense(false);
      },
      (cause: unknown) => {
        if (!cancelled) {
          setLoadError(cause instanceof Error ? cause.message : String(cause));
          setIsLoadingExpense(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [database, expenseId]);

  const amountMinor = parseAmount(amountText);

  // Spelled out rather than left as a dead button: a disabled Save with no
  // reason is the most common way a form wastes someone's time.
  const validationHint =
    amountMinor === null
      ? amountText.trim() === ''
        ? 'Enter an amount'
        : 'That is not a valid amount'
      : categoryId === null
        ? 'Choose a category'
        : null;

  const canSave = validationHint === null && !isBusy;

  async function save(): Promise<void> {
    if (amountMinor === null || categoryId === null) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      if (expenseId === undefined) {
        await database.expenses.create({ amountMinor, categoryId, spentOn, note });
      } else {
        await database.expenses.update(expenseId, { amountMinor, categoryId, spentOn, note });
      }
      confirmSaved();
      router.back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setIsBusy(false);
    }
  }

  async function deleteExpense(): Promise<void> {
    if (existing === null) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      await database.expenses.remove(existing.id);
      // Offered before navigating, so the toast is already up on the list.
      offerUndo(existing);
      router.back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setIsBusy(false);
    }
  }

  if (isLoadingExpense) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <LoadingState />
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (loadError !== null) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ErrorState
            title="Could not open this expense"
            error={loadError}
            action={{ label: 'Go back', onPress: () => router.back() }}
          />
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (isEditing && existing === null) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.centre}>
          <ThemedText type="smallBold">That expense no longer exists</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Go back
            </ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.titleRow}>
            <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
              {isEditing ? 'Edit expense' : 'New expense'}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              hitSlop={12}
              disabled={isBusy}
            >
              <ThemedText type="smallBold" themeColor="textSecondary">
                Cancel
              </ThemedText>
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Amount
              </ThemedText>
              <TextInput
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={theme.textSecondary}
                autoFocus={!isEditing}
                maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}
                accessibilityLabel="Amount"
                style={[
                  styles.amountInput,
                  { color: theme.text, backgroundColor: theme.backgroundElement },
                ]}
              />
            </View>

            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Category
              </ThemedText>
              {categoriesError !== null ? (
                <ErrorState
                  title="Could not load your categories"
                  error={categoriesError}
                  action={{ label: 'Try again', onPress: retryCategories }}
                />
              ) : isLoadingCategories ? (
                <ActivityIndicator accessibilityLabel="Loading categories" />
              ) : (
                <View style={styles.chips}>
                  {categories.map((category) => {
                    const isSelected = category.id === categoryId;
                    return (
                      <Pressable
                        key={category.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => setCategoryId(category.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected ? category.color : theme.backgroundElement,
                          },
                        ]}
                      >
                        <ThemedText
                          type="small"
                          style={isSelected ? { color: readableTextOn(category.color) } : undefined}
                        >
                          {category.name}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Date
              </ThemedText>
              <Stepper
                accessibilityLabel="Date"
                valueLabel={formatDayLabel(spentOn, today)}
                decrementLabel="Previous day"
                incrementLabel="Next day"
                onDecrement={() => setSpentOn(shiftDays(spentOn, -1))}
                onIncrement={() => setSpentOn(shiftDays(spentOn, 1))}
                canIncrement={spentOn < today}
              />
            </View>

            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Note (optional)
              </ThemedText>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="What was it for?"
                placeholderTextColor={theme.textSecondary}
                returnKeyType="done"
                accessibilityLabel="Note"
                style={[
                  styles.noteInput,
                  { color: theme.text, backgroundColor: theme.backgroundElement },
                ]}
              />
            </View>

            {isEditing ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete expense"
                disabled={isBusy}
                onPress={() => void deleteExpense()}
                style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
              >
                <ThemedText type="smallBold" style={{ color: theme.danger }}>
                  Delete expense
                </ThemedText>
              </Pressable>
            ) : null}

            {error !== null ? (
              <ThemedText type="small" style={{ color: theme.danger }}>
                {error}
              </ThemedText>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            {validationHint !== null ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
                {validationHint}
              </ThemedText>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save expense"
              accessibilityHint={validationHint ?? undefined}
              accessibilityState={{ disabled: !canSave }}
              disabled={!canSave}
              onPress={() => void save()}
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: theme.accent },
                !canSave && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {isBusy ? (
                <ActivityIndicator color={theme.onAccent} />
              ) : (
                <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
                  {isEditing ? 'Save changes' : 'Save'}
                </ThemedText>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: {
    flexShrink: 1,
  },
  form: {
    padding: 16,
    gap: 20,
  },
  field: {
    gap: 8,
  },
  amountInput: {
    fontSize: 36,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  noteInput: {
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
  },
  deleteButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  hint: {
    textAlign: 'center',
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
});
