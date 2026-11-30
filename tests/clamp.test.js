const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('limits a number above max to max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(10.5, 0, 10)).toBe(10);
  });

  test('raises a number below min to min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-0.5, 0, 10)).toBe(0);
  });

  test('returns a number inside the range unchanged, including non-integers and negative ranges', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(2.5, 0, 10)).toBe(2.5);
    expect(clamp(-7, -10, -5)).toBe(-7);
  });

  test('returns a number exactly at min or max as it is', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });

  test('allows a range whose min equals max and gives that value for every n', () => {
    expect(() => clamp(5, 5, 5)).not.toThrow();
    expect(clamp(5, 5, 5)).toBe(5);
    expect(clamp(9, 5, 5)).toBe(5);
    expect(clamp(1, 5, 5)).toBe(5);
  });

  test('refuses a range whose min is greater than max with a RangeError', () => {
    expect(() => clamp(5, 10, 0)).toThrow(RangeError);
    expect(() => clamp(5, 5.5, 5)).toThrow(RangeError);
  });

  test.each([
    [['5', 0, 10]],
    [[5, '0', 10]],
    [[5, 0, '10']],
    [[null, 0, 10]],
    [[undefined, 0, 10]],
    [[5, 0]],
    [[true, 0, 10]],
  ])('refuses a non-number argument with a TypeError: arguments %p', (args) => {
    expect(() => clamp(...args)).toThrow(TypeError);
  });

  test.each([
    [[NaN, 0, 10]],
    [[5, NaN, 10]],
    [[5, 0, NaN]],
    [[Infinity, 0, 10]],
    [[-Infinity, 0, 10]],
    [[5, -Infinity, 10]],
    [[5, 0, Infinity]],
  ])('refuses NaN or an infinite argument with a TypeError: arguments %p', (args) => {
    expect(() => clamp(...args)).toThrow(TypeError);
  });
});
