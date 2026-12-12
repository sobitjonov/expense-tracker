import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { DatabaseProvider } from '@/features/database-provider';
import { UndoProvider } from '@/features/expenses/undo-provider';

// Held until the database has opened, so a cold start goes from the splash
// straight to the list without a spinner in between. DatabaseProvider hides it.
void SplashScreen.preventAutoHideAsync();

// The navigator paints its own background behind and between screens. Its
// stock light theme is grey, which shows at the edges of a modal transition
// against the app's white.
const navigationThemes = {
  light: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: Colors.light.accent,
      background: Colors.light.background,
      card: Colors.light.background,
      text: Colors.light.text,
      border: Colors.light.backgroundSelected,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: Colors.dark.accent,
      background: Colors.dark.background,
      card: Colors.dark.background,
      text: Colors.dark.text,
      border: Colors.dark.backgroundSelected,
    },
  },
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={navigationThemes[colorScheme === 'dark' ? 'dark' : 'light']}>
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
