'use strict';

const { sign } = require('../src/sign');

describe('sign', () => {
  it.each([5, 0.0001, Number.MIN_VALUE, Infinity])('returns 1 for the positive number %p', (n) => {
    expect(sign(n)).toBe(1);
  });

  it.each([-5, -0.0001, -Infinity])('returns -1 for the negative number %p', (n) => {
    expect(sign(n)).toBe(-1);
  });

  it('returns 0 for 0', () => {
    expect(sign(0)).toBe(0);
  });

  it('returns 0 for -0', () => {
    expect(Math.abs(sign(-0))).toBe(0);
  });

  it.each([
    ['the string "5"', '5'],
    ['null', null],
    ['undefined', undefined],
    ['true', true],
    ['an object', {}],
    ['an empty array', []],
    ['a BigInt', 10n],
    ['a Number object', new Number(5)],
  ])('throws a TypeError for %s instead of coercing it', (_label, value) => {
    expect(() => sign(value)).toThrow(TypeError);
  });

  it('throws a TypeError when called with no argument', () => {
    expect(() => sign()).toThrow(TypeError);
  });

  it('throws a TypeError for NaN', () => {
    expect(() => sign(NaN)).toThrow(TypeError);
  });
});
