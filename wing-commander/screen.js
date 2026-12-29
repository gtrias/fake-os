// TERNLINE: the picture. 320 x 200 points in a short list of colours, as in 1990, shown in 4:3.
// Points, lines, filled shapes, letters, and small solid models. No DOM here, so node can draw too.
"use strict";
const SCREEN = (() => {
  const W = 320, H = 200;
  const buf = new Uint32Array(W * H);
  let to = buf, tw = W, th = H, cx0 = 0, cy0 = 0, cx1 = W, cy1 = H;

  /* "#rrggbb" to the byte order of a canvas. Each colour is worked out once. */
  const known = new Map();
  const col = (hex) => {
    let v = known.get(hex);
    if (v === undefined) { const n = parseInt(hex.slice(1), 16); known.set(hex, v = (0xff000000 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0); }
    return v;
  };
  /* Measured on the frames; the sheet says where. */
  const C = Object.fromEntries(Object.entries({
    space: "#00001f", black: "#000000", text: "#80e200", soft: "#63b200", line: "#0e6800", ring: "#0b4b00", mid: "#138100", lit: "#179900",
    red: "#fd0000", dim: "#3f0000", yellow: "#fef600", gold: "#fed600", white: "#ffffff", blue: "#0007dd", sky: "#6cc9fe", water: "#0087dd", rose: "#d4418b",
    g0: "#001e00", g1: "#0f3607", g2: "#1b460e", g3: "#2b541b", g4: "#3f6126", g5: "#516c33", g6: "#637c44", g7: "#778857", g8: "#869967", g9: "#96a977", ga: "#b4ce99", gb: "#cadab9",
    steel: "#b8bad5", lilac: "#8989ae", n1: "#444444", n2: "#656565", n3: "#747474", n4: "#999999", n5: "#c8c8c8",
    m0: "#17123b", m1: "#2e2c54", m2: "#413a61", m3: "#504b74", m4: "#605f89", m5: "#78739a", m6: "#a1a0c3",
  }).map(([k, v]) => [k, col(v)]));

  /* The same grain in the same place, always. */
  const grain = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };

  const clip = (x0 = 0, y0 = 0, x1 = tw, y1 = th) => { cx0 = Math.max(0, x0); cy0 = Math.max(0, y0); cx1 = Math.min(tw, x1); cy1 = Math.min(th, y1); };
  const target = (b = buf, w = W, h = H) => { to = b; tw = w; th = h; clip(); };
  const dot = (x, y, c) => { x |= 0; y |= 0; if (x >= cx0 && x < cx1 && y >= cy0 && y < cy1) to[y * tw + x] = typeof c === "function" ? c(x, y) : c; };
  const box = (x, y, w, h, c) => {
    const f = typeof c === "function";
    for (let j = Math.max(cy0, y); j < Math.min(cy1, y + h); j++) for (let i = Math.max(cx0, x); i < Math.min(cx1, x + w); i++) to[j * tw + i] = f ? c(i, j) : c;
  };
  const frame = (x, y, w, h, c) => { box(x, y, w, 1, c); box(x, y + h - 1, w, 1, c); box(x, y, 1, h, c); box(x + w - 1, y, 1, h, c); };
  const line = (x0, y0, x1, y1, c, skip = 0) => {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    if (Math.max(Math.abs(x0), Math.abs(y0), Math.abs(x1), Math.abs(y1)) > 4000) return;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    for (let e = dx + dy, n = 0; ; n++) {
      if (!skip || n % (skip * 2) < skip) dot(x0, y0, c);
      if (x0 === x1 && y0 === y1) return;
      const t = 2 * e;
      if (t >= dy) { e += dy; x0 += sx; }
      if (t <= dx) { e += dx; y0 += sy; }
    }
  };
  /* A filled shape: [x, y, x, y, …], corners of points. */
  const cuts = [];
  const poly = (p, c) => {
    const f = typeof c === "function", n = p.length;
    let a = Infinity, b = -Infinity;
    for (let i = 1; i < n; i += 2) { if (p[i] < a) a = p[i]; if (p[i] > b) b = p[i]; }
    for (let y = Math.max(cy0, Math.floor(a)), end = Math.min(cy1, Math.ceil(b)); y < end; y++) {
      const m = y + .5; cuts.length = 0;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const y0 = p[j + 1], y1 = p[i + 1]; if (y0 <= m !== y1 <= m) cuts.push(p[j] + (m - y0) / (y1 - y0) * (p[i] - p[j])); }
      cuts.sort((q, r) => q - r);
      for (let k = 0; k + 1 < cuts.length; k += 2) for (let x = Math.max(cx0, Math.ceil(cuts[k] - .5)), last = Math.min(cx1, Math.ceil(cuts[k + 1] - .5)); x < last; x++) to[y * tw + x] = f ? c(x, y) : c;
    }
  };
  const oval = (x, y, rx, ry, c) => {
    const f = typeof c === "function";
    for (let j = Math.max(cy0, Math.floor(y - ry)); j < Math.min(cy1, y + ry + 1); j++) {
      const v = (j + .5 - y) / ry, w = 1 - v * v; if (w <= 0) continue; const s = Math.sqrt(w) * rx;
      for (let i = Math.max(cx0, Math.ceil(x - s - .5)); i < Math.min(cx1, x + s - .5 + 1e-6); i++) to[j * tw + i] = f ? c(i, j) : c;
    }
  };
  const ring = (x, y, rx, ry, c, skip = 0) => { const n = Math.ceil(7 * Math.max(rx, ry)); let was = -1, k = 0; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = Math.round(x + rx * Math.cos(a) - .5), py = Math.round(y + ry * Math.sin(a) - .5); if (px + py * 1e4 !== was) { was = px + py * 1e4; if (!skip || k++ % (skip * 2) < skip) dot(px, py, c); } } };

  /* The letters of the tribute: five rows and one for the tails. */
  const F = {};
  const put = (names, ...rows) => { const g = rows.map((r) => r.split("|")); [...names].forEach((n, i) => { F[n] = g.map((r) => r[i] ?? ""); }); };
  put("ABCDEFGH", ".#.|##.|.##|##.|###|###|.###|#.#", "#.#|#.#|#..|#.#|#..|#..|#...|#.#", "###|##.|#..|#.#|##.|##.|#.##|###", "#.#|#.#|#..|#.#|#..|#..|#..#|#.#", "#.#|##.|.##|##.|###|#..|.###|#.#");
  put("IJKLMNOP", "#|..#|#.#|#..|#...#|#..#|.##.|##.", "#|..#|#.#|#..|##.##|##.#|#..#|#.#", "#|..#|##.|#..|#.#.#|#.##|#..#|##.", "#|#.#|#.#|#..|#...#|#..#|#..#|#..", "#|.#.|#.#|###|#...#|#..#|.##.|#..");
  put("QRSTUVWXYZ", ".##.|##.|.##|###|#.#|#.#|#...#|#.#|#.#|###", "#..#|#.#|#..|.#.|#.#|#.#|#...#|#.#|#.#|..#", "#..#|##.|.#.|.#.|#.#|#.#|#.#.#|.#.|.#.|.#.", "#.##|#.#|..#|.#.|#.#|#.#|#.#.#|#.#|.#.|#..", ".###|#.#|##.|.#.|###|.#.|.#.#.|#.#|.#.|###");
  put("abcdefgh", "...|#..|...|..#|...|.#|...|#..", "##.|##.|.##|.##|.#.|#.|.##|##.", ".##|#.#|#..|#.#|#.#|##|#.#|#.#", "#.#|#.#|#..|#.#|##.|#.|.##|#.#", "###|##.|.##|.##|.##|#.|..#|#.#", "...|...|...|...|...|..|##.|...");
  put("ijklmnop", "#|.#|#..|#.|.....|...|...|...", ".|..|#.#|#.|####.|##.|.#.|##.", "#|.#|##.|#.|#.#.#|#.#|#.#|#.#", "#|.#|##.|#.|#.#.#|#.#|#.#|##.", "#|.#|#.#|.#|#.#.#|#.#|.#.|#..", ".|#.|...|..|.....|...|...|#..");
  put("qrstuvwxyz", "...|...|...|.#.|...|...|.....|...|...|...", ".##|#.#|.##|###|#.#|#.#|#...#|#.#|#.#|###", "#.#|##.|#..|.#.|#.#|#.#|#.#.#|.#.|#.#|..#", ".##|#..|..#|.#.|#.#|#.#|#.#.#|.#.|.##|#..", "..#|#..|##.|.##|.##|.#.|.#.#.|#.#|..#|###", "..#|...|...|...|...|...|.....|...|##.|...");
  put("0123456789", "###|.#.|###|###|#.#|###|###|###|###|###", "#.#|##.|..#|..#|#.#|#..|#..|..#|#.#|#.#", "#.#|.#.|###|.##|###|###|###|..#|###|###", "#.#|.#.|#..|..#|..#|..#|#.#|.#.|#.#|..#", "###|###|###|###|..#|###|###|.#.|###|###");
  put(".,:;?!'-+/()*%>\"", ".|..|.|..|###|#|#|..|...|..#|.#|#.|...|#.#|#..|#.#", ".|..|#|.#|..#|#|#|..|.#.|..#|#.|.#|#.#|..#|.#.", ".|..|.|..|.#.|#|.|##|###|.#.|#.|.#|.#.|.#.|..#", ".|.#|#|.#|...|.|.|..|.#.|#..|#.|.#|#.#|#..|.#.", "#|.#|.|.#|.#.|#|.|..|...|#..|.#|#.|...|#.#|#..", ".|#.|.|#.|...|.|.|..|...|...|..|..|...|...|...");
  F[" "] = [".."];
  const width = (t) => { let n = 0; for (const c of t) n += (F[c] ?? F["?"])[0].length + 1; return n - 1; };
  /* side: 0 from x, .5 around x, 1 up to x. */
  const text = (t, x, y, c, side = 0) => {
    x = Math.round(x - width(t) * side);
    for (const ch of t) { const g = F[ch] ?? F["?"]; for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) if (g[j][i] === "#") dot(x + i, y + j, c); x += g[0].length + 1; }
    return x;
  };
  const wrap = (t, w) => { const out = []; let row = ""; for (const word of t.split(" ")) { const next = row ? row + " " + word : word; if (width(next) <= w || !row) row = next; else { out.push(row); row = word; } } out.push(row); return out; };

  /* ---- solid models: points and flat faces, seen from a place with a heading ---- */
  const FX = 200, FY = 200 / 1.2, SX = 160, SY = 62.5;
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, cy: 1, sy: 0, cp: 1, sp: 0 };
  const look = (p, yaw, pitch) => { eye.x = p[0]; eye.y = p[1]; eye.z = p[2]; eye.cy = Math.cos(yaw); eye.sy = Math.sin(yaw); eye.cp = Math.cos(pitch); eye.sp = Math.sin(pitch); };
  /* A direction or a place, to [right, up, ahead]. */
  const turn = (x, y, z) => { const r = x * eye.cy - z * eye.sy, f = x * eye.sy + z * eye.cy; return [r, y * eye.cp - f * eye.sp, y * eye.sp + f * eye.cp]; };
  const see = (p) => turn(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z);
  const spot = (v) => [SX + v[0] / v[2] * FX, SY - v[1] / v[2] * FY];

  /* {p: [[x, y, z]…], f: [[ramp, i, j, k…]…]}; ramps go from dark to light. */
  const SUN = [-.62, .55, -.56];
  const solid = (mesh, at, yaw, pitch, size, ramps, glow = 0) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), w = [], v = [];
    for (const q of mesh.p) { const y = q[1] * cp + q[2] * sp, z = q[2] * cp - q[1] * sp, a = [(q[0] * c + z * s) * size, y * size, (z * c - q[0] * s) * size]; w.push(a); v.push(see([a[0] + at[0], a[1] + at[1], a[2] + at[2]])); }
    const faces = [];
    for (const f of mesh.f) {
      const [a, b, d] = [w[f[1]], w[f[2]], w[f[3]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], l = Math.hypot(...n) || 1;
      if (n[0] * (a[0] + at[0] - eye.x) + n[1] * (a[1] + at[1] - eye.y) + n[2] * (a[2] + at[2] - eye.z) >= 0) continue;
      const shape = near(f.slice(1).map((i) => v[i])); if (!shape) continue;
      faces.push([Math.max(...f.slice(1).map((i) => v[i][2])), shape, ramps[f[0]], (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / l]);
    }
    faces.sort((a, b) => b[0] - a[0]);
    for (const [, shape, ramp, light] of faces) { const q = ramp.length === 1 ? 0 : Math.max(0, Math.min(ramp.length - 1.01, (light * .55 + .42 + glow) * (ramp.length - 1))); poly(shape, ramp.length === 1 ? ramp[0] : (x, y) => ramp[Math.min(ramp.length - 1, q + grain(x, y) * .9 | 0)]); }
  };
  /* Cuts a face at the glass, so that nothing behind the pilot is drawn. */
  const near = (v) => { const out = []; for (let i = 0, j = v.length - 1; i < v.length; j = i++) { const a = v[j], b = v[i]; if (a[2] < 1 !== b[2] < 1) { const t = (1 - a[2]) / (b[2] - a[2]); out.push(...spot([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1])); } if (b[2] >= 1) out.push(...spot(b)); } return out.length > 4 ? out : null; };

  /* A small picture of its own, zero where one sees through it. */
  const sprite = (w, h, draw) => { const s = { w, h, d: new Uint32Array(w * h) }; target(s.d, w, h); draw(s); target(); return s; };
  const stamp = (s, x, y, w, h) => {
    if (w < 1.5) { dot(x, y, s.d[(s.h >> 1) * s.w + (s.w >> 1)]); return; }
    const x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2), ex = Math.min(cx1, x0 + Math.round(w)), ey = Math.min(cy1, y0 + Math.round(h));
    for (let j = Math.max(cy0, y0); j < ey; j++) { const r = ((j - y0) / h * s.h | 0) * s.w; for (let i = Math.max(cx0, x0); i < ex; i++) { const c = s.d[r + ((i - x0) / w * s.w | 0)]; if (c) to[j * tw + i] = c; } }
  };

  return { W, H, buf, C, col, grain, clip, target, dot, box, frame, line, poly, oval, ring, text, width, wrap, look, see, turn, spot, solid, sprite, stamp, FX, FY, SX, SY };
})();
if (typeof module === "object") module.exports = SCREEN;
