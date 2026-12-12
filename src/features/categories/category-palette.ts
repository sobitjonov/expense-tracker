/**
 * The colours offered when creating or recolouring a category.
 *
 * A fixed palette rather than a colour picker: every value is legible against
 * both the light and dark backgrounds, which an arbitrary hex is not, and it
 * needs no dependency.
 */
export const CATEGORY_PALETTE = [
  '#4CAF50',
  '#8BC34A',
  '#FFCA28',
  '#FF9800',
  '#FF7043',
  '#EF5350',
  '#EC407A',
  '#AB47BC',
  '#7E57C2',
  '#42A5F5',
  '#26C6DA',
  '#26A69A',
  '#8D6E63',
  '#78909C',
] as const;

export const DEFAULT_CATEGORY_COLOR = CATEGORY_PALETTE[0];
