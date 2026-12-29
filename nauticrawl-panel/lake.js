"use strict";
/* The floor of the lake: a drowned village as a map of six-sided cells, and what the scope can see from one of them.
   Neighbours are one pace apart. x grows to the east, y to the south. */
const LAKE = (() => {
  const ROWS = [
    "###############",
    "##..2.##..5.###",
    "##.......#...##",
    "###..#......#.#",
    "##....##.....3#",
    "##b......#....#",
    "#1..a.###..c..#",
    "##....##......#",
    "###.#.....d.###",
    "###..S..#....##",
    "##4..##..#..6##",
    "###############",
  ];
  const SPOTS = { 1: "mill", 2: "chapel", 3: "orchard", 4: "inn", 5: "smithy", 6: "bridge" };
  /* north, then clockwise */
  const DIRS = [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]], WIND = ["N", "NE", "SE", "S", "SW", "NW"];
  const W = Math.sqrt(3) / 2, key = (q, r) => q + "," + r;
  const sign = (q, r) => { const row = ROWS[r + (q - (q & 1)) / 2]; return (row && row[q]) || "#"; };
  const open = (q, r) => sign(q, r) !== "#";
  const xy = (q, r) => [q * W, r + q / 2];
  const cell = (x, y) => {
    const q = x / W, r = y - q / 2, s = -q - r; let a = Math.round(q), b = Math.round(r); const c = Math.round(s);
    const da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s);
    if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c;
    return [a, b];
  };
  const find = (mark) => { for (let row = 0; row < ROWS.length; row++) { const q = ROWS[row].indexOf(mark); if (q >= 0) return [q, row - (q - (q & 1)) / 2]; } return null; };
  const beside = (q, r, d) => [q + DIRS[d][0], r + DIRS[d][1]];

  /* What is seen between two angles (degrees, 0 is north, clockwise): the end of each ray. */
  const look = (q, r, from, to, range) => {
    const [x, y] = xy(q, r), out = [], n = Math.max(1, Math.round((to - from) / 2));
    for (let i = 0; i <= n; i++) {
      const a = (from + (to - from) * i / n) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a); let d = .3;
      while (d < range && open(...cell(x + dx * d, y + dy * d))) d += .06;
      d = Math.min(d, range); out.push([x + dx * d, y + dy * d]);
    }
    return plain(out, .13);
  };
  /* The stairs of the cells become the straight edges that the glass shows: points closer than e to a chord go. */
  const plain = (p, e) => {
    if (p.length < 3) return p; const [ax, ay] = p[0], [bx, by] = p[p.length - 1], n = Math.hypot(bx - ax, by - ay); let far = 0, k = 0;
    for (let i = 1; i < p.length - 1; i++) { const d = n < .01 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / n; if (d > far) { far = d; k = i; } }
    return far <= e ? [p[0], p[p.length - 1]] : [...plain(p.slice(0, k + 1), e).slice(0, -1), ...plain(p.slice(k), e)];
  };

  /* The first direction of the shortest way, or -1; and its length. */
  const way = (from, to) => {
    const goal = key(...to), seen = new Map([[key(...from), [-1, 0]]]), line = [from];
    if (key(...from) === goal) return { first: -1, paces: 0 };
    for (const at of line) {
      const [first, n] = seen.get(key(...at));
      for (let d = 0; d < 6; d++) {
        const to = beside(...at, d), k = key(...to); if (!open(...to) || seen.has(k)) continue;
        seen.set(k, [first < 0 ? d : first, n + 1]); if (k === goal) return { first: first < 0 ? d : first, paces: n + 1 };
        line.push(to);
      }
    }
    return null;
  };
  /* Paces and bearing as the sound goes: straight through the rock. */
  const toward = (from, to) => { const [x, y] = xy(...from), [u, v] = xy(...to); return { far: Math.hypot(u - x, v - y), angle: (Math.atan2(u - x, y - v) * 180 / Math.PI + 360) % 360 }; };
  return { ROWS, SPOTS, DIRS, WIND, sign, open, xy, cell, find, beside, look, way, toward, key };
})();
if (typeof module !== "undefined") module.exports = LAKE;
