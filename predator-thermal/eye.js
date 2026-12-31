"use strict";
/* The eyes of the guest: a picture of warmth with few lines, painted in flat bands, over a forest in blue and black.
   Everything is worked out by the processor, in one small picture that the page enlarges. No WebGL, no DOM. */
(function (root) {
  const P = typeof module === "object" ? require("./people.js") : root.PEOPLE, { clamp, mix, smooth, hash } = P;
  const FOV = 27.5 * Math.PI / 180, LINES = 250;

  /* Flat bands, from cold to hot: [warmth where it starts, colour]. Medians of the bands of the frames, a little lighter.
     near: a face that fills the picture; far: people at some metres. */
  const BANDS = {
    near: [[0, "#010206"], [.07, "#1537b4"], [.2, "#41a8d4"], [.345, "#3aa287"], [.37, "#3bab43"], [.535, "#6f9447"], [.625, "#5e0c13"], [.785, "#5f1ea6"], [.9, "#8b83da"]],
    far: [[0, "#0a0808"], [.055, "#13285c"], [.1, "#1b56ac"], [.18, "#2b8fc0"], [.23, "#3cc2c2"], [.31, "#37b096"], [.375, "#349a5c"], [.43, "#378421"], [.505, "#52760d"], [.57, "#825f07"], [.63, "#a33d05"], [.735, "#980602"], [.875, "#820021"], [.94, "#861683"]],
  };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const pack = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
  const table = (bands) => { const t = new Uint32Array(1024); let j = 0; for (let i = 0; i < 1024; i++) { while (j + 1 < bands.length && i / 1023 >= bands[j + 1][0]) j++; t[i] = pack(...rgb(bands[j][1])); } return t; };
  const TABLE = { near: table(BANDS.near), far: table(BANDS.far) };
  /* the blue of what has no warmth */
  const BLUE = (() => { const t = new Uint32Array(256), stops = [[0, "#0b0a0c"], [.16, "#0d0f22"], [.38, "#141c5c"], [.62, "#1a288a"], [1, "#2338b4"]].map(([x, c]) => [x, rgb(c)]); for (let i = 0; i < 256; i++) { const x = i / 255; let k = 0; while (k < stops.length - 2 && x > stops[k + 1][0]) k++; const [a, A] = stops[k], [b, B] = stops[k + 1], u = (x - a) / (b - a); t[i] = pack(...A.map((v, q) => Math.round(mix(v, B[q], u)))); } return t; })();

  function create(w, h) {
    const n = w * h; return { w, h, warm: new Float32Array(n), depth: new Float32Array(n), next: new Float32Array(n), trail: new Float32Array(n), cover: new Uint8Array(n), out: new Uint32Array(n), xs: new Float32Array(0), f: LINES ? h * 1.776 / 2 / Math.tan(FOV) : 0 };
  }

  /* One body. at: [x, y, z] in metres from the eye, z ahead; k: share of the near painting; add: warmth added; cool(x, y): 0…1, what mud or a wet blanket leaves */
  function body(e, m, { at, turn = 0, nod = 0, size = 1, zoom = 1, k = 0, add = 0, gain = 1, cx = 0, cy = 0, rim = .5, soft = 0, pivot = null, spin = 0, cool = null }) {
    const { w, h, warm, depth } = e, N = m.count; if (e.xs.length < N * 4) e.xs = new Float32Array(N * 4); const s = e.xs, f = e.f * zoom, c = Math.cos(turn), S = Math.sin(turn), cn = Math.cos(nod), sn = Math.sin(nod), cp = Math.cos(spin), sp = Math.sin(spin), { pos, normal, base, fine, tri } = m, ox = w / 2 + cx, oy = h / 2 + cy;
    for (let i = 0, q = 0, o = 0; i < N; i++, q += 3, o += 4) {
      let x = pos[q] * size, y = pos[q + 1] * size, z = pos[q + 2] * size, a = normal[q], b = normal[q + 1], d = normal[q + 2], t;
      if (nod) { t = y * cn - z * sn; z = y * sn + z * cn; y = t; t = b * cn - d * sn; d = b * sn + d * cn; b = t; }
      if (pivot) { x += 0; t = x * cp + z * sp; z = z * cp - x * sp; x = t + pivot[0]; y += pivot[1]; z += pivot[2]; t = a * cp + d * sp; d = d * cp - a * sp; a = t; }
      t = x * c + z * S; z = z * c - x * S; x = t; t = a * c + d * S; d = d * c - a * S; a = t;
      /* the body looks at the eye: its front is at the side of the smaller z */
      x += at[0]; y += at[1]; z = at[2] - z; const r = 1 / Math.max(.05, z), l = Math.sqrt(x * x + y * y + z * z), face = clamp((-a * x - b * y + d * z) / l);
      let v = mix(base[i], fine[i], k) * gain + add; if (cool) v *= cool(pos[q], pos[q + 1], pos[q + 2]); const g = 1 - face; v -= rim * g * g * (soft ? soft + (1 - soft) * g : g) * Math.max(0, v);
      s[o] = ox + x * r * f; s[o + 1] = oy - y * r * f; s[o + 2] = r; s[o + 3] = v;
    }
    for (let i = 0; i < tri.length; i += 3) {
      const A = tri[i] * 4, B = tri[i + 1] * 4, C = tri[i + 2] * 4, ax = s[A], ay = s[A + 1], bx = s[B], by = s[B + 1], dx = s[C], dy = s[C + 1], area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (area >= 0 || s[A + 2] > 19) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, dx))), y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy))), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, dy))); if (x0 > x1 || y0 > y1) continue;
      const I = 1 / area, ra = s[A + 2], rb = s[B + 2], rc = s[C + 2], va = s[A + 3], vb = s[B + 3], vc = s[C + 3];
      for (let y = y0; y <= y1; y++) for (let x = x0, p = y * w + x0; x <= x1; x++, p++) {
        const u = ((dx - bx) * (y - by) - (dy - by) * (x - bx)) * I, v = ((ax - dx) * (y - dy) - (ay - dy) * (x - dx)) * I, t = 1 - u - v; if (u < -1e-4 || v < -1e-4 || t < -1e-4) continue;
        const r = u * ra + v * rb + t * rc; if (r <= depth[p]) continue; depth[p] = r; warm[p] = u * va + v * vb + t * vc;
      }
    }
  }
  const clear = (e) => { e.warm.fill(0); e.depth.fill(0); e.cover.fill(0); };

  /* The lens does not draw sharp: a small blur makes every edge run through all the bands */
  function soften(e, times = 1) {
    const { w, h } = e;
    for (let t = 0; t < times; t++) {
      const a = e.warm, b = e.next;
      for (let y = 0; y < h; y++) { const o = y * w; b[o] = a[o]; b[o + w - 1] = a[o + w - 1]; for (let x = 1, p = o + 1; x < w - 1; x++, p++) b[p] = (a[p - 1] + a[p + 1]) * .25 + a[p] * .5; }
      for (let y = 0; y < h; y++) { const o = y * w, u = y ? -w : 0, d = y < h - 1 ? w : 0; for (let x = 0, p = o; x < w; x++, p++) a[p] = (b[p + u] + b[p + d]) * .25 + b[p] * .5; }
    }
  }
  /* The sensor forgets slowly: what moved leaves a tail */
  function decay(e, keep) { const { warm, trail } = e; if (!keep) { trail.set(warm); return 0; } let left = 0; for (let i = 0; i < warm.length; i++) { const t = trail[i] * keep, v = warm[i] > t ? warm[i] : t; if (v > .05 && v - warm[i] > .03) left++; warm[i] = trail[i] = v; } return left; }

  /* Bands over blue. blue: a picture of 0…255 of the same size, or null; seed: the grain of this picture */
  function develop(e, { bands = "far", blue = null, light = 1, grain = .03, seed = 0, floor = .055 }) {
    const { w, h, warm, out } = e, T = TABLE[bands]; let r = Math.imul(seed + 1, 2654435761) >>> 0 || 1;
    for (let y = 0, p = 0; y < h; y++) { let run = 0; for (let x = 0; x < w; x++, p++) {
      /* the grain keeps its direction along the line */
      r ^= r << 13; r ^= r >>> 17; r ^= r << 5; run = run * .45 + ((r >>> 0) / 4294967296 - .5); const v = warm[p]; if (v < .012) { out[p] = blue ? BLUE[blue[p] * light | 0] : T[0]; continue; } const q = v + run * grain * (v > floor ? 2 : 1);
      out[p] = q >= floor ? T[q >= 1 ? 1023 : q * 1023 | 0] : blue ? BLUE[blue[p] * light | 0] : T[0];
    } }
    return out;
  }

  /* ---- the four bars ----
     In the film three bars close into a triangle. Here four close into a square on its point. The rhythm is the film's:
     the lower ones first, 0.54 s alone; then the upper ones; 0.75 s to close; 0.2 s closed; then an outline of steel blue. */
  const TIMES = { alone: .54, close: .75, shut: .21, line: .33 }, WHOLE = TIMES.alone + TIMES.close + TIMES.shut + TIMES.line;
  /* size: 1 when closed. Each bar is a band along one side, cut at its ends. Numbers in heights of the picture; the closed mark is .39 high */
  function bars(t) {
    if (t < 0) return []; if (t >= TIMES.alone + TIMES.close + TIMES.shut) { const u = t - (TIMES.alone + TIMES.close + TIMES.shut); return u > .14 && u < .19 ? [] : [0, 1, 2, 3].map((i) => side(i, .195, .024, .008, "line")); }
    const list = [], low = clamp(t / (TIMES.alone + TIMES.close)), high = clamp((t - TIMES.alone) / TIMES.close), ease = (u) => 1 - Math.pow(1 - u, 1.6);
    for (const i of [0, 1]) { const u = ease(low); list.push(side(i, mix(.56, .215, u), mix(.34, .052, u), .014, "bar")); }
    if (t >= TIMES.alone) for (const i of [2, 3]) { const u = ease(high); list.push(side(i, mix(1.02, .215, u), mix(.62, .052, u), .014, "bar")); }
    return list;
  }
  function side(i, r, thick, gap, kind) {
    /* the side goes from one corner to the next; inner edge at r, outer edge at r + thick */
    const R = r + thick * Math.SQRT2, g = gap, c = [[0, 1], [1, 0], [0, -1], [-1, 0]], a = c[(i + 3) % 4], b = c[i], pt = (q, o, d) => [q[0] * d + (o[0] - q[0]) * g, q[1] * d + (o[1] - q[1]) * g];
    return { kind, points: [pt(a, b, r), pt(b, a, r), pt(b, a, R), pt(a, b, R)] };
  }

  const api = { FOV, LINES, BANDS, TABLE, BLUE, TIMES, WHOLE, create, body, clear, soften, decay, develop, bars };
  if (typeof module === "object") module.exports = api; else root.EYE = api;
})(typeof window === "object" ? window : globalThis);
