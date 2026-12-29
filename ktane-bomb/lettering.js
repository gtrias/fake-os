/* SIXBAY — lettering. Condensed capitals drawn as strokes with round ends: one path per letter, 10 units high.
   The plates of the case, the set-up case and the pencil notes all use it. No font file, no DOM. */
"use strict";

const LETTERS = (() => {
  const O = "M0 2.5Q0 0 2.5 0T5 2.5V7.5Q5 10 2.5 10T0 7.5Z", P = "M0 10V0H2.6Q5 0 5 2.8T2.6 5.6H0";
  const G = {
    A: [5, "M0 10L2.5 0L5 10M.9 6.8H4.1"], B: [5, "M2.8 4.8H0M2.6 0H0V10H2.8Q5 10 5 7.4T2.8 4.8Q4.7 4.8 4.7 2.4T2.6 0"],
    C: [5, "M5 2.6Q5 0 2.5 0T0 2.5V7.5Q0 10 2.5 10T5 7.4"], D: [5, "M0 0V10H2.2Q5 10 5 7V3Q5 0 2.2 0Z"],
    E: [4.3, "M4.3 0H0V10H4.3M0 4.8H3.7"], F: [4.2, "M4.2 0H0V10M0 4.9H3.7"],
    G: [5, "M5 2.6Q5 0 2.5 0T0 2.5V7.5Q0 10 2.5 10T5 7.5V5.4H2.9"], H: [5, "M0 0V10M5 0V10M0 4.9H5"], I: [0, "M0 0V10"],
    J: [4, "M4 0V7.6Q4 10 2 10T0 7.8"], K: [4.9, "M0 0V10M4.7 0L0 6.2M1.7 4.1L4.9 10"], L: [4, "M0 0V10H4"],
    M: [6.2, "M0 10V0L3.1 6L6.2 0V10"], N: [5, "M0 10V0L5 10V0"], O: [5, O], P: [5, P], Q: [5, O + "M3 7.4L5.2 10.6"], R: [5, P + "M2.6 5.6L5 10"],
    S: [4.9, "M4.8 2.3Q4.8 0 2.4 0T0 2.3Q0 4.2 2.4 4.8T4.9 7.6Q4.9 10 2.4 10T0 7.7"], T: [4.8, "M0 0H4.8M2.4 0V10"], U: [5, "M0 0V7.5Q0 10 2.5 10T5 7.5V0"],
    V: [5, "M0 0L2.5 10L5 0"], W: [7, "M0 0L1.7 10L3.5 2.5L5.3 10L7 0"], X: [5, "M0 0L5 10M5 0L0 10"], Y: [5, "M0 0L2.5 5.2L5 0M2.5 5.2V10"], Z: [4.8, "M0 0H4.8L0 10H4.8"],
    0: [5, O], 1: [2, "M0 1.8L2 0V10"], 2: [4.9, "M0 2.4Q0 0 2.4 0T4.8 2.5Q4.8 4 3.6 5.6L0 10H4.9"],
    3: [5, "M0 1.8Q.6 0 2.4 0Q4.7 0 4.7 2.4T2.4 4.8H1.6M2.4 4.8Q5 4.8 5 7.4T2.4 10Q.6 10 0 8.2"], 4: [5, "M3.6 10V0L0 7H5"],
    5: [5, "M4.6 0H.6L.3 4.4Q1.2 3.7 2.5 3.7Q5 3.7 5 6.8T2.4 10Q.6 10 0 8.3"], 6: [5, "M4.6 1.6Q4 0 2.5 0Q0 0 0 3V7.2Q0 10 2.5 10T5 7.2T2.5 4.5T0 7.2"],
    7: [4.9, "M0 0H4.9L1.7 10"], 8: [5, "M2.5 4.7Q.3 4.7 .3 2.4T2.5 0T4.7 2.4T2.5 4.7Q0 4.7 0 7.4T2.5 10T5 7.4T2.5 4.7"], 9: [5, "M.4 8.4Q1 10 2.5 10Q5 10 5 7V2.8Q5 0 2.5 0T0 2.8T2.5 5.5T5 2.8"],
    ".": [0, "M0 10V10.01"], ",": [.6, "M.6 9.8L0 11.8"], ":": [0, "M0 3V3.01M0 8V8.01"], "-": [2.6, "M0 5.4H2.6"], "–": [4, "M0 5.4H4"], "'": [0, "M0 0V2"], "’": [0, "M0 0V2"],
    "!": [0, "M0 0V6.6M0 10V10.01"], "?": [4.4, "M0 2.2Q0 0 2.2 0T4.4 2.4Q4.4 4 2.8 5T2.2 7M2.2 10V10.01"], "/": [3.6, "M3.6 0L0 10"], "+": [4, "M0 5.4H4M2 3.4V7.4"],
    "<": [4, "M4 1L0 5L4 9"], ">": [4, "M0 1L4 5L0 9"],
  };
  const GAP = 2, SPACE = 2.6;
  /* The letters of a text with their places, in units of a tenth of the height. */
  function set(text, gap = GAP) {
    const out = []; let x = 0;
    for (const ch of String(text).toUpperCase()) {
      if (ch === " ") { x += SPACE; continue; }
      const g = G[ch]; if (!g) throw new Error(`no letter for ${ch}`);
      out.push([x, g[1]]); x += g[0] + gap;
    }
    return { width: Math.max(0, x - gap), out };
  }
  const made = {};
  /* On a canvas: x is the left, the middle or the right of the text, y its top; size is the height of a capital. */
  function draw(c, text, x, y, size, { color = "#222", weight = 1.35, align = 0, gap } = {}) {
    const { width, out } = set(text, gap), k = size / 10;
    c.save(); c.translate(x - width * k * align, y); c.scale(k, k); c.lineWidth = weight; c.lineCap = c.lineJoin = "round"; c.strokeStyle = color;
    for (const [dx, d] of out) { c.save(); c.translate(dx, 0); c.stroke(made[d] ||= new Path2D(d)); c.restore(); }
    c.restore(); return width * k;
  }
  /* As SVG, one em high. `hand` leans and shakes the letters a little, always in the same way. */
  function svg(text, { weight = 1.35, hand = false, gap } = {}) {
    const { width, out } = set(text, gap), m = weight / 2 + .3, r = (i, k) => (((i * 37 + k * 53 + 11) % 17) / 17 - .5);
    const body = out.map(([x, d], i) => `<path transform="translate(${(x + (hand ? r(i, 1) * .5 : 0)).toFixed(2)} ${(hand ? r(i, 2) * 1.1 : 0).toFixed(2)})${hand ? ` rotate(${(r(i, 3) * 9 + 5).toFixed(1)} 2.5 5)` : ""}" d="${d}"/>`).join("");
    const w = width + 2 * m, h = 10 + 2 * m;
    return `<svg class="letters" viewBox="${-m} ${-m} ${w.toFixed(2)} ${h.toFixed(2)}" style="aspect-ratio:${(w / h).toFixed(4)}" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }
  return { draw, svg, set };
})();
if (typeof module !== "undefined") module.exports = LETTERS;
