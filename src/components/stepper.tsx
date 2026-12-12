import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';

import { IconButton } from '@/components/button';
import { ThemedText } from '@/components/themed-text';

export interface StepperProps {
  /** What is being stepped, for VoiceOver: "Date", "Month". */
  readonly accessibilityLabel: string;
  readonly valueLabel: string;
  readonly decrementLabel: string;
  readonly incrementLabel: string;
  readonly onDecrement: () => void;
  readonly onIncrement: () => void;
  readonly canIncrement?: boolean;
  /** Wide enough for the longest value, so the chevrons do not jump as it changes. */
  readonly valueWidth?: number;
}

/**
 * A value between back and forward chevrons.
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
  valueWidth = 96,
}: StepperProps) {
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
      style={styles.stepper}
    >
      <IconButton icon="chevron.left" size={18} accessibilityLabel={decrementLabel} onPress={onDecrement} />
      <ThemedText type="headline" style={[styles.value, { minWidth: valueWidth }]}>
        {valueLabel}
      </ThemedText>
      <IconButton
        icon="chevron.right"
        size={18}
        accessibilityLabel={incrementLabel}
        disabled={!canIncrement}
        onPress={onIncrement}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  value: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
