'use strict';

const { clamp } = require('../src/auto-d-14-20-clamp');

test('clamp keeps a value inside the range', () => {
  expect(clamp(5, 0, 10)).toBe(5);
  expect(clamp(-1, 0, 10)).toBe(0);
  expect(clamp(11, 0, 10)).toBe(10);
});

test('clamp returns a value strictly inside the range unchanged', () => {
  expect(clamp(5, 0, 10)).toBe(5);
  expect(clamp(0.5, 0, 1)).toBe(0.5);
  expect(clamp(-3, -5, -1)).toBe(-3);
});

test('clamp raises a value below lo to lo', () => {
  expect(clamp(-1, 0, 10)).toBe(0);
  expect(clamp(-0.0001, 0, 10)).toBe(0);
  expect(clamp(-Infinity, 0, 10)).toBe(0);
});

test('clamp lowers a value above hi to hi', () => {
  expect(clamp(11, 0, 10)).toBe(10);
  expect(clamp(10.0001, 0, 10)).toBe(10);
  expect(clamp(Infinity, 0, 10)).toBe(10);
});

test('clamp treats the range as inclusive, including when lo equals hi', () => {
  expect(clamp(0, 0, 10)).toBe(0);
  expect(clamp(10, 0, 10)).toBe(10);
  expect(clamp(7, 7, 7)).toBe(7);
  expect(clamp(3, 7, 7)).toBe(7);
  expect(clamp(9, 7, 7)).toBe(7);
});
