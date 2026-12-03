const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  test('pads a shorter string on the left with ch to exactly width', () => {
    expect(padStart('ab', 5, '0')).toBe('000ab');
    expect(padStart('', 3, '-')).toBe('---');
  });

  test('pads with a single space when ch is omitted or undefined', () => {
    expect(padStart('ab', 5)).toBe('   ab');
    expect(padStart('ab', 4, undefined)).toBe('  ab');
  });

  test('returns a string at or past width, or with a non-positive width, unchanged', () => {
    expect(padStart('abcde', 5, '0')).toBe('abcde');
    expect(padStart('abcdef', 5, '0')).toBe('abcdef');
    expect(padStart('ab', 0, '0')).toBe('ab');
    expect(padStart('ab', -3, '0')).toBe('ab');
  });

  test('converts a non-string value to its string form before padding', () => {
    expect(padStart(42, 5, '0')).toBe('00042');
    expect(padStart(null, 6, '*')).toBe('**null');
  });

  test('pads to exactly width with a multi-character ch, cutting the repeated ch to fit', () => {
    const r = padStart('ab', 5, 'xy');
    expect(r).toHaveLength(5);
    expect(r).toBe('xyxab');
    const r2 = padStart('ab', 7, 'abc');
    expect(r2).toHaveLength(7);
    expect(r2).toBe('abcabab');
  });
});
