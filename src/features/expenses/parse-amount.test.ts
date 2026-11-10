import { parseAmount } from './parse-amount';

describe('parseAmount', () => {
  it.each([
    ['12.34', 1234],
    ['12', 1200],
    ['0.05', 5],
    ['.5', 50],
    ['  7.20  ', 720],
  ])('accepts %p as %i', (text, expected) => {
    expect(parseAmount(text)).toBe(expected);
  });

  it.each([[''], ['   '], ['0'], ['0.00'], ['-5'], ['abc'], ['1,50'], ['1e5'], ['$5']])(
    'rejects %p',
    (text) => {
      expect(parseAmount(text)).toBeNull();
    }
  );

  it.each([['12.'], ['.']])('treats the half-typed %p without throwing', (text) => {
    expect(() => parseAmount(text)).not.toThrow();
  });

  it('rejects zero, which the database would also refuse', () => {
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('0.0')).toBeNull();
  });
});
