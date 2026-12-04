const { padStart } = require('../src/auto-b-12-6-pad');

test('pads a shorter string on the left with ch up to width', () => {
  expect(padStart('7', 3, '0')).toBe('007');
  expect(padStart('7', 3, '0')).toHaveLength(3);
  expect(padStart('', 2, '*')).toBe('**');
  expect(padStart('', 2, '*')).toHaveLength(2);
});

test('returns the string unchanged when its length is equal to or greater than width', () => {
  expect(padStart('ab', 3, '0')).toBe('0ab');
  expect(padStart('abc', 3, '0')).toBe('abc');
  expect(padStart('abcd', 3, '0')).toBe('abcd');
});

test('pads with a single space when ch is omitted', () => {
  expect(padStart('a', 3)).toBe('  a');
});

test('converts a non-string value to a string before padding', () => {
  expect(padStart(7, 3, '0')).toBe('007');
  expect(padStart(123, 2, '0')).toBe('123');
});

test('cuts a multi-character fill so the result is exactly width characters', () => {
  expect(padStart('a', 3, 'ab')).toBe('aba');
  expect(padStart('a', 3, 'ab')).toHaveLength(3);
  expect(padStart('abc', 6, 'xy')).toBe('xyxabc');
  expect(padStart('abc', 6, 'xy')).toHaveLength(6);
});
