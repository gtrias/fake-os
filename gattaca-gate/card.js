"use strict";
/* The registry card and how it comes on: drawn on a canvas, in thousandths of its width.
   Places are measured on the corrected frame of the analyser (clip IwuTa-jy63E, 411 s) and, for the wide one, of the archive monitor (clip NIIZ2P-fiyI, 106 s). */
(function (root) {
  const R = root.RULES, FPS = R.FPS, FACES = {};
  /* x and y of right edges and base lines; cap = height of a capital; the picture of a face is 480 x 660 with the face at 105…375, 80…535 */
  const NARROW = { w: 1000, h: 750, stretch: 1, right: 942, seal: [868, 74, 70, 113], word: [327, 62], name: [475, 33], id: [525, 32], rule: 557, rows: [[594, 23], [630, 23]], score: [95, 684, 24], face: [278, 300, .98] };
  const WIDE = { w: 900, h: 675, stretch: 4 / 3, right: 860, seal: [790, 68, 80, 110], word: [312, 58], name: [418, 30], id: [474, 29], rule: 516, rows: [[550, 21], [580, 21]], score: [58, 621, 20], face: [190, 262, .98] };
  /* ground, light; then the ink of word, small text, seal and its sign; the face goes from low to high */
  const INK = {
    assay: { bg: "#232763", word: "#a2a4e8", ink: "#9496dc", small: "#8486cb", seal: "#a6a7ec", sign: "#17194a", low: [22, 24, 74], high: [166, 168, 226], glow: .10 },
    wand: { bg: "#2f86d6", word: "#dcf4f6", ink: "#cdeaf0", small: "#a9d4ea", seal: "#d6ece4", sign: "#1d3d52", low: [44, 96, 150], high: [218, 226, 158], glow: .05, shade: "#10497e" },
    registry: { bg: "#0824e4", word: "#c8c2e8", ink: "#b4b2ec", small: "#8e98f0", seal: "#b3a08c", sign: "#24101c", low: [6, 20, 150], high: [206, 190, 118], glow: .0, shade: "#04107a", red: "#d03a58", lines: true }
  };
  const CAP = .689; // a capital of the letter, as a part of its size
  const ready = Promise.all([...Object.keys(R.PEOPLE).map(async (k) => { const im = new Image(); im.src = `faces/${k}.webp`; await im.decode(); FACES[k] = im; }), document.fonts.load("40px Strand"), document.fonts.load("bold 40px Strand")]);
  const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }), rgb = (c) => `rgb(${c.map(Math.round)})`;

  /* grey becomes two colours: ground + grey x (light - ground) */
  const tinted = new Map();
  function face(who, theme) {
    const key = who + theme; if (tinted.has(key)) return tinted.get(key);
    const t = INK[theme], c = sheet(480, 660), x = c.getContext("2d"); x.drawImage(FACES[who], 0, 0);
    x.globalCompositeOperation = "multiply"; x.fillStyle = rgb(t.high.map((v, i) => v - t.low[i])); x.fillRect(0, 0, 480, 660);
    x.globalCompositeOperation = "lighter"; x.fillStyle = rgb(t.low); x.fillRect(0, 0, 480, 660);
    x.globalCompositeOperation = "destination-in"; x.drawImage(FACES[who], 0, 0); tinted.set(key, c); return c;
  }
  function text(x, s, at, base, cap, o = {}) {
    x.font = `${o.bold ? "bold " : ""}${cap / CAP}px Strand`; x.letterSpacing = `${(o.space || 0) * cap}px`; x.textAlign = o.left ? "left" : "right"; const to = at + (o.left ? 0 : (o.space || 0) * cap);
    if (o.red) { x.fillStyle = o.red; x.fillText(s, to + 2.2, base + .6); } if (o.shade) { x.fillStyle = o.shade; x.fillText(s, to + 1.6, base + 2.4); } x.fillStyle = o.ink; x.fillText(s, to, base); x.letterSpacing = "0px";
  }
  /* our own mark: a disc over the line, or under it */
  function seal(x, [l, t, w, h], ok, ink) {
    if (ink.shade) { x.fillStyle = ink.shade; x.fillRect(l + 3, t + 4, w, h); } x.fillStyle = ink.seal; x.fillRect(l, t, w, h); x.strokeStyle = x.fillStyle = ink.sign; x.lineWidth = w * .075; const cx = l + w / 2, cy = t + h / 2, r = w * .2;
    x.beginPath(); x.moveTo(l + w * .16, cy); x.lineTo(l + w * .84, cy); x.stroke(); x.beginPath(); x.arc(cx, cy + (ok ? -1 : 1) * r * 1.62, r, 0, 7); ok ? x.stroke() : x.fill();
  }
  const BASES = (seed, n) => { let s = "", v = seed; for (; s.length < n;) { v = (v * 1103515245 + 12345) & 0x7fffffff; s += "ACGT"[(v >> 16) & 3]; } return s; };
  const lines = {};
  function strips(who) { if (lines[who]) return lines[who]; const p = R.PEOPLE[who], seed = who.length * 977 + who.charCodeAt(0) * 31; return lines[who] = [p.traits.map((t, i) => `${t} ${BASES(seed + i * 7, p.ok ? 17 : 6)} `).join("").repeat(4), BASES(seed + 99, 190)]; }
  const score = (p) => `INDEX ${p.index} = ${p.ok ? "ABOVE" : "BELOW"} THE LINE`;

  /* everything that stands still; "run" is how many seconds the two rows of letters have been going */
  const kept = new Map();
  function still(who, theme, wide, size, lettered = false) {
    const key = [who, theme, wide, size.width, lettered].join(); if (kept.has(key)) return kept.get(key);
    const L = wide ? WIDE : NARROW, ink = INK[theme], p = R.PEOPLE[who], c = sheet(size.width, size.height), x = c.getContext("2d"), k = c.height / L.h, o = { shade: ink.shade, red: ink.red };
    x.fillStyle = ink.bg; x.fillRect(0, 0, c.width, c.height); x.setTransform(k * L.stretch, 0, 0, k, 0, 0);
    const f = L.face; x.drawImage(face(who, theme), f[0] - 240 * f[2], f[1] - 300 * f[2] * .98, 480 * f[2], 660 * f[2]);
    seal(x, L.seal, p.ok, ink); let cap = L.word[1]; x.font = `bold ${cap / CAP}px Strand`; text(x, p.ok ? "CLEARED" : "REFUSED", L.right, L.word[0], cap, { ...o, bold: true, ink: ink.word });
    if (p.name) text(x, p.name, L.right, L.name[0], L.name[1], { ...o, ink: ink.ink, space: .03 }); text(x, p.id, L.right, L.id[0], L.id[1], { ...o, ink: ink.ink, space: .03 });
    x.fillStyle = ink.small; x.fillRect(0, L.rule, L.w, 2.6); text(x, score(p), L.score[0], L.score[1], L.score[2], { ...o, red: null, ink: ink.small, left: true, space: .05 }); if (lettered) rows(x, who, theme, wide, 0);
    kept.set(key, c); if (kept.size > 16) kept.delete(kept.keys().next().value); return c;
  }
  /* the first row goes about 10 % of the width in a second, the second row 21 % (measured, 411 s) */
  const SPEED = [100, 215];
  function rows(x, who, theme, wide, run) {
    const L = wide ? WIDE : NARROW, ink = INK[theme], s = strips(who), k = x.canvas.height / L.h; x.save(); x.setTransform(k * L.stretch, 0, 0, k, 0, 0);
    s.forEach((t, i) => text(x, t, -30 - 14 * i - run * SPEED[i], L.rows[i][0], L.rows[i][1], { ink: ink.small, shade: ink.shade, left: true, space: .17 })); x.restore();
  }
  function glass(x, theme) {
    const { width: w, height: h } = x.canvas, g = x.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, w * .68); g.addColorStop(0, "#0000"); g.addColorStop(1, theme === "registry" ? "#00063cb0" : "#00031c50"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (INK[theme].lines) { x.fillStyle = "#00001a26"; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1); }
  }
  function card(x, who, theme, wide, run = 0) { x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.drawImage(still(who, theme, wide, x.canvas), 0, 0); rows(x, who, theme, wide, run); glass(x, theme); }

  /* The card comes on in 48 film frames, 2.0 s (clip 06lJhEc7zIo, 11.14 to 13.10 s), read frame by frame:
     dark, grey bars, one pale frame, 12 green ones, 12 blue ones, 5 still, 14 that roll once, then it stands.
     s: part of the card [from, to, height]; m: one row drawn out over a height [from, to, height]; d: dark band; g: with the shadow of the frame before */
  const A = [["k"], ["k"], ["bars"], ["pale", "s", .55, .2, .3, "m", .4, .5, .5],
    ["g", "ghost", "s", .74, .04, .2, "s", .1, .3, .7], ["g", "m", .14, 0, .3, "s", .28, .28, .3, "s", .86, .55, .1, "m", .9, .65, .35], ["g", "m", .42, 0, .45, "d", .45, .1, "s", .7, .55, .3, "m", .3, .85, .15], ["p", "m", .2, 0, .4, "d", .4, .05, "s", .88, .45, .1, "m", .55, .72, .28],
    ["g", "ghost", "s", .7, 0, .25, "s", .08, .25, .45, "s", .3, .7, .3], ["g", "m", .15, .02, .14, "s", .16, .16, .48, "d", .64, .05, "s", .42, .69, .31], ["g", "ghost", "s", .3, 0, .3, "s", .32, .3, .3, "d", .6, .04, "s", .58, .64, .36], ["g", "s", .55, 0, .14, "s", .32, .14, .32, "d", .46, .07, "s", .56, .53, .16, "m", .2, .69, .31],
    ["p", "d", 0, .1, "m", .33, .1, .3, "d", .4, .06, "s", .55, .46, .3, "d", .8, .1], ["g", "m", .3, 0, .4, "d", .42, .04, "m", .46, .5, .5], ["g", "s", .36, 0, .42, "d", .42, .06, "s", .27, .48, .28, "s", .4, .76, .24], ["g", "s", .3, 0, .22, "s", .34, .22, .2, "s", .1, .42, .52],
    ["b", "ghost", "s", .1, 0, .42, "d", .42, .06, "s", .06, .48, .52], ["b", "d", .1, .06, "s", .5, .3, .2, "d", .5, .05, "s", .74, .55, .2, "d", .85, .05], ["b", "ghost", "s", .7, 0, .22, "s", .74, .2, .2, "s", .7, .5, .25, "s", .74, .75, .25], ["b", "s", .5, 0, .42, "d", .43, .03, "s", .06, .46, .54],
    ["b", "ghost", "s", .1, 0, .44, "d", .44, .04, "s", .1, .48, .52], ["b", "s", .3, 0, .3, "d", .3, .03, "s", .06, .33, .3, "d", .63, .04, "s", .02, .67, .33], ["b", "d", 0, .05, "s", .5, .1, .12, "d", .3, .07, "s", .74, .5, .12, "d", .75, .05], ["b", "d", .08, .05, "s", .74, .3, .2, "d", .5, .05, "s", .72, .55, .2, "d", .85, .08],
    ["b", "ghost", "s", .7, 0, .2, "s", .3, .2, .22, "d", .42, .04, "s", .3, .46, .54], ["b", "s", .36, 0, .44, "d", .44, .04, "s", .12, .48, .52], ["b", "ghost", "s", 0, 0, .4, "d", .4, .04, "s", .02, .44, .56], ["b", "d", .05, .06, "m", .3, .11, .1, "d", .42, .06, "s", .72, .5, .2, "d", .85, .06],
    ...Array(5).fill(["b", "s", 0, 0, 1]), ...[.02, .25, .32, .4, .47, .54, .6, .7, .8, .88, .93, .97, 1.06, 1.09].map((v, i) => ["b", ...(i % 2 ? ["ghost"] : []), "roll", v])];
  const TINT = { g: "#5d8f63", p: "#6a58d0" };
  function arrival(x, n, who, theme, wide) {
    const { width: w, height: h } = x.canvas, f = A[n]; if (!f) return card(x, who, theme, wide); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    if (f[0] === "k") { x.fillStyle = "#20262b"; x.fillRect(0, 0, w, h); return; }
    if (f[0] === "bars") { x.fillStyle = "#2b3035"; x.fillRect(0, 0, w, h); x.fillStyle = "#6a6f76"; x.fillRect(0, h * .04, w, h * .06); x.fillRect(0, h * .27, w, h * .1); x.fillStyle = "#15191d"; for (const y of [.1, .37, .62]) x.fillRect(0, h * y, w, h * .015); return; }
    const src = still(who, theme, wide, x.canvas, true); if (f.includes("ghost")) x.globalAlpha = .62; else { x.fillStyle = INK[theme].bg; x.fillRect(0, 0, w, h); }
    for (let i = 1; i < f.length;) {
      const a = f[i + 1], b = f[i + 2], c = f[i + 3], on = x.globalAlpha;
      if (f[i] === "s") { x.drawImage(src, 0, a * h, w, Math.min(c, 1 - a) * h, 0, b * h, w, Math.min(c, 1 - a) * h); i += 4; }
      else if (f[i] === "m") { x.drawImage(src, 0, a * h, w, 1, 0, b * h, w, c * h); i += 4; }
      else if (f[i] === "d") { x.globalAlpha = .8; x.fillStyle = "#0b0d2a"; x.fillRect(0, a * h, w, b * h); x.globalAlpha = on; i += 3; }
      else if (f[i] === "roll") { x.fillStyle = INK[theme].bg; x.fillRect(0, 0, w, h); for (const d of [a, a - 1.1]) x.drawImage(src, 0, d * h); x.fillStyle = "#0b0d2a"; x.globalAlpha = .7; x.fillRect(0, (a - .07) * h, w, .05 * h); x.globalAlpha = on; i += 2; }
      else i++;
    }
    x.globalAlpha = 1;
    if (TINT[f[0]]) { x.globalCompositeOperation = "color"; x.globalAlpha = .82; x.fillStyle = TINT[f[0]]; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "lighter"; x.globalAlpha = .13; x.fillStyle = f[0] === "g" ? "#4a7a44" : "#3a2a90"; x.fillRect(0, 0, w, h); if (f[0] === "g") { x.fillStyle = "#a8a010"; x.globalAlpha = .3; x.fillRect(w * .23, 0, w * .1, h); if (n % 5 < 3) { x.fillStyle = n % 5 ? "#4a30b0" : "#20609a"; x.globalAlpha = .5; x.fillRect(0, 0, w * .23, h * (n % 2 ? .6 : 1)); } } }
    if (f[0] === "pale") { x.globalCompositeOperation = "difference"; x.fillStyle = "#c8c6dc"; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "color"; x.fillStyle = "#b9b4e0"; x.fillRect(0, 0, w, h); }
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; glass(x, theme);
  }
  /* The search on the big monitor: four frames for each person — card, card that falls, nothing, letters drawn out — then the refused one, one green frame before it (clip NIIZ2P-fiyI, 104.70 to 105.53 s) */
  function search(x, n, who, wide) {
    const { width: w, height: h } = x.canvas, P = R.PASSING, last = P.length * 4; if (n >= 22) return card(x, who, "registry", wide);
    const p = n < last ? P[Math.floor(n / 4)] : who, step = n < last ? n % 4 : [2, 3, 3, 1, 4, 4][n - last]; x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; if (step === 0) return card(x, p, "registry", wide);
    if (step === 4) { x.fillStyle = "#8ff87e"; x.fillRect(0, 0, w, h); if (n > last + 4) card(x, who, "registry", wide); return; }
    x.fillStyle = INK.registry.bg; x.fillRect(0, 0, w, h); const src = still(p, "registry", wide, x.canvas);
    if (step === 1) { x.globalAlpha = n < last ? .5 : .35; x.drawImage(src, 0, h * (n < last ? .42 : 0)); x.drawImage(src, 0, h * (n < last ? .52 : .02)); }
    if (step === 3) { // two rows of letters, drawn out upwards, and the line below them
      const s = strips(p); for (let i = 0; i < 2; i++) { x.save(); x.translate(-20 - n * 7, h * (.35 + .28 * i)); x.scale(1.2, 2.6 - .5 * i); x.font = `${h * .054}px Strand`; x.textAlign = "left"; for (let j = 15; j >= 0; j--) { x.globalAlpha = j ? .15 * (1 - j / 17) : .9; x.fillStyle = j ? "#a4a2ee" : "#b7a9c4"; x.fillText(s[i].slice(0, 60), j * .12, -j * h * (i ? .0065 : .0085)); } x.restore(); }
      x.save(); x.globalAlpha = .4; x.fillStyle = "#8e98f0"; x.font = `${h * .05}px Strand`; x.textAlign = "left"; x.scale(1.2, 1); x.fillText(score(R.PEOPLE[p]), w * .055, h * .8); x.restore();
    }
    x.globalAlpha = 1; glass(x, "registry");
  }
  const say = (k) => { const p = R.PEOPLE[k]; return `The card on the screen: ${p.ok ? "CLEARED. " + p.name : "REFUSED. No name"}, ${p.id}. ${score(p)}.`; };
  root.CARD = { ready, card, arrival, search, say };
})(this);
