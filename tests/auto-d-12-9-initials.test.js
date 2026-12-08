const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  test('a multi-word name gives the first letter of each word, in order, with no separator', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('Ada King Lovelace')).toBe('AKL');
  });

  test('lower-case first letters are returned upper case', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('ada Lovelace')).toBe('AL');
  });

  test('any run of whitespace separates words and leading or trailing whitespace adds nothing', () => {
    expect(initials('  ada \t\n  byron  lovelace ')).toBe('ABL');
    expect(initials('Ada  Lovelace')).toBe('AL');
  });

  test('an empty or whitespace-only string gives no initials', () => {
    expect(initials('')).toBe('');
    expect(initials(' \t ')).toBe('');
    expect(initials('   ')).toBe('');
  });

  test('a single word gives one initial', () => {
    expect(initials('cher')).toBe('C');
  });

  test('non-ASCII first letters are upper-cased too', () => {
    expect(initials('émile zola')).toBe('ÉZ');
  });
});
