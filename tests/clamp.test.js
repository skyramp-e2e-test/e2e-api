const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('a number above max is limited to max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(10.0001, 0, 10)).toBe(10);
    expect(clamp(1e308, -5, 5)).toBe(5);
  });

  test('a number below min is limited to min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-0.0001, 0, 10)).toBe(0);
    expect(clamp(-100, -10, -1)).toBe(-10);
  });

  test('a number inside the range is returned unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(2.5, -1.5, 3.5)).toBe(2.5);
  });

  test('values exactly at a bound and a range where min equals max are allowed', () => {
    expect(() => clamp(0, 0, 10)).not.toThrow();
    expect(() => clamp(10, 0, 10)).not.toThrow();
    expect(() => clamp(7, 5, 5)).not.toThrow();
    expect(() => clamp(3, 5, 5)).not.toThrow();
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(7, 5, 5)).toBe(5);
    expect(clamp(3, 5, 5)).toBe(5);
  });

  test.each([
    ['string n', ['5', 0, 10]],
    ['string min', [5, '0', 10]],
    ['string max', [5, 0, '10']],
    ['NaN n', [NaN, 0, 10]],
    ['NaN max', [5, 0, NaN]],
    ['Infinity n', [Infinity, 0, 10]],
    ['-Infinity min', [5, -Infinity, 10]],
    ['Infinity max', [5, 0, Infinity]],
    ['missing max', [5, 0]],
    ['undefined min', [5, undefined, 10]],
    ['null n', [null, 0, 10]],
    ['null max', [5, 0, null]],
    ['BigInt n', [5n, 0, 10]],
    ['BigInt min', [5, 0n, 10]],
    ['Number object max', [5, 0, new Number(10)]],
    ['Number object n', [new Number(5), 0, 10]],
  ])('refuses a non-finite-number argument with a TypeError (%s)', (_label, args) => {
    expect(() => clamp(...args)).toThrow(TypeError);
  });

  test('does not coerce a numeric string into a number', () => {
    let result;
    expect(() => {
      result = clamp('5', 0, 10);
    }).toThrow(TypeError);
    expect(result).toBeUndefined();
  });

  test('refuses a range whose min is greater than max with a RangeError', () => {
    expect(() => clamp(5, 10, 0)).toThrow(RangeError);
    expect(() => clamp(5, 0.0001, 0)).toThrow(RangeError);
  });
});
