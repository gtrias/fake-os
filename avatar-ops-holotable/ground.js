"use strict";
/* The isle: one height map, drawn twice. On the table it is a cloud of strands; through the other
   body's eyes it is a landscape. What she sees is therefore what the table shows.
   Table coordinates: u to the east, v to the south, 0 to 1. One unit is 1000 m. */
(function (root) {
  const N = 320, SPAN = 1000;
  const hash = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  /* gradient noise, 0 to 1 */
  const GX = Float32Array.from({ length: 64 }, (_, i) => Math.cos(i / 64 * 2 * Math.PI)), GY = Float32Array.from({ length: 64 }, (_, i) => Math.sin(i / 64 * 2 * Math.PI));
  const slope = (xi, yi, x, y) => { const g = hash(xi, yi) * 64 | 0; return GX[g] * x + GY[g] * y; };
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = fx * fx * fx * (fx * (fx * 6 - 15) + 10), b = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const p = slope(xi, yi, fx, fy), q = slope(xi + 1, yi, fx - 1, fy), r = slope(xi, yi + 1, fx, fy - 1), s = slope(xi + 1, yi + 1, fx - 1, fy - 1);
    const n = .5 + .78 * (p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b); return n < 0 ? 0 : n > 1 ? 1 : n;
  }
  const fbm = (x, y, n = 4) => { let v = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { v += a * noise(x, y); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; } return v / t; };
  const bump = (u, v, cu, cv, ru, rv) => Math.exp(-(((u - cu) / ru) ** 2) - (((v - cv) / rv) ** 2));
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

  /* Places of the isle, all invented. `walk` is the way she takes. */
  const MARKS = [
    { id: "mast", name: "OLD MAST", u: .20, v: .36 }, { id: "rock", name: "SPLIT ROCK", u: .57, v: .60 },
    { id: "ford", name: "HERON FORD", u: .435, v: .56 }, { id: "tree", name: "LONE PINE", u: .83, v: .57 },
  ];
  const WALK = [
    { name: "the clearing", u: .30, v: .70 }, { name: "the ford", u: .41, v: .60 }, { name: "the split rock", u: .55, v: .64 },
    { name: "the ridge", u: .68, v: .42 }, { name: "the pine", u: .80, v: .60 },
  ];
  const RIVER = [[.50, -.02], [.46, .16], [.50, .32], [.44, .46], [.435, .58], [.50, .74], [.46, .88], [.50, 1.02]];
  function river(u, v) {
    let best = 9;
    for (let i = 1; i < RIVER.length; i++) {
      const [ax, ay] = RIVER[i - 1], [bx, by] = RIVER[i], dx = bx - ax, dy = by - ay, t = clamp(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy));
      best = Math.min(best, Math.hypot(u - ax - t * dx, v - ay - t * dy));
    }
    return best;
  }
  function walkDistance(u, v) {
    let best = 9;
    for (let i = 1; i < WALK.length; i++) { const a = WALK[i - 1], b = WALK[i], dx = b.u - a.u, dy = b.v - a.v, t = clamp(((u - a.u) * dx + (v - a.v) * dy) / (dx * dx + dy * dy)); best = Math.min(best, Math.hypot(u - a.u - t * dx, v - a.v - t * dy)); }
    return best;
  }
  const H = new Float32Array(N * N), WOOD = new Float32Array(N * N), LAND = new Uint8Array(N * N), COLOR = new Uint8Array(N * N * 3);
  let ready = false;
  function build() {
    if (ready) return; ready = true;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / (N - 1), v = j / (N - 1), k = j * N + i, wu = u + (fbm(u * 5, v * 5, 3) - .5) * .09, wv = v + (fbm(u * 5 + 40, v * 5, 3) - .5) * .09;
      const edge = Math.hypot((u - .5) / .5, (v - .5) / .5 * .96) + (fbm(u * 7 + 3, v * 7, 3) - .5) * .30;
      LAND[k] = edge < .97 ? 1 : 0;
      let h = 22 + 60 * fbm(u * 6, v * 6, 4) + 225 * bump(wu, wv, .215, .33, .095, .13) + 70 * bump(wu, wv, .30, .42, .12, .10)
        + 150 * bump(wu, wv, .70, .34, .15, .085) + 95 * bump(wu, wv, .60, .28, .06, .07) + 70 * bump(wu, wv, .82, .42, .07, .09) + 40 * bump(wu, wv, .18, .72, .12, .07) + 46 * bump(wu, wv, .74, .80, .13, .06);
      const d = river(u, v), bank = clamp((d - .012) / .085); h = h * (bank * bank * (3 - 2 * bank)) - (d < .014 ? 2 : 0);
      h *= clamp((.99 - edge) / .14, .25, 1); H[k] = Math.max(0, h);
      const n = noise(u * 150, v * 150), open = clamp((walkDistance(u, v) - .012) / .03);
      WOOD[k] = h < 3 ? 0 : open * (4 + 13 * n * n) * clamp(1.15 - h / 330);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, e = H[k + (i < N - 1 ? 1 : 0)] + WOOD[k + (i < N - 1 ? 1 : 0)], s = H[k + (j < N - 1 ? N : 0)] + WOOD[k + (j < N - 1 ? N : 0)], h = H[k] + WOOD[k];
      const light = clamp(.50 + (h - e) * .055 + (h - s) * .030, .10, 1.15), g = hash(i, j), dry = clamp((fbm(i / N * 9 + 7, j / N * 9, 3) - .52) * 5);
      let r = 92 + 66 * dry, gr = 158 + 14 * dry, b = 100 - 26 * dry;                       // #80b070 … #88b870, turquoise in the shade
      if (g > .90) { r = 44; gr = 168; b = 136; }
      if (H[k] < 1) { r = 40; gr = 122; b = 128; }
      else if (WOOD[k] < 1.2) { r = 150; gr = 150; b = 104; }
      const f = Math.pow(light, 1.2) * (1.02 + .5 * g); COLOR[k * 3] = Math.min(255, r * f); COLOR[k * 3 + 1] = Math.min(255, gr * f); COLOR[k * 3 + 2] = Math.min(255, b * f + 8);
    }
  }
  const cell = (u, v) => Math.round(clamp(v) * (N - 1)) * N + Math.round(clamp(u) * (N - 1));
  function height(u, v) {
    build(); const x = clamp(u) * (N - 1.001), y = clamp(v) * (N - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * N + i;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b;
  }
  const soft = (A, u, v) => { const x = clamp(u) * (N - 1.001), y = clamp(v) * (N - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * N + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + N] * (1 - a) + A[k + N + 1] * a) * b; };
  const land = (u, v) => { build(); return u >= 0 && u <= 1 && v >= 0 && v <= 1 && !!LAND[cell(u, v)]; };

  /* Camera of the table: turned by yaw, seen from `pitch` above the glass. */
  const RISE = .56 / SPAN;
  function camera(yaw, pitch, w, h) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), far = 1.75, up = clamp((pitch - .2) / .6), f = 1.42 * w * (1 - .16 * up);
    const mid = h * (.835 - .32 * up);
    return { yaw, pitch, w, h,
      to(u, v, m) { const a = u - .5, b = v - .5, x = a * cy - b * sy, z = a * sy + b * cy, y = m * RISE; const depth = far - z * cp - y * sp; return [w / 2 + f * x / depth, mid + f * (z * sp - y * cp) / depth, depth]; } };
  }
  /** Draws the cloud into RGBA pixels, from the back to the front, so that the near ground covers the far one. */
  function table(px, w, h, cam, sweep) {
    build(); px.fill(0);
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), swap = Math.abs(sy) > Math.abs(cy), step = 1;
    const flipOuter = swap ? sy < 0 : cy < 0;
    for (let o = 0; o < N; o += step) {
      const oo = flipOuter ? N - 1 - o : o;
      for (let q = 0; q < N; q += step) {
        const i = swap ? oo : q, j = swap ? q : oo, k = j * N + i; if (!LAND[k]) continue;
        const m = H[k] + WOOD[k], haze0 = COLOR[k * 3];
        for (let n2 = 0; n2 < 2; n2++) {
        const j1 = hash(i * 2 + n2, j), j2 = hash(i, j * 2 + n2 + 900), u = (i + j1 - .5) / (N - 1), v = (j + j2 - .5) / (N - 1), [x, y, d] = cam.to(u, v, m + (j1 - .5) * WOOD[k] * .7);
        const tip = .74 + .52 * j2; let r = haze0 * tip, g = COLOR[k * 3 + 1] * tip, b = COLOR[k * 3 + 2] * tip;
        const haze = clamp((d - 1.35) / .9) * .35; r *= 1 - haze; g *= 1 - haze * .8; b *= 1 - haze * .6;
        if (sweep) for (const s of sweep) {
          const t = s.axis === "u" ? u : v, near = Math.abs(t - s.at);
          if (s.on && near < .012) { const m = 1 - near / .012; r += s.rgb[0] * m; g += s.rgb[1] * m; b += s.rgb[2] * m; }
          for (const e of s.echo) if (Math.abs(t - e) < .016) { r = r * .45 + s.rgb[0] * .55; g = g * .45 + s.rgb[1] * .55; b = b * .45 + s.rgb[2] * .55; }
        }
        const X = x | 0, Y = y | 0, long = 5 + (j1 * 5 | 0); if (X < 1 || X >= w - 2) continue;
        for (let n = 0; n < long; n++) { const yy = Y + n; if (yy < 0 || yy >= h) continue; const f = n ? .92 - n * .085 : 1.12, wide = n < 2 ? 1 : 2; let p = (yy * w + X) * 4; for (let q2 = 0; q2 < wide; q2++, p += 4) { px[p] = r * f; px[p + 1] = g * f; px[p + 2] = b * f; px[p + 3] = 242; } }
        }
      }
    }
  }
  /** Her eyes: columns of the height map from the near to the far, on a small picture that the page enlarges. */
  function eyes(px, w, h, at) {
    build();
    const FLAT = .62, low = at.low ? .7 : 2.6, eye = height(at.u, at.v) * FLAT + low, horizon = h * (.52 + (at.tilt || 0)), scale = h * 1.05, fov = .62, FAR = .75;
    for (let y = 0; y < h; y++) { const t = clamp(y / (horizon + 4)), c = [34 + 122 * t * t, 74 + 122 * t * t, 104 + 92 * t]; for (let x = 0; x < w; x++) { const p = (y * w + x) * 4, n = fbm(x / w * 5 + 2, y / h * 14, 3), k = clamp((n - .5) * 3) * 34 * t; px[p] = c[0] + k; px[p + 1] = c[1] + k; px[p + 2] = c[2] + k * .7; px[p + 3] = 255; } }
    for (let x = 0; x < w; x++) {
      const a = at.heading + (x / w - .5) * 2 * fov, du = Math.sin(a), dv = -Math.cos(a), fix = Math.cos(a - at.heading); let floor = h, z = .004;
      while (z < FAR && floor > 0) {
        const u = at.u + du * z, v = at.v + dv * z; if (u < 0 || u > 1 || v < 0 || v > 1) break;
        const k = cell(u, v); if (!LAND[k]) { z *= 1.03; z += .0008; continue; }
        const near = z < .09, wet = H[k] < 1, ju = u + (hash(x, z * 9000 | 0) - .5) * .004, jv = v + (hash(z * 9000 | 0, x) - .5) * .004, wood = soft(WOOD, u, v) * clamp((z - .006) / .03) * (.7 + .6 * noise(u * 420, v * 420)), blade = near && !wet ? noise(u * 3400, v * 3400) * .42 : 0, tall = height(u, v) * FLAT + wood + blade;
        const y = Math.max(0, Math.round(horizon + (eye - tall) / (z * fix * SPAN) * scale));
        if (y < floor) {
          const fog = clamp((z - .02) / FAR) ** .62, g = wet ? .8 + .7 * noise(u * 300 + v * 500, v * 1500) : near ? .62 + noise(u * 3400, v * 3400) * .9 : 1.05, k3 = cell(ju, jv) * 3, path = !wet && WOOD[k] < 1.2;
          const r = (COLOR[k3] * (path ? .44 : .68) * g) * (1 - fog) + 112 * fog, gg = (COLOR[k3 + 1] * .84 * g) * (1 - fog) + 168 * fog, b = (COLOR[k3 + 2] * .92 * g + 8) * (1 - fog) + 176 * fog;
          for (let yy = y; yy < floor; yy++) { const p = (yy * w + x) * 4, s = 1 - clamp((yy - y) / 60) * .35; px[p] = r * s; px[p + 1] = gg * s; px[p + 2] = b * s; }
          floor = y;
        }
        z = z * 1.018 + .0007;
      }
    }
    /* where each mark stands in the picture, for the page to draw it; a hill in between hides it */
    const clear = (m, d) => { const top = height(m.u, m.v) * FLAT + 12; for (let t = .1; t < .95; t += .05) if (height(at.u + (m.u - at.u) * t, at.v + (m.v - at.v) * t) * FLAT > eye + (top - eye) * t) return false; return true; };
    return MARKS.map((m) => { const dx = m.u - at.u, dy = m.v - at.v, d = Math.hypot(dx, dy); let a = Math.atan2(dx, -dy) - at.heading; a = Math.atan2(Math.sin(a), Math.cos(a)); return { ...m, d, x: (a / (2 * fov) + .5) * w, y: horizon + (eye - height(m.u, m.v) * FLAT) / (Math.max(d, .01) * SPAN) * scale, k: scale / (Math.max(d, .01) * SPAN), seen: Math.abs(a) < fov && d < .5 && clear(m, d) }; });
  }
  root.GROUND = { N, SPAN, MARKS, WALK, noise, fbm, hash, clamp, height, land, camera, table, eyes, build };
  if (typeof module !== "undefined") module.exports = root.GROUND;
})(typeof window === "undefined" ? globalThis : window);
