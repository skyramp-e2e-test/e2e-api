const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugTitle', () => {
  test('a short title is returned as the slug slugify makes', () => {
    expect(slugTitle('Hello World')).toBe('hello-world');
    expect(slugTitle('Hello World')).toBe(slugify('Hello World'));
    expect(slugTitle('  Foo, Bar!  ')).toBe('foo-bar');
    expect(slugTitle('  Foo, Bar!  ')).toBe(slugify('  Foo, Bar!  '));
  });

  test('slugs of 39 and 40 characters pass unchanged, longer ones are cut to 40', () => {
    expect(slugTitle('a'.repeat(39))).toBe('a'.repeat(39));
    expect(slugTitle('a'.repeat(39))).toHaveLength(39);
    expect(slugTitle('a'.repeat(40))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(40))).toHaveLength(40);
    expect(slugTitle('a'.repeat(41))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(41))).toHaveLength(40);
    expect(slugTitle('A'.repeat(50))).toBe('a'.repeat(40));
    expect(slugTitle('A'.repeat(50))).toHaveLength(40);
  });

  test('a long multi-word title gives a prefix of its slug of at most 40 characters', () => {
    const title = 'The Quick Brown Fox Jumps Over The Lazy Dog Again And Again';
    const result = slugTitle(title);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(slugify(title).startsWith(result)).toBe(true);
  });

  test('a cut that lands on a dash does not leave a trailing dash', () => {
    const result = slugTitle('a'.repeat(39) + ' bcd');
    expect(result.length).toBeLessThanOrEqual(40);
    expect(result).not.toMatch(/-$/);
    expect(result.startsWith('a'.repeat(39))).toBe(true);
  });

  test('a cut that lands on a dash from a run of punctuation does not leave a trailing dash', () => {
    const result = slugTitle('a'.repeat(39) + '  !!b');
    expect(result.length).toBeLessThanOrEqual(40);
    expect(result).not.toMatch(/-$/);
    expect(result.startsWith('a'.repeat(39))).toBe(true);
  });

  test('an empty title or one with no letters or digits gives an empty slug', () => {
    expect(slugTitle('')).toBe('');
    expect(slugTitle('!!!')).toBe('');
  });

  test('a non-string input is converted as slugify converts it', () => {
    expect(() => slugTitle(123)).not.toThrow();
    expect(slugTitle(123)).toBe('123');
    expect(slugTitle(123)).toBe(slugify(123));
  });
});
