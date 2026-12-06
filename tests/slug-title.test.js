const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugTitle', () => {
  test('returns the slugify slug of input whose slug is at most 40 characters', () => {
    expect(slugTitle('Hello, World!!')).toBe('hello-world');
    expect(slugTitle('Hello, World!!')).toBe(slugify('Hello, World!!'));
    expect(slugTitle('  Mixed CASE  text ')).toBe('mixed-case-text');
    expect(slugTitle('  Mixed CASE  text ')).toBe(slugify('  Mixed CASE  text '));
  });

  test('keeps a slug of exactly 40 characters whole', () => {
    const result = slugTitle('a'.repeat(40));
    expect(result).toBe('a'.repeat(40));
    expect(result).toHaveLength(40);
  });

  test('cuts a slug longer than 40 characters to its first 40 characters', () => {
    expect(slugTitle('a'.repeat(41))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(100))).toBe('a'.repeat(40));
    const input = 'Ab Cd '.repeat(20);
    const result = slugTitle(input);
    expect(result).toHaveLength(40);
    expect(result).toBe(slugify(input).slice(0, 40));
    expect(result).toBe('ab-cd-ab-cd-ab-cd-ab-cd-ab-cd-ab-cd-ab-c');
  });

  test('does not end with a dash when the 40-character cut falls right after a dash', () => {
    const input = 'a'.repeat(39) + ' b';
    const result = slugTitle(input);
    expect(result).not.toMatch(/-$/);
    expect(result).not.toMatch(/^-/);
    expect(result.length).toBeGreaterThan(0);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(slugify(input).startsWith(result)).toBe(true);
  });
});
