"use strict";
/* NORTHSLOPE: the big screen and the wall of panels. All places are px of the corrected frames (1440 x 1080);
   compare/README.md says how each frame was corrected. A scene has parts (what a visit looks at),
   `still` (painted once for each view) and `live` (painted again when something moves). */
NORTHSLOPE.scenes = {};
NORTHSLOPE.ink = (() => {
  const TAU = Math.PI * 2;
  function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  const box = (g, x, y, w, h, color, r = 0) => { g.fillStyle = color; if (r) { round(g, x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); };
  const edge = (g, x, y, w, h, color, width = 3, r = 0) => { g.strokeStyle = color; g.lineWidth = width; round(g, x, y, w, h, r); g.stroke(); };
  const disc = (g, x, y, r, color, from = 0, to = TAU) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, from, to); g.fill(); };
  function fade(g, x0, y0, x1, y1, ...stops) { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f; }
  function glow(g, x, y, r, color) { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, color); f.addColorStop(1, "transparent"); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const text = (g, s, x, y, size, color, { align = "left", weight = 700, face = "sans", squeeze = 1 } = {}) => {
    g.save(); g.translate(x, y); g.scale(squeeze, 1);
    g.font = `${weight} ${size}px ${face === "mono" ? 'ui-monospace, "SF Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace' : '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif'}`;
    g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
  };
  // A small generator, so that a scene looks the same each time.
  const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  return { TAU, round, box, edge, disc, fade, glow, text, dice };
})();

