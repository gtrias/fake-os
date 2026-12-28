"use strict";
/* GREGAL — tribute to the flight visor and the workshop of Iron Man (2008).
   Everything is drawn in one SVG of 1920 x 800, the size of the frames without
   their black bars. Coordinates are measured on the frames in
   refs/iron-man-jarvis/; the names, texts and objects are the tribute's. */
(() => {
const $ = (id) => document.getElementById(id);
const stage = $("stage"), pov = $("pov");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const f1 = (v) => Math.round(v * 10) / 10;
/* fixed pseudo-random numbers: the same picture on every visit */
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---- drawing helpers ---- */
function N(tag, attrs = {}, ...kids) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
  for (const k of kids.flat(9)) if (k) e.appendChild(k);
  return e;
}
const G = (attrs, ...kids) => N("g", attrs, kids);
const line = (d, w = 2, a = {}) => N("path", { d, "stroke-width": w, ...a, class: a.class ? "ln " + a.class : "ln" });
const area = (d, a = {}) => N("path", { d, fill: "currentColor", ...a });
const circle = (x, y, r, w, a = {}) => N("circle", { cx: x, cy: y, r, "stroke-width": w, ...a, class: a.class ? "ln " + a.class : "ln" });
const poly = (pts, close) => pts.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("") + (close ? "Z" : "");
const polar = (x, y, r, deg) => [x + r * Math.cos(rad(deg)), y + r * Math.sin(rad(deg))];
/* arc from a to b degrees, clockwise, 0 = right */
function arc(x, y, r, a, b) {
  const p = polar(x, y, r, a), q = polar(x, y, r, b);
  return `M${f1(p[0])} ${f1(p[1])}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${f1(q[0])} ${f1(q[1])}`;
}
const spokes = (x, y, r0, r1, n, from = 0, to = 360) => {
  let d = "";
  for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n; d += poly([polar(x, y, r0, a), polar(x, y, r1, a)]); }
  return d;
};
/* text by capital height h, on its baseline; w forces the measured width */
const CAP = 0.75;
function T(x, y, s, h, a = {}) {
  const { w, bold = .09, ...rest } = a;
  const e = N("text", { x, y, "font-size": f1(h / CAP), fill: "currentColor", stroke: "currentColor", "stroke-width": f1(h * bold),
    textLength: w, lengthAdjust: w && "spacingAndGlyphs", ...rest });
  e.textContent = s;
  return e;
}
const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
/* write only what changes: an equal value would still repaint the picture */
const at = (e, attrs) => { for (const k in attrs) if (e.getAttribute(k) !== String(attrs[k])) e.setAttribute(k, attrs[k]); };
const C = { cyan: "var(--cyan)", dim: "var(--cyan-dim)", green: "var(--green)", red: "var(--red)", white: "var(--white)", mark: "var(--mark)" };
/* something the visitor can press, by pointer or by Tab and Enter */
function press(node, label, fn) {
  at(node, { tabindex: 0, role: "button", "aria-label": label });
  node.addEventListener("click", (e) => { if (!swallow) fn(e); swallow = false; });
  node.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); fn(e); }
  });
  return node;
}
let swallow = false;            /* a drag is not a click */
const pad = (n, k) => String(Math.round(Math.abs(n))).padStart(k, "0");
const say = (s) => put($("status"), s);

/* ---- state ---- */
const S = {
  view: "flight", shot: "harbour", frozen: false, clock: 0,
  /* flight */
  alt: 1200, pitch: 0, heading: 0, lock: 0, card: false, horizon: false, thrust: .62, plane: 0,
  climb: .34, record: false, ice: 0, dead: false, boot: 1,
  /* field */
  aim: [659, 324], boards: [], auto: true, hop: 0, lens: [1145, 324], zoom: 3, lensOn: true, info: true,
  /* table */
  yaw: 0, apart: 1, worn: false, piece: 0, lit: "",
  /* board */
  node: 0, open: 0, fan: 0,
};
const VIEWS = {
  flight: [["harbour", "Harbour"], ["map", "Map"], ["climb", "Climb"]],
  field: [["range", "Range"], ["valley", "Valley"]],
  table: [["holo", "Hologram"], ["keys", "Glass keys"]],
  board: [["pod", "Drawing"]],
};
const TABS = Object.keys(VIEWS);
const SHOTS = {};               /* name -> { draw, tick, keys, acts, hint, focus } */
let R = {};                     /* nodes of the shot on screen */

/* =====================================================================
   F1. Flight visor, cyan. Frames FF 1:43 (harbour), 1:04 (map), 2:12 (climb)
   ===================================================================== */

/* The five round gauges, half under the lower edge of the picture. */
const GAUGES = {
  body: (r) => [circle(0, 0, r, 2, { opacity: .5 }), line(arc(0, 0, r * .86, 200, 250) + arc(0, 0, r * .86, 290, 340), 6, { opacity: .7 }),
    /* own figure: a plain flying suit, no plates and no helmet */
    G({ color: "#e08a90" }, circle(0, -r * .55, r * .13, 2), line(`M${-r * .16} ${-r * .38}H${r * .16}L${r * .34} ${r * .2}M${-r * .16} ${-r * .38}L${-r * .34} ${r * .2}M${-r * .14} ${-r * .3}L${-r * .12} ${r * .75}M${r * .14} ${-r * .3}L${r * .12} ${r * .75}M0 ${r * .2}V${r * .75}`, 2))],
  power: (r) => [circle(0, 0, r, 3, { opacity: .45 }), line(spokes(0, 0, r * .84, r * .95, 60), 2, { opacity: .45 }),
    R.dial = line("", r * .2, { style: "color:#d0506c" }), circle(0, 0, r * .4, 2, { opacity: .35 }), N("circle", { r: 3, fill: "#dff" })],
  level: (r) => [circle(0, 0, r, 3), line(spokes(0, 0, r * .8, r * .97, 24, 180, 360), 2, { opacity: .7 }), line(spokes(0, 0, r * .55, r * .97, 3, 290, 340), 3, { opacity: .7 }),
    R.level = G({}, line(`M${-r * .7} 0H${-r * .2}M${r * .2} 0H${r * .7}`, 3), line(`M${-r * .22} ${-r * .55}H${r * .1}M${-r * .22} ${-r * .4}H${r * .3}M${-r * .22} ${-r * .25}H${r * .1}M${-r * .22} ${r * .25}H${r * .1}`, 2),
      line(`M0 0H${r * .4}`, 4, { style: "color:var(--red)" }))],
  scan: (r) => [circle(0, 0, r, 2, { opacity: .5 }), circle(0, 0, r * .84, 7, { opacity: .5 }), circle(0, 0, r * .6, 3, { opacity: .6 }), circle(0, 0, r * .36, 3, { opacity: .5 }),
    line(`M${-r * .86} ${-r * .28}V${r * .5}M${r * .86} ${-r * .28}V${r * .5}`, 6, { "stroke-dasharray": "4 4", style: "color:#cfe" }),
    line(`M${-r * .86} ${-r * .36}v${r * .12}M${r * .86} ${-r * .36}v${r * .12}`, 9, { style: "color:var(--green)" })],
  chart: (r) => [line(arc(0, 0, r * .95, 180, 360), 9, { opacity: .25 }), line(`M${-r * .62} ${-r * .28}L${-r * .5} ${r * .6}H${r * .5}L${r * .5} ${-r * .48}Z`, 3, { opacity: .7 }),
    line(`M${-r * .6} ${-r * .28}L${-r * .2} 0M${r * .48} ${-r * .46}L${r * .16} ${-r * .05}`, 5), circle(0, r * .1, r * .2, 5, { "stroke-dasharray": "10 6" })],
};
function turnGauges() {
  if (R.dial) at(R.dial, { d: arc(0, 0, 46, 178, 178 + S.thrust * 190) });
  if (R.level) at(R.level, { transform: `rotate(${f1(-S.pitch * .8 + (S.horizon || calm ? 0 : Math.sin(S.clock * .7) * 3))})` });
}
const GAUGE_ACT = {
  body: ["Suit check", () => boot()],
  power: ["Power, next step", () => { S.thrust = S.thrust > .9 ? .3 : S.thrust + .16; say(`Power ${Math.round(S.thrust * 100)} %.`); }],
  level: ["Horizon lock", () => horizon()],
  scan: ["Radar, next object", () => { if (S.shot !== "harbour") go("flight", "harbour"); else lockOn(S.lock + 1); }],
  chart: ["Map", () => go("flight", S.shot === "map" ? "harbour" : "map")],
};
/* one row per frame: the film changes places and order between shots (A-) */
function gauges(row, r = 77, tint = C.cyan) {
  return row.map(([name, x, y]) => press(G({ class: "gauge", color: tint, transform: `translate(${x} ${y})` },
    G({}, N("circle", { r, class: "focus" }), N("circle", { r, fill: "#0a1a22", opacity: .55 }), GAUGES[name](r))), GAUGE_ACT[name][0], GAUGE_ACT[name][1]));
}

/* Radar globe of the harbour and the climb, cut by the edge (A-, FF 1:43;
   the coastline is traced over the clearer 0:14, without its house label) */
const COAST = [[-25, -152], [-11, -148], [-11, -133], [-30, -122], [-43, -110], [-48, -73], [-51, -33], [-43, -10], [-20, 2], [10, 13], [54, 25], [65, 22], [74, 37], [104, 58], [127, 85]];
const coastBits = (seed, n, r0, r1) => {
  const d = dice(seed); let s = "";
  for (let i = 0; i < n; i++) {
    let p = polar(0, 0, lerp(r0, r1, d()), d() * 360); const pts = [p];
    for (let k = 0; k < 6; k++) { p = [p[0] + (d() - .5) * 24, p[1] + (d() - .5) * 20]; if (Math.hypot(...p) > r0 && Math.hypot(...p) < r1) pts.push(p); }
    s += poly(pts);
  }
  return s;
};
function radar(x, y) {
  return G({ transform: `translate(${x} ${y})`, color: "#3aa8d0" },
    N("circle", { r: 172, fill: "#0b4a66", opacity: .6 }), N("circle", { r: 172, fill: "url(#lines)", opacity: .5 }),
    line(arc(0, 0, 178, 150, 243), 20, { opacity: .55 }), circle(0, 0, 187, 2, { opacity: .7 }), circle(0, 0, 160, 3, { opacity: .8 }), circle(0, 0, 153, 1.5, { opacity: .6 }),
    G({ transform: "translate(22 -16)", opacity: .6 }, circle(0, 0, 34, 2), circle(0, 0, 62, 1.5), circle(0, 0, 88, 1.5), circle(0, 0, 112, 1.5), line(spokes(0, 0, 34, 118, 18), 1)),
    line(coastBits(7, 16, 30, 140), 1.6, { opacity: .8 }), line(poly(COAST), 3.5, { style: "color:#a8ecff" }),
    R.sweep = area(`M0 0L${polar(0, 0, 150, -20).map(f1).join(" ")}A150 150 0 0 1 150 0Z`, { opacity: .16 }));
}

/* Data boxes, upper right. Their labels are generic flight words (A-). */
function boxes(x, y, turn, dx = 206) {
  const row = (i, k) => [T(0, 21.5 * i + 12, k, 12)];
  return G({ transform: `translate(${x} ${y}) rotate(${turn})`, class: "glow", style: "color:#43b4cc" },
    area("M-31 -9L-11 -36H106L88 -18H-2L-20 2Z", { opacity: .8 }), line(`M100 -33H${dx - 6}`, 4, { opacity: .7 }), area(`M${dx - 14} -36H${dx + 96}V-18H${dx + 6}Z`, { opacity: .7 }),
    T(0, -21, "TGT DIST", 12, { style: "color:#06141a", w: 86 }), T(dx + 18, -21, "LOAD", 12, { style: "color:#06141a" }), line("M-24 -7v10M-29 -2h10", 2, { style: "color:#06141a" }),
    row(0, "N"), row(1, "W"), row(2, "RNG"), row(3, "ELV"),
    R.fix = [T(40, 12, "", 12), T(40, 33.5, "", 12), T(56, 55, "", 12), T(56, 76.5, "", 12)],
    [["A1", "60"], ["B2", "49"], ["C3", "39"]].map(([k, v], i) => [T(dx, 25 * i + 5, k, 12), T(dx + 48, 25 * i + 5, v, 12), i === 1 ? null : T(dx + 88, 25 * i + 5, "%", 11, { opacity: .5 })]));
}
function fixes(list) { R.fix.forEach((e, i) => put(e, list ? list[i] : ["---° ---° ---°", "---° ---° ---°", "  ---- M", "  ---- M"][i])); }

