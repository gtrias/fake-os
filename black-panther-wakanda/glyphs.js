"use strict";
/* The lettering of the shelter: 26 letters and 10 figures, drawn for this tribute.
   All of them grow out of one rule: the seven points of a wall tile (six corners and the middle) and
   the straight lines between neighbours. No sign comes from the film or from a script that people use.
   Points: 0 top, then clockwise 1 2 3 4 5, and 6 in the middle. A lone point is a dot. */
(function (root) {
  const P = [[0, -1], [.62, -.5], [.62, .5], [0, 1], [-.62, .5], [-.62, -.5], [0, 0]];
  const CODE = {
    a: "4501 63", b: "2345 60", c: "0543 61", d: "0123 64", e: "5612 3", f: "0634 1", g: "450 623", h: "50 4612", i: "0634 2 5", j: "1056 32", k: "5463 1", l: "5432 0", m: "4561 32",
    n: "061 543", o: "1234506", p: "05612 4", q: "5632 01", r: "4563 1", s: "501 623", t: "501 6 3", u: "5432 61", v: "0612 34", w: "5463 012", x: "056 63 2", y: "1623 54", z: "50612 3",
    0: "0123450", 1: "063 5", 2: "0634", 3: "5063 1", 4: "543 01", 5: "0123 5", 6: "543261", 7: "501 4", 8: "0123450 63", 9: "0165 3",
  };
  const strokes = {}; for (const [k, s] of Object.entries(CODE)) strokes[k] = s.split(" ").map((w) => [...w].map((c) => P[+c]));
  const ADVANCE = .92, SPACE = .60;   // in units of the height

  const latin = (c) => /[a-z0-9]/i.test(c);
  const width = (text, h) => [...text].reduce((w, c) => w + (latin(c) ? ADVANCE : SPACE) * h, 0) - (ADVANCE - .62) * h;

  /* Adds the signs of a text to the path of a canvas. y is the top of the line, h its height. */
  function path(ctx, text, x, y, h) {
    const r = h / 2; let at = x + .31 * h;
    for (const c of text) {
      const s = strokes[c.toLowerCase()];
      if (!s) { at += SPACE * h; continue; }
      for (const line of s) {
        if (line.length === 1) { const [a, b] = line[0]; ctx.moveTo(at + a * r + h * .035, y + r + b * r); ctx.arc(at + a * r, y + r + b * r, h * .035, 0, 7); continue; }
        line.forEach(([a, b], i) => ctx[i ? "lineTo" : "moveTo"](at + a * r, y + r + b * r));
      }
      at += ADVANCE * h;
    }
    return at - x;
  }
  /* A text on the glass: signs, or our letters when the visitor asks to read them. read goes from 0 to 1, letter by letter. */
  function write(ctx, text, x, y, h, { read = 0, weight = .095, align = "left", colour } = {}) {
    if (colour) ctx.fillStyle = ctx.strokeStyle = colour;
    const w = width(text, h); let left = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
    const n = Math.round(read * text.length); ctx.lineWidth = weight * h; ctx.lineCap = "butt"; ctx.lineJoin = "miter"; ctx.miterLimit = 3;
    ctx.beginPath(); path(ctx, text.split("").map((c, i) => i < n ? "\u0001" : c).join("").replace(/\u0001/g, "~"), left + n * 0, y, h);
    if (n) { // the letters stand where the signs were
      ctx.beginPath(); let at = left; [...text].forEach((c, i) => { if (i >= n) path(ctx, c, at, y, h); at += (latin(c) ? ADVANCE : SPACE) * h; }); ctx.stroke();
      ctx.save(); ctx.font = `${weight > .12 ? 600 : 400} ${h * 1.12}px "Grotto", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; at = left;
      const room = ADVANCE * h * 1.02; [...text].forEach((c, i) => { if (i < n && c !== " ") { const cw = ctx.measureText(c.toUpperCase()).width; ctx.save(); ctx.translate(at + .31 * h, y + h * .90); if (cw > room) ctx.scale(room / cw, 1); ctx.fillText(c.toUpperCase(), 0, 0); ctx.restore(); } at += (latin(c) ? ADVANCE : SPACE) * h; }); ctx.restore();
    } else ctx.stroke();
    return w;
  }
  const api = { CODE, strokes, path, write, width, ADVANCE, SPACE };
  if (typeof module !== "undefined") module.exports = api; else root.GLYPHS = api;
})(typeof window !== "undefined" ? window : globalThis);
