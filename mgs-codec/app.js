"use strict";
/* GALENA: tribute to the call radio of the 1998 PlayStation game.
   Labels as in the dossier: A- = measured on a frame, B = official manual,
   I = inference. Positions are pixels of the game picture, 320 x 224. They were
   checked on clip SD (archive.org), which keeps the height 1:1 and the width at
   0.89, so they are good to about one pixel. Names, people, frequencies,
   letters and texts are the tribute's own. */

const W = 320, H = 224, ZOOM = 4;
const $ = (id) => document.getElementById(id);

/* ---- colours: measured by the dossier (A-), except the second group, which
   only has its brightness from clip SD and is provisional ---- */
const C = {
  box: "#081814", line: "#081810", off: "#284038", digit: "#a8f0e0", bar: "#c8f4f4", label: "#c8f8f0", text: "#d0d0d0",
  tag: "#495f5d", tagBox: "#101818", chosen: "#d7fff6", push: "#f8f8f8",
  plate: "#f00000",   /* with the scene behind it, close to the #f82020 of the dossier */
  rail: "#1c2a26", halo: "#2c5a4c", barEdge: "#9cd8cc", barGap: "#4b9b5e", arrow: "#f4fffa", exit: "#566a62", name: "#5f7468", mark: "#969696", plateInk: "#25110a",
};

/* Signal bars: width of each pixel row, from the top bar down (A-). */
const BARS = [
  [52, [76, 76, 76, 76]], [57, [53, 45, 40, 36]], [62, [30, 28, 26, 24]], [67, [21, 20, 19, 18]],
  [72, [17, 16, 16, 15]], [77, [14, 14, 13, 13]], [82, [12, 12, 12, 11]], [87, [11, 11, 10, 10]], [92, [10, 10, 9]],
];

/* Times in ms, read frame by frame on clip SD (A-). A received call opens and
   closes the whole radio; a made one goes back to the dial. */
const T = {
  digits: 100, panel: 270, bars: 1570, portraits: 1940, talk: 2110,   /* opening */
  enter: 330, connect: 1800, close: 270, leave: 1000, cut: 40, marker: 70, rows: 130, fold: 70,
  wait: 370, step: 33,                                                /* a held arrow: the pause after the first step, then the pace */
  none: 1800,                                                         /* the tribute's own */
};
/* The call plate blinks in pairs, and the line under the dial goes out for a moment (A-). */
const plateOn = (t) => { const k = t % 1340; return k < 270 || (k >= 440 && k < 710); };
const exitOn = (t) => t % 2130 < 1730;
const LOW = 14300, HIGH = 14499;

/* ---- own letters: wide capitals, 8 x 6, and small ones, 5 x 5 ---- */
const WIDE = {
  M: "###..### ######## ##.##.## ##....## ##....## ##....##", E: "######## ##...... ######.. ##...... ##...... ########",
  O: ".######. ##....## ##....## ##....## ##....## .######.", R: "#######. ##....## #######. ##..##.. ##...##. ##....##",
  Y: "##....## .##..##. ..####.. ...##... ...##... ...##...", P: "#######. ##....## ##....## #######. ##...... ##......",
  T: "######## ...##... ...##... ...##... ...##... ...##...", C: ".####### ##...... ##...... ##...... ##...... .#######",
  A: "..####.. .##..##. ##....## ######## ##....## ##....##", L: "##...... ##...... ##...... ##...... ##...... ########",
};
const SMALL = {
  P: "####. #...# ####. #.... #....", R: "####. #...# ####. #..#. #...#", E: "##### #.... ####. #.... #####", S: ".#### #.... .###. ....# ####.",
  L: "#.... #.... #.... #.... #####", C: ".#### #.... #.... #.... .####", T: "##### ..#.. ..#.. ..#.. ..#..", O: ".###. #...# #...# #...# .###.",
  X: "#...# .#.#. ..#.. .#.#. #...#", I: "# # # # #", U: "#...# #...# #...# #...# .###.", H: "#...# #...# ##### #...# #...#",
  0: "##### #...# #...# #...# #####", 1: ".# ## .# .# .#", 2: "##### ....# ##### #.... #####", 3: "##### ....# .#### ....# #####", 4: "#...# #...# ##### ....# ....#",
  5: "##### #.... ##### ....# #####", 6: "##### #.... ##### #...# #####", 7: "##### ....# ...#. ..#.. ..#..", 8: "##### #...# ##### #...# #####", 9: "##### #...# ##### ....# #####",
  ".": ". . . . #",
};
/* seven segments: top, upper right, lower right, bottom, lower left, upper left, middle */
const SEGMENTS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

/* ---- people and calls: all the tribute's own ----
   Each turn is [who, text]: "<" the other side, ">" the visitor. */
