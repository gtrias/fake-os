"use strict";
/* Bodies made of flat faces, and the two ways to draw them: lit, for the window, and as a
   wire hologram with a bright outline, for the dashboard. Every shape is the tribute's own:
   the port Tallow is a wheel of lanterns with a deck of berths in front, the ship Hoopoe
   has the crest of a hoopoe. Metres; x right, y up, z ahead. */
(function () {
  const TAU = Math.PI * 2, add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const cross = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map((q) => q / l); };
  const middle = (list) => list.reduce(add, [0, 0, 0]).map((q) => q / list.length);
  /* A part: points, faces (lists of points) and a colour. Every face is turned so that its
     normal goes away from the middle of the body; heart: the middle of a body with a hole. */
  function part(v, f, color, more = {}) {
    const mid = middle(v), out = f.map((q) => { const w = q.map((i) => v[i]), c = middle(w), h = more.heart ? more.heart(c) : mid, n = cross(w[0], w[1], w[2]); return n[0] * (c[0] - h[0]) + n[1] * (c[1] - h[1]) + n[2] * (c[2] - h[2]) < 0 ? [...q].reverse() : q; });
    return { v, f: out, color, ...more };
  }
  function box(c, s, color, more) {
    const [x, y, z] = s.map((q) => q / 2), v = []; for (const k of [-1, 1]) for (const j of [-1, 1]) for (const i of [-1, 1]) v.push(add(c, [i * x, j * y, k * z]));
    return part(v, [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]], color, more);
  }
  /* Sections joined into a hull: each one a list of [x, y] and a z, all with the same number of points. */
  function loft(sections, color, more) {
    const n = sections[0][0].length, v = sections.flatMap(([pts, z]) => pts.map(([x, y]) => [x, y, z])), f = [];
    for (let s = 0; s < sections.length - 1; s++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([s * n + i, s * n + j, (s + 1) * n + j, (s + 1) * n + i]); }
    f.push(Array.from({ length: n }, (_, i) => n - 1 - i), Array.from({ length: n }, (_, i) => (sections.length - 1) * n + i));
    return part(v, f, color, more);
  }
  const gon = (n, r, turn = 0, sx = 1, sy = 1) => Array.from({ length: n }, (_, i) => [r * sx * Math.cos(turn + i / n * TAU), r * sy * Math.sin(turn + i / n * TAU)]);
  function wheel(R, wide, thick, n, color, more) {
    const v = [], f = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); for (const [r, z] of [[R + thick, -wide], [R + thick, wide], [R - thick, wide], [R - thick, -wide]]) v.push([r * c, r * s, z]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; f.push([i * 4 + k, j * 4 + k, j * 4 + l, i * 4 + l]); } }
    return part(v, f, color, { ...more, heart: (c) => { const l = Math.hypot(c[0], c[1]) || 1; return [c[0] / l * R, c[1] / l * R, 0]; } });
  }
  const lines = (color, wide, ...paths) => ({ color, wide, paths });
  const circle = (cx, y, cz, r, n = 28) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(i / n * TAU), y, cz + r * Math.sin(i / n * TAU)]);
  const FIGURES = { 1: [[-3, 6], [0, 9], [0, -9]], 2: [[-5, 9], [5, 9], [5, 0], [-5, 0], [-5, -9], [5, -9]], 3: [[-5, 9], [5, 9], [5, 0], [-2, 0], [5, 0], [5, -9], [-5, -9]], 4: [[-4, 9], [-4, -1], [5, -1], [5, 9], [5, -9]] };
  function berth(cx, y, cz, n) {
    const up = y + .4, sq = (r) => [[cx - r, up, cz - r + 12], [cx - r + 12, up, cz - r], [cx + r - 12, up, cz - r], [cx + r, up, cz - r + 12], [cx + r, up, cz + r - 12], [cx + r - 12, up, cz + r], [cx - r + 12, up, cz + r], [cx - r, up, cz + r - 12], [cx - r, up, cz - r + 12]];
    return [lines("#c89a30", 1.4, sq(45)), lines("#a8a49a", .8, circle(cx, up, cz, 22), circle(cx, up, cz, 9), [[cx - 34, up, cz], [cx - 14, up, cz]], [[cx + 14, up, cz], [cx + 34, up, cz]], [[cx, up, cz + 14], [cx, up, cz + 40]]), lines("#e8b83a", 1.6, FIGURES[n].map(([x, z]) => [cx + 30 + x, up, cz - 28 + z]))];
  }

  function tallow(deck) {
    const parts = [], grey = [150, 146, 142], dark = [92, 88, 88], warm = [118, 98, 84], v = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z];
    parts.push(wheel(900, 62, 34, 36, grey, { spin: true, windows: 5 }), wheel(760, 12, 8, 36, dark, { spin: true }));
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU, t = 13; /* spokes: long boxes turned to the rim */
      const side = [-Math.sin(a) * t, Math.cos(a) * t, 0], p = [v(a, 150, 0), v(a, 870, 0)], pts = [];
      for (const q of p) for (const [s, z] of [[-1, -t], [1, -t], [1, t], [-1, t]]) pts.push([q[0] + side[0] * s, q[1] + side[1] * s, z]);
      parts.push(part(pts, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], dark, { spin: true }));
      const l = v(a + TAU / 12, 990, 0), s = 46, o = [[0, 0, -s * 1.5], [s, 0, 0], [0, s, 0], [-s, 0, 0], [0, -s, 0], [0, 0, s * 1.5]].map((q) => add(l, q)); /* the lanterns */
      parts.push(part(o, [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]], [255, 196, 96], { spin: true, glow: true }));
    }
    const g = (r, t = 0) => gon(12, r, t);
    parts.push(loft([[g(60), -640], [g(120), -560], [g(120), -300], [g(165), -240], [g(165), 240], [g(110), 330], [g(110), 560], [g(40), 700]], grey, { windows: 3 }));
    parts.push(loft([[g(64), -668], [g(64), -640]], [255, 210, 130], { glow: true }));
    parts.push(box([0, -245, -1010], [34, 34, 940], dark), box([0, -330, -1440], [40, 200, 40], dark), box([0, -270, -560], [40, 60, 40], dark));
    if (deck) for (const [i, x] of deck.xs.entries()) parts.push(box([x, deck.y - 9, deck.z], [150, 18, 170], [104, 106, 112], { on: { 3: berth(x, deck.y, deck.z, i + 1) }, lamps: [[x - 60, deck.y + 2, deck.z - 70], [x + 60, deck.y + 2, deck.z - 70], [x - 60, deck.y + 2, deck.z + 70], [x + 60, deck.y + 2, deck.z + 70]] }));
    if (deck) {
      parts.push(box([0, deck.y - 40, deck.z + 40], [660, 26, 60], dark), box([0, deck.y + 12, deck.z + 122], [46, 40, 30], warm, { windows: 6 }), box([0, deck.y + 36, deck.z + 122], [30, 8, 20], grey, { windows: 5 }));
      for (const x of [-322, -160, 160, 322]) parts.push(box([x, deck.y + 13, deck.z + 90], [2.4, 44, 2.4], dark), box([x, deck.y + 35, deck.z + 86], [13, 3, 9], [255, 236, 200], { glow: true }));
      for (const x of [-250, -70, 110, 262]) parts.push(box([x, deck.y - 4, deck.z + 104], [34, 12, 16], warm), box([x + 26, deck.y - 2, deck.z + 106], [12, 9, 12], grey));
    }
    return parts;
  }
  /* The ship. Seen from behind it is wide and low, with two round engines and a fan of three blades on top. */
  function hoopoe() {
    const red = [150, 90, 70], hull = (w, h, y) => [[w, y], [w * .82, y + h * .55], [w * .34, y + h], [-w * .34, y + h], [-w * .82, y + h * .55], [-w, y], [-w * .7, y - h * .5], [w * .7, y - h * .5]];
    const parts = [loft([[hull(12, 5.4, 0), -15], [hull(13, 6.4, 0), -6], [hull(10, 5.4, .2), 6], [hull(5.6, 3.6, .4), 15], [hull(1.4, 1.2, .5), 23]], red)];
    for (const s of [-1, 1]) {
      const w = [[s * 11, 1.6, -10], [s * 11, 1.6, 5], [s * 22, -1.4, -7], [s * 22, -1.4, -13], [s * 11, -1.2, -10], [s * 11, -1.2, 5], [s * 22, -2.6, -7], [s * 22, -2.6, -13]];
      const f = [[0, 1, 2, 3], [4, 7, 6, 5], [1, 5, 6, 2], [3, 2, 6, 7], [0, 3, 7, 4]]; parts.push(part(w, f, red));
      parts.push(loft([[gon(10, 3.1).map(([x, y]) => [x + s * 6.6, y - .2]), -18.5], [gon(10, 3.5).map(([x, y]) => [x + s * 6.6, y - .2]), -12]], [120, 78, 60]));
      parts.push(box([s * 14.5, -4.4, -4], [1.4, 4.6, 1.8], [90, 80, 78], { legs: true }));
    }
    for (const [a, h] of [[-.5, 8.2], [0, 10], [.5, 8.2]]) { const x = Math.sin(a), y = Math.cos(a), p = (r, z, t) => [x * r + y * t, 4.6 + y * r - x * t, z]; parts.push(part([p(0, -12, .5), p(0, -2, .5), p(h, -13, .4), p(h, -17, .4), p(0, -12, -.5), p(0, -2, -.5), p(h, -13, -.4), p(h, -17, -.4)], [[0, 1, 2, 3], [4, 7, 6, 5], [1, 5, 6, 2], [3, 2, 6, 7], [0, 3, 7, 4]], red)); }
    return parts;
  }
  const skiff = () => [loft([[gon(6, 7, 0, 1.5, .7), -14], [gon(6, 8, 0, 1.5, .7), 0], [gon(6, 3, 0, 1.5, .7), 15]], [140, 140, 146]), box([0, 5, -6], [4, 5, 9], [110, 104, 100])];
  const lamp = () => [box([0, 0, 0], [3, 22, 3], [130, 126, 120]), part([[0, 18, 0], [6, 10, 0], [0, 10, 6], [-6, 10, 0], [0, 10, -6]], [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [1, 2, 3, 4]], [255, 214, 120], { glow: true }), box([0, -12, 0], [10, 4, 10], [100, 96, 96])];
  function dome(c, r, long, color) { const s = [], n = 9, arch = (q) => Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * Math.PI; return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a)]; }); for (const [k, z] of [[.55, -long / 2 - r * .5], [1, -long / 2], [1, 0], [1, long / 2], [.55, long / 2 + r * .5]]) s.push([arch(r * k), c[2] + z]); return loft(s, color, { ribs: true }); }
  function garden() {
    const glass = [96, 150, 120], parts = [dome([-105, 0, 60], 24, 90, glass), dome([-165, 0, 60], 24, 90, glass), dome([110, 0, 90], 30, 70, glass)];
    parts.push(box([0, .2, 0], [104, .8, 104], [96, 88, 82], { on: { 3: berth(0, .8, 0, 1) }, lamps: [[-50, 2, -50], [50, 2, -50], [-50, 2, 50], [50, 2, 50]] }), box([70, 9, 10], [22, 18, 16], [170, 120, 80], { windows: 2 }), box([84, 5, -22], [10, 10, 10], [150, 110, 70]), box([72, 4, -30], [8, 8, 8], [160, 120, 80]), box([-60, 14, 30], [3, 28, 3], [120, 116, 110]));
    return parts;
  }

  /* ---------- seen by a camera ---------- */
  /* cam: o (place), m (right, up, ahead), f (focal length), c (middle, in pixels) */
  const see = (cam, p) => { const x = p[0] - cam.o[0], y = p[1] - cam.o[1], z = p[2] - cam.o[2], m = cam.m; return [x * m[0][0] + y * m[0][1] + z * m[0][2], x * m[1][0] + y * m[1][1] + z * m[1][2], x * m[2][0] + y * m[2][1] + z * m[2][2]]; };
  const flat = (cam, q) => [cam.c[0] + cam.f * q[0] / q[2], cam.c[1] - cam.f * q[1] / q[2]];
  const NEAR = 1.5;
  function clip(pts) { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ina = a[2] > NEAR, inb = b[2] > NEAR; if (ina) out.push(a); if (ina !== inb) out.push(mix(a, b, (NEAR - a[2]) / (b[2] - a[2]))); } return out; }
  const spun = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };

  /* Lit bodies, far ones first. bodies: { parts, at, spin, yaw }; sun: unit vector to the light. */
  function lit(pen, cam, bodies, sun, tint) {
    const faces = [];
    for (const b of bodies) {
      const cy = Math.cos(b.yaw || 0), sy = Math.sin(b.yaw || 0);
      for (const part of b.parts) {
        const put = (p) => { let q = part.spin ? spun(p, b.spin || 0) : p; if (b.yaw) q = [q[0] * cy + q[2] * sy, q[1], q[2] * cy - q[0] * sy]; return add(q, b.at); };
        const world = part.v.map(put), seen = world.map((p) => see(cam, p)); let ahead = false; for (const q of seen) if (q[2] > NEAR) { ahead = true; break; } if (!ahead) continue;
        part.f.forEach((f, k) => {
          const w = f.map((i) => world[i]), n = cross(w[0], w[1], w[2]), to = [cam.o[0] - w[0][0], cam.o[1] - w[0][1], cam.o[2] - w[0][2]]; if (n[0] * to[0] + n[1] * to[1] + n[2] * to[2] <= 0) return;
          const pts = clip(f.map((i) => seen[i])); if (pts.length < 3) return; let z = 0; for (const p of pts) z += Math.hypot(...p); faces.push({ pts, z: z / pts.length, n, part, k, w, put });
        });
      }
    }
    faces.sort((a, b) => b.z - a.z);
    for (const { pts, n, part, k, w, put } of faces) {
      const l = part.glow ? 1.1 : .13 + .95 * Math.max(0, n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]), c = part.color.map((v, i) => Math.min(255, Math.round(v * (part.glow ? l : l * tint[i])))), fill = `rgb(${c})`;
      pen.beginPath(); pts.map((p) => flat(cam, p)).forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y))); pen.closePath(); pen.fillStyle = fill; pen.strokeStyle = fill; pen.lineWidth = .7; pen.fill(); pen.stroke();
      if (part.windows && w.length === 4) lights(pen, cam, w, part.windows, k);
      if (part.ribs && w.length === 4) { pen.strokeStyle = "#cfe6d8"; pen.globalAlpha = .4; pen.stroke(); pen.globalAlpha = 1; }
      for (const l of part.on?.[k] || []) trace(pen, cam, l.paths.map((p) => p.map(put)), l.color, l.wide);
      if (part.on?.[k] && part.lamps) for (const q of part.lamps) spark(pen, cam, put(q), 2.4, "#ffb060");
    }
  }
  function lights(pen, cam, w, n, k) {
    const [a, b, c, d] = w; for (let i = 0; i < n; i++) { if ((k * 7 + i * 5) % 4 === 0) continue; const t = (i + .5) / n, u = .3 + .4 * ((k + i) % 2), p = [0, 1, 2].map((q) => (a[q] + (b[q] - a[q]) * t) * (1 - u) + (d[q] + (c[q] - d[q]) * t) * u), q = see(cam, p); if (q[2] < NEAR) continue; const [x, y] = flat(cam, q), r = Math.max(.6, Math.min(5, cam.f * 3.5 / q[2])); pen.fillStyle = (k + i) % 5 ? "#ffd890" : "#ff8c50"; pen.fillRect(x - r, y - r / 2, r * 2, r); }
  }
  function spark(pen, cam, p, size, color) { const q = see(cam, p); if (q[2] < NEAR) return; const [x, y] = flat(cam, q), r = Math.max(.8, Math.min(14, cam.f * size / q[2])); pen.fillStyle = color; pen.globalAlpha = .25; pen.beginPath(); pen.arc(x, y, r * 2.4, 0, TAU); pen.fill(); pen.globalAlpha = 1; pen.beginPath(); pen.arc(x, y, r * .8, 0, TAU); pen.fill(); }
  function trace(pen, cam, paths, color, wide) {
    pen.strokeStyle = color;
    for (const path of paths) { const q = path.map((p) => see(cam, p)); let near = 1e9; for (const p of q) if (p[2] > NEAR) near = Math.min(near, p[2]); if (near > 1e8) continue; pen.lineWidth = Math.max(.6, Math.min(7, cam.f * wide / Math.max(near, 12))); pen.beginPath(); let on = false; for (let i = 0; i < q.length; i++) { if (q[i][2] <= NEAR) { on = false; continue; } const [x, y] = flat(cam, q[i]); if (on) pen.lineTo(x, y); else pen.moveTo(x, y); on = true; } pen.stroke(); }
  }

  /* A hologram: dark faces, faint edges, and a bright line where the body ends against what is behind it.
     project: point → [x, y, depth]. */
  function wire(pen, parts, project, { edge = "#f87010", inner = "#a82808", fill = "rgba(60,8,2,.72)", wide = 1.4, spin = 0, skip } = {}) {
    const list = parts.filter((p) => !skip || !skip(p)).map((part) => { const pts = part.v.map((p) => project(part.spin ? spun(p, spin) : p)); let z = 0; for (const p of pts) z += p[2]; return { part, pts, z: z / pts.length }; }).sort((a, b) => b.z - a.z);
    for (const { part, pts } of list) {
      const seen = new Map(), front = [];
      for (const f of part.f) { let a = 0; for (let i = 0; i < f.length; i++) { const p = pts[f[i]], q = pts[f[(i + 1) % f.length]]; a += p[0] * q[1] - q[0] * p[1]; } if (a <= 0) continue; front.push(f); for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length], key = p < q ? p * 1000 + q : q * 1000 + p; seen.set(key, (seen.get(key) || 0) + 1); } }
      if (!front.length) continue;
      pen.fillStyle = fill; pen.beginPath(); for (const f of front) { f.forEach((i, k) => (k ? pen.lineTo(pts[i][0], pts[i][1]) : pen.moveTo(pts[i][0], pts[i][1]))); pen.closePath(); } pen.fill();
      for (const [once, color, w] of [[false, inner, wide * .6], [true, edge, wide]]) { pen.strokeStyle = color; pen.lineWidth = w; pen.beginPath(); for (const [key, n] of seen) if ((n === 1) === once) { const p = pts[Math.floor(key / 1000)], q = pts[key % 1000]; pen.moveTo(p[0], p[1]); pen.lineTo(q[0], q[1]); } pen.stroke(); }
    }
  }
  window.SHAPES = { tallow, hoopoe, skiff, lamp, garden, see, flat, lit, wire, trace, spark, NEAR };
})();
