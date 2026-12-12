import {
  CURRENCY_SYMBOL,
  formatCurrency,
  formatMoney,
  fromMinor,
  InvalidAmountError,
  toAmountInput,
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
    expect(formatMoney(total)).toBe('1 010');
  });
});

describe('formatMoney', () => {
  it.each([
    [0, '0'],
    [100, '1'],
    [4500000, '45 000'],
    [123456700, '1 234 567'],
    [-120000, '-1 200'],
  ])('formats %i as whole sums: %p', (minor, expected) => {
    expect(formatMoney(minor)).toBe(expected);
  });

  it.each([
    [5, '0,05'],
    [50, '0,50'],
    [1234, '12,34'],
    [123456789, '1 234 567,89'],
    [-5, '-0,05'],
  ])('keeps a stored fraction rather than rounding it away: %i as %p', (minor, expected) => {
    expect(formatMoney(minor)).toBe(expected);
  });

  it('rejects non-integer input', () => {
    expect(() => formatMoney(12.5)).toThrow(InvalidAmountError);
  });
});

describe('toAmountInput', () => {
  it.each([
    [4500000, '45000'],
    [100, '1'],
    [1234, '12.34'],
    [50, '0.50'],
  ])('turns %i into %p, which toMinor reads back', (minor, expected) => {
    expect(toAmountInput(minor)).toBe(expected);
    expect(toMinor(expected)).toBe(minor);
  });
});

describe('formatCurrency', () => {
  it('puts the symbol after the grouped amount, joined by a no-break space', () => {
    expect(formatCurrency(4500000)).toBe(`45 000 ${CURRENCY_SYMBOL}`);
  });

  it('uses the Uzbek Latin letter in soʻm, not an apostrophe', () => {
    expect(CURRENCY_SYMBOL).toBe('soʻm');
  });

  it('puts a minus sign at the front', () => {
    expect(formatCurrency(-120000)).toBe(`-1 200 ${CURRENCY_SYMBOL}`);
  });

  it('rejects non-integer input, as formatMoney does', () => {
    expect(() => formatCurrency(1.5)).toThrow(InvalidAmountError);
  });
});
