"use strict";
/* What the window shows. A small painter of triangles with 64 x 64 textures and 32 steps of light, without the graphics card:
   the picture has only 320 x 135 dots. Rooms are drawn from the one the ship is in, through every mouth that is in sight. */
((root) => {
const { Pic, grain } = root.PIC ?? require("./pic.js"), { V, SIDES } = root.MINE ?? require("./mine.js"), { sub, dot, cross, len, unit, mid, lerp, add, mul } = V;
const WIDE = 320, HIGH = 135, CX = 160, CY = 67.5, FOCUS = 160, NEAR = .25;

/* ---- colours: 16 families of 16 steps; 8, 11 and 13 to 15 shine by themselves ---- */
const FAMILY = ["#8c94a0", "#5c60a8", "#a07850", "#c01008", "#6c6c64", "#8c9498", "#d0a818", "#b04cc4", "#f41c10", "#e0e0d8", "#d87020", "#38a848", "#7c5c44", "#fcf8c8", "#fc5c08", "#3860fc"];
const SHINE = [8, 11, 13, 14, 15], PAL = FAMILY.map((h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; });
const LUT = new Uint32Array(32 * 256);
for (let l = 0; l < 32; l++) for (let f = 0; f < 16; f++) for (let s = 0; s < 16; s++) {
  const k = (s + .5) / 14, shine = SHINE.includes(f), white = shine && s > 11 ? (s - 11) / 5 : 0, on = shine ? 1 : (l / 31) ** 1.15, [r, g, b] = PAL[f].map((c) => Math.min(252, (c * k + 255 * white) * on) & 252); LUT[l << 8 | f << 4 | s] = (255 << 24 | b << 16 | g << 8 | r) >>> 0;
}
/* ---- textures ---- */
const smooth = (t) => t * t * (3 - 2 * t);
/* Noise that joins at the edges: n cells across 64 dots. */
const noise = (x, y, nx, ny, seed) => { const u = x / 64 * nx, v = y / 64 * ny, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j), g = (p, q) => grain((p % nx + nx) % nx, (q % ny + ny) % ny, seed); return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
const paint = (f) => { const t = new Uint8Array(4096); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const [fam, s] = f(x, y); t[y << 6 | x] = fam << 4 | Math.max(0, Math.min(15, Math.round(s))); } return t; };
const rock = (a, b, seed, share = .5, dark = 0) => paint((x, y) => { const n = .4 * noise(x, y, 5, 4, seed) + .3 * noise(x, y, 13, 9, seed + 1) + .3 * noise(x, y, 30, 24, seed + 2), h = .6 * noise(x, y, 7, 6, seed + 3) + .4 * noise(x, y, 22, 17, seed + 4); return [h > share ? a : b, 1.5 + n * 13 + (grain(x, y, seed) - .5) * 3 - dark]; });
const ground = (seed, a = 12, b = 4) => paint((x, y) => { const n = noise(x, y, 9, 40, seed) * .5 + noise(x, y, 32, 32, seed + 1) * .5; return [grain(x, y, seed) > .8 ? a : b, 1 + n * 8 + (grain(x, y, seed + 5) - .5) * 4]; });
const TEX = {
  slate: rock(1, 0, 10, .5), slateLow: ground(20), ember: rock(3, 3, 30, .5, 2), emberLow: ground(40, 3, 12), violet: rock(7, 4, 50, .48, 1), violetLow: ground(60, 7, 4),
  plate: paint((x, y) => { const px = x % 32, py = y % 32, e = px === 0 || py === 0 ? -5 : px === 1 || py === 1 ? 2 : 0, bolt = (px - 5) ** 2 + (py - 5) ** 2 < 4 ? 3 : 0; return [5, 6 + noise(x, y, 6, 14, 70) * 5 + e + bolt + (grain(x, y, 7) - .5) * 1.5]; }),
  plateLow: paint((x, y) => { const g = (x + y) % 8 < 2 || (x - y + 64) % 8 < 2; return [5, 1 + (g ? 3 : 0) + noise(x, y, 8, 8, 71) * 3]; }),
  bay: paint((x, y) => { const r = y % 16; return r < 3 ? [13, 6 + 6 * noise(x, y, 8, 4, 73)] : [6, 4 + noise(x, y, 9, 9, 72) * 7 + (r === 3 || r === 15 ? -3 : 0)]; }),
  lava: paint((x, y) => { const n = Math.abs(noise(x, y, 6, 6, 80) - .5) * 2 * .6 + Math.abs(noise(x, y, 13, 13, 81) - .5) * 2 * .4; return n < .16 ? [14, 14 - n * 20] : n < .3 ? [14, 9 - n * 16] : [3, 2 + n * 5]; }),
  lamp: paint((x, y) => { const e = Math.min(x, y, 63 - x, 63 - y); return e < 5 ? [5, 8] : [13, 13 + (x % 32 < 2 ? -6 : 0) + noise(x, y, 8, 8, 74) * 2]; }),
  gate: paint((x, y) => { const s = (x + (y < 32 ? y : 63 - y)) % 20 < 10; return y > 10 && y < 18 || y > 46 && y < 54 ? (s ? [6, 11] : [4, 2]) : Math.abs(x - 32) < 1 ? [4, 1] : [5, 7 + noise(x, y, 5, 16, 75) * 5]; }),
  hull: paint((x, y) => { const e = x % 21 === 0 || y % 16 === 0; return [10, e ? 3 : 7 + noise(x, y, 9, 9, 76) * 6]; }), steel: paint((x, y) => [5, 6 + noise(x, y, 4, 20, 77) * 7]), rubber: paint((x, y) => [4, y % 8 < 3 ? 1 : 4]), stripes: paint((x, y) => (x + y) % 32 < 16 ? [6, 11] : [4, 2]),
  boulder: rock(0, 4, 85, .5, -2), eyeOn: paint(() => [14, 13]), eyeOff: paint(() => [11, 12]), foam: paint((x, y) => [9, 8 + noise(x, y, 12, 12, 78) * 7]), mouth: paint((x, y) => { const r = Math.hypot(x - 31.5, y - 31.5); return r < 17 ? [4, 1] : r < 22 ? [5, 13] : [2, 5 + noise(x, y, 9, 9, 82) * 4]; }), pipe: paint((x, y) => [2, y % 16 < 2 ? 3 : 6 + noise(x, y, 20, 6, 79) * 4]),
};
for (const [k, sign] of [["blue", 15], ["yellow", 6], ["red", 8]]) TEX["door_" + k] = paint((x, y) => {
  const dx = Math.abs(x - 31.5), r = dx + Math.abs(y - 31.5); if (r < 13) return r > 10 ? [4, 2] : [sign, sign === 6 ? 15 : 10]; if (y < 7 || y > 56) return (x + y) % 16 < 8 ? [6, 11] : [4, 2]; return [5, (dx < 1 || y % 16 === 8 ? 3 : 7) + noise(x, y, 6, 14, 90) * 5];
});
const LOOK = { slate: ["slate", "slateLow", "slate"], ember: ["ember", "emberLow", "ember"], violet: ["violet", "violetLow", "violet"], plate: ["plate", "plateLow", "plate"], bay: ["bay", "plateLow", "plate"] };

/* ---- small pictures that always face the ship: 0 is nothing ---- */
const sprite = (w, h, f) => { const p = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (c) p[y * w + x] = c[0] << 4 | Math.max(0, Math.min(15, c[1] | 0)); } return { w, h, p }; };
const glow = (n, fam, hot = 14) => sprite(n, n, (x, y) => { const r = Math.hypot(x + .5 - n / 2, y + .5 - n / 2) / (n / 2); return r < 1 ? [fam, hot - r * r * 10] : null; });
/* A miner: helmet with a lamp, overall with two light bands, one arm waving. Five grown people, each with their own face. */
const FACES = { maren: { skin: [2, 13], hair: [9, 8], long: 1 }, corin: { skin: [12, 9], hair: [4, 3], beard: 1 }, ruta: { skin: [2, 14], hair: [10, 5], long: 1 }, ewan: { skin: [2, 11], hair: [4, 2] }, perrin: { skin: [12, 13], hair: [9, 11], beard: 1, apron: 1 } };
const miner = ({ skin, hair, long, beard, apron }, up) => sprite(28, 42, (x, y) => {
  const dx = x - 13, shade = (c, k = 0) => [c[0], Math.max(1, c[1] + (dx > 2 ? -2 : dx < -2 ? 0 : 1) + k)], suit = shade([10, 10]), arm = (x0, y0, x1, y1, w) => { const t = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2))); return Math.hypot(x - x0 - (x1 - x0) * t, y - y0 - (y1 - y0) * t) <= w ? t : -1; };
  if (y >= 4 && y <= 6 && Math.abs(dx) < 2) return [13, 15]; if (y < 8 && Math.hypot(dx / 6, (y - 7.5) / 6.5) < 1) return shade([6, 12]); if (y === 8 && Math.abs(dx) < 7) return [6, 8];
  if (y > 8 && y < (long ? 17 : 12) && Math.abs(dx) >= 4 && Math.abs(dx) < 6) return hair; if (y > 8 && Math.hypot(dx / 4.8, (y - 10.5) / 5.4) < 1) { if (y === 11 && Math.abs(dx) === 2) return [4, 1]; if (beard && (y > 14 || y === 13 && Math.abs(dx) < 3)) return hair; if (y === 14 && Math.abs(dx) < 2) return [12, 6]; if (y === 12 && dx === 0) return shade(skin, -2); return shade(skin); }
  if (y >= 15 && y < 18 && Math.abs(dx) < 2) return shade(skin, -2);
  const hand = up ? [23.5, 6] : [25, 12], a = arm(19, 20, 23, up ? 14 : 18, 1.7), b = arm(23, up ? 14 : 18, hand[0], hand[1], 1.5); if (Math.hypot(x - hand[0], y - hand[1]) < 2) return skin; if (a >= 0 || b >= 0) return b > .4 && b < .65 ? [9, 13] : shade([10, 9]); const c = arm(7, 20, 5, 29, 1.7); if (Math.hypot(x - 5, y - 31) < 1.8) return skin; if (c >= 0) return c > .6 && c < .75 ? [9, 13] : [10, 9];
  if (y >= 17 && y < 30 && Math.abs(dx) < 7 - (y === 17 ? 2 : 0) - (y > 23 ? 1 : 0)) { if (apron && y > 19 && Math.abs(dx) < 4) return shade([9, 13]); if (y === 28) return [4, 3]; if (y === 23 || y === 24) return [9, 14]; if (Math.abs(dx) === 4) return [9, 12]; return dx === 0 ? [10, 6] : suit; }
  if (y >= 30 && y < 39 && Math.abs(dx) > 0 && Math.abs(dx) < 6) return y === 34 ? [9, 13] : shade([10, 9]); if (y >= 39 && Math.abs(dx) > 0 && Math.abs(dx) < 7) return [4, 3]; return null;
});
const SPRITE = {
  bolt: glow(9, 13, 16), tone: sprite(15, 15, (x, y) => { const r = Math.hypot(x - 7, y - 7); return Math.abs(r - 5.5) < 1.2 ? [15, 14] : Math.abs(r - 2) < .8 ? [15, 10] : null; }), field: sprite(17, 17, (x, y) => { const r = Math.hypot(x - 8, y - 8); return r > 8.3 ? null : [15, Math.abs(r - 7) < 1.3 ? 13 : grain(x, y, 3) > .7 ? 15 : 5]; }),
  flare: glow(13, 13, 16), steam: sprite(16, 16, (x, y) => { const r = Math.hypot(x - 7.5, y - 7.5) / 8; return r < 1 && grain(x >> 1, y >> 1, 5) > r * .7 ? [9, 14 - r * 7] : null; }), foam: glow(9, 9, 15), rope: sprite(1, 1, () => [9, 9]), ropeLit: sprite(1, 1, () => [13, 15]), spark: glow(5, 13, 15),
  bits: [[14, 14], [14, 9], [13, 12], [5, 12], [5, 8], [4, 9]].map((c) => sprite(1, 1, () => c)),
};

