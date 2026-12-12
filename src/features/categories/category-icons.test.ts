import { DEFAULT_CATEGORIES } from '@/data/category-repository';

import { categorySymbol, FALLBACK_CATEGORY_SYMBOL } from './category-icons';

describe('categorySymbol', () => {
  it('maps a stored key to its SF Symbol', () => {
    expect(categorySymbol('cart')).toBe('cart.fill');
  });

  it('falls back to the tag for a category with no icon', () => {
    expect(categorySymbol(null)).toBe(FALLBACK_CATEGORY_SYMBOL);
  });

  it('falls back to the tag for a key it does not know', () => {
    expect(categorySymbol('no-such-icon')).toBe(FALLBACK_CATEGORY_SYMBOL);
  });

  // A default seeded with a key the UI cannot map would silently show a tag.
  it.each(DEFAULT_CATEGORIES.filter((preset) => preset.icon !== 'tag'))(
    'has a real symbol for the default $name',
    (preset) => {
      expect(categorySymbol(preset.icon)).not.toBe(FALLBACK_CATEGORY_SYMBOL);
    }
  );
});
