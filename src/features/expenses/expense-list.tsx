import { Link } from 'expo-router';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorState, LoadingState } from '@/components/screen-states';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { Category, Expense } from '@/data/types';
import { UNKNOWN_CATEGORY_COLOR } from '@/features/categories/category-palette';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, formatMonthLabel, monthOf, todayIso } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

import { useMonthExpenses } from './use-month-expenses';

export function ExpenseList() {
  const theme = useTheme();
  const month = monthOf(todayIso());
  const { groups, categoriesById, isLoading, error, retry } = useMonthExpenses(month);

  const sections = groups.map((group) => ({
    spentOn: group.spentOn,
    totalMinor: group.totalMinor,
    data: [...group.expenses],
  }));

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <ThemedText type="subtitle" accessibilityRole="header">
              Expenses
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {formatMonthLabel(month)}
            </ThemedText>
          </View>

          <View style={styles.headerActions}>
            <Link href="/summary" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View month summary"
                hitSlop={12}
              >
                <ThemedText type="smallBold" themeColor="textSecondary">
                  Summary
                </ThemedText>
              </Pressable>
            </Link>

            <Link href="/categories" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Manage categories"
                hitSlop={12}
              >
                <ThemedText type="smallBold" themeColor="textSecondary">
                  Categories
                </ThemedText>
              </Pressable>
            </Link>
          </View>
        </View>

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
            sections={sections}
            keyExtractor={(expense) => expense.id}
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled={false}
            ListEmptyComponent={<EmptyState />}
            renderSectionHeader={({ section }) => (
              <View
                accessible
                accessibilityRole="header"
                accessibilityLabel={`${formatDayLabel(section.spentOn)}, ${formatMoney(section.totalMinor)} total`}
                style={[styles.dayHeader, { borderBottomColor: theme.backgroundSelected }]}
              >
                <ThemedText type="smallBold">{formatDayLabel(section.spentOn)}</ThemedText>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  {formatMoney(section.totalMinor)}
                </ThemedText>
              </View>
            )}
            renderItem={({ item }) => (
              <ExpenseRow expense={item} category={categoriesById.get(item.categoryId)} />
            )}
          />
        )}
      </SafeAreaView>

      <SafeAreaView edges={['bottom', 'left', 'right']}>
        <Link href="/add-expense" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add an expense"
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: theme.accent },
              pressed && styles.addButtonPressed,
            ]}
          >
            <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
              Add expense
            </ThemedText>
          </Pressable>
        </Link>
      </SafeAreaView>
    </ThemedView>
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
  const spoken = [name, formatMoney(expense.amountMinor), expense.note].filter(Boolean).join(', ');

  return (
    <Link href={{ pathname: '/expense/[id]', params: { id: expense.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityHint="Opens the expense to edit or delete"
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      >
        <View style={[styles.dot, { backgroundColor: category?.color ?? UNKNOWN_CATEGORY_COLOR }]} />

        <View style={styles.rowText}>
          <ThemedText type="default">{name}</ThemedText>
          {expense.note !== null ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {expense.note}
            </ThemedText>
          ) : null}
        </View>

        <ThemedText type="default">{formatMoney(expense.amountMinor)}</ThemedText>
      </Pressable>
    </Link>
  );
}

function EmptyState() {
  return (
    <View style={styles.centre}>
      <ThemedText type="smallBold">Nothing logged this month</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.emptyHint}>
        Tap Add expense below to log your first one.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  // Wraps rather than overflowing: at the largest text sizes the title and
  // the two header links no longer fit on one line.
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    columnGap: 12,
    rowGap: 4,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerText: {
    flexShrink: 1,
    gap: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingTop: 6,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 24,
  },
  emptyHint: {
    textAlign: 'center',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowPressed: {
    opacity: 0.6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  addButton: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  addButtonPressed: {
    opacity: 0.8,
  },
});
