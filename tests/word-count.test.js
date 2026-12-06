const { wordCount } = require('../src/auto-a-12-12-word-count');

describe('wordCount', () => {
  test('counts words separated by single spaces', () => {
    expect(wordCount('hello world foo')).toBe(3);
    expect(wordCount('hello')).toBe(1);
  });

  test('returns 0 for an empty or whitespace-only string', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   ')).toBe(0);
    expect(wordCount(' \t\n ')).toBe(0);
  });

  test('ignores leading, trailing and mixed runs of whitespace', () => {
    expect(wordCount('  a b  ')).toBe(2);
    expect(wordCount('a    b')).toBe(2);
    expect(wordCount('a\tb\nc\r\nd')).toBe(4);
  });

  test('does not split words on attached punctuation', () => {
    expect(wordCount("it's a well-known fact.")).toBe(4);
  });

  test('counts a large input correctly', () => {
    expect(wordCount('w '.repeat(100000))).toBe(100000);
  });
});
