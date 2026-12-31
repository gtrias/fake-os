"use strict";
/* The cloud forest without its warmth: one ring of 360 degrees, painted once from numbers, in two layers. No DOM.
   In the film the forest is an ordinary film shot, turned into a "blue negative": sky and pale bark blue, leaves and shade black. */
(function (root) {
  const P = typeof module === "object" ? require("./people.js") : root.PEOPLE, { clamp, mix, smooth, noise } = P;
  const W = 2688, H = 470, DEG = W / 360, TAU = Math.PI * 2;

  /* Places to hide. az: degrees round the ring; feet: metres under the eye; far: metres away; kind: what grows in front */
  const PLACES = [
    { az: 24, far: 4.6, kind: "fig", name: "behind the wide fig" }, { az: 71, far: 4.2, kind: "fern", name: "in the tall ferns" }, { az: 118, far: 4.9, kind: "log", name: "under the fallen trunk" },
    { az: 163, far: 4.4, kind: "leaves", name: "behind the big leaves" }, { az: 207, far: 4.7, kind: "cane", name: "in the canes" }, { az: 252, far: 4.3, kind: "roots", name: "between the roots" }, { az: 297, far: 4.8, kind: "vines", name: "behind the vines" }, { az: 338, far: 4.5, kind: "fern", name: "by the spring" },
  ];

  function make(seed = 7) {
    let r = seed * 7919 + 1; const rnd = () => { r = Math.imul(r ^ r >>> 15, 2246822519) + 0x9e3779b9 | 0; let t = Math.imul(r ^ r >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; }, span = (a, b) => a + rnd() * (b - a);
    const back = new Float32Array(W * H), front = new Float32Array(W * H), cover = new Float32Array(W * H);
    const wrap = (x) => (x % W + W) % W;
    /* tone, into the layer; the front layer also covers */
    const put = (layer, x, y, tone, a) => { if (y < 0 || y >= H) return; const p = y * W + wrap(x); if (layer === front) { if (a > cover[p]) cover[p] = a; } layer[p] = mix(layer[p], tone, a); };
    /* a leaf: a pointed ellipse with a paler rib */
    function leaf(layer, cx, cy, len, wide, turn, tone) {
      const c = Math.cos(turn), s = Math.sin(turn), R = Math.ceil(len);
      for (let y = Math.floor(cy - R); y <= cy + R; y++) { if (y < 0 || y >= H) continue; for (let x = Math.floor(cx - R); x <= cx + R; x++) { const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / len, v = (dy * c - dx * s) / wide, k = u * u, q = Math.abs(v) - (1 - k) * (1 - .35 * u); if (k > 1 || q > .1) continue; put(layer, x, y, tone + (Math.abs(v) < .12 ? .13 : 0) + (v > .4 ? .06 : 0), clamp(.5 - q * 3)); } }
    }
    /* a stem or trunk through points [x, y, half width] */
    function stem(layer, pts, tone, streak = 0) {
      for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay, ar] = pts[i], [bx, by, br] = pts[i + 1], R = Math.max(ar, br) + 2, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
        for (let y = Math.max(0, Math.floor(Math.min(ay, by) - R)); y <= Math.min(H - 1, Math.max(ay, by) + R); y++) for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) {
          const t = clamp(((x - ax) * dx + (y - ay) * dy) / L), ex = x - ax - dx * t, ey = y - ay - dy * t, w = mix(ar, br, t), d = Math.sqrt(ex * ex + ey * ey), a = clamp(w - d + .5); if (!a) continue;
          const o = (ex * dy - ey * dx) / Math.sqrt(L) / w; put(layer, x, y, tone + (streak ? streak * (noise(o * 5 + ax, (t + i) * 3.2, ay) - .5) * 1.6 + streak * .5 * Math.pow(Math.max(0, o), 3) : 0), a);
        } }
    }
    const crook = (x, y0, y1, w0, w1, lean, wild) => { const n = 7, o = []; let dx = 0; for (let i = 0; i <= n; i++) { const t = i / n; o.push([x + lean * t + dx, mix(y0, y1, t), mix(w0, w1, t)]); dx += (rnd() - .5) * wild; } return o; };
    const clump = (layer, x, y, rx, ry, count, len, tone, hang = 0) => { for (let i = 0; i < count; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()), l = len * span(.55, 1.25); leaf(layer, x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, l, l * span(.26, .46), hang ? hang + span(-.7, .7) : rnd() * TAU, tone + span(-.04, .07)); } };

    /* two sheets of fine texture, one a sixth of the ring wide and one a seventh, so that together they never repeat */
    const sheet = (n, sx, sy, o) => { const w = W / n, t = new Float32Array(w * H); for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < w; x++, p++) { const a = x / w * TAU, R = w / sx / TAU; t[p] = noise(Math.cos(a) * R + o, y / sy, Math.sin(a) * R + o); } return (x, y) => t[y * w + x % w]; };
    const fine = sheet(6, 5.2, 2.6, 60), rough = sheet(7, 15, 6.5, 140);

    /* the pale far away: sky between leaves, mist */
    for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const a = x / W * TAU, deep = smooth(.46, .8, noise(Math.cos(a) * 9 + 40, y / 47, Math.sin(a) * 9 + 40) + (y / H - .5) * .2); for (let j = y; j < Math.min(H, y + 4); j++) for (let i = x; i < x + 4; i++) back[j * W + i] = .88 - deep * .5; }
    /* far foliage in black clouds, then trunks and lianas, then the ground */
    for (let i = 0; i < 34; i++) { const x = rnd() * W, y = span(20, H * .75), rx = span(30, 95), ry = span(24, 70); clump(back, x, y, rx, ry, 55 + rx * 1.2 | 0, span(6, 12), .16); clump(back, x + 10, y - 8, rx, ry, 22, 8, .74); }
    for (let i = 0; i < 30; i++) stem(back, crook(rnd() * W, -5, H * span(.7, .95), span(.8, 2), span(.8, 2.2), span(-40, 40), 22), span(.2, .5));
    for (let i = 0; i < 15; i++) { const w = span(6, 17), x = i / 15 * W + span(-50, 50), dark = i % 3 !== 1; stem(back, crook(x, -10, H * .86, w * .8, w * 1.25, span(-46, 46), 7), dark ? .1 : .62, dark ? .12 : .5); if (dark) clump(back, x, span(60, 260), 26, 70, 26, 9, .1); }
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = span(0, 200); let a = span(0, TAU), px = x, py = y; const o = [[x, y, 2]]; for (let k = 0; k < 6; k++) { a += span(-.7, .7); px += Math.cos(a) * 22; py += Math.abs(Math.sin(a)) * 24; o.push([px, py, 1.9 - k * .22]); } stem(back, o, .14); }
    for (let x = 0; x < W; x++) { const a = x / W * TAU, top = H * (.735 + .06 * (noise(Math.cos(a) * 5 + 9, 3, Math.sin(a) * 5 + 9) - .5) + .03 * (noise(Math.cos(a) * 24 + 90, 3, Math.sin(a) * 24 + 90) - .5));
      for (let y = Math.floor(top); y < H; y++) { const n = noise(Math.cos(a) * 11 + 40, (y - top) / 19, Math.sin(a) * 11 + 40), n2 = rough(x, y); back[y * W + x] = mix(back[y * W + x], n * .75 + n2 * .25 > .52 ? .66 + n2 * .2 : .1, clamp((y - top) / 3)); } }
    for (let i = 0; i < 90; i++) { const x = rnd() * W, y = H * span(.7, .98); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .38 + span(-.1, .1), l = span(14, 30); leaf(back, x + Math.cos(a) * l * .8, y + Math.sin(a) * l * .8, l, 2.6, a, i % 3 ? .12 : .7); } }

    /* in front of the hiding places */
    const mid = H / 2, X = (p) => p.az * DEG, frond = (x, y, len, a, tone) => { const o = []; let px = x, py = y, b = a; for (let k = 0; k <= 12; k++) { o.push([px, py, 1.7 - k * .1]); if (k > 1) for (const s of [-1, 1]) leaf(front, px + Math.cos(b + s * 1.15) * (13 - k * .8), py + Math.sin(b + s * 1.15) * (13 - k * .8), 14 - k * .85, 3, b + s * 1.05, tone + (s > 0 ? .05 : 0)); px += Math.cos(b) * len / 12; py += Math.sin(b) * len / 12; b += (Math.cos(a) >= 0 ? 1 : -1) * .075; } stem(front, o, tone); };
    PLACES.forEach((p, i) => {
      const x = X(p);
      if (p.kind === "fig") { stem(front, [[x - 34, -10, 25], [x - 30, 160, 27], [x - 32, 300, 32], [x - 42, H + 10, 52]], .1, .2); stem(front, [[x - 14, 150, 5], [x - 8, 290, 6], [x + 14, H, 12]], .16, .3); clump(front, x - 30, 60, 60, 40, 46, 13, .1, 1.4); }
      if (p.kind === "fern") { for (let k = 0; k < 26; k++) frond(x + span(-88, 88), mid + 150 + span(-14, 26), span(96, 176), -Math.PI / 2 + span(-.75, .75), k % 4 ? .1 : .5); }
      if (p.kind === "log") { stem(front, [[x - 190, mid - 62, 22], [x - 60, mid + 8, 25], [x + 70, mid + 78, 27], [x + 200, mid + 150, 30]], .24, .85); clump(front, x + 84, mid + 60, 60, 34, 50, 11, .1); clump(front, x - 90, mid - 20, 40, 26, 24, 10, .12); }
      if (p.kind === "leaves") { for (const [dx, dy, l, a] of [[-56, 66, 66, -1.2], [40, 84, 72, -1.9], [-6, 120, 62, -1.5], [70, 30, 54, 2.5], [-84, 8, 52, .5], [14, 44, 44, -.6], [-34, 26, 46, -2.4], [26, 116, 60, -1.1]]) { leaf(front, x + dx, mid + dy, l, l * .36, a, .11); stem(front, [[x + dx - Math.cos(a) * l, mid + dy - Math.sin(a) * l, 2], [x + dx * .5, mid + 190, 3]], .1); } }
      if (p.kind === "cane") for (let k = 0; k < 15; k++) { const cx = x - 98 + k * 14 + span(-4, 4), w = span(3, 5.4); stem(front, [[cx + span(-12, 12), -8, w], [cx, H + 8, w]], k % 3 ? .1 : .62, .25); if (k % 2) clump(front, cx, span(60, 200), 14, 40, 9, 13, .1, 1.1); }
      if (p.kind === "roots") for (const [a, b, c, d, w] of [[-94, -30, -52, 230, 13], [-52, -10, -20, 240, 9], [20, -40, 52, 230, 12], [64, -60, 112, 230, 15], [-14, 60, 22, 240, 8], [-30, 6, 34, 236, 10], [30, 4, -34, 236, 10]]) stem(front, [[x + a, mid + b, w * .5], [x + mix(a, c, .4) - 8, mid + mix(b, d, .35), w * .8], [x + c, mid + d, w]], .12, .3), clump(front, x, mid + 92, 70, 26, 5, 10, .1);
      if (p.kind === "vines") { for (let k = 0; k < 11; k++) { const cx = x - 84 + k * 16 + span(-5, 5); stem(front, crook(cx, -8, mid + span(60, 170), 2, 2.6, span(-20, 20), 13), .12); clump(front, cx, span(120, 290), 9, 60, 17, 10, .1, 1.5); } }
      clump(front, x + (i % 2 ? 120 : -122), mid + 70, 36, 60, 34, 12, .1);
    });
    /* nothing in a forest is one tone: light through leaves, bark, wet stones */
    for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) { const t = (fine(x, y) - .5) * .5 + (rough(x, y) - .5) * .85; back[p] += t * (back[p] > .5 ? .62 : .42); front[p] += t * .3; }
    /* A film shot is soft: one small blur. Then the negative is hard: greys go to black or to blue. */
    const blur = (a) => { const b = new Float32Array(a.length); for (let y = 0; y < H; y++) for (let x = 0, o = y * W; x < W; x++) b[o + x] = (a[o + (x + W - 1) % W] + a[o + (x + 1) % W]) * .25 + a[o + x] * .5; for (let y = 0; y < H; y++) { const u = y ? -W : 0, d = y < H - 1 ? W : 0; for (let x = 0, o = y * W; x < W; x++) a[o + x] = (b[o + x + u] + b[o + x + d]) * .25 + b[o + x] * .5; } };
    /* front tones under a soft edge must be the leaf, not the empty layer */
    blur(back); blur(back); blur(cover);
    const bytes = (a, hard) => { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = 255 * clamp(hard ? mix(a[i], smooth(.12, .74, a[i]), .75) : a[i]); return o; };
    return { back: bytes(back, true), front: bytes(front, true), cover: bytes(cover) };
  }

  /* What the eye sees of it. az, el: degrees; zoom; smear: px along the line. Writes the blue picture, and takes the warmth away behind leaves */
  function look(f, e, blue, { az, el, zoom, smear = 0 }) {
    const { w, h, warm, cover } = e, k = h / 250, cx = az * DEG, cy = H / 2 - el * DEG;
    const zb = zoom * k, zf = (1 + (zoom - 1) * 1.25) * k, { back, front } = f, C = f.cover, col = new Int32Array(w * 2), frac = new Float32Array(w * 2);
    for (let x = 0; x < w; x++) for (let q = 0; q < 2; q++) { const s = cx + (x - w / 2) / (q ? zf : zb), i = Math.floor(s); col[q * w + x] = (i % W + W) % W; frac[q * w + x] = s - i; }
    for (let y = 0, p = 0; y < h; y++) {
      const sb = clamp(cy + (y - h / 2) / zb, 0, H - 1.01), sf = clamp(cy + (y - h / 2) / zf, 0, H - 1.01), ib = Math.floor(sb), jf = Math.floor(sf), vb = sb - ib, vf = sf - jf, ob = ib * W, of = jf * W;
      for (let x = 0; x < w; x++, p++) {
        let a = col[x], b = a + 1 === W ? 0 : a + 1, u = frac[x]; const g = (back[ob + a] * (1 - u) + back[ob + b] * u) * (1 - vb) + (back[ob + W + a] * (1 - u) + back[ob + W + b] * u) * vb;
        a = col[w + x]; b = a + 1 === W ? 0 : a + 1; u = frac[w + x]; const c = ((C[of + a] * (1 - u) + C[of + b] * u) * (1 - vf) + (C[of + W + a] * (1 - u) + C[of + W + b] * u) * vf) / 255;
        if (c > .004) { const t = (front[of + a] * (1 - u) + front[of + b] * u) * (1 - vf) + (front[of + W + a] * (1 - u) + front[of + W + b] * u) * vf; blue[p] = g + (t - g) * c; warm[p] *= 1 - c; cover[p] = c * 255; } else blue[p] = g;
      }
    }
    const R = Math.min(24, Math.round(smear)); if (R > 0) { const row = new Uint8Array(w); for (let y = 0; y < h; y++) { const o = y * w; row.set(blue.subarray(o, o + w)); let sum = 0; for (let i = -R; i <= R; i++) sum += row[clamp(i, 0, w - 1)]; for (let x = 0; x < w; x++) { blue[o + x] = sum / (2 * R + 1); sum += row[Math.min(w - 1, x + R + 1)] - row[Math.max(0, x - R)]; } } }
  }
  const api = { W, H, DEG, PLACES, make, look };
  if (typeof module === "object") module.exports = api; else root.FOREST = api;
})(typeof window === "object" ? window : globalThis);
