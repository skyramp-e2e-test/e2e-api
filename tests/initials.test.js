const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  test('returns the upper-cased first letter of each lower-case word, in order', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('ada')).toBe('A');
    expect(initials('grace brewster murray hopper')).toBe('GBMH');
  });

  test('upper-cases capitalised and mixed-case words and uses only their first letter', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('aDA lOVELACE')).toBe('AL');
  });

  test('treats any run of whitespace, leading or trailing, as one separator', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(initials('ada\tbyron\nlovelace')).toBe('ABL');
  });

  test('returns an empty string for empty or whitespace-only input', () => {
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
  });

  test('upper-cases an accented Latin first letter', () => {
    expect(initials('élan vital')).toBe('ÉV');
  });

  test('keeps a first letter outside the BMP whole instead of half a surrogate pair', () => {
    const out = initials('\u{1D49C}da lovelace');
    expect(out).toBe('\u{1D49C}L');
    expect([...out].length).toBe(2);
    expect(out.isWellFormed()).toBe(true);
  });
});
