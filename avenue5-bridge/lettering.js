"use strict";
/* The lettering of both decks: capitals of straight strokes with cut corners, on a grid 4 wide and 6 high.
   One set of strokes, drawn two ways: as lines, or as square dots for the warning. Each pair of digits is x and y. */
const LETTERS = (() => {
  const G = {
    A: "06 02 10 30 42 46|03 43", B: "00 30 41 42 33 03|33 44 45 36 06 00", C: "41 30 10 01 05 16 36 45", D: "00 30 41 45 36 06 00", E: "40 00 06 46|03 33", F: "40 00 06|03 33", G: "41 30 10 01 05 16 36 45 43 23", H: "00 06|40 46|03 43", I: "10 30|20 26|16 36", J: "40 45 36 16 05", K: "00 06|40 13 03|13 46", L: "00 06 46", M: "06 00 23 40 46", N: "06 00 46 40", O: "10 30 41 45 36 16 05 01 10", P: "06 00 30 41 43 34 04", Q: "10 30 41 45 36 16 05 01 10|24 46", R: "06 00 30 41 42 33 03|23 46", S: "41 30 10 01 02 13 33 44 45 36 16 05", T: "00 40|20 26", U: "00 05 16 36 45 40", V: "00 03 26 43 40", W: "00 06 23 46 40", X: "00 46|40 06", Y: "00 23 40|23 26", Z: "00 40 06 46",
    0: "10 30 41 45 36 16 05 01 10|05 41", 1: "11 20 26", 2: "01 10 30 41 42 06 46", 3: "01 10 30 41 42 33 13|33 44 45 36 16 05", 4: "20 04 44|32 36", 5: "40 00 03 33 44 45 36 16 05", 6: "41 30 10 01 05 16 36 45 44 33 03", 7: "00 40 41 16", 8: "13 02 01 10 30 41 42 33 13 04 05 16 36 45 44 33", 9: "05 16 36 45 41 30 10 01 02 13 43",
    "-": "03 43", "+": "03 43|21 25", ".": "26 26", ",": "25 16", "/": "40 06", ":": "22 22|25 25", "'": "20 21", "!": "20 24|26 26", "?": "01 10 30 41 42 23 24|26 26", "(": "30 21 25 36", ")": "10 21 25 16", "°": "10 20 21 11 10", "×": "11 45|41 15", "·": "23 23", "=": "02 42|04 44", "*": "11 35|31 15|03 43", "#": "10 16|30 36|02 42|04 44", "%": "00 11|40 06|35 46", ">": "11 33 15", "<": "31 13 35", "{": "30 21 22 13 24 25 36", "}": "10 21 22 33 24 25 16",
    i: "22 26|20 20", l: "20 26", o: "12 32 43 45 36 16 05 03 12", n: "06 02|03 12 32 43 46", k: "00 06|42 04|24 46", m: "06 02|03 12 23 26|23 32 43 46",
  };
  const strokes = Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.split("|").map((s) => s.split(" ").map((p) => [+p[0], +p[1]]))]));
  const dots = {};
  /* The square dots under the strokes of a letter. */
  function cells(ch) {
    if (dots[ch]) return dots[ch];
    const on = new Set();
    for (const s of strokes[ch] || []) for (let i = 0; i < s.length; i++) {
      const [x0, y0] = s[Math.max(0, i - 1)], [x1, y1] = s[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let k = 0; k <= n; k++) on.add(Math.round(x0 + (x1 - x0) * k / n) * 10 + Math.round(y0 + (y1 - y0) * k / n));
    }
    return dots[ch] = [...on].map((v) => [Math.floor(v / 10), v % 10]);
  }
  /* Width of a letter and of a step for a text of a given height; "width" makes the text fit exactly. */
  function measure(s, h, { sp = .8, width } = {}) {
    const n = s.length, fit = width && n > 1; let step = fit ? width / (n - .26) : sp * h, w = Math.min((fit ? .76 : .57) * h, step * .74); if (fit) step = (width - w) / (n - 1);
    return { step, w, all: step * (s.length - 1) + w };
  }
  function trace(c, ch, x, y, w, h) { for (const s of strokes[ch] || []) s.forEach(([a, b], i) => { const X = x + a * w / 4, Y = y + b * h / 6; if (i) c.lineTo(X, Y + (s.length === 2 && s[0][0] === s[1][0] && s[0][1] === s[1][1] ? .01 : 0)); else c.moveTo(X, Y); }); }
  function text(c, s, x, y, h, o = {}) {
    s = String(s); const m = measure(s, h, o); if (o.align === "mid") x -= m.all / 2; else if (o.align === "end") x -= m.all;
    c.strokeStyle = o.col; c.lineWidth = Math.min(h < 9 ? h * .17 : 99, o.lw ?? Math.max(.8, h * .1)); c.lineJoin = c.lineCap = "round"; c.beginPath();
    for (const ch of s) { trace(c, ch, x, y, m.w, h); x += m.step; }
    c.stroke(); return m.all;
  }
  function bend(c, s, x, y, r, mid, h, o = {}) {
    const m = measure(s, h, o), d = m.step / r * (o.inside ? -1 : 1); let a = mid - d * (s.length - 1) / 2;
    c.strokeStyle = o.col; c.lineWidth = Math.min(h < 9 ? h * .17 : 99, o.lw ?? Math.max(.8, h * .1)); c.lineJoin = c.lineCap = "round";
    for (const ch of s) { c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); c.rotate(a + (o.inside ? -Math.PI / 2 : Math.PI / 2)); c.beginPath(); trace(c, ch, -m.w / 2, -h / 2, m.w, h); c.stroke(); c.restore(); a += d; }
  }
  /* Square dots; "bold" makes each dot twice as wide. */
  function dotted(c, s, x, y, px, py, o = {}) {
    const step = (o.step ?? 6) * px, all = step * s.length - (o.step ?? 6) * px + 5 * px; if (o.align === "mid") x -= all / 2; else if (o.align === "end") x -= all;
    c.fillStyle = o.col; for (const ch of s) { for (const [a, b] of cells(ch)) c.fillRect(x + a * px, y + b * py, px * (o.bold ? 1.7 : 1.04), py * 1.04); x += step; }
    return all;
  }
  return { text, bend, dotted, measure, has: (ch) => ch === " " || ch in strokes, cells };
})();
if (typeof globalThis !== "undefined") globalThis.LETTERS = LETTERS;