const CONTACTS = {
  odile: { name: "ODILE", role: "valley control", freq: 14327, calls: [
    [["<", "Dam crest, this is valley control.\nAre you still out there?"], [">", "Still here. Snow up to my knees."],
      ["<", "The east gauge says the lake rose\nfour centimetres in an hour.\nIn January. With all of it frozen."], [">", "Gauges lie when it is cold."],
      ["<", "Perhaps. Ask Imma, on 144.02,\nor pick her name from the memory."], [">", "On my way. Keep the kettle on."]],
    [["<", "Valley control. The kettle is on."], [">", "And the gauge?"], ["<", "Five centimetres now.\nI have stopped looking at it."]],
  ] },
  imma: { name: "IMMA", role: "hydrologist", freq: 14402, calls: [
    [["<", "Four centimetres? A frozen lake\ndoes not rise by itself.\nWater is coming in from below."], [">", "From where?"],
      ["<", "An old gallery, I would say.\nIt is not on any of my maps."], [">", "Who would know?"], ["<", "Pau. He is older than my maps."]],
    [["<", "If the ice starts to sing,\ntake three steps back."], [">", "Is that science?"], ["<", "It is very good science."]],
  ] },
  bruno: { name: "BRUNO", role: "snowplough", freq: 14355, calls: [
    [["<", "Plough here. The road is gone.\nI mean it: I cannot find it."], [">", "Follow the poles."],
      ["<", "What poles?"], [">", "Then stay where you are."], ["<", "I have a flask, a blanket\nand half a sandwich.\nCall me when it is spring."]],
    [["<", "I found a pole!"], [">", "Good. And the next one?"], ["<", "...One thing at a time."]],
  ] },
  teo: { name: "TEO", role: "electrician", freq: 14438, calls: [
    [["<", "Speak up, the turbines are on!"], [">", "Is anything using power tonight?"],
      ["<", "Your lamps, my heater, and a pump\non line nine. Odd. Line nine\nhas been off since I was born."], [">", "Leave it on. I want to find it."]],
    [["<", "Line nine again. It goes up and down.\nUp and down. Almost like a waltz."], [">", "Pumps do not waltz."], ["<", "This one does."]],
  ] },
  sare: { name: "SARE", role: "weather station", freq: 14461, calls: [
    [["<", "Weather for the crest.\nDo you want the good news first?"], [">", "Yes, please."], ["<", "There is none.\nNorth wind before dawn,\nand it will bring more snow."], [">", "How much more?"], ["<", "Tie yourself to something."]],
    [["<", "The wind has dropped.\nListen. Can you hear music?"], [">", "I thought it was my ears."], ["<", "It is on my radio as well.\nVery faint, near 145."]],
  ] },
  pau: { name: "PAU", role: "retired keeper", freq: 14384, calls: [
    [["<", "Gallery nine. We bricked it up\nin sixty-one. Nobody goes there."], [">", "Somebody is running a pump in it."],
      ["<", "Then it is the magpie.\nYou will not find her in the memory.\nYou have to tune her in yourself."], [">", "On what frequency?"],
      ["<", "It is painted on the door\nof the valve house.\nUse your eyes, not your radio."]],
    [["<", "Did you look at the door?"], [">", "Which door?"], ["<", "Forty years I kept that dam.\nThere is only one door."]],
  ] },
  magpie: { name: "MAGPIE", role: "station in gallery nine", freq: 14493, hidden: true, calls: [
    [["<", "At last. Nobody reads doors\nany more."], [">", "Are you in gallery nine?"], ["<", "Best echo in the valley.\nThe pump keeps my records dry."],
      [">", "Your pump is filling my lake."], ["<", "Four centimetres? That is one side\nof a long-playing record."], [">", "Turn it off, please."], ["<", "After this song."]],
    [["<", "This one is for the keeper\nup on the crest. It is a waltz."], [">", "The pump is keeping time."], ["<", "I know. I taught it."]],
  ] },
};
const INCOMING = ["odile", "sare", "bruno", "teo"];
const PEOPLE = Object.keys(CONTACTS);

/* ---- state ---- */
const S = {
  phase: "field", t: 0, freq: 14300, via: null, contact: null, script: [], turn: 0, turnT: 0, fading: false,
  memory: PEOPLE.filter((id) => !CONTACTS[id].hidden), sel: 0, made: {}, held: 0, heldT: 0, lit: 0,
  alert: null, alertT: 0, next: 1600, incoming: 0, walk: { x: 158, y: 138, dx: 0, dy: 0 }, sound: false, clock: 0,
};
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const still = () => motion.matches;
let dirty = true;

function go(phase) { S.phase = phase; S.t = 0; dirty = true; announce(); }
const byFreq = (freq) => PEOPLE.find((id) => CONTACTS[id].freq === freq) || null;
const speechMs = (text) => 350 + text.length * 48;
const speaking = () => S.phase === "call" && !S.fading && S.turnT < speechMs(S.script[S.turn][1]);

