'use strict';

const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugify', () => {
  test('lower-cases upper-case ASCII letters', () => {
    expect(slugify('Hello World')).toBe('hello-world');
    expect(slugify('ABC')).toBe('abc');
  });

  test('collapses a run of separator characters into exactly one dash', () => {
    expect(slugify('a  --  b')).toBe('a-b');
    expect(slugify('a_b.c/d')).toBe('a-b-c-d');
  });

  test('leaves no leading or trailing dash', () => {
    expect(slugify('  Hello! ')).toBe('hello');
    expect(slugify('--x--')).toBe('x');
  });

  test('keeps digits in the slug', () => {
    expect(slugify('Item 42')).toBe('item-42');
    expect(slugify('2024 Plan')).toBe('2024-plan');
  });

  test('converts a number input to its string form', () => {
    expect(slugify(123)).toBe('123');
  });

  test('gives an empty slug for empty or separator-only input', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!!')).toBe('');
    expect(slugify('   ')).toBe('');
  });
});
