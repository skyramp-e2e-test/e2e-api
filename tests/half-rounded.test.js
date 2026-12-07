'use strict';

const halfModule = require('../src/half');

const { halfRounded } = halfModule;

describe('halfRounded', () => {
  it('returns exactly n/2 for even n', () => {
    expect(halfRounded(8)).toBe(4);
    expect(halfRounded(10)).toBe(5);
    expect(halfRounded(0)).toBe(0);
  });

  it('rounds the .5 half of an odd positive n up to the next integer', () => {
    const ofThree = halfRounded(3);
    const ofFive = halfRounded(5);
    expect(ofThree).toBe(2);
    expect(ofFive).toBe(3);
    expect(Number.isInteger(ofThree)).toBe(true);
    expect(Number.isInteger(ofFive)).toBe(true);
  });

  it('rounds the half of a non-integer n to the nearest integer', () => {
    expect(halfRounded(2.6)).toBe(1);
    expect(halfRounded(3.4)).toBe(2);
  });

  it('returns n/2 for a negative even n', () => {
    expect(halfRounded(-8)).toBe(-4);
  });
});

describe('src/half exports', () => {
  it('exports both half and halfRounded as functions', () => {
    expect(typeof halfModule.half).toBe('function');
    expect(typeof halfModule.halfRounded).toBe('function');
  });
});
