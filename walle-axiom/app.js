"use strict";
/* BALANDRA — tribute to the screens aboard the ship of WALL·E (2008).
   Eight screens drawn in SVG. Every viewBox uses the pixels of its reference
   frame, or of that frame once its perspective is corrected, so that the
   numbers below can be checked against refs/walle-axiom/.
   Labels as in the dossier: A- seen in a frame, C third parties, I inference. */

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---- drawing helpers ---- */
function set(node, attrs) {
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}
function add(parent, tag, attrs = {}) {
  const node = set(document.createElementNS(NS, tag), attrs);
  parent.appendChild(node);
  return node;
}
const poly = (parent, points, fill, more) => add(parent, "polygon", { points, fill, ...more });
const path = (parent, d, more) => add(parent, "path", { d, fill: "none", ...more });
const rect = (parent, x, y, width, height, more) => add(parent, "rect", { x, y, width, height, ...more });
const disc = (parent, cx, cy, r, more) => add(parent, "circle", { cx, cy, r, ...more });

/* One line of own lettering; `at` is start, middle or end. */
function write(parent, text, x, y, h, { at = "start", fill = "#fff", weight = 0.16, slant = 0, ...font } = {}) {
  const node = add(parent, "path", { fill: "none", "stroke-linecap": font.round === 0 ? "square" : "butt", "stroke-linejoin": font.round === 0 ? "miter" : "round" });
  node.put = (line, colour = fill) => {
    const { d, width } = lettering(line, h, font);
    const left = at === "middle" ? x - width / 2 : at === "end" ? x - width : x;
    return set(node, { d, stroke: colour, "stroke-width": h * weight, transform: `translate(${left.toFixed(1)} ${y})` + (slant ? ` skewX(${slant})` : "") });
  };
  return node.put(text);
}
function stage(id, box, label) {
  const svg = add($(id), "svg", { viewBox: box, role: "group", "aria-label": label });
  return svg;
}
function gradient(svg, id, stops, attrs = { x1: 0, y1: 0, x2: 0, y2: 1 }, tag = "linearGradient") {
  const g = add(svg, tag, { id, ...attrs });
  stops.forEach(([offset, colour, opacity = 1]) => add(g, "stop", { offset, "stop-color": colour, "stop-opacity": opacity }));
  return `url(#${id})`;
}
/* A part of the drawing that works as a button. */
function button(node, label, act) {
  set(node, { role: "button", tabindex: 0, "aria-label": label });
  node.setAttribute("class", ((node.getAttribute("class") || "") + " press").trim());
  node.addEventListener("click", act);
  node.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e); }
  });
  return node;
}
const polar = (cx, cy, r, deg) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
function arc(cx, cy, r, from, to) {
  const [x0, y0] = polar(cx, cy, r, from);
  const [x1, y1] = polar(cx, cy, r, to);
  return `M${x0.toFixed(1)},${y0.toFixed(1)}A${r},${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`;
}
/* Fixed pseudo-random numbers: the same stars and specks every time. */
function dice(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ramp = (t, from, to) => clamp((t - from) / (to - from), 0, 1);
const ease = (k) => k * k * (3 - 2 * k);

/* The mark of the line: a sail over two waves, on a disc. */
function sail(parent, cx, cy, r, disc1 = "#f08c2e", ink = "#fff8e8") {
  const g = add(parent, "g", { transform: `translate(${cx} ${cy}) scale(${r / 50})` });
  disc(g, 0, 0, 50, { fill: disc1 });
  path(g, "M4,-36 C22,-18 27,0 26,12 L4,12Z M-4,-24 C-15,-10 -22,2 -24,12 L-4,12Z", { fill: ink });
  path(g, "M-32,22 q8,-8 16,0 t16,0 t16,0 t16,0", { stroke: ink, "stroke-width": 6 });
  return g;
}
/* A seedling, own drawing: two seed leaves and a bud, on a bent stem. */
function sprig(parent, x, y, k, leaf, vein) {
  const g = add(parent, "g", { transform: `translate(${x} ${y}) scale(${k})` });
  path(g, "M0,50 C4,28 -5,12 1,-8", { stroke: leaf, "stroke-width": 7, "stroke-linecap": "round" });
  path(g, "M1,2 C-16,-30 -48,-26 -52,-22 C-44,2 -18,12 1,2Z M0,-6 C10,-42 42,-44 50,-40 C46,-12 22,2 0,-6Z M1,-8 C-14,-26 -8,-48 -2,-56 C10,-44 12,-24 1,-8Z", { fill: leaf });
  path(g, "M-4,0 L-36,-14 M5,-9 L36,-30", { stroke: vein, "stroke-width": 3 });
  return g;
}

/* ---- sound: own, synthesised, off until the visitor asks ---- */
const sound = { on: false, ctx: null };
function tone(freq, { at = 0, length = 0.09, level = 0.05, type = "triangle", rise = 0.005 } = {}) {
  if (!sound.on) return;
  const c = sound.ctx;
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const vol = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  vol.gain.setValueAtTime(0.0001, t);
  vol.gain.exponentialRampToValueAtTime(level, t + rise);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(vol);
  vol.connect(c.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}
/* Low stacked fourths that swell in: nothing to do with any computer maker. */
const fullChord = () => [73.4, 98, 130.8, 174.6].forEach((f, i) => tone(f, { at: i * 0.14, length: 3.2, level: 0.06, rise: 0.7, type: "sine" }));

/* ---- F1 · Bridge: status screens (bluscreens_33, two panels squared) ---- */
const SYSTEMS = [
  ["warm towel supply", ["towel", "drop", "coil"], "NO CHANGE"],
  ["deep pool level", ["drop", "wave", "coil"], "NO CHANGE"],
  ["promenade lamps", ["bulb", "coil", "star"], "NO CHANGE"],
  ["orchard deck air", ["wave", "leaf", "star"], "NO CHANGE"],
  ["course and speed", ["star", "bulb", "wave"], "NO CHANGE"],
];
const bridge = { system: 0, checking: 0, probes: 1, seen: 1 };
function icon(parent, kind, x, y, r) {
  const g = add(parent, "g", { transform: `translate(${x} ${y}) scale(${r / 30})`, stroke: "#0b2f7a", "stroke-width": 5, fill: "none", "stroke-linecap": "round" });
  const shape = {
    towel: "M-14,-12 H14 M-14,-12 V14 H4 V-12 M4,4 H14 V-12",
    drop: "M0,-17 C10,-3 13,3 13,8 A13,11 0 0 1 -13,8 C-13,3 -10,-3 0,-17Z",
    coil: "M-14,-9 H8 A5,5 0 0 1 8,1 H-8 A5,5 0 0 0 -8,11 H14",
    wave: "M-16,-6 q8,-9 16,0 t16,0 M-16,8 q8,-9 16,0 t16,0",
    bulb: "M-6,8 C-18,-4 -8,-17 0,-17 C8,-17 18,-4 6,8Z M-5,15 H5",
    star: "M0,-16 V16 M-16,0 H16 M-9,-9 L9,9 M9,-9 L-9,9",
    leaf: "M-12,13 C-14,-8 0,-15 14,-14 C14,2 4,14 -12,13Z M-12,13 L4,-4",
  }[kind];
  path(g, shape);
  return g;
}
function drawBridge() {
  const a = stage("bridgeStatus", "60 60 1000 589", "Status screen");
  const back = gradient(a, "scr", [[0, "#2f6cc8"], [0.45, "#2f7de0"], [1, "#48c2ff"]]);
  rect(a, 60, 60, 1000, 589, { fill: back });
  rect(a, 437, 118, 288, 512, { fill: "#2036c4", opacity: 0.85 });
  [[60, 118, 1000], [60, 640, 1000]].forEach(([x, y, w]) => rect(a, x, y, w, 9, { fill: "#5fd0ff", opacity: 0.45 }));
  [425, 728, 90, 1022].forEach((x) => rect(a, x, 118, 11, 512, { fill: "#5fc0ff", opacity: 0.4 }));
  bridge.title = write(a, "", 592, 92, 17, { at: "middle", fill: "#e8f6ff", squeeze: 1.06, weight: 0.2 });

  const link = (d, w = 10, c = "#f3a63c") => path(a, d, { stroke: c, "stroke-width": w, "stroke-linejoin": "round" });
  link("M315,185 H350 Q365,185 365,200 V270");
  link("M198,296 H296", 5, "#f7cfa0");
  link("M615,243 H795 Q808,243 808,230 V208");
  link("M372,398 V384 Q372,371 386,371 H552 M372,398 V458 Q372,470 386,470 H452");
  link("M334,399 H372", 7);
  link("M665,345 V370 Q665,383 678,383 H802");
  link("M930,440 H944 Q957,440 957,453 V536 Q957,548 944,548 H806", 10, "#f2b48c");
  link("M500,524 V547 Q500,558 512,558 H695", 10, "#f5b978");
  bridge.flow = path(a, "M315,185 H350 Q365,185 365,200 V262 M452,470 H386 Q372,470 372,458 V384 Q372,371 386,371 H552 M695,558 H512 Q500,558 500,547 V524", { stroke: "#fff6d0", "stroke-width": 5, "stroke-dasharray": "10 26", opacity: 0 });

  const node = (x, y, r, ring, fill) => {
    disc(a, x, y, r, { fill: ring });
    disc(a, x, y, r * 0.8, { fill });
    disc(a, x, y, r * 0.66, { fill: "none", stroke: "#e2f4ff", "stroke-width": r * 0.06, "stroke-dasharray": `${r * 0.5} ${r * 0.13}` });
    return [x, y, r];
  };
  disc(a, 572, 368, 25, { fill: "#fbe0b0" });
  const n6 = node(572, 243, 45, "#f0803a", "#fdb060");
  rect(a, 693, 145, 274, 63, { rx: 7, fill: "none", stroke: "#8fc4ff", "stroke-width": 5 });
  rect(a, 295, 267, 524, 80, { rx: 13, fill: "#191a26", stroke: "#f08a3c", "stroke-width": 7 });
  const spots = [node(262, 185, 58, "#e9eefc", "#57aef5"), node(150, 296, 51, "#f0884c", "#f8a878"), node(280, 407, 57, "#f4e6c4", "#f6bc4c"),
    node(497, 477, 48, "#f0803a", "#3fa8ee"), node(867, 407, 69, "#f2f4ff", "#3fa4ec")];
  spots.push(n6);
  bridge.spots = spots;
  rect(a, 693, 522, 114, 61, { rx: 30, fill: "#3a7be6", stroke: "#e8f2ff", "stroke-width": 6 });
  path(a, "M750,522 H724 A30,30 0 0 0 724,583 H750Z", { fill: "#fbb12e" });
  rect(a, 98, 510, 323, 131, { rx: 9, fill: "#58c4ff", "fill-opacity": 0.35, stroke: "#a8e0ff", "stroke-width": 6 });
  bridge.note = [0, 1, 2].map((i) => rect(a, 124, 528 + i * 13, 90 - i * 12, 7, { fill: "#e4f6ff" }));
  bridge.icons = add(a, "g");
  bridge.plate = write(a, "", 557, 325, 33, { at: "middle", fill: "#ffffff", squeeze: 1.02, weight: 0.17 });
  const hit = rect(a, 295, 267, 524, 80, { fill: "#fff", "fill-opacity": 0 });
  button(hit, "Ask for the next system", nextSystem);
  scanlines(a, 60, 60, 1000, 589, "linesA");

  const b = stage("bridgeProbes", "60 60 1000 572", "Probe screen");
  rect(b, 60, 60, 1000, 572, { fill: gradient(b, "scr2", [[0, "#2e72d2"], [0.5, "#2f86e6"], [1, "#48bcff"]]) });
  write(b, "HERON PROBE RETURN SHEET", 555, 92, 17, { at: "middle", fill: "#e8f6ff", squeeze: 1.12, weight: 0.2 });
  bridge.cells = [156, 352, 548, 746, 944].map((x, i) => {
    const g = add(b, "g", { transform: `translate(${x} 285)` });
    /* own probe: a harbour lamp, in the measured box of 148 x 250 */
    const body = path(g, "M-34,-125 H34 L70,-84 V-6 L30,96 V122 H-30 V96 L-70,-6 V-84Z", { "stroke-width": 8, "stroke-linejoin": "round" });
    const glass = path(g, "M-44,-78 H44 V-34 H-44Z M0,-78 V-34", { "stroke-width": 6, "stroke-linejoin": "round" });
    const foot = path(g, "M-46,62 H46", { "stroke-width": 6 });
    const badge = add(b, "g", { transform: `translate(${x} 502)` });
    disc(badge, 0, 0, 72, { fill: "#1d2430" });
    if (i === 0) sprig(badge, 0, 4, 0.95, "#26e01c", "#0f8a10");
    else path(badge, "M-26,-26 L26,26 M26,-26 L-26,26", { stroke: "#7f93ad", "stroke-width": 11 });
    const area = rect(g, -90, -140, 180, 280, { fill: "#fff", "fill-opacity": 0 });
    button(area, `Probe ${i + 1}`, () => callProbe(i));
    return { body, glass, foot, badge };
  });
  scanlines(b, 60, 60, 1000, 572, "linesB");
  paintBridge();
}
function scanlines(svg, x, y, w, h, id, colour = "#0a2a80", opacity = 0.28, pitch = 11.5) {
  const p = add(svg, "pattern", { id, width: 8, height: pitch, patternUnits: "userSpaceOnUse" });
  rect(p, 0, 0, 8, pitch * 0.42, { fill: colour, opacity });
  return rect(svg, x, y, w, h, { fill: `url(#${id})`, "pointer-events": "none" });
}
const back = new Set([0]);
function paintBridge() {
  const [name, icons, state] = SYSTEMS[bridge.system];
  bridge.title.put(name.toUpperCase());
  bridge.plate.put(bridge.checking > 0 ? "CHECKING" : state, bridge.checking > 0 ? "#ffd58a" : "#ffffff");
  bridge.flow.setAttribute("opacity", bridge.checking > 0 ? 0.9 : 0);
  bridge.icons.textContent = "";
  bridge.spots.forEach(([x, y, r], i) => i === 5 ? icon(bridge.icons, icons[1], x, y - 14, r * 0.55) : icon(bridge.icons, icons[(i + bridge.system) % 3], x, y, r * 0.62));
  bridge.cells.forEach((c, i) => {
    const home = back.has(i);
    set(c.body, { fill: home ? "#eef0f4" : "none", stroke: home ? "#eef0f4" : "#1cb4ec" });
    set(c.glass, { fill: home ? "#23262f" : "none", stroke: home ? "#23262f" : "#2fb8f2" });
    set(c.foot, { stroke: home ? "#c4c9d4" : "#1cb4ec" });
    c.badge.setAttribute("display", home ? "inline" : "none");
  });
  const Name = name[0].toUpperCase() + name.slice(1);
  $("bridgeSay").textContent = bridge.checking > 0 ? `Checking: ${name}…`
    : bridge.seen >= SYSTEMS.length ? `${Name}: no change. The whole round is done, and nothing has changed for a very long time.`
      : `${Name}: no change. (${bridge.system + 1} of ${SYSTEMS.length})`;
}
function goSystem(delta) {
  bridge.system = (bridge.system + delta + SYSTEMS.length) % SYSTEMS.length;
  bridge.seen = Math.max(bridge.seen, bridge.system + 1);
  bridge.checking = motion.matches ? 0 : 900;
  tone(520);
  paintBridge();
  wake();
}
function nextSystem() { goSystem(1); }
function callProbe(i) {
  back.add(i);
  paintBridge();
  tone(i ? 260 : 780, { length: 0.25 });
  $("bridgeSay").textContent = i === 0 ? "Probe 1 is home, and it carries something green." : `Probe ${i + 1} is home. It found nothing.`;
}
function stepBridge(dt) {
  if (bridge.checking <= 0) return false;
  bridge.checking -= dt;
  bridge.flow.setAttribute("stroke-dashoffset", (bridge.checking / 12).toFixed(1));
  if (bridge.checking <= 0) { tone(660); paintBridge(); }
  return bridge.checking > 0;
}
function resetBridge() {
  Object.assign(bridge, { system: 0, seen: 1, checking: 0 });
  back.clear();
  back.add(0);
  paintBridge();
}
function callNextProbe() {
  const i = [0, 1, 2, 3, 4].find((n) => !back.has(n));
  if (i === undefined) $("bridgeSay").textContent = "All five probes are home.";
  else callProbe(i);
}

/* ---- F2 · Helm: the manual switch (walle-otto03 squared, walle-otto04) ---- */
const helm = { mode: "auto" };
/* The three upper keys go dark in manual (A-, otto04). Outlines read on the squared frame. */
const KEYS = [
  ["Signal lamp", "M122,80 H343 Q356,80 356,93 V168 A150,150 0 0 0 189,298 H107 V95 Q107,80 122,80Z", [205, 146], "M-32,30 V-32 H32 M-8,30 V-8 H32", true],
  ["Anchor", "M386,74 H560 Q577,74 566,85 L446,196 Q438,204 428,199 L383,180 Q374,176 374,166 V86 Q374,74 386,74Z", [441, 116], "M-26,24 V-22 H34 M-6,18 L22,-6", true],
  ["Sounder", "M606,74 H631 Q642,74 642,86 L646,296 Q646,308 634,308 H505 Q493,308 489,299 L456,222 Q452,212 460,204 L592,81 Q598,74 606,74Z", [582, 205], "M-30,-34 H2 V34 H-38 M24,-46 V50 M44,-34 V34", true],
  ["Bilge", "M121,307 H168 Q179,307 182,317 L199,374 Q202,384 194,392 L117,468 Q107,476 107,462 V320 Q107,307 121,307Z", [148, 362], "M-14,34 V-32 H18", false],
  ["Vents", "M507,317 H546 Q558,317 558,329 V409 Q558,420 546,420 H466 Q450,420 457,408 L492,327 Q497,317 507,317Z", [528, 366], "M-12,-20 V20 M4,-20 L16,0 L4,20", false],
  ["Ballast", "M578,317 H634 Q646,317 646,329 V408 Q646,420 634,420 H578 Q566,420 566,408 V329 Q566,317 578,317Z", [606, 366], "M-24,-18 V18 M24,-18 V18 M-10,0 H10 M0,-12 V12", false],
  ["Galley", "M222,405 Q288,452 345,453 Q360,453 360,467 V650 Q360,664 346,664 H124 Q110,664 110,650 V508 Q110,500 116,495 L205,407 Q213,399 222,405Z", [240, 545], "M-46,52 V-34 H56 M-16,52 V-4 H56 V52Z", false],
  ["Lights", "M412,434 Q421,430 432,430 H634 Q647,430 647,443 L651,650 Q651,664 637,664 H394 Q380,664 380,650 V470 Q380,456 392,449Z", [530, 545], "M-66,0 A20,36 0 1 0 -26,0 A20,36 0 1 0 -66,0 M-6,-34 L16,34 M24,-34 L46,34 M54,-34 L76,34", false],
];
function drawHelm() {
  const s = stage("helmScreen", "0 0 1120 760", "Switch panel of the helm");
  const shell = gradient(s, "shell", [[0, "#7d86ae"], [0.12, "#565b7a"], [0.86, "#4b4f6b"], [1, "#6d7293"]]);
  rect(s, 0, 0, 1120, 760, { fill: shell });
  path(s, "M0,70 Q0,0 90,0 H1020 Q1110,0 1120,70 M0,752 Q260,690 560,690 T1120,730", { stroke: "#2b2d42", "stroke-width": 5 });
  path(s, "M4,62 Q30,18 110,18 H1010 Q1080,20 1096,62 L1108,694 H20Z", { fill: gradient(s, "slot", [[0, "#5d90b8"], [0.2, "#3f5575"], [1, "#6a6d94"]]) });
  rect(s, 57, 57, 1000, 636, { rx: 8, fill: "#07080e" });
  [[88, 83], [1018, 78], [1032, 668], [90, 668]].forEach(([x, y]) => {
    disc(s, x, y, 11, { fill: "#8f97b8" });
    path(s, `M${x - 7},${y + 5} L${x + 7},${y - 5}`, { stroke: "#434861", "stroke-width": 3 });
  });
  const lit = gradient(s, "keyLit", [[0, "#1295ea"], [0.22, "#04b9fb"], [0.7, "#04bcfd"], [1, "#0a8fe6"]]);
  helm.lit = lit;
  helm.keys = KEYS.map(([name, d, [x, y], mark, sleeps]) => {
    const g = add(s, "g");
    const face = path(g, d, { fill: lit, stroke: "#0573c4", "stroke-width": 5 });
    const sign = path(g, mark, { transform: `translate(${x} ${y})`, stroke: "#5fdcff", "stroke-width": 14, "stroke-linejoin": "round" });
    button(g, name + " key", () => pressKey(name, sleeps));
    return { face, sign, sleeps };
  });
  const centre = add(s, "g");
  disc(centre, 336, 315, 123, { fill: "#0a86dc" });
  disc(centre, 336, 309, 116, { fill: "#05b8fa" });
  /* own mark: a compass needle */
  path(centre, "M336,232 L366,309 L336,386 L306,309Z", { stroke: "#5fdcff", "stroke-width": 13, "stroke-linejoin": "round" });
  path(centre, "M336,262 L353,309 H319Z", { fill: "#7fe4ff" });
  button(centre, "Compass key", () => pressKey("Compass", false));

  rect(s, 668, 80, 352, 592, { rx: 10, fill: gradient(s, "plate", [[0, "#04142a"], [1, "#010509"]]), stroke: "#2b1c26", "stroke-width": 5 });
  write(s, "MANUAL", 849, 204, 33, { at: "middle", arch: true, fill: "#3a5d78", squeeze: 1.56, weight: 0.2, round: 0.8 });
  write(s, "AUTO", 858, 551, 33, { at: "middle", fill: "#3a5d78", squeeze: 1.8, weight: 0.2, round: 0.8 });
  const block = add(s, "g");
  rect(block, 756, 238, 205, 248, { rx: 12, fill: "#8d0a0d", stroke: "#3c0408", "stroke-width": 4 });
  helm.lamp = add(block, "g", { class: "glow", color: "#ff2010" });
  rect(helm.lamp, 762, 0, 193, 118, { rx: 14, fill: gradient(s, "lamp", [[0, "#e01012"], [0.35, "#fd1714"], [1, "#e80e10"]]) });
  add(helm.lamp, "ellipse", { cx: 880, cy: 58, rx: 30, ry: 15, fill: "#ff5a48", opacity: 0.8 });
  button(block, "Switch between manual and auto", () => setHelm(helm.mode === "auto" ? "manual" : "auto"));
  helm.block = block;
  setHelm("auto", true);
}
function setHelm(mode, quiet) {
  helm.mode = mode;
  const manual = mode === "manual";
  helm.lamp.setAttribute("transform", `translate(0 ${manual ? 243 : 364})`);
  helm.block.setAttribute("aria-pressed", manual);
  helm.keys.forEach(({ face, sign, sleeps }) => {
    const dark = manual && sleeps;
    set(face, { fill: dark ? "#041630" : helm.lit, stroke: dark ? "#071f40" : "#0573c4" });
    set(sign, { stroke: dark ? "#12355f" : "#5fdcff" });
  });
  $("helmManual").setAttribute("aria-pressed", manual);
  $("helmAuto").setAttribute("aria-pressed", !manual);
  $("helmSay").textContent = manual ? "MANUAL. The three upper keys go dark: the ship lets go of the wheel." : "AUTO. Every key is lit: the ship steers itself.";
  if (!quiet) tone(manual ? 180 : 240, { length: 0.18, type: "square", level: 0.03 });
}
function pressKey(name, sleeps) {
  const off = helm.mode === "manual" && sleeps;
  $("helmSay").textContent = off ? `${name}: dark while the helm is in manual.` : `${name}: the key answers, but nobody aboard remembers what it is for.`;
  if (!off) tone(610);
}

/* ---- F3 · Lifeboat board (walle_0_58_17 and reportcard05, squared together) ---- */
const FAMILY = { c: "#12c0e2", g: "#17dcd4", b: "#1e7df2", u: "#1b6ce4", s: "#176a9e", m: "#8c3796", k: "#0a3f5c", w: "#eef0fa", a: "#6db0f6", r: "#d81c28", d: "#141c74",
  v: "#4a5cf0", y: "#efc552", e: "#98f0df", x: "#6672e0", q: "#2450d8", f: "#1b4590", h: "#1a3bbe", t: "#10ccc6", p: "#9a5cec", j: "#12296c", i: "#20246c" };
const PANELS = new Set(["s", "f", "h", "u", "k", "m", "d"]);
const boat = { armed: false, left: 20, clock: 0, over: 0, lock: true, sweep: 0, dark: new Set(), tiles: [] };
function drawBoat() {
  const s = stage("boatScreen", "0 -90 3040 1360", "Lifeboat board");
  rect(s, 0, -90, 3040, 1360, { fill: gradient(s, "desk", [[0, "#14245f"], [1, "#0b1540"]]) });
  path(s, "M16,386 C240,230 700,0 1480,-100 H2160 C2560,-30 2800,70 2994,150 Q2950,440 2592,1192 Q2060,1012 1700,985 L1440,985 Q1420,880 1370,900 Q1330,1000 1290,1008 Q900,1060 338,1322Z", { fill: "#03070c", stroke: "#2a55d8", "stroke-width": 14 });
  /* one soft glow for each group of lamps */
  const bloom = add(s, "filter", { id: "bloom", x: "-5%", y: "-5%", width: "110%", height: "110%" });
  add(bloom, "feGaussianBlur", { stdDeviation: 9, result: "soft" });
  const merge = add(bloom, "feMerge");
  ["soft", "SourceGraphic"].forEach((from) => add(merge, "feMergeNode", { in: from }));
  poly(s, "1190,470 1250,640 1400,730 1560,730 1700,640 1716,828 1300,834 1262,880 1226,850", "#1a1d55");

  const tiles = add(s, "g", { filter: "url(#bloom)" });
  tiles.addEventListener("click", (e) => { const i = e.target.getAttribute("data-i"); if (i !== null) pressTile(Number(i)); });
  LIFEBOAT.tiles.forEach(([family, points]) => {
    const node = poly(tiles, points, FAMILY[family], { stroke: PANELS.has(family) ? "#0c2c66" : "none", "stroke-width": 5 });
    if (!PANELS.has(family)) keepTile(node, FAMILY[family], true);
  });
  drawBoatDials(s);

  /* dark ribbons that run around both sectors and the button */
  ["#2440a8", "#171a4c"].forEach((colour, i) => {
    [LIFEBOAT.sectorL, LIFEBOAT.sectorR].forEach((p) => poly(s, p, colour, { stroke: colour, "stroke-width": 44 - i * 12, "stroke-linejoin": "round" }));
    disc(s, 838, 803, 90 - i * 6, { fill: colour });
  });
  const hub = add(s, "g", { filter: "url(#bloom)" });
  hub.addEventListener("click", (e) => { const i = e.target.getAttribute("data-i"); if (i !== null) pressTile(Number(i)); });
  const pale = gradient(s, "pale", [[0, "#e39a9c"], [0.55, "#d5757b"], [1, "#a92f38"]], { cx: 0.5, cy: 0.5, r: 0.62 }, "radialGradient");
  const orange = gradient(s, "orange", [[0, "#ff9d80"], [0.6, "#f8704f"], [1, "#c93220"]], { cx: 0.5, cy: 0.5, r: 0.7 }, "radialGradient");
  LIFEBOAT.hubLit.forEach(([kind, points]) => keepTile(poly(hub, points, pale, { "stroke-linejoin": "round", stroke: "#5a0f14", "stroke-width": 3 }), kind === "o" ? orange : pale, true));
  LIFEBOAT.hubDim.forEach((points) => keepTile(poly(hub, points, "#2a0403"), pale, false));

  /* left sector: label and tiles */
  boat.leftBase = poly(s, LIFEBOAT.sectorL, "#f00a08", { stroke: "#2b46b8", "stroke-width": 9, "stroke-linejoin": "round" });
  boat.leftOn = add(s, "g");
  poly(boat.leftOn, "566,716 746,790 746,868 712,868 604,1000 548,890 542,836 552,770", "#5c0608");
  LIFEBOAT.sectorTiles.forEach((p) => poly(boat.leftOn, p, "#ef1414"));
  const label = add(boat.leftOn, "g", { transform: "rotate(-9 640 835)" });
  write(label, "SCUTTLE CHARGE", 640, 829, 13, { at: "middle", fill: "#d98b8c", squeeze: 0.95, weight: 0.15 });
  write(label, "ARMED", 640, 858, 21, { at: "middle", fill: "#eba3a2", squeeze: 1.75, weight: 0.2 });
  [[525, 730], [522, 790], [520, 840]].forEach(([x, y], i) => rect(boat.leftOn, x - 12, y - 10, 34, 20, { rx: 5, fill: "#ff8a80", opacity: 0.35 + i * 0.08 }));
  disc(boat.leftOn, 530, 951, 8, { fill: "#ff9a90", opacity: 0.8 });
  rect(boat.leftOn, 545, 935, 22, 15, { rx: 6, fill: "#ff9a90", opacity: 0.8, transform: "rotate(-12 556 942)" });
  sail(boat.leftOn, 566, 1000, 17, "#ff8a80", "#c81010");

  /* right sector: grille, struts and the count */
  boat.rightBase = poly(s, LIFEBOAT.sectorR, "#f20a08", { stroke: "#2b46b8", "stroke-width": 9, "stroke-linejoin": "round" });
  boat.rightOn = add(s, "g");
  poly(boat.rightOn, LIFEBOAT.sectorRLine, "none", { stroke: "#5a0508", "stroke-width": 13, "stroke-linejoin": "round" });
  poly(boat.rightOn, LIFEBOAT.sectorRLine, "none", { stroke: "#d80a0a", "stroke-width": 4, "stroke-linejoin": "round" });
  path(boat.rightOn, "M1068,528 Q1168,620 1172,742 H1134 A58,58 0 0 0 1034,722 L1018,756 Q1006,720 978,674Z", { fill: "#4b0406" });
  for (let i = 0; i < 13; i++) {
    const [x0, y0] = [1062 - i * 6.2, 545 + i * 10.4];
    const [x1, y1] = [1092 + i * 6.4, 556 + i * 13.4];
    path(boat.rightOn, `M${x0.toFixed(0)},${y0.toFixed(0)} L${x1.toFixed(0)},${y1.toFixed(0)}`, { stroke: "#8f0a0c", "stroke-width": 4 });
  }
  path(boat.rightOn, "M1160,690 Q1196,740 1168,800 Q1166,880 1132,925 M978,674 Q1010,760 1000,860", { stroke: "#5a0508", "stroke-width": 9 });
  [[1125, 585, 1158, 560], [1175, 717, 1216, 708], [1160, 862, 1200, 868], [952, 716, 984, 704], [958, 776, 996, 768], [958, 830, 1000, 838]].forEach(([a, b, c, d]) =>
    path(boat.rightOn, `M${a},${b} L${c},${d}`, { stroke: "#5a0508", "stroke-width": 11 }));
  poly(boat.rightOn, "988,872 1018,890 994,902", "#6a0608");
  poly(boat.rightOn, "1022,892 1052,908 1028,922", "#6a0608");
  poly(boat.rightOn, "1056,910 1084,926 1062,938", "#6a0608");
  disc(boat.rightOn, 1080, 750, 56, { fill: "#f20a08" });
  disc(boat.rightOn, 1080, 750, 50, { fill: "#220205" });
  path(boat.rightOn, arc(1080, 750, 54, 95, 235), { stroke: "#ff3a2c", "stroke-width": 5 });
  boat.count = write(boat.rightOn, "20", 1080, 763, 27, { at: "middle", squeeze: 1.45, weight: 0.22, fill: "#ffffff" });
  boat.count.setAttribute("class", "glow");
  boat.count.setAttribute("color", "#ffffff");

  /* the red button on its hazard ring */
  const knob = add(s, "g");
  disc(knob, 838, 803, 76, { fill: "#070919" });
  const stripes = add(s, "pattern", { id: "hazard", width: 22, height: 22, patternUnits: "userSpaceOnUse", patternTransform: "rotate(50)" });
  rect(stripes, 0, 0, 22, 22, { fill: "#141433" });
  rect(stripes, 0, 0, 11, 22, { fill: "#f0a070" });
  boat.ring = disc(knob, 838, 803, 57, { fill: "url(#hazard)" });
  boat.cap = add(knob, "g");
  disc(boat.cap, 838, 800, 40, { fill: "#8c0a10" });
  disc(boat.cap, 838, 788, 36, { fill: gradient(s, "cap", [[0, "#ff5a48"], [0.4, "#dc1218"], [1, "#7d070d"]], { cx: 0.5, cy: 0.6, r: 0.6 }, "radialGradient") });
  path(boat.cap, arc(838, 788, 27, 110, 250), { stroke: "#ff7466", "stroke-width": 3, opacity: 0.7 });
  button(knob, "Red button", pushRed);
  boat.black = rect(s, 0, -90, 3040, 1360, { fill: "#000", opacity: 0, "pointer-events": "none" });
  setBoat(false);
}
function keepTile(node, on, lit) {
  const i = boat.tiles.length;
  boat.tiles.push({ node, on, lit, start: lit });
  set(node, { "data-i": i, class: "tile", fill: lit ? on : "#2a0403" });
}
function drawBoatDials(s) {
  /* green lamp dial, upper left */
  disc(s, 1015, 180, 92, { fill: "#18cfd6" });
  disc(s, 1015, 180, 62, { fill: "#5ae6e2" });
  disc(s, 1012, 182, 42, { fill: "#e9fbf6" });
  [[1125, 75], [1145, 105], [1165, 130]].forEach(([x, y]) => rect(s, x - 14, y - 7, 28, 14, { rx: 4, fill: "#e0563c", transform: `rotate(50 ${x} ${y})` }));
  disc(s, 445, 1118, 24, { fill: "#28e0cc" });
  path(s, "M385,348 L478,302", { stroke: "#ffe8fa", "stroke-width": 11, "stroke-linecap": "round" });
  [[498, 300], [516, 291]].forEach(([x, y]) => disc(s, x, y, 9, { fill: "#ffd0f2" }));
  [[412, 382], [440, 360], [464, 342]].forEach(([x, y], i) => disc(s, x, y, 13 - i * 3, { fill: "#ff5ad8" }));
  disc(s, 150, 382, 26, { fill: "none", stroke: "#0a8fc4", "stroke-width": 6 });
  disc(s, 270, 418, 13, { fill: "#26d8d8" });
  [230, 252, 275].forEach((x) => path(s, `M${x},${362 - (x - 230) * 0.5} l-12,-46`, { stroke: "#7ff0ee", "stroke-width": 11 }));

  /* the big plotting disc: centre 1468,412, spokes of 262 */
  const g = add(s, "g");
  path(g, `M1032,500 A440,440 0 0 1 1852,196 L1752,302 A300,300 0 0 1 1764,440 A300,300 0 0 1 1180,484Z`, { fill: "#1436d2" });
  path(g, arc(1468, 412, 375, 292, 398), { stroke: "#1b62ec", "stroke-width": 92 });
  [300, 318, 336, 354, 372, 390].forEach((a) => path(g, arc(1468, 412, 384, a, a + 12), { stroke: "#2b7bf6", "stroke-width": 46, opacity: 0.55 }));
  disc(g, 1468, 412, 303, { fill: "#1236c0", stroke: "#0a2290", "stroke-width": 8 });
  disc(g, 1468, 412, 282, { fill: gradient(s, "sea", [[0, "#2aa8f2"], [0.55, "#1f7fec"], [1, "#1757e2"]], { cx: 0.5, cy: 0.5, r: 0.5 }, "radialGradient") });
  [242, 128, 86, 40].forEach((r) => disc(g, 1468, 412, r, { fill: "none", stroke: "#58c0fa", "stroke-width": 2.5, opacity: 0.6 }));
  for (let a = 13; a < 360; a += 30) {
    const [x, y] = polar(1468, 412, 262, a);
    path(g, `M1468,412 L${x.toFixed(0)},${y.toFixed(0)}`, { stroke: "#66cbfb", "stroke-width": 3, opacity: 0.8 });
    disc(g, x.toFixed(0), y.toFixed(0), 6, { fill: "#66cbfb" });
  }
  boat.beam = path(g, `M1468,412 L${polar(1468, 412, 258, 0).join(",")} A258,258 0 0 1 ${polar(1468, 412, 258, 26).join(",")}Z`, { fill: "#a8f0ff", opacity: 0.22 });
  [[1420, 248], [1376, 285], [1358, 575], [1405, 455], [1580, 330], [1560, 560]].forEach(([x, y]) => rect(g, x, y, 5, 19, { fill: "#d6f6ff", transform: `rotate(24 ${x} ${y})` }));
  disc(g, 1468, 412, 30, { fill: "#0f3f9c" });
  disc(g, 1468, 412, 20, { fill: "#6fe6f6" });
  rect(g, 1070, 334, 62, 58, { rx: 8, fill: "#2e6cf4", transform: "rotate(9 1100 362)" });
  boat.nine = write(g, "9", 1101, 376, 26, { at: "middle", fill: "#f0304a", squeeze: 1.1, weight: 0.22 });

  /* helm plate under it */
  const plate = add(s, "g");
  boat.plate = path(plate, "M1302,706 L1356,726 L1366,740 H1384 L1392,726 H1560 L1568,740 H1586 L1598,722 L1652,706 V802 H1594 L1584,790 H1568 L1560,802 H1392 L1384,790 H1366 L1358,802 H1302Z", { fill: "#1069e8", stroke: "#19b6fa", "stroke-width": 9, "stroke-linejoin": "round" });
  write(plate, "AUTO HELM", 1477, 778, 25, { at: "middle", squeeze: 1.28, weight: 0.22, fill: "#f2fbff" });
  button(plate, "Auto helm", toggleLock);
  boat.plateNode = plate;

  /* right side: planet, lilac and magenta dials */
  disc(s, 1805, 15, 78, { fill: "#c884dc" });
  disc(s, 1805, 15, 54, { fill: "none", stroke: "#a45cc0", "stroke-width": 7 });
  disc(s, 1805, 15, 26, { fill: "none", stroke: "#a45cc0", "stroke-width": 6 });
  disc(s, 2352, 165, 187, { fill: "#4a90ea" });
  disc(s, 2352, 165, 160, { fill: "#123a86" });
  disc(s, 2352, 165, 150, { fill: "#2f86dc" });
  disc(s, 2355, 165, 92, { fill: "#2ce0ea" });
  disc(s, 2355, 165, 74, { fill: "#8ceede" });
  path(s, "M2292,150 q22,-34 48,-8 q6,38 -18,62 q-30,0 -30,-54Z M2372,192 q28,-20 40,6 q-6,24 -36,20Z M2392,112 q20,4 22,24 q-22,2 -22,-24Z", { fill: "#e4d95c" });
  disc(s, 2285, 80, 19, { fill: "#e4ecf4" });
  path(s, "M2585,285 L2610,325 L2660,378 M2628,268 Q2660,300 2690,345 T2762,480 M2768,352 Q2780,400 2752,420", { stroke: "#7ff4ea", "stroke-width": 5 });
  path(s, "M2645,82 L2628,162 M2668,88 L2650,168 M2690,94 L2672,174", { stroke: "#bcdcff", "stroke-width": 9 });
  disc(s, 2350, 580, 232, { fill: "#0b1444" });
  [[52, 78], [84, 100], [104, 130], [134, 168]].forEach(([from, to]) => path(s, arc(2350, 580, 262, from, to), { stroke: from === 84 ? "#1a2f86" : "#2f74f2", "stroke-width": 32 }));
  [[80, 98], [102, 122]].forEach(([from, to]) => path(s, arc(2350, 580, 212, from, to), { stroke: "#9468f2", "stroke-width": 34 }));
  path(s, "M2497,466 A196,196 0 1 0 2404,770Z", { fill: gradient(s, "berry", [[0, "#8a34cc"], [0.6, "#7a2cc8"], [1, "#a02a90"]]), stroke: "#f43cb4", "stroke-width": 11, "stroke-linejoin": "round" });
  path(s, "M2350,580 L2180,470 A200,200 0 0 0 2168,650Z", { fill: "#4a2cc4", opacity: 0.75 });
  disc(s, 2342, 583, 91, { fill: "#f238dc" });
  path(s, "M2342,583 L2276,408 M2342,583 L2452,612 M2342,583 L2262,660", { stroke: "#e838c8", "stroke-width": 13 });
  disc(s, 2276, 407, 9, { fill: "#ffd8f6" });
  disc(s, 2250, 660, 25, { fill: "#fdf6fb" });
  [[2274, 615], [2297, 602], [2320, 590]].forEach(([x, y]) => disc(s, x, y, 10, { fill: "#ffe6fa" }));
  disc(s, 2308, 996, 19, { fill: "#a4f4de" });
}
function pressTile(i) {
  const t = boat.tiles[i];
  t.lit = !t.lit;
  t.node.setAttribute("fill", t.lit ? t.on : i < boat.tiles.length - LIFEBOAT.hubLit.length - LIFEBOAT.hubDim.length ? "#0a1840" : "#2a0403");
  tone(300 + (i * 37) % 500);
  if (!boat.over) $("boatSay").textContent = boat.armed ? "A tile answers. The count goes on." : "A tile answers. No label says what it does.";
}
function randomTiles() {
  for (let n = 0; n < 6; n++) pressTile(Math.floor(Math.random() * boat.tiles.length));
}
function setBoat(armed) {
  boat.armed = armed;
  boat.clock = 0;
  boat.over = 0;
  boat.black.setAttribute("opacity", 0);
  boat.leftBase.setAttribute("fill", armed ? "#f00a08" : "#1236a8");
  boat.rightBase.setAttribute("fill", armed ? "#f20a08" : "#1236a8");
  boat.leftOn.setAttribute("display", armed ? "inline" : "none");
  boat.rightOn.setAttribute("display", armed ? "inline" : "none");
  set(boat.cap, { transform: armed ? "" : "translate(0 6)", opacity: armed ? 1 : 0.45 });
  boat.ring.setAttribute("fill", armed ? "url(#hazard)" : "#10163c");
  $("boatArm").disabled = armed;
}
function armBoat() {
  if (boat.armed || boat.over) return;
  boat.left = 20;
  boat.count.put("20");
  setBoat(true);
  tone(140, { length: 0.5, type: "sawtooth", level: 0.03 });
  $("boatSay").textContent = "Scuttle charge armed. Twenty seconds.";
  wake();
}
function pushRed() {
  if (!boat.armed) { $("boatSay").textContent = "The button lies flush and dark. Nothing to push yet."; return; }
  boat.cap.setAttribute("transform", "translate(0 8)");
  boat.dip = 220;
  tone(110, { length: 0.2, type: "square", level: 0.03 });
  $("boatSay").textContent = "The button goes down, and the count goes on. It was never a stop button.";
  wake();
}
function toggleLock() {
  boat.lock = !boat.lock;
  set(boat.plate, { fill: boat.lock ? "#1069e8" : "#0a2050", stroke: boat.lock ? "#19b6fa" : "#1b4a86" });
  boat.plateNode.setAttribute("aria-pressed", boat.lock);
  $("boatSay").textContent = boat.lock ? "Auto helm on: the boat keeps its own course." : "Auto helm off. The boat drifts.";
  tone(430);
  wake();
}
function resetBoat() {
  setBoat(false);
  boat.tiles.forEach((t, i) => { if (t.lit !== t.start) pressTile(i); });
  if (!boat.lock) toggleLock();
  $("boatSay").textContent = "The board is calm. The red sectors are plain and blue until the charge is armed.";
}
function stepBoat(dt) {
  if (boat.dip > 0 && (boat.dip -= dt) <= 0) boat.cap.setAttribute("transform", "");
  if (boat.lock && !motion.matches) {
    boat.sweep = (boat.sweep + dt * 0.03) % 360;
    boat.beam.setAttribute("transform", `rotate(${boat.sweep.toFixed(1)} 1468 412)`);
  }
  if (boat.armed) {
    boat.clock += dt;
    while (boat.clock >= 1000 && boat.left > 0) {
      boat.clock -= 1000;
      boat.left--;
      boat.count.put(String(boat.left));
      tone(880, { length: 0.05 });
    }
    if (boat.left === 0) {
      boat.armed = false;
      boat.over = 2200;
      boat.black.setAttribute("opacity", 0.94);
      $("boatSay").textContent = "The board goes dark. In a real boat, this is where you would already be outside.";
    }
  } else if (boat.over > 0 && (boat.over -= dt) <= 0) resetBoat();
  return boat.armed || boat.over > 0 || boat.dip > 0 || (boat.lock && !motion.matches);
}

/* ---- F4 · Chair screen (socialnetwork01, hoverchair08 and 09, squared) ---- */
const FRIENDS = [
  { name: "Odile", skin: "#c98f68", hair: "#3a2a30", cut: "buns" },
  { name: "Tomas", skin: "#efc9a8", hair: "#8d8a92", cut: "flat" },
  { name: "Berta", skin: "#f0b8a0", hair: "#6c4aa0", cut: "sweep" },
  { name: "Amadou", skin: "#8a553c", hair: "#241c20", cut: "round" },
];
const chair = { on: 1, target: 1, call: -1, coral: 0, want: 0 };
const PLUM = "#5a49b8";
const CORAL = "#f2603c";
function face(parent, { skin, hair, cut }, x, y, w, h, suit) {
  const g = add(parent, "g", { transform: `translate(${x} ${y}) scale(${w / 200} ${h / 200})` });
  rect(g, 0, 26, 200, 174, { rx: 14, fill: "#5d6a8c" });
  if (cut === "buns") { disc(g, 48, 18, 26, { fill: hair }); disc(g, 152, 18, 26, { fill: hair }); }
  const shirt = path(g, "M8,200 Q14,150 60,146 H140 Q186,150 192,200Z", { fill: suit });
  rect(g, 42, 36, 116, 142, { rx: 56, fill: skin });
  path(g, { buns: "M38,86 Q40,18 100,18 Q160,18 162,86 Q130,52 100,52 Q70,52 38,86Z", flat: "M44,70 L52,22 H150 L158,70 Q100,48 44,70Z",
    sweep: "M36,120 Q24,12 104,14 Q172,18 160,66 Q104,44 70,72 Q52,86 36,120Z", round: "M36,92 Q30,8 100,6 Q170,8 164,92 Q150,50 100,48 Q50,50 36,92Z" }[cut], { fill: hair });
  disc(g, 78, 98, 7, { fill: "#20161a" });
  disc(g, 124, 98, 7, { fill: "#20161a" });
  const mouth = path(g, "M80,138 Q101,154 122,138", { stroke: "#5a2424", "stroke-width": 7, "stroke-linecap": "round" });
  return { g, shirt, mouth };
}
function drawChair() {
  const s = stage("chairScreen", "-20 -16 1240 700", "Chair screen");
  rect(s, -20, -16, 1240, 700, { fill: gradient(s, "deck", [[0, "#243028"], [0.5, "#3d4a42"], [1, "#1c2420"]]) });
  [[60, "#4fae4a", 150], [330, "#7e8a90", 120], [700, "#58b852", 190], [980, "#59646c", 140]].forEach(([x, c, w]) => rect(s, x, -16, w, 700, { fill: c, opacity: 0.28 }));
  /* headrest lamp and its beam, on the right as the passenger sees it */
  chair.beam = path(s, "M1166,330 L1040,70 V600Z", { fill: gradient(s, "beam", [[0, "#dffcff", 0.05], [1, "#ffffff", 0.75]], { x1: 0, y1: 0, x2: 1, y2: 0 }) });
  path(s, "M1220,176 H1186 Q1150,184 1150,232 V424 Q1152,474 1190,482 H1220Z", { fill: "#aeb9c6" });
  [250, 282, 314, 346, 378, 410].forEach((y) => rect(s, 1182, y, 38, 13, { rx: 6, fill: "#26303c" }));
  disc(s, 1164, 330, 11, { fill: "#e9fdff" });

  const all = add(s, "g");
  chair.all = all;
  rect(all, 40, 40, 1000, 588, { rx: 46, fill: gradient(s, "tray", [[0, "#dc8420"], [0.55, "#e48a16"], [1, "#f0a41c"]]), "fill-opacity": 0.93 });
  const page = add(all, "g");
  chair.page = page;
  const tile = (x, w, label, act, draw) => {
    const g = add(page, "g");
    draw(g, x, w);
    button(g, label, act);
  };
  tile(155, 235, "Notice: seed of the day", () => say("Seed of the day: melon. It will be served as a drink."), (g, x, w) => {
    rect(g, x, 75, w, 247, { fill: gradient(s, "ad1", [[0, "#2a8cf0"], [0.5, "#2f55dc"], [1, "#4a8cf0"]]) });
    path(g, "M262,128 C300,150 322,200 304,240 C290,268 248,262 236,232 C224,196 236,148 262,128Z", { fill: "#d6d878", stroke: "#f4f2c0", "stroke-width": 7 });
  });
  tile(425, 265, "Notice: supper in a flask", () => say("Supper in a flask: shake, sip, sleep."), (g, x, w) => {
    rect(g, x, 75, w, 243, { fill: "#2a2766" });
    path(g, "M612,318 Q592,190 652,75 H690 V318Z", { fill: "#e0684c", stroke: "#f6c8b8", "stroke-width": 6 });
    path(g, "M478,122 H530 V146 L548,176 V270 Q548,288 530,288 H478 Q460,288 460,270 V176 L478,146Z", { fill: "#e89a58", stroke: "#f8e8d0", "stroke-width": 7 });
    path(g, "M462,206 q22,-18 43,0 t43,0", { stroke: "#fff4d8", "stroke-width": 8 });
    write(g, "SIP", 652, 214, 26, { at: "middle", fill: "#ffe9d8", weight: 0.24 });
  });
  tile(715, 220, "Notice: wear the new colour", orderColour, (g, x, w) => {
    rect(g, x, 75, w, 250, { fill: gradient(s, "ad3", [[0, "#5c7cf0"], [1, "#3a3cd0"]]) });
    path(g, "M715,75 H935 V196 Q820,214 715,196Z", { fill: "#f5edd2" });
    write(g, "WEAR", 825, 136, 26, { at: "middle", fill: "#5a49b8", weight: 0.24, squeeze: 1.1 });
    write(g, "CORAL", 825, 178, 26, { at: "middle", fill: "#d8431e", weight: 0.24, squeeze: 1.1 });
    path(g, "M786,222 H864 L896,250 L880,272 L864,262 V318 H786 V262 L770,272 L754,250Z", { fill: "#f2603c", stroke: "#fff0e4", "stroke-width": 6, "stroke-linejoin": "round" });
  });
  rect(page, 60, 345, 960, 5, { fill: "#a85a10", opacity: 0.6 });
  path(page, "M1016,346 H548 Q520,350 508,363 Q520,378 548,381 H1016Z", { fill: "#f6d050" });
  rect(page, 230, 346, 146, 34, { fill: "#f0c4e4" });
  chair.notice = write(page, "", 1000, 373, 17, { at: "end", fill: "#8c4a10", weight: 0.18, squeeze: 0.9 });
  chair.tiles = [115, 340, 568, 795].map((x, i) => {
    const g = add(page, "g");
    const made = face(g, FRIENDS[i], x, 400, 194, 206, PLUM);
    button(g, `Call ${FRIENDS[i].name}`, () => callFriend(i));
    return made;
  });

  /* call view: portrait, four small faces above and a rail on each side */
  const talk = add(all, "g", { display: "none" });
  chair.talk = talk;
  [290, 769].forEach((x) => rect(talk, x, 62, 34, 544, { fill: "#fbdc4e", opacity: 0.8 }));
  [109, 849].forEach((x) => [[72, "#f4d8a0"], [148, "#ecb8b0"], [224, "#f2cc58"], [300, "#d86a2c"], [376, "#f4c02c"], [452, "#e8b43c"], [528, "#f4d070"]].forEach(([y, c], i) => {
    path(talk, `M${x},${y + 52} V${y + 26} Q${x},${y} ${x + 28},${y} H${x + 94} Q${x + 122},${y} ${x + 122},${y + 26} V${y + 52}Z`, { fill: c });
    rect(talk, x + 8, y + 30, 106, 7, { fill: i % 2 ? "#a85020" : "#7c9a30", opacity: 0.75 });
  }));
  chair.small = [380, 471, 572, 673].map((x, i) => {
    const g = add(talk, "g");
    const made = face(g, FRIENDS[i], x - 38, 72, 76, 80, PLUM);
    button(g, `Call ${FRIENDS[i].name}`, () => callFriend(i));
    return made;
  });
  rect(talk, 338, 202, 388, 388, { rx: 40, fill: "#f8b04c", stroke: "#fbcf8c", "stroke-width": 7 });
  chair.portrait = add(talk, "g");
  scanlines(all, 40, 40, 1000, 588, "linesC", "#8c3c00", 0.13, 9);
  rect(all, 40, 40, 1000, 588, { rx: 46, fill: "none", stroke: "#1c9a98", "stroke-width": 26, opacity: 0.55 });
  rect(all, 40, 40, 1000, 588, { rx: 46, fill: "none", stroke: "#6ee8e0", "stroke-width": 15 });
  chair.line = rect(s, 40, 327, 1000, 14, { rx: 7, fill: "#e9ffff", opacity: 0, class: "glow", color: "#6ee8e0" });
  const dots = add(s, "pattern", { id: "dots", width: 25, height: 25, patternUnits: "userSpaceOnUse" });
  chair.dot = disc(dots, 12.5, 12.5, 0, { fill: CORAL });
  paintChair();
  say("Four friends are on line. Pick one, or read the notices.");
}
const say = (text) => { $("chairSay").textContent = text; tone(560); };
function paintChair() {
  const k = chair.on;
  /* the picture folds into a line of light and is gone (A-, less than a third of a second) */
  set(chair.all, { transform: `translate(0 ${(334 * (1 - Math.max(k, 0.02))).toFixed(1)}) scale(1 ${Math.max(k, 0.02).toFixed(3)})`, display: k > 0.02 ? "inline" : "none" });
  chair.line.setAttribute("opacity", k > 0 && k < 1 ? 0.95 : 0);
  chair.beam.setAttribute("opacity", k);
  const talking = chair.call >= 0;
  chair.page.setAttribute("display", talking ? "none" : "inline");
  chair.talk.setAttribute("display", talking ? "inline" : "none");
  chair.notice.put(chair.want ? "ALL IN CORAL" : "TODAY - CORAL");
  $("chairPower").textContent = chair.target ? "Space Screen off" : "Space Screen on";
  $("chairHang").disabled = !talking || !chair.target;
  $("chairCall").disabled = !chair.target;
  $("chairColour").disabled = !chair.target;
  paintSuits();
}
/* The new colour climbs the clothes as growing dots, from the bottom (A-, AX 2:00). */
function paintSuits() {
  const shirts = [...chair.tiles, ...chair.small, ...(chair.now ? [chair.now] : [])];
  shirts.forEach(({ shirt }) => shirt.setAttribute("fill", chair.coral > 0.5 ? CORAL : PLUM));
  shirts.forEach(({ g, shirt }) => {
    if (chair.coral > 0 && chair.coral < 1) {
      shirt.over ??= path(g, shirt.getAttribute("d"), { "pointer-events": "none" });
      set(shirt.over, { fill: "url(#dots)", display: "inline" });
    } else if (shirt.over) shirt.over.setAttribute("display", "none");
  });
  chair.dot.setAttribute("r", (chair.coral * 18).toFixed(1));
}
function callFriend(i) {
  if (!chair.target) return;
  chair.call = i;
  chair.portrait.textContent = "";
  chair.now = face(chair.portrait, FRIENDS[i], 350, 196, 364, 392, chair.want ? CORAL : PLUM);
  chair.words = 0;
  paintChair();
  say(`${FRIENDS[i].name} is on the line, two metres away. Neither of you has noticed.`);
  wake();
}
function hangUp() {
  chair.call = -1;
  chair.now = null;
  paintChair();
  say("The call ends. The notices are back.");
}
function orderColour() {
  if (!chair.target) return;
  chair.want = chair.want ? 0 : 1;
  if (motion.matches) chair.coral = chair.want;
  paintChair();
  say(chair.want ? "Ordered. Everyone aboard is in coral now." : "Back to plum. Everyone aboard changes with you.");
  wake();
}
function powerChair() {
  chair.target = chair.target ? 0 : 1;
  if (motion.matches) chair.on = chair.target;
  paintChair();
  say(chair.target ? "The screen opens again." : "The screen folds into a line and is gone. There is a deck behind it.");
  wake();
}
function stepChair(dt) {
  const moving = chair.on !== chair.target || chair.coral !== chair.want;
  if (chair.on !== chair.target) {
    chair.on = clamp(chair.on + (chair.target ? 1 : -1) * dt / 300, 0, 1);
    paintChair();
  }
  if (chair.coral !== chair.want) {
    chair.coral = clamp(chair.coral + (chair.want ? 1 : -1) * dt / 330, 0, 1);
    paintSuits();
  }
  const talking = chair.now && chair.target && !motion.matches;
  if (talking) {
    chair.words += dt;
    chair.now.mouth.setAttribute("d", Math.floor(chair.words / 260) % 3 ? "M80,138 Q101,154 122,138" : "M82,136 Q101,168 120,136Z");
  }
  return moving || Boolean(talking);
}

/* ---- F6 · Jump countdown on the dome (bluscreens_53) ---- */
const CX = 499.5, CY = 293.5;
const jump = { left: 10, clock: 0, running: false, gone: 0, x: -19.5, y: -62.5 };
function drawJump() {
  const s = stage("jumpScreen", "0 79 1100 460", "Jump countdown");
  rect(s, 0, 79, 1100, 460, { fill: gradient(s, "sky", [[0, "#1c2f66"], [0.6, "#223a72"], [1, "#2c4480"]]) });
  const r = dice(41);
  const stars = add(s, "g");
  for (let i = 0; i < 950; i++) disc(stars, (r() * 1100).toFixed(0), (79 + r() * 460).toFixed(0), (0.3 + r() * r() * r() * 1.9).toFixed(1), { fill: "#dfe8ff", opacity: (0.35 + r() * 0.6).toFixed(2) });
  jump.streaks = add(s, "g", { display: "none", stroke: "#e4ecff" });
  for (let i = 0; i < 150; i++) {
    const a = r() * 360, from = 30 + r() * 300;
    const [x0, y0] = polar(CX, CY, from, a), [x1, y1] = polar(CX, CY, from * (1.35 + r() * 0.9), a);
    path(jump.streaks, `M${x0.toFixed(0)},${y0.toFixed(0)} L${x1.toFixed(0)},${y1.toFixed(0)}`, { "stroke-width": (0.8 + r() * 1.8).toFixed(1), opacity: (0.4 + r() * 0.6).toFixed(2) });
  }
  const seam = (d, w) => path(s, d, { stroke: "#10151f", "stroke-width": w });
  jump.board = add(s, "g");
  const b = jump.board;
  disc(b, 499, 291.5, 178.5, { fill: "none", stroke: "#0f74b8", "stroke-width": 16.5 });
  jump.arc = path(b, "", { stroke: "#0cc4f8", "stroke-width": 16.5 });
  jump.ticks = [];
  for (let i = 0; i < 88; i++) {
    const a = 1.6 + i * 4.09;
    const [x0, y0] = polar(499, 291.5, 171, a), [x1, y1] = polar(499, 291.5, 178, a);
    jump.ticks.push(path(b, `M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)}`, { stroke: "#d8f4ff", "stroke-width": 3.4 }));
  }
  disc(b, CX, CY, 146, { fill: gradient(s, "ocean", [[0, "#2438d8"], [0.35, "#2430d0"], [1, "#3420d2"]], { x1: 0, y1: 0, x2: 1, y2: 0.2 }), stroke: "#eeeef4", "stroke-width": 12.5 });
  const globe = add(b, "g", { transform: `translate(${CX} ${CY})`, class: "globe" });
  disc(globe, 0, 0, 139, { fill: "#fff", "fill-opacity": 0 });
  add(globe, "path", { d: GLOBE.map((p) => "M" + p.replace(/ /g, "L") + "Z").join(""), fill: "#10cc10", "fill-rule": "evenodd" });
  jump.mark = add(globe, "g", { "pointer-events": "none" });
  disc(jump.mark, 0, 0, 22, { fill: "#18b818", stroke: "#f4f0f2", "stroke-width": 5.5 });
  disc(jump.mark, 0, 0, 14.5, { fill: "none", stroke: "#a86a20", "stroke-width": 4.5 });
  disc(jump.mark, 0, 0, 6, { fill: "#f08a84", stroke: "#fbf4f4", "stroke-width": 3 });
  globe.addEventListener("click", (e) => {
    const box = jump.svg.getBoundingClientRect();
    moveMark((e.clientX - box.left) * 1100 / box.width - CX, (e.clientY - box.top) * 460 / box.height + 79 - CY);
  });
  rect(b, 683, 377, 15, 15, { fill: "#f4f2f6" });
  rect(b, 683, 407, 15, 15, { fill: "#f4f2f6" });
  jump.tens = write(b, "1", 757, 421, 100, { at: "end", weight: 0.155, squeeze: 1, round: 0.75, fill: "#f4f2f6" });
  jump.units = write(b, "0", 868.5, 421, 100, { at: "end", weight: 0.155, squeeze: 0.88, round: 0.75, fill: "#f4f2f6" });
  jump.word = write(b, "countdown", 779, 452, 24, { at: "middle", weight: 0.18, slant: -3, squeeze: 1.17, round: 0.8, fill: "#ee1a24", track: 1.5 });
  /* seams of the dome */
  seam("M452,79 C456,210 456,340 462,400 Q472,488 520,488 H585 Q628,486 636,400 C644,300 646,190 647,79", 2.6);
  seam("M476,79 L481,488 M623,79 L616,450", 0.8);
  seam("M203,79 C208,230 290,420 393,539 M897,79 C892,230 810,420 707,539", 2.8);
  seam("M0,331 L181,539 M1100,331 L919,539 M52,539 L148,508 M1048,539 L952,508", 1.2);
  path(s, "M0,79 H108 L0,143Z M1100,79 H992 L1100,143Z", { fill: "#aebbe8" });
  path(s, "M0,96 L30,79 M0,112 L56,79 M0,128 L82,79 M1100,96 L1070,79 M1100,112 L1044,79 M1100,128 L1018,79", { stroke: "#7c86c0", "stroke-width": 3 });
  [[0, "hazeL"], [1100, "hazeR"]].forEach(([x, id]) => add(s, "ellipse", { cx: x, cy: 500, rx: 210, ry: 190, "pointer-events": "none", fill: gradient(s, id, [[0, "#b4c4ea", 0.6], [1, "#b4c4ea", 0]], { cx: 0.5, cy: 0.5, r: 0.5 }, "radialGradient") }));
  jump.svg = s;
  paintJump();
}
function paintJump() {
  const share = clamp(jump.left / 40, 0, 0.9999);          /* 10 s lit a quarter of the ring (A-) */
  jump.arc.setAttribute("d", share > 0 ? arc(499, 291.5, 178.5, 0, share * 360) : "");
  jump.ticks.forEach((t, i) => t.setAttribute("display", 1.6 + i * 4.09 < share * 360 - 1 ? "inline" : "none"));
  const text = String(jump.left).padStart(2, "0");
  jump.tens.put(text[0]);
  jump.units.put(text[1]);
  jump.mark.setAttribute("transform", `translate(${jump.x.toFixed(1)} ${jump.y.toFixed(1)})`);
  jump.streaks.setAttribute("display", jump.gone > 0 ? "inline" : "none");
  jump.board.setAttribute("opacity", jump.gone > 0 ? 0 : 1);
  $("jumpGo").textContent = jump.running ? "Space Hold" : "Space Start";
}
function moveMark(x, y) {
  if (jump.running || jump.gone > 0) return;
  const far = Math.hypot(x, y);
  const k = far > 112 ? 112 / far : 1;
  jump.x = x * k;
  jump.y = y * k;
  paintJump();
  $("jumpSay").textContent = "Landing mark moved.";
}
function goJump() {
  if (jump.gone > 0) return;
  if (jump.left === 0) resetJump();
  jump.running = !jump.running;
  paintJump();
  $("jumpSay").textContent = jump.running ? "Counting. Hold on to something." : `Holding at ${jump.left}.`;
  wake();
}
function resetJump() {
  Object.assign(jump, { left: 10, clock: 0, running: false, gone: 0, x: -19.5, y: -62.5 });
  paintJump();
  $("jumpSay").textContent = "Ten seconds on the dome. The mark is where the ship will land.";
}
function stepJump(dt) {
  if (jump.running) {
    jump.clock += dt;
    while (jump.clock >= 1000 && jump.left > 0) {
      jump.clock -= 1000;
      jump.left--;
      tone(jump.left ? 440 : 660, { length: jump.left ? 0.08 : 0.5 });
      paintJump();
    }
    if (jump.left === 0) {
      jump.running = false;
      jump.gone = 2400;
      paintJump();
      $("jumpSay").textContent = "Jump.";
    }
  } else if (jump.gone > 0) {
    jump.gone -= dt;
    if (jump.gone <= 0) { jump.gone = 0; paintJump(); $("jumpSay").textContent = "Home. R sets the clock again."; }
    else if (!motion.matches) jump.streaks.setAttribute("transform", `translate(${CX} ${CY}) scale(${(1 + (2400 - jump.gone) / 1600).toFixed(3)}) translate(${-CX} ${-CY})`);
  }
  return jump.running || jump.gone > 0;
}

/* ---- F7 · Visor of a working robot (walle_0_39_25, 0_09_27, duststorm04) ---- */
const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const visor = { mode: "collect", heading: 38, view: 38, zoom: 1, power: 10, alert: false, clock: 0, drift: 0 };
const TABS = { collect: ["COLLECT", 475], rest: ["REST", 574], charge: ["CHARGE", 673] };
function drawVisor() {
  const s = stage("visorScreen", "0 0 2732 1138", "Visor");
  const clip = add(s, "clipPath", { id: "lenses" });
  disc(clip, 722, 569, 657);
  disc(clip, 2008, 569, 657);
  rect(clip, 1206, 152, 314, 803);
  rect(s, 0, 0, 2732, 1138, { fill: "#040302" });
  const inside = add(s, "g", { "clip-path": "url(#lenses)" });
  visor.lens = add(inside, "g");
  const bay = add(visor.lens, "g", { id: "bay" });
  drawBay(s, bay);
  add(visor.lens, "use", { href: "#bay", x: -2880 });
  add(visor.lens, "use", { href: "#bay", x: 2880 });
  visor.night = rect(inside, 0, 0, 2732, 1138, { fill: "#05070a", opacity: 0 });
  const mesh = add(s, "pattern", { id: "mesh", width: 88, height: 88, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
  path(mesh, "M0,0 H88 M0,0 V88", { stroke: "#241a10", "stroke-width": 1.6, opacity: 0.5 });
  rect(inside, 0, 0, 2732, 1138, { fill: "url(#mesh)" });
  /* rim of both lenses, darker towards the edge */
  visor.dials = [];
  [[722, 130.4, 409.6], [2008, -49.6, 229.6]].forEach(([x, from, to]) => {
    path(inside, arc(x, 569, 627, from, to), { stroke: "#0b0805", "stroke-width": 72, opacity: 0.42 });
    disc(inside, x, 569, 627, { fill: "none", stroke: "#0b0805", "stroke-width": 72, opacity: 0.1 });
    visor.dials.push(disc(inside, x, 590, 236, { fill: "#000", opacity: 0 }));
    visor.dials.push(path(inside, arc(x, 569, 545, x < 1366 ? 200 : 20, x < 1366 ? 330 : 95), { stroke: "#000", "stroke-width": 44, "stroke-dasharray": "50 62", opacity: 0 }));
  });
  rect(inside, 0, 0, 2732, 1138, { fill: gradient(s, "vig", [[0.55, "#000", 0], [1, "#000", 0.8]], { cx: 0.5, cy: 0.5, r: 0.62 }, "radialGradient") });
  const r = dice(7);
  for (let i = 0; i < 90; i++) disc(inside, (r() * 2732).toFixed(0), (r() * 1138).toFixed(0), (1 + r() * r() * 9).toFixed(1), { fill: "#120c06", opacity: 0.7 });

  /* bridge between the lenses, with the compass */
  path(s, "M1120,0 L1212,152 H1514 L1606,0Z", { fill: "#0a0906" });
  path(s, "M1120,1138 L1212,955 H1514 L1606,1138Z", { fill: "#0a0906" });
  visor.ring = add(s, "g");
  path(visor.ring, arc(1363, 152, 73, -90, 90), { stroke: "#8a8b78", "stroke-width": 25, opacity: 0.7 });
  path(visor.ring, arc(1363, 152, 73, 90, 270), { stroke: "#3a342a", "stroke-width": 25, opacity: 0.75 });
  path(s, arc(1363, 954, 73, 90, 270), { stroke: "#9a8a70", "stroke-width": 24, opacity: 0.5 });
  path(s, arc(1363, 954, 73, -90, 90), { stroke: "#050403", "stroke-width": 24, opacity: 0.7 });
  visor.point = write(s, "", 1363, 136, 32, { at: "middle", fill: "#a89c86", squeeze: 1.05, weight: 0.24, round: 0 });
  visor.degrees = write(s, "", 1363, 193, 24, { at: "middle", fill: "#cbbfa8", squeeze: 0.75, weight: 0.13, round: 0.5 });

  /* three tabs, left */
  const line = { stroke: "#15100a", "stroke-width": 4, "stroke-dasharray": "14 3" };
  path(s, "M170,300 L300,430 V690 L170,830", line);
  path(s, "M2562,300 L2438,430 V690 L2562,830", line);
  visor.tabs = {};
  Object.entries(TABS).forEach(([mode, [word, base]]) => {
    const g = add(s, "g");
    rect(g, 60, base - 43, 242, 54, { fill: "#2a2118", opacity: 0.62 });
    for (let i = 0; i < 6; i++) rect(g, 60, base - 41 + i * 9.6, 242, 2.4, { fill: "#0d0a06", opacity: 0.55 });
    for (let i = 0; i < 7; i++) rect(g, 291, base - 42 + i * 7.8, 12, 4.6, { fill: "#0d0a06" });
    visor.tabs[mode] = write(g, word, 279, base, 32, { at: "end", squeeze: 0.84, weight: 0.2, round: 0.35, track: 1.85 });
    button(g, `${word.toLowerCase()} mode`, () => setVisor(mode));
  });

  /* scale and needle, right */
  poly(s, "2440,432 2530,432 2590,415 2712,415 2712,700 2590,700 2530,690 2440,690", "#d8cfa0", { opacity: 0.13 });
  [440, 540, 640].forEach((y) => { for (let i = 0; i < 7; i++) rect(s, 2438, y + i * 7, 11, 4, { fill: "#0d0a06" }); });
  path(s, "M2478,441 H2498 M2488,431 V451 M2478,672 H2498", { stroke: "#c9baa0", "stroke-width": 4 });
  for (let i = 0; i < 9; i++) rect(s, 2475, 465 + i * 23, 27, 4, { fill: "#c9baa0" });
  [[2690, 436], [2690, 536], [2690, 636]].forEach(([x, y]) => path(s, `M${x},${y} L${x + 22},${y + 22} L${x},${y + 44}Z`, { fill: "#2a2118", opacity: 0.55 }));
  visor.needle = path(s, "M2502,559 L2630,550 A10,10 0 0 1 2630,570Z", { fill: "#0a0705" });

  /* focus readouts */
  visor.read = add(s, "g");
  visor.near = write(visor.read, "", 430, 569, 56, { fill: "#f4e8bc", squeeze: 0.8, weight: 0.17, round: 0.3 });
  visor.nearFine = write(visor.read, "", 478, 569, 24, { fill: "#d8cca8", squeeze: 0.72, weight: 0.11 });
  visor.far = write(visor.read, "", 2160, 569, 56, { fill: "#b7bf7c", squeeze: 0.8, weight: 0.17, round: 0.3 });
  visor.farFine = write(visor.read, "", 2232, 569, 24, { fill: "#9aa46c", squeeze: 0.72, weight: 0.11 });
  [[600, "#e8dcb2"], [2330, "#a8b272"]].forEach(([x, c]) => path(visor.read, `M${x - 13},514 V537 M${x + 13},514 V537 M${x - 13},525 H${x + 13}`, { stroke: c, "stroke-width": 7 }));
  write(visor.read, "focus lock", 432, 604, 24, { fill: "#f0e4ba", squeeze: 0.98, weight: 0.14, round: 0.5 });
  write(visor.read, "focus lock", 2160, 604, 24, { fill: "#aeb678", squeeze: 0.98, weight: 0.14, round: 0.5 });

  /* energy bar: two half cells and nine whole ones; the first three are orange.
     Ten are lit at 0:39:25 and three at 0:09:27 (A-) */
  path(s, "M1775,1037 H1738 V1106 H1808 V1138 M2295,1037 H2328 V1106 H2256 V1138", { stroke: "#1c150d", "stroke-width": 9, "stroke-dasharray": "14 3" });
  path(s, "M1806,1006 H2264 L2294,1037 L2264,1070 H1806 L1776,1037Z", { fill: "#1d160e", opacity: 0.78 });
  for (let i = 0; i < 8; i++) rect(s, 1806, 1010 + i * 7.6, 458, 2, { fill: "#000", opacity: 0.45 });
  write(s, "PWR", 1818, 1053, 24, { fill: "#d8c840", squeeze: 0.95, weight: 0.17, round: 0.4 });
  visor.cells = Array.from({ length: 11 }, (_, i) => {
    const g = add(s, "g");
    const [x, stripes] = i < 2 ? [1909 + i * 14, 3] : [1938.5 + (i - 2) * 27, 6];
    for (let n = 0; n < stripes; n++) rect(g, (x + n * 4).toFixed(1), 1021, 3.3, 39, {});
    return g;
  });
  const sun = add(s, "g", { transform: "translate(2224 1041)", stroke: "#e8d23c", "stroke-width": 5, fill: "none", "stroke-linecap": "round" });
  disc(sun, 0, 0, 11);
  for (let a = 0; a < 360; a += 45) { const p = polar(0, 0, 16, a), q = polar(0, 0, 21, a); path(sun, `M${p[0].toFixed(1)},${p[1].toFixed(1)} L${q[0].toFixed(1)},${q[1].toFixed(1)}`); }

  /* alert: two fans and the word, positions of duststorm04 */
  visor.warn = add(s, "g", { display: "none", class: "beat" });
  const fan = (y, up) => {
    const g = add(visor.warn, "g", { transform: `translate(1366 ${y}) scale(1 ${up})` });
    path(g, "M0,52 L-72,-22 A104,104 0 0 1 72,-22Z", { fill: "#a08c58", class: "glow", color: "#e8c860", "stroke-linejoin": "round" });
    path(g, "M0,52 L-56,-5 A80,80 0 0 1 56,-5Z", { fill: "#f4ecc4" });
  };
  fan(449, 1);
  fan(681, -1);
  write(visor.warn, "ALERT", 1366, 594, 56, { at: "middle", fill: "#d8cda4", squeeze: 1.17, weight: 0.24, round: 0 });

  let grab = null;
  s.addEventListener("pointerdown", (e) => { grab = e.clientX; });
  s.addEventListener("pointermove", (e) => {
    if (grab === null) return;
    const width = s.getBoundingClientRect().width;
    turn((grab - e.clientX) / width * 340, true);
    grab = e.clientX;
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((t) => s.addEventListener(t, () => { grab = null; }));
  setVisor("collect", true);
}
/* Own scene: a cargo bay. 2880 units wide, one full turn, eight per degree. */
function drawBay(svg, g) {
  const wall = gradient(svg, "wall", [[0, "#3e3326"], [0.45, "#a08765"], [0.62, "#8c7455"], [0.75, "#5e4d38"], [1, "#3c3125"]]);
  rect(g, 0, -100, 2881, 1340, { fill: wall });
  path(g, "M0,890 H2881 V1240 H0Z", { fill: gradient(svg, "floor", [[0, "#6e5c44"], [0.3, "#3a3024"], [1, "#1c1712"]]) });
  [930, 975, 1035, 1100].forEach((y, i) => path(g, `M0,${y} H2881`, { stroke: "#f2dcae", "stroke-width": 3 + (i % 2) * 3, opacity: 0.5 - i * 0.08 }));
  for (let x = 0; x < 2880; x += 360) {
    path(g, `M${x + 20},890 V320 Q${x + 28},120 ${x + 150},40 L${x + 190},40 Q${x + 80},130 ${x + 76},320 V890Z`, { fill: "#54452f", stroke: "#d9bd8c", "stroke-width": 3 });
    rect(g, x + 200, 28, 130, 22, { rx: 9, fill: "#fff2cc", class: "glow", color: "#f8dfa4" });
    path(g, `M${x + 96},300 H${x + 360} M${x + 96},326 H${x + 360}`, { stroke: "#e8cf9e", "stroke-width": 9 });
    path(g, `M${x + 96},340 H${x + 360}`, { stroke: "#473924", "stroke-width": 10 });
  }
  /* hatch of bay seven, straight ahead at 38 degrees */
  const door = (x, n, word) => {
    path(g, `M${x - 330},-100 H${x + 340} V470 H${x + 110} L${x + 90},440 H${x - 100} L${x - 120},470 H${x - 330}Z`, { fill: "#ac9676", stroke: "#e0c99c", "stroke-width": 5 });
    rect(g, x - 250, 476, 500, 390, { fill: "#1b150e" });
    path(g, `M${x - 250},500 H${x + 250} M${x - 250},530 H${x + 250} M${x - 250},560 H${x + 250}`, { stroke: "#40331f", "stroke-width": 7 });
    write(g, n, x - 156, 314, 96, { at: "middle", fill: "#33291b", weight: 0.27, squeeze: 1.35, round: 0.8 });
    for (let i = 0; i < 9; i++) poly(g, `${x - 226 + i * 16},330 ${x - 216 + i * 16},330 ${x - 222 + i * 16},342 ${x - 232 + i * 16},342`, "#7c3a22");
    write(g, word, x - 156, 372, 21, { at: "middle", fill: "#33291b", weight: 0.27, squeeze: 1.2, round: 0.4 });
  };
  door(1380, "7", "CARGO");
  door(2260, "8", "LINEN");
  door(480, "6", "WATER");
  const crate = (x, y, w, h, c) => {
    rect(g, x, y, w, h, { rx: 6, fill: c, stroke: "#2a2116", "stroke-width": 6 });
    path(g, `M${x + 12},${y + 14} H${x + w - 12}`, { stroke: "#f0d9a6", "stroke-width": 7, opacity: 0.75 });
    path(g, `M${x + 14},${y + h - 16} L${x + w * 0.4},${y + 30} M${x + w * 0.45},${y + h - 16} L${x + w * 0.8},${y + 30}`, { stroke: "#2a2116", "stroke-width": 15, opacity: 0.45 });
  };
  crate(1190, 690, 190, 190, "#6c5a41");
  crate(1390, 610, 230, 270, "#85704f");
  crate(1420, 520, 150, 84, "#b39a70");
  crate(620, 730, 220, 150, "#7d6847");
  crate(2010, 650, 170, 230, "#6f5c40");
  crate(2190, 760, 200, 120, "#93794f");
  /* a trolley with a mop, and a capstan */
  path(g, "M930,880 V760 H1040 V880 M950,760 L930,560 M900,560 H962", { stroke: "#2a2116", "stroke-width": 13 });
  path(g, "M1760,880 V700 Q1820,650 1880,700 V880Z", { fill: "#4b3c28", stroke: "#dcbf8c", "stroke-width": 5 });
  path(g, "M1740,720 H1900 M1740,770 H1900 M1740,820 H1900", { stroke: "#a88c60", "stroke-width": 15 });
  sail(g, 1830, 420, 46, "#5a4932", "#d9c094");
  path(g, "M380,880 L540,600 M390,640 H560", { stroke: "#33281a", "stroke-width": 17 });
}
function paintVisor() {
  const deg = Math.round(visor.view) % 360;
  const k = 1 + Math.log2(visor.zoom) * 0.28;
  /* heading 38 puts the hatch where the frame has its container */
  const shift = (38 - visor.view) * 8;
  const wrapped = ((shift + 1440) % 2880 + 2880) % 2880 - 1440;
  visor.lens.setAttribute("transform", `translate(1366 569) scale(${k.toFixed(3)}) translate(${(wrapped - 1366 - 14).toFixed(1)} -569)`);
  visor.point.put(POINTS[Math.round(visor.view / 45) % 8]);
  visor.degrees.put(String(deg));
  const dim = visor.mode !== "collect";
  visor.night.setAttribute("opacity", visor.mode === "rest" ? 0.9 : dim ? 0.72 : 0);
  visor.lens.setAttribute("style", visor.mode === "rest" ? "filter: blur(14px)" : "");
  visor.dials.forEach((d) => d.setAttribute("opacity", dim ? 0.35 : 0));
  visor.ring.setAttribute("opacity", dim ? 0.12 : 1);
  visor.read.setAttribute("display", dim || visor.zoom > 1 ? "inline" : "none");
  const near = visor.zoom * 5.83 + visor.drift, far = visor.zoom * 18.88 + visor.drift * 2;
  const split = (v) => [String(Math.floor(v % 100)), "." + String(Math.floor(v * 100) % 100).padStart(2, "0")];
  const [a, b] = split(near), [c, d] = split(far);
  visor.near.put(a); visor.nearFine.put(b); visor.far.put(c); visor.farFine.put(d);
  visor.nearFine.setAttribute("transform", `translate(${a.length > 1 ? 514 : 478} 569)`);
  visor.farFine.setAttribute("transform", `translate(${c.length > 1 ? (c[0] === "1" ? 2228 : 2248) : 2208} 569)`);
  visor.needle.setAttribute("transform", `rotate(${(39 - (visor.mode === "collect" ? 0 : 39) - Math.log2(visor.zoom) * 14).toFixed(1)} 2630 560)`);
  for (const mode in visor.tabs) {
    const on = mode === visor.mode;
    visor.tabs[mode].put(TABS[mode][0], on ? "#f0dc48" : "#75664f");
    set(visor.tabs[mode], on ? { class: "glow", color: "#c8a828", opacity: 1 } : { class: "", opacity: 0.75 });
  }
  visor.cells.forEach((cell, i) => cell.setAttribute("fill", i >= visor.power ? "#3a3018" : i < 3 ? "#ee8040" : "#f2e24c"));
  visor.warn.setAttribute("display", visor.alert ? "inline" : "none");
  $("visorAlert").setAttribute("aria-pressed", visor.alert);
  [["collect", "visorCollect"], ["rest", "visorRest"], ["charge", "visorCharge"]].forEach(([mode, id]) => $(id).setAttribute("aria-pressed", mode === visor.mode));
}
function setVisor(mode, quiet) {
  visor.mode = mode;
  visor.clock = 0;
  visor.drift = 0;
  if (mode === "charge" && visor.power >= 10) visor.power = 3;
  paintVisor();
  if (!quiet) tone({ collect: 520, rest: 220, charge: 390 }[mode]);
  $("visorSay").textContent = { collect: "Collect: the bay in daylight. Turn, and look closer.", rest: "Rest: the picture blurs and the light goes.", charge: "Charge: the cells fill one by one, while the lenses hunt for focus." }[mode];
  wake();
}
function turn(by, now) {
  visor.heading = (visor.heading + by + 360) % 360;
  if (now || motion.matches) visor.view = visor.heading;
  paintVisor();
  wake();
}
function zoom(by) {
  visor.zoom = clamp(visor.zoom * by, 1, 16);
  visor.drift = motion.matches ? 0 : 1;
  visor.hunt = motion.matches ? 0 : 750;
  paintVisor();
  wake();
}
function toggleAlert() {
  visor.alert = !visor.alert;
  paintVisor();
  tone(visor.alert ? 700 : 350, { length: 0.4, type: "square", level: 0.02 });
  $("visorSay").textContent = visor.alert ? "Alert. Something is coming; look up from the work." : "The alert is over.";
}
function stepVisor(dt) {
  let busy = false;
  if (visor.view !== visor.heading) {
    const gap = ((visor.heading - visor.view + 540) % 360) - 180;
    const move = Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.12);
    visor.view = Math.abs(gap - move) < 0.01 ? visor.heading : (visor.view + move + 360) % 360;
    busy = true;
  }
  if (visor.hunt > 0) {
    /* the figures run wild for a moment, new ones four times a second (A-) */
    visor.hunt -= dt;
    visor.drift = visor.hunt > 0 ? (Math.floor(visor.hunt / 250) * 7.31) % 9 : 0;
    busy = true;
  }
  if (visor.mode === "charge" && visor.power < 11) {
    visor.clock += dt;
    if (visor.clock >= 900) { visor.clock = 0; visor.power++; tone(300 + visor.power * 30, { length: 0.05 }); }
    busy = true;
  }
  if (busy) paintVisor();
  return busy;
}

/* ---- F8 · Probe scanner (bluscreens_18 and 47) ---- */
const scan = { x: 700, y: 250, t: -1, missed: false };
const PLANT = [543, 345];
function drawProbe() {
  const s = stage("probeScreen", "0 78 1100 460", "Probe scanner");
  scan.svg = s;
  rect(s, 0, 78, 1100, 460, { fill: "#021a24" });
  const eye = add(s, "clipPath", { id: "eye" });
  add(eye, "ellipse", { cx: 550, cy: 305, rx: 566, ry: 307 });
  const inside = add(s, "g", { "clip-path": "url(#eye)" });
  scan.world = add(inside, "g");
  drawBench(inside, scan.world);
  scan.tint = rect(inside, 0, 78, 1100, 460, {});
  inside.appendChild(scan.outline);
  const lines = add(s, "pattern", { id: "arcs", width: 20, height: 7, patternUnits: "userSpaceOnUse" });
  rect(lines, 0, 0, 20, 2, { fill: "#38e0ff", opacity: 0.5 });
  /* while it scans, everything between the rim and the inner window glows */
  const FRAME = "M300,166 Q550,116 800,166 C868,216 903,284 903,343 C903,402 868,470 800,520 Q550,566 300,520 C232,470 197,402 197,343 C197,284 232,216 300,166Z";
  scan.halo = add(inside, "g");
  add(scan.halo, "path", { d: "M0,78 H1100 V538 H0Z " + FRAME, fill: "url(#arcs)", "fill-rule": "evenodd", opacity: 0.7 });
  add(scan.halo, "path", { d: "M0,78 H1100 V538 H0Z " + FRAME, fill: gradient(s, "rimL", [[0, "#00e4ff", 0.95], [0.14, "#08a0e8", 0.35], [0.5, "#0a60c8", 0.15], [0.86, "#08a0e8", 0.35], [1, "#00e4ff", 0.95]], { x1: 0, y1: 0, x2: 1, y2: 0 }), "fill-rule": "evenodd" });
  scan.calm = add(inside, "g");
  add(scan.calm, "ellipse", { cx: 550, cy: 305, rx: 566, ry: 307, fill: gradient(s, "rimI", [[0.55, "#0ac8f0", 0], [0.84, "#0a9ac8", 0.35], [1, "#08d8ff", 0.95]], { cx: 0.5, cy: 0.5, r: 0.5 }, "radialGradient") });
  for (let i = 0; i < 9; i++) add(scan.calm, "ellipse", { cx: 550, cy: 305, rx: 548 - i * 13, ry: 296 - i * 8, fill: "none", stroke: "#40e4ff", "stroke-width": 1.5, opacity: (0.6 - i * 0.055).toFixed(2) });
  add(s, "ellipse", { cx: 550, cy: 305, rx: 566, ry: 307, fill: "none", stroke: "#16d8f8", "stroke-width": 7 });
  add(s, "ellipse", { cx: 550, cy: 305, rx: 556, ry: 299, fill: "none", stroke: "#0a7ab0", "stroke-width": 6, opacity: 0.8 });

  scan.bars = [];
  const mirror = (root, draw) => { draw(add(root, "g")); draw(add(root, "g", { transform: "translate(1100 0) scale(-1 1)" })); };
  /* bars beside the window: centre and half length at bars 0, 8, 16 and 22 */
  const RUNG = [[0, 226.5, 113, -15.5, -11], [8, 165, 161, -14.5, -7], [16, 97, 220, -11.5, -4.5], [22, 64, 277, -6, -0.5]];
  mirror(s, (g) => {
    for (let i = 0; i < 23; i++) {
      const k = i < 8 ? 0 : i < 16 ? 1 : 2;
      const [a, b] = [RUNG[k], RUNG[k + 1]];
      const at = (n) => a[n] + (b[n] - a[n]) * (i - a[0]) / (b[0] - a[0]);
      const [x, y, dx, dy] = [at(1), at(2), at(3), at(4)];
      const bar = path(g, `M${(x + dx).toFixed(1)},${(y + dy).toFixed(1)} L${(x - dx).toFixed(1)},${(y - dy).toFixed(1)}`, { "stroke-width": i < 17 ? 4.6 : 3.6, color: "#20f090" });
      scan.bars.push([bar, i]);
    }
    path(g, "M59,375 C66,470 260,522 462,522", { stroke: "#e8fbff", "stroke-width": 1.5 });
    [[59, 375, 4], [33, 382, 3.5], [465, 522, 4]].forEach(([x, y, r]) => disc(g, x, y, r, { fill: "#f2fdff" }));
    rect(g, 22, 359, 23, 12, { rx: 3, fill: "none", stroke: "#f2fdff", "stroke-width": 3 });
    path(g, "M30,359 V371 M37,359 V371 M33,382 V374 H59", { stroke: "#f2fdff", "stroke-width": 2 });
  });
  scan.frame = add(s, "g");
  const f = scan.frame;
  path(f, FRAME, { fill: "#0a45a8", "fill-opacity": 0.32 });
  mirror(f, (g) => {
    path(g, "M296,162 Q372,104 490,83 L468,129 Q376,138 300,162Z", { fill: "#07409c", stroke: "#a8d8ff", "stroke-width": 1.4 });
    path(g, "M209,246 Q138,284 138,344 Q138,410 208,454 Q184,400 185,344 Q186,290 209,246Z", { fill: "#eefaff" });
    rect(g, 146, 339, 25, 9, { rx: 4, fill: "#1880b4" });
  });
  path(f, FRAME, { stroke: "#0644b0", "stroke-width": 29 });
  path(f, FRAME, { stroke: "#26b8f4", "stroke-width": 23, opacity: 0.9 });
  path(f, "M306,176 Q550,130 794,176 C858,224 886,288 886,343 C886,398 858,462 794,510 Q550,552 306,510 C242,462 214,398 214,343 C214,288 242,224 306,176Z", { stroke: "#b4fbff", "stroke-width": 11, class: "glow", color: "#10a8ff" });
  path(s, "M476,522 H506 L516,517 H584 L594,522 H624 L594,528 H506Z M530,512 H570 M530,533 H570", { fill: "#f2fdff", stroke: "#f2fdff", "stroke-width": 1.6 });

  /* own name plate, top right */
  rect(s, 1052, 97, 28, 21, { fill: "#0c2850" });
  rect(s, 1052, 97, 8, 21, { fill: "#c8a040" });
  write(s, "HERON", 1066, 135, 10, { at: "middle", fill: "#38b8cc", squeeze: 0.62, weight: 0.17 });

  scan.aim = add(s, "g");
  scan.ringBig = disc(scan.aim, 0, 0, 120, { fill: "none", stroke: "#52ecff", "stroke-width": 5, class: "glow", color: "#20c8ff" });
  path(scan.aim, "M-14,0 H14 M0,-14 V14", { stroke: "#d8fbff", "stroke-width": 2.5 });

  scan.result = add(s, "g");
  scan.disc = rect(scan.result, 0, 0, 0, 0, { fill: "#55ff3e", class: "glow", color: "#38ff30" });
  scan.leaf = add(scan.result, "g");
  sprig(scan.leaf, 0, 6, 1.35, "#0c9418", "#55ff3e");
  scan.equals = add(scan.result, "g");
  [-14, 14].forEach((y) => rect(scan.equals, -28, y - 8, 57, 16, { rx: 8, fill: "#a4f490" }));

  const move = (e) => {
    const box = s.getBoundingClientRect();
    if (scan.t >= 0) return;
    aim((e.clientX - box.left) * 1100 / box.width, (e.clientY - box.top) * 460 / box.height + 78);
  };
  s.addEventListener("pointermove", move);
  s.addEventListener("pointerdown", (e) => { move(e); startScan(); });
  resetProbe();
}
/* Own scene: a workbench with a tin, and a seedling in it. */
function drawBench(svg, g) {
  rect(g, -200, 0, 1500, 640, { fill: "#143c5c" });
  for (let i = 0; i < 12; i++) rect(g, -160 + i * 122, 40, 112, 420, { rx: 6, fill: i % 2 ? "#1f5674" : "#184a68", stroke: "#0c2c44", "stroke-width": 4 });
  [[250, 180, 190, 210], [650, 150, 210, 240], [40, 240, 150, 180], [900, 210, 170, 200]].forEach(([x, y, w, h], i) => {
    rect(g, x, y, w, h, { rx: 8, fill: "#2c7a98", stroke: "#0f3a54", "stroke-width": 6 });
    path(g, `M${x + 16},${y + 24} H${x + w - 16} M${x + 16},${y + h - 22} H${x + w - 16}`, { stroke: "#54b0cc", "stroke-width": 7 });
    if (i < 2) path(g, `M${x + 24},${y + 52} H${x + w - 24} V${y + h - 48} H${x + 24}Z`, { stroke: "#1a5876", "stroke-width": 9 });
  });
  path(g, "M-200,452 H1300 V640 H-200Z", { fill: "#2c88a8" });
  path(g, "M-200,458 H1300 M-200,500 H1300", { stroke: "#8fe0ee", "stroke-width": 4, opacity: 0.6 });
  path(g, "M466,416 H620 L608,560 H478Z", { fill: "#9ccfe0", stroke: "#e8fbff", "stroke-width": 5 });
  path(g, "M470,448 H616 M474,486 H612", { stroke: "#4c94ae", "stroke-width": 8 });
  add(g, "ellipse", { cx: 543, cy: 416, rx: 77, ry: 17, fill: "#2c4a44", stroke: "#e8fbff", "stroke-width": 5 });
  scan.plant = add(g, "g");
  sprig(scan.plant, PLANT[0], PLANT[1] - 4, 1.5, "#58d070", "#1c7a40");
  scan.outline = add(svg, "g");
  sprig(scan.outline, PLANT[0], PLANT[1] - 4, 1.5, "#3cff48", "#0a8a20");
}
function aim(x, y) {
  scan.x = clamp(x, 60, 1040);
  scan.y = clamp(y, 120, 500);
  paintProbe();
}
/* Times of the shot, from the dossier (EV 0:11.56 to 0:14.20). */
function paintProbe() {
  const t = scan.t;
  const idle = t < 0;
  const done = t >= 2100;
  scan.aim.setAttribute("display", idle || t < 770 ? "inline" : "none");
  const close = idle ? 0 : ease(ramp(t, 0, 740));
  scan.aim.setAttribute("transform", `translate(${(scan.x + (PLANT[0] - scan.x) * close).toFixed(1)} ${(scan.y + (PLANT[1] - 40 - scan.y) * close).toFixed(1)}) scale(${(1 - close * 0.45).toFixed(3)})`);
  scan.frame.setAttribute("display", t >= 770 ? "inline" : "none");
  const near = t >= 770 ? 1.18 : 1;
  const slide = done ? 225 : 225 * ease(ramp(t, 1900, 2100));
  const place = `translate(${(PLANT[0] + slide).toFixed(1)} ${PLANT[1]}) scale(${near}) translate(${-PLANT[0]} ${-PLANT[1]})`;
  scan.world.setAttribute("transform", place);
  scan.outline.setAttribute("transform", place);
  scan.plant.setAttribute("display", t >= 770 ? "none" : "inline");
  set(scan.tint, t >= 770 ? { fill: "#0c3ccc", opacity: 0.6 } : { fill: "#5cd8d0", opacity: 0.22 });
  scan.halo.setAttribute("display", t >= 770 ? "inline" : "none");
  scan.calm.setAttribute("display", t >= 770 ? "none" : "inline");
  scan.bars.forEach(([bar, i]) => {
    const lit = t >= 770;
    set(bar, { stroke: i < 17 ? (lit ? "#e8fff4" : "#a8e8f0") : (lit ? "#22d890" : "#5cc4d4"), opacity: (i < 17 ? 1 : 1 - (i - 16) * 0.12) * (lit ? 1 : 0.6), class: lit && i < 17 ? "glow" : "" });
  });
  scan.outline.setAttribute("display", t >= 770 ? "inline" : "none");
  scan.result.setAttribute("display", t >= 1440 ? "inline" : "none");
  /* disc grows, stretches to the left as a pill, and settles at the left of the sign */
  const grow = ease(ramp(t, 1440, 1700));
  const left = ease(ramp(t, 1770, 1940)), tuck = ease(ramp(t, 1940, 2100));
  const r = 105 * grow;
  const x0 = PLANT[0] - r - 160 * left, x1 = PLANT[0] + r - 160 * tuck;
  set(scan.disc, { x: x0.toFixed(1), y: (PLANT[1] - r).toFixed(1), width: Math.max(0, x1 - x0).toFixed(1), height: (2 * r).toFixed(1), rx: r.toFixed(1) });
  scan.leaf.setAttribute("transform", `translate(${(x0 + r).toFixed(1)} ${PLANT[1]}) scale(${Math.max(grow, 0.01).toFixed(3)})`);
  const sign = done ? 1 : t >= 1700 ? 0.3 + 0.7 * ramp(t, 1770, 2100) : 0;
  scan.equals.setAttribute("opacity", sign);
  scan.equals.setAttribute("transform", `translate(604 ${PLANT[1]})`);
  $("probeScan").disabled = !idle;
}
function startScan(byKey) {
  if (scan.t >= 0) return;
  if (!byKey && Math.hypot(scan.x - PLANT[0], scan.y - (PLANT[1] - 40)) > 120) {
    $("probeSay").textContent = "Nothing there. Put the ring on the tin.";
    tone(200, { length: 0.15 });
    return;
  }
  scan.t = motion.matches ? 2640 : 0;
  tone(330, { length: 0.6, rise: 0.3 });
  $("probeSay").textContent = motion.matches ? "Match: the sign equals the plant." : "Scanning…";
  paintProbe();
  wake();
}
function resetProbe() {
  Object.assign(scan, { x: 700, y: 250, t: -1 });
  paintProbe();
  $("probeSay").textContent = "The probe looks at a workbench. Put the ring on something and scan it.";
}
function stepProbe(dt) {
  if (scan.t < 0 || scan.t >= 2640 || motion.matches) return false;
  const before = scan.t;
  scan.t = Math.min(2640, scan.t + dt);
  if (before < 1440 && scan.t >= 1440) tone(523, { length: 0.5 });
  if (before < 2100 && scan.t >= 2100) { tone(784, { length: 0.9 }); $("probeSay").textContent = "Match: the sign equals the plant."; }
  paintProbe();
  return scan.t < 2640;
}

/* ---- F9 · Sun gauge on the chest (bluscreens_28; proportions of the dossier) ---- */
/* Delay before each bar, in ms: 0.75, 0.9 and 0.9 s, then one every 0.125 s (A-). */
const DELAYS = [750, 850, 900, 250, 125, 125, 125, 125, 125, 125];
const gauge = { level: 9, clock: 0, going: 0 };
function drawGauge() {
  const s = stage("gaugeScreen", "0 0 760 740", "Sun gauge");
  rect(s, 0, 0, 760, 740, { fill: gradient(s, "rust", [[0, "#6a4a2c"], [0.4, "#513823"], [1, "#3a281a"]]) });
  const r = dice(19);
  for (let i = 0; i < 130; i++) add(s, "ellipse", { cx: (r() * 760).toFixed(0), cy: (r() * 740).toFixed(0), rx: (3 + r() * 26).toFixed(0), ry: (2 + r() * 9).toFixed(0), fill: r() > 0.5 ? "#8c5c30" : "#2a1c12", opacity: (0.1 + r() * 0.25).toFixed(2) });
  path(s, "M20,20 H740 V720 H20Z M150,20 V720", { stroke: "#22160e", "stroke-width": 7 });
  for (let i = 0; i < 9; i++) rect(s, 40, 70 + i * 34, 90, 15, { rx: 7, fill: "#1a110a" });
  disc(s, 85, 490, 44, { fill: "#1a110a", stroke: "#7a5838", "stroke-width": 6 });
  for (let i = 0; i < 5; i++) path(s, `M${50},${466 + i * 12} H120`, { stroke: "#6a4c30", "stroke-width": 3 });
  [[172, 42], [718, 42], [172, 698], [718, 698]].forEach(([x, y]) => disc(s, x, y, 9, { fill: "#8d6a45", stroke: "#22160e", "stroke-width": 3 }));
  rect(s, 176, 56, 526, 628, { rx: 10, fill: "#17100a" });
  /* glass of 500 x 556: every figure below is the dossier's share of it */
  const X = 189, Y = 92, W = 500, H = 556;
  rect(s, X, Y - 22, W, H + 44, { fill: gradient(s, "glass", [[0, "#1c1a08"], [0.4, "#100e06"], [1, "#0b0a05"]]) });
  path(s, "M210,630 L330,420 L312,300 L420,180", { stroke: "#4a4630", "stroke-width": 1.6, opacity: 0.8 });
  for (let i = 0; i < 26; i++) { const x = X + r() * W, y = Y + r() * H; path(s, `M${x.toFixed(0)},${y.toFixed(0)} l${(r() * 60 - 30).toFixed(0)},${(r() * 34 - 10).toFixed(0)}`, { stroke: "#5c573a", "stroke-width": 1, opacity: 0.5 }); }
  const glow = { class: "glow", color: "#b8a818" };
  set(write(s, "SUNLIGHT RESERVE", X + W * 0.5, Y + H * 0.17, H * 0.066, { at: "middle", fill: "#fdf848", squeeze: 0.74, weight: 0.19, round: 0.6, track: 2.1 }), glow);
  const sun = add(s, "g", { transform: `translate(${X + W * 0.24} ${Y + H * 0.32})`, ...glow });
  disc(sun, 0, 0, 29, { fill: "none", stroke: "#fdf848", "stroke-width": 33 });
  for (let a = 0; a < 360; a += 30) poly(sun, "-7,-42 7,-42 4,-59 -4,-59", "#fdf848", { transform: `rotate(${a})` });
  gauge.bars = Array.from({ length: 10 }, (_, i) => {
    const thick = i === 0;
    const y = thick ? Y + H * 0.805 : Y + H * (0.805 - 0.0008 - i * 0.0645);
    return rect(s, X + W * 0.43, y.toFixed(1), W * 0.46, thick ? H * 0.103 : H * 0.036, { rx: 5, fill: "#fdfd48", ...glow });
  });
  gauge.low = add(s, "g", { class: "beat" });
  rect(gauge.low, X + W * 0.43, Y + H * 0.805, W * 0.46, H * 0.1, { rx: 4, fill: "#300808", stroke: "#a02428", "stroke-width": 6 });
  write(gauge.low, "WARNING", X + W * 0.66, Y + H * 0.878, 29, { at: "middle", fill: "#c03034", squeeze: 0.98, weight: 0.25, round: 0.5 });
  const face = rect(s, X, Y, W, H, { fill: "#fff", "fill-opacity": 0 });
  button(face, "Sun gauge: open the panels", chargeGauge);
  paintGauge();
  $("gaugeSay").textContent = "Nine bars of ten.";
}
function paintGauge() {
  gauge.bars.forEach((b, i) => b.setAttribute("display", i < gauge.level ? "inline" : "none"));
  gauge.low.setAttribute("display", gauge.level === 0 ? "inline" : "none");
  $("gaugeCharge").disabled = gauge.level === 10 || gauge.going > 0;
  $("gaugeDrain").disabled = gauge.level === 0 || gauge.going < 0;
}
function chargeGauge() {
  if (gauge.level === 10 || gauge.going > 0) return;
  Object.assign(gauge, { going: 1, clock: 0 });
  $("gaugeSay").textContent = "The panels open to the sun.";
  paintGauge();
  wake();
}
function drainGauge() {
  if (gauge.level === 0 || gauge.going < 0) return;
  Object.assign(gauge, { going: -1, clock: 0 });
  $("gaugeSay").textContent = "A long day of work.";
  paintGauge();
  wake();
}
function stepGauge(dt) {
  if (!gauge.going) return false;
  gauge.clock += dt;
  for (;;) {
    const wait = gauge.going > 0 ? DELAYS[gauge.level] : 260;
    if (gauge.clock < wait) break;
    gauge.clock -= wait;
    gauge.level += gauge.going;
    tone(gauge.going > 0 ? 500 + gauge.level * 25 : 240, { length: 0.05 });
    if (gauge.level === 10 || gauge.level === 0) {
      gauge.going = 0;
      if (gauge.level) fullChord();
      $("gaugeSay").textContent = gauge.level ? "Full: ten bars. Good morning." : "No bars left. Time to go home, or wait for the sun.";
      break;
    }
  }
  paintGauge();
  return gauge.going !== 0;
}

/* ---- screens, keys and clock ---- */
const VIEWS = {
  bridge: { key: "F1", name: "Bridge", draw: drawBridge, step: stepBridge, keys: { ArrowRight: nextSystem, ArrowLeft: () => goSystem(-1), Enter: nextSystem, c: callNextProbe, r: resetBridge } },
  helm: { key: "F2", name: "Helm switch", draw: drawHelm, keys: { ArrowUp: () => setHelm("manual"), ArrowDown: () => setHelm("auto"), " ": () => setHelm(helm.mode === "auto" ? "manual" : "auto") } },
  boat: { key: "F3", name: "Lifeboat", draw: drawBoat, step: stepBoat, keys: { s: armBoat, " ": pushRed, t: randomTiles, l: toggleLock, r: resetBoat } },
  chair: { key: "F4", name: "Chair", draw: drawChair, step: stepChair, keys: { " ": powerChair, h: () => chair.call >= 0 && hangUp(), o: orderColour, 1: () => callFriend(0), 2: () => callFriend(1), 3: () => callFriend(2), 4: () => callFriend(3) } },
  jump: { key: "F6", name: "Jump", draw: drawJump, step: stepJump, keys: { " ": goJump, r: resetJump, ArrowLeft: () => moveMark(jump.x - 8, jump.y), ArrowRight: () => moveMark(jump.x + 8, jump.y), ArrowUp: () => moveMark(jump.x, jump.y - 8), ArrowDown: () => moveMark(jump.x, jump.y + 8) } },
  visor: { key: "F7", name: "Visor", draw: drawVisor, step: stepVisor, keys: { 1: () => setVisor("collect"), 2: () => setVisor("rest"), 3: () => setVisor("charge"), ArrowLeft: () => turn(-15), ArrowRight: () => turn(15), ArrowUp: () => zoom(1.5), ArrowDown: () => zoom(1 / 1.5), "+": () => zoom(1.5), "-": () => zoom(1 / 1.5), a: toggleAlert } },
  probe: { key: "F8", name: "Scanner", draw: drawProbe, step: stepProbe, keys: { Enter: () => startScan(true), r: resetProbe, ArrowLeft: () => scan.t < 0 && aim(scan.x - 24, scan.y), ArrowRight: () => scan.t < 0 && aim(scan.x + 24, scan.y), ArrowUp: () => scan.t < 0 && aim(scan.x, scan.y - 24), ArrowDown: () => scan.t < 0 && aim(scan.x, scan.y + 24) } },
  gauge: { key: "F9", name: "Sun gauge", draw: drawGauge, step: stepGauge, keys: { " ": chargeGauge, d: drainGauge } },
};
let active = "bridge";
function show(name) {
  active = name;
  const view = VIEWS[name];
  /* each screen is drawn the first time it is opened */
  if (!view.ready) { view.ready = true; view.draw(); }
  for (const id in VIEWS) {
    $("view-" + id).hidden = id !== name;
    set(VIEWS[id].tab, { "aria-selected": id === name, tabindex: id === name ? 0 : -1 });
  }
  wake();
}

let running = false;
let last = 0;
function wake() {
  if (running) return;
  running = true;
  last = 0;
  window.requestAnimationFrame(frame);
}
function frame(now) {
  const dt = last ? Math.min(250, now - last) : 0;
  last = now;
  const { step } = VIEWS[active];
  running = Boolean(step && step(dt));
  if (running) window.requestAnimationFrame(frame);
}

for (const id in VIEWS) {
  const tab = document.createElement("button");
  set(tab, { type: "button", role: "tab", id: "tab-" + id, class: "tab", "aria-controls": "view-" + id });
  tab.textContent = `${VIEWS[id].key} ${VIEWS[id].name}`;
  tab.addEventListener("click", () => show(id));
  $("tabs").appendChild(tab);
  VIEWS[id].tab = tab;
}
$("tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  e.stopPropagation();
  const ids = Object.keys(VIEWS);
  show(ids[(ids.indexOf(active) + step + ids.length) % ids.length]);
  VIEWS[active].tab.focus();
});
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const id = Object.keys(VIEWS).find((v) => VIEWS[v].key === e.key);
  if (id) { e.preventDefault(); show(id); return; }
  /* Enter and Space belong to the control that has the focus */
  const own = e.target && e.target.closest && e.target.closest("button, a, [role=button]");
  if (own && (e.key === "Enter" || e.key === " ")) return;
  const act = VIEWS[active].keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (act) { e.preventDefault(); act(); }
});
const wire = (id, act) => $(id).addEventListener("click", act);
wire("sound", () => {
  sound.ctx ??= new window.AudioContext();
  sound.on = !sound.on;
  if (sound.on) sound.ctx.resume();
  $("sound").setAttribute("aria-pressed", sound.on);
  $("sound").textContent = sound.on ? "Sound on" : "Sound off";
  tone(520);
});
wire("bridgePrev", () => goSystem(-1));
wire("bridgeNext", nextSystem);
wire("bridgeCall", callNextProbe);
wire("bridgeReset", resetBridge);
wire("helmManual", () => setHelm("manual"));
wire("helmAuto", () => setHelm("auto"));
wire("boatArm", armBoat);
wire("boatPush", pushRed);
wire("boatRandom", randomTiles);
wire("boatLock", toggleLock);
wire("boatReset", resetBoat);
wire("chairPower", powerChair);
wire("chairCall", () => callFriend((chair.call + 1) % FRIENDS.length));
wire("chairHang", hangUp);
wire("chairColour", orderColour);
wire("jumpGo", goJump);
wire("jumpReset", resetJump);
wire("visorCollect", () => setVisor("collect"));
wire("visorRest", () => setVisor("rest"));
wire("visorCharge", () => setVisor("charge"));
wire("visorLeft", () => turn(-15));
wire("visorRight", () => turn(15));
wire("visorIn", () => zoom(1.5));
wire("visorOut", () => zoom(1 / 1.5));
wire("visorAlert", toggleAlert);
wire("probeScan", () => startScan(true));
wire("probeReset", resetProbe);
wire("gaugeCharge", chargeGauge);
wire("gaugeDrain", drainGauge);
show("bridge");

/* Hooks for test.js and capture.js, not part of any screen. */
window.BALANDRA = {
  show, bridge, helm, boat, chair, jump, visor, scan, gauge, sound,
  get view() { return active; },
  setProbeTime(t) { scan.t = t; paintProbe(); },
  setCount(n) { boat.left = n; boat.count.put(String(n)); },
  setGauge(n) { gauge.level = n; gauge.going = 0; paintGauge(); },
  setPower(n) { visor.power = n; paintVisor(); },
  setHeading(n) { visor.heading = visor.view = n; paintVisor(); },
};
