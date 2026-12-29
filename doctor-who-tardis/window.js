"use strict";
/* The wide monitor: a nebula while the machine is between places, and the place painted out of it, wide strokes first.
   Units of its screen: 1280 x 720. Dots, hatches, grid and nebula are placed as on the photograph after correcting its perspective. */
const WINDOW = (() => {
  const W = 1280, H = 720, TAU = Math.PI * 2, { dice, mix } = SIGNS, make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const DOTS = [...Array(9)].map((_, i) => 331 + i * 76.7), ROWS = [82, 628];

  /* ---- the nebula: burnt white in the middle, cyan at the edge, here and there orange and green. Made once ---- */
  const LOBES = [[790, 325, 300, 150, 1.05], [600, 425, 270, 95, .82], [940, 335, 200, 150, .6], [315, 262, 215, 150, .66], [1000, 540, 210, 120, .5], [310, 450, 180, 95, .42], [600, 120, 330, 80, .42], [772, 520, 60, 100, .62]];
  let cloud = null, clouding = null;
  function* clouds() {
    const w = 360, h = 203, c = make(w, h), g = c.getContext("2d"), im = g.createImageData(w, h), r = dice(19), T = [...Array(4096)].map(r);
    const N = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = T[(i & 63) + (j & 63) * 64], b = T[(i + 1 & 63) + (j & 63) * 64], c = T[(i & 63) + (j + 1 & 63) * 64], d = T[(i + 1 & 63) + (j + 1 & 63) * 64]; return mix(mix(a, b, s), mix(c, d, s), t); };
    const F = (x, y, n) => { let a = .5, v = 0; for (let k = 0; k < n; k++) { v += a * N(x, y); x = x * 2.03 + 7; y = y * 2.03 + 3; a *= .5; } return v; }, RAMP = [[0, 20, 70, 82, 0], [.16, 30, 104, 116, .4], [.3, 74, 178, 196, .82], [.46, 110, 222, 236, .96], [.6, 190, 252, 255, 1], [.67, 255, 255, 255, 1], [9, 255, 255, 255, 1]];
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const x = i * W / w, y = j * H / h, wx = 130 * (F(x / 170, y / 170, 3) - .44), wy = 110 * (F(x / 170 + 30, y / 170 + 9, 3) - .44); let d = 0; for (const [u, v, rx, ry, k] of LOBES) d += k * Math.exp(-(((x + wx - u) / rx) ** 2 + ((y + wy - v) / ry) ** 2) * 1.15);
        d = d * (.3 + 1.35 * F(x / 80 + 3, y / 80, 5)) - .06; const o = (j * w + i) * 4, hue = N(x / 120 + 5, y / 60 + 8); let n = 1; while (d > RAMP[n][0]) n++; const A = RAMP[n - 1], B = RAMP[n], t = Math.max(0, Math.min(1, (d - A[0]) / (B[0] - A[0]))), q = [1, 2, 3, 4].map((k) => mix(A[k], B[k], t));
        const e = Math.max(0, 1 - Math.abs(d - .61) / .055) * (y > 440 ? .9 : hue > .62 ? .7 : 0); if (e > 0) { q[0] = mix(q[0], 255, e); q[1] = mix(q[1], hue > .55 ? 224 : 178, e * .8); q[2] = mix(q[2], 70, e * .8); }
        const green = Math.max(0, 1 - Math.hypot(x - 175, (y - 470) * .55) / 40) * (hue > .3 ? .9 : .4); if (green > 0) { q[0] *= 1 - green; q[1] = mix(q[1], 150, green); q[2] *= 1 - green * .8; q[3] = Math.min(1, q[3] + green * .7); }
        im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = q[3] * 255;
      }
      if (j % 6 === 5) yield;
    }
    g.putImageData(im, 0, 0); cloud = c;
  }
  /* Work on it for `ms`. Gives the picture, or null while it is not ready. */
  function nebula(ms = 1e9) { if (cloud) return cloud; clouding ??= clouds(); const t0 = performance.now(); while (!cloud && performance.now() - t0 < ms) clouding.next(); return cloud; }

  /* ---- the painter ---- */
  const small = make(PLACES.W, PLACES.H), canvas = make(W, H), g = canvas.getContext("2d"); let job = null, done = 0;
  /* Four passes, from wide strokes to thin ones; the thin ones only where there is something to see. Each pass is planned and then painted, in short pieces. */
  function* passes(d, s, fine) {
    PLACES.paint(small, d, s); yield 0; const r = dice(d.hour * 7 + 3), mips = []; let c = small;
    for (let k = 0; k < 4; k++) { const m = make(PLACES.W >> k, PLACES.H >> k), q = m.getContext("2d", { willReadFrequently: true }); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, m.width, m.height); mips.push({ w: m.width, h: m.height, p: q.getImageData(0, 0, m.width, m.height).data }); c = m; } yield .01;
    const at = (m, x, y) => (Math.max(0, Math.min(m.h - 1, y * m.h / H | 0)) * m.w + Math.max(0, Math.min(m.w - 1, x * m.w / W | 0))) * 4, lum = (m, x, y) => { const i = at(m, x, y); return m.p[i] * .3 + m.p[i + 1] * .6 + m.p[i + 2] * .1; }, SHARE = [.02, .1, .26, .56, 1];
    for (const [layer, [size, level, long]] of [[24, 3, 2.6], [12, 2, 2.4], [6, 1, 2.2], [3, 0, 2]].slice(0, fine).entries()) {
      const m = mips[level], wide = mips[Math.min(3, level + 1)], pass = [], step = size * .92, from = SHARE[layer], to = layer === fine - 1 ? 1 : SHARE[layer + 1]; let rows = 0;
      for (let y0 = 20; y0 < H - 14; y0 += step) {
        for (let x0 = 20; x0 < W - 14; x0 += step) {
          const x = x0 + (r() - .5) * step * 1.3, y = y0 + (r() - .5) * step * 1.3, e = Math.max(Math.abs(x / W - .5) * 2.06, Math.abs(y / H - .5) * 2.08, Math.hypot(x / W - .5, y / H - .5) * 1.62); if (e > .93 + r() * .09) continue;
          const i = at(m, x, y); if (layer) { const j = at(wide, x, y), diff = Math.abs(m.p[i] - wide.p[j]) + Math.abs(m.p[i + 1] - wide.p[j + 1]) + Math.abs(m.p[i + 2] - wide.p[j + 2]); if (diff < [0, 7, 20, 26][layer] && r() > [0, .55, .1, 0][layer]) continue; }
          const q = W / m.w, gx = lum(m, x + q, y) - lum(m, x - q, y), gy = lum(m, x, y + q) - lum(m, x, y - q), f = Math.hypot(gx, gy), a = f > 5 ? Math.atan2(gx, -gy) : (r() - .5) * .9, len = size * long * (f > 40 ? .55 : 1) * (.6 + r() * .6), t = 1 + (r() - .5) * [.16, .13, .1, .05][layer];
          pass.push([x, y, Math.cos(a) * len / 2, Math.sin(a) * len / 2, size * (.8 + r() * .5), `rgb(${m.p[i] * t | 0},${m.p[i + 1] * t | 0},${m.p[i + 2] * t | 0})`, e + r() * .7]);
        }
        if (++rows % (layer < 2 ? 8 : 5) === 0) yield from;
      }
      pass.sort((p, q) => p[6] - q[6]); yield from; g.lineCap = "round";
      for (let n = 0; n < pass.length; n++) { const [x, y, dx, dy, w, c] = pass[n]; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx + .01, y + dy); g.stroke(); if (n % 150 === 149) yield mix(from, to, n / pass.length); }
    }
  }
  function plan(d, s, { over = false, fine = 4 } = {}) { if (!over) g.clearRect(0, 0, W, H); job = passes(d, s, fine); done = 0; }
  /* Paint on until `share` is there. Stops after `ms`, so that a slow machine still answers. */
  function paint(share, ms = 12) { const t0 = performance.now(); while (job && done < share) { const n = job.next(); if (n.done) { job = null; done = 1; } else done = Math.max(done, n.value); if (performance.now() - t0 > ms) break; } return done; }

  /* ---- the whole picture. v.way: 0 at rest, on the way up to 1; v.here: how much of the place is painted ---- */
  const STARS = (() => { const r = dice(77), a = []; for (let i = 0; i < 330; i++) { const t = r() * TAU, e = .5 + r() * .62; a.push([640 + 540 * e * Math.cos(t), 385 + 340 * e * Math.sin(t), r() < .13 ? 4 : 1.4 + r() * 1.5, .45 + r() * .55]); } a.push([112, 324, 6, 1]); return a; })();
  function grid(ctx) { ctx.beginPath(); const bend = (x, y) => [x, y + 13 * (y - 360) / 300 * (1 - ((x - 640) / 500) ** 2)]; for (const x of [106, 240, 373, 506, 640, 773, 906, 1040, 1173]) { ctx.moveTo(x, 30); ctx.lineTo(x, 690); } for (let y = 23; y < 720; y += 84) for (let x = 90; x <= 1190; x += 50) { const [u, v] = bend(x, y); x === 90 ? ctx.moveTo(u, v) : ctx.lineTo(u, v); } ctx.stroke(); }
  function hatch(ctx, a) { ctx.strokeStyle = `rgba(226,236,238,${a})`; ctx.lineWidth = 2.2; ctx.beginPath(); for (const [x, y, s] of [[127, 188, 1], [1046, 180, -1], [127, 512, -1], [1048, 508, 1]]) for (let i = 0; i < 7; i++) { const u = x + i * 14.5; ctx.moveTo(s > 0 ? u : u + 17, y); ctx.lineTo(s > 0 ? u + 17 : u, y + 24); } ctx.stroke(); }
  function screen(ctx, v) {
    const f = ctx.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#2f3f4b"); f.addColorStop(.4, "#1d2a33"); f.addColorStop(.75, "#242d37"); f.addColorStop(1, "#2b2f4c"); ctx.fillStyle = f; ctx.fillRect(0, 0, W, H);
    const n = cloud, z = v.way; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    const veil = (k, a, turn) => { if (a <= .01 || !n) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(690, 360); ctx.rotate(turn); ctx.scale(k, k); ctx.drawImage(n, -690, -360, W, H); ctx.restore(); };
    if (v.here < .9) { const out = 1 - v.here / .9; if (z <= 0 || z >= 1) veil(1, out, 0); else { const k = z * 3, i = k % 1, e = k < 1 ? 1 : 0; veil(1 + i * i * 2.6, (1 - i) * out, z * .9); veil(.45 + .55 * i, i * out, z * .9 - .3); if (!e) veil(1 + (i + .5) * 2.2, .3 * (1 - i) * out, -z); } }
    ctx.fillStyle = "#f2fbff"; const far = z > 0 && z < 1 ? 1 : 0; for (const [x, y, s, a] of STARS) { ctx.globalAlpha = a * (1 - .8 * v.here); if (far) { const k = 1 + ((z * 3 + a) % 1) * .8, l = 1 + .1 * Math.sin(z * Math.PI), px = 640 + (x - 640) * k, py = 360 + (y - 360) * k; ctx.strokeStyle = "#e6fbff"; ctx.lineWidth = s; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(640 + (px - 640) * l, 360 + (py - 360) * l); ctx.stroke(); } else ctx.fillRect(x, y, s, s); }
    ctx.globalAlpha = 1; if (v.here > 0) ctx.drawImage(canvas, 0, 0);
    ctx.strokeStyle = `rgba(190,235,240,${v.here > .5 ? .09 : .2})`; ctx.lineWidth = 1; grid(ctx); hatch(ctx, .8);
    const lit = z > 0 && z < 1 ? Math.floor(z * 19) : 18; for (const [row, y] of ROWS.entries()) DOTS.forEach((x, i) => { const on = row * 9 + i < lit, q = ctx.createRadialGradient(x, y, 2, x, y, 13); q.addColorStop(0, on ? "#ff5a43cc" : "#6b2f2c55"); q.addColorStop(1, "#ff3a2a00"); ctx.fillStyle = q; ctx.fillRect(x - 13, y - 13, 26, 26); ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fillStyle = on ? "#f8412f" : "#4a2a2c"; ctx.fill(); if (on) { ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fillStyle = "#ff9b84"; ctx.fill(); } });
    for (const [x, y, c, a] of v.glints ?? []) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, 5, 1.8, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  }

  /* ---- the metal of both monitors, drawn when the size changes ---- */
  function brushed(ctx, x, y, w, h, seed) { const r = dice(seed); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); for (let i = 0; i < h * 1.6; i++) { ctx.fillStyle = r() < .5 ? "rgba(255,255,255,.022)" : "rgba(20,26,34,.018)"; ctx.fillRect(x + (r() - .3) * w, y + r() * h, w * (.2 + r() * .7), .8 + r()); } ctx.restore(); }
  const fill = (ctx, dir, ...stops) => { const g = ctx.createLinearGradient(...dir); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  /* Aluminium: units of the first screen, 1000 x 800 at (0, 0), and the frame around it. */
  function aluminium(ctx) {
    const box = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
    ctx.save(); ctx.shadowColor = "#000c"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; box(-130, -128, 1250, 1130, [26, 26, 8, 8]); ctx.fillStyle = "#888d92"; ctx.fill(); ctx.restore();
    box(-130, -128, 1250, 960, [26, 26, 0, 0]); ctx.fillStyle = fill(ctx, [-130, -128, 700, 832], [0, "#d3d6db"], [.12, "#b4b8c1"], [.5, "#9da2ab"], [1, "#b2b6bf"]); ctx.fill(); ctx.fillStyle = fill(ctx, [0, -128, 0, -96], [0, "#eef1f3"], [.4, "#c3c8cd"], [1, "#a8aeb600"]); box(-130, -128, 1250, 40, [26, 26, 0, 0]); ctx.fill(); brushed(ctx, -128, -120, 1246, 950, 3);
    /* the curved part under the screen, which leans towards the visitor, and the round bar at its foot */
    ctx.fillStyle = "#1a1d20"; ctx.fillRect(-130, 832, 1250, 4); ctx.beginPath(); ctx.moveTo(-130, 836); ctx.lineTo(1120, 836); ctx.quadraticCurveTo(1122, 950, 1160, 1010); ctx.lineTo(-170, 1010); ctx.quadraticCurveTo(-132, 950, -130, 836); ctx.fillStyle = fill(ctx, [0, 836, 0, 1010], [0, "#8d929a"], [.25, "#a9aeb5"], [.6, "#dde0e2"], [.8, "#b9bdc2"], [1, "#83888e"]); ctx.fill(); brushed(ctx, -120, 838, 1230, 160, 5);
    box(-172, 1010, 1336, 92, [10, 10, 30, 30]); ctx.fillStyle = fill(ctx, [0, 1010, 0, 1102], [0, "#5c6067"], [.08, "#b4b8bd"], [.35, "#d3d6d8"], [.6, "#9ba0a7"], [1, "#4a4e56"]); ctx.fill(); brushed(ctx, -165, 1014, 1322, 60, 8); ctx.fillStyle = "#14171a"; ctx.fillRect(-164, 1008, 1320, 3.5);
    /* the step down to the glass */
    for (const [m, r, c] of [[38, 20, "#7a8088"], [30, 15, "#d2d6d9"], [22, 11, "#6b7079"], [8, 5, "#30353b"]]) { box(-m, -m * .8, 1000 + 2 * m, 800 + m * 1.6, r); ctx.fillStyle = c; ctx.fill(); }
    /* two plugs and a cable on the lip */
    const plug = (x, y, w, h) => { ctx.fillStyle = fill(ctx, [0, y, 0, y + h], [0, "#7b8087"], [.3, "#f1f3f4"], [.55, "#b2b6bb"], [1, "#50545b"]); box(x, y, w, h, 5); ctx.fill(); ctx.fillStyle = "#0003"; for (let i = 1; i < 5; i++) ctx.fillRect(x + w * i / 5, y + 3, 2.5, h - 6); };
    ctx.strokeStyle = "#121416"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1010, 956); ctx.bezierCurveTo(1080, 990, 1130, 930, 1168, 1000); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-120, 984); ctx.lineTo(850, 986); ctx.stroke(); plug(850, 934, 84, 52); plug(940, 938, 78, 46); plug(1000, 878, 74, 40); plug(1080, 872, 62, 52);
  }
  /* The light grey frame of the wide one, with a rail at each side. */
  function grey(ctx) {
    ctx.lineCap = "round"; ctx.lineJoin = "round"; for (const [x, s] of [[-72, -1], [1352, 1]]) for (const [w, c] of [[24, "#23282a"], [18, "#8e979a"], [7, "#eef4f3"]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - s * 10, 170); ctx.lineTo(x + s * 58, 170); ctx.quadraticCurveTo(x + s * 84, 170, x + s * 84, 198); ctx.lineTo(x + s * 84, 560); ctx.quadraticCurveTo(x + s * 84, 588, x + s * 58, 588); ctx.lineTo(x - s * 10, 588); ctx.stroke(); }
    ctx.save(); ctx.shadowColor = "#000c"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16; ctx.fillStyle = fill(ctx, [0, -60, 0, 816], [0, "#c6c5c2"], [.5, "#bebdbb"], [1, "#adacab"]); ctx.beginPath(); ctx.roundRect(-74, -62, 1428, 878, 7); ctx.fill(); ctx.restore(); brushed(ctx, -72, -58, 1424, 870, 12); ctx.fillStyle = "#e4e3e0"; ctx.fillRect(-72, -62, 1424, 5); ctx.fillStyle = "#77787a"; ctx.fillRect(-7, -7, 1294, 734); ctx.fillStyle = "#15191d"; ctx.fillRect(-4, -4, 1288, 728);
  }
  return { W, H, plan, paint, screen, aluminium, grey, nebula, make, get busy() { return !!job; } };
})();
