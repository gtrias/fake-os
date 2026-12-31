"use strict";
/* Renders the counting box: metal, engraving, wool and bark are heights, lit once by a fire up at the left.
   node predator-thermal/bake/plates.js <dir> writes <name>.ppm (and <name>.pgm, what is solid); then
   python3 predator-thermal/bake/pack.py <dir> writes layers/*.webp. */
const fs = require("node:fs"), path = require("node:path"), { clamp, mix, smooth, noise } = require("../people.js"), { PLAN, LAYERS } = require("../wrist.js");
/* ---- heights ---- */
const slab = (x, y, x0, y0, x1, y1, r) => { const dx = Math.max(x0 + r - x, x - x1 + r, 0), dy = Math.max(y0 + r - y, y - y1 + r, 0), ix = Math.min(x - x0, x1 - x), iy = Math.min(y - y0, y1 - y); return dx || dy ? r - Math.hypot(dx, dy) : Math.min(ix, iy); };
/* a window with a round arch at the top, r 62, and small corners below */
const arch = (x, y) => { const cx = PLAN.w / 2; if (y < cx) return cx - Math.hypot(x - cx, y - cx); return slab(x, y, 0, -200, PLAN.w, PLAN.h, 16); };
const fern = (x, y) => { /* the engraving: one frond that curls */ let d = 99; for (let k = 0; k < 26; k++) { const t = k / 25, a = -2.7 + t * 5.4, R = 128 - t * 104, cx = 14 + Math.cos(a) * R, cy = Math.sin(a) * R, px = x - cx, py = y - cy; d = Math.min(d, Math.hypot(px, py) - 5 + t * 2); const L = 34 * (1 - t) + 8, nx = Math.cos(a), ny = Math.sin(a), u = clamp((px * nx + py * ny) / L), e = Math.hypot(px - nx * L * u, py - ny * L * u) - 4.5 * (1 - u * .7); d = Math.min(d, e); } return d; };
function heights(kind, x, y) {
  const { x0, x1, y0, y1, pitch } = PLAN, edge = slab(x, y, x0, y0, x1, y1, 26); if (edge < 0) return null; let h = 14 * smooth(0, 16, edge), glass = 0;
  if (kind === "lid" || kind === "inside") {
    const q = slab(x, y, x0 + 34, y0 + 34, x1 - 34, y1 - 34, 18); h += (kind === "lid" ? 5 : -5) * smooth(0, 8, q);
    if (kind === "lid") { if (Math.hypot(x - 340, y - 140) < 190) h -= 7 * smooth(2, -3, fern(x - 330, y - 140)); for (const s of [-1, 1]) { const i = Math.round(((x - 308) * s - 250) / 58); if (i >= 0 && i < 4) h += 6 * smooth(12, 6, Math.hypot(x - 308 - s * (250 + i * 58), y - 132 - Math.sin(i * 1.3) * 60 * s)); } }
    else for (let i = 0; i < 9; i++) h += 3 * smooth(3, 1, Math.abs(Math.hypot(x - 308, y - 640) - 260 - i * 44)); /* turned lines, like the ground of a pan */
    for (const X of [x0 + 24, x1 - 24]) for (const Y of [y0 + 26, y1 - 26]) h += 7 * smooth(11, 5, Math.hypot(x - X, y - Y)); return [h, 0];
  }
  { const i = clamp(Math.floor((x + 36) / pitch), 0, 3), d = arch(x - i * pitch, y); h += 10 * smooth(-17, -9, d) * smooth(2, -4, d) - 16 * smooth(-1, 5, d); glass = Math.max(glass, smooth(1, 5, d)); }
  /* two turning knobs at the left, pegs under the windows, a cord at the hinge, rivets */
  if (x < -60) for (const Y of [52, 190]) { const d = Math.hypot(x + 112, y - Y), a = Math.atan2(y - Y, x + 112); h += 20 * smooth(43, 36, d) + 6 * smooth(27, 22, d) - 5 * smooth(36, 32, d) * smooth(26, 30, d) * (Math.cos(a * 22) > .1 ? 1 : 0); }
  { const X = -20 + clamp(Math.round((x + 20) / 25.5), 0, 22) * 25.5; h += 9 * smooth(8, 4, Math.hypot(x - X, (y - 305) * .7)); } h -= 6 * smooth(0, 5, slab(x, y, -48, 286, 566, 324, 19));
  const rope = Math.abs(y + 96); if (rope < 16 && x > -170 && x < 790) h += 15 * Math.sqrt(1 - rope * rope / 256) + 3.5 * Math.cos((x + y * .9) * .42); for (const X of [60, 262, 452, 660]) h += 11 * smooth(0, 6, slab(x, y, X, -122, X + 40, -66, 7));
  if (x > 755) for (let i = 0; i < 5; i++) h += 9 * smooth(11, 5, Math.hypot(x - 774, y - 20 - i * 52)); for (const X of [x0 + 24, x1 - 24]) h += 7 * smooth(11, 5, Math.hypot(x - X, y - y1 + 26)); return [h, glass];
}
/* light from a fire up at the left; returns bytes red, green, blue, alpha */
function plate(kind, k) {
  const X0 = PLAN.x0 - 4, Y0 = PLAN.y0 - 4, w = Math.ceil((PLAN.x1 - PLAN.x0 + 8) * k), h = Math.ceil((PLAN.y1 - PLAN.y0 + 8) * k), H = new Float32Array(w * h).fill(-9), G = new Float32Array(w * h), out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) { const v = heights(kind, X0 + (x + .5) / k, Y0 + (y + .5) / k); if (v) { H[p] = v[0]; G[p] = v[1]; } }
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) {
    if (H[p] <= -8) continue; const X = X0 + x / k, Y = Y0 + y / k, u = X * .8 + Y * .6, v = Y * .8 - X * .6, n2 = (noise(u / 17, v / 13, 8) + noise(X / 7 + 3, Y / 6, 5) * .7 + noise(v / 3.4, u / 3.1, 2) * .4) / 2.1, n = noise(X / 52 + n2 * .8, Y / 44 + n2 * .8, 3), n3 = noise(X / 2.6, Y / 15, 1), at = (q) => q < 0 || q >= H.length || H[q] < -8 ? 0 : H[q];
    const gx = (at(p + 1) - at(p - 1)) * k * .5 + (n2 - .5) * .16, gy = (at(p + w) - at(p - w)) * k * .5 + (n3 - .5) * .1, l = 1 / Math.sqrt(gx * gx + gy * gy + 1), light = clamp((gx * .42 + gy * .62 + .66) * l), shine = Math.pow(clamp((gx * .3 + gy * .44 + .9) * l * .98), 26), fall = mix(1.15, .62, clamp((X + 205) / 1027)) * mix(1.12, .8, clamp((Y + 135) / 535)) * (kind === "inside" ? 1.5 : 1);
    const worn = smooth(.25, .8, n * .6 + n2 * .4), g = G[p], b = (.2 + .95 * light) * (.62 + .5 * worn) * fall, s = shine * .5 * (.3 + worn) * fall; let c = [96 * b + 170 * s, 56 * b + 104 * s, 22 * b + 48 * s]; const dark = [17 + 7 * n, 13 + 5 * n, 10 + 4 * n]; c = c.map((v, i) => mix(v, dark[i], g)); out.set([...c, 255], p * 4);
  }
  return { w, h, x: X0, y: Y0, k, data: out };
}
/* the ground: bark in the light of the fire, and across it a sleeve of thick wool */
function ground(k) {
  const [, X0, Y0, W, H] = LAYERS.ground, w = Math.round(W * k), h = Math.round(H * k), Z = new Float32Array(w * h), S = new Uint8Array(w * h), out = new Uint8ClampedArray(w * h * 4);
  const fbm = (x, y, z) => noise(x, y, z) * .5 + noise(x * 2.1 + 5, y * 2.1, z) * .27 + noise(x * 4.3, y * 4.3 + 7, z) * .15 + noise(x * 9, y * 9, z + 3) * .08;
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) {
    const X = X0 + x / k, Y = Y0 + y / k, mid = 132 + (fbm(X / 300, 1, 4) - .5) * 60, R = 285 + (X > 822 ? 26 * Math.sin(X / 90) * Math.exp(-(X - 822) / 500) : 0) + (fbm(X / 160, 9, 4) - .5) * 50, u = (Y - mid) / R;
    if (Math.abs(u) < 1) { S[p] = 1; const round = Math.sqrt(1 - u * u), a = Math.asin(u) * R, row = 27, col = 21, j = Math.floor(a / col), v = (a / col - j) * 2 - 1, q = X / row + Math.abs(v) * .62, s = q - Math.floor(q); Z[p] = 150 * round + 13 * Math.pow(Math.sin(Math.PI * s), .7) * Math.pow(1 - v * v, .5) + 5 * fbm(X / 9, Y / 9, 2) + 30 * (fbm(X / 170, Y / 120, 6) - .5); }
    else { const ridge = Math.pow(1 - Math.abs(fbm(X / 210 + Y / 420, Y / 150 - X / 900, 1) * 2 - 1), 3); Z[p] = 120 * ridge + 60 * fbm(X / 60, Y / 46, 5) - 60 * smooth(1.35, 1, Math.abs(u)); }
  }
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) {
    const X = X0 + x / k, Y = Y0 + y / k, a = (q) => q < 0 || q >= Z.length ? Z[p] : Z[q], gx = (a(p + 1) - a(p - 1)) * k * .5, gy = (a(p + w) - a(p - w)) * k * .5, l = 1 / Math.sqrt(gx * gx + gy * gy + 1);
    /* two lights: the fire, orange and near; the night, blue and weak, from the other side */
    const fire = clamp((gx * .1 + gy * .75 + .42) * l) * Math.exp(-Math.hypot(X - 700, Y + 760) / 900) * 1.5, night = clamp((-gx * .6 + gy * .2 + .3) * l) * Math.exp(-Math.hypot(X + 900, Y - 100) / 900), n = fbm(X / 40, Y / 40, 9);
    const base = S[p] ? [70, 62, 60] : [104, 62, 50], c = [0, 1, 2].map((i) => 5 + base[i] * (.5 + n * .7) * (fire * [1.5, .72, .42][i] + night * [.5, .6, .95][i])); out.set([...c, 255], p * 4);
  }
  return { w, h, data: out };
}
const dir = process.argv[2]; if (!dir) { console.error("usage: node plates.js <dir>"); process.exit(2); }
for (const name of Object.keys(LAYERS)) {
  const { w, h, data } = name === "ground" ? ground(.6) : plate(name, 1), rgb = Buffer.alloc(w * h * 3), a = Buffer.alloc(w * h); for (let i = 0; i < w * h; i++) { rgb.set(data.subarray(i * 4, i * 4 + 3), i * 3); a[i] = data[i * 4 + 3]; }
  fs.writeFileSync(path.join(dir, name + ".ppm"), Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`), rgb])); fs.writeFileSync(path.join(dir, name + ".pgm"), Buffer.concat([Buffer.from(`P5\n${w} ${h}\n255\n`), a])); console.log(name, w, h);
}
