const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });
test('halfRounded returns exactly n / 2 when n is even, zero or negative even', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
  expect(halfRounded(0)).toBe(0);
  expect(halfRounded(-8)).toBe(-4);
});
test('halfRounded rounds the .5 of a positive odd n up to the integer above', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(1)).toBe(1);
  expect(halfRounded(7)).toBe(4);
});
test('halfRounded returns the integer nearest to n / 2 for non-integer n', () => {
  const results = [halfRounded(2.5), halfRounded(3.5), halfRounded(5.2)];
  expect(results).toEqual([1, 2, 3]);
  results.forEach((r) => expect(Number.isInteger(r)).toBe(true));
});
