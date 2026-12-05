'use strict';

const { isPalindrome } = require('../src/auto-b-12-8-palindrome');

describe('isPalindrome', () => {
  it('returns true for lowercase strings that read the same backwards', () => {
    expect(isPalindrome('racecar')).toBe(true);
    expect(isPalindrome('abba')).toBe(true);
  });

  it('returns false for strings that do not read the same backwards', () => {
    expect(isPalindrome('hello')).toBe(false);
    expect(isPalindrome('ab')).toBe(false);
  });

  it('ignores case', () => {
    expect(isPalindrome('RaceCar')).toBe(true);
    expect(isPalindrome('Abba')).toBe(true);
    expect(isPalindrome('AbcA')).toBe(false);
  });

  it('ignores spaces and other whitespace wherever they are', () => {
    expect(isPalindrome('never odd or even')).toBe(true);
    expect(isPalindrome('taco cat')).toBe(true);
    expect(isPalindrome('a\tb\nb a')).toBe(true);
    expect(isPalindrome('  ab  ')).toBe(false);
  });

  it('treats empty, all-space and single-character strings as palindromes', () => {
    expect(isPalindrome('')).toBe(true);
    expect(isPalindrome('   ')).toBe(true);
    expect(isPalindrome('a')).toBe(true);
  });

  it('does not ignore punctuation', () => {
    expect(isPalindrome('race, car')).toBe(false);
  });
});
