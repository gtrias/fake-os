"use strict";
/* The shortest way up a wall of the spider, or null. Used by the tests only; not deployed. */
const { Spider } = require("./core.js");
const TURN = 24; // all the rain repeats after this many steps
exports.solve = (wall) => {
  const g = new Spider(wall), all = (1 << g.moths.length) - 1, seen = new Set();
  let edge = [{ x: g.x, y: g.y, got: 0, t: 0, from: null, dir: "" }];
  while (edge.length) {
    const next = [];
    for (const s of edge) for (const [dir, dx, dy] of [["U", 0, -1], ["L", -1, 0], ["R", 1, 0], ["D", 0, 1], [".", 0, 0]]) {
      const x = s.x + dx, y = s.y + dy, place = g.at(x, y); if (place === "#" || (place !== "W" && g.danger(x, y, s.t))) continue;
      let got = s.got; g.moths.forEach(([a, b], i) => { if (a === x && b === y) got |= 1 << i; });
      const n = { x, y, got, t: s.t + 1, from: s, dir };
      if (place === "W" && got === all) { let way = ""; for (let p = n; p.from; p = p.from) way = p.dir + way; return way; }
      const k = `${x},${y},${got},${n.t % TURN}`; if (!seen.has(k)) { seen.add(k); next.push(n); }
    }
    edge = next;
  }
  return null;
};
