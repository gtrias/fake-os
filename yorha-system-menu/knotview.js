"use strict";
/* The knot, drawn in perspective on 1920 x 1080 units. The board has the measured corners: 1150 wide at y 150, 1740 wide at y 960. */
(function (root) {
  const TAU = Math.PI * 2, { W, D } = root.KNOTS, K = .513 / D, S0 = 1740 / 16, H = 2389, Y0 = 960 - H;
  const at = (x, z, h = 0) => { const q = 1 / (1 + K * z); return [960 + x * S0 * q, Y0 + H * q - h * S0 * q * .82, S0 * q]; };
  /** From a point of the picture to the board. */
  const back = (px, py) => { const q = (py - Y0) / H, z = (1 / q - 1) / K; return { x: (px - 960) / (S0 * q), z }; };
  const quad = (c, pts, fill) => { c.beginPath(); pts.forEach((p, i) => { const [x, y] = at(...p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.fillStyle = fill; c.fill(); };
  const sprites = {};
  function ball(name, inner, halo) {
    if (sprites[name]) return sprites[name];
    const k = sprites[name] = document.createElement("canvas"); k.width = k.height = 96; const c = k.getContext("2d"), g = c.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, inner); g.addColorStop(.56, inner); g.addColorStop(.7, halo); g.addColorStop(1, halo.replace(/[\d.]+\)$/, "0)")); c.fillStyle = g; c.fillRect(0, 0, 96, 96); return k;
  }
  const put = (c, k, x, z, r, h = .3) => { const [px, py, s] = at(x, z, h); c.drawImage(k, px - r * s, py - r * s, r * s * 2, r * s * 2); };
  function box(c, x, z, r, h, tones) {
    quad(c, [[x - r, z - r, h], [x + r, z - r, h], [x + r, z + r, h], [x - r, z + r, h]], tones[0]);
    const side = x > 0 ? -1 : 1; quad(c, [[x + side * r, z - r, 0], [x + side * r, z + r, 0], [x + side * r, z + r, h], [x + side * r, z - r, h]], tones[2]);
    quad(c, [[x - r, z - r, 0], [x + r, z - r, 0], [x + r, z - r, h], [x - r, z - r, h]], tones[1]);
  }
  const ringAt = (c, x, z, r, col, w, h = 0) => { const [px, py, s] = at(x, z, h); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(px, py, r * s, r * s * .8, 0, 0, TAU); c.stroke(); };
  /* The core is a ball of thread: turns of pale and dark thread, and loose loops around it. */
  function core(c, G) {
    const k = G.core, [x, y, s] = at(k.x, k.z, .75), r = .5 * s, t = G.t, white = k.flash > 0;
    ringAt(c, k.x, k.z, 1.5 + (t * .8 % 1) * 1.6, `rgba(70,68,54,${.4 * (1 - t * .8 % 1)})`, 2);
    c.fillStyle = "rgba(30,28,20,.25)"; c.beginPath(); c.ellipse(...at(k.x, k.z).slice(0, 2), r * 1.1, r * .5, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = white ? "#fffdf0" : "#37342b"; c.fill(); c.clip(); c.strokeStyle = white ? "#fff" : "#e9e2bf"; c.lineWidth = r * .15;
    for (let i = -3; i < 4; i++) { c.beginPath(); c.ellipse(x + i * r * .1, y + i * r * .34, r * 1.15, r * .34, Math.sin(t * .7) * .5 + .3, 0, TAU); c.stroke(); } c.restore();
    c.strokeStyle = "rgba(255,250,224,.9)"; c.lineWidth = 3.2; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x, y, r * 1.42, r * (.25 + .24 * i), i * .52 + t * .9, 0, TAU); c.stroke(); }
    if (G.phase === "play") { c.strokeStyle = "rgba(60,56,44,.25)"; c.lineWidth = 7; c.beginPath(); c.arc(x, y, r * 1.75, 0, TAU); c.stroke(); c.strokeStyle = "#c86048"; c.beginPath(); c.arc(x, y, r * 1.75, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, k.hp / k.max)); c.stroke(); }
  }
  /* The visitor is a darning needle: long, faceted, with an eye. */
  function needle(c, G) {
    if (G.safe > 0 && G.safe % .16 < .07) return;
    const s = G.ship, f = (a, d, h) => [s.x + Math.cos(s.to + a) * d, s.z + Math.sin(s.to + a) * d, h], tip = f(0, .74, .3), l = f(2.5, .4, .22), r = f(-2.5, .4, .22), tail = f(Math.PI, .56, .3), top = f(Math.PI, .12, .6);
    c.lineJoin = "round"; c.strokeStyle = "#4a473b"; c.lineWidth = 6; c.beginPath(); [tip, l, tail, r].forEach((p, i) => { const [x, y] = at(...p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.stroke();
    c.fillStyle = "rgba(30,28,20,.3)"; c.beginPath(); c.ellipse(...at(s.x, s.z).slice(0, 2), 34, 15, 0, 0, TAU); c.fill();
    quad(c, [tip, top, l], "#ffffff"); quad(c, [tip, top, r], "#b4b2a6"); quad(c, [tail, top, l], "#cfcdc0"); quad(c, [tail, top, r], "#7f7d72");
    const [x, y, q] = at(...f(Math.PI, .16, .5)); c.fillStyle = "#33312a"; c.beginPath(); c.arc(x, y, q * .07, 0, TAU); c.fill();
    c.strokeStyle = "rgba(250,246,226,.8)"; c.lineWidth = 2; c.beginPath(); const e = at(...tail), w = at(...f(Math.PI + Math.sin(G.t * 5) * .3, 1.1, .15)); c.moveTo(e[0], e[1]); c.quadraticCurveTo((e[0] + w[0]) / 2 + 9, (e[1] + w[1]) / 2, w[0], w[1]); c.stroke();
  }
  function draw(c, G, o = {}) {
    c.fillStyle = "#454338"; c.fillRect(-960, -540, 3840, 2160);
    let n = 7; const r = () => (n = (n * 48271) % 2147483647) / 2147483647;
    c.fillStyle = "#e9e5d0"; for (let i = 0; i < 46; i++) { const k = 2 + r() * 4; c.globalAlpha = .3 + r() * .6; c.fillRect(((r() * 2100 + G.t * (o.calm ? 0 : 6 + r() * 14)) % 2100) - 90, r() * 1080, k, k); } c.globalAlpha = 1;
    const dark = G.light < 60;
    c.save();
    if (dark) { c.fillStyle = "#050504"; c.fillRect(-960, -540, 3840, 2160); c.fillStyle = "#cfccbb"; for (let i = 0; i < 24; i++) c.fillRect(r() * 1920, r() * 1080, 3, 3);
      c.beginPath(); const [x, y, s] = at(G.ship.x, G.ship.z); c.ellipse(x, y, G.light * s, G.light * s * .92, 0, 0, TAU); c.save(); c.clip(); }
    const top = at(0, D)[1], low = at(0, 0)[1], g = c.createLinearGradient(0, top, 0, low); g.addColorStop(0, "#bab896"); g.addColorStop(1, "#c8c6a8");
    quad(c, [[-W, 0, 0], [W, 0, 0], [W, 0, -.14], [-W, 0, -.14]], "#77745f"); quad(c, [[-W, 0], [W, 0], [W, D], [-W, D]], g);
    c.strokeStyle = "rgba(96,92,72,.28)"; c.lineWidth = 2; for (const z of [.35, D - .35]) { c.beginPath(); c.moveTo(...at(-W, z)); c.lineTo(...at(W, z)); c.stroke(); for (let x = -W + .4; x < W; x += .8) quad(c, [[x, z - .06], [x + .16, z - .06], [x + .16, z + .06], [x, z + .06]], "rgba(80,76,58,.4)"); }
    if (dark) c.restore();
    if (dark) for (const k of G.nodes) {
      const e = .62; if (k.lit) { const [x, y, s] = at(k.x, k.z), gl = c.createRadialGradient(x, y, 0, x, y, s * 1.7); gl.addColorStop(0, "rgba(255,255,248,1)"); gl.addColorStop(.35, "rgba(255,255,248,.75)"); gl.addColorStop(1, "rgba(255,255,248,0)"); c.fillStyle = gl; c.fillRect(x - s * 2, y - s * 2, s * 4, s * 4); }
      const p = [[k.x - e, k.z - e], [k.x + e, k.z - e], [k.x + e, k.z + e], [k.x - e, k.z + e]].map((q) => at(...q)); c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = k.lit ? "#fffef6" : "rgba(210,208,192,.4)"; c.fill(); c.strokeStyle = "#f4f2e4"; c.lineWidth = 4; c.stroke();
      if (!k.lit) { c.save(); c.clip(); c.lineWidth = 2; c.strokeStyle = "rgba(244,242,228,.6)"; const [x, y] = at(k.x, k.z); for (let i = -90; i < 90; i += 11) { c.beginPath(); c.moveTo(x + i - 60, y + 60); c.lineTo(x + i + 60, y - 60); c.stroke(); } c.restore(); }
      const [x, y] = at(k.x, k.z + 2.4); c.fillStyle = "#f2f0e2"; c.font = "500 26px Sargit, sans-serif"; c.textAlign = "center"; c.fillText(k.lit ? "Sight: found" : "Sight", x, y);
    }
    c.restore();
    if (!dark) {
      for (const b of G.beams) { const L = 17, hot = b.t >= 1 && b.t < 1.9, w = hot ? .13 : .025, p = (d, s) => [G.core.x + Math.cos(b.a) * d - Math.sin(b.a) * s, G.core.z + Math.sin(b.a) * d + Math.cos(b.a) * s, .2]; c.save(); c.beginPath(); [[-W, 0], [W, 0], [W, D], [-W, D]].forEach((q, i) => { const [x, y] = at(...q); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.clip(); if (hot) { quad(c, [p(0, -w * 2.6), p(L, -w * 2.6), p(L, w * 2.6), p(0, w * 2.6)], "rgba(240,90,64,.35)"); quad(c, [p(0, -w), p(L, -w), p(L, w), p(0, w)], "#ffe9d0"); } else quad(c, [p(0, -w), p(L, -w), p(L, w), p(0, w)], "#d8583e"); c.restore(); }
      const list = [{ z: G.core.z, f: () => { if (G.phase !== "won") core(c, G); else { const k = Math.min(1, G.since / .7); ringAt(c, G.core.x, G.core.z, k * 4.2, `rgba(224,96,74,${1 - k})`, 5); const [x, y, s] = at(G.core.x, G.core.z); c.fillStyle = `rgba(232,120,96,${.35 * (1 - k)})`; c.beginPath(); c.ellipse(x, y, k * 4.2 * s, k * 3.4 * s, 0, 0, TAU); c.fill(); } } }, { z: G.ship.z, f: () => { if (G.phase !== "lost") needle(c, G); } }];
      for (const b of G.blocks) list.push({ z: b.z, f: () => box(c, b.x, b.z, .55, .8, b.flash > 0 ? ["#fffdf0", "#fff", "#eee"] : ["#38342b", "#1f1c17", "#2a2720"]) });
      for (const b of G.burrs) list.push({ z: b.z, f: () => { const h = .8, tone = b.flash > 0 ? ["#fff", "#f4f2e6", "#eee"] : ["#d8d6c8", "#8b897d", "#5f5d53"], a = G.t * .8 + b.a, p = [0, 1, 2].map((i) => [b.x + Math.cos(a + i * TAU / 3) * .46, b.z + Math.sin(a + i * TAU / 3) * .46, .15]), q = [b.x, b.z, h]; p.map((v, i) => [v, p[(i + 1) % 3], tone[i]]).sort((m, k) => m[0][1] + m[1][1] < k[0][1] + k[1][1] ? 1 : -1).forEach(([m, k, col]) => quad(c, [m, k, q], col)); } });
      list.sort((m, k) => k.z - m.z).forEach((e) => e.f());
      const cold = ball("cold", "#280048", "rgba(52,8,84,.45)"), warm = ball("warm", "#fb7a22", "rgba(250,110,30,.45)");
      for (const d of G.dots) put(c, d.warm ? warm : cold, d.x, d.z, .33);
      c.lineCap = "round"; for (const s of G.shots) { const p = at(s.x, s.z, .3), q = at(s.x - Math.cos(s.a) * .62, s.z - Math.sin(s.a) * .62, .3), w = p[2] * (.1 + s.w * .05); c.strokeStyle = "rgba(255,226,140,.45)"; c.lineWidth = w * 2.1; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.strokeStyle = "#fffdf2"; c.lineWidth = w; c.stroke(); }
    } else { needle(c, G); }
    for (const p of G.sparks) { const [x, y, s] = at(p.x, p.z, Math.max(0, p.h)), k = s * .09; c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.warm ? "#e8694a" : "#35322a"; c.fillRect(x - k / 2, y - k / 2, k, k); } c.globalAlpha = 1;
    if (!dark && G.phase !== "lost" && G.phase !== "won") { const [x, y] = at(G.ship.x, G.ship.z), s = Math.max(0, G.clock); c.font = `500 ${o.near ? 46 : 27}px Sargit, sans-serif`; c.textAlign = "left"; const text = G.timed ? `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}:${String(Math.floor(s * 100 % 100)).padStart(2, "0")}` : "no clock"; c.fillStyle = "rgba(60,56,44,.55)"; c.fillText(text, x + 62, y + 12); c.fillStyle = "#fbf8e8"; c.fillText(text, x + 60, y + 10); }
    const v = c.createRadialGradient(960, 540, 480, 960, 540, 1180); v.addColorStop(0, "rgba(20,18,12,0)"); v.addColorStop(1, "rgba(20,18,12,.34)"); c.fillStyle = v; c.fillRect(-960, -540, 3840, 2160);
  }
  root.KNOTVIEW = { draw, at, back };
})(window);
