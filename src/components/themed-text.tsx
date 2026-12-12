import { StyleSheet, Text, type TextProps } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'subtitle' | 'small' | 'smallBold';
  themeColor?: ThemeColor;
};

/**
 * How far Dynamic Type may enlarge display text.
 *
 * Body text scales without limit, which is the point of Dynamic Type. Display
 * text starts at 32-48pt; at the largest accessibility sizes it would grow
 * past 140pt and push the content it labels off the screen. iOS caps its own
 * large titles for the same reason.
 */
export const DISPLAY_MAX_FONT_SCALE = 1.5;

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  maxFontSizeMultiplier,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const isDisplay = type === 'title' || type === 'subtitle';

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (isDisplay ? DISPLAY_MAX_FONT_SCALE : undefined)}
      style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  title: {
    fontSize: 48,
    fontWeight: 600,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: 32,
    lineHeight: 44,
    fontWeight: 600,
  },
});
