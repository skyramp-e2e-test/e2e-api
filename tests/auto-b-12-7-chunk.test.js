const { chunk } = require('../src/auto-b-12-7-chunk');

describe('chunk', () => {
  test('splits items in order into chunks of size, the last holding the remainder', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([1, 2, 3], 1)).toEqual([[1], [2], [3]]);
  });

  test('gives full chunks and no trailing empty chunk when the count is a multiple of size', () => {
    expect(chunk([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
  });

  test('gives no chunks for an empty list', () => {
    expect(chunk([], 3)).toEqual([]);
  });

  test('gives one chunk with every item when size is at or above the item count', () => {
    expect(chunk([1, 2], 2)).toEqual([[1, 2]]);
    expect(chunk([1, 2], 5)).toEqual([[1, 2]]);
  });

  test.each([
    ['zero', 0],
    ['negative', -1],
    ['NaN', NaN],
    ['missing', undefined],
  ])('refuses a %s size with a RangeError', (_label, size) => {
    expect(() => chunk([1, 2], size)).toThrow(RangeError);
  });

  test('accepts size 1 as the smallest positive size', () => {
    expect(chunk([1, 2], 1)).toEqual([[1], [2]]);
  });

  test('leaves the input list as it was', () => {
    const arr = [1, 2, 3];
    const out = chunk(arr, 2);
    expect(arr).toEqual([1, 2, 3]);
    out[0].push(99);
    expect(arr).toEqual([1, 2, 3]);
  });

  test.each([
    ['fractional 0.5', 0.5],
    ['fractional 1.5', 1.5],
    ['numeric string "2"', '2'],
  ])('a %s size is refused or yields non-empty chunks no longer than size covering every item', (_label, size) => {
    const items = [1, 2, 3, 4, 5];
    let out;
    try {
      out = chunk(items, size);
    } catch {
      return;
    }
    for (const part of out) {
      expect(part.length).toBeGreaterThanOrEqual(1);
      expect(part.length).toBeLessThanOrEqual(Number(size));
    }
    expect(out.flat()).toEqual(items);
  });
});
