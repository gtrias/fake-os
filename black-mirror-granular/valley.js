"use strict";
/* The valley from above. Two pictures: FLAGS looks down at a slant, as pp_map_yellow; SIGNAL looks straight down, as px_map_red.
   Metres, x to the east, y to the north, the hive house at 0, 0. */
const VALLEY = (() => {
  /* From pp_map_yellow, in pixels of a picture 1440 wide: its hexagons shrink to nothing at 379 px above the top edge, and
     their height against their width gives the angle. A lens of 1049 px, 36.8 degrees down. */
  const LENS = 1049, DOWN = 36.8 * Math.PI / 180, FAR = 308, ABOVE = { x: 0, y: 62, k: 1.92 };
  const noise = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

  const FIELDS = [[[-330, 330], [-120, 420], [-60, 160], [-250, 130]], [[-420, 140], [-130, 90], [-150, -10], [-420, -40]], [[90, 160], [360, 330], [470, 180], [190, 110]], [[60, -30], [250, 20], [420, -40], [260, -160], [120, -150]], [[-60, 300], [90, 470], [260, 420], [110, 240]], [[-300, -110], [-120, -40], [-60, -170], [-260, -240]], [[330, 130], [560, 260], [560, 40], [370, 20]], [[-560, 330], [-360, 360], [-400, 180], [-600, 120]]];
  const ROADS = [
    { w: 5, p: [[-560, -30], [-400, -62], [-270, -84], [-190, -90], [-110, -92], [-20, -84], [80, -72], [170, -76], [235, -70], [330, -36], [430, 30], [560, 90]] },
    { w: 4.5, p: [[-11, -84], [-10, -60], [-10, -34]] },
    { w: 4.5, p: [[120, -73], [112, -20], [118, 60], [70, 130], [20, 190], [-40, 262], [-60, 380], [-40, 620]] },
    { w: 3, p: [[-40, 262], [-100, 262], [-180, 236], [-262, 150], [-300, 40], [-318, -76]] },
    { w: 3, p: [[60, 142], [130, 178], [210, 186], [300, 160], [352, 90], [350, -28]] },
    { w: 3, p: [[60, -74], [56, -112], [30, -160], [10, -240]] },
  ];
  const STREAM = [[-340, 560], [-330, 380], [-300, 250], [-226, 120], [-214, 40], [-206, -30], [-190, -90], [-160, -180], [-150, -300]];
  /* Roofs: outline, height. The hive house in the middle with three halls, a round dairy and a yard; the others at their places. */
  const eight = (x, y, r) => Array.from({ length: 8 }, (_, i) => [x + r * Math.cos((i + .5) * Math.PI / 4), y + r * Math.sin((i + .5) * Math.PI / 4)]), box = (x, y, a, b) => [[x, y], [x + a, y], [x + a, y + b], [x, y + b]];
  const ROOFS = [
    [box(-44, 38, 40, 36), 9], [box(2, 46, 40, 36), 9], [box(48, 38, 34, 30), 9], [eight(-72, 40, 15), 7], [[[-60, 34], [-44, 42], [-44, 48], [-62, 42]], 4],
    [[[-92, -22], [-78, -22], [-78, -28], [-58, -28], [-58, -22], [-46, -22], [-46, 4], [-54, 4], [-54, 14], [-74, 14], [-74, 6], [-92, 6]], 8],
    [[[-38, -34], [36, -34], [44, -22], [44, 22], [4, 22], [4, 12], [34, 12], [34, -18], [30, -24], [-34, -24], [-42, -6], [-50, -6]], 5],
    [box(158, 206, 24, 44), 6], [box(186, 206, 24, 44), 6], [box(214, 206, 24, 44), 6], [[[-288, 6], [-262, 6], [-262, 26], [-270, 26], [-270, 34], [-288, 34]], 8], [box(28, -136, 66, 15), 9], [box(210, -118, 20, 14), 6], [box(-224, -112, 14, 12), 6],
  ];
  const COMBS = [[-34, 65], [-14, 65], [-34, 47], [-14, 47], [12, 64], [32, 64], [57, 53], [73, 53]];
  const PANELS = [0, 1, 2].map((i) => box(56 + i * 17, 0, 13, 24));

  const FLAGS = [];
  for (let i = 0; FLAGS.length < 980; i++) {
    const near = noise(i, 1) < .42, p = NIGHT.PLACES[Math.floor(noise(i, 2) * 8)], a = noise(i, 3) * 6.283, r = 12 + 85 * noise(i, 4) ** 1.4;
    const x = near ? p.x + Math.cos(a) * r : -620 + 1240 * noise(i, 5), y = near ? p.y + Math.sin(a) * r : -210 + 900 * noise(i, 6);
    const kind = Math.floor(noise(i, 7) * 3); FLAGS.push([x, y, kind, [["0.12", "0.318"], ["0.06", "0.27"], ["0.41", "0.505"]][kind][noise(i, 8) < .5 ? 0 : 1]]);
  }
  FLAGS.sort((a, b) => b[1] - a[1]);
  const SEEDS = []; for (let i = 0; i < 10400; i++) { const p = i < 9200 ? NIGHT.PLACES[i % 8] : null, a = noise(i, 11) * 6.283, r = 3 + 78 * noise(i, 12) ** 1.8 * (1 + .9 * noise(i % 8, 13)); SEEDS.push([p ? p.x + Math.cos(a) * r * 1.15 : -390 + 780 * noise(i, 14), p ? p.y + Math.sin(a) * r : -145 + 435 * noise(i, 15), noise(i, 16) * 6.283, p ? 1 - r / 130 : .3, p?.id]); }

  function lens(w, h, cam) {
    const s = Math.max(w / 1440, h / 810), mx = w / 2, my = h / 2;
    if (cam.above) return { s, to: (x, y) => [mx + (x - ABOVE.x) * ABOVE.k * s, my - (y - ABOVE.y) * ABOVE.k * s, ABOVE.k * s], from: (px, py) => [ABOVE.x + (px - mx) / ABOVE.k / s, ABOVE.y - (py - my) / ABOVE.k / s] };
    const C = Math.cos(DOWN), Z = Math.sin(DOWN), D = FAR * (cam.back ?? 1), f = LENS * s;
    return {
      s,
      to: (x, y, z = 0) => { const a = x - cam.x, b = y - cam.y + D * C, e = z - D * Z, deep = Math.max(20, b * C - e * Z), k = f / deep; return [mx + a * k, my - (b * Z + e * C) * k, k]; },
      from: (px, py) => { const u = (px - mx) / f, v = (my - py) / f, k = D * Z / Math.max(.05, Z - v * C); return [cam.x + u * k, cam.y - D * C + (C + v * Z) * k]; },
    };
  }

  /* Ground, roads, roofs and layers. on: a set of layer names. */
  function ground(c, w, h, d, L, o, part) {
    const { above } = o.cam, on = o.on, px = Math.max(d * .75, L.s), trace = (pts, z = 0) => { pts.forEach(([x, y], i) => { const [a, b] = L.to(x, y, z); if (i) c.lineTo(a, b); else c.moveTo(a, b); }); };
    const fill = (pts, ink, z) => { c.fillStyle = ink; c.beginPath(); trace(pts, z); c.closePath(); c.fill(); }, line = (ink, l, f) => { c.strokeStyle = ink; c.lineWidth = l * px; c.beginPath(); f(); c.stroke(); };
    const text = (t, x, y, size, ink, align = "left") => { c.font = `${Math.max(size * L.s, size * .8 * d)}px Tube, monospace`; c.textAlign = align; c.fillStyle = ink; c.fillText(t, x, y); };
    if (part === 0) {
      const night = c.createRadialGradient(w / 2, h / 2, h * .1, w / 2, h / 2, w * .62); night.addColorStop(0, above ? "#191a1e" : "#141515"); night.addColorStop(1, above ? "#0a0b0c" : "#070808"); c.fillStyle = night; c.fillRect(0, 0, w, h);
      for (const f of FIELDS) { fill(f, above ? "rgba(16,30,32,.45)" : "rgba(16,38,42,.62)"); }
      line(`rgba(150,170,170,${above ? .035 : .075})`, .8, () => { for (let x = -700; x <= 700; x += 20) trace([[x, -260], [x, 100], [x, 760]]); for (let y = -260; y <= 760; y += 20) trace([[-700, y], [700, y]]); });
      /* A little dirt, so that the dark is not flat. */
      c.fillStyle = "rgba(120,130,130,.05)"; for (let i = 0; i < 1500; i++) { const [x, y, k] = L.to(-640 + 1280 * noise(i, 21), -230 + 900 * noise(i, 22)); c.fillRect(x, y, (2 + 9 * noise(i, 23)) * k * .5, (1 + 2 * noise(i, 24)) * px); }

      const sides = (p, e) => { const l = [], r = []; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / q * e, (b[0] - a[0]) / q * e]; l.push([p[i][0] + n[0], p[i][1] + n[1]]); r.push([p[i][0] - n[0], p[i][1] - n[1]]); } return [l, r]; };
      const round = (p) => { let q = p; for (let k = 0; k < 3; k++) { const n = [q[0]]; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]]; n.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } n.push(q.at(-1)); q = n; } return q; };
      { const [l, r] = sides(round(STREAM), 6); fill([...l, ...r.reverse()], "rgba(20,48,56,.6)"); }
      const beds = ROADS.map((r) => sides(round(r.p), r.w)), teal = above ? "rgba(28,92,96,.9)" : "rgba(88,152,158,.9)";
      for (const [l, r] of beds) line(teal, 1.4, () => { trace(l); trace(r); });
      for (const [l, r] of beds) fill([...l.map((p, i) => [p[0] * .86 + r[i][0] * .14, p[1] * .86 + r[i][1] * .14]), ...r.map((p, i) => [p[0] * .86 + l[i][0] * .14, p[1] * .86 + l[i][1] * .14]).reverse()], above ? "#0c0f10" : "#111516");

      for (const p of PANELS) { fill(p, "#1b1b1c", 1); line("rgba(120,120,120,.28)", .8, () => { for (let i = 0; i <= 4; i++) { trace([[p[0][0], p[0][1] + i * 6], [p[1][0], p[1][1] + i * 6]], 1); } for (let i = 0; i <= 3; i++) trace([[p[0][0] + i * 4.33, p[0][1]], [p[0][0] + i * 4.33, p[3][1]]], 1); }); }
      for (const [p, z] of ROOFS) {
        if (!above) { fill(p.map(([x, y]) => [x + 5, y - 6]), "rgba(0,0,0,.55)"); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], [x, y] = L.to(...a, z), [x2, y2] = L.to(...b, z), [x3, y3] = L.to(...b), [x4, y4] = L.to(...a); c.fillStyle = "#0c0d0d"; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4); c.fill(); } }
        fill(p, above ? "rgba(18,58,60,.55)" : "#211c1d", above ? 0 : z); line(above ? "rgba(36,120,122,.8)" : "rgba(96,166,172,.95)", 1.5, () => { trace([...p, p[0]], above ? 0 : z); });
      }
      /* What makes each place itself. */
      const tint = above ? "rgba(70,120,120,.28)" : "rgba(120,170,172,.4)", dot = (x, y, r) => { const [a, b, k] = L.to(x, y); c.moveTo(a + r * k, b); c.ellipse(a, b, r * k, r * k * (above ? 1 : .64), 0, 0, 7); };
      line(tint, 1, () => {
        for (let i = 0; i < 48; i++) dot(-188 + (i % 8) * 11, 226 + Math.floor(i / 8) * 11, 3.6);
        for (const r of [10, 20, 31, 43]) dot(-241, 85, r);
        trace(Array.from({ length: 12 }, (_, i) => [320 + 6 * Math.sin(i * 1.7), -2 + i * 8])); trace(Array.from({ length: 12 }, (_, i) => [323 + 6 * Math.sin(i * 1.7), -2 + i * 8]));
        for (let i = 0; i < 40; i++) dot(238 + (i % 8) * 6, -122 + Math.floor(i / 8) * 7, 1.6);
        for (let i = 0; i < 9; i++) trace([[158, 206 + i * 5.5], [238, 206 + i * 5.5]], above ? 0 : 6);
        dot(-274, 22, 6); for (let i = 0; i < 9; i++) { const a = 30 + i * 9; trace([[a, -150], [a + 6, -190]]); }
      });

      if (on.has("wind")) line("rgba(222,222,222,.42)", 1.2, () => { for (let x = -480; x <= 520; x += 46) for (let y = -190; y <= 480; y += 46) { const quiet = Math.hypot(x - 60, y + 150) < 45, l = quiet ? 3 : parseInt(o.E.air("wall", "wind"), 10) * 2.4, a = [x + (y / 46 % 2) * 20, y]; trace([a, [a[0] + l * .3, a[1] - l]]); trace([[a[0] + l * .3 - l * .2, a[1] - l * .78], [a[0] + l * .3, a[1] - l], [a[0] + l * .3 + l * .14, a[1] - l * .72]]); } });
      return;
    }
    const hex = (x, y, r, z = 0, k = 1) => { for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3, [m, n] = L.to(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z); if (i) c.lineTo(m, n); else c.moveTo(m, n); } };

    if (part === 1) {
      if (o.view === "signal") {
        const quiet = o.bare ? [] : o.E.C.quiet ?? [], rows = [0, 1, 2, 3].map(() => new Path2D()); SEEDS.forEach(([x, y, a, k, id], i) => { if (quiet.includes(id) && i % 17) return; const [m, n] = L.to(x, y), l = 4.3 * L.s, p = rows[Math.max(0, Math.min(3, Math.floor(k * 4)))], u = [Math.cos(a) * l, Math.sin(a) * l]; p.moveTo(m + u[0], n + u[1]); p.lineTo(m, n); p.lineTo(m - u[1] * .8, n + u[0] * .8); });
        rows.forEach((p, i) => { c.strokeStyle = `rgba(226,228,232,${[.42, .52, .64, .8][i]})`; c.lineWidth = Math.max(.7, L.s); c.stroke(p); });
        for (const p of NIGHT.PLACES) { if (quiet.includes(p.id)) continue; const [x, y] = L.to(p.x, p.y), r = 19 * L.s, g = c.createRadialGradient(x, y, r * .1, x, y, r); g.addColorStop(0, "rgba(255,60,84,.95)"); g.addColorStop(.45, "rgba(214,14,46,.85)"); g.addColorStop(1, "rgba(150,0,20,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); line("rgba(255,110,130,.8)", 1.2, () => { for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; c.lineTo(x + Math.cos(a) * 9 * L.s, y + Math.sin(a) * 9 * L.s); } }); }
      }
      if (o.view === "flags") {
        const pen = new Path2D(), bars = new Path2D(); c.fillStyle = "rgba(204,198,48,.82)"; c.font = `${Math.max(8.4 * L.s, 7 * d)}px Tube, monospace`; c.textAlign = "left";
        for (const [x, y, kind, t] of FLAGS) {
          const [m, n, k] = L.to(x, y); if (m < -20 || n < -10 || m > w + 20 || n > h + 30) continue; const q = Math.max(.72, Math.min(1.12, k / (3.4 * L.s))) * L.s, r = 3.9 * q, b = n - 13 * q; bars.moveTo(m, n); bars.lineTo(m, b + r);
          if (kind === 0) { pen.moveTo(m, b - r * 1.25); pen.lineTo(m + r * 1.1, b + r * .8); pen.lineTo(m - r * 1.1, b + r * .8); pen.closePath(); } else if (kind === 1) { pen.moveTo(m + r, b); pen.arc(m, b, r, 0, 7); } else pen.rect(m - r * .95, b - r * .95, r * 1.9, r * 1.9);
          c.fillText(t, m + 2.5 * q, n + 1.5 * q);
        }
        c.strokeStyle = "rgba(190,190,120,.6)"; c.lineWidth = Math.max(.7, L.s); c.stroke(bars); c.strokeStyle = "rgba(226,218,60,.95)"; c.lineWidth = Math.max(.8, 1.15 * L.s); c.stroke(pen);
      }
      return;
    }
    if (on.has("hives") && !above) COMBS.forEach(([x, y], g) => {
      const away = o.E.group === g && o.E.stage !== "home"; for (const [k, l, a] of [[1.35, 3.4, .95], [.92, 1.2, .8], [.62, 1.2, .55]]) line(`rgba(${away ? "120,116,60" : "226,205,46"},${a})`, l, () => hex(x, y, 5, 9, k)); const [m, n] = L.to(x, y, 9); if (on.has("places")) text(String(g), m, n + 4 * L.s, 13, away ? "#99966a" : "#fbf8b4", "center");
    });

    if (o.E.group !== null && on.has("dance")) {
      const D = o.E.dance(), a = (NIGHT.SUN + D.angle) * Math.PI / 180, s = NIGHT.SUN * Math.PI / 180, to = (q, r) => [Math.sin(q) * r, Math.cos(q) * r]; c.setLineDash([7 * px, 6 * px]); line("rgba(174,252,255,.8)", 1.4, () => trace([[0, 0], to(a, 150), to(a, 340), to(a, 420)])); line("rgba(240,240,240,.35)", 1.2, () => trace([[0, 0], to(s, 150), to(s, 420)])); c.setLineDash([]);
      line("rgba(174,252,255,.8)", 1.4, () => { for (let r = 100; r <= 400; r += 100) { const [x, y] = to(a, r), n = [Math.cos(a) * 5, -Math.sin(a) * 5]; trace([[x - n[0], y - n[1]], [x + n[0], y + n[1]]]); } }); for (let r = 100; r <= 400; r += 100) { const [m, n] = L.to(...to(a, r + 6)); text(`${r / 100} s`, m + 5 * px, n - 5 * px, 13, "#aefcff"); }
      const [m, n] = L.to(...to(s, 120)); text("to the sun", m, n - 5 * px, 13, "rgba(240,240,240,.6)");
    }

    /* Places: a hexagon, a name, and one line for every layer that is on. */
    for (const p of NIGHT.PLACES) {
      const [x, y, k] = L.to(p.x, p.y), own = o.place === p.id; if (o.bare && !own) { if (!above) line("rgba(214,198,60,.75)", 1.8, () => hex(p.x, p.y, 7)); continue; }
      if (!above) { line(`rgba(226,205,46,${own ? 1 : .7})`, own ? 3.4 : 1.8, () => hex(p.x, p.y, own ? 8 : 7)); if (own) line("rgba(250,247,168,.95)", 1.6, () => { hex(p.x, p.y, 5.6); hex(p.x, p.y, 3.9); }); }
      if (above && own) line("rgba(255,255,255,.95)", 1.6, () => { c.arc(x, y, 26 * L.s, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * 26 * L.s, y + b * 26 * L.s); c.lineTo(x + a * 34 * L.s, y + b * 34 * L.s); } });
      if (!on.has("places")) continue;
      const rows = [[p.name, own ? "#ffffff" : "#c9c9c9"], ...[["wind", "wind"], ["bloom", p.crop], ["cold", "air"], ["light", "light"]].filter(([l]) => on.has(l)).map(([l, n]) => [`${n}: ${o.E.air(p.id, l)}`, own ? "#d8fbfd" : "#8fb6b8"])];
      c.font = `${Math.max(15 * L.s, 12.5 * d)}px Tube, monospace`; const line0 = Math.max(14 * L.s, 12 * d), wide = Math.max(...rows.map(([t]) => c.measureText(t).width)), top = y + (above ? 30 * L.s : 7 * k * .64 + 6 * px);
      c.fillStyle = "rgba(6,7,7,.72)"; c.fillRect(x - wide / 2 - 4 * px, top, wide + 8 * px, line0 * rows.length + 4 * px); rows.forEach(([t, ink], i) => text(t, x, top + line0 * (i + .85), 15, ink, "center"));
    }
    if (o.E.place) { const p = NIGHT.place(o.E.place); bees(c, L, px, () => [p.x, p.y], 12); }
  }
  /* Twenty-five small lights around a point. */
  function bees(c, L, px, at, spread) { c.fillStyle = "#aefcff"; for (let i = 0; i < 25; i++) { const [x, y] = at(i), a = i * 2.4, r = spread * Math.sqrt((i + .5) / 25), [m, n, k] = L.to(x + Math.cos(a) * r, y + Math.sin(a) * r, 2), q = Math.max(1.6 * px, Math.min(3.4 * px, k * .5)); c.fillRect(m - q / 2, n - q / 2, q, q); } }

  /* The marks of the screen itself: a wide ring in four pieces, a small one, two rulers. */
  function marks(c, w, h, d, cam, small) {
    const s = small ? h / 810 : Math.max(w / 1440, h / 810), px = Math.max(d * .75, s), x = w / 2, y = h / 2, R = Math.min(345 * s, w * .47), pen = (a, l) => { c.strokeStyle = `rgba(222,222,222,${a})`; c.lineWidth = l * px; }, arc = (r, a, b) => { c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); c.arc(x, y, r, a, b); }, go = (f) => { c.beginPath(); f(); c.stroke(); };
    pen(.62, 1.2); go(() => { arc(R, -2.617, -.524); arc(R, .524, 2.617); }); pen(.34, 1); go(() => { c.moveTo(x, y - R); c.lineTo(x, y + R); arc(92 * s, 0, 3.1416); c.moveTo(x - 92 * s, y); c.lineTo(x - 84 * s, y); }); c.setLineDash([3 * px, 4 * px]); go(() => { arc(92 * s, 3.1416, 6.283); arc(69 * s, 0, 6.283); }); c.setLineDash([]);
    pen(.9, 1.4); go(() => { for (const b of [y - R, y + R]) { c.moveTo(x + 3 * px, b); c.arc(x, b, 3 * px, 0, 7); } }); c.fillStyle = "rgba(230,230,230,.8)"; for (const [a, b] of [[-2.36, 1], [-.785, -1], [.785, -1], [2.36, 1]]) { const m = x + R * Math.cos(a), n = y + R * Math.sin(a); c.fillRect(m - px, n - 4 * px, 2 * px, 8 * px); c.fillRect(m - (b > 0 ? 12 * px : 0), n - px / 2, 12 * px, px); }
    for (const q of [-1, 1]) for (const [a, b] of [[0, -6], [0, 6], [-6, 0], [6, 0]]) { c.globalAlpha = .5; c.beginPath(); c.arc(x + q * 400 * s + a * px, y + b * px, 2 * px, 0, 7); c.fill(); c.globalAlpha = 1; }
    if (small) return;
    const T = (v) => v * h / 810, say = (t, a, b, align) => { c.font = `${Math.max(15 * s, 12 * d)}px Tube, monospace`; c.textAlign = align; c.fillStyle = "#e8e8e8"; c.fillText(t, a, b); }, at = (v) => String(Math.round(v * 10) / 10);
    pen(.72, 1.2); go(() => { c.moveTo(16 * px, T(236)); c.lineTo(16 * px, T(574)); c.moveTo(w - 34 * px, T(202)); c.lineTo(w - 34 * px, T(608)); }); go(() => { for (const [a, b] of [[16 * px, T(233)], [16 * px, T(577)], [w - 34 * px, T(199)], [w - 34 * px, T(611)]]) { c.moveTo(a + 3 * px, b); c.arc(a, b, 3 * px, 0, 7); } });
    pen(.95, 2); go(() => { for (const [a, b] of [[248, 308], [377, 442], [510, 560]]) { c.moveTo(32 * px, T(a)); c.lineTo(32 * px, T(b)); } }); pen(.5, 1); go(() => { for (let i = 0; i <= 44; i++) { const b = T(248 + i * 7.1); c.moveTo(44 * px, b); c.lineTo((i % 8 ? 50 : 59) * px, b); } for (let i = 0; i <= 36; i++) { const b = T(218 + i * 10.6); c.moveTo(w - (i % 6 ? 16 : 24) * px, b); c.lineTo(w - 10 * px, b); } });
    pen(.35, 1); go(() => { c.moveTo(127 * px, T(233)); c.lineTo(97 * px, T(233)); c.lineTo(97 * px, T(577)); c.lineTo(127 * px, T(577)); }); c.fillStyle = "#fff"; c.beginPath(); c.arc(97 * px, h / 2, 2.6 * px, 0, 7); c.fill();
    say(at(cam.y + 172), 27 * px, T(238), "left"); say(at(cam.y - 172), 27 * px, T(582), "left"); say(at(cam.y), 90 * px, T(398), "right"); say(at(cam.x), w - 12 * px, T(184), "right"); say(at(cam.x - 104), w - 12 * px, T(635), "right");
  }

  const back = typeof document === "undefined" ? null : document.createElement("canvas"); let kept = "", making = "";
  const draw = (canvas, o) => { let i = 0; do i = turn(canvas, o, i); while (i); };
  /* The ground in three turns: land and roads, flags or clouds, names and marks. The last one puts it on the screen and says 0. */
  function turn(canvas, o, part) {
    const g = HUM.fit(canvas); if (!g) return 0;
    const { c, w, h, d } = g, L = lens(w, h, o.cam), key = [w, h, o.view, o.cam.x, o.cam.y, o.cam.back, o.cam.above, o.place, o.bare, [...o.on].sort(), o.E.number, o.E.stage, o.E.group].join();
    if (part && (back.width !== w || back.height !== h)) return 0;
    if (part || key !== kept) { if (part === 0) { kept = ""; making = key; back.width = w; back.height = h; } const b = back.getContext("2d", { willReadFrequently: true }); ground(b, w, h, d, L, o, part); if (part < 2) { b.getImageData(0, 0, 1, 1); return part + 1; } kept = making; b.fillStyle = "rgba(0,0,0,.13)"; for (let y = 0; y < h; y += 3) b.fillRect(0, y, w, 1); marks(b, w, h, d, o.cam.above ? ABOVE : o.cam, w / d < 700); }
    c.drawImage(back, 0, 0);
    /* The way home: from the place to the roof of the group, a loose string of lights. */
    if (o.flight != null) { const p = NIGHT.place(o.E.place), q = COMBS[o.E.C.group]; bees(c, L, Math.max(d, L.s), (i) => { const k = Math.max(0, Math.min(1, o.flight * 1.5 - i * .02)), s = k * k * (3 - 2 * k), b = Math.sin(s * Math.PI) * (12 + 8 * Math.sin(i * 1.9)); return [p.x + (q[0] - p.x) * s + b, p.y + (q[1] - p.y) * s + b * .6]; }, 7); }
    return 0;
  }
  /* The place under a point of the canvas (css px), or null. */
  function hit(canvas, x, y, cam, reach = 44) {
    const r = canvas.getBoundingClientRect(), L = lens(r.width, r.height, cam); let best = null, far = reach;
    for (const p of NIGHT.PLACES) { const [a, b] = L.to(p.x, p.y), e = Math.min(Math.hypot(a - x, b - y), Math.hypot(a - x, b + 22 - y)); if (e < far) { far = e; best = p.id; } }
    return best;
  }
  const from = (canvas, x, y, cam) => { const r = canvas.getBoundingClientRect(); return lens(r.width, r.height, cam).from(x, y); };
  return { draw, turn, hit, from, lens, LENS };
})();
