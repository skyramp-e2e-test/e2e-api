const { isPalindrome } = require('../src/auto-d-12-8-palindrome');

test('a string that reads the same backwards is a palindrome', () => {
  expect(isPalindrome('racecar')).toBe(true);
  expect(isPalindrome('abba')).toBe(true);
  expect(isPalindrome('a')).toBe(true);
});

test('a string that does not read the same backwards is not a palindrome', () => {
  expect(isPalindrome('hello')).toBe(false);
  expect(isPalindrome('ab')).toBe(false);
  expect(isPalindrome('abca')).toBe(false);
});

test('letter case is ignored', () => {
  expect(isPalindrome('RaceCar')).toBe(true);
  expect(isPalindrome('AbBa')).toBe(true);
  expect(isPalindrome('AbCa')).toBe(false);
});

test('spaces are ignored', () => {
  expect(isPalindrome('never odd or even')).toBe(true);
  expect(isPalindrome('taco cat')).toBe(true);
  expect(isPalindrome(' a b a ')).toBe(true);
  expect(isPalindrome('Taco Cat')).toBe(true);
  expect(isPalindrome('ab c')).toBe(false);
});

test('an empty or all-space string is a palindrome', () => {
  expect(isPalindrome('')).toBe(true);
  expect(isPalindrome('   ')).toBe(true);
});
