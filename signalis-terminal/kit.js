/* Pixel kit: a 640 × 360 picture in memory, the grid measured on the stills, and what is needed to draw on it.
   Nothing here is smoothed. The page only copies the finished picture to its canvases. */
const KIT = (() => {
  const W = 640, H = 360;
  const make = (w = W, h = H) => ({ w, h, d: new Uint8ClampedArray(w * h * 4).fill(255) });
  const copy = (from, to) => { to.d.set(from.d); return to; };
  const mix = (a, b, t) => {
    if (!(t > 0)) return a; if (t >= 1) return b;
    const r = a >> 16, g = a >> 8 & 255, l = a & 255;
    return (r + ((b >> 16) - r) * t + .5) << 16 | (g + ((b >> 8 & 255) - g) * t + .5) << 8 | (l + ((b & 255) - l) * t + .5);
  };
  const times = (c, k) => {
    if (!(k > 0)) return 0;
    const r = (c >> 16) * k + .5, g = (c >> 8 & 255) * k + .5, l = (c & 255) * k + .5;
    return (r > 255 ? 255 : r) << 16 | (g > 255 ? 255 : g) << 8 | (l > 255 ? 255 : l);
  };
  /* Always the same grain in the same place: 0 to 1. */
  const grain = (x, y, s = 0) => {
    let n = Math.imul(x + 17, 374761393) + Math.imul(y + 5, 668265263) + Math.imul(s + 3, 1274126177);
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  };

  /* A colour can be a number or a function of x and y; the function may give null to leave the pixel alone. */
  const px = (b, x, y, c, a = 1) => {
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
    if (typeof c === "function") c = c(x, y);
    if (c === null) return;
    const i = (y * b.w + x) * 4, d = b.d;
    if (a >= 1) { d[i] = c >> 16; d[i + 1] = c >> 8 & 255; d[i + 2] = c & 255; return; }
    d[i] += ((c >> 16) - d[i]) * a; d[i + 1] += ((c >> 8 & 255) - d[i + 1]) * a; d[i + 2] += ((c & 255) - d[i + 2]) * a;
  };
  const get = (b, x, y) => { const i = (y * b.w + x) * 4; return b.d[i] << 16 | b.d[i + 1] << 8 | b.d[i + 2]; };
  const rect = (b, x, y, w, h, c, a) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(b, i, j, c, a); };
  const box = (b, x, y, w, h, c, a) => { rect(b, x, y, w, 1, c, a); rect(b, x, y + h - 1, w, 1, c, a); rect(b, x, y + 1, 1, h - 2, c, a); rect(b, x + w - 1, y + 1, 1, h - 2, c, a); };
  const poly = (b, pts, c, a) => {
    let top = Infinity, low = -Infinity;
    for (const [, y] of pts) { top = Math.min(top, y); low = Math.max(low, y); }
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(b.h - 1, Math.ceil(low)); y++) {
      const cuts = [], m = y + .5;
      pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length]; if (y0 <= m !== y1 <= m) cuts.push(x0 + (m - y0) / (y1 - y0) * (x1 - x0)); });
      cuts.sort((p, q) => p - q);
      for (let k = 0; k + 1 < cuts.length; k += 2) for (let x = Math.max(0, Math.round(cuts[k])); x < Math.min(b.w, Math.round(cuts[k + 1])); x++) px(b, x, y, c, a);
    }
  };
  const line = (b, x0, y0, x1, y1, c, thick = 1, a = 1) => {
    const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), flat = Math.abs(x1 - x0) > Math.abs(y1 - y0), o = Math.floor((thick - 1) / 2);
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let t = 0; t < thick; t++) flat ? px(b, x, y - o + t, c, a) : px(b, x - o + t, y, c, a); }
  };
  const path = (b, pts, c, thick, a) => { for (let i = 1; i < pts.length; i++) line(b, ...pts[i - 1], ...pts[i], c, thick, a); };
  /* Ellipse with centre between pixels allowed; `from` leaves a hole (0 to 1). */
  const oval = (b, cx, cy, rx, ry, c, from = 0, a = 1) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, r = Math.sqrt(u * u + v * v); if (r <= 1 && r >= from) px(b, x, y, c, a); }
  };
  /* Light falling on what is there: dark things stay dark. */
  const glow = (b, cx, cy, rx, ry, c, k = 1, floor = .16) => {
    const cr = (c >> 16) / 255 * k, cg = (c >> 8 & 255) / 255 * k, cb = (c & 255) / 255 * k, d = b.d, x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(b.w, Math.ceil(cx + rx));
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(b.h, cy + ry); y++) {
      const v = (y - cy) / ry, vv = v * v;
      for (let x = x0, i = (y * b.w + x0) * 4; x < x1; x++, i += 4) {
        const u = (x - cx) / rx, rr = u * u + vv; if (rr >= 1) continue;
        const near = 1 - Math.sqrt(rr), f = near * near * ((d[i] + d[i + 1] + d[i + 2]) / 3 + 255 * floor);
        d[i] += cr * f; d[i + 1] += cg * f; d[i + 2] += cb * f;
      }
    }
  };
  /* Down (or across) a surface from one colour to another, with a little grain. */
  const fade = (c0, c1, from, to, { across = false, rough = .08, seed = 0 } = {}) => (x, y) => times(mix(c0, c1, ((across ? x : y) - from) / (to - from)), 1 + (grain(x, y, seed) - .5) * 2 * rough);
  const rough = (c, k = .1, seed = 0) => (x, y) => times(c, 1 + (grain(x, y, seed) - .5) * 2 * k);
  const dim = (b, k) => { const d = b.d; for (let i = 0; i < d.length; i += 4) { d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } };

  /* A flat picture seen at an angle: the four corners go to `quad`, clockwise from the top left. */
  const onto = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
    return [(x1 - x0 + g * x1) / w, (x3 - x0 + k * x3) / h, x0, (y1 - y0 + g * y1) / w, (y3 - y0 + k * y3) / h, y0, g / w, k / h, 1];
  };
  const inverse = ([a, b, c, d, e, f, g, h, i]) => [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  const at = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
  const warp = (b, flat, quad) => { const back = inverse(onto(flat.w, flat.h, quad)); poly(b, quad, (x, y) => { const [u, v] = at(back, x + .5, y + .5); return get(flat, Math.max(0, Math.min(flat.w - 1, Math.floor(u))), Math.max(0, Math.min(flat.h - 1, Math.floor(v)))); }); };

  /* Letters. `small` is 4 × 5, for engraved labels; `dots` is the usual 5 × 7 of dot printers. */
  const small = {}, dots = {};
  const SMALL = "A 0110 1001 1111 1001 1001|B 1110 1001 1110 1001 1110|C 0111 1000 1000 1000 0111|D 1110 1001 1001 1001 1110|E 1111 1000 1110 1000 1111|F 1111 1000 1110 1000 1000|G 0111 1000 1011 1001 0111|H 1001 1001 1111 1001 1001|I 1 1 1 1 1|J 0011 0001 0001 1001 0110|K 1001 1010 1100 1010 1001|L 1000 1000 1000 1000 1111|M 10001 11011 10101 10001 10001|N 1001 1101 1011 1001 1001|O 0110 1001 1001 1001 0110|P 1110 1001 1110 1000 1000|Q 0110 1001 1001 1010 0101|R 1110 1001 1110 1010 1001|S 0111 1000 0110 0001 1110|T 111 010 010 010 010|U 1001 1001 1001 1001 0110|V 1001 1001 1001 1010 0100|W 10001 10001 10101 11011 10001|X 1001 1001 0110 1001 1001|Y 101 101 010 010 010|Z 1111 0010 0100 1000 1111|0 0110 1001 1001 1001 0110|1 01 11 01 01 01|2 1110 0001 0110 1000 1111|3 1110 0001 0110 0001 1110|4 1001 1001 1111 0001 0001|5 1111 1000 1110 0001 1110|6 0110 1000 1110 1001 0110|7 1111 0001 0010 0100 0100|8 0110 1001 0110 1001 0110|9 0110 1001 0111 0001 0110|- 000 000 111 000 000|+ 000 010 111 010 000|. 0 0 0 0 1|: 0 1 0 1 0|/ 001 001 010 100 100|[ 11 10 10 10 11|] 11 01 01 01 11|! 1 1 1 0 1|? 110 001 010 000 010|< 001 010 100 010 001|> 100 010 001 010 100";
  for (const g of SMALL.split("|")) { const [k, ...rows] = g.split(" "); small[k] = rows; }
  small[" "] = ["000", "000", "000", "000", "000"];
  /* One number a column, the top dot is bit 0. Space to ~. */
  const DOTS = "0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649552250 0005030000 001C224100 0041221C00 14083E0814 08083E0808 0050300000 0808080808 0060600000 2010080402 3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543 007F414100 0204081020 0041417F00 0402010204 4040404040 0001020400 2054545478 7F48444438 3844444420 384444487F 3854545418 087E090102 0C5252523E 7F08040478 00447D4000 2040443D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438 7C14141408 081414187C 7C08040408 4854545420 043F444020 3C4040207C 1C2040201C 3C4030403C 4428102844 0C5050503C 4464544C44 0008364100 00007F0000 0041360800 0804081008";
  DOTS.split(" ").forEach((g, n) => { dots[String.fromCharCode(32 + n)] = Array.from({ length: 7 }, (_, y) => [0, 1, 2, 3, 4].map((x) => parseInt(g.slice(x * 2, x * 2 + 2), 16) >> y & 1).join("")); });
  /* A dead dot here and there (`worn`), rows drawn more than once (`tall`), letters running down (`down`). */
  const text = (b, words, x, y, c, { font = small, tall = 0, step = 0, down = false, worn = 0, a = 1 } = {}) => {
    let at = x;
    for (const ch of String(words)) {
      const rows = font[ch] ?? font[ch.toUpperCase()] ?? font["?"], high = tall || rows.length, wide = rows[0].length;
      const from = at; if (step) at += Math.max(0, Math.floor((step - 1 - wide) / 2));
      for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) if (rows[Math.floor(j * rows.length / high)][i] === "1") { const X = Math.round(at) + i, Y = y + j; if (worn && grain(X, Y, 9) < worn) continue; down ? px(b, x + high - 1 - j, y + Math.round(at) - x + i, c, a) : px(b, X, Y, c, a); }
      at = step ? from + step : at + wide + 1;
    }
    return at;
  };
  const wide = (words, { font = small, step = 0 } = {}) => [...String(words)].reduce((n, ch) => n + (step || (font[ch] ?? font[ch.toUpperCase()] ?? font["?"])[0].length + 1), -1);
  const centre = (b, words, x, y, c, o) => text(b, words, Math.round(x - wide(words, o) / 2), y, c, o);

  /* Tall narrow figures, as printed on the board: strokes in a box of 1 × 1. */
  const STROKES = { 0: [[0, .1, 0, .9], [1, .1, 1, .9], [.3, 0, .7, 0], [.3, 1, .7, 1]], 1: [[.8, 0, .8, 1], [.2, .12, .6, .06]], 2: [[0, .16, 0, .1], [.3, 0, .7, 0], [1, .1, 1, .32], [1, .38, 0, .86], [0, 1, 1, 1]], 3: [[0, .1, 0, .16], [.3, 0, .7, 0], [1, .1, 1, .4], [.4, .48, .7, .48], [1, .56, 1, .9], [.3, 1, .7, 1], [0, .84, 0, .9]], 4: [[.6, 0, 0, .66], [0, .72, 1, .72], [.72, .4, .72, 1]], 5: [[0, 0, 1, 0], [0, 0, 0, .46], [.3, .4, .7, .4], [1, .5, 1, .9], [.3, 1, .7, 1], [0, .84, 0, .9]], 6: [[.8, 0, .2, .4], [0, .45, 0, .9], [.3, .42, .7, .42], [1, .52, 1, .9], [.3, 1, .7, 1]], 7: [[0, 0, 1, 0], [1, .06, .35, 1]], 8: [[0, .1, 0, .38], [1, .1, 1, .38], [.3, 0, .7, 0], [.3, .47, .7, .47], [0, .56, 0, .9], [1, .56, 1, .9], [.3, 1, .7, 1]], 9: [[0, .1, 0, .48], [1, .1, 1, .55], [.3, 0, .7, 0], [.3, .58, .7, .58], [.8, .62, .2, 1]], V: [[0, 0, .45, 1], [1, 0, .55, 1]], A: [[0, .22, 0, 1], [1, .22, 1, 1], [.25, .11, .25, .11], [.75, .11, .75, .11], [.5, 0, .5, 0], [0, .62, 1, .62]], B: [[0, 0, 0, 1], [.2, 0, .7, 0], [.2, .46, .7, .46], [.2, 1, .7, 1], [1, .1, 1, .36], [1, .56, 1, .9]], "+": [[0, .5, 1, .5], [.5, .3, .5, .7]], "/": [[1, .1, 0, .9]] };
  const figures = (b, words, x, y, w, h, c, soft = times(c, .55), gap = 2) => {
    for (const ch of String(words)) {
      const all = (STROKES[ch] ?? []).map(([p, q, r, s]) => [x + p * (w - 1), y + q * (h - 1), x + r * (w - 1), y + s * (h - 1)]);
      if (w > 4 && ch !== "A") for (const [p, q, r, s] of all) line(b, p + (p < x + w / 2 ? 1 : -1), q, r + (r < x + w / 2 ? 1 : -1), s, soft);
      for (const s of all) line(b, ...s, c);
      x += w + gap;
    }
  };

  /* Seven segments, 16 × 27, leaning one pixel; the dead ones stay visible. */
  const LIT = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "" };
  const SEGMENTS = { a: [3, 0, 11, 3], b: [12, 2, 3, 10], c: [11, 15, 3, 10], d: [2, 24, 11, 3], e: [0, 15, 3, 10], f: [1, 2, 3, 10], g: [2, 12, 11, 3] };
  const digit = (b, ch, x, y, c = 0x5cf800, dead = 0x181818) => { for (const [k, [i, j, w, h]] of Object.entries(SEGMENTS)) { const on = LIT[ch]?.includes(k), flat = w > h, main = on ? c : dead, edge = times(main, on ? .55 : .8); rect(b, x + i, y + j, w, h, edge); flat ? rect(b, x + i + 1, y + j + (on ? 0 : 1), w - 2, on ? 2 : 1, main) : rect(b, x + i + 1, y + j + 1, on ? 2 : 1, h - 2, main); } };

  return { W, H, make, copy, mix, times, grain, px, get, rect, box, poly, line, path, oval, glow, fade, rough, dim, onto, inverse, at, warp, small, dots, text, wide, centre, figures, digit };
})();
