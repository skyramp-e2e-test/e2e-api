const { chunk } = require('../src/auto-b-12-7-chunk');

test('splits an array whose length is a multiple of size into equal chunks in order', () => {
  expect(chunk([1, 2, 3, 4, 5, 6], 2)).toEqual([[1, 2], [3, 4], [5, 6]]);
  expect(chunk([1, 2, 3], 1)).toEqual([[1], [2], [3]]);
});

test('puts the remainder in the last chunk and gives one chunk when size exceeds length', () => {
  const input = [1, 2, 3, 4, 5];
  const result = chunk(input, 2);
  expect(result).toEqual([[1, 2], [3, 4], [5]]);
  expect(result.flat()).toEqual(input);
  expect(chunk([1, 2, 3], 5)).toEqual([[1, 2, 3]]);
});

test('returns no chunks for an empty array', () => {
  expect(chunk([], 3)).toEqual([]);
});

test.each([0, -1, NaN, undefined])('refuses a non-positive size %p with RangeError', (size) => {
  expect(() => chunk([1, 2], size)).toThrow(RangeError);
});

test('does not modify the input array', () => {
  const a = [1, 2, 3];
  chunk(a, 2);
  expect(a).toEqual([1, 2, 3]);
});

test('refuses a size that is not a number with TypeError', () => {
  expect(() => chunk([1, 2, 3, 4, 5, 6], '2')).toThrow(TypeError);
});

test('refuses a size that is not an integer with RangeError', () => {
  expect(() => chunk([1, 2, 3, 4, 5, 6], 2.5)).toThrow(RangeError);
  expect(() => chunk([1, 2], 0.5)).toThrow(RangeError);
});
