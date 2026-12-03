const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  test('pads a shorter string on the left with ch to exactly width characters', () => {
    const cases = [
      ['7', 3, '0', '007'],
      ['ab', 3, '0', '0ab'],
      ['', 2, '*', '**'],
    ];
    for (const [s, width, ch, expected] of cases) {
      const result = padStart(s, width, ch);
      expect(result).toBe(expected);
      expect(result).toHaveLength(width);
    }
  });

  test('pads with a space when ch is omitted or undefined', () => {
    expect(padStart('ab', 4)).toBe('  ab');
    expect(padStart('a', 3, undefined)).toBe('  a');
  });

  test('returns the string unchanged when it is already width or longer, or width is zero or negative', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
    expect(padStart('abcd', 3, '0')).toBe('abcd');
    expect(padStart('ab', 0, '0')).toBe('ab');
    expect(padStart('ab', -2, '0')).toBe('ab');
  });

  test('converts a non-string s with String() before padding', () => {
    const fromNumber = padStart(5, 3, '0');
    expect(fromNumber).toBe('005');
    expect(typeof fromNumber).toBe('string');
    expect(padStart(null, 6, '-')).toBe('--null');
  });
});
