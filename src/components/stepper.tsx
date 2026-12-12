import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export interface StepperProps {
  /** What is being stepped, for VoiceOver: "Date", "Month". */
  readonly accessibilityLabel: string;
  readonly valueLabel: string;
  readonly decrementLabel: string;
  readonly incrementLabel: string;
  readonly onDecrement: () => void;
  readonly onIncrement: () => void;
  readonly canIncrement?: boolean;
}

/**
 * A value with - and + either side.
 *
 * To VoiceOver the whole control is a single adjustable element: swipe up or
 * down to change it, the value read back each time. That is how iOS presents
 * its own pickers and sliders. Without it, VoiceOver would read three separate
 * stops, "Previous day, button", "Today", "Next day, button", and the value
 * would not be read when it changed.
 */
export function Stepper({
  accessibilityLabel,
  valueLabel,
  decrementLabel,
  incrementLabel,
  onDecrement,
  onIncrement,
  canIncrement = true,
}: StepperProps) {
  const theme = useTheme();

  function onAccessibilityAction(event: AccessibilityActionEvent): void {
    if (event.nativeEvent.actionName === 'decrement') {
      onDecrement();
    } else if (event.nativeEvent.actionName === 'increment' && canIncrement) {
      onIncrement();
    }
  }

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: valueLabel }}
      accessibilityActions={[{ name: 'decrement' }, { name: 'increment' }]}
      onAccessibilityAction={onAccessibilityAction}
      style={[styles.stepper, { backgroundColor: theme.backgroundElement }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={decrementLabel}
        onPress={onDecrement}
        hitSlop={8}
        style={styles.button}
      >
        <ThemedText type="subtitle">-</ThemedText>
      </Pressable>

      <ThemedText type="smallBold" style={styles.value}>
        {valueLabel}
      </ThemedText>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={incrementLabel}
        disabled={!canIncrement}
        onPress={onIncrement}
        hitSlop={8}
        style={[styles.button, !canIncrement && styles.disabled]}
      >
        <ThemedText type="subtitle">+</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    paddingHorizontal: 8,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  value: {
    flexShrink: 1,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
});
