'use strict';

/**
 * Limits a number to a range, bounds included: clamp(12, 0, 10) → 10, clamp(-3, 0, 10) → 0, clamp(4, 0, 10) → 4.
 * @param {number} n the number to limit
 * @param {number} min the lowest value allowed
 * @param {number} max the highest value allowed
 * @returns {number}
 */
function clamp(n, min, max) {
  if (n > max) return max;
  if (n < min) return min;
  return n;
}

module.exports = { clamp };
