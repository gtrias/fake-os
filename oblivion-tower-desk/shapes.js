"use strict";
/* What each screen looks like, as SVG text. Units are the pixels of the
   1280 x 720 renders, so a position here can be read on the frame. Shapes that
   belong to the film (logo, ships, drones, tower, portrait, map) are replaced
   by the tribute's own. Behaviour is in app.js. */

const C = {
  bg: "#0c0c0c", line: "#8fb4be", dim: "#4e646b", faint: "#2c3a40", node: "#c4e6ec",
  text: "#7ba3ac", soft: "#54727b", dark: "#33444a", cyan: "#8fd6e2", deep: "#5db8c8",
  cream: "#f0f3cc", white: "#d8fbf8", hot: "#fe6b4b", box: "#354449", olive: "#8d916c",
};

/* The table grid: blocks of 16.67 units, lines every four blocks. */
const BLOCK = 50 / 3;
const gx = (c) => 800 / 3 + c * BLOCK;
const gy = (r) => 70 / 3 + r * BLOCK;

const n2 = (v) => +v.toFixed(2);
const attrs = (o) => Object.entries(o).map(([k, v]) => v == null ? "" : ` ${k}="${v}"`).join("");
const g = (inner, o = {}) => `<g${attrs(o)}>${inner}</g>`;
const line = (x1, y1, x2, y2, stroke = C.line, w = 1, o = {}) => `<path d="M${n2(x1)} ${n2(y1)}L${n2(x2)} ${n2(y2)}" stroke="${stroke}" stroke-width="${w}"${attrs(o)}/>`;
const path = (d, stroke = C.line, w = 1, o = {}) => `<path d="${d}" fill="${o.fill || "none"}" stroke="${stroke}" stroke-width="${w}"${attrs({ ...o, fill: null })}/>`;
const fill = (d, color, o = {}) => `<path d="${d}" fill="${color}"${attrs(o)}/>`;
const rect = (x, y, w, h, color, o = {}) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${color}"${attrs(o)}/>`;
const frame = (x, y, w, h, stroke, sw = 1, { fill: inside = "none", ...o } = {}) => rect(x, y, w, h, inside, { stroke, "stroke-width": sw, ...o });
const dot = (x, y, r = 1, color = C.node, o = {}) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${r}" fill="${color}"${attrs(o)}/>`;
const ring = (x, y, r, stroke = C.line, w = 1, o = {}) => dot(x, y, r, o.fill || "none", { stroke, "stroke-width": w, ...o, fill: null });

/* Text placed by the middle of its capitals, with the height of the capitals
   (0.643 of the size in this typeface). len fixes the width read on the frame. */
const text = (x, y, s, cap, color = C.text, o = {}) => {
  const { a, w, len, ls = 0.05, ...rest } = o;
  const size = cap / 0.643;
  return `<text x="${n2(x)}" y="${n2(y + cap / 2)}" font-size="${n2(size)}" fill="${color}" letter-spacing="${n2(size * ls)}"${attrs({ "text-anchor": a, "font-weight": w || (cap < 6 ? 700 : null), textLength: len, ...rest })}>${s}</text>`;
};

/* A rule of the table: bright up to the split, dimmer after it, with nodes. */
const rule = (x1, split, x2, y, one = C.line, two = C.dim, w = 1.1) =>
  line(x1, y, split, y, one, w) + (split < x2 ? line(split, y, x2, y, two, w) : "") +
  [x1, split, x2].map((x) => dot(x, y, 0.95)).join("");
const post = (x, y1, y2, mid = [], color = C.dim) => line(x, y1, x, y2, color, 1.3) + [y1, ...mid, y2].map((y) => dot(x, y, 0.95)).join("");
const notes = (y, list) => list.map(([x, a]) => rect(x - 0.9, y - 0.9, 1.8, 1.8, C.node) + text(x + 2.6, y, `${a} · <tspan fill="${C.line}">OK</tspan>`, 1.8, C.dim, { ls: 0.1 })).join("");
const tag = (x, y, w, h, s, cap, color, bg = C.box, o = {}) => rect(x, y, w, h, bg, { rx: 0.9 }) + text(x + w / 2, y + h / 2, s, cap, color, { a: "middle", ...o });
const button = (id, label, x, y, w, h, inner, o = {}) =>
  g(rect(x, y, w, h, "transparent") + inner, { "data-do": id, role: "button", tabindex: 0, "aria-label": label, class: "press", ...o });

/* ---- display letters: thin strokes, 100 units high, drawn for this page ---- */
const LETTERS = {
  A: [84, "M0 100L42 0L84 100M18 68H66"], C: [84, "M82 16A50 50 0 1 0 82 84"], D: [74, "M0 16V100H26A50 50 0 0 0 26 0H0"],
  E: [60, "M60 0H0V100H60M14 50H52"], F: [60, "M0 100V0H60M14 50H52"], H: [70, "M0 0V100M70 0V100M14 50H56"],
  I: [0, "M0 0V100"], L: [54, "M0 0V100H54"], N: [72, "M0 100V0L72 100V0"], O: [100, "M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0Z"],
  R: [58, "M0 100V0H32A26 26 0 0 1 32 53H14M34 53L58 100"], S: [56, "M54 0H25A25 25 0 0 0 25 50H31A25 25 0 0 1 31 100H2"],
  T: [62, "M0 0H62M31 14V100"], V: [80, "M0 0L40 100L80 0"], W: [116, "M0 0L29 100L58 10L87 100L116 0"], B: [58, "M0 0V100H33A26 26 0 0 0 33 48H14M0 0H30A24 24 0 0 1 32 48"],
  0: [64, "M20 0H44A20 20 0 0 1 64 20V80A20 20 0 0 1 44 100H20A20 20 0 0 1 0 80V20A20 20 0 0 1 20 0Z"], 1: [20, "M0 0H20V100"],
  2: [60, "M2 0H36A24 24 0 0 1 46 45L0 72V100H60"], 3: [58, "M0 0H33A25 25 0 0 1 33 50H14M33 50A25 25 0 0 1 33 100H0"],
  4: [66, "M50 100V0L0 74H66"], 5: [58, "M54 0H4V42H30A29 29 0 0 1 30 100H0"], 6: [62, "M44 0L6 52M31 38A31 31 0 1 0 31 100A31 31 0 1 0 31 38Z"],
  7: [58, "M0 0H58L16 100"], 8: [60, "M30 0A23 23 0 1 0 30 46A23 23 0 1 0 30 0ZM30 46A27 27 0 1 0 30 100A27 27 0 1 0 30 46Z"], 9: [62, "M18 100L56 48M31 62A31 31 0 1 0 31 0A31 31 0 1 0 31 62Z"],
  K: [60, "M0 0V100M58 0L14 50L60 100"], P: [58, "M0 100V0H32A27 27 0 0 1 32 54H14"], Y: [72, "M0 0L36 48L72 0M36 62V100"],
};
/* o.w is the stroke in units of the page, o.gap the space between letters. */
function word(s, x, y, cap, color, o = {}) {
  const k = cap / 100, gap = (o.gap ?? 20), list = [...s];
  const width = list.reduce((sum, ch) => sum + LETTERS[ch][0] + gap, -gap) * k;
  let at = o.a === "middle" ? x - width / 2 : o.a === "end" ? x - width : x;
  return g(list.map((ch) => {
    const d = `<path transform="translate(${n2(at)} ${n2(y - cap / 2)}) scale(${k})" d="${LETTERS[ch][1]}"/>`;
    at += (LETTERS[ch][0] + gap) * k;
    return d;
  }).join(""), { fill: "none", stroke: color, "stroke-width": n2((o.w || 1.2) / k), id: o.id });
}

/* ---- own pictograms, centred on 0 0 ---- */
const ICON = {
  /* drone: a bullet with an eye, nose to the left */
  drone: (color, k = 1) => g(fill("M-11.5 0L-2.6 -6.6H4.6A6.6 6.6 0 0 1 4.6 6.6H-2.6Z", color) + dot(3.8, 0, 3.5, "#0c0c0c88"), { transform: `scale(${k})` }),
  /* ship: a slim body, a straight wing with a pod at each tip, a tailplane */
  ship: (color, k = 1) => g(fill("M-20 -1.4L-6 -3.6H14A8 3.6 0 0 1 14 3.6H-6L-20 1.4Z", color) + fill("M-3 -13.5H4L8 -3H-1ZM-3 13.5H4L8 3H-1Z", color) + rect(-6, -16.4, 14, 4.6, color, { rx: 2.3 }) + rect(-6, 11.8, 14, 4.6, color, { rx: 2.3 }) + rect(-19, -6.4, 4, 12.8, color, { rx: 1 }) + fill("M11 -2H16A4 2 0 0 1 16 2H11Z", "#4f6f72"), { transform: `scale(${k})` }),
  /* mast: a pole on the rock with a round deck */
  mast: (color, k = 1) => g(fill("M-1.2 -13H1.2L2.6 15H-2.6Z", color) + fill("M-12 -8.5H12L8 -4H-8Z", color) + fill("M-5 -13.5H5V-11H-5Z", color) + line(0, -13, 0, -19, color, 1.2), { transform: `scale(${k})` }),
  /* barge: a flat raft with three blades of seagrass standing on it */
  barge: (a, b, c, k = 1) => g(fill("M-21 2H0V9H-15Z", b) + fill("M0 2H21L15 9H0Z", c) + fill("M-11 0C-13 -6 -10 -9 -13 -14C-6 -10 -6 -5 -7 0Z", a) + fill("M-2.4 0C-4 -7 0 -11 -2 -18C5 -12 4 -6 2.4 0Z", a) + fill("M7 0C6 -5 10 -8 8 -13C14 -9 13 -4 11 0Z", b), { transform: `scale(${k})` }),
  /* storm: an eye and two arms */
  storm: (color, k = 1) => g(ring(0, 0, 4.4, color, 3.4) + path("M-1 -8.6A9 9 0 0 1 8.2 1.5C8 6.5 4 11 -3 12.5", color, 2.6) + path("M1 8.6A9 9 0 0 1 -8.2 -1.5C-8 -6.5 -4 -11 3 -12.5", color, 2.6), { transform: `scale(${k})` }),
};

/* Emblem: light leaving a watchtower, in the three tones of the frame. */
const emblem = () => {
  const arc = (r1, r2, a1, a2) => {
    const p = (r, a) => `${n2(44 + r * Math.cos(a * Math.PI / 180))} ${n2(82 - r * Math.sin(a * Math.PI / 180))}`;
    return `M${p(r1, a1)}A${r1} ${r1} 0 0 0 ${p(r1, a2)}L${p(r2, a2)}A${r2} ${r2} 0 0 1 ${p(r2, a1)}Z`;
  };
  return fill(arc(41, 48, 3, 87), "#8edcec") + fill(arc(27, 35, 3, 87), C.white) + fill(arc(14, 21, 3, 87), "#6b929b") + dot(47.5, 78.5, 4.6, C.hot);
};

/* The officer on shore: flat facets, nobody in particular. */
const portrait = () => g(
  fill("M32 198V186L47 176L58 171H80L92 176L105.6 186V198Z", "#172126") +
  fill("M58 171L69 184L80 171L83 176L70 194H68L55 176Z", "#26343a") +
  path("M55.5 175L68 193M82.5 175L70 193", C.olive, 1.1) +
  fill("M61 160H77V172L69 183L61 172Z", "#7d6f66") +
  fill("M55 142L58 134L69 130L80 134L83 142L82 156L76 167L69 170L62 167L56 156Z", "#a5988d") +
  fill("M69 130L80 134L83 142L82 156L76 167L69 170Z", "#867a71") +
  fill("M56 153L62 158L69 156L76 158L82 153L80 165L74 172L69 174L64 172L58 165Z", "#59666b") +
  fill("M63 160.5H75L73 162.5H65Z", "#3d3230") +
  fill("M59.5 146.5H66.5V148.5H59.5ZM71.5 146.5H78.5V148.5H71.5Z", "#1d2529") +
  fill("M59 143.5H67V144.7H59ZM71 143.5H79V144.7H71Z", "#4c575b") +
  fill("M68 147L70 147L71 155H67Z", "#746860") +
  fill("M53 146C51 133 58 127 69 127S87 133 85 146L82 141L77 136H61L56 141Z", "#7f8d92") +
  fill("M69 127C80 127 87 133 85 146L82 141L77 136H69Z", "#5d6b70") +
  path("M54 149V145A15 16 0 0 1 84 145V149", "#2a3a41", 2.2) + rect(51.5, 146, 4.5, 9, "#2a3a41", { rx: 2 }) + rect(82, 146, 4.5, 9, "#2a3a41", { rx: 2 }) +
  path("M53 155C54 162 58 164 63 163.5", "#2a3a41", 1.3), { id: "portrait" });

