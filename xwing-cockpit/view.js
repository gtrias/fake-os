"use strict";
/* Draws one picture of the flight: stars and flat shapes outside, then the painted cockpit, then the live instruments.
   Positions and colours were read on the frames, brought to 640 × 480. */
(() => {
const node = typeof module === "object", P = node ? require("./paint.js") : window.PAINT, S = node ? require("./shapes.js") : window.SHAPES, R = node ? require("./flight.js") : window.FLIGHT;
const { W, H, C, Pic, width } = P, { axes } = R, { sub, dot } = R.vec;
const K = Object.fromEntries(Object.entries({
  black: "#000000", glass: "#000414", idle: "#0c1420", radar: "#001448", rim: "#0054cc", red: "#cc380c", dim: "#8c2810", line: "#0c2c84", blue: "#0874e0", light: "#1c94fc", deep: "#104ca4", yellow: "#f0cc28", green: "#2cfc00", leaf: "#20a828",
  forest: "#189c18", amber: "#f0b800", orange: "#f05c0c", fire: "#f83800", spark: "#fcc814", white: "#fcfcfc", clock: "#dcdcdc", label: "#9c98a4", gold: "#a88410", sight: "#143490", aim: "#1484fc", hot: "#f85010", bar: "#182848", ink: "#040814", say: "#f8cc0c", verb: "#2c84f0", word: "#24b42c", soot: "#101010", water: "#187cc0",
}).map(([k, v]) => [k, C(v)]));
const CX = 321, CY = 164, FOCAL = 420, SUN = [-.42, .74, -.52];
const SPACE = [0, 0, W, 346];      // under this line the cockpit covers everything
const MID = [322, 354];
const rnd = ((s) => () => (s = s * 16807 % 2147483647) / 2147483647)(4711);
const way = () => { const z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, z, Math.sin(a) * r]; };
const STARS = Array.from({ length: 1500 }, () => ({ d: way(), c: C(["#a4a4ac", "#74748c", "#d0d0d8", "#606480", "#b0a898", "#fcfcfc", "#7c8cc0"][Math.floor(rnd() * 7)]) }));
for (let i = 0; i < 170; i++) { const a = rnd() * 6.28, r = (rnd() * rnd()) * .13; STARS.push({ d: [.62 + Math.cos(a) * r * 1.6, .28 + Math.sin(a) * r * .8, .73], c: C(["#241848", "#38246c", "#5c3c9c", "#281c50", "#8c50a4", "#1c1840"][Math.floor(rnd() * 6)]) }); }
const MOTES = Array.from({ length: 110 }, () => [rnd() * 400, rnd() * 400, rnd() * 400]);
const STREAKS = Array.from({ length: 80 }, () => [rnd() * 6.2832, rnd(), .5 + rnd()]);
const PIERS = R.PIERS.map((b) => ({ ...b, model: S.pier(b.w, b.h, b.d, b.n * 77 + 5) }));
let ship;                           // the painted cockpit, made once

const shade = (n) => Math.round((.36 + .64 * Math.max(0, dot(n, SUN))) * 8) / 8;   // one of a few lights for a whole face
const rgb = (c, l) => (0xff000000 | Math.min(255, c[2] * l) << 16 | Math.min(255, c[1] * l) << 8 | Math.min(255, c[0] * l)) >>> 0;
const spin = (v, a) => a[0].map((_, i) => v[0] * a[0][i] + v[1] * a[1][i] + v[2] * a[2][i]);

class View {
  constructor() { this.pic = new Pic(); ship ??= P.cockpit(); this.calm = false; }
  camera(F, still) {
    const [r, u, z] = axes(F.yaw, F.pitch), a = still ? 0 : F.roll, c = Math.cos(a), s = Math.sin(a), shake = !still && F.shake > 0 ? Math.round(Math.sin(F.t * 90) * 3) : 0;
    this.at = F.p; this.ax = [r.map((x, i) => x * c - u[i] * s), u.map((x, i) => x * c + r[i] * s), z]; this.cy = CY + shake;
  }
  eye(p) { const d = sub(p, this.at); return [dot(d, this.ax[0]), dot(d, this.ax[1]), dot(d, this.ax[2])]; }
  flat([x, y, z]) { return [CX + FOCAL * x / z, this.cy - FOCAL * y / z]; }
  /* A model somewhere outside, in flat colours. */
  thing(model, p, yaw, pitch, size = 1) {
    const e = this.eye(p); if (e[2] < -400) return; const far = Math.max(.35, Math.min(1, 1.25 - Math.hypot(...e) / 5200)), a = axes(yaw, pitch);
    const parts = model.map((q) => { const v = q.v.map((k) => this.eye(spin(k.map((x) => x * size), a).map((x, i) => x + p[i]))); return { q, v, z: v.reduce((s, k) => s + Math.hypot(...k), 0) / v.length }; }).sort((x, y) => y.z - x.z);
    for (const { q, v } of parts) for (const f of q.f) {
      const n = spin(f.n, a), m = v[f.i[0]], en = [dot(n, this.ax[0]), dot(n, this.ax[1]), dot(n, this.ax[2])];
      if (dot(en, m) >= 0) continue;
      let o = f.i.map((i) => v[i]);
      if (o.some((k) => k[2] < 3)) { const cut = []; for (let i = 0; i < o.length; i++) { const g = o[i], h = o[(i + 1) % o.length]; if (g[2] >= 3) cut.push(g); if (g[2] >= 3 !== h[2] >= 3) { const t = (3 - g[2]) / (h[2] - g[2]); cut.push(g.map((x, j) => x + (h[j] - x) * t)); } } o = cut; if (o.length < 3) continue; }
      this.pic.shape(o.map((k) => this.flat(k)), rgb(f.c, f.c[3] ? 1 : shade(n) * far));
    }
  }
  /* The same model on the middle screen: only lines, nothing behind shows through. */
  wire(model, x, y, scale, yaw, pitch, c) {
    const a = axes(yaw, pitch), t = (k) => [dot(k, a[0]), dot(k, a[1]), dot(k, a[2])];
    const parts = model.map((q) => ({ q, v: q.v.map(t), z: t(q.mid)[2] })).sort((g, h) => h.z - g.z);
    for (const { q, v } of parts) for (const f of q.f) {
      if (t(f.n)[2] >= 0) continue; const o = f.i.map((i) => [x + v[i][0] * scale, y - v[i][1] * scale]);
      this.pic.shape(o, K.glass); for (let i = 0; i < o.length; i++) this.pic.line(...o[i], ...o[(i + 1) % o.length], c);
    }
  }

  outside(F) {
    const p = this.pic, jump = F.state === "jump" && !this.calm; p.clip = SPACE; p.rect(0, 0, W, 346, K.black); this.camera(F, this.calm);
    if (jump) {
      for (const [a, r, v] of STREAKS) { const s = Math.min(1, F.jumpT * 2), d = ((r + F.jumpT * v * .8) % 1) ** 2 * 420 + 22, l = 8 + d * .55 * s; p.line(CX + Math.cos(a) * d, CY + Math.sin(a) * d, CX + Math.cos(a) * (d + l), CY + Math.sin(a) * (d + l), K.white); }
      return;
    }
    const dusty = F.near(F.p);
    for (let i = dusty ? 2 : 0; i < STARS.length; i += dusty ? 3 : 1) { const s = STARS[i], z = dot(s.d, this.ax[2]); if (z > .1) { const [x, y] = this.flat([dot(s.d, this.ax[0]), dot(s.d, this.ax[1]), z]); p.dot(x, y, s.c); } }
    const list = [], put = (m, q, yaw, pitch, size) => list.push([Math.hypot(...sub(q, F.p)), () => this.thing(m, q, yaw, pitch, size)]);
    if (F.state !== "ready") {
      for (const b of PIERS) put(b.model, b.p, b.yaw, b.pitch);
      R.MARKS.forEach((m, i) => list.push([Math.hypot(...sub(m.p, F.p)), () => { this.thing(S.mark[m.id], m.p, m.p[0] * .01, 0, 1.35); this.lamp([m.p[0], m.p[1] + 76, m.p[2]], i < F.passed ? K.green : i === F.passed ? (F.sight?.phase === "yellow" ? K.spark : K.fire) : K.dim, 5); }]));
      if (F.stray) list.push([F.dist(F.stray), () => { this.thing(S.stray, F.stray.p, F.stray.yaw, 0, 1); if (F.stray.lit) this.lamp([F.stray.p[0], F.stray.p[1] + 12, F.stray.p[2]], K.white, 4); }]);
    }
    put(S.light, F.state === "ready" ? [250, 70, 900] : R.HOME.p, .5, 0, 1);
    list.push([F.dist(F.tug), () => { this.thing(S.tug, F.tug.p, F.tug.yaw, F.tug.pitch, 1); }]);
    for (const [, f] of list.sort((a, b) => b[0] - a[0])) f();
    if (!this.calm || dusty) MOTES.forEach((m, i) => { if (!dusty && i > 26) return; const e = this.eye(m.map((x, k) => F.p[k] + ((x - F.p[k]) % 400 + 400) % 400 - 200)); if (e[2] < 6 || e[2] > 200) return; const [x, y] = this.flat(e), n = dusty && e[2] < 90 ? 2 : 1; p.rect(x, y, n, n, dusty ? C(i % 3 ? "#5c4430" : "#806040") : C("#6c7084")); });
    if (F.hail) for (const g of F.hail.grains) { const e = this.eye(F.grain(g)); if (e[2] > 5) { const [x, y] = this.flat(e), n = Math.max(1, Math.min(9, 900 / e[2])); p.rect(x - n / 2, y - n / 2, n, n, C("#c8d0dc")); p.rect(x - n / 2, y, n, n / 2, C("#70788c")); } }
  }
  lamp(p, c, size) { const e = this.eye(p); if (e[2] < 5) return; const [x, y] = this.flat(e), r = Math.max(1, Math.min(14, size * FOCAL / e[2])); if (r < 2) this.pic.rect(x, y, 2, 2, c); else this.pic.disc(x, y, r, r, c); }

  /* Sight, frame round the chosen one, and a small arrow when it is out of the window. */
  aim(F) {
    const p = this.pic, s = F.sight, busy = !!s, c = s ? (s.phase === "yellow" ? K.hot : K.aim) : K.sight; p.clip = SPACE;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.line(CX + i * 21, CY + j * 21, CX + i * 13, CY + j * 21, c); p.line(CX + i * 21, CY + j * 21, CX + i * 21, CY + j * 13, c); }
    for (const j of [-1, 1]) { p.line(CX, CY + j * 22, CX, CY + j * 15, c, 1); p.line(CX - 3, CY + j * 22, CX + 3, CY + j * 22, c); p.line(CX + j * 25, CY - 3, CX + j * 25, CY + 3, c); p.line(CX + j * 25, CY, CX + j * 21, CY, c); }
    p.rect(CX - 1, CY - 1, 2, 2, K.aim);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j], n) => { // four strokes, one for each lamp cell
      const on = F.cells >= n + 1, k = busy || !on ? K.sight : K.aim; for (let t = 0; t < 2; t++) p.line(CX + i * 31, CY + j * (6 - t), CX + i * 45, CY + j * (9 - t), k); p.disc(CX + i * 49, CY + j * 9.5, 2, 2, on && n === Math.floor(F.cells) - 1 ? K.green : k);
    });
    const t = F.find(F.chosen); if (!t || F.state === "jump") return;
    const e = this.eye(t.p), size = t === F.tug ? 40 : t === R.HOME ? 170 : F.isMark(t) ? 66 : 32;
    if (e[2] > 5) {
      const [x, y] = this.flat(e), r = Math.max(7, Math.min(120, size * FOCAL / e[2])), k = Math.max(3, r * .3);
      if (x > 8 && x < W - 8 && y > 4 && y < 262) { for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.line(x + i * r, y + j * r, x + i * (r - k), y + j * r, K.yellow); p.line(x + i * r, y + j * r, x + i * r, y + j * (r - k), K.yellow); } return; }
    }
    const l = Math.hypot(e[0], e[1]) || 1, u = e[0] / l, v = -e[1] / l, x = CX + u * 92, y = CY + v * 62;
    p.line(x + u * 9, y + v * 9, x - v * 7, y + u * 7, K.yellow, 2); p.line(x + u * 9, y + v * 9, x + v * 7, y - u * 7, K.yellow, 2);
  }

  radars(F) {
    const p = this.pic, on = F.state === "fly" || F.state === "end";
    for (const [side, cx] of [["F", 47.5], ["R", 592.5]]) {
      p.disc(cx, 48, 47.5, 47.5, K.rim); p.disc(cx, 48, 45, 45, K.radar);
      p.text(side, side === "F" ? 3 : 630, 2, K.rim, { w: 6, h: 12, t: 2 });
      if (!on) continue;
      const put = (q, c, n) => { const r = F.radar(q); if (r.side !== side) return null; const x = Math.round(cx + r.x * 41), y = Math.round(48 - r.y * 41); p.rect(x - (n >> 1), y - (n >> 1), n, n, c); return [x, y]; };
      const box = (at) => { if (!at) return; const [x, y] = at; for (const i of [-1, 1]) for (const j of [-1, 1]) { p.line(x + i * 5, y + j * 5, x + i * 2, y + j * 5, K.white); p.line(x + i * 5, y + j * 5, x + i * 5, y + j * 2, K.white); } };
      if (F.hail) for (const g of F.hail.grains) if (Math.abs(g.s) < 1700) put(F.grain(g), K.orange, 1);
      R.MARKS.forEach((m, i) => { if (i !== F.passed) put(m.p, i < F.passed ? K.forest : K.blue, 1); });
      if (F.mark !== R.HOME) put(R.HOME.p, K.blue, 1);
      const m = put(F.mark.p, K.white, 3); if (F.chosen === F.mark.id) box(m);
      for (const c of [F.stray, F.tug]) if (c) { const at = put(c.p, !F.named(c) ? K.yellow : c === F.tug ? K.green : K.fire, 3); if (F.chosen === c.id) box(at); }
    }
  }

  panel(F) {
    const p = this.pic, live = F.state !== "ready";
    /* lamp cells and flares */
    [[206, 274, 1], [206, 262, 1], [366, 274, 0], [366, 262, 0]].forEach(([x, y, left], n) => {
      const q = Math.max(0, Math.min(1, F.cells - n)), l = Math.round(62 * q); p.rect(x + 1, y + 2, 62, 3, K.dim); if (l) { p.rect(left ? x + 1 : x + 63 - l, y + 2, l, 3, K.orange); for (let i = 3; i < l; i += 6) p.rect(left ? x + 1 + i : x + 63 - i - 2, y + 2, 2, 3, K.spark); }
      const bx = left ? 283 : 353, by = y + 3.5, next = n === Math.floor(F.cells) - 1; if (q === 1) { p.disc(bx, by, 5.5, 5.5, next ? K.forest : C("#8c1c04")); p.disc(bx, by, 4, 4, next ? K.green : K.fire); p.rect(bx - 1, by - 1, 2, 2, next ? C("#b4fca4") : C("#fc7c4c")); } else p.rect(bx - 1, by - 1, 2, 2, K.label);
    });
    const a = Math.ceil(F.flares / 2), b = Math.floor(F.flares / 2); p.text(String(a), 303, 266, K.fire, { w: 6, h: 10 }); p.text(String(b), 328, 266, K.fire, { w: 6, h: 10 });
    for (const [x, n] of [[314, a], [323, b]]) p.disc(x, 271, 3, 3, F.flareT > 0 ? K.green : n ? K.fire : K.dim);
    p.text("CORVANE", 442, 262, K.label, { w: 5, h: 7, gap: 1 }); p.text("LS 7", 442, 273, K.deep, { w: 5, h: 7, gap: 1 });
    /* the red lamp */
    const alarm = !!F.hail && F.hail.grains.some((g) => g.s > 0); p.rect(190, 292, 43, 17, alarm ? K.red : C("#481408")); p.text("HAIL", 193, 295, alarm ? K.spark : C("#806010"), { w: 8, h: 11, t: 2, gap: 2 });
    /* guard */
    p.disc(205, 353, 26, 31, C("#0c2878")); p.disc(205, 353, 21, 25.5, C("#081c58")); p.rect(179, 349, 52, 8, K.glass); p.disc(205, 353, 14, 17, K.glass);
    F.arc.forEach((v, i) => { const c = v > 40 ? K.green : v > 14 ? K.amber : v > 0 ? K.fire : null, w = F.guard === "E" ? .74 : F.guard === "FR"[i] ? .62 : .86; if (c) p.disc(205, 353, 20, 24, c, w, i ? 105 : -75, i ? 255 : 75); });
    const g = K.green; p.rect(204, 343, 2, 18, g); p.rect(202, 349, 6, 9, K.forest); p.rect(204, 341, 2, 4, g); // our own craft, from above: a long bird
    for (let i = 0; i < 9; i++) { p.rect(203 - i, 351 - (i > 5 ? i - 5 : 0) + (i >> 1), 1, i > 6 ? 2 : 4, g); p.rect(206 + i, 351 - (i > 5 ? i - 5 : 0) + (i >> 1), 1, i > 6 ? 2 : 4, g); } p.rect(201, 361, 3, 3, g); p.rect(206, 361, 3, 3, g);
    p.rect(201, { F: 401, E: 410, R: 419 }[F.guard], 10, 8, K.label); p.rect(202, { F: 401, E: 410, R: 419 }[F.guard] + 2, 8, 2, K.white); p.rect(202, { F: 401, E: 410, R: 419 }[F.guard] + 6, 8, 2, K.line);
    for (const [k, y, s] of [["F", 397, "F"], ["E", 410, "-"], ["R", 422, "R"]]) p.text(s, 217, y, F.guard === k ? K.spark : K.gold, { w: 9, h: 10, t: 2 });
    /* thrust, lamp, guard */
    [["T", 418, "#0c2c98", K.light], ["L", 436, "#a01c04", K.orange], ["G", 454, "#0c6410", K.green]].forEach(([k, x, dark, c]) => {
      const top = 331 - F.e[k] * 9.5, d = C(dark); p.rect(x - 4, 292, 2, 40, d); p.rect(x + 2, 292, 2, 40, d); p.rect(x - 5, 292, 3, 2, c); p.rect(x + 2, 292, 3, 2, c);
      if (F.e[k]) { p.rect(x - 2, top, 4, 331 - top, c); for (let y = 326; y > top; y -= 5) p.rect(x - 1, y, 2, 2, k === "L" ? K.spark : k === "T" ? C("#7cc4fc") : C("#b4fca4")); } p.rect(x - 6, top, 12, 3, c);
      p.text(k, x - 4, 337, K.white, { w: 8, h: 12, t: 2 });
    });
    /* the tug and what it sees of the lamp */
    const w = F.tug.follows === "you" ? (F.glow > 1.35 ? K.green : K.spark) : F.tug.follows ? (F.named(F.tug) ? K.fire : K.green) : K.fire; // led away it still says that it sees a lamp
    p.disc(432, 378, 8, 7, w); p.rect(425, 384, 13, 3, w); p.rect(431, 367, 2, 5, w); p.rect(422, 377, 3, 6, w); p.rect(439, 377, 3, 6, w); p.rect(429, 376, 6, 2, K.glass); if (F.tug.slow) p.line(422, 388, 442, 368, K.fire, 2);
    for (let i = 0; i < 3; i++) if (F.tug.follows && F.glow > 1 + i * .5 || F.tug.follows === "stray") { p.line(446 + i * 5, 376 - i * 2, 449 + i * 5, 378, w); p.line(449 + i * 5, 378, 446 + i * 5, 380 + i * 2, w); }
    const km = F.reach / 1000; p.text(km.toFixed(km < 10 ? 1 : 0), 434, 402, F.flareT > 0 ? K.green : K.water, { w: 6, h: 10 });
    /* throttle, speed, clock */
    p.rect(262, 421, 56, 2, K.label); for (const x of [262, 281, 299]) p.rect(x, 421, 2, 8, K.label); p.rect(318, 421, 14, 2, K.amber); p.rect(318, 421, 2, 8, K.amber); p.rect(330, 421, 6, 2, K.fire); p.rect(334, 421, 2, 9, K.fire);
    p.rect(262, 431, 74, 4, C("#0c2438")); const l = Math.round(74 * F.throttle / 3); p.rect(262, 432, l, 2, F.dull > 0 ? K.fire : C("#4cb0d8")); p.text("THROTTLE", 263, 438, K.label, { w: 7, h: 10, t: 2, gap: 2 }); p.text("SPD", 352, 441, K.label, { w: 7, h: 10, t: 2, gap: 2 });
    const v = String(Math.round(F.speed)); p.text(v, 378 - width(v, { w: 6 }), 423, K.forest, { w: 6, h: 10 });
    const s = Math.ceil(F.clock), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; p.text(t, 455 - width(t, { w: 6, gap: 2 }), 429, F.clock < 60 && live ? K.fire : K.clock, { w: 6, h: 11 });
    /* five lamps on the left wall, one for each mark; the right wall only shines */
    for (let i = 0; i < 5; i++) { const x = 62 + i * 12, y = 428 - i * 15; p.rect(x, y, 6, 5, i < F.passed ? K.green : i === F.passed && live ? K.orange : C("#6c1804")); p.rect(x - 4, y + 1, 4, 4, C("#5c6c84")); }
    for (const [x, y, c] of [[546, 384, K.fire], [542, 394, K.fire], [556, 402, K.orange], [566, 406, K.orange], [550, 418, K.orange], [560, 422, K.orange], [570, 427, K.orange], [578, 410, K.leaf], [574, 420, K.leaf]]) { p.rect(x, y, 6, 4, c); if (y > 398) p.rect(x + 6, y + 1, 4, 4, C("#5c6c84")); }
  }

  /* The middle screen. */
  screen(F, page) {
    const p = this.pic, t = F.find(F.chosen); p.clip = [250, 303, 394, 408];
    const row = (s, x, y, c) => p.text(s, x, y, c, { w: 5, h: 9 }), end = (s, x, y, c) => row(s, x - width(s), y, c), mid = (s, y, c) => row(s, MID[0] - Math.round(width(s) / 2), y, c);
    if (F.state === "ready") { mid("LONGSPUR 7", 307, K.red); mid("CORVANE", 324, K.blue); mid("FLIGHT SYSTEMS", 338, K.blue); mid("TRAINING FLIGHT", 355, K.blue); mid("FIVE MARKS TOGETHER", 369, K.yellow); mid("ENTER: CAST OFF", 394, K.green); }
    else if (F.state === "jump") p.rect(250, 303, 144, 105, K.idle);
    else if (page === "score" || F.state === "end") {
      const row6 = [["PASSED:", F.passed, K.blue], ["TO GO:", 5 - F.passed, K.blue], ["LIGHT LOST:", F.lost, K.blue], ["KNOCKS:", F.knocks, K.yellow], ["FLARES:", F.flares, K.leaf]];
      row(F.state === "end" ? (F.home ? "HOME" : "TIME OUT") : "MARK:", 284, 307, K.red); if (F.state !== "end") row(String(Math.min(5, F.passed + 1)).padStart(2, "0"), 340, 307, K.red); row6.forEach(([a, b, c], i) => { row(a, 260, 321 + i * 14, c); end(String(b), 381, 321 + i * 14, c === K.blue ? K.light : c === K.leaf ? K.green : c); });
    } else if (t && F.sight?.id === t.id) {
      const yes = F.sight.phase === "yellow", e = this.eye(t.p), q = [Math.max(-24, Math.min(24, e[0] / e[2] * 260)), Math.max(-16, Math.min(16, -e[1] / e[2] * 260))]; mid(F.name(t), 307, K.red);
      const [x, y] = [MID[0], 353]; for (const i of [-1, 1]) { p.line(x + i * 66, y, x + i * 26, y, K.leaf); for (const j of [-1, 1]) { p.line(x + i * 66, y + j * 26, x + i * 21, y + j * 7, K.leaf); p.line(x + i * 27, y + j * 34, x + i * 10, y + j * 13, K.leaf); } }
      const c = yes ? K.spark : K.green, o = [[-26, 0], [-13, -12], [13, -12], [26, 0], [13, 12], [-13, 12]]; o.forEach((k, i) => { const b = o[(i + 1) % 6]; p.line(x + k[0], y + k[1], x + b[0], y + b[1], c, yes ? 2 : 1); });
      if (e[2] > 0) { p.line(x + q[0] - 3, y + q[1], x + q[0] + 3, y + q[1], c); p.line(x + q[0], y + q[1] - 3, x + q[0], y + q[1] + 3, c); }
      row("DIS:", 257, 396, K.red); row((F.dist(t) / 1000).toFixed(2), 290, 396, K.red); end(yes ? "READ" : "HOLD", 388, 396, K.yellow);
    } else if (t) {
      const named = F.named(t), craft = !F.isMark(t); mid(`${t === F.tug && named ? "TUG" : craft ? (named ? "STRAY" : "SHIP") : t === R.HOME ? "HOME" : "MARK"}: ${F.name(t)}`, 307, craft && !named ? K.light : K.red);
      const turn = this.calm ? .6 : F.t * .55, m = t === F.tug ? S.tug : craft ? S.stray : t === R.HOME ? S.light : S.mark[t.id];
      if (named) this.wire(m, 289, t === R.HOME ? 352 : craft ? 353 : 357, t === R.HOME ? .19 : t === F.tug ? .78 : craft ? .68 : .74, turn, craft ? -.32 : -.16, K.light); else { p.text("?", 281, 336, K.deep, { w: 18, h: 34, t: 3 }); }
      p.frame(324, 326, 38, 49, K.line); p.frame(365, 326, 22, 17, K.line); p.frame(365, 348, 22, 27, K.line);
      /* bars, not letters, as in the frame: way, speed, height and side, all from the flight */
      const e = F.seen(t.p), say = (i, v, c) => { const l = Math.round(3 + 14 * Math.max(0, Math.min(1, Math.abs(v)))); p.rect(329, 332 + i * 5, l, 2, c); p.rect(357 - (i * 7 % 3 + 2) * 2, 332 + i * 5, (i * 7 % 3 + 2) * 2, 2, c); };
      [[F.dist(t) / 3000, K.dim], [(F.dist(t) % 1000) / 1000, K.dim], [craft && named ? Math.hypot(...(t.v ?? [40, 0, 0])) / 60 : 0, K.dim], [e[0] / 2000, K.deep], [e[1] / 800, K.deep], [e[2] / 3000, K.deep], [F.speed / 140, K.deep], [F.throttle / 3, K.deep]].forEach(([v, c], i) => say(i, v, c));
      const see = t === F.tug ? Math.min(1, F.glow / 3) : t.lit ? 1 : .15; p.rect(369, 333, 3, 3, K.deep); p.rect(374, 333, Math.max(1, Math.round(10 * see)), 3, K.light);
      [e[2] > 0 ? 1 - F.off(t) / 1.6 : .08, F.dist(t) < R.SIGN ? 1 : .3, Math.min(1, F.cells / 4)].forEach((v, i) => { const h = Math.max(1, Math.round(20 * Math.max(0, v))); p.rect(368 + i * 6, 372 - h, 4, h, K.light); });
      row("DIS:", 257, 396, K.red); row((F.dist(t) / 1000).toFixed(2), 290, 396, K.red);
      end(!named ? "FAR" : t === F.tug ? (F.tug.follows === "you" ? (F.tug.slow ? "HURT" : "OK") : "LOST") : craft ? "LURES" : F.off(t) > .1 ? "TURN" : F.dist(t) > R.SIGN ? "OK" : F.cells < 1 ? "NO CELL" : "NEAR", 388, 396, K.yellow);
    }
    p.clip = [0, 0, W, H];
  }
  words(F) {
    const m = F.state === "ready" ? [["g", "HARROW LIGHT:"], ["y", " DABCHICK is ready."], ["b", " She will follow your lamp."]] : F.message?.parts; if (!m) return;
    let x = 2; for (const [k, s] of m) x = this.pic.text(s, x, 461, { y: K.say, b: K.verb, g: K.word }[k], { w: 7, h: 14, t: 2, gap: 1, shadow: K.ink });
  }
  draw(F, { page = "card", calm = false } = {}) {
    this.calm = calm; this.outside(F); this.aim(F); this.pic.clip = [0, 0, W, H]; this.pic.over(ship); this.radars(F); this.panel(F); this.screen(F, page); this.words(F); return this.pic;
  }
}
const API = { View, CX, CY, FOCAL };
if (node) module.exports = API; else window.VIEW = API;
})();
