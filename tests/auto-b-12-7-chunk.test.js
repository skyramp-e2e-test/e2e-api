const { chunk } = require('../src/auto-b-12-7-chunk');

// Every chunk but the last has one length, the last is no longer than it,
// no chunk is empty, and the chunks concatenate back to the input.
function expectWellFormedChunks(result, input) {
  expect(result.flat()).toEqual(input);
  result.forEach((c) => expect(c.length).toBeGreaterThan(0));
  const lengths = result.map((c) => c.length);
  const head = lengths.slice(0, -1);
  head.forEach((len) => expect(len).toBe(lengths[0]));
  expect(lengths[lengths.length - 1]).toBeLessThanOrEqual(lengths[0]);
}

describe('chunk', () => {
  test('splits an array whose length is a multiple of size into equal chunks, in order', () => {
    expect(chunk([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
    expect(chunk(['a', 'b', 'c', 'd', 'e', 'f'], 3)).toEqual([['a', 'b', 'c'], ['d', 'e', 'f']]);
  });

  test('puts the remainder in a shorter last chunk without losing or duplicating elements', () => {
    const input = [1, 2, 3, 4, 5];
    const result = chunk(input, 2);
    expect(result).toEqual([[1, 2], [3, 4], [5]]);
    expect(result.flat()).toEqual(input);
  });

  test('gives one chunk when size equals or exceeds the length', () => {
    expect(chunk([1, 2, 3], 3)).toEqual([[1, 2, 3]]);
    expect(chunk([1, 2, 3], 10)).toEqual([[1, 2, 3]]);
  });

  test('gives one chunk per element when size is 1', () => {
    expect(chunk([1, 2, 3], 1)).toEqual([[1], [2], [3]]);
  });

  test('gives no chunks for an empty array', () => {
    expect(chunk([], 3)).toEqual([]);
  });

  test('refuses a size of zero or below with a RangeError', () => {
    expect(() => chunk([1, 2], 0)).toThrow(new RangeError('size must be positive'));
    expect(() => chunk([1, 2], -1)).toThrow(new RangeError('size must be positive'));
    expect(() => chunk([], 0)).toThrow(RangeError);
  });

  test('refuses a missing or NaN size with a RangeError', () => {
    expect(() => chunk([1, 2])).toThrow(RangeError);
    expect(() => chunk([1, 2], NaN)).toThrow(RangeError);
  });

  test('leaves the input unchanged and returns new chunk arrays', () => {
    const a = [1, 2, 3];
    const r = chunk(a, 2);
    expect(r).toEqual([[1, 2], [3]]);
    r[0].push(99);
    expect(a).toEqual([1, 2, 3]);
  });

  test.each([
    [[1, 2, 3, 4, 5, 6], 1.5],
    [[1, 2, 3, 4, 5], 2.5],
    [[1, 2, 3, 4], 0.5],
  ])('a fractional size never yields chunks of differing lengths (%j, %d)', (input, size) => {
    let result;
    try {
      result = chunk(input, size);
    } catch (err) {
      expect(err).toBeInstanceOf(RangeError);
      return;
    }
    expectWellFormedChunks(result, input);
  });
});
