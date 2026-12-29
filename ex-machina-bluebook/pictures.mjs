// Computes the three pictures behind the windows: node ex-machina-bluebook/pictures.mjs <out-dir> [city|falls|mountain]
// No photograph goes in. The city is a grid of towers seen by rays; the mountain is a terrain worn down by a million
// drops of rain; the falls are 200 000 drops that run down a wall, added up as in a long exposure.
// Writes .ppm files; "python3 pictures.py <out-dir>" turns them into the .webp of this folder.
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , out, only] = process.argv;
if (!out) { console.error("usage: pictures.mjs <out-dir> [city|falls|mountain]"); process.exit(2); }

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const random = (seed) => () => (seed = seed * 48271 % 2147483647) / 2147483647;
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10);
  return mix(mix(hash(i, j, s), hash(i + 1, j, s), a), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b);
}
const fbm = (x, y, n, s = 0) => { let v = 0, a = .5, t = 0; for (let k = 0; k < n; k++) { v += a * noise(x, y, s + k); t += a; a *= .5; [x, y] = [x * 1.62 - y * 1.17 + 3.1, x * 1.17 + y * 1.62 + 1.7]; } return v / t; };
const ridges = (x, y, n, s = 0) => { let v = 0, a = .5, t = 0, w = 1; for (let k = 0; k < n; k++) { const r = (1 - Math.abs(noise(x, y, s + k) * 2 - 1)) ** 2 * w; v += a * r; t += a; w = clamp(r * 1.6); a *= .5; [x, y] = [x * 1.62 - y * 1.17 + 3.1, x * 1.17 + y * 1.62 + 1.7]; } return v / t; };

/* three passes of a running mean: close to a gaussian */
function blur(src, w, h, r) {
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  for (let pass = 0; pass < 3; pass++) for (const [n, m, dn, dm] of [[h, w, w, 1], [w, h, 1, w]]) {
    for (let j = 0; j < n; j++) { let s = 0; const at = (i) => a[j * dn + clamp(i, 0, m - 1) * dm]; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < m; i++) { b[j * dn + i * dm] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } }
    [a, b] = [b, a];
  }
  return a;
}
function save(name, w, h, scale, colour) {
  const W = w / scale, H = h / scale, data = Buffer.alloc(W * H * 3), c = [0, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) { colour((y * scale + j) * w + x * scale + i, c); r += c[0]; g += c[1]; b += c[2]; }
    const k = 255 / scale / scale, o = (y * W + x) * 3; data[o] = clamp(r * k, 0, 255); data[o + 1] = clamp(g * k, 0, 255); data[o + 2] = clamp(b * k, 0, 255);
  }
  writeFileSync(join(out, name + ".ppm"), Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), data])); console.log(name, W, H);
}

