'use strict';

const { wordCount } = require('../src/auto-d-12-12-word-count');

describe('wordCount', () => {
  it('counts words separated by single spaces', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('one')).toBe(1);
    expect(wordCount('a b c d e')).toBe(5);
  });

  it('returns 0 for an empty or whitespace-only string', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   ')).toBe(0);
    expect(wordCount('\t\n ')).toBe(0);
  });

  it('ignores leading, trailing and repeated whitespace of any kind', () => {
    expect(wordCount('  hello   world  ')).toBe(2);
    expect(wordCount('a\tb\nc\r\nd')).toBe(4);
  });

  it('does not split words on attached punctuation', () => {
    expect(wordCount("don't stop-me now, ok.")).toBe(4);
  });
});
