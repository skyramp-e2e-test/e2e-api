'use strict';

const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

describe('isPalindrome', () => {
  it('returns true for strings that read the same backwards (odd, even, single character)', () => {
    expect(isPalindrome('racecar')).toBe(true);
    expect(isPalindrome('abba')).toBe(true);
    expect(isPalindrome('a')).toBe(true);
  });

  it('returns false for strings that do not read the same backwards, including a middle-only difference', () => {
    expect(isPalindrome('hello')).toBe(false);
    expect(isPalindrome('ab')).toBe(false);
    expect(isPalindrome('abca')).toBe(false);
  });

  it('ignores letter case without letting a non-palindrome pass', () => {
    expect(isPalindrome('RaceCar')).toBe(true);
    expect(isPalindrome('AbBa')).toBe(true);
    expect(isPalindrome('AbCa')).toBe(false);
  });

  it('ignores spaces between words, leading, trailing and repeated, without letting a non-palindrome pass', () => {
    expect(isPalindrome('never odd or even')).toBe(true);
    expect(isPalindrome('  taco   cat  ')).toBe(true);
    expect(isPalindrome('Never Odd Or Even')).toBe(true);
    expect(isPalindrome('ab c')).toBe(false);
  });

  it('treats empty and all-space input as a palindrome', () => {
    expect(isPalindrome('')).toBe(true);
    expect(isPalindrome('   ')).toBe(true);
  });

  it('still counts punctuation', () => {
    expect(isPalindrome('ab,a')).toBe(false);
    expect(isPalindrome('A man, a plan, a canal: Panama')).toBe(false);
  });

  it('compares accented letters and surrogate-pair emoji as whole characters', () => {
    expect(isPalindrome('été')).toBe(true);
    expect(isPalindrome('😀a😀')).toBe(true);
    expect(isPalindrome('ÉtÉ')).toBe(true);
  });
});
