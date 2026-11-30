'use strict';

const { sign } = require('../src/sign');

describe('sign', () => {
  it('returns 1 for positive numbers, fractions, the smallest and largest values and Infinity', () => {
    expect(sign(5)).toBe(1);
    expect(sign(0.0001)).toBe(1);
    expect(sign(Number.MIN_VALUE)).toBe(1);
    expect(sign(Number.MAX_VALUE)).toBe(1);
    expect(sign(Infinity)).toBe(1);
  });

  it('returns -1 for negative numbers, fractions, the smallest negative value and -Infinity', () => {
    expect(sign(-5)).toBe(-1);
    expect(sign(-0.0001)).toBe(-1);
    expect(sign(-Number.MIN_VALUE)).toBe(-1);
    expect(sign(-Infinity)).toBe(-1);
  });

  it('returns 0 for 0 and -0', () => {
    expect(sign(0) === 0).toBe(true);
    expect(sign(-0) === 0).toBe(true);
  });

  it('throws a TypeError for NaN', () => {
    expect(() => sign(NaN)).toThrow(TypeError);
  });

  describe('throws a TypeError for a value that is not a number', () => {
    it.each([
      ['a numeric string', '5'],
      ['an empty string', ''],
      ['a boolean', true],
      ['null', null],
      ['undefined', undefined],
      ['a BigInt', 5n],
      ['an object', {}],
      ['an array', [1]],
      ['a Number wrapper object', new Number(5)],
    ])('%s', (_label, value) => {
      expect(() => sign(value)).toThrow(TypeError);
    });

    it('no argument', () => {
      expect(() => sign()).toThrow(TypeError);
    });
  });
});
