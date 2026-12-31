"use strict";
/* PATROL: own lettering, own monitor frame and own ship.
   The lettering of the film cannot be read or identified. This one is drawn in
   strokes on a 4 x 6 grid, square like the letters of refs ftl_image051. */

/* Strokes as column-row pairs; "/" lifts the pen. */
const GLYPHS = {
  A: "06 01 10 30 41 46/03 43", B: "00 30 41 42 33 03/33 44 45 36 06 00", C: "40 10 01 05 16 46", D: "00 30 41 45 36 06 00",
  E: "40 00 06 46/03 33", F: "40 00 06/03 33", G: "40 10 01 05 16 46 43 23", H: "00 06/40 46/03 43", I: "10 30/20 26/16 36",
  J: "40 45 36 16 05 04", K: "00 06/40 13 46/03 13", L: "00 06 46", M: "06 00 23 40 46", N: "06 00 46 40", O: "10 30 41 45 36 16 05 01 10",
  P: "06 00 30 41 42 33 03", Q: "10 30 41 45 36 16 05 01 10/24 46", R: "06 00 30 41 42 33 03/23 46", S: "40 10 01 02 13 33 44 45 36 06",
  T: "00 40/20 26", U: "00 05 16 36 45 40", V: "00 03 26 43 40", W: "00 06 23 46 40", X: "00 46/40 06", Y: "00 02 23 42 40/23 26", Z: "00 40 06 46",
  0: "00 40 46 06 00/22 24", 1: "01 20 26/06 46", 2: "00 40 43 03 06 46", 3: "00 40 46 06/13 43", 4: "00 04 44/32 36", 5: "40 00 03 43 46 06",
  6: "40 00 06 46 43 03", 7: "00 40 41 23 26", 8: "00 40 46 06 00/03 43", 9: "43 03 00 40 46 06",
  "-": "13 33", ".": "26 26", ":": "22 22/25 25", "/": "06 40", "%": "06 40/00 10 11 01 00/35 45 46 36 35", "+": "03 43/21 25", "?": "01 00 40 42 23 24/26 26", ">": "11 33 15", " ": "",
};
const PENS = Object.fromEntries(Object.entries(GLYPHS).map(([c, s]) => [c, s.split("/").map((pen) => pen.split(" ").filter(Boolean).map((p) => [Number(p[0]) / 4, Number(p[1]) / 6]))]));
const round = (n) => Math.round(n * 10) / 10;

/* Path of a line of text: x, y is its top left (or middle, or right) corner. */
function words(text, x, y, h, { at = "start", wide = 0.6, gap = 0.26 } = {}) {
  const w = h * wide, pitch = w + h * gap, chars = String(text);
  const full = Math.max(0, chars.length * pitch - h * gap);
  let left = at === "middle" ? x - full / 2 : at === "end" ? x - full : x, d = "";
  for (const c of chars) {
    for (const pen of PENS[c] ?? []) pen.forEach(([u, v], i) => { d += (i ? "L" : "M") + round(left + u * w) + " " + round(y + v * h); });
    left += pitch;
  }
  return d;
}

/* Seven-segment figures of the clock, in a box of 85 x 320 traced on the
   thumbnail: broad caps, thin sides, a gap at every corner. */
const SEGMENTS = {
  a: "M3 4L79 4L63 48L19 48Z", d: "M19 274L63 274L79 318L3 318Z", g: "M2 161L18 138L63 138L80 161L63 186L18 186Z",
  f: "M0 16L16 58L16 132L0 150Z", b: "M83 16L67 58L67 132L83 150Z", e: "M0 172L16 190L16 264L0 306Z", c: "M83 172L67 190L67 264L83 306Z",
};
const LIT = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };

/* ---- the radar, measured on dradis_image091 and dradis_image032 ----
   Plane of 1200 x 930. Nine arcs share one centre (fit within 2.3 units); the
   outer one has a mark every 2 degrees. */
const FAN = { x: 601, y: 899, flat: 0.98, outer: 680.6, step: 73.7, ends: [47.5, 43.2, 42.8, 42.4, 42, 41.6, 41, 58, 68] };
const fanAt = (range, bearing) => {
  const a = bearing * Math.PI / 180;
  return [FAN.x + FAN.outer * range * Math.sin(a), FAN.y - FAN.outer * range * Math.cos(a) * FAN.flat];
};
/* Disc of the dome in perspective: fitted to its near edge, far edge and centre. */
const DISC = { x: 597, depth: 3.196, y0: 74, k: 1649, wide: 1321, high: 1400 };
const discAt = (x, z, height = 0) => {
  const d = DISC.depth + z;
  return [DISC.x + DISC.wide * x / d, DISC.y0 + (DISC.k - DISC.high * height) / d];
};
const domeAt = (range, bearing, rise) => {
  const a = bearing * 2 * Math.PI / 180, e = rise * Math.PI / 180, flat = range * Math.cos(e);
  return discAt(flat * Math.sin(a), flat * Math.cos(a), range * Math.sin(e));
};
const line = (points, close = "") => points.map(([x, y], i) => (i ? "L" : "M") + round(x) + " " + round(y)).join("") + close;
function ring(radius) {
  const points = [];
  for (let a = 0; a < 360; a += 6) points.push(discAt(radius * Math.sin(a * Math.PI / 180), radius * Math.cos(a * Math.PI / 180)));
  return line(points, "Z");
}
function fanArc(n) {
  const range = 1 - n * FAN.step / FAN.outer, end = FAN.ends[n], split = n > 0 && n < 7 ? Math.asin(20 / (FAN.outer * range)) * 180 / Math.PI : 0;
  const run = (from, to) => { const p = []; for (let i = 0; i <= 24; i++) p.push(fanAt(range, from + (to - from) * i / 24)); return line(p); };
  return split ? run(-end, -split) + run(split, end) : run(-end, end);
}

/* Own frame: the blocks stand where the film has them, the outlines are ours. */
const FRAME = [
  "M0 0H1200V128H1130L1066 66H668L650 78H550L532 66H146L82 128H0Z",                                    /* head */
  "M0 137H112V143H0ZM0 151H104L112 162H0ZM1200 137H1088V143H1200ZM1200 151H1096L1088 162H1200Z",         /* rules */
  "M44 166H52V745H44ZM0 745H52V784L118 850H168V874H0Z",                                                  /* left */
  "M1152 166H1200V874H1030V853H1098L1186 768V500H1166V762L1090 836H1074L1152 758Z",                      /* right */
  "M0 868H1200V930H0Z",                                                                                  /* foot */
];
const BROWN = ["M84 528H176L312 664V748H350L404 802H84Z", "M996 548H1108V700L1040 828H716Z"];

/* ---- own ship, FULMAR (a seabird): ten sections from stern to bow ---- */
const SECTIONS = ["STERN DOORS", "DRIVE ROOM", "FUEL", "WORKSHOP", "HANGAR", "BRIDGE", "CREW DECK", "GALLEY", "STORES", "FORE GUNS"];
const HULL = {
  side: { x: 40, w: 69, top: [214, 160, 172, 158, 124, 118, 136, 166, 190, 222, 256], low: [292, 336, 346, 350, 352, 350, 344, 334, 318, 298, 272] },
  long: { x: 816, w: 65, top: [236, 196, 178, 190, 196, 200, 206, 216, 232, 258, 300], low: [400, 412, 412, 412, 412, 412, 412, 408, 400, 388, 360] },
  plan: { x: 60, w: 143, half: [172, 186, 128, 116, 168, 192, 172, 126, 92, 66, 30], y: 778 },
};
