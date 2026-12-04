'use strict';

const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  it('pads a shorter string on the left with ch to exactly width characters', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    expect(padStart('', 3, '*')).toBe('***');
  });

  it('returns a string whose length equals width unchanged', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
  });

  it('returns a string longer than width unchanged, without truncating', () => {
    expect(padStart('abcd', 3, '0')).toBe('abcd');
    expect(padStart('x', 0)).toBe('x');
    expect(padStart('x', -2)).toBe('x');
  });

  it('pads with a space when ch is omitted', () => {
    expect(padStart('x', 3)).toBe('  x');
  });

  it('converts a non-string s to a string before padding', () => {
    const result = padStart(5, 3, '0');
    expect(typeof result).toBe('string');
    expect(result).toBe('005');
  });

  it('keeps the result at width characters with a multi-character ch', () => {
    const five = padStart('x', 5, 'ab');
    expect(five).toHaveLength(5);
    expect(five.endsWith('x')).toBe(true);

    const four = padStart('x', 4, 'ab');
    expect(four).toHaveLength(4);
    expect(four.endsWith('x')).toBe(true);
  });
});
