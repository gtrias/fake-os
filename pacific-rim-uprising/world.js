"use strict";
/* What is outside: a grey sea, a harbour, a lighthouse, a gate, and the two hands of the machine. And the cabin with its two people.
   Plain WebGL, all shapes made here. Metres; x right, y up, −z ahead. */
const WORLD = (() => {
  const { sin, cos, PI, hypot, atan2, sqrt } = Math, RAD = PI / 180, { clamp, mixed, ease } = typeof CREW === "undefined" ? require("./crew.js") : CREW;
  /* ---- numbers in threes and sixteens ---- */
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const n = hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }, lerp = (a, b, t) => a.map((v, i) => mixed(v, b[i], t));
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const frame = (X, Y, Z, P) => [...X, 0, ...Y, 0, ...Z, 0, ...P, 1], move = (p) => frame([1, 0, 0], [0, 1, 0], [0, 0, 1], p), size = (x, y, z) => frame([x, 0, 0], [0, y, 0], [0, 0, z], [0, 0, 0]), turnZ = (a) => frame([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [0, 0, 0]), turnY = (a) => frame([cos(a), 0, -sin(a)], [0, 1, 0], [sin(a), 0, cos(a)], [0, 0, 0]);
  const at = (m, p) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]), SAME = move([0, 0, 0]);
  /* from a to b, with its own y along the way */
  const between = (a, b, w, d = w) => { const Y = unit(sub(b, a)), X = unit(cross(Math.abs(Y[1]) > .95 ? [0, 0, 1] : [0, 1, 0], Y)), Z = cross(X, Y), n = hypot(...sub(b, a)); return frame(X.map((v) => v * w), Y.map((v) => v * n), Z.map((v) => v * d), a); };

  /* ---- shapes: seven numbers a corner, place, normal, matter ---- */
  const shape = () => {
    const v = [], tri = (a, b, c, m) => { const n = unit(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) v.push(...p, ...n, m); }, quad = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
    const o = { v, tri, quad,
      box(x, y, z, w, h, d, m, spin = 0, top = 1) { const c = cos(spin), s = sin(spin), P = (i, j, k) => { const f = j > 0 ? top : 1, a = i * w / 2 * f, b = k * d / 2 * f; return [x + a * c + b * s, y + j * h / 2, z - a * s + b * c]; }; for (const [a, b, e, f] of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]) quad(P(...a), P(...b), P(...e), P(...f), m); return o; },
      roof(x, y, z, w, h, d, m, spin = 0) { const c = cos(spin), s = sin(spin), P = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], W = w / 2 + .5, D = d / 2 + .5; quad(P(-W, 0, D), P(W, 0, D), P(W, h, 0), P(-W, h, 0), m); quad(P(W, 0, -D), P(-W, 0, -D), P(-W, h, 0), P(W, h, 0), m); tri(P(W, 0, D), P(W, 0, -D), P(W, h, 0), m); tri(P(-W, 0, -D), P(-W, 0, D), P(-W, h, 0), m); return o; },
      /* a turned body along y: list of [height, radius, matter of the part above] */
      turned(x, z, rings, n = 20) { for (let i = 0; i < rings.length - 1; i++) { const [y0, r0, m] = rings[i], [y1, r1] = rings[i + 1]; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, p = (r, t, y) => [x + r * sin(t), y, z + r * cos(t)], N = (t) => { const s = (r0 - r1) / (hypot(r0 - r1, y1 - y0) || 1), q = sqrt(1 - s * s); return [sin(t) * q, s, cos(t) * q]; }, c = [[p(r0, a, y0), N(a)], [p(r0, b, y0), N(b)], [p(r1, b, y1), N(b)], [p(r1, a, y1), N(a)]]; for (const j of [0, 1, 2, 0, 2, 3]) v.push(...c[j][0], ...c[j][1], m); } } return o; },
    }; return o;
  };
  const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const M = { rock: 0, wall: 1, house: 2, roof: 3, steel: 4, tower: 5, band: 6, lamp: 7, gate: 8, buoy: 9, wood: 10, sea: 11, dark: 12, green: 13, panel: 20, light: 21, stripe: 22, suit: 23, plate: 24, helmet: 25, glass: 26, floor: 27, grate: 28, warm: 29 };
  const GATE = [190, 8, -60], LEAF = 31, OPEN = 80 * RAD, STAND = [0, 62, 88], AT_GATE = [190, 62, 46], BASE = [0, 11, 0], GRIP = 30, TILT = 62 * RAD;

  const harbour = () => {
    const o = shape(), r = random(77), rock = (x, z, w, h) => { const n = 9, ring = (f, y) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, q = w * f * (.75 + r() * .5); return [x + q * cos(a), y + (r() - .5) * h * .25, z - q * sin(a)]; }), A = ring(1.25, -6), B = ring(.95, h * .45), C = ring(.5, h); for (let i = 0; i < n; i++) { const j = (i + 1) % n; o.quad(A[i], A[j], B[j], B[i], M.rock); o.quad(B[i], B[j], C[j], C[i], M.rock); o.tri(C[i], C[j], [x, h * 1.04, z], M.rock); } };
    for (const [x, z, w, h] of [[0, 0, 24, 9], [-17, 8, 15, 7], [18, 4, 14, 6], [-44, 2, 13, 13], [-62, -8, 12, 8], [30, 16, 8, 4], [-30, 18, 8, 4], [6, 22, 9, 4]]) rock(x, z, w, h);
    o.turned(0, 0, [[2, 15, M.wall], [9, 14, M.wall], [9, 11, M.wall], [11.5, 10.5, M.wall], [11.5, 0, M.wall]], 14);
    /* the sea wall, with the two posts of the gate */
    o.box(-160, 3, -60, 630, 16, 9, M.wall).box(-160, 12, -57, 630, 2, 1.4, M.wall).box(400, 3, -60, 340, 16, 9, M.wall).box(400, 12, -57, 340, 2, 1.4, M.wall); for (let x = -440; x < 160; x += 34) o.box(x, 2, -54, 3, 14, 4, M.wall); for (let x = 240; x < 520; x += 34) o.box(x, 2, -54, 3, 14, 4, M.wall);
    for (const x of [153, 227]) { o.box(x, 7, -60, 11, 34, 15, M.wall, 0, .9).box(x, 25, -60, 12, 2, 16, M.gate).box(x, 30, -60, 7, 8, 8, M.house).roof(x, 34, -60, 7, 4, 8, M.roof).box(x, 20, -51.6, 1.2, 1.2, 1.2, M.warm); }
    /* the town behind it, up the hill */
    o.box(0, 2, -182, 1200, 12, 20, M.wall); const slope = (z) => 8 + clamp(-z - 190, 0, 400) * .2;
    for (let row = 0; row < 11; row++) { const z = -198 - row * 19; for (let x = -430 + r() * 12; x < 600; x += 13 + r() * 13) { if (r() < .1 + row * .035) continue; const w = 9 + r() * 7, d = 9 + r() * 5, h = 9 + r() * 12 + (row < 2 ? 6 : 0), zz = z + r() * 7, y = slope(zz), s = (r() - .5) * .3; o.box(x, y + h / 2 - 3, zz, w, h + 6, d, M.house, s); o.roof(x, y + h, zz, w, 3 + r() * 3.5, d, M.roof, s); if (r() < .4) o.box(x + w * .25, y + h + 3.5, zz, 1.3, 5, 1.3, M.roof); } }
    for (const [x, z, h] of [[-120, -230, 44], [310, -260, 40]]) o.box(x, slope(z) + h / 2, z, 9, h, 9, M.house).turned(x, z, [[slope(z) + h, 6.4, M.roof], [slope(z) + h + 16, .2, M.roof]], 8);
    const hill = (x, z, w, h, d) => { const n = 26, P = (i, j) => { const a = i / n * 2 - 1, q = j / 5; return [x + a * w, h * (1 - a * a) * q * (.8 + .2 * sin(i * 1.9 + x)) + 4, z - d * q]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) o.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), M.green); };
    hill(80, -200, 820, 78, 330); hill(-520, -330, 560, 150, 420); hill(560, -380, 640, 190, 460);
    /* two cranes and some boats in the basin */
    for (const [x, s] of [[60, 1], [330, -1], [-210, 1]]) { for (const k of [-1, 1]) o.box(x + k * 6, 24, -176, 1.6, 34, 1.6, M.gate).box(x + k * 6, 24, -186, 1.6, 34, 1.6, M.gate); o.box(x, 41, -181, 15, 3, 13, M.gate).box(x - 3 * s, 47, -181, 9, 9, 8, M.house); for (let i = 0; i < 11; i++) o.box(x + s * (5 + i * 3.4), 50 + i * 2.6, -181, 4.6, 1.5, 1.5, M.gate); }
    for (let i = 0; i < 16; i++) { const x = -260 + i * 39 + r() * 14, z = -92 - r() * 62, s = r() * PI; o.box(x, 5.4, z, 11, 3, 4, M.wood, s, 1.15).box(x, 8.4, z, 3.6, 4, 2.8, M.house, s).box(x, 12, z, .35, 11, .35, M.dark, s); }
    return o;
  };
  const tower = () => { const o = shape().turned(0, 0, [[-1, 0, M.wall], [-1, 7.6, M.wall], [2.5, 7.4, M.tower], [10, 6.8, M.band], [17, 6.3, M.tower], [26, 5.8, M.tower], [34, 5.4, M.band], [40, 5.1, M.tower], [43, 5, M.dark], [43.4, 7.2, M.dark], [44.4, 7.2, M.dark], [44.4, 3.7, M.dark], [45.6, 3.7, M.lamp], [50.4, 3.7, M.dark], [50.9, 4.5, M.dark], [54, 1.6, M.dark], [55, .5, M.dark], [59, .15, M.dark]], 24); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; o.box(7 * sin(a), 45.6, 7 * cos(a), .25, 2.6, .25, M.dark); } for (const [y, a] of [[7, .2], [21, -.3], [30, .5], [38, -.1]]) o.box(6.3 * sin(a) * (1.06 - y * .005), y, 6.3 * cos(a) * (1.06 - y * .005), 1.5, 2.6, 1.2, M.dark, a); return o; };
  const leaf = () => { const o = shape().box(LEAF / 2, 3, 0, LEAF, 20, 2.2, M.gate).box(LEAF / 2, 13.6, .4, LEAF, 1.2, 4.4, M.dark); for (let i = 0; i < 7; i++) o.box(2 + i * (LEAF - 4) / 6, 3, 1.5, 1.1, 20, 1.6, M.gate); for (const y of [-2, 4, 10]) o.box(LEAF / 2, y, 1.7, LEAF, 1.1, 1.3, M.gate); for (let i = 0; i <= 10; i++) o.box(i * LEAF / 10, 15.4, 2, .22, 2.6, .22, M.dark); return o.box(LEAF / 2, 16.6, 2, LEAF, .22, .22, M.dark); };
  const buoy = () => shape().turned(0, 0, [[-2, 0, M.buoy], [-2, 3.2, M.buoy], [2, 3.4, M.buoy], [2.6, 1.6, M.dark], [9, .7, M.dark], [9, 1.2, M.warm], [10.8, 1.2, M.dark], [11.6, 0, M.dark]], 12);
  /* a part of the machine along y, from 0 to 1, half a metre at each side: plates with a collar */
  const part = () => shape().box(0, .5, 0, .84, .86, .84, M.steel).box(0, .5, .1, .66, .6, .9, M.plate).box(0, .5, 0, 1, .16, 1, M.dark).box(0, .06, 0, .7, .12, .7, M.dark);
  const fist = () => shape().box(0, .52, 0, 1, .8, .8, M.steel, 0, .92).box(0, .55, .22, .8, .5, .5, M.plate, 0, .8).box(0, .06, 0, .7, .16, .7, M.dark).box(0, .92, 0, 1.04, .12, .86, M.dark).box(-.32, .55, .49, .1, .34, .06, M.warm);
  const pipe = () => shape().turned(0, 0, [[0, .36, M.dark], [.05, .36, M.dark], [.05, .5, M.steel], [.36, .47, M.steel], [.36, .53, M.plate], [.46, .53, M.plate], [.46, .45, M.steel], [.86, .4, M.dark], [.9, .46, M.dark], [1, .46, M.dark], [1, 0, M.dark]], 14);
  const wave = () => { const o = shape(), P = [[-46, 0], [-30, 3], [-17, 9], [-8, 17], [-2, 23], [3, 25], [6, 22.5], [4.5, 18], [3.5, 11], [5, 5], [10, 0]]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 18; k++) { const h = (j) => .62 + .38 * sin((j / 18) * PI) + .06 * sin(j * 2.7), p = (q, j) => [q[0] + 4 * sin(j * .9), q[1] * h(j) - 1, 160 - j * 18]; o.quad(p(P[i], k), p(P[i + 1], k), p(P[i + 1], k + 1), p(P[i], k + 1), M.sea); } return o; };

  /* The cabin: a dark room, two pits with light, frames around two doors, and a big wheel. Its own shapes; the light and the order are of the film still. */
  const cabin = () => {
    const o = shape(), T = (z, y0, y1, a, b, m, w) => { const L = [[-a, y0], [-b, y1], [b, y1], [a, y0]]; return (x) => { for (let i = 0; i < 3; i++) { const [p, q] = [L[i], L[i + 1]], n = unit([q[1] - p[1], p[0] - q[0], 0]), c = (r, k, e) => [x + r[0] - n[0] * k, r[1] - n[1] * k, z + e]; o.quad(c(p, 0, .06), c(p, w, .06), c(q, w, .06), c(q, 0, .06), m); o.quad(c(p, w, .06), c(p, 0, .06), c(q, 0, .06), c(q, w, .06), m); } }; };
    o.box(0, -.03, 0, 9, .06, 7, M.floor).box(0, 1.9, -2.3, 9, 4.2, .1, M.panel).box(-4.2, 1.9, 0, .1, 4.2, 7, M.panel).box(4.2, 1.9, 0, .1, 4.2, 7, M.panel);
    for (const x of [-1.62, .12, 1.86]) { o.box(x, .72, -2.24, 1.36, 1.5, .06, M.dark); T(-2.2, 0, 1.42, .72, .34, M.light, .035)(x); T(-2.21, 0, 1.56, .86, .42, M.stripe, .06)(x); o.box(x, .95, -2.18, .34, .16, .05, M.plate); }
    for (const x of [-.75, .98]) o.box(x, 1.2, -2.05, .2, 2.7, .3, M.plate).box(x, 1.25, -1.88, .1, .5, .06, M.light).box(x, 2.1, -1.95, .36, .3, .3, M.dark);
    for (const y of [1.98, 2.06, 2.3]) o.box(-1.7, y, -2.1, 1.7, .025, .1, y > 2.2 ? M.stripe : M.light).box(1.9, y, -2.1, 1.7, .025, .1, y > 2.2 ? M.stripe : M.light);
    for (let i = 0; i < 9; i++) o.box(-3.9 + i * .98, 2.75, -1.9, .5, .4, .7, i % 2 ? M.dark : M.plate);
    /* what hangs, sticks out and glows on the walls */
    { const r = random(19), rod = (a, b, w, m) => { const n = unit(sub(b, a)), s = unit(cross(n, [.3, .2, 1])), u = cross(s, n); for (let i = 0; i < 5; i++) { const p = (q, e) => add(add(q, s, w * cos(e / 5 * 2 * PI)), u, w * sin(e / 5 * 2 * PI)); o.quad(p(a, i), p(a, i + 1), p(b, i + 1), p(b, i), m); } };
      for (const x of [-.95, .95]) for (let c = 0; c < 4; c++) { const x0 = x + (c - 1.5) * .11, x1 = x + (c - 1.5) * .3 + .1, y1 = 1.55 + c * .08; let last = [x0, 2.9, -.5]; for (let i = 1; i <= 7; i++) { const t = i / 7, q = [mixed(x0, x1, t), mixed(2.9, y1, t) - .28 * sin(t * PI), -.5 - .5 * t]; rod(last, q, .018, M.dark); last = q; } }
      for (let i = 0; i < 74; i++) { const s = i % 2 ? 1 : -1, y = .25 + r() * 2.2, z = -2 + r() * 4, w = .15 + r() * .5, h = .08 + r() * .3; o.box(s * 4.12, y, z, .1 + r() * .16, h, w, [M.dark, M.panel, M.plate, M.dark, M.stripe][i % 5]); if (i % 6 === 0) o.box(s * 4, y, z, .06, .035, w * .8, M.light); }
      for (let i = 0; i < 46; i++) { const x = -4 + r() * 8, y = 1.72 + r() * .9; o.box(x, y, -2.18, .1 + r() * .34, .05 + r() * .16, .08 + r() * .12, [M.dark, M.panel, M.dark, M.plate][i % 4]); if (i % 5 === 0) for (let k = 0; k < 4; k++) o.box(x + k * .05, y - .12, -2.1, .022, .022, .03, k % 3 ? M.light : M.warm); }
      for (const x of [-.75, .98]) for (let i = 0; i < 9; i++) o.box(x + .14, .3 + i * .26, -1.92, .06, .1, .04, M.stripe, 0, .7);
      for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) o.box(s * 1.78, .012, -.5 + i * .13, .14, .012, .06, M.stripe, .5 * s); o.box(s * 2.7, .008, 1.1, 1.6, .01, .02, M.stripe).box(s * 1.98, .008, .5, .02, .01, 1.2, M.stripe).box(s * .3, .06, .3, .05, .03, 2.3, M.dark); } }
    /* pits */
    for (const x of [-.95, .95]) { o.box(x, .015, .1, 1.3, .03, 1.15, M.dark).box(x, .035, .1, 1.12, .02, .98, M.grate); for (const s of [-1, 1]) o.box(x + s * .62, .05, .1, .035, .06, 1.15, M.light).box(x, .05, .1 + s * .55, 1.3, .06, .035, M.plate); o.box(x, .06, .72, 1.2, .1, .12, M.stripe); }
    o.box(0, .03, .3, .42, .05, 2.6, M.panel).box(-2.55, .02, .3, 1, .03, .6, M.grate).box(2.5, .02, .3, .7, .03, .5, M.grate);
    for (const x of [-3.1, 3.05]) for (const [r, w, m] of [[.86, .1, M.dark], [.74, .13, M.light], [.6, .15, M.panel], [.36, .2, M.stripe], [.26, .22, M.dark]]) { const n = 28; for (let i = 0; i < n; i++) { const p = (a, e) => [x + r * cos(a / n * 2 * PI), 1.25 + r * sin(a / n * 2 * PI), -2.25 + e]; o.quad(p(i, 0), p(i + 1, 0), p(i + 1, w), p(i, w), m); o.tri(p(i, w), p(i + 1, w), [x, 1.25, -2.25 + w], m); } }
    return o;
  };
  /* a limb along y from 0 to 1, round */
  const limb = () => shape().turned(0, 0, [[-.1, 0, M.suit], [-.08, .3, M.suit], [.05, .46, M.suit], [.35, .5, M.suit], [.8, .42, M.suit], [1.02, .3, M.suit], [1.06, 0, M.suit]], 12), shell = () => shape().turned(0, 0, [[.2, .4, M.plate], [.25, .56, M.plate], [.42, .58, M.plate], [.6, .52, M.plate], [.64, .36, M.plate]], 8);
  const ball = (m, face) => { const o = shape(), R = []; for (let i = 0; i <= 9; i++) { const a = -PI / 2 + i / 9 * PI; R.push([sin(a), Math.max(0, cos(a)), m]); } o.turned(0, 0, R, 16); if (face) for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const p = (a, b) => { const u = (a / 8 - .5) * 2, w = -.42 + b / 5 * .62; return [1.05 * sin(u) * cos(w), 1.05 * sin(w), 1.05 * cos(u) * cos(w)]; }; o.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), M.glass); } return o; };
  const chest = () => shape().box(0, 0, 0, 1, 1, 1, M.suit, 0, 1.24).box(-.27, .24, .56, .48, .4, .24, M.plate, 0, .86).box(.27, .24, .56, .48, .4, .24, M.plate, 0, .86).box(-.17, -.1, .5, .3, .18, .2, M.plate, 0, .9).box(.17, -.1, .5, .3, .18, .2, M.plate, 0, .9).box(-.15, -.32, .46, .26, .18, .16, M.plate, 0, .9).box(.15, -.32, .46, .26, .18, .16, M.plate, 0, .9).box(0, .24, .68, .1, .22, .06, M.warm).box(0, .52, 0, .5, .16, .7, M.dark).box(0, .1, -.6, .7, .7, .4, M.dark);

  /* ---- where the machine stands and looks. k: how many radians a unit of the visor is ---- */
  const gripped = (tilt) => add(BASE, [-sin(tilt) * GRIP, cos(tilt) * GRIP, 0]);
  const path = (p) => [-46 * sin(p * PI * 3) * (1 - p), 62, mixed(540, STAND[2], p)];
  const camera = (S, D, k, clock, calm) => {
    const tilt = TILT * (1 - ease(clamp(D.raise / .9, 0, 1))), g = gripped(tilt); let eye = path(D.wade), aim = g;
    if (D.turn > 0) { const t = ease(D.turn); eye = lerp(STAND, AT_GATE, t); eye[2] += 26 * sin(t * PI); aim = lerp(g, GATE, t); }
    if (S.end) { const t = ease(clamp(S.end, 0, 1)); eye = lerp(AT_GATE, [104, 60, 128], t); aim = lerp(GATE, [66, 34, -60], t); }
    const G = S.end ? { x: S.G.x * (1 - clamp(S.end, 0, 1)), y: S.G.y * (1 - clamp(S.end, 0, 1)) } : S.G, d = sub(aim, eye), stride = S.step === "wade" && !calm ? S.together * S.near : 0; let yaw = atan2(d[0], -d[2]) - Math.atan(G.x * k), pitch = atan2(d[1], hypot(d[0], d[2])) - Math.atan(G.y * k), roll = (S.R.y - S.L.y) * .05 * (calm ? 0 : 1);
    if (stride) { const w = S.p * 19 * 1.05 * PI; eye = add(eye, [1.5 * sin(w), -1.5 * Math.abs(cos(w)), 0]); roll += .008 * sin(w); }
    if (!calm) { pitch += .002 * sin(clock * .9); if (S.wave) roll += .05 * S.wave.x * clamp((S.wave.t - 1.1) * 2, 0, 1); }
    return { eye, yaw, pitch, roll, tilt, grip: g };
  };
  const view = (c, fovy, aspect, close = .5, far = 2600) => { const cy = cos(c.yaw), sy = sin(c.yaw), cp = cos(c.pitch), sp = sin(c.pitch), F = [sy * cp, sp, -cy * cp]; let R = [cy, 0, sy], U = cross(R, F); const cr = cos(c.roll), sr = sin(c.roll), R2 = add(R.map((v) => v * cr), U, sr); U = add(U.map((v) => v * cr), R, -sr); R = R2; const V = [R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, c.eye), -dot(U, c.eye), dot(F, c.eye), 1], f = 1 / Math.tan(fovy / 2); return { m: mul([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + close) / (close - far), -1, 0, 0, 2 * far * close / (close - far), 0], V), F, R, U, f, aspect }; };
  /* place in the picture: −1 to 1, or null behind the eye */
  const seen = (v, p) => { const m = v.m, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return w < .1 ? null : [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; };
  /* the two leaves of the gate: each half has its own */
  const leaves = (S, D) => { const mid = (S.L.y + S.R.y) / 2, own = (h) => S.step === "gate" ? (h.y - mid) * .5 : 0; return [["L", 159, 1], ["R", 221, -1]].map(([k, x, side]) => { const a = OPEN * (1 - clamp(D.gate + own(S[k]) * (D.gate < 1 ? 1 : 0), 0, 1)), d = [side * cos(a), 0, sin(a)]; return { side, hinge: [x, 0, -60], a, d, tip: add([x, 9, -60], d, LEAF - 5), push: [side * sin(a), 0, -cos(a)] }; }); };
  /* Hands: place, where the fingers point, where the palm looks, how much it is closed */
  const hands = (S, D, c) => {
    const cy = cos(c.yaw), sy = sin(c.yaw), own = (x, y, z) => add(c.eye, [x * cy - z * sy, y, x * sy + z * cy]), L = leaves(S, D);
    return [["L", -1], ["R", 1]].map(([k, s], i) => {
      const h = S[k], m = { x: (S.L.x + S.R.x) / 2, y: (S.L.y + S.R.y) / 2 }, swing = S.step === "wade" ? sin(S.p * 19 * 1.05 * PI + (s > 0 ? PI : 0)) * S.together : 0;
      const rest = { p: own(s * 31 + h.x * 4, -21 + h.y * 9 + swing * 2.5, -64 - swing * 4), f: [sy * .9 - s * cy * .25, .42, -cy * .9 - s * sy * .25], n: [-s * cy, -.2, -s * sy], curl: .32 };
      const up = [-sin(c.tilt), cos(c.tilt), 0], out = [s * cos(c.tilt), s * sin(c.tilt), 0], hold = { p: add(add(add(c.grip, out, 8.6 + (S.step === "raise" ? S.gap * 2.4 : 0)), up, (h.y - m.y) * 9 + s * .8), [0, 0, 5]), f: unit(add([0, 0, -1], out, -.2)), n: out.map((v) => -v), curl: S.step === "raise" || D.turn > 0 ? .62 : .3 };
      const l = L[i], shove = { p: add(add(l.tip, l.push, -4.2), [0, -1.5, 0]), f: unit(add([0, 1, 0], l.push, .25)), n: l.push, curl: .12 };
      let a = rest, b = rest, t = 0; if (D.turn >= 1) [a, b, t] = [rest, shove, S.end ? 1 - ease(clamp(S.end * 2.2, 0, 1)) : ease(clamp(D.gate * 14, 0, 1))]; else if (D.turn > 0) [a, b, t] = [hold, rest, ease(clamp(D.turn * 5, 0, 1))]; else if (D.grip > 0) [a, b, t] = [rest, hold, ease(D.grip)];
      return { p: lerp(a.p, b.p, t), f: unit(lerp(a.f, b.f, t)), n: unit(lerp(a.n, b.n, t)), curl: mixed(a.curl, b.curl, t), elbow: own(s * 34, -40, -14), side: s };
    });
  };
  const steelwork = (S, D, c) => {
    const list = []; for (const h of hands(S, D, c)) {
      const F = h.f, N = unit(sub(h.n, F.map((v) => v * dot(h.n, F)))), W = cross(F, N), palm = add(h.p, F, -4.5);
      list.push(["fist", frame(W.map((v) => v * 9.6), F.map((v) => v * 9.4), N.map((v) => v * -4.8), palm)], ["pipe", between(add(palm, F, .6), add(palm, F, -3.2), 7)], ["pipe", between(h.elbow, add(palm, F, -2.2), 10.5, 9)]);
      for (let i = 0; i < 4; i++) { let p = add(add(palm, F, 9), W, (i - 1.5) * 2.45), a = 0; [4.1, 3.3, 2.7].forEach((n, j) => { a += h.curl * (j ? 1.05 : .6) * 1.25; const d = add(F.map((v) => v * cos(a)), N, sin(a)), q = add(p, d, n * (i === 3 ? .86 : 1)), X = cross(d, unit(add(N.map((v) => v * cos(a)), F, -sin(a)))), Z = cross(X, d); list.push(["part", frame(X.map((v) => v * 2.1), sub(q, p), Z.map((v) => v * 2.3), p)]); p = q; }); }
      { const w = W.map((v) => v * (dot(W, [0, 1, 0]) > 0 ? 1 : -1)), side = Math.abs(W[1]) > .4 ? w : W.map((v) => -v * h.side * Math.sign(dot(W, [1, 0, 0]) || 1)); let p = add(add(palm, F, 3), side, 4.4), d = unit(add(add(side.map((v) => v * .8), F, .5), N, .4)); for (const n of [4.2, 3.4]) { const q = add(p, d, n); list.push(["part", between(p, q, 2.5)]); p = q; d = unit(add(add(F.map((v) => v * .75), N, .6 + h.curl), side, .15)); } }
    } return list;
  };
  const wall = (S) => { if (!S.wave || S.two) return null; const s = S.wave.half === "L" ? -1 : 1, t = clamp(S.wave.t / 1.95, 0, 1); return { s, x: s * mixed(170, -8, t * t * .3 + t * .7), h: .5 + .5 * sin(clamp(t * 1.25, 0, 1) * PI * .85) }; };

  /* ---- light ---- */
  const COMMON = `precision highp float; uniform vec3 uEye; uniform float uTime, uLamp, uTide, uCabin; uniform vec3 uSpot;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    vec3 sky(vec3 d) { float h = max(d.y, 0.); vec3 c = mix(vec3(.235, .275, .275), vec3(.07, .135, .16), 1. - exp(-h * 5.)); float s = exp(-pow((d.x + .22 + d.z * .1) * 2.2, 2.)); c += vec3(.16, .085, .045) * s * exp(-h * 7.); return c; }
    vec3 air(vec3 c, float far) { vec3 f = mix(vec3(.115, .165, .17), vec3(.2, .24, .24), smoothstep(200., 900., far)); return mix(c, f, 1. - exp(-pow(far / 620., 1.35))); }
    vec3 grade(vec3 c) { c = max(c, 0.) * mix(1.42, 1.9, uCabin); return pow(c / (1. + c * .32), vec3(1.14, 1., .97)); }`;
  const SKY = [`attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 1., 1.); }`, `${COMMON} varying vec2 v; uniform vec3 uF, uR, uU; uniform vec2 uF2;
    void main() { vec3 d = normalize(uF + uR * v.x * uF2.x + uU * v.y * uF2.y); vec3 c = sky(d); if (d.y > .005) { vec2 p = d.xz / (d.y + .12) * 1.3 + vec2(uTime * .006, 0.); float n = noise(p) * .5 + noise(p * 2.3 + 7.) * .28 + noise(p * 5.1) * .16 + noise(p * 11.) * .06; c *= .74 + .62 * smoothstep(.2, .78, n); c += vec3(.13, .075, .05) * smoothstep(.55, .75, n) * exp(-d.y * 9.) * smoothstep(.5, -.4, d.x); } gl_FragColor = vec4(grade(c), 1.); }`];
  const THINGS = [`attribute vec3 aP, aN; attribute float aM; uniform mat4 uM, uV; varying vec3 vP, vN, vL, vK; varying float vM; void main() { vec4 p = uM * vec4(aP, 1.); vP = p.xyz; vL = aP * vec3(length(uM[0].xyz), length(uM[1].xyz), length(uM[2].xyz)); vK = aN; vN = mat3(uM) * (aN / vec3(dot(uM[0], uM[0]), dot(uM[1], uM[1]), dot(uM[2], uM[2]))); vM = aM; gl_Position = uV * p; }`, `${COMMON} varying vec3 vP, vN, vL, vK; varying float vM;
    float seam(vec2 p, vec2 s, float w) { vec2 q = abs(fract(p / s) - .5) * s; return 1. - smoothstep(0., w, min(s.x * .5 - q.x, s.y * .5 - q.y)); }
    void main() {
      vec3 n = normalize(vN), l = vL, see = uEye - vP; float far = length(see), m = floor(vM + .5); see /= far; vec3 k = abs(vK); vec2 f = k.y > .7 ? l.xz : k.x > .7 ? l.zy : l.xy; vec2 w = abs(n.y) > .7 ? vP.xz : abs(n.x) > .7 ? vP.zy : vP.xy;
      float grain = noise(f * .9) * .6 + noise(f * 4.3) * .4, shine = 0.; vec3 c = vec3(.3), glow = vec3(0);
      if (m == 0.) c = vec3(.17, .18, .17) * (.55 + .8 * grain) * (1. + .5 * smoothstep(.5, .9, n.y));
      else if (m == 1.) { c = vec3(.33, .34, .32) * (.7 + .5 * grain) * (1. - .35 * seam(f, vec2(6., 2.4), .16)); c *= .75 + .25 * noise(vec2(f.x * 1.4, f.y * .12)); }
      else if (m == 2.) { float id = hash(floor(vP.xz * .06)); c = mix(vec3(.4, .41, .39), vec3(.24, .29, .3), id) * (.8 + .3 * grain); if (abs(n.y) < .5) { vec2 g = vec2(f.x / 2.9, vP.y / 3.4), q = fract(g) - .5; if (abs(q.x) < .2 && abs(q.y) < .27) { float on = step(.86, hash(floor(g) + floor(vP.xz * .05))); c = vec3(.05, .07, .08); glow = vec3(.95, .55, .22) * on * .75; } } }
      else if (m == 3.) c = mix(vec3(.12, .135, .15), vec3(.2, .13, .11), step(.6, hash(floor(vP.xz * .05)))) * (.75 + .5 * grain);
      else if (m == 4.) { c = vec3(.16, .23, .23) * (.7 + .5 * grain); c *= 1. - .5 * seam(f, vec2(3.1, 2.3), .09); c = mix(c, vec3(.3, .2, .13), .4 * smoothstep(.62, .9, noise(vec2(f.x * 1.1, f.y * .22) + 3.))); shine = .55; }
      else if (m == 5.) { c = vec3(.72, .72, .66) * (.74 + .34 * grain); c *= .72 + .28 * noise(vec2(atan(l.x, l.z) * 9., l.y * .16)); }
      else if (m == 6.) { c = vec3(.62, .2, .12) * (.7 + .4 * grain); c *= .7 + .3 * noise(vec2(atan(l.x, l.z) * 9., l.y * .2)); }
      else if (m == 7.) { c = vec3(.2, .25, .25); glow = vec3(1., .86, .55) * uLamp * 2.2; shine = 1.; }
      else if (m == 8.) { c = mix(vec3(.19, .24, .24), vec3(.36, .18, .1), smoothstep(.42, .75, noise(f * .55) * .7 + .3 * noise(f * 3.))) * (.75 + .4 * grain); shine = .2; }
      else if (m == 9.) { c = vec3(.75, .25, .1); glow = vec3(.12, .03, 0.); }
      else if (m == 10.) c = mix(vec3(.4, .16, .1), vec3(.16, .3, .36), step(.5, hash(floor(vP.xz * .05))));
      else if (m == 11.) { c = mix(vec3(.05, .1, .11), vec3(.13, .21, .21), clamp(l.y / 26., 0., 1.)); float e = noise(vec2(l.z * .3, l.y * .35 - uTime * 2.)); c = mix(c, vec3(.75, .8, .8), smoothstep(13., 24., l.y + e * 9.) * .85 + .25 * smoothstep(.72, .9, e)); shine = .5; }
      else if (m == 12.) { c = vec3(.055, .07, .075); shine = .35; }
      else if (m == 13.) c = mix(vec3(.12, .16, .13), vec3(.2, .22, .17), noise(vP.xz * .02)) * (.7 + .5 * noise(vP.xz * .11));
      else if (m == 20.) { c = vec3(.1, .2, .21) * (.7 + .4 * grain); c *= 1. - .6 * seam(w, vec2(.62, .44), .012); c += vec3(.1, .02, .01) * seam(w + .11, vec2(1.24, 1.32), .009); }
      else if (m == 21.) { c = vec3(0); glow = vec3(.45, 1.05, .98); }
      else if (m == 22.) c = vec3(.42, .1, .07) * (.8 + .3 * grain);
      else if (m == 23.) { c = vec3(.05, .066, .078); shine = .5; }
      else if (m == 24.) { c = uCabin > .5 ? vec3(.42, .32, .22) : vec3(.4, .39, .33) * (.6 + .5 * grain) * (1. - .4 * seam(f, vec2(2.6, 2.6), .1)); shine = .5; }
      else if (m == 25.) { c = vec3(.62, .34, .2); shine = 1.; }
      else if (m == 26.) { c = vec3(.02, .05, .055); shine = 1.6; }
      else if (m == 27.) { c = vec3(.05, .085, .09) * (.8 + .4 * grain); c *= 1. - .7 * seam(w, vec2(.9, .7), .014); c += vec3(.1, .025, .015) * seam(w + .2, vec2(1.8, 1.4), .01); }
      else if (m == 28.) { vec2 q = fract(w * 24.) - .5; float d = smoothstep(.34, .22, length(q)), on = .35 + .65 * step(.35, hash(floor(w * 24.) + floor(uTime * 1.5))); c = vec3(.03); glow = vec3(.62, .95, 1.) * d * on; }
      else if (m == 29.) { c = vec3(0); glow = vec3(1.2, .55, .16); }
      vec3 lit;
      if (uCabin > .5) { lit = vec3(.25, .54, .56) * (.65 + .35 * n.y); vec3 a = vec3(0, .3, .7) - vP; for (int i = 0; i < 2; i++) { vec3 b = vec3(i == 0 ? -.95 : .95, .06, .35) - vP; float q = dot(b, b); lit += vec3(.5, .95, 1.) * max(dot(n, b) / sqrt(q) + .25, 0.) * .5 / (.25 + q); } vec3 b = vec3(0, 2.6, 1.6) - vP; lit += vec3(.75, .9, .92) * max(dot(normalize(b), n), 0.) * .62; b = vec3(0., 1.3, -2.) - vP; lit += vec3(.3, .85, .8) * max(dot(normalize(b), n), 0.) * .55 / (.5 + dot(b, b)); }
      else { lit = mix(vec3(.17, .2, .2), vec3(.62, .74, .77), n.y * .5 + .5) * .8 + vec3(.8, .6, .45) * max(dot(n, normalize(vec3(-.62, .34, .42))), 0.) * .55; lit *= .55 + .45 * smoothstep(0., 26., vP.y); c *= 1. - .5 * smoothstep(3., 0., vP.y - uTide - 1.5); vec3 b = uSpot - vP; lit += vec3(1., .78, .45) * uLamp * max(dot(n, normalize(b)), 0.) * 900. / (600. + dot(b, b)); }
      vec3 r = reflect(-see, n), s = uCabin > .5 ? vec3(.12, .3, .32) * smoothstep(-.2, 1., r.y) + vec3(.6, 1., 1.) * pow(max(dot(r, normalize(vec3(.1, .8, .6))), 0.), 24.) : sky(vec3(r.x, abs(r.y), r.z)) * 1.6; float rim = pow(1. - max(dot(see, n), 0.), 3.);
      c = c * lit + s * shine * (.12 + .6 * rim) + glow; if (uCabin < .5) c = air(c, far); else c *= (smoothstep(9., 3., far) * .75 + .25) * (1. - .45 * smoothstep(1.6, 4.2, abs(vP.x)));
      gl_FragColor = vec4(grade(c), 1.); }`];
  const SEA = [`attribute vec2 a; uniform mat4 uV; uniform vec3 uEye; uniform float uTide; varying vec3 vP; void main() { vP = vec3(uEye.x + a.x * 2400., uTide, uEye.z + a.y * 2400.); gl_Position = uV * vec4(vP, 1.); }`, `${COMMON} varying vec3 vP; uniform vec4 uRound[8]; uniform vec4 uWall;
    void main() { vec3 see = uEye - vP; float far = length(see); see /= far; vec2 p = vP.xz; float calm = p.y < -60. ? .35 : 1., near = exp(-far / 260.);
      vec2 a = vec2(noise(p * .045 + uTime * .16), noise(p * .045 + 31. - uTime * .13)) - .5, b = vec2(noise(p * .17 + uTime * .4), noise(p * .17 + 9. - uTime * .33)) - .5, d = vec2(noise(p * .6 + uTime * .9), noise(p * .6 + 5.)) - .5;
      vec3 n = normalize(vec3((a.x * .5 + b.x * .42 * (.3 + .7 * near) + d.x * .3 * near) * calm, 1., (a.y * .5 + b.y * .42 * (.3 + .7 * near) + d.y * .3 * near) * calm));
      float fr = .03 + .97 * pow(1. - max(dot(see, n), 0.), 5.); vec3 r = reflect(-see, n); r.y = abs(r.y); vec3 c = mix(vec3(.028, .062, .068), sky(r) * 1.12, clamp(fr * 1.15, 0., 1.)); c += vec3(.03, .055, .055) * smoothstep(.05, .35, a.x + b.y);
      c += vec3(.5, .32, .2) * pow(max(dot(r, normalize(vec3(-.55, .16, -.8))), 0.), 60.) * .6; c += vec3(1., .75, .42) * uLamp * pow(max(dot(r, normalize(uSpot - vP)), 0.), 90.) * .9;
      float foam = 0.; for (int i = 0; i < 8; i++) { vec4 o = uRound[i]; float q = length(p - o.xy) - o.z, w = noise(p * .22 + uTime * .3) * 7. + sin(uTime * .8 + float(i)) * 1.6; foam += o.w * smoothstep(10., -2., q + w - 1.) * smoothstep(-16., -4., q); }
      foam += smoothstep(6., 0., abs(p.y + 54.5) + noise(p * .3 + uTime * .2) * 5.) * .5; foam += uWall.z * smoothstep(34., 4., abs(p.x * uWall.x + p.y * uWall.y - uWall.w) + noise(p * .2) * 20.); foam += smoothstep(.80, .9, noise(p * .06 + uTime * .1) * .6 + noise(p * .32 - uTime * .22) * .4) * calm * .55;
      c = mix(c, vec3(.55, .62, .62), clamp(foam, 0., 1.) * (.5 + .5 * noise(p * .9 + uTime * .3))); gl_FragColor = vec4(grade(air(c, far)), 1.); }`];

  const make = (canvas) => {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" }); if (!gl) return null;
    let sky, things, sea, boxes, big; const program = ([v, f]) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; if (!gl.isContextLost()) for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); } return { p, u, a: (n) => gl.getAttribLocation(p, n) }; };
    const buffer = (v) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return b; };
    const make1 = { harbour, tower, leaf, buoy, part, fist, pipe, wave, cabin, limb, shell, chest, head: () => ball(M.helmet, true), joint: () => ball(M.plate), hand: () => ball(M.suit) };
    const build = () => { sky = program(SKY); things = program(THINGS); sea = program(SEA); boxes = {}; big = buffer([-1, -1, 1, -1, -1, 1, 1, 1]); };
    const box = (name) => boxes[name] ??= (() => { const { v } = make1[name](); return { b: buffer(v), n: v.length / 7 }; })(); build();
    const plane = (q) => { gl.bindBuffer(gl.ARRAY_BUFFER, big); const a = q.a("a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const common = (q, c, o) => { gl.useProgram(q.p); for (const [k, v] of [["uEye", c.eye], ["uSpot", o.spot]]) if (q.u[k]) gl.uniform3fv(q.u[k], v); for (const [k, v] of [["uTime", o.time], ["uLamp", o.lamp], ["uTide", o.tide], ["uCabin", o.cabin ? 1 : 0]]) if (q.u[k]) gl.uniform1f(q.u[k], v); if (q.u.uV) gl.uniformMatrix4fv(q.u.uV, false, o.v.m); };
    const draw = (list) => { const names = [["aP", 3, 0], ["aN", 3, 12], ["aM", 1, 24]]; let last = ""; for (const [name, m] of list) { const b = box(name); if (name !== last) { gl.bindBuffer(gl.ARRAY_BUFFER, b.b); for (const [n, s, off] of names) { const a = things.a(n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, 28, off); } last = name; } gl.uniformMatrix4fv(things.u.uM, false, m); gl.drawArrays(gl.TRIANGLES, 0, b.n); } };
    const begin = (w, h) => { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.clearColor(.02, .04, .045, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
    return { build, gl, sync: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)),
      outside(w, h, S, D, c, v, clock) {
        begin(w, h); const tide = (S.tide - 410) / 60 + 2.4, T = mul(move(BASE), turnZ(c.tilt)), spot = at(T, [0, 48, 0]), o = { v, spot, time: clock, lamp: S.lamp ?? 0, tide }, W = wall(S), cy = cos(c.yaw), sy = sin(c.yaw);
        const list = [["harbour", SAME], ["tower", T]]; for (const l of leaves(S, D)) list.push(["leaf", frame(l.d, [0, 1, 0], cross(l.d, [0, 1, 0]), l.hinge)]);
        for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const q = path(i / 9 + .06); list.push(["buoy", mul(move([q[0] + s * 34, tide + .6 * sin(clock * .8 + i + s), q[2] - 26]), turnZ(.12 * sin(clock * .7 + i * 2 + s)))]); }
        list.push(...steelwork(S, D, c)); if (W) { const m = turnY(-c.yaw + (W.s > 0 ? PI : 0)); list.push(["wave", mul(move([c.eye[0] + W.x * cy + 74 * sy, tide, c.eye[2] + W.x * sy - 74 * cy]), mul(m, size(1, W.h * 1.5, 1)))]); }
        common(things, c, o); list.sort((a, b) => a[0] < b[0] ? -1 : 1); draw(list);
        common(sea, c, o); gl.uniform4fv(sea.u.uRound, [0, 0, 26, 1, -17, 8, 16, 1, 18, 4, 15, 1, -44, 2, 14, 1, -62, -8, 13, 1, c.eye[0] - 9 * cy, c.eye[2] - 9 * sy, 9, 1, c.eye[0] + 9 * cy, c.eye[2] + 9 * sy, 9, 1, 190, -60, 1, 0]); const e = W ? [cy, sy, W.h, c.eye[0] * cy + c.eye[2] * sy + W.x] : [0, 0, 0, 0]; gl.uniform4fv(sea.u.uWall, e); plane(sea);
        common(sky, c, o); gl.uniform3fv(sky.u.uF, v.F); gl.uniform3fv(sky.u.uR, v.R); gl.uniform3fv(sky.u.uU, v.U); gl.uniform2f(sky.u.uF2, v.aspect / v.f, 1 / v.f); gl.depthFunc(gl.LEQUAL); plane(sky); gl.depthFunc(gl.LESS); return spot;
      },
      cabin(w, h, S, c, v, clock) { begin(w, h); common(things, c, { v, spot: [0, 0, 0], time: clock, lamp: 0, tide: -99, cabin: true }); draw([["cabin", SAME], ...people(S, clock).list]); } };
  };

  /* ---- the two people in the cabin. Their hands are where the halves are. ---- */
  const people = (S) => {
    const list = [], hold = []; for (const [k, x, s] of [["L", -.95, -1], ["R", .95, 1]]) {
      const h = S[k], P = (a, b, c) => [x + a, b, c], bend = h.y * .05, hip = P(h.x * .04, .98 + bend * .4, -.05), neck = P(h.x * .09, 1.5 + bend * .4, .02), bone = (a, b, w, plate) => { list.push(["limb", between(a, b, w)]); if (plate) list.push(["shell", between(a, b, w)]); };
      const elbowed = (a, b, u, out) => { const d = sub(b, a), n = Math.min(hypot(...d), u * 1.96), q = unit(d), m = add(a, q, n / 2), e = sqrt(Math.max(0, u * u - n * n / 4)), o = unit(sub(out, q.map((v) => v * dot(out, q)))); return add(m, o, e); };
      list.push(["chest", frame([.31, 0, 0], [0, .42, 0], [0, 0, .2], add(neck, [0, -.23, -.02]))], ["chest", frame([.23, 0, 0], [0, .2, 0], [0, 0, .17], add(hip, [0, .08, 0]))]);
      const look = -s * .3; list.push(["head", frame([.135 * cos(look), 0, -.135 * sin(look)], [0, .165, 0], [.15 * sin(look), 0, .15 * cos(look)], add(neck, [0, .24, .02]))]);
      for (const q of [-1, 1]) {
        const foot = P(q * .2, .1, .1 + (S.step === "wade" ? .13 * sin(S.p * 60 + q * PI / 2 * s) : q * s * .06)), top = add(hip, [q * .1, -.06, 0]), knee = elbowed(top, foot, .46, [q * .12, 0, 1]); bone(top, knee, .17, true); bone(knee, foot, .135, true); list.push(["joint", frame([.075, 0, 0], [0, .075, 0], [0, 0, .075], add(knee, [0, 0, .02]))], ["hand", frame([.06, 0, 0], [0, .055, 0], [0, 0, .14], add(foot, [0, -.02, .06]))]);
        const outer = q === s, shoulder = add(neck, [q * .23, -.06, 0]), wrist = outer ? P(s * .47 + h.x * .1, 1.03 + h.y * .24, .36) : P(-s * .3 + h.x * .05, .86 + h.y * .06, .16), elbow = elbowed(shoulder, wrist, .31, [q * .5, -1, -.4]); bone(shoulder, elbow, .13, true); bone(elbow, wrist, .105, true); list.push(["joint", frame([.095, 0, 0], [0, .09, 0], [0, 0, .095], shoulder)], ["hand", frame([.045, 0, 0], [0, .07, 0], [0, 0, .06], add(wrist, unit(sub(wrist, elbow)), .05))]); if (outer) hold.push({ k, s, p: wrist, foot: P(0, .06, .1) });
      }
    } list.sort((a, b) => a[0] < b[0] ? -1 : 1); return { list, hold };
  };
  const room = (aspect) => ({ eye: [0, 2.5, aspect < 1.4 ? 4.3 : 3.75], yaw: 0, pitch: -.4, roll: 0 });
  return { make, camera, view, seen, hands, leaves, people, room, wall, gripped, GATE, BASE, STAND, at, add, sub, unit, cross, lerp, turnZ, mul, move, TILT, path };
})();
if (typeof module !== "undefined") module.exports = WORLD;
