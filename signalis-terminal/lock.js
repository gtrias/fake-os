/* The pin reader: a probe that listens into a lock, four rockers that move the teeth of the yellow key, and the picture of the echo. */
const LOCK = (() => {
  const { rect, box, poly, line, path, oval, glow, fade, rough, text, times, mix, grain, px, warp, make } = KIT;
  const skin = (c, k = .1, s = 1) => rough(c, k, s);
  /* The four rockers: top left, top right, low right, low left. Read on the still. */
  const ROCKERS = [[[366, 118], [389, 120], [379, 169], [353, 164]], [[398, 119], [421, 121], [411, 172], [385, 167]], [[430, 119], [453, 121], [446, 176], [420, 171]], [[467, 121], [489, 123], [482, 179], [455, 171]]];
  const GLASS = [[333, 195], [454, 208], [427, 346], [302, 314]], KEY = [[505, 199], [568, 205], [566, 252], [500, 245]];

  function chips(b) {
    poly(b, [[0, 110], [134, 110], [128, 230], [130, 300], [118, 345], [90, 360], [0, 360]], skin(0x0a1108, .12));
    for (let i = 0; i < 9; i++) path(b, [[8 + i * 3, 226 + i], [12 + i * 3, 262 + i * 2], [60 + i * 4, 250 + i * 2], [58 + i * 4, 215]], 0x1c2411);
    for (let i = 0; i < 6; i++) rect(b, 104 + (i % 2), 209 + i * 8, 13, 5, 0x232716);
    const relay = (x, y, s, tip) => { const w = 31 * s, h = 42 * s, q = (p, r) => [x + p * w + r * h * tip, y + r * h - p * w * .09];
      poly(b, [q(-.26, .04), q(0, .02), q(0, 1), q(-.26, 1)], 0x030402); poly(b, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)], (X, Y) => times(0x12140f, .8 + .4 * grain(X, Y) + (Y - y) / 300));
      const [cx, cy] = q(.5, .38); oval(b, cx, cy, 12 * s, 12 * s, 0x0f110c); oval(b, cx, cy, 10.6 * s, 10.6 * s, 0x141610); oval(b, cx, cy, 6 * s, 6 * s, 0x171913); const [a, d] = q(.12, .84); text(b, "x", Math.round(a), Math.round(d), 0x3c4034); const [e, f] = q(.72, .8); box(b, Math.round(e), Math.round(f), 5, 6, 0x0d0f0a); const [g, j] = q(1.03, .02); text(b, "R3+", Math.round(g), Math.round(j), 0x343a2a, { down: true }); };
    relay(15, 122, 1.08, 0); relay(62, 119, .98, 0); relay(103, 118, .88, 0); relay(17, 176, 1.12, 0); relay(64, 170, 1.02, 0); relay(103, 168, .86, 0); poly(b, [[0, 228], [118, 203], [118, 206], [0, 231]], 0x0c0e09);
    for (const [x, y, w, h] of [[31, 236, 21, 22], [68, 219, 20, 12], [71, 235, 20, 13]]) { rect(b, x - 5, y, 5, h, 0x040503); rect(b, x, y, w, h, skin(0x181a15)); for (let i = 0; i < w; i += 3) { px(b, x + i, y - 2, 0x444838); px(b, x + i, y + h + 1, 0x444838); } }
    relay(12, 291, 1.1, .16); relay(57, 276, 1, .16); relay(96, 262, .84, .12); relay(20, 338, 1.1, .16); relay(66, 322, 1, .16); relay(99, 304, .86, .14);
  }
  function probe(b) {
    const round = (x0, x1, y0, y1, bend, c) => poly(b, [...Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [x0 + bend * Math.sin(u * Math.PI), y0 + (y1 - y0) * u]; }), ...Array.from({ length: 13 }, (_, i) => { const u = 1 - i / 12; return [x1 + bend * Math.sin(u * Math.PI), y0 + (y1 - y0) * u]; })], c);
    const barrel = (c, y0 = 0, y1 = 118) => (x, y) => { const v = (y - y0) / (y1 - y0); return times(c, (.3 + Math.max(0, Math.sin((v * 1.25 + .06) * Math.PI)) * .95) * (.93 + .14 * grain(x, y))); };
    poly(b, [[0, 0], [98, 0], [118, 6], [135, 19], [164, 23], [180, 30], [192, 40], [201, 50], [206, 70], [203, 90], [168, 98], [134, 108], [120, 113], [100, 118], [40, 118], [26, 112], [0, 112]], barrel(0x20221b));
    poly(b, [[118, 100], [200, 88], [168, 98], [134, 108], [120, 113], [100, 118], [40, 118], [26, 112], [0, 112], [0, 94]], 0x030303);
    round(36, 50, 0, 100, 24, 0x0b0c09); for (const [x0, x1, bend, c] of [[-14, -9, 34, 0xb8bca4], [6, 13, 23, 0x5e2404], [49, 51, 28, 0x8e9080]]) round(x0, x1, -8, 104, bend, (x, y) => times(c, Math.max(.12, 1 - Math.pow((y - 38) / 72, 2)))); round(104, 105, 4, 104, 33, 0x2e3026);
    /* What the maker wrote on it */
    const cream = 0xb0b094, rust = 0x6e2c06; line(b, 78, 26, 124, 32, rust, 2); text(b, "MUSSOL", 82, 32, cream, { font: KIT.dots, tall: 9, step: 6.8 }); text(b, "MUSSOL", 83, 32, cream, { font: KIT.dots, tall: 9, step: 6.8 }); text(b, "LISTENS", 94, 44, 0x8e907a, { step: 4.6 }); text(b, "THROUGH", 94, 51, 0x8e907a, { step: 4.6 }); text(b, "STEEL", 98, 58, 0x8e907a, { step: 4.6 });
    for (const o of [0, 1]) text(b, "3 MHz", 92 + o, 66, cream, { font: KIT.dots, tall: 10, step: 6.6 }); line(b, 85, 79, 131, 81, 0x4a1c04, 2); for (const o of [0, 1]) { text(b, "EAR", 152 + o, 50, cream, { font: KIT.dots, tall: 8 }); text(b, "ON", 154 + o, 60, cream, { font: KIT.dots, tall: 8 }); }
    for (let y = 24; y < 43; y++) for (let x = 131; x < 161; x++) { const u = (x - 145.5) / 14.5, v = (y - 33 - u * 4) / 8, r = Math.hypot(u, v); if (r < 1 && r > .86) px(b, x, y, 0x080a07); } for (const [x, y] of [[143, 28], [152, 34], [146, 36]]) rect(b, x, y, 3, 2, 0x0a0c09);
    path(b, [[157, 27], [162, 28], [166, 28], [170, 33]], 0x7a3408); poly(b, [[165, 34], [173, 35], [177, 43], [170, 43]], 0xb8b8a4); path(b, [[171, 46], [172, 56], [173, 74], [189, 74]], 0x9c9c84); line(b, 171, 46, 176, 46, 0x9c9c84); poly(b, [[170, 88], [185, 88], [187, 84], [190, 89], [183, 94], [184, 92], [170, 92]], 0x5a6660);
  }
  function key(b) {
    /* The yellow key comes out of the lock: blade, handle with a wheel, and its light on the shelf */
    poly(b, [[342, 31], [585, 14], [591, 18], [591, 122], [545, 122], [543, 84], [482, 84], [482, 100], [377, 100], [342, 68]], (x, y) => { const edge = 31 - (x - 342) * .07; return y < edge + 4 ? mix(0xc8a010, 0xe8dc18, (x - 342) / 180) : times(mix(0x4a3c04, 0x5c4c06, Math.sin(x / 40) * .5 + .5), (x > 500 ? 1 - (x - 500) / 150 : 1) * (.85 + .3 * grain(x, y)) * (y > 70 ? .8 : 1)); });
    poly(b, [[545, 85], [591, 80], [591, 122], [543, 122]], 0x060603); poly(b, [[551, 42], [580, 40], [597, 38], [596, 72], [593, 112], [589, 124], [545, 124], [545, 80], [548, 62]], (x, y) => times(y < 62 ? 0xd8cc18 : y < 90 ? mix(0xc89810, 0x2c2204, (y - 62) / 28) : 0x080702, .9 + .2 * grain(x, y))); [[565, 48, 15, 6], [562, 63, 15, 5], [562, 80, 16, 9]].forEach(([x, y, w, h]) => { rect(b, x, y, w, h, 0x171302); rect(b, x, y, w, 1, 0x050400); }); rect(b, 558, 103, 16, 4, 0xc89a18); rect(b, 558, 114, 15, 6, 0xd0a018);
  }
  function rocker(b, i, press = 0) {
    const [a, c, d, e] = ROCKERS[i], day = i === 3 ? 1.12 : 1 - .06 * i;
    poly(b, [[a[0] - 2, a[1] + 3], a, [c[0] + 5, c[1] + 2], [d[0] + 6, d[1] + 2], [d[0] - 2, d[1] + 8], [e[0] + 8, e[1] + 9], [e[0] - 1, e[1] + 4]], 0x070806);
    poly(b, [[c[0] - 1, c[1]], [c[0] + 5, c[1] + 4], [d[0] + 5, d[1] - 6], [d[0], d[1]]], times(0x34362a, day));
    poly(b, [[a[0] + 4, a[1] - 2], [c[0] - 5, c[1] - 1], [c[0], c[1] + 5], d, [d[0] - 3, d[1] + 3], [d[0] - 8, d[1] + 4], [e[0] + 9, e[1] + 5], [e[0] + 3, e[1] + 4], e, [a[0], a[1] + 5]], (x, y) => { const v = (y - a[1]) / 50, dark = v < .16 && press <= 0, low = v > .86; return times(dark ? 0x26281f : low ? 0xa6a884 : i === 3 && x + (y - 120) * .75 > 487 ? 0x8f9270 : 0x6a6f58, day * (press && (press > 0) === (v < .5) ? .72 : 1) * (.93 + .14 * grain(Math.floor(x / 2), Math.floor(y / 2), i))); });
    path(b, [[a[0] + 3, a[1] - 1], [a[0] + 9, a[1] - 3], [c[0] - 7, c[1] - 3], [c[0] - 1, c[1] + 1]], 0x7c806a);
    const ux = (a[0] + c[0]) / 2 - 2, uy = a[1] + 9, lx = (d[0] + e[0]) / 2 + 2, ly = e[1] - 9; poly(b, [[ux, uy], [ux + 4, uy + 6], [ux - 4, uy + 6]], 0x080906); poly(b, [[lx - 4, ly], [lx + 4, ly + 1], [lx, ly + 5]], 0x080906);
  }

  function back() {
    const b = make(); rect(b, 0, 0, 640, 360, skin(0x0a0a07, .1));
    chips(b); poly(b, [[118, 206], [126, 118], [150, 100], [156, 360], [60, 360], [130, 322]], 0x020202); path(b, [[146, 148], [138, 176], [134, 205], [131, 235], [126, 258]], 0x0c1c20, 4); path(b, [[129, 285], [141, 277], [154, 273]], 0x2a1303, 3); path(b, [[136, 124], [141, 108]], 0x300000, 5);
    /* Edge of the cabinet, door, and the pillar the lock is in */
    poly(b, [[138, 0], [156, 0], [166, 200], [173, 333], [200, 346], [262, 360], [84, 360], [143, 328], [144, 312], [155, 308]], (x, y) => times(y > 333 ? 0x282a20 : 0x1b1d16, (.8 + y / 900) * (.92 + .16 * grain(x, y)))); oval(b, 152, 320, 4.5, 6, 0x020202);
    poly(b, [[157, 0], [268, 0], [270, 360], [262, 360], [173, 333], [164, 200]], skin(0x0b0b08, .1)); poly(b, [[268, 0], [520, 0], [560, 30], [598, 40], [598, 360], [260, 360], [270, 250]], (x, y) => times(mix(0x24261d, 0x0f100b, (x - 290) / 150 + y / 420), .93 + .14 * grain(x, y))); poly(b, [[268, 0], [302, 0], [294, 200], [272, 244]], (x, y) => times(0x2c3027, 1.05 - y / 700)); rect(b, 278, 0, 1, 268, (x, y) => y > 238 ? 0x5a2404 : 0x3a1404);
    poly(b, [[394, 0], [640, 0], [640, 130], [600, 122], [394, 122]], skin(0x030302, .5)); poly(b, [[596, 80], [612, 80], [616, 84], [611, 130], [606, 128], [598, 126]], 0x12130e); poly(b, [[597, 122], [622, 150], [606, 360], [640, 360], [640, 120]], 0x040403);
    /* Mouth of the lock, with the arrow of the turn */
    oval(b, 335, 84, 29, 65, 0x0a0a08); poly(b, [[336, 20], [394, 24], [394, 128], [330, 148]], skin(0x13140f, .2)); for (let y = 20; y < 150; y++) for (let x = 304; x < 340; x++) { const r = Math.hypot((x - 338) / 33, (y - 84) / 66); if (r < 1 && r > .87) px(b, x, y, y < 88 ? mix(0x34362c, 0xd8d8c8, 1 - Math.abs(y - 58) / 34) : mix(0x34362c, 0x020202, (y - 88) / 14)); }
    path(b, [[363, 28], [356, 12], [346, 3], [334, 0], [322, 4], [309, 18], [300, 38], [296, 60], [294, 90], [295, 106], [299, 128]], 0x9a9c80); poly(b, [[296, 129], [302, 124], [301, 137]], 0xc8caa8); for (const o of [0, 1]) text(b, "A", 286 + o, 115, 0xb0b290, { font: KIT.dots, tall: 22 });
    /* Probe, its plug and its cable */
    oval(b, 188, 66, 58, 50, (x, y) => { const in_ = Math.hypot((x - 176) / 42, (y - 66) / 47) < 1; return in_ ? 0x080906 : times(mix(0x6a6e5a, 0x12181c, (y - 24) / 78), (.8 + .4 * grain(x, y)) * Math.max(.35, 1.1 - Math.abs(x - 224) / 62)); }); for (let y = 24; y < 62; y++) px(b, Math.round(203 + 16 * Math.sin((y - 22) / 42)), y, 0xd8d8c8), px(b, Math.round(204 + 16 * Math.sin((y - 22) / 42)), y, 0xa8a894); probe(b);
    poly(b, [[184, 48], [218, 48], [220, 78], [217, 96], [208, 99], [202, 99], [190, 88], [186, 74]], (x) => x > 203 ? 0x151711 : 0x060706); path(b, [[206, 98], [208, 150], [209, 200], [207, 250], [204, 300], [202, 335], [206, 360]], 0x15160f, 8); path(b, [[209, 98], [210, 150], [210, 200], [208, 250], [206, 300], [203, 335], [207, 360]], 0x5a5c4a, 2);
    poly(b, [[247, 313], [268, 318], [262, 360], [230, 352]], 0x1b1c16); for (const y of [330, 337, 343, 349]) line(b, 236, y, 254, y + 5, 0x080806);
    /* The machine */
    poly(b, [[338, 118], [600, 122], [594, 268], [582, 318], [526, 348], [488, 350], [500, 180], [318, 168]], skin(0x18190f, .1)); poly(b, [[318, 168], [492, 184], [500, 196], [456, 360], [262, 360], [276, 312]], (x, y) => times(0x1c1e15, .9 + (x - 300) / 900 + .12 * grain(x, y))); poly(b, [[490, 180], [500, 192], [478, 360], [452, 360]], 0x15160f); line(b, 318, 169, 490, 184, 0x2a2c20);
    path(b, [[372, 116], [364, 120], [354, 168], [490, 181], [500, 126], [488, 124]], 0xa8aa88); rect(b, 493, 126, 7, 1, 0xd0d0bc); line(b, 500, 127, 491, 181, 0xd8d8c4); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { rect(b, 338 + i * 4 - j, 147 + j * 5, 3, 3, 0xb8ba98); } for (const o of [0, 1]) text(b, "PINS", 330 + o, 158, 0x7a2c08, { font: KIT.dots, tall: 9, step: 5.6 });
    for (let i = 0; i < 5; i++) { line(b, 552 - i, 134 + i * 10, 596 - i, 137 + i * 10, 0x030302, 3); line(b, 552 - i, 137 + i * 10, 596 - i, 140 + i * 10, 0x25271c); }
    for (const o of [0, 1]) text(b, "LISTEN", 505 + o, 181, 0x9c9e80, { font: KIT.dots, tall: 11, step: 8.6 }); line(b, 496, 192, 588, 202, 0x2a2c20); poly(b, [[492, 254], [586, 266], [582, 312], [526, 346], [488, 350]], skin(0x0a0c09, .2)); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) rect(b, 492 + i * 10 - j, 265 + j * 9 + i * 2, 5, 2, 0x030303);
    /* Frame of the glass */
    poly(b, [[322, 181], [466, 194], [455, 208], [333, 195]], skin(0x10171a)); poly(b, [[322, 181], [333, 195], [302, 314], [284, 318]], skin(0x1a2019)); poly(b, [[466, 194], [476, 190], [440, 360], [434, 356], [427, 346], [455, 208]], skin(0x1a1f18)); poly(b, [[284, 318], [302, 313], [427, 346], [436, 358], [400, 356]], skin(0x30342a));
    for (const o of [0, 1]) for (const [i, ch] of [..."TASTAPANY 4"].entries()) text(b, ch, 279 + o + Math.round(i * 5.6), 325 + Math.round(i * 1.5), 0x74765e, { font: KIT.dots, tall: 9 }); for (let i = 0; i < 12; i++) line(b, 276 + i * 5, 341 + i, 272 + i * 5, 360, 0x060605, 2);
    return b;
  }

  /* The echo, flat: 120 × 128. Pins stand on their springs; the joint is where the two halves of a pin meet. */
  const LINE = 56, STEP = 4, pinX = (i) => 27 + i * 22;
  const jointY = (off) => LINE + off * STEP;
  function echo({ seen, goal, light }) {
    const f = make(120, 128), k = .3 + .7 * light, tone = (c) => times(c, k);
    rect(f, 0, 0, 120, 128, (x, y) => tone(times(mix(0xcac2d0, 0x2c2a40, Math.pow(Math.hypot((x - 58) / 70, (y - 26) / 46), 1.6)), .9 + .2 * grain(x, y))));
    rect(f, 0, LINE, 120, 36, (x, y) => tone(times(x < 15 ? 0x1c1a20 : x > 100 ? 0x100e24 : mix(0x8a90bc, 0x3a3c60, Math.abs(x - 56) / 60), .7 + .5 * grain(x, y)))); rect(f, 0, LINE + 36, 120, 36, (x, y) => tone(times(mix(0x7a7c9c, 0x26263a, (y - LINE - 44) / 34 + Math.abs(x - 62) / 90), .75 + .5 * grain(x, y)))); rect(f, 0, LINE + 35, 120, 2, tone(0x1a1a30));
    seen.forEach((s, i) => {
      const x = pinX(i), joint = jointY(goal[i] - s), top = joint - 40, low = joint + 44, steel = (X, Y) => tone(times(X < x - 1 ? 0xb8b8d4 : X > x + 4 ? 0x8888a8 : mix(0xe8e4e4, 0xa8a4b8, (Y - 60) / 60), .94 + .12 * grain(X, Y)));
      rect(f, x - 5, Math.max(0, top - 2), 4, 128, tone(0x14145c)); rect(f, x - 7, LINE - 6, 2, 80, tone(0x3a3c80)); poly(f, [[x - 3, top + 7], [x + 2, top - 1], [x + 7, top + 7], [x + 7, joint - 1], [x - 3, joint - 1]], steel); rect(f, x - 2, joint + 2, 8, low - joint, (X, Y) => times(steel(X, Y), .72)); rect(f, x - 1, low + 2, 6, 40, tone(0x24245c));
      rect(f, x - 4, joint - 1, 12, 3, tone(0x08082c));
    });
    /* The line all four joints must reach: light marks at both edges and between the pins */
    rect(f, 0, LINE, 120, 1, (x, y) => seen.some((_, i) => Math.abs(x - pinX(i) - 2) < 6) ? null : tone(0xe8f0ff)); for (const x of [0, 113]) poly(f, x ? [[120, LINE - 4], [113, LINE + .5], [120, LINE + 5]] : [[0, LINE - 4], [7, LINE + .5], [0, LINE + 5]], times(0xf0a030, .5 + .5 * light));
    return f;
  }

  function draw(b, { set, seen, goal, light = 0, carry = true, open = false, press = null, look = false }) {
    if (carry) {
      key(b);
      /* The probe lights the teeth: their height is where the rockers have put them */
      const teeth = [[380, 53], [412, 52], [446, 50], [484, 48]], foot = (x) => 99 + (x - 380) * .05; poly(b, [[364, 70], [380, 69], [380, 52], [500, 48], [501, 103], [440, 104], [404, 100], [380, 100]], (x, y) => y < 68 - (x - 380) * .02 && !teeth.some(([t]) => x >= t && x < t + 16) ? null : times(open ? 0x0c5c40 : 0x0c4a52, .92 + .16 * grain(x, y)));
      poly(b, [[446, 50], [462, 50], [501, 78], [501, 104], [396, 100]], (x, y) => { const r = Math.hypot(x - 454, (y - 50) * 1.3) / 70, c = open ? mix(0x40ffb0, 0x00a050, r) : mix(0x18e8f8, 0x0848f0, r * 1.5); return c; }, .4 + .6 * Math.max(light, .75)); teeth.forEach(([x, y], i) => rect(b, x, y, 16, 14 + Math.round(set[i] * 3.5), (X, Y) => X === x || Y === y + 13 + Math.round(set[i] * 3.5) ? 0x062028 : times(KIT.get(b, X, Y) , i === 2 ? .85 : .55)));
      for (let i = 0; i < 4; i++) { const x = 380 + i * 35; poly(b, [[x, foot(x) + 1], [x + 8, foot(x) - 6], [x + 17, foot(x) + 1]], 0x040403); }
      rect(b, 390, 119, 150, 3, (x, y) => x % 45 < 26 ? 0x2020a0 : null); glow(b, 454, 80, 110, 60, 0x1060f0, .35, .05);
    } else { rect(b, 343, 78, 4, 32, 0x24261e); }
    [0, 1, 2, 3].forEach((i) => rocker(b, i, press?.[0] === i ? press[1] : 0));
    warp(b, echo({ seen, goal, light: carry ? light : 0 }), GLASS); if (!carry) poly(b, GLASS, 0x07080a, .8);
    const [p, q, r, s] = KEY.map(([x, y]) => [x, y + (look ? 2 : 0)]); poly(b, [[p[0] - 2, p[1] + 6], [q[0] + 2, q[1] + 6], [r[0] + 2, r[1] + 4], [r[0] - 4, r[1] + 8], [s[0] + 6, s[1] + 6], [s[0] - 2, s[1]]], 0x050503);
    poly(b, [[p[0] + 5, p[1] - 1], [q[0] - 7, q[1]], [q[0] + 1, q[1] + 7], [r[0] + 1, r[1] - 7], [r[0] - 6, r[1] + 1], [s[0] + 6, s[1]], [s[0], s[1] - 6], [p[0], p[1] + 5]], (x, y) => times(0x8c8f6c, (look ? .8 : 1) * (.9 + .1 * grain(Math.floor(x / 2), Math.floor(y / 2)) + (x - 500) / 700))); for (const o of [0, 1]) text(b, "E", 529 + o, 217 + (look ? 2 : 0), 0x10110a, { font: KIT.dots, tall: 17, step: 6 });
    if (light) glow(b, 385, 262, 150, 130, 0x9aa8ff, .3 * light, .02);
  }
  const mid = (i, half) => { const [a, c, d, e] = ROCKERS[i], y0 = a[1] - 4, y1 = d[1] + 6, m = (y0 + y1) / 2; return half ? [e[0] - 1, m, d[0] - e[0] + 5, y1 - m] : [Math.min(a[0], (a[0] + e[0]) / 2), y0, c[0] - a[0] + 9, m - y0]; };
  const spots = () => [...[0, 1, 2, 3].flatMap((i) => [{ id: `up${i}`, at: mid(i, 0) }, { id: `down${i}`, at: mid(i, 1) }]), { id: "look", at: [500, 198, 69, 54] }];
  return { back, draw, spots };
})();
