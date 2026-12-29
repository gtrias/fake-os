"use strict";
/* LATENT: looking around, the ring, the flash, the picture. All places are in units of the reference stills, 1920 x 1080.
   Time only moves in step(), so the test and the captures can move it by hand. Nothing is drawn while nothing moves. */
(function () {
  const $ = (id) => document.getElementById(id), H = window.HOUSE, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
  const stage = $("stage"), view = $("view"), hud = $("hud"), V = view.getContext("2d", { alpha: false }), C = hud.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)");

  /* Measured: the ring fills in 2 to 2.5 s; the flash lasts .27 s, or .4 s when the moment was right. The rest is the tribute's. */
  const TIME = { charge: 2.25, flash: .27, flashGold: .4, hold: 6, raise: .3 };
  const PANO = { w: 2640, h: 860, horizon: 380, span: 200 }, SEE = { up: 50, down: 80 }, RING = { x: 957, y: 537, r: 246 }, REACH = 7.5, NEAR = 12;
  const BODY = {
    a: { win: [360, 139, 1198, 799], lens: [408.7, 968.5, 48], bar: [472, 740, 976], stones: [[500.7, 544.7, 588.7, 632.7, 676.7], 1012], rod: [1654, 574, 964], text: [1334, 1008], glass: ["#c44f9c", "#7d1d5e", "#f0a9d6"], sign: "wave" },
    b: { win: [363, 143, 1194, 795], lens: [402, 989, 48], bar: [466, 734, 986], stones: [[542, 586, 631], 1016], rod: [1681, 578, 967], text: [1340, 1016], glass: ["#b02c3c", "#5e0a14", "#f08a92"], sign: "flame" },
  };
  const CREST = [[0, -30], [74, -30], [84, 6], [105, 44], [105, 65], [77, 61], [73, 98], [51, 118], [33, 130], [25, 158], [0, 169]]; /* outline of the crest, as in make/frames.py */
  const g = H.fresh(), S = { az: 0, el: 0, vaz: 0, vel: 0, to: null, charge: 0, gold: 0, held: 0, warm: 0, t: 0, wander: 0, flash: 0, flashFor: 0, lift: 0, bar: 1, lit: null, keys: new Set(), said: "", light: null };
  let grab = null, scale = 1, held = false, dirty = true, pics = {};

  /* ---- pictures of the rooms ---- */
  /* A request that was cut off is made again, three times. */
  function again(im, n = 0) { im.addEventListener("error", () => { if (n++ < 3) setTimeout(() => { im.src = im.src; }, 400 * n); }); }
  function pic(room, state) {
    const k = `${room}-${state}`; if (pics[k]) return pics[k]; const im = new Image(); im.decoding = "async"; pics[k] = im; im.src = `rooms/${k}.webp`; im.onload = () => { im.ready = true; dirty = true; wake(); }; again(im); return im;
  }
  const load = (room) => { pic(room, "now"); pic(room, "then"); };

  /* A strip of a cylinder, shown as a camera sees it: each column is stretched by the angle it has to the middle. */
  function drawRoom(c, im, x0, y0, w, h, az, el, see, alpha = 1) {
    if (!im.ready || alpha <= 0) return; const f = w / 2 / Math.tan(see * D / 2), fp = im.naturalWidth / (PANO.span * D), hz = im.naturalHeight * PANO.horizon / PANO.h, cy = y0 + h / 2 + f * Math.tan(el * D), n = Math.max(3, Math.round(w / 260));
    c.globalAlpha = alpha; for (let x = 0; x < w; x += n) { const t0 = Math.atan((x - w / 2) / f), t1 = Math.atan((x + n - w / 2) / f), k = f / Math.cos((t0 + t1) / 2) / fp, sx = im.naturalWidth / 2 + (az * D + t0) * fp, top = cy - hz * k, a = Math.max(0, (y0 - top) / k), b = Math.min(im.naturalHeight, (y0 + h - top) / k); if (b > a && sx >= 0 && sx < im.naturalWidth - 1) c.drawImage(im, sx, a, Math.max(.5, Math.min((t1 - t0) * fp, im.naturalWidth - sx)), b - a, x0 + x, top + a * k, n + .6, (b - a) * k); } c.globalAlpha = 1;
  }
  const place = (l, see, w) => { const f = w / 2 / Math.tan(see * D / 2), a = (l.az - S.az) * D; return [f * Math.tan(a), -f * (Math.tan(l.el * D) / Math.cos(a) - Math.tan(S.el * D)), f]; };

  /* ---- small pictures that are used many times ---- */
  const sprite = (s, f) => { const c = document.createElement("canvas"); c.width = c.height = s; f(c.getContext("2d"), s); return c; };
  const radial = (c, x, y, r0, r1, ...stops) => { const q = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([a, b]) => q.addColorStop(a, b)); return q; };
  const glow = (col) => sprite(64, (c) => { c.fillStyle = radial(c, 32, 32, 0, 32, [0, `rgba(${col},1)`], [.18, `rgba(${col},.55)`], [.5, `rgba(${col},.13)`], [1, `rgba(${col},0)`]); c.fillRect(0, 0, 64, 64); });
  const COLD = glow("196,222,255"), WARM = glow("255,206,132"), WHITE = glow("255,255,255"), VIOLET = glow("110,112,240"), EMBER = glow("255,120,50"), RED = glow("255,60,44");
  const pearl = sprite(128, (c) => { c.fillStyle = radial(c, 64, 64, 30, 62, [0, "rgba(140,140,240,.70)"], [.25, "rgba(96,92,220,.28)"], [1, "rgba(70,60,220,0)"]); c.fillRect(0, 0, 128, 128); c.beginPath(); c.arc(64, 64, 32, 0, 7); c.fillStyle = radial(c, 54, 56, 4, 40, [0, "#ebe6e0"], [.5, "#d2ccd3"], [.8, "#beb4c8"], [1, "#9a8fc0"]); c.fill(); c.save(); c.clip(); for (const [x, y, r, q] of [[46, 76, 22, "240,196,168,.55"], [80, 78, 22, "168,212,246,.70"], [82, 46, 17, "236,190,206,.7"], [56, 46, 13, "255,255,255,.55"], [68, 86, 13, "255,255,255,.8"]]) { c.fillStyle = radial(c, x, y, 0, r, [0, `rgba(${q})`], [1, `rgba(${q.replace(/[^,]+$/, "0")})`]); c.fillRect(0, 0, 128, 128); } c.restore(); });
  const empty = sprite(128, (c) => { c.fillStyle = radial(c, 64, 64, 28, 48, [0, "rgba(80,78,220,0)"], [.2, "rgba(84,82,200,.75)"], [.4, "rgba(66,62,180,.30)"], [1, "rgba(60,50,200,0)"]); c.fillRect(0, 0, 128, 128); c.beginPath(); c.arc(64, 64, 31, 0, 7); c.fillStyle = "rgba(9,13,18,.86)"; c.fill(); });
  const grain = sprite(256, (c, s) => { const d = c.createImageData(s, s); let r = 99; for (let i = 0; i < d.data.length; i += 4) { r = (r * 16807) % 2147483647; const v = r / 2147483647, u = v * v * 255; d.data[i] = d.data[i + 1] = u; d.data[i + 2] = u; d.data[i + 3] = 30; } c.putImageData(d, 0, 0); });

  /* ---- the light: a cloud that becomes a thing ---- */
  function drawLight(c, l, x, y, r, k, warm, see = 1) {
    const L = LIGHT.get(l.id), t = S.t, spread = (1 - ease(k)) * 1.05; c.globalCompositeOperation = "lighter"; const sp = warm > .5 ? WARM : COLD;
    c.globalAlpha = (.30 - .16 * k) * see; const R = r * (2.3 - .5 * k); c.drawImage(sp, x - R, y - R, R * 2, R * 2); c.globalAlpha = .20 * (1 - .6 * k) * see; for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * .22, q = r * .55 * (1 - k * .6), o = r * (1.1 - .2 * k); c.drawImage(sp, x + Math.cos(a) * q - o, y + Math.sin(a * 1.3) * q - o, o * 2, o * 2); }
    const s0 = r * .085, dot = r * (.055 + .05 * (1 - k)); for (const p of L.points) { const a = p.r[2] * 6.28 + t * (.3 + p.r[3] * .5), e = spread * (.25 + p.r[0]), sway = p.sway ? .035 + .05 * (1 - k) : .006, u = p.x + Math.cos(a) * e + Math.sin(t * 1.4 + p.y * 5) * sway, v = p.y + Math.sin(a * .8 + p.r[1] * 6) * e * .9, q = dot * (.7 + p.r[1] * .9) + s0 * (p.r[3] > .93 ? .9 : 0); c.globalAlpha = (.16 + .62 * k) * see * (.55 + .45 * Math.sin(t * (1 + p.r[0] * 2) + p.r[2] * 9)) + .06 * see; c.drawImage(sp, x + u * r - q, y + v * r - q, q * 2, q * 2); }
    if (k > .75) { c.globalAlpha = (k - .75) * 1.5 * see; c.strokeStyle = warm > .5 ? "#ffe2ad" : "#dcecff"; c.lineWidth = Math.max(.6, r * .010); c.lineJoin = c.lineCap = "round"; for (const q of L.lines) { c.beginPath(); q.forEach(([u, v], i) => c[i ? "lineTo" : "moveTo"](x + u * r, y + v * r)); c.stroke(); } } c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }

  /* ---- the ring ---- */
  const bead = (i) => { const a = (i * 30 - 90) * D; return [RING.x + RING.r * Math.cos(a), RING.y + (RING.r - 3) * Math.sin(a)]; }; /* 1 is at one o'clock, 12 at the top */
  const lit = () => Math.floor(S.charge * 12 + 1e-6);
  function drawBeads(c, alpha) {
    if (alpha <= 0) return; c.globalAlpha = alpha; c.lineCap = "butt"; for (const [w, col] of [[10, "rgba(70,64,190,.16)"], [5, "rgba(84,80,210,.36)"], [2.4, "#7779c4"]]) { c.lineWidth = w; c.strokeStyle = col; for (let i = 0; i < 12; i++) { const gap = 8.4 * D, a = (i * 30 - 90) * D; c.beginPath(); c.arc(RING.x, RING.y, RING.r - 1, a + gap, a + 30 * D - gap); c.stroke(); } }
    const n = lit(); for (let i = 1; i <= 12; i++) { const [x, y] = bead(i), on = i <= n, z = i === n && S.charge < 1 ? 1 + .12 * Math.max(0, 1 - (S.charge * 12 - n) * 3) : 1, r = 64 * z; if (on) { c.globalCompositeOperation = "lighter"; c.globalAlpha = alpha * .22; c.drawImage(VIOLET, x - 64, y - 64, 128, 128); c.globalCompositeOperation = "source-over"; c.globalAlpha = alpha; } c.drawImage(on ? pearl : empty, x - r, y - r, r * 2, r * 2); } c.globalAlpha = 1;
  }
  function thread(c, pts, seed, jitter, w, col, hot) { /* a fine thread of light */
    let r = seed * 7919 + Math.floor(still.matches ? 0 : S.t * 9) * 104729 + 1; const rnd = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647 - .5; const q = pts.map(([x, y], i) => [x + (i ? rnd() * jitter : 0), y + (i ? rnd() * jitter : 0)]); for (const [k, s] of [[w * 3.2, col], [w, hot]]) { c.lineWidth = k; c.strokeStyle = s; c.beginPath(); q.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...p)); c.stroke(); }
  }
  function drawGold(c, alpha) {
    if (alpha <= 0) return; const X = 965, Y = 540, P = (r, a) => [X + r * Math.cos(a * D), Y + r * Math.sin(a * D)]; c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = "lighter"; c.lineCap = "round"; c.lineJoin = "round";
    for (const [r, k] of [[250, 1], [234, .8]]) for (const [w, col] of [[20, "rgba(255,130,40,.13)"], [10, "rgba(255,160,70,.30)"], [4.6, k === 1 ? "#f3bd78" : "#d9954c"], [2.2, "#fff0c4"]]) { c.lineWidth = w * k; c.strokeStyle = col; for (const a of [-76, 104]) { c.beginPath(); c.arc(X, Y, r, a * D, (a + 152) * D); c.stroke(); } }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = X + sx * 42, y = Y + sy * 234; c.drawImage(EMBER, x - 38, y - 38, 76, 76); c.fillStyle = "#f6b673"; c.beginPath(); c.arc(x, y, 11.5, 0, 7); c.fill(); for (const [w, col] of [[14, "rgba(255,140,50,.35)"], [7, "#ffc98a"]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(X + sx * 66, Y + sy * 240); c.lineTo(X + sx * 67, Y + sy * 270); c.stroke(); } }
    for (const s of [-1, 1]) { const x = X + s * 252; c.drawImage(WARM, x - 34, Y - 36, 68, 68); for (const [w, col] of [[11, "rgba(255,140,50,.35)"], [5, "#ffd79c"]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(x, Y); c.lineTo(x + s * 38, Y); c.moveTo(x + s * 14, Y); c.quadraticCurveTo(x + s * 16, Y - 14, x + s * 34, Y - 14); c.moveTo(x + s * 14, Y); c.quadraticCurveTo(x + s * 16, Y + 14, x + s * 34, Y + 14); c.stroke(); } }
    for (const s of [0, 1]) { const pts = []; for (let a = -64; a <= 64; a += 2.6) pts.push(P(201, s ? a : 180 - a)); thread(c, pts, 3 + s, 19, 2.8, "rgba(130,120,255,.45)", "#efecff"); }
    for (let i = 0; i < 15; i++) { const a = i * 24 + 9 * Math.sin(i * 2.3), n = 7, long = 6 + (i * 7) % 8, bend = Math.sin(i * 4.1) * 1.7, pts = []; for (let k = 0; k <= n; k++) pts.push(P(256 + k * long, a + bend * k + Math.sin(i * 3.1 + k * 1.9) * 1.6)); c.globalAlpha = alpha * (.45 + .3 * Math.sin(i * 5)); thread(c, pts, 20 + i, 9, 1.2, "rgba(84,66,214,.45)", "#8f80ea"); } c.restore();
  }

  /* ---- one picture of what the visitor sees ---- */
  function paint() {
    const s = view.width / 1920, c = V; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, view.width, view.height);
    if (g.print) return drawPrint(c, s);
    if (!g.up) {
      drawRoom(c, pic(g.room, "now"), 0, 0, view.width, view.height, S.az, S.el, SEE.down); c.setTransform(s, 0, 0, s, 0, 0); c.fillStyle = radial(c, 960, 560, 380, 1130, [0, "rgba(2,5,8,0)"], [.6, "rgba(2,5,8,.52)"], [1, "rgba(0,1,2,.96)"]); c.fillRect(0, 0, 1920, 1080);
    } else {
      const [x, y, w, h] = BODY[g.cam].win; c.save(); c.beginPath(); c.rect(x * s, y * s, w * s, h * s); c.clip(); c.setTransform(1, 0, 0, 1, 0, 0); drawRoom(c, pic(g.room, "now"), x * s, y * s, w * s, h * s, S.az, S.el, SEE.up); drawRoom(c, pic(g.room, "then"), x * s, y * s, w * s, h * s, S.az, S.el, SEE.up, S.warm * .92); c.setTransform(s, 0, 0, s, 0, 0);
      /* silver on the glass: a paler middle, dark corners, grain */ c.globalCompositeOperation = "lighter"; c.fillStyle = radial(c, RING.x, RING.y, 40, 520, [0, `rgba(${S.warm > .5 ? "92,60,20" : "34,44,50"},.40)`], [.55, "rgba(16,24,30,.16)"], [1, "rgba(8,14,20,0)"]); c.fillRect(x, y, w, h); c.globalCompositeOperation = "source-over"; c.fillStyle = radial(c, RING.x, RING.y, 330, 800, [0, "rgba(1,3,5,0)"], [1, "rgba(1,3,5,.80)"]); c.fillRect(x, y, w, h);
      const l = S.light; if (l) { const [dx, dy, f] = place(l, SEE.up, w), off = Math.hypot(dx, dy); if (Math.abs(l.az - S.az) < 40) drawLight(c, l, x + w / 2 + dx, y + h / 2 + dy, f * Math.tan(l.size * D), S.charge, S.warm, 1 - .45 * clamp((off - 420) / 500, 0, 1)); }
      c.save(); c.globalAlpha = .42; const gx = still.matches ? 0 : Math.floor(S.t * 12) * 97 % 256, gy = still.matches ? 0 : Math.floor(S.t * 12) * 61 % 256; c.fillStyle = c.createPattern(grain, "repeat"); c.translate(x - gx, y - gy); c.globalCompositeOperation = "lighter"; c.fillRect(gx, gy, w, h); c.restore();
      if (here()) { drawBeads(c, 1 - S.gold); drawGold(c, S.gold); } else drawBeads(c, .55); c.restore();
    }
    drawHud();
  }
  const here = () => !!S.light;

  /* ---- the lights on the body of the camera ---- */
  function sign(c, kind, x, y, r) { /* own signs: a moon over two waves, a flame in a hand */
    c.lineCap = c.lineJoin = "round"; c.strokeStyle = "#fff4fb"; c.fillStyle = "#fff4fb"; c.lineWidth = r * .13; c.beginPath(); const m = (...p) => { c.moveTo(x + p[0] * r, y + p[1] * r); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(x + p[i] * r, y + p[i + 1] * r, x + p[i + 2] * r, y + p[i + 3] * r); };
    if (kind === "wave") { m(-.60, .26, -.44, .06, -.24, .24, -.04, .42, .16, .24, .36, .06, .60, .26); m(-.42, .56, -.24, .38, -.04, .54, .18, .70, .42, .52); c.stroke(); c.beginPath(); c.arc(x, y - .30 * r, r * .34, .75, 5.0); c.quadraticCurveTo(x - .10 * r, y - .34 * r, x + .25 * r, y - .07 * r); c.fill(); }
    else if (kind === "flame") { m(0, -.66, .46, -.16, .02, .20, -.42, -.10, 0, -.66); m(-.58, .14, -.46, .62, .02, .60, .48, .60, .58, .14); m(0, .60, .02, .68, .02, .76); c.stroke(); }
    else if (kind === "down") { m(-.45, -.18, 0, .10, 0, .32); m(.45, -.18, 0, .10, 0, .32); m(-.4, .5, 0, .56, .4, .5); c.stroke(); } else { m(-.42, -.30, .1, -.62, .44, -.18); m(.42, .30, -.1, .62, -.44, .18); c.stroke(); }
  }
  const tube = (c, x0, y0, x1, y1, w, a, b) => { const v = y0 !== y1; for (const [k, col] of [[2.0, a.replace("A", ".14")], [1.4, a.replace("A", ".34")]]) { c.lineWidth = w * k; c.strokeStyle = col; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } const q = v ? c.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0) : c.createLinearGradient(0, y0 - w / 2, 0, y0 + w / 2); q.addColorStop(0, b[0]); q.addColorStop(.45, b[1]); q.addColorStop(1, b[0]); c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  let hudKey = ""; /* drawn again only when something on it is different */
  function drawHud() {
    const c = C, s = hud.width / 1920, B = BODY[g.cam], L = lamp(), body = $(g.cam === "a" ? "body-a" : "body-b").naturalWidth, key = [g.cam, g.up, body, L.side, ...[L.power, L.near, S.bar, g.cam === "b" ? S.charge : 0].map((x) => Math.round(x * 250)), S.charge >= 1, g.kept.length].join(); if (key === hudKey) return; hudKey = key; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, hud.width, hud.height); c.setTransform(s, 0, 0, s, 0, 0); c.globalAlpha = 1; c.lineCap = "butt";
    const im = $(g.cam === "a" ? "body-a" : "body-b"); if (!g.up && im.complete && im.naturalWidth) { c.save(); c.beginPath(); if (g.cam === "a") c.arc(958, 72, 66, 0, 7); else { for (const s of [1, -1]) for (const [x, y] of s > 0 ? CREST : [...CREST].reverse()) c.lineTo(960 + s * x, y); c.moveTo(975, 171); c.arc(961, 171, 14, 0, 7); } c.clip(); c.drawImage(im, 0, 0, 1920, 1080); c.restore(); }
    /* the warning lamp: the side that is lit is the way to turn, the top one means ahead */
    if (g.cam === "a") { for (const [side, a] of [["up", -90], ["right", 0], ["left", 180]]) { const on = L.side === side ? L.power : 0; if (!on) continue; c.save(); c.beginPath(); c.moveTo(958, 72); c.arc(958, 72, 55, (a - 40) * D, (a + 40) * D); c.closePath(); c.clip(); c.globalCompositeOperation = "lighter"; const x = 958 + 34 * Math.cos(a * D), y = 72 + 34 * Math.sin(a * D); c.globalAlpha = on; c.fillStyle = radial(c, x, y, 2, 44, [0, "rgba(168,64,54,.75)"], [.4, "rgba(120,20,16,.7)"], [1, "rgba(70,6,3,.35)"]); c.fillRect(890, 0, 140, 140); c.strokeStyle = "rgba(210,120,104,.6)"; c.lineWidth = 5; for (const r of [24, 35, 46]) { c.beginPath(); c.arc(958, 72, r, (a - 33) * D, (a + 33) * D); c.stroke(); } c.restore(); c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .22 * on; c.drawImage(RED, x - 70, y - 70, 140, 140); c.restore(); } }
    else { c.save(); c.globalCompositeOperation = "lighter"; for (const [side, x, y, r, sp] of [["up", 961, 60, 17, "255,160,170"], ["left", 912, 100, 24, "255,130,110"], ["right", 1010, 100, 24, "255,130,110"]]) { const on = L.side === side ? L.power : side === "up" ? .22 : 0; c.globalAlpha = on; c.fillStyle = radial(c, x, y, 1, r * 1.7, [0, `rgba(${sp},1)`], [.4, `rgba(${sp},.55)`], [1, `rgba(${sp},0)`]); c.fillRect(x - 60, y - 60, 120, 120); } if (L.power) { c.globalAlpha = L.power; c.drawImage(EMBER, 921, 131, 80, 80); c.drawImage(WHITE, 949, 159, 24, 24); } c.restore(); }
    /* the rod at the right: how near the light is */
    const [rx, y0, y1] = B.rod, n = L.near, top = mix(y1, y0, n); if (g.cam === "a" || !g.up) { c.strokeStyle = "#c9bda2"; c.lineCap = "round"; for (const [e, k] of [[y0, -1], [y1, 1]]) for (let i = 0; i < 6; i++) { const w = 21 - i * 3.6; c.lineWidth = 3.4 - i * .3; c.globalAlpha = .9; c.beginPath(); c.moveTo(rx - w, e + k * (2 + i * 8.2) - 3); c.quadraticCurveTo(rx, e + k * (5 + i * 8.2) + 3, rx + w, e + k * (2 + i * 8.2) + 1); c.stroke(); } c.globalAlpha = 1; c.lineCap = "butt"; } else for (const [e, k] of [[y0, -1], [y1, 1]]) { for (let i = 0; i < 3; i++) { c.fillStyle = "#6d5730"; c.fillRect(rx - 21, e + k * (6 + i * 11) - 4, 42, 7); c.fillStyle = "#a88a50"; c.fillRect(rx - 21, e + k * (6 + i * 11) - 4, 42, 2); } c.fillStyle = "#8a6a34"; c.beginPath(); c.moveTo(rx - 20, e + k * 36); c.lineTo(rx + 20, e + k * 36); c.lineTo(rx, e + k * 54); c.fill(); }
    c.lineWidth = 15; c.strokeStyle = "rgba(8,6,5,.8)"; c.beginPath(); c.moveTo(rx, y0); c.lineTo(rx, y1); c.stroke(); if (!g.up && L.power) { c.globalAlpha = .9; tube(c, rx, y0, rx, top, 8, "rgba(255,40,50,A)", ["#8d1220", "#d8303a"]); c.globalAlpha = 1; } if (top < y1 - 1) tube(c, rx, top, rx, y1, 13, "rgba(110,135,215,A)", g.up || !L.power ? ["#b9ccf0", "#ffffff"] : ["#e8a9c0", "#fff0f4"]);
    if (!g.up) { c.globalAlpha = 1; return; }
    /* lens, pencil of light, stones, sign of the film */
    const [lx, ly, r] = B.lens, hot = S.charge >= 1; c.beginPath(); c.arc(lx, ly, r, 0, 7); c.fillStyle = radial(c, lx - 10, ly - 16, 4, r * 1.1, [0, B.glass[0]], [.55, B.glass[0]], [1, B.glass[1]]); c.fill(); c.save(); c.clip(); c.globalCompositeOperation = "lighter"; c.fillStyle = radial(c, lx + 4, ly + r * .72, 2, r * .8, [0, B.glass[2]], [1, "rgba(0,0,0,0)"]); c.globalAlpha = .75; c.fillRect(lx - r, ly, r * 2, r); c.fillStyle = "rgba(255,255,255,.20)"; c.beginPath(); c.ellipse(lx - 2, ly - r * .56, r * .66, r * .30, 0, 0, 7); c.fill(); if (hot) { c.globalAlpha = .5; c.drawImage(WARM, lx - r * 1.5, ly - r * 1.5, r * 3, r * 3); } c.restore(); sign(c, B.sign, lx, ly, r * .92);
    if (g.cam === "b") for (const [y, k] of [[849, "turn"], [941.5, "down"]]) { c.beginPath(); c.arc(301, y, 33, 0, 7); c.fillStyle = radial(c, 296, y - 10, 2, 36, [0, "#4d4c4c"], [1, "#1d1c1c"]); c.fill(); c.globalAlpha = .72; sign(c, k, 301, y, 30); c.globalAlpha = 1; }
    const [x0, x1, by] = B.bar, end = mix(x0, x1, S.bar); c.lineWidth = 15; c.strokeStyle = "rgba(10,8,6,.85)"; c.beginPath(); c.moveTo(x0, by); c.lineTo(x1, by); c.stroke(); if (end > x0 + 1) tube(c, x0, by, end, by, 13, "rgba(110,135,215,A)", ["#9db4dc", "#f4faff"]); c.fillStyle = "#c9a860"; c.beginPath(); c.moveTo(end, by - 7); c.lineTo(end + 20, by); c.lineTo(end, by + 7); c.fill(); c.fillStyle = "#241c10"; c.beginPath(); c.moveTo(end + 13, by - 2.6); c.lineTo(end + 20, by); c.lineTo(end + 13, by + 2.6); c.fill();
    const [xs, sy] = B.stones, mine = g.kept.filter((k) => H.byId(k).cam === g.cam).length; xs.forEach((x, i) => { const on = i < mine; c.beginPath(); c.arc(x, sy, 16, 0, 7); c.fillStyle = on ? (g.cam === "a" ? radial(c, x + 3, sy + 5, 1, 17, [0, "#dfeaf6"], [.45, "#a9bdd8"], [1, "#6f86aa"]) : radial(c, x + 3, sy + 3, 1, 17, [0, "#9fdcff"], [.5, "#4c9be4"], [1, "#2c5cb0"])) : radial(c, x, sy, 1, 17, [0, "#1c2129"], [1, "#39424f"]); c.fill(); if (on) { c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.ellipse(x - 3, sy - 8, 7, 3.6, -.3, 0, 7); c.fill(); if (g.cam === "b") { c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .35; c.drawImage(VIOLET, x - 30, sy - 30, 60, 60); c.restore(); } } });
    c.fillStyle = "#d8d0c2"; c.font = `bold 27px "Times New Roman", "Liberation Serif", Times, serif`; c.textBaseline = "alphabetic"; c.fillText("plate 04", ...B.text); const tw = c.measureText("plate 04").width, tx = B.text[0] + tw; c.strokeStyle = "#d8d0c2"; c.lineCap = "round"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(tx + 8, B.text[1] - 14); c.lineTo(tx + 20, B.text[1] - 2); c.moveTo(tx + 20, B.text[1] - 14); c.lineTo(tx + 8, B.text[1] - 2); c.stroke(); c.beginPath(); const ix = tx + 43, iy = B.text[1] - 9; for (const k of [-1, 1]) { c.moveTo(ix, iy); c.bezierCurveTo(ix + k * 6, iy - 9, ix + k * 14, iy - 8, ix + k * 14, iy); c.bezierCurveTo(ix + k * 14, iy + 8, ix + k * 6, iy + 9, ix, iy); } c.stroke();
    if (g.cam === "b") { c.lineCap = "butt"; c.lineWidth = 11; c.strokeStyle = "rgba(20,10,6,.8)"; c.beginPath(); c.moveTo(361, 87.5); c.lineTo(612, 87.5); c.stroke(); if (S.charge > .01) tube(c, 361, 87.5, mix(361, 612, S.charge), 87.5, 10, "rgba(255,120,60,A)", ["#c8743f", "#ffe6d1"]); } c.lineCap = "butt"; c.globalAlpha = 1;
  }
  function lamp() { const l = S.light; if (!l) return { side: null, power: 0, near: 0 }; const d = l.az - S.az, a = Math.abs(d), wide = g.up ? 21 : 32; return { side: a < wide ? "up" : d < 0 ? "left" : "right", power: clamp(1.1 - a / 190, .45, 1), near: clamp(1.05 - Math.hypot(d, (l.el - S.el) * (g.up ? 1 : 0)) / 110, .06, 1) }; }

  /* ---- the photograph ---- */
  function drawPhoto(c, p, w, h) { /* the room as it was, and the thing in it */
    const l = H.byId(p.id), az = clamp(l.az, -100 + 22, 100 - 22), el = clamp(l.el + 1, -11, 8), see = 42; c.fillStyle = "#1a1008"; c.fillRect(0, 0, w, h); drawRoom(c, pic(l.room, "then"), 0, 0, w, h, az, el, see); const f = w / 2 / Math.tan(see * D / 2), a = (l.az - az) * D, x = w / 2 + f * Math.tan(a), y = h / 2 - f * (Math.tan(l.el * D) / Math.cos(a) - Math.tan(el * D)), r = f * Math.tan(l.size * D) * 1.15;
    c.fillStyle = radial(c, x, y, r * .3, r * 2.6, [0, "rgba(24,10,2,.52)"], [1, "rgba(24,10,2,0)"]); c.fillRect(0, 0, w, h); const t = S.t; S.t = 1.7; drawLight(c, l, x, y, r, 1, 1); S.t = t; c.fillStyle = radial(c, w / 2, h / 2, w * .28, w * .68, [0, "rgba(16,8,2,0)"], [1, "rgba(16,8,2,.72)"]); c.fillRect(0, 0, w, h);
  }
  let shot = null;
  function drawPrint(c, s) { /* measured: the picture is at 397-1523 x 159-913, on a pale sheet that repeats it */
    const p = g.print; if (!shot || shot.id !== p.id || shot.w !== Math.round(1126 * s) || !shot.done) { const w = Math.round(1126 * s), q = document.createElement("canvas"); q.width = w; q.height = Math.round(754 * s); drawPhoto(q.getContext("2d"), p, q.width, q.height); shot = { id: p.id, w, q, done: pic(H.byId(p.id).room, "then").ready }; }
    c.fillStyle = "#f8f4ea"; c.fillRect(0, 0, view.width, view.height); c.globalAlpha = .09; c.drawImage(shot.q, -330 * s, -330 * s, 2580 * s, 1728 * s); c.globalAlpha = 1; c.setTransform(s, 0, 0, s, 0, 0); c.fillStyle = "rgba(40,28,16,.30)"; c.fillRect(393, 156, 1138, 766); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(shot.q, 397 * s, 159 * s); c.setTransform(s, 0, 0, s, 0, 0); c.strokeStyle = "#1c150d"; c.lineWidth = 7; c.strokeRect(397, 159, 1126, 754);
    c.fillStyle = radial(c, 420, 180, 60, 460, [0, "rgba(18,9,3,.72)"], [1, "rgba(18,9,3,0)"]); c.fillRect(401, 163, 520, 330); c.fillStyle = "#e9a764"; c.font = `bold 34px "Times New Roman", "Liberation Serif", Times, serif`; c.fillText("HELD STILL", 436, 214); c.fillRect(436, 224, 300, 2); c.fillStyle = "#f6efe2"; c.font = `30px "Times New Roman", "Liberation Serif", Times, serif`; c.fillText(p.title, 436, 262); C.setTransform(1, 0, 0, 1, 0, 0); C.clearRect(0, 0, hud.width, hud.height); hudKey = "";
  }

  /* ---- words and buttons ---- */
  function say(t) { if (t) { S.said = t; } }
  function rooms() { const box = $("rooms"); if (!box.children.length) H.ROOMS.forEach((r, i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.room = r.id; b.append(r.name, document.createElement("i")); b.title = `${r.name} (${i + 1})`; b.onclick = () => { if (g.print) act(); travel(r.id); focus(); }; box.append(b); }); for (const b of box.children) { const n = H.left(g).some((l) => l.room === b.dataset.room); b.setAttribute("aria-pressed", String(b.dataset.room === g.room)); b.lastChild.hidden = !n; b.setAttribute("aria-label", H.room(b.dataset.room).name + (n ? ", the lamp glows there" : "")); } }
  function album() { const box = $("album"); for (const id of g.kept) { if (box.querySelector(`[data-id="${id}"]`)) continue; const l = H.byId(id), li = document.createElement("li"), b = document.createElement("button"), c = document.createElement("canvas"); c.width = 156; c.height = 104; drawPhoto(c.getContext("2d"), { id }, 156, 104); b.type = "button"; b.dataset.id = id; b.title = l.title; b.setAttribute("aria-label", `Photograph: ${l.title}`); b.append(c); b.onclick = () => { g.print = { id, title: l.title, again: true, review: true }; say(l.says); quiet(); update(); focus(); }; li.append(b); box.append(li); } }
  const DIR = { up: "The lamp is lit in the middle: straight ahead.", left: "The lamp is lit on the left side.", right: "The lamp is lit on the right side." };
  function reading() { const l = S.light; if (g.print) return ""; if (!l) return ""; if (g.up && S.charge >= 1) return "The ring is gold. Now."; if (g.up && S.inside) return `The beads are lighting. Keep it in the ring.`; if (g.up && lamp().side === "up") return "The light is in the window. Bring it into the ring."; return DIR[lamp().side]; }
  const aim = () => { const m = S.light; S.inside = !!(m && g.up && !g.print && Math.hypot(m.az - S.az, m.el - S.el) < REACH); };
  const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function update() {
    const from = document.activeElement;
    const l = H.nearest(g, S.az); if (l?.id !== S.light?.id) { if (!S.light || !l || S.charge === 0) { S.light = l; S.charge = 0; S.held = 0; } } aim(); const a = H.action(g); text($("goal"), H.goal(g)); text($("say"), S.said); text($("read"), reading()); text($("act"), a.label); $("act").classList.toggle("now", a.do === "expose" && S.charge >= 1);
    text($("lift").firstElementChild, g.up ? "Lower" : "Raise"); $("lift").hidden = !!g.print || a.do === "raise"; $("lift").setAttribute("aria-label", g.up ? "Lower the camera" : "Raise the camera"); $("swap").hidden = !g.both; if (g.both) { text($("swap").firstElementChild, H.CAMERAS[g.cam === "a" ? "b" : "a"].name); if (!$("body-b").src) $("body-b").src = "frame-b.webp"; }
    $("body-a").hidden = !(g.up && g.cam === "a" && !g.print); $("body-b").hidden = !(g.up && g.cam === "b" && !g.print); const r = H.room(g.room).name.toLowerCase(); stage.setAttribute("aria-label", g.print ? `A warm photograph of the ${H.room(H.byId(g.print.id).room).name.toLowerCase()} with its lamps lit: ${g.print.title.toLowerCase()}.` : g.up ? `The ${r} through the camera, in a frame of old bronze. ${S.light ? `${lit()} of 12 beads are lit.` : ""}` : `The empty ${r} by moonlight.`); if (from?.hidden) focus(); rooms(); dirty = true; wake();
  }
  function focus() { $("act").focus({ preventScroll: true }); }
  const quiet = () => { S.charge = 0; S.held = 0; S.to = null; S.vaz = S.vel = 0; S.bar = 1; S.warm = S.gold = 0; };

  /* ---- what the visitor does ---- */
  function limit() { const m = 100 - (g.up ? SEE.up : SEE.down) / 2; S.az = clamp(S.az, -m, m); S.el = clamp(S.el, g.up ? -13 : -4, g.up ? 9 : 2); }
  function travel(id) { if (S.flash > 0) return; quiet(); say(H.go(g, id)); S.light = null; S.az = H.room(id).start; S.el = 0; S.lift = still.matches ? 0 : TIME.raise; load(id); limit(); update(); }
  function lift() { if (g.print || S.flash > 0) return; quiet(); say(g.up ? H.lower(g) : H.raise(g)); if (g.up) S.el = 0; S.lift = still.matches ? 0 : TIME.raise; limit(); update(); tone(g.up ? 180 : 130, .05, .05, "triangle"); }
  function act() {
    if (S.flash > 0) return; const a = H.action(g);
    if (a.do === "raise") return lift(); if (a.do === "go") return travel(a.room); if (a.do === "swap") return swap(); if (a.do === "seat") { quiet(); say(H.openSeat(g)); S.light = null; S.az = 0; S.el = -4; limit(); update(); chord([392, 494, 587]); return; }
    if (a.do === "keep") { const id = g.print.id; quiet(); say(H.keep(g)); S.light = null; album(); S.az = clamp(H.byId(id).room === g.room ? S.az : 0, -100, 100); if (!g.up) S.el = 0; limit(); const next = H.action(g); if (next.do === "go") load(next.room); update(); return; }
    shoot();
  }
  function shoot() { if (!g.up || g.print || S.flash > 0) return; const l = S.inside ? S.light : null, r = H.expose(g, l, S.charge); say(r.say); S.flashFor = S.flash = still.matches ? 0 : r.ok ? TIME.flashGold : TIME.flash; if (r.ok) S.t += .01; const c = S.charge; quiet(); if (r.ok) load(H.byId(l.id).room); else S.charge = Math.min(c, .5) * .5; S.bar = 0; shot = null; click(); if (r.ok) chord([523, 659, 784, 1047]); update(); }
  function swap() { const t = H.swap(g); if (!t) return; quiet(); S.light = null; say(t); limit(); update(); }
  function hint() { say(H.hint(g, { az: S.az, el: S.el, charge: S.charge, inside: S.inside })); update(); }
  function look(az, el) { S.to = { az, el }; if (still.matches) { S.az = az; S.el = el; S.to = null; limit(); update(); } wake(); }

  /* ---- time ---- */
  const drifting = () => g.up && !g.print && S.light && Math.abs(S.light.az - S.az) < 40;
  const busy = () => S.keys.size > 0 || S.to || Math.abs(S.vaz) + Math.abs(S.vel) > .2 || S.flash > 0 || S.lift > 0 || S.bar < 1 && !(S.charge >= 1) || drifting() && (!still.matches || S.charge < 1);
  function step(dt) {
    const was = reading(), n0 = lit(), gold0 = S.charge >= 1, power = lamp().side; S.t += dt; S.flash = Math.max(0, S.flash - dt); S.lift = Math.max(0, S.lift - dt);
    if (!g.print) {
      const ax = (S.keys.has("ArrowRight") ? 1 : 0) - (S.keys.has("ArrowLeft") ? 1 : 0), ay = (S.keys.has("ArrowUp") ? 1 : 0) - (S.keys.has("ArrowDown") ? 1 : 0), top = g.up ? 34 : 62, k = 1 - Math.exp(-dt * 9); S.vaz += (ax * top - S.vaz) * k; S.vel += (ay * 20 - S.vel) * k; S.az += S.vaz * dt; S.el += S.vel * dt;
      if (S.to) { const q = 1 - Math.exp(-dt * 6), dx = S.to.az - S.az, dy = S.to.el - S.el; S.az += dx * q; S.el += dy * q; if (Math.hypot(dx, dy) < .15) S.to = null; } limit();
      const far = H.nearest(g, S.az); if (far && far.id !== S.light?.id && S.charge < .02) { S.light = far; }
      const l = S.light, base = l && H.byId(l.id); if (l && g.up && !still.matches && S.charge < 1) { const t = S.wander += dt; S.light = { ...base, az: base.az + 2.6 * Math.sin(t * .55 + base.size), el: base.el + 1.1 * Math.sin(t * .8) }; }
      const m = S.light; if (m && g.up && !S.keys.size && !S.to && !grab && Math.abs(m.az - S.az) < NEAR) { const q = 1 - Math.exp(-dt * 1.8); S.az += (m.az - S.az) * q; S.el += (m.el - S.el) * q; limit(); } /* let go near the light, and the camera settles on it */
      aim();
      if (g.up && m && !S.lift) { if (S.charge >= 1) { if (!still.matches) S.held += dt; S.bar = 1 - S.held / TIME.hold; if (!S.inside || S.held >= TIME.hold) { S.charge = .5; S.held = 0; S.bar = 1; say("It moved on. Keep it in the ring, the beads are quicker now."); } } else { S.charge = clamp(S.charge + (S.inside ? dt / TIME.charge : -dt / TIME.charge / 2), 0, 1); if (1 - S.charge < 1e-6) S.charge = 1; S.bar = Math.min(1, S.bar + dt * 1.6); } } else S.bar = Math.min(1, S.bar + dt * 1.6);
      const w = S.charge >= 1 ? 1 : 0, q = still.matches ? 1 : 1 - Math.exp(-dt * 7); S.gold += (w - S.gold) * q; S.warm += (w - S.warm) * q * .7; if (Math.abs(S.gold - w) < .01) S.gold = w; if (Math.abs(S.warm - w) < .01) S.warm = w;
    }
    const n1 = lit(); if (n1 > n0 && S.charge < 1) tone(620 + n1 * 46, .22, .035); if (S.charge >= 1 && !gold0) chord([440, 554, 659]); if (reading() !== was || (S.charge >= 1) !== gold0 || lamp().side !== power) update(); dirty = true;
  }
  let raf = 0, last = 0; const active = () => !held && !document.hidden && (busy() || dirty);
  function wake() { if (!raf && active()) { last = performance.now(); first = true; raf = requestAnimationFrame(tick); } }
  function draw() { dirty = false; paint(); const f = $("flash"), k = S.flash > 0 ? Math.min(1, S.flash / .08) : 0; f.style.opacity = k; $("plane").style.opacity = S.lift > 0 ? 1 - Math.sin(S.lift / TIME.raise * Math.PI) * .92 : 1; }
  let first = true;
  function tick(now) {
    raf = 0; const gap = Math.max(0, now - last), moving = busy(); last = now; if (moving) step(Math.min(.1, gap / 1000)); if (moving && !first) tune(gap); else resize(); first = !moving; if (dirty) draw(); if (active()) raf = requestAnimationFrame(tick);
  }
  /* A weak machine gets a smaller picture: it starts small and grows while pictures come quickly; one that takes more than
     400 ms halves it at once. ms: time from one picture to the next, so the work outside this script counts too.
     When everything stands still there is time for one fine picture. */
  let level = .5, mean = 30, wait = 0;
  function tune(ms) { mean += (Math.min(ms, 400) - mean) * .15; wait--; if (ms > 400) { level = Math.max(.25, level * .5); mean = 40; wait = 40; } else if (mean > 58 && wait <= 0) { level = Math.max(.25, level * .7); wait = 12; } else if (mean < 24 && wait <= 0 && level < 1) { level = Math.min(1, level + .25); wait = 20; } resize(); }
  function resize() { const r = $("plane").getBoundingClientRect(), full = Math.min(1920, Math.round(r.width * Math.min(2, devicePixelRatio || 1) * scale)), w = Math.max(320, Math.round(full * (busy() ? level : 1))), h = Math.round(w * 9 / 16); let changed = false; if (view.width !== w) { view.width = w; view.height = h; changed = true; } if (hud.width !== full) { hud.width = full; hud.height = Math.round(full * 9 / 16); hudKey = ""; changed = true; } if (!changed) return; if (held) draw(); else { dirty = true; wake(); } }

  /* ---- sound: own synthesis, off until the visitor asks ---- */
  let audio = null, on = false;
  function tone(f, len, vol, type = "sine", at = 0) { if (!on) return; const t = audio.currentTime + at, o = audio.createOscillator(), a = audio.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + len + .05); }
  const chord = (l) => l.forEach((f, i) => tone(f, 1.6, .04, "sine", i * .07));
  function click() { if (!on) return; const n = audio.sampleRate * .16, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * (Math.exp(-t * 60) + .6 * Math.exp(-Math.abs(t - .55) * 70)); } const s = audio.createBufferSource(), f = audio.createBiquadFilter(), a = audio.createGain(); f.type = "bandpass"; f.frequency.value = 2100; a.gain.value = .22; s.buffer = b; s.connect(f).connect(a).connect(audio.destination); s.start(); }
  $("sound").onclick = () => { on = !on; if (on) { audio ??= new AudioContext(); audio.resume(); tone(660, .3, .04); } $("sound").setAttribute("aria-pressed", String(on)); };

  /* ---- hands ---- */
  $("act").onclick = act; $("lift").onclick = () => { lift(); focus(); }; $("hint").onclick = hint; $("swap").onclick = () => { swap(); focus(); };
  const TURN = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.(".site-bar")) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (TURN.includes(k)) { if (g.print) return; e.preventDefault(); if (!S.keys.has(k)) { S.keys.add(k); S.to = null; const d = g.up ? 1 : 2; if (k === "ArrowLeft") S.az -= d; if (k === "ArrowRight") S.az += d; if (g.up && k === "ArrowUp") S.el += d; if (g.up && k === "ArrowDown") S.el -= d; limit(); update(); } return; }
    if (e.repeat) return; if (k === "e") g.up || g.print ? act() : lift(); else if (k === "c") lift(); else if (k === "h" || k === "?") hint(); else if (k === "x") swap(); else if (/^[1-4]$/.test(k)) { if (!g.print) travel(H.ROOMS[k - 1].id); } else return; e.preventDefault(); if (document.activeElement === document.body) focus();
  });
  addEventListener("keyup", (e) => { if (S.keys.delete(e.key)) wake(); }); addEventListener("blur", () => S.keys.clear());
  const unit = (e) => { const r = $("plane").getBoundingClientRect(); return [(e.clientX - r.x) / r.width * 1920, (e.clientY - r.y) / r.height * 1080]; }, near = ([x, y], cx, cy, r) => Math.hypot(x - cx, y - cy) < Math.max(r, 24 * 1920 / $("plane").clientWidth);
  const focal = () => { const see = g.up ? SEE.up : SEE.down, w = g.up ? BODY[g.cam].win[2] : 1920; return w / 2 / Math.tan(see * D / 2); };
  stage.addEventListener("pointerdown", (e) => { if (e.button) return; grab = { p: unit(e), az: S.az, el: S.el, far: 0 }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", (e) => { const p = unit(e); if (!grab) { stage.classList.toggle("over", !!g.print || g.up && (near(p, ...BODY[g.cam].lens) || near(p, RING.x, RING.y, RING.r) && S.charge >= 1)); return; } const dx = p[0] - grab.p[0], dy = p[1] - grab.p[1]; grab.far = Math.max(grab.far, Math.hypot(dx, dy)); if (grab.far < 12 || g.print) return; stage.classList.add("drag"); S.to = null; S.az = grab.az - dx / focal() / D; S.el = grab.el + dy / focal() / D; limit(); dirty = true; if (still.matches) update(); wake(); });
  const drop = () => { grab = null; stage.classList.remove("drag"); };
  stage.addEventListener("pointercancel", drop);
  stage.addEventListener("pointerup", (e) => {
    const q = grab; drop(); if (!q || q.far >= 12) return update(); const p = unit(e); if (g.print) return act(), focus(); const f = focal();
    if (g.up) { const B = BODY[g.cam]; if (near(p, ...B.lens)) return shoot(), focus(); if (g.cam === "b" && Math.hypot(p[0] - 301, p[1] - 849) < 40) return swap(), focus(); if (g.cam === "b" && Math.hypot(p[0] - 301, p[1] - 941) < 40) return lift(), focus(); const [x, y, w, h] = B.win; if (p[0] < x || p[0] > x + w || p[1] < y || p[1] > y + h) return; if (Math.hypot(p[0] - RING.x, p[1] - RING.y) < RING.r && S.inside) return shoot(), focus(); look(S.az + Math.atan((p[0] - x - w / 2) / f) / D, S.el - Math.atan((p[1] - y - h / 2) / f) / D); }
    else look(S.az + Math.atan((p[0] - 960) / f) / D, S.el);
  });
  addEventListener("resize", resize); document.addEventListener("visibilitychange", () => { S.keys.clear(); wake(); }); still.addEventListener("change", update); for (const id of ["body-a", "body-b"]) { again($(id)); $(id).addEventListener("load", () => { dirty = true; wake(); }); }

  /* ---- start ---- */
  load(g.room); S.az = H.room(g.room).start; limit(); say(H.INTRO); update(); resize(); focus(); load("hall");
  window.LATENT = { H, S, g, act, look, travel, lift, hint, update, get level() { return level; }, get busy() { return busy(); }, get ready() { return pic(g.room, "now").ready && pic(g.room, "then").ready && $("body-a").naturalWidth > 0; },
    hold() { held = true; cancelAnimationFrame(raf); raf = 0; }, go() { held = false; dirty = true; wake(); }, full() { level = 1; resize(); draw(); }, step(s, d = 1 / 30) { for (let t = 0; t < s - 1e-9; t += d) step(d); draw(); }, draw() { update(); draw(); } };
})();
