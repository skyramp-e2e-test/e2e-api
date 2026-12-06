const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

const FOX = 'The quick brown fox jumps over the lazy dog again and again';

describe('slugTitle', () => {
  test('a short title comes back as its full slug', () => {
    expect(slugTitle('Hello World')).toBe('hello-world');
    expect(slugTitle('Hello, World!')).toBe('hello-world');
    expect(slugTitle('  Mixed CASE  title ')).toBe('mixed-case-title');
    expect(slugTitle('  Mixed CASE  title ')).toBe(slugify('  Mixed CASE  title '));
  });

  test('a 40-character slug is kept whole and a 41-character slug is cut to 40', () => {
    expect(slugTitle('a'.repeat(40))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(41))).toBe('a'.repeat(40));
    expect(slugTitle('A'.repeat(40))).toBe('a'.repeat(40));
  });

  test('a long title is cut to at most 40 characters from the start of its slug', () => {
    const result = slugTitle(FOX);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(result.length).toBeGreaterThanOrEqual(39);
    expect(slugify(FOX).startsWith(result)).toBe(true);

    expect(slugTitle('!!!' + 'b'.repeat(45))).toBe('b'.repeat(40));
  });

  test('a title with no letters or digits gives an empty slug', () => {
    expect(slugTitle('')).toBe('');
    expect(slugTitle('!!!')).toBe('');
  });

  test.each([
    ['39 letters then a word', 'a'.repeat(39) + ' bcd'],
    ['fox sentence', FOX],
  ])('a slug cut at a separator does not end with a dash: %s', (_label, s) => {
    const result = slugTitle(s);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(slugify(s).startsWith(result)).toBe(true);
    expect(result.startsWith('-')).toBe(false);
    expect(result.endsWith('-')).toBe(false);
  });
});
