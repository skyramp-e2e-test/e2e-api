'use strict';

const { wordCount } = require('../src/auto-d-12-12-word-count');

describe('wordCount', () => {
  test('counts words separated by single spaces', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('one')).toBe(1);
  });

  test('ignores leading, trailing and repeated spaces, tabs and newlines', () => {
    expect(wordCount('  a   b\tc\n d  ')).toBe(4);
    expect(wordCount('a\n\nb')).toBe(2);
  });

  test('returns 0 for an empty or whitespace-only string', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   \t\n ')).toBe(0);
  });

  test('does not split on an apostrophe or hyphen inside a word', () => {
    expect(wordCount("don't stop-now")).toBe(2);
  });

  test('treats non-breaking and ideographic spaces as separators', () => {
    expect(wordCount('a b')).toBe(2);
    expect(wordCount('a　b')).toBe(2);
  });
});
