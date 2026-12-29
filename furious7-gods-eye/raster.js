/* SKYGLASS — a small software renderer. Every face and every camera picture of the page is computed here, from numbers.
   Triangles go into a buffer of depth, place and normal; light and one shadow are worked out afterwards, pixel by pixel. */
"use strict";
(function (part) { const root = typeof window === "undefined" ? globalThis : window; (root.PARTS ??= []).push(part); part(root); })(function (root) {
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

  /* value noise, the same on every machine */
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise(x, y, s = 0) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    const p = hash(i, j, s), q = hash(i + 1, j, s), r = hash(i, j + 1, s), t = hash(i + 1, j + 1, s);
    return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
  }
  const random = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  /* a camera: right, up and forward, and the place it stands at. flat = no perspective (for shadows) */
  function lookAt(from, to, focal, flat = 0, up = [0, 1, 0]) {
    const f = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]), r = unit(cross(f, up)), u = cross(r, f);
    return { from, r, u, f, focal, flat };
  }

  class Raster {
    constructor(w, h, deep = true) {
      this.w = w; this.h = h; const n = w * h;
      this.z = new Float32Array(n);                       // 1 / depth, 0 = nothing
      if (deep) { this.m = new Uint8Array(n); this.a = new Float32Array(n * 8); }   // material; place xyz, normal xyz, u, v
      this.deep = deep;
    }
    clear() { this.z.fill(0); if (this.deep) this.m.fill(0); }
    /* mesh: { P, N, U, I, mat, both } — both: seen from the two sides */
    add(mesh, cam) {
      const { P, N, U, I, mat } = mesh, { w, h, z: Z, deep } = this, A = this.a, M = this.m;
      const n = P.length / 3, S = new Float32Array(n * 3), { from, r, u, f, focal, flat } = cam, cx = w / 2, cy = h / 2, NEAR = .15;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3] - from[0], y = P[i * 3 + 1] - from[1], z = P[i * 3 + 2] - from[2];
        const d = x * f[0] + y * f[1] + z * f[2], k = flat ? focal : focal / Math.max(d, 1e-4);
        S[i * 3] = cx + (x * r[0] + y * r[1] + z * r[2]) * k; S[i * 3 + 1] = cy - (x * u[0] + y * u[1] + z * u[2]) * k;
        S[i * 3 + 2] = d;
      }
      const inv = (d) => flat ? 1000 - d : 1 / d;
      const v = [0, 0, 0];
      for (let t = 0; t < I.length; t += 3) {
        v[0] = I[t]; v[1] = I[t + 1]; v[2] = I[t + 2];
        if (!flat && (S[v[0] * 3 + 2] < NEAR || S[v[1] * 3 + 2] < NEAR || S[v[2] * 3 + 2] < NEAR)) {
          if (S[v[0] * 3 + 2] < NEAR && S[v[1] * 3 + 2] < NEAR && S[v[2] * 3 + 2] < NEAR) continue;
          this.cut(mesh, cam, v); continue;
        }
        this.tri(S[v[0] * 3], S[v[0] * 3 + 1], inv(S[v[0] * 3 + 2]), S[v[1] * 3], S[v[1] * 3 + 1], inv(S[v[1] * 3 + 2]), S[v[2] * 3], S[v[2] * 3 + 1], inv(S[v[2] * 3 + 2]), P, N, U, v[0], v[1], v[2], mat, mesh.both, Z, A, M);
      }
    }
    /* a triangle that goes behind the camera is cut at the near plane */
    cut(mesh, cam, v) {
      const { P, N, U } = mesh, { from, f } = cam, poly = [];
      const get = (i) => { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; return { d: (p[0] - from[0]) * f[0] + (p[1] - from[1]) * f[1] + (p[2] - from[2]) * f[2], q: [...p, N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0] }; };
      const c = v.map(get);
      for (let i = 0; i < 3; i++) {
        const a = c[i], b = c[(i + 1) % 3]; if (a.d >= .16) poly.push(a.q);
        if ((a.d >= .16) !== (b.d >= .16)) { const k = (.16 - a.d) / (b.d - a.d); poly.push(a.q.map((x, j) => x + (b.q[j] - x) * k)); }
      }
      if (poly.length < 3) return;
      const m = { P: new Float32Array(poly.length * 3), N: new Float32Array(poly.length * 3), U: new Float32Array(poly.length * 2), I: [], mat: mesh.mat, both: mesh.both };
      poly.forEach((q, i) => { m.P.set(q.slice(0, 3), i * 3); m.N.set(q.slice(3, 6), i * 3); m.U.set(q.slice(6), i * 2); if (i > 1) m.I.push(0, i - 1, i); });
      this.add(m, cam);
    }
    tri(x0, y0, z0, x1, y1, z1, x2, y2, z2, P, N, U, i0, i1, i2, mat, both, Z, A, M) {
      let area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (!area || (area > 0 && !both)) return;                       // the back of a surface
      const { w, h, deep } = this;
      const l = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), r = Math.min(w - 1, Math.floor(Math.max(x0, x1, x2) - .5));
      const t = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), b = Math.min(h - 1, Math.floor(Math.max(y0, y1, y2) - .5));
      if (l > r || t > b) return;
      const k = 1 / area, ax = (y1 - y2) * k, ay = (x2 - x1) * k, bx = (y2 - y0) * k, by = (x0 - x2) * k;
      const flip = area > 0 ? -1 : 1;
      for (let y = t; y <= b; y++) {
        let a = ax * (l + .5 - x2) + ay * (y + .5 - y2), c = bx * (l + .5 - x2) + by * (y + .5 - y2), o = y * w + l;
        for (let x = l; x <= r; x++, a += ax, c += bx, o++) {
          const e = 1 - a - c; if (a < -1e-6 || c < -1e-6 || e < -1e-6) continue;
          const z = a * z0 + c * z1 + e * z2; if (z <= Z[o]) continue;
          Z[o] = z; if (!deep) continue;
          const q = 1 / z, p = a * z0 * q, s = c * z1 * q, g = e * z2 * q, j = o * 8;
          M[o] = mat;
          A[j] = P[i0 * 3] * p + P[i1 * 3] * s + P[i2 * 3] * g;
          A[j + 1] = P[i0 * 3 + 1] * p + P[i1 * 3 + 1] * s + P[i2 * 3 + 1] * g;
          A[j + 2] = P[i0 * 3 + 2] * p + P[i1 * 3 + 2] * s + P[i2 * 3 + 2] * g;
          A[j + 3] = (N[i0 * 3] * p + N[i1 * 3] * s + N[i2 * 3] * g) * flip;
          A[j + 4] = (N[i0 * 3 + 1] * p + N[i1 * 3 + 1] * s + N[i2 * 3 + 1] * g) * flip;
          A[j + 5] = (N[i0 * 3 + 2] * p + N[i1 * 3 + 2] * s + N[i2 * 3 + 2] * g) * flip;
          if (U) { A[j + 6] = U[i0 * 2] * p + U[i1 * 2] * s + U[i2 * 2] * g; A[j + 7] = U[i0 * 2 + 1] * p + U[i1 * 2 + 1] * s + U[i2 * 2 + 1] * g; }
        }
      }
    }
  }

  /* how much of the light in direction `dir` reaches a place: 0 … 1 */
  function shadow(meshes, dir, middle, reach, size = 160) {
    const d = unit(dir), from = [middle[0] + d[0] * reach * 2, middle[1] + d[1] * reach * 2, middle[2] + d[2] * reach * 2];
    const cam = lookAt(from, middle, size / (reach * 2), 1, Math.abs(d[1]) > .95 ? [0, 0, 1] : [0, 1, 0]), R = new Raster(size, size, false);
    for (const m of meshes) if (!m.noShadow) R.add({ ...m, both: true }, cam);
    const { r, u, f, focal } = cam, Z = R.z, half = size / 2;
    return (x, y, z, bias) => {
      x -= from[0]; y -= from[1]; z -= from[2];
      const sx = half + (x * r[0] + y * r[1] + z * r[2]) * focal - .5, sy = half - (x * u[0] + y * u[1] + z * u[2]) * focal - .5, depth = x * f[0] + y * f[1] + z * f[2] - bias;
      const i = Math.floor(sx), j = Math.floor(sy); if (i < 0 || j < 0 || i >= size - 1 || j >= size - 1) return 1;
      if (i < 2 || j < 2 || i >= size - 3 || j >= size - 3) return 1;
      const p = sx - i, q = sy - j; let sum = 0;                                   // the edge of the shadow is four cells wide
      for (let v = -1; v <= 2; v++) { const wy = v < 0 ? 1 - q : v > 1 ? q : 1; for (let k = -1, o = (j + v) * size + i - 1; k <= 2; k++, o++) if (!(Z[o] && 1000 - Z[o] < depth)) sum += wy * (k < 0 ? 1 - p : k > 1 ? p : 1); }
      return sum / 9;
    };
  }

  /* a surface from a grid of points, with normals from its neighbours. keep(i, j) = false leaves a hole */
  function sheet(rows, cols, at, mat, closed = false, keep = null) {
    const P = new Float32Array(rows * cols * 3), N = new Float32Array(rows * cols * 3), U = new Float32Array(rows * cols * 2), I = [], ok = keep && new Uint8Array(rows * cols);
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const o = i * cols + j; P.set(at(i, j), o * 3); U[o * 2] = j / (cols - 1); U[o * 2 + 1] = i / (rows - 1); if (ok) ok[o] = keep(i, j) ? 1 : 0; }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const l = i * cols + (j ? j - 1 : closed ? cols - 2 : 0), r = i * cols + (j < cols - 1 ? j + 1 : closed ? 1 : j), t = Math.max(0, i - 1) * cols + j, b = Math.min(rows - 1, i + 1) * cols + j, o = i * cols + j;
      const ax = P[r * 3] - P[l * 3], ay = P[r * 3 + 1] - P[l * 3 + 1], az = P[r * 3 + 2] - P[l * 3 + 2], bx = P[b * 3] - P[t * 3], by = P[b * 3 + 1] - P[t * 3 + 1], bz = P[b * 3 + 2] - P[t * 3 + 2];
      let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const q = Math.hypot(x, y, z) || 1;
      N[o * 3] = x / q; N[o * 3 + 1] = y / q; N[o * 3 + 2] = z / q;
      if (i < rows - 1 && j < cols - 1 && !(ok && !(ok[o] && ok[o + 1] && ok[o + cols] && ok[o + cols + 1]))) I.push(o, o + cols, o + 1, o + 1, o + cols, o + cols + 1);
    }
    return { P, N, U, I, mat, rows, cols };
  }

  root.RASTER = { Raster, lookAt, shadow, sheet, noise, hash, random, clamp, smooth, unit, cross, dot };
  if (typeof module !== "undefined") module.exports = root.RASTER;
});