const MINER = Object.fromEntries(Object.entries(FACES).map(([k, f]) => [k, [miner(f, false), miner(f, true)]]));

/* ---- solid things ---- */
const box = (x0, y0, z0, x1, y1, z1, tex, slant = 0) => { const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0 + slant], [x0, y1, z0 + slant], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1 - slant], [x0, y1, z1 - slant]]; return { v, f: [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]].map((q) => ({ q, tex })) }; };
const join = (...parts) => { const m = { v: [], f: [] }; for (const p of parts) { const n = m.v.length; m.v.push(...p.v); m.f.push(...p.f.map((f) => ({ ...f, q: f.q.map((i) => i + n) }))); } return m; };
/* The hauler, our own: a hopper on two tracks, a scoop in front, one lamp on a neck. It looks along +z. */
const hauler = (awake) => { const hopper = { v: [[-1.6, 0, -2.2], [1.6, 0, -2.2], [2.5, 2.2, -2.8], [-2.5, 2.2, -2.8], [-1.6, 0, 1.4], [1.6, 0, 1.4], [2.5, 2.2, 2], [-2.5, 2.2, 2]], f: [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0]].map((q) => ({ q, tex: "hull" })).concat([{ q: [3, 2, 6, 7], tex: "boulder" }]) };
  const y = awake ? 0 : -.9; return join(hopper, box(-2.9, -1.5, -2.6, -1.7, -.1, 2.4, "rubber", .4), box(1.7, -1.5, -2.6, 2.9, -.1, 2.4, "rubber", .4), box(-1.7, -.8, -2, 1.7, 0, 1.8, "steel"), box(-2.6, -1.3, 3, 2.6, -.9, 4.6, "stripes"), box(-2.6, -1.3, 2.9, 2.6, .5, 3.2, "stripes"), box(-2.3, -.6, 1.8, -1.9, -.2, 3, "steel"), box(1.9, -.6, 1.8, 2.3, -.2, 3, "steel"), box(-.25, 2 + y, 1.9, .25, 3.4 + y, 2.4, "steel"), box(-.8, 3.2 + y, 1.6, .8, 4.4 + y, 2.6, "steel"), box(-.55, 3.4 + y, 2.6, .55, 4.2 + y, 2.72, awake ? "eyeOn" : "eyeOff")); };
