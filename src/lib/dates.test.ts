import {
  currentMonth,
  firstDayOfMonth,
  firstDayOfNextMonth,
  formatDayLabel,
  formatMonthLabel,
  InvalidDateError,
  isIsoDate,
  isIsoMonth,
  monthOf,
  shiftDays,
  shiftMonths,
  todayIso,
} from './dates';

describe('isIsoDate', () => {
  it.each([['2026-11-05'], ['2026-01-01'], ['2026-12-31'], ['2024-02-29']])(
    'accepts %s',
    (value) => {
      expect(isIsoDate(value)).toBe(true);
    }
  );

  it.each([['2026-11-5'], ['05-11-2026'], ['2026-13-01'], ['2026-11-32'], [''], ['2026-11']])(
    'rejects %p',
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    }
  );
});

describe('isIsoMonth', () => {
  it.each([['2026-01'], ['2026-12']])('accepts %s', (value) => {
    expect(isIsoMonth(value)).toBe(true);
  });

  it.each([['2026-00'], ['2026-13'], ['2026-1'], ['2026-11-05'], ['']])('rejects %p', (value) => {
    expect(isIsoMonth(value)).toBe(false);
  });
});

describe('todayIso', () => {
  it('reads local date parts, not UTC', () => {
    // 11pm on 5 November, local time. toISOString() would give the 6th for any
    // timezone east of UTC, filing the expense under the wrong calendar day.
    const lateEvening = new Date(2026, 10, 5, 23, 30, 0);

    expect(todayIso(lateEvening)).toBe('2026-11-05');
  });

  it('pads single-digit months and days', () => {
    expect(todayIso(new Date(2026, 0, 2, 12, 0, 0))).toBe('2026-01-02');
  });
});

describe('monthOf', () => {
  it('takes the year and month', () => {
    expect(monthOf('2026-11-05')).toBe('2026-11');
  });

  it('rejects a malformed date', () => {
    expect(() => monthOf('2026-11')).toThrow(InvalidDateError);
  });
});

describe('month range bounds', () => {
  it.each([
    ['2026-11', '2026-11-01', '2026-12-01'],
    ['2026-12', '2026-12-01', '2027-01-01'],
    ['2026-01', '2026-01-01', '2026-02-01'],
    ['2024-02', '2024-02-01', '2024-03-01'],
  ])('%s spans [%s, %s)', (month, from, until) => {
    expect(firstDayOfMonth(month)).toBe(from);
    expect(firstDayOfNextMonth(month)).toBe(until);
  });

  it('rejects a malformed month', () => {
    expect(() => firstDayOfNextMonth('2026-13')).toThrow(InvalidDateError);
  });
});

describe('shiftDays', () => {
  it.each([
    ['2026-11-05', 1, '2026-11-06'],
    ['2026-11-05', -1, '2026-11-04'],
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-01-01', -1, '2025-12-31'],
    ['2024-02-28', 1, '2024-02-29'],
    ['2026-02-28', 1, '2026-03-01'],
    ['2026-11-05', 0, '2026-11-05'],
  ])('%s shifted by %i is %s', (date, delta, expected) => {
    expect(shiftDays(date, delta)).toBe(expected);
  });

  it('crosses a daylight-saving boundary without losing a day', () => {
    // Clocks change in most of Europe on the last Sunday of October.
    expect(shiftDays('2026-10-24', 1)).toBe('2026-10-25');
    expect(shiftDays('2026-10-25', 1)).toBe('2026-10-26');
  });
});

describe('formatDayLabel', () => {
  const today = '2026-11-05';

  it.each([
    ['2026-11-05', 'Today'],
    ['2026-11-04', 'Yesterday'],
    ['2026-11-03', 'Tue 3 Nov'],
    ['2026-01-09', 'Fri 9 Jan'],
  ])('labels %s as %s', (date, expected) => {
    expect(formatDayLabel(date, today)).toBe(expected);
  });

  it('includes the year for a different year', () => {
    expect(formatDayLabel('2025-12-24', today)).toBe('Wed 24 Dec 2025');
  });

  it('rejects a malformed date', () => {
    expect(() => formatDayLabel('nope', today)).toThrow(InvalidDateError);
  });
});

describe('formatMonthLabel', () => {
  it.each([
    ['2026-11', 'November 2026'],
    ['2026-01', 'January 2026'],
    ['2026-12', 'December 2026'],
  ])('labels %s as %s', (month, expected) => {
    expect(formatMonthLabel(month)).toBe(expected);
  });

  it('rejects a malformed month', () => {
    expect(() => formatMonthLabel('2026-13')).toThrow(InvalidDateError);
  });
});

describe('shiftMonths', () => {
  it.each([
    ['2026-11', 1, '2026-12'],
    ['2026-11', -1, '2026-10'],
    ['2026-12', 1, '2027-01'],
    ['2026-01', -1, '2025-12'],
    ['2026-11', 0, '2026-11'],
    ['2026-11', 12, '2027-11'],
    ['2026-11', -12, '2025-11'],
    ['2026-01', -13, '2024-12'],
    ['2026-12', 13, '2028-01'],
  ])('%s shifted by %i is %s', (month, delta, expected) => {
    expect(shiftMonths(month, delta)).toBe(expected);
  });

  it('round-trips in both directions', () => {
    expect(shiftMonths(shiftMonths('2026-01', -1), 1)).toBe('2026-01');
    expect(shiftMonths(shiftMonths('2026-12', 1), -1)).toBe('2026-12');
  });

  it('rejects a malformed month', () => {
    expect(() => shiftMonths('2026-13', 1)).toThrow(InvalidDateError);
  });
});

describe('currentMonth', () => {
  it('uses local date parts, not UTC', () => {
    // 11pm on 31 December locally: toISOString() would roll into January.
    expect(currentMonth(new Date(2026, 11, 31, 23, 30, 0))).toBe('2026-12');
  });
});
