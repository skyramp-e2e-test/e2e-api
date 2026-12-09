const { initials } = require('../src/auto-d-12-9-initials');

test('multi-word lower-case names give one upper-case letter per word, in order', () => {
  expect(initials('ada lovelace')).toBe('AL');
  expect(initials('grace brewster hopper')).toBe('GBH');
});

test('only the first letter of each word is taken, whatever its case', () => {
  expect(initials('ADA LOVELACE')).toBe('AL');
  expect(initials('Ada')).toBe('A');
  expect(initials('a')).toBe('A');
});

test('leading, trailing and repeated whitespace of any kind separates words', () => {
  expect(initials('  ada   lovelace  ')).toBe('AL');
  expect(initials('ada\tlove\nlace')).toBe('ALL');
});

test('a string with no words gives an empty result', () => {
  expect(initials('')).toBe('');
  expect(initials('   ')).toBe('');
  expect(initials(' \t\n ')).toBe('');
});

test('non-ASCII first letters are upper-cased as whole characters', () => {
  expect(initials('élodie ölund')).toBe('ÉÖ');
  expect(initials('\u{10428}ab cd')).toBe('\u{10400}C');
});

test('a first letter outside the BMP gives a well-formed upper-cased letter', () => {
  const r = initials('\u{10428}ab cd');
  expect(r).toBe('\u{10400}C');
  expect(r.isWellFormed ? r.isWellFormed() : !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(r)).toBe(true);
});
