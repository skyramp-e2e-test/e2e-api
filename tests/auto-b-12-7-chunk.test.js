const { chunk } = require('../src/auto-b-12-7-chunk');

describe('chunk', () => {
  test('splits into consecutive chunks of size with a shorter last chunk', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
  });

  test('a size larger than the array gives one chunk with every item', () => {
    expect(chunk([1, 2], 5)).toEqual([[1, 2]]);
  });

  test('an empty array gives no chunks', () => {
    expect(chunk([], 3)).toEqual([]);
  });

  test.each([0, -1, undefined, NaN])('refuses size %p with a RangeError', (size) => {
    expect(() => chunk([1, 2, 3], size)).toThrow(RangeError);
    expect(() => chunk([1, 2, 3], size)).toThrow('size must be positive');
  });

  test('accepts size 1 at the boundary', () => {
    expect(chunk([1, 2, 3], 1)).toEqual([[1], [2], [3]]);
  });

  test.each([
    [[1, 2, 3, 4, 5, 6], '2'],
    [[1, 2, 3, 4], 1.5],
    [[1, 2, 3, 4, 5, 6], 2.5],
  ])('%p with size %p is refused or gives consistent chunks', (items, size) => {
    let result;
    try {
      result = chunk(items, size);
    } catch (err) {
      expect(err instanceof RangeError || err instanceof TypeError).toBe(true);
      return;
    }
    expect(result.flat()).toEqual(items);
    const max = Math.ceil(Number(size));
    for (const c of result) expect(c.length).toBeLessThanOrEqual(max);
    const nonFinal = result.slice(0, -1).map((c) => c.length);
    expect(new Set(nonFinal).size).toBeLessThanOrEqual(1);
  });
});
