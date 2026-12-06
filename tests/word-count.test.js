const { wordCount } = require('../src/auto-a-12-12-word-count');

test('counts words separated by single spaces', () => {
  expect(wordCount('hello world foo')).toBe(3);
});

test('counts a single word as one', () => {
  expect(wordCount('hello')).toBe(1);
});

test('ignores runs of spaces and leading/trailing whitespace', () => {
  expect(wordCount('  hello   world  ')).toBe(2);
});

test('treats tabs, newlines and CRLF as word separators', () => {
  expect(wordCount('a\tb\nc\r\nd')).toBe(4);
});

test('returns 0 for an empty string', () => {
  expect(wordCount('')).toBe(0);
});

test('returns 0 for a whitespace-only string', () => {
  expect(wordCount(' \t\n ')).toBe(0);
});

test('counts words with attached punctuation as words', () => {
  expect(wordCount('hello, world!')).toBe(2);
});
