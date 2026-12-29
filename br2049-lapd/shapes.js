"use strict";
/* BESSONA: own lettering, and the strands and records of the archive.
   The fonts of the film are not identified. This lettering is drawn in
   strokes on a 4 x 6 grid; its proportions follow the frames. */

const GLYPHS = {
  A: "M0 6L1.7 0L2.3 0L4 6M.7 4L3.3 4",
  B: "M0 0L2.7 0Q3.7 0 3.7 1.4Q3.7 2.8 2.7 2.8L0 2.8M2.7 2.8Q4 2.8 4 4.4Q4 6 2.7 6L0 6L0 0",
  C: "M4 1.3Q4 0 2.8 0L1.2 0Q0 0 0 1.3L0 4.7Q0 6 1.2 6L2.8 6Q4 6 4 4.7",
  D: "M0 0L2.5 0Q4 0 4 1.5L4 4.5Q4 6 2.5 6L0 6L0 0",
  E: "M4 0L0 0L0 6L4 6M0 3L3.3 3",
  F: "M4 0L0 0L0 6M0 3L3.3 3",
  G: "M4 1.3Q4 0 2.8 0L1.2 0Q0 0 0 1.3L0 4.7Q0 6 1.2 6L2.8 6Q4 6 4 4.7L4 3.2L2.3 3.2",
  H: "M0 0L0 6M4 0L4 6M0 3L4 3",
  I: "M.6 0L3.4 0M2 0L2 6M.6 6L3.4 6",
  J: "M4 0L4 4.7Q4 6 2.8 6L1.2 6Q0 6 0 4.7",
  K: "M0 0L0 6M4 0L0 3.4M1.4 2.3L4 6",
  L: "M0 0L0 6L4 6",
  M: "M0 6L0 0L2 2.8L4 0L4 6",
  N: "M0 6L0 0L4 6L4 0",
  O: "M1.2 0L2.8 0Q4 0 4 1.3L4 4.7Q4 6 2.8 6L1.2 6Q0 6 0 4.7L0 1.3Q0 0 1.2 0",
  P: "M0 6L0 0L2.8 0Q4 0 4 1.6Q4 3.2 2.8 3.2L0 3.2",
  Q: "M1.2 0L2.8 0Q4 0 4 1.3L4 4.7Q4 6 2.8 6L1.2 6Q0 6 0 4.7L0 1.3Q0 0 1.2 0M2.6 4.4L4.2 6.4",
  R: "M0 6L0 0L2.8 0Q4 0 4 1.5Q4 3 2.8 3L0 3M2.2 3L4 6",
  S: "M4 1.2Q4 0 2.8 0L1.2 0Q0 0 0 1.4Q0 2.6 1.2 2.9L2.8 3.1Q4 3.4 4 4.6Q4 6 2.8 6L1.2 6Q0 6 0 4.8",
  T: "M0 0L4 0M2 0L2 6",
  U: "M0 0L0 4.7Q0 6 1.2 6L2.8 6Q4 6 4 4.7L4 0",
  V: "M0 0L2 6L4 0",
  W: "M0 0L.9 6L2 2.6L3.1 6L4 0",
  X: "M0 0L4 6M4 0L0 6",
  Y: "M0 0L2 3L4 0M2 3L2 6",
  Z: "M0 0L4 0L0 6L4 6",
  0: "M1.2 0L2.8 0Q4 0 4 1.3L4 4.7Q4 6 2.8 6L1.2 6Q0 6 0 4.7L0 1.3Q0 0 1.2 0M2 2.7L2 3.3",
  1: "M.6 1.1L2 0L2 6M.6 6L3.4 6",
  2: "M0 1.3Q0 0 1.2 0L2.8 0Q4 0 4 1.4Q4 2.3 3.2 3L0 6L4 6",
  3: "M0 0L4 0L2 2.5Q4 2.5 4 4.2Q4 6 2.6 6L1.2 6Q0 6 0 4.8",
  4: "M2.8 6L2.8 0L0 4.4L4 4.4",
  5: "M4 0L.3 0L0 2.7L2.6 2.7Q4 2.7 4 4.3Q4 6 2.6 6L1.2 6Q0 6 0 4.9",
  6: "M3.3 0L1.6 0Q0 1.2 0 3.6L0 4.6Q0 6 1.2 6L2.8 6Q4 6 4 4.4Q4 2.8 2.8 2.8L0 2.8",
  7: "M0 0L4 0L1.6 6",
  8: "M1.2 0L2.8 0Q3.8 0 3.8 1.4Q3.8 2.8 2.8 2.8L1.2 2.8Q0 2.8 0 4.4Q0 6 1.2 6L2.8 6Q4 6 4 4.4Q4 2.8 2.8 2.8M1.2 2.8Q.2 2.8 .2 1.4Q.2 0 1.2 0",
  9: "M.7 6L2.4 6Q4 4.8 4 2.4L4 1.4Q4 0 2.8 0L1.2 0Q0 0 0 1.6Q0 3.2 1.2 3.2L4 3.2",
  ":": "M2 1.6L2 2.1M2 4.1L2 4.6",
  ".": "M1.8 5.8L2.2 5.8",
  "-": "M1 3.2L3 3.2",
  "/": "M.4 6L3.6 0",
  "%": "M0 6L4 0M.4 .4L.9 .9M3.1 5.1L3.6 5.6",
  "?": "M0 1.3Q0 0 1.2 0L2.8 0Q4 0 4 1.4Q4 2.6 2 3L2 4.1M2 5.6L2 6",
  " ": "",
};