/* Compass across the top: 20 degrees per step, 0 at mid. */
function compass(curve, step, h, tone, first, format) {
  const n = Math.floor((curve.at(-1)[0] - curve[0][0]) / step) + 1;
  const yAt = (x) => { const i = Math.max(1, curve.findIndex((p) => p[0] >= x)); const [a, b] = [curve[i - 1], curve[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
  R.compass = { first, format, labels: Array.from({ length: n }, (_, i) => T(curve[0][0] + i * step, yAt(curve[0][0] + i * step), "", h, { "text-anchor": "middle" })) };
  return G({ class: "glow", color: tone }, R.compass.labels);
}
function turnCompass() {
  const { first, format, labels } = R.compass;
  labels.forEach((e, i) => put(e, format(first + i * 20 + Math.round(S.heading))));
}

/* Altitude in thousands (green) and pitch in tens (red): two moving columns. */
function columns(o) {
  R.columns = o;
  o.high = Array.from({ length: 11 }, () => G({}, line(o.dash, 3), T(o.gx, 0, "", 17), T(o.gx + 34, -3, "000", 12)));
  o.tilt = Array.from({ length: 13 }, () => G({}, line(`M${o.tx} 0h${o.tw || 24}`, 4.5, { style: "color:#c8d4d8" }), T(o.rx, 5.5, "", 11, { "text-anchor": "end" })));
  o.box = G({ color: "#2fb0a0" }, N("rect", { x: 0, y: -14, width: 62, height: 27, fill: "#134a4c", stroke: "#2a8080", opacity: .55 }), o.boxText = T(31, 5, "", 12, { "text-anchor": "middle" }));
  return G({}, o.high, o.tilt, o.box);
}
function moveColumns() {
  const o = R.columns, top = Math.ceil(S.alt / 1000) + 5;
  o.high.forEach((g, i) => {
    const v = top - i, y = o.zero + (S.alt - 1200) / 1000 * o.gp - v * o.gp;
    at(g, { transform: `translate(${f1(o.lean * (y - o.zero))} ${f1(y)})`, opacity: y < -20 || y > 820 ? 0 : f1(clamp(1.3 - Math.abs(y - o.mid) / 330, .1, 1)), color: C.green });
    put(g.children[1], (v < 0 ? "-" : "") + pad(v, 2));
    at(g.children[1], { x: o.gx - (v < 0 ? 9 : 0) });
  });
  const mid = Math.round(S.pitch / 20) * 20;
  o.tilt.forEach((g, i) => {
    const v = mid + (6 - i) * 20, y = o.level - (v - S.pitch) / 20 * o.tp;
    at(g, { transform: `translate(${f1(o.lean * (y - o.level))} ${f1(y)})`, opacity: f1(clamp(1.35 - Math.abs(y - o.level) / 330, .12, 1)) });
    put(g.children[1], (v < 0 ? "-" : "") + pad(v, 3));
    at(g.children[1], { style: `color:var(--${v === 0 ? "green" : "red"})` });
  });
  at(o.box, { transform: `translate(${o.bx} ${o.by})` });
  put(o.boxText, String(Math.round(S.heading) + 11));
}

/* A bar of the horizon: a thick stroke with a hooked end */
const bar = (x0, y0, x1, y1, w, o) => G({ opacity: o, color: "#7cb0ba" },
  area(poly([[x0, y0 - w * .4], [x0 + w, y0 - w * .75], [x1, y1 - w * .5], [x1, y1 + w * .5], [x0 + w * 1.4, y0 + w * .35], [x0 + 3, y0 + w]], true), { "stroke-linejoin": "round", stroke: "currentColor", "stroke-width": 3 }));

/* ---- harbour ---- */
/* the lock ring is 226 px on the wheel; the other two objects are the tribute's choice (I) */
const OBJECTS = [
  { name: "Harbour Wheel", x: 740, y: 421, r: 226, fix: ["40° 38' 11\"", "00° 52' 40\"", " 1204 M", "   41 M"],
    text: ["Turns once every nine minutes, always", "against the clock. Thirty-six cabins,", "one of them painted by mistake.", "", "* Lit from dusk to one o'clock", "* Closes when the north-east wind", "  passes 60 km/h", "* The last cabin is kept empty"] },
  { name: "Mole Light", x: 1160, y: 440, r: 120, fix: ["40° 38' 02\"", "00° 53' 07\"", " 1650 M", "   12 M"],
    text: ["A white light on the end of the mole.", "Two flashes and a pause of six seconds.", "", "* Boats keep it on their left", "* The keeper answers on channel nine"] },
  { name: "Flight 212", x: 343, y: 181, r: 70, fix: ["40° 41' 30\"", "00° 49' 15\"", " 8830 M", " 1460 M"],
    text: ["Two propellers, nineteen seats.", "Bringing the evening papers.", "", "* On time", "* Descending to the north field"] },
];
const planeShape = "M24 0Q22 -3 14 -3L4 -3L-6 -22H-11L-6 -3H-16L-21 -9H-24L-21 0L-24 9H-21L-16 3H-6L-11 22H-6L4 3H14Q22 3 24 0Z";
const plane = (x, y, s, flip, tag) => G({ transform: `translate(${x} ${y})` }, area(planeShape, { transform: `scale(${flip ? -s : s} ${s})` }),
  G({ transform: `translate(${flip ? 34 * s : -34 * s} ${-14 * s})` }, area(flip ? `M0 0L${14 * s} ${-14 * s}H${90 * s}V${-2 * s}H${20 * s}Z` : `M0 0L${-14 * s} ${-14 * s}H${-90 * s}V${-2 * s}H${-20 * s}Z`),
    s > .8 && T(flip ? 24 * s : -84 * s, -4 * s, tag, 8 * s, { style: "color:#06222c" })));

function wheel(x, y, r) {
  const rim = [], arms = [];
  for (let i = 0; i < 64; i++) { const p = polar(x, y, r + (i % 2 ? 3 : -3), i * 5.625); rim.push(N("circle", { cx: f1(p[0]), cy: f1(p[1]), r: 4.4, fill: i % 5 ? "#e8a070" : "#ffd9b0" })); }
  for (let i = 0; i < 20; i++) {
    const a = i * 18 - 90, q = (r0, r1, w, c) => arms.push(line(poly([polar(x, y, r0, a), polar(x, y, r1, a)]), w, { color: c, "stroke-linecap": "round", "stroke-dasharray": "5 7" }));
    q(30, 80, 6, i % 2 ? "#4fb0a8" : "#bfe4dc"); q(88, 118, 9, i % 3 ? "#a8242c" : "#d04038");
  }
  return R.wheel = G({}, area(`M${x - 40} ${y + 60}L${x - 120} ${y + 130}H${x + 130}L${x + 40} ${y + 60}Z`, { fill: "#a89890", opacity: .35 }),
    line(`M${x} ${y}L${x - 62} ${y + 135}M${x} ${y}L${x + 62} ${y + 135}`, 7, { color: "#b8c4bc", opacity: .5 }),
    circle(x, y, r, 13, { color: "#8c3a24", opacity: .55 }), R.turning = G({}, rim, arms), N("circle", { cx: x, cy: y, r: 34, fill: "#8fd8cc", opacity: .35 }), N("circle", { cx: x, cy: y, r: 19, fill: "#e8f4e0" }));
}

SHOTS.harbour = {
  focus: 760, hint: "← → next object · ↑ ↓ climb or descend · Enter opens the sheet · H horizon · look down at the gauges (pointer or Tab) and press one",
  draw() {
    const ladder = [];
    for (let i = 0; i < 14; i++) {
      const y = 99 + i * 39, long = i % 4 === 0, w = long ? 190 : 112, x = 947 + (y - 99) * .155;
      ladder.push(bar(x - w / 2, y + w * .078, x + w / 2, y - w * .078, long ? 9 : 6, long ? .55 : .26));
    }
    return [
      N("rect", { width: 1920, height: 800, fill: "#070912" }), N("rect", { width: 1920, height: 330, fill: "url(#dusk)" }),
      R.far = G({}, area("M0 682L361 560L539 519L960 358L1254 300L1498 254L1755 200L1920 182V800H0Z", { fill: "#0a1019" }), area("M960 370L1456 288L1920 257V800H300Z", { fill: "#080b12", opacity: .6 }),
        line("M0 682L361 560L539 519M960 358L1254 300L1498 254L1755 200L1920 182", 2, { color: "#33475a" }), line("M1456 288L1920 257M960 645L1740 545", 1.5, { color: "#1c2c40" }),
        SCENES.LIGHTS.map(([x, y, r, c]) => N("circle", { cx: x, cy: y, r, fill: c })),
        area("M397 482L430 472L461 482V500H397Z", { fill: "#d8a888" }), line("M1155 400V438", 4, { color: "#2a7870" }), wheel(721, 426, 131)),
      G({ color: "#2f6a9c" }, line("M361 38Q660 40 903 29", 2.5, { color: "#4a90b0" }), line("M830 31L903 29", 6, { color: "#8ccadc" }), line("M352 3V24L361 38M960 27L1425 1", 2, { color: "#4a90b0" }),
        line("M366 16Q700 18 1100 2", 5, { opacity: .55 }), line(Array.from({ length: 31 }, (_, i) => `M${391 + i * 23} ${f1((i % 4 ? 8 : 3) - i * .33)}v${i % 4 ? 15 : 24}`).join(""), 2, { opacity: .6 })),
      compass([[401, 53], [811, 48], [1020, 36], [1223, 23], [1390, 9]], 41.2, 8, "#5fa8bc", 162, (v) => String((v % 360 + 360) % 360)),
      R.mach = T(380, 90, "", 17, { style: "color:#2f8aa8", class: "glow" }),
      columns({ dash: "M-6 -8h8", gx: -1, gp: 86, zero: 565, mid: 400, lean: .035, tx: 77, rx: 144, level: 446, tp: 56.6, bx: 172, by: 473 }),
      G({ color: "#3a86a8", opacity: .7 }, plane(343, 181, .55, false, ""), plane(1109, 136, .5, true, ""), plane(1366, 95, .5, false, "")),
      R.ladder = G({}, bar(430, 316, 800, 249, 17, .62), bar(1152, 190, 1520, 128, 19, .72), bar(1165, 532, 1392, 503, 13, .5), ladder),
      R.lockLine = G({ color: "#bff2ff", class: "glow", opacity: 0 }, area("M500 660L1700 236V246L1200 424V436L960 512V498L500 672Z"), T(770, 560, "LEVEL HELD", 22, { transform: "rotate(-19.4 770 560)", w: 260 })),
      boxes(1523, 43, -3.6), radar(1905, 640),
      OBJECTS.map((o, i) => press(N("circle", { cx: o.x, cy: o.y, r: o.r * .8, class: "focus" }), o.name, () => { if (S.lock === i) openCard(!S.card); else lockOn(i); })),
      R.ring = G({ style: "pointer-events:none", class: "glow", color: "#7fd4dc" }, circle(0, 0, 226, 5), line(arc(0, 0, 221, 215, 283), 17), line(arc(0, 0, 220, -40, 22), 13), line(arc(0, 0, 221, 25, 80), 15),
        area("M-36 -226L-26 -242H16L28 -226Z"), area("M20 222L26 244H62L76 218Z"), area("M224 -18h14v34h-14z"), R.lead = line("", 4)),
      R.sheet = G({ color: "#cdeff8", class: "glow" }),
      R.gaugeRow = gauges([["body", 420, 847], ["power", 656, 826], ["level", 974, 807], ["scan", 1327, 795], ["chart", 1569, 791]]),
    ];
  },
  start() { lockOn(S.lock, true); if (S.card) openCard(true); },
  tick(dt) {
    turnCompass(); moveColumns();
    put(R.mach, `MACH ${(.1 + S.thrust * .306).toFixed(2)}`);
    at(R.ladder, { transform: `translate(0 ${f1(S.pitch * 1.6)})` });
    at(R.turning, { transform: `rotate(${f1(-S.clock * 3)} 721 426)` });
    at(R.lockLine, { opacity: S.horizon ? 1 : 0 });
    const o = OBJECTS[S.lock], q = R.at;
    const k = calm || S.frozen ? 1 : 1 - Math.exp(-dt * 9);
    q[0] = lerp(q[0], o.x, k); q[1] = lerp(q[1], o.y, k); q[2] = lerp(q[2], o.r, k);
    at(R.ring, { transform: `translate(${f1(q[0])} ${f1(q[1])}) scale(${(q[2] / 226).toFixed(3)}) rotate(${S.shotTime ? f1(clamp(1 - S.shotTime, 0, 1) * 160) : 0})` });
    S.shotTime = (S.shotTime || 0) + dt;
    if (S.shotTime > .9 || calm) fixes(o.fix);
  },
  keys(k) {
    if (k === "ArrowRight") lockOn(S.lock + 1);
    else if (k === "ArrowLeft") lockOn(S.lock - 1);
    else if (k === "ArrowUp" || k === "ArrowDown") {
      S.alt = clamp(S.alt + (k === "ArrowUp" ? 200 : -200), 0, 9000); S.pitch = clamp(S.pitch + (k === "ArrowUp" ? 4 : -4), -24, 24);
      say(`Altitude ${S.alt} m, pitch ${S.pitch}°.`);
      if (S.alt === 9000) go("flight", "climb");
    } else if (k === "Enter" || k === " ") openCard(!S.card);
    else if (k === "h") horizon();
    else return false;
    return true;
  },
  acts: () => [["Next object", () => lockOn(S.lock + 1)], ["Sheet", () => openCard(!S.card), S.card], ["Up", () => key("ArrowUp")], ["Down", () => key("ArrowDown")], ["Horizon", horizon, S.horizon]],
};
function lockOn(i, still) {
  S.lock = (i + OBJECTS.length) % OBJECTS.length;
  const o = OBJECTS[S.lock];
  if (still || !R.at) R.at = [o.x, o.y, o.r];
  S.shotTime = still ? 5 : 0;
  fixes(null); if (!still) openCard(false);
  look(o.x);
  say(`Locked on: ${o.name}.`);
  if (!still) refresh();
}
/* information sheet, measured on FF 1:54: 1433-1911 x 296-585 */
function openCard(on) {
  S.card = on;
  const g = R.sheet, o = OBJECTS[S.lock];
  g.replaceChildren();
  at(R.lead, { d: on ? "M125 188L170 240H330" : "" });
  if (on) {
    for (const e of [area("M1433 305L1870 297L1911 345V585L1433 572Z", { fill: "#04121a", opacity: .72 }), line("M1433 305L1870 297L1920 353M1433 305V572L1920 586", 3), line("M1434 308L1554 304", 9), line("M1870 298L1920 352", 7), line("M1435 572L1464 573", 7),
      T(1455, 352, o.name, 15), ...o.text.map((s, i) => T(1455, 384 + i * 20, s, 9, { bold: .03 })), T(1455, 556, "Harbour office, night desk", 9, { bold: .03, opacity: .8 }),
      G({ transform: "translate(1862 440)", color: "#8fdce8" }, S.lock ? circle(0, 0, 34, 2) : N("ellipse", { rx: 34, ry: 74, class: "ln", "stroke-width": 2 }), S.lock ? line(spokes(0, 0, 8, 34, 12), 1.5) : [N("ellipse", { rx: 22, ry: 74, class: "ln", "stroke-width": 1.5 }), line(Array.from({ length: 12 }, (_, i) => `M${f1(22 * Math.cos(i * .52))} ${f1(74 * Math.sin(i * .52))}L${f1(34 * Math.cos(i * .52))} ${f1(74 * Math.sin(i * .52))}M0 0L${f1(28 * Math.cos(i * .52))} ${f1(74 * Math.sin(i * .52))}`).join(""), 1.2), line("M0 0L-26 104M0 0L26 104", 2)])]) g.appendChild(e);
    look(1672); say(`${o.name}: sheet open.`);
  }
  refresh();
}
function horizon() {
  if (S.shot !== "harbour") go("flight", "harbour");
  S.horizon = !S.horizon; if (S.horizon) S.pitch = 0;
  say(S.horizon ? "Horizon held level." : "Horizon released."); refresh();
}

/* ---- map ---- */
/* ridge and shore traced over the frame at FF 1:04 */
const RIDGE = [[0, 316], [73, 297], [130, 300], [190, 322], [214, 306], [266, 269], [312, 260], [340, 272], [384, 276], [420, 285], [453, 222], [474, 240], [517, 241], [535, 268], [565, 286], [620, 292], [700, 300], [790, 308], [845, 303], [905, 310], [960, 306], [1014, 293], [1080, 300], [1130, 306], [1170, 299], [1245, 305], [1290, 300], [1365, 310], [1408, 301], [1470, 312], [1520, 306], [1607, 310], [1700, 330], [1795, 338], [1860, 320], [1920, 311]];
const SHORE = [[527, 798], [588, 734], [655, 675], [649, 645], [656, 628], [701, 611], [688, 603], [649, 599], [618, 584], [640, 570], [692, 532], [712, 522], [732, 516], [745, 497], [756, 486], [753, 467], [774, 452], [784, 447], [830, 436], [980, 416], [1206, 410], [1210, 398], [1500, 376], [1700, 369], [1810, 365], [1870, 367], [1920, 366]];
const FLIGHTS = [
  { id: "GR 212", x: 453, y: 132, s: 1.05, flip: false, note: ["Two propellers, 19 seats", "Height: 1460 m", "Speed: 380 km/h", "From: Port Vell", "Gate: north field"] },
  { id: "MIS 40", x: 898, y: 121, s: 1.05, flip: true, note: ["Mail, night service", "Height: 2210 m", "Speed: 415 km/h", "From: Cap Roig", "Gate: post shed"] },
  { id: "LLV 7", x: 1446, y: 152, s: 1, flip: true, note: ["Fire patrol, one tank", "Height: 640 m", "Speed: 260 km/h", "From: the lake", "Gate: none, stays up"] },
  { id: "XAL 93", x: 1642, y: 130, s: 1, flip: false, note: ["Four engines, freight", "Height: 3050 m", "Speed: 610 km/h", "From: the south", "Gate: east apron"] },
];
const TOWER = [["TRM", "North tower: 212, the field is yours after the mail."], ["", "212: thank you, going round once."], ["", "40: mail on final, lights in sight."], ["TRM", "North tower: 40, clear to land."], ["", "7: patrol stays over the ridge until dawn."], ["TRM", "North tower: all traffic, a visor is flying"], [null, "low over the harbour. No flight plan."]];
const LAMPS = [[582, 423], [677, 435], [771, 447], [863, 457], [955, 469], [1041, 483], [1127, 500], [1209, 519], [1281, 539], [1349, 563], [1406, 588]];

function along(pts, u) {
  const x = lerp(pts[0][0], pts.at(-1)[0], u), i = clamp(pts.findIndex((p) => p[0] >= x), 1, pts.length - 1);
  return [x, lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1))];
}
function mesh() {
  /* rows of the land from ridge to shore; far rows bunch together as in the frame */
  const d = dice(11), rows = 13, cols = 64, P = [];
  const shoreX = (u) => { const i = u * (SHORE.length - 1), k = Math.min(SHORE.length - 2, Math.floor(i)); return [lerp(SHORE[k][0], SHORE[k + 1][0], i - k), lerp(SHORE[k][1], SHORE[k + 1][1], i - k)]; };
  for (let c = 0; c <= cols; c++) {
    const u = c / cols, top = along(RIDGE, u), low = u < .32 ? shoreX(u / .32 * .6) : along(SHORE.slice(16), (u - .32) / .68), col = [];
    for (let r = 0; r <= rows; r++) {
      const t = r / rows, bump = r && r < rows ? (d() - .5) * lerp(26, 5, clamp(u * 2.4, 0, 1)) * (1 - t) : 0;
      col.push([lerp(top[0], low[0], t ** 1.2), lerp(top[1], low[1], t ** (u < .32 ? 1.7 : 1.1)) + bump]);
    }
    P.push(col);
  }
  let s = "";
  for (let r = 0; r <= rows; r++) s += poly(P.map((c) => c[r]));
  for (let c = 0; c <= cols; c += c < 20 ? 2 : 1) s += poly(P[c]);
  return s;
}
SHOTS.map = {
  focus: 420, hint: "← → choose a flight, or click it · ↑ ↓ turn the globe · Enter follows the flight out to the harbour",
  draw() {
    const sparks = dice(5);
    return [
      N("rect", { width: 1920, height: 800, fill: "#26231f" }), N("rect", { width: 1920, height: 800, fill: "url(#hall)" }),
      line("M0 218H1920M972 0V285M1326 0V285M1690 0V400M0 285H1445", 2, { color: "#12110f" }), area(`M500 286H1445V604${LAMPS.slice().reverse().map((p) => `L${p[0]} ${p[1]}`).join("")}L500 414Z`, { fill: "#2c3634" }),
      LAMPS.map(([x, y], i) => [area(`M${x - 12} 288H${x + 12}V${y - 80}Q${x + 13} ${y - 48} ${x + 30} ${y - 26}L${x} ${y - 3}L${x - 30} ${y - 26}Q${x - 13} ${y - 48} ${x - 12} ${y - 80}Z`, { fill: "#c8dcd4", opacity: i === 9 ? .25 : .42, filter: "url(#soft)" }), area(`M${x} ${y - 2}L${x + 13} ${y - 30}Q${x} ${y - 60} ${x - 13} ${y - 30}Z`, { fill: "#fff6e8", opacity: .7, filter: "url(#soft)" })]),
      area(`M500 430${LAMPS.map((p) => `L${p[0]} ${p[1] + 5}`).join("")}L1445 610V800H0V560Z`, { fill: "#1b1f1e" }), area(`M560 436${LAMPS.map((p) => `L${p[0]} ${p[1] + 4}`).join("")}L1440 606L1200 580L900 500Z`, { fill: "#0d0e0d" }),
      LAMPS.map(([x, y]) => N("circle", { cx: x, cy: y, r: 5, fill: "#ffe8d0" })), N("rect", { width: 470, height: 800, fill: "url(#shade)" }),
      area(poly([...RIDGE, ...SHORE.slice().reverse(), [0, 800]], true), { fill: "#22335c", opacity: .2 }), G({ color: "#4fb4d8", class: "glow" }, line(mesh(), 1.3, { opacity: .85 }), line(poly(SHORE), 2.2), line([4, 6, 8, 11, 13, 14, 15].map((i) => `M${120 + i * 12} ${SHORE[i > 8 ? i : i - 3][1]}H${SHORE[i > 8 ? i : i - 3][0]}`).join("") + "M365 734L655 602M290 798L700 500M527 798L700 640M365 734L240 640L90 560M365 734H588", 1.3, { opacity: .6 })),
      G({ color: "#8fe6ff" }, [[1060, 382, 110], [1420, 340, 90]].map(([x, y, w]) => line(Array.from({ length: 130 }, () => { const a = sparks() + sparks() - 1; return `M${f1(x + a * w)} ${f1(y + (sparks() + sparks() - 1) * 22)}h${f1(3 + sparks() * 6)}`; }).join(""), 3, { opacity: .75 }))),
      G({ class: "glow", color: "#9fdcec" }, T(840, 274, "North Mole", 11, { bold: 0 }), area("M835 277H932L920 284H848Z"), line("M932 278L985 330", 2), T(1202, 262, "TRM", 21, { bold: 0, w: 52 }), area("M1196 267H1262L1250 274H1206Z"), line("M1262 267L1345 314", 2)),
      compass([[399, 14], [1580, 14]], 51.2, 10, C.cyan, -231, (v) => (v < 0 ? "-" : "") + Math.abs(v)),
      columns({ dash: "M30 -7h24", gx: 73, gp: 78.3, zero: 451, mid: 430, lean: -.012, tx: 176, rx: 245, level: 435, tp: 51, bx: 274, by: 434 }),
      /* tower log */
      G({ color: "#2fbf7f", class: "glow", style: "--halo:#1c8a58" }, area("M1318 101L1330 89L1505 82L1514 90H1526L1536 78L1790 66L1804 80V95L1557 105L1554 98L1333 103L1332 115L1321 118Z", { opacity: .8 }), line("M1799 94L1792 315", 7, { opacity: .7 }),
        T(1566, 90, "TRAMUNTANA APPROACH", 11, { style: "color:#0a3a26", w: 215 }),
        R.log = TOWER.map(([who, s], i) => { const y = [152, 177, 202, 228, 252, 279, 292][i]; return G({ opacity: .55 }, who === null ? null : who ? T(1375, y, who, 9) : area(planeShape, { transform: `translate(1388 ${y - 5}) scale(.6) rotate(-14)` }), T(1425, y, s, 7.5, { bold: .02 })); })),
      G({ color: "#59d0f4", class: "glow" }, plane(205, 57, .45, false), plane(410, 220, .55, false), plane(1160, 148, .5, true), plane(1036, 191, .45, false), plane(1309, 279, .5, false),
        R.planes = FLIGHTS.map((f, i) => press(G({}, N("circle", { cx: f.x, cy: f.y, r: 40, class: "focus" }), plane(f.x, f.y, f.s, f.flip, f.id)), `Flight ${f.id}`, () => follow(i))),
        R.mark = circle(0, 0, 40, 2.5, { "stroke-dasharray": "40 22" })),
      globe(422, 495),
      R.sheet = G({ class: "glow", style: "color:var(--teal);--halo:#108a94" }),
      R.gaugeRow = gauges([["level", 458, 826], ["power", 680, 816], ["scan", 962, 812], ["body", 1270, 814], ["chart", 1520, 830]], 71),
    ];
  },
  start() { S.alt = 1200; S.pitch = 0; follow(S.plane, true); },
  tick(dt) {
    turnCompass(); moveColumns();
    if (!calm) S.heading = Math.sin(S.clock * .4) * 6 + S.spin;
    at(R.sector, { transform: `rotate(${f1(S.heading * 2)})` });
    at(R.mark, { transform: `translate(${FLIGHTS[S.plane].x} ${FLIGHTS[S.plane].y}) rotate(${f1(S.clock * 40)})` });
    at(R.fanWire, { transform: `translate(1652 564) rotate(${f1(S.clock * 24)})` });
  },
  keys(k) {
    if (k === "ArrowRight") follow(S.plane + 1);
    else if (k === "ArrowLeft") follow(S.plane - 1);
    else if (k === "ArrowUp" || k === "ArrowDown") { S.spin += k === "ArrowUp" ? 10 : -10; if (calm) S.heading = S.spin; say(`Globe turned to ${S.spin}°.`); }
    else if (k === "Enter" || k === " ") { S.lock = 2; go("flight", "harbour"); }
    else return false;
    return true;
  },
  acts: () => [["Next flight", () => follow(S.plane + 1)], ["Turn left", () => key("ArrowDown")], ["Turn right", () => key("ArrowUp")]],
};
S.spin = 0;
function globe(x, y) {
  return G({ transform: `translate(${x} ${y})` },
    N("circle", { r: 164, fill: "#0a1420", opacity: .75 }), N("circle", { r: 92, fill: "url(#sea)" }), line("M0 32V196", 21, { color: "#2fb8c8", opacity: .55 }), line("M0 -32V-150", 18, { color: "#2fb8c8", opacity: .4 }),
    G({ color: "#8fc8d8" }, line(spokes(0, 0, 32, 152, 18), 1.6, { opacity: .55 }), circle(0, 0, 121, 1.5, { opacity: .5 }), circle(0, 0, 92, 2, { opacity: .5 }), line(coastBits(23, 34, 60, 150), 1.6, { opacity: .8, color: "#58bcec" })),
    N("circle", { r: 32, fill: "#4a4a80", opacity: .8 }), line(spokes(0, 0, 0, 32, 16), 1.2, { color: "#9ab" }),
    R.sector = G({}, area(`M${polar(0, 0, 32, 225).map(f1).join(" ")}L${polar(0, 0, 152, 225).map(f1).join(" ")}A152 152 0 0 1 ${polar(0, 0, 152, 313).map(f1).join(" ")}L${polar(0, 0, 32, 313).map(f1).join(" ")}A32 32 0 0 0 ${polar(0, 0, 32, 225).map(f1).join(" ")}Z`, { fill: "#cfe0e4", opacity: .5 })),
    G({ color: "#93a4ac", class: "glow", style: "--halo:#0006" }, circle(0, 0, 163, 21, { opacity: .62 }), circle(0, 0, 163, 21, { opacity: .5, "stroke-dasharray": "2 3", color: "#5b6a72" }), line(arc(0, 0, 174, 20, 140), 6, { opacity: .5 }), line(arc(0, 0, 197, 158, 245), 14, { opacity: .7 })),
    N("circle", { cx: 87, cy: 45, r: 7, fill: "#ffe4c8" }), N("circle", { cx: 87, cy: 45, r: 17, fill: "#ffd0a0", opacity: .25 }),
    G({ color: "#e8f4f8" }, T(-7, -158, "N", 14), T(160, 5, "E", 14), T(-16, 171, "S", 14), T(-199, 6, "W", 14)));
}
function follow(i, still) {
  S.plane = (i + FLIGHTS.length) % FLIGHTS.length;
  const f = FLIGHTS[S.plane], rings = [];
  for (let k = 1; k < 9; k++) rings.push(circle(0, 0, 10 + k * 9.5, k === 8 ? 5 : 1.5));
  R.sheet.replaceChildren();
  for (const e of [area("M1467 443L1797 449L1854 514V800H1467Z", { fill: "#06161a", opacity: .7 }), line("M1467 444L1797 449L1854 514V640L1845 645V800M1467 444V800", 3), line("M1467 446L1553 447", 9), line("M1797 449L1854 514", 6),
    line("M1467 582H1450L1428 578V500L1446 578V578M1854 570H1920", 1.5, { opacity: 0 }),
    area("M1520 470L1756 475L1789 516V667L1520 651Z", { opacity: .55 }), line("M1520 470L1756 475L1789 516V667L1520 651Z", 3),
    /* own drawing: the front of an engine, as a mesh */
    G({ color: "#b8fbff", opacity: .75 }, R.fanWire = G({ transform: "translate(1652 564)" }, line(spokes(0, 0, 12, 86, 26), 1.4), line(spokes(0, 0, 22, 74, 13, 6, 366), 6, { opacity: .55 })), G({ transform: "translate(1652 564)" }, rings)),
    G({ transform: "rotate(3.2 1512 694)" }, T(1512, 694, `Flight ${f.id}`, 14), f.note.map((s, k) => T(k ? 1526 : 1483, 722 + k * 15, s, 7.6)))]) R.sheet.appendChild(e);
    R.log.forEach((g, k) => at(g, { opacity: TOWER[k][1].startsWith(f.id.replace(/\D/g, "")) || TOWER[k][1].includes(` ${f.id.replace(/\D/g, "")},`) ? 1 : .5 }));
  if (!still) look(f.x);
  say(`Flight ${f.id}: ${f.note[0].toLowerCase()}, ${f.note[1].toLowerCase()}.`);
  refresh();
}

/* ---- climb ---- */
SHOTS.climb = {
  focus: 960, hint: "↑ climb to the record and past it · ↓ descend · B restarts the visor after the ice",
  draw() {
    const steps = [], slant = (y) => [214 - y * .125 + 26, y];
    for (let i = 0; i < 27; i++) { const [x, y] = [240 - i * 2.75, 8 + i * 27]; steps.push(line(i % 2 ? `M${x - 11} ${y}h26` : `M${x - 40} ${y}h82`, i % 2 ? 5 : 2, { color: y < 172 ? "#a8242a" : "#4a7888", opacity: i % 2 ? .45 : .8 })); }
    const rungs = [];
    for (let i = 0; i < 17; i++) { const y = 150 + i * 39, long = i % 4 === 0, w = long ? 205 : 105, x = 985 - i * 4.4 + (long ? 0 : 4); rungs.push(line(`M${x - w / 2} ${y - w * .057}L${x + w / 2} ${y + w * .057}`, long ? 6 : 5, { color: "#5f96a8", opacity: long ? .5 : .16 })); }
    const block = (x, y, w, n, seed) => { const d = dice(seed); return line(Array.from({ length: n }, (_, i) => `M${x + i * .8} ${y + i * 9}l${f1(w * (.7 + d() * .3))} ${f1(w * .07)}`).join(""), 5, { "stroke-dasharray": "13 3 6 2 20 4", opacity: .55 }); };
    return [
      N("rect", { width: 1920, height: 800, fill: "#090805" }), N("circle", { cx: 1145, cy: 387, r: 330, fill: "url(#moonlight)" }),
      R.moon = G({}, N("circle", { cx: 1145, cy: 387, r: 73, fill: "#b4aeaa" }), [[-22, -20, 24, "#96918e"], [18, -30, 17, "#a09a97"], [34, 14, 20, "#8d8885"], [-6, 30, 26, "#c8c2be"], [-38, 18, 13, "#a29c99"], [8, -4, 12, "#c4beba"]].map(([x, y, r, c]) => N("circle", { cx: 1145 + x, cy: 387 + y, r, fill: c, opacity: .7, filter: "url(#soft)" }))),
      R.live = G({},
        G({ color: "#1f5876" }, line("M560 -8L1700 34M560 18L1700 62", 2), line("M560 6L1700 48", 9, { "stroke-dasharray": "2 12", opacity: .8 })), compass([[740, 38], [1700, 105]], 50, 9, "#3f8ca4", 20, (v) => String((v % 360 + 360) % 360)),
        G({ transform: "rotate(3.4 412 24)" }, R.mach = T(412, 24, "", 15, { style: "color:#2a7890", w: 142 })),
        G({ class: "glow" }, line("M181 -4L117 716", 9, { color: "#2c7a94" }), [[70, 164], [245, 312], [445, 548], [640, 716]].map(([a, b]) => line(`M${181 - (a + 4) * .0889} ${a}L${181 - (b + 4) * .0889} ${b}`, 12, { color: "#58b8cc" })),
          [["EDGE", 150, 100], ["HIGH", 304, 122], ["CRUISE", 530, 176], ["LOW", 690, 98]].map(([s, y, w]) => { const x = 164 - y * .0889; return T(x, y, s, 13, { transform: `rotate(-85 ${x} ${y})`, w, style: "color:#2f86ac" }); }), steps),
        G({ color: C.red }, Array.from({ length: 9 }, (_, i) => T(88 - i * 6.4, 101 + i * 60.5, i === 7 ? "000" : (i > 7 ? "-" : "") + pad((7 - i) * 20, 3), 11, { "text-anchor": "end", style: i === 7 ? "color:#2ee04a" : "color:#c03038" }))),
        R.peak = G({}, area("M347 107L440 116L437 147L340 135Z", { fill: "#e0303c" }), T(352, 131, "RECORD", 10, { transform: "rotate(6 352 131)", style: "color:#4a0a10" })),
        R.me = G({}, area("M8 -17L68 -13L66 17L0 13Z", { fill: "#58c0d8" }), T(12, 6, "", 10, { transform: "rotate(4)", style: "color:#06303c" })),
        R.ladder = G({}, bar(352, 440, 752, 467, 14, .6), bar(1134, 508, 1536, 558, 14, .55), bar(632, 153, 878, 175, 7, .32), bar(1110, 199, 1357, 223, 7, .36), rungs),
        R.warm = boxes(1589, 172, 3, 226),
        R.panel = G({ class: "glow", style: "color:#3fc0d4" }, line("M1406 286L1920 320", 6), line("M1404 284v14", 8), line("M1410 284L1520 291M1815 313L1920 322", 15), line("M1446 266L1520 270M1816 292L1920 299", 11, { opacity: .6 }), line("M1492 252L1566 257M1856 273L1920 277", 8, { opacity: .7 }),
          T(1448, 346, "CIRRUS IV RECORD", 24, { transform: "rotate(4.6 1448 346)", w: 372 }), line("M1444 360L1920 396", 2), area("M1682 372L1720 376L1716 386L1682 384Z"), line("M1866 392L1920 396", 11),
          /* own aircraft: a glider with three hulls */
          area("M1467 402L1610 414L1632 430L1608 441L1465 430Z", { opacity: .7 }), area("M1430 461L1690 463Q1780 474 1810 500Q1780 520 1700 508L1540 494Z", { opacity: .75 }), area("M1457 502L1600 514L1624 531L1600 540L1456 530Z", { opacity: .7 }), area("M1548 412H1564L1560 515H1544Z", { opacity: .6 }), N("circle", { cx: 1746, cy: 492, r: 8, fill: "#06202a" }),
          line("M1920 607L1852 598M1862 588L1868 524M1880 594L1893 448M1896 596L1900 448M1908 590L1910 530", 6, { opacity: .75 }),
          line("M1652 500Q1678 398 1722 397", 11, { color: "#e02c3c" }), line("M1722 397Q1742 420 1750 474", 4), T(1614, 582, "31.8 KM", 15, { transform: "rotate(4 1614 582)" }), block(1540, 596, 330, 6, 3), block(1680, 668, 160, 5, 9)),
        R.globe = G({}, radar(2035, 780)),
        R.alarm = G({ opacity: 0 }, area("M0 40L560 62V96L0 74ZM620 60L1560 104V140L620 92Z", { fill: "#c8202c", opacity: .8 }), G({ class: "glow", style: "color:#ff4452;--halo:#a01020" }, area("M946 152H992L998 160L1206 172V224L960 208L946 214Z", { fill: "#c8202c", opacity: .45 }), G({ transform: "rotate(3.4 958 194)" }, T(958, 194, "ICE ON WINGS", 20, { w: 236 }), T(958, 238, "COME DOWN", 13)))),
        R.gaugeRow = gauges([["body", 337, 772], ["power", 592, 790], ["level", 930, 822], ["scan", 1304, 860]])),
      R.off = G({ class: "dark" }, T(960, 560, "PRESS B TO WAKE THE VISOR", 15, { "text-anchor": "middle", style: "color:#5a7884", bold: .02 })),
    ];
  },
  start() { S.dead = false; S.ice = 0; fixes(null); },
  tick(dt) {
    turnCompass();
    put(R.mach, `MACH ${(.4 + S.climb * 1.4).toFixed(2)}`);
    const km = S.climb * 41.4, y = 780 - S.climb * 530;          /* the marker of the frame: .34 -> 600 */
    at(R.me, { transform: `translate(${f1(227 + (600 - y) * .13)} ${f1(y)})` }); put(R.me.children[1], km.toFixed(1));
    if (S.climb > 1.18 && !S.dead) { S.ice += dt; if (S.ice > 3 || calm && S.climb >= 1.28) freezeUp(); } else if (!S.dead) S.ice = 0;
    const warn = S.climb > 1.18 && !S.dead;
    /* one slow pulse a second, no flicker; the lines drift apart */
    at(R.alarm, { opacity: warn ? f1(calm ? 1 : .75 + .25 * Math.sin(S.clock * TAU)) : 0 });
    /* as at FF 2:21: the moon comes to the middle, the radar in, the record panel goes */
    const p = warn ? (calm ? 1 : Math.min(1, S.ice / 1.5)) : 0;
    at(R.ladder, { transform: `translate(0 ${f1(p * 18)}) rotate(${f1(p * 7)} 960 420)` });
    at(R.moon, { transform: `translate(${f1(-155 * p)} ${f1(89 * p)})` });
    at(R.globe, { transform: `translate(${f1(-245 * p)} ${f1(-60 * p)})` }); at(R.panel, { opacity: f1(1 - p) });
    at(R.warm, { style: warn ? "color:#d8404a" : "color:#43b4cc" });
    at(R.live, { opacity: S.dead ? 0 : 1 }); at(R.off, { class: S.dead ? "" : "dark" });
  },
  keys(k) {
    if (k === "ArrowUp" || k === "ArrowDown") {
      if (S.dead) { say("No answer. Press B to wake the visor."); return true; }
      S.climb = clamp(S.climb + (k === "ArrowUp" ? .04 : -.04), 0, 1.28);
      const past = S.climb > 1.1;
      say(S.climb > 1.18 ? "Ice on the wings. Come down." : past && !S.record ? "Past the record." : `Height ${(S.climb * 41.4).toFixed(1)} km.`);
      S.record = past;
    } else if (k === "b") boot();
    else return false;
    return true;
  },
  acts: () => [["Climb", () => key("ArrowUp")], ["Descend", () => key("ArrowDown")], ["Wake (B)", boot]],
};
function freezeUp() { S.dead = true; say("The visor is off. Press B to wake it."); }

/* Start-up: arcs sweep over the picture and settle in under two seconds (I) */
function boot() {
  if (S.view !== "flight") return;
  if (S.shot === "climb") { S.dead = false; S.ice = 0; S.climb = Math.min(S.climb, .34); }
  S.boot = calm ? 1 : 0; say("Visor awake. Good evening.");
}
function bootLayer() {
  return R.boot = G({ color: "#8fe8f4", opacity: 0, style: "pointer-events:none" }, area("M960 760L300 60L520 20L860 640ZM960 760L1620 60L1400 20L1060 640Z", { opacity: .35, filter: "url(#soft)" }),
    R.b1 = G({}, line(arc(0, 0, 300, 120, 290), 60, { opacity: .6 }), circle(0, 0, 210, 5)), R.b2 = G({}, line(arc(0, 0, 430, -60, 50), 70, { opacity: .7 }), line(arc(0, 0, 430, 60, 200), 6)));
}
function bootTick(dt) {
  if (S.boot >= 1) { at(R.boot, { opacity: 0 }); at(R.scene, { opacity: 1 }); return; }
  S.boot = Math.min(1, S.boot + dt / 1.7);
  const t = S.boot, e = 1 - (1 - t) ** 3;
  at(R.boot, { opacity: f1(Math.min(1, t * 6) * (1 - t) * 10) / 10 > 1 ? 1 : (Math.min(1, t * 6) * (1 - t)).toFixed(2) });
  at(R.b1, { transform: `translate(${f1(lerp(200, 960, e))} 380) rotate(${f1(e * 240)}) scale(${f1(lerp(2.2, .7, e) * 10) / 10})` });
  at(R.b2, { transform: `translate(${f1(lerp(1900, 1000, e))} 380) rotate(${f1(-e * 200)})` });
  at(R.scene, { opacity: clamp(t * 1.6 - .3, 0, 1).toFixed(2) });
}

/* =====================================================================
   F2. Field visor, white with red. Frames GF 1:47 (range), 2:31 (valley)
   ===================================================================== */
const ICONS = [
  (r) => [N("circle", { r: r * .32, fill: "currentColor" }), area(`M0 ${-r * .75}L${r * .2} ${-r * .45}H${-r * .2}ZM${-r * .66} ${r * .2}L${-r * .3} ${r * .62}L${-r * .5} ${r * .6}ZM${r * .66} ${r * .2}L${r * .3} ${r * .62}L${r * .5} ${r * .6}Z`)],
  (r) => [circle(0, -r * .08, r * .38, r * .22), line(`M0 ${r * .35}V${r}`, r * .3)],
  (r) => [N("ellipse", { rx: r * .46, ry: r * .19, fill: "currentColor" }), [45, 135, 225, 315].map((a) => { const p = polar(0, 0, r * .56, a); return N("ellipse", { cx: f1(p[0]), cy: f1(p[1]), rx: r * .2, ry: r * .15, fill: C.mark, transform: `rotate(${a + 90} ${f1(p[0])} ${f1(p[1])})` }); })],
  (r) => [circle(0, 0, r * .25, r * .16), [0, 60, 120, 180, 240, 300].map((a) => { const p = polar(0, 0, r * .72, a); return N("circle", { cx: f1(p[0]), cy: f1(p[1]), r: r * .15, fill: "currentColor" }); })],
  (r) => [circle(0, 0, r * .3, r * .2), line(`M${-r * .98} ${r * .1}L${-r * .4} ${-r * .3}M${r * .98} ${r * .1}L${r * .4} ${-r * .3}`, r * .16)],
];
const ICON_ACT = [["Range", () => go("field", "range")], ["Valley", () => go("field", "valley")], ["Act", () => S.shot === "range" ? strike() : toggleLens()], ["Start again", () => { S.boards = []; go("field", S.shot); }], ["Information", () => toggleInfo()]];
const icons = (pts) => pts.map(([x, y], i) => press(G({ class: "gauge glow", color: "#ded8d8", transform: `translate(${x} ${y})`, style: "--halo:#0008" },
  G({}, N("circle", { r: 29, class: "focus" }), circle(0, 0, 28, i === 2 ? 5 : 3), ICONS[i](28))), ICON_ACT[i][0], ICON_ACT[i][1]));

/* ruler along the top, 12 px per tick, a drop every ten */
function ruler(top) {
  let ticks = "", dots = "";
  for (let i = 0; i <= 130; i++) { const x = 337 + i * 12.05, y = top + 20 * Math.sin((x - 337) / 1560 * Math.PI) - 4; ticks += `M${f1(x)} ${f1(y)}v${i % 5 ? 10 : 15}`; if (i % 10 === 0) dots += `M${f1(x - 4)} ${f1(y + 24)}l4 -9l4 9z`; }
  return G({ color: "#e8e4e4", opacity: .85 }, line(`M330 ${top - 6}Q1117 ${top + 30} 1905 ${top - 6}`, 2), line(ticks, 1.6), area(dots));
}
function scale(x, y0, pitch, x2, tagY, valueY) {
  let bold = "", dots = "", thin = "";
  for (let y = y0; y < 800; y += pitch) { bold += `M${x - 12} ${f1(y)}h24`; for (let k = 1; k < 10; k++) dots += `M${x - 4} ${f1(y + pitch * k / 10)}h8`; thin += `M${x2 - 5} ${f1(y + tagY - y0)}h10`; }
  return G({ class: "glow", style: "color:#f0ecec;--halo:#0009" }, line(bold, 7), line(dots, 3), line(`M${x2} ${tagY - 14}V800`, 1.5, { opacity: .7 }), line(thin + thin.replace(/M([\d.]+) ([\d.]+)/g, (_, a, b) => `M${a} ${f1(+b + pitch * .44)}`), 3),
    area(`M${x - 39} ${tagY + 14}V${tagY - 7}L${x - 29} ${tagY - 17}H${x - 17}V${tagY + 14}Z`), T(x - 35, tagY + 9, "A", 15, { style: "color:#2a3a3e" }), area(`M${x2 + 11} ${tagY - 17}H${x2 + 24}L${x2 + 34} ${tagY - 7}V${tagY + 14}H${x2 + 11}Z`), T(x2 + 14, tagY + 9, "P", 15, { style: "color:#2a3a3e" }),
    R.level = T(x2 + 20, valueY, "", 17));
}
/* a sight: two rings, a tick every 10 degrees, four diagonals */
const sight = (r, k = 1) => [circle(0, 0, r, 4 * k), circle(0, 0, r * .66, 3 * k), line(spokes(0, 0, r * .86, r, 36), 2.4 * k), line(spokes(0, 0, r * .57, r * .66, 24), 1.8 * k), line(spokes(0, 0, r * .66, r * 1.22, 4, 45, 405), 3.4 * k)];
const machTag = (x, y) => G({ class: "glow", style: "color:#f0ecec;--halo:#0008" }, area(`M${x} ${y + 27}V${y + 16}L${x + 10} ${y}H${x + 90}V${y + 27}Z`), T(x + 11, y + 20, "MACH", 14, { style: "color:#2e4046", w: 74 }), R.mach = T(x + 102, y + 21, "", 15));
const keyMark = (x, y, c) => G({ color: c, class: "glow", style: "--halo:#0008" }, N("circle", { cx: x, cy: y, r: 16, fill: "currentColor" }), line(`M${x + 14} ${y}h34`, 13, { "stroke-linecap": "round" }), circle(x, y, 7, 3, { color: "#0005" }));
/* column of small print: real lines, too small to read as in the film */
function print(x, y, w, n, seed) {
  const d = dice(seed), words = ["wind", "north east", "range open", "count", "paint", "clear", "check", "board", "return", "steady", "north gate", "safe"];
  return G({ color: "#e8e4e2", opacity: .85 }, Array.from({ length: n }, (_, i) => { if (i % 9 === 5) return null; const s = []; while (s.join(" ").length < 14 + d() * 9) s.push(words[Math.floor(d() * words.length)]); return T(x + (i % 9 === 0 ? 14 : 0), y + i * 8.2, s.join(" ").slice(0, Math.floor(w / 5.2)), 5, { bold: .1 }); }));
}

/* ---- range ---- */
/* Plywood figures stand where the frame has people; no weapons, no faces.
   Each: x and y of the head, head radius, outline from the neck down, kind. */
const BOARDS = [
  { x: 170, y: 262, r: 40, kind: "target", tone: "#24322e", body: [[-26, 34], [-88, 66], [-146, 84], [-150, 150], [-92, 178], [-120, 300], [-142, 480], [-118, 540], [-10, 540], [0, 480], [44, 300], [66, 160], [70, 74], [28, 38]] },
  { x: 293, y: 250, r: 36, kind: "friend", tone: "#3a4c55", body: [[-20, 34], [-70, 72], [-82, 190], [-108, 330], [-72, 352], [-60, 550], [94, 550], [106, 250], [92, 100], [22, 36]] },
  { x: 663, y: 312, r: 44, kind: "target", tone: "#4c5448", body: [[-30, 40], [-108, 74], [-200, 92], [-150, 150], [-130, 240], [-160, 360], [-190, 490], [30, 490], [70, 300], [110, 170], [136, 114], [40, 48]] },
  { x: 868, y: 412, r: 44, kind: "friend", tone: "#6d8a7c", body: [[-40, 20], [-106, 40], [-160, 120], [-170, 210], [-100, 250], [-168, 390], [20, 390], [56, 300], [62, 60], [36, 28]] },
  { x: 1093, y: 212, r: 50, kind: "target", tone: "#42544c", body: [[-30, 44], [-90, 70], [-136, 96], [-128, 140], [-60, 140], [-60, 210], [140, 210], [146, 120], [100, 60], [34, 44]] },
  { x: 1102, y: 340, r: 42, kind: "friend", tone: "#22343f", body: [[-34, 34], [-80, 90], [-100, 230], [-80, 330], [-110, 460], [30, 460], [30, 400], [120, 280], [134, 110], [100, 60], [36, 30]] },
  { x: 1138, y: 422, r: 36, kind: "friend", tone: "#1c2a35", body: [[-28, 28], [-70, 70], [-108, 200], [-60, 250], [-60, 380], [62, 380], [66, 250], [92, 200], [70, 70], [28, 28]] },
  { x: 1622, y: 278, r: 46, kind: "target", tone: "#3c4a42", body: [[-34, 40], [-130, 60], [-226, 90], [-212, 140], [-120, 150], [-150, 300], [-226, 522], [-60, 522], [40, 400], [96, 130], [70, 66], [36, 40]] },
  { x: 1757, y: 362, r: 48, kind: "friend", tone: "#7f8673", body: [[-40, 30], [-120, 70], [-210, 130], [-180, 200], [-60, 200], [60, 260], [100, 160], [76, 60], [38, 26]] },
  { x: 1670, y: 446, r: 40, kind: "friend", tone: "#243c5a", body: [[-34, 26], [-90, 80], [-176, 260], [-120, 300], [-150, 354], [40, 354], [60, 200], [60, 70], [30, 30]] },
  { x: 1772, y: 522, r: 44, kind: "friend", tone: "#2f4654", body: [[-38, 26], [-100, 60], [-140, 130], [-40, 170], [-40, 278], [66, 278], [80, 170], [80, 70], [36, 28]] },
];
SHOTS.range = {
  focus: 640, hint: "move the sight with the pointer or ← → · click or Enter marks a figure · F fires paint at the marked targets · R sets the range again",
  draw() {
    if (!S.boards.length) S.boards = BOARDS.map(() => ({ mark: "", down: false }));
    return [
      N("rect", { width: 1920, height: 800, fill: "#1c2f33" }), N("rect", { x: 315, width: 240, height: 420, fill: "#7fa0a0" }), N("rect", { x: 420, width: 135, height: 330, fill: "#94b2b0" }),
      N("rect", { width: 222, height: 560, fill: "#243c40" }), N("rect", { x: 230, width: 92, height: 560, fill: "#4a5a50" }), line("M226 0V300M322 0Q306 110 318 200", 6, { color: "#dfe4d4", class: "glow" }),
      /* yellow van, canvas truck, shed */
      area("M340 196L372 180L500 186L545 230V430H400Z", { fill: "#6d5c30" }), area("M400 206L545 214V240H404Z", { fill: "#c8c4ac" }), N("rect", { x: 440, y: 232, width: 56, height: 50, fill: "#1a2a2a" }), N("rect", { x: 490, y: 142, width: 34, height: 56, rx: 8, fill: "#10181a" }),
      N("rect", { x: 700, width: 730, height: 420, fill: "#101c20" }), area("M546 0H738L704 110L690 330L560 330L548 180Z", { fill: "#3f6560" }), line("M590 0L574 320M640 0L622 300M688 0L664 200", 7, { color: "#2c4c4a" }), area("M716 178L830 176L850 246L730 262Z", { fill: "#5e7470" }), area("M1250 178L1415 190V206L1250 196Z", { fill: "#6c8580" }),
      area("M690 318H1430V446H1130L930 480L690 430Z", { fill: "#2f5753" }), line("M690 320H1430", 5, { color: "#44706a" }), N("rect", { x: 1070, y: 478, width: 300, height: 100, rx: 20, fill: "#0c1416" }),
      area("M1412 0H1920V640H1470L1440 380Z", { fill: "#34433f" }), line("M1500 0V480M1660 0V380M1690 0V400M1755 0V300", 10, { color: "#2a3836" }), N("rect", { x: 1546, width: 84, height: 58, fill: "#2e5262" }), N("rect", { x: 1590, y: 100, width: 40, height: 180, fill: "#25363a" }), N("rect", { x: 1800, y: 60, width: 120, height: 460, fill: "#1a2628" }),
      area("M0 560L240 520L560 560L900 640L1300 600L1500 520L1920 560V800H0Z", { fill: "#3d4d4d" }), R.stones = N("path", { d: stones(), fill: "#5d6f6e", opacity: .7 }), N("rect", { width: 1920, height: 800, fill: "url(#edge)" }),
      R.boards = BOARDS.map((b, i) => press(G({ transform: "" }, area(poly(b.body.map(([x, y]) => [b.x + x, b.y + y]), true), { fill: b.tone, stroke: "#0008", "stroke-width": 3, "stroke-linejoin": "round" }), line(poly(b.body.map(([x, y]) => [b.x + x * .86 + 4, b.y + 12 + y * .95])), 2, { color: "#fff", opacity: .1 }),
        N("circle", { cx: b.x, cy: b.y, r: b.r, fill: "#a88e78" }), area(`M${b.x - b.r - 3} ${b.y - 4}A${b.r + 3} ${b.r + 3} 0 0 1 ${b.x + b.r + 3} ${b.y - 4}Z`, { fill: b.tone, stroke: "#0006" }), circle(b.x, b.y, b.r, 2, { color: "#0006" }), N("circle", { cx: b.x, cy: b.y, r: b.r + 6, class: "focus" })), `Figure ${i + 1}`, () => { S.auto = false; S.aim = [b.x, b.y]; mark(i); })),
      R.glowEdge = line("", 3.5, { color: "#fff" }), R.glowWide = line("", 12, { color: "#fff", opacity: .22 }), R.marks = G({}),
      ruler(8), G({ class: "glow", style: "color:#f0ecec;--halo:#0008" }, T(895, 46, "N", 15), T(945, 46, "NE", 15), T(1010, 46, "E", 15), T(946, 78, "44", 13)),
      scale(95, 23, 84.7, 130, 106, 490), machTag(-200, 0),
      R.cross = G({ color: "#f4f0f0", style: "pointer-events:none" }), keyMark(1780, 68, "#e83040"), print(1797, 86, 118, 30, 41),
      icons([[1281, 806], [1373, 806], [1466, 806], [1564, 806], [1655, 806]]),
    ];
  },
  start() { S.hop = 0; if (R.first !== false) paintMarks(); },
  tick(dt) {
    if (S.auto && !calm) {
      const rest = BOARDS.findIndex((b, i) => !S.boards[i].mark);
      if (rest >= 0) { const b = BOARDS[rest]; S.aim = [lerp(S.aim[0], b.x, 1 - Math.exp(-dt * 7)), lerp(S.aim[1], b.y, 1 - Math.exp(-dt * 7))]; S.hop += dt; if (S.hop > .8) { S.hop = 0; mark(rest); } }
    }
    const [x, y] = S.aim;
    if (!R.cross.children.length) { for (const e of [R.h = line("", 3.5, { opacity: .85 }), R.v = line("", 3.5, { opacity: .85 }), R.eye = G({}, sight(105), area("M-104 -8H-66V8H-104Z"))]) R.cross.appendChild(e); }
    at(R.h, { d: `M0 ${f1(y)}H1920` }); at(R.v, { d: `M${f1(x)} 0V800` }); at(R.eye, { transform: `translate(${f1(x)} ${f1(y)})` });
    const near = nearest(x, y);
    for (const e of [R.glowEdge, R.glowWide]) at(e, { d: near < 0 || S.boards[near].down ? "" : poly(BOARDS[near].body.map(([a, b]) => [BOARDS[near].x + a, BOARDS[near].y + b])) });
    put(R.level, ((x - 659) / 20 || 0).toFixed(2));
  },
  move(x, y) { S.auto = false; S.aim = [x, y]; },
  click(x, y) { const i = nearest(x, y); if (i >= 0) mark(i); else say("Nothing there."); },
  keys(k) {
    if (k === "ArrowRight" || k === "ArrowLeft") {
      S.auto = false; const by = BOARDS.map((b, i) => i).sort((a, b) => BOARDS[a].x - BOARDS[b].x), d = k === "ArrowRight" ? 1 : -1, now = by.indexOf(nearest(...S.aim, 9999));
      const b = BOARDS[by[(now + d + by.length) % by.length]]; S.aim = [b.x, b.y]; look(b.x);
    } else if (k === "Enter" || k === " ") { const i = nearest(...S.aim); if (i >= 0) mark(i); }
    else if (k === "f") strike();
    else if (k === "r") { S.boards = []; S.auto = true; go("field", "range"); }
    else return false;
    return true;
  },
  acts: () => [["Mark", () => key("Enter")], ["Previous", () => key("ArrowLeft")], ["Next", () => key("ArrowRight")], ["Fire paint (F)", strike], ["Set again (R)", () => key("r")]],
};
function stones() { const d = dice(77); let s = ""; for (let i = 0; i < 150; i++) { const x = d() * 1920, y = 600 + d() * 200, w = 5 + d() * 22; s += `M${f1(x)} ${f1(y)}l${f1(w * .5)} ${f1(-w * .4)}l${f1(w * .6)} ${f1(w * .3)}l${f1(-w * .3)} ${f1(w * .35)}z`; } return s; }
const nearest = (x, y, reach = 95) => { let best = -1, d = reach; BOARDS.forEach((b, i) => { const v = Math.hypot(b.x - x, b.y - y); if (v < d) { d = v; best = i; } }); return best; };
function mark(i) {
  const s = S.boards[i];
  if (s.down) return say("That figure is down.");
  s.mark = BOARDS[i].kind;
  say(s.mark === "target" ? "Marked: target." : "Marked: friend. The paint will not touch it.");
  paintMarks();
}
const base = (b) => Math.min(790, b.y + Math.max(...b.body.map((p) => p[1])));
function paintMarks() {
  R.marks.replaceChildren();
  BOARDS.forEach((b, i) => {
    const s = S.boards[i];
    at(R.boards[i], { transform: s.down ? `translate(0 ${base(b)}) scale(1 .12) translate(0 ${-base(b)})` : "" });
    if (!s.mark || s.down) return;
    R.marks.appendChild(s.mark === "target"
      ? G({ color: C.mark, class: "glow", style: "--halo:#80101c;pointer-events:none", opacity: .92 }, G({ transform: `translate(${b.x} ${b.y})` }, sight(71, 1.1), line("M-71 0H71M0 -71V71", 3)), T(b.x + 74, b.y - 52, "TARGET", 18, { w: 124 }), line(`M${b.x + 74} ${b.y - 44}h124`, 3))
      : G({ color: "#f4f0f0", class: "glow", style: "--halo:#0008;pointer-events:none" }, line(`M${b.x + 37} ${b.y + 101}H${b.x + 164}L${b.x + 180} ${b.y + 121}V${b.y + 141}H${b.x + 37}Z`, 3), T(b.x + 42, b.y + 131, "FRIEND", 18, { w: 122 })));
  });
}
function strike() {
  let n = 0;
  S.boards.forEach((s) => { if (s.mark === "target" && !s.down) { s.down = true; n++; } });
  const left = BOARDS.filter((b, i) => b.kind === "target" && !S.boards[i].down).length;
  say(n ? `${n} target${n > 1 ? "s" : ""} down, ${left ? left + " still standing" : "range clear"}. No friend touched.` : "No marked target. Mark one first.");
  paintMarks();
}

/* ---- valley ---- */
/* what the lens can find; the masts take the place of the film's missiles */
const FINDS = [
  { x: 1145, y: 324, name: "Sounding Rockets", note: "Three weather rockets, on their rail." },
  { x: 470, y: 560, name: "Dry Terraces", note: "Old stone steps. Goats." },
  { x: 1010, y: 640, name: "The Village", note: "Two hundred roofs, one of them blue." },
];
const land = () => SCENES.VALLEY.map(([fill, d]) => N("path", { fill, d }));
const rocket = (x, y, s) => G({ transform: `translate(${x} ${y}) rotate(24) scale(${s})` }, area("M-10 -96Q-7 -128 0 -140Q7 -128 10 -96V70H-10Z", { fill: "#c9c4b8" }), area("M2 -138Q7 -128 10 -96V70H2Z", { fill: "#8a867e" }), area("M-10 34L-34 78V96L-10 74ZM10 34L34 78V96L10 74ZM-10 -92H10V-82H-10Z", { fill: "#a6a298" }), line("M-15 -80V90", 4, { color: "#55524e" }));
SHOTS.valley = {
  focus: 1145, hint: "move the lens with the pointer or the arrows · + and − or the wheel change the zoom · Enter closes or opens the lens · I shows the sheet",
  draw() {
    return [
      N("defs", {}, N("g", { id: "land" }, land(), N("rect", { width: 1920, height: 800, fill: "url(#haze)" })), N("clipPath", { id: "lensClip" }, N("circle", { r: 219 }))),
      N("use", { href: "#land" }),
      /* road and horizon marks */
      line("M282 52Q296 40 312 56Q250 66 226 140Q260 150 330 184", 2, { color: "#c8c8c4", opacity: .6 }), area("M500 134L820 121V131L500 141ZM1120 106L1445 94V101L1120 115Z", { fill: "#e4e0e0", opacity: .55 }), N("rect", { width: 1920, height: 800, fill: "url(#edge)" }),
      G({ color: "#e4e0e2", opacity: .5 }, line(arc(969, 85, 111, 135, 200) + arc(969, 85, 111, -30, 45), 15, { "stroke-dasharray": "3 4" }), line(arc(969, 85, 119, 135, 405), 2.5, { opacity: .7 }), line(arc(969, 85, 103, 135, 405), 2, { opacity: .7 }), T(952, 50, "44", 12), area("M905 0h28v14h-28zM950 0h32v18h-32zM1000 0h26v14h-26z")),
      scale(183, 91, 95.5, 223, 118, 706), machTag(370, 6), keyMark(356, 108, "#e83a50"), print(372, 136, 110, 29, 13),
      G({ class: "glow", style: "color:#f0ecec;--halo:#0008" }, R.range = T(50, 775, "", 21), T(97, 768, "000", 13), T(138, 768, "m", 9)),
      /* small radar, cut by the left edge */
      G({ transform: "translate(8 540)", color: "#e6dcdc" }, N("circle", { r: 88, fill: "#c8b8b4", opacity: .3 }), circle(0, 0, 112, 3, { opacity: .5 }), circle(0, 0, 100, 2, { opacity: .5 }), circle(0, 0, 88, 5, { opacity: .7 }), circle(0, 0, 52, 5, { opacity: .6 }), circle(0, 0, 26, 2, { opacity: .5 }), line(spokes(0, 0, 0, 88, 14), 1, { opacity: .5 }), line("M-10 -84L-4 -20L20 14L44 74", 4, { opacity: .7 }), area("M-3 -56h8v8h8v8h-8v8h-8v-8h-8v-8h8z", { fill: "#e83a50" })),
      R.dialBox = G({ transform: "translate(1787 270)" }, dial()),
      R.lens = G({ class: "lens" }, N("circle", { r: 222, fill: "#2a3038" }), N("g", { "clip-path": "url(#lensClip)" }, R.lensUse = G({}, N("use", { href: "#land" }), G({ transform: "translate(1145 324) scale(.333)" }, area("M20 -230H240V170L150 60L60 -60Z", { fill: "#3a3f4a" }), area("M-230 40L-150 -40L-110 60L-60 120L-140 230H-230Z", { fill: "#4a4c54" }), area("M-150 230L-60 110L60 150L170 110L230 230Z", { fill: "#34363e" }), rocket(-85, 20, 1.5), rocket(0, 5, 1.6), rocket(110, 30, 1.6))),
        N("rect", { x: -230, y: -230, width: 460, height: 460, fill: "url(#lines2)", opacity: .5 })),
        G({ color: "#f2ecf2", class: "glow", style: "--halo:#fff8" }, circle(0, 0, 222, 5), line(arc(0, 0, 221, 90, 180), 15), line(arc(0, 0, 220, 262, 305), 12), area("M112 -200L134 -214L156 -196L140 -176ZM-226 52L-244 62L-236 96L-206 104Z")), R.lead = line("", 4, { color: "#f2ecf2" })),
      R.info = G({ color: "#f4f0f0", class: "glow", style: "--halo:#0008" }),
      icons([[1340, 783], [1447, 783], [1556, 783], [1668, 783], [1775, 783]]),
    ];
  },
  start() { S.found = -1; seek(); },
  tick() {
    const [x, y] = S.lens, z = S.zoom;
    at(R.lens, { transform: `translate(${f1(x)} ${f1(y)})`, opacity: S.lensOn ? 1 : 0 });
    at(R.lensUse, { transform: `scale(${z.toFixed(2)}) translate(${f1(-x)} ${f1(-y)})` });
    put(R.range, pad(90 + (324 - y) * .05, 2)); put(R.mach, (.17 + (calm ? 0 : Math.round(Math.sin(S.clock * .7)) * .01)).toFixed(2)); put(R.level, "-" + (31.77 + (y - 324) * .08).toFixed(2));
  },
  move(x, y) { S.lens = [x, y]; S.lensOn = true; seek(); },
  click() { say(S.found >= 0 ? FINDS[S.found].note : "Only stones here."); },
  keys(k) {
    const d = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[k];
    if (d) { S.lens = [clamp(S.lens[0] + d[0], 0, 1920), clamp(S.lens[1] + d[1], 0, 800)]; look(S.lens[0]); seek(); }
    else if (k === "+" || k === "=" || k === "-") { S.zoom = clamp(S.zoom * (k === "-" ? .8 : 1.25), 1.5, 8); say(`Zoom ${S.zoom.toFixed(1)}x.`); }
    else if (k === "Enter" || k === " ") toggleLens();
    else if (k === "i") toggleInfo();
    else return false;
    return true;
  },
  acts: () => [["Zoom in", () => key("+")], ["Zoom out", () => key("-")], ["Next find", () => { const f = FINDS[(Math.max(S.found, -1) + 1) % FINDS.length]; S.lens = [f.x, f.y]; S.lensOn = true; look(f.x); seek(); }], ["Lens", toggleLens, S.lensOn], ["Sheet (I)", toggleInfo, S.info]],
};
function toggleLens() { S.lensOn = !S.lensOn; S.found = -2; seek(); say(S.lensOn ? "Lens open." : "Lens closed."); refresh(); }
function toggleInfo() { S.info = !S.info; if (S.shot === "valley") { S.found = -2; seek(); } say(S.info ? "Sheets on." : "Sheets off."); refresh(); }
function seek() {
  const i = S.lensOn ? FINDS.findIndex((f) => Math.hypot(f.x - S.lens[0], f.y - S.lens[1]) < 90) : -1;
  if (i === S.found) return;
  S.found = i;
  const show = i >= 0 && S.info;
  R.info.replaceChildren();
  at(R.dialBox, { opacity: show ? 0 : .85 }); at(R.lead, { d: show ? "M100 200L122 232" : "" });
  if (i < 0) return;
  say(`Found: ${FINDS[i].name}. ${FINDS[i].note}`);
  if (!show) return;
  /* sheet and its shadow frame, as at GF 2:31 */
  const edge = "M1508 168L1783 165L1832 235V366L1825 372V550L1512 555Z";
  for (const e of [area(edge, { fill: "#2a3036", opacity: .45 }), line(edge, 4), line("M1508 169L1600 167M1783 165L1832 235", 8), line("M1546 162V148L1818 146L1872 212V344L1864 350V530L1550 534V240", 3, { opacity: .75 }),
    T(1518, 222, FINDS[i].name, 18, { w: i ? undefined : 270 }), print(1575, 240, 100, 9, 21 + i), print(1650, 344, 160, 18, 31 + i),
    ...(i ? [circle(1610, 420, 34, 4), line("M1580 420h60M1610 390v60", 3)] : [G({ transform: "translate(1638 408) rotate(8) scale(.62)" }, rocket(0, 0, 1)), G({ transform: "translate(1735 278) rotate(66) scale(.36)" }, rocket(0, 0, 1))])]) R.info.appendChild(e);
}
/* the big dial, measured on GF 3:06 */
function dial() {
  const lobes = [[-86, -154], [-56, -140]];
  return G({ color: "#e8e6e4", class: "glow", style: "--halo:#0008" },
    N("circle", { r: 150, fill: "#0a1012", opacity: .55 }), area(`M-196 -204A262 262 0 0 1 133 -219L133 -160A212 212 0 0 0 -60 -203L-78 -206Z`, { opacity: .16 }), line(arc(0, 0, 258, 200, 236), 13, { opacity: .85 }), line(arc(0, 0, 258, 240, 300), 2.5), line(arc(0, 0, 211, 252, 305), 2.5), line(spokes(0, 0, 211, 256, 6, 250, 298), 1.6, { opacity: .7 }),
    T(-15, -234, "N", 15), line(arc(0, 0, 184, 222, 268), 6, { "stroke-dasharray": "2.5 5" }), line(arc(0, 0, 165, 226, 260), 5), line(arc(-66, -104, 40, 20, 100), 3), line(spokes(-66, -104, 30, 40, 8, 20, 100), 2), T(-78, -100, "V", 13),
    [[8, -166, 22], [44, -156, 31], [76, -120, 34]].map(([x, y, r]) => [N("circle", { cx: x, cy: y, r, fill: "#fff", opacity: .12 }), line(arc(x, y, r, 190, 400), 3), line(`M${x + 2} ${y + 6}l8 -18l4 18`, 3)]),
    [[-124, -84, 32], [-125, -30, 8], [-124, 30, -5], [-122, 84, -34]].map(([x, y, a]) => G({ transform: `translate(${x} ${y}) rotate(${a})` }, area("M-26 -13H20L28 -7V7L20 13H-26Z", { opacity: .5 }), line("M-29 -14V14", 5))),
    line(arc(0, 0, 112, 150, 212), 5, { opacity: .7 }), circle(0, 0, 66, 4), line("M-42 -52l-10 -10M42 -52l10 -10M-34 58l-6 12M34 58l6 12", 4), line(arc(0, 0, 58, 250, 290), 7), line(arc(0, 0, 60, 15, 40), 6), line("M0 -118V120", 3, { "stroke-dasharray": "3 4" }), line("M-90 0H122", 3, { "stroke-dasharray": "3 4" }), area("M-6 -6h12v12h-12z"),
    line(spokes(0, 0, 112, 150, 22, -50, 82), 9, { opacity: .5 }), line(arc(0, 0, 112, -50, 82), 2.5), area("M-134 118H12L18 136V148H-40L-44 158H-112Z", { opacity: .6 }), N("circle", { cy: 112, r: 13, fill: "currentColor", opacity: .7 }), circle(-96, -2, 9, 0), G({ transform: "translate(-94 -4)" }, circle(0, -26, 5, 3), line("M-9 -17H9M-8 -17V8M8 -17V8M-5 6V34M5 6V34", 3)));
}

/* =====================================================================
   F3. Workshop: light table with a hologram, and glass keys.
   Frames HT 2:48 and 2:52 (table), 0:01 (keys)
   ===================================================================== */
/* The table top was rectified from its four corners at HT 2:48. On that plane
   (1400 x 1188) the rings are true circles; this puts the plane back. */
const PLANE = homography([[0, 0], [1400, 0], [1400, 1188], [0, 1188]], [[832, 597], [1610, 607], [1765, 795], [580, 772]]);
function homography(src, dst) {
  const m = [];
  src.forEach(([x, y], i) => { const [u, v] = dst[i]; m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const k = m[r][c] / m[c][c]; for (let j = c; j < 9; j++) m[r][j] -= k * m[c][j]; }
  }
  return m.map((r, i) => r[8] / r[i]);
}
const onTable = (u, v) => { const h = PLANE, w = h[6] * u + h[7] * v + 1; return [(h[0] * u + h[1] * v + h[2]) / w, (h[3] * u + h[4] * v + h[5]) / w]; };
const flat = (pts, close) => poly(pts.map((p) => onTable(...p)), close);
const RINGS = [658, 631];
const ringPts = (r, a = 0, b = 360) => { const n = Math.max(8, Math.round((b - a) / 5)); return Array.from({ length: n + 1 }, (_, i) => polar(...RINGS, r, a + (b - a) * i / n)); };
const band = (r0, r1, a = 0, b = 360) => flat(ringPts(r1, a, b)) + flat(ringPts(r0, a, b).reverse()).replace("M", b - a === 360 ? "M" : "L") + "Z";
const rectOn = (x, y, w, h) => flat([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);

/* Hologram parts: 3D lines around their own centre, in picture pixels.
   Places follow HT 2:48; the parts are those of a wind-gauge arm (own object). */
const hoop = (r, x = 0, y = 0, z = 0, axis = "z") => Array.from({ length: 25 }, (_, i) => { const c = r * Math.cos(i / 24 * TAU), s = r * Math.sin(i / 24 * TAU); return axis === "z" ? [x + c, y + s, z] : axis === "x" ? [x, y + c, z + s] : [x + c, y, z + s]; });
const box = (x0, y0, x1, y1, z) => [[[x0, y0, -z], [x1, y0, -z], [x1, y1, -z], [x0, y1, -z], [x0, y0, -z]], [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]], ...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [[x, y, -z], [x, y, z]])];
const wheelOf = (x, y, r, w) => [hoop(r, x, y, -w), hoop(r, x, y, w), hoop(r * .55, x, y, w), hoop(r * .2, x, y, w), hoop(r * .2, x, y, -w)];
const PARTS = [
  { name: "head block", at: [-192, -53], home: [-150, 0], solid: [1, 2], lines: [...box(-72, -21, 18, 6, 18), ...wheelOf(-28, 5, 26, 10), ...wheelOf(20, -4, 24, 22), [[18, -21, 18], [72, 2, 10], [74, 30, 10], [20, 26, 18]]] },
  { name: "lower rail", at: [-54, -6], home: [-20, 14], solid: [0], lines: [...box(-88, -10, 104, 8, 12), ...wheelOf(-58, -20, 23, 9), ...wheelOf(-28, -26, 24, 9), hoop(12, -136, -4, 0), hoop(12, -88, -14, 0), [[-136, -14, 0], [104, -18, 0]], [[-136, 8, 0], [104, 8, 0]]] },
  { name: "spring sheet", at: [-70, 32], home: [-20, 26], solid: [], lines: [...[-14, -8, -2, 4, 10].map((y) => [[-76, y + 12, 0], [80, y, 0]]), hoop(18, -84, 8, 0, "x"), hoop(24, -88, 6, 6, "x"), hoop(18, 82, 0, 0, "x")] },
  { name: "upper rail", at: [146, -65], home: [30, -16], solid: [0, 1], lines: [...box(-98, 4, 122, 20, 11), ...box(-96, -14, 40, 0, 9), ...wheelOf(-126, 12, 23, 9), ...wheelOf(-100, 8, 22, 9), [[-82, -20, 0], [-36, -36, 0], [106, -30, 0], [122, -8, 0], [146, -20, 0], [166, -14, 0], [160, 10, 0], [122, 18, 0]], hoop(5, -36, -36, 0), hoop(5, 106, -30, 0)] },
  { name: "cradle", at: [58, 66], home: [40, 30], solid: [], lines: [[[-48, -36, 12], [-44, 14, 12], [-34, 26, 12], [-20, 26, 12], [-8, -8, 12], [-4, -34, 12], [-48, -36, 12]], [[36, -28, -12], [48, 20, -12], [66, 22, -12], [80, -4, -12], [84, -32, -12], [76, -34, -12], [70, -4, -12], [58, 12, -12], [44, -28, -12], [36, -28, -12]], [[-34, 28, 12], [60, 22, -12]], [[-20, 14, 12], [70, 4, -12]], [[4, -26, 0], [76, -30, 0]], hoop(5, -38, -24, 12), hoop(5, -12, -26, 12), hoop(4, -30, 0, 12), hoop(26, 52, -66, 0, "x"), hoop(16, 48, -62, 0)] },
  { name: "cap", at: [250, 6], home: [118, -4], solid: [], lines: [hoop(29, 0, -16, 0, "y"), hoop(31, 0, -10, 0, "y"), hoop(31, 0, 2, 0, "y"), hoop(26, 0, 14, 0, "y"), hoop(14, 0, 18, 0, "y"), ...[-31, 31].map((x) => [[x, -10, 0], [x, 2, 0]])] },
  { name: "collar", at: [236, 92], home: [84, 10], solid: [], lines: [hoop(34, -16, 0, 0, "x"), hoop(34, 16, 0, 0, "x"), hoop(26, 16, 0, 0, "x"), hoop(26, -16, 0, 0, "x"), ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return [[-16, 34 * Math.cos(a), 34 * Math.sin(a)], [16, 34 * Math.cos(a), 34 * Math.sin(a)]]; })] },
];
const HUB = [1160, 487];
const parts = PARTS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, gone: false, held: false }));
S.parts = parts;

