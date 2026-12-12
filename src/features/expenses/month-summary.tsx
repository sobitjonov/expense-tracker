import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextButton } from '@/components/button';
import { CategoryTile } from '@/components/category-tile';
import { GroupedSection, ListRow } from '@/components/grouped';
import { EmptyState, ErrorState, LoadingState } from '@/components/screen-states';
import { SegmentBar } from '@/components/segment-bar';
import { SheetHeader } from '@/components/sheet-header';
import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { categorySymbol } from '@/features/categories/category-icons';
import { useTheme } from '@/hooks/use-theme';
import { currentMonth, formatMonthLabel, shiftMonths } from '@/lib/dates';
import { formatCurrency } from '@/lib/money';

import type { CategorySummary } from './summarise-month';
import { useMonthSummary } from './use-month-summary';

export function MonthSummary() {
  const theme = useTheme();
  const thisMonth = currentMonth();
  const [month, setMonth] = useState(thisMonth);
  const { summary, isLoading, error, retry } = useMonthSummary(month);

  // Future months hold nothing, since an expense cannot be dated past today.
  const canGoForward = month < thisMonth;
  const total = formatCurrency(summary.totalMinor);

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.flex}>
        <SheetHeader
          title="Summary"
          trailing={<TextButton label="Done" emphasized onPress={() => router.back()} />}
        />

        <View style={styles.switcher}>
          <Stepper
            accessibilityLabel="Month"
            valueLabel={formatMonthLabel(month)}
            decrementLabel="Previous month"
            incrementLabel="Next month"
            onDecrement={() => setMonth(shiftMonths(month, -1))}
            onIncrement={() => setMonth(shiftMonths(month, 1))}
            canIncrement={canGoForward}
            valueWidth={160}
          />
        </View>

        {error !== null ? (
          <ErrorState
            title="Could not load the summary"
            error={error}
            action={{ label: 'Try again', onPress: retry }}
          />
        ) : isLoading ? (
          <LoadingState />
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            <View
              accessible
              accessibilityLabel={`Total spent, ${total}`}
              style={[styles.totalCard, { backgroundColor: theme.surface }]}
            >
              <ThemedText type="footnote" themeColor="textSecondary">
                Total spent
              </ThemedText>
              {/* Shrinks rather than wraps: a total broken across two lines
                  at large text sizes reads as two numbers. */}
              <ThemedText type="display" numeric numberOfLines={1} adjustsFontSizeToFit>
                {total}
              </ThemedText>
              {summary.categories.length > 0 ? (
                <View style={styles.totalBar}>
                  <SegmentBar
                    height={10}
                    segments={summary.categories.map((item) => ({
                      key: item.categoryId,
                      color: item.color,
                      weight: item.totalMinor,
                    }))}
                  />
                </View>
              ) : null}
            </View>

            {summary.categories.length === 0 ? (
              <EmptyState title={`Nothing logged in ${formatMonthLabel(month)}.`} />
            ) : (
              <GroupedSection title="By category" separatorInset={Layout.separatorInsetWithTile}>
                {summary.categories.map((item) => (
                  <CategoryRow key={item.categoryId} item={item} />
                ))}
              </GroupedSection>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

function CategoryRow({ item }: { readonly item: CategorySummary }) {
  const theme = useTheme();

  // Rounded for display only. These percentages need not add to 100; the
  // amounts are what reconcile, and they do so exactly.
  const percentage = Math.round(item.share * 100);
  const amount = formatCurrency(item.totalMinor);

  return (
    <ListRow
      accessible
      accessibilityLabel={`${item.name}, ${amount}, ${percentage} percent`}
      leading={<CategoryTile color={item.color} symbol={categorySymbol(item.icon)} />}
      title={item.name}
      trailing={amount}
      detail={
        <View style={styles.shareLine}>
          <View style={[styles.track, { backgroundColor: theme.fill }]}>
            <View
              style={[
                styles.fill,
                { backgroundColor: item.color, width: `${Math.max(item.share * 100, 1.5)}%` },
              ]}
            />
          </View>
          <ThemedText type="footnote" themeColor="textSecondary" numeric style={styles.percentage}>
            {percentage}%
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  switcher: {
    alignItems: 'center',
  },
  body: {
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxxl,
  },
  totalCard: {
    marginHorizontal: Layout.inset,
    padding: Spacing.lg,
    borderRadius: Radius.card,
    gap: Spacing.xs,
  },
  totalBar: {
    marginTop: Spacing.sm,
  },
  shareLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  track: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
  },
  percentage: {
    minWidth: 36,
    textAlign: 'right',
  },
});
