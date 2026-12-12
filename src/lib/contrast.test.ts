import { Colors } from '@/constants/theme';
import { CATEGORY_PALETTE } from '@/features/categories/category-palette';

import { contrastRatio, InvalidColourError, readableTextOn, relativeLuminance } from './contrast';

const AA_NORMAL_TEXT = 4.5;

describe('relativeLuminance', () => {
  it('spans 0 for black to 1 for white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBe(1);
  });

  it('accepts lower-case hex', () => {
    expect(relativeLuminance('#ffffff')).toBe(1);
  });

  it.each(['FFFFFF', '#FFF', '#GGGGGG', '#FFFFFF00', ''])('rejects %p', (value) => {
    expect(() => relativeLuminance(value)).toThrow(InvalidColourError);
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#0A6CD6', '#0A6CD6')).toBe(1);
  });

  it('does not depend on argument order', () => {
    expect(contrastRatio('#FFCA28', '#000000')).toBe(contrastRatio('#000000', '#FFCA28'));
  });
});

describe('readableTextOn', () => {
  it('picks black on light colours and white on dark ones', () => {
    expect(readableTextOn('#FFCA28')).toBe('#000000');
    expect(readableTextOn('#7E57C2')).toBe('#FFFFFF');
  });

  // The palette is fixed so that every colour can carry a label. This holds
  // it to that: adding a colour too mid-toned for either black or white fails.
  it.each(CATEGORY_PALETTE.map((swatch) => swatch.color))(
    'gives a legible label on palette colour %s',
    (color) => {
      expect(contrastRatio(color, readableTextOn(color))).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    }
  );
});

describe('theme contrast', () => {
  it.each(['light', 'dark'] as const)('%s text pairs meet WCAG AA', (scheme) => {
    const theme = Colors[scheme];

    expect(contrastRatio(theme.text, theme.background)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    expect(contrastRatio(theme.textSecondary, theme.background)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    expect(contrastRatio(theme.textSecondary, theme.backgroundElement)).toBeGreaterThanOrEqual(
      AA_NORMAL_TEXT
    );
    expect(contrastRatio(theme.onAccent, theme.accent)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    expect(contrastRatio(theme.danger, theme.background)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    expect(contrastRatio(theme.onToast, theme.toast)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    expect(contrastRatio(theme.toastAction, theme.toast)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });
});