SHOTS.holo = {
  focus: 1160, hint: "drag a part; throw it off the table to discard it · drag the empty space or ← → to turn · X takes it apart or joins it · Tab and Delete throw a part · H wears it on your hand · R brings all back",
  draw() {
    return [
      SCENES.ROOM.map(([fill, d]) => N("path", { fill, d })), N("rect", { width: 1920, height: 800, fill: "url(#edge)", opacity: .35 }),
      /* wall screen: own content */
      G({ color: "#38c8e0", class: "glow" }, area("M320 126L548 116L552 258L326 272Z", { fill: "#0a3a48" }), area("M320 126L400 122L470 190L402 268L326 272Z", { fill: "#1f8ca4", opacity: .5 }), line("M340 146h40M340 154h30M340 162h38M340 170h26M430 150h70M430 160h50M424 210h90M424 220h70M330 262L545 250", 3), circle(462, 190, 26, 3), circle(462, 190, 14, 2)),
      /* light table */
      area("M822 590L1625 598L1800 800H560L572 775Z", { fill: "#54646a" }), area("M560 780L585 786L1790 812V840H400Z", { fill: "#0d100f" }), area("M1625 598L1700 606L1900 830H1800Z", { fill: "#141311" }), area(flat([[0, 0], [1400, 0], [1400, 1188], [0, 1188]], true), { fill: "url(#top)" }), line(flat([[0, 0], [1400, 0], [1400, 1188], [0, 1188]], true), 5, { color: "#a8c4c4" }),
      area(band(255, 341), { fill: "#3cb4ae", "fill-rule": "evenodd" }), R.hatch = area("", { fill: "#2f8f90", opacity: .5 }), area(band(232, 255), { fill: "#62b4ac", opacity: .8, "fill-rule": "evenodd" }), area(flat(ringPts(232), true), { fill: "#a4cfc6" }), line(flat(ringPts(222), true), 3.5, { color: "#eef6f0" }), area(band(175, 212), { fill: "#8cc4ba", "fill-rule": "evenodd" }), area(flat(ringPts(86), true), { fill: "#d6e0da" }),
      R.wedge = area("", { fill: "#5f9a94", opacity: .75 }), R.ticks = line("", 2, { color: "#4a6f70" }),
      R.menu = G({ color: "#3fa8a4" }, line(rectOn(1050, 158, 295, 363), 2.5), area(rectOn(1050, 416, 295, 92), { opacity: .85 }), [1120, 1197, 1274].map((u) => line(flat(Array.from({ length: 13 }, (_, i) => polar(u, 463, 18, i * 30)), true), 2, { color: "#e4f2ee" })), line([190, 225, 260, 295, 330, 365].map((v) => flat([[1075, v], [1190 + v % 90, v]])).join(""), 1.6, { opacity: .5 }),
        line(rectOn(1165, 545, 175, 212), 2.5), area(rectOn(1222, 556, 92, 170), { opacity: .4 }), area(rectOn(1180, 700, 30, 28))),
      [["Take apart", 1120, () => key("x")], ["Wear it", 1197, () => key("h")], ["Bring back", 1274, () => key("r")]].map(([s, u, fn]) => { const [x, y] = onTable(u, 463); return press(N("ellipse", { cx: f1(x), cy: f1(y), rx: 22, ry: 14, class: "focus" }), s, fn); }),
      R.back = N("rect", { width: 1920, height: 590, fill: "transparent" }),
      R.shine = N("ellipse", { cx: 1163, cy: 660, rx: 250, ry: 40, fill: "url(#shine)" }),
      G({ style: "mix-blend-mode:screen" }, R.pieces = PARTS.map((p, i) => press(G({ class: "piece" },
        N("path", { fill: "none", stroke: "transparent", "stroke-width": 26, "pointer-events": "stroke" }), N("path", { class: "ln", color: "#d03058", opacity: .5, "stroke-width": 2, transform: "translate(2.4 .6)" }), N("path", { class: "ln", color: "#3060d0", opacity: .5, "stroke-width": 2, transform: "translate(-2.4 -.6)" }),
        N("path", { fill: "#2f9a5c", opacity: .55 }), N("path", { class: "ln", color: "#2fa868", opacity: .55, "stroke-width": 9 }), N("path", { class: "ln wire", color: "#a8f0c4", "stroke-width": 2 })), p.name, () => { S.piece = i; say(`The ${p.name}. Delete throws it away.`); }))),
    ];
  },
  start() {
    R.pieces.forEach((g, i) => { g.addEventListener("pointerdown", (e) => grab(e, i)); g.addEventListener("focus", () => { S.piece = i; }); });
    R.back.addEventListener("pointerdown", (e) => grab(e, -1));
  },
  tick(dt) {
    const target = S.wantApart ?? 1; S.apart = calm || S.frozen ? target : lerp(S.apart, target, 1 - Math.exp(-dt * 6));
    const a = calm ? 60 : S.clock * 14;
    at(R.hatch, { d: band(255, 341, 130 + a, 215 + a) }); at(R.wedge, { d: band(86, 122, -60 - a, 88 - a) });
    at(R.ticks, { d: Array.from({ length: 24 }, (_, i) => flat([polar(...RINGS, 92, 70 + i * 5), polar(...RINGS, 118, 70 + i * 5)])).join("") });
    PARTS.forEach((p, i) => {
      const m = parts[i], g = R.pieces[i];
      if (!m.held && (m.vx || m.vy)) {
        m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 500 * dt;
        const [x, y] = placeOf(i);
        if (x < 60 || x > 1880 || y > 760 || y < -80) discard(i);
      }
      at(g, { opacity: m.gone ? 0 : 1, "pointer-events": m.gone ? "none" : "auto" });
      if (m.gone) return;
      const d = shape(p, i);
      for (const k of [0, 1, 2, 4, 5]) at(g.children[k], { d: d.all });
      at(g.children[3], { d: d.fill });
    });
  },
  move(x, y) { S.hand = [x, y]; },
  keys(k) {
    if (k === "ArrowLeft" || k === "ArrowRight") { S.yaw += k === "ArrowLeft" ? -.2 : .2; say(`Turned ${Math.round(S.yaw * 57.3)}°.`); }
    else if (k === "x") { S.wantApart = S.wantApart === 0 ? 1 : 0; say(S.wantApart ? "Taken apart." : "Joined: an arm for a wind gauge."); }
    else if (k === "h") { S.worn = !S.worn; S.wantApart = S.worn ? 0 : 1; if (S.worn && !S.hand) S.hand = HUB; say(S.worn ? "Your hand is inside. Move it." : "Back on the table."); }
    else if (k === "Delete" || k === "Backspace") throwPart(S.piece);
    else if (k === "r") { parts.forEach((m) => Object.assign(m, { x: 0, y: 0, vx: 0, vy: 0, gone: false })); S.yaw = 0; S.worn = false; S.wantApart = 1; say("All seven parts are back."); }
    else return false;
    refresh();
    return true;
  },
  acts: () => [["Turn left", () => key("ArrowLeft")], ["Turn right", () => key("ArrowRight")], [S.wantApart === 0 ? "Take apart (X)" : "Join (X)", () => key("x")], ["Throw a part", () => { const i = parts.findIndex((m) => !m.gone); if (i >= 0) throwPart(i); }], ["Wear it (H)", () => key("h"), S.worn], ["Bring back (R)", () => key("r")]],
};
function placeOf(i) {
  const p = PARTS[i], m = parts[i], k = S.apart, c = Math.cos(S.yaw);
  let x = lerp(p.home[0], p.at[0], k) * c, y = lerp(p.home[1], p.at[1], k), hub = HUB;
  if (S.worn && S.hand) { [x, y] = [-y * 1.1, x * 1.1]; hub = [S.hand[0], S.hand[1] - 30]; }   /* upright along the arm, as at HT 2:52 */
  return [hub[0] + x + m.x, hub[1] + y + m.y];
}
function shape(p, i) {
  const [cx, cy] = placeOf(i), c = Math.cos(S.yaw), s = Math.sin(S.yaw), up = S.worn && S.hand;
  const project = ([x, y, z]) => { let X = x * c + z * s, Z = z * c - x * s, Y = y + Z * .28; const w = 1 + Z / 900; X = X / w + Z * .35; if (up) [X, Y] = [-Y * 1.1, X * 1.1]; return [cx + X, cy + Y]; };
  const runs = p.lines.map((l) => l.map(project));
  return { all: runs.map((r) => poly(r)).join(""), fill: runs.filter((r, k) => r.length > 20 && k % 2 === 0 || p.solid.length && k < 2).map((r) => poly(r, true)).join("") };
}
function discard(i) { Object.assign(parts[i], { gone: true, vx: 0, vy: 0, held: false }); const n = parts.filter((m) => !m.gone).length; say(`Discarded: ${PARTS[i].name}. ${n} left.`); }
function throwPart(i) { if (parts[i].gone) return say("That part is already gone. R brings it back."); if (calm) discard(i); else Object.assign(parts[i], { vx: i % 2 ? 1300 : -1300, vy: -500 }); }
let drag = null;
function grab(e, i) {
  if (i < 0 && e.pointerType === "touch") return;      /* there a finger pans the picture */
  const [x, y] = spot(e); drag = { i, x, y, x0: x, y0: y, t: e.timeStamp || 0, vx: 0, vy: 0 }; swallow = false;
  if (i >= 0) { parts[i].held = true; Object.assign(parts[i], { vx: 0, vy: 0 }); S.piece = i; }
}
function dragTo(e) {
  const [x, y] = spot(e), t = e.timeStamp || 0, dt = Math.max(1, t - drag.t) / 1000;
  if (Math.hypot(x - drag.x0, y - drag.y0) > 6) swallow = true;
  if (drag.i >= 0) { const m = parts[drag.i]; m.x += x - drag.x; m.y += y - drag.y; drag.vx = (x - drag.x) / dt; drag.vy = (y - drag.y) / dt; } else S.yaw += (x - drag.x) / 220;
  Object.assign(drag, { x, y, t });
}
function drop() {
  if (drag.i >= 0) {
    const m = parts[drag.i], [x, y] = placeOf(drag.i); m.held = false;
    if (Math.hypot(drag.vx, drag.vy) > 1100) { if (calm) discard(drag.i); else { m.vx = drag.vx; m.vy = drag.vy; } }
    else if (x < 500 || x > 1800 || y < 60) discard(drag.i);
    else say(`Put down: ${PARTS[drag.i].name}.`);
  }
  drag = null; refresh();
}

