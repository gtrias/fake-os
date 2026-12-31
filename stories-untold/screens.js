"use strict";
/* What each glass shows, drawn flat; view.js bends it. The television is measured in cells of its letters:
   a cell is 30 px wide and a line 50 px high, and (0, 0) is where the text of the place begins. */
(() => {
const { poly, path, lin, rad, rect, round, disc, label, seeded } = ROOMS.tools, { write } = FONT, { wrap } = SLACK;
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); };
const X = (u) => (u + 1.5) * 30, Y = (v) => (v + 2.2) * 50;
const INK = { ground: "#39302e", text: "#f6efa0", bar: "#f2d955", onBar: "#48261d", rule: "#fae85c", strip: "#515654", input: "#e8eae2", red: "#e0604a", cyan: "#44d9e2", yellow: "#eada4f", brick: "#e86840" };

/* Letters with the coloured shadow of a bad cable: red to the right of yellow, blue-green to the right of white. */
function print(g, text, u, v, color = INK.text, ghost = "168,34,14") {
  for (const [d, a] of [[15, .22], [11, .4], [6, .75]]) { g.strokeStyle = `rgba(${ghost},${a})`; write(g, text, X(u) + d, Y(v), { weight: 1.4 }); }
  g.strokeStyle = color; write(g, text, X(u), Y(v), { weight: 1.42 });
}
/* s: { place, reply, input, wait, caret, shake, figure } */
function story(g, s) {
  rect(g, 0, 0, 1440, 1100, INK.ground);
  if (s.figure) { // somebody behind the visitor, in the glass
    g.save(); g.globalAlpha = s.figure; const body = lin(g, 0, 150, 0, 1000, "rgba(120,150,150,.30)", "rgba(80,110,112,.2)", "rgba(60,80,84,0)"); g.shadowColor = "rgba(120,150,150,.35)"; g.shadowBlur = 40;
    path(g, "M930 240 Q930 150 1010 150 Q1090 150 1090 240 Q1090 330 1050 372 Q1060 410 1130 440 Q1230 480 1250 640 L1270 1100 L750 1100 L770 640 Q790 480 890 440 Q960 410 970 372 Q930 330 930 240 Z", body); g.restore();
  }
  rect(g, X(0), Y(-1.45), 1339, 48, INK.bar); g.strokeStyle = INK.onBar; write(g, "SLACK WATER   by  EBBTIDE", X(22.3 - 23 * .4), Y(-1.24), { dot: 4, weight: .95 });
  wrap(s.place).slice(0, 11).forEach((l, i) => {
    const wave = s.shake && i < 3 ? Math.sin(i * 9.1 + s.shake * 40) * s.shake : 0;
    if (wave) { rect(g, X(0), Y(i) + 8, 1339, 30, `rgba(170,40,20,${Math.abs(wave) * .28})`); print(g, l, wave * .5, i, "rgba(246,239,160,.6)"); }
    print(g, l, wave * -.25, i);
  });
  for (const [v, h] of [[11.23, 13], [16.11, 15]]) { rect(g, X(0) + 5, Y(v) - h / 2, 1339, h, "rgba(170,60,20,.7)"); rect(g, X(0), Y(v) - h / 2, 1339, h, INK.rule); }
  s.reply.forEach((l, i) => print(g, l, 0, 11.62 + i));
  rect(g, X(-.05), Y(16.58), 1340, 75, INK.strip);
  if (s.wait) print(g, ":<< WAIT >>", -.05, 17, INK.input, "20,110,130");
  else { const t = `:${s.input}`.slice(-43); print(g, t, -.05, 17, INK.input, "20,110,130"); if (s.caret) rect(g, X(-.05 + t.length) + 2, Y(16.86), 5, 52, INK.input); }
}

/* ---- the tape ---- */
const PW = 240, PH = 176;
/* The title picture: a waiting room on stilts, its window lit, a bell, a jetty, and one small light on the water.
   Two inks per dot; colour comes in blocks of eight dots, as on the machines of the time. */
