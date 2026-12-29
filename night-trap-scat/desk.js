"use strict";
/* The console: a tube on a desk in a dark cellar, and the strip under it. Every place is measured on frames of 1280 x 720;
   the narrow page has the same parts, one below the other. Letters are drawn as fourteen segments. */
(function (root) {
  const P = root.PARTY, I = root.PICTURES, { box, poly, oval, line, round, down, across, glow, rnd, clamp } = I;
  const GREEN = "#18f860", PALE = "#f4f47c", LETTER = "#30f890", RED = "#f80828", BLACK = "#030303";

  /* ---- letters ---- */
  /* a top, b c right, d bottom, e f left, g h middle, i down from the top left, j top middle, k down from the top right, l to the bottom left, m bottom middle, n to the bottom right */
  const SEG = { 0: "abcdef", 1: "bc", 2: "abdegh", 3: "abcdgh", 4: "bcfgh", 5: "acdfgh", 6: "acdefgh", 7: "abc", 8: "abcdefgh", 9: "abcdfgh", A: "abcefgh", B: "abcdefgh", C: "adef", D: "abcdef", E: "adefgh", F: "aefgh", G: "acdefh", H: "bcefgh", I: "bc", J: "bcde", K: "efgkn", L: "def", M: "abcefj", N: "abcef", O: "abcdef", P: "abefgh", Q: "abcdefn", R: "abefghn", S: "acdfgh", T: "ajm", U: "bcdef", V: "efkl", W: "bcdefm", X: "ikln", Y: "bcdfgh", Z: "akld", "-": "gh", "?": "abhm", "'": "j", "’": "j", "+": "ghjm", ">": "il" };
  function glyph(g, c, x, y, w, h) {
    const t = Math.max(1.1, h * .105), s = SEG[c]; if (c === ":") { box(g, x - t * .1, y + h * .24, t * 1.25, t * 1.25, g.fillStyle); box(g, x - t * .1, y + h * .7, t * 1.25, t * 1.25, g.fillStyle); return; } if (c === ".") { g.fillRect(x, y + h - t, t, t); return; } if (!s) return;
    const e = t * .5, q = t * .3, m = y + h / 2, X = x + w, Y = y + h, bar = (...p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }; g.beginPath();
    for (const k of s) ({
      a: () => bar(x + q, y, X - q, y, X - t - q, y + t, x + t + q, y + t), d: () => bar(x + q, Y, X - q, Y, X - t - q, Y - t, x + t + q, Y - t),
      f: () => bar(x, y + q, x + t, y + t + q, x + t, m - e - q, x + e, m - q, x, m - e), b: () => bar(X, y + q, X - t, y + t + q, X - t, m - e - q, X - e, m - q, X, m - e), e: () => bar(x, Y - q, x + t, Y - t - q, x + t, m + e + q, x + e, m + q, x, m + e), c: () => bar(X, Y - q, X - t, Y - t - q, X - t, m + e + q, X - e, m + q, X, m + e),
      g: () => bar(x + e + q, m, x + t + q, m - e, x + w / 2, m - e, x + w / 2, m + e, x + t + q, m + e), h: () => bar(X - e - q, m, X - t - q, m - e, x + w / 2, m - e, x + w / 2, m + e, X - t - q, m + e),
      j: () => bar(x + w / 2 - e, y + t + q, x + w / 2 + e, y + t + q, x + w / 2 + e, m - e, x + w / 2 - e, m - e), m: () => bar(x + w / 2 - e, Y - t * (s === "ajm" ? 0 : 1), x + w / 2 + e, Y - t * (s === "ajm" ? 0 : 1), x + w / 2 + e, m + (s === "ajm" ? -e : e), x + w / 2 - e, m + (s === "ajm" ? -e : e)),
      i: () => bar(x, y + t, x + t, y + t * .6, x + w * .62, m, x + w * .38, m), k: () => bar(X, y + t, X - t, y + t * .6, x + w * .38, m, x + w * .62, m), l: () => bar(x, Y - t, x + t, Y - t * .6, x + w * .62, m, x + w * .38, m), n: () => bar(X, Y - t, X - t, Y - t * .6, x + w * .38, m, x + w * .62, m),
    })[k](); g.fill();
  }
  /* h: height of a letter. Words are narrow, the clock is wide, as measured. align 1: x is the right end. */
  const step = (c, h, wide) => c === ":" ? h * .3 : c === "I" || c === "1" ? h * (wide ? .42 : .3) : c === " " ? h * .5 : h * (wide ? .83 : .69), width = (s, h, wide = false) => [...s].reduce((w, c) => w + step(c, h, wide), 0) - h * .16;
  function text(g, s, x, y, h, c, align = 0, blur = 0, wide = false) { const w = h * (wide ? .66 : .53); g.save(); g.fillStyle = c; if (blur) { g.shadowColor = c; g.shadowBlur = blur; } if (align) x -= width(s, h, wide); for (const k of s) { glyph(g, k, k === "I" || k === "1" ? x - w + h * (wide ? .24 : .12) : x, y, w, h); x += step(k, h, wide); } g.restore(); }

  /* ---- places ---- */
  const WIDE = { name: "wide", W: 1280, H: 720, tube: [361, 82, 570, 417], case: [326, 26, 645, 520], bevel: [344, 65, 605, 443], strip: [334, 547, 623, 109], black: [345, 547, 602, 96], knob: [363, 530, 12], rooms: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [360 + (i % 4) * 59.4, 553 + (i >> 2) * 43.5, 55, 40.5]), clock: [607, 561, 28], pill: [649, 617.5, 62, 14], bar: [711.5, 556, 24.35, 50], count: [[725, 818], [879, 940], 622, 14], paper: true, menu: [16, .753, .872, .931] };
  const TALL = { name: "tall", W: 360, H: 470, tube: [11, 11, 338, 247], case: [0, 0, 360, 270], bevel: [5, 5, 350, 259], strip: [0, 270, 360, 200], black: [4, 272, 352, 194], knob: null, rooms: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [8 + (i % 4) * 87, 344 + (i >> 2) * 61, 83, 57]), clock: [12, 281, 27], pill: [51, 326, 62, 12], bar: [128, 281, 24.6, 34], count: [[128, 222], [270, 349], 323, 13], paper: false, menu: [27, .6, .74, .86] };

  /* ---- what stands still ---- */
  function cellar(g) {
    box(g, 0, 0, 1280, 720, "#000"); g.save(); g.filter = "blur(1.3px)";
    /* the wall behind the boiler, with its boards */
    box(g, 124, 92, 202, 440, across(g, 124, 326, "#161714", "#22231f", "#2d2e28")); for (let y = 124; y < 540; y += 29) box(g, 124, y, 202, 2, "#0c0c0b"); poly(g, "#1a0504", 100, 68, 326, 84, 326, 100, 116, 80);
    box(g, 152, 73, 8, 86, "#1d1d1c"); box(g, 241, 86, 8, 80, "#1d1d1c"); poly(g, "#4a3528", 286, 172, 301, 172, 326, 246, 326, 292);
    /* the boiler: a drum with a cap, a pipe and a door */
    box(g, 197, 36, 27, 120, across(g, 197, 224, "#1c1c1b", "#262625", "#0c0c0c")); poly(g, "#1b1b1a", 190, 96, 230, 96, 238, 128, 184, 128); g.fillStyle = across(g, 124, 290, "#121211", "#262624", "#20201e", "#080808"); g.beginPath(); g.moveTo(124, 168); g.quadraticCurveTo(207, 138, 290, 176); g.lineTo(290, 460); g.lineTo(186, 460); g.lineTo(186, 372); g.lineTo(124, 372); g.fill(); g.strokeStyle = "#111"; g.lineWidth = 9; g.beginPath(); g.moveTo(124, 160); g.quadraticCurveTo(207, 138, 290, 176); g.stroke();
    for (let i = 0; i < 26; i++) oval(g, i % 3 ? "#1d1b12aa" : "#33332f", 140 + rnd(i) * 90, 180 + rnd(i * 3) * 190, 2 + rnd(i * 5) * 6, 5 + rnd(i * 7) * 16); round(g, "#1c1c1b", 168, 250, 70, 88, 6); round(g, "#242422", 172, 254, 62, 80, 5); round(g, "#151514", 216, 288, 12, 16, 3);
    poly(g, "#0a0a0a", 180, 458, 292, 454, 292, 484, 276, 484, 276, 548, 262, 548, 262, 502, 230, 548, 180, 548); poly(g, "#4c392c", 276, 502, 276, 548, 232, 548);
    /* an old frame that catches blue light, and a tool box */
    box(g, 0, 376, 133, 102, "#7f8a92"); box(g, 0, 380, 129, 98, across(g, 0, 129, "#33426a", "#27365f", "#3f5684")); box(g, 0, 414, 103, 64, "#050505"); box(g, 0, 422, 61, 56, across(g, 0, 61, "#40332b", "#55453a", "#33271f")); box(g, 133, 372, 52, 116, "#030303"); poly(g, "#090606", 0, 470, 120, 478, 184, 486, 138, 508, 0, 502); line(g, "#4a0a10", 4, 40, 478, 96, 480, 150, 485); poly(g, "#1a1a1b", 0, 500, 138, 510, 138, 534, 0, 542);
    for (const y of [562, 574, 588]) box(g, 0, y, 326, 1.6, "#06060a");
    /* right: a window, the ceiling, the dark cabinet */
    box(g, 973, 186, 15, 216, down(g, 186, 402, "#55574f", "#73756a", "#3d3f38")); for (let y = 200; y < 402; y += 21) box(g, 973, y, 15, 2, "#23241f"); box(g, 1155, 150, 125, 146, across(g, 1155, 1280, "#0d0d0d", "#1d1e1d")); for (let y = 168; y < 296; y += 21) poly(g, "#080808", 1010, y + 14, 1280, y - 10, 1280, y - 8, 1010, y + 16); for (const x of [1212, 1220, 1229]) box(g, x, 160, 3, 134, "#070707"); poly(g, "#190503", 971, 188, 1060, 158, 1130, 158, 1010, 198); poly(g, "#0c0302", 971, 26, 1200, 60, 1280, 120, 1280, 150, 1130, 92, 971, 60);
    poly(g, "#040404", 990, 294, 1140, 280, 1194, 296, 1280, 290, 1280, 548, 990, 548); poly(g, "#021c04", 1000, 294, 1132, 286, 1132, 380, 1000, 380); box(g, 1011, 376, 6, 28, "#3c1016");
    /* two flat boxes with a tape cross; the shapes are ours */
    for (const [x, w] of [[987, 104], [1107, 88]]) { box(g, x, 412, w, 136, "#5a665f"); box(g, x + 5, 417, w - (w > 100 ? 10 : 5), 131, "#0a0c08"); box(g, x + 28, 412, 11, 136, "#687a70"); for (const y of [440, 526]) { box(g, x, y, 50, 24, "#6f8277"); box(g, x + 16, y, 3, 24, "#1c241f"); } } g.restore();
  }
  const words = (g, x, y, w, n, c, seed) => { for (let r = 0; r < n; r++) { let a = x; for (let i = 0; a < x + w - 6; i++) { const l = 5 + rnd(seed + r * 17 + i * 3) * 17; box(g, a, y + r * 11, Math.min(l, x + w - a), 5, c); a += l + 5; } } };
  function papers(g) {
    g.save(); g.beginPath(); g.moveTo(0, 655); g.lineTo(168, 605); g.lineTo(354, 678); g.lineTo(318, 720); g.lineTo(0, 720); g.clip(); box(g, 0, 600, 360, 120, across(g, 0, 330, "#3a3a3a", "#7a7a7a", "#efefef", "#fff")); g.save(); g.transform(-.86, -.36, .58, -.27, 190, 706); words(g, 40, -34, 150, 4, "#1118", 3); g.restore(); poly(g, "#777", 42, 654, 162, 613, 260, 642, 138, 692); poly(g, "#06070c", 50, 654, 162, 617, 250, 642, 138, 688); poly(g, "#141b3c", 130, 627, 164, 618, 196, 642, 150, 636); oval(g, "#1c2a7a", 128, 676, 14, 5); g.strokeStyle = "#b8606a"; g.lineWidth = 7; g.beginPath(); g.ellipse(38, 722, 40, 18, .2, 0, 7); g.stroke(); g.restore();
    /* the middle one: the invitation, upside down for us, with a portrait of the host */
    g.save(); g.beginPath(); g.moveTo(370, 656); g.lineTo(740, 656); g.lineTo(761, 720); g.lineTo(316, 720); g.closePath(); g.clip(); box(g, 300, 650, 470, 80, "#fff"); const s = g.createRadialGradient(745, 650, 8, 745, 650, 116); s.addColorStop(0, "#8cff86"); s.addColorStop(1, "#8cff8600"); g.fillStyle = s; g.fillRect(560, 650, 220, 80); line(g, "#555", 2.4, 446, 661, 616, 663);
    g.beginPath(); g.moveTo(444, 665); g.lineTo(614, 667); g.lineTo(604, 720); g.lineTo(404, 720); g.closePath(); g.clip(); box(g, 400, 660, 220, 60, across(g, 400, 620, "#28406a", "#1c2c33", "#3a5a5c")); g.translate(520, 500); g.scale(1, -1); g.scale(1.5, 1.05); I.person(g, "otis", 0, 0, 1, { ...I.pose("stand", 70, 0), up: -28 }, "", 70, true); g.restore();
    g.save(); g.beginPath(); g.moveTo(1010, 618); g.lineTo(1280, 618); g.lineTo(1280, 720); g.lineTo(1050, 720); g.lineTo(968, 647); g.clip(); const r = g.createLinearGradient(1000, 700, 1180, 630); r.addColorStop(0, "#6f7a70"); r.addColorStop(.5, "#2c382e"); r.addColorStop(1, "#000"); g.fillStyle = r; g.fillRect(960, 610, 320, 110); g.save(); g.transform(.72, .66, -.6, .2, 1046, 630); words(g, 6, -6, 150, 6, "#05070599", 9); g.restore(); poly(g, "#1c201c", 1102, 662, 1206, 660, 1280, 700, 1280, 720, 1176, 720); poly(g, "#0a0808", 1112, 666, 1204, 664, 1280, 706, 1280, 720, 1184, 720); g.restore();
  }
  /* Our own house: eight rooms and a garden, as green lines. */
  const PLAN = [[2, 31, 18, 18], [26, 31, 34, 18], [48, 1, 20, 24], [1, 1, 41, 24], [2, 55, 28, 17], [74, 1, 36, 24], [66, 31, 44, 9], [36, 55, 74, 17]], DOORS = [[20, 38, 6], [36, 49, 7], [42, 12, 6], [18, 25, 7], [14, 49, 7], [68, 14, 6], [60, 34, 6], [52, 55, 9]];
  function plan(g, room, x, y, k, w) { g.save(); g.transform(k, -k * .05, 0, k, x, y); g.lineWidth = w; g.lineJoin = "round"; g.shadowBlur = 6; for (const pass of [0, 1]) PLAN.forEach(([a, b, c, d], i) => { if ((i === room) !== !!pass) return; g.strokeStyle = g.shadowColor = pass ? "#c81408" : "#0a8c06"; g.beginPath(); g.roundRect(a, b, c, d, 1.5); g.stroke(); }); g.shadowBlur = 0; g.fillStyle = "#021a03"; for (const [a, b, l] of DOORS) g.fillRect(a, b - 2, l, 4); g.restore(); }

  function shell(g, L) {
    if (L.paper) cellar(g); else box(g, 0, 0, L.W, L.H, "#000"); const [cx, cy, cw, ch] = L.case, [bx, by, bw, bh] = L.bevel, [tx, ty, tw, th] = L.tube;
    round(g, "#0a0a0a", cx, cy, cw, ch, 3); box(g, cx + 1, cy + 1, cw - 2, ch - 1, down(g, cy, cy + ch, "#141414", "#1f1f1f", "#252525", "#292929", "#2c2c2c")); const s = g.createRadialGradient(cx + cw / 2, cy + ch - 10, 10, cx + cw / 2, cy + ch - 10, cw * .6); s.addColorStop(0, "#ffffff12"); s.addColorStop(1, "#ffffff00"); g.fillStyle = s; g.fillRect(cx, cy, cw, ch); box(g, cx + 1, cy + 1, cw - 2, 1, "#3a3a3a"); for (let i = 0; i < (L.paper ? 2600 : 400); i++) box(g, cx + rnd(i) * cw, cy + rnd(i * 1.7) * ch, 1, 1, i % 2 ? "#ffffff08" : "#00000022");
    /* bevel: four faces that lead down to the glass */
    poly(g, "#2b292c", bx, by, bx + bw, by, tx + tw, ty, tx, ty); poly(g, "#47444a", bx, by, tx, ty, tx, ty + th, bx, by + bh); poly(g, "#36343a", bx + bw, by, tx + tw, ty, tx + tw, ty + th, bx + bw, by + bh); poly(g, "#5a5658", bx, by + bh, bx + bw, by + bh, tx + tw, ty + th, tx, ty + th); box(g, bx, by + bh - 1, bw, 1.4, "#6e6a6c"); line(g, "#0e0e0f", 1, bx, by + bh, bx, by, bx + bw, by); box(g, tx - 1, ty - 1, tw + 2, th + 2, "#0a0a0a");
    if (L.knob) { const [x, y, r] = L.knob; oval(g, "#0a0a0a", x, y, r + 1); const k = g.createRadialGradient(x - 3, y - 5, 1, x, y, r); k.addColorStop(0, "#5a5a5a"); k.addColorStop(.5, "#262626"); k.addColorStop(1, "#101010"); oval(g, k, x, y, r - 1); g.strokeStyle = "#555"; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r - 1, 2.4, 5.6); g.stroke(); }
    const [sx, sy, sw, sh] = L.strip, [kx, ky, kw, kh] = L.black; box(g, sx, sy, sw, sh, "#121212"); box(g, sx, sy + sh - 1, sw, 1, "#242424"); box(g, kx, ky, kw, kh, BLACK); box(g, kx, ky, kw, 5, "#000"); if (L.paper) papers(g);
  }

  const shells = new Map(), still = (L, k) => { const id = L.name + k.toFixed(3); let c = shells.get(id); if (!c) { if (shells.size > 3) shells.clear(); c = document.createElement("canvas"); c.width = Math.ceil(L.W * k); c.height = Math.ceil(L.H * k); const g = c.getContext("2d"); g.scale(k, k); shell(g, L); shells.set(id, c); } return c; };
  const time = (t) => String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(Math.floor(t % 60)).padStart(2, "0"), two = (n) => String(n).padStart(2, "0");
  const second = (G, room) => G.phase === "last" || G.phase === "end" ? 999 : G.phase === "ask" ? 251.9 : G.t;
  const lounge = (G, room) => (G.phase === "last" || G.phase === "end") && room === 3;

  /* The picture of one room, on any place. */
  function view(g, G, V, room, x, y, w, h, k) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / I.W, h / I.H); const party = lounge(G, room), t = party ? P.ASK + (G.phase === "end" ? 6 : V.clock) : second(G, room); I.paint(g, room, V.calm ? Math.floor(t) : t, { k, calm: V.calm, party }); g.restore(); }
  /* Small pictures that are made once: the lines of the glass, words with a dark edge. */
  const made = new Map(), once = (id, w, h, f) => { let c = made.get(id); if (!c) { if (made.size > 5) made.clear(); c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); f(c.getContext("2d")); made.set(id, c); } return c; };
  const lines = (w, h) => once("lines" + w + "/" + h, w, h, (q) => { q.scale(1, h / 417); for (let i = 0; i < 417; i += 2) box(q, 0, i, w, 1, "#00000018"); });
  const dead = (G) => G.hold || G.phase === "wait";

  /* The glass. The canvas is exactly as large as the tube; nothing is painted when nothing on it has changed. */
  function tube(g, G, V, L, k) {
    const still = !dead(G) && !P.snow(G) && !lounge(G, G.room) && I.still(G.room, second(G, G.room)), now = dead(G) ? ["off", G.hold, V.menu].join() : P.snow(G) ? "snow" + (V.calm ? 0 : V.tick) : still ? [still, G.phase, P.lost(G), G.flash < .3 && G.flash].join() : ""; if (now && now === V.glass) return; V.glass = now;
    const s = g.canvas.width / L.tube[2]; g.setTransform(s, 0, 0, s, -L.tube[0] * s, -L.tube[1] * s);
    const [x, y, w, h] = L.tube, [size, ...at] = L.menu;
    const u = h / 417; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (dead(G)) { const c = g.createRadialGradient(x + w * .5, y + h * .47, 0, x + w * .5, y + h * .47, w * .62); c.addColorStop(0, "#353735"); c.addColorStop(.5, "#262726"); c.addColorStop(1, "#181818"); g.fillStyle = c; g.fillRect(x, y, w, h);
      const rows = G.hold ? ["FEED ON HOLD", "CONTINUE", "NEW PARTY"] : ["WALLFLOWER", "BEGIN"], R = x + w * .96, z = size * u; rows.forEach((s, i) => { text(g, s, R, y + h * at[i], z, LETTER, 1, 3); if (i - 1 === V.menu) text(g, ">", R - width(s, z) - z * .7, y + h * at[i], z, LETTER, 1, 3); });
    } else if (P.snow(G)) I.snow(g, x, y, w, h, V.calm ? 0 : V.tick);
    else {
      view(g, G, V, G.room, x, y, w, h, k); const say = (words, c) => { const tag = once(words + s, w * s, 50 * u * s, (q) => { q.scale(s, s); for (let i = 0; i < 3; i++) text(q, words, w * .974, 16 * u, 16.5 * u, "#1a0508", 1, 9 * u * s); text(q, words, w * .974, 16 * u, 16.5 * u, c, 1); }); g.drawImage(tag, x, y, tag.width / s, tag.height / s); }; if (P.lost(G)) say("LINK LOST", RED); if (G.phase === "ask") say("WHERE IS THE CAKE?", PALE);
      const f = G.flash; if (f < .3 && !V.calm) { g.globalAlpha = 1 - f / .3; box(g, x, y, w, h, "#fff"); g.globalAlpha = 1; }
    }
    g.drawImage(lines(g.canvas.width, g.canvas.height), x, y, w, g.canvas.height / s); g.restore();
  }

  /* The strip. Each part is painted again only when it has changed; a new canvas forgets them all. */
  function strip(g, G, V, L) {
    const off = dead(G), lost = P.lost(G), mode = [L.name, off, lost].join(); if (V.mode !== mode) { V.mode = mode; V.parts = {}; const [x, y, w, h] = L.black; box(g, x - 2, y - 2, w + 4, h + 4, BLACK); }
    const part = (id, now, x, y, w, h, f) => { if (V.parts[id] === now) return; V.parts[id] = now; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); box(g, x, y, w, h, BLACK); f(); g.restore(); };
    L.rooms.forEach(([x, y, w, h], i) => { if (off || lost) return part("room" + i, V.calm || off ? 0 : V.tick, x, y, w, h, () => I.snow(g, x, y, w, h, i * 3 + (V.calm || off ? 0 : V.tick))); const c = V.small[i], lit = (V.over ?? G.room) === i; part("room" + i, [c?.version, lit].join(), x, y, w, h, () => { if (c) g.drawImage(c, x, y, w, h); box(g, x, y, w, h, "#00000030"); if (lit) { g.globalAlpha = .55; box(g, x, y, w, h, "#f4f0f4"); g.globalAlpha = 1; } }); });
    const [ma, mb, cy, ch] = L.count, begun = P.begun(G); part("count", begun + "/" + G.kept.size, ma[0] - 3, cy - 3, mb[1] - ma[0] + 6, ch + 6, () => { text(g, "MOMENTS", ma[0], cy, ch, PALE); text(g, two(begun), ma[1], cy, ch, GREEN, 1); text(g, "KEPT", mb[0], cy, ch, PALE); text(g, two(G.kept.size), mb[1], cy, ch, GREEN, 1); }); if (off) return;
    const [tx, ty, th] = L.clock; part("clock", time(G.t), tx - 5, ty - 5, th * 3.46 + 10, th + 9, () => text(g, time(G.t), tx, ty, th, GREEN, 0, 2, true));
    const [px, py, pw, ph] = L.pill, w = Math.round(Math.max(9, pw * G.charge) * 2) / 2, c = G.charge < 1 && G.charge > .92 ? "#c8b808" : "#10c808"; part("pill", w + c, px - pw / 2 - 14, py - ph / 2 - 8, pw + 28, ph + 15, () => { g.shadowColor = c; g.shadowBlur = 7; round(g, c, px - w / 2, py - ph / 2 + 1, w, ph - 3, 5); });
    const [bx, by, bw, bh] = L.bar, col = P.LAMPS[G.filter][1], bar = P.bar(G, V.calm).map((v) => Math.round(Math.min(1, v) * 100) / 100); part("bar", bar + col, bx, by, bw * 9, bh, () => bar.forEach((v, i) => { if (v < .02) return; g.globalAlpha = v; box(g, bx + i * bw, by, bw, bh, col); g.globalAlpha = 1; box(g, bx + i * bw + bw - 1.6, by, 1.6, bh, "#0008"); }));
  }

  /* The desk and the small plan: painted when the room changes, and in eight steps while the flash fades. */
  function desk(g, G, V, L, k) {
    const at = G.phase === "last" || G.phase === "end" ? 3 : dead(G) ? -1 : G.room, fade = V.calm ? 1 : Math.min(1, Math.floor(G.flash * 8) / 8), now = [L.name, k, at, G.hold, L.paper && fade].join(); if (now === V.desk) return; V.desk = now;
    g.drawImage(still(L, k), 0, 0, L.W, L.H); if (!L.paper) return; if (G.hold) { I.snow(g, 1003, 291, 128, 88, 2); g.fillStyle = "#0006"; g.fillRect(1003, 291, 128, 88); } else plan(g, at, 1009, 302, 1, 3.4); if (fade < 1) flare(g, fade);
  }
  function flare(g, fade) { g.save(); g.globalAlpha = .5 * (1 - fade); g.globalCompositeOperation = "screen"; const s = g.createRadialGradient(640, 690, 20, 640, 690, 620); s.addColorStop(0, "#60ff50"); s.addColorStop(1, "#00200000"); g.fillStyle = s; g.beginPath(); g.rect(0, 656, 1280, 64); g.rect(0, 0, 326, 656); g.rect(971, 0, 309, 656); g.fill(); g.restore(); }
  root.DESK = { WIDE, TALL, desk, tube, strip, shell: still, view, text, width, time, two, GREEN, PALE, plan };
})(globalThis);