/* ---- actions: the pad of the game, by its own names in the manual (B) ---- */
function begin(id, via) {
  const n = S.made[id] || 0, calls = CONTACTS[id].calls;
  S.made[id] = n + 1;
  Object.assign(S, { contact: id, via, script: calls[Math.min(n, calls.length - 1)], turn: 0, turnT: 0, fading: false, freq: CONTACTS[id].freq });
  go("open");
  if (via !== "in") S.t = T.bars;
}
function talk() {
  if (!S.memory.includes(S.contact)) S.memory.push(S.contact);
  go("call");
}
function nextTurn() {
  S.fading = false; S.turnT = 0; S.turn++; dirty = true;
  if (S.turn < S.script.length) return announce();
  S.turn = S.script.length - 1;
  go("close");
}
/* the panel goes out, then the figures, then black (A-) */
function leave() { S.next = 7000; if (still()) go("field"); else go("leave"); }
function transmit(via) { S.via = via; S.held = 0; go("connect"); }

function press(action) {
  dirty = true;
  if (action === "sound") return setSound(!S.sound);
  switch (S.phase) {
    case "field":
      if (action === "select" || (action === "ok" && S.alert)) {
        const id = S.alert;
        S.alert = null; S.walk.dx = S.walk.dy = 0;
        if (id) { S.incoming++; begin(id, "in"); } else { S.via = null; go(still() ? "idle" : "enter"); }
      } else if (action === "left" || action === "right") S.walk.dx = action === "left" ? -1 : 1;
      else if (action === "up" || action === "down") S.walk.dy = action === "up" ? -1 : 1;
      break;
    case "idle":
      if (action === "left" || action === "right") { S.held = action === "left" ? -1 : 1; S.heldT = T.step - T.wait; tune(S.held); }
      else if (action === "up" || action === "ok") transmit("ptt");
      else if (action === "down") { S.held = 0; S.sel = 0; go("memory"); }
      else if (action === "select" || action === "back") { S.held = 0; leave(); }
      break;
    case "memory": {
      const n = S.memory.length, was = S.sel;
      if (action === "left" && S.sel % 2) S.sel--;
      else if (action === "right" && S.sel % 2 === 0 && S.sel + 1 < n) S.sel++;
      else if (action === "up" && S.sel > 1) S.sel -= 2;
      else if (action === "down" && S.sel + 2 < n) S.sel += 2;
      else if (action === "ok") { S.freq = CONTACTS[S.memory[S.sel]].freq; transmit("memory"); }
      else if (action === "back" || action === "select") go("idle");
      if (was !== S.sel) announce();
      break;
    }
    case "open": if (action === "ok" && S.t > 60) talk(); break;
    case "call": if (action === "ok" && !S.fading) { S.fading = true; S.turnT = 0; if (still()) nextTurn(); } break;
    case "none": if (action === "ok" || action === "back") go("idle"); break;
  }
}
function release(action) {
  if (action === "left" || action === "right") { S.held = 0; S.walk.dx = 0; }
  if (action === "up" || action === "down") S.walk.dy = 0;
}
/* 0.01 at a time (A-). The dial goes round at its ends (I). */
function tune(step) {
  S.freq = S.freq + step > HIGH ? LOW : S.freq + step < LOW ? HIGH : S.freq + step;
  S.lit = step; S.litT = 0; dirty = true; announce();
}

/* ---- time ---- */
function advance(ms) {
  S.t += ms; S.clock += ms;
  if (S.lit && !S.held && (S.litT += ms) > 130) { S.lit = 0; dirty = true; }
  switch (S.phase) {
    case "field": {
      const w = S.walk, step = ms * .032;
      w.x = Math.min(206, Math.max(98, w.x + w.dx * step)); w.y = Math.min(170, Math.max(96, w.y + w.dy * step));
      if (S.alert) { S.alertT += ms; if (S.sound && S.alertT - S.rung > 2600) { S.rung = S.alertT; ring(); } }
      else if ((S.next -= ms) <= 0) { S.alert = INCOMING[S.incoming % INCOMING.length]; S.alertT = 0; S.rung = 0; if (S.sound) ring(); announce(); }
      dirty = true;
      break;
    }
    case "idle":
      if (exitOn(S.t) !== exitOn(S.t - ms)) dirty = true;
      if (S.held) for (S.heldT += ms; S.heldT >= T.step; S.heldT -= T.step) tune(S.held);
      break;
    case "memory": if (S.t < T.rows + 100) dirty = true; break;
    case "enter": dirty = true; if (S.t >= T.enter) go("idle"); break;
    case "leave": dirty = true; if (S.t >= T.leave) go("field"); break;
    case "connect":
      if (S.t < T.fold + 100) dirty = true;
      if (S.t >= (still() ? 500 : T.connect)) { const id = byFreq(S.freq); if (id) begin(id, S.via); else go("none"); }
      break;
    case "none": if (S.t >= T.none) go("idle"); break;
    case "open": dirty = true; if (still() || S.t >= T.talk) talk(); break;
    case "call": dirty = true; S.turnT += ms; if (S.fading && S.turnT >= T.cut) nextTurn(); break;
    case "close": dirty = true; if (still() || S.t >= T.close) { if (S.via === "in") leave(); else go("idle"); } break;
  }
}

