const { sign } = require('../src/sign');

test('positive numbers, including tiny positives and Infinity, give 1', () => {
    expect(sign(5)).toBe(1);
    expect(sign(0.0001)).toBe(1);
    expect(sign(Number.MIN_VALUE)).toBe(1);
    expect(sign(Infinity)).toBe(1);
});

test('negative numbers, including tiny negatives and -Infinity, give -1', () => {
    expect(sign(-5)).toBe(-1);
    expect(sign(-Number.MIN_VALUE)).toBe(-1);
    expect(sign(-Infinity)).toBe(-1);
});

test('zero and negative zero give 0', () => {
    expect(sign(0) === 0).toBe(true);
    expect(sign(-0) === 0).toBe(true);
});

test('NaN is refused with a TypeError', () => {
    expect(() => sign(NaN)).toThrow(TypeError);
});

describe('values that are not numbers are refused with a TypeError, not coerced', () => {
    test.each([
        ['numeric string', '5'],
        ['empty string', ''],
        ['null', null],
        ['undefined', undefined],
        ['BigInt', 5n],
        ['Number object', new Number(5)],
        ['plain object', {}],
        ['array', [1]],
        ['boolean', true],
    ])('%s', (_label, value) => {
        expect(() => sign(value)).toThrow(TypeError);
    });

    test('no argument', () => {
        expect(() => sign()).toThrow(TypeError);
    });
});
