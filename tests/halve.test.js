'use strict';

const { halve } = require('../src/halve');

describe('halve', () => {
  test('halves an even positive number exactly', () => {
    expect(halve(10)).toBe(5);
  });

  test('rounds an odd positive number down to a whole number', () => {
    expect(halve(7)).toBe(3);
    expect(halve(1)).toBe(0);
  });

  test('rounds a negative odd number down toward negative infinity, not toward zero', () => {
    expect(halve(-3)).toBe(-2);
  });
});
