'use strict';

const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugTitle', () => {
  it('returns the full slug when it is shorter than 40 characters', () => {
    expect(slugTitle('Hello World')).toBe('hello-world');
    expect(slugTitle('  Already--Slugged!! ')).toBe('already-slugged');
    expect(slugTitle('  Already--Slugged!! ')).toBe(slugify('  Already--Slugged!! '));
  });

  it('returns a slug of exactly 40 characters whole', () => {
    expect(slugTitle('a'.repeat(40))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(40))).toHaveLength(40);
    expect(slugTitle('a'.repeat(39))).toBe('a'.repeat(39));
  });

  it('cuts a slug longer than 40 characters to its first 40, measured on the slug', () => {
    expect(slugTitle('a'.repeat(41))).toBe('a'.repeat(40));
    expect(slugTitle('b'.repeat(200))).toBe('b'.repeat(40));
    expect(slugTitle('!!!' + 'a'.repeat(45))).toBe('a'.repeat(40));
  });

  it('coerces non-string input to a string the way slugify does', () => {
    expect(slugTitle(12345)).toBe('12345');
    expect(slugTitle(null)).toBe('null');
    expect(slugTitle(undefined)).toBe('undefined');
    for (const x of [12345, null, undefined]) {
      expect(slugTitle(x)).toBe(slugify(x));
    }
  });

  it('returns an empty slug for input with no letters or digits', () => {
    expect(slugTitle('')).toBe('');
    expect(slugTitle('!!!')).toBe('');
  });

  it('keeps an inner dash that falls inside the 40-character limit', () => {
    expect(slugTitle('a'.repeat(38) + ' bc')).toBe('a'.repeat(38) + '-b');
  });

  it('does not leave a trailing dash when the cut lands on a dash', () => {
    const input = 'a'.repeat(39) + ' b';
    const r = slugTitle(input);
    expect(r.length).toBeLessThanOrEqual(40);
    expect(r.endsWith('-')).toBe(false);
    expect(slugify(input).startsWith(r)).toBe(true);
  });

  it('does not leave a trailing dash when a punctuation run is cut at the limit', () => {
    const input = 'a'.repeat(39) + '!!! bcd';
    const r = slugTitle(input);
    expect(r.length).toBeLessThanOrEqual(40);
    expect(r.endsWith('-')).toBe(false);
    expect(slugify(input).startsWith(r)).toBe(true);
  });
});
