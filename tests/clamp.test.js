'use strict';

const { clamp } = require('../src/clamp');

describe('clamp', () => {
  it('limits a number above max to max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(10.0001, 0, 10)).toBe(10);
  });

  it('raises a number below min to min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-0.5, 0, 10)).toEqual(0);
  });

  it('returns a number inside the range unchanged, including in an all-negative range', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(-5, -10, -1)).toBe(-5);
    expect(clamp(2.5, 0, 10)).toBe(2.5);
  });

  it('returns a number exactly at min or max as is', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });

  describe('refuses an argument that is not a finite number with a TypeError', () => {
    it.each([
      ['a string n', ['5', 0, 10]],
      ['a string min', [5, '0', 10]],
      ['a string max', [5, 0, '10']],
      ['NaN n', [NaN, 0, 10]],
      ['Infinity n', [Infinity, 0, 10]],
      ['-Infinity min', [5, -Infinity, 10]],
      ['undefined max', [5, 0, undefined]],
      ['a missing max', [5, 0]],
      ['null n', [null, 0, 10]],
    ])('%s', (_label, args) => {
      expect(() => clamp(...args)).toThrow(TypeError);
    });
  });

  it('refuses a range whose min is greater than max with a RangeError', () => {
    expect(() => clamp(5, 10, 0)).toThrow(RangeError);
    expect(() => clamp(5, 1, 0.999)).toThrow(RangeError);
  });

  it('accepts min equal to max as a one-value range', () => {
    expect(clamp(7, 5, 5)).toBe(5);
    expect(clamp(3, 5, 5)).toBe(5);
  });
});
