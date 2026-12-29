"use strict";
/* A picture of 640 × 480 made of numbers: pixels, lines, flat shapes, lettering, and the painted cockpit.
   No page in here, so that node can paint too. The cockpit is painted on 320 × 200 and stretched, like the frame. */
(() => {
const W = 640, H = 480;
const C = (hex) => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | (n & 255) << 16 | n & 0xff00 | n >> 16) >>> 0; };

class Pic {
  constructor(w = W, h = H) { this.w = w; this.h = h; this.px = new Uint32Array(w * h); this.clip = [0, 0, w, h]; }
  dot(x, y, c) { x |= 0; y |= 0; const k = this.clip; if (x >= k[0] && y >= k[1] && x < k[2] && y < k[3]) this.px[y * this.w + x] = c; }
  rect(x, y, w, h, c) {
    const k = this.clip, x0 = Math.max(k[0], x | 0), x1 = Math.min(k[2], (x + w) | 0), y1 = Math.min(k[3], (y + h) | 0);
    if (x1 > x0) for (let j = Math.max(k[1], y | 0); j < y1; j++) this.px.fill(c, j * this.w + x0, j * this.w + x1);
  }
  frame(x, y, w, h, c, t = 1) { this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c); this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c); }
  line(x0, y0, x1, y1, c, t = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    if (Math.max(Math.abs(x0), Math.abs(y0), Math.abs(x1), Math.abs(y1)) > 4000) return;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    for (let e = dx + dy; ;) {
      if (t === 1) this.dot(x0, y0, c); else this.rect(x0, y0, t, t, c);
      if (x0 === x1 && y0 === y1) return;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  /* A convex shape, one colour. */
  shape(p, c) {
    const k = this.clip; let top = Infinity, end = -Infinity;
    for (const q of p) { if (q[1] < top) top = q[1]; if (q[1] > end) end = q[1]; }
    top = Math.max(k[1], Math.ceil(top - .5)); end = Math.min(k[3] - 1, Math.floor(end - .5));
    for (let y = top; y <= end; y++) {
      const m = y + .5; let a = Infinity, b = -Infinity;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const u = p[j], v = p[i];
        if (u[1] <= m === v[1] <= m) continue;
        const x = u[0] + (m - u[1]) * (v[0] - u[0]) / (v[1] - u[1]);
        if (x < a) a = x; if (x > b) b = x;
      }
      const x0 = Math.max(k[0], Math.ceil(a - .5)), x1 = Math.min(k[2], Math.floor(b - .5) + 1);
      if (x1 > x0) this.px.fill(c, y * this.w + x0, y * this.w + x1);
    }
  }
  /* A filled ellipse, or a part of a ring: from and to are turns in degrees, 0 is up, clockwise. */
  disc(cx, cy, rx, ry, c, inner = 0, from = 0, to = 360) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry, r = u * u + v * v;
      if (r > 1 || r < inner * inner) continue;
      if (to - from < 360) { let a = Math.atan2(u, -v) * 180 / Math.PI; while (a < from) a += 360; if (a > to) continue; }
      this.dot(x, y, c);
    }
  }
  /* Letters are strokes on a grid of 4 × 8. w and h are the size of a capital in pixels, t the stroke. */
  text(s, x, y, c, { w = 5, h = 9, t = 1, gap = 2, shadow = 0 } = {}) {
    for (const ch of s) {
      const g = GLYPHS[ch] ?? GLYPHS[ch.toUpperCase()];
      if (g) for (const k of shadow ? [shadow, c] : [c]) {
        const o = k === shadow && shadow ? 1 : 0;
        for (const s_ of g) for (let i = 0; i < s_.length; i++) {
          const a = s_[Math.max(0, i - 1)], b = s_[i];
          if (i || s_.length === 1) this.line(x + o + a[0] * (w - t) / 4, y + o + a[1] * (h - t) / 8, x + o + b[0] * (w - t) / 4, y + o + b[1] * (h - t) / 8, k, t);
        }
      }
      x += w + gap;
    }
    return x;
  }
  /* Everything that is not clear in the other picture. */
  over(pic) { const a = this.px, b = pic.px; for (let i = 0; i < a.length; i++) if (b[i]) a[i] = b[i]; }
}
const width = (s, { w = 5, gap = 2 } = {}) => s.length * (w + gap) - gap;

