"use strict";
/* The round scope: the chart of the tunnels and, when somebody listens, the sight with its level line.
   Measures come from the corrected frames; the radius of the inner line is 400 units, the middle is [500, 500]. */
const SCOPE = ((C, T, N) => {
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const THEMES = {
    film: { bg: "#020404", land: [112, 84, 56], dark: "rgba(24,23,26,.88)", mid: "rgba(17,14,14,.3)", line: "198,138,44", route: "#ffe2b8", mark: "#ff5b2e", hot: "#ff7a45", halo: "rgba(190,60,44,.75)", tab: "#ff7a45", tabInk: "#2a0802", label: "#ffb489", wall: "#f0563c", ring: "#4d8f95", block: "#ee8d2c", tick: "#a9bdbd", cross: "205,200,190", grid: "rgba(150,140,130,.13)", dash: "#d9a640", side: "#e8e2d2", box: "#8a5a34", text: "#f4e6d2", lamp: "#ffb04a", iced: "#dff4f6", band: "#8a4a1c", olive: "#4a3416", gold: "#e09a3c", disc: "#8a4420" },
    set: { bg: "#050301", land: [186, 106, 48], dark: "rgba(16,5,1,.86)", mid: "rgba(44,16,3,.66)", line: "150,104,42", route: "#f7ecd0", mark: "#dcc078", hot: "#fff2c8", halo: "rgba(220,190,120,.45)", tab: "#dcc078", tabInk: "#2c1804", label: "#f0e6ca", wall: "#f6efda", ring: "#7e5f2c", block: "#e6dfb4", tick: "#dfeade", cross: "214,150,70", grid: "rgba(0,0,0,0)", dash: "#e0c88c", side: "#f4f6ea", box: "#8d8f74", text: "#f2f3e6", lamp: "#ffd98a", iced: "#eef6f0", band: "#6b431b", olive: "#474326", gold: "#d2ad62", disc: "#7a4c28" },
  };
  const rough = (() => { let land = null; const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; }, noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), s = (v) => v * v * (3 - 2 * v), a = s(x - X), b = s(y - Y); return (h(X, Y) * (1 - a) + h(X + 1, Y) * a) * (1 - b) + (h(X, Y + 1) * (1 - a) + h(X + 1, Y + 1) * a) * b; }, S = 300;
    /* a hill seen from above, lit from one side: brightness 0 to 1 */
    return () => { if (land) return land; const v = new Float32Array(S * S), o = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let f = 1 / 58, a = 1, s = 0; for (let i = 0; i < 3; i++, f *= 2.1, a *= .5) s += a * Math.abs(noise(x * f + 7, y * f + 31 * i) - .5); v[y * S + x] = s; } for (let y = 1; y < S; y++) for (let x = 1; x < S; x++) o[y * S + x] = Math.max(0, Math.min(1, .55 + (v[y * S + x] - v[(y - 1) * S + x - 1]) * 5.5)); land = { o, S }; return land; };
  })();
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const trace = (c, p, soft) => { c.beginPath(); c.moveTo(...p[0]); if (!soft || p.length < 3) for (const q of p) c.lineTo(...q); else { for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)], k = .15; c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]); } } };
  const hexagon = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + r * Math.cos(i * TAU / 6), y + r * Math.sin(i * TAU / 6)); c.closePath(); };

  /* where the ring stands in a stage of w × h px: like the frame, cut above and below, when the window is wide */
  const fit = (w, h) => { const wide = w >= 700, R = wide ? Math.min(w * .345, h / 1.32) : Math.min(w * .455, h * .455); return { w, h, s: R / 400, cx: w / 2, cy: h / 2, wide }; };
  const at = (f, [x, y]) => [f.cx + (x - 500) * f.s, f.cy + (y - 500) * f.s], from = (f, x, y) => [(x - f.cx) / f.s + 500, (y - f.cy) / f.s + 500];

  /* the still parts are drawn once: ground below the sweep, lines above it */
  let kept = {}; const forget = () => { kept = {}; };
  const still = (f, k, theme, listen) => {
    const key = [f.w, f.h, k, theme, listen].join(); if (kept.key === key) return kept;
    const t = THEMES[theme], m = C[theme], under = canvas(f.w * k, f.h * k), over = canvas(f.w * k, f.h * k), u = under.getContext("2d"), o = over.getContext("2d");
    u.fillStyle = t.bg; u.fillRect(0, 0, under.width, under.height); for (const c of [u, o]) { c.scale(k, k); c.translate(f.cx, f.cy); c.scale(f.s, f.s); c.translate(-500, -500); }
    if (!listen) {
      const land = rough(), g = canvas(land.S, land.S), gc = g.getContext("2d"), px = gc.createImageData(land.S, land.S);
      for (let i = 0; i < land.S ** 2; i++) { const x = (i % land.S) / land.S, y = Math.floor(i / land.S) / land.S, streak = .92 + .16 * Math.abs(Math.sin(i % land.S * 1.9) * Math.sin(i % land.S * .37)), up = theme === "set" ? Math.max(0, Math.min(1, (x - y * 1.1 + .1) * 2.2)) : 0, high = theme === "set" ? .62 + .55 * up : .5 + .6 * Math.max(0, 1 - Math.hypot(x - .4, y - .36) * 1.7), v = (1 + (land.o[i] - .5) * (theme === "set" ? .16 + .8 * up : .42)) * high * streak; for (let j = 0; j < 3; j++) px.data[i * 4 + j] = t.land[j] * v * (theme === "set" && j === 1 ? .82 + .22 * up : 1); px.data[i * 4 + 3] = 255; }
      gc.putImageData(px, 0, 0); u.save(); u.beginPath(); u.arc(500, 500, 400, 0, TAU); u.clip(); u.imageSmoothingQuality = "high"; u.drawImage(g, 100, 100, 800, 800); if (theme === "set") { u.fillStyle = "rgba(6,3,0,.72)"; u.beginPath(); for (const p of [...m.walls[1], [640, 950], [60, 950], [60, 440]]) u.lineTo(...p); u.fill(); } u.restore();
    }
    /* grid of small crosses: 61 units, the same on both frames */
    const p = 60.6, x0 = 500 - 6 * p - (theme === "film" ? 3.6 : 0), y0 = 500 - 6 * p - (theme === "film" ? 21 : 17);
    for (let i = -8; i < 21; i++) for (let j = -8; j < 21; j++) { const x = x0 + i * p, y = y0 + j * p, inside = Math.hypot(x - 500, y - 500) < 396; o.strokeStyle = `rgba(${t.cross},${inside ? (theme === "film" ? .75 : .6) : .28})`; o.lineWidth = theme === "film" ? 1.6 : 2.2; o.beginPath(); o.moveTo(x - 3.4, y); o.lineTo(x + 3.4, y); o.moveTo(x, y - 3.4); o.lineTo(x, y + 3.4); o.stroke(); }
    o.strokeStyle = t.grid; o.lineWidth = 1; o.save(); o.beginPath(); o.arc(500, 500, 398, 0, TAU); o.clip(); for (let i = 0; i < 14; i++) { o.beginPath(); o.moveTo(x0 + i * p, 90); o.lineTo(x0 + i * p, 910); o.moveTo(90, y0 + i * p); o.lineTo(910, y0 + i * p); o.stroke(); }
    if (!listen) {
      for (const [a, pts, sharp] of m.lines) { o.strokeStyle = `rgba(${t.line},${a})`; o.lineWidth = theme === "film" ? 1.9 : 2.6; o.lineJoin = "round"; trace(o, pts, !sharp); o.stroke(); }
      o.strokeStyle = t.dash; o.globalAlpha = .8; o.lineWidth = 1.8; o.setLineDash([5, 7]); for (const d of m.dashes) { trace(o, d, true); o.stroke(); } o.setLineDash([]); o.globalAlpha = 1;
      o.fillStyle = t.dash; for (const [x, y] of [...m.dots, ...m.ringed]) { o.beginPath(); o.arc(x, y, 3.2, 0, TAU); o.fill(); } o.strokeStyle = t.dash; o.lineWidth = 1.4; for (const [x, y] of m.ringed) { o.beginPath(); o.arc(x, y, 8, 0, TAU); o.stroke(); }
      o.strokeStyle = t.wall; if (theme === "film") { o.lineWidth = 1; o.globalAlpha = .7; trace(o, m.walls[0]); o.stroke(); o.globalAlpha = 1; o.lineWidth = 4; o.setLineDash([1.6, 1.8]); } else { o.lineWidth = 4; o.setLineDash([5, 4.6]); } for (const w of m.walls) { trace(o, w); o.stroke(); } o.setLineDash([]);
      if (theme === "film" && f.s > .6) { T.write(o, "PERIMETER -", 392, 574.5, 10, { color: t.wall, wide: .84 }); T.write(o, "HOLDFAST", 392 + T.width("PERIMETER - ", 10) * .84 + 8, 574.5, 10, { color: t.wall, weight: .24, wide: .84 }); }
    }
    const v = o.createRadialGradient(500, 500, 280, 500, 500, 400); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(.7, "rgba(0,0,0,.22)"); v.addColorStop(1, "rgba(0,0,0,.8)"); if (!listen) { o.globalCompositeOperation = "source-over"; o.fillStyle = v; o.fillRect(90, 90, 820, 820); } o.restore();
    ring(o, t, theme, listen); if (listen) sight(o, t, f); corners(o, t, f, listen);
    return kept = { key, under, over };
  };
  const ring = (c, t, theme, listen) => {
    c.strokeStyle = t.ring; c.lineWidth = theme === "film" ? 2.4 : 3.4; c.beginPath(); c.arc(500, 500, 399, 0, TAU); if (!listen) c.stroke();
    c.lineWidth = theme === "film" ? 9 : 13; for (let i = 0; i < 180; i++) { const a = i * 2 * RAD, warm = theme === "film" ? .55 + .45 * Math.max(0, Math.cos(a + .3)) : 1; c.globalAlpha = warm; c.strokeStyle = t.block; c.beginPath(); c.arc(500, 500, 413, a - .0115, a + .0115); c.stroke(); } c.globalAlpha = 1;
    c.strokeStyle = t.tick; c.lineCap = "round"; for (let i = 0; i < 120; i++) { const a = i * 3 * RAD, s = Math.sin(a), q = Math.cos(a); c.lineWidth = theme === "film" ? 1.7 : 3.6; c.globalAlpha = theme === "film" ? .75 : .9; c.beginPath(); c.moveTo(500 + 425 * q, 500 + 425 * s); c.lineTo(500 + 439 * q, 500 + 439 * s); c.stroke(); }
    if (theme === "film") for (let i = 0; i < 36; i++) { const a = i * 10 * RAD, s = Math.sin(a), q = Math.cos(a), l = i % 3 ? 0 : 1; c.lineWidth = l ? 2.4 : 1.6; c.strokeStyle = l ? t.tick : t.ring; c.beginPath(); c.moveTo(500 + (l ? 398 : 400) * q, 500 + (l ? 398 : 400) * s); c.lineTo(500 + (l ? 421 : 408) * q, 500 + (l ? 421 : 408) * s); c.stroke(); }
    c.globalAlpha = 1; c.lineCap = "butt";
  };
  /* rings of the sight, from the frame with the level line */
  const sight = (c, t, f) => {
    const arc = (r, w, col, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.arc(500, 500, r, 0, TAU); c.stroke(); c.setLineDash([]); };
    arc(385, 27, t.band); for (let i = 0; i < 36; i++) { const a = (i * 10 + 4) * RAD; c.save(); c.translate(500 + 385 * Math.cos(a), 500 + 385 * Math.sin(a)); c.rotate(a + Math.PI / 2); T.write(c, String(i * 10).padStart(3, "0"), 0, -5, 10, { align: .5, color: "rgba(10,5,0,.75)", weight: .2 }); c.restore(); }
    arc(232, 3.4, t.gold); arc(207, 26, t.olive); arc(160, 1, `rgba(${t.line},.4)`); arc(133, 2.6, t.route, [8, 6]);
    for (let i = 0; i < 36; i++) { const a = (i * 10 + 5) * RAD; c.save(); c.translate(500 + 243 * Math.cos(a), 500 + 243 * Math.sin(a)); c.rotate(a + Math.PI / 2); T.write(c, String(i % 10) + "0", 0, -3.5, 7, { align: .5, color: t.gold }); c.restore(); }
    const g = c.createRadialGradient(500, 500, 0, 500, 500, 76); g.addColorStop(0, t.gold); g.addColorStop(.33, t.gold); g.addColorStop(.36, t.disc); g.addColorStop(.6, t.disc); g.addColorStop(.62, t.band); g.addColorStop(1, t.disc); c.fillStyle = g; c.beginPath(); c.arc(500, 500, 76, 0, TAU); c.fill();
    c.fillStyle = t.route; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(495, 500 + 16 * q); c.lineTo(505, 500 + 16 * q); c.lineTo(500, 500 + 8 * q); c.fill(); } for (const y of [325, 388, 414]) T.write(c, "0", 502, y - 6, 11, { align: .5, color: t.text });
    c.strokeStyle = t.route; c.lineWidth = 2; for (const [y, q, n] of [[427, 1, "10"], [623, -1, "10"], [264, 1, "20"], [736, -1, "20"]]) { c.globalAlpha = y === 427 ? .45 : .9; c.beginPath(); c.moveTo(366, y + 11 * q); c.lineTo(366, y); c.moveTo(634, y + 11 * q); c.lineTo(634, y); c.setLineDash([]); c.stroke(); c.setLineDash([5, 4]); c.beginPath(); c.moveTo(366, y); c.lineTo(500, y + 7 * q); c.lineTo(634, y); c.stroke(); c.setLineDash([]); T.write(c, n, 358, y, 9, { align: 1, color: t.text }); T.write(c, n, 642, y, 9, { color: t.text }); } c.globalAlpha = 1;
  };
  const corners = (c, t, f, listen) => {
    c.strokeStyle = t.side; c.lineWidth = 6; c.lineCap = "round";
    if (f.wide) {
      if (!listen) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(500 + 448 * q, 501); c.lineTo(500 + 502 * q, 501); c.stroke(); }
      c.strokeStyle = t.box; c.lineWidth = listen ? 5 : 3.6; for (const q of [-1, 1]) { const x = listen ? 500 + q * 470 : 500 + q * 507; c.strokeRect(x - 62, 309, 124, 41); if (listen) c.strokeRect(500 + q * 556 - 17, 292, 34, 196); }
      if (listen) for (const q of [-1, 1]) { "WAYv".split("").forEach((ch, i) => T.write(c, ch, 500 + q * 556, 306 + i * 44, 26, { align: .5, weight: .24, wide: .8, color: t.text })); }
    }
    c.lineCap = "butt";
  };

  /* one picture. S: { f, k, theme, G, sel, sweep, listen: null | { p, tilt }, time, calm, shown: door whose way is shown } */
  const paint = (c, S) => {
    const { f, k, theme, G, listen } = S, t = THEMES[theme], m = C[theme], base = still(f, k, theme, Boolean(listen)), W = base.under.width, H = base.under.height; if (c.canvas.width !== W || c.canvas.height !== H) { c.canvas.width = W; c.canvas.height = H; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(base.under, 0, 0); const place = () => { c.setTransform(k * f.s, 0, 0, k * f.s, k * (f.cx - 500 * f.s), k * (f.cy - 500 * f.s)); }; place();
    if (!listen) { /* the light turns like a hand of a clock and fades behind itself */
      const g = c.createConicGradient(S.sweep * RAD, 500, 500); g.addColorStop(0, t.dark); g.addColorStop(theme === "set" ? .2 : .42, t.dark); g.addColorStop(theme === "set" ? .32 : .56, t.mid); g.addColorStop(theme === "set" ? .5 : .74, theme === "set" ? "rgba(44,16,3,.44)" : "rgba(0,0,0,0)"); if (theme === "set") { g.addColorStop(.76, "rgba(30,14,3,.42)"); g.addColorStop(.88, "rgba(20,10,2,.3)"); g.addColorStop(.94, "rgba(0,0,0,0)"); } else g.addColorStop(.86, "rgba(0,0,0,0)"); g.addColorStop(.998, "rgba(0,0,0,0)"); g.addColorStop(1, t.dark); c.fillStyle = g; c.beginPath(); c.arc(500, 500, 400, 0, TAU); c.fill();
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base.over, 0, 0); place();
    const box = (s, x) => { if (f.wide) T.write(c, s, x, 321, 17, { align: .5, weight: .25, wide: Math.min(1, 106 / T.width(s, 17)), color: t.text }); }, q = listen ? 470 : 507; box(`OAT ${N.outside(G)}°C`, 500 - q); box(`IN ${N.home(G)}/${N.total(G)}`, 500 + q);
    if (listen) hear(c, S, t); else map(c, S, t, m);
  };
  const where = (S, p) => { const m = C[S.theme]; if (p.state === "walking") return C.along(C.points(m, p.path[p.leg], p.path[p.leg + 1]), Math.min(1, p.f)); const n = ["door", "opening", "lock", "lift", "home"].includes(p.state) ? p.door : p.node; const [x, y] = m.at[n]; if (p.state !== "door" && p.state !== "opening") return [x, y]; const line = S.G.parties.filter((o) => o.door === p.door && (o.state === "door" || o.state === "opening")), i = line.indexOf(p); return [x - 4 + i * 46, y - 30]; };
  const map = (c, S, t, m) => {
    const { G, f, sel } = S, big = Math.max(1, 1 / f.s), p = G.parties.find((q) => q.id === sel);
    /* the way: of who walks, or to the door that is being chosen */
    const path = p && (p.state === "walking" ? p.path.slice(p.leg) : p.state === "known" && S.shown ? N.way(G, p, S.shown) : null);
    for (const q of G.parties) if (q.state === "walking" && q !== p) line(c, m, q.path.slice(q.leg), q.f, `rgba(${t.line},.95)`, 3);
    if (path) line(c, m, path, p.state === "walking" ? p.f : 0, t.route, 4 * Math.min(1.6, big));
    for (const e of Object.keys(G.ice)) { const pts = m.ways[e]; for (const a of [.2, .38, .55, .72, .88]) { const [x, y] = C.along(pts, a), r = 6 * Math.min(1.5, big); c.strokeStyle = t.iced; c.lineWidth = 4 * Math.min(1.5, big); c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke(); } }
    for (const d of [1, 2, 3]) { const [x, y] = m.at[d], job = G.jobs.find((j) => j.kind === "door" && j.p.door === d), inside = G.parties.filter((q) => q.state === "lock" && q.door === d).reduce((n, q) => n + q.n, 0), r = 10 * Math.min(1.6, big), chosen = p && p.state === "known" && +S.shown === d; c.fillStyle = job ? t.lamp : t.bg; c.strokeStyle = chosen ? t.route : t.wall; c.lineWidth = 2.6 * Math.min(1.4, big); c.fillRect(x - r, y - r * .8, 2 * r, r * 1.6); c.strokeRect(x - r, y - r * .8, 2 * r, r * 1.6); if (!job) { c.beginPath(); c.moveTo(x, y - r * .8); c.lineTo(x, y + r * .8); c.stroke(); } T.write(c, N.DOORS[d].toUpperCase(), ...(S.theme === "film" ? [x, y + r + 7] : [x + r + 7, y - 5 * big]), 10 * big, { align: S.theme === "film" ? .5 : 0, color: chosen ? t.route : t.wall, weight: .2 }); if (inside) for (let i = 0; i < inside; i++) { c.fillStyle = t.lamp; c.beginPath(); c.arc(x + (i - (inside - 1) / 2) * 8 * Math.min(1.5, big), y + r + 15 + 10 * big, 3 * Math.min(1.5, big), 0, TAU); c.fill(); } }
    /* everybody who is in gets a lamp on the warm side */
    const n = N.home(G) - N.HOUSE; m.home.forEach(([x, y], i) => { if (i >= 22) return; if (i < n) { const g = c.createRadialGradient(x, y, 0, x, y, 17); g.addColorStop(0, t.lamp); g.addColorStop(.25, t.lamp); g.addColorStop(.3, "rgba(255,160,60,.35)"); g.addColorStop(1, "rgba(255,160,60,0)"); c.fillStyle = g; c.fillRect(x - 17, y - 17, 34, 34); } else if (G.phase !== "before") { c.strokeStyle = `rgba(${t.cross},.6)`; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.stroke(); } });
    for (const q of G.parties) if (!["quiet", "lock", "lift", "home"].includes(q.state)) mark(c, S, t, q, where(S, q), q === p, big);
  };
  const line = (c, m, path, f, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.beginPath(); let first = true; path.slice(1).forEach((b, i) => { const pts = C.points(m, path[i], b); if (first && f > 0) { const all = C.length(pts) * f; let s = 0; const here = C.along(pts, f); c.moveTo(...here); for (let j = 1; j < pts.length; j++) { s += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); if (s > all) c.lineTo(...pts[j]); } } else for (const q of pts) c.lineTo(...q); first = false; }); c.stroke(); };
  const WORD = { heard: "LISTENING//:", known: "ANSWERED//:", walking: "WALKING//:", door: "WAITING//:", opening: "COMING IN//:" };
  const mark = (c, S, t, p, [x, y], chosen, big) => {
    const film = S.theme === "film", r = (film ? 18 : p.guess > 3 ? 30 : 21) * Math.min(film ? 2.1 : 1.7, film ? big : Math.max(1, big * .85)), age = S.G.t - p.heard, beat = S.calm ? .5 : (S.time * .55 + p.seed) % 1;
    if (film) { const g = c.createRadialGradient(x, y, r * .3, x, y, r * 2.4); g.addColorStop(0, "rgba(255,80,40,.5)"); g.addColorStop(1, "rgba(255,80,40,0)"); c.fillStyle = g; c.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8); }
    if (p.state === "heard" || chosen) { c.strokeStyle = t.halo; c.lineWidth = 2; for (const q of S.calm ? [2.6] : [1.3 + beat * 1.7, 1.3 + (beat + .5) % 1 * 1.7]) { c.globalAlpha = S.calm ? .9 : Math.min(1, (3.05 - q) * .9); c.beginPath(); c.arc(x, y, r * q, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
    const col = chosen ? t.hot : t.mark, n = p.guess ? String(p.guess) : "?";
    if (film) { /* red, thick, with four points and a sign inside; ours has six sides */
      c.fillStyle = "rgba(60,10,6,.85)"; hexagon(c, x, y, r); c.fill(); c.strokeStyle = col; c.lineWidth = r * .27; c.lineJoin = "miter"; hexagon(c, x, y, r * .87); c.stroke(); c.fillStyle = col; for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(-r * .2, -r * (i % 2 ? .95 : .82)); c.lineTo(r * .2, -r * (i % 2 ? .95 : .82)); c.lineTo(0, -r * (i % 2 ? 1.28 : 1.16)); c.fill(); c.restore(); }
      T.write(c, n, x, y - r * .4, r * .8, { align: .5, color: chosen ? "#fff0dc" : col, weight: .22 });
    } else {
      c.strokeStyle = col; c.lineWidth = Math.max(2.2, r * .075); hexagon(c, x, y, r); if (chosen) { c.fillStyle = "rgba(30,14,2,.55)"; c.fill(); } c.stroke(); c.lineWidth = Math.max(2.6, r * .12); c.beginPath(); c.moveTo(x - r * .27, y - r * .06); c.lineTo(x + r * .27, y - r * .06); c.moveTo(x, y - r * .33); c.lineTo(x, y + r * .21); c.stroke();
      const h = r * .866, b = r * .42; c.fillStyle = t.tab; c.beginPath(); c.moveTo(x - r * .5 - (b / h) * r * .5, y + h - b); c.lineTo(x + r * .16, y + h - b); c.lineTo(x + r * .42, y + h - r * .1); c.lineTo(x + r * .5, y + h - r * .1); c.lineTo(x + r * .5, y + h); c.lineTo(x - r * .5, y + h); c.closePath(); c.fill(); T.write(c, p.guess ? n + "P" : "?", x - r * .2, y + h - b * .8, b * .62, { align: .5, color: t.tabInk, weight: .2 });
    }
    if (big > 1.45 && !chosen) return; const h = 9 * big, word = p.state === "heard" && !chosen ? "STEPS//:" : WORD[p.state], w = T.width(word, h), right = film && (p.state === "door" || p.state === "opening" || C.film.label[p.id.slice(0, 2)] !== -1);
    let lx = right ? x + r + 7 : x - r * (film ? 1.35 : .95), ly = film ? y - r * 1.15 : y + r * 1.12; if (right && lx + w > 885) lx = x - r - 7; const left = lx < x; if (left && lx - w < 118) { lx = x + r + 7; ly = y - r * .5; } const al = lx < x ? 1 : 0, col2 = chosen ? t.text : t.label;
    if (film) { c.fillStyle = "rgba(255,238,220,.92)"; if (!chosen) { c.save(); c.translate(lx + (al ? -1 : 1) * 7, ly - 1); c.rotate(.12); c.fillRect(-7, -3, 14, 6); c.restore(); } if (!chosen && big <= 1.45) return void T.write(c, p.code.slice(0, 4), lx + (al ? -18 : 18), ly - 4, 7, { align: al, color: t.label }); }
    T.write(c, word, lx, ly, h, { align: al, color: col2, weight: .17 }); T.write(c, p.code, lx, ly + h * 1.65, h, { align: al, color: col2, weight: .17, wide: 1.1 });
  };
  /* the lamps of who walks: sharp when the line is level, else wide and weak, with false ones between them */
  const lampAngle = (p, i, time, calm) => -90 + 360 / p.n * i + p.seed * 40 % 50 + (calm ? 0 : Math.sin(time * .5 + i * 2.1) * 6);
  const hear = (c, S, t) => {
    const { p, tilt } = S.listen, level = Math.max(0, 1 - Math.max(0, Math.abs(tilt) - 1.5) / 12), sharp = Math.abs(tilt) <= 1.5;
    c.save(); c.translate(500, 500); for (let i = 0; i < p.n; i++) { const a = lampAngle(p, i, S.time, S.calm) * RAD, on = S.calm ? 1 : Math.max(.08, Math.sin((S.time * 1.05 + i * .37) * TAU * .5) ** 2), x = 133 * Math.cos(a), y = 133 * Math.sin(a), r = 16; if (!sharp) { c.strokeStyle = t.lamp; c.globalAlpha = (.12 + .3 * level) * on; c.lineWidth = 18; c.beginPath(); c.arc(0, 0, 133, a - .2 - (1 - level) * .6, a + .2 + (1 - level) * .6); c.stroke(); continue; } c.globalAlpha = on; const g = c.createRadialGradient(x, y, 0, x, y, r * 2); g.addColorStop(0, "#fff"); g.addColorStop(.22, t.lamp); g.addColorStop(.3, "rgba(255,170,70,.45)"); g.addColorStop(1, "rgba(255,170,70,0)"); c.fillStyle = g; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); } c.globalAlpha = 1;
    c.rotate(tilt * RAD); c.strokeStyle = t.route; c.lineCap = "round"; c.lineWidth = 7; const reach = S.f.wide ? 455 : 378; c.beginPath(); c.moveTo(-reach, 0); c.lineTo(reach, 0); c.stroke(); c.lineWidth = 1; c.globalAlpha = .45; for (const y of [-31, 31]) { c.beginPath(); c.moveTo(-reach - 50, y); c.lineTo(reach + 50, y); c.stroke(); } c.globalAlpha = 1;
    const e = S.f.wide ? 535 : 400; c.lineWidth = 7; c.lineJoin = "round"; for (const q of [-1, 1]) { c.beginPath(); c.moveTo((e - 13) * q, -33); c.lineTo(e * q, -20); c.lineTo(e * q, 20); c.lineTo((e - 13) * q, 33); c.stroke(); } c.restore();
    if (sharp) { c.strokeStyle = t.lamp; c.lineWidth = 2; c.beginPath(); c.arc(500, 500, 86, 0, TAU); c.stroke(); }
    const h = 11 * Math.max(1, .9 / S.f.s); T.write(c, sharp ? "LEVEL//:" : "LISTENING//:", 500, 500 + 262 - (S.f.wide ? 60 : 0), h, { align: .5, color: t.text, weight: .18 });
  };
  /* what stands at a point of the stage */
  const pick = (S, x, y) => { const u = from(S.f, x, y), r = Math.max(26, 24 / S.f.s); let best = null, d0 = r; for (const p of S.G.parties) if (!["quiet", "lock", "lift", "home"].includes(p.state)) { const [a, b] = where(S, p), d = Math.hypot(a - u[0], b - u[1]); if (d < d0) { d0 = d; best = { party: p.id }; } } for (const n of [1, 2, 3]) { const [a, b] = C[S.theme].at[n], d = Math.hypot(a - u[0], b - u[1]); if (d < d0 - 6) { d0 = d; best = { door: n }; } } return best; };
  return { paint, fit, at, from, pick, where, forget, THEMES };
})(CHART, TYPE, NIGHT);
