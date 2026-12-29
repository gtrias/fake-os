// TERNLINE: the panel and its instruments, at the places measured on the frames (320 x 200 points).
"use strict";
const COCKPIT = ((S) => {
  const { C, W, H, box, dot, line, poly, oval, ring, text, frame, grain, clip } = S;
  const SEE = 0; // where the panel lets the outside through
  const panel = new Uint32Array(W * H), chart = new Uint32Array(W * H);

  /* Painted metal: one tone, with a few points of its neighbours. */
  const half = (a, b, k = .45) => { let v = 0xff000000; for (const s of [0, 8, 16]) v += Math.round((a >> s & 255) * (1 - k) + (b >> s & 255) * k) << s; return v >>> 0; };
  const mix = (a, b, c, p = .22, q = .1) => { const d = half(a, b), l = half(a, c); return (x, y) => { const g = grain(x, y); return g < p ? d : g < p + q ? l : a; }; };
  const paint = mix(C.g3, C.g2, C.g4), pale = mix(C.g8, C.g7, C.g9, .3, .12), worn = mix(C.g5, C.g4, C.g6, .25, .25), deep = mix(C.g1, C.g0, C.g2, .2, .2), leaf = mix(C.g6, C.g5, C.g7, .3, .15);
  /* Draws a shape and its reflection. */
  const both = (p, c) => { poly(p, c); poly(p.map((v, i) => i % 2 ? v : W - v), c); };
  const pair = (x0, y0, x1, y1, c) => { line(x0, y0, x1, y1, c); line(W - 1 - x0, y0, W - 1 - x1, y1, c); };
  const two = (x, y, w, h, c) => { box(x, y, w, h, c); box(W - x - w, y, w, h, c); };
  const bulb = (x, y, a, b, c) => { box(x - 1, y - 1, 3, 3, b); dot(x - 1, y - 1, a); dot(x + 1, y - 1, a); dot(x - 1, y + 1, a); dot(x + 1, y + 1, a); dot(x, y, c); };
  const screw = (x, y, c = C.gb, big = 0) => { oval(x + .5, y + .5, 2.6 + big, 2.6 + big, C.g2); if (big) oval(x + .5, y + .5, 2.6, 2.6, C.g3); oval(x + .5, y + .5, 1.7, 1.7, C.g5); dot(x, y - 1, c); line(x - 1, y + 1, x + 1, y, C.g1); };
  /* A dark window with a steel edge that catches the light in one corner. */
  const glass = (x, y, w, h, flip) => { box(x - 1, y - 1, w + 2, h + 2, C.black); frame(x, y, w, h, C.steel); const n = Math.round(w * .62); for (let i = 0; i < n; i++) dot(flip ? x + w - 1 - i : x + i, y, C.n2); box(flip ? x + w - 1 : x, y + Math.round(h * .55), 1, h - Math.round(h * .55), C.n2); const cx = flip ? x : x + w - 2; box(cx, y, 2, 1, C.white); box(flip ? x : x + w - 1, y, 1, 2, C.white); };

  const paintPanel = () => {
    S.target(panel); panel.fill(SEE);
    /* The beam above. */
    poly([0, 0, 320, 0, 320, 19, 312, 19, 300, 17, 280, 14, 270, 12, 250, 10, 193, 10, 127, 10, 70, 10, 50, 12, 40, 14, 20, 17, 8, 19, 0, 19], paint);
    both([0, 13, 20, 13, 45, 9, 70, 9, 70, 10, 50, 12, 40, 14, 20, 17, 8, 19, 0, 19], deep);
    both([72, 5, 126, 5, 127, 9, 70, 9], mix(C.g2, C.g1, C.g3, .2, .3)); two(70, 9, 57, 1, C.g0);
    two(73, 3, 43, 1, C.black); two(73, 4, 43, 1, C.g4); two(86, 1, 13, 1, C.black);
    pair(51, 0, 69, 9, C.black); pair(50, 0, 68, 9, C.g8); pair(110, 0, 114, 3, C.g7); pair(111, 0, 115, 3, C.black);
    both([0, 0, 25, 0, 45, 9, 18, 12, 10, 13, 0, 10], C.black); pair(0, 10, 10, 13, C.g7); pair(10, 13, 44, 9, C.g7);
    for (const [k, on, by, hot] of [[1, "#fd0000", "#7a0000", "#fef600"], [0, "#0087dd", "#004a83", "#fef600"]]) {
      const m = (x) => k ? x : W - 1 - x;
      for (const [x0, y0, x1, y1] of [[4, 0, 23, 7], [13, 0, 30, 6]]) { line(m(x0), y0, m(x1), y1, S.col(by)); line(m(x0 + 1), y0, m(x1), y1 - 1, S.col(on)); }
      for (const [x, y] of [[4, 5], [3, 8], [10, 6], [16, 9], [9, 10]]) bulb(m(x), y, k ? S.col("#5c0000") : S.col("#0c5a00"), k ? C.red : S.col("#22ce00"), S.col(hot));
    }
    /* The sign, with a lamp between its two words. */
    poly([121, 0, 199, 0, 193, 10, 188, 19, 132, 19, 127, 10], pale); pair(121, 0, 127, 10, C.g4); pair(127, 10, 132, 18, C.ga); box(132, 18, 56, 1, C.g9); box(134, 0, 52, 16, paint);
    box(145, 0, 30, 1, C.g7); box(145, 2, 30, 2, C.black); box(135, 6, 50, 9, C.black);

    /* The two posts, with a strip of lamps on each. */
    both([0, 57, 71, 93, 71, 100, 60, 100, 38, 91, 24, 88, 0, 78], paint);
    both([0, 61, 71, 97, 71, 100, 66, 100, 0, 66], C.g0); both([0, 57, 71, 93, 71, 97, 0, 61], C.g7);
    pair(0, 57, 70, 93, C.ga); pair(0, 58, 70, 94, C.g9); pair(0, 61, 70, 97, C.g4);
    both([26, 78, 60, 95, 66, 100, 60, 100, 38, 91, 26, 87], mix(C.g3, C.g2, C.g4, .3, .05)); pair(0, 77, 24, 87, C.g0);
    both([0, 65, 25, 77, 20, 82, 0, 73], C.black); pair(0, 73, 19, 82, C.g7); pair(20, 82, 25, 78, C.g7);
    for (const s of [0, 1]) for (const [x, y, k] of [[1, 68, 1], [7, 71, 1], [13, 74, 1], [19, 77, 0]]) { const m = (v) => s ? W - 1 - v : v; oval(m(x) + (s ? -1.5 : 2.5), y - 2.5, 2.2, 1.4, k ? S.col("#003b60") : S.col("#5c0000")); bulb(m(x), y, k ? S.col("#003b60") : S.col("#5c0000"), k ? C.water : C.red, k ? C.white : C.yellow); }

    /* The shoulder of the panel. */
    const top = [70, 93, 116, 93, 123, 86, 197, 86, 204, 93, 250, 93];
    poly([...top, 262, 100, 278, 115, 42, 115, 58, 100], paint);
    poly([70, 93, 117, 93, 124, 86, 196, 86, 203, 93, 250, 93, 252, 100, 68, 100], C.g0);
    poly([71, 98, 120, 98, 127, 92, 193, 92, 200, 98, 249, 98, 251, 99, 69, 99], C.black);
    for (const [d, c] of [[0, C.gb], [1, C.g8], [2, C.g4]]) { pair(70, 93 + d, 116, 93 + d, c); pair(117, 92 + d, 123, 86 + d, c); box(123, 86 + d, 74, 1, c); }
    box(150, 86, 20, 1, C.white); box(68, 99, 184, 1, C.g2);
    both([44, 115, 58, 100, 62, 100, 48, 115], C.g8); pair(43, 114, 57, 100, C.g9); pair(50, 114, 64, 100, C.black); pair(54, 114, 68, 101, C.g1);
    both([60, 111, 70, 101, 94, 101, 94, 111], worn); two(60, 111, 34, 1, C.g0); two(56, 112, 38, 2, worn);
    for (const s of [0, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const x = 77 + i * 2 + (j & 1), y = 103 + j * 3; box(s ? W - 1 - x : x, y, 1, 2, C.black); }
    screw(71, 107, C.g8); screw(248, 107, C.g8);

    /* The middle: four windows and a column. */
    two(92, 100, 45, 62, paint); two(93, 101, 43, 12, leaf); two(93, 101, 43, 1, C.g8); two(135, 101, 1, 57, C.g7); two(93, 114, 43, 1, C.g0); two(93, 115, 43, 1, C.g9); two(93, 116, 43, 42, leaf); two(93, 116, 2, 42, C.g3);
    two(136, 93, 1, 69, C.g1); two(92, 158, 45, 1, C.g0); two(92, 159, 45, 2, worn); two(92, 161, 45, 1, C.g2); two(92, 100, 1, 62, C.g0);
    two(118, 93, 19, 8, mix(S.col("#2f582a"), C.g2, C.g4)); both([114, 101, 121, 93, 118, 93, 111, 100], C.g1); screw(127, 96, C.g7, 1); screw(192, 96, C.g7, 1);
    glass(97, 104, 36, 9); glass(187, 104, 36, 9, 1); glass(97, 118, 36, 38); glass(187, 118, 36, 38, 1);

    box(137, 93, 46, 70, C.g2); box(138, 93, 44, 69, pale); box(138, 93, 44, 3, mix(S.col("#2f582a"), C.g2, C.g4)); box(140, 95, 40, 1, C.g1); box(142, 96, 36, 5, C.black);
    box(140, 101, 40, 1, C.g9); box(150, 101, 20, 1, C.gb); box(156, 101, 8, 1, C.white); box(138, 93, 1, 69, C.g3); box(181, 93, 1, 69, C.g3);
    text("CAPACITOR", 160, 102, C.g6, .5);
    screw(142, 111); screw(177, 111); screw(142, 142); screw(177, 142);
    oval(160, 127, 21, 19.5, C.g4); oval(160, 127, 20, 18.6, C.black); for (let i = 0; i < 18; i++) { const a = 3.4 + i * .055; dot(160 + 20.4 * Math.cos(a), 127 + 19 * Math.sin(a), C.g9); }
    box(139, 146, 42, 1, C.g0); box(139, 147, 42, 1, C.g8); box(151, 147, 18, 1, C.gb); box(139, 148, 42, 2, leaf); box(141, 150, 38, 1, C.g1); box(142, 151, 36, 6, C.black);
    for (let i = 0; i < 6; i++) { const x = 143 + i * 6; box(x, 152, 4, 1, C.gb); box(x, 153, 4, 3, C.g7); box(x + 1, 154, 2, 1, C.g9); }
    box(141, 157, 38, 1, C.g8); box(154, 157, 13, 1, C.gb); box(138, 158, 44, 3, worn); box(137, 161, 46, 1, C.g3); box(135, 162, 50, 2, C.g2);

    /* The two displays. */
    two(0, 115, 91, 85, worn); two(0, 115, 91, 1, C.g9); two(90, 116, 1, 84, C.g7); two(2, 117, 87, 1, C.g0); two(0, 116, 2, 84, C.g2); two(2, 118, 1, 82, C.g6); two(3, 118, 85, 82, deep); two(3, 128, 85, 1, C.g3); two(5, 129, 81, 71, C.g0);
    for (const x0 of [0, W - 91]) {
      const m = x0 ? 2 : 0; box(x0 + 7 - m / 2, 119, 79, 9, C.g2); box(x0 + 8 - m / 2, 120, 77, 7, C.black); frame(x0 + 8 - m / 2, 120, 77, 7, C.g1);
      for (let i = 0; i < 3; i++) for (const k of [0, 1]) { const x = x0 + 9 - m / 2 + i * 6 + k * 58; box(x, 121, 5, 4, C.g2); box(x, 121, 5, 1, C.g4); box(x, 124, 5, 1, C.g5); dot(x + 2, 122, C.g3); }
      box(x0 + 30 - m / 2, 120, 33, 7, C.black);
      const b = x0 ? 233 : 7; box(b - 1, 129, 81, 71, C.black); frame(b, 130, 79, 72, C.lilac); frame(b + 2, 132, 75, 68, C.n1); dot(b + 2, 132, C.n5); dot(b + 76, 132, C.n5); dot(b + 39, 132, C.g7);
    }
    /* Under the panel: ribs of the floor, two pedals, a flask in its net and a strap. No pilot. */
    box(91, 162, 1, 38, C.black); two(91, 115, 1, 85, C.g0); box(91, 162, 46, 38, C.black); box(183, 162, 46, 38, C.black); box(137, 164, 46, 36, C.black);
    for (let y = 172; y < 200; y += 2) { const w = 10 + (y - 172) * .62, c = S.col(["#1c0a00", "#331300", "#4b1c00", "#6a2900"][Math.min(3, (y - 172) / 7 | 0)]); box(Math.round(160 - w), y, Math.round(w * 2), 1, c); }
    for (const s of [0, 1]) { const q = (p) => p.map((v, i) => i % 2 || !s ? v : W - v); poly(q([108, 178, 126, 175, 129, 194, 111, 198]), mix(S.col("#262b26"), S.col("#1a1d1a"), S.col("#343a34"))); for (let i = 0; i < 5; i++) line(...q([111 + i * .6, 180 + i * 3.6, 125 + i * .6, 178 + i * 3.6]).map((v, k) => k % 2 || !s ? v : v - 1), i % 2 ? S.col("#4a524a") : C.black); line(...q([108, 178, 126, 175]), S.col("#5c665c")); poly(q([115, 163, 119, 163, 121, 176, 117, 177]), S.col("#1a1d1a")); }
    poly([156, 164, 164, 164, 166, 172, 154, 172], S.col("#1c1c22")); for (let i = 0; i < 4; i++) box(154 - i, 172 + i * 2, 12 + i * 2, 2, i % 2 ? S.col("#121216") : S.col("#2a2a33")); box(158, 163, 4, 4, C.m2); box(158, 163, 1, 4, C.m5);
    for (const [x, w, c] of [[217, 9, "#7a1a10"], [217, 2, "#b83a22"], [224, 2, "#3c0a06"]]) box(x, 166, w, 21, S.col(c)); box(218, 163, 7, 3, C.n4); box(218, 163, 2, 3, C.n5); box(217, 171, 9, 1, C.gold); for (let i = 0; i < 4; i++) { line(215, 174 + i * 4, 227, 180 + i * 4, C.g4); line(227, 174 + i * 4, 215, 180 + i * 4, C.g4); }
    S.target();
  };

  /* The frame of the chart, S5. */
  const LAMP = [22, 51, 80, 109, 138, 167];
  const paintChart = () => {
    S.target(chart); const rows = [C.lilac, C.lilac, C.m5, C.m5, C.m4, C.m3, C.m2, C.m2, C.m1, C.m1];
    box(0, 0, W, H, (x, y) => rows[Math.max(0, Math.min(9, y / 20 + grain(x, y) * 1.1 - .4 | 0))]);
    for (const x of [0, 299]) { frame(x, -2, 21, 204, C.m3); box(x ? 299 : 20, 0, 1, H, C.m0); }
    box(20, 5, 280, 1, C.m3); box(20, 6, 280, 1, C.m6); box(20, 12, 280, 2, C.m3); box(22, 14, 276, 172, C.black);
    const bevel = (a, b, c) => { box(24, 16, 271, a, b); box(24, 16, a, 168, c); };
    box(24, 16, 271, 168, C.m1); poly([24, 16, 295, 16, 289, 22, 30, 22], C.m6); poly([24, 16, 30, 22, 30, 178, 24, 184], (x, y) => x < 26 ? C.m5 : x < 28 ? C.m3 : C.m2); poly([295, 16, 295, 184, 289, 178, 289, 22], (x) => x > 292 ? C.m1 : C.m4); poly([24, 184, 30, 178, 289, 178, 295, 184], (x, y) => y < 180 ? C.m4 : y < 182 ? C.m1 : C.m0);
    box(30, 20, 259, 2, C.m3); box(30, 22, 259, 156, C.black); box(20, 186, 280, 2, C.m4); box(20, 193, 280, 7, C.black);
    for (let i = 0; i < 9; i++) { const x = 25 + i * 30; box(x, 195, 29, 5, C.n3); box(x, 195, 29, 1, C.n4); box(x + 28, 195, 1, 5, C.n1); }
    for (const x of [4, 315]) for (const y of LAMP) { oval(x + .5, y + .5, 8.6, 8.2, C.g0); ring(x + .5, y + .5, 9, 8.6, C.m1); }
    for (const [x, y] of [[13, 36], [306, 36], [13, 180], [306, 180], [26, 2], [293, 2], [8, 193], [311, 193]]) { oval(x + .5, y + .5, 3.2, 3, C.m1); oval(x + .5, y + .5, 2.3, 2.1, C.m5); line(x - 1, y + 1, x + 1, y - 1, C.m0); dot(x - 1, y - 1, C.white); }
    S.target();
  };
  const lamp = (x, y, green) => { const r = green ? ["#0f4a00", "#179900", "#22ce00", "#b3f600", "#fef600"] : ["#730000", "#b40000", "#fd0000", "#fd9b00", "#fff540"]; r.forEach((c, i) => oval(x + .5 - i * .2, y + .5 - i * .2, 6.8 - i * 1.4, 6.4 - i * 1.3, S.col(c))); };

  /* ---- what changes ---- */
  const lay = () => { const b = S.buf; for (let i = 0; i < b.length; i++) if (panel[i]) b[i] = panel[i]; };
  const instruments = (s) => {
    const sign = s.tug ? (s.blink ? C.red : C.dim) : C.dim; text("CALL", 137, 8, C.line); box(157, 9, 6, 3, sign); text("TUG", 169, 8, C.line);
    text("LOG", 46, 121, s.talking ? C.lit : C.dim, .5); text("HELM", 274, 121, s.helm ? S.col("#22ce00") : C.dim, .5);
    for (let i = 0; i < 7; i++) { const x = 144 + i * 5; if (i >= 7 - s.charge) bulb(x, 98, S.col("#840000"), C.red, C.gold); else dot(x, 98, C.dim); }
    text("SPD", 100, 106, C.line); text(String(Math.round(s.speed)), 115, 106, C.text); text("CMD", 190, 106, C.line); text(String(s.command), 206, 106, C.text);
    /* Shield and armour. */
    const bars = (y, n, up) => { for (let i = 0; i < 4; i++) box(109, y + i, 20, 1, i < n ? ((up ? i : 3 - i) % 2 ? C.sky : C.blue) : C.dim); };
    bars(122, Math.ceil(s.shield[0] / 10), 1); bars(148, Math.ceil(s.shield[1] / 10), 0);
    const plate = (x, y, w, h, n, tall) => { box(x, y, w, h, C.dim); if (n > 0) for (let i = 0; i < 4; i++) if (i < n + 1) tall ? box(x + i, y, 1, h, i % 2 ? C.gold : C.lit) : box(x, y + i, w, 1, i % 2 ? C.gold : C.lit); };
    plate(114, 127, 10, 4, s.armour[0]); plate(114, 143, 10, 4, s.armour[1]); plate(109, 132, 4, 10, s.armour[2], 1); plate(125, 132, 4, 10, s.armour[3], 1);
    text(String(Math.round(s.shield[0])), 100, 131, C.text); text(String(Math.round(s.shield[1])), 100, 140, C.text);
    for (const y of [124, 147]) box(102, y, 3, 3, C.dim); if (s.closing) { box(102, 124, 3, 3, s.blink ? C.red : C.dim); }
    /* Lock, the self test, fuel. */
    box(190, 123, 3, 3, s.lock ? C.red : C.dim); text("LOCK", 195, 122, C.mid);
    for (let i = 0; i < 11; i++) { const y = 132 + i * 2, bad = s.broken.includes(i), c = bad ? C.red : C.mid; for (const [x, w] of [[191, 2], [195, 1], [197, 4 - i % 3 % 2], [203, 1], [205, 2]]) box(x, y, w, 1, c); }
    [..."FUEL"].forEach((ch, i) => text(ch, 210, 130 + i * 6, C.line));
    const heat = ["#6cf100", "#6cf100", "#7af200", "#90f500", "#a8f600", "#b3f600", "#cdf800", "#e3fb00", "#fcf700", "#fbe600", "#ffd700", "#fe9a00", "#fe7600", "#fe5800", "#fe3a00", "#fe1b02"];
    for (let i = 0; i < 16; i++) box(215, 122 + i * 2, 4, 1, 16 - i <= Math.ceil(s.fuel * 16) ? S.col(heat[i]) : C.dim); for (const [y, w] of [[122, 2], [128, 1], [134, 1], [140, 1], [146, 1], [152, 2]]) box(215 - w, y, w, 1, C.rose);
    /* Radar: straight ahead is the middle, behind is the edge. */
    ring(160, 127, 14.5, 13.5, C.ring); ring(160, 127, 6.5, 5.5, C.ring); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(160 + a * 5 - (a > 0), 127 + b * 4 - (b > 0), 160 + a * 10 - (a > 0), 127 + b * 9 - (b > 0), C.ring);
    for (const d of s.radar) { const r = Math.min(1, d.off / Math.PI) ** .8, x = Math.round(160 + Math.cos(d.at) * r * 18.5 - .5), y = Math.round(127 - Math.sin(d.at) * r * 17 - .5); if (d.kind === "point") { box(x - 3, y, 2, 1, C.white); box(x + 2, y, 2, 1, C.white); box(x, y - 3, 1, 2, C.white); box(x, y + 2, 1, 2, C.white); } else if (d.kind === "friend") box(x, y, 2, 2, S.col("#5358e9")); else dot(x, y, d.kind === "danger" ? C.red : C.n3); }
  };

  /* The sight in the glass. */
  const sight = (c = C.line) => { ring(160, 63, 9.5, 9.5, c); for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { for (let i = 6; i < 14; i++) dot(160 + a * i - (a > 0) * 0, 62 + b * i, c); for (const [i, w] of [[8, 1], [11, 1], [13, 2]]) for (let k = -w; k <= w; k++) dot(160 + a * i + (b ? k : 0), 62 + b * i + (a ? k : 0), c); } };

  /* ---- the displays ---- */
  const LEFT = 10, RIGHT = 236, WIDE = 73, TOP = 134;
  const open = (x) => { clip(x, 133, x + WIDE, 199); box(x, 133, WIDE, 66, C.black); };
  const head = (x, t, c, under) => { const n = S.width(t); text(t, x + WIDE / 2, TOP, c, .5); if (under) box(x + 2, TOP + 6, WIDE - 4, 1, c); return n; };

  /* The plan of the TERN-4, seen from above. Each part shows the state of one system. */
  const PLAN = {
    hull: [[-4, 40], [-7, 30], [-8, 16], [-6, 6], [-2, 0], [2, 0], [6, 6], [8, 16], [7, 30], [4, 40], [-4, 40]],
    wingL: [[-8, 13], [-19, 16], [-37, 30], [-41, 38], [-32, 37], [-20, 32], [-7, 32]], wingR: [[8, 13], [19, 16], [37, 30], [41, 38], [32, 37], [20, 32], [7, 32]],
    tail: [[-4, 40], [-13, 46], [-11, 48], [0, 43], [11, 48], [13, 46], [4, 40]],
  };
  const PART = { radar: [[-3, 5], [0, 2], [3, 5], [-3, 5]], screen: [[-3, 12], [-3, 18], [3, 18], [3, 12], [0, 9], [-3, 12]], engine: [[-3, 28], [-3, 38], [3, 38], [3, 28], [-3, 28]], helm: [[-28, 26], [-28, 33], [-17, 29], [-17, 19], [-28, 26]], lamp: [[17, 19], [17, 29], [28, 33], [28, 26], [17, 19]] };
  const trail = (pts, ox, oy, c, k = 1, mirror = 1) => { for (let i = 1; i < pts.length; i++) line(ox + pts[i - 1][0] * k * mirror, oy + pts[i - 1][1] * k, ox + pts[i][0] * k * mirror, oy + pts[i][1] * k, c); };
  const ship = (s) => {
    const x = LEFT, m = x + 36; open(x); head(x, "SHIP DISPLAY", C.text, 1); text("Lamp: " + (s.charge ? s.charge + " of " + s.most : "filling"), x + 1, 142, C.text); text("Mending: " + (s.mending || "nothing"), x + 1, 149, C.text);
    const oy = 156, k = .78; for (const q of ["hull", "wingL", "wingR", "tail"]) trail(PLAN[q], m, oy, C.line, k);
    for (const [q, p] of Object.entries(PART)) trail(p, m, oy, s.out[q] ? C.red : S.col("#a6ff2e"), k);
    if (s.mending) { box(x + 2, 154, 69, 1, C.dim); box(x + 2, 154, Math.round(69 * s.mended), 1, C.yellow); }
    if (s.hit) text(s.hit, x + WIDE / 2, 194, C.red, .5); clip();
  };

  const right = (s) => {
    const x = RIGHT; open(x);
    if (s.mode === "snow") { for (let i = 0; i < 95; i++) { const g = grain(i, s.step), h = grain(i + 500, s.step); dot(x + g * WIDE, 133 + h * 66, i % 5 ? S.col("#8a8a00") : C.yellow); } }
    else if (s.mode === "nav") { head(x, "NAV PLOT", C.soft); text("GOING TO", x + 1, 147, C.soft); text(s.name, x + 8, 154, C.soft); text("RANGE", x + 1, 167, C.soft); text(s.range, x + 8, 174, C.soft); text(s.foot || "(M) chart", x + 1, 187, C.soft); }
    else if (s.mode === "scan") { head(x, s.lock ? "TRACK LOCK" : "SCAN", s.lock ? C.red : C.soft); text(s.name ? "On: " + s.name : "On: nothing", x + 1, 141, C.soft); if (s.name) text("Range: " + s.range, x + 1, 148, C.soft); if (s.plan) s.plan(x + 36, 172); if (s.foot) text(s.foot, x + WIDE / 2, 193, s.bad ? C.red : C.soft, .5); }
    else if (s.mode === "list") { head(x, "LINK", C.soft); let y = 144; if (s.to) { text(s.to, x + WIDE / 2, y, C.soft, .5); y += 11; } s.rows.forEach((r, i) => { text(String(i + 1), x + 1, y, C.soft); for (const l of S.wrap(r, WIDE - 8)) { text(l, x + 7, y, s.over === i ? C.text : C.soft); y += 7; } y += s.gap; }); if (s.blink) text(s.word, x + WIDE / 2, 193, C.yellow, .5); if (s.left < 1) box(x, 198, Math.round(WIDE * s.left), 1, C.gold); }
    else if (s.mode === "face") s.face(x, 133);
    clip();
  };

  /* ---- S5: the chart ---- */
  const map = (s) => {
    S.buf.set(chart); LAMP.forEach((y, i) => { lamp(4, y, s.lamps >> i & 1); lamp(315, y, s.lamps >> (i + 6) & 1); });
    if (s.empty) return;
    box(31, 23, 152, 138, S.col("#2b4c00")); box(32, 24, 150, 136, C.space); clip(32, 24, 182, 160);
    for (let i = 0; i < 150; i++) { const x = 32 + grain(i, 7) * 150, y = 24 + grain(i, 8) * 136; dot(x, y, i % 11 ? S.col("#00006a") : i % 3 ? S.col("#5358e9") : C.white); }
    for (const z of s.ice) { ring(z.x, z.y, z.r, z.r / 1.2, S.col("#7a4a22"), 2); for (let i = 0; i < z.r * 2; i++) { const a = grain(i, z.x) * 6.3, d = Math.sqrt(grain(i, z.y)) * z.r * .9; dot(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d / 1.2, S.col("#6b6b7a")); } text(z.name, z.x, z.y - 2, S.col("#9a6432"), .5); }
    for (const w of s.ways) for (let i = 1; i < w.p.length; i++) line(...w.p[i - 1], ...w.p[i], w.on ? C.yellow : C.line, w.on ? 0 : 2);
    for (const p of s.points) { if (p.home) { box(p.x - 3, p.y - 1, 7, 3, C.yellow); box(p.x - 1, p.y - 3, 2, 2, C.yellow); } else frame(p.x - 2, p.y - 2, 5, 5, p.lit ? C.yellow : C.soft); p.home ? text(p.name, p.x, p.y - 11, C.yellow, .5) : text(p.name, p.x + (p.left ? -5 : 6), p.y - 2, C.soft, p.left ? 1 : 0); }
    if (s.friend) { box(s.friend[0], s.friend[1], 2, 2, C.sky); }
    const [px, py, a] = s.me, f = (r, d) => [px + Math.sin(a + d) * r, py - Math.cos(a + d) * r / 1.2]; poly([...f(6, 0), ...f(5, 2.6), ...f(5, -2.6)], C.sky); line(...f(6, 0), ...f(5, 2.6), C.white); clip();
    text(s.title, 236, 28, C.soft, .5); let y = 41; for (const [t, c, gap] of s.notes) for (const l of t ? S.wrap(t, 100) : [""]) { text(l, 187, y, C[c || "soft"]); y += l ? 8 : 5; if (gap) y += gap; }
    text(s.foot, 35, 166, C.soft); if (s.word && s.blink) text(s.word, 286, 166, C.yellow, 1);
  };
  /* S5 without the chart: a page of words, and somebody who says the last of them. */
  const page = (s) => {
    S.buf.set(chart); LAMP.forEach((y, i) => { lamp(4, y, s.lamps >> i & 1); lamp(315, y, s.lamps >> (i + 6) & 1); });
    text(s.title, 160, 27, C.yellow, .5); let y = 38; for (const [t, c] of s.rows) for (const l of S.wrap(t, 246)) { text(l, 37, y, C[c || "soft"]); y += 8; }
    frame(35, 105, WIDE + 4, 70, C.lilac); s.face(37, 107); y = 122; for (const l of S.wrap(s.last, 150)) { text(l, 122, y, C.yellow); y += 8; } if (s.blink) text(s.word, 280, 167, C.yellow, 1);
  };

  /* The tube, before the start: six-sided frames that come nearer. at: 0 inside, 1 out. */
  const tube = (at) => {
    const hex = (k) => { const X = (x) => 160 + x * k, Y = (v) => 53 + v * k; return [X(-1), Y(0), X(-.77), Y(-.31), X(.77), Y(-.31), X(1), Y(0), X(.77), Y(.31), X(-.77), Y(.31)]; };
    const last = 76 * Math.exp(at * 2.1), ks = []; for (let i = 5; i >= 0; i--) ks.push(last * Math.pow(1.42, i));
    const wall = ["#150902", "#2f1608", "#4a260f", "#663a19", "#825026", "#a06a36"].map(S.col), edge = ["#2a3f86", "#3f63c9", "#6d9df6", "#dfe6ff"].map(S.col), floor = ["#17171b", "#2a2a30", "#3d3d45", "#55555e"].map(S.col);
    const metal = (light) => (x, y) => { const low = y > 53 + Math.abs(x - 160) * .42, g = grain(x, y); if (low) return floor[Math.max(0, Math.min(3, light - 1.4 + g * .9 | 0))]; const a = Math.atan2((y - 53) * 2.4, x - 160), seam = Math.abs(((a * 7 / Math.PI) % 1 + 1) % 1 - .5) < .035; return seam ? wall[0] : wall[Math.max(0, Math.min(5, light + g * .8 | 0))]; };
    box(0, 0, W, 116, metal(3.1));
    ks.forEach((k, i) => {
      if (k > 700) return; const outer = hex(k * 1.09), inner = hex(k), rim = (h, up, side) => { for (let j = 0; j < 12; j += 2) line(h[j], h[j + 1], h[(j + 2) % 12], h[(j + 3) % 12], j === 2 ? up : j === 8 ? edge[0] : side); };
      poly(outer, metal(3.6 - i * .1)); rim(outer, edge[1], edge[1]); poly(inner, metal(2.5 - i * .28)); rim(inner, edge[3], edge[2]);
      if (i % 2 === 0) for (const m of [-1, 1]) { const r = k * .055, x = 160 + m * k * .9, y = 53 - k * .29; oval(x, y, r * 1.3, r, S.col("#7a0f0a")); oval(x - r * .2, y - r * .25, r * .9, r * .6, S.col("#c8231a")); oval(x - r * .4, y - r * .4, r * .35, r * .25, S.col("#ff8a70")); }
    });
    return hex(last * .985);
  };

  paintPanel(); paintChart();
  return { lay, instruments, sight, ship, right, map, page, tube, trail, PLAN, PART, LEFT, RIGHT, WIDE };
})(typeof module === "object" ? require("./screen.js") : SCREEN);
if (typeof module === "object") module.exports = COCKPIT;
