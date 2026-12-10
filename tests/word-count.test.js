'use strict';

const { wordCount } = require('../src/auto-d-12-12-word-count');

describe('wordCount', () => {
  it('counts words separated by single spaces', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('one')).toBe(1);
    expect(wordCount('the quick brown fox')).toBe(4);
  });

  it('ignores leading, trailing and repeated spaces, tabs and newlines', () => {
    expect(wordCount('  a   b\tc\nd  ')).toBe(4);
    expect(wordCount('  a   b\tc\nd  ')).toBe(wordCount('a b c d'));
    expect(wordCount('a\n\nb')).toBe(2);
  });

  it('returns 0 for an empty or whitespace-only string', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   \t\n ')).toBe(0);
  });
});
