"use strict";
/* Drawing tools for both decks. All places are in the units of the frames as measured: 1568 by 882. */
const PEN = (() => {
  const TAU = Math.PI * 2;
  const rnd = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
  function pen(c, pal) {
    const P = { c, pal, air: 1 };
    const put = (w, col, dash) => { c.lineWidth = w; c.lineCap = "butt"; c.strokeStyle = col || pal.line; c.setLineDash(dash || []); c.stroke(); if (dash) c.setLineDash([]); };
    P.stroke = (fn, w = 1, col, dash) => { c.beginPath(); fn(c); put(w, col, dash); };
    P.line = (p, w, col, dash) => P.stroke(() => { for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); }, w, col, dash);
    P.curve = (p, w, col, dash) => P.stroke(() => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(...p.slice(i, i + 6)); }, w, col, dash);
    P.arc = (x, y, r, a, b, w, col, dash) => P.stroke(() => c.arc(x, y, r, a, b), w, col, dash);
    P.ring = (x, y, r, w, col, dash) => P.arc(x, y, r, 0, TAU, w, col, dash);
    P.ell = (x, y, rx, ry, rot, w, col, a = 0, b = TAU, dash) => P.stroke(() => c.ellipse(x, y, rx, ry, rot, a, b), w, col, dash);
    P.disc = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); };
    /* A line of light: the same stroke, wide and faint, then narrow and bright. */
    P.hot = (fn, w = 2, k = 1, core) => { const o = c.globalCompositeOperation; c.globalCompositeOperation = "lighter"; for (const [m, d, a] of [[14, 26, .05], [9, 17, .06], [5, 10, .08], [2.6, 5, .16]]) P.stroke(fn, Math.min(w * m, w + d), rgba(pal.fog, a * k)); P.stroke(fn, w, core || pal.hot); c.globalCompositeOperation = o; };
    P.haze = (x, y, rx, ry, a, col = pal.fog, rot = 0) => { if (rx > 240) a *= P.air; const o = c.globalCompositeOperation; c.save(); c.globalCompositeOperation = "lighter"; c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [s, k] of [[0, 1], [.2, .66], [.45, .3], [.7, .1], [1, 0]]) g.addColorStop(s, rgba(col, a * k)); c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); c.globalCompositeOperation = o; };
    /* Light around a ring: dark in the middle. */
    P.halo = (x, y, r, d, a, col = pal.fog) => { const o = c.globalCompositeOperation, R = r + d, g = c.createRadialGradient(x, y, Math.max(0, r - d), x, y, R), m = r > d ? .5 : r / R; c.globalCompositeOperation = "lighter"; for (const [s, k] of [[0, 0], [m * .5, .22], [m * .85, .7], [m, 1], [m + (1 - m) * .25, .55], [m + (1 - m) * .6, .16], [1, 0]]) g.addColorStop(s, rgba(col, a * k)); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.globalCompositeOperation = o; };
    P.box = (x, y, w, h, r = 0, { fill, stroke, lw = 1.5 } = {}) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) put(lw, stroke); };
    P.text = (s, x, y, h, o = {}) => LETTERS.text(c, s, x, y, h, { ...o, col: o.col || pal.line });
    P.bend = (s, x, y, r, mid, h, o = {}) => LETTERS.bend(c, s, x, y, r, mid, h, { ...o, col: o.col || pal.line });
    P.dots = (s, x, y, px, py, o = {}) => LETTERS.dotted(c, s, x, y, px, py, { ...o, col: o.col || pal.text });
    P.ticks = (x, y, r0, r1, n, w, col, a = 0, b = TAU) => P.stroke(() => { for (let i = 0; i < n; i++) { const t = a + (b - a) * i / n, C = Math.cos(t), S = Math.sin(t); c.moveTo(x + C * r0, y + S * r0); c.lineTo(x + C * r1, y + S * r1); } }, w, col);
    P.clip = (fn, draw) => { c.save(); c.beginPath(); fn(c); c.clip(); draw(); c.restore(); };
    /* The label buttons: full (lit), white (on), plain, dim. */
    P.btn = (x, y, w, h, s, mode = "plain", o = {}) => {
      const full = mode === "full", edge = o.edge || { full: pal.full, white: pal.hot, plain: pal.edge, dim: pal.edge }[mode], th = o.h ?? h * .66;
      if (full) P.haze(x + w / 2, y + h / 2, w * .75, h * 1.5, .3);
      P.box(x, y, w, h, o.r ?? 8, { fill: full ? pal.full : o.fill ?? pal.key, stroke: edge, lw: 2 });
      P.text(s, x + w / 2, y + (h - th) / 2, th, { align: "mid", col: full ? pal.ink : { white: pal.hot, plain: pal.pale, dim: pal.soft }[mode], lw: o.lw ?? Math.max(1, th * .1), width: o.width, sp: o.sp });
    };
    return P;
  }
  /* Light runs out of bright lines: the picture, made small and drawn over itself. Quick, and works in every browser. */
  function bloom(canvas, k = .5) {
    const c = canvas.getContext("2d"), w = canvas.width, h = canvas.height; let from = canvas;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter"; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    const small = []; for (const d of [2, 4, 8, 16, 32]) { const s = document.createElement("canvas"); s.width = Math.max(1, Math.round(w / d)); s.height = Math.max(1, Math.round(h / d)); const g = s.getContext("2d"); g.imageSmoothingEnabled = true; g.drawImage(from, 0, 0, s.width, s.height); small.push(s); from = s; }
    for (const [i, a] of [[1, .26], [2, .5], [3, .5], [4, .4]]) { c.globalAlpha = a * k; c.drawImage(small[i], 0, 0, w, h); }
    c.restore();
  }
  /* The design frames hold one scale of colour, from black through brown and gold to white. This puts a picture on such a scale: "stops" are 16 colours by brightness. */
  function grade(canvas, stops) {
    const c = canvas.getContext("2d"), d = c.getImageData(0, 0, canvas.width, canvas.height), a = d.data, map = new Uint8Array(768); for (let v = 0; v < 256; v++) { const u = Math.max(0, Math.min(14.999, (v - 8) / 16)), i = Math.floor(u), f = v < 8 ? 0 : u - i, w = v < 8 ? v / 8 : 1; for (let k = 0; k < 3; k++) map[v * 3 + k] = stops.floor[k] + (stops[i][k] + (stops[i + 1][k] - stops[i][k]) * f - stops.floor[k]) * w; }
    for (let i = 0; i < a.length; i += 4) { const v = (a[i] * 77 + a[i + 1] * 151 + a[i + 2] * 28 >> 8) * 3; a[i] = map[v]; a[i + 1] = map[v + 1]; a[i + 2] = map[v + 2]; } c.putImageData(d, 0, 0);
  }
  return { pen, bloom, grade, rnd, rgba, TAU };
})();
if (typeof globalThis !== "undefined") globalThis.PEN = PEN;
