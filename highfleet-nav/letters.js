// The lettering of DUNEGLASS. One set of strokes on a 6 x 8 grid: square corners for the glass, round corners for the plates.
"use strict";
(function (root) {
  const SHAPES = {
    A: "08020020606268|0565", B: "0050540454|04646808|0008", C: "626000086866", D: "005061675808|0008", E: "6000|0008|0868|0454", F: "6000|0008|0454",
    G: "61600008686444", H: "0008|6068|0464", I: "0008", J: "60680806", K: "0008|600468", L: "0008|0868", M: "0800346068", N: "08006860",
    O: "306068080030", P: "0800|00606404", Q: "306068080030|4569", R: "0800|00606404|3468", S: "6260000464680806", T: "0060|3038", U: "00086860",
    V: "003860", W: "0018325860", X: "0068|6008", Y: "003460|3438", Z: "00600868",
    0: "306068080030", 1: "022028", 2: "020060630868", 3: "006064|24646808", 4: "400666|4348", 5: "6000|000363680807", 6: "600008686404", 7: "006028", 8: "306064040030|346468080434", 9: "640400606808",
    ".": "0808", ",": "1809", ":": "0202|0707", "-": "0444", "+": "0545|2327", "/": "6008", "%": "0020220200|4666684846|6008", "'": "0002", "!": "0005|0808", "?": "0160|60633435|3838",
    "(": "20020628", ")": "00222608", "=": "0343|0646", ">": "024406", "<": "420446", "°": "0020220200", '"': "0002|2022", "*": "0246|4206",
  };
  const strokes = {};
  for (const [ch, s] of Object.entries(SHAPES)) {
    const lines = s.split("|").map((l) => l.match(/../g).map((p) => [+p[0], +p[1]]));
    strokes[ch] = { lines, wide: Math.max(...lines.flat().map((p) => p[0])) };
  }
  // The A of the plates has a point; the one of the glass is square.
  const POINTED = { lines: [[[0, 8], [3, 0], [6, 8]], [[1.1, 5.4], [4.9, 5.4]]], wide: 6 };

  const known = (ch) => ch === " " || ch in strokes;
  // Size of one letter: h is the height of a capital, wide the width of an O against that height.
  const metrics = (o) => { const lw = o.h * (o.bold ?? .17); return { lw, ux: (o.h * (o.wide ?? .62) - lw) / 6, uy: (o.h - lw) / 8, gap: o.h * (o.gap ?? .16) }; };
  function measure(s, o) {
    const { lw, ux, gap } = metrics(o); let w = 0;
    for (const ch of s) w += (ch === " " ? 6 * ux * .55 + lw * .4 : (o.mono ? 6 : strokes[ch]?.wide ?? 6) * ux + lw) + gap;
    return Math.max(0, w - gap);
  }
  // Draws one line of text. x is the left, middle or right end by o.align; y is the top of the capitals.
  function text(c, s, x, y, o) {
    s = String(s); const { lw, ux, uy, gap } = metrics(o), r = o.round ?? 0;
    if (o.align) x -= measure(s, o) * (o.align === "right" ? 1 : .5);
    c.lineWidth = lw; c.lineCap = r ? "butt" : "square"; c.lineJoin = r ? "round" : "miter"; if (o.color) c.strokeStyle = o.color;
    c.beginPath();
    for (const ch of s) {
      if (ch === " ") { x += 6 * ux * .55 + lw * .4 + gap; continue; }
      const g = ch === "A" && r ? POINTED : strokes[ch] ?? strokes["-"], shift = o.mono ? (6 - g.wide) * ux / 2 : 0;
      const X = (p) => x + lw / 2 + shift + p[0] * ux, Y = (p) => y + lw / 2 + p[1] * uy;
      for (const l of g.lines) {
        if (l.length === 2 && l[0][0] === l[1][0] && l[0][1] === l[1][1]) { c.moveTo(X(l[0]) - (r ? lw / 2 : .01), Y(l[0])); c.lineTo(X(l[0]) + (r ? lw / 2 : .01), Y(l[0])); continue; }
        // Butt ends stop at the skeleton, so the free ends grow by half a stroke.
        const end = (a, b) => { const dx = X(a) - X(b), dy = Y(a) - Y(b), d = Math.hypot(dx, dy) || 1, e = r && !(dx && dy) ? lw / 2 : 0; return [X(a) + dx / d * e, Y(a) + dy / d * e]; };
        c.moveTo(...end(l[0], l[1]));
        for (let i = 1; i < l.length - 1; i++) {
          const [a, b, d] = [l[i - 1], l[i], l[i + 1]], square = (a[0] === b[0] && b[1] === d[1]) || (a[1] === b[1] && b[0] === d[0]);
          if (r && square) c.arcTo(X(b), Y(b), X(d), Y(d), Math.min(r * o.h, Math.abs(X(d) - X(b) + Y(d) - Y(b)) * .5, Math.abs(X(a) - X(b) + Y(a) - Y(b)) * .5)); else c.lineTo(X(b), Y(b));
        }
        c.lineTo(...end(l.at(-1), l.at(-2)));
      }
      x += (o.mono ? 6 : g.wide) * ux + lw + gap;
    }
    c.stroke();
    return x - gap;
  }
  // Breaks a text into lines of at most `most` letters.
  function wrap(s, most) {
    const out = [""];
    for (const w of s.split(" ")) if (out.at(-1) && out.at(-1).length + 1 + w.length > most) out.push(w); else out[out.length - 1] += (out.at(-1) ? " " : "") + w;
    return out;
  }
  const api = { text, measure, wrap, known };
  if (typeof module === "object") module.exports = api; else root.Letters = api;
})(globalThis);
