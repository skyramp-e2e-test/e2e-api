const { initials } = require('../src/auto-d-12-9-initials');

const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

test('a lower-case multi-word name gives one upper-case letter per word, in order', () => {
  expect(initials('ada lovelace')).toBe('AL');
  expect(initials('grace brewster hopper')).toBe('GBH');
});

test('a single word gives exactly one letter', () => {
  expect(initials('ada')).toBe('A');
});

test('runs of spaces, tabs and newlines split words without adding letters', () => {
  expect(initials('  ada   lovelace  ')).toBe('AL');
  expect(initials('ada\tlove\nlace')).toBe('ALL');
});

test('an empty or whitespace-only string gives an empty string', () => {
  expect(initials('')).toBe('');
  expect(initials('   ')).toBe('');
});

test('upper-case input stays upper case and only first letters are used', () => {
  expect(initials('ADA LOVELACE')).toBe('AL');
  expect(initials('Ada Lovelace')).toBe('AL');
});

test('a non-ASCII first letter is upper-cased', () => {
  expect(initials('élan vital')).toBe('ÉV');
});

test('a word starting with an astral character yields a whole character, not half of one', () => {
  const r = initials('\u{1F600}abc def');
  expect(LONE_SURROGATE.test(r)).toBe(false);
  expect(['\u{1F600}D', 'D']).toContain(r);
});
