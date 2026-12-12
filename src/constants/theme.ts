import type { TextStyle } from 'react-native';

/**
 * The design system: every colour, distance, corner and text style the app
 * draws with. Screens compose these through the components in
 * `src/components`; a raw hex or a one-off font size in a screen is the drift
 * that made the M6 interface read as scattered text.
 *
 * The language is native iOS (the M7 decision): the grouped-list palette, the
 * system text styles, SF Symbols. Apple's conventions are a complete design
 * system that costs nothing to adopt and that the phone's own apps already
 * taught the user to read.
 *
 * Pairs that carry text are held to 4.5:1 contrast by `contrast.test.ts`.
 */
export const Colors = {
  light: {
    text: '#000000',
    textSecondary: '#6C6C70',
    /** The page behind grouped content. */
    background: '#F2F2F7',
    /** Cards and grouped rows. */
    surface: '#FFFFFF',
    surfacePressed: '#E5E5EA',
    /** Tracks, unfilled bars. */
    fill: '#E5E5EA',
    separator: '#C6C6C8',
    /** Tappable text and icons. */
    tint: '#0A6CD6',
    /** Filled buttons; carries `onAccent` text. */
    accent: '#0A6CD6',
    onAccent: '#FFFFFF',
    // #D32F2F was 4.46:1 on the grouped background.
    danger: '#C62828',
    /** A control that cannot be used right now. Decorative, so exempt from 4.5:1. */
    disabled: '#C7C7CC',
    toast: '#2E3135',
    onToast: '#FFFFFF',
    toastAction: '#5BB0FF',
    bar: 'rgba(242,242,247,0.94)',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#AEAEB2',
    background: '#000000',
    surface: '#1C1C1E',
    surfacePressed: '#2C2C2E',
    fill: '#2C2C2E',
    separator: '#38383A',
    // Lighter than the accent: #0A6CD6 as text on black is only 4.13:1.
    tint: '#4DA3FF',
    accent: '#0A6CD6',
    onAccent: '#FFFFFF',
    danger: '#FF6B66',
    disabled: '#48484A',
    toast: '#3A3D42',
    onToast: '#FFFFFF',
    toastAction: '#7CC0FF',
    bar: 'rgba(0,0,0,0.94)',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export type Theme = { readonly [K in ThemeColor]: string };

/** The only distances a layout uses. */
export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  /** Category icon tiles. */
  tile: 7,
  /** Cards, grouped sections, buttons, inputs. */
  card: 12,
  pill: 999,
} as const;

export const Layout = {
  /** Horizontal margin of grouped content from the screen edge. */
  inset: Spacing.lg,
  /** Apple's minimum touch target. */
  minTouch: 44,
  tileSize: 30,
  /** Where a row separator starts when the row leads with a tile. */
  separatorInsetWithTile: Spacing.lg + 30 + Spacing.md,
  separatorInset: Spacing.lg,
} as const;

/**
 * The iOS text styles at the default content size, plus two display sizes
 * for amounts. Dynamic Type scales all of them from here.
 */
export const Typography = {
  display: { fontSize: 40, lineHeight: 48, fontWeight: '700' },
  amountEntry: { fontSize: 56, lineHeight: 64, fontWeight: '700' },
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  subheadline: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  subheadlineEmphasized: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof Typography;
