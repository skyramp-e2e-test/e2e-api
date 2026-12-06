const { slugTitle } = require('../src/auto-d-12-11-slug-title');
const { slugify } = require('../src/auto-d-12-11-slugify');

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('slugTitle', () => {
  test('returns the same slug as slugify for input whose slug is 40 characters or shorter', () => {
    const cases = [
      ['Hello World', 'hello-world'],
      ['  Foo, Bar & Baz!  ', 'foo-bar-baz'],
      ['', ''],
      [12345, '12345'],
    ];
    for (const [input, expected] of cases) {
      expect(slugTitle(input)).toBe(expected);
      expect(slugTitle(input)).toBe(slugify(input));
    }
  });

  test('keeps a slug of up to 40 characters whole and cuts a longer one to 40', () => {
    expect(slugTitle('a'.repeat(39))).toBe('a'.repeat(39));
    expect(slugTitle('a'.repeat(40))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(41))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(200))).toBe('a'.repeat(40));
    expect(slugTitle('a'.repeat(200)).length).toBe(40);
  });

  test('a cut result is still a slug with no trailing dash', () => {
    const one = slugTitle('a'.repeat(39) + ' bcd');
    expect(one.length).toBeLessThanOrEqual(40);
    expect(one).toMatch(SLUG);
    expect(one.endsWith('-')).toBe(false);

    const many = slugTitle('word '.repeat(50));
    expect(many.length).toBeLessThanOrEqual(40);
    expect(many).toMatch(SLUG);
    expect(many.endsWith('-')).toBe(false);
  });

  test('does not end with a dash when the slug has a dash at the 40th character', () => {
    const r = slugTitle('abcdefghij'.repeat(3) + 'abcdefghi' + ' z');
    expect(r.length).toBeLessThanOrEqual(40);
    expect(r.endsWith('-')).toBe(false);
    expect(r).toMatch(SLUG);
  });
});
