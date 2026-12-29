/* The three pictures of the aircraft: the large one, the one from the front, and the plan or part in the third window.
   Units are pixels of the frame, 1200 wide. */
"use strict";
const SCENE = (() => {
  const { nets, PIPES, INSIDE, CAMS, ENGINES, HALF, le, te, grid, lerp } = PLANE;
  const MAIN = { x: 35, y: 80, w: 664, h: 532 }, FRONT = { x: 735, y: 78, w: 440, h: 222 }; // where each picture is on the screen
  const AXIS = [364 - MAIN.x, 345 - MAIN.y]; // where the cameras of the large picture point
  const LOOKS = {
    call: { gain: .7, inside: .35, soft: 1.7, glass: true }, fuel: { gain: .95, inside: .5, soft: 1.5 }, hyd: { gain: .95, inside: .9, soft: 1.6, dim: ["pod", "wheel"] }, power: { gain: 1, inside: .4, soft: 1.15, dim: ["wheel", "pod"], glass: true },
    ramp: { gain: .62, inside: 0, soft: 2.2, every: 2, dim: ["pod", "engine"], out: ["wheel", "blade", "rail"] }, door: { gain: .3, inside: 0, soft: 2.6 }, down: { gain: .8, inside: .6, soft: 1.7, glass: true },
  };
  /* Two cameras of our own: the first call, and the end. */
  const VIEWS = { ...CAMS, call: PLANE.look([-30, 15, 33], [1.5, .8, -5.5], 860), down: PLANE.look([31, 15, 32], [-1, 1.4, -6], 880) };

  const outline = (G) => [...G.map((r) => r[0]), ...G.at(-1), ...G.map((r) => r.at(-1)).reverse(), ...G[0].slice().reverse()];
  const sheet = (g, L, G, fill, line, k, w = 1) => {
    const P = new Path2D(); L.trace(P, outline(G)); g.save(); g.fillStyle = fill; g.fill(P); g.strokeStyle = line; g.lineWidth = w * 1.4 * k; g.lineJoin = "round"; g.stroke(P);
    const N = new Path2D(); for (const r of G) L.trace(N, r); for (let j = 0; j < G[0].length; j++) L.trace(N, G.map((r) => r[j])); g.globalAlpha = .62; g.lineWidth = w * .75 * k; g.stroke(N); g.restore();
  };
  const smear = (g, L, pts, a, k) => { const P = new Path2D(); L.trace(P, pts); g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.strokeStyle = "#8a3a0a"; for (const [w, b] of [[13, .1], [8, .16], [3.5, .24]]) { g.lineWidth = w * k; g.globalAlpha = b * a; g.stroke(P); } g.restore(); };

  /* The latch plate beside the door: a frame, two hinges, and pairs of eyes for the pins. */
  const latches = (g, L, pins, k) => {
    const at = PLANE.latchAt, seg = (P, ...uv) => L.trace(P, uv.map(([s, t]) => at(s, t))), D = new Path2D();
    for (const m of [0, .06, .1]) seg(D, [m, m * .5], [1 - m, m * .5], [1 - m, 1 - m * .5], [m, 1 - m * .5], [m, m * .5]);
    for (const t of [.2, .74]) for (const d of [0, .07]) seg(D, [0, t + d], [-.24, t + d], [-.24, t + d + .001]), seg(D, [-.24, t], [-.24, t + .07]);
    const rowsAt = [[.1, 0], [.19, 0], [.28, 1], [.36, 0], [.45, 0], [.64, 0], [.72, 0], [.8, 0], [.9, 0]];
    const eyes = rowsAt.flatMap(([t, right]) => right ? [[.82, t]] : [[.18, t], [.5, t + .005], [.82, t + .012]]);
    for (let i = 0; i < eyes.length; i++) { const n = eyes[(i + 3) % eyes.length], c = i % 2 ? [0, eyes[i][1] > .5 ? 1 : .2] : [1, eyes[i][1] > .5 ? .55 : 0]; seg(D, eyes[i], n); seg(D, eyes[i], c); }
    g.save(); g.strokeStyle = "#bfe0f2"; g.lineWidth = .7 * k; g.globalAlpha = .75; g.stroke(D);
    const eye = (s, t, r, fill) => { const P = new Path2D(); for (const q of fill ? [r] : [r, r * .62]) L.trace(P, Array.from({ length: 9 }, (_, i) => at(s + q * Math.cos(i / 8 * XRAY.TAU), t + q * .27 * Math.sin(i / 8 * XRAY.TAU)))); if (fill) { g.fillStyle = fill; g.fill(P); } g.stroke(P); };
    g.globalAlpha = .9; for (const [s, t] of eyes) eye(s, t, .075);
    pins.forEach((v, i) => { if (v) eye(i % 2 ? .82 : .18, [.1, .36, .64, .9][i >> 1], .09, v === 2 ? "#90f0f0" : "#909090"); });
    g.restore();
  };
  const door = (g, L, k) => {
    const at = PLANE.doorAt, D = new Path2D(), G = grid(1, 5, at); L.trace(D, [at(0, .02), at(.04, 0), at(.95, 0), at(1, .02), ...Array.from({ length: 9 }, (_, i) => at(1, .1 + i * .1125)), ...Array.from({ length: 10 }, (_, i) => at(0, 1 - i * .108))]);
    g.save(); g.fillStyle = "rgba(56,150,208,.92)"; g.fill(D); g.strokeStyle = "#cfeeff"; g.lineWidth = 1.2 * k; g.stroke(D);
    const N = new Path2D(), l = (...uv) => L.trace(N, uv.map(([s, t]) => at(s, t))), q = [[.22, .23], [.67, .23], [.67, .52], [.22, .52]], c = [.45, .36];
    for (const t of [.22, .53, .78]) l([0, t - .02], [1, t]); for (const s of [.22, .67]) l([s, 0], [s, 1]); l(q[0], q[1], q[2], q[3], q[0]);
    for (const [a, b] of [[q[0], [0, 0]], [q[0], [0, .4]], [q[1], [1, 0]], [q[1], [1, .4]], [q[2], [1, .78]], [q[3], [0, .78]], [q[2], [.45, 1]], [q[3], [1, 1]]]) l(a, b);
    for (let i = 0; i < 24; i++) { const a = i / 24 * XRAY.TAU, e = [c[0] + .2 * Math.cos(a), c[1] + .125 * Math.sin(a)]; l(c, e); const z = q.reduce((m, p) => Math.hypot(p[0] - e[0], (p[1] - e[1]) * 2) < Math.hypot(m[0] - e[0], (m[1] - e[1]) * 2) ? p : m); l(e, z); }
    for (const r of [.2, .185]) l(...Array.from({ length: 33 }, (_, i) => [c[0] + r * Math.cos(i / 32 * XRAY.TAU), c[1] + r * .625 * Math.sin(i / 32 * XRAY.TAU)]));
    g.globalAlpha = .7; g.lineWidth = .65 * k; g.stroke(N); g.restore();
    return G;
  };

  /* The large picture. o: name of the look, camera, size in pixels, quick, and what the flight says. */
  const main = (g, o) => {
    const { W, H, k, cam, quick } = o, look = LOOKS[o.look], L = XRAY.lens(cam, AXIS, k), near = o.look === "door";
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    const out = look.out || [], list = nets.filter((n) => !out.includes(n.name) && !(near && n.name === "body"));
    const dim = look.dim || [], pen = { line: "#a3d0ec", face: "#336f9c", w: .72 * k, W, H, gain: look.gain * (near ? .8 : 1), soft: look.soft || 2.1, every: look.every, quick };
    XRAY.nets(g, L, list.filter((n) => !dim.includes(n.name)), pen); if (dim.length && !quick) XRAY.nets(g, L, list.filter((n) => dim.includes(n.name)), { ...pen, gain: .3 });
    if (!quick && !near) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "#2f6c98"; g.lineWidth = 6 * k; g.globalAlpha = .5 * look.gain; const B = new Path2D(); for (const l of PLANE.BANDS) L.trace(B, l); g.stroke(B); g.restore(); }
    if (near) { // the skin near the door has large faces
      const N = new Path2D(), z = [-3.5, -5.6, -7.2, -8.4, -10.8, -13, -15.5], a = [1.9, 2.55, 2.95, 3.38, 3.8, 4.3];
      for (const s of z) L.trace(N, Array.from({ length: 13 }, (_, i) => PLANE.skin(s, 1.7 + i * .22))); for (const t of a) L.trace(N, z.map((s) => PLANE.skin(s, t))); z.slice(1).forEach((s, i) => a.slice(1).forEach((t, j) => { if ((i + j) % 2) L.trace(N, [PLANE.skin(z[i], t), PLANE.skin(s, a[j])]); else L.trace(N, [PLANE.skin(z[i], a[j]), PLANE.skin(s, t)]); }));
      g.save(); g.strokeStyle = "#a9cde0"; g.lineWidth = .75 * k; g.globalAlpha = .5; g.stroke(N); g.restore();
    }
    if (!quick && look.inside) for (const l of INSIDE) smear(g, L, l, look.inside, k);
    g.save(); g.strokeStyle = "#cfe8f6"; g.lineWidth = .9 * k; g.globalAlpha = Math.min(1, look.gain); const N = new Path2D(); if (look.glass) for (const l of PLANE.win) L.trace(N, l); g.stroke(N); g.restore();
    const pipes = PIPES[o.look];
    if (pipes) {
      const hot = o.look === "power", c = o.look === "fuel" ? { colour: "#e08a08", core: "#ffb52a" } : { colour: hot ? "#e8801c" : "#f8b400", core: "#fff6d2" };
      if (quick) { g.save(); g.strokeStyle = c.core; g.lineWidth = (hot ? 3 : 2) * k; const P = new Path2D(); for (const l of [...pipes.lines, ...pipes.thick || []]) L.trace(P, l); g.stroke(P); g.restore(); }
      else {
        pipes.lines.forEach((l, i) => XRAY.pipe(g, L, l, { ...c, ...(o.look === "fuel" && !i && { core: "#e8860c", colour: "#a85a06" }), wide: hot ? (i < 12 ? 8 : i < 16 ? 8.4 : 6) : i ? 3.6 : 3.2, a: hot ? .92 : 1, k }));
        for (const l of pipes.thick || []) XRAY.pipe(g, L, l, { ...c, wide: 7.5, k });
        pipes.boxes.forEach((b) => XRAY.blob(g, L, b, { colour: "#eeb818", core: "#f6e648", k }));
      }
    }
    if (o.look === "ramp") sheet(g, L, PLANE.ramp(o.swing), "rgba(34,134,186,.86)", "#8fdcff", k);
    if (near) { door(g, L, k); latches(g, L, o.pins, k); }
    return L;
  };

  const front = (g, { W, H, k }) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const L = XRAY.lens(CAMS.front, [941 - FRONT.x, 175 - FRONT.y], k);
    const solid = (names, a) => { g.save(); g.fillStyle = `rgba(3,14,22,${a})`; for (const n of PLANE.FRONT) if (names.includes(n.name)) { const p = n.g.flat().map(L.point); if (p.every(Boolean)) { const P = new Path2D(); (n.blade ? outline(n.g).map(L.point) : XRAY.hull(p)).forEach((q, i) => i ? P.lineTo(...q) : P.moveTo(...q)); g.fill(P); if (n.blade) { g.save(); g.strokeStyle = "#4f8ca8"; g.lineWidth = .7 * k; P.closePath(); g.stroke(P); g.restore(); } } } g.restore(); };
    const draw = (names, gain) => XRAY.nets(g, L, PLANE.FRONT.filter((n) => names.includes(n.name)), { line: "#4c8aa6", face: "#1f5674", w: .55 * k, W, H, gain, back: .16, soft: 1 });
    draw(["fin", "plane"], .95); draw(["wing"], .8); draw(["engine"], .5); solid(["blade"], .8); draw(["blade"], .8); draw(["pod", "wheel"], .6); solid(["body"], .82); draw(["body", "hump"], .5);
    g.save(); g.strokeStyle = "#9fd0e6"; g.lineWidth = .8 * k; const N = new Path2D(); for (const l of PLANE.FRONT_WIN) L.trace(N, l); g.stroke(N); g.restore();
    return L;
  };

  /* A plan of the wings from above. at: the axis and z = 0 on the picture; s: pixels for a metre. */
  const plan = (g, { W, H, k, at, s, kind }) => {
    const cam = { at: [0, 4000, 0], m: [[1, 0, 0], [0, 0, 1], [0, -1, 0]], f: s * 4000 }, L = XRAY.lens(cam, at, k), P = (x, z) => L.point([x, 0, z]), poly = (pts) => { const T = new Path2D(); pts.forEach((p, i) => i ? T.lineTo(...P(...p)) : T.moveTo(...P(...p))); T.closePath(); return T; };
    const shapes = [poly([[-HALF, le(HALF)], [-3.4, le(3.4)], [-2.63, 1.6], [2.63, 1.6], [3.4, le(3.4)], [HALF, le(HALF)], [HALF, te(HALF)], [3, te(3)], [2.63, -11], [-2.63, -11], [-3, te(3)], [-HALF, te(HALF)]]), poly([[-2.63, 30], [2.63, 30], [2.63, -40], [-2.63, -40]])];
    for (const [x, , z] of ENGINES) { shapes.push(poly([[0, .02], [.45, .38], [.62, 1], [.85, 2], [.95, 3.5], [.8, 5.6], [.45, 7.6], [.1, 8.85]].flatMap(([r, d], i, a) => [[x - r, z - d]]).concat([[.1, 8.85], [.45, 7.6], [.8, 5.6], [.95, 3.5], [.85, 2], [.62, 1], [.45, .38]].map(([r, d]) => [x + r, z - d]))), poly([[-2.75, -1], [-2, -.62], [-.5, -.7], [.5, -.7], [2, -.62], [2.75, -1], [2.3, -.95], [.5, -1], [-.5, -1], [-2.3, -.95]].map(([a, b]) => [x + a, z + b]))); }
    g.save(); g.strokeStyle = "#d8dcde"; g.lineWidth = 3 * k; g.lineJoin = "round"; for (const p of shapes) g.stroke(p); g.fillStyle = "#050607"; for (const p of shapes) g.fill(p); g.restore();
    XRAY.nets(g, L, nets.filter((n) => ["wing", "body", "engine"].includes(n.name)), { line: "#8e9499", w: .5 * k, W, H, gain: .55, soft: 3 });
    const flat = (pts, c, a = 1) => { g.save(); g.globalAlpha = a; g.fillStyle = c; g.fill(poly(pts)); g.restore(); }, O = "#d08210";
    if (kind === "fuel") {
      flat([[-.7, 30], [.7, 30], [.7, -40], [-.7, -40]], O, .85);
      for (const m of [-1, 1]) { flat([[m * 1, le(1) - .8], [m * 18, le(18) - .55], [m * 18, le(18) - .95], [m * 1, le(1) - 1.25]], O, .9); for (const x of [4.1, 8.9, 15.6]) flat([[m * x, le(x) - .2], [m * (x + .35), le(x) - .2], [m * (x + .35), le(x) - 2.2], [m * x, le(x) - 2.2]], O, .8); }
      for (const [x, , z] of ENGINES) flat([[x - .62, z - 1.4], [x + .62, z - 1.4], [x + .8, z - 3.6], [x + .3, z - 7], [x - .3, z - 7], [x - .8, z - 3.6]], O, .75);
    } else {
      flat([[-.7, 30], [.7, 30], [.7, -40], [-.7, -40]], O, .85);
      for (const m of [-1, 1]) for (const [a, b, c] of [[.64, .74, .9], [.8, .99, .85]]) flat([[m * .5, lerp(le(2), te(2), a)], [m * 20.4, lerp(le(20.4), te(20.4), a)], [m * 20.4, lerp(le(20.4), te(20.4), b)], [m * .5, lerp(le(2), te(2), b)]], O, c);
    }
    return L;
  };

  /* Small solids in grey: the fuel pump. */
  const tube = (c, r, h, ax = 1, n = 14, m = 3) => grid(m, n, (s, t) => { const p = [0, 0, 0], a = t * XRAY.TAU, u = (ax + 1) % 3, v = (ax + 2) % 3; p[ax] = (s - .5) * h; p[u] = Math.cos(a) * r; p[v] = Math.sin(a) * r; return p.map((q, i) => q + c[i]); });
  const brick = (c, d) => tube(c, 1, 1, 1, 4, 1).map((r) => r.map((p) => p)) && [0, 1, 2].flatMap((ax) => [-1, 1].map((s) => grid(2, 2, (a, b) => { const p = [0, 0, 0]; p[ax] = s; p[(ax + 1) % 3] = a * 2 - 1; p[(ax + 2) % 3] = b * 2 - 1; return p.map((q, i) => c[i] + q * d[i] / 2); })));
  const PUMP = [...brick([.5, .1, 0], [1.9, 1.3, 1.2]), ...brick([.6, .95, .1], [1.5, .4, .9]), ...brick([1.62, .1, 0], [.4, .9, .9]), tube([-.95, -.2, 0], .62, 1.5), tube([-.95, -1.1, 0], .78, .35), tube([-.95, .7, 0], .42, .5), tube([-.8, 1.1, .1], .2, .5), tube([.2, 1.3, .1], .22, .5), tube([-.1, .3, -.85], .34, .5, 2), tube([1.1, .2, -.8], .26, .5, 2), tube([.5, -.4, -.8], .3, .4, 2), grid(16, 6, (s, t) => { const a = t * XRAY.TAU, q = s * 3.2 - 1.2, up = 1.62 - Math.max(0, s - .82) * 5; return [q + (s > .82 ? -.3 * (s - .82) * 4 : 0), up + .07 * Math.cos(a), .1 + .07 * Math.sin(a)]; })].map((g) => ({ g }));
  const pump = (g, { W, H, k, at, s }) => {
    const cam = PLANE.look([-3.4, 3.2, -9], [.1, .05, 0], s * 9.9), L = XRAY.lens(cam, at, k);
    XRAY.nets(g, L, PUMP, { line: "#9fb4c4", face: "#6d8496", w: .45 * k, W, H, gain: .8, back: .6, soft: .5 });
  };

  /* A bench of switches in a dim room; shut: how many levers are down. */
  const bench = (g, { W, H, k, shut }) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#26333f"); bg.addColorStop(.55, "#64798b"); bg.addColorStop(1, "#7d92a3"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const cam = PLANE.look([-4.4, 6.2, -7.4], [.5, 0, 1.2], 300), L = XRAY.lens(cam, [150, 70], k), line = (w, c, ...l) => { const P = new Path2D(); for (const q of l) L.trace(P, q); g.lineWidth = w * k; g.strokeStyle = c; g.stroke(P); };
    g.lineCap = "round"; const seams = []; for (let i = -5; i < 6; i++) seams.push([[i * 1.7 - 6, 0, 9], [i * 1.7, 0, -6]], [[-12, 0, i * 1.6 + 2], [12, 0, i * 1.6 + 1]]); g.globalAlpha = .35; line(.6, "#1a242d", ...seams); g.globalAlpha = 1;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = -5.6 + r * .75, z = -1.4 + i * .92; line(4, "#151c23", [[x, 0, z], [x, .32, z]]); line(1, "#a9bccb", [[x - .1, .34, z], [x + .1, .34, z]]); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 7.4 + r * .75, z = -.6 + i * .92; line(4, "#151c23", [[x, 0, z], [x, .32, z]]); }
    g.globalAlpha = .5; line(.8, "#121a21", ...[0, 1, 2, 3].map((i) => [[-3 + i * .4, 0, 9], [-3 + i * .4, 0, 5.4 - i * .3], [.5 + i * .5, 0, 3.8 - i * .3], [3 + i * .4, 0, 3.8 - i * .3]])); g.globalAlpha = 1;
    /* Levers: two posts and an arm. A shut one lies across both and has a light. */
    let n = 0; for (const [x, zs] of [[-1.8, [.2, 1.5]], [-.4, [.1, 1.4, 2.8]], [2.2, [.2, 1.6]], [3.6, [.1, 1.5]]]) for (const z of zs) {
      const down = n++ < shut, a = [x, .42, z - .5], b = down ? [x, .46, z + .55] : [x + .06, 1.5, z + .1], m = [.35, .7].map((t) => a.map((v, i) => v + (b[i] - v) * t));
      line(5.6, "#10161c", [[x, 0, z - .5], a], [[x, 0, z + .55], [x, .34, z + .55]]); line(5, "#141b22", [a, b]); line(3.2, "#b9cad8", [m[0], m[1]]); line(1, "#dfe9f0", [[x - .1, .44, z - .5], [x + .1, .44, z - .5]]); if (down) line(3.6, "#90f0f0", [b, [b[0] + .02, b[1], b[2]]]);
    }
    for (const c of [-1.9, 2.6]) { const f = (x, y, z) => L.point([c + x, y, z]), box = new Path2D(); [[-1, .5, -2.1], [1, .5, -2.1], [1.1, .5, -3.4], [-1.1, .5, -3.4]].forEach((p, i) => i ? box.lineTo(...f(...p)) : box.moveTo(...f(...p))); g.fillStyle = "rgba(150,170,186,.55)"; g.fill(box); for (const x of [-.62, 0, .62]) { line(9, "#0c1116", [[c + x, .5, -2.4], [c + x, .5, -3.4]]); line(7, "#1d2831", [[c + x, .52, -2.4], [c + x + .01, .52, -2.4]]); } }
    const v = g.createRadialGradient(W * .5, H * .55, H * .3, W * .5, H * .55, W * .62); v.addColorStop(0, "rgba(0,4,10,0)"); v.addColorStop(1, "rgba(0,4,10,.72)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };
  return { MAIN, FRONT, AXIS, VIEWS, LOOKS, main, front, plan, pump, bench };
})();
