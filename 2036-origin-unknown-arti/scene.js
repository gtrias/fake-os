"use strict";
/* The picture: a dark room, a pale head on a tube, a ring, black glass, and the tunnel inside. No page here; app.js gives a canvas and a pose.
   Lengths are in radii of the head; y goes down, z comes to the viewer. The glass, the ring, the triangle and the camera were fitted to the
   frames (compare/README.md). A tunnel is one flat pattern on three walls: along the side of the triangle (0..1) and into the depth. The front triangle is a window: the tunnel is seen only through it, and a faint ghost of it lies on the glass around. */

const RING = .737, GLASS = .651, SIDE = .597, FRONT = Math.sqrt(1 - RING * RING), PANE = FRONT + .037;
const CORNER = [[-SIDE * .866, SIDE * .5], [0, -SIDE], [SIDE * .866, SIDE * .5]];
const WALLS = [[CORNER[0], CORNER[1]], [CORNER[1], CORNER[2]], [CORNER[0], CORNER[2]]]; // what: left, rather than: right, for whom: floor

const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (...n) => { let h = 2166136261; for (const v of n) { h ^= v | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); } return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const smooth = (s, x, y) => { // a soft noise, for the clumps of the broken dots
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash(s, i, j), hash(s, i + 1, j), a), mix(hash(s, i, j + 1), hash(s, i + 1, j + 1), a), b);
};

/* ---------- the five looks ---------- */
/* Bands: [depth, length in depth, light]. The rhythm of thin and thick, the spacing and the fading were measured on the unrolled walls. */
const LINES = [[.036, .024, .8], [.24, .084, 1], [.372, .018, .5], [.54, .096, 1], [.792, .024, .7], [.96, .084, .95], [1.24, .06, .8], [1.4, .024, .5], [1.7, .06, .85], [2.11, .096, .95], [2.42, .084, .95], [2.64, .036, .4], [3, .084, .8], [3.34, .072, .8], [3.72, .084, .8], [4.1, .06, .7], [4.58, .084, .7], [5.1, .072, .6], [5.46, .084, .6], [5.88, .072, .5]];
const TILES = [[.057, .086, 1], [.161, .017, .7], [.196, .014, .5], [.46, .057, .9], [.54, .014, .5], [.598, .063, 1], [.805, .023, .6], [1.06, .04, .7], [1.29, .04, .7], [1.53, .023, .55], [1.72, .04, .75], [1.86, .069, .9], [2.28, .069, .85], [2.58, .069, .8], [2.99, .057, .75], [3.1, .081, .8], [3.43, .034, .55], [3.68, .04, .5], [3.97, .057, .6], [4.39, .103, .7], [4.94, .092, .65], [5.31, .069, .5], [5.69, .069, .5]];
const BEADS = [[.03, .03, .6], [.2, .09, 1], [.35, .03, .5], [.56, .1, 1], [.75, .1, .95], [.95, .04, .5], [1.12, .1, .95], [1.4, .08, .6], [1.62, .1, .95], [1.85, .1, .8], [2.1, .06, .6], [2.35, .12, .9], [2.7, .1, .8], [3.05, .1, .8], [3.4, .12, .8], [3.8, .1, .7], [4.2, .12, .7], [4.7, .12, .6]];
const RAYS = Array.from({ length: 34 }, (_, i) => [.02 + i * .178 + .05 * hash(5, i), [.09, .025, .03, .1, .025][i % 5], [1, .6, .5, 1, .65][i % 5]]);
const LONG = 6.1; // a tunnel starts again after this depth, so that one can go on into it

const cells = (n, duty, bands) => { // squares: the same row on each wall
  const out = []; for (let w = 0; w < 3; w++) for (const [t, d, b] of bands) for (let i = 0; i < n; i++) out.push([w, (i + .5 - duty / 2) / n, (i + .5 + duty / 2) / n, t, t + d, b]); return out;
};
const strips = (bands) => { const out = []; for (let w = 0; w < 3; w++) for (const [t, d, b] of bands) out.push([w, 0, 1, t, t + d, b]); return out; };
const dust = (n) => Array.from({ length: n }, (_, i) => { const u = hash(7, i), t = hash(8, i) * 4.4; return [i % 3, u, u + .008, t, t + .02, .15 + .35 * hash(9, i)]; });

