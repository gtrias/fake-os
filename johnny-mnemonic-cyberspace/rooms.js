"use strict";
/* Everything drawn in two dimensions: gloves, selector, the layer with the searches, the map, the hotel, the copy house, the upload.
   Positions are those of the 996 x 550 frames; cam() places that plane in the window, and moves the parts closer in a narrow one. */
(() => {
  const S = window.SHAPES, R = window.RULES, F = 1 / 24, TAU = Math.PI * 2;
  let keyed = 1, view = { W: 996, narrow: false }, art = {}, scroll = { ledger: 0, times: 0 }, slide = 0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const lcg = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  const ROUND = '"Gill Sans", "Gill Sans MT", Cabin, "Trebuchet MS", "Liberation Sans", Arial, sans-serif', SANS = 'Helvetica, Arial, "Liberation Sans", sans-serif', TYPE = '"Courier New", "Liberation Mono", Menlo, monospace';

  /* ---- lettering */
  const glyphs = {};
  function strokes(code) { return code.split(" ").filter(Boolean).map((s) => { const sharp = s[0] === "!", n = s.replace("!", ""), p = []; for (let i = 0; i < n.length; i += 2) p.push([+n[i], +n[i + 1]]); return { sharp, p }; }); }
  for (const [k, v] of Object.entries(S.LETTERS)) { const [w, ...rest] = v.split(" "); glyphs[k] = { w: +w, s: strokes(rest.join(" ")) }; }
  const signs = S.SIGNS.map(strokes);
  function trace(c, list, x, y, ux, uy) {
    for (const { sharp, p } of list) { const q = p.map(([a, b]) => [x + a * ux, y + b * uy]), r = uy * 2.1; c.moveTo(...q[0]); for (let i = 1; i < q.length; i++) { if (sharp || i === q.length - 1) c.lineTo(...q[i]); else c.arcTo(...q[i], ...q[i + 1], Math.min(r, Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) / 2, Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) / 2)); } }
  }
  const GAP = 0.25, WIDE = 1.02;
  const measure = (text, h, wide = WIDE) => { let x = 0; for (const ch of text) x += (glyphs[ch] ?? glyphs[" "]).w / 8 * h * wide + h * GAP; return x - h * GAP; };
  /* capitals: y is the top of the letters, h their height */
  function wide(c, text, x, y, h, { color = "#b7bec6", glow = null, weight = 0.165, align = "left", spread = WIDE } = {}) {
    const w = measure(text, h, spread); if (align === "center") x -= w / 2; else if (align === "right") x -= w; c.save(); c.lineWidth = h * weight; c.lineCap = "square"; c.lineJoin = "miter"; c.strokeStyle = color; c.beginPath(); let at = x; for (const ch of text) { const g = glyphs[ch] ?? glyphs[" "]; trace(c, g.s, at, y, h * spread / 8, h / 8); at += g.w / 8 * h * spread + h * GAP; }
    if (glow) { c.shadowColor = glow; c.shadowBlur = h * 0.8 * (c.canvas.unit || 1); c.stroke(); c.shadowBlur = 0; } c.stroke(); c.restore(); return x + w;
  }
  function mark(c, n, x, y, size, color, weight = 0.13) { c.save(); c.strokeStyle = color; c.lineWidth = size * weight; c.lineCap = "square"; c.lineJoin = "miter"; c.beginPath(); trace(c, signs[((n % 20) + 20) % 20], x, y, size / 8, size / 8); c.stroke(); c.restore(); }
  function type(c, text, x, y, font, color, align = "left") { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillText(text, x, y); }
  const poly = (c, p, close = true) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (close) c.closePath(); };
  const glowDot = (c, x, y, r, color, a = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)"); c.save(); c.globalAlpha *= a; c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };

  /* ---- where the plane of the frames goes */
  function cam(stage) {
    const W = view.W, fit = Math.min(1, W / 996); let k = fit, x = 498, y = 275, Y = 275;
    if (stage === "map" && !view.narrow) k = W / 996;
    else if (view.narrow) [k, x, y, Y] = ({ map: [W / 996, 498, 0, 78], lock: [W / 652, 503, 290, 300], plan: [W / 770, 501, 275, 285], desk: [W / 540, 498, 275, 275], shop: [W / 700, 606, 270, 350], machine: [W / 830, 546, 268, 300], page: [W / 610, 506, 286, 275], device: [W / 760, 470, 290, 275] })[stage] ?? [1, 498, 275, 275];
    return { k, ox: W / 2 - x * k, oy: Y - y * k };
  }
  const inside = (c, stage, draw) => { const m = cam(stage); c.save(); c.translate(m.ox, m.oy); c.scale(m.k, m.k); draw(m); c.restore(); };
  const film = (stage, x, y) => { const m = cam(stage); return [(x - m.ox) / m.k, (y - m.oy) / m.k]; };
  const onto = (stage, x, y) => { const m = cam(stage); return [m.ox + x * m.k, m.oy + y * m.k]; };

  /* ---- gloves. side -1 left, 1 right. x, y: where its point goes */
  const paths = {};
  const shape = (d) => (paths[d] ??= new Path2D(d));
  function finger(c, p, w, white, wire, skin) {
    c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = skin; c.lineWidth = w; poly(c, p, false); c.stroke();
    const off = (i, d) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[i][0] - (b[1] - a[1]) / l * d, p[i][1] + (b[0] - a[0]) / l * d]; };
    if (wire) { c.strokeStyle = wire; c.lineWidth = 2; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(...off(1, d * w * 0.56)); c.quadraticCurveTo(...off(2, d * w * 0.86), ...off(3, d * w * 0.74)); c.stroke(); } }
    c.fillStyle = white; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[Math.min(i + 1, p.length - 1)], r = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2, h = [0, 0.56, 0.78, 0.92][i] * w; c.save(); c.translate(...p[i]); c.rotate(r); c.fillRect(-w * 0.43, -h / 2, w * 0.86, h); c.restore(); }
  }
  function glove(c, name, side, x, y, { k = 1, a = 1, white = "#d8e6ee", sheen = "#8fb8d8", cuff = "#2c4c94", skin = "#0c090d", back = "#0a080b", deep = "#1b2a55", turn = 0 } = {}) {
    if (a <= 0.01) return; const g = S.GLOVES[name], own = name === "touch" ? 1 : -1; c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(turn); c.scale(side === own ? k : -k, k); c.translate(-g.at[0], -g.at[1]); c.lineJoin = "round";
    const fill = (d, color) => { c.fillStyle = color; c.fill(shape(d)); }, band = (x0, y0, x1, y1, stops) => { const f = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => f.addColorStop(i / (stops.length - 1), s)); return f; };
    if (name === "open") { g.fingers.forEach((p, i) => finger(c, p, i === 4 ? 34 : 29, white, "#6f8fb4", skin)); fill(g.palm, back); c.fillStyle = white; for (const p of g.fingers.slice(0, 4)) c.fillRect(p[3][0] - 12, p[3][1] - 20, 24, 17); }
    if (name === "fist") { fill(g.sleeve, back); fill(g.side, band(300, 0, 345, 0, ["#1a1014", "#5a4238", "#140d12"])); fill(g.plate, band(246, 0, 306, 0, ["#e6eef2", sheen, "#c4d4de"])); fill(g.thumb, "#1a1216"); c.fillStyle = white; c.fillRect(306, 352, 12, 14); for (const [X, Y] of g.rows) { c.fillStyle = skin; c.fillRect(X - 4, Y, 42, 34); c.fillStyle = white; c.fillRect(X + 24, Y, 12, 30); c.fillStyle = sheen; c.beginPath(); c.ellipse(X + 24, Y + 32, 15, 4, 0, 0, TAU); c.fill(); } }
    if (name === "point") { fill(g.sleeve, back); fill(g.plate, band(170, 0, 240, 0, ["#5a3c2c", "#cfdde6", sheen, "#c8b4a0"])); fill(g.index, band(276, 0, 312, 0, ["#0d0a10", sheen, "#17121c"])); for (const [X, Y, r] of g.knuckles) { c.fillStyle = band(X - r, Y - r, X + r, Y + r, ["#1a1420", "#4a3c3a", "#141018"]); c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); c.strokeStyle = white; c.lineWidth = r * 0.3; c.beginPath(); c.arc(X, Y, r * 0.8, -1.9, 0.2); c.stroke(); } fill(g.bands, white); }
    if (name === "grab") { fill(g.sleeve, back); fill(g.cuff, band(324, 300, 380, 420, ["#6f93c4", cuff, deep])); fill(g.palm, skin); c.strokeStyle = skin; c.lineWidth = 17; c.lineCap = "round"; for (const Y of [206, 232, 262, 292]) { c.beginPath(); c.moveTo(372, Y + 8); c.quadraticCurveTo(410, Y - 8, 440, Y + (Y - 250) * 0.06); c.stroke(); } c.fillStyle = white; for (const [X, Y, w, h, r] of g.bands) { c.save(); c.translate(X, Y); c.rotate(r); c.fillRect(-w / 2, -h / 2, w, h); c.restore(); } }
    if (name === "touch") { g.fingers.forEach((p, i) => finger(c, p, i === 4 ? 27 : 25, white, null, skin)); fill(g.sleeve, back); fill(g.cuff, band(820, 0, 960, 0, ["#0f1a3c", cuff, sheen, cuff])); fill(g.palm, back); c.fillStyle = white; g.fingers.slice(1, 4).forEach((p) => { c.fillRect(p[1][0] - 11, p[1][1] - 7, 22, 13); c.fillRect(p[2][0] - 9, p[2][1] - 6, 18, 9); }); }
    c.restore();
  }
  const HOT = { white: "#e8d8c4", sheen: "#c98a4a", cuff: "#7a3a10", skin: "#120806", back: "#0d0604", deep: "#2a1206" }, COLD = { white: "#dfe8ea", sheen: "#8a8f96", cuff: "#3a3c44", skin: "#0b090c", back: "#09070a", deep: "#1a1b20" }, CYAN = { white: "#d8c4d0", sheen: "#2f8fa0", cuff: "#1a5560", skin: "#07070b", back: "#050508" };
  const small = () => ((view.narrow ? 0.55 : 1) * keyed);

  /* ---- the selector: a tetrahedron, one corner towards us. A flick turns it by a third around its lower corner. */
  const TETRA = [[0, 0, 1], [-0.816, 0.471, -0.333], [0.816, 0.471, -0.333], [0, -0.943, -0.333]];
  const FACE_SIGN = { SLIP: 10, SIGNS: 1, WORLD: 12, START: 6 };
  function selectorAt() { return view.narrow ? { x: 104, y: 462, r: 118 } : { x: view.W / 2 - 498 + 305, y: 438, r: 172 }; }
  function selector(c, G) {
    const at = selectorAt(), n = Math.floor(G.spin + 0.0001), f = ease(G.spin - n) * TAU / 3, u = TETRA[3], yaw = -0.11, tilt = 0.03;
    const spin = (v) => { const d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], co = Math.cos(f), si = Math.sin(f); return v.map((q, i) => q * co + x[i] * si + u[i] * d * (1 - co)); };
    const V = TETRA.map(spin).map(([x, y, z]) => { [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)]; [y, z] = [y * Math.cos(tilt) - z * Math.sin(tilt), z * Math.cos(tilt) + y * Math.sin(tilt)]; const p = 1 + z * 0.1; return [at.x + x * at.r * p, at.y - y * at.r * p, z]; });
    const faces = [[0, 1, 2, "top"], [0, 2, 3, 1], [0, 3, 1, 2], [1, 3, 2, 3]].map(([a, b, d, s]) => ({ q: [a, b, d], s })).filter(({ q: [a, b, d] }) => { const [A, B, D] = [V[a], V[b], V[d]]; return (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) > 40; });
    const name = (i) => FACE_SIGN[R.FACES[(((n + i) % 4) + 4) % 4]];
    c.save(); c.lineJoin = "round";
    for (const { q, s } of faces) {
      const [A, B, D] = q.map((i) => V[i]), front = q.map((i) => V[i]).reduce((a, b) => (a[2] > b[2] ? a : b)), mid = [(A[0] + B[0] + D[0]) / 3, (A[1] + B[1] + D[1]) / 3];
      const g = c.createRadialGradient(front[0], front[1], at.r * 0.08, front[0], front[1], at.r * 1.25); g.addColorStop(0, "#5a56a4"); g.addColorStop(0.2, "#2c2a68"); g.addColorStop(0.6, "#1a1944"); g.addColorStop(1, "#111130"); poly(c, [A, B, D]); c.fillStyle = g; c.fill();
      c.save(); poly(c, [A, B, D]); c.clip(); c.strokeStyle = "rgba(10,10,40,.55)"; c.lineWidth = at.r * 0.03; for (let i = 1; i < 14; i++) { const t = i / 14, a = [mix(A[0], B[0], t), mix(A[1], B[1], t)], b = [mix(A[0], D[0], t), mix(A[1], D[1], t)]; c.setLineDash([at.r * 0.055, at.r * 0.025]); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } c.setLineDash([]);
      /* its sign, on an orange plate */
      const away = [mid[0] - front[0], mid[1] - front[1]], l = Math.hypot(...away) || 1, up = s === "top" ? [0, -1] : [away[0] / l, away[1] / l], size = at.r * 0.2, squeeze = clamp(l / (at.r * 0.42), 0.15, 1); c.translate(front[0] + away[0] * 1.12, front[1] + away[1] * 1.12); c.rotate(Math.atan2(up[0], -up[1])); c.scale(1, squeeze);
      c.fillStyle = "rgba(120,70,22,.85)"; c.fillRect(-size / 2, size * 0.62, size, size * 0.42); c.fillStyle = "rgba(60,30,24,.6)"; c.fillRect(-size / 2, -size * 0.72, size, size * 1.34); c.strokeStyle = "#a8682a"; c.lineWidth = at.r * 0.012; c.strokeRect(-size / 2, -size * 0.72, size, size * 1.34); mark(c, s === "top" ? name(f > 1 ? 1 : 0) : name(s), -size * 0.28, -size * 0.32, size * 0.56, "#d08a34", 0.15); c.restore();
    }
    /* edges of light: they start at each corner and stop half way */
    c.lineCap = "butt"; for (const [i, a] of V.entries()) for (const [j, b] of V.entries()) {
      if (i === j || a[2] < -0.72 || !faces.some(({ q }) => q.includes(i) && q.includes(j))) continue; const near = clamp((a[2] + 0.7) / 1.5), t = 0.2 + 0.36 * near, p = [mix(a[0], b[0], 0.1), mix(a[1], b[1], 0.1)], q = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
      c.globalAlpha = 0.12 + 0.88 * near ** 1.5; c.strokeStyle = "rgba(150,150,255,.32)"; c.lineWidth = at.r * 0.13; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); c.strokeStyle = "#dfe6f6"; c.lineWidth = at.r * 0.042; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke();
    }
    for (const a of V) if (a[2] > 0.1) { c.globalAlpha = clamp(a[2] * 1.4); const arms = V.filter((b) => b !== a).map((b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])), r = at.r * 0.155, w = at.r * 0.021, pts = arms.flatMap(([x, y], i) => [[a[0] + x * r * (y > 0.6 ? 2 : 1.1) + y * w, a[1] + y * r * (y > 0.6 ? 2 : 1.1) - x * w], [a[0] + x * r * (y > 0.6 ? 2 : 1.1) - y * w, a[1] + y * r * (y > 0.6 ? 2 : 1.1) + x * w]]); poly(c, pts); c.fillStyle = "#e4eaf8"; c.fill(); }
    c.restore();
  }
  const slipLines = (G) => { const f = R.faceName(); return f === "WORLD" ? null : f === "SIGNS" ? [["SIGNS", "20"], ["LIT", "9"], ["NAMED", "4"], null, ["RED", "NIGHT"], ["GREEN", "PAPER"], ["STAR", "THREAD"]] : f === "START" ? [["BACK", "TO THE"], ["START", "OF THE"], ["", "STREET"]] : [["FAX", R.SLIP.number], ["FROM", "NUNA"], ["TO", "BRU"], null, ["HOTEL", R.SLIP.hotel], ["ROOM", String(R.SLIP.room)], ["CODE", R.SLIP.code], ["SENT", R.SLIP.time]]; };
  /* the text on the dark block; the city shows it as a texture */
  function panel(G) {
    const [cv, c] = art.panel, key = R.faceName(); if (art.shown === key) return null; art.shown = key; c.fillStyle = "#040509"; c.fillRect(0, 0, 512, 512); const lines = slipLines(G);
    if (!lines) { mark(c, 12, 176, 150, 150, "#dfe8f0", 0.1); return cv; } let y = 92; for (const l of lines) { if (!l) { y += 34; continue; } type(c, l[0], 46, y, `bold 37px ${TYPE}`, "#94683f"); type(c, l[1], 196, y, `bold 37px ${TYPE}`, "#c2936a"); y += 50; } return cv;
  }

  /* ---- pictures made once */
  function atlas() {
    const [cv, c] = sheet(1024, 1024); c.fillStyle = "#000"; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 20; i++) mark(c, i, (i % 8) * 128 + 24, Math.floor(i / 8) * 128 + 24, 80, "#fff", 0.27);
    for (let i = 0; i < 4; i++) mark(c, 7 + i * 3, 40 + i * 112, 512 + 28, 72, "#fff", 0.13); wide(c, "LOOM", 150, 640 + 26, 76, { color: "#fff", weight: 0.22, spread: 1.3 }); c.fillStyle = "#fff"; c.fillRect(790, 660, 130, 88); wide(c, "9", 824, 676, 56, { color: "#000", weight: 0.24 }); return cv;
  }
  function world() {
    const [cv, c] = sheet(1992, 1100); c.scale(2, 2); const g = c.createLinearGradient(0, 0, 60, 550); g.addColorStop(0, "#191150"); g.addColorStop(0.3, "#130e40"); g.addColorStop(0.55, "#0c1430"); g.addColorStop(0.72, "#110b3c"); g.addColorStop(1, "#190a50"); c.fillStyle = g; c.fillRect(0, 0, 996, 550);
    c.strokeStyle = "rgba(120,130,200,.1)"; c.lineWidth = 1; for (let x = 32; x < 996; x += 52.5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 550); c.stroke(); } for (let y = 17; y < 550; y += 45) { c.beginPath(); c.moveTo(0, y); c.lineTo(996, y); c.stroke(); }
    const all = new Path2D(); for (const p of S.MAP) { p.forEach((q, i) => (i ? all.lineTo(q[0], q[1]) : all.moveTo(q[0], q[1]))); all.closePath(); }
    c.save(); c.shadowColor = "#1f8f8c"; c.strokeStyle = "#17565c"; for (const [b, w] of [[56, 3], [30, 3], [14, 2]]) { c.shadowBlur = b; c.lineWidth = w; c.stroke(all); } c.restore(); c.fillStyle = "#0a0503"; c.fill(all, "evenodd"); c.strokeStyle = "#64827f"; c.lineWidth = 1.7; c.lineJoin = "round"; c.stroke(all); return cv;
  }
  const flame = (c, x, y, r, k = 1) => { glowDot(c, x, y, r * 2.6, "rgba(220,90,20,.75)", k); glowDot(c, x, y, r, "rgba(255,190,110,1)", k); c.save(); c.strokeStyle = "rgba(255,170,90,.35)"; c.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); c.stroke(); } c.restore(); };
  function hotel() {
    const [cv, c] = sheet(1992, 1100), rnd = lcg(5), b = (p, q) => p + rnd() * (q - p); c.scale(2, 2); let g = c.createLinearGradient(0, 0, 0, 550); g.addColorStop(0, "#2a0c02"); g.addColorStop(0.45, "#1a0601"); g.addColorStop(1, "#0a0202"); c.fillStyle = g; c.fillRect(0, 0, 996, 550);
    for (let i = 0; i < 46; i++) { const x = b(0, 860), w = b(20, 80), y = b(20, 260); c.fillStyle = `rgba(${b(14, 40) | 0},${b(5, 14) | 0},3,.8)`; c.fillRect(x, y, w, 550 - y); c.fillStyle = "rgba(180,90,30,.18)"; for (let n = 0; n < 9; n++) c.fillRect(x + b(0, w), y + b(0, 200), b(1, 3), b(2, 9)); }
    for (let i = 0; i < 60; i++) { const x = b(0, 840), y = b(0, 420), h = b(20, 110); g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "rgba(230,130,60,0)"); g.addColorStop(0.7, `rgba(240,160,90,${b(0.12, 0.5)})`); g.addColorStop(1, "rgba(240,160,90,0)"); c.fillStyle = g; c.fillRect(x, y, 1.2, h); }
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(190,96,36,${b(0.1, 0.4)})`; c.fillRect(b(0, 840), b(150, 540), b(20, 120), 1); }
    c.fillStyle = "#120502"; c.fillRect(0, 392, 996, 158); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${b(40, 90) | 0},${b(14, 26) | 0},8,.35)`; c.fillRect(b(250, 760), b(395, 545), b(30, 160), b(3, 14)); }
    /* round roof behind, and the lamp on its cone */
    for (const [y, w, h] of [[100, 60, 20], [130, 92, 22], [152, 80, 90]]) { c.fillStyle = "#3a1206"; c.beginPath(); c.ellipse(238, y + h / 2, w / 2, h / 2, 0, 0, TAU); c.fill(); c.fillStyle = "rgba(200,80,30,.3)"; c.fillRect(238 - w / 2, y + h * 0.55, w, 1.5); } poly(c, [[622, 112], [640, 112], [664, 262], [598, 262]]); c.fillStyle = "#3a1005"; c.fill();
    for (let i = 0; i < 8; i++) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(600, 122 + i * 17, 64, 4); } glowDot(c, 630, 85, 60, "rgba(200,80,20,.6)"); g = c.createRadialGradient(626, 82, 2, 630, 85, 32); g.addColorStop(0, "#e8a060"); g.addColorStop(0.3, "#8c3c12"); g.addColorStop(0.8, "#5a2208"); g.addColorStop(1, "#c06a24"); c.fillStyle = g; c.beginPath(); c.arc(630, 85, 32, 0, TAU); c.fill();
    const spire = (x, y, base, y1, lamp) => {
      const s = (y1 - y) / 304; g = c.createLinearGradient(x - base, 0, x + base, 0); g.addColorStop(0, "#7a3a14"); g.addColorStop(0.5, "#5c270c"); g.addColorStop(1, "#2a0e05"); poly(c, [[x, y], [x + base, y1], [x - base, y1]]); c.fillStyle = g; c.fill(); const half = 168 * s, w = base * 0.55; poly(c, [[x, y + 14 * s], [x + w * 0.93, y + half], [x - w * 0.93, y + half]]); c.fillStyle = "#2f1206"; c.fill(); c.save(); c.clip(); c.strokeStyle = "rgba(210,110,44,.55)"; c.lineWidth = 1.6 * s; for (let i = 0; i < 20; i++) { const q = y + 20 * s + i * 8 * s; c.beginPath(); for (let n = -9; n <= 9; n++) c.lineTo(x + n * 7 * s, q + (Math.abs(n) % 2) * 5 * s); c.stroke(); } c.restore();
      c.strokeStyle = "rgba(20,6,2,.8)"; c.lineWidth = 3 * s; for (const d of [-0.62, -0.3, 0.3, 0.62]) { c.beginPath(); c.moveTo(x + d * base * 0.62, y + half + 14 * s); c.lineTo(x + d * base, y1); c.stroke(); } c.fillStyle = "#1c0803"; for (const d of [-0.42, 0, 0.42]) { c.beginPath(); c.roundRect(x + d * base - 9 * s, y + half + 40 * s, 18 * s, 74 * s, [9 * s, 9 * s, 0, 0]); c.fill(); }
      g = c.createLinearGradient(0, y1 - 4, 0, y1 + 30 * s); g.addColorStop(0, "#ffdf9a"); g.addColorStop(0.5, "#e09a3c"); g.addColorStop(1, "#6a3a10"); poly(c, [[x - base * 1.02, y1 - 2 * s], [x - base * 0.45, y1 + 8 * s], [x + base * 1.02, y1 - 2 * s], [x + base * 1.02, y1 + 14 * s], [x - base * 0.45, y1 + 32 * s], [x - base * 1.02, y1 + 12 * s]]); c.fillStyle = g; c.fill(); glowDot(c, x, y1 + 8, base * 1.3, "rgba(220,120,30,.35)");
      poly(c, [[x - base * 0.95, y1 + 34 * s], [x + base * 0.95, y1 + 20 * s], [x + base * 0.2, 560]]); g = c.createLinearGradient(0, y1 + 20, 0, 550); g.addColorStop(0, "rgba(110,46,16,.6)"); g.addColorStop(1, "rgba(30,10,4,0)"); c.fillStyle = g; c.fill(); };
    flame(c, 70, 90, 15); flame(c, 4, 60, 16); spire(172, 68, 103, 372, 30); spire(782, 125, 70, 320, 24);
    /* the tower of shelves at the right, each with a small picture of our own */
    const scenes = [["#26343e", "#8a8a80"], ["#123a4c", "#3f8a5a"], ["#30363c", "#9a9a90"], ["#1a5866", "#b8883a"], ["#2b3440", "#6a7a80"], ["#241a10", "#c8b070"], ["#101a3a", "#7a9ac0"], ["#1c3a50", "#50a0b0"], ["#141030", "#4a6ab8"], ["#16203a", "#b0983a"], ["#1c1c44", "#5a8a3a"], ["#0c2a3a", "#a05a2a"]];
    let n = 0; for (const [y, h] of [[-8, 60], [98, 68], [196, 60], [294, 62], [396, 50], [482, 60]]) for (const [x, w] of [[870, 38], [933, 66]]) {
      const [a, z] = scenes[n++ % 12]; c.fillStyle = "#240804"; c.fillRect(x - 6, y - 8, w + 12, h + 34); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = z; c.globalAlpha = 0.85; const X = x + w / 2, Y = y + h / 2; c.beginPath(); if (n % 4 === 0) { c.arc(X, Y, 17, 0, TAU); c.arc(X, Y, 6, 0, TAU, true); } else if (n % 4 === 1) { c.moveTo(x, y + h); c.quadraticCurveTo(X - 6, Y - 16, X + 12, y + h); } else if (n % 4 === 2) { c.ellipse(X, Y + 8, w * 0.42, h * 0.16, 0.2, 0, TAU); c.rect(X - 2, Y - 18, 3, 26); } else c.ellipse(X, Y, w * 0.3, h * 0.24, 0.5, 0, TAU); c.fill(); c.restore(); }
    for (const y of [10, 98, 182, 270, 356, 446, 530]) { g = c.createLinearGradient(0, y - 16, 0, y + 22); g.addColorStop(0, "#2a0a05"); g.addColorStop(0.55, "#a03018"); g.addColorStop(1, "#3a0e06"); c.fillStyle = g; poly(c, [[822, y + 2], [872, y - 10], [996, y - 22], [996, y + 10], [904, y + 12], [838, y + 16]]); c.fill(); c.fillStyle = "#c0563a"; c.fillRect(904, y + 10, 92, 2.5); }
    c.fillStyle = "rgba(120,60,24,.55)"; c.fillRect(710, -4, 38, 206); c.save(); c.translate(738, 194); c.rotate(-Math.PI / 2); type(c, "NIGHT DESK", 0, 0, `bold 27px ${SANS}`, "#d08048"); c.restore(); for (let i = 0; i < 3; i++) { c.strokeStyle = "#8a6a50"; c.lineWidth = 1.2; c.beginPath(); c.arc(490, 27 + i * 31, 14, 0, TAU); c.stroke(); mark(c, 5 + i * 4, 483, 20 + i * 31, 14, "#c0a890", 0.13); }
    c.fillStyle = "rgba(8,2,0,.3)"; c.fillRect(0, 0, 996, 550); flame(c, 176, 42, 34, 0.75); flame(c, 786, 99, 26, 0.7); return cv;
  }
  /* own sign of the hotel: three feathers in a fan */
  function feathers(c, x, y, s, color, w = 0.09) { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = color; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.translate(0, 0.2); for (const a of [-1.12, 0, 1.12]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, -0.16); c.bezierCurveTo(-0.2, -0.3, -0.13, -0.56, 0, -0.74); c.bezierCurveTo(0.13, -0.56, 0.2, -0.3, 0, -0.16); c.moveTo(0, -0.2); c.lineTo(0, -0.46); c.stroke(); c.restore(); } c.beginPath(); c.moveTo(-0.44, 0.14); c.quadraticCurveTo(0, -0.12, 0.44, 0.14); c.moveTo(-0.3, 0.3); c.quadraticCurveTo(0, 0.1, 0.3, 0.3); c.stroke(); c.restore(); }
  function desk() {
    const [cv, c] = sheet(1992, 1100), rnd = lcg(23), b = (p, q) => p + rnd() * (q - p); c.scale(2, 2); let g = c.createLinearGradient(0, 0, 0, 310); g.addColorStop(0, "#230506"); g.addColorStop(0.7, "#3c0f07"); g.addColorStop(1, "#4a2006"); c.fillStyle = g; c.fillRect(0, 0, 996, 550); for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(${b(60, 150) | 0},${b(20, 50) | 0},14,.16)`; const x = i % 2 ? b(-30, 160) : b(840, 996); c.fillRect(x, b(100, 260), b(4, 20), b(10, 70)); }
    c.fillStyle = "#4a2407"; c.fillRect(382, 0, 246, 288); c.strokeStyle = "#8a5418"; c.lineWidth = 2.4; c.strokeRect(379, -4, 251, 300); c.lineWidth = 1.6;
    for (const [x0, x1] of [[170, 312], [382, 628], [690, 830]]) { c.fillStyle = "rgba(70,34,8,.45)"; c.fillRect(x0, 106, x1 - x0, 158); c.strokeStyle = "#7a4a12"; for (let x = x0; x <= x1; x += 16) { c.beginPath(); c.moveTo(x, 106); c.lineTo(x, 264); c.stroke(); } for (let y = 106; y <= 264; y += 26.3) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); } }
    c.save(); c.beginPath(); c.rect(382, 0, 246, 300); c.clip(); c.strokeStyle = "#b87a28"; c.lineWidth = 3; for (const [x, t, h, m] of [[398, "KILN", 4, 50], [501, "HIGHTOR", 9, 40], [604, "BURDOCK", 3, 40]]) { c.beginPath(); c.arc(x, 174, 38, 0, TAU); c.moveTo(x, 174); c.lineTo(x + Math.sin(h / 12 * TAU) * 20, 174 - Math.cos(h / 12 * TAU) * 20); c.moveTo(x, 174); c.lineTo(x + Math.sin(m / 60 * TAU) * 31, 174 - Math.cos(m / 60 * TAU) * 31); c.stroke(); type(c, t, x, 238, `15px ${ROUND}`, "#b87a28", "center"); } c.restore();
    for (const x of [308, 628]) { g = c.createLinearGradient(x, 0, x + 70, 0); g.addColorStop(0, "#1c0705"); g.addColorStop(0.5, "#3a100a"); g.addColorStop(1, "#160504"); c.fillStyle = g; c.fillRect(x, 0, 70, 306); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${b(30, 110) | 0},${b(14, 34) | 0},16,.3)`; c.fillRect(x + b(0, 64), b(0, 300), b(1, 5), b(10, 50)); } }
    for (const x of [195, 505, 818]) { c.fillStyle = "#d89a54"; c.beginPath(); c.ellipse(x, 35, 54, 6.5, 0, 0, TAU); c.fill(); c.fillStyle = "#fff0c8"; c.beginPath(); c.ellipse(x, 35, 44, 4, 0, 0, TAU); c.fill(); glowDot(c, x, 38, 90, "rgba(200,90,30,.4)"); }
    c.fillStyle = "#190506"; c.fillRect(0, 308, 996, 242); for (let i = 0; i < 330; i++) { c.fillStyle = `rgba(${b(20, 90) | 0},${b(6, 14) | 0},${b(10, 24) | 0},.32)`; const x = b(-20, 996), y = b(312, 550); c.save(); c.translate(x, y); c.rotate(-0.4); c.fillRect(0, 0, b(10, 60), b(1, 6)); c.restore(); } c.fillStyle = "#c0701c"; c.fillRect(0, 307, 996, 2.5); c.fillStyle = "#7a3a10"; c.fillRect(290, 291, 424, 3);
    const neon = (draw) => { c.save(); c.shadowColor = "#c83008"; c.shadowBlur = 26; draw("#8a2c0a", 1); c.restore(); draw("#a84a14", 0.4); };
    neon((k, w) => feathers(c, 510, 396, 116, k, 0.075 * w)); const out = (t, x, y, f, a) => neon((k, w) => { c.font = f; c.textAlign = a; c.strokeStyle = k; c.lineWidth = 2.2 * w; c.strokeText(t, x, y); }); out("TEN PLUMES", 510, 484, `28px ${ROUND}`, "center"); out("HOTEL", 510, 522, `38px ${ROUND}`, "center"); out("COME IN", 752, 402, `46px ${ROUND}`, "center"); neon((k, w) => { for (let i = 0; i < 4; i++) mark(c, 3 + i * 4, 104 + i * 64, 364, 40, k, 0.13 * w); }); c.fillStyle = "rgba(4,0,2,.2)"; c.fillRect(0, 0, 996, 550); return cv;
  }
  /* one tile of the blue net: an equilateral triangle, side 324 */
  function tile() {
    const s = 324, h = s * 0.866, [cv, c] = sheet(s * 2, Math.ceil(h * 2)), rnd = lcg(61); c.scale(2, 2); poly(c, [[s / 2, 0], [s, h], [0, h]]); c.fillStyle = "#060d2c"; c.fill(); c.save(); c.clip(); c.lineCap = "round"; const dir = [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)]);
    for (let turn = 0; turn < 3; turn++) { c.save(); c.translate(s / 2, h * 2 / 3); c.rotate(turn * TAU / 3); const r = lcg(61); for (let i = 0; i < 64; i++) { let a = Math.floor(r() * 6), x = (r() - 0.5) * s, y = r() * h * 0.4 - 4; for (let k = 0; k < 4; k++) { c.strokeStyle = ["#1f56a4", "#17407e", "#1b4a90", "#123266"][k]; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + k * 5); let X = x, Y = y + k * 5, b = a; for (let n = 0; n < 5; n++) { const l = 8 + (i * 7 + n * 5) % 17; X += dir[b][0] * l; Y += dir[b][1] * l; c.lineTo(X, Y); b = (b + ((i + n) % 2 ? 1 : 5)) % 6; } c.stroke(); } } c.restore(); }
    c.restore(); for (let i = 0; i < 15; i++) { const v = rnd(), u = Math.sqrt(rnd()), x = s / 2 + (v - 0.5) * u * s * 0.92, y = u * h * 0.96; glowDot(c, x, y, 9, "rgba(200,225,255,.95)"); c.fillStyle = "#e6f0ff"; c.fillRect(x - 1.6, y - 1.6, 3.2, 3.2); } c.strokeStyle = "rgba(70,130,220,.6)"; c.lineWidth = 1; poly(c, [[s / 2, 0], [s, h], [0, h]]); c.stroke(); return cv;
  }
  /* the same triangle copied over its sides, in the order in which it unfolds */
  const FOLDS = (() => {
    const s = 324, h = s * 0.866, first = [[540, -2], [702, h - 2], [378, h - 2]], out = [{ p: first, from: null, depth: 0 }], key = (p) => p.reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]).map((v) => Math.round(v / 24)).join(), seen = new Set([key(first)]);
    for (let i = 0; i < out.length; i++) for (let e = 0; e < 3; e++) { const { p, depth } = out[i], a = p[e], b = p[(e + 1) % 3], q = p[(e + 2) % 3], m = [a[0] + b[0] - q[0], a[1] + b[1] - q[1]], n = [m, b, a], x = (m[0] + a[0] + b[0]) / 3, y = (m[1] + a[1] + b[1]) / 3; if (x < -420 || x > 1420 || y < -160 || y > 720 || seen.has(key(n))) continue; seen.add(key(n)); out.push({ p: n, from: q, depth: depth + 1 }); } return out;
  })();
  function net(c, open) {
    const deep = Math.max(...FOLDS.map((f) => f.depth)); for (const { p, from, depth } of FOLDS) {
      const t = depth ? clamp(open ** 1.6 * (deep + 1.6) - depth + 0.6, 0, 1.6) / 1.6 : 1; if (t <= 0) continue; const k = depth ? -Math.cos(ease(t) * Math.PI) : 1, [m, b, a] = p, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], top = [mid[0] + (m[0] - mid[0]) * k, mid[1] + (m[1] - mid[1]) * k];
      c.save(); const ux = [(b[0] - a[0]) / 324, (b[1] - a[1]) / 324], uy = [(mid[0] - top[0]) / 280.6, (mid[1] - top[1]) / 280.6], o = [top[0] - ux[0] * 162, top[1] - ux[1] * 162]; c.transform(ux[0], ux[1], uy[0], uy[1], o[0], o[1]); c.drawImage(art.tile, 0, 0, 324, 280.6); if (k < 0.98) { c.globalAlpha = (1 - Math.abs(k)) * 0.6; poly(c, [[162, 0], [324, 280.6], [0, 280.6]]); c.fillStyle = k < 0 ? "#04061a" : "#060a28"; c.fill(); } c.restore(); }
  }
  function prepare() { art = { atlas: atlas(), map: world(), panel: sheet(512, 512), hotel: hotel(), desk: desk(), tile: tile(), shown: null }; panel({}); return { atlas: art.atlas, map: art.map, panel: art.panel[0] }; }

  /* ---- the layer over the rooms: title, bars, columns of figures, arrows */
  const title = (c, text, found, { color = "#b4bac2", glow = "#5f7fb8", y = 45 } = {}) => { const n = view.narrow, h = n ? 11.5 : 17, x = n ? 18 : Math.max(18, view.W / 2 - 408); const end = wide(c, text, x, n ? 30 : y, h, { color }); if (found) wide(c, found, end + h * 1.05, n ? 30 : y, h, { color: "#bcc6d6", glow }); };
  const ARROWS = [[-1, -1], [0, -1], [1, -1], [-1, 0], null, [1, 0], [-1, 1], [0, 1], [1, 1]];
  const pads = () => ({ x: Math.max(18, view.W / 2 - 408), y: 425, s: 25.6 });
  function layer(c, G, ring, color = "#9c8f98", back = "#0a070b") {
    if (view.narrow) return; const L = pads().x, X = Math.min(view.W - 128, view.W / 2 + 370), rnd = lcg(Math.floor(G.clock * 8) * 13 + 5), n = (k) => Array.from({ length: k }, () => Math.floor(rnd() * 10)).join(""); c.save(); c.fillStyle = color; c.fillRect(L - 21, 37, 3.4, 466); c.fillRect(X + 60, 34, 3.4, 469);
    wide(c, "TIE", X - 26, 40, 12, { color, weight: 0.24, spread: 0.8 }); for (let i = 0; i < 2; i++) mark(c, 8 + i * 5, X + 16 + i * 15, 40, 12, color, 0.18); c.fillRect(X - 26, 55, 70, 4); type(c, "v0.9", X, 77, `bold 13px ${ROUND}`, color);
    const f = `bold 9.5px ${TYPE}`, heavy = (t, x, y, font) => { type(c, t, x, y, font, color); c.strokeStyle = color; c.lineWidth = 0.8; c.strokeText(t, x, y); }; for (const [name, y, rows] of [["WARP", 143, 2], ["WEFT", 225, 4], ["KNOT", 330, 5]]) { type(c, name, X, y, `bold 11px ${ROUND}`, color); for (let i = 0; i < rows; i++) heavy(n(8), X, y + 12 + i * 11.6, f); } "XYZ".split("").forEach((a, i) => heavy(`${a} (${n(4)} ${n(4)})`, X - 32, 468 + i * 11.6, f));
    ["height:", "the place", `in ring ${ring}`].forEach((t, i) => heavy(t, L, 382 + i * 14, `900 15px ${ROUND}`));
    const p = pads(); ARROWS.forEach((a, i) => { const x = p.x + (i % 3) * p.s, y = p.y + Math.floor(i / 3) * p.s; c.fillStyle = color; c.fillRect(x, y, p.s - 2, p.s - 2); if (!a) return; c.save(); c.translate(x + p.s / 2 - 1, y + p.s / 2 - 1); c.fillStyle = back; if (a[0] && a[1]) { c.scale(a[0], a[1]); poly(c, [[7, 7], [-7, 7], [7, -7]]); c.fill(); } else { c.rotate(Math.atan2(a[1], a[0])); poly(c, [[7, 0], [0, -5.4], [0, 5.4]]); c.fill(); c.fillRect(-7, -1.6, 8, 3.2); } c.restore(); }); c.restore();
  }
  const blink = (t, from) => t > from && (Math.floor((t - from) / F / 4.5) % 2 === 0 || t > from + 1.1);

  /* ---- S2, the map */
  const PAD = [[1, 2, 3], [4, 5, 6], [7, 8, 9], ["*", 0, "#"]];
  const padAt = () => (view.narrow ? { x: view.W / 2 - 66, y: 376, dx: 66, dy: 45, h: 19 } : { x: 183, y: 130, dx: 42, dy: 43, h: 15.5 });
  function boxes(c, x, y, t, near = "#d8dee2") { for (let i = 0; i < 5; i++) { const k = clamp(t / 0.35 - i * 0.18), r = [30, 58, 106, 160, 212][i]; if (k <= 0) continue; c.globalAlpha = k; c.strokeStyle = i < 2 ? near : ["#b9aeb2", "#a08484", "#7c5c5c"][i - 2]; c.lineWidth = [2.4, 3, 2.6, 1.8, 1.3][i]; c.strokeRect(x - r * (1 + i * 0.14) - 4, y - r * 0.52, r * 2 + i * 6, r * 1.03); } c.globalAlpha = 1; }
  function map(c, G, hand) {
    c.fillStyle = "#0b0828"; c.fillRect(0, 0, view.W, 550); inside(c, "map", () => {
      c.drawImage(art.map, 0, 0, 996, 550); const spot = R.SPOT; if (G.line) { const k = 0.6 + 0.4 * Math.sin(G.clock * 5); glowDot(c, ...spot, 46, "rgba(255,230,180,.9)", 0.5 + k * 0.5); c.fillStyle = "#fff2d0"; c.beginPath(); c.arc(...spot, 5, 0, TAU); c.fill(); }
      if (G.box) { const t = G.clock - G.box.t; c.save(); if (!G.box.ok) c.globalAlpha = clamp(1.2 - t); if (G.box.ok || t < 1.2) { boxes(c, G.box.x, G.box.y, G.box.ok ? t : t * 0.6); c.strokeStyle = "#e6ecee"; c.lineWidth = 3; c.strokeRect(G.box.x - 36, G.box.y - 25, 72, 50); glowDot(c, G.box.x, G.box.y, 40, "rgba(200,225,220,.95)"); } c.restore(); } });
    const p = padAt(), draw = () => {
      const lit = G.key && G.clock - G.key.t < 0.35 ? G.key.d : null; wide(c, "AREA CODE", p.x + p.dx, p.y - p.h * 2.25, p.h * 0.56, { color: "#a8a48c", align: "center", weight: 0.17 });
      PAD.flat().forEach((d, i) => { const x = p.x + (i % 3) * p.dx, y = p.y + Math.floor(i / 3) * p.dy, on = String(d) === lit; if (on) { glowDot(c, x, y, p.h * 2.4, "rgba(255,190,70,.9)"); c.fillStyle = "#e8d47a"; c.fillRect(x - p.h, y - p.h, p.h * 2, p.h * 2); } wide(c, String(d), x, y - p.h / 2, p.h, { color: on ? "#7a6420" : "#c4c0a0", align: "center", weight: 0.17 }); });
      const T = p.y - p.h * 2.25 - p.h * 2.9, big = view.narrow ? 13 : 18.5; if (G.line) wide(c, "STRAIGHT LINE OPEN", view.narrow ? view.W / 2 : p.x + p.dx, view.narrow ? 34 : T, big, { color: "#a4a4b4", align: "center" }); else if (G.clock - G.bad < 1.4) wide(c, "NO SUCH LINE", view.narrow ? view.W / 2 : p.x + p.dx, view.narrow ? 34 : T, big, { color: "#c89a7a", align: "center" }); else if (G.code) wide(c, G.code, p.x + p.dx, p.y + p.dy * 3 + p.h * 1.7, p.h, { color: "#e8d47a", align: "center" }); };
    if (view.narrow) draw(); else inside(c, "map", draw);
    if (hand) { const left = !view.narrow && hand.x < view.W * 0.36; glove(c, "touch", left ? -1 : 1, hand.x, hand.y, { k: small(), white: "#c4c2b8", sheen: "#3d6ac0", cuff: "#1f3c86" }); }
  }

  /* ---- S3, the hotel */
  function slab(c, p, edge) { poly(c, p); c.fillStyle = "#4e3612"; c.fill(); c.save(); c.clip(); const [x, y] = p.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1])], [1e4, 1e4]); c.drawImage(art.grit ??= grit(), x - 4, y - 4); const g = c.createLinearGradient(x, y, x + 90, y + 220); g.addColorStop(0, "rgba(220,150,60,.24)"); g.addColorStop(1, "rgba(20,8,0,.42)"); c.fillStyle = g; c.fillRect(x - 10, y - 10, 700, 700); c.restore(); poly(c, p); c.lineJoin = "round"; c.lineWidth = 9; c.strokeStyle = "#0d0502"; c.stroke(); c.lineWidth = 1.2; c.strokeStyle = edge ?? "rgba(190,130,60,.35)"; c.stroke(); }
  function grit() { const [cv, c] = sheet(500, 500), rnd = lcg(19); for (let i = 0; i < 9000; i++) { const v = rnd(); c.fillStyle = v > 0.55 ? `rgba(200,140,60,${0.08 + rnd() * 0.2})` : `rgba(20,8,0,${0.2 + rnd() * 0.3})`; c.fillRect(rnd() * 500, rnd() * 500, 1 + rnd() * 2.6, 1 + rnd() * 2); } return cv; }
  const turned = (i, p) => { const a = p.turn * Math.PI / 3, co = Math.cos(a), si = Math.sin(a); return S.BLOCKS[i].p.map(([x, y]) => [p.x + x * co - y * si, p.y + x * si + y * co]); };
  function bolt(c, a, b, seed) { const rnd = lcg(seed), n = 11, p = [a]; for (let i = 1; i < n; i++) { const t = i / n, k = Math.sin(t * Math.PI) * 26; p.push([mix(a[0], b[0], t) + (rnd() - 0.5) * k, mix(a[1], b[1], t) + (rnd() - 0.5) * k * 1.7]); } p.push(b); c.save(); c.lineJoin = "round"; for (const [w, k] of [[14, "rgba(80,70,220,.25)"], [6, "rgba(130,150,255,.6)"], [2.4, "#e4f0ff"]]) { c.lineWidth = w; c.strokeStyle = k; poly(c, p, false); c.stroke(); } c.restore(); }
  function lock(c, G, hand, calm) {
    cover(c, art.hotel, "lock", "#0d0302"); const shock = G.clock - G.shock < 0.9 && G.shock > 0;
    inside(c, "lock", () => {
      if (G.shut && !shock) { glowDot(c, 503, 74, 84, "rgba(230,120,30,.55)"); feathers(c, 503, 82, 104, "#d8300c", 0.1); type(c, "HIGHTOR", 503, 446, `bold 27px ${ROUND}`, "#b02808", "center"); }
      poly(c, [[503, 133], [662.5, 413], [343.5, 413]]); c.fillStyle = G.shut || G.open > 0 ? "#0d0502" : "#05040a"; c.fill(); c.strokeStyle = G.shut ? "#0d0502" : "rgba(80,90,190,.6)"; c.lineWidth = 2; c.stroke();
      if (!G.shut && !(G.open > 0)) for (const i of R.loose()) { poly(c, S.BLOCKS[i].p.map(([x, y]) => [x + S.BLOCKS[i].x, y + S.BLOCKS[i].y])); c.fillStyle = "rgba(26,32,96,.5)"; c.fill(); c.strokeStyle = "rgba(90,110,230,.55)"; c.lineWidth = 1.5; c.stroke(); }
      G.pieces.forEach((p, i) => { if (p.in) slab(c, turned(i, p), shock ? "rgba(120,130,230,.7)" : undefined); });
      if (G.open > 0) { const t = clamp((G.clock - G.open) / 0.55); c.save(); c.lineCap = "round"; for (const [a, b] of [[[2, 0], [2, 1]], [[2, 1], [1, 1]], [[2, 1], [5, 1]], [[2, 1], [4, 3]], [[4, 1], [4, 4]]]) { const A = S.at(...a), B = S.at(...b), Q = [mix(A[0], B[0], t), mix(A[1], B[1], t)]; for (const [w, k] of [[12, "rgba(230,90,30,.35)"], [5, "rgba(255,150,90,.8)"], [2.4, "#fff0dc"]]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.moveTo(...A); c.lineTo(...Q); c.stroke(); } } c.restore(); }
      G.pieces.forEach((p, i) => { if (p.in) return; const q = turned(i, p), held = i === G.hand; c.save(); if (held) { c.shadowColor = "#3c5cff"; c.shadowBlur = 30; } slab(c, q, held ? "#8fa8ff" : undefined); c.restore(); if (held) { poly(c, q); c.fillStyle = R.fits(i) ? "rgba(60,110,255,.5)" : "rgba(40,60,190,.3)"; c.fill(); c.strokeStyle = "#a8c0f4"; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 21, 0, TAU); c.stroke(); mark(c, 11 + i, p.x - 8, p.y - 8, 16, "#c8dcff", 0.13); } });
      if (shock) { const s = calm ? 7 : Math.floor(G.clock * 14); bolt(c, [306, 330], [478, 290], s + 3); bolt(c, [548, 296], [712, 238], s + 9); glowDot(c, 478, 290, 60, "rgba(120,110,255,.8)"); glowDot(c, 548, 296, 50, "rgba(120,110,255,.8)"); } });
    title(c, "LOCK:", G.open > 0 ? "OPEN" : G.clock - G.shock < 1.6 && G.shock > 0 ? "REFUSED" : null, { color: "#b89a88", glow: "#8fa4e8" });
    if (shock) { const a = onto("lock", 262, 340), b = onto("lock", 756, 236), k = cam("lock").k; glove(c, "open", -1, a[0] - 60 * k, a[1] + 40 * k, { k: k * 0.86, ...HOT, white: "#cfd4ff", turn: 0.35 }); glove(c, "open", 1, b[0] + 74 * k, b[1] + 60 * k, { k: k * 0.86, ...HOT, white: "#cfd4ff", turn: -0.5 }); }
    else if (hand) glove(c, "touch", 1, hand.x, hand.y, { k: small() * 0.72, ...HOT });
  }
  /* a picture of 996 x 550 that covers the window; at the sides its own edge goes on, darker */
  function cover(c, img, stage, back) { const m = cam(stage); c.fillStyle = back; c.fillRect(0, 0, view.W, 550); if (m.k * 996 < view.W) { const k = view.W / 996; c.save(); c.globalAlpha = 0.6; c.drawImage(img, 0, 275 - 275 * k, view.W, 550 * k); c.restore(); } const k = Math.max(1, m.k); if (m.k < 1) { c.save(); c.translate(m.ox + 498 * m.k - 498 * k, 0); c.drawImage(img, 0, m.oy + 275 * m.k - 275 * k, 996 * k, 550 * k); c.restore(); } inside(c, stage, () => c.drawImage(img, 0, 0, 996, 550)); }
  /* lines that draw themselves, from their two ends to the middle, as in the frames */
  function build(c, p, t) { if (t <= 0) return; const len = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), all = len.reduce((a, b) => a + b, 0); if (t >= 1) { poly(c, p, false); c.stroke(); return; } c.save(); c.setLineDash([all * t / 2, all * (1 - t), all * t / 2, 0]); poly(c, p, false); c.stroke(); c.restore(); }
  function plan(c, G, calm) {
    const f = G.t / F, grow = calm ? 1 : clamp(f / 19), lean = calm ? 0 : ease((f - 70) / 20); c.fillStyle = "#070409"; c.fillRect(0, 0, view.W, 550);
    inside(c, "plan", () => {
      /* the plan leans back, and the middle of the house rises from it: h is the height of a point */
      const tall = lean * 78, flat = 1 - lean * 0.6, zoom = 1 + lean * 1.05; c.translate(501.5, 275); const P = ([x, y], h = 0) => { const Y = y - 285, z = zoom / (1 - lean * 0.0016 * (Y + 60)); return [(x - 501.5) * z, Y * flat * z + 10 + lean * 62 - h * z]; }, up = (p) => P(p, tall), hall = S.PLAN.blue[3];
      const lines = (which, at) => { for (const m of [1, -1]) { c.save(); c.scale(m, 1); c.lineJoin = "miter"; for (const [n, p] of S.PLAN.blue.entries()) if (which(n, false)) { const q = p.map(at); c.strokeStyle = "#2c3688"; c.lineWidth = 9 * (1 + lean * 0.4); build(c, q, grow); c.strokeStyle = "#6f84d2"; c.lineWidth = 5 * (1 + lean * 0.5); build(c, q, grow); } c.strokeStyle = "#8f98a8"; c.lineJoin = "round"; c.lineWidth = 1.7 + lean; for (const [n, p] of S.PLAN.thin.entries()) if (which(n, true)) build(c, p.map(at), clamp(grow * 1.2 - 0.2)); c.restore(); } }, raised = (n, thin) => (thin ? n === 18 : n === 3 || n === 5);
      lines((n, thin) => !raised(n, thin), P);
      if (lean > 0.02) { const half = hall.slice(2, 5), wall = (p, q, k) => { poly(c, [up(p), up(q), P(q), P(p)]); c.fillStyle = k; c.fill(); }, far = (p) => [2 * S.PLAN.axis - p[0], p[1]], top = [...hall, ...[...hall].reverse().map(far)]; poly(c, top.map(up)); c.fillStyle = "#060308"; c.fill(); wall(half[0], half[1], "#14060a"); wall(far(half[0]), far(half[1]), "#14060a"); wall(half[1], far(half[1]), "#1c0608"); const w = (x, y) => { const p = P([x, half[1][1]], tall * y); return p; }; poly(c, [w(452, 0.9), w(551, 0.9), w(551, 0.1), w(452, 0.1)]); c.fillStyle = "#5a2a0c"; c.fill(); poly(c, [w(480, 0.86), w(523, 0.86), w(523, 0.36), w(480, 0.36)]); c.fillStyle = "#8a4c16"; c.fill(); poly(c, [w(452, 0.32), w(551, 0.32), w(551, 0.1), w(452, 0.1)]); c.fillStyle = "#1a0506"; c.fill(); }
      lines(raised, lean ? up : P);
      const at = up([501.5, 219 + lean * 22]), s = zoom, k = clamp((f - 8) / 8); c.save(); c.translate(at[0], at[1]); c.scale(s * (1 - lean * 0.1), s * flat * (1 - lean * 0.3)); c.globalAlpha = k; c.fillStyle = "#12050c"; c.fillRect(-48, -66, 96, 132); c.strokeStyle = "#a02848"; c.lineWidth = 2.4; c.strokeRect(-48, -66, 96, 132); feathers(c, 0, -8, 64, "#b02c50", 0.12); wide(c, "HIGHTOR", 0, 47, 10, { color: "#b02c50", align: "center", weight: 0.18 }); c.restore();
      const o = P([499, 376]); c.save(); c.translate(o[0], o[1]); c.scale(s, s * flat); c.globalAlpha = clamp((f - 14) / 5); c.strokeStyle = "#c4d0c8"; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.stroke(); c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU * 2.1, r = 2 + i * 0.22; c.lineTo(3 + Math.cos(a) * r, -3 + Math.sin(a) * r); } c.moveTo(-17, 12); c.lineTo(17, 12); c.stroke(); c.restore();   /* a snail */
      /* cards of signs that come and go beside the plan, frames 24 to 57 */
      if (f > 24 && f < 58 && !calm) { const tick = Math.floor((f - 24) / 6), card = (x, y, cols, rows, size, seed, color) => { c.save(); c.globalAlpha = 0.8; c.strokeStyle = color; c.lineWidth = 1.4; c.strokeRect(x, y, cols * size + 8, rows * size + 8); for (let i = 0; i < cols * rows; i++) { const X = x + 4 + (i % cols) * size, Y = y + 4 + Math.floor(i / cols) * size; if (size > 22) { c.fillStyle = "rgba(120,130,140,.6)"; c.fillRect(X + 1, Y + 1, size - 2, size - 2); } mark(c, seed + i * 7 + tick, X + size * 0.24, Y + size * 0.24, size * 0.52, "#c8ced4", 0.12); } c.restore(); }; card(-58, 170, 3, 3, 36, 2, "#8a94a4"); if (tick > 0) card(-58, -260, 3, 3, 50, 5, "#8a94a4"); for (const s of [-1, 1]) { const x = s < 0 ? -468 : 262; if (tick === 1 || tick === 2) card(x + (s > 0 ? 116 : 0), 14, 4, 4, 20, 9, "#a02848"); if (tick > 1) card(x, -196 + tick * 4, 3, 2, 66, 3, "#8a94a4"); if (tick > 0) card(x + (s < 0 ? 160 : -60), 60, 6, 2, 19, 12, "transparent"); } } });
    title(c, "HOTEL TEN PLUMES:", f > 72 ? "NIGHT DESK" : f > 23 && f < 57 ? "FLOOR PLAN" : null);
  }
  function drawer(c, x, y, w, open) {                                          /* the red panel in two leaves */
    for (const s of [-1, 1]) { c.save(); c.translate(x + s * open * w * 0.42, y + open * 14); c.rotate(s * open * 0.2); c.beginPath(); c.rect(s < 0 ? -w / 2 - 6 : 0, -w / 2 - 6, w / 2 + 6, w + 12); c.clip(); c.fillStyle = "#180304"; c.fillRect(-w / 2, -w / 2, w, w); c.scale(w / 310, w / 310);
      c.strokeStyle = "#7a5a1c"; c.lineWidth = 2.6; for (let i = 0; i < 4; i++) for (const m of [-1, 1]) for (const n of [-1, 1]) { c.save(); c.scale(m, n); c.beginPath(); const r = 14 + i * 9; c.moveTo(18 + i * 9, 0); c.lineTo(18 + i * 9, 96 - i * 13); c.quadraticCurveTo(18 + i * 9, 116 - i * 13 + r, 40 + i * 8, 116 - i * 13 + r); c.lineTo(52 + i * 16, 116 - i * 13 + r); c.stroke(); c.restore(); } c.fillStyle = "#6e5420"; for (let i = -7; i <= 7; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) > 0) c.fillRect(i * 19 - 1.5, j * 30 - 5, 3, 10); feathers(c, 0, -124, 24, "#c8260c", 0.14); for (let i = 0; i < 9; i++) mark(c, 4 + i * 3, -9, -102 + i * 27, 18, "#c8260c", 0.15);
      c.strokeStyle = "#d02008"; c.lineWidth = 9; c.strokeRect(-155, -155, 310, 310); if (open > 0.02) { c.beginPath(); c.moveTo(0, -155); c.lineTo(0, 155); c.stroke(); } c.restore(); }
  }
  function front(c, G, hand) {
    cover(c, art.desk, "desk", "#160405"); const f = G.t / F, size = f < 57 ? 0 : mix(40, 310, ease((f - 57) / 9));
    inside(c, "desk", (m) => {
      if (f > 30 && f < 57) for (const o of [0, 8]) { const t = ((f - 30 + o) % 14) / 14, r = mix(8, 160, t); c.save(); c.globalAlpha = 1 - t * 0.6; c.strokeStyle = "#c02408"; c.lineWidth = 2 + t * 5; c.strokeRect(mix(425, 500, t) - r, mix(232, 266, t) - r, r * 2, r * 2); c.restore(); }
      if (size) { const p = G.pull; if (p > 0) { c.save(); c.beginPath(); const w = p * 310; c.rect(500 - w / 2, 140, w, 240); c.clip(); c.fillStyle = "#050308"; c.fillRect(300, 120, 400, 300); c.strokeStyle = "#2e62a8"; c.lineWidth = 2; for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { c.strokeRect(330 + i * 52, 146 + j * 27, 52, 27); c.fillStyle = "#2f7f9c"; c.fillRect(335 + i * 52, 150 + j * 27, 24, 5); } c.restore(); } drawer(c, mix(425, 500, clamp((f - 57) / 9)), 266, size, p);
        const reach = size / 2 * (1 + p * 1.1); if (hand || p > 0) for (const s of [-1, 1]) glove(c, "grab", s, 500 + s * (reach + 6), 262 + p * 20, HOT); } });
    title(c, f < 5 ? "HOTEL TEN PLUMES:" : "FIND > ROOM LEDGER:", f < 5 ? "NIGHT DESK" : blink(G.t, 30 * F) ? "FOUND" : null, { color: "#c0b4ba" });
  }

  /* ---- tables: the ledger of the hotel and the times of the faxes */
  function grid(stage) { const n = view.narrow, T = R.TABLE[stage], cols = T.list.length / T.rows, g = stage === "ledger" ? { cw: 174.5, ch: 68, x: 67, y: 17 } : { cw: 183, ch: 31, x: 54, y: 24 }; if (n) Object.assign(g, stage === "ledger" ? { cw: 141, ch: 58, x: 6, y: 62 } : { cw: 141, ch: 29, x: 6, y: 62 }); else g.x += Math.max(0, (view.W - 996) / 2); return { ...g, cols, rows: T.rows, max: Math.max(0, cols * g.cw + g.x + 30 - view.W) }; }
  function rolled(stage, G) { const g = grid(stage), col = Math.floor(G.cursor / g.rows), left = col * g.cw, want = clamp(scroll[stage], Math.max(0, left + g.cw + g.x + (view.narrow ? 0 : 120) - view.W), Math.max(0, left)); scroll[stage] = clamp(want, 0, g.max); return { ...g, off: scroll[stage] }; }
  function ledger(c, G, hand) {
    c.fillStyle = "#070409"; c.fillRect(0, 0, view.W, 550); const g = rolled("ledger", G), k = g.cw / 174.5, list = R.ROOMS, card = G.card, scale = view.narrow ? 0.86 : 1;
    const cellText = (x, y, room, big, ink) => { for (let i = 0; i < 4; i++) mark(c, 6 + i * 3, x + (9 + i * 14) * k * big, y + 8 * k * big, 11 * k * big, ink, 0.17); wide(c, String(room).padStart(4, "0"), x + 72 * k * big, y + 8 * k * big, 11 * k * big, { color: "#c06a34", weight: 0.18, spread: 0.72 }); };
    for (let q = -1; q <= g.cols; q++) for (let r = -1; r <= g.rows; r++) {
      const x = g.x + q * g.cw - g.off, y = g.y + r * g.ch; if (x > view.W || x < -g.cw) continue; const i = q * g.rows + r, real = q >= 0 && q < g.cols && r >= 0 && r < g.rows, on = real && i === G.cursor && !card; if (on) { c.fillStyle = "#15285a"; c.fillRect(x, y, g.cw, g.ch); } c.fillStyle = "#2f559c"; c.fillRect(x, y - 1.5, g.cw, 3); c.fillStyle = "#304a94"; c.fillRect(x - 6 * k, y, 9 * k, g.ch);
      if (!real) continue; cellText(x, y, list[i], 1, on ? "#9fd8ee" : "#3f8fb4"); const rnd = lcg(i * 97 + 11); c.fillStyle = on ? "#5fb0c0" : "#2a6a78"; for (let n = 0; n < 15; n++) if (rnd() > 0.38) c.fillRect(x + (38 + (n % 5) * 20 + rnd() * 6) * k, y + (28 + Math.floor(n / 5) * 9) * k, (5 + rnd() * 8) * k, 2.4); }
    layer(c, G, 4, "#9b81a8"); title(c, "FIND > ROOM LEDGER:", "FOUND", { color: "#a88cb4", glow: "#7a4a9c" });
    if (card) { const t = ease((G.clock - card.t) / 0.25), q = Math.floor(card.i / g.rows), r = card.i % g.rows, w = mix(g.cw, 224 * scale, t), h = mix(g.ch, 94 * scale, t), x = clamp(g.x + q * g.cw - g.off + (g.cw - w) / 2, 8, view.W - w - 8), y = clamp(g.y + r * g.ch - 14 * t, 30, 430); c.save(); c.shadowColor = "#000"; c.shadowBlur = 30; c.fillStyle = "#06040a"; c.fillRect(x, y, w, h); c.restore(); c.strokeStyle = card.ok ? "#4a86d8" : "#6a3a4a"; c.lineWidth = 3; c.strokeRect(x, y, w, h); cellText(x + 4, y + 2, list[card.i], 1.24 / k * scale, "#5fb4d4"); if (card.ok) for (let l = 0; l < 3; l++) for (let i = 0; i < [8, 7, 9][l]; i++) mark(c, l * 5 + i * 3 + 2, x + w / 2 - [8, 7, 9][l] * 8 * scale + i * 16 * scale, y + (40 + l * 17) * scale, 11 * scale, "#3a7f96", 0.14); else wide(c, "NO FAX", x + w / 2, y + 52 * scale, 13 * scale, { color: "#a05a4a", align: "center" }); if (hand || card.ok) { for (const s of [-1, 1]) glove(c, "touch", s, x + w * (0.5 + s * 0.42), y + h - 8, { k: small() * 0.7, ...CYAN, turn: -s * 0.25 }); } }
    else if (hand) glove(c, "touch", 1, hand.x, hand.y, { k: small() * 0.9, ...CYAN });
  }
  function address(c, G, calm) {
    c.fillStyle = "#060208"; c.fillRect(0, 0, view.W, 550); layer(c, G, 4, "#9b6fae"); const n = view.narrow, t = calm ? 999 : G.t / F; title(c, "TRANSLATION:", "NET SIGNS > ENGLISH", { color: "#b088c4", glow: "#9040b0" });
    const fit = Math.min(1, (view.W - (n ? 36 : 340)) / 660), h = 50 * fit; let k = 0; R.ADDRESS.forEach((line, l) => { let x = n ? 18 : Math.max(120, view.W / 2 - 340), y = (n ? 180 : 142) + l * h * 1.42; c.font = `${h * 1.13}px ${ROUND}`; c.textAlign = "left"; c.textBaseline = "alphabetic";
      for (const ch of line) { const w = ch === " " ? h * 0.36 : c.measureText(ch).width; const due = 6 + k * 1.15; if (ch !== " ") { if (t > due) { const fresh = clamp((t - due) / 5); c.fillStyle = fresh < 1 ? (fresh < 0.4 ? "#c8702c" : "#a08a80") : "#2c7ca4"; c.fillText(ch, x, y + h * 0.8); } else mark(c, k * 7 + l, x, y + h * 0.08, Math.min(w, h * 0.72), t > due - 4 ? "#2a52a8" : "#2a7296", 0.075); } x += w + h * 0.03; k++; } });
  }

  /* ---- S4, the copy house */
  const chair = (c, x, y, w, h, dir) => { c.beginPath(); if (dir === "u") { c.moveTo(x, y); c.lineTo(x, y - h * 0.55); c.quadraticCurveTo(x + w / 2, y - h * 1.35, x + w, y - h * 0.55); c.lineTo(x + w, y); } else if (dir === "d") { c.moveTo(x, y); c.lineTo(x, y + h * 0.55); c.quadraticCurveTo(x + w / 2, y + h * 1.35, x + w, y + h * 0.55); c.lineTo(x + w, y); } else { const s = dir === "l" ? -1 : 1; c.moveTo(x, y); c.lineTo(x + s * h * 0.3, y); c.quadraticCurveTo(x + s * h * 1.4, y + w / 2, x + s * h * 0.3, y + w); c.lineTo(x, y + w); } c.stroke(); };
  function layout(c, G, dim = 1) {
    const on = G.stage === "shop" ? G.item : -1; c.save(); c.globalAlpha *= dim; c.lineJoin = "miter"; c.strokeStyle = "#1c7a86"; c.lineWidth = 2.6; poly(c, S.SHOP.wall, false); c.stroke(); c.strokeStyle = "#155b64"; c.lineWidth = 1.8; for (const p of S.SHOP.lines) { poly(c, p, false); c.stroke(); }
    S.SHOP.things.forEach(([kind, x, y, w, h], i) => {
      const lit = i === on; c.strokeStyle = lit ? "#5fd4dc" : kind === "table" ? "#1c6d78" : "#134a52"; c.lineWidth = lit ? 2.6 : 1.8; c.strokeRect(x, y, w, h);
      if (kind === "table") for (let n = 0; n < 3; n++) { if (w > h) { chair(c, x + 13 + n * 48, y, 45, 19, "u"); chair(c, x + 13 + n * 48, y + h, 45, 19, "d"); } else { chair(c, x, y + 7 + n * 49, 46, 19, "l"); chair(c, x + w, y + 7 + n * 49, 46, 19, "r"); } }
      if (kind === "copier") { const tall = h > w; c.strokeStyle = lit ? "#3fa8b4" : "#10404a"; c.lineWidth = 1.2; c.strokeRect(x + 6, y + 6, tall ? w - 12 : 12, tall ? 12 : h - 12); c.strokeRect(x + (tall ? 8 : 24), y + (tall ? 26 : 8), tall ? w - 16 : w * 0.48, tall ? h * 0.5 : h - 16); for (let n = 0; n < 5; n++) { c.beginPath(); if (tall) { c.moveTo(x + 13 + n * 6, y + 31); c.lineTo(x + 13 + n * 6, y + 20 + h * 0.5); } else { c.moveTo(x + 32, y + 13 + n * 6); c.lineTo(x + 16 + w * 0.48, y + 13 + n * 6); } c.stroke(); } }
      if (kind === "plotter") { c.lineWidth = 1.2; for (let n = 0; n < 17; n++) c.strokeRect(x + 4 + n * 11, y + 3, n % 5 === 0 ? 14 : 5, 10); c.beginPath(); c.moveTo(x, y + 16); c.lineTo(x + w, y + 16); c.stroke(); for (const n of [0.2, 0.5, 0.82]) { c.beginPath(); c.arc(x + w * n, y + 29, 9, 0, TAU); c.stroke(); } }
      if (kind === "fax") { const k = lit || G.found >= 0; c.strokeStyle = k ? "#ecf2f2" : "#5a8c92"; c.lineWidth = k ? 8 : 2.4; c.lineJoin = "round"; c.strokeRect(x, y, w, h); c.lineJoin = "miter"; c.strokeStyle = "#1c5a50"; c.lineWidth = 1.4; for (let n = 0; n < 5; n++) c.strokeRect(x + 17 + n * 7, y + 12, 5, h - 24); } }); c.restore();
  }
  function shopText(c, dim = 1) {
    const n = view.narrow, k = n ? 0.78 : 1, x = n ? 20 : 126 + Math.max(0, (view.W - 996) / 2), y = n ? 56 : 80; c.save(); c.globalAlpha *= dim; c.translate(x, y); c.scale(k, k); type(c, "FOOLSCAP COPIES", 0, 22, `bold 27.5px ${SANS}`, "#2aa2a8"); type(c, "28 EEL LANE", 0, 45, `bold 18px ${SANS}`, "#2aa2a8"); type(c, "PORT BURDOCK 0417", 0, 67, `bold 18px ${SANS}`, "#2aa2a8");
    [["COPIERS", 6], ["FAX MACHINES", 1], ["TABLES", 2], ["PLOTTERS", 1]].forEach(([t, v], i) => { const Y = 109 + i * 18; type(c, t, 10, Y, `14.5px ${SANS}`, "#1e7f88"); const w = c.measureText(t).width; type(c, String(v), 270, Y, `14.5px ${SANS}`, "#1e7f88", "right"); c.strokeStyle = "#1e7f88"; c.lineWidth = 1.4; c.setLineDash([1.6, 2.6]); c.beginPath(); c.moveTo(13 + w, Y - 1); c.lineTo(257, Y - 1); c.stroke(); c.setLineDash([]); }); c.restore();
    if (!n) { const X = x + 37; c.save(); c.globalAlpha *= dim; c.strokeStyle = "#0f3c44"; c.lineWidth = 1.6; c.strokeRect(X, 275, 86, 247); const r = lcg(33); c.fillStyle = "#1b7682"; for (let Y = 282; Y < 512;) { const h = 1.4 + r() * 6; c.fillRect(X + 5, Y, 77, h); Y += h + 1.4 + r() * 4; } c.restore(); }
  }
  function machine(c, G, t = 1) {
    c.save(); c.strokeStyle = "#1f9cac"; for (const [x, y, w, h, l] of [[152, 6, 788, 522, 9], [171, 26, 578, 481, 5], [383, 90, 174, 350, 4.5], [576, 45, 151, 440, 4.5], [768, 23, 152, 482, 5]]) { c.lineWidth = l; c.strokeRect(x, y, w, h); } c.lineWidth = 2.6; c.strokeStyle = "#187c8a"; for (const [x, y, w, h] of [[597, 68, 110, 23], [597, 112, 110, 22], [597, 242, 110, 23], [597, 396, 110, 22], [597, 440, 110, 23], [384, 462, 172, 23]]) c.strokeRect(x, y, w, h); for (let r = 0; r < 8; r++) for (let q = 0; q < 4; q++) c.strokeRect([207, 255, 298, 341][q], 152 + r * 44, 23, 23); c.restore();
  }
  function memory(c, x, y, w, h, line) { c.fillStyle = "#04100c"; c.fillRect(x, y, w, h); c.fillStyle = "#16473a"; const n = 5; for (let i = 0; i < n; i++) { const X = x + w * (0.05 + i * 0.19); for (let j = 0; j < 16; j++) c.fillRect(X, y + h * (0.06 + j * 0.056), w * 0.145, h * 0.032); } c.strokeStyle = line; c.lineWidth = w > 150 ? 8 : 4; c.strokeRect(x, y, w, h); }
  function shop(c, G, hand, calm) {
    c.fillStyle = "#0b060c"; c.fillRect(0, 0, view.W, 550); const f = G.t / F, grow = calm || f > 21 ? 1 : ease(f / 21);
    if (G.stage === "shop") {
      const body = () => { shopText(c); inside(c, "shop", () => layout(c, G)); };
      if (grow < 1) { inside(c, view.narrow ? "shop" : "net", () => net(c, 1)); const k = mix(0.18, 1, grow); c.save(); c.translate(view.W / 2, 275); c.rotate((1 - grow) * 0.12); c.scale(k, k); c.translate(-view.W / 2, -275); c.fillStyle = "#0b060c"; c.fillRect(20, 6, view.W - 40, 538); body(); c.restore(); } else body();
      if (f > 14 && f < 34 && !calm) inside(c, "shop", () => { const t = (f - 14) / 20; for (let i = 0; i < 5; i++) { const q = clamp(t * 1.5 - i * 0.1), w = mix(960, 74, q), h = mix(560, 48, q); c.globalAlpha = clamp(1.4 - t); c.strokeStyle = i ? "#8a6a5c" : "#d8d4d0"; c.lineWidth = i ? 1.6 : 3; c.strokeRect(572 - w / 2, 295 - h / 2, w, h); } });
      if (G.found >= 0) { const t = (G.clock - G.found) / F; inside(c, "shop", () => { const q = calm ? 1 : ease(clamp((t - 4) / 16)), k = mix(0.09, 1, q), x = mix(572, 546, q), y = mix(295, 268, q); c.save(); c.translate(x, y); c.rotate((1 - q) * 2.4); c.scale(k, k); c.translate(-546, -268); c.globalAlpha = 0.35 + 0.65 * q; machine(c, G); memory(c, 220, 48, 111, 85, "#c8d4d0"); c.restore(); }); }
    } else {                                                                 /* the machine alone, its memory in the hands */
      shopText(c, 0.55); inside(c, "shop", () => layout(c, G, 0.4)); inside(c, "machine", () => { machine(c, G); const p = ease(G.pull), w = mix(111, 228, p), h = mix(85, 167, p), x = mix(220, 204, p), y = mix(48, 40, p); memory(c, x, y, w, h, G.pull ? "#1fa8b8" : hand ? "#ffffff" : "#c8d4d0"); if (G.pull > 0) for (const s of [-1, 1]) glove(c, "grab", s, x + w / 2 + s * (w / 2 + 2), y + h * 0.5, COLD); });
    }
    layer(c, G, 9, "#a79a9a"); const found = G.found >= 0 || G.stage === "machine"; title(c, G.stage === "shop" && f < 24 ? "FIND > COPY HOUSE PLAN:" : G.stage === "shop" && !found && f < 48 ? "COPY HOUSE, INSIDE" : "FIND > FAX MACHINE:", G.stage === "shop" && f < 24 ? "FOUND" : found ? "FOUND" : null, { color: "#a89c98", glow: "#c8b8b0" });
    if (hand && !(G.pull > 0)) glove(c, "touch", 1, hand.x, hand.y, { k: small(), ...COLD });
  }
  /* the cells do not change, so they are drawn once for each size and place of the table */
  function kept(c, key, paint) { const u = c.canvas.unit || 1, name = `${key}|${view.W}|${u}`; if (art.keptAs !== name) { const [cv, x] = sheet(Math.ceil(view.W * u), Math.ceil(550 * u)); x.scale(u, u); paint(x); art.kept = cv; art.keptAs = name; } c.drawImage(art.kept, 0, 0, view.W, 550); }
  function times(c, G, hand, behind = false) {
    c.fillStyle = "#050308"; c.fillRect(0, 0, view.W, 550); const g = rolled("times", G); kept(c, `times ${g.off}`, (x) => cells(x, g, G, false)); if (!behind) cells(c, g, G, true);
    if (behind) return; layer(c, G, 9, "#a87f92"); title(c, "FIND > FAX DATE:", G.card && G.card.ok ? "FOUND" : null, { color: "#b48c9c", glow: "#b06a8c" }); if (hand) glove(c, "touch", 1, hand.x, hand.y, { k: small() * 0.9, ...CYAN, white: "#d8a8c0" });
  }
  function cells(c, g, G, only) {
    const k = g.cw / 183, list = R.TIMES;
    for (let q = -1; q <= g.cols; q++) for (let r = -1; r <= g.rows; r++) { const x = g.x + q * g.cw - g.off, y = g.y + r * g.ch, i = q * g.rows + r; if (x > view.W || x < -g.cw || (!list[i] && !(r < 0 || r >= g.rows || q < 0 || q >= g.cols))) continue; const v = list[clamp(i, 0, list.length - 1) | 0], on = only && i === G.cursor && q >= 0 && r >= 0 && r < g.rows, w = 160 * k, h = g.ch * 0.8, hit = G.card && G.card.i === i; if (only && !on) continue;
      if (on) { c.fillStyle = hit ? (G.card.ok ? "#c8f4f4" : "#7a3428") : "#1f8f9c"; c.fillRect(x + 3, y, w - 6, h); } c.strokeStyle = "#1b6270"; c.lineWidth = 2; c.strokeRect(x + 1, y, w - 2, h); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 6 * k, y + 3); c.lineTo(x + 6 * k, y + h - 3); c.moveTo(x + w - 6 * k, y + 3); c.lineTo(x + w - 6 * k, y + h - 3); c.stroke(); const ink = on ? "#04181c" : "#3f8494", s = 14 * k; wide(c, v.date, x + 11 * k, y + (h - s) / 2, s, { color: ink, weight: 0.13, spread: 0.6 }); wide(c, v.time, x + w - 11 * k, y + (h - s) / 2, s, { color: ink, weight: 0.13, spread: 0.6, align: "right" }); }
  }
  function card(c, page, glow) {
    c.fillStyle = "#07040a"; c.fillRect(222, 86, 570, 402); c.strokeStyle = "#b48cb0"; c.lineWidth = 3.4; c.strokeRect(222, 167, 570, 320); c.strokeStyle = "#1f8f9c"; c.lineWidth = 4; c.strokeRect(222, 86, 570, 81); c.lineWidth = 3; c.beginPath(); c.moveTo(246, 92); c.lineTo(246, 161); c.moveTo(768, 92); c.lineTo(768, 161); c.stroke();
    wide(c, R.SLIP.date, 262, 104, 46, { color: "#2c93a0", weight: 0.12, spread: 0.68 }); wide(c, R.SLIP.time, 752, 104, 46, { color: "#2c93a0", weight: 0.12, spread: 0.68, align: "right" }); const p = R.PAGES[page]; p.lines.forEach((t, i) => type(c, t, 262, 240 + i * 64, `bold 45px ${TYPE}`, "#2fb4b0")); if (glow) { c.save(); c.shadowColor = "#5a30ff"; c.shadowBlur = 38; for (let i = 0; i < 2; i++) type(c, p.sign, 262, 404, `bold 47px ${TYPE}`, "#e6d4e4"); c.restore(); } type(c, p.sign, 262, 404, `bold 47px ${TYPE}`, "#e6d4e4");
    type(c, "FAX/MEMORY", 234, 479, `bold 15px ${TYPE}`, "#94489c"); type(c, p.from, 780, 479, `bold 15px ${TYPE}`, "#94489c", "right");
  }
  function page(c, G, hand, drag, calm) {
    c.fillStyle = "#050308"; c.fillRect(0, 0, view.W, 550); times(c, G, null, true); const fl = G.flung, kept = G.kept >= 0 ? clamp((G.clock - G.kept) / 1.1) : 0; inside(c, "page", () => {
      if (fl) { const next = (fl.i + 1) % 3, back = fl.i === R.RIGHT; if (!back) { c.save(); c.globalAlpha = clamp((G.clock - fl.t) / 0.4); card(c, next, true); c.restore(); } const t = clamp((G.clock - fl.t) / (15 * F)), go = back ? Math.sin(t * Math.PI) * 0.35 : t * t, n = calm ? 1 : 5; for (let i = n - 1; i >= 0; i--) { c.save(); c.globalAlpha = (back ? 1 : 1 - t * 0.6) * (i ? 0.16 : 0.85); c.translate(fl.d * (go * 1050 - i * 34 * t), 0); c.transform(1, 0, fl.d * t * 0.12, 1, 0, 0); card(c, fl.i, false); c.restore(); } if (hand || !view.narrow) glove(c, "open", -fl.d, 507 + fl.d * (go * 1050 - 330), 330, { k: 0.8, ...CYAN, turn: fl.d * (0.5 + t) }); }
      else { c.save(); if (kept) { c.translate(507, 286); const k = 1 - ease(kept) * 0.86; c.scale(k, k); c.rotate(kept * 0.3); c.translate(-507, -286); } else if (drag) c.translate(drag.dx, Math.max(0, drag.dy) * 0.6); card(c, G.page, Math.floor(G.clock / F / 9) % 2 === 0 || calm); c.restore(); } });
    if (hand && !fl && !kept) glove(c, "touch", 1, hand.x, hand.y, { k: small() * 0.9, ...CYAN });
  }

  /* ---- S9, the way back */
  const SEG = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
  function led(c, x, y, h, text) {                                             /* four red figures; a point before the last one */
    const w = h * 0.56, t = h * 0.13; c.save(); c.lineCap = "butt"; text.replace(".", "").padStart(4, " ").split("").forEach((d, i) => { const X = x + i * h * 0.98, s = SEG[+d] ?? "0000000", B = [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 1, 0, 2], [1, 1, 1, 2], [0, 2, 1, 2]]; B.forEach(([a, b, e, f], n) => { const on = d !== " " && s[n] === "1", P = (p, q) => [X + p * w - q * h * 0.05, y + q * h / 2], p = P(a, b), q = P(e, f), l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = t * 0.18 / l; c.beginPath(); c.moveTo(mix(p[0], q[0], m), mix(p[1], q[1], m)); c.lineTo(mix(q[0], p[0], m), mix(q[1], p[1], m)); if (on) { c.strokeStyle = "rgba(255,20,10,.28)"; c.lineWidth = t * 2.6; c.stroke(); } c.strokeStyle = on ? "#ff1c12" : "#1e0605"; c.lineWidth = t; c.stroke(); }); }); c.fillStyle = "#ff1c12"; c.fillRect(x + 2 * h * 0.98 + w + t * 0.7, y + h - t * 0.6, t, t); c.restore();
  }
  const figure = (G) => Math.max(0, G.count).toFixed(1).padStart(5, " ").slice(-5);
  function device(c, G, hand) {
    let g = c.createRadialGradient(view.W / 2, 240, 40, view.W / 2, 260, 620); g.addColorStop(0, "#2c2c2b"); g.addColorStop(1, "#0c0c0d"); c.fillStyle = g; c.fillRect(0, 0, view.W, 550); inside(c, "device", () => {
      c.strokeStyle = "#060607"; c.lineWidth = 9; c.beginPath(); c.moveTo(306, -20); c.bezierCurveTo(320, 60, 360, 100, 404, 122); c.stroke(); c.beginPath(); c.moveTo(730, -10); c.bezierCurveTo(790, 90, 880, 90, 1010, 74); c.moveTo(905, 10); c.bezierCurveTo(950, 80, 920, 200, 1000, 256); c.stroke();
      c.save(); c.translate(418, 108); c.rotate(0.46); c.shadowColor = "#000"; c.shadowBlur = 50; c.shadowOffsetY = 24; c.fillStyle = "#0a0a0b"; c.fillRect(0, 0, 300, 250); c.shadowColor = "transparent"; c.strokeStyle = "#26262a"; c.lineWidth = 2; c.strokeRect(0, 0, 300, 250); c.fillStyle = "#6a5a3a"; c.fillRect(-26, 12, 32, 16);
      glowDot(c, 40, 34, 34, "rgba(150,220,40,.6)"); c.fillStyle = "#b8f040"; c.beginPath(); c.arc(40, 34, 10, 0, TAU); c.fill(); led(c, 82, 44, 46, figure(G)); c.strokeStyle = "#1c1c20"; for (const x of [118, 163, 210]) { c.beginPath(); c.moveTo(x, 34); c.lineTo(x, 104); c.stroke(); }
      /* the button of the box */ glowDot(c, 40, 82, 40, "rgba(255,240,220,.6)", 0.35 + 0.25 * Math.sin(G.clock * 5)); g = c.createRadialGradient(36, 78, 2, 40, 82, 17); g.addColorStop(0, "#f4f0e6"); g.addColorStop(1, "#8a8478"); c.fillStyle = g; c.beginPath(); c.arc(40, 82, 16, 0, TAU); c.fill(); type(c, "HOME", 40, 113, `bold 11px ${SANS}`, "#9a958a", "center");
      const r = lcg(44); for (let i = 0; i < 70; i++) { const v = 70 + r() * 150 | 0; c.fillStyle = `rgb(${v},${v},${v + 6})`; poly(c, [[r() * 300, 122 + r() * 70], [r() * 300, 122 + r() * 70], [r() * 300, 122 + r() * 70]]); c.globalAlpha = 0.35; c.fill(); } c.globalAlpha = 1; g = c.createLinearGradient(0, 180, 300, 200); g.addColorStop(0, "#7c0f12"); g.addColorStop(0.5, "#a4161a"); g.addColorStop(1, "#5c090c"); c.fillStyle = g; c.fillRect(-6, 186, 312, 460); c.strokeStyle = "#3c0608"; c.strokeRect(0, 194, 300, 440); mark(c, 7, 74, 232, 62, "#d8d2c8", 0.12); mark(c, 13, 164, 232, 62, "#d8d2c8", 0.12); c.fillStyle = "#1f5a94"; c.globalAlpha = 0.85; c.fillRect(66, 176, 130, 34); c.restore(); });
    if (hand) glove(c, "touch", 1, hand.x, hand.y, { k: small(), ...COLD });
  }
  /* three pictures of our own: a snail, a kettle, an umbrella */
  function picture(c, n, x, y, s, a) {
    c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= a; c.lineJoin = "round"; const red = "#b8241c", gold = "#b8923c", ink = "#2a1010", body = (fill, draw) => { c.beginPath(); draw(); c.fillStyle = fill; c.fill(); c.strokeStyle = "#f0e8e4"; c.lineWidth = 5; c.stroke(); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); };
    if (n === 0) { body(gold, () => { c.moveTo(-150, 100); c.quadraticCurveTo(-60, 40, 40, 70); c.quadraticCurveTo(110, 80, 110, 0); c.quadraticCurveTo(112, -50, 150, -48); c.quadraticCurveTo(184, -30, 172, 20); c.quadraticCurveTo(150, 120, 60, 122); c.lineTo(-150, 118); c.closePath(); }); body(red, () => c.arc(-20, -20, 92, 0, TAU)); c.strokeStyle = gold; c.lineWidth = 13; c.beginPath(); for (let i = 0; i < 90; i++) { const t = i / 90 * TAU * 2.3, r = 6 + i * 0.82; c.lineTo(-20 + Math.cos(t) * r, -20 + Math.sin(t) * r); } c.stroke(); c.strokeStyle = gold; c.lineWidth = 7; for (const d of [136, 164]) { c.beginPath(); c.moveTo(d, -40); c.lineTo(d + 14, -96); c.stroke(); } }
    if (n === 1) { body(red, () => { c.moveTo(-90, 110); c.quadraticCurveTo(-130, -10, -50, -50); c.lineTo(50, -50); c.quadraticCurveTo(130, -10, 90, 110); c.closePath(); }); body(gold, () => { c.moveTo(-100, 20); c.lineTo(-178, -40); c.lineTo(-160, -58); c.lineTo(-86, -20); c.closePath(); }); body(gold, () => c.ellipse(0, -54, 58, 14, 0, 0, TAU)); body(red, () => c.arc(0, -74, 13, 0, TAU)); c.strokeStyle = gold; c.lineWidth = 16; c.beginPath(); c.moveTo(-66, -60); c.quadraticCurveTo(0, -190, 66, -60); c.stroke(); body(gold, () => c.rect(-96, 60, 192, 18)); }
    if (n === 2) { body(red, () => { c.moveTo(-160, 10); c.quadraticCurveTo(0, -230, 160, 10); c.quadraticCurveTo(120, -22, 80, 10); c.quadraticCurveTo(40, -22, 0, 10); c.quadraticCurveTo(-40, -22, -80, 10); c.quadraticCurveTo(-120, -22, -160, 10); }); body(gold, () => { c.moveTo(0, -112); c.quadraticCurveTo(60, -60, 80, 10); c.quadraticCurveTo(40, -22, 0, 10); c.quadraticCurveTo(-40, -22, -80, 10); c.quadraticCurveTo(-60, -60, 0, -112); }); c.strokeStyle = gold; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 118); c.quadraticCurveTo(2, 150, -28, 146); c.stroke(); } c.restore();
  }
  function lift(c, G, hand, calm) {
    const W = view.W, n = view.narrow, t = calm ? 2 : G.clock, X = n ? W * 0.3 : W / 2 - 498 + 318, Y = n ? 330 : 348, s = n ? 0.72 : 1; c.save(); c.globalCompositeOperation = "lighter";
    /* red writing on the ceiling, seen from below, and a red thread */
    if (!n) { c.save(); c.translate(W / 2 + 160, 84); c.transform(1, -0.03, -0.55, 1, 0, 0); c.scale(1, -0.72); c.globalAlpha = 0.9; ["HOLD THE THREAD: 417", "KNOTS IN ORDER 583-312", "LOOM TURNING, NO SLACK"].forEach((l, i) => wide(c, l, i * 14, i * 32 - 14, 19 - i, { color: "#c01c30", weight: 0.13, spread: 0.74 })); c.restore(); c.strokeStyle = "#c82040"; c.lineWidth = 2.6; poly(c, [[W / 2 + 152, 108], [W / 2 + 200, 140], [W / 2 + 196, 156], [W / 2 + 168, 172], [W / 2 + 152, 108]], false); c.stroke(); poly(c, [[W / 2 + 264, 180], [W / 2 + 290, 132], [W / 2 + 336, 148], [W + 10, 96]], false); c.stroke(); }
    c.strokeStyle = "rgba(60,180,215,.75)"; c.lineWidth = 7 * s; c.beginPath(); c.arc(X - 4, Y - 58 * s, 98 * s, Math.PI * 0.86 + t * 0.2, Math.PI * 1.5 + t * 0.2); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(X - 4, Y - 58 * s, 86 * s, Math.PI * 0.8, Math.PI * 1.55); c.stroke();
    c.strokeStyle = "rgba(220,190,60,.5)"; c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { c.strokeRect(X + (20 + i * 12) * s, Y - 66 * s + i * 2, 42 * s, 112 * s - i * 6); } for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(X + 20 * s, Y + (-66 + i * 16) * s); c.lineTo(X + 110 * s, Y + (-58 + i * 14) * s); c.stroke(); }
    c.restore();
    /* the packet: the fax folded into a paper boat, as if of glass */
    const bob = calm ? 0 : Math.sin(G.clock * 1.6) * 5; c.save(); c.translate(X, Y + bob - 8 * s); c.scale(s, s); c.rotate(calm ? 0 : Math.sin(G.clock * 0.9) * 0.05); const pane = (p, k) => { poly(c, p); c.fillStyle = k; c.fill(); c.strokeStyle = "rgba(255,244,230,.75)"; c.lineWidth = 1.8; c.stroke(); }; pane([[-92, 6], [92, 6], [58, 66], [-58, 66]], "rgba(214,196,184,.5)"); pane([[0, -84], [34, 6], [-34, 6]], "rgba(228,210,200,.55)"); pane([[-92, 6], [0, 66], [-58, 66]], "rgba(190,150,150,.35)"); pane([[92, 6], [0, 66], [58, 66]], "rgba(240,224,214,.4)"); c.strokeStyle = "rgba(160,60,60,.35)"; c.lineWidth = 1; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-70 + i * 5, 16 + i * 9); c.lineTo(70 - i * 5, 16 + i * 9); c.stroke(); } c.restore();
    const rnd = lcg(Math.floor(t * 6) * 7 + 3); for (let i = 0; i < 7; i++) { const x = n ? 18 : W / 2 - 336, y = (n ? 430 : 389) + i * 17.6; c.fillStyle = "#43a6ae"; c.fillRect(x, y - 7, 5, 5); type(c, String(Math.floor(rnd() * 10 ** (5 + (i * 3) % 5))), x + 8, y, `bold 13px ${TYPE}`, "#4fb4ba"); }
    const spark = (x, y0, y1, k) => { c.save(); c.globalCompositeOperation = "lighter"; const q = lcg(Math.floor(t * 11) + x); for (const d of [0, 1]) { c.beginPath(); for (let y = y0; y <= y1; y += (y1 - y0) / 12) c.lineTo(x + (q() - 0.5) * 22 * k, y); c.strokeStyle = d ? "rgba(255,240,230,.9)" : "rgba(200,140,200,.45)"; c.lineWidth = d ? 1.4 : 5 * k; c.stroke(); } glowDot(c, x, y0, 24 * k, "#fff"); glowDot(c, x, y1, 24 * k, "#fff"); c.restore(); }; spark(W / 2 + (n ? 110 : 182), 206, 384, 1); spark(W / 2 - (n ? 196 : 385), 264, 322, 0.4); spark(W / 2 + (n ? 200 : 470), 262, 302, 0.35);
    const kept = G.clock - G.snap, showing = R.shown(); if (showing) { const e = clamp((R.SHOTS[G.shots] + 7 - G.count) / 6), wob = calm ? 0 : Math.sin(G.clock * 3) * 8; picture(c, G.shots, W / 2 + (n ? 20 : 130) + wob, 278, mix(0.5, n ? 0.95 : 1.55, ease(e)), 0.78 * ease(e * 2)); }
    if (kept < 0.7 && G.shots) { const e = ease(kept / 0.7); picture(c, G.shots - 1, mix(W / 2 + (n ? 20 : 130), X, e), mix(278, Y, e), mix(n ? 0.95 : 1.55, 0.12, e), 1 - e * 0.5); if (kept < 0.12 && !calm) { c.fillStyle = "rgba(255,240,230,.18)"; c.fillRect(0, 0, W, 550); } }
    for (let i = 0; i < 3; i++) { const x = X + (i - 1) * 34 * s, y = Y + 88 * s; c.strokeStyle = "rgba(240,224,214,.6)"; c.lineWidth = 1.4; c.strokeRect(x - 13, y - 11, 26, 22); if (i < G.shots) picture(c, i, x, y, 0.062, 1); }
    if (hand) { const shut = kept < 0.45 && G.shots > 0; glove(c, shut ? "fist" : "touch", 1, hand.x, hand.y, { k: small() * (shut ? 0.9 : 1), white: "#d8dcf0", sheen: "#4a7ad8", cuff: "#24408c" }); }
  }
  /* the end: the fax comes out on paper */
  function home(c, G, calm) {
    const W = view.W, n = view.narrow, t = calm ? 1 : ease(G.t / 1.6), w = n ? 330 : 430, x = W / 2 - w / 2; let g = c.createLinearGradient(0, 0, 0, 550); g.addColorStop(0, "#0a0c12"); g.addColorStop(1, "#141018"); c.fillStyle = g; c.fillRect(0, 0, W, 550); c.save(); c.beginPath(); c.rect(0, 58, W, 492); c.clip(); c.translate(0, (t - 1) * 440); c.shadowColor = "#000"; c.shadowBlur = 40; c.fillStyle = "#e4ddcc"; c.fillRect(x, 40, w, 452); c.shadowBlur = 0; const ink = "#2a2630", f = (s, b = "") => `${b} ${s}px ${TYPE}`, L = x + 28;
    wide(c, "FAX 417", L, 80, 15, { color: ink }); type(c, `${R.SLIP.date}  ${R.SLIP.time}`, x + w - 28, 94, f(n ? 13 : 15, "bold"), ink, "right"); c.fillStyle = ink; c.fillRect(L, 108, w - 56, 1.6); type(c, "From: Nuna, room 312", L, 132, f(n ? 14 : 16), ink); type(c, "To:   Bru", L, 152, f(n ? 14 : 16), ink); const s = n ? 19 : 24; ["Keep the bread", "warm for me.", "The night boat is", "late, not lost."].forEach((l, i) => type(c, l, L, 200 + i * 33, f(s, "bold"), ink)); type(c, "Nuna", x + w - 30, 346, `italic bold ${n ? 22 : 27}px ${TYPE}`, ink, "right"); c.fillRect(L, 366, w - 56, 1.2); for (let i = 0; i < 3; i++) { c.strokeStyle = ink; c.lineWidth = 1.2; const X = x + w * (0.2 + i * 0.3); c.strokeRect(X - 42, 380, 84, 70); picture(c, i, X, 418, 0.19, 0.9); } type(c, "key: snail, kettle, umbrella", x + w / 2, 474, f(n ? 11 : 13), ink, "center"); c.restore();
    c.fillStyle = "#1c1e26"; c.fillRect(x - 40, 30, w + 80, 34); c.fillStyle = "#05060a"; c.fillRect(x - 14, 56, w + 28, 8); c.fillStyle = "#3a3e4a"; c.fillRect(x - 40, 30, w + 80, 2); glowDot(c, x - 22, 46, 14, "rgba(120,230,120,.9)"); if (!n) for (let i = 0; i < 9; i++) mark(c, i * 2, x + w - 150 + i * 18, 39, 11, "#5a6070", 0.13);
  }

  /* ---- the city: signs that say their name, gloves, selector */
  function globeAt(G) { const W = view.W, cx = view.narrow ? W / 2 : W / 2 + 6, drop = ease(G.globe), p = ease(G.pull), far = (view.narrow ? 190 : 118); const y = mix(-90, far, drop), low = 262, grab = G.held || G.auto || G.pull > 0 ? 1 : 0; art.low = mix(art.low ?? 0, grab, 0.18); return { x: cx, y: mix(y, low, art.low), r: mix(view.narrow ? 46 : 49, 61, art.low), open: clamp((G.pull - 0.12) / 0.88), w: mix(180, view.narrow ? W : W, p), h: mix(130, view.narrow ? 550 * W / 996 : 550 * W / 996, p), spin: G.clock * 0.5, glow: 1.25 + 0.4 * (1 - p) }; }
  const NAMES = [["NIGHT", 315, 71, 58], ["PAPER", 586, 214, 100], ["THREAD", 681, 201, 90], ["LOOM 9", 75, 310, 36]];
  function city(c, G, hand, calm) {
    const W = view.W, n = view.narrow, k = n ? 0.62 : 1, L = n ? 0 : W / 2 - 498, flying = G.stage === "fly" || G.stage === "road";
    if (G.stage === "cross") {
      if (G.names && Math.abs(G.spin - G.face) < 0.3) for (const [t, x, y, Z] of NAMES) { const p = window.CITY.project(x, y, Z, G); if (p) wide(c, t, p[0], p[1] + 26, 9, { color: "#e4ecf4", align: "center", glow: "#406080" }); }
      c.save(); c.globalAlpha = 1 - ease((G.pull - 0.45) / 0.4); selector(c, G); c.restore(); if (R.faceName() === "WORLD" && !window.CITY.ready) { const b = globeAt(G); c.save(); c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.clip(); c.drawImage(art.map, b.x - b.r * 2, b.y - b.r * 1.1, b.r * 4, b.r * 2.2); c.restore(); } }
    if (G.stage === "net") { inside(c, n ? "shop" : "net", () => net(c, ease(G.pull))); layer(c, G, 9, "#a79a9a"); title(c, "FIND > COPY HOUSE:", G.pull > 0.55 ? "FOUND" : null, { color: "#a89c98", glow: "#c8b8b0" }); }
    if (G.stage === "road" && !G.go && G.v === 0) title(c, "FIND > COPY HOUSE:", null, { color: "#a89c98" });
    /* gloves: they point to fly and rise, open, to stop */
    const sway = calm ? 0 : Math.sin(G.clock * 1.3) * 4, lean = hand ? [(hand.x - W / 2) * 0.05, (hand.y - 275) * 0.05] : [0, 0], base = (side, x) => (n ? W / 2 + side * Math.abs(x - 498) * k * 0.62 : W / 2 + side * Math.abs(x - 498));
    if (flying) {
      const point = G.go && G.v < 0.55 ? 1 : 0, fist = G.go && !point ? 1 : 0; art.pose = [["point", point], ["fist", fist], ["open", 1 - point - fist]].map(([p, v], i) => mix(art.pose?.[i] ?? v, v, calm ? 1 : 0.35)); ["point", "fist", "open"].forEach((p, i) => { const a = art.pose[i]; if (a < 0.03) return; const at = S.GLOVES[p].at; for (const s of [-1, 1]) glove(c, p, s, base(s, at[0]) + lean[0], (n ? 550 - (550 - at[1]) * k * 0.86 : at[1]) + (1 - a) * 90 + sway * s + lean[1], { k, a: clamp(a * 1.6 - 0.3) }); });
    } else if (G.stage === "cross" && (G.held || G.auto || G.pull > 0.02)) { const b = globeAt(G), d = mix(b.r - 6, b.w / 2 - 20, ease(b.open)); for (const s of [-1, 1]) glove(c, "grab", s, b.x + s * d, b.y + 4, { k: k * 1.05 }); }
    else if (G.stage === "net" && G.pull > 0) for (const s of [-1, 1]) glove(c, "open", s, W / 2 + s * mix(90, W * 0.5, ease(G.pull)), mix(330, 420, G.pull), { k: k * 0.8, ...COLD, turn: -s * 0.3 });
    else { const rest = G.stage === "net" ? 0.5 : clamp((G.t - 1.1) / 0.7); if (rest < 1) for (const s of [-1, 1]) glove(c, "open", s, base(s, 182), (n ? 550 - 300 * k * 0.86 : 250) + ease(rest) * 420, { k }); if (hand && rest > 0.3) glove(c, "touch", hand.x < W * 0.42 ? -1 : 1, hand.x, hand.y, { k: small() * 0.92 }); }
  }

  /* where the pointed thing is, for the glove of a visitor who uses the keys */
  function keyHand(G) {
    const T = R.TABLE[G.stage]; if (T) { const g = rolled(G.stage, G); return { x: g.x + Math.floor(G.cursor / g.rows) * g.cw - g.off + g.cw * 0.6, y: g.y + (G.cursor % g.rows) * g.ch + g.ch * 0.6 }; }
    const on = { map: () => onto("map", ...(G.line ? R.SPOT : G.aim)), lock: () => { const p = G.pieces[G.hand]; return G.shut || !p ? onto("lock", 640, 380) : onto("lock", p.x, p.y); }, shop: () => { const [, x, y, w, h] = S.SHOP.things[G.item]; return onto("shop", x + w / 2, y + h / 2); }, machine: () => onto("machine", 300, 120), device: () => onto("device", 418 + 40 * 0.896 - 82 * 0.444, 108 + 40 * 0.444 + 82 * 0.896), lift: () => [view.W * 0.72, 420], page: () => onto("page", 700, 420), desk: () => [view.W / 2, 400] }[G.stage]; if (!on) return null; const [x, y] = on(); return { x, y };
  }
  function draw(c, G, { hand = null, drag = null, calm = false } = {}) {
    const h = hand && hand.keys && G.t < 0.9 ? null : hand; keyed = h && h.keys ? 0.6 : 1; switch (G.stage) {
      case "fly": case "cross": case "road": case "net": return city(c, G, h, calm);
      case "map": return map(c, G, h); case "lock": return lock(c, G, h, calm); case "plan": return plan(c, G, calm); case "desk": return front(c, G, h); case "ledger": return ledger(c, G, h); case "address": return address(c, G, calm);
      case "shop": case "machine": return shop(c, G, h, calm); case "times": return times(c, G, h); case "page": return page(c, G, h, drag, calm); case "device": return device(c, G, h); case "lift": return lift(c, G, h, calm); case "home": return home(c, G, calm);
    }
  }

  /* what is under a point of the picture */
  const within = (p, x, y) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
  function hit(G, x, y) {
    const T = R.TABLE[G.stage], p = pads(); if (T && !view.narrow) { const q = Math.floor((x - p.x) / p.s), r = Math.floor((y - p.y) / p.s); if (q >= 0 && q < 3 && r >= 0 && r < 3) return { arrow: ARROWS[r * 3 + q] ?? [0, 0] }; }
    if (T) { const g = rolled(G.stage, G), q = Math.floor((x - g.x + g.off) / g.cw), r = Math.floor((y - g.y) / g.ch); return q >= 0 && q < g.cols && r >= 0 && r < g.rows ? { cell: q * g.rows + r } : {}; }
    const [fx, fy] = film(G.stage, x, y); switch (G.stage) {
      case "cross": { const s = selectorAt(), b = globeAt(G); if (G.globe > 0.5 && Math.hypot(x - b.x, y - b.y) < b.r * 1.5) return { globe: true }; return Math.hypot(x - s.x, y - s.y) < s.r ? { selector: true } : {}; }
      case "map": { const a = padAt(), [u, v] = view.narrow ? [x, y] : [fx, fy], q = Math.round((u - a.x) / a.dx), r = Math.round((v - a.y) / a.dy); if (q >= 0 && q < 3 && r >= 0 && r < 4 && Math.abs(u - a.x - q * a.dx) < a.dx * 0.5 && Math.abs(v - a.y - r * a.dy) < a.dy * 0.5) return { digit: String(PAD[r][q]) }; return { map: [fx, fy] }; }
      case "lock": { if (G.shut) return within([[503, 100], [690, 430], [316, 430]], fx, fy) ? { pyramid: true } : {}; let best = -1, near = 60; G.pieces.forEach((q, i) => { if (q.in) return; const d = within(turned(i, q), fx, fy) ? 0 : Math.hypot(q.x - fx, q.y - fy); if (d < near) { near = d; best = i; } }); return best >= 0 ? { block: best } : {}; }
      case "shop": { let best = -1, size = 1e9; S.SHOP.things.forEach(([kind, a, b, w, h], i) => { const m = kind === "table" ? 18 : 9; if (fx > a - m && fx < a + w + m && fy > b - m && fy < b + h + m && w * h < size) { size = w * h; best = i; } }); return best >= 0 ? { thing: best } : {}; }
      default: return {};
    }
  }
  const resize = (W, narrow) => { view = { W, narrow }; };
  window.ROOMS = { prepare, resize, draw, hit, film, onto, panel, globeAt, keyHand, led, figure, selectorAt, pan: (stage, d) => { scroll[stage] = Math.max(0, scroll[stage] + d); }, get art() { return art; }, get view() { return view; } };
})();