/* ---- glass keys ---- */
/* Arcs share the centre (399, 477); radii and rows measured on HT 0:01.5.
   The film's left fan has file commands; here each one works on the table. */
const FAN = [399, 477];
const COMMANDS = { "TURN": () => { S.yaw += .6; }, "SPLIT": () => { S.wantApart = 1; }, "JOIN": () => { S.wantApart = 0; }, "THROW": () => { const i = parts.findIndex((m) => !m.gone); if (i >= 0) discard(i); }, "RESET": () => { parts.forEach((m) => Object.assign(m, { x: 0, y: 0, vx: 0, vy: 0, gone: false })); S.yaw = 0; S.wantApart = 1; } };
const quad = (a, m, b, u) => { const c = 2 * m - (a + b) / 2; return (1 - u) ** 2 * a + 2 * u * (1 - u) * c + u * u * b; };
/* rows of the right field: top and bottom edge at left, middle and right, key widths */
const ROWS = [
  { x: [889, 1773], in: 26, top: [223, 124, 105], low: [281, 183, 173], n: 11, letters: "1234567890-" },
  { x: [921, 1788], in: 15, top: [297, 196, 191], low: [351, 257, 262], n: 11, letters: "qwertyuiop[" },
  { x: [939, 1800], in: 8, top: [358, 265, 269], low: [415, 323, 333], w: [1.6, 1, 1, 1, 1, 1.15, 1.3, 1.45, 1.75], letters: "asdfghjkl" },
  { x: [949, 1814], in: 2, top: [424, 333, 339], low: [483, 388, 403], w: [2, 2, 2, 2.05, 1.7, 1.3], letters: "zxcvbn" },
];
const dots = (n) => line(Array.from({ length: n }, (_, i) => `M${(i - (n - 1) / 2) * 8 - .1} 0h.2`).join(""), 5, { "stroke-linecap": "round" });
const GLYPHS = [
  /* row 1: counting marks */ ...[1, 2, 3, 4].map((n) => () => dots(n)), () => line("M-14 0H14", 3), ...[1, 2, 3, 4].map((n) => () => [G({ transform: "translate(0 -9)" }, dots(n)), line("M-14 0H14", 3)]), () => line("M0 0q5 -5 7 1q0 8 -9 7q-11 -3 -7 -13q8 -11 19 -2", 3), () => line("M-13 -4Q0 14 13 -4M-7 -6a7 7 0 1 0 14 0a7 7 0 1 0 -14 0", 3),
  /* row 2 */ () => line("M-14 -4H14M-14 4H14", 3), ...[1, 2, 3, 4].map((n) => () => [G({ transform: "translate(0 -11)" }, dots(n)), line("M-14 -2H14M-14 6H14", 3)]), () => line("M-20 0H-2M-2 -10V10M4 -12V12M4 -8H14V-16M4 8H14V16", 3), () => line("M-20 0H-9M-9 -8V8M-3 -14V14M3 -8V8M9 -14V14M9 0H20", 3), () => line("M-20 0H-12L-9 -7L-4 7L1 -7L6 7L10 0H20", 3), () => line("M0 12V-10M-9 -4L0 -11L9 -4", 3), () => line("M-13 -8H0V10M0 -8H13V10", 3), () => line("M-16 10V-11H16V11H-9V-5H9V4H-2", 3),
  /* row 3 */ () => line("M-13 -8H13V8H-13ZM-20 0H-13M13 0H20", 3), () => line("M0 -14V14M-14 0H14M-4 -10L0 -14L4 -10M-4 10L0 14L4 10", 3), () => line("M-6 14V-12M-6 4L10 -12M3 -12H10V-5", 3), () => line("M-3 -12V12M3 -12V12M-16 0H-3M3 0H16", 3), () => line("M-18 0H-8M-8 -9V9L8 0ZM8 -9V9M8 0H18", 3), () => line("M-20 0H-12M-12 -10V10L12 -10V10ZM12 0H20", 3), () => line("M-20 0H-12M-12 -10V10L12 -10V10ZM12 0H20M0 0V-16H8", 3), () => [line("M-30 0H-12M12 0H30", 3), T(-6, 6, "K", 12, { bold: 0 })], () => [line("M-30 0H-12M12 0H30", 3), T(-6, 6, "G", 12, { bold: 0 })],
  /* row 4 */ () => line("M-18 -9H18M-18 0H-9M9 0H18M-18 9H18M-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0", 3), () => line("M-24 8L-8 -10L8 8L24 -10M-24 -8L-8 10L8 -8L24 10", 4), () => line("M-7 -14V4M7 -14V4M-8 8a8 8 0 1 0 16 0a8 8 0 1 0 -16 0", 3), () => line("M-16 -6Q0 -20 16 -6L9 2M-16 -6L-9 2M-8 4a8 8 0 1 0 16 0a8 8 0 1 0 -16 0", 3), () => line("M-22 -12H18L12 2H-12ZM-8 6L20 12", 3), () => line("M-14 12H14V-4L6 -12V0M-14 12V0L-6 -8V4M-14 4H4", 3),
];
SHOTS.keys = {
  focus: 560, hint: "lay the pointer on the glass and the keys light up · click a key, or type on your own keyboard · TURN, SPLIT, JOIN, THROW and RESET work on the hologram · T goes back to the table",
  draw() {
    R.keyMap = {};
    const [cx, cy] = FAN, sector = (r0, r1, a, b) => `${arc(cx, cy, r1, a, b)}L${polar(cx, cy, r0, b).map(f1).join(" ")}A${r0} ${r0} 0 0 0 ${polar(cx, cy, r0, a).map(f1).join(" ")}Z`;
    const cap = (d, x, y, inner, label, letter, fn) => {
      const g = press(G({ class: "key" }, N("path", { d, stroke: "currentColor", "stroke-width": 3 }), G({ transform: `translate(${f1(x)} ${f1(y)})` }, inner)), label, () => hit(g, label, fn));
      g.spot = [x, y]; if (letter) R.keyMap[letter] = g; return g;
    };
    const fan = [], names = Object.keys(COMMANDS), word = (r, a, s, h, w) => { const [x, y] = polar(cx, cy, r, a); return G({ transform: `rotate(${a + 90})` }, T(0, h / 2, s, h, { "text-anchor": "middle", bold: .02, w })); };
    const ring = (r0, r1, cuts, make) => cuts.slice(1).forEach((b, i) => { const a = cuts[i], mid = (a + b) / 2, [x, y] = polar(cx, cy, (r0 + r1) / 2, mid); fan.push(make(sector(r0, r1, a, b), x, y, mid, i)); });
    ring(307, 351, [-135, -58], (d, x, y, a) => cap(d, x, y, G({ transform: `translate(${[0, 1].map((k) => f1(polar(cx, cy, 329, -84)[k] - polar(cx, cy, 329, a)[k])).join(" ")})` }, word(0, -84, "ON THE TABLE", 12)), "On the table", "", () => go("table", "holo")));
    ring(307, 351, [-57, -40, -25, -11, 2, 14], (d, x, y, a, i) => cap(sector(307, 351, [-57, -40, -25, -11, 2][i], [-40, -25, -11, 2, 8][i]), ...polar(cx, cy, 329, [-48, -32, -18, -4, 3][i]), i < 4 ? word(0, [-48, -32, -18, -4][i], names[i], 11) : null, i < 4 ? names[i] : "RESET", "", COMMANDS[i < 4 ? names[i] : "RESET"]));
    ring(245, 282, [-135, -104, -88, -62, -44, -26, -8, 8], (d, x, y, a, i) => cap(d, x, y, i === 0 ? G({ transform: `translate(${[0, 1].map((k) => f1(polar(cx, cy, 263, -111)[k] - polar(cx, cy, 263, a)[k])).join(" ")})` }, word(0, -111, "RESET", 6)) : G({ transform: `rotate(${a + 90}) scale(.8)` }, [() => dots(1), () => line("M-6 -9Q4 0 -6 9", 3), () => line("M-7 9L2 -4M-6 -9Q0 -9 7 9", 3), () => line("M-8 -3H8M0 -10V5M-8 9H8", 3), () => line("M-8 -7H8L0 8Z", 3), () => dots(1), () => line("M-6 8L6 -8", 3)][i]()), i === 0 ? "RESET" : `Fan key ${i}`, "", i === 0 ? COMMANDS.RESET : null));
    ring(215, 245, [-140, -106, -88, -60, -30, -4, 8], (d, x, y, a, i) => cap(d, x, y, i ? word(0, a, ["", "NEXT", "", "", "", ""][i], 9) : null, ["Back", "Next", "Step", "Step", "Step", "Step"][i], ""));
    ring(354, 412, [-72, -49, -44, -29, -15, -2.5, 8], (d, x, y, a, i) => cap(d, x, y, G({ transform: `rotate(${a + 90})` }, [() => line("M-14 6H14M-9 6A9 9 0 0 1 9 6", 3), () => null, () => line("M-14 4Q-6 -10 0 0T14 -4", 3), () => line("M-10 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M0 -6a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M-4 10h12", 3), () => line("M-10 6Q-10 -8 0 0T10 -6", 3), () => null][i]()), `Outer key ${i + 1}`, ""));
    ring(475, 552, [-66, -40, -28, -14, -1, 8], (d, x, y, a, i) => cap(d, x, y, [() => line("M-24 12L22 -14M12 -16L24 -15L18 -4M-8 -8L4 12", 3), () => line("M-18 4Q-10 -10 0 0T18 -4M-4 -12L2 12M6 -12L10 10", 3), () => line("M-14 8Q0 -18 14 6M-19 10a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M10 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0", 3), () => line("M-12 9H12L0 -11ZM-16 3H14", 3), () => null][i](), `Edge key ${i + 1}`, ""));
    const rows = []; let g = 0;
    for (const row of ROWS) {
      const w = row.w || Array(row.n).fill(1), sum = w.reduce((a, b) => a + b); let u = 0;
      w.forEach((k, i) => {
        const a = u, b = u += k / sum, X = (t, low) => lerp(row.x[0] + (low ? row.in : 0), row.x[1] + (low ? 12 : 0), t), up = [], down = [];
        for (let s = 0; s <= 3; s++) { const t = lerp(a, b, s / 3); up.push([X(t), quad(...row.top, t)]); down.unshift([X(t, 1), quad(...row.low, t)]); }
        const m = (a + b) / 2, tilt = Math.atan2(quad(...row.top, b) - quad(...row.top, a), X(b) - X(a)) * 57.3;
        rows.push(cap(poly([...up, ...down], true), X(m) + 7, (quad(...row.top, m) + quad(...row.low, m)) / 2, G({ transform: `rotate(${f1(tilt)})` }, GLYPHS[g++]()), `Key ${row.letters[i].toUpperCase()}`, row.letters[i]));
      });
    }
    const tape = [435, 441, 447, 465].map((r) => arc(cx, cy, r, -48, -8)).join("") + spokes(cx, cy, 447, 465, 16, -48, -8) + spokes(cx, cy, 447, 456, 80, -48, -8);
    return [
      N("rect", { width: 1920, height: 800, fill: "#080b0b" }), N("rect", { width: 1920, height: 800, fill: "url(#cloth)" }), N("rect", { width: 1920, height: 800, fill: "url(#clothlight)" }),
      area("M0 0H215L225 85L150 60Z", { fill: "#1d0c0a" }),
      /* frame of the glass, then the glass, its bar and its lit edge */
      area("M252 124L306 117L262 350Q226 480 262 540Q310 580 420 560L800 512V540L440 624Q240 650 172 560Q150 520 200 300Z", { fill: "#1a2322" }), area("M306 120Q700 90 1755 58L1775 120L1832 330L1826 508H262L262 350Z", { fill: "#030606", opacity: .55 }), area("M1562 34L1755 25L1758 58L1562 66Z", { fill: "#24383a" }),
      area("M930 508Q1240 385 1560 388L1815 412V508Z", { fill: "url(#steel)" }), area("M930 510H1815V560H930Z", { fill: "#040606" }),
      line("M310 130Q420 104 700 96L1562 64", 5, { color: "#3f9cd0", class: "glow" }), line("M262 346l22 14", 8, { color: "#58d8f8", class: "glow" }), line("M1766 100Q1822 250 1830 408L1826 510", 5, { color: "#48b8d0", "stroke-dasharray": "16 9 5 7", class: "glow" }),
      R.field = G({ class: "glow", style: "--halo:#1c6aa8" }, G({ "clip-path": "url(#glass)" }, G({ color: "var(--key)" }, line(tape, 2.2)), fan), line("M244 499L270 345", 3, { color: "#2f7ca0" }), rows),
      N("clipPath", { id: "glass" }, N("path", { d: "M313 122Q420 104 560 104L1000 108V499H244L270 345Z" })),
      T(806, 511, "GREGAL", 8, { style: "color:#2f7ca0" }),
    ];
  },
  start() { S.keysAwake = calm || S.keysAwake || false; at(R.field, { class: S.keysAwake ? "glow" : "glow keys-dark" }); S.hands = S.hands || 0; },
  tick(dt) {
    /* the glass wakes under the hand, left fan first (A-, HT 0:00-0:01.5) */
    if (!S.keysAwake) {
      S.hands += dt * 900;
      for (const g of all(R.field)) if (g.spot && g.spot[0] < 200 + S.hands) g.classList.add("near");
      if (S.hands > 1700) { S.keysAwake = true; at(R.field, { class: "glow" }); }
    }
  },
  keys(k) {
    if (k === "t") { go("table", "holo"); return true; }
    const g = R.keyMap[k.toLowerCase()]; if (!g) return false;
    hit(g, `Key ${k.toUpperCase()}`); return true;
  },
  acts: () => [...Object.keys(COMMANDS).map((s) => [s[0] + s.slice(1).toLowerCase(), () => { COMMANDS[s](); say(`${s}: done on the table.`); }]), ["See the table (T)", () => go("table", "holo")]],
};
const all = (e) => { const out = []; (function walk(n) { for (const c of n.children) { out.push(c); walk(c); } })(e); return out; };
function hit(g, label, fn) {
  if (R.down) R.down.classList.remove("down");
  g.classList.add("down"); R.down = g; S.lit = label;
  if (fn) { fn(); if (S.shot === "keys") say(`${label}: done on the table.`); } else say(`${label}.`);
}

