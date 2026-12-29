"use strict";
/* CARLINGA: the window. A small ray caster in pixels of 320 x 200, the wire net, the plan of the station.
   The pixels are not square: 320 x 200 fills a 4:3 screen, so each is 1.2 times taller than wide. No DOM. */
(() => {
  const node = typeof module !== "undefined", A = node ? require("./art.js") : window.ART, R = node ? require("./world.js") : window.WORLD;
  const { MW, MH, at, WALLS } = R, { T, tex, sprite, BAYER, C } = A, FX = 176, FY = FX / 1.2, LR = 6;
  const hex = A.hex;

  /* ---- light, baked per sixth of a cell; again when the current or the blinds change ---- */
  const light = new Float32Array(MW * LR * MH * LR); let lightKey = "";
  function bake(G) {
    const key = `${G.power}|${Math.round(G.light * 8)}`; if (key === lightKey) return; lightKey = key;
    const list = R.LAMPS.map(([x, y]) => { const room = at(x, y).room; return { x: x + .5, y: y + .5, k: room === "workshop" ? (G.power ? 1 : 0) : room === "booth" && !G.power ? .35 : 1, r: 4.2 }; });
    if (G.power) list.push({ x: 12.5, y: 11.4, k: .5, r: 2.5 }); else list.push({ x: 12.5, y: 11.3, k: .3, r: 1.8 });
    for (const [x, y] of R.GLOW) list.push({ x: x + .5, y: y + .5, k: .55, r: 2.4 });
    list.push({ x: 21.4, y: 5.5, k: .75, r: 3.4 }, { x: 10.6, y: 5.5, k: .5, r: 3 }, { x: 2.4, y: 4.5, k: .5, r: 2.4 }, { x: 4, y: 12.3, k: .35, r: 2 });
    for (let j = 0; j < MH * LR; j++) for (let i = 0; i < MW * LR; i++) {
      const x = (i + .5) / LR, y = (j + .5) / LR, c = at(i / LR | 0, j / LR | 0); if (!c) { light[j * MW * LR + i] = 0; continue; }
      let l = c.room === "garden" ? .24 + G.light * .62 : c.room === "workshop" && !G.power ? .035 : .16;
      for (const p of list) {
        const dx = p.x - x, dy = p.y - y, d = Math.sqrt(dx * dx + dy * dy); if (!p.k || d > p.r) continue;
        const n = Math.ceil(d * 4); let seen = true; for (let s = 1; s < n && seen; s++) { const q = at(Math.floor(x + dx * s / n), Math.floor(y + dy * s / n)); seen = !!q && (q === c || (!q.door && !q.hatch)); }
        if (seen) l += p.k * (1 - d / p.r) ** 1.4;
      }
      light[j * MW * LR + i] = Math.min(1.25, l);
    }
  }
  const lightAt = (x, y) => light[Math.max(0, Math.min(MH * LR - 1, y * LR | 0)) * MW * LR + Math.max(0, Math.min(MW * LR - 1, x * LR | 0))];

  const zed = new Float32Array(320), over = Array.from({ length: 320 }, () => []);
  /* cam: x y a eye pitch; box: the part of the screen it fills. out is 320 wide. */
  function room(out, G, cam, box, { lamp = false, mark = true, lift = 0 } = {}) {
    bake(G);
    const { x: bx, y: by, w, h } = box, ca = Math.cos(cam.a), sa = Math.sin(cam.a), scale = box.scale ?? 1, fx = FX * scale, fy = FY * scale, mid = by + h / 2 + cam.pitch * h * .38, t = G.t;
    const lampK = lamp ? 1 : 0;
    for (let col = 0; col < w; col++) {
      const sx = bx + col, k = (col + .5 - w / 2) / fx, rx = ca - sa * k, ry = sa + ca * k, list = over[col]; list.length = 0;
      let gx = Math.floor(cam.x), gy = Math.floor(cam.y); const px = Math.sign(rx) || 1, py = Math.sign(ry) || 1, dx = Math.abs(1 / (rx || 1e-9)), dy = Math.abs(1 / (ry || 1e-9));
      let tx = (px > 0 ? gx + 1 - cam.x : cam.x - gx) * dx, ty = (py > 0 ? gy + 1 - cam.y : cam.y - gy) * dy, d = 0, side = 0, u = 0, face = tex.navy, fromRoom = at(gx, gy) ?? at(7, 9), guard = 0;
      while (guard++ < 60) {
        if (tx < ty) { d = tx; tx += dx; gx += px; side = 0; } else { d = ty; ty += dy; gy += py; side = 1; }
        const c = at(gx, gy);
        if (!c) {
          const hit = side ? cam.x + rx * d : cam.y + ry * d; u = hit - Math.floor(hit); const s = side ? (py > 0 ? "n" : "s") : (px > 0 ? "w" : "e"), own = WALLS[`${gx},${gy},${s}`];
          if (s === "n" || s === "e") u = 1 - u;
          face = tex[own ? (own.id === "locker" && G.lockerOpen && gx === 3 ? "lockerOpen" : own.tex) : fromRoom.wall]; break;
        }
        if (mark && !G.seen.has(gy * MW + gx) && d < 9) G.seen.add(gy * MW + gx);
        if (c.door) {                                /* a sheet in the middle of the cell that slides away */
          const dm = (gx + .5 - cam.x) / rx, v = cam.y + ry * dm; if (dm > 0 && Math.floor(v) === gy) { const f = v - gy, o = G.doors[c.door].open; if (f >= o) { d = dm; side = 0; u = px > 0 ? f - o : 1 - (f - o); face = tex.door; break; } }
        } else if (c.hatch) { const dm = (gy + .5 - cam.y) / ry, v = cam.x + rx * dm; if (dm > 0 && Math.floor(v) === gx) list.push(dm, v - gx); }
        fromRoom = c;
      }
      zed[col] = d;
      const top = mid - (1 - cam.eye) * fy / d, bottom = mid + cam.eye * fy / d, wx = cam.x + rx * (d - .02), wy = cam.y + ry * (d - .02);
      const flash = (l, dist, row) => { l += lift; if (lampK) { const q = ((col - w / 2) / (w * .4)) ** 2 + ((row - by - h * .55) / (h * .52)) ** 2; if (q < 1) l += lampK * (1 - q) ** .7 * 1.25 / (1 + dist * dist * .07); } return l; };
      const tone = (c, l, row) => { const v = Math.max(0, Math.min(22, l * 18 + BAYER[(sx & 3) + (row & 3) * 4] / 16 | 0)); const m = v * 16, r = Math.min(255, (c & 255) * m >> 8), g = Math.min(255, (c >> 8 & 255) * m >> 8), b = Math.min(255, (c >> 16 & 255) * m >> 8); return (0xff000000 | b << 16 | g << 8 | r) >>> 0; };
      const y0 = Math.max(by, Math.ceil(top)), y1 = Math.min(by + h, Math.ceil(bottom)), ux = Math.max(0, Math.min(T - 1, u * T | 0)), lw = lightAt(wx, wy) * (side ? .86 : 1) / (1 + d * .05);
      for (let y = by; y < y0; y++) {                /* ceiling */
        const q = (1 - cam.eye) * fy / (mid - y), fxp = cam.x + rx * q, fyp = cam.y + ry * q, c = at(Math.floor(fxp), Math.floor(fyp)); let col32 = C.black;
        if (c) {
          const mx = (fxp - Math.floor(fxp)) * T & 63, my = (fyp - Math.floor(fyp)) * T & 63;
          if (c.top === "blinds") col32 = blinds(G, c, mx, my, rx, ry, (mid - y) / fy, tone, flash(lightAt(fxp, fyp) * .7, q, y), y);
          else { const lit = c.top === "panelLight"; const on = c.room === "workshop" && !G.power ? .08 : .9; col32 = tone(tex[c.top][my * T + mx], lit ? on / (1 + q * .03) : flash(lightAt(fxp, fyp) * .8 / (1 + q * .05), q, y), y); }
        }
        out[y * 320 + sx] = col32;
      }
      for (let y = y0; y < y1; y++) { const v = Math.max(0, Math.min(T - 1, (y - top) / (bottom - top) * T | 0)), c = face[v * T + ux]; out[y * 320 + sx] = tone(c || C.black, flash(lw, d, y), y); }
      for (let y = y1; y < by + h; y++) {            /* floor */
        const q = cam.eye * fy / (y + .5 - mid), fxp = cam.x + rx * q, fyp = cam.y + ry * q, c = at(Math.floor(fxp), Math.floor(fyp)); if (!c) { out[y * 320 + sx] = C.black; continue; }
        out[y * 320 + sx] = tone(tex[c.floor][((fyp - Math.floor(fyp)) * T & 63) * T + ((fxp - Math.floor(fxp)) * T & 63)], c.floor === "floorLight" ? .95 : flash(lightAt(fxp, fyp) / (1 + q * .05), q, y), y);
      }
      for (let i = list.length - 2; i >= 0; i -= 2) { /* the hatch, with its hole */
        const dm = list[i], ht = mid - (1 - cam.eye) * fy / dm, hb = mid + cam.eye * fy / dm, hu = Math.min(63, list[i + 1] * T | 0), l = lightAt(cam.x + rx * (dm - .6), cam.y + ry * (dm - .6)) / (1 + dm * .05);
        for (let y = Math.max(by, Math.ceil(ht)); y < Math.min(by + h, hb); y++) { const c = tex.hatch[((y - ht) / (hb - ht) * T | 0) * T + hu]; if (c) { out[y * 320 + sx] = tone(c, flash(l, dm, y), y); } }
        if (dm < zed[col]) over[col].cover = dm;
      }
      over[col].cover = list.length ? list[0] : Infinity;
    }
    /* Things that always face the visitor. */
    const list = [];
    for (const it of G.items) list.push([it.x, it.y, sprite[it.id], .42, 0, 1]);
    for (const n of G.tenders) list.push([n.x, n.y, sprite[n.asleep || n.down > 0 ? "tenderDown" : n.see ? "tenderAlert" : "tender"], .85, n.asleep ? -.12 : .06 + Math.sin(t * 2 + n.id) * .03, 1]);
    if (G.flare) list.push([G.flare.x, G.flare.y, sprite.glow, .5, 0, 3]);
    for (let y = 2; y < 10; y++) for (let x = 10; x < 22; x++) if (at(x, y)?.bed) list.push([x + .5, y + .5, sprite[(G.light > .5 ? "bright" : "shrub") + (x * 5 + y * 3) % 3], 1, 0, 1]);
    for (const s of list) { const ex = s[0] - cam.x, ey = s[1] - cam.y; s.z = ex * ca + ey * sa; s.side = ey * ca - ex * sa; }
    list.sort((a, b) => b.z - a.z);
    for (const [wx, wy, pic, size, lift, glow] of list.filter((s) => s.z > .25 && s.z < 14 && Math.abs(s.side) < s.z + 1)) {
      const ex = wx - cam.x, ey = wy - cam.y, z = ex * ca + ey * sa, sd = ey * ca - ex * sa, cx = bx + w / 2 + sd / z * fx, sw = size * fx / z, foot = mid + (cam.eye - lift) * fy / z, sh = size * fy / z, l = glow > 1 ? 1.2 : lightAt(wx, wy) * 1.1 / (1 + z * .05);
      for (let x = Math.max(bx, Math.ceil(cx - sw / 2)); x < Math.min(bx + w, cx + sw / 2); x++) {
        if (z > zed[x - bx] || z > over[x - bx].cover) continue; const u = Math.min(pic.w - 1, (x - cx + sw / 2) / sw * pic.w | 0);
        for (let y = Math.max(by, Math.ceil(foot - sh)); y < Math.min(by + h, foot); y++) {
          const c = pic.d[Math.min(pic.h - 1, (y - foot + sh) / sh * pic.h | 0) * pic.w + u]; if (!c) continue;
          let k = l + lift; if (lampK) { const q = ((x - bx - w / 2) / (w * .4)) ** 2 + ((y - by - h * .55) / (h * .52)) ** 2; if (q < 1) k += (1 - q) ** .7 / (1 + z * z * .07); }
          const v = Math.max(0, Math.min(22, k * 18 + BAYER[(x & 3) + (y & 3) * 4] / 16 | 0)) * 16; out[y * 320 + x] = (0xff000000 | Math.min(255, (c >> 16 & 255) * v >> 8) << 16 | Math.min(255, (c >> 8 & 255) * v >> 8) << 8 | Math.min(255, (c & 255) * v >> 8)) >>> 0;
        }
      }
    }
  }
  /* The ceiling of the garden: slats that turn away and show the planet's day behind them. */
  function blinds(G, c, mx, my, rx, ry, up, tone, l, row) {
    const n = c.x < 14 ? 0 : c.x < 18 ? 1 : 2, open = Math.max(G.blinds[n] / 4, G.light > 0 ? 1 : 0), slat = my & 7;
    if (mx < 3 || my < 2) return tone(hex("#6f6f93"), l + .1, row);
    if (slat >= Math.round((1 - open) * 7) + (open ? 0 : 1)) {
      const n2 = Math.sqrt(rx * rx + ry * ry + up * up), sx = rx / n2, sy = ry / n2, sz = up / n2, day = sx * .75 + sy * -.3 + sz * .4;
      if (day > .8) return tone(hex("#fff3c7"), 1, row); const cloud = A.noise(sx * 9, sy * 9 + sz * 5, 80); return tone(day > .2 ? A.rgb(110 + cloud * 120, 170 + cloud * 70, 235) : A.rgb(40 + cloud * 60, 80 + cloud * 70, 170), .6 + day * .3, row);
    }
    return tone(slat === 0 ? hex("#8b8baf") : hex("#3b3b5b"), l, row);
  }

  /* ---- what the hand holds ---- */
  function hand(out, G, box) {
    const { x: bx, y: by, w, h } = box, cx = bx + w * .62, base = by + h, k = G.swing > 0 ? Math.sin(Math.min(1, G.swing / .5) * Math.PI) : 0, bob = Math.sin((G.walked ?? 0) * 5) * 1.5;
    const tube = (x0, y0, x1, y1, r, tones) => {
      const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
      for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++) for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
        if (x < bx || y < by || x >= bx + w || y >= base) continue; const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2)), ex = x - x0 - dx * u, ey = y - y0 - dy * u, d = Math.sqrt(ex * ex + ey * ey); if (d > r) continue;
        const v = 2.1 - (ex * .5 + ey * .9) / r * 1.7 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - .5) * .7 - (A.hash(x >> 2, y >> 1, 81) > .93 ? 1 : 0); out[y * 320 + x] = tones[Math.max(0, Math.min(tones.length - 1, Math.round(v)))];
      }
    };
    const grey = ["#1b1b1b", "#3b3b3b", "#5b5b5b", "#7b7b7b", "#9b9b9b"].map(hex), warm = ["#23170b", "#4b3723", "#6f573b", "#8f7753", "#b79b73"].map(hex), ice = ["#003b3b", "#007b7b", "#00bbbb", "#00e3e3", "#9bffff"].map(hex);
    if (G.tool === "hook") { const tx = cx + 34 - k * 52, ty = base - 36 + bob + k * 14; tube(cx - 34, base + 4 + bob, tx, ty, 4.2, grey); tube(tx, ty, tx + 11, ty - 5, 3.2, grey); tube(tx + 11, ty - 5, tx + 15, ty + 3, 2.6, grey); tube(tx + 15, ty + 3, tx + 11, ty + 9, 1.9, grey); }
    else { const y = base - 17 + bob - k * 3; tube(cx + 22, base + 8, cx + 6, y + 6, 6, warm); tube(cx + 8, y + 5, cx - 12, y - 4, 5, warm); tube(cx - 12, y - 4, cx - 20, y - 8, 3, ice); if (k > .1 && G.swing > .12) { let px = cx - 21, py = y - 9; const qx = bx + w / 2, qy = by + h * .52; for (let i = 1; i <= 7; i++) { const nx = cx - 21 + (qx - cx + 21) * i / 7 + (A.hash(i, G.t * 30 | 0, 82) - .5) * (i < 7 ? 13 : 0), ny = y - 9 + (qy - y + 9) * i / 7 + (A.hash(i, G.t * 30 | 0, 83) - .5) * (i < 7 ? 13 : 0); tube(px, py, nx, ny, 1.2, ice.slice(2)); px = nx; py = ny; } } }
  }

  /* ---- static: thin broken red lines over a darker view (A-, trailer at 47 s; density from the source, B) ---- */
  const CRIMSON = ["#c3173b", "#8b0f2f", "#530b1f"].map(hex);
  function noise(out, spanOf, density, seed, grey = 0) {
    for (let y = 0; y < 200; y++) {
      const span = spanOf(y); if (!span) continue; const line = A.hash(y, seed, 84) < density * .34;
      for (let x = span[0]; x < span[1]; x++) {
        const i = y * 320 + x, r = A.hash(x, y, seed);
        if (grey && r < grey) { out[i] = [C.black, C.red3, C.red2, hex("#535377"), hex("#a3a3c7"), C.white][A.hash(x, y, seed + 1) * 6 | 0]; continue; }
        if (line && r < .72) out[i] = r < .3 ? CRIMSON[0] : r < .5 ? CRIMSON[1] : CRIMSON[2]; else out[i] = A.shade(out[i], 150);
      }
    }
  }

  /* ---- the net: dotted wires ---- */
  const BANDS = ["#ff7f00", "#eb232b", "#5fa72b", "#009b9b", "#e3df00", "#3b3beb"].map(hex);
  const RAMP = new Map(); const ramp = (c, k) => { let l = RAMP.get(c); if (!l) RAMP.set(c, l = [44, 80, 128, 184, 256].map((v) => A.shade(c, v))); return l[Math.max(0, Math.min(4, k))]; };
  function wires(out, n, { still = false } = {}) {
    out.fill(C.black);
    const c0 = R.centre(n.s), c1 = R.centre(n.s + R.STAND), dir = [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]], l = Math.sqrt(dir[0] ** 2 + dir[1] ** 2 + dir[2] ** 2), f = dir.map((v) => v / l);
    const rl = Math.sqrt(f[2] ** 2 + f[0] ** 2), right = [f[2] / rl, 0, -f[0] / rl], down = [-f[0] * f[1] / rl, rl, -f[2] * f[1] / rl], roll = n.roll = still ? .42 : .42 * Math.cos(n.s * .021), cr = Math.cos(roll), sr = Math.sin(roll);
    const eye = [c0[0] + right[0] * n.u + down[0] * n.v, c0[1] + down[1] * n.v, c0[2] + right[2] * n.u + down[2] * n.v];
    const spot = (s, u, v) => { const c = R.centre(s), x = c[0] + u - eye[0], y = c[1] + v - eye[1], z = c[2] - eye[2], a = x * right[0] + z * right[2], b = x * down[0] + y * down[1] + z * down[2]; return [a * cr - b * sr, a * sr + b * cr, x * f[0] + y * f[1] + z * f[2]]; };
    const wire = (p, q, c, step = 2, solid = false) => {
      if (p[2] < .4 && q[2] < .4) return; if (p[2] < .4) [p, q] = [q, p]; if (q[2] < .4) { const k = (p[2] - .4) / (p[2] - q[2]); q = p.map((v, i) => v + (q[i] - v) * k); }
      let x0 = 160 + p[0] / p[2] * FX, y0 = 100 + p[1] / p[2] * FY, x1 = 160 + q[0] / q[2] * FX, y1 = 100 + q[1] / q[2] * FY; let m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); if (m < 1) return;
      let a = 0, b = 1; const dx = x1 - x0, dy = y1 - y0;                          /* cut to the screen */
      for (const [pp, qq] of [[-dx, x0], [dx, 319 - x0], [-dy, y0], [dy, 199 - y0]]) { if (pp === 0) { if (qq < 0) return; continue; } const r = qq / pp; if (pp < 0) a = Math.max(a, r); else b = Math.min(b, r); } if (a >= b) return;
      const flat = Math.abs(dy) < Math.abs(dx) * .22; for (let i = Math.ceil(a * m / step) * step; i <= b * m; i += step) { const k = i / m, z = 1 / ((1 - k) / p[2] + k / q[2]), g = z < 13 ? 4 : z < 24 ? 3 : z < 38 ? 2 : z < 56 ? 1 : 0; const X = Math.round(x0 + dx * k), Y = Math.round(y0 + dy * k); if (X < 0 || Y < 0 || X > 319 || Y > 199) continue; if (flat && (X >> 2) % 3 === 2 && !solid) continue; out[Y * 320 + X] = ramp(c, g); if ((solid || flat) && X < 319) out[Y * 320 + X + 1] = ramp(c, g); }
    };
    const [hu, hv] = R.HALF, from = Math.floor(n.s / 7) * 7, box = (s, u, v, a, b) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => spot(s, u + i * a, v + j * b));
    /* Two more tunnels cross the space beside ours, as in the picture. */
    for (const [ou, ov, tint, a, b] of [[-19, -7, 3, 4, 3], [17, 10, 4, 4.5, 3], [3, 17, 0, 6, 2.4]]) for (let s = from - 14; s < from + 70; s += 7) { const p = box(s, ou, ov + Math.sin(s * .05) * 3, a, b), q = box(s + 7, ou, ov + Math.sin((s + 7) * .05) * 3, a, b), c = BANDS[(tint + (Math.floor(s / 35) % 3 + 3) % 3) % 6]; p.forEach((v, i) => { wire(v, p[(i + 1) % 4], c); wire(v, q[i], c); }); }
    for (let s = Math.min(R.NETL + 14, from + 77); s >= from; s -= 7) {
      const band = BANDS[(Math.floor(s / 28) % 3 + 3) % 3 === 0 ? 0 : (Math.floor(s / 28) % 3) === 1 ? 1 : 2], p = box(s, 0, 0, hu, hv), q = box(s + 7, 0, 0, hu, hv);
      if (s <= R.NETL) p.forEach((v, i) => { wire(v, p[(i + 1) % 4], band); if (s < R.NETL) wire(v, q[i], band); });
      if (s % 14 === 0 && s < R.NETL) for (const u of [-hu / 3, hu / 3]) wire(spot(s, u, hv), spot(s + 14, u, hv), BANDS[4], 3);
    }
    for (const t of n.thorns) if (!t.dead && t.s > n.s && t.s < n.s + 46) { const r = 1.05, z = still ? 0 : n.t * 1.4 + t.spin; for (let k = 0; k < 3; k++) { const a = z + k * Math.PI / 3; wire(spot(t.s, t.u + Math.cos(a) * r, t.v + Math.sin(a) * r), spot(t.s, t.u - Math.cos(a) * r, t.v - Math.sin(a) * r), C.red, 1, true); } }
    for (const lt of n.latches) if (!lt.open && lt.s > n.s && lt.s < n.s + 60) {
      for (let k = -2; k <= 2; k++) { wire(spot(lt.s, k * hu / 2, -hv), spot(lt.s, k * hu / 2, hv), C.red, 1, true); wire(spot(lt.s, -hu, k * hv / 2), spot(lt.s, hu, k * hv / 2), C.red, 1, true); }
      const [ku, kv] = R.knot(lt, still ? 0 : n.t), c = lt.hits ? C.yellow : C.white, r = 1.1; const d = [[0, -r], [r, 0], [0, r], [-r, 0]].map(([a, b]) => spot(lt.s - .3, ku + a, kv + b)); d.forEach((v, i) => { wire(v, d[(i + 1) % 4], c, 1, true); wire(v, d[(i + 2) % 4], c, 1, true); });
    }
    if (!n.gift.taken && n.gift.s > n.s) { const d = [[0, -.7], [.7, 0], [0, .7], [-.7, 0]].map(([a, b]) => spot(n.gift.s, a, b)); d.forEach((v, i) => wire(v, d[(i + 1) % 4], C.cyan, 1, true)); }
    { const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => spot(R.NETL, i * 1.6, j * 1.4)); if (R.NETL - n.s < 70) e.forEach((v, i) => { wire(v, e[(i + 1) % 4], C.white, 1, true); wire(v, spot(R.NETL + 6, 0, 0), C.cyan, 1, true); }); }
    for (const b of n.shots) wire(spot(b.s, b.u, b.v), spot(b.s + 2.4, b.u, b.v), C.yellow, 1, true);
    /* A sight: four marks and a point. */
    for (const [x, y] of [[-6, 0], [-5, 0], [5, 0], [6, 0], [0, -5], [0, -4], [0, 4], [0, 5], [0, 0], [-4, -3], [4, -3], [-4, 3], [4, 3]]) out[(100 + y) * 320 + 160 + x] = hex(x && y ? "#5b5b5b" : "#c3c3c3");
  }
  /* Where a point of the screen lies inside the tunnel, at the depth of the next latch. For the pointer. */
  const aim = (n, x, y, depth = R.STAND) => { const a = (x - 160) / FX * depth, b = (y - 100) / FY * depth, r = n.roll ?? 0; return [n.u + a * Math.cos(r) + b * Math.sin(r), n.v - a * Math.sin(r) + b * Math.cos(r)]; };

  /* ---- the plan ---- */
  function plan(p, G, box, zoom, { side = false } = {}) {
    const { x, y, w, h } = box, goal = G.goal(), clip = (a, b, c, d, col) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)))); for (let i = 0; i <= n; i++) { const px = Math.round(a + (c - a) * i / n), py = Math.round(b + (d - b) * i / n); if (px >= x && py >= y && px < x + w && py < y + h) p.lo(px, py, 1, 1, col); } };
    if (side) {                                      /* the station from the side: a ring, a hub, and the deck we are on */
      const cx = x + w / 2, cy = y + h * .45; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, b = (i + 1) / 40 * Math.PI * 2; for (const r of [1, .82]) clip(cx + Math.cos(a) * w * .4 * r, cy + Math.sin(a) * h * .15 * r, cx + Math.cos(b) * w * .4 * r, cy + Math.sin(b) * h * .15 * r, i > 2 && i < 13 ? C.unread : C.dim); }
      clip(cx, y + 5, cx, cy + h * .27, C.dim); clip(cx - 4, y + 5, cx + 4, y + 5, C.dim); clip(cx - w * .33, cy, cx + w * .33, cy, C.dim); const a = .5 + G.me.x / MW * 1.4; p.lo(Math.round(cx + Math.cos(a) * w * .365), Math.round(cy + Math.sin(a) * h * .137), 2, 2, C.red); return;
    }
    const ox = x + w / 2 - G.me.x * zoom, oy = y + h / 2 - G.me.y * zoom / 1.2 - (h < 80 ? 4 : 0), X = (v) => ox + v * zoom, Y = (v) => oy + v * zoom / 1.2;
    for (const i of G.seen) {
      const cx = i % MW, cy = i / MW | 0, c = at(cx, cy), green = c.room === G.room() ? C.green : C.dim;
      for (const [dx, dy, a, b, e, f] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) if (!at(cx + dx, cy + dy)) clip(X(cx + a), Y(cy + b), X(cx + e), Y(cy + f), green);
      if (c.bed) clip(X(cx + .3), Y(cy + .5), X(cx + .7), Y(cy + .5), C.dim); if (c.door) clip(X(cx + .5), Y(cy), X(cx + .5), Y(cy + 1), G.doors[c.door].open > .7 ? C.dim : C.yellow); if (c.hatch) clip(X(cx), Y(cy + .5), X(cx + 1), Y(cy + .5), C.yellow);
    }
    for (const t of G.tenders) if (G.room() === "garden") p.lo(Math.round(X(t.x)), Math.round(Y(t.y)), 1, 1, t.asleep ? C.dim : C.orange);
    if (goal.x !== null) { const gx = Math.max(x + 1, Math.min(x + w - 3, Math.round(X(goal.x)))), gy = Math.max(y + 1, Math.min(y + h - 11, Math.round(Y(goal.y)))); p.lo(gx - 1, gy, 3, 1, C.yellow); p.lo(gx, gy - 1, 1, 3, C.yellow); }
    const mx = X(G.me.x), my = Y(G.me.y), a = G.me.a; clip(mx, my, mx + Math.cos(a) * 3.4, my + Math.sin(a) * 2.9, C.red); clip(mx, my, mx + Math.cos(a + 2.4) * 2.4, my + Math.sin(a + 2.4) * 2, C.red); clip(mx, my, mx + Math.cos(a - 2.4) * 2.4, my + Math.sin(a - 2.4) * 2, C.red);
  }

  const api = { room, hand, noise, wires, aim, plan, bake, FX };
  if (node) module.exports = api; else window.VIEW = api;
})();
