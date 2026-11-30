'use strict';

/**
 * Limits a number to a range, e.g. clamp(12, 0, 10) → 10, clamp(-3, 0, 10) → 0, clamp(4, 0, 10) → 4.
 * @param {number} n the number to limit
 * @param {number} min the lowest value allowed
 * @param {number} max the highest value allowed
 * @returns {number}
 */
function clamp(n, min, max) {
  for (const v of [n, min, max]) {
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError('clamp: every argument must be a finite number');
  }
  if (min > max) throw new RangeError('clamp: min must not be greater than max');
  return Math.min(Math.max(n, min), max);
}

module.exports = { clamp };