/* ---------- the city, from between the towers, with the head tilted ---------- */
function city() {
  const w = 3200, h = 1800, px = new Float32Array(w * h), CELL = 1;
  const eye = [.5, 5.2, .52], yaw = .5, pitch = -.2, roll = -.24, f = w * .5 / Math.tan(.68);
  const towers = new Map(), tower = (i, j) => {
    const k = i * 4096 + j; let t = towers.get(k); if (t) return t;
    const r = (n) => hash(i, j, n), m = .1 + .05 * r(1); let high = 1.4 + 4.2 * r(2) ** 1.6 + (r(3) > .74 ? 3.4 * r(4) + 1.5 : 0);
    if (i === 0 && j === 0) high = 0;
    if (i === -1 && j === 1) high = 11; if (i === -1 && j === 2) high = 8.2; if (i === 0 && j === 3) high = 6.6; if (i === 1 && j === 1) high = 3.1; if (i === 2 && j === 1) high = 9.6; if (i === 1 && j === 2) high = 3.9; if (i === 0 && j === 1) high = 1.7; if (i === 0 && j === 2) high = 2.6;
    t = { x0: i + m, x1: i + 1 - m, z0: j + m, z1: j + 1 - m, h: high, kind: Math.floor(r(5) * 4), lit: .03 + .2 * r(6) ** 2, i, j };
    if (i === -1 && j === 1) { t.kind = 0; t.lit = .035; } if (i === 2 && j === 1) t.kind = 2; if (i === 1 && j === 1) t.kind = 1;
    towers.set(k, t); return t;
  };
  const sky = (d) => { const a = Math.atan2(d[0], d[2]), e = d[1]; return clamp(.17 + .34 * Math.exp(-Math.abs(e + .02) * 2.4) + .6 * (fbm(a * 3, e * 6, 5, 90) - .5)); };
  /* light of a wall at (u, v), in widths of a storey */
  function wall(t, side, u, v, wide) {
    const storey = .062, bay = t.kind === 1 ? .11 : t.kind === 3 ? .045 : .052, a = u / bay, b = v / storey, i = Math.floor(a), j = Math.floor(b), fu = a - i, fv = b - j;
    const face = (side ? .5 : 1) * (.55 + .45 * step(0, 6, v)), id = t.i * 31 + t.j * 7 + side;
    const on = hash(i >> 1, j, id) < t.lit * (hash(0, j, id + 9) > .82 ? 4 : 1) * (.1 + 1.9 * noise(i * .13, j * .1, id));
    let c;
    if (t.kind === 0) c = fu < .1 ? .42 : fv < .3 ? (fv < .07 || (fv > .15 && fv < .2) ? .62 : .16) : .008;
    else if (t.kind === 1) c = fv < .42 ? .62 - .3 * fv : fu < .05 ? .3 : .03;
    else if (t.kind === 2) c = fu < .3 ? .46 * (1 - fu) : fv < .12 ? .22 : .02;
    else c = fv < .1 ? .3 : fu < .1 ? .2 : .04;
    const glass = c < .06; c *= face; if (glass && on) { const blind = hash(i, j, id + 5) * 1.5, bright = hash(i >> 1, j, id + 3); c = fv > 1 - blind * .6 ? .12 : .1 + 1.5 * bright ** 3; }
    return [c, glass && !on ? .2 : .01];
  }
  function ground(x, z) {
    const u = x - Math.floor(x), v = z - Math.floor(z), du = Math.min(u, 1 - u), dv = Math.min(v, 1 - v), road = Math.min(du, dv);
    if (road > .1) return .1 + .1 * hash(x * 40, z * 40);
    const along = du < dv ? z : x, lane = Math.min(Math.abs(road - .025), Math.abs(road - .055));
    return .1 + 1.5 * Math.exp(-lane * 190) * (.25 + noise(along * 5, Math.floor(du < dv ? x : z), 4)) + (road > .082 && (along * 9) % 1 < .12 ? 1.2 : 0);
  }
  function ray(o, d, depth) {
    let i = Math.floor(o[0]), j = Math.floor(o[2]); const si = d[0] > 0 ? 1 : -1, sj = d[2] > 0 ? 1 : -1; let far = 0;
    for (let n = 0; n < 60; n++) {
      const t = tower(i, j);
      if (t.h > 0) {
        const ax = (t.x0 - o[0]) / d[0], bx = (t.x1 - o[0]) / d[0], az = (t.z0 - o[2]) / d[2], bz = (t.z1 - o[2]) / d[2], ay = -o[1] / d[1], by = (t.h - o[1]) / d[1];
        const nx = Math.min(ax, bx), nz = Math.min(az, bz), ny = Math.min(ay, by), near = Math.max(nx, nz, ny), end = Math.min(Math.max(ax, bx), Math.max(az, bz), Math.max(ay, by));
        if (near > 1e-4 && near < end) {
          const p = [o[0] + d[0] * near, o[1] + d[1] * near, o[2] + d[2] * near], total = far + near; let c, m = 0, r;
          if (near === ny) c = Math.min(p[0] - t.x0, t.x1 - p[0], p[2] - t.z0, t.z1 - p[2]) < .025 ? .5 : (hash(p[0] * 14, p[2] * 14, 8) > .86 ? .34 : .05 + .05 * noise(p[0] * 30, p[2] * 30, 8));
          else if (near === nx) { [c, m] = wall(t, 0, p[2] - t.z0, p[1], 1); r = [-d[0], d[1], d[2]]; }
          else { [c, m] = wall(t, 1, p[0] - t.x0, p[1], 1); r = [d[0], d[1], -d[2]]; }
          if (r && m > .1 && depth < 1) c += m * ray(p, r, depth + 1);
          return mix(c, .26, 1 - Math.exp(-total * .035));
        }
      }
      const tx = ((si > 0 ? i + 1 : i) - o[0]) / d[0], tz = ((sj > 0 ? j + 1 : j) - o[2]) / d[2], ty = d[1] < 0 ? -o[1] / d[1] : 1e9;
      if (ty < Math.min(tx, tz)) return mix(ground(o[0] + d[0] * ty, o[2] + d[2] * ty), .3, 1 - Math.exp(-ty * .045));
      if (tx < tz) i += si; else j += sj;
    }
    return sky(d);
  }
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a0 = x - w * .5, b0 = h * .5 - y, a = a0 * cr - b0 * sr, b = a0 * sr + b0 * cr; let X = a, Y = b * cp + f * sp, Z = f * cp - b * sp; [X, Z] = [X * cy + Z * sy, Z * cy - X * sy];
    const l = Math.hypot(X, Y, Z); px[y * w + x] = ray(eye, [X / l || 1e-9, Y / l || 1e-9, Z / l || 1e-9], 0);
  }
  const bright = px.map((v) => Math.max(0, v - .5)), near = blur(bright, w, h, 5), wide = blur(bright, w, h, 40);
  save("city", w, h, 2, (i, c) => { let v = px[i] + .7 * near[i] + .8 * wide[i]; v = 1.22 * (1 - Math.exp(-2.35 * v)) - .13; v += (hash(i, 3) - .5) * .05; c[0] = c[1] = c[2] = clamp(v); });
}

