"use strict";
/* The same solids without a graphics card, on a plain canvas. First every triangle leaves its number in the pixels where it is
   the nearest one; then each pixel gets its surface and its lights once, so the time goes with the size of the picture.
   No shadows, shine or soft light. This file is also the worker that does it, so that the page is free meanwhile. */
if (typeof importScripts === "function") importScripts("solid.js");
const Flat = (() => {
  const { M, V } = typeof module === "object" ? require("./solid.js") : Solid, NEAR = .08, MOST = 960; // no picture is wider than MOST
  const bright = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2); // a colour as light
  const film = Uint8ClampedArray.from({ length: 4097 }, (_, i) => { const x = (i / 1024) ** 2; return 255 * Math.min(1, (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)) ** (1 / 2.2); }); // light as a colour, by its root
  const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function painter() {
    const sets = {}; let w = 0, h = 0, image, near, who, pics, places = new Float32Array(3e5), triAt = new Int32Array(2e5), triOf = new Uint8Array(2e5), glass = null;
    function add(name, m, bones) {
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.v.length; i++) if (i % 8 < 3) { lo[i % 8] = Math.min(lo[i % 8], m.v[i]); hi[i % 8] = Math.max(hi[i % 8], m.v[i]); }
      sets[name] = { v: m.v, c: m.c, i: m.i, bones, mid: V.mix(lo, hi, .5), r: V.len(V.sub(hi, lo)) / 2 };
    }
    /* the bend of the lens and the dark edge: for each pixel, the place it shows and how much light is left */
    function bend(lens) {
      if (glass?.lens === lens) return glass; const x = new Float32Array(w * h), y = new Float32Array(w * h), edge = new Float32Array(w * h);
      for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n++) { const a = (i + .5) / w * 2 - 1, b = (j + .5) / h * 2 - 1, k = (1 + lens * (a * a + .5 * b * b)) / (1 + lens * 1.05); x[n] = Math.min(w - 1, Math.max(0, (a * k + 1) / 2 * w)); y[n] = Math.min(h - 1, Math.max(0, (b * k + 1) / 2 * h)); edge[n] = ease(.55, 1.75, Math.hypot(a, b * .82)); }
      return glass = { lens, x, y, edge };
    }
    /* the pictures of the walls, and smaller copies for what is far */
    function pictures(data, S, n) {
      pics = [{ d: data, S }]; for (let s = S / 2; s >= 64; s /= 2) {
        const a = pics.at(-1).d, d = new Uint8Array(s * s * 4 * n), row = s * 8; for (let p = 0, o = 0; p < n; p++) for (let y = 0; y < s; y++) { let i = (p * 2 * s + y * 2) * row; for (let x = 0; x < s; x++, i += 8) for (let c = 0; c < 4; c++, o++) d[o] = (a[i + c] + a[i + 4 + c] + a[i + row + c] + a[i + row + 4 + c]) >> 2; } pics.push({ d, S: s });
      }
    }

    function look(view, post) {
      const [bx, by, bw, bh] = view.box ?? [0, 0, 1, 1], x0 = Math.round(bx * w), x1 = Math.round((bx + bw) * w), y0 = Math.round((1 - by - bh) * h), y1 = Math.round((1 - by) * h), X = (x0 + x1) / 2, Y = (y0 + y1) / 2, f = (x1 - x0) / 2 / Math.tan(view.fov / 2), back = M.back(view.eye), wide = (x1 - x0) / 2 / f, tall = (y1 - y0) / 2 / f;
      const all = []; let room = 0, n = 0; for (const [name, m] of view.sets) if (sets[name]) all.push({ s: sets[name], m: m ? M.mul(back, m) : back }); if (view.body && sets.body) all.push({ s: sets.body, all: view.body.map((b) => M.mul(back, b)) });

      /* the surface: the triangle `mine`, and where on it the line through x, y ends */
      let mine = 0, it, a8, b8, c8, k0, k1, k2, fine; const G = new Float64Array(9), N = new Float64Array(9);
      function take(t) {
        mine = t; it = all[triOf[t]]; const s = it.s, i = triAt[t], P = places, a = it.off + s.i[i] * 3, b = it.off + s.i[i + 1] * 3, c = it.off + s.i[i + 2] * 3; a8 = s.i[i] * 8; b8 = s.i[i + 1] * 8; c8 = s.i[i + 2] * 8;
        for (let r = 0; r < 3; r++) { const u = r === 0 ? b : r === 1 ? c : a, v = r === 0 ? c : r === 1 ? a : b; G[r * 3] = P[u + 1] * P[v + 2] - P[u + 2] * P[v + 1]; G[r * 3 + 1] = P[u + 2] * P[v] - P[u] * P[v + 2]; G[r * 3 + 2] = P[u] * P[v + 1] - P[u + 1] * P[v]; }
        for (let r = 0; r < 3; r++) { const q = r === 0 ? a8 : r === 1 ? b8 : c8, m = it.m ?? it.all[s.bones[q / 2]], x = s.v[q + 3], y = s.v[q + 4], z = s.v[q + 5]; for (let k = 0; k < 3; k++) N[r * 3 + k] = m[k] * x + m[4 + k] * y + m[8 + k] * z; }
        const v = s.v, u1 = v[b8 + 6] - v[a8 + 6], v1 = v[b8 + 7] - v[a8 + 7], u2 = v[c8 + 6] - v[a8 + 6], v2 = v[c8 + 7] - v[a8 + 7]; fine = pics ? pics[0].S / f * Math.sqrt(Math.abs(u1 * v2 - u2 * v1) / Math.hypot(G[0] + G[3] + G[6], G[1] + G[4] + G[7], G[2] + G[5] + G[8])) : 0; // dots of the picture in one pixel, at a distance of 1
      }
      const on = (dx, dy) => { k0 = G[0] * dx + G[1] * dy - G[2]; k1 = G[3] * dx + G[4] * dy - G[5]; k2 = G[6] * dx + G[7] * dy - G[8]; const s = 1 / (k0 + k1 + k2); k0 *= s; k1 *= s; k2 *= s; };
      const spot = (v, pic, S) => { let x = v[a8 + 6] * k0 + v[b8 + 6] * k1 + v[c8 + 6] * k2, y = v[a8 + 7] * k0 + v[b8 + 7] * k1 + v[c8 + 7] * k2; x -= Math.floor(x); y -= Math.floor(y); return ((pic * S + (y * S | 0)) * S + (x * S | 0)) * 4; };
      function hole(x, y) { if (!pics) return false; if (mine !== id) take(id); on((x + .5 - X) / f, (Y - y - .5) / f); return pics[0].d[spot(it.s.v, 6, pics[0].S) + 3] < 128; }

      /* one triangle on the pixels; its nearness is even over the picture: A x + B y + C */
      let A, B, C, id, cut;
      function fill(ax, ay, bx, by, cx, cy) {
        let t; if (by < ay) { t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; } if (cy < ay) { t = ax; ax = cx; cx = t; t = ay; ay = cy; cy = t; } if (cy < by) { t = bx; bx = cx; cx = t; t = by; by = cy; cy = t; }
        const top = Math.max(y0, Math.ceil(ay - .5)), end = Math.min(y1 - 1, Math.ceil(cy - .5) - 1), long = (cx - ax) / (cy - ay), up = (bx - ax) / (by - ay), low = (cx - bx) / (cy - by);
        for (let y = top; y <= end; y++) {
          const q = y + .5; let l = ax + (q - ay) * long, r = q < by ? ax + (q - ay) * up : bx + (q - by) * low; if (l > r) { t = l; l = r; r = t; }
          const from = Math.max(x0, Math.ceil(l - .5)), to = Math.min(x1 - 1, Math.ceil(r - .5) - 1), row = y * w; let z = A * from + B * y + C;
          for (let x = from; x <= to; x++, z += A) if (z > near[row + x] && !(cut && cut(x, y))) { near[row + x] = z; who[row + x] = id; }
        }
      }
      for (const [o, it] of all.entries()) {
        const { s, m } = it, v = s.v, count = v.length / 8;
        if (m) { const q = M.at(m, s.mid), r = s.r * Math.hypot(m[0], m[1], m[2]); if (q[2] - r > -NEAR || (Math.abs(q[0]) + q[2] * wide) / Math.hypot(1, wide) > r || (Math.abs(q[1]) + q[2] * tall) / Math.hypot(1, tall) > r) continue; }
        if (places.length < room + count * 3) { const more = new Float32Array((room + count * 3) * 1.5); more.set(places); places = more; } const P = places, off = it.off = room; room += count * 3;
        for (let i = 0, a = 0, p = off; i < count; i++, a += 8, p += 3) {
          const x = v[a], y = v[a + 1], z = v[a + 2]; if (m) { P[p] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[p + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[p + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; continue; }
          const k = s.bones[i * 4 + 2] / 255, a1 = it.all[s.bones[i * 4]], a2 = it.all[s.bones[i * 4 + 1]]; for (let c = 0; c < 3; c++) P[p + c] = (a1[c] * x + a1[4 + c] * y + a1[8 + c] * z + a1[12 + c]) * k + (a2[c] * x + a2[4 + c] * y + a2[8 + c] * z + a2[12 + c]) * (1 - k);
        }
        const list = s.i; for (let i = 0; i < list.length; i += 3) {
          const a = off + list[i] * 3, b = off + list[i + 1] * 3, c = off + list[i + 2] * 3, az = P[a + 2], bz = P[b + 2], cz = P[c + 2]; if (az > -NEAR && bz > -NEAR && cz > -NEAR) continue;
          const ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], cx = P[c], cy = P[c + 1], ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, D = nx * ax + ny * ay + nz * az; if (D >= 0) continue; // it shows its back
          if ((ax > -az * wide && bx > -bz * wide && cx > -cz * wide) || (ax < az * wide && bx < bz * wide && cx < cz * wide) || (ay > -az * tall && by > -bz * tall && cy > -cz * tall) || (ay < az * tall && by < bz * tall && cy < cz * tall)) continue;
          if (n + 1 >= triAt.length) { const t = new Int32Array(n * 2), u = new Uint8Array(n * 2); t.set(triAt); u.set(triOf); triAt = t; triOf = u; }
          id = ++n; triAt[id] = i; triOf[id] = o; A = nx / (f * D); B = -ny / (f * D); C = (nx * (.5 - X) / f - ny * (.5 - Y) / f - nz) / D;
          cut = s.c[list[i] * 8 + 4] === 6 ? hole : null; // a sign is cut out of its square
          if (az <= -NEAR && bz <= -NEAR && cz <= -NEAR) { fill(X - ax * f / az, Y + ay * f / az, X - bx * f / bz, Y + by * f / bz, X - cx * f / cz, Y + cy * f / cz); continue; }
          const p = [[ax, ay, az], [bx, by, bz], [cx, cy, cz]], q = []; for (let k = 0; k < 3; k++) { const d = p[k], e = p[(k + 1) % 3]; if (d[2] <= -NEAR) q.push(d); if (d[2] <= -NEAR !== e[2] <= -NEAR) q.push(V.mix(d, e, (-NEAR - d[2]) / (e[2] - d[2]))); }
          const s2 = q.map((d) => [X - d[0] * f / d[2], Y + d[1] * f / d[2]]); for (let k = 2; k < s2.length; k++) fill(...s2[0], ...s2[k - 1], ...s2[k]);
        }
      }

      const L = view.lights.map((l) => ({ p: M.at(back, l.p), c: l.c, r: l.r, d: l.dir ? M.way(back, V.unit(l.dir)) : null, low: l.cos, high: l.dir ? l.cos + (1 - l.cos) * (l.soft ?? .35) : 0, size: l.size ?? .25 })), up = M.way(back, [0, 1, 0]), lens = !view.box && post.lens ? bend(post.lens) : bend(0), pen = image, edge = post.edge ?? .5, expo = post.expo ?? 1, tube = post.tube;
      const sky = view.sky && { ball: M.at(back, view.sky.ball), sun: V.unit(M.way(back, view.sky.sun)), day: V.unit(M.way(back, view.sky.day)), r: view.sky.r };
      mine = 0; for (let y = y0; y < y1; y++) for (let x = x0, o = y * w + x0; x < x1; x++, o++) {
        const sx = lens.x[o], sy = lens.y[o], t = who[(sy | 0) * w + (sx | 0)], dx = (sx - X) / f, dy = (Y - sy) / f; let r = 0, gr = 0, b = 0;
        if (t) {
          if (t !== mine) take(t); on(dx, dy); if (k0 < 0 || k1 < 0 || k2 < 0) { k0 = Math.max(0, k0); k1 = Math.max(0, k1); k2 = Math.max(0, k2); const q = 1 / (k0 + k1 + k2); k0 *= q; k1 *= q; k2 *= q; } // the middle of the pixel may be just outside
          const { v, c } = it.s, pic = c[a8 + 4], P = places, i0 = it.off + a8 / 8 * 3, i1 = it.off + b8 / 8 * 3, i2 = it.off + c8 / 8 * 3, px = P[i0] * k0 + P[i1] * k1 + P[i2] * k2, py = P[i0 + 1] * k0 + P[i1 + 1] * k1 + P[i2 + 1] * k2, pz = P[i0 + 2] * k0 + P[i1 + 2] * k1 + P[i2 + 2] * k2;
          let nx = N[0] * k0 + N[3] * k1 + N[6] * k2, ny = N[1] * k0 + N[4] * k1 + N[7] * k2, nz = N[2] * k0 + N[5] * k1 + N[8] * k2; const q = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz || 1); nx *= q; ny *= q; nz *= q;
          let ar = bright[c[a8] * k0 + c[b8] * k1 + c[c8] * k2 | 0], ag = bright[c[a8 + 1] * k0 + c[b8 + 1] * k1 + c[c8 + 1] * k2 | 0], ab = bright[c[a8 + 2] * k0 + c[b8 + 2] * k1 + c[c8 + 2] * k2 | 0];
          if (it.all) { if (it.s.bones[a8 / 2 + 3] < .5) { const X = Math.abs(v[a8] * k0 + v[b8] * k1 + v[c8] * k2), Y = v[a8 + 1] * k0 + v[b8 + 1] * k1 + v[c8 + 1] * k2; if (X > .205 && Y > .9 ? Math.abs((X - .19) * .581 - (Y - 1.43) * .814 - .44) < .016 : Math.abs(Y - .345) < .017) { ar = .74; ag = .72; ab = .62; } } } // the white bands of the suit
          else if (pics) { let l = 0; if (pic !== 6) for (let k = -pz * fine; k > 1.4 && l < pics.length - 1; k /= 2) l++; const { d, S } = pics[l], e = spot(v, pic, S); ar *= bright[d[e]]; ag *= bright[d[e + 1]]; ab *= bright[d[e + 2]]; }
          const sky = (nx * up[0] + ny * up[1] + nz * up[2]) * .5 + .5; let lr = view.low[0] + (view.high[0] - view.low[0]) * sky, lg = view.low[1] + (view.high[1] - view.low[1]) * sky, lb = view.low[2] + (view.high[2] - view.low[2]) * sky;
          for (let i = 0; i < L.length; i++) {
            const l = L[i], X = l.p[0] - px, Y = l.p[1] - py, Z = l.p[2] - pz, nl = nx * X + ny * Y + nz * Z; if (nl <= 0) continue; const d2 = X * X + Y * Y + Z * Z, far = d2 / (l.r * l.r); if (far >= 1) continue;
            const d = Math.sqrt(d2), k = 1 - far * far; let at = k * k / (d2 + l.size) * nl / d; if (l.d) { let e = (-(X * l.d[0] + Y * l.d[1] + Z * l.d[2]) / d - l.low) / (l.high - l.low); if (e <= 0) continue; if (e < 1) at *= e * e * (3 - 2 * e); } lr += l.c[0] * at; lg += l.c[1] * at; lb += l.c[2] * at;
          }
          const glow = c[a8 + 7] / 25, dull = 1 - c[a8 + 6] / 510; r = ar * (lr * dull + glow); gr = ag * (lg * dull + glow); b = ab * (lb * dull + glow);
        } else if (sky) {
          const len = 1 / Math.sqrt(dx * dx + dy * dy + 1), ex = dx * len, ey = dy * len, ez = -len, [mx, my, mz] = sky.ball, along = mx * ex + my * ey + mz * ez, hit = along * along - (mx * mx + my * my + mz * mz) + sky.r * sky.r;
          if (hit > 0 && along > 0) { const s = along - Math.sqrt(hit), nx = (ex * s - mx) / sky.r, ny = (ey * s - my) / sky.r, nz = (ez * s - mz) / sky.r, v = nx * up[0] + ny * up[1] + nz * up[2], k = ease(-.10, .75, nx * sky.day[0] + ny * sky.day[1] + nz * sky.day[2]) * .92, e = .5 + .5 * Math.sin(v * 21 + Math.sin(v * 47 + nx * 3) + nx * 2); r = (.80 + .2 * e) * k; gr = (.42 + .25 * e) * k; b = (.24 + .22 * e) * k; }
          else { const s = Math.max(0, ex * sky.sun[0] + ey * sky.sun[1] + ez * sky.sun[2]), k = s > .9999 ? 9 : s > .9 ? s ** 5000 * 2.6 + s ** 600 * .35 + s ** 60 * .035 : 0; r = k; gr = k * .93; b = k * .88; }
        }
        let k = 1 - edge * lens.edge[o]; if (tube) { const v = (y + .5) / h * 2 - 1; if (Math.abs((x + .5) / w * 2 - 1) > .767 - .0155 * v * v) k = 0; }
        const e = o * 4; pen[e] = film[Math.min(4096, Math.sqrt(r * expo) * 1024 | 0)] * k; pen[e + 1] = film[Math.min(4096, Math.sqrt(gr * expo) * 1024 | 0)] * k; pen[e + 2] = film[Math.min(4096, Math.sqrt(b * expo) * 1024 | 0)] * k;
      }
    }
    /* the picture, W by H, as the dots of an ImageData */
    function draw(views, post, W, H) {
      if (w !== W || h !== H) { w = W; h = H; near = new Float32Array(w * h); who = new Int32Array(w * h); glass = null; }
      image = new Uint8ClampedArray(w * h * 4); new Uint32Array(image.buffer).fill(0xff000000); near.fill(0); // black, and not clear
      for (const view of views) { who.fill(0); look(view, post); } return image;
    }
    return { add, pictures, draw };
  }

  function make(canvas) {
    const g = canvas.getContext("2d"); if (!g) return null; let here = null, far = null, size = [2, 2], sent = 0, last = null, told = []; const known = [];
    const show = (dots, w, h, n) => { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } g.putImageData(new ImageData(dots, w, h), 0, 0); if (n === sent) { last = null; for (const f of told.splice(0)) f(); } };
    const near = () => { if (here) return; far = null; here = painter(); for (const [what, ...a] of known) here[what](...a); if (last) show(here.draw(...last), last[2], last[3], sent); }; // no worker: on the page
    try { far = new Worker("flat.js"); far.onmessage = ({ data }) => show(...data); far.onerror = (e) => { e.preventDefault(); far?.terminate(); near(); }; } catch { near(); }
    const tell = (...a) => { known.push(a); if (here) here[a[0]](...a.slice(1)); else far.postMessage(a); };
    return {
      flat: true, add: (name, m, bones) => tell("add", name, { v: m.v, c: m.c, i: m.i }, bones), pictures: (...a) => tell("pictures", ...a), resize(w, h) { size = [w, h]; },
      draw(views, post) { last = [views, post, ...size]; sent++; if (here) show(here.draw(...last), ...size, sent); else far.postMessage(["draw", ...last, sent]); },
      after(done) { if (last) told.push(done); else setTimeout(done); }, end() { far?.terminate(); },
    };
  }
  return { make, painter, MOST };
})();
if (typeof module === "object") module.exports = Flat;
else if (typeof importScripts === "function") { const P = Flat.painter(); onmessage = ({ data: [what, ...a] }) => { if (what !== "draw") return P[what](...a); const d = P.draw(...a); postMessage([d, a[2], a[3], a[4]], [d.buffer]); }; }
