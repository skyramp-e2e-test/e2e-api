const { chunk } = require('../src/auto-b-12-7-chunk');

describe('chunk', () => {
  test('splits an array whose length is a multiple of size into equal chunks in order', () => {
    expect(chunk([1, 2, 3, 4, 5, 6], 2)).toEqual([[1, 2], [3, 4], [5, 6]]);
    expect(chunk([1, 2, 3, 4, 5, 6], 3)).toEqual([[1, 2, 3], [4, 5, 6]]);
  });

  test('puts the remainder in the last chunk without losing or duplicating elements', () => {
    const numbers = [1, 2, 3, 4, 5];
    const result = chunk(numbers, 2);
    expect(result).toEqual([[1, 2], [3, 4], [5]]);
    expect(result.flat()).toEqual([1, 2, 3, 4, 5]);

    const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const lettersResult = chunk(letters, 3);
    expect(lettersResult).toEqual([['a', 'b', 'c'], ['d', 'e', 'f'], ['g']]);
    expect(lettersResult.flat()).toEqual(letters);
  });

  test('gives one chunk holding the whole array when size is at least its length', () => {
    expect(chunk([1, 2, 3], 3)).toEqual([[1, 2, 3]]);
    expect(chunk([1, 2, 3], 10)).toEqual([[1, 2, 3]]);
  });

  test('gives one single-element chunk per item for size 1', () => {
    expect(chunk([1, 2, 3], 1)).toEqual([[1], [2], [3]]);
  });

  test('gives an empty list of chunks for an empty array', () => {
    expect(chunk([], 2)).toEqual([]);
  });

  test('refuses a size of 0 or a negative size with a RangeError', () => {
    expect(() => chunk([1, 2], 0)).toThrow(RangeError);
    expect(() => chunk([1, 2], -1)).toThrow(RangeError);
    expect(() => chunk([], 0)).toThrow(RangeError);
  });

  test('refuses a missing or NaN size with a RangeError', () => {
    expect(() => chunk([1, 2])).toThrow(RangeError);
    expect(() => chunk([1, 2], undefined)).toThrow(RangeError);
    expect(() => chunk([1, 2], NaN)).toThrow(RangeError);
  }, 2000);

  test('does not modify the input array', () => {
    const arr = [1, 2, 3, 4, 5];
    const result = chunk(arr, 2);
    expect(arr).toEqual([1, 2, 3, 4, 5]);
    expect(arr).toHaveLength(5);
    expect(result[0]).not.toBe(arr);
  });
});
