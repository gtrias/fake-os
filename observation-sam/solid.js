"use strict";
/* Numbers and shapes: matrices, and a mesh that grows from boxes, lathes, lofts and tubes. No page, no WebGL.
   A vertex is place (3), normal (3), texture (2), colour (3) and kind (4: picture, gloss, metal, glow). */
const Solid = (() => {
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]), mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  };
  V.unit = (a) => V.mul(a, 1 / (V.len(a) || 1));

  /* 4 × 4, column after column, as WebGL reads them */
  const M = {
    one: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul(...all) { return all.reduce((a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }); },
    move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    size: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
    rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    lens(fov, ratio, near, far) { const f = 1 / Math.tan(fov / 2); return [f, 0, 0, 0, 0, f * ratio, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]; }, // fov is the horizontal one
    /* inverse of a turn and a move */
    back(m) { return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, -(m[0] * m[12] + m[1] * m[13] + m[2] * m[14]), -(m[4] * m[12] + m[5] * m[13] + m[6] * m[14]), -(m[8] * m[12] + m[9] * m[13] + m[10] * m[14]), 1]; },
    at: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
    way: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
    /* a camera: yaw to the left, pitch up, roll; it looks along −z */
    eye: (p, yaw, pitch, roll = 0) => M.mul(M.move(...p), M.ry(yaw), M.rx(pitch), M.rz(roll)),
    aim(p, q) { const d = V.unit(V.sub(q, p)); return [Math.atan2(-d[0], -d[2]), Math.asin(d[1])]; },
  };

  const luck = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  class Mesh {
    constructor() { this.v = []; this.c = []; this.i = []; this.m = M.one(); this.stack = []; this.k = { c: [1, 1, 1], pic: 0, gloss: .3, metal: 0, glow: 0, scale: 1 }; }
    use(kind) { this.k = { pic: 0, gloss: .3, metal: 0, glow: 0, scale: 1, ...kind }; return this; }
    at(m, work) { this.stack.push(this.m); this.m = M.mul(this.m, m); work(this); this.m = this.stack.pop(); return this; }
    put(p, n, u, w) {
      const k = this.k, a = M.at(this.m, p), b = V.unit(M.way(this.m, n));
      this.v.push(a[0], a[1], a[2], b[0], b[1], b[2], u, w);
      this.c.push(k.c[0] * 255, k.c[1] * 255, k.c[2] * 255, 255, k.pic, k.gloss * 255, k.metal * 255, k.glow * 25);
      return this.v.length / 8 - 1;
    }
    tri(a, b, c) { this.i.push(a, b, c); }
    /* four corners against the clock, seen from outside; the picture covers it once, or uv = [u0, v0, u1, v1] */
    quad(a, b, c, d, uv) {
      const n = V.unit(V.cross(V.sub(b, a), V.sub(d, a))), s = this.k.scale, w = V.len(V.sub(b, a)) * s, h = V.len(V.sub(d, a)) * s;
      const [u0, v0, u1, v1] = uv ?? [0, 0, w, h], o = uv ? 0 : (a[0] * 1.7 + a[1] * 2.3 + a[2] * 3.1) % 1;
      const q = [this.put(a, n, u0 + o, v1), this.put(b, n, u1 + o, v1), this.put(c, n, u1 + o, v0), this.put(d, n, u0 + o, v0)];
      this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      return this;
    }
    /* a box with its edges cut */
    box(x, y, z, w, h, d, cut = Math.min(w, h, d) * .12) {
      const X = w / 2, Y = h / 2, Z = d / 2, e = cut, P = (sx, sy, sz, k) => [x + sx * (X - (k === 0 ? 0 : e)), y + sy * (Y - (k === 1 ? 0 : e)), z + sz * (Z - (k === 2 ? 0 : e))];
      const f = (k, s) => { // the face across axis k, on side s
        const a = (k + 1) % 3, b = (k + 2) % 3, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const r = [0, 0, 0]; r[k] = s; r[a] = p; r[b] = q; return P(...r, k); });
        s > 0 ? this.quad(...c) : this.quad(c[1], c[0], c[3], c[2]);
      };
      for (let k = 0; k < 3; k++) { f(k, 1); f(k, -1); }
      if (e > 0) {
        for (let k = 0; k < 3; k++) for (const p of [-1, 1]) for (const q of [-1, 1]) { // edge along axis k
          const a = (k + 1) % 3, b = (k + 2) % 3, C = (t, face) => { const r = [0, 0, 0]; r[k] = t; r[a] = p; r[b] = q; return P(...r, face); };
          const c = [C(-1, a), C(1, a), C(1, b), C(-1, b)], n = V.cross(V.sub(c[1], c[0]), V.sub(c[3], c[0])), out = [0, 0, 0]; out[a] = p; out[b] = q;
          V.dot(n, out) > 0 ? this.quad(...c) : this.quad(c[1], c[0], c[3], c[2]);
        }
        for (const p of [-1, 1]) for (const q of [-1, 1]) for (const r of [-1, 1]) {
          const n = V.unit([p, q, r]), t = [0, 1, 2].map((k) => this.put(P(p, q, r, k), n, 0, 0));
          p * q * r > 0 ? this.tri(...t) : this.tri(t[1], t[0], t[2]);
        }
      }
      return this;
    }
    /* turned on the axis from p to q: rings of [part of the way, radius]; soft joins the rings in one smooth skin */
    lathe(p, q, rings, sides = 16, soft = false, caps = true) {
      const d = V.sub(q, p), L = V.len(d), w = V.unit(d), a = V.unit(V.cross(Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0], w)), b = V.cross(w, a), s = this.k.scale;
      const spot = (t, r, i) => { const A = i / sides * 2 * Math.PI; return V.add(V.add(p, V.mul(w, t * L)), V.add(V.mul(a, Math.cos(A) * r), V.mul(b, Math.sin(A) * r))); };
      const lean = (k) => { const [t0, r0] = rings[k], [t1, r1] = rings[k + 1]; const x = (t1 - t0) * L, y = r1 - r0, l = Math.hypot(x, y) || 1; return [x / l, -y / l]; };
      let along = 0;
      for (let k = 0; k + 1 < rings.length; k++) {
        const [t0, r0] = rings[k], [t1, r1] = rings[k + 1], l0 = lean(k), step = Math.hypot((t1 - t0) * L, r1 - r0), row = [];
        const join = (j) => { if (!soft || j < 0 || j + 2 > rings.length) return l0; const m = lean(j); return [m[0] + l0[0], m[1] + l0[1]]; };
        for (const [t, r, n, v] of [[t0, r0, join(k - 1), along], [t1, r1, join(k + 1), along + step]]) for (let i = 0; i <= sides; i++) {
          const A = i / sides * 2 * Math.PI, out = V.add(V.mul(a, Math.cos(A)), V.mul(b, Math.sin(A)));
          row.push(this.put(spot(t, r, i), V.add(V.mul(out, n[0]), V.mul(w, n[1])), Math.round(2 * Math.PI * Math.max(r0, r1) * s) * i / sides || i / sides, v * s));
        }
        for (let i = 0; i < sides; i++) { const A = row[i], B = row[i + 1], C = row[sides + 1 + i], D = row[sides + 2 + i]; if (r0) this.tri(A, B, D); if (r1) this.tri(A, D, C); }
        along += step;
      }
      if (caps) for (const [k, s1] of [[0, -1], [rings.length - 1, 1]]) if (rings[k][1] > 0) {
        const [t, r] = rings[k], n = V.mul(w, s1), c = this.put(spot(t, 0, 0), n, .5, .5), e = [];
        for (let i = 0; i <= sides; i++) e.push(this.put(spot(t, r, i), n, .5 + Math.cos(i / sides * 2 * Math.PI) * .5, .5 + Math.sin(i / sides * 2 * Math.PI) * .5));
        for (let i = 0; i < sides; i++) s1 > 0 ? this.tri(c, e[i], e[i + 1]) : this.tri(c, e[i + 1], e[i]);
      }
      return this;
    }
    rod(p, q, r, sides = 10) { return this.lathe(p, q, [[0, r], [1, r]], sides); }
    ball(p, r, sides = 16, squash = 1) { const n = sides / 2, rings = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; rings.push([(1 - Math.cos(a)) / 2, Math.sin(a) * r]); } return this.lathe([p[0], p[1] - r * squash, p[2]], [p[0], p[1] + r * squash, p[2]], rings, sides, true, false); }
    ring(p, axis, R, r, sides = 28, thick = 8) {
      const w = V.unit(axis), a = V.unit(V.cross(Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0], w)), b = V.cross(w, a), id = [];
      for (let i = 0; i <= sides; i++) for (let j = 0; j <= thick; j++) {
        const A = i / sides * 2 * Math.PI, B = j / thick * 2 * Math.PI, o = V.add(V.mul(a, Math.cos(A)), V.mul(b, Math.sin(A))), n = V.add(V.mul(o, Math.cos(B)), V.mul(w, Math.sin(B)));
        id.push(this.put(V.add(V.add(p, V.mul(o, R)), V.mul(n, r)), n, i / sides * 4, j / thick));
      }
      for (let i = 0; i < sides; i++) for (let j = 0; j < thick; j++) { const q = i * (thick + 1) + j; this.i.push(id[q], id[q + thick + 1], id[q + thick + 2], id[q], id[q + thick + 2], id[q + 1]); }
      return this;
    }
    /* a cable through these points */
    cable(pts, r, sides = 6, steps = 7) {
      const line = [], P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
      for (let i = 0; i + 1 < pts.length; i++) for (let s = 0; s < steps; s++) {
        const t = s / steps, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
        line.push([0, 1, 2].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
      }
      line.push(P(pts.length));
      let up = [.13, .97, .21], last = null, u = 0;
      line.forEach((p, i) => {
        const w = V.unit(V.sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)])), a = V.unit(V.cross(up, w)), b = V.cross(w, a), row = [];
        up = b; if (i) u += V.len(V.sub(p, line[i - 1]));
        for (let j = 0; j <= sides; j++) { const A = j / sides * 2 * Math.PI, n = V.add(V.mul(a, Math.cos(A)), V.mul(b, Math.sin(A))); row.push(this.put(V.add(p, V.mul(n, r)), n, j / sides, u * this.k.scale)); }
        if (last) for (let j = 0; j < sides; j++) this.i.push(last[j], last[j + 1], row[j + 1], last[j], row[j + 1], row[j]);
        last = row;
      });
      return this;
    }
    /* two outlines around 0,0 with points at the same angles, and all the corners of both */
    static pair(A, B) {
      const way = (p) => Math.atan2(p[1], p[0]), all = [...A.map(way), ...B.map(way), ...Array.from({ length: 96 }, (_, i) => (i / 48 - 1) * Math.PI)].sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 4e-3);
      const ray = (o, a) => { const x = Math.cos(a), y = Math.sin(a); let best = 0; for (let i = 0; i < o.length; i++) { const [px, py] = o[i], [qx, qy] = o[(i + 1) % o.length], ex = qx - px, ey = qy - py, d = x * ey - y * ex; if (Math.abs(d) < 1e-9) continue; const t = (px * ey - py * ex) / d, u = (px * y - py * x) / d; if (t > best && u > -1e-6 && u < 1 + 1e-6) best = t; } return [x * best, y * best]; };
      return [all.map((a) => ray(A, a)), all.map((a) => ray(B, a))];
    }
    /* walls between two closed outlines of the same number of points, [[x, y], …]: A at za, nearer, and B at zb. Seen from inside, or from outside */
    loft(A, za, B, zb, outside = false) {
      if (A !== B) [A, B] = Mesh.pair(A, B); const n = A.length;
      const s = this.k.scale, way = [], flat = (i) => { const j = (i + 1) % n, a = [...A[i], za], b = [...A[j], za], d = [...B[i], zb], c = [...B[j], zb], w = V.unit(V.cross(V.sub(c, a), V.sub(d, b))); return outside ? V.mul(w, -1) : w; };
      for (let i = 0; i < n; i++) way.push(flat(i));
      let u = 0; for (let i = 0; i < n; i++) { // neighbours that nearly agree share a soft edge
        const j = (i + 1) % n, h = (i + n - 1) % n, w = way[i], n0 = V.dot(w, way[h]) > .8 ? V.add(w, way[h]) : w, n1 = V.dot(w, way[j]) > .8 ? V.add(w, way[j]) : w, l = Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]) * s, d = Math.hypot(A[i][0] - B[i][0], A[i][1] - B[i][1], za - zb) * s;
        const q = [this.put([...A[i], za], n0, u, 0), this.put([...A[j], za], n1, u + l, 0), this.put([...B[j], zb], n1, u + l, d), this.put([...B[i], zb], n0, u, d)]; u += l;
        outside ? this.i.push(q[1], q[0], q[3], q[1], q[3], q[2]) : this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
      return this;
    }
    /* the flat part between two outlines at one depth, facing +z: A outside, B inside */
    rim(A, B, z) { [A, B] = Mesh.pair(A, B); const s = this.k.scale, id = [...A, ...B].map((p) => this.put([...p, z], [0, 0, 1], p[0] * s, -p[1] * s)), n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.i.push(id[i], id[j], id[n + j], id[i], id[n + j], id[n + i]); } return this; }
    /* a flat face to +z; the picture covers it, or repeats with the size */
    face(A, z, whole = false) {
      const s = this.k.scale, xs = A.map((p) => p[0]), ys = A.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const uv = ([x, y]) => whole ? [(x - x0) / (x1 - x0), (y1 - y) / (y1 - y0)] : [x * s, -y * s], c = this.put([(x0 + x1) / 2, (y0 + y1) / 2, z], [0, 0, 1], ...uv([(x0 + x1) / 2, (y0 + y1) / 2])), e = A.map((p) => this.put([...p, z], [0, 0, 1], ...uv(p)));
      for (let i = 0; i < A.length; i++) this.tri(c, e[i], e[(i + 1) % A.length]);
      return this;
    }
    /* a sheet w × h at p, facing n, on top of a wall */
    sheet(p, n, w, h, uv = [0, 0, 1, 1], up = [0, 1, 0], turn = 0) {
      const z = V.unit(n); let x = V.unit(V.cross(Math.abs(V.dot(up, z)) > .95 ? [0, 0, -1] : up, z)), y = V.cross(z, x);
      if (turn) { const c = Math.cos(turn), s = Math.sin(turn); [x, y] = [V.add(V.mul(x, c), V.mul(y, s)), V.add(V.mul(y, c), V.mul(x, -s))]; }
      const q = (a, b) => V.add(V.add(p, V.mul(z, .004)), V.add(V.mul(x, a * w / 2), V.mul(y, b * h / 2)));
      return this.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), uv);
    }
    get tris() { return this.i.length / 3; }
  }

  /* outlines, against the clock, all with the same number of points so that they can be joined */
  const N = 48;
  const shape = {
    round(w, h, r) { const o = [], q = N / 4; for (const [sx, sy, a] of [[1, -1, -.5], [1, 1, 0], [-1, 1, .5], [-1, -1, 1]]) for (let i = 0; i < q; i++) { const t = (a + i / (q - 1) * .5) * Math.PI; o.push([sx * (w / 2 - r) + Math.cos(t) * r, sy * (h / 2 - r) + Math.sin(t) * r]); } return o; },
    /* a rectangle with cut corners: below by b, above by a */
    cut(w, h, b, a = 0) { const X = w / 2, Y = h / 2, c = [[X - b, -Y], [X, -Y + b], [X, Y - a], [X - a, Y], [-X + a, Y], [-X, Y - a], [-X, -Y + b], [-X + b, -Y]], o = [], q = N / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < q; j++) { const e = c[(i + 1) % 8], t = j / (q - 1); o.push(i % 2 ? c[i] : [c[i][0] + (e[0] - c[i][0]) * t, c[i][1] + (e[1] - c[i][1]) * t]); } return o; },
    circle(r) { return Array.from({ length: N }, (_, i) => { const a = (i / N * 2 - .5) * Math.PI + Math.PI / 4 - Math.PI / 4; return [Math.cos(a) * r, Math.sin(a) * r]; }); },
    move: (o, x, y) => o.map((p) => [p[0] + x, p[1] + y]),
  };

  return { V, M, Mesh, shape, luck };
})();
if (typeof module === "object") module.exports = Solid;
