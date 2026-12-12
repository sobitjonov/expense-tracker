import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export interface Segment {
  readonly key: string;
  readonly color: string;
  /** Any non-negative number; widths are proportional to the total. */
  readonly weight: number;
}

/**
 * One bar split by share, such as a month's spending by category. Decorative:
 * the same figures are always printed beside it as text.
 */
export function SegmentBar({ segments, height = 8 }: { readonly segments: readonly Segment[]; readonly height?: number }) {
  const theme = useTheme();
  const visible = segments.filter((segment) => segment.weight > 0);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.bar, { height, borderRadius: height / 2, backgroundColor: theme.fill }]}
    >
      {visible.map((segment) => (
        <View key={segment.key} style={{ flexGrow: segment.weight, flexBasis: 0, backgroundColor: segment.color }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 2,
    overflow: 'hidden',
  },
});
