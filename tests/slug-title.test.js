'use strict';

const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugTitle', () => {
  it('returns slugify output unchanged when the slug is 40 characters or fewer', () => {
    expect(slugTitle('Hello, World!')).toBe('hello-world');
    expect(slugTitle('Hello, World!')).toBe(slugify('Hello, World!'));
    expect(slugTitle('')).toBe('');
    expect(slugTitle('')).toBe(slugify(''));
    expect(slugTitle(42)).toBe('42');
    expect(slugTitle(42)).toBe(slugify(42));
  });

  it('keeps a 39 or 40 character slug whole and cuts a 41 character slug to 40', () => {
    expect(slugTitle('a'.repeat(39))).toBe('a'.repeat(39));
    expect(slugTitle('a'.repeat(40))).toBe('a'.repeat(40));
    const cut = slugTitle('a'.repeat(41));
    expect(cut).toBe('a'.repeat(40));
    expect(cut).toHaveLength(40);
  });

  it('cuts a long title to at most 40 characters taken from the start of its slug', () => {
    const s = 'The Quick Brown Fox Jumps Over The Lazy Dog Again';
    const r = slugTitle(s);
    expect(r.length).toBeLessThanOrEqual(40);
    expect(slugify(s).startsWith(r)).toBe(true);
  });

  it('does not leave a dash at either end when the cut lands on a separator', () => {
    for (const s of ['a'.repeat(39) + ' bbbb', 'x'.repeat(39) + ' yz']) {
      const r = slugTitle(s);
      expect(r).not.toMatch(/^-|-$/);
      expect(r.length).toBeLessThanOrEqual(40);
      expect(slugify(s).startsWith(r)).toBe(true);
    }
  });

  it('gives a long title a slug without a trailing dash at the cut', () => {
    const s = 'The Quick Brown Fox Jumps Over The Lazy Dog Again';
    const r = slugTitle(s);
    expect(r).not.toMatch(/-$/);
    expect(r.length).toBeLessThanOrEqual(40);
    expect(slugify(s).startsWith(r)).toBe(true);
  });
});
