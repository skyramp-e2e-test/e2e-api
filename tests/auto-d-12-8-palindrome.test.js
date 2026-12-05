const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

describe('isPalindrome', () => {
  test('returns true for strings that read the same backwards', () => {
    expect(isPalindrome('racecar')).toBe(true);
    expect(isPalindrome('abba')).toBe(true);
    expect(isPalindrome('a')).toBe(true);
  });

  test('returns false for strings that do not read the same backwards', () => {
    expect(isPalindrome('hello')).toBe(false);
    expect(isPalindrome('ab')).toBe(false);
    expect(isPalindrome('abca')).toBe(false);
  });

  test('ignores letter case', () => {
    expect(isPalindrome('RaceCar')).toBe(true);
    expect(isPalindrome('Abba')).toBe(true);
    expect(isPalindrome('AbBc')).toBe(false);
  });

  test('ignores spaces wherever they are', () => {
    expect(isPalindrome('nurses run')).toBe(true);
    expect(isPalindrome('Was it a car or a cat I saw')).toBe(true);
    expect(isPalindrome('  ab  ba ')).toBe(true);
    expect(isPalindrome('ab c')).toBe(false);
  });

  test('treats an empty or all-space string as reading the same backwards', () => {
    expect(isPalindrome('')).toBe(true);
    expect(isPalindrome('   ')).toBe(true);
  });
});