const DEFS = (id) => `<defs>
  <pattern id="dots${id}" width="${BLOCK}" height="${BLOCK}" x="${-BLOCK / 2}" y="${6.9 - BLOCK / 2}" patternUnits="userSpaceOnUse"><rect x="7.9" y="7.9" width=".9" height=".9" fill="#2b454f"/></pattern></defs>`;
const base = (id, x, w) => DEFS(id) + rect(x, 0, w, 720, C.bg) + rect(x, 0, w, 720, `url(#dots${id})`);

/* Bars of a voice, as levels; app.js moves them. */
const bars = (id, count, x, step, y, up, both) => g(Array.from({ length: count }, (_, i) => {
  const at = x + i * step;
  const head = rect(at - 0.6, y - 0.6, 1.2, 1.2, C.node);
  return g(line(at, y, at, y, C.dim, 1) + head + (both ? head : "") + rect(at - 0.6, y - 0.6, 1.2, 1.2, "#90b7c0"));
}).join(""), { id, "data-up": up });

const speaker = (x, y) => [[-13.4, 5], [-8, 16], [-2.7, 18.6], [2.7, 18.6], [8, 16], [13.4, 11]].map(([dy, w], i) =>
  (i === 0 || i === 5) ? line(x - 11, y + dy, x - 1.8, y + dy, "#3c4e55", 2.6, { "stroke-linecap": "round" }) + line(x + 1.8, y + dy, x + 11, y + dy, "#3c4e55", 2.6, { "stroke-linecap": "round" })
    : line(x - w + 1, y + dy, x + w - 1, y + dy, "#3c4e55", 2.6, { "stroke-linecap": "round" })).join("");

/* ============ S1, left column ============ */
function tableLeft() {
  const row = (y, a, b, sub) => text(35.8, y, a, 6.7, C.dark, { len: 27.5 }) + text(67.6, y, b, 6.7, C.text, { "data-row": b }) + text(35.8, y + 6.4, sub, 1.7, C.soft, { ls: 0.12 });
  return base("L", 0, 246) +
    /* link with shore */
    line(27, 24.5, 112.5, 24.5) + line(112.5, 24.5, 224.8, 24.5, C.dim) + line(27, 24.5, 27, 34.6) + line(112.5, 24.5, 112.5, 34.6) +
    [[27, 24.5], [112.5, 24.5], [224.8, 24.5], [27, 34.6], [112.5, 34.6]].map(([x, y]) => dot(x, y, 0.95)).join("") +
    text(116, 30, "MAST LINK", 2.4, C.soft, { ls: 0.12 }) + emblem() +
    button("link", "Link with shore", 116, 36, 108, 38, g("", { id: "linkWord" })) +
    rule(112.5, 224.8, 224.8, 77.4) +
    text(168, 94.5, "00:00:00", 14.6, "#a9cbc9", { a: "middle", w: 500, ls: 0.09, id: "clock" }) +
    post(112.5, 89.7, 108.2) + post(224.8, 89.7, 100.2) + rule(112.5, 224.8, 224.8, 108.2, C.dim) +
    line(27, 89.7, 27, 134, C.dim, 1.3) + dot(27, 89.7, 0.95) + dot(27, 134, 0.95) +
    rule(27, 112.5, 112.5, 100.2, C.dim) + dot(33.7, 100.2, 1.6, C.hot) + dot(50.4, 100.2, 1.4, C.cream) + dot(67.2, 100.2, 1.2, C.cream) + ring(67.2, 100.2, 2.8, C.hot, 1.1) + dot(83.7, 100.2, 1.4, C.deep) + dot(100.4, 100.2, 1.4, C.cream) + ring(100.4, 100.2, 3.3, C.deep, 0.9) +
    rule(27, 112.5, 224.8, 112.7) + text(30, 116.6, "SHORE DESK", 2.2, C.dark, { ls: 0.12 }) +
    tag(119.2, 118.3, 49.5, 11.8, "OFFICER", 6.6, C.deep, C.box, { len: 36 }) + text(173.7, 124.2, "VOICE FEED", 6.6, C.text, { len: 50.5 }) +
    rule(112.5, 224.8, 224.8, 135.5) + portrait() +
    text(69, 165, "NO SIGNAL", 6, C.dim, { a: "middle", id: "noSignal", display: "none" }) +
    bars("voiceBars", 37, 124, 2.72, 166, 22, true) +
    text(122, 194.6, `2417 <tspan fill="${C.dark}">DATA PACKETS CARRIED</tspan>`, 2, C.text, { ls: 0.1 }) + text(224, 194.6, `2.6 <tspan fill="${C.dark}">DECIBELS HELD</tspan>`, 2, C.text, { ls: 0.1, a: "end" }) +
    post(112.5, 159.4, 199.1) + rule(27, 112.5, 224.8, 199.1) + rule(27, 112.5, 224.8, 203.1) + notes(208.3, [[27, "INTAKE"], [112.5, "REPORT"], [197.5, "SYSTEMS"]]) +
    /* mission */
    rule(27, 224.8, 224.8, 241.3, "#5f7981") + rule(27, 224.8, 224.8, 264.5, "#5f7981") +
    tag(30.5, 246.9, 45.8, 12.1, "MISSION:", 6.3, "#6b9099", C.box, { len: 39.5 }) + text(80.8, 253, "SEAGRASS SOWING WATCH", 6.4, C.cyan, { len: 140 }) +
    /* pilot */
    post(27, 283, 322) + post(117.2, 283.4, 322, [302.8]) + post(167.2, 283.4, 322, [302.8]) +
    text(38, 291, `PILOT Nº <tspan fill="${C.cream}">08</tspan>`, 8.2, C.text, { len: 62 }) + text(36.8, 303.4, "CALL SIGN: SIROCCO", 5, C.text, { len: 61.4 }) +
    line(36.8, 314.3, 79.2, 314.3, "#5f8f9f", 2.2) + line(79.2, 314.3, 97.5, 314.3, C.cream, 2.2) + line(36.8, 311, 36.8, 317) + line(97.5, 311, 97.5, 317) + [42, 48, 55, 61, 67, 73, 85, 91].map((x) => line(x, 312.4, x, 316.2, C.bg, 0.6)).join("") + fill("M67.5 307.6H73.5L70.5 311.2Z", C.hot) +
    [["64", "P", 291.5], ["41", "G", 302.3], ["18", "R", 313.2]].map(([a, b, y]) => text(135.6, y, a, 5.6, "#7d979e", { a: "middle" }) + text(150, y, b, 5.6, C.text, { a: "middle" })).join("") +
    line(143.7, 288, 143.7, 316, C.dim) + rule(127, 157.6, 157.6, 296.7, C.dim) + rule(127, 157.6, 157.6, 307.6, C.dim) + g(ICON.ship(C.white, 1.12), { transform: "translate(201 302.5)" }) +
    /* drones */
    post(27, 343.8, 398.4) + post(117.1, 343.8, 398.4, [358.9, 379.7]) + post(167.1, 343.8, 398.4, [358.9, 379.7]) +
    row(349.6, "DRONE", "PATROL", "ROUTE · FREE   GRID · ALL") + row(370.3, "DRONE", "SOWING", "BED · OPEN   DEPTH · LOW") + row(388.7, "DRONE", "FALLEN", "STATE · UNKNOWN   HELP · NEEDED") +
    g(ICON.drone(C.deep, 0.92), { transform: "translate(142.5 349.8)" }) + g(ICON.drone(C.cream, 0.92), { transform: "translate(142.5 370)" }) + g(ICON.drone(C.hot, 0.92), { transform: "translate(142.5 390.3)" }) +
    tag(174, 342.9, 49.5, 13.4, "DRONE ID", 6.7, "#6b9099", C.box, { len: 41 }) + text(198.5, 373.3, "", 8.2, C.cream, { a: "middle", id: "idNumber" }) + g("", { id: "idIcon", transform: "translate(200.5 389.3)" }) +
    /* barges */
    post(27, 424.9, 458.8) + post(117.1, 424.9, 458.8, [441.3]) + text(36.8, 434.2, "SEAGRASS", 7.6, C.text, { len: 55 }) + text(36.8, 445.7, "BARGES", 7.6, C.text, { len: 42 }) + text(36.8, 453.4, `CREW · <tspan fill="${C.dark}">NONE</tspan>`, 1.8, C.text, { ls: 0.12 }) +
    [[427.8, C.node], [434.9, C.cyan], [442.1, C.white], [448.8, C.hot], [455.5, C.dark]].map(([y, c]) => dot(103.7, y, 1.5, c)).join("") +
    [["SB1", "41 07 22", 429.4], ["SB2", "58 30 16", 440.4], ["SB3", "26 74 09", 451.2]].map(([a, b, y]) => text(124.3, y, a, 4.1, C.soft, { len: 10.5 }) + text(139, y, "+" + b, 4.1, C.text, { len: 25 }) + text(124.3, y + 4.2, "LOAD · ROOTS", 1.5, C.soft)).join("") +
    g(ICON.barge(C.cream, "#8edcec", "#6b929b", 0.98), { transform: "translate(200 442.5)" }) +
    /* storms */
    post(27, 481.5, 512.6) + post(117.1, 481.5, 512.6) + text(36.8, 491.6, "STORM", 7.3, C.text, { len: 38 }) + text(36.8, 502.6, "ZONES", 7.3, C.text, { len: 34 }) + text(74, 502.6, "NO FLIGHT · 2", 1.8, C.soft, { ls: 0.1 }) +
    [["WIND", 487.5], ["RAIN", 491.5], ["HAIL", 498], ["SEA", 504]].map(([s, y]) => text(100, y, s, 1.6, C.soft)).join("") +
    text(128, 491.8, `A1 – <tspan fill="${C.dark}">B12</tspan>`, 6.6, C.text, { len: 38 }) + text(128, 502.3, `<tspan fill="${C.dark}">E1</tspan> – G4`, 6.6, C.text, { len: 34 }) +
    line(177.3, 486.8, 177.3, 505.7, C.dark, 2.4) + line(177.3, 490.7, 177.3, 497.8, C.deep, 2.4) + g(ICON.storm(C.cream, 0.95), { transform: "translate(200 498)" }) +
    /* channels */
    rule(27, 224.8, 224.8, 540.6, "#5f7981") + rule(27, 224.8, 224.8, 564, "#5f7981") + tag(33.7, 545.4, 78.3, 13.8, "OPEN CHANNEL", 6.8, C.deep, C.box, { len: 68 }) + text(132, 552.4, `STATION Nº <tspan fill="${C.cream}">31</tspan>`, 6.8, C.deep, { len: 77 }) +
    text(71.8, 583.9, "SHORE", 8.1, C.dim, { a: "middle", ls: 0.1, id: "shoreName" }) + text(178.5, 583.9, "PILOT – 08", 8.1, C.deep, { a: "middle", ls: 0.08, id: "pilotName" }) + post(128.8, 581.5, 663, [622.6]) +
    bars("shoreBars", 32, 28.9, 2.8, 617.3, 17, false) + bars("pilotBars", 32, 136.7, 2.8, 617.3, 17, false) +
    button("shore", "Shore channel", 25, 628, 98, 38, speaker(46.3, 647.5) + g("", { id: "shoreSwitch" })) +
    button("pilot", "Pilot channel", 134, 628, 92, 38, speaker(156.5, 647.5) + g("", { id: "pilotSwitch" })) +
    rule(27, 112.5, 224.5, 686, C.dim, "#7f9ea7") + rule(27, 112.5, 224.5, 690, C.dim, "#7f9ea7") + notes(695, [[27, "INTAKE"], [112.5, "REPORT"], [141.8, "SYSTEMS"], [201.8, "SYSTEMS"]]);
}

/* ============ S1, the map ============
   Own coast, own closed zone: outlines in blocks of the measured grid. */
