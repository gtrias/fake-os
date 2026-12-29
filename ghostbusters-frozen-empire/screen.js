"use strict";
/* The picture on the glass. All places are units of the straightened frames: the frame 1200 × 900 between the corners of the green border
   of film frame 03; the design frame was laid over it by the sixteen small crosses (compare/README.md). */
if (typeof module !== "undefined") { Object.assign(globalThis, require("./type.js"), require("./things.js"), require("./words.js"), { BAND: require("./works.js").BAND, GRID: require("./works.js").GRID }); }
const FULL = { box: [-75, -46, 1350, 992], left: 0, mid: 0, right: 0, narrow: false }, NARROW = { box: [-14, 42, 708, 884], left: -132, mid: -268, right: -356, narrow: true };
const C = { line: "#5fe39c", pale: "#86f0c4", box: "#4fca88", dim: "#2c8a50", deep: "#165232", white: "#eef6f0", bar: "#54423a", dash: "#8d6a3e", cream: "#d3a76c", orange: "#e2682c", salmon: "#b8604a", yellow: "#edc63c", yl: "#ecc65a", red: "#e22c26", rl: "#f0584a", blue: "#9ecbe8" };
const RULER = { top: 230, bottom: 724, left: 573, right: 629 }, RAMP = (p) => (p / 100) ** .68, HIGH = (p) => 724 - p * 4.94;
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

