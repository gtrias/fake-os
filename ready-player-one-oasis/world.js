"use strict";
/* DRIFTVISOR, Lumenfield in three dimensions: see-through boxes of light, doors, voices and lanterns, drawn with lines on a 2D canvas.
   Every box has its place in metres; the camera turns and moves among them. No WebGL, so a machine without a graphics card answers as fast. */
const WORLD = (() => {
  const { RAD, clamp, random } = CORE, NEAR = .35, FAR = 185;
  /* The long boxes of the first stop, traced on GSSDev_008: far end of each box in pixels from the middle, and how much larger its near end is. */
  const TRACED = [
    [-494, -211, -467, -184, 1.055], [-526, -225, -494, -193, 1.13], [-660, -285, -611, -236, 1.35], [-596, -272, -580, -233, 1.07], [-690, -250, -664, -230, 1.25], [-548, -233, -521, -216, 1.2],
    [-587, -115, -573, -101, 1.19], [-582, -113, -571, -102, 1.077], [-545, -104, -540, -97, 1.05], [-511, -98, -508, -94, 1.03], [-722, -135, -719, -132, 1.02], [-721, 27, -718, 29, 1.02], [-600, 22, -597, 25, 1.025], [-655, 24, -654, 25, 1.01],
    [-507, 125, -494, 138, 1.085], [-549, 139, -543, 146, 1.05], [-590, 146, -577, 158, 1.09], [-651, 165, -642, 172, 1.06], [-712, 178, -699, 191, 1.08], [-800, 197, -752, 258, 1.25], [-776, 204, -770, 212, 1.06],
    [-184, -338, -143, -298, 1.3], [-170, -352, -147, -335, 1.2], [-237, -297, -232, -291, 1.05], [-216, -272, -211, -266, 1.035], [-199, -250, -196, -247, 1.02], [-189, -236, -181, -229, 1.012], [-262, -330, -256, -323, 1.06],
    [-169, 232, -153, 250, 1.1], [-196, 288, -192, 294, 1.03], [-216, 318, -213, 322, 1.02], [-172, 305, -129, 350, 1.2], [-168, 320, -134, 362, 1.3], [-240, 331, -220, 350, 1.1],
  ], RIGHT = [[724, -223, 772, -151, 1.3], [757, -2, 800, 38, 1.2], [719, 90, 745, 145, 1.15]];

  /* ---------- building: a box is 24 numbers and a tint ---------- */
  function box(list, corners, tint, lift = 0) { list.push({ p: Float64Array.from(corners.flat()), tint, lift, mid: [0, 1, 2].map((i) => corners.reduce((s, q) => s + q[i], 0) / 8) }); }
  function solid(list, at, half, yaw, tint, lift) { const s = Math.sin(yaw), c = Math.cos(yaw), out = []; for (const z of [-1, 1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = x * half[0], b = z * half[2]; out.push([at[0] + a * c + b * s, at[1] + y * half[1], at[2] - a * s + b * c]); } box(list, out, tint, lift); }
  function build(stop) {
    const list = [], r = random(stop.n * 31 + 9), o = stop.at, h = stop.heading, put = (yaw, dist, y, half, turn, tint) => solid(list, [o[0] + Math.sin(h + yaw) * dist, y, o[2] + Math.cos(h + yaw) * dist], half, h + yaw + turn, tint ?? r());
    const clear = (yaw, dist, room) => stop.things.every((t) => Math.abs(CORE.wrap(h + yaw - t.face)) > (room + t.size * .5) / Math.min(dist, t.dist) || t.up > 9);
    if (stop.n === 0) {
      const turn = (x, y, z) => [o[0] + x * Math.cos(h) + z * Math.sin(h), y, o[2] - x * Math.sin(h) + z * Math.cos(h)];
      const add = ([x0, y0, x1, y1, m], side, i) => { const zf = 20 + (i * 7) % 11, out = []; for (const z of [zf / m, zf]) for (const [x, y] of [[x0, y1], [x1, y1], [x1, y0], [x0, y0]]) out.push(turn(side * x * zf / 800, -y * zf / 800, z)); box(list, out, (i * .37) % 1); };   // both ends have one size; the near one looks larger
      TRACED.forEach((b, i) => { add(b, 1, i); add(b, -1, i); }); RIGHT.forEach((b, i) => add(b, 1, i + 2));
      for (let i = 0; i < 30; i++) { const a = (70 + i * 220 / 29) * RAD, d = 18 + 30 * r(); put(a, d, -9 + 20 * r(), [.4 + r(), .4 + r(), 2 + 5 * r()], 0); }
    } else if (stop.n === 1) {
      for (let i = 0; i < 64; i++) { const side = i % 2 ? 1 : -1, z = -60 + i * 3, x = side * (13 + 20 * r() ** 2), y = [-7, -4.5, 7, 10, 14][i % 5] + r(), d = Math.hypot(x, z), a = Math.atan2(x, z); if (d > 9 && (clear(a, d, 2.5) || Math.abs(y) > 6.5)) solid(list, [o[0] + Math.sin(h + a) * d, y, o[2] + Math.cos(h + a) * d], [.5 + .7 * r(), .4 + .6 * r(), 3 + 5 * r()], h, r()); }
    } else if (stop.n === 2) {
      for (const [y, d] of [[-9, 26], [-10.5, 34], [-12, 42], [12, 40], [15, 46], [18.5, 52]]) for (let a = -90; a <= 90; a += 12) put((a + (d % 4) * 3) * RAD, d, y, [d * .092, .45 + .5 * r(), .7], 0); for (let i = 0; i < 16; i++) put((100 + i * 10) * RAD, 34 + 20 * r(), -6 + 10 * r(), [1.5, 1 + 6 * r(), 1.5], 0);
    } else if (stop.n === 3) {
      for (let i = 0; i < 58; i++) { const a = i * 6.2 * RAD + r() * .06, d = 42 + 46 * r(), up = 6 + 26 * r() ** 2, w = 1.4 + 2.4 * r(); if (d > 55 || clear(a, 80, 4)) { put(a, d, up - 15, [w, up, w], r() * .5); if (i % 3 === 0) put(a, d, up * 2 - 13, [w * .55, 2.2, w * .55], 0); } }
    } else {
      const top = stop.things.find((t) => t.right); for (let ringNo = 0; ringNo < 7; ringNo++) { const el = (4 + ringNo * 11.5) * RAD, n = Math.round(26 * Math.cos(el)) + 2, R = 44; for (let i = 0; i < n; i++) { const a = (i + ringNo * .5) / n * 2 * Math.PI, d = R * Math.cos(el), y = R * Math.sin(el) - 6; if (Math.abs(CORE.wrap(h + a - top.face)) * Math.cos(el) < .2 && ringNo > 3) continue; put(a, d, y, [Math.max(.6, d * Math.PI / n * .72), .5 + .3 * r(), .6], 0); } } for (let i = 0; i < 20; i++) put(i * 18 * RAD, 30 + 8 * (i % 2), -11, [2.4, .5, 2.4], .4);
    }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * Math.PI + r() * .15, d = 105 + 60 * r(), up = 3 + 13 * r() ** 2; if (Math.abs(CORE.wrap(a)) > .12) put(a, d, up - 16, [2 + 5 * r(), up, 2 + 5 * r()], r()); }
    return list;
  }

  const EDGES = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7], FACES = [[4, 5, 6, 7, .4], [0, 1, 2, 3, .2], [0, 3, 7, 4, .09], [1, 2, 6, 5, .09], [0, 1, 5, 4, .07], [3, 2, 6, 7, .07]];
  const rgba = ([r, g, b], a) => `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const STARS = (() => { const r = random(77), out = []; for (let i = 0; i < 190; i++) { const y = -.25 + 1.25 * r(), a = r() * 2 * Math.PI, q = Math.sqrt(Math.max(0, 1 - y * y)); out.push([Math.sin(a) * q, y, Math.cos(a) * q, .3 + .7 * r()]); } return out; })();

  /* ---------- drawing. cam: { pos, yaw, pitch, f, x, y } with 0, 0 in the middle ---------- */
  class Scene {
    constructor(game) { this.game = game; this.boxes = game.stops.map(build); this.cam = null; this.lamps = this.boxes.flat().filter((b, i) => i % 3 === 0).map((b) => ({ mid: b.mid, top: [b.mid[0], Math.max(b.p[1], b.p[7], b.p[13], b.p[19]) + .4, b.mid[2]] })); }
    eye(cam) {
      const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), [px, py, pz] = cam.pos; this.cam = cam;
      this.see = (x, y, z, out, i) => { const dx = x - px, dy = y - py, dz = z - pz, ahead = dx * s + dz * c; out[i] = dx * c - dz * s; out[i + 1] = dy * cp - ahead * sp; out[i + 2] = ahead * cp + dy * sp; };
    }
    /* a point of the world on the picture, or null behind the eye */
    point([x, y, z]) { const v = [0, 0, 0]; this.see(x, y, z, v, 0); if (v[2] < NEAR) return null; const k = this.cam.f / v[2]; return [this.cam.x + v[0] * k, this.cam.y - v[1] * k, v[2]]; }
    path(c, points) {                                                            // a closed shape, cut at the plane in front of the eye
      const v = points.map((p) => { const o = [0, 0, 0]; this.see(...p, o, 0); return o; }), out = []; v.forEach((a, i) => { const b = v[(i + 1) % v.length]; if (a[2] >= NEAR) out.push(a); if ((a[2] < NEAR) !== (b[2] < NEAR)) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } });
      const { f, x, y } = this.cam; out.forEach((p, i) => c[i ? "lineTo" : "moveTo"](x + p[0] * f / p[2], y - p[1] * f / p[2])); if (out.length) c.closePath(); return out.length > 2;
    }

    draw(c, cam, view) {
      const D = HUD.DRESS[view.dress], g = this.game, { hw, hh } = view; this.eye(cam); this.count = 0; const warm = hex(D.warm), { f } = cam, all = g.phase === "done", far = all ? 560 : FAR, wave = g.lit ? g.lit * 640 : 0, from = g.stop.things.find((t) => t.right).at;
      let bg = c.createRadialGradient(0, 0, 0, 0, 0, hw * 1.15); bg.addColorStop(0, D.back[0]); bg.addColorStop(1, D.back[1]); c.fillStyle = bg; c.fillRect(-hw, -hh, 2 * hw, 2 * hh);
      const v = [0, 0, 0], horizon = cam.y + Math.tan(cam.pitch) * f; if (Math.abs(horizon) < hh * 2.4) { bg = c.createLinearGradient(0, horizon - 230, 0, horizon + 120); const q = wave ? blend(D.teal, warm, .6 * g.lit) : D.teal; bg.addColorStop(0, rgba(q, 0)); bg.addColorStop(.66, rgba(q, view.bare ? 0 : .2 - .06 * g.lit)); bg.addColorStop(1, rgba(q, 0)); c.fillStyle = bg; c.fillRect(-hw, horizon - 230, 2 * hw, 350); }
      if (!view.bare) for (const s of STARS) { this.see(cam.pos[0] + s[0] * 500, cam.pos[1] + s[1] * 500, cam.pos[2] + s[2] * 500, v, 0); if (v[2] < 40) continue; const x = cam.x + v[0] * f / v[2], y = cam.y - v[1] * f / v[2]; if (Math.abs(x) > hw || Math.abs(y) > hh) continue; c.fillStyle = rgba([150, 200, 230], .16 + .4 * s[3] * s[3]); c.fillRect(x, y, 1 + s[3], 1 + s[3]); }

      /* boxes: faces first, then all lines of one brightness in one stroke */
      const bins = Array.from({ length: 14 }, () => null), q = new Float64Array(24), W = hw + 40, H = hh + 40;
      for (let n = all ? 0 : Math.max(0, g.n - 1); n <= Math.min(4, g.n + 1); n++) for (const b of this.boxes[n]) {
        const d = Math.hypot(b.mid[0] - cam.pos[0], b.mid[1] - cam.pos[1], b.mid[2] - cam.pos[2]); if (d > far || (view.bare && (n || d > 60))) continue; let ahead = 0, l = 1e9, r = -1e9, t = 1e9, u = -1e9;
        for (let i = 0; i < 24; i += 3) { this.see(b.p[i], b.p[i + 1], b.p[i + 2], q, i); if (q[i + 2] >= NEAR) { ahead++; const k = f / q[i + 2], x = cam.x + q[i] * k, y = cam.y - q[i + 1] * k; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); u = Math.max(u, y); } }
        if (!ahead || (ahead === 8 && (l > W || r < -W || t > H || u < -H))) continue; this.count++; const a = clamp(1.12 - d / (far * .73), .07, 1) * (view.dim ?? 1), hot = wave ? clamp((wave - Math.hypot(b.mid[0] - from[0], b.mid[1] - from[1], b.mid[2] - from[2])) / 40, 0, 1) : 0, big = (r - l) * (u - t);
        if (big > 60 || hot) for (const [i0, i1, i2, i3, power] of FACES) {
          const ids = [i0, i1, i2, i3]; if (ids.some((i) => q[i * 3 + 2] < NEAR)) continue; const P = ids.map((i) => { const k = f / q[i * 3 + 2]; return [cam.x + q[i * 3] * k, cam.y - q[i * 3 + 1] * k]; }), mirror = b.mid[0] < 0; if (power < .2 && big < 900 && !hot) continue;
          const one = hot ? blend(D.teal, warm, hot * .5) : D.teal, two = hot ? blend(D.ochre, warm, hot) : D.ochre, strength = power * a * (1.05 + .1 * hot) * (big > 40000 ? .75 : 1); if (big > 500) { const s = c.createLinearGradient(P[0][0], P[0][1], P[1][0] + (P[2][0] - P[1][0]) * .3, P[2][1]); s.addColorStop(0, rgba(mirror ? one : two, strength)); s.addColorStop(1, rgba(mirror ? two : one, strength)); c.fillStyle = s; } else c.fillStyle = rgba(b.tint > .5 ? one : two, strength * 1.2); c.beginPath(); P.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.fill();
        }
        const bin = Math.min(6, Math.floor(a * 7)) + (hot > .5 ? 7 : 0), path = bins[bin] ??= new Path2D();
        for (let i = 0; i < 24; i += 2) { let A = EDGES[i] * 3, B = EDGES[i + 1] * 3, ax = q[A], ay = q[A + 1], az = q[A + 2], bx = q[B], by = q[B + 1], bz = q[B + 2]; if (az < NEAR && bz < NEAR) continue; if (az < NEAR) { const k = (NEAR - az) / (bz - az); ax += (bx - ax) * k; ay += (by - ay) * k; az = NEAR; } else if (bz < NEAR) { const k = (NEAR - bz) / (az - bz); bx += (ax - bx) * k; by += (ay - by) * k; bz = NEAR; } path.moveTo(cam.x + ax * f / az, cam.y - ay * f / az); path.lineTo(cam.x + bx * f / bz, cam.y - by * f / bz); }
      }
      bins.forEach((path, i) => { if (!path) return; const a = (i % 7 + 1) / 7; c.lineWidth = .65 + .4 * a; c.strokeStyle = rgba(i > 6 ? blend(D.beam, warm, .75) : D.beam, a * .8); c.stroke(path); });
      if (wave) for (const b of this.lamps) { const p = this.point(b.top); if (!p || Math.abs(p[0]) > W || Math.abs(p[1]) > H || Math.hypot(b.mid[0] - from[0], b.mid[2] - from[2]) > wave) continue; const s = clamp(f * .5 / p[2], 1.4, 9); c.fillStyle = "rgba(255,190,90,.22)"; c.fillRect(p[0] - s * 2, p[1] - s * 2, s * 4, s * 4); c.fillStyle = "#ffe9bd"; c.fillRect(p[0] - s / 2, p[1] - s / 2, s, s); }
      if (!view.bare) { const list = [...g.stop.things]; if (g.phase === "fly" || g.phase === "done") for (const m of all ? [0, 1, 2, 3] : [g.n - 1, g.n + 1]) if (g.stops[m]) list.push(...g.stops[m].things.filter((t) => t.kind === "door")); for (const t of list.map((t) => [Math.hypot(t.at[0] - cam.pos[0], t.at[2] - cam.pos[2]), t]).sort((a, b) => b[0] - a[0])) this.thing(c, t[1], t[0], D, view); }
    }

    /* corners of a door: posts, beam and the light between them */
    corner(t, x, y, z = 0) { const s = Math.sin(t.face), k = Math.cos(t.face), a = x * t.size, b = z * t.size; return [t.at[0] + a * k + b * s, t.at[1] + y * t.size, t.at[2] - a * s + b * k]; }
    thing(c, t, d, D, view) {
      const air = t.known && !t.real, on = view.target === t, warm = this.game.lit ? D.warm : null, bright = clamp(1.25 - d / 130, .25, 1), unit = Math.max(.6, Math.min(3, this.cam.f * t.size / d / 150)); c.save(); c.lineJoin = "round";
      if (t.kind === "door") {
        const q = (x, y, z) => this.corner(t, x, y, z), fig = hex(warm || (on ? "#d6fbff" : D.light[1])); if (air) c.setLineDash([2.5, 6]);
        if (!air) { const p = this.point(t.at); c.beginPath(); if (p && this.path(c, [q(-.21, -.5), q(.21, -.5), q(.21, .4), q(-.21, .4)])) { const h = this.cam.f * t.size / p[2], s = c.createLinearGradient(0, p[1] - h * .4, 0, p[1] + h * .5); s.addColorStop(0, rgba(fig, .06 * bright)); s.addColorStop(1, rgba(fig, (on ? .5 : .34) * bright)); c.fillStyle = s; c.fill(); } }
        for (const [x0, x1, y0, y1] of [[-.32, -.21, -.5, .5], [.21, .32, -.5, .5], [-.21, .21, .4, .5]]) {
          c.beginPath(); for (const z of [-.05, .05]) this.path(c, [q(x0, y0, z), q(x1, y0, z), q(x1, y1, z), q(x0, y1, z)]); for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) this.path(c, [q(x, y, -.05), q(x, y, .05), q(x, y, .05)]);
          if (!air) { c.fillStyle = rgba(hex(D.cap), .22 * bright); c.fill(); c.lineWidth = 7 * unit; c.strokeStyle = rgba(hex(warm || D.cap), (on ? .28 : .15) * bright); c.stroke(); } c.lineWidth = (air ? 1.1 : 1.8) * Math.max(.75, unit ** .5); c.strokeStyle = rgba(fig, air ? .5 : bright); c.stroke();
        }
        c.setLineDash([]); if (t.sign) { const p = this.point(q(0, .74)); if (p) { const r = this.cam.f * t.size * .13 / p[2]; HUD.mark(c, t.sign, p[0], p[1], r, rgba(fig, .25), 7 * unit); HUD.mark(c, t.sign, p[0], p[1], r, rgba(fig, 1), 2.4 * unit ** .6); } }
      } else {
        const p = this.point(t.at); if (!p) { c.restore(); return; } const r = this.cam.f * t.size / p[2] / 2, [x, y] = p;
        if (t.kind === "voice") { const pulse = t.pulse || 40; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x, y, r * (.98 - i * .02), r * [.98, .62, .3, .06][i], 0, 0, 2 * Math.PI); c.strokeStyle = rgba(hex(on ? "#ffffff" : D.spot), .85 - i * .1); c.lineWidth = 1.5 * unit ** .5; c.stroke(); } c.beginPath(); c.ellipse(x, y, r * .4, r * .98, 0, 0, 2 * Math.PI); c.stroke(); const s = c.createRadialGradient(x, y, 0, x, y, r * 1.7); s.addColorStop(0, rgba(hex(D.spot), .34)); s.addColorStop(1, rgba(hex(D.spot), 0)); c.fillStyle = s; c.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4); c.fillStyle = "#eafcff"; for (let i = -4; i <= 4; i++) { const h = r * (.12 + .42 * Math.abs(Math.sin(i * 1.7 + pulse))); c.fillRect(x + i * r * .15 - r * .035, y - h / 2, r * .07, h); } HUD.text(c, t.who.toUpperCase(), x, y - r * 1.62, clamp(r * .24, view.wide ? 11 : 19, 26), rgba(hex(D.spot), 1), { w: .98, lw: .18 }); }
        else if (!(t.right && (this.game.holds || this.game.phase === "done"))) { const s = c.createRadialGradient(x, y, 0, x, y, r * 2.2); s.addColorStop(0, `rgba(255,190,90,${air ? .1 : .5})`); s.addColorStop(1, "rgba(255,170,60,0)"); c.fillStyle = s; c.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); c.globalAlpha = air ? .28 : 1; HUD.lantern(c, x, y, r * 2, on ? "#fff" : "#ffd9a0", "#ffb648"); }
      }
      c.restore();
    }
    /* places on a thing, for the lines of the round view to panels 0, 2 and 3 */
    marks(t) { return (t.kind === "door" ? [this.corner(t, .265, .42), null, this.corner(t, -.265, .06), this.corner(t, .265, -.3)] : [[.2, .3], null, [-.22, -.05], [.24, -.32]].map((q) => q && [t.at[0] + q[0] * t.size * Math.cos(this.cam.yaw), t.at[1] + q[1] * t.size, t.at[2] - q[0] * t.size * Math.sin(this.cam.yaw)])).map((p) => p && this.point(p)); }
  }
  return { Scene, TRACED, STARS };
})();
