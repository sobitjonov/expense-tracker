import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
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

import { Button, TextButton } from '@/components/button';
import { GroupedSection, ListRow, SectionHeader } from '@/components/grouped';
import { ErrorState, LoadingState } from '@/components/screen-states';
import { SheetHeader } from '@/components/sheet-header';
import { Stepper } from '@/components/stepper';
import { DISPLAY_MAX_FONT_SCALE, ThemedText } from '@/components/themed-text';
import { Layout, Radius, Spacing, Typography } from '@/constants/theme';
import type { Category, Expense } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import { useTheme } from '@/hooks/use-theme';
import { readableTextOn } from '@/lib/contrast';
import { formatDayLabel, shiftDays, todayIso } from '@/lib/dates';
import { confirmSaved } from '@/lib/haptics';
import { CURRENCY_SYMBOL, toAmountInput } from '@/lib/money';

import { parseAmount } from './parse-amount';
import { useActiveCategories } from './use-active-categories';
import { useUndo } from './undo-provider';

export interface ExpenseFormProps {
  /** Omitted when creating; the expense being edited otherwise. */
  readonly expenseId?: string;
}

export function ExpenseForm({ expenseId }: ExpenseFormProps) {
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
          setAmountText(toAmountInput(found.amountMinor));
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

  const title = isEditing ? 'Edit expense' : 'New expense';

  if (isLoadingExpense) {
    return (
      <Sheet>
        <LoadingState />
      </Sheet>
    );
  }

  if (loadError !== null) {
    return (
      <Sheet>
        <ErrorState
          title="Could not open this expense"
          error={loadError}
          action={{ label: 'Go back', onPress: () => router.back() }}
        />
      </Sheet>
    );
  }

  if (isEditing && existing === null) {
    return (
      <Sheet>
        <ErrorState
          title="That expense no longer exists"
          error="It may have been deleted."
          action={{ label: 'Go back', onPress: () => router.back() }}
        />
      </Sheet>
    );
  }

  return (
    <Sheet>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SheetHeader
          title={title}
          leading={<TextButton label="Cancel" onPress={() => router.back()} disabled={isBusy} />}
        />

        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <AmountField value={amountText} onChange={setAmountText} autoFocus={!isEditing} />

          <View>
            <SectionHeader title="Category" />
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
                {categories.map((category) => (
                  <CategoryChip
                    key={category.id}
                    category={category}
                    isSelected={category.id === categoryId}
                    onPress={() => setCategoryId(category.id)}
                  />
                ))}
              </View>
            )}
          </View>

          <GroupedSection>
            <View style={styles.fieldRow}>
              <ThemedText type="body">Date</ThemedText>
              <Stepper
                accessibilityLabel="Date"
                valueLabel={formatDayLabel(spentOn, today)}
                decrementLabel="Previous day"
                incrementLabel="Next day"
                onDecrement={() => setSpentOn(shiftDays(spentOn, -1))}
                onIncrement={() => setSpentOn(shiftDays(spentOn, 1))}
                canIncrement={spentOn < today}
                valueWidth={110}
              />
            </View>
            <NoteField value={note} onChange={setNote} />
          </GroupedSection>

          {isEditing ? (
            <GroupedSection>
              <ListRow
                accessibilityRole="button"
                accessibilityLabel="Delete expense"
                disabled={isBusy}
                onPress={() => void deleteExpense()}
                title="Delete expense"
                titleColor="danger"
              />
            </GroupedSection>
          ) : null}

          {error !== null ? (
            <ThemedText type="footnote" themeColor="danger" style={styles.inset}>
              {error}
            </ThemedText>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {validationHint !== null ? (
            <ThemedText type="footnote" themeColor="textSecondary" style={styles.hint}>
              {validationHint}
            </ThemedText>
          ) : null}

          <Button
            label={isEditing ? 'Save changes' : 'Save'}
            accessibilityLabel="Save expense"
            accessibilityHint={validationHint ?? undefined}
            disabled={!canSave}
            busy={isBusy}
            onPress={() => void save()}
          />
        </View>
      </KeyboardAvoidingView>
    </Sheet>
  );
}

function Sheet({ children }: { readonly children: ReactNode }) {
  const theme = useTheme();

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.flex}>{children}</SafeAreaView>
    </View>
  );
}

function AmountField({
  value,
  onChange,
  autoFocus,
}: {
  readonly value: string;
  readonly onChange: (text: string) => void;
  readonly autoFocus: boolean;
}) {
  const theme = useTheme();

  return (
    <View style={styles.amount}>
      {/* number-pad has no decimal key: tiyin are out of circulation, and one
          fewer key keeps the add flow inside its 5 seconds. */}
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={theme.textSecondary}
        autoFocus={autoFocus}
        maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}
        accessibilityLabel="Amount"
        style={[styles.amountInput, { color: theme.text }]}
      />
      <ThemedText type="largeTitle" themeColor="textSecondary" accessibilityElementsHidden>
        {CURRENCY_SYMBOL}
      </ThemedText>
    </View>
  );
}

function NoteField({ value, onChange }: { readonly value: string; readonly onChange: (text: string) => void }) {
  const theme = useTheme();

  return (
    <View style={styles.fieldRow}>
      <ThemedText type="body" style={styles.fieldLabel}>
        Note
      </ThemedText>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Optional"
        placeholderTextColor={theme.textSecondary}
        returnKeyType="done"
        accessibilityLabel="Note"
        style={[styles.noteInput, { color: theme.text }]}
      />
    </View>
  );
}

function CategoryChip({
  category,
  isSelected,
  onPress,
}: {
  readonly category: Category;
  readonly isSelected: boolean;
  readonly onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      hitSlop={{ top: Spacing.xs, bottom: Spacing.xs }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: isSelected ? category.color : theme.surface },
        pressed && styles.pressed,
      ]}
    >
      {isSelected ? null : <View style={[styles.chipDot, { backgroundColor: category.color }]} />}
      <ThemedText type="subheadline" style={{ color: isSelected ? readableTextOn(category.color) : theme.text }}>
        {category.name}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  form: {
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  inset: {
    paddingHorizontal: Layout.inset,
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Layout.inset + Spacing.lg,
    paddingTop: Spacing.sm,
  },
  amountInput: {
    flex: 1,
    ...Typography.amountEntry,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingHorizontal: Layout.inset,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 36,
    paddingHorizontal: Spacing.md + Spacing.xxs,
    borderRadius: Radius.pill,
  },
  chipDot: {
    width: Spacing.sm,
    height: Spacing.sm,
    borderRadius: Spacing.xs,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    minHeight: Layout.minTouch + Spacing.xs,
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.xs,
  },
  fieldLabel: {
    width: 52,
  },
  noteInput: {
    flex: 1,
    ...Typography.body,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.md,
  },
  footer: {
    paddingHorizontal: Layout.inset,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  hint: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
