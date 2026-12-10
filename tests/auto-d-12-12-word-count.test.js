const { wordCount } = require('../src/auto-d-12-12-word-count');

test('counts words separated by single spaces', () => {
  expect(wordCount('hello world foo')).toBe(3);
  expect(wordCount("don't stop-me now")).toBe(3);
});

test('the empty string has no words', () => {
  expect(wordCount('')).toBe(0);
});

test('a whitespace-only string has no words', () => {
  expect(wordCount('   \t\n  ')).toBe(0);
});

test('leading, trailing and repeated whitespace of any kind separates words', () => {
  expect(wordCount('  a  b\t\nc  ')).toBe(3);
  expect(wordCount('one\ntwo')).toBe(2);
});

test('a single word counts as one', () => {
  expect(wordCount('word')).toBe(1);
});
