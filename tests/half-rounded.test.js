'use strict';

const { halfRounded } = require('../src/half');

describe('halfRounded', () => {
  it('returns the exact half of an even number', () => {
    expect(halfRounded(8)).toBe(4);
    expect(halfRounded(10)).toBe(5);
    expect(halfRounded(0)).toBe(0);
  });

  it('rounds the .5 half of an odd positive number up to an integer', () => {
    expect(halfRounded(1)).toBe(1);
    expect(halfRounded(3)).toBe(2);
    expect(halfRounded(5)).toBe(3);
    expect(halfRounded(9)).toBe(5);
    expect(Number.isInteger(halfRounded(9))).toBe(true);
  });

  it('rounds a fractional half to the nearest integer, up or down', () => {
    expect(halfRounded(7.2)).toBe(4);
    expect(halfRounded(6.8)).toBe(3);
    expect(halfRounded(2.9999)).toBe(1);
  });

  it('rounds the half of a negative number to the nearest integer, ties toward +infinity', () => {
    expect(halfRounded(-8)).toBe(-4);
    expect(halfRounded(-7.2)).toBe(-4);
    expect(halfRounded(-3)).toBe(-1);
  });
});
