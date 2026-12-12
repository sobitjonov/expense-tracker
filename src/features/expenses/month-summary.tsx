import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorState, LoadingState } from '@/components/screen-states';
import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { currentMonth, formatMonthLabel, shiftMonths } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

import type { CategorySummary } from './summarise-month';
import { useMonthSummary } from './use-month-summary';

export function MonthSummary() {
  const thisMonth = currentMonth();
  const [month, setMonth] = useState(thisMonth);
  const { summary, isLoading, error, retry } = useMonthSummary(month);

  // Future months hold nothing, since an expense cannot be dated past today.
  const canGoForward = month < thisMonth;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.titleRow}>
          <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
            Summary
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Done
            </ThemedText>
          </Pressable>
        </View>

        <View style={styles.switcher}>
          <Stepper
            accessibilityLabel="Month"
            valueLabel={formatMonthLabel(month)}
            decrementLabel="Previous month"
            incrementLabel="Next month"
            onDecrement={() => setMonth(shiftMonths(month, -1))}
            onIncrement={() => setMonth(shiftMonths(month, 1))}
            canIncrement={canGoForward}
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
              accessibilityLabel={`Total spent, ${formatMoney(summary.totalMinor)}`}
              style={styles.totalBlock}
            >
              <ThemedText type="small" themeColor="textSecondary">
                Total spent
              </ThemedText>
              {/* Shrinks rather than wraps: a total broken across two lines
                  at large text sizes reads as two numbers. */}
              <ThemedText type="title" numberOfLines={1} adjustsFontSizeToFit>
                {formatMoney(summary.totalMinor)}
              </ThemedText>
            </View>

            {summary.categories.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                Nothing logged in {formatMonthLabel(month)}.
              </ThemedText>
            ) : (
              summary.categories.map((item) => <CategoryBar key={item.categoryId} item={item} />)
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

function CategoryBar({ item }: { readonly item: CategorySummary }) {
  const theme = useTheme();

  // Rounded for display only. These percentages need not add to 100; the
  // amounts are what reconcile, and they do so exactly.
  const percentage = Math.round(item.share * 100);

  return (
    <View
      accessible
      accessibilityLabel={`${item.name}, ${formatMoney(item.totalMinor)}, ${percentage} percent`}
      style={styles.categoryRow}
    >
      <View style={styles.categoryLabels}>
        <ThemedText type="default" style={styles.categoryName} numberOfLines={1}>
          {item.name}
        </ThemedText>
        <ThemedText type="smallBold">{formatMoney(item.totalMinor)}</ThemedText>
      </View>

      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <View
          style={[
            styles.fill,
            { backgroundColor: item.color, width: `${Math.max(item.share * 100, 1.5)}%` },
          ]}
        />
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        {percentage}%
      </ThemedText>
    </View>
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
  switcher: {
    marginHorizontal: 16,
  },
  body: {
    padding: 16,
    gap: 20,
  },
  totalBlock: {
    gap: 2,
  },
  empty: {
    paddingTop: 8,
  },
  categoryRow: {
    gap: 6,
  },
  categoryLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  categoryName: {
    flex: 1,
  },
  track: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  fill: {
    height: 10,
    borderRadius: 5,
  },
});
