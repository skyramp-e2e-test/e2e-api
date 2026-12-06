'use strict';

const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugify', () => {
  it('lower-cases letters and turns a single space into one dash', () => {
    expect(slugify('Hello World')).toBe('hello-world');
    expect(slugify('ABC')).toBe('abc');
  });

  it('collapses a run of mixed separators into exactly one dash', () => {
    expect(slugify('a  --  b')).toBe('a-b');
    expect(slugify('a_b.c/d')).toBe('a-b-c-d');
  });

  it('leaves no leading or trailing dash', () => {
    expect(slugify('  Hello! ')).toBe('hello');
    expect(slugify('--x--')).toBe('x');
  });

  it('gives an empty slug for empty or separator-only input', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!!')).toBe('');
  });

  it('converts a non-string argument to its string form instead of throwing', () => {
    expect(() => slugify(true)).not.toThrow();
    expect(slugify(true)).toBe('true');
  });
});
