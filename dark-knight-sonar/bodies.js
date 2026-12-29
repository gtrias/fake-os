"use strict";
/* People as closed shells: limbs are joined by a smooth distance field, and naive surface nets turn it into triangles.
   They look towards -z. No face, no badge: a person here is a shape and a voice. */
(function () {
  const STEPS = 8, CELL = typeof window !== "undefined" && window.UNDERTONE_PX ? .076 : .038;   // coarse with the small canvas of the test, see resize in app.js
  /* Joints [x, y, z] of a standing person 1.75 m tall; a pose changes some of them. */
  const base = () => ({ head: [0, 1.63, -.02], neck: [0, 1.47, .01], chest: [0, 1.27, 0], hip: [0, .97, 0], shoulder: .19, eL: [-.27, 1.13, .03], eR: [.27, 1.13, .03], hL: [-.27, .87, -.06], hR: [.27, .87, -.06], kL: [-.1, .52, -.02], kR: [.1, .52, -.02], fL: [-.11, .06, 0], fR: [.11, .06, 0], coat: 0, bag: 0 });
  const POSES = {
    stand: (j) => j, call: (j) => Object.assign(j, { eR: [.36, 1.22, -.12], hR: [.14, 1.58, -.07], hL: [-.1, 1.08, -.22], eL: [-.29, 1.12, .02], coat: 1 }),
    child: (j) => Object.assign(j, { head: [0, 1.6, -.02], big: .135 }),
    sit: (j) => Object.assign(j, { head: [0, 1.18, -.06], neck: [0, 1.03, -.01], chest: [0, .83, .02], hip: [0, .52, .04], eL: [-.28, .74, -.12], eR: [.28, .74, -.12], hL: [-.12, .74, -.36], hR: [.12, .74, -.36], kL: [-.12, .5, -.42], kR: [.12, .5, -.42], fL: [-.13, .06, -.4], fR: [.13, .06, -.44] }),
    sitcall: (j) => Object.assign(POSES.sit(j), { eR: [.35, .82, -.12], hR: [.14, 1.14, -.1] }),
    bend: (j) => Object.assign(j, { head: [0, 1.33, -.5], neck: [0, 1.27, -.33], chest: [0, 1.15, -.2], hip: [0, .95, .06], eL: [-.24, .93, -.36], eR: [.24, .93, -.36], hL: [-.12, .82, -.58], hR: [.14, .8, -.6] }),
    reach: (j) => Object.assign(j, { eR: [.27, 1.52, -.2], hR: [.2, 1.72, -.42], hL: [-.2, 1.05, -.3] }), point: (j) => Object.assign(j, { eR: [.3, 1.33, -.26], hR: [.26, 1.42, -.56], hL: [-.3, 1.2, -.36], eL: [-.32, 1.13, -.08] }),
  };
  /* Her: smaller, with a bag on her back and the telephone at her ear. Eight steps of a quick walk; the others share them without the bag. */
  const walking = (k, her) => { const a = k / STEPS * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), leg = (q, x) => { const f = Math.sin(q) * .34, up = Math.max(0, Math.cos(q)) * .13; return [[x, .52 + up * .5, -.05 - f * .55 - up * .5], [x * 1.05, .06 + up, -f + up * .4]]; }, [kL, fL] = leg(a, -.1), [kR, fR] = leg(a + Math.PI, .1); return Object.assign(base(), { head: [0, 1.62, -.09], chest: [0, 1.27, -.03], kL, fL, kR, fR, eL: [-.27, 1.13, .02 + s * .12], hL: [-.25, .93, -.1 + s * .25], ...(her ? { eR: [.35, 1.2, -.13], hR: [.14, 1.55, -.13], bag: 1 } : { eR: [.27, 1.13, .02 - s * .12], hR: [.25, .93, -.1 - s * .25], coat: 1 }), hip: [0, .96 + Math.abs(c) * .02, .01] }); };
  function limbs(j) {
    const L = [[j.head, [j.head[0], j.head[1] + .05, j.head[2] - .012], j.big || .098, j.big || .1], [j.neck, j.head, .055, .055], [j.chest, [j.chest[0], (j.chest[1] + j.hip[1]) / 2, (j.chest[2] + j.hip[2]) / 2], .15, .135], [j.hip, [j.hip[0], (j.chest[1] + j.hip[1]) / 2, (j.chest[2] + j.hip[2]) / 2], .15, .14]], top = j.neck[1] - .07, z = j.neck[2] + .01;
    for (const [e, h, k, f, x] of [[j.eL, j.hL, j.kL, j.fL, -1], [j.eR, j.hR, j.kR, j.fR, 1]]) { const sh = [x * j.shoulder, top, z], hp = [x * .09, j.hip[1] - .04, j.hip[2]]; L.push([[0, top - .02, z], sh, .085, .07], [sh, e, .068, .05], [e, h, .05, .036], [h, [h[0], h[1] + .05, h[2] - .03], .042, .038], [hp, k, .1, .066], [k, f, .064, .045], [f, [f[0], f[1] - .01, f[2] - .15], .05, .04]); }
    if (j.coat) L.push([j.hip, [0, j.hip[1] - .22, j.hip[2]], .17, .2]); if (j.bag) L.push([[0, 1.32, .2], [0, 1.08, .22], .12, .14]);
    return L;
  }
  function field(L) {
    const P = L.map(([a, b, r, q]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return [a[0], a[1], a[2], d[0], d[1], d[2], 1 / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 1e-9), r, q - r]; }), K = .045;
    return (x, y, z) => { let m = 9; for (const p of P) { const X = x - p[0], Y = y - p[1], Z = z - p[2], t = Math.max(0, Math.min(1, (X * p[3] + Y * p[4] + Z * p[5]) * p[6])), A = X - t * p[3], B = Y - t * p[4], C = Z - t * p[5], d = Math.sqrt(A * A + B * B + C * C) - p[7] - t * p[8], h = Math.max(0, K - Math.abs(m - d)) / K; m = Math.min(m, d) - h * h * K / 4; } return m; };
  }
  function net(f, lo, hi, s) {
    const n = lo.map((a, i) => Math.ceil((hi[i] - a) / s) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = new Int32Array(V.length).fill(-1), at = (i, j, k) => i + nx * (j + ny * k), pos = [], idx = [];
    /* Blocks of 4: where the middle is far from the surface, the corners need no field of their own. */
    const B = 4, reach = Math.sqrt(3) * B * s / 2 + .06, near = [];
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const m = f(lo[0] + (i + 1.5) * s, lo[1] + (j + 1.5) * s, lo[2] + (k + 1.5) * s), full = Math.abs(m) < reach; if (full) near.push([i, j, k]);
      for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[at(a, b, c)] = full ? f(lo[0] + a * s, lo[1] + b * s, lo[2] + c * s) : m;
    }
    for (const [I, J, K] of near) for (let k = K; k < Math.min(nz - 1, K + B); k++) for (let j = J; j < Math.min(ny - 1, J + B); j++) for (let i = I; i < Math.min(nx - 1, I + B); i++) {
      const o = at(i, j, k), sum = (V[o] < 0) + (V[o + 1] < 0) + (V[o + nx] < 0) + (V[o + nx + 1] < 0) + (V[o + nx * ny] < 0) + (V[o + nx * ny + 1] < 0) + (V[o + nx * ny + nx] < 0) + (V[o + nx * ny + nx + 1] < 0); if (!sum || sum === 8) continue;
      let c = 0, X = 0, Y = 0, Z = 0; const v = (a, b, d) => V[at(i + a, j + b, k + d)], edge = (a, b, d, A, B, D) => { const p = v(a, b, d), q = v(A, B, D); if (p < 0 === q < 0) return; const t = p / (p - q); X += a + (A - a) * t; Y += b + (B - b) * t; Z += d + (D - d) * t; c++; };
      for (const a of [0, 1]) for (const b of [0, 1]) { edge(0, a, b, 1, a, b); edge(a, 0, b, a, 1, b); edge(a, b, 0, a, b, 1); }
      const p = [lo[0] + (i + X / c) * s, lo[1] + (j + Y / c) * s, lo[2] + (k + Z / c) * s], e = .01, g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = Math.hypot(...g) || 1;
      id[at(i, j, k)] = pos.length / 6; pos.push(...p, g[0] / l, g[1] / l, g[2] / l);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[at(i, j, k)] < 0; for (const [u, v, w] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) { if (a === V[at(i + u[0], j + u[1], k + u[2])] < 0) continue; const q = (b, c) => id[at(i - v[0] * b - w[0] * c, j - v[1] * b - w[1] * c, k - v[2] * b - w[2] * c)], A = q(0, 0), B = q(1, 0), C = q(1, 1), E = q(0, 1); if (Math.min(A, B, C, E) >= 0) idx.push(A, B, C, A, C, E); } }
    return { pos, idx };
  }
  /* One pose at a time, so that the page can build them between pictures. */
  function mesh(name) {
    const j = name in POSES ? POSES[name](base()) : walking(+name.slice(-1), name.startsWith("her")), L = limbs(j), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const [a, b, r, q] of L) for (let i = 0; i < 3; i++) { const m = Math.max(r, q) + CELL * 2.2; lo[i] = Math.min(lo[i], a[i] - m, b[i] - m); hi[i] = Math.max(hi[i], a[i] + m, b[i] + m); }
    const m = net(field(L), lo, hi, CELL); return { pos: new Float32Array(m.pos), idx: new Uint16Array(m.idx) };
  }
  const NAMES = Object.keys(POSES); for (let k = 0; k < STEPS; k++) NAMES.push("walk" + k, "her" + k);
  const BODIES = { STEPS, NAMES, mesh };
  if (typeof module !== "undefined") module.exports = BODIES; else window.UNDERTONE_BODIES = BODIES;
})();
