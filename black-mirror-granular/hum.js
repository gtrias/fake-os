"use strict";
/* The hive in curves: the large panel, the pile of dotted waves, the running table. Drawn on a canvas in the units of the
   still px_console_waves (720 by 405). The four lists were read from its pixels by a script: the bright line every 3 px from
   x 38, its rough left part again every 2 px, and the two dots of 200 stems from x 38 to 581. */
const HUM = (() => {
  const LINE = [296,297,298,299,299,297,287,290,252,246,244,278,282,288,290,283,281,286,283,270,266,277,263,271,279,278,275,278,263,261,261,262,279,283,288,285,285,286,282,266,268,272,280,278,278,280,281,280,275,262,260,264,272,274,278,282,289,289,289,290,290,291,291,291,292,292,292,292,292,292,292,291,291,290,289,287,286,284,282,280,277,275,273,270,268,265,262,260,257,254,252,249,246,243,240,238,235,233,230,227,225,223,221,219,218,216,216,216,216,217,218,220,222,225,228,231,234,237,241,244,247,249,251,252,253,254,255,256,256,256,255,255,254,253,252,252,251,250,249,248,248,248,249,249,250,250,251,251,252,252,254,255,256,258,260,261,263,264,265,267,268,269,271,273,274,276,278,279,281,283,285,286,287,288,289,289,290];
  const SAW = [296,297,297,298,299,299,299,300,294,287,287,302,252,250,243,244,275,281,282,282,295,302,284,282,281,281,291,302,275,266,266,302,262,263,265,277,279,278,278,275,302,266,263,261,261,261,261,263,279,280,286,288,285,285,285,286,286,282,266,265,268,269,276,280,280,277,278,278,281,281,281,278,275,262,262,260,260,267,272,272,275,278,282,282,286,286,287,289];
  const NEAR = [327,327,327,329,329,329,329,328,328,331,331,330,330,331,331,332,332,332,333,335,335,335,337,337,338,338,338,338,339,339,339,340,340,340,339,339,340,340,340,340,342,342,342,342,342,348,348,346,346,346,344,343,343,343,343,339,336,335,335,335,334,332,332,333,334,334,334,334,338,338,338,338,338,338,342,342,342,341,341,341,342,343,343,343,340,340,345,345,345,346,346,344,344,344,342,342,342,343,345,346,346,346,346,348,348,348,344,344,344,342,342,345,346,346,346,346,346,346,346,346,346,346,345,344,343,343,343,350,350,350,348,348,348,346,344,344,344,344,344,344,344,341,341,339,339,339,340,340,342,342,342,340,340,344,344,339,339,337,337,337,338,338,338,340,340,337,337,337,338,338,338,338,334,334,334,334,334,334,332,332,332,330,330,330,330,328,328,329,330,330,328,328,328,328,327,327,327,327,326,326];
  const FAR = [346,346,346,346,346,352,352,355,355,355,355,356,356,350,350,348,348,350,353,353,366,368,368,368,368,368,368,361,361,361,362,362,367,367,367,362,362,362,362,362,359,358,358,358,364,364,364,366,372,373,373,369,369,366,362,362,364,364,361,361,361,365,365,363,360,360,360,359,359,359,358,358,356,355,355,352,351,351,351,355,355,355,355,356,359,359,358,358,363,363,382,386,386,388,388,394,394,394,394,386,384,384,384,384,384,384,387,387,384,384,380,380,380,380,380,380,380,380,380,381,381,381,380,380,380,381,381,380,380,380,380,380,372,372,366,366,352,352,352,355,370,372,373,373,382,389,393,393,393,386,386,377,366,366,366,356,356,352,352,353,359,359,364,366,366,366,366,366,366,366,366,363,363,360,360,358,350,350,350,350,344,344,344,345,350,350,350,347,344,344,344,344,345,345,345,345,344,344,344,344];
  const BOX = [6, 172, 586, 231], BASE = 312, FROM = 37, WIDE = 545;
  const INK = "222,222,222", TEAL = "79,160,164", VIOLET = "138,82,184";
  const at = (list, i) => { const a = Math.max(0, Math.min(list.length - 1, i)), k = Math.floor(a), n = Math.min(list.length - 1, k + 1); return list[k] + (list[n] - list[k]) * (a - k); };

  /* The dashed curve that follows late, by its knots; and the thin peaks: place, height, width. */
  const LATE = [[53, 309], [75, 320], [100, 324], [120, 318], [140, 298], [155, 286], [185, 276], [205, 279], [230, 287], [258, 289], [275, 285], [300, 269], [330, 247], [352, 217], [370, 211], [385, 213], [400, 232], [415, 246], [432, 253], [455, 248], [475, 246], [498, 250], [530, 266], [560, 283], [578, 291]];
  const PEAKS = [[59, 121, 3.6], [92, 32, 6], [109, 106, 3.7], [128, 45, 3.2], [157, 111, 4.6], [174, 31, 3], [204, 68, 4], [251, 21, 3], [300, 87, 3.8], [350, 68, 4], [398, 21, 3.5], [447, 5, 3]];

  function fit(canvas) {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w || !h) return null;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return { c: canvas.getContext("2d", { willReadFrequently: true }), w, h, d };
  }
  const smooth = (c, pts) => { c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); c.lineTo(...pts.at(-1)); };

  function height(x, t) {
    const rough = x <= 212, y = rough ? at(SAW, (x - 38) / 2) : at(LINE, (x - 38) / 3);
    return !rough ? y + 2.2 * Math.sin(x / 47 - t * .9) * Math.min(1, (x - 212) / 60) : BASE - (BASE - y) * (1 + .13 * Math.sin(t * 1.9 + Math.floor(x / 9) * 1.7));
  }

  /* What does not move, the stems and the scale, is kept on a canvas of its own until a bee comes home. The rest is made in
     three turns on a second canvas, so that a key never waits for more than one of them, and put on the screen when it is
     whole. big() does all turns at once; turn() does one and says which one is next, 0 when the picture is on the screen. */
  const floor = document.createElement("canvas"), work = document.createElement("canvas"); let laid = "", when = 0;
  const big = (canvas, t, E) => { let i = 0; do i = turn(canvas, t, E, i); while (i); };
  function turn(canvas, t, E, part) {
    const g = fit(canvas); if (!g) return 0;
    const { w, h, d } = g; if (part && (work.width !== w || work.height !== h)) return 0;
    let c = work.getContext("2d", { willReadFrequently: true }); const X = (x) => (x - BOX[0]) / BOX[2] * w, Y = (y) => (y - BOX[1]) / BOX[3] * h, px = Math.max(1, w / 1172), line = (x, y, x2, y2) => { c.moveTo(X(x), Y(y)); c.lineTo(X(x2), Y(y2)); };
    const cross = (x, y, s) => { const a = X(x), b = Y(y); c.moveTo(a - s, b); c.lineTo(a + s, b); c.moveTo(a, b - s); c.lineTo(a, b + s); };
    const stroke = (rgb, a, l, f) => { c.strokeStyle = `rgba(${rgb},${a})`; c.lineWidth = l * px; c.beginPath(); f(); c.stroke(); };
    /* Reading one point back makes the canvas paint now, in this turn, and not all of it in the last one. */
    const done = (next) => { c.getImageData(0, 0, 1, 1); return next; };
    if (part === 0) {
      when = t; if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
      const key = [w, h, E.number, E.fill, E.stage].join(); if (key === laid) return 1;
      laid = key; if (floor.width !== w || floor.height !== h) { floor.width = w; floor.height = h; } c = floor.getContext("2d", { willReadFrequently: true }); base(); return done(1);
    }
    t = when; if (part === 1) c.drawImage(floor, 0, 0);

    function base() {
      c.fillStyle = "#161616"; c.fillRect(0, 0, w, h);
      /* Stems: one bee each. Grey is the way it has come home, violet is how far it went. */
      const dots = Math.max(1.3 * px, 1.1 * d), near = [], far = [];
      c.beginPath(); c.moveTo(X(FROM), Y(BASE));
      for (let i = 0; i < 200; i++) {
        const b = Math.floor(i / 25), k = E.home(b), x = FROM + (i + .5) * WIDE / 200, f = FAR[i] + 2 * Math.sin(i * 2.7 + E.number * 5) * (E.number > 1), n = NEAR[i] + Math.sin(i * 3.1) * 1.2;
        near.push([x, n + (f - n) * k]); far.push([x, f]); c.lineTo(X(x - WIDE / 400), Y(near[i][1])); c.lineTo(X(x + WIDE / 400), Y(near[i][1]));
      }
      c.lineTo(X(FROM + WIDE), Y(BASE)); c.closePath(); c.fillStyle = "#2b2b2c"; c.fill();
      stroke("18,18,18", .75, .8, () => { for (const [x, y] of near) line(x, BASE + 2, x, y); });
      stroke("112,112,112", .75, 1, () => { for (let i = 0; i < 200; i++) line(far[i][0], near[i][1], far[i][0], far[i][1]); });
      c.fillStyle = `rgb(${VIOLET})`; for (const [x, y] of far) c.fillRect(X(x) - dots, Y(y) - dots, dots * 2, dots * 2);
      c.fillStyle = "rgb(58,140,136)"; for (const [x, y] of near) c.fillRect(X(x) - dots, Y(y) - dots, dots * 2, dots * 2);

      /* The scale at the left, two thin loops behind it. */
      c.strokeStyle = "rgba(60,66,96,.35)"; c.lineWidth = px; c.beginPath(); c.ellipse(X(27.5), Y(197), X(10) - X(6), Y(185) - Y(172), 0, 0, 7); c.moveTo(X(40), Y(312)); c.ellipse(X(28), Y(312), X(18) - X(6), Y(216) - Y(172), 0, 0, 7); c.stroke();
      stroke("150,158,160", .9, 1.6, () => line(28.6, 198, 28.6, 376));
      stroke(TEAL, .8, 1.1, () => { for (let i = 1; i < 9; i++) if (i % 4) line(29, 198.4 + i * 12.8, 36, 198.4 + i * 12.8); for (let i = 1; i < 4; i++) line(29, 329 + i * 11.9, 36, 329 + i * 11.9); });
      stroke("70,190,184", 1, 2, () => { for (const y of [198.4, 249.7, 301, 329, 376.4]) cross(28.6, y, 4.4 * px); });
    }

    /* The surface: a fan of curves, close together at the top. */
    const xs = []; for (let x = 38; x <= 566; x += x < 212 ? 2 : 4) xs.push(x);
    const top = xs.map((x) => height(x, t)), low = BASE - 5, N = 27;
    for (let k = part === 1 ? 1 : 15; k < (part === 1 ? 15 : part === 2 ? N : 0); k++) {
      const q = k / N, s = 1 - (1 - q) ** 2.3;
      stroke("205,205,205", .1 + .34 * q ** 2.4, 1, () => { for (let i = 0; i < xs.length; i++) { const y = low - s * (low - top[i]); if (i) c.lineTo(X(xs[i]), Y(y)); else c.moveTo(X(xs[i]), Y(y)); } });
    }
    if (part === 1) return done(2);
    if (part === 2) {
      const haze = c.createLinearGradient(0, Y(230), 0, Y(BASE - 3)); haze.addColorStop(0, "rgba(226,226,226,.5)"); haze.addColorStop(1, "rgba(200,200,200,.02)");
      c.strokeStyle = haze; c.lineWidth = px; c.beginPath(); for (let x = 38; x < 215; x += 1.6) line(x, height(x, t), x, BASE - 3); c.stroke();
      stroke(INK, .42, 1, () => { for (let x = 208; x < 566; x += 2.42) { const y = height(x, t); line(x, y - 3.6, x, y + 11); } });
      return done(3);
    }
    stroke(INK, .22, 1, () => { for (let i = 88; i < xs.length; i++) { if (i > 88) c.lineTo(X(xs[i]), Y(top[i] - 2.4)); else c.moveTo(X(xs[i]), Y(top[i] - 2.4)); } });
    stroke("236,236,236", .95, 2, () => { for (let i = 0; i < xs.length; i++) if (i) c.lineTo(X(xs[i]), Y(top[i] + 1)); else c.moveTo(X(xs[i]), Y(top[i] + 1)); });
    stroke("240,240,240", .8, 1.1, () => { for (let i = 1; i < 88; i++) if (top[i] < 294 && top[i] <= top[i - 1] + 3) cross(xs[i], top[i] - .5, 5 * px); });

    c.setLineDash([6 * px, 5 * px]); stroke("225,225,225", .75, 1.3, () => smooth(c, LATE.map(([x, y]) => [X(x), Y(y + Math.sin(t * .6 + x / 80) * 1.4)]))); c.setLineDash([]);

    /* Teal: the note of the hive, peak by peak, and its line of dots. */
    stroke(TEAL, .72, 1.3, () => { for (let x = 52; x <= 532; x += 1) { let y = 0; for (let i = 0; i < PEAKS.length; i++) { const [p, a, s] = PEAKS[i], z = (x - p) / s; if (Math.abs(z) < 4) y += a * (1 + .06 * Math.sin(t * 1.3 + i * 2)) * Math.exp(-z * z / 2) * (Math.abs(z) > 2.4 ? 1 - (Math.abs(z) - 2.4) * 1.5 : 1); } const yy = Y(299.5 - y); if (x === 52) c.moveTo(X(x), yy); else c.lineTo(X(x), yy); } });
    stroke("96,190,186", .85, 1.6, () => { for (let x = 64; x < 393; x += 2) { const y = 298.4 + .8 * Math.sin(x * .9 + t * 5) * Math.sin(x / 31); if (x === 64) c.moveTo(X(x), Y(y)); else c.lineTo(X(x), Y(y)); } });
    stroke("96,190,186", .8, 1.2, () => { for (let x = 66; x < 392; x += 4.2) cross(x, 298.4, 2.8 * px); });
    stroke(TEAL, .75, 1.1, () => { for (let i = 0; i < 33; i++) if (i % 4 !== 2) line(43 + i * 12.75, i % 3 ? 305 : 313, 43 + i * 12.75, i % 3 ? 311 : 319); });

    /* Three long lines carry it all. */
    stroke("190,190,200", .8, 1.7, () => { line(24, 312, 541, 312); smooth(c, [[X(10), Y(315)], [X(150), Y(314)], [X(300), Y(316)], [X(390), Y(318)], [X(470), Y(315)], [X(578), Y(315.4)]]); });
    stroke("150,150,156", .9, 1.7, () => smooth(c, [[X(10), Y(317.6)], [X(160), Y(317)], [X(300), Y(319)], [X(400), Y(321)], [X(480), Y(318.6)], [X(590), Y(318.6)]]));
    stroke("84,196,190", 1, 1.8, () => { for (let x = 69; x < 530; x += 50.8) { cross(x, 312, 3.6 * px); cross(x + 16, 312, 3.6 * px); } });
    g.c.drawImage(work, 0, 0); return 0;
  }

  /* Nineteen dotted waves between two poles. The voice of a group sets their height, speed and tremble. */
  const HIGH = [[327, 80], [343, 80], [350, 78], [360, 65], [369, 60.5], [390, 62], [412, 64.5], [437, 61], [455, 64], [480, 73.5], [500, 63], [522, 55.5], [538, 62], [550, 77], [560, 83], [570, 83]];
  const DEEP = [[327, 117], [350, 118], [370, 119.5], [390, 124], [412, 126.5], [430, 121], [450, 112.5], [485, 111], [505, 119], [522, 126.5], [545, 126], [560, 125], [570, 120]];
  const knot = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]], q = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))), s = q * q * (3 - 2 * q); return a[1] + (b[1] - a[1]) * s; };
  function dots(canvas, t, V) {
    const g = fit(canvas); if (!g) return;
    const { c, w, h } = g, X = (x) => (x - 298) / 294 * w, Y = (y) => (y - 18.5) / 142 * h, px = Math.max(1, w / 588);
    c.fillStyle = "#161616"; c.fillRect(0, 0, w, h);
    const gust = 1 + V.gust * .45 * Math.sin(t * 1.4) * Math.sin(t * .43 + 1), xs = []; for (let x = 327; x <= 570; x += 3) xs.push(x);
    for (let r = 0; r < 19; r++) {
      const q = r / 18, pts = xs.map((x) => {
        const flat = knot(HIGH, x) * (1 - q) + knot(DEEP, x) * q, rest = 80 + 38 * q, wave = 1.8 * Math.sin(x / 26 - t * 1.6 * V.fast + r * .12), shake = V.ripple * 9 * Math.sin(x * 1.1 + t * 9 * V.fast + r) * (1 - q * .6);
        return [X(x), Y(rest + (flat - rest) * V.amp * gust + wave * V.amp + shake * (V.amp + .3))];
      });
      c.setLineDash(q < .75 ? [3.4 * px, 2.2 * px] : []); c.strokeStyle = `rgba(200,200,200,${.9 - q * .62})`; c.lineWidth = (q < .5 ? 1.5 : 1.15) * px; c.beginPath(); smooth(c, pts); c.stroke();
    }
    c.setLineDash([]); c.strokeStyle = "rgba(150,150,150,.95)"; c.lineWidth = 1.4 * px; c.beginPath();
    const line = (a, b, e, f) => { c.moveTo(X(a), Y(b)); c.lineTo(X(e), Y(f)); }, ring = (x, y, r) => { c.moveTo(X(x) + r, Y(y)); c.arc(X(x), Y(y), r, 0, 7); };
    for (const x of [321.7, 575.3]) { line(x, 32.5, x, 138.6); ring(x, 30, 4.6 * px); } line(321.7, 138.6, 575.3, 138.6);
    for (let i = 1; i < 16; i++) { const x = 321.7 + i * 15.85; line(x, 136, x, 138.6); ring(x, 134.8, 2.4 * px); }
    c.stroke(); c.strokeStyle = "rgba(110,110,110,.9)"; c.beginPath(); line(327, 52, 327, 128); line(570, 52, 570, 128); c.stroke();
    c.fillStyle = "#c8c8c8"; c.font = `${Math.max(12 * px, 10 * g.d)}px Desk, monospace`; c.textAlign = "center";
    const every = w / g.d < 420 ? 2 : 1; for (let i = 0; i <= 16; i += every) c.fillText(String(i * 5), X(321.7 + i * 15.85), Y(149.6));
  }

  /* The table: nine columns that run upwards, group 0 to 7 and the hive. */
  const noise = (r, k) => { const s = Math.sin(r * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  function cell(row, col) {
    const base = noise(row, 1), v = (base < .16 ? .3 + base * 3 : base > .985 ? 8.5 : .6 + base * 4.4) * (.72 + .5 * noise(row, col + 5) + col * .06);
    return String(Math.round(Math.min(v, 15.4) * 100) / 100);
  }
  let shown = "";
  function table(canvas, first, lit) {
    const g = fit(canvas); if (!g) return;
    const news = [g.w, g.h, first, lit.col, lit.row, document.fonts.status].join(); if (news === shown) return; shown = news;
    const { c, w, h, d } = g, wide = w / d, size = Math.max(wide / 247 * 14.2, 11) * d, pitch = size * .852, rows = Math.ceil(h / pitch), column = w * .1096;
    c.font = `${size}px Tube, monospace`; c.textBaseline = "middle";
    for (let r = 0; r < rows; r++) {
      const n = first + r, y = r * pitch; c.fillStyle = n % 2 ? "#18181a" : "#222224"; c.fillRect(0, y, w, pitch + 1);
      for (let k = 0; k < 9; k++) { const on = k === lit.col && n % 89 === lit.row; c.fillStyle = on ? "#17b9b6" : noise(n, k + 40) > .985 ? "#777" : "#b4b4b4"; c.fillText(cell(n, k), w * .014 + k * column, y + pitch * .52); }
    }
  }
  /* A tiny chart: a ring, twelve bars, a line under them. */
  const mini = (v) => `<svg viewBox="0 0 40 19" aria-hidden="true"><circle cx="4" cy="11.6" r="3.6"/><path d="M0 18h40"/>${v.map((q, i) => `<rect x="${8.3 + i * 2.62}" y="${(15.8 - q * 14.6).toFixed(1)}" width="1.7" height="${(q * 14.6).toFixed(1)}"/>`).join("")}</svg>`;

  return { big, turn, dots, table, mini, fit };
})();
