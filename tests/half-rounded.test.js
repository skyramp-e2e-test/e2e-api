'use strict';

const { halfRounded } = require('../src/half');

describe('halfRounded', () => {
  it('gives exactly n/2 for an even integer', () => {
    expect(halfRounded(8)).toBe(4);
    expect(halfRounded(10)).toBe(5);
  });

  it('rounds the .5 tie up for an odd positive integer', () => {
    expect(halfRounded(3)).toBe(2);
    expect(halfRounded(7)).toBe(4);
    expect(halfRounded(1)).toBe(1);
  });

  it('rounds a non-integer to the nearest integer rather than truncating', () => {
    const low = halfRounded(2.6);
    const high = halfRounded(3.4);
    expect(low).toBe(1);
    expect(high).toBe(2);
    expect(Number.isInteger(low)).toBe(true);
    expect(Number.isInteger(high)).toBe(true);
  });

  it('gives zero for zero', () => {
    expect(halfRounded(0)).toBe(0);
  });

  it('gives the exact negative half for a negative even integer', () => {
    expect(halfRounded(-4)).toBe(-2);
  });
});
