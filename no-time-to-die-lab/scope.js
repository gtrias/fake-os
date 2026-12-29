// The pictures in the discs of TAILORBIRD, drawn on canvas. No picture of the film is used: clouds are noise, menders are needles.
// Every picture is a function of a time in seconds, so the same moment always gives the same picture.
"use strict";
const Scope = (() => {
  const TAU = Math.PI * 2;
  const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const memo = new Map(), once = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); };
  const mod = (a, n) => ((a % n) + n) % n, mix = (a, b, t) => a + (b - a) * t, soft = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

  /* Tiling value noise in one colour; lo and hi cut it into clouds. */
  const cloud = (seed, color, cells, lo, hi, size = 160) => once(`cloud ${seed} ${color} ${cells} ${lo} ${hi}`, () => {
    const r = rng(seed), layers = [1, 2, 4].map((k) => { const n = cells * k; return { n, g: Float32Array.from({ length: n * n }, r) }; });
    const c = canvas(size, size), g = c.getContext("2d"), img = g.createImageData(size, size), [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let v = 0, w = 0, a = 1;
      for (const { n, g: q } of layers) { const u = x / size * n, t = y / size * n, i = u | 0, j = t | 0, fx = soft(u - i), fy = soft(t - j), at = (p, s) => q[(s % n) * n + p % n]; v += a * mix(mix(at(i, j), at(i + 1, j), fx), mix(at(i, j + 1), at(i + 1, j + 1), fx), fy); w += a; a *= .5; }
      const o = (y * size + x) * 4; img.data[o] = cr; img.data[o + 1] = cg; img.data[o + 2] = cb; img.data[o + 3] = 255 * soft((v / w - lo) / (hi - lo));
    }
    g.putImageData(img, 0, 0); return c;
  });
  /* A sprite, blurred once when it is made. Without ctx.filter it is made small and grows soft. */
  const blurred = (key, w, h, px, scale, draw) => once(key, () => {
    const s = px > 14 ? .25 : px > 5 ? .5 : 1, k = s * scale, a = canvas(w * k, h * k), g = a.getContext("2d");
    if ("filter" in g) { const b = canvas(w * k, h * k), q = b.getContext("2d"); q.scale(k, k); draw(q); g.filter = `blur(${px * k}px)`; g.drawImage(b, 0, 0); return a; }
    const f = 1 / (1 + px / 3), b = canvas(w * k * f, h * k * f), q = b.getContext("2d"); q.scale(k * f, k * f); draw(q); g.drawImage(b, 0, 0, a.width, a.height); return a;
  });
  const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  /* Everything outside a soft round edge goes. */
  const cut = (g, x, y, r, edge) => { const f = g.createRadialGradient(x, y, Math.max(0, r - edge), x, y, r); f.addColorStop(0, "#000"); f.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = 1; g.globalCompositeOperation = "destination-in"; g.fillStyle = f; g.fillRect(-9999, -9999, 19998, 19998); g.globalCompositeOperation = "source-over"; };
  const spread = (g, tile, x, y, w, h, dx, dy, size) => { const ox = mod(dx, size) - size, oy = mod(dy, size) - size; for (let j = y + oy; j < y + h; j += size) for (let i = x + ox; i < x + w; i += size) g.drawImage(tile, i, j, size + 1, size + 1); };

  /* ---- a mender: a needle with a round eye, three rings and a thread ---- */
  const needle = (g, light) => {
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = g.fillStyle = light ? "#eef6fb" : "#04121a"; if (!light) { g.shadowColor = "#a9edf6"; g.shadowBlur = 5; }
    g.lineWidth = 5; g.beginPath(); g.moveTo(128, 80); g.bezierCurveTo(96, 48, 74, 116, 42, 84); g.bezierCurveTo(30, 72, 22, 88, 14, 96); g.stroke();
    g.beginPath(); g.moveTo(120, 80); g.bezierCurveTo(126, 48, 176, 48, 250, 56); g.lineTo(330, 66); g.quadraticCurveTo(392, 74, 408, 80); g.quadraticCurveTo(392, 86, 330, 94); g.lineTo(250, 104); g.bezierCurveTo(176, 112, 126, 112, 120, 80); g.fill();
    g.shadowBlur = 0; g.globalCompositeOperation = "destination-out"; g.beginPath(); g.ellipse(152, 80, 15, 9, 0, 0, TAU); g.fill(); g.lineWidth = 4; for (const x of [206, 226, 246]) { g.beginPath(); g.moveTo(x, 56); g.quadraticCurveTo(x + 9, 80, x, 104); g.stroke(); } g.globalCompositeOperation = "source-over";
    g.lineWidth = 4; g.beginPath(); g.moveTo(196, 58); g.quadraticCurveTo(184, 28, 156, 22); g.moveTo(196, 102); g.quadraticCurveTo(184, 132, 156, 138); g.stroke();
  };
  const mender = (blur, light = false, scale = .7) => blurred(`mender ${blur} ${light} ${scale}`, 430, 160, blur * 1.7, scale, (g) => needle(g, light));

  /* ---- zoom: the frame is 1568 wide; the disc has its middle at 789, 440 ---- */
  const ZOOM = { x: 789.5, y: 440, r: 546 };
  const RODS = (() => { const r = rng(41); return Array.from({ length: 8 }, (_, i) => ({ x: i * 190 + r() * 90, y: 150 + (i * 367 % 610) + r() * 40, s: .95 + r() * .75, z: (r() - .5) * 13, tilt: -.13 + (r() - .5) * .07 })); })();
  const surge = (phase) => Math.floor(phase) + soft(mod(phase, 1) / .42);
  /* Long spindles that close on themselves at the sides, so the loop has no seam. */
  const streaks = (n) => once(`streaks ${n}`, () => {
    const c = canvas(800, 340), g = c.getContext("2d"), r = rng(n * 31), put = (x, y, w, h, px, fill, a) => { const s = blurred(`spindle ${px} ${fill} ${Math.round(w / h)}`, 400 + px * 8, 400 * h / w + px * 8, px, 1, (q) => { q.translate(px * 4, px * 4); q.fillStyle = fill; q.beginPath(); q.moveTo(0, 200 * h / w); q.bezierCurveTo(90, -30 * h / w, 330, 10 * h / w, 400, 170 * h / w); q.bezierCurveTo(360, 420 * h / w, 60, 440 * h / w, 0, 200 * h / w); q.fill(); }); g.globalAlpha = a; for (const d of [-800, 0, 800]) g.drawImage(s, x + d - w * .1, y - h / 2 - w * .1, w * 1.2, h + w * .2); };
    const list = n === 1 ? [[0, 128, 640, 92, 9], [430, 104, 520, 78, 9], [250, 164, 560, 70, 8], [610, 176, 420, 66, 7], [90, 84, 420, 26, 6], [520, 68, 380, 22, 5]] : [[60, 196, 420, 34, 4], [470, 214, 330, 42, 4], [330, 246, 230, 20, 5], [700, 262, 260, 26, 6], [180, 104, 260, 20, 4]];
    for (const [x, y, w, h, px] of list) put(x, y, w, h, px, n === 1 ? "#04121a" : "#020a10", n === 1 ? .9 : .97);
    for (let i = 0; i < (n === 1 ? 9 : 5); i++) put(r() * 800, 60 + r() * 190, 90 + r() * 190, 7 + r() * 12, 6, "#86dcea", .35 + r() * .5);
    return c;
  });
  function zoom(g, o) {
    const { x: cx, y: cy, r } = ZOOM, { t, odd, blur, beat, still } = o;
    const f = g.createLinearGradient(0, 0, 0, 882); f.addColorStop(0, "#68a4a6"); f.addColorStop(.16, "#84d3de"); f.addColorStop(.5, "#79cfdc"); f.addColorStop(.8, "#8adfe8"); f.addColorStop(1, "#5f9a9b"); g.fillStyle = f; g.fillRect(cx - r, 0, r * 2, 882);
    /* The body of the patient: soft dark banks and streaks that drift to the right, in two loops of different speed. */
    const drift = (v, y, h, tile) => { const px = mod(t * v, 2400); g.drawImage(tile, cx - 1200 + px, y, 2400, h); g.drawImage(tile, cx - 3600 + px, y, 2400, h); };
    g.save(); g.translate(cx, cy); g.rotate(-.085); g.translate(-cx, -cy); const deep = .5 + .5 * soft(Math.abs(blur) / 26); g.globalAlpha = .97 * deep; drift(26, -70, 1020, streaks(1)); g.globalAlpha = deep; drift(47, -70, 1020, streaks(2)); g.restore();
    /* The menders. They swim and rest together; the one swims while they rest, against them. */
    RODS.forEach((m, i) => {
      const it = odd && i === 7, phase = t * beat / 3 + (it ? .5 : 0), n = Math.floor(phase), at = still ? .5 : soft(mod(phase, 1) / .42), go = still ? 0 : surge(phase) * 150, x = it ? 789 + 150 * (n & 1 ? 1 - 2 * at : 2 * at - 1) : mod(m.x + go, 1700) + 789 - 850, y = it ? 545 : m.y, b = Math.min(9, Math.round(Math.abs(blur) / 5 + Math.abs(m.z) / 9));
      g.save(); g.translate(x, y); g.rotate(it ? .42 : m.tilt); g.scale(m.s, m.s); const p = mender(b);
      if (it) g.scale(-1, 1); if (still) for (let k = 3; k; k--) { g.globalAlpha = .13; g.drawImage(p, -205 - k * 34, -80, 430, 160); }
      const wide = 1 + b * .07; g.globalAlpha = .97; g.drawImage(p, -215 * wide, -80, 430 * wide, 160); g.restore();
    });
    cut(g, cx, cy, r, 14);
  }
  /* The whole patient, when it is mended: u goes from 0 to 1 while the light closes the tear. */
  function whole(g, o) {
    const { x: cx, y: cy, r } = ZOOM, { t, id, u } = o, f = g.createRadialGradient(cx, cy, 40, cx, cy, r); f.addColorStop(0, "#9be6ee"); f.addColorStop(.75, "#74c2cd"); f.addColorStop(1, "#5a9c9d"); g.fillStyle = f; g.fillRect(cx - r, 0, r * 2, 882);
    g.globalAlpha = .35; spread(g, cloud(3, "#dffbff", 3, .5, .85), cx - r, 0, r * 2, 882, t * 9, 0, 900); g.globalAlpha = 1;
    g.save(); g.translate(cx, cy); g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#0b2a34"; PATIENT[id](g, t, u); g.restore(); cut(g, cx, cy, r, 14);
  }
  const line = (g, w, ...pts) => { g.lineWidth = w; g.beginPath(); for (const p of pts) p.length === 2 ? (g.moveTo(...p)) : p.length === 3 ? g.lineTo(p[0], p[1]) : g.bezierCurveTo(...p); g.stroke(); };
  const seam = (g, u, ...pts) => { g.save(); if (u < 1) { g.strokeStyle = "#0b2a34"; g.setLineDash([]); g.globalAlpha = 1 - u; line(g, 9, ...pts); } g.globalAlpha = 1; g.strokeStyle = "#f4ffff"; g.shadowColor = "#fff"; g.shadowBlur = 14; g.setLineDash([10, 9]); g.lineDashOffset = 0; g.save(); g.beginPath(); g.rect(-600, -600, 1200 * u, 1200); g.clip(); line(g, 4, ...pts); g.restore(); g.restore(); };
  const PATIENT = {
    wing(g, t, u) {
      const beat = u >= 1 ? Math.sin(t * 30) * .12 : 0;
      for (const [s, a] of [[1, .55], [-1, 1]]) {
        g.save(); g.translate(0, 60); g.scale(s, 1); g.rotate(-.1 + beat); g.globalAlpha = a; g.fillStyle = "rgba(214,250,255,.5)"; g.beginPath(); g.moveTo(26, -40); g.bezierCurveTo(120, -230, 330, -330, 420, -250); g.bezierCurveTo(470, -190, 330, -60, 26, -14); g.closePath(); g.fill(); g.lineWidth = 7; g.stroke();
        line(g, 4, [26, -32], [150, -150, 290, -220, 408, -236]); line(g, 3, [40, -30], [180, -90, 300, -130, 414, -200]); line(g, 3, [150, -128], [168, -84, 1]); line(g, 3, [230, -186], [262, -112, 1]); line(g, 3, [310, -224], [342, -152, 1]); line(g, 3, [168, -84], [190, -60, 1]);
        if (s < 0) seam(g, u, [196, -196], [236, -150, 216, -120, 268, -84]); g.restore();
      }
      g.fillStyle = "#0b2a34"; g.beginPath(); g.ellipse(0, 26, 62, 66, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, 150, 78, 112, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, -62, 42, 36, 0, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.ellipse(0, 150, 78, 112, 0, 0, TAU); g.clip(); g.strokeStyle = "#8fdbe4"; for (const y of [96, 176]) line(g, 24, [-90, y], [-30, y + 22, 30, y + 22, 90, y]); g.restore();
      line(g, 6, [-16, -92], [-26, -130, -50, -140, -66, -140]); line(g, 6, [16, -92], [26, -130, 50, -140, 66, -140]); const r = rng(5); for (let i = 0; i < 90; i++) { const a = r() * TAU, q = 58 + r() * 6; line(g, 2.5, [Math.cos(a) * q, 26 + Math.sin(a) * q], [Math.cos(a) * (q + 17), 26 + Math.sin(a) * (q + 17), 1]); }
    },
    seed(g, t, u) {
      g.save(); g.rotate(-.35); g.beginPath(); g.moveTo(-250, 0); g.bezierCurveTo(-190, -120, 150, -130, 260, -10); g.bezierCurveTo(180, 110, -180, 120, -250, 0); g.fill(); g.strokeStyle = "#5fb0bb"; line(g, 6, [-214, 0], [-90, -26, 100, -26, 226, -8]); g.globalAlpha = .45; for (let i = 0; i < 9; i++) line(g, 3, [-190 + i * 44, 20 + (i % 3) * 16], [-160 + i * 44, 26 + (i % 3) * 16, -150 + i * 44, 22, -128 + i * 44, 30 + (i % 2) * 14]); g.globalAlpha = 1; seam(g, u, [-90, -78], [-40, -30, -70, 10, 0, 74]);
      if (u >= 1) { const k = soft((t % 60) / 4); g.strokeStyle = "#f4ffff"; g.save(); g.setLineDash([260 * k, 400]); line(g, 15, [250, -8], [320, 20, 300, 110, 350, 190]); g.setLineDash([]); g.restore(); } g.restore();
    },
    letter(g, t, u) {
      g.save(); g.rotate(-.06); g.fillStyle = "rgba(226,252,255,.72)"; g.fillRect(-300, -250, 600, 500); g.lineWidth = 3; g.strokeRect(-300, -250, 600, 500); const r = rng(19);
      for (let j = 0; j < 7; j++) { if (j === 3) continue; g.lineWidth = 4; g.beginPath(); let x = -250; const y = -190 + j * 62, end = j === 6 ? -60 : 200 + r() * 50; g.moveTo(x, y); while (x < end) { const w = 9 + r() * 9, h = r() < .25 ? 30 : 13; if (r() < .17) { x += 20; g.moveTo(x, y); } else { g.bezierCurveTo(x + w * .2, y - h, x + w * .8, y - h, x + w, y); x += w; } } g.stroke(); }
      g.font = "italic 78px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.fillStyle = "#0b2a34"; g.fillText("pears", 10, 18); g.strokeStyle = "#0b2a34"; g.globalAlpha = .35; line(g, 3, [-300, 2], [300, -4, 1]); g.globalAlpha = 1; seam(g, u, [-210, 2], [-90, -12, 60, 14, 210, -4]); g.restore();
    },
    egg(g, t, u) {
      g.save(); g.rotate(.18); g.fillStyle = "rgba(232,253,255,.8)"; g.beginPath(); g.moveTo(0, -290); g.bezierCurveTo(150, -290, 214, -40, 200, 70); g.bezierCurveTo(184, 220, 90, 280, 0, 280); g.bezierCurveTo(-90, 280, -184, 220, -200, 70); g.bezierCurveTo(-214, -40, -150, -290, 0, -290); g.fill(); g.lineWidth = 7; g.stroke();
      const b = 1 + .16 * Math.max(0, Math.sin(t * TAU * 4.1 / 2)) ** 6, q = blurred("chick", 300, 300, 9, .5, (c) => { c.fillStyle = "rgba(20,64,76,.75)"; c.beginPath(); c.arc(170, 90, 46, 0, TAU); c.fill(); c.beginPath(); c.ellipse(140, 190, 84, 64, .5, 0, TAU); c.fill(); c.beginPath(); c.moveTo(208, 78); c.lineTo(250, 104); c.lineTo(204, 112); c.fill(); }); g.drawImage(q, -150, -110, 300, 300);
      g.fillStyle = "#f2e0f2"; g.shadowColor = "#fff"; g.shadowBlur = 26; g.beginPath(); g.arc(-8, 66, 17 * b, 0, TAU); g.fill(); g.shadowBlur = 0; g.strokeStyle = "#2b6470"; g.globalAlpha = .55; for (let i = 0; i < 7; i++) { const a = i * .9 + .3; line(g, 3, [-8 + Math.cos(a) * 24, 66 + Math.sin(a) * 24], [-8 + Math.cos(a + .3) * 70, 66 + Math.sin(a + .3) * 70, -8 + Math.cos(a) * 100, 66 + Math.sin(a - .2) * 110, -8 + Math.cos(a + .15) * 140, 66 + Math.sin(a + .15) * 140]); } g.globalAlpha = 1;
      seam(g, u, [-150, -150], [-80, -110, -40, -190, 90, -130]); g.restore();
    },
  };

  /* ---- cleaning: a disc of radius 1 with the block seen from far ---- */
  const FLOW = .3, SPECKS = (() => { const r = rng(77), list = []; while (list.length < 900) { const a = r() * TAU, q = Math.sqrt(r()) * .93, x = Math.cos(a) * q, y = Math.sin(a) * q, d = Math.hypot(x + .17, y - .06); if (r() > 1.1 - d * .84) continue; list.push({ x, y, s: .021 + r() * .019, k: r() * 6 | 0, b: Math.min(3, Math.max(0, Math.round((d - .42) * 5))), a: Math.max(.22, 1 - Math.max(0, d - .5) * 1.15) * (.72 + r() * .28), turn: FLOW + (r() - .5) * .45 }); } return list; })();
  const speck = (k, b) => blurred(`speck ${k} ${b}`, 60, 40, b * 2.6 + .8, 1, (g) => { const r = rng(k + 11); g.fillStyle = "#051517"; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(18 + i * 11 + r() * 5, 20 + (r() - .5) * 9, 8 + r() * 4, 5 + r() * 3, .2, 0, TAU); g.fill(); } });
  function swarm(g, R, o) {
    const { t, slip, slipOne, spot, dust, washing, still, few } = o;
    const f = g.createRadialGradient(R * .25, -R * .1, 0, 0, 0, R); f.addColorStop(0, "#9adedb"); f.addColorStop(.62, "#7fc4c1"); f.addColorStop(.88, "#5f9a99"); f.addColorStop(.91, "#3d6b6d"); f.addColorStop(1, "#355f61"); g.fillStyle = f; disc(g, 0, 0, R); g.fill(); g.save(); disc(g, 0, 0, R); g.clip();
    const breathe = still ? 0 : Math.sin(t * 1.3) * .02;
    g.globalAlpha = .85; spread(g, cloud(12, "#12302f", 4, .5, .82), -R, -R, 2 * R, 2 * R, t * 7 * R / 300 + R * 1.02, t * 3 + R * .62, R * 1.9);
    g.globalAlpha = .42; spread(g, cloud(33, "#2b5755", 9, .5, .74), -R, -R, 2 * R, 2 * R, t * 7 * R / 300 + R * .3, R * .9, R * 1.6);
    g.globalAlpha = .6; spread(g, cloud(29, "#a9ebe8", 6, .5, .76), -R, -R, 2 * R, 2 * R, t * 11 * R / 300, R * .3, R * 1.7);
    const shade = g.createLinearGradient(-R, 0, R * .4, 0); shade.addColorStop(0, "rgba(6,22,24,.55)"); shade.addColorStop(1, "rgba(6,22,24,0)"); g.globalAlpha = 1; g.fillStyle = shade; g.fillRect(-R, -R, 2 * R, 2 * R);
    const c = Math.cos(FLOW), s = Math.sin(FLOW), shake = still ? 0 : .05 * Math.sin(TAU * slip * t), shake2 = still ? 0 : .02 * Math.cos(TAU * slip * t), k = 1 + breathe, step = 60 * R / 380;
    for (const p of SPECKS) { if (few && p.b > 1) continue; const d = p.k & 1 ? 1 : .8, x = (p.x * k + (c * shake - s * shake2) * d) * R, y = (p.y * k + (s * shake + c * shake2) * d) * R, w = p.s * R * 2.9; if (Math.hypot(p.x - spot.x, p.y - spot.y) < .07) continue; g.save(); g.translate(x, y); g.rotate(p.turn); g.globalAlpha = p.a; g.drawImage(speck(p.k, p.b), -w / 2, -w / 3, w, w * .667); g.restore(); }
    /* The one: as dark as the others, on its own small loop. */
    const loop = (u) => [(spot.x + Math.cos(TAU * u) * .075) * R, (spot.y + Math.sin(TAU * u) * .05) * R], one = (u, a) => { const [x, y] = loop(u), w = step * .74; g.save(); g.translate(x, y); g.rotate(FLOW); g.globalAlpha = a; g.drawImage(speck(2, 0), -w / 2, -w / 3, w, w * .667); g.restore(); };
    if (still) { if (slip === 0) { g.globalAlpha = 1; g.strokeStyle = "#f4ffff"; g.lineWidth = R * .013; g.beginPath(); g.ellipse(spot.x * R, spot.y * R, R * .075, R * .05, 0, .5, 5.9); g.stroke(); } one(0, 1); } else one(slipOne * t, 1);
    if (dust > 0) { /* dust and hairs; the wash pushes them out from left to right */
      const edge = washing ? mix(1.25, -1.25, dust) : -9, r = rng(101); g.strokeStyle = "#d8f4f2"; g.lineCap = "round";
      for (let i = 0; i < 80; i++) { const a = r() * TAU, q = Math.sqrt(r()), x = Math.cos(a) * q + (still ? 0 : Math.sin(t * .4 + i) * .02), y = Math.sin(a) * q, w = (.1 + r() * .34) * R, n = r() * 3 | 0, d = x - edge, push = d < .12 ? Math.max(0, .12 - d) * 1.6 : 0, al = d < -.25 ? 0 : d < .12 ? (d + .25) / .37 : 1; if (al <= 0) { r(); continue; } g.globalAlpha = al * (.5 + n * .14); const b = blurred(`dust ${n}`, 100, 100, 9, 1, (h) => { h.fillStyle = ["#cfeeec", "#1c4242", "#9fd4d2"][n]; h.beginPath(); h.ellipse(50, 50, 26, 18, n, 0, TAU); h.fill(); }); g.drawImage(b, (x + push) * R - w / 2, y * R - w / 2, w, w); if (r() < .4) { g.globalAlpha = al * .8; g.lineWidth = R * .006; g.beginPath(); g.arc((x + push) * R, y * R, w * .5, i, i + 1.7); g.stroke(); } }
      if (washing) { const h = g.createLinearGradient((edge - .2) * R, 0, (edge + .06) * R, 0); h.addColorStop(0, "rgba(240,255,255,0)"); h.addColorStop(.8, "rgba(240,255,255,.75)"); h.addColorStop(1, "rgba(240,255,255,0)"); g.globalAlpha = 1; g.fillStyle = h; g.fillRect((edge - .2) * R, -R, .26 * R, 2 * R); }
    }
    g.restore(); cut(g, 0, 0, R, R * .05);
  }

  /* ---- step check: thousands of lights, bright where they meet; also the small upper disc ---- */
  const dash = (k) => once(`dash ${k}`, () => { const c = canvas(56, 56), g = c.getContext("2d"), r = rng(k + 60); g.translate(28, 28); g.rotate(k / 12 * Math.PI); for (let i = 0; i < 6; i++) { const x = (r() - .5) * 36, y = (r() - .5) * 38, z = .55 + r() * .6; for (const [w, h, a] of [[8, 4, .16], [5.4, 2.4, .42], [3.4, 1.4, .95]]) { g.globalAlpha = a; g.fillStyle = (k + i) % 3 ? "#c4eaf2" : "#ffeefc"; g.beginPath(); g.ellipse(x, y, w * z, h * z, 0, 0, TAU); g.fill(); } } return c; });
  const LIGHTS = (() => { const r = rng(3); return Array.from({ length: 1500 }, () => ({ q: Math.sqrt(r()), a: r() * TAU, v: .5 + r(), s: .6 + r() * .9, w: r() })); })();
  function lights(g, R, o) {
    const { t, n = 1200, beat, own, one, shut = 0, still, small = 1, even = 0 } = o, T = still ? 1.7 : t;
    const f = g.createRadialGradient(0, R * .2, R * .05, 0, 0, R); f.addColorStop(0, "#1b4049"); f.addColorStop(.6, "#2a5a64"); f.addColorStop(.86, "#4a8a96"); f.addColorStop(1, "#2f6a76"); g.fillStyle = f; disc(g, 0, 0, R); g.fill(); g.save(); disc(g, 0, 0, R); g.clip();
    const pulse = still ? .7 : .55 + .45 * Math.max(0, Math.sin(TAU * beat / 2 * t)) ** 2;
    g.globalAlpha = .5 * (1 - even * .7); spread(g, cloud(51, "#7fd0dc", 4, .48, .8), -R, -R, 2 * R, 2 * R, T * 14, T * -6, R * 1.6); g.globalAlpha = .8 * (1 - even); spread(g, cloud(52, "#07181d", 3, .5, .8), -R, -R, 2 * R, 2 * R, T * -9 + R * .8, R * .4, R * 2.1);
    g.globalCompositeOperation = "lighter"; { /* the glow where the lights meet */ const m = g.createRadialGradient(-.32 * R, .75 * R, 0, -.32 * R, .75 * R, 1.25 * R), a = (1 - shut) * (1 - even * .7) * (.7 + .3 * pulse); for (const [k, v] of [[.52, 0], [.68, .3], [.74, .52], [.79, .3], [.92, 0]]) m.addColorStop(k, `rgba(222,206,232,${(v * a).toFixed(3)})`); g.globalAlpha = 1; g.fillStyle = m; g.fillRect(-R, -R, 2 * R, 2 * R); if (even) { g.fillStyle = `rgba(70,110,108,${.3 * even})`; g.fillRect(-R, -R, 2 * R, 2 * R); } }
    const turn = .5 + Math.sin(T * .9) * .35, w0 = R * .098;
    for (let i = 0; i < n; i++) { const p = LIGHTS[i], rim = p.q > .8; let x, y, a, al;
      if (rim) { const b = p.a + T * .16 * p.v; x = Math.cos(b) * p.q; y = Math.sin(b) * p.q; a = b + Math.PI / 2; al = .24 + .36 * p.w * (y > .1 || x < -.2 ? 1.4 : .8); }
      else { const b = p.a + T * .05 * p.v; x = Math.cos(b) * p.q + Math.sin(T * p.v + i) * .02; y = Math.sin(b) * p.q + Math.cos(T * p.v * .8 + i) * .02; const d = Math.hypot(x + .32, y - .75) - .92, h = Math.hypot(x + .15, y + .1); a = b * .5 + turn; al = Math.exp(-d * d * 30) * 1.5 * (.7 + .3 * pulse) + Math.exp(-h * h * 5) * .3 + .14; if (x > .25 && y < -.1 - x * .2) al *= .25; if (Math.hypot(x, y - .32) < .27) al *= .3; if (shut) al = mix(al, Math.exp(-((y + .1 * Math.sin(x * 5)) ** 2) * 60) * 1.3 + .1, shut); }
      if (even) al = mix(al, .13 + .2 * p.w, even * (rim ? .3 : .75)); al *= .55 + p.w * .6; if (al < .05) continue; const s = small * w0 * p.s * (rim ? 1.5 : 1.1); g.globalAlpha = Math.min(1, al); g.drawImage(dash(mod(Math.round(a / Math.PI * 12), 12)), x * R - s / 2, y * R - s / 2, s, s); }
    g.globalCompositeOperation = "source-over";
    if (one) { /* the one in the middle, on its own beat */
      const b = still ? .5 : Math.max(0, Math.sin(TAU * own / 2 * t)) ** 2, w = R * .62, dx = still ? 0 : (soft(b) - .5) * R * .12; g.save(); g.translate(dx, R * .27); g.rotate(-.42); g.globalAlpha = .5 + .5 * b; g.drawImage(mender(5, true), -w * .55, -w * .205, w * 1.1, w * .41); g.globalAlpha = .8 + .2 * b; g.drawImage(mender(0, true), -w / 2, -w * .186, w, w * .372); g.restore(); }
    g.restore(); cut(g, 0, 0, R, R * .05);
  }

  /* ---- the lamp rings: they turn while the lamp misses the beat ---- */
  function rings(g, R, o) {
    const { t, slip, still } = o; g.fillStyle = "#0a2229"; disc(g, 0, 0, R); g.fill(); g.save(); disc(g, 0, 0, R); g.clip();
    const T = still ? 0 : t, spin = still ? slip * .35 : slip * t * TAU / 3;
    g.globalAlpha = .9; const fibre = blurred("fibres", 400, 400, 1.2, 1, (q) => { const r = rng(9); for (let i = 0; i < 46; i++) { const y = 90 + r() * 230, w = 90 + r() * 250, x = r() * 160, a = r(); q.strokeStyle = `rgba(${a > .7 ? "214,246,250" : a > .4 ? "96,170,184" : "18,58,68"},${.15 + r() * .5})`; q.lineWidth = 1 + r() * r() * 11; q.beginPath(); q.moveTo(x, y + 30); q.quadraticCurveTo(x + w / 2, y - 20 * r(), x + w, y - 26); q.stroke(); } }); g.save(); g.rotate(Math.sin(T * .7) * .12); g.drawImage(fibre, -R * 1.05, -R * 1.05 + Math.sin(T) * R * .03, R * 2.1, R * 2.1); g.restore();
    for (let i = 0; i < 15; i++) { const q = R * (.24 + i * .052), a = spin * (i % 2 ? 1 : .8) + i * .19 - 1.9; let s = "rgba(120,198,214,.4)";
      if (g.createConicGradient) { s = g.createConicGradient(a, 0, 0); for (const [k, al] of [[0, .85], [.1, .2], [.26, .06], [.4, .32], [.5, .75], [.6, .16], [.8, .05], [.93, .3], [1, .85]]) s.addColorStop(k, `rgba(${i > 11 ? "150,226,206" : "150,214,232"},${al})`); }
      g.strokeStyle = s; g.lineWidth = R * .017; g.globalAlpha = .9; disc(g, 0, 0, q); g.stroke(); }
    /* Marks on the outer ring: with them the turning can be counted. */
    g.strokeStyle = "#e6f8f6"; g.lineWidth = R * .022; for (let k = 0; k < 6; k++) { const a = spin + k * TAU / 6 - Math.PI / 2; g.globalAlpha = k ? .55 : 1; g.beginPath(); g.moveTo(Math.cos(a) * R * .86, Math.sin(a) * R * .86); g.lineTo(Math.cos(a) * R * .95, Math.sin(a) * R * .95); g.stroke(); }
    g.globalAlpha = 1; if (g.createConicGradient) { const s = g.createConicGradient(-2.4, 0, 0); for (const [k, c] of [[0, "rgba(230,250,190,0)"], [.12, "rgba(216,236,150,.85)"], [.2, "rgba(150,226,200,.9)"], [.3, "rgba(120,190,220,0)"], [1, "rgba(120,190,220,0)"]]) s.addColorStop(k, c); g.strokeStyle = s; g.lineWidth = R * .03; disc(g, 0, 0, R * .97); g.stroke(); }
    g.restore(); cut(g, 0, 0, R, R * .02);
  }

  /* Behind the valves: the same picture, far out of focus. */
  function haze(g, w, h) {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#3f646c"); f.addColorStop(.2, "#74b0ba"); f.addColorStop(.45, "#5f909b"); f.addColorStop(.75, "#345661"); f.addColorStop(1, "#3a606a"); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const bank = blurred("far bank", 900, 300, 26, .4, (q) => { q.fillStyle = "#0a161b"; q.beginPath(); q.moveTo(110, 170); q.bezierCurveTo(260, 70, 640, 100, 790, 130); q.bezierCurveTo(660, 200, 300, 250, 110, 170); q.fill(); });
    for (const [x, y, k, t, a, r] of [[.36, .7, 1.25, .62, .95, -.08], [.72, .55, 1, .5, .7, -.42], [.82, .7, .9, .36, .75, -.5], [.62, .95, .9, .32, .85, -.28], [.2, .92, .8, .4, .8, .05], [.95, .92, .8, .3, .7, -.55], [.48, .06, 1.2, .24, .35, 0]]) { g.save(); g.translate(x * w, y * h); g.rotate(r); g.globalAlpha = a; g.drawImage(bank, -w * k / 2, -h * t / 2, w * k, h * t); g.restore(); }
    const glint = blurred("glint", 900, 300, 16, .4, (q) => { q.fillStyle = "#8fc6d0"; q.beginPath(); q.moveTo(110, 170); q.bezierCurveTo(300, 120, 640, 110, 790, 120); q.bezierCurveTo(660, 170, 300, 200, 110, 170); q.fill(); });
    for (const [x, y, k, t, a, r] of [[.67, .84, .62, .2, .8, -.3], [.75, .92, .5, .16, .6, -.36], [.56, .97, .5, .14, .55, -.18], [.3, .62, .5, .2, .4, -.1], [.9, .8, .4, .14, .5, -.55]]) { g.save(); g.translate(x * w, y * h); g.rotate(r); g.globalAlpha = a; g.drawImage(glint, -w * k / 2, -h * t / 2, w * k, h * t); g.restore(); }
    g.globalAlpha = .5; g.drawImage(cloud(8, "#a5e2ea", 2, .55, .9), 0, -h * .25, w, h); g.globalAlpha = 1; const v = g.createRadialGradient(w / 2, h / 2, h * .6, w / 2, h / 2, w * .62); v.addColorStop(0, "rgba(2,10,13,0)"); v.addColorStop(1, "rgba(2,10,13,.92)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }
  /* Grain, hairs and level lines over every screen. */
  const grain = () => once("grain", () => { const c = canvas(520, 390), g = c.getContext("2d"), r = rng(1234); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(150,220,220,${r() * .11})`; g.fillRect(r() * 520 | 0, r() * 390 | 0, 1, 1); } for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(110,200,200,${r() * .06})`; g.fillRect(r() * 520, r() * 390 | 0, 20 + r() * 130, 1); } g.strokeStyle = "rgba(160,220,220,.09)"; for (let i = 0; i < 7; i++) { const x = r() * 520, y = r() * 390; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 8 * r(), x + 26 * r(), y + 18 * r()); g.stroke(); } return c.toDataURL(); });
  /* Makes the sprites of the next screens before they are needed, one small group at a time. */
  const JOBS = [() => streaks(1), () => streaks(2), ...[0, 1, 2, 3].map((b) => () => { for (let k = 0; k < 6; k++) speck(k, b); }), ...[0, 4, 8].map((a) => () => { for (let k = a; k < a + 4; k++) dash(k); }), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((b) => () => mender(b)), () => { mender(0, true); mender(5, true); },
    ...[[12, "#12302f", 4, .5, .82], [33, "#2b5755", 9, .5, .74], [29, "#a9ebe8", 6, .5, .76], [51, "#7fd0dc", 4, .48, .8], [52, "#07181d", 3, .5, .8], [3, "#dffbff", 3, .5, .85]].map((c) => () => cloud(...c))];
  const warm = () => { JOBS.shift()?.(); return JOBS.length > 0; };
  return { warm, zoom, whole, swarm, lights, rings, haze, grain, ZOOM };
})();