/* ---- picture ---- */
const small = document.createElement("canvas");
small.width = W; small.height = H;
const g = small.getContext("2d");
const screen = $("screen"), out = screen.getContext("2d");
screen.width = W * ZOOM; screen.height = H * ZOOM;

const box = (x, y, w, h, colour) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };

/* Draws bitmap letters; `width` stretches the wide ones for the call plate. */
function letters(font, text, x, y, colour, { pitch, gap = 1, width, halo } = {}) {
  const paint = (dx, dy, c) => {
    g.fillStyle = c;
    let left = x;
    for (const ch of text) {
      if (ch === " ") { left += 3 + gap; continue; }
      const rows = font[ch].split(" "), n = rows[0].length, w = width || n;
      rows.forEach((row, j) => { for (let i = 0; i < w; i++) if (row[Math.floor(i * n / w)] === "#") g.fillRect(left + i + dx, y + j + dy, 1, 1); });
      left += pitch || w + gap;
    }
  };
  if (halo) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) paint(dx, dy, halo);
  paint(0, 0, colour);
}

/* Each segment is two pixels thick and meets its neighbours at the corners. */
function segments(x, y, w, h, bits, k) {
  const m = h >> 1;
  const bar = (on, bx, by, bw, bh) => { if (bits & on) g.fillRect(bx - k, by - k, bw + 2 * k, bh + 2 * k); };
  bar(1, x + 2, y, w - 4, 1); bar(1, x + 1, y + 1, w - 2, 1);
  bar(8, x + 1, y + h - 2, w - 2, 1); bar(8, x + 2, y + h - 1, w - 4, 1);
  bar(64, x + 2, y + m - 1, w - 4, 1); bar(64, x + 1, y + m, w - 2, 1);
  bar(2, x + w - 2, y + 2, 2, m - 3); bar(4, x + w - 2, y + m + 2, 2, h - m - 4);
  bar(16, x, y + m + 2, 2, h - m - 4); bar(32, x, y + 2, 2, m - 3);
}
/* Two small figures and three large ones, over dark eights (A-). */
const CELLS = [[139, 80, 8, 15], [149, 80, 8, 15], [160, 78, 9, 17], [175, 78, 9, 17], [187, 78, 9, 17]];
function dial() {
  const text = String(S.freq);
  CELLS.forEach((cell, i) => {
    const on = SEGMENTS[text[i]];
    g.fillStyle = C.off; segments(...cell, 127 & ~on, 0);
    g.fillStyle = C.halo; segments(...cell, on, 1);
    g.fillStyle = C.digit; segments(...cell, on, 0);
  });
  box(170, 92, 4, 4, C.halo); box(171, 93, 2, 2, C.digit);
}

function bars(level) {
  BARS.forEach(([y, rows], i) => {
    const lit = BARS.length - i <= level;
    rows.forEach((w, j) => {
      box(121, y + j, w, 1, lit ? C.bar : C.off);
      if (lit) { box(120 + w, y + j, 1, 1, C.barEdge); box(120, y + j, 1, 1, "#315c40"); }
    });
    if (lit && i && BARS.length - i + 1 <= level) box(121, y - 1, rows[0], 1, C.barGap);
  });
}

function panel({ wide, level = 0, ptt, memory, lit = 0 }) {
  const L = wide ? 23 : 77, R = wide ? 294 : 240;
  for (const y of [30, 118]) { box(L, y, 126 - L, 1, C.box); box(192, y, R - 191, 1, C.box); }
  box(L, 31, 1, 87, C.line); box(R, 31, 1, 87, C.line);
  for (const y of [38, 110]) { box(90, y, 36, 1, C.box); box(192, y, 36, 1, C.box); }
  for (const y of [30, 109]) box(128, y, 62, 10, C.box);
  letters(WIDE, "PTT", 143, 32, ptt ? C.label : C.off, { pitch: 12, halo: ptt && C.halo });
  letters(WIDE, "MEMORY", 133, 111, memory ? C.label : C.off, { pitch: 9, halo: memory && C.halo });
  box(115, 47, 88, 1, C.rail); box(115, 100, 88, 1, C.rail);
  for (const x of [115, 198]) { box(x, 48, 5, 1, C.rail); box(x, 99, 5, 1, C.rail); }
  box(119, 50, 80, 48, C.box);
  bars(level);
  for (const side of [-1, 1]) {
    box(side < 0 ? 89 : 204, 68, 25, 11, C.box);
    for (let j = 0; j < 10; j++) {
      const w = 1 + 2 * Math.min(j, 9 - j);
      box(side < 0 ? 106 - w : 213, 69 + j, w, 1, lit === side ? C.arrow : C.off);
    }
  }
}

