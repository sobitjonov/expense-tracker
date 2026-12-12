import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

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
  return (
    <View style={styles.centre}>
      <ThemedText type="headline" style={styles.text}>
        {title}
      </ThemedText>
      <ThemedText type="subheadline" themeColor="textSecondary" style={styles.text}>
        {typeof error === 'string' ? error : error.message}
      </ThemedText>

      {action !== undefined ? (
        <View style={styles.action}>
          <Button variant="secondary" label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

/** A quiet message where a list has nothing in it yet. */
export function EmptyState({ title, hint }: { readonly title: string; readonly hint?: string }) {
  return (
    <View style={styles.empty}>
      <ThemedText type="headline" style={styles.text}>
        {title}
      </ThemedText>
      {hint !== undefined ? (
        <ThemedText type="subheadline" themeColor="textSecondary" style={styles.text}>
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.xxl,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xxxl,
  },
  text: {
    textAlign: 'center',
  },
  action: {
    marginTop: Spacing.sm,
    minWidth: 160,
  },
});
