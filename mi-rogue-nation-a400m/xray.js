/* Draws the nets of plane.js as light: thin lines, and a blue that grows where the skin turns away from the eye.
   Nothing hides anything, so there is no depth order. Lines and faces are put together by brightness, one path for each. */
"use strict";
const XRAY = (() => {
  const LEVELS = 8, SHADES = 20, NEAR = .35, TAU = Math.PI * 2;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  /* Between two cameras: the place goes straight, the axes turn together. */
  const quat = (m) => { // rows right, up, away
    const [[a, b, c], [d, e, f], [g, h, i]] = m, t = a + e + i; let q;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [s / 4, (h - f) / s, (c - g) / s, (d - b) / s]; }
    else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [(h - f) / s, s / 4, (b + d) / s, (c + g) / s]; }
    else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(c - g) / s, (b + d) / s, s / 4, (f + h) / s]; }
    else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(d - b) / s, (c + g) / s, (f + h) / s, s / 4]; }
    return q;
  };
  const rows = ([w, x, y, z]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
  const between = (A, B, t) => {
    if (t <= 0) return A; if (t >= 1) return B;
    let p = quat(A.m), q = quat(B.m), d = p.reduce((s, v, i) => s + v * q[i], 0); if (d < 0) { q = q.map((v) => -v); d = -d; }
    const a = Math.acos(Math.min(1, d)), s = Math.sin(a), u = s < 1e-4 ? 1 - t : Math.sin((1 - t) * a) / s, v = s < 1e-4 ? t : Math.sin(t * a) / s, r = p.map((c, i) => c * u + q[i] * v), l = Math.hypot(...r);
    return { at: mix(A.at, B.at, t), m: rows(r.map((c) => c / l)), f: A.f + (B.f - A.f) * t };
  };
  /* Turn a camera round a point of the aircraft: a to the side, b up. */
  const orbit = (C, a, b, c = [0, 0, -4]) => {
    if (!a && !b) return C;
    const turn = (v, k, t) => { const [x, y, z] = v, co = Math.cos(t), si = Math.sin(t), d = (k[0] * x + k[1] * y + k[2] * z) * (1 - co); return [x * co + (k[1] * z - k[2] * y) * si + k[0] * d, y * co + (k[2] * x - k[0] * z) * si + k[1] * d, z * co + (k[0] * y - k[1] * x) * si + k[2] * d]; };
    const both = (v) => turn(turn(v, C.m[1], a), C.m[0], b), p = both(C.at.map((v, i) => v - c[i]));
    return { at: p.map((v, i) => v + c[i]), m: C.m.map(both), f: C.f };
  };

  /* A pen for one camera: ctr is where the axis meets the picture, k the pixels for one unit of the screen. */
  const lens = (cam, ctr, k) => {
    const { at: [ax, ay, az], m: [r, u, w], f } = cam, F = f * k, X = ctr[0] * k, Y = ctr[1] * k;
    const view = (p) => { const x = p[0] - ax, y = p[1] - ay, z = p[2] - az; return [r[0] * x + r[1] * y + r[2] * z, u[0] * x + u[1] * y + u[2] * z, w[0] * x + w[1] * y + w[2] * z]; };
    const flat = (q) => [X + F * q[0] / q[2], Y - F * q[1] / q[2]];
    const point = (p) => { const q = view(p); return q[2] > NEAR ? flat(q) : null; };
    /* A line through points, cut where it passes behind the eye. */
    const trace = (g, list) => {
      let last = null, on = false;
      for (const p of list) {
        const q = view(p);
        if (q[2] > NEAR) {
          if (!on && last) { const t = (NEAR - last[2]) / (q[2] - last[2]), s = flat([last[0] + (q[0] - last[0]) * t, last[1] + (q[1] - last[1]) * t, NEAR]); g.moveTo(...s); on = true; }
          const s = flat(q); if (on) g.lineTo(...s); else { g.moveTo(...s); on = true; }
        } else { if (on) { const t = (NEAR - last[2]) / (q[2] - last[2]); g.lineTo(...flat([last[0] + (q[0] - last[0]) * t, last[1] + (q[1] - last[1]) * t, NEAR])); } on = false; }
        last = q;
      }
    };
    return { view, flat, point, trace };
  };

  /* All the nets. quick: only some lines, for pictures that move. */
  const nets = (g, L, list, look) => {
    const { line, face, w, gain = 1, back = .3, quick = false, W, H, soft = 2.1, every = 1 } = look;
    const front = Array.from({ length: LEVELS }, () => new Path2D()), rear = Array.from({ length: LEVELS }, () => new Path2D()), fills = Array.from({ length: SHADES * 2 }, () => new Path2D()), used = new Uint8Array(LEVELS * 2 + SHADES * 2);
    for (const n of list) {
      const G = n.g, nu = G.length - 1, nv = G[0].length - 1, step = quick ? n.coarse || 2 : 1, su = (n.su || 1) * step * (n.name === "body" ? every : 1), sv = (n.sv || 1) * step * (n.name === "body" ? every : 1);
      const V = G.map((row) => row.map(L.view)), P = V.map((row) => row.map((q) => q[2] > NEAR ? L.flat(q) : null));
      for (let i = 0; i <= nu - (quick ? 0 : 1); i += quick ? step : 1) for (let j = 0; j <= nv - (quick ? 0 : 1); j += quick ? step : 1) {
        const a = P[i][j]; if (!a) continue;
        if (quick) { // no faces, one brightness
          const b = P[Math.min(nu, i + step)][j], c = P[i][Math.min(nv, j + step)]; if (b) { front[4].moveTo(a[0], a[1]); front[4].lineTo(b[0], b[1]); } if (c) { front[4].moveTo(a[0], a[1]); front[4].lineTo(c[0], c[1]); } used[4] = 1; continue;
        }
        const b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1]; if (!b || !c || !d) continue;
        if ((a[0] < 0 && b[0] < 0 && c[0] < 0 && d[0] < 0) || (a[0] > W && b[0] > W && c[0] > W && d[0] > W) || (a[1] < 0 && b[1] < 0 && c[1] < 0 && d[1] < 0) || (a[1] > H && b[1] > H && c[1] > H && d[1] > H)) continue;
        const p = V[i][j], q = V[i + 1][j + 1], r = V[i + 1][j], s = V[i][j + 1];
        const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - r[0], vy = s[1] - r[1], vz = s[2] - r[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const e = Math.hypot(nx, ny, nz) * Math.hypot(p[0], p[1], p[2]) || 1, dot = (nx * p[0] + ny * p[1] + nz * p[2]) / e, edge = (1 - Math.min(1, Math.abs(dot))) ** soft, near = dot > 0 !== !!n.flip;
        if (face) { const lv = Math.min(SHADES - 1, Math.floor(edge * SHADES)); if (lv > 0) { const F = fills[lv + (near ? 0 : SHADES)]; F.moveTo(a[0], a[1]); F.lineTo(b[0], b[1]); F.lineTo(c[0], c[1]); F.lineTo(d[0], d[1]); F.closePath(); used[LEVELS * 2 + lv + (near ? 0 : SHADES)] = 1; } }
        const lv = Math.min(LEVELS - 1, Math.floor((.28 + .72 * edge) * LEVELS)), T = near ? front[lv] : rear[lv]; used[lv + (near ? 0 : LEVELS)] = 1;
        if (j % sv === 0) { T.moveTo(a[0], a[1]); T.lineTo(b[0], b[1]); }
        if (i % su === 0) { T.moveTo(a[0], a[1]); T.lineTo(d[0], d[1]); }
      }
    }
    g.save(); g.globalCompositeOperation = "lighter";
    if (face) for (let i = 0; i < SHADES * 2; i++) if (used[LEVELS * 2 + i]) { g.globalAlpha = Math.min(1, ((i % SHADES + .5) / SHADES) * (i < SHADES ? .8 : .42) * gain); g.fillStyle = face; g.fill(fills[i]); }
    g.strokeStyle = line; g.lineWidth = w; g.lineJoin = "bevel";
    for (let i = 0; i < LEVELS; i++) { const a = (i + 1) / LEVELS * gain; if (used[i]) { g.globalAlpha = Math.min(1, a * (quick ? .8 : .86)); g.stroke(front[i]); } if (used[i + LEVELS]) { g.globalAlpha = Math.min(1, a * back); g.stroke(rear[i]); } }
    g.restore();
  };

  /* Fine horizontal gaps, as in the glow of the frames. */
  const stripes = (() => { const kept = new Map(); return (g, colour, k) => { const s = Math.max(2, Math.round(2 * k)), id = colour + s; if (!kept.has(id)) { const c = document.createElement("canvas"); c.width = 4; c.height = s; const p = c.getContext("2d"); p.fillStyle = colour; p.fillRect(0, 0, 4, s); p.globalCompositeOperation = "destination-out"; p.globalAlpha = .42; p.fillRect(0, s - Math.max(1, s >> 1), 4, Math.max(1, s >> 1)); kept.set(id, c); } return g.createPattern(kept.get(id), "repeat"); }; })();

  /* One pipe: wide and faint first, thin and bright last. part: how much of it is lit. */
  const pipe = (g, L, pts, { colour, core, wide, a = 1, k }) => {
    const P = new Path2D(); L.trace(P, pts); g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
    for (const [w, al] of [[3.6, .1], [2.2, .2], [1.35, .42]]) { g.lineWidth = wide * w * k; g.globalAlpha = al * a; g.strokeStyle = w > 2 ? colour : stripes(g, colour, k); g.stroke(P); }
    g.lineWidth = wide * .62 * k; g.globalAlpha = a; g.strokeStyle = core; g.stroke(P); g.restore();
  };
  const hull = (pts) => {
    const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
    return [...half(s), ...half(s.reverse())];
  };
  const blob = (g, L, corners, { colour, core, a = 1, k }) => {
    const at = corners.map(L.point); if (at.some((p) => !p)) return; const h = hull(at), P = new Path2D(); h.forEach((p, i) => i ? P.lineTo(...p) : P.moveTo(...p)); P.closePath();
    g.save(); g.lineJoin = "round"; g.globalCompositeOperation = "lighter"; for (const [w, al] of [[16, .07], [9, .14], [4, .3]]) { g.lineWidth = w * k; g.globalAlpha = al * a; g.strokeStyle = colour; g.stroke(P); }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = .94 * a; g.fillStyle = colour; g.fill(P); g.fillStyle = stripes(g, core, k); g.fill(P);
    g.save(); g.clip(P); g.globalAlpha = .35 * a; g.strokeStyle = "#fffbe0"; g.lineWidth = .8 * k; g.beginPath(); const [x0, y0] = h[0], n = 9; for (let i = 1; i < n; i++) { const q = h[Math.floor(i / n * h.length)], r = h[(Math.floor(i / n * h.length) + (h.length >> 1)) % h.length]; g.moveTo(...q); g.lineTo(...r); g.moveTo(x0, y0); g.lineTo(...q); } g.stroke(); g.restore(); g.restore();
  };
  return { between, orbit, lens, nets, pipe, blob, hull, stripes, TAU };
})();
