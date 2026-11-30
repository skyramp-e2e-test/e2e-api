const { sign } = require('../src/sign');

describe('sign', () => {
  test.each([5, 0.0001, Number.MAX_VALUE, Infinity])('positive number %p gives 1', (n) => {
    expect(sign(n)).toBe(1);
  });

  test.each([-5, -Number.MIN_VALUE, -Infinity])('negative number %p gives -1', (n) => {
    expect(sign(n)).toBe(-1);
  });

  test.each([0, -0])('zero %p gives 0 (never -0)', (n) => {
    const result = sign(n);
    expect(result).toBe(0);
    expect(Object.is(result, 0)).toBe(true);
  });

  test('NaN throws a TypeError', () => {
    expect(() => sign(NaN)).toThrow(TypeError);
  });

  test.each([
    ['string "5"', '5'],
    ['string "-3"', '-3'],
    ['null', null],
    ['undefined', undefined],
    ['boolean true', true],
    ['bigint 5n', 5n],
    ['boxed Number(5)', new Number(5)],
    ['array [1]', [1]],
    ['plain object', {}],
  ])('non-number %s throws a TypeError', (_label, v) => {
    expect(() => sign(v)).toThrow(TypeError);
  });

  test('no argument throws a TypeError', () => {
    expect(() => sign()).toThrow(TypeError);
  });
});
