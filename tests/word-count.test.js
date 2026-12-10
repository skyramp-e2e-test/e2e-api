const { wordCount } = require('../src/auto-d-12-12-word-count');

describe('wordCount', () => {
  test('counts words separated by single spaces', () => {
    expect(wordCount('one')).toBe(1);
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('the quick brown fox')).toBe(4);
  });

  test('treats runs of spaces and leading/trailing whitespace as one separator', () => {
    expect(wordCount('  a   b  ')).toBe(2);
  });

  test('separates words on tabs, newlines and CRLF', () => {
    expect(wordCount('a\tb\nc\r\nd')).toBe(4);
  });

  test('returns 0 for an empty string', () => {
    expect(wordCount('')).toBe(0);
  });

  test('returns 0 for a whitespace-only string', () => {
    expect(wordCount('   \t\n')).toBe(0);
  });
});
