'use strict';

const { initials } = require('../src/auto-d-12-9-initials');

// A high surrogate not followed by a low one, or a low surrogate not preceded by a high one.
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

describe('initials', () => {
  test('takes the first letter of each word, in order, joined with nothing', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('Cher')).toBe('C');
    expect(initials('Grace Brewster Hopper')).toBe('GBH');
  });

  test('upper-cases lower-case first letters, including non-ASCII ones', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('émile zola')).toBe('ÉZ');
  });

  test('splits on any whitespace and ignores leading, trailing and repeated whitespace', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(initials('ada\tlove\nlace')).toBe('ALL');
  });

  test('returns an empty string for empty or whitespace-only input', () => {
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
  });

  test('does not split a first character outside the Basic Multilingual Plane', () => {
    const emoji = initials('😀 smile');
    expect(LONE_SURROGATE.test(emoji)).toBe(false);
    expect(emoji.endsWith('S')).toBe(true);

    const mathLetter = initials('𝒜da lovelace');
    expect(LONE_SURROGATE.test(mathLetter)).toBe(false);
    expect(mathLetter.endsWith('L')).toBe(true);
  });
});
