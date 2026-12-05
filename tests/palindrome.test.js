'use strict';

const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

describe('isPalindrome', () => {
  it('reports odd-length, even-length and single-character palindromes as true', () => {
    expect(isPalindrome('racecar')).toBe(true);
    expect(isPalindrome('abba')).toBe(true);
    expect(isPalindrome('a')).toBe(true);
  });

  it('reports strings that do not read the same backwards as false, including an inner mismatch', () => {
    expect(isPalindrome('hello')).toBe(false);
    expect(isPalindrome('ab')).toBe(false);
    expect(isPalindrome('abca')).toBe(false);
  });

  it('ignores letter case without making a non-palindrome pass', () => {
    expect(isPalindrome('RaceCar')).toBe(true);
    expect(isPalindrome('Abba')).toBe(true);
    expect(isPalindrome('AbBc')).toBe(false);
  });

  it('ignores spaces wherever they are', () => {
    expect(isPalindrome('never odd or even')).toBe(true);
    expect(isPalindrome('Never Odd Or Even')).toBe(true);
    expect(isPalindrome('  abba ')).toBe(true);
    expect(isPalindrome('ab c')).toBe(false);
  });
});
