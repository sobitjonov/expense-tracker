import { Text, type TextProps } from 'react-native';

import { Typography, type TextVariant, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: TextVariant;
  themeColor?: ThemeColor;
  /**
   * Fixed-width digits, so amounts stacked in a column line up. Every amount
   * of money gets this; prose does not, where it looks spaced out.
   */
  numeric?: boolean;
};

/**
 * How far Dynamic Type may enlarge display text.
 *
 * Body text scales without limit, which is the point of Dynamic Type. Display
 * text starts at 34-56pt; at the largest accessibility sizes it would grow
 * past 140pt and push the content it labels off the screen. iOS caps its own
 * large titles for the same reason.
 */
export const DISPLAY_MAX_FONT_SCALE = 1.5;

const DISPLAY_VARIANTS: ReadonlySet<TextVariant> = new Set(['display', 'amountEntry', 'largeTitle']);

export function ThemedText({
  style,
  type = 'body',
  themeColor,
  numeric = false,
  maxFontSizeMultiplier,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      maxFontSizeMultiplier={
        maxFontSizeMultiplier ?? (DISPLAY_VARIANTS.has(type) ? DISPLAY_MAX_FONT_SCALE : undefined)
      }
      style={[
        { color: theme[themeColor ?? 'text'] },
        Typography[type],
        numeric && NUMERIC,
        style,
      ]}
      {...rest}
    />
  );
}

const NUMERIC = { fontVariant: ['tabular-nums'] } as const;
