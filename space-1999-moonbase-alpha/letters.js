"use strict";
/* NORTHSLOPE: the wide heavy capitals of the wall, drawn for this tribute.
   Weights and widths are measured on the corrected frame, in cap heights: a stem is .34, a bar .28,
   H and O are 1.34 wide, the space between two letters is .2.
   A letter is a list of closed outlines (poly) or of centre lines (line) that a wide pen follows. */
const NORTHSLOPE = globalThis.NORTHSLOPE = {};

NORTHSLOPE.letters = (() => {
  const STEM = .34, BAR = .28, GAP = .2, SPACE = .62;
  const t = BAR / 2, m = .5, b = 1 - BAR / 2; // the heights of the three bars
  const line = (w, ...lines) => ({ w, lines }), poly = (w, ...polys) => ({ w, polys });
  // The bowl of a letter: right edge at R, corners rounded (the third number).
  const L = STEM / 2, r = .2;
  const box = (R, top = t, low = b, round = r) => [[L, (top + low) / 2], [L, top, round], [R, top, round], [R, low, round], [L, low, round], [L, (top + low) / 2]];

  const GLYPHS = {
    A: poly(1.42, [[0, 1], [.46, 0], [.96, 0], [1.42, 1], [1.05, 1], [.96, .81], [.46, .81], [.37, 1]], [[.56, .6], [.86, .6], [.71, .27]]),
    B: line(1.28, [[L, m], [L, t], [1.05, t, .16], [1.05, m, .16], [L, m]], [[1, m], [1.11, m, .16], [1.11, b, .18], [L, b], [L, m]]),
    C: line(1.26, [[1.09, .36], [1.09, t, r], [L, t, r], [L, b, r], [1.09, b, r], [1.09, .64]]),
    D: line(1.34, [[L, m], [L, t], [1.17, t, r], [1.17, b, r], [L, b], [L, m]]),
    E: line(1.14, [[1.14, t], [L, t], [L, b], [1.14, b]], [[L, m], [1.08, m]]),
    F: line(1.1, [[1.1, t], [L, t], [L, 1]], [[L, .54], [1.02, .54]]),
    G: line(1.32, [[1.15, .33], [1.15, t, r], [L, t, r], [L, b, r], [1.15, b, r], [1.15, .56], [.68, .56]]),
    H: line(1.34, [[L, 0], [L, 1]], [[1.17, 0], [1.17, 1]], [[L, m], [1.17, m]]),
    I: line(.6, [[.3, 0], [.3, 1]]), // it stands with more room at its sides
    J: line(1.14, [[.97, 0], [.97, b, r], [L, b, r], [L, .6]]),
    K: poly(1.38, [[0, 0], [.34, 0], [.34, .36], [.86, 0], [1.33, 0], [.72, .46], [1.38, 1], [.9, 1], [.47, .64], [.34, .73], [.34, 1], [0, 1]]),
    L: line(1.08, [[L, 0], [L, b], [1.08, b]]),
    M: poly(1.69, [[0, 0], [.46, 0], [.845, .66], [1.23, 0], [1.69, 0], [1.69, 1], [1.35, 1], [1.35, .36], [1, 1], [.69, 1], [.34, .36], [.34, 1], [0, 1]]),
    N: poly(1.34, [[0, 0], [.4, 0], [1, .66], [1, 0], [1.34, 0], [1.34, 1], [.94, 1], [.34, .34], [.34, 1], [0, 1]]),
    O: line(1.34, box(1.17)),
    P: line(1.24, [[L, 1], [L, t], [1.07, t, r], [1.07, .62, r], [L, .62]]),
    Q: line(1.36, box(1.17), [[.72, .56], [1.34, 1.02]]),
    R: line(1.28, [[L, 1], [L, t], [1.09, t, .18], [1.09, .58, .18], [L, .58]], [[.8, .58], [1.09, .6, .14], [1.09, 1]]),
    S: line(1.24, [[1.07, .34], [1.07, t, r], [L, t, r], [L, m, r], [1.07, m, r], [1.07, b, r], [L, b, r], [L, .66]]),
    T: line(1.22, [[0, t], [1.22, t]], [[.61, t], [.61, 1]]),
    U: line(1.3, [[L, 0], [L, b, r], [1.13, b, r], [1.13, 0]]),
    V: poly(1.4, [[0, 0], [.38, 0], [.7, .7], [1.02, 0], [1.4, 0], [.92, 1], [.48, 1]]),
    W: poly(2.02, [[0, 0], [.37, 0], [.6, .64], [.83, 0], [1.19, 0], [1.42, .64], [1.65, 0], [2.02, 0], [1.63, 1], [1.23, 1], [1.01, .42], [.79, 1], [.39, 1]]),
    X: poly(1.38, [[0, 0], [.44, 0], [.69, .3], [.94, 0], [1.38, 0], [.92, .49], [1.38, 1], [.94, 1], [.69, .7], [.44, 1], [0, 1], [.46, .49]]),
    Y: poly(1.4, [[0, 0], [.43, 0], [.7, .36], [.97, 0], [1.4, 0], [.87, .64], [.87, 1], [.53, 1], [.53, .64]]),
    Z: poly(1.2, [[.03, 0], [1.18, 0], [1.18, .3], [.52, .72], [1.2, .72], [1.2, 1], [0, 1], [0, .7], [.67, .28], [.03, .28]]),
    0: line(1.28, box(1.11)),
    1: poly(.66, [[.32, 0], [.66, 0], [.66, 1], [.32, 1], [.32, .36], [0, .44], [0, .2]]),
    2: line(1.22, [[L, .36], [L, t, r], [1.05, t, r], [1.05, m, r], [L, m, r], [L, b], [1.22, b]]),
    3: line(1.22, [[L, .32], [L, t, r], [1.05, t, r], [1.05, m, .1], [.42, m]], [[1, m], [1.05, m, .1], [1.05, b, r], [L, b, r], [L, .68]]),
    4: poly(1.32, [[.6, 0], [1.1, 0], [1.1, .6], [1.32, .6], [1.32, .84], [1.1, .84], [1.1, 1], [.77, 1], [.77, .84], [0, .84], [0, .58]], [[.77, .26], [.77, .6], [.36, .6]]),
    5: line(1.22, [[1.14, t], [L, t], [L, .46], [1.05, .46, r], [1.05, b, r], [L, b, r], [L, .7]]),
    6: line(1.24, [[1.07, .3], [1.07, t, r], [L, t, r], [L, b, r], [1.07, b, r], [1.07, .48, r], [L, .48]]),
    7: poly(1.16, [[0, 0], [1.16, 0], [1.16, .3], [.62, 1], [.22, 1], [.74, .28], [0, .28]]),
    8: line(1.26, box(1.05, t, m, .16), box(1.09, m, b, .18)),
    9: line(1.24, [[L, .7], [L, b, r], [1.07, b, r], [1.07, t, r], [L, t, r], [L, .52, r], [1.07, .52]]),
    ".": poly(.34, [[0, .7], [.34, .7], [.34, 1], [0, 1]]),
    ",": poly(.34, [[0, .7], [.34, .7], [.34, 1], [.16, 1.24], [0, 1.24], [.1, 1], [0, 1]]),
    ":": poly(.34, [[0, .14], [.34, .14], [.34, .42], [0, .42]], [[0, .7], [.34, .7], [.34, .98], [0, .98]]),
    "-": poly(.62, [[0, .38], [.62, .38], [.62, .64], [0, .64]]),
    "'": poly(.28, [[0, 0], [.28, 0], [.2, .36], [.06, .36]]),
    "?": line(1.16, [[L, .34], [L, t, r], [.99, t, r], [.99, .48, .16], [.58, .48], [.58, .7]], [[.58, .8], [.58, 1.02]]),
  };

  const paths = new Map();
  // Centre lines are drawn with a pen of BAR, in a space that is squeezed so that stems come out at STEM.
  const wide = STEM / BAR;
  function pathOf(ch) {
    if (paths.has(ch)) return paths.get(ch);
    const g = GLYPHS[ch], p = new Path2D();
    if (g.polys) for (const poly of g.polys) { poly.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); }
    else for (const pts of g.lines) pts.forEach(([x, y, round], i) => {
      if (!i) return p.moveTo(x / wide, y);
      if (!round || i === pts.length - 1) return p.lineTo(x / wide, y);
      const [nx, ny] = pts[i + 1];
      p.arcTo(x / wide, y, nx / wide, ny, round);
    });
    paths.set(ch, p);
    return p;
  }

  const width = (text) => [...text].reduce((sum, ch) => sum + (ch === " " ? SPACE : GLYPHS[ch].w + GAP), 0) - (text && !text.endsWith(" ") ? GAP : 0);

  /* Draws `text` with its top left corner at x, y. `cap` is the height of a capital in px; `squeeze` narrows it. */
  function draw(g, text, x, y, cap, color, squeeze = 1) {
    g.save();
    g.translate(x, y); g.scale(cap * squeeze, cap);
    g.fillStyle = g.strokeStyle = color; g.lineWidth = BAR; g.lineCap = "butt"; g.lineJoin = "miter";
    for (const ch of text) {
      if (ch !== " ") {
        const glyph = GLYPHS[ch], p = pathOf(ch);
        if (glyph.polys) g.fill(p, "evenodd");
        else { g.save(); g.scale(wide, 1); g.stroke(p); g.restore(); }
      }
      g.translate(ch === " " ? SPACE : GLYPHS[ch].w + GAP, 0);
    }
    g.restore();
  }
  const centre = (g, text, x, y, cap, color, squeeze = 1) => draw(g, text, x - width(text) * cap * squeeze / 2, y, cap, color, squeeze);
  return { draw, centre, width, has: (ch) => ch === " " || ch in GLYPHS };
})();
