// TERNLINE: the people. Four own drawings in the greens of the right display: 73 x 66 points, every second row darker.
"use strict";
const FACES = ((S) => {
  const W = 73, H = 66, { grain, C, clip } = S;
  const tone = ["#000000", "#001e00", "#063300", "#0b4b00", "#0e6800", "#138100", "#179900", "#1fb500", "#22ce00", "#5cec2c", "#a6ff6a"].map(S.col);
  const lv = new Float32Array(W * H);
  const at = (x, y, v) => { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) lv[y * W + x] = typeof v === "function" ? v(x, y) : v; };
  const oval = (cx, cy, rx, ry, v, top = -99, end = 199) => { for (let y = Math.max(0, Math.ceil(cy - ry), top); y <= Math.min(H - 1, cy + ry, end); y++) for (let x = Math.max(0, Math.ceil(cx - rx)); x <= Math.min(W - 1, cx + rx); x++) { const u = (x - cx) / rx, w = (y - cy) / ry; if (u * u + w * w <= 1) lv[y * W + x] = typeof v === "function" ? v(x, y, u, w) : v; } };
  const poly = (p, v) => { for (let y = 0; y < H; y++) { const m = y + .5, c = []; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[j + 1] <= m !== p[i + 1] <= m) c.push(p[j] + (m - p[j + 1]) / (p[i + 1] - p[j + 1]) * (p[i] - p[j])); c.sort((a, b) => a - b); for (let k = 0; k + 1 < c.length; k += 2) for (let x = Math.max(0, Math.ceil(c[k] - .5)); x < Math.min(W, c[k + 1] - .5); x++) lv[y * W + x] = typeof v === "function" ? v(x, y) : v; } };
  const line = (x0, y0, x1, y1, v) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) at(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), v); };
  const box = (x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) at(i, j, v); };
  /* Skin under a lamp at the upper left. */
  const skin = (base, deep = 3.4) => (x, y, u = 0, w = 0) => base - deep * Math.max(0, u * .75 + w * .45 + .1) - 1.6 * Math.max(0, Math.abs(u) - .72) * 3 + (grain(x, y) - .5) * .7;
  const cloth = (v, k = .8) => (x, y) => v + (grain(x, y) - .5) * k;

  /* Eyes, brows, nose and mouth, on the axis x. */
  const features = (x, y, f, o = {}) => {
    const e = o.eyes ?? 6, w = o.wide ?? 6, q = f.look ?? 0;
    for (const s of [-1, 1]) {
      const ex = x + s * e, br = y - 5 + (o.brow ?? 0) - (f.brow ?? 0);
      oval(ex, y, 3.6, 2.6, (o.shade ?? 4.4));
      if (f.blink) line(ex - 2, y + 1, ex + 2, y + 1, 1.2); else { line(ex - 2, y, ex + 2, y, 9); line(ex - 1, y + 1, ex + 1, y + 1, 7.6); line(ex - 2, y - 1, ex + 2, y - 1, 1); box(ex + q, y - 1, 2, 3, 0); at(ex + q, y - 1, 10); }
      line(ex - 3 * 1, br + (s < 0 ? (o.slope ?? 0) : 0) + (s > 0 ? 0 : 0), ex + 3, br + (s > 0 ? (o.slope ?? 0) : 0), o.browTone ?? 1.2); if (o.thick) line(ex - 3, br + 1, ex + 3, br + 1, (o.browTone ?? 1.2) + .4);
    }
    line(x + 1, y - 1, x + 2, y + 6, 3.6); line(x - 1, y - 2, x - 1, y + 5, 8.8); line(x - 2, y + 7, x + 2, y + 7, 2.4); at(x - 1, y + 6, 9.4);
    const m = y + 13, open = f.mouth ?? 0;
    if (!open) { line(x - w + 1, m, x + w - 1, m, 1.4); line(x - 3, m + 2, x + 3, m + 2, 4.4); at(x - w, m - (o.smile ?? 0), 2.4); at(x + w, m - (o.smile ?? 0), 2.4); if (f.smile) for (const s of [-1, 1]) { line(x + s * (w - 1), m, x + s * (w + 1), m - 2, 1.4); at(x + s * (w + 2), m - 3, 5); line(x + s * 9, y + 3, x + s * 5, y + 3, 5.4); } }
    else { const h = open === 1 ? 1.7 : open === 2 ? 3.2 : 2.4, v = open === 3 ? w - 2.6 : w - 1; oval(x, m + .6, v, h, 0); if (open !== 1) { line(x - v + 2, m - h + 1.6, x + v - 2, m - h + 1.6, 9.4); } if (open === 2) line(x - 2, m + 3, x + 2, m + 3, 4); line(x - 3, m + h + 2, x + 3, m + h + 2, 4.2); }
  };

  const WHO = {
    /* Teo Marsh, 31. Call sign Siskin. A padded cap, goggles pushed up, a chin strap, a scarf from home. */
    siskin(f) {
      const x = 36 + (f.sway ?? 0), y = 30 + (f.nod ?? 0);
      lv.fill(7.6);
      poly([0, 66, 2, 58, 16, 52, 57, 52, 71, 58, 73, 66], cloth(2.4)); poly([14, 54, 24, 47, 49, 47, 59, 54, 52, 66, 21, 66], (a, b) => (b + (a >> 2)) % 5 < 2 ? 5.6 : 3.4); line(4, 60, 17, 55, 4); line(69, 60, 56, 55, 1);
      oval(x, y - 4, 27, 28, (a, b, u, w) => 3.4 - 2.6 * (u * .7 + w * .3) + (grain(a, b) - .5) * .6, 0, 44);
      for (const s of [-1, 1]) { oval(x + s * 24, y + 3, 6, 10, (a, b, u) => 2.6 - u * 1.3); oval(x + s * 24, y + 3, 3.6, 6.5, 1); oval(x + s * 24 - 1, y + 2, 1.6, 3, 4); }
      oval(x, y + 3, 17, 22, skin(8.4)); poly([x - 17, y - 9, x - 12, y - 14, x + 12, y - 14, x + 17, y - 9, x + 16, y - 6, x - 16, y - 6], 1.2);
      for (const s of [-1, 1]) { line(x + s * 17, y + 3, x + s * 13, y + 18, 1); line(x + s * 16, y + 3, x + s * 12, y + 18, 3.4); }
      oval(x, y + 24, 9, 3, 1.6); oval(x, y + 23, 6, 2, 4.4);
      for (const s of [-1, 1]) { oval(x + s * 9, y - 18, 8.6, 6, 1); oval(x + s * 9, y - 18, 7, 4.6, (a, b, u, w) => u + w < -.5 ? 9 : 3 - w); } box(x - 2, y - 19, 4, 2, 5); line(x - 26, y - 14, x - 18, y - 17, 1); line(x + 26, y - 14, x + 18, y - 17, 1);
      features(x, y, f, { smile: f.hurt ? 0 : 1, brow: 0, slope: f.hurt ? 1 : 0 });
      for (let i = 0; i < 26; i++) { const a = x - 9 + grain(i, 3) * 19, b = y + 15 + grain(i, 4) * 6; at(a, b, 4.8); }
      if (f.hurt) { line(x + 8, y - 22, x + 12, y - 15, 0); line(x + 12, y - 18, x + 15, y - 21, 0); line(x + 10, y - 19, x + 6, y - 16, 0); box(x - 13, y - 10, 9, 4, 9.4); line(x - 10, y - 9, x - 7, y - 9, 6); line(x + 12, y - 7, x + 11, y + 3, 2.4); line(x + 13, y - 2, x + 12, y + 4, 3); }
    },
    /* Agnes Marsh, 60. Control on the Mantelpiece. Short white hair, round glasses, a headset, a cardigan over the uniform. */
    agnes(f) {
      const x = 35 + (f.sway ?? 0), y = 31 + (f.nod ?? 0);
      lv.fill(4.4); for (let i = 0; i < 6; i++) { box(0, 5 + i * 11, W, 1, 2); for (let k = 0; k < 11; k++) if (grain(k, i) > .3) box(k * 7 + 1, 7 + i * 11, 4, 3, grain(i, k) > .6 ? 7.6 : 3); }
      poly([0, 66, 5, 57, 22, 51, 49, 51, 67, 57, 73, 66], cloth(3.4)); poly([25, 51, 45, 51, 36, 66], 7.6); poly([22, 50, 28, 50, 36, 66, 31, 66], cloth(5.4)); poly([48, 50, 42, 50, 35, 66, 41, 66], cloth(4.2)); for (let i = 0; i < 3; i++) at(37, 58 + i * 3, 1);
      box(x - 6, y + 15, 12, 8, 4.6);
      oval(x, y - 6, 20, 21, (a, b, u, w) => 9.2 - 2 * (u * .6 + w * .3) - (Math.sin(a * .9 + w * 3) > .55 ? 1.8 : 0)); oval(x + 2, y - 24, 7, 6, (a, b, u, w) => 8.6 - 2 * u - (Math.sin(a * 1.3 + b) > .5 ? 1.6 : 0));
      oval(x, y + 2, 14.5, 19.5, skin(8, 2.8)); poly([x - 14, y - 6, x - 9, y - 14, x + 4, y - 16, x + 14, y - 8, x + 13, y - 11, x + 3, y - 20, x - 10, y - 18, x - 17, y - 8], (a, b) => 9 - (Math.sin(a + b * .7) > .6 ? 2 : 0));
      features(x, y, f, { eyes: 7, wide: 5, brow: 0, browTone: 5, shade: 6 });
      for (const s of [-1, 1]) { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; at(Math.round(x + s * 7 + 5.6 * Math.cos(a)), Math.round(y + 4.7 * Math.sin(a)), 1); } line(x + s * 13, y - 1, x + s * 16, y - 3, 1); } line(x - 1, y - 1, x + 1, y - 1, 1); at(x - 11, y - 3, 10); at(x - 10, y - 4, 10);
      line(x - 11, y + 7, x - 8, y + 11, 5.4); line(x + 11, y + 7, x + 8, y + 11, 3);
      for (let i = 0; i < 40; i++) { const a = 3.45 + i / 40 * 2.5; at(Math.round(x + 20 * Math.cos(a)), Math.round(y - 5 + 21 * Math.sin(a)), 1); at(Math.round(x + 21 * Math.cos(a)), Math.round(y - 5 + 22 * Math.sin(a)), 2.6); }
      oval(x - 18, y + 2, 4, 6, 1.4); oval(x - 19, y + 1, 2, 3.4, 4.4); line(x - 18, y + 8, x - 13, y + 17, 1); line(x - 13, y + 17, x - 7, y + 17, 1); box(x - 8, y + 16, 3, 3, 0);
    },
    /* Humphrey Oake, 66. Master of the barge Slow Margaret. Wool cap, a great beard, a lamp that swings. */
    oake(f) {
      const x = 38 + (f.sway ?? 0), y = 30 + (f.nod ?? 0), l = 9 + (f.swing ?? 0);
      lv.fill(3); for (let i = 0; i < 5; i++) box(0, i * 15 + 3, W, 1, 1.4); oval(8, 24, 11, 13, 1); oval(8, 24, 9, 11, 0); at(4, 20, 9); at(11, 27, 8); at(7, 31, 7);
      line(l, 0, l, 5, 1); oval(l, 9, 4.5, 4.5, 9.6); oval(l, 9, 8, 8, (a, b, u, w) => Math.max(lv[b * W + a], 9 - 6 * Math.hypot(u, w)));
      poly([4, 66, 10, 54, 28, 48, 50, 48, 66, 54, 73, 66], cloth(2.4, 1.6)); for (let i = 0; i < 5; i++) line(12 + i * 13, 66, 16 + i * 11, 53, 3.8);
      for (const s of [-1, 1]) oval(x + s * 17, y + 2, 3.6, 5.4, s < 0 ? 7 : 4);
      oval(x, y + 2, 17, 20, skin(8));
      oval(x, y + 17, 20, 20, (a, b, u, w) => 7.4 - 2.6 * (u * .8 + w * .3) - (Math.sin(a * 1.1 + Math.sin(b * .5) * 2) > .35 ? 2.4 : 0) + (grain(a, b) - .5), y + 9); oval(x, y + 9, 10, 4, (a, b) => 7.6 - (Math.sin(a * 1.2) > .3 ? 2 : 0));
      features(x, y, f, { eyes: 7, wide: 6, thick: 1, browTone: 6.2, brow: 1, slope: 1 }); oval(x, y + 6, 3.6, 3, (a, b, u, w) => 8.4 - 2.6 * u);
      oval(x, y - 9, 20, 17, (a, b, u, w) => 4 - 2 * u - ((a + 40) % 4 < 1 ? 1.4 : 0) + (grain(a, b) - .5) * .5, 0, y - 9); box(x - 20, y - 12, 41, 6, (a, b) => 5 - (a - x) * .06 - ((a + 40) % 3 < 1 ? 1.6 : 0)); oval(x + 2, y - 27, 5, 4, cloth(6, 2));
    },
  };
  /* f: mouth 0-3, blink, hurt; roll: a dark band across the picture; hiss: how much of it is snow. */
  const draw = (who, f = {}) => (ox, oy) => {
    WHO[who](f); clip(ox, oy, ox + W, oy + H);
    for (let y = 0; y < H; y++) {
      const band = f.roll !== undefined && Math.abs(y - f.roll) < 5, slip = band ? 3 : 0;
      for (let x = 0; x < W; x++) { let v = lv[y * W + Math.min(W - 1, x + slip)]; if (y & 1) v = v * .64; if (band) v *= .25; if (f.hiss && grain(x + (f.step | 0) * 7, y) < f.hiss) v = grain(y, x + (f.step | 0)) * 9; S.dot(ox + x, oy + y, tone[Math.max(0, Math.min(10, Math.round(v)))]); }
    }
    clip();
  };
  return { draw, names: Object.keys(WHO), W, H };
})(typeof module === "object" ? require("./screen.js") : SCREEN);
if (typeof module === "object") module.exports = FACES;
