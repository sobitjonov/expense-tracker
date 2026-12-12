export interface Swatch {
  readonly color: string;
  /** What VoiceOver reads. A hex value spoken aloud is meaningless. */
  readonly name: string;
}

/**
 * The colours offered when creating or recolouring a category.
 *
 * A fixed palette rather than a colour picker: every value is legible against
 * both the light and dark backgrounds, which an arbitrary hex is not, and it
 * needs no dependency.
 */
export const CATEGORY_PALETTE = [
  { color: '#4CAF50', name: 'Green' },
  { color: '#8BC34A', name: 'Lime' },
  { color: '#FFCA28', name: 'Amber' },
  { color: '#FF9800', name: 'Orange' },
  { color: '#FF7043', name: 'Coral' },
  { color: '#EF5350', name: 'Red' },
  { color: '#EC407A', name: 'Pink' },
  { color: '#AB47BC', name: 'Purple' },
  { color: '#7E57C2', name: 'Violet' },
  { color: '#42A5F5', name: 'Blue' },
  { color: '#26C6DA', name: 'Cyan' },
  { color: '#26A69A', name: 'Teal' },
  { color: '#8D6E63', name: 'Brown' },
  { color: '#78909C', name: 'Slate' },
] as const satisfies readonly Swatch[];

export const DEFAULT_CATEGORY_COLOR = CATEGORY_PALETTE[0].color;

/** Shown for an expense whose category cannot be found. */
export const UNKNOWN_CATEGORY_COLOR = '#78909C';
