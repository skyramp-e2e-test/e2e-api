const { sign } = require('../src/sign');

describe('sign', () => {
  test.each([5, 0.5, Number.MIN_VALUE, Infinity])('positive number %p gives 1', (v) => {
    expect(sign(v)).toBe(1);
  });

  test.each([-5, -0.5, -Number.MIN_VALUE, -Infinity])('negative number %p gives -1', (v) => {
    expect(sign(v)).toBe(-1);
  });

  test('zero gives 0', () => {
    expect(() => sign(0)).not.toThrow();
    expect(sign(0)).toBe(0);
  });

  test('negative zero gives 0', () => {
    expect(() => sign(-0)).not.toThrow();
    expect(sign(-0) === 0).toBe(true);
  });

  test('NaN is refused with a TypeError', () => {
    expect(() => sign(NaN)).toThrow(TypeError);
    expect(() => sign(0 / 0)).toThrow(TypeError);
  });

  test.each([
    ['the numeric-looking string "5"', '5'],
    ['the empty string', ''],
    ['null', null],
    ['undefined', undefined],
    ['true', true],
    ['the BigInt 5n', 5n],
    ['the array [1]', [1]],
    ['an empty object', {}],
  ])('%s is refused with a TypeError', (_label, v) => {
    expect(() => sign(v)).toThrow(TypeError);
  });

  test('a call with no argument is refused with a TypeError', () => {
    expect(() => sign()).toThrow(TypeError);
  });
});
