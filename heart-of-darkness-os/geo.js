"use strict";
/* Solids made of flat faces. The monitor draws them as wires, the room draws them lit.
   A face is { p: [corner ...], n: [normal ...] }, corners anticlockwise seen from outside. */
(function (root) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const flat = (p) => { // Newell: also right for long thin and for bent outlines
    const n = [0, 0, 0];
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    return norm(n);
  };
  const face = (p, n) => { const f = flat(p); return { p, n: n ?? p.map(() => f) }; };

  /* matrices: 16 numbers, column by column */
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  function mul(...ms) {
    return ms.reduce((a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; });
  }
  const move = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const scale = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const turn = (axis, deg) => {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), m = I();
    if (axis === "x") { m[5] = c; m[6] = s; m[9] = -s; m[10] = c; } else if (axis === "y") { m[0] = c; m[2] = -s; m[8] = s; m[10] = c; } else { m[0] = c; m[1] = s; m[4] = -s; m[5] = c; }
    return m;
  };
  const point = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  /* normals go with the inverse transpose, from the cofactors */
  const dir = (m, [x, y, z]) => {
    const [a, b, c, , d, e, f, , g, h, i] = m, k = Math.sign(a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e)) || 1;
    return norm([k * ((e * i - f * h) * x + (c * h - b * i) * y + (b * f - c * e) * z), k * ((f * g - d * i) * x + (a * i - c * g) * y + (c * d - a * f) * z), k * ((d * h - e * g) * x + (b * g - a * h) * y + (a * e - b * d) * z)]);
  };
  const place = (faces, ...ms) => { const m = mul(I(), ...ms); return faces.map((f) => ({ ...f, p: f.p.map((v) => point(m, v)), n: f.n.map((v) => dir(m, v)) })); };

  function box(w, h, d) {
    const x = w / 2, y = h / 2, z = d / 2;
    return [[[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]], [[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]],
      [[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]], [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]]].map((p) => face(p));
  }
  /* A profile [[radius, y] ...] from the bottom to the top, turned around y. soft: bent along the profile too. */
  function lathe(prof, seg = 16, { soft = false, from = 0, to = 360, caps = true } = {}) {
    const out = [], slopes = [], full = to - from === 360;
    for (let i = 0; i < prof.length - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; slopes.push([dy / l, -dr / l]); }
    const at = (i) => { const a = slopes[Math.max(0, i - 1)], b = slopes[Math.min(slopes.length - 1, i)]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    const ring = (k) => { const a = (from + (to - from) * k / seg) * Math.PI / 180; return [Math.sin(a), Math.cos(a)]; };
    for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < seg; k++) {
      const [s0, c0] = ring(k), [s1, c1] = ring(k + 1), [r0, y0] = prof[i], [r1, y1] = prof[i + 1], a = soft ? at(i) : slopes[i], b = soft ? at(i + 1) : slopes[i];
      const v = (s, c, r, y) => [s * r, y, c * r], n = (s, c, q) => norm([s * q[0], q[1], c * q[0]]);
      const p = [v(s0, c0, r0, y0), v(s1, c1, r0, y0), v(s1, c1, r1, y1), v(s0, c0, r1, y1)], q = [n(s0, c0, a), n(s1, c1, a), n(s1, c1, b), n(s0, c0, b)];
      if (r0 < 1e-6) { p.splice(1, 1); q.splice(1, 1); } else if (r1 < 1e-6) { p.splice(3, 1); q.splice(3, 1); }
      if (p.length > 2) out.push({ p, n: q });
    }
    if (caps && full) {
      const [r0, y0] = prof[0], [r1, y1] = prof[prof.length - 1], round = (r, y, up) => { const p = []; for (let k = 0; k < seg; k++) { const [s, c] = ring(k); p.push([s * r, y, c * r]); } return face(up ? p : p.reverse()); };
      if (r0 > 1e-6) out.push(round(r0, y0, false));
      if (r1 > 1e-6) out.push(round(r1, y1, true));
    }
    return out;
  }
  const cyl = (r, h, seg = 16, r2 = r) => lathe([[r, -h / 2], [r2, h / 2]], seg);
  function ball(r, seg = 14, rows = 8) { const prof = []; for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 + Math.PI * i / rows; prof.push([i % rows ? Math.cos(a) * r : 0, Math.sin(a) * r]); } return lathe(prof, seg, { soft: true }); }
  function torus(R, r, seg = 24, sides = 8) {
    const out = [], v = (k, j) => { const a = 2 * Math.PI * k / seg, b = 2 * Math.PI * j / sides, n = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; return [[Math.sin(a) * R + n[0] * r, n[1] * r, Math.cos(a) * R + n[2] * r], n]; };
    for (let k = 0; k < seg; k++) for (let j = 0; j < sides; j++) { const c = [v(k, j), v(k + 1, j), v(k + 1, j + 1), v(k, j + 1)]; out.push({ p: c.map((x) => x[0]), n: c.map((x) => x[1]) }); }
    return out;
  }
  /* A pipe along points; r is a number or a function of 0..1 */
  function tube(path, r, sides = 8) {
    const R = typeof r === "function" ? r : () => r, out = [], rings = [];
    let up = null;
    path.forEach((p, i) => {
      const t = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      if (!up) up = Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
      const s = norm(cross(t, up)); up = norm(cross(s, t));
      const q = R(i / (path.length - 1)), u = up;
      rings.push(Array.from({ length: sides }, (_, j) => { const a = 2 * Math.PI * j / sides, n = [0, 1, 2].map((k) => s[k] * Math.cos(a) + u[k] * Math.sin(a)); return [n.map((v, k) => p[k] + v * q), n]; }));
    });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const c = [rings[i][j], rings[i][(j + 1) % sides], rings[i + 1][(j + 1) % sides], rings[i + 1][j]].reverse(); out.push({ p: c.map((x) => x[0]), n: c.map((x) => x[1]) }); }
    out.push(face(rings[0].map((x) => x[0])), face(rings[rings.length - 1].map((x) => x[0]).reverse()));
    return out;
  }
  /* A flat outline [[x, y] ...], anticlockwise, d thick, its front at z = d / 2 */
  function plate(poly, d = 1) {
    const z = d / 2, area = poly.reduce((s, a, i) => { const b = poly[(i + 1) % poly.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), p = area < 0 ? [...poly].reverse() : poly;
    const out = [face(p.map(([x, y]) => [x, y, z])), face([...p].reverse().map(([x, y]) => [x, y, -z]))];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; out.push(face([[a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]])); });
    return out;
  }
  /* Corners of a face as triangles, by cutting ears, so that bent outlines work too */
  function triangles(f) {
    const p = f.p, n = flat(p), idx = p.map((_, i) => i), out = [];
    if (p.length === 3) return [[0, 1, 2]];
    if (p.length === 4 && cross(sub(p[1], p[0]), sub(p[2], p[1])).reduce((s, v, k) => s + v * n[k], 0) > 0 && cross(sub(p[3], p[2]), sub(p[0], p[3])).reduce((s, v, k) => s + v * n[k], 0) > 0) return [[0, 1, 2], [0, 2, 3]];
    const side = (a, b, c) => cross(sub(b, a), sub(c, a)).reduce((s, v, k) => s + v * n[k], 0);
    let guard = 0;
    while (idx.length > 3 && guard++ < 4000) {
      let cut = -1;
      for (let i = 0; i < idx.length && cut < 0; i++) {
        const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
        if (side(p[a], p[b], p[c]) <= 1e-9) continue;
        if (idx.every((k) => k === a || k === b || k === c || !(side(p[a], p[b], p[k]) >= 0 && side(p[b], p[c], p[k]) >= 0 && side(p[c], p[a], p[k]) >= 0))) cut = i;
      }
      if (cut < 0) cut = 0;
      out.push([idx[(cut + idx.length - 1) % idx.length], idx[cut], idx[(cut + 1) % idx.length]]); idx.splice(cut, 1);
    }
    out.push(idx); return out;
  }
  const api = { flat, I, mul, move, scale, turn, point, dir, place, box, lathe, cyl, ball, torus, tube, plate, triangles, face, norm, cross, sub };
  if (typeof module !== "undefined") module.exports = api; else root.NEST_GEO = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
