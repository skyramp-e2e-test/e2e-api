const { sign } = require('../src/sign');

describe('sign', () => {
  test('a positive number, including the smallest positive value and Infinity, gives 1', () => {
    expect(sign(5)).toBe(1);
    expect(sign(Number.MIN_VALUE)).toBe(1);
    expect(sign(Infinity)).toBe(1);
  });

  test('a negative number, including the negative value closest to zero and -Infinity, gives -1', () => {
    expect(sign(-5)).toBe(-1);
    expect(sign(-Number.MIN_VALUE)).toBe(-1);
    expect(sign(-Infinity)).toBe(-1);
  });

  test('zero gives 0 for both 0 and -0', () => {
    expect(sign(0)).toBe(0);
    expect(sign(-0) === 0).toBe(true);
  });

  test('NaN is refused with a TypeError', () => {
    expect(() => sign(NaN)).toThrow(TypeError);
  });

  test.each([
    ['a numeric string', '5'],
    ['null', null],
    ['undefined', undefined],
    ['a boolean', true],
    ['a BigInt', 5n],
    ['a boxed Number', new Number(5)],
    ['an array', [1]],
  ])('%s is refused with a TypeError rather than coerced', (_label, value) => {
    expect(() => sign(value)).toThrow(TypeError);
  });

  test('a call with no argument is refused with a TypeError', () => {
    expect(() => sign()).toThrow(TypeError);
  });
});
