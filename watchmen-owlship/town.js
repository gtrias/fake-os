"use strict";
/* NIGHTJAR — the drowned town: every roof, tree and pole, the hill, and the people who wait. No page here, so that the test can run it.
   Metres; x to the east, y to the north, z from the water. Everything is invented. */
(function (root, make) { if (typeof module === "object") module.exports = make(); else root.TOWN = make(); })(this, () => {
  const EDGE = { x: 330, y: 250 }, HILL = { x: -235, y: 150, r: 96, h: 17, top: 30 };
  const districts = [
    { name: "KILN HILL", x: -235, y: 150, r: 100 }, { name: "TANNERS ROW", x: -150, y: -75, r: 92 }, { name: "MARKET", x: 5, y: 5, r: 70 },
    { name: "MILL END", x: 95, y: 140, r: 88 }, { name: "LOW QUAY", x: 60, y: -145, r: 88 }, { name: "ORCHARD SIDE", x: 230, y: -5, r: 100 },
  ];
  /* Six roofs with people. `near` is what the caller could say: some metres off. All of them are grown up. */
  const groups = [
    { id: "mill", a: -0.1, w: 44, d: 13, place: "MILL END", at: "the mill", mark: "a long roof with one tall chimney", x: 118, y: 152, z: 7.2, n: 3, near: [96, 132], first: true, who: "Ida Garrod, Stan Pell and Oona Marsh" },
    { id: "bus", a: 0.5, w: 11, d: 2.8, place: "LOW QUAY", at: "the bus", mark: "a red bus, only its roof is dry", x: 48, y: -168, z: 1.5, n: 1, near: [70, -146], first: true, who: "Lew Brannock, bus driver" },
    { id: "chapel", a: 0.35, w: 20, d: 10, place: "TANNERS ROW", at: "the chapel", mark: "a roof beside a pointed tower", x: -172, y: -92, z: 6.6, n: 2, near: [-150, -72], first: true, who: "Hester and Walt Imrie" },
    { id: "market", a: 0.2, w: 25, d: 18, place: "MARKET", at: "the market", mark: "a wide flat roof with a flagpole", x: 12, y: 14, z: 4.2, n: 2, near: [-8, -6], who: "Dev Lal and Marguerite Coyle" },
    { id: "tower", a: 0, w: 9, d: 9, place: "ORCHARD SIDE", at: "the tower", mark: "a round tank on four legs", x: 252, y: 52, z: 13.2, n: 1, near: [232, 30], who: "Agnes Thole, and a dog named Biscuit" },
    { id: "inn", a: 0.1, w: 21, d: 11, place: "ORCHARD SIDE", at: "the inn", mark: "a steep roof with three chimneys", x: 214, y: -66, z: 7.4, n: 3, near: [236, -48], who: "Rafe Ostler, Bea Ostler and their cook, Yun" },
  ];
  /* A small repeatable dice. */
  const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const far = (x, y, list, d) => list.every((o) => Math.hypot(o.x - x, o.y - y) > d);
  const houses = [], trees = [], poles = [], floats = [];
  const roofs = [[.30, .13, .10], [.24, .15, .12], [.17, .18, .21], [.13, .15, .18], [.28, .19, .13]], walls = [[.52, .48, .41], [.44, .38, .33], [.40, .26, .21], [.55, .53, .49], [.36, .37, .36]];
  /* Streets: where they start, their angle, how many houses, the way between two of them, and the other side of the street. */
  const streets = [
    [-232, -45, -18, 9, 17, 21], [-226, -95, -18, 9, 17, 20], [-140, -20, 62, 5, 18, 22], [-105, -118, 8, 5, 18, 22],
    [-62, 40, -30, 5, 19, 24], [-70, -28, 20, 6, 18, 25], [32, 55, -80, 5, 19, 24], [52, -20, 12, 4, 18, 22],
    [28, 108, 5, 8, 18, 24], [30, 175, -6, 9, 18, 21], [150, 92, -50, 5, 18, 22],
    [-15, -112, -12, 8, 18, 25], [0, -190, 6, 8, 18, 22], [118, -120, -70, 5, 19, 22],
    [165, -20, 8, 8, 18, 25], [170, 28, 14, 6, 18, 22], [160, -95, 4, 7, 19, 24], [270, 60, -80, 6, 19, 23], [285, -40, -85, 5, 19, 20],
  ];
  const roll = dice(4711);
  for (const [sx, sy, deg, n, gap, across] of streets) for (const side of [0, 1]) for (let i = 0; i < n; i++) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), along = i * gap + roll() * 3, off = side * across + roll() * 2, x = sx + c * along - s * off, y = sy + s * along + c * off;
    const r = [roll(), roll(), roll(), roll(), roll(), roll()]; if (r[0] < .1 || !far(x, y, groups, 21) || !far(x, y, houses, 12.5) || Math.hypot(x - HILL.x, y - HILL.y) < HILL.r + 6 || Math.abs(x) > EDGE.x - 8 || Math.abs(y) > EDGE.y - 12) continue;
    houses.push({ x, y, a, w: 10 + r[1] * 4, d: 7.5 + r[2] * 1.6, h: .5 + r[3] * 3.1, up: 2.8 + r[4] * 1.4, roof: roofs[Math.floor(r[5] * 5)], wall: walls[Math.floor(r[1] * 5)], stack: r[2] > .3 ? (r[4] - .5) * .7 : null });
  }
  const more = dice(97);
  for (let i = 0; i < 900 && trees.length < 130; i++) { const x = (more() - .5) * 640, y = (more() - .5) * 480, o = districts[5], orchard = Math.hypot(x - o.x, y - o.y) < 100; if (!orchard && more() < .72) continue; if (far(x, y, houses, 10) && far(x, y, groups, 17) && far(x, y, trees, 8) && Math.hypot(x - HILL.x, y - HILL.y) > HILL.top + 14) trees.push({ x, y, h: 3 + more() * 4.5, r: 2 + more() * 1.8, t: more() }); }
  for (const [x0, y0, x1, y1, n] of [[-250, -70, 60, -30, 11], [60, -30, 300, 20, 9], [20, 60, 70, -220, 10], [-10, 95, 200, 190, 8]]) for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1), y = y0 + (y1 - y0) * i / (n - 1); if (far(x, y, houses, 8) && far(x, y, groups, 12)) poles.push({ x, y, h: 5 + (i % 3) * .5 }); }
  for (let i = 0; i < 46; i++) { const x = (more() - .5) * 600, y = (more() - .5) * 440; if (far(x, y, houses, 9) && far(x, y, groups, 12) && Math.hypot(x - HILL.x, y - HILL.y) > HILL.r) floats.push({ x, y, a: more() * 6.28, k: i % 4 }); }
  /* Ground above the water: only the hill. */
  const ground = (x, y) => { const d = Math.hypot(x - HILL.x, (y - HILL.y) * 1.15); if (d >= HILL.r) return -1; const t = Math.min(1, (HILL.r - d) / (HILL.r - HILL.top)); return -1 + (HILL.h + 1) * t * t * (3 - 2 * t); };
  const over = (x, y) => { let best = null, near = Infinity; for (const d of districts) { const q = Math.hypot(d.x - x, d.y - y) / d.r; if (q < near) { near = q; best = d; } } return near < 1.25 ? best.name : "OPEN WATER"; };
  const grid = (x, y) => "ABCDEFG"[Math.max(0, Math.min(6, Math.floor((x + EDGE.x) / 95)))] + "-" + (1 + Math.max(0, Math.min(4, Math.floor((EDGE.y - y) / 100))));
  /* How high the ship must be: over the chimney, the pointed tower and the tank it climbs by itself. */
  const tall = [{ x: 146, y: 158, h: 31 }, { x: -186, y: -86, h: 25 }, { x: 252, y: 52, h: 18 }, { x: HILL.x, y: HILL.y, h: HILL.h }];
  const height = (x, y) => { let z = 25; for (const t of tall) { const d = Math.hypot(t.x - x, t.y - y), k = Math.max(0, Math.min(1, (74 - d) / 44)); z = Math.max(z, 25 + (t.h + 13 - 25) * k * k * (3 - 2 * k)); } return z; };
  return { EDGE, HILL, districts, groups, houses, trees, poles, floats, ground, over, grid, height, dice };
});
