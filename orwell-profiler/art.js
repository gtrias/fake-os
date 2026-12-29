"use strict";
/* MIRALL — drawings. Everything here is our own: the desk of triangles, the portraits, the pictures and the icons.
   A drawing is painted with a few soft shapes on a small canvas; points are thrown on it, more of them on its edges;
   the triangles between the points take the colour below them. Outlines give points too, so that they stay straight. Sharp details (eyes, glasses) go on top.
   Only the way of drawing follows the frames; no picture of the game is traced. */
(() => {
  const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* Bowyer-Watson, from left to right: a triangle whose circle lies wholly to the left is finished. Gives triples of indexes. */
  function delaunay(points) {
    const n = points.length, P = points.concat([[-9e3, -9e3], [18e3, -9e3], [0, 18e3]]), order = points.map((_, i) => i).sort((a, b) => points[a][0] - points[b][0]);
    const circle = (a, b, c) => {
      const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)) || 1e-9;
      const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d, r = (ax - x) ** 2 + (ay - y) ** 2;
      return { v: [a, b, c], x, y, r, end: x + Math.sqrt(r) };
    };
    const done = [];
    let tris = [circle(n, n + 1, n + 2)];
    for (const i of order) {
      const [x, y] = P[i], edges = new Map(), keep = [];
      for (const t of tris) {
        if (t.end < x) { done.push(t); continue; }
        if ((x - t.x) ** 2 + (y - t.y) ** 2 >= t.r) { keep.push(t); continue; }
        for (let k = 0; k < 3; k++) { const a = t.v[k], b = t.v[(k + 1) % 3], key = a < b ? a * 4096 + b : b * 4096 + a; if (edges.has(key)) edges.set(key, null); else edges.set(key, [a, b]); }
      }
      for (const e of edges.values()) if (e) keep.push(circle(e[0], e[1], i));
      tris = keep;
    }
    return done.concat(tris).filter((t) => t.v.every((v) => v < n)).map((t) => t.v);
  }

  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  let outline = null; // points along the outlines of the drawing being painted
  const along = (a, b, step) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i < n; i++) outline.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };

  /* paint(c) draws on a plane of w × h; sharp(c) goes on top of the triangles. */
  function poly(w, h, paint, { points = 260, seed = 7, scale = 2, noise = 13, sharp } = {}) {
    const rnd = random(seed), base = canvas(w, h), c = base.getContext("2d", { willReadFrequently: true });
    outline = []; paint(c); const drawn = outline.filter(([x, y]) => x > 0 && y > 0 && x < w && y < h); outline = null;
    const px = c.getImageData(0, 0, w, h).data, at = (x, y) => { const i = (Math.max(0, Math.min(h - 1, y | 0)) * w + Math.max(0, Math.min(w - 1, x | 0))) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    const edge = (x, y) => { const a = at(x - 1.5, y), b = at(x + 1.5, y), d = at(x, y - 1.5), e = at(x, y + 1.5); let s = 0; for (let k = 0; k < 3; k++) s += Math.abs(a[k] - b[k]) + Math.abs(d[k] - e[k]); return s; };
    const list = [[0, 0], [w, 0], [0, h], [w, h]], near = Math.sqrt(w * h / points) * 0.42;
    for (let i = 1; i < 6; i++) list.push([w * (i + rnd() * 0.4) / 6, 0], [w * (i + rnd() * 0.4) / 6, h], [0, h * (i + rnd() * 0.4) / 6], [w, h * (i + rnd() * 0.4) / 6]);
    const tight = 2.4, shake = () => (rnd() - 0.5) * 0.35; /* points in a row or on one circle have no good triangles */ for (const [x, y] of drawn.map(([a, b]) => [a + shake(), b + shake()])) if (list.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > tight * tight)) list.push([x, y]);
    for (let tries = 0, most = list.length + points * 0.45; list.length < most && tries < points * 12; tries++) {
      const x = rnd() * w, y = rnd() * h, e = edge(x, y), sharpness = Math.min(1, e / 90);
      if (rnd() > 0.10 + sharpness) continue;
      const room = near * (2.3 - sharpness * 1.3);
      if (list.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > room * room)) list.push([x, y]);
    }
    const out = canvas(w * scale, h * scale), o = out.getContext("2d");
    o.scale(scale, scale); o.lineJoin = "round"; o.lineWidth = 0.7;
    for (const v of delaunay(list)) {
      const [a, b, d] = v.map((i) => list[i]), mx = (a[0] + b[0] + d[0]) / 3, my = (a[1] + b[1] + d[1]) / 3, sum = [0, 0, 0];
      for (const [x, y, k] of [[mx, my, 2], [(a[0] + mx) / 2, (a[1] + my) / 2, 1], [(b[0] + mx) / 2, (b[1] + my) / 2, 1], [(d[0] + mx) / 2, (d[1] + my) / 2, 1]]) at(x, y).forEach((q, i) => { sum[i] += q * k / 5; });
      const light = (rnd() - 0.5) * 2 * noise + ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 ? 3 : -3);
      o.fillStyle = o.strokeStyle = `rgb(${sum.map((q) => Math.max(0, Math.min(255, Math.round(q + light)))).join(",")})`;
      o.beginPath(); o.moveTo(...a); o.lineTo(...b); o.lineTo(...d); o.closePath(); o.fill(); o.stroke();
    }
    if (sharp) sharp(o);
    return out;
  }

  const shape = (c, fill, ...pts) => { if (outline) pts.forEach((p, i) => along(p, pts[(i + 1) % pts.length], 5)); c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const oval = (c, fill, x, y, rx, ry, turn = 0) => { if (outline) { const n = Math.max(6, Math.round((rx + ry) * 0.55)); for (let i = 0; i < n; i++) outline.push([x + rx * Math.cos(i * 6.2832 / n), y + ry * Math.sin(i * 6.2832 / n)]); } c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); };
  const fade = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };

  /* ---- portraits, on 100 × 100 ---- */
  function face(c, { skin, neck, dark, light, x = 50, y = 47, rx = 17, ry = 23 }) {
    shape(c, neck, [x - 9, y + 12], [x + 9, y + 12], [x + 11, y + 36], [x - 11, y + 36]); shape(c, dark, [x - 9, y + ry - 3], [x + 9, y + ry - 3], [x + 6, y + ry + 5], [x - 7, y + ry + 4]);
    oval(c, fade(c, x - rx, y, x + rx, y, dark, skin, light, skin), x, y, rx, ry);
    shape(c, skin, [x - rx * 0.8, y + 6], [x + rx * 0.8, y + 6], [x + rx * 0.42, y + ry + 2], [x - rx * 0.42, y + ry + 2]);
    oval(c, light, x + 1, y - 13, 9, 5);
    shape(c, light, [x - 1, y - 6], [x + 3, y - 6], [x + 5, y + 7], [x - 2, y + 7]); shape(c, dark, [x - 4, y + 7], [x + 5, y + 7], [x + 1, y + 10]);
    oval(c, light, x + 9, y + 5, 4, 4); oval(c, dark, x - 11, y + 7, 4, 6);
  }
  function eyes(o, { x = 50, y = 44, gap = 8, iris = "#3a2a20", brow = "#2a1c16", lid = "#3a2620", lips = "#8c3f3c", mouth = 12, smile = 0, thick = 1.7, tilt = 0 }) {
    for (const s of [-1, 1]) {
      const m = x + s * gap;
      shape(o, "#f3ede6", [m - 4.2, y + 0.3], [m - 1.5, y - 1.9], [m + 1.8, y - 1.9], [m + 4.2, y + 0.3], [m + 1, y + 1.8], [m - 1.6, y + 1.8]);
      shape(o, iris, [m - 1.6, y - 1.7], [m + 1.6, y - 1.7], [m + 1.7, y + 1], [m, y + 1.9], [m - 1.7, y + 1]); shape(o, "#0c0a0c", [m - 0.7, y - 0.9], [m + 0.8, y - 0.9], [m, y + 0.9]); shape(o, "#fff", [m + 0.5, y - 1.3], [m + 1.3, y - 1.2], [m + 0.8, y - 0.5]);
      shape(o, lid, [m - 4.6, y + 0.3], [m - 1.6, y - 2.6], [m + 2, y - 2.6], [m + 4.6, y + 0.3], [m + 1.8, y - 1.7], [m - 1.5, y - 1.7]);
      shape(o, brow, [m - 5 * s, y - 5 + tilt], [m + 1 * s, y - 6.8], [m + 5.5 * s, y - 4.6], [m + 1 * s, y - 6.8 + thick], [m - 5 * s, y - 5 + thick + tilt]);
    }
    const my = y + mouth + 5;
    shape(o, lips, [x - 6.5, my - smile], [x - 2, my - 1.8], [x, my - 1], [x + 2, my - 1.8], [x + 6.5, my - smile], [x, my + 0.5]);
    shape(o, lips, [x - 6.5, my - smile], [x, my + 0.6], [x + 6.5, my - smile], [x + 2.6, my + 3], [x - 2.6, my + 3]);
    o.globalAlpha = 0.28; shape(o, "#fff", [x - 2.6, my + 1.2], [x + 2.6, my + 1.2], [x + 1, my + 2.4], [x - 1, my + 2.4]); o.globalAlpha = 1;
  }
  const line = (o, colour, width, ...pts) => { o.strokeStyle = colour; o.lineWidth = width; o.lineJoin = "miter"; o.beginPath(); pts.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y))); o.stroke(); };

  const PEOPLE = {
    tamsin: [{ points: 420, seed: 11 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 100, 100, "#f0c46c", "#d98a45", "#8c4c3a"); c.fillRect(0, 0, 100, 100);
      oval(c, "#1f1416", 50, 36, 29, 29); oval(c, "#2c1b1c", 27, 52, 13, 19); oval(c, "#241618", 74, 52, 13, 19);
      shape(c, "#2e5a5e", [4, 100], [12, 82], [36, 73], [50, 88], [64, 73], [88, 82], [97, 100]); shape(c, "#3f7a7a", [12, 82], [36, 73], [42, 100], [8, 100]); shape(c, "#e6b23e", [18, 90], [38, 84], [39, 89], [18, 95]); shape(c, "#e6b23e", [62, 84], [84, 90], [84, 95], [61, 89]);
      face(c, { skin: "#96603f", neck: "#80502f", dark: "#643a29", light: "#bf835a" });
      shape(c, "#d9493c", [26, 34], [32, 18], [50, 12], [69, 18], [75, 34], [64, 26], [50, 23], [36, 26]); shape(c, "#f0695a", [34, 20], [50, 13], [60, 15], [54, 23], [38, 25]); shape(c, "#b83430", [68, 19], [84, 11], [81, 21], [88, 25], [73, 28]);
    }, (o) => eyes(o, { iris: "#4a2d1c", brow: "#1c1012", lips: "#a14a42", smile: 0.8 })],
    jory: [{ points: 400, seed: 23 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 100, 80, "#41375c", "#6a4d7c", "#2c2744"); c.fillRect(0, 0, 100, 100); oval(c, "#9a76a0", 80, 25, 20, 26);
      shape(c, "#c9b48c", [6, 100], [16, 80], [38, 71], [62, 71], [84, 80], [95, 100]); shape(c, "#e2d0a8", [36, 72], [64, 72], [62, 84], [38, 84]); shape(c, "#a58f6a", [16, 80], [30, 75], [30, 100], [8, 100]);
      face(c, { skin: "#e3b08c", neck: "#cf9a78", dark: "#b27a5c", light: "#f6d2b2", rx: 18, ry: 25, y: 46 });
      shape(c, "#8d5230", [31, 47], [36, 58], [44, 57], [50, 55], [57, 57], [64, 58], [69, 47], [68, 64], [58, 76], [50, 78], [42, 76], [32, 64]); shape(c, "#a9683d", [36, 62], [50, 68], [64, 62], [56, 76], [44, 76]);
      shape(c, "#b98468", [33, 30], [40, 20], [60, 20], [67, 30], [60, 25], [40, 25]);
    }, (o) => { eyes(o, { iris: "#4c7a6a", brow: "#7a4428", lid: "#6e4130", lips: "#b0645a", smile: 1.4, thick: 2.2 }); for (const s of [-1, 1]) line(o, "#22252e", 1.5, [50 + s * 14, 40.5], [50 + s * 3, 40.5], [50 + s * 3.6, 47], [50 + s * 7, 49.5], [50 + s * 12, 48.5], [50 + s * 14, 40.5]); line(o, "#22252e", 1.4, [47, 42], [53, 42]); }],
    bram: [{ points: 400, seed: 31 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 0, 100, "#aebdb4", "#7b9188", "#566a66"); c.fillRect(0, 0, 100, 100);
      shape(c, "#3b4652", [3, 100], [12, 80], [36, 72], [64, 72], [88, 80], [98, 100]); shape(c, "#e8ebe6", [38, 72], [62, 72], [50, 98]); shape(c, "#8a2f34", [47, 78], [53, 78], [55, 100], [45, 100]);
      face(c, { skin: "#dea78a", neck: "#c98f74", dark: "#a96f58", light: "#f3c8aa", rx: 21, ry: 25, y: 48 });
      oval(c, "#e0a486", 50, 69, 15, 7); shape(c, "#8f959a", [29, 40], [31, 52], [27, 54], [25, 40]); shape(c, "#8f959a", [71, 40], [69, 52], [73, 54], [75, 40]);
      shape(c, "#273746", [24, 34], [30, 14], [50, 8], [70, 14], [76, 34], [50, 28]); shape(c, "#3b5166", [30, 15], [50, 9], [58, 11], [50, 26], [30, 30]); shape(c, "#141d28", [23, 33], [50, 27], [77, 33], [70, 38], [50, 34], [30, 38]);
    }, (o) => { eyes(o, { y: 46, iris: "#53687a", brow: "#7a7f84", lid: "#7d4d3e", lips: "#a55f54", smile: -1, thick: 2.4, tilt: 1.2 }); shape(o, "#a9aeb0", [38, 62], [44, 57], [50, 58.5], [56, 57], [62, 62], [55, 61.5], [50, 62], [45, 61.5]); shape(o, "#c9cdcc", [44, 57], [50, 58.5], [50, 62], [45, 61.5]); shape(o, "#e2b84c", [47, 19], [50, 16], [53, 19], [50, 23]); }],
    edda: [{ points: 420, seed: 47 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 100, 100, "#cfe0c4", "#8fb39a", "#55806e"); c.fillRect(0, 0, 100, 100);
      oval(c, "#d8d8d6", 50, 12, 13, 10); oval(c, "#e9e8e4", 50, 35, 25, 24); oval(c, "#c4c6c8", 29, 42, 8, 13); oval(c, "#d0d2d2", 71, 42, 8, 13);
      shape(c, "#a24e68", [5, 100], [14, 82], [37, 73], [50, 86], [63, 73], [86, 82], [96, 100]); shape(c, "#c46c84", [14, 82], [37, 73], [44, 100], [10, 100]); shape(c, "#efe3cc", [38, 73], [50, 88], [62, 73], [56, 72], [44, 72]);
      face(c, { skin: "#a77354", neck: "#956449", dark: "#7a4d39", light: "#c99a76", y: 48, ry: 22 });
      shape(c, "#f3f2ee", [31, 40], [36, 26], [50, 21], [64, 26], [69, 40], [58, 30], [44, 29]);
    }, (o) => { eyes(o, { y: 46, iris: "#4a3a2e", brow: "#d9d8d4", lid: "#5c3a2c", lips: "#9c4f4c", smile: 2, thick: 1.4 }); for (const s of [-1, 1]) { o.strokeStyle = "#c79a3c"; o.lineWidth = 1.3; o.beginPath(); for (let i = 0; i <= 9; i++) o.lineTo(50 + s * 8.6 + 6.6 * Math.cos(i * 0.698), 46 + 6.4 * Math.sin(i * 0.698)); o.stroke(); } line(o, "#c79a3c", 1.2, [48, 45], [52, 45]); }],
    renn: [{ points: 400, seed: 59 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 100, 60, "#dfe6ea", "#c3cfd6", "#a9b9c4"); c.fillRect(0, 0, 100, 100);
      shape(c, "#aeb4bb", [25, 66], [24, 34], [34, 16], [52, 11], [70, 18], [77, 36], [76, 64], [62, 60], [38, 60]); shape(c, "#8d949e", [25, 66], [24, 34], [32, 22], [36, 60]);
      shape(c, "#46324e", [5, 100], [14, 81], [38, 73], [62, 73], [86, 81], [96, 100]); shape(c, "#5f4569", [14, 81], [38, 73], [45, 100], [8, 100]); shape(c, "#f1f0ee", [41, 73], [59, 73], [50, 90]);
      face(c, { skin: "#efc6ac", neck: "#dcae96", dark: "#c08d75", light: "#fbe1cd", rx: 16 });
      shape(c, "#ccd1d6", [33, 42], [34, 24], [50, 16], [68, 24], [68, 44], [62, 30], [46, 27]);
    }, (o) => { eyes(o, { iris: "#5d7c92", brow: "#6d6f78", lid: "#7a4d44", lips: "#b03a48", smile: -0.2, thick: 1.3, tilt: 0.8 }); shape(o, "#c9a24a", [66, 88], [69, 84], [72, 88], [69, 92]); }],
  };
  /* Nobody known: a head without a face. */
  const nobody = (hair) => [{ points: 170, seed: 5 + hair, noise: 9 }, (c) => {
    c.fillStyle = "#e5eff5"; c.fillRect(0, 0, 100, 100);
    shape(c, "#17324f", [2, 100], [8, 83], [34, 70], [66, 70], [92, 83], [98, 100]); shape(c, "#6f9bb8", [41, 56], [59, 56], [61, 72], [50, 78], [39, 72]);
    if (hair) { shape(c, "#1d3a5a", [27, 66], [25, 30], [36, 11], [50, 7], [64, 11], [75, 30], [73, 66]); }
    else { oval(c, "#26456a", 50, 30, 22, 23); }
    oval(c, "#7ba6c1", 50, 40, 17, 22); shape(c, hair ? "#1d3a5a" : "#26456a", [32, 36], [36, 17], [50, 12], [64, 17], [68, 36], [58, 24], [42, 25]);
  }];
  PEOPLE.unknown = nobody(0); PEOPLE.observer = nobody(1);

  /* ---- pictures, on 160 × 100 ---- */
  const lamp = (c, x, y, on) => { shape(c, "#141b26", [x - 0.9, y], [x + 0.9, y], [x + 1.4, 78], [x - 1.4, 78]); if (on) oval(c, "#ffe9a8", x, y - 3, 5, 5); shape(c, on ? "#ffd770" : "#39465a", [x - 3, y], [x - 4, y - 6], [x, y - 9], [x + 4, y - 6], [x + 3, y]); };
  const PICTURES = {
    /* the square with every lamp off */
    square: [{ points: 760, seed: 3, noise: 7 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 0, 100, "#24344e", "#4a5672", "#7b6c74", "#2a2c38"); c.fillRect(0, 0, 160, 100); oval(c, "#d8d6c4", 128, 15, 6, 6);
      for (const [x, w, y, k] of [[0, 26, 30, "#1c2536"], [24, 20, 22, "#232c40"], [43, 25, 36, "#1a2231"], [92, 24, 32, "#202a3c"], [115, 18, 20, "#1a2333"], [132, 28, 34, "#242d40"]]) { shape(c, k, [x, 78], [x, y], [x + w / 2, y - 8], [x + w, y], [x + w, 78]); }
      shape(c, "#3c4252", [0, 72], [160, 72], [160, 100], [0, 100]); shape(c, "#565a68", [60, 72], [100, 72], [130, 100], [30, 100]);
      for (const x of [16, 52, 108, 146]) lamp(c, x, 44, false);
      shape(c, "#0f1420", [74, 82], [76, 58], [80, 53], [84, 58], [86, 82]);
    }, (o) => { for (const [x, y] of [[16, 34], [52, 34], [108, 34], [146, 34]]) { shape(o, "#0c1119", [x + 1, y + 8], [x + 9, y + 5], [x + 10, y + 8], [x + 2, y + 11]); shape(o, "#c03a3a", [x + 9, y + 5], [x + 10.4, y + 5.6], [x + 10.4, y + 7.4], [x + 10, y + 8]); } line(o, "#c9d2da", 0.8, [96, 78], [128, 78]); line(o, "#c9d2da", 0.8, [96, 74], [128, 74]); for (let x = 98; x < 128; x += 5) line(o, "#c9d2da", 0.6, [x, 72], [x, 86]); }],
    /* forty paper lamps on a table */
    lamps: [{ points: 760, seed: 9, noise: 9 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 160, 100, "#4a2f3c", "#7a4a3e", "#3c2a3a"); c.fillRect(0, 0, 160, 100); shape(c, "#8a5a38", [0, 74], [160, 66], [160, 100], [0, 100]); shape(c, "#a8713f", [0, 74], [160, 66], [160, 74], [0, 84]);
      for (const [x, y, r, k] of [[18, 26, 11, "#ffcf6a"], [44, 34, 12, "#ff9a5a"], [72, 38, 12, "#ffe08a"], [100, 35, 12, "#f97f6a"], [126, 28, 11, "#ffd27a"], [148, 17, 9, "#ffb05e"], [34, 78, 13, "#ffd98a"], [66, 82, 14, "#f98a62"], [104, 78, 14, "#ffe6a0"], [136, 80, 12, "#ffb768"]]) { oval(c, "rgba(255,190,110,.35)", x, y, r + 6, r + 6); oval(c, k, x, y, r, r * 0.86); oval(c, "#fff3cc", x, y, r * 0.42, r * 0.4); }
    }, (o) => { line(o, "#2a1b22", 0.8, [0, 6], [18, 15], [44, 22], [72, 26], [100, 23], [126, 17], [148, 8], [160, 2]); }],
    /* the thing at the window */
    window: [{ points: 520, seed: 21, noise: 7 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 160, 0, "#c79a78", "#a8765e"); c.fillRect(0, 0, 160, 100); c.fillStyle = fade(c, 0, 8, 0, 92, "#5f86a8", "#a8bccb", "#dcc9b8"); c.fillRect(34, 8, 92, 84);
      shape(c, "#7d8a98", [34, 60], [60, 50], [84, 62], [126, 48], [126, 92], [34, 92]); shape(c, "#e9e4dc", [28, 4], [132, 4], [132, 9], [28, 9]); shape(c, "#e9e4dc", [28, 90], [132, 90], [136, 97], [24, 97]); shape(c, "#e9e4dc", [77, 8], [82, 8], [82, 92], [77, 92]);
      shape(c, "#2c3440", [96, 92], [96, 52], [101, 52], [101, 92]); shape(c, "#3a4552", [84, 40], [116, 32], [120, 45], [88, 54]); oval(c, "#161b23", 88, 47, 7, 8);
    }, (o) => { shape(o, "#0b0e13", [82, 47], [85, 41], [91, 41], [94, 47], [91, 53], [85, 53]); shape(o, "#6fa9c8", [85, 47], [87, 44], [89, 44], [90, 47], [88, 50]); shape(o, "#e03a3a", [112, 36], [114, 35.5], [114.6, 37.5], [112.6, 38]); }],
    /* a small stage with paper birds */
    theatre: [{ points: 560, seed: 33, noise: 7 }, (c) => {
      c.fillStyle = "#241a22"; c.fillRect(0, 0, 160, 100); c.fillStyle = fade(c, 30, 0, 130, 100, "#f6d79a", "#e8a860"); c.fillRect(30, 18, 100, 60); shape(c, "#7a2430", [0, 0], [38, 0], [26, 50], [32, 100], [0, 100]); shape(c, "#7a2430", [160, 0], [122, 0], [134, 50], [128, 100], [160, 100]); shape(c, "#932f3a", [0, 0], [160, 0], [160, 12], [80, 22], [0, 12]); shape(c, "#3a2620", [20, 80], [140, 80], [150, 100], [10, 100]);
    }, (o) => { const bird = (x, y, s) => shape(o, "#2a1a1e", [x - 14 * s, y - 6 * s], [x - 3 * s, y - 2 * s], [x, y - 11 * s], [x + 5 * s, y - 2 * s], [x + 15 * s, y - 5 * s], [x + 4 * s, y + 5 * s], [x - 5 * s, y + 4 * s]); bird(66, 50, 1); bird(98, 38, 0.7); line(o, "#2a1a1e", 0.8, [66, 54], [64, 80]); line(o, "#2a1a1e", 0.8, [98, 41], [99, 80]); }],
    /* four small tiles of the Pinwall */
    moth: [{ points: 330, seed: 4, noise: 9 }, (c) => { c.fillStyle = "#2c3f58"; c.fillRect(0, 0, 160, 100); oval(c, "#f3e2a0", 80, 30, 44, 34); shape(c, "#c9a070", [80, 40], [26, 24], [36, 60], [74, 66]); shape(c, "#d8b488", [80, 40], [134, 24], [124, 60], [86, 66]); shape(c, "#a87c52", [78, 58], [48, 86], [74, 82]); shape(c, "#a87c52", [82, 58], [112, 86], [86, 82]); oval(c, "#6a4630", 80, 55, 5, 21); }, (o) => { for (const x of [48, 112]) { shape(o, "#4a2f22", [x - 6, 42], [x, 36], [x + 6, 42], [x, 48]); shape(o, "#f0d9a8", [x - 2.500, 42], [x, 39.500], [x + 2.500, 42], [x, 44.500]); } line(o, "#4a2f22", 1.2, [78, 36], [70, 20]); line(o, "#4a2f22", 1.2, [82, 36], [90, 20]); }],
    radio: [{ points: 300, seed: 6, noise: 8 }, (c) => { c.fillStyle = fade(c, 0, 0, 0, 100, "#d7b98e", "#b98e64"); c.fillRect(0, 0, 160, 100); shape(c, "#7a3f2a", [24, 28], [136, 24], [140, 84], [20, 86]); shape(c, "#e9d8a8", [32, 38], [90, 36], [92, 74], [32, 76]); oval(c, "#3a221a", 114, 46, 11, 11); }, (o) => { for (let y = 42; y < 74; y += 5) line(o, "#7a5a3a", 1.4, [36, y + 1], [88, y]); line(o, "#30201a", 1.6, [110, 24], [136, 2]); shape(o, "#d9493c", [98, 66], [130, 65], [130, 69], [98, 70]); }],
    soup: [{ points: 300, seed: 8, noise: 8 }, (c) => { c.fillStyle = "#7f9f93"; c.fillRect(0, 0, 160, 100); oval(c, "#e9ede8", 80, 60, 58, 28); oval(c, "#d5742e", 80, 54, 48, 20); oval(c, "#f0a04a", 72, 50, 20, 8); oval(c, "#5d8a3c", 100, 58, 7, 4); oval(c, "#5d8a3c", 62, 62, 6, 3); }, (o) => { line(o, "#eef3f0", 2, [64, 30], [70, 20], [64, 10]); line(o, "#eef3f0", 2, [90, 30], [96, 20], [90, 8]); }],
    /* the picture of her desk: moths around a street lamp */
    desk: [{ points: 700, seed: 14, noise: 6 }, (c) => {
      c.fillStyle = fade(c, 0, 0, 0, 100, "#28506a", "#3f7f8c", "#79a89a"); c.fillRect(0, 0, 160, 100); oval(c, "#5f9a9c", 98, 40, 46, 40); oval(c, "#a8c49c", 98, 38, 27, 24); oval(c, "#f2e6a6", 98, 36, 15, 14);
      shape(c, "#1f3442", [95.500, 44], [100.500, 44], [102, 100], [94, 100]); shape(c, "#ffe9a0", [90, 42], [87, 30], [98, 23], [109, 30], [106, 42]); shape(c, "#2f6a6a", [0, 82], [50, 74], [160, 84], [160, 100], [0, 100]);
    }, (o) => { shape(o, "#1b2c38", [85, 31], [98, 20], [111, 31], [98, 27]); const moth = (x, y, s, k) => { shape(o, k, [x, y], [x - 9 * s, y - 6 * s], [x - 8 * s, y + 3 * s], [x, y + 3 * s]); shape(o, "#f3dcb0", [x, y], [x + 9 * s, y - 7 * s], [x + 9 * s, y + 2 * s], [x, y + 3 * s]); shape(o, "#6a4630", [x - 1 * s, y - 3 * s], [x + 1 * s, y - 3 * s], [x + 0.6 * s, y + 6 * s], [x - 0.6 * s, y + 6 * s]); }; moth(66, 26, 1.3, "#dcb888"); moth(128, 48, 1, "#c79c6c"); moth(122, 16, 0.7, "#e8caa0"); }],
  };

  const made = {};
  /* The address of a drawing, made once. */
  function image(name) {
    if (made[name]) return made[name];
    const [options, paint, sharp] = PEOPLE[name] || PICTURES[name], person = name in PEOPLE;
    return (made[name] = poly(person ? 100 : 160, 100, paint, { scale: person ? 3 : 5, ...options, sharp }).toDataURL("image/jpeg", 0.92));
  }

  /* The desk: few large triangles. The light is measured on Steam still 925264: #cddae3 right of the middle, #6d99b1 at the edges. */
  function mosaic(target) {
    const W = 1920, H = 1080, c = target.getContext("2d"), rnd = random(18); target.width = W; target.height = H;
    c.fillStyle = "#749eb7"; c.fillRect(0, 0, W, H);
    c.save(); c.translate(870, 560); c.scale(1.05, 1); let g = c.createRadialGradient(0, 0, 60, 0, 0, 980); g.addColorStop(0, "#cddae3"); g.addColorStop(0.32, "#c2d3df"); g.addColorStop(0.55, "#a2bfd0"); g.addColorStop(0.8, "#83a9bf"); g.addColorStop(1, "#6d99b1"); c.fillStyle = g; c.fillRect(-900, -700, 2100, 1500); c.restore();
    const pts = []; for (let y = -1; y < 5; y++) for (let x = -1; x < 7; x++) pts.push([(x + 0.5 + (rnd() - 0.5) * 1.1) * W / 5, (y + 0.5 + (rnd() - 0.5) * 1.1) * H / 3.4]);
    for (const v of delaunay(pts)) {
      const [a, b, d] = v.map((i) => pts[i]), up = rnd() > 0.48, much = 0.03 + rnd() * 0.13; g = c.createLinearGradient(...a, (b[0] + d[0]) / 2, (b[1] + d[1]) / 2); const k = up ? "255,255,255" : "42,92,124"; g.addColorStop(0, `rgba(${k},${much})`); g.addColorStop(1, `rgba(${k},0)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...d); c.fill();
    }
  }

  /* ---- icons, on 24 × 24. "a" takes the colour of the text. ---- */
  const ICONS = {
    star: '<path d="M12 2.500l2.700 6.700 7.200.400-5.600 4.600 1.900 7-6.200-3.900-6.200 3.900 1.900-7L2.100 9.600l7.200-.400z"/>',
    birth: '<path d="M10.200 2h3.600v6.400l5.500-3.200 1.800 3.100L15.600 12l5.500 3.700-1.800 3.100-5.500-3.200V22h-3.600v-6.400l-5.500 3.200-1.800-3.100L8.400 12 2.900 8.300l1.800-3.100 5.500 3.200z"/>',
    place: '<path fill-rule="evenodd" d="M7 1.500h10l3 5.500-8 11.500L4 7zM12 4.800L9 8.200l3 3.800 3-3.800z"/><path d="M6.500 20.500l5.500-1.300 5.500 1.300-5.500 2z"/>',
    work: '<path d="M3 5.500L6.300 2l3.200 3.400-.7 3L20.500 19.800 18.700 22 7 10.200l-3 .4zM19 2l2.800 2.800-7 7-2.800-2.800zM10.500 13.300l2 2L5.500 22 2 22.300 2.300 19z"/>',
    heart: '<path d="M9.500 22L1.500 13.500V9.300L5 7l4.500 2.500L14 7l3 2.300v4.200z"/><path fill="none" stroke="currentColor" stroke-width="1.500" d="M11 5.500L13.500 3l3 2 3-2L22 5.500V9l-3.500 4"/>',
    two: '<path d="M4 9.500l1-4 4-1.500 3.500 2-.5 5-2.500 3H7zM1 22l1.500-5L6 15h5l3.500 2 1.500 5zM14 5l1-3h4.500L21 5l-1 4.500-2 1.500-3-1.500zM14.500 12.500h6L23 15l.5 4.500h-6.500l-1-3.500z"/>',
    one: '<path d="M7 7.500L8 3l4-1.500L16 3l1 4.500-1 5L13.500 15h-3L8 12.500zM2 22.500l1.500-5.500 5-2h7l5 2 1.500 5.500z"/>',
    mark: '<path d="M5 2h14v20l-7-6-7 6z"/>', home: '<path d="M12 1.500L23.500 12l-2 1.800L20 12.500V22h-5.500v-6h-5v6H4v-9.500l-1.500 1.300-2-1.800 4-3.700V3.500h3.200v2z"/>',
    quote: '<path d="M10.500 3L7 11h3.500v10H1v-9L5.500 3zM22.500 3L19 11h3.500v10H13v-9l4.500-9z"/>', chat: '<path d="M4 3h16l3 3.500v8L20 18h-5l-8 4 1.500-4H4l-3-3.500v-8z"/>',
    call: '<path d="M20 1.500l2.500 2.500-1 6-7 9-7.500 3.500-5.500-1 .5-3.500 5-1.500 1.500 1.500 4-3.500 3.500-5-1-2 2.500-5.500z"/>', mail: '<path d="M1 5h22L12 13.500zM1 7l7 5.500L1 18.500zM23 7l-7 5.500 7 6zM2 19.500l7.500-6 2.500 2 2.500-2 7.500 6z"/>',
    left: '<path d="M10 4v5h12v6H10v5L1 12z"/>', right: '<path d="M14 4v5H2v6h12v5l9-8z"/>', list: '<path d="M2 4h4v4H2zM2 10h4v4H2zM2 16h4v4H2zM8.500 4.500H22v3H8.500zM8.500 10.500H22v3H8.500zM8.500 16.500H22v3H8.500z"/>',
    screen: '<path fill-rule="evenodd" d="M1 3h22v14.500H1zM3.500 5.500v9.500h17V5.500zM9 17.500h6l2.500 4h-11z"/>', bin: '<path fill="#fff" stroke="currentColor" stroke-width="2" d="M2 5.500h20M9 5l.5-2.500h5L15 5M4 6l1.500 16h13L20 6M9 9.500l.5 9M12 9.500v9M15 9.500l-.5 9"/>',
    folder: '<path fill="#fff" stroke="currentColor" stroke-width="1.700" d="M1.500 20.500V4H10l2 3h10.500v13.500z"/><path fill="none" stroke="currentColor" stroke-width="1.700" d="M1.500 9.500h21"/>', paper: '<path fill="#fff" stroke="currentColor" stroke-width="1.700" d="M4 1.500h11l5 5v16H4z"/><path fill="none" stroke="currentColor" stroke-width="1.700" d="M7.500 10h9M7.500 14h9M7.500 18h6"/>', photo: '<path fill="#fff" stroke="currentColor" stroke-width="1.700" d="M1.500 3.500h21v17h-21z"/><path d="M4 18l5-8 4 5 3-3 4 6z"/>',
    turn: '<path d="M3 13V8l5-5h7V.5L21 5l-6 4.500V7H9.500L7 9.500V13zM21 11v5l-5 5H9v2.500L3 19l6-4.500V17h5.500l2.500-2.500V11z"/>', no: '<path fill-rule="evenodd" d="M12 1.500a10.500 10.500 0 1 0 .01 0zM12 4a8 8 0 0 1 4.700 1.500L5.500 16.700A8 8 0 0 1 12 4zM7.300 18.500L18.500 7.300A8 8 0 0 1 7.300 18.500z"/>', cross: '<path d="M5.500 2L12 8.500 18.500 2 22 5.500 15.500 12 22 18.500 18.500 22 12 15.500 5.500 22 2 18.500 8.500 12 2 5.500z"/>',
    warn: '<path fill-rule="evenodd" d="M12 1.500L23.500 22H.5zM12 5.800L4 20h16zM11 10h2v5.500h-2zM11 16.800h2V19h-2z"/>', up: '<path d="M12 2l10 10h-5.500v10h-9V12H2z"/>', ok: '<path d="M4.500 10L10 15.500 19.500 5 22.500 8 10 21 1.500 13z"/>', news: '<path fill-rule="evenodd" d="M7 3h16v18.500H4.500L2 19V9h5zM10 6.500v4.500h4.500V6.500zM16.500 7v1.500h4V7zM16.500 10v1.500h4V10zM9.500 13.500V15h11v-1.500zM9.500 17v1.500h11V17z"/>',
    /* the three tools */
    reader: '<path d="M12 6C9 3.500 6 3 3.500 3.500L1 18c4-.8 7.500-.3 11 1.500zM12 6c3-2.500 6-3 8.500-2.500L23 18c-4-.8-7.500-.3-11 1.500z"/><path fill="none" stroke="var(--under)" stroke-width="1.100" d="M4.800 7.300q2.800-.2 5.200 1M4.200 10.400q3-.3 5.800 1M3.700 13.500q3.200-.3 6.300 1.100M19.200 7.300q-2.800-.2-5.200 1M19.800 10.400q-3-.3-5.800 1M20.300 13.500q-3.200-.3-6.300 1.100"/>',
    listener: '<path fill-rule="evenodd" d="M13.500 6.500L16 3l4.500.3L23 7l-.8 5-3.200 3-.7 5L15 21.500l-2-2.500 1-5zM16 7.500l1.500-2 2.500 1.500-.5 4-2 1.500.2-3z"/><path d="M1 7l2.200 1.200H11V16H3V9.500z"/><path fill="none" stroke="var(--under)" stroke-width="1" d="M4.500 10.500h5M4.500 12.300h5M4.500 14h3"/>',
    insider: '<path fill-rule="evenodd" d="M1 3h22v14H1zM2.600 4.600v10.800h18.800V4.600zM9.500 17.500h5l2.500 3.500H7z"/><path d="M4 6h8v4.500H4zM13 6h7v4.500h-7zM4 11.800h3.300V14H4zM8.300 11.800h3.300V14H8.300zM12.600 11.800H16V14h-3.400zM17 11.800h3V14h-3z"/>',
    /* the seven categories */
    health: '<path fill-rule="evenodd" d="M5 3l7-2 7 2 1 8-2.500 8L12 23l-5.500-4L4 11zM6.500 8.500l4 1V12H7zM17.500 8.500l-4 1V12H17zM9 16.500h6l-1 1.800h-4z"/>', background: '<path d="M1.500 11.500L12.500 3l10 6.500-10.500 8.500z"/><path d="M1.500 13.500v2.500L12 22.500 22.500 14v-2.500L12 20z"/>',
    personality: '<path fill-rule="evenodd" d="M7.500 9.500l1.800.2.700 2 1.700 1 2-.4 1 1.700-1.200 1.700.1 1.900 1.300 1.500-1 1.700-2.100-.2-1.600 1.100-.6 1.800H7.300l-.7-1.900-1.700-.9-2 .3-.9-1.700 1.300-1.600v-2L2 14.300l.9-1.700 2 .2 1.600-1.100zM8.300 14a2.300 2.300 0 1 0 .01 0z"/><path fill-rule="evenodd" d="M17.500 1l1.200 2 2.300.2 1 1.800-1 2 1 2-1.100 1.800-2.300.1-1.200 1.900h-1.900l-1.200-2-2.300-.1-1-1.800 1-2-1-2 1.100-1.800 2.300-.1L15.500 1zM16.500 5a1.900 1.900 0 1 0 .01 0z"/>',
    activity: '<path d="M14.500 1.500l3 .5.500 3-2 1.500-2.500-1zM6 7l6-1.500 4 2 2 3.500 4 .5-.5 2-5-.5-1.700-2-2 3.500 3 2.500-1 6h-2.300l.5-4.800-4-3.200-2 4-6 .5v-2.200l4.700-.8L8.500 8.500l-2.200.8-1.300 3-2-.8z"/>',
    opinion: '<path d="M11.300 1.500v13.300L8 12.500 7 7l1-4zM12.700 1.500L16 3l1 4-1 5.500-3.300 2.300zM11.300 16v6.500H2L3.500 17l5-1.800z"/><path fill="none" stroke="currentColor" stroke-width="1.300" d="M13.300 16.800v5h7.500L19.800 17.500l-4.300-1.500z"/>',
    account: '<path fill-rule="evenodd" d="M4 3h16l3 3.500v8L20 18h-8l-6 4.500.5-4.500H4l-3-3.500v-8zM10.500 6.500L7 8.500v5h4v-4H9.500zM17 6.500l-3.500 2v5h4v-4H16z"/>', contact: '<path d="M5 2h12v20H5V18H2.500v-1.500H5V13.500H2.500V12H5V9H2.500V7.500H5zM18 3.500h2.500v4H18zM18 9h2.500v5H18zM18 15.500h2.500v5H18z"/>',
  };
  const BOX = { reader: "0 2.500 24 17.500", listener: "0 2 24 20", insider: "0 2.500 24 19" };
  const icon = (name) => `<svg class="i" viewBox="${BOX[name] || "0 0 24 24"}" fill="currentColor" aria-hidden="true">${ICONS[name]}</svg>`;

  window.ART = { image, mosaic, icon, delaunay, ICONS, PEOPLE, PICTURES };
})();
