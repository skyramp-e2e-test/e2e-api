const { padStart } = require('../src/auto-b-12-6-pad');

test('pads a shorter string on the left with the given character to width', () => {
  const padded = padStart('7', 3, '0');
  expect(padded).toBe('007');
  expect(padded).toHaveLength(3);
  const fromEmpty = padStart('', 3, '*');
  expect(fromEmpty).toBe('***');
  expect(fromEmpty).toHaveLength(3);
});

test('pads with spaces when no pad character is given', () => {
  expect(padStart('ab', 5)).toBe('   ab');
});

test('returns a string at or past width unchanged, never truncated', () => {
  expect(padStart('abc', 3, '0')).toBe('abc');
  expect(padStart('abcd', 3, '0')).toBe('abcd');
});

test('leaves the string unchanged for width 0 or a negative width', () => {
  expect(padStart('a', 0)).toBe('a');
  expect(() => padStart('a', -2)).not.toThrow();
  expect(padStart('a', -2)).toBe('a');
});

test('converts a number to its string form and returns a string', () => {
  const padded = padStart(42, 5, '0');
  expect(typeof padded).toBe('string');
  expect(padded).toBe('00042');
  const long = padStart(12345, 3, '0');
  expect(typeof long).toBe('string');
  expect(long).toBe('12345');
});
