"use strict";
/* What is round the net: grid, rulers, header and footer of the screens, and the four side monitors.
   Positions are measured on the corrected frame of the wall, in units of 1900 x 1000. */
(function (root) {
  const CORE = root.CORE || require("./core.js"), { MONO, LABEL } = root.NET || require("./net.js"), TITLE = '"Madeixa Title", sans-serif', TAU = Math.PI * 2;
  const C = { field: "#1c2b3d", low: "#17283b", head: "#2c5576", band: "#4384ad", ruler: "#3b7da6", line: "#4b9fdc", soft: "#3a78ab", pale: "#d6e4ec", text: "#e3ebee", ink: "#0f2438", foot: "#0f4a74", panel: "#14618c", lit: "#3aa5cd", glow: "#8fd8ee" };
  const noise = (n, t = 0) => { const v = Math.sin(n * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };
  const say = (ctx, s, x, y, size, colour = C.text, font = LABEL, align = "left") => { ctx.font = `${font === TITLE ? 600 : 400} ${size}px ${font}`; ctx.textAlign = align; ctx.fillStyle = colour; ctx.fillText(s, x, y); };
  const box = (ctx, x, y, w, h, fill, line, width = 1.4) => { if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = width; ctx.strokeRect(x, y, w, h); } };
  const rule = (ctx, list, colour, width) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); for (const [a, b, c, d] of list) { ctx.moveTo(a, b); ctx.lineTo(c, d); } ctx.stroke(); };
  const code = (n) => [..."ABCDEFKLNRTX"][Math.floor(noise(n) * 12)] + String(Math.floor(noise(n + .5) * 9000) + 1000);

  /* background, grid and rulers. H is the height: 1000 on the wall, 1069 on a monitor */
  function paper(ctx, H, { grid = true, bare = false, dark = false } = {}) {   /* dark: the side monitors of the frame are darker than the wall */
    const low = H - 113, g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, dark ? "#0f1823" : C.field); g.addColorStop(1, dark ? "#0b131d" : C.low); ctx.fillStyle = g; ctx.fillRect(0, 0, 1900, H);
    if (grid) {
      const major = [], minor = [], half = []; for (let x = 80.7, i = 0; x < 1840; x += 73.15, i++) (i % 2 ? minor : major).push([x, bare ? 0 : 62, x, bare ? H : low + 24]);
      for (let y = 99, i = 0; y < low; y += 78.6, i++) (i % 2 ? minor : major).push([0, y, 1900, y]); rule(ctx, minor, C.soft + "88", 1.1); rule(ctx, major, C.line + "bb", 1.6);
      ctx.fillStyle = "#bfe0f5"; for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) { const x = 80.7 + 146.3 * i, y = 177.6 + 157.2 * j; if (y < low) for (const [dx, dy] of [[-8, -3], [-3, -3], [3, -3], [8, -3], [-4, 1.5], [4, 1.5], [0, 5]]) ctx.fillRect(x + dx - 1.4, y + dy - 1.4, 2.8, 2.8); }
      if (!bare) { half.push([60, 117, 60, low - 21], [60, 117, 1845, 117], [1845, 117, 1845, low - 21], [60, low - 21, 1845, low - 21], [75, 99, 75, low], [1831, 99, 1831, low]); rule(ctx, half, C.line + "88", 1.2); }
    }
    if (bare) return;
    const values = ["+20", "+10", "00", "-10", "-20", "-10", "00", "+10"]; ctx.globalAlpha = .9;
    for (let y = 122, i = 0; y < low - 14; y += 31.4, i++) for (const x of [36, 1852]) { box(ctx, x, y - 6, 18, 1.6, C.line); say(ctx, values[i % 8], x + 18, y + 6, 8.5, C.line, LABEL, "right"); } ctx.globalAlpha = 1;
    for (const y of [76, H - 105]) { box(ctx, 0, y - 14, 1900, 44, "#1a3650"); box(ctx, 0, y, 1900, 16, C.ruler); for (let x = 84, v = 0; x < 1810; x += 36.6, v += 5) say(ctx, String(v).padStart(3, "0"), x, y + 11.6, 8.5, C.pale); }
    rule(ctx, [[0, 100, 1900, 100], [0, 104, 1900, 104], [0, H - 127, 1900, H - 127], [0, H - 113, 1900, H - 113]], C.line, 1.5);
    box(ctx, 0, 0, 1900, 62, C.head); box(ctx, 0, H - 76, 1900, 76, C.foot); ctx.fillStyle = "#0a1c2c38"; for (let x = 0; x < 1900; x += 4) { ctx.fillRect(x, 0, 1.6, 62); ctx.fillRect(x, H - 76, 1.6, 76); }
  }

  /* header: the mark, the title, two figures, bars, six lamps, status */
  function head(ctx, o) {
    const { time, level = 0, solved = 0 } = o; box(ctx, 14, 10, 52, 49, null, C.line, 1.4);
    ctx.strokeStyle = C.text; ctx.lineWidth = 2.6; ctx.beginPath(); for (const [r, a] of [[13, .4], [8, 2.4], [3.4, 4]]) { ctx.moveTo(40 + r * Math.cos(a), 32 + r * Math.sin(a)); ctx.arc(40, 32, r, a, a + 5.1); } ctx.moveTo(51, 39); ctx.quadraticCurveTo(56, 47, 62, 50); ctx.stroke();   /* a skein with its loose end */
    say(ctx, o.title, 73, 30, 24, "#f2f6f7", TITLE); const w = ctx.measureText(o.title).width; box(ctx, 82 + w, 9, Math.max(10, 368 - w), 20, C.band); box(ctx, 71, 41, 379, 17, C.band);
    say(ctx, "USER", 76, 53.2, 7.6, C.ink); box(ctx, 108, 43, 52, 13, "#a7d6e6"); say(ctx, "WINDER", 112, 53.2, 7.6, C.ink); say(ctx, "THREADS", 180, 53.2, 7.6, C.ink); say(ctx, String(20458 + level * 731), 234, 53.2, 7.6); say(ctx, "STATE", 300, 53.2, 7.6, C.ink); say(ctx, o.state || "LIVE", 338, 53.2, 7.6);
    rule(ctx, [[460, 6, 460, 60], [1336, 6, 1336, 60], [1786, 6, 1786, 60]], C.line, 1.6);
    box(ctx, 470, 11, 138, 47, "#17324b", C.line); box(ctx, 473, 14, 132, 12, C.band); say(ctx, "TENSION", 477, 23.4, 8.2); ["FROM", "FORM", "KNOTS"].forEach((s, i) => { say(ctx, s, 477, 36 + i * 9.4, 6.8, C.line); say(ctx, ["CASE / LIVE", "26 ROWS, 6 COLS", code(level + 3)][i], 514, 36 + i * 9.4, 6.8); });
    box(ctx, 609, 11, 73, 47, "#10263a", C.line); rule(ctx, [[609, 34.5, 682, 34.5]], C.line, 1.2); say(ctx, o.big || "26 0.4", 676, 29, 13, "#f2f6f7", LABEL, "right"); say(ctx, o.small || "09.12", 676, 53, 13, C.band, LABEL, "right");
    ctx.fillStyle = C.lit; for (let j = 0; j < 6; j++) for (const [x, n, f] of [[690, 42, .9], [823, 40, .55], [952, 30, .5], [1082, 22, .3]]) { const reach = n * f * (1 - j * .13 * noise(x)) * (.8 + .2 * Math.sin(time * .9 + j + x)); for (let k = 0; k < reach; k++) ctx.fillRect(x + k * 2.9, 13 + j * 3.4, 1.9, 2.2); }
    ctx.fillStyle = C.glow; for (let i = 0; i < 128; i++) { const h = 2 + 17 * noise(i, Math.floor(time * 5 + noise(i) * 3) % 97) ** 2.4; ctx.fillRect(690 + i * 3.9, 57 - h, 2.3, h); } rule(ctx, [[686, 35, 1192, 35]], C.line, 1);
    ["FILE 1", "FILE 2", "FILE 3", "WHITE", "RED", "MAP"].forEach((s, i) => { const x = 1201 + (i % 3) * 43, y = i < 3 ? 12 : 37, on = i < 3 ? i < solved : [o.phase === "white", o.phase === "solve", ["map", "end"].includes(o.phase)][i - 3], here = i < 3 && i === level && !on; box(ctx, x, y, 38, 20, on ? C.glow : "#17324b", here ? "#fff" : C.line, 1.8); say(ctx, s, x + 19, y + 13, 7.4, on ? C.ink : C.pale, LABEL, "center"); });
    box(ctx, 1345, 12, 424, 18, C.band, C.line); ["CONSOLE", "THREAD", "WHOLE CITY"].forEach((s, i) => say(ctx, s, [1352, 1430, 1500][i], 25, 9.6));
    [["WINDER", code(4)], ["LINE", "OPEN"], ["COUNT", String(o.touches ?? 0).padStart(3, "0")], ["LAST FORM", o.form || "-"]].forEach(([a, b], i) => { const x = [1348, 1420, 1482, 1560][i]; say(ctx, a, x, 44, 7.6, C.band); if (i === 1) box(ctx, x - 3, 47, 50, 12, C.lit); say(ctx, b, x, 56, 8.6); });
    say(ctx, "MADEIXA", 1880, 30, 12, C.pale, LABEL, "right"); say(ctx, "UNWIND", 1880, 52, 8.6, C.band, LABEL, "right");
  }

  /* footer. On the wall the buttons in the middle are real ones, so their place is left free */
  function foot(ctx, H, o) {
    const y = H - 67, t = o.time, panel = (x, w, fill = "#12395a") => box(ctx, x, y, w, 61, fill, C.lit, 1.3);
    panel(12, 148); box(ctx, 16, y + 4, 140, 18, C.lit); say(ctx, "CASE 31", 22, y + 17, 10); say(ctx, "SEALED BY: WEAVER", 22, y + 37, 8, C.band); box(ctx, 16, y + 44, 140, 13, C.glow); say(ctx, `FILES ${o.solved || 0} OF 3`, 22, y + 54.4, 8.8, C.ink);
    panel(167, 138); say(ctx, "WINDING", 172, y + 11, 8.4); ctx.fillStyle = C.lit; for (let j = 0; j < 7; j++) for (let i = 0; i < 13; i++) if (i < 6 + 7 * noise(j, Math.floor(t * 1.4) % 50)) ctx.fillRect(184 + i * 8.6, y + 17 + j * 6, 7, 4.2);
    if (o.plain) ["ROOM", "TWIST", "LABELS", "GRID", "MESH", "TUBES", "STREETS", "RIVER", "HOLD"].forEach((s, i) => { const x = 312 + (i % 3) * 97, yy = y + Math.floor(i / 3) * 21; box(ctx, x, yy, 92, 18, i % 4 === 1 ? C.lit : C.panel, C.band, 1); say(ctx, s, x + 46, yy + 12.6, 8.4, C.text, LABEL, "center"); });
    panel(609, 144, "#102b43"); (o.log || ["// skein viewer", "file loaded", "waiting."]).slice(-4).forEach((s, i, a) => { if (i === a.length - 2) box(ctx, 611, y + 3 + i * 14, 140, 13, C.panel); say(ctx, s, 615, y + 13 + i * 14, 11.5, C.pale, MONO); });
    panel(760, 330); box(ctx, 762, y + 2, 326, 11, C.panel); ["PROCESS", "ROUTE", "THREAD", "TIME"].forEach((s, i) => say(ctx, s, 766 + [0, 92, 190, 268][i], y + 10.6, 7.8)); ["READER", "UNWIND", "MIRROR", "ARCHIVE"].forEach((s, i) => { const yy = y + 24 + i * 11.4; if (i === 1) box(ctx, 762, yy - 8.8, 326, 11, C.glow); [s, "010.042.7", code(i + 9), "00:0" + i + "." + String(Math.floor(t * (i + 1) * 3) % 60).padStart(2, "0")].forEach((q, k) => say(ctx, q, 766 + [0, 92, 190, 268][k], yy, 8, i === 1 ? C.ink : C.pale)); });
    panel(1097, 140); say(ctx, "KNOTS / S", 1102, y + 11, 8.4); rule(ctx, Array.from({ length: 33 }, (_, i) => [1100 + i * 4.1, y + 40 - 16 * Math.sin(i * .5 + t) * noise(3), 1104.1 + i * 4.1, y + 40 - 16 * Math.sin(i * .5 + .5 + t) * noise(3)]), C.glow, 1.4);
    panel(1244, 150); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) box(ctx, 1250 + j * 15.6, y + 8 + i * 17, 13, 11, noise(i * 9 + j, Math.floor(t) % 40) > .6 ? C.lit : C.panel);
    panel(1401, 143, C.panel); [["A3", "D7", "K2"], ["R9", "T4", "X1"]].forEach((r, j) => r.forEach((s, i) => say(ctx, s + " (+)", 1408 + i * 45, y + 24 + j * 24, 9, C.pale))); rule(ctx, [[1401, y + 32, 1544, y + 32]], C.lit, 1);
    panel(1550, 79); rule(ctx, [[1550, y + 30, 1629, y + 30]], C.lit, 1.2); ctx.strokeStyle = C.glow; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(1571, y + 15, 9, t, t + 4.6); ctx.stroke(); say(ctx, "WIND", 1588, y + 19, 9); for (let i = 0; i < 3; i++) box(ctx, 1557 + i * 10, y + 38 + (i % 2) * 6, 8, 10, C.glow); say(ctx, "SORT", 1592, y + 50, 9);
    panel(1636, 139, "#0e3553"); say(ctx, "LOAD / TIME", 1641, y + 11, 8.6); ctx.fillStyle = C.lit; for (let i = 0; i < 43; i++) { const h = 14 + 30 * noise(i, Math.floor(t * 1.5 + i * .13) % 60); ctx.fillRect(1640 + i * 3.1, y + 60 - h, 2.3, h); }
    rule(ctx, [[1784, H - 72, 1784, H - 3]], C.lit, 1.4); [["CASE", "OPEN"], ["NET", o.phase === "white" ? "WHITE" : o.phase === "rings" ? "WOUND" : "RED"], ["KEY", o.solved >= 3 ? "FOUND" : "WANTED"], ["PAIRS", "LIVE"], ["ROOM", "BELOW"]].forEach(([a, b], i) => { if (i === 2) box(ctx, 1792, y + 21.4, 98, 12, C.glow); say(ctx, a, 1795, y + 7.6 + i * 11.6, 7.2, i === 2 ? C.ink : C.band); say(ctx, b, 1836, y + 7.6 + i * 11.6, 7.2, i === 2 ? C.ink : C.glow); });
  }

  const table = (ctx, x, y, rows, seed) => { say(ctx, "POINT / TRACKER", x, y, 17, C.text, MONO); for (let i = 0; i < rows; i++) { const yy = y + 30 + i * 19; [String(i + 1).padStart(3, "0"), (100 + noise(i + seed) * 800).toFixed(3), "OPEN"].forEach((s, k) => say(ctx, s, x + [0, 76, 158][k], yy, 16, C.text, MONO)); } box(ctx, x, y + 36 + rows * 19, 200, 3, C.text); };
  const block = (ctx, x, y, w, rows, seed) => { box(ctx, x, y - 18, w, 3, C.text); for (let i = 0; i < rows; i++) say(ctx, Array.from({ length: Math.floor(w / 48) }, (_, k) => 1700 + Math.floor(noise(i * 31 + k + seed) * 190)).join(","), x, y + i * 18, 17, C.text, MONO); box(ctx, x, y + rows * 18 - 8, w, 3, C.text); };

  /* the four side monitors, 1900 x 1069 */
  const LAYERS = { tubes: true, mesh: true, streets: true, river: true, labels: true };
  function shards(ctx, x, y, w, h, kind, o) {   /* close pieces of the net: the blocks of the frame are white, and red when the net is */
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = "#0b1626"; ctx.fillRect(x, y, w, h); const red = o.view.red > .5; ctx.fillStyle = red ? "#c23a4e" : "#e6eae4";
    const n = [70, 230, 90, 150, 260][kind % 5], size = [34, 15, 30, 18, 9][kind % 5];
    for (let i = 0; i < n; i++) { const a = noise(i, kind) * TAU, r = Math.sqrt(noise(i + .3, kind)) * .8, drift = o.time * (.012 + .02 * noise(i)) * (kind % 2 ? 1 : -1); let px, py, h0; if (kind === 2 || kind === 4) { const R = [.3, .5, .72][i % 3] * w * (1 + .1 * noise(i)); px = x + w * .28 + Math.cos(a + drift) * R; py = y + h / 2 + Math.sin(a + drift) * R; h0 = a + drift; } else { px = x + ((noise(i, kind) + drift) % 1 + 1) % 1 * (w + 80) - 40; py = y + noise(i + .7, kind) * h; h0 = kind === 1 ? -.7 + noise(i) * .5 : [-1, -.6, .35][i % 3]; } ctx.save(); ctx.translate(px, py); ctx.rotate(h0); ctx.globalAlpha = .45 + .55 * noise(i, 2); const l = size * (.5 + 1.7 * r); ctx.fillRect(-l / 2, -size * .3, l, size * (.35 + .5 * noise(i + .1))); ctx.restore(); }
    if (red) for (let i = 0; i < 3; i++) { const bx = x + w * (.15 + .6 * noise(i, kind)), by = y + h * (.15 + .7 * noise(i + .5, kind)); ctx.globalAlpha = 1; box(ctx, bx, by, 86, 26, "#f0efe9"); say(ctx, code(i + kind * 7), bx + 6, by + 19, 17, C.ink, MONO); }
    ctx.restore(); rule(ctx, [[x + w / 3, y, x + w / 3, y + h], [x + w * 2 / 3, y, x + w * 2 / 3, y + h], [x, y + h / 2, x + w, y + h / 2]], C.line + "55", 1);
  }
  const MONITORS = {
    above(ctx, o) {
      paper(ctx, 1069, { dark: true }); head(ctx, { ...o, title: "NET FROM ABOVE" });
      if (o.view.rings > .5) { ctx.fillStyle = "#dfe6e4"; for (let i = 0; i < 900; i++) { const x = 560 + Math.floor(noise(i) * 30) * 27, w = 330 * Math.exp(-(((x - 960) / 330) ** 2)) * (.7 + .5 * noise(x)) + (Math.abs(x - 940) < 14 ? 160 : 0), yy = 545 + (noise(i, 1 + Math.floor(o.time * 2 + noise(i) * 8) % 30) * 2 - 1) * w; ctx.globalAlpha = .4 + .6 * noise(i, 3); ctx.fillRect(x, yy, 9, 8 + 16 * noise(i, 4)); } ctx.strokeStyle = "#dfe6e4"; ctx.lineWidth = 1.5; ctx.globalAlpha = .55; ctx.beginPath(); for (let i = 0; i < 80; i++) { const y = 300 + i * 7; ctx.moveTo(120, y); ctx.lineTo(330 + 90 * noise(i), 610 + (y - 610) * .25); } ctx.stroke(); ctx.globalAlpha = 1; for (let i = 0; i < 6; i++) box(ctx, 1150 + i * 96, 200 + 6 * (i % 2), 66, 70, i % 3 ? "#7cb1c3" : "#e6eae4"); }
      else { ctx.save(); ctx.beginPath(); ctx.rect(76, 104, 1755, 850); ctx.clip(); ctx.translate(0, 20); o.net.draw(ctx, { ...o.view, map: Math.min(.55, o.view.map), meet: 0 }, o.time + 7, { layers: { ...LAYERS, labels: false }, level: o.level, lite: true, weight: 1.5 }); ctx.restore(); }
      table(ctx, 92, 190, 26, 2); block(ctx, 92, 850, 340, 5, 4); foot(ctx, 1069, { ...o, plain: true });
    },
    pieces(ctx, o) {
      paper(ctx, 1069, { grid: false }); ctx.fillStyle = "#17678f"; ctx.fillRect(0, 106, 1900, 856); head(ctx, { ...o, title: "PIECES" });
      for (let i = 0; i < 6; i++) { const x = 20 + (i % 3) * 628, y = 116 + Math.floor(i / 3) * 424; box(ctx, x, y, 604, 20, "#2b87b1", C.line); box(ctx, x + 6, y + 3, 110, 14, C.glow); say(ctx, "PIECE " + (i + 1), x + 12, y + 14.6, 11, C.ink); if (i === 5) { ctx.save(); ctx.beginPath(); ctx.rect(x, y + 24, 430, 390); ctx.clip(); ctx.fillStyle = "#0b1626"; ctx.fillRect(x, y + 24, 430, 390); ctx.translate(x - 200, y - 10); ctx.scale(.44, .44); o.net.draw(ctx, { ...o.view, map: 0, meet: 0, tubes: 0, mesh: 0, rings: 0 }, o.time, { layers: { ...LAYERS, labels: false }, level: o.level, lite: true, weight: 2.6 }); ctx.restore(); } else shards(ctx, x, y + 24, 430, 390, i, o); box(ctx, x + 438, y + 24, 166, 390, "#0f4a6e", C.line); for (let k = 0; k < 24; k++) { if (k === 4 + i % 3 * 5) box(ctx, x + 440, y + 26 + k * 16, 162, 15, C.glow); say(ctx, `${code(k + i * 30)} ${code(k + i * 30 + 9)}`, x + 446, y + 38 + k * 16, 13, k === 4 + i % 3 * 5 ? C.ink : C.lit, MONO); } }
      foot(ctx, 1069, { ...o, plain: true });
    },
    side(ctx, o) {
      paper(ctx, 1069, { dark: true }); head(ctx, { ...o, title: "NET FROM THE SIDE" });
      if (o.view.rings > .5) { ctx.strokeStyle = ctx.fillStyle = "#dfe6e4"; for (let k = 0; k < 6; k++) for (let i = 0; i < 90; i++) { const a = i / 90 * TAU * .72 + k + o.time * .12, r = 130 + k * 22; ctx.globalAlpha = .3 + .7 * noise(i, k); ctx.fillRect(660 + k * 118 + Math.cos(a) * r * .62, 600 - k * 52 + Math.sin(a) * r, 13, 7); } ctx.globalAlpha = .9; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(1540, 250, 150, 200, .3, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      else { ctx.save(); ctx.beginPath(); ctx.rect(76, 104, 1755, 850); ctx.clip(); ctx.translate(0, -170 * o.view.flat); o.net.draw(ctx, { ...o.view, map: 0, meet: 0 }, o.time + 7, { layers: { ...LAYERS, labels: false }, level: o.level, lite: true, side: true, weight: 1 }); ctx.restore(); }
      table(ctx, 92, 190, 26, 5); block(ctx, 1430, 830, 390, 6, 7); foot(ctx, 1069, { ...o, plain: true });
    },
    control(ctx, o) {
      paper(ctx, 1069, { grid: false }); ctx.fillStyle = "#14618a"; ctx.fillRect(0, 106, 1900, 856); head(ctx, { ...o, title: "CONTROL" });
      const win = (x, y, w, h, title, lines, size = 17) => { box(ctx, x, y, w, h, "#0c2238", C.line, 2.4); box(ctx, x, y, w, 22, "#2b87b1"); say(ctx, title, x + 10, y + 15.6, 11); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); lines.forEach((s, i) => { const yy = y + 46 + i * size * 1.24; if (/^>>/.test(s)) box(ctx, x + 6, yy - size * .9, w - 12, size * 1.15, "#e6eae4"); say(ctx, s, x + 14, yy, size, /^>>/.test(s) ? C.ink : C.pale, MONO); }); ctx.restore(); };
      const talk = o.story || [], filler = Array.from({ length: 30 }, (_, i) => "  " + "|  ".repeat(Math.floor(noise(i) * 3)) + ["wind", "hold", "turn", "tie", "untie", "read"][Math.floor(noise(i + 2) * 6)] + ` (${code(i)}, ${code(i + 40)});`);
      win(24, 122, 440, 420, "READER", [">> open case 31", ...filler.slice(0, 18)]); win(24, 556, 440, 300, "ARCHIVE", filler.slice(12, 28)); for (const [x, y] of [[474, 122], [474, 556]]) { box(ctx, x, y, 170, y > 300 ? 300 : 420, "#0f4a6e", C.line); for (let k = 0; k < (y > 300 ? 17 : 24); k++) say(ctx, `${code(k + y)} ${code(k + y + 5)}`, x + 8, y + 22 + k * 16.4, 13, C.lit, MONO); }
      win(660, 122, 1216, 734, "LETTERS IN THE CASE", talk, 26); for (let i = 0; i < 3; i++) { box(ctx, 24 + i * 622, 868, 608, 84, "#0f4a6e", C.line); for (let k = 0; k < 4; k++) say(ctx, filler[(i * 5 + k) % 30], 34 + i * 622, 888 + k * 17, 14, C.lit, MONO); }
      foot(ctx, 1069, { ...o, plain: true });
    },
  };
  const API = { paper, head, foot, MONITORS, C, noise, say, box, rule, code, TITLE };
  if (typeof module === "object" && module.exports) module.exports = API; else root.CHROME = API;
})(typeof window === "undefined" ? globalThis : window);
