/* The desk that prints cards, the store with its carriage, and the start of the station's computer. */
const CARDS = (() => {
  const { rect, box, poly, line, path, oval, glow, rough, text, centre, wide, times, mix, grain, px, warp, make, dots: DOTS } = KIT;
  const skin = (c, k = .12, s = 1) => rough(c, k, s);
  const TUBE = [[93, 41], [270, 46], [273, 161], [104, 170]], FW = 178, FH = 126, AMBER = 0xf87820, SAND = 0xc89040;
  const FLAT = KIT.onto(FW, FH, TUBE), dot = (c, r) => [63 + c * 14, 41 + r * 15.5];
  const place = (x, y, w, h) => { const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => KIT.at(FLAT, a, b)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };

  function back() {
    const b = make(); rect(b, 0, 0, 640, 360, (x, y) => times(mix(0x030606, 0x0a1513, (x + y - 200) / 420), .85 + .3 * grain(x, y)));
    /* The cupboard on the wall */
    poly(b, [[316, 24], [356, 0], [356, 160], [316, 160]], 0x020303); poly(b, [[356, 116], [606, 116], [600, 160], [356, 160]], (x, y) => x > 512 ? skin(0x120a04)(x, y) : 0x010202); poly(b, [[358, 0], [640, 0], [622, 116], [356, 116]], (x, y) => times(mix(0x101a17, x > 495 && x < 545 ? 0x17160f : 0x0b1412, (x - 480) / 20), .9 + .2 * grain(x, y)));
    [[424, 5], [476, 5], [528, 6], [579, 7]].forEach(([x, y], i) => { box(b, x - 2, y - 1, 38, 36, 0x18211d); box(b, x + 2, y + 3, 30, 28, 0x1c2521); rect(b, x + 3, y + 4, 28, 6, 0x2e3a35); rect(b, x + 3, y + 25, 28, 4, i ? 0x160a03 : 0x020303); rect(b, x + 27, y + 9, 4, 18, i ? 0x1c0e04 : 0x020303); rect(b, x + 11, y + 13, 11, 9, 0x2a3632); for (const q of [0, 15]) rect(b, x + q - 3, y + 47, 9, 4, i > 1 ? 0x2a1406 : 0x020303); });
    for (const [y, c] of [[2, 0x3a0c1c], [28, 0x1c2a26], [50, 0x123024]]) { rect(b, 376, y, 10, y < 10 ? 13 : 6, c); rect(b, 376, y + (y < 10 ? 13 : 6), 10, 3, 0x020303); } rect(b, 405, 4, 14, 14, 0x1e2a26); for (const p of [0, 10]) for (const q of [24, 34]) rect(b, 402 + p, q, 6, 6, 0x1a2522); for (const y of [70, 94]) { rect(b, 365, y, 256, 4, (x) => x > 495 ? 0x180a03 : 0x010303); rect(b, 365, y - 4, 256, 4, 0x1a2623); } rect(b, 358, 114, 266, 2, 0x22302c);
    /* The table */
    poly(b, [[340, 288], [420, 292], [560, 318], [640, 300], [640, 360], [400, 360]], (x, y) => times(mix(0x443a38, 0x182422, (x - 380) / 200 + (y - 300) / 200), .92 + .16 * grain(x, y))); poly(b, [[384, 300], [412, 338], [406, 360], [340, 360], [330, 290]], 0x0c1412); poly(b, [[470, 306], [500, 306], [560, 330], [562, 342], [500, 330], [472, 318]], 0x24181a);
    /* The monitor and what it stands on */
    poly(b, [[49, 2], [300, 20], [303, 196], [299, 205], [72, 220], [66, 212]], (x, y) => times(mix(0x0b0603, 0x150c06, y / 220), .9 + .2 * grain(x, y))); poly(b, [[84, 26], [276, 38], [282, 170], [98, 180]], (x, y) => times(0x0e0704, .9 + .2 * grain(x, y))); poly(b, [[68, 210], [303, 190], [303, 204], [72, 220]], 0x070302);
    text(b, "HOARFROST", 92, 188, 0x5a2208, { step: 7 }); rect(b, 240, 178, 4, 5, 0x0c3424); rect(b, 255, 177, 4, 5, 0x4a2c08); oval(b, 274, 179, 6, 6, 0x080403); oval(b, 274, 179, 4.4, 4.4, 0x1c120a);
    poly(b, [[20, 230], [320, 206], [336, 212], [336, 272], [28, 308]], (x, y) => times(y < 238 - (x - 20) * 24 / 310 ? 0x1a130b : 0x0c0a08, .92 + .16 * grain(x, y))); poly(b, [[325, 218], [337, 211], [337, 272], [325, 270]], 0x060406); poly(b, [[46, 240], [76, 238], [76, 266], [47, 269]], 0x061006); poly(b, [[86, 238], [112, 236], [112, 262], [86, 264]], 0x13040a); box(b, 122, 232, 28, 30, 0x0a0907);
    poly(b, [[206, 236], [324, 226], [324, 262], [206, 270]], 0x0e0d12); line(b, 206, 236, 324, 226, 0x060506); text(b, "TIP-TAP", 222, 238, 0x3a363c); text(b, "ALPINE 8", 222, 246, 0x26232a); for (const x of [176, 186, 196]) rect(b, x, 254, 3, 5, 0x050504);
    /* Keyboard */
    poly(b, [[0, 306], [60, 298], [34, 330], [0, 360]], 0x2c2820); poly(b, [[58, 290], [300, 270], [344, 268], [381, 322], [379, 342], [170, 360], [4, 360]], 0x080705); poly(b, [[308, 288], [346, 284], [376, 316], [326, 328]], 0x100e0b); poly(b, [[60, 350], [380, 324], [380, 342], [100, 368]], 0x030303);
    for (let row = 0; row < 5; row++) for (let i = 0; i < 15; i++) { const k = 1 + row * .075, x = 58 - row * 11.5 + i * 16.6 * k, y = 296 + row * 12.4 - i * (1.6 + row * .1), w = 13 * k; if (x + w > 300 + row * 4) continue; if (row === 4 && i > 1) { if (i > 11) continue; poly(b, [[x, y - 5], [x + 17.8 * k, y - 6.7], [x + 17.8 * k, y], [x, y + 2]], (X, Y) => times(0x2c271f, .85 + .3 * grain(X, Y))); continue; } const c = i === 0 && row === 0 ? 0x4a1414 : row === 3 && i === 13 ? 0x141a28 : 0x2c271f; poly(b, [[x - 1, y + 6], [x + w + 2, y + 4], [x + w + 1, y + 11], [x - 2, y + 12]], 0x030202); poly(b, [[x + 2, y], [x + w + 2, y - 1.4], [x + w + 1, y + 5], [x, y + 6.8]], (X, Y) => times(Y > y + 4 ? times(c, .7) : c, .85 + .3 * grain(X, Y))); }
    for (const [x, y] of [[314, 275], [334, 272]]) poly(b, [[x, y], [x + 14, y - 1], [x + 14, y + 4], [x, y + 5]], 0x2c271f); for (const p of [[[322, 294], [346, 291], [340, 298]], [[352, 290], [370, 312], [348, 303]], [[318, 298], [336, 304], [324, 320]], [[330, 320], [344, 308], [366, 316]]]) poly(b, p, 0x171411);
    /* The printer of cards */
    poly(b, [[337, 214], [392, 184], [570, 196], [624, 240], [470, 234]], (x, y) => times(mix(0x1a241f, 0x0c1411, (y - 184) / 40), .9 + .2 * grain(x, y))); poly(b, [[337, 214], [624, 240], [616, 320], [590, 330], [337, 274]], (x, y) => times(mix(0x170c09, 0x0a0605, (x - 330) / 280), .9 + .2 * grain(x, y))); for (let i = 0; i < 10; i++) line(b, 349 + i * 10, 213 + i, 362 + i * 9, 200 + i * .4, 0x050706, 3); for (let i = 0; i < 12; i++) line(b, 344 + i * 9, 220 + i, 349 + i * 9, 220.6 + i, 0x3c2c24);
    line(b, 350, 228, 350, 268, 0x0d0705); line(b, 474, 244, 474, 278, 0x050303, 2); text(b, "FOR STORES ONLY", 356, 235, 0x3a2c28, { step: 3.9 }); for (const [i, ch] of [..."CARD PRESS C-2"].entries()) text(b, ch, 344 + Math.round(i * 8.4), 269 + Math.round(i * 1.4), 0x0b2c30, { font: DOTS, tall: 6 });
    rect(b, 419, 256, 5, 9, 0x2a2c34); rect(b, 435, 258, 5, 9, 0x2c1c1c); rect(b, 451, 260, 5, 9, 0x2c1c1c); text(b, "B", 420, 261, 0x8a9098); text(b, "K", 436, 263, 0x90807c); text(b, "V", 452, 265, 0x90807c); text(b, "SLOT", 484, 254, 0x4a3a36); box(b, 576, 268, 26, 24, 0x2c1e1a); poly(b, [[484, 262], [580, 280], [580, 290], [484, 272]], 0x040303);
    KIT.dim(b, .92); glow(b, 180, 110, 230, 170, 0x20a020, .16, .04); return b;
  }

  /* The glass, flat: 178 × 126, and what is written on it. Each letter is set upright at its place on the leaning glass,
     so that it stays whole. */
  function face({ phase, dots, pick, wrong }) {
    const f = make(FW, FH), words = [], write = (w, x, y, c, o) => words.push([w, x, y, c, o]), middle = (w, x, y, c, o) => write(w, Math.round(x - wide(w, o) / 2), y, c, o); rect(f, 0, 0, FW, FH, (x, y) => times(mix(0x0c3a06, 0x042402, Math.hypot((x - 89) / 120, (y - 63) / 80)), .9 + .1 * grain(x, y) - (y % 2) * .06));
    rect(f, 0, 0, FW, 4, 0x020602); write("HOARFROST  CARD DESK OF THE STORES", 14, 7, SAND, { tall: 8 }); rect(f, 0, 18, FW, 1, SAND); rect(f, 0, 21, FW, 1, 0x7a5c24); rect(f, 0, 104, FW, 18, (x, y) => (x + y) % 2 ? 0x8a6424 : 0x3a3210); rect(f, 0, 122, FW, 4, 0x020602);
    if (phase === "empty" || wrong) { const [a, c] = wrong ? ["NO SUCH NUMBER", "CARD NOT PRINTED"] : ["PUT A CARD", "IN THE SLOT"]; rect(f, 40, 42, 100, 34, times(AMBER, .9)); box(f, 38, 40, 104, 38, 0xf8a050); box(f, 37, 39, 106, 40, 0x3c2c08); middle(a, 90, 49, 0x182008, { tall: 7 }); middle(c, 90, 61, 0x182008, { tall: 7 }); return [f, words]; }
    poly(f, [[50, 29], [131, 29], [131, 82], [123, 90], [50, 90]], 0x08300a); path(f, [[50, 29], [131, 29], [131, 82], [123, 90], [50, 90], [50, 29]], 0xa08838);
    [4, 2, 1].forEach((n, r) => write(n, 53, 39 + Math.round(r * 15.5), 0x8a7a30));
    dots.forEach((col, c) => { rect(f, dot(c, 0)[0], 41, 1, 31, 0x6a6c20); col.forEach((on, r) => { const [x, y] = dot(c, r); if (on) oval(f, x + 1, y, 4.6, 4, 0x9a3010); oval(f, x, y, 4, 4, on ? 0xf8a040 : 0x5c6428); if (on) oval(f, x - .5, y - .5, 2.8, 2.8, 0xffd890); }); middle(RULES.figure(col), dot(c, 0)[0] + 1, 80, SAND, { tall: 7 }); });
    const [a, c] = pick === "print" ? [" SET DOTS ", "[ PRINT CARD ]"] : ["[ SET DOTS ]", " PRINT CARD "]; middle(a, 50, 94, SAND, { tall: 7 }); middle(c, 122, 94, SAND, { tall: 7 });
    return [f, words];
  }
  function draw(b, state) {
    const [glass, words] = face(state); warp(b, glass, TUBE);
    for (const [w, x, y, c, o] of words) { let at = x; for (const ch of String(w)) { const [X, Y] = KIT.at(FLAT, at, y); text(b, ch, Math.round(X), Math.round(Y), c, o); at += wide(ch) + 1; } }
    glow(b, 182, 105, 120, 90, 0x40a030, .25, .05);
    const { phase, slide = phase === "empty" ? 0 : 1, code } = state, done = phase === "done";
    /* Card in the slot: slides in, comes back printed */
    const o = (1 - slide) * 16 + (done ? 14 : 0), card = [[488, 262 + o * .4], [516, 260 + o * .5], [580, 279 + o], [574, 290 + o], [506, 278 + o * .7]]; poly(b, card, (x, y) => times(mix(0x6a7c70, 0xa8b8a8, (x - 480) / 90), .85 + .3 * grain(x, y))); poly(b, [[500, 268 + o * .6], [512, 266 + o * .6], [562, 281 + o], [558, 286 + o]], 0x2c3a34); line(b, 516, 265 + o * .5, 548, 272 + o * .8, 0xe8f0f0, 2);
    rect(b, 419, 252, 5, 4, 0x40b0f0); glow(b, 421, 254, 26, 26, 0x60b0ff, .8); for (const [x, y] of [[435, 254], [451, 256]]) { rect(b, x, y, 5, 4, done ? 0x20e060 : 0xf01020); glow(b, x + 2, y + 2, 14, 14, done ? 0x20ff60 : 0xff2020, .6); }
    if (done && code) { const c = [[380, 292], [470, 300], [462, 350], [366, 340]]; const f = make(80, 46); rect(f, 0, 0, 80, 46, rough(0xb8c4b4, .06)); rect(f, 0, 0, 80, 9, 0x3a5a48); text(f, "WHITE LEA STORES", 3, 2, 0xd8e4d4, { step: 4.7 }); [...code].forEach((n, i) => [4, 2, 1].forEach((v, r) => rect(f, 6 + i * 6, 14 + r * 7, 3, 4, n & v ? 0x202824 : 0x94a090))); text(f, "SHELF", 42, 14, 0x3a4a40); text(f, "BOX", 42, 30, 0x3a4a40); const [s, g] = state.goal; text(f, s + 1, 66, 13, 0x101814, { font: DOTS }); text(f, g + 1, 62, 29, 0x101814, { font: DOTS }); warp(b, f, c); }
  }
  const spots = () => [{ id: "slot", at: [478, 246, 128, 58] }, ...Array.from({ length: 15 }, (_, n) => { const c = Math.floor(n / 3), r = n % 3, [x, y] = dot(c, r); return { id: `dot${c}${r}`, at: place(x - 6.5, y - 7.2, 13.5, 15) }; }), { id: "print", at: place(84, 91, 76, 13) }];
  return { back, draw, spots };
})();

