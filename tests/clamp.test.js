const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('limits a number above max to max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(1e9, -5, 5)).toBe(5);
  });

  test('limits a number below min to min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-1e9, -5, 5)).toBe(-5);
  });

  test('returns a number inside the range unchanged, including negative ranges and fractions', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(-5, -10, -1)).toBe(-5);
    expect(clamp(0.15, 0.1, 0.2)).toBe(0.15);
  });

  test('treats the range as inclusive and limits values just past either bound', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(10.5, 0, 10)).toBe(10);
    expect(clamp(-0.001, 0, 10)).toBe(0);
  });

  test('returns the single value of a range where min equals max', () => {
    expect(clamp(5, 7, 7)).toBe(7);
    expect(clamp(9, 7, 7)).toBe(7);
    expect(clamp(7, 7, 7)).toBe(7);
  });

  test.each([
    ['a numeric string as n', ['5', 0, 10]],
    ['NaN as min', [1, NaN, 10]],
    ['Infinity as max', [1, 0, Infinity]],
    ['-Infinity as n', [-Infinity, 0, 10]],
    ['a missing max', [1, 0]],
    ['null as n', [null, 0, 10]],
    ['a BigInt as n', [1n, 0, 10]],
  ])('refuses %s with a TypeError', (_label, args) => {
    expect(() => clamp(...args)).toThrow(TypeError);
  });

  test('refuses a range whose min is greater than max with a RangeError', () => {
    expect(() => clamp(5, 10, 0)).toThrow(RangeError);
    expect(() => clamp(5, 1.0000001, 1)).toThrow(RangeError);
  });
});
