"use strict";
/* BECAINA: own pictures. Nothing here is traced or copied from the game. Small
   scenes are computed when they are first shown, and reduced to the 216
   colours that browsers of the time could count on, with error diffusion.
   A picture is { w, h, p }: one 32-bit pixel per dot, 0 is transparent.
   This file runs twice: in the page, and in a worker that does the counting.
   Until the worker answers, a picture has its size and no dots. */

(function () {
  const pack = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  const memo = new Map();
  const col = (hex) => {
    let c = memo.get(hex);
    if (c === undefined) {
      const n = parseInt(hex.length === 4 ? hex.replace(/[^#]/g, "$&$&").slice(1) : hex.slice(1), 16);
      memo.set(hex, c = pack(n >> 16, (n >> 8) & 255, n & 255));
    }
    return c;
  };
  const rgb = (hex) => { const c = col(hex); return [(c & 255) / 255, ((c >> 8) & 255) / 255, ((c >> 16) & 255) / 255]; };
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const step = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  /* ---- noise ---- */
  const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const cloud = (x, y) => noise(x, y) * .5 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .2;

  /* ---- from colours to the 216 of the time ---- */
  function reduce(w, h, f, amount = .8) {
    const p = new Uint32Array(w * h);
    let row = new Float32Array((w + 2) * 3), next = new Float32Array((w + 2) * 3);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = f(x, y);
        if (!c) continue;
        const o = [0, 0, 0];
        for (let k = 0; k < 3; k++) {
          const i = (x + 1) * 3 + k, want = c[k] * 5 + row[i], got = clamp(Math.round(want), 0, 5), e = clamp(want - got, -.6, .6) * amount;
          o[k] = got * 51;
          row[i + 3] += e * 7 / 16; next[i - 3] += e * 3 / 16; next[i] += e * 5 / 16; next[i + 3] += e / 16;
        }
        p[y * w + x] = pack(o[0], o[1], o[2]);
      }
      [row, next] = [next, row];
      next.fill(0);
    }
    return { w, h, p };
  }

  /* ---- solid shapes, lit from above: walks a ray until it touches ---- */
  let D = 0, M = 0;
  const put = (d, m) => { if (d < D) { D = d; M = m; } };
  const cut = (d) => { if (-d > D) D = -d; };
  const len = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
  const ball = (x, y, z, r) => len(x, y, z) - r;
  const egg = (x, y, z, a, b, c) => { const k = len(x / a, y / b, z / c); return (k - 1) * Math.min(a, b, c); };
  const box = (x, y, z, a, b, c, r = 0) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r, w = Math.abs(z) - c + r; return len(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r; };
  const rod = (x, y, z, ax, ay, az, bx, by, bz, r) => {
    const vx = bx - ax, vy = by - ay, vz = bz - az, k = clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / (vx * vx + vy * vy + vz * vz));
    return len(x - ax - vx * k, y - ay - vy * k, z - az - vz * k) - r;
  };
  const drum = (u, v, t, r, h) => { const a = len(u, v) - r, b = Math.abs(t) - h; return Math.min(Math.max(a, b), 0) + len(Math.max(a, 0), Math.max(b, 0)); };
  const ring = (u, v, t, R, r) => len(len(u, v) - R, t) - r;

  function solid(w, h, scene, mats, { pitch = -.25, yaw = 0, zoom = 1, cx = 0, cy = 0, back = null, line = null, glow = 0, amount = .8 } = {}) {
    const [sp, cp, sy, cyw] = [Math.sin(-pitch), Math.cos(pitch), Math.sin(yaw), Math.cos(yaw)];
    const turn = (x, y, z) => { const y1 = y * cp - z * sp, z1 = y * sp + z * cp; return [x * cyw + z1 * sy, y1, -x * sy + z1 * cyw]; };
    const at = (x, y, z) => { D = 9; M = 0; scene(x, y, z); return D; };
    const lit = turn(-.45, .72, -.53), dir = turn(0, 0, 1), half = h / 2 * zoom;
    const seen = new Uint8Array(w * h);
    const pic = reduce(w, h, (px, py) => {
      const o = turn((px + .5 - w / 2) / half + cx, -(py + .5 - h / 2) / half + cy, -3);
      let t = 0, d = 0;
      for (let i = 0; i < 48 && t < 6; i++) { d = at(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t); if (d < .006) break; t += d * .85; }
      if (d >= .02 || t >= 6) return back && back(px / w, py / h, px, py);
      seen[py * w + px] = 1;
      const [x, y, z] = [o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t], e = .01;
      const here = at(x, y, z), m = mats[M], c = typeof m === "function" ? m(x, y, z) : m;
      let nx = at(x + e, y, z) - here, ny = at(x, y + e, z) - here, nz = at(x, y, z + e) - here;
      const n = len(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
      const dif = Math.max(0, nx * lit[0] + ny * lit[1] + nz * lit[2]);
      const k = 2 * (nx * lit[0] + ny * lit[1] + nz * lit[2]), spec = Math.pow(Math.max(0, -((k * nx - lit[0]) * dir[0] + (k * ny - lit[1]) * dir[1] + (k * nz - lit[2]) * dir[2])), 18);
      const s = c[3] ? 1 : .3 + .8 * dif + glow, g = c[3] ? 0 : spec * .45;
      return [clamp(c[0] * s + g), clamp(c[1] * s + g), clamp(c[2] * (s + .06) + g)];
    }, amount);
    return line ? outline(pic, col(line), back ? seen : null) : pic;
  }

  /* One dot of dark line around a shape. */
  function outline(s, c, seen) {
    const out = { w: s.w, h: s.h, p: s.p.slice() }, on = (x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && (seen ? seen[y * s.w + x] : s.p[y * s.w + x]);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.p[y * s.w + x] = c;
    return out;
  }
  const flip = (s) => { const p = new Uint32Array(s.p.length); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) p[y * s.w + x] = s.p[y * s.w + s.w - 1 - x]; return { w: s.w, h: s.h, p }; };
  const recolour = (s, f) => { const p = new Uint32Array(s.p.length); for (let i = 0; i < p.length; i++) if (s.p[i]) { const c = s.p[i]; p[i] = f(c & 255, (c >> 8) & 255, (c >> 16) & 255); } return { w: s.w, h: s.h, p }; };
  const scale = (s, w, h) => { const p = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p[y * w + x] = s.p[Math.floor((y + .5) * s.h / h) * s.w + Math.floor((x + .5) * s.w / w)]; return { w, h, p }; };
  const stamp = (to, s, dx, dy) => { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.p[y * s.w + x], X = x + dx, Y = y + dy; if (c && X >= 0 && Y >= 0 && X < to.w && Y < to.h) to.p[Y * to.w + X] = c; } return to; };

  /* Pictures drawn by hand, dot by dot: one letter per colour. */
  const dots = (key, ...rows) => {
    const w = Math.max(...rows.map((r) => r.length)), p = new Uint32Array(w * rows.length);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (key[ch]) p[y * w + x] = col(key[ch]); }));
    return { w, h: rows.length, p };
  };

  /* ---- colouring of the headlines ---- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
  /* fill: colours from top to bottom. edge: lines around, from the inside out. drop: [x, y, colour] */
  function paint(mask, { fill, edge = [], drop = null, across = false, grain = 0 }) {
    const pad = edge.length + (drop ? Math.max(Math.abs(drop[0]), Math.abs(drop[1])) : 0), w = mask.w + pad * 2, h = mask.h + pad * 2;
    const p = new Uint32Array(w * h), cols = fill.map(col);
    for (let y = 0; y < mask.h; y++) for (let x = 0; x < mask.w; x++) if (mask.m[y * mask.w + x]) {
      const k = (across ? x / mask.w : y / mask.h) * (cols.length - 1) + (grain ? (cloud(x / 5, y / 5) - .5) * grain : 0), i = clamp(Math.floor(k), 0, cols.length - 1);
      p[(y + pad) * w + x + pad] = cols[Math.min(cols.length - 1, k - i > bayer(x, y) ? i + 1 : i)];
    }
    let out = { w, h, p };
    for (const e of edge) out = outline(out, col(e));
    if (drop) { const c = col(drop[2]), under = { w, h, p: new Uint32Array(w * h) }; stamp(under, recolour(out, () => c), drop[0], drop[1]); out = stamp(under, out, 0, 0); }
    return out;
  }

  /* ---- the things of this web ---- */
  const INK = "#312454";
  const tile = (w, h, f, amount) => reduce(w, h, f, amount);

  /* A marrow with a dent in the shape of a duck, and Janet the ladybird. */
  const marrow = (w, h) => solid(w, h, (x, y, z) => {
    const bend = y + .1 * x * x, d = egg(x, bend, z, 1.42, .52, .5);
    put(d, 1);
    cut(ball(x - .42, y + .02, z + .62, .24)); cut(ball(x - .1, y - .2, z + .6, .15)); cut(egg(x + .1, y - .19, z + .56, .12, .045, .1));
    put(rod(x, y, z, 1.32, -.12, 0, 1.62, .2, 0, .075), 2);
    put(egg(x + .82, y - .36, z + .34, .13, .1, .12), 3);
    put(ball(x + .96, y - .32, z + .38, .055), 4);
  }, [[1, 1, 1],
    (x, y, z) => { const a = Math.atan2(z, y + .1 * x * x), s = Math.sin(a * 9 + noise(x * 6, a * 3) * 1.2); return s > .25 ? [.8, .86, .3] : mix([.13, .42, .12], [.3, .6, .16], noise(x * 5, a * 5)); },
    [.55, .6, .25], (x, y) => (len(x + .87, y - .42) < .035 || len(x + .76, y - .4) < .035 || Math.abs(x + .82) < .012 ? [.08, .05, .08] : [.95, .12, .08]), [.08, .05, .1]],
  { pitch: -.12, zoom: .6, cx: .08, cy: .08, back: (u, v) => {
    if (v > .7) return mix([.62, .46, .3], [.4, .26, .16], (v - .7) * 2.4 + noise(u * 60, v * 14) * .5);        /* table */
    if (v > .665) return [.24, .15, .12];
    if (u > .7 && u < .94 && v > .16) return Math.abs((u - .82) * 9) % .55 < .06 || v < .19 ? [.3, .2, .16] : mix([.55, .36, .22], [.42, .26, .16], noise(u * 70, v * 6)); /* shed */
    if (v > .42 + noise(u * 9, 2) * .16) return mix([.12, .36, .16], [.36, .56, .2], noise(u * 40, v * 26));      /* hedge */
    return mix([.5, .68, .92], [.96, .9, .86], v * 1.9 + cloud(u * 5, v * 7) * .5 - .2);
  } });

  const sheep = (w, h, hue = null) => solid(w, h, (x, y, z) => {
    for (let i = 0; i < 9; i++) { const a = i * .7; put(ball(x + .16 + Math.cos(a) * .42, y - .12 - Math.sin(a) * .25, z + (i % 3) * .12, .3), 1); }
    put(egg(x - .62, y - .22, z + .3, .25, .32, .26), 2);
    put(rod(x, y, z, .5, .42, -.28, .28, .3, -.2, .07), 2); put(rod(x, y, z, .78, .42, -.28, .98, .32, -.2, .07), 2);
    put(ball(x - .52, y - .3, z + .54, .085), 3); put(ball(x - .75, y - .3, z + .54, .085), 3);
    put(ball(x - .53, y - .29, z + .62, .035), 4); put(ball(x - .74, y - .29, z + .62, .035), 4);
    for (const lx of [-.5, -.24, .06, .26]) put(rod(x, y, z, lx, -.2, lx * .3, lx, -.74, lx * .3, .07), 2);
    put(ball(x - .62, y - .56, z + .22, .15), 1);
  }, [[1, 1, 1], hue || ((x, y) => mix([.93, .92, .9], [.7, .74, .86], noise(x * 14, y * 14))), [.2, .17, .25], [1, 1, 1, 1], [.05, .05, .1, 1]], { pitch: -.16, zoom: .92, line: INK });

  const clock = (s, tilt) => solid(s, s, (X, Y, z) => {
    const c = Math.cos(tilt), n = Math.sin(tilt), x = X * c - Y * n, y = X * n + Y * c;
    put(drum(x, y, z, .6, .2), 1); put(drum(x, y, z + .2, .5, .03), 2);
    for (const k of [-1, 1]) {
      put(Math.max(ball(x - k * .42, y - .66, z, .27), -(y - .6 + (x * k - .42) * .55)), 3);
      put(rod(x, y, z, k * .34, -.5, 0, k * .56, -.86, 0, .07), 3);
    }
    put(rod(x, y, z, 0, .62, 0, 0, .95, 0, .045), 4); put(ball(x, y - .95, z, .1), 4);
  }, [[1, 1, 1], [.88, .14, .2], (X, Y) => {
    const c = Math.cos(tilt), n = Math.sin(tilt), x = X * c - Y * n, y = X * n + Y * c, r = len(x, y), a = Math.atan2(y, x), near = (b, l, t) => r < l && Math.cos(a - b) > 0 && Math.abs(Math.sin(a - b)) * r < t;
    if (near(.18, .28, .045) || near(-1.05, .42, .03) || r < .06) return [.1, .06, .2, 1];
    return r > .4 && Math.abs(Math.sin(a * 6)) < .12 ? [.2, .12, .3, 1] : [.99, .97, .86, 1];
  }, [.95, .74, .16], [.5, .45, .55]], { pitch: -.1, yaw: .12, zoom: .88, line: INK });

  const bowl = (w, h) => solid(w, h, (x, y, z) => {
    put(Math.max(ball(x, y - .12, z, .82), y - .12), 1); cut(Math.max(ball(x, y - .12, z, .74), y - .16));
    put(drum(x, z, y + .02, .74, .03), 2); put(drum(x, z, y + .72, .36, .06), 1);
    for (let i = 0; i < 6; i++) put(box(x - Math.cos(i * 1.9) * .4, y - .03, z - Math.sin(i * 1.9) * .4, .07, .06, .07, .02), 3 + i % 2);
    put(rod(x, y, z, .3, .02, -.1, 1.05, .78, .2, .045), 5);
  }, [[1, 1, 1], (x, y, z) => (Math.abs(y + .2 + Math.sin(Math.atan2(z, x) * 9) * .06) < .05 ? [.16, .3, .7] : [.94, .92, .9]), (x, y, z) => mix([.95, .55, .12], [.86, .4, .08], noise(x * 9, z * 9)), [.2, .6, .2], [.98, .86, .5], [.75, .75, .82]], { pitch: -.62, zoom: .86, cy: -.12, line: INK });

  const mug = (w, h) => solid(w, h, (x, y, z) => {
    put(drum(x, z, y, .5, .55), 1); cut(drum(x, z, y - .2, .42, .5)); put(drum(x, z, y - .36, .42, .02), 2);
    put(ring(x - .58, y, z, .28, .08), 1);
    put(egg(x + .1, y - .42, z + .06, .16, .07, .13), 3); put(egg(x - .16, y - .42, z - .06, .14, .07, .12), 3);
  }, [[1, 1, 1], (x, y) => (Math.abs(y + .1) < .13 ? [.98, .84, .3] : [.25, .45, .78]), [.36, .18, .1], [1, .93, .94]], { pitch: -.5, zoom: .92, line: INK });

  const torch = (w, h) => solid(w, h, (x, y, z) => {
    put(drum(y, z, x + .55, .22, .85), 1); put(drum(y, z, x + .1, .235, .05), 3);
    put(Math.max(len(y, z) - (.22 + Math.max(0, x - .25) * .55), Math.abs(x - .55) - .32), 2); put(drum(y, z, x - .86, .36, .03), 4); put(box(x + .5, y - .22, z, .12, .05, .07, .02), 3);
  }, [[1, 1, 1], (x) => (Math.sin(x * 40) > .2 ? [.85, .2, .25] : [.6, .1, .2]), [.8, .8, .88], [.25, .25, .3], [1, 1, .7, 1]], { pitch: -.2, yaw: -.35, zoom: .62, cx: -.05, line: INK });

  const glove = (w, h, c) => solid(w, h, (x, y, z) => {
    put(box(x, y + .05, z, .36, .34, .14, .13), 1);
    [[-.27, .62], [-.09, .78], [.09, .76], [.27, .6]].forEach(([a, b]) => put(rod(x, y, z, a, .2, 0, a * 1.25, b, 0, .1), 1));
    put(rod(x, y, z, .3, -.1, 0, .66, .22, -.05, .1), 1); put(box(x, y + .55, z, .32, .2, .15, .07), 2);
  }, [[1, 1, 1], (x, y) => (Math.sin(x * 26) * Math.sin(y * 26) > .35 ? c.map((v) => v * .72) : c), (x) => (Math.sin(x * 40) > 0 ? c.map((v) => v * .6) : [.94, .9, .84])], { pitch: -.12, zoom: .95, line: INK });

  const gramophone = (w, h) => solid(w, h, (x, y, z) => {
    put(box(x + .1, y + .6, z, .62, .24, .5, .03), 1); put(drum(x + .1, z, y + .34, .46, .03), 2); put(drum(x + .1, z, y + .3, .15, .02), 3);
    put(rod(x, y, z, .5, -.35, .1, .5, .02, .1, .06), 4);
    const u = (x - .2) * .8 + (y - .35) * .6, r = len(-(x - .2) * .6 + (y - .35) * .8, z - .05), R = .08 + step(-.7, .7, -u) * .62;
    put(Math.max(Math.abs(r - R) - .035, Math.abs(u) - .62) * .7, 5);
  }, [[1, 1, 1], (x, y) => mix([.55, .28, .12], [.75, .42, .18], noise(x * 3, y * 24)), (x, y, z) => (Math.sin(len(x + .1, z) * 70) > .3 ? [.08, .07, .12] : [.2, .19, .26]), [.86, .2, .3], [.8, .7, .3], (x, y) => mix([.98, .78, .2], [.8, .35, .5], step(.7, -.5, x + y * .3))], { pitch: -.38, yaw: .2, zoom: .86, cy: .06, line: INK });

  /* The helper: a moth with a nightcap who looks after the lamp. */
  const moth = (w, h, lift) => solid(w, h, (x, y, z) => {
    const ax = Math.abs(x), f = lift;
    put(egg(ax - .5, y - .02 - ax * f, z - .22, .5, .34, .05), 1); put(egg(ax - .4, y + .42 - ax * f * .4, z - .2, .34, .26, .05), 1);
    put(egg(x, y + .3, z, .24, .42, .22), 2); put(ball(x, y + .04, z + .02, .27), 3);
    put(ball(x, y - .32, z, .3), 2);
    put(ball(ax - .14, y - .34, z + .22, .13), 4); put(ball(ax - .13, y - .34, z + .325, .055), 5);
    put(rod(x, y, z, x < 0 ? -.12 : .12, .55, 0, x < 0 ? -.42 : .42, .86, -.05, .035), 6);
    const cx = x - (y - .5) * .45, k = clamp((y - .5) / .5); put(Math.max(len(cx, z) - .29 * (1 - k * .86), Math.abs(y - .74) - .25) * .8, 7); put(ring(x, z, y - .52, .25, .06), 8); put(ball(x - .27, y - 1.02, z, .09), 8);
    put(rod(x, y, z, .18, -.12, -.15, .5, -.3, -.4, .045), 6); put(rod(x, y, z, -.18, -.12, -.15, -.3, -.42, -.3, .045), 6);
    put(box(x - .52, y + .5, z + .42, .12, .17, .12, .03), 9); put(ring(x - .52, y + .28, z + .42, .07, .02), 6);
  }, [[1, 1, 1],
    (x, y) => { const a = Math.abs(x), r = len(a - .58, y - .06); return r < .06 ? [.1, .06, .2] : r < .12 ? [.98, .85, .4] : r < .16 ? [.6, .2, .4] : mix([.86, .72, .56], [.62, .42, .4], step(.3, .95, a) + noise(a * 16, y * 16) * .3 - .1); },
    (x, y) => mix([.95, .88, .74], [.74, .6, .5], step(.1, .9, noise(x * 9, y * 22))), (x, y) => (Math.sin(x * 30 + y * 8) > 0 ? [.1, .72, .62] : [.06, .5, .5]), [.98, .98, 1], [.06, .04, .14, 1], [.46, .3, .3],
    (x, y) => (Math.sin(y * 34) > 0 ? [.36, .3, .74] : [.55, .5, .92]), [.98, .97, .94], (x, y) => (Math.abs(x - .52) > .09 || Math.abs(y + .5) > .13 ? [.36, .26, .2] : [1, .86, .3, 1])],
  { pitch: -.08, zoom: .84, cy: .1, line: INK });

  /* A coin of forty winks: the shut eye. turn 0–1 */
  const coin = (s, turn) => solid(s, s, (x, y, z) => { put(drum(x, y, z, .86, .1), 1); }, [[1, 1, 1], (x, y) => {
    const r = len(x, y); if (r > .72) return [.98, .62, .08];
    const lid = y + .1 - x * x * .55 + .16; if (Math.abs(lid) < .09 && Math.abs(x) < .56) return [.4, .16, .62];
    for (const [a, k] of [[-.36, -.5], [0, 0], [.36, .5]]) if (Math.abs(x - a - (-.3 - y) * -k) < .06 && y < -.2 && y > -.5) return [.4, .16, .62];
    return [1, .84, .3];
  }], { pitch: 0, yaw: turn * Math.PI, zoom: .95, line: "#7a3d10", amount: .5 });

  /* ---- backgrounds of the desk, 480 × 270 ---- */
  /* Hills under a quilt, a moon with a bed beside it. */
  function quilt(w, h) {
    const W = 480, dx = (W - w) >> 1, hills = [[.5, .1, 1.1, 0, [.36, .34, .66]], [.6, .12, .8, 3.3, [.5, .42, .7]], [.74, .15, .55, 7.1, [1, 1, 1]]];
    const quiltCol = ["#cc3366", "#ffcc66", "#339999", "#ff9966", "#6666cc", "#ffffcc", "#99cc66", "#cc6699"].map(rgb);
    const crest = (i, u) => { const [b, a, f, o] = hills[i]; return b + Math.sin(u * 6 * f + o) * a * .55 + Math.sin(u * 13 * f + o * 2) * a * .2; };
    const crests = hills.map((_, i) => Float32Array.from({ length: w + 11 }, (_, x) => crest(i, (x + dx) / W)));
    const pic = reduce(w, h, (px, py) => {
      const u = (px + dx) / W, v = py / h, sx = u * 1.78;
      for (let i = 2; i >= 0; i--) {
        const c = crests[i][px];
        if (v < c) continue;
        const far = 2 - i, depth = 1 / (v - c + .1 + far * .05), a = (u - .5) * depth * (2.6 + far) + i * 5 + v * 2, b = depth * (1.5 + far * .6), ia = Math.floor(a), ib = Math.floor(b), fa = a - ia, fb = b - ib;
        const seam = Math.min(fa, 1 - fa, fb, 1 - fb), base = quiltCol[Math.floor(hash(ia + i * 31, ib) * 8)], kind = hash(ib, ia * 3 + i);
        let q = kind < .3 ? ((Math.floor(fa * 6) + Math.floor(fb * 6)) & 1 ? mix(base, [1, 1, 1], .4) : base) : kind < .5 ? (len(fa - .5, fb - .5) < .26 ? mix(base, [1, 1, .9], .7) : base) : base;
        if (seam < .05) q = mix(q, [.2, .1, .3], .5); else if (seam < .13 && Math.sin((fa + fb) * 60) > 0) q = [1, .97, .88];
        const puff = .62 + .5 * Math.sin(Math.min(1, seam * 3) * 1.57), slope = clamp((crests[i][px + 10] - c) * 9, -.3, .3);
        return mix(q.map((k) => clamp(k * (puff + slope + .08))), [.42, .4, .78], far * .3);
      }
      const m = len(sx - 1.32, v - .21), glow = Math.exp(-m * 5);
      let sky = mix([.1, .1, .36], [.98, .55, .58], clamp(v * 1.75 - .02));
      sky = mix(sky, [1, .86, .72], step(.48, .8, cloud(u * 5 + v * 2, v * 13)) * clamp(v * 2.4));
      if (v < .42 && hash(px + dx, py) > .9975) return [1, 1, .9];
      if (m < .13 && len(sx - 1.375, v - .185) > .115) return mix([1, .95, .72], [.9, .75, .5], noise(u * 60, v * 40) * .7);
      return mix(sky, [1, .9, .7], glow * .55);
    }, .85);
    stamp(pic, sheep(74, 62), (w >> 1) - 176, Math.round(h * .5));
    stamp(pic, flip(sheep(40, 34)), (w >> 1) - 60, Math.round(h * .47));
    stamp(pic, lamp(40, 104), (w >> 1) + 60, Math.round(h * .42));
    return pic;
  }
  const lamp = (w, h) => solid(w, h, (x, y, z) => {
    put(rod(x, y, z, 0, -2.4, 0, 0, 1.15, 0, .07), 1); put(drum(x, z, y + 2.3, .32, .16), 1); put(drum(x, z, y - 1.1, .2, .05), 1);
    put(Math.max(len(x, z) - (.24 + (y - 1.2) * .22), Math.abs(y - 1.5) - .32), 2);
    put(Math.max(len(x, z) - .48 * clamp((2.25 - y) / .42), Math.abs(y - 2) - .2) * .7, 1); put(ball(x, y - 2.24, z, .07), 1);
  }, [[1, 1, 1], [.26, .2, .42], (x, y) => (len(x, y - 1.45) < .16 ? [1, 1, .85, 1] : [1, .84, .36, 1])], { pitch: -.06, zoom: .4, line: "#1a1233" });

  /* Two-colour check. The colours of the game's check are not used. */
  const gingham = (w, h) => tile(w, h, (x, y) => { const a = (x >> 4) & 1, b = (y >> 4) & 1; return a & b ? [.8, .4, .6] : a | b ? ((x + y) & 1 ? [.8, .4, .6] : [1, .8, .8]) : [1, .8, .8]; }, 0);

  /* Bought at the shop: the bottom of a very deep bath. */
  const bath = (w, h) => {
    const pic = reduce(w, h, (x, y) => {
      const u = x / 480, v = y / h, floor = .72 + Math.sin(u * 5) * .02, light = Math.pow(Math.abs(Math.sin(u * 30 + v * 6 + noise(u * 14, v * 9) * 5)), 6) * (1 - v * .6);
      if (v < floor) { const gx = Math.abs(((x / 40) % 1) - .5), gy = Math.abs(((y / 30) % 1) - .5); return mix(mix([.3, .82, .86], [.06, .2, .52], v * 1.2), [.9, 1, 1], light * .35 + (gx > .47 || gy > .47 ? .18 : 0)); }
      const d = 1 / (v - floor + .12), a = Math.floor((u - .5) * d * 3), b = Math.floor(d * 2.4); return mix((a + b) & 1 ? [.86, .92, .9] : [.1, .4, .56], [.06, .3, .55], .35 - light * .3);
    });
    for (let i = 0; i < 4; i++) stamp(pic, duck(34 + i * 9), Math.round(w * (.12 + i * .22)), Math.round(h * (.2 + (i % 2) * .22)));
    return pic;
  };
  const duck = (s) => solid(s, s, (x, y, z) => {
    put(egg(x + .05, y + .28, z, .62, .4, .42), 1); put(ball(x - .3, y - .3, z, .33), 1); put(rod(x, y, z, -.55, -.1, 0, -.78, .16, 0, .1), 1);
    put(egg(x - .68, y - .25, z, .2, .07, .14), 2); put(ball(x - .42, y - .4, z + .27, .06), 3);
  }, [[1, 1, 1], [1, .84, .1], [1, .42, .1], [.05, .05, .1, 1]], { zoom: .9, line: "#7a3d10" });

  /* ---- icons of the desk, 26 × 26, and of the programs, 14 × 14 ---- */
  const icon = (scene, mats, more = {}) => solid(26, 26, scene, mats, { pitch: -.35, yaw: .3, zoom: .86, line: "#1f173d", amount: .45, ...more });
  const ICONS = {
    web: () => icon((x, y, z) => { put(ball(x, y, z, .66), 1); cut(ball(x - .38, y - .2, z + .3, .56)); put(ring(x, z, y + x * .28, .92, .07), 2); put(ball(x - .3, y - .3, z + .2, .15), 3); },
      [[1, 1, 1], [1, .84, .4], [.54, .3, .84], [.6, .94, 1, 1]], { yaw: 0 }),
    board: () => icon((x, y, z) => { put(box(x, y + .1, z, .42, .5, .4, .05), 1); put(box(x, y + .7, z, .5, .1, .48, .04), 2); put(Math.max(len(x, z) - .6 * clamp((.95 - y) / .5), Math.abs(y - .65) - .22) * .7, 2); put(ring(x, y - .95, z, .17, .05), 2);
      for (const a of [-.4, .4]) for (const b of [-.38, .38]) put(rod(x, y, z, a, -.6, b, a, .45, b, .06), 2); }, [[1, 1, 1], (x, y) => (len(x, y + .1) < .22 ? [1, 1, .85, 1] : [1, .8, .25, 1]), [.42, .4, .86]], { zoom: .78, cy: .1 }),
    files: () => icon((x, y, z) => { put(box(x, y + .12, z, .82, .5, .32, .1), 1); put(box(x - .4, y + .12, z, .07, .53, .35, .02), 2); put(box(x + .4, y + .12, z, .07, .53, .35, .02), 2); put(Math.max(Math.abs(ring(x, y - .38, z, .22, .06)), -9) && ring(x, y - .38, z, .22, .06), 2); }, [[1, 1, 1], [.9, .42, .2], [.98, .78, .22]], { zoom: .92 }),
    settings: () => icon((x, y, z) => { put(box(x, y, z, .74, .74, .2, .1), 1); [[-.4, .3], [0, -.24], [.4, .1]].forEach(([a, b]) => { put(box(x - a, y, z + .22, .05, .55, .02), 2); put(drum(x - a, y - b, z + .28, .16, .08), 3); }); }, [[1, 1, 1], [.6, .78, .98], [.19, .14, .33], [.98, .3, .62]], { pitch: -.25 }),
    radio: () => icon((x, y, z) => { put(box(x, y + .15, z, .84, .5, .3, .12), 1); put(drum(x + .34, y + .15, z + .3, .32, .04), 2); put(box(x - .4, y - .06, z + .3, .28, .14, .03, .02), 3); put(drum(x - .28, y + .36, z + .3, .1, .06), 2); put(drum(x - .54, y + .36, z + .3, .1, .06), 2); put(rod(x, y, z, .5, .3, .1, .86, .95, .1, .035), 4); },
      [[1, 1, 1], (x, y) => mix([.6, .3, .14], [.8, .46, .2], noise(x * 3, y * 20)), (x, y) => (Math.sin(y * 40) > 0 ? [.94, .88, .7] : [.4, .24, .16]), [.6, 1, .5, 1], [.8, .8, .86]], { cy: .08 }),
    roller: () => icon((x, y, z) => { put(drum(y - .3, z, x, .34, .62), 1); put(drum(y - .3, z, x, .1, .74), 2); put(rod(x, y, z, .74, .3, 0, .74, -.1, 0, .06), 2); put(rod(x, y, z, .74, -.1, 0, 0, -.2, 0, .06), 2); put(rod(x, y, z, 0, -.25, 0, 0, -.85, 0, .13), 3); }, [[1, 1, 1], (x, y) => (noise(x * 14, y * 14) > .68 ? [.4, .36, .5] : [.98, .97, .94]), [.7, .7, .8], [.02, .81, .61]], { yaw: .15 }),
    moth: () => scale(moth(52, 52, .5), 26, 26),
    bin: () => icon((x, y, z) => { put(Math.max(len(x, z) - (.52 + y * .16), Math.abs(y + .1) - .62), 1); cut(Math.max(len(x, z) - .44 - y * .16, -(y + .5))); put(ring(x, z, y - .52, .6, .07), 2); }, [[1, 1, 1], (x, y, z) => ((Math.floor(Math.atan2(z, x) * 7) + Math.floor(y * 8)) & 1 ? [.93, .72, .4] : [.7, .46, .22]), [.98, .82, .5]], { pitch: -.45, cy: -.08 }),
  };

  /* ---- the five rules, 60 × 24, and the three steps of the check, 48 × 32 ---- */
  const blank = (w, h, c = 0) => ({ w, h, p: new Uint32Array(w * h).fill(c) });
  const RULES = [
    () => { const d = duck(24), t = blank(60, 24); stamp(t, d, 1, 0); stamp(t, recolour(flip(d), (r, g, b) => pack(b, g, r)), 35, 0); return stamp(t, dots({ a: "#f77a40" }, "..a.....", "..aa....", "aaaaa...", "..aa.a..", "..a..aa.", "...aaaaa", ".....aa.", ".....a.."), 26, 8); },
    () => { const t = blank(60, 24), r = { r: "#cc3344", o: "#ff9966" }; stamp(t, glove(20, 23, [.6, .5, .9]), 40, 1); stamp(t, recolour(moonface(22, true, true), (a, b, c) => pack(a, b * .6 | 0, c * .5 | 0)), 1, 1);
      return stamp(t, dots(r, "..r.....r", "rr.rr.rr.", "..rooror.", "rrroooorr", "..rooror.", "rr.rr.rr.", "..r.....r"), 26, 8); },
    () => { const t = stamp(blank(60, 24), clock(24, .2), 18, 0), w = dots({ y: "#ffcc33" }, "y...y", ".y..y", ".y..y", ".y..y", "y...y"); stamp(t, w, 9, 6); return stamp(t, flip(w), 46, 6); },
    () => { const t = stamp(blank(60, 24), sheep(30, 24), 24, -2), c = tile(32, 14, (x, y) => (x % 8 === 0 || y === 0 || y === 13 ? [.35, .2, .1] : mix([.7, .45, .2], [.55, .33, .14], noise(x / 2, y * 2)))); return stamp(t, c, 14, 11); },
    () => { const t = stamp(blank(60, 24), coin(23, 0), 5, 0); stamp(t, dots({ b: "#141414" }, "...bb", "..bbb", ".bbbb", "bbbbb", ".bbbb", "bbbb.", ".bb.."), 21, 1);
      return stamp(t, dots({ w: "#ebe4dd", k: "#312454", r: "#cc3344" }, "....wwwwwwwwwwwwwwww", "..wwwwwwwwwwwwwwwwww", ".wwkwwrwwwrwwrrrwwww", "wwkwkwwrwrwwwrwrwwww", ".wwkwwwwrwwwwrwrwwww", "..wwwwwrwrwwwrwrwwww", "....wwrwwwrwwrrrwwww", "....wwwwwwwwwwwwwwww"), 34, 9); },
  ];
  const moonface = (s, sad, cross = false) => solid(s, s, (x, y, z) => { put(ball(x, y, z, .82), 1); }, [[1, 1, 1], (x, y) => {
    if (len(Math.abs(x) - .28, y - .16) < .1 || (cross && Math.abs(y - .28 - Math.abs(x) * .55) < .07 && Math.abs(Math.abs(x) - .32) < .24)) return [.1, .06, .2, 1];
    const m = sad ? y + .42 + x * x * .9 : y + .5 - x * x * .9; return Math.abs(m) < .07 && Math.abs(x) < .4 ? [.1, .06, .2, 1] : [1, .84, .36];
  }], { pitch: 0, line: INK });

  const night = (x, y, w, h) => (y < 5 ? [.52, .1, .18] : y < 15 && y % 3 === 0 ? [.52, .1, .18] : y < 16 ? [.28, .1, .36] : y > h - 11 ? (y === h - 4 ? [.5, .5, .46] : y > h - 4 ? [.18, .14, .32] : [.35, .33, .3]) : [.19, .14, .33]);
  const STEPS = [
    () => stamp(tile(49, 33, (x, y) => night(x, y, 49, 33), 0), jar(24, 26), 13, 1),
    () => { const t = tile(49, 33, (x, y) => (y > 10 && y < 21 ? mix([.8, .86, .98], [.42, .46, .7], Math.abs(y - 13) / 7) : x % 24 > 20 && y > 8 && y < 23 ? [.86, .7, .3] : night(x, y, 49, 33)), .3); return stamp(t, dots({ w: "#ffffff", k: "#312454", r: "#cc3344" }, "wwwwwwwwwwww", "wkwwwwwwwwkw", "wwkwwwwwwkww", "wwwkkrrkkwww", "wwwwwrrwwwww", "wwwwwwwwwwww"), 18, 13); },
    () => stamp(tile(49, 33, (x, y) => night(x, y, 49, 33), 0), ICONS.board(), 11, 1),
  ];
  const jar = (w, h) => solid(w, h, (x, y, z) => { put(drum(x, z, y + .1, .55, .62), 1); put(drum(x, z, y - .68, .46, .12), 2); }, [[1, 1, 1], (x, y) => (Math.abs(x + .36) < .06 ? [1, 1, 1, 1] : len(x - .05, y + .3) < .26 ? [.3, .7, .3, 1] : [.62, .8, .94]), [.9, .3, .3]], { pitch: -.3, zoom: .9, line: "#1f173d" });

  /* ---- tiles behind the pages ---- */
  const TILES = {
    paper: () => tile(48, 48, (x, y) => mix([.99, .95, .84], [.93, .86, .72], noise(x % 48 / 3, y % 48 / 3))),
    night: () => tile(96, 96, (x, y) => (hash(x, y) > .997 ? [.95, .9, .7] : mix([.08, .07, .25], [.2, .12, .4], .5 + .5 * Math.sin(x * Math.PI / 48) * Math.sin(y * Math.PI / 48)))),
    leaf: () => tile(64, 64, (x, y) => { const a = len((x % 32) - 16 + Math.sin(y * Math.PI / 16) * 3, (y % 32) - 16); return a < 9 ? mix([.24, .5, .2], [.4, .66, .26], a / 9) : [.12, .32, .16]; }),
    wood: () => tile(64, 48, (x, y) => (y % 12 === 0 ? [.2, .1, .06] : mix([.5, .3, .15], [.38, .2, .1], .5 + .5 * Math.sin(noise((x < 32 ? x : 64 - x) / 9, (y / 12 | 0) * 3 + y % 12 / 3) * 14)))),
    zig: () => tile(32, 16, (x, y) => ((y + Math.abs((x % 16) - 8)) % 16 < 8 ? [.98, .9, .2] : [.95, .3, .55]), 0),
    felt: () => tile(64, 64, (x, y) => mix([.2, .2, .4], [.26, .24, .46], hash(x, y))),
    wool: () => tile(48, 48, (x, y) => { const a = len((x % 16) - 8, (y % 16) - 8) / 8; return mix([1, .98, .94], [.72, .8, .92], a); }),
    gravel: () => tile(64, 64, (x, y) => mix([.4, .36, .42], [.6, .56, .6], hash(x >> 1, y >> 1))),
    pink: () => tile(32, 32, (x, y) => (len((x % 16) - 8, (y % 16) - 8) < 4 ? [1, 1, 1] : [1, .75, .85]), 0),
  };

  /* The square: lamp posts, an empty bed, three signs. */
  const square = (w, h) => {
    const pic = reduce(w, h, (x, y) => {
      const u = x / w, v = y / h;
      if (v > .72) { const d = 1 / (v - .6), a = Math.floor((u - .5) * d * 1.5 + 20), b = Math.floor(d * 1.4); return mix((a + b) & 1 ? [.55, .48, .72] : [.38, .32, .56], [1, .8, .4], .35 * Math.exp(-Math.pow((u - .5) * 4, 2))); }
      const roofs = .5 + (hash(Math.floor(u * 11), 4) - .5) * .3, k = u * 11 % 1;
      if (v > roofs + Math.abs(k - .5) * .16) return Math.abs(k - .5) < .12 && v > roofs + .14 && v < roofs + .25 ? [1, .85, .4] : mix([.26, .18, .42], [.42, .26, .5], hash(Math.floor(u * 11), 9));
      return hash(x, y) > .992 ? [1, 1, .85] : mix([.1, .1, .34], [.62, .36, .62], v * 1.6);
    });
    for (const k of [.16, .5, .84]) stamp(pic, lamp(36, h - 6), Math.round(w * k) - 18, 2);
    return pic;
  };

  /* Everything by name, with its size: [width, height, how]. */
  const NAMED = {
    marrow: [160, 96, marrow], marrowTurned: [160, 96, () => flip(get("marrow"))],
    sheep: [70, 58, sheep], sheepBig: [150, 128, (w, h) => sheep(w, h, (x, y) => mix([1, .6, .2], [.9, .2, .6], noise(x * 8, y * 8)))],
    clock: [72, 72, (w) => clock(w, 0)], clock1: [72, 72, (w) => clock(w, .12)], clock2: [72, 72, (w) => clock(w, -.12)], clockSmall: [40, 40, (w) => clock(w, .1)],
    bowl: [96, 72, bowl], mug: [46, 46, mug], torch: [90, 46, torch], gramophone: [96, 88, gramophone], duck: [48, 48, duck],
    gloveRed: [44, 52, (w, h) => glove(w, h, [.9, .25, .3])], gloveBlue: [44, 52, (w, h) => flip(glove(w, h, [.3, .5, .85]))], gloveGreen: [44, 52, (w, h) => glove(w, h, [.35, .65, .35])],
    moth0: [80, 84, (w, h) => moth(w, h, .5)], moth1: [80, 84, (w, h) => moth(w, h, .1)], roller: [52, 52, (w, h) => scale(get("icon:roller"), w, h)],
  };
  const KINDS = {
    icon: [26, 26, (k) => ICONS[k]()], mini: [14, 14, (k) => scale(get("icon:" + k), 14, 14)],
    rule: [60, 24, (k) => RULES[k]()], step: [49, 33, (k) => STEPS[k]()], coin: [14, 14, (k) => coin(14, k / 8)], face: [24, 24, (k) => moonface(24, k === "sad")],
    dim: [60, 24, (k) => recolour(get("rule:" + k), (r, g, b) => pack(r * .5 + 10 | 0, g * .5 + 10 | 0, b * .52 + 12 | 0))],
    tile: [0, 0, (k) => TILES[k]()],
    wall: [0, 0, (k, w, h) => ({ quilt, gingham, bath })[k](+w, +h)], square: [0, 0, (w, h) => square(+w, +h)],
  };
  const made = new Map();
  const make = (name) => { const [kind, ...args] = name.split(":"); return NAMED[name] ? NAMED[name][2](NAMED[name][0], NAMED[name][1]) : KINDS[kind][2](...args); };
  function get(name) { let s = made.get(name); if (!s) made.set(name, s = make(name)); return s; }

  if (typeof window === "undefined") {
    self.onmessage = ({ data }) => { const { w, h, p } = get(data), copy = p.slice(); self.postMessage({ name: data, w, h, p: copy }, [copy.buffer]); };
    return;
  }

  let worker = null, waiting = 0, arrived = () => {};
  if (window.Worker) {
    worker = new window.Worker("pictures.js");
    worker.onmessage = ({ data }) => { const s = made.get(data.name); waiting--; s.w = data.w; s.h = data.h; s.p = data.p; arrived(data.name); };
  }
  function pic(name) {
    let s = made.get(name);
    if (s) return s;
    if (!worker) return get(name);
    const size = NAMED[name] || KINDS[name.split(":")[0]];
    if (!size) throw new Error("no picture " + name);
    made.set(name, s = { w: size[0], h: size[1], p: null });
    waiting++;
    worker.postMessage(name);
    return s;
  }

  window.PICTURES = { col, pack, pic, paint, dots, flip, recolour, scale, bayer, hash, waiting: () => waiting, onArrival: (f) => { arrived = f; } };
})();
