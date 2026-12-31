// The four views of MARGINALIA. Each one draws the state W.S; m holds what is still moving, hit() names the places one can touch.
"use strict";
(function () {
  const P = PEN, { C } = P, A = ARCHIVE, { BOOKS, LINES, NAME, NOTE } = TEXTS, V = {};
  const title = (b) => b.title.join(" ").replace("’", "'"), T = (s, x, y, size, color, o) => P.text(s, x, y, size, color, o);

  /* ---- 1. The shelf ---- */
  V.shelf = (W, m, hit) => {
    const { S } = W, { g } = P, n = BOOKS.length, book = (k) => BOOKS[S.order[A.mod(S.sel + k, n)]], b = book(0), sum = A.total(b);
    P.layer("room-shelf", 0, 0, 1250, 850, () => { ROOM.room("shelf"); ROOM.edges("shelf"); });
    ROOM.covers(m.turn, hit);
    P.glow(445, 410, 80, 46, "200,140,50", .4);
    // Six books at the left, the chosen one is the third.
    [82, 200, 317, 434, 547, 665].forEach((y, i) => {
      const x = book(i - 2), on = i === 2; if (on) { P.glow(66, y + 40, 78, 90, "232,170,60", .62); P.glow(110, y + 90, 60, 40, "240,190,80", .5); }
      g.save(); g.translate(0, y); P.layer(`thumb-${x.id}-${on}`, 44, -6, 88, 118, () => P.cover(x, 53.5, 0, 71, 97, on ? "gold" : "grey"), true); g.restore();
      T(title(x).slice(0, 14), 138, y + 2.5, 4.6, on ? C.white : "#a89b90", { weight: 700, alpha: on ? 1 : .6 }); T(`${x.shelf}  ${x.mark}`, 138, y + 8.5, 7, on ? C.white : "#c4b8ac", { weight: 700, spacing: .3, alpha: on ? 1 : .6 }); if (on) P.dot(141, y + 16, C.gold, 1.6);
      hit(46, y - 4, 136, 112, on ? { act: "open" } : { turn: i - 2 });
    });
    P.layer("wires-shelf", 330, 80, 880, 700, () => {
      const { g } = P; g.strokeStyle = "#8a5a10"; g.lineWidth = 2.6; g.beginPath(); g.arc(372, 404, 11.2, 0, 7); g.stroke(); g.strokeStyle = "#ffd765"; g.lineWidth = 1.6; g.beginPath(); g.arc(372, 404, 11.6, 0, 7); g.stroke(); P.dot(372, 404, "#b07a1c", 8.5); P.dot(372, 404, "#ffe07a", 4.6);
      P.wire([[392, 404], [530, 404], [530, 321.5], [598, 321.5]], 26, "#d79a4c"); P.dots([[425, 404], [448, 404], [485, 404], [490, 404]]); P.dots([[414, 404], [438.5, 404], [604, 321.5]], C.gold);
      P.wire([[793, 313], [615, 313], [615, 330], [755, 330]], 8.5, "#d9a55c"); P.dot(614.5, 321.5, "#f2d9b0", 1.3);
      P.node(715.5, 341.5); P.wire([[715.5, 349], [715.5, 374.5], [831.7, 374.5], [831.7, 131], [1009, 131], [1016, 126]], 19);
      for (let i = 1; i < 11; i++) P.wire([[831.7, 131 + i * 20.5 + 17], [831.7, 131 + i * 20.5], [1009, 131 + i * 20.5], [1016, 126 + i * 20.5]], 15, C.line, .9, i > 6 ? .75 - (i - 6) * .14 : .9);
      P.dots([[881, 131], [896, 131], [956, 131], [831.7, 226], [831.7, 236], [831.7, 301]]);
      P.wire([[1033, 125], [1182, 125], [1182, 398.5], [739, 398.5], [739, 452]], 18, "#c07c35"); P.dots([[1182, 192], [1182, 287], [1182, 371.5], [788.5, 398.5], [817, 398.5], [823.5, 398.5], [1008.5, 398.5], [1016, 398.5], [1091, 398.5], [739, 451]]); P.dots([[1182, 277.5], [739, 456.5]], C.gold); P.glow(1070, 398, 90, 16, "210,130,50", .5);
      P.wire([[809, 611.5], [857, 611.5], [857, 493.5], [880, 493.5]], 16); P.wire([[857, 545], [857, 521.5], [880, 521.5]], 14); P.wire([[857, 573], [857, 549.5], [880, 549.5]], 14); P.dots([[823, 611], [857, 527.5], [880, 493.5], [880, 549.5]]); P.dots([[880, 521], [857, 551.5]], C.gold);
      P.wire([[995, 509], [995, 503.5], [1135, 503.5], [1135, 592], [995.5, 592], [995.5, 613]], 10); P.dots([[995, 508.5], [1026, 503.5], [1048.5, 503.5], [1135, 547], [1103.5, 592], [1028.5, 592], [1018.5, 592], [995.5, 613.5]]);
    });
    // The books that come before the chosen one, and the chosen one in the bar.
    for (let i = 0; i < 6; i++) { const x = book(i - 6), y = 191 + i * 19.5, a = [.55, .95, 1, .8, .6, .4][i], o = { weight: 700, alpha: a, blur: i === 5 ? 1.1 : 0 }; T(title(x), 621, y, 7.2, "#f0cf9e", o); T(`${x.shelf}  LENT ${String(A.total(x)).padStart(2)}`, 812, y, 7.2, "#d9a070", { ...o, weight: 500, italic: true, align: "right" }); hit(618, y - 9, 196, 19, { turn: i - 6 }); }
    T("- CHOSEN -", 713, 301.5, 6.8, "#f0d8b4", { weight: 700, align: "center", spacing: .5 }); P.pill(620, 317.2, 155, 8.8, title(b), [776, 41, b.shelf], { halo: 48, glow: 1 }); hit(616, 311, 204, 20, { act: "open" });
    // Who has read it. Nothing hides better than a book with no rows here.
    P.pill(854, 119.4, 122, 8.8, "LENT TO", [994, 17, String(sum)], { halo: 22 });
    for (let i = 0; i < 10; i++) { const l = b.loans[i], y = 142.3 + i * 20.4, a = [1, 1, 1, 1, 1, .85, .7, .6, .45, .3][i]; if (l) { T(l[0], 854, y, 7.4, "#f3d5a6", { weight: 700, alpha: a, spacing: .1 }); T(l[1] + "×", 1002, y, 7.4, "#f3d5a6", { weight: 700, alpha: a, align: "right" }); } else T(!sum && !i ? "NOBODY YET" : "· · ·", 854, y, 7.4, "#a87850", { weight: 700, alpha: !sum && !i ? 1 : a * .4, blur: !sum && !i ? 0 : .8 }); }
    for (const [i, s, k] of [[0, "SHELF", "shelf"], [1, "LOANS", "loans"]]) { const y = 154.3 + i * 20.6, on = S.sort === k; T(s, 1152, y, 6.6, C.white, { weight: 700, align: "right", spacing: .2 }); P.node(1162, y, on ? C.gold : "#d8cfc4", "#b8aea4", 5.4); hit(1120, y - 10, 56, 20, { sort: k }); }
    // The chosen book, its pages and its first words.
    P.layer(`big-${b.id}`, 660, 470, 160, 205, () => P.cover(b, 683, 485.5, 119, 165.5, "copper")); P.glow(742, 482, 70, 44, "250,210,100", .85 + m.lamp * .1); P.glow(735, 520, 70, 70, "250,200,90", .4); P.node(739, 467.5, C.white, C.white, 6.6); hit(674, 460, 134, 206, { act: "open" });
    T("‹", 890, 463, 11, C.gold, { align: "center" }); T(String(b.pages), 909, 463.4, 9, "#f2b83a", { align: "center", weight: 500, spacing: .5 }); T("›", 928, 463, 11, C.gold, { align: "center" }); hit(880, 452, 20, 22, { act: "prev" }); hit(918, 452, 20, 22, { act: "next" });
    P.glow(995, 522, 34, 34, "240,200,70", .5);
    for (let c = -4; c <= 3; c++) for (let r = 0; r < 3; r++) { const k = Math.abs(c), a = (c > 0 ? [1, .6, .18, .06] : [1, .95, .6, .2, .08])[k], x = 995 + c * 23.7, y = c ? 492 + r * 30 : [483, 522, 561][r], on = !c && r === 1; P.soft(P.box(x - 7.4, y - 10.4, 14.8, 20.8), on ? "#ffe773" : r === 1 && k === 1 ? "#d08a3c" : "#bd7436", k > 2 ? 2.4 : .25, a); if (k < 3) { g.save(); g.globalAlpha = a; if (on) P.dot(x, y + 5.6, "#a8641a", 1.7); else { g.strokeStyle = "#ecb45c"; g.lineWidth = .7; g.beginPath(); g.arc(x, y - 2.8, 2.9, 0, 7); g.stroke(); } g.restore(); } }
    P.layer(`card-${b.id}`, 885, 610, 235, 130, () => {
      const { g } = P, c = P.canvas(235 * P.unit, 130 * P.unit), old = P.use(c.getContext("2d"), P.unit), k = P.g; k.scale(P.unit, P.unit); k.translate(-885, -610); let f = k.createLinearGradient(893, 617, 930, 735); f.addColorStop(0, "#b9753f"); f.addColorStop(.4, "#80502f"); f.addColorStop(1, "#4a3226"); k.fillStyle = f; k.fillRect(893, 617.5, 212, 118);
      T(`Name:     ${title(b)}`, 912, 636, 7, "#ffdca4", { weight: 700, glow: 3 }); T(`By:       ${b.by}`, 912, 646, 7, "#ffdca4", { weight: 700, glow: 3 }); P.paragraph(b.blurb, 912, 664, 172, 7.6, 11, "#ffd9a0", { weight: 500, glow: 2 });
      k.globalCompositeOperation = "destination-in"; f = k.createLinearGradient(0, 690, 0, 738); f.addColorStop(0, "#000"); f.addColorStop(1, "transparent"); k.fillStyle = f; k.fillRect(885, 610, 235, 130); f = k.createLinearGradient(1040, 0, 1106, 0); f.addColorStop(0, "#000"); f.addColorStop(1, "rgba(0,0,0,.25)"); k.fillStyle = f; k.fillRect(885, 610, 235, 130); P.use(...old); g.drawImage(c, 885, 610, 235, 130);
    }); hit(893, 474, 215, 256, { act: "open" });
  };

  /* ---- 2. The sheet ---- */
  const COL = [0, 1, 2, 3, 4, 5, 6].map((i) => 762.5 + i * 24.17), ROW = [258, 321, 366, 391, 436, 500], OUT = [756, 780, 804, 828, 862, 886, 910], marks = {};
  const field = (rows, x, y, wide, size, ink, o = {}) => rows.forEach(([k, v], i) => { T(k + ":", x, y + i * (o.lead ?? 10.2), size, o.soft ?? "#6b5220", { weight: 700, ...o }); T(v, x + wide, y + i * (o.lead ?? 10.2), size, ink, { weight: 500, ...o }); });
  const SHEETS = {
    drawing() { // our own plan of a gutter
      const { g } = P, ink = "#4a2c12", w = (p, r = 0, a = 1, wd = 1.1) => P.wire(p, r || .01, ink, wd, a), t = (s, x, y, o = {}) => T(s, x, y, 8.6, ink, { weight: 500, ...o }); T("How the water goes", 330, 210, 9.6, C.ink, { weight: 700 });
      w([[330, 262], [452, 330]], 0, 1, 1.8); w([[330, 272], [446, 337]]); for (let i = 0; i < 6; i++) w([[346 + i * 18, 271 + i * 10], [340 + i * 18, 281 + i * 10]]); g.strokeStyle = ink; g.lineWidth = 1.8; g.beginPath(); g.arc(474, 342, 24, 0, Math.PI); g.stroke(); g.lineWidth = .8; g.beginPath(); g.arc(474, 342, 20, .12, Math.PI - .12); g.stroke(); w([[450, 342], [446, 337]]); w([[498, 342], [503, 338]], 0, 1, 1.6); w([[432, 345], [432, 560]], 0, 1, 1.6);
      for (const s of [-6, 6]) w([[474 + s, 364], [474 + s, 392], [446 + s, 416], [446 + s, 560], [474 + s * 1, 586]], 8, 1, 1.4); for (const y of [450, 520]) w([[432, y], [454, y]], 0, 1, 2.2); w([[486, 578], [548, 578], [540, 626], [494, 626], [486, 578]], 0, 1, 1.4); g.beginPath(); g.ellipse(517, 578, 31, 5, 0, 0, 7); g.stroke(); w([[330, 628], [640, 628]], 0, .7); for (let i = 0; i < 16; i++) w([[336 + i * 19, 628], [330 + i * 19, 635]], 0, .5); for (const [x, y] of [[470, 300], [486, 280], [462, 274], [478, 322]]) P.motif("drop", x, y, 4, ink, .9);
      for (const [x, y, x2, s, s2] of [[498, 352, 560, "the gutter", "one thumb in twelve paces"], [458, 440, 560, "the pipe", "it laughs when it is clear"], [454, 520, 560, "the clip", "use the long screws"], [540, 598, 580, "the bucket", "with a hook"]]) { w([[x, y], [x2 - 4, y]], 0, .7, .7); P.dot(x, y, ink, 1.4); t(s, x2, y - 1, { weight: 700 }); t(s2, x2, y + 10, { italic: true }); }
      t("Fig. 9", 330, 662, { weight: 700 }); t("Rain is only water that knows the way down.", 366, 662, { italic: true });
    },
    stamps() { const { g } = P; T("Date due", 330, 210, 9.6, C.ink, { weight: 700 }); g.strokeStyle = "#7a5426"; g.lineWidth = .8; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(330 + i * 82.5, 232); g.lineTo(330 + i * 82.5, 592); g.stroke(); } for (let i = 0; i <= 15; i++) { g.beginPath(); g.moveTo(330, 232 + i * 24); g.lineTo(660, 232 + i * 24); g.stroke(); } T("No date was ever stamped on this sheet.", 495, 624, 9.2, "#6a4a20", { align: "center", italic: true }); },
  };
  V.page = (b, sheet, key) => { // the paper with its text
    const body = (b.sheets ?? [b.body])[sheet]; P.paper(281, 126, 420, 599.5);
    P.wire([[492, 187], [492, 172], [682, 172]], 10, "#4a2c10", .8); P.dot(492, 187, "#1a0f06", 2); P.dots([[612, 172], [631, 172], [639, 172], [681, 172], [688, 172], [691, 172]], "#1a0f06", 1);
    marks[key] = []; if (typeof body === "string") SHEETS[body](); else {
      field([["Name", title(b)], ["Written by", b.by.replace("’", "'")], ["Shelf", `${b.shelf}, ${b.pages} pages`]], 330, 212, 78, 9.4, "#2a1a0c"); let y = 262, first = true;
      for (const [kind, s] of body) if (kind === "h") { y += first ? 0 : 9; T(s, 330, y, 9.6, C.ink, { weight: 700 }); y += 16.5; } else { if (first) { first = false; T(s[0], 327.5, y - 2, 14, "#3a3a22", { weight: 700 }); const rest = P.paragraph(s, 330, y, 330, 9.9, 12.4, C.ink, { weight: 500, skip: true }); y = rest.y + 5; marks[key].push(...rest.marks); } else { const r = P.paragraph(s, 330, y, 330, 9.9, 12.4, C.ink, { weight: 500 }); marks[key].push(...r.marks); y = r.y + 5; } }
    }
    T(String(b.sheets ? 21 + sheet : 1), 490, 693, 7.4, C.ink, { weight: 700, align: "center" });
  };
  V.sheet = (W, m, hit) => {
    const { S } = W, { g } = P, b = W.book(), key = `page-${b.id}-${S.sheet}`, list = W.sheets(), slip = W.onSlipSheet();
    P.layer("room-sheet", 0, 0, 1250, 850, () => { ROOM.room("sheet"); ROOM.edges("sheet"); });
    P.layer("wires-sheet", 220, 0, 780, 850, () => {
      P.wire([[227.5, 0], [227.5, 330], [249, 331]], 14, "#a89c92", .8, .5); P.wire([[613.5, 0], [613.5, 112], [622, 113]], 9, "#a89c92", .8, .55); P.wire([[957, 387], [975.5, 387], [975.5, 850]], 18, "#a89c92", .8, .5); P.wire([[957, 538], [975.5, 538], [975.5, 570]], 18, "#a89c92", .8, .5); P.wire([[788, 730], [788, 737.5], [893.5, 737.5], [893.5, 766]], 9, "#c0b2a4", .8, .7);
      P.wire([[727, 175], [768.5, 175], [768.5, 141.5], [835, 141.5], [835, 224]], 11, "#c98a4c"); P.dots([[754, 172.5], [768.5, 150], [768.5, 154], [799, 141.5], [835, 197], [835, 211], [835, 215], [835, 222]], C.cream, 1.2); P.glow(850, 252, 90, 34, "240,214,170", .32);
      for (const x of COL) P.wire([[835, 220], [835, 236], [x, 236], [x, 250]], 11, "#c0854a", .8);
      const net = (y0, y1) => { const y = (y0 + y1) / 2; for (let i = 0; i < 6; i++) { P.wire([[COL[i], y0], [COL[i], y], [COL[i + 1], y], [COL[i + 1], y1]], 11, "#c0854a", .8, .85); P.wire([[COL[i + 1], y0], [COL[i + 1], y], [COL[i], y], [COL[i], y1]], 11, "#c0854a", .8, .85); } };
      ROW.slice(0, -1).forEach((y, i) => { if (A.STEPS[i] === null) for (const x of COL) P.wire([[x, y + 8], [x, ROW[i + 1] - 8]], 1, "#c0854a", .8); else net(y + 8, ROW[i + 1] - 8); });
      OUT.forEach((x, i) => P.wire([[COL[i], 508], [COL[i], 533], [x, 541], [x, 572]], 6, "#c0854a", .8)); for (let i = 0; i < 40; i++) { const r = i % 5, c = i * 5 % 7; P.dot(COL[c], ROW[r] + 11 + P.hash(i, 1, 2) * (ROW[r + 1] - ROW[r] - 22) * .3, C.cream, 1.1); } for (const x of OUT) P.dots([[x, 552], [x, 558], [x, 563.5], [x, 568]], C.cream, 1.05);
      T("THE CROSSINGS 02.07", 961, 431, 7, "#f0dfc4", { turn: 1, weight: 700, spacing: .1, glow: 6 }); T("SEVEN STRANDS", 961, 565, 7, "#e6dbce", { turn: 1, weight: 700, spacing: .1 }); T("FOUR CROSSINGS", 961, 628, 7, "#a99f96", { turn: 1, italic: true, spacing: .1, alpha: .6 });
    });
    P.pill(281, 101.8, 154, 8.8, title(b), [446, 15.5, String(b.pages)], { halo: 20, glow: .5, end: "#8a4a22" }); T(slip ? "A SLIP WAS HERE" : "OSIER BANK ROOMS", 622, 104.5, 7.2, C.white, { weight: 700, spacing: .1 });
    for (let i = 0; i < list.length; i++) { const y = 138 + i * 37.4, on = i === S.sheet; if (on) P.glow(257, y, 34, 34, "240,220,130", .6); g.save(); g.globalAlpha = on ? 1 : [.95, .9, .85, .6, .4][i]; g.fillStyle = on ? "#f8ecb4" : "#cf8650"; g.fillRect(249.5, y - 10.5, 15, 21); if (on) P.dot(257, y + 5.6, "#b9762c", 1.5); else { g.strokeStyle = "#f0b87c"; g.lineWidth = .8; g.beginPath(); g.arc(257, y - 3, 3, 0, 7); g.stroke(); } g.restore(); hit(243, y - 18, 28, 36, { sheet: i }); }
    P.layer(key, 281, 126, 420, 600, () => V.page(b, S.sheet, key));
    if (slip) {
      const { g } = P; NOTE.forEach((s, i) => T(s, 331, 621 + i * 13.5, 9.4, "#8a2c14", { face: "Slip Mono", tilt: -.012 }));
      g.save(); g.translate(617, 640); g.rotate(.05); g.shadowColor = "rgba(40,16,4,.6)"; g.shadowBlur = 8 * P.unit; g.fillStyle = "#f1e3c6"; g.fillRect(-52, -31, 104, 62); g.shadowColor = "transparent"; [A.SLIP.name, ...A.SLIP.numbers.slice(0, 3).map((l) => l[0].concat(l[1]).slice(0, 6))].forEach((l, i) => T(l.map((n) => String(n).padStart(2, "0")).join(" "), -46, -19 + i * 13, 8, "#4a2a14", { face: "Slip Mono" })); g.restore(); hit(560, 604, 116, 72, { act: S.crossed ? "tocount" : "pin" });
      marks[key].forEach(([x, y], i) => { const on = S.found.includes(i); if (on) { g.strokeStyle = "#a8321a"; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y - .4, 7.4, 0, 7); g.stroke(); } P.glow(x, y + 6, 7, 7, "255,236,200", .8); P.dot(x, y + 6, "#c8200a", 1.75); if (m.pin === i && m.pulse > 0) P.glow(x, y, 30, 30, "255,210,110", m.pulse); hit(x - 11, y - 10, 22, 21, { pin: i }); });
    }
    // The seven strands: the letters with a pinhole go in at the top and come out in order.
    const top = W.row(), ready = top.every(Boolean), rows = ready ? A.cross(top) : [top], gold = slip || S.book === A.SLIP.book ? "SIX" : "", reach = ready ? (S.slip && S.book === A.SLIP.book ? m.cross * 8 : 8) : 1;
    ROW.forEach((y, r) => COL.forEach((x, c) => { const s = r < reach ? rows[r]?.[c] ?? "" : ""; if (r === 0 && s && c === m.pin && m.pulse > 0) P.glow(x, y, 26, 26, "255,210,110", m.pulse); P.disc(s, x, y, 8, !s ? "none" : gold.includes(s) ? (r === 0 ? "ring" : "gold") : c === 5 && r === 0 ? "amber" : "open", 8.6); }));
    OUT.forEach((x, c) => { const s = reach > 6.4 ? rows[5]?.[c] ?? "" : ""; P.disc(s, x, 582, 8.2, !s ? "none" : gold && c > 3 ? "gold" : "cream", 8.8, s ? .3 : 0); });
    const n = top.filter(Boolean).length; T(`${n} OF 7`, 729, 169.5, 7.2, "#e8a83a", { weight: 700 }); P.dot(730, 177, C.gold, 1.1); P.dot(734, 177, C.cream, 1.1); T(b.shelf, 844, 205, 7, C.cream, { turn: 1, weight: 700 });
    T("DECODING", 802, 720.5, 7, "#e8a868", { weight: 700, spacing: .25 }); T((ready ? Math.min(1, reach / 7) : n / 7 * .8).toFixed(1), 860, 720.5, 7.4, C.white, { weight: 700 }); if (S.crossed && S.book === A.SLIP.book && reach > 6.4) hit(745, 566, 180, 34, { act: "tocount" });
  };

  /* ---- 3. The count ---- */
  const LEFT = [149, 212, 302, 326, 390, 415, 483], RIGHT = [149, 173, 239, 326, 419, 445, 483], OUT4 = [931, 958, 1041, 1071];
  const others = [...new Set(A.SLIP.lines.join("").replaceAll(" ", ""))].filter((c) => !NAME.includes(c)).slice(0, 10).map((c) => A.number(c)), SAMPLE = [1, 3, 15, 8, 21, 14, 20, 26, 6, 9, 19, 11, 5, 23];
  /* Which number hangs on which branch: the four of the name first. */
  const branch = (numbers) => { const o = [...numbers.slice(4)], at = { L2: 0, R2: 1, L0: 2, R3: 3 }; return [["L", LEFT], ["R", RIGHT]].flatMap(([s, list]) => list.map((y, i) => ({ side: s, i, y, name: at[s + i] ?? -1, n: s + i in at ? numbers[at[s + i]] : o.shift() }))); };
  const HELP = ["knotted", "counting", "mirror", "gutters", "map"];
  V.count = (W, m, hit) => {
    const { S } = W, { g } = P, slip = S.slip, from = slip ? S.from : 1, right = slip && W.name() === NAME;
    P.layer("room-count", 0, 0, 1250, 850, () => {
      const { g } = P;
      ROOM.room("count"); ROOM.edges("count"); P.glow(380, 200, 180, 130, "220,160,50", .55); P.node(111, 72.5, C.gold, C.cream, 6.8); T("NUMBERS FOR LETTERS", 127, 72.8, 12, "#f6e3c0", { weight: 500, spacing: 1.15, glow: 5 });
      for (let i = 6; i > 0; i--) { // the sheets behind, each one higher, more to the right and less sharp
        const o = [0, .4, 1.1, 2, 3.4, 5.2, 8][i], x = 287 + i * 10.4, y = 151 - i * 11.4 + (i > 4 ? (i - 4) * 4 : 0), a = i > 4 ? .8 : 1;
        P.soft(P.box(x, y, 420, 599 - i * 3), ["", "#dba05c", "#d79a54", "#d2924c", "#ca8947", "#bf7e42", "#a86f3a"][i], o, a); P.soft([[x, y], [x + 420, y], [x + 420, y + 11], [x, y + 11]], ["", "#eec878", "#eabf68", "#e4b45e", "#dba654", "#cf9648", "#b9803c"][i], Math.max(1.6, o * .8), .75); P.soft(P.box(x + 408, y + 6, 11, 590 - i * 3), "#8a5228", 3 + o * .5, .35);
      }
      P.glow(420, 110, 260, 70, "250,200,80", .5);
      P.paper(287, 151, 420, 599); P.glow(330, 190, 260, 150, "250,190,40", .34); g.save(); g.globalCompositeOperation = "multiply"; const warm = g.createRadialGradient(540, 440, 130, 510, 430, 420); warm.addColorStop(0, "rgba(255,240,215,0)"); warm.addColorStop(1, "rgba(232,176,92,.62)"); g.fillStyle = warm; g.fillRect(287, 151, 420, 599); g.restore(); T("OSIER BANK ROOMS", 642, 770.5, 7.2, C.white, { weight: 700, spacing: .1 }); T("OSIER BANK ROOMS  05519", 325, 186.5, 7.6, "#7a5a20", { spacing: .2 });
      HELP.forEach((id, i) => { const b = BOOKS.find((x) => x.id === id), y = [142, 254, 372, 484, 596][i], a = [1, 1, .95, .85, .4][i]; g.save(); P.g.globalAlpha = a; if (i === 1) { P.glow(146, 306, 84, 92, "250,210,70", .85); P.cover(b, 112, 254.5, 69.5, 94, "gold"); P.glow(150, 290, 40, 36, "255,230,110", .5); } else { const k = P.g, f = k.createLinearGradient(110, y, 124, y + 95); f.addColorStop(0, "#c98d5c"); f.addColorStop(.6, "#9c6239"); f.addColorStop(1, "#7a4c30"); k.fillStyle = f; k.fillRect(110, y, 69.5, 95); k.fillStyle = "#e6c89a"; k.fillRect(110, y, 69.5, 8); P.dot(115, y + 4, "#a8602c", 1.1); P.dot(119.5, y + 4, "#a8602c", 1.1); b.title.forEach((s, n) => T(s, 116, y + 20 + n * 8.5, 5.9, "#ffe6bf", { weight: 700 })); P.motif(b.motif, 144.5, y + 62, 14, "#f2cf9c", .9); } T(b.by.toUpperCase().slice(0, 13), 193, y + 1.5, 4.6, C.white, { weight: 700 }); T(`${b.shelf}  ${b.mark}`, 193, y + 7.5, 7, C.white, { weight: 700, spacing: .3 }); P.dots([0, 5, 10, 21, 26].slice(0, 5 - i % 2).map((d) => [194.5, y + 16 + d + (i === 1 ? 0 : 0)]), C.white, 1.4); P.g.restore(); });
      P.wire([[200, 280.5], [253.5, 280.5], [253.5, 142], [278, 142]], 13); P.wire([[253.5, 186], [253.5, 163], [278, 163]], 12); P.wire([[253.5, 198], [253.5, 175], [278, 175]], 12); P.wire([[199, 397.7], [253.5, 397.7], [253.5, 429], [278, 429]], 13); P.wire([[253.5, 420], [253.5, 444], [278, 444]], 13); P.wire([[199, 505], [253.5, 505], [253.5, 621.5], [278, 621.5]], 13);
      P.dots([[278, 142], [278, 163], [278, 175], [253.5, 213], [253.5, 243.5], [230, 280.5], [200, 280.5], [278, 429], [278, 444], [231, 397.7], [205, 397.7], [230, 505], [213, 505], [253.5, 579], [278, 621.5]]);
      // The tree.
      P.glow(945, 600, 80, 100, "226,160,50", .5); P.wire([[774, 109.5], [810.5, 109.5], [810.5, 76], [878, 76]], 11, "#c48a4c"); P.dots([[774, 109.5], [842, 76], [869, 76], [876, 76]]); P.glow(960, 110, 90, 90, "210,160,90", .35); P.wire([[1000, 84], [1000, 560]], 1, "#c08a4c"); const o = "#b87c44";
      LEFT.forEach((y, i) => { P.wire([[1000, y - 24], [1000, y], [955, y]], 16, o); P.dots([[955, y], [972, y]], C.cream, 1.2); if (i !== 1) P.wire([[930, y], [897, y]], 1, o); }); P.wire([[930, 212], [902, 212], [888, 200], [888, 195]], 9, o); P.wire([[930, 212], [902, 212], [888, 224], [888, 230]], 9, o);
      RIGHT.forEach((y) => { P.wire([[1000, y - 24], [1000, y], [1045, y]], 16, o); P.dots([[1025, y], [1045, y]], C.cream, 1.2); P.wire([[1068, y], [1102, y]], 1, o); P.dot(1101.5, y, C.cream, 1.1); });
      for (const x of OUT4) P.wire([[1000, 548], [1000, 578], [x, 578], [x, 604]], 15, o); P.dots([[1000, 121.5], [1000, 167], [1000, 174], [1000, 199], [1000, 255], [1000, 265], [1000, 339], [1000, 457], [1000, 480], [1000, 516], [1000, 527], [962, 578], [1039, 578], [1053, 578]]); for (let i = 0; i < 26; i++) P.dot(1000, 100 + P.hash(i, 3, 1) * 440, "#f0cf80", 1); P.dots([[931, 590], [931, 594], [931, 598]], C.cream, 1);
    });
    T(right ? "IT IS A NAME" : "COUNTED", 680, 77, 7, C.cream, { weight: 700 }); T("›", 655, 77, 11, C.cream, { align: "center" });
    // The paper: the slip, with the alphabet and its numbers.
    const ink = "#2c190a", F = { face: "Slip Mono" }, x0 = 327, p = (s, x, y, size, color, o) => T(s, x, y, size, color, { ...F, ...o });
    field([["Name", slip ? "A slip with numbers" : "Counting Letters"], [slip ? "Found in" : "Written by", slip ? "The Care of Gutters, sheet 22" : "Josef Amsel"], ["The count", slip && !right ? "not known: move it" : `A is ${from}`]], x0, 213.5, 72, 8.8, ink, { ...F, lead: 11.2, soft: "#80601e", weight: 400 });
    p("How to read it", x0, 270, 9.2, ink, { weight: 700 }); P.paragraph(slip ? "Each number is a letter. The count goes on by one from A to Z, but it need not begin at one. Move it until the first four numbers make a name." : "Each letter has a number. The count goes on by one from A to Z. Somewhere on the shelf there is a slip with numbers, and this is the way to read it.", x0, 289, 346, 9.1, 12.4, ink, { ...F });
    for (let i = 0; i < 26; i++) { const x = 384.5 + i % 13 * 19.3, y = i < 13 ? 362 : 394; g.strokeStyle = "#4a2c10"; g.lineWidth = .9; g.beginPath(); g.arc(x, y, 7.2, 0, 7); g.stroke(); p(A.A[i], x, y, 7.6, ink, { align: "center" }); p(String(i + from), x, y + 13.2, 7.6, ink, { align: "center" }); }
    if (slip) { p("‹", 350, 378, 20, "#8a3a14", { align: "center" }); p("›", 644, 378, 20, "#8a3a14", { align: "center" }); hit(335, 350, 32, 58, { act: "prev" }); hit(626, 350, 34, 58, { act: "next" }); }
    p(slip ? "The slip" : "An example", x0, 430, 9.2, ink, { weight: 700 });
    const lines = slip ? [[A.SLIP.name], ...A.SLIP.numbers] : [[[20, 8, 9, 19], [9, 19], [1], [23, 15, 18, 4]]];
    lines.forEach((words, r) => { let x = x0; const y = 450 + r * 30.5; for (const w of words) { for (const n of w) { p(String(n).padStart(2, "0"), x + 6, y, 9.6, ink, { align: "center" }); if (!slip || r === 0 || S.counted) { const show = !slip || r === 0 || m.run * 9 > r; if (show) p(A.letter(n, from), x + 6, y + 12, 9, r === 0 && right ? "#a8321a" : "#8a5a20", { align: "center", weight: 700 }); } x += 17.6; } x += 11; } if (slip && r === 0) p("four numbers, and then a line", x + 4, y, 8, "#80601e"); });
    p("22", 687, 733, 7.4, ink, { weight: 700 });
    // The tree says the same with lights.
    P.pill(879, 71.6, 103, 8.8, "FROM NUMBER TO", null, { glow: .3, halo: 24 }); P.node(1000, 76, C.white, C.cream, 5.6); T(`A IS ${from}`, 1010, 73, 6.6, C.white, { weight: 700, spacing: .2 }); P.dots([[1011.5, 80], [1018.5, 80]], C.cream, 1);
    const all = slip ? [...A.SLIP.name, ...others] : SAMPLE, go = m.run * 4.6;
    for (const { side, i, y, name, n } of branch(all)) {
      const l = A.letter(n, from), on = slip && name >= 0, lit = on && right && go > name * .8, a = side === "L" ? 939.5 : 1059.5, b = side === "L" ? 887.5 : 1112.5, letters = l === "·" ? "none" : on ? (right ? "bright" : "gold") : side === "L" && i !== 5 ? "cream" : "open", nums = side === "L" && i !== 5 ? "open" : on ? "open" : "cream";
      if (lit) P.glow(a, y, 38, 38, "255,214,90", .42); P.disc(l === "·" ? "–" : l, a, y, 9, letters, 9.4); if (side === "L" && i === 1) { P.disc(A.letter(n, 1) === "·" ? "–" : A.letter(n, 1), b, 185, 9, "cream", 9.2); P.disc(String(n), b, 239, 9, "open", 9.2); } else P.disc(String(n), b, y, 9, nums, 9.2);
      if (on && m.run > 0 && m.run < 1) { const t = go - name * .8; if (t > 0 && t < 1.2) { const u = t / 1.2, yy = u < .25 ? y : y + (578 - y) * (u - .25) / .75, xx = u < .25 ? a + (1000 - a) * u * 4 : 1000; P.glow(xx, yy, 22, 22, "255,220,120", .95); P.dot(xx, yy, "#fff2cc", 2.4); } }
    }
    OUT4.forEach((x, i) => { const s = !slip ? "" : S.counted && right ? (go > i * .8 + 1.1 ? NAME[i] : "") : A.letter(A.SLIP.name[i], from), hot = right && S.counted; P.disc(s === "·" ? "–" : s, x, 618, 9.4, !s ? "none" : s === "·" ? "none" : hot ? (i % 3 ? "cream" : "bright") : "open", 9.8, hot && s ? .6 : 0); if (slip) T(String(A.SLIP.name[i]), x, 649.5, 7.2, "#f0dcae", { weight: 700, align: "center", glow: 4 }); }); if (slip) hit(910, 596, 182, 64, { act: right && S.counted ? "toring" : "run" });
    HELP.forEach((id, i) => hit(108, [142, 254, 372, 484, 596][i], 130, 96, { open: BOOKS.findIndex((b) => b.id === id) }));
  };

  /* ---- 4. The ring ---- */
  const X = 625, Y = 425, OUTER = 246.5, INNER = 190, place = (i, r) => { const a = i / 26 * Math.PI * 2 - Math.PI / 2; return [X + r * Math.cos(a), Y + r * Math.sin(a), a]; };
  V.centre = [X, Y, INNER - 30, OUTER + 18];
  V.ring = (W, m, hit) => {
    const { S } = W, { g } = P, ready = S.counted, spot = W.place(), line = spot.line, cipher = A.SLIP.lines[line], now = ready && !S.done ? A.A.indexOf(cipher[spot.i]) : -1, used = new Set(ready ? cipher : "YCDJKQ"), lines = W.shown();
    P.layer("room-ring", 0, 0, 1250, 850, () => {
      ROOM.room("ring"); ROOM.edges("ring"); P.glow(530, 300, 210, 170, "214,150,40", .62); P.glow(780, 590, 130, 120, "214,150,40", .5); P.glow(625, 270, 260, 90, "214,150,50", .42); P.glow(625, 425, 330, 330, "150,84,36", .26); P.glow(988, 560, 56, 130, "214,120,40", .32); { const { g } = P, f = g.createRadialGradient(625, 425, 70, 625, 425, 150); f.addColorStop(0, "rgba(24,17,13,.82)"); f.addColorStop(.35, "rgba(24,17,13,.7)"); f.addColorStop(1, "rgba(24,17,13,0)"); g.fillStyle = f; g.fillRect(475, 275, 300, 300); }
      P.wire([[82, 191], [82, 321], [98, 321]], 14, "#c08a4c"); P.wire([[274, 321], [298, 321], [298, 397], [274, 397]], 11, "#b87c3c"); P.wire([[274, 397], [298, 397], [298, 536.5], [333, 536.5]], 11, "#b87c3c"); P.node(340, 536.5, C.white, C.cream);
      P.wire([[928, 0], [928, 425], [910, 425]], 18, "#b87c3c"); T("THE RING 04.07", 916, 402, 7, "#f2d288", { turn: -1, weight: 700, spacing: .1 }); T("THE RING 04.07", 916, 332, 7, "#b88a4c", { turn: -1, italic: true, spacing: .1 });
      P.wire([[928, 716], [928, 732.5], [986, 732.5], [986, 451], [1163, 451], [1170, 446]], 17, "#c08a4c"); for (let i = 1; i < 9; i++) P.wire([[986, 451 + i * 20.7 + 16], [986, 451 + i * 20.7], [1163, 451 + i * 20.7], [1170, 446 + i * 20.7]], 14, "#b07a40", .9, i > 5 ? .55 - (i - 5) * .12 : .75); P.node(928, 710, C.white, C.cream); T("WREN 01.07  1", 924, 683, 6.2, C.white, { weight: 700 }); T("NIGHT PORTER", 924, 688.5, 3.8, C.white, { weight: 700 });
      const { g } = P; g.strokeStyle = "#9c6526"; g.lineWidth = .8; for (const r of [107, 123.5]) { g.globalAlpha = r > 110 ? .75 : 1; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); } g.globalAlpha = 1; for (const a of [0, 1.05, 1.62, 1.66, 3.0, 5.0, 5.35, 4.7, 4.9, 2.2]) P.dot(X + 123.5 * Math.sin(a), Y - 123.5 * Math.cos(a), C.cream, 1.2);
      // Small pictures of the other views.
      const tile = (x, y, h, hot, a, draw) => { const c = P.canvas(64 * P.unit, h * P.unit), old = P.use(c.getContext("2d"), P.unit), k = P.g; k.scale(P.unit, P.unit); let f = k.createLinearGradient(0, 0, 18, h); f.addColorStop(0, hot ? "#f7e39a" : "#b98055"); f.addColorStop(1, hot ? "#b87c34" : "#5c3a26"); k.fillStyle = f; k.fillRect(0, 0, 64, h); draw(k, hot ? "#fff6d8" : "#f0d0a0"); if (!hot) { k.globalCompositeOperation = "destination-in"; f = k.createLinearGradient(0, h * .3, 0, h); f.addColorStop(0, "#000"); f.addColorStop(1, "transparent"); k.fillStyle = f; k.fillRect(0, 0, 64, h); } P.use(...old); P.g.globalAlpha = a; P.g.drawImage(c, x, y, 64, h); P.g.globalAlpha = 1; };
      const rows = (k, color, y, n, x = 11, w = 42) => { k.fillStyle = color; for (let i = 0; i < n; i++) k.fillRect(x, y + i * 3, w * (i % 5 === 4 ? .6 : 1), 1.3); };
      P.glow(214, 372, 74, 60, "240,205,80", .85); tile(109, 354, 90, false, 1, (k, c) => { rows(k, c, 10, 12); }); tile(181, 353, 90, true, 1, (k, c) => { k.strokeStyle = c; k.lineWidth = 2.6; k.setLineDash([1.8, 1.5]); k.beginPath(); k.arc(31, 38, 14, 0, 7); k.stroke(); k.setLineDash([]); rows(k, c, 58, 7, 8, 14); rows(k, c, 54, 3, 42, 16); });
      tile(109, 445, 86, false, .95, (k, c) => { k.fillStyle = c; for (let i = 0; i < 12; i++) k.fillRect(11 + i % 6 * 4.2, 10 + (i > 5 ? 4.2 : 0), 2.6, 2.6); rows(k, c, 22, 14); }); tile(181, 445, 86, false, .95, (k, c) => { k.strokeStyle = c; k.lineWidth = .9; k.beginPath(); k.moveTo(32, 8); k.lineTo(32, 60); for (let i = 0; i < 5; i++) { k.moveTo(18, 16 + i * 9); k.lineTo(46, 16 + i * 9); } k.stroke(); k.fillStyle = c; for (let i = 0; i < 5; i++) for (const x of [15, 49]) { k.beginPath(); k.arc(x, 16 + i * 9, 2.4, 0, 7); k.fill(); } }); tile(109, 537, 60, false, .6, (k, c) => rows(k, c, 12, 13)); tile(181, 537, 60, false, .6, (k, c) => rows(k, c, 12, 13)); tile(109, 630, 60, false, .28, (k, c) => rows(k, c, 12, 13));
      T("THE SHEET", 121, 731, 6, C.white, { weight: 700, alpha: .8 }); T("THE COUNT", 192, 731, 6, C.white, { weight: 700, alpha: .8 });
    });
    hit(109, 354, 64, 88, { act: "back", view: "shelf" }); hit(109, 445, 64, 90, { view: "sheet" }); hit(181, 445, 64, 90, { view: "count" });
    // The lines of the slip; the one at work is always the third row.
    for (let i = 0; i < 7; i++) { const k = line + i - 2, y = 144 + i * 19.6; if (k < 0 || k > 6) continue; const a = [.35, .8, 1, .9, .8, .65, .45][i]; T(ready ? A.SLIP.lines[k] : "· · ·", 103, y, 7.8, "#f6d8a4", { weight: 700, alpha: a, spacing: .1 }); T(`LINE ${k + 1} OF 7`, 292, y, 7.2, "#d8a468", { italic: true, alpha: a, align: "right" }); } P.node(82, 183.5, C.white, C.cream);
    T(`A ON ${A.A[S.top]}`, 109, 309, 7, C.white, { weight: 700, spacing: .2 }); P.pill(107, 316.6, 123, 8.8, "THE CARE OF GUTTERS", [247, 17, "7D"], { badge: "#f3e3c0", halo: 24, end: "#a8701c" }); T(`${line + 1}/7`, 70, 361.5, 8.4, C.cream, { weight: 500 }); T("›", 97, 361, 11, C.cream, { align: "center" });
    T("OUTER  HIDDEN", 853, 111.5, 6.4, "#f0b878", { weight: 700 }); T("INNER  READ", 853, 125, 6.4, "#f0b878", { weight: 700 }); P.dots([[917, 111.5], [917, 125]], C.white, 2);
    // Two alphabets.
    const shift = m.spin; for (let i = 0; i < 26; i++) {
      const [x, y] = place(i, OUTER), [u, v, a] = place(i + shift, INNER), warm = Math.max(0, Math.cos(a + 2.25)), hot = i === now && Math.abs(shift) < .05 && S.reading;
      g.save(); g.translate(u - Math.cos(a) * 9, v - Math.sin(a) * 9); g.rotate(a); P.glow(0, 0, 40, 25, warm > .5 ? "255,206,96" : "246,160,84", hot ? 1 : .85 + warm * .15); P.glow(6, 0, 23, 19, "255,226,170", .7); g.restore();
      const [x1, y1] = place(i, OUTER - 15), [x2, y2] = place(i + shift, INNER + 15); P.wire([[x1, y1], [x2, y2]], 1, hot ? "#ffe9a8" : "#c08a52", hot ? 1.8 : .8); for (let k = 0; k < 2; k++) { const t = .15 + P.hash(i, k, 4) * .7; P.dot(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, C.cream, 1); } for (let k = 0; k < 1 + i % 3; k++) { const [d, e] = place(i + shift, INNER - 27 - k * 8 - P.hash(i, k, 6) * 14); P.dot(d, e, C.cream, 1.1); }
      P.glow(x, y, 27, 27, "226,140,70", .34 + warm * .1); g.beginPath(); g.arc(x, y, 13.4, 0, 7); g.fillStyle = hot ? "#d89a1c" : used.has(A.A[i]) ? (i > 20 || i < 4 ? "#93582a" : "#9c681e") : "rgba(40,24,16,.55)"; g.fill(); g.strokeStyle = C.cream; g.lineWidth = 1.5; g.stroke(); T(A.A[i], x, y, 12.4, "#f4e2c6", { align: "center", weight: 500 });
      P.dot(u, v, hot ? "#ffd95c" : "#f1e2ca", 14.2); T(A.A[A.mod(S.top - i, 26)], u, v, 12.4, warm > .55 ? "#94601c" : "#1c120b", { align: "center", weight: warm > .55 ? 500 : 700 }); hit(u - 15, v - 15, 30, 30, { top: A.mod(S.top - i, 26) });
    }
    P.wire([[X - 5, 137], [X, 145], [X + 5, 137]], 1, C.gold, 1.6); // where the first letter of the name belongs
    // In the middle: the hidden words, how far they are read, and what the ring makes of them.
    const mid = (s, y, size, color, o = {}) => T(s, X, y, size, color, { align: "center", weight: 700, spacing: .6, ...o });
    if (!ready) { mid("·  ·  ·  ·", 425, 12, "#c9a87c"); }
    else if (S.done) { LINES.forEach((s, i) => mid(s, 361 + i * 18.4, 11.6, "#f9e8c8", { glow: 6, spacing: .3 })); mid(NAME, 497, 10, C.bright, { glow: 5 }); }
    else { mid(`LINE ${line + 1} OF 7`, 388, 6.6, "#b98a54"); mid(cipher, 410, 11, "#f3d9b0", { glow: 4 }); const step = P.wide(11, .6), x0 = X - (cipher.length * step - .6) / 2 + step / 2 - .3; for (let i = 0; i < cipher.length; i++) if (cipher[i] !== " ") P.dot(x0 + i * step, 424, S.reading && i < spot.i ? C.bright : i === spot.i && S.reading ? "#fff" : "#d8b58a", 1.4); mid(S.reading ? lines[line].padEnd(cipher.length) : W.trial(line), 442, 12.6, S.top === A.SLIP.top ? "#fff0cf" : "#c98f55", { glow: S.top === A.SLIP.top ? 7 : 0, spacing: .1 }); }
    // What has been read so far.
    P.pill(991, 431.6, 138, 8.8, S.own ? "YOUR LINE" : "READ", [1147, 17, S.own ? "+" : String(lines.filter(Boolean).length)], { halo: 26, glow: .8 }); P.glow(1035, 418, 80, 34, "240,150,40", .4);
    const own = S.own ? P.lines(W.ownNumbers(), 24).map((w) => w.join(" ")) : null;
    for (let i = 0; i < 8; i++) { const y = 467 + i * 20.65, s = own ? own[i] : i < 7 ? lines[i] : S.done ? NAME : "", a = [1, 1, 1, 1, 1, .9, .8, .7][i]; if (s) T(s, 1001, y, own ? 8.4 : 8.6, "#f6dcae", { weight: 700, alpha: a, spacing: .1 }); else if (!own && ready && i === line) T(W.trial(i), 1001, y, 8.6, "#c98f55", { weight: 700, spacing: .1 }); else if (!own) T("· · ·", 1011, y, 7.4, "#a87850", { weight: 700, alpha: a * .5 }); if (!own && i < 7) T(String(i + 1), 1160, y, 7.2, "#f0cf9e", { weight: 700, alpha: s ? a : a * .4, align: "right" }); }
  };
  globalThis.VIEWS = V;
})();
