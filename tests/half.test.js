const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 4', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(0)).toBe(0);
});
test('half of a positive odd number rounds up from .5', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(5)).toBe(3);
});
test('half of a non-integer rounds to the nearest integer', () => {
  expect(halfRounded(2.6)).toBe(1);
  expect(Number.isInteger(halfRounded(2.6))).toBe(true);
  expect(halfRounded(3.4)).toBe(2);
  expect(Number.isInteger(halfRounded(3.4))).toBe(true);
});
