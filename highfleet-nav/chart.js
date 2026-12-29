// The glass of DUNEGLASS: the chart, the rings, the ship and everything the visitor draws on it. Our own map, drawn by code.
"use strict";
(function (root) {
  const M = root.Metal, L = root.Letters, S = root.Search, TAU = Math.PI * 2, R = Math.PI / 180;
  const WHITE = "#e2e2da", CYAN = "#6fb9c4", YELLOW = "#d2cf55", RED = "#d9695f", INK = "#f1e9cf";
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = (v) => `rgb(${v.map(Math.round).join()})`;
  // Light of the day on the glass. 06 h and 11 h are measured on the frames; the rest is ours.
  const DAY = [[0, [58, 67, 80]], [5, [84, 90, 98]], [6.3, [104, 112, 116]], [9, [104, 122, 126]], [11, [106, 129, 131]], [16, [110, 126, 126]], [19, [112, 104, 106]], [21, [70, 76, 90]], [24, [58, 67, 80]]];
  function daylight(t) { const h = t / 60 % 24, i = DAY.findIndex(([k]) => k > h), [a, x] = DAY[i - 1], [b, y] = DAY[i]; return mix(x, y, (h - a) / (b - a)); }

  // Small pictures in points, one letter for each colour.
  const DOTS = { o: "#c98f3c", b: "#4a3a20", w: "#ece4cc", g: "#8b8f7c", r: "#b1512c", k: "#1d1a14", s: "#d8b877" };
  const PICTURES = {
    truck: ["..............w.w.......", "..............www.......", ".............wwwww......", "...........wwwwwk.......", "...........w...w........", "....oooooooooooooo......", "....obbbbbbbbbbbbo.rrrr.", "....obbbbbbbbbbbbo.rwwrr", "....obbbbbbbbbbbbo.rwwrr", "....oooooooooooooorrrrrr", "...kkkkkkkkkkkkkkkkkkkkk", ".....kkk.........kkk....", "....kkgkk.......kkgkk...", "sssssskssssssssssskssss."],
    cart: ["........kkkkkkkkkkk.....", ".......kkkkkkkkkkkkk....", ".......kbbbbbbbbbbbk....", ".......kwkwwkwkwwkwk....", "..bb...kkkkkkkkkkkkk....", "..bb...bb.........bb....", ".rrrr..bb.........bb....", ".rrrr.oooooooooooooooo..", ".rrrroooooooooooooooooo.", "..kk....kkk.....kkk.....", "..kk...k.g.k...k.g.k....", "..kk....kkk.....kkk.....", "ssssssssssssssssssssssss"],
    bicycle: ["..............kk........", ".....kkk.......k........", ".......rrrrrrrrr...bb...", "......r.r.....r.r..bb...", ".kkkkr...r...r..kkrrrr..", "k...kr....r.r...k.rrrr..", "k.g.k......r.....grrrr..", "k...k......k....k..kk...", ".kkk.............kkkk...", "...................kk...", "ssssssssssssssssssssssss"],
    motorbike: ["...bb...................", "...bb..........kk.......", "..rrrr..........k.......", ".rrrrrr..kkk..gggg......", ".r.rr.r.kkkkkggggggk....", "...rr....ggbbbbgg.kk....", "...kk..kkkbbgbbbkk.kkk..", "...kk.k.g.kbbbbk..k.g.k.", "...kk..kkk........kkk...", "ssssssssssssssssssssssss"],
  };
  function picture(c, name, x, y, u) { PICTURES[name].forEach((row, j) => { for (let i = 0; i < row.length; i++) if (DOTS[row[i]]) { c.fillStyle = DOTS[row[i]]; c.fillRect(x + i * u, y + j * u, u + .3, u + .3); } }); }

  const ICONS = {
    drop: (c) => { c.moveTo(0, -7); c.bezierCurveTo(8, 2, 5, 7, 0, 7); c.bezierCurveTo(-5, 7, -8, 2, 0, -7); }, bed: (c) => { c.moveTo(-7, -4); c.lineTo(-7, 6); c.moveTo(-7, 2); c.lineTo(7, 2); c.lineTo(7, 6); c.moveTo(-3, -1); c.lineTo(3, -1); },
    horn: (c) => { c.moveTo(-7, -2); c.lineTo(0, -2); c.lineTo(6, -7); c.lineTo(6, 7); c.lineTo(0, 2); c.lineTo(-7, 2); c.closePath(); }, tool: (c) => { c.moveTo(-6, 6); c.lineTo(2, -2); c.moveTo(6, -6); c.lineTo(2, -2); c.moveTo(-1, -6); c.lineTo(6, 1); }, mast: (c) => { c.moveTo(0, -7); c.lineTo(0, 7); c.moveTo(-5, -4); c.lineTo(5, -4); c.moveTo(-5, 7); c.lineTo(5, 7); },
  };

  function create(el) {
    const c = el.getContext("2d"), under = document.createElement("canvas"), uc = under.getContext("2d");
    const v = { x: 0, y: 0, z: 1, ax: 935, ay: 513, ui: 1, floor: 918, x0: 180, y0: 0, w: 1420, h: 1080, s: 1, narrow: false }; let key = "", relief = null, lines = null, smear = null;
    const X = (p) => (p.x - v.x) * v.z + v.ax, Y = (p) => (p.y - v.y) * v.z + v.ay, at = (px, py) => ({ x: (px - v.ax) / v.z + v.x, y: (py - v.ay) / v.z + v.y });
    function resize(box, s) { Object.assign(v, box); v.s = s; for (const k of [el, under]) { k.width = Math.round(v.w * s); k.height = Math.round(v.h * s); } key = ""; lines = null; }
    const base = (k) => k.setTransform(v.s, 0, 0, v.s, -v.x0 * v.s, -v.y0 * v.s);

    // Letters of the glass: square, with a red and a blue shadow, as an old tube shows them.
    function glass(k, s, x, y, o = {}) {
      const f = { h: (o.h ?? 16) * v.ui, wide: .74, gap: .2, bold: .15, align: o.align }; k.save(); const a = k.globalAlpha;
      k.globalAlpha = a * .28; L.text(k, s, x - 1.6, y, { ...f, color: "#ff8a70" }); L.text(k, s, x + 1.6, y, { ...f, color: "#8ab4ff" }); k.globalAlpha = a; L.text(k, s, x, y, { ...f, color: o.color ?? WHITE }); k.restore();
    }
    const wide = (s, h = 16) => L.measure(s, { h: h * v.ui, wide: .74, gap: .2, bold: .15 });
    const stroke = (k, w, color, path) => { k.lineWidth = w; k.strokeStyle = color; k.beginPath(); path(); k.stroke(); };
    const halo = (k, w, color, path) => { k.save(); k.globalAlpha *= .22; stroke(k, w * 4, color, path); k.restore(); stroke(k, w, color, path); };

    /* ---- what moves only with the view ---- */
    function ground(t, near) {
      const k = uc, day = daylight(t); base(k); const { x0, y0, w, h } = v; k.fillStyle = rgb(day); k.fillRect(x0, y0, w, h);
      smear ??= (() => { const f = M.clouds(256, 3, 5, 4), a = document.createElement("canvas"); a.width = a.height = 256; const q = a.getContext("2d"), d = q.createImageData(256, 256); for (let i = 0; i < f.length; i++) { const u = f[i] - .5; d.data.set(u > 0 ? [235, 240, 240, u * 150] : [20, 24, 34, -u * 190], i * 4); } q.putImageData(d, 0, 0); return a; })();
      k.drawImage(smear, x0, y0, w, h);
      if (near > 0) land(k, near);
      const gap = 125 * v.z * (v.z > 2.5 ? .25 : 1); k.save(); k.globalAlpha = .16; stroke(k, 1.4, "#26303a", () => { for (let x = v.ax - v.x * v.z % gap - Math.ceil((v.ax - x0) / gap) * gap; x < x0 + w; x += gap) { k.moveTo(x, y0); k.lineTo(x, y0 + h); } for (let y = v.ay - v.y * v.z % gap - Math.ceil((v.ay - y0) / gap) * gap; y < y0 + h; y += gap) { k.moveTo(x0, y); k.lineTo(x0 + w, y); } }); k.restore();
      // Things on the ground that a caller can describe.
      k.save(); k.globalAlpha = .5; for (const s of S.SIGHTS) sight(k, s); k.restore();
      for (const [a, b] of S.ROADS) { const p = S.PLACES[a], q = S.PLACES[b]; k.save(); k.globalAlpha = .42; stroke(k, 1.5, "#d9dcd8", () => { k.moveTo(X(p), Y(p)); k.lineTo(X(q), Y(q)); }); k.restore(); }
      for (const p of S.PLACES) place(k, p);
      if (!v.narrow) { // The lamp of the cabin on the glass.
        for (const [x, y, rx, ry, col] of [[843, 118, 20, 84, "255,176,120"], [843, 78, 9, 44, "255,226,196"], [836, 268, 14, 56, "235,226,214"]]) { k.save(); k.translate(x, y); k.scale(rx / ry, 1); const g = k.createRadialGradient(0, 0, 0, 0, 0, ry); g.addColorStop(0, `rgba(${col},.62)`); g.addColorStop(.5, `rgba(${col},.3)`); g.addColorStop(1, `rgba(${col},0)`); k.fillStyle = g; k.fillRect(-ry, -ry, ry * 2, ry * 2); k.restore(); }
      }
      lines ??= (() => { const a = document.createElement("canvas"); a.width = 2; a.height = Math.max(3, Math.round(3.2 * v.s)); const q = a.getContext("2d"); q.fillStyle = "rgba(10,16,26,.13)"; q.fillRect(0, 0, 2, Math.max(1, Math.round(a.height * .45))); return k.createPattern(a, "repeat"); })();
      k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = lines; k.fillRect(0, 0, under.width, under.height); base(k);
      k.save(); k.globalAlpha = .4; k.fillStyle = "#c65a50"; for (let x = x0 + 14; x < x0 + w; x += 38) k.fillRect(x, v.ay + 26, 4, 3); k.restore();
      const g = k.createRadialGradient(v.ax, v.ay, h * .3, v.ax, v.ay, Math.max(w, h) * .72); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(8,12,18,.42)"); k.fillStyle = g; k.fillRect(x0, y0, w, h);
    }
    function land(k, near) { // the salt from above, inside the ring of the lookout
      relief ??= (() => { const n = 256, f = M.clouds(n, 16, 14, 5), g = M.clouds(n, 5, 11, 4), a = document.createElement("canvas"); a.width = a.height = n; const q = a.getContext("2d"), d = q.createImageData(n, n), H = (x, y) => { const i = (y & 255) * n + (x & 255); return f[i] * 1.2 + Math.abs(g[i] - .5) * .5 + g[i] * .8; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const e = (H(x - 1, y - 1) - H(x + 1, y + 1)) * 1.5, u = 140 + e * 120 + (g[y * n + x] - .5) * 130; d.data.set([u * 1.02, u * .96, u * .9, 255], (y * n + x) * 4); } q.putImageData(d, 0, 0); return a; })();
      const r = S.SIGHT * v.z * 1.02, x = X(v.ship), y = Y(v.ship), n = Math.min(1100, Math.ceil(r * 2 * v.s)), a = document.createElement("canvas"); a.width = a.height = n; const q = a.getContext("2d"), px = n / (r * 2), pat = q.createPattern(relief, "repeat"), u = v.z / 4 * px;
      pat.setTransform(new DOMMatrix([u, 0, 0, u, n / 2 - v.ship.x * v.z * px, n / 2 - v.ship.y * v.z * px])); q.fillStyle = pat; q.fillRect(0, 0, n, n); q.globalCompositeOperation = "destination-in"; const g = q.createRadialGradient(n / 2, n / 2, n * .3, n / 2, n / 2, n * .5); g.addColorStop(0, "#000"); g.addColorStop(.55, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = g; q.fillRect(0, 0, n, n);
      k.save(); k.globalAlpha = near * .9; k.drawImage(a, x - r, y - r, r * 2, r * 2); k.restore();
    }
    function sight(k, s) {
      const x = X(s), y = Y(s), z = Math.min(3, Math.max(1, v.z)) * 1.1; k.save(); k.translate(x, y);
      if (s.kind === "ferry") { k.scale(z, z); stroke(k, 1.6, WHITE, () => { k.moveTo(-15, 0); k.lineTo(15, 0); k.lineTo(10, 7); k.lineTo(-11, 7); k.closePath(); k.rect(-8, -6, 14, 6); k.moveTo(1, -6); k.lineTo(1, -12); }); }
      if (s.kind === "hills") { k.scale(z, z); stroke(k, 1.4, WHITE, () => { for (const [i, r] of [[-12, 10], [-12, 6], [12, 10], [12, 6]]) { k.moveTo(i + r, 0); k.ellipse(i, 0, r, r * .85, 0, 0, TAU); } }); }
      if (s.kind === "lake") { k.setLineDash([5, 4]); stroke(k, 1.6, WHITE, () => { k.ellipse(0, 0, 34 * v.z, 25 * v.z, .2, 0, TAU); }); k.setLineDash([]); }
      if (s.kind === "poles") { const dx = X(s.to) - x, dy = Y(s.to) - y, n = 11, d = Math.hypot(dx, dy); stroke(k, 1.4, WHITE, () => { for (let i = 0; i <= n; i++) { const px = dx * i / n, py = dy * i / n; k.moveTo(px - dy / d * 5, py + dx / d * 5); k.lineTo(px + dy / d * 5, py - dx / d * 5); } }); }
      k.restore(); glass(k, s.name, x, y + (s.kind === "lake" ? -6 : 13 * z), { h: 10, align: "middle" });
    }
    function place(k, p) {
      const x = X(p), y = Y(p); if (x < v.x0 - 90 || x > v.x0 + v.w + 90 || y < v.y0 - 60 || y > v.y0 + v.h + 40) return; const u = v.ui, w = wide(p.name), full = w + 34 * u, near = v.ship && S.dist(v.ship, p) < 62; k.save(); k.globalAlpha = near ? 1 : .66;
      stroke(k, 2, WHITE, () => k.arc(x, y, 3.4, 0, TAU)); glass(k, p.name, x - full / 2, y + 14 * u); k.translate(x - full / 2 + w + 20 * u, y + 22 * u); k.scale(u, u); k.lineJoin = "round"; stroke(k, 2, WHITE, () => { k.rect(-12, -12, 24, 24); }); stroke(k, 2.2, WHITE, () => ICONS[p.icon](k)); k.restore();
    }

    /* ---- what lives ---- */
    const arc = (k, p, r) => { k.moveTo(X(p) + r, Y(p)); k.arc(X(p), Y(p), r, 0, TAU); };
    const cross = (k, p, r) => { const x = X(p), y = Y(p); k.moveTo(x - r, y - r); k.lineTo(x + r, y + r); k.moveTo(x + r, y - r); k.lineTo(x - r, y + r); };
    function pencil(k, l, ghost) {
      const e = S.ahead(l, l.brg, l.long), far = S.ahead(l, l.brg, 900), color = ghost ? INK : l.of >= 0 ? INK : RED; k.save(); k.globalAlpha = .4; k.setLineDash([3, 7]); stroke(k, 1.4, color, () => { k.moveTo(X(e), Y(e)); k.lineTo(X(far), Y(far)); }); k.restore();
      halo(k, 2, color, () => { k.moveTo(X(l), Y(l)); k.lineTo(X(e), Y(e)); }); return e;
    }
    function draw(G, ui) {
      v.ship = G.ship; const near = M.step(1.5, 3.2, v.z), now = [v.x, v.y, v.z, v.ax, v.ay, v.ui, Math.floor(G.t / 12), near ? G.ship.x.toFixed(1) + G.ship.y.toFixed(1) : Math.round(G.ship.x / 9) + "," + Math.round(G.ship.y / 9)].join();
      if (now !== key) { key = now; ground(G.t, near); } c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(under, 0, 0); base(c); c.lineCap = "round"; const u = v.ui, sx = X(G.ship), sy = Y(G.ship);
      if (!G.filter) snow(c, ui.snow ?? .62);
      /* rings */
      halo(c, 2, CYAN, () => arc(c, G.ship, S.FULL * G.fuel / 100 / 2.4 * v.z)); halo(c, 2, YELLOW, () => arc(c, G.ship, S.SIGHT * v.z));
      if (G.radar.open && G.radar.on) { const far = G.radar.sector ? 140 : 90; c.save(); c.globalAlpha = .55; stroke(c, 1.3, "#d99a4a", () => { arc(c, G.ship, far * v.z); arc(c, G.ship, far * v.z / 2); for (let a = 0; a < 360; a += 30) { const p = S.ahead(G.ship, a, far); c.moveTo(sx, sy); c.lineTo(X(p), Y(p)); } }); c.restore(); for (const e of G.radar.echoes) { const p = S.ahead(G.ship, e.b, e.k); c.save(); c.globalAlpha = Math.max(.15, 1 - (G.real - e.at) / 7); halo(c, 3, "#ffb050", () => { const a = S.ahead(p, e.b + 90, 5 / Math.sqrt(v.z)), b = S.ahead(p, e.b - 90, 5 / Math.sqrt(v.z)); c.moveTo(X(a), Y(a)); c.lineTo(X(b), Y(b)); }); c.restore(); } }
      /* the drawing of the visitor */
      for (const k of G.circles) { halo(c, 1.8, INK, () => arc(c, k, k.r * v.z)); glass(c, Math.round(k.r) + " KM", X(k), Y(k) - k.r * v.z - 18 * u, { h: 12, align: "middle", color: INK }); }
      G.lines.forEach((l) => { const e = pencil(c, l), m = S.ahead(l, l.brg, Math.min(l.long, 260) * .72); label(l.of >= 0 ? S.three(l.brg) : S.three(l.brg) + "?", X(m), Y(m), l.brg); });
      G.marks.forEach((m) => { if (G.seen && S.dist(m, G.person) < 20) return; halo(c, 2.6, WHITE, () => cross(c, m, 8 * u)); const h = (G.t - m.t) / 60; glass(c, h < .1 ? "X" : h.toFixed(1) + " HR", X(m), Y(m) + 14 * u, { h: 13, align: "middle" }); });
      G.kept.forEach((k, i) => envelope(c, X(k), Y(k), i === G.slip));
      if (ui.tool) tool(G, ui);
      /* course */
      if (G.course) { halo(c, 2.2, WHITE, () => { c.moveTo(sx, sy); c.lineTo(X(G.course), Y(G.course)); arc(c, G.course, 5); }); }
      if (G.seen && !G.aboard) { const p = G.person, r = 13 + 3 * Math.sin(ui.beat); halo(c, 2.6, "#ffe08a", () => arc(c, p, r * u)); if (v.z > 2.4) picture(c, p.thing, X(p) - 12 * 2 * u, Y(p) - 14 * 2 * u, 2 * u); glass(c, p.name, X(p) - 30 * u, Y(p) - 8 * u, { align: "right", color: "#ffe08a" }); }
      for (const g of G.gliders) if (g.out) { const to = g.back ? G.ship : g.to; c.save(); c.translate(X(g), Y(g)); c.rotate(S.bearing(g, to) * R); c.scale(u, u); halo(c, 2.2, YELLOW, () => { c.moveTo(0, -10); c.lineTo(0, 9); c.moveTo(-13, -1); c.lineTo(0, -4); c.lineTo(13, -1); c.moveTo(-5, 9); c.lineTo(5, 9); }); c.restore(); }
      if (G.flare) { const tint = ["255,240,200", "130,240,150", "255,184,90"][G.flare.colour], k = Math.min(1, (G.real - G.flare.at) / 5), x = X(G.flare), y = Y(G.flare) - 90 * Math.min(1, k * 4), g = c.createRadialGradient(x, y, 0, x, y, 150); g.addColorStop(0, `rgba(255,252,230,${.95 * (1 - k)})`); g.addColorStop(.2, `rgba(${tint},${.5 * (1 - k)})`); g.addColorStop(1, `rgba(${tint},0)`); c.fillStyle = g; c.fillRect(x - 150, y - 150, 300, 300); }
      /* the ship */
      stroke(c, 1.6, YELLOW, () => arc(c, G.ship, 19 * u)); const moving = ui.speed > 0; halo(c, 4 * u, WHITE, () => arc(c, G.ship, 8 * u)); if (!moving) { c.fillStyle = "#fff"; c.beginPath(); c.arc(sx, sy, 7 * u, 0, TAU); c.fill(); }
      if (!G.aboard) { const bx = sx + 32 * u, by = sy - 143 * u; halo(c, 2, WHITE, () => { c.moveTo(sx + 24 * u, sy - 32 * u); c.lineTo(sx + 74 * u, sy - 98 * u); }); glass(c, `TANKS ${Math.round(G.fuel)}%`, bx, by); if (moving) glass(c, `SPEED ${ui.speed}`, bx, by + 23 * u); else { glass(c, "AT REST", bx, by + 23 * u, { color: YELLOW }); const x = bx + wide("AT REST") + 10 * u; stroke(c, 2, WHITE, () => c.rect(x, by + 23 * u, 44 * u, 15 * u)); c.fillStyle = WHITE; c.fillRect(x + 3, by + 26 * u, (44 * u - 6) * (G.t % 30) / 30, 9 * u); } }
      if (!v.narrow) { glass(c, "TODAY:", 1388, 249, { h: 13 }); glass(c, "WIND", 1388, 279, { h: 13 }); glass(c, "240 14", 1528, 279, { h: 13, align: "right" }); glass(c, "HAZE", 1388, 294, { h: 13 }); glass(c, "LOW", 1528, 294, { h: 13, align: "right" }); }
      if (ui.cursor) { const x = X(ui.cursor), y = Y(ui.cursor); halo(c, 1.6, "#fff", () => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * 6, y + b * 6); c.lineTo(x + a * 18, y + b * 18); } }); if (!ui.tool) glass(c, `${Math.round(S.dist(G.ship, ui.cursor))} KM`, x + 22 * u, y + 8 * u, { h: 12 }); }
      if (G.slip >= 0 && !G.aboard) slip(G);
      if (ui.page) page(ui.page); if (G.aboard) end(ui.report, G);
      if (G.held) { big(ui.middle, 40, "TIME HELD", 40); glass(c, "SPACE LETS IT RUN", ui.middle, 96 * (v.narrow ? .8 : 1), { h: 10, align: "middle" }); }
    }
    function label(s, x, y, brg) { const u = v.ui, side = S.ahead({ x, y }, brg + 90, 17 * u); c.save(); glass(c, s, side.x, side.y - 7 * u, { h: 13, align: "middle", color: INK }); c.restore(); }
    function envelope(k, x, y, open) { const u = v.ui; k.save(); k.translate(x - 27 * u, y - 13 * u); k.scale(u, u); k.fillStyle = open ? "#ffe08a" : "#e2e2da"; k.fillRect(-10, -7, 20, 14); k.strokeStyle = "#46525a"; k.lineWidth = 2; k.beginPath(); k.moveTo(-9, -6); k.lineTo(0, 2); k.lineTo(9, -6); k.stroke(); k.restore(); k.fillStyle = INK; k.beginPath(); k.arc(x, y, 3 * u, 0, TAU); k.fill(); }
    function tool(G, ui) {
      const t = ui.tool, a = t.from, b = t.to, u = v.ui; if (!a || !b) return;
      if (t.kind === "ruler") { const l = { x: a.x, y: a.y, brg: S.bearing(a, b), long: S.dist(a, b), of: -1 }; pencil(c, l, true); c.save(); c.translate(X(a), Y(a)); c.rotate(l.brg * R); c.globalAlpha = .5; stroke(c, 1.2, INK, () => { for (let i = 1; i * 10 <= l.long; i++) { c.moveTo(0, -i * 10 * v.z); c.lineTo(i % 5 ? 5 : 10, -i * 10 * v.z); } }); c.restore(); say(X(b), Y(b), `${S.three(l.brg)}  ${Math.round(l.long)} KM`); }
      if (t.kind === "compass") { const r = S.dist(a, b); halo(c, 1.8, INK, () => { arc(c, a, r * v.z); c.moveTo(X(a), Y(a)); c.lineTo(X(b), Y(b)); }); say(X(b), Y(b), `${Math.round(r)} KM  ${S.three(S.bearing(a, b))}`); }
      if (t.kind === "pencil") { halo(c, 2.4, INK, () => cross(c, b, 9 * u)); } if (t.kind === "eraser") { c.save(); c.translate(X(b), Y(b)); c.rotate(-.5); c.fillStyle = "#b5714a"; c.fillRect(-13 * u, -8 * u, 26 * u, 16 * u); c.fillStyle = "#e2e2da"; c.fillRect(-13 * u, -8 * u, 9 * u, 16 * u); c.restore(); }
      function say(x, y, s) { const w = wide(s, 14) + 14 * u, px = Math.min(v.x0 + v.w - w - 6, Math.max(v.x0 + 6, x + 14 * u)), py = Math.max(v.y0 + 6, y - 34 * u); c.fillStyle = "rgba(24,28,30,.72)"; c.fillRect(px, py, w, 25 * u); glass(c, s, px + 7 * u, py + 6 * u, { h: 14, color: INK }); }
    }
    // Bands of disturbance; the key HUM takes them away.
    function snow(k, where) { const y0 = v.y0 + v.h * where, { x0, w } = v; let n = 11; const r = () => (n = n * 16807 % 2147483647) / 2147483647; k.save(); for (const [dy, a, len] of [[0, .55, 16], [7, .35, 22], [36, .5, 20], [42, .25, 9]]) { k.fillStyle = `rgba(226,232,248,${a})`; for (let x = x0; x < x0 + w; x += len * (.7 + r() * 1.5)) k.fillRect(x, y0 + dy + (r() < .3 ? 3 : 0), len * r() * .9, 2.4); } k.restore(); }
    // Large letters on the glass, in the style of the plates.
    function big(x, y, s, h, color = "#a9ccd8") { const u = v.narrow ? .8 : 1; c.save(); const f = { h: h * u, wide: .6, gap: .17, bold: .2, round: .2, align: "middle" }; c.globalAlpha = .35; L.text(c, s, x + 3, y * u + 4, { ...f, color: "#1c262c" }); c.globalAlpha = 1; L.text(c, s, x, y * u, { ...f, color }); c.restore(); }
    // The words of a call: grey with a white line, and the bearing on yellow.
    function slip(G) {
      const k = G.kept[G.slip], n = v.narrow, u = n ? v.ui * .9 : 1, pic = n ? 0 : 158, w = n ? v.w - 20 : 486, x = n ? v.x0 + 10 : 730, h = 14 * u, lead = 20 * u, most = Math.floor((w - pic - 26) / (h * .94)), rows = L.wrap(k.text, most), top = Math.max(n ? 0 : 108, rows.length * lead + 44 * u), foot = 46 * u, y = (n ? v.y0 + v.h - 10 : v.floor) - top - foot;
      c.save(); c.fillStyle = "rgba(128,140,144,.97)"; c.fillRect(x, y, w, top); c.fillStyle = "#e0cc69"; c.fillRect(x, y + top, w, foot); stroke(c, 2.4, "#e8e8e0", () => c.rect(x, y, w, top + foot)); if (pic) { c.fillStyle = "#6b5c32"; c.fillRect(x + 4, y + 4, pic - 6, top - 8); c.fillStyle = "#93803f"; c.fillRect(x + 4, y + 4, pic - 6, (top - 8) * .55); picture(c, G.person.thing, x + 10, y + top / 2 - 34, 5.8); }
      glass(c, `${G.person.name}  ${clock(k.t)}`, x + pic + 12, y + 12 * u, { h: 14 * u / v.ui, color: "#fff6cf" }); rows.forEach((s, i) => glass(c, s, x + pic + 12, y + 38 * u + i * lead, { h: h / v.ui, color: "#f4f4ee" }));
      const f = { h: 17 * u, wide: .7, gap: .2, bold: .17, color: "#1c1a12" }; L.text(c, `BEARING ${S.three(k.brg)}`, x + 14, y + top + 15 * u, f); L.text(c, k.rough ? "ROUGH" : "CLEAR", x + w - 14, y + top + 15 * u, { ...f, align: "right" }); c.restore();
    }
    const clock = (t) => `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    function page(lines) { const n = v.narrow, w = n ? v.w - 20 : 600, x = n ? v.x0 + 10 : v.ax - 300 + (v.ax > 1000 ? 30 : 0), h = 13, lead = 21, f = n ? v.ui * .92 : 1, most = Math.floor((w - 30) / (h * f * .94)), rows = lines.flatMap((l) => L.wrap(l, most)), H = Math.min(v.h - 12, (rows.length * lead + 30) * f), y = n ? v.y0 + 6 : Math.max(270, 560 - H / 2); c.fillStyle = "rgba(84,96,102,.97)"; c.fillRect(x, y, w, H); stroke(c, 2.4, "#e8e8e0", () => c.rect(x, y, w, H)); rows.forEach((s, i) => glass(c, s, x + 15, y + (18 + i * lead) * f, { h: h * f / v.ui, color: i ? WHITE : "#ffe08a" })); }
    function end(lines, G) {
      const x = v.narrow ? v.x0 + v.w / 2 : v.ax, n = v.narrow, y = n ? v.y0 + 40 : 420; c.fillStyle = "rgba(20,28,34,.34)"; c.fillRect(v.x0, v.y0, v.w, v.h); picture(c, G.person.thing, x - 12 * (n ? 6 : 8), y - (n ? 20 : 150), n ? 6 : 8);
      const first = n ? y + 86 : y; c.save(); const f = { h: (n ? 21 : 40), wide: .6, gap: .17, bold: .2, round: .2, align: "middle" }; L.text(c, lines[0], x, first, { ...f, color: "#b9dbe6" }); c.restore(); let r = first + (n ? 40 : 74), h = n ? 10.5 : 17.5; for (const l of lines.slice(1)) for (const s of L.wrap(l, Math.floor((v.narrow ? v.w - 24 : 800) / (h * .94)))) { glass(c, s, x, r, { h: h / v.ui, align: "middle", color: "#f4f4ee" }); r += h * 1.7; }
    }
    return { v, resize, draw, at, X, Y };
  }
  root.Chart = { create };
})(globalThis);
