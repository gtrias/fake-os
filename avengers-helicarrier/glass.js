"use strict";
/* S1, the upright glass. Every place below is in px of a sheet 1600 wide, measured on the film frame after its perspective
   was taken out (docs/avengers-helicarrier.md). TALL is our own arrangement of the same parts for a narrow window. */
const GLASS = (() => {
  const { RAD, km, ring, clock, POSTS, SHIP, STATIONS, NOTE } = CORE;
  const INK = "#e0e0e8", AMBER = "#f0c83a", ORANGE = "#d98a34", TIP = "#c49350", RED = "#e0304c", ROSE = "#ff9fae", EDGE = "rgba(192,192,204,.62)";
  const WIDE = { name: "wide", W: 1600, H: 960, X0: 711, Y0: 668, DEG: 4.87, top: 288, end: 960, tab: 1,
    win: { main: [437, 131, 501, 756, 1], l: [197, 464, 207, 345, .8], r1: [973, 212, 293, 466, 1], r2: [1295, 372, 203, 341, .8] },
    tabs: Array.from({ length: 11 }, (_, i) => [i === 5 ? 89 : 86, 190 + i * 27.7 + (i > 4 ? 9.5 : 0)]), keys: [[1543, 457], [1543, 501], [1543, 719], [1543, 763]], key: 35, bars: [[238, 170], [238, 882], [730, 882]] };
  const TALL = { name: "tall", W: 800, H: 1256, X0: 452, Y0: 656, DEG: 6.3, top: 162, end: 1030, tab: 2.1,
    win: { main: [206, 176, 574, 580, 1.5], l: [24, 772, 244, 262, 1], r1: [280, 772, 244, 262, 1], r2: [536, 772, 244, 262, 1] },
    tabs: Array.from({ length: 11 }, (_, i) => [28 + (i % 4) * 192, 1048 + Math.floor(i / 4) * 62]), keys: [[424, 26], [516, 26], [608, 26], [700, 26]], key: 78, bars: [[150, 190], [150, 990]] };
  const TABS = [["11", "Posts"], ["14", "Our ship"], ["16", "Night"], ["23", "Sun"], ["29", "Hours"], ["36", "Tropics"], ["45", "Winds"], ["52", "Ranges"], ["61", "Grid"], ["67", "Log"], ["80", "Bars"]];
  const KEYS = [["1C", "Calls"], ["2M", "Map"], ["3S", "View from above"], ["4B", "Walk behind the glass"]];

  const font = (c, px, face = "Airglow Text", w = 500, sp = 0) => { c.font = `${w} ${px}px "${face}", "Arial Narrow", sans-serif`; c.letterSpacing = sp + "px"; };
  const poly = (c, p, fill, line, w = 1.4) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } };
  const word = (c, t, x, y, color, align = "left") => { c.fillStyle = color; c.textAlign = align; c.fillText(t, x, y); };
  const noise = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5; return s - Math.floor(s); };
  const place = (L, [lat, lon]) => [L.X0 + lon * L.DEG, L.Y0 - lat * L.DEG];
  const dashes = (c, x, y, w, h, seed, color) => { c.fillStyle = color; for (let u = 0, i = 0; u < w; i++) { const n = 2 + noise(seed + i) * 7; if (noise(seed * 3 + i) > .22) c.fillRect(x + u, y, Math.min(n, w - u), h); u += n + 1.6; } };   // text that is too small to read

  /* ---------- the parts that stand still ---------- */
  function emblem(c, x, y, r) {                                                 // our own mark: a star over three swells
    const g = c.createRadialGradient(x, y - r * .2, r * .1, x, y, r); g.addColorStop(0, "#d1953c"); g.addColorStop(.7, "#96622b"); g.addColorStop(1, "#46301f"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = "#1c1916"; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, d = i % 2 ? r * .1 : i % 4 ? r * .3 : r * .56; c.lineTo(x + Math.cos(a) * d, y - r * .22 + Math.sin(a) * d); } c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r * .93, 0, 7); c.clip(); c.strokeStyle = "#1c1916"; c.lineWidth = r * .1; for (let k = 0; k < 3; k++) { c.beginPath(); for (let u = -10; u <= 10; u++) c.lineTo(x + u * r / 10, y + r * (.36 + k * .24) + Math.sin(u * .8 + k * 1.6) * r * .06); c.stroke(); } c.restore();
    c.strokeStyle = "#c9c9d2"; c.lineWidth = r * .09; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  }
  function file(c, st, k = 1) {
    poly(c, [[102, 24], [112, 15], [245, 15], [253, 20], [253, 31], [248, 35], [248, 66], [253, 70], [253, 80], [246, 86], [211, 86], [203, 81], [117, 81], [104, 70]], "rgba(20,24,32,.72)", EDGE);
    c.fillStyle = "#6f6f79"; c.fillRect(126, 19.5, 92, 4); c.fillRect(221, 19.5, 23, 4);
    font(c, 16.5, "Airglow Figures", 900, -.3); word(c, "WATCH " + (st.watch + 1), 127, 43, "#f0f0f5"); dashes(c, 127, 46, 45, 1.4, 3, "#8c8c96");
    const g = c.createLinearGradient(0, 28, 0, 59); g.addColorStop(0, "#dd9a35"); g.addColorStop(1, "#a83c34"); c.fillStyle = g; c.beginPath(); c.roundRect(200, 28, 44, 31, 3); c.fill(); font(c, 21, "Airglow Head", 900, .3); word(c, st.time, 222, 51, "#fff", "center");
    font(c, 7.5, "Airglow Text", 500, .4); word(c, "ON THE GLASS", 127, 62, INK); c.fillStyle = "#a9a9b3"; c.fillRect(126, 64, 117, 11); font(c, 9.5, "Airglow Head", 900, .4); word(c, st.name, 129, 73, "#1a1d25"); dashes(c, 127, 77.5, 56, 1.4, 8, "#8c8c96");
    emblem(c, 69, 56, 45);
  }
  function tab(c, x, y, k, num, label, state, small) {                           // state: 0 off, 1 on, 2 busy
    c.save(); c.translate(x, y); c.scale(k, k); const g = c.createLinearGradient(0, 0, 84, 30), [a, b] = state === 1 ? ["#a5434b", "#7c2f3b"] : state === 2 ? ["#c8552e", "#8f3622"] : ["#8a8a94", "#565661"]; g.addColorStop(0, a); g.addColorStop(1, b);
    poly(c, [[0, 0], [47, 0], [54, 6], [66, 6], [84, 25], [84, 32], [56, 32], [50, 26], [14, 26], [0, 12]], g, "rgba(196,196,206,.35)", .8); poly(c, [[59, 27.6], [84, 27.6], [84, 32], [55, 32]], state === 2 ? "#f09a3a" : "#dca550");
    c.fillStyle = INK; c.fillRect(-5, 2, 2.4, 3); c.fillRect(-5, 7, 2.4, 3); font(c, small ? 16 : 18, "Airglow Figures", 900, -.6); word(c, num, 7, 19.5, "#f2f2f6"); font(c, 8.6, "Airglow Text", 500, .1); word(c, label, 28.5, 19.5, "#dcdce4"); c.fillStyle = "rgba(230,230,236,.7)"; c.fillRect(66, 22, 12, 2.4); c.restore();
  }
  const letters = ["S", "LF", "PT", "S1", "*S2", "#", "P1", "P2", "P3", "P4", "S1", "*S2", "*S3", "S4", "LF", "L1"];
  function ruler(c, x, y, step, level) {                                         // letters with amber blocks; `level` 0 … 1 lights them from below
    letters.forEach((l, i) => { const v = y + i * step, on = level === null ? l[0] === "*" : 1 - i / letters.length <= level; if (on || l === "#") { c.fillStyle = on ? (level === null ? "#e0b35c" : AMBER) : "#a86d38"; c.fillRect(x - 8, v - 9.5, 17, 12.6); } font(c, 10.5, "Airglow Head", 900, .5); word(c, l.replace(/[*#]/, ""), x, v, on ? "#7a5426" : "#d89a2c", "center"); });
  }
  function still(c, L, st) {
    c.clearRect(0, 0, L.W, L.H); const plate = (p, a = .9) => { const xs = p.map((q) => q[0]), g = c.createLinearGradient(Math.min(...xs), 0, Math.max(...xs), 0); g.addColorStop(0, `rgba(92,92,104,${a})`); g.addColorStop(.6, `rgba(150,150,162,${a * .86})`); g.addColorStop(1, `rgba(104,104,116,${a})`); poly(c, p, g, "rgba(206,206,216,.5)"); };
    if (L === TALL) {
      const g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, "rgba(70,72,82,.7)"); g.addColorStop(1, "rgba(40,42,52,.4)"); poly(c, [[14, 40], [40, 12], [746, 12], [788, 54], [788, 130], [776, 142], [430, 142], [408, 120], [14, 120]], g, EDGE);
      c.save(); c.translate(8, 0); c.scale(1.42, 1.42); file(c, st); c.restore();
      plate([[14, 176], [50, 176], [104, 230], [104, 640], [90, 656], [90, 748], [76, 764], [14, 764]]); c.save(); c.translate(70, 282); c.rotate(Math.PI / 2); font(c, 32, "Airglow Head", 900, 2); word(c, st.rail, 0, 0, "#d2d2da"); c.restore();
      target(c, 82, 244, 15); ruler2(c, 38, 214, st);
    } else {
      const g = c.createLinearGradient(0, 8, 0, 66); g.addColorStop(0, "rgba(70,72,82,.66)"); g.addColorStop(1, "rgba(44,46,56,.6)");
      poly(c, [[13, 32], [40, 8], [900, 13], [1545, 16], [1580, 51], [1582, 195], [1573, 200], [1564, 189], [1565, 93], [1509, 39], [1416, 38], [1408, 29], [1361, 29], [1355, 22], [600, 21], [381, 21], [367, 38], [327, 38], [305, 60], [13, 60]], g, EDGE);
      for (const x of [339, 360]) { c.strokeStyle = "#c4c4cc"; c.lineWidth = 5; c.beginPath(); c.arc(x, 26, 6, 0, 7); c.stroke(); } dashes(c, 383, 25.5, 120, 3, 21, "rgba(150,150,160,.4)");
      file(c, st);
      poly(c, [[12, 484], [52, 484], [135, 568], [135, 604], [128, 612], [128, 662], [135, 668], [135, 697], [151, 712], [150, 960], [12, 960]], "rgba(30,34,44,.62)", "rgba(150,152,164,.36)");
      plate([[14, 143], [34, 143], [79, 189], [79, 337], [68, 350], [68, 520], [82, 534], [80, 697], [60, 720], [24, 720], [24, 284], [14, 269]]); plate([[84, 639], [92, 639], [118, 667], [118, 686], [136, 704], [136, 863], [152, 879], [152, 960], [88, 960], [90, 750], [62, 722]]);
      target(c, 65, 197, 10); c.save(); c.translate(61.5, 217); c.rotate(Math.PI / 2); font(c, 16.5, "Airglow Head", 900, .85); word(c, st.rail, 0, 0, "#cfcfd8"); c.restore();
      c.fillStyle = INK; c.beginPath(); c.arc(62, 357, 5, 1.6, 4.8); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; for (const y of [375, 386]) { c.beginPath(); c.arc(60, y, 3.4, 0, 7); c.stroke(); } c.fillStyle = "rgba(210,210,220,.4)"; c.fillRect(59.5, 396, 1.6, 44);
      font(c, 7.6, "Airglow Head", 900, .7); word(c, "STATIONS", 83, 569, INK); STATIONS.forEach((s, i) => { const w = st.up[s.id] === "flight" ? 36 : 14 + noise(i + 5) * 14; c.fillStyle = st.up[s.id] === "flight" ? "#e0a94c" : "#a4a4ae"; c.fillRect(83, 573.5 + i * 11, w, 6.6); });
      ruler(c, 120, 738, 13.6, null);
      ruler(c, 1569, 236, 13.6, st.level); c.strokeStyle = "rgba(214,60,80,.7)"; c.lineWidth = 1.4; c.beginPath(); for (let y = 256; y < 560; y += 12.4) { c.moveTo(1572, y); c.lineTo(1586, y); } c.stroke();
      plate([[1590, 547], [1551, 578], [1551, 655], [1519, 688], [1519, 831], [1541, 853], [1552, 853], [1552, 960], [1590, 960]], .5);
      c.fillStyle = INK; c.beginPath(); c.arc(1526, 745, 5, 4.7, 8); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; for (const y of [761, 771]) { c.beginPath(); c.arc(1527, y, 3.4, 0, 7); c.stroke(); } c.fillStyle = "rgba(220,220,228,.5)"; c.fillRect(1526, 780, 1.6, 46);
      STATIONS.forEach((s, i) => { const x = 936 + i * 74.6, state = { water: 0, turning: 2, flight: 1 }[st.up[s.id]]; tab(c, x, 27 + i * .5, .98, String(i + 1) + s.name[0], s.name, state === 1 ? 2 : state === 2 ? 1 : 0, true); for (let k = 0; k < (state === 1 ? 3 : i % 3 ? 1 : 0); k++) { c.fillStyle = state === 1 ? "#dc9040" : "#b4b4be"; c.fillRect(x + 62, 60 + k * 7, 20, 4.6); } });
    }
    TABS.forEach(([n, label], i) => tab(c, ...L.tabs[i], L.tab, n, label, st.layers.has(label) ? 1 : 0));
    KEYS.forEach(([k], i) => { const [x, y] = L.keys[i], s = L.key, on = st.key === i; c.beginPath(); c.moveTo(x + 4, y); c.lineTo(x + s - 3, y); c.lineTo(x + s, y + 4); c.lineTo(x + s, y + s * .72); c.lineTo(x + s * .74, y + s); c.lineTo(x + 4, y + s); c.quadraticCurveTo(x, y + s, x, y + s - 4); c.lineTo(x, y + 4); c.quadraticCurveTo(x, y, x + 4, y); c.closePath(); c.fillStyle = on ? "rgba(224,176,92,.9)" : "rgba(34,20,30,.62)"; c.fill(); c.strokeStyle = on ? "#ffe6a8" : "rgba(206,196,204,.8)"; c.lineWidth = s / 20; c.stroke(); font(c, s * .46, "Airglow Figures", 900, 0); word(c, k, x + s / 2, y + s * .66, on ? "#2a1c10" : "#ececf2", "center"); c.fillStyle = INK; c.beginPath(); c.arc(x + s, y + s * .62, s * .08, 0, 7); c.fill(); });
  }
  const ruler2 = (c, x, y, st) => { for (let i = 0; i < 20; i++) { const on = st.level !== null && 1 - i / 20 <= st.level; c.fillStyle = on ? AMBER : i % 7 === 4 && st.level === null ? "#e0b35c" : "rgba(120,86,44,.8)"; c.fillRect(x - 11, y + i * 26, 22, 18); } };
  const target = (c, x, y, r) => { c.strokeStyle = "#d8d8e0"; c.lineWidth = r * .32; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.lineWidth = r * .22; c.beginPath(); c.arc(x, y, r * .42, 0, 7); c.stroke(); };

  /* ---------- a window with a caller ---------- */
  const inner = (L, id) => { const [x, y, w, h, s] = L.win[id], b = w > 400 && L === WIDE ? 14 : w > 250 ? 8 : 6; return [x + b, y + 53 * s, w - 2 * b, h - 53 * s - (w > 400 ? 16 : 10)]; };
  function win(c, L, id, name, note, speaking, picture, drop, t) {
    const [x, y, w, h, s] = L.win[id], big = id === "main"; c.save(); c.translate(0, drop * (L.H - y + 40));
    const n = 7 * s, frame = [[x + 8 * s, y], [x + w - 9 * s, y], [x + w, y + 9 * s], [x + w, y + h - 4], [x + w - 4, y + h], [x + n + 4, y + h], [x + n, y + h - 4], [x + n, y + 77 * s], [x, y + 68 * s], [x, y + 13 * s], [x + n, y + 7 * s]];
    poly(c, frame, big ? "rgba(74,76,88,.86)" : "rgba(98,70,82,.74)"); const [ix, iy, iw, ih] = inner(L, id); c.drawImage(picture, ix, iy, iw, ih); poly(c, frame, null, "rgba(216,214,224,.86)", big ? 2.2 : 2.6);
    poly(c, [[x + 14 * s, y + 5 * s], [x + 27 * s, y + 5 * s], [x + 24 * s, y + 15 * s], [x + 13 * s, y + 25 * s], [x + 10 * s, y + 23 * s]], "#eaa52a"); const bars = big || id === "r1" ? 3 : 1, right = x + w - 15 * s, seg = Math.min(30, w * .13);
    dashes(c, x + 30 * s, y + 7.5 * s, Math.min(146 * s, w - 48 * s - bars * (seg + 2)), 3 * s, x, "#a9a9b4"); for (let i = 0; i < bars; i++) { c.fillStyle = i < bars - 2 || bars === 1 ? "#ececf2" : AMBER; c.fillRect(right - (bars - i) * (seg + 2), y + 6 * s, seg, 6 * s); }
    const hx = x + 13 * s, hy = y + 21 * s, hh = 25 * s; poly(c, [[hx + 5, hy], [right, hy], [right, hy + hh], [hx, hy + hh], [hx, hy + 5]], big ? "rgba(26,28,36,.86)" : "rgba(80,26,38,.8)", ORANGE, 1.9); c.fillStyle = "#fff"; c.fillRect(right - 2, hy - 2, 4, 4); c.fillRect(right - 2, hy + hh - 2, 4, 4);
    font(c, 23.5 * s, "Airglow Head", 900, .9 * s); let head = "SURVEY LINE OPEN"; if (c.measureText(head).width > right - hx - 14) head = "LINE OPEN"; word(c, head, hx + 9 * s, hy + 20.5 * s, "#e6e4ec");
    const q = big ? s : s * .8, tx = x + w - (big ? 30 : 20) * s; c.globalAlpha = .82; font(c, 15 * q, "Airglow Text", 500, .6); word(c, note, tx, iy + 26 * q, INK, "right"); c.fillStyle = INK; c.fillRect(tx - 54 * q, iy + 36 * q, 54 * q, 1.4); c.globalAlpha = 1;
    font(c, 10.5 * q + 1, "Airglow Head", 900, .5); const nw = c.measureText(name).width + 10; c.fillStyle = "rgba(196,196,206,.86)"; c.fillRect(tx - nw, iy + 43 * q, nw, 14 * q); word(c, name, tx - 5, iy + 54 * q, "#14171f", "right");
    c.fillStyle = "rgba(230,228,236,.75)"; for (const [a, b] of [[.03, .2], [.24, .3], [.74, .8], [.83, .97]]) c.fillRect(x + n + (w - n) * a, y + h - 6 * s, (w - n) * (b - a), 2.4 * s);
    if (speaking) { c.fillStyle = AMBER; const m = Math.floor(iw / 9); for (let i = 0; i < m; i++) { const v = (6 + 22 * Math.abs(Math.sin(t * 7 + i * 1.7) * Math.sin(t * 3.1 + i * .6))) * s * (big ? 1 : .6); c.fillRect(ix + 6 + i * 9 - (iw % 9) / -2, iy + ih - 8 - v, 3.4, v); } }
    c.restore();
  }

  /* ---------- what the tabs put on the map ---------- */
  const sunNow = (h, day) => [23.44 * Math.sin((day - 80) / 365.25 * 2 * Math.PI), ((12 - h) * 15 + 540) % 360 - 180];
  const LAYERS = {
    Grid(c, L) { c.strokeStyle = "rgba(200,40,66,.22)"; c.lineWidth = 1; c.beginPath(); for (let lon = -180; lon <= 180; lon += 15) { const [x] = place(L, [0, lon]); c.moveTo(x, L.top); c.lineTo(x, L.end); } for (let lat = -45; lat <= 75; lat += 15) { const y = place(L, [lat, 0])[1]; c.moveTo(0, y); c.lineTo(L.W, y); } c.stroke(); },
    Tropics(c, L) { font(c, 11 * Math.min(2, L.tab), "Airglow Text", 500, 1); c.setLineDash([9, 6]); for (const [lat, name] of [[66.56, "Arctic Circle"], [23.44, "Tropic of Cancer"], [0, "Equator"], [-23.44, "Tropic of Capricorn"]]) { const y = place(L, [lat, 0])[1]; c.strokeStyle = "rgba(255,150,166,.7)"; c.lineWidth = lat ? 1.2 : 2; c.beginPath(); c.moveTo(0, y); c.lineTo(L.W, y); c.stroke(); word(c, name, L.W * .5, y - 5, ROSE, "center"); } c.setLineDash([]); },
    Hours(c, L, g) { font(c, 11 * Math.min(1.8, L.tab), "Airglow Text", 500, .3); for (let z = -11; z <= 12; z += L.tab > 1 ? 2 : 1) { const [x] = place(L, [0, z * 15]); c.fillStyle = z % 2 ? "rgba(255,120,140,.07)" : "rgba(0,0,0,.12)"; c.fillRect(x - 7.5 * L.DEG, L.top, 15 * L.DEG, L.end - L.top); word(c, clock(g.at + z), x, L.top + 24 * Math.min(1.6, L.tab), ROSE, "center"); } },
    Night(c, L, g, day) { const [sl, so] = sunNow(g.at, day), up = Math.abs(sl) < .5 ? .5 : sl; c.beginPath(); for (let x = -4; x <= L.W + 4; x += 8) { const lon = (x - L.X0) / L.DEG, lat = Math.atan(-Math.cos((lon - so) * RAD) / Math.tan(up * RAD)) / RAD; c.lineTo(x, place(L, [lat, 0])[1]); } c.lineTo(L.W + 4, up > 0 ? 3000 : -2000); c.lineTo(-4, up > 0 ? 3000 : -2000); c.closePath(); c.fillStyle = "rgba(4,6,14,.58)"; c.fill(); c.strokeStyle = "rgba(255,180,190,.7)"; c.lineWidth = 1.4; c.stroke(); },
    Sun(c, L, g, day) { const [x, y] = place(L, sunNow(g.at, day)), r = 12 * Math.min(2, L.tab); c.strokeStyle = AMBER; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.moveTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4); c.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9); } c.stroke(); },
    Winds(c, L, g, day, t) { c.strokeStyle = "rgba(255,170,184,.55)"; c.lineWidth = 1.5; c.beginPath(); for (let lat = -40; lat <= 70; lat += 10) for (let i = 0; i < 26; i++) { const a = Math.abs(lat), east = a > 30 && a < 62 ? 1 : -1, d = (t * 1.6 * east + i * 14 + lat * 3.7) % 364, lon = ((d + 364) % 364) - 182, [x, y] = place(L, [lat, lon]), s = (a % 30 === 0 ? 5 : 12) * Math.min(1.6, L.tab), v = (lat > 0 ? 1 : -1) * (a < 30 ? .35 : -.25) * s; c.moveTo(x, y); c.lineTo(x + east * s, y + v); c.moveTo(x + east * s * .6, y + v * .6 - 3); c.lineTo(x + east * s, y + v); c.lineTo(x + east * s * .6, y + v * .6 + 3); } c.stroke(); },
    Ranges(c, L, g) { font(c, 11 * Math.min(1.8, L.tab), "Airglow Text"); for (let r = 1000; r <= 4000; r += 1000) { c.strokeStyle = "rgba(240,200,58,.5)"; c.lineWidth = 1.2; curve(c, L, ring(g.place, r)); const [x, y] = place(L, CORE.from(g.place, r, 180)); word(c, r + " km", x, y - 4, "#f0d890", "center"); } },
  };
  function curve(c, L, points) { c.beginPath(); let last = null; for (const p of points) { const [x, y] = place(L, p); if (last === null || Math.abs(x - last) > 180 * L.DEG) c.moveTo(x, y); else c.lineTo(x, y); last = x; } c.stroke(); }
  const crossings = (g) => {                                                    // where two rings cross: a walk round one ring, looking for the other
    const out = []; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const a = POSTS[i], b = POSTS[j], ra = g.radius(a.id), rb = g.radius(b.id); if (!ra || !rb) continue; let was = null, before = null; for (const p of ring(a.at, ra, 240)) { const d = km(p, b.at) - rb; if (was !== null && d * was < 0) { const k = was / (was - d); out.push([before[0] + (p[0] - before[0]) * k, before[1] + (Math.abs(p[1] - before[1]) > 180 ? 0 : (p[1] - before[1]) * k)]); } was = d; before = p; } } return out; };

  function post(c, L, p, label) { const [x, y] = place(L, p.at), k = Math.min(1.7, L.tab); c.strokeStyle = "#fff"; c.lineWidth = 1.8 * k; c.strokeRect(x - 5 * k, y - 5 * k, 10 * k, 10 * k); c.fillStyle = "#fff"; c.fillRect(x - 1.6 * k, y - 1.6 * k, 3.2 * k, 3.2 * k); const right = x < L.W * .55; font(c, 13 * k, "Airglow Text", 500, .3); c.lineWidth = 4; c.strokeStyle = "rgba(16,10,16,.85)"; c.textAlign = right ? "left" : "right"; const tx = x + (right ? 10 : -10) * k; for (const [i, t] of label.entries()) { c.strokeText(t, tx, y + 4 + i * 14 * k); word(c, t, tx, y + 4 + i * 14 * k, i ? ROSE : "#fff", right ? "left" : "right"); } }
  function ship(c, L, at, to) { const [x, y] = place(L, at), k = Math.min(1.7, L.tab), [u, v] = place(L, to); c.save(); c.translate(x, y); c.rotate(Math.atan2(v - y, u - x)); poly(c, [[13 * k, 0], [-6 * k, 7 * k], [-2 * k, 0], [-6 * k, -7 * k]], AMBER); c.restore(); font(c, 13 * k, "Airglow Text"); c.strokeStyle = "rgba(16,10,16,.85)"; c.lineWidth = 4; c.textAlign = "center"; c.strokeText("Airglow", x, y + 24 * k); word(c, "Airglow", x, y + 24 * k, "#ffe6a8", "center"); }

  function red(c, L, st) {                                                      // light bars, small signs and the log, over the whole sheet
    const bar = (y, h, a) => { c.fillStyle = `rgba(150,16,40,${a})`; c.fillRect(L === WIDE ? 60 : 0, y, L.W, h); }; if (st.layers.has("Bars")) {
      if (L === WIDE) { bar(165, 11, .62); bar(163, 1.5, .9); bar(803, 2.5, .9); bar(883, 2, .8); for (let i = 0; i < 6; i++) { c.fillStyle = "rgba(190,24,50,.45)"; c.fillRect(1400, 731 + i * 16, 60 + noise(i) * 110, 1.6); } } else { bar(150, 9, .6); bar(900, 3, .8); }
      for (const [x, y] of L.bars) { c.fillStyle = "#f4d4dc"; const k = L === WIDE ? 1 : 1.2; c.fillRect(x, y, 9 * k, 34 * k); c.fillRect(x + 13 * k, y, 9 * k, 34 * k); }
    }
    if (st.layers.has("Log") && L === WIDE) { c.fillStyle = "rgba(222,40,68,.8)"; font(c, 13, "Airglow Text", 500, 9); word(c, "WIND SW 4", 318, 169, "#ff9aa8"); c.globalAlpha = .6; [[272, 226, "BAROMETER 1021"], [60, 291, "WAVES 1.4 M FROM THE WEST"], [18, 306, "CLOUD LOW IN THE EAST"], [18, 326, "SONDE 7 UP 0410"], [18, 348, "SEA 16"], [18, 434, "WARMER"], [18, 497, "SALT 35"], [18, 520, "NO ICE SEEN"], [280, 262, "EBB 0512"]].forEach(([x, y, s]) => word(c, s, x, y, "#e0354f")); c.globalAlpha = 1; font(c, 9.5, "Airglow Text", 500, .6); [[1042, 727, "NOTES OF THE WATCH"], [1042, 737, "low note, one tone, no second voice, felt more than heard"], [1042, 746, "three posts have it on paper, one of them has goats. it travels 1080 km in an hour"], [1042, 762, "the sea is flat, nothing else to write"]].forEach(([x, y, s]) => word(c, s, x, y, "#ff5a70"));
      c.strokeStyle = ROSE; c.lineWidth = 2; c.strokeRect(1377, 191, 14, 14); c.fillStyle = ROSE; c.fillRect(1382, 196, 4, 4); c.beginPath(); c.moveTo(1498, 186); c.lineTo(1505, 194); c.lineTo(1512, 186); c.stroke(); c.strokeStyle = "rgba(200,30,54,.8)"; c.beginPath(); c.moveTo(1497, 152); c.lineTo(1497, 200); c.moveTo(1513, 152); c.lineTo(1513, 200); c.stroke(); font(c, 12, "Airglow Figures", 900, 1); word(c, "100", 1467, 238, ROSE); word(c, "3", 1426, 196, ROSE); }
  }

  /* ---------- the ground seen from the ship: a plane in perspective ---------- */
  function ground(L) {                                                         // 3 x 3 matrix from px of the town (1500 x 1200) to px of the sheet
    const tall = L === TALL, yaw = (tall ? -14 : -24) * RAD, pitch = 44 * RAD, D = 1500, f = tall ? 1500 : 1640, cx = L.W * (tall ? .5 : .53), cy = L.H * (tall ? .46 : .56), cs = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const T = [[cs, -sn, -750 * cs + 600 * sn], [sn, cs, -750 * sn - 600 * cs]], row = (a) => T[0].map((_, i) => a[0] * T[0][i] + a[1] * T[1][i] + (i === 2 ? a[2] : 0));
    return [row([f, -cx * sp, cx * D]), row([0, f * cp - cy * sp, cy * D]), row([0, -sp, D])];
  }
  const through = (m, x, y) => { const w = m[2][0] * x + m[2][1] * y + m[2][2]; return [(m[0][0] * x + m[0][1] * y + m[0][2]) / w, (m[1][0] * x + m[1][1] * y + m[1][2]) / w, w]; };
  const invert = (m) => { const [[a, b, c], [d, e, f], [g, h, i]] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [[A / D, (c * h - b * i) / D, (b * f - c * e) / D], [B / D, (a * i - c * g) / D, (c * d - a * f) / D], [C / D, (b * g - a * h) / D, (a * e - b * d) / D]]; };
  const css = (m, k = 1) => { const n = m[2][2], v = (r, c) => +(m[r][c] / n).toPrecision(9); return `matrix3d(${v(0, 0) * k},${v(1, 0) * k},0,${v(2, 0)},${v(0, 1) * k},${v(1, 1) * k},0,${v(2, 1)},0,0,1,0,${v(0, 2) * k},${v(1, 2) * k},0,1)`; };   // k: px of the page for each px of the sheet

  function town(c, L, st, t) {
    const { game: g } = st, m = ground(L), [sx, sy] = g.source, live = ["look", "found", "keeper"].includes(g.phase), near = Math.max(.35, 1 - g.off);
    c.fillStyle = "#e8eef8"; for (let i = 0; i < 26; i++) for (let j = 0; j < 20; j++) { const u = i / 25, v = j / 19, d = Math.hypot(u - sx, (v - sy) * .8), a = live ? Math.sin(d * 46 - t * 5) * Math.exp(-d * 2.6) : 0, [x, y] = through(m, u * 1500, v * 1200); if (x < -10 || x > L.W + 10 || y < 100 || y > L.H) continue; c.globalAlpha = .5 + .5 * Math.max(0, a); const r = (2.2 + 2.6 * Math.max(0, a)) * Math.min(1.7, L.tab); c.fillRect(x - r / 2, y - r / 2 - a * 7, r, r); }
    c.globalAlpha = 1; if (!live && g.phase !== "quiet") return; const spot = (r) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * Math.PI, [x, y] = through(m, g.sight[0] * 1500 + Math.cos(a) * r, g.sight[1] * 1200 + Math.sin(a) * r); c.lineTo(x, y); } }, k = Math.min(1.8, L.tab);
    const found = g.phase !== "look", ink = found ? AMBER : "#fff"; if (live) for (let i = 0; i < 3; i++) { const p = (t * .55 + i / 3) % 1; spot(52 + p * 130 * near); c.strokeStyle = `rgba(240,200,58,${(1 - p) * g.loud})`; c.lineWidth = 2.4 * k; c.stroke(); }
    spot(52); c.strokeStyle = "rgba(8,10,14,.7)"; c.lineWidth = 6 * k; c.stroke(); c.strokeStyle = ink; c.lineWidth = 2.4 * k; c.stroke(); const [x, y] = through(m, g.sight[0] * 1500, g.sight[1] * 1200), s = 74 * k; c.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * s * .72, y + b * s * .6); c.lineTo(x + a * s, y + b * s * .85); } c.stroke();
    const label = found ? g.watch.what.replace(/^the /, "").toUpperCase() : "LOUDNESS " + Math.round(g.loud * 100); font(c, 16 * k, "Airglow Head", 900, 1); const w = c.measureText(label).width + 14 * k; c.fillStyle = found ? AMBER : "rgba(18,22,30,.86)"; c.fillRect(x - w / 2, y + s * .9, w, 22 * k); word(c, label, x, y + s * .9 + 16.5 * k, found ? "#241a08" : "#fff", "center");
  }

  /* ---------- everything that moves, on its own canvas over map and town ---------- */
  function live(c, L, st) {
    const { game: g, push, t } = st; c.clearRect(0, 0, L.W, L.H);
    if (push < 1) {
      c.save(); c.translate(-push * L.W * 1.12, 0); red(c, L, st); c.save(); c.beginPath(); c.rect(0, L.top, L.W, L.end - L.top); c.clip();
      for (const [, name] of TABS) if (st.layers.has(name) && LAYERS[name]) LAYERS[name](c, L, g, st.day, t);
      if (g.phase === "rings" || g.phase === "orbit") {
        const met = g.met; for (const p of POSTS) { const r = g.radius(p.id); if (!r) continue; c.lineWidth = 5.5; c.strokeStyle = "rgba(20,8,14,.55)"; const points = ring(p.at, r); curve(c, L, points); c.lineWidth = met ? 3.4 : 2.6; c.strokeStyle = met ? AMBER : "#ffd7dd"; curve(c, L, points); }
        for (const p of crossings(g)) { const [x, y] = place(L, p); c.fillStyle = met ? "#fff" : AMBER; c.beginPath(); c.arc(x, y, 5 * Math.min(1.7, L.tab), 0, 7); c.fill(); c.strokeStyle = "#1a0c12"; c.lineWidth = 1.4; c.stroke(); }
        if (met) { const [x, y] = place(L, g.watch.at), a = (t * .8) % 1; c.strokeStyle = `rgba(255,236,170,${1 - a})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 10 + a * 46, 0, 7); c.stroke(); }
      }
      for (const p of POSTS) if (g.asked.includes(p.id) || st.layers.has("Posts")) post(c, L, p, g.asked.includes(p.id) ? [p.post, clock(g.heard[p.id])] : [p.post]);
      if (g.phase === "fly" || g.phase === "lift") { c.strokeStyle = "rgba(255,230,168,.6)"; c.lineWidth = 2; c.setLineDash([7, 6]); curve(c, L, Array.from({ length: 41 }, (_, i) => CORE.along(SHIP, g.watch.at, i / 40))); c.setLineDash([]); post(c, L, { at: g.watch.at }, [g.watch.town]); }
      if (st.layers.has("Our ship") || g.phase === "fly") ship(c, L, g.place, g.flown < 1 ? g.watch.at : SHIP); c.restore(); c.restore();
    }
    if (push > 0) { c.save(); c.translate((1 - push) * L.W * 1.12, 0); c.beginPath(); c.rect(0, 0, L.W, L.H); c.clip(); town(c, L, st, t); c.restore(); }
    for (const w of st.wins) if (w.drop < 1) win(c, L, w.slot, w.name, w.note, w.speaking, w.picture, w.drop, t);
  }
  return { WIDE, TALL, TABS, KEYS, still, live, inner, ground, through, invert, css, place, crossings, sunNow, emblem, font, word, poly, dashes };
})();
