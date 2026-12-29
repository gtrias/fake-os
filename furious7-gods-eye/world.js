/* SKYGLASS — the places the cameras look at. Streets, a car deck and a square of an invented town, built from boxes and
   lit by lamps. No camera, no photograph and no map of a real place is used. Units are metres. */
"use strict";
(function (part) { const root = typeof window === "undefined" ? globalThis : window; (root.PARTS ??= []).push(part); part(root); })(function (root) {
  const R = root.RASTER ?? require("./raster.js"), { Raster, lookAt, shadow, sheet, noise, random, clamp, smooth, unit } = R;

  /* materials: a brightness, e light of its own, s shine, t texture */
  const MAT = { road: { a: .17, t: 1 }, paint: { a: .72, t: 2 }, kerb: { a: .30, t: 1 }, dark: { a: .07 }, metal: { a: .22, s: .3 }, body: { a: .035, s: .9 }, white: { a: .62, s: .5 }, grey: { a: .24, s: .6 }, glass: { a: .012, s: .45 }, lamp: { a: 0, e: 2.4 }, glow: { a: 0, e: 1 },
    wall: { a: .30, t: 3 }, windows: { a: .10, t: 4 }, leaf: { a: .055, t: 5 }, cloth: { a: .10 }, light: { a: .55 }, skin: { a: .42 }, roof: { a: .20, t: 6 }, tyre: { a: .02 }, tail: { a: .1, e: .7 }, deck: { a: .13, t: 7 }, town: { a: .10, t: 8 }, slab: { a: .22, t: 1 }, roofA: { a: .62, t: 9 }, roofB: { a: .42, t: 9 }, roofC: { a: .30, t: 9 }, roofD: { a: .18, t: 9 }, band: { a: .12 }, pale: { a: .42, t: 1 } };
  const NAMES = Object.keys(MAT), TABLE = [null, ...NAMES.map((n) => MAT[n])], ID = (n) => NAMES.indexOf(n) + 1;

  class Place {
    constructor() { this.m = []; }
    mesh(P, N, U, I, mat, more) { this.m.push({ P: Float32Array.from(P), N: Float32Array.from(N), U: Float32Array.from(U), I, mat: ID(mat), both: true, ...more }); return this; }
    quad(a, b, c, d, mat, more) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = unit(R.cross(u, v)), lu = Math.hypot(...u), lv = Math.hypot(...v);
      if (n[1] < 0 && Math.abs(n[1]) > .5) n.forEach((x, i) => { n[i] = -x; });
      return this.mesh([...a, ...b, ...c, ...d], [...n, ...n, ...n, ...n], [0, 0, lu, 0, lu, lv, 0, lv], [0, 1, 2, 0, 2, 3], mat, more);
    }
    floor(x0, z0, x1, z1, mat, y = 0, more) { return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], mat, { noShadow: true, ...more }); }
    /* a box on the ground, turned by `turn` */
    box(x, z, w, d, h, mat, { y = 0, turn = 0, top = mat } = {}) {
      const c = Math.cos(turn), s = Math.sin(turn), at = (u, v, k) => [x + u * c - v * s, y + k, z + u * s + v * c], a = w / 2, b = d / 2;
      const P = [], N = [], U = [], I = [], side = (p, q, n) => { const o = P.length / 3, l = Math.hypot(q[0] - p[0], q[1] - p[1]); P.push(...at(p[0], p[1], 0), ...at(q[0], q[1], 0), ...at(q[0], q[1], h), ...at(p[0], p[1], h)); for (let i = 0; i < 4; i++) N.push(n[0] * c - n[1] * s, 0, n[0] * s + n[1] * c); U.push(0, 0, l, 0, l, h, 0, h); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      side([-a, -b], [a, -b], [0, -1]); side([a, -b], [a, b], [1, 0]); side([a, b], [-a, b], [0, 1]); side([-a, b], [-a, -b], [-1, 0]); this.mesh(P, N, U, I, mat);
      return this.quad(at(-a, -b, h), at(a, -b, h), at(a, b, h), at(-a, b, h), top);
    }
    rod(a, b, r, mat, sides = 8) {
      const f = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = unit(R.cross(f, Math.abs(f[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = R.cross(f, u), P = [], N = [], U = [], I = [];
      for (let i = 0; i <= sides; i++) { const t = i / sides * 2 * Math.PI, n = [0, 1, 2].map((k) => u[k] * Math.cos(t) + v[k] * Math.sin(t)); for (const e of [a, b]) { P.push(e[0] + n[0] * r, e[1] + n[1] * r, e[2] + n[2] * r); N.push(...n); U.push(0, 0); } if (i < sides) { const o = i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
      return this.mesh(P, N, U, I, mat);
    }
    ball(x, y, z, r, mat, flat = 1, n = 10) {
      const m = sheet(n, n * 2 + 1, (i, j) => { const t = i / (n - 1) * Math.PI, f = j / (n * 2) * 2 * Math.PI; return [x + r * Math.sin(t) * Math.sin(f), y + r * Math.cos(t) * flat, z + r * Math.sin(t) * Math.cos(f)]; }, ID(mat), true);
      this.m.push({ ...m, both: true }); return this;
    }
    /* a vehicle that looks along +z before it is turned. kind: car, van, tram */
    vehicle(x, z, turn, { kind = "car", paint = "body", lights = true } = {}) {
      const c = Math.cos(turn), s = Math.sin(turn), at = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c];
      const S = { car: { l: 4.3, w: .88, hood: [.62, .80, .92, .96, .97, .95, .90, .70], cab: [.27, .93], top: 1.42, lean: [.30, .16] }, van: { l: 5.0, w: .98, hood: [.70, .95, 1.08, 1.12, 1.12, 1.12, 1.10, 1.02], cab: [.17, .99], top: 2.25, lean: [.17, .03] }, tram: { l: 13, w: 1.2, hood: [1.0, 1.2, 1.25, 1.25, 1.25, 1.25, 1.2, 1.0], cab: [.005, .995], top: 3.1, lean: [.05, .05] } }[kind];
      const hood = (u) => { const k = clamp(u) * (S.hood.length - 1), i = Math.min(S.hood.length - 2, Math.floor(k)); return S.hood[i] + (S.hood[i + 1] - S.hood[i]) * (k - i); };
      const loft = (rows, f, mat) => { const m = sheet(rows, 25, (i, j) => { const t = j / 24 * 2 * Math.PI, q = f(i / (rows - 1)), cs = Math.cos(t), sn = Math.sin(t), e = 2 / 5; return at(Math.sign(cs) * Math.pow(Math.abs(cs), e) * q.w, q.y + Math.sign(sn) * Math.pow(Math.abs(sn), e) * q.h, q.z); }, ID(mat), true); this.m.push({ ...m, both: true }); };
      loft(22, (u) => { const end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 14)), .5), top = hood(u); return { w: S.w * (.55 + .45 * end) * (1 - .06 * Math.pow(Math.abs(u * 2 - 1), 3)), y: (top + .28) / 2, h: (top - .28) / 2 * (.35 + .65 * end), z: S.l * (.5 - u) }; }, paint);
      const cab = (k, mat, drop) => loft(16, (u) => { const [a, b] = S.cab, z = S.l * (.5 - (a + (b - a) * u)), rise = Math.min(1, u / S.lean[0], (1 - u) / S.lean[1]), low = .8, top = low + (S.top - drop - low) * Math.pow(Math.max(0, rise), .7); return { w: S.w * k * (1 - .12 * rise), y: (top + low) / 2, h: Math.max(.01, (top - low) / 2), z }; }, mat);
      cab(.93, "glass", .06); if (kind === "car") loft(8, (u) => ({ w: S.w * .72 * Math.min(1, .6 + Math.sin(u * Math.PI)), y: S.top - .03, h: .035, z: S.l * (.5 - (.47 + .30 * u)) }), paint);
      if (kind === "van") { loft(8, (u) => ({ w: S.w * .97, y: 1.45, h: .83, z: S.l * (.5 - (.40 + .59 * u)) }), paint); loft(6, (u) => ({ w: S.w * .84, y: S.top - .02, h: .05, z: S.l * (.5 - (.24 + .2 * u)) }), paint); }
      if (kind === "tram") { loft(8, (u) => ({ w: S.w * .98, y: 2.95, h: .22, z: S.l * (.5 - (.01 + .98 * u)) }), paint); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const a = at(k * S.w * .985, 1.45, S.l * (.42 - i * .155)), b = at(k * S.w * .985, 1.45, S.l * (.42 - i * .155 - .12)); this.quad(a, b, [b[0], 2.5, b[2]], [a[0], 2.5, a[2]], "glow"); } }
      for (const u of [-1, 1]) {
        for (const v of [.31, -.30]) { this.rod(at(u * (S.w - .2), .33, S.l * v), at(u * (S.w + .01), .33, S.l * v), .34, "tyre", 12); this.ball(...at(u * (S.w - .02), .33, S.l * v), .17, "metal", 1, 6); }
        if (kind === "car") this.rod(at(u * S.w * .97, hood(.4) - .07, S.l * .30), at(u * S.w * .97, hood(.7) - .07, -S.l * .40), .022, "light", 5);
        if (lights) this.ball(...at(u * S.w * .70, hood(.05) * .80, S.l * .488), .19, "lamp", .8, 7);
        this.ball(...at(u * S.w * .78, .80, -S.l * .49), .10, "tail", .6, 6);
      }
      return this;
    }
    /* somebody, seen from far away: a coat, a head */
    person(x, z, turn = 0, { coat = "cloth", tall = 1.62, step = .25, bag = false } = {}) {
      const k = tall / 1.62, c = Math.cos(turn), s = Math.sin(turn), at = (u, y, v) => [x + (u * c + v * s) * k, y * k, z + (-u * s + v * c) * k];
      for (const u of [-1, 1]) this.rod(at(u * .09, .05, u * step), at(u * .07, .72, 0), .065, "dark", 6);
      const m = sheet(12, 13, (i, j) => { const t = i / 11, f = j / 12 * 2 * Math.PI, w = .13 + .12 * Math.sin(Math.PI * Math.min(1, t * 1.35 + .12)) + (t > .7 ? .04 * (t - .7) : 0); return at(w * Math.sin(f) * 1.2, 1.38 - t * .85, w * Math.cos(f) * .8); }, ID(coat), true); this.m.push({ ...m, both: true });
      for (const u of [-1, 1]) this.rod(at(u * .24, 1.28, 0), at(u * .27, .78, u * -step * .7), .05, coat, 6);
      const h = at(0, 1.52, .02); this.ball(h[0], h[1], h[2], .115 * k, "skin", 1.2, 8); this.ball(h[0] - s * .03, h[1] + .05 * k, h[2] - c * .03, .125 * k, coat === "light" ? "grey" : "dark", 1, 8);
      if (bag) { const b = at(.32, .62, 0); this.box(b[0], b[2], .1, .3, .32, "band", { y: b[1], turn }); }
      return this;
    }
    zebra(x, z, w, d, n, along) { for (let i = 0; i < n; i++) { const a = -w / 2 + (i + .25) * w / n; if (along) this.floor(x - d / 2, z + a, x + d / 2, z + a + w / n * .5, "paint", .01); else this.floor(x + a, z - d / 2, x + a + w / n * .5, z + d / 2, "paint", .01); } return this; }
    line(x0, z0, x1, z1, w, dash = 0) { const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, step = dash || l; for (let t = 0; t < l; t += step * 2) { const e = Math.min(l, t + step), p = [-uz * w / 2, ux * w / 2]; this.quad([x0 + ux * t + p[0], .012, z0 + uz * t + p[1]], [x0 + ux * e + p[0], .012, z0 + uz * e + p[1]], [x0 + ux * e - p[0], .012, z0 + uz * e - p[1]], [x0 + ux * t - p[0], .012, z0 + uz * t - p[1]], "paint", { noShadow: true }); } return this; }
    mast(x, z, turn, h = 7, arm = 4) { const c = Math.cos(turn), s = Math.sin(turn); this.rod([x, 0, z], [x, h, z], .10, "metal"); if (arm) { this.rod([x, h - .2, z], [x + arm * c, h + .3, z + arm * s], .06, "metal", 6); this.box(x + arm * c, z + arm * s, .7, .3, .14, "metal", { y: h + .2, turn }); this.quad([x + arm * c - .3, h + .18, z + arm * s - .14], [x + arm * c + .3, h + .18, z + arm * s - .14], [x + arm * c + .3, h + .18, z + arm * s + .14], [x + arm * c - .3, h + .18, z + arm * s + .14], "lamp"); } return this; }
    signal(x, z, turn, h = 5) { this.rod([x, 0, z], [x, h, z], .09, "metal"); const c = Math.cos(turn), s = Math.sin(turn); this.box(x + c * .3, z + s * .3, .34, .3, .95, "dark", { y: h - 1.2, turn }); return this; }
    tree(x, z, r, h, seed) { const rnd = random(seed); this.rod([x, 0, z], [x, h, z], .14, "dark", 6); for (let i = 0; i < 5; i++) this.ball(x + (rnd() - .5) * r * 1.4, h + (rnd() - .3) * r, z + (rnd() - .5) * r * 1.4, r * (.5 + rnd() * .4), "leaf", .85, 7); return this; }
  }

  /* light on a place. o: from, to, focal (× height), sun direction, key, sky, lamps [x, y, z, power], fog */
  function shoot(place, w, h, o) {
    const cam = lookAt(o.from, o.to, h * o.focal, 0, o.up), G = new Raster(w, h); for (const m of place.m) G.add(m, cam);
    const L = unit(o.sun || [.4, .8, .3]), lit = o.key ? shadow(place.m, L, o.mid || o.to, o.reach || 22, 320) : null, V = o.from, out = new Float32Array(w * h), A = G.a, seed = o.seed || 1, lamps = o.lamps || [], sky = o.sky ?? .16, key = o.key || 0, fog = o.fog ?? .012, air = o.air ?? .06;
    for (let p = 0; p < w * h; p++) {
      if (!G.z[p]) { const y = (p / w | 0) / h; out[p] = (o.high ?? .05) * (1 - y) + air * y; continue; }
      const j = p * 8, x = A[j], y = A[j + 1], z = A[j + 2], M = TABLE[G.m[p]]; let nx = A[j + 3], ny = A[j + 4], nz = A[j + 5]; const u = A[j + 6], v = A[j + 7];
      let vx = V[0] - x, vy = V[1] - y, vz = V[2] - z; const d = Math.hypot(vx, vy, vz); vx /= d; vy /= d; vz /= d; if (nx * vx + ny * vy + nz * vz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      let a = M.a, e = M.e || 0;
      if (M.t === 1) a *= .62 + .55 * noise(x * .55, z * .55, seed) + .35 * noise(x * 2.7, z * 2.7, seed + 1) * (d < 30 ? 1 : .5) - .1;
      else if (M.t === 2) a *= .72 + .42 * noise(x * 3, z * 3, seed + 2);
      else if (M.t === 3) a *= (.75 + .4 * noise(u * .8, v * 2.2, seed + 3)) * (v % 3 < .12 ? .6 : 1);
      else if (M.t === 4) { const i = Math.floor(u / 1.9), k = Math.floor(v / 3.1), fu = u / 1.9 - i, fv = v / 3.1 - k; if (fu > .2 && fu < .82 && fv > .28 && fv < .8) { const on = R.hash(i + Math.round(x * .07) * 13, k, seed + 5); e = on > .72 ? .32 + .5 * (on - .72) * 3 : .01; a = .03; } }
      else if (M.t === 5) { a *= .5 + 1.1 * noise(x * 3 + y, z * 3 + y * 2, seed); nx += (noise(x * 5, y * 5 + z * 4, 7) - .5) * 1.4; ny += noise(z * 5, y * 5 + x * 4, 8) - .4; }
      else if (M.t === 6) a *= .6 + .5 * noise(x * .7, z * .7, seed) + ((Math.floor(u / 1.6) + Math.floor(v / 1.6)) % 7 ? 0 : .25);
      else if (M.t === 7) a *= .8 + .4 * noise(x * 1.2, z * 1.2, seed) + (Math.abs(u % 1.2) < .05 || Math.abs(v % 2.4) < .05 ? -.25 : 0);
      else if (M.t === 8) { if (o.sea(x, z)) a = .025 + .03 * noise(x * .1, z * .25, seed); else a *= .8 + .5 * noise(x * .06, z * .06, seed); }
      else if (M.t === 9) { const q = Math.hypot(u % 26 - 13, v % 22 - 11); a *= .72 + .4 * noise(x * .09, z * .09, seed) + .22 * noise(x * .5, z * .5, seed + 1) - (u < 1.6 || v < 1.6 ? .35 : 0) - (q < 3 && R.hash(u / 26 | 0, v / 22 | 0, seed) > .6 ? .25 : 0); }
      let l = sky * (.55 + .45 * ny), sp = 0;
      if (key) { const nl = nx * L[0] + ny * L[1] + nz * L[2]; if (nl > 0) { const s = lit(x, y, z, .06 + .12 * (1 - nl)); l += key * nl * s; if (M.s) { const hx = L[0] + vx, hy = L[1] + vy, hz = L[2] + vz, q = (nx * hx + ny * hy + nz * hz) / Math.hypot(hx, hy, hz); sp += key * s * Math.pow(Math.max(0, q), 40) * M.s; } } }
      for (const [lx, ly, lz, pw] of lamps) { let ax = lx - x, ay = ly - y, az = lz - z; const q = ax * ax + ay * ay + az * az, r = Math.sqrt(q); ax /= r; ay /= r; az /= r; const nl = nx * ax + ny * ay + nz * az; if (nl > 0) l += pw * nl / (1 + q * .045); if (M.s) { const hx = ax + vx, hy = ay + vy, hz = az + vz, k = (nx * hx + ny * hy + nz * hz) / Math.hypot(hx, hy, hz); sp += pw * Math.pow(Math.max(0, k), 60) * M.s * .6 / (1 + q * .01); } }
      if (M.s) { const f = Math.pow(1 - Math.max(0, nx * vx + ny * vy + nz * vz), 3); sp += (.05 + .35 * f) * M.s * (.3 + Math.max(0, ny)) * (sky + .25 * key) * 1.6; }
      const f = 1 - Math.exp(-d * fog); out[p] = (a * l + e + sp) * (1 - f) + air * f;
    }
    return { w, h, l: out, cam, place };
  }

  /* what a cheap camera does: blur, light that runs over, movement sideways, noise */
  function lens(shot, { blur = .8, bloom = .5, move = 0, grain = .03, seed = 3 } = {}) {
    const { w, h } = shot; let a = shot.l;
    const box = (src, r, across) => { r = Math.round(r); if (r < 1) return src; const out = new Float32Array(w * h), n = across ? w : h, m = across ? h : w, st = across ? 1 : w, ln = across ? w : 1, k = 1 / (2 * r + 1); for (let j = 0; j < m; j++) { let s = 0; const o = j * ln; for (let i = -r; i <= r; i++) s += src[o + clamp(i, 0, n - 1) * st]; for (let i = 0; i < n; i++) { out[o + i * st] = s * k; s += src[o + Math.min(n - 1, i + r + 1) * st] - src[o + Math.max(0, i - r) * st]; } } return out; };
    if (move) a = box(box(a, move, true), move * .5, true);
    if (blur) { const b = box(box(a, Math.max(1, blur), true), Math.max(1, blur), false), k = Math.min(1, blur); const c = new Float32Array(w * h); for (let i = 0; i < c.length; i++) c[i] = a[i] + (b[i] - a[i]) * k; a = c; }
    if (bloom) { const b = new Float32Array(w * h); for (let i = 0; i < b.length; i++) b[i] = Math.max(0, a[i] - .75); const r = Math.max(2, h * .018), c = box(box(box(box(b, r, true), r, false), r, true), r, false), q = new Float32Array(w * h); for (let i = 0; i < q.length; i++) q[i] = a[i] + c[i] * bloom * 2.2; a = q; }
    if (grain) { const rnd = random(seed), q = new Float32Array(w * h); for (let i = 0; i < q.length; i++) q[i] = Math.max(0, a[i] + (rnd() - .5) * grain * (1 + a[i])); a = q; }
    return { ...shot, l: a };
  }

  /* ---- the places ---- */
  const PLACES = {
    /* a crossing at night from a high mast */
    crossing(w, h, { seed = 1, kind = "car", paint = "body", at = [1.5, 6], turn = .1, cam = 0 } = {}) {
      const p = new Place(), rnd = random(seed);
      p.floor(-80, -90, 80, 40, "road"); p.floor(-80, -90, -8, -7, "kerb", .12); p.floor(9, -90, 80, -7, "kerb", .12); p.floor(-80, 15, 80, 40, "leaf", .1);
      p.line(-.5, -8, -.5, -70, .16, 2.4); p.line(-80, 4, 80, 4, .16); p.line(-80, 4.5, 80, 4.5, .16); p.line(-4, -9, -4, -70, .12); p.line(-7.6, -7, -7.6, -80, .14); p.line(8.6, -7, 8.6, -80, .14);
      p.zebra(.5, -5.4, 15, 2.6, 13, false); p.zebra(12, 4, 15, 3.2, 12, true); p.line(-12, -3, -12, 14, .4);
      for (let i = 0; i < 9; i++) p.tree(-14 - rnd() * 34, -14 - rnd() * 46, 2.4 + rnd() * 1.6, 4 + rnd() * 3, seed * 7 + i); for (let i = 0; i < 8; i++) p.tree(16 + rnd() * 34, -14 - rnd() * 46, 2.4 + rnd() * 1.6, 4 + rnd() * 3, seed * 9 + i);
      p.box(28, -20, 12, 8, 4, "windows"); p.box(-30, -34, 16, 10, 7, "windows"); p.box(4, -84, 40, 8, 12, "windows");
      p.mast(-9.5, -8, 0, 8, 5); p.mast(10.5, -9, Math.PI, 8, 5); p.mast(-10, -34, 0, 8, 4); p.mast(10, -38, Math.PI, 8, 4); p.rod([15, 0, 9], [15, 7, 9], .09, "metal"); p.rod([-17, 0, -8], [-17, 9, -8], .12, "dark");
      p.box(0, 14.2, 70, .25, .8, "metal", { y: .2 }); for (let i = -10; i < 11; i++) p.box(i * 3.2, 14.4, .2, .2, .9, "dark");
      p.vehicle(at[0], at[1] - 8, turn, { kind, paint }); p.vehicle(-22 - rnd() * 8, 1, Math.PI / 2, { paint: "grey" }); p.vehicle(2.5, -46 - rnd() * 12, 0, {}); p.box(26, -11, 5, 2, 2.4, "pale");
      const c = Math.sin(cam) * 34;
      return shoot(p, w, h, { from: [c + 3, 12.5, 32], to: [c * -.1, .6, -4], focal: 1.32, sky: .20, lamps: [[-4.5, 8, -8, 5], [5.5, 8, -9, 5], [-6, 8, -34, 5], [6, 8, -38, 5], [15, 7, 9, 5], [at[0], 1, at[1] - 3, 1.6]], fog: .007, air: .075, seed, key: .12, sun: [-.5, .8, .4], reach: 30, mid: [0, 0, -4] });
    },
    /* the vehicle, from the mast of the lights */
    close(w, h, { seed = 1, kind = "car", paint = "body", turn = -.18, lamp = -40 } = {}) {
      const p = new Place(); p.floor(-40, -40, 40, 40, "road"); p.zebra(.6, -5.6, 22, 3.6, 10, false); p.line(-7, -5, -9, 30, .16); p.line(6.4, -5, 7.4, 30, .16); p.box(0, -13, 60, 4, .3, "kerb");
      p.vehicle(0, 0, turn, { kind, paint });
      const k = lamp * Math.PI / 180, big = kind === "tram" ? 1.5 : kind === "van" ? 1.12 : 1;
      return shoot(p, w, h, { from: [1.7 * big, 7.0 * big, 12.5 * big], to: [-.15, .35 * big, -.35], focal: 3.05, sky: .26, key: .62, sun: [Math.sin(k), .9, Math.cos(k) * .5], lamps: [[Math.sin(k) * 6, 6, 3, 3], [0, .5, 5.5, 1.4]], fog: .012, air: .14, seed, reach: 9, mid: [0, 0, 0] });
    },
    /* the street from the pavement */
    side(w, h, { seed = 1, kind = "car", paint = "body", x = 0 } = {}) {
      const p = new Place(); p.floor(-60, -6, 60, 30, "road"); p.floor(-60, -9, 60, -6, "pale", .14); p.line(-60, -1.6, 60, -1.6, .13, 3); p.quad([-60, 0, -9], [60, 0, -9], [60, 2.3, -9], [-60, 2.3, -9], "wall"); p.quad([-60, 1.55, -8.97], [60, 1.55, -8.97], [60, 2.05, -8.97], [-60, 2.05, -8.97], "band");
      p.box(-14, -20, 24, 10, 7.5, "windows"); p.box(12, -22, 20, 10, 5.5, "wall"); p.box(32, -18, 14, 10, 10, "windows");
      for (let i = 0; i < 30; i++) { const m = sheet(5, 17, (r, c) => { const t = c / 16 * 2 * Math.PI, q = r / 4 * 2 * Math.PI; return [-18 + i * 1.2 + (.42 + .02 * Math.cos(q)) * Math.cos(t), 2.72 + (.42 + .02 * Math.cos(q)) * Math.sin(t), -9 + .02 * Math.sin(q) + (c / 16) * .5]; }, ID("metal"), true); p.m.push({ ...m, both: true }); }
      p.signal(1.9, -6.4, 2.6, 5.4); p.rod([3.6, 0, -6.6], [3.6, 9, -6.6], .11, "pale"); p.rod([-7.5, 0, -6.6], [-7.5, 9, -6.6], .09, "metal"); p.person(-2.6, -7.3, .4, { coat: "cloth" }); p.person(5.1, -7.4, -.5, { coat: "dark" });
      p.vehicle(x, 1.2, Math.PI / 2, { kind, paint });
      return shoot(p, w, h, { from: [.9, 1.9, 13], to: [.6, 1.5, 0], focal: 2.7, sky: .34, key: .5, sun: [.5, .8, .6], lamps: [[6.8, 7, -4, 5], [-7.5, 7, -4, 4]], fog: .01, air: .10, seed, reach: 16, mid: [0, 0, 0] });
    },
    /* the car deck of the ferry: a low ceiling and strip lights */
    deck(w, h, { seed = 1, view = 0, kind = "car" } = {}) {
      const p = new Place(), rnd = random(seed * 5 + view); p.floor(-40, -60, 40, 30, "deck"); p.floor(-40, -60, 40, 30, "dark", 3.6);
      for (let i = -3; i < 4; i++) for (let k = 0; k < 7; k++) { p.box(i * 8, -k * 8 + 6, .7, .7, 3.6, i % 2 ? "pale" : "wall"); if ((i + k) % 2 === 0) p.box(i * 8 + 3.6, -k * 8 + 4, .5, 4.4, .16, "lamp", { y: 3.2 }); }
      for (let k = 0; k < 8; k++) { p.box(0, -k * 6 + 4, 70, .22, .25, "dark", { y: 3.2 }); }
      for (let i = 0; i < 5; i++) p.line(-14 + i * 3, 8, -10 + i * 3, -2, .16); p.zebra(9, 3, 9, 3.4, 6, false);
      for (let i = 0; i < 9; i++) p.vehicle(-18 + (i % 5) * 9 + rnd() * 2, -14 - Math.floor(i / 5) * 9, rnd() < .5 ? 0 : Math.PI, { paint: rnd() < .4 ? "white" : "body", lights: false });
      const man = [[-4.6, 5.0], [6.4, 2.6], [1.4, 3.4]][view], car = [[-6.6, 7.6, .5], [1.4, 2.6, 1.2], [-3.4, 3.4, .7]][view]; p.vehicle(car[0], car[1], car[2], { kind, lights: view === 1 }); p.person(man[0], man[1], .6, { coat: "cloth" });
      const [from, to] = [[[1, 2.5, 15], [-.6, 1.7, 0]], [[2, 3.1, 11], [2.0, .4, 0]], [[-1.5, 3.0, 12], [-1.0, .8, 0]]][view];
      const shot = shoot(p, w, h, { from, to, focal: 1.12, sky: .22, lamps: [[-4.4, 3.0, 4, 3], [3.6, 3.0, 4, 3.4], [-4.4, 3.2, -12, 3], [11.6, 3.2, -4, 3], [-12, 3.2, -4, 3]], fog: .016, air: .06, seed }); shot.who = [man[0], 1.35, man[1]]; return shot;
    },
    /* a square from above, in the morning */
    above(w, h, { seed = 4, who = [5.0, -.6], kind = "van", mid = [3.1, -2.4] } = {}) {
      const p = new Place(), rnd = random(seed); p.floor(-60, -60, 60, 60, "road");
      /* the pavement of the corner: a quarter circle and its edge */
      const cx = 13.6, cz = -2, r = 7.3, fan = (r1, y, mat) => { const P = [cx, y, cz], N = [0, 1, 0], U = [0, 0], I = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * 2 * Math.PI; P.push(cx + r1 * Math.cos(t), y, cz + r1 * Math.sin(t)); N.push(0, 1, 0); U.push(0, 0); if (i) I.push(0, i, i + 1); } p.mesh(P, N, U, I, mat, { noShadow: true }); };
      for (const [e, y, mat] of [[0, .10, "light"], [.35, .12, "pale"]]) { fan(r - e, y, mat); p.quad([cx - r + e, y, cz], [cx, y, cz], [cx + 7, y, -40], [cx - r + e + 7, y, -40], mat, { noShadow: true }); p.quad([cx, y, cz + r - e], [50, y, cz + r - e + 9], [50, y, -40], [cx, y, cz], mat, { noShadow: true }); }
      p.box(24.4, -11.6, 20, 9, 5.2, "windows", { turn: .16, top: "light" }); p.box(23.6, -6.7, 19, 1.7, 2.5, "white", { turn: .16 });
      const T = .75, at = (u, v) => [u * Math.cos(T) + v * Math.sin(T), -u * Math.sin(T) + v * Math.cos(T)];               // the street runs up to the right
      { const [x, z] = at(-6, -21.5); p.box(x, z, 70, 20, 5.4, "windows", { turn: -T, top: "roof" }); for (let i = 0; i < 17; i++) { const a = at(-34 + i * 3.4, -30), b = at(-34 + i * 3.4, -11); p.rod([a[0], 5.9, a[1]], [b[0], 5.9, b[1]], .12, "pale", 5); } for (let i = 0; i < 5; i++) { const a = at(-36, -29 + i * 4.2), b = at(22, -29 + i * 4.2); p.rod([a[0], 5.9, a[1]], [b[0], 5.9, b[1]], .12, "pale", 5); } }
      { const [x, z] = at(-6, -9.8); p.box(x, z, 74, 2.6, .14, "pale", { turn: -T }); } { const [x, z] = at(4.4, -6.6); p.box(x, z, 3.4, 5.2, .15, "pale", { turn: -T }); }
      for (let i = 0; i < 9; i++) { const [x, z] = at(-19 + i * 3.7, -5.6 + (rnd() - .5) * .5); if (i !== 6) p.vehicle(x, z, 1.02 + (rnd() < .5 ? 0 : Math.PI) + (rnd() - .5) * .08, { paint: ["body", "grey", "white", "body", "white", "body", "body", "white", "white"][i], lights: false }); }
      for (let i = 0; i < 6; i++) { const a = at(-16 + i * 6, 1.2), b = at(-13.4 + i * 6, 1.2); p.line(a[0], a[1], b[0], b[1], .14); } p.line(2, 6.4, 18, 14.5, .12); p.line(2.2, 6.0, 18.2, 14.1, .12); p.line(7.5, 6.5, -3, 13, .35);
      p.vehicle(mid[0], mid[1], .18, { kind, paint: "body", lights: false }); p.person(who[0], who[1], .5, { coat: "light", bag: true });
      p.person(-3.6, .6, 2.4, { coat: "light" }); p.person(10.7, -6.1, 1, { coat: "light" }); p.person(11.7, -5.9, 1.2, { coat: "light" }); p.box(-2.2, 9.4, 2.4, 1.5, 1.2, "metal", { turn: -.5, top: "light" }); p.box(-4.6, 10.8, 2.4, 1.5, 1.2, "metal", { turn: -.5, top: "light" }); p.rod([7.6, 0, -3.0], [7.6, 2.3, -3.0], .05, "metal"); p.ball(7.6, 2.3, -3, .34, "dark", .3); p.rod([17, 0, 3.4], [19.8, 12, -8], .16, "light"); p.vehicle(20, 1.5, .2, { paint: "body", lights: false });
      return shoot(p, w, h, { from: [1.5, 30, 14], to: [1.5, 0, 1.2], focal: 1.86, sky: .15, key: 1.15, sun: [.62, .62, -.36], fog: .002, air: .3, seed, reach: 34, mid: [0, 0, 0] });
    },
    /* the town of Port Ellery from very high. One unit is one point of the 1440 × 600 screen, so the route lies on its streets */
    town(w, h, { seed = 6 } = {}) {
      const p = new Place(), rnd = random(seed), A = [Math.cos(TOWN.turn), Math.sin(TOWN.turn)], B = TOWN.down, at = (u, v) => [TOWN.corner[0] - 720 + A[0] * u + B[0] * v, TOWN.corner[1] - 300 + A[1] * u + B[1] * v];
      p.floor(-900, -500, 900, 500, "town"); const du = TOWN.du, dv = TOWN.dv, turn = TOWN.turn, sea = (x, z) => x > 520 + 60 * Math.sin(z * .012) + 30 * Math.sin(z * .031);
      for (let i = -4; i < 7; i++) for (let j = -4; j < 5; j++) {
        const kind = R.hash(i, j, seed), q = 34, bw = du - q, bd = dv - q, mid = at((i + .5) * du, (j + .5) * dv); if (sea(mid[0], mid[1])) continue;
        const ground = at((i + .5) * du, (j + .5) * dv); p.box(ground[0], ground[1], bw + 10, bd + 10, .4, "slab", { turn });
        if (kind < .13) { for (let k = 0; k < 26; k++) { const t = at(i * du + q / 2 + rnd() * bw, j * dv + q / 2 + rnd() * bd); p.ball(t[0], 4, t[1], 4 + rnd() * 5, "leaf", .8, 6); } continue; }
        if (kind < .22) { for (let k = 0; k < 40; k++) { const c = at(i * du + q / 2 + 8 + (k % 10) * (bw - 10) / 10, j * dv + q / 2 + 10 + Math.floor(k / 10) * (bd - 16) / 4); if (rnd() < .7) p.box(c[0], c[1], 5, 10, 3, rnd() < .5 ? "white" : "grey", { turn }); } continue; }
        const nu = 2 + Math.floor(rnd() * 3), nv = 1 + Math.floor(rnd() * 2);
        for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
          const cw = bw / nu, cd = bd / nv, c = at(i * du + q / 2 + (a + .5) * cw, j * dv + q / 2 + (b + .5) * cd), hh = 6 + rnd() * rnd() * 52, tone = ["roofA", "roofB", "roofC", "roofD"][Math.floor(rnd() * 4)], ww = cw * (.72 + rnd() * .22), dd = cd * (.72 + rnd() * .22);
          p.box(c[0], c[1], ww, dd, hh, "slab", { turn, top: tone }); const deco = 2 + Math.floor(rnd() * 5);
          if (rnd() < .45) { p.box(c[0], c[1], ww * .62, dd * .55, hh + 4 + rnd() * 8, "slab", { turn, top: rnd() < .5 ? "roofA" : "roofC" }); }
          for (let k = 0; k < deco; k++) { const x = (rnd() - .5) * ww * .8, z = (rnd() - .5) * dd * .8; p.box(c[0] + x * A[0] - z * A[1], c[1] + x * A[1] + z * A[0], 3 + rnd() * 10, 3 + rnd() * 8, 2.5 + rnd() * 3, "slab", { y: hh, turn, top: rnd() < .5 ? "roofB" : "roofA" }); }
        }
        for (let k = 0; k < 5; k++) { const t = at(i * du + q / 2 + rnd() * bw, j * dv + q / 2 - 5); p.ball(t[0], 3, t[1], 3 + rnd() * 2, "leaf", .8, 5); }
      }
      for (let k = 0; k < 170; k++) { const along = rnd() < .5, a = Math.round(rnd() * 9 - 4), o = rnd() < .5 ? -5 : 5, c = along ? at(rnd() * 1500 - 500, a * dv + o) : at(a * du + o, rnd() * 900 - 450); if (!sea(c[0], c[1])) p.box(c[0], c[1], along ? 9 : 4.5, along ? 4.5 : 9, 3, rnd() < .5 ? "white" : "tyre", { turn }); }
      const G = shoot(p, w, h, { from: [0, 1500, .1], to: [0, 0, 0], up: [0, 0, -1], focal: 1500 / 600, sky: .34, key: .95, sun: [-.62, .66, -.30], fog: 0, air: .02, seed, reach: 860, mid: [0, 0, 0], sea });
      return G;
    },
  };
  /* the streets: measured on the frame are the corner, the two directions and the first two stretches of the red line */
  const TOWN = { corner: [276, 343], turn: Math.atan2(261 - 343, 640 - 276), down: [.2538, .9673], du: 205, dv: 135 };
  TOWN.at = (u, v) => [TOWN.corner[0] + Math.cos(TOWN.turn) * u * TOWN.du + TOWN.down[0] * v * TOWN.dv, TOWN.corner[1] + Math.sin(TOWN.turn) * u * TOWN.du + TOWN.down[1] * v * TOWN.dv];

  /* a world of dots. turn in radians; dark: 0 … 1, how many of the lights are out */
  function globe(size, { turn = 0, seed = 12, dark = 0 } = {}) {
    const L = new Float32Array(size * size), C = new Float32Array(size * size), r = size * .47, c = size / 2, tilt = .38, ct = Math.cos(tilt), st = Math.sin(tilt);
    const put = (x, y, v, land) => { const i = x | 0, j = y | 0; if (i < 0 || j < 0 || i >= size || j >= size) return; const o = j * size + i; L[o] = Math.max(L[o], v); if (land) C[o] = 1; };
    const fbm = (x, y, z) => { let v = 0, a = .5; for (let k = 0; k < 5; k++) { v += a * (noise(x + 9.1 * k, y + z * 1.7, seed + k) * .5 + noise(z + 4.3 * k, y - x * 1.3, seed + 7 + k) * .5); x *= 2; y *= 2; z *= 2; a *= .5; } return v; };
    const rows = Math.round(size * .40);
    for (let i = 1; i < rows; i++) {
      const la = i / rows * Math.PI, sy = Math.cos(la), cr = Math.sin(la), n = Math.max(6, Math.round(cr * rows * 2.5));
      for (let k = 0; k < n; k++) {
        const lo = k / n * 2 * Math.PI, X = cr * Math.sin(lo + turn), Z0 = cr * Math.cos(lo + turn), Y = sy * ct + Z0 * -st, Z = Z0 * ct + sy * st; if (Z < -.05) continue;
        const px = cr * Math.sin(lo), pz = cr * Math.cos(lo), f = fbm(px * 1.35 + 5, sy * 1.35 + 5, pz * 1.35 + 5), land = f > .505, rim = Math.pow(1 - Math.max(0, Z), 2.2), h = R.hash(i, k, seed); if (h < dark) continue;
        const side = clamp(.55 + X * .45 + Y * .35); const cloud = noise(px * 4 + 3, pz * 4 + sy * 5, 5), stripe = noise(3, sy * 38, 6); let v = land ? .40 + .42 * h + .5 * rim * side : (h > .30 ? .06 + .34 * cloud * cloud + (stripe > .62 ? .16 * h : 0) : 0) + rim * .75 * side * h; if (land && f < .515) v += .25;
        const out = rim > .55 && h > .8 ? 1 + (h - .8) * .12 : 1; put(c + X * r * out, c - Y * r * out, v, land);
      }
    }
    return { size, l: L, land: C, at: (lat, lon) => { const cr = Math.cos(lat), X = cr * Math.sin(lon + turn), Z0 = cr * Math.cos(lon + turn), sy = Math.sin(lat); return [.5 + X * .47, .5 - (sy * ct - Z0 * st) * .47, Z0 * ct + sy * st]; } };
  }

  root.WORLD = { TOWN, globe, PLACES, shoot, lens, Place, MAT };
  if (typeof module !== "undefined") module.exports = root.WORLD;
});
