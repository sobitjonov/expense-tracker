const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;

export class InvalidColourError extends Error {
  constructor(value: string) {
    super(`Not a #RRGGBB colour: ${value}`);
    this.name = 'InvalidColourError';
  }
}

/** WCAG 2.x relative luminance, 0 for black to 1 for white. */
export function relativeLuminance(hex: string): number {
  if (!HEX_COLOUR.test(hex)) {
    throw new InvalidColourError(hex);
  }

  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, from 1 (identical) to 21 (black on white). */
export function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Black or white, whichever reads better on `background`.
 *
 * Fixed white labels fail on most saturated mid-tones: white on amber is
 * 1.5:1, where 4.5:1 is the floor for normal-size text.
 */
export function readableTextOn(background: string): '#000000' | '#FFFFFF' {
  return contrastRatio(background, '#000000') >= contrastRatio(background, '#FFFFFF')
    ? '#000000'
    : '#FFFFFF';
}