/* =====================================================================
   F4. Drawing board. Frame BM 6:08. The film draws a helmet; here it is a
   lift pod seen from the front, inside the same 552 x 800 px outline box.
   ===================================================================== */
const NODES = [
  ["FL0806", "TOP COVER", 552, 38], ["FL0731", "SHELL, LEFT", 655, 136], ["FL0412", "RIB 4", 712, 212], ["FL0118", "SIDE BEARING", 519, 423], ["FL0922", "GUIDE VANE", 646, 447], ["FL0640", "LEG, LEFT", 683, 656],
  ["FL0641", "LEG PIN", 748, 616], ["FL0305", "SHELL, RIGHT", 1249, 321], ["FL0306", "SIDE VENT", 1290, 368], ["FL0520", "FAN BLADE", 1166, 368], ["FL0099", "KEEL", 866, 790], ["FL0800", "HOIST EYE", 874, 16],
];
SHOTS.pod = {
  focus: 930, hint: "← → choose a point, or click one · ↑ ↓ turn the fan · drag the bar at the top, or O, to open the shell",
  draw() {
    const d = dice(9), half = (pts, w = 3) => [line(poly(pts), w), line(poly(pts.map(([x, y]) => [1862 - x, y])), w)];
    return [
      N("rect", { width: 1920, height: 800, fill: "#0a0f14" }), N("rect", { width: 90, height: 800, fill: "#0b0908" }), N("rect", { x: 88, width: 34, height: 800, fill: "#123244" }), line("M90 0V800M122 0V800", 2, { color: "#25546c" }),
      N("rect", { x: 1702, y: 364, width: 26, height: 436, fill: "#123c50" }), N("rect", { x: 1732, width: 188, height: 800, fill: "#120d0a" }), area("M1810 0H1850V800H1810Z", { fill: "#060505" }), [150, 285, 420, 575].map((y) => area(`M1815 ${y}L1905 ${y - 22}V${y + 60}L1815 ${y + 78}Z`, { fill: y > 500 ? "#2a1c12" : "#5a3414", opacity: .75 })),
      N("rect", { x: 357, width: 963, height: 800, fill: "#0a151c" }), N("rect", { x: 500, width: 780, height: 800, fill: "url(#well)" }), line("M357 60V800", 3, { color: "#8a9ca4" }), line("M372 430V800", 1.5, { color: "#5a6a72" }),
      /* list, lower left */
      G({ color: "#7a909a", opacity: .8 }, line("M126 480H318V800M126 480V800", 1.5), Array.from({ length: 33 }, (_, i) => { const w = 20 + d() * 40; return line(`M148 ${488 + i * 9.5}h8M170 ${488 + i * 9.5}h${f1(w)}M246 ${488 + i * 9.5}h20M276 ${488 + i * 9.5}h14M298 ${488 + i * 9.5}h12`, 3, { "stroke-dasharray": "5 1.5", opacity: .55 }); })),
      line([360, 385, 470, 510, 552, 590, 680, 712].map((y) => `M375 ${y}H${510 + y % 40}`).join(""), 1.2, { color: "#24404c" }), T(480, 595, "3/24", 9, { style: "color:#4a6470" }), T(480, 712, "4/21", 9, { style: "color:#4a6470" }),
      T(150, 22, "GREGAL", 9, { style: "color:#9ab0b8", bold: .02 }), N("rect", { x: 322, y: 48, width: 38, height: 70, fill: "#3a464c" }), N("rect", { x: 328, y: 54, width: 14, height: 26, fill: "#dfe6e8" }), line("M330 122v20M338 122v20M346 122v20", 4, { color: "#dfe6e8" }),
      /* slider */
      G({ color: "#3a90b4" }, N("rect", { x: 234, y: 2, width: 270, height: 26, fill: "#0c2230", stroke: "currentColor" }), line("M240 13H498", 9, { opacity: .5 }), R.knob = G({ color: "#e4f4f8" }, circle(0, 13, 6, 3))),
      R.slide = N("rect", { x: 230, y: 0, width: 280, height: 40, fill: "transparent", style: "cursor:ew-resize;touch-action:none" }),
      /* ruler */
      line("M1319 0V800", 7, { color: "#aebcc2" }), line(Array.from({ length: 41 }, (_, i) => `M1316 ${i * 19.6 + 18}h${i % 6 ? -8 : -18}`).join(""), 2, { color: "#8a9ca4" }), Array.from({ length: 7 }, (_, i) => T(1268, 102 + i * 117.5, String(215 + (i % 3) * 60), 8, { style: "color:#5a7078", bold: 0 })), [[1330, 8, "#e8ecec"], [1330, 35, "#7a8488"], [1330, 62, "#5a6468"]].map(([x, y, c]) => N("rect", { x, y, width: 16, height: 16, fill: c })), line("M1360 48V98M1360 246V308", 9, { color: "#dfe6e8" }), line("M1360 98V246", 2, { color: "#7a8488" }),
      /* panel with the side view and the ring */
      N("rect", { x: 1366, width: 344, height: 356, fill: "#080c10", stroke: "#1a2a34" }), N("rect", { x: 1368, y: 205, width: 340, height: 132, fill: "#1b5672" }), line("M1482 362V800", 3, { color: "#a8b8be" }), line("M1702 60V170", 2, { color: "#5a7078" }), circle(1676, 41, 7, 4, { color: "#fff" }), line("M1390 45h60M1396 58h40", 2, { color: "#5a7078", "stroke-dasharray": "9 4" }),
      R.halo = line(arc(1588, 180, 66, 0, 359.9), 50, { color: "#58b4b0", opacity: .62 }), R.slice = line("", 50, { color: "#a8e4dc", opacity: .5 }), circle(1588, 180, 40, 2, { color: "#7fd0cc" }),
      G({ color: "#4fc0cc" }, line("M1462 130H1530L1560 84H1650L1682 130V214L1650 250H1560L1530 214H1462ZM1530 130V214M1560 84V250M1650 84V250M1575 250L1540 306H1520M1636 250L1670 306H1690", 2), circle(1606, 66, 12, 2), line("M1462 120V224", 5)), T(1482, 58, "SIDE", 7, { style: "color:#6f8890", bold: 0 }), N("rect", { x: 1648, y: 322, width: 58, height: 12, fill: "#0a141a" }),
      R.figures = G({ color: "#8fa4ac" }, Array.from({ length: 11 }, (_, i) => T(1526 + (i % 4) * 42, 681 + Math.floor(i / 4) * 27, "", 8, { bold: 0 }))), T(1526, 786, "LIFT 4", 8, { style: "color:#8fa4ac", bold: 0 }),
      /* the pod: shell, inner shell, fan, feet */
      G({ class: "glow", style: "color:var(--cad);--halo:#0c4a58" },
        R.shell = G({}, half([[931, 96], [860, 96], [770, 112], [706, 160], [672, 240], [655, 330], [655, 520], [676, 600], [716, 660], [770, 690], [931, 690]]), half([[868, 112], [780, 126], [722, 172], [690, 246], [672, 336], [672, 512], [692, 592]]), half([[655, 340], [640, 352], [640, 496], [655, 508]])),
        R.vents = G({}, Array.from({ length: 7 }, (_, i) => line(`M${826 + i * 35} 612V676`, 9, { opacity: .55 })), half([[812, 600], [812, 690]], 2)),
        G({}, circle(931, 366, 214, 3), circle(931, 366, 202, 2.4), circle(931, 366, 62, 3), circle(931, 366, 48, 2)), R.fan = G({}),
        G({}, circle(931, 44, 34, 3), circle(931, 44, 20, 3), line("M905 68L892 96M957 68L970 96", 3)),
        R.feet = G({}, half([[770, 690], [700, 786], [640, 786], [640, 798], [730, 798], [800, 690]]), half([[700, 646], [660, 786]], 2), line("M724 760H1138", 3))),
      N("circle", { cx: 1278, cy: 397, r: 19, fill: "#5a6468", opacity: .5 }),
      R.nodes = NODES.map(([id, name, x, y], i) => press(G({}, N("circle", { cx: x, cy: y, r: 22, class: "focus" }), N("circle", { cx: x, cy: y, r: i % 2 ? 6 : 7.5, fill: "#f0f4f4" })), `${id}, ${name.toLowerCase()}`, () => pick(i))),
      R.ring = circle(0, 0, 14, 2.5, { color: "#fff" }), R.tags = G({ color: "#c4d0d4" }), N("rect", { width: 1920, height: 800, fill: "url(#edge)", opacity: .5 }),
    ];
  },
  start() {
    const blade = "M58 -14Q120 -52 196 -34Q206 0 196 16Q120 -8 60 16Z";
    for (let i = 0; i < 9; i++) R.fan.appendChild(line(blade, 2.6, { transform: `rotate(${i * 40})` }));
    R.slide.addEventListener("pointerdown", (e) => { S.sliding = true; slideTo(spot(e)[0]); });
    pick(S.node, true);
  },
  tick(dt) {
    if (!calm) S.fan += dt * 5;
    at(R.fan, { transform: `translate(931 366) rotate(${f1(S.fan)})` });
    at(R.knob, { transform: `translate(${f1(252 + S.open * 234)} 0)` });
    /* the shell opens: outer parts grow around the fan, the feet go down */
    at(R.shell, { transform: `translate(931 366) scale(${(1 + S.open * .3).toFixed(3)} 1) translate(-931 -366)` }); at(R.vents, { transform: `translate(931 366) scale(${(1 + S.open * .16).toFixed(3)} 1) translate(-931 -366)` }); at(R.feet, { transform: `translate(0 ${f1(S.open * 34)})` });
    const a = S.node * 30 - 90 + (calm ? 0 : S.clock * 12); at(R.slice, { d: arc(1588, 180, 66, a, a + 70) });
  },
  move(x) { if (S.sliding) slideTo(x); },
  keys(k) {
    if (k === "ArrowRight") pick(S.node + 1); else if (k === "ArrowLeft") pick(S.node - 1);
    else if (k === "ArrowUp" || k === "ArrowDown") { S.fan += k === "ArrowUp" ? 10 : -10; say(`Fan at ${Math.round(((S.fan % 360) + 360) % 360)}°.`); }
    else if (k === "o") { slideTo(S.open > .5 ? 252 : 486); } else return false;
    return true;
  },
  acts: () => [["Previous point", () => pick(S.node - 1)], ["Next point", () => pick(S.node + 1)], ["Open shell (O)", () => key("o"), S.open > .5], ["Turn fan", () => key("ArrowUp")]],
};
function slideTo(x) { S.open = clamp((x - 252) / 234, 0, 1); say(`Shell ${Math.round(S.open * 100)} % open.`); refresh(); }
function pick(i, still) {
  S.node = (i + NODES.length) % NODES.length;
  const [id, name, x, y] = NODES[S.node];
  at(R.ring, { transform: `translate(${x} ${y})` });
  R.tags.replaceChildren();
  new Set([0, 3, 5, S.node]).forEach((k) => { const [a, b, u, v] = NODES[k], on = k === S.node; R.tags.appendChild(G({ opacity: on ? 1 : .75 }, T(u + 14, v - 2, a, 8, { bold: on ? .06 : 0 }), T(u + 14, v + 12, b, 8, { bold: on ? .06 : 0 }))); });
  const d = dice(101 + S.node * 37); Array.from(R.figures.children).forEach((e) => put(e, String(Math.floor(d() * 700))));
  if (!still) look(x);
  say(`${id}: ${name.toLowerCase()}.`);
}