const STORE = (() => {
  const { rect, box, poly, line, path, oval, glow, rough, text, centre, times, mix, grain, px, make } = KIT, G = 0x50e040, SOFT = 0x1c7a18;
  const skin = (c, k = .12, s = 1) => rough(c, k, s);
  /* Shelves lean a little towards the back: each has its own floor and height. */
  const FLOOR = [57, 108, 158, 205, 250, 291], HIGH = [50, 47, 44, 39, 36, 34], L = 311, right = (y) => 577 - (y - 57) * .115;
  const boxAt = (row, col) => { const w = (right(FLOOR[row]) - L) / RULES.BOXES; return [L + col * w, FLOOR[row] - HIGH[row], w, HIGH[row]]; };

  function back(store) {
    const b = make(); rect(b, 0, 0, 640, 360, skin(0x040203, .4)); poly(b, [[600, 0], [640, 0], [640, 330], [560, 320]], (x) => (x - 600) % 9 < 5 ? 0x0c0907 : 0x070504); poly(b, [[250, 330], [640, 300], [640, 360], [250, 360]], skin(0x180606, .3));
    /* The store */
    poly(b, [[300, 0], [598, 0], [562, 320], [300, 320]], skin(0x0f1012)); rect(b, 298, 0, 12, 320, (x) => mix(0x4a4038, 0x1a1512, (x - 298) / 12)); poly(b, [[598, 0], [612, 0], [578, 318], [560, 318]], (x, y) => times(0x2e2018, .8 + .3 * grain(x, y) + (y > 160 ? .1 : .3)));
    FLOOR.forEach((y, r) => { const R = right(y); for (let c = 0; c <= RULES.BOXES; c++) { const [x, top, , h] = boxAt(r, c), tilt = (c - 1) * .8; poly(b, [[x, top + 1], [x + 17, top + 1], [x + 15, y - 6], [x + 2, y - 6]], c < RULES.BOXES ? skin(mix(0x141519, 0x0a0a0c, c / 12), .15) : 0x0a0a0c); line(b, x + tilt * .4 - 3, top + 1, x, y, c > 6 ? 0x8a8c90 : 0x484a4e); line(b, x + tilt * .4 - 4, top + 1, x - 1, y, 0x202226); } poly(b, [[L, y - 6], [R - 4, y - 6], [R, y], [L, y]], skin(0x242529)); rect(b, L, y, Math.round(R - L), 4, skin(0x34363a)); rect(b, L, y + 4, Math.round(R - L), 1, 0x040405); text(b, r + 1, 302, y - 24, 0xa89c84, { font: KIT.dots }); });
    rect(b, 311, 296, 252, 24, skin(0x19191d)); store.out.forEach((k) => { const r = Math.floor(k / RULES.BOXES), [x, top, w, h] = boxAt(r, k % RULES.BOXES); poly(b, [[x + 5, top + 5], [x + 14, top + 3], [x + 16, top + 6], [x + 14, top + h + 4], [x + 6, top + h + 4]], (X, Y) => times(X > x + 12 ? 0x3c2c1c : 0x8a7050, (.75 + .3 * grain(X, Y)) * (r > 2 ? .8 : 1))); poly(b, [[x + 5, top + 5], [x + 14, top + 3], [x + 16, top + 6], [x + 7, top + 8]], 0xa8987c); for (const q of [.4, .7]) rect(b, Math.round(x + 6), Math.round(top + h * q), 8, 1, 0x5a2c1c); });
    for (let c = 0; c < RULES.BOXES; c++) { centre(b, c + 1, Math.round(boxAt(0, c)[0] + 10), 1, 0xa89c84); if (c > 1) centre(b, c + 1, Math.round(boxAt(5, c)[0] + 11), 300, 0x7a7468); }
    poly(b, [[292, 322], [560, 322], [584, 356], [284, 360]], skin(0x1c1c20)); poly(b, [[313, 332], [500, 332], [512, 360], [318, 360]], skin(0x3a382e, .3)); rect(b, 314, 341, 184, 1, 0xc8c8c0);
    /* The terminal */
    poly(b, [[38, 66], [240, 48], [278, 52], [280, 244], [60, 246], [38, 90]], skin(0x070808, .3)); poly(b, [[76, 82], [92, 80], [250, 78], [258, 210], [246, 224], [88, 222]], 0x0b0c0a); rect(b, 76, 227, 34, 2, 0x161816); oval(b, 249, 226, 7, 7, 0x040504); oval(b, 249, 226, 5.4, 5.4, 0x10120f);
    poly(b, [[60, 246], [274, 246], [270, 360], [26, 360]], (x, y) => times(mix(0x1a221e, 0x0d1110, (x - 60) / 160), .85 + .3 * grain(x, y))); poly(b, [[58, 248], [104, 248], [84, 360], [26, 360]], (x, y) => y % 5 < 3 && grain(Math.floor(x / 2), y, 5) < .62 && y % 38 > 5 ? 0x33403a : 0x141b18); path(b, [[109, 250], [270, 250], [268, 300]], 0x6c7672); path(b, [[266, 340], [264, 358], [92, 358], [110, 252]], 0x59625e);
    text(b, "CHOOSE", 180, 258, 0x9aa49e, { font: KIT.dots, tall: 9 }); path(b, [[121, 262], [128, 258], [135, 262], [135, 271], [128, 276], [121, 271], [121, 262]], 0x46504a); line(b, 128, 258, 128, 276, 0x46504a); text(b, "IN HERE", 214, 346, 0x7a847e); path(b, [[250, 262], [256, 262], [250, 348], [240, 348], [246, 262], [250, 262]], 0x8e9892); poly(b, [[248, 265], [253, 265], [247, 345], [243, 345]], 0x020302); text(b, "MAG-4", 98, 342, 0x64706a, { font: KIT.dots, tall: 11 });
    KIT.dim(b, .84); return b;
  }
  /* Keys: up, left, take, right, down. */
  const KEYS = { up: [147, 256, 32, 27], left: [108, 287, 32, 28], take: [146, 291, 23, 20], right: [172, 287, 32, 28], down: [135, 318, 32, 30] };
  function draw(b, { at: [row, col], store, blocked = {}, took, press, note, power = 1, sight = [row, col] }) {
    /* Glass */
    poly(b, [[88, 86], [244, 82], [248, 206], [240, 213], [96, 213]], (x, y) => times(mix(0x064a08, 0x000a00, Math.hypot((x - 180) / 74, (y - 140) / 62)), y % 2 ? .86 : 1));
    if (power) {
      const c = G; path(b, [[88, 90], [94, 86], [100, 90], [100, 99], [94, 104], [88, 99], [88, 90]], c); line(b, 94, 86, 94, 104, SOFT); line(b, 88, 95, 100, 95, SOFT); text(b, "WHITE LEA RELAY POST", 107, 90, c, { tall: 7, worn: .04 }); text(b, "STORES UNDER THE SNOW", 107, 101, c, { tall: 7, worn: .04 }); line(b, 76, 112, 238, 112, c); line(b, 90, 113, 226, 113, SOFT);
      centre(b, took ? "BOX TAKEN" : "CARRIAGE LOST ITS WAY", 165, 117, c, { tall: 8 }); centre(b, took ? "THANK YOU" : "STEER BY HAND", 165, 128, c, { tall: 8 });
      const X = 131, Y = 165, arrow = { up: [0, -13], down: [0, 13], left: [-13, 0], right: [13, 0] }; oval(b, X, Y, 6, 6, SOFT); oval(b, X, Y, 4.4, 4.4, 0x083808); oval(b, X, Y, 2, 2, c); for (const [k, [p, q]] of Object.entries(arrow)) { const x = X + p, y = Y + q; if (blocked[k]) { const x2 = X + p * 1.75, y2 = Y + q * 1.75; for (const o of [0, 1]) { line(b, x2 - 4 + o, y2 - 3, x2 + 3 + o, y2 + 4, c); line(b, x2 + 3 + o, y2 - 3, x2 - 4 + o, y2 + 4, c); } } poly(b, q ? [[x - 5, y + (q < 0 ? 3 : -3)], [x + 6, y + (q < 0 ? 3 : -3)], [x + .5, y + (q < 0 ? -3 : 3)]] : [[x + (p < 0 ? 3 : -3), y - 5], [x + (p < 0 ? 3 : -3), y + 6], [x + (p < 0 ? -3 : 3), y + .5]], c); }
      if (Object.values(blocked).some(Boolean)) { path(b, [[194, 145], [185, 161], [203, 161], [194, 145]], c, 2); rect(b, 193, 151, 2, 5, c); rect(b, 193, 158, 2, 1, c); centre(b, "NO WAY", 194, 167, c, { tall: 8 }); centre(b, "THERE", 194, 177, c, { tall: 8 }); } else { centre(b, "WAY", 194, 155, SOFT, { tall: 8 }); centre(b, "FREE", 194, 165, SOFT, { tall: 8 }); }
      centre(b, note || `SHELF ${row + 1}  BOX ${col + 1}`, 165, 196, c, { tall: 8 }); glow(b, 168, 148, 130, 100, 0x20c020, .4, .02);
    }
    for (const [k, [x, y, w, h]] of Object.entries(KEYS)) { const d = press === k ? 1 : 0; if (k === "take") { rect(b, x - 1, y - 1, w + 2, h + 2, 0x0a0d0c); rect(b, x, y + d, w, h - 1, (X, Y) => grain(Math.floor(X / 2), Math.floor(Y / 2), 3) < .12 ? 0x5a665f : times(took ? 0x3a4a42 : 0x8a9a92, d ? .7 : 1)); continue; } rect(b, x - 1, y - 1, w + 2, h + 3, 0x030504); const free = power && !blocked[k]; rect(b, x + 1, y + 1 + d, w - 2, h - 2, (X, Y) => times(free ? 0x0e3a24 : 0x101513, (d ? .75 : 1) * (.85 + .3 * grain(X, Y)) * (1.15 - (Y - y) / 70))); const cx = x + w / 2, cy = y + h / 2 + d, a = 0xc88020, s = 4; path(b, k === "up" ? [[cx - s, cy + 5], [cx, cy - 4], [cx + s, cy + 5]] : k === "down" ? [[cx - s, cy - 5], [cx, cy + 4], [cx + s, cy - 5]] : k === "left" ? [[cx + 5, cy - s], [cx - 5, cy], [cx + 5, cy + s]] : [[cx - 5, cy - s], [cx + 5, cy], [cx - 5, cy + s]], a, 2); }
    /* The two rails and the yellow carriage: a floor below and a floor above */
    const [r, c] = sight, r0 = Math.max(0, Math.floor(r)), r1 = Math.min(5, Math.ceil(r)), t = r - r0, floor = FLOOR[r0] + (FLOOR[r1] - FLOOR[r0]) * t, w = (right(floor) - L) / RULES.BOXES, x = L + c * w + 9, top = floor - 31, low = floor + 21;
    for (const y of [top, low]) { rect(b, 310, Math.round(y), 262 - Math.round((y - 57) * .06), 4, (X, Y) => mix(Y === Math.round(y) ? 0x8a8c88 : Y === Math.round(y) + 1 ? 0xe8e8e0 : 0x3a3c3a, 0x4a4038, Math.abs(X - 330) / 420)); rect(b, 310, Math.round(y) + 4, 250, 2, 0x050506, .6); }
    const gold = (v) => (X, Y) => times(v, .8 + .4 * grain(X, Y)); poly(b, [[x - 8, top + 4], [x - 2, top + 6], [x - 6, low - 2], [x - 13, low - 6]], gold(0x5a4010)); poly(b, [[x - 2, top + 4], [x + 8, top + 4], [x + 5, low], [x - 4, low]], gold(0x6a7a1c)); path(b, [[x + 8, top + 4], [x + 5, low]], 0xc89020, 2); path(b, [[x - 2, top + 4], [x - 5, low]], 0xc89020, 2); poly(b, [[x - 12, top - 5], [x + 8, top - 5], [x + 11, top + 1], [x + 9, top + 9], [x - 4, top + 9], [x - 12, top + 1]], gold(0xc89428)); rect(b, Math.round(x - 10), Math.round(top - 5), 18, 2, 0xf0d060); poly(b, [[x - 9, low - 4], [x + 6, low - 4], [x + 6, low + 9], [x - 9, low + 9]], gold(0xb8841c)); rect(b, Math.round(x - 9), Math.round(low - 4), 15, 2, 0xe8c040); if (took) { rect(b, Math.round(x - 5), Math.round(top + 14), 10, 20, 0xd8c418); } path(b, [[x + 2, low + 9], [x - 14, low + 30], [Math.max(330, x - 60), 318]], 0x050405, 2);
    /* The doorway in front */
    rect(b, 294, 197, 54, 130, (X, Y) => X < 302 || X > 339 || Y < 206 || Y > 318 ? times(0x241f1e, .85 + .3 * grain(X, Y)) : null); rect(b, 293, 197, 50, 1, 0xb8b4b0); rect(b, 303, 318, 34, 1, 0xa8a49c);
  }
  const spots = () => ["up", "left", "take", "right", "down"].map((id) => ({ id, at: id === "take" ? [143, 288, 27, 27] : KEYS[id] }));
  return { back, draw, spots, boxAt };
})();

