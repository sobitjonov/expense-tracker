import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { currentMonth, formatMonthLabel, shiftMonths } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

import type { CategorySummary } from './summarise-month';
import { useMonthSummary } from './use-month-summary';

export function MonthSummary() {
  const theme = useTheme();
  const thisMonth = currentMonth();
  const [month, setMonth] = useState(thisMonth);
  const { summary, isLoading, error } = useMonthSummary(month);

  // Future months hold nothing, since an expense cannot be dated past today.
  const canGoForward = month < thisMonth;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.titleRow}>
          <ThemedText type="subtitle">Summary</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Done
            </ThemedText>
          </Pressable>
        </View>

        <View style={[styles.switcher, { backgroundColor: theme.backgroundElement }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => setMonth(shiftMonths(month, -1))}
            hitSlop={8}
            style={styles.switcherButton}
          >
            <ThemedText type="subtitle">-</ThemedText>
          </Pressable>

          <ThemedText type="smallBold">{formatMonthLabel(month)}</ThemedText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            disabled={!canGoForward}
            onPress={() => setMonth(shiftMonths(month, 1))}
            hitSlop={8}
            style={[styles.switcherButton, !canGoForward && styles.disabled]}
          >
            <ThemedText type="subtitle">+</ThemedText>
          </Pressable>
        </View>

        {error !== null ? (
          <View style={styles.centre}>
            <ThemedText type="smallBold">Could not load the summary</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {error.message}
            </ThemedText>
          </View>
        ) : isLoading ? (
          <View style={styles.centre}>
            <ActivityIndicator />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.totalBlock}>
              <ThemedText type="small" themeColor="textSecondary">
                Total spent
              </ThemedText>
              <ThemedText type="title" accessibilityLabel={`Total ${formatMoney(summary.totalMinor)}`}>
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
    <View style={styles.categoryRow}>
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
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  switcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    borderRadius: 14,
    paddingHorizontal: 8,
  },
  switcherButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 24,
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
  disabled: {
    opacity: 0.3,
  },
});
