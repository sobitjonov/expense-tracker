import { toMinor } from '@/lib/money';

/**
 * Turns the amount field's raw text into minor units, or null when it is not
 * a usable amount.
 *
 * Returning null rather than throwing is deliberate: this runs on every
 * keystroke, and a half-typed amount like "12." is not an error, it is just
 * not saveable yet.
 */
export function parseAmount(text: string): number | null {
  try {
    const minor = toMinor(text);
    return minor > 0 ? minor : null;
  } catch {
    return null;
  }
}
