'use strict';

const { padStart } = require('../src/auto-b-12-6-pad');

describe('padStart', () => {
  it('pads a shorter string on the left with ch to exactly width characters', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    const padded = padStart('ab', 5, '*');
    expect(padded).toBe('***ab');
    expect(padded).toHaveLength(5);
  });

  it('returns a string of length width or more unchanged, and pads one short by one character', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
    expect(padStart('abcd', 3, '0')).toBe('abcd');
    expect(padStart('ab', 3, '0')).toBe('0ab');
  });

  it('pads with a space when ch is omitted', () => {
    expect(padStart('x', 3)).toBe('  x');
  });

  it('converts a non-string s to its string form before padding', () => {
    const r = padStart(42, 5, '0');
    expect(r).toBe('00042');
    expect(typeof r).toBe('string');
  });

  it('pads an empty string entirely with ch', () => {
    expect(padStart('', 3, '*')).toBe('***');
  });

  it('leaves s unchanged when width is zero or negative', () => {
    expect(padStart('x', 0)).toBe('x');
    expect(padStart('x', -2)).toBe('x');
  });
});
