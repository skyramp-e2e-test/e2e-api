const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('slugTitle', () => {
  test('returns slugify output unchanged for slugs of 40 characters or fewer', () => {
    expect(slugTitle('Hello World')).toBe('hello-world');
    expect(slugTitle('  Hello,  World!! ')).toBe('hello-world');
    expect(slugTitle('ABC')).toBe('abc');
    expect(slugTitle(123)).toBe('123');
    for (const input of ['Hello World', '  Hello,  World!! ', 'ABC', 123]) {
      expect(slugTitle(input)).toBe(slugify(input));
    }
  });

  test('caps the slug at 40 characters, keeping a 40-character slug whole', () => {
    expect(slugTitle('a'.repeat(39))).toBe('a'.repeat(39));
    expect(slugTitle('a'.repeat(40))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(41))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(200))).toHaveLength(40);
    const words = 'Word '.repeat(30);
    const result = slugTitle(words);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(slugify(words).startsWith(result)).toBe(true);
  });

  test('still returns a valid slug when the 40-character cut falls on a dash', () => {
    for (const input of ['a'.repeat(39) + ' b', 'a'.repeat(39) + ' bcd', 'Word '.repeat(30)]) {
      const result = slugTitle(input);
      expect(result.length).toBeLessThanOrEqual(40);
      expect(result).toMatch(SLUG);
      expect(slugify(input).startsWith(result)).toBe(true);
    }
  });

  test('leaves the cut unchanged when it lands on a letter', () => {
    const input = 'x'.repeat(10) + ' ' + 'y'.repeat(29) + ' z';
    expect(slugTitle(input)).toBe('xxxxxxxxxx-' + 'y'.repeat(29));
  });

  test('does not end with a dash after cutting at a separator', () => {
    const rInput = 'a'.repeat(39) + ' b';
    const wInput = 'Word '.repeat(30);
    const r = slugTitle(rInput);
    const w = slugTitle(wInput);
    for (const [result, input] of [[r, rInput], [w, wInput]]) {
      expect(result.length).toBeLessThanOrEqual(40);
      expect(result.endsWith('-')).toBe(false);
      expect(result).toMatch(SLUG);
      expect(slugify(input).startsWith(result)).toBe(true);
    }
  });

  test('gives an empty slug for input with no letters or digits', () => {
    expect(slugTitle('')).toBe('');
    expect(slugTitle('!!!')).toBe('');
  });
});
