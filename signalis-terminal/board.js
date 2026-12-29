/* The fuse board. Every place is in the 640 × 360 grid measured on the still; labels, marks and values are the tribute's own. */
const BOARD = (() => {
  const { rect, box, poly, line, path, oval, glow, fade, rough, text, centre, figures, digit, times, mix, grain, px } = KIT;
  const ORANGE = 0x6a3004, WIRES = [0x5a0000, 0x5c201c, 0x6a5210];
  /* Seven columns above, seven switches below them: not the same step. */
  const colX = (i) => 223 + Math.round(35.2 * i), headX = (i) => 216 + Math.round(37.4 * i), lean = (i) => Math.round(2.1 * i - 5.5);
  /* The lamp of the board stands low and to the right. */
  const lit = (x, y) => .1 + .8 * Math.pow(Math.max(0, Math.min(1, (y - 40) / 190)), 1.5) * (.62 + .38 * x / 640);
  const metal = (c, seed = 1) => (x, y) => times(c, lit(x, y) * (.94 + .12 * grain(x, y, seed)));

  const mark = (b, x, y, s, c) => { box(b, x, y, s, s, c); line(b, x + 2, y + s - 3, x + s - 3, y + 2, c); };
  /* The danger mark of this house: a bolt between two bars. */
  const bolt = (b, x, y, s, c) => { rect(b, x, y, s, 3, c); rect(b, x, y + s - 3, s, 3, c); path(b, [[x + s * .7, y + 4], [x + s * .3, y + s * .52], [x + s * .66, y + s * .48], [x + s * .3, y + s - 5]], c, 2); };
  const wires = (b, x, y, w, gap = 6) => WIRES.forEach((c, i) => { rect(b, x, y + i * gap - 1, w, 1, 0x050000); rect(b, x, y + i * gap, w, 5, (X, Y) => times(c, .55 + .45 * lit(X, 230) - (Y - y - i * gap) * .06 + (y > 150 ? .25 : 0))); });
  const button = (b, x, y, c, on) => { oval(b, x, y, 7, 7, times(c, .75)); oval(b, x, y, 6.2, 6.2, 0x030404); if (on) return; oval(b, x, y, 4.4, 4.4, (X, Y) => mix(0x2c3030, 0x070808, Math.hypot(X - x + 1, Y - y + 1) / 5)); rect(b, x - 1, y - 2, 2, 2, times(c, 1.5)); };

  function part(b, p, x, y, k) {
    const t = (c) => times(c, k);
    if (p.kind === "coil") {
      rect(b, x + 1, y, 23, 24, (X, Y) => t(mix(0x343a3c, 0x202425, (Y - y) / 24))); box(b, x + 1, y, 23, 24, t(0x4a5254)); box(b, x + 3, y + 2, 19, 20, t(0x2a2f31));
      rect(b, x + 7, y + 6, 11, 12, 0x040505); rect(b, x + 7, y + 18, 11, 1, t(0x59605f));
      for (const s of [0, 16]) for (let j = 0; j < 11; j++) for (let i = 0; i < 8; i++) { const v = grain(x + s + i, y + j, 4); if ((i === 0 || i === 7) && v < .4) continue; px(b, x + s + i, y + 7 + j, t(i > 1 && i < 5 ? mix(0xa8803c, 0xe0c080, v) : mix(0x5a3a10, 0x9a6c28, v))); }
      return;
    }
    box(b, x, y, 25, 25, t(p.cross ? 0x6a7272 : 0x7c8686));
    if (p.cross) { oval(b, x + 13, y + 12, 7.3, 7.3, t(0xa02414)); path(b, [[x + 8, y + 7], [x + 12, y + 5], [x + 17, y + 7]], t(0xf07050)); oval(b, x + 13, y + 12, 5.2, 5.2, (X, Y) => t(mix(0xf4f8f8, 0x808686, Math.hypot(X - x - 11, Y - y - 14) / 8))); return; }
    [[0xd8c490, 0x9a8a60], [0x40f8f8, 0x1a9090], [0x40f8f8, 0x1a9090]].forEach(([hi, lo], j) => { const Y = y + 5 + j * 5; rect(b, x + 3, Y + 1, 21, 1, t(0xb08c40)); rect(b, x + 6, Y, 16, 2, t(hi)); rect(b, x + 6, Y + 2, 16, 1, t(lo)); rect(b, x + 6, Y + 3, 16, 1, t(times(lo, .3))); for (const i of [9, 12, 18]) rect(b, x + i, Y, 1, 3, t(j ? 0x0c5a5c : 0x5c6c8c)); });
  }
  const label = (p) => p.cross ? "" : p.kind === "coil" ? `+${p.volts}` : "/2";

  function back(night) {
    const b = KIT.make(), { columns, want } = night.board;
    rect(b, 0, 0, 640, 360, (x, y) => times(mix(0x010000, 0x1a1c1d, (x * .9 + y * .7 - 60) / 620), .96 + .08 * grain(x, y)));
    /* The box, open towards us */
    rect(b, 43, 17, 562, 323, 0x020201);
    poly(b, [[43, 18], [604, 18], [561, 44], [86, 44]], (x, y) => times(mix(0x070600, 0x010200, Math.abs(x - 150) / 330), .8 + .4 * grain(x, y)));
    poly(b, [[43, 18], [86, 44], [86, 316], [43, 340]], (x, y) => times(mix(mix(0x050500, 0x17160a, (y - 30) / 130), 0x0f110e, (y - 170) / 90), .85 + .3 * grain(x, y)));
    rect(b, 86, 44, 475, 272, (x, y) => times(mix(0x1d1705, 0x040403, Math.hypot((x - 150) / 1.1, y - 175) / 110), .75 + .5 * grain(x, y)));
    poly(b, [[561, 44], [604, 18], [604, 340], [561, 316]], (x, y) => times(mix(0x070a02, 0x010100, Math.hypot(x - 604, (y - 130) / 2) / 45), .8 + .4 * grain(x, y)));
    poly(b, [[86, 315], [561, 315], [604, 339], [43, 339]], (x, y) => { const edge = x < 150 ? 316 : x < 225 ? 322 + grain(x, y, 6) * 14 : x < 273 ? 326 : x < 302 ? 330 : x < 430 ? 327 : x < 458 ? 330 : x < 475 ? 324 - (475 - x) / 5 : x < 500 ? 325 : x < 511 ? 325 + (x - 500) / 2 : x < 530 ? 332 : x < 540 ? 330 : x < 562 ? 325 : 322; return times(y > edge ? mix(0x2a3031, 0x4a5455, x / 640) : mix(0x101213, 0x1c2021, x / 640), .85 + .3 * grain(x, y, 2)); });
    rect(b, 42, 74, 1, 265, (x, y) => mix(0x181b12, 0x343a30, 1 - Math.abs(y - 200) / 130)); rect(b, 43, 18, 1, 56, 0x0e0f0b); rect(b, 604, 64, 1, 118, (x, y) => mix(0x5a7a3a, 0x2c1e1a, Math.abs(y - 134) / 40)); rect(b, 44, 17, 560, 1, 0x070500);
    rect(b, 42, 339, 563, 2, (x) => mix(0x4c524e, 0xffffff, (x - 60) / 130));

    /* The big fuse */
    poly(b, [[112, 35], [117, 30], [140, 30], [160, 38], [168, 43], [163, 74], [122, 62], [122, 43]], 0x010101);
    for (const [top, high] of [[70, 44], [209, 42]]) rect(b, 118, top, 34, high, (x, y) => times(x < 121 ? 0x080000 : x < 128 ? mix(0x120000, 0x360606, 1 - Math.abs(x - 124) / 4) : x < 141 ? mix(0x0b0c0d, 0x1c2022, (x - 128) / 12) : mix(0x16201a, 0x050606, (x - 141) / 11), (top > 100 ? 1.35 : .8) * (.8 + .4 * grain(x, y))));
    poly(b, [[118, 69], [122, 60], [136, 60], [152, 64], [161, 76], [150, 76], [140, 71], [122, 71]], (x, y) => y < 66 + (x > 136 ? (x - 136) / 3 : 0) ? 0x0c0e0c : 0x2e2703);
    rect(b, 119, 113, 33, 2, (x) => mix(0xf0d020, 0x2a2404, Math.abs(x - 134) / 6)); rect(b, 119, 115, 34, 2, 0x1c1804); rect(b, 119, 207, 33, 2, (x) => mix(0xffffff, 0x3a3408, Math.abs(x - 136) / 9));
    rect(b, 119, 117, 34, 90, (x, y) => times(mix(0x1c1a05, 0x090800, Math.abs(y - 163) / 60), .8 + .4 * grain(x, y))); rect(b, 124, 117, 3, 90, (x, y) => mix(0x4a1206, 0x1a0502, Math.abs(y - 185) / 60)); rect(b, 134, 117, 3, 90, 0x0a0a08); rect(b, 135, 158, 2, 7, 0x9a8a18);
    for (const x of [128, 153]) rect(b, x, 120, 1, 82, (X, y) => mix(0x8a7a26, 0x30280a, Math.abs(y - 165) / 45));
    text(b, "MAIN FUSE", 139, 130, 0x5c2008, { down: true, step: 6 });
    poly(b, [[118, 251], [140, 251], [152, 246], [160, 245], [160, 249], [148, 256], [137, 258], [118, 257]], (x, y) => y < 252 ? 0x6e6e60 : times(0x181c1c, .8 + .4 * grain(x, y)));
    const say = 0x1c1c19; text(b, "HIGH VOLTAGE", 93, 268, say); box(b, 93, 275, 26, 27, 0x2a2b28); bolt(b, 98, 280, 16, 0x24241f);

    /* What feeds the two rails */
    WIRES.forEach((c, i) => rect(b, 193 + i * 5 - (i === 2 ? 1 : 0), 106, 4, 136, (x, y) => times(c, .7 + .25 * (y - 106) / 136))); for (const y of [107, 209]) { rect(b, 193, y - 1, 13, 3, 0x040404); rect(b, 194, y, 9, 1, 0x2c3030); }
    wires(b, 206, 90, 290); wires(b, 206, 163, 275); wires(b, 487, 163, 8); rect(b, 481, 163, 6, 16, 0x040404); poly(b, [[483, 163], [486, 163], [486, 178], [482, 178], [482, 169]], 0x1c2020);
    rect(b, 191, 90, 15, 16, metal(0x1c1e1e)); rect(b, 191, 163, 17, 16, metal(0x3c4040)); for (const y of [95, 168]) centre(b, "X", 199, y, 0x1a1c1c);
    for (const y of [91, 167]) figures(b, `${RULES.START}V`, 159, y, 5, 14, 0x8e8e8e, 0x565656);

    /* The columns */
    columns.forEach((c, i) => {
      const x = colX(i), dark = (v) => metal(v, i + 3);
      rect(b, x - 6, 43, 6, 170, 0x030303); rect(b, x, 43, 28, 99, dark(0x202324)); rect(b, x, 140, 28, 2, dark(0x3a4040)); rect(b, x, 142, 28, 7, 0x010101); rect(b, x, 145, 28, 2, dark(0x4c5454)); rect(b, x, 149, 28, 64, dark(0x3a4040)); rect(b, x, 149, 28, 1, dark(0x5a6262));
      poly(b, [[x + 28, 183], [x + 28, 212], [x + 14, 212]], (X, Y) => times(0x3e4646, lit(X, Y)));
      const k = .22 + .05 * i / 6; text(b, "EARTH", x + 1, 51, 0x161717, { step: 4.3 }); poly(b, [[x + 25, 52], [x + 28, 55], [x + 23, 55]], 0x161717); mark(b, x + 16, 69, 10, 0x1e1002); text(b, "A", x + 1, 79, 0x202222);
      const a = c.cross ? c : c.a, d = c.cross ? c : c.b; part(b, a, x + 1, 86, .5 + k * .3); part(b, d, x + 1, 158, .86 + k * .4);
      const n = (p, y, col) => { const w = label(p); if (p.cross) { for (const [q, s] of [[0, 1], [4, -1]]) { line(b, x + 8, y + 2 + q, x + 19, y + 2 + q, col); path(b, s > 0 ? [[x + 17, y + q], [x + 19, y + 2 + q], [x + 17, y + 4 + q]] : [[x + 10, y + q], [x + 8, y + 2 + q], [x + 10, y + 4 + q]], col); } } else figures(b, w, x + 14 - Math.ceil((w.length * 6 - 2) / 2), y, 4, 10, col, col); };
      n(a, 114, 0x8c4a10); n(d, 186, 0x9a5416); text(b, "x", x + 1, 134, 0x3a1c02); text(b, "T", x + 24, 134, 0x3a1c02); text(b, "B", x + 1, 151, 0x525a5a); text(b, "S", x + 3, 205, 0x5a6262); mark(b, x + 16, 201, 10, ORANGE);
    });

    /* The box of the battery, at the left of the switches */
    for (const y of [271, 287]) { rect(b, 151, y - 1, 8, 15, 0x040000); [2, 1, 0].forEach((w, j) => rect(b, 156, y + j * 5, 3, 4, WIRES[w])); }
    poly(b, [[159, 243], [165, 239], [212, 239], [205, 244], [159, 244]], metal(0x5c6460)); rect(b, 159, 244, 47, 75, (x, y) => times(x + (y - 244) * .55 > 212 ? 0x0a0b0b : 0x1c1f20, .92 + .16 * grain(x, y)));
    for (const y of [252, 256, 261, 266, 271, 275]) { rect(b, 159, y, 13, 2, 0x010101); rect(b, 159, y + 2, 13, 1, 0x2a2e2e); }
    bolt(b, 184, 248, 17, 0x4a5050); text(b, "N", 196, 280, 0x34383a); mark(b, 186, 290, 15, 0x4a2602); box(b, 162, 289, 9, 8, 0x4c5252); line(b, 164, 291, 168, 295, 0x4c5252); for (const y of [289, 296]) rect(b, 172, y, 8, 1, 0x4c5252); path(b, [[162, 301], [165, 299], [168, 301], [171, 299]], 0x4c5252); path(b, [[162, 305], [165, 303], [168, 305], [171, 303]], 0x4c5252); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) px(b, 173 + i * 2, 299 + j * 2, 0x4c5252);
    rect(b, 162, 307, 39, 2, 0x3c4242); text(b, "CAUTION", 165, 311, 0x4e5454, { step: 5 });

    /* The two readers */
    for (const [y, v, name, k] of [[62, want[0], "A", .5], [139, want[1], "B", 1]]) {
      poly(b, [[494, y + 8], [507, y], [507, y + 59], [500, y + 65], [494, y + 65]], 0x010000); rect(b, 507, y, 61, 60, (X, Y) => times(0x1b211e, k * (.94 + .12 * grain(X, Y)))); rect(b, 507, y, 61, 1, times(0x4a5452, k)); rect(b, 509, y + 58, 59, 1, 0x222828); rect(b, 510, y + 30, 54, 28, 0x010201);
      figures(b, `${v}V`, 511, y + (k < 1 ? 1 : 4), 6, 14, 0x929292, 0x5a5a5a); const o = times(0x744004, .5 + k * .5); text(b, "WANT", 546, y + 2, o); text(b, "NOW", 510, y + 23, o); figures(b, name, 547, y + 18, 5, 10, times(0x5c6a62, .5 + k * .5)); mark(b, 554, y + 17, 11, o);
    }
    rect(b, 526, 125, 23, 13, 0x020202); [0, 1, 2].forEach((i) => { rect(b, 531 + i * 6, 122, 5, 8, times(WIRES[i], .6)); rect(b, 531 + i * 6, 199, 5, 6, times(WIRES[i], .6)); }); poly(b, [[531, 131], [547, 130], [547, 137], [537, 137], [531, 135]], 0x0b100b);

    /* Danger panel and main switch */
    poly(b, [[463, 203], [500, 204], [570, 205], [570, 208], [475, 206], [463, 204]], 0x6c7674); rect(b, 475, 206, 36, 105, (x, y) => times(x > 502 - Math.max(0, y - 220) * .02 && y > 215 ? 0x070808 : 0x1d2121, .93 + .14 * grain(x, y)));
    poly(b, [[463, 204], [475, 206], [475, 310], [463, 298]], 0x020101); poly(b, [[502, 288], [540, 288], [540, 310], [502, 310]], 0x080909); rect(b, 511, 206, 9, 85, 0x020101);
    box(b, 479, 210, 23, 23, 0x5a6262); bolt(b, 483, 214, 15, 0x6a7272); text(b, "DANGER", 477, 235, 0x646c6c, { step: 4.6 }); for (let j = 0; j < 5; j++) for (const x of [504, 508]) rect(b, x, 210 + j * 2, 2, 1, 0x5a3002); poly(b, [[500, 258], [504, 257], [507, 259.5], [504, 262], [500, 261]], 0x4a5050);
    box(b, 478, 272, 9, 9, ORANGE); line(b, 480, 274, 484, 278, ORANGE); for (const y of [272, 280]) rect(b, 489, y, 7, 1, ORANGE); path(b, [[489, 278], [491, 275], [493, 278], [495, 275]], ORANGE); for (const y of [283, 287]) path(b, [[478, y + 2], [480, y], [482, y + 2], [484, y], [486, y + 2]], ORANGE); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) px(b, 489 + i * 2, 283 + j * 2, ORANGE); box(b, 503, 284, 6, 6, 0x1c1e1e);
    text(b, "MAIN", 478, 298, 0x6a7272); text(b, "FUSE", 478, 304, 0x6a7272);
    rect(b, 520, 206, 50, 105, (x, y) => times(y > 272 && x < 552 ? 0x101212 : 0x1f2323, .93 + .14 * grain(x, y))); rect(b, 520, 206, 50, 1, 0x7a8482); poly(b, [[552, 279], [569, 279], [569, 310], [546, 310], [546, 301], [551, 296]], 0x3e4646); box(b, 546, 297, 12, 13, 0x4c5454); rect(b, 547, 298, 10, 11, 0x181b1b); line(b, 550, 300, 554, 306, 0x4c5454);
    box(b, 521, 209, 6, 6, 0x78827f); text(b, "A", 523, 219, 0x3c4242); text(b, "B", 523, 232, 0x3c4242); button(b, 535, 227, 0x3c4242); box(b, 546, 219, 3, 3, ORANGE); for (const y of [221, 227, 232, 238, 244, 250, 255]) { rect(b, 557, y, 13, 2, 0x010101); rect(b, 557, y + 2, 13, 1, 0x363c3c); }
    text(b, "MAIN", 526, 248, 0x7a4004, { step: 6 }); box(b, 524, 255, 26, 37, 0x5a3002); rect(b, 526, 257, 22, 34, 0x030101); oval(b, 558, 270, 5, 5, 0x030303); oval(b, 558, 270, 3.6, 3.6, 0x2a2e2e); line(b, 556, 268, 560, 272, 0x070808); return b;
  }

  function head(b, i, on, first) {
    const x = headX(i), s = lean(i), side = i < 3 ? 1 : i > 3 ? -1 : 0, ink = metal(0x50585a, i + 20);
    if (side) poly(b, side > 0 ? [[x + 32, 213], [x + 36, 211], [x + 35, 296], [x + 32, 297]] : [[x - 5, 213], [x, 214], [x, 297], [x - 5, 291]], times(0x101212, side > 0 ? 1 : .3));
    rect(b, x, 214, 33, 83, metal(0x242829)); poly(b, [[x + 1, 212], [x + 33 + side * 2, 212], [x + 33, 215], [x, 215]], times(0x46504f, .7 + i * .09)); rect(b, x, 215, 33, 21, metal(0x33393a, i));
    poly(b, [[x, 236], [x + 33, 236], [x + 32 + s / 2, 241], [x - 5 + s / 2, 241]], times(0x343b3a, .7 + i * .1)); rect(b, x - 5 + Math.round(s / 2), 241, 37, 16, metal(0x343a3b)); rect(b, x - 5 + Math.round(s / 2), 257, 37, 20, metal(0x101212)); rect(b, x, 277, 33, 1, 0x010101); rect(b, x, 297, 33, 1, 0x010101);
    text(b, "A", x + 3, 217, ink); text(b, "B", x + 3, 230, ink); box(b, x + 27, 217, 3, 3, ORANGE); for (const [p, q] of [[27, 232], [29, 232], [27, 234], [29, 234]]) px(b, x + p, q, ink); text(b, "F", x + 2, 283, 0x4a2402); text(b, "x", x + 2, 291, 0x24282a); for (const p of [10, 14, 18]) rect(b, x + p, 290, 2, 7, 0x010101); box(b, x + 24, 291, 6, 6, 0x2a2e30);
    button(b, x + 16, 226, 0x343c3c, on);
    const m = x + 16 + Math.round(s * .55), h = x + 16 + s, k = .72 + i * .07; rect(b, m - 11, 242, 22, 34, 0x050606);
    if (on) { rect(b, m - 9, 242, 18, 2, 0x2a7a5a); rect(b, m - 9, 252, 18, 13, fade(0x142a22, 0x080a0a, 252, 264)); rect(b, m - 9, 265, 18, 8, 0x010000); rect(b, m - 11, 273, 21, 2, 0x16302a); rect(b, h - 13, 247, 26, 4, 0x010000); rect(b, h - 13, 244, 27, 3, rough(times(0x8a9494, k), .08)); }
    else { rect(b, m - 9, 246, 18, 19, (X, Y) => times(mix(0x31393a, 0x101213, (Y - 247) / 17), (X === m + 6 ? 1.25 : 1) * k * (.93 + .14 * grain(X, Y)))); rect(b, m - 9, 265, 18, 5, 0x010000); poly(b, [[m - 9, 270], [m + 9, 270], [h + 10, 274], [h + 13, 274], [h + 13, 282], [h - 14, 282], [h - 13, 274], [h - 9, 274]], (X, Y) => times(Y > 279 ? 0x78848a : mix(0x465052, 0x6a7678, grain(X, Y, i)), k)); rect(b, h - 14, 282, 28, 1, 0x010000); }
    if (on) { glow(b, x + 16, 227, 34, 34, 0x00e080, 1); oval(b, x + 16, 226, 7.2, 7.2, 0x1c8a58); oval(b, x + 16, 226, 6.2, 6.2, 0x68d8a4); oval(b, x + 16, 226, 5.2, 5.2, 0x00f088); }
  }
  function lever(b, up) {
    if (up) { rect(b, 529, 271, 18, 13, fade(0x501006, 0x120200, 271, 284)); rect(b, 526, 263, 24, 7, 0x040000); poly(b, [[525, 257], [549, 257], [550, 263], [525, 263]], (x, y) => mix(0xe02000, 0xf89040, grain(x, y))); return; }
    poly(b, [[526, 257], [543, 257], [548, 268], [549, 283], [531, 283], [530, 268]], (x, y) => times(mix(0xa81400, 0x700800, grain(x, y)), 1.1 - Math.abs(y - 266) / 24)); path(b, [[543, 260], [548, 270], [549, 281]], 0xa84408); rect(b, 529, 284, 19, 6, 0x040000);
    poly(b, [[529, 290], [547, 290], [548, 293], [552, 293], [554, 301], [528, 301], [527, 294]], (x, y) => y > 299 ? 0xf8a040 : mix(0xe01800, y > 294 ? 0xf88020 : 0xd84010, grain(x, y))); glow(b, 540, 296, 26, 18, 0xe83000, .5);
  }
  /* What is seen: switches, lever and the numbers of the readers. */
  function draw(b, { on, up, show, lamp = 0 }) {
    [0, 6, 1, 5, 2, 4, 3].forEach((i) => head(b, i, on[i]));
    lever(b, up); if (up) { glow(b, 535, 228, 30, 30, 0x00e080, 1); oval(b, 535, 227, 6.2, 6.2, 0x68d8a4); oval(b, 535, 227, 5.2, 5.2, 0x00f088); }
    [[62, show[0]], [139, show[1]]].forEach(([y, v]) => { [...String(v).padStart(3, " ")].slice(-3).forEach((ch, i) => digit(b, ch, 511 + i * 19 + (i === 2 ? 1 : 0), y + 31)); glow(b, 538, y + 44, 74, 46, 0x40c800, .22); });
    if (lamp) glow(b, 330, 150, 420, 260, 0xffd8a0, lamp * 1.6, .1);
  }
  const spots = () => [...Array.from({ length: 7 }, (_, i) => ({ id: `sw${i}`, at: [headX(i), 213, 33, 84] })), { id: "main", at: [520, 246, 38, 62] }];
  return { back, draw, spots, colX, headX };
})();
