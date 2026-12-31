/* LAMPLIGHTER — the square: where things stand, who walks where at a given second, cameras, the wires. No DOM, no drawing.
   Metres; x to the east, y to the north, z up. Angles in radians, 0 = north, clockwise. */
"use strict";
const SQUARE = (() => {
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const near = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
  const smooth = (u) => u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * u;

  /* Lamps: lamp 9 (index 8) stands beside the telephone. */
  const LAMPS = [[-14, 6], [14, 6], [-14, -7], [14, -9], [-1, 17], [2, -17], [-26, 18], [23, 14], [29.4, 16.2], [-28, -15], [27, -15], [-34, 0], [34, 2]];
  const TREES = [[-20.5, 13, 1.1], [-9.5, 16.4, .95], [10, 14.4, 1], [19.6, 9.4, 1.05], [-24, -11.4, .9], [-20.6, -23.6, 1], [9.4, -16.6, 1.05], [20.4, -8.2, 1], [-34, -11, .8], [34, -10, .9]];
  const FOUNTAIN = [0, 2, 4], KIOSK = [-24, -5.5, 1.9], PHONE = [27, 15.4], STOP = [-8.6, -22], CABINET = [-1.6, -21.2], STALL = [16.2, -16.4], CAFE = [-33, 8.5];
  const BENCHES = [[-7.6, 8.4, 135], [7.6, 8.4, 225], [-7.6, -5, 45], [7.6, -5, 315]];

  /* Houses round the square: x, y of the middle, width, depth, height, side that looks at the square, colour, sign. */
  const HOUSES = [];
  const row = (side, from, line, list) => {
    let p = from;
    for (const [cells, height, colour, sign, shop] of list) {
      const w = cells * 2.6, d = 10, mid = p + w / 2; p += w;
      const [x, y, wx, wy] = side === "S" ? [mid, line + d / 2, w, d] : side === "N" ? [mid, line - d / 2, w, d] : side === "E" ? [line - d / 2, mid, d, w] : [line + d / 2, mid, d, w];
      HOUSES.push({ x, y, w: wx, d: wy, h: height, side, colour, sign, shop, seed: HOUSES.length * 7.13 + 1 });
    }
  };
  /* `side` is where the front looks: the houses in the north look south. */
  row("S", -33.8, 27, [[4, 14.6, "#7a4030", "BOOKS AND MAPS", "#2f5a4a"], [5, 18, "#8a7a62", "NIGHT BAKERY", "#a8703a"], [3, 14.6, "#5c4a44", "", ""], [7, 21.4, "#74503c", "TALLOW & SON", "#38506a"], [6, 14.6, "#8c8478", "THE LAST PENNY", "#6a2c34"]]);
  row("N", -33.8, -33, [[6, 18, "#6a4a3c", "", ""], [4, 14.6, "#8a8070", "", ""], [7, 21.4, "#7a3c2e", "", ""], [4, 14.6, "#66584a", "", ""], [5, 18, "#74685c", "", ""]]);
  row("E", -23.4, -39, [[5, 18, "#6e4638", "LINEN", "#4a5a6a"], [4, 14.6, "#8a7c66", "PHARMACY", "#2c6a54"], [6, 14.6, "#7c4634", "CAFÉ MERIDIAN", "#8a3a2c"], [3, 21.4, "#5a5048", "", ""]]);
  row("W", -23.4, 40, [[4, 14.6, "#7c4a36", "KEYS & LOCKS", "#5a5030"], [10, 24.8, "#94866e", "HOTEL ALBA", "#6a2430"], [4, 14.6, "#5e463c", "", ""]]);
  const TOWER = { x: 12.6, y: 30.2, w: 7, h: 31 };
  /* A plain town behind, for the skyline. */
  const FAR = []; { let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 92; i++) { const a = i / 92 * TAU + rnd() * .05, r = 62 + rnd() * 46, w = 9 + rnd() * 9; FAR.push({ x: Math.sin(a) * r, y: Math.cos(a) * r, w, d: 9 + rnd() * 9, h: 12 + rnd() * (i % 9 ? 15 : 32), seed: rnd() * 90 + 40 }); } }

  /* 0 is the visitor on the pavement; the others are cameras. yaw, pitch and lens in degrees. */
  const VIEWS = [
    { x: -17.5, y: -19.4, z: 1.72, yaw: 46, pitch: -3, fov: 44 },
    { x: -5, y: -25.4, z: 6.4, yaw: 8, pitch: -13, fov: 52 },
    { x: -37.4, y: 14.5, z: 7, yaw: 112, pitch: -19, fov: 54 },
    { x: 12.6, y: 26.2, z: 13.5, yaw: 196, pitch: -28, fov: 56 },
    { x: 38.2, y: -11, z: 9.5, yaw: 296, pitch: -17, fov: 52 },
    { x: 37.8, y: 8.6, z: 5.2, yaw: 298, pitch: -13, fov: 52, east: 1 },
    { x: -22.4, y: -3.4, z: 4.7, yaw: 108, pitch: -11, fov: 52 },
  ];
  const THINGS = { sign: [-10.9, -22.4, 3.1], fountain: [0, 2, 2.2], radio: [-24, -5.5, 2.4], cabinet: [-1.6, -21.2, 1.3], phone: [27, 15.4, 2.1], lamp: [29.4, 16.2, 4.6], letters: [38.8, 2.6, 11] };

  /* A walk as a table of times, so that the place of anybody is a function of the second. */
  function walk(person) {
    const r = person.route; if (r.length < 2) return { still: true, x: r[0][0], y: r[0][1], yaw: (person.face || 0) * RAD };
    const legs = []; let t = 0;
    for (let i = 0; i < r.length; i++) {
      const [x, y, stay = 0] = r[i], [x2, y2] = r[(i + 1) % r.length], d = Math.hypot(x2 - x, y2 - y), yaw = Math.atan2(x2 - x, y2 - y);
      if (stay) { legs.push({ t, dur: stay, x, y, x2: x, y2: y, yaw: Math.atan2(-x, 2 - y) }); t += stay; }
      legs.push({ t, dur: d / person.v, x, y, x2, y2, yaw }); t += d / person.v;
    }
    return { legs, time: t };
  }
  function place(w, t) {
    if (w.still) return { x: w.x, y: w.y, yaw: w.yaw, go: 0 };
    t = ((t % w.time) + w.time) % w.time;
    let i = w.legs.length - 1; while (i && w.legs[i].t > t) i--;
    const l = w.legs[i], u = (t - l.t) / l.dur, go = l.x === l.x2 && l.y === l.y2 ? 0 : 1, next = w.legs[(i + 1) % w.legs.length], last = w.legs[(i || w.legs.length) - 1], s = t - l.t;
    let yaw = l.yaw; if (s < .35) yaw = last.yaw + near(l.yaw - last.yaw) * (.5 + s / .7); else if (l.dur - s < .35) yaw = l.yaw + near(next.yaw - l.yaw) * (.5 - (l.dur - s) / .7);
    return { x: mix(l.x, l.x2, u), y: mix(l.y, l.y2, u), yaw, go };
  }
  /* Tram 4: a round of 80 s, with a stop. Where its middle is, or null. */
  function tram(t) { t = ((t + 62) % 80 + 80) % 80; const a = -78, b = -8; if (t < 9) return mix(a, b, 1 - (1 - t / 9) ** 2); if (t < 18) return b; if (t < 28) return mix(b, 84, ((t - 18) / 10) ** 2); return null; }

  /* From the world to the window. */
  function basis(v) { const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch); return { f: [sy * cp, cy * cp, sp], r: [cy, -sy, 0], u: [-sy * sp, -cy * sp, cp] }; }
  function project(v, w, h, p) {
    const { f, r, u } = basis(v), d = [p[0] - v.x, p[1] - v.y, p[2] - v.z], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const z = dot(f), k = h / 2 / Math.tan(v.fov / 2); return [w / 2 + dot(r) / Math.max(.05, z) * k, h / 2 - dot(u) / Math.max(.05, z) * k, z];
  }
  const towards = (v, p) => ({ yaw: Math.atan2(p[0] - v.x, p[1] - v.y), pitch: Math.atan2(p[2] - v.z, Math.hypot(p[0] - v.x, p[1] - v.y)) });
  function start(i) { const v = VIEWS[i]; return { x: v.x, y: v.y, z: v.z, yaw: v.yaw * RAD, pitch: v.pitch * RAD, fov: v.fov * RAD }; }
  /* Do the houses, the kiosk or the fountain stand between? Only what is as high as a person counts. */
  function hidden(v, p) {
    for (const b of [...HOUSES.map((b) => [b.x, b.y, b.w / 2, b.d / 2, b.h]), [KIOSK[0], KIOSK[1], 1.5, 1.5, 3], [TOWER.x, TOWER.y, 3.5, 3.5, 30]]) {
      let a = 0, c = 1;
      for (let k = 0; k < 3; k++) { const o = [v.x, v.y, v.z][k], d = p[k] - o, lo = k < 2 ? b[k] - b[k + 2] : 0, hi = k < 2 ? b[k] + b[k + 2] : b[4]; if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) a = 2; } else { const q = [(lo - o) / d, (hi - o) / d]; a = Math.max(a, Math.min(...q)); c = Math.min(c, Math.max(...q)); } }
      if (a < c - .001) return true;
    }
    return false;
  }

  /* The wires: pieces on a grid that turn by a quarter. Sides: 0 up, 1 right, 2 down, 3 left. */
  const NET = {
    cols: 5, rows: 3,
    pieces: [
      { c: 0, r: 1, kind: "in", sides: [1] }, { c: 1, r: 1, kind: "L", sides: [0, 1], turn: 0 }, { c: 1, r: 2, kind: "L", sides: [0, 1], turn: 3 }, { c: 2, r: 2, kind: "I", sides: [0, 2], turn: 0 },
      { c: 3, r: 2, kind: "L", sides: [0, 1], turn: 0 }, { c: 3, r: 1, kind: "L", sides: [0, 1], turn: 2 }, { c: 1, r: 0, kind: "L", sides: [0, 1], turn: 2 }, { c: 2, r: 0, kind: "I", sides: [0, 2], turn: 0 },
      { c: 3, r: 0, kind: "L", sides: [0, 1], turn: 1 }, { c: 4, r: 1, kind: "lock", sides: [3] },
    ],
  };
  const STEP = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const sides = (p, turn) => p.sides.map((s) => (s + (turn || 0)) % 4);
  const at = (c, r) => NET.pieces.findIndex((p) => p.c === c && p.r === r);
  const WIRES = NET.pieces.flatMap((p, i) => [[1, at(p.c + 1, p.r)], [0, at(p.c, p.r + 1)]].filter(([, j]) => j >= 0).map(([side, j]) => ({ a: i, b: j, side })));
  function flow(turns) {
    const lit = new Set([0]), wires = new Set(), queue = [0];
    while (queue.length) {
      const i = queue.shift(), p = NET.pieces[i];
      for (const s of sides(p, turns[i])) {
        const j = at(p.c + STEP[s][0], p.r + STEP[s][1]); if (j < 0) continue;
        const w = WIRES.findIndex((e) => (e.a === i && e.b === j) || (e.a === j && e.b === i)); wires.add(w);
        if (!lit.has(j) && sides(NET.pieces[j], turns[j]).includes((s + 2) % 4)) { lit.add(j); queue.push(j); }
      }
    }
    return { lit, wires, open: lit.has(NET.pieces.length - 1) };
  }
  /* For the hint: the first ring, along the shortest way to the lock, that must still turn, and how many quarters. */
  function next(turns) {
    const way = (i, done) => { let best = null; const p = NET.pieces[i]; for (let q = 0; q < (p.turn == null ? 1 : 4); q++) { const s = sides(p, (turns[i] || 0) + q); if (done.length && !s.includes(done.at(-1).to)) continue; const out = p.kind === "lock" ? null : s.find((x) => !done.length || x !== done.at(-1).to); if (out == null) { best = []; break; } const j = at(p.c + STEP[out][0], p.r + STEP[out][1]); if (j < 0 || done.some((d) => d.i === j)) continue; const rest = way(j, [...done, { i, to: (out + 2) % 4 }]); if (rest && (!best || q + rest.reduce((n, r) => n + r.q, 0) < best.reduce((n, r) => n + r.q, 0))) best = [{ i, q }, ...rest]; } return best; };
    return way(0, []).find((r) => r.q) || null;
  }
  /* Where a piece hangs in the world: over the grey cabinet, seen from the square. */
  const hang = (c, r, tall) => [CABINET[0] + 7.4 - c * 3.7, CABINET[1] - 2.6 + c * .9, 4.8 + (r - 1) * (tall ? 4.8 : 2.5)];
  const NETVIEW = { x: .6, y: -7.4, z: 4.2, yaw: 188 * RAD, pitch: 1.5 * RAD, fov: 46 * RAD };
  /* In a tall window the lens is wider, so that every piece fits. */
  const netView = (w, h) => ({ ...NETVIEW, fov: Math.max(NETVIEW.fov, 2 * Math.atan(Math.tan(33 * RAD) * h / w)) });

  return { RAD, near, smooth, mix, LAMPS, TREES, FOUNTAIN, KIOSK, PHONE, STOP, CABINET, STALL, CAFE, BENCHES, HOUSES, TOWER, FAR, VIEWS, THINGS, walk, place, tram, basis, project, towards, start, hidden, NET, WIRES, sides, flow, next, hang, netView };
})();
if (typeof module !== "undefined") module.exports = SQUARE;
