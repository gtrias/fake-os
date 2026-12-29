// Pens: text, bars, noise, soft light, and pictures kept for the next time. Canvas 2D only.
"use strict";
const PEN = (() => {
  const TAU = Math.PI * 2, canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  /* The same numbers on every visit. */
  const rng = (seed) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const text = (g, s, x, y, size, color, { w = 500, a = "left", sp = 0 } = {}) => { g.font = `${w} ${size}px "Plume Sans", "Jost", sans-serif`; g.letterSpacing = sp + "px"; g.textAlign = a; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(s, x, y); };
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const frame = (g, x, y, w, h, c, l = 1) => { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(x, y, w, h); };
  const line = (g, c, l, ...p) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]); g.stroke(); };
  const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const ring = (g, x, y, r, c, l = 1) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
  const shape = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]); g.closePath(); g.fill(); };
  /* A round light: list of [part of the radius, colour]. */
  const glow = (g, x, y, rx, ry, stops, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, ry / rx); const f = g.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [t, c] of stops) f.addColorStop(t, c); g.fillStyle = f; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

  /* Smooth noise between 0 and 1. */
  const grid = Float32Array.from({ length: 65536 }, rng(118));
  function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), at = (a, b) => grid[(b & 255) << 8 | a & 255], a = at(i, j), b = at(i, j + 1); return a + (at(i + 1, j) - a) * p + (b + (at(i + 1, j + 1) - b) * p - a - (at(i + 1, j) - a) * p) * q; }
  function cloud(x, y, n = 5) { let s = 0, k = .5, t = 0; for (let i = 0; i < n; i++) { s += noise(x, y) * k; t += k; x = x * 2.03 + 17; y = y * 2.03 + 5; k *= .5; } return s / t; }

  /* Pictures that do not change are painted once. */
  const kept = new Map(); let made = 0;
  function keep(key, w, h, paint) { let c = kept.get(key); if (!c) { made++; c = canvas(w, h); paint(c.getContext("2d"), c.width, c.height); kept.set(key, c); if (kept.size > 48) kept.delete(kept.keys().next().value); } return c; }
  /* A small picture made point by point: f(u, v) gives [r, g, b] or [r, g, b, a]. */
  const fixed = new Map();
  const points = (key, w, h, f) => { let c = fixed.get(key); if (c) return c; made++; c = canvas(w, h); fixed.set(key, c); const g = c.getContext("2d"); const d = g.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x / w, y / h); d.data[i++] = c[0]; d.data[i++] = c[1]; d.data[i++] = c[2]; d.data[i++] = c.length > 3 ? c[3] : 255; } g.putImageData(d, 0, 0); return c; };
  /* A layer in the units of the screen, `k` points of glass for one of them. */
  const layer = (g, key, k, [x, y, w, h], paint) => { const c = keep(`${key} ${k.toFixed(3)}`, Math.ceil(w * k), Math.ceil(h * k), (q) => { q.scale(k, k); q.translate(-x, -y); paint(q); }); g.drawImage(c, x, y, c.width / k, c.height / k); };
  const drop = (start) => { for (const k of kept.keys()) if (k.startsWith(start)) kept.delete(k); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (c, a = 1) => `rgba(${c.map(Math.round).join(",")},${a})`;
  return { TAU, canvas, rng, text, box, frame, line, dot, ring, shape, glow, smooth, noise, cloud, keep, points, layer, drop, mix, rgb, forget: () => kept.clear(), get made() { return made; }, set made(v) { made = v; } };
})();
