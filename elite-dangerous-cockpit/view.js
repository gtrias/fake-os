"use strict";
/* Everything the pilot sees, drawn on two canvases: the window (sky, port, ground, struts)
   and the holograms of the dashboard. Positions are pixels of the frames, 1920 × 1080: they
   were read on the still of the game with the dashboard whole, and the disc of the scanner
   was laid flat with a homography. place() puts a block of the dashboard on the page. */
(function () {
  const F = window.FLIGHT, A = window.SHAPES, TAU = Math.PI * 2, { clamp } = F;
  const C = { line: "#b45804", hot: "#dc8606", text: "#d88400", bright: "#ee9c04", mark: "#f8c000", lock: "#f8f000", cyan: "#b8f8f8", red: "#f00000", gold: "#e69a06", white: "#f0f0f0", shield: "#98dede" };
  const TEXT = '"Wheelhouse", sans-serif', FIGS = '"Wheelhouse Figures", monospace';
  /* Half of the angle between the two lines of the scanner, read on the frame: 31.5°. It is
     also half of what the window shows from side to side, so the lines are true. */
  const CONE = .55, FOCAL = 960 / Math.tan(CONE);
  const V = { w: 1280, h: 720, k: 1, u: 1, narrow: false, turn: 0, calm: false, shine: true };
  let world, sky, hud, pen, ground = null, stars = null;
  const glow = [2, 4, 8, 16].map((by) => { const c = document.createElement("canvas"); return { by, c, g: c.getContext("2d") }; });
  let P = null, scale = 1; /* the placing in use: frame pixels → page pixels */

  /* ---------- placing ---------- */
  /* Where the frames show the same blocks with the head turned. Left: the target panel, fitted on
     eight points within 7 px. Right: the energy on six, within 3; the status on seven, within 9. */
  const LOOK = { left: [[1.3338, -.1997, 2.9033], [.6528, 2.654, -.1801], [-1.9762, .2315, 1]], energy: [[1.1837, .1755, -1.4784], [-.3862, 1.1853, -.0847], [-.1518, -.0775, 1]], status: [[.7557, .2804, -1.1855], [-.2279, .802, -.0616], [-.103, -.3112, 1]] };
  function place(block) {
    if (!V.narrow) {
      const u = V.u, x0 = (V.w - 1920 * u) / 2, y0 = block === "top" ? 0 : block === "middle" ? (V.h - 1080 * u) / 2 : V.h - 1080 * u, t = Math.abs(V.turn);
      scale = u;
      if (t < .001) P = (x, y) => [x0 + x * u, y0 + y * u];
      else if (block === "top" || block === "middle") P = (x, y) => [x0 + (x - V.turn * 1700) * u, y0 + (y + t * 60) * u];
      else { const h = V.turn < 0 ? LOOK.left : LOOK[block] || LOOK.energy, m = h.map((r, i) => r.map((q, j) => (i === j ? 1 : 0) * (1 - t) + q * t)); P = (x, y) => { const a = (x - 960) / 960, b = (y - 540) / 960, w = Math.max(.04, m[2][0] * a + m[2][1] * b + m[2][2]); return [x0 + (960 + 960 * (m[0][0] * a + m[0][1] * b + m[0][2]) / w) * u, y0 + (540 + 960 * (m[1][0] * a + m[1][1] * b + m[1][2]) / w) * u]; }; }
      return;
    }
    /* A narrow page: the scanner takes the whole width, the panels stand over it, larger. */
    const s = V.w / 560, put = (s2, x0, y0, px, py) => { scale = s2; P = (x, y) => [px + (x - x0) * s2, py + (y - y0) * s2]; }, floor = V.h - 1034 * s;
    if (block === "top") put(V.w / 580, 1250, 30, 0, 2); else if (block === "middle") put(s * .95, 960, 540, V.w / 2, V.h * .4);
    else if (block === "target") put(s * .8, 74, 1034, 4, floor + 704 * s); else if (block === "status") put(s * .98, 1856, 1000, V.w - 4, floor + 692 * s);
    else put(s, 968, 1034, V.w / 2, V.h - 4);
  }
  const at = (x, y) => P(x, y);

  /* ---------- pens ---------- */
  function path(pts, shut) { pen.beginPath(); for (let i = 0; i < pts.length; i++) { const q = P(pts[i][0], pts[i][1]); if (i) pen.lineTo(q[0], q[1]); else pen.moveTo(q[0], q[1]); } if (shut) pen.closePath(); }
  function line(pts, color, wide = 1.6, shut) { path(pts, shut); pen.strokeStyle = color; pen.lineWidth = Math.max(.7, wide * scale); pen.stroke(); }
  function fill(pts, color) { path(pts, true); pen.fillStyle = color; pen.fill(); }
  const rect = (x, y, w, h, slope = 0) => [[x, y], [x + w, y + w * slope], [x + w, y + w * slope + h], [x, y + h]];
  /* cap: height of the capitals. slope: how much the line goes down for each pixel to the right; the uprights stay upright, as on a panel seen from the side. */
  function text(words, x, y, cap, { color = C.text, align = "left", slope = 0, figs = false, lean = 0, wide = 1 } = {}) {
    const o = P(x, y), r = P(x + 1, y + slope), d = P(x + lean, y + 1), k = V.k;
    pen.setTransform((r[0] - o[0]) * k * wide, (r[1] - o[1]) * k * wide, (d[0] - o[0]) * k, (d[1] - o[1]) * k, o[0] * k, o[1] * k);
    pen.font = `${cap / .7}px ${figs ? FIGS : TEXT}`; pen.textAlign = align; pen.fillStyle = color; pen.fillText(words, 0, 0); pen.setTransform(k, 0, 0, k, 0, 0);
  }
  const oval = (cx, cy, rx, ry, tilt = 0, a = 0, b = TAU, n = 48) => { const c = Math.cos(tilt), s = Math.sin(tilt); return Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n, x = rx * Math.cos(t), y = ry * Math.sin(t); return [cx + x * c - y * s, cy + x * s + y * c]; }); };

  /* ---------- the disc of the scanner ---------- */
  /* X right, Z ahead, 1 at the rim; h up, in the same unit. */
  function disc(X, Z, h = 0) { const w = 1 + .2305 * Z; return [958.5 + 197 * X / w, (884.5 + 112.7 * Z) / w - 92 * h / w]; }
  const arc = (r, a = 0, b = TAU, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return disc(r * Math.sin(t), r * Math.cos(t)); });
  /* A band between two rings, cut by two level lines of the frame, as the gauges at its sides are. */
  function band(r0, r1, side, y0, y1, n = 30) {
    const edge = (r) => { const pts = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, Z = (y - 884.5) / (112.7 - .2305 * y), X = Math.sqrt(Math.max(0, r * r - Z * Z)); pts.push([958.5 + side * 197 * X / (1 + .2305 * Z), y]); } return pts; };
    return [edge(r0), edge(r1)];
  }
  const shell = ([a, b]) => [...a, ...[...b].reverse()];

  function mark(x, y, up, color, kind, size = 6.6) {
    const s = size, d = up ? -1 : 1;
    if (kind === "ship") fill([[x, y + d * s], [x + s * .95, y - d * s * .35], [x + s * .62, y - d * s], [x - s * .62, y - d * s], [x - s * .95, y - d * s * .35]], color);
    else if (kind === "buoy") fill(rect(x - s * .6, y - s * .75, s * 1.2, s * 1.5), color);
    else { line(oval(x, y, s * 1.15, s * 1.15, 0, 0, TAU, 14), color, 2); fill(oval(x, y, s * .5, s * .5, 0, 0, TAU, 10), color); }
  }

  function scanner(S) {
    const dark = pen.createRadialGradient(...at(958, 905), 0, ...at(958, 905), 205 * scale); dark.addColorStop(0, "rgba(16,2,1,.92)"); dark.addColorStop(1, "rgba(30,6,2,.86)"); fill(arc(1), dark);
    for (let i = 1; i <= 9; i++) line(arc(F.ring(i)), ["", "#7c2c06", "#7c2c06", "#863208", "#8c3608", "#943c08", "#9c4006", "#a84a04", "#b85602", "#c86400"][i], i > 7 ? 2 : 1.7);
    for (let i = 0; i < 8; i++) line(arc(1, i * TAU / 8 + .012, (i + 1) * TAU / 8 - .012, 12), "#f49400", 3);
    const cone = V.narrow ? Math.atan(V.w / 2 / focal()) : CONE; for (const s of [-1, 1]) line([disc(0, .03), disc(Math.sin(cone * s) * .938, Math.cos(cone) * .938)], "#9c4408", 1.5);
    if (S.sun) { const [x, , z] = F.axes(S.yaw, S.pitch, S.roll).map((m) => m[0] * S.sun[0] + m[1] * S.sun[1] + m[2] * S.sun[2]), l = Math.hypot(x, z) || 1, [sx, sy] = disc(x / l * .72, z / l * .72); for (const [r, c] of [[7, "#f8580030"], [4, "#f8800070"], [1.8, "#ffe0a0"]]) fill(oval(sx, sy - 2, r * .7, r * 1.3, 0, 0, TAU, 12), c); }
    fill([[948, 888], [970, 888], [959, 878.5]], C.mark);
    /* far ones first, so that near poles stand in front */
    for (const c of S.jump && S.jump.phase === "dark" ? [] : F.scan(S).filter((q) => q.seen).sort((a, b) => b.z - a.z)) {
      const foot = disc(c.x, c.z), head = disc(c.x, c.z, c.h), up = c.h >= 0, tall = Math.abs(head[1] - foot[1]), mine = c.id === S.target, color = mine ? C.lock : c.kind === "buoy" ? "#f0e8d8" : C.mark;
      pen.globalAlpha = c.beyond ? .55 : 1;
      if (tall > 5) { line([foot, [head[0], head[1] + (up ? 5 : -5)]], "#c07000", 2.2); line(oval(foot[0], foot[1], 3.4, 1.7, 0, 0, TAU, 10), "#a85800", 1.4); }
      mark(head[0], head[1], up, color, c.kind); pen.globalAlpha = 1;
      if (mine) for (const s of [-1, 1]) line([[head[0] + s * 11, head[1] - 6], [head[0] + s * 16, head[1]], [head[0] + s * 11, head[1] + 6]], C.lock, 1.8);
    }
  }
  /* The range of the scanner, on the ruler below. */
  function ruler(S) {
    const i = Math.log2(S.range / 1000), n = 17, spot = (k) => { const t = k / (n - 1) * 2 - 1; return [957 + t * 97, 1023.5 - 9.5 * t * t]; };
    for (let k = 0; k < n; k++) { const [x, y] = spot(k); line([[x, y - 6], [x, y + 6]], "#8c3a08", 1.6); }
    const [x, y] = spot(i * 4); fill(rect(x - 3.5, y - 10, 7, 20), "#f8f000");
  }
  const topOf = 855.8, footOf = 1006.5;
  function gauges(S) {
    /* left: heat */
    const heat = clamp(S.heat, 0, 1.3), y = (h) => footOf - (footOf - 890) * h; fill(shell(band(1.19, 1.258, -1, 888, footOf)), "#2c0e02"); fill(shell(band(1.19, 1.258, -1, y(Math.min(1, heat)), footOf)), heat > .9 ? C.red : C.gold);
    line([...band(1.29, 1.3, -1, topOf, 905)[0].reverse(), [745, topOf]], "#e08800", 2); line([[695.5, 905], [717, 905]], "#b86808", 1.6); line([[718, 867], [738, 867]], "#a05808", 1.6); line([[800, footOf], [844, footOf]], C.gold, 2);
    text(String(Math.round(heat * 100)).padStart(3, "0") + "%", 785, 833, 13.5, { figs: true, slope: -.25, color: C.bright, lean: .12, wide: .92 });
    for (const i of [0, 1, 2]) line([[761.5 + i * 5.6, 847 - i * 1.5], [760 + i * 5.6, 838 - i * 1.5], [765 + i * 5.6, 830 - i * 1.5], [763.5 + i * 5.6, 822 - i * 1.5]], C.red, 2.5);
    /* right: speed, its good part in blue, and the order of the pilot as a pointer */
    const full = F.top(S), v = clamp(Math.abs(S.v) / full, 0, 1), [a, b] = band(1.18, 1.307, 1, topOf, footOf, 24), [c, d] = band(1.35, 1.378, 1, topOf + 2, footOf - 2, 34), [e, f] = band(1.115, 1.155, 1, topOf, footOf, 24);
    for (let i = 0; i < 24; i++) { const on = (24 - i - .5) / 24 <= v, dip = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 5]; fill([a[i], dip(a[i], b[i]), b[i], [b[i + 1][0], b[i + 1][1] - 1.4], dip([a[i + 1][0], a[i + 1][1] - 1.4], [b[i + 1][0], b[i + 1][1] - 1.4]), [a[i + 1][0], a[i + 1][1] - 1.4]], on ? `rgb(${240 - i},${164 - i * 2.4},4)` : "#2a0c02"); }
    for (let i = 0; i < 34; i++) fill([c[i], d[i], [d[i + 1][0], d[i + 1][1] - 1.6], [c[i + 1][0], c[i + 1][1] - 1.6]], "#f0a010");
    for (let i = 7; i < 17; i++) fill([e[i], f[i], [f[i + 1][0], f[i + 1][1] - 1.4], [e[i + 1][0], e[i + 1][1] - 1.4]], i > 9 && i < 14 ? "#a0e8f0" : "#4c98a4");
    line([[1108, footOf], [1157, footOf]], "#f08000", 2);
    const py = footOf - (footOf - topOf) * S.throttle, [g, h] = band(1.12, 1.39, 1, py, py + .01, 1); line([g[0], h[0]], C.bright, 2.4); line([[h[0][0] + 1, py - 4], [h[0][0] + 9, py], [h[0][0] + 1, py + 4], [h[0][0] - 3, py]], C.bright, 2, true);
    text(String(Math.round(Math.abs(S.v))), 1130, 834, 15, { figs: true, slope: .34, color: C.bright, lean: -.14, wide: .84 });
  }

  /* ---------- S3: the berth, S4: the ground ---------- */
  function slab(X, Z, h = 0) { const w = 1 + .117 * Z; return [957 + 126.3 * X / w, (927 + 32.5 * Z) / w - 92 * h / w]; }
  const UNIT = 45, ship = A.hoopoe();
  function berth(S) {
    const o = F.over(S), shape = [[-.86, 1], [.86, 1], [.93, .94], [.94, .42], [1, .36], [1, -.1], [1.04, -.13], [1.04, -.9], [.96, -1], [-.96, -1], [-1.04, -.9], [-1.04, -.13], [-1, -.1], [-1, .36], [-.94, .42], [-.93, .94]].map(([x, z]) => slab(x * .985, z));
    fill(shape, "rgba(60,12,4,.72)"); line(shape, "#d08018", 1.8, true);
    const red = "#c01818", at2 = (r) => Array.from({ length: 41 }, (_, i) => slab(r * Math.cos(i / 40 * TAU), r * Math.sin(i / 40 * TAU)));
    for (const r of [.176, .29, .4, .46]) line(at2(r), r < .3 ? red : "#8c1410", 1.5); line([slab(-.88, 0), slab(.88, 0)], red, 1.4); line([slab(0, .97), slab(0, -.85)], red, 1.4);
    for (const z of [.86, .66]) line([slab(-.24, z - .16), slab(0, z), slab(.24, z - .16)], "#a01814", 1.5);
    /* the ship, where it is; at the edge when it is farther than the slab can show */
    const X = clamp(o[0] / UNIT, -1.25, 1.25), Z = clamp(o[2] / UNIT, -1.35, 1.2), H = Math.max(0, o[1]) / UNIT * .62, out = Math.abs(o[0] / UNIT) > 1.25 || Math.abs(o[2] / UNIT) > 1.35;
    const foot = slab(X, Z), h = Math.min(H, 1.05); line([foot, slab(X, Z, h)], "#c02018", 2); line(oval(foot[0], foot[1], 6, 2.4, 0, 0, TAU, 14), "#e03020", 1.6);
    const m = F.axes(0, .42, S.roll), k = 1 / UNIT; pen.globalAlpha = out ? .6 : 1;
    model(ship, (p) => { const x = p[0] * m[0][0] + p[1] * m[0][1], y = p[0] * m[1][0] + p[1] * m[1][1] + p[2] * m[1][2], z = p[2], q = slab(X + x * k, Z, h + y * k * .9 + .06); return [q[0], q[1], z]; }, { edge: "#f88020", inner: "#b03010", wide: 1.6, skip: (q) => q.legs && !S.legs }); pen.globalAlpha = 1;
    text(o.map((v) => v.toFixed(1) + "m").join(","), 1110, V.narrow ? 1030 : 1044, 12, { align: "right", color: "#b86830", wide: .93 });
    /* left: height; right: speed */
    const pile = (x0, x1, y0, y1, w0, w1, n, on, color) => { for (let i = 0; i < n; i++) { const t = i / n, t2 = (i + .86) / n, m2 = (a, b, q) => a + (b - a) * q; fill([[m2(x0, x1, t), m2(y0, y1, t)], [m2(x0, x1, t) + m2(w0, w1, t), m2(y0, y1, t)], [m2(x0, x1, t2) + m2(w0, w1, t2), m2(y0, y1, t2)], [m2(x0, x1, t2), m2(y0, y1, t2)]], on(n - 1 - i) ? color(i) : "#2a0c02"); } };
    pile(794, 744.6, 888, 1027.7, 19.5, 25.4, 22, (i) => i < clamp(o[1], 0, 110) / 5, (i) => (i < 8 ? C.gold : "#e07010")); text(String(Math.round(Math.max(0, o[1]))), 773, 876, 15, { figs: true, align: "center", slope: -.3, color: C.bright });
    pile(1127, 1163, 893, 1031, 14, 27, 24, (i) => i < clamp(S.v, 0, 26), () => "#f08a10"); pile(1152, 1212, 893, 1031, 6, 9, 30, () => true, () => "#f0a820"); pile(1118, 1158, 893, 1031, 5, 6, 26, () => true, (i) => (i > 7 && i < 19 ? "#58b0e8" : "#3c1204"));
    text(String(Math.round(S.v)), 1128, 872, 15, { figs: true, slope: .3, color: C.bright, wide: .84 });
  }
  function groundDisc(S) {
    const alt = Math.max(0, S.mode === "hover" || S.mode === "down" ? F.over(S)[1] : S.p[1] - 1), near = clamp(1 - alt / 70, 0, 1), H = .56 * near, R = .94, tilt = (X, Z) => H - X * Math.sin(S.roll) * .5 - Z * Math.sin(S.pitch) * .5;
    const rim = (h) => Array.from({ length: 73 }, (_, i) => { const t = i / 72 * TAU, X = R * Math.sin(t), Z = R * Math.cos(t); return disc(X, Z, h ? tilt(X, Z) : 0); }), topRim = rim(1), foot = rim(0);
    fill(foot, "rgba(60,4,2,.9)");
    if (near > .01) { const wall = []; for (let i = 0; i <= 72; i++) if (Math.cos(i / 72 * TAU) < .12) wall.push(i); fill([...wall.map((i) => topRim[i]), ...[...wall].reverse().map((i) => foot[i])], "#1c0602"); for (const i of wall) if (i + 1 <= 72) for (const f of [0, .5]) { const a = topRim[i], b = topRim[Math.min(72, i + 1)], c = foot[Math.min(72, i + 2)]; line([[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], [c[0] + (b[0] - a[0]) * f, c[1]]], "#e88c18", 1.4); } }
    const lid = pen.createLinearGradient(...at(958, 790), ...at(958, 1000)); lid.addColorStop(0, "#8c0406"); lid.addColorStop(1, "#4c0002"); fill(topRim, lid); line(foot, "#f0e010", 2.6); line(topRim, C.gold, 2, true);
    /* the field: near, in the scale of the berth; far, in that of the scanner */
    const mid = tilt(0, 0), o = F.over(S);
    if (o && S.mode !== "fly") { const c = [-o[0] / 60, -o[2] / 60], l = Math.hypot(...c), k = l > .8 ? .8 / l : 1, spot = (r) => Array.from({ length: 29 }, (_, i) => { const X = c[0] * k + r * Math.cos(i / 28 * TAU), Z = c[1] * k + r * Math.sin(i / 28 * TAU); return disc(X, Z, tilt(X, Z)); }); for (const r of [.05, .12, .2]) line(spot(r), "#ff7060", 1.8); }
    else for (const c of F.scan(S).filter((q) => q.seen)) { const X = c.x * .9, Z = c.z * .9, q = disc(X, Z, tilt(X, Z)); mark(q[0], q[1], true, c.id === S.target ? C.lock : "#f8a060", c.kind, 5.4); }
    const pole = .32 * Math.min(1, alt / 70) + .5 * clamp((alt - 70) / 400, 0, 1), a = disc(0, 0, mid), b = disc(0, 0, mid + pole), color = S.mode === "fly" && S.pitch < -.02 && alt < 120 ? "#ff4030" : "#48d0d0"; line([a, b], color, 2.6);
    fill([[b[0] - 18, b[1] + 1], [b[0] - 13, b[1] - 9], [b[0], b[1] - 13], [b[0] + 13, b[1] - 9], [b[0] + 18, b[1] + 1], [b[0], b[1] + 4]], "rgba(10,60,64,.9)"); line([[b[0] - 18, b[1] + 1], [b[0] - 13, b[1] - 9], [b[0], b[1] - 13], [b[0] + 13, b[1] - 9], [b[0] + 18, b[1] + 1], [b[0], b[1] + 4]], color, 1.8, true); line([[b[0] - 18, b[1] + 1], [b[0], b[1] - 2], [b[0] + 18, b[1] + 1]], color, 1.2);
  }

  /* ---------- the models at the sides ---------- */
  function model(parts, project, look) { A.wire(pen, parts, (p) => { const q = project(p), r = at(q[0], q[1]); return [r[0], r[1], q[2]]; }, { ...look, wide: (look.wide || 1.4) * Math.max(.6, scale) }); }
  /* Seen as the ship sees it: the hologram turns when the ship goes round its target. */
  function turned(S, c, parts, r, cx, cy, size, look) {
    const m = F.axes(S.yaw, S.pitch, S.roll), to = F.place(S, c.id).map((v, i) => v - S.p[i]), l = Math.hypot(...to) || 1, f = to.map((v) => v / l), up = m[1], rx = [up[1] * f[2] - up[2] * f[1], up[2] * f[0] - up[0] * f[2], up[0] * f[1] - up[1] * f[0]], rl = Math.hypot(...rx) || 1, right = rx.map((v) => v / rl), u = [f[1] * right[2] - f[2] * right[1], f[2] * right[0] - f[0] * right[2], f[0] * right[1] - f[1] * right[0]];
    const lift = .5, k = size / r; /* seen a little from above and from the right, so that a wheel does not become a circle */
    model(parts, (p) => { const x = p[0] * right[0] + p[1] * right[1] + p[2] * right[2], y = p[0] * u[0] + p[1] * u[1] + p[2] * u[2], z = p[0] * f[0] + p[1] * f[1] + p[2] * f[2], x2 = x * .87 + z * .49, z2 = z * .87 - x * .49; return [cx + x2 * k, cy - (y * Math.cos(lift) + z2 * Math.sin(lift)) * k, z2]; }, look);
  }
  const PORT = A.tallow(F.DECK), HOLO = { station: [PORT, 1010], field: [A.garden(), 190], buoy: [A.lamp(), 24], ship: [A.skiff(), 20] };
  function pedestal(cx, cy, flip) {
    const t = .1 * flip; line(oval(cx, cy - 26, 66, 25, t), "#7c3006", 1.7); line(oval(cx, cy - 14, 88, 35, t), "#a04808", 1.8); for (const d of [0, 10]) line(oval(cx - 4 * flip, cy + d + 2, 95, 42, t, .12, Math.PI - .12, 30), "#a86010", 1.7);
    for (const [q, c] of [[1.8, "#48140460"], [1, "#f89020"], [.55, "#ffd040"]]) fill(oval(cx, cy + 24, 17 * q, 6.5 * q, t, 0, TAU, 20), c);
  }
  function orrery(cx, cy, t) {
    for (const [r, a, s] of [[72, 5.5, 5], [54, 1.1, 0], [36, .3, 7], [58, 2.7, 9]]) { line(oval(cx, cy, r * 1.18, r * .72, -.3), C.white, 1.8); if (s) { const q = oval(cx, cy, r * 1.18, r * .72, -.3, a + t * .02, a + t * .02 + .01, 1)[0]; fill(oval(q[0], q[1], s, s, 0, 0, TAU, 18), "#2c3450"); line(oval(q[0], q[1], s, s, 0, 0, TAU, 18), C.white, 1.5); } }
    fill(oval(cx, cy, 22, 21, 0), "#28304c"); line(oval(cx, cy, 22, 21, 0), "#c8d0e8", 1.4);
  }
  function target(S, starry) {
    const c = S.contacts.find((q) => q.id === S.target), mine = S.berth && c.id === F.home(S).id, sys = starry && F.system(S.course || S.system), far = starry ? F.lightYears(S.system, sys.id).toFixed(2) + "ly" : F.span(F.distance(S));
    place(V.narrow ? "target" : "dash");
    if (V.narrow) fill([[74, 795], [438, 760], [438, 972], [74, 1036]], "rgba(4,1,0,.62)");
    line([[81.7, 800.8], [432, 768]], C.hot, 2.6); text(starry ? sys.name : c.name, 88, 819, 14, { slope: -.0893, color: C.bright }); text(far, 429, 803.5, 11, { slope: -.0893, align: "right", figs: true, color: C.bright });
    line([[81.7, 846.7], [432, 807.5]], C.hot, 2.2); (starry ? [sys.sun.toUpperCase() + " SUN", "PEOPLE: " + sys.people] : c.lines).forEach((s, i) => text(i || !mine ? s : `BERTH ${S.berth.n}`, 89, 864 + i * 17.5, 12, { slope: -.111 }));
    line([[81.7, 992.5], [432, 936.7]], C.hot, 2.2); line([[81.7, 1026], [432, 966]], C.line, 2.2); line(oval(99, 1004, 11, 10.5), C.text, 1.8); fill(oval(99, 1004, 3.5, 3.5), C.text); line([[88, 1007], [110, 1001]], C.text, 1.4); text(starry ? F.system(S.system).name : c.what, 121, 1007.5, 13, { slope: -.158, color: C.bright });
    if (V.narrow) return; /* the crates, on the long arc over the panel */
    line([[438, 366], [449, 366], [434, 430], [422, 500], [416, 580], [420, 660], [431, 716], [444, 760], [455, 760]], "#c05c08", 2); line([[404, 710], [431, 710]], C.bright, 3); text(F.orderOf(S).goods, 418, 728, 13, { align: "right" }); fill(rect(292.5, 733, 125, 6), "#5a2004"); fill(rect(292.5, 733, 125 * S.crates / F.orderOf(S).crates, 6), "#c05c08"); text(`${S.crates} CRATES`, 418, 757, 11.5, { align: "right", color: "#c86c08" });
    const cx = 566, cy = 966; pedestal(cx, cy, -1); if (starry) orrery(560, 850, S.t); else { const [parts, r] = HOLO[c.kind]; turned(S, c, parts, r, 566, 872, c.kind === "field" ? 92 : 88, { spin: S.t * .03, wide: 1.7 }); }
  }
  function compass(S, starry) {
    const [cx, cy] = [706, 819], way = starry ? F.starWay(S, S.course) : F.place(S, S.target).map((v, i) => v - S.p[i]), m = F.axes(S.yaw, S.pitch, S.roll), l = Math.hypot(...way) || 1, [x, y, z] = m.map((a) => (a[0] * way[0] + a[1] * way[1] + a[2] * way[2]) / l);
    fill(oval(cx, cy, 32, 32), "rgba(24,8,4,.7)"); for (const q of [-.5, 0, .5]) { line(oval(cx, cy, Math.max(.5, Math.abs(q) * 60), 31, 0, 0, TAU, 28), "#5c3818", 1); line([[cx - 31 * Math.cos(q), cy + 31 * Math.sin(q)], [cx + 31 * Math.cos(q), cy + 31 * Math.sin(q)]], "#5c3818", 1); }
    line(oval(cx, cy, 32, 32), C.hot, 2.4); for (const a of [.35, 1.92, 3.5, 5.06]) line(oval(cx, cy, 36, 36, 0, a, a + .85, 8), "#a04404", 3); for (const [a, b] of [[8, 0], [0, 8]]) for (const s of [-1, 1]) line([[cx + s * a, cy + s * b], [cx + s * a * 2.4, cy + s * b * 2.4]], "#d87820", 1.6);
    const px = cx + x * 27, py = cy - y * 27; if (z > 0) { fill(oval(px, py, 7, 7), "#80e8f060"); fill(oval(px, py, 4.2, 4.2), "#b8ffff"); } else line(oval(px, py, 4, 4), "#b8ffff", 1.8);
  }
  function own(S) {
    const cx = 1354.6, cy = 883.5, tilt = .233, n = Math.ceil(S.skin / 34); pedestal(1347, 966, 1);
    model(ship, (() => { const m = F.axes(.12, .34, clamp(S.roll, -.7, .7) * .8 - tilt * .9); return (p) => { const v = m.map((a) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2]); return [cx + v[0] * 3.75, cy + 6 - v[1] * 3.75, v[2]]; }; })(), { wide: 1.7, skip: (q) => q.legs && !S.legs });
    [1, .925, .855].forEach((k, i) => { const on = 3 - i <= n; pen.globalAlpha = on ? 1 : .18; line(oval(cx, cy, 104.4 * k, 59.3 * k, tilt, 1.62, .906 + TAU, 60), C.shield, 2.7); }); pen.globalAlpha = 1;
    text(Math.round(S.skin) + "%", 1372, 944, 12, { figs: true, color: "#48f0e8", align: "center", slope: .02 });
    /* the hull, round the foot */
    const seg = 12; for (let i = 0; i < seg; i++) { const a = 1.86 - i * .165, on = i < S.hull / 100 * seg, q = [oval(1347, 966, 115, 47, .1, a, a - .145, 3), oval(1347, 966, 97, 38, .1, a, a - .145, 3)]; fill([...q[0], ...q[1].reverse()], on ? `rgb(${220 + i * 2},${108 + i * 6},16)` : "#3a1204"); }
    text(Math.round(S.hull) + "%", 1273, 994, 13, { figs: true, slope: .27, lean: -.05, wide: .72, color: C.bright });
  }
  /* Four shares of twelve parts. A variant of the tribute, on purpose: other columns, other names, no reset. */
  function energy(S) {
    ["PUSH", "TURN", "SKIN", "EYES"].forEach((name, i) => {
      const x = 1476 + i * 32.5, y = [872, 852, 884, 864][i], n = 12, on = S.meter ? S.meter[i] : S.shares[i] * 3; for (let k = 0; k < n; k++) fill(rect(x, y + k * 5.9, 22, 4.2, .13), n - k <= on + .01 ? `rgb(${238 - k},${160 - k * 6},6)` : "#2c0e02");
      for (let k = 0; k < 4; k++) fill(rect(x + k * 5.2, y + 74 + k * .7, 4, 4.4, .13), k < S.shares[i] ? C.bright : "#4a1c06");
      text(name, x + 10, y + 95, 8.6, { align: "center", slope: .13, wide: .86 }); text(String(i + 1), x + 10, y + 108, 7, { align: "center", figs: true, color: "#a05008" });
    });
  }
  function status(S) {
    const word = F.state(S), hot = word === "TOO FAST"; if (V.narrow) fill([[1616, 826], [1856, 852], [1856, 1022], [1616, 996]], "rgba(4,1,0,.62)"); line([[1626, 833], [1850, 858.7]], "#a84c04", 2); line([[1624, 856], [1850, 885]], "#a84c04", 2); text(word, 1735, 863, 12.5, { slope: .125, align: "center", color: hot ? "#ff5030" : C.text });
    const wave = []; for (let i = 0; i <= 70; i++) { const t = i / 70, a = 3.6 * Math.sin(t * 9.4) ** 2 * (.4 + .6 * Math.abs(Math.sin(i * 12.9 + (V.calm ? 0 : Math.floor(S.t * 12))))) * (.25 + Math.min(1, Math.abs(S.v) / 200)); wave.push([1640 + t * 196, 872 + t * 25.5 + (i % 2 ? a : -a)]); } line(wave, "#f06818", 1.3);
    line([[1628, 883], [1847, 913]], C.bright, 3); text("FUEL", 1636, 908.5, 13, { slope: .12 }); text((S.mode === "jump" ? 1.1 : .12 + .54 * Math.abs(S.v) / 290).toFixed(2) + "/h", 1829, 932.5, 13.5, { slope: .13, align: "right", figs: true, color: C.bright, wide: .95 });
    line([[1632, 912.5], [1834, 942]], "#e89010", 2); for (let i = 0; i < 12; i++) fill(rect(1633 + i * 16.8, 917.5 + i * 2.42, 13.4, 7, .144), i < S.fuel * 12 - .01 ? C.gold : "#3a1604"); line([[1628, 927], [1847, 960]], C.bright, 2.6);
    [["TOO NEAR", F.tooNear(S)], ["LEGS OUT", S.legs || S.mode === "down"], ["BAY OPEN", S.unload !== null]].forEach(([name, on], i) => { const y = 935 + i * 19.5; fill(rect(1634, y, 17, 16.5, .13), on ? "#d0f4ff" : "#7c2a06"); if (!on) fill(rect(1637.5, y + 4, 10, 9, .13), "#a8440c"); text(name, 1661, y + 18.5, 12.6, { slope: .14 }); });
  }

  /* ---------- the bands at the top, and the signs in the middle ---------- */
  const ICONS = [
    [150, 67, [[[-17, -12], [16, -6], [16, 10], [8, 8.5], [8, 14], [0, 7], [-17, 3]]], true],
    [237, 84, [[[-15, -9], [15, -3], [15, 11], [-15, 5]], [[-10, -4], [0, 4], [10, 0]]]],
    [316, 98.5, [oval(0, -5, 6, 6.5, 0, 0, TAU, 14), [[-9, 9], [-7, 2], [0, 2], [7, 4], [10, 12], [-9, 9]]]],
    [395.6, 112.6, [oval(0, 0, 9.5, 9.5, 0, 0, TAU, 18), [[0, -5], [0, 1], [-4, 0]]]],
    [466.7, 125.6, [[[-10, -8], [10, -4], [10, 9], [-10, 5], [-10, -8]], [[-10, -2], [10, 2]], [[0, -6], [0, 7]]]],
    [534.5, 140, [[[0, 9], [-1, 0], [-9, -4], [-8, -9], [-1, -5], [1, -11], [8, -5], [9, 1], [0, 2]]]],
  ];
  function bands(S) {
    place("top"); const slide = V.narrow;
    if (!slide) {
      line([[108.5, 44.4], [615, 140]], "#a85004", 2); line([[108.5, 77.4], [615, 166]], C.gold, 2.6);
      for (const [x, y, paths, lit] of ICONS) for (const p of paths) line(p.map(([a, b]) => [x + a, y + b]), lit ? C.bright : "#a04a08", lit ? 2.4 : 1.9, lit);
      if (S.news) { fill(rect(258, 74, 19, 16, .19), C.gold); text(String(S.news), 267.5, 88.5, 9, { align: "center", slope: .19, color: "#201000", figs: true }); }
    }
    line([[1267.7, 138], [1808, 33]], "#944a02", 2); line([[1267.7, 165.8], [1808, 67.3]], "#d48806", 2.6); fill([[1270, 112], [1352, 96], [1352, 120], [1270, 136]], "rgba(130,20,0,.45)"); text("HOOPOE", 1277, 128, 12.5, { slope: -.196, color: "#f08410" }); text("INFO", 1274.6, 156, 14, { slope: -.196, color: C.text });
    text(clock(S.clock), 1802, 57, 13.5, { figs: true, slope: -.19, align: "right", color: C.bright, wide: 1.12 });
    const lines = S.log.filter((l) => S.t - l.t < 14).slice(V.narrow ? -2 : -4); lines.forEach((l, i) => text("> " + l.text, 1277, 186 + i * 21, 13, { slope: -.196, color: "#f0a020", wide: .82 }));
  }
  const clock = (s) => [s / 3600 % 24, s / 60 % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
  function sign(S) {
    const words = F.sign(S); if (!words || V.turn) return; const y = F.ground(S) && S.p[1] < 480 ? (V.narrow ? -30 : -52) : 0; /* over the pole of the ground disc */
    place("dash"); fill(rect(839, 745 + y, 269, 53), "rgba(4,16,22,.66)"); line([[839, 744 + y], [1108, 745.5 + y]], C.cyan, 2.6); line([[839, 798 + y], [1108, 798 + y]], C.cyan, 2.6); text(words[0], 973, 768 + y, 12, { align: "center", color: C.cyan, wide: words[0].length > 24 ? .84 : 1 }); text(words[1], 973, 786.5 + y, 12.4, { align: "center", color: C.cyan });
  }
  /* S6: the panel of the jump. */
  function jumpPanel(S) {
    const j = S.jump, sys = F.system(j.to), from = S.system === j.to && j.phase === "exit"; place("middle"); if (from) return;
    const l = F.lightYears(S.system, j.to).toFixed(2);
    text("NEAR SIDE OF THE REEDS", 786, 262, 9.4, { color: C.white, wide: .92 }); line([[785, 267], [1119, 267]], "#e08818", 1.6); text(sys.name, 786, 283, 9.4, { color: C.bright }); text(l + "LY", 1119, 283, 9.4, { align: "right", color: C.bright }); line([[785, 290], [1119, 290]], "#e08818", 1.6);
    text(sys.people === "0" ? "NOBODY THERE" : "PEOPLE " + sys.people, 786, 307, 9.4, { color: "#e01018" }); text("CALL IT OFF", 1119, 307, 9.4, { align: "right", color: "#e01018" }); text("SKIN " + Math.round(S.skin) + "%", 786, 326, 9.4, { color: "#b06810" });
    if (j.phase === "align" || j.phase === "charge") { const e = j.phase === "charge" ? clamp(j.t / F.TIME.charge, 0, 1) : 0, n = Math.round(44 * e); for (let i = 0; i < 44; i++) if (Math.abs(i - 21.5) < n / 2) fill(rect(862 + i * 4.05, 369, 2.6, 25), "#c84c00"); for (const x of [857, 1043]) line([[x, 367], [x, 396]], "#c04010", 1.6); text(j.phase === "align" ? "TURNING" : "CHARGING", 950, 387, 11, { align: "center", color: C.bright }); }
    else if (j.phase === "count") { const s = (F.TIME.count - j.t).toFixed(3).padStart(7, "0"); for (const [d, a] of [[0, 1], [1.6, .35], [-1.6, .35]]) { pen.globalAlpha = a; text(s, 966 + d, 391, 14, { align: "center", figs: true, color: "#f01020", wide: 1.35 }); } pen.globalAlpha = 1; }
  }
  function starMark(S) {
    const to = F.starWay(S, S.course), q = A.see(camera(S), camera(S).o.map((v, i) => v + to[i] * 1e5)); if (q[2] < 0) return; const c = camera(S), [x, y] = A.flat(c, q), k = V.narrow ? .8 * scale : scale, keep = P; P = (a, b) => [x + a * k, y + b * k];
    line(oval(0, 0, 46, 46, 0, 0, TAU * .75, 50), C.gold, 2.6); line([[0, 46], [0, 56]], C.gold, 2.4); line([[34, -1], [118, -1]], "#a05808", 1.4); const sys = F.system(S.course); text(sys.name, 34, -9, 11.6, { color: C.bright }); text(F.lightYears(S.system, S.course).toFixed(2) + "ly", 53, 20, 11, { figs: true, color: C.bright, wide: .92 }); text(sys.sun + " sun", 53, 42, 11, { figs: true, color: C.bright, wide: .92 }); P = keep;
  }
  function targetMark(S) {
    const c = S.contacts.find((q) => q.id === S.target), p = F.place(S, S.target), cam = camera(S), q = A.see(cam, p); if (q[2] < 20) return; const [x, y] = A.flat(cam, q); if (!V.narrow && y > V.h - 345 * V.u) return; /* behind the dashboard */
    const r = S.berth || c.kind !== "station" ? 22 : 620 * cam.f / q[2]; place("middle"); const k = scale, keep = P; P = (a, b) => [x + a * k, y + b * k];
    const s = r / k + 14, d = S.mode === "hover" ? 1 : clamp(s, 20, 400); if (S.mode !== "hover" && !V.narrow) { text(F.span(F.distance(S)), d, 0, 12, { figs: true, color: C.lock }); text(S.berth && c.id === F.home(S).id ? `BERTH ${S.berth.n}` : c.name, d, 19, 11.5, { color: C.lock }); }
    if (c.kind !== "station" || S.berth) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line([[a * 16, b * 9], [a * 16, b * 16], [a * 9, b * 16]], C.lock, 2); P = keep;
  }
  /* Height, over a ground: S4 of the frames, at the right of the window. */
  function height(S) {
    place("middle"); const x = 1204, top = 408, foot = 658, alt = S.mode === "hover" || S.mode === "down" ? Math.max(0, F.over(S)[1]) : S.p[1], y = foot - (foot - top) * clamp(Math.log10(1 + alt) / 3.4, 0, 1);
    line([[x, top], [x, foot]], C.gold, 2.4); for (const [m, name] of [[1000, "1km"], [100, "100m"], [10, "10m"]]) { const q = foot - (foot - top) * Math.log10(1 + m) / 3.4; line([[x, q], [x + 13, q]], C.text, 1.8); text(name, x - 8, q + 4, 8, { align: "right", figs: true }); }
    text("GROUND", x - 8, foot + 4, 8.4, { align: "right" }); line([[x - 4, y], [x + 22, y]], C.bright, 3); text(alt < 1000 ? Math.round(alt) + "m" : F.span(alt), x + 27, y + 4.5, 10, { figs: true, color: C.bright }); const q = S.p; [(q[0] / 1000).toFixed(3) + " E", (q[2] / 1000).toFixed(3) + " N", "0.24g"].forEach((s, i) => text(s, x + 74, 686 + i * 16, 9.4, { align: "right", figs: true, color: "#c86820" }));
  }
  function brake(S) { place("top"); const slope = -.14, x = V.narrow ? 1420 : 1500, y = V.narrow ? 330 : 200; for (const i of [0, 1, 2]) line([[x + 40 - i * 22, y - 40 + i * 3], [x - 10 - i * 22, y - 4 + i * 6], [x + 40 - i * 22, y + 24 + i * 3]], `rgba(96,190,248,${.75 - i * .2})`, 9); text("THE BRAKE IS ON", x, y + 5, 19, { align: "center", slope, color: "#d0f0ff" }); }

  /* ---------- the window ---------- */
  const focal = () => V.narrow ? V.h * .75 : FOCAL * V.u;
  let cam = null, camFor = null;
  function camera(S) {
    if (camFor === S.t + V.turn + V.w && cam) return cam; camFor = S.t + V.turn + V.w;
    const m = F.axes(S.yaw, S.pitch, S.roll), t = V.turn * .87, c = Math.cos(t), s = Math.sin(t), q = m[0].map((v, i) => v * c - m[2][i] * s), f = m[0].map((v, i) => v * s + m[2][i] * c);
    return cam = { o: [S.p[0], S.p[1] + 7, S.p[2]], m: [q, m[1], f], f: focal(), c: [V.w / 2, V.narrow ? V.h * .4 : (V.h - 1080 * V.u) / 2 + 540 * V.u] };
  }
  const SUNS = { yellow: ["#fff4c8", "#ffb84c", [1, .96, .86]], orange: ["#ffe0a8", "#ff8c30", [1, .9, .78]], blue: ["#e8f4ff", "#6ca8ff", [.84, .93, 1]], red: ["#ffc8a0", "#f04820", [1, .78, .68]], white: ["#ffffff", "#c8d8ff", [.96, .98, 1]] };
  const sunOf = (S) => { const v = S.system === "saltern" ? [.5, .3, .8] : S.system === "threepines" ? [-.62, .5, -.6] : [.4, .22, .9], l = Math.hypot(...v); return v.map((q) => q / l); };
  function makeStars() { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = []; for (let i = 0; i < 1500; i++) { const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z), band = i > 900; const y = band ? z * .18 + .1 * Math.sin(a * 2) : z; out.push([q * Math.cos(a), y, q * Math.sin(a), .8 + r() ** 4 * 2.2, ["#ffffff", "#c8d8ff", "#ffe8c8", "#ffd0b0"][Math.floor(r() * 4)], .4 + r() * .6 * (band ? .55 : 1)]); } return out; }
  function heavens(S, stretch) {
    const c = camera(S), g = sky, near = S.system === "saltern";
    g.fillStyle = "#000"; g.fillRect(0, 0, V.w, V.h);
    if (S.jump && S.jump.phase === "dark") return;
    stars ||= makeStars();
    for (const s of stars) { const z = s[0] * c.m[2][0] + s[1] * c.m[2][1] + s[2] * c.m[2][2]; if (z < .15) continue; const x = c.c[0] + c.f * (s[0] * c.m[0][0] + s[1] * c.m[0][1] + s[2] * c.m[0][2]) / z, y = c.c[1] - c.f * (s[0] * c.m[1][0] + s[1] * c.m[1][1] + s[2] * c.m[1][2]) / z; if (x < 0 || y < 0 || x > V.w || y > V.h) continue; g.globalAlpha = s[5]; g.fillStyle = s[4]; if (stretch > .02) { const dx = (x - c.c[0]) * stretch, dy = (y - c.c[1]) * stretch; g.strokeStyle = s[4]; g.lineWidth = s[3] * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); } else g.fillRect(x, y, s[3] * V.u * 1.2 + .4, s[3] * V.u * 1.2 + .4); } g.globalAlpha = 1;
    const sun = sunOf(S), z = A.see({ ...c, o: [0, 0, 0] }, sun); if (z[2] > .05) { const [x, y] = A.flat(c, z), exit = S.jump && S.jump.phase === "exit" ? Math.max(0, 1 - S.jump.t / F.TIME.exit) : 0, r = V.h * (near ? .035 : .045) * (1 + 9 * exit), [core, glow] = SUNS[F.system(S.system).sun]; disk(g, x, y, r, core, glow); }
  }
  function disk(g, x, y, r, core, glow) { const q = g.createRadialGradient(x, y, 0, x, y, r * 5); q.addColorStop(0, core); q.addColorStop(.17, core); q.addColorStop(.21, glow); q.addColorStop(.3, glow + "60"); q.addColorStop(.6, glow + "18"); q.addColorStop(1, glow + "00"); g.fillStyle = q; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); }

  /* The ground of Cinder: a ray for each cell of a small picture, on a world of 70 km. */
  let soil = null, paper = null;
  function makeSoil() {
    const n = 256, a = new Float32Array(n * n), hash = (x, y, s) => { const v = Math.sin((x * 127.1 + y * 311.7 + s * 74.7)) * 43758.5453; return v - Math.floor(v); };
    for (const [cells, much] of [[4, .32], [8, .26], [16, .18], [32, .12], [64, .08], [128, .06]]) {
      const knot = new Float32Array(cells * cells); for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) knot[j * cells + i] = hash(i, j, cells);
      const pace = Array.from({ length: n }, (_, x) => { const u = x / n * cells, i = Math.floor(u), f = u - i; return [i, (i + 1) % cells, f * f * (3 - 2 * f)]; });
      for (let y = 0; y < n; y++) { const [j, j2, t] = pace[y], top = j * cells, low = j2 * cells; for (let x = 0; x < n; x++) { const [i, i2, s] = pace[x]; a[y * n + x] += much * ((knot[top + i] * (1 - s) + knot[top + i2] * s) * (1 - t) + (knot[low + i] * (1 - s) + knot[low + i2] * s) * t); } }
    }
    for (let k = 0; k < 34; k++) { const cx = hash(k, 1, 9) * n, cy = hash(k, 2, 9) * n, r = 3 + hash(k, 3, 9) ** 3 * 22; for (let y = -Math.ceil(r * 1.3); y <= r * 1.3; y++) for (let x = -Math.ceil(r * 1.3); x <= r * 1.3; x++) { const d = Math.hypot(x, y) / r; if (d > 1.3) continue; const q = ((Math.round(cy + y) + n) % n) * n + (Math.round(cx + x) + n) % n; a[q] += d < .92 ? -.16 * (1 - d * .5) + (x - y) / r * .07 : .1 * (1.3 - d) / .38; } }
    return a;
  }
  function land(S) {
    soil ||= makeSoil(); const c = camera(S), w = Math.min(480, Math.ceil(V.w / 3)), h = Math.ceil(w * V.h / V.w); paper ||= document.createElement("canvas"); if (paper.width !== w || paper.height !== h) { paper.width = w; paper.height = h; ground = null; }
    const g = paper.getContext("2d"); ground ||= g.createImageData(w, h); const d = ground.data, alt = Math.max(2, c.o[1]), k0 = V.w / w, cell = k0 / c.f, [R, U, L] = c.m;
    const tex = (x, z, size) => { const u = x / size * 256, v = z / size * 256, i = Math.floor(u), j = Math.floor(v), f = u - i, q = v - j, at2 = (a, b) => soil[((b & 255) << 8) + (a & 255)]; return (at2(i, j) * (1 - f) + at2(i + 1, j) * f) * (1 - q) + (at2(i, j + 1) * (1 - f) + at2(i + 1, j + 1) * f) * q; };
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
      const a = (x + .5) * k0 - c.c[0], b = c.c[1] - (y + .5) * k0, vx = R[0] * a + U[0] * b + L[0] * c.f, vy = R[1] * a + U[1] * b + L[1] * c.f, vz = R[2] * a + U[2] * b + L[2] * c.f, l = Math.sqrt(vx * vx + vy * vy + vz * vz), dy = vy / l, q = (1 - dy * dy) / 70000, over = (-dy - Math.sqrt(2 * alt * q)) / cell + .5; /* cells under the horizon */
      if (over <= 0) { d[p + 3] = 0; continue; }
      const t = (-dy - Math.sqrt(Math.max(0, dy * dy - 2 * alt * q))) / q, gx = c.o[0] + vx / l * t, gz = c.o[2] + vz / l * t, far = Math.min(1, t / 26000), fine = Math.max(0, 1 - t / 900), mid2 = Math.max(0, 1 - t / 9000), s = .42 + .75 * (tex(gx, gz, 9000) - .5) + (tex(gx + 311, gz, 1300) - .5) * .7 * mid2 + (tex(gx, gz + 77, 160) - .5) * .9 * fine, m = Math.max(0, s) * (1 - .45 * far);
      d[p] = 214 * m + 16 * far; d[p + 1] = 158 * m + 13 * far; d[p + 2] = 98 * m + 12 * far; d[p + 3] = Math.min(255, over * 255);
    }
    g.putImageData(ground, 0, 0); sky.imageSmoothingEnabled = true; sky.drawImage(paper, 0, 0, V.w, V.h);
  }
  function bodies(S) {
    const list = [], c = camera(S);
    for (const q of S.contacts) { const at2 = q.at(S.t); if (q.kind === "station") list.push({ parts: PORT, at: at2, spin: S.t * .03 }); else if (q.kind === "field") list.push({ parts: HOLO.field[0], at: at2 }); else { const n = q.at(S.t + .5); if (Math.hypot(at2[0] - c.o[0], at2[1] - c.o[1], at2[2] - c.o[2]) < 9000) list.push({ parts: HOLO[q.kind][0], at: at2, yaw: Math.atan2(n[0] - at2[0], n[2] - at2[2]) }); } }
    A.lit(sky, c, list, sunOf(S), SUNS[F.system(S.system).sun][2]);
    for (const q of S.contacts) if (q.kind === "ship") A.spark(sky, c, q.at(S.t), 5, "#ffb070"); else if (q.kind === "buoy") { const p = q.at(S.t); A.spark(sky, c, [p[0], p[1] + 10, p[2]], V.calm || S.t % 2 < 1 ? 8 : 4, "#ffd880"); }
  }
  /* S6: the stars run away from the middle; blue, then a burst, then the dark. */
  function tunnel(S) {
    const j = S.jump, c = camera(S), g = sky, [x, y] = c.c, far = Math.hypot(V.w, V.h) * .6; let blue = 0, fast = 0;
    if (j.phase === "count") { blue = clamp((j.t - .6) / 2.2, 0, 1); fast = clamp((j.t - 1) / 4, 0, 1); } else if (j.phase === "dark") { blue = .28; fast = .5; } else return;
    const q = g.createRadialGradient(x, y, 0, x, y, far); q.addColorStop(0, `rgba(4,10,24,${.9 * blue})`); q.addColorStop(.14, `rgba(14,34,74,${.8 * blue})`); q.addColorStop(.5, `rgba(14,40,104,${.75 * blue})`); q.addColorStop(1, `rgba(4,14,52,${.8 * blue})`); g.fillStyle = q; g.fillRect(0, 0, V.w, V.h);
    if (V.calm) return;
    const burst = j.phase === "count" ? clamp((j.t - (F.TIME.count - F.TIME.burst - .5)) / .9, 0, 1) : 0; g.lineCap = "round";
    for (let i = 0; i < 260; i++) { const a = i * 2.39996, s = (i * .6180339) % 1, t = ((s + S.t * (.25 + 1.1 * fast) * (.6 + s * .7)) % 1) ** 2.2, r = far * (.05 + t), long = far * (.02 + .16 * fast + .16 * burst) * (.2 + t); g.globalAlpha = fast * (.12 + .5 * burst + .25 * s) * Math.min(1, t * 6 + .25); g.strokeStyle = ["#cfe4ff", "#7fb0ff", "#e8f4ff", "#a8c4f0"][i % 4]; g.lineWidth = (.8 + 5 * t + 4 * burst * s) * (V.w / 1400); g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + long), y + Math.sin(a) * (r + long)); g.stroke(); }
    if (burst > 0) for (let i = 0; i < 420; i++) { const a = i * 2.39996 + .3, s = (i * .7548777) % 1, r = far * (.085 + .3 * s ** 1.4), long = far * (.02 + .06 * ((i * .569) % 1)); g.globalAlpha = burst * (.28 + .5 * (1 - s)); g.strokeStyle = i % 3 ? "#c4dcec" : "#f4fbff"; g.lineWidth = (2 + 5 * ((i * .33) % 1)) * V.w / 1920; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + long), y + Math.sin(a) * (r + long)); g.stroke(); }
    g.globalAlpha = 1; g.lineCap = "butt"; if (burst > 0) { const m = g.createRadialGradient(x, y, far * .05, x, y, far * .55); m.addColorStop(0, `rgba(200,225,240,0)`); m.addColorStop(.14, `rgba(150,190,220,${.4 * burst})`); m.addColorStop(1, `rgba(120,160,220,0)`); g.fillStyle = m; g.fillRect(0, 0, V.w, V.h); }
  }

  /* The cockpit itself: two struts, a sill and the dark top of the dashboard. Own shapes. */
  function struts(S) {
    const g = sky, u = V.narrow ? null : V.u, x0 = (V.w - 1920 * V.u) / 2, X = (x) => V.narrow ? x / 1920 * V.w : x0 + (x - V.turn * 1700) * u, Y = (y) => V.narrow ? y / 1080 * V.h : y < 400 ? y * u : V.h - (1080 - y) * u;
    const shape = (pts, color) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fillStyle = color; g.fill(); }, wash = (x1, y1, x2, y2, ...stops) => { const q = g.createLinearGradient(X(x1), Y(y1), X(x2), Y(y2)); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q; };
    const day = S.system === "saltern" ? .5 : .62, tone = (r, gr, b, k) => `rgb(${Math.round(r * k * day)},${Math.round(gr * k * day)},${Math.round(b * k * day)})`;
    for (const s of [1, -1]) {
      const m = (pts) => pts.map(([x, y]) => [s > 0 ? x : 1920 - x, y]), k = s > 0 ? 1 : .42;
      shape(m([[-420, -60], [150, -60], [752, 738], [706, 748], [612, 700], [70, 96], [-420, 60]]), wash(s > 0 ? 60 : 1860, 0, s > 0 ? 740 : 1180, 740, tone(96, 92, 90, k), tone(74, 70, 70, k), tone(24, 23, 24, k)));
      shape(m([[80, -60], [150, -60], [752, 738], [735, 742]]), tone(190, 184, 178, k)); shape(m([[-20, -60], [16, -60], [690, 728], [676, 722]]), tone(30, 28, 28, k));
      for (const [x, y] of [[250, 170], [420, 392]]) { shape(m([[x, y], [x + 46, y + 62], [x + 22, y + 72], [x - 26, y + 14]]), tone(20, 19, 20, k)); shape(m([[x + 8, y + 20], [x + 26, y + 44], [x + 18, y + 48], [x, y + 24]]), "#d89018"); }
    }
    if (V.narrow) return;
    /* the dashboard, turning with the head; at the side there is a low console */
    const t = Math.abs(V.turn), keep = pen; pen = g;
    if (t > .5) { place("middle"); const keepP = P, x1 = V.turn < 0 ? 0 : 1920, d = V.turn < 0 ? 1 : -1; P = (x, y) => [x0 + (x1 + d * x) * u, V.h - (1080 - y) * u]; g.globalAlpha = Math.min(1, (t - .5) * 3); const q = g.createLinearGradient(0, V.h - 420 * u, 0, V.h); q.addColorStop(0, "#1c1110"); q.addColorStop(1, "#0a0505"); fill([[-300, 1300], [-300, 1040], [420, 985], [760, 930], [1010, 800], [1500, 700], [2400, 610], [2400, 1300]], q); line([[-300, 1040], [420, 985], [760, 930], [1010, 800], [1500, 700], [2400, 610]], "#3a2622", 5); line([[-300, 1052], [420, 998], [768, 942], [1018, 812], [1506, 712], [2400, 622]], "#6c1c08", 1.6); g.globalAlpha = 1; P = keepP; pen = keep; return; }
    place("dash");
    fill([[-900, 1500], [-900, 960], [0, 846], [520, 772], [735, 742], [1180, 742], [1400, 772], [1920, 846], [2800, 960], [2800, 1500]], "#0a0605"); line([[-900, 960], [0, 846], [520, 772], [735, 742], [1180, 742], [1400, 772], [1920, 846], [2800, 960]], "#2c2726", 7); line([[-900, 966], [0, 852], [520, 778], [735, 747], [1180, 747], [1400, 778], [1920, 852], [2800, 966]], "#120d0c", 6);
    if (t < .5) {
      for (const [cx, w] of [[566, 1], [1347, -1]]) { const q = g.createRadialGradient(...at(cx, 985), 0, ...at(cx, 985), 210 * scale); q.addColorStop(0, "#4a1206"); q.addColorStop(.55, "#260905"); q.addColorStop(1, "#0a060500"); fill(oval(cx, 990, 215, 105, .06 * w), q); }
      fill([[620, 1090], [700, 1010], [742, 832], [842, 806], [1080, 806], [1178, 832], [1220, 1010], [1300, 1090]], "#130705"); line([[620, 1090], [700, 1010], [742, 832], [842, 806], [1080, 806], [1178, 832], [1220, 1010], [1300, 1090]], "#3a1408", 2.4); line([[790, 1090], [842, 1040], [1078, 1040], [1130, 1090]], "#7c3008", 2);
      for (const x of [868, 926, 990, 1048]) { fill(oval(x, 1056 + Math.abs(x - 958) * -.05, 12, 6), "#2a1c14"); fill(oval(x - 2, 1054 + Math.abs(x - 958) * -.05, 6, 2.6), "#b08a60"); }
    }
    pen = keep;
  }

  /* ---------- all of it ---------- */
  function draw(S, ui = {}) {
    const k = V.k, jumping = S.mode === "jump", j = S.jump, starry = Boolean(S.course && !F.wantsBerth(S)); S.sun = sunOf(S);
    for (const g of [sky, pen]) g.setTransform(k, 0, 0, k, 0, 0); pen.clearRect(0, 0, V.w, V.h); pen.lineJoin = "round";
    heavens(S, jumping && j.phase === "count" && !V.calm ? clamp((j.t - .4) / 6, 0, .6) : 0);
    if (!(jumping && j.phase === "dark")) { if (F.ground(S)) land(S); bodies(S); }
    if (jumping) tunnel(S); struts(S);
    if (Math.abs(V.turn) < .02) { if (starry && (!jumping || j.phase !== "exit")) starMark(S); if (!jumping && S.mode !== "down" && S.mode !== "rise") targetMark(S); if (F.ground(S) && !jumping && !V.narrow) height(S); if (jumping) jumpPanel(S); if (jumping && j.phase === "exit") brake(S); if (!V.narrow || !jumping) bands(S); }
    const bare = V.narrow && jumping; /* on a narrow page the panel of the jump needs their place */
    if (!bare) target(S, starry); place("dash");
    const low = F.ground(S) && S.p[1] < 480 && !jumping;
    if (!V.narrow || !V.turn) {
      if (S.mode === "down" && S.unload === null && ui.menu) { /* the menu of the berth stands here */ if (!V.narrow) compass(S, starry); }
      else { if (S.mode === "hover" && !F.ground(S)) berth(S); else { ruler(S); if (low) groundDisc(S); else scanner(S); gauges(S); } if (V.narrow) { const keep = P, s = scale; P = (x, y) => keep(x + 24, y + 6); compass(S, starry); P = keep; scale = s; } else compass(S, starry); }
      sign(S);
    }
    if (!V.narrow) { place("energy"); own(S); energy(S); } if (!bare) { place("status"); status(S); }
    if (V.shine) shine();
  }

  /* The glow round the lines: the holograms once more, small and then large again, added to the window behind. */
  function shine() {
    let from = hud; sky.globalCompositeOperation = "lighter";
    for (const { by, c, g } of glow) { g.clearRect(0, 0, c.width, c.height); g.drawImage(from, 0, 0, c.width, c.height); if (by === 4) { g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(200, 40, 0, .3)"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; } if (by > 2) { sky.globalAlpha = by > 8 ? .42 : by > 4 ? .3 : .2; sky.drawImage(c, 0, 0, V.w, V.h); } from = c; }
    sky.globalAlpha = 1; sky.globalCompositeOperation = "source-over";
  }

  function start(sheet) { world = sheet.world; hud = sheet.hud; sky = world.getContext("2d", { alpha: false }); pen = hud.getContext("2d"); }
  function size(w, h, k) {
    V.w = w; V.h = h; V.k = k; V.narrow = w < 760 || w / h < 1.05; V.u = Math.min(w / 1920, h / 1080); cam = null;
    for (const c of [world, hud]) { c.width = Math.round(w * k); c.height = Math.round(h * k); } for (const { by, c } of glow) { c.width = Math.ceil(w / by); c.height = Math.ceil(h / by); }
  }
  /* From a point of the page to a pixel of the frame, in a block of the dashboard. */
  function back(block, x, y) { place(block); if (!P) return null; const o = P(0, 0); return [(x - o[0]) / scale, (y - o[1]) / scale]; }
  const spot = (block, x, y) => { place(block); return P ? [...P(x, y), scale] : null; };

  window.VIEW = { V, C, CONE, disc, slab, band, start, size, draw, back, spot, camera, clock, icons: ICONS };
})();
