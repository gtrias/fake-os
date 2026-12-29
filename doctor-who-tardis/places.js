"use strict";
/* What there is at the other end of a drawing. Every place is built from its two things: beside each other in a landscape, or one inside the other.
   Drawn small and plain, 640 x 360; window.js paints it. All of it is our own. */
const PLACES = (() => {
  const W = 640, H = 360, TAU = Math.PI * 2, { dice, mix } = SIGNS;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), css = (c, a = 1) => `rgba(${c.map((x) => Math.max(0, Math.min(255, Math.round(x)))).join()},${a})`;
  /*        sky above    sky below    light on things   sun: x, y, colour, size */
  const DAY = [
    { up: "#0a1436", low: "#27406f", amb: [.30, .38, .62], sun: [.62, .16, "#dfe8f6", 13] },
    { up: "#0d1838", low: "#34466f", amb: [.33, .40, .60], sun: [.22, .30, "#d5def0", 12] },
    { up: "#4a62a0", low: "#f6b893", amb: [.92, .76, .74], sun: [.13, .52, "#fff0c8", 15] },
    { up: "#5b9bd6", low: "#d9ebee", amb: [1.0, .98, .92], sun: [.24, .22, "#fffbe6", 14] },
    { up: "#3f88d2", low: "#c9e4f0", amb: [1.04, 1.04, 1.0], sun: [.5, .1, "#ffffff", 14] },
    { up: "#5d97cd", low: "#f2e3ba", amb: [1.05, .95, .80], sun: [.77, .24, "#fff3c4", 15] },
    { up: "#3d3f7c", low: "#f58f4c", amb: [.90, .60, .52], sun: [.84, .50, "#ffe2a0", 18] },
    { up: "#101d45", low: "#6b5478", amb: [.38, .40, .60], sun: [.90, .30, "#cfd8ee", 6] },
  ];

  function brush(g, d, seed) {
    const day = DAY[d.hour], night = WORDS.dark(d.hour), r = dice(seed), low = rgb(day.low), side = day.sun[0] < .5 ? -1 : 1;
    const col = (h, far = 0, k = 1) => css(rgb(h).map((x, i) => mix(x * day.amb[i] * k, low[i], far)));
    const poly = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    const blob = (fill, x, y, rx, ry = rx, turn = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fill(); };
    const light = (x, y, size, c, a) => { const f = g.createRadialGradient(x, y, 0, x, y, size); f.addColorStop(0, css(rgb(c), a)); f.addColorStop(1, css(rgb(c), 0)); g.fillStyle = f; g.fillRect(x - size, y - size, size * 2, size * 2); };
    const bands = (y0, y1, ...cs) => { const f = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c)); g.fillStyle = f; g.fillRect(0, y0, W, y1 - y0); };
    return { g, d, day, night, r, side, col, poly, blob, light, bands };
  }

  /* ---- parts ---- */
  function sky(b, line = 215) {
    const { g, day, r, night } = b; b.bands(0, line + 30, day.up, css(rgb(day.up).map((x, i) => mix(x, rgb(day.low)[i], .5))), day.low);
    if (night) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(230,238,255,${.3 + r() * .7})`; const s = r() < .12 ? 2.4 : 1.3; g.fillRect(r() * W, r() * line * .85, s, s); }
    const [sx, sy, sc, ss] = day.sun, x = sx * W, y = sy * line * 1.1; b.light(x, y, night ? 90 : 210, sc, night ? .35 : .75); b.blob(sc, x, y, ss); if (night && ss > 8) b.blob(day.up, x + ss * .45, y - ss * .2, ss * .85);
    for (let i = 0; i < 7; i++) { const cx = r() * W, cy = 20 + r() * line * .7, w = 40 + r() * 90; for (let k = 0; k < 9; k++) b.blob(css(rgb(night ? "#33456f" : d6(day, i)), night ? .22 : .3), cx + (r() - .5) * w * 2, cy + (r() - .5) * 13, w * (.25 + r() * .4), 4 + r() * 8); }
  }
  const d6 = (day, i) => day.sun[1] > .4 ? ["#ffd9b0", "#e88a78", "#ffc089"][i % 3] : ["#ffffff", "#e9f1f6", "#f7f3e6"][i % 3];
  function ridge(b, y, amp, c, far, step = 1) { const { g, r } = b, a = r() * 9, f = .006 + r() * .006; g.fillStyle = b.col(c, far); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y - amp * (.5 * Math.sin(x * f + a) + .3 * Math.sin(x * f * 2.7 + a * 2) + .12 * Math.sin(x * f * 7 + a)) * step); g.lineTo(W, H); g.fill(); }
  function ground(b, y, c = "#5d7d3c", dark = "#2f4a2a") {
    const { g, r } = b, f = g.createLinearGradient(0, y, 0, H); f.addColorStop(0, b.col(c, .22)); f.addColorStop(.35, b.col(c)); f.addColorStop(1, b.col(dark)); g.fillStyle = f; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + 5 * Math.sin(x * .011 + 1) + 2 * Math.sin(x * .05)); g.lineTo(W, H); g.fill();
    for (let i = 0; i < 260; i++) { const k = r(), yy = y + 8 + k * k * (H - y), s = 2 + 9 * (yy - y) / (H - y); g.strokeStyle = b.col(["#8aa04a", "#4a6a30", "#b2ab5c", "#39572b"][i % 4], 0, .9); g.lineWidth = 1 + s * .12; const x = r() * W; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - .3) * s * .6, yy - s); g.stroke(); }
  }
  /* A house seen from a corner; (x, y) is the foot of the corner, s its size. */
  function house(b, x, y, s, { lit = b.night, old = b.d.rings, wet = false, smoke = !wet } = {}) {
    const { g, r, poly, col } = b, wall = wet ? "#7f9a90" : old ? "#dccfae" : "#e4ddcb", shade = b.side > 0 ? [.72, 1.02] : [1.02, .72], roof = wet ? "#3f5e60" : old > 1 ? "#a98a4e" : old ? "#94513a" : "#7c4a40", w = s * .95, l = s * .62, h = s * .52, top = s * .42;
    const flat = (u, v) => [x + u * w, y - v * h - u * s * .05], end = (u, v) => [x - u * l, y - v * h - u * s * .09];
    if (smoke && old < 3) for (let i = 0; i < 14; i++) b.blob(css(rgb(b.night ? "#5d6a8c" : "#f3efe8"), .16), x + w * .74 + i * 3.4 + (r() - .5) * 8, y - h - top * 1.15 - i * 6, 4 + i * 1.3, 3 + i);
    poly(col("#8a5d49", 0, .9), [x + w * .68, y - h - top * .5], [x + w * .8, y - h - top * .5], [x + w * .8, y - h - top * 1.2], [x + w * .68, y - h - top * 1.2]);
    poly(col(wall, 0, shade[0]), end(0, 0), end(1, 0), end(1, 1), [x - l * .5, y - h - top - s * .045], end(0, 1));
    poly(col(wall, 0, shade[1]), flat(0, 0), flat(1, 0), flat(1, 1), flat(0, 1));
    poly(col(roof, 0, shade[1]), [x + w * .06 * -1, y - h * .94], [x + w * 1.07, y - h * .97 - s * .05], [x + w * .84, y - h - top - s * .07], [x - l * .5, y - h - top - s * .06]);
    poly(col(roof, 0, .5), [x - l * .5, y - h - top - s * .075], [x - l * 1.12, y - h * .93 - s * .09], [x - l * 1.02, y - h * .93 - s * .09], [x - l * .5, y - h - top * .9 - s * .04], [x + 1, y - h * .9]);
    for (let i = 0; i < 26; i++) { const u = r(), v = r(); g.strokeStyle = col(roof, 0, shade[1] * (.7 + r() * .6)); g.lineWidth = s * .012; const px = mix(x - l * .4 * v, x + w * (1.02 - .2 * v), u), py = y - h - v * top - s * .05 * u; g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * .07, py - s * .004); g.stroke(); }
    const win = (P, u, v, q, t) => { const glass = lit ? "#ffd27a" : wet ? "#1f4a52" : "#51606c"; poly(lit ? glass : col(glass), P(u, v), P(u + q, v), P(u + q, v + t), P(u, v + t)); g.strokeStyle = col("#f4efe2", 0, lit ? .8 : 1); g.lineWidth = Math.max(1, s * .012); g.beginPath(); g.moveTo(...P(u + q / 2, v)); g.lineTo(...P(u + q / 2, v + t)); g.moveTo(...P(u, v + t / 2)); g.lineTo(...P(u + q, v + t / 2)); g.stroke(); if (lit) { const [lx, ly] = P(u + q / 2, v + t / 2); b.light(lx, ly, s * .42, "#ffb84e", .34); } };
    win(flat, .12, .36, .17, .38); win(flat, .74, .36, .16, .38); win(end, .36, .4, .28, .36); win(end, .4, 1.06, .2, .26);
    const door = [flat(.44, 0), flat(.6, 0), flat(.6, .74), flat(.44, .74)]; poly(col(wet ? "#28545a" : old ? "#3c5a4a" : "#2f5d73"), ...door); b.door = [x + w * .52, y - h * .4]; if (lit && b.open) { poly("#ffe0a0", ...door); b.light(b.door[0], y - h * .3, s * .6, "#ffbe5c", .5); }
  }
  /* A tree: branches, then leaves in lumps, lighter on the side of the sun. */
  function tree(b, x, y, s, { leaf = ["#4d7a33", "#8bab45", "#2c4f2a"], bare = false, bend = 0, flower = false, trunk = "#5b4636" } = {}) {
    const { g, r } = b, tips = []; const limb = (px, py, a, len, w, deep) => { const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; g.strokeStyle = b.col(trunk, 0, .75 + .3 * r()); g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a + .25) * len * .5, py + Math.sin(a + .25) * len * .5, nx, ny); g.stroke(); if (deep <= 2) tips.push([nx, ny]); if (!deep) return; const n = deep > 3 ? 3 : 2; for (let i = 0; i < n; i++) limb(nx, ny, a + (i - (n - 1) / 2) * (.72 + r() * .3) + (r() - .5) * .3 + bend * .22, len * (.68 + r() * .16), w * .62, deep - 1); };
    limb(x, y, -Math.PI / 2 + bend * .3, s * .3, s * .085, 4); if (bare) return;
    const cx = x + bend * s * .3, cy = y - s * .72, lumps = tips.map(([u, v]) => [u, v, s * (.08 + r() * .06)]).sort((p, q) => q[1] - p[1]);
    for (const layer of [0, 1, 2]) for (const [u, v, q] of lumps) for (let k = 0; k < (layer ? 15 : 7); k++) { const a = r() * TAU, e = Math.sqrt(r()) * q * 1.45, px = u + Math.cos(a) * e, py = v + Math.sin(a) * e * .8, lit = ((px - cx) * b.side - (py - cy) * 1.1) / s; if (layer === 0 ? 1 : lit > (layer - 1) * .22 - .1) { b.blob(b.col(leaf[layer === 0 ? 2 : layer === 1 ? 0 : 1], 0, layer === 2 ? 1.12 : 1), px, py, q * (layer ? .2 : .46), q * (layer ? .13 : .36), a); } }
    if (flower) for (let i = 0; i < 240; i++) { const [u, v, q] = lumps[Math.floor(r() * lumps.length)], a = r() * TAU, e = Math.sqrt(r()) * q * 1.5; b.blob(b.col(r() < .3 ? "#fbe3e4" : "#fffaf0", 0, r() < .5 ? 1.2 : 1), u + Math.cos(a) * e, v + Math.sin(a) * e * .8, 1.4 + r() * s * .012); }
  }
  /* Water in front: the picture above it upside down, broken by strokes. */
  function water(b, y, y1 = H, { x0 = 0, x1 = W, deep = "#1d4a63", keep = .62 } = {}) {
    const { g, r, day } = b, c = g.canvas, k = c.width / W, h = y1 - y; g.save(); g.beginPath(); g.rect(x0, y, x1 - x0, h); g.clip(); const f = g.createLinearGradient(0, y, 0, y1); f.addColorStop(0, day.low); f.addColorStop(1, b.col(deep, .12)); g.fillStyle = f; g.fillRect(x0, y, x1 - x0, h);
    g.save(); g.globalAlpha = keep; g.translate(0, 2 * y); g.scale(1, -1); g.drawImage(c, x0 * k, Math.max(0, y - h) * k, (x1 - x0) * k, Math.min(h, y) * k, x0, Math.max(0, y - h), x1 - x0, Math.min(h, y)); g.restore();
    for (let i = 0; i < 300; i++) { const q = r() ** 1.6, yy = y + 1 + q * h, w = 5 + q * 46; g.fillStyle = css(i % 3 ? rgb(day.low) : rgb(deep).map((v, j) => v * day.amb[j]), .1 + r() * .22); g.fillRect(x0 + r() * (x1 - x0) - w / 2, yy, w, .8 + q * 2.4); }
    const sx = day.sun[0] * W; for (let i = 0; i < 90; i++) { const q = r(), w = (4 + q * 24) * (b.night ? .7 : 1); g.fillStyle = css(rgb(day.sun[2]), (b.night ? .3 : .55) * r()); g.fillRect(sx + (r() - .5) * (16 + 90 * q) - w / 2, y + 2 + q * h, w, 1 + q * 1.8); } g.restore();
  }
  function hill(b, x, w, h, y, c = ["#6f8a45", "#46622f"], far = .08) {
    const { g, r } = b, f = g.createLinearGradient(x - w * .6 * b.side, 0, x + w * .6 * b.side, 0); f.addColorStop(0, b.col(c[1], far)); f.addColorStop(1, b.col(c[0], far, 1.1)); g.fillStyle = f; g.beginPath(); g.moveTo(x - w, y); for (let k = -1; k <= 1.001; k += .05) g.lineTo(x + k * w, y - h * (Math.cos(k * Math.PI) * .5 + .5) ** .8 - 3 * Math.sin(k * 17) * (1 - Math.abs(k))); g.closePath(); g.fill();
    for (let i = 0; i < 150; i++) { const k = (r() - .5) * 1.7, v = r() * (Math.cos(k * Math.PI) * .5 + .5) ** .8; b.blob(b.col(["#8f9c52", "#57733a", "#7c7a55", "#3e5a30"][i % 4], far, .95), x + k * w, y - v * h * .95, 3 + r() * 9, 1.4 + r() * 2.4, -k * .8); }
    g.strokeStyle = b.col("#cdbd8c", far); g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, px = x + w * .42 * Math.sin(t * 7) * (1 - t * .92), py = y - h * .93 * t; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); for (let i = 0; i < 4; i++) b.blob(b.col("#a7a294", 0, 1), x, y - h - 1 - i * 4, 7 - i * 1.5, 3);
  }
  /* People are seen from a distance: a coat, hair, and what they hold. (x, y) is where they stand or sit. */
  function person(b, x, y, s, { coat, hair, sit = false, lamp = false, look = 1 }) {
    const { g, poly, blob, col } = b, up = lamp ? 2.1 : 1.35; if (sit) { poly(col("#3b3a44", 0, up), [x - .1 * s * look, y - .3 * s], [x + .28 * s * look, y - .32 * s], [x + .3 * s * look, y], [x + .19 * s * look, y], [x + .17 * s * look, y - .16 * s], [x - .1 * s * look, y - .13 * s]); } else poly(col("#3b3a44", 0, up), [x - .09 * s, y - .4 * s], [x + .1 * s, y - .4 * s], [x + .08 * s, y], [x - .07 * s, y]);
    const base = sit ? y - .16 * s : y - .2 * s, top = y - (sit ? .62 : .82) * s; poly(col(coat, 0, up), [x - .15 * s, base], [x + .16 * s, base], [x + .11 * s, top], [x - .1 * s, top]); poly(col(coat, 0, up * .75), [x + .02 * s * look, top + .06 * s], [x + .1 * s * look, top + .05 * s], [x + .24 * s * look, base - .1 * s], [x + .17 * s * look, base - .05 * s]);
    blob(col("#d9a98a", 0, up), x + .02 * s * look, top - .07 * s, .068 * s, .08 * s); blob(col(hair, 0, up), x - .02 * s * look, top - .11 * s, .082 * s, .07 * s); blob(col(hair, 0, up), x - .07 * s * look, top - .06 * s, .045 * s, .06 * s);
    if (lamp) { const lx = x + .25 * s * look, ly = base - .02 * s; b.light(lx, ly, s * 1.5, "#ffb648", .5); blob("#fff1c0", lx, ly, .05 * s, .065 * s); g.strokeStyle = col("#40362c", 0, 1.2); g.lineWidth = 1.2; g.strokeRect(lx - .055 * s, ly - .08 * s, .11 * s, .16 * s); }
  }
  function bench(b, x, y, s) { const c = b.col("#7b5a3c", 0, 1.2), { g } = b; g.fillStyle = c; g.fillRect(x - s * .5, y - s * .3, s, s * .06); g.fillRect(x - s * .5, y - s * .6, s, s * .06); g.fillRect(x - s * .5, y - s * .48, s, s * .06); g.fillRect(x - s * .44, y - s * .6, s * .05, s * .6); g.fillRect(x + s * .39, y - s * .6, s * .05, s * .6); }

  /* ---- the four insides ---- */
  function under(b) { // in the water
    const { g, r, day } = b, k = b.night ? .42 : day.sun[1] > .4 ? .75 : 1, c = (h, m = 1) => css(rgb(h).map((x) => x * k * m)); b.bands(0, H, c("#8fd6cf"), c("#3f9a9c"), c("#1f6470"), c("#123c4c"));
    for (let i = 0; i < 9; i++) { const x = day.sun[0] * W * .6 + 60 + (i - 4) * 62 + r() * 30, w = 9 + r() * 24; g.fillStyle = css([210, 255, 238], .11 * k + .02); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 2.4 - 80 * (day.sun[0] - .5) + (i - 4) * 26, H); g.lineTo(x - w - 80 * (day.sun[0] - .5) + (i - 4) * 26, H); g.fill(); }
    b.day = { ...day, amb: [.38 * k, .78 * k, .78 * k], low: "#2f7f86" }; const b2 = brush(g, b.d, 5); Object.assign(b, { col: (h, far = 0, m = 1) => css(rgb(h).map((x, i) => mix(x * [.5, .92, .88][i] * k * m, [47, 127, 134][i] * k, far))) });
    ridge(b, 268, 22, "#48716a", .55); ridge(b, 300, 12, "#4e6f5c", .2); g.fillStyle = b.col("#6b7a5c"); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, 312 + 5 * Math.sin(x * .014) + 2 * Math.sin(x * .06)); g.lineTo(W, H); g.fill(); return b2;
  }
  function weeds(b, n = 26) { const { g, r } = b; for (let i = 0; i < n; i++) { const x = r() < .5 ? r() * W * .3 : W * (.7 + r() * .3), y = 312 + r() * 46, h = 24 + r() * 70; g.strokeStyle = b.col(["#5f9a4a", "#7db35c", "#3a6b46"][i % 3], .1); g.lineWidth = 1.6 + r() * 2.6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 12, y - h * .3, x - 12, y - h * .6, x + 8 * Math.sin(i), y - h); g.stroke(); } }
  function fish(b, n = 9, x0 = .5, y0 = .35) { const { r } = b, dir = 1; for (let i = 0; i < n; i++) { const x = W * x0 + (r() - .5) * 230, y = H * y0 + (r() - .5) * 84, s = 6 + r() * 6; b.blob(b.col("#d6e8d8", .1, 1.25), x, y, s, s * .33, .06); b.poly(b.col("#b2cfc4", .1, 1.1), [x - s * .8 * dir, y], [x - s * 1.55 * dir, y - s * .4], [x - s * 1.55 * dir, y + s * .4]); } for (let i = 0; i < 34; i++) b.blob("rgba(225,255,250,.4)", r() * W, r() * H * .9, .8 + r() * 1.8); }
  function wood(b) { // in the trees
    const { g, r } = b; sky(b, 230); const haze = b.col(b.night ? "#3b5a62" : "#b9cf96", .35); b.bands(60, 262, "rgba(0,0,0,0)", haze); ground(b, 250, "#6d7a3b", "#2c3d22");
    for (const [n, y, w, far, c] of [[26, 256, 6, .5, "#54604a"], [15, 268, 11, .28, "#4d4a38"]]) for (let i = 0; i < n; i++) { const x = (i + r()) * W / n; g.strokeStyle = b.col(c, far); g.lineWidth = w * (.6 + r() * .7); g.beginPath(); g.moveTo(x, y + r() * 8); g.quadraticCurveTo(x + (r() - .5) * 16, 120, x + (r() - .5) * 30, 0); g.stroke(); }
    for (let i = 0; i < 420; i++) { const y = r() ** 1.5 * 150, x = r() * W; b.blob(b.col(["#48702f", "#7f9f42", "#365a2b", "#a4b456"][i % 4], .18 * r(), 1.05), x, y * (.35 + 1.3 * Math.abs(x / W - .5)), 5 + r() * 12, 4 + r() * 7, r() * 3); }
    if (!b.night) for (let i = 0; i < 5; i++) { const x = 130 + i * 90 + r() * 40; g.fillStyle = css(rgb(b.day.sun[2]), .12); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x + 26 - b.side * 90, 300); g.lineTo(x - 30 - b.side * 90, 300); g.fill(); }
  }
  function nearTrunks(b) { const { g, r } = b; for (const [x, w] of [[26, 40], [612, 48], [126, 17], [530, 20]]) { const f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0), l = b.side < 0; f.addColorStop(0, b.col("#5a4a35", 0, l ? 1.1 : .4)); f.addColorStop(1, b.col("#5a4a35", 0, l ? .4 : 1.1)); g.fillStyle = f; g.beginPath(); g.moveTo(x - w * .5, 0); g.quadraticCurveTo(x - w * .3, 200, x - w * .85, H); g.lineTo(x + w * .85, H); g.quadraticCurveTo(x + w * .3, 200, x + w * .5, 0); g.fill(); for (let i = 0; i < 24; i++) { g.strokeStyle = b.col("#2d2419", 0, .8); g.lineWidth = 1; const px = x + (r() - .5) * w * .8, py = r() * 340; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 2, py + 14 + r() * 20); g.stroke(); } } }
  function cave(b, open = [330, 40, 120, 74]) { // in the hill
    const { g, r } = b, [ox, oy, rx, ry] = open, n = b.night ? .5 : 1; b.bands(0, H, "#15161c", "#2a2622", "#3a3028"); g.save(); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = 1 + .12 * Math.sin(a * 5 + 1) + .07 * Math.sin(a * 11); g.lineTo(ox + rx * k * Math.cos(a), oy + ry * k * Math.sin(a)); } g.clip(); sky(b, 150); g.restore();
    for (let i = 0; i < 420; i++) { const a = r() * TAU, e = 1.08 + r() ** 1.4 * 4, x = ox + rx * e * Math.cos(a), y = oy + ry * e * Math.sin(a) * 1.25; if (y < -10 || x < -20 || x > W + 20) continue; const k = Math.max(.14, 1.15 - (e - 1) * .42) * n; b.blob(css(rgb(["#8d7a62", "#6c5f52", "#a5906d", "#54504c"][i % 4]).map((v, j) => v * k * (.55 + .5 * b.day.amb[j]))), x, y, 9 + r() * 24, 4 + r() * 11, Math.sin(a) * 1.2); }
    g.globalCompositeOperation = "lighter"; const f = g.createLinearGradient(0, 40, 0, 330); f.addColorStop(0, css(rgb(b.day.low), .5 * n)); f.addColorStop(1, css(rgb(b.day.low), 0)); g.fillStyle = f; g.beginPath(); g.moveTo(ox - rx * .7, oy + 20); g.lineTo(ox + rx * .7, oy + 20); g.lineTo(ox + rx * 1.15 - b.side * 40, 330); g.lineTo(ox - rx * 1.15 - b.side * 40, 330); g.fill(); g.globalCompositeOperation = "source-over";
    const floor = g.createRadialGradient(ox - b.side * 40, 318, 10, ox - b.side * 40, 318, 330); floor.addColorStop(0, css([168 * n, 146 * n, 108 * n])); floor.addColorStop(1, "#1c1916"); g.fillStyle = floor; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 282); for (let x = 0; x <= W; x += 16) g.lineTo(x, 286 + 6 * Math.sin(x * .02) + 3 * Math.sin(x * .07)); g.lineTo(W, H); g.fill();
    b.col = ((was) => (h, far = 0, k = 1) => was(h, far * .3, k * (b.night ? 1 : .92)))(b.col);
  }
  function room(b, roof = true) { // in the house
    const { g, r, poly, night, day } = b, fire = night ? "#ffb25c" : "#fff1d4", warm = (h, k = 1) => css(rgb(h).map((x, i) => x * k * (night ? [.72, .5, .36][i] : mix(.72, day.amb[i], .6))));
    poly(warm("#c9b690"), [0, 0], [W, 0], [W, H], [0, H]); poly(warm("#9f8a66", .82), [0, 0], [120, 46], [120, 252], [0, H]); poly(warm("#9f8a66", .7), [W, 0], [W - 120, 46], [W - 120, 252], [W, H]); poly(warm("#8a6a48", .95), [120, 252], [W - 120, 252], [W, H], [0, H]); poly(warm("#5d4a38", .8), [0, 0], [W, 0], [W - 120, 46], [120, 46]);
    for (let i = -9; i <= 9; i++) { g.strokeStyle = warm("#5b4430", .9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(320 + i * 22, 252); g.lineTo(320 + i * 38, H); g.stroke(); }
    for (const x of [150, 236, 404, 490]) poly(warm("#4c3826"), [320 + (x - 320) * 1.9, 0], [320 + (x - 320) * 1.9 + 22, 0], [x + 9, 48], [x, 48]);
    for (const x of [176, 402]) { g.save(); g.beginPath(); g.rect(x, 84, 62, 88); g.clip(); g.translate(x - 90, 40); g.scale(.4, .62); sky(b, 200); ridge(b, 190, 24, "#6b8552", .3); g.restore(); g.strokeStyle = warm("#efe6d0", 1.1); g.lineWidth = 4; g.strokeRect(x, 84, 62, 88); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 31, 84); g.lineTo(x + 31, 172); g.moveTo(x, 128); g.lineTo(x + 62, 128); g.stroke(); if (!night) { g.fillStyle = css(rgb(day.sun[2]), .2); g.beginPath(); g.moveTo(x, 172); g.lineTo(x + 62, 172); g.lineTo(x + 70 - b.side * 90, 330); g.lineTo(x - 26 - b.side * 90, 330); g.fill(); } }
    if (night) { b.light(92, 236, 230, "#ff9a3c", .55); poly("#33241b", [40, 292], [96, 262], [96, 190], [40, 196]); for (let i = 0; i < 12; i++) b.blob(["#ffcf6a", "#ff8a2c", "#fff0b0"][i % 3], 62 + r() * 24, 262 - r() * 34, 3 + r() * 5, 6 + r() * 9); }
    b.col = (h, far = 0, k = 1) => warm(h, k * 1.05); return fire;
  }

  /* ---- all eighteen ---- */
  const LEAF = [["#4d7a33", "#8bab45", "#2c4f2a"], ["#5f7f36", "#a9b34b", "#34502a"], ["#7c7a34", "#c79f42", "#4c4d28"], ["#3f7046", "#79a862", "#264a36"]];
  const MAKE = {
    "house by water": (b, s) => { sky(b, 190); ridge(b, 188, 26, "#5b7a86", .55); ridge(b, 200, 12, "#4d6a4c", .3); water(b, 200, 300); ground(b, 292, "#8c8a5c", "#4b4b34"); b.poly(b.col("#8a8478"), [0, 296], [360, 286], [420, 300], [420, 316], [0, 330]); house(b, 118, 300, 150, { lit: b.night || b.d.hour === 6 }); if (b.d.rings < 2) bench(b, 372, 330, 92);
      if (s.maud) person(b, 362, 334, 122, { coat: "#a8452f", hair: "#eceaf0", sit: true, look: 1 }); if (s.planted) { const { g } = b; for (let i = 0; i < 3; i++) { g.strokeStyle = b.col("#7b5a3c", 0, 1.4); g.lineWidth = 3; g.beginPath(); g.moveTo(236, 330); g.lineTo(236 + (i - 1) * 13, 290 - i * 8); g.stroke(); for (let k = 0; k < 9; k++) b.blob(b.col(k % 3 ? "#9ac04f" : "#fff6ea", 0, 1.3), 236 + (i - 1) * 13 + (b.r() - .5) * 12, 288 - i * 8 + (b.r() - .5) * 12, 3.4); } } },
    "house by tree": (b, s) => { sky(b, 210); ridge(b, 200, 30, "#5d7f86", .55); ridge(b, 224, 18, "#58764a", .3); b.open = s.young; ground(b, 246, "#6d8a42", "#304a28"); b.poly(b.col("#c9b98e"), [250, 292], [296, 290], [420, H], [250, H]); house(b, 214, 296, 170, { lit: s.young || b.night }); const small = b.d.rings > 1; tree(b, 482, 312, small ? 120 : 236, { leaf: ["#7e9a4e", "#c6cf86", "#46663a"], flower: b.d.rings === 1 || b.d.rings === 0 }); if (s.young) person(b, 372, 326, 104, { coat: "#3f6f8f", hair: "#4a2c20", lamp: true, look: 1 }); },
    "house by hill": (b) => { sky(b, 200); ridge(b, 206, 22, "#5d7f86", .55); hill(b, 440, 300, 178, 268); ground(b, 258, "#7b8c4a", "#3a5230"); house(b, 190, 300, 140); },
    "water by tree": (b) => { sky(b, 200); ridge(b, 196, 28, "#53727a", .55); ridge(b, 210, 12, "#4a6a46", .28); tree(b, 150, 246, 210, { leaf: LEAF[1] }); water(b, 214); b.poly(b.col("#5b6f38"), [0, 236], [210, 240], [268, 252], [170, 282], [0, 330]); tree(b, 128, 268, 236, { leaf: LEAF[1] }); for (let i = 0; i < 34; i++) b.blob(b.col("#d2bd55", 0, 1.1), 210 + b.r() * 330, 262 + b.r() * 84, 3, 1.3); },
    "water by hill": (b) => { sky(b, 220); ridge(b, 208, 40, "#5a7386", .6); hill(b, 190, 290, 184, 222, ["#7a8a5a", "#3f5548"]); hill(b, 560, 200, 104, 222, ["#75865c", "#465c4a"], .3); water(b, 218); },
    "tree by hill": (b) => { sky(b, 220); ridge(b, 214, 24, "#5d7f86", .55); hill(b, 214, 330, 170, 286); ground(b, 268, "#8a8c4a", "#4a5430"); tree(b, 452, 318, 206, { bend: .7, leaf: LEAF[2] }); },
    "house in water": (b, s) => { under(b); fish(b, 7, .75, .3); b.g.globalAlpha = .95; tree(b, 500, 330, 190, { bare: true, trunk: "#4c5a4c", bend: -.45 }); b.g.globalAlpha = 1; house(b, 214, 326, 186, { lit: false, wet: true }); if (s.slate) { const [x, y] = b.door; b.poly("#e8f2ea", [x - 8, y - 17], [x + 9, y - 18], [x + 9, y + 2], [x - 8, y + 3]); b.poly("#233038", [x - 6, y - 15], [x + 7, y - 16], [x + 7, y], [x - 6, y + 1]); b.light(x, y - 6, 34, "#dffcf0", .35); } weeds(b); fish(b, 5, .3, .22); },
    "house in tree": (b) => { wood(b); b.poly(b.col("#c0b07c"), [290, 292], [318, 291], [400, H], [250, H]); house(b, 268, 292, 122, { lit: b.night || b.d.hour === 6 || b.d.hour === 2 }); nearTrunks(b); },
    "house in hill": (b) => { sky(b, 170); ridge(b, 180, 20, "#5d7f86", .5); hill(b, 320, 420, 232, 330, ["#7c9348", "#4a6630"], 0); ground(b, 300, "#7b8c4a", "#3a5230"); const { g, poly, col } = b, lit = b.night || b.d.hour === 6; g.fillStyle = col("#cbbd98"); g.beginPath(); g.moveTo(196, 306); g.lineTo(196, 236); g.quadraticCurveTo(320, 170, 444, 236); g.lineTo(444, 306); g.fill(); g.strokeStyle = col("#7d725c"); g.lineWidth = 6; g.stroke(); for (const x of [232, 364]) { poly(lit ? "#ffd27a" : col("#4d5c66"), [x, 240], [x + 44, 240], [x + 44, 276], [x, 276]); g.strokeStyle = col("#f2ead6"); g.lineWidth = 3; g.strokeRect(x, 240, 44, 36); g.beginPath(); g.moveTo(x + 22, 240); g.lineTo(x + 22, 276); g.stroke(); if (lit) b.light(x + 22, 258, 90, "#ffb84e", .4); } g.fillStyle = col("#3f6a58"); g.beginPath(); g.moveTo(298, 306); g.lineTo(298, 244); g.arc(320, 244, 22, Math.PI, 0); g.lineTo(342, 306); g.fill(); poly(col("#cbbb8e"), [300, 308], [340, 308], [400, H], [250, H]); poly(col("#86604a"), [396, 176], [414, 176], [414, 128], [396, 128]); },
    "water in house": (b) => { room(b); const { g } = b; g.save(); g.beginPath(); g.moveTo(110, 262); g.lineTo(530, 262); g.lineTo(624, 352); g.lineTo(16, 352); g.closePath(); g.clip(); const low = b.day.low; b.day = { ...b.day, low: b.night ? "#7a4c2c" : "#a9c4c0" }; water(b, 256, H, { deep: "#1f5560", keep: .8 }); b.day = { ...b.day, low }; g.restore(); g.strokeStyle = b.col("#e4d8bc"); g.lineWidth = 4; g.beginPath(); g.moveTo(110, 262); g.lineTo(530, 262); g.lineTo(624, 352); g.lineTo(16, 352); g.closePath(); g.stroke(); },
    "water in tree": (b) => { wood(b); water(b, 262, 344, { x0: 90, x1: 556, keep: .75 }); b.poly(b.col("#4d5c2c"), [0, 256], [150, 262], [96, 290], [120, 330], [180, H], [0, H]); b.poly(b.col("#4d5c2c"), [W, 254], [500, 262], [548, 296], [520, 334], [470, H], [W, H]); nearTrunks(b); },
    "water in hill": (b) => { cave(b, [330, 34, 106, 66]); water(b, 246, H, { deep: "#0f3340", keep: .85 }); b.light(300, 262, 190, b.night ? "#5f7fb8" : "#c9f2ea", .35); },
    "tree in house": (b) => { room(b); const { g } = b; g.fillStyle = b.col("#6b4d33"); g.beginPath(); g.ellipse(320, 322, 92, 17, 0, 0, TAU); g.fill(); tree(b, 320, 324, 292, { leaf: b.night ? ["#6f8a3c", "#b6a24a", "#3d5a2c"] : LEAF[0] }); },
    "tree in water": (b) => { under(b); fish(b, 8, .28, .4); tree(b, 330, 332, 268, { leaf: ["#5f8f56", "#9ec27a", "#33604a"], trunk: "#5a5b48" }); weeds(b, 34); fish(b, 11, .56, .3); },
    "tree in hill": (b) => { cave(b, [330, 26, 150, 88]); b.light(320, 210, 210, b.day.sun[2], b.night ? .16 : .4); tree(b, 322, 320, 228, { leaf: LEAF[0] }); },
    "hill in house": (b) => { room(b); const { g, r } = b; const f = g.createLinearGradient(170, 0, 470, 0); f.addColorStop(b.side < 0 ? 0 : 1, b.col("#f0cf7a", 0, 1.15)); f.addColorStop(b.side < 0 ? 1 : 0, b.col("#a57c36")); g.fillStyle = f; g.beginPath(); g.moveTo(96, 330); g.quadraticCurveTo(240, 210, 316, 82); g.quadraticCurveTo(400, 214, 548, 330); g.quadraticCurveTo(320, 356, 96, 330); g.fill(); for (let i = 0; i < 360; i++) { const v = r(), u = (r() - .5) * 2; b.blob(b.col(i % 2 ? "#ffe39a" : "#8f6a2c", 0, 1.05), 320 + u * v * 214, 92 + v * 238, 2.4, 1.1, u); } g.strokeStyle = b.col("#5a4028", 0, 1.1); g.lineWidth = 4; g.beginPath(); g.moveTo(452, 338); g.lineTo(368, 96); g.moveTo(480, 334); g.lineTo(392, 92); g.stroke(); g.lineWidth = 3; for (let i = 1; i < 11; i++) { g.beginPath(); g.moveTo(452 - 84 * i / 11, 338 - 242 * i / 11); g.lineTo(480 - 88 * i / 11, 334 - 242 * i / 11); g.stroke(); } },
    "hill in water": (b) => { under(b); hill(b, 330, 290, 214, 330, ["#8ba078", "#3d6459"], .12); fish(b, 15, .5, .24); weeds(b, 40); },
    "hill in tree": (b) => { wood(b); hill(b, 320, 236, 118, 312, ["#8b9c4c", "#4b6430"], 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = 320 + 84 * Math.cos(a), y = 208 + 15 * Math.sin(a), h = 24 + b.r() * 14; b.poly(b.col(i % 2 ? "#aaa695" : "#8b887c", 0, 1.1), [x - 7, y], [x - 5, y - h], [x + 5, y - h + 3], [x + 8, y]); } nearTrunks(b); },
  };
  /* `s`: who and what the evening has put there. */
  function paint(canvas, d, s = {}) { const g = canvas.getContext("2d", { willReadFrequently: true }), key = WORDS.place(d); g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); let n = 0; for (const c of key) n = n * 31 + c.charCodeAt(0) | 0; const b = brush(g, d, n + d.rings * 977); MAKE[key](b, s); return b; }
  return { W, H, paint, MAKE };
})();