const OUTER = [[2, 6], [2, 4], [5, 4], [5, 3], [8, 3], [8, 4], [10, 4], [10, 2], [14, 2], [14, 1], [19, 1], [19, 2], [22, 2], [22, 1], [26, 1], [26, 2], [29, 2], [29, 3], [38, 3], [38, 2], [40, 2], [40, 1], [45, 1], [45, 2], [48, 2], [48, 4], [50, 4], [50, 7], [49, 7], [49, 19],
  [51, 19], [51, 24], [50, 24], [50, 26], [51, 26], [51, 31], [48, 31], [48, 33], [46, 33], [46, 32], [41, 32], [41, 33], [37, 33], [37, 35], [33, 35], [33, 34], [30, 34], [30, 35], [24, 35], [24, 33], [20, 33], [20, 32], [17, 32], [17, 33], [14, 33],
  [14, 34], [12, 34], [12, 35], [9, 35], [9, 34], [7, 34], [7, 33], [4, 33], [4, 31], [2, 31], [2, 28], [3, 28], [3, 26], [2, 26], [2, 21], [1, 21], [1, 17], [2, 17], [2, 14], [1, 14], [1, 9], [2, 9]];
const CLOSED = [...OUTER.slice(0, 29), [49, 12], [48, 12], [46, 10], [46, 6], [44, 4], [38, 4], [36, 6], [31, 6], [29, 8], [24, 8], [24, 7], [20, 7], [17, 10], [17, 11], [12, 11], [10, 13], [10, 15], [8, 17], [8, 19], [6, 21], [6, 27], [7, 27], [7, 30], [9, 30], [10, 29], [15, 29], [17, 31], ...OUTER.slice(OUTER.findIndex(([c, r]) => c === 17 && r === 32))];
const blocks = (list) => "M" + list.map(([c, r]) => `${n2(gx(c))} ${n2(gy(r))}`).join("L") + "Z";

function lattice() {
  let out = "", nodes = "", spots = "";
  const rows = [4, 8, 12, 16, 20, 24, 28, 32], letters = "ABCDEFG";
  /* the first line and the middle row are cut to leave room for the labels */
  for (let c = 4; c <= 48; c += 4) {
    if (c === 4) for (let i = 0; i < 7; i++) out += line(gx(4), gy(rows[i]), gx(4), gy(rows[i] + 1.4), C.olive) + line(gx(4), gy(rows[i] + 2.6), gx(4), gy(rows[i] + 4), C.olive);
    else out += line(gx(c), gy(4), gx(c), gy(32), C.olive);
  }
  for (const r of rows) {
    if (r === 20) for (let c = 4; c < 48; c += 4) out += line(gx(c), gy(20), gx(c + 1.4), gy(20), C.olive) + line(gx(c + 2.6), gy(20), gx(c + 4), gy(20), C.olive);
    else out += line(gx(4), gy(r), gx(48), gy(r), C.olive);
  }
  const boxes = [[16, 0, 20, 4], [24, 0, 28, 4], [40, 0, 44, 4], [0, 8, 4, 12], [0, 16, 4, 24], [48, 4, 52, 8], [48, 20, 52, 28], [8, 32, 12, 36], [28, 32, 36, 36]];
  for (const [a, b, c, d] of boxes) out += frame(gx(a), gy(b), gx(c) - gx(a), gy(d) - gy(b), C.olive);
  const seen = new Set();
  const node = (c, r) => {
    if (seen.has(c + "," + r)) return;
    seen.add(c + "," + r);
    nodes += `M${n2(gx(c) - 3.8)} ${n2(gy(r) - 1.8)}v-2h2M${n2(gx(c) + 1.8)} ${n2(gy(r) - 3.8)}h2v2M${n2(gx(c) + 3.8)} ${n2(gy(r) + 1.8)}v2h-2M${n2(gx(c) - 1.8)} ${n2(gy(r) + 3.8)}h-2v-2`;
  };
  for (let c = 4; c <= 48; c += 4) for (const r of rows) node(c, r);
  for (const [a, b, c, d] of boxes) for (let i = a; i <= c; i += 4) for (const r of [b, d]) node(i, r);
  for (let c = 1; c < 52; c += 2) for (let r = 1; r < 36; r += 2) spots += `M${n2(gx(c) - 0.7)} ${n2(gy(r))}h1.4`;
  const cream = { a: "middle", ls: 0 };
  return g(path(spots, "#58a9bd", 1.3) + Array.from({ length: 26 }, (_, i) => line(gx(2 * i + 1), gy(1), gx(2 * i + 1), gy(35), "#5fa6b7", 0.5, { opacity: 0.16 })).join("") + Array.from({ length: 17 }, (_, i) => line(gx(1), gy(2 * i + 1), gx(51), gy(2 * i + 1), "#5fa6b7", 0.5, { opacity: 0.16 })).join(""), { "clip-path": "url(#outer)" }) +
    out + path(nodes, "#86b9c4", 1) +
    [...letters].map((s, i) => text(gx(4), gy(6 + i * 4), s, 6, C.cream, cream)).join("") + Array.from({ length: 13 }, (_, i) => text(gx(2 + i * 4), gy(20), i + 1, 6, C.cream, cream)).join("");
}

function tableMap() {
  const meter = Array.from({ length: 49 }, (_, i) => line(276 - (i % 10 === 3 ? 1 : 0), 452.5 + i * 2.75, 286.7 + (i % 10 === 3 ? 1.4 : 0), 452.5 + i * 2.75, i % 10 === 3 ? C.line : "#41555c", 0.8)).join("");
  const tones = ["#3b444a", "#64847f", "#74a591", "#85c2a4", "#9adbb2", "#b9e2b6", "#dfe9d2", "#f4f8f6"];
  const scale = (y) => tones.map((t, b) => Array.from({ length: 8 }, (_, i) => rect(485.7 + b * 20.9 + i * 2.35, y, 1.8, 4.2, t)).join("")).join("");
  const pill = (x1, x2, y, color, solid) => solid ? rect(x1, y - 1.4, x2 - x1, 2.8, color, { rx: 0.5 }) : frame(x1, y - 1.2, x2 - x1, 2.4, color, 0.8, { rx: 0.8 });
  const key = (id, label, x, y, d) => button(id, label, x - 2, y - 2, 18.7, 18.5, frame(x, y, 14.8, 14.6, "#58717a", 1.1, { rx: 2.6 }) + path(d, "#58717a", 1.1));
  return base("M", 246, 906) + `<defs>
    <clipPath id="outer"><path d="${blocks(OUTER)}"/></clipPath>
    <pattern id="hatch" width="8.8" height="8.8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6.4" height="8.8" fill="#a22a2e" fill-opacity=".72"/></pattern></defs>` +
    g(
      `<image href="terrain.webp" x="${n2(gx(0))}" y="${n2(gy(1))}" width="${n2(52 * BLOCK)}" height="${n2(34 * BLOCK)}" clip-path="url(#outer)" preserveAspectRatio="none"/>` +
      `<path d="${blocks(CLOSED)}" fill="url(#hatch)"/>` + lattice() +
      /* title, watch, readout of the pointed cell */
      line(266.6, 24.2, 400.3, 24.2, "#7f9ea7") + line(400.3, 24.2, 428, 24.2, C.node) + line(266.6, 24.2, 266.6, 33.3, "#7f9ea7") + [266.6, 400.3, 428].map((x) => dot(x, 24.2, 0.95)).join("") + dot(266.6, 33.3, 0.95) +
      [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => i === 1 && j === 1 ? ring(289.3, 45.5, 2.5, C.soft, 1) : dot(280.8 + i * 8.5, 37 + j * 8.5, 1.8, [[C.cyan, C.dark, C.cream], [C.dark, "", C.hot], [C.deep, C.white, C.dark]][i][j]))).join("") +
      word("WATCHTOWER", 314.5, 38.3, 7.6, "#86a9b2", { gap: 24, w: 1.3 }) + text(400, 34.7, "BUILD 31.4", 2, C.soft, { ls: 0.1 }) + rule(315, 400.3, 428, 50.6, "#7f9ea7") +
      rule(767.8, 838, 886, 24.2, "#5f7981", C.node) + rule(768, 838, 886, 50.6, C.node, "#5f7981") +
      path("M772.7 42.5C776 34 780 34 783 42.5", "#7ba3ac", 2.2) + path("M779 42.5C782 36.5 786 36.5 789 42.5", C.hot, 2.2) + word("WATCH", 794.5, 38.3, 9.8, C.soft, { gap: 20, w: 1.1 }) + g(word("2417", 851, 38.3, 9.8, "#86a9b2", { gap: 24, w: 1.35 })) +
      rule(1012, 1098, 1134, 24.2, "#5f7981", C.node) + [34.4, 39.2, 44].map((y, i) => text(1017, y, "", 3.4, "#5b93a2", { id: "cell" + i, ls: 0.12 })).join("") +
      /* tags and scale triangle on the right edge */
      [["NE.", "418", C.olive, 238.2], ["MT.", "152", C.soft, 249.2], ["SW.", "073", "#a5402d", 260]].map(([a, b, c, y]) => frame(1097, y, 22, 8.8, c, 1, { rx: 1 }) + text(1101.5, y + 4.4, `${a}<tspan fill="${C.soft}" font-size="4.5">${b}</tspan>`, 4, C.text)).join("") +
      path("M1118 308V278L1098 327H1118V312.5H1108.5M1118 308H1111", C.olive, 1.2) + dot(1110, 308, 1.1) + dot(1107.5, 312.5, 1.1) + text(1105, 321, "KM", 4.6, C.text) +
      /* heights */
      line(281.4, 442.2, 281.4, 589, C.line) + dot(281.4, 442.2) + dot(281.4, 589) + meter + [[-5, 448.7], [-10, 472.5], [-15, 506], [-20, 532.5], [-25, 557], [-30, 575]].map(([s, y], i) => text(i % 2 ? 289 : 271.5, y, s, 3, C.soft)).join("") +
      path("M293 551H296.4V602.5H329", C.line) + path("M270.5 566.5H267V612.5H329", C.line) + path("M281.4 594V622H329", C.line) +
      [[C.hot, "MID HEIGHT", 602.5], [C.white, "MAX HEIGHT", 612.5], [C.deep, "LOW HEIGHT", 622]].map(([c, s, y]) => rect(329.2, y - 1.9, 3.8, 3.8, c) + text(336.7, y, s, 4.2, C.soft, { len: 29 })).join("") +
      text(485.7, 599.4, "#0417", 4, C.dim) + text(537, 599.4, "SURFACE ELEVATION DATA", 4.3, C.text, { len: 77.6 }) + [512, 515, 519, 525, 528, 618.5, 624.5, 632, 635, 638, 646, 649.5].map((x) => rect(x, 599, 1.4, 1.4, C.line)).join("") +
      scale(607.9) + scale(620.1) + [100, 200, 300, 400, 500, 600, 700].map((v, i) => line(486 + i * 20.9, 616.6, 500 + i * 20.9, 616.6, C.soft, 0.7) + text(504.5 + i * 20.9, 616.6, v, 1.7, C.text, { a: "middle" })).join("") + line(632.5, 616.6, 650.6, 616.6, C.soft, 0.7) +
      /* compass mark and bars */
      path("M900.4 595.5L917 624.3H883.6Z", "#4b7683", 1.5) + g(fill("M0 -7L5 5L0 2.3L-5 5Z", C.hot), { id: "needle", transform: "translate(900.4 613)" }) +
      [["GS.", "gs", 601.4], ["ALT.", "alt", 611], ["WND.", "wnd", 620.5]].map(([a, id, y]) => rect(932.2, y - 0.6, 1.2, 1.2, C.line) + text(936, y, `${a}<tspan font-size="4.6" dy="-1.5" fill="${C.soft}" id="${id}Now"></tspan>`, 5.3, C.white, { ls: 0.02 })).join("") +
      pill(970, 1049.4, 601.4, "#5f97a5") + pill(1054, 1090.8, 601.4, "#f1efc4", true) + pill(1096.5, 1117, 601.4, "#5f97a5") +
      pill(970, 1002.5, 610.2, C.dim) + pill(1008, 1065, 610.2, "#414c51", true) + pill(1069, 1075.5, 610.2, C.hot) + pill(1082, 1107.8, 610.2, C.white, true) +
      pill(970, 985, 620, C.white, true) + pill(990, 1021.5, 620, C.olive) + pill(1026, 1033.8, 620, C.dim, true) + pill(1039, 1057.3, 620, C.hot, true) + pill(1063, 1081.7, 620, C.dim) + pill(1089, 1112.5, 620, C.olive) +
      g("", { id: "marks" }) + g("", { id: "cursor" }) + g("", { id: "carry" }), { id: "mapLayer" }) +
    g("", { id: "feedLayer", display: "none" }) +
    key("up", "Up", 726.4, 641.5, "M730.8 650L733.8 646.5L736.8 650") + key("left", "Left", 708, 660.2, "M717 664.5L713.5 667.5L717 670.5") + key("down", "Down", 726.4, 660.2, "M730.8 666L733.8 669.5L736.8 666") + key("right", "Right", 744.6, 660.2, "M750.5 664.5L754 667.5L750.5 670.5") +
    rule(271.2, 356.6, 1133, 686, C.dim, "#7f9ea7") + rule(271.2, 356.6, 1133, 690, C.dim, "#7f9ea7") + notes(695, [[271.2, "INTAKE"], [356.6, "REPORT"], [386, "SYSTEMS"], [1111, "SYSTEMS"]]);
}

