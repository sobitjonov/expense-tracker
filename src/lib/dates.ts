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

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Shifts a calendar day, doing the arithmetic in UTC.
 *
 * Local-time arithmetic lands on the wrong day across a daylight-saving
 * boundary, where a "day" is 23 or 25 hours long. These values carry no time,
 * so UTC is the safe arena for the maths.
 */
export function shiftDays(date: IsoDate, delta: number): IsoDate {
  const [year, month, day] = assertIsoDate(date).split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + delta));
  return shifted.toISOString().slice(0, 10);
}

/**
 * A day heading for the expense list: 'Today', 'Yesterday', or 'Thu 5 Nov'.
 *
 * Built from fixed name tables rather than Intl, for the same reason money is
 * formatted by hand: Hermes builds vary in their Intl support, and a heading
 * that silently renders as a raw number on device is easy to miss.
 */
export function formatDayLabel(date: IsoDate, today: IsoDate = todayIso()): string {
  const iso = assertIsoDate(date);

  if (iso === today) {
    return 'Today';
  }
  if (iso === shiftDays(today, -1)) {
    return 'Yesterday';
  }

  const [year, month, day] = iso.split('-').map(Number);
  const weekday = WEEKDAY_NAMES[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  const monthName = MONTH_NAMES[month - 1];

  return iso.slice(0, 4) === today.slice(0, 4)
    ? `${weekday} ${day} ${monthName}`
    : `${weekday} ${day} ${monthName} ${year}`;
}

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** A month heading, e.g. 'November 2026'. */
export function formatMonthLabel(month: IsoMonth): string {
  if (!isIsoMonth(month)) {
    throw new InvalidDateError(month);
  }
  return `${FULL_MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

/**
 * Shifts a month, carrying across year boundaries.
 *
 * The modulo is written to stay positive for negative deltas, since
 * JavaScript's `%` keeps the sign of the dividend: `-1 % 12` is `-1`.
 */
export function shiftMonths(month: IsoMonth, delta: number): IsoMonth {
  if (!isIsoMonth(month)) {
    throw new InvalidDateError(month);
  }

  const index = Number(month.slice(0, 4)) * 12 + (Number(month.slice(5, 7)) - 1) + delta;
  const year = Math.floor(index / 12);
  const monthNumber = ((index % 12) + 12) % 12 + 1;

  return `${year}-${String(monthNumber).padStart(2, '0')}`;
}

/** The month a date falls in, for the device's local today. */
export function currentMonth(now: Date = new Date()): IsoMonth {
  return monthOf(todayIso(now));
}
