'use strict';

const { clamp } = require('../src/auto-d-14-20-clamp');

test('clamp keeps a value inside the range', () => {
  expect(clamp(5, 0, 10)).toBe(5);
  expect(clamp(-1, 0, 10)).toBe(0);
  expect(clamp(11, 0, 10)).toBe(10);
});

test('clamp returns a value inside the range unchanged, including in a negative range', () => {
  expect(clamp(5, 0, 10)).toBe(5);
  expect(clamp(-5, -10, -1)).toBe(-5);
});

test('clamp treats the range as inclusive at both bounds', () => {
  expect(clamp(0, 0, 10)).toBe(0);
  expect(clamp(10, 0, 10)).toBe(10);
  expect(clamp(10.5, 0, 10)).toBe(10);
  expect(clamp(-0.5, 0, 10)).toBe(0);
});