/* Green scale of the portraits: tones measured by the dossier, dark to light (A-). */
const RAMP = [[0, 0, 0, 0], [.2, 24, 56, 40], [.3, 32, 64, 48], [.45, 48, 96, 72], [.72, 92, 196, 141], [1, 189, 253, 221]];
const PALETTE = Array.from({ length: 256 }, (_, i) => {
  const t = i / 255, k = Math.max(1, RAMP.findIndex((r) => t <= r[0])), a = RAMP[k - 1], b = RAMP[k], u = (t - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * u);
});
const faces = new Map();
function faceCanvas(id, shape, blink) {
  const key = id + shape + blink;
  if (faces.has(key)) return faces.get(key);
  const P = window.GALENA_PORTRAITS, tone = P.tones(id, shape, blink), c = document.createElement("canvas");
  c.width = P.W; c.height = P.H;
  const x2 = c.getContext("2d"), image = x2.createImageData(P.W, P.H);
  for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) {
    const rgb = PALETTE[Math.round(tone[y * P.W + x] * 255)], edge = Math.min(x, y, P.W - 1 - x, P.H - 1 - y);
    const grain = ((x + y) % 2 ? 4 : -4) + (y % 2 ? 2 : -2), at = (y * P.W + x) * 4;
    for (let n = 0; n < 3; n++) {
      let v = rgb[n] + (rgb[n] > 12 ? grain : 0);
      if (edge === 0) v = v * .3 + [60, 128, 92][n];       /* bright rim, #5cc48d in the dossier (A-) */
      else if (edge < 3) v += [18, 40, 28][n] / edge;
      image.data[at + n] = v;
    }
    image.data[at + 3] = 255;
  }
  x2.putImageData(image, 0, 0);
  faces.set(key, c);
  return c;
}
const GLOW = ["#254e38", "#173123", "#0b1911", "#050a07"];   /* #5cc48d fading out */
function portrait(id, x, height, talking) {
  const k = S.clock, shape = talking && !still() ? [0, 1, 2, 1, 0, 2, 1][Math.floor(k / 95) % 7] : 0;
  const blink = !still() && (k + (id === "you" ? 1700 : 0)) % 4300 < 130;
  if (height <= 0) return;
  const h = Math.max(2, Math.round(89 * height)), y = Math.round(74.5 - h / 2);
  GLOW.forEach((colour, i) => {
    const n = i + 1;
    box(x, y - n, 52, 1, colour); box(x, y + h + i, 52, 1, colour); box(x - n, y, 1, h, colour); box(x + 52 + i, y, 1, h, colour);
  });
  for (let j = 1; j <= 4; j++) for (let i = 1; i <= 4; i++) {
    const colour = GLOW[Math.round(Math.hypot(i, j)) - 1];
    if (colour) for (const px of [x - i, x + 51 + i]) for (const py of [y - j, y + h - 1 + j]) box(px, py, 1, 1, colour);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(faceCanvas(id, shape, blink), x, y, 52, h);
  /* one grey line climbs through both portraits from time to time (A-) */
  const at = 118 - Math.floor((k % 3600) / 17);
  if (!still() && height === 1 && at > 31) { g.globalAlpha = .45; box(x + 1, at, 50, 1, "#8a9a90"); g.globalAlpha = 1; }
}

/* Dialogue: a system sans serif on the small grid, whole-pixel steps. At 13 px
   it keeps the width of six lines of clip SD within 5 px (A-). */
const SANS = '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif';
function spread(text, size, gap, weight = "") {
  g.font = `${weight} ${size}px ${SANS}`;
  let x = 0;
  const at = [...text].map((ch) => { const here = x; x += Math.round(g.measureText(ch).width) + gap; return here; });
  return { at, width: x - gap, font: g.font };
}
function sans(text, x, y, colour, size, gap, weight) {
  const line = spread(text, size, gap, weight);
  g.fillStyle = colour;
  [...text].forEach((ch, i) => g.fillText(ch, x + line.at[i], y));
}
/* The block is centred, its lines start at the same x; no box around it (A-). */
function dialogue(text) {
  const lines = text.split("\n"), width = Math.max(...lines.map((l) => spread(l, 13, 0).width)), x = Math.round(159 - width / 2);
  lines.forEach((l, i) => sans(l, x, 149 + i * 18, C.text, 13, 0));
}

const slot = (i, open = 1) => ({ x: i % 2 ? 164 : 26, y: 135 + Math.round((i >> 1) * 20 * open) });
/* The rows slide out from behind the first one, and back when a call starts (A-). */
function memoryWindow(open) {
  /* frame, boxes and lines: described in the dossier on the PC version (A-, clip MW);
     too dark to be seen in clip SD, so provisional for PlayStation */
  box(16, 118, 110, 1, C.box); box(192, 118, 113, 1, C.box); box(16, 119, 1, 98, C.line); box(304, 119, 1, 98, C.line); box(16, 217, 289, 1, C.box);
  for (let i = 7; i >= 0; i--) {
    const { x, y } = slot(i, open), id = S.memory[i], on = i === S.sel;
    if (open < 1) box(x - 2, y - 2, 131, 13, "#000");
    box(x - 2, y - 1, 34, 9, C.tagBox); box(x + 36, y + 11, 92, 1, C.box);
    if (!id) continue;
    const f = String(CONTACTS[id].freq);
    letters(SMALL, `${f.slice(0, 3)}.${f.slice(3)}`, x, y + 1, on ? C.digit : C.tag);
    if (on) { g.shadowColor = "#5cc48d"; g.shadowBlur = 3; }
    sans(CONTACTS[id].name, x + 37, y + 8, on ? C.chosen : C.name, 11, 1, on ? "bold" : "");
    g.shadowBlur = 0;
  }
}

/* The place where the visitor stands: own drawing, seen from above. */
let place = null;
function scenery() {
  if (place) return place;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const p = c.getContext("2d");
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const f = (colour, ...pts) => { p.fillStyle = colour; p.beginPath(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); p.fill(); };
  const q = (colour, x, y, w, h) => { p.fillStyle = colour; p.fillRect(x, y, w, h); };
  q("#0d1012", 0, 0, W, H);
  f("#1b2022", [70, 78], [232, 78], [240, 192], [58, 192]);                     /* walkway */
  for (let i = 0; i < 7; i++) f("#14191b", [70 - i * 1.8, 92 + i * 16], [233 + i * 1.1, 92 + i * 16], [233 + i * 1.1, 93 + i * 16], [70 - i * 1.8, 93 + i * 16]);
  f("#2a3536", [200, 100], [234, 100], [241, 150], [204, 150]); f("#0a0d0e", [204, 150], [241, 150], [241, 158], [208, 158]);
  f("#232a2f", [0, 0], [246, 0], [236, 74], [0, 74]); f("#343c49", [0, 27], [242, 27], [241, 32], [0, 32]); f("#0b0e10", [0, 74], [236, 74], [234, 82], [70, 82]);
  for (let x = 12; x < 240; x += 31) q("#1a2024", x, 0, 2, 74);
  /* the valve house door, with a number painted on it */
  q("#0a0c0d", 194, 34, 38, 44); q("#27403f", 196, 36, 34, 42); q("#1d302f", 213, 36, 1, 42); q("#7f8f88", 224, 58, 3, 2); q("#91b0a6", 192, 33, 42, 1);
  p.globalAlpha = .25; f("#9fc6bd", [196, 78], [230, 78], [226, 96], [190, 96]); p.globalAlpha = 1;
  /* pipe on the left */
  for (let i = 0; i < 15; i++) { const v = Math.sin((i + .5) / 15 * Math.PI) ** 1.4; q(`rgb(${18 + v * 40},${20 + v * 44},${26 + v * 56})`, 36 + i, 52, 1, 126); q(`rgb(${18 + v * 40},${20 + v * 44},${26 + v * 56})`, 36 + i, 44 + i, 60 - i, 1); }
  for (const y of [84, 128, 170]) { q("#0d0f13", 33, y, 21, 5); q("#4d5668", 33, y, 21, 1); }
  /* parapet, lake and cracked ice on the right */
  f("#0a0d10", [246, 0], [320, 0], [320, 224], [262, 224], [241, 82]); f("#39434a", [236, 74], [242, 74], [262, 224], [252, 224]);
  p.strokeStyle = "#1c2a30"; p.lineWidth = 1; p.beginPath();
  for (const l of [[262, 60, 290, 82, 284, 120, 318, 140], [290, 82, 319, 70], [284, 120, 268, 160, 296, 190, 290, 224], [296, 190, 319, 184]]) { p.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) p.lineTo(l[i], l[i + 1]); }
  p.stroke();
  /* wall lamp below: a pool of cold light */
  q("#0d1112", 58, 192, 200, 32); f("#1b2528", [62, 196], [180, 196], [190, 224], [70, 224]); f("#28333a", [184, 196], [232, 196], [240, 224], [194, 224]);
  const glow = p.createRadialGradient(112, 203, 2, 112, 203, 46);
  glow.addColorStop(0, "rgba(196,236,242,.95)"); glow.addColorStop(.3, "rgba(110,170,184,.7)"); glow.addColorStop(1, "rgba(40,80,90,0)");
  p.fillStyle = glow; p.fillRect(60, 190, 124, 34); q("#bfe6df", 92, 186, 34, 1); q("#0e2a28", 60, 188, 178, 2);
  /* snow on the edges and grain everywhere */
  for (let i = 0; i < 260; i++) { const x = r() * 240, y = r() < .5 ? 80 + r() * 8 : 182 + r() * 8; q("rgba(150,170,184,.16)", x | 0, y | 0, 1 + r() * 4 | 0, 1); }
  for (let i = 0; i < 9000; i++) q(r() < .5 ? "rgba(0,0,0,.2)" : "rgba(120,150,160,.055)", r() * W | 0, r() * H | 0, 1 + (r() * 2 | 0), 1);
  return (place = c);
}
function field() {
  g.drawImage(scenery(), 0, 0);
  letters(SMALL, "144.93", 198, 44, "#a9b8a4");
  const { x: fx, y: fy, dx, dy } = S.walk, x = Math.round(fx), y = Math.round(fy), step = (dx || dy) && Math.floor(S.clock / 160) % 2;
  g.globalAlpha = .55; box(x - 5, y + 9, 12, 3, "#000"); g.globalAlpha = 1;
  box(x - 3, y + 6 - step, 3, 5, "#0a0c10"); box(x + 1, y + 5 + step, 3, 5, "#0a0c10");
  box(x - 4, y - 2, 9, 9, "#232c3a"); box(x - 4, y - 2, 3, 9, "#3a475a"); box(x - 3, y - 8, 7, 7, "#6d6a60"); box(x - 2, y - 7, 5, 5, "#1b1a1c"); box(x - 3, y - 8, 3, 2, "#a49c88");
  for (let i = 0; i < 46; i++) {
    const k = still() ? 0 : S.clock, sx = (i * 73 + k * (.004 + i % 5 * .003)) % W, sy = (i * 131 + k * (.012 + i % 4 * .006)) % H;
    box(sx | 0, sy | 0, 1, 1, i % 3 ? "#6d7a92" : "#a3b0c4");
  }
  /* a fixed place on the screen, and red light added to the scene (A-) */
  if (S.alert && (still() || plateOn(S.alertT))) {
    g.globalCompositeOperation = "lighter"; box(127, 49, 60, 12, C.plate); g.globalCompositeOperation = "source-over";
    letters(WIDE, "CALL", 133, 52, C.plateInk, { width: 11, pitch: 13 });
    letters(SMALL, "PUSH SELECT", 124, 63, C.push);
  }
}

