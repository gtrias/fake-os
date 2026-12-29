"use strict";
/* What the green monitor shows, flat and in one colour: the glass bends it and turns it green (room.js).
   Places are px of the frames, 640 x 480, after taking the bend of the glass out. Light is a grey from 0 to 1. */
(function (root) {
  const F = root.NIU_FONT, T = root.NIU_THINGS, G = root.NIU_GEO, N = root.NIU_CORE;
  const LEFT = 18, WIDTH = 596, TOP = 164, STEP = 30, ROWS = 10;
  const grey = (v) => { const k = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${k},${k},${k})`; };
  const BODY = F.CONSOLE, SMALL = { sx: 2.05, sy: 2.95, line: 3, gap: 2.7, space: 8 };
  const HEAVY = { sx: 5.7, sy: 3.05, line: 6, gap: 3.6, space: 22, r: 2, join: "miter" }, FAT = { sx: 4.4, sy: 3, line: 8.4, gap: 3.4, space: 14, r: 1, join: "miter" };
  const HOLLOW = { sx: 5.7, sy: 3.9, line: 8.6, gap: 2.6, space: 14, r: 2.4 }, LABEL = { sx: 2.35, sy: 2.6, line: 4.6, gap: 2.6, space: 8, r: 4.4 };
  const text = (c, s, x, y, v = 1, st = BODY) => { c.strokeStyle = grey(v); return F.draw(c, s, x, y, st); };
  const mid = (c, s, x, y, v, st = BODY) => text(c, s, x - F.measure(s, st) / 2, y, v, st);
  const frame = (c, x, y, w, h, v = .56, l = 2.2) => { c.strokeStyle = grey(v); c.lineWidth = l; c.lineJoin = "miter"; c.strokeRect(x, y, w, h); };
  const rule = (c, y, v = .5) => { c.fillStyle = grey(v); c.fillRect(8, y - 1.2, 624, 2.4); };
  function hollow(c, s, x, y) { text(c, s, x, y, .5, HOLLOW); c.strokeStyle = "#000"; const st = { ...HOLLOW, line: 5.2, sx: HOLLOW.sx, gap: HOLLOW.gap + 3.4 }; F.draw(c, s, x + 1.7, y - 1.7, st); }

  /* The name of the machine: letters cut out of eggs, because niu is a nest */
  function egg(c, letter, x, y, w, h, tilt, v = 1) {
    c.save(); c.translate(x, y); c.rotate(tilt); c.fillStyle = grey(v); c.beginPath();
    c.moveTo(0, -h / 2); c.bezierCurveTo(w * .3, -h / 2, w / 2, -h * .06, w / 2, h * .14); c.bezierCurveTo(w / 2, h * .38, w * .27, h / 2, 0, h / 2);
    c.bezierCurveTo(-w * .27, h / 2, -w / 2, h * .38, -w / 2, h * .14); c.bezierCurveTo(-w / 2, -h * .06, -w * .3, -h / 2, 0, -h / 2); c.fill();
    if (letter.trim()) {
      const k = h / 62, wide = F.of(letter)[1], st = { sx: wide > 4.5 ? 2.2 * k : 2.9 * k, sy: 4.1 * k, line: 6.4 * k, gap: 0, space: 0 }; c.strokeStyle = "#000";
      F.draw(c, letter, -F.measure(letter, st) / 2, h * .08 + 14.6 * k, st);
    }
    c.restore();
  }
  const NEST = [["N", 56, 90, 37, 63, -.1], ["I", 99, 79, 37, 63, .12], ["U", 142, 86, 38, 63, -.04], ["3", 189, 76, 39, 63, .08]];
  function header(c, t = 0) { for (const [l, x, y, w, h, a] of NEST) egg(c, l, x, y, w, h, a + Math.sin(t * 2 + x) * .03); text(c, "HOME-MADE", 243, 114, 1, { ...BODY, sx: 2.75, line: 3.8, gap: 3.6 }); text(c, "MACHINE", 430, 114, 1, { ...BODY, sx: 2.75, line: 3.8, gap: 3.6 }); rule(c, 129); }

  /* ----- the console ----- */
  /* Turns the answer of the machine into rows. A row is { n: height in lines, ... } */
  function rows(out) {
    const list = [];
    for (let i = 0; i < out.length; i++) {
      const o = out[i];
      if (typeof o === "string") { for (const l of F.wrap(o, WIDTH)) list.push({ n: 1, text: l }); continue; }
      if (o.item !== undefined) { const last = list[list.length - 1]; if (last?.items && last.items.length < 3) last.items.push(o); else list.push({ n: 1, items: [o] }); continue; }
      list.push({ n: o.big !== undefined ? 3 : o.pic ? 8 : 1, ...o });
    }
    return list;
  }
  function row(c, r, y, t, all = 1e9) {
    if (r.text !== undefined) return text(c, r.text.slice(0, all), LEFT, y, r.dim ? .6 : 1);
    if (r.items) return r.items.forEach((o, i) => text(c, o.item, LEFT + 20 + i * 200, y, o.own ? .7 : 1));
    if (r.k !== undefined) { text(c, r.k.slice(0, all), LEFT, y, 1); const s = r.v.slice(0, Math.max(0, all - r.k.length)); if (r.plain) text(c, s, LEFT + 140, y, .62); else text(c, s, 430, y, r.ok ? 1 : .72); return 0; }
    if (r.big !== undefined) { const l = [...r.big], w = Math.min(48, 592 / l.length); l.forEach((g, i) => { if (i < all && g !== " ") egg(c, g, LEFT + 8 + w * (i + .5), y + 22 + Math.sin(i * 2.1) * 6, w * .92, Math.min(72, w * 1.62), Math.sin(i * 1.7) * .1); }); return 0; }
    if (r.pic === "map") map(c, y - 20);
    return 0;
  }
  function map(c, y) {
    c.save(); c.translate(LEFT, y); c.strokeStyle = grey(.8); c.lineWidth = 2.2; c.lineJoin = c.lineCap = "round";
    const line = (p, close) => { c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); if (close) c.closePath(); c.stroke(); };
    line([[52, 150], [52, 104], [30, 92]]); line([[66, 150], [66, 104], [90, 88]]); c.beginPath(); c.arc(58, 66, 42, 0, 7); c.stroke(); line([[38, 84], [38, 60], [58, 46], [78, 60], [78, 84]], true); line([[52, 84], [52, 70], [64, 70], [64, 84]]);
    line([[262, 190], [274, 118]]); line([[318, 190], [306, 118]]); line([[266, 166], [312, 142], [268, 142], [314, 166]]); line([[256, 118], [324, 118], [324, 76], [290, 58], [256, 76]], true);
    line([[330, 88], [470, 28]]); line([[330, 100], [480, 66]]);
    line([[420, 210], [440, 176], [470, 184], [486, 160], [520, 172], [548, 158], [580, 208]]); line([[452, 206], [468, 196], [484, 208]]); line([[516, 204], [530, 188], [548, 202]]);
    line([[500, 14], [530, 34], [516, 72], [484, 50]], true); line([[500, 14], [516, 72]]); line([[484, 50], [530, 34]]); c.beginPath(); c.setLineDash([3, 6]); c.moveTo(510, 62); c.quadraticCurveTo(524, 92, 510, 112); c.stroke();
    c.beginPath(); c.setLineDash([9, 8]); c.moveTo(108, 60); c.bezierCurveTo(200, -10, 380, 0, 478, 40); c.stroke(); c.setLineDash([]);
    line([[150, 214], [150, 190], [172, 176], [194, 190], [194, 214]], true); line([[166, 214], [166, 200], [178, 200], [178, 214]]);
    text(c, "me", 44, 176, 1, SMALL); text(c, "hens", 150, 236, 1, SMALL); text(c, "tower", 262, 212, 1, SMALL); text(c, "quarry", 460, 234, 1, SMALL); text(c, "fig", 544, 108, 1, SMALL); c.restore();
  }
  /* S.rows are on the glass; S.top is the height of the first */
  function console_(c, S, t) {
    header(c, S.calm ? 0 : t);
    let y = TOP + (S.first ? 19 : 0);
    S.rows.forEach((r, i) => { row(c, r, y, t, i === S.rows.length - 1 ? S.shown : undefined); y += (S.first && i === 0 ? 41 : STEP) * r.n; });
    if (S.prompt) {
      const from = S.writing ? "" : ">", x0 = text(c, from, LEFT, y, 1) + (from ? 6 : 0); let line = S.line;
      while (F.measure(line) > WIDTH - 30) line = line.slice(1);
      const x = line ? text(c, line, x0, y, 1) + 3 : x0; if (S.cursor) { c.fillStyle = "#fff"; c.fillRect(x, y - 22, 14, 24); }
    } else if (S.more) { if (S.cursor) mid(c, "(ENTER)", 320, TOP + STEP * (ROWS - 1), .8); } else if (S.cursor && S.typing) { const r = S.rows[S.rows.length - 1], x = LEFT + F.measure((r?.text ?? "").slice(0, S.shown)) + 3; c.fillStyle = "#fff"; c.fillRect(x, y - STEP * (r?.n ?? 0) - (S.first && S.rows.length === 1 ? 11 : 0) - 22, 14, 24); }
  }

  /* ----- the start ----- */
  function mission(c, S) {
    hollow(c, "MISSION", 119, 240); frame(c, 366, 199, 150, 45); mid(c, "FIG", 441, 234.5, 1, FAT);
    if (S.step > 0) mid(c, "HURRY 10", 313, 288, 1, HEAVY);
    if (S.step > 1 && S.cursor) mid(c, "(ENTER)", 313, 331, 1);
  }
  const LIST = [["branches", "OK", 189], ["electricity", "OK", 229.5], ["ship", "UNFINISHED", 272.5]];
  function list(c, S) {
    let n = S.shown; const put = (s, x, y) => { if (n <= 0) return; const cut = s.slice(0, Math.floor(n)); n -= s.length; const e = text(c, cut, x, y, 1); if (n < 0) { c.fillStyle = "#fff"; c.fillRect(e + 3, y - 22, 14, 24); } };
    for (const [k, v, y] of S.list ?? LIST) { put(k, 153, y); put(v, 390, y); }
    put(S.last ?? "SUPPER IN", 197, 347); put(S.time ?? "52 min", 390, 347);
  }

  /* ----- the chooser ----- */
  const BOX = (i) => ({ x: 34 + i * 95.2, y: 371.6, w: 79, h: 81.2 }), WINDOW = { x: 319, y: 54.1, w: 295, h: 279 };
  function things(c, S) {
    hollow(c, "MISSION", 52, 95); frame(c, 90, 104, 144, 39); mid(c, "FIG", 162, 134.5, 1, { ...FAT, sx: 4.1, sy: 2.75, line: 7.6 }); mid(c, "HURRY 10", 162, 176, 1, { ...HEAVY, sx: 5.1 });
    frame(c, WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
    for (let i = 0; i < N.SLOTS; i++) { const b = BOX(i); frame(c, b.x, b.y, b.w, b.h, .56, 1.8); }
    S.pack.forEach((id, i) => { if (S.fly?.id === id) return; const b = BOX(i); T.wires(c, T.solid(id), { x: b.x + b.w / 2, y: b.y + b.h / 2, size: .31, spin: 24, line: 1.3, stroke: grey(.86) }); });
    const it = N.THINGS[S.id];
    if (S.full) { text(c, "that is six.", 47, 224, 1); F.wrap("ENTER, and the arm brings them.", 262, SMALL).forEach((l, i) => text(c, l, 47, 252 + i * 24, .72, SMALL)); }
    else { text(c, it.name, 47, 224, 1); F.wrap(it.note, 262, SMALL).forEach((l, i) => text(c, l, 47, 252 + i * 24, .72, SMALL)); }
    if (S.fly) { const b = BOX(S.pack.indexOf(S.fly.id)), k = S.fly.t, e = k * k * (3 - 2 * k), x = 466 + (b.x + b.w / 2 - 466) * e, y = 193 + (b.y + b.h / 2 - 193) * e; if (S.blink) mid(c, "selection", 313, 362, 1); T.wires(c, T.solid(S.fly.id), { x, y, size: 1.16 - .85 * e, spin: S.spin, line: 1.9 - .5 * e, stroke: grey(.9) }); }
    else if (!S.full) T.wires(c, T.solid(S.id), { x: 466, y: 193, size: 1.16, spin: S.spin, line: 1.9, stroke: grey(S.pack.includes(S.id) ? .42 : .9) });
    if (!S.fly) mid(c, S.full ? "(ENTER)" : S.pack.includes(S.id) ? "already in the box" : `${S.pack.length} of 6`, 313, 362, .62, SMALL);
  }

  /* ----- the settings ----- */
  const cache = {}, icons = {
    control: () => [...G.place(G.box(96, 26, 70), G.move(0, -44, 0)), ...G.place(G.cyl(30, 8, 14, 24), G.move(0, -28, 0)), ...G.place(G.cyl(5.5, 62, 8), G.move(-8, 2, 0), G.turn("z", 14)), ...G.place(G.ball(18, 14, 9), G.move(-17, 40, 0)), ...G.place(G.cyl(9, 8, 10), G.move(32, -28, 18))],
    wind: () => [...[0, 90, 180, 270].flatMap((a) => { const m = [G.move(0, 14, 0), G.turn("z", a)]; return [...G.place(G.plate([[0, 0], [50, 0], [50, 26], [26, 38]], 4), ...m, G.turn("x", 22)), ...G.place(G.plate([[0, 0], [26, 38], [8, 44]], 4), ...m, G.turn("y", 26), G.move(0, 0, 5))]; }), ...G.place(G.ball(7, 8, 6), G.move(0, 14, 10)), ...G.place(G.cyl(4, 90, 8), G.move(0, -26, -10))],
    sound: () => G.place([...G.lathe([[6, -50], [7, -14], [14, 10], [30, 34], [52, 46], [47, 47], [24, 32], [8, 8]], 22, { soft: true, caps: false }), ...G.place(G.torus(14, 4, 14, 6), G.move(0, -26, -16), G.turn("z", 90)), ...G.place(G.cyl(10, 10, 12), G.move(0, -52, 0))], G.turn("x", 72)),
  };
  const PANEL = [["control", "CONTROLS", 138, 178], ["wind", "WIND", 315, 172], ["sound", "SOUND", 511, 174]];
  function settings(c, S) {
    [["N", 110, 52], ["I", 151, 56], ["U", 192, 50], ["3", 233, 56]].forEach(([l, x, y], i) => egg(c, l, x, y, 33, 50, [-.1, .1, -.04, .08][i], .86));
    const W = { sx: 5.1, sy: 2.3, line: 5.4, gap: 3, space: 12, r: 5 }; text(c, "HOME-MADE", 297, 56, .86, W); text(c, "MACHINE", 297, 79, .86, W); rule(c, 91, .66);
    for (const [k, name, x, y] of PANEL) {
      const on = S.at === k, i = N.SETTINGS[k].findIndex((o) => o[0] === S.set[k]), lum = on ? 1 : .52;
      if (on) { const g = c.createRadialGradient(x, y, 20, x, y, 72); g.addColorStop(0, grey(.34)); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - 80, y - 80, 160, 160); }
      T.wires(c, cache[k] ??= icons[k](), { x, y: y - 8, size: .98, spin: on ? S.spin : k === "sound" ? 0 : 20, tilt: k === "control" ? 22 : 8, shade: (n) => grey(lum * Math.max(.1, .14 + .72 * Math.max(0, -.45 * n[0] + .62 * n[1] + .64 * n[2]))) });
      mid(c, name, x, 267, on ? 1 : .42, LABEL); mid(c, N.SETTINGS[k][i][1], x, 298, on ? .95 : .4, SMALL);
    }
    const on = S.at === "ok", x = 320, y = 380; c.strokeStyle = grey(on ? 1 : .56); c.lineWidth = 6; c.lineCap = "butt";
    for (const a of [0, Math.PI]) { c.beginPath(); c.ellipse(x, y, 50, 41, 0, a + .42, a + Math.PI - .42); c.stroke(); c.fillStyle = c.strokeStyle; for (const s of [.42, Math.PI - .42]) { c.beginPath(); c.arc(x + 50 * Math.cos(a + s), y + 41 * Math.sin(a + s), 6.5, 0, 7); c.fill(); } }
    mid(c, "OK", x, y + 10, on ? 1 : .6, { ...FAT, sx: 4 });
    if (S.at !== "ok") mid(c, N.SETTINGS[S.at].find((o) => o[0] === S.set[S.at])[2], 320, 462, .66, SMALL);
  }

  function paint(c, S, t) {
    c.setTransform(2, 0, 0, 2, 40, 40); c.fillStyle = "#000"; c.fillRect(-20, -20, 680, 520);
    if (S.mode === "head") header(c, 0); else if (S.mode === "console") console_(c, S, t); else if (S.mode === "mission") mission(c, S); else if (S.mode === "list") list(c, S);
    else if (S.mode === "things") things(c, S); else if (S.mode === "settings") settings(c, S);
    else if (S.mode === "cursor" && S.cursor) { c.fillStyle = "#fff"; c.fillRect(86, 107, 16, 24); }
  }
  root.NIU_SCREEN = { paint, rows, ROWS, WIDTH: 1360, HEIGHT: 1040, BOX, WINDOW, PANEL, LIST, egg, SMALL, FAT, LABEL };
})(typeof globalThis !== "undefined" ? globalThis : this);
