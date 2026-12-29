"use strict";
/* The twelve signs of the machine and its emblem, drawn for this tribute. They count from 0 to 11 and stand for everything:
   a course on the compass, a height, a speed, a way. There is a rule to find: four roots, one for each quarter of the ring,
   and none, one or two short strokes on them. Each sign is a list of strokes on a field of 12 × 16. */
const SIGNS = (() => {
  const roots = [[[1, 15], [6, 2], [11, 15]], [[2, 1], [2, 9], [10, 15]], [[1, 1], [10, 1], [10, 9], [5, 15]], [[10, 1], [2, 5], [10, 10], [2, 15]]];
  const strokes = [[[[6, 9], [6, 15]], [[3, 1], [9, 1]]], [[[2, 5], [8, 1]], [[6, 9], [11, 5]]], [[[1, 5], [6, 5]], [[1, 9], [6, 9]]], [[[2, 1], [2, 5]], [[10, 10], [10, 15]]]];
  const list = Array.from({ length: 12 }, (_, n) => [roots[n / 3 | 0], ...strokes[n / 3 | 0].slice(0, n % 3)]);
  const path = (n) => list[n].map((s) => "M" + s.map((q) => q.join(" ")).join("L")).join("");
  const words = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
  /* A sign for the page */
  const svg = (n) => `<svg class="sign" viewBox="-1 -1 14 18" role="img" aria-label="${"sign " + n}"><path d="${path(n)}"/></svg>`;
  const draw = (c, n, x, y, h, weight = 1.9) => { c.save(); c.translate(x, y); c.scale(h / 16, h / 16); c.translate(-6, -8); c.lineWidth = weight; c.lineJoin = "miter"; c.lineCap = "butt"; c.stroke(new Path2D(path(n))); c.restore(); };
  /* A swift from above: two long wings like a sickle, a short forked tail. One half, then its mirror; the middle is 0, up is −. */
  const half = "M0 -34C6 -33 9 -26 10 -17C34 -22 66 -10 92 24C62 4 36 1 13 7C11 16 9 22 8 27L15 46L0 35Z";
  const emblem = (c, x, y, w) => { for (const s of [1, -1]) { c.save(); c.translate(x, y); c.scale(s * w / 184, w / 184); c.fill(new Path2D(half)); c.restore(); } };
  return { list, path, words, svg, draw, emblem };
})();
if (typeof module !== "undefined") module.exports = SIGNS;
