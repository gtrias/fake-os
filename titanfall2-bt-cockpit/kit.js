/* Drawing tools. Every picture is drawn in the pixels of the reference frames, 1920 × 1080. */
const KIT = (() => {
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  /* The same seed gives the same valley. */
  const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const path = (c, points, close = true) => { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
  const poly = (c, points, fill, line, width = 1) => { path(c, points); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(); } };
  const line = (c, points, colour, width) => { path(c, points, false); c.strokeStyle = colour; c.lineWidth = width; c.stroke(); };
  const slope = (c, [x0, y0, x1, y1], ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const glow = (c, x, y, r, colour, clear) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, colour); g.addColorStop(1, clear); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  /* A smooth line through points */
  const curve = (c, p) => { c.beginPath(); c.moveTo(...p[0]); for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], d = p[i + 1], e = p[i + 2] ?? d; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } };
  /* A round cable: dark edge, body, light along the top; braid draws the turns of its cloth. */
  const cable = (c, points, width, body, light, braid) => {
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    curve(c, points); c.strokeStyle = "rgba(1,4,4,.85)"; c.lineWidth = width + 2; c.stroke(); c.strokeStyle = body; c.lineWidth = width; c.stroke();
    if (braid) { c.setLineDash([2, 3]); c.strokeStyle = braid; c.lineWidth = width * .55; c.stroke(); c.setLineDash([]); }
    c.translate(-width * .14, -width * .24); c.globalAlpha = .34; c.strokeStyle = light; c.lineWidth = Math.max(1, width * .16); c.stroke(); c.restore();
  };
  /* Draws a flat picture, w × h, on a leaning screen: p0 its corner, across and down its sides. */
  const lean = (c, [x, y], [ax, ay], [dx, dy], w, h, draw) => { c.save(); c.transform(ax / w, ay / w, dx / h, dy / h, x, y); draw(c); c.restore(); };

  /* The lettering of the link: square capitals of one stroke, on a cell of 4 × 6, drawn for this tribute. */
  const GLYPHS = {
    A: "06 01 10 30 41 46|03 43", B: "00 30 41 42 33 03|33 44 45 36 06 00", C: "41 30 10 01 05 16 36 45", D: "00 30 41 45 36 06 00", E: "40 00 06 46|03 33", F: "40 00 06|03 33", G: "41 30 10 01 05 16 36 45 43 23", H: "00 06|40 46|03 43",
    I: "10 30|20 26|16 36", J: "40 45 36 16 05", K: "00 06|40 41 23 45 46|03 23", L: "00 06 46", M: "06 00 23 40 46", N: "06 00 46 40", O: "10 30 41 45 36 16 05 01 10", P: "06 00 30 41 42 33 03", Q: "10 30 41 45 36 16 05 01 10|24 46", R: "06 00 30 41 42 33 03|23 46",
    S: "41 30 10 01 02 13 33 44 45 36 16 05", T: "00 40|20 26", U: "00 05 16 36 45 40", V: "00 03 26 43 40", W: "00 05 16 23 36 45 40", X: "00 46|40 06", Y: "00 01 23 41 40|23 26", Z: "00 40 41 05 06 46",
    0: "10 30 41 45 36 16 05 01 10", 1: "10 20 26|16 36", 2: "01 10 30 41 42 05 06 46", 3: "00 30 41 42 33 13|33 44 45 36 06", 4: "30 04 44|32 36", 5: "40 00 02 32 43 45 36 06", 6: "40 10 01 05 16 36 45 44 33 03", 7: "00 40 41 23 26", 8: "10 30 41 42 33 13 02 01 10|13 04 05 16 36 45 44 33", 9: "43 13 02 01 10 30 41 45 36 06",
    "-": "13 33", ".": "25 26", ",": "25 17", ":": "21 22|24 25", "'": "20 21", "?": "01 10 30 41 42 23 24|26 26", "/": "40 06", "+": "03 43|21 25"
  };
  const strokes = Object.fromEntries(Object.entries(GLYPHS).map(([k, v]) => [k, v.split("|").map((s) => s.split(" ").map((p) => [+p[0], +p[1]]))]));
  const PITCH = 17.95; /* px from letter to letter, as measured */
  const letters = (c, text, x, y, colour, { weight = 2.4, size = 1 } = {}) => {
    c.beginPath(); [...text].forEach((ch, i) => { for (const s of strokes[ch] ?? []) s.forEach(([a, b], n) => c[n ? "lineTo" : "moveTo"](x + (i * PITCH + a * 3.3) * size, y + b * 3.45 * size)); });
    c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = weight * size; c.strokeStyle = colour; c.stroke(); c.restore(); return text.length * PITCH * size;
  };
  /* A picture in three copies, one for each colour, a little apart. */
  const split = (to, picture, spare, dx, dy) => {
    const c = to.getContext("2d"), s = spare.getContext("2d"), { width: w, height: h } = to; c.globalCompositeOperation = "copy"; c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "lighter";
    for (const [colour, k] of [["#f00", -1], ["#0f0", 0], ["#00f", 1]]) { s.globalCompositeOperation = "copy"; s.drawImage(picture, 0, 0); s.globalCompositeOperation = "multiply"; s.fillStyle = colour; s.fillRect(0, 0, w, h); c.drawImage(spare, dx * k, dy * k); }
  };
  /* Light that runs over: the picture itself, made small and soft, laid on top. */
  const bloom = (c, k = .5, w = 240) => { const m = c.getTransform(), src = c.canvas, a = canvas(w, w * src.height / src.width), b = canvas(w / 3, w / 3 * src.height / src.width); a.getContext("2d").drawImage(src, 0, 0, a.width, a.height); b.getContext("2d").drawImage(a, 0, 0, b.width, b.height); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high"; c.globalAlpha = k; c.drawImage(a, 0, 0, src.width, src.height); c.globalAlpha = k * .9; c.drawImage(b, 0, 0, src.width, src.height); c.restore(); c.setTransform(m); };
  /* Dust and wear over a part of the picture */
  const grain = (c, [x, y, w, h], n, seed, k = 1) => { const r = random(seed); for (let i = 0; i < n; i++) { const s = r(); c.fillStyle = s > .5 ? `rgba(225,235,228,${(.04 + r() * .1) * k})` : `rgba(0,3,3,${(.06 + r() * .16) * k})`; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 7, 1 + r() * 3.5); } };
  return { bloom, grain, W: 1920, H: 1080, PITCH, canvas, clamp, mix, ease, random, path, poly, line, slope, glow, curve, cable, lean, letters, split };
})();
