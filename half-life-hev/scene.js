"use strict";
/* CARAPACE — the picture of the works in WebGL 1. Surfaces come from the carved cells of map.js,
   light is worked out once at the start and kept in three light maps (always on, mains, flicker). */
(() => {
  const W = window.WORKS, R = window.RULES, TAU = Math.PI * 2;
  let gl, world, paint, draws = [], maps = [], tex = {}, white, dots, signTex, props, signMesh, calm = false, canvas, scale = 1;
  const memo = new Map();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

  /* ---- surfaces: small tiles, painted here */
  function tile(name, w, h, base, draw) {
    seed = 11 + name.length * 97 + name.charCodeAt(0); const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d");
    c.fillStyle = `rgb(${base})`; c.fillRect(0, 0, w, h); draw(c, w, h);
    const im = c.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * 20; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(im, 0, 0);
    return upload(cv, true);
  }
  function upload(cv, repeat) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }
  const blot = (c, w, h, n, r, colour) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, s = r * (.4 + rnd()); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s); g.addColorStop(0, colour); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x + ox - s, y + oy - s, s * 2, s * 2); } } };
  const drip = (c, w, h, n, colour) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h * .5, l = h * (.2 + rnd() * .5), g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, colour); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x, y, 1 + rnd() * 5, l); } };
  /* metres covered by one tile */
  const SPAN = { rock: [4, 4], block: [3.4, 4], slab: [2, 2], tile: [1.2, 1.2], glaze: [2, 4], lay: [1.2, 1.2], ceil: [3, 3], plate: [1, 1], panel: [2, 3.2], plinth: [1, 1], crate: [1.4, 1.4], rubble: [2, 2], bench: [1, 1], locker: [1.2, 2.2], duct: [1.3, .8], steel: [1, 1] };
  function surfaces() {
    const S = {
      rock: [256, 256, "96,84,78", (c, w, h) => { blot(c, w, h, 46, 44, "rgba(34,28,30,.5)"); blot(c, w, h, 30, 30, "rgba(150,128,108,.35)"); c.lineWidth = 1.6; for (let i = 0; i < 26; i++) { c.strokeStyle = i % 3 ? "rgba(20,16,18,.6)" : "rgba(190,164,136,.3)"; c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x += (rnd() - .4) * 34, y += (rnd() - .5) * 26); c.stroke(); } }],
      block: [256, 256, "128,122,110", (c, w, h) => { for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { const x = k * 64 + (r % 2) * 32, y = r * 32, v = 108 + rnd() * 30; c.fillStyle = `rgb(${v + 6},${v},${v - 14})`; c.fillRect(x + 1.5, y + 1.5, 61, 29); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x + 1.5, y + 1.5, 61, 2); c.fillStyle = "rgba(0,0,0,.3)"; c.fillRect(x + 1.5, y + 28, 61, 2.5); } blot(c, w, h, 14, 40, "rgba(40,34,26,.4)"); drip(c, w, h, 12, "rgba(50,36,20,.35)"); }],
      slab: [128, 128, "112,110,104", (c, w, h) => { blot(c, w, h, 20, 26, "rgba(50,48,44,.4)"); blot(c, w, h, 14, 16, "rgba(170,166,154,.28)"); c.fillStyle = "rgba(20,20,20,.5)"; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); }],
      tile: [128, 128, "150,160,150", (c, w, h) => { for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const v = 140 + rnd() * 26 - ((i + k) % 2) * 44; c.fillStyle = `rgb(${v - 4},${v + 8},${v})`; c.fillRect(i * 32 + 1, k * 32 + 1, 30, 30); } blot(c, w, h, 8, 22, "rgba(60,60,40,.25)"); }],
      glaze: [128, 256, "176,168,138", (c, w, h) => { for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) { const v = rnd() * 14; c.fillStyle = `rgb(${54 + v},${104 + v},${100 + v})`; c.fillRect(i * 16 + .8, h - (k + 1) * 14 + .8, 14.6, 12.6); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(i * 16 + 2, h - (k + 1) * 14 + 2, 12, 1.5); } c.fillStyle = "rgb(204,150,58)"; c.fillRect(0, h - 91, w, 5); blot(c, w, h - 92, 10, 30, "rgba(90,76,50,.25)"); drip(c, w, h * .8, 7, "rgba(96,70,36,.35)"); }],
      lay: [128, 128, "186,190,180", (c, w, h) => { c.fillStyle = "rgba(60,64,60,.8)"; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); for (let i = 0; i < 260; i++) { c.fillStyle = "rgba(90,94,88,.5)"; c.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } }],
      ceil: [128, 128, "84,82,78", (c, w, h) => { blot(c, w, h, 18, 30, "rgba(30,28,26,.5)"); c.fillStyle = "rgba(20,20,20,.5)"; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 1.5); }],
      plate: [128, 128, "104,106,108", (c, w, h) => { c.lineCap = "round"; c.lineWidth = 3; for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const x = i * 16 + 8, y = k * 16 + 8, s = (i + k) % 2 ? 4 : -4; c.strokeStyle = "rgba(30,30,32,.7)"; c.beginPath(); c.moveTo(x - 4, y - s + 1); c.lineTo(x + 4, y + s + 1); c.stroke(); c.strokeStyle = "rgba(170,172,176,.8)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 4, y - s); c.lineTo(x + 4, y + s); c.stroke(); c.lineWidth = 3; } blot(c, w, h, 10, 24, "rgba(110,60,24,.35)"); }],
      panel: [128, 256, "70,104,100", (c, w, h) => { for (let k = 0; k < 2; k++) { const y = k * 128; c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(0, y, w, 3); c.fillRect(0, y, 3, 128); c.fillStyle = "rgba(190,230,220,.25)"; c.fillRect(3, y + 3, w, 2); c.fillRect(3, y + 3, 2, 125); for (let i = 0; i < 8; i++) { c.fillStyle = "rgba(20,30,30,.8)"; c.fillRect(i * 16 + 7, y + 9, 4, 4); c.fillRect(i * 16 + 7, y + 118, 4, 4); c.fillStyle = "rgba(200,230,220,.5)"; c.fillRect(i * 16 + 7, y + 9, 2, 2); } } blot(c, w, h, 12, 26, "rgba(120,60,24,.45)"); drip(c, w, h, 14, "rgba(110,52,18,.5)"); }],
      plinth: [64, 64, "150,150,144", (c, w, h) => { c.fillStyle = "rgba(30,30,30,.6)"; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); blot(c, w, h, 6, 18, "rgba(60,50,40,.4)"); }],
      crate: [128, 128, "120,86,52", (c, w, h) => { for (let i = 0; i < 6; i++) { const v = rnd() * 22; c.fillStyle = `rgb(${112 + v},${78 + v},${46 + v * .7})`; c.fillRect(0, i * 21.4, w, 20); } c.fillStyle = "rgb(70,84,82)"; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12); c.fillRect(0, 0, 12, h); c.fillRect(w - 12, 0, 12, h); c.fillStyle = "rgba(220,230,220,.35)"; c.fillRect(1, 1, w - 2, 2); c.fillRect(1, 1, 2, h - 2); c.fillStyle = "rgba(20,14,8,.6)"; c.font = "bold 20px sans-serif"; c.fillText("F·G·W", 30, 72); }],
      rubble: [128, 128, "92,82,74", (c, w, h) => { for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rnd() * h, s = 6 + rnd() * 16, v = 60 + rnd() * 70; c.fillStyle = `rgb(${v + 8},${v},${v - 8})`; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k) * s * (.6 + rnd() * .5), y + Math.sin(k) * s * (.6 + rnd() * .5)); c.fill(); c.strokeStyle = "rgba(0,0,0,.45)"; c.stroke(); } }],
      bench: [64, 64, "118,122,124", (c, w, h) => { c.fillStyle = "rgba(230,236,238,.35)"; c.fillRect(0, 0, w, 3); c.fillStyle = "rgba(20,20,20,.5)"; c.fillRect(0, h - 3, w, 3); for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(200,206,210,.16)"; c.fillRect(rnd() * w, rnd() * h, 14, 1); } }],
      locker: [128, 256, "92,122,116", (c, w, h) => { for (let i = 0; i < 3; i++) { const x = i * 42.6; c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(x, 0, 2.5, h); c.fillStyle = "rgba(210,240,230,.3)"; c.fillRect(x + 3, 3, 1.5, h - 6); c.fillStyle = "rgba(16,24,22,.75)"; for (let k = 0; k < 5; k++) c.fillRect(x + 12, 20 + k * 6, 20, 2.5); c.fillStyle = "rgb(210,206,180)"; c.fillRect(x + 14, 62, 16, 7); c.fillStyle = "rgb(30,34,34)"; c.fillRect(x + 34, 108, 4, 16); } }],
      duct: [128, 64, "150,156,160", (c, w, h) => { for (let i = 0; i < 3; i++) { c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(i * 42, 0, 3, h); c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(i * 42 + 3, 0, 3, h); } blot(c, w, h, 8, 20, "rgba(100,90,50,.35)"); }],
      steel: [64, 64, "196,150,40", (c, w, h) => { c.fillStyle = "rgb(34,32,30)"; for (let i = -1; i < 3; i++) { c.beginPath(); c.moveTo(i * 32, h); c.lineTo(i * 32 + 16, h); c.lineTo(i * 32 + 80, 0); c.lineTo(i * 32 + 64, 0); c.fill(); } blot(c, w, h, 6, 16, "rgba(60,40,20,.5)"); }],
    };
    for (const k in S) tex[k] = tile(k, ...S[k]);
    white = tile("grit", 64, 64, "214,214,214", (c, w, h) => { blot(c, w, h, 10, 12, "rgba(110,110,110,.2)"); blot(c, w, h, 6, 8, "rgba(255,255,255,.25)"); });
    tex.water = tile("water", 128, 128, "60,96,100", (c, w, h) => { blot(c, w, h, 26, 20, "rgba(150,210,210,.35)"); blot(c, w, h, 20, 22, "rgba(16,34,40,.5)"); });
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, "#fff"); g.addColorStop(.35, "rgba(255,255,255,.62)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); dots = upload(cv, false);
  }

  /* ---- light. Three sums for each point: always on, mains, flicker */
  function lightAt(x, y, z, n, out) {
    out.fill(0);
    for (const l of W.lights) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue;
      const d = Math.sqrt(d2) || .001, fall = (1 - d / l.r) ** 2 * l.power, facing = n ? (dx * n[0] + dy * n[1] + dz * n[2]) / d : .6; let v = fall * .16;
      if (facing > 0 && W.reach(x, y, z, dx / d, dy / d, dz / d, d) > d - .3) v += fall * (.25 + facing) * 1.15;
      const k = l.kind * 3; out[k] += v * l.rgb[0]; out[k + 1] += v * l.rgb[1]; out[k + 2] += v * l.rgb[2];
    }
    const look = W.openAt(x, y, z); if (look) { const b = W.LOOKS[W.lookNames[look - 1]][3]; for (let i = 0; i < 3; i++) out[i] += b[i]; }
    return out;
  }
  let flick = 1; const buf = new Float32Array(9);
  function lit(x, y, z, key) {                                               /* for things: one colour, kept */
    let s = key && memo.get(key); if (!s) { s = Float32Array.from(lightAt(x, y, z, null, buf)); if (key) memo.set(key, s); }
    const p = R.G.power ? 1 : 0; return [0, 1, 2].map((i) => Math.min(1.5, s[i] + s[i + 3] * p + s[i + 6] * flick));
  }

  /* ---- walls, floors and ceilings: neighbour cells with the same surface become one face */
  function build() {
    const { cuts, size, open, mat, floorOf, index } = W, faces = [];
    for (let a = 0; a < 3; a++) {
      const u = a === 0 ? 2 : 0, v = a === 1 ? 2 : 1, nu = size[u], nv = size[v], at = [0, 0, 0];
      for (let i = 0; i <= size[a]; i++) for (const dir of [1, -1]) {
        const mask = new Int32Array(nu * nv), info = [];
        for (let p = 0; p < nu; p++) for (let q = 0; q < nv; q++) {
          at[u] = p; at[v] = q; const inside = dir > 0 ? i : i - 1, beyond = dir > 0 ? i - 1 : i;
          if (inside < 0 || inside >= size[a]) continue;
          at[a] = inside; const o = index(at[0], at[1], at[2]); if (!open[o]) continue;
          let m = 0, base = floorOf[o]; if (beyond >= 0 && beyond < size[a]) { at[a] = beyond; const s = index(at[0], at[1], at[2]); if (open[s]) continue; m = mat[s]; if (m) base = floorOf[s]; }
          const name = m ? W.MATS[m - 1] : W.LOOKS[W.lookNames[open[o] - 1]][a === 1 ? (dir > 0 ? 0 : 2) : 1], key = name + "|" + base + "|" + open[o];
          let k = info.indexOf(key); if (k < 0) k = info.push(key) - 1; mask[p * nv + q] = k + 1;
        }
        for (let p = 0; p < nu; p++) for (let q = 0; q < nv; q++) {
          const k = mask[p * nv + q]; if (!k) continue; let q1 = q + 1, p1 = p + 1;
          while (q1 < nv && mask[p * nv + q1] === k && cuts[v][q1 + 1] - cuts[v][q] < 20) q1++;
          grow: while (p1 < nu && cuts[u][p1 + 1] - cuts[u][p] < 20) { for (let s = q; s < q1; s++) if (mask[p1 * nv + s] !== k) break grow; p1++; }
          for (let s = p; s < p1; s++) mask.fill(0, s * nv + q, s * nv + q1);
          const [name, base, look] = info[k - 1].split("|"); faces.push({ a, u, v, dir, w: cuts[a][i], u0: cuts[u][p], u1: cuts[u][p1], v0: cuts[v][q], v1: cuts[v][q1], name, base: +base, look: W.lookNames[look - 1] });
        }
      }
    }
    const SIZE = 512, pix = [0, 1, 2].map(() => new Uint8Array(SIZE * SIZE * 4).fill(255)), by = {}; let px = 0, py = 0, row = 0;
    const sizes = faces.map((f) => { const step = f.look === "deep" || f.look === "shaft" ? 1.1 : .42; return [clamp(Math.round((f.u1 - f.u0) / step) + 1, 2, 60), clamp(Math.round((f.v1 - f.v0) / step) + 1, 2, 60)]; });
    const n = [0, 0, 0], q = [0, 0, 0];
    faces.map((f, i) => i).sort((a, b) => sizes[b][1] - sizes[a][1]).forEach((id) => {
      const f = faces[id], [w, h] = sizes[id]; if (px + w > SIZE) { px = 0; py += row; row = 0; } row = Math.max(row, h);
      if (py + h > SIZE) throw new Error("light map is full");
      n.fill(0); n[f.a] = f.dir;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        q[f.a] = f.w + f.dir * .03; q[f.u] = clamp(mix(f.u0, f.u1, i / (w - 1)), f.u0 + .04, f.u1 - .04); q[f.v] = clamp(mix(f.v0, f.v1, j / (h - 1)), f.v0 + .04, f.v1 - .04);
        lightAt(q[0], q[1], q[2], n, buf); const o = ((py + j) * SIZE + px + i) * 4; for (let k = 0; k < 9; k++) pix[(k / 3) | 0][o + k % 3] = Math.min(255, buf[k] * 127.5);
      }
      const [su, sv] = SPAN[f.name], list = (by[f.name] ||= []), corner = (i, j) => {
        q[f.a] = f.w; q[f.u] = i ? f.u1 : f.u0; q[f.v] = j ? f.v1 : f.v0;
        const s = f.a === 1 ? q[0] / su : f.a === 0 ? -f.dir * q[2] / su : f.dir * q[0] / su, t = f.a === 1 ? q[2] / su : -(q[1] - f.base) / sv;
        return [q[0], q[1], q[2], s, t, (px + (i ? w - .5 : .5)) / SIZE, (py + (j ? h - .5 : .5)) / SIZE];
      };
      const [A, B, C, D] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)]; list.push(...A, ...B, ...C, ...A, ...C, ...D); px += w;
    });
    let start = 0; const all = [];
    for (const name in by) { const count = by[name].length / 7; draws.push({ name, start, count }); start += count; for (const x of by[name]) all.push(x); }
    world.buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, world.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STATIC_DRAW);
    maps = pix.map((data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; });
    return faces.length;
  }

  /* ---- things: boxes and pipes with a colour in each corner (9 numbers: place, tile, colour) */
  class Mesh {
    constructor(n = 4096) { this.d = new Float32Array(n * 9); this.n = 0; }
    clear() { this.n = 0; return this; }
    put(x, y, z, u, v, r, g, b, a) { let o = this.n * 9; if (o + 9 > this.d.length) { const d = new Float32Array(this.d.length * 2); d.set(this.d); this.d = d; } const d = this.d; d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = u; d[o++] = v; d[o++] = r; d[o++] = g; d[o++] = b; d[o] = a; this.n++; }
    quad(p, rgb, a = 1, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { for (const i of [0, 1, 2, 0, 2, 3]) this.put(p[i][0], p[i][1], p[i][2], uv[i][0], uv[i][1], rgb[0], rgb[1], rgb[2], a); }
    /* M: a place with its own axes, from frame(); light: colour that falls on it */
    box(M, x0, y0, z0, x1, y1, z1, rgb, light = [1, 1, 1], glow = false) {
      const P = (x, y, z) => M.at(x, y, z), F = [[[1, 0, 0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[-1, 0, 0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], [[0, 1, 0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [[0, -1, 0], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]], [[0, 0, 1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]], [[0, 0, -1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]]];
      for (const [n, a, b, c, d] of F) { const s = glow ? 1 : shade(M.turn(...n)); this.quad([P(...a), P(...b), P(...c), P(...d)], [rgb[0] * light[0] * s, rgb[1] * light[1] * s, rgb[2] * light[2] * s]); }
    }
    pipe(a, b, r, rgb, light, sides = 8, caps = false, r2 = r) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, k = d.map((v) => v / l), up = Math.abs(k[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = unit3(cross(k, up)), t = cross(k, s);
      const parts = typeof light === "function" ? Math.max(1, Math.ceil(l / 2)) : 1;
      const ring = (f, i) => { const g = i / sides * TAU, co = Math.cos(g), si = Math.sin(g), n = [0, 1, 2].map((q) => s[q] * co + t[q] * si), rr = mix(r, r2, f); return { p: [0, 1, 2].map((q) => a[q] + d[q] * f + n[q] * rr), n }; };
      for (let j = 0; j < parts; j++) {
        const f0 = j / parts, f1 = (j + 1) / parts, la = parts > 1 || typeof light === "function" ? [light(a[0] + d[0] * f0, a[1] + d[1] * f0, a[2] + d[2] * f0), light(a[0] + d[0] * f1, a[1] + d[1] * f1, a[2] + d[2] * f1)] : [light, light];
        for (let i = 0; i < sides; i++) { const A = ring(f0, i), B = ring(f0, i + 1), C = ring(f1, i + 1), D = ring(f1, i); for (const [q, L, u, v] of [[A, 0, 0, 0], [B, 0, 1, 0], [C, 1, 1, 1], [A, 0, 0, 0], [C, 1, 1, 1], [D, 1, 0, 1]]) { const h = shade(q.n), e = la[L]; this.put(...q.p, u, v, rgb[0] * e[0] * h, rgb[1] * e[1] * h, rgb[2] * e[2] * h, 1); } }
      }
      if (caps) for (const [f, sg] of [[0, -1], [1, 1]]) { const h = shade(k.map((v) => v * sg)), e = typeof light === "function" ? light(...a) : light, m = [0, 1, 2].map((q) => a[q] + d[q] * f); for (let i = 0; i < sides; i++) { const A = ring(f, i).p, B = ring(f, i + 1).p; for (const p of [m, A, B]) this.put(...p, .5, .5, rgb[0] * e[0] * h, rgb[1] * e[1] * h, rgb[2] * e[2] * h, 1); } }
    }
    ball(p, r, rgb, light, n = 7) { for (let j = 0; j < n; j++) for (let i = 0; i < n * 2; i++) { const P = (a, b) => { const y = Math.cos(b / n * Math.PI), q = Math.sin(b / n * Math.PI), g = a / n * Math.PI, m = [q * Math.cos(g), y, q * Math.sin(g)], h = shade(m); return [p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r, .5, .5, rgb[0] * light[0] * h, rgb[1] * light[1] * h, rgb[2] * light[2] * h, 1]; }; const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); for (const q of [A, B, C, A, C, D]) this.put(...q); } }
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
  const shade = (n) => .66 + .34 * n[1] + .1 * n[0] - .06 * n[2];
  /* A place with its own axes: yaw turns to the east, pitch lifts the front (-z), roll leans to the right. */
  function frame(x, y, z, yaw = 0, pitch = 0, roll = 0, parent) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const turn1 = (a, b, c) => { const x1 = a * cr + b * sr, y1 = -a * sr + b * cr, y2 = y1 * cp - c * sp, z2 = y1 * sp + c * cp; return [x1 * cy - z2 * sy, y2, x1 * sy + z2 * cy]; };
    const M = { turn: (a, b, c) => { const v = turn1(a, b, c); return parent ? parent.turn(...v) : v; }, at: (a, b, c) => { const v = turn1(a, b, c); return parent ? parent.at(v[0] + x, v[1] + y, v[2] + z) : [v[0] + x, v[1] + y, v[2] + z]; } }; return M;
  }
  const HERE = frame(0, 0, 0);

  function fixtures() {                                                      /* what never moves */
    const m = new Mesh(30000), L = (x, y, z) => { lightAt(x, y, z, null, buf); return [0, 1, 2].map((i) => Math.min(1.5, buf[i] + buf[i + 3] * .75 + buf[i + 6] * .9)); };
    for (const p of W.props) if (p.shape === "pipe") m.pipe(p.p.slice(0, 3), p.p.slice(3), p.r, p.rgb, L, p.r > .3 ? 12 : p.r > .1 ? 8 : 5); else { const [x0, y0, z0, x1, y1, z1] = p.p; m.box(HERE, ...p.p, p.rgb, L((x0 + x1) / 2, y1 + .1, (z0 + z1) / 2)); }
    props = still(m);
    /* signs: a sheet of plates, each with its own text */
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 1024; const c = cv.getContext("2d"), s = new Mesh(); let y = 0, x = 0;
    for (const g of W.signs) {
      const h = 60, w = Math.min(500, Math.round(h * g.w / g.h)); if (x + w > 1024) { x = 0; y += h + 4; }
      const warn = g.tone === "warn"; c.fillStyle = warn ? "#d99a1c" : "#1d4a48"; c.fillRect(x, y, w, h); c.strokeStyle = warn ? "#1a1712" : "#d8e4d8"; c.lineWidth = 3; c.strokeRect(x + 4, y + 4, w - 8, h - 8);
      c.fillStyle = warn ? "#16130e" : "#e8efe2"; c.textAlign = "center"; c.textBaseline = "middle"; let f = 34; do c.font = `bold ${f}px "Arial Narrow", "Liberation Sans", Arial, sans-serif`; while (c.measureText(g.text).width > w - 26 && f-- > 10); c.fillText(g.text, x + w / 2, y + h / 2 + 2);
      const e = L(g.x, g.y, g.z).map((v) => Math.min(1.3, v * 1.25 + .12)), a = g.w / 2, b = g.h / 2, side = { s: [1, 0], n: [-1, 0], e: [0, -1], w: [0, 1] }[g.face], P = (i, j) => [g.x + side[0] * a * i, g.y + b * j, g.z + side[1] * a * i];
      s.quad([P(-1, 1), P(1, 1), P(1, -1), P(-1, -1)], e, 1, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([p, q]) => [p / 1024, q / 1024])); x += w + 4;
    }
    signTex = upload(cv, false); signMesh = still(s);
  }
  const still = (m) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.d.subarray(0, m.n * 9), gl.STATIC_DRAW); return { buffer: b, n: m.n }; };

  /* ---- models. Own shapes, made of boxes and pipes */
  const C = { shell: [.86, .84, .76], petrol: [.13, .3, .32], amber: [1, .62, .12], dark: [.13, .14, .16], steel: [.62, .65, .68], rust: [.5, .27, .16], brass: [.8, .62, .26], red: [.72, .14, .1], white: [.9, .9, .86], wood: [.5, .34, .2], foam: [.93, .9, .8] };
  function suitModel(m, L) {
    const { x, y, z } = W.suit, M = frame(x, y, z), b = (rgb, ...p) => m.box(M, ...p, rgb, L), at = (...p) => M.at(...p), tube = (rgb, r, a, c, r2) => m.pipe(at(...a), at(...c), r, rgb, L, 8, true, r2);
    for (const s of [-1, 1]) {
      b(C.dark, s * .17 - .1, 0, -.12, s * .17 + .1, .12, .2); tube(C.petrol, .1, [s * .16, .1, 0], [s * .14, .82, 0], .12); tube(C.shell, .125, [s * .16, .14, .02], [s * .155, .44, .02], .11); b(C.amber, s * .16 - .09, .46, .06, s * .16 + .09, .58, .14);
      tube(C.shell, .1, [s * .34, 1.42, 0], [s * .4, 1.08, .02], .085); tube(C.petrol, .075, [s * .4, 1.08, .02], [s * .41, .78, .08], .07); b(C.shell, s * .41 - .08, .6, .02, s * .41 + .08, .8, .16); m.ball(at(s * .32, 1.44, 0), .14, C.shell, L, 5);
      tube(C.steel, .08, [s * .12, .98, -.22], [s * .12, 1.46, -.22]);
    }
    b(C.petrol, -.24, .8, -.14, .24, .98, .14); b(C.shell, -.27, .98, -.17, .27, 1.5, .17); b(C.amber, -.12, 1.16, .17, .12, 1.32, .2); b(C.dark, -.2, 1.02, .17, .2, 1.1, .19); tube(C.steel, .17, [0, 1.48, 0], [0, 1.56, 0]);
    m.ball(at(0, 1.7, 0), .19, C.shell, L, 8); b([1, .7, .25], -.13, 1.65, .13, .13, 1.77, .185); for (const s of [-1, 1]) tube(C.dark, .02, [s * .55, 0, -.4], [s * .55, 1.9, -.4]);
  }
  /* The tools. Same shapes on the floor and in the hand; the front is -z. */
  const TOOL = {
    bar(m, M, L) {                                                            /* a flat blade with a slot, on a green shaft */
      const p = (...q) => M.at(...q), S = [.2, .46, .42]; m.box(M, -.013, -.013, -.36, .013, .013, .3, S, L); for (const z of [.1, .17, .24]) m.box(M, -.02, -.02, z, .02, .02, z + .05, C.dark, L); m.box(M, -.017, -.017, .3, .017, .017, .325, C.amber, L);
      m.box(M, -.02, -.02, -.385, .02, .02, -.35, C.amber, L); for (const x of [-.034, .016]) m.box(M, x, -.007, -.5, x + .018, .007, -.385, C.steel, L); m.box(M, -.034, -.0065, -.41, .034, .0065, -.385, C.steel, L);
      m.quad([p(-.036, .006, -.5), p(-.04, 0, -.59), p(.04, 0, -.59), p(.036, .006, -.5)], C.steel.map((v, i) => v * L[i] * 1.1)); m.quad([p(-.036, -.006, -.5), p(.036, -.006, -.5), p(.04, 0, -.59), p(-.04, 0, -.59)], C.steel.map((v, i) => v * L[i] * .7));
    },
    foam(m, M, L) {
      const p = (...q) => M.at(...q);
      m.box(M, -.034, -.035, -.16, .034, .035, .18, C.petrol, L); m.box(M, -.022, .035, -.12, .022, .05, .12, C.dark, L); m.box(M, -.024, -.16, .09, .024, -.03, .15, C.dark, L); m.pipe(p(0, -.055, .03), p(0, -.075, .09), .006, C.steel, L, 5);
      m.pipe(p(0, .005, -.16), p(0, .005, -.4), .02, C.steel, L, 10, true); for (const z of [-.2, -.24, -.28, -.32]) m.pipe(p(0, .005, z), p(0, .005, z - .015), .034, C.petrol, L, 10, true); m.pipe(p(0, .005, -.4), p(0, .005, -.46), .024, C.brass, L, 12, true, .048);
      m.pipe(p(0, -.095, -.15), p(0, -.095, .04), .052, C.foam, L, 12, true); for (const z of [-.13, .005]) m.pipe(p(0, -.095, z), p(0, -.095, z + .02), .055, C.amber, L, 12, true); m.pipe(p(.03, -.06, -.08), p(.045, .01, -.12), .009, C.dark, L, 5); m.pipe(p(.04, .02, .13), p(.04, .02, -.02), .016, C.steel, L, 8, true); m.box(M, .034, -.02, .1, .04, .02, .16, C.amber, L);
    },
    driver(m, M, L) {
      const p = (...q) => M.at(...q), G1 = [.3, .33, .35];
      m.box(M, -.034, -.015, -.19, .034, .05, .17, G1, L); m.box(M, -.026, .05, -.17, .026, .068, .13, C.dark, L); m.box(M, -.038, .005, -.1, .038, .03, .1, C.red, L); m.box(M, -.03, -.04, -.02, .03, -.015, .16, C.dark, L);
      m.box(M, -.024, -.16, .085, .024, -.03, .145, C.dark, L); m.box(M, -.02, -.19, -.045, .02, -.03, .015, G1, L); m.box(M, -.023, -.2, -.05, .023, -.185, .02, C.amber, L); m.pipe(p(0, -.06, .02), p(0, -.075, .085), .006, C.steel, L, 5);
      m.pipe(p(0, .02, -.19), p(0, .02, -.33), .022, C.steel, L, 10, true); for (const z of [-.22, -.25, -.28]) m.pipe(p(0, .02, z), p(0, .02, z - .012), .031, G1, L, 10, true); m.pipe(p(0, .02, -.33), p(0, .02, -.37), .032, C.dark, L, 10, true, .026); m.pipe(p(.045, .035, .12), p(.045, .035, -.14), .011, C.brass, L, 6, true);
      for (const x of [-.014, .014]) m.box(M, x - .003, .068, .095, x + .003, .08, .105, G1, L); m.box(M, -.004, .068, -.16, .004, .084, -.145, C.amber, L);
    },
    rods(m, M, L) { const p = (...q) => M.at(...q); m.pipe(p(0, 0, .3), p(0, 0, -.42), .014, C.brass, L, 6, true); m.pipe(p(0, 0, -.42), p(0, 0, -.52), .014, C.steel, L, 6, true, .002); m.box(M, -.05, -.02, .1, .05, .02, .15, C.dark, L); m.pipe(p(-.05, 0, .12), p(-.1, -.1, .3), .01, C.red, L, 5); },
  };
  const GOODS = {
    cell(m, M, L) { m.box(M, -.11, 0, -.08, .11, .3, .08, C.petrol, L); m.box(M, -.06, .3, -.05, .06, .35, .05, C.steel, L); m.box(M, -.115, .1, -.085, .115, .2, .085, C.amber, [1, 1, 1], true); },
    aid(m, M, L) { m.box(M, -.2, 0, -.13, .2, .24, .13, C.white, L); m.box(M, -.06, .24, -.02, .06, .28, .02, C.dark, L); m.box(M, -.025, .05, .13, .025, .19, .136, C.petrol, L); m.box(M, -.07, .095, .13, .07, .145, .137, C.petrol, L); m.box(M, -.025, .241, -.08, .025, .245, .08, C.petrol, L); m.box(M, -.08, .241, -.025, .08, .246, .025, C.petrol, L); },
    foambox(m, M, L) { for (const x of [-.12, 0, .12]) { m.pipe(M.at(x, 0, 0), M.at(x, .26, 0), .055, C.foam, L, 8, true); m.pipe(M.at(x, .14, 0), M.at(x, .18, 0), .058, C.amber, L, 8); } },
    studbox(m, M, L) { m.box(M, -.2, 0, -.13, .2, .2, .13, C.red, L); m.box(M, -.17, .2, -.1, .17, .22, .1, C.steel, L); for (let i = -2; i < 3; i++) m.pipe(M.at(i * .06, .2, 0), M.at(i * .06, .29, 0), .014, C.brass, L, 5, true); },
  };
  for (const id of ["bar", "foam", "driver"]) GOODS[id] = (m, M, L) => TOOL[id](m, frame(0, .1, 0, Math.PI / 2, 0, Math.PI / 2, M), L);
  GOODS.rods = (m, M, L) => { for (const x of [-.09, 0, .09]) TOOL.rods(m, frame(0, .04, x, Math.PI / 2, 0, 0, M), L); };

  function cageModel(m, x, y, z, L, gate, turned = 0) {
    const M = frame(x, y, z, turned), b = (rgb, ...p) => m.box(M, ...p, rgb, L);
    b(C.steel, -1.45, -.12, -1.45, 1.45, .02, 1.45); b(C.dark, -1.45, 2.5, -1.45, 1.45, 2.62, 1.45);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b(C.amber, sx * 1.4 - .05, 0, sz * 1.4 - .05, sx * 1.4 + .05, 2.5, sz * 1.4 + .05);
    for (const sx of [-1, 1]) { b(C.steel, sx * 1.4 - .025, 1, -1.35, sx * 1.4 + .025, 1.07, 1.35); b(C.petrol, sx * 1.4 - .015, 0, -1.35, sx * 1.4 + .015, .55, 1.35); }
    b(C.petrol, -1.35, 0, -1.415, 1.35, 2.5, -1.385); b(C.steel, -.3, 2.62, -.06, .3, 2.9, .06); m.box(M, -.35, 2.44, -.35, .35, 2.5, .35, [1, .95, .8], [1, 1, 1], true);
    if (gate < 1) { const h = gate * 2.2; for (let i = -6; i <= 6; i++) b(C.steel, i * .21 - .015, h, 1.38, i * .21 + .015, Math.min(2.45, h + 1.1), 1.41); b(C.amber, -1.35, h + 1.05, 1.37, 1.35, h + 1.12, 1.42); b(C.amber, -1.35, h + .1, 1.37, 1.35, h + .16, 1.42); }
    for (const s of [-.1, .1]) m.pipe(M.at(s, 2.9, 0), M.at(s, 34, 0), .02, C.dark, L, 4);
  }

  /* ---- small things in the air */
  const bits = []; const puff = (o) => { if (bits.length < 520) bits.push({ vx: 0, vy: 0, vz: 0, t: 0, life: 1, size: .1, grow: 0, a: .5, fall: 0, add: false, rgb: [1, 1, 1], ...o }); };
  const near = (p, d) => Math.hypot(p.x - R.G.me.x, p.z - R.G.me.z) < d;
  function happen(e) {
    const p = e.at, spray = (n, o) => { for (let i = 0; i < n; i++) puff({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - .5) * 4, vy: Math.random() * 3, vz: (Math.random() - .5) * 4, ...o }); };
    if (e.name === "foam") { const o = R.eye(); for (let i = 0; i < 12; i++) puff({ x: o.x + p.x * .6 - p.z * .14, y: o.y + p.y * .6 - .16, z: o.z + p.z * .6 + p.x * .14, vx: p.x * (10 + i * .4) + (Math.random() - .5), vy: p.y * 10 + .3 + Math.random() * .6, vz: p.z * (10 + i * .4) + (Math.random() - .5), life: .5, size: .04, grow: .22, a: .85, fall: 4, rgb: C.foam }); }
    if (e.name === "driver") spray(0, {}); if (e.name === "latch") spray(26, { life: .7, size: .05, add: true, a: 1, fall: 9, rgb: [1, .75, .3] });
    if (e.name === "knock" || e.name === "break") spray(e.name === "break" ? 40 : 14, { life: .8, size: .06, a: .9, fall: 9, rgb: C.wood });
    if (e.name === "splat" || e.name === "plugged") spray(14, { life: .6, size: .08, grow: .2, a: .8, fall: 5, rgb: C.foam }); if (e.name === "clink") spray(8, { life: .4, size: .03, add: true, a: 1, fall: 9, rgb: [1, .8, .5] });
    if (e.name === "earth") spray(50, { y: W.WATER, vy: 3.5, life: .9, size: .07, add: true, a: .9, fall: 9, rgb: [.6, .85, 1] });
  }
  function air(dt) {
    const G = R.G;
    if (!calm) {
      W.jets.forEach((j, i) => { if (R.jetOn(i) && near(j, 22)) for (let k = 0; k < 2; k++) if (Math.random() < dt * 34) puff({ x: j.x, y: j.y, z: j.z + j.dir * .15, vx: (Math.random() - .5) * .7, vy: (Math.random() - .3) * .9, vz: j.dir * (6 + Math.random() * 2), life: .75, size: .14, grow: 1.1, a: .4, rgb: [.95, .92, .88] }); });
      if (!G.power && !G.earth && near(W.cable, 18) && Math.random() < dt * 9) for (let k = 0; k < 6; k++) puff({ x: W.cable.x, y: W.WATER + .1, z: W.cable.z, vx: (Math.random() - .5) * 5, vy: Math.random() * 4, vz: (Math.random() - .5) * 5, life: .5, size: .035, add: true, a: 1, fall: 9, rgb: [.7, .88, 1] });
      if (G.shake > .4 && Math.random() < dt * 40) puff({ x: G.me.x + (Math.random() - .5) * 5, y: G.me.y + 2.8, z: G.me.z + (Math.random() - .5) * 5, vy: -1, life: 1.6, size: .1, grow: .3, a: .3, fall: 1, rgb: [.5, .45, .4] });
      if (G.me.z > 34 && Math.random() < dt * 5) puff({ x: 47 + Math.random() * 16, y: -15, z: 41 + Math.random() * 9, vy: 1.6, life: 7, size: 1.4, grow: .5, a: .1, rgb: [1, .6, .4] });
    }
    for (const b of bits) { b.t += dt; b.vy -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const drag = b.grow > .5 ? Math.exp(-dt * 1.7) : 1; b.vx *= drag; b.vz *= drag; }
    for (let i = bits.length; i--;) if (bits[i].t > bits[i].life) bits.splice(i, 1);
  }

  /* ---- one picture */
  const VERT = "attribute vec3 p;attribute vec2 t;uniform mat4 view,proj;varying vec2 vt;varying vec3 vp;", TORCH = "uniform float torch;vec3 beam(){float d=length(vp),c=smoothstep(.915,.985,-vp.z/d);return torch*c*vec3(1.,.96,.82)*1.7/(1.+.018*d*d);}uniform vec4 fog;vec3 mist(vec3 c){return mix(fog.rgb,c,exp(-length(vp)*fog.a));}";
  const program = (vs, fs, names) => { const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 vt;varying vec3 vp;" + fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("shader: " + gl.getProgramInfoLog(p)); const o = { p }; for (const n of names) o[n] = gl.getUniformLocation(p, n); return o; };
  function init(target) {
    canvas = target; draws = []; gl = canvas.getContext("webgl", { alpha: false, antialias: true, preserveDrawingBuffer: false }); if (!gl) return false;
   
    world = program(VERT + "attribute vec2 l;varying vec2 vl;void main(){vec4 q=view*vec4(p,1.);vp=q.xyz;vt=t;vl=l;gl_Position=proj*q;}", "varying vec2 vl;uniform sampler2D s,l0,l1,l2;uniform vec3 on;" + TORCH + "void main(){vec3 c=texture2D(s,vt).rgb,l=2.*(texture2D(l0,vl).rgb+texture2D(l1,vl).rgb*on.x+texture2D(l2,vl).rgb*on.y)+beam();gl_FragColor=vec4(mist(c*l*1.25),1.);}", ["view", "proj", "s", "l0", "l1", "l2", "on", "torch", "fog"]);
    paint = program(VERT + "attribute vec4 k;varying vec4 vk;void main(){vec4 q=view*vec4(p,1.);vp=q.xyz;vt=t;vk=k;gl_Position=proj*q;}", "varying vec4 vk;uniform sampler2D s;uniform vec3 mode;" + TORCH + "void main(){vec4 c=texture2D(s,vt);vec3 r=c.rgb*(vk.rgb*1.2+beam()*mode.x*(vk.rgb+.15));if(mode.y<.5)r=mist(r);gl_FragColor=vec4(r*mix(1.,c.a*vk.a,mode.z),c.a*vk.a);}", ["view", "proj", "s", "mode", "torch", "fog"]);
    for (const o of [world, paint]) for (const n of ["p", "t", "l", "k"]) o["a_" + n] = gl.getAttribLocation(o.p, n);
    surfaces(); const n = build(); fixtures(); live = gl.createBuffer(); gl.enable(gl.DEPTH_TEST); return n;
  }
  let live; const solid = new Mesh(20000), clear = new Mesh(4000), shine = new Mesh(4000);
  const cam = { f: 1, aspect: 1, view: new Float32Array(16), proj: new Float32Array(16) };
  function lens(w, h) { const f = 1 / Math.tan((h > w ? 80 : 70) / 2 * Math.PI / 180), n = .03, z = 90, a = w / h; Object.assign(cam, { f, aspect: a }); cam.proj.set([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); }
  function eyeTo(x, y, z, yaw, pitch, roll) {
    const s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), f = [s * cp, sp, -c * cp]; let r = [c, 0, s], u = cross(r, f);
    if (roll) { const cr = Math.cos(roll), sr = Math.sin(roll), r0 = r; r = r0.map((v, i) => v * cr + u[i] * sr); u = u.map((v, i) => v * cr - r0[i] * sr); }
    const d = (v) => -(v[0] * x + v[1] * y + v[2] * z), g = f.map((v) => -v); cam.view.set([r[0], u[0], g[0], 0, r[1], u[1], g[1], 0, r[2], u[2], g[2], 0, d(r), d(u), d(g), 1]); cam.r = r; cam.u = u; cam.e = [x, y, z];
  }
  /* The direction of a point of the picture; x and y from -1 to 1. */
  function toward(nx, ny) { const { yaw, pitch } = R.G.me, s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), f = [s * cp, sp, -c * cp], r = [c, 0, s], u = cross(r, f), a = nx * cam.aspect / cam.f, b = ny / cam.f, v = unit3([0, 1, 2].map((i) => f[i] + r[i] * a + u[i] * b)); return { x: v[0], y: v[1], z: v[2] }; }

  function resize(w, h, ratio) { canvas.width = Math.max(2, Math.round(w * ratio * scale)); canvas.height = Math.max(2, Math.round(h * ratio * scale)); lens(w, h); }
  function things(G) {
    const m = solid.clear(), t = G.t; clear.clear(); shine.clear();
    const L = (x, y, z, key) => lit(x, y, z, key), glowing = (x, y, z, r, rgb, a = 1) => dot(shine, x, y, z, r, rgb, a);
    W.lights.forEach((l, i) => {                                             /* lamps; those of the mains stay dark without it */
      if (l.y < -10 || l.power > 2 || Math.hypot(l.x - G.me.x, l.y - G.me.y, l.z - G.me.z) > 45) return;
      const on = l.kind === 1 ? (G.power ? 1 : .08) : l.kind === 2 ? flick : 1, c = l.rgb.map((v) => Math.min(1, v * .7 + .4) * on), up = W.reach(l.x, l.y, l.z, 0, 1, 0, 2), y = l.y + Math.min(up, .5); if (up > 1.9) return;
      m.box(HERE, l.x - .34, y - .08, l.z - .13, l.x + .34, y, l.z + .13, C.dark, [.6, .6, .6]); m.box(HERE, l.x - .3, y - .12, l.z - .09, l.x + .3, y - .08, l.z + .09, c, [1, 1, 1], true); if (on > .3) glowing(l.x, y - .14, l.z, .75, l.rgb.map((v) => v * .3 * on));
    });
    if (G.phase === "ride" || G.me.z < 14 && G.me.x < 6) { const y = G.cage; cageModel(m, 0, G.phase === "ride" ? y : 0, 0, L(0, Math.min(57, (G.phase === "ride" ? y : 0) + 1.6), 0).map((v) => v + .35), G.phase === "ride" ? 0 : Math.min(1, (t - R.RIDE) * 1.2)); }
    if (G.me.z > 50) { const y = G.phase === "leave" || G.phase === "done" ? G.me.y : -8; cageModel(m, 55, y, 73, L(55, clamp(y + 1.6, -6, 28), 72.5).map((v) => v + .25), 1, Math.PI); const a = G.phase === "walk" ? .7 : -.7, M = frame(56.3, y, 74.2); m.box(M, -.12, .9, -.1, .12, 1.4, .1, C.petrol, L(56, -6.6, 73, "lv")); m.pipe(M.at(0, 1.2, -.1), M.at(0, 1.2 + Math.sin(a) * .3, -.1 - Math.cos(a) * .3), .025, C.red, [1, 1, 1], 6, true); }
    if (!G.suit) { suitModel(m, L(W.suit.x, 1.6, 6.4, "suit").map((v) => v * .95)); }
    for (const it of W.items) if ((!G.taken[it.id] || it.again && t - G.taken[it.id] > 10) && Math.abs(it.y - G.me.y) < 14 && near(it, 26)) GOODS[it.kind](m, frame(it.x, it.y, it.z, it.id === "aid1" ? -Math.PI / 2 : 0), L(it.x, it.y + .4, it.z, it.id).map((v) => v * 1.1 + .08));
    const leaf = (b, open, key, along) => { const l = L((b.x0 + b.x1) / 2 - (along === "z" ? .5 : 0), 1.4, (b.z0 + b.z1) / 2 - (along === "x" ? .5 : 0), key).map((v) => v * .9 + .05), s = (along === "z" ? b.z1 - b.z0 : b.x1 - b.x0) * open * .97, M = along === "z" ? frame(0, 0, s) : frame(s, 0, 0); m.box(M, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, C.petrol, l); for (const [a, h] of [[.12, .06], [1.05, .22], [2.3, .06]]) m.box(M, b.x0 - .02, a, b.z0 + .02, b.x1 + .02, a + h, b.z1 - .02, C.amber, l); };
    if (near({ x: 13.7, z: 8 }, 24)) leaf(W.door, G.door, "door", "z"); if (near({ x: 55, z: 13 }, 26)) leaf(W.hatch, G.hatch, "hatch", "x");
    if (near({ x: 19, z: 8 }, 24)) { const l = L(18.4, 1.4, 8, "planks"), whole = 5 - (G.planks >= 3 ? 5 : G.planks); for (let i = 0; i < 5; i++) { const lean = (i * 37 % 7 - 3) * .035, up = i < whole; m.box(up ? frame(19.2, .28 + i * .46, 8, 0, lean, 0) : frame(19.5 + i * .17, .03 + (i % 2) * .05, 7.7 + i * .16, .5 + i * .7, 0, 0), -.04, -.13, up ? -1.02 : -.55, .04, .13, up ? 1.02 : .55, [C.wood[0] * (1 - i * .06), C.wood[1], C.wood[2]], l); } }
    if (near({ x: 32, z: 8 }, 26)) W.jets.forEach((j, i) => { const l = L(j.x, 1.4, 8, "jet" + i); m.pipe([j.x, j.y, j.z - j.dir * .12], [j.x, j.y, j.z + j.dir * .1], .17, C.brass, l.map((v) => v + .25), 12, true, .2); for (let k = 0; k < G.jets[i] * 4; k++) { const a = k * 2.4, r = .05 + (k % 4) * .055; m.ball([j.x + Math.cos(a) * r, j.y + Math.sin(a) * r, j.z + j.dir * .14], .11, C.foam, l.map((v) => v + .3), 4); } if (calm && R.jetOn(i)) for (let k = 0; k < 9; k++) dot(clear, j.x, j.y + k * .03, j.z + j.dir * (.2 + k * .42), .18 + k * .075, [.95, .92, .88], .34); });
    if (G.me.x > 38 && G.me.z < 40) {
      const b = W.breaker, l = L(54.8, 1.4, 10.6, "br").map((v) => v + .1), a = G.power ? -.8 : .8; m.box(HERE, 55.45, 1, 10.25, 55.62, 1.75, 10.95, C.shell, l); m.pipe([55.45, 1.4, b.z], [55.45 - .3 * Math.cos(a), 1.4 + .3 * Math.sin(a), b.z], .03, C.red, [1, 1, 1], 6, true); const g = G.power ? [.3, 1, .4] : [1, .2, .1]; m.box(HERE, 55.43, 1.62, 10.35, 55.46, 1.69, 10.45, g, [1, 1, 1], true);
      for (const p of W.posts) { const e = L(54.9, 1.4, p.z, p.kind).map((v) => v + .1), c = p.kind === "energy" ? C.amber : [.45, .9, .85], f = G.posts[p.kind] / (p.kind === "energy" ? 75 : 50) * (G.power ? 1 : 0); m.box(HERE, 55.78, .85, p.z - .28, 56, 1.75, p.z + .28, C.shell, e); m.box(HERE, 55.76, .95, p.z - .2, 55.79, 1.2, p.z + .2, C.dark, e); if (p.kind === "aid") { m.box(HERE, 55.755, 1, p.z - .03, 55.77, 1.16, p.z + .03, C.white, e); m.box(HERE, 55.755, 1.05, p.z - .09, 55.77, 1.11, p.z + .09, C.white, e); } m.box(HERE, 55.76, 1.28, p.z - .2, 55.785, 1.65, p.z + .2, C.dark, e); if (f > 0) m.box(HERE, 55.75, 1.3, p.z - .17, 55.775, 1.3 + .33 * f, p.z + .17, c, [1, 1, 1], true); }
      const k = W.cable, e = L(49, 2, 6.6, "cable"); let p = [47.6, 3.5, 5]; for (let i = 1; i <= 9; i++) { const f = i / 9, q = [mix(47.6, k.x, f), mix(3.5, W.WATER - .2, f ** .7) - Math.sin(f * 3.1) * .3, mix(5, k.z, f)]; m.pipe(p, q, .045, C.dark, e, 5); p = q; }
      if (!G.power && !G.earth) { const live = (n) => (calm ? .5 : Math.sin(n * 91.7 + Math.floor(t * 14) * 7.3) * .5 + .5); for (let j = 0; j < 6; j++) { let a = [k.x, W.WATER + .12, k.z]; const g = j * 1.05 + live(j) * .8; for (let i = 1; i < 9; i++) { const f = g + (live(i * 5 + j) - .5) * 1.1, b = [k.x + Math.cos(f) * i * .2, W.WATER + .03 + live(i * 3 + j) * .16, k.z + Math.sin(f) * i * .2]; strip(shine, a, b, .009, [.75, .92, 1]); a = b; } } glowing(k.x, W.WATER + .15, k.z, 1.1, [.3, .5, .8]); }
      if (G.me.z < 14) { const [x0, z0, x1, z1] = [44, 3, 54, 13], d = calm ? 0 : t * .03, uv = [[0, 0], [4, 0], [4, 4], [0, 4]].map(([a, b]) => [a + d, b + d * .7]), l = G.power ? .8 : .42; waterMesh.clear().quad([[x0, W.WATER, z0], [x1, W.WATER, z0], [x1, W.WATER, z1], [x0, W.WATER, z1]], [l, l * 1.05, l * 1.1], .72, uv); } else waterMesh.clear();
      if (G.me.z > 10) { const p0 = W.pit; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const w = calm ? 0 : Math.sin(t * .4 + i * 2 + j) * .5; dot(clear, p0.x0 + .6 + (i % 3) * 2.4 + w, W.GAS - .15 - (j % 3) * .55, p0.z0 + 1.2 + (i * 1.9 + j * 2.3) % 15.6, 1.75, G.power ? [.62, .68, .2] : [.34, .38, .12], .2); } }
    } else waterMesh.clear();
    if (G.me.z > 34) {
      const a = (1 - G.bridge) * (Math.PI / 2 - .04), M = frame(55, 0, 50, 0, a), l = L(55, 2, 49, "bridge").map((v) => v + .15); m.box(M, -1, -.25, -9, 1, -.12, 0, C.dark, l); for (let i = 0; i < 6; i++) { m.box(M, -1, -.33, -8.8 + i * 1.6, 1, -.25, -8.55 + i * 1.6, C.amber, l); m.pipe(M.at(i % 2 ? -.95 : .95, -.3, -8.7 + i * 1.6), M.at(i % 2 ? .95 : -.95, -.3, -7.2 + i * 1.55), .04, C.steel, l, 5); } for (let i = 0; i < 9; i++) m.box(M, -.96, -.12, -9 + i + .04, .96, 0, -8.04 + i, C.steel, l); for (const s of [-1, 1]) { m.box(M, s * .97 - .03, .95, -9, s * .97 + .03, 1.02, 0, C.amber, l); for (let i = 0; i <= 6; i++) m.box(M, s * .97 - .03, 0, -9 + i * 1.5, s * .97 + .03, .95, -8.94 + i * 1.5, C.amber, l); }
      W.latches.forEach((q, i) => { const on = !G.latches[i], l2 = L(q.x, q.y, 49.6, "latch"); m.box(HERE, q.x - .3, q.y - .3, 50.02, q.x + .3, q.y + .3, 50.2, C.dark, l2); m.pipe([q.x, q.y, 50.05], [q.x, q.y, 49.93], .22, on ? [1, .45, .1] : [.2, .1, .08], on ? [1, 1, 1] : l2, 14, true); if (on) { glowing(q.x, q.y, 49.8, .9 + (calm ? 0 : Math.sin(t * 5) * .15), [.7, .3, .08]); m.box(HERE, Math.min(q.x, 55 + Math.sign(q.x - 55)), q.y - .05, 49.72, Math.max(q.x, 55 + Math.sign(q.x - 55)), q.y + .05, 49.8, C.steel, l2); } });
    }
    for (const r of G.thrown) { const M = frame(r.x, r.y, r.z, Math.atan2(r.vx, -r.vz), r.done ? (r.wet ? 1.2 : 0) : Math.atan2(r.vy, 9)); TOOL.rods(m, M, L(r.x, Math.max(r.y, -1) + .3, r.z)); }
    for (const b of bits) { const f = b.t / b.life, l = b.add ? [1, 1, 1] : lit(b.x, b.y, b.z, "p" + Math.round(b.x / 2) + "," + Math.round(b.y / 2) + "," + Math.round(b.z / 2)).map((v) => .25 + v * .75); dot(b.add ? shine : clear, b.x, b.y, b.z, b.size + b.grow * b.t, b.rgb.map((v, i) => v * l[i]), b.a * (1 - f)); }
  }
  const waterMesh = new Mesh(12), hand = new Mesh(4000);
  function dot(m, x, y, z, r, rgb, a) { const { r: R1, u } = cam, P = (i, j) => [x + (R1[0] * i + u[0] * j) * r, y + (R1[1] * i + u[1] * j) * r, z + (R1[2] * i + u[2] * j) * r]; m.quad([P(-1, 1), P(1, 1), P(1, -1), P(-1, -1)], rgb, a); }
  function strip(m, a, b, r, rgb) { m.quad([[a[0], a[1] + r, a[2]], [b[0], b[1] + r, b[2]], [b[0], b[1] - r, b[2]], [a[0], a[1] - r, a[2]]], rgb, 1, [[.3, .5], [.7, .5], [.7, .5], [.3, .5]]); }

  function held(G) {                                                         /* the tool, in the right hand */
    hand.clear(); if (!G.suit || !G.hand || G.phase !== "walk") return;
    const e = R.eye(), l = lit(e.x, e.y - .3, e.z, "").map((v) => v * .95 + .1), step = calm ? 0 : G.me.walked * 2.1, out = G.wait > .3 && G.hand !== "bar" && G.hand !== "rods" ? (G.wait - .3) * 2 : 0, dip = G.reload ? Math.sin(Math.min(1, G.reload / 1.5) * Math.PI) * .22 : 0, hit = G.swing;
    const base = frame(e.x, e.y, e.z, G.me.yaw, G.me.pitch), sway = [Math.cos(step) * .008, Math.abs(Math.sin(step)) * -.01];
    let M;
    if (G.hand === "bar") M = frame(.27 - hit * .14 + sway[0], -.27 + hit * .1 + sway[1], -.42 - hit * .12, -.32 - hit * .5, .95 - hit * 1.15, -.1, base);
    else if (G.hand === "rods") M = frame(.24 + sway[0], -.2 + sway[1] - hit * .3, -.42 - hit * .2, -.12, .5 - hit * .6, 0, base);
    else M = frame(.17 + sway[0], -.155 + sway[1] - dip - out, -.36 + hit * .04, -.07, .06 + hit * .07 - dip * 1.6, .04, base);
    if (!(G.hand === "rods" && !G.tools.rods.spare)) TOOL[G.hand](hand, M, l);
    const g = G.hand === "bar" ? [0, 0, .2] : G.hand === "rods" ? [0, 0, .12] : [0, -.1, .118], A = M.at(...g), back = base.at(.34, -.56, .06); hand.ball(A, .045, C.dark, l, 7);
    if (g[1]) for (let i = 0; i < 4; i++) hand.pipe(M.at(-.034, -.055 - i * .026, .105), M.at(.036, -.055 - i * .026, .1), .0155, C.shell, l, 6, true); hand.pipe(A, back, .042, C.shell, l, 12, false, .08); const w = [0, 1, 2].map((i) => mix(A[i], back[i], .2)), w2 = [0, 1, 2].map((i) => mix(A[i], back[i], .27)); hand.pipe(w, w2, .056, C.amber, l, 12, true);
  }

  const send = (o, mesh, texture, mode, buffer) => {
    if (!mesh.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, buffer || live); if (!buffer) gl.bufferData(gl.ARRAY_BUFFER, mesh.d.subarray(0, mesh.n * 9), gl.DYNAMIC_DRAW);
    for (const [a, n, at] of [[o.a_p, 3, 0], [o.a_t, 2, 12], [o.a_k, 4, 20]]) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 36, at); }
    gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform3fv(o.mode, mode); gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  };
  function render(dt, options = {}) {
    calm = !!options.calm; const G = R.G, me = G.me, t = G.t;
    flick = calm ? .8 : Math.sin(t * 23) + Math.sin(t * 7.1) + Math.sin(t * 41) > 1.35 ? .25 : 1; if (G.phase === "ride" && t > 21.4) flick = 0;
    air(dt); const bob = calm || !me.ground ? 0 : Math.sin(me.walked * 4.2) * .035, sh = calm ? 0 : G.shake ** 2 * .1, j = (n) => Math.sin(t * 47 * n) * sh, dead = G.phase === "dead" ? Math.min(1, (t - G.ended) * 2 + (options.dead || 0)) : 0;
    eyeTo(me.x + j(1), me.y + R.EYE + bob + j(1.3) - dead * 1.2, me.z + j(.8), me.yaw, me.pitch + (calm ? 0 : G.hurt * .035), dead * .7 + j(1.7) * .3);
    things(G); held(G);
    const dark = G.phase === "ride" ? clamp((t - .8) / 3, 0, 1) * (t > 21.4 ? .5 : 1) : 1, bright = G.phase === "leave" || G.phase === "done" ? clamp((t - G.ended) / 9, 0, 1) : 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    const low = me.y < W.GAS - .4 && me.z > 16 && me.z < 33, fog = low ? [.26, .3, .07, .16] : me.z > 36 && me.z < 56 ? [.07, .05, .06, .012] : [.012, .012, .016, .016], beam = G.torch.on ? 1 : 0;
    const common = (o) => { gl.useProgram(o.p); gl.uniformMatrix4fv(o.view, false, cam.view); gl.uniformMatrix4fv(o.proj, false, cam.proj); gl.uniform1f(o.torch, beam); gl.uniform4fv(o.fog, fog); };
    common(world); gl.uniform3f(world.on, G.power ? 1 : 0, flick, 0); [["s", 0], ["l0", 1], ["l1", 2], ["l2", 3]].forEach(([n, i]) => gl.uniform1i(world[n], i)); maps.forEach((m, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, m); }); gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, world.buffer); for (const [a, n, at] of [[world.a_p, 3, 0], [world.a_t, 2, 12], [world.a_l, 2, 20]]) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 28, at); }
    for (const d of draws) { gl.bindTexture(gl.TEXTURE_2D, tex[d.name]); gl.drawArrays(gl.TRIANGLES, d.start, d.count); }
    common(paint); send(paint, props, white, [1, 0, 0], props.buffer); send(paint, signMesh, signTex, [1, 0, 0], signMesh.buffer); send(paint, solid, white, [1, 0, 0]);
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); send(paint, waterMesh, tex.water, [.4, 0, 0]); send(paint, clear, dots, [.2, 0, 0]); gl.blendFunc(gl.ONE, gl.ONE); send(paint, shine, dots, [0, 1, 1]);
    gl.depthMask(true); gl.disable(gl.BLEND); if (hand.n) { gl.clear(gl.DEPTH_BUFFER_BIT); send(paint, hand, white, [0, 1, 0]); }
    return { dark, bright };
  }
  window.SCENE = { init, render, lost: () => gl.isContextLost(), settle: (n) => { while (n--) air(.025); }, resize, toward, happen, clear: () => { bits.length = 0; }, set scale(v) { scale = v; }, get scale() { return scale; }, get canvas() { return canvas; } };
})();
