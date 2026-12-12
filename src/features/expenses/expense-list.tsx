import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CategoryTile } from '@/components/category-tile';
import { cellPosition, GroupedCell, ListRow, SectionHeader } from '@/components/grouped';
import { Icon } from '@/components/icon';
import { EmptyState, ErrorState, LoadingState } from '@/components/screen-states';
import { SegmentBar } from '@/components/segment-bar';
import { ThemedText } from '@/components/themed-text';
import { Layout, Radius, Spacing } from '@/constants/theme';
import type { Category, Expense } from '@/data/types';
import { categorySymbol } from '@/features/categories/category-icons';
import { UNKNOWN_CATEGORY_COLOR } from '@/features/categories/category-palette';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, formatMonthLabel, monthOf, todayIso } from '@/lib/dates';
import { formatCurrency } from '@/lib/money';

import { summariseMonth, type MonthSummary } from './summarise-month';
import { useMonthExpenses } from './use-month-expenses';

export function ExpenseList() {
  const theme = useTheme();
  const month = monthOf(todayIso());
  const { groups, categoriesById, isLoading, error, retry } = useMonthExpenses(month);

  // Summed from the same rows the list renders, so the card and the list
  // cannot disagree (the M5 one-source-of-truth decision).
  const summary = useMemo(
    () => summariseMonth(groups.flatMap((group) => group.expenses), categoriesById),
    [groups, categoriesById]
  );

  const sections = groups.map((group) => ({
    spentOn: group.spentOn,
    totalMinor: group.totalMinor,
    data: [...group.expenses],
  }));

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {error !== null ? (
        <ErrorState
          title="Could not load your expenses"
          error={error}
          action={{ label: 'Try again', onPress: retry }}
        />
      ) : isLoading ? (
        <LoadingState />
      ) : (
        <SectionList
          // Lets the native large title collapse as the list scrolls under it.
          contentInsetAdjustmentBehavior="automatic"
          sections={sections}
          keyExtractor={(expense) => expense.id}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={<MonthCard monthLabel={formatMonthLabel(month)} summary={summary} />}
          ListEmptyComponent={
            <EmptyState title="Nothing logged this month" hint="Tap Add expense below to log your first one." />
          }
          renderSectionHeader={({ section }) => (
            <SectionHeader
              title={formatDayLabel(section.spentOn)}
              trailing={formatCurrency(section.totalMinor)}
              accessibilityLabel={`${formatDayLabel(section.spentOn)}, ${formatCurrency(section.totalMinor)} total`}
            />
          )}
          renderItem={({ item, index, section }) => (
            <GroupedCell
              position={cellPosition(index, section.data.length)}
              separatorInset={Layout.separatorInsetWithTile}
            >
              <ExpenseRow expense={item} category={categoriesById.get(item.categoryId)} />
            </GroupedCell>
          )}
        />
      )}

      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={[styles.bottomBar, { backgroundColor: theme.bar, borderTopColor: theme.separator }]}
      >
        <Button
          label="Add expense"
          icon="plus"
          accessibilityLabel="Add an expense"
          onPress={() => router.push('/add-expense')}
        />
      </SafeAreaView>
    </View>
  );
}

function MonthCard({ monthLabel, summary }: { readonly monthLabel: string; readonly summary: MonthSummary }) {
  const theme = useTheme();
  const total = formatCurrency(summary.totalMinor);

  return (
    <Pressable
      onPress={() => router.push('/summary')}
      accessibilityRole="button"
      accessibilityLabel={`${monthLabel}, ${total} spent`}
      accessibilityHint="Opens the breakdown by category"
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: pressed ? theme.surfacePressed : theme.surface },
      ]}
    >
      <ThemedText type="footnote" themeColor="textSecondary">
        {monthLabel}
      </ThemedText>
      <ThemedText type="largeTitle" numeric numberOfLines={1} adjustsFontSizeToFit>
        {total}
      </ThemedText>
      {summary.categories.length > 0 ? (
        <View style={styles.cardBar}>
          <SegmentBar
            segments={summary.categories.map((item) => ({
              key: item.categoryId,
              color: item.color,
              weight: item.totalMinor,
            }))}
          />
        </View>
      ) : null}
      <View style={styles.cardLink}>
        <ThemedText type="subheadlineEmphasized" style={{ color: theme.tint }}>
          See breakdown
        </ThemedText>
        <Icon name="chevron.right" color={theme.tint} size={12} weight="bold" />
      </View>
    </Pressable>
  );
}

function ExpenseRow({
  expense,
  category,
  }: {
  readonly expense: Expense;
  readonly category: Category | undefined;
  }) {
  const name = category?.name ?? 'Uncategorised';
  const amount = formatCurrency(expense.amountMinor);
  const spoken = [name, amount, expense.note].filter(Boolean).join(', ');

  return (
    <ListRow
      onPress={() => router.push({ pathname: '/expense/[id]', params: { id: expense.id } })}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint="Opens the expense to edit or delete"
      leading={
        <CategoryTile
          color={category?.color ?? UNKNOWN_CATEGORY_COLOR}
          symbol={categorySymbol(category?.icon ?? null)}
        />
      }
      title={name}
      subtitle={expense.note}
      trailing={amount}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: Spacing.xl,
  },
  card: {
    marginHorizontal: Layout.inset,
    marginTop: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.card,
    gap: Spacing.xs,
  },
  cardBar: {
    marginTop: Spacing.sm,
  },
  cardLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  bottomBar: {
    paddingHorizontal: Layout.inset,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