const LOOKS = {
  rest: { light: [25, 228, 190], deep: [15, 110, 96], fade: 2.8, dark: 1 },
  weigh: { light: [250, 186, 14], deep: [150, 98, 10], fade: 14, cells: strips(RAYS), haze: .08, end: 6.1, dark: .3 },
  open: { light: [176, 250, 26], deep: [92, 146, 24], fade: 3, cells: cells(17, .47, TILES), haze: .035, dark: .15 },
  wrong: { light: [255, 74, 138], deep: [176, 42, 84], fade: 2.6, cells: strips(LINES), haze: .02, dark: .15 },
  asks: { light: [8, 246, 250], deep: [9, 124, 160], fade: 3.6, cells: [...cells(30, .55, BEADS), ...dust(900)], haze: .2, spots: true, dark: .75 },
};
const NAMES = Object.keys(LOOKS), EYE = 4.3; // the camera stands this many radii away

/* ---------- the camera ---------- */
/* pose: px, py = the point the camera looks at, f = its length in px, x, y, z = the head, yaw (right), pitch (up), roll (clockwise). */
class Camera {
  set({ px, py, f, x = 0, y = 0, z, yaw = 0, pitch = 0, roll = 0 }) {
    const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
    Object.assign(this, { px, py, f, x, y, z, sy, cy });
    this.m = [cy * cr + sy * sp * sr, -cy * sr + sy * sp * cr, sy * cp, cp * sr, cp * cr, -sp, -sy * cr + cy * sp * sr, sy * sr + cy * sp * cr, cy * cp];
    return this;
  }
  at(a, b, c) { const m = this.m; return this.see(m[0] * a + m[1] * b + m[2] * c, m[3] * a + m[4] * b + m[5] * c, m[6] * a + m[7] * b + m[8] * c); }
  see(a, b, c) { const k = this.f / (this.z - c); this.X = this.px + (this.x + a) * k; this.Y = this.py + (this.y + b) * k; return this; }
  circle(r, z, n = 72) { const p = []; for (let i = 0; i < n; i++) { this.at(r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI), z); p.push(this.X, this.Y); } return p; }
  /* the edge of the ball as the camera sees it */
  outline(n = 90) {
    const d = Math.hypot(this.x, this.y, this.z), nx = -this.x / d, ny = -this.y / d, nz = this.z / d, h = Math.hypot(nx, nz), u = [nz / h, 0, -nx / h], v = [ny * u[2], nz * u[0] - nx * u[2], -ny * u[0]], s = Math.sqrt(1 - 1 / d / d), p = [];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, c = Math.cos(a) * s, e = Math.sin(a) * s; this.see(nx / d + u[0] * c + v[0] * e, ny / d + u[1] * c + v[1] * e, nz / d + u[2] * c + v[2] * e); p.push(this.X, this.Y); }
    return p;
  }
}
const trace = (c, p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
const box = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
const rgb = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`;
const ramp = (g, stops) => { for (const [at, c] of stops) g.addColorStop(at, c); return g; };

class Scene {
  constructor(make) { this.make = make; this.cam = new Camera(); this.key = ""; const g = this.grain = make(128, 128), x = g.getContext("2d"), d = x.createImageData(128, 128); for (let i = 0; i < 128 * 128; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = hash(3, i) * 255; d.data[i * 4 + 3] = 6; } x.putImageData(d, 0, 0); }

  /* s: { w, h, pose, look: {name: 0..1}, sides: [0..1 ×3], step, fly, voice, dawn, lamps: [x, y, size, lit] | null, arm: [x, y], shade } — in canvas px */
  draw(c, s) {
    const { w, h } = s, cam = this.cam.set(s.pose); this.room(c, s); c.save();
    const edge = cam.outline(), [x0, y0, x1, y1] = box(edge), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = (x1 - x0) / 2; this.R = R;
    this.arm(c, s, cam, R); this.shell(c, edge, cx, cy, R, s.shade ?? 0);
    const outer = cam.circle(RING, FRONT), inner = cam.circle(GLASS, PANE); this.ring(c, outer, inner, R, s);
    c.beginPath(); trace(c, inner); c.save(); c.clip(); this.glass(c, inner, R, s); this.tunnel(c, inner, R, s); this.sheen(c, inner, R, s); c.restore();
    c.lineWidth = Math.max(1, R * .006); c.strokeStyle = "rgba(4,4,8,.9)"; c.stroke(); c.restore();
    c.fillStyle = c.createPattern(this.grain, "repeat"); c.fillRect(0, 0, w, h);
  }

  /* The room is painted once for each size and quarter of an hour, and then copied. */
  room(c, s) {
    const { w, h, dawn, lamps, plain } = s, key = [w, h, dawn.toFixed(2), lamps, plain].join();
    if (key !== this.key) {
      this.key = key; const b = this.back = this.make(w, h), x = b.getContext("2d"), u = Math.max(w, h) / 1600;
      if (plain) { x.fillStyle = ramp(x.createRadialGradient(w * .5, h * .45, 0, w * .5, h * .45, w * .6), [[0, plain[0]], [1, plain[1]]]); x.fillRect(0, 0, w, h); }
      else {
        x.fillStyle = ramp(x.createLinearGradient(0, 0, 0, h), [[0, "#121215"], [.5, "#0d0d10"], [1, "#08080a"]]); x.fillRect(0, 0, w, h);
        x.fillStyle = ramp(x.createLinearGradient(0, 0, 0, h), [[0, "rgba(3,3,5,.75)"], [1, "rgba(3,3,5,.45)"]]); x.fillRect(w * .19, h * .2, w * .57, h); // a tall cupboard behind the head
        x.fillStyle = "rgba(150,150,170,.05)"; for (const a of [.19, .475, .76]) x.fillRect(w * a, h * .2, 1.5 * u, h); x.fillRect(w * .19, h * .2, w * .57, 1.5 * u);
        x.fillStyle = ramp(x.createRadialGradient(w * 1.02, 0, 0, w * 1.02, 0, w * .8), [[0, `rgba(108,132,176,${(.05 + dawn * .3).toFixed(3)})`], [1, "rgba(108,132,176,0)"]]); x.fillRect(0, 0, w, h); // morning, from the right
      }
      if (lamps) this.lamps(x, lamps);
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.back, 0, 0);
  }
  /* Twenty cells on the wall, in two columns: one goes dark with each question. */
  lamps(x, [X, Y, S, lit]) {
    const cw = S * .62, ch = S * .42, gap = S * .09;
    if (lit) { x.fillStyle = ramp(x.createRadialGradient(X + cw, Y + ch * 6, 0, X + cw, Y + ch * 6, S * 5), [[0, `rgba(60,220,200,${(.02 + .008 * lit).toFixed(3)})`], [1, "rgba(60,220,200,0)"]]); x.fillRect(X - S * 6, Y - S * 5, S * 14, S * 15); }
    for (let i = 0; i < 20; i++) {
      const on = i >= 20 - lit, a = X + (i % 2) * (cw + gap), b = Y + (i >> 1) * (ch + gap) + (i >= 10 ? S * .3 : 0);
      x.beginPath(); x.roundRect(a, b, cw, ch, S * .13); x.fillStyle = on ? "#54cdbb" : "#172021"; x.fill();
      if (on) { x.fillStyle = "rgba(226,255,248,.75)"; x.beginPath(); x.roundRect(a + cw * .14, b + ch * .18, cw * .72, ch * .64, S * .1); x.fill(); }
    }
  }

  /* Our own mount: one smooth tube from the ceiling that opens like a trumpet over the head. It has no joints. */
  arm(c, s, cam, R) {
    const [tx, ty] = s.arm, m = cam.see(0, 0, 0), e = Math.hypot(tx - m.X, ty - m.Y), ax = m.X + (tx - m.X) / e * R * .97, ay = m.Y + (ty - m.Y) / e * R * .97, d = Math.hypot(tx - ax, ty - ay) || 1, nx = -(ty - ay) / d, ny = (tx - ax) / d, wide = R * .165;
    const at = (k, n) => [ax + (tx - ax) * k + nx * n * wide, ay + (ty - ay) * k + ny * n * wide];
    const tube = (k0, k1, n, stops) => { const [a, b, e, f] = [at(k0, -n), at(k0, n), at(k1, n), at(k1, -n)]; c.fillStyle = ramp(c.createLinearGradient(...a, ...b), stops); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...e); c.lineTo(...f); c.fill(); };
    const steel = [[0, "#6e6c8a"], [.1, "#a7a5cc"], [.2, "#c9c8ec"], [.38, "#a9a7c4"], [.82, "#8482a0"], [1, "#5c5a6e"]], sgn = nx > 0 ? steel : steel.map(([k, col]) => [1 - k, col]).reverse(), q = R / d;
    tube(0, 1, 1, sgn); c.strokeStyle = "rgba(20,18,34,.55)"; c.lineWidth = Math.max(1, R * .008);
    for (const k of [.3, .34, .8]) { c.beginPath(); c.moveTo(...at(k * q, -1)); c.lineTo(...at(k * q, 1)); c.stroke(); }
    const neck = [], k0 = .3 * q, k1 = -.16 * q; for (let i = 0; i <= 12; i++) { const k = i / 12; neck.push(at(mix(k0, k1, k), -(1 + 1.5 * k ** 3))); } for (let i = 12; i >= 0; i--) { const k = i / 12; neck.push(at(mix(k0, k1, k), 1 + 1.5 * k ** 3)); }
    c.beginPath(); trace(c, neck.flat()); c.fillStyle = ramp(c.createLinearGradient(...at(0, -2.2), ...at(0, 2.2)), sgn); c.fill();
  }

  shell(c, edge, cx, cy, R, shade) {
    c.beginPath(); trace(c, edge); c.save(); c.clip(); const all = () => c.fillRect(cx - R * 1.1, cy - R * 1.1, R * 2.2, R * 2.2);
    c.fillStyle = ramp(c.createLinearGradient(cx - R * .95, cy - R * .25, cx + R * .95, cy + R * .3), [[0, "#c9c7f4"], [.16, "#c0bfe6"], [.42, "#a9a9bd"], [.7, "#84829a"], [1, "#605e74"]]); all();
    c.fillStyle = ramp(c.createRadialGradient(cx - R * .12, cy - R * .1, R * .55, cx, cy, R), [[0, "rgba(18,16,34,0)"], [.72, "rgba(18,16,34,.04)"], [.93, "rgba(18,16,34,.2)"], [1, "rgba(10,9,22,.5)"]]); all();
    c.fillStyle = ramp(c.createLinearGradient(0, cy + R * .3, 0, cy + R), [[0, "rgba(70,62,130,0)"], [1, "rgba(58,52,112,.42)"]]); all();
    const spot = (x, y, r, stops) => { c.fillStyle = ramp(c.createRadialGradient(cx + x * R, cy + y * R, 0, cx + x * R, cy + y * R, r * R), stops); all(); };
    spot(-.24, -.86, .22, [[0, "rgba(255,255,255,.75)"], [.3, "rgba(240,240,255,.35)"], [1, "rgba(230,230,255,0)"]]);
    spot(-.93, .22, .2, [[0, "rgba(116,98,255,.55)"], [1, "rgba(116,98,255,0)"]]); spot(-.8, .52, .16, [[0, "rgba(116,98,255,.3)"], [1, "rgba(116,98,255,0)"]]);
    if (shade) { c.fillStyle = `rgba(10,13,16,${shade})`; all(); }
    c.restore();
  }

  ring(c, outer, inner, R, s) {
    const cam = this.cam.at(0, 0, FRONT), x = cam.X, y = cam.Y, turn = -(s.pose.yaw ?? 0) * 1.1; // the reflections slide when the head turns
    const g = c.createConicGradient(turn, x, y), k = 1 - .6 * (s.shade ?? 0), v = (n) => `rgb(${n * k | 0},${n * k | 0},${Math.min(255, n * 1.1 + 6) * k | 0})`;
    ramp(g, [[0, 26], [.1, 24], [.2, 34], [.3, 58], [.335, 112], [.36, 44], [.41, 32], [.5, 54], [.535, 238], [.585, 255], [.61, 60], [.645, 40], [.685, 120], [.705, 255], [.735, 236], [.75, 44], [.8, 22], [.9, 17], [1, 26]].map(([a, n]) => [a, v(n)]));
    c.beginPath(); trace(c, outer); trace(c, inner); c.fillStyle = g; c.fill("evenodd");
    c.beginPath(); trace(c, outer); c.lineWidth = Math.max(1, R * .007); c.strokeStyle = "rgba(18,17,28,.75)"; c.stroke();
    c.beginPath(); trace(c, cam.circle(RING + .012, Math.sqrt(1 - (RING + .012) ** 2))); c.lineWidth = Math.max(1, R * .006); c.strokeStyle = `rgba(226,226,246,${.28 * k})`; c.stroke();
    const mid = (RING + GLASS) / 2; for (const a of [-90, 30, 150]) { cam.at(mid * Math.cos(a * Math.PI / 180), mid * Math.sin(a * Math.PI / 180), (FRONT + PANE) / 2); c.beginPath(); c.arc(cam.X, cam.Y, R * .012, 0, 7); c.fillStyle = "rgba(9,9,14,.75)"; c.fill(); c.lineWidth = Math.max(.7, R * .003); c.strokeStyle = "rgba(200,200,225,.4)"; c.stroke(); } // three screws, one for each side
  }

  glass(c, inner, R, s) {
    const [x0, y0, x1, y1] = box(inner), w = x1 - x0, h = y1 - y0, dark = NAMES.reduce((n, k) => n + LOOKS[k].dark * (s.look[k] ?? 0), 0) / Math.max(.001, NAMES.reduce((n, k) => n + (s.look[k] ?? 0), 0)), l = 1 - dark;
    const all = () => c.fillRect(x0, y0, w, h), slide = -(s.pose.yaw ?? 0) * .35;
    c.fillStyle = "#07060c"; all();
    c.fillStyle = ramp(c.createLinearGradient(x0, y0, x1, y1), [[0, `rgba(30,32,38,${l})`], [.3, `rgba(15,16,20,${l})`], [.55, `rgba(28,31,38,${l})`], [1, `rgba(62,70,90,${l})`]]); all();
    const spot = (x, y, r, col, a) => { const X = x0 + (x + slide) * w, Y = y0 + y * h; if (a > .004) { c.fillStyle = ramp(c.createRadialGradient(X, Y, 0, X, Y, r * w), [[0, rgb(col, a)], [.5, rgb(col, a * .4)], [1, rgb(col, 0)]]); all(); } };
    spot(1, .62, .4, [136, 150, 184], .1 + .72 * l); spot(.74, 1, .36, [98, 110, 138], .6 * l); spot(.06, .22, .3, [92, 104, 126], .28 * l); spot(.3, .98, .34, [70, 80, 76], .4 * l); spot(.1, .5, .25, [0, 0, 0], .5 * l);
    spot(.02, .62, .42, [92, 26, 168], .5 * dark); spot(.98, .4, .22, [44, 40, 170], .34 * dark); // the violet at the rim, as in the film
    const pane = (x, y, a, b, k, o) => { c.fillStyle = `rgba(${mix(120, 196, s.dawn) | 0},${mix(170, 208, s.dawn) | 0},${mix(160, 232, s.dawn) | 0},${o})`; c.beginPath(); const X = x0 + (x + slide) * w, Y = y0 + y * h; c.moveTo(X, Y); c.lineTo(X + a * w, Y + k * h); c.lineTo(X + a * w * .9, Y + (k + b) * h); c.lineTo(X - a * w * .06, Y + b * h); c.fill(); };
    pane(.2, .15, .1, .045, -.02, .1 + .32 * s.dawn); pane(.33, .115, .07, .035, -.012, .05 + .2 * s.dawn); // the window behind the viewer
  }
  sheen(c, inner, R) {
    c.beginPath(); trace(c, inner); c.lineWidth = R * .05; c.strokeStyle = "rgba(0,0,0,.28)"; c.stroke();
    const p = inner; c.beginPath(); c.moveTo(p[132], p[133]); for (let i = 0; i <= 14; i++) { const k = (66 + i) % 72 * 2; c.lineTo(p[k], p[k + 1]); } c.lineWidth = R * .018; c.strokeStyle = "rgba(190,206,236,.5)"; c.stroke(); // a bright line low at the right edge
  }

  /* ---------- the tunnel ---------- */
  tunnel(c, inner, R, s) {
    const cam = this.cam;
    const [x0, y0, x1, y1] = box(inner).map((v, i) => (i < 2 ? Math.floor(v) - 2 : Math.ceil(v) + 2)), w = Math.max(8, x1 - x0), h = Math.max(8, y1 - y0);
    if (!this.lay || this.lay.width !== w || this.lay.height !== h) { this.lay = this.make(w, h); this.small = this.make(Math.ceil(w / 8), Math.ceil(h / 8)); }
    const g = this.lay.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(1, 0, 0, 1, -x0, -y0); this.count = 0;
    for (const n of NAMES) { const k = s.look[n] ?? 0; if (k > .02) { g.globalAlpha = k; if (n === "rest") this.dots(g, s); else this.pattern(g, LOOKS[n], s); } }
    const gate = []; for (const [a, b] of CORNER) { cam.at(a * 1.035, b * 1.035 - .002, PANE); gate.push(cam.X, cam.Y); } // outside the window only the ghost stays
    g.fillStyle = "#000"; g.globalAlpha = .87; g.globalCompositeOperation = "destination-out"; g.beginPath(); g.rect(x0, y0, w, h); trace(g, gate); g.fill("evenodd"); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    c.drawImage(this.lay, x0, y0); const b = this.small.getContext("2d"), a = this.small.width, e = this.small.height; b.clearRect(0, 0, a, e); b.imageSmoothingQuality = "high"; b.drawImage(this.lay, 0, 0, a, e); // a soft light around it
    c.globalCompositeOperation = "lighter"; c.globalAlpha = .34; c.drawImage(this.small, x0, y0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  wall(w, u, t) { const [a, b] = WALLS[w]; return this.cam.at(mix(a[0], b[0], u), mix(a[1], b[1], u), PANE - .02 - t); }
  /* Each brightness is one path, so that a tunnel of a thousand cells is a dozen fills. On a small head a thin edge keeps the lines from fading away. */
  fill(g, look, levels) { levels.forEach((p, i) => { if (!p) return; const k = i / 11, col = look.light.map((v, j) => mix(look.deep[j], v, clamp(k * 1.5))); g.fillStyle = g.strokeStyle = rgb(col, clamp(k * 1.35)); g.fill(p); if (this.R < 170) { g.lineWidth = .9 - this.R * .004; g.stroke(p); } }); }
  light(look, t, b, s) { return b * Math.exp(-t / look.fade) * (1 + (s.voice ? .35 * s.voice * Math.sin(t * 5 - s.beat * 14) : 0)); }
  pattern(g, look, s) {
    const end = look.end ?? LONG;
    if (look.haze) for (let w = 0; w < 3; w++) for (let i = 0; i < 12; i++) { // the walls glow a little
      const t0 = end * (i / 12) ** 1.6, t1 = end * ((i + 1) / 12) ** 1.6; g.fillStyle = rgb(look.deep, look.haze * 2 * Math.exp(-t0 / look.fade) * (look.spots ? .4 + .9 * hash(11, i) : 1)); g.beginPath(); let p = this.wall(w, 0, t0); g.moveTo(p.X, p.Y); p = this.wall(w, 1, t0); g.lineTo(p.X, p.Y); p = this.wall(w, 1, t1); g.lineTo(p.X, p.Y); p = this.wall(w, 0, t1); g.lineTo(p.X, p.Y); g.fill();
    }
    const levels = []; for (const [w, u0, u1, a, z, b] of look.cells) {
      let t = a - s.fly % end; if (t < 0) t += end; const v = this.light(look, t, b, s) * clamp((end - t) * 4), i = Math.min(11, Math.round(v * 11)); if (i < 1) continue;
      const g2 = levels[i] ??= new Path2D(), d = z - a; let p = this.wall(w, u0, t); g2.moveTo(p.X, p.Y); p = this.wall(w, u1, t); g2.lineTo(p.X, p.Y); p = this.wall(w, u1, t + d); g2.lineTo(p.X, p.Y); p = this.wall(w, u0, t + d); g2.lineTo(p.X, p.Y); g2.closePath(); this.count++;
    }
    this.fill(g, look, levels);
    if (look.spots) for (const [w, u, t, r] of [[0, .45, .95, .2], [2, .93, .7, .16], [2, .45, .1, .14]]) { const p = this.wall(w, u, t), q = r * this.R; g.fillStyle = ramp(g.createRadialGradient(p.X, p.Y, 0, p.X, p.Y, q), [[0, "rgba(90,60,255,.85)"], [.5, "rgba(80,40,255,.35)"], [1, "rgba(80,40,255,0)"]]); g.fillRect(p.X - q, p.Y - q, q * 2, q * 2); }
  }
  /* Round dots in clumps. A side that is being said gathers its dots; a side that holds has all of them. */
  dots(g, s) {
    const look = LOOKS.rest, N = 18, D = 22, levels = []; const ring = [[1, 0], [.71, .71], [0, 1], [-.71, .71], [-1, 0], [-.71, -.71], [0, -1], [.71, -.71]];
    for (let w = 0; w < 3; w++) for (let j = 0; j < D; j++) for (let i = 0; i < N; i++) {
      const k = hash(w, i, j), when = Math.floor((s.step + k * 9) / 9), f = s.sides[w], n = smooth(w + 20, i / 2.6, j / 1.7) * .74 + hash(w, i, j, when) * .26, cut = mix(w === 2 ? .52 : .47, 1.05, f); if (n > cut) continue;
      const t = .06 + j * .17, b = f > .9 || hash(w, j, i, 5) < .66 ? 1 : .42, v = this.light(look, t, b, s) * (1 + .25 * f), q = Math.min(11, Math.round(v * 11)); if (q < 1) continue;
      const u = (i + .5) / N, p2 = levels[q] ??= new Path2D(); const m = this.wall(w, u, t), X = m.X, Y = m.Y, z = 1 - .25 * f, r = this.R * .0185 * z * EYE / (EYE + t); for (let e = 0; e < 8; e++) { const p = this.wall(w, u + ring[e][0] * .02 * z, t + ring[e][1] * .045 * z), x = mix(p.X, X + ring[e][0] * r, .55), y = mix(p.Y, Y + ring[e][1] * r, .55); if (e) p2.lineTo(x, y); else p2.moveTo(x, y); } p2.closePath(); this.count++;
    }
    this.fill(g, look, levels);
  }
  /* Which side of the glass is under this point: 0, 1, 2, or -1 for none. For the pointer. */
  side(x, y) {
    const c = [0, 1, 2].map((i) => { const p = this.cam.at(CORNER[i][0], CORNER[i][1], PANE); return [p.X, p.Y]; }), m = this.cam.at(0, 0, PANE), mx = m.X, my = m.Y, r = this.R * GLASS * 1.15; if (Math.hypot(x - mx, y - my) > r) return -1;
    const far = [[0, 1], [1, 2], [0, 2]].map(([a, b]) => { const [ax, ay] = c[a], [bx, by] = c[b], n = Math.hypot(bx - ax, by - ay), f = (px, py) => ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / n; return f(x, y) * Math.sign(f(mx, my)) / Math.abs(f(mx, my)); }); return far.indexOf(Math.min(...far));
  }
}
if (typeof module !== "undefined") module.exports = { Scene, Camera, EYE, LOOKS, NAMES, WALLS, RING, GLASS, SIDE, FRONT, PANE, LONG };
