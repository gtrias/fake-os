/* HEARSAY — the camera and the paint. One camera draws every screen: the plan from above, the turned plan, and the grey ones. Plain 2D canvas. */
"use strict";
(function (root) {
  const CITY = root.CITY, { NODES, EDGES, ROADS, BLOCKS, FAR, SHORE, seeded, dist } = CITY;
  const F = 1000, FACE = '"Hearsay Sans", "Quantico", sans-serif';                 // the picture is 1200 x 675; from 1000 high one unit is one pixel
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* cam { x, y: the ground point in the middle, yaw, pitch: 0 is straight down, high: distance }, k: pixels of the page for one of the picture */
  function lens(cam, W, H, k) {
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), f = F * k, cx = W / 2, cy = H / 2, tall = cam.tall ?? 1;
    const L = (x, y, z = 0) => { z *= tall; const X = x - cam.x, Y = y - cam.y, u = X * c - Y * s, v = X * s + Y * c, d = cam.high - v * sp - z * cp; return d < 20 ? null : [cx + f * u / d, cy + f * (v * cp - z * sp) / d, d]; };
    L.scale = f / cam.high; L.foot = [cam.x + Math.sin(cam.yaw) * sp * cam.high, cam.y + Math.cos(cam.yaw) * sp * cam.high]; L.W = W; L.H = H; L.k = k; L.cam = cam; return L;
  }
  /* true when no point of the list is near the window */
  const away = (q, W, H, m = 60) => { let l = 1, r = 1, t = 1, b = 1; for (const p of q) { if (!p) return true; if (p[0] > -m) l = 0; if (p[0] < W + m) r = 0; if (p[1] > -m) t = 0; if (p[1] < H + m) b = 0; } return !!(l || r || t || b); };
  const trace = (g, q, close = true) => { g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); if (close) g.closePath(); };
  const poly = (g, q, fill) => { g.beginPath(); trace(g, q); g.fillStyle = fill; g.fill(); };
  const road = (g, L, line, width, color) => { const q = line.map((p) => L(p[0], p[1])); if (q.some((p) => !p)) return; g.strokeStyle = color; g.lineWidth = Math.max(.5, width * L.scale); g.beginPath(); trace(g, q, false); g.stroke(); };

  /* Colours of the two kinds of screen. Cyan: #437989 roofs, #313b40 streets, measured. Grey: roofs #7a6564 to #4a4c51, ground #363843. */
  const CYAN = { roof: [67, 121, 137], wall: [22, 46, 53], hole: "#0a1417", wire: "rgba(160,212,226,.56)", dot: "rgba(214,242,248,.95)", alpha: .95, street: "rgba(62,73,79,.92)", ghost: "rgba(16,42,50,.5)", floor: "rgba(20,48,56,.28)" };
  const GREY = { roof: [132, 124, 124], wall: [62, 63, 72], hole: "rgba(14,14,18,.8)", wire: "rgba(226,226,218,.2)", dot: "rgba(240,240,232,.4)", alpha: .55, street: "rgba(150,152,148,.36)", ghost: "rgba(22,22,28,.45)", floor: "rgba(120,122,120,.1)" };
  const tone = (c, s, a) => `rgba(${Math.min(255, c[0] * s) | 0},${Math.min(255, c[1] * s) | 0},${Math.min(255, c[2] * s) | 0},${a})`;

  function streets(g, L, C, w = 1) {
    g.lineJoin = "round"; g.lineCap = "butt"; for (const r of ROADS) road(g, L, r, 14 * w * (w < 1 ? .7 : 1), C.street);
    g.lineCap = "square"; for (const [a, b] of EDGES) if (a !== "pier") road(g, L, [NODES[a], NODES[b]], 14 * w, C.street); g.lineCap = "butt";
  }
  function names(g, L, color, skip) {
    const size = 11.2, used = {}; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color;
    for (const [a, b, name] of EDGES) {
      if (a === "pier" || name === "Eel Passage") continue; const p = NODES[a], q = NODES[b], n = used[name] = (used[name] ?? 0) + 1; if (n % 2 === 0 && dist(a, b) < 170) continue;
      const m = L((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), t = Math.atan2(q[1] - p[1], q[0] - p[0]), e = L((p[0] + q[0]) / 2 + Math.cos(t) * 10, (p[1] + q[1]) / 2 + Math.sin(t) * 10); if (!m || !e || away([m], L.W, L.H, 0)) continue;
      let r = Math.atan2(e[1] - m[1], e[0] - m[0]); if (r > Math.PI / 2 - .02) r -= Math.PI; if (r < -Math.PI / 2 - .02) r += Math.PI; const s = Math.max(size * L.scale, 9); g.save(); g.translate(m[0], m[1]); g.rotate(r); g.font = `${s}px ${FACE}`; g.fillText(name, 0, s * .05); g.restore();
    }
    g.textAlign = "left"; g.textBaseline = "alphabetic";
  }
  function blocks(g, L, C, dim, fade) {
    const { W, H } = L, foot = L.foot, sorted = BLOCKS.map((b) => [Math.hypot(b.c[0] - foot[0], b.c[1] - foot[1]), b]).sort((a, b) => b[0] - a[0]), fine = L.scale > .45, dots = Math.max(1, 1.5 * Math.min(1.5, L.scale));
    for (const [, b] of sorted) { const q = b.base.map(([x, y]) => L(x + (x - b.c[0]) * .1, y + (y - b.c[1]) * .07)); if (away(q, W, H, 200)) continue; poly(g, q, C.ghost); }
    for (const [, b] of sorted) {
      const lo = b.base.map((p) => L(p[0], p[1])), hi = b.base.map((p) => L(p[0], p[1], b.h)); if (away([...lo, ...hi], W, H)) continue; const near = fade ? fade(b) : 1, a = C.alpha * near;
      for (let i = 0; i < lo.length; i++) { const j = (i + 1) % lo.length, p = b.base[i], q = b.base[j], nx = q[1] - p[1], ny = p[0] - q[0], out = nx * (p[0] - b.c[0]) + ny * (p[1] - b.c[1]) > 0 ? 1 : -1; if (out * (nx * (foot[0] - p[0]) + ny * (foot[1] - p[1])) <= 0) continue; poly(g, [lo[i], lo[j], hi[j], hi[i]], tone(C.wall, (.5 + .4 * Math.abs(nx) / (Math.abs(nx) + Math.abs(ny))) * dim, a)); if (fine) { g.strokeStyle = C.wire; g.lineWidth = .6; g.stroke(); } }
      for (const f of b.faces) { const q = f.p.map((p) => L(...p)); if (q.includes(null)) continue; let fill = tone(C.roof, f.s * dim, a); if (fine && Math.abs(f.e - f.s) > .03) { const G = g.createLinearGradient(q[0][0], q[0][1], q[2 % q.length][0], q[2 % q.length][1]); G.addColorStop(0, fill); G.addColorStop(1, tone(C.roof, f.e * dim, a)); fill = G; } poly(g, q, fill); }
      for (const h of b.holes) { const q = h.map((p) => L(...p)); if (!q.includes(null)) poly(g, q, C.hole); }
      if (fine) {
        g.strokeStyle = C.wire; g.lineWidth = .8; g.globalAlpha = L.scale > 1.4 ? .72 : 1; g.beginPath(); for (const [p, q] of b.wire) { const s = L(...p), t = L(...q); if (s && t) { g.moveTo(s[0], s[1]); g.lineTo(t[0], t[1]); } } if (hi.length) trace(g, hi); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = "rgba(4,10,12,.85)"; const sq = 3.4 * L.scale; for (const p of b.specks) { const s = L(...p); if (s) g.fillRect(s[0] - sq / 2, s[1] - sq / 2, sq, sq * .8); }
        g.fillStyle = C.dot; for (const p of b.dots) { const s = L(...p); if (s) g.fillRect(s[0] - dots / 2, s[1] - dots / 2, dots, dots); }
      }
    }
  }

  /* Things that lie over a whole picture: dots, dark squares at the edges, grain. Kept until the size changes. */
  let kept = {}; const forget = () => { kept = {}; };
  const once = (key, make) => kept[key] ??= make();
  const grain = () => once("grain", () => { const c = canvas(192, 192), g = c.getContext("2d"), d = g.createImageData(192, 192), R = seeded(5); for (let i = 0; i < d.data.length; i += 4) { const v = R() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } g.putImageData(d, 0, 0); return c; });
  function squares(W, H, k, from, seed, color) { // dark squares, as if the model came in by tiles
    return once(`sq${W},${H},${k},${from},${seed}`, () => { const c = canvas(W, H), g = c.getContext("2d"), s = 37 * k, R = seeded(seed); g.fillStyle = color; for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { const r = Math.hypot((x + s / 2 - W / 2) / (W * .56), (y + s / 2 - H / 2) / (H * .62)), a = clamp((r - from) * 1.5 + (R() - .5) * .42); if (a > .08) { g.globalAlpha = Math.round(a * 5) / 5.6; g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(s), Math.ceil(s)); } else if (R() < .12) { g.globalAlpha = .13; g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(s) * (1 + (R() * 2 | 0)), Math.ceil(s)); } } return c; });
  }
  const over = (g, W, H, k) => { g.globalCompositeOperation = "overlay"; g.fillStyle = g.createPattern(grain(), "repeat"); g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }; // black stays black
  function grid(g, L, color) {
    const line = (p, q) => { const a = L(...p, 60), b = L(...q, 60); if (a && b) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } }, x0 = -800, x1 = 2700, y0 = -1400, y1 = 1300; g.strokeStyle = color; g.lineWidth = .8; g.beginPath();
    for (const x of [-452, -202, 48, 298, 478, 548, 798, 1053, 1303, 1480, 1553, 1803]) line([x - 14, y0], [x + 12, y1]); for (const y of [-814, -562, -480, -312, -60, 20, 188, 278, 541, 792]) line([x0, y + 24], [x1, y - 34]); g.stroke();
    g.beginPath(); for (const [x, y] of [[36, 570], [226, 490], [1056, 60], [1064, 478], [220, 74], [640, 66], [1310, 250], [1500, -40], [900, -200], [700, -420], [430, -360], [1180, -400]]) { const r = 9; line([x - r, y], [x + r, y]); line([x, y - r], [x, y + r]); } g.stroke();
    g.fillStyle = color; for (const [x, y] of [[472, 187], [1066, 178], [798, -60], [1303, 541], [548, -312], [1553, 188]]) { const p = L(x, y, 60); if (p) g.fillRect(p[0] - 3, p[1] - 3, 6, 6); }
  }
  /* The red light over the street that is full. */
  function red(g, L, [a, b], [m0, m1], power, soft) {
    const p = NODES[a], q = NODES[b], t = Math.atan2(q[1] - p[1], q[0] - p[0]), n = [Math.sin(t), -Math.cos(t)], c = [[p, m0], [q, m0], [q, m1], [p, m1]].map(([o, m]) => [o[0] + n[0] * m, o[1] + n[1] * m]).map(([x, y]) => L(x, y)); if (c.includes(null)) return;
    for (const [w, al] of soft) { g.strokeStyle = g.fillStyle = `rgba(170,10,12,${al * power})`; g.lineWidth = w * L.scale; g.lineJoin = "round"; g.beginPath(); trace(g, c); g.fill(); g.stroke(); }
  }

  /* The town of the cyan screens, without anything that moves. */
  function town(g, L, { block, glow, dim = 1, quick }) {
    const { W, H, k } = L; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    streets(g, L, CYAN); if (block) red(g, L, block, glow, dim < .8 ? 1 : .45, [[26, .12], [12, .2], [1, .22]]);
    blocks(g, L, CYAN, dim); if (block) red(g, L, block, glow, dim < .8 ? .8 : .3, [[44, .05], [20, .08]]);
    grid(g, L, "rgba(206,212,212,.55)"); names(g, L, "rgba(205,214,214,.85)");
    g.fillStyle = "rgba(150,190,200,.13)"; const s = 20 * k; if (!quick) for (let y = s / 2; y < H; y += s) for (let x = s / 2; x < W; x += s) g.fillRect(x | 0, y | 0, 1, 1);
    g.drawImage(squares(W, H, k, L.cam.pitch > .1 ? .7 : .84, 9, "#000"), 0, 0); over(g, W, H, k);
  }

  /* ---- lines over the town ---- */
  /* a way through corners as points 5 units apart, with round corners */
  function curve(points, r = 26) {
    const q = [points[0]]; for (let i = 1; i < points.length - 1; i++) { const [a, b, c] = [points[i - 1], points[i], points[i + 1]], u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]); if (u < 1 || v < 1) continue; const m = Math.min(r, u / 2, v / 2), s = [b[0] + (a[0] - b[0]) * m / u, b[1] + (a[1] - b[1]) * m / u], e = [b[0] + (c[0] - b[0]) * m / v, b[1] + (c[1] - b[1]) * m / v]; for (let t = 0; t <= 1; t += .125) q.push([0, 1].map((d) => (1 - t) ** 2 * s[d] + 2 * t * (1 - t) * b[d] + t * t * e[d])); } q.push(points.at(-1));
    const out = [[...q[0], 0]]; let len = 0; for (let i = 1; i < q.length; i++) { const p = q[i - 1], n = q[i], d = Math.hypot(n[0] - p[0], n[1] - p[1]), m = Math.max(1, Math.ceil(d / 8)); for (let j = 1; j <= m; j++) out.push([p[0] + (n[0] - p[0]) * j / m, p[1] + (n[1] - p[1]) * j / m, len + d * j / m]); len += d; } out.length_ = len; return out;
  }
  /* part of a curve on the screen; `side`: pixels to its right */
  function part(L, c, from, to, side = 0) { const q = []; let last = null; for (const p of c) { if (p[2] < from - 8) continue; if (p[2] > to + .01) { if (last && last[2] < to) { const t = (to - last[2]) / (p[2] - last[2]), s = L(last[0] + (p[0] - last[0]) * t, last[1] + (p[1] - last[1]) * t); if (s) q.push(s); } break; } const s = L(p[0], p[1]); if (s) q.push(s); last = p; } if (!side) return q; return q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / d * side, p[1] + (b[0] - a[0]) / d * side]; }); }
  function light(g, q, rgb, w, glow = 1, head = "round") { if (q.length < 2) return; g.lineJoin = "round"; g.lineCap = head; g.globalCompositeOperation = "lighter"; for (const [m, a] of [[7, .035], [4.6, .06], [2.9, .12], [1.8, .22]]) { g.strokeStyle = `rgba(${rgb},${a * glow})`; g.lineWidth = w * m; g.beginPath(); trace(g, q, false); g.stroke(); } g.globalCompositeOperation = "source-over"; g.strokeStyle = `rgb(${rgb})`; g.lineWidth = w; g.beginPath(); trace(g, q, false); g.stroke(); }
  function chevrons(g, L, c, from, to, rgb, wave, gap = 17) {
    g.lineCap = "butt"; g.lineJoin = "miter"; const r = 5.4 * Math.max(.8, L.scale ** .75), n = Math.floor((to - from) / gap); for (let i = 0; i <= n; i++) { const at = to - i * gap, j = c.findIndex((p) => p[2] >= at); if (j < 1) continue; const p = c[j], o = c[j - 1], a = L(p[0], p[1]), b = L(o[0], o[1]); if (!a || !b) continue; const t = Math.atan2(a[1] - b[1], a[0] - b[0]), bright = wave == null ? 1 : .5 + .5 * Math.max(0, Math.cos((n - i) * .7 - wave * 7)); g.save(); g.translate(a[0], a[1]); g.rotate(t); g.strokeStyle = `rgba(${rgb},${bright})`; g.lineWidth = r * .52; g.beginPath(); g.moveTo(-r * .75, -r); g.lineTo(r * .55, 0); g.lineTo(-r * .75, r); g.stroke(); g.restore(); }
  }
  function diamond(g, L, at, r, on) { const p = L(...at); if (!p) return; const d = (q, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); trace(g, [[p[0], p[1] - q], [p[0] + q, p[1]], [p[0], p[1] + q], [p[0] - q, p[1]]]); if (on && q === r) { g.fillStyle = "rgba(216,216,216,.22)"; g.fill(); } g.stroke(); }; g.lineJoin = "miter"; d(r, Math.max(1.6, r * .03), "#e4e4e4"); d(r * 1.52, .8, "rgba(216,216,216,.55)"); }
  function man(g, L, at, heading, beat) { const p = L(...at), e = L(at[0] + Math.cos(heading) * 9, at[1] + Math.sin(heading) * 9); if (!p || !e) return; const t = Math.atan2(e[1] - p[1], e[0] - p[0]), r = 8.5 * Math.max(.9, L.scale ** .6); g.strokeStyle = `rgba(255,255,255,${.75 - beat * .6})`; g.lineWidth = 1.2; g.beginPath(); g.arc(p[0], p[1], r * (1.5 + beat), 0, 7); g.stroke(); g.save(); g.translate(p[0], p[1]); g.rotate(t); g.beginPath(); trace(g, [[r * 1.25, 0], [-r * .8, -r * .85], [-r * .35, 0], [-r * .8, r * .85]]); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = "#04090b"; g.lineWidth = 1.6; g.stroke(); g.restore(); }
  /* what he does at the next corner: a white hook through it */
  function hook(g, L, a, b, c) { const P = NODES[a], Q = NODES[b], R = NODES[c], u = dist(a, b), v = dist(b, c), q = curve([[Q[0] + (P[0] - Q[0]) * 34 / u, Q[1] + (P[1] - Q[1]) * 34 / u], Q, [Q[0] + (R[0] - Q[0]) * 44 / v, Q[1] + (R[1] - Q[1]) * 44 / v]], 14), s = part(L, q, 0, 1e9); if (s.length < 3) return; g.lineCap = "butt"; g.lineJoin = "round"; for (const [w, col] of [[6, "rgba(0,0,0,.7)"], [2.6, "#fff"]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); trace(g, s, false); g.stroke(); } const e = s.at(-1), o = s.at(-3), t = Math.atan2(e[1] - o[1], e[0] - o[0]); g.save(); g.translate(e[0], e[1]); g.rotate(t); g.beginPath(); trace(g, [[10, 0], [-3, -7], [-3, 7]]); g.fillStyle = "#fff"; g.strokeStyle = "rgba(0,0,0,.7)"; g.lineWidth = 2; g.stroke(); g.fill(); g.restore(); }

  /* Short signs on dark bars, two equal rows; the second one is dim. [x, y, w, text, right text], in the picture's own pixels. */
  function signs(g, W, H, k, rows, small) {
    const px = (x) => W / 2 + (x - 600) * k, py = (y) => H / 2 + (y - 337.5) * k, s = Math.max(9.6 * k, 10);
    const bar = (x, y, w, text, right, dim) => { const h = s * 1.02; g.globalAlpha = dim ? .5 : 1; g.fillStyle = dim ? "rgba(8,12,14,.5)" : "rgba(6,9,11,.86)"; g.fillRect(x, y - h, w, h); g.font = `${s}px ${FACE}`; g.fillStyle = "#ccd4d4"; g.fillText(text, x + 5 * Math.max(k, .8), y - s * .15); if (right) { g.textAlign = "right"; g.fillText(right, x + w - 3, y - s * .15); g.textAlign = "left"; } g.globalAlpha = 1; };
    if (small) { const w = (W - 24) / 2; bar(8, 8 + s * 1.1, w, rows[0]); bar(16 + w, 8 + s * 1.1, w, rows[1]); bar(8, 11 + s * 2.3, w, rows[2]); bar(16 + w, 11 + s * 2.3, w, rows[3], rows[4]); return; }
    for (const [y, dim] of [[120.5, false], [551.5, true]]) { bar(px(283), py(y), 152 * k, rows[0], null, dim); bar(px(548), py(y), 160 * k, rows[1], null, dim); bar(px(766), py(y), 152 * k, rows[2], null, dim); bar(px(766), py(y) + s * 1.3, Math.max(152 * k, s * 15.6), rows[3], rows[4], dim); }
  }

  /* ---- the grey screens ---- */
  function haze(g, W, H, k, spots, more) {
    if (!more) { g.fillStyle = "#232532"; g.fillRect(0, 0, W, H); } for (const [x, y, r, c] of spots) { const X = W * x, Y = H * y, G = g.createRadialGradient(X, Y, 0, X, Y, r * H); G.addColorStop(0, `rgba(${c})`); G.addColorStop(1, `rgba(${c.replace(/,[^,]*$/, ",0")})`); g.fillStyle = G; g.fillRect(0, 0, W, H); }
  }
  function greyTown(g, L, { spots, dim = 1, edge = .82, lit = null, mode, quick }) {
    const { W, H, k } = L; haze(g, W, H, k, spots); const pts = [...SHORE.near.map((p) => L(...p)), ...[...SHORE.far].reverse().map((p) => L(...p))].filter(Boolean); if (pts.length > 4) poly(g, pts, mode === "far" ? "rgba(168,172,160,.42)" : "rgba(150,156,140,.24)");
    g.lineJoin = "round"; for (const [q, w, a] of [[SHORE.near, 16, .55], [SHORE.mid, 5, .3], [SHORE.far, 18, .5]]) { const s = q.map((p) => L(...p)).filter(Boolean); if (s.length > 1) { g.strokeStyle = `rgba(206,204,196,${a})`; g.lineWidth = Math.max(1, w * L.scale * .6); g.beginPath(); trace(g, s, false); g.stroke(); } }
    const far = mode === "far" ? 1.25 : 1; for (const [kind, w, a] of [[0, 4, .13], [1, 6, .26], [2, 9, .7]]) { g.strokeStyle = `rgba(214,210,202,${a * far})`; g.lineWidth = Math.max(kind === 2 ? 1.5 : .6, w * L.scale); g.beginPath(); for (const [p, q, t] of FAR.lines) if (t === kind) { const s = L(...p), e = L(...q); if (s && e) { g.moveTo(s[0], s[1]); g.lineTo(e[0], e[1]); } } g.stroke(); }
    g.fillStyle = `rgba(206,206,190,${mode === "far" ? .3 : .12})`; const bins = [[], [], []]; for (let i = 0; i < FAR.specks.length; i += quick ? 3 : 1) { const [x, y, s, a] = FAR.specks[i], p = L(x, y, s); if (!p || p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) continue; const r = Math.max(1, s * F * k / p[2] * (mode === "far" ? .45 : 1)); bins[a * 3 | 0].push([p[0], p[1], r * (1 + a), r * .7]); } bins.forEach((b, i) => { g.globalAlpha = .5 + i * .2; g.beginPath(); for (const q of b) g.rect(...q); g.fill(); }); g.globalAlpha = 1;
    const G = mode === "far" ? { ...GREY, street: "rgba(236,228,222,.95)", alpha: .2 } : mode === "target" ? { ...GREY, street: "rgba(222,216,208,.62)", alpha: .5 } : GREY; streets(g, L, G, mode === "far" ? .5 : mode === "target" ? .5 : 1); blocks(g, L, G, dim, lit); if (mode !== "far") grid(g, L, "rgba(214,214,204,.2)");
    if (mode === "far") { g.save(); g.translate(W * .5, H * .48); g.scale(1, .4); const D = g.createRadialGradient(0, 0, H * .46, 0, 0, H * 1.12); D.addColorStop(0, "rgba(18,18,24,0)"); D.addColorStop(.45, "rgba(18,18,24,.7)"); D.addColorStop(1, "rgba(18,18,24,.95)"); g.fillStyle = D; g.fillRect(-W, -H * 2, W * 2, H * 4); g.restore(); haze(g, W, H, k, spots, true); }
    g.drawImage(squares(W, H, k, edge, 21, "#15161b"), 0, 0); const V = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .86); V.addColorStop(0, "rgba(16,16,20,0)"); V.addColorStop(1, `rgba(9,9,12,${mode === "far" ? .35 : .9})`); g.fillStyle = V; g.fillRect(0, 0, W, H); over(g, W, H, k);
  }
  const corners = (g, q, s, c, w = 1.4) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); q.forEach(([x, y], i) => { const dx = i === 0 || i === 3 ? 1 : -1, dy = i < 2 ? 1 : -1; g.moveTo(x + dx * s, y); g.lineTo(x, y); g.lineTo(x, y + dy * s); }); g.stroke(); };

  root.MAP = { FACE, canvas, clamp, lens, town, greyTown, curve, part, light, chevrons, diamond, man, hook, signs, corners, poly, trace, forget, away };
})(window);
