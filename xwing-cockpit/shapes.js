"use strict";
/* The things outside, as flat shapes: the tug, the strays, five marks, the piers and the lighthouse. All our own.
   A colour with a fourth number shines by itself. A model is a list of parts; a part is convex and has corners v and faces f: { i: corners, c: colour, n: normal }. */
(() => {
const part = (v, faces, c) => ({
  v, mid: v.reduce((a, q) => [a[0] + q[0] / v.length, a[1] + q[1] / v.length, a[2] + q[2] / v.length], [0, 0, 0]), c,
  f: faces.map(([i, col, plain]) => {
    const [a, b, d] = i.map((k) => v[k]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    return { i, c: col ?? c, n: n.map((x) => x / l), plain };
  }),
});
/* Every face must look away from the middle of its part. */
const right = (p) => { for (const f of p.f) { const a = p.v[f.i[0]]; if (f.n[0] * (a[0] - p.mid[0]) + f.n[1] * (a[1] - p.mid[1]) + f.n[2] * (a[2] - p.mid[2]) < 0) { f.i = [...f.i].reverse(); f.n = f.n.map((x) => -x); } } return p; };
const box = (x, y, z, w, h, d, c) => right(part([-1, 1].flatMap((k) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2, y + j * h / 2, z + k * d / 2])), [[[0, 1, 2, 3]], [[4, 5, 6, 7]], [[0, 1, 5, 4]], [[2, 3, 7, 6]], [[1, 2, 6, 5]], [[3, 0, 4, 7]]], c));
/* Rings of n corners round an axis (0 across, 1 up, 2 ahead); each ring is [place on the axis, radius]. A radius of 0 is a point. */
const turned = (n, axis, rings, c, at = [0, 0, 0], colours = []) => {
  const v = [], ids = rings.map(([p, r]) => { const count = r ? n : 1; return Array.from({ length: count }, (_, k) => { const a = (k + .5) / n * 2 * Math.PI, q = [Math.cos(a) * r, Math.sin(a) * r], out = axis === 0 ? [p, q[0], q[1]] : axis === 1 ? [q[0], p, q[1]] : [q[0], q[1], p]; v.push(out.map((x, i) => x + at[i])); return v.length - 1; }); });
  const f = [];
  for (let i = 0; i + 1 < ids.length; i++) for (let k = 0; k < n; k++) { const a = ids[i], b = ids[i + 1], l = (k + 1) % n; f.push([a.length === 1 ? [a[0], b[k], b[l]] : b.length === 1 ? [a[k], a[l], b[0]] : [a[k], a[l], b[l], b[k]], colours[i]]); }
  for (const e of [ids[0], ids.at(-1)]) if (e.length > 1) f.push([e, colours[ids.length]]);
  return right(part(v, f, c));
};

const GREY = [150, 150, 160], DARK = [84, 86, 104], PALE = [214, 214, 206], OCHRE = [206, 150, 62], RUST = [150, 66, 40], BLUE = [70, 104, 168], TIN = [118, 128, 138];
/* Nose to +z. A round little boat with a deck house, a net frame and a drum on each side. */
const tug = [
  turned(8, 2, [[-26, 8], [-20, 15], [10, 16], [24, 10], [30, 4]], OCHRE, [0, 0, 0], [DARK, OCHRE, PALE, PALE]),
  turned(6, 2, [[-34, 10], [-26, 6]], DARK),
  box(0, 18, 6, 14, 10, 16, PALE), box(0, 20, 15, 11, 4, 2.4, BLUE), box(0, 25, -14, 3, 22, 3, RUST), box(0, 35, -8, 3, 3, 15, RUST),
  ...[-1, 1].map((s) => turned(6, 2, [[-14, 6], [12, 6]], TIN, [s * 22, -5, -2])), ...[-1, 1].map((s) => box(s * 15, -4, -2, 9, 3, 8, DARK)),
];
/* A stray: a lamp between four sails, like the head of a seed. */
const stray = [turned(5, 1, [[-9, 0], [0, 8], [9, 0]], [196, 190, 120]), ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => box(x * 17, 0, z * 17, x ? 18 : 3, 5, z ? 18 : 3, TIN)), ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => box(x * 28, 4, z * 28, x ? 3 : 18, 18, z ? 3 : 18, GREY))];
/* The marks: one post, five heads. */
const post = [turned(6, 1, [[-34, 0], [-22, 15], [-14, 15], [-8, 4]], TIN, [0, 0, 0], [DARK, RUST, TIN]), turned(5, 1, [[-10, 3], [12, 3]], GREY)];
const heads = {
  candle: [turned(6, 1, [[12, 7], [32, 7]], PALE), turned(5, 1, [[33, 3], [38, 5], [48, 0]], OCHRE)],
  dice: [box(0, 24, 0, 22, 22, 22, PALE), box(0, 24, 0, 8, 23, 23.5, RUST)],
  hourglass: [turned(6, 1, [[12, 13], [27, 1.5]], OCHRE), turned(6, 1, [[27, 1.5], [42, 13]], OCHRE)],
  plumb: [turned(6, 1, [[10, 0], [34, 14], [40, 14]], BLUE), turned(4, 1, [[40, 3], [48, 3]], GREY)],
  anvil: [box(0, 14, 0, 18, 6, 14, DARK), box(0, 21, 0, 9, 9, 9, DARK), box(3, 30, 0, 38, 9, 15, TIN)],
};
/* The lighthouse, 330 m high, with two landing plates. */
const light = [
  turned(8, 1, [[-150, 62], [-120, 74], [-90, 54]], DARK, [0, 0, 0], [DARK, TIN]), turned(8, 1, [[-90, 40], [0, 32], [90, 25]], PALE, [0, 0, 0], [PALE, RUST]), turned(8, 1, [[90, 46], [100, 46]], TIN),
  turned(8, 1, [[100, 20], [132, 20]], [250, 220, 110, 1]), turned(8, 1, [[132, 30], [142, 26], [168, 0]], RUST),
  box(0, -60, -120, 90, 8, 150, GREY), box(0, -30, 110, 70, 8, 120, GREY), box(34, -40, -170, 12, 34, 30, OCHRE), box(-30, -48, -100, 16, 16, 40, BLUE),
];
/* A pier: a slab whose two large faces are laid with plates in slightly different greys. */
const pier = (w, h, d, seed) => {
  const p = box(0, 0, 0, w, h, d, [186, 194, 184]), plates = [], nx = Math.max(2, Math.round(w / 90)), nz = Math.max(2, Math.round(d / 90)); let s = seed;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, v = p.v, f = p.f.filter((k) => Math.abs(k.n[1]) < .5);
  for (const y of [-1, 1]) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const x0 = (i / nx - .5) * w, x1 = ((i + 1) / nx - .5) * w, z0 = (k / nz - .5) * d, z1 = ((k + 1) / nz - .5) * d, n = v.length, q = .62 + rnd() * .38, dark = rnd() < .12;
    v.push([x0, y * h / 2, z0], [x1, y * h / 2, z0], [x1, y * h / 2, z1], [x0, y * h / 2, z1]);
    f.push({ i: [n, n + 1, n + 2, n + 3], c: dark ? DARK : [196 * q, 204 * q, 194 * q], n: [0, y, 0] });
  }
  p.f = f; return [p];
};
const API = { tug, stray, light, pier, mark: Object.fromEntries(Object.entries(heads).map(([k, h]) => [k, [...post, ...h]])) };
if (typeof module === "object") module.exports = API; else window.SHAPES = API;
})();
