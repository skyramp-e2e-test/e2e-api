'use strict';

const { clamp } = require('../src/clamp');

describe('clamp', () => {
  it('limits a number above max to max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(10.0001, 0, 10)).toBe(10);
  });

  it('limits a number below min to min, including in a negative range', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-0.0001, 0, 10)).toBe(0);
    expect(clamp(-20, -10, -5)).toBe(-10);
  });

  it('returns a number inside the range unchanged, without rounding', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(2.5, 0, 10)).toBe(2.5);
  });

  it('treats both bounds as inclusive', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });

  it('accepts a range where min equals max and always yields that value', () => {
    expect(clamp(7, 5, 5)).toBe(5);
    expect(clamp(3, 5, 5)).toBe(5);
  });

  test.each([
    ['numeric-looking string as n', ['5', 0, 10]],
    ['null as n', [null, 0, 10]],
    ['undefined as n', [undefined, 0, 10]],
    ['NaN as n', [NaN, 0, 10]],
    ['Infinity as n', [Infinity, 0, 10]],
    ['BigInt as n', [5n, 0, 10]],
    ['Number object as n', [new Number(5), 0, 10]],
    ['NaN as min', [5, NaN, 10]],
    ['string as min', [5, '0', 10]],
    ['null as min', [5, null, 10]],
    ['-Infinity as min', [5, -Infinity, 10]],
    ['-Infinity as max', [5, 0, -Infinity]],
    ['Infinity as max', [5, 0, Infinity]],
    ['string as max', [5, 0, '10']],
    ['BigInt as max', [5, 0, 10n]],
    ['missing max', [5, 0]],
  ])('refuses a non-finite or non-number argument with a TypeError (%s)', (_label, args) => {
    expect(() => clamp(...args)).toThrow(TypeError);
  });

  it('refuses a range whose min is greater than max with a RangeError', () => {
    expect(() => clamp(5, 10, 0)).toThrow(RangeError);
    expect(() => clamp(5, 1, 0.999)).toThrow(RangeError);
  });
});
