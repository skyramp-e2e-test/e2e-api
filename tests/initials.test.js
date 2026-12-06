const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  test('takes the upper-cased first letter of each word, whatever the input case', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('Ada LOVELACE')).toBe('AL');
    expect(initials('élan vital')).toBe('ÉV');
  });

  test('a single word gives a single upper-case letter', () => {
    expect(initials('ada')).toBe('A');
  });

  test('leading, trailing and repeated whitespace adds no characters', () => {
    expect(initials('  ada \t lovelace\n ')).toBe('AL');
  });

  test('empty or whitespace-only input gives an empty string', () => {
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
  });

  test('keeps a first letter outside the Basic Multilingual Plane whole', () => {
    expect(initials('\u{1D49C}da lovelace')).toBe('\u{1D49C}L');
  });

  test('keeps every astral first code point whole, leaving no lone surrogate', () => {
    const result = initials('\u{1D49C}da \u{1F600}mile');
    expect(result).toBe('\u{1D49C}\u{1F600}');
    expect(result).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });
});
