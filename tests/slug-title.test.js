const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('slugTitle', () => {
  test.each([
    ['Hello World', 'hello-world'],
    ['  Hello,  World!  ', 'hello-world'],
    ['', ''],
    ['!!!', ''],
    [12345, '12345'],
  ])('returns the slugify slug of %p when it is 40 characters or fewer', (input, expected) => {
    expect(slugTitle(input)).toBe(expected);
    expect(slugTitle(input)).toBe(slugify(input));
  });

  test('keeps a slug of exactly 40 characters whole', () => {
    const result = slugTitle('a'.repeat(40));
    expect(result).toBe('a'.repeat(40));
    expect(result).toHaveLength(40);
  });

  test('cuts a slug longer than 40 characters to 40', () => {
    const justOver = slugTitle('a'.repeat(41));
    expect(justOver).toBe('a'.repeat(40));
    expect(justOver).toHaveLength(40);
    const longer = slugTitle('a'.repeat(100));
    expect(longer).toBe('a'.repeat(40));
    expect(longer).toHaveLength(40);
  });

  test.each([
    'a'.repeat(39) + ' b',
    'The Quick Brown Fox Jumps Over The Lazy Dog Again And Again',
  ])('a long input cut to 40 characters still gives a slug: %p', (input) => {
    const result = slugTitle(input);
    expect(result).toMatch(SLUG);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(slugify(input).startsWith(result)).toBe(true);
  });

  test.each([
    'a'.repeat(39) + ' b',
    'a'.repeat(39) + '!!!bbbb',
  ])('does not end with a dash when the cut lands on a dash: %p', (input) => {
    const result = slugTitle(input);
    expect(result.length).toBeLessThanOrEqual(40);
    expect(result.endsWith('-')).toBe(false);
    expect(result).toMatch(SLUG);
    expect(slugify(input).startsWith(result)).toBe(true);
    expect(result.startsWith('a'.repeat(39))).toBe(true);
  });
});
