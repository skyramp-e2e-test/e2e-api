const { initials } = require('../src/auto-d-12-9-initials');

const LONE_HIGH_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/;

test('returns the first letter of each word, in order, with nothing between them', () => {
  expect(initials('ada lovelace')).toBe('AL');
  expect(initials('Grace Brewster Hopper')).toBe('GBH');
});

test('returns the upper-cased first letter of a single word', () => {
  expect(initials('ada')).toBe('A');
});

test('upper-cases each initial, including non-ASCII letters, and takes only the first letter of each word', () => {
  expect(initials('ADA LOVELACE')).toBe('AL');
  expect(initials('ada lovelace')).toBe('AL');
  expect(initials('éa ñu')).toBe('ÉÑ');
});

test('treats leading, trailing and repeated whitespace of any kind as word separators', () => {
  expect(initials('  ada \t\n lovelace  ')).toBe('AL');
  expect(initials('ada lovelace')).toBe('AL');
});

test('returns an empty string for empty or whitespace-only input', () => {
  expect(initials('')).toBe('');
  expect(initials('   \t ')).toBe('');
});

test('keeps a whole astral first letter rather than half of its surrogate pair', () => {
  const both = initials('\u{1D49C}da \u{1D401}ob');
  const second = initials('ada \u{1D401}ob');
  expect(both).toBe('\u{1D49C}\u{1D401}');
  expect(second).toBe('A\u{1D401}');
  expect(both).not.toMatch(LONE_HIGH_SURROGATE);
  expect(second).not.toMatch(LONE_HIGH_SURROGATE);
});
