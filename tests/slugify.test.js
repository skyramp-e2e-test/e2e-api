'use strict';

const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugify', () => {
  test('lower-cases upper-case letters', () => {
    expect(slugify('ABC')).toBe('abc');
    expect(slugify('Hello')).toBe('hello');
    expect(slugify('MiXeD')).toBe('mixed');
  });

  test('turns each run of separator characters into a single dash', () => {
    const cases = [
      ['Hello World', 'hello-world'],
      ['Hello   World', 'hello-world'],
      ['Hello, World', 'hello-world'],
      ['a--b', 'a-b'],
      ['a_b', 'a-b'],
    ];
    for (const [input, expected] of cases) {
      const slug = slugify(input);
      expect(slug).toBe(expected);
      expect(slug).not.toMatch(/--/);
    }
  });

  test('leaves no leading or trailing dash', () => {
    expect(slugify('  Hello World  ')).toBe('hello-world');
    expect(slugify('Hello, World!')).toBe('hello-world');
    expect(slugify('-lead')).toBe('lead');
    expect(slugify('trail-')).toBe('trail');
  });

  test('gives an empty slug for empty or separator-only input', () => {
    expect(slugify('')).toBe('');
    expect(slugify('---')).toBe('');
    expect(slugify('   ')).toBe('');
  });
});
