'use strict';

const { padStart } = require('../src/auto-b-12-6-pad');

// Calls padStart and returns its result, or the error it threw.
function padOrError(s, width, ch) {
  try {
    return { out: padStart(s, width, ch) };
  } catch (err) {
    return { err };
  }
}

describe('padStart', () => {
  it('pads a shorter string on the left with ch to exactly width characters', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    expect(padStart('ab', 5, '*')).toBe('***ab');
  });

  it('returns a string at or past width unchanged', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
    expect(padStart('abcd', 3, '0')).toBe('abcd');
    expect(padStart('1', 0, '0')).toBe('1');
  });

  it('pads with a single space when ch is omitted', () => {
    expect(padStart('x', 3)).toBe('  x');
  });

  it('converts a non-string s to a string before padding', () => {
    expect(padStart(42, 5, '0')).toBe('00042');
    expect(padStart(42, 2, '0')).toBe('42');
  });

  it('pads an empty string entirely with ch', () => {
    expect(padStart('', 2, '-')).toBe('--');
  });

  it('does not pad past width with a multi-character ch', () => {
    // Either rejecting a multi-character ch or padding to exactly width is allowed.
    for (const [s, ch] of [['1', 'ab'], ['12', 'xyz']]) {
      const { out, err } = padOrError(s, 5, ch);
      if (err === undefined) {
        expect(out).toHaveLength(5);
        expect(out.endsWith(s)).toBe(true);
      }
    }
  });
});
