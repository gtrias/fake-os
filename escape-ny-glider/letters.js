"use strict";
/* Lettering, drawn for the tribute.
   SEGMENTS: slanted figures of fourteen segments, for the flight.
   STROKES:  square capitals of one thick line, for the maps. */
(function (root) {
  /* a cell is 28 wide and 48 high; the slant is 10 degrees, as measured on the frame */
  const W = 28, H = 48, SLANT = Math.tan((10.5 * Math.PI) / 180);
  const SHAPES = {
    a: [[1.5, 0], [28, 0], [22.5, 6.6], [6.5, 6.6]],
    d: [[6, 41.4], [22, 41.4], [26.5, 48], [0, 48]],
    f: [[0.6, 3.2], [3, 1.6], [6.4, 7.6], [6.4, 19.6], [3.2, 23], [0, 20.4]],
    e: [[3.2, 25], [6.4, 28.4], [6.4, 40], [2.4, 46.6], [0, 44.6], [0, 27.6]],
    b: [[27.4, 3.2], [28, 20.4], [24.8, 23], [21.6, 19.6], [21.6, 8.4], [26, 1.6]],
    c: [[24.8, 25], [28, 27.6], [28, 44.6], [26, 46.6], [21.6, 40], [21.6, 28.4]],
    g: [[4.4, 24], [7.6, 20.8], [11, 20.8], [13.4, 24], [11, 27.2], [7.6, 27.2]],
    n: [[14.6, 24], [17, 20.8], [20.4, 20.8], [23.6, 24], [20.4, 27.2], [17, 27.2]],
    h: [[7.2, 7.8], [10, 9.6], [13, 17.4], [13, 21], [10.8, 20], [7.2, 12]],
    j: [[20.8, 7.8], [20.8, 12], [17.2, 20], [15, 21], [15, 17.4], [18, 9.6]],
    k: [[13, 27], [13, 30.6], [10, 38.4], [7.2, 40.2], [7.2, 36], [10.8, 28]],
    m: [[15, 27], [17.2, 28], [20.8, 36], [20.8, 40.2], [18, 38.4], [15, 30.6]],
    i: [[10.8, 7.4], [17.2, 7.4], [16.2, 17], [14, 21.6], [11.8, 17]],
    l: [[14, 26.4], [16.2, 31], [17.2, 40.6], [10.8, 40.6], [11.8, 31]],
  };
  const LIT = {
    A: "abcefgn", B: "abcdiln", C: "adef", D: "abcdil", E: "adefgn", F: "aefgn", G: "acdefn", H: "bcefgn", I: "adil",
    J: "bcde", K: "efgjm", L: "def", M: "bcefhj", N: "bcefhm", O: "abcdef", P: "abefgn", Q: "abcdefm", R: "abefgnm",
    S: "acdfgn", T: "ail", U: "bcdef", V: "efjk", W: "bcefkm", X: "hjkm", Y: "hjl", Z: "adjk",
    0: "abcdef", 1: "bc", 2: "abdegn", 3: "abcdn", 4: "bcfgn", 5: "acdfgn", 6: "acdefgn", 7: "abc", 8: "abcdefgn", 9: "abcdfgn", "-": "gn",
  };
  const narrow = { ".": 11, ":": 13, " ": 18, 1: 40 };
  const advance = (c) => narrow[c] ?? 40;
  const segmentWidth = (text) => [...text].reduce((n, c) => n + advance(c), 0) - 12;

  /* Draw text with its top left corner at x, y; size is the height of a capital. */
  function drawSegments(g, text, x, y, size) {
    const k = size / H;
    g.save(); g.transform(k, 0, -SLANT * k, k, x + SLANT * size, y);
    let at = 0;
    for (const c of text) {
      g.beginPath();
      for (const s of LIT[c] ?? "") SHAPES[s].forEach(([px, py], i) => (i ? g.lineTo(at + px, py) : g.moveTo(at + px, py)));
      if (c === "." || c === ":") g.arc(at + 3, 45, 3.1, 0, 7);
      if (c === ":") { g.moveTo(at + 6.1, 17); g.arc(at + 3, 17, 3.1, 0, 7); }
      g.fill();
      at += advance(c);
    }
    g.restore();
  }

  /* capitals 26 wide and 36 high, corners cut on one side only */
  const STROKES = {
    A: "M0 36V8L8 0H22V36M0 22H22", B: "M0 0H16L20 4V14L16 17H0V36H22V21L18 17M0 0V20", C: "M22 0H0V36H22", D: "M0 0H14L22 8V36H0Z",
    E: "M22 0H0V36H22M0 18H18", F: "M22 0H0V36M0 18H18", G: "M22 0H0V36H22V18H12", H: "M0 0V36M22 0V36M0 18H22", I: "M0 0V36",
    J: "M22 0V36H0V26", K: "M0 0V36M22 0L6 18L22 36M0 18H6", L: "M0 0V36H20", M: "M0 36V0H26V36M13 0V26", N: "M0 36V0H14L22 8V36",
    O: "M0 0H22V28L14 36H0Z", P: "M0 36V0H22V20H0", Q: "M0 0H22V36H0ZM14 24L26 40", R: "M0 36V0H22V18H0M10 18L22 36", S: "M22 0H0V18H22V36H0",
    T: "M0 0H24M12 0V36", U: "M0 0V36H22V0", V: "M0 0V22L11 36L22 22V0", W: "M0 0V36H26V0M13 10V36", X: "M0 0L22 36M22 0L0 36", Y: "M0 0V16H22V0M11 16V36", Z: "M0 0H22L0 36H22",
  };
  const wide = { I: 0, L: 20, M: 26, W: 26, T: 24 };
  /* One path for a line of text, and its width. */
  function strokePath(text) {
    let at = 0, d = "";
    for (const c of text) {
      if (c === " ") { at += 20; continue; }
      d += STROKES[c].replace(/([MLHVZ])([^MLHVZ]*)/g, (_, op, rest) => {
        const n = rest.trim().split(/\s+/).filter(Boolean).map(Number);
        if (op === "V" || op === "Z") return op + n.join(" ");
        return op + (n[0] + at) + (n.length > 1 ? " " + n[1] : "");
      });
      at += (wide[c] ?? 22) + 10.5;
    }
    return { d, width: at - 10.5 };
  }

  root.LETTERS = { drawSegments, segmentWidth, strokePath, LIT, SHAPES, STROKES };
})(typeof window === "undefined" ? module.exports : window);