function picture() {
  const g = sheet(PW, PH), r = seeded(11); rect(g, 0, 0, PW, PH, "#fff");
  const fog = lin(g, 0, 0, 0, 100, "#8c8c8c", "#d8d8d8", "#ffffff"); rect(g, 0, 0, PW, 100, fog);
  rect(g, 0, 92, PW, 84, lin(g, 0, 92, 0, 130, "#bdbdbd", "#4a4a4a", "#000")); for (let i = 0; i < 70; i++) rect(g, r() * 240, 93 + r() * 36, 6 + r() * 30, 1, r() > .5 ? "#fff" : "#000");
  disc(g, 43, 74, 13, rad(g, 43, 74, 13, "#fff", "#fff", "rgba(255,255,255,0)")); rect(g, 41, 74, 4, 4, "#000"); path(g, "M22 91 L30 84 L58 84 L66 91 Z", "#000"); rect(g, 40, 76, 7, 9, "#000"); for (let i = 0; i < 6; i++) rect(g, 34 + (i % 2) * 4, 94 + i * 5, 14 - i, 1, "#fff");
  // the building
  poly(g, [[104, 40], [168, 8], [238, 34], [238, 44], [168, 19], [104, 50]], "#000"); poly(g, [[112, 48], [168, 21], [168, 112], [112, 100]], "#777"); poly(g, [[168, 21], [234, 45], [234, 108], [168, 112]], "#2a2a2a");
  for (let y = 26; y < 112; y += 6) { path(g, `M112 ${48 + (y - 26) * .62} L168 ${y}`, null, "#000", 1.2); path(g, `M168 ${y} L234 ${45 + (y - 26) * .74}`, null, "#8a8a8a", 1.1); }
  poly(g, [[182, 46], [218, 56], [218, 84], [182, 82]], "#000"); poly(g, [[185, 50], [215, 58], [215, 81], [185, 79]], "#fff"); path(g, "M200 54 L200 81 M185 65 L215 69", null, "#000", 2); disc(g, 192, 74, 3, "#000"); // window
  poly(g, [[126, 62], [148, 54], [148, 107], [126, 102]], "#000"); path(g, "M130 66 L144 61 L144 80 L130 81 Z", "#999"); rect(g, 205, 12, 9, 22, "#000"); rect(g, 203, 10, 13, 4, "#000"); path(g, "M210 9 q8 -5 4 -9", null, "#555", 3);
  // jetty, stilts, bell
  poly(g, [[76, 104], [168, 112], [240, 108], [240, 116], [168, 121], [70, 111]], "#000"); for (let x = 82; x < 236; x += 17) rect(g, x, 112, 4, 26, "#000"); for (let i = 0; i < 12; i++) rect(g, 78 + i * 13, 107 + (i < 8 ? i * .8 : 0), 1, 4, "#fff");
  rect(g, 87, 62, 4, 46, "#000"); rect(g, 80, 60, 18, 3, "#000"); path(g, "M80 78 Q80 66 85 65 Q90 66 90 78 L92 80 L78 80 Z", "#000"); rect(g, 84, 80, 2, 12, "#000");
  // the name
  rect(g, 0, 130, PW, 46, "#000"); for (let i = 0; i < 90; i++) rect(g, r() * 240, 122 + r() * 12, 2 + r() * 10, 1, "#000");
  g.strokeStyle = "#fff"; write(g, "SLACK WATER", 11, 135, { dot: 3.3, weight: 1.35 }); write(g, "a game for one light", 60, 164, { dot: 1, weight: 1.05 });
  const d = g.getImageData(0, 0, PW, PH).data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], ink = new Uint8Array(PW * PH);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) ink[y * PW + x] = d[(y * PW + x) * 4] > (B[(y % 4) * 4 + x % 4] + .5) * 14 + 12 ? 0 : 1;
  /* colour of the paper and of the ink, for each block of 8 x 8 */
  const block = (bx, by) => { const x = bx * 8, y = by * 8; if (y >= 128) return by < 20 ? ["#f4f1e6", "#241c1c"] : [INK.yellow, "#241c1c"]; if (x >= 176 && x < 224 && y >= 40 && y < 88) return [INK.yellow, "#241c1c"]; if (x >= 104 && y > 24 && y < 104) return [INK.red, "#241c1c"]; if (x >= 32 && x < 56 && y >= 56 && y < 128) return [INK.yellow, "#241c1c"]; if (y >= 96) return [INK.cyan, "#241c1c"]; return ["#f4f1e6", "#241c1c"]; };
  return { ink, block };
}
let pic;
const pixel = sheet(PW, PH);
/* lines: how many rows have come (every other one first); full: rows filled in; colour: blocks coloured; broken: 0..1 */
function drawPicture(g, { lines = 0, full = 0, colour = 0, broken = false }) {
  pic ??= picture(); const { ink, block } = pic, im = pixel.createImageData(PW, PH), hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const r = seeded(77), slip = Array.from({ length: 44 }, (_, i) => ((r() > .55) === (i > 24) || r() > .8 ? Math.floor((r() - .5) * (i > 24 ? 90 : 26)) : 0));
  for (let y = 0; y < PH; y++) {
    if (!(y < full || (y < lines && y % 2 === 0))) continue;
    for (let x = 0; x < PW; x++) {
      let sx = x, sy = y; if (broken) { sy = y < 96 ? PH - 1 - y : (y * 7) % PH; sx = (x + slip[y >> 2] + PW) % PW; }
      const on = ink[sy * PW + sx], [paper, dark] = (y >> 3) * 30 + (x >> 3) < colour && !broken ? block(sx >> 3, sy >> 3) : ["#efece4", "#2a2120"], q = hex(on ? dark : paper), i = (y * PW + x) * 4;
      im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255;
    }
  }
  pixel.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(pixel.canvas, X(3.5), Y(.36), 1146, 838); g.imageSmoothingEnabled = true;
}
/* Stripes of the border, as on the frames: how high a pair of bands is, in lines, and the share of the first one. */
const BANDS = { red: [.67, .36, INK.red, "#f2f2ec", "#8fe4ea"], wide: [1.9, .5, INK.yellow, INK.cyan], brick: [1.5, .72, INK.brick, "#3a1410"], plain: [9, 1, "#c9d6d4", "#c9d6d4"] };
/* s: { bands, drift, lines, full, colour, broken, scrawl } */
function tape(g, s) {
  const [high, part, a, b, c] = BANDS[s.bands]; rect(g, 0, 0, 1440, 1100, b);
  for (let y = -high * 50 + (s.drift * high * 50) % (high * 50); y < 1100; y += high * 50) { if (c) rect(g, 0, y + high * 50 * .62, 1440, high * 50 * .24, c); rect(g, 0, y, 1440, high * 50 * part, a); }
  rect(g, X(1.95), Y(-.3), 1237, 901, "#2c2322"); drawPicture(g, s);
  if (s.scrawl) { // somebody has written over it
    g.save(); g.beginPath(); g.rect(X(3.5), Y(.36), 1146, 838); g.clip(); g.lineCap = g.lineJoin = "round"; const r = seeded(4);
    const words = ["ONE", "LIGHT", "ONE", "ONLY ONE", "LIGHT", "ONE", "ONE LIGHT"]; for (let i = 0; i < Math.round(s.scrawl * 22); i++) { const x = X(2 + r() * 34), y = Y(r() * 15), k = 9 + r() * 12; g.save(); g.translate(x, y); g.rotate((r() - .5) * .7); g.transform(1, 0, -.25, 1, 0, 0); for (const [col, w] of [["#1f1716", 2.9], ["#efece4", 1.5]]) { g.strokeStyle = col; write(g, words[i % 7], 0, 0, { dot: k, weight: w }); } g.restore(); } g.restore();
  }
}
const white = (g) => rect(g, 0, 0, 1440, 1100, "#f3f5f4"), dead = (g) => rect(g, 0, 0, 1440, 1100, "#1b1415");
/* the picture closing to a line and a dot: t from 0 to 1 */
function closing(g, t) { dead(g); const a = Math.max(0, 1 - t * 3), w = 1440 * Math.max(.004, t < .35 ? 1 : 1 - (t - .35) * 2.4), h = Math.max(6, 1100 * a * a); if (t < .95) { g.shadowColor = "#cfe"; g.shadowBlur = 40; rect(g, 720 - w / 2, 550 - h / 2, w, h, "#e9f2ee"); g.shadowBlur = 0; } }

