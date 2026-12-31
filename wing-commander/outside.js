// TERNLINE: what the pilot sees through the glass. Stars, a night side, ice, ships and lamps. All shapes are the tribute's own.
"use strict";
const OUTSIDE = ((S) => {
  const { C, col, dot, box, line, oval, grain } = S;
  const RAMP = {
    ice: ["#06070d", "#14161f", "#262a38", "#434a5c", "#6d7688", "#98a2b2", "#c6ced9", "#eef2f6"], tern: ["#0c1510", "#1c2c22", "#35493a", "#56694f", "#7f8f6b", "#a9b48b"], white: ["#2a2f3a", "#5a6270", "#99a1ab", "#dfe3e6"],
    glass: ["#04101e", "#0a2c4a", "#1a5e8a"], hull: ["#101015", "#24242b", "#3d3d45", "#5b5b62", "#7d7d82", "#a0a09f"], plate: ["#0c0c10", "#1b1b20", "#2e2e34", "#46464c", "#5e5e64", "#77777c"], green: ["#04140a", "#0b2f12", "#1b4f16", "#3a7a16", "#63b200"], rust: ["#1c0b05", "#3f1a0b", "#6b2f14", "#9a4a20"], wood: ["#1f0d04", "#43200b", "#6d3814", "#9a5522"], keys: ["#f0ead8"], black: ["#050505"], hot: ["#fff6c0"], amber: ["#ffb52e"], jet: ["#7f95ff"], red: ["#d6301c"], dark: ["#07070a"],
  };
  const R = Object.fromEntries(Object.entries(RAMP).map(([k, v]) => [k, v.map(col)]));

  /* A model from convex parts; every face is turned to look away from the middle of its part. */
  const model = (...parts) => {
    const m = { p: [], f: [] };
    for (const [pts, faces] of parts) {
      const at = m.p.length, mid = [0, 1, 2].map((i) => pts.reduce((s, q) => s + q[i], 0) / pts.length);
      for (const [ramp, ...f] of faces) { const [a, b, c] = f.map((i) => pts[i]), u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (n.reduce((s, v, i) => s + v * (a[i] - mid[i]), 0) < 0) f.reverse(); m.f.push([ramp, ...f.map((i) => i + at)]); }
      m.p.push(...pts);
    }
    return m;
  };
  /* Rings of points along z, joined. */
  const loft = (ramp, rings, front = ramp, back = ramp) => { const n = rings[0].length, faces = [[back, ...rings[0].keys()], [front, ...[...rings[0].keys()].map((i) => i + n * (rings.length - 1))]]; for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) faces.push([ramp, r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i]); return [rings.flat(), faces]; };
  const block = (ramp, x0, y0, z0, x1, y1, z1, o = {}) => [[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[o.back ?? ramp, 0, 1, 2, 3], [o.front ?? ramp, 4, 5, 6, 7], [ramp, 0, 1, 5, 4], [o.top ?? ramp, 3, 2, 6, 7], [ramp, 0, 3, 7, 4], [ramp, 1, 2, 6, 5]]];
  /* A flat plate: outline in x and z, with a height for each corner. */
  const plate = (ramp, pts, th = .25) => { const n = pts.length; return [[...pts, ...pts.map(([x, y, z]) => [x, y + th, z])], [[ramp, ...pts.keys()], [ramp, ...[...pts.keys()].map((i) => i + n)], ...pts.map((_, i) => [ramp, i, (i + 1) % n, (i + 1) % n + n, i + n])]]; };
  const six = (w, h, z, y = 0) => [[-w, y, z], [-w * .5, y - h, z], [w * .5, y - h, z], [w, y, z], [w * .5, y + h, z], [-w * .5, y + h, z]];
  const flip = (pts) => pts.map(([x, y, z]) => [-x, y, z]);

  const wing = [[1.2, 0, 3.4], [4.2, .9, 2], [9.6, -.2, -2.6], [10.2, -.4, -4.6], [6, .5, -3], [1.2, 0, -2.8]], tail = [[.5, .2, -4.4], [3.4, 1.4, -7], [2.8, 1.4, -7.8], [.5, .2, -6]], fin = [[0, .8, -2.6], [0, 3, -5.6], [0, 3, -6.6], [0, .8, -5.8]];
  const TERN = model(loft("tern", [six(.9, .7, -6), six(1.5, 1.1, -2), six(1.6, 1.2, 2), six(1, .8, 6), six(.3, .25, 9.4)], "white", "jet"), plate("tern", wing), plate("tern", flip(wing)), plate("white", [[9.4, -.1, -2.4], [9.7, -.1, -2.6], [10.3, -.3, -4.6], [9.8, -.2, -4.4]], .3), plate("white", flip([[9.4, -.1, -2.4], [9.7, -.1, -2.6], [10.3, -.3, -4.6], [9.8, -.2, -4.4]]), .3), plate("white", tail), plate("white", flip(tail)), [[...fin, ...fin.map(([, y, z]) => [.3, y, z])], [["tern", 0, 1, 2, 3], ["tern", 4, 5, 6, 7], ["tern", 0, 1, 5, 4], ["tern", 1, 2, 6, 5]]], loft("glass", [six(.9, .5, .6, 1.1), six(1, .8, 2.4, 1.1), six(.5, .4, 5, .9)]));
  const lights = (y, z, n, x0, step, ramp = "amber") => Array.from({ length: n }, (_, i) => block(ramp, x0 + i * step, y, z, x0 + i * step + 5, y + 4, z + 1));
  const HOME = model(
    block("hull", -300, -14, -80, 210, 40, 60), block("plate", -290, -46, -76, 200, -14, 54), block("hull", 210, -30, -60, 320, 22, 44), block("green", 262, -31, -61, 280, 23, 45), block("plate", -350, -34, -64, -300, 26, 40), block("rust", -372, -26, -56, -350, 16, -12), block("rust", -372, -26, -4, -350, 16, 34),
    block("plate", -150, 40, -60, 40, 66, 30), block("hull", -110, 66, -50, -60, 104, 0), block("rust", -20, 66, -40, 6, 118, -14), block("plate", 90, 40, -40, 170, 58, 30), block("green", -240, 40, -50, -190, 54, 20), block("plate", -230, 0, 58, -170, 26, 66), block("hull", 120, -40, 50, 190, -20, 62),
    block("hull", -92, -56, 60, 92, 52, 80), block("dark", -66, -36, 80, 66, 36, 81), block("hot", -72, -42, 80, -66, 42, 82), block("hot", 66, -42, 80, 72, 42, 82), block("hot", -66, 36, 80, 66, 42, 82), block("amber", -66, -42, 80, 66, -36, 82),
    ...lights(10, 60, 14, -286, 14), ...lights(-14, 60, 7, 102, 14), ...lights(84, 0, 3, -104, 15), ...lights(50, 30, 9, -140, 18));
  const LAMP = model(loft("hull", [six(5, 5, -5), six(8, 8, 0), six(5, 5, 5)]), block("hull", -1, 8, -1, 1, 24, 1), block("rust", -14, -1, -1, 14, 1, 1), block("white", -20, -4, -.5, -10, 4, .5), block("white", 10, -4, -.5, 20, 4, .5), block("hull", -1, -20, -1, 1, -8, 1));
  const BARGE = model(block("rust", -90, -14, -22, 80, 6, 22), block("hull", 80, -10, -14, 104, 2, 14), block("wood", -70, 6, -18, -30, 24, 18), block("hull", -24, 6, -18, 10, 20, 18), block("tern", 16, 6, -18, 50, 28, 18), block("white", 56, 6, -10, 74, 30, 10), ...lights(20, 10, 2, 58, 8));
  const PIANO = model(block("wood", -7, -5, -2.4, 7, 6, 2.4), block("wood", -7, -1, 2.4, 7, .4, 5), block("keys", -6, .4, 2.6, 6, .7, 4.8), ...[0, 1, 2, 3, 4, 5, 6].map((i) => block("black", -5.4 + i * 1.7, .7, 2.6, -4.6 + i * 1.7, 1, 3.8)), block("wood", -7, -5, 3.8, -6, -1, 4.8), block("wood", 6, -5, 3.8, 7, -1, 4.8));

  /* Ice: a lump of waves, seen at eight moments of its turn, made when first needed. */
  const lumps = new Map();
  const ice = (kind, turn, lit) => {
    const key = kind * 32 + turn * 2 + lit; let s = lumps.get(key); if (s) return s;
    const N = 44, a = turn / 8 * 6.283, w = Array.from({ length: 7 }, (_, i) => { const g = (k) => grain(kind * 31 + i, k); const f = 1.6 + i * 1.35; return [(g(1) - .5) * 2 * f, (g(2) - .5) * 2 * f, (g(3) - .5) * 2 * f, g(4) * 6.3, .23 / (1 + i * .55)]; });
    const size = (x, y, z) => { const c = Math.cos(a), k = Math.sin(a), X = x * c + z * k, Z = z * c - x * k; let r = .74; for (const [p, q, u, h, m] of w) r += m * Math.sin(X * p + y * q + Z * u + h); return r; };
    const deep = new Float32Array(N * N).fill(-9);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / N * 2.6 - 1.3, y = 1.3 - (j + .5) / N * 2.6, d = x * x + y * y; if (d > 1.69) continue; for (let z = 1.3; z > -.6; z -= .07) { const l = Math.sqrt(d + z * z) || .01; if (l <= size(x / l, y / l, z / l)) { deep[j * N + i] = z; break; } } }
    s = S.sprite(N, N, (q) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = deep[j * N + i]; if (z < -5) continue; const g = (v) => v < -5 ? z - .3 : v, dx = g(deep[j * N + Math.min(N - 1, i + 1)]) - g(deep[j * N + Math.max(0, i - 1)]), dy = g(deep[Math.max(0, j - 1) * N + i]) - g(deep[Math.min(N - 1, j + 1) * N + i]), n = Math.hypot(dx, dy, .16), l = (dx * .78 + dy * .46 + .16 * .24) / n; q.d[j * N + i] = R.ice[Math.max(0, Math.min(7, (l * .95 + .1 + (lit ? .3 : 0)) * 7 + grain(i + kind * 40, j) - .3 | 0))]; } });
    lumps.set(key, s); return s;
  };

  /* The sky: 240 stars, a bright cloud, and the night side of a world with one thin edge of day. */
  const STAR = Array.from({ length: 240 }, (_, i) => { const y = grain(i, 91) * 2 - 1, a = grain(i, 92) * 6.283, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r, i % 9 === 0 ? 2 : i % 3 ? 0 : 1]; });
  let cloud, world;
  const make = () => {
    const tones = ["#00003e", "#00009e", "#0008be", "#5257e8", "#a9adf6", "#f4f2fe"].map(col);
    cloud = S.sprite(56, 44, (q) => { for (let j = 0; j < 44; j++) for (let i = 0; i < 56; i++) { const x = (i - 28) / 26, y = (j - 22 + (i - 28) * .3) / 13, d = Math.hypot(x, y), v = 1.15 - d + .28 * Math.sin(x * 7 + y * 3) + .2 * Math.sin(y * 9 - x * 4) - grain(i, j) * .5; if (v > 0) q.d[j * 56 + i] = tones[Math.min(5, v * 6 | 0)]; } });
    const day = ["#03030f", "#07112c", "#0d2f5c", "#2b6ea0", "#9fd2ea", "#f2fbff"].map(col);
    world = S.sprite(150, 126, (q) => { for (let j = 0; j < 126; j++) for (let i = 0; i < 150; i++) { const x = (i - 75) / 74, y = (j - 63) / 62, d = x * x + y * y; if (d > 1) continue; const z = Math.sqrt(1 - d), l = -x * .74 - y * .5 - z * .5; q.d[j * 150 + i] = l > .02 ? day[Math.min(5, 1 + l * 11 + grain(i, j) * .9 | 0)] : grain(i, j) < .0016 && l < -.2 ? col("#c98a2a") : day[0]; } });
  };
  const glow = (x, y, r, tone, core = C.white) => { for (let j = Math.floor(-r); j <= r; j++) for (let i = Math.floor(-r * 1.2); i <= r * 1.2; i++) { const d = Math.hypot(i / 1.2, j) / r; if (d < 1 && grain(Math.round(x + i), Math.round(y + j)) < (1 - d) ** 1.6 * .9) dot(x + i, y + j, tone); } oval(x + .5, y + .5, Math.max(1, r * .28), Math.max(1, r * .24), core); };
  const far = (dir, s, w, h) => { const v = S.turn(...dir); if (v[2] > .2) { const [x, y] = S.spot(v); if (Math.abs(x - 160) < 160 + w && Math.abs(y - 60) < 70 + h) S.stamp(s, x, y, w, h); } };

  const sky = () => {
    if (!cloud) make(); box(0, 0, 320, 116, C.space);
    for (const [x, y, z, k] of STAR) { const v = S.turn(x, y, z); if (v[2] < .1) continue; const [a, b] = S.spot(v); if (a < 0 || a > 319 || b < 0 || b > 115) continue; if (k === 2) { const e = col("#0008be"); dot(a - 1, b, e); dot(a + 1, b, e); dot(a, b - 1, e); dot(a, b + 1, e); dot(a, b, C.white); } else dot(a, b, k ? col("#a9adf6") : col("#3d3f8c")); }
    far([-.55, .2, .8], cloud, 56, 44); far([.52, .12, .84], world, 150, 126);
  };

  const scene = (w, o = {}) => {
    const G = w.G, m = G.me, lit = G.t - G.flash < .5, bright = G.lamp ? 1 : 0, all = [];
    S.look(m.p, m.yaw + (o.shake?.[0] ?? 0), m.pitch + (o.shake?.[1] ?? 0)); sky();
    for (const r of G.rocks) { const v = S.see(r.p); if (v[2] > r.r * .6) all.push([v[2], () => { const [x, y] = S.spot(v), d = r.r * 2.7 / v[2] * S.FX; S.stamp(ice(r.kind, (r.turn * 1.3 | 0) % 8, lit && v[2] < 1700 || bright && v[2] < 1500 ? 1 : 0), x, y, d, d / 1.2); }]); }
    const put = (mesh, at, yaw, pitch, size, more, g = 0) => { const v = S.see(at); if (v[2] > -400) all.push([v[2], () => { S.solid(mesh, at, yaw, pitch, size, R, g); more?.(v[2] > 1 ? S.spot(v) : null, v[2]); }]); };
    const s = G.sis;
    if (!s.landed) put(TERN, s.p, Math.atan2(s.v[0], s.v[2]), Math.asin(Math.max(-1, Math.min(1, s.v[1]))), 2.5, (at, d) => { if (!at) return; const k = 2.5 / d * S.FX; if (d > 900) box(Math.round(at[0]), Math.round(at[1]), 2, 1, C.white); if (s.speed > 20 && !s.stopped && s.v[0] * Math.sin(m.yaw) + s.v[2] * Math.cos(m.yaw) > 0) { const back = S.see([s.p[0] - s.v[0] * 16, s.p[1] - s.v[1] * 16, s.p[2] - s.v[2] * 16]); if (back[2] > 1) { const [x, y] = S.spot(back); glow(x, y, Math.min(9, 1 + k * (.9 + s.speed / 300)), col("#0008be"), col("#a9adf6")); } } if (s.hurt && (o.blink || s.sees)) { box(Math.round(at[0]) - 1, Math.round(at[1] - k * 1.6), 1, 1, s.sees ? C.gold : C.red); } }, lit ? .42 : .16);
    const L = w.PLACES;
    put(LAMP, L.WICK.p, G.t * .2, 0, 1.6, (at, d) => { if (at && G.done.wick) glow(at[0], at[1] - 38 / d * S.FY, Math.max(3, Math.min(34, 9e3 / d)), C.gold, C.white); else if (at && G.wick) glow(at[0], at[1] - 38 / d * S.FY, 1 + G.wick * 1.5, col("#a86a10"), C.gold); });
    put(LAMP, L.TALLOW.p, G.t * .2, 0, 1.6, (at, d) => at && glow(at[0], at[1], Math.max(2, 6e3 / d), C.gold)); put(LAMP, L.EMBER.p, G.t * .2, 0, 1.6, (at, d) => at && glow(at[0], at[1] - 38 / d * S.FY, Math.max(2, Math.min(34, 9e3 / d)), col("#ff8c1a"), C.gold));
    if (G.barge) put(BARGE, G.barge, .7, 0, 1.5, (at, d) => at && G.lamp && glow(at[0], at[1] - 50 / d * S.FY, Math.max(4, Math.min(40, 2.4e4 / d)), col("#fff0a0"), C.white));
    if (G.piano && !G.found) put(PIANO, G.piano, G.t * .3, Math.sin(G.t * .23) * .6, 2.4, null, lit ? .3 : .08);
    const yaw = G.from ? Math.atan2(G.from[0], G.from[2]) : Math.atan2(m.p[0], m.p[2]);
    if (G.phase !== "launch" && !(G.phase === "wick" && Math.hypot(...m.p) < 200)) put(HOME, L.MANTELPIECE.p, yaw, 0, 1, (at, d) => { if (at && d > 700) box(Math.round(at[0] - 85 / d * 200), Math.round(at[1] - 108 / d * 166), 1, 1, o.blink ? C.red : C.dim); });
    /* Two rows of lamps that lead to the door, when the deck knows. */
    if (G.phase === "deck" && G.told) for (let i = 1; i < 9; i++) for (const e of [-1, 1]) { const z = 80 + i * 170, x = e * (58 + i * 3), p = [Math.sin(yaw) * z + Math.cos(yaw) * x, -40, Math.cos(yaw) * z - Math.sin(yaw) * x], v = S.see(p); if (v[2] > 5) all.push([v[2], () => { const [a, b] = S.spot(v); glow(a, b, Math.min(7, 1.2 + 400 / v[2]), C.gold, C.white); }]); }
    all.sort((a, b) => b[0] - a[0]); for (const [, draw] of all) draw();
    /* The lamp of the TERN-4: two beams that meet in the sight. */
    const age = G.t - G.flash; if (age < .22) { const c = col("#fff6c0"), n = age < .1 ? .55 : .28; for (const e of [-1, 1]) S.poly([160 + e * 96, 112, 160 + e * 78, 116, 160 - e * 1, 64, 160 + e * 1, 61], (x, y) => grain(x + 7, y) < n ? c : S.buf[y * 320 + x]); glow(160, 62, 10 - age * 30, c); }
  };
  return { scene, sky, ice, glow, TERN, HOME, LAMP, BARGE, PIANO, R };
})(typeof module === "object" ? require("./screen.js") : SCREEN);
if (typeof module === "object") module.exports = OUTSIDE;
