'use strict';

const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

describe('isPalindrome', () => {
  it('returns true for strings that read the same backwards (odd, even and single-character)', () => {
    expect(isPalindrome('racecar')).toBe(true);
    expect(isPalindrome('abba')).toBe(true);
    expect(isPalindrome('a')).toBe(true);
  });

  it('returns false for strings that do not read the same backwards, including after spaces are removed', () => {
    expect(isPalindrome('hello')).toBe(false);
    expect(isPalindrome('ab')).toBe(false);
    expect(isPalindrome('ab c')).toBe(false);
  });

  it('ignores case', () => {
    expect(isPalindrome('RaceCar')).toBe(true);
    expect(isPalindrome('Abba')).toBe(true);
  });

  it('ignores spaces', () => {
    expect(isPalindrome('taco cat')).toBe(true);
    expect(isPalindrome('never odd or even')).toBe(true);
    expect(isPalindrome('Never Odd Or Even')).toBe(true);
  });

  it('returns true for the empty string', () => {
    expect(isPalindrome('')).toBe(true);
  });
});