class Screen {
  constructor(make) { this.make = make; this.still = make(1, 1); this.low = make(1, 1); this.lower = make(1, 1); this.key = ""; }
  fit(w, h, narrow) {
    if (w === this.w && h === this.h && narrow === this.a?.narrow) return; const a = this.a = narrow ? NARROW : FULL, [x, y, bw, bh] = a.box; this.w = w; this.h = h; this.k = Math.min(w / bw, h / bh); this.ox = (w - bw * this.k) / 2 - x * this.k; this.oy = (h - bh * this.k) / 2 - y * this.k; this.cx = x + bw / 2; this.cy = y + bh / 2; this.rx = bw / 2; this.ry = bh / 2; this.key = "";
    for (const [c, d] of [[this.still, 1], [this.low, 7], [this.lower, 26]]) { c.width = Math.max(1, Math.ceil(w / d)); c.height = Math.max(1, Math.ceil(h / d)); }
  }
  /* From units to the canvas, with the curve of the glass. */
  at(x, y) { const u = (x - this.cx) / this.rx, v = (y - this.cy) / this.ry; return [this.ox + (this.cx + (x - this.cx) * (1 - .013 * v * v)) * this.k, this.oy + (this.cy + (y - this.cy) * (1 - .021 * u * u)) * this.k]; }
  from(X, Y) { let x = (X - this.ox) / this.k, y = (Y - this.oy) / this.k; const x0 = x, y0 = y; for (let i = 0; i < 3; i++) { const u = (x - this.cx) / this.rx, v = (y - this.cy) / this.ry; x = this.cx + (x0 - this.cx) / (1 - .013 * v * v); y = this.cy + (y0 - this.cy) / (1 - .021 * u * u); } return [x, y]; }
  /* ---- pens ---- */
  dot(c, x, y, w, h) { const [X, Y] = this.at(x + w / 2, y + h / 2), W = Math.max(1, w * this.k + .35), H = Math.max(1, h * this.k + .35); c.fillRect(X - W / 2, Y - H / 2, W, H); }
  path(c, p) { c.beginPath(); p.forEach(([x, y], i) => { if (!i) return c.moveTo(...this.at(x, y)); const [a, b] = p[i - 1], n = Math.ceil(Math.hypot(x - a, y - b) / 60); for (let j = 1; j <= n; j++) c.lineTo(...this.at(a + (x - a) * j / n, b + (y - b) * j / n)); }); }
  line(c, color, w, ...p) { c.strokeStyle = color; c.lineWidth = Math.max(.8, w * this.k); this.path(c, p); c.stroke(); }
  area(c, color, x0, y0, x1, y1) { c.fillStyle = color; this.path(c, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]); c.fill(); }
  frame(c, color, w, x0, y0, x1, y1) { this.line(c, color, w, [x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]); c.closePath(); }
  ring(c, color, x, y, r, w) { const [X, Y] = this.at(x, y); c.beginPath(); c.arc(X, Y, r * this.k, 0, 7); if (w) { c.strokeStyle = color; c.lineWidth = Math.max(.8, w * this.k); c.stroke(); } else { c.fillStyle = color; c.fill(); } }
  /* side: -1 from x on, 0 around x, 1 up to x; y is the middle of the line */
  text(c, font, s, x, y, wide, high, color, side = -1) { const x0 = side < 0 ? x : side ? x - s.length * wide : x - s.length * wide / 2; c.fillStyle = color; letters(font, s, wide, high, (a, b, w, h) => this.dot(c, x0 + a, y - high / 2 + b, w, h)); }
  small(c, s, x, y, color = C.white, side = -1) { const n = this.a.narrow ? 1.5 : 1.1; this.text(c, SMALL, s, x, y, 8.8 * n, 14 * n, color, side); }
  halo(c, x, y, rx, ry, color, a) { const [X, Y] = this.at(x, y); c.save(); c.translate(X, Y); c.scale(rx * this.k, ry * this.k); const g = c.createRadialGradient(0, 0, .35, 0, 0, 1); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }

  /* ---- what stands still; painted again only when a label or a colour changes ---- */
  paint(b, tabs, alarm) {
    const { still, a, k } = this, key = [b.job, tabs.join(), alarm].join("|"); if (key === this.key) return; this.key = key; this.stills = (this.stills ?? 0) + 1;
    const c = still.getContext("2d"), n = a.narrow, { w, h } = this; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over";
    c.fillStyle = "#071013"; c.fillRect(0, 0, w, h); const [bx, by, bw, bh] = a.box;
    this.halo(c, 480 + a.mid, 260, 620, 420, "46,72,84", .7);
    /* the green light at the edges of the glass */
    for (const [x0, y0, x1, y1, s] of [[0, 0, .2, 0, .42], [1, 0, .82, 0, .36], [0, 0, 0, .3, .3], [0, 1, 0, .72, .34]]) { const g = c.createLinearGradient(x0 * w, y0 * h, x1 * w, y1 * h); g.addColorStop(0, `rgba(48,140,78,${s})`); g.addColorStop(.45, `rgba(30,96,58,${s * .4})`); g.addColorStop(1, "rgba(20,70,44,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(150,190,190,${.08 + .22 * hash(i, 3)})`; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, Math.max(1, 1.6 * k), Math.max(1, 1.3 * k)); }
    /* crosses, and their weaker second row */
    for (const [xs, dx] of [[[113, 228, 343, 458], a.left], [[755, 870, 985, 1093], a.right]]) for (const x of xs) for (const y of [263, 385, 504, 626]) this.cross(c, x + dx, y, 8, "#2f9a56", 1.7);
    for (const [xs, dx] of [[[142, 244, 347, 449], a.left], [[776, 878, 977, 1080], a.right]]) for (const x of xs) for (const y of [284, 392, 497, 605]) this.cross(c, x + dx, y, 6, "#143d2a", 3);
    c.fillStyle = "#58e07c"; this.dot(c, 928 + a.right, 260, 6, 15); if (!n) { this.dot(c, 1101, 444, 15, 6); this.dot(c, 737, 444, 15, 6); }
    n ? this.headNarrow(c, b) : this.head(c, b); this.box(c); if (b.phase !== "end") this.ruler(c); this.floor(c); if (!n) this.sides(c, alarm); this.tabs(c, tabs);
    this.split(c);
  }
  cross(c, x, y, r, color, w) { this.line(c, color, w, [x - r, y], [x + r, y]); this.line(c, color, w, [x, y - r], [x, y + r]); }
  head(c, b) {
    const L = -22, R = 1221, l = (...p) => this.line(c, C.line, 2.4, ...p);
    this.area(c, "rgba(20,74,48,.45)", L, -10, R, 140);
    l([L, 908], [L, -10], [R, -10], [R, 908]); l([L, 33], [1100, 33]); l([L, 40], [1100, 40]); l([L, 64], [R, 64]); l([L, 70], [365, 70]); l([838, 70], [R, 70]); l([1100, -10], [1100, 64]); l([1107, -10], [1107, 64]); l([L, 138], [361, 138], [361, 70]); l([842, 70], [842, 140], [R, 140]);
    this.area(c, C.box, L + 5, 76, 356, 107); this.area(c, C.box, 848, 76, 1214, 110);
    this.small(c, "COAX 2 - TANSY ROW 19.40", 0, 15); this.small(c, "REPAIR BENCH - NO. 07/3", 1092, 15, C.white, 1); this.small(c, "DOOR 0.0", 1210, 15, C.white, 1); this.small(c, "TR-2", 1128, 47, C.line); this.small(c, "118", 1206, 47, C.white, 1);
    ["TAG", "LAMP", "HUSH", "BENCH", "TEA"].forEach((s, i) => this.small(c, s, [2, 80, 152, 230, 324][i], 52));
    this.small(c, `NO. ${b.job + 1} - ${THINGS[b.guest.id].the.slice(4).toUpperCase()}`, -8, 91, "#f6fff8"); this.small(c, "SLOW COAXER", 234, 91, "#f6fff8"); this.small(c, "VIEW: INSIDE", -6, 123);
    this.small(c, "THING", 988, 125); this.text(c, SMALL, "<", 1102, 125, 9.6, 15, C.white); this.area(c, C.line, 1132, 114, 1156, 136); this.small(c, `${b.job + 1}`, 1139, 125, "#0c3320"); this.small(c, "/ 3", 1163, 125); this.text(c, SMALL, ">", 1200, 125, 9.6, 15, C.white);
    for (const [x0, x1, y] of [[117, 451, 157], [765, 1094, 160]]) { this.line(c, "#2f7a52", 4, [x0, y], [x1, y]); this.line(c, "#2f7a52", 2, [x0 + 1, y + 9], [x0 + 1, y], [x0 + 10, y]); this.line(c, "#2f7a52", 2, [x1 - 1, y + 9], [x1 - 1, y], [x1 - 10, y]); }
  }
  headNarrow(c, b) { this.line(c, C.line, 2.4, [2, 138], [97, 138]); this.line(c, C.line, 2.4, [570, 138], [680, 138]); this.small(c, `NO. ${b.job + 1}`, 14, 92); this.small(c, "OF 3", 14, 118); this.small(c, "COAX", 666, 92, C.white, 1); this.small(c, "19.40", 666, 118, C.white, 1); }
  /* the bar in its frame, and the small box that hangs from it */
  box(c) {
    const m = this.a.mid, l = (...p) => this.line(c, C.pale, 2.6, ...p.map(([x, y]) => [x + m, y]));
    this.area(c, "#0b1f1b", 365 + m, 64, 838 + m, 146); l([365, 70], [838, 70], [838, 146], [711, 146]); l([493, 146], [365, 146], [365, 70]); l([365, 138], [838, 138]);
    this.area(c, C.bar, 372 + m, 76, 832 + m, 132); c.fillStyle = C.dash; for (let x = 374; x < 828; x += 25) for (const y of [77, 125]) this.dot(c, x + m, y, 13, 6);
    this.area(c, "#09191a", 495 + m, 140, 709 + m, 200); l([493, 138], [493, 201], [711, 201], [711, 138]); this.text(c, BIG, "%", 674 + m, 172, 20, 26, C.line);
  }
  ruler(c) {
    const m = this.a.mid, { top, bottom, left, right } = RULER, l = (...p) => this.line(c, C.line, 3, ...p.map(([x, y]) => [x + m, y])), lab = (s, x, y, color = C.line) => this.small(c, s, x + m, y, color, x < 600 ? 1 : -1);
    l([left - 9, top], [left, top], [left, bottom], [left - 9, bottom]); l([right + 9, top], [right, top], [right, bottom], [right + 9, bottom]);
    for (let i = 1; i < 18; i++) { const y = top + i * 27.45, r = i % 2 ? 6 : 9; l([left - r, y], [left, y]); l([right, y], [right + r, y]); }
    lab("F4", 557, 314); lab("D5", 557, 504, C.white); lab("F7", 557, 669, C.white); lab("E4", 647, 291); lab("B2", 647, 397, C.white); lab("F5", 647, 450, C.white); lab("G5", 647, 614);
    if (this.a.narrow) return; lab("(3){SH}", 556, 231, C.white); lab("HM(0)=OK", 652, 231, C.white); lab("KN {3/3}  (1 2  * S)", 556, 724, C.white); lab("QT{0-5}", 652, 724, C.white);
  }
  floor(c) { if (this.a.narrow) return; this.line(c, "#1d6a3a", 1.4, [795, 678], [1056, 678], [1103, 731], [747, 732], [795, 678]); }
  sides(c, alarm) {
    const color = alarm === "fright" ? "#e8743c" : alarm === "gone" ? C.red : C.line, bars = (x) => { for (let i = 0; i < 4; i++) this.frame(c, C.white, 2.4, x + i * 9, 276, x + 5 + i * 9, 292); };
    for (const [x, ys] of [[-10, [257, 356, 429, 504, 650]], [1166, [259, 357, 540]]]) { ["0.207", "2.118", "--/--", "1.640", "--/--"].filter((_, i) => x < 0 || i < 4 && i !== 2).forEach((s, i) => this.small(c, s, x, ys[i], i ? C.white : "#4bcf73")); bars(x < 0 ? -8 : 1176); }
    const w = 3.2; this.frame(c, color, w, 1167, 403, 1215, 492); this.line(c, color, w, [1161, 412], [1161, 484]); this.frame(c, color, w, 1155, 406, 1163, 417); this.frame(c, color, w, 1155, 480, 1163, 491);
    this.line(c, color, 1.3, [1168, 417], [1187, 430], [1214, 430]); this.line(c, color, 1.3, [1168, 478], [1187, 465], [1214, 465]); this.ring(c, color, 1191, 447, 10, 3); this.ring(c, color, 1191, 447, 3.4); for (const t of [0, 2.1, 4.2]) this.ring(c, color, 1191 + 6 * Math.cos(t), 447 + 6 * Math.sin(t), 2.4);
  }
  /* where the three phases begin and end */
  get marks() { return this.a.narrow ? [4, 156, 532, 684] : [-14, 279, 924, 1214]; }
  tabs(c, tabs) {
    const M = this.marks, n = this.a.narrow, L = n ? 2 : -22, R = n ? 686 : 1221, l = (y, w = 2.4) => this.line(c, C.line, w, [L, y], [R, y]);
    this.area(c, "rgba(24,84,54,.4)", L, 755, R, 908); this.area(c, "#0a1b1a", L + 9, 789, R - 9, 851); l(755); l(783); l(853); this.area(c, C.box, L, 858, R, 877); l(903);
    this.area(c, "#2f8552", M[0], 762, M[3], 777);
    if (!n || !tabs[1]) for (const x of M.slice(1, 3)) { this.area(c, "#3f9a63", x - 9, 783, x + 9, 853); this.line(c, C.line, 2, [x - 9, 783], [x - 9, 853]); this.line(c, C.line, 2, [x + 9, 783], [x + 9, 853]); }
    if (n) { this.line(c, C.line, 2.4, [2, 755], [2, 903]); this.line(c, C.line, 2.4, [686, 755], [686, 903]); const s = tabs.find(Boolean); if (s) this.text(c, BIG, s, 344, 821, Math.min(26, 640 / s.length), 34, C.white, 0); return; }
    c.fillStyle = C.dim; for (const [x, y, w] of [[4, 792, 9], [230, 795, 34], [294, 793, 9], [306, 798, 12], [864, 795, 44], [938, 792, 14], [1164, 795, 46]]) this.dot(c, x, y, w, 6);
    [139, 600, 1069].forEach((x, i) => tabs[i] && this.text(c, BIG, tabs[i], x, 825, 20.2, 31, C.white, 0));
    [["LAMP", 0, "1/2"], ["KEY", 146, "04"], ["HUSH", 306, "38 DB"]].forEach(([s, x, v]) => { this.small(c, s, x, 890); this.small(c, v, x + s.length * 9.7 + 8, 890, C.line); }); this.small(c, "BENCH", 1136, 890, C.line, 1); this.small(c, "07 / 3", 1206, 890, C.white, 1);
  }
  /* The colours do not meet at the edges of the glass: red a little larger, blue a little smaller. */
  split(c) {
    const { w, h } = this, img = c.getImageData(0, 0, w, h), d = img.data, line = new Uint8ClampedArray(w * 4), last = w - 1, from = [], part = [];
    for (let x = 0; x < w; x++) { const off = (x - w / 2) * .0032 - .5, r = Math.max(0, Math.min(last, x - off)), b = Math.max(0, Math.min(last, x + off)); from.push(Math.floor(r) * 4, Math.floor(b) * 4 + 2); part.push(r % 1, b % 1); }
    for (let y = 0, o = 0; y < h; y++, o += w * 4) { line.set(d.subarray(o, o + w * 4)); for (let x = 0; x < w; x++) for (let k = 0; k < 2; k++) { const i = from[x * 2 + k], f = part[x * 2 + k], v = line[i]; d[o + x * 4 + k * 2] = f ? v + (line[i + 4] - v) * f : v; } }
    c.putImageData(img, 0, 0);
  }

  /* ---- what moves ---- */
  /* x: { t clock of the picture, out 0…1 how far the guest is, film: places of the frame, beat 0…1 of the heart, look: [x, y] where the guest looks } */
  draw(c, b, x) {
    const { phase } = b, id = b.guest.id, alarm = phase === "fright" || phase === "gone" ? phase : "", T = Math.floor(x.t * 9);
    const tabs = phase === "find" || phase === "ball" ? [GLASS.find, "", ""] : phase === "coax" || alarm ? ["", GLASS.coax, ""] : phase === "out" || phase === "home" ? ["", GLASS.out, ""] : phase === "end" ? ["", GLASS.end, ""] : ["", "", ""];
    this.paint(b, tabs, alarm); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.imageSmoothingEnabled = true; c.drawImage(this.still, 0, 0);
    if (phase === "off") { c.fillStyle = "rgba(2,8,7,.9)"; c.fillRect(0, 0, this.w, this.h); this.text(c, BIG, "COAX", this.cx, this.cy - 16, 44, 62, "#3f9a63", 0); this.small(c, "TANSY ROW REPAIRS", this.cx, this.cy + 42, "#2f7a4c", 0); return this.bloom(c); }
    this.bar(c, b); this.pins(c, b, x); if (phase !== "end") this.scale(c, b, x); if (!this.a.narrow) this.small(c, x.film || !alarm && b.fear < .01 ? "0.093" : b.fear.toFixed(3), -10, 577, C.orange); if (!this.a.narrow) this.small(c, "0.093", 1166, 614, C.orange);
    if (phase === "warm") this.warm(c, b, x);
    else if (phase === "find") { this.thing(c, id, "block", T, 1); this.window(c, b, x, T); }
    else if (phase === "ball" || phase === "fright" || phase === "gone") { this.ball(c, T, phase === "ball" ? b.knocks / 3 : 1); if (phase === "ball") this.window(c, b, x, T); }
    else if (phase === "coax") { this.thing(c, id, "sparse", T, b.prog / 100); this.stream(c, b, x); }
    else if (phase === "end") ["toaster", "pot", "clock"].forEach((g, i) => this.guest(c, g, 1, T, x, .62, [215, 600, 985][i] + (this.a.narrow ? [-100, -256, -412][i] : 0)));
    else { this.thing(c, id, "amber", T, 1); this.guest(c, id, x.out, T, x, 1, 905 + this.a.right); this.heart(c, b, x); }
    if (alarm) this.alarm(c, alarm, x);
    this.bloom(c);
  }
  bar(c, b) {
    const p = b.phase === "find" ? b.found : b.phase === "coax" ? b.prog : b.phase === "out" || b.phase === "home" || b.phase === "end" ? 100 : 0, m = this.a.mid, M = this.marks, done = p >= 100;
    if (p > 0) { const x1 = 372 + 460 * RAMP(p); this.area(c, C.cream, 372 + m, 76, x1 + m, 132); c.fillStyle = "#b98e58"; for (let x = 374; x < x1 - 8; x += 25) for (const y of [77, 125]) this.dot(c, x + m, y, 13, 5); }
    const s = b.phase === "warm" ? "0" : b.phase === "find" || b.phase === "coax" ? String(Math.floor(p)) : done ? "DONE" : ""; if (s) this.text(c, BIG, s, 600 + m - (done ? 8 : 0), 172, 24, 37, C.white, 0);
    const fill = (i, f, color, rest) => { const w = M[i + 1] - M[i]; if (rest) this.area(c, rest, M[i], 762, M[i + 1], 777); if (f > 0) this.area(c, color, M[i], 762, M[i] + w * f, 777); };
    if (b.phase === "find") fill(0, p / 100, C.cream, "#a04a30"); else if (b.phase === "ball") fill(0, 1, C.salmon); else if (b.phase !== "warm") { fill(0, 1, "#6cd0ae"); if (b.phase === "coax") fill(1, p / 100, "#d09058", "#a04a30"); else if (done) fill(1, 1, "#6cd0ae"); }
  }
  /* the seven pins: higher when somebody is near, or with the power */
  pins(c, b, x) {
    if (this.a.narrow) return; const lift = x.film ? 0 : b.phase === "find" ? b.near * 20 : b.power * .22;
    const pin = (px, top, foot, color, i) => { const y = top - lift * (.6 + .4 * (x.still ? 1 : Math.sin(x.t * 3 + i * 1.7))); c.fillStyle = color; this.dot(c, px - 10, y, 20, 9); this.dot(c, px - 6, y + 9, 12, 4); this.dot(c, px - 7, y + 13, 4.4, foot - y - 18); this.dot(c, px + 1, y + 13, 6, foot - y - 14); this.dot(c, px - 15, foot - 4, 9, 6); this.dot(c, px + 6, foot - 4, 9, 6); this.dot(c, px - 8, foot + 2, 16, 4); };
    [[859, 635, 688], [923, 635, 688], [990, 635, 688]].forEach((p, i) => pin(...p, "#247a3c", i + 4)); [[814, 650, 703], [885, 658, 712], [960, 658, 712], [1031, 648, 704]].forEach((p, i) => pin(...p, "#52dc72", i));
  }
  /* what moves between the two guides: the power, the bracket it likes, the ring where it is too loud */
  scale(c, b, x) {
    const m = this.a.mid, live = !x.film && (b.phase === "coax" || b.phase === "fright" || b.phase === "gone"), alone = b.alone && b.idle > 1.5, dot = live ? HIGH(b.power) : 577, ring = live ? HIGH(b.guest.loud) : 252, up = live ? HIGH(b.calm + BAND) : 287, low = live ? HIGH(b.calm - BAND) : 343, col = "#7fe6e6", inside = live && !alone && b.phase === "coax" && Math.abs(b.power - b.calm) <= BAND;
    c.fillStyle = col; const v = (y0, y1) => { for (let y = y0; y < y1; y += 6.6) this.dot(c, 599.5 + m, y, 3, 3.4); }, hor = (x0, x1, y) => { for (let q = x0; q < x1; q += 5.6) this.dot(c, q + m, y - 1.6, 3, 3); };
    if (!alone) { if (live) { c.globalAlpha = inside ? .42 : .16; this.area(c, col, 576 + m, up, 626 + m, low); c.globalAlpha = 1; c.fillStyle = inside ? "#d6ffff" : col; } hor(579, 602, up); hor(579, 602, low); if (live) { hor(602, 626, up); hor(602, 626, low); } }
    if (!live) { v(up, 558); v(612, 696); hor(601, 628, 698); } else if (!alone) { if (dot - 14 > low) v(low, dot - 12); } 
    this.ring(c, live && b.power > b.guest.loud ? C.red : C.line, 600.5 + m, ring, 5.4, 3); this.small(c, "LOUD", 601 + m, ring + 17, C.white, 0); this.ring(c, inside ? "#d6ffe6" : "#62e08c", 601 + m, dot, live ? 9 : 7.4); if (!live || dot < 700 && dot > ring + 40 && !inside) this.small(c, "NOW", 601 + m, dot + 18, "#62e08c", 0);
  }
  warm(c, b, x) {
    const m = this.a.mid, box = (x0, y0, x1, y1, s) => { this.area(c, "#0a1215", x0 + m, y0, x1 + m, y1); this.frame(c, C.line, 2.6, x0 + m, y0, x1 + m, y1); c.fillStyle = C.line; this.dot(c, x0 + m + 3, y0 + 3, 14, 9); this.text(c, BIG, s, (x0 + x1) / 2 + m, (y0 + y1) / 2 + 2, 22.6, 34, C.white, 0); };
    const s = GLASS.warm[0]; box(416, 330, 757, 428, x.still ? s : s.slice(0, 11 + Math.floor(b.at * 3) % 3).padEnd(13)); box(396, 450, 771, 547, GLASS.warm[1]);
  }
  /* the thing on the bench: "block" while it is searched, "sparse" while somebody leaves it, "amber" when it is empty */
  thing(c, id, how, T, p) {
    const dx = this.a.left, [w, h] = DOT;
    if (how !== "sparse") this.halo(c, 290 + dx, 470, 190, 200, how === "block" ? "214,140,60" : "170,80,30", how === "block" ? .5 : .28);
    for (const d of DOTS[id]) {
      const f = hash(d.i, d.j, T >> 1) < .06; let color;
      if (how === "block") color = d.what === 2 ? "#fffaf0" : d.what === 3 ? "#8a5a2c" : d.r < .06 ? "#c39455" : "#d6aa68";
      else if (how === "sparse") { // the dots grow thin as it leaves, most of all below
        const gone = .22 + p * .22 + d.low * d.low * .42, r = f ? hash(d.i, d.j, T) : d.r; if (d.what === 3 || r < gone - .24) continue; color = r < gone ? "#5d4a3c" : r > .82 || d.what === 2 ? "#fbf4e8" : r > .62 ? "#d9c4a6" : "#ab9378"; }
      else { const v = d.n * .75 + (f ? hash(d.i, d.j, T) : d.r) * .5 - d.low * .22; if (v < .16) continue; color = d.what === 3 ? "#54301c" : d.what === 2 ? "#ffdca4" : v > .82 ? "#fbc988" : v > .6 ? "#eaa35e" : v > .38 ? "#bf7038" : "#7a4222"; }
      c.fillStyle = color; this.dot(c, d.x - w / 2 + dx, d.y - h / 2, w, h);
    }
    if (how === "sparse" && p > .3) this.eyes(c, 290 + dx, { pot: 420, toaster: 460, clock: 440 }[id], 27, 1, T, "#dff4ff", Math.min(1, (p - .3) * 4));
  }
  /* two small lights that look out of the thing */
  eyes(c, x, y, gap, s, T, color, a) { const shut = T % 41 < 2; c.globalAlpha = a; for (const q of [-gap, gap]) { c.fillStyle = "#0a1a26"; this.dot(c, x + q - 15 * s, y - 15 * s, 30 * s, 30 * s); c.fillStyle = color; this.dot(c, x + q - 8 * s, y - (shut ? 2 : 10) * s, 16 * s, (shut ? 4 : 20) * s); } c.globalAlpha = 1; }
  ball(c, T, open) {
    const dx = this.a.left, [w, h] = DOT; this.halo(c, 290 + dx, 465, 172, 192, "226,120,30", .6); c.fillStyle = "rgba(104,58,20,.86)"; c.beginPath(); { const [X, Y] = this.at(290 + dx, 465); c.ellipse(X, Y, 121 * this.k, 139 * this.k, 0, 0, 7); c.fill(); }
    for (const d of BALL) { const f = hash(d.i, d.j, T) < .07, e = Math.hypot((d.x - 290) / 128, (d.y - 465) / 146), v = d.n * .95 + (f ? hash(d.j, d.i, T) : d.r) * .78 - d.low * .62 - (e > .8 ? .2 : 0) + .02; if (v < .22 && e < .93 || v < 0) continue; c.fillStyle = v > 1.06 ? "#f7ee96" : v > .8 ? "#f0d62a" : v > .6 ? "#dfa61f" : v > .4 ? "#c96c1c" : "#8f4214"; this.dot(c, d.x - w / 2 + dx, d.y - h / 2, w, h); }
  }
  /* the white frame that searches: it draws itself side by side, and it is whole when somebody is there */
  window(c, b, x, T) {
    const dx = this.a.left, ball = b.phase === "ball", [X, Y] = ball ? [292, 490] : [290 + (b.win[0] - 3) * 34, 470 + (b.win[1] - 3) * this.reach(b.guest.id)], u = 25, sides = ball ? [0, 1, 3, 4][b.knocks] : b.on ? 4 : 1 + (x.still ? 2 : (T >> 1) % 4);
    const p = [[X - u, Y + u], [X - u, Y - u + 2], [X + u, Y - u + 2], [X + u, Y + u], [X - u, Y + u]].map(([q, y]) => [q + dx, y]); if (sides) { if (!ball) this.line(c, "rgba(40,20,4,.55)", 13, ...p.slice(0, sides + 1)); this.line(c, "#ffffff", 7, ...p.slice(0, sides + 1)); }
    if (!ball && b.on) this.eyes(c, X + dx, Y + 1, 10, .55, T, "#dff4ff", 1);
    if (ball) { const n = this.a.narrow, lx = n ? 436 : 745; this.small(c, "KNOCK, SLOWLY", lx, 290); this.small(c, `${b.knocks} OF 3`, lx, n ? 318 : 312); }
  }
  reach(id) { return id === "toaster" ? 30 : 46; } // the pot and the clock are taller
  /* a few blue dots cross over while it is coming */
  stream(c, b, x) { const n = Math.round(b.prog / 100 * 9), dx = this.a.left, to = this.a.right; for (let i = 0; i < n; i++) { const u = ((x.still ? 0 : x.t * (.09 + .05 * hash(i, 8))) + hash(i, 7)) % 1, y = 440 + 110 * Math.sin(i * 2.4) - 60 * Math.sin(u * 3.1); c.globalAlpha = .75 * Math.sin(u * 3.14); c.fillStyle = C.blue; this.dot(c, (330 + dx) * (1 - u) + (860 + to) * u, y, DOT[0], DOT[1]); } c.globalAlpha = 1; }
  /* the guest: its dots leave the thing and find their place at the right */
  guest(c, id, p, T, x, s, cx) {
    const g = GHOST[id], [w, h] = DOT, base = 620, hop = x.still ? 0 : Math.round(Math.abs(Math.sin(x.t * 1.9 + cx)) * 1.4) * 6.4, X = (q) => cx + (q - 905) * s, Y = (y) => base + (y - base) * s - hop; if (p <= 0) return;
    if (p > .4) this.halo(c, cx, Y(g.mid), (g.mid < 450 ? 180 : 190) * s, (g.mid < 450 ? 250 : 190) * s, "70,130,190", .5 * smooth((p - .4) * 2)); const thing = DOTS[id];
    g.dots.forEach((d, i) => {
      const u = x.still ? 1 : smooth(p * 1.9 - d.r * .9), f = hash(d.i, d.j, T) < .1, v = d.n * .8 + (f ? hash(d.j, d.i, T) : d.r) * .5 - d.low * .12; if (v < .2 && s === 1) return; if (x.still) c.globalAlpha = p; const o = thing[(i * 7) % thing.length], qx = u < 1 ? (o.x + this.a.left) * (1 - u) + X(d.x) * u : X(d.x), qy = u < 1 ? o.y * (1 - u) + Y(d.y) * u - 70 * Math.sin(u * 3.14) * d.r : Y(d.y);
      c.fillStyle = v > .96 ? "#e2f4ff" : v > .74 ? "#90c4e2" : v > .5 ? "#5c93bd" : "#355f88"; this.dot(c, qx - w * s / 2, qy - h * s / 2, w * s, h * s);
    });
    if (p > .75) { const shut = T % 37 < 2 && !x.still, k = g.face * s, [lx, ly] = x.look ?? [0, 0]; c.globalAlpha = smooth((p - .75) * 4); for (const [ex, ey] of g.eyes) { c.fillStyle = "#0c1f33"; this.dot(c, X(ex) - 13 * k, Y(ey) - (shut ? 2 : 17 * g.face) * s, 26 * k, (shut ? 5 : 34 * g.face) * s); if (!shut) { c.fillStyle = "#ffffff"; this.dot(c, X(ex) - 6 * s + lx * 6 * s, Y(ey) - 11 * s + ly * 6 * s, 10 * s, 11 * s); } } c.fillStyle = "#0c1f33"; const [mx, my] = g.mouth; this.dot(c, X(mx) - 10 * s, Y(my), 20 * s, 5 * s); this.dot(c, X(mx) - 14 * s, Y(my) - 5 * s, 5 * s, 5 * s); this.dot(c, X(mx) + 9 * s, Y(my) - 5 * s, 5 * s, 5 * s); c.globalAlpha = 1; }
  }
  heart(c, b, x) {
    const n = this.a.narrow, y = 688, q = 1 + .16 * (x.beat ?? 0), h = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"], X = n ? 40 : 22, u = 5.8 * q; c.fillStyle = "#ee6a4c"; h.forEach((r, j) => [...r].forEach((v, i) => { if (v === "1") this.dot(c, X + (i - 3.5) * u, y - 3 * 6.4 * q + j * 6.4 * q, u, 6.4 * q); }));
    const e = n ? 68 : 58; this.line(c, "#ee6a4c", 2.6, [e, 694], [e + 22, 694], [e + 29, 662], [e + 38, 712], [e + 46, 694], [e + 64, 694]); this.text(c, BIG, String(b.guest.pulse), e + 40, 680, 15, 25, C.white);
  }
  alarm(c, kind, x) {
    const red = kind === "gone", s = GLASS[kind], m = this.a.narrow, line = red ? C.red : C.yellow, fill = red ? C.rl : C.yl, x0 = m ? 6 : red ? 171 : 211, x1 = m ? 682 : red ? 1029 : 988, y0 = red ? 391 : 384, y1 = red ? 504 : 511, side = m ? 0 : red ? 100 : 144, wide = m ? 640 / s.length : red ? 31 : 40.5, high = m ? 60 : 60, dim = !x.still && x.at % 1 > .82 ? .55 : 1;
    for (let i = 2; i < 34; i += 2) this.frame(c, `rgba(${red ? "214,30,24" : "214,120,24"},${.5 * (1 - i / 34) ** 1.7})`, 2.6, x0 - i, y0 - i, x1 + i, y1 + i); this.area(c, red ? "#1c0f12" : "#241d1a", x0, y0, x1, y1); for (let i = 1; i < 36; i += 2) this.frame(c, `rgba(${red ? "226,44,38" : "214,130,30"},${.42 * (1 - i / 36) ** 1.6})`, 2.4, x0 + i, y0 + i, x1 - i, y1 - i);
    c.globalAlpha = dim; const W = red ? 9 : 4.6; this.frame(c, line, W, x0, y0, x1, y1); if (side) { this.line(c, line, W, [x1 - side, y0], [x1 - side, y1]); if (red) this.line(c, line, W, [x0 + side, y0], [x0 + side, y1]); else this.line(c, line, W, [x1 - side - 9, y0], [x1 - side - 9, y1]); }
    const left = red ? x0 + side : x0, right = side ? x1 - side - (red ? 0 : 9) : x1, tx = m ? 344 : (left + right) / 2; this.text(c, BIG, s, tx + 3.4, 450.4, wide, high, "#ffffff", 0); this.text(c, BIG, s, tx, 447, wide, high, fill, 0);
    if (side) { this.sign(c, x1 - side / 2, red ? 62 : 96, fill); if (red) this.sign(c, x0 + side / 2, 62, fill); } c.globalAlpha = 1;
  }
  /* the warning sign, in ten steps */
  sign(c, x, w, color) { const n = 10, h = w * .72; for (let i = 0; i < n; i++) { const r = w / 2 * (i + .8) / n, y = 447 - h / 2 + i * h / n; c.fillStyle = "#ffffff"; this.dot(c, x + r - 2, y + 2, 5, h / n); c.fillStyle = color; this.dot(c, x - r, y, r * 2, h / n + .6); } c.fillStyle = "#ffffff"; this.dot(c, x - w / 2 + 2, 447 + h / 2, w, 4); this.dot(c, x - w * .05, 447 - h * .16, w * .1, h * .36); this.dot(c, x - w * .05, 447 + h * .28, w * .1, h * .1); }
  /* light that spreads in the glass: the picture, very small, laid over itself twice */
  bloom(c) {
    const { low, lower, w, h } = this, a = low.getContext("2d"), b = lower.getContext("2d"); a.globalCompositeOperation = b.globalCompositeOperation = "copy"; a.drawImage(c.canvas, 0, 0, low.width, low.height); b.drawImage(low, 0, 0, lower.width, lower.height);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = .17; c.drawImage(low, 0, 0, w, h); c.globalAlpha = .2; c.drawImage(lower, 0, 0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
}
if (typeof module !== "undefined") module.exports = { Screen, FULL, NARROW, RAMP, HIGH };
