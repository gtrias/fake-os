"use strict";
/* GRAPNEL, what a drone sees: the world as bright points, from above, and how the
   picture breaks. Also the pictograms and the furniture that the plan shares.

   From the frames: points only (no video), one bar of floor per half door, about
   132 px at 1600 px; doors as thin squares with a hexagon; the active drone in
   the middle of the screen. Order and length of the damage are measured in two
   trailers: coloured copies, bands, snow for 0.23 s and black for 0.1 s; when a
   drone stops, bands for 1.0 s, then a card that lights and fades in 1.10, 0.77
   and 0.60 s. What each colour means, and when each step appears, is ours. */
const SIGHT = (() => {
  const { dice } = WRECK, TAU = Math.PI * 2;

  /* Our own pictograms, in a square from -0.5 to 0.5. */
  const ICONS = {
    scrap: "M-.48 .06L-.3 -.4H.2L.3 -.16H.46V.2L.24 .42H-.24ZM-.14 .02A.15 .15 0 1 0 .16 .02A.15 .15 0 1 0 -.14 .02",
    fuel: "M0 -.48C.08 -.24 .34 -.06 .34 .16A.34 .34 0 0 1 -.34 .16C-.34 -.06 -.08 -.24 0 -.48ZM-.14 .18A.15 .15 0 0 0 .02 .32",
    cell: "M-.2 -.46H.2V-.32H.36V.46H-.36V-.32H-.2ZM-.16 .2V-.06M0 .2V-.06M.16 .2V-.06",
    socket: "M-.25 -.32A.42 .42 0 1 0 .25 -.32M0 -.5V-.04M-.6 -.36V-.6H-.36M.6 .36V.6H.36",
    flag: "M-.3 .5V-.46L.36 -.2L-.3 .06",
    lure: "M0 0H.02M-.2 -.2A.28 .28 0 0 0 -.2 .2M.2 -.2A.28 .28 0 0 1 .2 .2M-.36 -.36A.5 .5 0 0 0 -.36 .36M.36 -.36A.5 .5 0 0 1 .36 .36",
    lodger: "M0 0L.44 -.16L.5 .1M0 0L.16 .4L-.06 .5M0 0L-.34 .3L-.5 .12M0 0L-.36 -.26L-.26 -.5M0 0L.1 -.42L.34 -.48",
  };
  const COLORS = { scrap: "#ffc20a", fuel: "#ffff5b", cell: "#58d8f8", socket: "#e89a10", flag: "#e8f0f4", lure: "#9a90ff", lodger: "#ff2828" };

  /* Four bodies, one for each drone, nose to the right. Radius of the ring: 0.43. */
  const BODIES = [
    "M.5 -.3L.62 -.12V.12L.5 .3L.2 .5L-.1 .5L-.2 .66L-.62 .7L-.68 .46L-.5 .3V-.3L-.68 -.46L-.62 -.7L-.2 -.66L-.1 -.5L.2 -.5Z",
    "M.56 -.22V.22L.44 .5H.1L0 .6H-.34L-.44 .5H-.6L-.68 .3V-.3L-.6 -.5H-.44L-.34 -.6H0L.1 -.5H.44Z",
    "M.6 -.14V.14L.36 .42L.24 .74L.02 .78L-.1 .5L-.44 .4L-.74 .14V-.14L-.44 -.4L-.1 -.5L.02 -.78L.24 -.74L.36 -.42Z",
    "M.58 -.3V.3L.4 .44V.62H.06V.52H-.2V.62H-.54V.4L-.64 .26V-.26L-.54 -.4V-.62H-.2V-.52H.06V-.62H.4V-.44Z",
  ];
  const NOSE = "M.5 -.24L.66 -.1V.1L.5 .24L.44 .2V-.2Z";

  /* ---------- furniture: the same on the plan and in the points ---------- */
  function furniture(ship, r) {
    const roll = dice(ship.seed * 131 + r.n * 17), out = [], doors = ship.doors.filter((d) => d.a === r.id || d.b === r.id);
    const want = Math.min(4, Math.max(1, Math.round(r.w * r.h / 13)));
    for (let i = 0; i < 60 && out.length < want; i++) {
      const side = roll.int(0, 3), long = 1.3 + roll() * .9, deep = .8, kind = roll.pick(["desk", "tank", "rack", "pipes", "bunk"]);
      const flat = side < 2, at = flat ? r.x + 1 + roll() * (r.w - 2) : r.y + 1 + roll() * (r.h - 2);
      const p = side === 0 ? { x: at, y: r.y + .55 } : side === 1 ? { x: at, y: r.y + r.h - .55 } : side === 2 ? { x: r.x + .55, y: at } : { x: r.x + r.w - .55, y: at };
      const near = (q, d) => Math.hypot(q.x - p.x, q.y - p.y) < d;
      if (doors.some((d) => near({ x: d.x + 1, y: d.y + 1 }, 2.4)) || r.items.some((q) => near(q, 1.3)) || (r.socket && near(r.socket, 1.6)) || out.some((q) => near(q, 2.4))) continue;
      out.push({ kind, x: p.x, y: p.y, w: flat ? long : deep, h: flat ? deep : long, flat });
    }
    return out;
  }

  /* ---------- the points of a room ---------- */
  const clouds = new WeakMap();
  function cloud(ship, r) {
    let made = clouds.get(r); if (made) return made;
    const roll = dice(ship.seed * 977 + r.n * 31), P = [];       // x, y, tone, limit
    const dot = (x, y, tone = 0) => P.push(x, y, roll() < .16 ? 1 : tone, roll());
    const bar = (x1, y1, x2, y2, per, thick, tone) => { for (let n = Math.hypot(x2 - x1, y2 - y1) * per; n > 0; n--) { const k = roll(), a = (roll() - .5) * thick, b = (roll() - .5) * thick; dot(x1 + (x2 - x1) * k + a, y1 + (y2 - y1) * k + b, tone); } };
    const heap = (x, y, size, n, tone) => { for (; n > 0; n--) { const a = roll() * TAU, d = size * roll() * roll(); dot(x + Math.cos(a) * d, y + Math.sin(a) * d, tone); } };
    /* floor: beams on every unit, thicker where they cross; some are missing */
    for (let x = Math.ceil(r.x + .5); x < r.x + r.w; x++) for (let y = r.y; y < r.y + r.h; y++) if (roll() < .66) bar(x, y, x, y + 1, 92, .13);
    for (let y = Math.ceil(r.y + .5); y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (roll() < .66) bar(x, y, x + 1, y, 92, .13);
    for (let x = Math.ceil(r.x + .5); x < r.x + r.w; x++) for (let y = Math.ceil(r.y + .5); y < r.y + r.h; y++) heap(x, y, .27, 90);
    /* walls: a double line, with pillars */
    const { x, y, w, h } = r;
    for (const [a, b, c, d] of [[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]]) { bar(a, b, c, d, 110, .06); const ox = a === c ? (a === x ? .16 : -.16) : 0, oy = b === d ? (b === y ? .16 : -.16) : 0; bar(a + ox, b + oy, c + ox, d + oy, 60, .12); }
    /* cables and torn plates: lines that wander from the walls */
    for (let i = Math.round(w * h / 9); i > 0; i--) {
      let a = roll() * TAU, px = x + .4 + roll() * (w - .8), py = roll() < .5 ? y + .4 : y + h - .4, bend = (roll() - .5) * .5; const wide = .03 + roll() * .12, tone = roll() < .12 ? 2 : 0;
      for (let s = 0; s < 26; s++) { const nx = px + Math.cos(a) * .11, ny = py + Math.sin(a) * .11; if (nx < x + .1 || nx > x + w - .1 || ny < y + .1 || ny > y + h - .1) { a += 2; continue; } bar(px, py, nx, ny, 150, wide, tone); px = nx; py = ny; a += bend * .3 + (roll() - .5) * .5; if (roll() < .08) bend = (roll() - .5) * 2; }
    }
    for (const f of furniture(ship, r)) {
      const l = f.x - f.w / 2, t = f.y - f.h / 2, R = l + f.w, B = t + f.h, box = (k, per, tone) => { bar(l + k, t + k, R - k, t + k, per, .07, tone); bar(l + k, B - k, R - k, B - k, per, .07, tone); bar(l + k, t + k, l + k, B - k, per, .07, tone); bar(R - k, t + k, R - k, B - k, per, .07, tone); };
      for (let n = 0; n < 420; n++) dot(l + roll() * f.w, t + roll() * f.h); heap(l + roll() * f.w, t + roll() * f.h, .5, 260); box(0, 190);
      if (f.kind === "desk") { box(.14, 120); for (let i = 0; i < 3; i++) { const cx = f.flat ? l + f.w * (.22 + i * .28) : f.x, cy = f.flat ? f.y : t + f.h * (.22 + i * .28); for (let n = 0; n < 130; n++) dot(cx + (roll() - .5) * .3, cy + (roll() - .5) * .26, 2 + i % 2); } }
      if (f.kind === "tank") for (let k = .16; k < .5; k += .1) for (let n = 0; n < 150; n++) { const a = roll() * TAU; dot(f.x + Math.cos(a) * k * f.w * .9, f.y + Math.sin(a) * k * f.h * .9); }
      if (f.kind === "rack") for (let k = .2; k < 1; k += .2) f.flat ? bar(l + f.w * k, t, l + f.w * k, B, 170, .04) : bar(l, t + f.h * k, R, t + f.h * k, 170, .04);
      if (f.kind === "pipes") for (let k = .15; k < 1; k += .16) f.flat ? bar(l, t + f.h * k, R, t + f.h * k, 130, .02) : bar(l + f.w * k, t, l + f.w * k, B, 130, .02);
      if (f.kind === "bunk") { bar(l, t, R, B, 150, .1); heap(f.x, f.y, .42, 420); }
    }
    if (r.socket) { for (let k = 0; k < 340; k++) { const a = roll() * TAU, d = .34 + (k % 3) * .1; dot(r.socket.x + Math.cos(a) * d, r.socket.y + Math.sin(a) * d, k % 3 === 0 ? 2 : 0); } heap(r.socket.x, r.socket.y, .22, 120, 2); }
    clouds.set(r, made = Float32Array.from(P));
    return made;
  }
  /* tones: the room, its light, warm, cold */
  const TONES = {
    lit: ["#10e810", "#d0ffc0", "#e8d840", "#40f0a0"], dark: ["#9fb2c8", "#ffffff", "#f0783c", "#5890ff"], home: ["#d8cc78", "#fffbd8", "#f0a030", "#80d8f0"],
    air: ["#d8a020", "#fff0b0", "#f04020", "#f0d040"], bad: ["#d82844", "#ffb8b8", "#ff5030", "#ff80a0"],
  };

  /* ---------- drawing ---------- */
  let buf, bctx, glow, gctx, soft, light, dots, words, tint, tctx, snow, frame = 0;
  function sheet(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
  const SPREAD = [.38, .24, .07], CELL = 16;      // pixels of the picture for one of the glow
  function ready(W, H) {
    if (buf && buf.width === W && buf.height === H) return;
    [buf, bctx] = sheet(W, H); [glow, gctx] = sheet(Math.ceil(W / CELL) + 1, Math.ceil(H / CELL) + 1); [tint, tctx] = sheet(W, H);
    dots = bctx.createImageData(W, H); words = new Uint32Array(dots.data.buffer); soft = gctx.createImageData(glow.width, glow.height); light = new Float32Array(glow.width * glow.height * 3);
    if (snow) return;
    const [c, x] = sheet(320, 320), roll = dice(5); snow = c;
    x.fillStyle = "#1c3230"; x.fillRect(0, 0, 320, 320); x.lineWidth = 2.2; x.lineCap = "round";
    for (let i = 0; i < 2600; i++) { const px = roll() * 320, py = roll() * 320, v = roll(); x.strokeStyle = v < .4 ? "#101c1e" : v < .75 ? "#4c5c5c" : "#879090"; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 3, py + 4 - roll() * 8, px + 5 + roll() * 6, py + (roll() - .5) * 7); x.stroke(); }
  }
  const FONT = { mono: '"Grapnel Mono", monospace', wide: '"Grapnel Wide", sans-serif', block: '"Grapnel Block", monospace' };
  const paths = new Map(), path = (d) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };

  const RGB = new Map(), rgb = (hex) => { let v = RGB.get(hex); if (!v) RGB.set(hex, v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))); return v; };
  /* a glow without blur: the same line, wide and faint, under the thin one */
  function shine(c, color, width, draw) { c.strokeStyle = color; for (const [w, a] of [[7, .1], [3.6, .2], [1, 1]]) { c.globalAlpha = a; c.lineWidth = width * w; draw(); } c.globalAlpha = 1; }

  function world(c, W, H, M, k, still) {
    const me = M.drones[M.active - 1], cx = W / 2, cy = H / 2, X = (x) => cx + (x - me.x) * k, Y = (y) => cy + (y - me.y) * k;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.imageSmoothingEnabled = true;
    const here = M.get(me.room), near = [here, ...M.doorsOf(me.room).filter((d) => d.open && d.b).map((d) => M.get(M.beyond(d, me.room)))];
    const reach = 5.4, nx = Math.cos(me.dir), ny = Math.sin(me.dir), size = Math.max(1, Math.round(k / 88)), gw = glow.width;
    words.fill(0xff000000); light.fill(0);
    const put = (x, y, [r, g, b], a) => {
      const px = Math.round(X(x)), py = Math.round(Y(y)); if (px < 0 || py < 0 || px + size > W || py + size > H) return;
      const word = 0xff000000 | (b * a) << 16 | (g * a) << 8 | (r * a); for (let j = 0; j < size; j++) words.fill(word, (py + j) * W + px, (py + j) * W + px + size);
      const at = ((py / CELL | 0) * gw + (px / CELL | 0)) * 3; light[at] += r * a; light[at + 1] += g * a; light[at + 2] += b * a;
    };
    const doors = new Set(near.flatMap((r) => M.doorsOf(r.id)));
    const mood = (r) => (M.lodgers.some((l) => l.room === r.id) ? "bad" : M.air.has(r.id) ? "air" : r.home ? "home" : M.lit(r.id) ? "lit" : "dark");

    /* points, in four steps of brightness */
    for (const r of near) {
      const P = cloud(M.ship, r), tones = TONES[mood(r)].map(rgb);
      for (let i = 0; i < P.length; i += 4) {
        const dx = P[i] - me.x, dy = P[i + 1] - me.y, far = Math.hypot(dx, dy); if (far > reach) continue;
        if (!still && (i * 3 + frame * 29) % 44 < 4) continue;
        const ahead = far < .01 ? 1 : (dx * nx + dy * ny) / far;
        const seen = 1 - far / reach + (ahead > .5 ? .14 : ahead > .1 ? .02 : ahead > -.3 ? -.28 : -.62) - P[i + 3] * .42;
        if (seen < -.02) continue;
        put(P[i], P[i + 1], tones[P[i + 2]], seen > .42 ? .95 : seen > .24 ? .72 : seen > .1 ? .46 : .24);
      }
    }
    /* what lives there: a knot that never keeps its shape */
    for (const l of M.lodgers) if (near.some((r) => r.id === l.room) && Math.hypot(l.x - me.x, l.y - me.y) < reach) {
      const roll = dice(still ? 3 + l.i : 3 + l.i + Math.floor(frame / 3) * 7);
      for (let arm = 0; arm < 9; arm++) { let a = arm / 9 * TAU + roll() * .7, x = l.x, y = l.y; for (let s = 0; s < 34; s++) { a += (roll() - .5) * .9; x += Math.cos(a) * .03; y += Math.sin(a) * .03; put(x, y, rgb(s % 5 ? "#ff2440" : "#ffd8d8"), 1 - s / 40); put(x + .012, y, rgb("#ff2440"), 1 - s / 40); } }
    }
    c.putImageData(dots, 0, 0);
    /* glow: how much light fell on each cell, spread to its neighbours, laid over the points */
    const gh = glow.height, out = soft.data, gain = 2.5 * size * size / (CELL * CELL);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) for (let ch = 0; ch < 3; ch++) {
      let sum = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < gw && v < gh) sum += light[(v * gw + u) * 3 + ch] * SPREAD[Math.abs(i)] * SPREAD[Math.abs(j)]; }
      out[(y * gw + x) * 4 + ch] = Math.min(150, sum * gain);
    }
    for (let i = 3; i < out.length; i += 4) out[i] = 255;
    gctx.putImageData(soft, 0, 0); c.globalCompositeOperation = "lighter"; c.drawImage(glow, 0, 0, gw * CELL, gh * CELL); c.globalCompositeOperation = "source-over";

    /* walls and doors */
    c.lineWidth = Math.max(1, k / 110);
    for (const r of near) { c.strokeStyle = r.home ? "rgba(150,140,80,.35)" : "rgba(120,140,170,.35)"; c.strokeRect(X(r.x), Y(r.y), r.w * k, r.h * k); }
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    for (const d of doors) {
      const x = X(d.x), y = Y(d.y), s = 2 * k; if (x > W || y > H || x + s < 0 || y + s < 0) continue;
      const color = d.air ? "#d8c800" : M.powered(d) ? "#10a020" : "#28b8b8";
      c.save(); c.translate(x + s / 2, y + s / 2); if (!d.up) c.rotate(Math.PI / 2);
      c.beginPath();
      if (d.open) for (const e of [-1, 1]) { const q = (a, b) => [a * k * e, b * k]; c.moveTo(...q(1, -1)); for (const p of [[2, -1], [2, 1], [1, 1], [1, .54], [1.5, .33], [1.5, -.33], [1, -.54], [1, -1]]) c.lineTo(...q(...p)); }
      else { c.rect(-k, -k, 2 * k, 2 * k); c.moveTo(0, -k); c.lineTo(0, -.55 * k); c.moveTo(0, k); c.lineTo(0, .55 * k); c.moveTo(0, -.55 * k); for (const p of [[.5, -.32], [.5, .32], [0, .55], [-.5, .32], [-.5, -.32], [0, -.55]]) c.lineTo(p[0] * k, p[1] * k); }
      shine(c, color, Math.max(1, k / 110), () => c.stroke()); if (!d.up) c.rotate(-Math.PI / 2);
      c.fillStyle = d.air ? "#28b8f0" : color; c.font = `${k * .5}px ${FONT.mono}`; c.strokeStyle = c.fillStyle; c.lineJoin = "round"; c.globalAlpha = .13; c.lineWidth = k / 9; c.strokeText(d.id, 0, k * .17); c.globalAlpha = 1; c.fillText(d.id, 0, k * .17); c.restore();
    }
    /* what can be picked up: a thin cross and its sign */
    const mark = (x, y, kind) => { const px = X(x), py = Y(y); c.save(); c.translate(px, py); c.beginPath(); c.moveTo(-k * .19, 0); c.lineTo(k * .19, 0); c.moveTo(0, -k * .19); c.lineTo(0, k * .19); shine(c, COLORS[kind], Math.max(1, k / 88), () => c.stroke()); c.translate(k * .22, -k * .2); c.scale(k * .19, k * .19); c.lineWidth = .1; c.stroke(path(ICONS[kind])); c.restore(); };
    for (const r of near) if (M.seen.has(r.id)) { for (const it of r.items) if (Math.hypot(it.x - me.x, it.y - me.y) < reach) mark(it.x, it.y, it.kind); if (r.socket) mark(r.socket.x, r.socket.y, "socket"); }
    if (M.lure && near.some((r) => r.id === M.lure.room)) mark(M.lure.x, M.lure.y, "lure");

    /* listening: two lines that cross the rooms */
    for (const d of M.drones) if (d.listen) for (const [id, moves] of d.listen) { const r = M.get(id); if (!near.includes(r)) continue; const [sx, sy] = sweep(M.t, r, still); c.beginPath(); c.moveTo(X(sx), Y(r.y)); c.lineTo(X(sx), Y(r.y + r.h)); c.moveTo(X(r.x), Y(sy)); c.lineTo(X(r.x + r.w), Y(sy)); const w = k / 11; for (const [m, a] of [[5, .08], [3.2, .13], [1.9, .22], [1, 1]]) { c.globalAlpha = a; c.lineWidth = w * m; c.strokeStyle = moves ? "#ff2020" : "#00f800"; c.stroke(); } c.globalAlpha = 1; }

    for (const d of M.drones) if (near.some((r) => r.id === d.room) && Math.hypot(d.x - me.x, d.y - me.y) < reach) {
      const dead = d.dead !== null, line = dead ? "#c8a878" : "#50d0f8";
      c.save(); c.translate(X(d.x), Y(d.y)); c.scale(k, k);
      if (!dead) { const g = c.createRadialGradient(0, 0, .3, 0, 0, 1.05); g.addColorStop(0, "rgba(20,110,170,.5)"); g.addColorStop(1, "rgba(10,60,110,0)"); c.fillStyle = g; c.fillRect(-1.1, -1.1, 2.2, 2.2); }
      c.save(); c.rotate(d.dir); c.fillStyle = "rgba(0,6,12,.72)"; c.fill(path(BODIES[d.n - 1])); shine(c, line, .015, () => c.stroke(path(BODIES[d.n - 1]))); if (!dead) { c.fillStyle = "#58f0ff"; c.fill(path(NOSE)); } c.restore();
      c.strokeStyle = line; c.lineWidth = .016; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(Math.cos((i + .5) / 8 * TAU) * .45, Math.sin((i + .5) / 8 * TAU) * .45); c.closePath(); c.fillStyle = "rgba(0,8,12,.86)"; c.fill(); c.stroke();
      c.scale(1 / k, 1 / k);
      c.fillStyle = dead ? "#c8a878" : "#38f860"; c.font = `${k * .135}px ${FONT.wide}`; c.fillText(d.name, 0, -k * .1);
      c.fillStyle = dead ? "#c8a878" : "#78f0ff"; if (dead) { c.strokeStyle = line; c.lineWidth = 2; c.beginPath(); c.moveTo(-k * .2, 0); c.lineTo(k * .2, k * .26); c.moveTo(k * .2, 0); c.lineTo(-k * .2, k * .26); c.stroke(); } else { c.font = `${k * .4}px ${FONT.block}`; c.fillText("0" + d.n, 0, k * .22); }
      c.restore();
    }
  }
  const sweep = (t, r, still) => (still ? [r.x + r.w * .3, r.y + r.h * .7] : [r.x + r.w * (.5 + .46 * Math.sin(t * .9 + r.n)), r.y + r.h * (.5 + .42 * Math.cos(t * .7 + r.n))]);

  /* ---------- the picture breaks ---------- */
  function copies(c, W, H, off) {
    c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
    for (const [color, e] of [["#ff5088", -1], ["#48f0f0", 1]]) { tctx.globalCompositeOperation = "copy"; tctx.drawImage(buf, 0, 0); tctx.globalCompositeOperation = "multiply"; tctx.fillStyle = color; tctx.fillRect(0, 0, W, H); c.globalAlpha = .8; c.drawImage(tint, off * e, 0); }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  function bands(c, W, H, n, roll, u) {
    for (let i = 0; i < n; i++) { const y = roll() * H, h = (4 + roll() * 26) * u, dx = (roll() - .5) * 160 * u; c.drawImage(buf, 0, y, W, h, dx, y, W, h); if (roll() < .5) { c.globalAlpha = .1 + roll() * .16; c.fillStyle = roll.pick(["#d02848", "#e8c020", "#20c040", "#c8d0d8", "#30a0c0"]); c.fillRect(0, y, W, h * .4); c.globalAlpha = 1; } }
  }
  function streaks(c, W, H, ago, roll, u) {
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 620; i++) {
      const z = (roll() + roll() + roll() - 1.5) / 1.5, core = 1 - Math.abs(z), side = roll(), len = W * (.01 + roll() * roll() * (.05 + .22 * core)), x = W * (.44 + (side - .5) * (.22 + Math.abs(z) * .8)) - len / 2, y = H * (.43 + z * .4);
      /* in the trailer: red above, yellow and green below, pale at the sides */
      const near = roll() < core * 1.15, set = !near ? ["#8a929a", "#4a525a", "#c8d0d4", "#30606a"] : z < .02 ? ["#d02440", "#f06888", "#ffc8d0", "#ff4858"] : ["#f0a828", "#f8d020", "#68e020", "#d85020"];
      c.globalAlpha = (near ? .4 + .6 * roll() : .15 + .5 * roll()) * (1 - ago * .35); c.fillStyle = roll.pick(set); c.fillRect(x, y, len, (1 + roll() * 2.2) * u);
    }
    c.globalAlpha = 1;
  }
  const PULSES = [[1.1, 1], [.77, 1], [.6, .57]];
  function cardLight(ago) { for (const [len, top] of PULSES) { if (ago < len) return top * (1 - ago / len); ago -= len + .05; } return 0; }
  function lostCard(c, W, H, light, u) {
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.save(); c.globalAlpha = Math.max(.34, light); c.strokeStyle = "#7c7c7c"; c.lineWidth = 4 * u;
    const w = Math.min(W * .9, 846 * u), h = 268 * u, x = (W - w) / 2, y = H * .355, a = 28 * u;
    c.beginPath(); for (const [px, py, ex, ey] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.moveTo(px + a * ex, py); c.lineTo(px, py); c.lineTo(px, py + a * ey); } c.stroke();
    c.textAlign = "center"; c.fillStyle = "#c0c0c0"; if ("letterSpacing" in c) c.letterSpacing = `${5 * u}px`;
    c.font = `${Math.min(36 * u, w / 14)}px ${FONT.wide}`; c.fillText("Picture gone", W / 2, y + h * .34); c.fillText("Calling the drone...", W / 2, y + h * .76); c.restore();
  }
  /* what is wrong with the picture now; app.js shows it to the console too */
  function trouble(M) { const d = M.drones[M.active - 1], dead = d.dead === null ? null : M.t - d.dead, hit = d.hitAt == null ? 99 : M.t - d.hitAt; return { q: d.q, dead, hit }; }

  function draw(c, W, H, M, u, k, still) {
    ready(W, H); frame++;
    const { q, dead, hit } = trouble(M), roll = dice(still ? 11 : 11 + Math.floor(frame / 4));
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    if (dead !== null && (still || dead >= 1)) { lostCard(c, W, H, still ? 1 : cardLight(dead - 1), u); return; }
    if (dead !== null) { streaks(c, W, H, dead, roll, u); return; }
    const shake = hit < 2.4 ? (1 - hit / 2.4) * 10 * (still ? .5 : .5 + .5 * Math.sin(M.t * 31)) : 0, off = ((1 - q) * 15 + shake) * u;
    if (off > .6 || q < .6) { world(bctx, W, H, M, k, still); copies(c, W, H, off); } else world(c, W, H, M, k, still);
    if (q < .6) bands(c, W, H, Math.round((.7 - q) * 22), roll, u);
    if (still) return;
    if (hit < .23) { c.globalAlpha = .74; const s = Math.max(1, u * 1.2) * 320, ox = -roll() * 320, oy = -roll() * 320; for (let y = oy; y < H; y += s) for (let x = ox; x < W; x += s) c.drawImage(snow, x, y, s, s); c.globalAlpha = 1; } else if (hit < .33) { c.fillStyle = "rgba(0,0,0,.92)"; c.fillRect(0, 0, W, H); }
  }

  return { ICONS, COLORS, BODIES, NOSE, furniture, draw, sweep, trouble, cardLight };
})();
if (typeof window !== "undefined") window.SIGHT = SIGHT;
