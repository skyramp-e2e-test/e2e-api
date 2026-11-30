const { clamp } = require('../src/clamp');

test('a number above max is limited to max', () => {
  expect(clamp(12, 0, 10)).toBe(10);
  expect(clamp(10.0001, 0, 10)).toBe(10);
});

test('a number below min is limited to min', () => {
  expect(clamp(-3, 0, 10)).toBe(0);
  expect(clamp(-0.0001, 0, 10)).toBe(0);
});

test('a number inside the range or exactly at a bound is returned unchanged', () => {
  expect(clamp(4, 0, 10)).toBe(4);
  expect(clamp(0, 0, 10)).toBe(0);
  expect(clamp(10, 0, 10)).toBe(10);
  expect(clamp(2.5, -5.5, 3)).toBe(2.5);
});

test('min equal to max is a valid range and pins the result', () => {
  expect(clamp(7, 5, 5)).toBe(5);
  expect(clamp(3, 5, 5)).toBe(5);
});

test.each([
  ['NaN as n', [NaN, 0, 10]],
  ['a numeric string as n', ['5', 0, 10]],
  ['a BigInt as n', [5n, 0, 10]],
  ['null as min', [1, null, 10]],
  ['-Infinity as min', [1, -Infinity, 10]],
  ['Infinity as max', [1, 0, Infinity]],
  ['a missing max', [1, 0]],
])('refuses %s with a TypeError', (_label, args) => {
  expect(() => clamp(...args)).toThrow(TypeError);
});

test('refuses min greater than max with a RangeError', () => {
  expect(() => clamp(5, 10, 0)).toThrow(RangeError);
  expect(() => clamp(5, 0.0001, 0)).toThrow(RangeError);
});