/* =====================================================================
   Page: definitions, navigation, pointer, keys, clock
   ===================================================================== */
function defs() {
  const stop = (o, c, a) => N("stop", { offset: o, "stop-color": c, "stop-opacity": a });
  const lin = (id, x2, y2, ...s) => N("linearGradient", { id, x1: 0, y1: 0, x2, y2 }, s.map((v) => stop(...v)));
  const round = (id, a, ...s) => N("radialGradient", { id, ...a }, s.map((v) => stop(...v)));
  return N("defs", {},
    lin("dusk", 0, 1, [0, "#090b16", 1], [1, "#0a0d17", 0]), lin("shade", 1, 0, [0, "#000", .75], [1, "#000", 0]), lin("haze", 0, 1, [0, "#1f5a86", .62], [.16, "#4c6c84", .3], [.4, "#a8a098", .12], [1, "#6a5438", .22]), lin("top", 1, .25, [0, "#c4ccc4", 1], [.45, "#b4cac4", 1], [1, "#8cc4ba", 1]), lin("steel", 1, 0, [0, "#0e1818", 1], [.7, "#2a4448", 1], [1, "#6f979c", 1]),
    round("hall", { cx: .52, cy: 0, r: .55 }, [0, "#6a6660", .75], [.35, "#3a3632", .5], [1, "#141312", .6]), round("moonlight", {}, [0, "#6a6050", .4], [1, "#6a6050", 0]), round("shine", {}, [0, "#fff", .5], [1, "#fff", 0]), round("sea", {}, [0, "#2a58c8", .9], [.6, "#1f7cc4", .85], [1, "#5fd8f0", .85]), round("edge", { cx: .5, cy: .45, r: .72 }, [.55, "#020608", 0], [1, "#020608", .75]), round("well", {}, [0, "#0f2632", 1], [1, "#0a151c", 0]), round("clothlight", { cx: 1, cy: .6, r: .9 }, [0, "#2f5a58", .35], [.6, "#000", .2], [1, "#000", .6]),
    N("filter", { id: "soft", x: "-30%", width: "160%" }, N("feGaussianBlur", { stdDeviation: 7 })),
    N("pattern", { id: "lines", width: 4, height: 4, patternUnits: "userSpaceOnUse" }, N("rect", { width: 4, height: 1.5, fill: "#5fd0e8", opacity: .35 })), N("pattern", { id: "lines2", width: 3, height: 4, patternUnits: "userSpaceOnUse" }, N("rect", { width: 3, height: 1.4, fill: "#fff", opacity: .35 })),
    N("pattern", { id: "cloth", width: 14, height: 13, patternUnits: "userSpaceOnUse", patternTransform: "rotate(-3)" }, N("rect", { x: 1, y: 1, width: 7, height: 4, rx: 1, fill: "#2a4845" }), N("rect", { x: 8, y: 7.5, width: 6, height: 4, rx: 1, fill: "#1c3331" })));
}
function go(view, shot) {
  S.view = view; S.shot = shot || VIEWS[view][0][0]; S.shotTime = 5; drag = null; S.sliding = false;
  if (S.shot !== "map" && S.shot !== "climb") S.heading = 0;
  R = {};
  stage.replaceChildren();
  stage.appendChild(defs());
  stage.appendChild(R.scene = G({ class: view }, SHOTS[S.shot].draw()));
  if (view === "flight") stage.appendChild(bootLayer());
  say("");
  SHOTS[S.shot].start?.();
  for (const t of TABS) at($("tab-" + t), { "aria-selected": String(t === view) });
  at(pov, { "aria-labelledby": "tab-" + view });
  at(stage, { "aria-label": `${view}, ${VIEWS[view].find((v) => v[0] === S.shot)[1].toLowerCase()}` });
  put($("hint"), SHOTS[S.shot].hint);
  look(SHOTS[S.shot].focus, true);
  refresh(); step(0);
}
/* on narrow screens the picture is wider than the window: turn to x */
function look(x, now) {
  const wide = stage.getBoundingClientRect().width, room = pov.clientWidth;
  if (wide > room + 2) pov.scrollTo({ left: x / 1920 * wide - room / 2, behavior: now || calm ? "auto" : "smooth" });
}
function refresh() {
  const fill = (host, list) => {
    const old = Array.from(host.children);
    list.forEach(([label, fn, on], i) => {
      const b = old[i] || host.appendChild(document.createElement("button"));
      if (!old[i]) { b.type = "button"; b.addEventListener("click", () => b.act()); }
      b.act = fn; put(b, label);
      if (on === undefined) b.removeAttribute("aria-pressed"); else b.setAttribute("aria-pressed", String(!!on));
    });
    old.slice(list.length).forEach((b) => b.remove());
  };
  const shots = VIEWS[S.view];
  fill($("shots"), shots.length > 1 ? shots.map(([id, name], i) => [`${i + 1} ${name}`, () => go(S.view, id), id === S.shot]) : []);
  fill($("deck"), SHOTS[S.shot].acts());
}
function step(dt) {
  S.clock += dt;
  SHOTS[S.shot].tick(dt);
  if (S.view === "flight") { turnGauges(); bootTick(dt); }
}
function key(k) { const done = SHOTS[S.shot].keys(k); if (done) step(0); return done; }
function freeze() { S.frozen = !S.frozen; at($("freeze"), { "aria-pressed": String(S.frozen) }); say(S.frozen ? "Frozen." : "Moving."); }
const spot = (e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1920, (e.clientY - r.top) / r.height * 800]; };

