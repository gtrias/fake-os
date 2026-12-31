/* The cab of the snow tractor: ice on the glass, three desks with green tubes, a mosaic of coloured keys, an orange plan. */
const CAB = (() => {
  const { rect, box, poly, line, path, oval, glow, rough, text, centre, times, mix, grain, px, make } = KIT;
  const NIGHT = 0x01020a, METAL = 0x1c262c, EDGE = 0x2a363c, DARK = 0x0a1010, RED = 0xd01408, WHITE = 0xe8e0d8, GREEN = 0x08c848, YELLOW = 0xe0b808, OFF = 0x323c46;
  const skin = (c, k = .1, s = 1) => rough(c, k, s), right = (x) => 639 - x;
  /* Seven panes: corners read on the still. The frost creeps in from the rims. */
  const PANES = [[[205, 0], [434, 0], [416, 17], [222, 17]], [[62, 0], [175, 0], [188, 18], [42, 31]], [[459, 0], [574, 0], [592, 31], [448, 18]], [[226, 37], [410, 36], [402, 60], [368, 110], [268, 110], [240, 66]], [[48, 58], [199, 38], [250, 114], [180, 128], [48, 140]], [[442, 39], [586, 58], [606, 136], [388, 113]], [[272, 126], [364, 126], [375, 169], [262, 169]], [[100, 152], [250, 128], [240, 176], [168, 176]], [[390, 128], [576, 154], [500, 176], [400, 176]]];
  const HEART = [[320, -4], [130, -6], [510, -6], [318, 60], [190, 78], [452, 74], [318, 148], [215, 146], [420, 146]];

  /* Smooth patches instead of dots: grain at the corners of a cell, mixed inside it. */
  const cloud = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, e = (p, q) => grain(X + p, Y + q, s); return (e(0, 0) * (1 - u) + e(1, 0) * u) * (1 - v) + (e(0, 1) * (1 - u) + e(1, 1) * u) * v; };
  function pane(b, i, thaw, lights) {
    const [cx, cy] = HEART[i], clear = i === 3 || i === 6;
    poly(b, PANES[i].map(([x, y]) => [x + (x > cx ? 3 : -3), y + 4]), 0x1c2c42);
    poly(b, PANES[i], (x, y) => {
      const lump = cloud(x / 26, y / 13, i) * .62 + cloud(x / 9, y / 5, i + 9) * .3 + grain(x, y, i) * .08, r = Math.hypot((x - cx) / (clear ? 96 : 120), (y - cy) / (clear ? 62 : 52)) + (lump - .5) * .6, step = Math.floor(r * 9) / 9;
      const ice = clear ? mix(0xbccce6, 0x3e5874, (step - .45) * 1.5) : mix(0x90a8c4, 0x141f2a, Math.pow(Math.max(0, step), .8) * .98);
      if (!thaw || r > thaw * 1.6) return ice;
      const far = mix(0x0c1626, 0x1c2c44, (y - 20) / 140); return lights && clear && y > 150 + 6 * Math.sin(x / 13) ? 0x9aa8bc : far;
    });
  }
  const key = (b, x, y, c, w = 6, h = 4) => { rect(b, x - 1, y, w + 1, h + 1, 0x04060a); rect(b, x, y, w, h, c === OFF ? c : times(c, .82)); if (c === OFF) return; if (w > 7 && c !== WHITE) { rect(b, x, y + 1, w, h - 1, c); rect(b, x + (w >> 1) - 1, y + (h >> 1) - 1, 3, 2, c === RED ? 0xf86008 : 0x90ff30); return; } rect(b, x + 1, y + 1, w - 2, h - 2, c === RED ? 0xe01808 : c === GREEN ? 0x10f868 : c === YELLOW ? 0xf0cc20 : 0xf8f4f0); if (c === RED || c === YELLOW) rect(b, x + 2, y + 1, 2, 2, c === RED ? 0xf86008 : 0xf8f098); };
  const LOOK = { r: RED, w: WHITE, g: GREEN, y: YELLOW, ".": OFF };
  const row = (b, x, y, keys, step, w, h) => [...keys].forEach((k, i) => { if (k !== " ") key(b, Math.round(x + i * step), y, LOOK[k], w, h); });

  function desk(b, side) {
    const X = (x) => side ? right(x) : x, pts = (list) => side ? list.map(([x, y]) => [X(x) + 1, y]) : list;
    poly(b, pts([[127, 176], [248, 176], [241, 264], [109, 264]]), 0x14191a); poly(b, pts([[127, 176], [248, 176], [242, 260], [110, 260]]), skin(METAL)); path(b, pts([[127, 176], [248, 176]]), EDGE);
    for (let y = 196; y < 242; y += 1) for (let x = 124; x < 146; x += 1) if (grain(x, y, 3) > .62 && y % 3) px(b, X(x - Math.round((y - 196) * .2)), y, 0x26323a);
    poly(b, pts([[151, 198], [206, 198], [200, 243], [143, 243]]), 0x0c140a); poly(b, pts([[156, 203], [203, 203], [199, 243], [147, 243]]), (x, y) => times(mix(0x2e3e22, 0x142208, (y - 203) / 18), .97 + .06 * grain(x, y)));
    for (let i = 0; i < 9; i++) { rect(b, Math.min(X(146 - Math.round(i * .7)), X(150 - Math.round(i * .7))), 203 + i * 4, 5, 1, 0x05080c); rect(b, Math.min(X(203 - Math.round(i * .3)), X(207 - Math.round(i * .3))), 203 + i * 4, 5, 1, 0x05080c); }
    rect(b, side ? X(197) : 150, 248, 48, 4, 0x050807); [..."gggggogggyogorg"].slice(0, 15).forEach((k, i) => rect(b, side ? X(151 + i * 3 + 1) : 151 + i * 3, 249, 2, 2, k === "g" ? 0x08a040 : k === "y" ? 0xc8a010 : k === "r" ? 0xa00830 : 0xb86010));
    for (let i = 0; i < 4; i++) { const x = X(119 + i * 6); rect(b, x - 2, 248, 4, 3, 0x70767a); rect(b, x - 2, 251, 3, 4, 0x24282a); } for (let y = 247; y < 259; y++) for (let x = 146; x < 240; x++) if (grain(x, y, 6) > .8 && y > 252 | x > 206) px(b, X(x), y, grain(x, y, 7) > .8 ? 0x3e4a50 : 0x10181a);
    if (!side) {
      row(b, 131, 181, "rr", 8); row(b, 130, 187, "wr", 8); row(b, 154, 181, "rrg..", 8.3); row(b, 153, 187, "wg.y.", 8.3); rect(b, 210, 181, 14, 11, 0x04060c); rect(b, 212, 187, 3, 4, YELLOW); rect(b, 217, 184, 6, 3, WHITE); rect(b, 217, 188, 5, 3, 0x3898c0); rect(b, 212, 182, 3, 3, 0x8a8a8a); rect(b, 229, 181, 15, 11, 0x05060a); rect(b, 231, 182, 13, 2, 0xb06010); rect(b, 232, 187, 10, 2, 0x804808); rect(b, 230, 190, 13, 1, 0x4a2c10);
      ["rr..", "...y", "wr.y", "rgrr", "y..y", "w..w"].forEach((k, j) => row(b, 211 - j * .7, [198, 205, 212, 222, 229, 236][j], k, 8.7));
    } else {
      rect(b, 397, 181, 12, 11, 0x100a04); for (let y = 183; y < 191; y++) for (let x = 398; x < 409; x++) px(b, x, y, grain(x, y, 2) > .6 ? 0xb87010 : 0x3a2408); rect(b, 414, 181, 13, 11, 0x04060c); rect(b, 415, 187, 5, 4, GREEN); rect(b, 422, 183, 3, 3, RED); rect(b, 422, 187, 2, 4, WHITE); rect(b, 490, 181, 19, 6, 0x080c06); rect(b, 491, 183, 6, 1, 0xa05830);
      row(b, 445, 181, ".ygrr", 8.4); row(b, 447, 187, ".yggw", 8.4); ["..rr", ".r..", "..rw", "rrgr", "rrr.", "rrrg"].forEach((k, j) => row(b, 395 + j * .8, [198, 205, 212, 222, 229, 236][j], k, 8.4)); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) rect(b, 496 + i * 6 + j, 196 + j * 7, 4, 3, j % 2 ? 0x141a1c : 0x3a3e40);
    }
  }

  const KNOB = { speed: 222, lift: 238, shift: 254 };
  function back() {
    const b = make(); rect(b, 0, 0, 640, 360, NIGHT);
    /* Doors at both sides, seats, sticks and floor */
    for (const side of [0, 1]) {
      const m = (l) => side ? l.map(([x, y]) => [right(x) + 1, y]) : l;
      poly(b, m([[0, 18], [47, 34], [47, 82], [0, 86]]), skin(0x0c141c)); poly(b, m([[0, 132], [16, 172], [36, 182], [50, 232], [42, 250], [78, 360], [0, 360]]), skin(0x0f1820)); poly(b, m([[0, 122], [20, 126], [30, 140], [112, 360], [94, 360], [20, 142], [0, 132]]), skin(0x1e2a30)); path(b, m([[30, 140], [112, 360]]), 0x2c3a42); path(b, m([[17, 195], [27, 191], [42, 232], [32, 238], [17, 195]]), 0x03060c); path(b, m([[0, 200], [22, 360]]), 0x03060c);
      poly(b, m([[111, 296], [150, 296], [150, 354], [104, 354]]), skin(0x0c1620)); for (let y = 304; y < 346; y += 5) for (let x = 112; x < 146; x += 7) rect(b, (side ? right(x + 4) : x) + (y % 2) * 3, y, 4, 3, NIGHT);
      poly(b, m([[148, 262], [162, 262], [160, 286], [163, 305], [166, 330], [150, 360], [116, 360], [148, 330], [150, 300], [146, 284]]), (x, y) => times(y > 330 ? 0x2c383e : 0x1e282e, .85 + .3 * grain(x, y))); poly(b, m([[151, 263], [159, 263], [159, 268], [151, 268]]), 0x6a2424); poly(b, m([[155, 272], [160, 272], [158, 283], [152, 283]]), 0x6a2424); rect(b, side ? right(151) : 148, 272, 4, 4, 0x04060a); for (let y = 336; y < 358; y += 6) path(b, m([[134, y + 8], [156, y]]), 0x4a565c);
      poly(b, m([[210, 279], [247, 279], [205, 360], [152, 360], [152, 320]]), skin(0x1c242a)); poly(b, m([[158, 338], [216, 338], [205, 360], [152, 360]]), 0x10181e); path(b, m([[247, 279], [205, 360]]), 0x2c3a42, 2); poly(b, m([[212, 285], [234, 285], [230, 294], [206, 294]]), 0x080c10); key(b, side ? right(222) : 213, 286, RED, 9, 3); key(b, side ? right(232) : 224, 286, OFF, 8, 3); rect(b, side ? right(216) : 210, 291, 8, 2, OFF); rect(b, side ? right(228) : 220, 291, 8, 2, OFF);
    }
    desk(b, 0); desk(b, 1);
    /* Middle desk */
    poly(b, [[257, 169], [381, 169], [382, 236], [384, 263], [255, 263], [256, 236]], skin(METAL)); rect(b, 257, 169, 124, 1, EDGE); poly(b, [[289, 263], [295, 253], [345, 253], [351, 263]], 0x070b0f); rect(b, 255, 259, 34, 4, 0x12171a); rect(b, 350, 259, 34, 4, 0x12171a); rect(b, 258, 173, 123, 12, 0x05090d);
    [..."r..rw.r"].forEach((k, i) => key(b, 260 + Math.round(i * 8.3), 174, LOOK[k], 7, 4)); [..."rr.rw.r"].forEach((k, i) => key(b, 322 + Math.round(i * 8.3), 174, LOOK[k], 7, 4)); [..."...r..."].forEach((k, i) => key(b, 260 + Math.round(i * 8.3), 180, LOOK[k], 7, 3)); [...".." + "gr.gr"].forEach((k, i) => key(b, 322 + Math.round(i * 8.3), 180, LOOK[k], 7, 3));
    for (const [x, y] of [[261, 191], [358, 191]]) { rect(b, x, y, 21, 20, 0x080c08); rect(b, x + 4, y + 3, 14, 14, (X, Y) => mix(0x6a7072, 0x9aa2a6, (Y - y) / 16)); for (const [p, q] of [[7, 7], [14, 7]]) { rect(b, x + p, y + 5, 1, 4, 0x101418); rect(b, x + p - (p < 9 ? 3 : -1), y + 8, 3, 1, 0x101418); } rect(b, x + 7, y + 11, 8, 1, 0x4a5460); rect(b, x + 10, y + 10, 1, 5, 0x4a5460); }
    rect(b, 261, 228, 21, 21, 0x080c08); oval(b, 271, 238, 9, 9, 0x182026); rect(b, 267, 232, 8, 12, 0x7a7e82); rect(b, 272, 232, 1, 6, 0x34383a); rect(b, 264, 246, 3, 2, 0xa0a8aa); rect(b, 275, 246, 3, 2, 0xa0a8aa); for (let i = 0; i < 4; i++) { rect(b, 259 + i * 6, 216, 4, 6, 0x10160f); rect(b, 260 + i * 6, 219, 2, 1, 0x08683a); } rect(b, 266, 225, 12, 2, 0x38444a); for (let i = 0; i < 12; i += 2) rect(b, 266 + i, 253, 1, 3, 0x080c0c);
    rect(b, 291, 196, 56, 49, 0x0a1006); rect(b, 292, 196, 54, 48, 0x101a08); for (let i = 0; i < 8; i++) { rect(b, 286, 205 + i * 4, 5, 1, 0x04070a); rect(b, 347, 205 + i * 4, 6, 1, 0x04070a); } rect(b, 311, 191, 14, 1, 0x3c3e3c); for (const y of [214, 223, 233, 244]) { rect(b, 356, y, 5, 7, 0x0a100c); rect(b, 358, y + 3, 1, 2, 0xa0a8aa); }
    /* Pedestal */
    poly(b, [[262, 276], [292, 276], [298, 270], [340, 270], [346, 276], [375, 276], [387, 360], [251, 360]], skin(0x222e34)); poly(b, [[266, 277], [291, 277], [289, 327], [262, 327]], NIGHT); poly(b, [[347, 277], [372, 277], [376, 327], [348, 327]], NIGHT); for (let y = 279; y < 326; y++) for (const x0 of [265, 349]) for (let x = 0; x < 25; x++) if ((y - 279) % 6 < 4 && x % 5 < 4 && grain(x + x0, y, 12) > .68) px(b, x0 + x, y, 0xd8dcdc); for (const y of [282, 287, 298, 303, 309, 320]) { rect(b, 264, y, 26, 1, 0x3a3836); rect(b, 348, y, 26, 1, 0x3a3836); }
    for (const [x, y] of [[300, 280], [321, 280], [300, 298], [321, 298]]) { rect(b, x, y, 16, 10, 0x04060a); for (const p of [0, 7, 14]) rect(b, x + p, y - 1, 1, 6, 0x80868a); for (const p of [2, 9]) rect(b, x + p, y + 1, 4, 6, 0x4a4e50); } for (const [x, y] of [[298, 312], [307, 316], [298, 322]]) { rect(b, x, y, 7, 8, 0x080c08); rect(b, x + 1, y + 2, 4, 4, 0x2a3032); rect(b, x + 2, y + 3, 1, 1, 0xa0a4a4); }
    key(b, 318, 314, RED, 8, 5); key(b, 330, 314, OFF, 8, 5); key(b, 318, 323, RED, 8, 5); key(b, 330, 323, RED, 8, 5); for (const x0 of [259, 352]) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { rect(b, x0 + i * 7 - (x0 < 300 ? j * 2 : -j * 2), 338 + j * 7, 6, 5, 0x060a06); rect(b, x0 + 1 + i * 7 - (x0 < 300 ? j * 2 : -j * 2), 338 + j * 7, 4, 3, 0x262c2e); } for (let i = 0; i < 5; i++) { rect(b, 292 + i * 9 + (i > 2 ? 7 : 0), 337, 7, 5, 0x060a06); rect(b, 293 + i * 9 + (i > 2 ? 7 : 0), 338, 5, 3, 0x262c2e); } key(b, 292, 355, RED, 6, 4); key(b, 301, 355, RED, 6, 4); rect(b, 314, 344, 30, 3, 0x4a4c4a); rect(b, 316, 270, 6, 2, 0x5a5418);
    return b;
  }
  /* The orange plan on its arm: the rooms of the station, filled when they have power. */
  const ROOMS = [[101, 95, 10, 7], [113, 95, 13, 7], [101, 104, 10, 12], [113, 104, 6, 12], [121, 104, 8, 12]];
  function plan(b, rooms, lamps) {
    poly(b, [[50, 88], [22, 87], [60, 98], [84, 104], [84, 88], [62, 78]], 0x141517); path(b, [[68, 98], [71, 126], [84, 126]], 0x14191c, 3); rect(b, 66, 104, 5, 2, 0x5a0612); rect(b, 68, 119, 5, 2, 0x5a0612); path(b, [[190, 96], [199, 95], [202, 122], [190, 124]], 0x14191c, 2); rect(b, 199, 102, 3, 2, 0x5a0612); rect(b, 200, 115, 3, 2, 0x5a0612);
    poly(b, [[80, 78], [187, 78], [191, 138], [164, 142], [88, 145], [84, 110]], skin(0x182126)); poly(b, [[88, 84], [137, 85], [141, 127], [94, 129]], 0x343632); path(b, [[89, 84], [113, 84]], 0x747a7c); poly(b, [[93, 89], [132, 89], [137, 122], [97, 124]], 0x2a0408); poly(b, [[95, 91], [130, 91], [134, 121], [99, 122]], (x, y) => times(mix(0x6a3428, 0x54241a, Math.hypot((x - 114) / 20, (y - 106) / 16)), .95 + .1 * grain(x, y)));
    ROOMS.forEach(([x, y, w, h], i) => { const on = i < rooms; if (on) rect(b, x, y, w, h, 0xb0603c); box(b, x, y, w, h, on ? 0xf8c0a0 : 0x8a5040); });
    [["w", 143, 85], ["r", 159, 85], ["r", 174, 85], ["w", 145, 95], ["r", 160, 95], ["g", 175, 95], ["w", 146, 108], ["r", 148, 119]].forEach(([k, x, y]) => key(b, x, y, k === "g" ? 0x68c808 : LOOK[k], 12, k === "w" ? 5 : 6)); for (const y of [105, 115]) for (const x of [161, 171, 181]) rect(b, x, y, 4, 4, 0x080c0e); rect(b, 150, 129, 2, 1, 0xb86010); rect(b, 157, 128, 2, 2, 0x40b008); for (const [x, y] of [[103, 137], [122, 136], [140, 135]]) { oval(b, x, y + 1, 3, 3.5, 0x14181a); oval(b, x, y, 2.4, 2.4, 0x80868a); }
    rect(b, 165, 119, 28, 32, 0x3e5068); rect(b, 166, 121, 25, 25, (x, y) => mix(0x2c3c54, 0x030303, Math.hypot(x - 184, y - 128) / 15 + (y > 137 ? .6 : 0))); if (lamps) for (const x of [170, 174, 179]) rect(b, x, 141, 2, 1, 0xf8c060);
  }
  const wave = (b, w, x, y, wide, high, c, thick = 2) => { let last; for (let i = 0; i <= wide; i++) { const v = Math.round(y - RULES.height(w, i / wide) * high); if (last !== undefined) for (let k = Math.min(last, v); k <= Math.max(last, v) + thick - 1; k++) px(b, x + i, k, c); last = v; } };
  const glass = (b, thaw = 0, lamps = false) => {
    PANES.forEach((_, i) => pane(b, i, thaw, lamps)); if (!lamps) return;
    /* The post itself, down in the snow, with its windows lit */
    poly(b, [[292, 146], [296, 141], [326, 141], [330, 146]], 0xaab6c8); rect(b, 293, 146, 36, 10, 0x141a26); rect(b, 334, 136, 1, 20, 0x2a3444); rect(b, 331, 139, 7, 1, 0x2a3444); px(b, 334, 135, 0xf83020); for (const x of [296, 303, 310, 317, 323]) { rect(b, x, 149, 3, 3, 0xf8c050); px(b, x + 1, 154, 0x806030); }
    for (let i = 0; i < 40; i++) { const x = 236 + Math.floor(grain(i, 1, 31) * 166), y = 40 + Math.floor(grain(i, 2, 31) * 64); if (KIT.get(b, x, y) !== NIGHT) px(b, x, y, i % 4 ? 0x5a6a84 : 0xc8d4e8); }
  };
  function draw(b, { set, goal, rooms = 0, joined = false, awake = 1, lamps = false, press = null }) {
    plan(b, rooms, lamps);
    /* Waking up: the room is dark and the coloured keys are the first to be seen */
    if (awake < 1) for (let i = 0, d = b.d; i < d.length; i += 4) { const most = Math.max(d[i], d[i + 1], d[i + 2]), k = most - Math.min(d[i], d[i + 1], d[i + 2]) > 90 ? .55 + .45 * awake : .1 + .9 * awake; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    const same = Object.keys(set).every((k) => set[k] === goal[k]);
    /* Left the line, right the tractor, and both of them in the middle */
    const G = 0x58d818, H = 0x208030; if (awake) { wave(b, goal, 151, 226, 46, 11, G); centre(b, "LINE", 176, 206, 0x68a840); wave(b, joined ? goal : set, 443, 226, 46, 11, G); centre(b, "TRACTOR", 463, 206, 0x68a840); for (const [x, y] of [[176, 226], [464, 226]]) glow(b, x, y, 34, 26, 0x40c010, .5, .04); }
    rect(b, 297, 202, 45, 40, (x, y) => times(mix(0x2c3e20, 0x142208, Math.min(1, (y - 202) / 13 + Math.abs(x - 320) / 90)), .97 + .06 * grain(x, y))); if (awake) { wave(b, goal, 299, 226, 40, 9, H); wave(b, set, 299, 226, 40, 9, same ? 0xb0ff60 : G); centre(b, joined ? "JOINED" : same ? "AS ONE" : "APART", 320, 206, same ? 0xb0ff60 : 0x58a030); glow(b, 320, 222, 40, 32, 0x40c010, .5, .04); }
    /* Three knobs: speed, height, place of the wave */
    for (const [k, y] of Object.entries(KNOB)) { const [a, z] = RULES.KNOBS[k], turn = ((set[k] - a) / (z - a) - .5) * 4.4; oval(b, 370, y + 1, 4, 5, 0x0a0d0e); oval(b, 370, y, 3.6, 3.6, 0x868e92); line(b, 370, y, Math.round(370 + Math.sin(turn) * 3.4), Math.round(y - Math.cos(turn) * 3.4), 0xd86810); rect(b, 363, y, 3, 1, press === `${k}-` ? 0xf8f0e0 : 0x9aa2a4); rect(b, 375, y, 3, 1, press === `${k}+` ? 0xf8f0e0 : 0x9aa2a4); rect(b, 376, y - 1, 1, 3, press === `${k}+` ? 0xf8f0e0 : 0x9aa2a4); }
    ["SPEED", "LIFT", "PLACE"].forEach((w, i) => centre(b, w, 370, 214 + i * 16 - 1, 0x5a625f));
    /* The key that joins them, in the middle of the pedestal */
    rect(b, 317, 313, 22, 17, 0x080c08); rect(b, 318, 314, 20, 15, joined || same ? 0x08b048 : 0xb01408); box(b, 318, 314, 20, 15, joined || same ? 0x10f868 : 0xf03010); centre(b, "JOIN", 328, 319, 0xfff4e0); if (same) glow(b, 328, 321, 36, 28, 0x10f868, .8);
    if (lamps) glow(b, 320, 160, 420, 260, 0xffd8a0, .5, .02);
  }
  const spots = () => [...Object.entries(KNOB).flatMap(([k, y]) => [{ id: `${k}-`, at: [360, y - 8, 10, 16] }, { id: `${k}+`, at: [370, y - 8, 11, 16] }]), { id: "join", at: [316, 312, 24, 19] }];
  return { back, glass, draw, spots, ROOMS };
})();
