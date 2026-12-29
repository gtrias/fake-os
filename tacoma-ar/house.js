"use strict";
/* PETJADA, the house: four rooms built from plain shapes, in metres. Own rooms. The view through the workshop
   door and the one over the kitchen counter are laid out over two frames (see docs/tacoma-ar.md).
   One vertex = place (3), normal (3), colour (3), material (1). Plan x, y and height h; the picture uses x, h, -y. */
(() => {
  const C = typeof module !== "undefined" ? require("./core.js") : CORE, { hash } = C, TAU = Math.PI * 2;
  const M = { flat: 0, wood: 1, wall: 2, metal: 3, cloth: 4, card: 5, gloss: 6, vent: 7, sky: 8, glow: 9, flour: 10 };
  const col = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  const K = { wall: col("#5a665c"), low: col("#46544c"), beam: col("#a59a80"), dark: col("#30363a"), frame: col("#7d8478"), floor: col("#75583e"), plate: col("#5c5a48"), pale: col("#d8d2c2"), top: col("#a8987a"), steel: col("#8b9296"), black: col("#1c2022"), box: col("#a87a4c"), blue: col("#2f86b0"), red: col("#a83a2c"), green: col("#2f7d62"), leaf: col("#5f9a46"), leaf2: col("#3f7a3a"), clay: col("#b87850"), cream: col("#efe8d6"), amber: col("#e08a3c"), white: col("#f4f2ec"), teal: col("#3a8088") };

  function build() {
    const rooms = {}; let v; const shade = [];
    const room = (name) => { v = rooms[name] = []; };
    const put = (p, n, c, m) => v.push(p[0], p[2], -p[1], n[0], n[2], -n[1], c[0], c[1], c[2], m);
    const normal = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return n.map((q) => q / l); };
    /* a flat piece; to = a point on the side it looks at, so the order of the corners does not matter */
    const face = (pts, c, m, to) => { let n = normal(pts[0], pts[1], pts[2]); if (to) { const p = pts[0]; if (n[0] * (to[0] - p[0]) + n[1] * (to[1] - p[1]) + n[2] * (to[2] - p[2]) < 0) n = n.map((q) => -q); } for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) put(p, n, c, m); };
    const out = (pts, mid, c, m) => { const p = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length, a[2] + q[2] / pts.length], [0, 0, 0]); face(pts, c, m, [p[0] * 2 - mid[0], p[1] * 2 - mid[1], p[2] * 2 - mid[2]]); };
    /* an outline [[u, w] ...] pushed along an axis from a to b */
    const prism = (axis, pts, a, b, c, m = 0, caps = 3) => {
      const at = (u, w, q) => axis === "h" ? [u, w, q] : axis === "x" ? [q, u, w] : [u, q, w], mid = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]), centre = at(...mid, (a + b) / 2);
      if (caps & 1) out(pts.map((p) => at(...p, a)), centre, c, m); if (caps & 2) out(pts.map((p) => at(...p, b)), centre, c, m);
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; out([at(...p, a), at(...q, a), at(...q, b), at(...p, b)], centre, c, m); });
    };
    const cut = (x0, x1, y0, y1, k) => [[x0 + k, y0], [x1 - k, y0], [x1, y0 + k], [x1, y1 - k], [x1 - k, y1], [x0 + k, y1], [x0, y1 - k], [x0, y0 + k]];
    /* a box; k = cut corners of its plan */
    const box = (x0, x1, y0, y1, h0, h1, c, m = 0, k = 0) => { prism("h", k ? cut(x0, x1, y0, y1, k) : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], h0, h1, c, m); if (h0 < .4) shade.push([x0, x1, y0, y1, Math.min(1, .5 + (h1 - h0) * .5)]); };
    /* a box turned on its own middle */
    const tilt = (x, y, h, w, d, t, a, c, m = 0) => { const s = Math.sin(a), k = Math.cos(a), p = (u, q) => [x + u * k - q * s, y + u * s + q * k]; prism("h", [p(-w / 2, -d / 2), p(w / 2, -d / 2), p(w / 2, d / 2), p(-w / 2, d / 2)], h, h + t, c, m); if (h < .2) shade.push([x - w / 2, x + w / 2, y - d / 2, y + d / 2, .8]); };
    /* turned on a wheel: profile [[radius, height] ...] around an axis through (x, y, h) */
    const lathe = (x, y, h, profile, c, m = 0, seg = 18, axis = "h", smooth = true) => {
      const at = (r, z, a) => axis === "h" ? [x + Math.cos(a) * r, y + Math.sin(a) * r, h + z] : axis === "y" ? [x + Math.cos(a) * r, y + z, h + Math.sin(a) * r] : [x + z, y + Math.cos(a) * r, h + Math.sin(a) * r];
      for (let j = 0; j < profile.length - 1; j++) {
        const [r0, z0] = profile[j], [r1, z1] = profile[j + 1], l = Math.hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l, o0 = at(0, 0, 0), nn = (a) => { const q = at(nr, nz, a); return [q[0] - o0[0], q[1] - o0[1], q[2] - o0[2]]; };
        for (let i = 0; i < seg; i++) { const a = i / seg * TAU, b = (i + 1) / seg * TAU, na = nn(smooth ? a : (a + b) / 2), nb = nn(smooth ? b : (a + b) / 2), p = at(r0, z0, a), q = at(r0, z0, b), s = at(r1, z1, b), t = at(r1, z1, a); for (const [pt, n] of [[p, na], [q, nb], [s, nb], [p, na], [s, nb], [t, na]]) put(pt, n, c, m); }
      }
    };
    const rod = (a, b, r, c, m = 3, seg = 7) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), n = d.map((q) => q / l), u = Math.abs(n[2]) < .9 ? [n[1], -n[0], 0] : [1, 0, 0], ul = Math.hypot(...u), U = u.map((q) => q / ul), W = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], p = (o, t) => o.map((q, i) => q + (U[i] * Math.cos(t) + W[i] * Math.sin(t)) * r), nn = (t) => U.map((q, i) => q * Math.cos(t) + W[i] * Math.sin(t)); for (let i = 0; i < seg; i++) { const s = i / seg * TAU, t = (i + 1) / seg * TAU; for (const [pt, no] of [[p(a, s), nn(s)], [p(a, t), nn(t)], [p(b, t), nn(t)], [p(a, s), nn(s)], [p(b, t), nn(t)], [p(b, s), nn(s)]]) put(pt, no, c, m); } };

    /* a wall that looks into the room, with openings [from, to, low, high]; dir = where it looks */
    const wall = (axis, at, from, to, high, dir, holes = [], low = K.low, up = K.wall) => {
      const xs = [...new Set([from, to, ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b), hs = [...new Set([0, 1.02, 2.3, high, ...holes.flatMap((h) => [h[2], h[3]])])].filter((h) => h <= high).sort((a, b) => a - b), p = (u, h) => axis === "x" ? [u, at, h] : [at, u, h], to3 = (u, h) => axis === "x" ? [u, at + dir, h] : [at + dir, u, h];
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < hs.length - 1; j++) { const u = (xs[i] + xs[i + 1]) / 2, h = (hs[j] + hs[j + 1]) / 2; if (holes.some((o) => u > o[0] && u < o[1] && h > o[2] && h < o[3])) continue; face([p(xs[i], hs[j]), p(xs[i + 1], hs[j]), p(xs[i + 1], hs[j + 1]), p(xs[i], hs[j + 1])], h < 1.02 ? low : h < 2.3 ? up : K.dark, M.wall, to3(u, h)); }
      const clear = (a, b, h) => { const o = []; let x = a; for (const g of holes.filter((g) => g[2] < h && g[3] > h).sort((m, n) => m[0] - n[0])) { if (g[0] - .18 > x) o.push([x, g[0] - .18]); x = Math.max(x, g[1] + .18); } if (x < b) o.push([x, b]); return o; };
      const bar = (h0, h1, t, c, m) => { for (const [a, b] of clear(from, to, (h0 + h1) / 2)) axis === "x" ? prism("x", [[at, h0], [at + dir * t, h0 + .03], [at + dir * t, h1 - .03], [at, h1]], a, b, c, m) : prism("y", [[at, h0], [at + dir * t, h0 + .03], [at + dir * t, h1 - .03], [at, h1]], a, b, c, m); };
      bar(0, .16, .05, K.dark, M.metal); bar(.96, 1.08, .05, K.frame, 0); bar(2.24, 2.5, .13, K.beam, 0); bar(2.62, 2.7, .06, K.frame, 0);
      return bar;
    };
    /* the thick frame of a door, both sides, corners cut at the top */
    const gate = (axis, c, half, high, a, b, tint = K.frame) => {
      const k = .28, inner = [[c - half, 0], [c - half, high - k], [c - half + k, high], [c + half - k, high], [c + half, high - k], [c + half, 0]], w = .24, outer = [[c - half - w, 0], [c - half - w, high - k + .1], [c - half + k - .1, high + w], [c + half - k + .1, high + w], [c + half + w, high - k + .1], [c + half + w, 0]], at = (p, q) => axis === "x" ? [p[0], q, p[1]] : [q, p[0], p[1]], mid = at([c, high / 2], (a + b) / 2);
      for (let i = 0; i < 5; i++) {
        for (const [q, s] of [[a, -1], [b, 1]]) { const far = at([c, 1], q + s); face([at(inner[i], q), at(inner[i + 1], q), at(outer[i + 1], q), at(outer[i], q)], tint, 0, far); const lip = (p, o) => [p[0] + (o[0] - p[0]) * .3, p[1] + (o[1] - p[1]) * .3], qq = q + s * .05; face([at(lip(inner[i], outer[i]), qq), at(lip(inner[i + 1], outer[i + 1]), qq), at(lip(outer[i + 1], inner[i + 1]), qq), at(lip(outer[i], inner[i]), qq)], K.beam, 0, far); }
        face([at(inner[i], a), at(inner[i + 1], a), at(inner[i + 1], b), at(inner[i], b)], K.dark, M.metal, mid);
        out([at(outer[i], a - .06), at(outer[i + 1], a - .06), at(outer[i + 1], b + .06), at(outer[i], b + .06)], mid, tint, 0);
      }
      for (const s of [-1, 1]) face([at([c + s * half, high - k], a), at([c + s * half, high], a), at([c + s * (half - k), high], a)], tint, 0, at([c, 1], a - 1)), face([at([c + s * half, high - k], b), at([c + s * half, high], b), at([c + s * (half - k), high], b)], tint, 0, at([c, 1], b + 1));
    };
    const floor = (x0, x1, y0, y1, c = K.floor, m = M.wood) => face([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], c, m, [x0, y0, 1]);
    const ceiling = (x0, x1, y0, y1, h, c = K.dark) => face([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], c, M.wall, [x0, y0, 0]);
    const strip = (x0, x1, y0, y1, h0, h1, c, k = 1) => prism("h", [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], h0, h1, c.map((q) => q * k), M.glow);
    const WARM = [1, .95, .84], CYAN = [.42, 1, .95];
    const pendant = (x, y, h, top, r = .2) => { rod([x, y, h + .1], [x, y, top], .012, K.black); lathe(x, y, h, [[r, 0], [r * .96, .03], [r * .5, .1], [.03, .13]], K.black, M.metal); lathe(x, y, h + .012, [[r * .93, 0], [.001, -.012]], WARM.map((q) => q * 1.4), M.glow); };
    const carton = (x, y, h, w, d, t, a, c = K.box) => { tilt(x, y, h, w, d, t, a, c, M.card); tilt(x, y, h + t, .05, d, .002, a, c.map((q) => q * 1.6)); };
    const pot = (x, y, h, r, c = K.clay) => { lathe(x, y, h, [[.001, 0], [r * .7, 0], [r, r * 1.5], [r * 1.08, r * 1.5], [r * 1.08, r * 1.75], [r * .9, r * 1.75], [r * .85, r * 1.5], [.001, r * 1.5]], c, 0, 12); };
    /* leaves: thin points that lean out */
    const plant = (x, y, h, n, l, spread, seed = 1, w = .022) => { for (let i = 0; i < n; i++) { const a = hash(seed + i) * TAU, r = spread * (.3 + hash(seed + i * 3.1)), k = l * (.6 + .5 * hash(seed + i * 1.7)), dx = Math.cos(a), dy = Math.sin(a), c = (i % 2 ? K.leaf : K.leaf2).map((q) => q * (.7 + .6 * hash(i + seed * 7))); const b0 = [x - dy * w + dx * r * .15, y + dx * w + dy * r * .15, h], b1 = [x + dy * w + dx * r * .15, y - dx * w + dy * r * .15, h], t = [x + dx * r, y + dy * r, h + k]; const n1 = [dx * .4, dy * .4, .8]; for (const p of [b0, b1, t]) put(p, n1, c, 0); } };
    const bowl = (x, y, h, r, c) => { lathe(x, y, h, [[r * .4, 0], [r * .62, r * .1], [r * .82, r * .28], [r * .94, r * .5], [r, r * .74]], c, M.gloss, 36); lathe(x, y, h, [[r, r * .74], [r * .96, r * .74], [r * .9, r * .5], [r * .77, r * .3], [r * .5, r * .13], [.001, r * .09]], c.map((q) => q * .55 + .02), M.gloss, 36); };
    const bottle = (x, y, h, r, t, c) => lathe(x, y, h, [[.001, 0], [r, 0], [r, t * .6], [r * .85, t * .68], [r * .3, t * .78], [r * .3, t * .96], [r * .4, t], [.001, t]], c, M.gloss, 12);
    const stool = (x, y) => { lathe(x, y, .46, [[.001, .05], [.17, .05], [.18, .03], [.16, 0], [.001, 0]], K.red, M.cloth); rod([x, y, .02], [x, y, .46], .03, K.steel); lathe(x, y, 0, [[.17, 0], [.17, .015], [.03, .04]], K.steel, M.metal); shade.push([x - .17, x + .17, y - .17, y + .17, .7]); };

    /* ============ the hall ============ */
    room("hall"); {
      floor(-3, 3, 0, 6); floor(-3.4, -3, .95, 2.45, K.dark, M.metal); floor(3, 3.4, 2.55, 3.85, K.dark, M.metal); floor(-1, 1, 6, 6.4, K.dark, M.metal); ceiling(-3, 3, 0, 6, 3);
      wall("x", 6, -3, 3, 3, -1, [[-1.2, 1.2, 0, 2.6]]); wall("x", 0, -3, 3, 3, 1); wall("y", -3, 0, 6, 3, 1, [[.75, 2.65, 0, 2.5], [3.2, 5.4, 1.05, 2.1]]); wall("y", 3, 0, 6, 3, -1, [[2.35, 4.05, 0, 2.5]]);
      gate("x", 0, 1, 2.36, 6, 6.4); gate("y", 1.7, .75, 2.25, -3.4, -3); gate("y", 3.2, .65, 2.25, 3, 3.4);
      /* the piece over each frame */
      for (const [a, b, y] of [[-1.24, 1.24, 6]]) face([[a, y, 2.55], [b, y, 2.55], [b, y, 3], [a, y, 3]], K.dark, M.wall, [0, 0, 2.7]);
      /* the window to the kitchen */
      box(-3.42, -2.9, 3.1, 5.5, .99, 1.05, K.top); box(-3.42, -2.95, 3.1, 5.5, 2.1, 2.2, K.frame); box(-3.42, -2.95, 3.1, 3.2, 1.05, 2.1, K.frame); box(-3.42, -2.95, 5.4, 5.5, 1.05, 2.1, K.frame);
      box(-2.95, -2.45, 3.0, 5.6, 0, .44, K.low, 0, .03); box(-2.97, -2.42, 3.0, 5.6, .44, .52, K.clay.map((q) => q * .5), M.cloth);
      /* cyan strips under the ceiling, a white one along the floor */
      strip(-2.2, -2.15, .2, 5.8, 2.93, 2.96, CYAN); strip(2.15, 2.2, .2, 5.8, 2.93, 2.96, CYAN); strip(-2.98, -2.95, 2.7, 5.9, .17, .19, WARM); strip(2.95, 2.98, 4.1, 5.9, .17, .19, WARM);
      for (const x of [-2.6, 2.6]) rod([x, .1, 2.8], [x, 5.9, 2.8], .05, K.steel); rod([1.6, .1, 2.86], [1.6, 5.9, 2.86], .035, K.frame);
      box(2.4, 3, .2, 1.9, 0, 1.15, K.low, 0, .02); box(2.38, 3, .18, 1.92, 1.15, 1.2, K.top); bottle(2.7, .5, 1.2, .05, .26, K.green); pot(2.7, 1.5, 1.2, .1); plant(2.7, 1.5, 1.36, 26, .34, .22, 4);
      for (let i = 0; i < 4; i++) { rod([-2.4 + i * .28, .02, 1.6], [-2.4 + i * .28, .1, 1.57], .012, K.steel); if (i !== 2) prism("y", [[-2.52 + i * .28, .8], [-2.28 + i * .28, .8], [-2.33 + i * .28, 1.55], [-2.47 + i * .28, 1.55]], .06, .14, [K.amber, K.blue, K.red, K.amber][i].map((q) => q * .5), M.cloth); }
      box(-2.6, -1.3, .02, .5, 0, .4, K.box.map((q) => q * .5), M.wood); for (const x of [-2.35, -2.2, -1.75, -1.6]) box(x - .05, x + .05, .1, .42, .4, .52, K.black, M.gloss, .02);
      carton(-2.1, 5.45, 0, .72, .66, .5, .05); carton(-2.12, 5.42, .5, .5, .5, .3, -.12); lathe(-2.1, 5.4, .8, [[.001, 0], [.2, .01], [.29, .06], [.3, .11], [.24, .16], [.1, .19], [.001, .19]], K.pale, M.cloth, 14);
      /* key hooks beside the door of the lamp room */
      box(2.95, 3, 4.35, 4.85, 1.35, 1.62, K.top, M.wood); for (const y of [4.45, 4.6, 4.75]) rod([2.95, y, 1.53], [2.9, y, 1.5], .008, K.steel); rod([2.9, 4.45, 1.5], [2.9, 4.45, 1.38], .012, K.amber);
      for (let i = 0; i < 3; i++) lathe(1.0 - i, 2.2 + i * 1.2, 2.985, [[.14, 0], [.001, -.01]], WARM.map((q) => q * .8), M.glow);
    }
    /* ============ the workshop: laid out over the frame of the four people at a door ============ */
    room("workshop"); {
      const X0 = -4, X1 = 4.6, Y0 = 6.4, Y1 = 11.6, H = 3.4; floor(X0, X1, Y0, Y1, K.plate, M.metal); ceiling(X0, X1, Y0, Y1, H);
      wall("x", Y1, X0, X1, H, -1, [], K.dark, K.low); wall("x", Y0, X0, X1, H, 1, [[-1.2, 1.2, 0, 2.6]]); wall("y", X0, Y0, Y1, H, 1); wall("y", X1, Y0, Y1, H, -1); face([[-1.24, Y0, 2.55], [1.24, Y0, 2.55], [1.24, Y0, H], [-1.24, Y0, H]], K.dark, M.wall, [0, 9, 2.7]);
      /* the round shutter of the old engine */
      const cx = 2.78, cy = Y1 - .02, ch = 1.92; lathe(cx, cy, ch, [[1.42, 0], [1.42, -.16], [1.3, -.22], [1.2, -.2], [1.18, -.1]].map(([r, z]) => [r, z]), K.dark.map((q) => q * 1.6), M.metal, 40, "y"); lathe(cx, cy, ch, [[1.19, -.1], [.34, -.12], [.32, -.2], [.2, -.22], [.001, -.22]], K.steel.map((q) => q * .45), M.metal, 40, "y");
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .12, b = a + .42, p = (r, t) => [cx + Math.cos(t) * r, ch + Math.sin(t) * r]; prism("y", [p(.45, a), p(1.05, a), p(1.09, (a + b) / 2), p(1.05, b), p(.45, b)], cy - .16, cy - .11, K.dark, M.metal, 1); }
      box(cx - .5, cx + .12, cy - .27, cy - .24, ch - .1, ch + .26, K.white); box(cx - .5, cx + .12, cy - .28, cy - .24, ch + .22, ch + .26, K.red); box(cx - .5, cx + .12, cy - .28, cy - .24, ch - .1, ch - .06, K.red);
      /* beams, pipes and trays under the ceiling */
      for (const y of [7.5, 9.0, 10.5]) box(X0, X1, y - .1, y + .1, 3.12, H, K.dark); for (const [y, h, r] of [[11.2, 3.0, .1], [11.35, 2.72, .07], [11.4, 2.5, .05]]) rod([X0, y, h], [1.2, y, h], r, K.steel.map((q) => q * .6)); for (const x of [-2.6, -.2, 2.2]) { rod([x, 7, 2.95], [x, 11.5, 2.95], .045, K.frame); }
      box(1.6, 4.4, 8.2, 8.5, 2.86, 2.9, K.frame, M.vent); for (let i = 0; i < 3; i++) lathe(-1.4 + i * .8, 11.1, 2.44, [[.16, -.3], [.18, 0], [.16, .3]], K.dark, M.metal, 14, "x");
      pendant(.42, 6.95, 2.5, H); pendant(1.17, 7.9, 2.5, H); pendant(-2.2, 9.3, 2.45, H);
      /* the low shelf at the left of the door, the cable, the cloth with the parts of the engine */
      box(-2.5, -1.25, 6.5, 8.1, 0, .1, K.steel.map((q) => q * .6), M.metal); box(-2.5, -1.25, 6.5, 8.1, .62, .68, K.top.map((q) => q * .8), M.wood); for (const [x, y] of [[-2.45, 6.55], [-1.3, 6.55], [-2.45, 8.05], [-1.3, 8.05]]) rod([x, y, 0], [x, y, .62], .03, K.steel); for (let i = 0; i < 5; i++) tilt(-1.75, 7.0 + i * .03, .68 + i * .022, .44, .32, .02, i * .12, K.pale, M.card); carton(-2.1, 7.7, .1, .5, .4, .34, .1); carton(-1.6, 7.0, .1, .42, .5, .4, -.06); bottle(-1.4, 7.8, .68, .06, .2, K.steel);
      { const x = -.84, y = 6.8, h = .23; for (const z of [-.13, .13]) { lathe(x, y + z, h, [[.23, -.012], [.23, .012]], K.steel, M.metal, 28, "y"); lathe(x, y + z, h, [[.23, .012], [.05, .014], [.04, -.02]], K.steel, M.metal, 28, "y"); lathe(x, y + z, h, [[.05, -.014], [.23, -.012]], K.steel, M.metal, 28, "y"); } lathe(x, y, h, [[.16, -.12], [.165, 0], [.16, .12]], K.teal.map((q) => q * .5), M.gloss, 24, "y"); shade.push([x - .2, x + .2, y - .2, y + .2, 1]); }
      { const q = [[-.28, 7.75], [.86, 6.56], [2.75, 9.6], [.05, 11.2]], n = 9; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const at = (a, b) => { a /= n; b /= n; const w = [(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b], x = w.reduce((s, k, m) => s + k * q[m][0], 0), y = w.reduce((s, k, m) => s + k * q[m][1], 0); return [x, y, .008 + .02 * hash(Math.round(x * 31) + Math.round(y * 57))]; }; const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; face([p[0], p[1], p[2]], K.blue, M.cloth, [0, 0, 9]); face([p[0], p[2], p[3]], K.blue, M.cloth, [0, 0, 9]); } }
      const tray = (x, y, a, n) => { tilt(x, y, .03, .62, .34, .05, a, K.steel, M.metal); for (let i = 0; i < n; i++) lathe(x + Math.cos(a) * (i - (n - 1) / 2) * .16, y + Math.sin(a) * (i - (n - 1) / 2) * .16, .08, [[.05, 0], [.05, .05], [.02, .06], [.001, .06]], i % 2 ? K.black : K.cream, M.metal, 12); }; tray(1.05, 8.1, -.5, 3); tray(1.55, 8.75, -.42, 2); for (let i = 0; i < 9; i++) lathe(1.1 + hash(i) * 1.1, 9.1 + hash(i + 5) * .8, .03, [[.03, 0], [.03, .04], [.001, .045]], K.steel, M.metal, 8); lathe(.55, 9.7, .02, [[.14, 0], [.14, .05], [.09, .05], [.09, .01]], K.steel, M.metal, 22); tilt(.3, 8.6, .02, .5, .04, .03, 1.0, K.steel, M.metal); tilt(.45, 10.3, .02, .4, .04, .03, .2, K.amber, M.metal);
      /* the wall with the fuses and the bench of Teo */
      box(X0, -3.2, 6.9, 11.55, 0, .82, K.low, 0, .02); box(X0, -3.15, 6.85, 11.55, .82, .9, K.top, M.wood); box(-3.98, -3.86, 8.7, 10.2, 1.2, 2.1, K.steel.map((q) => q * .5), M.metal, .01); for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { if (r === 0 && i === 3) continue; lathe(-3.86, 8.88 + i * .19, 1.42 + r * .4, [[.045, 0], [.045, .07], [.02, .09], [.001, .09]], i % 3 ? K.cream : K.amber, M.gloss, 10, "x"); }
      for (let i = 0; i < 6; i++) rod([-3.94, 7.1 + i * .22, 1.9], [-3.94, 7.1 + i * .22, 1.5 - hash(i) * .15], .018, i % 2 ? K.steel : K.red); box(-3.7, -3.4, 9.9, 10.3, .9, 1.1, K.red, M.metal, .03); lathe(-3.6, 9.2, .9, [[.09, 0], [.09, .02], [.02, .03], [.02, .32]], K.black, M.metal); carton(-3.6, 11.0, .9, .4, .5, .3, .1); bottle(-3.5, 8.1, .9, .05, .2, K.green); lathe(-3.55, 7.5, .9, [[.12, 0], [.12, .1], [.07, .1], [.07, .02]], K.steel, M.metal, 24);
      /* the radio */
      box(3.65, X1, 7.4, 9.8, 0, .74, K.low, 0, .02); box(3.6, X1, 7.35, 9.85, .74, .8, K.top, M.wood); box(4.05, 4.5, 8.0, 9.2, .8, 1.36, K.black, M.metal, .02); for (let i = 0; i < 3; i++) lathe(4.05, 8.25 + i * .32, 1.0, [[.07, 0], [.07, -.03], [.05, -.04], [.001, -.04]].map(([r, z]) => [r, z]), K.steel, M.metal, 14, "x"); strip(4.03, 4.05, 8.15, 9.05, 1.17, 1.28, [1, .62, .25], .9); rod([3.75, 8.75, .8], [3.75, 8.75, 1.08], .012, K.steel); lathe(3.75, 8.75, 1.08, [[.001, .1], [.035, .08], [.04, .02], [.02, 0]], K.black, M.metal, 10); box(3.7, 4.0, 7.6, 7.95, .8, .82, K.pale, M.card);
      stool(3.2, 9.3); carton(3.6, 11.0, 0, .9, .8, .62, .06); carton(4.1, 10.9, .62, .6, .6, .42, -.12, K.green.map((q) => q * .8)); carton(3.3, 11.1, .62, .5, .5, .36, .2); box(1.35, 4.55, 6.42, 6.85, 0, .05, K.steel, M.metal); for (const h of [.7, 1.4, 2.0]) box(1.35, 4.55, 6.42, 6.85, h, h + .04, K.steel.map((q) => q * .6), M.metal); for (const x of [1.38, 2.95, 4.52]) rod([x, 6.6, 0], [x, 6.6, 2.1], .025, K.steel); for (let i = 0; i < 9; i++) { const x = 1.6 + (i % 5) * .62, h = [.05, .74, 1.44][i % 3]; carton(x, 6.63, h, .42, .34, .24 + hash(i) * .25, (hash(i * 3) - .5) * .2, i % 4 === 1 ? K.steel : K.box); }
      strip(X0 + .02, X0 + .05, 6.6, 6.85, .17, .19, WARM);
    }
    /* ============ the kitchen: laid out over the frame with a counter, a figure behind it and one near ============ */
    room("kitchen"); {
      const X0 = -11, X1 = -3.4, Y0 = 0, Y1 = 6.6, H = 2.9; floor(X0, X1, Y0, Y1); ceiling(X0, X1, Y0, Y1, H, K.low);
      wall("y", X0, Y0, Y1, H, 1); wall("y", X1, Y0, Y1, H, -1, [[.75, 2.65, 0, 2.5], [3.2, 5.4, 1.05, 2.1]]); wall("x", Y0, X0, X1, H, 1); wall("x", Y1, X0, X1, H, -1);
      /* the raised ring of the ceiling, with a warm light */
      for (const [x0, x1, y0, y1] of [[-10.2, -4.4, .6, 1.0], [-10.2, -4.4, 5.0, 5.4], [-10.2, -9.8, 1.0, 5.0], [-4.8, -4.4, 1.0, 5.0]]) { box(x0, x1, y0, y1, 2.55, 2.75, K.beam); box(x0 - .12, x1 + .12, y0 - .12, y1 + .12, 2.75, H, K.clay.map((q) => q * .6)); } for (let i = 0; i < 18; i++) lathe(-9.79, 1.15 + i * .22, 2.65, [[.04, 0], [.04, .02], [.001, .03]], K.dark, M.metal, 8, "x");
      strip(-9.4, -5.2, 1.5, 1.7, 2.86, 2.88, [1, .55, .36]);
      /* the counter in the middle */
      prism("h", [[-8.0, 2.2], [-5.9, 2.2], [-5.9, 3.15], [-8.0, 3.15]], 0, .84, K.low, 0); shade.push([-8.2, -5.7, 2.05, 3.3, 1]); prism("h", cut(-8.2, -5.7, 2.05, 3.3, .1), .84, .92, K.top.map((q) => q * .62), M.flour); strip(-8.02, -8.0, 2.2, 3.15, .05, .08, WARM);
      bowl(-6.3, 2.22, .92, .2, K.red); bowl(-6.75, 2.3, .92, .17, K.green); bottle(-7.0, 3.12, .92, .075, .27, K.green); tilt(-7.35, 2.45, .92, .16, .08, .05, .4, K.black); tilt(-7.35, 2.45, .97, .1, .06, .006, .4, K.leaf); lathe(-7.15, 2.72, .92, [[.09, 0], [.05, .05], [.075, .1], [.03, .14], [.05, .17], [.001, .19]], K.white, M.cloth, 7);
      /* the long counter at the back, with things on it */
      box(X0, -10.1, .05, 6.55, 0, .86, K.low, 0); prism("y", [[-10.12, 0], [-10.02, .2], [-10.0, .86], [-10.12, .86]], .05, 6.55, K.beam.map((q) => q * .7)); box(X0, -9.95, 0, 6.6, .86, .94, K.top, M.gloss, .04); strip(-10.04, -10.01, .1, 6.5, .1, .13, WARM);
      box(-10.98, -10.9, .5, 1.9, 1.2, 1.95, K.black, M.vent, .02); box(-10.99, -10.88, .4, 2.0, 1.95, 2.02, K.frame); box(-10.99, -10.88, .4, 2.0, 1.13, 1.2, K.frame); rod([-10.85, 2.25, .94], [-10.85, 2.25, 2.55], .05, K.steel); rod([-10.7, 2.35, .94], [-10.7, 2.35, 2.55], .05, K.steel);
      lathe(-10.5, 1.55, .94, [[.09, 0], [.1, .03], [.07, .08], [.075, .2], [.1, .22], [.09, .3], [.03, .34], [.001, .34]], K.amber, M.gloss, 14); lathe(-10.45, 1.15, .94, [[.12, 0], [.12, .09], [.1, .1], [.001, .1]], K.blue, M.metal, 18); bowl(-10.4, 3.3, .94, .17, K.green); tilt(-10.45, 2.6, .94, .4, .3, .02, .3, K.pale, M.card);
      for (let r = 0; r < 3; r++) { const h = 1.02 + r * .42; prism("x", [[3.65, h], [5.1, h + .06], [5.1, h + .3], [3.65, h + .24]], -10.96, -10.62, K.pale); for (let i = 0; i < 9; i++) plant(-10.76, 3.78 + i * .15, h + .24 + i * .006, 12, .16, .12, r * 31 + i * 7, .012); }
      /* the round shelves on a pole */
      { const x = -8.4, y = 3.85; rod([x, y, 0], [x, y, 2.5], .035, K.steel); for (const h of [1.28, 1.92]) lathe(x, y, h, [[.001, 0], [.42, 0], [.44, .02], [.42, .045], [.001, .045]], K.dark.map((q) => q * 1.6), M.metal, 26); carton(x - .05, y - .05, 1.965, .42, .34, .4, .15); bowl(x + .2, y + .25, 1.965, .13, K.red); pot(x + .2, y + .1, 1.325, .08); lathe(x + .2, y + .1, 1.45, [[.05, 0], [.06, .1], [.045, .22], [.001, .26]], K.leaf2, M.cloth, 9); pot(x - .15, y - .2, 1.325, .08); plant(x - .15, y - .2, 1.46, 16, .12, .16, 3); shade.push([x - .1, x + .1, y - .1, y + .1, .6]); }
      /* the table where they eat */
      box(-8.45, -7.35, 5.0, 5.9, .7, .75, K.top, M.wood); for (const [x, y] of [[-8.4, 5.05], [-7.4, 5.05], [-8.4, 5.85], [-7.4, 5.85]]) rod([x, y, 0], [x, y, .7], .03, K.steel); shade.push([-8.45, -7.35, 5, 5.9, .7]); for (const [x, y] of [[-8.2, 5.4], [-7.6, 5.4], [-7.95, 5.7]]) { lathe(x, y, .75, [[.001, .004], [.09, .004], [.13, .022], [.125, .016], [.001, 0]], K.white, M.gloss); } bottle(-7.9, 5.25, .75, .04, .28, K.red); lathe(-7.75, 5.6, .75, [[.035, 0], [.04, .1], [.036, .1], [.032, .01]], K.steel, M.gloss, 12); stool(-8.95, 5.5); stool(-6.85, 5.4); pendant(-7.9, 5.45, 1.95, H, .24); pendant(-9.4, 2.4, 2.4, H, .14);
      box(-10.1, -6.2, 6.0, 6.55, 0, .86, K.low); box(-10.1, -6.15, 5.95, 6.6, .86, .93, K.top, M.gloss); for (const h of [1.5, 2.0]) { box(-10, -6.2, 6.3, 6.58, h, h + .04, K.top, M.wood); for (let i = 0; i < 12; i++) bottle(-9.8 + i * .3, 6.44, h + .04, .05 + hash(i) * .03, .16 + hash(i * 2 + h) * .14, [K.red, K.green, K.cream, K.amber, K.steel][Math.floor(hash(i * 7 + h) * 5)]); }
      lathe(-9.2, 6.25, .93, [[.13, 0], [.14, .12], [.13, .13], [.001, .14]], K.steel, M.gloss, 20); carton(-5.6, 6.15, 0, .7, .6, .55, .05); carton(-4.7, 6.2, 0, .8, .6, .7, -.05); carton(-5.4, 6.2, .55, .5, .5, .4, .15); carton(-4.8, 6.2, .7, .55, .5, .42, .1); carton(-5.6, 6.2, .95, .4, .4, .3, -.1, K.pale);
      box(-6.5, -4.1, .02, .55, 0, 2.1, K.low, 0, .02); for (let i = 0; i < 3; i++) box(-6.45 + i * .8, -5.7 + i * .8, .55, .58, .1, 2.0, K.wall); for (let i = 0; i < 3; i++) rod([-5.8 + i * .8, .6, .95], [-5.8 + i * .8, .6, 1.2], .014, K.steel);
    }
    /* ============ the lamp room ============ */
    room("lamp"); {
      const X0 = 3.4, X1 = 10.4, Y0 = -.6, Y1 = 6.4, H = 3.9; floor(X0, X1, Y0, Y1, K.plate, M.metal); ceiling(X0, X1, Y0, Y1, H);
      wall("y", X0, Y0, Y1, H, 1, [[2.35, 4.05, 0, 2.5]]);
      wall("y", X1, Y0, Y1, H, -1, [[-.2, 1.8, .7, 3.1], [2.0, 4.0, .7, 3.1], [4.2, 6.0, .7, 3.1]]); wall("x", Y1, X0, X1, H, -1, [[6.2, 8.0, .7, 3.1], [8.2, 10.0, .7, 3.1]]); wall("x", Y0, X0, X1, H, 1, [[4.2, 6.0, .7, 3.1], [6.2, 8.0, .7, 3.1], [8.2, 10.0, .7, 3.1]]);
      const post = (x, y) => box(x - .1, x + .1, y - .1, y + .1, 0, H, K.frame, 0, .04); for (const y of [-.3, 1.9, 4.1, 6.1]) post(X1 - .05, y); for (const x of [6.1, 8.1, 10.1]) { post(x, Y1 - .05); post(x, Y0 + .05); } post(4.1, Y0 + .05);
      /* the lamp: rings of glass around a bulb, on a turned foot */
      const x = 7, y = 2.9; lathe(x, y, 0, [[.95, 0], [.95, .1], [.72, .16], [.62, .5], [.72, .82], [.85, .88], [.85, .96], [.001, .96]], K.dark.map((q) => q * 1.5), M.metal, 32); shade.push([x - .9, x + .9, y - .9, y + .9, 1]); for (let i = 0; i < 9; i++) { const h = 1.02 + i * .19, r = .78 - Math.abs(i - 4) ** 2 * .014; lathe(x, y, h, [[r - .05, 0], [r + .05, .07], [r - .03, .15]], [.3, .44, .42], M.gloss, 28); } lathe(x, y, 2.75, [[.7, 0], [.72, .08], [.4, .26], [.12, .36], [.1, .8]], K.dark.map((q) => q * 1.5), M.metal, 28); rod([x, y, 3.1], [x, y, H], .1, K.steel); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod([x + Math.cos(a) * .84, y + Math.sin(a) * .84, .96], [x + Math.cos(a) * .72, y + Math.sin(a) * .72, 2.78], .018, K.amber.map((q) => q * .6)); }
      /* the lever */
      box(9.05, 9.65, 4.6, 5.6, 0, .95, K.low, 0, .05); box(9.0, 9.7, 4.55, 5.65, .95, 1.02, K.top, M.wood); box(9.12, 9.5, 4.85, 5.35, 1.02, 1.1, K.black, M.metal, .03); rod([9.3, 5.1, 1.1], [9.0, 5.1, 1.42], .022, K.steel); lathe(8.98, 5.1, 1.42, [[.001, -.05], [.045, -.02], [.045, .03], [.001, .06]], K.red, M.gloss, 12); for (let i = 0; i < 3; i++) lathe(9.35, 4.95 + i * .15, 1.1, [[.04, 0], [.04, .02], [.001, .02]], K.cream, M.gloss, 12);
      box(3.42, 3.8, -.4, 1.6, 0, .9, K.low, 0, .02); box(3.4, 3.85, -.45, 1.65, .9, .96, K.top, M.wood); lathe(3.6, .2, .96, [[.08, 0], [.08, .02], [.05, .03], [.05, .12], [.001, .13]], K.steel, M.metal, 14); carton(3.62, 1.2, .96, .3, .36, .2, .1); for (let i = 0; i < 3; i++) lathe(4.0, 5.7, .02 + i * .1, [[.22, 0], [.26, .05], [.22, .1]], K.amber.map((q) => q * .5), M.cloth, 18); stool(5.0, .3);
      for (const a of [0, 1, 2, 3]) strip(X0 + 1.2 + a * 1.6, X0 + 1.9 + a * 1.6, 1.0, 1.06, 3.82, 3.85, [.8, .9, 1], .7);
      /* outside: a gallery with a rail, and the night */
      box(X0 + .4, X1 + 1.3, Y1 + .12, Y1 + 1.3, -.1, 0, K.dark, M.metal); box(X1 + .12, X1 + 1.3, Y0 - 1.3, Y1 + 1.3, -.1, 0, K.dark, M.metal); box(X0 + .4, X1 + 1.3, Y0 - 1.3, Y0 - .12, -.1, 0, K.dark, M.metal);
      for (const h of [.5, 1.0]) { rod([X1 + 1.2, Y0 - 1.2, h], [X1 + 1.2, Y1 + 1.2, h], .025, K.steel); rod([X0 + .5, Y1 + 1.2, h], [X1 + 1.2, Y1 + 1.2, h], .025, K.steel); rod([X0 + .5, Y0 - 1.2, h], [X1 + 1.2, Y0 - 1.2, h], .025, K.steel); }
      const R = 60; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, p = (t, h) => [7 + Math.cos(t) * R, 3 + Math.sin(t) * R, h]; face([p(a, -30), p(b, -30), p(b, 60), p(a, 60)], [1, 1, 1], M.sky, [7, 3, 0]); }
    }
    /* the door of the lamp room: it slides, so it is on its own */
    room("door"); { box(3.16, 3.24, 2.5, 3.9, 0, 2.3, K.wall, M.wall); for (const x of [3.14, 3.24]) { box(x, x + .02, 2.6, 3.8, .12, 1.0, K.low); box(x, x + .02, 2.6, 3.8, 1.75, 2.1, K.low); } for (const [x, s] of [[3.16, -1], [3.24, 1]]) lathe(x, 3.2, 1.1, [[.3, 0], [.3, .02], [.27, .03], [.001, .03]].map(([r, z]) => [r, z * s]), K.beam, M.metal, 26, "x"); }
    shade.length -= 0; return { rooms: Object.fromEntries(Object.entries(rooms).map(([k, a]) => [k, new Float32Array(a)])), shade };
  }
  /* lamps of each room: x, y, h, reach, red, green, blue */
  const LIGHTS = {
    hall: [[0, 3.4, 2.7, 4.5, .11, .125, .11], [-2.2, 1.7, 1.8, 3, .32, .24, .15], [.2, 6.9, 2.0, 2.6, .3, .29, .25], [2.4, 1.2, 2.1, 2.2, .12, .22, .22], [-2.4, 4.3, 1.8, 2.4, .3, .22, .14], [2.4, 4.6, .4, 1.6, .4, .37, .3]],
    workshop: [[.42, 6.95, 2.42, 4.2, .95, .92, .82], [1.17, 7.9, 2.42, 4.6, 1.1, 1.08, .98], [-2.2, 9.3, 2.38, 3.4, 1.1, .92, .66], [3.7, 8.6, 1.4, 2.2, .7, .4, .18], [2.4, 10.3, 2.6, 3.2, .34, .42, .42], [-1.6, 7.4, 1.6, 2, .22, .26, .26]],
    kitchen: [[-7.0, 2.6, 1.75, 3.0, .72, .5, .32], [-7.9, 5.45, 1.88, 3.0, 1.1, .76, .45], [-9.9, 2.4, 2.3, 2.6, .62, .5, .34], [-7.3, 1.6, 2.7, 4.2, .42, .2, .13], [-9.8, 3.6, .3, 2.4, .6, .56, .46], [-4.6, 3.6, 2.4, 3.4, .34, .25, .17]],
    lamp: [[4.6, 1.0, 3.6, 5, .42, .5, .58], [7.8, 1.0, 3.6, 5, .42, .5, .58], [7, 2.9, 1.9, 7, .1, .14, .15], [9.3, 5.1, 2.2, 2.4, .7, .5, .3], [3.8, 3.2, 1.9, 2.6, .4, .36, .3], [5, 5.4, 1.6, 2.6, .3, .2, .5]],
  };
  const AMBIENT = { hall: [.026, .032, .031], workshop: [.034, .04, .038], kitchen: [.05, .043, .034], lamp: [.03, .04, .055], door: [.03, .036, .034] };
  const HOUSE = { build, LIGHTS, AMBIENT, M };
  if (typeof module !== "undefined") module.exports = HOUSE; else window.HOUSE = HOUSE;
})();
