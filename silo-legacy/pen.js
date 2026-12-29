// The drawing kit of MARGINALIA: light, glass, thin lines, circles with letters, paper, book covers.
// Everything is measured in points of the picture, 1250 x 850.
"use strict";
(function () {
  const C = { cream: "#ecdcc0", white: "#f3e8d6", gold: "#e8aa00", bright: "#f2c21a", book: "#d4a05a", line: "#b8783c", amber: "#a46820", ink: "#2a1a0c", dark: "#1a1310", list: "#f0cf9e", dim: "#745c48", lamp: "255,200,92", grey: "#b7aca1" };
  let g = null, unit = 1; // the canvas in use, and device pixels in one point
  const P = { C, get g() { return g; }, get unit() { return unit; }, use(context, scale) { const old = [g, unit]; g = context; unit = scale; return old; } };

  P.canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  /* Letters. o: weight, italic, spacing, align, face, alpha, glow, turn (quarter turns), blur */
  P.text = (s, x, y, size, color, o = {}) => {
    g.save(); g.translate(x, y); if (o.turn) g.rotate(o.turn * Math.PI / 2); if (o.tilt) g.rotate(o.tilt);
    g.font = `${o.italic ? "italic " : ""}${o.weight ?? 500} ${size}px "${o.face ?? "Slate Mono"}", monospace`; g.letterSpacing = `${o.spacing ?? 0}px`; g.textAlign = o.align ?? "left"; g.textBaseline = "alphabetic"; g.globalAlpha *= o.alpha ?? 1; g.fillStyle = color;
    if (o.blur) { g.shadowColor = color; g.shadowBlur = o.blur * 2 * unit; g.shadowOffsetX = 4000; g.translate(o.turn ? 0 : -4000 / unit, 0); } else if (o.glow) { g.shadowColor = `rgba(${C.lamp},.9)`; g.shadowBlur = o.glow * unit; }
    g.fillText(s, 0, size * .33); g.restore();
  };
  P.wide = (size, spacing = 0) => size * .6 + spacing; // width of one letter: both faces are .6, the slip .612

  /* Light: a soft round or oval spot added to the picture. */
  P.glow = (x, y, rx, ry, color, alpha) => {
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.globalCompositeOperation = "screen"; g.globalAlpha *= alpha;
    const f = g.createRadialGradient(0, 0, 0, 0, 0, rx); f.addColorStop(0, `rgba(${color},1)`); f.addColorStop(.35, `rgba(${color},.55)`); f.addColorStop(.7, `rgba(${color},.14)`); f.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = f; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
  };

  /* A shape out of focus: only its shadow falls inside the picture. */
  P.trace = (points) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  P.soft = (points, color, blur, alpha = 1) => {
    g.save(); g.globalAlpha *= alpha; g.fillStyle = color;
    if (blur * unit < .4) { P.trace(points); g.fill(); } else { g.shadowColor = color; g.shadowBlur = blur * 2 * unit; g.shadowOffsetX = 6000; P.trace(points.map(([x, y]) => [x - 6000 / unit, y])); g.fill(); }
    g.restore();
  };
  P.box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  /* A thin line with round corners, and dots on it. */
  P.path = (points, r = 14) => { g.beginPath(); g.moveTo(...points[0]); for (let i = 1; i < points.length - 1; i++) { const [x, y] = points[i], [a, b] = points[i - 1], [c, d] = points[i + 1]; g.arcTo(x, y, c, d, Math.min(r, Math.hypot(x - a, y - b) * (i > 1 ? .5 : 1), Math.hypot(c - x, d - y) * (i < points.length - 2 ? .5 : 1))); } g.lineTo(...points.at(-1)); };
  P.wire = (points, r, color = C.line, width = .9, alpha = 1) => { g.save(); g.globalAlpha *= alpha; P.path(points, r); g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.restore(); };
  P.dot = (x, y, color = "#e9e4dc", r = 1.7) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  P.dots = (list, color, r) => { for (const [x, y] of list) P.dot(x, y, color, r); };
  P.node = (x, y, core = C.white, ringColor = C.white, r = 6) => { P.glow(x, y, r * 3, r * 3, C.lamp, .28); g.strokeStyle = ringColor; g.lineWidth = r * .22; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); P.dot(x, y, core, r * .45); };

  /* A circle with a letter or a number: open, cream, gold or amber. */
  const DISC = { open: ["rgba(16,11,8,.55)", C.cream, C.white], ring: ["rgba(16,11,8,.55)", C.gold, C.white], cream: ["#eddcc2", null, "#8a5a24"], black: ["#eddcc2", null, "#1a120c"], gold: [C.gold, null, "#3a2606"], bright: [C.bright, null, "#7a5205"], amber: ["#a4622a", C.cream, C.cream], none: ["rgba(16,11,8,.35)", "#8d6a46", C.dim] };
  P.disc = (s, x, y, r, kind, size = r * 1.12, glow = 0) => {
    const [fill, edge, ink] = DISC[kind]; if (glow) P.glow(x, y, r * 3.2, r * 3.2, C.lamp, glow);
    g.beginPath(); g.arc(x, y, r - (edge ? .6 : 0), 0, 7); g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = Math.max(1, r * .12); g.stroke(); }
    if (s !== "") P.text(s, x, y, size, ink, { align: "center", weight: 700 });
  };

  /* The label that goes from cream to gold, and its small badge. */
  P.pill = (x, y, w, h, s, badge, o = {}) => {
    if (o.glow !== 0) P.glow(x + w * .3, y + h / 2, w * .55, o.halo ?? 26, C.lamp, o.glow ?? .75);
    const f = g.createLinearGradient(x, 0, x + w, 0); f.addColorStop(0, "#f8f0e2"); f.addColorStop(.35, "#f0dcae"); f.addColorStop(.72, "#dba24e"); f.addColorStop(1, o.end ?? "#a86a34"); g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    P.text(s, x + 4, y + h / 2, o.size ?? 7.2, o.ink ?? "#8a5a26", { weight: 700, spacing: o.spacing ?? .12 });
    if (badge) { const [bx, bw, t] = badge; g.fillStyle = o.badge ?? C.bright; g.beginPath(); g.roundRect(bx, y - .3, bw, h + .6, h / 2); g.fill(); P.text(t, bx + bw / 2, y + h / 2, o.size ?? 7.2, "#6a4406", { weight: 700, align: "center", spacing: .3 }); }
  };

  /* Layers that stay the same are kept as pictures, only as large as the part that is seen. */
  const kept = new Map(); P.seen = null; P.made = 0;
  P.layer = (key, x, y, w, h, draw, moved = false) => {
    if (P.seen && !moved) { const [a, b, c, d] = P.seen, r = Math.min(x + w, a + c), l = Math.min(y + h, b + d); x = Math.max(x, a); y = Math.max(y, b); w = r - x; h = l - y; if (w <= 0 || h <= 0) return; key += ` ${x} ${y}`; }
    const scale = unit; let k = kept.get(key);
    if (!k || k.scale !== scale) { const c = P.canvas(w * scale, h * scale), old = P.use(c.getContext("2d"), scale); g.scale(scale, scale); g.translate(-x, -y); draw(); P.use(...old); k = { c, scale }; P.made++; }
    kept.delete(key); kept.set(key, k); if (kept.size > 48) kept.delete(kept.keys().next().value); // the one that was not used for the longest time goes
    g.drawImage(k.c, x, y, k.c.width / scale, k.c.height / scale);
  };
  P.forget = () => kept.clear();

  /* Value noise, the same on every visit. */
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), t = hash(X, Y, s), w = hash(X, Y + 1, s); return (t + (hash(X + 1, Y, s) - t) * a) * (1 - b) + (w + (hash(X + 1, Y + 1, s) - w) * a) * b; };
  P.hash = hash; P.noise = noise;

  /* Old paper: light in the middle, burnt at the edges, with small stains in clouds. Made once, 420 x 600. */
  let sheet = null;
  P.paper = (x, y, w, h) => {
    if (!sheet) {
      const W = 420, H = 600; sheet = P.canvas(W, H); const q = sheet.getContext("2d"), d = q.createImageData(W, H);
      for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) {
        const cloud = noise(i / 90, j / 90, 1) * .6 + noise(i / 34, j / 34, 2) * .4, fine = noise(i / 2.2, j / 1.6, 3), edge = Math.min(i / 95, j / 150, (W - i) / 70, (H - j) / 85, 1), out = Math.max(0, 1 - edge - (cloud - .5) * .5) * (edge < 1 ? 1 : .25);
        const spots = noise(i / 60, j / 60, 7) * noise(i / 16, j / 16, 8), speck = spots > .5 ? Math.max(0, noise(i / 1.7, j / 1.7, 9) - .56) * (spots - .5) * 8 : 0, lone = hash(i >> 1, j >> 1, 11) > .9994 ? .55 : 0;
        const shade = 1 - (fine - .5) * .07 - lone; const o = Math.min(1, out * out * .6 + out * .3);
        [[233, 30, 5, 160], [216, 68, 14, 92], [187, 100, 34, 38]].forEach(([light, burnt, dim, stain], n) => { const v = (light - burnt * o - dim * cloud) * shade; d.data[k + n] = v + (stain - v) * Math.min(.75, speck * 2.6); }); d.data[k + 3] = 255;
      }
      q.putImageData(d, 0, 0);
    }
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 3); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(sheet, x, y, w, h); g.restore();
  };

  /* Running text in even lines. {x} marks a letter; its place is given back. */
  P.lines = (text, columns) => { const out = [[]]; let n = 0; for (const word of text.split(" ")) { const l = word.replace(/[{}]/g, "").length; if (n + l > columns && n) { out.push([]); n = 0; } out.at(-1).push(word); n += l + 1; } return out; };
  P.paragraph = (text, x, y, width, size, lead, color, o = {}) => {
    const step = P.wide(size), rows = P.lines(text, Math.floor((width + .01) / step)), marks = [];
    rows.forEach((words, r) => {
      const letters = words.reduce((n, w) => n + w.replace(/[{}]/g, "").length, 0), gap = r < rows.length - 1 && words.length > 1 ? (width - letters * step) / (words.length - 1) : step; let at = x;
      words.forEach((word, n) => { const m = word.indexOf("{"), plain = word.replace(/[{}]/g, ""), cut = o.skip && !r && !n ? 1 : 0; P.text(plain.slice(cut), at + cut * step, y + r * lead, size, color, o); if (m >= 0) marks.push([at + (m + .5) * step, y + r * lead]); at += plain.length * step + gap; });
    });
    return { y: y + rows.length * lead, marks };
  };

  /* Small line drawings for the covers, in a square of 2 x 2 around 0. */
  const arc = (x, y, r, a = 0, b = 7) => { g.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); g.arc(x, y, r, a, b); }, poly = (...p) => p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  const MOTIF = {
    braid() { for (const s of [1, -1]) { g.moveTo(-.9, .35 * s); for (let i = 0; i < 6; i++) { const x = -.9 + i * .3, d = i % 2 ? s : -s; g.bezierCurveTo(x + .15, -.35 * d * -1, x + .15, .35 * d, x + .3, .35 * d); } } },
    count() { for (let r = 0; r < 3; r++) for (let i = 0; i <= r; i++) arc((i - r / 2) * .62, -.6 + r * .58, .2); },
    mirror() { poly([-.6, -.12], [0, -.95], [.6, -.12], [-.6, -.12]); poly([-.6, .12], [0, .95], [.6, .12], [-.6, .12]); poly([-1, 0], [1, 0]); },
    drop() { g.moveTo(0, -.95); g.bezierCurveTo(.2, -.35, .6, 0, .6, .38); g.arc(0, .38, .6, 0, Math.PI); g.bezierCurveTo(-.6, 0, -.2, -.35, 0, -.95); arc(0, .38, .3, .3, 1.5); },
    waves() { for (const y of [-.5, 0, .5]) { g.moveTo(-1, y); for (let i = 0; i < 4; i++) g.quadraticCurveTo(-.75 + i * .5, y + (i % 2 ? .4 : -.4), -.5 + i * .5, y); } },
    bowl() { arc(0, -.05, .85, 0, Math.PI); g.closePath(); poly([-.35, .92], [.35, .92]); for (const x of [-.35, 0, .35]) { g.moveTo(x, -.3); g.quadraticCurveTo(x + .16, -.5, x, -.65); g.quadraticCurveTo(x - .16, -.8, x, -.98); } },
    rain() { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = -.7 + i * .45 + (r % 2) * .2, y = -.8 + r * .6; poly([x, y], [x - .14, y + .38]); } },
    bell() { g.moveTo(-.75, .55); g.quadraticCurveTo(-.45, .3, -.45, -.2); g.bezierCurveTo(-.45, -.95, .45, -.95, .45, -.2); g.quadraticCurveTo(.45, .3, .75, .55); g.closePath(); arc(0, .72, .16); },
    moth() { for (const s of [-1, 1]) { g.moveTo(0, -.2); g.bezierCurveTo(.5 * s, -.95, 1.1 * s, -.7, .9 * s, -.1); g.quadraticCurveTo(.6 * s, .15, .1 * s, .1); g.moveTo(.1 * s, .1); g.quadraticCurveTo(.8 * s, .3, .45 * s, .8); g.quadraticCurveTo(.15 * s, .7, 0, .3); poly([0, -.35], [.25 * s, -.8]); } poly([0, -.35], [0, .5]); },
    map() { poly([-.9, -.6], [-.3, -.8], [.3, -.6], [.9, -.8], [.9, .6], [.3, .8], [-.3, .6], [-.9, .8], [-.9, -.6]); poly([-.3, -.8], [-.3, .6]); poly([.3, -.6], [.3, .8]); },
    letter() { poly([-.9, -.6], [.9, -.6], [.9, .6], [-.9, .6], [-.9, -.6], [0, .1], [.9, -.6]); },
    wheat() { poly([0, 1], [0, -.7]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const y = -.75 + i * .36; g.moveTo(0, y + .3); g.quadraticCurveTo(.42 * s, y + .2, .4 * s, y - .15); g.quadraticCurveTo(.05 * s, y - .02, 0, y + .3); } },
  };
  P.motif = (name, x, y, size, color, width) => { g.save(); g.translate(x, y); g.scale(size, size); g.beginPath(); MOTIF[name](); g.strokeStyle = color; g.lineWidth = width / size; g.lineJoin = "round"; g.stroke(); g.restore(); };

  /* A book, seen from the front: spine, cover with its frame, title, pages below. tone: gold, copper or grey. */
  P.cover = (b, x, y, w, h, tone, o = {}) => {
    const k = w / 120, line = tone === "grey" ? "rgba(40,30,24,.62)" : tone === "gold" ? "#8a4f1a" : "#6e3a14", f = g.createLinearGradient(x, y, x + w * .35, y + h);
    const [a, m, z] = tone === "grey" ? ["rgba(178,164,150,.62)", "rgba(148,132,119,.5)", "rgba(116,101,90,.42)"] : tone === "gold" ? ["#f7dc92", "#e5b566", "#b8713a"] : ["#ecbb74", "#d8995a", "#b27243"];
    f.addColorStop(0, a); f.addColorStop(.45, m); f.addColorStop(1, z);
    g.save(); g.fillStyle = tone === "grey" ? "rgba(178,164,150,.4)" : "#dba15c"; g.beginPath(); g.moveTo(x + 2 * k, y + h + 1.5 * k); g.lineTo(x + w - 3 * k, y + h + 1.5 * k); g.lineTo(x + w - 4 * k, y + h + 12 * k); g.lineTo(x + 6 * k, y + h + 12 * k); g.fill(); g.fillStyle = tone === "grey" ? "rgba(30,22,18,.5)" : "#5c2f12"; g.fillRect(x + 2 * k, y + h, w - 5 * k, 2.2 * k); g.fillRect(x + 6 * k, y + h + 9.5 * k, w - 10 * k, .9 * k);
    const s = g.createLinearGradient(x - 8 * k, 0, x + 1 * k, 0); s.addColorStop(0, tone === "grey" ? "rgba(90,78,70,.7)" : "#7c4420"); s.addColorStop(.5, tone === "grey" ? "rgba(170,156,144,.6)" : "#d99a58"); s.addColorStop(1, tone === "grey" ? "rgba(80,68,60,.7)" : "#7a421c"); g.fillStyle = s; g.fillRect(x - 7.5 * k, y + 2 * k, 8 * k, h - 1 * k); g.fillStyle = line; for (const t of [.05, .12, .47, .52, .9, .95]) g.fillRect(x - 8 * k, y + h * t, 8.5 * k, .9 * k);
    g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, 1.6 * k); g.fill(); g.fillStyle = tone === "grey" ? "rgba(255,240,224,.25)" : "rgba(255,238,190,.75)"; g.fillRect(x, y, w, .9 * k); g.fillStyle = "rgba(60,30,10,.35)"; g.fillRect(x + w - .9 * k, y, .9 * k, h);
    g.strokeStyle = line; g.lineWidth = .8 * k; const rect = (i, r) => { g.beginPath(); g.roundRect(x + i * k, y + i * k * 1.12, w - 2 * i * k, h - 2.24 * i * k, r * k); g.stroke(); }, X = (u) => x + u * k, Y = (v) => y + v * h / 166;
    if (b.frame === 0) { rect(10, 14); rect(18, 11); const n = 11; g.beginPath(); for (let i = 0; i < n; i++) for (const e of [10, 102]) { const t = 34 + i * 9.2; poly([X(e), Y(t)], [X(e + 8), Y(t + 9.2)]); poly([X(e + 8), Y(t)], [X(e), Y(t + 9.2)]); } for (let i = 0; i < 6; i++) for (const e of [12.6, 145]) { const t = 32 + i * 9.4; poly([X(t), Y(e)], [X(t + 4.7), Y(e + 8)], [X(t + 9.4), Y(e)]); } g.stroke(); g.fillStyle = line; for (const u of [6, 110]) for (const v of [7, 155]) g.fillRect(X(u), Y(v), 4 * k, 4 * k); g.beginPath(); g.roundRect(X(28), Y(46), 64 * k, 80 * h / 166, 2 * k); g.stroke(); }
    else if (b.frame === 1) { for (const v of [8, 140]) { g.fillStyle = line; g.globalAlpha = .75; for (let i = 0; i < 7; i++) { g.strokeRect(X(9 + i * 15), Y(v), 12 * k, 12 * k); g.fillRect(X(13 + i * 15), Y(v + 4.3), 4 * k, 4 * k); } g.globalAlpha = 1; } for (const i of [14, 17.5]) { g.beginPath(); g.roundRect(X(i), Y(20 + i), (120 - 2 * i) * k, (126 - 2 * i) * h / 166, 2 * k); g.stroke(); } }
    else { rect(8, 2); rect(11, 2); g.beginPath(); for (const [u, v, s1, s2] of [[11, 12, 1, 1], [109, 12, -1, 1], [11, 154, 1, -1], [109, 154, -1, -1]]) { arc(X(u), Y(v), 15 * k, s1 > 0 ? (s2 > 0 ? 0 : -Math.PI / 2) : s2 > 0 ? Math.PI / 2 : Math.PI, s1 > 0 ? (s2 > 0 ? Math.PI / 2 : 0) : s2 > 0 ? Math.PI : Math.PI * 1.5); } poly([X(30), Y(57)], [X(90), Y(57)]); poly([X(30), Y(118)], [X(90), Y(118)]); g.stroke(); }
    P.motif(b.motif, X(60), Y(b.frame === 0 ? 43 : 58), 13 * k, line, 1.2 * k); const longest = Math.max(...b.title.map((t) => t.length)), size = Math.min(14, 98 / longest / .66) * k; 
    b.title.forEach((t, i) => P.text(t, X(60), Y(82 + i * 14), size, line, { weight: 700, align: "center", spacing: .5 * k })); if (!o.plain) P.motif("mirror", X(60), Y(b.frame === 0 ? 114 : 110), 4.4 * k, line, .9 * k);
    g.restore();
  };
  globalThis.PEN = P;
})();
