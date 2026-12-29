"use strict";
/* The tree house, built solid. Places are read from the frames: at(px, py, z) is the point that the camera of a
   station sees at that px of the recording, z units in front of its wall. 1 unit is 1 px at z = 0. */
(function (root) {
  const G = root.NEST_GEO, T = root.NEST_THINGS, F = root.NEST_FONT, { Zone, quad } = root.NEST_GL;
  const { move, turn, scale, box, lathe, cyl, ball, torus, tube, plate } = G;
  const X = (d) => turn("x", d), Y = (d) => turn("y", d), Z = (d) => turn("z", d);
  /* the PlayStation recording is 640 x 450 for a 4:3 picture: its y grows by 480 / 450 */
  const K = 480 / 450, at = (px, py, z = 0, cam = [0, 0, 640]) => { const s = (cam[2] - z) / 640; return [(px - 320) * s + cam[0], (240 - py * K) * s + cam[1], z]; };
  const pc = (px, py, z, cam) => at(px, py / K, z, cam), span = (n, z, far = 640) => n * (far - z) / 640;
  const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dice = (a, b) => a + (b - a) * rnd();

  /* ----- letters and signs, one picture for all ----- */
  const cells = {}; let atlas = null;
  function sign(name, x, y, w, h, paint) { cells[name] = [x / 1024, y / 1024, (x + w) / 1024, (y + h) / 1024]; const c = atlas.getContext("2d"); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); paint(c, w, h); c.restore(); }
  function drawSigns() {
    atlas = document.createElement("canvas"); atlas.width = atlas.height = 1024;
    const word = (c, s, x, y, st, col) => { c.strokeStyle = col; F.draw(c, s, x - F.measure(s, st) / 2, y, st); };
    sign("private", 0, 0, 512, 144, (c, w, h) => { c.fillStyle = "#c9c4b6"; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(90,80,60,${rnd() * .14})`; c.fillRect(rnd() * w, rnd() * h, dice(2, 40), dice(1, 5)); } word(c, "KNOCK", w / 2, 116, { sx: 11.4, sy: 13, line: 17, gap: 13, space: 30, r: 10 }, "#a01712"); });
    sign("bolt", 0, 160, 256, 300, (c, w, h) => { c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w, h * .36); c.lineTo(w / 2, h); c.lineTo(0, h * .36); c.closePath(); c.fillStyle = "#9ea1a2"; c.fill(); c.clip(); for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(40,42,44,${rnd() * .16})`; c.fillRect(rnd() * w, rnd() * h, dice(3, 50), dice(1, 6)); } c.fillStyle = "#070707"; c.beginPath(); for (const [i, [x, y]] of [[148, 34], [70, 134], [118, 140], [88, 236], [186, 112], [134, 108], [170, 40]].entries()) i ? c.lineTo(x, y) : c.moveTo(x, y); c.fill(); });
    const keys = "1234567890QWERTYUIOPASDFGHJKLZXCVBNM?"; [...keys].forEach((k, i) => sign("key" + k, (i % 16) * 64, 480 + Math.floor(i / 16) * 64, 62, 62, (c, w, h) => { c.fillStyle = "#d9d8cf"; c.beginPath(); c.arc(w / 2, h / 2, 30, 0, 7); c.fill(); word(c, k, w / 2, 45, { sx: 4.6, sy: 4.4, line: 6, gap: 0, space: 0 }, "#1b1a18"); }));
    sign("jam", 280, 160, 160, 96, (c, w, h) => { c.fillStyle = "#e7ded0"; c.fillRect(0, 0, w, h); word(c, "PLUM", w / 2, 66, { sx: 5, sy: 5, line: 8, gap: 6, space: 0 }, "#7a1840"); });
    sign("dial", 460, 160, 256, 256, (c, w) => { c.fillStyle = "#c9cfd2"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = "#20262a"; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24; c.lineWidth = i % 4 ? 5 : 9; c.beginPath(); c.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); c.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); c.stroke(); } });
    sign("small", 730, 160, 128, 128, (c) => { c.fillStyle = "#d7dadb"; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = "#445"; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); c.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); c.stroke(); } });
    sign("tape", 730, 300, 160, 60, (c, w, h) => { c.fillStyle = "#d8c98a"; c.fillRect(0, 0, w, h); word(c, "PULL", w / 2, 45, { sx: 4.6, sy: 4.6, line: 5, gap: 5, space: 0 }, "#2a2620"); });
    sign("sum", 880, 160, 140, 120, (c, w, h) => { c.fillStyle = "#121212"; c.fillRect(0, 0, w, h); c.fillStyle = "#e0c9a4"; c.fillRect(12, 12, 84, 22); c.fillStyle = "#d8d8d8"; for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) c.fillRect(12 + x * 15.4, 44 + y * 14, 9, 8); });
  }
  const cell = (name, w, h) => quad(w, h, cells[name]), SIGN = { k: 3, s: .05 };

  /* ----- pieces ----- */
  const WOOD = { c: "#8b7f56", k: 1 }, DARKWOOD = { c: "#3c3826", k: 1 }, STEEL = { c: "#7e8386", k: 2, s: .5 }, CHROME = { c: "#a9b4bd", k: 2, s: 1 }, GREY = { c: "#6d706c", k: 2, s: .2 }, BLACK = { c: "#0c0c0d", s: .35 }, WHITE = { c: "#c9ccca", s: .3 }, BLUE = { c: "#1f4f63", s: .25 };
  /* upright boards with gaps, and the day behind them */
  function boards(z, name, x0, x1, y0, y1, zz, { w = 88, wood = WOOD, gap = 4, lean = 0, dark = .2 } = {}) {
    for (let x = x0; x < x1;) { const b = dice(w * .75, w * 1.25), top = y1 + dice(-6, 14); z.add(name, box(b - dice(.6, gap), top - y0, 9), { ...wood, j: 0, c: shadeOf(wood.c, dice(1 - dark, 1 + dark)) }, move(x + b / 2, (top + y0) / 2, zz + dice(-3, 3)), Z(dice(-.5, .5) + lean)); x += b; }
  }
  const shadeOf = (c, k) => [1, 3, 5].map((i) => Math.min(1, parseInt(c.slice(i, i + 2), 16) / 255 * k));
  const reel = (z, name, m, r, mat = WHITE) => { // a film reel: rim, hub, three arms
    z.add(name, torus(r * .93, r * .07, 28, 6), mat, ...m, X(90)); z.add(name, cyl(r * .2, 8, 14), mat, ...m, X(90)); z.add(name, torus(r * .86, r * .03, 28, 5), mat, ...m, X(90), move(0, 6, 0));
    for (const a of [90, 210, 330]) z.add(name, box(r * .78, r * .16, 5), mat, ...m, Z(a), move(r * .5, 0, 0));
  };
  const disc = (z, name, m, r, holes, mat = CHROME) => { // a reel with round windows
    z.add(name, lathe([[r, -4], [r, 4]], 30), mat, ...m, X(90)); for (let i = 0; i < holes; i++) z.add(name, cyl(r * .27, 1, 14), { c: "#17191a" }, ...m, Z(i * 360 / holes + 90), move(r * .58, 0, 4.4), X(90)); z.add(name, cyl(r * .2, 14, 12), mat, ...m, X(90));
  };
  const lampOf = (z, name, m, r, c, e) => z.add(name, quad(r * 2, r * 2, [0, 0, 1, 1]), { k: 10, c, e }, ...m);
  const apple = (z, m, r, c) => { z.add("still", lathe([[r * .16, -r * .82], [r * .5, -r * .9], [r * .86, -r * .5], [r, .1 * r], [r * .84, r * .62], [r * .42, r * .8], [0, r * .58]], 18, { soft: true, caps: false }), { c, s: .8 }, ...m); z.add("still", tube([[0, r * .55, 0], [r * .06, r * .9, 0], [r * .2, r * 1.12, 0]], r * .05, 5), DARKWOOD, ...m); };

  const MAT = { fan: { c: "#8d9497", k: 2, s: .8 }, umbrella: { c: "#9c2a1b", s: .15 }, lantern: { c: "#8f2a18", s: .6 }, vane: { c: "#2a2c2e", s: .5 }, rope: { c: "#b39a62" }, carrot: { c: "#d96516", s: .3 }, trumpet: { c: "#c49a2e", s: .9 }, pillow: { c: "#b9b3a4" }, candle: { c: "#d8d2bb", s: .3 }, clock: { c: "#3f7d86", s: .5 }, wool: { c: "#a33a52" }, turnip: { c: "#a98bb0", s: .2 } };

  /* ----- A: computer, arm, cupboard, on one wall ----- */
  const SA = [0, 450, 960], CLOSE = [SA[2] + 104, 14, 520], GLASS = { y: 240 - 123 * K, w: 214, h: 170 };
  function wallA() {
    const z = new Zone({ bounds: [-700, -420, -190, 1750, 480, 330], sun: [-.42, .62, .9], amb: [.21, .23, .225], key: [1.62, 1.42, .98], base: .1, patches: [], glows: [{ p: [0, GLASS.y, 70], c: [.1, .95, .22], v: 0 }, { p: [0, 0, 0], c: [1, .1, .04], v: 0 }, { p: [0, 0, 0], c: [.1, 1, .1], v: 0 }] });
    const A = "still";
    // patches of sun: [x, y, half width, half height, light], from the lit places of the three frames
    z.look.patches = [[...at(105, 250).slice(0, 2), 95, 92, 1.05], [...at(420, 215).slice(0, 2), 66, 60, .8], [SA[1] - 60, 40, 150, 110, 1], [SA[1] + 110, 90, 110, 90, .95], [SA[2] - 40, 150, 330, 46, .35], [SA[2] + 60, -200, 380, 36, .8], [SA[2] + 420, -40, 330, 170, .34], [SA[1] + 300, 60, 80, 150, .8]];
    z.add(A, quad(3000, 520), { k: 5, c: "#3f7fc4", e: .9 }, move(500, 210, -420)); z.add(A, quad(3000, 560), { k: 5, c: "#2f7a1c", e: .72 }, move(500, -330, -418));
    boards(z, A, -720, 1770, -420, 470, -140, { gap: 7 });
    z.add(A, box(64, 900, 64), { c: "#7d724e", k: 1 }, move(1486, 0, -84)); z.add(A, box(330, 30, 30), DARKWOOD, move(1330, 214, 40), Y(-28), Z(8)); z.add(A, box(2600, 26, 26), DARKWOOD, move(500, 262, -112)); z.add(A, box(34, 620, 22), DARKWOOD, move(SA[1] - 150, 70, -118), Z(38)); z.add(A, box(30, 520, 22), DARKWOOD, move(330, 260, -112), Z(-52));
    // table
    z.add(A, box(1210, 22, 360), { c: "#4b442f", k: 1 }, move(210, -232, 60), Z(0)); z.add(A, box(1210, 400, 16), { ...DARKWOOD, c: "#1c1a12" }, move(210, -446, 214));

    // the monitor: a crate, a grey mask, the glass
    const g = GLASS, sup = (a, b, n = 3.2, m = 56) => path(m, (t) => { const w = 2 * Math.PI * t, c = Math.cos(w), s = Math.sin(w); return [Math.sign(c) * Math.abs(c) ** (2 / n) * a, Math.sign(s) * Math.abs(s) ** (2 / n) * b]; }).slice(0, -1);
    const hole = sup(g.w / 2 + 1, g.h / 2 + 1), dome = (x, y) => 3 + 13 * Math.max(0, 1 - (x / 107) ** 2 * .6 - (y / 85) ** 2 * .5);
    const rings = [0, .3, .55, .75, .9, 1].map((k) => hole.map(([x, y]) => [x * k, y * k, dome(x * k, y * k)])), glass = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < hole.length; j++) { const l = (j + 1) % hole.length, p = i ? [rings[i][j], rings[i + 1][j], rings[i + 1][l], rings[i][l]] : [rings[1][j], rings[1][l], rings[0][0]]; glass.push({ p, n: p.map(() => [0, 0, 1]) }); }
    z.add("glass", glass, { k: 4 }, move(0, g.y, 0)); z.part("glass").cast = false;
    const outer = [[-146, 104], [146, 104], [106, -92], [-106, -92]].map(([x, y]) => [x, y - 2]); // wide at the top, as in the frames
    const mask = []; hole.forEach((a, i) => { const b = hole[(i + 1) % hole.length], far = ([x, y]) => { let best = 1e9; for (let k = 0; k < 4; k++) { const p = outer[k], q = outer[(k + 1) % 4], ex = q[0] - p[0], ey = q[1] - p[1], den = x * ey - y * ex, t = (p[0] * ey - p[1] * ex) / den; if (t > 0) best = Math.min(best, t); } return [x * best, y * best, 26]; }; mask.push(G.face([[...a, 2], far(a), far(b), [...b, 2]])); });
    z.add("mask", mask, { c: "#6e716f", k: 8, s: .25, e: 1 }, move(0, g.y, 0));
    const rim = (p, q, w, c) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); z.add(A, box(l + w, w, 78), c, move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + g.y, 4), Z(Math.atan2(dy, dx) * 180 / Math.PI)); }, RED = { c: "#4a2318", k: 1, s: .12 };
    const o2 = [[-155, 111], [155, 111], [113, -99], [-113, -99]]; rim(o2[0], o2[1], 15, RED); rim(o2[1], o2[2], 13, RED); rim(o2[2], o2[3], 9, RED); rim(o2[3], o2[0], 13, RED); z.add(A, box(300, 200, 96), RED, move(0, g.y, -62));
    // box with two knobs
    const kb = at(323, 247, 8); z.add(A, box(178, 70, 60), GREY, move(kb[0], kb[1], -22));
    for (const x of [262, 377]) { const p = at(x, 242, 10), knob = path(24, (t) => { const a = t * 2 * Math.PI, r = 24 + 2.8 * Math.cos(a * 9); return [Math.cos(a) * r, Math.sin(a) * r]; }).slice(0, -1); z.add(A, plate(knob, 16), { c: "#33363a", s: .5 }, move(...p), Z(8)); z.add(A, cyl(17, 6, 20), CHROME, move(p[0], p[1], 22), X(90)); z.add(A, box(4, 15, 4), WHITE, move(p[0], p[1] + 3, 27), Z(-20)); }
    // typewriter
    const roll = at(313, 294, 60); z.add(A, cyl(15, span(214, 60), 18), { c: "#26282a", s: .5 }, move(...roll), Z(90)); for (const s of [-1, 1]) z.add(A, cyl(19, 13, 16), { c: "#4b5054", s: .4 }, move(roll[0] + s * 106, roll[1], 60), Z(90));
    z.add(A, tube([at(181, 292, 66), at(166, 268, 80), at(120, 270, 90), at(112, 274, 92)], 3.4, 6), BLACK);
    z.add(A, [G.face([at(196, 300, 66), at(158, 405, 150), at(478, 405, 150), at(432, 300, 66)]), G.face([at(158, 405, 150), at(152, 452, 158), at(486, 452, 158), at(478, 405, 150)]), G.face([at(196, 300, 66), at(196, 330, 40), at(158, 440, 120), at(158, 405, 150)]), G.face([at(432, 300, 66), at(478, 405, 150), at(478, 440, 120), at(432, 330, 40)]), G.face([at(196, 300, 66), at(432, 300, 66), at(432, 322, 40), at(196, 322, 40)])], BLUE);
    ["1234567890", "QWERTYUIOP", "ASDFGHJKL?", "ZXCVBNM"].forEach((line, r) => [...line].forEach((k, i) => { const y = 338 + r * 21, zz = 118 + r * 14, wide = 226 + r * 12, n = line.length - 1, p = at(318 - wide / 2 + wide * i / (n || 1) + (r % 2 ? 4 : -4), y, zz); z.add(A, cyl(9, 7, 14, 10.4), { c: "#bfbfb6", s: .3 }, move(...p), X(38)); z.add(A, cyl(2, 24, 5), STEEL, move(p[0], p[1] - 11, p[2] - 6)); z.add(A, cell("key" + k, 19, 19), SIGN, move(p[0], p[1] + 3.2, p[2] + 4), X(-52)); }));
    z.add(A, tube([at(222, 408, 170), at(414, 408, 170)], 8, 8), { c: "#c2c3bb", s: .3 });
    // paper and ruler on the table
    z.add(A, quad(150, 210), { c: "#a4b0ae" }, move(215, -219, 120), Z(0), X(-90), Z(18)); z.add(A, box(170, 3, 20), { c: "#a8833c", k: 1 }, move(225, -216, 140), Y(12)); z.add(A, box(60, 5, 7), BLACK, move(290, -215, 180), Y(-24));

    // A2: the reels, the recorder, the shelves, the arm
    const q = (x, y, d) => { const p = at(x, y, d); return [p[0] + SA[1], p[1], d]; }, m = (x, y, d) => move(...q(x, y, d));
    z.add(A, box(266, 14, 120), { c: "#9d8a4e", k: 1 }, m(150, 366, 10)); disc(z, A, [m(119, 178, -8)], 46, 5, WHITE); disc(z, "wheel", [], 47, 3, { c: "#b9bfc2", k: 2, s: .7 }); z.part("wheel").home = q(125, 277, 10);
    for (const s of [-1, 1]) { z.add(A, box(9, 184, 26), CHROME, m(122 + s * 56, 258, 0)); z.add(A, box(44, 24, 5), { c: "#3d5f86", s: .6 }, m(122 + s * 74, 239, 20), Y(s * 24)); z.add(A, cyl(9, 50, 12), CHROME, m(122 + s * 84, 284, 22), Z(90)); z.add(A, box(28, 44, 26), { c: "#5f87a8", s: .5 }, m(122 + s * 80, 332, 24)); z.add(A, box(16, 90, 16), { c: "#b39b58", k: 1 }, m(122 + s * 92, 322, 0)); z.add(A, torus(8, 2.4, 12, 5), WHITE, m(122 + s * 86, 262, 34), X(90)); }
    z.add(A, lathe([[60, -22], [60, 22]], 20, { from: -52, to: 52, caps: false }), { c: "#5777a0", s: .9 }, m(124, 212, -26)); z.add(A, box(108, 6, 60), CHROME, m(124, 238, 0)); z.add(A, box(100, 5, 50), CHROME, m(124, 226, 4));
    z.add(A, box(192, 150, 60), { c: "#77756a", k: 2, s: .15 }, m(376, 278, -30)); z.add(A, box(176, 100, 4), { c: "#8d8b80", k: 2, s: .2 }, m(376, 262, 4)); z.add(A, box(192, 26, 6), { c: "#b1a37e", k: 1 }, m(376, 334, 3)); z.add(A, box(80, 12, 8), { c: "#15161a" }, m(372, 327, 8)); for (const x of [352, 361, 370]) z.add(A, box(7, 13, 11), { c: "#a32215", s: .4 }, m(x, 327, 10));
    z.add(A, cyl(23, 5, 24), { c: "#1a1c1e" }, m(427, 247, 6), X(90)); z.add(A, cyl(4, 8, 10), CHROME, m(427, 247, 8), X(90)); reel(z, "reel", [], 47); z.part("reel").home = q(310, 238, 20); z.add(A, lathe([[60, -3], [60, 3]], 14, { from: 0, to: 92 }), CHROME, m(306, 246, 34), X(90), Y(0)); z.add(A, box(44, 30, 8), WHITE, m(372, 291, 8)); z.add(A, box(30, 12, 4), { c: "#24262a" }, m(372, 294, 13)); z.add(A, box(26, 18, 8), WHITE, m(372, 274, 8));
    for (const [x0, x1, y] of [[336, 420, 52], [322, 536, 176], [330, 528, 104]]) z.add(A, box(span(x1 - x0, -70), 9, 60), { c: "#6d5634", k: 1 }, m((x0 + x1) / 2, y, -70)); for (const x of [334, 424, 526]) z.add(A, cyl(6, 250, 7), { c: "#5a4527", k: 1 }, m(x, 120, -50), Z(dice(-2, 2)));
    z.add(A, box(42, 50, 30), { c: "#1b3f8c", s: .3 }, m(379, 146, -50)); z.add(A, box(36, 14, 2), WHITE, m(379, 138, -34)); apple(z, [m(450, 151, -40)], 30, "#b3200f"); apple(z, [m(491, 154, -46)], 20, "#b7ab1b"); for (const [x, r] of [[452, 17], [486, 15]]) z.add(A, lathe([[4, 0], [r, 8], [r, 10]], 14), { c: "#a7974f", s: .5 }, m(x, 100, -52));
    z.add(A, cyl(15, 46, 16), { c: "#5b1636", s: .9 }, m(574, 316, 70)); z.add(A, cyl(16, 8, 16), { c: "#c4a13e", s: .8 }, m(574, 288, 70)); z.add(A, cell("jam", 26, 20), SIGN, m(574, 318, 86));
    z.add(A, tube([q(212, 10, -90), q(218, 98, -92), q(232, 190, -70)], 4, 6), { c: "#101214", s: .4 }); z.add(A, ball(15, 12, 8), BLACK, m(219, 97, -88)); z.add(A, cyl(5, 110, 8), { c: "#8d1c13", s: .4 }, m(232, 170, -84), Z(-3));
    // the arm: a foot, and three pieces that turn (posed by arm() below)
    z.add(A, lathe([[86, 0], [84, 12], [60, 18], [58, 30], [30, 36]], 26), CHROME, m(524, 396, 40), scale(1, .9, .8));
    z.add("arm1", box(30, 170, 24), { ...CHROME, c: "#8f9a9c" }, move(0, 85, 0)); z.add("arm1", cyl(24, 44, 18), CHROME, X(90)); z.add("arm1", cyl(20, 46, 18), CHROME, move(0, 170, 0), X(90)); z.add("arm1", cyl(8, 110, 10), { c: "#c8ced0", k: 2, s: .9 }, move(25, 84, 0));
    z.add("arm2", box(24, 118, 20), { ...CHROME, c: "#99a4a6" }, move(0, 59, 0)); z.add("arm2", cyl(16, 38, 16), CHROME, move(0, 118, 0), X(90)); z.add("arm2", cyl(6, 90, 8), { c: "#c8ced0", k: 2, s: .9 }, move(-18, 60, 6));
    z.add("arm3", box(18, 78, 18), { ...CHROME, c: "#99a4a6" }, move(0, 39, 0)); z.add("arm3", cyl(13, 26, 14), CHROME, move(0, 80, 0), X(90)); for (const s of [-1, 0, 1]) z.add("arm3", tube([[s * 9, 86, 0], [s * 24, 104, 0], [s * 20, 130, 0], [s * 8, 142, 0]], (t) => 6 - 3 * t, 6), { c: "#b9c2c5", k: 2, s: .9 });
    z.arm = q(530, 366, 40);

    // A3: the cupboard, an old boiler on its side. Left end, seam, and a right half that slides.
    // Its small parts are placed and sized in px of the near frame (U units each).
    const cx = SA[2], r = 160, cy = 11, cz = -36, U = .64, seam = 62, end = 430, IRON = { c: "#565d63", k: 11, s: .28 }, on = (px, py) => { let p = pc(px, py, 110, CLOSE); for (let i = 0; i < 4; i++) p = pc(px, py, cz + Math.sqrt(Math.max(0, (r + 2) ** 2 - (p[1] - cy) ** 2)), CLOSE); return p; }, lean = (y) => -Math.asin(Math.max(-1, Math.min(1, (y - cy) / r))) * 180 / Math.PI;
    const shell = (name, x0, x1, mat, k = 1) => z.add(name, lathe([[r * k, x0], [r * k, x1]], 48, { caps: false }), mat, move(cx, cy, cz), Z(-90));
    shell("left", -206, seam, IRON); z.add("left", lathe([[r, -206], [r * .7, -226], [0, -232]], 48, { caps: false }), IRON, move(cx, cy, cz), Z(-90)); shell("left", seam - 9, seam, STEEL, 1.02); shell("right", seam + 1, end, IRON); shell("right", seam + 1, seam + 9, STEEL, 1.02); z.add("right", lathe([[r, end], [r * .7, end + 20], [0, end + 26]], 48, { caps: false }), IRON, move(cx, cy, cz), Z(-90));
    const put = (name, px, py, ...more) => { const p = on(px, py); return [name, move(...p), X(lean(p[1])), scale(U), ...more]; }, stick = (name, faces, mat, px, py, ...more) => { const [n, ...ms] = put(name, px, py, ...more); z.add(n, faces, mat, ...ms); };
    const bent = (w, h, uv, k = 1) => { const n = 12, out = [], R = (r + 3) / k; for (let i = 0; i < n; i++) { const a = [i / n, (i + 1) / n].map((t) => { const y = (t - .5) * h; return [y, Math.sqrt(R * R - y * y) - r / k - 1]; }), v = (t) => uv[3] + (uv[1] - uv[3]) * t; const f = quad(1, 1)[0]; out.push({ p: [[-w / 2, a[0][0], a[0][1]], [w / 2, a[0][0], a[0][1]], [w / 2, a[1][0], a[1][1]], [-w / 2, a[1][0], a[1][1]]], n: f.n, uv: [[uv[0], v(i / n)], [uv[2], v(i / n)], [uv[2], v((i + 1) / n)], [uv[0], v((i + 1) / n)]] }); } return out; };
    { const p = on(114, 240); z.add("plate", bent(176, 226, cells.bolt), SIGN, move(p[0], cy, p[2])); z.part("plate").cast = false; }
    { const p = on(393, 112), n = 14, w = 226, h = 62, uv = cells.private, a = 25 * Math.PI / 180, skin = (u, v) => { const x = (u - .5) * w * U, y = (v - .5) * h * U, X1 = p[0] + x * Math.cos(a) - y * Math.sin(a), Y1 = p[1] + (x * Math.sin(a) + y * Math.cos(a)) * .86; return [X1, Y1, cz + Math.sqrt(Math.max(0, (r + 2) ** 2 - (Y1 - cy) ** 2))]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q4 = [[i / n, j / 3], [(i + 1) / n, j / 3], [(i + 1) / n, (j + 1) / 3], [i / n, (j + 1) / 3]], f = G.face(q4.map(([u, v]) => skin(u, v))); f.uv = q4.map(([u, v]) => [uv[0] + (uv[2] - uv[0]) * u, uv[3] + (uv[1] - uv[3]) * v]); z.add("right", [f], SIGN); } }
    stick("right", box(236, 7, 40), STEEL, 458, 178, move(0, 0, 6)); { const p = on(457, 296), q2 = on(457, 182); z.add("right", box(236 * U, 168, 8), { c: "#5a5d5a", k: 2, s: .25 }, move(p[0], q2[1] - 82, on(457, 240)[2] + 1)); }
    for (const [px, py] of [[-22, 330], [196, 392]]) { stick("left", box(62, 40, 4), STEEL, px, py); for (const s of [-1, 1]) for (const t of [-1, 1]) stick("left", cyl(3, 4, 8), CHROME, px, py, move(s * 24, t * 12, 3), X(90)); }
    stick("left", box(26, 60, 10), STEEL, 278, 66, Z(8)); stick("right", box(80, 46, 6), STEEL, 640, 396);
    for (const [k, px, c, dim] of [["red", 403, "#ff1206", "#3a0a08"], ["green", 497, "#0cff10", "#062a08"]]) { const p = on(px, 160), dome = lathe([[17, -14], [17, 4], [13, 14], [0, 19]], 18, { soft: true, caps: false }), ms = [move(p[0], p[1], p[2] + 3), scale(U)]; z.add(k + "0", dome, { c: dim, s: .9 }, ...ms); z.add(k + "1", dome, { c, k: 5, e: 1 }, ...ms); lampOf(z, k + "1", [move(p[0] + 5, p[1] + 4, p[2] + 14)], 62, c, .62); z.part(k + "1").late = true; z.part(k + "1").cast = false; z.look.glows[k === "red" ? 1 : 2].p = [p[0], p[1], p[2] + 30]; }
    // a rubber glove nailed to the plate, full of wires
    const hand = on(444, 296); hand[2] = on(457, 240)[2] + 10; const h0 = [move(...hand), scale(U)], PALM = lathe([[0, -62], [40, -58], [54, -20], [58, 22], [44, 46], [0, 52]], 20, { soft: true }), fingers = [[-44, 24, -14, 80], [-14, 34, -3, 96], [16, 34, 6, 90], [44, 22, 14, 72]];
    for (const [name, mat] of [["glove0", { c: "#4a3312", s: .4 }], ["glove1", { c: "#e0930f", s: .8, e: .3 }]]) {
      z.add(name, PALM, mat, ...h0, move(0, -30, 0), scale(1, 1, .34)); for (const [x, y, a, l] of fingers) z.add(name, lathe([[13, -6], [14, l * .3], [13, l * .74], [9.6, l * .9], [5, l * .98], [0, l]], 14, { soft: true, caps: false }), mat, ...h0, move(x, y - 18, 0), Z(-a * .7));
      z.add(name, lathe([[14, -8], [15, 20], [12, 50], [7, 62], [0, 66]], 14, { soft: true, caps: false }), mat, ...h0, move(-46, -44, 2), Z(52));
    }
    lampOf(z, "halo", [move(hand[0], hand[1] - 4, hand[2] - 3)], 118, "#e8c414", .8); z.part("halo").late = true; z.part("halo").cast = false; z.hand = hand;
    // inside: a lit tray with the jar and a helmet
    const mid = cx + 300, TRAY = { c: "#8c9189", k: 11, s: .1 }; z.add("tray", box(470, 220, 6), TRAY, move(mid, cy, cz - 60)); z.add("tray", box(470, 6, 160), { ...TRAY, c: "#b9bcb6" }, move(mid, cy - 104, cz + 20), X(6)); z.add("tray", box(470, 6, 160), { c: "#191b18" }, move(mid, cy + 108, cz + 20), X(-8)); z.add("tray", box(464, 11, 6), { k: 5, c: "#dfe2df", e: .95 }, move(mid, cy + 114, cz + 92)); z.add("tray", box(464, 11, 6), STEEL, move(mid, cy - 114, cz + 94)); for (const s of [-1, 1]) z.add("tray", box(6, 220, 160), { ...TRAY, c: "#747a72" }, move(mid + s * 235, cy, cz + 20)); shell("tray", seam + 1, seam + 9, STEEL, 1.01);
    const jar = [move(mid - 34, cy - 6, cz + 26), Z(-62)]; z.add("jar", lathe([[34, -78], [40, -66], [40, 40], [26, 62], [26, 72]], 22), { k: 9, c: "#a9d4ee", s: .9, e: .16 }, ...jar); z.add("spark", cyl(27, 22, 16), { c: "#9a6b34", k: 1 }, ...jar, move(0, 78, 0));
    for (let i = 0; i < 5; i++) { let p = [0, -62, 0]; const pts = [p]; for (let j = 0; j < 7; j++) pts.push(p = [dice(-24, 24), -62 + (j + 1) * 15, dice(-18, 18)]); z.add("spark", tube(pts, 1.6, 4), { k: 5, c: "#d6f0ff", e: 1 }, ...jar); } lampOf(z, "jarglow", [move(mid - 34, cy, cz + 52), Z(-62), scale(.8, 1.25, 1)], 110, "#4fa8ff", .8); for (const n of ["jar", "jarglow"]) { z.part(n).late = true; z.part(n).cast = false; }
    z.add("tray", lathe([[72, 0], [70, 26], [54, 54], [28, 70], [0, 75]], 26, { soft: true, caps: false }), { c: "#8f9496", k: 2, s: .8 }, move(mid + 142, cy - 24, cz + 30), X(58), Z(8)); for (let i = 0; i < 26; i++) { const a = i * 2.4, k = Math.sqrt(i / 26) * .8; z.add("tray", cyl(2.4, 2, 6), { c: "#101112" }, move(mid + 142, cy - 24, cz + 30), X(58), Z(8), Y(a * 57.3), X(k * 78), move(0, 73, 0)); }
    z.add("tray", torus(73, 4, 26, 6), { c: "#8f1d16", s: .5 }, move(mid + 142, cy - 24, cz + 30), X(58), Z(8));
    for (const id of T.IDS) { z.add("carry-" + id, T.solid(id), MAT[id], scale(.42)); z.part("carry-" + id).on = false; }
    z.seam = cx + seam; z.inside = [mid, cy, 0];
    return z;
  }

  /* ----- B: the ship ----- */
  const RUST = { c: "#a8921c", k: 11, s: .4 };
  function hull(a, b, h, n = 40, rows = 7) { // half a bath: a long oval that gets smaller to the bottom
    const out = [], ring = (v) => { const k = Math.cos(v * Math.PI / 2) ** .5; return path(n, (t) => { const w = t * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w); return [Math.sign(c) * Math.abs(c) ** .8 * a * k + (c > 0 ? 12 * (1 - v) : 0), -h * Math.sin(v * Math.PI / 2), Math.sign(s) * Math.abs(s) ** .8 * b * k]; }); };
    for (let i = 0; i < rows; i++) { const p = ring(i / rows * .97), q = ring((i + 1) / rows * .97); for (let j = 0; j < n; j++) out.push(G.face([p[j + 1], p[j], q[j], q[j + 1]])); }
    return { faces: out, rim: ring(0) };
  }
  function shipZone() {
    const z = new Zone({ bounds: [-760, -330, -330, 1000, 520, 330], sun: [-.36, .8, .7], amb: [.2, .215, .22], key: [1.3, 1.16, .8], base: .24, patches: [[-10, 60, 190, 60, .9], [190, 60, 90, 60, .7], [250, -20, 80, 150, .5], [-240, 200, 200, 100, .4]], glows: [{ p: [-150, 20, 160], c: [1, .72, .3], v: 0 }] }), S = "still", m = (x, y, d) => move(...at(x, y, d));
    z.add(S, quad(2600, 900), { k: 5, c: "#3d7fcb", e: .8 }, move(100, 330, -560)); z.add(S, quad(2600, 500), { k: 5, c: "#26591a", e: .5 }, move(100, -240, -558));
    boards(z, S, 180, 1020, -340, 210, -205, { wood: { c: "#6f6a50", k: 1 }, gap: 9 }); for (const x of [250, 340, 560]) z.add(S, box(26, 700, 26), DARKWOOD, move(x, 30, -150), Z(3));
    // sheets of tin on the left, with a cross
    z.add(S, box(330, 470, 10), { c: "#4a4d4a", k: 11, s: .3 }, move(-360, -5, -190)); z.add(S, box(420, 300, 10), { c: "#343631", k: 11, s: .2 }, move(20, -130, -214)); for (const s of [-1, 1]) z.add(S, box(420, 20, 8), { c: "#2a2c28", k: 11, s: .2 }, move(20, -110, -206), Z(s * 34)); z.add(S, box(420, 18, 14), { c: "#4b4e49", k: 2, s: .4 }, move(20, 18, -206)); for (const s of [-1, 1]) z.add(S, box(440, 26, 12), { c: "#3a3c3a", k: 11, s: .3 }, move(-360, -70, -182), Z(s * 46)); z.add(S, cyl(22, 520, 14), { c: "#5a5d5a", k: 2, s: .5 }, move(-262, 30, -150), Z(-6)); z.add(S, box(600, 560, 10), { c: "#2c2e2b", k: 11, s: .2 }, move(-790, 40, -200));
    // the roof: slats with day between them, leaves
    for (let i = 0; i < 15; i++) z.add(S, box(900, 24, 8), { ...DARKWOOD, c: "#3b3728" }, move(80 + dice(-20, 20), 178 + i * 24, -180 + i * 30), Z(-16 + dice(-2, 2)), X(32)); for (const [x, a] of [[-60, -40], [170, -48], [400, -40]]) z.add(S, box(700, 30, 26), { ...DARKWOOD, c: "#2c291d" }, move(x, 230, -120), Z(a)); z.add(S, tube([at(40, 0, 120), at(190, 78, 60), at(235, 20, 80)], 10, 8), { c: "#5f6468", k: 2, s: .6 });
    for (let i = 0; i < 620; i++) { const u = rnd(), y = i % 3 ? dice(96, 200) : dice(180, 420); z.add(S, plate([[0, 0], [9, 5], [22, 0], [9, -5]], .6), { c: ["#2f5a1b", "#1d3d12", "#4b7a22"][i % 3], s: .1 }, move(-420 + u * 760, y + Math.sin(u * 9) * 24, dice(-260, -60)), Z(dice(0, 360)), X(dice(-60, 60)), scale(dice(.8, 1.7))); }
    // the bath
    const c = at(312, 268, 0), H = hull(172, 74, 122), b = "boat", B = [move(c[0], c[1] + 42, 0), Y(-14)]; z.add(b, H.faces, RUST, ...B); z.add(b, G.place(H.faces, scale(.955, .93, .93)).map((f) => ({ p: [...f.p].reverse(), n: [...f.n].reverse().map((v) => v.map((q) => -q)) })), { c: "#6e6a4c", k: 11, s: .3 }, ...B); z.add(b, tube(H.rim, 8, 8), { c: "#c2ab2a", s: .7 }, ...B);
    for (const [x, zz] of [[-104, 34], [96, 34], [-104, -34], [96, -34]]) { z.add(b, tube([[x, -96, zz], [x * 1.12, -116, zz * 1.3], [x * 1.08, -134, zz * 1.4]], (t) => 10 - 3 * t, 7), { c: "#8b7a2b", k: 2, s: .6 }, ...B); z.add(b, ball(11, 10, 7), { c: "#8b7a2b", k: 2, s: .7 }, ...B, move(x * 1.08, -138, zz * 1.4)); }
    // wings of an old table, bolts, a crooked chimney pipe, ropes to the roof
    z.add(b, box(120, 6, 210), { c: "#7b6a2e", k: 1 }, ...B, move(38, -18, 0), Z(5)); for (const s of [-1, 1]) z.add(b, tube([[s * 128, 0, 30], [s * 60, 150, 0], [s * 48, 330, -20]], 2.6, 5), { c: "#a08a5a" }, ...B);
    z.add(b, tube([[118, -20, 50], [146, -50, 70], [150, -90, 66]], 13, 10), { c: "#59442f", k: 11, s: .4 }, ...B); for (let i = 0; i < 7; i++) z.add(b, torus(14, 2.4, 12, 5), { c: "#8a6b3f", s: .5 }, ...B, move(126 + i * 4, -26 - i * 9, 54 + i * 3), Z(-34)); z.add(b, box(64, 26, 40), { c: "#17181a", s: .3 }, ...B, move(40, 16, 0)); z.add(b, cyl(3, 156, 7), STEEL, ...B, move(-46, 76, -10));
    // what the visitor brings, each in its place
    const put = (id, mat, ...ms) => z.add("got-" + id, T.solid(id), mat, ...B, ...ms); for (const [id, ...ms] of [["fan", move(-150, -6, 62), Y(-36), scale(.62)], ["umbrella", move(-46, 150, -10), scale(.95, .7, .95)], ["lantern", move(-196, 56, 26), scale(.42)], ["vane", move(70, 92, -10), scale(.72)], ["rope", move(116, 28, 26), scale(.44)], ["carrot", move(-232, 92, 54), Z(170), scale(.4)],
      ["trumpet", move(-140, 10, 62), scale(.6)], ["pillow", move(-46, 120, -10), scale(.7)], ["candle", move(-170, 44, 20), scale(.42)], ["clock", move(70, 60, 0), scale(.5)], ["wool", move(116, 34, 20), scale(.42)], ["turnip", move(-226, 86, 54), scale(.38)]]) put(id, MAT[id], ...ms);
    z.add("got-carrot", tube([[-120, 10, 30], [-190, 110, 44], [-232, 140, 54], [-232, 128, 54]], 3, 5), WOOD, ...B);
    lampOf(z, "light", [...B, move(-196, 48, 60)], 100, "#ffb648", .8); z.part("light").late = true; z.part("light").cast = false;
    goat(z, "goat", [...B, move(26, 40, 10), Y(200)], 1);
    // the hatch on the right, and things on the wall
    z.add(S, plate(path(12, (t) => { const a = t * 2 * Math.PI; return [Math.cos(a) * 54, Math.sin(a) * 62]; }).slice(0, -1), 12), { c: "#62665f", k: 11, s: .4 }, m(505, 262, -140), Y(-18)); z.add(S, cyl(16, 10, 16), CHROME, m(496, 292, -126), X(90)); z.add(S, tube([at(470, 205, -130), at(500, 192, -120), at(540, 200, -130)], 4, 6), STEEL);
    z.add(S, box(2200, 20, 700), { c: "#2b281b", k: 1 }, move(100, -300, 40), Y(0)); for (let i = 0; i < 12; i++) z.add(S, tube([[dice(-400, 300), -286, dice(20, 200)], [dice(-300, 300), -278, dice(60, 220)], [dice(-300, 400), -286, dice(20, 200)]], 4, 5), { c: "#3c4044", s: .5 });
    return z;
  }
  function goat(z, name, ms, k) {
    const BROWN = { c: "#7a4d2a" }, PALE = { c: "#d9d2c0" }, HORN = { c: "#55503f", s: .4 }, g = (f, mat, ...m) => z.add(name, f, mat, ...ms, scale(k), ...m);
    g(ball(30, 14, 9), BROWN, scale(1.35, .95, .85)); g(ball(16, 12, 8), BROWN, move(46, 30, 0), Z(-30), scale(1, 1.6, .9)); g(ball(15, 12, 8), BROWN, move(62, 54, 0), Z(-20), scale(1.4, .85, .8)); g(ball(8, 10, 6), PALE, move(80, 48, 0)); for (const s of [-1, 1]) { g(ball(8, 8, 6), s < 0 ? PALE : BROWN, move(50, 60, s * 18), X(s * 60), scale(.6, 1.7, .4)); g(tube([[52, 64, s * 6], [44, 82, s * 9], [30, 88, s * 12]], (t) => 4 - 3 * t, 6), HORN); g(ball(2.6, 6, 5), { c: "#111111", s: 1 }, move(70, 60, s * 11)); for (const x of [-24, 24]) g(cyl(5.4, 44, 7), BROWN, move(x, -38, s * 12)); } g(tube([[78, 40, 0], [80, 30, 0], [76, 20, 0]], (t) => 4 - 3 * t, 5), PALE); g(tube([[-38, 12, 0], [-48, 24, 0]], 4, 5), PALE);
  }

  /* ----- C: the projector ----- */
  function filmZone() {
    const z = new Zone({ bounds: [-760, -420, -330, 860, 420, 330], sun: [-.3, .7, .9], amb: [.15, .16, .155], key: [1, .92, .68], base: .34, patches: [[60, 60, 230, 160, .75], [290, -60, 60, 120, .5]], glows: [{ p: [85, -4, 70], c: [.1, 1, .3], v: .5 }, { p: [-18, 46, 60], c: [1, .86, .5], v: 0 }] }), S = "still", m = (x, y, d) => move(...at(x, y, d));
    z.add(S, quad(2200, 420), { k: 5, c: "#4c8fd8", e: .85 }, move(0, 250, -430)); z.add(S, quad(2200, 620), { k: 5, c: "#3f9a1c", e: .72 }, move(0, -270, -428));
    boards(z, S, -760, 860, -430, 430, -230, { wood: { c: "#565338", k: 1 }, gap: 12, dark: .35 }); for (const [x, a, w] of [[-262, -4, 46], [-205, 3, 30], [330, 4, 40], [-560, 0, 50]]) z.add(S, box(w, 900, 30), { ...DARKWOOD, c: "#1f1d15" }, move(x, 0, -80), Z(a));
    // suitcase
    z.add(S, box(420, 190, 170), { c: "#262520", s: .3 }, m(368, 392, 0), Z(-1)); z.add(S, box(330, 26, 120), { c: "#121211", s: .9 }, m(372, 292, -6), Z(-3)); z.add(S, box(420, 12, 172), { c: "#33322b", s: .5 }, m(368, 306, 0), Z(-1)); z.add(S, cyl(10, 10, 14), { c: "#93362c", s: .8 }, m(523, 298, 80), X(60)); z.add(S, box(26, 16, 8), BLACK, m(214, 380, 88));
    // a board cut by hand, with the machine on it
    const BOARD = { c: "#b39858", k: 1, s: .1 }, poly = [[228, 96], [258, 98], [278, 126], [330, 134], [350, 122], [420, 134], [496, 156], [500, 184], [468, 236], [300, 240], [252, 222], [246, 146]].map(([x, y]) => at(x, y, 0).slice(0, 2)); z.add(S, plate(poly, 14), BOARD);
    for (const [n, x, y, r] of [["reelA", 210, 62, 46], ["reelB", 455, 91, 80]]) { reel(z, n, [], r, { c: "#b7bab3", k: 2, s: .5 }); z.part(n).home = at(x, y, 16); } disc(z, S, [m(455, 91, 4)], 58, 0, { c: "#1c1d1e", s: .4 });
    disc(z, "gear", [], 31, 6, { c: "#c4c8c6", k: 2, s: .6 }); z.part("gear").home = at(356, 153, 18);
    z.add(S, box(84, 58, 60), BLACK, m(250, 186, 26)); z.add(S, cyl(24, 32, 20), { c: "#1b1c1f", s: .8 }, m(212, 184, 30), Z(90)); z.add(S, cyl(17, 34, 20), { c: "#30343a", s: 1 }, m(209, 184, 30), Z(90)); for (let i = 0; i < 7; i++) z.add(S, box(3, 60, 62), { c: "#26282b", s: .5 }, m(240 + i * 7, 186, 26));
    z.add(S, cyl(15, 150, 18), { c: "#3d4245", k: 2, s: .8 }, m(392, 203, 30), Z(88)); for (const x of [330, 412, 466]) z.add(S, torus(15, 4, 18, 6), CHROME, m(x, 203, 30), Z(88)); z.add(S, tube([at(300, 128, 16), at(312, 106, 24), at(346, 104, 26), at(376, 128, 24)], 3, 6), STEEL); z.add(S, tube([at(286, 134, 18), at(300, 178, 24), at(302, 224, 26)], 5, 6), STEEL);
    z.add(S, box(78, 38, 22), { c: "#6f756f", k: 2, s: .4 }, m(380, 238, 34)); for (let i = 0; i < 4; i++) z.add(S, box(11, 8, 4), { c: "#1a1c1b" }, m(352 + i * 14, 246, 47)); for (const [x, y] of [[228, 134], [255, 116], [418, 142], [452, 172], [478, 156], [492, 190]]) z.add(S, cyl(8, 12, 12), CHROME, m(x, y, 12), X(90)); for (const x of [254, 270, 286]) z.add(S, cyl(8, 22, 12), CHROME, m(x, 238, 34));
    const L = at(407, 230, 48); z.add("lamp", ball(5, 8, 6), { k: 5, c: "#46ff86", e: 1 }, move(...L)); lampOf(z, "lamp", [move(L[0], L[1], 62)], 34, "#22ff66", .8); const L2 = at(312, 246, 48); z.add("lamp", ball(4, 8, 6), { k: 5, c: "#46ff86", e: 1 }, move(...L2)); lampOf(z, "lamp", [move(L2[0], L2[1], 62)], 44, "#12d050", .7);
    // the light when it runs
    const e = at(196, 184, 30); z.add("beam", quad(16, 62), { k: 5, c: "#f0dca0", e: .8 }, m(302, 188, 40)); lampOf(z, "beam", [m(302, 188, 44)], 60, "#ffe39a", .5); const cone = (w, c, v, d) => z.add("beam", [{ p: [[e[0], e[1] - 9, 30 + d], [e[0], e[1] + 9, 30 + d], [e[0] - 420, e[1] + w * 1.1, 30 + d], [e[0] - 420, e[1] - w, 30 + d]], n: Array(4).fill([0, 0, 1]), uv: [[.5, .44], [.5, .56], [.02, .6], [.02, .4]] }], { k: 10, c, e: v }); cone(66, "#d8c890", .42, 0); cone(40, "#7ed4a0", .3, 2); cone(20, "#ff9a70", .3, 4);
    for (const n of ["lamp", "beam"]) { z.part(n).late = true; z.part(n).cast = false; }
    return z;
  }

  /* ----- D: the switch ----- */
  function switchZone() {
    const z = new Zone({ bounds: [-860, -420, -260, 860, 470, 330], sun: [.3, .5, .9], amb: [.17, .17, .14], key: [2, 1.8, 1.24], base: .3, patches: [[250, -20, 190, 34, .5], [80, -90, 220, 40, .62], [-90, -160, 150, 60, .7], [330, -170, 240, 80, .55]], glows: [{ p: [58, 40, 80], c: [1, .95, .8], v: 0 }] }), S = "still", m = (x, y, d) => move(...at(x, y, d));
    z.add(S, quad(2400, 1300), { k: 5, c: "#2c6d78", e: .7 }, move(0, 0, -400)); boards(z, S, -160, 880, -430, 420, -150, { wood: { c: "#a39c78", k: 1 }, gap: 6, dark: .14 }); boards(z, S, -870, -164, -430, 420, -70, { wood: { c: "#5a5438", k: 1 }, gap: 4 });
    // tin roof that comes down to the left
    const s = at(160, 176, 0), a = 21; for (let i = 0; i < 26; i++) z.add(S, cyl(9, 1500, 8), { c: "#23251f", k: 2, s: .12 }, move(s[0] + 200, s[1] + 128 + i * 15, -120 + i * 24), Z(90 + a - 8)); z.add(S, box(1500, 44, 40), { c: "#241f13", k: 1 }, move(s[0] + 230, s[1] + 62, -100), Z(a));
    const PIPE = { c: "#8b918c", k: 2, s: .7 }; z.add(S, tube([at(388, 128, 8), at(388, 106, 8), at(396, 96, 8), at(420, 86, 8), at(600, 30, 8), at(760, -20, 8)], 13, 12), PIPE); z.add(S, tube([at(388, 240, 8), at(388, 312, 8), at(392, 328, 8), at(404, 336, 8), at(430, 338, 8), at(900, 338, 8)], 13, 12), PIPE); for (const [x, y, r] of [[388, 122, 90], [398, 330, 40], [612, 28, 69], [388, 262, 90]]) z.add(S, cyl(17, 22, 14), PIPE, m(x, y, 8), Z(r + 90));
    // the box: a biscuit tin
    z.add(S, box(100, 122, 44), { c: "#4a4128", k: 11, s: .35 }, m(381, 187, 0)); z.add(S, box(92, 114, 6), { c: "#5c5130", k: 11, s: .35 }, m(379, 187, 25)); for (const [x, y] of [[345, 158], [362, 156], [394, 156], [408, 158], [406, 178], [408, 188], [345, 184], [346, 207], [362, 209], [394, 208]]) z.add(S, box(11, 8, 3), { c: "#8d8038", s: .5 }, m(x, y, 30)); z.add(S, cell("tape", 46, 17), SIGN, m(378, 182, 31), Z(-4));
    z.add("handle", cyl(8.5, 88, 14), { c: "#9c2f1c", s: .5 }, Z(90)); for (const s2 of [-1, 1]) z.add("handle", box(6, 26, 8), STEEL, move(s2 * 38, 10, -8)); z.part("handle").home = at(370, 252, 40); z.part("handle").up = at(370, 122, 40);
    return z;
  }

  /* ----- F: the panel of the ship. Its places are px of the recording at 381 to 382 s. ----- */
  const BALL = { x: -7, y: -5, r: 64 }, LEAN = [0, 0, 640], FLY = [-35, 238, 889];
  function panelZone() {
    const z = new Zone({ bounds: [-760, -330, -120, 760, 420, 330], sun: [-.5, .75, .85], amb: [.42, .43, .46], key: [1.25, 1.2, 1.1], base: .66, patches: [[40, 110, 250, 90, .5]], glows: [{ p: [110, 86, 60], c: [1, .1, .06], v: 0 }, { p: [-152, 104, 40], c: [.1, 1, .2], v: 0 }] }), S = "still", m = (x, y, d = 8) => move(x - 320, 240 - y, d);
    z.add("sky", quad(5400, 3037.5, [-.25, -.25, 1.25, 1.25]), { k: 7 }, move(0, 330, -1100)); z.part("sky").cast = false;
    const TIN = { c: "#85898c", k: 11, s: .42 }, dome = [...path(28, (t) => { const a = Math.PI * (1 - t); return [Math.cos(a) * 352, 60 + Math.sin(a) * 142]; }), [380, -190], [300, -196], [-300, -196], [-380, -190]]; z.add(S, plate(dome, 12), TIN, move(0, 0, -6)); z.add(S, tube(path(40, (t) => { const a = Math.PI * (1 - t); return [Math.cos(a) * 352, 60 + Math.sin(a) * 142, 0]; }), 7, 8), { c: "#5d6163", k: 2, s: .7 });
    // the sides of the bath, left and right
    for (const s of [-1, 1]) { z.add(S, tube(path(16, (t) => [s * (352 + 160 * Math.sin(t * 1.3)), 150 - t * 330, -30 + t * 190]), 26, 12), { c: "#d8b51c", s: .6 }); z.add(S, tube(path(16, (t) => [s * (404 + 170 * Math.sin(t * 1.3)), 118 - t * 340, -60 + t * 190]), 60, 12), { ...RUST, c: "#b99a16" }); }
    z.add(S, box(1500, 260, 20), { c: "#7d6a14", k: 11, s: .3 }, move(0, -320, -20));
    // the cake cover
    const arch = path(30, (t) => { const a = Math.PI * (1.04 - 1.08 * t), c = Math.cos(a), q = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .72 * 395 - 10, 40 + Math.max(-.2, Math.sign(q) * Math.abs(q) ** .8) * 545, -40]; }); z.add("cover", tube(arch, 13, 8), { k: 9, c: "#a9a8aa", s: .3, e: .42 }); z.add("cover", [G.face(arch.map(([x, y]) => [x, y, -46]))], { k: 9, c: "#dfe3e6", s: 0, e: .07 }); z.add("cover", tube([[-236, 470, -36], [-206, 380, -34], [-190, 300, -34], [-184, 240, -34]], (t) => 10 + 17 * Math.sin(t * 3), 8), { k: 9, c: "#ffffff", s: 0, e: .32 }); z.part("cover").late = true; z.part("cover").cast = false;
    const screw = (x, y, r, c = "#b79a72") => { z.add(S, lathe([[r, 0], [r * .86, 5], [r * .5, 8], [0, 9]], 18, { soft: true, caps: false }), { c, s: .5 }, m(x, y, 0), X(90)); z.add(S, box(r * 1.5, r * .2, 2), { c: "#3a2e20" }, m(x, y, 9), Z(-34)); }; screw(95, 107, 19); screw(550, 137, 19); screw(38, 270, 12);
    // level with a bubble
    z.add(S, cyl(15, 166, 16), { c: "#5f7f9c", s: .9 }, m(302, 86, 16), Z(90)); z.add(S, cyl(15.5, 48, 16), { c: "#8a3a22", s: .7 }, m(390, 86, 16), Z(90)); z.add(S, ball(9, 10, 8), { c: "#c6e2ea", s: 1 }, m(300, 82, 26), scale(1.6, .8, .7)); for (const x of [260, 362]) { z.add(S, box(13, 82, 6), STEEL, m(x, 95, 30)); z.add(S, cyl(4, 5, 8), CHROME, m(x, 62, 34), X(90)); z.add(S, cyl(4, 5, 8), CHROME, m(x, 124, 34), X(90)); }
    // kitchen scale
    z.add(S, torus(58, 7, 36, 10), { c: "#dfe0dd", s: .8 }, m(115, 210, 6), X(90)); z.add(S, cell("dial", 106, 106), SIGN, m(115, 210, 5)); z.add("needle", box(56, 3.4, 2), { c: "#1b2228" }, move(20, 0, 0)); z.add("needle", cyl(6, 4, 10), STEEL, X(90)); z.part("needle").home = [-205, 30, 9];
    z.add("ok0", ball(10, 12, 8), { c: "#123c14", s: .8 }, m(167, 136, 4)); z.add("ok1", ball(10, 12, 8), { k: 5, c: "#22c02c", e: 1 }, m(167, 136, 4)); for (const y of [139, 165, 189, 215]) { z.add(S, torus(8, 3, 14, 6), { c: "#33363a", s: .7 }, m(198, y, 3), X(90)); z.add(S, cyl(4.5, 4, 8), CHROME, m(198, y, 3), X(90)); }
    // the green ball in its frame
    z.add(S, box(150, 154, 12), { c: "#4c4e4c", k: 2, s: .4 }, m(317, 243, 4)); for (const [x, y] of [[253, 183], [376, 187], [253, 304], [375, 305]]) screw(x, y, 10, "#9b8a72"); z.add(S, torus(66, 5, 40, 8), { c: "#b9bcba", k: 2, s: .9 }, m(313, 245, 12), X(90)); z.add("ball", quad(BALL.r * 2, BALL.r * 2), { k: 6 }, move(BALL.x, BALL.y, 15));
    // red and blue buttons
    for (const [n, x, y, c, dim] of [["red", 430, 153, "#ff2414", "#a8130c"], ["blue", 430, 213, "#3a48ff", "#16208c"]]) { z.add(S, torus(20, 4, 24, 8), { c: "#6c6f70", s: .8 }, m(x, y, 5), X(90)); for (const [k, col, e] of [["0", dim, 0], ["1", c, .35]]) z.add(n + k, ball(17, 16, 9), { c: col, s: .9, e }, m(x, y, 5), scale(1, 1, .6)); }
    z.add(S, ball(35, 20, 10), { c: "#c3c8ca", s: .9 }, m(436, 305, 0), scale(1, 1, .3)); for (const [x, y] of [[585, 195], [625, 240]]) { z.add(S, cyl(15, 6, 6), { c: "#55585a", s: .7 }, m(x, y, 4), X(90)); z.add(S, tube([[0, 0, 0], [6, 16, 10], [9, 26, 14]], (t) => 4 + 4 * t, 8), CHROME, m(x, y, 8)); }
    // the telephone of two tins, its string
    z.add(S, cyl(42, 84, 24), { c: "#4a4d50", k: 2, s: .7 }, m(548, 330, 12), X(8)); for (const y of [296, 318, 342, 364]) z.add(S, torus(42.5, 1.8, 24, 5), { c: "#6b6f72", k: 2, s: .8 }, m(548, y, 12), X(8)); z.add(S, cyl(34, 3, 24), { c: "#a5a9aa", s: .8 }, m(548, 330, 54), X(90)); for (const [x, y] of [[0, 0], [12, 7], [-12, 7], [12, -7], [-12, -7], [0, 14], [0, -14]]) z.add(S, cyl(3.6, 2, 8), { c: "#131415" }, m(548 + x, 330 + y, 56), X(90)); z.add(S, tube([[196, -50, 20], [204, 30, 24], [176, 96, 16], [158, 160, 4]], 2.2, 5), { c: "#d9cda0" });
    z.add(S, box(92, 74, 12), { c: "#141516", s: .3 }, m(40, 344, 6), Z(4)); z.add(S, cell("sum", 86, 68), SIGN, m(40, 344, 13), Z(4)); for (const [y, c, r] of [[314, "#c02314", 0], [333, "#27a52c", 180]]) z.add(S, plate([[-9, -7], [9, -7], [0, 8]], 5), { c, s: .5, e: .25 }, m(138, y, 4), Z(r)); z.add(S, torus(12, 4, 16, 6), { c: "#3a3c3e", s: .7 }, m(167, 332, 5), X(90)); for (const [x, y] of [[121, 283], [158, 274], [456, 358], [474, 378]]) z.add(S, ball(8, 10, 7), { c: "#5b64c8", s: .9 }, m(x, y, 3));
    // the plate below: three red switches, a little dial, the lever
    z.add(S, plate([[-142, 80], [96, 80], [98, -90], [-146, -90]], 14), { c: "#8f9496", k: 2, s: .4 }, move(0, -190, 22)); z.add(S, cyl(34, 6, 24), { c: "#b9bdbd", s: .6 }, m(296, 388, 32), X(90)); z.add(S, cell("small", 58, 58), SIGN, m(296, 388, 36)); z.add("little", box(3, 44, 2), { c: "#a11d12" }); z.part("little").home = [-24, -148, 38];
    for (const [i, x, y] of [[0, 148, 390], [1, 210, 404], [2, 375, 398]]) { z.add(S, box(34, 66, 12), { c: "#2b2c2e", s: .4 }, m(x, y, i ? 32 : 6)); z.add("sw" + i + "0", box(26, 54, 16), { c: "#8f1a0c", s: .6 }, m(x, y, i ? 38 : 12), X(10)); z.add("sw" + i + "1", box(26, 54, 16), { c: "#ff4a18", s: .6, e: .5 }, m(x, y, i ? 38 : 12), X(-10)); }
    z.add(S, ball(26, 16, 10), { c: "#2c2e30", s: .4 }, move(16, -196, 30)); z.add("lever", cyl(10, 96, 14), { c: "#8f979b", k: 2, s: .9 }, move(0, 50, 0)); z.add("lever", ball(24, 18, 12), { c: "#a7b3bb", s: .9 }, move(0, 104, 0), scale(1, 1.15, 1)); z.add("lever", cyl(9, 8, 14), { c: "#c22a1c", s: .6 }, move(0, 128, 6), X(30)); z.part("lever").home = [16, -200, 40];
    return z;
  }
  /* px of the frames for what can be pressed on the panel, from the camera that leans in */
  const SWITCHES = [[148, 390], [210, 404], [375, 398]], LEVER = [336, 380];

  /* ----- the house ----- */
  const PLACES = { A: [0, [0, 0, 0]], B: [-90, [1500, 0, 550]], C: [-180, [700, 0, 1300]], D: [-270, [-740, 0, 700]], F: [0, [0, 0, 0]] };
  /* a camera: zone, place in it. yaw goes on turning right. */
  const STATIONS = {
    computer: ["A", SA[0], 0, 640], arm: ["A", SA[1], 0, 640], cupboard: ["A", SA[2], 0, 640], ship: ["B", 0, 0, 640], pictures: ["C", 0, 0, 640], off: ["D", 0, 0, 640],
    screen: ["A", .5 * 214 / 667, GLASS.y + 8 * 214 / 667, 640 * 214 / 667 + 8], glove: ["A", ...CLOSE], inside: ["A", 0, 0, 470], lean: ["F", ...LEAN], fly: ["F", ...FLY],
  };
  function eyeOf(name) { const [z, x, y, d] = STATIONS[name], [yaw, o] = PLACES[z], p = G.point(G.mul(move(...o), Y(yaw)), [x, y, d]); return { x: p[0], y: p[1], z: p[2], yaw, zone: z }; }

  function build(canvas) {
    const view = root.NEST_GL.start(canvas); if (!view) return null;
    drawSigns(); const zones = { A: wallA(), B: shipZone(), C: filmZone(), D: switchZone(), F: panelZone() };
    STATIONS.inside = ["A", zones.A.inside[0], zones.A.inside[1], 470];
    for (const [k, z] of Object.entries(zones)) { const [yaw, o] = PLACES[k]; z.matrix = G.mul(move(...o), Y(yaw)); view.build(z); }
    view.picture("atlas", 1, atlas, true);
    return { view, zones };
  }
  /* The three joints of the arm, in degrees, and where its hand is */
  function arm(z, a, b, c, swing = 0) {
    const m1 = G.mul(move(...z.arm), Y(swing), Z(a)), m2 = G.mul(m1, move(0, 170, 0), Z(b)), m3 = G.mul(m2, move(0, 118, 0), Z(c));
    z.part("arm1").m = m1; z.part("arm2").m = m2; z.part("arm3").m = m3; return G.point(m3, [0, 150, 0]);
  }
  /* Puts everything that moves in its place. s is the state of the house, kept by app.js. */
  const REST = [-7, -34, -96, 0];
  function pose(h, s) {
    const { A, B, C, D, F: P } = h.zones, on = (z, n, v) => { z.part(n).on = !!v; }, home = (z, n, ...ms) => { z.part(n).m = G.mul(move(...z.part(n).home), ...ms); };
    home(A, "wheel", Z(s.reels * 40)); home(A, "reel", Z(s.reels * 60)); const tip = arm(A, ...(s.arm ?? REST));
    for (const id of T.IDS) { on(A, "carry-" + id, s.carry === id); if (s.carry === id) A.part("carry-" + id).m = move(tip[0], tip[1] - 34, tip[2]); }
    const slide = move(s.lid * 560, 0, 0), left = move(-s.lid * 24, 0, 0), warm = s.touch;
    for (const n of ["right", "red0", "red1", "green0", "green1", "glove0", "glove1", "halo"]) A.part(n).m = slide; A.part("left").m = A.part("plate").m = left;
    on(A, "red1", !s.green && !s.night); on(A, "red0", s.green || s.night); on(A, "green1", s.green); on(A, "green0", !s.green); on(A, "glove1", warm > .5); on(A, "glove0", warm <= .5); on(A, "halo", warm > .5); on(A, "tray", s.lid > 0); for (const n of ["jar", "spark", "jarglow"]) on(A, n, s.lid > 0 && !s.spark);
    const g = A.look.glows; g[0].v = s.open * (s.wash ? 1.5 : .8); g[1].v = s.green || s.night || s.lid ? 0 : .95; g[2].v = s.green && s.lid < .5 ? .95 : 0;
    for (const id of T.IDS) on(B, "got-" + id, s.loaded.includes(id)); const lit = s.loaded.includes("lantern") && s.passed; on(B, "light", lit); B.look.glows[0].v = lit ? .8 : 0; on(B, "goat", s.done);
    home(C, "reelA", Z(s.film * 70)); home(C, "reelB", Z(s.film * 42)); home(C, "gear", Z(-s.film * 120)); on(C, "beam", s.beam); C.look.glows[1].v = s.beam ? .8 : 0;
    const a = D.part("handle").home, b = D.part("handle").up, k = s.handle; D.part("handle").m = move(a[0], a[1] + (b[1] - a[1]) * k, a[2] + 18 * Math.sin(k * Math.PI)); D.look.glows[0].v = k > .85 ? 2.4 : 0;
    s.sw.forEach((v, i) => { on(P, "sw" + i + "1", v); on(P, "sw" + i + "0", !v); }); home(P, "lever", Z(s.stick), X(24 - 58 * s.push)); home(P, "needle", Z(s.needle)); home(P, "little", Z(s.little)); on(P, "ok1", s.live); on(P, "ok0", !s.live);
    on(P, "red1", s.red); on(P, "red0", !s.red); on(P, "blue1", s.blue); on(P, "blue0", !s.blue); P.look.glows[0].v = s.red ? .7 : 0; P.look.glows[1].v = s.live ? .3 : 0;
  }
  root.NEST_ROOM = { build, pose, REST, eyeOf, arm, STATIONS, GLASS, BALL, SWITCHES, LEVER, SA, CLOSE, at };
})(typeof globalThis !== "undefined" ? globalThis : this);