const ramp = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
function draw() {
  box(0, 0, W, H, "#000");
  const p = S.phase, t = S.t, wide = p === "call" || p === "close" || (p === "open" && t >= T.portraits);
  if (p === "field") field();
  else {
    /* figures first and last, with the panel between them (A-) */
    let figures = 1, frame = 1, level = 0;
    if (p === "enter" || (p === "open" && S.via === "in")) { figures = ramp(t, T.digits, T.panel); frame = ramp(t, T.panel, T.panel + 40); }
    if (p === "leave") { const wait = S.via === "in" ? 230 : 0; frame = 1 - ramp(t, wait, wait + 70); figures = 1 - ramp(t, wait + 200, wait + 430); }
    if (p === "open" && t >= T.bars) level = Math.min(9, 1 + Math.floor((t - T.bars) / 67));
    /* the bars follow the voice (dossier, A-) and rest at eight (A-); the exact values are the tribute's */
    if (p === "call") level = speaking() && !still() ? 5 + Math.floor(2.5 + 2.4 * Math.sin(S.clock / 61) * Math.sin(S.clock / 173 + 1)) : 8;
    const busy = ["connect", "none", "open", "call", "close"].includes(p);
    g.globalAlpha = frame;
    if (frame) panel({ wide, level, ptt: busy && S.via === "ptt", memory: p === "memory" || (busy && S.via === "memory"), lit: S.held || S.lit });
    g.globalAlpha = figures;
    if (figures) dial();
    g.globalAlpha = 1;
  }
  if (p === "idle" && (still() || exitOn(t))) letters(SMALL, "PRESS SELECT TO EXIT", 104, 130, C.exit);
  if (p === "memory") memoryWindow(still() ? 1 : ramp(t, 40, T.rows));
  if (p === "connect" && S.via === "memory" && !still() && t < T.fold) memoryWindow(1 - t / T.fold);
  if (p === "none") dialogue("NO RESPONSE");
  if (wide) {
    /* from a thin strip to a little too tall, then to size, the right one a frame
       before the left; closing is the reverse (A-) */
    const grow = (u) => (p === "open" ? ramp(u, T.portraits, T.talk) * 1.05 : p === "close" ? 1 - ramp(t, 0, T.close - 30) : 1);
    const turn = p === "call" && S.script[S.turn];
    portrait(S.contact, 30, grow(t - 33), turn && turn[0] === "<" && speaking());
    portrait("you", 236, grow(t), turn && turn[0] === ">" && speaking());
    /* the text changes at once, with one empty frame in between (A-) */
    if (turn && !S.fading) {
      dialogue(turn[1]);
      if (S.turnT >= T.marker) for (let j = 0; j < 4; j++) box(283 + j, 206 + j, 8 - 2 * j, 1, C.mark);
    }
  }
  out.imageSmoothingEnabled = false;
  out.drawImage(small, 0, 0, W * ZOOM, H * ZOOM);
}

