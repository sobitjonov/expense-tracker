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
import type { Category } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import { useTheme } from '@/hooks/use-theme';

import { CATEGORY_PALETTE, DEFAULT_CATEGORY_COLOR } from './category-palette';

export interface CategoryFormProps {
  /** Omitted when creating; the category being edited otherwise. */
  readonly categoryId?: string;
}

/**
 * SQLite reports a duplicate name as a UNIQUE constraint failure, which is not
 * something to show a person.
 */
function readableError(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : String(cause);

  return message.includes('UNIQUE') && message.includes('categories')
    ? 'A category with that name already exists.'
    : message;
}

export function CategoryForm({ categoryId }: CategoryFormProps) {
  const theme = useTheme();
  const database = useDatabase();

  const isEditing = categoryId !== undefined;

  const [existing, setExisting] = useState<Category | null>(null);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [usageCount, setUsageCount] = useState(0);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(DEFAULT_CATEGORY_COLOR);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (categoryId === undefined) {
      return;
    }

    let cancelled = false;

    Promise.all([
      database.categories.findById(categoryId),
      database.categories.expenseCount(categoryId),
    ]).then(
      ([found, count]) => {
        if (cancelled) {
          return;
        }
        if (found !== null) {
          setExisting(found);
          setName(found.name);
          setColor(found.color);
        }
        setUsageCount(count);
        setIsLoading(false);
      },
      (cause: unknown) => {
        if (!cancelled) {
          setError(readableError(cause));
          setIsLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [database, categoryId]);

  const trimmedName = name.trim();
  const validationHint = trimmedName === '' ? 'Give the category a name' : null;
  const canSave = validationHint === null && !isBusy;
  const canDelete = isEditing && usageCount === 0;

  async function run(action: () => Promise<void>): Promise<void> {
    setIsBusy(true);
    setError(null);

    try {
      await action();
      router.back();
    } catch (cause) {
      setError(readableError(cause));
      setIsBusy(false);
    }
  }

  async function save(): Promise<void> {
    if (trimmedName === '') {
      return;
    }

    await run(async () => {
      if (categoryId === undefined) {
        await database.categories.create({ name: trimmedName, color });
      } else {
        await database.categories.update(categoryId, { name: trimmedName, color });
      }
    });
  }

  if (isLoading) {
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
          <ThemedText type="smallBold">That category no longer exists</ThemedText>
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
            <ThemedText type="subtitle">{isEditing ? 'Edit category' : 'New category'}</ThemedText>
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

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Name
              </ThemedText>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Groceries"
                placeholderTextColor={theme.textSecondary}
                autoFocus={!isEditing}
                autoCapitalize="sentences"
                accessibilityLabel="Category name"
                style={[
                  styles.nameInput,
                  { color: theme.text, backgroundColor: theme.backgroundElement },
                ]}
              />
            </View>

            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Colour
              </ThemedText>
              <View style={styles.swatches}>
                {CATEGORY_PALETTE.map((option) => {
                  const isSelected = option === color;
                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityLabel={`Colour ${option}`}
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => setColor(option)}
                      style={[
                        styles.swatch,
                        { backgroundColor: option },
                        isSelected && { borderColor: theme.text, borderWidth: 3 },
                      ]}
                    />
                  );
                })}
              </View>
            </View>

            {isEditing && existing !== null ? (
              <View style={styles.field}>
                <ThemedText type="small" themeColor="textSecondary">
                  {usageCount === 0
                    ? 'Not used by any expense yet'
                    : `Used by ${usageCount} expense${usageCount === 1 ? '' : 's'}`}
                </ThemedText>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={existing.isArchived ? 'Unarchive category' : 'Archive category'}
                  disabled={isBusy}
                  onPress={() =>
                    void run(() =>
                      database.categories.setArchived(existing.id, !existing.isArchived)
                    )
                  }
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    { backgroundColor: theme.backgroundElement },
                    pressed && styles.pressed,
                  ]}
                >
                  <ThemedText type="smallBold">
                    {existing.isArchived ? 'Unarchive' : 'Archive'}
                  </ThemedText>
                </Pressable>

                {canDelete ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Delete category"
                    disabled={isBusy}
                    onPress={() => void run(() => database.categories.remove(existing.id))}
                    style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
                  >
                    <ThemedText type="smallBold" style={styles.deleteLabel}>
                      Delete category
                    </ThemedText>
                  </Pressable>
                ) : (
                  // Deleting would orphan those expenses or rewrite their
                  // history, so archiving is the only option offered.
                  <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
                    Categories in use cannot be deleted. Archive it instead: it disappears from the
                    picker, and past expenses keep showing it.
                  </ThemedText>
                )}
              </View>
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
              accessibilityLabel="Save category"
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
    gap: 24,
  },
  field: {
    gap: 10,
  },
  nameInput: {
    fontSize: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  secondaryButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  deleteButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  deleteLabel: {
    color: '#EF5350',
  },
  note: {
    lineHeight: 20,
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
