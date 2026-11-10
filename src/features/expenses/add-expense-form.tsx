import { router } from 'expo-router';
import { useState } from 'react';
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
import { useDatabase } from '@/features/database-provider';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, shiftDays, todayIso } from '@/lib/dates';

import { parseAmount } from './parse-amount';
import { useActiveCategories } from './use-active-categories';


export function AddExpenseForm() {
  const theme = useTheme();
  const database = useDatabase();
  const { categories, isLoading } = useActiveCategories();

  const today = todayIso();
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [spentOn, setSpentOn] = useState(today);
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountMinor = parseAmount(amountText);
  const canSave = amountMinor !== null && categoryId !== null && !isSaving;

  async function save(): Promise<void> {
    if (amountMinor === null || categoryId === null) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await database.expenses.create({ amountMinor, categoryId, spentOn, note });
      router.back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setIsSaving(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.titleRow}>
            <ThemedText type="subtitle">New expense</ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              hitSlop={12}
              disabled={isSaving}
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
                autoFocus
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
              {isLoading ? (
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

            {error !== null ? (
              <ThemedText type="small" style={styles.error}>
                {error}
              </ThemedText>
            ) : null}
          </ScrollView>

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
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText type="smallBold" style={styles.saveLabel}>
                Save
              </ThemedText>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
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
  error: {
    color: '#EF5350',
  },
  saveButton: {
    marginHorizontal: 16,
    marginBottom: 8,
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
