'use strict';

const { halve } = require('../src/halve');

describe('halve', () => {
  it('halves an even number exactly', () => {
    expect(halve(10)).toBe(5);
  });

  it('rounds a positive odd number down to a whole number', () => {
    expect(halve(7)).toBe(3);
  });

  it('rounds a negative odd number down toward negative infinity, not toward zero', () => {
    expect(halve(-3)).toBe(-2);
  });
});
