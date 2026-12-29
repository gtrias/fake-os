/* What is written on the glass. The wide layout has the places of the frames, in their 1920 × 1080;
   the narrow one is this tribute's, in units that are pixels at 360 wide. */
const VISOR = (() => {
  const { max, min, sin, cos, PI, round } = Math, T = LETTERS.draw;
  const GOLD = "#d8b818", DIM = "#8a6e1c", TEXT = "#d8d8d8", SHIP_TEXT = "#b9c2c2", CYAN = "#50c0d8", PINK = "#e07880", RED = "#e06a64", MINT = "#70c8a8";
  const LEGEND = {
    lines: [["power", "POWER", "#48f848"], ["fuel", "FUEL", "#f83838"], ["cool", "COOLING", "#68d8f8"], ["air", "AIR", "#f060f0"], ["core", "CORE", "#7000f8"]],
    frame: [["rib", "RIB", "#f08a1c"], ["joint", "JOINT", "#f8d830"], ["heavy", "HEAVY PLATE", "#48a8f0"], ["light", "LIGHT PLATE", "#f0f4f4"]],
    loose: [["common", "COMMON", "#d8a020"], ["unit", "UNIT", "#f07818"], ["cargo", "CARGO", "#86c820"], ["unlisted", "NOT ON THE LIST", "#f878a8"]]
  };
  const TABS = [["frame", "FRAME"], ["lines", "LINES"], ["loose", "LOOSE"]];
  const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, percent = (v) => round(v * 100) + "%";

  const rect = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); }, frame = (c, x, y, w, h, color, line = 2) => { c.strokeStyle = color; c.lineWidth = line; c.strokeRect(x, y, w, h); };
  const path = (c, points, color, line = 2) => { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = color; c.lineWidth = line; c.lineJoin = "miter"; c.lineCap = "butt"; c.stroke(); };
  /* Square brackets around a field: open to each other. */
  const brackets = (c, x0, y0, x1, y1, color, line = 1.4, foot = 4) => { path(c, [[x0 + foot, y0], [x0, y0], [x0, y1], [x0 + foot, y1]], color, line); path(c, [[x1 - foot, y0], [x1, y0], [x1, y1], [x1 - foot, y1]], color, line); };
  const bar = (c, x, y, w, h, part) => { rect(c, x, y, w, h, "rgba(20,20,24,.28)"); rect(c, x - 1.5, y - 1.5, w * part + 3, h + 3, "rgba(216,184,24,.18)"); rect(c, x, y, w * part, h, GOLD); };
  const dashes = (c, x, y, w, h, n, pitch, part, color) => { for (let i = 0; i < n; i++) rect(c, x + i * pitch, y, w, h, i < Math.ceil(part * n - .01) ? color : "rgba(160,140,60,.25)"); };
  const skin = (c, x, y, h, w, pitch, left) => { for (let i = 0; i < left; i++) rect(c, x + i * pitch, y, w, h, i < 2 ? "#e0686a" : "#d0b230"); };
  const key = (c, x, y, w, h, name) => { c.beginPath(); c.roundRect(x, y, w, h, w * .15); c.fillStyle = "rgba(232,232,232,.94)"; c.fill(); T(c, name, x + w / 2, y + h * .3, { cap: h * .4, step: h * .4, align: "center", color: "#6c6c6c", glow: 0 }); };
  const house = (c, x, y, s) => path(c, [[x - s, y + s], [x - s, y - s * .1], [x, y - s], [x + s, y - s * .1], [x + s, y + s], [x + s * .36, y + s], [x + s * .36, y + s * .2], [x - s * .36, y + s * .2], [x - s * .36, y + s], [x - s, y + s]], GOLD, s * .15);
  const coin = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.moveTo(x - r * .5, y + r * .5); c.lineTo(x, y - r * .5); c.lineTo(x + r * .5, y + r * .5); c.strokeStyle = TEXT; c.lineWidth = r * .24; c.stroke(); };

  /* Rim of the helmet: four dark corners, a bolt in each, and less light towards the edge. */
  const rim = (c, W, H, k) => {
    const g = c.createRadialGradient(W / 2, H * .48, H * .42, W / 2, H * .48, W * .62); g.addColorStop(0, "rgba(0,0,12,0)"); g.addColorStop(.72, "rgba(0,0,12,.34)"); g.addColorStop(1, "rgba(0,0,12,.86)"); rect(c, 0, 0, W, H, g);
    const corner = (fx, fy, points, bolt) => {
      c.save(); c.translate(fx ? W : 0, fy ? H : 0); c.scale(fx ? -k : k, fy ? -k : k);
      c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); const f = c.createLinearGradient(0, 0, 170, 170); f.addColorStop(0, "#04060c"); f.addColorStop(1, "#0b0f16"); c.fillStyle = f; c.fill();
      path(c, points.slice(1, -1), "rgba(130,150,160,.2)", 3); path(c, points.slice(1, -1).map(([x, y]) => [x - 12, y - 12]), "rgba(0,0,0,.6)", 8);
      const [x, y, r] = bolt, six = (q) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + cos(i * PI / 3 + .2) * q, y + sin(i * PI / 3 + .2) * q); c.closePath(); }; six(r); c.fillStyle = "#141a22"; c.fill(); six(r * .72); c.fillStyle = "#0a0e14"; c.fill(); six(r); c.strokeStyle = "rgba(150,165,175,.22)"; c.lineWidth = 2; c.stroke(); c.restore();
    };
    corner(0, 0, [[0, 0], [246, 0], [206, 44], [132, 98], [84, 176], [44, 232], [16, 330], [0, 372]], [52, 48, 32]); corner(1, 0, [[0, 0], [214, 0], [182, 52], [118, 108], [76, 186], [30, 262], [10, 350], [0, 380]], [56, 46, 32]);
    corner(0, 1, [[0, 0], [204, 0], [176, 58], [108, 120], [70, 196], [26, 286], [0, 330]], [46, 44, 28]); corner(1, 1, [[0, 0], [226, 0], [204, 74], [176, 176], [96, 214], [40, 292], [12, 380], [0, 420]], [92, 104, 46]);
  };

  const beam = (c, v, k) => {
    const [x, y] = v.cut.at, [tx, ty] = v.cut.from; c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
    path(c, v.cut.trail, "rgba(255,120,20,.55)", 9 * k); path(c, v.cut.trail, "rgba(255,226,150,.9)", 3 * k);
    for (const s of [-1, 1]) for (const [w0, w1, col] of [[34, 8, "rgba(255,96,10,.22)"], [18, 4, "rgba(255,160,60,.6)"], [9, 2, "rgba(255,248,225,1)"]]) { const ey = y + s * 11 * k, dx = tx - x, dy = ty - ey, l = Math.hypot(dx, dy), nx = -dy / l * k / 2, ny = dx / l * k / 2; c.beginPath(); c.moveTo(tx + nx * w0, ty + ny * w0); c.lineTo(x + nx * w1, ey + ny * w1); c.lineTo(x - nx * w1, ey - ny * w1); c.lineTo(tx - nx * w0, ty - ny * w0); c.closePath(); c.fillStyle = col; c.fill(); }
    const f = c.createRadialGradient(x, y, 0, x, y, 120 * k); f.addColorStop(0, "rgba(255,210,120,.95)"); f.addColorStop(.18, "rgba(255,130,30,.5)"); f.addColorStop(1, "rgba(255,80,0,0)"); c.fillStyle = f; c.fillRect(x - 130 * k, y - 130 * k, 260 * k, 260 * k);
    for (let i = 0; i < 170; i++) { const q = (v.time * (1.1 + (i % 5) * .22) + i * .618) % 1, a = (i % 4 ? PI / 2 : -PI / 2) + ((i * .377) % 1 - .5) * .62, r = q * (150 + (i * 53) % 210) * k, l = (14 + (i % 6) * 7) * k * (1 - q * .4); c.beginPath(); c.moveTo(x + cos(a) * r, y + sin(a) * r); c.lineTo(x + cos(a) * (r + l), y + sin(a) * (r + l)); c.strokeStyle = `rgba(255,${190 - q * 90 | 0},${90 - q * 70 | 0},${1 - q})`; c.lineWidth = (3.4 - 1.6 * q) * k; c.stroke(); }
    c.restore();
  };

  /* Dots over the parts that can be aimed at; the one under the pointer shows its name. */
  const dots = (c, v, k) => { for (const [id, x, y] of v.spots) if (id !== v.aim) { const on = id === v.hover, r = (on ? 9 : 5) * k; c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = GOLD; c.lineWidth = 1.6 * k; c.globalAlpha = on ? 1 : .8; c.stroke(); c.beginPath(); c.arc(x, y, 1.8 * k, 0, 7); c.fillStyle = "#f4d428"; c.fill(); c.globalAlpha = 1; if (on) { const n = SHIP.PARTS[id].name, w = LETTERS.width(n, 11 * k, 11.6 * k); rect(c, x + 16 * k, y - 11 * k, w + 12 * k, 22 * k, "rgba(0,0,12,.6)"); T(c, n, x + 22 * k, y - 5.5 * k, { cap: 11 * k, step: 11.6 * k, color: GOLD }); } } };

  /* The five squares: which lines of a joint still hold something. Unknown until it was seen through the sounder. */
  const five = (c, g, id, x, y, s, pitch, coloured) => SHIP.LINES.forEach((l, i) => { const p = SHIP.PARTS[id], known = SHIP.known(g, id), full = known && p.lines.includes(l) && g.level[l] > 0; frame(c, x + i * pitch + .7, y + .7, s - 1.4, s - 1.4, "rgba(150,158,160,.6)", 1.2); if (full) rect(c, x + i * pitch, y, s, s, coloured ? LEGEND.lines[i][2] : CYAN); else if (!known) T(c, "?", x + i * pitch + s / 2, y + s * .22, { cap: s * .58, step: s * .5, align: "center", color: "#a8b0b0", glow: 0 }); });
  const held = (g, id) => { const p = SHIP.PARTS[id]; return p.kind === "valve" ? g.level[p.line] : 1 - (g.cut[id] ?? 0); };
  const mass = (g) => SHIP.MASS - SHIP.JOINTS.reduce((s, j) => s + (SHIP.gone(g, j) ? SHIP.PARTS[j].kg : 0), 0);

  /* ================= as in the frames ================= */
  const wide = (c, g, v) => {
    const small = { cap: 12, step: 13.2, color: TEXT };
    T(c, time(g.clock), 961, 28, { ...small, step: 12, align: "center" });
    T(c, "WENDLETRAP", 581, 68, { cap: 11.4, own: true, color: SHIP_TEXT, weight: 1.6 }); T(c, `RISK ${SHIP.risk(g)} - HERON - BEACON TENDER`, 1340, 68, { cap: 11.4, own: true, align: "right", color: SHIP_TEXT, weight: 1.6 });
    rect(c, 580, 95, 761, 19, "rgba(66,74,74,.62)"); rect(c, 577, 92, 767, 25, "rgba(216,184,24,.1)"); frame(c, 581, 96, 759, 17, GOLD, 2.2); brackets(c, 572, 92, 1349, 116.5, DIM); if (v.done > .004) rect(c, 588, 100, 745 * v.done, 9, GOLD);
    for (const s of [0, 1]) { const x = s ? 1775 : 145.6, d = s ? 1 : -1; path(c, [[x + d * 59, 300.6], [x, 300.6], [x, 780], [x + d * 59, 780]], DIM, 1.5); for (let i = 0; i < 12; i++) { const y = 346 + (i + (v.roll % 1 + 1) % 1 - .5) * 35.3; path(c, [[x, y], [x + d * 16.6, y]], DIM, 1.5); } }
    T(c, `${v.speed.toFixed(2)}  M/S`, 146, 786, { cap: 12, step: 10.7, align: "right" }); T(c, "JETS", 146, 810.6, { cap: 12, step: 12.1, align: "right" });
    T(c, "+", 22, 831, { cap: 11, step: 10 }); dashes(c, 35, 834, 15, 6, 4, 16.9, 1, GOLD); T(c, "100%", 146, 830.6, { cap: 11.6, step: 10.8, align: "right" });
    const air = g.level.air > 0 && !g.away.lantern, col = air ? MINT : RED; rect(c, 1649, 786, 187, 27, air ? "rgba(30,70,60,.4)" : "rgba(90,30,28,.4)"); frame(c, 1649, 786, 187, 27, col, 2); T(c, air ? "AIR INSIDE" : "VACUUM", 1742.5, 793, { cap: 12.8, step: 13.2, align: "center", color: air ? "#cfe6dc" : "#e4cccc" });
    T(c, "SOUNDER", 525, 974, { ...small, align: "right" }); T(c, "HELMET LAMP", 525, 1004, { ...small, align: "right" }); brackets(c, 538, 969, 581, 992.6, DIM); brackets(c, 538, 999, 581, 1022, DIM); key(c, 547, 968, 26, 26, "X"); key(c, 547, 1001.5, 26, 19.5, "L"); if (v.lamp) rect(c, 584, 1002, 3, 18, GOLD);
    for (const [name, x, y, at] of [["SELF", 799, 974, 810], ["SKIN", 799, 999, 810], ["GAS", 1123, 974, 971], ["AIR", 1123, 999, 971]]) { const row = y === 974 ? 972 : 1002; T(c, name, x, y, { ...small, step: 13, align: at === 810 ? "right" : "left" }); brackets(c, at, row - 2, at + 140, row + 19, GOLD, 1.5); if (name === "SKIN") skin(c, 815.6, row, 16.5, 8.8, 9.95, g.skin); else bar(c, at + 5, row, 129.6, 16.5, name === "AIR" ? g.breath : name === "GAS" ? v.gas : 1); }
    key(c, 1393, 933.5, 26, 26, "C"); T(c, g.wide ? "WIDE FLAME" : "THIN FLAME", 1425, 940, { ...small, step: 13.1 }); T(c, "TORCH HEAT", 1437, 971, { ...small, step: 12.1, align: "right" });
    rect(c, 1445, 970, 184, 16, "rgba(20,20,24,.35)"); if (g.heat) rect(c, 1447, 971, 180 * g.heat, 14, g.hot ? PINK : GOLD); brackets(c, 1442, 968.5, 1632, 987, DIM); for (const x of [1490, 1537, 1584]) path(c, [[x, 970], [x, 985]], DIM, 1.4);
    const tool = v.aim && SHIP.PARTS[v.aim].kind !== "joint" ? "HAND" : "TORCH"; T(c, "+", 1409, 998, { cap: 10, step: 9 }); dashes(c, 1423, 999.7, 14, 5.4, 4, 15.9, 1, GOLD); T(c, "100%", 1494, 997, { cap: 10.4, step: 10.6 }); path(c, [[1404, 1010], [1404, 1012.6], [1544, 1012.6], [1544, 1010]], GOLD, 1.4); T(c, tool, 1405, 1017, { cap: 12, step: 12.1 });
    if (v.aim) wideCard(c, g, v); else { path(c, [[949, 528], [923, 528], [923, 552.5], [949, 552.5]], "#c08c08", 2.2); path(c, [[973, 528], [998, 528], [998, 552.5], [973, 552.5]], "#c08c08", 2.2); house(c, ...v.home, 21); }
    c.beginPath(); c.arc(960.6, 540, v.cut ? 0 : 2.8, 0, 7); c.fillStyle = "#f0c800"; c.fill();
    if (v.found) { c.beginPath(); c.arc(1773, 84, 23, 0, 7); c.fillStyle = "#e0b010"; c.fill(); frame(c, 1761, 77, 24, 14, "#1a1608", 3); rect(c, 1770, 73, 6, 4, "#1a1608"); path(c, [[1807, 52], [1822, 52], [1818, 70]], "#e0b010", 4); }
  };
  const wideCard = (c, g, v) => {
    const p = SHIP.PARTS[v.aim], joint = p.kind === "joint";
    if (joint) { rect(c, 887, 668.5, 149, 24, "rgba(6,14,20,.66)"); frame(c, 887, 668.5, 149, 24, CYAN, 1.8); T(c, p.to, 961.5, 674, { cap: 11.6, step: 13, align: "center", color: CYAN }); }
    rect(c, 769, 700, 384, 55.5, "rgba(6,6,14,.66)"); brackets(c, 770, 700.5, 1152, 755, "#b0861a");
    T(c, p.name, 784, 706, { cap: 11, step: 11.35, color: GOLD }); T(c, `${mass(g)} kg [${p.kg} kg]`, 784, 722, { cap: 10.4, step: 11.35 });
    if (joint) { T(c, "INSIDE", 784, 738.3, { cap: 10.6, step: 10.6 }); five(c, g, v.aim, 862, 738, 11.6, 14.1); } else if (p.kind === "valve") T(c, p.line === "power" ? (g.level.power ? "SWITCHED ON" : "SWITCHED OFF") : p.line === "core" ? `HEAT ${percent(g.level.core)}` : `HOLDS ${percent(g.level[p.line])}`, 784, 738.3, { cap: 10.6, step: 10.6 }); else T(c, p.family, 784, 738.3, { cap: 10.6, step: 10.6 });
    frame(c, 1047.7, 723, 81, 10, "#b0861a", 1.5); rect(c, 1049.7, 725, 77 * held(g, v.aim), 6.4, PINK); rect(c, 1065, 722.5, 1.5, 11, "#b0861a"); T(c, `${round(v.near)}m`, 961, 766.6, { cap: 11, step: 12.4, align: "center" });
    if (!v.cut) { path(c, [[949, 528], [923, 528], [923, 552.5], [949, 552.5]], "#c08c08", 2.2); path(c, [[973, 528], [998, 528], [998, 552.5], [973, 552.5]], "#c08c08", 2.2); }
  };
  const wideSounder = (c, g, v) => {
    const white = "#f8f8f8", dark = "rgba(32,32,32,.9)"; rect(c, 280.6, 30, 169, 40, dark); T(c, "SOUNDER", 365.5, 35, { cap: 15, step: 16, align: "center", color: white, weight: 2.6, glow: 0 }); T(c, "+", 286, 55, { cap: 10, step: 10, color: white, glow: 0 }); dashes(c, 308, 58, 19, 5.6, 4, 21.2, 1, white); T(c, "100%", 405, 55, { cap: 11, step: 10, color: white, glow: 0 });
    const w = [[553, 257], [829, 261.6], [1109, 258]]; TABS.forEach(([id, name], i) => { const [x, l] = w[i], on = id === v.tab; rect(c, on ? x - (i === 1 ? 0 : 2) : x, on ? 79 : 80, l, on ? 32.5 : 29, on ? white : dark); T(c, name, x + l / 2, 87, { cap: 14, step: 14.6, align: "center", color: on ? "#080808" : white, weight: on ? 1.9 : 2.3, glow: 0 }); });
    for (const [x, d] of [[518.5, -1], [1401.5, 1]]) { const y = d < 0 ? 102 : 88; c.beginPath(); c.roundRect(x - 5.5, y - 9, 11, 18, 5.5); c.fillStyle = white; c.fill(); for (const o of [13, 18]) path(c, [[x - 6.5, y + d * o], [x, y + d * (o + 5.5)], [x + 6.5, y + d * o]], white, 1.8); }
    frame(c, 1517, 31, 121.5, 26.5, white, 2); T(c, time(g.clock), 1577.5, 37, { cap: 13.6, step: 14, align: "center", color: white, glow: 0 });
    const items = LEGEND[v.tab], step = 14.2, long = items.map(([, n]) => 33 + 18 + LETTERS.width(n, 13.6, step)), gap = 51, total = long.reduce((s, l) => s + l, 0) + gap * (items.length - 1), pad = 33; let x = 960 - total / 2; rect(c, x - pad, 150, total + 2 * pad, 29, dark); brackets(c, x - pad - 3, 145, x + total + pad + 3, 184, white, 1.5);
    items.forEach(([id, name, col], i) => { const on = v.tab !== "lines" || g.level[id] > 0; if (on) rect(c, x, 152, 33, 25, col); else frame(c, x + 1.5, 153.5, 30, 22, col, 3); T(c, name, x + 51, 158, { cap: 13.6, step, color: on ? white : "#a8a8b0", weight: 1.8, glow: 0 }); x += long[i] + gap; });
    if (!v.aim) { house(c, ...v.home, 18); c.beginPath(); c.arc(960, 540, 2.6, 0, 7); c.fillStyle = "#e0a818"; c.fill(); return; }
    const p = SHIP.PARTS[v.aim]; brackets(c, 916, 500, 1004, 580, "#e0b820", 2.4, 14); path(c, [[1004, 540], [1209, 540]], "rgba(224,184,32,.55)", 1.4);
    rect(c, 1216, 431, 448, 216, "rgba(24,24,26,.86)"); brackets(c, 1209, 425, 1671, 654, GOLD, 1.8, 5); T(c, p.family, 1225, 444, { cap: 13.4, step: 13.2, color: white, weight: 1.9, glow: 0 }); T(c, p.name, 1225, 474.5, { cap: 17, step: min(17.4, 428 / p.name.length), color: GOLD, weight: 2.4, glow: 0 });
    LETTERS.wrap(p.text, 39).forEach((l, i) => T(c, l, 1233, 509 + i * 18, { cap: 11.6, step: 10.5, color: "#c9b464", weight: 1.5, glow: 0 }));
    if (p.kind === "joint") { T(c, "INSIDE", 1225, 620, { cap: 13.4, step: 13.4, color: white, weight: 1.9, glow: 0 }); five(c, g, v.aim, 1318, 619, 15, 18, true); } else if (p.kind === "valve") T(c, p.line === "power" ? (g.level.power ? "ON" : "OFF") : percent(g.level[p.line]) + (p.line === "core" ? " HOT" : " FULL"), 1225, 620, { cap: 13.4, step: 13.4, color: white, weight: 1.9, glow: 0 });
    if (p.sort === "unlisted") T(c, "NO PRICE", 1655, 620, { cap: 13.4, step: 13.4, align: "right", color: "#f878a8", weight: 1.9, glow: 0 }); else { T(c, p.value.toFixed(2), 1655, 620, { cap: 13.4, step: 13.2, align: "right", color: white, weight: 1.9, glow: 0 }); coin(c, 1536, 627, 8); }
  };

  /* ================= narrow: w × h units ================= */
  const narrow = (c, g, v, w, h) => {
    const m = w / 2, small = { cap: 9, step: 9.6 }; T(c, time(g.clock), m, 12, { cap: 10, step: 10.6, align: "center" }); T(c, "WENDLETRAP", 34, 32, { cap: 9, own: true, color: SHIP_TEXT }); T(c, `RISK ${SHIP.risk(g)} - TENDER`, w - 34, 32, { cap: 9, own: true, align: "right", color: SHIP_TEXT });
    rect(c, 34, 47, w - 68, 11, "rgba(66,74,74,.62)"); frame(c, 34, 47, w - 68, 11, GOLD, 1.6); brackets(c, 29, 45, w - 29, 60, DIM, 1.2, 3); if (v.done > .004) rect(c, 38, 50.5, (w - 76) * v.done, 4, GOLD);
    const y0 = 92, y1 = h - 158; for (const s of [0, 1]) { const x = s ? w - 22 : 22, d = s ? 1 : -1; path(c, [[x + d * 13, y0], [x, y0], [x, y1], [x + d * 13, y1]], DIM, 1.2); for (let y = y0 + 9 + ((v.roll % 1 + 1) % 1) * 16; y < y1 - 4; y += 16) path(c, [[x, y], [x + d * 7, y]], DIM, 1.2); }
    T(c, `${v.speed.toFixed(2)} M/S`, 9, y1 + 8, { cap: 9, step: 8.6 }); const air = g.level.air > 0 && !g.away.lantern, col = air ? MINT : RED; frame(c, w - 97, y1 + 5, 88, 16, col, 1.4); T(c, air ? "AIR INSIDE" : "VACUUM", w - 53, y1 + 8.8, { cap: 8.4, step: 8.4, align: "center", color: air ? "#cfe6dc" : "#e4cccc" });
    const by = h - 40; for (const [name, side, y] of [["SELF", 0, by], ["SKIN", 0, by + 18], ["GAS", 1, by], ["AIR", 1, by + 18]]) { const x = side ? m + 10 : m - 98; T(c, name, side ? m + 107 : m - 106, y, { ...small, align: side ? "left" : "right" }); brackets(c, x - 3, y - 2.5, x + 91, y + 11.5, GOLD, 1.1, 3); if (name === "SKIN") skin(c, x, y - .5, 10, 5.4, 6.8, g.skin); else bar(c, x, y - .5, 88, 10, name === "AIR" ? g.breath : name === "GAS" ? v.gas : 1); }
    T(c, "TORCH HEAT", m - 12, by - 19, { ...small, step: 8.8, align: "right" }); brackets(c, m - 6, by - 21, m + 101, by - 8, DIM, 1.1, 3); if (g.heat) rect(c, m - 3, by - 19, 101 * g.heat, 9, g.hot ? PINK : GOLD); for (const k of [.25, .5, .75]) path(c, [[m - 3 + 101 * k, by - 19], [m - 3 + 101 * k, by - 10]], DIM, 1);
    const cy = h * v.mid; if (!v.cut) { path(c, [[m - 9, cy - 11], [m - 26, cy - 11], [m - 26, cy + 11], [m - 9, cy + 11]], "#c08c08", 1.8); path(c, [[m + 9, cy - 11], [m + 26, cy - 11], [m + 26, cy + 11], [m + 9, cy + 11]], "#c08c08", 1.8); c.beginPath(); c.arc(m, cy, 2.2, 0, 7); c.fillStyle = "#f0c800"; c.fill(); }
    if (!v.aim) return; const p = SHIP.PARTS[v.aim], x = m - 148, y = h - 126; rect(c, x, y, 296, 52, "rgba(8,8,14,.55)"); brackets(c, x, y, x + 296, y + 52, "#b0861a", 1.3); T(c, p.name, x + 9, y + 6, { cap: 9.4, step: 9.9, color: GOLD }); T(c, `${mass(g)} kg [${p.kg} kg]`, x + 9, y + 21, { cap: 9, step: 9.4 });
    if (p.kind === "joint") { T(c, "INSIDE", x + 9, y + 37, { ...small, step: 9.4 }); five(c, g, v.aim, x + 74, y + 36, 11, 13.4); } else if (p.kind === "valve") T(c, p.line === "power" ? (g.level.power ? "SWITCHED ON" : "SWITCHED OFF") : `${p.line === "core" ? "HEAT" : "HOLDS"} ${percent(g.level[p.line])}`, x + 9, y + 37, { ...small, step: 9.4 });
    frame(c, x + 206, y + 37, 80, 9, "#b0861a", 1.2); rect(c, x + 208, y + 39, 76 * held(g, v.aim), 5, PINK); if (p.kind === "joint") { frame(c, x + 206, y + 19, 80, 14, CYAN, 1.2); T(c, p.to, x + 246, y + 22, { cap: 8, step: 8.8, align: "center", color: CYAN }); }
  };
  const narrowSounder = (c, g, v, w, h) => {
    const white = "#f8f8f8", dark = "rgba(32,32,32,.92)", m = w / 2; T(c, "SOUNDER", 12, 12, { cap: 11, step: 12, color: white, weight: 1.9, glow: 0 }); frame(c, w - 78, 7, 66, 20, white, 1.6); T(c, time(g.clock), w - 45, 12, { cap: 10, step: 10.6, align: "center", color: white, glow: 0 });
    const l = (w - 32) / 3; TABS.forEach(([id, name], i) => { const x = 12 + i * (l + 4), on = id === v.tab; rect(c, x, 36, l, 28, on ? white : dark); T(c, name, x + l / 2, 44.5, { cap: 11, step: 12, align: "center", color: on ? "#080808" : white, weight: 1.6, glow: 0 }); });
    let x = 16, y = 74; const items = LEGEND[v.tab]; rect(c, 12, 70, w - 24, w > 480 ? 21 : 38, dark); for (const [id, name, col] of items) { const long = 17 + LETTERS.width(name, 8.6, 9) + 14; if (x + long > w - 8) { x = 16; y += 17; } const on = v.tab !== "lines" || g.level[id] > 0; if (on) rect(c, x, y, 12, 12, col); else frame(c, x + 1, y + 1, 10, 10, col, 2); T(c, name, x + 17, y + 1.8, { cap: 8.6, step: 9, color: on ? white : "#a8a8b0", glow: 0 }); x += long; }
    const cy = h * v.mid; if (!v.aim) return; brackets(c, m - 26, cy - 24, m + 26, cy + 24, "#e0b820", 1.8, 9); const p = SHIP.PARTS[v.aim], bx = 12, bw = w - 24, y1 = h - 70; path(c, [[m, cy + 24], [m, y1]], "rgba(224,184,32,.5)", 1.2);
    rect(c, bx, y1, bw, 60, "rgba(24,24,26,.9)"); brackets(c, bx, y1, bx + bw, y1 + 60, GOLD, 1.4); T(c, p.family, bx + 10, y1 + 7, { cap: 8.6, step: 9, color: white, glow: 0 }); T(c, p.name, bx + 10, y1 + 22, { cap: 11, step: 11.8, color: GOLD, weight: 1.6, glow: 0 });
    if (p.kind === "joint") { T(c, "INSIDE", bx + 10, y1 + 43, { cap: 9, step: 9.4, color: white, glow: 0 }); five(c, g, v.aim, bx + 76, y1 + 41, 12, 15, true); } else if (p.kind === "valve") T(c, p.line === "power" ? (g.level.power ? "ON" : "OFF") : percent(g.level[p.line]) + (p.line === "core" ? " HOT" : " FULL"), bx + 10, y1 + 43, { cap: 9, step: 9.4, color: white, glow: 0 });
    if (p.sort !== "unlisted") { T(c, p.value.toFixed(2), bx + bw - 10, y1 + 43, { cap: 9, step: 9.4, align: "right", color: white, glow: 0 }); coin(c, bx + bw - 96, y1 + 47.5, 5.4); }
  };

  /* W × H: size of the canvas; unit: its pixels per unit of the layout. */
  const draw = (c, W, H, g, v) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); const big = v.wide, k = v.unit;
    if (!v.tab) { rim(c, W, H, big ? k : k * .24); if (v.cut) beam(c, v, big ? k : k * .62); }
    if (v.hurt > 0) { const f = c.createRadialGradient(W / 2, H / 2, H * .12, W / 2, H / 2, W * .58); f.addColorStop(0, `rgba(${v.hurtBy},${v.hurt * .12})`); f.addColorStop(1, `rgba(${v.hurtBy},${v.hurt * .85})`); rect(c, 0, 0, W, H, f); if (!v.calm) c.translate(sin(v.time * 61) * 14 * k * v.hurt, cos(v.time * 47) * 9 * k * v.hurt); }
    c.globalAlpha = 1 - (v.dark ?? 0); if (v.showDots) dots(c, v, big ? k : k * .8);
    c.scale(k, k); if (big) (v.tab ? wideSounder : wide)(c, g, v); else (v.tab ? narrowSounder : narrow)(c, g, v, W / k, H / k);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (v.wash > 0) rect(c, 0, 0, W, H, `rgba(150,154,158,${v.wash * .8})`);
  };
  return { draw, TABS };
})();
