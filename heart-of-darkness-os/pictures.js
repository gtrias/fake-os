"use strict";
/* What is drawn in 2D over or into the house: the yellow label, the films, the sky of the flight and the green ball. */
(function (root) {
  const F = root.NEST_FONT;
  const BIG = { sx: 4.5, sy: 3, line: 8.6, gap: 2.4, space: 15, r: 7 }, PILL = { sx: 4, sy: 2.5, line: 4.6, gap: 3, space: 12, r: 5 }, CREAM = "#efe6cc";
  const YELLOW = "#f8f860", RED = "#d8501c";
  const tri = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  /* Yellow letters, each a little crooked, with an orange shadow */
  function words(c, s, x, y, k = 1, kx = 1, room = 600) {
    s = s.toUpperCase(); const w = F.measure(s, BIG), fit = Math.min(1, room / w); c.save(); c.translate(x, y); c.scale(k * kx * fit, k * Math.max(fit, .8)); let at = -w / 2;
    [...s].forEach((g, i) => { if (g !== " ") { c.save(); c.translate(at, Math.sin(i * 2.4) * 1.6); c.rotate(Math.sin(i * 1.9) * .035); c.strokeStyle = RED; F.draw(c, g, 2.2, 3, BIG); c.strokeStyle = YELLOW; F.draw(c, g, 0, 0, BIG); c.restore(); } at += F.step(g, BIG); }); c.restore(); return w * fit;
  }
  function pill(c, s, x, y, on, k = 1) {
    if (k <= .02) return; const w = 149, h = 33; c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = on ? "#0028c8" : "#081070"; c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = on ? "#2f78ff" : "#383880"; c.lineWidth = 2; c.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
    c.strokeStyle = on ? "#0a1250" : "#040834"; const m = -F.measure(s, PILL) / 2; F.draw(c, s, m + 1.5, 11, PILL); c.strokeStyle = on ? "#a9d6ff" : "#8c86cc"; F.draw(c, s, m, 9.5, PILL); c.restore();
  }
  /* open: 1 all of it, 0 only the two arrows, back to back */
  function label(c, s, open, { arrows = true, ok = true, press = 0, at = 417 } = {}) {
    const x = 320, y = at, w = Math.min(420, F.measure(s.toUpperCase(), BIG)), far = Math.max(170, w / 2 + 12) * open;
    if (arrows) for (const q of [-1, 1]) { const a = x + q * (far + 1), g = c.createLinearGradient(a, 0, a + q * 38, 0); g.addColorStop(0, q < 0 ? "#5a8af0" : "#2338b8"); g.addColorStop(1, q < 0 ? "#3a5ae0" : "#3c5fe6"); c.fillStyle = g; tri(c, [[a, y - 32], [a + q * 38, y], [a, y + 32]]); c.fillStyle = "#141c80"; tri(c, [[a, y + 32], [a + q * 38, y], [a + q * 34, y], [a, y + 26]]); }
    if (open > .25) words(c, s, x, y + 11, 1, Math.min(1, open), 420);
    if (ok) pill(c, "OK", x, 460, press > 0, open + press * .2 * open);
  }

  /* ----- the films, drawn with crayons on paper: 300 x 210 ----- */
  const crayon = (c, col, w, p, close) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.beginPath(); p.forEach(([x, y], i) => { const a = x + Math.sin(i * 7.3 + w) * .9, b = y + Math.cos(i * 5.1 + w) * .9; i ? c.lineTo(a, b) : c.moveTo(a, b); }); if (close) c.closePath(); c.stroke(); };
  const scribble = (c, col, x, y, w, h, gap = 5) => { const p = []; for (let i = 0; i <= w / gap; i++) p.push([x + i * gap, y + (i % 2 ? h : 0) + Math.sin(i * 3) * 3]); crayon(c, col, 3.4, p); };
  function goat(c, x, y, k, t = 0, col = "#7a4a22") {
    c.save(); c.translate(x, y); c.scale(k, k); const s = Math.sin(t * 9) * 5; c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 22, 12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(26, -14, 11, 7, .4, 0, 7); c.fill(); crayon(c, col, 6, [[16, -4], [24, -14]]);
    for (const q of [-13, -7, 9, 14]) crayon(c, col, 4, [[q, 8], [q + s * (q % 2 ? 1 : -1) * .6, 26]]); crayon(c, "#4a4436", 2.6, [[22, -20], [17, -31], [10, -34]]); crayon(c, CREAM, 5, [[17, -18], [9, -13]]); crayon(c, CREAM, 3, [[34, -8], [34, 0]]); c.fillStyle = "#111"; c.beginPath(); c.arc(28, -16, 1.8, 0, 7); c.fill(); c.restore();
  }
  const kite = (c, x, y, k, a) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); c.fillStyle = "#c8341c"; tri(c, [[0, -40], [30, -8], [0, 44]]); c.fillStyle = "#e2952a"; tri(c, [[0, -40], [-30, -8], [0, 44]]); crayon(c, "#3a2a1a", 2, [[0, -40], [0, 44]]); crayon(c, "#3a2a1a", 2, [[-30, -8], [30, -8]]); c.restore(); };
  const boat = (c, x, y, k, a = 0, passenger = false, t = 0) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); if (passenger) goat(c, 6, -16, .7, 0); c.fillStyle = "#c9a818"; c.beginPath(); c.moveTo(-46, -8); c.lineTo(46, -8); c.quadraticCurveTo(40, 26, 0, 26); c.quadraticCurveTo(-40, 26, -46, -8); c.fill(); crayon(c, "#7d6812", 3, [[-48, -8], [48, -8]]); crayon(c, "#6a6a66", 3, [[-56 + Math.sin(t * 40) * 1, -22 * Math.cos(t * 30)], [-56, 22 * Math.cos(t * 30)]]); crayon(c, "#6a6a66", 3, [[-46, 0], [-56, 0]]); crayon(c, "#5a5a55", 2.4, [[-14, -8], [-14, -54]]); c.fillStyle = "#a02a18"; c.beginPath(); c.arc(-14, -50, 24, Math.PI, 0); c.fill(); c.restore(); };
  const tree = (c, x, y, k = 1) => { c.save(); c.translate(x, y); c.scale(k, k); crayon(c, "#5a3d1e", 10, [[0, 0], [2, -40], [0, -66]]); for (const [a, b] of [[-22, -88], [0, -104], [22, -88], [-10, -72], [14, -72]]) scribble(c, "#3c7a22", a - 18, b - 16, 38, 32); c.fillStyle = "#8d6a34"; c.fillRect(-17, -84, 34, 26); crayon(c, "#4a3416", 3, [[-22, -84], [0, -100], [22, -84]]); c.fillStyle = "#2a2010"; c.fillRect(-6, -78, 11, 20); c.restore(); };
  const ground = (c) => { c.fillStyle = CREAM; c.fillRect(0, 0, 300, 210); scribble(c, "#9cc4dd", 0, 6, 300, 26, 7); scribble(c, "#5a9a34", 0, 182, 300, 24, 5); };
  const caption = (c, s) => { const st = { sx: 2, sy: 2.3, line: 2.6, gap: 2.4, space: 7 }, w = F.measure(s, st); c.fillStyle = CREAM; c.fillRect(144 - w / 2, 14, w + 12, 24); c.strokeStyle = "#3a2c18"; F.draw(c, s, 150 - w / 2, 32, st); };
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), FILMS = [
    { name: "how fig went up", long: 9, draw(c, t) { // she eats the string, then the wind comes
      ground(c); tree(c, 52, 190, .95); const up = ease((t - 3.6) / 4), x = 150 + up * 90, y = 162 - up * 86; kite(c, x + 12 + Math.sin(t * 2) * 4, y - 74 + up * 14, .62, .3 + Math.sin(t * 2.4) * .1); crayon(c, "#6a5a40", 1.6, [[x + 16, y - 50 + up * 14], [x + 34, y - 28], [x + 28, y - 10]]); goat(c, x, y, .95, t < 3.6 ? 0 : t * 1.6);
      if (t > 3) for (let i = 0; i < 4; i++) { const q = ((t * .8 + i * .31) % 1) * 340 - 30; crayon(c, "#7ab0d0", 2.4, [[q, 60 + i * 30], [q + 34, 56 + i * 30], [q + 40, 64 + i * 30]]); } caption(c, t < 3.2 ? "fig likes string." : t < 6 ? "the wind likes kites." : "meh!"); } },
    { name: "the bath can fly", long: 9, draw(c, t) {
      ground(c); tree(c, 46, 190, .95); c.fillStyle = "#a8502c"; c.fillRect(226, 150, 48, 34); crayon(c, "#5a2a14", 4, [[220, 150], [250, 130], [280, 150]]); const g = Math.min(t / 6, 1), x = 78 + g * 168, y = 104 - Math.sin(g * 2.6) * 52 + g * g * 40; boat(c, x, y, .62, Math.sin(t * 3) * .1 + (g > .85 ? .3 : 0), false, t);
      if (t > 6) for (let i = 0; i < 6; i++) { const a = i * 1.1, d = (t - 6) * 46; c.fillStyle = i % 2 ? "#fff" : "#e8dcc0"; c.beginPath(); c.ellipse(250 + Math.cos(a) * d, 142 - Math.abs(Math.sin(a)) * d + (t - 6) ** 2 * 10, 8, 6, 0, 0, 7); c.fill(); } caption(c, t < 3 ? "thursday. first flight." : t < 6 ? "very good." : "sorry, hens."); } },
    { name: "home again", long: 10, locked: true, draw(c, t) {
      ground(c); tree(c, 226, 190, 1.1); crayon(c, "#5a5a55", 4, [[30, 186], [40, 110]]); crayon(c, "#5a5a55", 4, [[72, 186], [62, 110]]); c.fillStyle = "#7a7a72"; c.fillRect(30, 84, 42, 28); c.fillStyle = "#f8e08060"; tri(c, [[66, 92], [300, 6 + Math.sin(t) * 10], [300, 74 + Math.sin(t) * 10]]); c.fillStyle = "#2a6a90"; c.fillRect(46, 70, 10, 14); c.fillStyle = "#d8a070"; c.beginPath(); c.arc(51, 66, 5.5, 0, 7); c.fill();
      const g = ease(t / 7), x = 120 + g * 98, y = 40 + g * 66; boat(c, x, y, .6, Math.sin(t * 2) * .08 * (1 - g), true, t); kite(c, x + 34, y - 40, .4, .8); caption(c, t < 4 ? "quim holds the lamp." : t < 7 ? "a friend holds the lever." : "fig holds the carrot."); } },
  ];
  /* The chooser of films: yellow corners that come down from above, on violet */
  function films(c, S, t) {
    const down = (1 - ease(S.open)) * -300, q = Math.max(0, Math.min(1, S.open)); c.fillStyle = `rgba(28,10,66,${.9 * q})`; c.fillRect(-900, 0, 2440, 270); c.fillStyle = `rgba(32,0,40,${.88 * q})`; c.fillRect(-900, 270, 2440, 210); c.fillStyle = `rgba(14,0,62,${q})`; c.fillRect(-900, 305, 2440, 70);
    c.save(); c.translate(0, down); c.fillStyle = "#f8e040"; for (const [x, y, a, b] of [[159, 27, 1, 1], [482, 27, -1, 1], [159, 273, 1, -1], [482, 273, -1, -1]]) { c.fillRect(Math.min(x, x + a * 71), Math.min(y, y + b * 8), 71, 8); c.fillRect(Math.min(x, x + a * 9), Math.min(y, y + b * 62), 9, 62); }
    tri(c, [[320, 254], [366, 302], [274, 302]]); c.strokeStyle = "#b8860c"; F.draw(c, "0" + (S.at + 1), 320 - F.measure("0" + (S.at + 1), { sx: 3, sy: 2.6, line: 4, gap: 3.4, space: 5 }) / 2, 297, { sx: 3, sy: 2.6, line: 4, gap: 3.4, space: 5 });
    c.save(); c.beginPath(); c.rect(170, 39, 302, 224); c.clip(); c.fillStyle = "#050308"; c.fillRect(170, 39, 302, 224);
    if (S.open >= 1) { const f = FILMS[S.at]; if (f.locked && !S.done) { words(c, "?", 321, 162, 1.6); } else { c.translate(170, 40); c.scale(302 / 300, 222 / 210); f.draw(c, S.calm ? f.long * .45 : Math.min(S.t, f.long)); c.fillStyle = `rgba(20,10,0,${.05 + (S.calm ? 0 : .04 * Math.sin(t * 31))})`; c.fillRect(0, 0, 300, 210); } } c.restore(); c.restore();
    c.save(); c.translate((1 - ease(S.open)) * -700, 0); c.fillStyle = YELLOW; tri(c, [[108, 334], [92, 345], [108, 356]]); tri(c, [[114, 334], [130, 345], [114, 356]]); words(c, FILMS[S.at].locked && !S.done ? "not yet" : FILMS[S.at].name, 335, 355, 1, 1, 380); c.restore();
    pill(c, "AGAIN", 320, 411, S.press === 1, ease(S.open)); pill(c, "CLOSE", 320, 454, S.press === 2, ease(S.open));
  }

  /* ----- the sky, 1024 x 576, behind the panel ----- */
  const HERE = [.49 * 1024, .4 * 576], puffs = []; { let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) puffs.push([r() * 1500 - 240, r() * 640 - 40, 60 + r() * 190, r(), r()]); }
  const figAt = (f) => [HERE[0] + f.x * 172, HERE[1] - f.y * 128];
  let puff = null;
  function sky(c, f, S) {
    const W = 1024, H = 576; c.setTransform(1, 0, 0, 1, 0, 0);
    if (S.docked) { // still in the tree: boards, leaves, a hatch with day in it
      c.fillStyle = "#15130c"; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 80, 0, 330); g.addColorStop(0, "#7ea3c4"); g.addColorStop(1, "#d6d2c6"); c.fillStyle = g; const o = 90 + 330 * S.hatch; c.beginPath(); c.moveTo(HERE[0] - o, 330); c.lineTo(HERE[0] - o * .94, 120); c.lineTo(HERE[0] + o * .94, 104); c.lineTo(HERE[0] + o, 330); c.fill();
      for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? "#2a2617" : "#201d12"; const x = i * 44, gone = Math.abs(x + 20 - HERE[0]) < o; c.fillRect(x, 0, 41, gone ? 112 : 470); } for (let i = 0; i < 150; i++) { const x = (i * 97) % W, y = 86 + ((i * 53) % 90) + Math.sin(i) * 12; c.fillStyle = ["#2f5a1b", "#1d3d12", "#4b7a22"][i % 3]; c.save(); c.translate(x, y); c.rotate(i * 2.4); c.beginPath(); c.ellipse(0, 0, 12, 4.6, 0, 0, 7); c.fill(); c.restore(); } return;
    }
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#c9ccd0"); g.addColorStop(.45, "#ebe7e0"); g.addColorStop(1, "#b7b2ac"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!puff) { puff = document.createElement("canvas"); puff.width = puff.height = 128; const p = puff.getContext("2d"), r = p.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,.75)"); r.addColorStop(.6, "rgba(255,255,255,.3)"); r.addColorStop(1, "rgba(255,255,255,0)"); p.fillStyle = r; p.fillRect(0, 0, 128, 128); p.globalCompositeOperation = "source-in"; }
    const t = S.calm ? 0 : f.t, wrap = (x, w) => ((x % w) + w) % w;
    for (const [x, y, r, a, b] of puffs) { const deep = .4 + a, dark = b > .5, px = wrap(x + f.x * 90 * deep - t * 14 * deep, 1500) - 240, py = wrap(y - f.y * 60 * deep + t * 5 * a, 760) - 100; c.globalAlpha = dark ? .7 : .8; c.filter = "none"; if (dark) { c.globalCompositeOperation = "multiply"; c.drawImage(shadePuff(), px - r * .7, py - r * .3, r * 1.4, r * .6); } else c.drawImage(puff, px - r, py - r * .5, r * 2, r); c.globalCompositeOperation = "source-over"; } c.globalAlpha = 1;
    const [x, y] = figAt(f), k = .34 + 1.15 * (1 - f.far / 100), sway = S.calm ? 0 : Math.sin(f.t * 1.7) * .12;
    { const b = c.createLinearGradient(120, H, x, y); b.addColorStop(0, "rgba(255,236,150,.02)"); b.addColorStop(1, "rgba(255,226,110,.4)"); c.fillStyle = b; const a = Math.atan2(y - H - 60, x - 60), w = 60 + 70 * k; c.beginPath(); c.moveTo(60, H + 60); c.arc(x, y, w, a - Math.PI / 2, a + Math.PI / 2); c.fill(); const h = c.createRadialGradient(x, y, 0, x, y, w * 1.5); h.addColorStop(0, "rgba(255,238,160,.55)"); h.addColorStop(1, "rgba(255,238,160,0)"); c.fillStyle = h; c.fillRect(x - w * 1.5, y - w * 1.5, w * 3, w * 3); }
    kite(c, x - 8 * k, y - 62 * k, 1.25 * k, .25 + sway); crayon(c, "#5a4a34", 1.8 * k + .4, [[x - 1 * k, y - 8 * k], [x + 20 * k, y + 4 * k], [x + 33 * k, y + 20 * k]]); goat(c, x, y + 30 * k, .95 * k, S.calm ? 0 : f.t);
    if (S.white) { c.fillStyle = `rgba(255,255,255,${S.white})`; c.fillRect(0, 0, W, H); }
  }
  let dim = null; function shadePuff() { if (dim) return dim; dim = document.createElement("canvas"); dim.width = dim.height = 128; const p = dim.getContext("2d"), r = p.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(92,86,86,.95)"); r.addColorStop(.6, "rgba(112,106,106,.45)"); r.addColorStop(1, "rgba(140,134,132,0)"); p.fillStyle = r; p.fillRect(0, 0, 128, 128); return dim; }

  /* ----- the green ball, 256 x 256: what is up is green, what is down is black. A cross, a sweep, and Fig. ----- */
  function radar(c, f, S) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#050705"; c.fillRect(0, 0, 256, 256); c.save(); c.beginPath(); c.arc(128, 128, 126, 0, 7); c.clip(); c.translate(128, 128);
    c.save(); if (!S.live) { c.globalAlpha = .4; f = { ...f, tilt: -9 }; }
    {
      c.save(); c.rotate(-(f.tilt ?? 0) * Math.PI / 180); const g = c.createRadialGradient(-30, -60, 10, 0, 0, 150); g.addColorStop(0, "#1a7426"); g.addColorStop(1, "#073c0c"); c.fillStyle = g; c.fillRect(-180, -180, 360, 206); c.fillStyle = "#060a06"; c.beginPath(); c.moveTo(-180, -2); c.quadraticCurveTo(0, 40, 180, -2); c.lineTo(180, 200); c.lineTo(-180, 200); c.fill(); c.strokeStyle = "#a8c4a0"; c.lineWidth = 4; c.beginPath(); c.moveTo(-180, -2); c.quadraticCurveTo(0, 40, 180, -2); c.stroke(); c.restore();
      c.restore(); if (S.live) { const a = S.sweep * Math.PI * 2; for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(70,255,110,${.17 * (1 - i / 18)})`; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, a - (i + 1) * .06, a - i * .06); c.fill(); }
      c.strokeStyle = "rgba(120,240,130,.5)"; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); c.arc(0, 0, 112 * .34 + 9, 0, 7); c.stroke(); c.setLineDash([]);
      c.strokeStyle = "#c9dcc4"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -126); c.lineTo(0, 126); c.moveTo(-126, 0); c.lineTo(126, 0); c.stroke();
      const x = f.x * 112, y = -f.y * 112, on = S.on; c.fillStyle = on ? "#f6ffb0" : "#8cff70"; c.shadowColor = "#6cff60"; c.shadowBlur = 14; c.beginPath(); c.arc(x, y, on ? 12 : 9, 0, 7); c.fill(); c.shadowBlur = 0; if (on) { c.strokeStyle = "#f6ffb0"; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 19 + 4 * Math.sin(S.sweep * 12), 0, 7); c.stroke(); }
      } else { c.strokeStyle = "#5a665a"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -126); c.lineTo(0, 126); c.moveTo(-126, 0); c.lineTo(126, 0); c.stroke(); } }
    const h = c.createRadialGradient(-34, -46, 2, -34, -46, 60); h.addColorStop(0, "rgba(255,255,255,.5)"); h.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = h; c.fillRect(-128, -128, 256, 256); c.restore();
  }
  root.NEST_PICTURES = { words, pill, label, films, FILMS, sky, radar, figAt, BIG };
})(typeof globalThis !== "undefined" ? globalThis : this);
