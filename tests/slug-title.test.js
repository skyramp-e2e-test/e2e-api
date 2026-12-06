const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugTitle', () => {
  test('returns a short slug exactly as slugify gives it', () => {
    expect(slugTitle('Hello World')).toBe('hello-world');
    expect(slugTitle('  Foo -- Bar!! ')).toBe('foo-bar');
    expect(slugTitle('  Foo -- Bar!! ')).toBe(slugify('  Foo -- Bar!! '));
  });

  test('keeps a slug of exactly 40 or 39 characters whole', () => {
    const forty = slugTitle('a'.repeat(40));
    expect(forty).toBe('a'.repeat(40));
    expect(forty).toHaveLength(40);
    const thirtyNine = slugTitle('A'.repeat(39));
    expect(thirtyNine).toBe('a'.repeat(39));
    expect(thirtyNine).toHaveLength(39);
  });

  test('cuts a slug longer than 40 characters to its first 40, after punctuation is removed', () => {
    expect(slugTitle('a'.repeat(41))).toBe('a'.repeat(40));
    expect(slugTitle('b'.repeat(200))).toBe('b'.repeat(40));
    expect(slugTitle('b'.repeat(200))).toHaveLength(40);
    expect(slugTitle('!!!' + 'c'.repeat(45))).toBe('c'.repeat(40));
  });

  test('gives an empty slug for empty or punctuation-only input', () => {
    expect(slugTitle('')).toBe('');
    expect(slugTitle('!!!')).toBe('');
  });

  test('turns a non-string input into a string as slugify does', () => {
    expect(slugTitle(12345)).toBe('12345');
  });

  test('does not end with a dash when the 40-character cut lands on a word break', () => {
    const result = slugTitle('a'.repeat(39) + ' bcd');
    expect(result.length).toBeLessThanOrEqual(40);
    expect(result.startsWith('a'.repeat(39))).toBe(true);
    expect(result.endsWith('-')).toBe(false);
  });

  test('does not end with a dash when the cut lands on a run of punctuation', () => {
    const result = slugTitle('a'.repeat(39) + '!!!!! bcd');
    expect(result.length).toBeLessThanOrEqual(40);
    expect(result.startsWith('a'.repeat(39))).toBe(true);
    expect(result.endsWith('-')).toBe(false);
  });
});
