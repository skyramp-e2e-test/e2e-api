const { slugify } = require('../src/auto-d-12-11-slugify');

test('lower-cases upper-case letters and turns a single space into one dash', () => {
  expect(slugify('Hello World')).toBe('hello-world');
  expect(slugify('ABC')).toBe('abc');
});

test('collapses a run of separator characters into exactly one dash', () => {
  expect(slugify('a  --  b')).toBe('a-b');
  expect(slugify('a  --  b')).not.toContain('--');
  expect(slugify('a!@#$b')).toBe('a-b');
  expect(slugify('a_b')).toBe('a-b');
  expect(slugify('tab\tnew\nline')).toBe('tab-new-line');
});

test('collapses mixed punctuation and spaces with upper case and padding', () => {
  expect(slugify('  Hello,   WORLD!! ')).toBe('hello-world');
});

test('leaves no leading or trailing dash and gives an empty slug for separator-only input', () => {
  expect(slugify('  hello  ')).toBe('hello');
  expect(slugify('--x--')).toBe('x');
  expect(slugify('!!!')).toBe('');
  expect(slugify('')).toBe('');
  expect(slugify('-')).toBe('');
});

test('converts a non-string argument to its string form without throwing', () => {
  expect(() => slugify(42)).not.toThrow();
  expect(() => slugify(true)).not.toThrow();
  expect(slugify(42)).toBe('42');
  expect(slugify(true)).toBe('true');
});