/* ---- words for the page, outside the picture ---- */
const mhz = (f) => `${String(f).slice(0, 3)}.${String(f).slice(3)}`;
function announce() {
  const p = S.phase, who = S.contact && CONTACTS[S.contact];
  const hint = {
    field: S.alert ? "Incoming call. Press Select to answer." : "Night watch on the dam. Walk with the arrows, or press Select to open the radio.",
    idle: `Dial at ${mhz(S.freq)}. Tune with left and right, then transmit. Down opens the memory.`,
    memory: () => { const c = CONTACTS[S.memory[S.sel]]; return `Memory: ${c.name}, ${c.role}, ${mhz(c.freq)}. Press Call to talk, or Select to go back.`; },
    connect: `Calling ${mhz(S.freq)}.`,
    none: `No response on ${mhz(S.freq)}.`,
    open: () => `${who.name}, ${who.role}, on ${mhz(S.freq)}.`,
    call: () => `On the air with ${who.name}, ${who.role}. Next moves the talk on.`,
    close: "End of the call.",
    enter: "Opening the radio.",
    leave: "Closing the radio.",
  }[p];
  $("status").textContent = typeof hint === "function" ? hint() : hint;
  if (p === "call") { const [side, text] = S.script[S.turn]; $("spoken").textContent = `${side === "<" ? who.name : "You"}: ${text.replace(/\n/g, " ")}`; }
  $("ok").textContent = { memory: "Call", call: "Next", open: "Next", none: "Close" }[p] || (S.alert ? "Answer" : "Transmit");
  const live = {
    left: ["field", "idle", "memory"], right: ["field", "idle", "memory"], up: ["field", "idle", "memory"], down: ["field", "idle", "memory"],
    select: ["field", "idle", "memory"], ok: ["idle", "memory", "call", "open", "none"],
  };
  for (const id in live) $(id).setAttribute("aria-disabled", String(!(live[id].includes(p) || (id === "ok" && S.alert))));
}

