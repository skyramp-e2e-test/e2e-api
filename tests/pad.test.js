const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  test('pads a shorter string on the left to exactly width characters', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    expect(padStart('ab', 3, '0')).toBe('0ab');
    expect(padStart('', 3, '*')).toBe('***');
    expect(padStart('7', 3, '0')).toHaveLength(3);
    expect(padStart('ab', 3, '0')).toHaveLength(3);
    expect(padStart('', 3, '*')).toHaveLength(3);
  });

  test('returns a string already at or past width unchanged, including width 0 and negative width', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
    expect(padStart('abcd', 3, '0')).toBe('abcd');
    expect(padStart('abc', 0)).toBe('abc');
    expect(padStart('abc', -2)).toBe('abc');
  });

  test('converts a non-string value to its string form before padding', () => {
    const padded = padStart(42, 5, '0');
    expect(typeof padded).toBe('string');
    expect(padded).toBe('00042');
    expect(padStart(null, 4)).toBe('null');
  });

  test('fills with a single space when ch is omitted or undefined', () => {
    expect(padStart('x', 4)).toBe('   x');
    expect(padStart('x', 4, undefined)).toBe('   x');
  });

  test.each([4, 5])('a multi-character fill keeps the result at width %i (or is refused)', (width) => {
    let result;
    try {
      result = padStart('x', width, 'ab');
    } catch {
      // Refusing a multi-character fill is an acceptable behaviour.
      return;
    }
    expect(typeof result).toBe('string');
    expect(result).toHaveLength(width);
    expect(result.endsWith('x')).toBe(true);
  });
});
