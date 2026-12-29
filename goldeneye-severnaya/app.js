"use strict";
/* SNOWDRIFT: the desk and the control room of the Long Night Board, an office of our
   own that lends daylight to harbours with a mirror in orbit. Every shape is
   placed in the pixels of its still (1920 x 832) after squaring it. What the
   controls do, the order of the states and all timing are provisional: see the
   sheet in docs/. */
(() => {
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 46rem)");
  const LEG = 2600, HOLD = 1300, OPENING = 4200;   /* ms, provisional */

  /* ---- drawing helpers: everything is a string of SVG ---- */
  const line = (d, color, width, more = "") => `<path class="ln" d="${d}" stroke="${color}" stroke-width="${width}" ${more}/>`;
  const box = (x, y, w, h, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
  const shape = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
  const oval = (x, y, rx, ry, fill, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
  const at = (transform, inner, more = "") => `<g transform="${transform}" ${more}>${inner}</g>`;
  const linear = (id, stops, dir = "x2='0' y2='1'") => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
  const radial = (id, stops, dir = "") => `<radialGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
  const RIGHT = "x2='1' y2='0'";
  const written = new Map();
  function put(id, html) {
    if (written.get(id) === html) return;
    written.set(id, html);
    $(id).innerHTML = html;
  }
  /* A screen is one SVG whose window can move over the drawing. */
  function look(id, [x, y, w, h]) {
    $(id + "Svg").setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
    $(id).style.setProperty("--w", w);
    $(id).style.setProperty("--h", h);
  }

  /* ---- harbours that are owed light: invented, on the traced coast ---- */
  const HARBOURS = [
    { name: "HOLMEN OUTER LIGHT", long: "005500000", lat: "148900000", owed: 84215370 },
    { name: "PORT SAINT OLAF MOLE", long: "351050000", lat: "128700000", owed: 61034218 },
    { name: "FOEHN ISLAND HARBOUR AND SLIP", long: "015087215", lat: "127064180", owed: 48552007 },
    { name: "WHITE CAPE COLD STORES", long: "343012000", lat: "110850000", owed: 32118645 },
    { name: "SALT RIVER BAR", long: "012350000", lat: "083920000", owed: 27090216 },
    { name: "NINE STAIRS FERRY QUAY", long: "018420000", lat: "056100000", owed: 20604831 },
    { name: "EAST MONSOON PIER", long: "039664021", lat: "085943090", owed: 19873355 },
  ];
  const CLUES = [
    { text: "It has teeth, it lives in the sea, and tonight it is wearing yellow.", word: "WALRUS" },
    { text: "The longer I get, the less you see.", word: "NIGHT" },
    { text: "I go round all day and I never get dizzy.", word: "ORBIT" },
  ];
  const degrees = (cell) => Number(cell) / 1e6;
  const east = (cell) => { const v = degrees(cell); return v > 180 ? v - 360 : v; };
  const north = (cell) => degrees(cell) - 90;      /* LAT counts up from the south pole */
  const spot = (row) => toWall(east(row[0]), north(row[1]));
  function onMap(row) {
    if (degrees(row[0]) >= 360 || degrees(row[1]) >= 180) return false;
    const [x, y] = spot(row);
    return x >= 1228 && x <= 1650 && y >= 34 && y <= 580;
  }
  const harbourAt = (row) => HARBOURS.find((h) => {
    const a = spot(row), b = spot([h.long, h.lat]);
    return Math.hypot(a[0] - b[0], a[1] - b[1]) < 9;
  });
  const dotted = (cell, sep = ":") => cell.replace(/(...)(...)(...)/, `$1${sep}$2${sep}$3`);
  const COAST_GEO = COAST.map((l) => l.map(([x, y]) => fromWall(x, y)));

  /* ---- state ---- */
  const S = {};     /* the desk */
  const R = {};     /* the room */
  const V = {};     /* the visor */
  let view = "desk";
  function reset(clue) {
    Object.assign(S, {
      step: "lock", clue, typed: "", wrong: 0, note: "", row: 0, col: 0, pos: 0, plotted: false, dish: [-2, 1],
      rows: [[HARBOURS[2].long, HARBOURS[2].lat], [HARBOURS[6].long, HARBOURS[6].lat], ["211064180", "012305090"]], ring: true,
    });
    Object.assign(R, { phase: "idle", rows: null, leg: 0, t: 0, look: 0, auto: true, freed: false });
    Object.assign(V, { x: -430, y: -150, zoom: 0, prints: 0, note: "" });
  }
  reset(0);

  /* ---- sound: synthesised, off until the visitor asks for it ---- */
  let audio = null, sound = false;
  function beep(freq, length = 0.07, after = 0, type = "square") {
    if (!sound) return;
    const osc = audio.createOscillator(), vol = audio.createGain(), t = audio.currentTime + after;
    osc.type = type;
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(0.04, t);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(vol);
    vol.connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  }
  const tune = (...notes) => notes.forEach((n, i) => beep(n, 0.12, i * 0.09));

  /* ==================== F1: the orbit desk (stills 016 and 017) ==================== */
  const deskDefs = [
    linear("dCase", [[0, "#0a0907"], [0.35, "#1a191f"], [1, "#24222a"]], RIGHT),
    linear("dCaseR", [[0, "#0a0809"], [0.45, "#141112"], [0.8, "#3c2d26"], [1, "#1c1513"]], RIGHT),
    linear("dTop", [[0, "#3d6173"], [0.3, "#7592a4"], [1, "#a3b7c6"]], RIGHT),
    linear("dBottom", [[0, "#3f6070"], [0.35, "#566c80"], [0.75, "#8399b0"], [1, "#5c7084"]], RIGHT),
    linear("dSide", [[0, "#5d8090"], [1, "#3a5866"]]),
    linear("dBack", [[0, "#1d333b"], [0.2, "#466069"], [0.42, "#3d5660"], [0.8, "#0c1417"], [1, "#050505"]], RIGHT),
    linear("dBlueTop", [[0, "#3a4bee"], [0.55, "#2a39da"], [1, "#1727ad"]], RIGHT),
    linear("dBlueLow", [[0, "#5e74f8"], [0.5, "#4358ea"], [0.8, "#2131c3"], [1, "#101f8c"]], RIGHT),
    linear("dDark", [[0, "#31383a"], [0.5, "#0d1620"], [1, "#050d18"]], RIGHT),
    linear("dBlueBack", [[0, "#2331b4"], [0.5, "#4a55dc"], [1, "#13183c"]], RIGHT),
    radial("dSkin", [[0, "#f0c3a6"], [0.55, "#cf9079"], [1, "#8d5544"]], "cx='.42' cy='.35' r='.75'"),
    radial("dFeather", [[0, "#ffffff"], [0.6, "#d9dfe2"], [1, "#8d9aa1"]], "cx='.42' cy='.4' r='.7'"),
    radial("dBeak", [[0, "#ffd86a"], [0.7, "#eba02c"], [1, "#a8611a"]], "cx='.45' cy='.25' r='.9'"),
    `<pattern id="dSpots" width="46" height="40" patternUnits="userSpaceOnUse"><rect width="46" height="40" fill="#e3d23f"/><path d="M4 8q6-7 13-3t2 10q-8 3-13 1T4 8M27 4q8-3 13 2t-3 9q-7 2-10-3zM16 25q7-4 12 1t-1 10-11 1-3-7M38 26q7-1 8 4t-5 6-6-4z" fill="#1a160a"/><path d="M9 9l5 1M33 8l4 2M20 29l4 2" stroke="#9c7a1c" stroke-width="3"/></pattern>`,
    `<pattern id="dScan" width="8" height="4" patternUnits="userSpaceOnUse"><rect width="8" height="1.6" fill="#000" opacity=".3"/></pattern>`,
  ].join("");

  /* The night clerk: a herring gull in a watch cap. Box 120 x 210. */
  function gull(joy) {
    const ink = 'stroke="#14181d" stroke-width="2.5" stroke-linejoin="round"';
    return shape("M26 214Q30 184 42 168H84Q96 184 102 214Z", "#27364a", ink)
      + shape("M40 172Q62 190 86 172L88 184Q62 200 38 184Z", "#e8ecee", ink)
      + shape("M60 24C98 24 106 66 102 108C100 146 86 174 62 176C38 174 22 146 19 108C15 66 24 24 60 24Z", "url(#dFeather)", ink)
      + shape("M22 120Q30 152 50 170M99 122Q92 152 76 170", "none", 'stroke="#9aa6ac" stroke-width="3"')
      + shape("M15 62C12 22 34 4 60 4C90 4 108 22 106 62Z", "#18233a", ink)
      + shape("M14 56Q60 40 107 56L107 72Q60 57 13 72Z", "#2c3d5e", ink)
      + line("M28 51V66M42 47V62M56 45V60M70 46V60M84 48V63M97 52V67M36 14Q28 28 28 44M60 6V38M84 14Q92 28 93 44", "#0d1526", 2)
      + oval(61, 3, 11, 9, "#c23a34", ink)
      + (joy
        ? line("M28 90Q38 78 50 90M72 90Q84 78 94 90", "#14181d", 5, 'stroke-linecap="round"')
        : oval(40, 93, 12, 11, "#f3d24a", ink) + oval(82, 93, 12, 11, "#f3d24a", ink)
          + oval(43, 95, 4.5, 5, "#0b0b0b") + oval(79, 95, 4.5, 5, "#0b0b0b")
          + shape("M27 91Q40 80 53 92L53 84Q40 74 25 82Z", "#c3ccd0", ink) + shape("M69 92Q82 80 95 91L97 82Q82 74 69 84Z", "#c3ccd0", ink)
          + line("M24 80L52 87M98 80L70 87", "#14181d", 5, 'stroke-linecap="round"'))
      + (joy ? shape("M32 130Q60 196 90 130Q60 146 32 130Z", "#7c1a1c", ink) + shape("M40 146Q60 206 82 146Q61 176 40 146Z", "url(#dBeak)", ink)
        : shape("M30 130Q60 166 94 128Q62 148 30 130Z", "url(#dBeak)", ink))
      + shape("M24 126Q38 122 48 106Q60 94 73 106Q84 120 99 122Q88 142 62 142Q36 142 24 126Z", "url(#dBeak)", ink)
      + line("M53 112L56 118M67 112L64 118", "#7a430f", 3) + oval(62, joy ? 178 : 148, 5, 3.5, "#c8372c");
  }

  /* The screen saver: a walrus on holiday. Same place and height as the drawing of the still. */
  function walrus(ring, joy) {
    const ink = 'stroke="#1c0f0c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    const limb = (d, w = 44) => line(d, "#1c0f0c", w + 8, 'stroke-linecap="round"') + line(d, "#c0806a", w, 'stroke-linecap="round"') + line(d, "#dfa88c", w * 0.35, 'stroke-linecap="round" transform="translate(-5 -5)"');
    const hands = joy
      ? limb("M1250 370Q1180 300 1172 180") + limb("M1396 360Q1476 300 1488 176")
      : limb("M1246 360Q1196 500 1146 640", 40) + limb("M1392 350Q1500 400 1494 452Q1482 510 1424 556", 42);
    const half = (sweep, more) => { const d = `M1186 520A132 40 0 0 ${sweep} 1450 520`; return line(d, "#1c0f0c", 72, more) + line(d, "url(#dSpots)", 62, more); };
    return (ring ? half(1, 'stroke-linecap="round"') : "") + shape("M1190 712Q1140 700 1128 742Q1180 772 1250 750ZM1446 712Q1500 700 1510 742Q1460 772 1390 750Z", "#9a5f4e", ink)
      + shape("M1266 296C1222 330 1220 400 1236 452C1236 520 1184 590 1160 672C1146 736 1180 757 1236 754L1412 754C1466 757 1492 736 1476 672C1452 590 1404 520 1400 452C1414 400 1412 330 1370 296Z", "url(#dSkin)", ink)
      + shape("M1262 470Q1220 640 1262 726Q1318 748 1376 726Q1416 640 1376 470Q1318 510 1262 470Z", "#edc3a4", 'opacity=".55"')
      + line("M1284 440Q1318 456 1352 440M1310 690Q1319 698 1328 690M1200 640Q1214 700 1250 728M1438 640Q1424 700 1390 728", "#7a4537", 4, 'stroke-linecap="round"')
      + (ring ? half(0, 'stroke-linecap="round"') + line("M1180 506A138 36 0 0 0 1456 506", "#fff6b0", 5, 'opacity=".6" stroke-linecap="round"') + box(1306, 578, 24, 14, "#c23a34", ink) : "")
      + hands
      + shape("M1318 116C1384 116 1408 170 1402 226C1398 284 1362 312 1318 312C1274 312 1240 284 1236 226C1230 170 1254 116 1318 116Z", "url(#dSkin)", ink)
      + line("M1286 268Q1282 330 1292 372M1350 268Q1354 330 1344 372", "#1c0f0c", 19, 'stroke-linecap="round"') + line("M1286 268Q1282 330 1292 370M1350 268Q1354 330 1344 370", "#f4ead2", 12, 'stroke-linecap="round"')
      + oval(1290, 254, 37, 31, "#e2ae92", ink) + oval(1346, 254, 37, 31, "#e2ae92", ink) + oval(1318, 226, 17, 11, "#3a1d18", ink)
      + shape("M1272 248h.1M1288 242h.1M1282 262h.1M1300 258h.1M1334 258h.1M1350 242h.1M1354 262h.1M1366 248h.1", "none", 'stroke="#6d3c30" stroke-width="6" stroke-linecap="round"')
      + line("M1262 262L1212 276M1264 270L1220 296M1374 262L1424 276M1372 270L1416 296", "#e9d8c8", 2.5)
      + (joy ? line("M1262 192Q1276 176 1290 192M1346 192Q1360 176 1374 192", "#1c0f0c", 6, 'stroke-linecap="round"')
        : oval(1277, 193, 11, 9, "#fff", ink) + oval(1360, 193, 11, 9, "#fff", ink) + oval(1280, 194, 4.5, 5, "#0b0b0b") + oval(1356, 194, 4.5, 5, "#0b0b0b") + line("M1258 178Q1276 170 1294 184M1378 178Q1360 170 1342 184", "#1c0f0c", 5, 'stroke-linecap="round"'))
      + shape("M1236 172Q1236 98 1318 96Q1402 98 1402 172Q1318 136 1236 172Z", "url(#dSpots)", ink)
      + line("M1240 172Q1318 138 1398 172", "#f7efb4", 6);
  }

  const RULE = "#1f7d59", RULE_DARK = "#0d4732";
  const small = { stem: 3.4, bar: 2.6, gap: 3.4 };
  const bits = { stem: 7, bar: 4.6, gap: 5 };       /* the bold screen letter */
  function windowBox() {
    const [x, y, X, Y, b] = [556, 201, 1229, 423, 15];
    return box(x, y, X - x, Y - y, "#050505") + box(x + b, y + b, 190, Y - y - 2 * b, "url(#dBack)")
      + shape(`M${x} ${y}H${X}L${X - b} ${y + b}H${x + b}Z`, "url(#dTop)") + shape(`M${x} ${Y}H${X}L${X - b} ${Y - b}H${x + b}Z`, "url(#dBottom)")
      + shape(`M${x} ${y}L${x + b} ${y + b}V${Y - b}L${x} ${Y}Z`, "url(#dSide)") + shape(`M${X} ${y}L${X - b} ${y + b}V${Y - b}L${X} ${Y}Z`, "#37505c")
      + line(`M${x + 1} ${y + 1}H${X - 1}M${x + 2} ${Y - 9}H${X - 8}`, "#b9cad6", 2, 'opacity=".7"') + line(`M${x + b} ${y + b}H${X - b}V${Y - b}`, "#1b2a31", 2);
  }
  const hint = () => {
    const w = CLUES[S.clue].word;
    return [...w].map((c, i) => (i < S.wrong ? c : "_")).join("");
  };
  function lockWindow() {
    const joy = S.step === "granted";
    let g = windowBox() + `<g ${joy ? 'class="cheer"' : ""}>` + at("translate(597 214)", gull(joy)) + "</g>";
    if (joy) return g + type("ACCESS", 860, 262, 30, { ...bits, fit: 170, color: "#f8f8f8" }) + type("GRANTED", 860, 318, 30, { ...bits, fit: 200, color: "#7fe0ae" });
    g += type("Enter Password:", 848, 262.5, 24, { ...bits, fit: 344, color: "#f0f0f6" });
    if (S.typed) g += type(S.typed, 848, 312, 24, { ...bits, gw: 26, color: "#f0f0f6" });
    if (S.wrong) g += type(hint(), 848, 366, 16, { stem: 4, bar: 3, gap: 7, gw: 16, color: "#8fb4a4" });
    if (S.note) g += type(S.note, 1020, 368, 13, { ...small, fit: 170, color: "#8a9fb8" });
    return g;
  }
  function table() {
    const X = [781, 943], live = S.step === "table";
    let g = line("M534 622H1157M534 683H749", RULE, 4.5) + line("M534 620.5H1157M534 681.5H749", "#36996f", 1.3)
      + line("M752 624V815M1104.5 624V815", RULE_DARK, 8) + line("M755 624V815M1107.5 624V815", RULE, 2)
      + type("ACTION:", 557, 641, 24, { stem: 5, bar: 3.4, gap: 4.2, fit: 122, color: "#8a9fb8" })
      + type("LONG", 797, 634, 25, { ...bits, stem: 6.4, fit: 99, color: "#d5e4ec" }) + type("LAT", 973, 634, 25, { ...bits, stem: 6.4, fit: 68, color: "#d5e4ec" });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const y = 669 + 39.8 * r, x = c ? 929 : 768, on = live && S.row === r && S.col === c;
      g += `<g data-do="pick" data-arg="${r}${c}">` + box(x, y, 160, 38, on ? "#0c3a2a" : "#050505") + line(`M${x} ${y}H${x + 157}`, RULE, 4) + line(`M${x} ${r1(y - 1.4)}H${x + 157}`, "#36996f", 1.2) + line(`M${x + 3.5} ${y + 2}V${y + 34}`, RULE_DARK, 7)
        + type(dotted(S.rows[r][c]), X[c] - 3.5, y + 12, 17, { stem: 5, bar: 3.6, gap: 1, fit: 143, color: on ? "#ffffff" : "#b8cfdd" });
      if (on) g += box(r1(X[c] - 3.5 + (S.pos + Math.floor(S.pos / 3) * 0.62) * 13.05), y + 32, 12, 3, "#e3d23f");
      g += "</g>";
    }
    const send = live && S.plotted;
    g += `<g data-do="action">` + box(534, 700, 205, 100, "#050505")
      + type(send ? "SEND ORBIT" : "PLOT ORBIT", 540, 746, 25, { stem: 5.4, bar: 3.6, gap: 4.2, fit: 186, color: live ? "#c5d6e4" : "#7f93ae" });
    if (live) g += box(540, 780, 186, 3, "#e3d23f", 'class="blink"');
    return g + "</g>";
  }
  /* The plot: a globe with the traced coast, our own addition. */
  function globe() {
    const C = [845, 336], K = 232, lon0 = 20 * rad, lat0 = 14 * rad;
    const see = ([lon, lat]) => {
      const a = lon * rad - lon0, b = lat * rad;
      const front = Math.sin(lat0) * Math.sin(b) + Math.cos(lat0) * Math.cos(b) * Math.cos(a);
      return front < 0 ? null : [C[0] + K * Math.cos(b) * Math.sin(a), C[1] - K * (Math.cos(lat0) * Math.sin(b) - Math.sin(lat0) * Math.cos(b) * Math.cos(a))];
    };
    const trail = (pts) => {
      let d = "", pen = false;
      for (const p of pts) { const q = see(p); if (q) d += `${pen ? "L" : "M"}${r1(q[0])} ${r1(q[1])}`; pen = !!q; }
      return d;
    };
    let grid = "";
    for (let a = -180; a < 180; a += 20) grid += trail(Array.from({ length: 17 }, (_, i) => [a, -80 + i * 10]));
    for (let b = -80; b <= 80; b += 20) grid += trail(Array.from({ length: 37 }, (_, i) => [-180 + i * 10, b]));
    let g = `<circle cx="${C[0]}" cy="${C[1]}" r="${K}" fill="#04100b" stroke="${RULE}" stroke-width="4"/>` + line(grid, "#12503a", 1.6) + line(COAST_GEO.map(trail).join(""), "#4fc98e", 2.4);
    if (S.plotted) {
      const pts = track(S.rows).flat().map(([x, y]) => fromWall(x, y));
      g += line(trail(pts), "#e3d23f", 4, 'stroke-dasharray="11 8"');
      S.rows.forEach((row, i) => {
        const [x, y] = see([east(row[0]), north(row[1])]);
        g += `<circle cx="${r1(x)}" cy="${r1(y)}" r="8" fill="#e3d23f"/>` + type(String(i + 1), x + 14, y - 22, 20, { stem: 5, bar: 4, gw: 15, color: "#fff" });
      });
    }
    return g + (S.note ? box(612, 300, 470, 66, "#050505") + type(S.note, 632, 320, 26, { ...bits, stem: 6, fit: 430, color: "#e3d23f" }) : "");
  }
  function cheers() {
    let g = "";
    ["#1f7d59", "#e3d23f", "#4d61e6", "#d8e6ee", "#1f7d59", "#e3d23f", "#4d61e6"].forEach((color, i) => {
      g += type("THE NIGHT IS MINE", 524, 30 + i * 112, 84, { stem: 21, bar: 14, gap: 12, fit: 1060, color, more: `style="opacity:${i % 2 ? 0.95 : 0.8}"` }).replace('class="t"', `class="t shout${i % 2 ? " late" : ""}"`);
    });
    return g;
  }
  /* The blue state, measured on still 017 as a screen of 800 x 600. */
  function uplink() {
    const good = !S.dish[0] && !S.dish[1];
    const label = (s, x, y, fit, color = "#7f95ff") => type(s, x, y, 11, { stem: 2.6, bar: 2.2, gap: 2.6, fit, color });
    const pad = (x, y, r, act, on) => `<g data-do="${act}">` + oval(x, y, r + 11, r + 8, "transparent") + oval(x, y, r, r * 0.8, on ? "#d6d4ff" : "#93a2ff") + "</g>";
    let g = box(0, 0, 800, 600, "url(#dDark)") + box(0, 0, 800, 82, "url(#dBlueTop)") + line("M0 26H800M0 50H380M420 0V82M600 0V82", "#1c2abb", 3)
      + label("SNOWDRIFT  LINK 2", 24, 8, 156) + label("SHORE STATION", 190, 33, 140) + label("CAIRN HILL DISH", 190, 57, 146, "#97a8ff") + label("BEARING", 432, 34, 78) + label("CLEAN", 432, 57, 54) + label("NIGHT", 620, 34, 54) + label("SHIFT", 620, 57, 54);
    g += box(122, 166, 620, 170, "#10163a") + box(140, 174, 205, 156, "url(#dBlueBack)") + at("translate(176 178) scale(1.16 .72)", gull(false)) + box(140, 174, 205, 156, "#2b35e0", 'opacity=".5"')
      + line("M122 169H742M122 333H742", "#5c6de1", 7) + line("M131 169V333", "#4a57cf", 18)
      + type(good ? "THE DISH IS TRUE" : "THE DISH IS OFF", 392, 217, 24, { ...bits, stem: 6, fit: 318, color: "#6a80ff" }) + type(good ? "PLEASE SEND" : "PLEASE TRIM", 392, 253, 24, { ...bits, stem: 6, fit: 240, color: "#6a80ff" });
    g += box(0, 440, 800, 160, "url(#dBlueLow)") + line("M0 443H800", "#7f92ff", 6) + line("M0 472H800M386 512H560M386 560H560M560 472V600", "#3346d6", 3);
    /* aim: the dot must sit in the middle of the ring */
    g += box(14, 482, 124, 100, "#2a3bd2") + `<ellipse cx="76" cy="532" rx="15" ry="15" fill="none" stroke="#c9d2ff" stroke-width="3"/>` + line("M76 490V512M76 552V574M22 532H54M98 532H130", "#8fa0ff", 2.5)
      + oval(76 + S.dish[0] * 17, 532 - S.dish[1] * 15, 7, 7, good ? "#ffffff" : "#ffcf6a");
    g += pad(287, 484, 15, "trimUp", S.dish[1] < 0) + pad(232, 519, 15, "trimLeft", S.dish[0] > 0) + pad(342, 519, 15, "trimRight", S.dish[0] < 0) + pad(287, 519, 15, "transmit", good) + pad(287, 560, 19, "trimDown", S.dish[1] > 0)
      + label("EAST " + (S.dish[0] < 0 ? "-" : "+") + Math.abs(S.dish[0]), 445, 484, 100, "#a3b2ff") + label("NORTH " + (S.dish[1] < 0 ? "-" : "+") + Math.abs(S.dish[1]), 445, 536, 100, "#a3b2ff") + label("LONG NIGHT BOARD", 600, 536, 170, "#5a6cf0");
    return at("translate(505 0) scale(1.369 1.387)", g);
  }
  const deskCase = shape("M372 0H498Q506 400 500 832H372Z", "url(#dCase)") + shape("M415 30L500 128Q504 420 500 795L415 832Z", "#26252b", 'opacity=".75"') + line("M415 30L500 128Q504 420 500 795", "#3b3940", 3)
    + shape("M1600 0H1668V832H1600Q1606 400 1600 0Z", "url(#dCaseR)") + shape("M500 832V806L700 822L1100 832Z", "#27252b");

  $("deskScreen").innerHTML = `<svg id="deskScreenSvg" role="img" aria-label="Orbit desk"><defs>${deskDefs}</defs><rect x="372" width="1296" height="832" fill="#050505"/><g id="deskArt"></g>${box(498, 0, 1108, 832, "url(#dScan)", 'pointer-events="none"')}${deskCase}</svg>`;

  const DESK_LOOK = { lock: [530, 40, 1010, 750], granted: [510, 0, 1090, 832], table: [520, 60, 650, 760], uplink: [505, 0, 1095, 832] };
  function drawDesk() {
    let g;
    if (S.step === "uplink") g = uplink();
    else {
      const joy = S.step === "granted", plot = S.step === "table";
      g = line("M1156 50V622", RULE_DARK, 7) + line("M1158 50V622", RULE, 2.4);
      if (joy) g = cheers();
      else if (plot) g += globe();
      if (!joy) g += table();
      g += `<g ${joy ? 'class="cheer"' : ""}>` + walrus(S.ring, joy) + "</g>";
      if (!plot) g += `<g ${S.shake ? 'class="shake"' : ""}>` + lockWindow() + "</g>";
    }
    put("deskArt", g);
    look("deskScreen", narrow.matches ? DESK_LOOK[S.step] : [372, 0, 1296, 832]);
    for (const step of ["lock", "granted", "table", "uplink"]) $("keys-" + step).hidden = S.step !== step;
    const word = $("word"), cell = $("cell");
    if (word.value.toUpperCase() !== S.typed) word.value = S.typed;
    if (S.step === "table") {
      const v = dotted(S.rows[S.row][S.col]);
      if (document.activeElement !== cell) cell.value = v;
      $("cellName").textContent = `Row ${S.row + 1} ${S.col ? "LAT" : "LONG"}`;
      $("action").textContent = S.plotted ? "Enter Send orbit" : "Enter Plot orbit";
    }
    $("transmit").disabled = !!(S.dish[0] || S.dish[1]);
    $("deskSay").textContent = deskWords();
  }
  const place = (row) => (onMap(row) ? (harbourAt(row) ? harbourAt(row).name : "no harbour, open country or sea") : "off the map");
  function deskWords() {
    const c = CLUES[S.clue];
    if (S.step === "lock") return `The night clerk locked the desk and left a clue: “${c.text}” ${c.word.length} letters.` + (S.wrong ? ` Not that one. The window shows ${hint().split("").join(" ")}.` : "");
    if (S.step === "granted") return "Access granted. The clerk is very pleased with himself.";
    if (S.step === "uplink") return S.dish[0] || S.dish[1] ? "The table is ready to go up. The dish is off: bring the dot to the middle of the ring with the four round buttons or the arrows." : "The dish is true. Send the table to the control room.";
    const rows = S.rows.map((r, i) => `Row ${i + 1}: ${place(r)}.`).join(" ");
    return (S.plotted ? "Orbit plotted over the three rows. Send it. " : "Set three stops for the mirror, then plot. LONG is degrees east; LAT is degrees up from the south pole, 090 is the equator. ") + rows;
  }

  /* ---- what the desk can do ---- */
  function tryWord() {
    const word = CLUES[S.clue].word;
    if (!S.typed) return;
    if (S.typed === word) {
      S.step = "granted"; S.note = "";
      tune(392, 523, 659, 784, 1047, 1319);
    } else {
      S.wrong = Math.min(S.wrong + 1, word.length - 1);
      S.typed = ""; S.note = "NOT THAT ONE"; S.shake = true;
      beep(110, 0.25);
    }
    drawDesk();
    S.shake = false;
  }
  function setWord(v) {
    S.typed = v.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8);
    S.note = "";
    beep(700, 0.03);
    drawDesk();
  }
  function setCell(v) {
    S.rows[S.row][S.col] = v;
    S.plotted = false; S.note = "";
    drawDesk();
  }
  function goCell(row, col) {
    S.row = (row + 3) % 3; S.col = (col + 2) % 2; S.pos = 0;
    if (document.activeElement === $("cell")) $("cell").value = dotted(S.rows[S.row][S.col]);
    beep(500, 0.03);
    drawDesk();
  }
  const stepCell = (n) => { const i = (S.row * 2 + S.col + n + 6) % 6; goCell(i >> 1, i & 1); };
  function digit(d) {
    const v = S.rows[S.row][S.col];
    beep(700, 0.03);
    const next = v.slice(0, S.pos) + d + v.slice(S.pos + 1);
    S.pos = Math.min(S.pos + 1, 8);
    setCell(next);
  }
  const trim = (x, y) => { S.dish = [S.dish[0] + x, S.dish[1] + y].map((v) => Math.max(-3, Math.min(3, v))); beep(S.dish[0] || S.dish[1] ? 440 : 880, 0.06); drawDesk(); };
  function plotOrSend() {
    if (S.plotted) {
      if (R.phase === "fault") { S.note = "FREE THE DISH FIRST"; return drawDesk(); }
      S.step = "uplink"; S.dish = [-2, 1];
      return drawDesk();
    }
    const bad = S.rows.findIndex((r) => !onMap(r));
    if (bad >= 0) { S.note = `ROW ${bad + 1} IS OFF THE MAP`; S.row = bad; S.col = 0; S.pos = 0; beep(110, 0.25); }
    else { S.plotted = true; S.note = ""; tune(523, 659, 784); }
    drawDesk();
  }

  /* ==================== F2: the control room (stills 048 and 054) ==================== */
  const WALL = "translate(570 169) scale(.4985)";
  const roomDefs = [
    linear("rGlass", [[0, "#091319"], [0.12, "#03080b"], [0.55, "#04090c"], [1, "#030405"]]),
    linear("rFault", [[0, "#182229"], [0.5, "#121a20"], [1, "#0a1013"]], "x1='1' y1='0' x2='0' y2='1'"),
    linear("rCeil", [[0, "#20262e"], [0.6, "#3a424d"], [1, "#262d36"]]),
    linear("rBack", [[0, "#0b151d"], [0.7, "#0a121a"], [1, "#102030"]]),
    linear("rCase", [[0, "#6a6454"], [0.12, "#514b3e"], [1, "#39342b"]]),
    linear("rCaseWarm", [[0, "#5c544a"], [0.15, "#4a433a"], [1, "#3f3027"]]),
    linear("rGlowA", [[0, "#fdd873"], [0.35, "#ffe371"], [0.48, "#f9a35c"], [0.5, "#f58650"], [0.7, "#f8b264"], [1, "#fde873"]]),
    radial("rEdge", [[0, "#ff7a2a", 0], [0.72, "#ff7a2a", 0], [1, "#e2431a", 0.55]], "r='.72'"),
    linear("rDisc", [[0, "#6b615a"], [1, "#8f857b"]]),
    linear("rBarTop", [[0, "#5f8fb4"], [0.3, "#2a6db0"], [1, "#205a9a"]]),
    linear("rBarLow", [[0, "#2b66a0"], [0.2, "#123f74"], [1, "#2c69a8"]]),
    linear("rLamp", [[0, "#8d8478"], [0.6, "#fff2cf"], [1, "#e6c78c"]]),
    linear("rCctv", [[0, "#173f55"], [1, "#4f9cc0"]]),
    radial("rBeam", [[0, "#fff6c4", 0.95], [0.4, "#ffe37a", 0.5], [1, "#ffcf4a", 0]]),
    `<pattern id="rScan" width="8" height="7" patternUnits="userSpaceOnUse"><rect width="8" height="2.6" fill="#000" opacity=".22"/></pattern>`,
    `<clipPath id="rScreen"><rect width="800" height="600" rx="8"/></clipPath>`,
  ].join("");

  /* The mark of the board: a mirror of one hexagon held by six spokes. */
  const hexagon = (x, y, r) => "M" + [0, 1, 2, 3, 4, 5].map((i) => `${r1(x + r * Math.cos(i * 60 * rad))} ${r1(y + r * Math.sin(i * 60 * rad))}`).join("L") + "Z";
  const spokes = "M0 250H1130M565 250L276 0M565 250L854 0M565 250L276 500M565 250L854 500";
  function lamp(phase, heat = 0) {
    const stuck = phase === "fault", ready = phase === "ready";
    let g = box(0, 0, 1130, 500, "url(#rGlowA)") + box(0, 0, 1130, 500, "url(#rEdge)") + line(spokes, "#74655e", 26)
      + line(hexagon(565, 250, 300), "#74655e", 46) + shape(hexagon(565, 250, 206), "#4a3d39") + shape(hexagon(565, 250, 196), "#b0a294") + shape(hexagon(565, 250, 176), "#2a2220") + shape(hexagon(565, 250, 166), "url(#rDisc)")
      + shape("M520 152h.1M565 152h.1M610 152h.1", "none", 'stroke="#3b332f" stroke-width="17" stroke-linecap="round"');
    if (heat) g += box(0, 0, 1130, 500, "#fff7d0", `opacity="${r3(heat * 0.45)}"`);
    if (stuck) g += box(0, 0, 1130, 500, "#1a0504", 'opacity=".62"');
    /* the slot, with a tray of light that comes out when the mirror opens */
    g += box(440, 226, 250, 62, "#1d0f0d") + box(450, 238, 230, 14, heat ? "#ffffff" : "#ffd9a8") + box(462, 254, 206, r1(10 + heat * 26), heat ? "#fff3b0" : "#8a3a24")
      + box(546, 322, 38, 44, "#10150f") + box(551, 344, 28, 14, stuck ? "#ff2a2a" : "#a8f53a", ready ? 'class="blink"' : "");
    return g;
  }
  const lampSmall = (x) => `<g transform="translate(${x} 51) scale(.1071 .102)">` + box(0, 0, 1130, 500, "#fde08a", 'rx="60" stroke="#d2481a" stroke-width="34"') + line(spokes, "#a03a1a", 40) + shape(hexagon(565, 250, 230), "#4a120a") + shape(hexagon(565, 250, 130), "#fff") + "</g>";

  function track(rows) {
    const p = rows.map(spot), from = [1105, Math.min(690, p[0][1] + 90)], all = [from, ...p];
    const out = [];
    for (let i = 0; i < 3; i++) {
      const a = all[i - 1] || all[i], b = all[i], c = all[i + 1], d = all[i + 2] || c, leg = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24;
        leg.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t)));
      }
      out.push(leg);
    }
    return out;
  }
  /* Where the mirror is: with reduced motion it steps from stop to stop. */
  function where() {
    const legs = R.track, done = R.phase !== "pass" || calm.matches;
    const n = done ? 24 : Math.floor((R.t / LEG) * 24);
    return { trail: legs.slice(0, R.leg).flat().concat(legs[R.leg].slice(0, n + 1)), now: legs[R.leg][n] };
  }
  const GREEN = "#52f585", DIM = "#2f9a57", ICE = "#8fd4e4", HOUR = "#4a6d95";
  const wallType = (s, x, y, h, fit, color) => type(s, x, y, h, { stem: h * 0.24, bar: h * 0.19, gap: h * 0.24, fit, color });
  const wide = (s, x, y, h, gw, color) => type(s, x, y, h, { stem: h * 0.24, bar: h * 0.19, gap: h * 0.24, gw, color });
  const PLACES = [["HOLMEN", 108, "16:43"], ["SAINT OLAF PT", 203, "15:43"], ["SALT R", 108, "17:43"]];
  const coastPath = COAST.map(polyline).join("");
  const opened = () => (R.phase === "opening" ? R.t / 1000 : R.phase === "fault" ? OPENING / 1000 : 0);
  function ledger() {
    const lit = R.rows ? R.rows.map(harbourAt) : [];
    let g = wallType("LIGHT ON THE LOAN", 33, 45, 15, 209, GREEN) + wallType("SECONDS", 346, 43, 15, 91, DIM) + line("M33 65H441", "#3b8f5c", 2.4) + wallType("THE NIGHT BOARD OWES:", 33, 80, 14, 258, GREEN);
    HARBOURS.forEach((h, i) => {
      const y = [144, 170.5, 197.5, 224.5, 255, 281.5, 307][i], on = lit.includes(h);
      const owed = String(h.owed - (on ? Math.floor(opened()) : 0)).padStart(9, "0");
      g += wide(h.name, 33, y, 11, 8.1, on ? "#e6ff8a" : i % 2 ? "#3fce72" : GREEN) + wallType("S " + dotted(owed, "."), 330, y - 2, 15, 118, on ? "#ffffff" : ICE);
    });
    return g;
  }
  function wall() {
    if (R.phase === "fault") return faultNotice();
    let g = box(0, 0, 1680, 714, "url(#rGlass)") + line("M52 0V714M1640 0V714", "#1d3a45", 3, 'opacity=".55"') + line("M510 294V426", "#1c4f35", 5, 'opacity=".5"');
    const cities = PLACES.map(([s, w, hour], i) => wallType(s, 482, 33 + 33 * i, 18, w, i === 2 ? "#3fbf6b" : GREEN) + wallType(hour, 699, 33 + 33 * i, 18, 62, HOUR)).join("");
    g += `<g class="glow">` + ledger() + cities + at("translate(453 0)", cities) + line(coastPath, "#62f07c", 5.2, 'stroke-linejoin="round" stroke-linecap="round"') + "</g>" + lampSmall(780);
    return g + box(0, 0, 1680, 714, "url(#rScan)");
  }
  /* What was sent: three stops in the empty middle, and the mirror on the map. */
  function passes() {
    const { trail, now } = where(), beam = opened();
    let g = wallType("MIRROR 1  TABLE FROM THE ORBIT DESK", 540, 214, 14, 440, GREEN) + line("M540 238H1040", "#3b8f5c", 2.4);
    R.rows.forEach((row, i) => {
      const state = i < R.leg || (i === R.leg && R.phase !== "pass") ? "PASSED" : i === R.leg ? "MOVING" : "DUE", y = 262 + 34 * i;
      g += wide(String(i + 1), 540, y, 15, 12, GREEN) + wallType(dotted(row[0]), 570, y, 15, 142, ICE) + wallType(dotted(row[1]), 734, y, 15, 142, ICE) + wide(state, 910, y, 15, 14, state === "MOVING" ? "#e6ff8a" : state === "DUE" ? DIM : GREEN);
    });
    if (beam) g += R.rows.map((row) => { const [x, y] = spot(row); return oval(r1(x), r1(y), 66, 66, "url(#rBeam)", `opacity="${Math.min(1, beam)}"`); }).join("");
    g += line(polyline(trail), "#f6b45c", 3, 'stroke-dasharray="9 7"');
    R.rows.forEach((row, i) => { const [x, y] = spot(row); g += `<circle cx="${r1(x)}" cy="${r1(y)}" r="8" fill="none" stroke="#fff" stroke-width="3"/>` + wide(String(i + 1), x + 13, y - 19, 16, 12, "#ffffff"); });
    return g + shape(hexagon(now[0], now[1], 13), "#ffe08a", 'stroke="#f0591c" stroke-width="4"');
  }
  function faultNotice() {
    const words = (s, x, y, w) => `<text data-text="${s}" x="${x}" y="${y}" font-family="Arial, Helvetica, 'Liberation Sans', sans-serif" font-weight="700" font-size="181" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="#b01c2b">${s}</text>`;
    return box(0, 0, 1680, 714, "url(#rFault)") + words("BEARING", 302, 314, 858) + words("OBSTRUCTION", 176, 532, 1330) + box(0, 0, 1680, 714, "url(#rScan)") + line("M836 0V714", "#04070a", 13) + line("M845 0V714", "#26323a", 3);
  }

  const BLUE = "#4fbffe";
  const blueType = (s, x, y, h, fit, color = BLUE) => type(s, x, y, h, { stem: h * 0.2, bar: h * 0.17, gap: h * 0.25, fit, color });
  const worldRows = rowsOf(WORLD).map(([x, y, n]) => `M${x} ${y + 2.5}h${n}`).join("");
  const STATUS = { idle: "NO ORDERS", pass: "MOVING", hold: "ON STATION", ready: "ON STATION", opening: "OPENING", fault: "STUCK FAST" };
  function position() {
    const word = STATUS[R.phase];
    const [lon, lat] = R.rows ? fromWall(...where().now) : [0, 0];
    const f = (v) => v.toFixed(3).padStart(7, "0");
    let g = box(0, 0, 800, 600, "#030c0e") + shape("M0 0H800V136H765V104H632L618 126H250L238 104H36L20 120H0Z", "url(#rBarTop)") + shape("M250 92H618L606 124H262Z", "#3f9efb") + shape("M0 452H262V478H505V452H800V600H0Z", "url(#rBarLow)") + line("M0 454H262M505 454H800", "#4d8cc4", 4);
    g += [30, 50, 74].map((y, i) => blueType(["SNOWDRIFT", "ROOM", "NIGHT"][i], 26, y, i ? 13 : 11, i ? 74 : 106)).join("") + box(140, 26, 62, 66, "#2f7fd0") + line("M150 40H190M150 54H180M150 68H192M150 82H176", "#123f74", 5) + line("M222 34V90", "#4fa3e8", 8, 'stroke-dasharray="8 8"')
      + blueType("MIRROR", 258, 40, 15, 66) + shape(hexagon(374, 44, 26), "none", 'stroke="#4fa3e8" stroke-width="7"') + blueType("LENDING", 414, 40, 15, 82) + blueType("OF LIGHT", 520, 40, 15, 88) + box(656, 24, 84, 68, "#46c0ee") + line("M666 38H728M666 52H716M666 66H730M666 80H706", "#1a6aa4", 5) + line("M776 30V94", "#4fa3e8", 14, 'stroke-dasharray="11 9"');
    g += line("M130 146H672V446H130ZM130 162H672M146 216H656M130 326H672M130 386H672M130 424H672M130 440H672", "#14454f", 4)
      + (R.rows ? blueType("LAT " + f(lat + 90), 155, 179, 21, 228) + blueType("LONG " + f((lon + 360) % 360), 416, 179, 21, 236) : blueType("LAT ---.---", 155, 179, 21, 228) + blueType("LONG ---.---", 416, 179, 21, 236))
      + type(word, 393 - word.length * 18.5, 338, 36, { stem: 7, bar: 6, gap: 9, fit: word.length * 37, color: R.phase === "fault" ? "#ff6a5a" : "#49cbff", more: R.phase === "opening" ? 'filter="brightness(1.4)"' : "" });
    if (R.phase === "ready") g += blueType("OPEN THE MIRROR", 282, 268, 18, 230, "#ffd27a");
    if (R.phase === "fault") g += blueType("LIGHT LENT: 4 SECONDS", 236, 268, 18, 320, "#ffd27a");
    g += [[87, 494], [48, 532], [87, 532], [122, 532], [87, 566]].map(([x, y]) => oval(x, y, 11, 8, "#79b4e6")).join("") + line("M155 484H238M155 508H200M155 532H236M155 556H200M206 508H236V566H206", "#3a78b4", 6) + oval(335, 534, 44, 46, "#0d3764") + shape(hexagon(335, 534, 27), "#7cc3f2")
      + shape("M412 494H488V528H452L412 512Z", "#4d92d0") + line("M412 540H486M412 554H470M412 578H490", "#5aa4e0", 7) + box(525, 475, 255, 92, "#04121c") + line(worldRows, "#4fa3dc", 5) + blueType("SMALL CHART", 530, 578, 11, 110, "#5aa4e0") + blueType("ALL HARBOURS", 660, 578, 11, 118, "#5aa4e0");
    return g + box(0, 0, 800, 600, "url(#rScan)");
  }

  const PLAN = "#33503f", PLAN_LIT = "#4f8f62";
  const hillPath = HILLS.map((l) => { const n = l.split(" ").map(Number); let p = []; for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1]]); return polyline(p); }).join("");
  const logRows = rowsOf(LOG).map(([x, y, n]) => `M${x} ${y + 3.5}h${n}`).join("");
  /* The dish between the hills, its bearing from above, and two plans. */
  function dish() {
    const stuck = R.phase === "fault", turn = R.rows ? Math.round(R.leg * 40 + (R.phase === "pass" && !calm.matches ? (R.t / LEG) * 40 : 40)) : 0;
    const balls = (cx, cy, r) => Array.from({ length: 12 }, (_, i) => { const a = (i * 30 + turn) * rad; return oval(r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a) * 1.5), 6, 7, "#3f8fe0"); }).join("");
    let g = box(0, 0, 800, 600, "#030806") + line(hillPath, PLAN, 4, 'stroke-linejoin="round"') + line("M0 160H140M478 160H800M480 172H668M140 300V600M478 170V600M152 318H470", "#23382c", 7) + line(logRows, "#356f45", 7);
    g += type("CAIRN HILL", 556, 44, 11, { stem: 2.6, bar: 2.2, gap: 3, fit: 84, color: PLAN_LIT });
    g += box(165, 155, 280, 138, "#042750") + line("M175 196Q300 236 410 190M320 160V250", "#2f6fc0", 5) + box(204, 218, 44, 34, "#5fc0ff") + box(252, 230, 44, 22, "#4db0f4") + line("M316 226H404M316 244H404M330 236L398 214", "#4a9ae8", 7) + line("M438 172V250", "#4a9ae8", 12, 'stroke-dasharray="11 7"') + line("M172 274H436", "#4db8f1", 28, 'stroke-dasharray="30 4 22 3 48 5"');
    g += box(170, 345, 150, 230, "#3f8ae0") + box(345, 345, 90, 230, "#2f74b8") + line("M170 368H320M170 392H320M170 528H320M170 552H320M345 368H435M345 392H435M345 528H435M345 552H435", "#7cc0ff", 4)
      + oval(245, 460, 72, 112, "#012046") + oval(345, 460, 82, 112, "#03101c") + balls(245, 460, 54) + oval(245, 460, 26, 40, "#0b3a78") + box(320, 340, 25, 240, "#030806") + line("M352 470H420M364 484H430", "#1f5a3c", 8);
    g += line("M520 330L742 282L752 292L560 336ZM600 300Q640 246 664 306M552 350H716M568 380H606M568 396H590", PLAN, 5) + line("M536 456H656M500 476H686L640 498H548ZM520 466H676M560 520H784M560 576H790M564 532H700M564 546H684", PLAN_LIT, 5, 'opacity=".75"');
    if (stuck) g += `<g data-text="ring">` + oval(262, 500, 44, 56, "none", 'stroke="#e3d23f" stroke-width="24"') + oval(262, 500, 44, 56, "none", 'stroke="#1a160a" stroke-width="13" stroke-dasharray="9 17"') + "</g>" + type("CAUGHT: ONE SWIM RING", 500, 196, 18, { stem: 3.8, bar: 3.2, gap: 4, fit: 288, color: "#ff6a5a" }) + type("YELLOW", 500, 226, 18, { stem: 3.8, bar: 3.2, gap: 4, fit: 90, color: "#ff6a5a" }) + line("M494 206L320 206L286 440", "#ff6a5a", 3);
    return g + box(0, 0, 800, 600, "url(#rScan)");
  }

  /* A beige monitor: corners of the case and the matrix of its screen, read on the still. */
  const monitor = (id, act, label, body, m, fill, extra = "") => `<g data-do="look" data-arg="${act}"><title>${label}</title>` + shape(body, `url(#${fill})`, 'stroke="#6b695c" stroke-width="1.5" stroke-linejoin="round"') + extra + `<g transform="matrix(${m})">` + box(-10, -10, 820, 620, "#050607", 'rx="14"') + `<g id="${id}" clip-path="url(#rScreen)"></g></g></g>`;
  const cctv = (x, w, d) => box(x - 16, 306, w + 32, 158, "#020405", 'rx="6"') + box(x, 330, w, 104, "url(#rCctv)") + d;
  const side = (id, x, w) => shape(`M${x} 556H${x + w}L${x + w + 8} 774H${x - 10}Z`, "url(#rCaseWarm)", 'stroke="#5a5348" stroke-width="1.5"') + at(`translate(${x + 24} 584) scale(${r3((w - 48) / 1130)} .33)`, "", `id="${id}"`);
  function scenery() {
    let lamps = "", truss = "";
    for (let i = -7; i < 7; i++) for (let j = 0; j < 4; j++) { const a = 1002 + (i + 0.16) * (35 + j * 1.3), b = a + 30; lamps += shape(`M${r1(a)} ${3 + j * 20}H${r1(b)}l${r1((i + 0.5) * 0.7)} 17H${r1(a + (i + 0.5) * 0.7 + 2)}Z`, "url(#rLamp)"); }
    for (let i = 0; i < 6; i++) truss += `M${i * 42} ${98 + i * 5}l21 38l21 -33`;
    return box(0, 0, 1920, 832, "url(#rBack)") + shape("M0 0H1920V96L1700 112H230L0 76Z", "url(#rCeil)") + line("M560 0L590 96M330 0L470 100M1360 0L1330 96M1590 0L1450 100", "#1f252c", 3)
      + box(722, 0, 560, 84, "#171310") + lamps + line("M1002 0V80", "#0d0a08", 10) + line("M722 88H1284", "#d9bb84", 9)
      + shape("M230 112H1700L1560 132H400Z", "#2c333c") + line("M400 134H1560", "#4b5560", 2)
      + `<g opacity=".8">` + line("M0 92L236 122M0 138L236 158" + truss, "#2f3b44", 6) + at("translate(1920 0) scale(-1 1)", line("M0 92L236 122M0 138L236 158" + truss, "#2f3b44", 6)) + "</g>"
      + box(0, 214, 250, 30, "#030506") + box(1670, 214, 250, 30, "#030506") + box(86, 238, 40, 10, "#b9c46a", 'rx="4"') + box(1796, 238, 44, 11, "#e8cf90", 'rx="4"')
      + cctv(18, 116, box(42, 352, 24, 64, "#a5e4ff") + line("M78 434V398H134M80 344L120 372", "#7cc8e6", 5) + oval(128, 350, 5, 9, "#dff7ff")) + cctv(1866, 116, line("M1866 350H1920M1866 366H1920M1866 418L1890 392L1906 412L1920 396", "#a5e4ff", 5))
      + shape("M440 134H1500V560H440Z", "#0a151c") + line("M440 134V560M1500 134V560M596 134V566M1386 134V566", "#1b3440", 3, 'opacity=".7"') + line("M786 150H1218", "#53606a", 12, 'opacity=".22" stroke-dasharray="14 7"') + box(556, 160, 866, 374, "#010203")
      + box(0, 540, 1920, 292, "#0b1622") + box(718, 575, 46, 16, "#1c7fc0") + box(1206, 575, 28, 16, "#1c7fc0") + box(0, 792, 1920, 40, "#040507") + line("M470 816H690M1240 818H1480M900 822H1120", "#8c887a", 7, 'stroke-dasharray="6 2"')
      + side("lampLeft", 116, 306) + side("lampRight", 1526, 306);
  }
  $("roomScreen").innerHTML = `<svg id="roomScreenSvg" role="img" aria-label="Control room"><defs>${roomDefs}</defs>${scenery()}<g transform="${WALL}" data-do="look" data-arg="1"><g id="wallArt"></g><g id="passArt"></g></g>`
    + monitor("leftArt", 3, "Position", "M476 553L712 557Q718 557 718 564L714 784Q714 790 706 790L460 782Q454 782 454 775L469 560Q470 553 476 553Z", ".2404 .0057 -.0187 .2367 495.7 583", "rCase", oval(481, 754, 19, 14, "#0c0d0b") + line("M506 762L655 766", "#26241f", 3) + oval(667, 776, 5, 2.4, "#7de04a"))
    + `<g data-do="lamp"><title>Lamp</title>` + shape("M776 573H1178Q1184 573 1184 580L1190 784Q1190 791 1183 791H758Q751 791 751 784L768 580Q769 573 776 573Z", "url(#rCaseWarm)", 'stroke="#6b5f55" stroke-width="1.5"') + shape("M786 598H1161L1166 769H777Z", "#3d0d0a") + `<g transform="matrix(.325 0 -.012 .322 790 603)" id="lampArt"></g></g>`
    + monitor("rightArt", 5, "Dish", "M1242 571L1478 566Q1486 566 1486 573L1493 798Q1493 806 1486 806L1244 813Q1237 813 1237 806L1234 579Q1234 571 1242 571Z", ".243 -.0044 .0033 .246 1267.5 603", "rCase", oval(1268, 781, 20, 14, "#0c0d0b") + line("M1296 787L1470 783", "#26241f", 3) + oval(1450, 792, 5, 2.4, "#7de04a")) + "</svg>";

  const LOOKS = [[0, 0, 1920, 832], [560, 160, 858, 374], [1150, 164, 250, 300], [474, 571, 226, 168], [772, 592, 402, 184], [1254, 588, 222, 172]];
  function drawRoom() {
    put("wallArt", wall());
    put("passArt", R.rows && R.phase !== "fault" ? passes() : "");   /* apart, so that the glow is not drawn again at each step */
    put("leftArt", position());
    const mark = lamp(R.phase, R.phase === "opening" ? Math.min(1, R.t / 900) : 0);
    for (const id of ["lampArt", "lampLeft", "lampRight"]) put(id, mark);
    put("rightArt", dish());
    if (R.auto && narrow.matches) R.look = { idle: 1, ready: 4, fault: 1 }[R.phase] ?? 2;
    look("roomScreen", LOOKS[R.look]);
    LOOKS.forEach((_, i) => $("look" + i).setAttribute("aria-pressed", String(R.look === i)));
    $("mirror").disabled = R.phase !== "ready";
    const say = roomWords();
    if ($("roomSay").textContent !== say) $("roomSay").textContent = say;
  }
  function roomWords() {
    if (R.phase === "idle") return (R.freed ? "The crew has pulled the ring out of the bearing. " : "") + "The room waits for a table. Set one at the orbit desk (F1) and send it.";
    if (R.phase === "fault") return "Bearing obstruction. The dish jammed after 4 seconds of light. Look at the dish (5) for the cause, then find it with the visor (F3) and print the proof.";
    const row = R.rows[R.leg], name = place(row);
    if (R.phase === "pass") return `The mirror is moving to row ${R.leg + 1}: ${name}.`;
    if (R.phase === "opening") return "The mirror is open. Light on the three rows.";
    return `On station over row ${R.leg + 1}: ${name}.` + (R.phase === "ready" ? " The three stops are checked. Open the mirror with the slot of the orange monitor." : "");
  }

  /* ---- the room follows what was sent ---- */
  function transmit() {
    if (S.dish[0] || S.dish[1]) return;
    if (R.phase === "fault") { S.step = "table"; S.note = "FREE THE DISH FIRST"; return drawDesk(); }
    Object.assign(R, { phase: "pass", rows: S.rows.map((r) => [...r]), leg: 0, t: 0, look: 0, auto: true, freed: false });
    R.track = track(R.rows);
    S.step = "table";
    tune(880, 988, 1175);
    open("room");
    start();
  }
  function openMirror() {
    if (R.phase !== "ready") return;
    R.phase = "opening"; R.t = 0; R.auto = true;
    tune(262, 330, 392, 523);
    drawRoom();
    start();
  }
  let ticking = false, last = null;
  function start() {
    if (ticking) return;
    ticking = true; last = null;
    window.requestAnimationFrame(tick);
  }
  function tick(now) {
    R.t += last === null ? 16 : Math.min(now - last, 100);
    last = now;
    const next = { pass: [LEG, "hold"], hold: [HOLD, R.leg < 2 ? "pass" : "ready"], opening: [OPENING, "fault"] }[R.phase];
    if (next && R.t >= next[0]) {
      if (R.phase === "hold" && next[1] === "pass") R.leg++;
      R.phase = next[1]; R.t = 0;
      if (R.phase === "hold") beep(1175, 0.15);
      if (R.phase === "ready") tune(784, 1047);
      if (R.phase === "fault") { S.ring = false; drawVisor(); [0, 0.5, 1, 1.5].forEach((t) => { beep(147, 0.3, t, "sawtooth"); }); drawDesk(); }
    }
    drawRoom();
    ticking = ["pass", "hold", "opening"].includes(R.phase);
    if (ticking) window.requestAnimationFrame(tick);
  }

  /* ==================== F3: the visor (still 013) ==================== */
  const ZOOMS = [50, 100, 200, 400, 600, 900];
  const RING = [66, 44];              /* where the swim ring is caught */
  const HUD = "#70f888", RED = "#e80010";
  const hud = (s, x, y, h, fit, color = HUD, end = false) => type(s, end ? x - fit : x, y, h, { stem: h * 0.155, bar: h * 0.145, gap: h * 0.13, round: h * 0.14, fit, color });
  /* The dish on its hill, drawn for a zoom of 100; 0,0 is the bearing. */
  function hill(stuck) {
    const steel = 'stroke="#0c1216" stroke-width="2" stroke-linejoin="round"';
    let stars = "", bolts = "", ribs = "";
    for (let i = 1; i < 150; i++) stars += `M${r1(((Math.sin(i * 12.9898) * 43758.5453) % 1) * 3400)} ${r1(-1200 * Math.abs((Math.sin(i * 78.233) * 9631.77) % 1) + 60)}h.1`;
    for (let i = 0; i < 13; i++) bolts += `M${-84 + i * 14} 40h.1`;
    for (let i = -4; i <= 4; i++) ribs += `M${i * 62} ${r1(-40 + 40 * Math.sqrt(1 - (i / 4.84) ** 2))}Q${i * 40} 20 ${i * 16} 44`;
    const guy = stuck ? "translate(-196 14) scale(.29)" : "translate(-160 14) scale(.29)";
    return box(-3600, -1300, 7200, 2600, "url(#vSky)") + line(stars, "#9fb6c8", 2.4, 'stroke-linecap="round"')
      + shape("M-3600 90L-2900 -20L-2400 150L-1700 40L-1200 130L-700 20L-260 140L300 90L900 -10L1500 110L2400 30L3600 120V1300H-3600Z", "#0a1218") + shape("M-3600 300Q-1200 240 -500 230Q0 200 460 232Q1300 260 3600 330V1300H-3600Z", "#131a18")
      + line("M-72 226L-44 60M72 226L44 60M-66 190L52 110M66 190L-52 110M-58 140L46 70M58 140L-46 70", "#55636b", 7) + box(-92, 222, 184, 12, "#3a444a", steel)
      + at("translate(0 -78) rotate(-21)", shape("M-300 -40Q-190 92 0 96Q190 92 300 -40Z", "url(#vSteel)", steel) + line(ribs, "#46545c", 3) + oval(0, -40, 300, 40, "#aebcc3", steel) + oval(0, -34, 268, 28, "#7f9099") + line("M-240 -34L0 -236L240 -34M0 -6V-236", "#8c9aa2", 5) + oval(0, -240, 17, 12, "#c9d3d8", steel) + oval(0, -262, 5, 5, "#ff3a30"))
      + shape("M-58 26L-34 -34H34L58 26Z", "#6d7c84", steel) + box(-96, 24, 192, 34, "url(#vSteel)", steel) + line(bolts, "#1c262b", 6, 'stroke-linecap="round"') + line("M-96 60H96", "#0d1418", 5, 'stroke-dasharray="6 5"')
      + (stuck ? line("M38 44A28 15 0 0 1 94 44A28 15 0 0 1 38 44", "#1a160a", 17) + line("M38 44A28 15 0 0 1 94 44A28 15 0 0 1 38 44", "#e3d23f", 13.5) + line("M38 44A28 15 0 0 1 94 44A28 15 0 0 1 38 44", "#1a160a", 8, 'stroke-dasharray="4 9"') : "")
      + at(guy, walrus(!stuck, false).replaceAll("url(#d", "url(#v"), 'style="filter:brightness(.72)"');
  }
  $("visorScreen").innerHTML = `<svg id="visorScreenSvg" role="img" aria-label="Visor"><defs>${deskDefs.replaceAll('id="d', 'id="v')}${linear("vSky", [[0, "#02040a"], [0.5, "#0a1420"], [0.6, "#1a2a34"], [1, "#0a1014"]])}${linear("vSteel", [[0, "#93a2aa"], [1, "#4a585f"]])}</defs><rect width="1920" height="832" fill="#020305"/><g id="visorScene"></g><g id="visorArt"></g></svg>`;
  look("visorScreen", [0, 0, 1920, 832]);
  const scale = () => ZOOMS[V.zoom] / 100;
  const seesRing = () => R.phase === "fault" && Math.abs(RING[0] - V.x) * scale() < 170 && Math.abs(RING[1] - V.y) * scale() < 121;
  const proof = () => seesRing() && V.zoom >= 3;
  function drawVisor() {
    put("visorScene", hill(!S.ring));
    $("visorScene").setAttribute("transform", `translate(1000 432) scale(${scale()}) translate(${r1(-V.x)} ${r1(-V.y)})`);
    drawHud();
    $("zoomOut").disabled = V.zoom === 0;
    $("zoomIn").disabled = V.zoom === ZOOMS.length - 1;
    const say = V.note || (R.phase !== "fault" ? "The visor looks at the dish of Cairn Hill. Nothing to report. Aim, zoom and print." : proof() ? "There it is: a yellow swim ring, caught in the bearing. Print it." : seesRing() ? "Something yellow. Zoom in." : "Something stopped the dish. Look for something yellow at the bearing, under the dish.");
    if ($("visorSay").textContent !== say) $("visorSay").textContent = say;
  }
  function drawHud() {
    const s = calm.matches ? 0 : V.clock || 0, two = (n) => String(Math.floor(n)).padStart(2, "0"), hit = proof() ? RED : HUD;
    let g = `<circle cx="1006" cy="432" r="605" fill="none" stroke="${HUD}" stroke-width="7.5"/><circle cx="1006" cy="432" r="556" fill="none" stroke="${HUD}" stroke-width="4"/>` + line("M939 432H1062M1000 410V456", HUD, 4) + line("M892 312H830V344M1108 312H1171V344M892 554H830V522M1108 554H1171V522", hit, 4.5);
    g += hud(`03.${two(17 + s / 60)}.${two(s % 60)}.`, 10, 108, 60, 332) + hud(two((s * 100) % 100), 354, 126, 42, 51) + hud("ZOOM", 1881, 66, 50, 148, HUD, true);
    ZOOMS.forEach((z, i) => { const y = 178 + i * 111; g += `<g data-do="zoom" data-arg="${i}">` + box(1690, y - 30, 220, 108, "transparent") + hud(String(z), 1880, y, 49, String(z).length * 35 - 3, i === V.zoom ? RED : HUD, true) + "</g>"; });
    g += `<g data-do="print">` + box(80, 720, 360, 84, "transparent") + hud("PRINT", 94, 746, 38, 128, RED) + (V.prints ? hud(String(V.prints), 246, 746, 38, 24 * String(V.prints).length, RED) : "") + `<circle cx="393" cy="763" r="18" fill="${RED}" ${proof() ? 'class="blink"' : ""}/></g>`;
    put("visorArt", g);
  }
  function aim(x, y) {
    V.x = Math.max(-900, Math.min(900, x)); V.y = Math.max(-420, Math.min(300, y)); V.note = "";
    drawVisor();
  }
  const nudge = (dx, dy) => { beep(300, 0.02); aim(V.x + (dx * 60) / scale(), V.y + (dy * 60) / scale()); };
  function zoomTo(i) { V.zoom = Math.max(0, Math.min(ZOOMS.length - 1, i)); V.note = ""; beep(500 + 90 * V.zoom, 0.05); drawVisor(); }
  function print() {
    const good = proof();
    V.prints++;
    tune(1200, 900);
    if (good) {
      S.ring = true; S.plotted = false; S.note = "";
      Object.assign(R, { phase: "idle", rows: null, leg: 0, t: 0, auto: true, freed: true });
      drawRoom();
    }
    V.note = good ? `Print ${V.prints}: one swim ring, yellow, in the bearing. The crew has pulled it out and given it back. The orbit desk (F1) can send another table.` : `Print ${V.prints}: ${R.phase === "fault" ? "nothing that explains the fault. Bring the bearing into the frame and zoom in" : "a dish at night"}.`;
    drawVisor();
  }
  /* the clock of the visor runs only while the visor is open */
  let began = null;
  function runClock(now) {
    if (view !== "visor" || calm.matches) { began = null; return; }
    if (began === null) began = now - (V.clock || 0) * 1000;
    V.clock = (now - began) / 1000;
    drawHud();
    window.requestAnimationFrame(runClock);
  }
  let grip = null;
  const pull = (e) => { const r = $("visorScreen").getBoundingClientRect(), k = 1920 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  $("visorScreen").addEventListener("pointerdown", (e) => { const p = pull(e); grip = { p, x: V.x, y: V.y, moved: false }; });
  $("visorScreen").addEventListener("pointermove", (e) => {
    if (!grip) return;
    const p = pull(e), dx = p[0] - grip.p[0], dy = p[1] - grip.p[1];
    if (!grip.moved && Math.hypot(dx, dy) < 14) return;
    grip.moved = true;
    aim(grip.x - dx / scale(), grip.y - dy / scale());
  });
  window.addEventListener("pointerup", () => { if (grip && !grip.moved) grip = null; else if (grip) setTimeout(() => { grip = null; }, 0); });
  window.addEventListener("pointercancel", () => { grip = null; });
  $("visorScreen").addEventListener("wheel", (e) => { e.preventDefault(); zoomTo(V.zoom + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
  $("visorScreen").addEventListener("click", (e) => {
    if (grip && grip.moved) return;
    const hit = e.target.closest("[data-do]");
    if (hit) return hit.getAttribute("data-do") === "zoom" ? zoomTo(Number(hit.getAttribute("data-arg"))) : print();
    const p = pull(e);
    aim(V.x + (p[0] - 1000) / scale(), V.y + (p[1] - 432) / scale());
  });

  /* ==================== controls ==================== */
  const VIEWS = ["desk", "room", "visor"];
  function open(name) {
    view = name;
    for (const v of VIEWS) { $("view-" + v).hidden = v !== name; $("tab-" + v).setAttribute("aria-selected", String(v === name)); }
    ({ desk: drawDesk, room: drawRoom, visor: drawVisor })[name]();
    if (name === "visor" && !calm.matches && began === null) window.requestAnimationFrame(runClock);
  }
  const DO = {
    submit: tryWord,
    clue() { S.clue = (S.clue + 1) % CLUES.length; S.typed = ""; S.wrong = 0; S.note = ""; drawDesk(); },
    go() { S.step = "table"; S.note = ""; S.row = 2; S.col = 0; drawDesk(); },
    cellBack: () => stepCell(-1), cellNext: () => stepCell(1),
    rowUp: () => goCell(S.row - 1, S.col), rowDown: () => goCell(S.row + 1, S.col),
    pick(arg) { if (S.step === "table") goCell(Number(arg[0]), Number(arg[1])); },
    harbour() {
      const i = HARBOURS.indexOf(harbourAt(S.rows[S.row]));
      const free = HARBOURS.map((_, k) => HARBOURS[(i + 1 + k) % HARBOURS.length]).find((h) => !S.rows.some((r) => harbourAt(r) === h));
      S.rows[S.row] = [free.long, free.lat];
      S.pos = 0;
      beep(600, 0.05);
      setCell(S.rows[S.row][S.col]);
    },
    action() { if (S.step === "table") plotOrSend(); },
    trimLeft: () => trim(-1, 0), trimRight: () => trim(1, 0), trimUp: () => trim(0, 1), trimDown: () => trim(0, -1),
    transmit,
    toTable() { S.step = "table"; drawDesk(); },
    mirror: openMirror,
    lamp() { R.phase === "ready" ? openMirror() : DO.look("4"); },
    look(arg) { R.look = Number(arg) === R.look ? 0 : Number(arg); R.auto = false; drawRoom(); },
    aimLeft: () => nudge(-1, 0), aimRight: () => nudge(1, 0), aimUp: () => nudge(0, -1), aimDown: () => nudge(0, 1),
    zoomIn: () => zoomTo(V.zoom + 1), zoomOut: () => zoomTo(V.zoom - 1), print,
    again() { reset((S.clue + 1) % CLUES.length); open("desk"); },
  };
  for (const id of ["submit", "clue", "go", "cellBack", "cellNext", "rowUp", "rowDown", "harbour", "action", "trimLeft", "trimRight", "trimUp", "trimDown", "transmit", "toTable", "mirror", "again", "aimLeft", "aimRight", "aimUp", "aimDown", "zoomIn", "zoomOut", "print"]) $(id).addEventListener("click", () => DO[id]());
  LOOKS.forEach((_, i) => $("look" + i).addEventListener("click", () => { R.look = i; R.auto = false; drawRoom(); }));
  VIEWS.forEach((v) => $("tab-" + v).addEventListener("click", () => open(v)));
  for (const id of ["deskScreen", "roomScreen"]) $(id).addEventListener("click", (e) => {
    const hit = e.target.closest("[data-do]");
    if (hit) DO[hit.getAttribute("data-do")](hit.getAttribute("data-arg"));
    else if (S.step === "granted" && id === "deskScreen") DO.go();
  });
  $("word").addEventListener("input", () => setWord($("word").value));
  $("cell").addEventListener("input", () => {
    const digits = $("cell").value.replace(/\D/g, "").slice(0, 9);
    S.pos = Math.min(digits.length, 8);
    setCell(digits.padEnd(9, "0"));
  });
  $("cell").addEventListener("blur", () => drawDesk());
  $("sound").addEventListener("click", () => {
    sound = !sound;
    if (sound) (audio ??= new window.AudioContext()).resume();
    $("sound").textContent = sound ? "Sound on" : "Sound off";
    $("sound").setAttribute("aria-pressed", String(sound));
    beep(660);
  });

  const KEYS = {
    lock: { Enter: "submit", ArrowDown: "clue" },
    granted: { Enter: "go", " ": "go" },
    table: { Enter: "action", ArrowLeft: "cellBack", ArrowRight: "cellNext", ArrowUp: "rowUp", ArrowDown: "rowDown", l: "harbour", L: "harbour" },
    uplink: { Enter: "transmit", ArrowLeft: "trimLeft", ArrowRight: "trimRight", ArrowUp: "trimUp", ArrowDown: "trimDown", Escape: "toTable" },
    room: { Enter: "mirror", r: "again", R: "again" },
    visor: { ArrowLeft: "aimLeft", ArrowRight: "aimRight", ArrowUp: "aimUp", ArrowDown: "aimDown", "+": "zoomIn", "=": "zoomIn", "-": "zoomOut", p: "print", P: "print" },
  };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const { key } = e, tag = e.target.tagName, typing = tag === "INPUT";
    if (key === "F1" || key === "F2" || key === "F3") { e.preventDefault(); return open(VIEWS[key[1] - 1]); }
    if ((tag === "BUTTON" || tag === "A") && (key === "Enter" || key === " ")) return;
    if (typing && (key === "ArrowLeft" || key === "ArrowRight" || /^l$/i.test(key))) return;
    const act = KEYS[view === "desk" ? S.step : view][key];
    if (act) { e.preventDefault(); return DO[act](); }
    if (typing) return;
    if (view === "room") { if (/^[0-5]$/.test(key)) { R.look = Number(key); R.auto = false; drawRoom(); } return; }
    if (view === "visor") return;
    if (S.step === "lock") {
      if (/^[a-z]$/i.test(key)) setWord(S.typed + key);
      else if (key === "Backspace") { e.preventDefault(); setWord(S.typed.slice(0, -1)); }
    } else if (S.step === "table") {
      if (/^\d$/.test(key)) digit(key);
      else if (key === "Backspace") {
        e.preventDefault();
        S.pos = Math.max(0, S.pos - 1);
        const v = S.rows[S.row][S.col];
        setCell(v.slice(0, S.pos) + "0" + v.slice(S.pos + 1));
      }
    }
  });
  narrow.addEventListener("change", () => open(view));

  drawRoom();
  drawVisor();
  open("desk");
  window.SNOWDRIFT = { S, R, V, open, HARBOURS, CLUES };
})();
