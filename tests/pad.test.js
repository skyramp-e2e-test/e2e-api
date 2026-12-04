const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  test('pads a shorter string on the left with ch to exactly width', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    expect(padStart('7', 3, '0')).toHaveLength(3);
    expect(padStart('ab', 3, '0')).toBe('0ab');
    expect(padStart('ab', 3, '0')).toHaveLength(3);
    expect(padStart('', 2, '*')).toBe('**');
    expect(padStart('', 2, '*')).toHaveLength(2);
  });

  test('fills with a space when ch is omitted', () => {
    expect(padStart('x', 3)).toBe('  x');
  });

  test('returns a string exactly width long unchanged', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
  });

  test('returns a string longer than width unchanged, not truncated', () => {
    expect(padStart('abcd', 3, '0')).toBe('abcd');
  });

  test('converts a non-string s with String() and returns a string', () => {
    const padded = padStart(5, 3, '0');
    expect(padded).toBe('005');
    expect(typeof padded).toBe('string');
    expect(padStart(null, 6)).toBe('  null');
    expect(padStart(12345, 3)).toBe('12345');
  });

  test('leaves s unchanged for a width of zero or below', () => {
    expect(padStart('a', 0)).toBe('a');
    expect(padStart('a', -1)).toBe('a');
  });
});
