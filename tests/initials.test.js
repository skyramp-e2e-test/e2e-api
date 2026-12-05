const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  test('a multi-word string gives each word\'s first letter, in order, upper-cased', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('grace brewster murray hopper')).toBe('GBMH');
  });

  test('a single word gives its one upper-case first letter', () => {
    expect(initials('grace')).toBe('G');
  });

  test('any run of whitespace separates words and adds or drops no initials', () => {
    expect(() => initials('  ada   lovelace  ')).not.toThrow();
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(() => initials('ada\tlove\nlace')).not.toThrow();
    expect(initials('ada\tlove\nlace')).toBe('ALL');
  });

  test('an empty or whitespace-only string gives an empty string', () => {
    expect(() => initials('')).not.toThrow();
    expect(initials('')).toBe('');
    expect(() => initials('   \t ')).not.toThrow();
    expect(initials('   \t ')).toBe('');
  });

  test('non-ASCII first letters are upper-cased', () => {
    expect(initials('élan vital')).toBe('ÉV');
  });
});
