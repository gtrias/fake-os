"use strict";
/* The warm bodies of WARMER. Each one is a formula (distances to rounded shapes), turned into a mesh once,
   with a warmth for every point: skin, wool, hair, a cold nose. No DOM. */
(function (root) {
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ---- noise in space, always the same ---- */
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z);
    const row = (j, k) => mix(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), u);
    return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
  }

  /* ---- shapes: [kind, part, blend, …numbers] ---- */
  const ball = (part, k, c, r) => ({ kind: 0, part, k, c, r: typeof r === "number" ? [r, r, r] : r });
  const rod = (part, k, a, b, ra, rb = ra) => ({ kind: 1, part, k, a, b, ra, rb });
  const box = (part, k, c, r, e, tilt = 0) => ({ kind: 2, part, k, c, r, e, cos: Math.cos(tilt), sin: Math.sin(tilt) });
  const cut = (s) => ({ ...s, cut: true });

  function dist(s, x, y, z) {
    if (s.kind === 0) {
      const dx = x - s.c[0], dy = y - s.c[1], dz = z - s.c[2], [a, b, c] = s.r;
      if (a === b && b === c) return Math.sqrt(dx * dx + dy * dy + dz * dz) - a;
      const p = Math.sqrt(dx * dx / (a * a) + dy * dy / (b * b) + dz * dz / (c * c)), q = Math.sqrt(dx * dx / (a * a * a * a) + dy * dy / (b * b * b * b) + dz * dz / (c * c * c * c));
      return q < 1e-9 ? -Math.min(a, b, c) : p * (p - 1) / q;
    }
    if (s.kind === 1) {
      const bx = s.b[0] - s.a[0], by = s.b[1] - s.a[1], bz = s.b[2] - s.a[2], px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2];
      const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)), dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - mix(s.ra, s.rb, t);
    }
    const X = x - s.c[0], Y = y - s.c[1], dx = Math.abs(X * s.cos + Y * s.sin) - s.r[0], dy = Math.abs(Y * s.cos - X * s.sin) - s.r[1], dz = Math.abs(z - s.c[2]) - s.r[2];
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - s.e;
  }
  function field(shapes, x, y, z) {
    let d = 9;
    for (const s of shapes) {
      const e = dist(s, x, y, z), k = s.k;
      if (s.cut) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k * .25; }
      else if (d === 9) d = e;
      else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; }
    }
    return d;
  }

  /* ---- surface nets: one point in each cell that the surface crosses ---- */
  function mesh(shapes, lo, hi, cell, warmth) {
    const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell / 6) * 6 + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz).fill(1), B = 6, far = cell * B * .9;
    /* only the blocks near the surface are filled */
    for (let bz = 0; bz < nz - 1; bz += B) for (let by = 0; by < ny - 1; by += B) for (let bx = 0; bx < nx - 1; bx += B) {
      const x = lo[0] + (bx + 3) * cell, y = lo[1] + (by + 3) * cell, z = lo[2] + (bz + 3) * cell, d = field(shapes, x, y, z);
      const inside = d < -far * 1.9; if (d > far * 1.9 || inside) { if (inside) for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const q = bx + i + nx * (by + j + ny * (bz + k)); if (val[q] === 1) val[q] = -1; } continue; }
      const near = shapes.filter((s) => dist(s, x, y, z) < Math.max(d, 0) + far * 2.2 + s.k);
      for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const q = bx + i + nx * (by + j + ny * (bz + k)); if (Math.abs(val[q]) === 1) val[q] = field(near, lo[0] + (bx + i) * cell, lo[1] + (by + j) * cell, lo[2] + (bz + k) * cell); }
    }
    const at = new Int32Array(nx * ny * nz).fill(-1), pos = [], tri = [], corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const q = i + nx * (j + ny * k); let mask = 0; for (let c = 0; c < 8; c++) if (val[q + corner[c]] < 0) mask |= 1 << c; if (!mask || mask === 255) continue;
      let x = 0, y = 0, z = 0, m = 0;
      for (const [a, b] of edges) { if ((mask >> a & 1) === (mask >> b & 1)) continue; const va = val[q + corner[a]], vb = val[q + corner[b]], t = va / (va - vb); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); m++; }
      at[q] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const q = i + nx * (j + ny * k), v = val[q] < 0, X = 1, Y = nx, Z = nx * ny;
      if (v !== val[q + X] < 0) quad(at[q - Y - Z], at[q - Z], at[q], at[q - Y], !v);
      if (v !== val[q + Y] < 0) quad(at[q - X - Z], at[q - X], at[q], at[q - Z], !v);
      if (v !== val[q + Z] < 0) quad(at[q - X - Y], at[q - Y], at[q], at[q - X], !v);
    }
    const count = pos.length / 3, normal = new Float32Array(count * 3), base = new Float32Array(count), fine = new Float32Array(count), e = cell * .6;
    for (let v = 0; v < count; v++) {
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], near = shapes.filter((s) => dist(s, x, y, z) < s.k + cell * 3), o = near.length ? near : shapes, d = field(o, x, y, z);
      const a = field(o, x + e, y, z) - d, b = field(o, x, y + e, z) - d, c = field(o, x, y, z + e) - d, l = Math.hypot(a, b, c) || 1; normal.set([a / l, b / l, c / l], v * 3);
      const [w, f] = warmth(x, y, z, o, c / l); base[v] = w; fine[v] = f;
    }
    return { pos: Float32Array.from(pos), normal, base, fine, tri: Uint32Array.from(tri), count };
  }
  /* how much of each part is at a point */
  function parts(shapes, x, y, z, sharp) { const w = {}; let sum = 0; for (const s of shapes) { if (s.cut) continue; const e = Math.exp(-Math.max(dist(s, x, y, z), -.002) / sharp); w[s.part] = (w[s.part] || 0) + e; sum += e; } for (const p in w) w[p] /= sum || 1; return w; }

  /* ---- heads. Unit: about 10 cm; x right, y up, z to the front; between the ears is 0 ---- */
  const blob = (x, y, cx, cy, rx, ry, turn = 0) => { const c = Math.cos(turn), s = Math.sin(turn), dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (dy * c - dx * s) / ry; return Math.exp(-(u * u + v * v)); };
  function head(p) {
    const S = "skin", w = p.wide, shapes = [
      ball(S, .1, [0, .42, -.14], [.79 * w, .86, .98]), ball(S, .3, [0, -.34, .14], [.62 * w, .84, .72]), ball(S, .28, [0, -.98 * p.long, .47], [.24 * w, .2, .22]),
      rod(S, .3, [-.56 * w, -.62, .02], [-.16, -.98 * p.long, .42], .2, .16), rod(S, .3, [.56 * w, -.62, .02], [.16, -.98 * p.long, .42], .2, .16),
      ball(S, .3, [-.44 * w, -.16, .52], .24), ball(S, .3, [.44 * w, -.16, .52], .24),
      rod(S, .16, [-.52 * w, .27, .62], [-.12, .25, .83], .1), rod(S, .16, [.52 * w, .27, .62], [.12, .25, .83], .1),
      cut(ball(S, .16, [-.33 * w, .02, .97], [.2, .14, .16])), cut(ball(S, .16, [.33 * w, .02, .97], [.2, .14, .16])),
      ball(S, .05, [-.32 * w, .03, .68], .165), ball(S, .05, [.32 * w, .03, .68], .165),
      rod(S, .12, [0, .18, .82], [0, -.24 * p.nose, .86 + .24 * p.nose], .075, .13), ball(S, .1, [-.14, -.31 * p.nose, .9], [.1, .09, .13]), ball(S, .1, [.14, -.31 * p.nose, .9], [.1, .09, .13]),
      rod(S, .08, [-.2, -.61, .8], [.2, -.61, .8], .07), rod(S, .08, [-.15, -.73, .79], [.15, -.73, .79], .085), cut(rod(S, .05, [-.24, -.665, .9], [.24, -.665, .9], .012)),
      ball(S, .08, [-.82 * w, .02, -.08], [.09, .28, .19]), ball(S, .08, [.82 * w, .02, -.08], [.09, .28, .19]),
      rod(S, .25, [0, -.7, -.22], [0, -1.9, -.32], .46 * p.neck, .56 * p.neck),
    ];
    if (p.hair === "short") shapes.push(ball("hair", .1, [0, .55, -.24], [.86 * w, .85, .98]));
    if (p.hair === "bun") shapes.push(ball("hair", .1, [0, .5, -.26], [.87 * w, .88, 1.02]), ball("hair", .1, [0, 1.15, -.95], .34));
    if (p.hair === "cap") shapes.push(ball("wool", .06, [0, .62, -.16], [.9 * w, .84, 1.06]), rod("wool", .1, [-.6 * w, .36, .45], [.6 * w, .36, .45], .13), ball("wool", .12, [0, .36, .72], [.62 * w, .13, .2]));
    if (p.hair === "scarf") shapes.push(ball("wool", .1, [0, .52, -.2], [.94 * w, .94, 1.06]), rod("wool", .2, [-.8 * w, .1, .1], [-.3, -1.06, .36], .15), rod("wool", .2, [.8 * w, .1, .1], [.3, -1.06, .36], .15), ball("wool", .2, [0, -1.2, .1], [.62, .3, .5]));
    if (p.beard) shapes.push(ball("beard", .1, [0, -.86, .42], [.5 * w, .42 * p.beard, .44]), rod("beard", .1, [-.24, -.5, .86], [.24, -.5, .86], .06));
    const paint = (X, Y, z, near) => {
      const x = X + (noise(X * 2.3 + p.seed, Y * 2.3, z * 2.3) - .5) * .3 + (noise(X * 7, Y * 7 + p.seed, z * 7) - .5) * .09, y = Y + (noise(X * 2.3, Y * 2.3 + p.seed, z * 2.3 + 9) - .5) * .3 + (noise(X * 7 + 5, Y * 7, z * 7) - .5) * .09;
      const m = parts(near, X, Y, z, .025), f = smooth(-.1, .55, z), a = Math.abs(x) / w, n = noise(x * 3 + p.seed, y * 3, z * 3) - .5, n2 = noise(x * 11, y * 11 + p.seed, z * 11) - .5, lop = x > 0 ? 1 : .6;
      /* a face, near: hot eyes and temples, olive forehead, cool cheeks, a nose without any warmth */
      let v = .5 + n * .12 + n2 * .035;
      v += f * (.43 * blob(a, y, .4, .04, .43, .27, -.14) + .13 * blob(a, y, .24, .08, .18, .16) * (1.7 - lop) + .08 * blob(a, y, .36, .08, .16, .08) * lop + .2 * blob(a, y, .0, .48, .2, .34) - .36 * blob(a, y, .5, .38, .24, .06, .16) - .3 * blob(a, y, .42 + .06 * lop, -.03, .05, .03));
      v -= f * (.33 * blob(a, y, .6, -.4, .29, .28, .35) + .16 * blob(a, y, .34, -.98, .4, .22) + .3 * blob(a, y, 0, -.5, .1, .12) - .3 * blob(a, y, .3, -.52, .07, .26, .42) * (lop > .9 ? 1 : .3));
      v += .26 * blob(z, y, .2, .14, .42, .16, .15) * smooth(.45, .66, a) + .12 * blob(z, y, -.02, .1, .16, .1) * smooth(.5, .7, a) - .2 * blob(z, y, .34, -.4, .36, .26, -.3) * smooth(.35, .6, a);
      const wing = Math.hypot(Math.abs(X) / w / .215, (Y + .28 * p.nose) / .115), ridge = Math.hypot(Math.abs(X) / w / .135, (Y + .06) / .3); v = mix(v, -.16, clamp(1.4 * Math.exp(-Math.pow(Math.min(wing, ridge) * 1.02, 5))) * smooth(.6, .78, z));
      v += .1 * f * blob(a, y, .1, -.68, .16, .04) - .16 * blob(a, y, .86, .02, .1, .25) * (1 - f);
      if (y < -1.05) v = mix(v, .6, smooth(-1.05, -1.4, y));
      const hair = p.hot ? .52 : .4, h = (m.hair || 0) + (m.wool || 0), b = m.beard || 0;
      v = v * (1 - h - b) + h * (hair - .1 + n * .4 + n2 * .16) + b * (.33 + n * .3 + n2 * .12);
      /* the same face, further away: one warm patch, and small differences in it */
      const far = (.8 + .13 * f * blob(a, y, .34, .0, .22, .13) + .12 * f * blob(a, y, .1, .55, .26, .17) + .1 * f * blob(a, y, .3, -.36, .2, .12) - .1 * f * blob(a, y, 0, -.2, .1, .16) - .3 * f * blob(a, y, 0, -.66, .2, .1) + n * .14) * (1 - h - b) + h * (.36 + n * .45 + n2 * .1) + b * (.52 + n * .35);
      return [far, v];
    };
    return mesh(shapes, [-1.2 * w, -1.95, -1.4], [1.2 * w, 1.75, 1.35], .058, paint);
  }

  /* ---- bodies. Unit: metres; the neck starts at y 1.42 ---- */
  function body(p, pose) {
    const w = p.build, C = "cloth", A = p.bare ? "skin" : C, sh = .19 * w, shapes = [
      ball(C, .12, [0, 1.2, 0], [.19 * w, .22, .125 * w]), ball(C, .14, [0, .95, .015], [.16 * w + (p.belly || 0) * .5, .22, .12 + (p.belly || 0)]), ball(C, .1, [0, .76, 0], [.19 * w, .14, .14]),
      rod(p.bare ? "skin" : C, .08, [-sh * .5, 1.36, -.02], [sh * .5, 1.36, -.02], .065), rod("skin", .06, [0, 1.36, -.02], [0, 1.5, -.02], .06 * p.neck),
      rod(p.bare ? "skin" : C, .06, [-.03, 1.43, -.03], [-sh, 1.33, -.02], .05), rod(p.bare ? "skin" : C, .06, [.03, 1.43, -.03], [sh, 1.33, -.02], .05),
    ];
    const arms = pose.arms || [[[-.3 * w, 1.05, .0], [-.27 * w, .8, .12]], [[.3 * w, 1.05, .0], [.27 * w, .8, .12]]];
    arms.forEach(([elbow, hand], i) => {
      const s = i ? 1 : -1, r = p.bare ? .058 : .055; shapes.push(ball(A, .09, [s * sh, 1.295, 0], .07 * Math.sqrt(w)), rod(A, .05, [s * sh * 1.04, 1.285, 0], elbow, r * Math.sqrt(w), r * .85), rod(p.sleeves ? C : "skin", .03, elbow, hand, r * .85, .032));
      const d = [0, 1, 2].map((k) => hand[k] - elbow[k]), l = Math.hypot(...d), u = d.map((q) => q / l); shapes.push(ball("skin", .03, hand.map((q, k) => q + u[k] * .045), .042));
      for (let f = 0; f < 4; f++) { const o = (f - 1.5) * .021, side = [u[1] * o, -u[0] * o, 0], from = hand.map((q, k) => q + u[k] * .07 + side[k]); shapes.push(rod("skin", .012, from, from.map((q, k) => q + u[k] * .055 + side[k] * .3 + (k === 2 ? .012 : 0)), .0115)); }
    });
    if (p.strap) shapes.push(rod("cold", .012, [-sh * .75, 1.4, .03], [.02, 1.12, .125 * w], .017), rod("cold", .012, [sh * .75, 1.4, .03], [-.02, 1.12, .125 * w], .017), box("cold", .015, [0, 1.06, .125 * w], [.045, .075, .012], .01));
    if (p.apron) shapes.push(box("cold", .03, [0, 1, .115 * w], [.105, .17, .012], .014));
    if (p.shawl) shapes.push(ball("wool", .1, [0, 1.28, 0], [.25 * w, .15, .16]), rod("wool", .06, [-.12, 1.25, .12], [.03, .9, .16], .05), rod("wool", .06, [.12, 1.25, .12], [-.03, .98, .16], .05));
    if (pose.sit) for (const s of [-1, 1]) shapes.push(rod(C, .08, [s * .09, .74, 0], [s * .16, .72, .42], .085, .066), rod(C, .05, [s * .16, .72, .42], [s * .15, .3, .4], .062, .05));
    else for (const s of [-1, 1]) shapes.push(rod(C, .08, [s * .09, .72, 0], [s * .1, .3, .01], .085, .065));
    if (pose.mug) shapes.push(rod("hot", .006, pose.mug, [pose.mug[0], pose.mug[1] + .075, pose.mug[2]], .04));
    const paint = (x, y, z, near) => {
      const m = parts(near, x, y, z, .006), n = noise(x * 7 + p.seed, y * 7, z * 7) - .5, n2 = noise(x * 19, y * 19 + p.seed, z * 19) - .5, n3 = noise(x * 42, y * 42, z * 42) - .5, arm = smooth(sh * .8, sh * 1.3, Math.abs(x));
      const skin = .79 + n * .16 + (y > 1.28 ? .05 : 0), fold = Math.abs(noise(x * 11 + y * 5, y * 9 - x * 4 + p.seed, z * 9) - .5) * 2, cloth = p.cloth + n * .62 + n2 * .42 + n3 * .16 - .3 * Math.pow(1 - fold, 6) + arm * .03, wool = .27 + n * .4 + n2 * .22;
      const v = (m.skin || 0) * skin + (m.cloth || 0) * clamp(cloth, .07, .8) + (m.wool || 0) * wool + (m.cold || 0) * (.1 + n2 * .1) + (m.hot || 0) * 1.02;
      return [v, v];
    };
    return mesh(shapes, [-.62, .28, -.3], [.62, 1.56, .62], .0205, paint);
  }

  /* ---- what is warm and does not play ---- */
  const THINGS = {
    /* a kettle on embers, one metre in front of whoever sits there */
    kettle() {
      const s = [ball("iron", .03, [0, .52, 0], [.16, .15, .16]), rod("iron", .02, [.13, .54, 0], [.26, .66, 0], .03, .016), ball("lid", .02, [0, .67, 0], [.09, .03, .09]), ball("lid", .01, [0, .715, 0], .02)];
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + .02 * i; s.push(ball("ember", .03, [Math.cos(a) * r, .25 + .02 * (i % 3), Math.sin(a) * r], .06 + .01 * (i % 3))); }
      for (let i = 0; i < 6; i++) { const a = -1.4 + i * .56; s.push(rod("lid", .008, [Math.cos(a + 1.57) * .15, .68 + .11 * Math.sin((i / 6) * Math.PI), 0], [Math.cos(a + 2.13) * .15, .68 + .11 * Math.sin(((i + 1) / 6) * Math.PI), 0], .009)); }
      return mesh(s, [-.32, .1, -.32], [.36, .86, .32], .0165, (x, y, z, near) => { const m = parts(near, x, y, z, .005), n = noise(x * 16, y * 16, z * 16) - .5, v = (m.iron || 0) * (.86 - (y - .42) * .5 + n * .1) + (m.lid || 0) * (.5 + n * .2) + (m.ember || 0) * (.96 + n * .3); return [v, v]; });
    },
    cow() {
      const s = [ball("hide", .2, [0, .85, 0], [.62, .34, .31]), ball("hide", .2, [-.42, .95, 0], [.3, .3, .27]), rod("hide", .15, [-.6, 1.02, .05], [-.88, 1.12, .16], .18, .13), rod("hide", .08, [-.9, 1.16, .17], [-1.12, .98, .28], .12, .085), ball("nose", .05, [-1.15, .95, .3], .075),
        rod("horn", .02, [-.86, 1.27, .1], [-.8, 1.42, .06], .025, .01), rod("horn", .02, [-.93, 1.27, .26], [-.92, 1.42, .32], .025, .01), ball("hide", .03, [-.78, 1.2, .3], [.1, .04, .05]), rod("hide", .03, [.62, 1, 0], [.72, .55, .02], .025, .02)];
      for (const [x, z] of [[-.42, .16], [-.4, -.14], [.42, .16], [.44, -.14]]) s.push(rod("hide", .12, [x, .72, z], [x, .15, z], .1, .055));
      return mesh(s, [-1.32, .1, -.42], [.86, 1.5, .46], .033, (x, y, z, near) => { const m = parts(near, x, y, z, .01), n = noise(x * 4, y * 4, z * 4) - .5, n2 = noise(x * 13, y * 13, z * 13) - .5, patch = noise(x * 2.6 + 4, y * 2.6, z * 2.6) > .52 ? .17 : 0, v = (m.hide || 0) * (.46 + patch + n * .26 + n2 * .12 + .18 * blob(x, y, -.96, 1.12, .12, .1) + .22 * blob(x, y, .2, .6, .22, .12)) + (m.nose || 0) * .1 + (m.horn || 0) * .14; return [v, v]; });
    },
    stone() {
      const s = [ball("s", .2, [0, .5, 0], [.52, .36, .4]), ball("s", .2, [.3, .4, .1], [.38, .28, .3]), ball("s", .2, [-.34, .38, .12], [.3, .24, .28])];
      return mesh(s, [-.75, .05, -.5], [.8, .95, .55], .03, (x, y, z, near, up) => { const n = noise(x * 5, y * 5, z * 5) - .5, n2 = noise(x * 15, y * 15, z * 15) - .5, v = .28 + .34 * smooth(.35, .85, y) + n * .2 + n2 * .1; return [v, v]; });
    },
  };

  const LOOKS = {
    osk: { wide: 1.06, long: 1.02, nose: 1.05, neck: 1.2, hair: "short", hot: true, build: 1.28, bare: true, strap: true, cloth: .4, seed: 3 },
    hanne: { wide: .94, long: .96, nose: .9, neck: .86, hair: "cap", build: .95, sleeves: true, cloth: .38, seed: 11 },
    tibor: { wide: 1.02, long: 1, nose: 1.1, neck: 1.05, hair: "none", beard: 1, build: 1.16, belly: .05, apron: true, cloth: .46, seed: 23 },
    sedge: { wide: .92, long: .92, nose: 1.12, neck: .8, hair: "scarf", build: .88, sleeves: true, shawl: true, cloth: .36, seed: 37 },
  };
  const POSES = {
    peep: { arms: [[[-.36, 1.08, .06], [-.3, 1.3, .2]], [[.32, 1.02, .02], [.28, .78, .1]]] },
    sit: { sit: true, arms: [[[-.29, 1.03, .1], [-.13, .86, .33]], [[.29, 1.03, .1], [.13, .86, .33]]] },
    table: { sit: true, arms: [[[-.33, 1.04, .1], [-.14, .98, .34]], [[.33, 1.04, .1], [.1, 1, .33]]], mug: [-.01, .97, .4] },
    stand: { arms: [[[-.38, 1.06, .02], [-.3, .84, .2]], [[.38, 1.06, .02], [.1, .98, .26]]], mug: [.02, .95, .31] },
    wave: { arms: [[[-.36, 1.05, .02], [-.28, .8, .14]], [[.42, 1.22, .06], [.47, 1.48, .14]]] },
  };
  const made = {};
  const get = (key, make) => made[key] || (made[key] = make());
  const headOf = (who) => get("head " + who, () => head(LOOKS[who]));
  const bodyOf = (who, pose) => get("body " + who + " " + pose, () => body(LOOKS[who], POSES[pose]));
  const thing = (name) => get("thing " + name, THINGS[name]);
  const api = { headOf, bodyOf, thing, noise, hash, smooth, clamp, mix, LOOKS, POSES, THINGS };
  if (typeof module === "object") module.exports = api; else root.PEOPLE = api;
})(typeof window === "object" ? window : globalThis);
