const { initials } = require('../src/auto-d-12-9-initials');

// True when every code point of `str` is a whole character: no lone surrogate half.
function hasNoLoneSurrogate(str) {
  return Array.from(str).every((ch) => {
    const cp = ch.codePointAt(0);
    return cp < 0xd800 || cp > 0xdfff;
  });
}

describe('initials', () => {
  test('two words give their first letters, upper case, in order', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('ada lovelace')).toBe('AL');
  });

  test('every word contributes, not just the first two', () => {
    expect(initials('grace brewster hopper')).toBe('GBH');
  });

  test('runs of whitespace and padding separate words and add nothing', () => {
    expect(initials('  ada \t lovelace\n ')).toBe('AL');
  });

  test('empty or whitespace-only input gives an empty string', () => {
    expect(initials('')).toBe('');
    expect(initials('   \t')).toBe('');
  });

  test('a single word gives one letter', () => {
    expect(initials('ada')).toBe('A');
  });

  test('a non-ASCII first letter is upper-cased', () => {
    expect(initials('émile zola')).toBe('ÉZ');
  });

  test('a first letter outside the Basic Multilingual Plane is kept whole', () => {
    const r = initials('\u{1D49C}lice \u{1D505}ob');
    expect(r).toBe('\u{1D49C}\u{1D505}');
    expect(r).toHaveLength(4);
    expect(Array.from(r)).toHaveLength(2);
    expect(hasNoLoneSurrogate(r)).toBe(true);
  });

  test('an emoji first character is kept whole beside a plain word', () => {
    const r2 = initials('\u{1F600} smile');
    expect(r2).toBe('\u{1F600}S');
    expect(hasNoLoneSurrogate(r2)).toBe(true);
  });
});
