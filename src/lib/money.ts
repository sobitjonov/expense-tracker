/**
 * Money is represented as an integer number of minor units (cents).
 *
 * Floating-point cannot represent most decimal fractions exactly, so summing
 * float amounts drifts: 0.1 + 0.2 === 0.30000000000000004. Totals in a finance
 * app must be exact, so arithmetic happens in integers and conversion to a
 * decimal happens only at the display boundary.
 */

const MINOR_PER_MAJOR = 100;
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
 * Formats minor units as a grouped decimal string, e.g. 123456789 -> "1,234,567.89".
 *
 * Grouping is done by hand rather than with Intl or toLocaleString, because
 * Hermes builds vary in their Intl support and a totals column that silently
 * loses its separators on device is hard to notice.
 */
export function formatMoney(minor: number): string {
  assertInteger(minor);

  const sign = minor < 0 ? '-' : '';
  const absolute = Math.abs(minor);
  const whole = Math.floor(absolute / MINOR_PER_MAJOR);
  const cents = absolute % MINOR_PER_MAJOR;
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return `${sign}${grouped}.${String(cents).padStart(2, '0')}`;
}

function assertInteger(minor: number): void {
  if (!Number.isSafeInteger(minor)) {
    throw new InvalidAmountError(minor);
  }
}

/**
 * The one currency the app records in. The PRD rules out multiple currencies
 * for v1; which one is still an open question there, so it lives here, once,
 * rather than in every label.
 */
export const CURRENCY_SYMBOL = '$';

/** An amount as people read it: "$1,234.50", "-$0.05". */
export function formatCurrency(minor: number): string {
  const digits = formatMoney(minor);

  return digits.startsWith('-')
    ? `-${CURRENCY_SYMBOL}${digits.slice(1)}`
    : `${CURRENCY_SYMBOL}${digits}`;
}
