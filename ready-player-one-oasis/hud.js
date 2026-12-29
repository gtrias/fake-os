"use strict";
/* DRIFTVISOR, everything that is drawn on the glass. The unit is one pixel of the design frames (1600 x 680) and 0, 0 is the middle of the lens.
   Positions were read on GSSDev_008 (cyan), 007 (red) and 009 (menus); the message on HeroVisors_003; the round view on Huds_001. */
const HUD = (() => {
  const TAU = 2 * Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;

  /* ---------- lettering: strokes on a 4 x 4 field (a is a half), corners cut, drawn for this page ---------- */
  const GLYPHS = {
    A: "04 00 40 44|02 42", B: "00 40 44 04 00|02 42", C: "40 00 04 44", D: "00 30 41 43 34 04 00", E: "40 00 04 44|02 42", F: "40 00 04|02 42", G: "40 00 04 44 42 22", H: "00 04|40 44|02 42", I: "00 04", J: "40 44 04 03",
    K: "00 04|02 12 40|12 44", L: "00 04 44", M: "04 00 40 44|20 24", N: "04 00 44 40", O: "00 40 44 04 00", P: "04 00 40 42 02", Q: "00 40 44 04 00|33 45", R: "04 00 40 42 02|22 44", S: "40 00 02 42 44 04", T: "00 40|2a 24",
    U: "00 04 44 40", V: "00 24 40", W: "00 04 44 40|20 24", X: "00 44|40 04", Y: "00 02 42|40 44 04", Z: "00 40 04 44", 0: "00 40 44 04 00", 1: "00 10 14", 2: "00 40 42 02 04 44", 3: "00 40 44 04|02 42", 4: "00 02 42|40 44", 5: "40 00 02 42 44 04",
    6: "40 00 04 44 42 02", 7: "00 40 41 14", 8: "00 40 44 04 00|02 42", 9: "42 02 00 40 44", ".": "04 04", ",": "04 05", "'": "00 01", ":": "01 01|03 03", "!": "00 02|04 04", "?": "00 40 42 22|24 24", "-": "02 32", "/": "04 40", "+": "02 42|21 23", "%": "04 40|00 00|44 44",
  };
  const parsed = Object.fromEntries(Object.entries(GLYPHS).map(([k, v]) => { const strokes = v.split("|").map((s) => s.split(" ").map((p) => [...p].map((v) => v === "a" ? .5 : +v))); return [k, { strokes, wide: Math.max(...strokes.flat().map((p) => p[0])) }]; }));
  const FORM = { w: 1, lw: .19, gap: .27, cut: .17, slant: 0 };
  const width = (s, h, o = FORM) => { let x = 0; for (const ch of s.toUpperCase()) { const g = parsed[ch]; x += (g ? g.wide / 4 * (o.w - o.lw) + o.lw + o.gap : o.w * .62) * h; } return x - o.gap * h; };
  /* adds the text to the path; y is the top of the capitals, h their height */
  function trace(c, s, x, y, h, o) {
    const t = o.lw * h, gw = o.w * h - t, gh = h - t, cut = o.cut * h, lean = (py) => (y + h - py) * o.slant;
    for (const ch of s.toUpperCase()) {
      const g = parsed[ch]; if (!g) { x += o.w * .62 * h; continue; }
      for (const stroke of g.strokes) {
        const P = stroke.map(([a, b]) => { const py = y + t / 2 + b / 4 * gh; return [x + t / 2 + a / 4 * gw + lean(py), py]; }), n = P.length, closed = n > 2 && stroke[0][0] === stroke[n - 1][0] && stroke[0][1] === stroke[n - 1][1];
        const toward = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(cut, d / 2.2) / d; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
        if (closed) { const a = toward(P[0], P[1]); c.moveTo(...a); for (let i = 1; i < n; i++) { c.lineTo(...toward(P[i], P[i - 1])); c.lineTo(...toward(P[i], P[i === n - 1 ? 1 : i + 1])); } c.closePath(); }
        else if (n === 2 && P[0][0] === P[1][0] && P[0][1] === P[1][1]) { c.moveTo(P[0][0], P[0][1] - t * .5); c.lineTo(P[0][0], P[0][1] + t * .5); }
        else { c.moveTo(...P[0]); for (let i = 1; i < n - 1; i++) { c.lineTo(...toward(P[i], P[i - 1])); c.lineTo(...toward(P[i], P[i + 1])); } c.lineTo(...P[n - 1]); }
      }
      x += g.wide / 4 * gw + t + o.gap * h;
    }
    return x;
  }
  function text(c, s, x, y, h, colour, o = {}) {
    const f = { ...FORM, ...o }, wide = width(s, h, f); x -= o.align === "left" ? 0 : o.align === "right" ? wide : wide / 2;
    c.lineWidth = f.lw * h; c.lineCap = "butt"; c.lineJoin = "miter"; c.strokeStyle = colour; if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = (o.blur || 14) * (c.unit || 1); } c.beginPath(); trace(c, s, x, y, h, f); c.stroke(); c.shadowBlur = 0; return wide;
  }
  const FIG = { w: 1.09, lw: .25, gap: .19, cut: .13 }, figures = (n, k) => String(Math.min(10 ** k - 1, Math.max(0, Math.round(n)))).padStart(k, "0");

  /* ---------- the three dresses of the visor ---------- */
  const DRESS = {
    cyan: { back: ["#0a0c19", "#05060f"], light: ["#56b2ff", "#70f0fc"], cap: "#0cb8fa", inner: ["#08b4f4", "#3fe49a"], figure: "#28e898", glow: "rgba(40,190,235,.95)", figureGlow: "rgba(30,220,130,.9)", dot: "#f858d8", spot: "#4fe0f4", sight: ["#68e8f8", "#12a4fa"], line: "#29c1e6", name: ["#a9d4ff", "#74cdf6", "#f03fc0", "#12d6a0", "#08e878"], beam: [128, 206, 222], teal: [38, 116, 128], ochre: [120, 86, 34], mesh: .5, warm: "#ffc46a" },
    red: { back: ["#0c0a18", "#060610"], light: ["#2a8cf6", "#6ce4ff"], cap: "#0a26f4", inner: ["#7a22ee", "#ff7a48"], figure: "#ff3355", glow: "rgba(40,120,255,.95)", figureGlow: "rgba(255,30,70,.95)", dot: "#ff4a5e", spot: "#46d4ee", sight: ["#1c3cff", "#0820f0"], line: "#2fa9bd", name: ["#7fd8ff", "#6ab4f0", "#ffb066", "#ff3a62", "#e81840"], beam: [150, 120, 200], teal: [52, 38, 130], ochre: [140, 34, 56], mesh: .5, warm: "#ffb36a" },
    menu: { back: ["#061810", "#020c09"], light: ["#1a90f0", "#3fc4ff"], cap: "#0c7fd0", inner: ["#0c6ab0", "#18b8f8"], figure: "#18b8f8", glow: "rgba(20,150,240,.9)", figureGlow: "rgba(20,150,240,.9)", dot: "#ff9a76", spot: "#ff9a76", sight: ["#7fd4ff", "#18b8f8"], line: "#18b8f8", name: ["#ffc0a0", "#ff7ab8", "#c24fe0", "#2a9cf4", "#18b8f8"], beam: [70, 150, 134], teal: [14, 74, 62], ochre: [50, 66, 20], mesh: .5, warm: "#ffc46a" },
  };
  const NAMES = Object.keys(DRESS);

  /* wide: the frame itself. tall: the same parts for a narrow window, larger and closer */
  const PLAN = {
    wide: { hw: 800, hh: 340, rest: 402.5, shut: 186, name: -284, score: 258, scoreH: 18.5, up: 0, e: 1, spots: [[-371.4, -277.5, 1], [371.4, -277.5, 1], [-719, 231.7, -1], [719, 231.7, -1]], wide: true },
    tall: { hw: 345, hh: 400, rest: 226, shut: 128, name: -338, score: 306, scoreH: 24, up: 0, e: 1.62, spots: [[-292, -240, 1], [292, -240, 1], [-268, 232, -1], [268, 232, -1]], wide: false },
  };
  const poly = (c, pts, sx = 1, sy = 1) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x * sx, y * sy)); c.closePath(); };
  const ramp = (c, x0, y0, x1, y1, list) => { const g = c.createLinearGradient(x0, y0, x1, y1); list.forEach((v, i) => g.addColorStop(Array.isArray(v) ? v[0] : i / (list.length - 1), Array.isArray(v) ? v[1] : v)); return g; };
  const ring = (c, x, y, r, hole, fill) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x, y, hole, 0, TAU, true); c.fillStyle = fill; c.fill(); };

  /* ---------- the thick arrow, seen in relief: a light arm, a cap, and a green arm behind with old-screen noise ---------- */
  const ARROW = { light: [[-36.8, -64.3], [0, -1], [-22.8, -1], [-48.1, -46.7]], cap: [[-71.7, -65.7], [-38.2, -65.7], [-48.5, -46.7], [-60.7, -46.7]], inner: [[-86.2, -64.3], [-49.7, -1], [-71.7, -1], [-97.2, -46.1]] };
  let made = 0; const sprites = new Map(), sheet = (w, h) => ++made && Object.assign(document.createElement("canvas"), { width: Math.ceil(w), height: Math.ceil(h) });
  function arrow(dress, k) {                                                    // 240 x 260 units, the tip at 150, 130
    const id = `arrow ${dress} ${k.toFixed(2)}`; if (sprites.has(id)) return sprites.get(id); const D = DRESS[dress], s = sheet(240 * k, 260 * k), c = s.getContext("2d"), r = CORE.random(7); c.scale(k, k); c.translate(150, 130); c.unit = k;
    for (const [b, a] of [[46, .55], [18, .5]]) { c.shadowColor = D.glow.replace(/[\d.]+\)$/, a + ")"); c.shadowBlur = b * k; poly(c, [[-68, -64], [-36, -64], [0, 0], [-36, 64], [-68, 64], [-58, 46], [-48, 46], [-23, 0], [-48, -46], [-58, -46]]); c.fillStyle = D.cap; c.fill(); } c.shadowBlur = 0; poly(c, [[-61, -48], [-47, -48], [-21, 0], [-47, 48], [-61, 48], [-70, 30], [-50, 0], [-70, -30]]); c.fillStyle = "rgba(4,8,20,.85)"; c.fill();
    for (let i = 0; i < 150; i++) { c.fillStyle = ["rgba(240,60,190,.32)", "rgba(40,220,130,.28)", "rgba(60,150,240,.26)"][i % 3]; c.fillRect(-80 - 68 * r() ** 1.6, Math.round((r() - .5) * 32) * 3, 1 + 4 * r(), 1); }
    for (const v of [-1, 1]) {
      c.save(); c.scale(1, v); poly(c, ARROW.light.map(([x, y]) => [x - 5, y])); c.fillStyle = "rgba(30,90,120,.45)"; c.fill();
      poly(c, ARROW.light); c.fillStyle = ramp(c, -46, -60, -12, -4, D.light); c.fill(); poly(c, ARROW.cap); c.fillStyle = D.cap; c.fill(); poly(c, ARROW.inner); c.fillStyle = ramp(c, -92, -56, -62, -6, D.inner); c.fill(); c.restore();
      for (const [shape, tones, n] of [[ARROW.inner, ["rgba(20,210,90,.6)", "rgba(0,170,255,.55)", "rgba(180,255,120,.35)", "rgba(0,90,120,.35)"], 560], [ARROW.cap, ["rgba(110,230,255,.4)", "rgba(0,90,210,.4)"], 220], [ARROW.light, ["rgba(255,255,255,.13)", "rgba(40,110,250,.1)"], 160]]) { c.save(); c.scale(1, v); poly(c, shape); c.clip(); for (let i = 0; i < n; i++) { c.fillStyle = tones[i % tones.length]; c.fillRect(-98 + 100 * r(), -66 * r(), 2.2, 1.7); } c.restore(); }
    }
    c.strokeStyle = "#04101c"; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-74, 0); c.lineTo(0, 0); for (const v of [-1, 1]) { c.moveTo(-37.2, 66 * v); c.lineTo(-48.6, 46.2 * v); } c.stroke(); sprites.set(id, s); return s;
  }
  const PEAK = { cap: [[-36.2, -41.5], [-25.6, -35.5], [-25.6, -27.2], [-36.2, -21.5]], arm: [[-35.2, -20.9], [-24.7, -26.9], [-.6, -12.9], [-.6, 0]] };
  function peak(c, D, y, down, lit, e) {                                         // the small arrow above (down = 1) and below (−1) the sight
    c.save(); c.translate(-.5, y); c.scale(e, e * down); c.globalAlpha *= mix(.92, 1, lit); if (lit) { c.shadowColor = D.warm; c.shadowBlur = 26 * lit * (c.unit || 1); }
    for (const s of [1, -1]) { poly(c, PEAK.cap, s); c.fillStyle = lit > .5 ? D.warm : D.cap; c.fill(); poly(c, PEAK.arm, s); c.fillStyle = lit > .5 ? "#fff0cf" : ramp(c, 0, -30, 0, 0, [D.light[0], D.light[1]]); c.fill(); } c.restore();
  }
  const FEATHER = [[[12.2, -21.3], [15.8, -15.3], [7.9, -.7], [0, -.7]], [[16.8, -15.6], [23.9, -15.6], [16.2, -.7], [8.9, -.7]], [[0, .7], [7.9, .7], [15.5, 15.5], [12.2, 21.7]], [[8.9, .7], [16.2, .7], [24.1, 14.8], [20.8, 21.7]]], BAR = [[12.9, -22.2], [70.9, -22.2], [67.8, -15.6], [16.5, -15.6]];
  function counter(c, D, x, y, side, up, value, label, e, on) {
    c.save(); c.translate(x, y); c.scale(e, e); c.fillStyle = ramp(c, -16 * side, 0, 14 * side, 0, [D.glow.replace(/[\d.]+\)$/, "0)"), D.glow.replace(/[\d.]+\)$/, ".42)")]); poly(c, [[12, -21], [-6, -21], [-18, 0], [-6, 21], [12, 21], [0, 0]], side); c.fill();
    c.save(); c.scale(side, up); for (const f of FEATHER) { poly(c, f); c.fillStyle = ramp(c, 0, -21, 0, 21, [D.light[0], D.light[1], D.light[0]]); c.fill(); } poly(c, BAR); c.fillStyle = D.cap; c.fill(); c.restore();
    const s = figures(value, 2), align = side > 0 ? "left" : "right"; text(c, s, 35.4 * side, up > 0 ? -7.1 : -10.1, 17.2, D.figure, { ...FIG, align, glow: D.figureGlow, blur: 18 });
    if (label) text(c, label, 35.4 * side, up > 0 ? 15.5 : -25, 9, on ? "#d8f6ff" : D.spot, { align, w: .95, lw: .17 }); c.restore();
  }

  /* the player's name: leaning outline letters, light above and green below */
  function name(c, D, s, y, h) {
    const o = { w: 1.12, lw: .2, gap: .3, cut: .2, slant: .32 }, k = 292 / width(s, 35, o); c.save(); c.translate(0, y); c.scale(k * h / 35, h / 35); const x = -width(s, 35, o) / 2 - 5; c.lineJoin = "miter"; c.lineCap = "square";
    c.beginPath(); trace(c, s, x + 5, 1, 35, o); c.strokeStyle = D.figureGlow.replace(/[\d.]+\)$/, ".12)"); c.lineWidth = 12; c.stroke();
    c.beginPath(); trace(c, s, x, 0, 35, o); c.lineWidth = 11.6; c.strokeStyle = ramp(c, 0, -2, 0, 37, [[0, D.name[0]], [.35, D.name[1]], [.37, D.name[2]], [.41, D.name[2]], [.43, D.name[3]], [1, D.name[4]]]); c.stroke(); c.lineWidth = 6; c.strokeStyle = "#06101a"; c.stroke(); c.restore();
  }
  function lantern(c, x, y, h, colour, flame, glow) {                            // our own sign: a lantern in place of the frame's drawing at the top right
    c.save(); c.translate(x, y); c.scale(h / 60, h / 60); if (glow) { c.shadowColor = glow; c.shadowBlur = 16 * (c.unit || 1); } c.fillStyle = colour; c.strokeStyle = colour; c.lineWidth = 4; c.beginPath(); c.arc(0, -20, 9, Math.PI, 0); c.stroke();
    poly(c, [[-9, -20], [9, -20], [17, -11], [-17, -11]]); c.fill(); poly(c, [[-19, 23], [19, 23], [14, 30], [-14, 30]]); c.fill(); c.shadowBlur = 0; for (const s of [-1, 1]) { poly(c, [[14 * s, -9], [18 * s, -9], [21 * s, 21], [17 * s, 21]]); c.fill(); }
    c.fillStyle = flame; c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(12, 8, 6, 17); c.lineTo(-6, 17); c.quadraticCurveTo(-12, 8, 0, -7); c.fill(); c.restore();
  }
  function mark(c, sign, x, y, r, colour, lw) {                                  // the signs over the doors
    c.save(); c.translate(x, y); c.scale(r, r); c.strokeStyle = c.fillStyle = colour; c.lineWidth = lw / r; c.lineJoin = "round"; c.lineCap = "round"; c.beginPath();
    if (sign === "boat") { c.moveTo(-1, .35); c.lineTo(1, .35); c.lineTo(.6, .85); c.lineTo(-.6, .85); c.closePath(); c.moveTo(-.05, .3); c.lineTo(-.05, -.95); c.lineTo(.75, .1); c.lineTo(-.05, .1); }
    else if (sign === "star") for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? .42 : 1; c[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); }
    else { c.arc(-.5, 0, .42, 0, TAU); c.moveTo(-.08, 0); c.lineTo(1, 0); c.moveTo(.95, 0); c.lineTo(.95, .4); c.moveTo(.6, 0); c.lineTo(.6, .32); } c.stroke(); c.restore();
  }

  const slash = (c, colour, [x0, y0, x1, y1], s) => { c.lineWidth = 2; c.strokeStyle = "rgba(60,120,130,.35)"; c.beginPath(); c.moveTo((x0 + 4) * s, y0 + 1); c.lineTo((x1 + 4) * s, y1 + 1); c.stroke(); c.strokeStyle = colour; c.beginPath(); c.moveTo(x0 * s, y0); c.lineTo(x1 * s, y1); c.stroke(); };
  const strip = (c, x0, x1, y, h, n, fill, tint) => { const w = (x1 - x0) / n, lean = h * .55; for (let i = 0; i < n; i++) { const a = x0 + w * i; c.globalAlpha = fill(i / (n - 1)); poly(c, [[a + lean, y], [a + w * .74 + lean, y], [a + w * .74, y + h], [a, y + h]]); c.fillStyle = tint; c.fill(); } c.globalAlpha = 1; };
  const box = (c, x, y, w, h, colour) => { c.strokeStyle = colour; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1); };

  /* parts that never move, once per dress and size */
  function still(c, dress, P) {
    const D = DRESS[dress], e = P.e, shade = (x, y, w, h, a = .62) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(4,6,14,${a})`); g.addColorStop(.6, `rgba(4,6,14,${a * .8})`); g.addColorStop(1, "rgba(4,6,14,0)"); c.save(); c.translate(x, y); c.scale(w, h); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
    /* a little shade behind what has to be read, so that boxes of light do not run through it */
    shade(0, P.name + 20, 230, 62); shade(0, P.score + 10, 190, 48); if (dress === "cyan" || !P.wide) P.spots.forEach(([x, y], i) => shade(x + (i % 2 ? -36 : 36) * e, y, 92 * e, 52 * e));
    if (dress === "menu" && P.wide) { shade(-560, -311, 260, 30, .8); shade(640, -311, 170, 30, .8); shade(0, -212, 330, 44, .7); shade(640, 40, 200, 110, .8); shade(-700, 302, 100, 28, .8); } name(c, D, CORE.PLAYER, P.name, P.wide ? 35 : 44);
    if (dress === "cyan") {
      if (P.wide) for (const s of [-1, 1]) { slash(c, D.line, [265.3, 108.7, 292.8, 155.6], s); slash(c, D.line, [608.7, 73, 636.2, 119.9], s); lantern(c, 455, -280, 66, "#63c4f8", "#0a2436", "rgba(40,170,255,.6)"); }
      for (const s of [-1, 1]) { const q = P.wide ? 1 : .86, bar = (P.wide ? 157 : 104) * s; c.fillStyle = "rgba(30,150,90,.4)"; c.fillRect(bar + 5, -30.2 * e ** .4, 4, 60.4 * e ** .4); c.fillStyle = "#28e080"; c.fillRect(bar - 3.4, -30.2 * e ** .4, 6.9, 60.4 * e ** .4);
        for (const v of [-1, 1]) { c.fillStyle = D.dot; if (P.wide) ring(c, 201.5 * s, 107.3 * v, 4.4, 1.4, D.dot); ring(c, 91.6 * s * q, 48.6 * v, 2.5, .9, D.dot); if (P.wide) ring(c, 296.2 * s, (v < 0 ? 163.5 : 162.8) * v, 3, 0, D.spot); } if (P.wide) ring(c, 66.8 * s, -75.7, 3.4, 1.2, "#12a8f0"); }
      for (const [y, r, a] of [[0, 60, .3], [68, 44, .42], [-75, 26, .4]]) { const g = c.createRadialGradient(0, y * e, 0, 0, y * e, r * e); for (const [p, q] of [[0, 1], [.35, .55], [.7, .14], [1, 0]]) g.addColorStop(p, D.glow.replace(/[\d.]+\)$/, a * q + ")")); c.fillStyle = g; c.fillRect(-r * e, (y - r) * e, 2 * r * e, 2 * r * e); }
      c.save(); c.scale(e ** .5, e ** .5); ring(c, -1, 0, 23.9, 9.9, ramp(c, -22, 0, 22, 0, D.sight)); ring(c, -1.6, -75.7, 7.3, 2.6, "#1ca4f0"); c.beginPath(); c.arc(-1, 64.4, 15, 0, Math.PI); c.arc(-1, 64.4, 6.7, Math.PI, 0, true); c.fillStyle = "#12a8f4"; c.fill(); c.restore();
    } else if (dress === "red") {
      text(c, "PLAYER", 0, P.wide ? -242 : -284, P.wide ? 6.6 : 11, D.figure, { w: 1.2, lw: .2 });
      for (const s of [-1, 1]) {
        if (P.wide) { c.fillStyle = D.figure; c.fillRect(359.5 * s - 3, -30, 6, 60); slash(c, D.line, [465, 81.4, 524.5, 181.4], s); slash(c, D.line, [264, 219, 293, 266], s); for (const v of [-1, 1]) ring(c, 230.5 * s, 163 * v, 2.8, 0, D.spot); }
        for (const v of [-1, 1]) { ring(c, 136 * s * (P.wide ? 1 : .8), 87 * v, 4.6, 1.8, D.dot); ring(c, 68 * s, 36 * v, 4.3, 1.6, "#0f2cf0"); c.save(); c.translate(14 * s, 14 * v); c.rotate(Math.PI / 4 * -s * v * -1); c.fillStyle = "#1430ff"; c.fillRect(-6.5, -2, 13, 4); c.restore(); }
        c.fillStyle = "#1224e8"; c.fillRect(s < 0 ? -152 : 37, -.4, 115, 2.4); ring(c, 32 * s, 61, 2.4, 0, D.dot);
      }
      ring(c, -1.5, -158 * (P.wide ? 1 : .62), 7.4, 2.4, "#0f22e6"); c.beginPath(); c.arc(0, 1, 98.5, 0, Math.PI); c.lineWidth = 3.4; c.strokeStyle = D.figure; c.shadowColor = D.figureGlow; c.shadowBlur = 10 * (c.unit || 1); c.stroke(); c.shadowBlur = 0; c.beginPath(); c.arc(0, 65, 14.5, 0, Math.PI); c.arc(0, 65, 6, Math.PI, 0, true); c.fillStyle = "#1430ff"; c.fill();
    } else {
      const q = D.figure; for (const s of [-1, 1]) { ring(c, 153 * (P.wide ? 1 : .8) * s, -74.7, 3, 1.3, D.dot); c.fillStyle = q; c.fillRect(68 * s - 4, -1.5, 8, 4); if (P.wide) c.fillRect(170 * s - 4, 63, 8, 4.5); }
      for (const y of P.wide ? [-116.5, 176, 313] : [-116.5]) { c.strokeStyle = q; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-3.6, y - 3.6); c.lineTo(3.6, y + 3.6); c.moveTo(3.6, y - 3.6); c.lineTo(-3.6, y + 3.6); c.stroke(); } c.fillStyle = q; for (const [x, y, w, h] of [[-8, -11, 16, 1.6], [-.8, -18, 1.6, 7], [-10, 6, 20, 1.4], [-4, 9.5, 8, 1.2], [-.7, 9.5, 1.4, 12]]) c.fillRect(x, y, w, h); c.shadowColor = D.glow; c.shadowBlur = 8 * (c.unit || 1); c.fillRect(-41, 65.6, 81, 4.8); c.shadowBlur = 0;
      if (P.wide) { const gold = "#8a7a50"; for (const [x, w, s] of [[-763, 16, "+"], [-741, 15, "+"], [-441, 15, "V"], [-505 + 21, 16, "L"], [-525, 16, "O"]]) { box(c, x, -318, w, 14, gold); text(c, s, x + w / 2, -314.5, 7, q); } for (const y of [-33, -8, 18]) { box(c, -756, y, 19, 19, gold); ring(c, -746.5, y + 9.5, 5.4, 3.6, q); } box(c, -778, -8, 19, 19, gold); ring(c, -768.5, 1.5, 5.6, 2, "#f0c8b0"); box(c, 515, -318, 15, 14, gold); text(c, "-", 523, -314.5, 7, q); box(c, 744, -318, 15, 14, gold); text(c, "+", 751.5, -314.5, 7, q); }
    }
  }
  function layer(dress, P, k) {
    const id = `still ${dress} ${P.wide} ${k.toFixed(3)}`; if (sprites.has(id)) return sprites.get(id); if (sprites.size > 24) sprites.clear();
    const s = sheet(P.hw * 2 * k, P.hh * 2 * k), c = s.getContext("2d"); c.unit = k; c.scale(k, k); c.translate(P.hw, P.hh); still(c, dress, P); sprites.set(id, s); return s;
  }

  /* the visor at rest and while looking. v: { dress, signal 0…1, read, score, height, player, n, name, list, clock, target } */
  const LABELS = [["RANGE", "range"], ["AGE", "age"], ["PULSE", "pulse"], ["HEIGHT", "height"]];
  function rest(c, P, k, v) {
    const D = DRESS[v.dress], e = P.e, s = clamp(v.signal, 0, 1), on = !!v.target; c.drawImage(layer(v.dress, P, k), -P.hw, -P.hh, P.hw * 2, P.hh * 2);
    const tip = mix(P.rest, P.shut, v.dress === "red" ? mix(.15, 1.02, s) : s), size = (P.wide ? 1 : .92) * (v.dress === "red" ? .81 : v.dress === "menu" ? .62 : 1), pic = arrow(v.dress, k);
    for (const side of [-1, 1]) { c.save(); c.scale(-side, 1); c.translate(-tip, 0); c.scale(size, size); if (v.dress === "menu") c.globalAlpha = .35 + .65 * s; c.drawImage(pic, -150, -130, 240, 260); if (P.wide && v.dress === "cyan") slash(c, D.line, [20.3, 0, -37.1, 100.4], 1); c.restore(); }
    if (v.dress === "cyan" || v.height) { peak(c, D, -167 * (P.wide ? 1 : .98), 1, v.height > 0 ? 1 : 0, e ** .5); peak(c, D, 167 * (P.wide ? 1 : .98), -1, v.height < 0 ? 1 : 0, e ** .5); }
    if (v.dress === "cyan" || !P.wide) {
      LABELS.forEach(([label, key], i) => { const [x, y, up] = P.spots[i]; counter(c, D, x, y, i % 2 ? -1 : 1, up, v.read[key], v.bare ? "" : label, e, on); }); text(c, figures(v.score, 8), 1, P.score, P.scoreH, D.figure, { ...FIG, w: 1.08, gap: P.wide ? .39 : .3, glow: D.figureGlow, blur: 20 });
    } else if (v.dress === "red") {
      for (const [s, key, label] of [[-1, "range", "RANGE"], [1, "age", "AGE"]]) { text(c, figures(v.read[key], 2), 243.5 * s, -291, 19.4, D.figure, { ...FIG, w: 1.12, glow: D.figureGlow }); text(c, label, 314 * s, -278, 6.4, D.figure, { w: 1.15 }); strip(c, s < 0 ? -341 : 222, s < 0 ? -227 : 336, -265.5, 10.5, 14, (t) => { const near = s < 0 ? t : 1 - t; return near > 1 - v.read[key] / 99 ? 1 : .1 + .32 * near; }, "#3aa4ff"); }
      for (const [s, key, label] of [[-1, "pulse", "PULSE"], [1, "height", "HEIGHT"]]) { c.save(); c.translate(772 * s, 282.4); c.scale(-s, 1); for (const u of [-1, 1]) { poly(c, [[33, -28], [40, -16], [15, -1], [0, -1]].map(([x, y]) => [x, y * -u])); c.fillStyle = ramp(c, 0, 0, 30, 24, D.light.slice().reverse()); c.fill(); } poly(c, [[24, 20], [56, 20], [50, 30], [20, 30]]); c.fillStyle = D.cap; c.fill(); c.restore(); text(c, figures(v.read[key], 3), 692 * s, 276, 18.7, D.figure, { ...FIG, w: 1.12, glow: D.figureGlow }); text(c, label, 682 * s, 306, 6.6, D.figure, { w: 1.15 }); }
      c.save(); c.transform(1, 0, -.3, 1, 82, 0); text(c, figures(v.score, 8), 0, 265, 20, D.figure, { ...FIG, lw: .24, gap: .24, glow: D.figureGlow }); c.restore(); text(c, "LIGHT", 0, 297, 6.6, D.figure, { w: 1.2 });
      for (const s of [-1, 1]) { c.save(); c.translate(175 * s, 274); c.scale(-s, 1.28); for (const f of FEATHER) { poly(c, f); c.fillStyle = ramp(c, 0, -21, 0, 21, [D.cap, D.light[1], D.light[0]]); c.fill(); } poly(c, [[22, 17], [52, 17], [48, 23], [18, 23]]); c.fillStyle = D.cap; c.fill(); c.restore(); }
    } else {
      const q = D.figure, gold = "#8a7a50", put = (s, x, y, h, a) => text(c, s, x, y, h, q, { align: a, w: 1.05, lw: .21 }); put(`STOP ${v.n + 1} OF 5`, 2, -303, 8.2); box(c, -721, -318, 176, 14, gold); put(v.name, -633, -314.4, 7.2); put(`TIME ${v.clock}`, -449 + 30, -314.4, 7.4, "left");
      box(c, 535, -318, 193, 14, gold); put(`THERE NOW ${v.list.length}`, 631, -314.4, 7.2); text(c, figures(v.read.range, 2), 0, -222.6, 18, q, { ...FIG, glow: D.glow }); put("RANGE", 1, -197, 7.6);
      for (const [s, key, label] of [[-1, "age", "AGE"], [1, "pulse", "PULSE"]]) { put(`${label} ${figures(v.read[key], 2)}`, 235 * s, -222.6, 8.2); strip(c, s < 0 ? -249 : 134, s < 0 ? -139 : 244, -208.4, 10.5, 14, (t) => { const near = s < 0 ? t : 1 - t; return near > 1 - v.read[key] / 99 ? 1 : .1 + .3 * near; }, q); }
      v.list.forEach((t, i) => { const y = -34 + i * 19.6; box(c, 516, y, 218, 14, t.on ? "#e8d8a0" : gold); if (t.on) { c.fillStyle = "rgba(24,184,248,.18)"; c.fillRect(517, y + 1, 216, 12); } put(t.text, 726, y + 3.6, 7.2, "right"); box(c, 740, y, 14, 14, gold); ring(c, 747, y + 7, 4, t.on ? 0 : 2.6, q); }); lantern(c, 600, 160, 56, q, "#062030", D.glow);
      text(c, figures(v.score, 6), 0, 264, 19.5, q, { ...FIG, glow: D.glow }); put("LIGHT", 1, 292, 7.8); put(`HEIGHT ${figures(v.read.height, 2)}`, -745, 298, 8.2, "left");
    }
  }

  /* ---------- a message in the lens: measured on the film frame, 755, 332 is its middle ---------- */
  const F = (x, y) => [x - 755, y - 332];
  function wrap(s, h, o, room) { const out = []; let line = ""; for (const w of s.split(" ")) { const next = line ? line + " " + w : w; if (line && width(next, h, { ...FORM, ...o }) > room) { out.push(line); line = w; } else line = next; } out.push(line); return out; }
  /* v: { from, lines, typed 0…1, charge 0…4, lamps 0…5, player, blink } */
  function message(c, k, v, wide) {
    const ink = "#1fd0e2", dim = "rgba(8,120,140,.5)", amber = "#a8573a"; c.save(); if (!wide) c.scale(1.02, 1.02);
    const X = wide ? 1 : .74, up = wide ? 0 : -170, low = wide ? 0 : 190; c.lineWidth = 1;
    /* the faint field behind: lines, dots, columns of figures */
    const r = CORE.random(3), hw = wide ? 390 : 330, y0 = wide ? -118 : -300, y1 = wide ? 150 : 330; c.strokeStyle = "rgba(10,104,130,.42)"; c.beginPath(); for (let x = -hw + 14; x < hw; x += 46) { c.moveTo(x, y0); c.lineTo(x, y1 * .8); } for (let y = y0 + 20; y < y1; y += 48) { c.moveTo(-hw, y); c.lineTo(hw, y); } c.stroke();
    c.fillStyle = "rgba(20,170,190,.55)"; for (let i = 0; i < 110; i++) { const x = (r() - .5) * 2 * hw, y = mix(y0, y1 * .8, r()); if (Math.abs(x) > hw * .52 || y > y1 * .45) c.fillRect(x, y, 1.5 + 5 * r() * r(), 1.5); } for (let i = 0; i < 40; i++) { c.fillStyle = i % 5 ? "rgba(16,140,160,.5)" : "rgba(30,200,215,.7)"; c.fillRect(-hw + 16, y0 + 30 + i * (y1 - y0) / 58, 9, 2); }
    /* the tab with the mark of the player */
    c.save(); c.translate(-15 * +wide, up); c.strokeStyle = "rgba(176,96,60,.75)"; c.lineWidth = 1.6; c.fillStyle = "rgba(60,28,20,.34)"; c.beginPath(); c.moveTo(-157 * X, -120); c.lineTo(-143 * X, -76.5); c.lineTo(140 * X, -76); c.lineTo(156 * X, -120); c.fill(); c.stroke(); c.shadowColor = "rgba(200,90,50,.5)"; c.shadowBlur = 5 * k; text(c, v.player, 11, -98, 17.5, amber, { w: 1.04, lw: .17, gap: .26 }); c.shadowBlur = 0;
    c.strokeStyle = amber; c.lineWidth = 2; c.beginPath(); c.moveTo(11, -112); c.lineTo(11, -101); c.moveTo(11, -79); c.lineTo(11, -68); c.moveTo(6, -106); c.lineTo(11, -112); c.lineTo(16, -106); c.stroke(); c.fillStyle = "#118ca8"; c.fillRect(-20, -109, 27, 4); c.fillRect(15, -109, 27, 4); c.restore();
    c.save(); c.translate(0, up); for (const [x, w] of wide ? [[-237, 59], [146, 61]] : [[-238, 50], [186, 50]]) { c.fillStyle = "#1591b6"; c.fillRect(x, -121, w, 4.4); } c.shadowColor = "#e07a24"; c.shadowBlur = 8 * k; c.fillStyle = "#c97a34"; for (const x of wide ? [-249, 196] : [-238, 196]) c.fillRect(x, -96, 40, 8); c.shadowBlur = 0; c.restore();
    /* sender and lines */
    const O = wide ? { w: 1.2, lw: .2, gap: .25 } : { w: .96, lw: .17, gap: .26 }, title = `FROM ${v.from.toUpperCase()}:`, h1 = wide ? 15.5 : Math.min(21, 21 * 590 / width(title, 21, { ...FORM, ...O })), y = wide ? -64 : -196, wt = width(title, h1, { ...FORM, ...O }); c.shadowColor = "rgba(20,200,230,.9)"; text(c, title, 0, y, h1, ink, { ...O, lw: .22, glow: "rgba(20,190,230,1)", blur: 11 }); c.fillStyle = "#178fc0"; c.fillRect(-wt / 2, y + h1 + 6, wt, 1.8);
    const h2 = wide ? 9.6 : 17.5, gap = wide ? 28.6 : 38, all = (wide ? v.lines : [v.lines.join(" ")]).flatMap((l) => wrap(l, h2, O, wide ? 640 : 560)); let left = Math.ceil(all.join("").length * v.typed), yy = wide ? -17 : -128, end = null;
    for (const l of all) { const part = l.slice(0, Math.max(0, left)), full = width(l, h2, { ...FORM, ...O }); left -= l.length; c.fillStyle = dim; c.fillRect(-full / 2, yy + h2 + 5, full, 1); if (part) { const w = text(c, part, -full / 2, yy, h2, ink, { ...O, align: "left", glow: "rgba(20,190,230,.95)", blur: 9 }); end = [-full / 2 + w + 7, yy]; } yy += gap; }
    if (end && v.blink) { c.fillStyle = "#f4ffff"; c.fillRect(end[0], end[1] - 1.5, 2.4, h2 + 3); }
    /* the gauges at the bottom: stripes at both sides, a thin bar in the middle */
    const e = wide ? 1 : 1.55; c.save(); c.translate(0, low);
    const spots = wide ? [[-262, 64, "#d9822c"], [-246, 120, "#3aa8c0"], [-297, 99, "#7a4630"], [-333, 75, "#20506e"], [240, 63, "#d9822c"], [249, 120, "#3aa8c0"], [295, 98, "#7a4630"], [328, 76, "#20506e"]] : []; for (const [x, yy, q] of spots) { c.shadowColor = q; c.shadowBlur = 9 * k; ring(c, x, yy, q === "#d9822c" ? 7 : 6, q === "#d9822c" ? 0 : 3, q); c.shadowBlur = 0; }
    for (const s of [-1, 1]) {
      const n = s < 0 ? 4 : 5, full = s < 0 ? v.charge : v.lamps, x0 = wide ? (s < 0 ? -202 : 128) : (s < 0 ? -252 : 166), w = 38 * e / n, tone = ["#f0a030", "#ee7e2c", "#e8562c", "#dc3a34", "#d02c40"]; if (wide) { c.fillStyle = "rgba(150,84,36,.5)"; c.fillRect(s < 0 ? -237 : 170, 125, 36, 38); c.fillStyle = "rgba(24,100,116,.5)"; c.fillRect(s < 0 ? -274 : 208, 113, 34, 32); }
      for (let i = 0; i < n; i++) { const on = i < full, a = x0 + (s < 0 ? i : i) * w, h = 30 * e, lean = 4 * e * s; c.globalAlpha = on ? 1 : .22; c.fillStyle = tone[s < 0 ? i : i]; if (on) { c.shadowColor = "#e06a24"; c.shadowBlur = 7 * k; } poly(c, [[a - lean, 136], [a + w * .72 - lean, 136], [a + w * .72, 136 + h], [a, 136 + h]]); c.fill(); c.shadowBlur = 0; } c.globalAlpha = 1;
      text(c, s < 0 ? "CHARGE" : "STOPS", wide ? (s < 0 ? -146 : 160) : (s < 0 ? -224 : 196), wide ? 126 : 116, 7.6 * e ** .9, "#2596b8", { w: 1.05, lw: .18 });
    }
    text(c, "NIGHT", wide ? -11 : -8, wide ? 111 : 122, 7.4 * e ** .9, "#2596b8", { w: 1.05, lw: .18 }); c.fillStyle = "#3c3a2c"; c.fillRect(-87 * (wide ? 1 : .9), 126 + (wide ? 0 : 18), 135, 3); c.fillStyle = "#d8a23a"; c.fillRect(-87 * (wide ? 1 : .9), 126 + (wide ? 0 : 18), 135 * v.lamps / 5, 3); c.fillStyle = "#1d93b4"; if (wide) c.fillRect(-42, 155, 48, 4); c.restore(); c.restore();
  }

  /* ---------- the round view that looks closer at one thing: red ring, lime ring, four panels tied to it ---------- */
  const LIME = "#b9dc3c", RED = "#f0402c", JADE = "#4fd6a0", hexagon = (c, x, y, r, colour, lw) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r); c.closePath(); c.strokeStyle = colour; c.lineWidth = lw; c.stroke(); };
  /* v: { title, what, read, real, points: three places on the thing, open 0…1 } */
  function scan(c, P, k, v) {
    const wide = P.wide, cx = wide ? 11 : 0, cy = wide ? 2 : -6, R = wide ? 600 : 366, hh = P.hh * 1.2, hw = P.hw * 1.2; c.save(); c.beginPath(); c.rect(-hw, -hh, 2 * hw, 2 * hh); c.arc(cx, cy, R, 0, TAU, true); c.fillStyle = "rgba(18,6,8,.93)"; c.fill();
    for (const [r, q, w, b] of [[R + 14, "rgba(120,20,16,.35)", 34, 0], [R, RED, 4.4, 18], [R - 10, LIME, 3.2, 10]]) { c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.strokeStyle = q; c.lineWidth = w; if (b) { c.shadowColor = q; c.shadowBlur = b * k; } c.stroke(); c.shadowBlur = 0; }
    const names = [["RANGE", `${figures(v.read.range, 2)} M`], ["PULSE", figures(v.read.pulse, 2)], ["AGE", `${figures(v.read.age, 2)} Y`], ["HEIGHT", `${figures(v.read.height, 2)} M`]], r = CORE.random(11);
    const seat = wide ? [[258, -213, 300, 126], [300, -80, 306, 124], [312, 54, 294, 124], [292, 188, 268, 118]] : [[-300, 120, 290, 96], [10, 120, 290, 96], [-300, 222, 290, 96], [10, 222, 290, 96]];
    seat.forEach(([x, y, w, h], i) => {
      const [label, value] = names[i], iconX = wide ? x + [0, 2, 2, -8][i] : x + 28, iconY = y + h * (wide ? 0 : .5), tx = wide ? iconX + 62 : x + 60, on = v.real, a = clamp(v.open * 4 - i * .7, 0, 1); if (!a) return; c.save(); c.globalAlpha = a;
      const top = wide ? y - h / 2 : y, side = (yy) => wide ? cx - 380 + Math.sqrt(Math.max(0, 640 ** 2 - (yy - cy) ** 2)) - 4 : x; c.beginPath(); if (wide) { for (let j = 0; j <= 8; j++) { const yy = top + h * j / 8; c.lineTo(side(yy), yy); } for (let j = 8; j >= 0; j--) { const yy = top + h * j / 8; c.lineTo(side(yy) + 66, yy); } c.closePath(); } else c.rect(x, top, 52, h); c.fillStyle = "rgba(150,196,60,.26)"; c.fill();
      c.fillStyle = "rgba(24,30,12,.55)"; if (!wide) c.fillRect(x + 52, top, w - 52, h); c.strokeStyle = LIME; c.lineWidth = 1.3; c.beginPath(); c.moveTo(wide ? side(top) + 30 : x, top); c.lineTo(wide ? side(top) + 292 : x + w, top); c.stroke(); if (wide) { c.lineWidth = 4; c.strokeStyle = "#e2ff70"; c.beginPath(); for (let j = 2; j <= 6; j++) { const yy = top + h * j / 8; c.lineTo(side(yy), yy); } c.stroke(); }
      const ix = wide ? side(iconY) + 35 : iconX; hexagon(c, ix, iconY, 22, JADE, 3); hexagon(c, ix, iconY, 15, "rgba(79,214,160,.5)", 1.5); hexagon(c, ix, iconY, 9, RED, 2.6); const at = wide ? ix + 52 : tx;
      text(c, label, at, top + 12, wide ? 9.5 : 13, RED, { align: "left", w: 1, lw: .19 }); text(c, value, at + (wide ? 190 : w - 72), top + 9, wide ? 17 : 22, on ? "#d8f46a" : RED, { ...FIG, align: "right", glow: on ? "rgba(180,220,60,.7)" : "rgba(255,60,40,.7)", blur: 10 });
      const gx = at, gy = top + h * .42, gw = wide ? 190 : w - 72, gh = h * .4;
      if (i === 0) for (let q = 0; q < 60; q++) { c.strokeStyle = q < v.read.range * .61 ? LIME : "rgba(150,170,60,.35)"; c.lineWidth = 1.2; c.strokeRect(gx + (q % 15) * gw / 15, gy + (q / 15 | 0) * gh / 4, gw / 21, gh / 5.6); }
      if (i === 1) { c.beginPath(); for (let q = 0; q <= 60; q++) { const b = on && v.read.pulse ? Math.exp(-(((q % 20) - 10) ** 2) / 5) * (q % 2 ? -1 : 1) * gh * .55 : 0; c.lineTo(gx + q * gw / 60, gy + gh / 2 + b + (r() - .5) * 2); } c.strokeStyle = v.read.pulse ? "#ffa040" : RED; c.lineWidth = 1.6; c.stroke(); }
      if (i === 2) { c.fillStyle = RED; for (let q = 0; q < 46; q++) { const b = clamp(v.read.age / 60, 0, 1) * gh * (.25 + .75 * q / 46) * (.7 + .3 * r()); c.fillRect(gx + q * gw / 46, gy + gh - Math.max(1, b), 2.4, Math.max(1, b)); } c.strokeStyle = "rgba(220,200,140,.3)"; c.setLineDash([2, 4]); c.lineWidth = 1; c.beginPath(); for (let q = 0; q < 4; q++) { c.moveTo(gx, gy + q * gh / 3); c.lineTo(gx + gw, gy + q * gh / 3); } c.stroke(); c.setLineDash([]); }
      if (i === 3) { const m = [gx + 26, gy + gh / 2 + 2]; for (const [rr, f] of [[22, .9], [15, clamp(v.read.height / 20, 0, 1)]]) { c.beginPath(); c.arc(...m, rr, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.lineWidth = 4; c.strokeStyle = rr === 22 ? "rgba(185,220,60,.55)" : LIME; c.stroke(); } for (let q = 0; q < 4; q++) { c.fillStyle = q % 2 ? "rgba(185,220,60,.7)" : "rgba(240,64,44,.8)"; c.fillRect(gx + 66, gy + q * gh / 3.6, (gw - 66) * (.45 + .5 * r()), 3.4); } }
      if (i !== 1 && v.points && v.points[i]) { const [px, py] = v.points[i], ex = wide ? side(iconY) : x + 28, ey = wide ? iconY : top; c.strokeStyle = "rgba(206,236,80,.75)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px, py); c.lineTo(mix(px, ex, a), mix(py - 3, ey - 3, a)); c.moveTo(px, py); c.lineTo(mix(px, ex, a), mix(py + 4, ey + 4, a)); c.stroke(); hexagon(c, px, py, 13, RED, 2.6); ring(c, px, py, 6, 3.4, "#d8f46a"); } c.restore();
    });
    const lx = wide ? -470 : -96, ly = wide ? -300 : -340; c.save(); lantern(c, lx + 24, ly + 26, 48, RED, "#2a0808", "rgba(255,50,30,.6)"); text(c, v.title, lx + (wide ? 0 : 62), ly + (wide ? 62 : 6), 14, RED, { align: "left", w: 1.02, lw: .2, glow: "rgba(255,50,30,.6)", blur: 8 }); text(c, v.what, lx + (wide ? 0 : 62), ly + (wide ? 84 : 32), wide ? 10.5 : 12.5, v.real ? "#d8f46a" : "#ff9a86", { align: "left", w: 1, lw: .18 }); c.restore();
    if (wide) { for (let i = 0; i < 10; i++) { hexagon(c, 326 + i * 19, 292, 7, LIME, 2); if (i < v.sure) ring(c, 326 + i * 19, 292, 3.6, 0, RED); } text(c, figures(v.sure * 10, 2), 408, 264, 13, "#d8f46a", { ...FIG }); c.fillStyle = RED; c.fillRect(300, 270, 88, 4); c.strokeStyle = LIME; c.lineWidth = 2; c.beginPath(); c.moveTo(-552, -80); c.lineTo(-552, 24); c.stroke(); c.strokeStyle = JADE; c.strokeRect(-558, -86, 6, 116); for (const y of [-80, 20]) ring(c, -520, y, 3, 0, JADE); } c.restore();
  }

  /* ---------- the lens itself ---------- */
  /* film: traced on the frame. wide: the same outline with shallower lower corners, so that the counters fit */
  const GLASS = { film: [[-.9, -1], [0, -.99], [.875, -1], [1, -.36], [.865, .46], [.655, .95], [.2, .985], [0, .9], [-.2, .985], [-.655, .95], [-.865, .46], [-1, -.4]], wide: [[-.93, -1], [0, -.985], [.93, -1], [1, -.34], [.955, .5], [.76, .97], [.2, .995], [0, .93], [-.2, .995], [-.76, .97], [-.955, .5], [-1, -.34]], tall: [[-.84, -1], [0, -.985], [.84, -1], [1, -.8], [1, .66], [.78, .955], [.24, .99], [0, .93], [-.24, .99], [-.78, .955], [-1, .66], [-1, -.8]] };
  function glass(c, shape, w, h, cut = .22) {                                       // the outline with rounded corners, w and h are half sizes
    const pts = GLASS[shape].map(([x, y]) => [x * w, y * h]), n = pts.length, r = Math.min(w, h) * cut * 2, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); c.moveTo(...mid(pts[n - 1], pts[0])); for (let i = 0; i < n; i++) c.arcTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]), r); c.closePath();
  }
  /* the plastic around it: dark, a pale upper edge, two blue facets */
  function housing(c, shape, W, H, cx, cy, w, h) {
    c.fillStyle = "#07080c"; c.fillRect(0, 0, W, H); let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#26221f"); g.addColorStop(.12, "#141319"); g.addColorStop(.6, "#0a0a10"); g.addColorStop(1, "#08080c"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.translate(cx, cy); const out = [w + Math.min(w * .045, cx - w - 1), h + Math.min(h * .1, cy - h - 1)]; glass(c, shape, ...out, .26); g = c.createLinearGradient(0, -out[1], 0, out[1]); g.addColorStop(0, "#23262d"); g.addColorStop(.25, "#10131a"); g.addColorStop(1, "#05070b"); c.fillStyle = g; c.fill(); g = c.createLinearGradient(0, -out[1], 0, out[1]); g.addColorStop(0, "rgba(206,204,190,.85)"); g.addColorStop(.18, "rgba(90,104,124,.5)"); g.addColorStop(1, "rgba(40,50,66,.55)"); c.strokeStyle = g; c.lineWidth = Math.max(1.5, w * .003); c.stroke();
    if (shape !== "tall") { c.save(); glass(c, shape, ...out, .26); c.clip(); for (const s of [-1, 1]) { g = c.createLinearGradient(w * .9 * s, -h, w * 1.02 * s, -h * .1); g.addColorStop(0, "rgba(40,84,150,.6)"); g.addColorStop(1, "rgba(16,34,66,0)"); c.fillStyle = g; poly(c, [[w * .9, -h * 1.02], [w * 1.2, -h * 1.02], [w * 1.2, 0], [w, 0], [w, -h * .4]], s); c.fill(); } c.restore(); }
    glass(c, shape, w + 4, h + 4); c.strokeStyle = "#020306"; c.lineWidth = 8; c.stroke(); c.restore();
  }
  return { GLYPHS, DRESS, NAMES, PLAN, GLASS, F, width, text, trace, arrow, rest, message, scan, glass, housing, lantern, mark, figures, ring, poly, clear: () => sprites.clear(), fresh() { const n = made; made = 0; return n > 0; } };
})();
