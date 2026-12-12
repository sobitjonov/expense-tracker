import { Link, router } from 'expo-router';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorState, LoadingState } from '@/components/screen-states';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { Category } from '@/data/types';
import { useTheme } from '@/hooks/use-theme';

import { useCategories } from './use-categories';

export function CategoryList() {
  const theme = useTheme();
  const { categories, isLoading, error, retry } = useCategories();

  const active = categories.filter((category) => !category.isArchived);
  const archived = categories.filter((category) => category.isArchived);

  const sections = [
    { title: 'Active', data: active },
    ...(archived.length > 0 ? [{ title: 'Archived', data: archived }] : []),
  ];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.titleRow}>
          <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
            Categories
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Done
            </ThemedText>
          </Pressable>
        </View>

        {error !== null ? (
          <ErrorState
            title="Could not load your categories"
            error={error}
            action={{ label: 'Try again', onPress: retry }}
          />
        ) : isLoading ? (
          <LoadingState />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(category) => category.id}
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section }) => (
              <ThemedText
                type="smallBold"
                themeColor="textSecondary"
                accessibilityRole="header"
                style={styles.sectionHeader}
              >
                {section.title}
              </ThemedText>
            )}
            renderItem={({ item }) => <CategoryRow category={item} />}
            SectionSeparatorComponent={() => <View style={styles.sectionGap} />}
          />
        )}
      </SafeAreaView>

      <SafeAreaView edges={['bottom', 'left', 'right']}>
        <Link href="/category/new" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a category"
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: theme.backgroundElement },
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="smallBold">Add category</ThemedText>
          </Pressable>
        </Link>
      </SafeAreaView>
    </ThemedView>
  );
}

function CategoryRow({ category }: { readonly category: Category }) {
  return (
    <Link href={{ pathname: '/category/[id]', params: { id: category.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${category.name}`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={[styles.dot, { backgroundColor: category.color }]} />
        <ThemedText type="default" style={styles.rowName}>
          {category.name}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  title: {
    flexShrink: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  sectionGap: {
    height: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  rowName: {
    flex: 1,
  },
  addButton: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
