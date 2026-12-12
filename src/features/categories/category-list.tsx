import { router } from 'expo-router';
import { SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, TextButton } from '@/components/button';
import { CategoryTile } from '@/components/category-tile';
import { cellPosition, GroupedCell, ListRow, SectionHeader } from '@/components/grouped';
import { ErrorState, LoadingState } from '@/components/screen-states';
import { SheetHeader } from '@/components/sheet-header';
import { Layout, Spacing } from '@/constants/theme';
import type { Category } from '@/data/types';
import { useTheme } from '@/hooks/use-theme';

import { categorySymbol } from './category-icons';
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
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
        <SheetHeader
          title="Categories"
          trailing={<TextButton label="Done" emphasized onPress={() => router.back()} />}
        />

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
            renderSectionHeader={({ section }) => <SectionHeader title={section.title} />}
            renderItem={({ item, index, section }) => (
              <GroupedCell
                position={cellPosition(index, section.data.length)}
                separatorInset={Layout.separatorInsetWithTile}
              >
                <CategoryRow category={item} />
              </GroupedCell>
            )}
          />
        )}
      </SafeAreaView>

      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={[styles.bottomBar, { backgroundColor: theme.bar, borderTopColor: theme.separator }]}
      >
        <Button
          label="Add category"
          icon="plus"
          accessibilityLabel="Add a category"
          onPress={() => router.push('/category/new')}
        />
      </SafeAreaView>
    </View>
  );
}

function CategoryRow({ category }: { readonly category: Category }) {
  return (
    <ListRow
      onPress={() => router.push({ pathname: '/category/[id]', params: { id: category.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${category.name}`}
      leading={<CategoryTile color={category.color} symbol={categorySymbol(category.icon)} />}
      title={category.name}
      chevron
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listContent: {
    flexGrow: 1,
    paddingBottom: Spacing.xl,
  },
  bottomBar: {
    paddingHorizontal: Layout.inset,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
