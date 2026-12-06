const { slugify } = require('../src/auto-d-12-11-slugify');

test('lower-cases upper-case letters', () => {
  expect(slugify('Hello')).toBe('hello');
  expect(slugify('HELLO WORLD')).toBe('hello-world');
});

test('collapses a run of separator characters into exactly one dash', () => {
  const results = {
    'a  --  b': slugify('a  --  b'),
    'a!!!b': slugify('a!!!b'),
    'a_b.c': slugify('a_b.c'),
    'a\nb\tc': slugify('a\nb\tc'),
  };
  expect(results['a  --  b']).toBe('a-b');
  expect(results['a!!!b']).toBe('a-b');
  expect(results['a_b.c']).toBe('a-b-c');
  expect(results['a\nb\tc']).toBe('a-b-c');
  for (const slug of Object.values(results)) {
    expect(slug).not.toMatch(/--/);
  }
});

test('leaves no leading or trailing dash', () => {
  expect(slugify('  Hello World!  ')).toBe('hello-world');
  expect(slugify('--a--')).toBe('a');
  expect(slugify('!a')).toBe('a');
});

test('gives an empty slug for input with no word characters', () => {
  expect(slugify('')).toBe('');
  expect(slugify('!!!')).toBe('');
  expect(slugify('-')).toBe('');
});