/* ---------- the mountain over the water, pink and blue ---------- */
function mountain() {
  const N = 1536, H = new Float32Array(N * N), rnd = random(77);
  const cone = (x, z, cx, cz, r, k) => Math.max(0, 1 - (((x - cx) ** 2 + ((z - cz) * .8) ** 2) ** .5 / r) ** k);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x0 = i / N, z0 = j / N, x = x0 + .05 * (fbm(x0 * 5, z0 * 5, 3, 40) - .5), z = z0 + .05 * (fbm(x0 * 5, z0 * 5, 3, 50) - .5);
    const range = .165 * cone(x, z, .37, .72, .34, .85) + .1 * cone(x, z, .66, .7, .3, .95) + .075 * cone(x, z, .93, .78, .28, 1) + .07 * cone(x, z, .1, .82, .25, 1);
    const hills = .026 * step(.2, .3, z) * step(.6, .4, z) * (.45 + fbm(x * 7, z * 7, 4, 60)) * mix(1, 1.5, step(.45, .85, x)), shore = step(.17, .24, z + .02 * (noise(x * 9, 0, 5) - .5));
    H[j * N + i] = -.01 + shore * (.0125 + hills + range * (.5 + .7 * ridges(x * 6, z * 6, 7, 10)) + .012 * fbm(x * 24, z * 24, 4, 30));
  }
  /* rain: each drop takes ground where it runs fast and leaves it where it slows down */
  for (let n = 0; n < 1000000; n++) {
    let x = rnd() * (N - 3) + 1, y = N * (.3 + .68 * rnd()), dx = 0, dy = 0, load = 0, speed = 1, water = 1;
    for (let k = 0; k < 40; k++) {
      const i = x | 0, j = y | 0, u = x - i, v = y - j, q = j * N + i, a = H[q], b = H[q + 1], c = H[q + N], d = H[q + N + 1], gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u;
      dx = dx * .1 - gx * .9; dy = dy * .1 - gy * .9; const l = Math.hypot(dx, dy); if (l < 1e-9) break; dx /= l; dy /= l;
      const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X > N - 3 || Y > N - 3) break;
      const I = X | 0, J = Y | 0, U = X - I, V = Y - J, Q = J * N + I, fall = (H[Q] * (1 - U) + H[Q + 1] * U) * (1 - V) + (H[Q + N] * (1 - U) + H[Q + N + 1] * U) * V - (a * (1 - u) + b * u) * (1 - v) - (c * (1 - u) + d * u) * v;
      const can = Math.max(-fall, .00002) * speed * water * 5, amount = fall > 0 ? Math.min(fall, load) : load > can ? (load - can) * .2 : -Math.min((can - load) * .28, -fall);
      load -= amount; H[q] += amount * (1 - u) * (1 - v); H[q + 1] += amount * u * (1 - v); H[q + N] += amount * (1 - u) * v; H[q + N + 1] += amount * u * v;
      speed = Math.sqrt(Math.max(0, speed * speed - fall * 60)); water *= .97; x = X; y = Y;
    }
  }
  /* loose ground slides until no slope is steeper than about 50 degrees */
  for (let pass = 0; pass < 90; pass++) for (let q = N + 1; q < N * N - N - 1; q++) for (const o of [1, N, N + 1, N - 1]) { const d = H[q] - H[q + o], most = (o === 1 || o === N ? 1.15 : 1.63) / N; if (d > most) { const m = (d - most) * .24; H[q] -= m; H[q + o] += m; } else if (d < -most) { const m = (-d - most) * .24; H[q] += m; H[q + o] -= m; } }
  const w = 2800, h = 2136, col = new Float32Array(w * h * 3), dist = new Float32Array(w * h).fill(9), horizon = h * .845, f = w * 1.52, eye = .0036;
  const at = (x, z) => { const X = clamp(x * N, 1, N - 3), Z = clamp(z * N, 1, N - 3), i = X | 0, j = Z | 0, u = X - i, v = Z - j, q = j * N + i; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + N] * (1 - u) + H[q + N + 1] * u) * v; };
  const put = (i, r, g, b) => { col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b; };
  const BLUE = [.6, .73, .84], sun = (() => { const v = [-.62, .5, -.42], l = Math.hypot(...v); return v.map((c) => c / l); })();
  const ground = (x, z, y, t) => {
    const e = .8 / N, k = 1.1, rough = .0016 * (fbm(x * 260, z * 260, 3, 70) - .5), nx = at(x - e, z) - at(x + e, z) + rough, nz = at(x, z - e) - at(x, z + e) + rough, ny = 2 * e * k, l = Math.hypot(nx, ny, nz), up = ny / l;
    const lamp = clamp((nx * sun[0] + ny * sun[1] + nz * sun[2]) / l), snow = step(.4, .62, up + .3 * (fbm(x * 90, z * 90, 4, 80) - .5) + .1 * step(.05, .18, y)) * step(.024, .052, y + .02 * (fbm(x * 30, z * 30, 3, 85) - .5));
    const haze = 1 - Math.exp(-Math.max(0, t - .3) * .75), light = .3 + .95 * lamp;
    return [0, 1, 2].map((c) => mix(mix([.13, .2, .33][c] * (.5 + light), [.56, .71, .85][c] * light ** .75, snow), BLUE[c], haze));
  };
  for (let px = 0; px < w; px++) {
    let top = 0; const slope = (px - w * .5) / f;
    for (let t = .1; t < 1.05;) {
      const x = .5 + slope * t * 1.05, z = t, y = at(x, z);
      if (y > 0 && z > .15) { const row = Math.floor(horizon - (y - eye) / t * f); if (!top) top = row; else if (row < top) { const c = ground(x, z, y, t); for (let r = Math.max(0, row); r < top; r++) { put(r * w + px, ...c); dist[r * w + px] = t; } top = Math.max(0, row); } }
      t += .00018 + t * .00035;
    }
  }
  /* trees, the far ones first */
  const trees = []; for (let n = 0; n < 230000; n++) { const z = .185 + .36 * rnd() ** 1.15, x = .5 + (rnd() - .5) * z * .74, y = at(x, z); if (y > .0008 && y < .05 && fbm(x * 26, z * 26, 3, 120) > .2 + y * 6.4) trees.push([x, z, y, .7 + .6 * rnd(), rnd()]); }
  trees.sort((a, b) => b[1] - a[1]);
  for (const [x, z, y, size, tone] of trees) {
    const X = w * .5 + (x - .5) / z / 1.05 * f, foot = horizon - (y - eye) / z * f, high = size * .0021 / z * f, haze = 1 - Math.exp(-Math.max(0, z - .2) * 1.3), light = .55 + .75 * tone;
    for (let r = 0; r < high; r++) { const k = r / high, half = high * .2 * k * (.75 + .5 * ((r * 5 / high) % 1)) + .5, row = Math.round(foot - high + r); if (row < 0 || row >= h) continue; for (let i = Math.ceil(X - half); i <= X + half; i++) { if (i < 0 || i >= w) continue; const q = row * w + i; if (dist[q] < z - .004) continue; const white = (i < X && hash(i, row, 7) < .1 + .16 * (y > .02)) ? .5 : 0; put(q, mix(mix(.1, .62, white) * light, BLUE[0], haze), mix(mix(.165, .74, white) * light, BLUE[1], haze), mix(mix(.3, .86, white) * light, BLUE[2], haze)); } }
  }
  /* sky and water */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = y * w + x; if (dist[q] < 9) continue; const u = x / w, v = y / h;
    if (y < horizon) { const c = step(.4, .72, fbm(u * 2.2 + v * 1.1 + 3, v * 6.5 + u * 1.2, 6, 200)), p = step(.62, .08, v + .12 * (u - .5) + .2 * (fbm(u * 1.5, v * 3, 4, 220) - .5)), s = [mix(.6, .925, p), mix(.725, .85, p), mix(.85, .84, p)]; put(q, mix(s[0], .73, c * .6 * p), mix(s[1], .775, c * .6 * p), mix(s[2], .86, c * .6 * p)); }
    else { const d = eye * f / Math.max(1, y - horizon), k = step(.84, 1, v), wave = fbm(u * d * 60 + 9, Math.log(d + .001) * 24, 5, 240), fine = fbm(u * 90, (y - horizon) * .16, 3, 250), foam = step(.6, .72, wave + .16 * k) * k * k, l = .78 + .5 * (wave - .5) + .4 * (fine - .5); put(q, mix(mix(.2, .45, k) * l, .75, foam * .7), mix(mix(.31, .58, k) * l, .85, foam * .7), mix(mix(.44, .7, k) * l, .92, foam * .7)); }
  }
  save("mountain", w, h, 2, (i, c) => { const g = (hash(i, 5) - .5) * .025; for (let k = 0; k < 3; k++) c[k] = clamp(col[i * 3 + k] + g); });
}

