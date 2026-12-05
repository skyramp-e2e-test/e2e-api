const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  test('several words give their first letters, in order, upper-cased and joined', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('Grace Brewster Hopper')).toBe('GBH');
  });

  test('a single word gives one upper-case letter', () => {
    expect(initials('alan')).toBe('A');
  });

  test('only the first letter of each word is taken, upper-cased whatever its case', () => {
    expect(initials('aDA lOVELACE')).toBe('AL');
    expect(initials('Grace Hopper')).toBe('GH');
  });

  test('leading, trailing, repeated and non-space whitespace adds no initials', () => {
    expect(() => initials('  ada   lovelace  ')).not.toThrow();
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(() => initials('ada\tlove\nlace')).not.toThrow();
    expect(initials('ada\tlove\nlace')).toBe('ALL');
  });

  test('empty or whitespace-only input gives an empty string', () => {
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
    expect(initials('\t\n')).toBe('');
  });

  test('accented first letters are returned whole and upper-cased', () => {
    expect(initials('élodie ünal')).toBe('ÉÜ');
  });

  test('first letters outside the BMP are returned as whole code points', () => {
    const r = initials('\u{1D400}lice \u{1D401}ob');
    expect(r).toBe('\u{1D400}\u{1D401}');
    expect(Array.from(r)).toHaveLength(2);
    expect(Array.from(r).every((ch) => ch.codePointAt(0) < 0xd800 || ch.codePointAt(0) > 0xdfff)).toBe(true);
  });
});
