"use strict";
/* The letters of the machine: strokes on a small grid, drawn for this tribute. One skeleton gives the
   narrow console letter, the wide heavy one, the outlined one and the letters in balloons.
   A glyph is [grid width, drawn width, strokes]; a stroke is a list of points "xy", y in steps of Y. */
(function (root) {
  const Y = [0, .8, 1.7, 3, 3.9, 5.2, 6, 7, 7.9];
  const G = {
    A: [4, 4, "06 01 10 30 41 46/03 43"], B: [4, 4, "00 30 41 42 33 03/33 44 45 36 06 00"], C: [4, 4, "40 00 06 46"], D: [4, 4, "06 00/00 30 41 45 36 06"],
    E: [4, 3.6, "40 00 06 46/03 33"], F: [4, 3.6, "40 00 06/03 33"], G: [4, 4, "40 00 06 46 43 33"], H: [4, 4, "00 06/40 46/03 43"], I: [0, 0, "00 06"],
    J: [4, 3.4, "40 46 06 05"], K: [4, 4, "00 06/40 13 46/03 13"], L: [4, 3.4, "00 06 46"], M: [4, 5, "06 00 23 40 46"], N: [4, 4, "06 00 46 40"], O: [4, 4, "00 40 46 06 00"],
    P: [4, 4, "06 00 40 43 03"], Q: [4, 4, "00 40 46 06 00/24 47"], R: [4, 4, "06 00 40 43 03/23 46"], S: [4, 4, "41 30 10 01 02 13 33 44 45 36 16 05"], T: [4, 4, "00 40/20 26"],
    U: [4, 4, "00 06 46 40"], V: [4, 4.4, "00 26 40"], W: [6, 6, "00 16 32 56 60"], X: [4, 4, "00 46/40 06"], Y: [4, 4.2, "00 23 40/23 26"], Z: [4, 4, "00 40 06 46"],
    0: [4, 3.8, "00 40 46 06 00"], 1: [2, 1.6, "01 20 26"], 2: [4, 3.8, "00 40 43 03 06 46"], 3: [4, 3.8, "00 40 46 06/13 43"], 4: [4, 3.8, "00 03 43/40 46"],
    5: [4, 3.8, "40 00 03 43 46 06"], 6: [4, 3.8, "40 00 06 46 43 03"], 7: [4, 3.8, "00 40 26"], 8: [4, 3.8, "00 40 46 06 00/03 43"], 9: [4, 3.8, "43 03 00 40 46 06"],
    a: [3, 3, "02 32 36 06 04 34"], b: [3, 3, "00 06 36 32 02"], c: [3, 2.8, "32 02 06 36"], d: [3, 3, "30 36 06 02 32"], e: [3, 3, "04 34 32 02 06 36"], f: [2, 2, "20 10 16/02 22"],
    g: [3, 3, "36 06 02 32 38 08"], h: [3, 3, "00 06/02 32 36"], i: [0, 0, "02 06/00"], j: [1, 1.2, "12 18 08/10"], k: [3, 3, "00 06/32 04 36"], l: [0, 0, "00 06"],
    m: [4, 4.8, "06 02 42 46/22 26"], n: [3, 3, "06 02 32 36"], o: [3, 3, "02 32 36 06 02"], p: [3, 3, "08 02 32 36 06"], q: [3, 3, "38 32 02 06 36"], r: [2, 2, "06 02 22"],
    s: [3, 2.8, "32 02 04 34 36 06"], t: [2, 2, "10 16 26/02 22"], u: [3, 3, "02 06 36 32"], v: [4, 3.2, "02 26 42"], w: [4, 4.8, "02 16 24 36 42"], x: [3, 3, "02 36/32 06"],
    y: [3, 3, "02 06 36/32 38 08"], z: [3, 2.8, "02 32 06 36"],
    ".": [0, 0, "06"], ",": [1, .8, "16 07"], ":": [0, 0, "03 03/06"], ";": [1, .8, "13/16 07"], "!": [0, 0, "00 04/06"], "?": [4, 3.4, "00 40 43 23 24/26"], "'": [0, 0, "00 01"], '"': [2, 1.4, "00 01/20 21"],
    "-": [3, 2.6, "03 33"], _: [4, 4, "06 46"], "+": [4, 3.4, "03 43/21 25"], "=": [3, 3, "02 32/04 34"], "/": [3, 2.6, "30 06"], "\\": [3, 2.6, "00 36"], "|": [0, 0, "00 07"],
    "(": [2, 1.4, "20 02 04 26"], ")": [2, 1.4, "00 22 24 06"], "[": [2, 1.4, "20 00 06 26"], "]": [2, 1.4, "00 20 26 06"], ">": [2, 2, "01 23 05"], "<": [2, 2, "21 03 25"],
    "*": [4, 3, "02 44/42 04/21 25"], "#": [4, 4, "10 16/30 36/02 42/04 44"], "%": [4, 4, "40 06/00 01/45 46"], "&": [4, 4, "46 01 10 21 05 16 36 44"], "~": [4, 3.4, "03 12 34 43"], "@": [4, 4, "34 32 12 14 44 40 00 06 46"], "°": [2, 1.6, "00 20 22 02 00"],
  };
  for (const k in G) G[k][2] = G[k][2].split("/").map((l) => l.split(" ").map((p) => [+p[0], Y[+p[1]]]));
  const of = (c) => G[c] ?? (c === " " ? null : G["?"]);
  /* sx, sy: px of one grid step; line: width of the stroke; gap: space between letters; space: a blank */
  const CONSOLE = { sx: 2.42, sy: 3.4, line: 3.6, gap: 3, space: 9.6 };
  const step = (c, s) => { const g = of(c); return g ? g[1] * s.sx + s.line + s.gap : s.space + s.gap; };
  function measure(text, s = CONSOLE) { let w = 0; for (const c of text) w += step(c, s); return w - (text ? s.gap : 0); }
  /* One letter as a path in px, corners rounded by r */
  function trace(ctx, g, x, y, s) {
    const kx = g[0] ? g[1] / g[0] * s.sx : 0, r = s.r ?? s.sx * .8;
    for (const line of g[2]) {
      const at = ([a, b]) => [x + s.line / 2 + a * kx, y - (6 - b) * s.sy - s.line / 2];
      if (line.length === 1) { const [a, b] = at(line[0]); ctx.moveTo(a, b); ctx.lineTo(a + .01, b); continue; }
      let pts = line.map(at); const [p, q] = [pts[0], pts[pts.length - 1]];
      if (p[0] === q[0] && p[1] === q[1]) { const m = [(p[0] + pts[1][0]) / 2, (p[1] + pts[1][1]) / 2]; pts = [m, ...pts.slice(1), m]; } // closed: begin in the middle of a side
      ctx.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) { // sharp corners stay sharp, square ones are rounded
        const [[ax, ay], [bx, by], [cx, cy]] = [pts[i - 1], pts[i], pts[i + 1]], dot = (ax - bx) * (cx - bx) + (ay - by) * (cy - by);
        if (dot > .1 * Math.hypot(ax - bx, ay - by) * Math.hypot(cx - bx, cy - by)) ctx.lineTo(bx, by); else ctx.arcTo(bx, by, cx, cy, Math.min(r, .48 * Math.hypot(ax - bx, ay - by), .48 * Math.hypot(cx - bx, cy - by)));
      }
      ctx.lineTo(...pts[pts.length - 1]);
    }
  }
  /* y is the line on which the letters stand. Returns the x after the text. */
  function draw(ctx, text, x, y, s = CONSOLE) {
    ctx.lineWidth = s.line; ctx.lineJoin = s.join ?? "round"; ctx.lineCap = s.cap ?? "square"; ctx.beginPath();
    for (const c of text) { const g = of(c); if (g) trace(ctx, g, x, y, s); x += step(c, s); }
    ctx.stroke();
    return x - s.gap;
  }
  /* Lines that fit in w px. Words longer than a line are cut. */
  function wrap(text, w, s = CONSOLE) {
    const out = [];
    for (const para of String(text).split("\n")) {
      let line = "";
      const lead = /^ */.exec(para)[0];
      for (let word of para.slice(lead.length).split(" ")) {
        const next = line ? line + " " + word : lead + word;
        if (measure(next, s) <= w) { line = next; continue; }
        if (line) out.push(line);
        while (measure(word, s) > w) { let n = word.length; while (measure(word.slice(0, n), s) > w) n--; out.push(word.slice(0, n)); word = word.slice(n); }
        line = word;
      }
      out.push(line);
    }
    return out;
  }
  const api = { GLYPHS: G, CONSOLE, measure, draw, trace, of, wrap, step };
  if (typeof module !== "undefined") module.exports = api; else root.NEST_FONT = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
