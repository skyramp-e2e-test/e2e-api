const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

test('strings that read the same backwards (odd and even length) are palindromes', () => {
  expect(isPalindrome('racecar')).toBe(true);
  expect(isPalindrome('abba')).toBe(true);
});

test('strings that do not read the same backwards are not palindromes', () => {
  expect(isPalindrome('hello')).toBe(false);
  expect(isPalindrome('ab')).toBe(false);
});

test('case is ignored', () => {
  expect(isPalindrome('RaceCar')).toBe(true);
  expect(isPalindrome('Abc')).toBe(false);
});

test('spaces are ignored, including asymmetric and leading/trailing spaces', () => {
  expect(isPalindrome('never odd or even')).toBe(true);
  expect(isPalindrome('taco cat')).toBe(true);
  expect(isPalindrome('  racecar ')).toBe(true);
  expect(isPalindrome('ab c')).toBe(false);
});

test('case and spaces are ignored together', () => {
  expect(isPalindrome('Never Odd Or Even')).toBe(true);
});

test('the empty string and a single character are palindromes', () => {
  expect(isPalindrome('')).toBe(true);
  expect(isPalindrome('a')).toBe(true);
});
