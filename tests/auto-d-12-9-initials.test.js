const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  test('multi-word lower-case string gives each first letter, in order, upper-cased', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('grace brewster hopper')).toBe('GBH');
  });

  test('a single word gives exactly one letter', () => {
    expect(initials('alan')).toBe('A');
  });

  test('runs of whitespace, leading/trailing spaces, tabs and newlines give one letter per word', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(initials('ada\tlove\nlace')).toBe('ALL');
  });

  test('empty and whitespace-only strings give an empty string', () => {
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
  });

  test('only the first letter of each word is kept, upper-cased, including non-ASCII letters', () => {
    expect(initials('ADA lovelace')).toBe('AL');
    expect(initials('élan vital')).toBe('ÉV');
  });
});
