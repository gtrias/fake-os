"use strict";
/* CARLINGA: palette, lettering, metal, icons, textures, faces. Everything is drawn here by code; no DOM.
   The screen is 320 x 200 (places from the game's published source and the 1994 picture). It is kept at
   640 x 400 so that the letters can be finer than the picture, as in the reference frames.
   "lo" is a pixel of 320 x 200; "hi" a pixel of 640 x 400. */
(() => {
  const W = 640, H = 400;
  const hex = (s) => { const n = parseInt(s.slice(1), 16); return (0xff000000 | (n & 255) << 16 | n & 0xff00 | n >> 16) >>> 0; };
  const rgb = (r, g, b) => (0xff000000 | Math.max(0, Math.min(255, b | 0)) << 16 | Math.max(0, Math.min(255, g | 0)) << 8 | Math.max(0, Math.min(255, r | 0))) >>> 0;
  const len = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
  const shade = (c, l) => (0xff000000 | ((c & 0xff00ff) * l >>> 8) & 0xff00ff | ((c & 0xff00) * l >>> 8) & 0xff00) >>> 0;   /* l: 0 to 256 */

  /* Colours of the 1994 picture's own palette (A-). */
  const C = Object.fromEntries(Object.entries({
    black: "#000000", red: "#eb232b", red2: "#cb171f", red3: "#8f0b0f", orange: "#ff7f00", orange2: "#e36f00", orange3: "#933f00", rust: "#ab4f00", ember: "#5b2700",
    green: "#5fa72b", leaf: "#478f27", leaf2: "#337b23", dim: "#377528", unread: "#7fb033", yellow: "#e3df00", white: "#ffffff",
    cell: "#0f2313", cell2: "#0b170b", grid: "#1b471b", box: "#173b1b", box2: "#132f17", rail: "#2f7f23",
    blue0: "#000057", blue1: "#070773", blue2: "#07078f", blue3: "#0b0bab", blue4: "#1b1be3",
    cyan: "#00e3e3", cyan2: "#4fcccc", teal: "#007b7b", violet: "#c763e3", key: "#678f67", key2: "#4f3733", key3: "#6f4f47", key4: "#2f1f1b", face: "#8cb63d",
  }).map(([k, v]) => [k, hex(v)]));
  const METAL = ["#0b0b17", "#131323", "#1b1b2f", "#23233f", "#2f2f4b", "#3b3b5b", "#47476b", "#535377", "#63638b", "#6f6f93", "#8b8baf", "#a3a3c7"].map(hex);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* ---- noise that is the same in every visit ---- */
  const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s = 0) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b;
  };

  /* ---- a picture in memory ---- */
  class Pic {
    constructor(w = W, h = H) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
    rect(x, y, w, h, c) {
      const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h); x = Math.max(0, x); y = Math.max(0, y);
      for (; y < y1; y++) if (x < x1) this.d.fill(c, y * this.w + x, y * this.w + x1);
    }
    lo(x, y, w, h, c) { this.rect(x * 2, y * 2, w * 2, h * 2, c); }
    dot(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    line(x0, y0, x1, y1, c, t = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n - (t - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (t - 1) / 2), t, t, c);
    }
    path(pts, c, t = 1, closed = false) { for (let i = closed ? 0 : 1; i < pts.length; i++) { const a = pts[(i + pts.length - 1) % pts.length], b = pts[i]; this.line(a[0], a[1], b[0], b[1], c, t); } }
    /* Letters. sx and sy stretch them for the big orange words. */
    text(s, x, y, c, { sx = 1, sy = 1, right = false, max = Infinity } = {}) {
      if (right) x -= Math.round(width(s) * sx);
      const end = x + max;
      for (const ch of String(s)) {
        const g = FONT[ch] ?? FONT["?"], w = Math.round(g.w * sx), h = Math.round(g.rows.length * sy);
        if (x + w > end) break;
        for (let j = 0; j < h; j++) { const row = g.rows[Math.floor(j / sy)]; for (let i = 0; i < w; i++) if (row[Math.floor(i / sx)] === "#") this.dot(x + i, y + Math.round(g.top * sy) + j, c); }
        x += Math.round((g.w + g.gap) * sx);
      }
      return x;
    }
    blit(p, x, y) { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = p.d[j * p.w + i]; if (c) this.dot(x + i, y + j, c); } }
    blitLo(p, x, y) { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = p.d[j * p.w + i]; if (c) this.lo(x + i, y + j, 1, 1, c); } }
  }

  /* ---- lettering: our own, wide, two pixels in the uprights and one in the bars ---- */
  const FONT = {};
  const glyphs = (top, list) => { for (const [ch, art] of Object.entries(list)) { const rows = art.split("/"); FONT[ch] = { top, rows, w: rows[0].length, gap: ch >= "A" && ch <= "Z" ? 2 : 1 }; } };
  glyphs(0, {
    A: "..####./.##..##/##...##/##...##/#######/##...##/##...##", B: "######./##...##/##...##/######./##...##/##...##/######.", C: ".######/##...../##...../##...../##...../##...../.######",
    D: "#####../##..##./##...##/##...##/##...##/##..##./#####..", E: "#######/##...../##...../#####../##...../##...../#######", F: "#######/##...../##...../#####../##...../##...../##.....",
    G: ".######/##...../##...../##..###/##...##/##...##/.######", H: "##...##/##...##/##...##/#######/##...##/##...##/##...##", I: "##/##/##/##/##/##/##", J: "....##/....##/....##/....##/##..##/##..##/.####.",
    K: "##...##/##..##./##.##../####.../##.##../##..##./##...##", L: "##..../##..../##..../##..../##..../##..../######", M: "##....##/###..###/########/##.##.##/##....##/##....##/##....##",
    N: "##...##/###..##/####.##/##.####/##..###/##...##/##...##", O: ".#####./##...##/##...##/##...##/##...##/##...##/.#####.", P: "######./##...##/##...##/######./##...../##...../##.....",
    Q: ".#####./##...##/##...##/##...##/##.#.##/##..##./.###.##", R: "######./##...##/##...##/######./##.##../##..##./##...##", S: ".######/##...../##...../.#####./.....##/.....##/######.",
    T: "######/..##../..##../..##../..##../..##../..##..", U: "##...##/##...##/##...##/##...##/##...##/##...##/.#####.", V: "##...##/##...##/##...##/##...##/.##.##./..###../...#...",
    W: "##....##/##....##/##....##/##.##.##/########/###..###/##....##", X: "##...##/.##.##./..###../..###../..###../.##.##./##...##", Y: "##..##/##..##/##..##/.####./..##../..##../..##..",
    Z: "#######/....##./...##../..##.../.##..../##...../#######",
    b: "##..../##..../#####./##..##/##..##/##..##/#####.", d: "....##/....##/.#####/##..##/##..##/##..##/.#####", f: "..###/.##../#####/.##../.##../.##../.##..", h: "##..../##..../#####./##..##/##..##/##..##/##..##",
    i: "##/../##/##/##/##/##", j: ".##/.../.##/.##/.##/.##/.##/.##/##.", k: "##..../##..../##..##/##.##./####../##.##./##..##", l: "##/##/##/##/##/##/##", t: ".##../.##../#####/.##../.##../.##../..###",
    0: ".####./##..##/##..##/##..##/##..##/##..##/.####.", 1: ".##./###./.##./.##./.##./.##./####", 2: "#####./....##/....##/.####./##..../##..../######", 3: "#####./....##/....##/.####./....##/....##/#####.",
    4: "##..##/##..##/##..##/######/....##/....##/....##", 5: "######/##..../##..../#####./....##/....##/#####.", 6: ".####./##..../##..../#####./##..##/##..##/.####.", 7: "######/....##/...##./..##../..##../..##../..##..",
    8: ".####./##..##/##..##/.####./##..##/##..##/.####.", 9: ".####./##..##/##..##/.#####/....##/....##/.####.",
    "'": "##/##/.#", '"': "##.##/##.##", "!": "##/##/##/##/##/../##", "?": "#####./....##/....##/..###./..##../....../..##..", "[": "####/##../##../##../##../##../####", "]": "####/..##/..##/..##/..##/..##/####",
    "(": "..##/.##./##../##../##../.##./..##", ")": "##../.##./..##/..##/..##/.##./##..", "/": "....##/....##/...##./..##../.##.../##..../##....", "%": "##..##/##..##/...##./..##../.##.../##..##/##..##", "#": ".##.##./#######/.##.##./.##.##./.##.##./#######/.##.##.",
  });
  glyphs(2, {
    a: ".####./....##/.#####/##..##/.#####", c: ".#####/##..../##..../##..../.#####", e: ".####./##..##/######/##..../.#####", g: ".#####/##..##/##..##/##..##/.#####/....##/#####.", m: "#######./##.##.##/##.##.##/##.##.##/##.##.##",
    n: "#####./##..##/##..##/##..##/##..##", o: ".####./##..##/##..##/##..##/.####.", p: "#####./##..##/##..##/##..##/#####./##..../##....", q: ".#####/##..##/##..##/##..##/.#####/....##/....##", r: "##.##/###../##.../##.../##...",
    s: ".#####/##..../.####./....##/#####.", u: "##..##/##..##/##..##/##..##/.#####", v: "##..##/##..##/##..##/.####./..##..", w: "##.##.##/##.##.##/##.##.##/########/.##..##.", x: "##..##/.####./..##../.####./##..##",
    y: "##..##/##..##/##..##/##..##/.#####/....##/#####.", z: "######/...##./..##../.##.../######", ":": "##/../../../##", ";": "##/../../../##/.#", "=": "######/....../######", "+": "..##../..##../######/..##../..##..", ">": "##.../.##../..##./.##../##...", "<": "...##/..##./.##../..##./...##",
  });
  glyphs(3, { "-": "#####/#####", " ": "..../...." }); glyphs(5, { ".": "##/##", ",": "##/##/#.", _: "....../######" });
  const width = (s) => { let w = 0; for (const ch of String(s)) { const g = FONT[ch] ?? FONT["?"]; w += g.w + g.gap; } return w; };
  const wrap = (s, max) => {
    const out = [];
    for (const para of s.split("\n")) { let line = ""; for (const word of para.split(" ")) { const next = line ? line + " " + word : word; if (width(next) > max && line) { out.push(line); line = word; } else line = next; } out.push(line); }
    return out;
  };

  /* ---- places, in lo pixels ---- */
  const AT = {                                     /* B = source code, A- = traced on the 1994 picture */
    bio: { x: 5, y: 1, w: 131, h: 16 },            /* B */
    eye: { x: 142, y: 1, w: 18, h: 23 }, pose: { x: 162, y: 1, w: 24, h: 23 },      /* A- */
    bars: { x: 188, y: 1, w: 118, h: 7, y2: 12, step: 5, n: 23 },                   /* B, step and count A- */
    view: { x: 28, y: 24, w: 268, h: 108 },        /* B */
    icons: { left: 5, right: 301, ys: [25, 47, 70, 93, 116], w: 14, h: 13 },        /* A- */
    line: { x: 87, y: 139, w: 146, h: 7 }, inv: { x: 87, y: 147, w: 146, h: 47 },   /* B */
    left: { x: 8, y: 139, w: 74, h: 58 }, right: { x: 237, y: 139, w: 74, h: 58 },  /* B */
    fn: { left: 1, right: 315, ys: [139, 150, 161, 172, 183], w: 3, h: 8 },         /* B */
    tabs: { xs: [89, 113, 137, 210], y: 195, w: 20, h: 5 },                         /* A- */
  };
  /* The window is not a rectangle: the metal steps in at four corners (A-, traced). */
  const viewSpan = (y) => {
    if (y < 25 || y > 131) return null;
    const x0 = y < 27 ? 130 : y < 31 ? 63 : y < 108 ? 28 : y < 123 ? 32 : 42;
    return [x0, y < 40 ? 292 : y < 50 ? 296 : y < 61 ? 294 : y < 67 ? 293 : y < 76 ? 291 : y < 81 ? 296 : y < 85 ? 294 : 296];
  };

  const made = {};                                 /* pictures that are drawn once */
  /* ---- metal ---- */
  function metal() {
    if (made.metal) return made.metal;
    const p = new Pic(), t = new Float32Array(320 * 200);
    const plate = (x, y, w, h, tone, dir, seed, lit = 0) => {
      for (let j = Math.max(0, y); j < Math.min(200, y + h); j++) for (let i = Math.max(0, x); i < Math.min(320, x + w); i++) {
        const [a, b] = dir === "v" ? [i / 1.4, j / 9] : [i / 9, j / 1.4], n = noise(a, b, seed) * .55 + noise(a * 3, b * 2, seed + 9) * .3 + (hash(i / (dir === "v" ? 1 : 5) | 0, j / (dir === "v" ? 5 : 1) | 0, seed + 5) > .88 ? .34 : .1);
        t[j * 320 + i] = tone + (n - .56) * 7.4;
        if (lit && (dir === "v" ? i === x : j === y)) t[j * 320 + i] = lit + (n - .5) * 6;
        if (lit && (dir === "v" ? i === x + w - 1 : j === y + h - 1)) t[j * 320 + i] = 2 + n * 2;
      }
    };
    plate(0, 0, 320, 200, 4.4, "h", 1); plate(0, 0, 5, 200, 4.4, "v", 2); plate(315, 0, 5, 200, 4.4, "v", 3);
    plate(136, 1, 6, 24, 6, "v", 5, 9); plate(0, 17, 141, 5, 4.6, "h", 6); plate(22, 20, 118, 2, 8, "h", 7); plate(187, 8, 119, 4, 7.4, "h", 8, 8); plate(186, 19, 120, 6, 7, "h", 9, 6);
    plate(306, 19, 14, 5, 5, "h", 10); plate(62, 22, 68, 5, 5.4, "h", 11, 7); plate(22, 22, 41, 9, 5.6, "h", 12, 7);
    plate(20, 24, 8, 110, 4.8, "v", 13); plate(25, 27, 3, 82, 8, "v", 14); plate(292, 25, 8, 108, 4.4, "v", 15); plate(292, 40, 4, 45, 6.6, "v", 16); plate(296, 40, 2, 93, 3, "v", 17);
    plate(23, 107, 9, 25, 3.2, "h", 18); plate(28, 123, 14, 10, 3.4, "h", 19); plate(0, 132, 320, 7, 6.2, "h", 20, 8); plate(0, 137, 320, 2, 5, "h", 21); plate(0, 138, 320, 1, 3.2, "h", 22);
    plate(82, 134, 5, 66, 7, "v", 23, 9); plate(233, 134, 4, 66, 6.4, "v", 24, 9); plate(5, 139, 3, 61, 6, "v", 25, 8); plate(311, 139, 3, 61, 6, "v", 26, 8); plate(0, 197, 87, 3, 4.6, "h", 27); plate(236, 197, 84, 3, 4.6, "h", 28);
    plate(87, 194, 147, 6, 5.6, "h", 29, 7); plate(87, 146, 146, 1, 6.6, "h", 30);
    const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < 320 && y < 200) t[y * 320 + x] = v; };
    const cut = (x, y, w, h) => { for (let i = -1; i <= w; i++) { set(x + i, y - 1, i % 7 < 4 ? 9 : 7); set(x + i, y + h, 2.4); } for (let j = 0; j < h; j++) { set(x - 1, y + j, 8.4); set(x + w, y + j, 3); } };
    /* Lit and dark edges round the window, step by step. */
    for (let y = 25; y < 132; y++) { const [a, b] = viewSpan(y); set(a - 1, y, y < 108 ? 8 : 6.6); set(a - 2, y, 7); set(b, y, 5); set(b + 1, y, 2.2); }
    for (let x = 28; x < 296; x++) { const top = x < 63 ? 30 : x < 130 ? 26 : 24; set(x, top, 2 + noise(x / 3, 1, 4) * 2); if (x < 130) set(x, top - 1, 7 + noise(x / 5, 2, 4) * 4); set(x, 132, 3); }
    for (let x = 32; x < 42; x++) set(x, 123, 7); for (let x = 28; x < 32; x++) set(x, 108, 7);
    cut(AT.bio.x, AT.bio.y, AT.bio.w, AT.bio.h); cut(142, 1, 44, 23); cut(188, 1, 118, 7); cut(188, 12, 118, 7); cut(307, 1, 8, 20);
    cut(AT.left.x, AT.left.y, AT.left.w, AT.left.h); cut(AT.right.x, AT.right.y, AT.right.w, AT.right.h); cut(87, 139, 146, 55);
    for (let y = 0; y < 200; y++) for (let x = 0; x < 320; x++) p.lo(x, y, 1, 1, METAL[Math.max(0, Math.min(11, Math.round(t[y * 320 + x])))]);
    /* Wells behind the icons, with loose wires. */
    const wires = ["#23233f", "#132f17", "#2b0b3b", "#3b3b5b", "#173b1b", "#3b3b3b"].map(hex);
    for (const x0 of [3, 299]) for (let y = 26; y < 136; y++) for (let x = x0; x < x0 + 18; x++) {
      if (hash(x >> 1, y >> 4, 31) > .9 || x === x0 || x === x0 + 17) continue;
      let c = C.black; const v = hash(x, y / 13 | 0, 33), h = hash(y, x0, 34);
      if (v > .8) c = wires[Math.floor(hash(x, y / 7 | 0, 35) * 6)]; if (h > .86) c = wires[Math.floor(hash(x / 5 | 0, y, 36) * 6)];
      p.lo(x, y, 1, 1, c);
    }
    /* Panels: scope, boxes, bars, displays. */
    const { bio } = AT;
    for (let y = 0; y < bio.h; y++) for (let x = 0; x < bio.w; x++) {
      const px = bio.x + x, py = bio.y + y, line = (px - 6) % 5 === 0 || py === 4 || py === 8 || py === 12 || py === 16;
      const lum = Math.max(0, Math.min(4, 3.9 * (y / 15) * (1 - Math.abs(x - 72) / 150) + (x > 20 ? .6 : 0) + (BAYER[(px & 3) + (py & 3) * 4] / 16 - .5) * .7));
      p.lo(px, py, 1, 1, line ? (px + py & 1 ? C.box : C.box2) : [C.blue0, C.blue1, C.blue2, C.blue3, C.blue4][Math.round(lum)]);
    }
    for (const b of [AT.eye, AT.pose]) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) p.lo(b.x + x, b.y + y, 1, 1, (y * .9 + (BAYER[(x & 3) + (y & 3) * 4] - 8) * .7) > 11 ? (x + y & 1 ? C.box2 : hex("#0f2b13")) : (x + y & 1 ? C.box : hex("#1b471b")));
    for (let y = 1; y < 24; y++) { p.lo(155, y, 1, 1, METAL[y < 12 ? 10 : 7]); p.lo(160, y, 2, 1, METAL[y % 9 < 5 ? 8 : 6]); }
    for (const y of [7, 15]) for (let x = 142; x < 148; x++) p.lo(x, y, 1, 1, METAL[6 + (x - 142)]);
    p.lo(162, 7, 24, 1, C.rail); p.lo(162, 15, 24, 1, C.rail); p.lo(169, 1, 1, 7, C.rail); p.lo(177, 1, 2, 7, C.rail);
    for (const y0 of [AT.bars.y, AT.bars.y2]) for (let y = 0; y < 7; y++) for (let x = 0; x < 118; x++) p.lo(188 + x, y0 + y, 1, 1, [C.blue0, C.blue1, C.blue1, C.blue2, C.blue2, C.blue2, C.blue3][Math.min(6, y + (x + y & 3 ? 0 : 1))]);
    p.lo(307, 1, 8, 20, C.box);
    display(p, AT.left.x); display(p, AT.right.x);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 146; x++) p.lo(87 + x, 139 + y, 1, 1, (BAYER[(x & 3) + (y & 3) * 4] / 16 - .5) * .5 + (1 - x / 190) * (1 - Math.abs(y - 1.5) / 7) > .36 ? C.cell : C.cell2);
    for (let y = 0; y < 47; y++) for (let x = 0; x < 146; x++) {
      const line = (x - 7) % 8 === 0 || x === 0 || x === 145 || [0, 9, 16, 24, 32, 39, 46].includes(y), f = 1.25 - x / 146 - y / 120 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - .5) * .6;
      p.lo(87 + x, 147 + y, 1, 1, line ? C.grid : f > .75 ? hex("#172f17") : f > .1 ? C.cell : C.cell2);
    }
    return made.metal = p;
  }
  /* Black grid over dark green, fading to the right (A-). */
  function display(p, x0) {
    const ink = ["#0b0b0b", "#0b170b", "#0f1b0f", "#0f2313", "#132b17"].map(hex);
    for (let y = 0; y < 58; y++) for (let x = 0; x < 74; x++) {
      const line = x % 4 === 3 || y % 4 === 0, f = 3.6 - x / 20 - y / 34 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - .5) * 1.3;
      p.lo(x0 + x, 139 + y, 1, 1, line || x > 70 ? C.black : ink[Math.max(0, Math.min(4, Math.round(f)))]);
    }
  }

  /* ---- chevrons: red, orange, green (A-) ---- */
  const CHEV = ["3321.", "13321", ".1332", "13321", "3321."];
  const TONES = [[C.red3, C.red2, C.red], [C.orange3, C.orange2, C.orange], [hex("#1b471b"), C.leaf2, C.leaf]];
  function chevrons(p, x, y, n) { for (let k = 0; k < n; k++) { const t = TONES[k < 8 ? 0 : k < 16 ? 1 : 2]; CHEV.forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] >= "1") p.lo(x + k * 5 + i, y + j, 1, 1, t[row[i] - 1]); }); } }

  /* ---- icons at the sides: our own signs ---- */
  const ICONS = {
    vitals: ["violet", "...........", "...#.......", "...#.......", "...#..#....", ".#.#..#..#.", ".#.#..#..#.", ".#.#.##..#.", ".#.#.##.##.", ".########.."],
    wide: ["#7373a3", "###.....###", "#.........#", "#..#...#..#", "....#.#....", ".....#.....", "....#.#....", "#..#...#..#", "#.........#", "###.....###"],
    rear: ["#2fabab", "...........", "...#####...", "..##...##..", ".......##..", ".......##..", ".#....##...", ".########..", ".#....#....", "..........."],
    lamp: ["#cf9b00", ".....#.....", ".#.......#.", "...#####...", "..#.....#..", "#.#.....#.#", "..##...##..", "....###....", "....###....", ".....#....."],
    shield: ["green", "....###....", "..##...##..", ".#...#...#.", ".#..###..#.", ".#.#####.#.", ".#..###..#.", ".#...#...#.", "..##...##..", "....###...."],
    night: ["#b7231f", "...###.....", "..###......", ".###.....#.", ".###.......", ".###...#...", ".###.......", ".####...##.", "..#######..", "....###...."],
    compass: ["green", "....###....", "..##.r.##..", ".#...r...#.", ".#..rr...#.", "#...###...#", ".#...##..#.", ".#...#...#.", "..##.#.##..", "....###...."],
    reader: ["#8b8b8b", "...........", "###########", "##.......##", "#.##...##.#", "#...###...#", "#.........#", "#.........#", "###########", "..........."],
    skates: ["#3b3bdf", "...........", ".#...#.....", "..#...#....", "...#...#...", "....#...#..", "...#...#...", "..#...#....", ".#...#.....", "..........."],
    spring: ["#cf6700", "..#######..", ".#.........", "..#######..", ".........#.", "..#######..", ".#.........", "..#######..", ".........#.", "..#######.."],
  };
  const plateHex = ["#2b2b2b", "#3b3b3b", "#4b4b4b", "#5b5b5b", "#171717"].map(hex);
  function icon(p, name, x, y, state) {             /* state: none, off, on */
    if (state === "none") {                         /* a socket: dark, round, four pins and a yellow point */
      for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) {
        const r = Math.max(Math.abs(i - 6.5), Math.abs(j - 6.5), (Math.abs(i - 6.5) + Math.abs(j - 6.5)) * .74); if (r > 7) continue;
        p.lo(x + i, y + j, 1, 1, r > 6 ? METAL[2] : r > 5 ? METAL[3] : r > 4 && (i + j & 1) ? METAL[7] : r < 1.6 ? METAL[6] : METAL[1]);
      }
      p.lo(x + 6, y + 6, 1, 2, hex("#cf9b00")); return;
    }
    p.lo(x - 1, y, 15, 14, plateHex[4]); p.lo(x, y, 14, 12, plateHex[state === "on" ? 2 : 0]); p.lo(x, y, 14, 1, plateHex[state === "on" ? 3 : 1]); p.lo(x + 13, y, 1, 12, plateHex[state === "on" ? 3 : 1]);
    const [ink, ...rows] = ICONS[name], c = ink[0] === "#" ? hex(ink) : C[ink], bright = state === "on" ? c : shade(c, 168);
    rows.forEach((r, j) => { for (let i = 0; i < 11; i++) if (r[i] !== ".") p.lo(x + 1 + i, y + 2 + j, 1, 1, r[i] === "r" ? (state === "on" ? C.red : C.red2) : bright); });
  }

  /* ---- the small figure: standing, crouching, lying ---- */
  function figure(p, x, y, pose, hurt) {
    const tones = (hurt ? ["#4b0b0b", "#8f0b0f", "#cb171f", "#eb232b"] : ["#5b2f00", "#773300", "#ab4f00", "#e36f00"]).map(hex);
    const bones = {
      stand: [[12, 3, 12, 4, 2.1], [12, 7, 12, 13, 2.7], [10, 7, 6, 12, 1.2], [6, 12, 5, 15, 1], [14, 7, 18, 12, 1.2], [18, 12, 19, 15, 1], [11, 14, 9, 19, 1.6], [9, 19, 8, 23, 1.2], [13, 14, 15, 19, 1.6], [15, 19, 16, 23, 1.2]],
      crouch: [[13, 9, 13, 10, 2.1], [12, 13, 11, 17, 2.7], [12, 13, 17, 16, 1.2], [17, 16, 19, 15, 1], [11, 18, 17, 18, 1.6], [17, 18, 15, 22, 1.3], [10, 18, 12, 22, 1.5], [10, 22, 6, 22, 1]],
      lie: [[19, 19, 19, 20, 2], [15, 20, 9, 21, 2.2], [15, 20, 18, 22, 1.1], [9, 21, 3, 22, 1.4], [9, 20, 3, 21, 1.2]],
    }[pose];
    for (let j = 0; j < 23; j++) for (let i = 0; i < 24; i++) {
      let best = 0;
      for (const [x0, y0, x1, y1, r] of bones) {
        const dx = x1 - x0, dy = y1 - y0, u = Math.max(0, Math.min(1, ((i - x0) * dx + (j - y0) * dy) / (dx * dx + dy * dy))), ex = i - x0 - dx * u, ey = j - y0 - dy * u, d = len(ex, ey);
        if (d <= r) best = Math.max(best, 1.3 + 2.4 * (1 - d / r) - (ex + ey) * .3);
      }
      if (best) p.lo(x + i, y + j, 1, 1, tones[Math.max(0, Math.min(3, Math.round(best) - 1))]);
    }
  }
  const BALL = [".343.", "34443", "24442", "12321", ".111."], BT = ["#3b1b00", "#773300", "#ab4f00", "#ff7f00"].map(hex);
  const ball = (p, x, y) => BALL.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] !== ".") p.lo(x + i, y + j, 1, 1, BT[r[i] - 1]); });

  /* ---- drawings of the things, orange on the display ---- */
  const THINGS = {                                  /* outlines on a 120 x 44 field */
    hook: [[[4, 26], [88, 26], [102, 22], [110, 12], [106, 4], [96, 3]], [[4, 32], [90, 32], [108, 27], [117, 12], [112, 1], [98, -2], [96, 3]], [[4, 26], [4, 32]], [[30, 26], [30, 32]], [[58, 26], [58, 32]]],
    arc: [[[10, 10], [72, 10], [80, 4], [96, 4], [102, 12], [102, 20], [58, 20], [54, 40], [38, 40], [42, 20], [10, 20], [10, 10]], [[20, 10], [20, 20]], [[30, 10], [30, 20]], [[84, 4], [84, 20]], [[104, 8], [112, 4]], [[104, 16], [112, 20]], [[104, 12], [114, 12]]],
    lamp: [[[20, 12], [70, 12], [84, 2], [96, 2], [96, 34], [84, 34], [70, 24], [20, 24], [20, 12]], [[84, 2], [84, 34]], [[36, 8], [50, 8], [50, 12]], [[104, 8], [116, 2]], [[104, 18], [118, 18]], [[104, 28], [116, 34]]],
    shield: [[[60, 0], [86, 10], [86, 30], [60, 42], [34, 30], [34, 10], [60, 0]], [[60, 8], [76, 15], [76, 27], [60, 34], [44, 27], [44, 15], [60, 8]]],
    vitals: [[[22, 6], [98, 6], [98, 36], [22, 36], [22, 6]], [[28, 22], [44, 22], [50, 12], [58, 32], [64, 18], [70, 22], [92, 22]]],
    flare: [[[20, 16], [84, 16], [84, 26], [20, 26], [20, 16]], [[30, 16], [30, 26]], [[88, 21], [98, 21]], [[90, 14], [100, 6]], [[90, 28], [100, 36]], [[104, 21], [114, 21]]],
    balm: [[[34, 6], [86, 6], [92, 12], [92, 32], [86, 38], [34, 38], [28, 32], [28, 12], [34, 6]], [[60, 13], [70, 22], [60, 31], [50, 22], [60, 13]]],
    brisk: [[[34, 6], [86, 6], [92, 12], [92, 32], [86, 38], [34, 38], [28, 32], [28, 12], [34, 6]], [[64, 10], [52, 24], [66, 22], [56, 34]]],
    cell: [[[44, 2], [76, 2], [76, 40], [44, 40], [44, 2]], [[52, 2], [52, -2], [68, -2], [68, 2]], [[44, 14], [76, 14]], [[52, 26], [68, 26]], [[60, 20], [60, 32]]],
    log: [[[34, 2], [86, 2], [86, 40], [34, 40], [34, 2]], [[42, 10], [78, 10]], [[42, 18], [78, 18]], [[42, 26], [64, 26]]],
    tender: [[[60, 0], [82, 8], [88, 22], [60, 30], [32, 22], [38, 8], [60, 0]], [[44, 14], [76, 14]], [[40, 26], [28, 40], [34, 44]], [[80, 26], [92, 40], [86, 44]], [[60, 30], [60, 42]]],
  };
  function thing(p, name, x, y, c = [C.ember, C.rust, C.orange]) { for (const [t, k] of [[6, 0], [4, 1], [2, 2]]) for (const l of THINGS[name]) p.path(l.map(([a, b]) => [x + a, y + b]), c[k], t); }

  /* ---- textures, 64 x 64 ---- */
  const T = 64, tex = {};
  const paint = (name, f) => { const d = new Uint32Array(T * T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const c = f(x, y); d[y * T + x] = c === 0 ? 0 : rgb(...c); } tex[name] = d; };
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), grain = (x, y, s, a = .16) => 1 - a / 2 + a * hash(x, y, s);
  const bevel = (x, y, w, h) => (y % h === 0 || x % w === 0 ? .55 : y % h === 1 || x % w === 1 ? 1.35 : y % h === h - 1 || x % w === w - 1 ? .72 : 1);
  paint("navy", (x, y) => { const big = hash(x >> 4, y >> 4, 40) > .55, rust = noise(x / 5, y / 9, 41) > .74; const c = mul([54, 48, 88], bevel(x, y, big ? 16 : 8, big ? 16 : 8) * grain(x, y, 42)); return rust ? mix(c, [92, 48, 30], .45) : c; });
  paint("teal", (x, y) => { const rib = y % 32 < 3 || y > 60 ? .6 : y % 32 === 3 ? 1.45 : 1, seam = x % 32 < 2 ? .5 : x % 32 === 2 ? 1.3 : 1; return mul([4, 118, 116], rib * seam * grain(x, y, 43) * (noise(x / 9, y / 3, 44) * .3 + .8)); });
  paint("rack", (x, y) => { if (y % 16 < 2) return mul([150, 146, 140], y % 16 ? .7 : 1.1); const box = hash(x >> 3, y >> 4, 45); return y % 16 > 5 && box > .35 && x % 8 ? mul([[82, 70, 46], [40, 74, 70], [88, 50, 34]][box * 7 % 3 | 0], bevel(x, y % 16 - 5, 8, 11) * grain(x, y, 46)) : [16, 22, 26]; });
  paint("steel", (x, y) => mul([96, 92, 100], bevel(x, y, 32, 21) * grain(x, y, 47) * (x % 32 > 5 && x % 32 < 26 && y % 21 > 6 && y % 21 < 15 && y % 3 === 0 ? .6 : 1)));
  paint("booth", (x, y) => { const lit = hash(x >> 2, y >> 2, 48); return y > 12 && y < 34 && x % 16 > 2 ? (lit > .8 ? [60, 220, 210] : lit > .7 ? [230, 120, 30] : [12, 20, 40]) : mul([70, 62, 96], bevel(x, y, 16, 32) * grain(x, y, 49)); });
  paint("brick", (x, y) => mul([112, 84, 72], bevel(x + (y >> 3 & 1) * 8, y, 16, 8) * grain(x, y, 50) * (noise(x / 8, y / 8, 51) * .5 + .75)));
  paint("glass", (x, y) => (y < 6 || y > 40 || x % 32 < 3 ? mul([84, 84, 116], bevel(x, y, 32, 40) * grain(x, y, 52)) : hash(x, y, 53) > .985 ? [220, 220, 240] : [4, 4, 14]));
  paint("floorTeal", (x, y) => mul([2, 88, 88], bevel(x, y, 32, 32) * grain(x, y, 54, .3) * (noise(x / 6, y / 2, 55) * .5 + .7)));
  paint("floorLight", (x, y) => (x < 4 || y < 4 || x > 59 || y > 59 ? [2, 70, 72] : mix([0, 235, 235], [150, 255, 255], hash(x >> 1, y, 53) > .62 ? 1 : 0)));
  paint("floorDark", (x, y) => mul([58, 56, 72], bevel(x, y, 16, 16) * grain(x, y, 56, .3) * (noise(x / 7, y / 7, 57) * .6 + .6)));
  paint("path", (x, y) => mul([96, 90, 84], bevel(x + (y >> 4 & 1) * 16, y, 32, 16) * grain(x, y, 58, .3)));
  paint("soil", (x, y) => (x < 3 || y < 3 || x > 60 || y > 60 ? mul([110, 104, 104], grain(x, y, 59)) : mul([66, 42, 26], noise(x / 3, y / 3, 60) * .9 + .45)));
  paint("top", (x, y) => mul([44, 42, 64], bevel(x, y, 32, 32) * grain(x, y, 61)));
  paint("panelLight", (x, y) => { if (x < 5 || y < 5 || x > 58 || y > 58) return mul([44, 42, 64], bevel(x, y, 32, 32)); const d = len(x - 32, y - 32) / 40, k = Math.max(0, 1 - d + (hash(x, y, 62) - .5) * .25); return mix([54, 54, 230], [225, 225, 255], k * k); });
  paint("door", (x, y) => {                          /* ribbed green door, a sprout on it, an amber and blue lock */
    if (x > 52 && x < 60 && y > 24 && y < 42) return y < 32 ? [230, 130, 20] : [30, 40, 190];
    const stem = Math.abs(x - 28) < 2 && y > 18 && y < 40, leaf = (cx, cy, k) => { const u = (x - cx) * .8 + (y - cy) * .6 * k, v = (y - cy) * .8 - (x - cx) * .6 * k; return len(u / 8, v / 3.2) < 1; }, leafL = leaf(21, 19, 1), leafR = leaf(35, 14, -1);
    if (stem || leafL || leafR) return [170, 186, 158];
    return mul([72, 112, 66], (x % 6 < 2 ? .72 : 1.05) * (y < 3 || y > 60 || x < 3 || x > 60 ? .6 : 1) * (y > 46 && y < 49 ? .6 : 1) * grain(x, y, 63));
  });
  paint("hatch", (x, y) => { if (y > 27 && x > 5 && x < 58 && y < 62) return 0; const edge = y > 23 && x > 1 && x < 62; return edge ? ((x + y) % 10 < 5 ? [212, 164, 10] : [24, 20, 16]) : mul([96, 92, 100], bevel(x, y, 32, 12) * grain(x, y, 64)); });
  const lit = (inner) => (x, y) => { const base = mul([64, 58, 92], bevel(x, y, 32, 32) * grain(x, y, 65)); if (x < 7 || x > 56 || y < 11 || y > 49) return base; if (x < 10 || x > 53 || y < 14 || y > 46) return mul([128, 126, 150], x < 10 || y < 14 ? 1.2 : .7); return inner(x - 10, y - 14); };   /* inner is 44 x 33 */
  paint("bus", lit((x, y) => { const c = x % 11, r = y % 11; return c === 0 || r === 0 ? [20, 40, 20] : Math.abs(r - 5) < 1 && hash(x / 11 | 0, y / 11 | 0, 66) > .4 || Math.abs(c - 5) < 1 && hash(x / 11 | 0, y / 11 | 0, 67) > .4 ? [255, 140, 0] : [10, 24, 12]; }));
  paint("console", lit((x, y) => (y > 24 ? (x % 6 < 4 && y % 4 < 3 ? [150, 40, 30] : [30, 20, 20]) : x % 15 < 2 ? [20, 30, 60] : y % 4 < 2 ? [70, 190, 200] : [10, 30, 60])));
  paint("jack", lit((x, y) => { const r = len(x - 22, y - 16); return r < 4 ? [250, 250, 250] : r < 6 ? [20, 20, 30] : r < 13 && (r | 0) % 3 === 0 ? [255, 127, 0] : Math.abs(x - 22) < 1 || Math.abs(y - 16) < 1 ? [0, 150, 150] : [6, 6, 14]; }));
  paint("charge", lit((x, y) => { const bolt = Math.abs(x - 22 - (y < 16 ? 8 - y / 2 : 8 - y / 2 + 2)) < 4; return bolt ? [120, 240, 90] : (y % 6 < 1 ? [20, 60, 90] : [6, 20, 40]); }));
  paint("locker", (x, y) => { const c = x % 32; return c < 2 || y < 3 || y > 60 ? [30, 28, 44] : mul([92, 92, 124], (y > 8 && y < 20 && y % 3 === 0 && c > 7 && c < 25 ? .5 : 1) * (c > 24 && y > 30 && y < 38 ? .4 : 1) * grain(x, y, 68)); });
  paint("lockerOpen", (x, y) => { const c = x % 32; return c < 2 || y < 3 || y > 60 ? [30, 28, 44] : x > 31 ? tex.locker && [92, 92, 124].map((v) => v * grain(x, y, 68)) : y % 20 === 0 ? [110, 110, 130] : [8, 8, 14]; });
  paint("bunk", (x, y) => (y < 22 || y > 58 ? mul([54, 48, 88], bevel(x, y, 16, 16) * grain(x, y, 42)) : y < 30 ? [18, 18, 28] : y < 42 ? mul(x < 16 ? [200, 196, 190] : [40, 110, 120], grain(x, y, 69) * (1.1 - (y - 30) / 30)) : mul([90, 88, 110], y < 45 ? 1.2 : .7)));
  const sign = (name, word, arrow) => {
    const p = new Pic(64, 24); p.text(word, 32 - (width(word) >> 1), 6, C.white);
    paint(name, (x, y) => { const base = mul([4, 118, 116], (y % 32 < 3 || y > 60 ? .6 : 1) * grain(x, y, 43)); if (y < 18 || y > 41 || x < 2 || x > 61) return base; if (p.d[(y - 18) * 64 + x]) return [235, 235, 220]; if (y > 36 && y < 40 && (arrow === "l" ? x > 6 && x < 6 + (y - 34) * 3 : x < 57 && x > 57 - (y - 34) * 3)) return [255, 140, 0]; return [18, 26, 60]; });
  };
  sign("signWorkshop", "WORKS", "l"); sign("signGarden", "GARDEN", "l"); sign("signStore", "STORE", "l"); sign("signBooth", "BOOTH", "l"); sign("signBerth", "BERTH", "l");

  /* ---- sprites: Pic with holes ---- */
  const sprite = {};
  const draw = (name, w, h, f) => { const p = new Pic(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); p.d[y * w + x] = c ? rgb(...c) : 0; } sprite[name] = p; };
  const solid = (name, list) => draw(name, 32, 32, (x, y) => { let out = 0; for (const [cx, cy, rx, ry, c] of list) { const u = (x - cx) / rx, v = (y - cy) / ry, r = u * u + v * v; if (r <= 1) out = mul(c, .55 + .75 * Math.max(0, Math.sqrt(1 - r) * .6 - u * .35 - v * .45) + hash(x, y, 70) * .1); } return out; });
  solid("lamp", [[16, 25, 13, 4, [120, 120, 130]], [24, 25, 5, 5, [240, 210, 90]], [9, 21, 4, 2, [90, 90, 100]]]);
  solid("arc", [[15, 23, 13, 4, [120, 110, 90]], [10, 28, 3, 4, [70, 60, 50]], [26, 22, 4, 4, [90, 210, 230]]]);
  solid("shield", [[16, 23, 10, 8, [70, 130, 60]], [16, 23, 5, 4, [150, 220, 90]]]);
  solid("vitals", [[16, 25, 11, 6, [100, 100, 110]], [16, 24, 7, 3, [180, 90, 210]]]);
  solid("flare", [[12, 28, 10, 2.4, [190, 50, 40]], [15, 25, 10, 2.4, [200, 60, 40]], [25, 25, 3, 3, [255, 200, 90]]]);
  solid("balm", [[16, 27, 9, 4, [190, 190, 180]], [16, 27, 4, 2.2, [80, 160, 90]]]);
  solid("brisk", [[16, 27, 9, 4, [190, 190, 180]], [16, 27, 4, 2.2, [60, 90, 220]]]);
  solid("cell", [[16, 23, 6, 9, [90, 100, 150]], [16, 14, 3, 2, [220, 200, 80]], [16, 23, 5.5, 2, [240, 160, 20]]]);
  solid("log", [[16, 27, 9, 4, [90, 90, 100]], [16, 26, 6, 2.4, [90, 200, 110]]]);
  solid("glow", [[16, 26, 9, 9, [255, 220, 140]], [16, 25, 5, 6, [255, 255, 230]]]);
  /* A tender: the garden's pruning machine. A ribbed bell, one amber lamp, three thin arms. */
  const tender = (name, lamp, arms) => draw(name, 48, 48, (x, y) => {
    const u = (x - 24) / 14, v = (y - 15) / 11, r = u * u + v * v;
    if (len(x - 24, y - 17) < 4) return lamp;
    if (r <= 1 && y < 23) return mul([126, 132, 112], (.5 + .8 * Math.max(0, Math.sqrt(1 - r) * .6 - u * .4 - v * .4)) * (x % 5 === 0 ? .7 : 1));
    if (y >= 23 && y < 26 && Math.abs(x - 24) < 12) return [60, 60, 54];
    for (const k of [-1, 0, 1]) { const ax = 24 + k * (7 + (y - 26) * arms) + Math.sin(y / 3 + k) * 1.2; if (y >= 26 && y < 41 && Math.abs(x - ax) < 1.3) return [120, 116, 100]; if (y >= 41 && y < 46 && Math.abs(Math.abs(x - ax) - (y - 41) * .7) < 1) return [190, 190, 180]; }
    return 0;
  });
  tender("tender", [255, 170, 20], .35); tender("tenderAlert", [255, 40, 30], .8); tender("tenderDown", [40, 44, 40], .05);
  const plant = (name, seed, tint, droop) => draw(name, 48, 48, (x, y) => {
    let out = 0;
    for (let k = 0; k < 11; k++) {
      const a = -Math.PI / 2 + (hash(k, seed, 71) - .5) * 2.7, long = 16 + 22 * hash(k, seed, 72);
      for (let i = 2; i < 18; i++) { const t = i / 18, px = 24 + Math.cos(a) * long * t, py = 47 + Math.sin(a) * long * t + droop * long * t * t * Math.abs(Math.cos(a)), r = 3.8 * Math.sin(Math.PI * Math.min(1, t + .12)); if (len(x - px, (y - py) * 1.5) < r) out = mul(tint, .45 + .75 * hash(k, seed, 73) + (x < px ? .2 : 0)); }
    }
    return out;
  });
  for (let i = 0; i < 3; i++) { plant("shrub" + i, i, [58, 92, 40], .75); plant("bright" + i, i, [104, 178, 58], .1); }

  /* ---- faces ----
     Two people, modelled as distances and lit like a scanned photograph. They are nobody. */
  const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
  const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = len(a, b, c), g = len(a / rx, b / ry, c / rz); return k * (k - 1) / (g || 1e-6); };
  const seg = (x, y, z, ax, ay, az, bx, by, bz, r) => { const dx = bx - ax, dy = by - ay, dz = bz - az, h = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))); return len(x - ax - dx * h, y - ay - dy * h, z - az - dz * h) - r; };
  const PEOPLE = {
    iria: { skin: [205, 158, 128], hair: [70, 66, 72], cloth: [44, 92, 84], jaw: .47, long: 0, beard: false, turn: -.32 },
    roe: { skin: [150, 104, 78], hair: [38, 26, 20], cloth: [120, 78, 34], jaw: .56, long: 0, beard: true, cap: true, turn: .3 },
  };
  function portrait(id, w = 124, h = 116) {
    if (made[id]) return made[id];
    const P = PEOPLE[id], ct = Math.cos(P.turn), st = Math.sin(P.turn), p = new Pic(w, h);
    const field = (X, y, Z) => {
      const x = X * ct - Z * st, z = X * st + Z * ct, m = Math.abs(x);
      let skin = smin(ell(x, y, z, 0, .28, 0, .7, .82, .8), ell(x, y, z, 0, -.42, .16, P.jaw, .52, .54), .4);
      skin = smin(skin, seg(x, y, z, 0, -.7, -.1, 0, -1.5, -.2, .32), .2);
      skin = -smin(-skin, len(m - .27, y - .13, z - .93) - .17, .14);
      skin = smin(skin, seg(x, y, z, 0, .22, .76, 0, -.1, .94, .065), .12); skin = smin(skin, len(m - .07, y + .13, z - .85) - .07, .08);
      skin = smin(skin, seg(m, y, z, .13, .31, .76, .4, .3, .63, .045), .1); skin = smin(skin, ell(m, y, z, .7, .08, -.02, .09, .19, .12), .06);
      skin = Math.min(skin, Math.max(len(m - .27, y - .12, z - .645) - .137, .152 - y + (m - .27) * .12));
      const eye = len(m - .27, y - .12, z - .64) - .125, lip = ell(m, y, z, 0, -.41, .66, .2, .05, .08), cloth = ell(x, y, z, 0, -1.95, -.25, 1.4, .62, .55);
      let hair = ell(x, y, z, 0, .4, -.12, .79, .88, .86); hair = Math.max(hair, (z - .16 - Math.max(0, y - .5 + m * .22 + x * .12) * 2.6) * .4, -.3 - y);
      hair = Math.min(hair, seg(m, y, z, .14, .37, .8, .38, .37, .67, .028));
      if (P.beard) hair = Math.min(hair, Math.max(ell(x, y, z, 0, -.47, .17, P.jaw + .05, .53, .58), y + .28, -(len(m, (y + .41) * 1.9, z - .7) - .2)));
      if (P.cap) hair = Math.min(hair, 9);
      const cap = P.cap ? Math.min(Math.max(ell(x, y, z, 0, .42, -.06, .8, .84, .88), .5 - y), Math.max(ell(x, y, z, 0, .53, .55, .62, .05, .62), -1)) : 9;
      let d = skin, k = 0; for (const [v, i] of [[eye, 1], [lip, 2], [hair, 3], [cloth, 4], [cap, 4]]) if (v < d) { d = v; k = i; }
      return [d, k, x, y, z];
    };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = (i - w / 2) / 47, Y = .1 - (j - h * .44) / 47 * 1.2; let Z = 1.6, hit = null;
      for (let n = 0; n < 48 && Z > -1.2; n++) { const f = field(X, Y, Z); if (f[0] < .008) { hit = f; break; } Z -= Math.max(.006, f[0] * .8); }
      if (!hit) continue;
      const e = .012, d0 = hit[0], nx = field(X + e, Y, Z)[0] - d0, ny = field(X, Y + e, Z)[0] - d0, nz = field(X, Y, Z + e)[0] - d0, l = len(nx, ny, nz) || 1;
      const key = Math.max(0, (nx * -.55 + ny * .5 + nz * .67) / l), rim = Math.max(0, (nx * .9 + ny * .1 + nz * -.1) / l), [, k, x, y] = hit;
      let c = [P.skin, [214, 210, 200], [168, 92, 84], P.hair, P.cloth][k];
      if (k === 1) { const r = len(Math.abs(x) - .272, y - .115); if (r < .066) c = r < .03 ? [10, 10, 14] : [66, 84, 92]; }
      if (k === 3) c = mul(c, .75 + .6 * hash(i, j / 7 | 0, 74)); if (k === 0) c = mul(c, .95 + .1 * hash(i, j, 75));
      const v = .16 + .95 * key ** .9 + .22 * rim; p.d[j * w + i] = rgb(...mul(c, Math.round(v * 15 + BAYER[(i & 3) + (j & 3) * 4] / 16 - .5) / 15));
    }
    return made[id] = p;
  }
  /* OMBRA: a mask that is only a disturbance in closed blinds. Horizontal slats, two shut lids, no mouth. */
  function ombra(w = 74, h = 58) {
    if (made.ombra) return made.ombra;
    const p = new Pic(w, h), ink = ["#000000", "#0b170b", "#13270f", "#234317", "#3b6b1f", "#5f8f2b", "#8cb63d", "#b3d76b"].map(hex);
    const bump = (a, w) => Math.exp(-((a / w) ** 2));
    const relief = (x, y) => {                       /* height of the mask; x and y from -1 to 1 */
      const m = Math.abs(x), wide = .66 - .3 * Math.max(0, y) ** 1.5 - .12 * Math.max(0, -y - .4), r = (m / wide) ** 2 + (y / 1.02) ** 2; if (r >= 1) return 0;
      const brow = y + .3 + (m - .28) * .28, lid = y + .02 - (m - .28) * .2;
      return Math.sqrt(1 - r) * .62 + .3 * bump(m, .09) * bump(y - .16, .34) + .17 * bump(brow, .09) * bump(m - .3, .24) - .3 * bump(y + .14, .1) * bump(m - .29, .17)
        + .2 * bump(lid, .1) * bump(m - .29, .15) - .16 * bump(lid - .13, .05) * bump(m - .29, .17) - .1 * bump(y - .62, .08) * bump(m, .3);
    };
    for (let y = 0; y < h; y++) {
      const slat = Math.floor(y / 3), row = y % 3, slip = hash(slat, 5, 77) > .84 ? 5 : Math.round((hash(slat, 3, 76) - .5) * 1.6);
      for (let x = 0; x < w; x++) {
        const u = (x + slip - w / 2) / (w / 2), v = (y - h / 2) / (h / 2), e = .03, z = relief(u, v);
        let l = row === 2 ? 0 : 1 + noise(x / 9, slat, 78) * .8;
        if (z > 0) { const gx = (relief(u + e, v) - relief(u - e, v)) / (2 * e), gy = (relief(u, v + e) - relief(u, v - e)) / (2 * e); l = (row === 2 ? .5 : 1) * (.8 + 6.4 * Math.max(0, (.86 - gx * .2 - gy * .46) / len(1, gx, gy)) ** 1.5); }
        l += (BAYER[(x & 3) + (y & 3) * 4] / 16 - .5) * .8 + (hash(x, y, 79) > .985 ? 2.5 : 0);
        p.d[y * w + x] = ink[Math.max(0, Math.min(7, Math.round(l)))];
      }
    }
    return made.ombra = p;
  }

  const api = { W, H, C, METAL, BAYER, AT, T, Pic, hex, rgb, shade, hash, noise, width, wrap, viewSpan, metal, display, chevrons, icon, figure, ball, thing, tex, sprite, portrait, ombra, FONT };
  if (typeof module !== "undefined") module.exports = api; else window.ART = api;
})();
