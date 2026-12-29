/* FOOTPATH — the relief. Heights, streams and trails are computed from one seed, and the map, the slope under the
   sight, the cost of a route and the walk all read the same numbers. No DOM here. Units are metres; x goes east,
   y goes south. */
"use strict";

const RELIEF = (() => {
  const W = 2560, H = 1920;           // the region
  const CELL = 8, CW = W / CELL, CH = H / CELL;     // grid of the drainage and of the trails
  const TEX = 2, TW = W / TEX, TH = H / TEX;        // grid of the ground: what is seen and what is walked
  const BLOCK = 64, BW = W / BLOCK, BH = H / BLOCK; // squares of the relay cover

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---- noise: one lattice of random values, read smoothly ---- */
  function lattice(seed) {
    const g = new Float32Array(65536);
    let s = seed >>> 0;
    for (let i = 0; i < g.length; i++) {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      g[i] = ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1;
    }
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      let u = x - xi, v = y - yi;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
      const a = g[y0 | x0], b = g[y1 | x0];
      const p = a + (g[y0 | x1] - a) * u, q = b + (g[y1 | x1] - b) * u;
      return p + (q - p) * v;
    };
  }

  /* ---- a heap of cells, lowest first ---- */
  function heap() {
    const keys = [], vals = [];
    return {
      get size() { return keys.length; },
      push(k, v) {
        let i = keys.length; keys.push(k); vals.push(v);
        while (i) { const p = (i - 1) >> 1; if (keys[p] <= k) break; keys[i] = keys[p]; vals[i] = vals[p]; i = p; }
        keys[i] = k; vals[i] = v;
      },
      pop() {
        const top = vals[0], k = keys.pop(), v = vals.pop(), n = keys.length;
        if (n) {
          let i = 0;
          for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && keys[c + 1] < keys[c]) c++; if (keys[c] >= k) break; keys[i] = keys[c]; vals[i] = vals[c]; i = c; }
          keys[i] = k; vals[i] = v;
        }
        return top;
      },
    };
  }
  const NEAR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

  function make(seed, places) {
    const n = lattice(seed), N = CW * CH;
    const fbm = (x, y, o) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * n(x * f + 17.3 * i, y * f + 9.1 * i); a *= .5; f *= 2.03; } return s; };
    const ridge = (x, y, o) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { const r = 1 - Math.abs(n(x * f + 31.7 * i, y * f + 5.3 * i)); s += a * r * r; a *= .5; f *= 2.03; } return s; };

    /* The form of the land: a range from the south-west to the north-east, low meadows on both sides, and a flat
       coast in the north-east. */
    const h = new Float32Array(N);
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const x = i * CELL, y = j * CELL, wx = x + 150 * fbm(x / 420, y / 420, 3), wy = y + 150 * fbm(x / 420 + 40, y / 420 + 7, 3);
      const across = (wx * .62 + wy * .78 - 1640) / 1000;                       // 0 on the crest
      const range = Math.exp(-(across * across) * 7.5) * (.72 + .5 * fbm(x / 700 + 3, y / 700, 2));
      const south = ease(1150, 1800, wy) * .35;
      const flat = ease(1500, 2150, wx) * (1 - ease(700, 1250, wy));
      const body = 34 + 215 * range + 80 * south + 62 * fbm(wx / 330, wy / 330, 5) + 150 * range * (ridge(wx / 260, wy / 260, 5) - .45);
      h[j * CW + i] = mix(body, 22 + 10 * fbm(x / 200, y / 200, 3), flat * .92);
    }

    /* Drainage. Fill the hollows from the edge inwards; every cell then drains to the cell that reached it. */
    const fill = Float32Array.from(h), to = new Int32Array(N).fill(-1), done = new Uint8Array(N), order = new Int32Array(N), q = heap();
    let count = 0;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if (!i || !j || i === CW - 1 || j === CH - 1) { const c = j * CW + i; done[c] = 1; q.push(fill[c], c); }
    while (q.size) {
      const c = q.pop(), ci = c % CW, cj = (c / CW) | 0;
      order[count++] = c;
      for (const [dx, dy] of NEAR) {
        const i = ci + dx, j = cj + dy;
        if (i < 0 || j < 0 || i >= CW || j >= CH) continue;
        const d = j * CW + i;
        if (done[d]) continue;
        done[d] = 1; to[d] = c; fill[d] = Math.max(h[d], fill[c] + .002); q.push(fill[d], d);
      }
    }
    const flow = new Float32Array(N).fill(1);
    for (let k = N - 1; k >= 0; k--) if (to[order[k]] >= 0) flow[to[order[k]]] += flow[order[k]];

    /* Gullies: water digs where it gathers. Streams get a bed, a width and a depth from what drains into them. */
    const deep = new Float32Array(N);
    for (let c = 0; c < N; c++) {
      h[c] = mix(h[c], fill[c], .6) * .82 - 2.1 * Math.log2(1 + flow[c] / 6);
      const pool = fill[c] * .82 - h[c];
      if (flow[c] > 520) {
        const r = flow[c] > 9000 ? 2 : flow[c] > 3000 ? 1.5 : flow[c] > 1200 ? 1 : .6, d = clamp(.16 * Math.log2(flow[c] / 300), .2, 1.25), ci = c % CW, cj = (c / CW) | 0;
        for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
          const dist = Math.hypot(i, j), e = c + j * CW + i;
          if (dist > r + .5 || ci + i < 0 || ci + i >= CW || cj + j < 0 || cj + j >= CH) continue;
          deep[e] = Math.max(deep[e], d * (1 - dist / (r + 1.2)));
        }
      }
      if (pool > 26) deep[c] = Math.max(deep[c], Math.min(1.6, pool / 30));
    }

    /* The ground, every two metres: the grid read with a small wander, so that no stream runs along a ruler. */
    const g = new Float32Array(TW * TH), water = new Float32Array(TW * TH), tone = new Uint8ClampedArray(TW * TH * 3), rock = new Float32Array(TW * TH), east = new Int8Array(TW * TH), south = new Int8Array(TW * TH), up = new Int8Array(TW * TH);
    const read = (a, x, y) => {
      x = clamp(x / CELL, 0, CW - 1.001); y = clamp(y / CELL, 0, CH - 1.001);
      const i = x | 0, j = y | 0, u = x - i, v = y - j, c = j * CW + i;
      return (a[c] * (1 - u) + a[c + 1] * u) * (1 - v) + (a[c + CW] * (1 - u) + a[c + CW + 1] * u) * v;
    };
    for (let j = 0, c = 0; j < TH; j++) for (let i = 0; i < TW; i++, c++) {
      const x = i * TEX, y = j * TEX, wx = x + 13 * n(x / 46, y / 46), wy = y + 13 * n(x / 46 + 50, y / 46 + 90);
      const base = read(h, wx, wy), slope = Math.hypot(read(h, wx + 9, wy) - read(h, wx - 9, wy), read(h, wx, wy + 9) - read(h, wx, wy - 9)) / 18;
      const stone = ease(.34, .75, slope + .16 * n(x / 60, y / 60)) * ease(60, 130, base);
      const wet = read(deep, wx, wy);
      rock[c] = stone; water[c] = wet > .1 ? wet : 0;
      g[c] = base + (wet > .1 ? 0 : (n(x / 34, y / 34) * 2.6 + n(x / 15, y / 15) * 1.5 + n(x / 7, y / 7) * .8) * (.35 + 1.6 * stone + Math.min(.5, slope)) + n(x / 4, y / 4) * .3);
    }

    const at = (a, x, y) => a[clamp(Math.round(y / TEX), 0, TH - 1) * TW + clamp(Math.round(x / TEX), 0, TW - 1)];
    /* Houses: a level yard and a few boxes, so that a place is part of the ground. */
    for (const p of places) {
      const z = at(g, p.x, p.y), put = (dx, dy, w, d, up) => {
        const a = p.turn || 0, ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(Math.hypot(w, d) / 2 / TEX) + 1, ox = p.x + dx * ca - dy * sa, oy = p.y + dx * sa + dy * ca;
        for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
          const X = i * TEX, Y = j * TEX, u = X * ca + Y * sa, v = -X * sa + Y * ca;
          if (Math.abs(u) > w / 2 || Math.abs(v) > d / 2) continue;
          const e = clamp(Math.round((oy + Y) / TEX), 0, TH - 1) * TW + clamp(Math.round((ox + X) / TEX), 0, TW - 1);
          g[e] = up ? z + up : mix(g[e], z, .9); water[e] = 0; rock[e] = up ? -1 : -.5;
        }
      };
      put(0, 0, p.yard || 70, (p.yard || 70) * .7, 0);
      for (const b of p.boxes) put(...b);
    }

    /* Colour: dark meadow, grey stone, slate flats, black water; and which way each piece faces (colours from the frame). */
    for (let j = 0, c = 0; j < TH; j++) for (let i = 0; i < TW; i++, c++) {
      const l = c - (i > 0), r = c + (i < TW - 1), u = c - (j > 0 ? TW : 0), d = c + (j < TH - 1 ? TW : 0);
      const dx = (g[r] - g[l]) / (2 * TEX) * 1.25, dy = (g[d] - g[u]) / (2 * TEX) * 1.25, k = 1 / Math.sqrt(1 + dx * dx + dy * dy);
      const x = i * TEX, y = j * TEX, s = Math.max(0, rock[c]);
      const moss = clamp(.55 + .6 * n(x / 90, y / 90) + .35 * n(x / 19, y / 19), 0, 1), low = ease(58, 30, g[c]);
      let R = mix(mix(36, 70, moss), 122, s), G = mix(mix(44, 76, moss), 121, s), B = mix(mix(34, 34, moss), 116, s);
      R = mix(R, 28, low * .85); G = mix(G, 40, low * .85); B = mix(B, 48, low * .85);
      if (rock[c] < 0) { R = 58; G = 70; B = 76; }
      if (rock[c] === -1) { R = 112; G = 124; B = 128; }
      if (water[c]) { R = 9; G = 17; B = 24; }
      const f = 1 + .3 * n(x / 5, y / 5); // grain
      tone[c * 3] = R * f; tone[c * 3 + 1] = G * f; tone[c * 3 + 2] = B * f; east[c] = dx * k * 127; south[c] = dy * k * 127; up[c] = k * 127;
    }

    const relief = { W, H, TEX, TW, TH, BLOCK, BW, BH, g, water, rock, tone, flow, east, south, up, lit: 0, ink: new Uint32Array(TW * TH), cover: new Uint8Array(BW * BH) };
    relief.height = (x, y) => {
      x = clamp(x / TEX, 0, TW - 1.001); y = clamp(y / TEX, 0, TH - 1.001);
      const i = x | 0, j = y | 0, u = x - i, v = y - j, c = j * TW + i;
      return (g[c] * (1 - u) + g[c + 1] * u) * (1 - v) + (g[c + TW] * (1 - u) + g[c + TW + 1] * u) * v;
    };
    relief.depth = (x, y) => at(water, x, y);
    relief.stony = (x, y) => Math.max(0, at(rock, x, y));
    /* How steep the ground is, whatever the direction of the walk; read over sixteen metres. */
    relief.grade = (x, y) => Math.hypot(relief.height(x + 8, y) - relief.height(x - 8, y), relief.height(x, y + 8) - relief.height(x, y - 8)) / 16;
    relief.trails = [];
    return relief;
  }

  /* The colour of every piece of ground: its light, for a view turned by `turn`, and the relay cover. What the relay
     covers shows in full; the rest is dark blue squares, as in the frame. */
  function paint(relief, turn = relief.lit) {
    const { ink, tone, cover, east, south, up, water } = relief, s = BLOCK / TEX, c0 = Math.cos(turn), s0 = Math.sin(turn);
    const lx = (.62 * c0 - .5 * s0) / 127, ly = (.62 * s0 + .5 * c0) / 127, lz = .6 / 127;
    relief.lit = turn;
    for (let j = 0, c = 0; j < TH; j++) {
      const row = ((j / s) | 0) * BW;
      for (let i = 0; i < TW; i++, c++) {
        let l = east[c] * lx + south[c] * ly + up[c] * lz;
        l = l < 0 ? 0 : l; l = water[c] ? .8 + .5 * l : .36 + 1.08 * l * l;
        const k = cover[row + ((i / s) | 0)], r = tone[c * 3] * l, g = tone[c * 3 + 1] * l, b = tone[c * 3 + 2] * l;
        ink[c] = k === 2 ? 0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)
          : k === 1 ? 0xff000000 | (b * .62 + 30) << 16 | (g * .58 + 15) << 8 | (r * .5 + 4)
            : 0xff000000 | (b * .12 + 42) << 16 | (g * .1 + 23) << 8 | (r * .08 + 3);
      }
    }
  }

  /* Cover grows in squares around a point; the edge is ragged but always the same. */
  function lift(relief, x, y, radius) {
    for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) {
      const d = Math.hypot((i + .5) * BLOCK - x, (j + .5) * BLOCK - y) + ((i * 73 + j * 151) % 17) * 9;
      const c = j * BW + i, k = d < radius ? 2 : d < radius + 420 ? 1 : 0;
      if (k > relief.cover[c]) relief.cover[c] = k;
    }
    paint(relief);
  }

  /* ---- the view: straight projection, any turn, from straight above down to a low angle ----
     view = { x, y: the metre under the sight; zoom: px per metre; turn; tilt: 0 above … 1.1 low; sx, sy: the sight } */
  function basis(relief, v) {
    return { c: Math.cos(v.turn), s: Math.sin(v.turn), flat: Math.cos(v.tilt), up: Math.sin(v.tilt), z: relief.height(v.x, v.y) };
  }
  function project(relief, v, x, y, z = relief.height(x, y)) {
    const b = basis(relief, v), dx = x - v.x, dy = y - v.y;
    return [v.sx + (dx * b.c + dy * b.s) * v.zoom, v.sy + ((-dx * b.s + dy * b.c) * b.flat - (z - b.z) * b.up) * v.zoom];
  }
  /* Each column is walked from the viewer to the horizon and painted upwards, so near ground hides far ground. */
  function draw(relief, v, out, w, h) {
    const { g, ink } = relief, b = basis(relief, v), zoom = v.zoom, inv = 1 / zoom, step = 1 / (zoom * b.flat);
    const over = 420 * b.up * zoom, rows = Math.ceil(h + over * 1.4), first = h - v.sy + b.z * b.up * zoom * .9 + 40 * b.up * zoom, cosz = b.up * zoom;
    for (let i = 0; i < w; i++) {
      const u = (i - v.sx) * inv;
      let d = first * step, x = (v.x + u * b.c - d * b.s) / TEX, y = (v.y + u * b.s + d * b.c) / TEX;
      const mx = step * b.s / TEX, my = -step * b.c / TEX;
      let top = h, flatY = v.sy + first;
      for (let k = 0; k < rows && top > 0; k++, x += mx, y += my, flatY--) {
        const inside = x >= 0 && y >= 0 && x < TW && y < TH, c = inside ? (y | 0) * TW + (x | 0) : 0;
        let sy = inside ? flatY - (g[c] - b.z) * cosz : flatY;
        if (sy >= top) continue;
        sy = sy < 0 ? 0 : sy | 0;
        const col = inside ? ink[c] : 0xff120a02;
        for (let p = (top - 1) * w + i, e = sy * w + i; p >= e; p -= w) out[p] = col;
        top = sy;
      }
      for (let p = (top - 1) * w + i; p >= 0; p -= w) out[p] = 0xff120a02;
    }
  }
  /* The metre under a point of the screen. */
  function pick(relief, v, px, py) {
    const b = basis(relief, v), u = (px - v.sx) / v.zoom;
    const from = (py - v.sy) / v.zoom / b.flat + 460 * b.up / b.flat;
    let x = v.x, y = v.y;
    for (let d = from; ; d -= 2) {
      x = v.x + u * b.c - d * b.s; y = v.y + u * b.s + d * b.c;
      const sy = v.sy + (d * b.flat - (relief.height(x, y) - b.z) * b.up) * v.zoom;
      if (sy <= py || d < from - 4000) break;
    }
    return [clamp(x, 4, W - 4), clamp(y, 4, H - 4)];
  }

  /* ---- walking: what one metre of ground costs ---- */
  /* Metres a minute on a slope (Tobler's hiking function), less in water, on stone and with a load. `load` is the
     share of the most one can carry. */
  function pace(slope, depth, stone, load) {
    return 100 * Math.max(.17, Math.exp(-3.5 * Math.abs(slope + .05))) * (1 - .38 * load * load) / (1 + 2.4 * depth) * (1 - .22 * stone);
  }
  /* Breath, out of 100, for one metre: climbing with weight, and pushing through water. */
  function effort(slope, depth, load) {
    return .008 + (.012 + .105 * Math.max(0, slope) + .02 * Math.max(0, -slope - .25)) * (.45 + load) + .06 * depth;
  }
  function sample(relief, a, b, load = 0) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(len / 8)), out = [];
    let z = relief.height(...a);
    for (let i = 1; i <= k; i++) {
      const x = mix(a[0], b[0], i / k), y = mix(a[1], b[1], i / k), z1 = relief.height(x, y), d = len / k, slope = (z1 - z) / d, depth = relief.depth(x, y), stone = relief.stony(x, y);
      out.push({ x, y, z: z1, d, slope, depth, stone, grade: relief.grade(x, y), min: d / pace(slope, depth, stone, load), breath: d * effort(slope, depth, load) });
      z = z1;
    }
    return out;
  }
  /* 0 easy, 1 slow, 2 hard. The same rule colours the marks around the sight, the route and its profile. */
  const hard = (s) => (s.depth > .55 || Math.abs(s.slope) > .55 || s.grade > .85 ? 2 : s.depth > .12 || Math.abs(s.slope) > .3 || s.grade > .5 ? 1 : 0);

  function leg(relief, a, b, load) {
    const s = sample(relief, a, b, load), sum = { samples: s, d: 0, up: 0, down: 0, min: 0, breath: 0, water: 0, steep: 0, hard: 0 };
    let z = relief.height(...a);
    for (const p of s) {
      sum.d += p.d; sum.min += p.min; sum.breath += p.breath; sum.water = Math.max(sum.water, p.depth); sum.steep = Math.max(sum.steep, Math.abs(p.slope));
      if (p.z > z) sum.up += p.z - z; else sum.down += z - p.z;
      if (hard(p) === 2) sum.hard += p.d;
      z = p.z;
    }
    return sum;
  }

  /* The easiest way between two places over the drainage grid; the old trails of the map are made with it. */
  function trail(relief, a, b) {
    const N = CW * CH, cost = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), q = heap();
    const cell = ([x, y]) => clamp(Math.round(y / CELL), 0, CH - 1) * CW + clamp(Math.round(x / CELL), 0, CW - 1);
    const s = cell(a), e = cell(b), ex = e % CW, ey = (e / CW) | 0;
    cost[s] = 0; q.push(0, s);
    while (q.size) {
      const c = q.pop();
      if (c === e) break;
      const ci = c % CW, cj = (c / CW) | 0, x = ci * CELL, y = cj * CELL, z = relief.height(x, y);
      for (const [dx, dy, m] of NEAR) {
        const i = ci + dx, j = cj + dy;
        if (i < 0 || j < 0 || i >= CW || j >= CH) continue;
        const d = j * CW + i, X = i * CELL, Y = j * CELL, slope = Math.abs(relief.height(X, Y) - z) / (m * CELL), depth = relief.depth(X, Y);
        const k = cost[c] + m * (1 + 22 * slope * slope + 9 * depth + 1.2 * relief.stony(X, Y));
        if (k < cost[d] - 1e-4) { cost[d] = k; from[d] = c; q.push(k + Math.hypot(i - ex, j - ey), d); }
      }
    }
    const way = [];
    for (let c = e; c >= 0; c = from[c]) way.push([(c % CW) * CELL, ((c / CW) | 0) * CELL]);
    way.reverse(); way[0] = a; way[way.length - 1] = b;
    /* round the corners of the grid */
    let line = way.filter((_, i) => i % 3 === 0 || i === way.length - 1);
    for (let k = 0; k < 2; k++) line = line.flatMap((p, i) => (i === 0 || i === line.length - 1 ? [p] : [[mix(line[i - 1][0], p[0], .75), mix(line[i - 1][1], p[1], .75)], [mix(p[0], line[i + 1][0], .25), mix(p[1], line[i + 1][1], .25)]]));
    return line;
  }

  return { W, H, BLOCK, make, paint, lift, project, draw, pick, pace, effort, sample, leg, hard, trail, clamp, mix, ease };
})();
if (typeof module !== "undefined") module.exports = RELIEF;
