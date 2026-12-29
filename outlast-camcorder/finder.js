"use strict";
/* The picture in the viewfinder. The meadow was rendered once (bake/meadow.c) in two layers: what the moon shows and what the
   camera's lamp shows. Here they are mixed for one direction and one zoom, with the tone curve measured on the captures, the
   dark corners and the grain. No WebGL: a small picture, 256 000 points or less, that the browser enlarges. */
(function (root) {
  const PANO = { az: -75, el: 27, ppd: 28 };
  const SPOTS = { owl: { az: -31.7, el: 14.3, ppd: 64, n: 6 }, hedgehog: { az: -54.2, el: -13, ppd: 60, n: 6 }, deer: { az: 35.6, el: .5, ppd: 64, n: 6 }, punt: { az: 7, el: -5.5, ppd: 35.2, n: 6 } };
  /* grey -> colour of the night view, measured on two captures; and moonlight without it, which is ours */
  const NIGHT_TONE = [[0, 0, 2, 1], [24, 14, 36, 23], [48, 33, 62, 48], [72, 51, 90, 70], [96, 72, 116, 93], [120, 95, 141, 118], [144, 118, 165, 142], [168, 144, 188, 163], [192, 170, 211, 186], [216, 195, 234, 215], [240, 234, 251, 246], [255, 250, 255, 252]];
  const MOON_TONE = [[0, 1, 2, 4], [40, 19, 25, 36], [90, 62, 76, 94], [160, 135, 150, 164], [255, 238, 240, 236]];
  const ramp = (tone) => { const out = new Uint32Array(256); let j = 0; for (let i = 0; i < 256; i++) { while (tone[j + 1][0] < i) j++; const [a, b] = [tone[j], tone[j + 1]], k = (i - a[0]) / (b[0] - a[0]), c = (n) => Math.round(a[n] + (b[n] - a[n]) * k); out[i] = 0xff000000 | c(3) << 16 | c(2) << 8 | c(1); } return out; };
  const NIGHT = ramp(NIGHT_TONE), DAY = ramp(MOON_TONE), SQUARE = new Float32Array(256), OUT = new Uint8Array(4097);
  for (let i = 0; i < 256; i++) SQUARE[i] = (i / 255) ** 2; for (let i = 0; i <= 4096; i++) OUT[i] = Math.round(255 * Math.pow(i / 4096, .85));
  /* grain: a fixed cloth of noise that is laid somewhere else in each picture; longer along the lines, as measured */
  const CLOTH = 512, grain = new Int8Array(CLOTH * CLOTH);
  { let s = 1; const r = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, raw = new Float32Array(CLOTH * CLOTH); for (let i = 0; i < raw.length; i++) raw[i] = r() + r() + r() - 1.5; for (let i = 0; i < raw.length; i++) grain[i] = Math.max(-127, Math.min(127, 62 * (raw[i] + .55 * raw[(i + 1) % raw.length]))); }

  const planes = {}; let ready = false;
  /* Chrome sometimes takes a large picture from its cache and then says it cannot be decoded; asked again under another address, it can. */
  function picture(url, again = 2) {
    const im = new Image(), out = new Promise((ok, no) => { im.onload = () => ok(im); im.onerror = () => again ? ok(picture(url + "?", again - 1)) : no(new Error(url)); }); im.src = url; return out;
  }
  async function plane(url) {
    const im = await picture(url); const w = im.naturalWidth, h = im.naturalHeight, data = new Uint8Array(w * h), c = document.createElement("canvas"), step = 1024; c.width = w; c.height = step; const x = c.getContext("2d", { willReadFrequently: true });
    for (let y = 0; y < h; y += step) { const n = Math.min(step, h - y); x.drawImage(im, 0, y, w, n, 0, 0, w, n); const p = x.getImageData(0, 0, w, n).data; for (let i = 0, o = y * w; i < w * n; i++) data[o + i] = p[i * 4]; }
    c.width = c.height = 0; return { w, h, data };
  }
  async function load(base) {
    planes.moon = await plane(base + "moon.webp"); planes.lamp = await plane(base + "lamp.webp"); ready = true;
    return Promise.all(Object.keys(SPOTS).map(async (id) => { planes[id] = await plane(base + id + ".webp"); }));   /* the animals may come a moment later */
  }

  let W = 0, H = 0, image, pixels, M, L, tmp, cols = [], rows = [];
  function size(ctx, w, h) { if (W === w && H === h && image) return; W = w; H = h; image = ctx.createImageData(w, h); pixels = new Uint32Array(image.data.buffer); M = new Uint8Array(w * h); L = new Uint8Array(w * h); tmp = new Uint8Array(w * h); cols = new Int32Array(w * 2); rows = new Int32Array(h * 2); }
  /* points of a row or column of the picture inside a plane: whole part, and 0–256 of the next point */
  function map(out, n, first, step, max) { for (let i = 0; i < n; i++) { let p = first + step * i; p = p < 0 ? 0 : p > max - 1.01 ? max - 1.01 : p; out[i * 2] = p; out[i * 2 + 1] = (p - (p | 0)) * 256; } }
  function copy(out, src, w, top) {
    for (let y = 0, o = 0; y < H; y++) { const r = (top + rows[y * 2]) * w, fy = rows[y * 2 + 1], gy = 256 - fy; for (let x = 0; x < W; x++, o++) { const i = r + cols[x * 2], fx = cols[x * 2 + 1], gx = 256 - fx; out[o] = ((src[i] * gx + src[i + 1] * fx) * gy + (src[i + w] * gx + src[i + w + 1] * fx) * fy) >> 16; } }
  }
  /* an animal: the same place again with somebody in it, in finer detail, laid over the meadow with a soft edge */
  function lay(id, a, b, k, all, view, s) {
    const p = planes[id], q = SPOTS[id]; if (!p || all <= 0) return; const fw = p.w / q.n, fh = p.h / 2, x0 = ((q.az - view.az) / view.hf + .5) * W, y0 = ((view.el - q.el) / view.vf + .5) * H, x1 = x0 + fw / q.ppd / view.hf * W, y1 = y0 + fh / q.ppd / view.vf * H;
    const ax = Math.max(0, Math.ceil(x0)), bx = Math.min(W, Math.floor(x1)), ay = Math.max(0, Math.ceil(y0)), by = Math.min(H, Math.floor(y1)), step = s * q.ppd, A = a * fw | 0, B = b * fw | 0, soft = 44, kk = k * 256 | 0, d = p.data;
    for (let y = ay; y < by; y++) { const v = Math.min((y - y0) * step, fh - 1.01), vy = v | 0, fy = v - vy, ey = Math.min(v, fh - 1 - v) / soft; for (let x = ax; x < bx; x++) {
      const u = Math.min((x - x0) * step, fw - 1.01), ux = u | 0, fx = u - ux, e = Math.min(1, ey, Math.min(u, fw - 1 - u) / soft) * all; if (e <= 0) continue; const o = y * W + x, i = vy * p.w + ux, c0 = (1 - fx) * (1 - fy), c1 = fx * (1 - fy), c2 = (1 - fx) * fy, c3 = fx * fy;
      for (let l = 0; l < 2; l++) { const i0 = i + (l ? fh * p.w : 0), g = (j) => d[j] * c0 + d[j + 1] * c1 + d[j + p.w] * c2 + d[j + p.w + 1] * c3, v2 = kk >= 256 ? g(i0 + B) : (g(i0 + A) * (256 - kk) + g(i0 + B) * kk) / 256, t = l ? L : M; t[o] += (v2 - t[o]) * e; }
    } }
  }
  function blur(p, r) {   /* out of focus while the camera turns */
    const n = 2 * r + 1; for (let y = 0; y < H; y++) { const o = y * W; let s = p[o] * (r + 1); for (let x = 0; x < r; x++) s += p[o + x]; for (let x = 0; x < W; x++) { s += p[o + Math.min(W - 1, x + r)] - p[o + Math.max(0, x - r - 1)] * (x ? 1 : 0) - (x ? 0 : p[o]); tmp[o + x] = s / n; } }
    for (let x = 0; x < W; x++) { let s = tmp[x] * (r + 1); for (let y = 0; y < r; y++) s += tmp[y * W + x]; for (let y = 0; y < H; y++) { s += tmp[Math.min(H - 1, y + r) * W + x] - (y ? tmp[Math.max(0, y - r - 1) * W + x] : tmp[x]); p[y * W + x] = s / n; } }
  }

  const corner = new Float32Array(1025), beam = new Float32Array(1025);
  function draw(ctx, w, h, view) {
    size(ctx, w, h); if (!ready) { ctx.fillStyle = "#010302"; ctx.fillRect(0, 0, w, h); return false; }
    const s = view.hf / W, m = planes.moon; map(cols, W, (view.az - view.hf / 2 - PANO.az) * PANO.ppd, s * PANO.ppd, m.w); map(rows, H, (PANO.el - view.el - view.vf / 2) * PANO.ppd, view.vf / H * PANO.ppd, m.h);
    copy(M, m.data, m.w, 0); if (view.lamp) copy(L, planes.lamp.data, m.w, 0); else L.fill(0);
    for (const id in view.poses) { const p = view.poses[id]; if (p) lay(id, p[0], p[1], p[2], p[3] ?? 1, view, s); }
    const r = Math.round(view.blur * 5 * W / 640); if (r > 0) { blur(M, r); if (view.lamp) blur(L, r); }
    /* less light for what is close, so that it does not burn out. Corners: black, as on the captures; the lamp lights a round part of the picture that fills it when zoomed in */
    const half = Math.hypot(view.hf, view.vf) / 2; for (let i = 0; i <= 1024; i++) { const q = Math.sqrt(i / 1024), a = q * half, c = Math.min(1, Math.max(0, (.96 - q) / .74)), b = Math.min(1, Math.max(0, (31 - a) / 24)); corner[i] = c * c * (3 - 2 * c); beam[i] = b * b * (3 - 2 * b); }
    const mg = view.lamp ? 3400 * view.moon + 120 : 7400 * view.moon + 650, near = Math.min(1, Math.max(0, (-10.5 - view.el) / 5)), lg = view.lamp ? 11900 * (1 - .4 * near) : 0, tone = view.lamp ? NIGHT : DAY, gx = view.still ? 0 : Math.random() * CLOTH | 0, gy = view.still ? 0 : Math.random() * CLOTH | 0, loud = view.lamp ? 30 : 19;
    for (let y = 0, o = 0; y < H; y++) { const dy = (y / (H - 1) - .5) * 2, ry = dy * dy * .5 * 1024, row = ((y + gy) % CLOTH) * CLOTH; for (let x = 0; x < W; x++, o++) {
      const dx = (x / (W - 1) - .5) * 2, q = ry + dx * dx * 512 | 0; let v = (SQUARE[M[o]] * mg + SQUARE[L[o]] * lg * beam[q]) * corner[q]; v = OUT[v > 4096 ? 4096 : v | 0];
      const n = v + (grain[row + (x + gx) % CLOTH] * (loud + v * .1) >> 7) * (.25 + .75 * corner[q]); pixels[o] = tone[n < 0 ? 0 : n > 255 ? 255 : n | 0];
    } }
    ctx.putImageData(image, 0, 0);
    if (view.glow > 0) { ctx.globalCompositeOperation = "lighter"; for (const [az, el] of view.glows) { const x = ((az - view.az) / view.hf + .5) * W, y = ((view.el - el) / view.vf + .5) * H, z = W / view.hf, big = Math.max(5, z * .55), g = ctx.createRadialGradient(x, y, 0, x, y, big); g.addColorStop(0, `rgba(190,255,120,${view.glow})`); g.addColorStop(.12, `rgba(120,235,60,${.75 * view.glow})`); g.addColorStop(.4, `rgba(50,130,30,${.2 * view.glow})`); g.addColorStop(1, "rgba(10,40,5,0)"); ctx.fillStyle = g; ctx.fillRect(x - big, y - big, 2 * big, 2 * big); } ctx.globalCompositeOperation = "source-over"; }
    if (view.lamp && view.moths) { ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round"; for (const [x, y, dx, dy, a, t] of view.moths) { ctx.strokeStyle = `rgba(200,235,215,${a})`; ctx.lineWidth = t * W / 640; ctx.beginPath(); ctx.moveTo(x * W, y * H); ctx.lineTo((x + dx) * W, (y + dy) * H); ctx.stroke(); } ctx.globalCompositeOperation = "source-over"; }
    return true;
  }
  root.FINDER = { load, draw, planes, SPOTS, get ready() { return ready; } };
})(window);
