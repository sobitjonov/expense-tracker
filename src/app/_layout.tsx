import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { DatabaseProvider } from '@/features/database-provider';
import { UndoProvider } from '@/features/expenses/undo-provider';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <DatabaseProvider>
        <UndoProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="add-expense" options={{ presentation: 'modal' }} />
            <Stack.Screen name="expense/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="summary" options={{ presentation: 'modal' }} />
            <Stack.Screen name="categories" options={{ presentation: 'modal' }} />
            <Stack.Screen name="category/new" options={{ presentation: 'modal' }} />
            <Stack.Screen name="category/[id]" options={{ presentation: 'modal' }} />
          </Stack>
        </UndoProvider>
      </DatabaseProvider>
    </ThemeProvider>
  );
}
