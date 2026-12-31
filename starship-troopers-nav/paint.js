"use strict";
/* What RECKONING draws on canvas. Units are the frames': a screen is 500 wide and 375 high (collision.jpg of the
   studio has exactly that size). Places come from the frames; see compare/README.md. */

const PAINT = (() => {
  const { seen } = typeof SKY === "undefined" ? require("./sky.js") : SKY;
  const { random } = typeof VOYAGE === "undefined" ? require("./voyage.js") : VOYAGE;
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

  /* Two looks of the same screens: the studio's own full version, and the monitor filmed on the set. */
  const LOOKS = {
    studio: { ground: "#000000", star: "#b9b9b0", orbit: "#3c857c", sun: "#e6d24a", ring: "#e8d44c", line: "#c838b4", home: "#a45cf0" },
    set: { ground: "#16131d", star: "#5c7898", orbit: "#2f6ea0", sun: "#d4e436", ring: "#cddc40", line: "#c04cc8", home: "#8a3cd0" },
  };

  const path = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); };
  const oval = (g, x, y, a, b = a) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, TAU); };

  /* ---------- the planets: own pictures, drawn dot by dot ---------- */
  const NOISE = (() => { const r = random(77), n = Array.from({ length: 4096 }, r); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at = (p, q) => n[(p & 63) + (q & 63) * 64]; return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); }; })();
  const cloud = (x, y) => NOISE(x, y) * .55 + NOISE(x * 2.1 + 9, y * 2.1) * .3 + NOISE(x * 4.3, y * 4.3 + 5) * .15;
  const ramp = (stops, t) => { t = clamp(t) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i; return stops[i].map((v, k) => mix(v, stops[i + 1][k], f)); };
  /* face(x, y, z) gives a colour; light is the direction of the sun in the picture. size is the share of the box. */
  const FACES = {
    mercury: { size: .84, light: [.1, -.95, .1], face: (x, y) => ramp([[96, 66, 72], [184, 138, 146], [246, 214, 214]], cloud(x * 5 + 3, y * 5) * 1.5 - .25) },
    venus: { size: .84, light: [-.1, -.1, 1], face: (x, y) => ramp([[92, 22, 4], [196, 74, 14], [246, 148, 44], [255, 214, 120]], cloud(x * 3 + 20, y * 4 + x) * 1.7 - .35) },
    earth: { size: .8, light: [-.25, -.2, 1], face: (x, y) => { const l = cloud(x * 2.4 + 31, y * 2.4 + 8), c = cloud(x * 3 + 50, y * 6 + 2); return c > .58 ? [236, 240, 244] : l > .53 ? ramp([[86, 104, 48], [196, 172, 108]], (l - .53) * 6) : ramp([[20, 44, 112], [66, 120, 190]], l * 1.6); } },
    mars: { size: .86, light: [-.14, -.9, .5], face: (x, y) => ramp([[110, 40, 12], [214, 100, 30], [250, 156, 66]], cloud(x * 3 + 11, y * 3 + 40) * 1.6 - .3) },
    jupiter: { size: .74, light: [-.25, -.2, 1], face: (x, y) => { const v = y * .94 - x * .32, w = v + cloud(x * 3, v * 9) * .09; return ramp([[176, 92, 40], [226, 156, 90], [255, 240, 206], [214, 134, 72]], .5 + .5 * Math.sin(w * 13 + 1) * .8 + (cloud(x * 6, v * 22) - .5) * .7); } },
    saturn: { size: .44, light: [-.3, -.3, 1], ring: true, face: (x, y) => ramp([[214, 150, 116], [255, 214, 178], [240, 180, 140]], .5 + .5 * Math.sin((y * .9 + x * .4) * 9)) },
    uranus: { size: .8, light: [-.3, -.3, 1], face: (x, y) => ramp([[120, 186, 200], [178, 226, 232], [226, 246, 246]], cloud(x * 9, y * 9 + 60) * 1.4 - .2) },
    neptune: { size: .82, light: [-.3, -.3, 1], face: (x, y) => { const c = cloud(x * 2 + 70, y * 13 + x * 2); return c > .74 ? [186, 226, 255] : ramp([[8, 66, 186], [20, 120, 240], [60, 170, 255]], cloud(x * 2, y * 8 + 30) * 1.3 - .1); } },
  };
  const cache = new Map();
  function planet(id, n = 64) {
    const key = id + n;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement("canvas"), g = c.getContext("2d"), { size, light, face, ring } = FACES[id], m = Math.hypot(...light);
    c.width = c.height = n;
    const im = g.createImageData(n, n), R = n * size / 2;
    const put = (x, y, [r, gr, b]) => { const k = (y * n + x) * 4; im.data[k] = r; im.data[k + 1] = gr; im.data[k + 2] = b; im.data[k + 3] = 255; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + .5 - n / 2) / R, y = (j + .5 - n / 2) / R, d = x * x + y * y;
      if (ring) {   /* a thin ring, tipped up to the right */
        const u = x * .86 - y * .5, v = (x * .5 + y * .86) / .16, q = Math.hypot(u, v);
        if (q > 1.5 && q < 2.05 && (d > 1 || v > 0)) { put(i, j, q > 1.76 && q < 1.82 ? [70, 44, 32] : [226, 178, 140]); continue; }
      }
      if (d >= 1) continue;
      const z = Math.sqrt(1 - d), lit = clamp((x * light[0] + y * light[1] + z * light[2]) / m * 1.25 + .06);
      put(i, j, face(x / (.55 + z * .45), y / (.55 + z * .45)).map((v) => v * Math.min(1, lit)));
    }
    g.putImageData(im, 0, 0);
    cache.set(key, c);
    return c;
  }

  const starCache = new Map();
  const stars = (seed, n) => { if (!starCache.has(seed)) { const r = random(seed); starCache.set(seed, Array.from({ length: n }, () => [r(), r(), r()])); } return starCache.get(seed); };
  function heaven(g, w, h, seed, n, colour, k = 1) {
    g.fillStyle = colour;
    for (const [x, y, b] of stars(seed, n)) { const s = (b > .93 ? 2.1 : 1.3) * k; g.globalAlpha = .25 + b * .6; g.fillRect(x * w, y * h, s, s); }
    g.globalAlpha = 1;
  }

  /* ---------- S1: the plot ----------
     The studio's film turns and closes in from the first frame. These are its ellipses, fitted frame by frame:
     time s, centre x and y, scale (an Earth orbit), tilt, roll; lengths in px of a frame 160 wide. */
  const FILM = [[0, 73.5, 52.5, 8.3, .698, .75], [.43, 73.3, 52.7, 8.9, .7, .73], [.83, 72.8, 53, 9.6, .7, .66], [1.27, 72, 53.6, 10.4, .7, .56], [1.7, 71.2, 54.6, 11.5, .7, .43], [2.14, 70, 56, 12.8, .711, .27],
    [2.57, 68.2, 57.5, 15.2, .723, .07], [3, 65.6, 57.2, 19.9, .82, -.31], [3.27, 64, 57.6, 21.7, .845, -.5], [3.57, 62.3, 56.9, 25.7, .833, -.68], [3.83, 60.8, 55.7, 28.4, .822, -.8]];
  const P = { x: 5, y: 34.5, w: 490, h: 278 };   // the panel inside the screen
  function film(t) {
    const i = Math.max(1, FILM.findIndex(([a]) => a >= t)), a = FILM[t >= 3.83 ? FILM.length - 1 : i - 1], b = FILM[t >= 3.83 ? FILM.length - 1 : i], f = a === b ? 0 : (t - a[0]) / (b[0] - a[0]);
    const [, x, y, s, tilt, roll] = a.map((v, k) => mix(v, b[k], clamp(f)));
    return { x: (x * 3.125 - P.x) / P.w, y: (y * 3.125 - P.y) / P.h, s: s * 3.125, tilt, roll, lean: mix(-.49, -.35, clamp(t / 3.83)) };
  }
  /** Where a point of the sky falls on the panel. cam.turn is the longitude that lies along cam.lean. */
  function project(cam, w, h, q) {
    const k = Math.min(w / P.w, h / P.h), p = seen(q), r = Math.hypot(p.x, p.y) * cam.s * k, a = cam.lean - cam.roll - (Math.atan2(p.y, p.x) - cam.turn);
    const x = Math.cos(a) * r, y = Math.sin(a) * r * cam.tilt;
    return [cam.x * w + x * Math.cos(cam.roll) - y * Math.sin(cam.roll), cam.y * h + x * Math.sin(cam.roll) + y * Math.cos(cam.roll)];
  }
  function plot(g, w, h, o, look) {
    const C = LOOKS[look], k = Math.min(w / P.w, h / P.h), at = (q) => project(o.cam, w, h, q), big = clamp((o.cam.s - 26) / 62);
    g.fillStyle = C.ground; g.fillRect(0, 0, w, h);
    heaven(g, w, h, 5, 240, C.star, k * 1.15);
    g.strokeStyle = C.orbit; g.lineWidth = 1.25 * k;
    for (const line of o.orbits) { path(g, line.map(at), true); g.stroke(); }
    const [sx, sy] = at({ x: 0, y: 0 });
    g.fillStyle = C.sun; oval(g, sx, sy, mix(1.6, 5, big) * k); g.fill();
    if (o.course) {
      const all = o.course.line, n = Math.max(1, Math.round((all.length - 1) * clamp(o.drawn)));
      if (o.drawn > 0) { path(g, all.slice(0, n + 1).map(at)); g.strokeStyle = C.line; g.lineWidth = 2.6 * k; g.lineJoin = "round"; g.stroke(); }
    }
    for (const p of o.planets) {
      const [x, y] = at(p.at), r = (p.big ? mix(3.4, 12, big) : mix(1.6, 3.2, big)) * k;
      if (p.big) { g.imageSmoothingEnabled = false; const s = r * 2 / FACES[p.id].size * (p.id === "saturn" ? .62 : 1); g.drawImage(planet(p.id, 40), x - s / 2, y - s / 2, s, s); }
      else { g.fillStyle = p.colour; oval(g, x, y, r); g.fill(); }
      if (p.mark) { g.strokeStyle = C[p.mark]; g.lineWidth = 1.8 * k; oval(g, x, y, r + (p.mark === "home" ? 4 : 5.5) * k); g.stroke(); }
      if (p.name) { g.fillStyle = C.star; g.font = `${8.5 * k}px "Reckoning Plain", sans-serif`; g.textAlign = x > w * .8 ? "right" : "left"; g.fillText(p.name, x + (x > w * .8 ? -1 : 1) * (r + 5 * k), y + 3 * k); }
      if (p.ring > 0) { g.strokeStyle = C.ring; g.lineWidth = 2 * k; oval(g, x, y, p.ring * k); g.stroke(); }
    }
  }

  /* ---------- S2: a field of stars, a point for us, a point for them ----------
     The long grey streaks of the reel are the bridge reflected on the glass; they come with the look of the set. */
  const GLEAMS = [[[30, 121, 172, 107], 4], [[172, 107, 305, 106], 4], [[326, 149, 351, 122], 3], [[410, 122, 480, 176], 3.6], [[332, 208, 410, 246], 3], [[312, 268, 341, 280], 2.4]];
  const BRIGHT = [[139, 222, 7], [338, 72, 7], [434, 74, 6], [268, 163, 3], [109, 174, 3], [18, 285, 3], [322, 132, 2.4]];
  function weigh(g, w, h, o, look) {
    const C = LOOKS[look], X = (x) => (x - P.x) / P.w * w, Y = (y) => (y - P.y) / P.h * h, k = Math.min(w / P.w, h / P.h);
    g.fillStyle = look === "set" ? "#100d14" : "#000"; g.fillRect(0, 0, w, h);
    heaven(g, w, h, 9, 230, "#4a66a8", k * 1.1);
    g.fillStyle = "#8ab4ff";
    for (const [x, y, s] of BRIGHT) { oval(g, X(x), Y(y), s * .28 * k); g.fill(); if (s > 5) { g.fillRect(X(x) - .5 * k, Y(y) - s * k, k, s * 2 * k); g.fillRect(X(x) - s * k, Y(y) - .5 * k, s * 2 * k, k); } }
    if (look === "set") { g.strokeStyle = "rgba(196,170,160,.4)"; g.lineCap = "round"; for (const [l, s] of GLEAMS) { g.lineWidth = s * k; path(g, [[X(l[0]), Y(l[1])], [X(l[2]), Y(l[3])]]); g.stroke(); } }
    g.strokeStyle = C.ring;
    for (const [x, y, ring] of [[127, 221, o.here], [400, 114, o.there]]) if (ring) { g.lineWidth = 1.8 * k; oval(g, X(x), Y(y), ring * k); g.stroke(); }
  }
  /** Two crossed grids that turn, in a small box. */
  function grids(g, w, h, a, bright) {
    g.clearRect(0, 0, w, h);
    const r = w * .3, turn = (x, y, flip) => { const c = Math.cos(a), s = Math.sin(a); let p = flip ? [x, y * .18, y] : [x, y, 0]; p = [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]; const t = p[1] * .5 - p[2] * .55; return [w / 2 + (p[0] * .88 - t * .2) * r, h / 2 + (t * .8 - p[0] * .42) * r]; };
    for (const flip of [false, true]) {
      g.strokeStyle = flip ? (bright ? "#24562c" : "#1a3c22") : bright ? "#7cc4d8" : "#3c8c5c"; g.lineWidth = w / 110;
      for (let i = -4; i <= 4; i++) { path(g, [turn(i / 4, -.6, flip), turn(i / 4, .6, flip)]); g.stroke(); path(g, [turn(-1, i / 4 * .6, flip), turn(1, i / 4 * .6, flip)]); g.stroke(); }
    }
  }

  /* ---------- S2: the drive ---------- */
  const FIELDS = [["#0f0a80", "#7c84e0"], ["#7897d6", "#3c4c74"], ["#8a4a2e", "#241008"], ["#96702a", "#3a2810"], ["#081c8c", "#86a4ee"], ["#a86a92", "#3c3a8a"], ["#c88ad2", "#5a3a66"]];
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], t))).join()})`; };
  function drive(g, w, h, o) {
    /* centre and rings of the frame at 41.53 s; ellipses 0.63 high */
    const cx = w * .487, cy = h * .518, k = w / 392, webs = o.phase === "go";
    let ground = "#000", ink = "#6482bc";
    if (webs) { const f = o.step, i = Math.min(FIELDS.length - 1, Math.floor(f)), j = Math.min(FIELDS.length - 1, i + 1), t = smooth((f - i - .55) / .45); ground = blend(FIELDS[i][0], FIELDS[j][0], t); ink = blend(FIELDS[i][1], FIELDS[j][1], t); }
    g.fillStyle = ground; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    for (let i = 0; i < 20; i++) {
      const a = i * TAU / 20, c = Math.cos(a), s = Math.sin(a), e = Math.min((c > 0 ? w - cx : cx) / Math.abs(c || 1e-9), (s > 0 ? h - cy : cy) / Math.abs(s || 1e-9)), from = webs ? 8 : 50;
      g.strokeStyle = ink; g.globalAlpha = webs ? .95 : i % 10 ? .42 : .95; g.lineWidth = (webs ? 1.7 : 1.3) * k;
      path(g, [[cx + c * from * k, cy + s * from * .63 * k], [cx + c * e, cy + s * e]]); g.stroke();
    }
    g.globalAlpha = 1; g.strokeStyle = webs ? ink : "#86a4dc";
    if (webs) for (let i = 1; i < 19; i++) { g.lineWidth = 1.2 * k; oval(g, cx, cy, i * 15 * k, i * 9.4 * k); g.stroke(); }
    else for (let i = 0; i < 4; i++) { const r = 330 * .5 ** (i + o.turn % 1); if (r < 18) continue; g.lineWidth = 2.2 * k; g.globalAlpha = clamp((r - 18) / 20); oval(g, cx, cy, r * k, r * .63 * k); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = webs ? "#e8e6f6" : "#241c70"; oval(g, cx, cy, (webs ? 12 : 9) * k, (webs ? 8 : 7) * k); g.fill();
    if (o.white > 0) { g.fillStyle = "#f0eef8"; oval(g, cx, cy, o.white * w * .77, o.white * w * .485); g.fill(); }
    g.restore();
  }
  function gauge(g, w, h, a) { g.clearRect(0, 0, w, h); g.strokeStyle = "#4a48d8"; g.lineWidth = w / 16; const r = w * .42; oval(g, w / 2, h / 2, r); g.stroke(); g.lineWidth = w / 26; for (const s of [.35, .8]) { g.beginPath(); g.ellipse(w / 2, h / 2, r, r * s, a, 0, TAU); g.stroke(); } }

  /* ---------- S3: the scope ---------- */
  const CONE = [[92, 260, 540], [232, 394, 560], [381, 538, 560], [520, 684, 566], [680, 860, 566]].map((e) => e.map((v) => v / 3.136));   // half width, height, centre from the top of the bow map
  const RAYS = [21.5, 54.5, 76.4, 90, 103.6, 125.5, 158.5];
  const BOX = { x: 327, y: 35, w: 167.5, h: 286.5 }, BOW = { x: 407.8, y: 306 };
  const reach = (km) => 34 + 226 * clamp(km / 960, -.4, 1.05);   // km ahead to units above the bow
  function scope(g, w, h, o) {
    const k = Math.min(w / BOX.w, h / BOX.h), cx = w * (BOW.x - BOX.x) / BOX.w, cy = h - (BOX.y + BOX.h - BOW.y) * k;
    g.fillStyle = o.look === "set" ? "#030410" : "#020103"; g.fillRect(0, 0, w, h);
    const orange = o.look === "set" ? "#8a5a34" : "#fc8503";
    if (o.wave !== null) {   /* three blue lines that rise from the bow and widen */
      const r = 44 + o.wave * 300;
      g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
      if (o.wave > .72) { g.globalAlpha = clamp((o.wave - .72) * 3) * .8; g.fillStyle = "#1c18c0"; g.beginPath(); g.rect(0, 0, w, h); g.ellipse(cx, cy + 14 * k, r * .72 * k, r * k, 0, 0, TAU, true); g.fill(); g.globalAlpha = 1; }
      for (let i = 0; i < 3; i++) { g.strokeStyle = ["#5a6cff", "#3440f0", "#2020b8"][i]; g.lineWidth = 2.2 * k; oval(g, cx, cy + 14 * k, (r - i * 8) * .72 * k, (r - i * 8) * k); g.stroke(); }
      g.restore();
    }
    if (o.grid) {
      g.strokeStyle = orange; g.lineWidth = 1.7 * k;
      for (const [a, b, c] of CONE) { oval(g, cx, cy + (c + 150 - BOW.y) * k, a * k, b * k); g.stroke(); }
      for (const a of RAYS) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), from = a === 90 ? 44 : a < 30 || a > 150 ? 14 : a < 60 || a > 120 ? 17 : 32; path(g, [[cx + c * from * k, cy - s * from * k], [cx + c * 420 * k, cy - s * 420 * k]]); g.stroke(); }
    }
    const side = .95 * k, X = (km) => cx + km * side, Y = (km) => cy - reach(km) * k;
    /* the room we want around the boat */
    if (o.safe) { g.strokeStyle = o.clear ? "#03f804" : "#fcfc04"; g.lineWidth = 1.6 * k; g.setLineDash([4 * k, 3 * k]); oval(g, cx, Y(0), o.safe * side, o.safe * side * .8); g.stroke(); g.setLineDash([]); }
    if (o.rock) {
      const { off, km, pass, size, spin } = o.rock, x = o.done ? pass : off, y = Y(km);
      if (!o.done || km > -200) {
        g.strokeStyle = "#07fcf9"; g.lineWidth = 1.6 * k; g.setLineDash([5 * k, 4 * k]);
        path(g, [[X(o.done ? mix(pass, off, clamp(km / o.from)) : off), y], [X(pass), Y(0)]]); if (km > 0) g.stroke(); g.setLineDash([]);
        if (km > 0) { g.beginPath(); const px = X(pass), py = Y(0), s = 5 * k; g.moveTo(px - s, py - s); g.lineTo(px + s, py + s); g.moveTo(px + s, py - s); g.lineTo(px - s, py + s); g.lineWidth = 2 * k; g.stroke(); }
        const rx = X(o.done ? mix(pass, off, clamp(km / o.from)) : off), r = random(Math.round(size * 1000)), s = size * k * mix(1.25, .8, clamp(km / 960));
        if (o.trail) { g.strokeStyle = "#8a8f92"; g.lineWidth = 1.4 * k; path(g, [[rx, y - s], [rx + (off - pass) * .1 * k, y - s - 26 * k]]); g.stroke(); }
        path(g, Array.from({ length: 9 }, (_, i) => { const a = i * TAU / 9 + spin + o.t * .4, d = s * (.75 + r() * .45); return [rx + Math.cos(a) * d, y + Math.sin(a) * d]; }), true);
        g.fillStyle = "#6e6258"; g.fill(); g.strokeStyle = "#e8dcc8"; g.lineWidth = 1.6 * k; g.stroke();
      }
    }
    boat(g, cx, cy, k, (o.turn || 0) * Math.PI / 180);
  }
  /* The Sparrow from above: a stubby hull with two round tanks and three rows of parcels. */
  function boat(g, x, y, k, a) {
    g.save(); g.translate(x, y + 16 * k); g.rotate(a * 2); g.scale(k, k); g.lineJoin = "round";
    g.fillStyle = "#051818"; g.strokeStyle = "#07d8d4"; g.lineWidth = 1.3;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 9.5, 8, 4.5, 13, 0, 0, TAU); g.fill(); g.stroke(); }
    g.strokeStyle = "#f2f2fc"; g.beginPath(); g.moveTo(-6.5, 24); g.lineTo(-7.5, -8); g.quadraticCurveTo(-6, -24, 0, -28); g.quadraticCurveTo(6, -24, 7.5, -8); g.lineTo(6.5, 24); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#07a8a4"; for (let j = 0; j < 4; j++) for (const s of [-1, 1]) g.fillRect(s * 2.9 - 2, -8 + j * 7.4, 4, 5.4);
    g.fillStyle = "#fb2303"; g.beginPath(); g.moveTo(-3, -21); g.quadraticCurveTo(0, -29, 3, -21); g.closePath(); g.fill();
    g.restore();
  }

  /* ---------- S4: the ground, in dots ---------- */
  function relief(g, w, h, o) {
    const G = o.ground, N = 58, M = 40, sky = g.createLinearGradient(0, 0, 0, h * .55);
    sky.addColorStop(0, "#58f4d8"); sky.addColorStop(1, "#3cd0b4"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const at = (x, y) => { const far = 1 - (y + 1.2) / 10.4, d = 1 + far * 2.1, z = G.height(x, y); return [w * (.5 + (x - 5.5 + o.sway) / 11 * 1.36 / d ** .72), h * (.2 + .84 / d ** 1.35 - z * .24 / d ** .8 - .06)]; };
    let last = [];
    for (let j = 0; j <= M; j++) {
      const y = -1 + j / M * 9.4, row = Array.from({ length: N + 1 }, (_, i) => { const x = -1.6 + i / N * 14.2, [px, py] = at(x, y); return [px, py]; });
      path(g, [...row, [w * 1.2, h * 1.2], [-w * .2, h * 1.2]], true);
      const f = j / M; g.fillStyle = `rgb(${Math.round(mix(28, 6, f))},${Math.round(mix(150, 58, f))},${Math.round(mix(128, 56, f))})`; g.fill();
      for (const [i, [px, py]] of row.entries()) {
        const lift = last[i] ? clamp(.5 + (last[i][1] - py + h * .012) * 22 / h) : .5, s = w / 230 * mix(.8, 1.7, f);
        g.fillStyle = `rgba(${Math.round(mix(60, 190, lift))},${Math.round(mix(190, 255, lift))},${Math.round(mix(140, 200, lift))},${mix(.35, 1, lift)})`;
        g.fillRect(px - s / 2, py - s / 2, s, s);
      }
      last = row;
      if (o.pick && Math.floor(y + .5) !== Math.floor(y + .5 + 9.4 / M) && Math.floor(y + .5) === o.pick.j) {
        const { i, j: r } = o.pick, e = .5, c = []; for (const [a, b] of [[-e, -e], [0, -e], [e, -e], [e, 0], [e, e], [0, e], [-e, e], [-e, 0]]) c.push(at(i + a, r + b));
        path(g, c, true); g.fillStyle = o.good ? "rgba(3,248,4,.32)" : "rgba(252,252,4,.26)"; g.fill(); g.strokeStyle = o.good ? "#b8ffb0" : "#fcfc84"; g.lineWidth = w / 110; g.stroke();
        const [mx, my] = at(i, r); path(g, [[mx, my], [mx, my - h * .13]]); g.stroke(); path(g, [[mx - w * .018, my - h * .165], [mx + w * .018, my - h * .165], [mx, my - h * .13]], true); g.fillStyle = g.strokeStyle; g.fill();
      }
    }
  }
  /** The cell of the ground nearest to a point of the picture. */
  function cell(w, h, G, x, y, cols, rows) {
    let best = null;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const far = 1 - (j + 1.2) / 10.4, d = 1 + far * 2.1, px = w * (.5 + (i - 5.5) / 11 * 1.36 / d ** .72), py = h * (.14 + .84 / d ** 1.35 - G.height(i, j) * .24 / d ** .8), e = (px - x) ** 2 + (py - y) ** 2; if (!best || e < best.e) best = { i, j, e }; }
    return best;
  }

  /* ---------- S4: parcels over a planet of amber wire ---------- */
  const PADS = [[.29, .77], [.4, .69], [.5, .8], [.6, .7], [.71, .78], [.5, .64]];
  function drop(g, w, h, o) {
    const k = w / 488, cx = w * .502, R = 355 * k, cy = h * .508 + R;   // arc of the studio's picture: top at 203, radius 355
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    g.save(); oval(g, cx, cy, R); g.fillStyle = "#522a00"; g.fill(); g.clip();
    g.strokeStyle = "#8c5c04"; g.lineWidth = 1.2 * k;
    /* a globe with its pole a little behind the edge: meridians that turn, and circles that follow the horizon */
    const at = (b, a) => { const x = Math.sin(b) * Math.sin(a), y = Math.cos(b), z = Math.sin(b) * Math.cos(a), t = .3; return [cx + R * x, cy - R * (y * Math.cos(t) + z * Math.sin(t)), z * Math.cos(t) - y * Math.sin(t) > 0]; };
    const line = (pts) => { let on = false; g.beginPath(); for (const [x, y, front] of pts) { if (front) on ? g.lineTo(x, y) : g.moveTo(x, y); on = front; } g.stroke(); };
    if (o.grid) {
      for (let i = 0; i < 48; i++) { g.globalAlpha = i % 2 ? .4 : 1; line(Array.from({ length: 40 }, (_, n) => at(.02 + n * .035, (i + o.turn * 2 % 2) * TAU / 48))); }
      for (let i = 1; i < 28; i++) { g.globalAlpha = i % 2 ? .4 : 1; line(Array.from({ length: 73 }, (_, n) => at(i * .05, n * TAU / 72))); }
    }
    g.globalAlpha = 1; g.restore();
    g.strokeStyle = "#a87010"; g.lineWidth = 1.8 * k; oval(g, cx, cy, R); g.stroke();
    o.parcels.forEach((p, i) => {
      if (p.f <= 0) return;
      const [tx, ty] = PADS[i], f = clamp(p.f), sx = [.1, .32, .6, .9, .84, .2][i], swing = Math.sin(f * 5 + i) * .05 * (1 - f), x = w * (mix(sx, tx, f ** .8) + swing), y = h * mix(-.05, ty, f ** 1.15), s = mix(1, .1, f ** .6), W = 68 * s * k, H = 25 * s * k * mix(1, 1.25, f);
      const lost = p.lost && f >= 1;
      g.strokeStyle = lost ? "#fb2303" : "#06b21a"; g.lineWidth = 1.9 * k; g.beginPath(); g.roundRect(x - W / 2, y - H / 2, W, H, Math.min(W, H) * .42); g.stroke();
      if (f >= 1) { g.fillStyle = g.strokeStyle; g.fill(); g.beginPath(); g.ellipse(x, y, 9 * k, 5 * k, 0, 0, TAU); g.stroke(); if (o.names) { g.font = `${8 * k}px "Reckoning Plain", sans-serif`; g.textAlign = "center"; g.fillStyle = "#dede00"; g.fillText(p.name, x, y + 15 * k); } }
    });
  }

  /* ---------- S5: the chart of the news ---------- */
  function chart(g, w, h, o) {
    const k = Math.min(w / 500, h / 375), cx = w * .53, cy = h * .52;
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h); heaven(g, w, h, 21, 420, "#d8dcf0", k);
    g.save(); g.translate(cx, cy); g.rotate(.03); g.scale(1, .3);
    /* the dust around the Sun, seen from the side */
    for (const [r, c] of [[235, "rgba(24,44,64,.55)"], [165, "rgba(74,66,38,.6)"], [100, "rgba(120,92,56,.55)"], [46, "rgba(220,176,120,.8)"]]) { const f = g.createRadialGradient(0, 0, 0, 0, 0, r * k); f.addColorStop(0, c); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; oval(g, 0, 0, r * k); g.fill(); }
    const r = random(4); for (let i = 0; i < 900; i++) { const a = r() * TAU, d = (r() ** .7) * 170, arm = .5 + .5 * Math.sin(a * 2 - d * .05); g.fillStyle = `rgba(${200 + r() * 55 | 0},${170 + r() * 50 | 0},${130 + r() * 60 | 0},${.12 + arm * .4 * r()})`; const s = (r() > .95 ? 2.4 : 1.3) * k; g.fillRect(Math.cos(a) * d * k, Math.sin(a) * d * k, s, s * 3); }
    g.restore();
    const f = g.createRadialGradient(cx, cy, 0, cx, cy, 13 * k); f.addColorStop(0, "#fffbe8"); f.addColorStop(.4, "rgba(255,226,170,.8)"); f.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = f; oval(g, cx, cy, 13 * k); g.fill();
    const hx = w * .206, hy = h * .555; g.fillStyle = "#cfe4ff"; oval(g, hx, hy, 3 * k); g.fill(); g.strokeStyle = "#16c0b4"; g.lineWidth = 2 * k; oval(g, hx, hy, 19 * k); g.stroke();
    g.strokeStyle = g.fillStyle = "#fff"; path(g, [[hx + 22 * k, hy + 38 * k], [hx + 13 * k, hy + 24 * k]]); g.stroke(); path(g, [[hx + 9 * k, hy + 17 * k], [hx + 18 * k, hy + 23 * k], [hx + 10 * k, hy + 28 * k]], true); g.fill();
    if (o.id) { const px = w * .736, py = h * .507, s = 34 * k; g.imageSmoothingEnabled = false; g.drawImage(planet(o.id, 40), px - s / 2, py - s / 2, s, s); g.strokeStyle = "#b7a6e8"; g.lineWidth = 1.6 * k; oval(g, px, py, 19 * k); g.stroke(); }
  }

  return { LOOKS, FACES, FILM, film, project, plot, weigh, grids, drive, gauge, scope, relief, cell, drop, chart, planet, mix, clamp, smooth };
})();
if (typeof module !== "undefined") module.exports = PAINT;