/* The start of the station's computer. Lines come whole, at the seconds measured on the trailer. */
const BOOT = (() => {
  const { rect, line, path, poly, text, glow, times, grain, dots: DOTS } = KIT, PALE = 0xb8b0b0, RED = 0x9a2408, BLUE = 0x007098;
  const LINES = [
    [2.25, 116, [["H* CORE 2.4  KEEPER OF THE RELAY POST"]]], [2.5, 128, [["Winter "], ["31", RED], [" SNOW GAUGES, WIRES AND STORES"]]], [2.5, 140, [["Clock crystal: "], ["<Goldfinch-2>", RED]]],
    [3, 164, [["Waking H* ..."]]], [4, 283, [["31-12-WHL-07-HFR-AWAKE"]]], [4.25, 188, [["WIRE TEST <96 km> "], ["OK", 0x4a4646]]],
    [5.5, 200, [["Stores", 0, ": locked, needs a card"]]], [5.5, 212, [["Tractor hall", 0, ": locked, four pins"]]], [5.5, 224, [["Tractor", 0, ": asleep, tank full"]]], [5.5, 236, [["Card number", 0, ": "]]]
  ];
  const END = 7;
  function draw(b, { t = END, code, torn = 0 }) {
    for (const [x, y] of [[410, 137], [319, 225], [410, 225]]) { line(b, x - 3, y, x + 3, y, 0x1e1c1c); line(b, x, y - 3, x, y + 3, 0x1e1c1c); }
    /* Own mark: a crystal of frost */
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 2, c = i % 2 ? BLUE : 0x7a7474, x = 94 + Math.cos(a) * 14, y = 80 - Math.sin(a) * 14; line(b, 94, 80, x, y, c, 2); for (const s of [-.7, .7]) line(b, 94 + Math.cos(a) * 8, 80 - Math.sin(a) * 8, 94 + Math.cos(a) * 8 + Math.cos(a + s) * 5, 80 - Math.sin(a) * 8 - Math.sin(a + s) * 5, c); }
    text(b, "HOAR", 68, 98, RED, { font: DOTS, tall: 10, step: 7.5 }); text(b, "FROST", 98, 98, BLUE, { font: DOTS, tall: 10, step: 7.5 }); for (const [x, y] of [[133, 75], [149, 91], [149, 104]]) { line(b, x - 3, y, x + 3, y, RED); line(b, x, y - 3, x, y + 3, RED); }
    if (t >= 1.5) [..."WHITE LEA"].forEach((ch, i) => { const g = DOTS[ch]; for (let j = 0; j < 34; j++) for (let k = 0; k < 15; k++) if (g[Math.floor(j * 7 / 34)][Math.floor(k / 3)] === "1") KIT.px(b, 164 + i * 18 + k, 74 + j, PALE); });
    for (const [when, y, parts] of LINES) { if (t < when) continue; let x = 68, fresh = t - when < .25; for (const [words, c, after] of parts) { x = text(b, words, x, y, fresh ? 0xe8c8b0 : c || PALE, { font: DOTS, tall: 9, step: 6.5 }); if (after) { text(b, after, 146, y, fresh ? 0xe8c8b0 : PALE, { font: DOTS, tall: 9, step: 6.5 }); if (y === 236) text(b, code.join(" "), 159, y, fresh ? 0xf0a080 : 0xf85a20, { font: DOTS, tall: 9, step: 6.5 }); } } }
    /* The picture tears once, at the end */
    if (torn) for (let y = 60; y < 300; y++) { const s = Math.round((grain(Math.floor(y / 7), torn, 8) - .5) * 26); if (Math.abs(s) < 8) continue; const row = b.d.slice(y * b.w * 4, (y + 1) * b.w * 4); for (let x = 0; x < b.w; x++) { const from = Math.min(b.w - 1, Math.max(0, x + s)) * 4, to = (y * b.w + x) * 4; b.d[to] = row[from]; b.d[to + 1] = row[Math.min(b.w - 1, Math.max(0, x + s + 2)) * 4 + 1]; b.d[to + 2] = row[from + 2]; } }
  }
  return { draw, END, LINES };
})();
