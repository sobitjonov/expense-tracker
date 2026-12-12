import {
  CURRENCY_SYMBOL,
  formatCurrency,
  formatMoney,
  fromMinor,
  InvalidAmountError,
  toMinor,
} from './money';

describe('toMinor', () => {
  it.each([
    ['12.34', 1234],
    ['12', 1200],
    ['12.3', 1230],
    ['0.05', 5],
    ['0.5', 50],
    ['0', 0],
    ['.5', 50],
    ['12.', 1200],
    ['-12.34', -1234],
  ])('parses %s as %i minor units', (input, expected) => {
    expect(toMinor(input)).toBe(expected);
  });

  it('accepts numbers as well as strings', () => {
    expect(toMinor(12.34)).toBe(1234);
    expect(toMinor(0.1)).toBe(10);
  });

  it('trims surrounding whitespace', () => {
    expect(toMinor('  12.34  ')).toBe(1234);
  });

  it.each([
    ['12.344', 1234],
    ['12.345', 1235],
    ['12.346', 1235],
    ['12.999', 1300],
  ])('rounds %s half-up to %i', (input, expected) => {
    expect(toMinor(input)).toBe(expected);
  });

  it('rounds 1.005 to 101, which a float multiplication gets wrong', () => {
    // parseFloat('1.005') * 100 is 100.49999999999999, which rounds down to 100.
    expect(toMinor('1.005')).toBe(101);
  });

  it.each([[''], ['   '], ['abc'], ['1.2.3'], ['1,50'], ['NaN'], ['1e5'], ['$5']])(
    'rejects %p',
    (input) => {
      expect(() => toMinor(input)).toThrow(InvalidAmountError);
    }
  );
});

describe('fromMinor', () => {
  it('converts back to a decimal', () => {
    expect(fromMinor(1234)).toBe(12.34);
    expect(fromMinor(5)).toBe(0.05);
    expect(fromMinor(0)).toBe(0);
    expect(fromMinor(-1234)).toBe(-12.34);
  });

  it('rejects non-integer input', () => {
    expect(() => fromMinor(12.5)).toThrow(InvalidAmountError);
  });
});

describe('integer arithmetic avoids float drift', () => {
  it('sums 0.1 and 0.2 to exactly 0.3', () => {
    expect(0.1 + 0.2).not.toBe(0.3);

    const total = toMinor('0.1') + toMinor('0.2');

    expect(total).toBe(30);
    expect(fromMinor(total)).toBe(0.3);
  });

  it('sums a hundred 10.10 expenses to exactly 1010.00', () => {
    const total = Array.from({ length: 100 }, () => toMinor('10.10')).reduce((a, b) => a + b, 0);

    expect(total).toBe(101000);
    expect(formatMoney(total)).toBe('1,010.00');
  });
});

describe('formatMoney', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [50, '0.50'],
    [1234, '12.34'],
    [100000, '1,000.00'],
    [123456789, '1,234,567.89'],
    [-1234, '-12.34'],
    [-5, '-0.05'],
  ])('formats %i as %s', (minor, expected) => {
    expect(formatMoney(minor)).toBe(expected);
  });

  it('rejects non-integer input', () => {
    expect(() => formatMoney(12.5)).toThrow(InvalidAmountError);
  });
});

describe('formatCurrency', () => {
  it('puts the symbol before the grouped amount', () => {
    expect(formatCurrency(123450)).toBe(`${CURRENCY_SYMBOL}1,234.50`);
  });

  // "$-5.00" is how a naive prefix reads; nobody writes money that way.
  it('puts a minus sign before the symbol', () => {
    expect(formatCurrency(-5)).toBe(`-${CURRENCY_SYMBOL}0.05`);
  });

  it('rejects non-integer input, as formatMoney does', () => {
    expect(() => formatCurrency(1.5)).toThrow(InvalidAmountError);
  });
});
