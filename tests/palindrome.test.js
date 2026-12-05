const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

describe('isPalindrome', () => {
  test('returns true for odd-length, even-length and single-character palindromes', () => {
    expect(isPalindrome('racecar')).toBe(true);
    expect(isPalindrome('abba')).toBe(true);
    expect(isPalindrome('a')).toBe(true);
  });

  test('returns false for non-palindromes, including ones whose ends match', () => {
    expect(isPalindrome('hello')).toBe(false);
    expect(isPalindrome('ab')).toBe(false);
    expect(isPalindrome('abca')).toBe(false);
  });

  test('ignores letter case without letting a non-palindrome pass', () => {
    expect(isPalindrome('RaceCar')).toBe(true);
    expect(isPalindrome('AbBa')).toBe(true);
    expect(isPalindrome('Abc')).toBe(false);
  });

  test('ignores spaces wherever they are and however many', () => {
    expect(isPalindrome('never odd or even')).toBe(true);
    expect(isPalindrome('Never Odd Or Even')).toBe(true);
    expect(isPalindrome('nurses run')).toBe(true);
    expect(isPalindrome('  ab  a ')).toBe(true);
    expect(isPalindrome('a b c')).toBe(false);
  });

  test('treats an empty or all-space string as a palindrome', () => {
    expect(isPalindrome('')).toBe(true);
    expect(isPalindrome('   ')).toBe(true);
  });

  test('reverses characters outside the Basic Multilingual Plane as whole characters', () => {
    expect(isPalindrome('\u{1F600}a\u{1F600}')).toBe(true);
    expect(isPalindrome('\u{1F600}a\u{1F601}')).toBe(false);
  });
});