/* ---- figures of clocks and panels ---- */
const SEG = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"], EXTRA = { A: "abcefg", M: "abcefm", F: "aefg", U: "bcdef", S: "afgcd", B: "abcdefg", L: "def", C: "adef", W: "bcdefw", E: "adefg", R: "abcefgr", "-": "g", " ": "" };
function figures(g, text, x, y, h, color, { w = h * .5, gap = h * .2, weight = h * .13, slant = -.12 } = {}) {
  g.save(); g.transform(1, 0, slant, 1, x - slant * (y + h), 0); g.strokeStyle = g.fillStyle = color; g.lineWidth = weight; g.lineCap = "butt"; let at = 0; const e = weight * .62, m = y + h / 2, b = y + h;
  for (const ch of text) {
    if (ch === ":") { rect(g, at + w * .1, y + h * .27, weight, weight, color); rect(g, at + w * .1, y + h * .66, weight, weight, color); at += w * .35 + gap; continue; }
    if (ch === ".") { rect(g, at - gap * .7, b - weight, weight, weight, color); continue; }
    const on = SEG[ch] ?? EXTRA[ch] ?? "g", L = at, R = at + w; g.beginPath();
    const s = { a: [L + e, y, R - e, y], b: [R, y + e, R, m - e], c: [R, m + e, R, b - e], d: [L + e, b, R - e, b], e: [L, m + e, L, b - e], f: [L, y + e, L, m - e], g: [L + e, m, R - e, m], m: [(L + R) / 2, y + e, (L + R) / 2, m], w: [(L + R) / 2, m, (L + R) / 2, b - e], r: [(L + R) / 2, m, R, b] };
    for (const c of on) if (s[c]) { g.moveTo(s[c][0], s[c][1]); g.lineTo(s[c][2], s[c][3]); }
    g.stroke(); at += w + gap;
  }
  g.restore();
}
/* living parts of the television room: the clock, the two photographs, the telephone when it rings */
function tvLive(g, { clock, photo, dark, ring, lamp }) {
  g.clearRect(0, 0, 1920, 816); g.save(); g.translate(0, -132);
  if (clock) { g.save(); g.transform(1, .055, 0, 1, 0, 0); figures(g, clock, 538, 228, 18, dark ? "#ee6044" : "#f07055", { w: 10.5, gap: 5, weight: 2.3 }); g.restore(); }
  for (const [q, night, k] of [[[[1492, 630], [1655, 634], [1629, 726], [1467, 722]], false, 0], [[[1755, 592], [1840, 594], [1806, 726], [1718, 724]], true, 1]]) {
    g.save(); poly(g, q); g.clip(); const [x, y, w, h] = [q[3][0], q[0][1], q[1][0] - q[3][0], q[2][1] - q[0][1]], lit = night && photo > 0, dim = dark ? .16 : 1;
    rect(g, x, y, w, h, lin(g, 0, y, 0, y + h, "#c9845a", "#d9b48c", "#6c4a3c")); rect(g, x, y + h * .62, w, h, lin(g, 0, y + h * .6, 0, y + h, "#4d5a5c", "#2a2426")); rect(g, x, y + h * .6, w, 1.4, "#e5cda6");
    path(g, `M${x + w * .52} ${y + h * .36} l${w * .16} ${-h * .12} l${w * .18} ${h * .12} l0 ${h * .3} l${-w * .34} 0 Z`, "#2a1b1b"); for (let i = 0; i < 4; i++) rect(g, x + w * (.54 + i * .09), y + h * .66, 2, h * .16, "#2a1b1b"); rect(g, x + w * .2, y + h * .66, w * .7, 2.4, "#2a1b1b");
    if (photo === 2) path(g, `M${x + w * .12} ${y + h * .66} l${w * .06} ${h * .07} l${w * .28} 0 l${w * .06} ${-h * .07} Z M${x + w * .24} ${y + h * .66} l0 ${-h * .12} l${w * .1} 0 l0 ${h * .12} Z`, "#1c1416");
    rect(g, x, y, w, h, `rgba(20,9,13,${1 - dim})`); if (lit) { disc(g, x + w * .69, y + h * .47, 9, rad(g, x + w * .69, y + h * .47, 9, "rgba(255,226,130,.8)", "rgba(255,190,80,0)")); rect(g, x + w * .67, y + h * .43, 4.4, 5, "#ffe9a0"); } void k;
    g.restore();
  }
  if (ring) { g.strokeStyle = `rgba(150,215,215,${.5 * ring})`; g.lineWidth = 2.4; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(1638 + s * 24, 294, 66 + i * 15, s > 0 ? -.6 : Math.PI - .6, s > 0 ? .6 : Math.PI + .6); g.stroke(); } disc(g, 1695, 212, 3.4, `rgba(255,90,60,${ring})`); }
  void lamp; g.restore();
}
globalThis.SCREENS = { sheet, INK, story, tape, white, dead, closing, figures, tvLive };
})();
