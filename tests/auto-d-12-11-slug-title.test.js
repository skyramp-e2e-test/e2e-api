const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugTitle', () => {
  test('returns the full slug when it is 40 characters or shorter', () => {
    const cases = [
      ['Hello World', 'hello-world'],
      ['  My  First Post!! ', 'my-first-post'],
      ['a'.repeat(39), 'a'.repeat(39)],
      ['a'.repeat(40), 'a'.repeat(40)],
    ];
    for (const [input, expected] of cases) {
      expect(slugTitle(input)).toBe(expected);
      expect(slugTitle(input)).toBe(slugify(input));
    }
  });

  test('shortens a slug longer than 40 characters to its first 40', () => {
    for (const input of ['a'.repeat(41), 'a'.repeat(100), '!!!' + 'a'.repeat(45)]) {
      const result = slugTitle(input);
      expect(result).toBe('a'.repeat(40));
      expect(result.length).toBeLessThanOrEqual(40);
      expect(slugify(input).startsWith(result)).toBe(true);
    }
  });

  test('a cut inside a word keeps a prefix of the slug with no trailing dash', () => {
    const input = 'a'.repeat(38) + ' bcd';
    const result = slugTitle(input);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(slugify(input).startsWith(result)).toBe(true);
    expect(result).not.toMatch(/-$/);
  });

  test.each([
    ['The Quick Brown Fox Jumps Over The Lazy Dog Again'],
    ['a'.repeat(39) + ' bcd'],
  ])('a cut right after a word separator still gives a slug with no edge dash: %s', (input) => {
    const result = slugTitle(input);
    expect(result).not.toMatch(/^-|-$/);
    expect(result.length).toBeGreaterThan(0);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(slugify(input).startsWith(result)).toBe(true);
  });

  test('input with no letters or digits gives an empty slug', () => {
    expect(slugTitle('')).toBe('');
    expect(slugTitle('!!!---')).toBe('');
  });
});
