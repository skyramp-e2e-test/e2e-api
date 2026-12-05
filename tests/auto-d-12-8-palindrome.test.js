'use strict';

const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

describe('isPalindrome', () => {
  it('returns true for strings that read the same backwards', () => {
    expect(isPalindrome('racecar')).toBe(true);
    expect(isPalindrome('abba')).toBe(true);
    expect(isPalindrome('a')).toBe(true);
  });

  it('returns false for strings that do not read the same backwards', () => {
    expect(isPalindrome('hello')).toBe(false);
    expect(isPalindrome('ab')).toBe(false);
    expect(isPalindrome('abca')).toBe(false);
  });

  it('ignores case', () => {
    expect(isPalindrome('RaceCar')).toBe(true);
    expect(isPalindrome('Abba')).toBe(true);
    expect(isPalindrome('AbBc')).toBe(false);
  });

  it('ignores spaces wherever they are', () => {
    expect(isPalindrome('never odd or even')).toBe(true);
    expect(isPalindrome('taco cat')).toBe(true);
    expect(isPalindrome('  racecar ')).toBe(true);
    expect(isPalindrome('Never Odd Or Even')).toBe(true);
    expect(isPalindrome('a b c')).toBe(false);
  });

  it('counts punctuation and other non-space characters', () => {
    expect(isPalindrome('ab,a')).toBe(false);
    expect(isPalindrome('A man, a plan, a canal: Panama')).toBe(false);
    expect(isPalindrome('a,a')).toBe(true);
  });

  it('treats empty and space-only input as reading the same backwards', () => {
    expect(isPalindrome('')).toBe(true);
    expect(isPalindrome('   ')).toBe(true);
  });
});