/* ============ S1, right column ============ */
function tableRight() {
  const channel = (y, id, label, feed, wide = 52) => rule(1174.7, 1231, 1258.4, y - 13.2, "#8fb4be", C.dim) + rule(1174.7, 1231, 1258.4, y + 13.2, "#8fb4be", C.dim) +
    button(id, label.toLowerCase(), 1172, y - 12, 88, 24, g(rect(1174.7, y - 7.2, wide, 14.6, C.box, { rx: 1, class: "lamp" }) + text(1174.7 + wide / 2, y, label, 6.3, C.deep, { a: "middle", len: wide - 9, class: "lampText" }), { id: id.replace(":", "_") }) + text(1234.5, y, feed, 6.3, C.text, { len: feed.length > 3 ? 21.5 : 17 }));
  const hill = (d) => path(d, C.olive, 0.9);
  const loop = (x, y) => ring(x, y, 1.7, C.hot, 1, { fill: C.bg });
  const horizon = (r, c) => { const a = { 58.7: 0.785, 48.7: 1.02, 41.5: 1.29 }[r]; return path(`M${n2(1216.7 - r * Math.sin(a))} ${n2(377 - r * Math.cos(a))}A${r} ${r} 0 0 1 ${n2(1216.7 + r * Math.sin(a))} ${n2(377 - r * Math.cos(a))}`, c, 1); };
  return base("R", 1152, 128) +
    rule(1174.7, 1258.4, 1258.4, 24.5) + text(1177.4, 29.6, "MAST LINK", 2.4, C.soft, { ls: 0.12 }) + word("FEEDS", 1177.6, 52.4, 17.2, "#c9cda4", { gap: 32, w: 1.5 }) + rule(1174.7, 1258.4, 1258.4, 77.4) +
    text(1180.7, 95.4, "DATALINKS", 6.9, C.text, { len: 48.5 }) + rect(1235, 83.8, 20.5, 20.6, C.box, { rx: 1 }) + text(1245.4, 94.1, "3", 10.5, C.cream, { a: "middle", ls: 0 }) +
    rule(1174.7, 1231, 1258.4, 111.5) + rule(1174.7, 1231, 1258.4, 115.3) + notes(122, [[1174.7, "INTAKE"], [1233, "REPORT"]]) +
    channel(167.3, "feed:map", "MAIN MAP", "FEED", 54.3) +
    /* a chart of soundings, drawn for this page */
    g(hill("M1174 200C1186 199 1190 206 1201 205S1222 196 1232 199S1250 197 1262 200") + hill("M1174 206C1185 206 1190 212 1202 211S1224 202 1233 205S1250 203 1262 206") + hill("M1174 213C1184 213 1190 219 1203 218S1226 208 1235 212S1251 210 1262 213") + hill("M1174 220C1182 221 1186 227 1196 228C1206 229 1208 222 1217 221C1224 220 1228 226 1222 230C1214 235 1206 232 1199 236C1190 241 1182 236 1174 238") +
      hill("M1174 245C1186 243 1192 246 1202 241S1222 240 1231 234S1240 219 1262 220") + hill("M1188 250C1200 249 1208 247 1217 246S1236 240 1241 233S1250 227 1262 228") + hill("M1214 251C1226 250 1240 246 1246 240S1254 235 1262 236") +
      loop(1180, 206.3) + loop(1196, 228) + loop(1231, 234) + loop(1247, 211) + text(1178, 231, "31 m", 4, "#c9cda4"), { "clip-path": "url(#chart)" }) + `<defs><clipPath id="chart"><rect x="1174.7" y="193.6" width="83.7" height="53.7"/></clipPath></defs>` +
    channel(271.8, "feed:sky", "SKY CAM", "FEED") +
    rect(1178.3, 296, 7.7, 5.8, C.hot, { rx: 1.2 }) + text(1188.6, 299, "ONLINE", 4.9, C.soft, { len: 22.5 }) + rect(1217.7, 296, 7.4, 5.8, C.box, { rx: 1.2 }) + text(1227.6, 299, "OFFLINE", 4.9, C.soft, { len: 25.5 }) +
    horizon(58.7, "#3f545a") + horizon(48.7, C.soft) + horizon(41.5, "#8aa9a2") + dot(1177.3, 364, 1.1) + dot(1256.1, 364, 1.1) +
    fill("M1182.9 366A35 35 0 0 1 1252.7 366Z", C.box) + fill("M1182.9 366A36 24 0 0 1 1252.7 366Z", "#1f2a2e") +
    [[1191.5, 354, 338, "12", C.text, C.box], [1201, 347, 326.5, "31", C.text, C.hot], [1222.7, 343, 331.5, "07", C.cream, C.box], [1244.3, 353, 333, "24", C.text, C.box]].map(([x, y1, y2, s, c, b]) => line(x, y1, x, y2 + 3, c, 1.6) + rect(x - 3.6, y2 - 2.8, 7.2, 5.4, b, { rx: 1 }) + text(x, y2, s, 3, "#e9f3f0", { a: "middle", ls: 0 })).join("") +
    channel(390.3, "feed:ship", "SHIP CAM", "FEED") +
    fill("M1176.5 421.3V421.3L1182.5 414.3V421.3Z", C.deep) + text(1184, 417.8, "L", 6.8, C.text) + text(1257, 417.8, `<tspan fill="${C.deep}">F</tspan>5.6`, 6.8, C.text, { a: "end" }) +
    ring(1199.6, 454, 23.6, C.soft, 1.3) + ring(1199.6, 454, 15.6, "#33454b", 8.2, { "stroke-dasharray": "84 14", transform: "rotate(-14 1199.6 454)" }) + ring(1199.6, 454, 10.4, "#86a9b2", 1.3) + path("M1206 445.5L1214 434L1222.5 438.5V447L1210 450", "#7ba3ac", 1.3) +
    [440, 454.3, 469].map((y, i) => dot(1231, y, 0.9) + dot(1257, y, 0.9) + (i ? frame(1236, y - 4.3, 16, 8.6, "#7ba3ac", 1, { rx: 1.2 }) : rect(1236, y - 4.5, 16, 9, "#7ba3ac", { rx: 1 }) + path(`M1240 ${y}H1248M1244 ${y - 4}V${y + 4}`, C.bg, 1.3)) + (i === 1 ? fill(`M1241.8 ${y - 2}L1246.8 ${y}L1241.8 ${y + 2}Z`, C.text) : i === 2 ? dot(1244, y, 2.1, C.hot) : "")).join("") +
    text(1173.7, 490.4, "AF", 6, C.deep) + text(1259, 490.4, "MF", 6, C.soft, { a: "end" }) +
    rule(1174.7, 1231, 1258.4, 502.2) + rule(1174.7, 1231, 1258.4, 528.8) + rect(1175.6, 508.3, 56.4, 14.7, C.box, { rx: 1 }) + text(1203.8, 515.6, "MAST DECK", 6.3, C.deep, { a: "middle", len: 47 }) + text(1239.7, 515.6, "ROT", 6.3, C.text, { len: 16.7 }) +
    text(1254.3, 543.7, "0°", 6.6, C.text, { a: "end", id: "deckAngle" }) +
    path("M1186.6 557.6A42 42 0 0 1 1245.6 557.6", "#7ba3ac", 1.1) + dot(1186.6, 557.6, 1.1) + path("M1186.6 615.8A42 42 0 0 0 1245.6 615.8", "#7ba3ac", 1.1) + dot(1245.6, 615.8, 1.1) +
    /* the deck from above: a round house, a landing arm, a pad */
    g(ring(0, 0, 17, "#7ba3ac", 1.3) + ring(0, 0, 11, C.soft, 1) + rect(-6.5, -6.5, 13, 13, C.box, { rx: 2.5 }) + line(-3, 0, 3, 0, "#7ba3ac") + path("M17 -3.5H28M17 3.5H28", "#7ba3ac", 1.3) + frame(28, -8, 14, 16, "#7ba3ac", 1.3, { rx: 1.5 }) + dot(35, 0, 4.4, C.box) + path("M35 -3V3M32 0H38", "#0c0c0c", 1.2) + path("M-17 -4H-24V4H-17", "#7ba3ac", 1.3), { id: "deck", transform: "translate(1210 586.5)" }) +
    button("turnLeft", "Turn the deck left", 1172, 636, 44, 32, g(fill("M1176.8 650.7L1179.8 648.7V652.7Z", "currentColor") + fill("M1182 646.5L1185.5 644V657.3L1182 654.8ZM1187.5 642.7L1191 640.3V661L1187.5 658.6Z", "currentColor") + g(word("L", 1202, 647.8, 13.7, "currentColor", { w: 1.5 })), { id: "arrowLeft" })) +
    button("turnRight", "Turn the deck right", 1218, 636, 42, 32, g(fill("M1258.2 650.7L1255.2 652.7V648.7Z", "currentColor") + fill("M1253.5 646.5L1250 644V657.3L1253.5 654.8ZM1248 642.7L1244.3 640.3V661L1248 658.6Z", "currentColor") + g(word("R", 1224, 647.8, 13.7, "currentColor", { w: 1.5 })), { id: "arrowRight" })) +
    text(1218.2, 662.6, "ROTATION", 5, C.text, { a: "middle", len: 34 }) +
    rule(1179, 1220.4, 1259, 685.6, C.dim, "#7f9ea7") + rule(1179, 1220.4, 1259, 689.6, C.dim, "#7f9ea7") + notes(695, [[1179, "INTAKE"], [1236, "SYSTEMS"]]);
}

