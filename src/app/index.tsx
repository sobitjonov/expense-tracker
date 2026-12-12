import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { ExpenseList } from '@/features/expenses/expense-list';
import { useTheme } from '@/hooks/use-theme';

/**
 * The one screen with the native navigation bar: its large title collapses as
 * the list scrolls, which a hand-drawn header cannot do. The sheets draw their
 * own bar; see SheetHeader for why.
 */
export default function HomeScreen() {
  const theme = useTheme();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Expenses',
          headerLargeTitleEnabled: true,
          headerLargeTitleShadowVisible: false,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: theme.background },
          headerLargeStyle: { backgroundColor: theme.background },
          headerTitleStyle: { color: theme.text },
          headerLargeTitleStyle: { color: theme.text },
          headerTintColor: theme.tint,
          headerRight: () => (
            <View style={styles.actions}>
              <IconButton
                icon="chart.pie"
                accessibilityLabel="View month summary"
                onPress={() => router.push('/summary')}
              />
              <IconButton
                icon="square.grid.2x2"
                accessibilityLabel="Manage categories"
                onPress={() => router.push('/categories')}
              />
            </View>
          ),
        }}
      />
      <ExpenseList />
    </>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
  },
});