/* Our own lettering: square, with cut corners. Two signs are a point (across 0–4, down 0–8, below the line to b). */
const GLYPHS = {};
for (const row of `A 08 01 10 30 41 48/05 45|B 00 08 38 47 45 34 04/34 43 41 30 00|C 41 30 10 01 07 18 38 47|D 00 08 28 46 42 20 00|E 40 00 08 48/04 34|F 40 00 08/04 34
G 41 30 10 01 07 18 38 47 44 24|H 00 08/40 48/04 44|I 10 30/20 28/18 38|J 40 47 38 18 07|K 00 08/40 04 48|L 00 08 48|M 08 00 23 40 48|N 08 00 48 40|O 10 30 41 47 38 18 07 01 10
P 08 00 30 41 43 34 04|Q 10 30 41 47 38 18 07 01 10/26 48|R 08 00 30 41 43 34 04/24 48|S 41 30 10 01 03 14 34 45 47 38 18 07|T 00 40/20 28|U 00 07 18 38 47 40|V 00 05 28 45 40
W 00 08 25 48 40|X 00 02 46 48/40 42 06 08|Y 00 02 24 42 40/24 28|Z 00 40 42 06 08 48|0 00 40 48 08 00|1 10 20 28/18 38|2 00 40 44 04 08 48|3 00 40 48 08/14 44|4 00 04 44/40 48
5 40 00 04 44 48 08|6 00 08 48 44 04|7 00 40 42 25 28|8 00 40 48 08 00/04 44|9 44 04 00 40 48|: 22 23/26 27|. 27 28|, 27 28 19|- 14 34|/ 40 42 06 08|' 20 22|! 20 25/28|? 01 10 30 41 43 25/28|+ 22 26/04 44
a 13 33 44 48 18 07 06 15 45|b 00 08 38 47 44 33 03|c 43 13 04 07 18 48|d 40 48 18 07 04 13 43|e 05 45 44 33 13 04 07 18 48|f 40 30 21 28/13 43|g 48 18 07 04 13 43 4a 3b 1b|h 00 08/03 33 44 48|i 23 28/20 21
j 33 3a 2b 1b/30 31|k 00 08/43 05/25 48|l 20 28|m 08 03 33 44 48/23 28|n 08 03 33 44 48|o 13 33 44 47 38 18 07 04 13|p 0b 03 33 44 47 38 08|q 4b 43 13 04 07 18 48|r 08 03/05 23 43
s 43 13 04 15 35 46 47 38 08|t 20 27 38/13 43|u 03 07 18 48/43 48|v 03 05 28 45 43|w 03 08 26 48 43|x 03 48/43 08|y 03 07 18 48/43 4a 3b 1b|z 03 43 08 48`.split(/[|\n]/))
  GLYPHS[row[0]] = row.slice(2).split("/").map((s) => s.split(" ").map((p) => [+p[0], parseInt(p[1], 16)]));

