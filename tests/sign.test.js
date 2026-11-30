const { sign } = require('../src/sign');

test('positive numbers, including fractions and Infinity, give 1', () => {
  expect(sign(5)).toBe(1);
  expect(sign(0.5)).toBe(1);
  expect(sign(Number.MIN_VALUE)).toBe(1);
  expect(sign(Infinity)).toBe(1);
});

test('negative numbers, including fractions and -Infinity, give -1', () => {
  expect(sign(-5)).toBe(-1);
  expect(sign(-0.5)).toBe(-1);
  expect(sign(-Number.MIN_VALUE)).toBe(-1);
  expect(sign(-Infinity)).toBe(-1);
});

test('zero and negative zero give 0', () => {
  expect(sign(0) === 0).toBe(true);
  expect(sign(-0) === 0).toBe(true);
});

test.each([
  ['the numeric string "5"', '5'],
  ['the numeric string "-3"', '-3'],
  ['the empty string', ''],
  ['null', null],
  ['undefined', undefined],
  ['true', true],
  ['an object', {}],
  ['an array', [1]],
  ['a BigInt', 5n],
])('%s throws a TypeError instead of being coerced', (_label, value) => {
  expect(() => sign(value)).toThrow(TypeError);
});

test('no argument throws a TypeError', () => {
  expect(() => sign()).toThrow(TypeError);
});

test('NaN throws a TypeError', () => {
  expect(() => sign(NaN)).toThrow(TypeError);
  expect(() => sign(0 / 0)).toThrow(TypeError);
});
