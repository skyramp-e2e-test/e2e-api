'use strict';

const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  it('pads a shorter string on the left with ch to exactly width characters', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    const r = padStart('abc', 6, '-');
    expect(r).toBe('---abc');
    expect(r).toHaveLength(6);
  });

  it('pads with a single space when ch is omitted', () => {
    expect(padStart('ab', 4)).toBe('  ab');
    expect(padStart('ab', 4, undefined)).toBe('  ab');
  });

  it('returns a string at or past width unchanged, and for width 0 or negative', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
    expect(padStart('abcd', 2, '0')).toBe('abcd');
    expect(padStart('ab', 0)).toBe('ab');
    expect(padStart('ab', -3)).toBe('ab');
  });

  it('converts a non-string s with String() before padding', () => {
    const r = padStart(42, 5, '0');
    expect(typeof r).toBe('string');
    expect(r).toBe('00042');
    expect(padStart(null, 6, '*')).toBe('**null');
  });

  it('cuts a multi-character ch so the result is exactly width characters', () => {
    const r = padStart('a', 4, 'ab');
    expect(r).toHaveLength(4);
    expect(r).toBe('abaa');
    expect(padStart('x', 5, 'xy')).toBe('xyxyx');
  });
});
