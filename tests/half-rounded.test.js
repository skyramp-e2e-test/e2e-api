'use strict';

const { halfRounded } = require('../src/half');

describe('halfRounded', () => {
  it('gives exactly half of an even integer, including 0 and a negative even number', () => {
    expect(halfRounded(8)).toBe(4);
    expect(halfRounded(0)).toBe(0);
    expect(halfRounded(-8)).toBe(-4);
  });

  it('rounds a .5 half of an odd positive integer up to the next integer', () => {
    expect(halfRounded(3)).toBe(2);
    expect(halfRounded(5)).toBe(3);
  });

  it('rounds the half of a non-integer to the nearest integer', () => {
    expect(halfRounded(4.6)).toBe(2);
    expect(halfRounded(5.4)).toBe(3);
    expect(halfRounded(2.2)).toBe(1);
  });
});
