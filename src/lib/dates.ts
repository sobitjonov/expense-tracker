/** A calendar day with no time and no timezone, e.g. '2026-11-05'. */
export type IsoDate = string;

/** A calendar month, e.g. '2026-11'. */
export type IsoMonth = string;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH_PATTERN = /^\d{4}-\d{2}$/;

export class InvalidDateError extends Error {
  constructor(input: string) {
    super(`Not an ISO date: ${JSON.stringify(input)}`);
    this.name = 'InvalidDateError';
  }
}

export function isIsoDate(value: string): boolean {
  return ISO_DATE_PATTERN.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function isIsoMonth(value: string): boolean {
  if (!ISO_MONTH_PATTERN.test(value)) {
    return false;
  }
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12;
}

export function assertIsoDate(value: string): IsoDate {
  if (!isIsoDate(value)) {
    throw new InvalidDateError(value);
  }
  return value;
}

/**
 * Today as a calendar day, read from local time.
 *
 * Deliberately not `toISOString().slice(0, 10)`, which is UTC: an expense
 * logged at 11pm local would be filed under the following day for anyone east
 * of Greenwich, and under the previous day for anyone west of it.
 */
export function todayIso(now: Date = new Date()): IsoDate {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function monthOf(date: IsoDate): IsoMonth {
  return assertIsoDate(date).slice(0, 7);
}

/** First day of a month, as the inclusive lower bound of a range query. */
export function firstDayOfMonth(month: IsoMonth): IsoDate {
  if (!isIsoMonth(month)) {
    throw new InvalidDateError(month);
  }
  return `${month}-01`;
}

/** First day of the following month, as the exclusive upper bound of a range query. */
export function firstDayOfNextMonth(month: IsoMonth): IsoDate {
  if (!isIsoMonth(month)) {
    throw new InvalidDateError(month);
  }
  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));

  return monthNumber === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(monthNumber + 1).padStart(2, '0')}-01`;
}
