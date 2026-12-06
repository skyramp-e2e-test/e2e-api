'use strict';

const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  test('a multi-word name gives the first letter of each word, in order, upper case', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('grace brewster murray hopper')).toBe('GBMH');
  });

  test('a single word gives one letter', () => {
    expect(initials('ada')).toBe('A');
  });

  test('leading, trailing, repeated, tab and newline whitespace separate words without empty initials', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(initials('ada\tlovelace\nbyron')).toBe('ALB');
  });

  test('empty or whitespace-only input gives an empty string', () => {
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
  });

  test('only the first letter of an upper-case word is taken', () => {
    expect(initials('ADA lovelace')).toBe('AL');
  });

  test('a non-ASCII first letter is upper-cased', () => {
    expect(initials('émile zola')).toBe('ÉZ');
  });

  test('a first letter outside the BMP is kept whole, not split into a lone surrogate', () => {
    const result = initials('\u{1D49C}bc def');
    expect(result).toBe('\u{1D49C}D');
    const withoutPairs = result.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '');
    expect(/[\uD800-\uDFFF]/.test(withoutPairs)).toBe(false);
  });
});
