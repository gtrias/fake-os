"use strict";
/* The lettering of the screens: our own strokes on a grid of 4 × 6, squared like the letters of the frames. */
const TYPE = (() => {
  const G = {
    A: "06 01 10 30 41 46|03 43", B: "00 06 36 45 44 33 03|33 42 41 30 00", C: "40 10 01 05 16 46", D: "00 06 36 45 41 30 00", E: "40 00 06 46|03 33", F: "40 00 06|03 33", G: "40 10 01 05 16 46 43 23", H: "00 06|40 46|03 43", I: "00 06", J: "40 45 36 16 05", K: "00 06|40 03 46", L: "00 06 46", M: "06 00 23 40 46", N: "06 00 46 40", O: "10 01 05 16 36 45 41 30 10", P: "06 00 30 41 42 33 03", Q: "10 01 05 16 36 45 41 30 10|34 46", R: "06 00 30 41 42 33 03|23 46", S: "40 10 01 02 13 33 44 45 36 06", T: "00 40|20 26", U: "00 05 16 36 45 40", V: "00 04 26 44 40", W: "00 05 16 25 23|25 36 45 40", X: "00 46|40 06", Y: "00 02 23 42 40|23 26", Z: "00 40 06 46",
    0: "10 01 05 16 36 45 41 30 10", 1: "01 10 16", 2: "00 30 41 42 33 13 04 06 46", 3: "00 30 41 42 33 13|33 44 45 36 06", 4: "10 04 44|32 36", 5: "40 00 03 33 44 45 36 06", 6: "40 10 01 05 16 36 45 44 33 03", 7: "00 40 16", 8: "13 02 01 10 30 41 42 33 13 04 05 16 36 45 44 33", 9: "06 36 45 41 30 10 01 02 13 43",
    "-": "03 23", "/": "40 06", ":": "02 02|05 05", ".": "06 06", ",": "06 07", "°": "10 01 12 21 10", "+": "03 43|21 25", "=": "02 42|04 44", "_": "06 46", "%": "00 01|40 06|45 46", "'": "00 01", "?": "00 30 41 42 23 24|26 26", "!": "00 04|06 06", "<": "30 03 36", ">": "00 33 06", "v": "02 42 26 02",
  };
  const shape = {}; for (const [k, v] of Object.entries(G)) { const l = v.split("|").map((s) => s.split(" ").map((p) => [+p[0], +p[1]])); shape[k] = { l, w: Math.max(...l.flat().map((p) => p[0])) }; }
  const GAP = 1.7, step = (c) => (shape[c] ? shape[c].w : 2) + GAP, width = (s, h) => { let w = -GAP; for (const c of s) w += step(c); return Math.max(0, w) * h / 6; };
  /* s at x, y (top), letters h high; align 0 left, .5 middle, 1 right; wide stretches the letters */
  const write = (c, s, x, y, h, { align = 0, weight = .15, wide = 1, color } = {}) => {
    const u = h / 6; let X = x - width(s, h) * wide * align; if (color) c.strokeStyle = color; c.lineWidth = h * weight; c.lineCap = c.lineJoin = "round"; c.beginPath();
    for (const ch of s) { const g = shape[ch]; if (g) for (const l of g.l) l.forEach(([a, b], i) => { if (i) c.lineTo(X + a * u * wide + (l.length === 2 && l[0][0] === a && l[0][1] === b ? .01 : 0), y + b * u); else c.moveTo(X + a * u * wide, y + b * u); }); X += step(ch) * u * wide; }
    c.stroke();
  };
  return { write, width, has: (s) => [...s].every((c) => c === " " || shape[c]) };
})();
if (typeof module !== "undefined") module.exports = TYPE;
