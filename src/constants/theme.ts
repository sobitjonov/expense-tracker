/**
 * Every colour the app draws with, in both appearances.
 *
 * A colour that is not here cannot follow the system's light/dark setting, so
 * screens take colours from `useTheme()` rather than writing hex values. The
 * exception is category colours, which belong to the data.
 *
 * Pairs that carry text are chosen for at least 4.5:1 contrast (WCAG AA for
 * normal-size text): `accent`/`onAccent`, `danger` on `background`, and
 * `onToast`/`toastAction` on `toast`.
 */
export const Colors = {
  light: {
    text: '#000000',
    textSecondary: '#60646C',
    background: '#FFFFFF',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    accent: '#0A6CD6',
    onAccent: '#FFFFFF',
    danger: '#D32F2F',
    toast: '#2E3135',
    onToast: '#FFFFFF',
    toastAction: '#5BB0FF',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#B0B4BA',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    accent: '#0A6CD6',
    onAccent: '#FFFFFF',
    danger: '#FF6B66',
    // Lifted off the black background, which the light-mode value would not be.
    toast: '#3A3D42',
    onToast: '#FFFFFF',
    toastAction: '#7CC0FF',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export type Theme = { readonly [K in ThemeColor]: string };