/* ============ S1, a camera instead of the map ============ */
function feedPanel(kind) {
  const ship = kind === "ship";
  const ridge = (seed, y, h, x0, x1) => {
    let d = `M${x0} 420`;
    for (let x = x0; x <= x1; x += 14) d += `L${x} ${n2(y - h * Math.abs(Math.sin(x * 0.011 + seed) * 0.6 + Math.sin(x * 0.037 + seed * 3) * 0.28 + Math.sin(x * 0.093 + seed * 7) * 0.12))}`;
    return d + `L${x1} 420Z`;
  };
  const scene = ship
    ? `<defs><linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#31424c"/><stop offset=".45" stop-color="#8b7f76"/><stop offset=".62" stop-color="#e0a97c"/><stop offset=".64" stop-color="#2d4149"/><stop offset="1" stop-color="#16232a"/></linearGradient></defs>` + rect(428, 84, 706, 328, "url(#dusk)") + dot(940, 268, 15, "#ffe2b4") +
      g(fill(ridge(1, 292, 66, 100, 1500), "#57605f"), { id: "far" }) + g(fill(ridge(4, 300, 40, 0, 1700), "#33403f"), { id: "near" }) + g(ICON.mast("#10181b", 4.4), { id: "farMast" }) +
      Array.from({ length: 16 }, (_, i) => line(620 + (i * 173) % 460, 312 + i * 6, 700 + (i * 173) % 460, 312 + i * 6, "#8fa6a0", 0.8, { opacity: 0.35 })).join("")
    : `<defs><filter id="haze" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="24"/></filter></defs><image id="skyImage" href="terrain.webp" x="250" y="-60" width="1500" height="980" preserveAspectRatio="none"/>` + g([[520, 160, 90], [760, 300, 130], [1010, 190, 80], [1220, 330, 120], [360, 340, 100]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.5}" ry="${r * 0.5}" fill="#dfeceb" opacity=".3"/><ellipse cx="${x + r * 0.4}" cy="${y - r * 0.2}" rx="${r}" ry="${r * 0.36}" fill="#eef6f5" opacity=".34"/>`).join(""), { id: "clouds", filter: "url(#haze)" }) +
      ring(780, 248, 46, C.white, 1, { opacity: 0.7 }) + path("M780 188V214M780 282V308M720 248H746M814 248H840", C.white, 1, { opacity: 0.7 });
  const wedge = (x, dir, size) => `M${x + dir * size} 490L${x} ${490 - size}V${490 + size}Z`;
  return rect(262, 14, 880, 622, C.bg) + rect(262, 14, 880, 622, "url(#dotsM)") + `<defs><clipPath id="lens"><rect x="434" y="96" width="693" height="304"/></clipPath></defs>` +
    rule(271, 406, 406, 24.5) + word(ship ? "SHIP" : "SKY", 271, 51.5, 17, "#86a9b2", { gap: 26, w: 1.6 }) + text(404, 51.5, "CAM", 8, C.soft, { a: "end" }) + rule(271, 406, 406, 73.5) +
    [["LONGITUDE", "feedLon", 100, "9"], ["LATITUDE", "feedLat", 151, "C"]].map(([s, id, y, q], i) => rule(271, 371, 404, y - 9.5, C.dim) + text(271, y, s, 5.2, C.soft) + text(271, y + 16.5, "", 9.6, C.white, { id, w: 500 }) + post(371, y - 9.5, y + 28, [], C.dim) + text(377, y, "SIDE", 4.6, C.soft) + text(377, y + 16.5, q, 9.6, C.deep) + rule(271, 371, 404, y + 28 + i * 4, C.dim)).join("") + rule(271, 371, 404, 201, C.dim) +
    rule(271, 304, 404, 240, C.dim) + tag(271, 248, 30, 10.5, "TIME", 4.6, C.deep) + text(404, 253.3, "", 9.6, C.white, { a: "end", id: "feedTime", w: 500 }) + rule(271, 304, 404, 265, C.dim) +
    Array.from({ length: 9 }, (_, i) => line(271 + i * 16.67, 273, 271 + i * 16.67, 390, "#3b4b50", 0.7)).join("") + Array.from({ length: 8 }, (_, i) => line(271, 273.3 + i * 16.67, 404.3, 273.3 + i * 16.67, "#3b4b50", 0.7)).join("") + dot(344.5, 331, 14, C.hot, { opacity: 0.25 }) + ring(344.5, 331, 2.6, C.hot, 1.3) +
    rule(271, 338, 404, 413, C.dim) + frame(271, 445.5, 133.3, 120, C.dim, 0.8) + line(371, 445.5, 371, 565.5, C.dim, 0.8) + [[287.5, 474, 371], [287.5, 490.5, 371], [371, 524, 404], [371, 540.5, 404]].map(([x, y, end]) => line(x, y, end, y, C.dim, 0.7) + frame(x - 2.6, y - 2.6, 5.2, 5.2, C.line, 0.9, { fill: C.bg })).join("") + rule(271, 404, 404, 610.5, C.dim) + rule(271, 404, 404, 616, C.dim) +
    rule(428, 912, 1133, 24.5) + text(1120, 66, `${ship ? "LIVE" : "RELAY"} <tspan fill="${C.soft}">FEED</tspan>`, 6, C.white, { a: "end" }) + rule(428, 912, 1133, 74, C.dim) +
    frame(428, 90, 705, 316, C.line, 1.5) + g(scene, { "clip-path": "url(#lens)" }) + frame(434, 96, 693, 304, C.dim) +
    rule(428, 1133, 1133, 421, C.dim) + rule(428, 1133, 1133, 435, "#7f9ea7") + rule(428, 1133, 1133, 449, C.dim) + rect(430, 420, 4, 30, C.hot, { id: "playhead" }) +
    frame(428, 463, 705, 60, C.dim) + line(916, 463, 916, 523, C.dim) + text(435, 481, ship ? "PORT B" : "RELAY 4", 9, C.white, { w: 500 }) + text(435, 494, "CAMERA VIEW", 4.5, C.soft) + [[560, 508], [640, 496], [700, 508], [735, 482], [800, 508], [850, 496]].map(([x, y]) => rect(x, y - 2, 4, 4, C.line) + line(x + 7, y, x + 22, y, C.dim, 2)).join("") +
    button("back", "Rewind", 922, 466, 50, 54, path(wedge(953, -1, 12) + wedge(966, -1, 12), C.line, 1.4)) + button("reverse", "Play backwards", 974, 466, 48, 54, path(wedge(1008, -1, 17), C.line, 1.6)) + button("play", "Play or pause", 1024, 466, 48, 54, path(wedge(1036, 1, 17), C.white, 1.6)) + button("forward", "Fast forward", 1076, 466, 52, 54, path(wedge(1086, 1, 12) + wedge(1099, 1, 12), C.line, 1.4)) +
    rule(428, 1133, 1133, 596, "#7f9ea7") + [505, 700, 860, 912, 973].map((x) => line(x, 582, x, 596) + dot(x, 582)).join("");
}

/* ============ S2, the glass of the ship ============ */
const H = { bg: "#0a0a0a", white: "#dbf3f0", pale: "#bfe3de", cyan: "#7cc7d4", grey: "#8b9da1", dim: "#46595c", blue: "#8fb3c0", box: "#4d646b" };
const M = [640, 359.5];
const polar = (r, a) => [M[0] + r * Math.sin(a * Math.PI / 180), M[1] - r * Math.cos(a * Math.PI / 180)];
const arcOf = (r, a1, a2) => { const [x1, y1] = polar(r, a1), [x2, y2] = polar(r, a2); return `M${n2(x1)} ${n2(y1)}A${r} ${r} 0 ${Math.abs(a2 - a1) > 180 ? 1 : 0} ${a2 > a1 ? 1 : 0} ${n2(x2)} ${n2(y2)}`; };
const both = (fn) => fn(1) + fn(-1);
const mx = (s, x) => 640 + s * (x - 640);              /* mirror when s is -1 */
const tick = (r1, r2, a, color, w) => { const [x1, y1] = polar(r1, a), [x2, y2] = polar(r2, a); return line(x1, y1, x2, y2, color, w); };
const plate = (x, y, w, s, color = H.pale) => rect(x, y - 2.8, w, 5.6, color) + text(x + w / 2, y, s, 2.8, "#0a0a0a", { a: "middle", ls: 0 });

function shipHud() {
  let tape = "";
  for (let d = 0; d < 360; d += 2.5) {
    const main = d % 10 === 0;
    tape += tick(main ? 257 : 257.5, main ? 264.5 : 262.8, d, main ? H.white : d % 5 ? H.cyan : H.pale, main ? 1.8 : 1);
    if (main) tape += g(text(640, 87, d || 360, 6.4, H.pale, { a: "middle", ls: 0.08 }), { transform: `rotate(${d} 640 359.5)` });
  }
  const wedgeUp = polar(330, -31.5), wedgeRight = polar(330, 31.5);
  let shared = `<defs><clipPath id="tapeClip"><path d="M640 359.5L${wedgeUp.map(n2).join(" ")}A330 330 0 0 1 ${wedgeRight.map(n2).join(" ")}Z"/></clipPath><clipPath id="glass"><rect x="440" y="60" width="400" height="550"/></clipPath></defs>` +
    rect(0, 0, 1280, 720, H.bg) + g(g(tape, { id: "tape" }), { "clip-path": "url(#tapeClip)" }) +
    rect(630, 80, 20, 15, H.bg) + frame(632, 82, 16, 11.4, H.box, 1) + text(640, 87.7, "", 6.6, H.white, { a: "middle", ls: 0, id: "heading" }) + path("M636.5 109L640 105.7L643.5 109", H.white, 1.5);
  for (let a = -27; a <= 27; a += 3) shared += tick(a % 6 === 0 ? 197.5 : 198.5, a % 6 === 0 ? 205.5 : 204.5, a, a % 6 === 0 ? H.white : H.cyan, a % 6 === 0 ? 1.7 : 1) + dot(...polar(214, a), 0.9, a % 9 ? H.cyan : H.pale);
  for (let a = 40; a <= 80; a += 2) shared += both((s) => dot(...polar(231.6, s * a), 1.05, a > 74 || a < 44 ? H.white : H.cyan) + dot(...polar(231.6, s * (180 - a)), 1.05, a > 74 || a < 44 ? H.white : H.cyan));
  shared += [[-36, "200"], [36, "200"], [144, "200"], [-144, "200"], [-31, "01"], [31, "02"], [-149, "03"], [149, "04"]].map(([a, s]) => g(text(640, 359.5 - 231.6, s, 3, s === "200" ? H.cyan : H.white, { a: "middle" }), { transform: `rotate(${a} 640 359.5)` })).join("") + dot(640, 547.5, 1.1, H.white);

  const corners = (x) => both((s) => {
    const at = mx(s, x), o = { a: s > 0 ? "end" : "start" };
    return text(at, 145, s > 0 ? "FORCE" : "HOLD", 5.3, H.pale, { ...o, ls: 0.14 }) + text(at, 158.7, "", 9.6, H.white, { ...o, id: s > 0 ? "force" : "hold", w: 500 }) + text(at, 179, s > 0 ? "4" : "N", 5.4, H.cyan, o) +
      text(at, 510.5, "", 9.6, H.white, { ...o, id: s > 0 ? "torque" : "range", w: 500 });
  });
  const wingTags = both((s) => plate(s > 0 ? 416.5 : 850, 87.7, 12.5, s > 0 ? "PLT" : "MST") + plate(s > 0 ? 424 : 850, 95.5, 5.5, s > 0 ? "4" : "7") + plate(s > 0 ? 290 : 987.5, 87.7, 9, "31", H.white) + plate(s > 0 ? 238 : 1040, 87.7, 9, "FL", H.cyan) + plate(s > 0 ? 197 : 1054, 87.7, 36, s > 0 ? "GRID 417" : "GRID 118") + plate(s > 0 ? 177 : 1094, 87.7, 15.5, s > 0 ? "GP" : "NV", H.white));
  const arms = both((s) => {
    const o = { a: s > 0 ? "end" : "start" }, at = mx(s, 385);
    return text(at, 118, s > 0 ? "6" : "N", 5.4, H.white, o) + text(at, 131, s > 0 ? "P4" : "P7", 5.4, H.grey, o) + plate(s > 0 ? 379 : 895.5, 244, 5.5, "7") + plate(s > 0 ? 379 : 895.5, 475, 5.5, "2") + plate(s > 0 ? 420 : 851, 623, 9, "GP") +
      text(at, 544, s > 0 ? "WIND" : "BARO", 5.3, H.pale, { ...o, ls: 0.12 }) + text(at, 557, s > 0 ? "118" : "31 N", 5.3, H.white, { ...o, ls: 0.12 }) + text(s > 0 ? 409 : 872, 569.5, s > 0 ? "K – 9 S" : "S – 9 K", 5.3, H.grey, { ...o, ls: 0.12 }) + text(s > 0 ? 401 : 896, 606, s > 0 ? `<tspan fill="${H.grey}">31</tspan> 0  4` : `<tspan fill="${H.grey}">31</tspan> N`, 5.3, H.white, { ...o, ls: 0.1 });
  });

  /* level flight */
  const step = (v, wide) => both((s) => {
    const y = 359.5 - v * 26.1, x1 = mx(s, wide ? 458.7 : 496.5), x2 = mx(s, 556), end = v > 0 ? y + 5 : v < 0 ? y - 5 : y;
    return line(x1, y, x2, y, H.pale, wide ? 1.9 : 1.2) + (v ? line(x1, y, x1, end, H.pale, 1.2) : line(x1, y - 3, x1, y + 3, H.pale, 1.2)) + dot(mx(s, 559.7), y, 1.1, H.white) + text(mx(s, wide ? 453 : 490.5), y + (v > 0 ? 2.5 : v < 0 ? -2.5 : 0), v > 0 ? "+" + v : v, 5.3, H.white, { a: s > 0 ? "end" : "start" });
  });
  const field = (rows, color) => rows.map(([y, x1, n, gap]) => Array.from({ length: n }, (_, i) => gap && Math.abs(x1 + i * 16.67 - 640) < 30 ? "" : dot(x1 + i * 16.67, y, 0.85, color || (i < 2 || i > n - 3 ? H.dim : i % 3 ? H.cyan : H.pale))).join("")).join("");
  const cruise = path(arcOf(222.5, -120, 120), H.dim, 1.1) +
    both((s) => path(arcOf(260.8, s * 34.8, s * 135), "#4c6365", 1.2) + path(arcOf(270.7, s * 90, s * 135), "#4c6365", 1.2) + path(arcOf(240.5, s * 60, s * 120), "#6f9391", 1.1) + path(arcOf(214, s * 30, s * 120), H.dim, 1.1) + path(arcOf(219, s * 60, s * 120), H.blue, 2) + path(arcOf(134, s * 61.8, s * 118.2), "#6f9391", 1.1) +
      [60, 120].map((a) => dot(...polar(240.5, s * a), 1, H.white)).join("") + [61.8, 118.2].map((a) => dot(...polar(134, s * a), 1, H.white)).join("") + dot(mx(s, 458), 553.5, 1.3, H.white) +
      [296.3, 423.6].map((y) => line(mx(s, 424), y, mx(s, 442.5), y, H.pale, 1.2) + line(mx(s, 445), y, mx(s, 511), y, "#54706f", 1.2)).join("") +
      line(mx(s, 361), 359.5, mx(s, 466.7), 359.5, H.pale, 1.2) + line(mx(s, 471.7), 359.5, mx(s, 569.3), 359.5, H.pale, 2) + line(mx(s, 574.5), 359.5, mx(s, 620), 359.5, H.pale, 1.2) + [447, 512.3].map((x) => line(mx(s, x), 356, mx(s, x), 363, H.pale, 1)).join("") + text(mx(s, 447), 373.7, "3", 3.2, H.cyan, { a: "middle" }) + text(mx(s, 512.3), 373.7, "2", 3.2, H.white, { a: "middle" }) + text(mx(s, 374.5), 364.5, "40", 2, H.pale, { a: "middle" }) + text(mx(s, 526), 364.5, "100", 2, H.pale, { a: "middle" }) +
      line(mx(s, 353), 266.3, mx(s, 358), 266.3, H.pale, 1.5) + line(mx(s, 353), 454.8, mx(s, 358), 454.8, H.pale, 1.5) + plate(s > 0 ? 424 : 850.5, 114, 5.5, s > 0 ? "4" : "7") + plate(s > 0 ? 424 : 850.5, 604.8, 5.5, "2") + plate(s > 0 ? 283 : 991.5, 359.5, 5.5, "8") + text(mx(s, 389), 557, "A", 5.3, H.grey, { a: "middle" })) +
    path(arcOf(265.7, -107, -135) , "#c8fff8", 3.8, { id: "powerLeft" }) + path(arcOf(265.7, 107, 135), "#c8fff8", 3.8, { id: "powerRight" }) + path("M402.5 443.8L399.8 446.3L403.5 449.2", H.white, 1.2) + path("M877 443.8L880.4 446.3L876.5 449.2", H.white, 1.2) +
    [326, 342.7, 376.6, 393.3].map((y) => line(492.7, y, 496.5, y, H.pale, 1.2)).join("") +
    line(372, 351.5, 625, 351.5, "#5e8389", 1.1) + line(388, 368, 445.5, 368, "#5e8389", 1.1) + line(448.5, 368, 510, 368, H.dim, 1.1) + line(514, 368, 620, 368, "#5e8389", 1.1) +
    ring(640, 359.5, 20.6, H.blue, 1.7, { fill: H.bg }) + ring(640, 359.5, 14, "#38474b", 1) + path(arcOf(27, -70, 90), "#8fb3c0", 1.2) + path(arcOf(27, 110, 250), "#5e7d85", 1.2) + dot(640, 170, 2, H.white) + dot(640, 174.5, 1, H.white) +
    field([[245, 565, 10], [266, 531.7, 14], [287, 548.3, 12], [307.7, 548.3, 12], [328.5, 548.3, 12, 1], [391, 548.3, 12, 1], [412, 548.3, 12], [432.8, 548.3, 12], [453.7, 531.7, 14], [474.5, 565, 10]]) +
    [218.5, 255.7, 276.3, 297.3, 432.3, 453, 474, 501.5].map((y, i) => line(638, y, 642, y, i % 4 === 2 ? H.cyan : H.pale, 1.2)).join("") +
    [[628.5, 368.5, 11], [644.9, 384.9, 9]].map(([y, x, n]) => both((s) => Array.from({ length: n }, (_, i) => ring(mx(s, x + i * 16.35), y, 3.3, "#54706f", 0.9) + dot(mx(s, x + i * 16.35), y, 1, i % 11 < 2 ? H.white : [2, 3, 4, 8, 10].includes(i) ? C.hot : C.cream)).join(""))).join("") +
    g(g([[10, 1], [5, 0], [0, 1], [-5, 0], [-10, 1]].map(([v, w]) => step(v, w)).join(""), { id: "ladder" }), { "clip-path": "url(#glass)" }) +
    corners(378.5) + text(343, 512.5, "TQ", 4, H.grey, { a: "end" }) + text(930, 512.5, "KM", 4, H.grey);

  /* the plain frame that carries messages */
  const message = wingTags + arms + corners(385.5).replace(/ id="(force|hold|torque|range)"/g, ' id="$1B"') + text(351.5, 512.5, "TQ", 4, H.grey, { a: "end" }) + text(938, 512.5, "KM", 4, H.grey) + fill("M637.5 170.5L640 166.5L642.5 170.5Z", H.white) +
    both((s) => path(arcOf(219, s * 60.2, s * 90), "#647f86", 2) + path(arcOf(219, s * 90, s * 120), H.blue, 2) + line(mx(s, 450), 250.5, mx(s, 480), 250.5, H.grey, 1.5) + line(mx(s, 480), 250.5, mx(s, 511), 250.5, H.white, 1.7) +
      [296.4, 423.7].map((y) => line(mx(s, 424), y, mx(s, 442.5), y, H.pale, 1.2) + line(mx(s, 445), y, mx(s, 511), y, "#5fa3b0", 1.2)).join("") + dot(mx(s, 369), 359.5, 1.1, H.white) + line(mx(s, 375), 359.5, mx(s, 515), 359.5, H.grey, 1.5) + line(mx(s, 515), 359.5, mx(s, 545), 359.5, H.white, 1.9) + dot(mx(s, 549), 359.5, 0.9, H.cyan) +
      path(`M${mx(s, 341.5)} 261H${mx(s, 338.5)}V456H${mx(s, 341.5)}`, "#a9b8bc", 1.3) + fill(`M${mx(s, 343.5)} 357.3L${mx(s, 346.5)} 359.5L${mx(s, 343.5)} 361.7Z`, H.cyan) + dot(mx(s, 431.2), 239.5, 1.1, C.cream) + dot(mx(s, 431.2), 480.5, 1.1, C.cream)) +
    field([[391.3, 548.3, 12, 1], [412, 548.3, 12], [432.8, 548.3, 12], [453.7, 531.7, 14], [474.5, 565, 10], [495.3, 565, 10]]) + line(640, 526.5, 640, 531.5, H.white, 1.9);
  const brackets = (x) => both((s) => line(mx(s, 553), 359.5, mx(s, x), 359.5, H.cyan, 1.3) + path(`M${mx(s, x + 3)} 338.5H${mx(s, x)}V380.5H${mx(s, x + 3)}`, H.cyan, 1.3) + dot(mx(s, x + 4), 359.5, 0.9, H.white));
  const beads = (y, x1, x2, hot) => Array.from({ length: Math.round((x2 - x1) / 4.8) + 1 }, (_, i) => { const x = x1 + i * 4.8; return rect(x - 0.9, y - 0.9, 1.8, 1.8, Math.abs(x - 640) < hot ? C.hot : i % 3 ? H.grey : H.white); }).join("");
  const caption = (a, b, c, d) => text(640, 235, `${a} <tspan font-weight="700">${b}</tspan>`, 11.2, H.white, { a: "middle", w: 500, len: 181 }) + line(547, 250, 580, 250, H.cyan, 1) + line(700, 250, 733, 250, H.cyan, 1) + beads(250, 584, 696, 15) + text(640, 263.5, `<tspan fill="${C.hot}" font-weight="700">${c}</tspan> ${d}`, 8.4, H.white, { a: "middle", len: 181 });

  const coords = brackets(571) + frame(533, 238, 213.5, 23, "#3e5a62", 1) + rect(556, 259, 168, 4, H.bg) + beads(261, 587, 694, 15) + [553.2, 558, 563, 717, 722, 727].map((x) => rect(x - 0.9, 260.1, 1.8, 1.8, H.white)).join("") + [[533, 238], [746.5, 238], [533, 261], [746.5, 261]].map(([x, y]) => dot(x, y, 1.1, H.white)).join("") +
    text(640, 249.3, `RECEIVING <tspan fill="#91d5df">COORDINATES</tspan>`, 9.6, H.white, { a: "middle", w: 500, len: 178, id: "coordText" }) +
    g(rect(-13.2, -68.5, 26.4, 13.5, "currentColor", { id: "markBox" }) + text(0, -61.8, "", 8.3, "#f3fbfa", { a: "middle", ls: 0.03, id: "markNumber" }) + dot(-17, -62, 1, C.cream) + dot(17, -62, 1, C.cream) +
      [[-3, -45.5, -45.5, -3], [3, -45.5, 45.5, -3], [-3, 45.5, -45.5, 3], [3, 45.5, 45.5, 3]].map(([a, b, c, d]) => line(a, b, c, d, "currentColor", 1.7)).join("") + [[0, -48.5], [0, 48.5], [-48.5, 0], [48.5, 0]].map(([x, y]) => dot(x, y, 1.1, C.cream)).join("") + [[0, -34.5], [0, 34.5], [-34.5, 0], [34.5, 0]].map(([x, y]) => rect(x - 0.8, y - 1.6, 1.6, 3.2, "currentColor")).join("") +
      path("M0 -28.5L28.5 0L0 28.5L-28.5 0Z", C.cream, 2.5), { id: "mark", color: C.hot }) + path("", C.hot, 2.2, { id: "turnHint" }) + text(640, 400, "", 6, H.pale, { a: "middle", id: "coordNote" });

  const home = brackets(584) + both((s) => [494.5, 509.5, 524.5, 539.5].map((x) => dot(mx(s, x), 241.5, 1, H.pale) + dot(mx(s, x), 259, 1, H.pale)).join("")) + caption("EMERGENCY", "RETURN", "AUTO-PILOT", "INITIALIZE") + g(ICON.mast(C.hot, 1.5), { transform: "translate(640 356)" }) + text(640, 391.5, "STATION 31", 5.3, H.white, { a: "middle", ls: 0.08 });

  /* closed air: three sectors over the dial */
  const sector = (a1, a2) => {
    const [x1, y1] = polar(140.4, a1), [x2, y2] = polar(241, a1), [x3, y3] = polar(241, a2), [x4, y4] = polar(140.4, a2);
    let spots = "";
    for (let r = 150; r < 238; r += 9.6) for (let a = a1 + 2; a < a2; a += 400 / r) spots += dot(...polar(r, a), 0.8, r > 228 ? "#e8b2a4" : C.hot);
    const edge = (r, a3) => polar(r, a3).map(n2).join(" ");
    const rim = `M${edge(238, a1 - 0.9)}L${edge(246, a1 - 0.9)}A246 246 0 0 1 ${edge(246, a2 + 0.9)}L${edge(238, a2 + 0.9)}`;
    const hem = `M${edge(140, a1 - 2.2)}L${edge(130, a1 - 2.2)}A130 130 0 0 1 ${edge(130, a2 + 2.2)}L${edge(140, a2 + 2.2)}`;
    return path(rim, "#5fa9b6", 1.1) + path(hem, "#5fa9b6", 1.1) + fill(`M${n2(x1)} ${n2(y1)}L${n2(x2)} ${n2(y2)}A241 241 0 0 1 ${n2(x3)} ${n2(y3)}L${n2(x4)} ${n2(y4)}A140.4 140.4 0 0 0 ${n2(x1)} ${n2(y1)}Z`, "#9b3322", { stroke: C.hot, "stroke-width": 1.3 }) + spots + path(arcOf(239.5, a1, a2), C.hot, 3) + path(arcOf(141.9, a1, a2), C.hot, 2.5);
  };
  const storm = wingTags + arms + corners(385.5).replace(/ id="(force|hold|torque|range)"/g, ' id="$1C"') + text(351.5, 512.5, "TQ", 4, H.grey, { a: "end" }) + text(938, 512.5, "KM", 4, H.grey) + fill("M637.5 170.5L640 166.5L642.5 170.5Z", H.white) +
    path(arcOf(246, -40, 40), "#54656b", 1.2) + path(arcOf(229.5, -30, 30), "#54656b", 1.2) + ring(640, 359.5, 140.4, C.hot, 1.2) + ring(640, 359.5, 133.6, "#54656b", 1.2) +
    both((s) => path(arcOf(241, 0, s * 85.2) + `L${mx(-s, 369)} 339.3`, C.hot, 1.2) + path(arcOf(241, s * 180, s * 94.8) + `L${mx(-s, 369)} 380`, C.hot, 1.2) + dot(mx(s, 369), 339.3, 1.1, C.hot) + dot(mx(s, 369), 380, 1.1, C.hot) + dot(mx(s, 369), 359.5, 1.1, H.white) + line(mx(s, 375), 359.5, mx(s, 515), 359.5, H.grey, 1.5) + line(mx(s, 515), 359.5, mx(s, 546), 359.5, H.white, 1.9) + path(arcOf(219, s * 90, s * 120), H.blue, 2) +
      Array.from({ length: 8 }, (_, i) => dot(...polar(148, s * (i * 6.2)), i ? 0.95 : 1.5, C.hot)).join("") + Array.from({ length: 10 }, (_, i) => dot(...polar(148, s * (98 + i * 6.2)), 0.95, C.hot)).join("") + [524, 537, 550, 563].map((x) => dot(mx(s, x), 353.7, 0.8, H.pale) + dot(mx(s, x), 365.2, 0.8, H.pale)).join("") +
      text(mx(s, 336), 342, s > 0 ? "STD" : "ALT", 5.3, H.pale, { a: s > 0 ? "end" : "start", ls: 0.12 }) + text(mx(s, 336), 359.5, "", 8.3, H.white, { a: s > 0 ? "end" : "start", id: s > 0 ? "speedC" : "altC" }) + fill(`M${mx(s, 343.5)} 357.3L${mx(s, 346.5)} 359.5L${mx(s, 343.5)} 361.7Z`, H.cyan)) +
    both((s) => text(mx(s, 336), 320, s > 0 ? "P4" : "P7", 5.3, H.grey, { a: s > 0 ? "end" : "start", ls: 0.12 }) + plate(s > 0 ? 329 : 945.5, 283.6, 5.5, "2") + plate(s > 0 ? 326 : 945.5, 397.6, 9, "GP") + plate(s > 0 ? 329 : 945.5, 407, 5.5, "8")) + sector(-80.6, -40) + sector(40, 80.6) + sector(160, 200) + both((s) => path(arcOf(219, s * 62, s * 80), "#b77062", 1.5)) +
    /* own warning: a bolt in four facets */
    g(fill("M4 -36L-20 4H-4Z", "#ff7a57") + fill("M4 -36L-4 4H4L14 -36Z", "#d94f34") + fill("M-4 4H20L-2 14Z", "#fe6b4b") + fill("M20 4L-10 38L-2 14Z", "#a93a25"), { transform: "translate(640 286) scale(.92)" }) +
    [[605, 253], [675, 253], [605, 320], [675, 320]].map(([x, y]) => path(`M${x - 2.2} ${y - 2.2}l4.4 4.4m0 -4.4l-4.4 4.4`, C.hot, 1)).join("") +
    text(640, 347, `<tspan font-weight="700">STORM</tspan> ZONE`, 11.8, H.white, { a: "middle", len: 138 }) + line(570, 359.5, 709.5, 359.5, H.cyan, 0.9) + rect(592, 358, 96, 3, H.bg) + beads(359.5, 594, 687, 7) + text(640, 371, "", 7.6, "#91d5df", { a: "middle", len: 138, id: "stormNote" }) +
    field([[391, 548.3, 12], [405.2, 548.3, 12], [419.5, 548.3, 12], [433.7, 548.3, 12], [447.9, 581.7, 8]], C.hot);

  /* side scales: on a curve in level flight, straight with a message */
  const scales = (id, spots, box) => both((s) => {
    const right = s < 0, o = { a: right ? "start" : "end" };
    return spots.map(([y, x], i) => text(mx(s, x), y, "", 6.8, H.pale, { ...o, ls: 0.1, id: `${id}${right ? "Alt" : "Spd"}${i}` })).join("") + frame(right ? 1239 - box : box, 349.5, right ? 56 : 41, 19.5, H.box, 1.2) + text(mx(s, box + 36), 359.5, "", right ? 10.6 : 9.6, H.white, { ...o, w: 500, id: `${id}${right ? "Alt" : "Spd"}Now` });
  });
  return shared + g(cruise + scales("a", [[289.5, 359], [317.5, 346], [397.8, 345], [433.6, 358.5]], 310), { id: "hudCruise" }) + g(message + scales("b", [[290.5, 322.5], [321, 322.5], [398, 322.5], [429.6, 322.5]], 284.5), { id: "hudMessage", display: "none" }) +
    g(coords, { id: "hudCoords", display: "none" }) + g(home, { id: "hudHome", display: "none" }) + g(storm, { id: "hudStorm", display: "none" });
}

/* ============ S3, what the drone sees ============
   Frame drawn on the 1280 x 720 render and squeezed to the film's picture. */
const O = { line: "#f0992f", bright: "#ffdc8e", dim: "#c0621a" };

/* The two figures, warm bodies on cold ground. Own drawings. */
const pilotFigure = () => g(
  /* flight jacket, cold outside, with the warm edges of collar and straps */
  fill("M-112 420C-116 310 -108 196 -86 138C-70 108 -40 98 -14 88H42C74 98 108 110 126 144C150 204 162 306 166 420Z", "url(#suit)") +
  fill("M-112 420C-116 310 -108 196 -86 138C-76 122 -64 112 -50 105C-66 180 -72 300 -66 420ZM166 420C162 306 150 204 126 144C116 126 104 116 92 109C110 190 118 300 116 420Z", "#4b1002", { opacity: 0.6 }) +
  fill("M-20 48H46L54 92L16 122L-28 92Z", "#ffbd80") + fill("M-20 58C0 74 30 74 46 58L48 72C30 86 -2 86 -22 72Z", "#d9702a") +
  fill("M-30 84L14 124L-6 150L-52 104ZM60 84L18 124L36 150L84 106Z", "#a53c0b") + path("M-30 84L14 124M60 84L18 124", "#ffc07c", 3.5) +
  path("M16 124V420", "#3c0c0099", 4) + path("M-46 112C-30 210 -24 310 -28 420M80 112C66 210 60 310 62 420", "#ff9c48", 7, { opacity: 0.5 }) + path("M-34 262H66", "#ff9c48", 9, { opacity: 0.42 }) + rect(2, 250, 28, 24, "#ffd9a0", { rx: 5, opacity: 0.8 }) +
  rect(84, 178, 34, 24, "#ffcf8c", { rx: 2 }) + `<text x="101" y="197" font-size="20" fill="#6a1a03" text-anchor="middle" font-weight="700">08</text>` +
  path("M-62 330C-40 342 -46 366 -58 384M112 318C96 336 104 360 114 372", "#ff9c4866", 4) +
  /* face, three-quarters, looking down */
  fill("M-38 -18C-36 10 -30 34 -12 52C0 63 22 63 34 52C52 36 60 8 60 -22Z", "url(#warm)") +
  fill("M-30 -8C-20 -14 -8 -13 0 -8L-2 0C-12 -4 -22 -3 -29 1ZM18 -8C28 -13 42 -13 52 -7L50 1C42 -3 28 -4 20 0Z", "#c9641f") + fill("M4 -6L-3 22C2 27 12 27 16 22L12 -6Z", "#ffe0b4") + path("M-5 38H23", "#b34d14", 3) + fill("M34 52C52 36 60 8 60 -22L48 -20C48 8 42 30 24 46Z", "#e07a2c", { opacity: 0.7 }) +
  /* helmet with the visor up */
  fill("M-50 -4C-62 -72 -28 -104 14 -104C58 -104 84 -72 72 -4C72 14 68 26 60 32L56 -20C36 -32 -14 -32 -36 -18L-34 28C-44 22 -50 10 -50 -4Z", "#93300a") +
  fill("M14 -104C58 -104 84 -72 72 -4C72 14 68 26 60 32L56 -20C52 -60 42 -88 14 -104Z", "#5c1703", { opacity: 0.75 }) +
  fill("M-48 -30C-30 -58 52 -60 70 -30L66 -22C40 -42 -20 -42 -44 -20Z", "#ffb25e") + path("M-40 -50C-18 -72 40 -74 62 -50", "#f08c38", 2.5) + dot(-44, 4, 8, "#f39a48") + dot(66, 4, 8, "#c25a18") + path("M-42 10C-40 34 -26 46 -8 44", "#4b1002", 3) + dot(-7, 44, 3.5, "#4b1002"), { filter: "url(#soft)" });
const goatFigure = () => g(
  fill("M-62 -6C-50 -34 20 -36 46 -22L62 -52L84 -58L98 -40L92 -30L74 -26L62 6L46 22H-46C-60 18 -66 8 -62 -6Z", "url(#warm)") + fill("M-48 16H-38L-40 66H-48ZM-30 18H-22L-22 66H-30ZM28 18H38L36 66H28ZM44 14H52L52 66H44Z", "#ffb873") +
  path("M70 -56C64 -84 50 -90 36 -88M78 -58C76 -84 64 -98 50 -100", "#ffc27e", 4.5, { "stroke-linecap": "round" }) + fill("M62 -52L48 -48L60 -42Z", "#ffd9a6") + dot(84, -46, 2.2, "#5a1402") + fill("M86 -30L84 -14L92 -30Z", "#ffcf96") + fill("M-62 -8L-74 -20L-60 -16Z", "#ffcf96"), { filter: "url(#soft)" });

function droneView() {
  const arcs = (cx, r, y1, y2) => both((s) => { const x = (y) => mx(s, cx - Math.sqrt(r * r - (y - 359.7) ** 2)); return path(`M${n2(x(y1))} ${y1}A${r} ${r} 0 0 ${s > 0 ? 0 : 1} ${n2(x(y2))} ${y2}`, O.line, 1.7); });
  const inner = (y, r = 453) => 640 - Math.sqrt(r * r - (y - 359.7) ** 2);
  const main = (y) => 637.5 - Math.sqrt(466 * 466 - (y - 359.7) ** 2), outer = (y) => 632.3 - Math.sqrt(526 * 526 - (y - 359.7) ** 2);
  const label = (s, x, y, str, on) => text(mx(s, x), y, str, 3.9, on ? O.bright : O.line, { a: s > 0 ? "start" : "end", ls: 0.14 });
  let beadsOut = "";
  for (let a = -24.5; a <= 24.5; a += 0.56) beadsOut += both((s) => dot(mx(s, 640 - 461.4 * Math.cos(a * Math.PI / 180)), 359.7 + 461.4 * Math.sin(a * Math.PI / 180), 1.25, Math.abs(a) > 8 ? O.bright : O.line));
  const barrel = `M239 118.4H1041A466 466 0 0 1 1041 601.4H239A466 466 0 0 1 239 118.4Z`;
  const left = [184.9, 218.5, 251.7, 284.8, 301.6].map((y, i) => line(-14, y, outer(y) - 3, y, i % 2 ? O.dim : O.line) + line(outer(y) + 3, y, main(y), y, i % 2 ? O.line : O.bright, i % 2 ? 1 : 1.5)).join("") +
    [["POS. DATA", 193, 1], ["GROUND ALT", 226.5], ["H. ERROR", 260], ["AIR PRESSURE", 293, 1]].map(([s, y, on]) => label(1, outer(y) + 9, y, s, on)).join("") +
    [23.3, 56.6, 90, 106.6].map((x) => line(x, 184.9, x, 284.8, O.dim)).join("") + rect(56.6, 218.5, 33.4, 33.2, O.dim, { opacity: 0.35 }) + rect(23.3, 251.7, 33.3, 33.1, O.dim, { opacity: 0.35 }) + [19, 53, 86, 102.5].flatMap((x) => [188, 213.5, 221.5, 247, 255, 280].map((y) => rect(x - 1.8, y - 0.9, 3.6, 1.8, (x + y) % 3 > 1 ? O.bright : O.line))).join("") + text(6, 293, "31.4", 3.4, O.line) +
    [418.4, 435, 468.3, 485, 501.6, 535].map((y, i) => (i === 1 ? "" : line(i === 0 ? 56.6 : -14, y, outer(y) - 3, y, i % 2 ? O.dim : O.line)) + (i < 4 || i === 5 ? line(outer(y) + 3, y, main(y), y, i === 2 || i === 3 ? O.bright : O.line, i === 2 || i === 3 ? 1.5 : 1) : "")).join("") + label(1, outer(426.3) + 7, 426.3, "BATTERY", 1) + label(1, outer(476) + 7, 476, "LEVELS") +
    [[23.3, 435], [56.6, 435], [56.6, 451.7], [23.3, 468.3]].map(([x, y]) => frame(x - 4.3, y - 4.3, 8.6, 8.6, O.line, 1.2) + dot(x, y, 1.5, O.bright)).join("") + text(66, 435, "0417 <tspan font-weight='700'>31</tspan>", 3.8, O.line) + text(66, 451.7, "2264 <tspan font-weight='700'>08</tspan>", 3.8, O.line) + rect(27.5, 483.7, 21, 2.6, O.bright) + path("M23 518A8.5 8.5 0 0 0 40 518M69 518A8.5 8.5 0 0 1 86 518", O.line, 1.3) + dot(77.5, 518, 1.2, O.bright) + dot(69, 526.5, 1.2, O.bright) + dot(86, 526.5, 1.2, O.bright);
  const rowsUp = [184.9, 201.5, 218.5, 235, 251.7, 268.3, 284.9, 301.6], rowsLow = [418.4, 435, 451.7, 468.3, 485, 501.6, 518.3, 535];
  const right = rowsUp.map((y, i) => line(mx(-1, outer(y) - 3), y, 1294, y, O.dim) + line(mx(-1, outer(y) + 3), y, mx(-1, main(y)), y, i % 3 ? O.line : O.bright, i % 3 ? 1 : 1.5)).join("") + label(-1, outer(193) + 9, 193, "GPS DATA", 1) + [..."ABCDEF"].map((s, i) => label(-1, outer(210 + i * 16.6) + 8, 210 + i * 16.6, s, i % 2)).join("") +
    [1173, 1190, 1206.6, 1223.3, 1240, 1256.6, 1273.3].map((x) => line(x, 184.9, x, 301.6, O.dim)).join("") + [[1173, 185], [1190, 268], [1257, 285]].map(([x, y]) => rect(x, y, 16.6, 16.6, O.line, { opacity: 0.4 })).join("") + [[1225.5, 204], [1242, 204], [1242, 220.5]].map(([x, y]) => rect(x, y, 12.5, 12.5, O.bright, { opacity: 0.75 })).join("") + dot(1223.3, 251.7, 14.5, O.bright, { opacity: 0.22 }) + dot(1223.3, 251.7, 2.4, O.bright) + frame(1240, 251.7, 16.6, 16.6, O.bright, 1.4) + [[1231, 226], [1231, 243.5], [1198.5, 260]].map(([x, y]) => dot(x, y, 1.7, O.bright)).join("") +
    rowsLow.map((y, i) => line(mx(-1, outer(y) - 3), y, 1294, y, O.line, 0.9) + line(mx(-1, outer(y) + 3), y, mx(-1, main(y)), y, i % 3 ? O.line : O.bright, i % 3 ? 1 : 1.5)).join("") +
    [["RADAR", 1215], ["DAMAGE", 1250], ["SENSOR", 1240], ["BATTERY", 1215], ["FUEL", 1236], ["TEMP", 1223], ["CORE", 1213]].map(([s, x], i) => { const y = 426.6 + i * 16.67; return label(-1, outer(y) + 8, y, s, i % 2) + line(mx(-1, outer(y) - 5), y, 1273, y, O.dim) + line(1206.6, y, x, y, O.line, 1.3) + dot(1192, y, 1.2, O.bright) + dot(1206.6, y, 1.1, O.line) + g(dot(0, 0, 2, O.bright), { transform: `translate(${x} ${n2(y)})`, ...(i === 1 ? { id: "damage" } : {}) }); }).join("");
  const teeth = Array.from({ length: 180 }, (_, i) => line(341 + i * 3.345, 125.8, 341 + i * 3.345, i % 10 ? 128.8 : 131, O.bright, 1)).join("");
  const top = line(248, 110.5, 597, 110.5, O.line) + line(683, 110.5, 1031, 110.5, O.line) + line(248, 118.4, 1031, 118.4, O.line, 1.3) + line(606, 101.5, 673, 101.5, O.bright, 1.2) + rect(606, 106, 67, 8.7, O.line) + text(640, 110.4, "SCANNING MODE", 4.3, "#4a1000", { a: "middle", id: "modeLabel", ls: 0.08 }) + teeth +
    both((s) => line(mx(s, 248), 130.7, mx(s, 340), 130.7, O.line) + dot(mx(s, 248), 126.5, 1.2, O.bright) + dot(mx(s, 248), 130.7, 1.2, O.bright) + path(`M${mx(s, 235)} 160.2H${mx(s, 340)}`, O.line) + path(`M${n2(mx(s, inner(168.4)))} 168.4H${mx(s, 340)}`, O.line, 1.3) + dot(mx(s, 340), 160.2, 1.1, O.bright) + dot(mx(s, 340), 168.4, 1.1, O.bright)) +
    text(245.5, 146, "", 11.8, O.bright, { len: 90, id: "eyeLat", w: 700 }) + text(1035, 146, "", 11.8, O.bright, { a: "end", len: 90, id: "eyeLon", w: 700 }) + text(334, 164.4, "LATITUDE POSITION", 2.2, O.line, { a: "end" }) + text(946, 164.4, "LONGITUDE POSITION", 2.2, O.line);
  const low = both((s) => line(mx(s, inner(551.5)), 551.5, mx(s, 340), 551.5, O.line, 1.3) + line(mx(s, 218), 560, mx(s, 340), 560, O.line) + line(mx(s, 239), 601.4, mx(s, 340), 601.4, O.line, 1.3) + [551.5, 560, 601.4].map((y) => dot(mx(s, 340), y, 1.1, O.bright)).join("")) +
    word("B7", 250, 579.5, 20.5, O.bright, { w: 2.6, gap: 18 }) + line(284, 585, 284, 601.4, O.line) + word("V", 292, 579.5, 20.5, O.bright, { w: 2.6 }) + word("V", 315, 579.5, 20.5, O.line, { w: 1 }) + g("", { id: "eyeNumber" }) + text(250, 606, "DRONE CODE", 2.2, O.line) + text(290, 606, "TASK STATE", 2.2, O.line) + text(990, 606, "DRONE NUMBER", 2.2, O.line, { a: "middle" }) +
    line(248, 610, 1031, 610, O.bright, 1.7) + line(248, 618.4, 545, 618.4, O.line) + line(735, 618.4, 1031, 618.4, O.line) + text(640, 618, "DRONE MODEL <tspan font-weight='400'>TLA 31.B</tspan>", 3.2, O.bright, { a: "middle", ls: 0.12 }) + [557, 582, 700, 718].map((x) => dot(x, 618, 0.9, O.bright)).join("");
  const voice = line(940, 184.9, 1059, 184.9, O.bright, 1.6) + text(944, 193.2, "VOICE ANALYSIS", 4.3, O.bright, { ls: 0.08 }) + line(940, 201.5, 1066, 201.5, O.bright, 1.6) + g(Array.from({ length: 46 }, (_, i) => rect(941 + i * 3, 236, 1.7, 4, i % 9 < 3 || i > 30 ? O.bright : O.line)).join(""), { id: "voiceTeeth" }) + line(940, 241, 1078, 241, O.line, 0.8) + Array.from({ length: 8 }, (_, i) => dot(949 + i * 16.67, 249, 1.2, i % 3 ? O.line : O.bright)).join("") +
    text(944, 262, "", 4.6, O.bright, { ls: 0.12, id: "whoMatch" }) + text(944, 276, "", 4.6, O.line, { ls: 0.12, id: "whoName" });

  /* the reticle, centred on 0 0 */
  const rp = (r, a) => `${n2(r * Math.sin(a * Math.PI / 180))} ${n2(-r * Math.cos(a * Math.PI / 180))}`;
  const rarc = (r, a1, a2, color, w) => path(`M${rp(r, a1)}A${r} ${r} 0 0 ${a2 > a1 ? 1 : 0} ${rp(r, a2)}`, color, w);
  let ret = rarc(206.5, -65, 65, O.line, 1.2) + rarc(206.5, 115, 245, O.line, 1.2) + ring(0, 0, 162.5, O.bright, 2.3);
  for (let a = 51; a <= 129; a += 2.9) ret += both((s) => { const [x, y] = rp(125.5, s * a).split(" "); return dot(+x, +y, 1.6, O.bright); });
  for (let a = 64; a <= 116; a += 1.05) ret += both((s) => path(`M${rp(145, s * a)}L${rp(Math.abs(a - 90) > 25.5 ? 149.5 : 147.3, s * a)}`, O.bright, 1.25));
  ret += both((s) => rarc(100.5, s * 70, s * 110, O.bright, 3.6) + line(-s * 225, 0, -s * 192, 0, O.bright, 2) + line(-s * 117, 0, -s * 101, 0, O.line, 1.2) + dot(-s * 140, 0, 1.1, O.bright) + [-16.7, 16.7].map((y) => line(-s * 136, y, -s * 131.5, y, O.bright, 1.5)).join("") + line(-s * 123, 100, -s * 6, 100, O.line, 1.1) + path(`M${-s * 82} -95L${-s * 97.5} -79M${-s * 82} 95L${-s * 97.5} 79`, O.line, 1.2)) + line(-82, -95, 82, -95, O.line, 1.2, { id: "octagon" }) + dot(0, 100, 1.1, O.bright) + dot(0, 50, 1.2, O.bright) + dot(0, -50, 1.2, O.bright) +
    g(rect(-81.5, -14.6, 163, 29.2, "#5a1500", { opacity: 0.62 }) + frame(-81.5, -14.6, 163, 29.2, O.bright, 1.7) + text(0, 0, "", 15.4, "#ffe9c4", { a: "middle", ls: 0.09, w: 700, id: "verdict" }), { id: "verdictBox", display: "none" }) + text(0, -70, "", 8.4, "#ffe9c4", { a: "middle", ls: 0.16, w: 700, stroke: "#3a0a00", "stroke-width": 3.5, "paint-order": "stroke", id: "analyzing" });

  return `<defs>
    <linearGradient id="warm" x2=".8" y2="1"><stop stop-color="#ffd8a4"/><stop offset=".55" stop-color="#ffb468"/><stop offset="1" stop-color="#e9822f"/></linearGradient>
    <linearGradient id="suit" x2="1" y2=".7"><stop stop-color="#8c2a04"/><stop offset=".4" stop-color="#cf5e14"/><stop offset=".75" stop-color="#9b3406"/><stop offset="1" stop-color="#5a1702"/></linearGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.3"/></filter>
    <radialGradient id="burn" r=".72"><stop offset=".6" stop-color="#1a0000" stop-opacity="0"/><stop offset="1" stop-color="#1a0000" stop-opacity=".8"/></radialGradient>
    <pattern id="scan" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#2a0000" opacity=".12"/></pattern></defs>` +
    g(`<image href="ground.webp" x="-40" y="-20" width="1360" height="576" preserveAspectRatio="none"/>` + g(pilotFigure(), { transform: "translate(596 152)" }) + g(goatFigure(), { transform: "translate(868 356)" }), { id: "ground" }) +
    rect(0, 0, 1280, 536, "url(#scan)") + rect(0, 0, 1280, 536, "url(#burn)") +
    g(fill(`M-20 -40V760H1300V-40Z${barrel}`, "#2a0000", { "fill-rule": "evenodd", opacity: 0.12 }) + fill(`M-20 -40V760H1300V-40ZM174 101.4H1106A526 526 0 0 1 1106 618H174A526 526 0 0 1 174 101.4Z`, "#1a0000", { "fill-rule": "evenodd", opacity: 0.62 }) + arcs(632.3, 526, 101.4, 335) + arcs(632.3, 526, 384.5, 618) + arcs(637.5, 466, 118.4, 318) + arcs(637.5, 466, 401.5, 601.4) + both((s) => path(`M${n2(mx(s, main(185)))} 185A466 466 0 0 ${s > 0 ? 0 : 1} ${n2(mx(s, main(301)))} 301M${n2(mx(s, main(418)))} 418A466 466 0 0 ${s > 0 ? 0 : 1} ${n2(mx(s, main(535)))} 535`, O.bright, 2.2)) +
      both((s) => path(`M${n2(mx(s, inner(168.4)))} 168.4A453 453 0 0 ${s > 0 ? 0 : 1} ${n2(mx(s, inner(551.5)))} 551.5`, O.line, 1.2)) + beadsOut + left + right + top + low + voice, { transform: "translate(640 270) scale(.981 .941) translate(-640 -360)" }) +
    g(ret, { id: "reticle" });
}
