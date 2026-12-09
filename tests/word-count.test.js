'use strict';

const { wordCount } = require('../src/auto-d-12-12-word-count');

describe('wordCount', () => {
  it('counts words separated by single spaces', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('the quick brown fox')).toBe(4);
  });

  it('returns 0 for an empty or whitespace-only string', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   \t\n ')).toBe(0);
  });

  it('ignores leading, trailing and repeated spaces, tabs and newlines', () => {
    expect(wordCount('  a   b\tc\nd  ')).toBe(4);
  });

  it('counts a single word with no whitespace as one word', () => {
    expect(wordCount('word')).toBe(1);
  });
});