/* ---------- The big screen (frames spb3137, spb3169, spb2560) ---------- */
NORTHSLOPE.scenes.wall = (() => {
  const { TAU, box, edge, disc, fade, glow, text, round, dice } = NORTHSLOPE.ink, { letters } = NORTHSLOPE;
  const GLASS = { x: 247, y: 188, w: 949, h: 697, r: 42 };
  const GREEN = "#1ac834", CAP = 32, STEP = 87, MIDDLE = 735;
  // The squares around the screen: two columns of nine at each side, two rows of fifteen below.
  const LEFT = { xs: [112, 166, 219], ys: [186, 270, 346, 428, 510, 585, 662, 739, 817, 890] };
  const RIGHT = { xs: [1218, 1272, 1328], ys: [185, 262, 344, 427, 503, 587, 659, 737, 817, 887] };
  const BELOW = { xs: [104, 189, 274, 360, 443, 526, 609, 693, 771, 849, 929, 1007, 1090, 1169, 1253, 1334], ys: [912, 967, 1021] };
  const cells = [LEFT, RIGHT, BELOW].flatMap(({ xs, ys }) => ys.slice(1).flatMap((_, r) => xs.slice(1).map((_, c) => ({ x: xs[c], y: ys[r], w: xs[c + 1] - xs[c], h: ys[r + 1] - ys[r] }))));
  const STRIP = 36; // the first square of the strip below
  const RED = "#f58a86", SOFT = "#ffe0a8", LIT_GREEN = "#7fd4a0";
  const pill = (g, x, y, s) => { g.shadowColor = "#ffb35c"; g.shadowBlur = 8 * s; };
  // What a lit square shows. x, y is its centre and u the size of the sign.
  const SIGNS = {
    block: (g, x, y, u, c) => box(g, c.x + 6, c.y + 7, c.w - 11, c.h - 14, RED, 3),
    green: (g, x, y, u, c) => box(g, c.x + 6, c.y + 7, c.w - 11, c.h - 14, LIT_GREEN, 3),
    steps: (g, x, y, u) => [-1, 0, 1].forEach((i) => box(g, x + i * u * .55 - u * .22, y - i * u * .3 - u * .2, u * .42, u * .4, RED, 3)),
    pair: (g, x, y, u) => [-1, 1].forEach((i) => box(g, x + i * u * .42 - u * .36, y - u * .4, u * .72, u * .8, "#ff5b4e", 2)),
    moon: (g, x, y, u) => { disc(g, x - u * .32, y, u * .5, SOFT); disc(g, x + u * .42, y, u * .5, SOFT, -Math.PI / 2, Math.PI / 2); },
    four: (g, x, y, u) => { letters.centre(g, "4", x - u * .1, y - u * .5, u, SOFT, .7); disc(g, x + u * .68, y - u * .42, u * .16, SOFT); },
    two: (g, x, y, u) => { letters.centre(g, "2", x, y - u * .5, u, SOFT, .7); },
    bars: (g, x, y, u) => [-1, 0, 1].forEach((i) => box(g, x - u * .5, y + i * u * .34 - u * .1, u * (1 - .28 * (i + 1)), u * .2, LIT_GREEN)),
  };
  const KINDS = Object.keys(SIGNS);

  function dial(g, x, y, color, parts, red = "#c8a0a0") {
    disc(g, x, y, 54, "#d3c4c9"); disc(g, x, y, 51, "#d8c8cb");
    for (const [from, to, r0, r1] of parts) {
      g.fillStyle = color; g.beginPath();
      g.arc(x, y, r1, (from / 12) * TAU - TAU / 4, (to / 12) * TAU - TAU / 4); g.arc(x, y, r0, (to / 12) * TAU - TAU / 4, (from / 12) * TAU - TAU / 4, true); g.fill();
    }
    g.strokeStyle = "#4c4147"; g.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const a = ((i + .5) / 12) * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 47, y - Math.cos(a) * 47); g.stroke();
      const n = (i / 12) * TAU; text(g, String(i || 12), x + Math.sin(n) * 43, y - Math.cos(n) * 43 + 4, 11, "#51464b", { align: "center", weight: 500 });
      text(g, String(i + 12), x + Math.sin(n) * 26, y - Math.cos(n) * 26 + 3, 7, red, { align: "center", weight: 500 });
    }
    disc(g, x, y, 4, "#2c2426");
  }
  // A plate with a figure that changes from black to white at its middle.
  function plate(g, x, y) {
    box(g, x, y, 108, 120, "#d9cbd6", 15); box(g, x + 1, y + 1, 106, 118, "#d6c6d0", 14);
    box(g, x + 46, y + 13, 43, 93, "#2c2325", 3);
    // A fat nine: it is white, and its left side goes into the white of the plate.
    box(g, x + 20, y + 20, 47, 79, "#e2d4de", 20); box(g, x + 20, y + 40, 12, 46, "#e2d4de");
    g.fillStyle = "#2c2325"; box(g, x + 40, y + 33, 6, 19, "#2c2325", 3); box(g, x + 21, y + 66, 25, 5, "#2c2325", 2); box(g, x + 40, y + 66, 6, 20, "#2c2325", 3); box(g, x + 21, y + 81, 6, 5, "#2c2325");
    g.strokeStyle = "#2c2325"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 24, y + 40); g.lineTo(x + 24, y + 14); g.lineTo(x + 44, y + 14); g.moveTo(x + 24, y + 88); g.lineTo(x + 24, y + 105); g.lineTo(x + 44, y + 105); g.stroke();
  }
  function grid(g, { xs, ys }) {
    const x0 = xs[0], x1 = xs.at(-1), y0 = ys[0], y1 = ys.at(-1);
    box(g, x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4, "#a5a0a4");
    box(g, x0, y0, x1 - x0, y1 - y0, fade(g, x0, y0, x1, y1, "#8b8a8f", "#97959b", "#8a8990"));
    g.strokeStyle = "#514e54"; g.lineWidth = 3; g.beginPath();
    for (const x of xs.slice(1, -1)) { g.moveTo(x, y0); g.lineTo(x, y1); }
    for (const y of ys.slice(1, -1)) { g.moveTo(x0, y); g.lineTo(x1, y); }
    g.stroke();
  }
  const pane = (g, x, y, w, h) => { edge(g, x - 3, y - 3, w + 6, h + 6, "#9a8f90", 4, 30); box(g, x, y, w, h, fade(g, x, y, x + w, y + h, "#f6e2fa", "#fbeefe", "#f1d9f3"), 28); };

  function still(g, V) {
    box(g, V.x, V.y, V.w, V.h, fade(g, 0, 0, 0, 1080, "#beaeab", "#b1a5a2", "#a6a09e"));
    // The room around it: windows of light in a pale wall, from the long shot.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const w = 560, x = s < 0 ? 40 - w - i * 680 : 1400 + i * 680;
      pane(g, x, -330, w, 738); pane(g, x, 640, w, 205); if (i) pane(g, x, 960, w, 400);
    }
    for (const s of [-1, 1]) {
      const x = s < 0 ? 40 - 560 : 1400; // the door below the first windows
      box(g, x - 40, 905, 620, 500, "#a59b96", 60); edge(g, x - 40, 905, 620, 500, "#8d837f", 5, 60); box(g, x + 90, 985, 370, 500, "#978d88", 40);
    }
    g.strokeStyle = "#8f8685"; g.lineWidth = 3;
    for (const [a, b] of [[V.x, 84], [1360, V.x + V.w]]) for (const y of [588, 893]) { g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); }
    // the housing of the screen
    box(g, 84, -140, 1276, 1190, fade(g, 84, 0, 84, 1050, "#c0b1ae", "#b3a7a7", "#a8a3a1"));
    g.strokeStyle = "#938887"; g.lineWidth = 3; g.beginPath(); g.moveTo(84, V.y); g.lineTo(84, 1050); g.moveTo(1360, V.y); g.lineTo(1360, 1050); g.stroke();
    for (const [x, w] of [[100, 387], [945, 345]]) box(g, x, -92, w, 110, "#f3ddf4", 16);
    box(g, 548, -92, 340, 112, "#968b89", 8); box(g, 552, -92, 332, 106, "#c3b4b4", 8);
    g.fillStyle = "#6d6262"; for (let x = 596; x < 842; x += 11) g.fillRect(x, -92, 3, 98);
    for (const [x, w] of [[249, 236], [954, 238]]) { box(g, x - 2, 41, w + 4, 121, "#4e4746", 19); box(g, x + 2, 45, w - 1, 116, fade(g, 0, 45, 0, 161, "#625d5b", "#74716f", "#6b6867"), 17); }
    box(g, 512, 46, 418, 118, "#94898c", 18); box(g, 515, 49, 412, 114, fade(g, 515, 0, 927, 0, "#c9bbc4", "#e3d3e2", "#d3c5cd"), 16);
    dial(g, 590, 105, "#c0402a", [[9.5, 11.5, 0, 48], [2.5, 4.5, 0, 46], [6.5, 7.5, 0, 48]]);
    dial(g, 720, 105, "#4b556f", [[4.5, 7.5, 0, 34], [.5, 1.5, 26, 34], [9.5, 11.5, 24, 33]], "#d0b0b2");
    dial(g, 852, 105, "#c3b45c", [[0, 12, 13, 22], [2.5, 5.5, 22, 34], [8.5, 10.5, 37, 45]], "#c8b0a8");
    plate(g, 111, 38); plate(g, 1219, 39);
    [LEFT, RIGHT, BELOW].forEach((s) => grid(g, s));
    // the rim of the glass: dark, light, dark
    const { x, y, w, h, r } = GLASS;
    box(g, x - 9, y - 8, w + 18, h + 16, "#39302f", r + 9); box(g, x - 6, y - 5, w + 12, h + 10, "#cbbebd", r + 6); box(g, x - 2, y - 2, w + 4, h + 4, "#201a1c", r + 1);
    // the tops of the panels under it, which the frame of the monitors shows whole
    box(g, 64, 1050, 1316, 260, "#322b2b"); for (const mx of [402, 1036]) box(g, mx - 3, 1050, 6, 260, "#a59c99");
  }

  /* The yard at night, for the screen and for the monitors. It is painted once at 940 x 690; only its lamp blinks. */
  const yards = new Map();
  function paintYard(cold, lights, east) {
    const c = document.createElement("canvas"); c.width = 940; c.height = 690;
    const g = c.getContext("2d"), d = dice(77), k = cold ? { sky: "#06142f", dark: "#071a3c", mid: "#2371c8", hot: "#8ff4ff", white: "#e2ffff" } : { sky: "#060707", dark: "#10100d", mid: "#8a8571", hot: "#fff3c4", white: "#fffdf0" };
    box(g, 0, 0, 940, 690, k.sky);
    for (let i = 0; i < 24; i++) disc(g, d() * 940, d() * 330, .8 + d() * 1.5, k.hot);
    // Broken ground: a rough line, then short strokes of light on the side that looks to the lamps.
    const ground = (base, tall, rough, strokes, near, seed) => {
      const e = dice(seed), pts = [base - tall * .3, base - tall * .5];
      for (let n = 0, amp = tall; n < 7; n++, amp *= rough) for (let i = pts.length - 1; i > 0; i--) pts.splice(i, 0, (pts[i] + pts[i - 1]) / 2 + (e() - .5) * amp);
      const step = 940 / (pts.length - 1), top = (x) => pts[Math.max(0, Math.min(pts.length - 1, Math.round(x / step)))];
      g.fillStyle = k.dark; g.beginPath(); g.moveTo(0, 690); pts.forEach((y, i) => g.lineTo(i * step, y)); g.lineTo(940, 690); g.fill();
      for (let i = 0; i < strokes; i++) {
        const x = e() * 940, y0 = top(x), y = y0 + e() ** 1.7 * near, face = top(x + 9) - top(x - 9), lit = Math.max(0, 1 - Math.abs(x - 600) / 760) * (face * (x < 600 ? -1 : 1) > -3 ? 1 : .3);
        g.globalAlpha = Math.min(1, (.12 + e() * .75) * lit); g.strokeStyle = e() < .22 ? k.hot : k.mid; g.lineWidth = .8 + e() * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + e() * 22, y + (e() - .3) * 9); g.stroke();
      }
      g.globalAlpha = 1;
    };
    ground(462, 88, .56, 900, 70, 5);
    box(g, 0, 486, 940, 204, k.dark); g.save(); g.translate(600, 555); g.scale(1, .28); glow(g, 0, 0, 520, cold ? "rgba(120,220,255,.8)" : "rgba(255,250,222,.95)"); g.restore();
    for (let i = 0; i < 900; i++) { const x = d() * 940, y = 492 + d() * 150; g.globalAlpha = d() * .6 * Math.max(0, 1 - Math.abs(x - 600) / 620); g.fillStyle = d() < .5 ? k.hot : k.sky; g.fillRect(x, y, 4 + d() * 26, 1 + d() * 2.4); } g.globalAlpha = 1;
    // the station: low halls joined by pipes, two tanks, and two rows of lamps that go to the drill
    const hall = (x, y, w, h) => { box(g, x, y, w, h, k.mid); box(g, x, y, w, h * .32, k.white); g.fillStyle = k.sky; for (let i = 6; i < w - 6; i += 9) g.fillRect(x + i, y + h * .52, 4, h * .22); box(g, x, y + h, w, 4, k.sky); };
    box(g, 250, 540, 330, 6, k.hot); hall(228, 520, 96, 30); hall(352, 512, 64, 38); hall(446, 524, 118, 24); hall(330, 566, 150, 28); box(g, 404, 548, 7, 22, k.hot);
    for (const [x, y, r] of [[196, 556, 26], [150, 566, 20]]) { disc(g, x, y, r, k.mid, Math.PI, 0); disc(g, x + r * .18, y - r * .1, r * .66, k.white, Math.PI, 0); }
    for (let i = 0; i < 26; i++) { const q = i / 25; disc(g, 90 + 740 * q, 506 - 28 * q, 4.6 - 2 * q, k.white); disc(g, 40 + 640 * q, 622 - 70 * q, 6 - 2.6 * q, k.white); }
    const t = east ? 850 : 668; g.strokeStyle = k.hot; g.lineWidth = 3; g.beginPath(); g.moveTo(t - 46, 566); g.lineTo(t - 7, 268); g.lineTo(t + 7, 268); g.lineTo(t + 46, 566);
    for (let i = 0; i < 8; i++) { const a = 7 + (39 * i) / 8, b = 7 + (39 * (i + 1)) / 8, ya = 268 + 37.25 * i, yb = ya + 37.25; g.moveTo(t - a, ya); g.lineTo(t + b, yb); g.lineTo(t - b, yb); g.lineTo(t + a, ya); } g.stroke(); hall(t - 62, 556, 124, 22);
    for (let i = 0; i < lights; i++) glow(g, 720 + i * 80, 618 - i * 20, 62, cold ? "rgba(190,255,255,.95)" : "rgba(120,235,220,.95)"); // lights under the ice
    ground(706, 130, .6, 1300, 100, 23);
    return Object.assign(c, { lampX: t });
  }
  function yard(g, x, y, w, h, { cold = false, lamp = true, lights = 0, east = false } = {}) {
    const id = [cold, lights, east].join(); if (!yards.has(id)) yards.set(id, paintYard(cold, lights, east));
    const c = yards.get(id), u = w / 940, v = h / 690; g.drawImage(c, x, y, w, h);
    if (lamp) { glow(g, x + c.lampX * u, y + 258 * v, 62 * u, cold ? "rgba(140,240,255,.9)" : "rgba(255,110,80,.9)"); disc(g, x + c.lampX * u, y + 258 * v, 6 * u, cold ? "#e6ffff" : "#ffd9c8"); }
  }

  function live(g, V, G) {
    const { x, y, w, h, r } = GLASS;
    g.save(); round(g, x, y, w, h, r); g.clip();
    if (G.wall.picture) yard(g, x, y, w, h, { lamp: G.blink, lights: G.end === "knock" ? 3 : 0, east: G.end === "move" });
    else {
      box(g, x, y, w, h, fade(g, x, y, x + w, y, "#0a0509", "#0d080d", "#1a141c"));
      glow(g, 1030, 745, 60, "rgba(60,62,96,.35)"); // the camera sees a lamp in the glass
      const page = G.wall.page, top = y + h * .473 - ((page.length - 1) * STEP + CAP) / 2;
      let left = G.wall.shown;
      page.forEach((row, i) => { if (left <= 0) return; letters.draw(g, row.slice(0, left), MIDDLE - (letters.width(row) * CAP) / 2, top + i * STEP, CAP, GREEN); left -= row.length; });
    }
    g.restore();
    for (const [i, kind] of G.squares) {
      const c = cells[i], u = Math.min(c.w, c.h) * .72, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
      g.save(); pill(g, 0, 0, V.s); if (kind === "block" || kind === "steps") g.shadowColor = "#ff6a62"; SIGNS[kind](g, cx, cy, u, c); g.restore();
    }
  }
  return {
    parts: { whole: { x: 84, y: 26, w: 1276, h: 1010 } }, narrow: { whole: { x: 215, y: 168, w: 1010, h: 736 } },
    still, live, yard, cells, STRIP, KINDS, GLASS,
    spots: () => [{ id: "screen", rect: [GLASS.x, GLASS.y, GLASS.w, GLASS.h], label: "The big screen", act: "next", skip: true }],
  };
})();

