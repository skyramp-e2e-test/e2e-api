'use strict';

const { wordCount } = require('../src/auto-d-12-12-word-count');

describe('wordCount', () => {
  test('counts words separated by single spaces', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('one')).toBe(1);
  });

  test('ignores leading, trailing and repeated mixed whitespace', () => {
    expect(wordCount('  hello   world  ')).toBe(2);
    expect(wordCount('a\tb\nc\r\nd')).toBe(4);
  });

  test('returns 0 for an empty or whitespace-only string', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   ')).toBe(0);
    expect(wordCount('\n\t ')).toBe(0);
  });

  test('does not split words on attached punctuation', () => {
    expect(wordCount("don't stop-me")).toBe(2);
    expect(wordCount('hello, world!')).toBe(2);
  });
});
