/**
 * Money is represented as an integer number of minor units: tiyin, 100 to the
 * Uzbek sum, so the stored value is sums × 100.
 *
 * Floating-point cannot represent most decimal fractions exactly, so summing
 * float amounts drifts: 0.1 + 0.2 === 0.30000000000000004. Totals in a finance
 * app must be exact, so arithmetic happens in integers and conversion to a
 * decimal happens only at the display boundary.
 */

const MINOR_PER_MAJOR = 100;
const NO_BREAK_SPACE = ' ';
const AMOUNT_PATTERN = /^(-)?(\d*)(?:\.(\d*))?$/;

export class InvalidAmountError extends Error {
  constructor(input: string | number) {
    super(`Not a valid amount: ${JSON.stringify(input)}`);
    this.name = 'InvalidAmountError';
  }
}

/**
 * Parses a user-entered decimal amount into minor units, rounding half-up at
 * the third decimal place.
 *
 * Parsing walks the digit characters rather than multiplying a parsed float by
 * 100, because `parseFloat('1.005') * 100` is 100.49999999999999 and would
 * round down to the wrong cent.
 */
export function toMinor(input: string | number): number {
  const text = typeof input === 'number' ? String(input) : input.trim();
  const match = AMOUNT_PATTERN.exec(text);

  if (!match) {
    throw new InvalidAmountError(input);
  }

  const [, sign, whole = '', fraction = ''] = match;

  if (whole === '' && fraction === '') {
    throw new InvalidAmountError(input);
  }

  const keptFraction = `${fraction}00`.slice(0, 2);
  const roundingDigit = fraction.length > 2 ? Number(fraction[2]) : 0;

  let minor = Number(whole || '0') * MINOR_PER_MAJOR + Number(keptFraction);
  if (roundingDigit >= 5) {
    minor += 1;
  }

  if (!Number.isSafeInteger(minor)) {
    throw new InvalidAmountError(input);
  }

  return sign === '-' ? -minor : minor;
}

/**
 * Converts minor units back to a decimal number.
 *
 * For display and for handing a value back to an input field only. Never sum
 * the results of this: that reintroduces the float drift the integers avoid.
 */
export function fromMinor(minor: number): number {
  assertInteger(minor);
  return minor / MINOR_PER_MAJOR;
}

/**
 * Formats minor units the Uzbek way: 4500000 -> "45 000", 1234 -> "12,34".
 *
 * Tiyin are out of circulation, so whole sums are the norm and ",00" on every
 * amount would be noise. A fraction is still shown when one is stored, rather
 * than rounded away, so a total never misreports what is in the database.
 *
 * Grouping is done by hand rather than with Intl or toLocaleString, because
 * Hermes builds vary in their Intl support and a totals column that silently
 * loses its separators on device is hard to notice. The separator is a
 * no-break space so an amount never wraps across two lines.
 */
export function formatMoney(minor: number): string {
  assertInteger(minor);

  const sign = minor < 0 ? '-' : '';
  const absolute = Math.abs(minor);
  const whole = Math.floor(absolute / MINOR_PER_MAJOR);
  const fraction = absolute % MINOR_PER_MAJOR;
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, NO_BREAK_SPACE);

  return fraction === 0
    ? `${sign}${grouped}`
    : `${sign}${grouped},${String(fraction).padStart(2, '0')}`;
}

/**
 * Minor units as text for the amount field to edit: "45000", or "12.34" when a
 * fraction is stored. No grouping, because the field is parsed by `toMinor`.
 */
export function toAmountInput(minor: number): string {
  assertInteger(minor);
  return minor % MINOR_PER_MAJOR === 0
    ? String(minor / MINOR_PER_MAJOR)
    : fromMinor(minor).toFixed(2);
}

function assertInteger(minor: number): void {
  if (!Number.isSafeInteger(minor)) {
    throw new InvalidAmountError(minor);
  }
}

/**
 * The one currency the app records in: the Uzbek sum, in the Latin
 * orthography. U+02BB is the official letter in "soʻm", not an apostrophe.
 */
export const CURRENCY_SYMBOL = 'soʻm';

/** An amount as people read it: "45 000 soʻm", "-1 200 soʻm". */
export function formatCurrency(minor: number): string {
  return `${formatMoney(minor)}${NO_BREAK_SPACE}${CURRENCY_SYMBOL}`;
}