/* ---------- The panel with the keys and the printer (spmolad2439, spbs1390, spratm2735) ---------- */
NORTHSLOPE.scenes.panels = (() => {
  const { box, edge, disc, fade, round, dice, text } = NORTHSLOPE.ink;
  const KEY = { x: 1052, y: 213, step: 57, size: 54 }; // centre of the first key
  const TONES = { red: ["#ab271b", "#6a140d", "#bd3425", "rgba(255,190,175,.55)"], white: ["#a59b9c", "#6d6365", "#bcb4b4", "rgba(255,255,255,.6)"], black: ["#1f1616", "#0a0606", "#302625", "rgba(190,178,176,.45)"] };
  const DOTS = ["pp", "pp", "gg", "gg", "oo", "oo", "pg", "gg", "go", "oo"], DOT = { p: "#efced2", g: "#4fab92", o: "#dc7440" };
  const PLATES = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 1980 + i * 91 + (i > 2 ? 33 : 0), y: 256, w: 79, h: 157 }));
  const SLOT = { x: 2050, y: 629, w: 194 };
  const keyAt = (col, row) => [KEY.x + col * KEY.step, KEY.y + row * KEY.step];

  const screw = (g, x, y) => { disc(g, x, y, 12, "#5d5a5c"); disc(g, x, y, 10, "#9b9594"); g.strokeStyle = "#2b2829"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y + 10); g.stroke(); };
  const slot = (g, x, y, w, color = "#8d8b90") => { box(g, x, y - 5, w, 9, "#28242a", 4); box(g, x + 4, y - 1, w - 8, 4, color, 2); };
  // A key is a block with a hollow top. The light comes from the left, so its right side is dark and its rim shines.
  function key(g, col, row, tone, down) {
    const [x, y] = keyAt(col, row), [face, side, light, glint] = TONES[tone], s = KEY.size, a = x - s / 2, b = y - s / 2, k = down ? 4 : 0;
    box(g, a - 1, b - 1, s + 3, s + 3, "#0c0707", 7);
    box(g, a + k, b + k, s - k, s - k, fade(g, a, b, a + s, b + s * .5, light, face, side), 7);
    box(g, a + k, b + s * .74, s - k, s * .26, fade(g, 0, b + s * .7, 0, b + s, side, "#00000000"), 6);
    const tx = a + 5 + k, ty = b + 4 + k, tw = s - 17 - k, th = s - 18 - k; // the hollow top, a little to the left
    box(g, tx, ty, tw, th, fade(g, tx, ty, tx + tw, ty + th, light, face, light), 9);
    const hollow = g.createRadialGradient(tx + tw * .42, ty + th * .4, 1, tx + tw * .5, ty + th * .5, tw * .62); hollow.addColorStop(0, "rgba(0,0,0,.13)"); hollow.addColorStop(1, "transparent"); g.fillStyle = hollow; g.fillRect(tx, ty, tw, th);
    const wear = (col * 7 + row * 5) % 4; g.strokeStyle = glint; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx + tw, ty + 5 + wear); g.lineTo(tx + tw - .5, ty + th * .62); g.stroke(); // its rim shines at the right
    disc(g, tx + tw - 6 - wear * 4, ty + th - 5 - (wear % 2) * 7, 1.6, glint);
  }
  const panel = (g, x, y, w, h) => { box(g, x, y, w, h, fade(g, x, y, x, y + h, "#3c3640", "#423e47", "#3d3942")); edge(g, x + 1, y + 1, w - 2, h - 2, "#2e2a2f", 3); };
  const LINE = "#8e8d98";
  // A door with two handles and small light strips fill the panels that no frame shows near.
  function plain(g, x, y, n) {
    panel(g, x, y, 1670, 850);
    if (n % 2) { edge(g, x + 90, y + 120, 1490, 610, LINE, 3, 28); for (const hx of [150, 1480]) { box(g, x + hx, y + 210, 24, 430, "#17141a", 12); box(g, x + hx + 4, y + 205, 15, 430, fade(g, x + hx, 0, x + hx + 18, 0, "#8d8a8c", "#d8d3d2", "#77737a"), 8); } }
    else { edge(g, x + 90, y + 120, 1490, 250, LINE, 3, 28); box(g, x + 560, y + 480, 560, 190, "#4c4d5a", 6); }
  }

  function still(g, V) {
    box(g, V.x, V.y, V.w, V.h, "#8f8a90");
    for (let row = -2; row < 3; row++) for (let col = -2; col < 4; col++) {
      const x = 30 + col * 1700, y = 30 + row * 880;
      if (x > V.x + V.w || x + 1670 < V.x || y > V.y + V.h || y + 850 < V.y) continue;
      if (row === 0 && (col === 0 || col === 1)) panel(g, x, y, 1670, 850); else plain(g, x, y, row * 3 + col);
    }
    // left panel: a reader of cards, and the keys
    edge(g, 130, 190, 760, 514, LINE, 3, 26); box(g, 300, 300, 420, 120, "#3f7ba0", 4); box(g, 340, 345, 340, 30, "#0f1218", 14);
    for (let i = 0; i < 6; i++) disc(g, 330 + i * 72, 560, 15, i % 3 ? "#d9882e" : "#f2b35a");
    const kx = KEY.x - 51, ky = KEY.y - 52;
    box(g, kx - 1, ky - 1, 565, 560, "#5c5356"); box(g, kx, ky, 563, 558, fade(g, kx, ky, kx + 563, ky + 558, "#998e91", "#8a8083", "#a39a9d", "#7d7478")); g.strokeStyle = "rgba(235,228,232,.55)"; g.lineWidth = 2; g.strokeRect(kx + 18, ky + 17, 527, 523); g.strokeStyle = "#544b4e"; g.beginPath(); for (const [ux, uy, vx, vy] of [[0, 0, 20, 19], [563, 0, 543, 19], [0, 558, 20, 538], [563, 558, 543, 538]]) { g.moveTo(kx + ux, ky + uy); g.lineTo(kx + vx, ky + vy); } g.stroke(); box(g, kx + 20, ky + 19, 523, 519, "#0d0808");
    // right panel: six plates, four slots with a green mark, six thin slots, and the lamps
    edge(g, 1890, 190, 950, 514, LINE, 3.5, 24);
    for (const [x, y] of [[1946, 224], [1946, 662], [2782, 224], [2782, 662]]) screw(g, x, y);
    for (const [x, y] of [[1999, 519], [2310, 517], [1999, 629], [2310, 627]]) { disc(g, x, y, 19, "#2b2a2e"); disc(g, x, y, 17, fade(g, x, y - 17, x, y + 17, "#0f3230", "#17605a")); }
    slot(g, 2050, 520, 194); slot(g, 2358, 519, 186); slot(g, 2358, 628, 186); slot(g, SLOT.x, SLOT.y, SLOT.w, "#17141a");
    for (let i = 0; i < 6; i++) slot(g, 2594, 264 + i * 73, 212, ["#b48a68", "#2c2230", "#24323a", "#3c4f78", "#1c1a28", "#23233c"][i]);
    edge(g, 2915, 189, 362, 514, LINE, 3.5, 22);
  }

  // A strip of paper with rows of characters, at any size. The wall prints it, and a visitor reads it.
  function paper(g, x, y, w, slip, rows, { shade = true, bold = false } = {}) {
    const line = (w / NORTHSLOPE.story.WIDE) * 1.62, h = rows * line;
    g.save(); g.beginPath(); g.rect(x - w, y, w * 3, h); g.clip();
    box(g, x, y, w, h, shade ? fade(g, x, y, x + w, y, "#a89e9b", "#d3cac6", "#b9afab") : fade(g, x, y, x + w, y, "#e6e0d8", "#f3eee7", "#e2dbd2"));
    const size = (w * .93) / NORTHSLOPE.story.WIDE / .602;
    slip.lines.forEach(({ text: s, mark }, i) => {
      const ty = y + h - (slip.lines.length - i) * line;
      if (ty + line < y) return;
      if (mark) box(g, x + w * .02, ty + line * .04, w * .96, line * .92, "rgba(214,42,40,.36)");
      text(g, mark && bold ? s.padStart(s.length + Math.floor((NORTHSLOPE.story.WIDE - s.length) / 2)) : s, x + w * .035, ty + line * .76, size, mark ? "#1a1012" : bold ? "rgba(60,52,56,.62)" : "#453c40", { face: "mono", weight: mark ? 700 : 500 });
    });
    g.restore();
    return h;
  }

  function live(g, V, G) {
    const { COLUMNS } = NORTHSLOPE.story, p = G.panels;
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) key(g, c, r, COLUMNS[c].tone, p.down === c * 9 + r);
    // The six plates keep the last six slips: a plate that holds one is lit.
    PLATES.forEach(({ x, y, w, h }, i) => {
      const lit = i < G.slips.length, down = p.plate === i;
      box(g, x - 3, y + 3, w + 5, h + 3, "#28242a", 9); g.save(); g.translate(0, down ? 3 : 0);
      box(g, x, y, w, h, lit ? fade(g, x, y, x, y + h, "#c9c5c2", "#dcd8d5") : fade(g, x, y, x, y + h, "#a09c9d", "#aaa7a7"), 9);
      g.save(); round(g, x, y, w, h, 9); g.clip(); box(g, x, y, w, 53, lit ? "#e0621f" : "#a83c14"); g.restore(); g.restore();
    });
    const wave = p.busy ? G.beat : 0;
    DOTS.forEach((pair, r) => {
      for (let c = 0; c < 7; c++) {
        const x = 2961 + c * 45.6, y = 237 + r * 46, on = !p.busy || (r * 3 + c * 5 + wave) % 7 < 4;
        g.globalAlpha = on ? 1 : .32; disc(g, x, y, 18.5, DOT[pair[0]]); if (pair[1] !== pair[0]) disc(g, x, y, 18.5, DOT[pair[1]], .12, Math.PI - .12); g.globalAlpha = 1;
      }
    });
    if (p.slip && p.fed > 0) { // the paper comes down from its slot and bends away from the panel
      const rows = p.fed * NORTHSLOPE.story.LONG;
      g.save(); g.translate(SLOT.x + 4, SLOT.y + 1); g.transform(1, 0, -.07 * p.fed, 1, 0, 0);
      box(g, 8, 6, SLOT.w - 8, rows * 12.6 + 8, "rgba(10,6,10,.4)", 3);
      const long = paper(g, 0, 0, SLOT.w - 8, p.slip, rows); box(g, 0, 0, SLOT.w - 8, long, fade(g, 0, 0, 0, long, "rgba(20,12,16,.5)", "rgba(20,12,16,0)", "rgba(20,12,16,0)", "rgba(20,12,16,.3)")); g.restore();
    }
  }
  return {
    parts: { whole: { x: 975, y: 60, w: 2350, h: 860 } },
    narrow: { keys: { x: 985, y: 145, w: 596, h: 590 }, printer: { x: 1870, y: 170, w: 760, h: 760 } },
    still, live, paper, PLATES,
    spots: (G) => [
      ...NORTHSLOPE.story.COLUMNS.flatMap((c, col) => Array.from({ length: 9 }, (_, row) => { const [x, y] = keyAt(col, row); return { id: `key-${col}-${row}`, rect: [x - 28, y - 28, 56, 56], label: `${c.say}, row ${row + 1}`, act: "key", arg: [col, row], group: "keys", part: "keys" }; })),
      ...PLATES.map(({ x, y, w, h }, i) => ({ id: `plate-${i}`, rect: [x, y, w, h], label: G.slips[i] ? `Read again: ${NORTHSLOPE.story.COLUMNS[G.slips[i][0]].name}, shift ${G.slips[i][1] + 1}` : `Plate ${i + 1}, holds no slip yet`, act: "plate", arg: i, part: "printer", off: !G.slips[i] })),
    ],
  };
})();

