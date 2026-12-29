"use strict";
/* Nerea Pons: one skin around a few round bones, found with surface nets, and the bones that move it. No page.
   Rest: she stands at 0,0,0 and looks to +z, arms a little away. A vertex adds to Solid's: two bones and the part of the first,
   and its rest place, so that the shader can draw seams, straps and a face to the pixel. */
if (typeof importScripts === "function") importScripts("solid.js", "pictures.js", "station.js"); // in a worker, which makes all the solids
const Body = (() => {
  const { V, M } = typeof module === "object" ? require("./solid.js") : Solid;

  /* bone: [parent, joint] */
  const ARM = [.19, 1.43, -.01], down = [Math.sin(.62), -Math.cos(.62), 0], along = (p, d, l) => V.add(p, V.mul(d, l));
  const ELB = along(ARM, down, .29), WRI = along(ELB, down, .26), HIP = [.095, .95, 0], KNE = [.125, .52, .01], ANK = [.14, .1, -.015];
  const flip = (p) => [-p[0], p[1], p[2]];
  const BONES = [[-1, [0, 1, 0]], [0, [0, 1.12, 0]], [1, [0, 1.5, 0]], [1, ARM], [3, ELB], [4, WRI], [1, flip(ARM)], [6, flip(ELB)], [7, flip(WRI)], [0, HIP], [9, KNE], [10, ANK], [0, flip(HIP)], [12, flip(KNE)], [13, flip(ANK)]];
  const NAMES = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, handL: 5, armR: 6, foreR: 7, handR: 8, thighL: 9, shinL: 10, footL: 11, thighR: 12, shinR: 13, footR: 14 };

  /* parts: 0 suit, 1 glove, 2 boot, 3 collar, 4 skin, 5 hair, 6 headset */
  const COLOURS = [[.90, .30, .085], [.84, .27, .075], [.07, .07, .075], [.09, .1, .13], [.80, .56, .44], [.115, .066, .042], [.12, .12, .13]];
  const prims = { body: [], head: [], hand: [] };
  const cone = (set, bone, part, a, b, ra, rb, soft = .035, flat = 1) => { prims[set].push({ bone, part, a, b, ra, rb, soft, flat }); };
  const both = (work) => { work((p) => p, 0); work(flip, 1); };
  cone("body", 1, 0, [-.03, 1.14, 0], [.0, 1.36, .0], .158, .165, .06, .8); cone("body", 0, 0, [0, 1.0, -.005], [0, 1.12, 0], .158, .158, .06, .84);
  cone("body", 1, 0, [-.12, 1.41, -.01], [.12, 1.41, -.01], .088, .088, .06); cone("body", 1, 0, [-.06, 1.27, .035], [.06, 1.27, .035], .095, .095, .08); cone("body", 1, 0, [0, 1.42, -.03], [0, 1.33, -.09], .09, .1, .05);
  both((s, i) => {
    const b = i * 3, l = i * 3 + 9;
    cone("body", 3 + b, 0, s(ARM), s(ELB), .080, .070, .045); cone("body", 4 + b, 0, s(ELB), s(along(ELB, down, .215)), .069, .056, .03);
    cone("body", l, 0, s([.088, .93, -.005]), s(KNE), .102, .088, .05); cone("body", l + 1, 0, s(KNE), s([.137, .2, -.01]), .087, .078, .035);
    cone("body", l + 1, 2, s([.138, .2, -.012]), s(ANK), .06, .058, .008); cone("body", l + 2, 2, s([.14, .055, -.045]), s([.15, .042, .115]), .05, .04, .03);
  });
  cone("body", 1, 3, [0, 1.485, -.005], [0, 1.515, .002], .085, .078, .012);
  both((s) => { cone("body", 1, 3, s([.055, 1.478, -.055]), s([.088, 1.462, .02]), .032, .034, .02); cone("body", 1, 3, s([.088, 1.462, .02]), s([.03, 1.425, .098]), .034, .03, .02); }); cone("body", 1, 3, [-.055, 1.478, -.06], [.055, 1.478, -.06], .033, .033, .02);
  cone("body", 2, 4, [0, 1.48, -.01], [0, 1.58, .0], .05, .05, .01);
  // head
  cone("head", 2, 4, [0, 1.475, -.012], [0, 1.57, -.002], .048, .05, .02); cone("head", 2, 4, [0, 1.665, -.012], [0, 1.668, .012], .083, .078, .03); cone("head", 2, 4, [0, 1.575, .046], [0, 1.6, .03], .037, .056, .035);
  cone("head", 2, 4, [0, 1.652, .083], [0, 1.622, .1], .0085, .0125, .016); cone("head", 2, 4, [-.03, 1.622, .062], [.03, 1.622, .062], .024, .024, .025); cone("head", 2, 4, [-.011, 1.587, .083], [.011, 1.587, .083], .0085, .0085, .012);
  cone("head", 2, 5, [0, 1.686, -.03], [0, 1.694, .010], .090, .083, .012); cone("head", 2, 5, [0, 1.62, -.05], [0, 1.69, -.05], .072, .085, .02); cone("head", 2, 5, [0, 1.64, -.135], [0, 1.655, -.14], .038, .036, .012);
  both((s) => { cone("head", 2, 4, s([.084, 1.63, -.005]), s([.087, 1.655, -.01]), .012, .014, .006); cone("head", 2, 5, s([.062, 1.705, .045]), s([.080, 1.632, .018]), .022, .009, .012); });
  // left hand, fingers along the arm
  { const F = (a, z, o = 0) => [WRI[0] + down[0] * a - o * down[1], WRI[1] + down[1] * a + o * down[0], WRI[2] + z]; // a along the arm, z across the fingers, o out of the palm
    cone("hand", 5, 1, F(-.045, 0), F(.0, 0), .037, .032, .01); cone("hand", 5, 1, F(.025, .012), F(.075, .018), .024, .022, .02); cone("hand", 5, 1, F(.025, -.012), F(.075, -.016), .024, .021, .02);
    for (const [z, l] of [[.031, .05], [.011, .06], [-.01, .055], [-.03, .042]]) { cone("hand", 5, 1, F(.08, z), F(.08 + l * .55, z * 1.05, -.006), .0125, .012, .006); cone("hand", 5, 1, F(.08 + l * .55, z * 1.05, -.006), F(.08 + l, z * 1.05, -.022), .012, .0105, .006); }
    cone("hand", 5, 1, F(.02, .03), F(.055, .058, -.012), .016, .0135, .012); cone("hand", 5, 1, F(.055, .058, -.012), F(.082, .062, -.026), .0135, .011, .006); }

  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), L = (p, q, t) => p + (q - p) * t; const e = (k) => L(L(hash(X, Y, Z + k), hash(X + 1, Y, Z + k), a), L(hash(X, Y + 1, Z + k), hash(X + 1, Y + 1, Z + k), a), b); return L(e(0), e(1), c); };

  function near(p, q) { // distance to a round cone, roughly; flat squeezes z
    const a = q.a, k = q.flat, bx = q.b[0] - a[0], by = q.b[1] - a[1], bz = (q.b[2] - a[2]) / k, px = p[0] - a[0], py = p[1] - a[1], pz = (p[2] - a[2]) / k;
    let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const x = px - bx * t, y = py - by * t, z = pz - bz * t;
    return Math.sqrt(x * x + y * y + z * z) - (q.ra + (q.rb - q.ra) * t);
  }
  /* cloth: broad folds, and rings of them at elbows, knees and waist */
  const JOINTS = [[ELB, down, .1], [flip(ELB), flip(down), .1], [KNE, [0, 1, 0], .12], [flip(KNE), [0, 1, 0], .12], [[.1, .9, 0], [0, 1, 0], .09], [[-.1, .9, 0], [0, 1, 0], .09], [[0, 1.13, 0], [0, 1, 0], .1], [[.14, .24, 0], [0, 1, 0], .07], [[-.14, .24, 0], [0, 1, 0], .07], [along(ELB, down, .2), down, .06], [flip(along(ELB, down, .2)), flip(down), .06]];
  function cloth(p) {
    let f = (noise(p[0] * 9, p[1] * 7, p[2] * 9) - .5) * .042 + (noise(p[0] * 22 + 7, p[1] * 15, p[2] * 22) - .5) * .022 - Math.abs(noise(p[0] * 13 + 3, p[1] * 11 + p[0] * 9, p[2] * 13) - .5) * .02;
    for (const [c, d, r] of JOINTS) { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], l = Math.sqrt(x * x + y * y + z * z); if (l < r * 1.5) f += Math.sin((x * d[0] + y * d[1] + z * d[2]) * 210 + noise(p[0] * 14, p[1] * 5, p[2] * 14) * 9) * .009 * Math.exp(-((l / r) ** 2) * 1.6); }
    return f;
  }
  function field(set) {
    return (p, want, list = prims[set]) => {
      let d = 9, best = 9, part = 0, bone = 0;
      for (const q of list) {
        const e = near(p, q); if (e < best) { best = e; part = q.part; bone = q.bone; }
        const k = q.soft, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25;
      }
      if (want) return [part, bone];
      return set === "body" && part === 0 && d > -.04 && d < .04 ? d + cloth(p) : d;
    };
  }

  /* surface nets: one vertex in every cell that the skin crosses */
  function skin(set, lo, hi, cell) {
    const f = field(set), n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / cell) + 1), [nx, ny, nz] = n, g = new Float32Array(nx * ny * nz).fill(1), B = 4;
    const P = (x, y, z) => [lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell], id = (x, y, z) => x + nx * (y + ny * z);
    const lists = new Map(), reach = cell * 2.7, block = (x, y, z) => (x >> 2) + 1000 * ((y >> 2) + 1000 * (z >> 2));
    for (let z = 0; z < nz; z += B) for (let y = 0; y < ny; y += B) for (let x = 0; x < nx; x += B) { // far blocks are skipped whole, and near ones ask only the bones around
      const m = P(x + 1.5, y + 1.5, z + 1.5), all = prims[set].map((q) => near(m, q)), low = Math.min(...all), out = low > reach + .035, X = Math.min(x + B, nx), Y = Math.min(y + B, ny), Z = Math.min(z + B, nz);
      if (out || low < -reach - .06) { if (!out) for (let c = z; c < Z; c++) for (let b = y; b < Y; b++) g.fill(-1, id(x, b, c), id(X, b, c)); continue; }
      const list = prims[set].filter((q, i) => all[i] < low + reach * 2 + q.soft + .02); lists.set(block(x, y, z), list);
      for (let c = z; c < Z; c++) for (let b = y; b < Y; b++) for (let a = x; a < X; a++) g[id(a, b, c)] = f(P(a, b, c), false, list);
    }
    const at = new Int32Array(g.length).fill(-1), pts = [], tris = [], asks = [];
    for (let z = 0; z + 1 < nz; z++) for (let y = 0; y + 1 < ny; y++) for (let x = 0; x + 1 < nx; x++) {
      const k = id(x, y, z), a = g[k] < 0; if (a === g[k + 1] < 0 && a === g[k + nx] < 0 && a === g[k + nx + 1] < 0 && a === g[k + nx * ny] < 0 && a === g[k + nx * ny + 1] < 0 && a === g[k + nx * ny + nx] < 0 && a === g[k + nx * ny + nx + 1] < 0) continue;
      let s = [0, 0, 0], c = 0; const v = (i) => g[id(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))];
      for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { const p = v(i), q = v(i | b); if (p < 0 !== q < 0) { const t = p / (p - q), o = [i & 1, i >> 1 & 1, i >> 2]; o[b >> 1] += t; s = V.add(s, o); c++; } }
      if (c) { at[id(x, y, z)] = pts.length; pts.push(P(x + s[0] / c, y + s[1] / c, z + s[2] / c)); asks.push(lists.get(block(x, y, z)) ?? prims[set]); }
    }
    for (let z = 1; z + 1 < nz; z++) for (let y = 1; y + 1 < ny; y++) for (let x = 1; x + 1 < nx; x++) {
      const a = g[id(x, y, z)] < 0;
      for (const [dx, dy, dz, u, v] of [[1, 0, 0, [0, 1, 0], [0, 0, 1]], [0, 1, 0, [0, 0, 1], [1, 0, 0]], [0, 0, 1, [1, 0, 0], [0, 1, 0]]]) {
        const b = g[id(x + dx, y + dy, z + dz)] < 0; if (a === b) continue;
        const c = (i, j) => at[id(x - u[0] * i - v[0] * j, y - u[1] * i - v[1] * j, z - u[2] * i - v[2] * j)], q = [c(1, 1), c(0, 1), c(0, 0), c(1, 0)];
        if (q.includes(-1)) continue;
        a ? tris.push(q[0], q[1], q[2], q[0], q[2], q[3]) : tris.push(q[0], q[2], q[1], q[0], q[3], q[2]);
      }
    }
    return { f, pts, tris, asks };
  }

  /* the bones that may move a place whose nearest part belongs to bone i, and how thick each is */
  const kin = BONES.map((_, i) => i < 2 ? [0, 1, 2, 3, 6, 9, 12] : i === 2 ? [1, 2] : i < 9 ? [1, ...[0, 1, 2].map((k) => k + (i < 6 ? 3 : 6))] : [0, ...[0, 1, 2].map((k) => k + (i < 12 ? 9 : 12))]), THICK = [.16, .17, .1, .08, .065, .05, .08, .065, .05, .11, .085, .06, .11, .085, .06];
  const END = BONES.map(([, j], i) => { const c = BONES.find(([p]) => p === i); return i === 2 ? [0, 1.75, 0] : i === 5 || i === 8 ? along(j, i === 5 ? down : flip(down), .12) : i === 11 || i === 14 ? V.add(j, [0, -.05, .12]) : i === 0 ? [0, 1.12, 0] : i === 1 ? [0, 1.45, 0] : c[1]; });
  const toBone = (p, i) => near(p, { a: BONES[i][1], b: END[i], ra: 0, rb: 0, flat: 1 });

  function build() {
    const v = [], c = [], b = [], idx = [], HAND = [0, 1, 2].map((k) => [WRI[k] - .17, WRI[k] + .17]);
    const take = ({ f, pts, tris, asks }, mirror) => {
      const from = v.length / 8, e = .004;
      pts.forEach((p, i) => {
        const g = (x, y, z) => f([p[0] + x * e, p[1] + y * e, p[2] + z * e], false, asks[i]), A = g(1, -1, -1), B = g(-1, -1, 1), C = g(-1, 1, -1), D = g(1, 1, 1), n = V.unit([A - B - C + D, C - A - B + D, B - A - C + D]);
        const [part] = f(p, true, asks[i]); const q = mirror ? flip(p) : p;
        const bone = mirror ? 8 : f(p, true, asks[i])[1], two = kin[bone].map((i) => [toBone(q, i) / THICK[i], i]).sort((x, y) => x[0] - y[0]), k = two[2] ? Math.min(1, (two[2][0] - two[1][0]) / .35) : 1, w = 1 - k * two[0][0] ** 4 / (two[0][0] ** 4 + two[1][0] ** 4 + 1e-6);
        v.push(...q, ...(mirror ? flip(n) : n), q[0], q[1]); c.push(...COLOURS[part].map((x) => x * 255), 255, 0, (part === 2 ? .45 : part === 5 ? .42 : part === 4 ? .32 : .2) * 255, 0, 0);
        b.push(two[0][1], two[1][1], Math.round(w * 255), part);
      });
      for (let i = 0; i < tris.length; i += 3) mirror ? idx.push(from + tris[i], from + tris[i + 2], from + tris[i + 1]) : idx.push(from + tris[i], from + tris[i + 1], from + tris[i + 2]);
    };
    take(skin("body", [-.75, -.03, -.24], [.75, 1.6, .24], .0135)); take(skin("head", [-.13, 1.45, -.2], [.13, 1.82, .14], .0062));
    const hand = skin("hand", HAND.map((h) => h[0]), HAND.map((h) => h[1]), .0062); take(hand); take(hand, true);
    return { v, c, b, i: idx };
  }

  /* bones for a pose: { name: [x, y, z] } turns in radians, z then y then x; the whole of her stands at `root` */
  function pose(p, root = M.one()) {
    const out = [], turn = Object.fromEntries(Object.entries(p).filter(([k]) => k in NAMES).map(([k, v]) => [NAMES[k], v]));
    BONES.forEach(([parent, j], i) => {
      const [x, y, z] = turn[i] ?? [0, 0, 0], local = M.mul(M.move(...j), M.rz(z), M.ry(y), M.rx(x), M.move(-j[0], -j[1], -j[2]));
      out.push(M.mul(parent < 0 ? root : out[parent], local));
    });
    return out;
  }
  const blend = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = V.mix(a[k] ?? [0, 0, 0], b[k] ?? [0, 0, 0], t); return o; };

  /* she and the whole station, as WebGL takes them */
  const typed = (m) => ({ v: new Float32Array(m.v), c: new Uint8Array(m.c), i: new Uint32Array(m.i), b: m.b ? new Uint8Array(m.b) : null });
  const solids = () => Object.fromEntries([...Object.entries(Station.build()), ["body", build()]].map(([k, m]) => [k, typed(m)]));

  return { build, solids, pose, blend, NAMES, BONES };
})();
if (typeof module === "object") module.exports = Body;
else if (typeof importScripts === "function") { for (const [name, m] of Object.entries(Body.solids())) postMessage({ name, m }, [m.v.buffer, m.c.buffer, m.i.buffer]); postMessage({ done: true }); }
