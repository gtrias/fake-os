"use strict";
/* The drawing on the monitor, in units of its screen: 1000 x 800. Places and sizes of the circles, the hexagon, the large oval and the flower
   are measured on the photograph after correcting its perspective. The signs inside them are our own. */
const SIGNS = (() => {
  const C = { big: [636, 420, 300], hour: [227, 230, 143], rings: [202, 531, 100], first: [128, 639, 45], second: [303, 627, 55], knot: [884, 150, 53], go: [906, 678, 32] };
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, dice = (n) => () => (n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((n ^ n >>> 13) >>> 0) / 2 ** 32);

  /* ---- ink: lines of the same width and strength are drawn together ---- */
  class Ink {
    constructor() { this.lines = new Map(); this.fills = []; }
    at(w, a) { a = Math.round(a * 50) / 50; const k = w + "|" + a; if (!this.lines.has(k)) this.lines.set(k, { w, a, p: new Path2D() }); return this.lines.get(k).p; }
    oval(w, a, x, y, rx, ry = rx, turn = 0) { const p = this.at(w, a); p.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn)); p.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU); }
    line(w, a, ...pts) { const p = this.at(w, a); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); }
    fill(a, p) { this.fills.push({ a, p }); }
    /* `halo` draws every line four times: three wide weak ones and the line. */
    draw(ctx, { color = "#d6ecff", halo = "#6fa8f0", solid = "#6fb4ee" } = {}) {
      ctx.lineJoin = ctx.lineCap = "round";
      for (const { a, p } of this.fills) { ctx.globalAlpha = a; ctx.fillStyle = solid; ctx.fill(p); }
      if (halo) { ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = halo; for (const { w, a, p } of this.lines.values()) if (a > .2) for (const [more, k] of [[22, .05], [12, .09], [5, .2]]) { ctx.lineWidth = w + more; ctx.globalAlpha = a * k; ctx.stroke(p); } ctx.globalCompositeOperation = "source-over"; }
      ctx.strokeStyle = color; for (const { w, a, p } of this.lines.values()) { ctx.lineWidth = w; ctx.globalAlpha = a; ctx.stroke(p); } ctx.globalAlpha = 1;
    }
  }

  /* ---- the four signs. (x, y, rx, ry) is the rim; `c` goes from 0, on its own, to 1, with something inside: then its marks make room at the top left ---- */
  function sign(ink, kind, x, y, rx, ry, c = 0, w = 2, a = 1) {
    const P = (u, v) => [x + u * rx, y + v * ry], r = Math.min(rx, ry), small = r < 50, inner = a * (small ? .95 : .8);
    if (kind === "house") {
      const hex = (k) => [0, 1, 2, 3, 4, 5, 6].map((i) => P(k * Math.sin(i * TAU / 6), -k * Math.cos(i * TAU / 6)));
      ink.line(w, a, ...hex(1)); if (!small) { ink.line(w, a * .6, ...hex(.92).slice(3, 7)); ink.line(w, a * .4, ...hex(.86).slice(3, 7)); }
      const dx = mix(0, .42, c), dy = mix(.62, .5, c), dw = mix(.19, .13, c), dh = mix(.52, .36, c), p = ink.at(w, inner), [l, b] = P(dx - dw, dy), [q] = P(dx + dw, dy), top = y + (dy - dh) * ry;
      p.moveTo(l, b); p.lineTo(l, top + (q - l) / 2); p.arc((l + q) / 2, top + (q - l) / 2, (q - l) / 2, Math.PI, 0); p.lineTo(q, b); if (!small) p.lineTo(l, b);
      ink.oval(w, inner, ...P(mix(0, .6, c), mix(-.42, -.06, c)), r * mix(.17, .09, c)); return;
    }
    ink.oval(w, a, x, y, rx, ry); if (!small) { ink.oval(w * .8, a * .5, x + rx * .1 * c, y, rx * mix(.95, .98, c), ry * mix(.95, .98, c)); if (c > .2) ink.oval(w * .7, a * .35 * c, x + rx * .06, y, rx * .985, ry * .985); }
    if (kind === "water") for (let i = 0; i < 3; i++) {
      const slope = mix(0, .34, c), h = mix(.15, .085, c) * ry, tu = mix([-.42, -.62, -.42][i], [.42, .42, .22][i], c), tv = mix([-.5, 0, .5][i], [-.24, .01, .27][i], c), [tx, ty] = P(tu, tv), p = ink.at(w, inner), n = Math.atan2(slope * ry, rx);
      const run = (side) => { const sx = tx - side * h * Math.sin(n), sy = ty + side * h * Math.cos(n); let k = 0; while (((sx + k * Math.cos(n) - x) / rx) ** 2 + ((sy + k * Math.sin(n) - y) / ry) ** 2 < 1 && k < 900) k += 2; return [[sx, sy], [sx + k * Math.cos(n), sy + k * Math.sin(n)]]; };
      const up = run(-1), down = run(1); p.moveTo(...up[1]); p.lineTo(...up[0]); p.arc(tx, ty, h, n - Math.PI / 2, n + Math.PI / 2, true); p.lineTo(...down[1]);
    }
    if (kind === "tree") {
      const q = (u, v, u1, v1) => P(mix(u, u1, c), mix(v, v1, c)), root = q(0, 1, .1, .98), fork = q(0, .1, .5, .42), tips = [q(-.58, -.3, .1, .52), q(-.3, -.66, .66, -.42), q(.28, -.7, .42, -.02), q(.62, -.24, .82, .06), q(-.5, .28, .12, .82), q(.52, .32, .74, .5)], from = [fork, q(0, -.12, .56, .1), q(0, -.12, .56, .1), fork, q(0, .5, .3, .7), q(0, .5, .3, .7)], bud = r * mix(.13, .07, c), p = ink.at(w, inner);
      p.moveTo(...root); p.quadraticCurveTo(...q(0, .5, .34, .8), ...fork); p.lineTo(...from[1]);
      tips.forEach((t, i) => { const [fx, fy] = from[i], d = Math.hypot(t[0] - fx, t[1] - fy); p.moveTo(fx, fy); p.lineTo(t[0] - (t[0] - fx) * bud / d, t[1] - (t[1] - fy) * bud / d); ink.oval(w, inner, ...t, bud); });
    }
    if (kind === "hill") for (let i = 0; i < 3; i++) {
      const u = mix(0, .22, c), top = mix([-.62, -.24, .14][i], [.08, .32, .56][i], c), half = mix([.8, .56, .32][i], [.62, .44, .26][i], c), p = ink.at(w, inner); let on = false;
      for (let k = -1; k <= 1.001; k += .04) { const uu = u + k * half * 1.15, vv = top + 1.55 * k * k * (mix(.95, .75, c)); if (uu * uu + vv * vv > .985) { on = false; continue; } const [px, py] = P(uu, vv); on ? p.lineTo(px, py) : p.moveTo(px, py); on = true; }
    }
  }

  /* Where the two things of a drawing go in the large circle. */
  const layout = (d) => d.rel === "in"
    ? { a: { x: 610, y: 304, rx: d.a === "house" ? 100 : 90, ry: 96, c: 0 }, b: d.b === "house" ? { x: 640, y: 420, rx: 222, ry: 244, c: 1 } : { x: 647, y: 417, rx: 178, ry: 227, c: 1 } }
    : { a: { x: 553, y: 337, rx: d.a === "house" ? 128 : 117, ry: 117, c: 0 }, b: { x: 719, y: 503, rx: d.b === "house" ? 128 : 117, ry: 117, c: 0 } };

  const bead = (angle, [x, y] = C.hour) => [x + 138 * Math.sin(angle), y - 44 * Math.cos(angle)];
  const hexagon = (x, y, r, turn = 0) => [0, 1, 2, 3, 4, 5, 6].map((i) => [x + r * Math.cos(turn + i * TAU / 6), y + r * Math.sin(turn + i * TAU / 6)]);
  const closed = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };

  /* One line around circles that touch, as the photograph has it around the oval and its two small circles. */
  function around(ink, w, a, circles) {
    const p = ink.at(w, a); for (const [i, [x, y, r]] of circles.entries()) { let on = false; for (let k = 0; k <= 180; k++) { const px = x + r * Math.cos(k * TAU / 180), py = y + r * Math.sin(k * TAU / 180); if (circles.some(([u, v, s], j) => j !== i && Math.hypot(px - u, py - v) < s - .5)) { on = false; continue; } on ? p.lineTo(px, py) : p.moveTo(px, py); on = true; } }
  }
  /* The dust of the day: a disc seen from the side, thick in the middle. */
  const DUST = (() => { const r = dice(41), all = []; for (let i = 0; i < 92; i++) { const arm = i % 3, far = .3 + .68 * r() ** 1.2, t = arm * 2.1 + far * 3.4 + (r() - .5) * .9; all.push({ far, t, long: 4 + r() ** 2 * 34, w: 2 + r() ** 2 * 8 }); } for (let i = 0; i < 30; i++) all.push({ far: r() * .3, t: r() * TAU, long: 14 + r() * 34, w: 4 + r() * 6 }); return all; })();
  const SPOTS = [[475, 348, 12], [648, 468, 13], [702, 562, 12], [567, 590, 11], [456, 484, 14], [391, 438, 13], [690, 428, 10], [709, 494, 7], [491, 436, 7], [491, 500, 10]];

  /* The whole picture. `v`: what is seen now, on its way to the drawing; `t`: seconds, for what turns by itself. */
  function screen(ctx, v, t = 0) {
    const ink = new Ink(), [bx, by, br] = C.big, faint = new Ink();
    /* the large circle, the hexagon in it and six pieces between them */
    const rim = hexagon(bx, by, 293, v.spin); const wedges = [...Array(6)].map((_, i) => { const p = new Path2D(), a0 = v.spin + i * TAU / 6; p.moveTo(bx + 293 * Math.cos(a0), by + 293 * Math.sin(a0)); p.arc(bx, by, 299, a0, a0 + TAU / 6); p.closePath(); return p; });
    wedges.forEach((p, i) => ink.fill(.34 + .5 * Math.max(0, Math.min(1, v.go * 6 - i)), p));
    ink.oval(2.5, 1, bx, by, br); ink.oval(2, .55, bx, by, br - 7); ink.line(2, .55, ...rim);
    if (v.go > 0) { const p = ink.at(5, .9); for (const s of [0, Math.PI]) { p.moveTo(bx + 318 * Math.cos(s + v.spin * 3), by + 318 * Math.sin(s + v.spin * 3)); p.arc(bx, by, 318, s + v.spin * 3, s + v.spin * 3 + 2.6 * v.go); } }
    /* the drawing before this one, weak, and the places set so far: plain circles from others, barred ones from the visitor */
    if (v.ghost) sign(faint, v.ghost, 486, 560, 84, 190, 0, 1.6, .3);
    SPOTS.forEach(([x, y, r], i) => { const mine = i < v.found; ink.oval(1.8, mine ? .85 : .5, x, y, r, r * 1.12); if (mine) ink.line(1.8, .85, [x, y - r], [x, y + r]); });
    ink.line(2, .5, [350, 428], [452, 320]); ink.line(2, .35, [360, 429], [418, 368], [424, 378]);
    for (const k of v.order) sign(ink, k.kind, k.x, k.y, k.rx, k.ry, k.c, 2.2, k.fade);
    if (v.touch > .02) ink.oval(3, v.touch, 636, 420, 9);

    /* the hour: the day seen from the side. Over the line it is day, under it night; left is morning, right is evening */
    const [hx, hy, hr] = C.hour, [sx, sy] = bead(v.hour); ink.oval(2.4, .9, hx, hy, hr); ink.oval(2.2, .95, hx, hy, 138, 44); ink.oval(1.6, .6, hx - 4, hy - 2, 128, 36);
    ink.line(2, .7, ...hexagon(hx, hy, 94).map(([x, y]) => [x, y])); ink.line(3, .85, [hx, hy - 114], [hx, hy + 114]); ink.line(1.6, .6, [hx - 143, hy], [hx + 143, hy]);
    const dust = new Path2D(), warm = new Path2D(); for (const d of DUST) { const a = d.t + t * .05 * (1.4 - d.far), x = hx + 126 * d.far * Math.cos(a), y = hy + 34 * d.far * Math.sin(a); (d.far < .3 ? warm : dust).roundRect(x - d.long / 2, y - d.w / 2, d.long * (.45 + .55 * Math.abs(Math.sin(a))), d.w, d.w / 2); } ink.dust = [dust, warm];
    for (let i = 0; i < 5; i++) { const n = v.trips % 5; if (i < 4) ink.line(3, i < n || !v.trips ? .75 : .3, [116, 280 + i * 9], [116 + [40, 33, 40, 30][i], 280 + i * 9]); } ink.line(5, .75, [158, 333], [158 + 11 * Math.min(6, 4 + Math.floor(v.trips / 5)), 335]);

    /* the years: a tree cut through. One more oval, fifty years more */
    const [ox, oy, or] = C.rings, flat = v.flat, heart = [1, .7, .48, .3], n = Math.min(2.999, v.rings), h = mix(heart[Math.floor(n)], heart[Math.floor(n) + 1], n % 1);
    around(ink, 2.4, .9, [C.rings, C.first, C.second]); ink.oval(2, .8, ox, oy, 80); const ring = new Path2D(); for (const [k, o] of [[1, 0], [.62, 1]]) { ring.moveTo(ox + 67 * h * k, oy); ring.ellipse(ox, oy, 67 * h * k, 67 * h * k * flat, 0, 0, TAU, !!o); } ink.heart = ring;
    ink.line(2.4 * (.5 + h / 2), .8, ...hexagon(ox, oy, 33 * h).map(([x, y]) => [x, oy + (y - oy) * flat * .9])); ink.oval(2, .9, ox + 8 * h, oy - 8 * h, 1.5);
    for (let i = 0; i < 3; i++) { const on = Math.max(0, Math.min(1, v.rings - i)); if (on > .02) ink.oval(4, on, ox, oy, 73 - 15 * i, (73 - 15 * i) * mix(flat, 1, .15)); }

    /* the two things, small */
    for (const [id, k, r] of [["first", v.first, 33], ["second", v.second, 41]]) { const [x, y] = C[id]; ink.oval(2, .85, x, y, r + 2); sign(ink, k.kind, x, y, r * .8, r * .8, 0, 2, k.fade); }
    /* the knot: joined or inside */
    const [kx, ky, kr] = C.knot, q = v.knot; ink.oval(2.4, .9, kx, ky, kr); const away = Math.atan2(by - ky, bx - kx); ink.line(2.2, .8, [kx + kr * Math.cos(away), ky + kr * Math.sin(away)], [kx + (kr + 14) * Math.cos(away), ky + (kr + 14) * Math.sin(away)]);
    ink.oval(2.4, .95, mix(kx + 14, kx, q), mix(ky + 14, ky, q), mix(19, 37, q)); ink.oval(2.4, .95, mix(kx - 14, kx - 6, q), mix(ky - 14, ky - 10, q), mix(19, 15, q));
    /* the flower: six cells for new places and the middle one to go */
    const [gx, gy] = C.go, cells = [], CELL = 12.5; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * TAU / 6; cells.push(closed(hexagon(gx + 22.5 * Math.cos(a), gy + 22.5 * Math.sin(a), CELL, 0))); }
    cells.forEach((p, i) => { ink.fill(.3, p); if (i < v.found) ink.fill(.75, p); }); ink.line(1.6, .75, ...hexagon(gx, gy, CELL)); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * TAU / 6; ink.line(1.6, .7, ...hexagon(gx + 22.5 * Math.cos(a), gy + 22.5 * Math.sin(a), CELL)); }
    if (v.found > 6 || v.go > 0) ink.fill(.9, closed(hexagon(gx, gy, 9)));

    ctx.save(); ctx.save(); ctx.clip(closed(rim)); faint.draw(ctx, { halo: null, color: "#8fc0ee" }); ctx.restore(); ink.draw(ctx, { solid: "#5f9fe6" });
    ctx.fillStyle = "#d6ecff"; ctx.globalAlpha = .8; ctx.fill(ink.dust[0]); ctx.globalAlpha = 1; ctx.fill(ink.dust[1]); ctx.globalAlpha = .82; ctx.fill(ink.heart, "evenodd");
    const up = Math.cos(v.hour) > -.05, g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 34); g.addColorStop(0, "#e9f6ffcc"); g.addColorStop(1, "#6fa8f000"); ctx.globalAlpha = up ? 1 : .5; ctx.fillStyle = g; ctx.fillRect(sx - 34, sy - 34, 68, 68); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(sx, sy, 12, 0, TAU); ctx.fillStyle = up ? "#f4fbff" : "#123f80"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#f4fbff"; ctx.stroke(); ctx.restore();
  }

  /* The blue behind it: clouds of light around the circles, darker at the edges and inside the hexagon. Made once. */
  function glow(make) {
    const c = make(125, 100), g = c.getContext("2d"), im = g.createImageData(125, 100), r = dice(7), grid = [...Array(40 * 40)].map(r), N = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), G = (a, b) => grid[(a & 31) + (b & 31) * 40]; return mix(mix(G(i, j), G(i + 1, j), s), mix(G(i, j + 1), G(i + 1, j + 1), s), t); };
    const LIGHT = [[227, 230, 190, .5], [400, 330, 170, .75], [202, 560, 190, .5], [340, 520, 150, .45], [636, 420, 370, .32], [560, 90, 150, .22], [884, 150, 110, .28], [906, 678, 80, .18]];
    for (let j = 0; j < 100; j++) for (let i = 0; i < 125; i++) {
      const x = i * 8, y = j * 8, n = .5 * N(x / 95, y / 95) + .3 * N(x / 42 + 9, y / 42) + .2 * N(x / 18, y / 18 + 5); let l = 0; for (const [u, v, s, k] of LIGHT) l += k * Math.exp(-(((x - u) / s) ** 2 + ((y - v) / s) ** 2) * 1.6);
      const dx = Math.abs(x - 636), dy = Math.abs(y - 420), inside = dy < 254 && dx * .866 + dy * .5 < 254; let k = l * (.35 + 1.3 * n) + (n - .5) * .35; if (inside) k = k * .2 - .32 + .22 * Math.exp(-(((x - 520) / 70) ** 2 + ((y - 385) / 60) ** 2)); k = Math.max(-.6, Math.min(1.05, k));
      const lo = [6, 32, 78], mid = [18, 70, 142], hi = [70, 150, 232], T = k < 0 ? lo : hi, m = Math.abs(k) / (k < 0 ? .6 : 1), o = (j * 125 + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = mix(mid[q], T[q], Math.min(1, m)); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  /* The same drawing as somebody would scratch it on a slate: only what has a meaning, at the same places. */
  function slate(ctx, d, w, h, thick = 5) {
    const ink = new Ink(), s = Math.min(w / 900, h / 690); ctx.save(); ctx.translate((w - 900 * s) / 2, (h - 690 * s) / 2); ctx.scale(s, s); ctx.translate(-62, -78);
    const L = layout(d), [hx, hy, hr] = C.hour, [ox, oy] = C.rings; ink.oval(thick, .9, ...C.big); sign(ink, d.b, L.b.x, L.b.y, L.b.rx, L.b.ry, L.b.c, thick, .95); sign(ink, d.a, L.a.x, L.a.y, L.a.rx, L.a.ry, 0, thick, 1);
    ink.oval(thick, .9, hx, hy, hr); ink.oval(thick * .8, .8, hx, hy, 138, 44); ink.line(thick * .8, .7, [hx - 143, hy], [hx + 143, hy]); if (d.hour !== null) { const [x, y] = bead(d.hour === null ? 0 : (d.hour - 4) * TAU / 8); const p = new Path2D(); p.arc(x, y, 22, 0, TAU); ink.fill(1, p); }
    ink.oval(thick, .9, ox, oy, 100); const heart = [1, .7, .48, .3][d.rings]; { const p = new Path2D(); p.ellipse(ox, oy, 60 * heart, 44 * heart, 0, 0, TAU); ink.fill(.8, p); } for (let i = 0; i < d.rings; i++) ink.oval(thick * 1.1, 1, ox, oy, 82 - 18 * i, 64 - 14 * i);
    ink.draw(ctx, { halo: null, color: "#eceade", solid: "#eceade" }); ctx.restore();
  }
  return { C, Ink, sign, layout, screen, glow, slate, bead, dice, mix };
})();