/* ---------- The whole wall of panels (spbs3035) ---------- */
NORTHSLOPE.scenes.far = (() => {
  const { box, edge, disc, fade, glow, dice, text } = NORTHSLOPE.ink, { letters } = NORTHSLOPE;
  const W = 220, H = 110, TOP = 60;
  // Rows 3 to 5 of the wall, from top to bottom, for the two panels of each of the eight banks. The frame shows most of six.
  const KINDS = ["hbs", "ghs", "ghs", "hrg", "chb", "gbo", "chs", "gbs", "chk", "gcb", "chk", "gbk", "chk", "gbk", "gbg", "cho"].map((k) => [...k]);

  function modules(g, kind, x, y, seed, G) {
    const d = dice(seed * 977 + 13), t = G ? G.beat : 0, busy = (n) => (Math.imul(seed * 31 + n * 17 + t * 7, 2654435761) >>> 0) % 100;
    if (kind === "g") [0, 1].forEach((i) => { // two green traces
      const gx = x + 30 + i * 108, bright = busy(i) < 60;
      box(g, gx, y + 25, 62, 47, bright ? "#79d978" : "#58b562", 9); g.strokeStyle = "#1d4b27"; g.lineWidth = 1.8; g.beginPath();
      for (let k = 0; k <= 8; k++) g[k ? "lineTo" : "moveTo"](gx + 4 + k * 6.8, y + 36 + d() * 26); g.stroke();
      box(g, gx, y + 82, 30, 6, "#c3622a"); box(g, gx + 31, y + 82, 31, 6, "#3fa98a");
    });
    if (kind === "c") { // a board of coloured squares with signs
      const C = ["#e8c33a", "#b02a2a", "#3d9b86", "#28356e", "#d34aa8", "#c9c3c0", "#15110f", "#f0e06a"], S = "ORE2X7TW4LN9";
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const n = (busy(r * 5 + c) < 12 ? 1 : 0) + Math.floor(d() * 8), cx = x + 2 + c * 16.4, cy = y + 24 + r * 16.6; box(g, cx, cy, 15.8, 16, C[n % 8]); if ((r + c) % 3 === 1) letters.centre(g, S[(r * 5 + c) % 12], cx + 8, cy + 3.5, 9, n % 8 === 6 ? "#e9e2dc" : "#1a1412", .62); }
      for (let i = 0; i < 9; i++) disc(g, x + 109 + (i % 3) * 9.5, y + 67 + Math.floor(i / 3) * 9, 3.4, busy(30 + i) < 78 ? "#d99a3c" : "#6d4a22");
    }
    if (kind === "h") { // two handles and a field of lamps
      box(g, x + 8, y + 28, 4, 56, "#77716f"); box(g, x + 116, y + 28, 4, 56, "#77716f"); edge(g, x + 6, y + 22, 118, 70, "#35302f", 1.5, 4);
      ["#d98a3a", "#d98a3a", "#4a9ea0", "#d98a3a", "#4a9ea0", "#ece6e2"].forEach((c, r) => { for (let k = 0; k < 6; k++) { g.globalAlpha = busy(r * 6 + k) < 80 ? 1 : .35; disc(g, x + 142 + k * 7.6, y + 29 + r * 10.4, 3.5, c); } }); g.globalAlpha = 1;
    }
    if (kind === "b") { // yellow and red blocks
      [0, 1, 2, 3].forEach((i) => box(g, x + 26 + i * 17, y + 24, 1.5, 38, "#4a4443")); box(g, x + 26, y + 33, 66, 1.5, "#4a4443");
      box(g, x + 88, y + 20, 45, 40, "#f6eca0"); box(g, x + 134, y + 20, 22, 40, "#ee7468"); box(g, x + 157, y + 20, 21, 40, "#f6eca0"); box(g, x + 179, y + 20, 25, 40, "#e55a4c");
      g.fillStyle = "#6e1f1a"; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) g.fillRect(x + 184 + c * 9, y + 24 + r * 12, 5, 5);
      box(g, x + 88, y + 32, 116, 1.5, "rgba(90,40,30,.55)"); edge(g, x + 20, y + 68, 190, 24, "#35302f", 1.5, 3);
    }
    if (kind === "s" || kind === "o") { // a band with a red window
      box(g, x, y + 58, W - 4, 48, kind === "o" ? "#7a3414" : "#77727e"); box(g, x + 146, y + 62, 28, 27, busy(1) < 75 ? "#f4131a" : "#93161a", 2); box(g, x + 178, y + 62, 4, 24, "#e0222a");
      for (let i = 0; i < 8; i++) box(g, x + 82 + (i % 4) * 6, y + 66 + (i > 3 ? 6 : 0), 4, 4, "#d9d2ee"); for (const [a, w] of [[24, 40], [78, 24], [112, 12], [146, 38]]) box(g, x + a, y + 94, w, 5, "#4a120f");
    }
    if (kind === "k") { for (let i = 0; i < 12; i++) { box(g, x + 26 + i * 14, y + 44, 9, 5, busy(i) < 60 ? "#ece2cf" : "#6d655e"); box(g, x + 26 + i * 14, y + 56, 9, 5, ["#c8752c", "#8d8480", "#3f7f78"][i % 3]); } edge(g, x + 16, y + 34, 188, 38, "#35302f", 1.5, 4); }
    if (kind === "r") { box(g, x + 130, y + 18, 74, 72, "#8c1a1c"); g.fillStyle = "#520b0e"; for (let i = 0; i < 6; i++) g.fillRect(x + 135 + i * 12, y + 21, 6, 66); for (let i = 0; i < 9; i++) disc(g, x + 158, y + 24 + i * 7.6, 2.4, "#e9c0b8"); edge(g, x + 130, y + 18, 74, 72, "#b9a9a4", 1.5); box(g, x + 26, y + 24, 60, 56, "#1c2436"); }
  }

  function still(g, V) {
    box(g, V.x, V.y, V.w, TOP - V.y, fade(g, 0, V.y, 0, TOP, "#8a7f79", "#5f5551"));
    for (let i = -1; i < 7; i++) { const x = 260 + i * 620; disc(g, x, -110, 1, "#fff"); g.save(); g.translate(x, -120); g.scale(1, .3); glow(g, 0, 0, 90, "rgba(255,244,214,.55)"); disc(g, 0, 0, 34, "#c8bdb4"); disc(g, 0, 0, 24, "#fff4dc"); g.restore(); }
    box(g, V.x, 940, V.w, V.y + V.h - 940, fade(g, 0, 940, 0, 1900, "#4a413a", "#5c534a", "#3e3833"));
    [1180, 1340, 1500, 1660].forEach((y) => { box(g, V.x, y, V.w, 46, "#6d645b"); box(g, V.x, y + 46, V.w, 60, "#2f2a26"); }); // the steps in front of it
    box(g, V.x, TOP, V.w, 880, "#15110f");
    for (let i = -4; i < 24; i++) {
      const x = i * W; if (x > V.x + V.w || x + W < V.x) continue;
      box(g, x, TOP, W, 880, fade(g, x, 0, x + W, 0, "#171210", "#1c1715"));
      box(g, x + 20 + (i % 2 ? 6 : 0), TOP + 80, 78, 11, "#5c5150"); letters.draw(g, "NORTHSLOPE", x + 25 + (i % 2 ? 6 : 0), TOP + 83.1, 4.7, "#1b1615");
      if (i % 3) box(g, x + 74, TOP + 134, 84, 62, "#1a2027");
      box(g, x + 8 + (i % 2 ? 6 : 0), TOP + 566, 5, 72, "#8b8482", 2); box(g, x + 196, TOP + 566, 5, 72, "#8b8482", 2);
      box(g, x + 42, TOP + 680, 102, 28, "#1a2129");
      for (let r = 0; r <= 8; r++) box(g, x, TOP + r * H - 2, W, 4, "#5d5250");
      box(g, x - 2, TOP, i % 2 ? 3 : 5, 880, i % 2 ? "#5d5250" : "#6d625f"); if (!(i % 2)) box(g, x + 3, TOP, 10, 880, "rgba(0,0,0,.35)"); // each bank stands a little in front of the next
    }
  }
  function live(g, V, G) {
    KINDS.forEach((three, i) => three.forEach((kind, r) => { const x = i * W, y = TOP + (2 + r) * H; if (x > V.x + V.w || x + W < V.x) return; box(g, x + 14, y + 4, W - 16, H - 8, "#181311"); modules(g, kind, x + 2, y, i * 3 + r + 1, G); }));
    for (const x of [380, 1980]) { box(g, x, V.y, 48, 1500 - V.y, fade(g, x, 0, x + 48, 0, "#51473f", "#8d8178", "#5a5048")); } // two posts
  }
  return {
    parts: { whole: { x: -60, y: -190, w: 3640, h: 1560 } }, narrow: { whole: { x: 860, y: 30, w: 1100, h: 940 } },
    still, live, spots: () => [{ id: "near", rect: [1760, TOP, 440, 880], label: "Go near the panel with the keys", act: "near" }],
  };
})();
