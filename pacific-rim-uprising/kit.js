"use strict";
/* Drawing tools: an own thin lettering, lines that glow, colours. */
const KIT = (() => {
  /* Each glyph on a grid of 4 × 6, y down; two figures are a point, a space starts a new stroke. Corners are rounded when drawn. */
  const G = {
    A: "062046 1434", B: "0006 00404303 03434606", C: "414000064645", D: "0600 003041453606", E: "4000 0006 0646 0333", F: "4000 0006 0333", G: "41400006464323", H: "0006 4046 0343",
    I: "2026", J: "40460604", K: "0006 40130346 1346", L: "0006 0646", M: "0600244046", N: "06004640", O: "0040460600", P: "0600 00404303", Q: "0040460600 2446", R: "0600 00404303 2346",
    S: "41400003434606 0605", T: "0040 2026", U: "00064640", V: "002640", W: "0016223640", X: "0046 4006", Y: "002340 2326", Z: "00400646",
    0: "0040460600", 1: "012026", 2: "01004043030646", 3: "0100404606 0605 1343", 4: "200444 3236", 5: "4000 0003 03434606 0605", 6: "4000064643 4303", 7: "004016", 8: "0040460600 0343", 9: "430300 0040 404606",
    "-": "1333", "_": "0646", ".": "2626", ",": "2617", ":": "2222 2525", "/": "0640", "+": "2224 1333", "%": "0640 00100100 36463536", "°": "1030321210", "·": "2323", "(": "30101636", ")": "103016", "[": "3010 1016 1636", "]": "1030 3036 3616", "'": "2021", "!": "2024 2626", "?": "010040432324 2626", ">": "113315", "<": "311335", "=": "1232 1434",
  };
  const strokes = {}, narrow = new Set("I1.,:!'·");
  for (const c in G) strokes[c] = G[c].split(" ").filter(Boolean).map((s) => s.match(/../g).map((p) => [+p[0], +p[1]]));
  const advance = (c, gap) => c === " " ? 3.4 : (narrow.has(c) ? 2 : 4) + gap;
  const width = (text, size, gap = 1.7) => { let w = 0; for (const c of String(text).toUpperCase()) w += advance(c, gap); return (w - gap) * size / 6; };
  /* size: height of a capital. align: 0 left, .5 middle, 1 right. y is the middle of the line. */
  const trace = (g, text, x, y, size, align = 0, gap = 1.7) => {
    const k = size / 6, t = String(text).toUpperCase(); let at = x - width(t, size, gap) * align; const top = y - size / 2, r = .95 * k;
    for (const c of t) {
      const off = narrow.has(c) ? -1 : 0;
      for (const s of strokes[c] ?? []) { const P = s.map(([a, b]) => [at + (a + off) * k, top + b * k]); g.moveTo(P[0][0], P[0][1]); if (P.length === 2 && P[0][0] === P[1][0] && P[0][1] === P[1][1]) { g.lineTo(P[1][0] + .01, P[1][1]); continue; } for (let i = 1; i < P.length - 1; i++) { const u = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]], v = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]]; /* only square corners are round */ if (Math.abs(u[0] * v[0] + u[1] * v[1]) < 1e-6) g.arcTo(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], r); else g.lineTo(P[i][0], P[i][1]); } g.lineTo(P.at(-1)[0], P.at(-1)[1]); }
      at += advance(c, gap) * k;
    }
  };
  const text = (g, words, x, y, size, colour, align = 0, weight = .13, gap) => { g.save(); g.lineCap = g.lineJoin = "round"; g.lineWidth = Math.max(.8, size * weight); g.strokeStyle = colour; g.beginPath(); trace(g, words, x, y, size, align, gap); g.stroke(); g.restore(); };
  const poly = (g, points, closed) => { points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (closed) g.closePath(); };
  const line = (g, points, colour, w = 1, closed) => { g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); poly(g, points, closed); g.stroke(); };
  /* A bright line: a wide weak one, a middle one, a pale core */
  const glow = (g, draw, core, halo, w = 2, spread = 6) => { g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; for (const [k, a] of [[spread, .1], [spread * .5, .2], [spread * .22, .45]]) { g.globalAlpha = a; g.strokeStyle = halo; g.lineWidth = w + k; g.beginPath(); draw(g); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = halo; g.lineWidth = w; g.beginPath(); draw(g); g.stroke(); g.strokeStyle = core; g.lineWidth = w * .5; g.stroke(); g.restore(); };
  const dots = (g, x, y, nx, ny, d, colour, skip) => { g.fillStyle = colour; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (!skip?.(i, j)) g.fillRect(x + i * d - .7, y + j * d - .7, 1.4, 1.4); };
  const cross = (g, x, y, r, colour, w = 1) => { line(g, [[x - r, y], [x + r, y]], colour, w); line(g, [[x, y - r], [x, y + r]], colour, w); };
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t))})`; };
  const ten = (r, x = 0, y = 0) => Array.from({ length: 10 }, (_, i) => [x + r * Math.cos(i * Math.PI / 5), y + r * Math.sin(i * Math.PI / 5)]);
  const layer = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  return { text, width, trace, poly, line, glow, dots, cross, mix, ten, layer, strokes };
})();
if (typeof module !== "undefined") module.exports = KIT;
