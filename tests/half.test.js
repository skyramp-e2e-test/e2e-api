const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of an even number rounded is its exact half', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(0)).toBe(0);
  expect(halfRounded(10)).toBe(5);
});
test('half of 3 rounded is the integer 2', () => {
  expect(halfRounded(3)).toBe(2);
  expect(Number.isInteger(halfRounded(3))).toBe(true);
});
test('half of a non-integer rounds to the nearest integer', () => {
  expect(halfRounded(7.2)).toBe(4);
  expect(halfRounded(2.9)).toBe(1);
});
test('half of a negative even number rounded is its exact negative half', () => {
  expect(halfRounded(-8)).toBe(-4);
});
