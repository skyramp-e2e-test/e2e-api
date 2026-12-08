const { slugify } = require('../src/auto-d-12-11-slugify');

describe('slugify', () => {
  test('lower-cases upper-case letters', () => {
    expect(slugify('HELLO')).toBe('hello');
    expect(slugify('Hello World')).toBe('hello-world');
  });

  test('turns each run of separator characters into exactly one dash', () => {
    expect(slugify('a  b!!c')).toBe('a-b-c');
    expect(slugify('a_b')).toBe('a-b');
    expect(slugify('xxxxx---y')).toBe('xxxxx-y');
    for (const input of ['a  b!!c', 'a_b', 'xxxxx---y']) {
      expect(slugify(input)).not.toContain('--');
    }
  });

  test('leaves no leading or trailing dash', () => {
    expect(slugify('  Hello, World!  ')).toBe('hello-world');
    expect(slugify('--a--')).toBe('a');
  });

  test('gives an empty slug for input with no letters or digits', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!!')).toBe('');
  });

  test('keeps accented letters as letters instead of splitting the word', () => {
    expect(['café-crème', 'cafe-creme']).toContain(slugify('Café Crème'));
  });

  test('leaves its own output unchanged', () => {
    const once = slugify('Hello, World!');
    expect(once).toBe('hello-world');
    expect(slugify(once)).toBe(once);
  });
});