/* ---- sound: own ring, off until the visitor asks for it ---- */
let audio = null;
function setSound(on) {
  S.sound = on;
  $("sound").setAttribute("aria-pressed", String(on));
  $("sound").textContent = on ? "Ring on" : "Ring off";
  if (on) { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); if (S.phase === "field" && S.alert) { S.rung = S.alertT; ring(); } }
}
/* Three soft falling notes, not the two-tone ring of the game. */
function ring() {
  [784, 659, 523].forEach((hz, i) => {
    const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * .17;
    osc.type = "triangle"; osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(.12, at + .02); gain.gain.exponentialRampToValueAtTime(.001, at + .42);
    osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + .45);
  });
}

/* ---- keyboard, pointer and buttons ---- */
const KEYS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Enter: "ok",  s: "select", S: "select", Escape: "back", Backspace: "back" };
function onKey(e) {
  const action = KEYS[e.key];
  if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
  if (action === "ok" && e.target && e.target.closest && e.target.closest("a, button")) return;
  e.preventDefault();
  if (!e.repeat) press(action);
}
window.addEventListener("keydown", onKey);
window.addEventListener("keyup", (e) => { if (KEYS[e.key]) release(KEYS[e.key]); });
window.addEventListener("blur", () => { release("left"); release("up"); });

/* What a point of the picture does. Areas are larger than the drawing. */
function actionAt(x, y) {
  const inside = (l, t, r, b) => x >= l && x <= r && y >= t && y <= b;
  if (S.phase === "field") return S.alert && inside(110, 36, 204, 80) ? "select" : null;
  if (S.phase === "call" || S.phase === "open" || S.phase === "none") return "ok";
  if (S.phase === "memory") {
    for (let i = 0; i < S.memory.length; i++) { const s = slot(i); if (inside(s.x - 6, s.y - 6, s.x + 130, s.y + 13)) return i; }
    return inside(120, 100, 198, 124) ? "back" : null;
  }
  if (S.phase !== "idle") return null;
  if (inside(78, 50, 118, 98)) return "left";
  if (inside(199, 50, 240, 98)) return "right";
  if (inside(118, 20, 200, 46)) return "up";
  if (inside(118, 102, 200, 126)) return "down";
  return inside(90, 127, 228, 144) ? "select" : null;
}
function point(e) {
  const r = screen.getBoundingClientRect();
  return actionAt((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H);
}
let pointed = null;
screen.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  pointed = point(e);
  if (typeof pointed === "number") { S.sel = pointed; pointed = "ok"; }
  if (pointed) { e.preventDefault(); press(pointed); }
});
screen.addEventListener("pointermove", (e) => { screen.style.cursor = point(e) === null ? "default" : "pointer"; });
for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, () => { if (pointed) release(pointed); pointed = null; });

for (const id of ["left", "right", "up", "down", "select", "ok", "sound"]) {
  const b = $(id);
  /* the arrows act while they are held; a click without a pointer is the keyboard */
  if (["left", "right", "up", "down"].includes(id)) {
    b.addEventListener("pointerdown", (e) => { if (!e.button) { pointed = id; press(id); } });
    b.addEventListener("click", (e) => { if (e.detail === 0) { press(id); setTimeout(() => release(id), S.phase === "field" ? 260 : 40); } });
  } else b.addEventListener("click", () => press(id));
}

let last = 0;
function frame(now) {
  advance(Math.min(100, now - (last || now)));
  last = now;
  if (dirty) { dirty = false; draw(); }
  window.requestAnimationFrame(frame);
}
motion.addEventListener("change", () => { dirty = true; });
announce();
window.requestAnimationFrame(frame);

/* Hooks for tests and captures; not part of the picture. */
window.GALENA = { S, T, plateOn, CONTACTS, INCOMING, BARS, press, release, advance, draw, actionAt, begin, go, still };