const boulder = (seed) => { const t = 1.618, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p, i) => mul(p, .42 + grain(i, seed, 9) * .2)); return { v, f: [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((q) => ({ q, tex: "boulder" })) }; };
const MODEL = { hauler: hauler(true), asleep: hauler(false), rock: [1, 2, 3].map(boulder), pipe: join(box(-.7, -.7, -.2, .7, .7, .7, "pipe"), box(-1, -1, .5, 1, 1, 1.1, "mouth")) };
for (const m of [MODEL.hauler, MODEL.asleep, ...MODEL.rock, MODEL.pipe]) { const c = [0, .5, 0]; for (const f of m.f) { const p = f.q.map((i) => m.v[i]); f.n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))); } if (m.v.length === 12) for (const f of m.f) { if (dot(f.n, mid(...f.q.map((i) => m.v[i]))) < 0) f.n = mul(f.n, -1); } else for (const f of m.f) f.both = true; }

class Eye {
  constructor(pic) { this.pic = pic; this.z = new Float32Array(pic.w * pic.h); this.view(0, 0, WIDE, HIGH); this.lo = new Float32Array(pic.h); this.hi = new Float32Array(pic.h); this.sets = new Map(); this.tris = 0; }
  view(x0, y0, x1, y1, cx = CX, cy = CY, focus = FOCUS) { this.all = [x0, y0, x1, y1]; this.cx = cx; this.cy = cy; this.focus = focus; }
  look(cam) { this.p = cam.p; this.r = cam.r; this.u = cam.u; this.f = cam.f; }
  eye(p) { const d = sub(p, this.p); return [dot(d, this.r), dot(d, this.u), dot(d, this.f)]; }
  clip(q) { const out = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], ia = a[2] > NEAR, ib = b[2] > NEAR; if (ia) out.push(a); if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } } return out; }
  /* The box on the screen of a shape in front of the eye. */
  span(q, rect) { const c = this.clip(q); if (!c.length) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of c) { const x = this.cx + p[0] / p[2] * this.focus, y = this.cy - p[1] / p[2] * this.focus; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const r = [Math.max(rect[0], Math.floor(x0)), Math.max(rect[1], Math.floor(y0)), Math.min(rect[2], Math.ceil(x1)), Math.min(rect[3], Math.ceil(y1))]; return r[0] < r[2] && r[1] < r[3] ? r : null; }
  /* One triangle: A, B, C seen from the eye, with the place on the texture and the light of each. */
  tri(A, B, C, a, b, c, tex, rect, head = 110) {
    const bx = cross(B, C), cx_ = cross(C, A), ax = cross(A, B), det = dot(A, bx); if (Math.abs(det) < 1e-5) return;
    const k = 1 / det, solve = (i) => { const p = a[i] * k, q = b[i] * k, r = c[i] * k; return [bx[0] * p + cx_[0] * q + ax[0] * r, bx[1] * p + cx_[1] * q + ax[1] * r, bx[2] * p + cx_[2] * q + ax[2] * r]; };
    const w = [(bx[0] + cx_[0] + ax[0]) * k, (bx[1] + cx_[1] + ax[1]) * k, (bx[2] + cx_[2] + ax[2]) * k], U = solve(0), Q = solve(1), L = solve(2), g = 1 / this.focus, { lo, hi, cx, cy, focus } = this;
    const q = A[2] > NEAR && B[2] > NEAR && C[2] > NEAR ? [A, B, C] : this.clip([A, B, C]); if (q.length < 3) return; const xs = q.map((p) => cx + p[0] / p[2] * focus), ys = q.map((p) => cy - p[1] / p[2] * focus);
    let top = Infinity, low = -Infinity; for (const y of ys) { top = Math.min(top, y); low = Math.max(low, y); } const y0 = Math.max(rect[1], Math.ceil(top - .5)), y1 = Math.min(rect[3], Math.ceil(low - .5)); if (y0 >= y1) return;
    for (let y = y0; y < y1; y++) { lo[y] = 1e9; hi[y] = -1e9; }
    for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length; let xa = xs[i], ya = ys[i], xb = xs[j], yb = ys[j]; if (ya === yb) continue; if (ya > yb) [xa, ya, xb, yb] = [xb, yb, xa, ya]; const s = (xb - xa) / (yb - ya), e = Math.min(y1, Math.ceil(yb - .5)); for (let y = Math.max(y0, Math.ceil(ya - .5)); y < e; y++) { const x = xa + (y + .5 - ya) * s; if (x < lo[y]) lo[y] = x; if (x > hi[y]) hi[y] = x; } }
    this.tris++; const px = this.pic.px, zb = this.z, W = this.pic.w, dw = w[0] * g, du = U[0] * g, dq = Q[0] * g, dl = L[0] * g;
    for (let y = y0; y < y1; y++) {
      const xa = Math.max(rect[0], Math.ceil(lo[y] - .5)), xb = Math.min(rect[2], Math.ceil(hi[y] - .5)); if (xa >= xb) continue; const rx = (xa + .5 - cx) * g, ry = (cy - y - .5) * g;
      let iz = w[0] * rx + w[1] * ry + w[2], uz = U[0] * rx + U[1] * ry + U[2], vz = Q[0] * rx + Q[1] * ry + Q[2], lz = L[0] * rx + L[1] * ry + L[2];
      for (let i = y * W + xa, e = y * W + xb; i < e; i++) { if (iz > zb[i]) { const z = 1 / iz; let l = lz * z + Math.min(13, iz * head) | 0; l = l > 31 ? 31 : l < 0 ? 0 : l; zb[i] = iz; px[i] = LUT[l << 8 | tex[(vz * z & 63) << 6 | uz * z & 63]]; } iz += dw; uz += du; vz += dq; lz += dl; }
    }
  }
  sprite(s, p, size, light = 31, least = 1) {
    const e = this.eye(p); if (e[2] < .5) return; const iz = 1 / e[2], k = this.focus * iz, w = Math.max(least, size * k * s.w / Math.max(s.w, s.h)), h = Math.max(least, size * k * s.h / Math.max(s.w, s.h)), cx = this.cx + e[0] * k, cy = this.cy - e[1] * k, [l, t, r, b] = this.all, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2), x1 = Math.round(cx + w / 2), y1 = Math.round(cy + h / 2), W = this.pic.w, near = iz * 1.02;
    const step = Math.min(31, Math.max(0, light + Math.min(13, iz * 110) | 0)) << 8; for (let y = Math.max(t, y0); y < Math.min(b, y1); y++) { const j = Math.min(s.h - 1, (y + .5 - y0) / (y1 - y0) * s.h | 0) * s.w; for (let x = Math.max(l, x0); x < Math.min(r, x1); x++) { const c = s.p[j + Math.min(s.w - 1, (x + .5 - x0) / (x1 - x0) * s.w | 0)], i = y * W + x; if (c && near > this.z[i]) { this.pic.px[i] = LUT[step | c]; this.z[i] = near; } } }
  }
  /* A solid thing at p with its own axes. */
  solid(m, p, [r, u, f], size, light, scale = 14) {
    const place = (q) => add(add(add(p, r, q[0] * size), u, q[1] * size), f, q[2] * size), v = m.v.map((q) => this.eye(place(q))); if (v.every((q) => q[2] < NEAR)) return;
    for (const g of m.f) { const q = g.q.map((i) => v[i]), n = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = len(n); if (!l) continue; let k = dot(n, q[0]) / l / len(q[0]); if (!g.both) { const a = add(add(mul(r, g.n[0]), u, g.n[1]), f, g.n[2]); if (dot(a, sub(place(m.v[g.q[0]]), this.p)) > 0) continue; } k = Math.abs(k);
      const s = light * (.55 + .5 * k), e1 = sub(m.v[g.q[1]], m.v[g.q[0]]), e2 = sub(m.v[g.q.at(-1)], m.v[g.q[0]]), a = [0, 0, s], b = [len(e1) * scale, 0, s], d = [0, len(e2) * scale, s], T = TEX[g.tex]; if (g.q.length === 4) { const c = [b[0], d[1], s]; this.tri(q[0], q[1], q[2], a, b, c, T, this.all); this.tri(q[0], q[2], q[3], a, c, d, T, this.all); } else this.tri(q[0], q[1], q[2], a, b, d, T, this.all); }
  }

  /* ---- rooms ---- */
  /* The walls of a room cut into pieces, each corner with its light. Made when the room is first seen. */
  pieces(mine, id) {
    let set = this.sets.get(id); if (set) return set; const room = mine.rooms[id], look = LOOK[room.look]; set = [];
    SIDES.forEach((_, s) => {
      if (room.join[s] >= 0) return; const c = mine.side(id, s).map((i) => mine.v[i]), n = room.planes[s].n, kind = n[1] > .6 ? 1 : n[1] < -.6 ? 2 : 0, lava = room.name === "hot" && kind === 1, ax = [0, 1, 2].sort((a, b) => Math.abs(n[b]) - Math.abs(n[a]))[0], [i, j] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1];
      const nu = Math.max(1, Math.round(Math.max(len(sub(c[0], c[1])), len(sub(c[3], c[2]))) / 13)), nv = Math.max(1, Math.round(Math.max(len(sub(c[0], c[3])), len(sub(c[1], c[2]))) / 13)), flat = Math.abs(dot(sub(c[3], c[0]), n)) < .1, a = flat ? nu : 1, b = flat ? nv : 1;
      const at = (x, y) => { const p = lerp(lerp(c[0], c[1], x), lerp(c[3], c[2], x), y), k = room.size > 20 && !lava ? 3 : 4; return { p, u: p[i] * k, v: -p[j] * k, l: lava ? 31 : mine.light(p, id) * 27 }; }, tex = TEX[lava ? "lava" : look[kind]];
      for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) set.push({ q: [at(x / a, y / b), at((x + 1) / a, y / b), at((x + 1) / a, (y + 1) / b), at(x / a, (y + 1) / b)], n, tex });
    });
    for (const d of mine.decals) if (d.room === id) { const uv = [[0, 0], [63.9, 0], [63.9, 63.9], [0, 63.9]]; set.push({ q: d.p.map((p, i) => ({ p, u: uv[i][0], v: uv[i][1], l: 26 })), n: d.n, tex: TEX[d.tex] }); }
    this.sets.set(id, set); return set;
  }
  quad(q, tex, rect, glows) { const v = q.map((c) => this.eye(c.p)); if (v.every((p) => p[2] < NEAR)) return; const a = q.map((c) => { let l = c.l; for (const g of glows) { const x = c.p[0] - g.p[0], y = c.p[1] - g.p[1], z = c.p[2] - g.p[2], d = x * x + y * y + z * z; if (d < g.r * g.r) l += g.k * (1 - Math.sqrt(d) / g.r); } return [c.u, c.v, l]; }); this.tri(v[0], v[1], v[2], a[0], a[1], a[2], tex, rect); this.tri(v[0], v[2], v[3], a[0], a[2], a[3], tex, rect); }
  rooms(mine, start, glows) {
    this.pic.px.fill(0xff000000, 0, this.pic.w * HIGH); this.z.fill(0); this.tris = 0; const seen = new Map(), q = [[start, this.all, 0]];
    for (let turns = 0; q.length && turns < 260; turns++) {
      const [id, rect, deep] = q.shift(), was = seen.get(id); if (was && was.some((w) => w[0] <= rect[0] && w[1] <= rect[1] && w[2] >= rect[2] && w[3] >= rect[3])) continue; if (was) was.push(rect); else seen.set(id, [rect]);
      for (const p of this.pieces(mine, id)) if (dot(p.n, sub(p.q[0].p, this.p)) < 0) this.quad(p.q, p.tex, rect, glows);
      if (deep > 22) continue; const room = mine.rooms[id];
      for (let s = 0; s < 6; s++) if (room.join[s] >= 0) {
        const c = mine.side(id, s).map((i) => mine.v[i]), away = dot(room.planes[s].n, sub(c[0], this.p)) < .3; if (!away) continue; const r = this.span(c.map((p) => this.eye(p)), rect); if (!r && !(id === start && Math.abs(dot(room.planes[s].n, sub(this.p, room.planes[s].g))) < 1)) continue; const door = mine.doorAt(id, s), next = r ?? rect;
        if (door && door.open < 1) { const o = door.open, l = mine.light(mid(...c), id) * 27 + 3, up = [c[0], c[1], lerp(c[2], c[1], o), lerp(c[3], c[0], o)], uv = [[0, 64 * o], [63.9, 64 * o], [63.9, 63.9], [0, 63.9]]; this.quad(up.map((p, i) => ({ p, u: uv[i][0], v: uv[i][1], l })), TEX["door_" + door.pass], rect, glows); }
        if (!door || door.open > 0) q.push([room.join[s], next, deep + 1]);
      }
    }
    return seen;
  }
}
root.EYE = { Eye, TEX, SPRITE, MINER, MODEL, LUT, WIDE, HIGH, CX, CY, FOCUS };
if (typeof module !== "undefined") module.exports = root.EYE;
})(typeof window !== "undefined" ? window : globalThis);
