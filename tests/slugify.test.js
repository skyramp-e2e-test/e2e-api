'use strict';

const slugifyModule = require('../src/auto-d-12-11-slugify');

const { slugify } = slugifyModule;

describe('slugify', () => {
  it('is exported as a named function', () => {
    expect(typeof slugifyModule.slugify).toBe('function');
  });

  it('lower-cases upper-case ASCII letters', () => {
    expect(slugify('Hello')).toBe('hello');
    expect(slugify('HELLO WORLD')).toBe('hello-world');
  });

  it('turns each run of separator characters into exactly one dash', () => {
    expect(slugify('a  -_ b')).toBe('a-b');
    expect(slugify('a---b')).toBe('a-b');
    expect(slugify('a.b,c')).toBe('a-b-c');
    for (const input of ['a  -_ b', 'a---b', 'a.b,c']) {
      expect(slugify(input)).not.toContain('--');
    }
  });

  it('leaves no leading or trailing dash', () => {
    expect(slugify('  Hello World!  ')).toBe('hello-world');
    expect(slugify('--x--')).toBe('x');
  });

  it('gives an empty slug for empty or separator-only input', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!!')).toBe('');
  });

  it('converts a non-string argument to its string form instead of throwing', () => {
    expect(slugify(true)).toBe('true');
    expect(slugify({ toString() { return 'Obj Name'; } })).toBe('obj-name');
  });
});
