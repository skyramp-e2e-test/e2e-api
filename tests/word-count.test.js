const { wordCount } = require('../src/auto-a-12-12-word-count');

describe('wordCount', () => {
  test('counts words separated by single spaces', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('one')).toBe(1);
    expect(wordCount('the quick brown fox')).toBe(4);
  });

  test('returns 0 for an empty string', () => {
    expect(wordCount('')).toBe(0);
  });

  test('returns 0 for a whitespace-only string', () => {
    expect(wordCount('   \t\n ')).toBe(0);
  });

  test('ignores leading, trailing and repeated spaces', () => {
    expect(wordCount('  a   b  ')).toBe(2);
  });

  test('treats tabs, newlines and CRLF as separators', () => {
    expect(wordCount('a\tb\nc\r\nd')).toBe(4);
  });

  test('keeps punctuation attached to its word', () => {
    expect(wordCount('hello, world!')).toBe(2);
    expect(wordCount("don't stop")).toBe(2);
  });

  test('counts a number input from its string form without throwing', () => {
    let result;
    expect(() => {
      result = wordCount(42);
    }).not.toThrow();
    expect(result).toBe(1);
  });
});
