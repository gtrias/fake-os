"use strict";
/* The pictures of DOMEWARDEN on a plane of 1920 x 802, the useful part of the film frame. Places of the screen, of the boards and of the
   bars are measured on the frames; the unit of the measurements was a picture 1568 wide, D turns it into the plane. Knows no rules. */
const VIEW = (() => {
  const W = 1920, H = 802, D = W / 1568, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const PART = ["white", "amber", "cyan", "red"], pics = {};
  const load = (name) => pics[name] ??= Object.assign(new Image(), { src: `pictures/${name}.webp` });
  const NEED = { hall: ["house", ...PART, "day"].map((p) => "hall-" + p), tray: ["house", ...PART].map((p) => "tray-" + p), scan: ["scan-red", "scan-green"], link: [0, 1, 2, 3].map((k) => "caller-" + k) };
  const ready = (view) => (NEED[view] ?? []).every((n) => { const i = load(n); return i.complete && i.naturalWidth; });
  const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

  /* ---- the sign: a wide ring that runs into a shaft with two teeth, cut out by hand. Drawn for this page. ---- */
  const SIGN = new Path2D("M -2 -57 C 20 -60 34 -47 32 -31 C 30 -17 18 -8 5 -8 L 6 30 L 24 28 L 25 40 L 6 42 L 7 50 L 31 48 L 32 61 L 7 63 L 7 71 L -8 72 L -9 -9 C -23 -12 -33 -21 -32 -34 C -31 -47 -18 -55 -2 -57 Z M -1 -43 C -11 -42 -17 -37 -17 -31 C -16 -24 -8 -20 1 -21 C 11 -22 17 -27 17 -34 C 16 -41 9 -44 -1 -43 Z");
  function sign(c, x, y, s, fill, glow = 0) { c.save(); c.translate(x, y); c.scale(s, s); if (glow) { c.shadowColor = fill; c.shadowBlur = glow; } c.fillStyle = fill; c.fill(SIGN, "evenodd"); c.restore(); }

  /* ---- rooms ---- */
  function layer(c, name, a) { const i = load(name); if (a > .004 && i.complete && i.naturalWidth) { c.globalAlpha = clamp(a); c.drawImage(i, 0, 0, W, H); } }
  function room(c, view, s) { c.globalCompositeOperation = "lighter"; layer(c, view + "-house", s.house); PART.forEach((p, k) => layer(c, `${view}-${p}`, s.level[k])); if (view === "hall") layer(c, "hall-day", s.day); c.globalAlpha = 1;
    if (view === "tray" && s.key) { const y = 512 - 4 * Math.sin(s.t * 1.3); sign(c, 987 * D, y, .62, "#67f7fe", 26); sign(c, 987 * D, y, .62, "#d9feff"); }
    if (view === "hall" && s.day > .05) { const g = c.createLinearGradient(0, 300, 0, 560); g.addColorStop(0, "#ffe9b000"); g.addColorStop(.4, "#ffe2a8"); g.addColorStop(1, "#ffe9b000"); c.globalAlpha = .10 * s.day; c.fillStyle = g; c.fillRect(1380, 290, 210, 280); }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
  /* the four boards in the hall, to press on them */
  const SPOT = [[[448, 95], [545, 125], [650, 0], [540, 0]], [[545, 125], [630, 152], [745, 0], [655, 0]], [[632, 152], [706, 178], [815, 40], [780, 0], [745, 0]], [[706, 178], [772, 196], [884, 50], [830, 38]]].map((p) => p.map(([x, y]) => [x * D, y * D]));
  const DOOR = [[1172, 242], [1252, 242], [1252, 350], [1172, 350]].map(([x, y]) => [x * D, y * D]);
  const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  function outline(c, p, a) { c.globalAlpha = a; c.strokeStyle = "#fff"; c.lineWidth = 3; c.setLineDash([2, 9]); c.lineCap = "round"; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, Math.max(4, y))); c.closePath(); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }

  /* ---- the grey screen: corners measured, the frame a little crooked as in the film ---- */
  let grain;
  function screen(c, s) {
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    for (const [a, b, e, f] of [[33, 156, 37, 160], [1435, 1553, 1436, 1558]]) { const g = c.createLinearGradient(a * D, 0, b * D, 0); g.addColorStop(0, "#5a5956"); g.addColorStop(.5, "#66645f"); g.addColorStop(1, "#5d5c59"); c.fillStyle = g; c.beginPath(); c.moveTo(a * D, 0); c.quadraticCurveTo((a - 5) * D, H * .45, e * D, H); c.lineTo(f * D, H); c.quadraticCurveTo((b - 6) * D, H * .45, b * D, 0); c.fill(); }
    let g = c.createLinearGradient(0, 0, 33 * D, 0); g.addColorStop(0, "#1b1920"); g.addColorStop(1, "#0c0a0f"); c.fillStyle = g; c.fillRect(0, 0, 32 * D, H); c.fillRect(1559 * D, 0, 20, H);
    c.globalAlpha = s.lit; const Q = [[425, 154], [1156, 160], [1155, 506], [429, 508]], I = [[437, 163], [1147, 168], [1147, 498], [438, 497]], path = (q) => { c.beginPath(); c.moveTo(q[0][0] * D, q[0][1] * D); c.quadraticCurveTo(790 * D, (q[0][1] - 3) * D, q[1][0] * D, q[1][1] * D); c.lineTo(q[2][0] * D, q[2][1] * D); c.quadraticCurveTo(790 * D, (q[3][1] + 4) * D, q[3][0] * D, q[3][1] * D); c.closePath(); };
    g = c.createLinearGradient(425 * D, 0, 1156 * D, 60); [[0, "#8b8a88"], [.12, "#4c4a48"], [.22, "#8d8b88"], [.42, "#7a7876"], [.52, "#918f8d"], [.66, "#56555a"], [.82, "#3b3a40"], [1, "#6d6d72"]].forEach(([k, q]) => g.addColorStop(k, q)); path(Q); c.fillStyle = g; c.fill();
    g = c.createLinearGradient(437 * D, 163 * D, 1000 * D, 420 * D); g.addColorStop(0, "#353d40"); g.addColorStop(.55, "#33363a"); g.addColorStop(1, "#323337"); path(I); c.fillStyle = g; c.fill();
    if (!grain) { grain = document.createElement("canvas"); grain.width = grain.height = 160; const x = grain.getContext("2d"), d = x.createImageData(160, 160); for (let i = 0; i < 25600; i++) { const v = rand(i) * 255; d.data.set([v, v, v, 9], i * 4); } x.putImageData(d, 0, 0); } c.fillStyle = c.createPattern(grain, "repeat"); c.fill();
    c.fillStyle = "#121316"; for (const [x, y] of [[598, 315], [644, 371], [886, 219], [612, 352], [720, 191], [521, 268], [1062, 262]]) c.fillRect(x * D, y * D, 2.5, 2.5);
    if (s.sign > 0) { c.globalAlpha = s.lit * s.sign; sign(c, 798 * D, 296 * D * .985, 1.06, "#64797c"); } c.globalAlpha = 1;
  }

  /* ---- a board: 5 x 5 modules of 25 bulbs around a square with rings, in units of 100 a module ---- */
  const INK = [
    { bulb: ["#fffdf6", "#f4ead9", "#8c8478"], bg: ["#b9dcf2", "#86b9e2"], disc: "#c3d5df", ring: "#e4f6ff", line: "#ffffff", eye: ["#fffef8", "#e9e6da"] },
    { bulb: ["#fff3c8", "#fdba4e", "#7c4a0c"], bg: ["#2c2509", "#1a1405"], disc: "#544511", ring: "#c9962a", line: "#ffe08a", eye: ["#fff2b8", "#e79a22"] },
    { bulb: ["#ffe9c4", "#d99a5c", "#5f3a18"], bg: ["#07261c", "#031610"], disc: "#11745f", ring: "#39faec", line: "#d2fff6", eye: ["#fbffe2", "#c9c05a"] },
    { bulb: ["#ffd9c0", "#ee6338", "#5f170a"], bg: ["#300b07", "#190504"], disc: "#671a10", ring: "#e2503a", line: "#ffd9c4", eye: ["#ffe9b8", "#ff8a2a"] },
  ];
  const BAND = [57, 79, 101, 123, 145];
  /* the four drawings, around the round lamp in the middle: a bird, a flower, a fish, a house */
  const DRAW = [
    "M-58 6C-80-34-112-70-142-76C-132-48-128-34-134-20C-122-18-118-8-122 4C-108 4-100 14-100 26C-86 22-70 22-56 18M58-6C76-52 104-92 134-104C130-74 134-60 140-46C126-40 124-30 128-18C114-16 108-4 110 10C94 8 76 12 58 14M-16-56C-22-84-14-112 8-120C28-126 44-114 44-98L68-88L42-82C38-70 28-62 22-54M16-101L17-100M-24 54C-30 84-46 116-62 134L-32 126L-14 142L-4 116C4 96 12 76 14 58M36 50L52 92L40 104M52 92L66 100M52 92L52 110",
    "M0-58C-26-84-24-116 0-138C24-116 26-84 0-58M50-30C62-66 92-84 124-82C122-50 96-26 58-14M58 14C92 10 122 28 132 58C102 68 72 56 48 34M-50-30C-62-66-92-84-124-82C-122-50-96-26-58-14M-58 14C-92 10-122 28-132 58C-102 68-72 56-48 34M4 58C10 84 8 112 0 144M6 102C26 82 54 78 82 92C66 114 36 120 5 116M4 126C-16 100-42 92-72 104C-58 126-28 134 2 134",
    "M-138 10C-112-46-60-84 4-84C52-84 84-58 104-26L142-66C134-30 134 26 144 62L104 24C84 58 48 82 0 82C-60 82-112 54-138 10M-138 10L-112 16M-36-80C-14-112 24-126 52-118C44-104 44-92 50-76M-10 82C0 104 20 116 42 114C36 102 36 92 40 78M66-34C82-14 82 14 66 34M88-24C98-8 98 10 88 24M-98-34C-84-12-84 22-96 40M-130 118C-104 100-84 100-62 118C-40 136-20 136 2 120M62 128C84 112 104 114 122 124",
    "M-142-18L0-138L62-86L62-122L86-122L86-66L142-18M-104-48L-104 104L104 104L104-48M-104 104L-142 104M104 104L144 104M-60 104L-60 62M-24 104L-24 66M-60 74L-24 74M30 60L30 86L82 86L82 40M56 86L56 62M74-134C68-142 80-144 88-140M-42 104C-50 118-68 130-90 140M-34 104C-34 120-40 134-50 146M-82-28L-58-28M-82-8L-60-8M60-28L82-28M60-8L82-8",
  ].map((d) => new Path2D(d));
  const cache = {};
  function sprite(k, i) { return cache["b" + k + i] ??= (() => { const e = document.createElement("canvas"); e.width = e.height = 28; const c = e.getContext("2d"), [hot, mid, low] = INK[k].bulb, g = c.createRadialGradient(12.5, 11, 1, 14, 14, 13); g.addColorStop(0, hot); g.addColorStop(.5, mid); g.addColorStop(.92, low); g.addColorStop(1, low + "00"); c.fillStyle = g; c.beginPath(); c.arc(14, 14, 13, 0, TAU); c.fill(); if (!i) { c.globalCompositeOperation = "source-atop"; c.fillStyle = "#0a0806b8"; c.fillRect(0, 0, 28, 28); } return e; })(); }
  function rings(k) { return cache["r" + k] ??= (() => { /* rings, pairs of spokes and the drawing, on two sheets of 640 for a square of 320 */
    const mk = () => { const e = document.createElement("canvas"); e.width = e.height = 640; const c = e.getContext("2d"); c.translate(320, 320); c.scale(2, 2); return [e, c]; }, [a, x] = mk(), [b, y] = mk(), ink = INK[k];
    x.strokeStyle = ink.ring; x.lineWidth = 3.5; for (let r = 101; r < 146; r += 8.8) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } x.lineWidth = 2.4; for (let i = 0; i < 12; i++) { const t = (i + .5) * TAU / 12; for (const o of [-3.5, 3.5]) { x.beginPath(); x.moveTo(Math.cos(t) * 92 - Math.sin(t) * o, Math.sin(t) * 92 + Math.cos(t) * o); x.lineTo(Math.cos(t) * 158 - Math.sin(t) * o, Math.sin(t) * 158 + Math.cos(t) * o); x.stroke(); } }
    y.lineCap = y.lineJoin = "round"; y.strokeStyle = k ? "#000000a0" : "#24506ec0"; y.lineWidth = 11; y.stroke(DRAW[k]); y.shadowColor = ink.line; y.shadowBlur = 8; y.strokeStyle = ink.line; y.lineWidth = 5.6; y.stroke(DRAW[k]); return [a, b]; })(); }
  /* where the two boards of the film frame stand: right and down for one unit, and the corner at the top left */
  const SLOT = { left: [1.09, -.055, .207, 1.13, 164.5, -118], right: [1.30, -.075, .11, 1.28, 945, -225] };
  function board(c, slot, k, b) { /* b: turn[4] in twelfths, sel, lamps(col,row) 0..1, spin, eye 0..1, drawing 0..1 */
    const ink = INK[k]; c.save(); c.scale(D, D); c.transform(...SLOT[slot]);
    c.fillStyle = "#0b0a08"; c.fillRect(-3, -3, 506, 506);
    for (let my = 0; my < 5; my++) for (let mx = 0; mx < 5; mx++) { if (my > 0 && my < 4 && mx > 0 && mx < 4) continue; for (let i = 0; i < 25; i++) { const px = mx * 100 + 6 + (i % 5 + .5) * 17.8, row = i / 5 | 0, py = my * 100 + 6 + (row + .5) * 17.8, l = b.lamps(mx, my * 5 + row, mx * 5 + i % 5); if (l < 1) { c.globalAlpha = 1; c.drawImage(sprite(k, 0), px - 9.7, py - 9.4, 19.4, 18.8); } if (l > 0) { c.globalAlpha = Math.min(1, l); c.drawImage(sprite(k, 1), px - 10, py - 9.7, 20, 19.4); } } }
    c.globalAlpha = 1; c.beginPath(); c.rect(98, 98, 304, 304); c.clip(); let g = c.createLinearGradient(98, 98, 360, 402); g.addColorStop(0, ink.bg[0]); g.addColorStop(1, ink.bg[1]); c.fillStyle = g; c.fillRect(98, 98, 304, 304);
    c.translate(250, 250); c.fillStyle = ink.disc; c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.fill(); const [a, pic] = rings(k);
    for (let r = 0; r < 4; r++) { c.save(); c.beginPath(); const out = r === 3 ? 230 : BAND[r + 1], q = b.turn[r] * TAU / 12 + b.spin * (r % 2 ? -1 : 1) * (1 + r * .4); c.arc(0, 0, out, 0, TAU); c.arc(0, 0, BAND[r], 0, TAU, true); c.clip(); c.rotate(q); c.globalAlpha = b.drawing > 0 ? .62 : 1; c.drawImage(a, -160, -160, 320, 320); if (b.drawing > 0) { c.globalAlpha = b.drawing; c.drawImage(pic, -160, -160, 320, 320); } c.restore(); }
    if (b.drawing > 0) for (const r of [1, 2, 3]) { c.strokeStyle = ink.ring; c.globalAlpha = .55; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, BAND[r], 0, TAU); c.stroke(); } c.globalAlpha = 1;
    if (b.sel >= 0) { c.strokeStyle = k ? "#fff" : "#07324d"; c.lineWidth = 3; c.setLineDash([1, 7]); c.lineCap = "round"; for (const r of [BAND[b.sel] + 1, BAND[b.sel + 1] - 1]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.setLineDash([]); }
    c.fillStyle = "#070605"; c.beginPath(); c.arc(0, 0, 55, 0, TAU); c.fill(); g = c.createRadialGradient(-6, -8, 3, 0, 0, 42); g.addColorStop(0, ink.eye[0]); g.addColorStop(.6, ink.eye[0]); g.addColorStop(1, ink.eye[1]); c.globalAlpha = .35 + .65 * b.eye; c.fillStyle = g; c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.fill();
    c.strokeStyle = ink.eye[1]; c.lineWidth = 1.4; c.globalAlpha *= .8; for (let i = 0; i < 26; i++) { const t = i * 2.4 + k, r = 6 + i * 1.25; c.beginPath(); c.arc(Math.cos(t) * r, Math.sin(t) * r, 7, t + 1, t + 3.2); c.stroke(); } c.restore();
  }
  function wall(c, light) { /* what stands around the boards: dark posts, black floor with small lights */
    c.fillStyle = "#060605"; c.fillRect(-900, -900, 3800, 2600); const strip = (p, f) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x * D, y * D)); c.fill(); };
    strip([[60, -400], [810, -400], [872, 440], [232, 520], [200, 420], [112, 0]], "#24221f"); strip([[800, -400], [835, 0], [886, 400], [985, 425], [935, -20], [895, -400]], "#35312b"); strip([[886, 400], [985, 425], [1700, 385], [1700, 400], [985, 446], [868, 460], [240, 520], [225, 500]], "#141210");
    const edge = (a, b, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(a[0] * D, a[1] * D); for (const p of b) c.lineTo(p[0] * D, p[1] * D); c.stroke(); }; edge([48, -400], [[106, 0], [214, 500], [212, 900]], 7, "#4c4b4c"); edge([88, 60], [[160, 380]], 3, "#66656a"); edge([192, 515], [[186, 900]], 9, "#3c3c40"); edge([760, -400], [[798, 0], [886, 400]], 3, "#4a4743");
    for (let i = 0; i < 26; i++) { const x = (300 + rand(i) * 1250) * D, y = (530 + rand(i + 40) * 110) * D; c.fillStyle = i % 3 ? "#7a5540" : "#4c6358"; c.globalAlpha = .55 * light; c.fillRect(x, y, 6 + 16 * rand(i + 80), 2.5); } c.globalAlpha = 1; }
  function sparks(c, list) { c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (const p of list) { c.globalAlpha = clamp(p.life * 1.6); c.strokeStyle = p.life > .55 ? "#fff" : p.warm ? "#ffb070" : "#bfe6ff"; c.lineWidth = p.w; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
  function flash(c, x, y, a) { if (a <= 0) return; c.globalCompositeOperation = "lighter"; let g = c.createRadialGradient(x, y, 0, x, y, 1100); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.14, `rgba(214,240,255,${a * .8})`); g.addColorStop(.45, `rgba(90,110,235,${a * .42})`); g.addColorStop(1, "rgba(20,20,90,0)"); c.fillStyle = g; c.fillRect(-900, -900, 3800, 2600); g = c.createLinearGradient(0, y - 26, 0, y + 26); g.addColorStop(0, "rgba(120,150,255,0)"); g.addColorStop(.5, `rgba(214,226,255,${a * .8})`); g.addColorStop(1, "rgba(120,150,255,0)"); c.fillStyle = g; c.fillRect(-900, y - 26, 3800, 52); c.globalCompositeOperation = "source-over"; }

  /* ---- the light that reads: red with bars from the side, then the face in green. Measured on 480 x 270, so provisional ---- */
  const w9 = (f) => 247 + f * 1426; /* a place across the 16:9 frame, on the plane */
  function scan(c, s) {
    c.fillStyle = "#050306"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
    if (s.green < 1) { c.globalAlpha = 1 - s.green; const i = load("scan-red"); if (i.complete && i.naturalWidth) c.drawImage(i, w9(.40) - 382, -118, 1300, 1042);
      const bar = (f, w, r, ink, dash) => { const x = w9(f) + s.sweep; c.fillStyle = ink; c.fillRect(x, 0, w, H); if (dash) { c.globalCompositeOperation = "source-over"; c.fillStyle = "#070204"; for (let y = -30 + (s.sweep * r) % 28; y < H; y += 28) c.fillRect(x + (dash > 1 ? w * .22 : 0), y, w * (dash > 1 ? .78 : .45), 13); c.globalCompositeOperation = "lighter"; } };
      const deep = c.createLinearGradient(0, 0, 0, H); deep.addColorStop(0, "#8d1512"); deep.addColorStop(.6, "#64100f"); deep.addColorStop(1, "#2c0709"); const live = c.createLinearGradient(0, 0, 0, H); live.addColorStop(0, "#e0251c"); live.addColorStop(.5, "#c01815"); live.addColorStop(1, "#4d0b0b");
      c.globalAlpha = .72 * (1 - s.green); bar(.171, 34, 1, live, 1); bar(.232, 72, .6, deep, 2); bar(.391, 8, 1, live, 0); c.globalAlpha *= .75; bar(.690, 62, .5, deep, 2); bar(.818, 34, 1, live, 1); c.globalAlpha = .10 * (1 - s.green); const g = c.createLinearGradient(w9(.1), 0, w9(.7), 0); g.addColorStop(0, "#d11a1600"); g.addColorStop(.5, "#d11a16"); g.addColorStop(1, "#d11a1600"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (s.green > 0) { c.globalAlpha = s.green; const i = load("scan-green"); c.save(); c.translate(w9(.50) + 8 * Math.sin(s.t * .5), 430); c.rotate(.09 + .012 * Math.sin(s.t * .7)); if (i.complete && i.naturalWidth) c.drawImage(i, -478 * .98, -392, 980, 786); c.restore(); }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }

  /* ---- the booth: a cloud of threads that becomes a person in 3.7 s. Measured on 480 x 270, so provisional ---- */
  const FEET = 775, TALL = 720; let threads;
  function target(k) { return cache["t" + k] ??= (() => { const i = load("caller-" + k), e = document.createElement("canvas"); e.width = 100; e.height = 180; const c = e.getContext("2d", { willReadFrequently: true }); c.drawImage(i, 0, 0, 100, 180); const d = c.getImageData(0, 0, 100, 180).data, p = []; for (let y = 0; y < 180; y++) for (let x = 0; x < 100; x++) if (d[(y * 100 + x) * 4 + 3] > 120) p.push([(x - 50) * TALL / 180, FEET - TALL + y * TALL / 180]); return p; })(); }
  function link(c, s) {
    const x0 = w9(-.13), x1 = w9(.335); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); let g = c.createLinearGradient(0, 0, x0, 0); g.addColorStop(0, "#31475a"); g.addColorStop(1, "#3f586c"); c.fillStyle = g; c.fillRect(0, 0, x0 - 14, H); c.fillStyle = "#6f9cc4"; c.fillRect(x0 - 14, 0, 10, H);
    const solid = ease((s.p - .80) / .2); if (solid > 0) { c.globalAlpha = solid; g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1c282c"); g.addColorStop(1, "#131a1c"); c.fillStyle = g; c.fillRect(x0 + 30, 70, w9(.247) - x0 - 30, 715); c.fillStyle = "#0b0808"; c.fillRect(w9(.247), 60, x1 - w9(.247), 735); c.globalAlpha = 1; }
    const cx = w9(.127);
    if (s.p > 0) { const k = s.who, i = load("caller-" + k), body = ease((s.p - .70) / .28), gather = ease((s.p - .16) / .56);
      if (body > 0 && i.complete && i.naturalWidth) { const w = TALL * 400 / 720; if (body > .5) { c.globalAlpha = (body - .5) * .8; c.filter = "brightness(0)"; c.drawImage(i, cx - w / 2 - 62, FEET - TALL + 26, w, TALL - 20); c.filter = "none"; } c.globalAlpha = body; c.drawImage(i, cx - w / 2, FEET - TALL, w, TALL); }
      if (s.p < 1 && i.complete && i.naturalWidth) { const to = target(k); threads ??= Array.from({ length: 1500 }, (_, n) => { const a = rand(n) * TAU, r = Math.sqrt(rand(n + 700)); return { a, r, s: rand(n + 1400), l: rand(n + 2100) }; });
        const main = c, soft = cache.soft ??= Object.assign(document.createElement("canvas"), { width: 300, height: 267 }); c = soft.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 300, 267); c.setTransform(1 / 3, 0, 0, 1 / 3, (450 - cx) / 3, 0);
        c.globalCompositeOperation = "lighter"; c.lineCap = "round"; threads.forEach((q, n) => { const tt = s.t * (.5 + q.s) + n, X = cx - 6 + Math.cos(q.a) * q.r * 235 * (1 + .1 * Math.sin(tt)), Y = 415 + Math.sin(q.a) * q.r * 365 + 14 * Math.cos(tt), [ax, ay] = to[(rand(n + 5000) * to.length) | 0], x = X + (cx + ax - X) * gather, y = Y + (ay - Y) * gather, h = (Y - 50) / 730, wob = (1 - gather * .7), side = Math.cos(q.a) * q.r;
          const ink = h < .34 + .2 * side ? (q.s < .8 ? "#8fc8f2" : "#f29aa4") : h < .70 ? (q.s < .52 - side * .3 ? "#f0707c" : "#a9d6f6") : (q.s < .6 ? "#3f8a70" : q.s < .8 ? "#5f8fc4" : "#e0666e"); c.strokeStyle = ink; c.globalAlpha = (1 - body * .97) * (.20 + .34 * q.l); c.lineWidth = 2.6 + 4.2 * q.l * wob; const L = (12 + 52 * q.l) * (.35 + .65 * wob), t = Math.sin(X * .011 + s.t * .5) * 1.6 + Math.cos(Y * .013) * 1.5 + q.s * .7; c.beginPath(); c.moveTo(x - Math.cos(t) * L / 2, y - Math.sin(t) * L / 2); c.quadraticCurveTo(x + Math.sin(t) * L * .16, y - Math.cos(t) * L * .16, x + Math.cos(t + .5) * L / 2, y + Math.sin(t + .5) * L / 2); c.stroke(); });
        for (const [dx, dy, r, ink] of [[-10, -170, 250, "120,180,235"], [40, -40, 200, "120,180,235"], [-90, 0, 210, "240,96,110"], [40, 110, 170, "240,96,110"], [0, 250, 200, "50,120,96"]]) { const yy = 415 + dy * (1 - .15 * gather), rr = r * (1 - .55 * gather); g = c.createRadialGradient(cx + dx * (1 - gather), yy, 0, cx + dx * (1 - gather), yy, rr); g.addColorStop(0, `rgba(${ink},${.40 * (1 - body)})`); g.addColorStop(1, `rgba(${ink},0)`); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(cx - 450, 0, 900, H); }
        c = main; c.globalCompositeOperation = "lighter"; c.globalAlpha = 1; c.imageSmoothingQuality = "high"; c.save(); c.beginPath(); c.rect(x0, 0, x1 - x0, H - 20); c.clip(); c.drawImage(soft, cx - 450, 0, 900, 801); c.restore();
        c.globalCompositeOperation = "source-over"; } c.globalAlpha = 1; }
    /* wall, lit edge, lattice */
    g = c.createLinearGradient(x1, 0, w9(.72), 0); g.addColorStop(0, "#5a8ab4"); g.addColorStop(.17, "#4a6d8a"); g.addColorStop(.18, "#3a5468"); g.addColorStop(.65, "#46627a"); g.addColorStop(1, "#33495b"); c.fillStyle = g; c.fillRect(x1, 0, w9(.722) - x1, H); g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5d90bc30"); g.addColorStop(1, "#0a141c80"); c.fillStyle = g; c.fillRect(x1, 0, w9(.722) - x1, H); c.fillStyle = "#a7c9e4"; c.fillRect(x1 - 3, 0, 6, H - 38); c.fillStyle = "#8fb4d2"; c.fillRect(x0, H - 20, x1 - x0, 5); c.fillStyle = "#2f4454"; c.fillRect(x0 - 14, H - 15, x1 - x0 + 14, 15);
    const lx = w9(.722); c.fillStyle = "#10151a"; c.fillRect(lx, 0, W - lx, H); const P = 38.4; for (let j = 0; j * P < H; j++) for (let i = 0; lx + 10 + i * P < W; i++) { const y = j * P + 5, low = y > 395; if (y > 372 && y < 410) continue; c.fillStyle = low ? "#2b4158" : `hsl(210 ${46 + 14 * rand(i + j * 7)}% ${76 + 11 * rand(i * 9 + j)}%)`; c.fillRect(lx + 10 + i * P, y, P - 9, P - 9); } c.fillStyle = "#3a4238"; c.fillRect(lx, 385, W - lx, 14);
  }
  return { W, H, D, PART, NEED, load, ready, room, SPOT, DOOR, inside, outline, screen, board, wall, sparks, flash, SLOT, BAND, scan, link, clamp, ease, rand };
})();
