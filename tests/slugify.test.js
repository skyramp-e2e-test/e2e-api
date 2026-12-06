const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugify', () => {
  test('lower-cases letters and turns a single separator into one dash', () => {
    expect(slugify('Hello World')).toBe('hello-world');
    expect(slugify('A_B')).toBe('a-b');
    expect(slugify('x\ny\tz')).toBe('x-y-z');
  });

  test('collapses a run of separators into exactly one dash', () => {
    expect(slugify('Hello,  World!!')).toBe('hello-world');
    expect(slugify('a -- b')).toBe('a-b');
    expect(slugify('Hello,  World!!')).not.toMatch(/--/);
  });

  test('leaves no leading or trailing dash', () => {
    expect(slugify('  Hello World!  ')).toBe('hello-world');
    expect(slugify('--a--b--')).toBe('a-b');
  });

  test('gives an empty slug for empty or separator-only input', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!!')).toBe('');
  });

  test('returns an existing slug unchanged', () => {
    expect(slugify('already-a-slug')).toBe('already-a-slug');
    expect(slugify(slugify('Hello, World'))).toBe(slugify('Hello, World'));
    expect(slugify('Hello, World')).toBe('hello-world');
  });

  test('converts a non-string input to a string instead of throwing', () => {
    expect(() => slugify(42)).not.toThrow();
    expect(slugify(42)).toBe('42');
  });

  test('keeps accented letters inside words (Café Déjà)', () => {
    expect(['café-déjà', 'cafe-deja']).toContain(slugify('Café Déjà'));
  });

  test('does not drop a leading accented letter (ÀB)', () => {
    expect(['àb', 'ab']).toContain(slugify('ÀB'));
  });
});
