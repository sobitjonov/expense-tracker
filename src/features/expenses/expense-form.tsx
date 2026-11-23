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

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { Expense } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, shiftDays, todayIso } from '@/lib/dates';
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
  const { categories, isLoading: isLoadingCategories } = useActiveCategories();

  const isEditing = expenseId !== undefined;
  const today = todayIso();

  const [existing, setExisting] = useState<Expense | null>(null);
  const [isLoadingExpense, setIsLoadingExpense] = useState(isEditing);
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
          setError(cause instanceof Error ? cause.message : String(cause));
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
        <SafeAreaView style={styles.centre}>
          <ActivityIndicator />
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
            <ThemedText type="subtitle">{isEditing ? 'Edit expense' : 'New expense'}</ThemedText>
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
              {isLoadingCategories ? (
                <ActivityIndicator />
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
                          style={isSelected ? styles.chipLabelSelected : undefined}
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
              <View style={[styles.stepper, { backgroundColor: theme.backgroundElement }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous day"
                  onPress={() => setSpentOn(shiftDays(spentOn, -1))}
                  hitSlop={8}
                  style={styles.stepperButton}
                >
                  <ThemedText type="subtitle">-</ThemedText>
                </Pressable>

                <ThemedText type="smallBold">{formatDayLabel(spentOn, today)}</ThemedText>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next day"
                  disabled={spentOn >= today}
                  onPress={() => setSpentOn(shiftDays(spentOn, 1))}
                  hitSlop={8}
                  style={[styles.stepperButton, spentOn >= today && styles.disabled]}
                >
                  <ThemedText type="subtitle">+</ThemedText>
                </Pressable>
              </View>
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
                <ThemedText type="smallBold" style={styles.deleteLabel}>
                  Delete expense
                </ThemedText>
              </Pressable>
            ) : null}

            {error !== null ? (
              <ThemedText type="small" style={styles.error}>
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
              accessibilityState={{ disabled: !canSave }}
              disabled={!canSave}
              onPress={() => void save()}
              style={({ pressed }) => [
                styles.saveButton,
                !canSave && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {isBusy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <ThemedText type="smallBold" style={styles.saveLabel}>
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
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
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
  chipLabelSelected: {
    color: '#FFFFFF',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    paddingHorizontal: 8,
  },
  stepperButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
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
  deleteLabel: {
    color: '#EF5350',
  },
  error: {
    color: '#EF5350',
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
    backgroundColor: '#208AEF',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  saveLabel: {
    color: '#FFFFFF',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
});
