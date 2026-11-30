const { sign } = require('../src/sign');

test('a positive number, including the smallest positive value and Infinity, gives 1', () => {
  expect(sign(5)).toBe(1);
  expect(sign(0.0001)).toBe(1);
  expect(sign(Number.MIN_VALUE)).toBe(1);
  expect(sign(Infinity)).toBe(1);
});

test('a negative number, including the negative value closest to zero and -Infinity, gives -1', () => {
  expect(sign(-5)).toBe(-1);
  expect(sign(-Number.MIN_VALUE)).toBe(-1);
  expect(sign(-Infinity)).toBe(-1);
});

test('zero and negative zero both give 0', () => {
  expect(sign(0)).toBe(0);
  expect(sign(-0)).toBe(0);
});

test.each([
  ['the numeric string "5"', '5'],
  ['an empty string', ''],
  ['null', null],
  ['undefined', undefined],
  ['true', true],
  ['the bigint 5n', 5n],
  ['an object', {}],
  ['an array', []],
])('%s throws a TypeError', (_label, value) => {
  expect(() => sign(value)).toThrow(TypeError);
});

test('NaN throws a TypeError rather than returning 0', () => {
  expect(() => sign(NaN)).toThrow(TypeError);
  expect(() => sign(0 / 0)).toThrow(TypeError);
});
