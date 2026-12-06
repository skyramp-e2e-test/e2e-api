'use strict';

const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugify', () => {
  it('lower-cases letters and turns a single space into one dash', () => {
    expect(slugify('Hello World')).toBe('hello-world');
    expect(slugify('ABC Def')).toBe('abc-def');
    expect(slugify('foo')).toBe('foo');
  });

  it('collapses a run of several separator characters into exactly one dash', () => {
    expect(slugify('Hello,   World!!')).toBe('hello-world');
    expect(slugify('a--b__c')).toBe('a-b-c');
    expect(slugify('a\nb\tc')).toBe('a-b-c');
  });

  it('leaves no leading or trailing dash and returns an empty string when no letters remain', () => {
    expect(slugify('  --Hello--  ')).toBe('hello');
    expect(slugify('-a-')).toBe('a');
    expect(slugify('!!!')).toBe('');
    expect(slugify('')).toBe('');
  });

  it('converts a non-string argument to a string instead of throwing', () => {
    expect(() => slugify(123)).not.toThrow();
    expect(slugify(123)).toBe('123');
  });
});
