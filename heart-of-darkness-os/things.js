"use strict";
/* What there is in the tree house: twelve things as solids, about 200 units high, and how the monitor draws them. */
(function (root) {
  const G = typeof module !== "undefined" ? require("./geo.js") : root.NEST_GEO;
  const { place, move, turn, scale, box, lathe, cyl, ball, torus, tube, plate } = G;
  const X = (d) => turn("x", d), Yt = (d) => turn("y", d), Z = (d) => turn("z", d);
  const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

  const MAKE = {
    fan() {
      const blade = [[6, 4], [30, 16], [56, 22], [66, 8], [58, -8], [30, -8], [8, -6]];
      return [...[0, 90, 180, 270].flatMap((a) => place(plate(blade, 3), move(0, 34, 0), Z(a), X(20))), ...place(cyl(12, 26, 10), move(0, 34, 0), X(90)), ...place(torus(74, 3.5, 24, 4), move(0, 34, 0), X(90)),
        ...place(cyl(26, 34, 12, 18), move(0, 34, -28), X(-90)), ...place(cyl(6, 66, 8), move(0, -46, -26)), ...place(lathe([[46, -8], [44, 2], [12, 10]], 14), move(0, -88, -14))];
    },
    lantern() {
      return [...lathe([[44, -98], [46, -92], [46, -72], [30, -62]], 12), ...lathe([[26, -62], [40, -30], [40, 6], [24, 32]], 12), ...lathe([[32, 32], [34, 42], [14, 62], [12, 74]], 12),
        ...place(tube(arc(14, (t) => { const a = Math.PI * t; return [Math.cos(a) * 54, Math.sin(a) * 78, 0]; }), 2.6, 4), move(0, 18, 0)), ...[-1, 1].flatMap((s) => place(cyl(3, 82, 5), move(s * 50, -22, 0))), ...place(cyl(5, 34, 6, 1), move(0, -34, 0))];
    },
    umbrella() {
      const top = lathe([[94, 6], [84, 34], [62, 60], [34, 77], [0, 84]], 8);
      return [...top, ...place(cyl(3, 150, 6), move(0, 6, 0)), ...place(cyl(3, 14, 6, 0), move(0, 91, 0)),
        ...tube(arc(10, (t) => { const a = Math.PI * t; return [16 - Math.cos(a) * 16, -72 - Math.sin(a) * 20, 0]; }), 4, 6)];
    },
    vane() {
      const bird = [[-54, 8], [-30, 16], [-16, 14], [0, 30], [2, 52], [14, 58], [28, 50], [22, 38], [26, 14], [14, -6], [-6, -14], [-28, -8], [-60, 34]];
      return [...place(plate(bird, 5), move(4, 34, 0)), ...place(cyl(3.4, 128, 6), move(0, -34, 0)), ...place(cyl(2.4, 150, 5), move(0, 10, 0), Z(90)), ...place(cyl(10, 26, 6, 0), move(86, 10, 0), Z(-90)),
        ...place(plate([[-12, 0], [-26, 14], [2, 14], [14, 0], [2, -14], [-26, -14]], 4), move(-76, 10, 0)), ...place(cyl(2, 100, 5), move(0, -44, 0), Z(90)), ...place(cyl(2, 100, 5), move(0, -44, 0), X(90)), ...place(lathe([[26, 0], [22, 8], [5, 14]], 10), move(0, -100, 0))];
    },
    rope() {
      return [...[-24, -8, 8, 24].flatMap((y, i) => place(torus(62 - (i % 2) * 5, 8.6, 20, 6), move(0, y * 1.05, 0), Z(i % 2 ? 3 : -2))), ...tube(arc(12, (t) => [62 * Math.cos(t * 2.4) + 16 * t, 24 + 58 * Math.sin(t * 2.7), 50 * Math.sin(t * 2.4)]), 7, 6)];
    },
    carrot() {
      const leaf = (a, l, b) => tube(arc(6, (t) => [Math.sin(a) * t * b, 62 + l * t, Math.cos(a) * t * b]), (t) => 5 - 3.4 * t, 5);
      return place([...lathe([[0, -104], [9, -78], [18, -40], [27, 0], [34, 34], [35, 50], [26, 62], [8, 66]], 12), ...leaf(0, 44, 18), ...leaf(2.1, 52, 26), ...leaf(4.2, 40, 24)], Z(-14));
    },
    trumpet() {
      return place([...place(lathe([[4, -100], [4.6, 34], [9, 62], [20, 82], [40, 96]], 14, { soft: true, caps: false }), move(0, 6, 0)), ...tube(arc(20, (t) => { const a = 2 * Math.PI * t; return [22 + Math.cos(a) * 18, Math.max(-46, Math.min(46, Math.sin(a) * 66)), 0]; }), 4, 6),
        ...[-14, 4, 22].flatMap((y) => [...place(cyl(6.4, 44, 8), move(20, y, 0), X(90)), ...place(cyl(8, 4, 8), move(20, y, 27), X(90))]), ...place(cyl(9, 12, 10, 4), move(0, -100, 0))], Z(-62));
    },
    candle() {
      return [...lathe([[52, -84], [58, -74], [54, -70], [16, -74]], 16), ...place(cyl(17, 96, 12), move(0, -26, 0)), ...place(lathe([[0, -2], [9, 12], [7, 26], [0, 50]], 8), move(0, 26, 0)), ...place(torus(15, 3.4, 14, 5), move(66, -72, 0), X(90))];
    },
    clock() {
      return [...place(cyl(66, 34, 20), X(90)), ...place(torus(66, 4, 20, 4), move(0, 0, 17), X(90)), ...place(box(5, 40, 3), move(0, 18, 20)), ...place(box(4, 30, 3), move(12, -7, 20), Z(-120)),
        ...Array.from({ length: 12 }, (_, i) => place(box(3, 9, 2), move(0, 0, 18), Z(i * 30), move(0, 54, 0))).flat(), ...[-1, 1].flatMap((s) => [...place(lathe([[25, 0], [22, 12], [10, 20], [0, 22]], 10), move(s * 38, 60, 0), Z(s * -32)), ...place(cyl(4, 32, 6), move(s * 44, -70, 0), Z(s * 30))]), ...place(cyl(3, 26, 5), move(0, 80, 0)), ...place(ball(7, 8, 5), move(0, 95, 0))];
    },
    pillow() {
      const n = 8, out = [], h = (u, v) => 34 * (Math.max(0, (1 - u ** 4) * (1 - v ** 4))) ** .5, P = (i, j, s) => { const u = i / n * 2 - 1, v = j / n * 2 - 1, k = 1 - .09 * (1 - Math.abs(u * v)); return [u * 92 * k, v * 66 * k, s * h(u, v)]; };
      for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = [P(i, j, s), P(i + 1, j, s), P(i + 1, j + 1, s), P(i, j + 1, s)]; out.push(G.face(s > 0 ? p : p.reverse())); }
      return out;
    },
    wool() {
      return [...ball(64, 14, 9), ...place(torus(65, 3, 22, 4), Z(28)), ...place(torus(65, 3, 22, 4), Z(-40), X(30)), ...place(torus(65, 3, 22, 4), X(78)), ...tube(arc(10, (t) => [44 + 58 * t, -58 - 14 * Math.sin(t * 5), 20 * Math.cos(t * 6)]), 3, 5)];
    },
    turnip() {
      const leaf = (a) => tube(arc(6, (t) => [Math.sin(a) * t * 34, 40 + 58 * t, Math.cos(a) * t * 34]), (t) => 4 + 6 * Math.sin(t * 3), 5);
      return [...lathe([[0, -100], [3, -74], [12, -56], [44, -36], [60, -6], [54, 22], [30, 38], [8, 42]], 14), ...leaf(.4), ...leaf(2.5), ...leaf(4.6)];
    },
  };

  const cache = {};
  const solid = (id) => cache[id] ??= MAKE[id]();

  /* Wires with the hidden ones left out: far faces first, each filled with the dark of the screen, then its edges. */
  function wires(ctx, faces, { x, y, size, spin = 0, tilt = 14, roll = 0, line = 1.6, fill = "#000", stroke = "#fff", shade = null }) {
    const m = G.mul(turn("x", tilt), turn("y", spin), turn("z", roll)), far = 620, list = [];
    for (const f of faces) {
      const n = G.dir(m, G.flat ? G.flat(f.p) : f.n[0]), p = f.p.map((v) => G.point(m, v)), c = p.reduce((s, v) => s.map((k, i) => k + v[i] / p.length), [0, 0, 0]);
      if (n[0] * -c[0] + n[1] * -c[1] + n[2] * (far - c[2]) <= 0) continue;
      list.push([c[2], p.map(([a, b, d]) => { const k = size * far / (far - d); return [x + a * k, y - b * k]; }), n]);
    }
    list.sort((a, b) => a[0] - b[0]);
    ctx.lineWidth = line; ctx.lineJoin = "round"; ctx.strokeStyle = stroke; ctx.fillStyle = fill;
    for (const [, p, n] of list) {
      ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
      if (shade) { ctx.fillStyle = ctx.strokeStyle = shade(n); ctx.fill(); ctx.lineWidth = .6; ctx.stroke(); } else { ctx.fill(); ctx.stroke(); }
    }
  }
  const api = { IDS: Object.keys(MAKE), solid, wires };
  if (typeof module !== "undefined") module.exports = api; else root.NEST_THINGS = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
