"use strict";
/* The city of data and the tunnel, in WebGL 2.
   put() builds a block from the rectangle that its front covers in the frame (navigation-2, frame 40), so the crossing keeps the
   positions of the frame, and is still a place that can be flown through. x and y are pixels of the 996 x 550 plane. */
(() => {
  const SH = window.SHAPES, CX = 543, CY = 242, FOCAL = 590, LONG = 700;
  let gl, P = {}, sets = {}, fbo, size = { w: 0, h: 0 }, tex = {}, W = 996, narrow = false, panelDirty = true, ok = false;
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, between = (a, b) => a + rnd() * (b - a), some = (l) => l[Math.floor(rnd() * l.length)];
  const hex = (h, k = 1) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255 * k);

  /* ---- geometry: solid faces [position 3, uv 2, size 2, colour 3, material, seed] and light [position 3, uv 2, colour 3, kind, strength] */
  let solid = [], light = [];
  const PLAIN = 0, WINDOWS = 1, RIBS = 2, CIRCUIT = 3, SLAB = 4, LATTICE = 5, GLOW = 6, STONE = 7;
  function face(a, b, c, d, mat, col, k) {
    const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), v = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), s = rnd() * 50, q = [[a, 0, 0], [b, u, 0], [c, u, v], [a, 0, 0], [c, u, v], [d, 0, v]];
    for (const [p, x, y] of q) solid.push(...p, x, y, u, v, col[0] * k, col[1] * k, col[2] * k, mat, s);
  }
  function box(x0, y0, z0, x1, y1, z1, mat, col, sides = mat) {               /* z0 is the near face (larger z) */
    face([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], mat, col, 1);
    if (x1 < 0 || x0 < 0) face([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], sides, col, 0.7); if (x0 > 0 || x1 > 0) face([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], sides, col, 0.7);
    face([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], sides, col, 0.85); face([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], sides, col, 0.45);
  }
  const wx = (x, Z) => (x - CX) * Z / FOCAL, wy = (y, Z) => (CY - y) * Z / FOCAL;
  function put(x0, y0, x1, y1, Z, deep, mat, col, sides) { box(wx(x0, Z), wy(y1, Z), -Z, wx(x1, Z), wy(y0, Z), -Z - deep, mat, typeof col === "string" ? hex(col) : col, sides); }
  /* a tapering tower: middle, top y and half width, bottom y and half width */
  function taper(x, y0, w0, y1, w1, Z, mat, col, squash = 0.6) {
    const c = typeof col === "string" ? hex(col) : col, a = [wx(x, Z), wy(y0, Z), w0 * Z / FOCAL], b = [wx(x, Z), wy(y1, Z), w1 * Z / FOCAL];
    const q = ([X, Y, r]) => [[X - r, Y, -Z + r * squash], [X + r, Y, -Z + r * squash], [X + r, Y, -Z - r * squash], [X - r, Y, -Z - r * squash]], A = q(a), B = q(b);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(B[i], B[j], A[j], A[i], mat, c, [1, 0.6, 0.4, 0.6][i]); }
  }
  const FLAT = 0, DOT = 1, BEAM = 2, SIGN = 3, PLATE = 4, PANEL = 5;
  function quad(a, b, c, d, kind, col, k = 1, uv = [0, 0, 1, 1]) { const [u0, v0, u1, v1] = uv; for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) light.push(...p, u, v, ...(typeof col === "string" ? hex(col) : col), kind, k); }
  function flat(x0, y0, x1, y1, Z, kind, col, k, uv) { const l = wx(x0, Z), r = wx(x1, Z), t = wy(y0, Z), b = wy(y1, Z); quad([l, t, -Z], [r, t, -Z], [r, b, -Z], [l, b, -Z], kind, col, k, uv); }
  const cell = (n) => { const x = (n % 8) / 8, y = Math.floor(n / 8) / 8; return [x, y, x + 1 / 8, y + 1 / 8]; };
  const sign = (n, x, y, w, h, Z, col, k = 1) => flat(x - w / 2, y - h / 2, x + w / 2, y + h / 2, Z, SIGN, col, k, cell(n));
  const dot = (x, y, r, Z, k = 1, col = "#dfeaf6") => flat(x - r, y - r, x + r, y + r, Z, DOT, col, k);
  const beam = (x, y, x0, x1, y1, Z, col = "#2f8fb4", k = 0.8) => { const p = (a, b) => [wx(a, Z), wy(b, Z), -Z]; quad(p(x - 1, y), p(x + 1, y), p(x1, y1), p(x0, y1), BEAM, col, k); };
  function line(a, b, col, k, w = 0.05) { const n = Math.abs(b[2] - a[2]) > Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) ? [0, w, 0] : [w, w, 0], s = (p, m) => [p[0] + n[0] * m, p[1] + n[1] * m, p[2]]; quad(s(a, -1), s(b, -1), s(b, 1), s(a, 1), FLAT, col, k); }
  const rule = (x0, y0, Z0, x1, y1, Z1, col, k, w) => line([wx(x0, Z0), wy(y0, Z0), -Z0], [wx(x1, Z1), wy(y1, Z1), -Z1], col, k, w);

  const INK = "#0b0e18", NAVY = "#12182b", STEEL = "#1d2a3c", TEAL = "#1d4451", HAZE = "#31485a", PALE = "#7fa0b6", LILAC = "#4b4872";
  /* everything beyond the edges of the frame, for a wide window and for a look around */
  function outskirts() {
    for (let i = 0; i < 260; i++) {
      const Z = between(24, 200), side = i % 5, w = between(26, 120) * (60 / Z + 0.4), h = between(60, 420) * (60 / Z + 0.4); let x, y;
      if (side < 2) { x = side ? between(1010, 1750) : between(-760, -20) - w; y = between(-240, 620); } else { x = between(-200, 1250); y = side === 2 ? between(-520, -20) - h : side === 3 ? between(560, 900) : between(-500, -20) - h; }
      put(x, y, x + w, y + h, Z, between(8, 40), some([PLAIN, WINDOWS, WINDOWS, RIBS, CIRCUIT, LATTICE, SLAB]), some([INK, NAVY, NAVY, STEEL, TEAL]), PLAIN);
    }
    for (let i = 0; i < 60; i++) dot(between(-500, 1500), between(-300, 850), between(2, 6), between(30, 180), between(0.4, 1));
  }
  function crossing() {
    seed = 41; solid = []; light = [];
    /* far haze: faint towers around the vanishing point */
    for (let i = 0; i < 150; i++) { const Z = between(260, 520), x = between(330, 880), h = between(20, 120), y = rnd() < 0.5 ? between(-20, 200) : between(255, 420); put(x, y, x + between(8, 46), y + h, Z, 30, some([PLAIN, RIBS, WINDOWS, CIRCUIT, LATTICE]), some([STEEL, HAZE, HAZE, LILAC, TEAL]), PLAIN); }
    put(484, 250, 610, 262, 420, 60, PLAIN, "#5a6c84"); put(500, 266, 596, 345, 400, 30, CIRCUIT, "#46586e"); put(525, 335, 575, 380, 330, 30, SLAB, "#3b6f7c"); taper(549, 316, 2, 336, 26, 330, PLAIN, "#4b8b95");
    /* left: dark towers with lit edges */
    put(-60, 0, 20, 125, 60, 30, PLAIN, "#1c2356"); put(16, -60, 84, 220, 44, 30, CIRCUIT, INK); put(84, -40, 148, 190, 48, 24, PLAIN, INK); put(-40, 128, 210, 200, 62, 20, RIBS, "#0f1724"); put(-40, 200, 185, 420, 40, 26, PLAIN, "#0a0c14"); put(0, 420, 200, 560, 60, 30, CIRCUIT, "#0d1a22"); put(150, 430, 192, 550, 52, 4, RIBS, "#0e1d26");
    for (const [x, y, a, b] of [[150, 0, 10, 34], [165, 50, 11, 50], [200, 0, 12, 42], [219, 52, 11, 73]]) put(x, y, x + a, y + b, 50, 3, SLAB, PALE);
    for (const [x0, y0, x1, y1] of [[160, 34, 166, 52], [212, 42, 219, 54]]) rule(x0, y0, 50, x1, y1, 50, PALE, 0.8, 0.45);
    put(176, 0, 200, 130, 53, 20, PLAIN, INK); put(230, 100, 340, 250, 90, 40, RIBS, "#10182a");
    taper(250, 12, 1, 72, 23, 62, PLAIN, "#0c1a1c"); taper(258, 78, 10, 126, 24, 64, PLAIN, "#24464e"); for (const [x, y] of [[250, 33], [241, 67], [272, 66]]) rule(253, 57, 60, x, y, 60, "#9ff0de", 0.95, 0.16);
    put(350, 3, 402, 14, 70, 4, SLAB, PALE); put(354, 18, 361, 132, 70, 6, SLAB, "#9db6c4"); put(361, 24, 412, 142, 74, 20, RIBS, "#2e3b50"); put(384, 22, 389, 142, 72, 3, PLAIN, INK); put(412, 0, 440, 74, 110, 30, PLAIN, "#2d4250");
    put(441, 0, 476, 146, 150, 20, CIRCUIT, "#2f6a78"); put(476, 0, 520, 146, 170, 30, CIRCUIT, "#3b5a66"); put(441, 146, 520, 162, 150, 10, PLAIN, "#1f5257");
    /* the stepped pale slabs */
    put(226, 160, 274, 180, 74, 6, SLAB, "#38445c"); put(262, 190, 285, 312, 66, 10, SLAB, "#3a5564"); put(285, 188, 311, 228, 64, 8, SLAB, "#86a8bd"); put(292, 229, 317, 317, 62, 8, SLAB, "#8fb4ca"); put(316, 192, 328, 221, 68, 6, SLAB, "#4b6c8c"); put(322, 222, 339, 300, 72, 6, SLAB, "#35545e"); put(341, 214, 347, 305, 66, 3, SLAB, "#a8c0cc"); put(257, 318, 287, 349, 64, 8, SLAB, "#52667c"); put(289, 317, 303, 349, 63, 8, SLAB, "#6b90a8"); put(355, 312, 362, 350, 64, 3, SLAB, "#a4bcc9"); put(300, 312, 356, 350, 70, 10, PLAIN, "#141a26");
    put(335, 145, 341, 190, 66, 2, SLAB, "#8ba4b4"); put(296, 168, 306, 190, 66, 4, SLAB, "#9fbccb"); taper(305, 236, 1, 244, 5, 60.5, PLAIN, "#0c0f18"); taper(305, 243, 5, 253, 1, 60.5, PLAIN, "#0c0f18");
    put(183, 236, 256, 346, 54, 14, PLAIN, "#05060a"); put(198, 240, 250, 272, 53.6, 0.2, GLOW, "#101b52");
    for (let i = 0; i < 46; i++) { const x = between(170, 262), y = between(178, 236); put(x, y, x + between(3, 16), y + between(2, 7), between(66, 96), 3, SLAB, some(["#5d4358", "#8c7f92", "#3a3150", "#7b8ca4"])); }
    put(385, 157, 392, 204, 120, 5, SLAB, "#7e98aa"); put(392, 157, 412, 206, 126, 20, RIBS, "#3a4a62"); put(414, 246, 419, 345, 110, 3, SLAB, "#8aa3b4"); put(409, 342, 458, 347, 108, 3, SLAB, "#c4d2da"); put(345, 206, 440, 230, 130, 40, PLAIN, "#171f30"); put(350, 234, 455, 254, 160, 30, WINDOWS, "#222c40"); put(352, 254, 412, 345, 120, 30, WINDOWS, "#161e30");
    for (let i = 0; i < 30; i++) { const x = between(345, 440), y = between(140, 330); put(x, y, x + between(2, 5), y + between(5, 26), between(90, 150), 2, SLAB, some(["#a9bfcc", "#6d8698", "#35505e"])); }
    for (let i = 0; i < 9; i++) { const y = 296 + i * 9; rule(382 + i * 14, 292 + i * 5, 140, 500 + i * 4, 316 + i * 9, 180, "#4f9a94", 0.28, 0.5); if (y < 330) rule(380, 292, 140, 520, 286 + i * 2, 200, "#4f9a94", 0.14, 0.3); }
    /* the hanging tower and the hull at the top right */
    taper(546, -60, 62, 231, 13, 120, LATTICE, "#30344e"); put(640, -240, 905, 34, 16, 5.6, PLAIN, "#030407", RIBS); put(586, -160, 660, 62, 21, 5, PLAIN, "#04050a", RIBS); put(588, 62, 806, 92, 27, 4, RIBS, "#0c2a30", RIBS); for (let i = 0; i < 16; i++) put(598 + i * 3, 64 + i * 1.8, 850 - i * 3, 65 + i * 1.8, 26.6, 0.1, GLOW, "#16464c"); put(860, 0, 1040, 70, 30, 20, WINDOWS, "#070a12");
    put(880, 78, 992, 150, 34, 14, WINDOWS, "#04060a"); for (let i = 0; i < 4; i++) put(882 + (i % 2) * 58, 90 + i * 8, 897 + (i % 2) * 52, 146, 33.8, 0.1, RIBS, "#3f93a4"); put(876, 151, 996, 174, 36, 12, STONE, "#4c6b54"); put(872, 243, 1010, 266, 38, 14, STONE, "#4c6b54"); put(918, 181, 955, 241, 42, 14, SLAB, "#24525c"); put(908, 180, 920, 243, 41, 2, SLAB, "#5b8fa0"); put(955, 178, 1010, 243, 56, 14, CIRCUIT, "#25434f");
    /* right: bars that stick out towards the middle */
    for (let i = 0; i < 74; i++) { const y = 96 + (i % 25) * 6.4 + between(-2, 2), x = between(668, 872); put(x, y, x + between(18, 74), y + between(2, 4.5), between(80, 190), between(10, 40), rnd() < 0.7 ? PLAIN : SLAB, some(["#131a2a", "#131a2a", "#22303f", "#3a3e60", "#2d5b68"])); }
    for (const x of [708, 782, 804]) put(x, 96, x + 5, 262, 100, 3, SLAB, "#33485a"); put(800, 176, 910, 214, 190, 20, PLAIN, LILAC); put(790, 226, 916, 246, 180, 20, SLAB, "#56747c"); taper(846, 246, 32, 286, 14, 150, SLAB, "#5e7c88"); put(816, 262, 870, 300, 170, 10, SLAB, "#74808a");
    /* the dark block with the slip */
    if (narrow) { put(552, 262, 740, 452, 40, 16, PLAIN, "#040509", SLAB); put(548, 256, 744, 264, 41, 16, SLAB, "#1c4048"); flat(560, 272, 732, 444, 39.9, PANEL, "#ffffff", 1); }
    else { put(645, 286, 806, 449, 40, 9, PLAIN, "#040509", SLAB); put(641, 280, 797, 286, 40.5, 9, SLAB, "#2c6470"); put(640, 286, 645, 430, 40.4, 8, SLAB, "#4b9aa4"); put(650, 262, 792, 279, 46, 6, PLAIN, "#0a1119"); put(615, 280, 632, 430, 52, 12, SLAB, "#35606a"); flat(648, 290, 803, 446, 39.9, PANEL, "#ffffff", 1); }
    /* the tall spike, the fence of spikes and its lights */
    taper(586, 236, 1.5, 560, 32, 46, PLAIN, "#030406");
    for (const [y, Z] of [[405, 96], [472, 74], [543, 60]]) { put(396, y - 1, 646, y + 3, Z, 3, PLAIN, "#11202a"); for (let i = 0; i < 13; i++) { const x = 404 + i * 19 + between(-3, 3); taper(x, y - 46 * 90 / Z - 6, 1, y - 10, 5.5 * 80 / Z, Z, PLAIN, "#050709"); taper(x, y - 10, 5.5 * 80 / Z, y + 34, 3, Z, PLAIN, "#050709"); if (i % 2) put(x + 5, y - 40, x + 14, y - 2, Z + 6, 1, SLAB, some(["#24505a", "#3a6a74", "#1c3844"])); } }
    put(400, 350, 660, 560, 118, 10, CIRCUIT, "#12303c"); for (let i = 0; i < 4; i++) for (const x of [676, 706, 732, 752]) { rule(x + i, 480, 58, x + i, 540, 58, "#5f8fa6", 0.18, 0.06); } put(640, 455, 800, 560, 66, 12, CIRCUIT, "#141d38"); taper(728, 446, 24, 462, 34, 50, PLAIN, "#3a2360");
    /* right, below: a slope of lit floors */
    for (let i = 0; i < 60; i++) { const x = between(806, 1000), y = between(262, 540); put(x, y, x + between(16, 70), y + between(12, 60), between(44, 100), 1.5, WINDOWS, some(["#05070d", "#080b16", "#0b1020"]), WINDOWS); }
    for (let i = 0; i < 230; i++) { const x = between(806, 1000), y = between(276, 548), s = rnd() < 0.2 ? 2 : 1; put(x, y, x + between(2, 12) * s, y + between(1, 3) * s, between(41, 60), 0.4, rnd() < 0.5 ? GLOW : SLAB, some(["#4f8c9e", "#2a5470", "#5f7290", "#33366a", "#1f4656", "#22303f", "#22303f"])); }
    /* small parts everywhere: rails, ledges, pipes and lit seams, darker towards the edges */
    for (let i = 0; i < 620; i++) { const x = between(-20, 1010), y = between(-10, 552), mid = Math.exp(-(((x - 560) / 230) ** 2) - ((y - 230) / 190) ** 2), tall = rnd() < 0.45, a = between(1, 5), b = between(8, 46), Z = rnd() < mid * 0.8 ? between(90, 230) : between(43, 90); put(x, y, x + (tall ? a : b), y + (tall ? b : a), Z, between(1, 9), some([PLAIN, SLAB, RIBS]), some(mid > 0.4 ? ["#22384a", "#35526a", "#1a2c3c", "#2b5563", "#46587a", "#0c121c", "#0c121c"] : ["#0a0e18", "#0e1524", "#16223a", "#142b36", "#1d2348", "#05070c"]), PLAIN); }
    for (let i = 0; i < 90; i++) { const x = between(10, 178), y = between(196, 420); put(x, y, x + between(3, 40), y + between(1, 7), between(37, 39.5), 0.4, PLAIN, some(["#0c1122", "#10182e", "#141a34", "#0a1a22"])); }
    for (let i = 0; i < 26; i++) { const x = between(20, 990), y = between(0, 500), n = Math.floor(between(3, 9)), Z = between(44, 90); for (let k = 0; k < n; k++) dot(x, y + k * 5, 1.6, Z, 0.7, some(["#cfe0f0", "#8fc4d8", "#d8a86c"])); }
    for (const [x, y, h] of [[943, 358, 32], [956, 300, 20], [964, 376, 28]]) put(x, y, x + 3, y + h, 40, 0.4, GLOW, "#b8551c");
    outskirts();
    /* light: signs, beams, dots and thin lines */
    sign(8, 315, 71, 36, 38, 58, "#d8306e", 1.2); sign(12, 586, 214, 30, 32, 100, "#4fdc9a", 1); sign(3, 552, 238, 18, 18, 100, "#8fd6ea", 1); for (let i = 0; i < 3; i++) sign(2, 93 + i * 14, 20, 17, 36, 44, "#a08a26", 0.55); sign(16, 786, 478, 34, 44, 46, "#c8742a", 0.7);
    flat(556, 81, 673, 115, 26, PLATE, "#6b7370", 0.72, [0, 4 / 8, 4 / 8, 5 / 8]); flat(-60, 286, 151, 335, 36, PLATE, "#5e6c7c", 0.95, [0, 5 / 8, 1, 6 / 8]); flat(360, 238, 454, 252, 130, PLATE, "#3d5058", 0.6, [0, 4 / 8, 4 / 8, 5 / 8]);
    const star = (x, y, r, Z, col, k) => { for (const f of [0, Math.PI]) { const p = [0, 1, 2].map((i) => { const a = -Math.PI / 2 + f + i * Math.PI * 2 / 3; return [wx(x + Math.cos(a) * r, Z), wy(y + Math.sin(a) * r, Z), -Z - f]; }); quad(p[0], p[1], p[2], p[2], FLAT, col, k); } };
    star(681, 201, 32, 90, "#4d44a0", 0.62);
    beam(103, 70, 86, 102, 186, 40); beam(867, 402, 880, 908, 556, 38, "#2ba0c4", 1); beam(589, 164, 580, 598, 204, 90, "#3a78c0", 0.7); beam(420, 214, 418, 436, 246, 90, "#3a78c0", 0.3);
    for (const [x, y, r, k] of [[755, 173, 13, 0.8], [867, 505, 24, 0.9], [336, 302, 14, 0.7], [420, 326, 9, 0.8], [467, 218, 6, 1], [627, 222, 9, 0.7], [566, 312, 6, 0.6], [390, 214, 7, 0.8]]) dot(x, y, r, 38, k, "#a9cdf2");
    for (const [x, y] of [[57, 396], [59, 480], [87, 499], [42, 525], [20, 535], [244, 7], [337, 28], [299, 13], [962, 70], [972, 138], [987, 252], [990, 455], [934, 527], [943, 480], [680, 543], [580, 393], [584, 401], [595, 417]]) dot(x, y, 4, 36, 1.2);
    for (let i = 0; i < 90; i++) dot(between(0, 996), between(0, 550), between(1.2, 2.6), between(36, 160), between(0.3, 0.9), some(["#dfeaf6", "#dfeaf6", "#7fc4d8", "#d89a5c"])); for (let i = 0; i < 6; i++) dot(333, 92 + i * 8, 2.6, 50, 1);
    for (const [a, b, c, d] of [[0, 20, 420, 210], [0, 518, 420, 330], [996, 24, 640, 190], [996, 520, 690, 330], [996, 380, 700, 300]]) rule(a, b, 30, c, d, 200, "#8c6a58", 0.3, 0.045); for (let y = 0; y < 550; y += 26) rule(82, y, 37, 82, y + between(3, 20), 37, "#9a7c4a", 0.4, 0.05);
    return upload("crossing");
  }
  /* the end of the second street: the column with green rings, slabs around it and a small orange star */
  function column() {
    seed = 77; solid = []; light = [];
    for (let i = 0; i < 90; i++) { const Z = between(120, 420), x = between(-40, 1040), y = between(-20, 540); put(x, y, x + between(20, 120), y + between(6, 60), Z, 30, some([PLAIN, CIRCUIT, WINDOWS, STONE, LATTICE]), some(["#0e0c10", "#141016", "#1a1a20", "#142024", "#1c1418"]), PLAIN); }
    const teal = "#1c3b40", x = narrow ? 470 : 150, ring = (y, r, Z = 44) => { const n = 40, p = (a, q) => [wx(x, Z) + Math.cos(a) * q * Z / FOCAL, wy(y, Z), -Z + Math.sin(a) * q * 0.16 * Z / FOCAL]; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; for (const [o, k] of [[0, 1], [5, 0.35]]) { const up = (v, h) => [v[0], v[1] + h * Z / FOCAL, v[2]]; quad(up(p(a, r + o), 5), up(p(b, r + o), 5), up(p(b, r + o), -5), up(p(a, r + o), -5), FLAT, "#2fd58e", k); } } };
    for (const [y, r, h] of [[186, 112, 12], [214, 175, 20], [300, 140, 30], [372, 130, 26], [446, 150, 34]]) put(x - r, y, x + r, y + h, 52, 14, STONE, teal); put(x - 38, 246, x + 38, 526, 47, 3, GLOW, "#1fa872"); for (const y of [262, 342, 424, 510]) ring(y, 122);
    put(narrow ? 590 : 205, 205, narrow ? 720 : 345, 228, 60, 18, PLAIN, "#16161c", SLAB); dot(narrow ? 660 : 308, 178, 74, 62, 0.75, "#c9c2ba"); for (let i = 0; i < 3; i++) dot(585 + i * 130, 352, 20, 80, 0.8, "#d8742a");
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; rule(432, 338, 70, 432 + Math.cos(a) * 78, 338 + Math.sin(a) * 40, 70, "#b0641c", 0.7, 0.3); }
    for (let i = 0; i < 24; i++) { const a = -1.4 + i * 0.13, b = a + 0.13, q = (t, r) => [440 + Math.cos(t) * r * 1.6, 420 + Math.sin(t) * r]; rule(...q(a, 60), 66, ...q(b, 60), 66, "#4a4a4a", 0.7, 0.7); }
    for (let i = 0; i < 4; i++) flat(380, 90 + i * 20, 470, 102 + i * 20, 90, DOT, "#7a1c10", 0.8); dot(832, 318, 44, 70, 0.4, "#5d8a90");
    for (let i = 0; i < 50; i++) dot(between(0, 996), between(0, 550), between(1.2, 3), between(40, 160), between(0.4, 1), some(["#dfeaf6", "#c8b8a8"])); for (let i = 0; i < 7; i++) rule(between(0, 996), between(-20, 120), 40, between(300, 700), between(180, 330), 160, "#8a8078", 0.25, 0.05);
    outskirts(); return upload("column");
  }
  /* the street that leads to both */
  function street() {
    seed = 9; solid = []; light = [];
    const at = (z) => z - 6;
    for (let z = 20; z < LONG + 80; z += 13) {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const near = between(15, 24) + i * 13, wide = between(5, 14), low = i % 2 ? between(4, 26) : -44, high = i % 2 ? 90 : between(-12, 34), x0 = s < 0 ? -near - wide : near, deep = between(6, 13);
        box(x0, low, at(z), x0 + wide, high, at(z) - deep, some([WINDOWS, WINDOWS, PLAIN, RIBS, CIRCUIT, LATTICE, SLAB]), hex(some([INK, INK, NAVY, NAVY, STEEL, "#152c38", "#1c2356", "#2d1f33", "#2a1a16"])));
      }
      const s = rnd() < 0.5 ? -1 : 1, x = s * between(12, 17), y = between(-14, 20);
      if (rnd() < 0.5) box(Math.min(x, x + s * 9), y, at(z), Math.max(x, x + s * 9), y + between(1, 5), at(z) - between(3, 24), SLAB, hex(some(["#5a4fa0", "#7a98b4", "#46546e", "#a05c2a", "#4c3a8c", "#7a4420", "#35606a", "#2a3a90"])));
      for (let i = 0; i < 4; i++) { const p = [between(-13, 13), between(-20, -15), at(z) - i * 3]; box(p[0], -40, p[2], p[0] + 0.7, p[1], p[2] - 0.7, PLAIN, hex("#050709")); } box(-14, -24, at(z), 14, -23, at(z) - 1, PLAIN, hex("#1d3a44")); if (rnd() < 0.4) box(-13 + rnd() * 10, 24, at(z), 8 + rnd() * 10, 60, at(z) - 10, RIBS, hex(INK));
      for (let i = 0; i < 5; i++) { const X = between(-22, 22), Y = between(-16, 24), Z = at(z) - between(0, 12), r = between(0.05, 0.2); if (Math.hypot(X, Y) > 4) quad([X - r, Y + r, Z], [X + r, Y + r, Z], [X + r, Y - r, Z], [X - r, Y - r, Z], DOT, some(["#dfeaf6", "#8fc9e8", "#d8a06a"]), 1.4); }
      if (rnd() < 0.45) { const n = Math.floor(rnd() * 20), X = (rnd() < 0.5 ? -1 : 1) * between(9, 14), Y = between(-4, 14), r = between(1.2, 2.6), Z = at(z); quad([X - r, Y + r, Z], [X + r, Y + r, Z], [X + r, Y - r, Z], [X - r, Y - r, Z], SIGN, some(["#d8306e", "#4fdc9a", "#8a6cff", "#a08a26"]), 1, cell(n)); }
    }
    quad([13, 26, 96], [22, 26, 96], [22, 4, 96], [13, 4, 96], FLAT, "#a01024", 0.9);
    return upload("street");
  }

  /* ---- programs */
  const VS = `#version 300 es
in vec3 p; in vec2 t; in vec2 s; in vec3 c; in vec2 m; uniform mat4 M; uniform vec3 eye; out vec2 uv; out vec2 sz; out vec3 col; flat out float mat; flat out float sd; out float far;
void main() { uv = t; sz = s; col = c; mat = m.x; sd = m.y; far = distance(p, eye); gl_Position = M * vec4(p, 1.); }`;
  const FS = `#version 300 es
precision highp float; in vec2 uv; in vec2 sz; in vec3 col; flat in float mat; flat in float sd; in float far; out vec4 o; uniform vec3 fog; uniform float time; uniform float shade;
float h(vec2 p) { return fract(sin(dot(floor(p) + sd, vec2(127.1, 311.7))) * 43758.5453); }
float band(float x, float w, float f) { float d = abs(fract(x) - .5); return smoothstep(w + f, w - f * .2, d); }
void main() {
  vec3 c = col; float fw = max(fwidth(uv.x), fwidth(uv.y)), k; vec2 g;
  float grain = h(uv * 9.) * .5 + h(uv * vec2(31., 5.)) * .5; c *= .82 + .36 * mix(grain, .5, smoothstep(.02, .3, fw));
  if (mat < .5) { g = uv / 2.4; k = max(step(.96, fract(g.x + h(vec2(0., g.y)))), step(.95, fract(g.y))); c += k * vec3(.02, .035, .05) * (1. - smoothstep(.1, .6, fw)); }
  else if (mat < 1.5) { g = uv / vec2(.62, .4); vec2 f = fract(g); float r = h(g), rm = h(floor(g / vec2(3., 2.)) + 7.); k = step(.6, r) * step(.35, rm) * smoothstep(.0, .12, f.x - .12) * smoothstep(.0, .12, .9 - f.x) * smoothstep(0., .15, f.y - .3) * smoothstep(0., .15, .8 - f.y); vec3 l = r > .975 ? vec3(.95, .45, .15) : mix(vec3(.12, .36, .46), vec3(.5, .72, .8), fract(r * 17.)); float a = smoothstep(.25, 1.1, fw); c = mix(c + k * l * .6, c + l * .045, a); }
  else if (mat < 2.5) { k = band(uv.y / .8, .22, fw / .8); c = mix(c * (.45 + 1.1 * k), c * .8, smoothstep(.3, .9, fw)); }
  else if (mat < 3.5) { g = uv / .62; vec2 f = fract(g) - .5; float r = h(g); float d = r < .4 ? abs(f.x) : r < .8 ? abs(f.y) : max(abs(f.x), abs(f.y)) - .28; k = smoothstep(.09 + fw, .05, abs(d)); c = mix(c * (.6 + 1.5 * k), c * .95, smoothstep(.3, 1.2, fw)); }
  else if (mat < 4.5) { float r = h(uv * vec2(2.2, .5)); c *= .8 + .4 * r; c *= .75 + .5 * smoothstep(0., sz.y, uv.y); }
  else if (mat < 5.5) { k = max(band(uv.x / 1.1, .12, fw), band(uv.y / 1.5, .16, fw)); c = mix(c * (.55 + 1.3 * k), c * .95, smoothstep(.3, 1., fw)); }
  else if (mat < 6.5) { c *= .75 + .25 * band(uv.y / .7, .3, fw); }
  else { float r = h(uv * 3.2) * .6 + h(uv * 8.) * .4; c *= .5 + r; }
  vec2 e = min(uv, sz - uv); float edge = 1. - smoothstep(0., max(.05, fw * 1.3), min(e.x, e.y)); c += edge * (col * .4 + vec3(.012, .022, .03));
  float a = 1. - exp(-far * far / 62000.); c *= shade; o = vec4(mix(c, fog, a * (mat > 5.5 && mat < 6.5 ? .2 : .86)), 1.);
}`;
  const VL = `#version 300 es
in vec3 p; in vec2 t; in vec3 c; in vec2 m; uniform mat4 M; uniform vec3 eye; out vec2 uv; out vec3 col; flat out float kind; out float k; void main() { uv = t; col = c; kind = m.x; k = m.y; gl_Position = M * vec4(p, 1.); }`;
  const FL = `#version 300 es
precision highp float; in vec2 uv; in vec3 col; flat in float kind; in float k; out vec4 o; uniform sampler2D atlas; uniform sampler2D panel;
void main() {
  if (kind < .5) o = vec4(col * k, k * .5);
  else if (kind < 1.5) { float d = length(uv - .5) * 2.; float a = max(0., 1. - d); o = vec4(col * k * (a * a * .55 + smoothstep(.45, .1, d)), 0.); }
  else if (kind < 2.5) { float a = (1. - uv.y) * (.25 + .75 * sin(uv.x * 3.1416)) + .1 * (1. - uv.y); o = vec4(col * k * a, 0.); }
  else if (kind < 3.5) { vec4 s = texture(atlas, uv); o = vec4(col * k * (s.r + s.g * .5), s.r * .7); }
  else if (kind < 4.5) { float s = texture(atlas, uv).r; o = vec4(mix(col, vec3(.05, .06, .08), s) * k, k); }
  else o = vec4(texture(panel, uv).rgb, 1.);
}`;
  const VQ = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const FB = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D shot; uniform vec2 mid; uniform float speed; uniform float dim;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 d = uv - mid; if (speed < .004) { o = vec4(texture(shot, uv).rgb * dim, 1.); return; }
  vec3 c = vec3(0.); float w = 0., j = h(uv * 913.); const int N = 20;
  for (int i = 0; i < N; i++) { float f = (float(i) + j) / float(N); float q = 1. - f * .5; c += texture(shot, mid + d * (1. - speed * f)).rgb * q; w += q; }
  o = vec4(c / w * (1. + speed * .35) * dim, 1.);
}`;
  /* the upload layer: floor and ceiling of nested frames, orange steps, a light at the end */
  const FT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec2 box; uniform float move; uniform float time; uniform float lean;
float h(vec2 p) { return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453); }
vec3 plane(vec2 q, float up, float fade) {
  vec2 cell = vec2(1.5, 1.9), g = q / cell; g.x += h(vec2(g.y, up)) * .9; vec2 f = abs(fract(g) - .5); float r = h(g + up * 31.), sub = step(.62, r); if (sub > .5) { g *= 2.; f = abs(fract(g) - .5); r = h(g + up * 57.); }
  float fw = max(fwidth(q.x) / cell.x, fwidth(q.y) / cell.y) * (1. + sub), d = max(f.x, f.y), n = 2. + floor(r * 3.), idx = floor(d * 2. * n), ring = abs(fract(d * 2. * n) - .5), wd = .1 + .16 * fract(r * 5. + idx * .37), ln = smoothstep(wd + fw * n * 2., wd * .5, ring) * step(.1, d) * (.35 + .65 * fract(r * 11. + idx * .61));
  ln = mix(ln, .24, smoothstep(.06, .3, fw * n * .5)); vec3 base = mix(vec3(.012, .02, .06), vec3(.03, .075, .15), fract(r * 7.)); vec3 tint = r > .84 ? vec3(.34, .66, .84) : r > .4 ? vec3(.2, .34, .58) : vec3(.12, .18, .42);
  vec3 c = base + tint * ln * (.55 + .45 * fract(r * 13.)); if (fract(r * 29.) > .93) c = mix(c, vec3(.42, .33, .06), .55); return c * fade;
}
void main() {
  vec2 px = (uv - vec2(.5, .485)) * box / 550.; px.x += lean * px.y; float y = px.y, far = .3 / max(abs(y), .0015); vec2 q = vec2(px.x * far * 3.4, far * 3. + move); float up = step(0., y), fade = smoothstep(0., .1, abs(y)) * .9 + .1;
  vec3 c = plane(q, up, fade); float X = px.x * far * 3.4;
  /* a runway with stepped orange edges, one above and one below */
  float zb = q.y / .9 + up * 9., w = .95 + .34 * floor(h(vec2(zb, 3. + up)) * 3.4) + (1. - up) * 1.6, wp = .95 + .34 * floor(h(vec2(zb - 1., 3. + up)) * 3.4) + (1. - up) * 1.6, side = up > .5 ? abs(X) : X - .4;
  float fx = fwidth(X), fz = fwidth(q.y), lw = .045, e = smoothstep(lw + fx, lw * .5, abs(side - w)); float zf = fract(zb) * .9; e = max(e, smoothstep(lw * 1.4 + fz, lw * .7, zf) * step(min(w, wp), side) * step(side, max(w, wp)));
  c = mix(c, vec3(.95, .55, .16) * 1.05, e * smoothstep(.012, .07, abs(y))); if (up < .5 && side > w && side < w + 3.) c = mix(c, vec3(.2, .17, .03), .45); if (up > .5 && side > w + 1.2 && X > 0.) c = mix(c, vec3(.26, .02, .1), .5 * smoothstep(.05, .3, y));
  /* yellow bands of light and the dark orange horizon */
  float hz = exp(-abs(y) * 42.); c = mix(c, vec3(.16, .055, .015), hz * .9); c += vec3(.5, .42, .12) * smoothstep(.02, .0, abs(abs(y) - .085 - .015 * sin(px.x * 3.))) * smoothstep(.2, .9, abs(px.x)) * .35; c += vec3(.9, .35, .1) * exp(-abs(y - .004) * 260.) * .5 * (.5 + .5 * sin(px.x * 23. + time));
  float s = length(px * vec2(1., 1.6)); c += vec3(1., .75, .5) * exp(-s * 46.) * 1.6 + vec3(.2, .5, .65) * exp(-s * 5.) * .55; o = vec4(c, 1.);
}`;
  const VG = `#version 300 es
in vec2 p; uniform vec2 at; uniform vec2 rad; uniform vec2 flatSize; uniform float open; uniform float spin; uniform vec2 box; out vec2 uv; out float lit;
void main() { float lon = (p.x - .5) * 6.28318 + spin, lat = (.5 - p.y) * 3.14159; vec3 s = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon)); float a = .35; s = vec3(s.x, s.y * cos(a) - s.z * sin(a), s.y * sin(a) + s.z * cos(a));
  float w = smoothstep(0., 1., open); vec2 q = at + s.xy * rad, fl = at + (p - .5) * vec2(1., -1.) * flatSize; q = mix(q, fl, w); uv = p; lit = mix(.22 + .95 * max(0., s.z) , 1., w); float z = mix(-s.z * .4, 0., w); gl_Position = vec4(q.x / box.x * 2., q.y / box.y * 2., z, 1.); }`;
  const FG = `#version 300 es
precision highp float; in vec2 uv; in float lit; uniform sampler2D map; uniform float glow; out vec4 o; void main() { o = vec4(texture(map, uv).rgb * lit * glow, 1.); }`;

  function program(vs, fs, attrs) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  function mesh(data, sizes) {
    const vao = gl.createVertexArray(), b = gl.createBuffer(), sum = sizes.reduce((a, c) => a + c, 0); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, sum * 4, o * 4); o += n; }); return { vao, b, n: data.length / sum };
  }
  const drop = (m) => { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.b); };
  function upload(name) { if (sets[name]) { drop(sets[name].solid); drop(sets[name].light); } sets[name] = { solid: mesh(solid, [3, 2, 2, 3, 2]), light: mesh(light, [3, 2, 3, 2]) }; solid = []; light = []; }
  function texture(source, mips = true) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); fill(t, source, mips); return t; }
  function fill(t, source, mips = true) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }

  function init(canvas, pictures) {
    gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false }); if (!gl) return false;
    P.solid = program(VS, FS, ["p", "t", "s", "c", "m"]); P.light = program(VL, FL, ["p", "t", "c", "m"]); P.blur = program(VQ, FB, ["p"]); P.tunnel = program(VQ, FT, ["p"]); P.globe = program(VG, FG, ["p"]);
    sets = {}; sets.quad = mesh([-1, -1, 3, -1, -1, 3], [2]); const g = [], nx = 64, ny = 32; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) g.push((x + a) / nx, (y + b) / ny); sets.globe = mesh(g, [2]);
    tex = { atlas: texture(pictures.atlas), panel: texture(pictures.panel), map: texture(pictures.map) }; fbo = null; street(); narrow = null; ok = true; return true;
  }
  function target() {
    if (fbo) { gl.deleteFramebuffer(fbo.ms); gl.deleteFramebuffer(fbo.fb); gl.deleteRenderbuffer(fbo.c); gl.deleteRenderbuffer(fbo.d); gl.deleteTexture(fbo.t); } const { w, h } = size, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const ms = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), fb = gl.createFramebuffer(), t = gl.createTexture();
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); fbo = { ms, fb, c, d, t };
  }
  function resize(w, h, view) {
    if (!ok) return; W = view.W; size = { w: Math.max(2, Math.round(w)), h: Math.max(2, Math.round(h)) }; gl.canvas.width = size.w; gl.canvas.height = size.h; target();
    if (narrow !== view.narrow) { narrow = view.narrow; crossing(); column(); }
  }
  /* the middle of the picture: the vanishing point of the frame is right of it and above it */
  const middle = () => [narrow ? W * 0.5 : W / 2 + (CX - 498), CY];
  function matrix(eye, yaw, pitch) {
    const [mx, my] = middle(), f = FOCAL, near = 1, far = 1100, sx = 2 * f / W, sy = 2 * f / 550, ox = mx / W * 2 - 1, oy = 1 - my / 550 * 2, cy = Math.cos(yaw), siy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const R = [[cy, 0, siy], [siy * sp, cp, -cy * sp], [-siy * cp, sp, cy * cp]], T = R.map((r) => -(r[0] * eye[0] + r[1] * eye[1] + r[2] * eye[2])), A = -(far + near) / (far - near), B = -2 * far * near / (far - near), m = new Float32Array(16);
    for (let c = 0; c < 4; c++) { const r = (i) => (c < 3 ? R[i][c] : T[i]); m[c * 4] = sx * r(0) - ox * r(2); m[c * 4 + 1] = sy * r(1) - oy * r(2); m[c * 4 + 2] = A * r(2) + (c === 3 ? B : 0); m[c * 4 + 3] = -r(2); } return m;
  }
  const pose = (G) => ({ eye: [0, 0, (1 - G.z) * LONG], yaw: G.yaw, pitch: G.pitch });
  /* where a point of the frame is now, in the picture */
  function project(x, y, Z, G) { const c = pose(G), m = matrix(c.eye, c.yaw, c.pitch), p = [wx(x, Z), wy(y, Z), -Z, 1], q = [0, 1, 3].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]); return q[2] > 1 ? [(q[0] / q[2] + 1) * W / 2, (1 - q[1] / q[2]) * 275] : null; }

  function draw(set, m, eye, fog, time) {
    gl.useProgram(P.solid.p); gl.uniformMatrix4fv(P.solid.u.M, false, m); gl.uniform3fv(P.solid.u.eye, eye); gl.uniform3fv(P.solid.u.fog, fog); gl.uniform1f(P.solid.u.shade, 0.74); if (P.solid.u.time) gl.uniform1f(P.solid.u.time, time); gl.disable(gl.BLEND); for (const s of set) { gl.bindVertexArray(s.solid.vao); gl.drawArrays(gl.TRIANGLES, 0, s.solid.n); }
    gl.useProgram(P.light.p); gl.uniformMatrix4fv(P.light.u.M, false, m); gl.uniform1i(P.light.u.atlas, 0); gl.uniform1i(P.light.u.panel, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.panel); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.atlas); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); for (const s of set) { gl.bindVertexArray(s.light.vao); gl.drawArrays(gl.TRIANGLES, 0, s.light.n); } gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function render(G, { calm = false, dim = 1, globe = null } = {}) {
    if (!ok || !fbo) return; const second = G.stage === "road" || G.stage === "net", c = pose(G), m = matrix(c.eye, c.yaw, c.pitch), fog = second ? hex("#1c1518") : hex("#223445").map((v, i) => v + (hex("#14142a")[i] - v) * Math.min(1, (1 - G.z) * 6)), [mx, my] = middle();
    gl.viewport(0, 0, size.w, size.h); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.ms); gl.clearColor(...(second ? hex("#120d10") : fog.map((v) => v * 0.85)), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    draw(G.z > 0.995 ? [sets[second ? "column" : "crossing"]] : [sets[second ? "column" : "crossing"], sets.street], m, c.eye, fog, G.clock);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo.fb); gl.blitFramebuffer(0, 0, size.w, size.h, 0, 0, size.w, size.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(P.blur.p); gl.bindTexture(gl.TEXTURE_2D, fbo.t); gl.uniform1i(P.blur.u.shot, 0); gl.uniform2f(P.blur.u.mid, (mx - Math.tan(G.yaw) * FOCAL) / W, 1 - (my + Math.tan(G.pitch) * FOCAL) / 550); gl.uniform1f(P.blur.u.speed, calm ? 0 : G.v * (0.35 + 0.5 * G.v)); gl.uniform1f(P.blur.u.dim, dim); gl.bindVertexArray(sets.quad.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (globe) ball(globe);
  }
  /* the globe, and the same net of points when it is pulled flat */
  function ball(b) { gl.useProgram(P.globe.p); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, tex.map); gl.uniform1i(P.globe.u.map, 0); gl.uniform2f(P.globe.u.box, W, 550); gl.uniform2f(P.globe.u.at, b.x - W / 2, 275 - b.y); gl.uniform2f(P.globe.u.rad, b.r, b.r); gl.uniform2f(P.globe.u.flatSize, b.w, b.h); gl.uniform1f(P.globe.u.open, b.open); gl.uniform1f(P.globe.u.spin, b.spin); gl.uniform1f(P.globe.u.glow, b.glow); gl.bindVertexArray(sets.globe.vao); gl.drawArrays(gl.TRIANGLES, 0, sets.globe.n); gl.disable(gl.DEPTH_TEST); }
  function tunnel(move, time, lean) { if (!ok) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, size.w, size.h); gl.disable(gl.DEPTH_TEST); gl.useProgram(P.tunnel.p); gl.uniform2f(P.tunnel.u.box, W, 550); gl.uniform1f(P.tunnel.u.move, move); gl.uniform1f(P.tunnel.u.time, time); gl.uniform1f(P.tunnel.u.lean, lean); gl.bindVertexArray(sets.quad.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  const repaint = (canvas) => { if (ok) fill(tex.panel, canvas); };
  window.CITY = { init, resize, render, tunnel, project, repaint, lost: () => { ok = false; }, get ready() { return ok; } };
})();
