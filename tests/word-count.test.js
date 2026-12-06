'use strict';

const { wordCount } = require('../src/auto-a-12-12-word-count');

describe('wordCount', () => {
  test('counts words separated by single spaces', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('one two three')).toBe(3);
  });

  test('counts a single word as one', () => {
    expect(wordCount('hello')).toBe(1);
  });

  test('returns 0 for an empty string', () => {
    expect(wordCount('')).toBe(0);
  });

  test('returns 0 for a whitespace-only string', () => {
    expect(wordCount('   ')).toBe(0);
    expect(wordCount(' \t\n ')).toBe(0);
  });

  test('ignores leading and trailing whitespace', () => {
    expect(wordCount('  hello world  ')).toBe(2);
    expect(wordCount('\nhello\n')).toBe(1);
  });

  test('treats a run of mixed whitespace as one separator', () => {
    expect(wordCount('a   b\tc\nd')).toBe(4);
    expect(wordCount('a \r\n b')).toBe(2);
  });

  test('does not split words on attached punctuation', () => {
    expect(wordCount('hello, world!')).toBe(2);
    expect(wordCount('well-known')).toBe(1);
  });
});
