import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export function LoadingState() {
  return (
    <View style={styles.centre}>
      <ActivityIndicator accessibilityLabel="Loading" />
    </View>
  );
}

export interface ErrorStateProps {
  /** What failed, in the user's terms: "Could not load your expenses". */
  readonly title: string;
  readonly error: Error | string;
  /** Usually "Try again"; "Go back" where retrying cannot help. */
  readonly action?: { readonly label: string; readonly onPress: () => void };
}

/**
 * The raw message is shown under the title on purpose. This is a single-user
 * app with no crash reporting, so the screen is the only place a SQLite error
 * ever surfaces for diagnosis.
 */
export function ErrorState({ title, error, action }: ErrorStateProps) {
  const theme = useTheme();

  return (
    <View style={styles.centre}>
      <ThemedText type="smallBold" style={styles.text}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
        {typeof error === 'string' ? error : error.message}
      </ThemedText>

      {action !== undefined ? (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: theme.backgroundElement },
            pressed && styles.pressed,
          ]}
        >
          <ThemedText type="smallBold">{action.label}</ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
  text: {
    textAlign: 'center',
  },
  action: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  pressed: {
    opacity: 0.6,
  },
});
