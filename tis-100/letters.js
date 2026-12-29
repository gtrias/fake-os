"use strict";
/* The alphabet of the loom, drawn here dot by dot, and a small writer that turns
   the drawings into a TrueType font in memory. So the page has real text that can
   be selected, typed and read aloud, and asks the network for nothing.
   A letter is 8 x 12 dots: 7 wide and 9 high, one dot of air above and two below. */
const LETTERS = (() => {
  const DRAWN = {
    A: ".#####. ##...## ##...## ##...## ####### ##...## ##...## ##...## ##...##",
    B: "######. ##...## ##...## ##...## #####.. ##...## ##...## ##...## ######.",
    C: ".#####. ##...## ##..... ##..... ##..... ##..... ##..... ##...## .#####.",
    D: "#####.. ##..##. ##...## ##...## ##...## ##...## ##...## ##..##. #####..",
    E: "####### ##..... ##..... ##..... #####.. ##..... ##..... ##..... #######",
    F: "####### ##..... ##..... ##..... #####.. ##..... ##..... ##..... ##.....",
    G: ".#####. ##...## ##..... ##..... ##.#### ##...## ##...## ##...## .#####.",
    H: "##...## ##...## ##...## ##...## ####### ##...## ##...## ##...## ##...##",
    I: ".####.. ..##... ..##... ..##... ..##... ..##... ..##... ..##... .####..",
    J: "...#### .....## .....## .....## .....## .....## ##...## ##...## .#####.",
    K: "##...## ##..##. ##.##.. ####... ###.... ####... ##.##.. ##..##. ##...##",
    L: "##..... ##..... ##..... ##..... ##..... ##..... ##..... ##..... #######",
    M: "##...## ###.### ####### ##.#.## ##.#.## ##...## ##...## ##...## ##...##",
    N: "##...## ###..## ###..## ####.## ##.#.## ##.#### ##..### ##..### ##...##",
    O: ".#####. ##...## ##...## ##...## ##...## ##...## ##...## ##...## .#####.",
    P: "######. ##...## ##...## ##...## ######. ##..... ##..... ##..... ##.....",
    Q: ".#####. ##...## ##...## ##...## ##...## ##...## ##.#.## ##..##. .###.##",
    R: "######. ##...## ##...## ##...## ######. ##.##.. ##..##. ##...## ##...##",
    S: ".#####. ##...## ##..... ###.... .#####. ....### .....## ##...## .#####.",
    T: "######. ..##... ..##... ..##... ..##... ..##... ..##... ..##... ..##...",
    U: "##...## ##...## ##...## ##...## ##...## ##...## ##...## ##...## .#####.",
    V: "##...## ##...## ##...## ##...## ##...## .##.##. .##.##. ..###.. ..###..",
    W: "##...## ##...## ##...## ##...## ##.#.## ##.#.## ####### ###.### ##...##",
    X: "##...## ##...## .##.##. ..###.. ..###.. ..###.. .##.##. ##...## ##...##",
    Y: "##..##. ##..##. ##..##. .####.. ..##... ..##... ..##... ..##... ..##...",
    Z: "####### .....## ....##. ...##.. ..###.. ..##... .##.... ##..... #######",
    0: ".####.. ##..##. ##..##. ##..##. ##..##. ##..##. ##..##. ##..##. .####..",
    1: "..##... .###... ####... ..##... ..##... ..##... ..##... ..##... ######.",
    2: ".#####. ##...## .....## ....##. ...##.. ..##... .##.... ##..... #######",
    3: ".#####. ##...## .....## .....## ..####. .....## .....## ##...## .#####.",
    4: "....##. ...###. ..####. .##.##. ##..##. ####### ....##. ....##. ....##.",
    5: "####### ##..... ##..... ######. .....## .....## .....## ##...## .#####.",
    6: ".#####. ##...## ##..... ##..... ######. ##...## ##...## ##...## .#####.",
    7: "####### .....## .....## ....##. ...##.. ..##... ..##... ..##... ..##...",
    8: ".#####. ##...## ##...## ##...## .#####. ##...## ##...## ##...## .#####.",
    9: ".#####. ##...## ##...## ##...## .###### .....## .....## ##...## .#####.",
    ",": "....... ....... ....... ....... ....... ....... ....... ..##... ..##... .##....",
    ".": "....... ....... ....... ....... ....... ....... ....... ..##... ..##...",
    ":": "....... ....... ..##... ..##... ....... ....... ..##... ..##... .......",
    ";": "....... ....... ..##... ..##... ....... ....... ..##... ..##... .##....",
    "-": "....... ....... ....... ....... ######. ....... ....... ....... .......",
    "+": "....... ....... ..##... ..##... ######. ..##... ..##... ....... .......",
    "=": "....... ....... ....... ######. ....... ######. ....... ....... .......",
    _: "....... ....... ....... ....... ....... ....... ....... ....... #######",
    "(": "...##.. ..##... .##.... .##.... .##.... .##.... .##.... ..##... ...##..",
    ")": ".##.... ..##... ...##.. ...##.. ...##.. ...##.. ...##.. ..##... .##....",
    "[": ".####.. .##.... .##.... .##.... .##.... .##.... .##.... .##.... .####..",
    "]": ".####.. ...##.. ...##.. ...##.. ...##.. ...##.. ...##.. ...##.. .####..",
    "/": ".....## .....## ....##. ....##. ...##.. ..##... ..##... .##.... .##....",
    "<": "....##. ...##.. ..##... .##.... ##..... .##.... ..##... ...##.. ....##.",
    ">": "##..... .##.... ..##... ...##.. ....##. ...##.. ..##... .##.... ##.....",
    "?": ".#####. ##...## .....## ....##. ...##.. ...##.. ....... ...##.. ...##..",
    "!": "..##... ..##... ..##... ..##... ..##... ..##... ....... ..##... ..##...",
    "'": "..##... ..##... .##.... ....... ....... ....... ....... ....... .......",
    '"': "##..##. ##..##. ##..##. ....... ....... ....... ....... ....... .......",
    "#": "....... .##.##. ####### .##.##. .##.##. .##.##. ####### .##.##. .......",
    "%": "##...## ##..##. ....##. ...##.. ..##... .##.... .##.... ##..### ##..###",
    "*": "....... ..#.#.. ..###.. ####### ..###.. ..#.#.. ....... ....... .......",
    "&": "..###.. .##.##. .##.##. ..###.. .###... ##.#### ##..##. ##..##. .###.##",
    " ": "",
  };
  const rows = (ch) => (DRAWN[ch] ? DRAWN[ch].split(" ") : []);

  /** The dots of a letter as rectangles [x, row, width, height], as few as they fit. */
  function blocks(ch) {
    const map = rows(ch).map((r) => [...r].map((c) => c === "#")), out = [];
    map.forEach((row, y) => row.forEach((on, x) => {
      if (!on || !map[y][x]) return;
      let w = 1, h = 1;
      while (map[y][x + w]) w++;
      while (map[y + h] && map[y + h].slice(x, x + w).every(Boolean)) h++;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) map[y + j][x + i] = false;
      out.push([x, y, w, h]);
    }));
    return out;
  }

  /** The font file. A dot is 100 units, the line 1200: ten dots above the base and two below. */
  function font(family) {
    const chars = Object.keys(DRAWN), DOT = 100;
    const pack = (spec) => { // [[size, value], …], big-endian
      const view = new DataView(new ArrayBuffer(spec.reduce((n, [s]) => n + s, 0)));
      let at = 0;
      for (const [size, value] of spec) {
        if (size === 1) view.setUint8(at, value & 255);
        else if (size === 2) view.setUint16(at, value & 65535);
        else view.setUint32(at, value >>> 0);
        at += size;
      }
      return new Uint8Array(view.buffer);
    };
    const join = (parts) => {
      const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
      let at = 0;
      for (const p of parts) { all.set(p, at); at += p.length; }
      return all;
    };
    const s = (...v) => v.map((x) => [2, x]);
    const outline = (list) => {
      if (!list.length) return new Uint8Array(0);
      const pts = list.flatMap(([x, y, w, h]) => { const l = x * DOT, r = (x + w) * DOT, t = (9 - y) * DOT, b = (9 - y - h) * DOT; return [[l, b], [l, t], [r, t], [r, b]]; });
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), delta = (v) => v.map((n, i) => [2, n - (i ? v[i - 1] : 0)]);
      const bytes = pack([...s(list.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)), ...list.map((_, i) => [2, i * 4 + 3]), [2, 0], ...pts.map(() => [1, 1]), ...delta(xs), ...delta(ys)]);
      return bytes.length % 4 ? join([bytes, new Uint8Array(4 - bytes.length % 4)]) : bytes;
    };
    const glyphs = [outline([[0, 0, 6, 1], [0, 8, 6, 1], [0, 1, 1, 7], [5, 1, 1, 7]]), ...chars.map((c) => outline(blocks(c)))];
    const offsets = [0];
    for (const g of glyphs) offsets.push(offsets.at(-1) + g.length);

    // Small letters look like capitals, so nobody has to press Shift.
    const codes = chars.flatMap((c, i) => { const low = c.toLowerCase(); return low === c ? [[c.charCodeAt(0), i + 1]] : [[c.charCodeAt(0), i + 1], [low.charCodeAt(0), i + 1]]; }).sort((a, b) => a[0] - b[0]);
    const seg = [...codes, [0xffff, 0]], n = seg.length, log = Math.floor(Math.log2(n));
    const cmap = pack([...s(0, 1, 3, 1), [4, 12], ...s(4, 16 + 8 * n, 0, n * 2, 2 ** log * 2, log, n * 2 - 2 ** log * 2), ...seg.map(([c]) => [2, c]), [2, 0], ...seg.map(([c]) => [2, c]), ...seg.map(([c, g]) => [2, g - c]), ...seg.map(() => [2, 0])]);
    const names = [[1, family], [2, "Regular"], [3, family], [4, family], [5, "Version 1.0"], [6, family]], text = names.map((x) => x[1]).join("");
    let at = 0;
    const name = pack([...s(0, names.length, 6 + 12 * names.length), ...names.flatMap(([id, t]) => { const r = s(3, 1, 0x409, id, t.length * 2, at); at += t.length * 2; return r; }), ...[...text].map((c) => [2, c.charCodeAt(0)])]);
    const tables = {
      "OS/2": pack([...s(3, 800, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0), ...[2, 0, 5, 9, 0, 0, 0, 0, 0, 0].map((b) => [1, b]), [4, 1], [4, 0], [4, 0], [4, 0], [4, 0x544c5220], ...s(0x40, 32, 122, 1000, -200, 0, 1000, 200), [4, 1], [4, 0], ...s(900, 900, 0, 32, 0)]),
      cmap,
      glyf: join(glyphs),
      head: pack([[4, 0x10000], [4, 0x10000], [4, 0], [4, 0x5f0f3cf5], ...s(3, 1200), [4, 0], [4, 0], [4, 0], [4, 0], ...s(0, -200, 800, 1000, 0, 8, 2, 1, 0)]),
      hhea: pack([[4, 0x10000], ...s(1000, -200, 0, 800, 0, 0, 800, 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length)]),
      hmtx: pack([...s(800, 0), ...chars.flatMap((c) => s(800, Math.min(...blocks(c).map((b) => b[0]), 7) % 7 * DOT))]),
      loca: pack(offsets.map((o) => [4, o])),
      maxp: pack([[4, 0x10000], ...s(glyphs.length, 256, 64, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)]),
      name,
      post: pack([[4, 0x30000], [4, 0], ...s(-100, 100), [4, 1], [4, 0], [4, 0], [4, 0], [4, 0]]),
    };
    const sum = (b) => { let t = 0; for (let i = 0; i < b.length; i += 4) t = (t + ((b[i] << 24 | (b[i + 1] ?? 0) << 16 | (b[i + 2] ?? 0) << 8 | (b[i + 3] ?? 0)) >>> 0)) >>> 0; return t; };
    const tags = Object.keys(tables), k = Math.floor(Math.log2(tags.length)), body = [], dir = [];
    let from = 12 + 16 * tags.length;
    for (const tag of tags) {
      const t = tables[tag];
      dir.push(...[...tag].map((c) => [1, c.charCodeAt(0)]), [4, sum(t)], [4, from], [4, t.length]);
      body.push(t, new Uint8Array((4 - t.length % 4) % 4));
      from += t.length + (4 - t.length % 4) % 4;
    }
    const file = join([pack([[4, 0x10000], ...s(tags.length, 16 * 2 ** k, k, 16 * (tags.length - 2 ** k)), ...dir]), ...body]);
    const head = dir.length && 12 + 16 * tags.length + body.slice(0, tags.indexOf("head") * 2).reduce((n, b) => n + b.length, 0);
    new DataView(file.buffer).setUint32(head + 8, 0xb1b0afba - sum(file));
    return file;
  }

  /** The name on the start screen: each dot of the letters is a crossing of two threads, over and under by turns. */
  function woven(word, w = 9, h = 8) {
    let d = "";
    [...word].forEach((ch, i) => rows(ch).forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== "#") return;
      const X = (i * 8 + x) * w, Y = y * h;
      if ((x + y) % 2) d += `M${X} ${Y + 1}h${w}v2h-${w}zM${X} ${Y + h - 3}h${w}v2h-${w}z`;
      else d += `M${X + 1} ${Y}h3v${h}h-3zM${X + w - 4} ${Y}h3v${h}h-3z`;
    })));
    return { d, width: (word.length * 8 - 1) * w, height: 9 * h };
  }
  return { DRAWN, rows, blocks, font, woven };
})();
if (typeof module !== "undefined") module.exports = LETTERS;
