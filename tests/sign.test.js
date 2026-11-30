'use strict';

const { sign } = require('../src/sign');

describe('sign', () => {
  it('gives 1 for positive numbers, including fractions, the smallest positive value and Infinity', () => {
    expect(sign(5)).toBe(1);
    expect(sign(0.0001)).toBe(1);
    expect(sign(Number.MIN_VALUE)).toBe(1);
    expect(sign(Infinity)).toBe(1);
  });

  it('gives -1 for negative numbers, including fractions, the smallest negative value and -Infinity', () => {
    expect(sign(-5)).toBe(-1);
    expect(sign(-0.0001)).toBe(-1);
    expect(sign(-Number.MIN_VALUE)).toBe(-1);
    expect(sign(-Infinity)).toBe(-1);
  });

  it('gives 0 for 0 and for -0', () => {
    expect(sign(0)).toBe(0);
    // Either signed zero is accepted for -0: strict equality treats them alike.
    expect(sign(-0) === 0).toBe(true);
  });

  it('refuses NaN with a TypeError', () => {
    expect(() => sign(NaN)).toThrow(TypeError);
  });

  test.each([
    ['the numeric string "5"', '5'],
    ['the empty string', ''],
    ['null', null],
    ['undefined', undefined],
    ['true', true],
    ['an object', {}],
    ['an array', []],
    ['the BigInt 5n', 5n],
    ['the boxed number new Number(5)', new Number(5)],
  ])(
    'refuses %s with a TypeError',
    (_label, v) => {
      expect(() => sign(v)).toThrow(TypeError);
    },
  );

  it('refuses a call with no argument with a TypeError', () => {
    expect(() => sign()).toThrow(TypeError);
  });
});
