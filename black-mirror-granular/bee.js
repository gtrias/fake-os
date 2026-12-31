"use strict";
/* The machine bee in wire, and the drawing board around it. The bee is ours: no line of it comes from the still. Its joints
   stand where the still has them; the board is measured on pp_console_bee (1440 by 810).
   One unit of the bee is 100 px of the still, x to the right, y up, z to the viewer; its middle is at 595, 405. */
const BEE = (() => {
  const VIEW = [14, 39, 1170, 767], NARROW = [212, 50, 766, 696], MID = [595, 405], EYE = 17;
  let seed = 1; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const over = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  /* A part: strokes with the direction they face, in grey or cyan, and solid shapes that hide what is behind them. */
  const PARTS = []; let P = null, side = 1, tone = 0;
  const part = (name, key, z, build) => { P = { name, key, z, shells: [], raw: [[], []] }; build(); P.lines = P.raw.map((l) => new Float32Array(l)); delete P.raw; PARTS.push(P); };
  const cut = (a, b, n = [0, 0, 0]) => P.raw[tone].push(a[0] * side, a[1], a[2], b[0] * side, b[1], b[2], n[0] * side, n[1], n[2]);
  const both = (f) => { const s = seed; side = 1; f(); seed = s; side = -1; f(); side = 1; };
  const path = (pts, n) => { for (let i = 1; i < pts.length; i++) cut(pts[i - 1], pts[i], n); };

  const egg = (c, r, bend = (p) => p) => (u, v) => { const n = [Math.cos(v) * Math.sin(u), Math.sin(v), Math.cos(v) * Math.cos(u)], q = bend([n[0] * r[0], n[1] * r[1], n[2] * r[2]], v); return [add(c, q), unit([n[0] / r[0], n[1] / r[1], n[2] / r[2]])]; };
  /* Panels of different sizes with hatching, frames in frames, and here and there a dark opening. */
  function panels(S, [u0, u1], [v0, v1], nu, nv, full = .86) {
    const used = new Set();
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (used.has(i + "," + j)) continue;
      const a = Math.min(nu - i, 1 + Math.floor(rnd() * 3)), b = Math.min(nv - j, 1 + Math.floor(rnd() * 2.4)); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) used.add((i + x) + "," + (j + y));
      const U = (k) => u0 + (u1 - u0) * k / nu, V = (k) => v0 + (v1 - v0) * k / nv;
      const box = (e, skip = -1) => { const q = [[i + e, j + e], [i + a - e, j + e], [i + a - e, j + b - e], [i + e, j + b - e]].map(([x, y]) => S(U(x), V(y))); for (let k = 0; k < 4; k++) if (k !== skip) cut(q[k][0], q[(k + 1) % 4][0], q[k][1]); };
      if (rnd() > full) { box(.04); continue; }
      box(.06 + rnd() * .1, rnd() < .3 ? Math.floor(rnd() * 4) : -1); const kind = rnd();
      if (kind < .5) { const n = 2 + Math.floor(rnd() * 5), across = rnd() < .5, from = rnd() * .3, to = .7 + rnd() * .3; for (let k = 1; k < n; k++) { const q = k / n, A = across ? S(U(i + a * q), V(j + b * from)) : S(U(i + a * from), V(j + b * q)), B = across ? S(U(i + a * q), V(j + b * to)) : S(U(i + a * to), V(j + b * q)); cut(A[0], B[0], A[1]); } }
      else if (kind < .75) box(.28); else if (kind < .85) { box(.24); box(.36); }
    }
  }
  function comb(S, [u0, u1], [v0, v1], nu, nv) {
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const x = i + (j % 2) / 2, at = (a, b) => S(u0 + (u1 - u0) * (x + a) / nu, v0 + (v1 - v0) * (j + b) / nv), p = [[0, .33], [.5, 0], [1, .33], [1, 1]].map(([a, b]) => at(a, b)); if (rnd() < .06) continue;
      for (let k = 0; k < 3; k++) cut(p[k][0], p[k + 1][0], p[k][1]); if (rnd() < .16) cut(at(.3, .6)[0], at(.7, .6)[0], p[0][1]);
    }
  }
  function hairs(S, [u0, u1], [v0, v1], n, long, fall = .5) { for (let i = 0; i < n; i++) { const [p, m] = S(u0 + (u1 - u0) * rnd(), v0 + (v1 - v0) * rnd()), l = long * (.5 + rnd()); cut(p, add(p, unit([m[0] + (rnd() - .5) * .5, m[1] - fall * rnd(), m[2] + (rnd() - .5) * .5]), l), m); } }
  function ring(c, axis, r, n = 18, gap = 0) { const a = unit(over(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), b = over(unit(axis), a); for (let i = 0; i < n; i++) if (!gap || i % gap) { const at = (k) => { const w = k / n * Math.PI * 2; return add(add(c, a, Math.cos(w) * r), b, Math.sin(w) * r); }; cut(at(i), at(i + 1)); } }
  function ball(c, r, n) {
    for (let i = 0; i < n * 1.6; i++) { const y = rnd() * 2 - 1, w = rnd() * 6.283, q = Math.sqrt(1 - y * y), m = [q * Math.cos(w), y, q * Math.sin(w)], t = unit(over(m, [rnd() - .5, rnd() - .5, rnd() - .5])); cut(add(c, m, r), add(add(c, m, r), t, r * (.12 + rnd() * .3)), m); }
    ring(c, [0, 0, 1], r, 20); ring(c, [0, 0, 1], r * .55, 14); ring(c, [.3, 1, .2], r, 18);
  }
  /* A limb is a row of sleeves with air between them, as if somebody had pulled the drawing apart. */
  function sleeve(a, b, r0, r1, n, blocks) {
    const ax = unit(add(b, a, -1)), e = unit(over(ax, [.1, .2, 1])), f = over(ax, e), at = (w, k) => { const c = mix(a, b, k), r = r0 + (r1 - r0) * k; return [add(add(c, e, Math.cos(w) * r), f, Math.sin(w) * r), add([e[0] * Math.cos(w), e[1] * Math.cos(w), e[2] * Math.cos(w)], f, Math.sin(w))]; };
    for (let q = 0; q < blocks; q++) {
      const k0 = (q + .1 + rnd() * .06) / blocks, k1 = (q + .8 + rnd() * .12) / blocks;
      for (let i = 0; i < n; i++) { const w = i / n * 6.283, [p, m] = at(w, k0), [s] = at(w, k1); cut(p, s, m); const [p2, m2] = at(w + 6.283 / n, k0), [s2] = at(w + 6.283 / n, k1); if (i % 3) { cut(p, p2, m2); cut(s, s2, m2); } if (rnd() < .35) { const z = k0 + (k1 - k0) * rnd(); cut(at(w, z)[0], at(w + 6.283 / n, z)[0], m); } }
    }
  }
  const shell = (c, r) => { P.shells.push([[c[0] * side, c[1], c[2]], r]); };

  seed = 217;
  part("tail", "cell", -2, () => {
    const c = [0, -1.0, -1.15], r = [1.32, 2.15, 1.15], S = egg(c, r, (p, v) => { const k = 1 - .3 * Math.max(0, -Math.sin(v)) ** 2; return [p[0] * k, p[1], p[2] * k]; });
    shell(c, [1.25, 2.1, 1.1]);
    both(() => { for (let b = 0; b < 6; b++) { const v0 = -1.48 + b * .36, v1 = v0 + .29; panels(S, [0, 1.75], [v0, v1], 13 - Math.abs(3 - b), 3); for (const v of [v0, v1]) { let q = null; for (let i = 0; i <= 16; i++) { const [p, m] = S(i / 16 * 1.8, v); if (q) cut(q, p, m); q = p; } } hairs(S, [0, 1.8], [v0 - .02, v0 + .03], 46, .12, 1.4); } });
    for (let k = 0; k < 3; k++) { const q = Array.from({ length: 7 }, (_, i) => { const w = i / 6 * 6.283, s = .2 + k * .12; return [Math.sin(w) * s, -1.92 + Math.cos(w) * s, .06]; }); path(q, [0, 0, 1]); }
  });
  const WING = [[0, 0], [.7, .2], [1.6, .3], [2.4, .22], [2.95, -.02], [3.1, -.3], [2.95, -.62], [2.4, -.95], [1.6, -1.02], [.75, -.62], [0, -.14]], VEINS = [[[0, -.02], [.9, .08], [1.8, .16], [2.6, .08]], [[0, -.06], [.8, -.12], [1.7, -.16], [2.5, -.22], [3.06, -.34]], [[.8, -.12], [1.3, -.42], [2.1, -.52], [2.9, -.66]], [[0, -.1], [.7, -.36], [1.4, -.72], [2.2, -.96]], [[1.3, -.42], [1.25, .12]], [[1.8, -.17], [1.95, .15]], [[1.75, -.47], [1.7, -.16]], [[2.2, -.53], [2.3, -.21]], [[1.0, -.52], [1.3, -.42]], [[1.7, -.8], [1.85, -.5]], [[2.5, -.6], [2.55, -.9]]];
  part("wings", "wings", -1.5, () => both(() => {
    const wing = (root, A, B, s) => {
      const at = ([a, b]) => add(add(root, unit(A), a * s), unit(B), b * s), n = unit(over(unit(A), unit(B)));
      for (const e of [0, .035]) path([...WING, WING[0]].map(([a, b]) => at([a * (1 - e), b * (1 - e * 2) - e * .3])), [0, 0, 0]); for (const v of VEINS) { path(v.map(at)); path(v.map(([a, b]) => at([a, b - .025]))); }
      for (let i = 0; i < 90; i++) { const a = .3 + rnd() * 2.4, b = -.85 + rnd() * 1.0, l = .12 + rnd() * .5; if (b > -.1 - a * .33 || a > .9) if (b < .12 && a + l < 2.9 && b > -.16 - Math.sin(a) * .85) cut(at([a, b]), at([a + l, b - .02 * l]), [n[0], n[1], .3]); }
    };
    wing([.75, 2.12, -.55], [.95, .24, -.24], [-.05, .62, .5], 1); wing([.8, 1.86, -.75], [.97, -.02, -.3], [0, .55, .55], .72);
  }));
  part("back", "back", -1, () => {
    const c = [0, 1.22, -.35], r = [1.72, 1.3, 1.2], S = egg(c, r); shell(c, [1.66, 1.25, 1.15]);
    both(() => { panels(S, [0, 1.8], [-.7, 1.45], 26, 15, .8); hairs(S, [.05, 2.0], [-.5, 1.5], 640, .2, .5); for (const x of [.5, .95]) { const q = []; for (let i = 0; i < 12; i++) q.push(S(x, .1 + i * .11)[0]); path(q, [0, .4, .8]); } });
  });
  /* The legs: joints and sleeves in cyan. Front pair, middle pair, hind pair with the baskets. */
  const claw = (p, d, s) => { for (const w of [-.5, -.16, .2, .52]) { const t = unit([d[0] + w * d[1], d[1] - w * d[0], d[2]]), k = add(p, t, .2 * s), e = add(p, t, .46 * s); cut(p, k); cut(add(k, [0, .03, 0]), e); cut(add(k, [0, -.03, 0]), e); } };
  part("hind", "legs", -.6, () => { tone = 1; both(() => {
    const a = [1.45, .62, -.6], k = [3.02, -.18, -.5], m = [4.1, -1.92, -.4], f = [5.25, -2.78, -.3]; sleeve(a, k, .2, .14, 9, 3); ball(k, .2, 190); shell(k, [.15, .15, .15]);
    sleeve(mix(k, m, .84), m, .14, .16, 9, 1); ball(m, .19, 170); sleeve(m, f, .16, .09, 9, 4); ball(f, .13, 80); claw(f, unit([1, -.42, 0]), 1.1);
  }); tone = 0; });
  part("baskets", "baskets", -.5, () => { both(() => {
    const a = [3.14, -.44, -.45], b = [3.94, -1.66, -.4], ax = unit(add(b, a, -1)), e = [-ax[1], ax[0], 0], edge = (k, s) => add(mix(a, b, k), e, s * (.11 + .25 * Math.sin(Math.PI * Math.min(1, k * .8 + .08)))); tone = 1;
    for (const q of [1, .86]) for (const s of [q, -q]) path(Array.from({ length: 13 }, (_, i) => edge(i / 12, s))); path([edge(0, 1), edge(0, -1)]); path([edge(1, 1), edge(1, -1)]);
    for (let i = 1; i < 30; i++) { const k = i / 30, p = edge(k, 1), q = edge(k, -1); cut(p, add(p, unit(add(e, ax, .8)), .16 + .06 * rnd())); cut(q, add(q, unit(add([-e[0], -e[1], 0], ax, .8)), .16 + .06 * rnd())); if (i % 2) cut(mix(p, q, .1 + rnd() * .3), mix(p, q, .55 + rnd() * .3)); }
    tone = 0; ball(add(mix(a, b, .5), [0, 0, .12]), .23, 60);
  }); });
  part("middle", "legs", -.1, () => { tone = 1; both(() => {
    const a = [1.35, .35, .1], k = [2.38, -.06, .5], m = [2.95, -1.5, .6], f = [3.46, -1.98, .7]; sleeve(a, k, .2, .14, 9, 2); ball(k, .2, 200); shell(k, [.15, .15, .15]); sleeve(k, m, .17, .13, 10, 4); ball(m, .19, 170); sleeve(m, f, .13, .08, 8, 2); ball(f, .11, 60); claw(f, unit([1, -.15, 0]), 1);
  }); tone = 0; });
  const HEAD = [0, .1, 1.1], FACE = [1.18, 1.32, .78], jaw = (p, v) => { const k = 1 + .16 * Math.sin(v) - .3 * Math.max(0, -Math.sin(v)) ** 3; return [p[0] * k, p[1], p[2]]; };
  part("head", "head", 1, () => {
    const S = egg(HEAD, FACE, jaw); shell([0, .16, 1.0], [1.1, 1.2, .7]);
    both(() => {
      panels(S, [0, 1.25], [-1.3, 1.42], 15, 26, .84); hairs(S, [.1, 1.3], [.7, 1.45], 170, .17, 0); hairs(S, [.2, 1.1], [-1.2, -.6], 70, .12, 1);
      for (const [y, w] of [[-.42, .66], [-.5, .62], [-.86, .5]]) path(Array.from({ length: 9 }, (_, i) => { const x = w * i / 8; return [x, y - .16 * Math.sin(i / 8 * 1.57), 1.95 - x * x * .35]; }), [0, 0, 1]);
      path([[.5, -1.02, 1.72], [.62, -1.3, 1.7], [.36, -1.62, 1.72], [.1, -1.5, 1.78], [.16, -1.2, 1.8], [.5, -1.02, 1.72]], [0, 0, 1]); for (let i = 0; i < 6; i++) cut([.2 + i * .05, -1.2 - i * .03, 1.8], [.18 + i * .05, -1.48 + i * .01, 1.76], [0, 0, 1]);
    });
    tone = 1; sleeve([0, -1.36, 1.82], [0, -2.5, 1.9], .1, .045, 8, 4); tone = 0;
  });
  part("eyes", "eyes", 1.4, () => both(() => {
    const c = [1.28, .42, 1.12], r = [.56, 1.04, .56], tilt = (p) => [p[0] * .96 + p[1] * .2, p[1] * .97 - p[0] * .2, p[2]], S = egg(c, r, tilt); shell([1.28, .42, 1.1], [.5, 1.0, .5]);
    comb(S, [-1.35, 1.75], [-1.35, 1.35], 24, 34); for (const u of [-1.38, 1.4]) path(Array.from({ length: 19 }, (_, i) => S(u, -1.4 + i * .1556)[0]));
  }));
  part("clock", "clock", 1.8, () => { for (const [x, y, z, r] of [[0, 1.42, 1.62, .13], [-.27, 1.6, 1.42, .1], [.27, 1.6, 1.42, .1]]) { for (const k of [1, .72, .4]) ring([x, y, z], [0, .35, 1], r * k, 14); for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283; cut([x + Math.cos(w) * r, y + Math.sin(w) * r, z], [x + Math.cos(w) * r * 1.35, y + Math.sin(w) * r * 1.35, z]); } } });
  part("front", "legs", 2, () => { tone = 1; both(() => {
    const a = [1.32, -.42, 1.2], k = [1.72, -.62, 1.5], m = [1.68, -1.32, 1.6], f = [1.74, -1.68, 1.65]; ball(a, .2, 190); shell(a, [.15, .15, .15]); sleeve(a, k, .15, .15, 8, 1); ball(k, .17, 150); sleeve(k, m, .17, .14, 12, 2); for (const x of [-.25, .25]) sleeve([k[0] + x, k[1] - .22, k[2]], [k[0] + x, k[1] - .52, k[2]], .06, .06, 6, 1); ball(f, .13, 90); for (const s of [-1, 1]) claw(f, unit([s, -.03, 0]), .95);
  }); tone = 0; });
  part("feelers", "feelers", 2.6, () => both(() => {
    const a = [.32, .78, 1.86], k = [.98, 1.92, 2.3], pts = [k, [1.35, 2.02, 2.5], [1.72, 1.98, 2.7], [2.06, 1.82, 2.86], [2.36, 1.56, 3.0], [2.58, 1.24, 3.1]]; ring(a, [0, 0, 1], .15, 12); ring(a, [0, 0, 1], .09, 10); sleeve(a, k, .07, .06, 7, 3); tone = 1; ball(k, .1, 46); tone = 0; for (let i = 1; i < pts.length; i++) sleeve(pts[i - 1], pts[i], .062, .058, 7, 2); ring(pts.at(-1), [0, 0, 1], .05, 8);
  }));

  const size = () => PARTS.reduce((n, p) => n + p.lines.reduce((m, l) => m + l.length / 9, 0), 0);
  const ANCHOR = { wings: [-2.5, 2.62, -1], eyes: [1.5, .62, 1.7], clock: [0, 1.5, 1.7], feelers: [-2.06, 1.82, 2.86], baskets: [3.54, -1.05, -.4], cell: [0, -2.0, .1] };
  const SHADE = [.13, .24, .37, .52, .72];

  const lens = (view, spin) => { const [cy, sy, cx, sx] = [Math.cos(spin.yaw), Math.sin(spin.yaw), Math.cos(spin.pitch), Math.sin(spin.pitch)]; return { turn: (x, y, z) => { const a = x * cy + z * sy, b = z * cy - x * sy; return [a, y * cx - b * sx, b * cx + y * sx]; }, put: ([x, y, z]) => { const k = EYE / (EYE - z) * 100 * spin.zoom; return [view.x(MID[0]) + x * k * view.s, view.y(MID[1]) - y * k * view.s]; } }; };
  /* From the board of the still to the pixels of the canvas. */
  function board(w, h) { const [x, y, a, b] = w < h * 1.15 ? NARROW : VIEW, s = Math.min(w / a, h / b), dx = (w - a * s) / 2, dy = (h - b * s) / 2; return { s, x: (v) => dx + (v - x) * s, y: (v) => dy + (v - y) * s, narrow: w < h * 1.15 }; }
  const anchors = (w, h, spin) => { const v = board(w, h), L = lens(v, spin), all = {}; for (const [k, p] of Object.entries(ANCHOR)) all[k] = L.put(L.turn(...p)); return all; };

  /* A quarter of the strokes at a time, from the back to the front. */
  const SHARE = 4;
  function wire(c, view, spin, show, chosen, share) {
    const L = lens(view, spin), px = Math.max(.8, view.s), order = PARTS.map((p) => [p, L.turn(0, 0, p.z)[2]]).sort((a, b) => a[1] - b[1]), all = size() / SHARE; let sum = 0;
    for (const [p] of order) {
      const mine = Math.min(SHARE - 1, Math.floor(sum / all)) === share; sum += p.lines[0].length / 9 + p.lines[1].length / 9; if (!mine) continue;
      if (show.off.includes(p.key)) continue;
      c.fillStyle = "rgba(20,20,21,.8)";
      if (show.solid) for (const [m, r] of p.shells) {
        /* The edge of an egg, seen from here. */
        const [ax, ay, az] = [L.turn(r[0], 0, 0), L.turn(0, r[1], 0), L.turn(0, 0, r[2])], w = unit([ax[2] / (r[0] * r[0]), ay[2] / (r[1] * r[1]), az[2] / (r[2] * r[2])]), e = unit(over(w, Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), f = over(w, e); c.beginPath();
        for (let i = 0; i < 28; i++) { const t = i / 28 * 6.283, q = [0, 1, 2].map((k) => e[k] * Math.cos(t) + f[k] * Math.sin(t)), [x, y] = L.put(L.turn(m[0] + q[0] * r[0], m[1] + q[1] * r[1], m[2] + q[2] * r[2])); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.fill();
      }
      const on = chosen === p.key;
      p.lines.forEach((l, t) => {
        if (!l.length) return;
        const rows = SHADE.map(() => new Path2D()), all = t || on ? new Path2D() : null;
        for (let i = 0; i < l.length; i += 9) {
          const still = !l[i + 6] && !l[i + 7] && !l[i + 8], face = still ? .7 : L.turn(l[i + 6], l[i + 7], l[i + 8])[2]; if (face < -.04 && show.solid) continue;
          const [x, y] = L.put(L.turn(l[i], l[i + 1], l[i + 2])), [x2, y2] = L.put(L.turn(l[i + 3], l[i + 4], l[i + 5])), k = Math.max(0, Math.min(4, Math.floor(face * 3.4 + ((i / 9 * 7919) % 13) / 9))); rows[k].moveTo(x, y); rows[k].lineTo(x2, y2); if (all && k > 1) { all.moveTo(x, y); all.lineTo(x2, y2); }
        }
        const rgb = on ? "174,252,255" : t ? "150,234,241" : "196,196,196", more = on ? 1.5 : t ? 1.75 : chosen ? .72 : 1;
        if (all) { c.strokeStyle = `rgba(60,190,210,${on ? .2 : .15})`; c.lineWidth = 4 * px; c.stroke(all); }
        c.lineWidth = Math.max(.7, .95 * px); rows.forEach((r, k) => { c.strokeStyle = `rgba(${rgb},${Math.min(1, SHADE[k] * more)})`; c.stroke(r); });
      });
    }
  }

  /* The drawing board. dance: degrees from the sun, or null; off: reading against the usual, -1 to 1. */
  const draw = (canvas, o) => { let i = 0; do i = turn(canvas, o, i); while (i); };
  /* One turn of the picture on a second canvas; the last one puts it on the screen and says 0. */
  const work = document.createElement("canvas");
  function turn(canvas, o, part) {
    const g = HUM.fit(canvas); if (!g) return 0;
    const { w, h, d } = g; if (work.width !== w || work.height !== h) { if (part) return 0; work.width = w; work.height = h; }
    const c = work.getContext("2d", { willReadFrequently: true }), done = () => { c.getImageData(0, 0, 1, 1); return part + 1; }, v = board(w, h), X = v.x, Y = v.y, px = Math.max(d * .8, v.s), S = (x) => x * v.s;
    const pen = (a, l = 1) => { c.strokeStyle = `rgba(214,214,214,${a})`; c.lineWidth = l * px; }, go = (f) => { c.beginPath(); f(); c.stroke(); }, line = (x, y, x2, y2) => { c.moveTo(X(x), Y(y)); c.lineTo(X(x2), Y(y2)); }, ring = (x, y, r, a = 0, b = 6.2832) => { c.moveTo(X(x) + S(r) * Math.cos(a), Y(y) + S(r) * Math.sin(a)); c.arc(X(x), Y(y), S(r), a, b); };
    const dot = (x, y, r = 2.6) => { c.fillStyle = "#f2f2f2"; c.beginPath(); c.arc(X(x), Y(y), r * px, 0, 7); c.fill(); }, say = (t, x, y, align = "left", ink = "#e4e4e4") => { c.fillStyle = ink; c.textAlign = align; c.font = `${Math.max(11.5 * d, 12.5 * v.s)}px Desk, monospace`; c.fillText(t, X(x), Y(y)); };
    const polar = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [MID[0] + Math.cos(a) * r, MID[1] + Math.sin(a) * r]; };
    const loops = o.show.rings && !v.narrow;
    if (part === 0) {
      c.fillStyle = "#161616"; c.fillRect(0, 0, w, h);
      if (o.show.grid) {
        pen(.095); go(() => { for (let x = 104.5; x < 1178; x += 28.9) line(x, 75, x, 728); for (let y = 106; y < 730; y += 28.9) line(46, y, 1176, y); for (let x = 44; x < 1180; x += 33.17) { line(x, 45, x, 52); line(x, 716, x, 733); } });
        pen(.5, 1.6); go(() => { line(27, 45, 1183, 45); line(27, 45, 27, 86); line(27, 708, 27, 749); line(27, 749, 1183, 749); line(14, 790.5, 1183, 790.5); }); pen(.42, 1.2); go(() => { ring(27, 90, 4.4); ring(27, 704, 4.4); ring(1179, 90, 4.4); for (let x = 27; x < 1160; x += 33.17) { ring(x, 770, 4.4); line(x, 774.4, x, 799); } });
        c.setLineDash([6 * px, 5 * px]); pen(.16); go(() => { line(1179, 95, 1179, 728); line(184.6, 178, 184.6, 720); line(147.5, 364, 147.5, 730); line(251, 378, 251, 730); }); pen(.27); go(() => { line(92, 285, 575, 285); line(80, 346, 266, 346); line(80, 528, 420, 528); line(640, 114, 1074, 114); line(836, 231, 1055, 231); line(500, 579, 1055, 579); line(560, 695, 1074, 695); }); c.setLineDash([]);
        pen(.27); go(() => { line(14, 169.5, 176, 169.5); ring(184.6, 169.5, 8.6); line(14, 360, 143, 360); ring(147.5, 360, 4.4); line(14, 368, 242, 368); ring(251, 368, 8.6); line(27, 119, 27, 675); });
      }
      if (loops) {
        /* The family of circles at the left: nested, all touching. */
        c.save(); c.beginPath(); c.rect(X(25), 0, w, h); c.clip(); pen(.9, 1.5); go(() => ring(79, 406.5, 121.7)); pen(.32); go(() => { ring(79, 345.6, 61); ring(79, 467.4, 61); ring(79, 376, 30.4); ring(79, 353.5, 8); ring(79, 368, 7.6); ring(79, 364.5, 4); ring(79, 391, 15.4); }); c.restore();
        for (const y of [284.8, 345.4, 375.8, 406.4, 528]) { c.fillStyle = "#161616"; pen(.95, 1.4); c.beginPath(); c.arc(X(79), Y(y), 1.9 * px, 0, 7); c.fill(); c.stroke(); }
      }
      return done();
    }
    if (part <= SHARE) { wire(c, v, o.spin, o.show, o.part, part - 1); return done(); }
    if (o.show.rings) {
      pen(.62, 1.4); go(() => ring(...MID, 291)); pen(.3); go(() => { ring(...MID, 278); ring(...MID, 334); });
      pen(.55); go(() => { for (let i = 0; i < 120; i++) line(...polar(i * 3 + 1, 291), ...polar(i * 3 + 1, 295.5)); }); pen(.28, 1.1); go(() => { for (let i = 0; i < 72; i++) { line(...polar(i * 5 + 2, 367), ...polar(i * 5 + 1.6, 371.5)); if (i % 2) ring(...MID, 301, i * .0873, i * .0873 + .05); } });
      pen(.42, 1.1); for (const [deg, from] of [[-52, 40], [68, 110], [128, 60], [248, 110]]) { go(() => line(...polar(deg, from), ...polar(deg, 334))); dot(...polar(deg, 291), 1.8); dot(...polar(deg, 334), 2.4); }
      for (const deg of [-38.4, 22, 82, 141.6, 202, 261.8]) { const [x, y] = polar(deg, 291); c.fillStyle = "#161616"; pen(.95, 1.7); c.beginPath(); c.arc(X(x), Y(y), 3.6 * px, 0, 7); c.fill(); c.stroke(); go(() => line(...polar(deg, 296), ...polar(deg, 304))); }
      /* The dance: up is the way to the sun, the line is the way they went. */
      const A = o.dance ? o.dance.angle : 8; pen(o.dance ? .95 : .6, o.dance ? 1.8 : 1.2); if (o.dance) c.strokeStyle = "#aefcff"; go(() => { line(...polar(A, 334), ...polar(A, 118)); line(...polar(A + 180, 334), ...polar(A + 180, 168)); }); dot(...polar(A, 291), 2); dot(...polar(A, 334), 3.2); dot(...polar(A + 180, 291), 2); dot(...polar(A + 180, 334), 3.2);
      if (o.dance) {
        pen(.75, 1.4); go(() => { ring(...polar(0, 334), 6); for (let i = 0; i < 8; i++) { const [x, y] = polar(0, 334), a = i * .785; c.moveTo(X(x) + Math.cos(a) * 9 * px, Y(y) + Math.sin(a) * 9 * px); c.lineTo(X(x) + Math.cos(a) * 13 * px, Y(y) + Math.sin(a) * 13 * px); } });
        c.strokeStyle = "rgba(174,252,255,.8)"; c.lineWidth = 2 * px; c.beginPath(); c.arc(X(MID[0]), Y(MID[1]), S(312), -Math.PI / 2, (A - 90) * Math.PI / 180, A < 0); c.stroke();
        const [x, y] = polar(A, 356), left = x < MID[0], wide = Math.max(70, 70 * d / v.s), tall = Math.max(14, 14 * d / v.s); c.fillStyle = "rgba(15,16,17,.86)"; c.fillRect(X(left ? x - wide : x - 5), Y(y - tall), S(wide + 5), S(tall * 2.3)); say(`${Math.abs(A)}° ${A < 0 ? "left" : "right"}`, x, y, left ? "right" : "left", "#aefcff"); say(`${o.dance.run.toFixed(1)} s`, x, y + tall, left ? "right" : "left", "#aefcff"); say("sun", MID[0] + (A < 0 ? 18 : -18), 76, A < 0 ? "left" : "right");
      }
    }
    if (loops) {
      /* The dial at the right: the dot in the middle is the usual, the other one the reading. */
      c.save(); c.beginPath(); c.rect(0, 0, X(1173), h); c.clip(); pen(.5, 1.2); go(() => ring(1074.5, 405, 291)); c.restore();
      const y = 405 - (o.off ?? 0) * 290, odd = Math.abs(o.off ?? 0) > .1; pen(.3); go(() => { ring(1074.5, 405, 38); ring(1074.5, 405, 19); ring(1055.4, y, 19); });
      pen(.85, 1.5); go(() => { line(1074.5, 117, 1074.5, 692); line(1055.4, 234, 1055.4, 576); }); if (odd) { c.strokeStyle = "#aefcff"; go(() => line(1055.4, 405, 1055.4, y)); } pen(.9, 2); if (odd) c.strokeStyle = "#aefcff"; go(() => line(928, y, 1055.4, y)); dot(1074.5, 405, 2.8); dot(1055.4, y, odd ? 4 : 2.8);
      for (const [x, yy] of [[1074.5, 114], [1055.4, 231], [1055.4, 579], [1074.5, 695]]) { c.fillStyle = "#161616"; pen(.95, 1.4); c.beginPath(); c.arc(X(x), Y(yy), 2.5 * px, 0, 7); c.fill(); c.stroke(); }
      say("+1.00", 1078, 107, "right"); say("+0.60", 1058, 224, "right"); say("-0.60", 1058, 596, "right"); say("-1.00", 1078, 713, "right");
    }
    g.c.drawImage(work, 0, 0); return 0;
  }
  return { draw, turn, anchors, board, PARTS, size };
})();
