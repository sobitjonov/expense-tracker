import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Layout, Spacing } from '@/constants/theme';

export interface SheetHeaderProps {
  readonly title: string;
  readonly leading?: ReactNode;
  readonly trailing?: ReactNode;
}

/**
 * The bar across the top of a modal sheet: Cancel, a centred title, Done.
 *
 * Drawn rather than taken from the native stack header, which only the main
 * list uses. The forms rely on KeyboardAvoidingView keeping Save above the
 * keypad, and that was verified on the phone with the form at the top of the
 * sheet; a native header above it changes the offset KeyboardAvoidingView
 * measures from, which cannot be checked from Windows.
 */
export function SheetHeader({ title, leading, trailing }: SheetHeaderProps) {
  return (
    <View style={styles.bar}>
      <View style={[styles.side, styles.start]}>{leading}</View>
      <ThemedText type="headline" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      <View style={[styles.side, styles.end]}>{trailing}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: Layout.inset,
    gap: Spacing.sm,
  },
  side: {
    flex: 1,
    flexDirection: 'row',
  },
  start: {
    justifyContent: 'flex-start',
  },
  end: {
    justifyContent: 'flex-end',
  },
  title: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
