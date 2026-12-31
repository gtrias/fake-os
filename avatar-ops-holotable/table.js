"use strict";
/* The table, in the units of the frame turned the right way round (1280 x 716). */
(function (root) {
  const G = root.GROUND, L = root.GLASS, { clamp } = G, TAU = Math.PI * 2, W = 1280, H = 716;
  const CYAN = "#3fe0cc", YELLOW = "#c9c22a", ORANGE = "#f39a22";
  const font = (c, n, w = 700) => { c.font = `${w} ${n}px Threshold, 'Arial Narrow', sans-serif`; };
  function room() {
    const cv = L.make(W, H), c = cv.getContext("2d"); let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1a2226"); g.addColorStop(.32, "#10181c"); g.addColorStop(1, "#070c10"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.filter = "blur(2px)"; c.fillStyle = "#222c30"; c.fillRect(0, 96, W, 6); c.fillRect(0, 142, W, 40); c.fillStyle = "#0b1114"; c.fillRect(0, 182, W, 10); c.fillStyle = "#1c2529"; c.fillRect(0, 222, W, 58); c.fillStyle = "#2a3539"; c.fillRect(0, 278, W, 4);
    c.fillStyle = "#1b2428"; c.beginPath(); c.moveTo(880, 0); c.lineTo(1050, 0); c.lineTo(1040, 90); c.lineTo(900, 96); c.fill(); c.strokeStyle = "#2b363a"; c.lineWidth = 16; c.beginPath(); c.moveTo(800, 45); c.lineTo(740, 116); c.lineTo(410, 122); c.stroke();
    c.shadowColor = "#dffcff"; c.shadowBlur = 14; c.fillStyle = "#e9fbfb"; for (const [x, w, y] of [[0, 90, 180], [150, 210, 186], [440, 250, 190], [728, 250, 194], [1010, 262, 198]]) c.fillRect(x, y, w, 11); c.shadowBlur = 0;
    c.fillStyle = "#0a1013"; c.beginPath(); c.moveTo(338, 52); c.lineTo(376, 6); c.lineTo(650, -4); c.lineTo(652, 14); c.lineTo(420, 74); c.fill(); c.fillStyle = "#3d494c"; c.beginPath(); c.moveTo(360, 50); c.lineTo(520, 0); c.lineTo(640, 0); c.lineTo(412, 66); c.fill();
    for (let i = 0; i < 26; i++) { c.fillStyle = "rgba(225,240,240,.5)"; c.fillRect(376 + i * 10, 44 - i * 2.4, 5, 12); c.fillStyle = "#e6f4f4"; c.fillRect(6 + i * 13, 171, 8, 6); }
    c.fillStyle = "#05090c"; c.fillRect(646, 408, 156, 170); for (const y of [470, 512]) { c.fillStyle = "#26302e"; c.fillRect(650, y, 148, 4); } const r = L.lcg(11); for (let i = 0; i < 22; i++) { c.fillStyle = ["#6f7a68", "#3c4640", "#8a8f7c", "#2a3230"][r() * 4 | 0]; c.beginPath(); c.ellipse(660 + r() * 130, (r() < .5 ? 460 : 503) - r() * 6, 4 + r() * 12, 5 + r() * 8, 0, 0, TAU); c.fill(); }
    c.fillStyle = "#1a2a36"; c.fillRect(214, 426, 64, 76); c.fillStyle = "#dfeef8"; c.fillRect(214, 498, 66, 6); c.fillStyle = "#12181c"; c.fillRect(838, 290, 20, 330); c.fillRect(200, 290, 14, 300);
    c.fillStyle = "#0c1a4c"; c.beginPath(); c.moveTo(1018, 466); c.lineTo(1118, 462); c.lineTo(1110, 552); c.lineTo(1024, 560); c.fill(); for (let i = 0; i < 30; i++) { c.fillStyle = ["#3f7fd0", "#48c868", "#8fb8e8"][r() * 3 | 0]; c.fillRect(1026 + r() * 80, 472 + r() * 74, 4 + r() * 14, 2.5); }
    c.fillStyle = "#c8d6d8"; c.fillRect(1010, 380, 44, 22);
    c.filter = "none"; g = c.createLinearGradient(0, 560, 0, H); g.addColorStop(0, "rgba(8,22,20,0)"); g.addColorStop(.4, "#0a1a18"); g.addColorStop(1, "#0d2a24"); c.fillStyle = g; c.fillRect(0, 560, W, 160);
    c.strokeStyle = "rgba(70,190,130,.30)"; c.lineWidth = 1; for (let i = 0; i < 70; i++) { c.beginPath(); c.moveTo(-200 + i * 26, H); c.lineTo(180 + i * 14, 622); c.stroke(); } return cv;
  }
  /** Rectangle with a border and a thin foot that ends on the ground. */
  function banner(c, x, y, w, h, big, small, foot, color, k, live) {
    c.strokeStyle = c.fillStyle = color; c.lineWidth = (live ? 3 : 2) * k; const top = y - h - 24 * k, left = x + 4 * k; c.fillStyle = "rgba(4,26,26,.62)"; c.fillRect(left, top, w, h); if (live) { c.globalAlpha = .28; c.fillStyle = color; c.fillRect(left, top, w, h); c.globalAlpha = 1; }
    c.strokeRect(left, top, w, h); c.fillStyle = color; c.beginPath(); c.moveTo(left, top + h); c.lineTo(left + 9 * k, top + h); c.lineTo(x, y); c.fill(); c.textAlign = "left"; font(c, 25 * k); c.fillText(big, left + 5 * k, top + 24 * k); font(c, 13 * k); c.fillText(small, left + 5 * k, top + 39 * k); c.fillRect(left, top + h - 18 * k, w, 1.5 * k); font(c, 12 * k); c.fillText(foot, left + 5 * k, top + h - 5 * k);
  }
  function under(c, cam, t) {
    const rim = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; rim.push([.5 + .45 * Math.cos(a), .5 + .46 * Math.sin(a)]); }
    const draw = (m) => { c.beginPath(); rim.forEach(([u, v], i) => { const [x, y] = cam.to(u, v, m); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    c.fillStyle = "rgba(112,78,48,.62)"; draw(-62); c.fill(); c.save(); c.clip(); c.strokeStyle = "rgba(176,132,84,.34)"; c.lineWidth = 1.2; for (let i = 0; i < 22; i++) { c.beginPath(); for (let j = 0; j <= 20; j++) { const u = j / 20, v = i / 21, [x, y] = cam.to(u, v, -62 + 14 * G.noise(u * 6, v * 9)); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.restore();
    for (let i = 0; i < 48; i += 3) { const [u, v] = rim[i], a = cam.to(u, v, 6), b = cam.to(u, v, -86 - 20 * G.hash(i, 3)), col = i % 4 ? YELLOW : CYAN; c.fillStyle = col; c.globalAlpha = .22; c.fillRect(a[0] - 6, a[1], 12, b[1] - a[1]); c.globalAlpha = .7; c.fillRect(a[0] - 6, a[1], 1.5, b[1] - a[1]); font(c, 11); c.textAlign = "left"; c.fillText(String(10 + i), a[0] - 4, b[1] - 6); } c.globalAlpha = 1;
  }
  /** Two bodies on two ways round the isle, and the wedge of stripes: the beam of a pass. */
  function orbits(c, S, t, k, front) {
    const E = [4, 246, 354, 61], at = (a, s = 1) => [E[0] + E[2] * s * Math.cos(a), E[1] + E[3] * s * Math.sin(a)];
    if (!front) {
      const on = S.running === 0; c.save(); c.beginPath(); c.moveTo(82, 14); c.lineTo(372, 91); c.quadraticCurveTo(190, 150, 0, 158); c.lineTo(0, 88); c.closePath(); c.clip(); for (let i = 0; i < 10; i++) { c.fillStyle = on && (t * 8 | 0) % 10 === i ? "#f4f06a" : "#a9a51e"; c.fillRect(0, 18 + i * 16.6, 380, 9); } c.restore();
      c.strokeStyle = "#3fb8b8"; c.lineWidth = 1.6; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(30, 0); c.lineTo(372, 91); c.stroke(); c.setLineDash([]);
      c.strokeStyle = ORANGE; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-4, 159); c.quadraticCurveTo(190, 150, 372, 91); c.quadraticCurveTo(460, 60, 572, -6); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(417, 78); c.lineTo(417, 119); c.moveTo(541, 14); c.lineTo(541, 58); c.stroke();
      const q = S.running === 1 ? S.pass[1] : (t * .02) % 1, px = q * 560, py = px < 372 ? 159 - 68 * (px / 372) ** 1.7 : 91 - (px - 372) * .46; L.glow(c, px, py, 20, "255,190,90", .9);
      c.save(); c.translate(425, 92); c.rotate(-.42); c.fillStyle = "#e6d63a"; c.textAlign = "left"; font(c, 17 * k); c.fillText("PASSES OVERHEAD", 0, 0); font(c, 11 * k); c.fillText("TWO TODAY", 0, 14 * k); c.restore();
      return;
    }
    c.lineCap = "round"; const spin = S.running === 0 ? S.pass[0] * TAU : t * .10; c.strokeStyle = "#c8b820"; c.lineWidth = 2; c.beginPath(); c.ellipse(E[0], E[1] - 10, E[2] - 6, E[3] + 24, .05, -1.1, -.25); c.stroke(); c.beginPath(); c.ellipse(E[0], E[1] - 6, E[2] - 14, E[3] - 4, 0, .35, 1.2); c.stroke();
    for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + i / 60 * Math.PI, b = a + Math.PI / 58, w = 4 + 11 * Math.exp(-((Math.abs(a) / .5) ** 2)) + (a < 0 ? 5 * (1 + a / 1.6) : 0); c.strokeStyle = "#2fd6cb"; c.lineWidth = w; c.beginPath(); c.moveTo(...at(a)); c.lineTo(...at(b)); c.stroke(); }
    L.glow(c, ...at(Math.sin(spin) * 1.2), 34, "150,255,250", .85); c.fillStyle = "#58f0e4"; c.beginPath(); c.ellipse(354, 260, 17, 25, .25, 0, TAU); c.fill(); c.lineCap = "butt";
  }
  function signs(c, S, k, note) {
    const ok = S.phase === "found"; c.save(); c.transform(1, -.10, 0, 1, 0, 0); c.fillStyle = "#1022d8"; c.fillRect(0, 372, 42, 40); c.fillStyle = ok ? "#40f850" : S.phase === "search" ? "#e8c832" : "#40f850"; c.fillRect(42, 372, 58 * Math.max(1, k * .8), 40); c.fillStyle = "#06300a"; c.textAlign = "center"; font(c, 21); c.fillText(ok ? "FOUND" : S.phase === "search" ? "LOST" : "CALM", 42 + 29 * Math.max(1, k * .8), 400); c.fillStyle = "#3a48ff"; font(c, 26); c.fillText("4c", 22, 362); c.restore();
    c.textAlign = "left"; c.fillStyle = "#38b8ae"; font(c, 13, 500); c.fillText("GROUND", 234, 366); c.fillText("IN METRES, 4 BY 11", 234, 382); for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) c.fillText(String(Math.round(G.height(.15 + j * .22, .08 + i * .08))).padStart(3, "0"), 236 + j * 27, 402 + i * 17);
    const x = 632; c.fillStyle = "rgba(6,14,14,.55)"; c.fillRect(x - 6, 512, 232, 64 + 10 * (k - 1)); c.fillStyle = "#2fc0c4"; for (let i = 0; i < 18; i++) { c.beginPath(); c.moveTo(x + i * 4, 536); c.lineTo(x + 2.4 + i * 4, 536); c.lineTo(x + 5 + i * 4, 524); c.lineTo(x + 2.6 + i * 4, 524); c.fill(); } c.fillStyle = "#e4dc36"; font(c, 16 * k); c.fillText("ISLE OF CARROW", x, 554 + 4 * (k - 1)); font(c, 13 * k, 500); c.fillText(note, x, 571 + 14 * (k - 1));
  }
  function flags(c, S, cam, k, listed) {
    const done = S.phase === "search" || S.phase === "found", all = G.MARKS.map((m) => ({ ...m, kind: "mark", h: Math.round(G.height(m.u, m.v)) }));
    if (!done) for (const [u, v] of [[.10, .62], [.17, .60], [.36, .22], [.49, .30], [.63, .30], [.90, .50]]) all.push({ u, v, h: Math.round(G.height(u, v)), kind: "post" });
    if (done && S.pass.every((p) => p === 1)) all.push(...S.spots.map((s) => ({ ...s, kind: "spot" }))); if (listed) all.push({ ...S.flag, kind: "flag", h: Math.round(G.height(S.flag.u, S.flag.v)) });
    const at = all.map((m) => ({ m, p: cam.to(m.u, m.v, Math.max(0, G.height(m.u, m.v)) + 6) })).sort((a, b) => b.p[2] - a.p[2]), hits = [];
    for (const { m, p } of at) {
      const s = k * clamp(1.6 / p[2], .7, 1.3);
      if (m.kind === "mark") { const w = Math.max(56, m.name.length * 8.0 + 8) * s; banner(c, p[0], p[1], w, 58 * s, String(m.h), m.name, "MARK", YELLOW, s); }
      else if (m.kind === "post") banner(c, p[0], p[1], 46 * s, 60 * s, String(m.h), "POST", `${Math.round(m.u * 10)}/${Math.round(m.v * 10)}`, "#38b8a4", s);
      else if (m.kind === "spot") { banner(c, p[0], p[1], 58 * s, 72 * s, String(m.n), `${m.h} M`, "ECHO", CYAN, s); hits.push({ ...m, x: p[0] + 4 * s, y: p[1] - 96 * s, w: 58 * s, h: 96 * s }); }
      else { const col = S.phase === "found" ? "#7cff6a" : "#ffffff"; c.strokeStyle = c.fillStyle = col; c.lineWidth = 2.5 * k; c.beginPath(); c.ellipse(p[0], p[1], 24 * k, 9 * k, 0, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 130 * k); c.stroke(); c.beginPath(); c.moveTo(p[0], p[1] - 130 * k); c.lineTo(p[0] + 62 * k, p[1] - 118 * k); c.lineTo(p[0], p[1] - 104 * k); c.fill(); c.fillStyle = "#06201c"; c.textAlign = "left"; font(c, 14 * k); c.fillText(`${m.h} M`, p[0] + 5 * k, p[1] - 113 * k); }
    }
    return hits;
  }
  root.TABLE = { W, H, room, under, orbits, signs, flags };
})(window);
