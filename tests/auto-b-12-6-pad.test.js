const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  test('pads a shorter string on the left with ch to width characters', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    expect(padStart('7', 3, '0')).toHaveLength(3);
    expect(padStart('abc', 6, '-')).toBe('---abc');
    expect(padStart('abc', 6, '-')).toHaveLength(6);
  });

  test('uses a space as the fill when ch is omitted', () => {
    expect(padStart('ab', 5)).toBe('   ab');
    expect(padStart('ab', 5, undefined)).toBe('   ab');
  });

  test('returns a string already width or longer unchanged, without truncating', () => {
    expect(padStart('ab', 3, 'x')).toBe('xab');
    expect(padStart('abc', 3, 'x')).toBe('abc');
    expect(padStart('abcdef', 3, 'x')).toBe('abcdef');
  });

  test('converts a non-string s to a string before padding', () => {
    expect(padStart(42, 5, '0')).toBe('00042');
    expect(typeof padStart(42, 5, '0')).toBe('string');
    expect(padStart(null, 6, '*')).toBe('**null');
    expect(padStart(12345, 3)).toBe('12345');
  });

  test('leaves s unchanged for zero or negative width and pads an empty s fully', () => {
    expect(padStart('a', 0)).toBe('a');
    expect(padStart('a', -3)).toBe('a');
    expect(padStart('', 3, '-')).toBe('---');
  });

  test('never returns more than width characters with a multi-character fill', () => {
    const four = padStart('5', 4, 'ab');
    expect(four).toHaveLength(4);
    expect(four.endsWith('5')).toBe(true);
    expect(four).toBe('aba5');
    const two = padStart('5', 2, 'ab');
    expect(two).toHaveLength(2);
    expect(two.endsWith('5')).toBe(true);
    expect(two).toBe('a5');
  });
});
