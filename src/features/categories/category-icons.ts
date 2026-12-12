import type { IconName } from '@/components/icon';

/**
 * App-level icon keys, as stored in `categories.icon`, mapped to SF Symbols.
 * The database holds the key so it never depends on Apple's naming.
 */
const SYMBOLS: Readonly<Record<string, IconName>> = {
  cart: 'cart.fill',
  'fork-knife': 'fork.knife',
  bus: 'bus.fill',
  bolt: 'bolt.fill',
  bag: 'bag.fill',
  heart: 'heart.fill',
  ticket: 'ticket.fill',
  tag: 'tag.fill',
};

/** Categories created in the app, and renamed defaults, have no icon yet. */
export const FALLBACK_CATEGORY_SYMBOL: IconName = 'tag.fill';

export function categorySymbol(icon: string | null): IconName {
  return (icon !== null ? SYMBOLS[icon] : undefined) ?? FALLBACK_CATEGORY_SYMBOL;
}