TABS.forEach((t) => $("tab-" + t).addEventListener("click", () => go(t)));
$("freeze").addEventListener("click", freeze);
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const own = e.target?.closest?.("button, a");
  if (own && (e.key === "Enter" || e.key === " ")) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, n = "123456789".indexOf(k);
  const f = ["F1", "F2", "F3", "F4"].indexOf(k);
  if (f >= 0) go(TABS[f]);
  else if (S.shot === "keys" && key(k)) { /* the glass takes every letter and digit */ }
  else if (n >= 0 && VIEWS[S.view][n]) go(S.view, VIEWS[S.view][n][0]);
  else if (k === "p") freeze();
  else if (!key(k)) return;
  e.preventDefault();
});
stage.addEventListener("pointerdown", () => { swallow = false; }, true);
stage.addEventListener("pointermove", (e) => {
  if (drag) dragTo(e);
  else if (e.pointerType !== "touch" || S.sliding) SHOTS[S.shot].move?.(...spot(e));
  if (S.frozen || calm) step(0);
});
stage.addEventListener("click", (e) => {
  if (e.target?.closest?.("[tabindex]")) return;
  const [x, y] = spot(e), shot = SHOTS[S.shot];
  if (e.pointerType === "touch" || calm) shot.move?.(x, y);
  shot.click?.(x, y); step(0);
});
for (const t of ["pointerup", "pointercancel"]) window.addEventListener(t, () => { if (drag) drop(); S.sliding = false; });
stage.addEventListener("wheel", (e) => { if (S.shot === "valley" && !e.ctrlKey) { e.preventDefault(); key(e.deltaY < 0 ? "+" : "-"); } }, { passive: false });

let last = 0;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (!S.frozen && !calm) step(dt);
  requestAnimationFrame(frame);
}
go("flight");
if (!calm) S.boot = 0;
step(0);
requestAnimationFrame(frame);

/* for the test and the captures, not film interface */
window.GREGAL = { S, go, key, step, spot, OBJECTS, FLIGHTS, TOWER, BOARDS, FINDS, PARTS, NODES, onTable, placeOf, get R() { return R; } };
})();