/* ---------- the painted cockpit ---------- */
const STEPS = ["#000000", "#00040c", "#020a1c", "#08122c", "#101c3c", "#1c284a", "#283454", "#343a5a", "#444660", "#545468", "#646074", "#787488", "#9490a0", "#b4aebe", "#d6d2de", "#fcfcfc"].map(C);
const METAL = STEPS.flatMap((c, i) => i ? [((STEPS[i - 1] >>> 1 & 0x7f7f7f7f) + (c >>> 1 & 0x7f7f7f7f) | 0xff000000) >>> 0, c] : [c]);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/* From dark (0) to white (1); between two steps the pixels alternate, as painters did with 256 colours. */
const metal = (v, x, y) => METAL[Math.max(0, Math.min(30, Math.floor(v * 30 + (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16)))];
const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

function cockpit() {
  const p = new Pic(320, 200);
  const fill = (pts, f) => {
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(189, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(319, Math.max(...xs)); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (a[1] > y + .5 !== b[1] > y + .5 && x + .5 < (b[0] - a[0]) * (y + .5 - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
      if (inside) { const v = typeof f === "number" ? f : f(x, y); if (v >= 0) p.dot(x, y, v > 1 ? v : metal(v, x, y)); }
    }
  };
  /* A bar with a light across it: across goes from -1 (its left side, looking along it) to 1. */
  const bar = (x0, y0, x1, y1, w0, w1, light) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
    fill([[x0 + nx * w0, y0 + ny * w0], [x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w0, y0 - ny * w0]], (x, y) => {
      const a = ((x + .5 - x0) * dx + (y + .5 - y0) * dy) / l / l, s = ((x + .5 - x0) * nx + (y + .5 - y0) * ny) / mix(w0, w1, a);
      return light(s, a);
    });
  };
  const round = (s) => { const h = Math.max(0, 1 - ((s + .35) / .5) ** 2); return .12 + .5 * Math.sqrt(Math.max(0, 1 - s * s)) + .5 * h * h; };
  const ball = (cx, cy, rx, ry, dark = .1, bright = 1.15) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry, r = u * u + v * v; if (r > 1) continue; const l = Math.max(0, (-u * .5 - v * .62 + Math.sqrt(1 - r) * .6)); p.dot(x, y, metal(dark + (bright - dark) * l ** 1.7, x, y)); } };
  const cable = (pts, r, light = .75) => { const n = 60; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t, q = [0, 1].map((i) => u ** 3 * pts[0][i] + 3 * u * u * t * pts[1][i] + 3 * u * t * t * pts[2][i] + t ** 3 * pts[3][i]); for (let j = 0; j < r; j++) p.dot(q[0], q[1] + j, metal(j === 0 ? light : light * (.55 - .3 * j / r), q[0] | 0, (q[1] + j) | 0)); } };
  const side = (m) => { // both sides from the same numbers: m(x) turns the left one into the right one
    const f = (pts, l) => fill(pts.map(([x, y]) => [m(x), y]), l), b = (x0, y0, x1, y1, w0, w1, l) => bar(m(x0), y0, m(x1), y1, w0, w1, m(0) ? (s, a) => l(-s, a) : l);
    /* the pane under the upper post, with braces */
    f([[-2, 38], [102, 104], [66, 104], [-2, 70]], .05);
    for (let i = 0; i < 6; i++) { const x = 4 + i * 14, y = 42 + i * 9; b(x, y, x + 3, y + 25 - i * 3, 1, .7, () => .24); b(x + 3, y + 25 - i * 3, x + 13, y + 10, .7, .7, () => .17); }
    b(-3, 70, 66, 104, 1, 1, (s) => C(s < 0 ? "#2448a0" : "#142c70"));
    /* upper post: a square tube, its upper edge in full light */
    b(-4, 38, 102, 104, 4.6, 3.6, (s, a) => s > .2 ? mix(.86, 1.02, s) : s > -.15 ? .12 : s > -.5 ? .62 + .2 * a : .06);
    /* behind the side frame */
    f([[74, 106], [-2, 142], [-2, 186], [2, 186]], (x, y) => .06 + ((x + y * 2) % 9 < 1 ? .12 : 0));
    b(76, 106, -4, 141, 2.4, 4, (s) => s < -.1 ? 1.02 : s < .5 ? .5 : .1);
    b(58, 118, -4, 160, 1.4, 2.6, (s) => s < 0 ? .8 : .25);
    b(50, 128, -4, 172, 1, 1.5, () => .5);
    /* the inner face, and the leg in front of it */
    f([[64, 124], [64, 176], [36, 176], [36, 152]], .03);
    f([[74, 107], [92, 118], [92, 190], [40, 190], [58, 140]], (x, y) => .72 - (y - 107) / 600 - Math.max(0, m(x) - 76) * .012 - Math.max(0, 62 - m(x)) * .008);
    f([[47, 142], [60, 172], [30, 190], [0, 190]], .03);
    b(77, 105, -6, 188, 4.4, 8.5, (s) => s < -.72 ? .2 : s < -.2 ? 1.02 : s < .1 ? .74 : s < .8 ? .42 : .18);
    b(47, 142, 61, 174, .8, .8, () => .14);
    f([[61, 174], [22, 184], [20, 190], [64, 190]], .05);
    b(61, 174, 24, 183, 1, 1, () => C("#8c1804"));
  };
  side((x) => x); side((x) => 320 - x);

  /* left: a flask in a clip, a hand lamp; right: a lens, two keys, a card with a clip */
  bar(70, 101, 92, 99, 5, 5, (s, a) => a > .72 && a < .8 ? .1 : round(s) * (a > .8 ? 1.05 : .9)); ball(94, 99, 3, 4.4); bar(78, 92, 80, 108, 1.4, 1.4, () => .3); p.rect(74, 94, 2, 2, C("#f83800"));
  bar(83, 107, 81, 121, 5, 4, (s) => round(s) * .8); ball(83, 105, 5, 3, .1, .8);
  ball(21, 128, 11, 10, .06); fill([[24, 119], [35, 123], [34, 136], [22, 138]], (x) => .1 + (x & 1) * .12); ball(37, 129, 3, 7, .3, 1); bar(17, 137, 14, 148, 2, 2, round);
  ball(3, 153, 7, 6, .15); ball(317, 150, 8, 6, .15);
  ball(227, 97, 6, 5.5, .02, .5); ball(227, 97, 3.4, 3.2, .16, .85); p.dot(225, 95, C("#7cb4fc"));
  for (const x of [198, 212]) { ball(x, 101, 4.4, 4, .3); p.rect(x - 1, 104, 3, 2, metal(.4, 0, 0)); } bar(186, 102, 195, 102, 1, 1, () => .45);
  for (const x of [105, 109, 113]) { p.rect(x, 99 + (x === 113 ? 2 : 0), 2, 6, metal(1, 0, 0)); p.rect(x + 2, 100, 1, 5, metal(.3, 0, 0)); }
  fill([[254, 122], [265, 128], [255, 158], [245, 154]], (x, y) => .04 + (y % 5 === 0 && x % 6 > 2 ? .5 : 0)); bar(265, 128, 255, 158, .7, .7, () => .85);
  cable([[88, 122], [66, 126], [84, 160], [92, 182]], 3, .7); cable([[84, 122], [60, 132], [76, 168], [70, 188]], 2, .5); cable([[236, 122], [256, 134], [236, 166], [244, 188]], 3, .55);

  /* panel: dark blue metal with a lit upper edge */
  fill([[91, 105], [244, 105], [247, 122], [238, 189], [84, 189], [92, 122]], (x, y) => .15 - (y - 105) / 1100 - (x === 122 || x === 203 ? .06 : 0));
  for (let x = 91; x < 245; x++) { const l = 1 - Math.abs(x - 164) / 80; p.dot(x, 105, C(l > .75 ? "#a4d8fc" : l > .4 ? "#6c9ce0" : l > .15 ? "#3c5cb0" : "#24408c")); p.dot(x, 106, metal(.1, x, 0)); }
  const box = (x, y, w, h, up, down, inside) => { p.rect(x, y, w, h, metal(down, 0, 0)); p.rect(x, y, w, 1, metal(up, 0, 0)); p.rect(x, y, 1, h, metal(up, 0, 0)); if (inside != null) p.rect(x + 1, y + 1, w - 2, h - 2, inside); };
  const BLACK = C("#000000");
  for (const x of [100, 171]) { p.rect(x, 107, 47, 12, C("#a82008")); p.rect(x + 1, 108, 45, 10, metal(.16, 0, 0)); p.rect(x, 110, 1, 6, metal(.16, 0, 0)); }
  p.rect(103, 109, 32, 3, BLACK); p.rect(103, 114, 32, 3, BLACK); p.rect(137, 108, 9, 10, BLACK); p.rect(172, 108, 9, 10, BLACK); p.rect(183, 109, 32, 3, BLACK); p.rect(183, 114, 32, 3, BLACK);
  box(148, 107, 22, 12, .72, .5, BLACK); box(219, 107, 25, 12, .38, .16, metal(.1, 0, 0));
  /* guard: plate, disc, switch */
  fill([[87, 130], [121, 130], [121, 162], [112, 181], [92, 181]], (x, y) => .7 - (y - 130) / 190 - (x - 87) / 400); for (let x = 86; x < 121; x++) { p.dot(x, 130, metal(.92, x, 0)); } for (let y = 131; y < 170; y++) p.dot(119, y, metal(.95, 0, y));
  for (const [x, y] of [[90, 133], [115, 133], [90, 158], [115, 158]]) { p.rect(x, y, 2, 2, metal(.2, 0, 0)); p.dot(x, y, metal(.95, 0, 0)); }
  p.disc(103, 147, 15, 14.8, metal(.3, 0, 0)); p.disc(102.6, 146.6, 14.4, 14, metal(.62, 0, 0), .93);
  box(97, 163, 19, 19, .82, .35, metal(.24, 0, 0)); p.rect(100, 165, 6, 15, BLACK); p.rect(100, 165, 6, 1, metal(.5, 0, 0));
  p.rect(103, 183, 5, 6, metal(.6, 0, 0)); p.rect(104, 183, 2, 6, metal(.95, 0, 0));
  box(94, 121, 23, 8, .25, .1, null);
  /* the middle screen: a thick rounded frame */
  const rounded = (x0, y0, x1, y1, r, f) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const u = Math.max(x0 + r - x - .5, x + .5 - x1 + r, 0), v = Math.max(y0 + r - y - .5, y + .5 - y1 + r, 0); if (u * u + v * v <= r * r) p.dot(x, y, f(x, y)); } };
  rounded(119, 121, 204, 175, 8, () => BLACK);
  rounded(120, 120, 203, 174, 8, (x, y) => metal(y < 122 ? .7 : x > 199 ? .95 : x < 123 ? .5 : .3, x, y));
  rounded(122, 122, 200, 173, 7, (x, y) => metal(y < 124 ? .16 : x < 124 ? .2 : .22, x, y));
  rounded(124, 125, 198, 172, 5, (x, y) => metal(y < 126 ? .58 : y > 169 ? .98 : x > 196 ? .4 : .34, x, y));
  rounded(125, 126, 197, 170, 5, () => C("#000414"));
  for (const x of [118, 199]) { fill([[x, 169], [x + 8, 168], [x + 8, 174], [x + 3, 177], [x, 176]], (a, b) => .95 - (b - 168) * .06); p.rect(x + 3, 171, 2, 2, metal(.3, 0, 0)); }
  /* speed, clock and the small windows */
  box(129, 174, 41, 12, .5, .2, metal(.14, 0, 0)); box(172, 174, 20, 9, .3, .42, BLACK);
  box(204, 120, 28, 29, .3, .5, metal(.5, 0, 0)); for (const x of [205, 214, 223]) p.rect(x, 121, 8, 18, BLACK); p.rect(205, 139, 26, 9, metal(.62, 0, 0)); p.rect(205, 147, 26, 1, metal(.4, 0, 0)); p.rect(213, 139, 1, 8, C("#a08010")); p.rect(222, 139, 1, 8, C("#a08010"));
  box(206, 151, 27, 13, .4, .8, metal(.13, 0, 0)); box(214, 165, 15, 9, .32, .3, BLACK); box(209, 176, 21, 10, .3, .5, BLACK);
  for (const [x, y] of [[234, 124], [234, 140], [207, 168], [233, 168], [206, 184], [126, 178], [194, 178]]) { p.dot(x, y, metal(.7, 0, 0)); p.dot(x + 1, y + 1, metal(.05, 0, 0)); }
  for (const y of [122, 128, 134]) box(234, y, 5, 4, .3, .12, metal(.18, 0, 0));
  /* pipes and shadow along the floor */
  for (let x = 0; x < 320; x++) { if (x > 86 && x < 236) continue; const y = 183 + Math.sin(x * .19) * 1.6 + Math.sin(x * .07) * 1.5; for (let j = 0; j < 7; j++) p.dot(x, y + j, metal(j === 0 ? .55 + .3 * Math.sin(x * .8) : j === 3 && x % 5 < 3 ? .4 : .05, x, y | 0)); }
  p.rect(0, 188, 320, 2, BLACK);
  p.rect(0, 190, 320, 10, C("#182848"));

  const big = new Pic();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) big.px[y * W + x] = p.px[Math.floor(y / 2.4) * 320 + (x >> 1)];
  return big;
}
const API = { W, H, C, Pic, width, cockpit };
if (typeof module === "object") module.exports = API; else window.PAINT = API;
})();
