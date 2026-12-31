"use strict";
/* CARAPACE — the works. Only geometry and places: no screen, no rules.
   Metres; x east, y up, z south. The place is carved out of solid rock with boxes:
   ROOM opens, FILL closes, and a later line wins over an earlier one. */
(() => {
  const ROOM = 1, FILL = 2, ops = [], lights = [], props = [], signs = [];
  const room = (look, x0, y0, z0, x1, y1, z1) => ops.push([ROOM, look, x0, y0, z0, x1, y1, z1]);
  const fill = (mat, x0, y0, z0, x1, y1, z1) => ops.push([FILL, mat, x0, y0, z0, x1, y1, z1]);
  /* kind: 0 always on, 1 needs the mains, 2 flickers */
  const lamp = (x, y, z, rgb, r, power = 1, kind = 0) => lights.push({ x, y, z, rgb, r, power, kind });

  /* floor, wall, ceiling and base light of each kind of room */
  const LOOKS = {
    shaft: ["plate", "rock", "rock", [.035, .035, .045]],
    hall: ["slab", "block", "ceil", [.055, .055, .06]],
    clean: ["tile", "glaze", "lay", [.08, .085, .085]],
    works: ["plate", "panel", "ceil", [.06, .05, .05]],
    vault: ["slab", "glaze", "ceil", [.04, .055, .06]],
    gas: ["rock", "block", "ceil", [.055, .06, .035]],
    deep: ["rock", "rock", "rock", [.04, .035, .05]],
    out: ["slab", "panel", "ceil", [.07, .07, .07]],
  };

  /* 1. The cage goes down a shaft with three old galleries at its side. */
  room("shaft", -2, 0, -2, 2, 58, 2);
  room("works", -2, 33, 2, 7, 38.5, 15); fill("panel", 2.6, 33, 5, 7, 35.6, 15); fill("crate", -1.8, 33, 9, -.4, 34.4, 10.4); fill("crate", -1.7, 34.4, 9.2, -.7, 35.4, 10.2);
  room("vault", -8, 20.5, 2, 2, 24.6, 13); fill("crate", -1, 20.5, 8, .4, 21.9, 9.4); fill("locker", -8, 20.5, 12.3, -3, 22.6, 13);
  room("works", -2, 8.8, 2, 9, 13.4, 17); fill("panel", 2.4, 8.8, 4.6, 9, 11.5, 17); fill("rubble", -2, 8.8, 11, 0, 9.9, 13);
  lamp(0, 37.8, 7, [1, .62, .3], 12, 1.5); lamp(-1, 24.1, 6, [.45, .85, 1], 12, 1.2); lamp(-5, 24.1, 9, [.45, .85, 1], 9, .8); lamp(0, 12.8, 8, [1, .35, .18], 14, 1.7);
  for (const y of [52, 46, 41, 29, 17, 6]) lamp(-1.7, y, 1.7, [1, .85, .6], 7, .9);

  /* 2. Landing hall and suit room. */
  room("hall", -4, 0, 2, 4, 4, 11); room("hall", 4, 0, 7, 6, 2.8, 9); room("clean", 6, 0, 4, 13.5, 4, 11);
  fill("crate", -3.8, 0, 9.2, -2.4, 1.4, 10.6); fill("crate", -2.2, 0, 9.8, -1.2, 1, 10.8); fill("crate", -3.7, 1.4, 9.5, -2.7, 2.3, 10.4);
  fill("rubble", -4, 0, 4.4, -2.6, .7, 6.6); fill("rubble", -4, .7, 4.8, -3.2, 1.6, 6);
  fill("bench", 2.7, 0, 2.6, 3.8, .9, 4.8);
  fill("locker", 6, 0, 10.3, 9.6, 2.1, 11); fill("bench", 12.6, 0, 4.2, 13.5, .85, 6.4);
  fill("plinth", 9.1, 0, 4.4, 11.1, .28, 6.2); fill("panel", 8.9, 0, 4, 9.1, 3, 4.6); fill("panel", 11.1, 0, 4, 11.3, 3, 4.6);
  lamp(0, 3.7, 5, [1, .85, .6], 9, 1.25, 2); lamp(2, 3.7, 9, [1, .85, .6], 9, 1.1); lamp(5, 2.6, 8, [1, .8, .5], 5, .6);
  lamp(10.1, 3.6, 6, [.75, 1, .95], 7, .95); lamp(8, 3.7, 8.8, [1, .95, .84], 9, .62); lamp(12, 3.7, 8.8, [1, .95, .84], 9, .55);

  /* 3. Store passage, closed with planks. */
  room("hall", 13.5, 0, 7, 14, 2.6, 9); room("hall", 14, 0, 6.5, 23, 3, 9.5);
  fill("block", 19, 0, 6.5, 19.4, 3, 7); fill("block", 19, 0, 9, 19.4, 3, 9.5); fill("block", 19, 2.4, 7, 19.4, 3, 9);
  fill("crate", 15.4, 0, 8.7, 16.2, .8, 9.5); fill("rubble", 20.4, 0, 6.5, 21.6, .5, 7.3);
  lamp(16, 2.8, 8, [1, .82, .55], 7, 1.1, 2); lamp(21.4, 2.8, 8, [1, .55, .3], 6, .8);

  /* 4. The hot gallery: three broken steam pipes across the way. */
  room("works", 23, 0, 3, 41, 6, 13); room("hall", 41, 0, 7, 42, 2.8, 9);
  fill("panel", 25, 0, 3, 40, 3.2, 6); fill("panel", 28, 0, 10, 40, 3.2, 13); fill("plinth", 25, 3.2, 3, 40, 3.5, 5); fill("plinth", 28, 3.2, 11, 40, 3.5, 13);
  fill("bench", 23.6, 0, 11.6, 26.4, .9, 12.6); fill("crate", 38.6, 0, 6, 39.8, 1, 6.9);
  lamp(25, 5.4, 9, [1, .75, .45], 11, 1.35); lamp(31, 5.2, 8, [1, .42, .16], 9, 1.2); lamp(37, 5.2, 8, [1, .5, .22], 10, 1.25); lamp(41.5, 2.5, 8, [1, .8, .5], 4, .6);

  /* 5. The flooded cable vault. */
  room("vault", 42, -1.2, 3, 56, 3.6, 13);
  fill("slab", 42, -1.2, 3, 44, 0, 13); fill("slab", 54, -1.2, 3, 56, 0, 13);
  fill("slab", 44, -1.2, 3, 44.6, -.4, 6); fill("slab", 44.6, -1.2, 3, 45.2, -.8, 6); fill("slab", 53.4, -1.2, 3, 54, -.4, 6); fill("slab", 52.8, -1.2, 3, 53.4, -.8, 6);
  fill("crate", 45.3, -1.2, 9, 46.7, -.1, 10.4); fill("crate", 48.1, -1.2, 8.2, 49.5, -.1, 9.6); fill("crate", 50.9, -1.2, 9, 52.3, -.1, 10.4);
  fill("bench", 42.2, 0, 3.2, 43.6, .9, 4); fill("panel", 55.6, 0, 9.8, 56, 2.4, 11.4);
  lamp(43, 3.3, 8, [.75, .9, 1], 8, .95); lamp(49, 3.2, 6, [.35, .65, 1], 9, .9, 2); lamp(55, 3.3, 10, [1, .3, .2], 6, .8); lamp(55, 3.4, 6.5, [.85, 1, .95], 9, 1.4, 1); lamp(49, 3.4, 9, [.85, 1, .95], 10, 1.2, 1);

  /* 6. The gas gallery: two landings, ducts between them, gas below. */
  room("gas", 54.2, 0, 13, 55.8, 2.6, 13.5); room("gas", 52, -3, 13.5, 58, 3.6, 36);
  fill("slab", 52, -3, 13.5, 58, 0, 16); fill("slab", 52, -3, 33, 58, 0, 36);
  for (let i = 0; i < 7; i++) { fill("slab", 52, -3, 16 + i * .5, 53, -.43 * (i + 1) + .001, 16.5 + i * .5); fill("slab", 57, -3, 32.5 - i * .5, 58, -.43 * (i + 1) + .001, 33 - i * .5); }
  fill("duct", 53.8, -.8, 16, 55.5, 0, 20.3); fill("duct", 55, -.8, 21.4, 56.7, 0, 25.1); fill("duct", 53.5, -.8, 26.2, 55.2, 0, 29.5); fill("duct", 54.7, -.8, 30.6, 56.4, 0, 33);
  for (const [x, z] of [[54.4, 18.6], [55.6, 23.4], [54.1, 28], [55.3, 32]]) fill("plinth", x, -3, z, x + .5, -.8, z + .5);
  lamp(55, 3.3, 15, [.95, 1, .7], 8, 1.1, 1); lamp(55, 3.3, 24, [.8, 1, .45], 11, 1.2, 1); lamp(55, 3.3, 32, [.95, 1, .7], 9, 1.1, 1); lamp(53, 3, 20, [1, .3, .2], 8, .6); lamp(55, -2.2, 26, [.6, .75, .15], 9, .7);

  /* 7. The great shaft and its bridge. */
  room("out", 54, 0, 36, 56, 2.8, 37); room("deep", 46, -26, 37, 64, 10, 55);
  fill("slab", 46, -.6, 37, 64, 0, 41); fill("slab", 46, -.6, 50, 64, 0, 55); fill("rubble", 46, 0, 37, 47.6, 1.1, 39);
  fill("steel", 52.6, 0, 50.2, 53.2, 9.6, 50.8); fill("steel", 56.8, 0, 50.2, 57.4, 9.6, 50.8); fill("steel", 52.6, 9.6, 50.2, 57.4, 10, 50.8);
  fill("crate", 50, 0, 38, 51.2, .9, 39.2);
  lamp(55, 7, 39, [.85, .9, 1], 13, 1.4, 1); lamp(55, 6, 53, [.9, .95, 1], 13, 1.3, 1); lamp(49, 8, 46, [.55, .65, 1], 14, .9); lamp(55, -17, 46, [1, .34, .1], 22, 3.2); lamp(62, 4, 46, [.5, .6, 1], 13, 1.1); lamp(50, 5, 52, [.55, .65, 1], 11, .9);

  /* 8. Down the broken stair, and out. */
  room("out", 54, 0, 55, 56, 2.8, 56); room("hall", 52, -8, 56, 58, 3.6, 64);
  fill("slab", 52, -8, 56, 58, 0, 57.6); fill("slab", 52, -8, 57.6, 54, -2.6, 60.2); fill("slab", 56, -8, 59, 58, -5.3, 62.4); fill("rubble", 52, -8, 62.4, 53.6, -7.2, 64);
  room("out", 54, -8, 64, 56, -5.2, 65); room("out", 50, -8, 65, 60, -3.6, 75); room("shaft", 53, -8, 71, 57, 30, 75);
  fill("crate", 50.2, -8, 73, 51.6, -6.6, 74.6); fill("crate", 51.8, -8, 73.6, 52.8, -7, 74.6);
  lamp(55, 3.2, 57.5, [.9, .95, 1], 8, 1.1, 1); lamp(53, -.4, 61, [1, .8, .5], 7, .8); lamp(55, -4.8, 62.5, [.9, .95, 1], 7, 1, 1);
  lamp(55, -4, 67.5, [.95, 1, .95], 9, 1.3, 1); lamp(55, -4.4, 72, [1, .95, .8], 7, 1.1); lamp(55, 14, 73, [.8, .9, 1], 26, 2.4);

  /* Things without a collision: pipes, lamps, cables. [shape, colour, ...] */
  const pipe = (rgb, r, ...p) => props.push({ shape: "pipe", rgb, r, p });
  const box = (rgb, ...p) => props.push({ shape: "box", rgb, p });
  const TEAL = [.24, .42, .4], RUST = [.55, .3, .18], BRASS = [.75, .6, .28], GREY = [.5, .52, .54], DARK = [.16, .17, .19], WARN = [.86, .66, .14];
  for (const x of [-1.75, 1.75]) pipe(GREY, .07, x, 0, -1.8, x, 58, -1.8);
  pipe(RUST, .16, 1.6, 4.2, 1.8, 1.6, 58, 1.8);
  pipe(TEAL, .2, -3.7, 3.5, 2, -3.7, 3.5, 11); pipe(RUST, .12, -3.2, 3.7, 2, -3.2, 3.7, 11); pipe(TEAL, .14, 14, 2.75, 9.2, 23, 2.75, 9.2);
  for (const [y, z] of [[37.6, 4], [23.9, 11], [12.7, 6]]) { pipe(RUST, .2, -2, y, z, 7, y, z); pipe(TEAL, .14, -2, y + .3, z + 1, 7, y + .3, z + 1); }
  pipe(TEAL, .42, 24, 4.3, 4.2, 41, 4.3, 4.2); pipe(TEAL, .42, 24, 4.3, 11.8, 41, 4.3, 11.8); pipe(RUST, .2, 24, 5.3, 6.6, 41, 5.3, 6.6);
  for (const x of [28, 33, 38]) { pipe(BRASS, .5, x, 4.3, 4.2, x + .25, 4.3, 4.2); pipe(BRASS, .5, x, 4.3, 11.8, x + .25, 4.3, 11.8); }
  for (const [x, z, d] of [[29, 6.12, 1], [32.6, 9.88, -1], [36.2, 6.12, 1]]) { pipe(RUST, .13, x, 4.2, z - d * .5, x, 3.3, z); pipe(RUST, .13, x, 3.3, z, x, .5, z); for (const y of [2.6, 1.7, .75]) pipe(GREY, .17, x, y, z, x, y + .08, z); }
  for (const z of [3.5, 12.4]) for (const y of [2.6, 2.9, 3.2]) pipe(DARK, .07, 42, y, z, 56, y, z);
  pipe(RUST, .3, 57.5, 2.6, 13.5, 57.5, 2.6, 36); pipe(TEAL, .2, 52.4, 2.9, 13.5, 52.4, 2.9, 36);
  for (const z of [19, 24, 29]) pipe(DARK, .08, 52, -2.7, z, 58, -2.7, z);
  for (const [z, d] of [[41, -1], [50, 1]]) for (const [a, b] of [[46, 53.7], [56.3, 64]]) { pipe(WARN, .05, a, 1, z + d * .15, b, 1, z + d * .15); pipe(WARN, .04, a, .5, z + d * .15, b, .5, z + d * .15); for (let x = a; x <= b; x += 1.54) pipe(WARN, .04, x, 0, z + d * .15, x, 1, z + d * .15); }
  pipe(TEAL, .7, 47, -26, 53, 47, 10, 53); pipe(RUST, .45, 48.6, -26, 54.3, 48.6, 10, 54.3); pipe(TEAL, .5, 46, 7, 46, 64, 7, 46);
  pipe(GREY, .05, 52.2, -2.6, 60.2, 52.2, 0, 57.7); for (const x of [53.15, 56.85]) pipe(GREY, .08, x, -8, 74.8, x, 30, 74.8);
  box(DARK, 3, .9, 3, 3.5, 1.35, 3.6); box([.2, .5, .45], 2.98, .98, 3.06, 3, 1.28, 3.54);
  box(GREY, 6.2, 2.1, 10.5, 7, 2.35, 10.9); box([.8, .8, .76], 12.8, .85, 4.5, 13.2, 1.15, 5);

  const sign = (text, x, y, z, face, w, h, tone = "plain") => signs.push({ text, x, y, z, face, w, h, tone });
  sign("SUIT ROOM →", 1.6, 2.6, 10.98, "n", 2.6, .52); sign("GALLERY 3", 0, 3.45, 2.02, "s", 2, .4); sign("410 m BELOW", -2.6, 2.6, 10.98, "n", 1.7, .36);
  sign("FIELD SUIT", 10.1, 3.3, 4.02, "s", 1.9, .4); sign("SUITS ONLY BEYOND THIS DOOR", 13.48, 2.95, 8, "w", 2.6, .4, "warn");
  sign("STORES", 15.8, 2, 9.48, "n", 1, .3); sign("HOT LINE", 23.02, 3.5, 8, "e", 2, .5, "warn"); sign("CABLE VAULT", 40.98, 3.3, 8, "w", 2.2, .45);
  sign("LIVE WATER", 49, 2.4, 3.02, "s", 2.4, .55, "warn"); sign("EARTH IT BEFORE YOU WADE", 42.9, 1.9, 3.02, "s", 1.7, .3); sign("MAINS", 55.58, 2.62, 10.6, "w", .9, .3);
  sign("GAS LIES LOW", 55, 3.05, 12.98, "n", 1.9, .4, "warn"); sign("STAY ON THE DUCTS", 52.02, 1.8, 15, "e", 1.9, .4, "warn"); sign("GREAT SHAFT", 55, 3.15, 35.98, "n", 1.9, .36);
  sign("BRIDGE", 55, 8.9, 50.18, "n", 2, .5); sign("HOIST ↓", 55, 3.2, 54.98, "n", 1.7, .4); sign("STAIR OUT OF ORDER", 55, 2.4, 63.98, "n", 2, .4, "warn"); sign("HOIST", 55, -4.5, 70.98, "n", 1.4, .4);

  /* ---- Carving. Cells follow the edges of the boxes, so a place of any size costs little. */
  const axis = (a) => { const v = new Set(); for (const o of ops) { v.add(o[2 + a]); v.add(o[5 + a]); } return Float64Array.from([...v].sort((p, q) => p - q)); };
  const cuts = [axis(0), axis(1), axis(2)], size = cuts.map((c) => c.length - 1);
  const MATS = ["rock", "block", "slab", "tile", "glaze", "lay", "ceil", "plate", "panel", "plinth", "crate", "rubble", "bench", "locker", "duct", "steel"];
  const lookNames = Object.keys(LOOKS), open = new Uint8Array(size[0] * size[1] * size[2]), mat = new Uint8Array(open.length), floorOf = new Float32Array(open.length);
  const cell = (a, v) => { const c = cuts[a]; if (v < c[0] || v >= c[c.length - 1]) return -1; let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= v) lo = m; else hi = m; } return lo; };
  const index = (i, j, k) => (i * size[1] + j) * size[2] + k;
  for (const [kind, name, ...b] of ops) {
    const from = [0, 1, 2].map((a) => cell(a, b[a])), to = [0, 1, 2].map((a) => { const n = cell(a, b[a + 3]); return n < 0 ? size[a] : n; });
    for (let i = from[0]; i < to[0]; i++) for (let j = from[1]; j < to[1]; j++) for (let k = from[2]; k < to[2]; k++) {
      const n = index(i, j, k);
      if (kind === ROOM) { open[n] = 1 + lookNames.indexOf(name); mat[n] = 0; floorOf[n] = b[1]; } else { open[n] = 0; mat[n] = 1 + MATS.indexOf(name); floorOf[n] = b[1]; }
    }
  }
  const openAt = (x, y, z) => { const i = cell(0, x), j = cell(1, y), k = cell(2, z); return i < 0 || j < 0 || k < 0 ? 0 : open[index(i, j, k)]; };

  /* Does a box touch solid rock? */
  function blocked(x0, y0, z0, x1, y1, z1) {
    const i0 = cell(0, x0), i1 = cell(0, x1), j0 = cell(1, y0), j1 = cell(1, y1), k0 = cell(2, z0), k1 = cell(2, z1);
    if (i0 < 0 || i1 < 0 || j0 < 0 || j1 < 0 || k0 < 0 || k1 < 0) return true;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) if (!open[index(i, j, k)]) return true;
    return false;
  }
  /* How far a line goes before rock, up to max. d is a unit vector. */
  function reach(x, y, z, dx, dy, dz, max) {
    const at = [cell(0, x), cell(1, y), cell(2, z)], o = [x, y, z], d = [dx, dy, dz], step = d.map(Math.sign);
    if (at.some((v) => v < 0) || !open[index(...at)]) return 0;
    const next = (a) => (step[a] ? (cuts[a][at[a] + (step[a] > 0 ? 1 : 0)] - o[a]) / d[a] : Infinity), t = [next(0), next(1), next(2)];
    for (;;) {
      const a = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : t[1] < t[2] ? 1 : 2;
      if (t[a] >= max) return max;
      at[a] += step[a];
      if (at[a] < 0 || at[a] >= size[a] || !open[index(at[0], at[1], at[2])]) return t[a];
      t[a] = next(a);
    }
  }

  window.WORKS = {
    LOOKS, lookNames, MATS, cuts, size, open, mat, floorOf, index, openAt, blocked, reach, lights, props, signs,
    WATER: -.5, GAS: -1, PIT: -18,
    /* where things are; the rules use them */
    door: { x0: 13.62, y0: 0, z0: 7, x1: 13.88, y1: 2.6, z1: 9 }, planks: { x0: 19.1, y0: 0, z0: 7, x1: 19.3, y1: 2.4, z1: 9 },
    hatch: { x0: 54.2, y0: 0, z0: 13.12, x1: 55.8, y1: 2.6, z1: 13.38 }, bridge: { x0: 54, y0: -.25, z0: 41, x1: 56, y1: 0, z1: 50 },
    suit: { x: 10.1, y: .28, z: 5.3 }, breaker: { x: 55.55, y: 1.35, z: 10.6 }, lever: { x: 56.5, y: -6.7, z: 74.6 },
    posts: [{ kind: "energy", x: 55.95, y: 1.3, z: 8 }, { kind: "aid", x: 55.95, y: 1.3, z: 6.4 }],
    jets: [{ x: 29, y: 1.2, z: 6.1, dir: 1, len: 3.9 }, { x: 32.6, y: 1.2, z: 9.9, dir: -1, len: 3.9 }, { x: 36.2, y: 1.2, z: 6.1, dir: 1, len: 3.9 }],
    latches: [{ x: 52.9, y: 3.4, z: 50.08 }, { x: 57.1, y: 3.4, z: 50.08 }],
    pool: { x0: 44, z0: 3, x1: 54, z1: 13 }, cable: { x: 49, z: 6.6 }, pit: { x0: 52, z0: 16, x1: 58, z1: 33 }, cage: { x0: 53, z0: 71, x1: 57, z1: 75 },
    items: [
      { id: "cell1", kind: "cell", x: 7.2, y: 0, z: 9.4 }, { id: "aid1", kind: "aid", x: 12.9, y: .85, z: 5.8 },
      { id: "bar", kind: "bar", x: 15.8, y: .8, z: 9.1 }, { id: "cell2", kind: "cell", x: 22.2, y: 0, z: 7 },
      { id: "foam", kind: "foam", x: 25.2, y: .9, z: 11.95 }, { id: "foambox", kind: "foambox", x: 24, y: .9, z: 12.1, again: true }, { id: "aid2", kind: "aid", x: 39.2, y: 1, z: 6.45 },
      { id: "rods", kind: "rods", x: 42.8, y: .9, z: 3.6, again: true }, { id: "cell3", kind: "cell", x: 57.4, y: -3, z: 24.6 }, { id: "aid3", kind: "aid", x: 52.7, y: 0, z: 34.6 },
      { id: "driver", kind: "driver", x: 50.6, y: .9, z: 38.6 }, { id: "studbox", kind: "studbox", x: 52, y: 0, z: 38.2, again: true }, { id: "cell4", kind: "cell", x: 62.6, y: 0, z: 39 }, { id: "aid4", kind: "aid", x: 51, y: -8, z: 66 },
    ],
  };
})();
