import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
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
import { CategoryTile } from '@/components/category-tile';
import { GroupedSection, ListRow } from '@/components/grouped';
import { ErrorState, LoadingState } from '@/components/screen-states';
import { SheetHeader } from '@/components/sheet-header';
import { ThemedText } from '@/components/themed-text';
import { Layout, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/data/types';
import { useDatabase } from '@/features/database-provider';
import { useTheme } from '@/hooks/use-theme';
import { confirmSaved } from '@/lib/haptics';

import { categorySymbol } from './category-icons';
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
  const database = useDatabase();

  const isEditing = categoryId !== undefined;

  const [existing, setExisting] = useState<Category | null>(null);
  const [isLoading, setIsLoading] = useState(isEditing);
  // Kept apart from save errors: a failed load must not be mistaken for the
  // category having been deleted.
  const [loadError, setLoadError] = useState<string | null>(null);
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
          setLoadError(readableError(cause));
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

  async function run(action: () => Promise<void>, onSuccess?: () => void): Promise<void> {
    setIsBusy(true);
    setError(null);

    try {
      await action();
      onSuccess?.();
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
    }, confirmSaved);
  }

  if (isLoading) {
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
          title="Could not open this category"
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
          title="That category no longer exists"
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
          title={isEditing ? 'Edit category' : 'New category'}
          leading={<TextButton label="Cancel" onPress={() => router.back()} disabled={isBusy} />}
        />

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          {/* A live preview of the tile, as every list will show it. */}
          <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <CategoryTile color={color} symbol={categorySymbol(existing?.icon ?? null)} size={64} />
          </View>

          <GroupedSection title="Name">
            <NameField value={name} onChange={setName} autoFocus={!isEditing} />
          </GroupedSection>

          <GroupedSection title="Colour">
            <View style={styles.swatches}>
              {CATEGORY_PALETTE.map((swatch) => (
                <Swatch
                  key={swatch.color}
                  color={swatch.color}
                  name={swatch.name}
                  isSelected={swatch.color === color}
                  onPress={() => setColor(swatch.color)}
                />
              ))}
            </View>
          </GroupedSection>

          {isEditing && existing !== null ? (
            <View>
              <GroupedSection
                footer={
                  usageCount === 0
                    ? 'Not used by any expense yet'
                    : `Used by ${usageCount} expense${usageCount === 1 ? '' : 's'}`
                }
              >
                <ListRow
                  accessibilityRole="button"
                  accessibilityLabel={existing.isArchived ? 'Unarchive category' : 'Archive category'}
                  disabled={isBusy}
                  onPress={() =>
                    void run(() => database.categories.setArchived(existing.id, !existing.isArchived))
                  }
                  title={existing.isArchived ? 'Unarchive' : 'Archive'}
                  titleColor="tint"
                />
                {canDelete ? (
                  <ListRow
                    accessibilityRole="button"
                    accessibilityLabel="Delete category"
                    disabled={isBusy}
                    onPress={() => void run(() => database.categories.remove(existing.id))}
                    title="Delete category"
                    titleColor="danger"
                  />
                ) : null}
              </GroupedSection>
              {canDelete ? null : (
                // Deleting would orphan those expenses or rewrite their
                // history, so archiving is the only option offered.
                <ThemedText type="footnote" themeColor="textSecondary" style={styles.note}>
                  Categories in use cannot be deleted. Archive it instead: it disappears from the
                  picker, and past expenses keep showing it.
                </ThemedText>
              )}
            </View>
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
            accessibilityLabel="Save category"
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

function NameField({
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
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder="Groceries"
      placeholderTextColor={theme.textSecondary}
      autoFocus={autoFocus}
      autoCapitalize="sentences"
      accessibilityLabel="Category name"
      style={[styles.nameInput, { color: theme.text }]}
    />
  );
}

function Swatch({
  color,
  name,
  isSelected,
  onPress,
}: {
  readonly color: string;
  readonly name: string;
  readonly isSelected: boolean;
  readonly onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={[styles.swatchRing, { borderColor: isSelected ? theme.text : 'transparent' }]}
    >
      <View style={[styles.swatch, { backgroundColor: color }]} />
    </Pressable>
  );
}

const SWATCH = 36;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  form: {
    paddingBottom: Spacing.xl,
  },
  inset: {
    paddingHorizontal: Layout.inset,
    paddingTop: Spacing.md,
  },
  preview: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
  },
  nameInput: {
    ...Typography.body,
    minHeight: Layout.minTouch + Spacing.xs,
    paddingHorizontal: Spacing.lg,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  // The ring sits outside the swatch, so selection never shrinks the colour.
  swatchRing: {
    width: SWATCH + Spacing.sm,
    height: SWATCH + Spacing.sm,
    borderRadius: (SWATCH + Spacing.sm) / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: SWATCH / 2,
  },
  note: {
    paddingHorizontal: Layout.inset + Spacing.lg,
    paddingTop: Spacing.xs,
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
});