/* ---------- the falls, black and white ---------- */
function falls() {
  const w = 3200, h = 1800, rnd = random(4242), wall = new Float32Array(w * h), shade = new Float32Array(w * h), water = new Float32Array(w * h);
  /* where the water comes over the edge: left, right, height of the edge, how much */
  const LIPS = [[.262, .322, .115, .55], [.35, .4, .09, .75], [.405, .425, .02, .4], [.445, .52, .03, 1], [.562, .715, .005, 2.6], [.728, .77, .02, .55]];
  const open = (u) => { let s = 0; for (const [a, b] of LIPS) s = Math.max(s, step(a - .05, a + .01, u) * step(b + .05, b - .01, u)); return s; };
  /* rocks that stand out of the wall and part the water */
  const part = new Float32Array(w * h), bump = new Float32Array(w * h), ROCKS = [];
  for (const [a, b] of LIPS) for (let n = 0; n < 2 + (b - a) * 46; n++) ROCKS.push([a + (b - a) * rnd(), .16 + .66 * rnd(), .006 + .02 * rnd() ** 2, .02 + .05 * rnd()]);
  ROCKS.push([.485, .1, .022, .07], [.44, .2, .02, .09], [.39, .33, .02, .08], [.61, .55, .028, .07], [.3, .4, .022, .1]);
  for (const [u, v, a, b] of ROCKS) for (let y = Math.max(0, (v - b * 1.5) * h | 0); y < Math.min(h, (v + b * 1.8) * h); y++) for (let x = Math.max(0, (u - a * 1.6) * w | 0); x < Math.min(w, (u + a * 1.6) * w); x++) { const p = (x / w - u) / a, q = (y / h - v) / b, d = Math.hypot(p, q > 0 ? q * .7 : q) + .7 * (fbm(x / 46, y / 46, 4, 470) - .5); if (d < 1) { bump[y * w + x] = Math.max(bump[y * w + x], Math.sqrt(1 - d * d)); part[y * w + x] = p || .01; } }
  /* the wall: beds of rock that step out towards the bottom */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w * 1.78, v = y / h, bend = .08 * (fbm(u * 3, v * 2, 4, 300) - .5), beds = (v + bend) * 9, k = beds - Math.floor(beds), bed = Math.floor(beds);
    wall[y * w + x] = .2 * (bed + step(0, .35, k)) * noise(u * 9 + bed * 7, bed, 310) + 1.1 * bump[y * w + x] + .9 * ridges(u * 7, v * 5 + 2, 7, 320) + .45 * fbm(u * 22, v * 14, 4, 340);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, a = wall[y * w + Math.max(0, x - 2)], b = wall[y * w + Math.min(w - 1, x + 2)], c = wall[Math.max(0, y - 2) * w + x], d = wall[Math.min(h - 1, y + 2) * w + x], nx = (a - b) * 26, ny = (d - c) * 26, l = Math.hypot(nx, ny, 1), u = x / w, v = y / h;
    shade[i] = clamp((.12 + 1.15 * Math.max(0, (nx * -.35 + ny * .8 + .42) / l)) * (.1 + .3 * fbm(u * 6, v * 5, 4, 360)) * (1.05 - .55 * v));
  }
  /* the drops */
  for (const [a, b, lip, much] of LIPS) {
    const strands = Array.from({ length: 5 + Math.round((b - a) * 240) }, () => [a + (b - a) * rnd(), .2 + rnd() ** 3 * 2.2, .4 + 2.6 * rnd() ** 2, .02 * rnd() ** 2]), sum = strands.reduce((s, q) => s + q[1], 0);
    for (let n = 0; n < 62000 * much; n++) {
      let pick = rnd() * sum, s = 0; while ((pick -= strands[s][1]) > 0) s++;
      let x = (strands[s][0] + (rnd() + rnd() + rnd() - 1.5) * .0035 * strands[s][2]) * w, y = Math.max(0, (lip + strands[s][3] + .03 * (fbm(x / 90, 1, 4, 370) - .5)) * h), vx = 0, vy = 1.2 + rnd();
      for (let k = 0; k < 1500 && y < h - 2; k++) {
        const X = clamp(x | 0, 3, w - 4), Y = clamp(y | 0, 0, h - 9), push = (wall[Y * w + X + 3] - wall[Y * w + X - 3]), stop = wall[(Y + 8) * w + X] - wall[Y * w + X];
        vx = vx * .94 - push * .55 + (rnd() - .5) * .1; vy = Math.min(7, vy + .035); const side = part[Y * w + X]; if (side) { vx += Math.sign(side) * (.5 + 1.6 * rnd()) * (Math.abs(side) > .25 ? 1 : 2); vy = Math.min(vy, 1.1 + rnd()); } if (stop > .16 && rnd() < .1) { vy *= .35; vx += (rnd() - .5) * 1.6; }
        x += vx * .5; y += vy; if (x < 0 || x >= w) break;
        const q = (y | 0) * w + (x | 0), light = .0062 * (side ? .12 : 1) * (.5 + 2.2 / vy); water[q] += light; if (vy > 3) { water[Math.max(0, q - w)] += light * .8; water[Math.max(0, q - 2 * w)] += light * .6; }
        if (y > h * (.86 + .05 * noise(x / 90, 3, 380)) && rnd() < .02) break;
      }
    }
  }
  const soft = blur(water, w, h, 2), glow = blur(water, w, h, 26), px = new Float32Array(w * h);
  for (let i = 0; i < px.length; i++) { const v = (i / w | 0) / h, u = i % w / w, threads = .25 + 1.5 * step(.3, .75, fbm(u * 420 + 2 * fbm(u * 20, v * 6, 2, 480), v * 5, 3, 490)), fall = 1 - Math.exp(-1.25 * threads * (water[i] * .55 + soft[i] * .65)), mist = (1 - Math.exp(-glow[i] * 1.1)) * (.08 + 1.5 * step(.66, .98, v)) * (.5 + fbm(u * 9, v * 9, 4, 390)); px[i] = clamp(shade[i] * (1 - fall) + fall * .97 + mist * .7 * (1 - fall)); }
  /* the plants: sprays of leaves, those at the back first and darker */
  const stroke = (x, y, a, long, wide, tone) => { const c = Math.cos(a), s = Math.sin(a), n = Math.ceil(long * 1.4); for (let k = 0; k <= n; k++) { const t = k / n, r = wide * Math.sin(Math.PI * (.12 + .8 * t)), X = x + c * long * t, Y = y + s * long * t + long * .22 * t * t; for (let j = -Math.ceil(r); j <= r; j++) { const U = Math.round(X - s * j), V = Math.round(Y + c * j); if (U < 0 || V < 0 || U >= w || V >= h) continue; const q = V * w + U, side = 1 - .35 * (j / (r + .5)); px[q] = mix(px[q], clamp(tone * side), .9); } } };
  const green = (u, v) => clamp(Math.max(step(.27, .1, u + .1 * (fbm(v * 5, 1, 3, 400) - .5)), step(.74, .86, u + .1 * (fbm(v * 5, 2, 3, 410) - .5)), .75 * step(.02, .0, v)) + .55 * (fbm(u * 11, v * 7, 4, 420) - .55)) * (1 - open(u) * .97) * step(1.02, .84, v);
  for (let layer = 0; layer < 5; layer++) for (let n = 0; n < 15000; n++) {
    const rock = n % 5 === 0 && ROCKS[n / 5 % ROCKS.length], u = rock ? rock[0] + (rnd() - .5) * rock[2] : rnd(), v = rock ? rock[1] - rock[3] * (.5 + .2 * rnd()) : rnd(); if (rock ? layer < 3 || rnd() < .75 : rnd() > green(u, v) - .12) continue;
    const clump = fbm(u * 17, v * 10, 4, 430 + layer), day = (u > .5 ? .62 : .85) * (.16 + .3 * layer / 4) * step(.3, .72, clump) * (1.15 - .6 * v) * (.5 + .9 * noise(u * 6, v * 5, 440)), fan = 4 + rnd() * 6, lean = -Math.PI / 2 + (rnd() - .5) * 2.4, long = (9 + 20 * rnd()) * (.7 + layer * .13);
    for (let k = 0; k < fan; k++) stroke(u * w, v * h, lean + (k / fan - .5) * 2.6, long * (.6 + .5 * rnd()), .7 + rnd() * 1.5, .012 + day * (.35 + 1.5 * rnd() ** 2.4));
  }
  /* boulders in the pool */
  const stones = Array.from({ length: 46 }, () => { const u = rnd(), v = .87 + .13 * rnd() ** .7; return [u, v, (.008 + .03 * rnd() ** 2) * (.5 + (v - .87) * 6)]; }).sort((a, b) => a[1] - b[1]);
  for (const [u, v, r] of stones) { const R = r * w, X = u * w, Y = v * h; for (let y = Math.max(0, Y - R * .75 | 0); y < Math.min(h, Y + R * .5); y++) for (let x = Math.max(0, X - R * 1.3 | 0); x < Math.min(w, X + R * 1.3); x++) { const a = (x - X) / R, b = (y - Y) / R * 1.5, d = Math.hypot(a * .85, b) + .38 * (fbm(x / R * 1.6, y / R * 2, 4, 450) - .5); if (d < .8) { const top = clamp(-b * .9 - a * .2 + .2), q = y * w + x, fog = clamp(glow[q] * .5) * step(-.2, .6, b); px[q] = mix(.012 + .5 * top * ridges(x / 38 + u * 90, y / 30, 6, 460) ** 1.5, .85, fog * (.4 + .6 * fbm(x / 50, y / 20, 3, 465))); } } }
  save("falls", w, h, 2, (i, c) => { const v = clamp(px[i]); c[0] = c[1] = c[2] = clamp(1.06 * v ** .86 - .012 + (hash(i, 9) - .5) * .03); });
}

for (const [name, make] of Object.entries({ city, mountain, falls })) if (!only || only === name) { const t = Date.now(); make(); console.log(name, Math.round((Date.now() - t) / 1000), "s"); }
