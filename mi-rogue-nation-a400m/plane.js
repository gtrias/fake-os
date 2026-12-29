/* The Haywain 62: a parametric cargo aircraft as nets of points, its pipes, and one camera for each screen.
   Metres. x to starboard, y up, z to the nose; z = 0 where the two leading edges would meet.
   Plan and heights were measured on the frames, and the cameras were solved from the same points (docs, "How it's built"). */
"use strict";
const PLANE = (() => {
  const lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin;
  /* Value of a table of [key, …values] at a key, with soft joins. */
  const table = (rows) => (k) => {
    let i = 0; while (i < rows.length - 2 && k < rows[i + 1][0]) i++;
    const a = rows[i], b = rows[i + 1], t = Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0])));
    return a.slice(1).map((v, n) => lerp(v, b[n + 1], t));
  };

  /* ---- body: half width, top, bottom, by z from the nose to the tail ---- */
  const rear = table([[6.5, 2.63, 2.63, -2.6], [-10.5, 2.63, 2.63, -2.6], [-13, 2.6, 2.62, -2.15], [-16, 2.4, 2.58, -1.3], [-19, 2.02, 2.5, -.4], [-22, 1.45, 2.38, .4], [-25, .75, 2.2, 1.05], [-27.3, .12, 1.85, 1.5]]);
  const body = (z) => { if (z <= 6.5) return rear(z); const t = Math.min(1, (z - 6.5) / 8), k = (1 - t ** 2.3) ** .59; return [2.63 * k, -.2 * t + 2.63 * k * (1 - .12 * sin(Math.PI * t)), -.2 * t - 2.6 * k]; };
  const skin = (z, a, k = 1) => { const [w, t, b] = body(z), h = (t - b) / 2; return [w * k * cos(a), (t + b) / 2 + h * k * sin(a), z]; };

  /* ---- wing: u goes from the leading edge (0) to the trailing edge (1) ---- */
  const HALF = 21.2, le = (x) => -.325 * Math.abs(x), te = (x) => -8 - .075 * (Math.abs(x) - 2.8), wingY = (x) => Math.abs(x) < 2.8 ? 2.61 : lerp(2.61, 1.64, (Math.abs(x) - 2.8) / 18.4);
  const thick = (x) => lerp(.95, .28, Math.min(1, Math.abs(x) / HALF));
  const foil = (u) => 1.3 * Math.sqrt(u) * Math.max(0, 1 - u) ** .8;
  const wing = (x, u, side = 0) => [x, wingY(x) + side * thick(x) * foil(u) * (side < 0 ? .75 : 1), lerp(le(x), te(x), u)];

  const ENGINES = [[-12.1, 1.17, .78], [-5.9, 1.63, 2.87], [5.9, 1.63, 2.87], [12.1, 1.17, .78]]; // 1 to 4, tip of the spinner
  const DOOR = { z: -9.6, half: .5, top: 1.05, low: -1.45 }, RAMP = { front: -14.3, back: -19.6, half: 1.6, end: 1.28 };

  const grid = (nu, nv, at) => Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => at(i / nu, j / nv, i, j)));
  const nets = [];
  const net = (name, g, more = {}) => nets.push({ name, g, ...more });

  /* Body, and the low hump where the wing goes in. */
  net("body", grid(56, 36, (s, t) => skin(14.5 - 41.8 * (s < .26 ? (s / .26) ** 1.9 * .2 : .2 + (s - .26) / .74 * .8), t * TAU)), { su: 1, sv: 1, coarse: 3 });
  net("hump", grid(12, 10, (s, t) => { const z = 1.6 - 12.4 * s, w = sin(Math.PI * Math.min(1, Math.max(0, s))) ** .5; return [2.3 * cos(t * Math.PI), 2.05 + 1.3 * w * sin(t * Math.PI), z]; }), { coarse: 3 });
  /* Wings, one net from tip to tip for each face. */
  for (const side of [1, -1]) net("wing", grid(26, 15, (s, t) => wing(lerp(-HALF, HALF, s), t ** 1.6, side)), { flip: side > 0, coarse: 2, su: 2 });
  /* Rails of the flaps, under the wing. */
  for (const x of [-16.2, -9.2, -3.9, 3.9, 9.2, 16.2]) net("rail", grid(8, 6, (s, t) => { const p = wing(x, .1 + 1.06 * s, 0), r = .27 * sin(Math.PI * s) ** .7; return [p[0] + r * .5 * cos(t * TAU), p[1] - .42 + r * sin(t * TAU), p[2]]; }), { coarse: 4 });
  /* Tail. */
  const finY = [2.2, 9.46], fin = (s, u) => [0, lerp(finY[0], finY[1], s), lerp(lerp(-17.4, -22.2, s), lerp(-25.4, -26.4, s), u)];
  for (const side of [1, -1]) net("fin", grid(9, 9, (s, t) => { const p = fin(s, t); return [side * .42 * foil(t) * lerp(1.2, .8, s), p[1], p[2]]; }), { flip: side < 0, coarse: 3 });
  for (const side of [1, -1]) net("plane", grid(16, 7, (s, t) => { const x = lerp(-9.75, 9.75, s), a = Math.abs(x) / 9.75; return [x, 9.4 - .25 * a + side * .3 * foil(t) * (1.2 - .6 * a), lerp(lerp(-21.6, -25.1, a), lerp(-26.4, -27.1, a), t)]; }), { flip: side > 0, coarse: 2 });
  /* Engines: spinner, cowl, eight curved blades. */
  const cowl = table([[0, .02, 0], [-.12, .2, 0], [-.45, .4, 0], [-.95, .5, 0], [-1.05, .62, -.06], [-1.6, .82, -.12], [-3.2, .95, -.2], [-5.2, .9, -.12], [-7, .6, .1], [-8.3, .28, .25], [-8.85, .05, .3]]);
  ENGINES.forEach(([x, y, z], e) => {
    net("engine", grid(20, 14, (s, t) => { const d = -8.85 * (s < .3 ? s / .3 * .12 : .12 + (s - .3) / .7 * .88), [r, dy] = cowl(d); return [x + r * .86 * cos(t * TAU), y + dy + r * sin(t * TAU), z + d]; }), { coarse: 3, engine: e });
    for (let b = 0; b < 8; b++) net("blade", grid(11, 3, (s, t) => {
      const r = lerp(.42, 2.72, s), a = b / 8 * TAU + .22 + .62 * s * s - .3 * sin(s * Math.PI), chord = .62 * (s < .1 ? .7 : s > .95 ? .5 : 1), pitch = lerp(1, .55, s), w = (t - .5) * chord;
      const tx = -sin(a), ty = cos(a), cx = cos(a), cy = sin(a);
      return [x + cx * r + tx * w * cos(pitch), y + cy * r + ty * w * cos(pitch), z - .72 + w * sin(pitch)];
    }), { coarse: 3, blade: true, engine: e });
  });
  /* Wheel houses at both sides, and the wheels. */
  for (const s of [-1, 1]) {
    net("pod", grid(18, 14, (a, t) => { const z = 3 - 14 * a, w = sin(Math.PI * a) ** .55; return [s * (2.45 + 1.25 * w * cos(t * TAU)), -1.7 + 1.02 * w * sin(t * TAU), z]; }), { flip: s < 0, coarse: 3 });
    for (const z of [-1.1, -2.75, -4.4]) for (const dx of [2.35, 3.15]) net("wheel", grid(5, 14, (a, t) => { const c = a * TAU * .8 + 3.8, r = .46 + .17 * cos(c); return [s * dx + .17 * sin(c), -2.5 + r * sin(t * TAU), z + r * cos(t * TAU)]; }), { coarse: 4 });
  }
  for (const dx of [-.33, .33]) net("wheel", grid(5, 12, (a, t) => { const c = a * TAU * .8 + 3.8, r = .34 + .13 * cos(c); return [dx + .13 * sin(c), -3.15 + r * sin(t * TAU), 10.4 + r * cos(t * TAU)]; }), { coarse: 4 });

  /* Lines that are not nets: the windows of the cockpit, the leg of the nose wheel. */
  const win = [], side = (z, a) => skin(z, a, 1.004);
  for (const s of [-1, 1]) {
    const at = (z, a) => { const p = side(z, a); return [s * p[0], p[1], p[2]]; };
    win.push([at(11.9, 1.56), at(12.35, 1.1), at(11.6, .93), at(10.75, 1.2), at(10.8, 1.56)], [at(12.3, 1.03), at(12.1, .6), at(11, .58), at(11.45, .9), at(12.3, 1.03)], [at(11.95, .52), at(11.2, .3), at(9.9, .36), at(10.6, .56), at(11.95, .52)]);
  }
  win.push([[0, -2.2, 10], [0, -3.15, 10.4]], [[-.33, -3.15, 10.4], [.33, -3.15, 10.4]]);

  /* ---- the pipes: lists of points, how wide, and boxes that glow ---- */
  const run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), low = (x, u) => wing(x, u, -.6), top = (x, u) => wing(x, u, 1.05);
  const box = (x, y, z, w, h, d) => { const c = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) for (const k of [0, 1, 2]) { const v = [a * w, b * h, e * d]; v[k] *= .68; c.push([x + v[0], y + v[1], z + v[2]]); } return c; };
  const PIPES = {
    fuel: {
      lines: [run(24, (t) => low(lerp(-20.6, 20.6, t), .1)), ...[-17.8, -8.6, -4.1, 4.1, 8.6, 17.8].map((x) => run(4, (t) => low(x, lerp(.1, .52, t))))],
      glow: [.6, 1, 1.25, 1.25, 1, 1, 1],
      boxes: ENGINES.map(([x, y, z]) => box(x, y - .15, z - 4.3, .46, .46, .8)),
    },
    hyd: {
      lines: [1, -1].flatMap((s) => [run(18, (t) => top(s * lerp(3.3, 19.6, t), .84)), ...[3.3, 8.2, 14.2, 19.6].map((x) => run(2, (t) => top(s * x, lerp(.84, .99, t))))]),
      glow: [1.2],
      thick: [1, -1].flatMap((s) => [[4.8, 6.6], [9, 10.8], [12, 13.6], [15.6, 17.6]].map(([a, b]) => run(4, (t) => top(s * lerp(a, b, t), .84)))),
      boxes: [],
    },
    power: {
      lines: [
        ...[[-.2, .84], [.45, .8], [2.7, .84], [3.4, .84], [1.15, .82], [2, .82], [-1.2, .8], [4.1, .82]].map(([a, k], i) => run(14, (t) => skin(lerp(i % 3 ? 7.2 : 10.8, -9, t), a, k))),
        ...[9, 4.9, 1.2, -3.2].map((z, i) => run(26, (t) => skin(z + .35 * sin(t * 9 + i), i % 2 ? t * TAU : t * 4.4 - .7, .84))),
        ...[[13.3, .92, .1], [12.55, .84, -.12], [11.85, .8, .14]].map(([z, k, d]) => run(24, (t) => { const p = skin(z, t * TAU, k); return [p[0], p[1], p[2] + d * p[1]]; })),
        run(3, (t) => skin(lerp(13.3, 11.85, t), -1.2, .86)),
        run(16, (t) => top(lerp(-15, 15, t), .34)), run(16, (t) => top(lerp(-9, 9, t), .72)), run(4, (t) => top(3.4, lerp(.2, .9, t))), run(4, (t) => top(-3.4, lerp(.2, .9, t))),
      ],
      glow: [1.5], boxes: [box(.3, -.5, 8.5, 1.4, .4, 1.25), box(.9, .7, 11.2, .4, .36, .5), box(1.3, -.95, 10.7, .36, .4, .6), ...ENGINES.slice(1, 3).map(([x, y, z]) => box(x, y - .15, z - 3.4, .42, .42, .8))],
    },
  };
  /* Dull orange inside the body and wings, always there. */
  const INSIDE = [
    ...[.5, 1.3, 2, 2.8, 3.7, 4.4, 5.2, 5.9].map((a, i) => run(12, (t) => skin(lerp(9.5 - i % 3 * 2, -17 + i % 2 * 5, t), a, .74))),
    ...[8, 3.4, -.6, -5.2, -9.6, -14].map((z) => run(18, (t) => skin(z, t * TAU, .78))),
    ...[-1, 1].flatMap((s) => [run(8, (t) => wing(s * lerp(3, 19, t), .56)), run(3, (t) => wing(s * 13, lerp(.3, .56, t))), run(3, (t) => wing(s * 17, lerp(.38, .56, t)))]),
    ...ENGINES.flatMap(([x, y, z]) => [run(6, (t) => [x + .3, y - .2, z - lerp(1.4, 7, t)]), run(6, (t) => [x - .3, y + .2, z - lerp(1.4, 7, t)])]),
  ];

  /* Soft blue bands: the flaps along the trailing edge, the spar of the tail. */
  const BANDS = [-1, 1].flatMap((s) => [run(6, (t) => wing(s * lerp(2.9, 20.6, t), .82)), run(6, (t) => wing(s * lerp(2.9, 20.6, t), .97))]);

  /* ---- the ramp and the side door ---- */
  /* swing: 0 shut, 1 as the crew found it. */
  const ramp = (swing) => {
    const a = .16 * swing, z0 = RAMP.front, y0 = body(z0)[2] - .02;
    return grid(14, 12, (s, t) => {
      const z = lerp(z0, RAMP.back, s), x = lerp(-1, 1, t) * lerp(RAMP.half, RAMP.end, s), y = body(z)[2] - .02 + (body(z)[1] - body(z)[2]) * .16 * (x / 2.2) ** 2, dy = y - y0, dz = z - z0;
      return [x, y0 + dy * cos(a) - dz * sin(a) * -1, z0 + dz * cos(a) - dy * sin(a)];
    });
  };
  const wall = (y) => { const [w, t, b] = body(DOOR.z), h = (t - b) / 2, m = (t + b) / 2; return -w * Math.sqrt(Math.max(0, 1 - ((y - m) / h) ** 2)) - .02; };
  const plate = (z0, z1, y0, y1, out = 0) => (s, t) => { const y = lerp(y0, y1, t); return [wall(y) - out, y, lerp(z0, z1, s)]; };
  const D = DOOR, doorAt = plate(D.z + D.half, D.z - D.half, D.top, D.low), latchAt = plate(D.z + 1.27, D.z + .62, D.top + .02, D.low + .5, .03);
  /* The eight pins: four at each side of the plate, from the top. */
  const PINS = Array.from({ length: 8 }, (_, i) => latchAt(i % 2 ? .8 : .2, [.1, .36, .64, .9][i >> 1]));

  /* The front view of the frame is not one true picture: its body is narrower and its tail nearer than its engines allow. So the parts are moved. */
  const FRONT = nets.filter((n) => n.name !== "rail").map((n) => {
    const f = { body: ([x, y, z]) => [x * .8, 1.5 + y * .77, z], hump: ([x, y, z]) => [x * .85, 1.75 + y * .5, z], wing: ([x, y, z]) => [x, wingY(x) + (y - wingY(x)) * 2, z], pod: ([x, y, z]) => [x * 1.12, y - .55, z], wheel: ([x, y, z]) => Math.abs(x) < 1 ? [x * .7, y + 2.45, z] : [x * 1.2, y - 1.1, z], fin: ([x, y, z]) => [x * 1.6, y * 1.18, z], plane: ([x, y, z]) => [x * 1.17, y * 1.18, z] }[n.name];
    return f ? { ...n, g: n.g.map((r) => r.map(f)) } : n;
  }), FRONT_WIN = win.map((l) => l.map(([x, y, z]) => [x * .8, 1.5 + y * .77, z]));

  /* ---- cameras: where, the three axes of the picture (right, up, away), and the lens ---- */
  const CAMS = {
    front: { at: [-.21, 3.32, 22.76], m: [[-.9999, .0003, -.0145], [.0016, .9963, -.0854], [.0145, -.0854, -.9962]], f: 294.3 },
    fuel: { at: [-12.13, -17.69, -18.45], m: [[.8035, .0244, -.5948], [-.4805, .6164, -.6238], [.3515, .787, .507]], f: 646.2 },
    hyd: { at: [-24.69, 21.56, 5.59], m: [[-.659, -.0335, -.7514], [.4449, .7881, -.4253], [.6065, -.6146, -.5045]], f: 710.3 },
    power: { at: [11.23, 8.38, 8.7], m: [[-.3831, .3934, .8358], [-.4206, .7313, -.537], [-.8224, -.5572, -.1147]], f: 684.8 },
    ramp: { at: [-3.87, -3.27, -20.37], m: [[.5323, .4654, -.7072], [-.7438, .6561, -.1281], [.4043, .5941, .6953]], f: 514 },
    door: { at: [-7.37, 1.43, -11.19], m: [[.3419, .006, -.9397], [.1294, .9902, .0534], [.9308, -.1398, .3378]], f: 774.6 },
  };
  /* A camera that looks from one place at another. */
  const look = (at, to, f, up = [0, 1, 0]) => {
    const n = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const z = n(to.map((c, i) => c - at[i])), r = n(x(up, z)); return { at, m: [r, x(z, r), z], f };
  };
  return { nets, win, FRONT, FRONT_WIN, PIPES, INSIDE, BANDS, CAMS, ENGINES, PINS, DOOR, RAMP, HALF, ramp, doorAt, latchAt, wing, skin, fin, body, look, le, te, grid, lerp };
})();
if (typeof module === "object") module.exports = PLANE;
