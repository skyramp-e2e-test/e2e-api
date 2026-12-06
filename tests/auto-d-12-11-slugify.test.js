'use strict';

const slugifyModule = require('../src/auto-d-12-11-slugify');
const { slugify } = slugifyModule;

describe('slugify', () => {
  it('module exports a slugify function', () => {
    expect(typeof slugifyModule.slugify).toBe('function');
  });

  it('lower-cases upper-case ASCII letters', () => {
    expect(slugify('HELLO')).toBe('hello');
    expect(slugify('Hello World')).toBe('hello-world');
  });

  it('collapses a mixed run of separators into a single dash', () => {
    expect(slugify('a  -_!b')).toBe('a-b');
  });

  it('collapses a run of dashes into a single dash', () => {
    expect(slugify('a---b')).toBe('a-b');
  });

  it('collapses each separator run between several words', () => {
    expect(slugify('one two  three')).toBe('one-two-three');
  });

  it('trims surrounding separators', () => {
    expect(slugify('  Hello World!  ')).toBe('hello-world');
  });

  it('removes both a leading and a trailing dash', () => {
    expect(slugify('--x--')).toBe('x');
  });

  it('returns an empty string for input made only of separators', () => {
    expect(slugify('!!!')).toBe('');
  });

  it('returns an empty string for empty input', () => {
    expect(slugify('')).toBe('');
  });

  it('converts a number to its string form instead of throwing', () => {
    expect(() => slugify(42)).not.toThrow();
    expect(slugify(42)).toBe('42');
  });
});
