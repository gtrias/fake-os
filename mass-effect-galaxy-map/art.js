"use strict";
/* Line and shape drawings: the bridge, the pilot, ship, probe and the pictures of the codex.
   All of them are the tribute's own. Coordinates of the bridge are those of a frame of 1280 × 720. */
(function () {
  const path = (c, points, close) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };
  const fill = (c, style, points) => { path(c, points, true); c.fillStyle = style; c.fill(); };
  const shade = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const ball = (c, x, y, r, ...stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

  /* The Blackbird from above, nose to the right, from -1 to 1. Two swept radiators and a drum. */
  const HULL = [[1, 0], [.5, .07], [.3, .16], [.02, .17], [-.2, .13], [-.62, .15], [-.72, .08], [-.72, -.08], [-.62, -.15], [-.2, -.13], [.02, -.17], [.3, -.16], [.5, -.07]];
  const WING = [[.02, .15], [-.3, .52], [-.86, .66], [-1, .58], [-.7, .4], [-.42, .13]];
  function ship(c, x, y, size, line = "#58a8b8", dark = "#04161ee0") {
    c.save(); c.translate(x, y); c.scale(size, size); c.lineJoin = "round"; c.lineWidth = 1.6 / size; c.strokeStyle = line; c.fillStyle = dark;
    for (const s of [1, -1]) { path(c, WING.map(([a, b]) => [a, b * s]), true); c.fill(); c.stroke(); path(c, [[-.14, .3 * s], [-.62, .52 * s], [-.92, .58 * s]]); c.stroke(); path(c, [[-.3, .26 * s], [-.7, .45 * s]]); c.stroke(); }
    path(c, HULL, true); c.fill(); c.stroke(); path(c, [[.02, -.17], [.02, .17]]); c.stroke(); path(c, [[.3, -.16], [.3, .16]]); c.stroke(); path(c, [[-.72, .04], [-.86, .06], [-.86, -.06], [-.72, -.04]]); c.stroke();
    c.restore();
  }
  /* The same ship from the side, for the jump. */
  function shipSide(c, x, y, size, burn) {
    c.save(); c.translate(x, y); c.scale(size, size);
    if (burn) { c.globalCompositeOperation = "lighter"; c.save(); c.translate(-.8, .01); c.scale(2.4, .28); ball(c, 0, 0, .5, "#ffffff", "#a8d0ff90", "#3060ff00"); c.restore(); c.globalCompositeOperation = "source-over"; }
    fill(c, shade(c, 0, -.5, 0, .1, "#5c6c88", "#10141e"), [[.05, -.1], [-.3, -.46], [-.82, -.56], [-.95, -.5], [-.62, -.3], [-.45, -.08]]);
    fill(c, shade(c, 0, -.16, 0, .18, "#dce8f8", "#66748c", "#10131c"), [[1, .02], [.52, -.07], [.3, -.15], [0, -.16], [-.2, -.12], [-.7, -.13], [-.78, -.06], [-.78, .08], [-.68, .13], [0, .15], [.3, .13], [.55, .07]]);
    fill(c, "#181c28", [[0, -.16], [.03, -.16], [.03, .15], [0, .15]]); fill(c, "#181c28", [[.28, -.15], [.31, -.15], [.31, .13], [.28, .13]]);
    c.fillStyle = "#ffe0a0"; for (let i = 0; i < 9; i++) { c.fillRect(.055 + i * .024, -.05, .012, .018); if (i % 3) c.fillRect(.055 + i * .024, .02, .012, .018); }
    fill(c, "#ffe9b8", [[.6, -.03], [.72, -.01], [.7, .005], [.6, -.01]]);
    c.restore();
  }

  /* The Swallow: a seed on three legs with one long wing out. */
  function probe(c, x, y, size, lit = "#e8c8b0", dark = "#1c1a20") {
    c.save(); c.translate(x, y); c.scale(size, size); c.lineCap = "round"; c.lineWidth = .03; c.strokeStyle = dark;
    path(c, [[-.1, -.3], [-.3, 0], [-.36, 0]]); c.stroke(); path(c, [[.1, -.3], [.3, 0], [.36, 0]]); c.stroke(); path(c, [[0, -.3], [.03, -.02], [.08, -.02]]); c.stroke();
    fill(c, shade(c, 0, -.9, 1.5, -.7, "#30405c", "#7090b0", "#1c2438"), [[.12, -.62], [1.5, -.98], [1.56, -.86], [.14, -.5]]); c.lineWidth = .01; c.strokeStyle = "#c8dcf0"; for (let i = 1; i < 9; i++) { path(c, [[.12 + i * .155, -.62 - i * .04], [.14 + i * .157, -.5 - i * .04]]); c.stroke(); }
    fill(c, "#28344c", [[-.12, -.6], [-.42, -.5], [-.5, -.34], [-.13, -.5]]);
    fill(c, shade(c, -.2, 0, .2, 0, dark, "#6c6468", lit), [[-.09, -.86], [.09, -.86], [.17, -.7], [.15, -.36], [.08, -.27], [-.08, -.27], [-.15, -.36], [-.17, -.7]]); c.fillStyle = "#c04030"; c.fillRect(-.155, -.55, .31, .045);
    c.strokeStyle = lit; c.lineWidth = .014; path(c, [[0, -.86], [0, -1.28]]); c.stroke(); path(c, [[-.13, -1.12], [0, -1.02], [.13, -1.12]]); c.stroke();
    c.save(); c.translate(0, -1.3); ball(c, 0, 0, .13, "#fff8d8", "#ffd87890", "#ffd87800"); c.restore(); c.restore();
  }

  /* The bridge, for the galaxy to float over. Strips, consoles and the well are mirrored left and right. */
  function bridge(c, w, h) {
    const k = Math.max(w / 1280, h / 720); c.fillStyle = "#04050a"; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.scale(k, k); c.translate(-640, -360);
    fill(c, shade(c, 0, 0, 0, 400, "#05060c", "#0c1220", "#0a0e18"), [[0, 0], [1280, 0], [1280, 720], [0, 720]]);
    for (const s of [1, -1]) {
      c.save(); if (s < 0) { c.translate(1280, 0); c.scale(-1, 1); }
      fill(c, shade(c, 0, 120, 0, 340, "#0a0d16", "#1a2234"), [[0, 130], [360, 96], [470, 190], [0, 330]]); fill(c, "#020308", [[70, 150], [300, 122], [386, 196], [120, 250]]);
      c.strokeStyle = "#26324a"; c.lineWidth = 2; for (let i = 0; i < 7; i++) { path(c, [[i * 58, 128 - i * 5], [i * 74 - 40, 318 - i * 20]]); c.stroke(); }
      fill(c, shade(c, 0, 280, 0, 520, "#1c2740", "#0b101c"), [[0, 352], [512, 232], [560, 262], [0, 452]]); fill(c, shade(c, 200, 300, 400, 620, "#202c46", "#080b14"), [[0, 560], [600, 268], [604, 300], [250, 720], [0, 720]]); fill(c, "#121a2c", [[330, 720], [520, 500], [545, 512], [410, 720]]);
      c.strokeStyle = "#30405c"; path(c, [[90, 640], [250, 520], [420, 390]]); c.stroke(); path(c, [[180, 720], [300, 590]]); c.stroke();
      c.shadowColor = "#a8ccff"; c.shadowBlur = 16; c.fillStyle = "#f4f8ff";
      const strip = (x0, y0, x1, y1, a, b, n) => { for (let i = 0; i < n; i++) { const p = (i + .04) / n, q = (i + .94) / n, e = 1.45, u = 1 - (1 - p) ** e, v = 1 - (1 - q) ** e, A = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u], B = [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v], ha = a + (b - a) * u, hb = a + (b - a) * v; fill(c, "#f4f8ff", [A, B, [B[0], B[1] + hb], [A[0], A[1] + ha]]); } };
      strip(0, 340, 524, 219, 9, 3, 7); strip(0, 452, 606, 262, 22, 5, 7); strip(0, 108, 376, 74, 11, 6, 3);
      c.shadowColor = "#ff5020"; c.shadowBlur = 12; const r = dice(41);
      for (let i = 0; i < 46; i++) { const u = 1 - (1 - i / 46) ** 1.5, x = u * 600, y = 560 - u * 290, z = 1 - u * .8; c.fillStyle = r() < .3 ? "#ffb080" : r() < .6 ? "#f04828" : "#a82c1c"; path(c, [[x, y], [x + 18 * z * (.5 + r()), y - 9 * z], [x + 18 * z, y + 4 * z], [x + 2, y + 12 * z]], true); c.fill(); if (i % 5 === 1) { c.globalAlpha = .28; fill(c, "#ff7038", [[x, y - 8 * z], [x + 34 * z, y - 25 * z], [x + 36 * z, y - 62 * z], [x + 2 * z, y - 48 * z]]); c.globalAlpha = 1; } }
      c.shadowBlur = 0;
      for (const [x, y, z] of [[132, 470, 1], [404, 322, .62]]) { fill(c, "#070910", [[x - 26 * z, y + 74 * z], [x - 22 * z, y - 6 * z], [x - 9 * z, y - 22 * z], [x + 9 * z, y - 22 * z], [x + 22 * z, y - 4 * z], [x + 40 * z, y + 34 * z], [x + 26 * z, y + 74 * z]]); c.beginPath(); c.arc(x, y - 35 * z, 13 * z, 0, 7); c.fillStyle = "#0a0c14"; c.fill(); c.strokeStyle = "#8c3820"; c.lineWidth = 1.5; path(c, [[x + 11 * z, y - 24 * z], [x + 24 * z, y - 4 * z], [x + 41 * z, y + 34 * z]]); c.stroke(); }
      c.restore();
    }
    /* the round window at the bow */
    c.save(); c.beginPath(); c.ellipse(640, 62, 232, 98, 0, 0, 7); c.clip(); c.fillStyle = "#01020a"; c.fillRect(380, -40, 520, 220); const r = dice(7); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(${170 + r() * 80 | 0},${200 + r() * 50 | 0},255,${.2 + r() * .8})`; const z = r() < .1 ? 2 : 1; c.fillRect(400 + r() * 480, -30 + r() * 190, z, z); } c.restore();
    c.shadowColor = "#a8ccff"; c.shadowBlur = 12; c.strokeStyle = "#f0f6ff"; c.lineWidth = 3.5; c.beginPath(); c.ellipse(640, 62, 232, 98, 0, .12 * Math.PI, .44 * Math.PI); c.stroke(); c.beginPath(); c.ellipse(640, 62, 232, 98, 0, .56 * Math.PI, .88 * Math.PI); c.stroke(); c.lineWidth = 2; c.beginPath(); c.ellipse(640, 58, 196, 78, 0, .06 * Math.PI, .94 * Math.PI); c.stroke(); c.shadowBlur = 0;
    for (let i = 1; i < 6; i++) { c.strokeStyle = "#1c2840"; c.lineWidth = 3; path(c, [[640 + (i - 3) * 120, -20], [640 + (i - 3) * 74, 150]]); c.stroke(); }
    c.restore();
  }
  /* The captain, from behind, in a long coat. Stands in front of the hologram. */
  function captain(c, w, h) {
    const k = Math.max(w / 1280, h / 720); c.save(); c.translate(w / 2, h / 2); c.scale(k, k); c.translate(-640, -360);
    const coat = shade(c, 540, 0, 740, 0, "#1c2c4a", "#070a12", "#070a12", "#24365c");
    fill(c, coat, [[566, 720], [574, 560], [552, 540], [560, 452], [584, 420], [622, 406], [658, 406], [696, 420], [720, 452], [728, 540], [706, 560], [716, 720]]);
    fill(c, "#0c1220", [[618, 414], [626, 380], [654, 380], [662, 414], [640, 424]]);
    c.fillStyle = shade(c, 604, 0, 676, 0, "#2c3850", "#0a0c14", "#0a0c14", "#3a4c70"); c.beginPath(); c.ellipse(640, 352, 31, 38, 0, 0, 7); c.fill(); fill(c, "#10131e", [[628, 372], [652, 372], [648, 440], [640, 470], [632, 440]]);
    c.strokeStyle = "#5c84b8"; c.lineWidth = 2; path(c, [[584, 421], [562, 452], [554, 538]]); c.stroke(); path(c, [[696, 421], [718, 452], [726, 538]]); c.stroke(); c.strokeStyle = "#2c3c5c"; path(c, [[574, 446], [612, 470], [668, 470], [706, 446]]); c.stroke(); path(c, [[602, 720], [610, 560], [606, 480]]); c.stroke(); path(c, [[678, 720], [670, 560], [674, 480]]); c.stroke(); c.strokeStyle = "#4c5c80"; c.lineWidth = 1.5; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(614 + i * 6.5, 332 - 14 * Math.sin((i + .5) / 9 * Math.PI)); c.quadraticCurveTo(618 + i * 5.6, 366, 632 + i * 2, 388); c.globalAlpha = .5; c.stroke(); } c.globalAlpha = 1;
    c.restore();
  }

  /* Bruna, lit by the lamps of the bridge on one side and by the consoles on the other. All that does not move is drawn once for each size. */
  let still = null;
  const seat = (c, w, h) => { const tall = w < h, z = tall ? Math.max(w / 620, h / 1100) : Math.max(h / 720, w / 1280); c.translate(w / 2, tall ? h * .42 : h / 2); c.scale(z, z); c.translate(-640, -360); };
  const head = (c) => { c.translate(660, 420); c.scale(1.06, .95); c.translate(-660, -420); };
  function sitter(c, w, h) {
    c.fillStyle = "#04060c"; c.fillRect(0, 0, w, h); c.save(); seat(c, w, h);
    fill(c, shade(c, 0, 0, 1280, 0, "#04060e", "#0e1830", "#101c36", "#060810"), [[-600, -500], [1900, -500], [1900, 1300], [-600, 1300]]);
    c.lineWidth = 3; for (let i = -4; i < 15; i++) { c.strokeStyle = "#060a16"; c.beginPath(); c.moveTo(i * 122, -400); c.quadraticCurveTo(i * 122 + 46, 300, i * 122 - 20, 1100); c.stroke(); c.strokeStyle = "#1e2e50"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(i * 122 + 4, -400); c.quadraticCurveTo(i * 122 + 50, 300, i * 122 - 16, 1100); c.stroke(); c.lineWidth = 3; }
    path(c, [[-600, 330], [640, 292], [1900, 244]]); c.stroke();
    c.save(); c.shadowColor = "#a8b8ff"; c.shadowBlur = 40; c.strokeStyle = "#e8ecff"; c.lineWidth = 9; c.beginPath(); c.arc(1590, 250, 420, 2.5, 3.9); c.stroke(); c.restore();
    c.save(); c.translate(300, 470); c.scale(7, .5); ball(c, 0, 0, 46, "#5068ffb0", "#2030a040", "#10105000"); c.restore(); ball(c, 300, 470, 42, "#ffffff", "#b0c0ff80", "#5060ff00");
    c.save(); c.filter = "blur(5px)"; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#d8501c" : "#f09048"; c.globalAlpha = .55; c.fillRect(930 + i * 44, 610 - i * 13, 30, 9); c.fillRect(960 + i * 44, 640 - i * 12, 20, 6); } c.restore();
    /* shoulders, collar, neck */
    fill(c, shade(c, 380, 0, 930, 0, "#33406a", "#141a2e", "#10131f", "#4c2c28"), [[300, 1500], [356, 760], [372, 610], [420, 556], [540, 506], [600, 470], [716, 470], [776, 506], [890, 550], [934, 606], [956, 760], [1010, 1500]]);
    c.strokeStyle = "#5870a8"; c.lineWidth = 3; path(c, [[372, 610], [420, 556], [540, 506]]); c.stroke(); c.strokeStyle = "#a85030"; path(c, [[934, 606], [890, 550], [784, 508]]); c.stroke(); c.strokeStyle = "#0a0d18"; c.lineWidth = 5; path(c, [[470, 720], [500, 560], [548, 510]]); c.stroke(); path(c, [[838, 720], [812, 560], [770, 510]]); c.stroke();
    fill(c, shade(c, 590, 0, 730, 0, "#8c88b4", "#4c3c50", "#2a2030", "#8c4c38"), [[600, 398], [716, 398], [724, 492], [660, 534], [592, 492]]); fill(c, "#0006", [[600, 420], [716, 420], [710, 452], [662, 478], [606, 452]]);
    fill(c, shade(c, 560, 0, 760, 0, "#4c5c8c", "#1c2440", "#161a2c", "#6c3c30"), [[570, 520], [586, 462], [600, 476], [660, 536], [718, 476], [732, 462], [748, 520], [700, 566], [660, 578], [618, 566]]);
    c.save(); head(c);
    const skin = shade(c, 556, 0, 762, 0, "#d0c4f0", "#b494b4", "#84607a", "#543a50", "#a86450");
    c.beginPath(); c.moveTo(564, 216); c.bezierCurveTo(560, 140, 600, 96, 660, 96); c.bezierCurveTo(722, 96, 760, 140, 755, 218); c.bezierCurveTo(754, 280, 744, 326, 722, 366); c.bezierCurveTo(706, 398, 684, 420, 660, 422); c.bezierCurveTo(634, 420, 612, 398, 597, 366); c.bezierCurveTo(576, 326, 566, 280, 564, 216); c.closePath(); c.fillStyle = skin; c.fill();
    c.save(); c.clip(); c.filter = "blur(9px)";
    fill(c, "#2c1c3c70", [[668, 96], [780, 96], [780, 430], [668, 430], [676, 380], [668, 330], [690, 300], [672, 226]]); fill(c, "#f4ecff70", [[566, 200], [604, 176], [624, 238], [614, 288], [584, 300]]); fill(c, "#e8d8ff50", [[606, 130], [654, 122], [656, 176], [608, 182]]);
    fill(c, "#3c244890", [[588, 226], [644, 220], [646, 256], [592, 258]]); fill(c, "#2c183890", [[676, 220], [738, 226], [734, 258], [676, 256]]); fill(c, "#40244488", [[590, 322], [622, 352], [634, 414], [600, 400]]); fill(c, "#ff906858", [[738, 190], [766, 190], [752, 340], [722, 372]]); c.restore();
    c.lineCap = "round"; c.filter = "blur(1.5px)"; fill(c, "#38203c70", [[664, 236], [682, 306], [674, 322], [656, 322], [662, 300]]); fill(c, "#f0e4ff40", [[650, 240], [656, 240], [659, 302], [651, 308]]); c.strokeStyle = "#2c1630c0"; c.lineWidth = 3; c.beginPath(); c.moveTo(640, 318); c.quadraticCurveTo(658, 328, 678, 317); c.stroke();
    c.restore(); c.restore();
  }
  function pilot(c, w, h, blink = 0, talk = 0) {
    if (still?.width !== w || still.height !== h) { still = document.createElement("canvas"); still.width = w; still.height = h; sitter(still.getContext("2d"), w, h); }
    c.drawImage(still, 0, 0); c.save(); seat(c, w, h); c.save(); head(c);
    /* mouth, eyes, brows: few lines, soft */
    c.save(); c.filter = "blur(1.5px)";
    const open = 2 + talk * 7; fill(c, "#7c3c50", [[627, 357], [646, 350], [659, 353], [673, 350], [693, 356], [676, 360], [659, 361], [643, 360]]); fill(c, "#1c0a18", [[629, 357], [659, 359], [692, 356], [676, 358 + open], [659, 360 + open], [643, 358 + open]]); fill(c, "#a05868", [[633, 359 + open], [659, 362 + open], [688, 358 + open], [674, 371 + open], [659, 373 + open], [644, 371 + open]]); c.restore();
    for (const [x, s] of [[617, 1], [705, -1]]) {
      c.save(); c.translate(x, 243); c.scale(s, 1); const lid = blink ? .12 : 1;
      c.save(); c.scale(1, lid); c.beginPath(); c.moveTo(-23, 2); c.quadraticCurveTo(-4, -15, 23, 1); c.quadraticCurveTo(2, 13, -23, 2); c.closePath(); c.fillStyle = s > 0 ? "#dcd8ec" : "#8c7c94"; c.fill(); c.clip(); c.beginPath(); c.arc(1, -1, 9.5, 0, 7); c.fillStyle = "#4c3424"; c.fill(); c.beginPath(); c.arc(1, -1, 4.5, 0, 7); c.fillStyle = "#0a0608"; c.fill(); c.fillStyle = "#fff"; c.fillRect(-4, -6, 3, 3); c.restore();
      c.strokeStyle = "#1c1020"; c.lineWidth = 3.5; c.lineCap = "round"; c.beginPath(); c.moveTo(-24, 3); c.quadraticCurveTo(-4, blink ? 6 : -16, 24, 1); c.stroke(); c.lineWidth = 7; c.strokeStyle = "#2c1c24"; c.beginPath(); c.moveTo(-28, -21); c.quadraticCurveTo(-4, -34, 26, -22); c.stroke(); c.restore();
    }
    /* hair: short, dark, with a grey lock; headset */
    c.beginPath(); c.moveTo(556, 250); c.bezierCurveTo(534, 150, 570, 62, 664, 60); c.bezierCurveTo(756, 60, 788, 146, 764, 254); c.bezierCurveTo(757, 206, 752, 170, 734, 142); c.bezierCurveTo(706, 132, 668, 112, 640, 104); c.bezierCurveTo(612, 128, 580, 160, 574, 190); c.bezierCurveTo(566, 208, 562, 226, 556, 250); c.closePath(); c.fillStyle = shade(c, 544, 0, 780, 0, "#6c78a8", "#1c1a2c", "#120f1a", "#6c3420"); c.fill();
    c.save(); c.clip(); c.lineWidth = 2; for (let i = 0; i < 26; i++) { c.strokeStyle = i > 8 && i < 13 ? "#b0b8d470" : i < 9 ? "#8c98c840" : "#50384038"; c.beginPath(); c.moveTo(640 + (i - 13) * 2, 58); c.quadraticCurveTo(560 + i * 9, 96, 552 + i * 9, 176); c.stroke(); } c.restore();
    c.strokeStyle = "#30384c"; c.lineWidth = 9; c.beginPath(); c.moveTo(556, 250); c.bezierCurveTo(526, 120, 580, 44, 664, 44); c.bezierCurveTo(750, 44, 800, 120, 766, 250); c.stroke(); c.strokeStyle = "#8c9cc8"; c.lineWidth = 2; c.beginPath(); c.moveTo(549, 226); c.bezierCurveTo(530, 116, 584, 41, 664, 41); c.stroke();
    for (const [x, col] of [[553, "#8494c0"], [767, "#8c4a34"]]) { c.fillStyle = "#141824"; c.beginPath(); c.ellipse(x, 262, 15, 32, 0, 0, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 2.5; c.stroke(); } c.strokeStyle = "#3c4660"; c.lineWidth = 5; c.beginPath(); c.moveTo(553, 290); c.quadraticCurveTo(562, 364, 612, 378); c.stroke(); c.fillStyle = "#98a8d0"; c.beginPath(); c.ellipse(614, 378, 9, 5, .2, 0, 7); c.fill();
    c.restore();
    c.restore();
  }

  /* Pictures of the codex, 512 × 256. */
  const label = (c, text, x, y, align = "center", col = "#b4e4ec", size = 16) => { c.font = size + 'px "Daysail Text", sans-serif'; c.textAlign = align; c.fillStyle = col; c.fillText(text, x, y); };
  const dusk = (c, a = "#04060e", b = "#122038") => { c.fillStyle = shade(c, 0, 0, 0, 256, a, b); c.fillRect(0, 0, 512, 256); const r = dice(99); for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(190,215,255,${r() * .8})`; c.fillRect(r() * 512, r() * 256, 1, 1); } };
  const sun = (c, x, y, r, col) => { c.globalCompositeOperation = "lighter"; ball(c, x, y, r * 2.6, col, col + "50", col + "00"); c.globalCompositeOperation = "source-over"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); ball(c, x, y, r, "#ffffff", "#ffffffa0", "#ffffff00"); };
  const globe = (c, x, y, r, col, lx, ly) => { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = col; c.fillRect(x - r, y - r, 2 * r, 2 * r); const l = Math.hypot(lx, ly); c.fillStyle = shade(c, x + lx / l * r * .5, y + ly / l * r * .5, x - lx / l * r * .7, y - ly / l * r * .7, "#0000", "#000000e8"); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
  const PICTURES = {
    probe: (c) => { dusk(c, "#0c0c18", "#6c3c30"); sun(c, 96, 172, 26, "#ff6038"); fill(c, "#1c1214", [[0, 214], [160, 198], [340, 206], [512, 192], [512, 256], [0, 256]]); probe(c, 236, 226, 118); },
    buoy: (c) => { dusk(c); fill(c, shade(c, 0, 180, 0, 256, "#c8dcf0", "#4c6888"), [[0, 206], [120, 190], [300, 200], [512, 184], [512, 256], [0, 256]]); fill(c, shade(c, 220, 0, 292, 0, "#28303c", "#c87838", "#5c2c18"), [[224, 206], [238, 128], [274, 128], [288, 206]]); fill(c, "#d8e4f0", [[214, 212], [226, 182], [286, 186], [300, 212]]); c.strokeStyle = "#a8b8cc"; c.lineWidth = 3; path(c, [[256, 128], [256, 74]]); c.stroke(); ball(c, 256, 70, 60, "#fff4c8", "#ffd87850", "#ffd87800"); },
    ship: (c) => { dusk(c); c.strokeStyle = "#1c3c50"; for (let i = 0; i < 17; i++) { path(c, [[i * 32, 0], [i * 32, 256]]); c.stroke(); path(c, [[0, i * 32], [512, i * 32]]); c.stroke(); } ship(c, 256, 128, 150, "#9ce0e8", "#08283ae0"); },
    colours: (c) => { dusk(c); [["#ff5a30", 16, "3,000°"], ["#ff9038", 24, "4,500°"], ["#ffc870", 31, "5,800°"], ["#90b0ff", 44, "9,000°"]].forEach(([col, r, t], i) => { sun(c, 70 + i * 122, 112, r, col); label(c, t, 70 + i * 122, 214); }); },
    locked: (c) => { dusk(c); sun(c, 150, 128, 34, "#ff5a30"); c.strokeStyle = "#2898b8"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(150, 128, 220, 92, 0, 0, 7); c.stroke(); for (const a of [-.9, 0, .9]) { const x = 150 + 220 * Math.cos(a), y = 128 + 92 * Math.sin(a), d = Math.hypot(150 - x, 128 - y); globe(c, x, y, 21, "#c08058", 150 - x, 128 - y); c.strokeStyle = "#fff"; c.lineWidth = 3; path(c, [[x + (150 - x) / d * 19, y + (128 - y) / d * 19], [x + (150 - x) / d * 33, y + (128 - y) / d * 33]]); c.stroke(); } label(c, "the flag always points at the sun", 500, 244, "right", "#7c98a8", 14); },
    giant: (c) => { dusk(c); c.globalCompositeOperation = "lighter"; ball(c, 120, 150, 330, "#ff7038", "#c0381880", "#40101000"); c.globalCompositeOperation = "source-over"; c.beginPath(); c.arc(120, 150, 150, 0, 7); c.fillStyle = shade(c, 0, 60, 240, 260, "#ffc890", "#ff7038", "#c03818"); c.fill(); c.beginPath(); c.arc(420, 150, 1.5, 0, 7); c.fillStyle = "#ffe08c"; c.fill(); label(c, "a sun like ours, before", 420, 178, "center", "#b4c4cc", 14); },
    pulsar: (c) => { dusk(c); c.save(); c.translate(256, 128); c.rotate(-.5); c.globalCompositeOperation = "lighter"; for (const s of [1, -1]) fill(c, shade(c, 0, 0, s * 270, 0, "#d8e8ff", "#6088ff60", "#2040a000"), [[0, -1], [s * 290, -46], [s * 290, 46], [0, 1]]); c.restore(); c.strokeStyle = "#4c70c0"; for (let i = 1; i < 5; i++) for (const s of [1, -1]) { c.beginPath(); c.ellipse(256 + s * i * 15, 128, i * 15, i * 25, 0, 0, 7); c.stroke(); } sun(c, 256, 128, 8, "#a8c0ff"); },
    orbits: (c) => { dusk(c); sun(c, 256, 128, 14, "#ffc870"); [[44, "#c08058", 1.8], [88, "#58a0d0", .7], [170, "#e8d8b8", 3.6]].forEach(([r, col, a]) => { c.strokeStyle = "#2898b8"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(256, 128, r * 1.35, r * .58, 0, 0, 7); c.stroke(); globe(c, 256 + r * 1.35 * Math.cos(a), 128 + r * .58 * Math.sin(a), 6 + r * .06, col, -Math.cos(a), -Math.sin(a)); }); },
    shadows: (c) => { dusk(c, "#100c18", "#a05c40"); sun(c, 82, 142, 26, "#ff5a30"); sun(c, 400, 46, 4, "#ffd890"); fill(c, "#6c4430", [[0, 176], [512, 168], [512, 256], [0, 256]]); fill(c, "#1c0e10c0", [[262, 212], [300, 206], [508, 214], [508, 234]]); fill(c, "#2c1a16b0", [[250, 210], [282, 210], [212, 256], [150, 256]]); fill(c, shade(c, 230, 0, 306, 0, "#e88058", "#5c3428", "#8c7050"), [[236, 214], [246, 128], [272, 104], [292, 136], [300, 214]]); },
    weight: (c) => { dusk(c); [[90, 30, "0.5 g"], [222, 47, "1 g"], [384, 72, "1.2 g"]].forEach(([x, r, t], i) => { globe(c, x, 118, r, ["#7ca878", "#58a0d0", "#6ca8a8"][i], -1, -.8); label(c, t, x, 226); }); },
    scoop: (c) => { c.fillStyle = shade(c, 0, 0, 0, 256, "#1c1420", "#a07850", "#f0dcb8", "#8c5c3c"); c.fillRect(0, 0, 512, 256); const r = dice(5); c.filter = "blur(4px)"; for (let i = 0; i < 40; i++) { c.fillStyle = r() < .5 ? "#fff0d850" : "#7c482c50"; c.beginPath(); c.ellipse(r() * 512, 120 + r() * 140, 60 + r() * 120, 3 + r() * 9, 0, 0, 7); c.fill(); } c.filter = "none"; shipSide(c, 262, 112, 118, true); },
    pilot: (c) => { c.save(); c.beginPath(); c.rect(0, 0, 512, 256); c.clip(); c.translate(-104, 0); pilot(c, 720, 405); c.restore(); },
  };
  window.ART = { bridge, captain, pilot, ship, shipSide, probe, picture: (name, c) => { c.save(); c.clearRect(0, 0, 512, 256); PICTURES[name](c); c.restore(); }, names: Object.keys(PICTURES), path };
})();