const round = (n) => Math.round(n * 100) / 100;

/* Outline of one character with its box at x, y, w wide and h high. */
function letter(ch, x, y, w, h) {
  let i = 0;
  return (GLYPHS[ch] ?? "").replace(/-?\d*\.?\d+/g, (n) => " " + (i++ % 2 ? round(y + Number(n) * h / 6) : round(x + Number(n) * w / 4)));
}
function words(text, x, y, h, pitch, w = pitch * 0.7) {
  let d = "";
  for (const ch of String(text)) { d += letter(ch, x, y, w, h); x += pitch; }
  return d;
}

/* Seven-segment figures of the margins: a b c d e f g. */
const SEVEN = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "fabc", 8: "abcdefg", 9: "abcdfg" };
const BARS = { a: [0.1, 0, 0.9, 0], b: [1, 0.05, 1, 0.45], c: [1, 0.55, 1, 0.95], d: [0.1, 1, 0.9, 1], e: [0, 0.55, 0, 0.95], f: [0, 0.05, 0, 0.45], g: [0.1, 0.5, 0.9, 0.5] };
function figures(text, x, y, h, pitch, w) {
  let d = "";
  for (const ch of String(text)) {
    for (const s of SEVEN[ch] || "") {
      const [a, b, c, e] = BARS[s];
      d += `M${round(x + a * w)} ${round(y + b * h)}L${round(x + c * w)} ${round(y + e * h)}`;
    }
    x += pitch;
  }
  return d;
}

/* Repeatable noise, so that every visit reads the same strands. */
function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROWS = 48;
const GROUPS = 10;
function strand(seed) {
  const next = dice(seed);
  return Array.from({ length: ROWS }, () => Array.from({ length: GROUPS }, () =>
    Array.from({ length: 3 }, () => "ACGT"[Math.floor(next() * 4)]).join("")));
}

/* Nine films. Two of them hold the same strand: that is the case. Three
   more begin like it, so the first rows alone do not settle it. */
const CASE = strand(4021);
const begin = (rows, seed) => [...CASE.slice(0, rows), ...strand(seed).slice(rows)];
const FILMS = [
  { id: "6058", entry: "HELD", house: "GREYWICK", date: "02.11.2037", strand: begin(9, 11) },
  { id: "1724", entry: "MOVED", house: "HOLMQUAY", date: "19.01.2038", strand: strand(23) },
  { id: "9340", entry: "FOUND", house: "SALTMOOR", date: "27.02.2038", strand: begin(4, 37) },
  { id: "5093", entry: "LOST", house: "SALTMOOR", date: "14.02.2038", strand: CASE },
  { id: "2867", entry: "HELD", house: "BRINEGATE", date: "30.03.2038", strand: strand(53) },
  { id: "8415", entry: "FOUND", house: "SALTMOOR", date: "08.04.2038", strand: begin(21, 61) },
  { id: "4672", entry: "LOST", house: "HOLMQUAY", date: "21.05.2038", strand: strand(79) },
  { id: "7316", entry: "FOUND", house: "SALTMOOR", date: "14.02.2038", strand: CASE },
  { id: "3951", entry: "MOVED", house: "GREYWICK", date: "05.06.2038", strand: strand(97) },
].map((film, i) => {
  const next = dice(900 + i);
  return { ...film, code: "SW" + film.id + Array.from({ length: 14 }, () => Math.floor(next() * 10)).join("") };
});

/* How two strands differ: groups that disagree, and the first such row. */
function compareStrands(a, b) {
  let differ = 0, row = -1;
  a.forEach((groups, r) => groups.forEach((g, c) => {
    if (g === b[r][c]) return;
    differ++;
    if (row < 0) row = r;
  }));
  return { differ, row, same: differ === 0 };
}
