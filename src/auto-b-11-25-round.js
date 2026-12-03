'use strict';

/** Rounds `value` to `step` (e.g. 0.25), half away from zero. */
function roundTo(value, step) {
  if (!(step > 0)) throw new RangeError('step must be positive');
  const n = Math.abs(value) / step;
  return Math.sign(value) * Math.round(n) * step;
}

module.exports = { roundTo };
