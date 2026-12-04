'use strict';

/** Pads `s` on the left with `ch` to `width` characters. */
function padStart(s, width, ch = ' ') {
  s = String(s);
  return s.length >= width ? s : ch.repeat(width - s.length) + s;
}

module.exports = { padStart };
