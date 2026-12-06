const { wordCount } = require('../src/auto-a-12-12-word-count');

test('counts words separated by single spaces', () => {
  expect(wordCount('hello world')).toBe(2);
  expect(wordCount('one')).toBe(1);
  expect(wordCount('the quick brown fox')).toBe(4);
});

test('empty string has no words', () => {
  expect(wordCount('')).toBe(0);
});

test('whitespace-only string has no words', () => {
  expect(wordCount('   \t\n ')).toBe(0);
});

test('leading, trailing and mixed whitespace runs do not add words', () => {
  expect(wordCount('  a   b\tc\nd  ')).toBe(4);
  expect(wordCount('a\n\nb')).toBe(2);
});
