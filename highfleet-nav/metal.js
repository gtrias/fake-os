// Paint for the console of DUNEGLASS: worn plates, screws, knobs, counters and lamps, all made by code. No pictures are loaded.
"use strict";
(function (root) {
  const L = root.Letters, TAU = Math.PI * 2;
  let seed = 7; const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

  /* ---- noise tiles, made once ---- */
  // Several layers of soft noise that repeat every n points; cx, cy are the cells of the first layer.
  function clouds(n, cx, cy, layers) {
    const out = new Float32Array(n * n); let sum = 0;
    for (let l = 0, k = 1; l < layers; l++, k *= .55, cx *= 2, cy *= 2) {
      const grid = Float32Array.from({ length: cx * cy }, random); sum += k;
      for (let y = 0; y < n; y++) {
        const v = y / n * cy, y0 = Math.floor(v), fy = v - y0, sy = fy * fy * (3 - 2 * fy), a = y0 % cy * cx, b = (y0 + 1) % cy * cx;
        for (let x = 0; x < n; x++) {
          const u = x / n * cx, x0 = Math.floor(u), fx = u - x0, sx = fx * fx * (3 - 2 * fx), i = x0 % cx, j = (x0 + 1) % cx;
          out[y * n + x] += k * ((grid[a + i] * (1 - sx) + grid[a + j] * sx) * (1 - sy) + (grid[b + i] * (1 - sx) + grid[b + j] * sx) * sy);
        }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum;
    return out;
  }
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  function tile(n, field, dye) {
    const t = canvas(n, n), c = t.getContext("2d"), d = c.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const [r, g, b, a] = dye(field[i]); d.data[i * 4] = r; d.data[i * 4 + 1] = g; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = a * 255; }
    c.putImageData(d, 0, 0); return c.createPattern(t, "repeat");
  }
  const step = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  let T;
  const tiles = () => T ??= (() => {
    const soft = clouds(256, 4, 4, 5), fine = clouds(256, 32, 32, 3), run = clouds(256, 28, 2, 3);
    return {
      rust: tile(256, soft, (v) => [138, 78, 38, step(.5, .66, v) * .85]), rustFine: tile(256, fine, (v) => [122, 62, 30, step(.55, .68, v) * .9]),
      dirt: tile(256, soft, (v) => [18, 16, 13, step(.38, .7, 1 - v) * .55]), chips: tile(256, fine, (v) => [206, 198, 180, step(.6, .66, v) * .8]),
      run: tile(256, run, (v) => [140, 84, 44, step(.5, .7, v) * .7]), grain: tile(256, Float32Array.from({ length: 65536 }, random), (v) => v > .5 ? [255, 255, 255, (v - .5) * .13] : [0, 0, 0, (.5 - v) * .22]),
      weave: tile(4, [0, 1, 2, 1, 1, 0, 1, 2, 2, 1, 0, 1, 1, 2, 1, 0], (v) => v === 0 ? [0, 0, 0, .1] : v === 2 ? [255, 255, 255, .035] : [0, 0, 0, 0]),
      holes: tile(256, fine, (v) => [0, 0, 0, step(.64, .74, v) * .55]),
    };
  })();
  const inks = {}; // a paint with small holes, for old lettering
  const ink = (color) => inks[color] ??= (() => { const t = canvas(256, 256), c = t.getContext("2d"); c.fillStyle = color; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = "destination-out"; c.fillStyle = tiles().holes; c.fillRect(0, 0, 256, 256); return c.createPattern(t, "repeat"); })();

  /* ---- shapes ---- */
  const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
  const box = (x, y, w, h, r = 4) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  function poly(points, r = 0) {
    const p = new Path2D(), n = points.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; p.moveTo(...mid(points[n - 1], points[0]));
    for (let i = 0; i < n; i++) { // a round corner takes at most half of the two sides
      const a = points[(i + n - 1) % n], b = points[i], d = points[(i + 1) % n], e = mid(b, d), u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(d[0] - b[0], d[1] - b[1]), turn = Math.acos(Math.max(-1, Math.min(1, ((a[0] - b[0]) * (d[0] - b[0]) + (a[1] - b[1]) * (d[1] - b[1])) / (u * v)))); p.arcTo(b[0], b[1], ...e, Math.min(b[2] ?? r, Math.min(u, v) / 2 * Math.tan(turn / 2))); p.lineTo(...e);
    }
    p.closePath(); return p;
  }

  /* ---- metal ---- */
  function shade(c, y0, y1, colors) { const g = c.createLinearGradient(0, y0, 0, y1); colors.forEach((k, i) => g.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, k)); return g; }
  function under(c, path, o = {}) { c.save(); c.shadowColor = `rgba(0,0,0,${o.dark ?? .75})`; const s = c.getTransform().a; c.shadowBlur = (o.blur ?? 16) * s; c.shadowOffsetX = (o.x ?? 6) * s; c.shadowOffsetY = (o.y ?? 10) * s; c.fillStyle = "#14120f"; c.fill(path); c.restore(); }
  // A light edge above and at the left, a dark one below and at the right.
  function bevel(c, path, w = 3, light = .5, dark = .7) {
    c.save(); c.clip(path);
    for (const [k, a] of [[1, .55], [.45, 1]]) {
      c.lineWidth = w * 2 * k;
      c.save(); c.translate(-w * .5 * k, -w * .5 * k); c.strokeStyle = `rgba(0,0,0,${dark * a * .6})`; c.stroke(path); c.restore();
      c.save(); c.translate(w * .5 * k, w * .5 * k); c.strokeStyle = `rgba(236,226,204,${light * a * .6})`; c.stroke(path); c.restore();
    }
    c.restore();
  }
  // One sheet of painted steel: colours from top to bottom, then dirt, rust, worn edges and grain.
  function plate(c, path, o) {
    const t = tiles(); if (o.shadow !== false) under(c, path, o.shadow);
    c.save(); c.clip(path); const all = (style, a) => { if (!a) return; c.globalAlpha = a; c.fillStyle = style; c.fill(path); c.globalAlpha = 1; };
    all(shade(c, o.y0 ?? 0, o.y1 ?? 1080, o.colors), 1); all(t.dirt, o.dirt ?? .7); all(t.run, o.run ?? 0); all(t.rust, o.rust ?? 0);
    c.strokeStyle = t.rustFine; for (const [w, a] of [[26, .35], [12, .7]]) { c.lineWidth = w; c.globalAlpha = a * (o.edge ?? .5); c.stroke(path); } c.globalAlpha = 1;
    c.restore(); bevel(c, path, o.bevel ?? 3, o.light ?? .5, o.dark ?? .7);
    c.save(); c.clip(path); c.strokeStyle = t.chips; c.lineWidth = o.chipWide ?? 5; c.globalAlpha = o.chips ?? .5; c.stroke(path); c.globalAlpha = 1; all(t.grain, 1); c.restore();
  }
  function recess(c, path, color = "#151412", w = 4) {
    c.save(); c.fillStyle = color; c.fill(path); c.clip(path);
    for (const [k, a] of [[2.4, .3], [1.3, .5], [.6, .6]]) { c.lineWidth = w * k; c.save(); c.translate(w * .3, w * .4); c.strokeStyle = `rgba(0,0,0,${a})`; c.stroke(path); c.restore(); }
    c.restore(); c.save(); c.lineWidth = 1.6; c.strokeStyle = "rgba(210,200,175,.22)"; c.translate(.8, 1); c.stroke(path); c.restore();
  }
  // A raised line in the sheet: light on one side and shadow on the other.
  function ridge(c, path, w, light = .4, dark = .5) {
    c.save(); c.lineCap = c.lineJoin = "round";
    for (const [k, a] of [[1.5, .35], [1.15, .5]]) { c.lineWidth = w * k; c.save(); c.translate(w * .22, w * .3); c.strokeStyle = `rgba(0,0,0,${dark * a})`; c.stroke(path); c.restore(); c.save(); c.translate(-w * .16, -w * .22); c.strokeStyle = `rgba(245,238,220,${light * a})`; c.stroke(path); c.restore(); }
    c.restore();
  }
  function screw(c, x, y, r = 7, tone = "#77736a") {
    const a = (x * 7 + y * 13) % 3; c.save(); c.translate(x, y); c.fillStyle = "rgba(0,0,0,.55)"; c.beginPath(); c.arc(1.2, 1.8, r * 1.15, 0, TAU); c.fill();
    const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, "#c9c2b0"); g.addColorStop(.35, tone); g.addColorStop(1, "#23211d"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.rotate(a); c.strokeStyle = "#1b1916"; c.lineWidth = r * .32; c.beginPath(); c.moveTo(-r * .68, 0); c.lineTo(r * .68, 0); c.moveTo(0, -r * .68); c.lineTo(0, r * .68); c.stroke(); c.restore();
  }
  const screws = (c, list, r, tone) => { for (const [x, y] of list) screw(c, x, y, r, tone); };
  // Old paint on the plates: condensed letters with round corners.
  const label = (c, s, x, y, h, color = "#a08868", o = {}) => L.text(c, s, x, y, { h, wide: .56, gap: .2, bold: .19, round: .26, align: "middle", color: o.clean || h < 12.5 ? color : ink(color), ...o });
  function tag(c, x, y, w, h, lines, o = {}) { // a small riveted sign
    plate(c, box(x, y, w, h, o.r ?? 3), { colors: o.colors ?? ["#23221e", "#191815"], y0: y, y1: y + h, dirt: .3, edge: .2, bevel: 1.6, chips: .7, chipWide: 3, shadow: o.shadow ?? { blur: 5, x: 2, y: 3 } });
    const size = o.size ?? h * .3, gap = o.lead ?? size * 1.45, y0 = y + h / 2 - (gap * (lines.length - 1) + size) / 2; lines.forEach((s, i) => label(c, s, x + w / 2 + (o.dx ?? 0), y0 + i * gap, size, o.ink ?? "#c9c0a8", o.text));
    if (o.screws !== false) { const m = o.inset ?? 7, r = o.screw ?? 4; screws(c, [[x + m, y + m], [x + w - m, y + m], [x + m, y + h - m], [x + w - m, y + h - m]].slice(0, o.screws ?? 4), r); }
  }
  function hazard(c, path, x, y, w, h, colors = ["#b89a50", "#2c2b28"], pitch = 44) {
    c.save(); c.clip(path); c.fillStyle = colors[0]; c.fillRect(x, y, w, h); c.fillStyle = colors[1];
    for (let i = -h; i < w + h; i += pitch) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + pitch * .5, y + h); c.lineTo(x + i + pitch * .5 + h, y); c.lineTo(x + i + h, y); c.fill(); }
    c.globalAlpha = .8; c.fillStyle = tiles().dirt; c.fillRect(x, y, w, h); c.fillStyle = tiles().rust; c.globalAlpha = .4; c.fillRect(x, y, w, h); c.restore();
  }
  function lamp(c, x, y, r, color, on, glow = 4) {
    c.save(); c.fillStyle = "#0e0d0b"; c.beginPath(); c.arc(x, y, r * 1.45, 0, TAU); c.fill(); c.strokeStyle = "rgba(190,180,155,.4)"; c.lineWidth = r * .22; c.stroke();
    c.globalAlpha = on ? 1 : .28; c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
    if (on) { const g = c.createRadialGradient(x, y, 0, x, y, r * glow); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(.16, color); g.addColorStop(.4, color + "66"); g.addColorStop(1, color + "00"); c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.fillRect(x - r * glow, y - r * glow, r * glow * 2, r * glow * 2); }
    else { c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .25, 0, TAU); c.fill(); }
    c.restore();
  }
  // Black knob with a wavy edge; it turns.
  function knob(c, x, y, r, angle = 0, o = {}) {
    const lobes = o.lobes ?? 9, edge = () => { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, k = r * (.93 + .07 * Math.cos(a * lobes)); c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } };
    c.save(); c.translate(x, y); const s = c.getTransform().a; c.save(); c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 10 * s; c.shadowOffsetX = 4 * s; c.shadowOffsetY = 8 * s; c.rotate(angle); edge(); c.fillStyle = "#1b1a18"; c.fill(); c.restore();
    c.save(); c.rotate(angle); edge(); c.restore(); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, o.top ?? "#5c5a55"); g.addColorStop(.5, "#363532"); g.addColorStop(1, "#1a1917"); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(206,198,180,.5)"; c.lineWidth = r * .055; c.stroke();
    c.fillStyle = o.cap ?? "#403f3c"; c.beginPath(); c.arc(0, 0, r * .74, 0, TAU); c.fill(); c.fillStyle = tiles().grain; c.fill(); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = r * .06; c.stroke();
    if (o.mark !== false) { c.rotate(angle); c.strokeStyle = o.mark ?? "rgba(216,206,180,.75)"; c.lineWidth = r * .09; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -r * .84); c.lineTo(0, -r * .56); c.stroke(); }
    c.restore();
  }
  // Counter with number wheels.
  function reel(c, x, y, w, h, s, o = {}) {
    if (o.frame !== false) { plate(c, box(x - 7, y - 7, w + 14, h + 14, 9), { colors: o.colors ?? ["#6b675c", "#45423a"], y0: y, y1: y + h, dirt: .4, edge: .3, bevel: 2, chips: .4, shadow: { blur: 4, x: 1, y: 2, dark: .5 } }); recess(c, box(x, y, w, h, 5), "#12110f", 3); }
    const n = s.length, cw = (w - 8) / n;
    for (let i = 0; i < n; i++) {
      const u = x + 4 + i * cw; c.fillStyle = shade(c, y + 3, y + h - 3, ["#0d0c0b", "#3b3934", "#3b3934", "#0d0c0b"]); c.fillRect(u + .8, y + 3, cw - 1.6, h - 6);
      if (s[i] !== " ") L.text(c, s[i], u + cw / 2, y + h * .25, { h: h * .5, wide: .58, bold: .19, round: .26, align: "middle", color: o.ink ?? "#e2dac2" });
    }
    c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(x + 2, y + 2, w - 4, h * .3);
  }
  // Square key with a dark rubber cap.
  function key(c, x, y, w, h, o = {}) {
    const p = box(x - w / 2, y - h / 2, w, h, o.r ?? 7), q = box(x - w / 2 + w * .1, y - h / 2 + w * .1, w * .8, h - w * .2, o.r ?? 7), base = o.color ?? "#33322d";
    c.save(); c.fillStyle = "rgba(0,0,0,.28)"; for (const d of [2, 4]) { c.translate(1, d * .7); c.fill(p); } c.restore(); c.fillStyle = "#1a1916"; c.fill(p); bevel(c, p, 2, .4, .8); c.fillStyle = base; c.fill(q);
    const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, o.down ? "rgba(0,0,0,.45)" : "rgba(255,250,230,.1)"); g.addColorStop(1, o.down ? "rgba(255,250,230,.05)" : "rgba(0,0,0,.4)"); c.fillStyle = g; c.fill(q); bevel(c, q, 1.6, o.down ? .1 : .45, .6);
    c.save(); c.clip(q); c.fillStyle = tiles().grain; c.fill(q); c.restore();
    if (o.text) { const lines = [].concat(o.text), size = o.size ?? 11; lines.forEach((s, i) => label(c, s, x, y - (lines.length * size * 1.4 - size * .4) / 2 + i * size * 1.4, size, o.ink ?? "#b9b09a", { clean: true, ...o.font })); }
  }
  function round(c, x, y, r, color = "#33342e", down = false) { // round push button
    c.save(); c.fillStyle = "#121110"; c.beginPath(); c.arc(x, y, r * 1.18, 0, TAU); c.fill(); c.strokeStyle = "rgba(190,184,160,.35)"; c.lineWidth = 1.6; c.stroke();
    const g = c.createRadialGradient(x - r * .3, y - r * .45, r * .1, x, y, r); g.addColorStop(0, "rgba(255,252,236,.42)"); g.addColorStop(.6, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.6)"); c.fillStyle = color; c.beginPath(); c.arc(x, y + (down ? 1 : 0), r, 0, TAU); c.fill(); c.fillStyle = down ? "rgba(0,0,0,.35)" : g; c.fill(); c.restore();
  }
  function toggle(c, x, y, on, s = 1) { // small switch with an orange cover on its lever
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = "#0f0e0c"; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill(); c.lineWidth = 3; c.strokeStyle = "#b9b19c"; c.stroke(); c.lineWidth = 1; c.strokeStyle = "#3a372f"; c.stroke();
    const d = on ? -1 : 1; c.lineCap = "round"; c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 13; c.beginPath(); c.moveTo(2, d * 2 + 3); c.lineTo(2, d * 14 + 3); c.stroke(); c.strokeStyle = "#8c4527"; c.lineWidth = 12; c.beginPath(); c.moveTo(0, d * 2); c.lineTo(0, d * 14); c.stroke(); c.strokeStyle = "rgba(255,190,140,.4)"; c.lineWidth = 3; c.beginPath(); c.moveTo(-3, d * 3); c.lineTo(-3, d * 13); c.stroke(); c.restore();
  }
  function needle(c, x, y, a, from, to, w = 2, color = "#1d1a16") { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = w; c.beginPath(); c.moveTo(1.5, -from + 2); c.lineTo(1.5, -to + 2); c.stroke(); c.strokeStyle = color; c.beginPath(); c.moveTo(0, -from); c.lineTo(0, -to); c.stroke(); c.restore(); }
  function cable(c, points, w, color = "#3c3831") {
    const p = new Path2D(); p.moveTo(...points[0]); for (let i = 1; i + 2 < points.length; i += 3) p.bezierCurveTo(...points[i], ...points[i + 1], ...points[i + 2]);
    c.save(); c.lineCap = "round"; const s = c.getTransform().a; c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 8 * s; c.shadowOffsetX = 5 * s; c.shadowOffsetY = 9 * s; c.strokeStyle = "#171512"; c.lineWidth = w; c.stroke(p); c.restore();
    c.save(); c.lineCap = "round"; c.strokeStyle = color; c.lineWidth = w * .82; c.stroke(p); c.translate(-w * .15, -w * .18); c.strokeStyle = "rgba(235,225,200,.32)"; c.lineWidth = w * .26; c.stroke(p); c.restore();
  }
  // The light of the cabin: warm at the left, dark at the right; and the fine weave that lies over the panels.
  function light(c, x, y, w, h, stops) {
    c.save(); c.globalCompositeOperation = "source-atop"; const g = c.createLinearGradient(0, 0, 1920, 500); for (const [k, color] of stops ?? [[0, "rgba(255,190,120,.07)"], [.4, "rgba(0,0,0,.08)"], [1, "rgba(0,0,0,.3)"]]) g.addColorStop(k, color);
    c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = tiles().weave; c.fillRect(x, y, w, h); c.restore();
  }
  root.Metal = { TAU, canvas, clouds, step, tiles, ink, circle, box, poly, shade, under, bevel, plate, recess, ridge, screw, screws, label, tag, hazard, lamp, knob, reel, key, round, toggle, needle, cable, light };
})(globalThis);
