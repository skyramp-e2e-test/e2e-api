'use strict';

const { padStart } = require('../src/auto-b-12-6-pad');

// Accepts either a refusal of the call (it throws) or a result padded to
// exactly `width` characters that still ends with `s`.
function expectPaddedToWidthOrRefused(call, width, s) {
  let result;
  try {
    result = call();
  } catch {
    return;
  }
  expect(result.length).toBe(width);
  expect(result.endsWith(s)).toBe(true);
}

describe('padStart', () => {
  it('pads on the left with spaces when no fill character is given', () => {
    expect(padStart('5', 3)).toBe('  5');
    expect(padStart('5', 3)).toHaveLength(3);
    expect(padStart('a', 3, undefined)).toBe('  a');
  });

  it('pads on the left with a single fill character to exactly width', () => {
    expect(padStart('7', 3, '0')).toBe('007');
    expect(padStart('ab', 3, '0')).toBe('0ab');
    expect(padStart('', 3, '*')).toBe('***');
  });

  it('returns a string already at or above width unchanged', () => {
    expect(padStart('abc', 3, '0')).toBe('abc');
    expect(padStart('abcd', 3, '0')).toBe('abcd');
    expect(padStart('a', 0)).toBe('a');
    expect(padStart('a', -3)).toBe('a');
  });

  it('converts a number to a string before padding', () => {
    expect(padStart(42, 5, '0')).toBe('00042');
    expect(padStart(0, 2, '0')).toBe('00');
  });

  it('never returns more than width characters with a multi-character fill', () => {
    expectPaddedToWidthOrRefused(() => padStart('a', 4, 'ab'), 4, 'a');
    expectPaddedToWidthOrRefused(() => padStart('a', 2, 'xyz'), 2, 'a');
  });
});
