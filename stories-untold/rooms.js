"use strict";
/* The four rooms, painted once on a canvas of 1920 x 816 and then left alone. Every corner was read on the
   frames, and the colours sampled there; names, labels, photographs and seal are the
   tribute's own. The glass of each room is a hole: the screen shows through it. */
(() => {
const W = 1920, H = 816;
const poly = (g, pts, fill, stroke, w = 1) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
const path = (g, d, fill, stroke, w = 1) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(p); } };
const lin = (g, x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => l.addColorStop(Array.isArray(c) ? c[0] : i / (stops.length - 1), Array.isArray(c) ? c[1] : c)); return l; };
const rad = (g, x, y, r, ...stops) => { const l = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach((c, i) => l.addColorStop(Array.isArray(c) ? c[0] : i / (stops.length - 1), Array.isArray(c) ? c[1] : c)); return l; };
const rect = (g, x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
const round = (g, x, y, w, h, r, fill, stroke, lw = 1) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
const disc = (g, x, y, r, fill, stroke, lw = 1) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
const label = (g, text, x, y, size, color, { align = "left", weight = 700, squeeze = 1, turn = 0, slant = 0, face = "Arial, 'Liberation Sans', Helvetica, sans-serif" } = {}) => {
  g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.transform(squeeze, 0, slant, 1, 0, 0); g.font = `${weight} ${size}px ${face}`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
};
const seeded = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
/* a point inside four corners: tl, tr, br, bl */
const inside = ([a, b, c, d]) => (s, t) => [0, 1].map((i) => (a[i] * (1 - s) + b[i] * s) * (1 - t) + (d[i] * (1 - s) + c[i] * s) * t);
/* wear: many faint marks, so that nothing is as flat as a drawing */
const grime = (g, n, seed, [x, y, w, h], colors, size = 2, long = 1) => { const r = seeded(seed); for (let i = 0; i < n; i++) rect(g, x + r() * w, y + r() * h, 1 + r() * size * long, 1 + r() * size, colors[Math.floor(r() * colors.length)]); };
/* soft patches of light and dirt on a large surface */
const stain = (g, n, seed, [x, y, w, h], colors, size = 60) => { const r = seeded(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < n; i++) { const R = size * (.3 + r()), c = colors[Math.floor(r() * colors.length)]; g.save(); g.translate(x + r() * w, y + r() * h); g.scale(1.6 + r() * 2, .5 + r() * .5); disc(g, 0, 0, R, rad(g, 0, 0, R, `rgba(${c})`, `rgba(${c.replace(/[^,]+$/, "0")})`)); g.restore(); } g.restore(); };
const hole = (g, d) => { g.save(); g.globalCompositeOperation = "destination-out"; path(g, d, "#000", "rgba(0,0,0,.45)", 1.6); g.restore(); };
const canvas = (k) => { const c = document.createElement("canvas"); c.width = W * k; c.height = H * k; const g = c.getContext("2d"); g.scale(k, k); return [c, g]; };

/* ---- the television room ---- lit: ss_924cd3; dark: ss_ac4195 (their y minus 132) */
const TV_GLASS = "M160 199 Q300 198 420 203 Q560 212 640 230 Q664 236 667 254 Q676 370 674 420 Q672 540 664 602 Q661 620 640 626 Q520 648 400 657 Q260 668 160 666 Q138 663 134 640 Q140 520 138 425 Q136 300 133 218 Q138 201 160 199 Z";
function tv(k, lit) {
  const [c, g] = canvas(k), v = (a, b) => (lit ? a : b), r = seeded(5);
  g.translate(0, -132);
  rect(g, 0, 132, W, H, v("#170b0f", "#1a0c12"));
  /* striped paper: the same stripes, under one light or the other */
  const tint = ["#ffcf86", "#d4701f", "#96441a", "#5e2a16", "#e2a874", "#f8b04a", "#7d6250", "#b9551c", "#ecc49a", "#431c10"], stripes = [];
  for (let x = 0; x < W;) { const w = 3 + r() * r() * 24; stripes.push([x, w, tint[Math.floor(r() * tint.length)], r()]); x += w; }
  /* drawn a third as wide and stretched, so that the stripes are as soft as in the frames */
  const strip = document.createElement("canvas"); strip.width = 640; strip.height = 1; const sg = strip.getContext("2d"); sg.scale(1 / 3, 1); rect(sg, 0, 0, W, 1, "#86481f"); for (const [x, w, t, a] of stripes) { sg.globalAlpha = .45 + a * .5; rect(sg, x, 0, w + .5, 1, t); }
  const wall = (alpha) => { g.globalAlpha = alpha; g.drawImage(strip, 0, 0, 640, 1, 0, 132, W, 640); g.globalAlpha = 1; };
  if (lit) {
    wall(.11); rect(g, 0, 132, W, 640, lin(g, 0, 0, W, 0, [0, "rgba(20,9,14,.75)"], [.3, "rgba(24,16,20,.45)"], [.46, "rgba(26,44,42,.35)"], [.6, "rgba(30,12,10,.1)"], [.9, "rgba(26,11,12,.45)"], [1, "rgba(24,11,13,.6)"]));
    for (let i = 0; i < 9; i++) { // a soft edge where the lampshade cuts the light
      const d = 16 - i * 4; g.save(); g.beginPath(); g.moveTo(1262 - d, 132); g.lineTo(1100 - d, 414); g.lineTo(932 - d, 690); g.lineTo(890 - d, 790); g.lineTo(W, 790); g.lineTo(W, 132); g.clip(); wall(.2); g.restore();
    }
    g.save(); g.beginPath(); g.moveTo(1252, 132); g.lineTo(1090, 414); g.lineTo(922, 690); g.lineTo(880, 790); g.lineTo(W, 790); g.lineTo(W, 132); g.clip();
    g.globalCompositeOperation = "multiply"; rect(g, 880, 132, 1040, 660, rad(g, 1085, 540, 760, [0, "#ffffff"], [.12, "#fff0cc"], [.3, "#dcb48c"], [.5, "#cfa283"], [.66, "#97705c"], [.82, "#553c36"], [1, "#30201f"]));
    rect(g, 880, 560, 1040, 240, lin(g, 0, 560, 0, 740, "rgba(255,255,255,1)", "#8c6f66")); g.globalCompositeOperation = "lighter"; rect(g, 880, 132, 600, 660, rad(g, 1040, 590, 170, "rgba(150,92,24,.65)", "rgba(80,30,0,0)")); g.restore();
  } else {
    wall(.018);
    for (const [x, w, , a] of stripes) for (const [mid, wide, top] of [[290, 170, .3], [1800, 200, .36], [1390, 110, .05]]) { const n = Math.exp(-(((x - mid) / wide) ** 2)); if (n > .04) { g.globalAlpha = n * top * (.15 + a * a * 1.1); rect(g, x, 132, w + .5, 640, "#3fae9c"); } } g.globalAlpha = 1;
    rect(g, 0, 132, W, 640, lin(g, 0, 132, 0, 740, "rgba(26,12,18,0)", "rgba(26,12,18,.1)", "rgba(26,12,18,.62)"));
  }
  /* table */
  poly(g, [[0, 800], [700, 752], [1900, 752], [W, 770], [W, 870], [0, 870]], lit ? lin(g, 0, 0, W, 0, [0, "#170c10"], [.12, "#2a2024"], [.36, "#5c2b1c"], [.46, "#a9562f"], [.56, "#c07a50"], [.66, "#8a3d1c"], [.86, "#66260f"], [1, "#321511"]) : lin(g, 0, 0, W, 0, "#15090d", "#1c1a1e", "#1b1115", "#171219", "#140c11"));
  for (let i = 0; i < 90; i++) { const y = 756 + r() * 112, x = r() * W; g.globalAlpha = .05 + r() * .13; rect(g, x, y, 80 + r() * 420, .7 + r() * 1.6, r() > .5 ? v("#ffb27a", "#2e4a50") : "#0d0608"); } g.globalAlpha = 1;
  if (lit) { g.save(); g.globalCompositeOperation = "lighter"; g.translate(1035, 832); g.scale(1, .2); disc(g, 0, 0, 190, rad(g, 0, 0, 190, "rgba(255,225,190,.85)", "rgba(220,130,70,.35)", "rgba(200,80,30,0)")); g.restore(); }
  rect(g, 0, 868, W, 38, lit ? lin(g, 0, 0, W, 0, [0, "#14090c"], [.3, "#22100f"], [.5, "#6a2f1a"], [.68, "#6b2a14"], [1, "#260f0e"]) : "#180b10");
  rect(g, 0, 868, W, 2, v("rgba(255,160,100,.28)", "rgba(70,110,115,.22)")); rect(g, 0, 906, W, 60, v("#1a0c11", "#160910"));

  /* lamp */
  path(g, "M868 398 L846 522", null, "#0f0a0d", 24); for (let i = 0; i < 9; i++) path(g, `M${862 - i * 2.2} ${418 + i * 12} l17 5`, null, v("#1d5c60", "#1d2c30"), 3);
  path(g, "M843 338 Q860 320 885 321 L960 364 L917 434 L845 396 Z", lit ? lin(g, 900, 330, 868, 410, "#5d4a40", "#2c6a5c", "#1d4a47") : lin(g, 900, 330, 868, 410, "#1c171c", "#1f2c30", "#172025"));
  path(g, "M920 398 Q936 358 988 349 Q1040 346 1058 360 L960 520 Q914 470 920 398 Z", lit ? lin(g, 1010, 345, 925, 480, "#4a3a37", "#3f6a63", "#2a5650", "#1f403e") : lin(g, 1030, 345, 940, 490, "#1a1116", "#24373b", "#16181d"));
  g.save(); g.translate(1009, 441); g.rotate(-1.026);
  g.beginPath(); g.ellipse(0, 0, 93, 29, 0, 0, 7); g.fillStyle = v("#ffffff", "#1b1a1f"); g.fill(); g.strokeStyle = v("#8b8a7c", "#22343a"); g.lineWidth = 1.6; g.stroke();
  if (!lit) { g.beginPath(); g.ellipse(0, 5, 78, 19, 0, 0, 7); g.fillStyle = lin(g, -80, 0, 80, 0, "#1a151a", "#2c4a4f", "#1c2024"); g.fill(); } g.restore();
  if (lit) { g.save(); g.globalCompositeOperation = "lighter"; disc(g, 1010, 441, 190, rad(g, 1010, 441, 190, "rgba(255,250,235,.4)", "rgba(140,120,100,.12)", "rgba(0,0,0,0)")); g.restore(); }
  path(g, "M845 726 L900 727 Q952 733 953 748 L954 758 Q950 772 900 776 L845 777 Z", v("#2e1815", "#120a0e"));
  path(g, "M845 726 L900 727 Q950 733 951 746 L950 756 Q940 768 845 769 Z", lit ? lin(g, 845, 0, 952, 0, "#e8c98d", "#fff0c4", "#c69a64") : lin(g, 845, 0, 952, 0, "#1e191d", "#2b3a3d", "#1a1014")); path(g, "M880 735 L912 727 L918 736 Z", v("#4b2c1f", "#120b0e"));
  /* cables */
  for (const [d, w] of [["M848 660 C900 668 960 705 1055 728", 4], ["M848 672 C900 694 980 706 1060 714", 3.4]]) { path(g, d, null, v("#5b4334", "#110a0d"), w + 2.4); path(g, d, null, v("#e6dccb", "#232a2d"), w - 1); }

  /* clock: the figures are in the living layer */
  poly(g, [[840, 300], [500, 282], [450, 312], [840, 332]], "rgba(12,6,9,.55)");
  path(g, "M505 254 Q505 237 520 237 L818 254 Q832 256 832 268 L832 309 L505 291 Z", lin(g, 0, 236, 0, 310, v("#1f2328", "#1d1a1f"), v("#1a1519", "#160d12")), v("#2c4f55", "#22383d"), 2);
  poly(g, [[520, 252], [613, 257], [613, 285.5], [520, 281]], v("#b32a1f", "#b52a1c"));
  const small = v("#9fb6b4", "#4f6a6d"), teal = v("#2f8087", "#27565c");
  for (let i = 0; i < 9; i++) { const x = 682 + i * 14.6; path(g, `M${x} ${260 + i * .8} l0 24`, null, teal, 1.6); }
  for (let i = 0; i < 8; i++) { const x = 690 + i * 14.6, y = 266 + i * .8; rect(g, x, y, 7, 3.4, small); rect(g, x - 1, y + 12, 9, 3.4, small); }
  for (const [t, x, y] of [["FM", 675, 267], ["AM", 675, 277], ["MHz", 798, 274], ["kHz", 798, 284], ["NIGHT", 687, 293], ["SET", 793, 300], ["CLOCK RADIO", 552, 289]]) label(g, t, x, y, 6.4, small, { align: "center", turn: .055 });
  path(g, "M621 267 l16 1 m-16 3 l16 1 M622 276 l4 8 l3 -8 l4 8 l3 -7 l4 8 l3 -7", null, teal, 2);

  /* cabinet */
  path(g, "M38 274 Q38 258 56 259 L835 329 Q849 331 850 346 L851 786 L710 801 L40 872 Z", lit ? lin(g, 38, 0, 850, 0, "#1c0f11", "#231819", "#2a1c1c", "#221517") : lin(g, 38, 0, 850, 0, "#150a0d", "#1a0f11", "#1c1417", "#181519"));
  poly(g, [[44, 262], [838, 332], [838, 343], [44, 273]], lin(g, 40, 0, 840, 0, v("#33201e", "#1c1012"), v("#5a4038", "#251310"), v("#4a342e", "#1a1214"))); // upper rim
  for (const [x, y, c1] of [[60, 276, v("#1a0f12", "#160b0e")], [80, 281, v("#221719", "#180c0f")], [110, 286, v("#1f1a1d", "#1a0d10")], [124, 292, v("#1d1c21", "#1c0f12")]]) poly(g, [[x, y], [715, y + (715 - x) * .088], [715, 796], [x, 866 - x * .28]], c1);
  poly(g, [[150, 300], [714, 341], [714, 350], [150, 306]], lin(g, 150, 0, 714, 0, v("#4a4344", "#24110f"), v("#927d74", "#2e1814"), v("#6d5c57", "#1d1518")));
  path(g, "M126 302 L706 350 L706 792 L128 846 Z", lit ? lin(g, 126, 0, 706, 0, "#17161b", "#242226", "#2a2a2f") : lin(g, 126, 0, 706, 0, "#1d0f11", "#221416", "#1c1a1e"));
  poly(g, [[706, 343], [726, 344], [726, 796], [706, 799]], lin(g, 706, 0, 726, 0, v("#41474b", "#1e2a30"), v("#1d1518", "#19131a")));
  g.save(); g.globalCompositeOperation = "lighter"; g.translate(699, 548); g.scale(.075, 1); disc(g, 0, 0, 130, rad(g, 0, 0, 130, v("rgba(60,225,235,1)", "rgba(56,170,190,1)"), v("rgba(25,120,130,.7)", "rgba(20,90,100,.6)"), "rgba(0,0,0,0)")); g.restore();
  poly(g, [[128, 846], [706, 792], [722, 798], [480, 830], [40, 868]], lin(g, 128, 0, 722, 0, v("#1b1418", "#170c0f"), v("#2b2a2e", "#1d2226"), v("#33474a", "#2f5a63"))); // lower lip, with the green light on it
  path(g, "M330 829 L716 794", null, v("rgba(70,190,190,.35)", "rgba(80,170,185,.55)"), 3);
  /* wooden panel, twelve channels, grille */
  const wood = (x, y, w, h, a, b, seed) => { rect(g, x, y, w, h, a); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); grime(g, 260, seed, [x - 20, y, w, h], [b, "rgba(10,5,6,.35)"], 1.4, 26); g.restore(); };
  poly(g, [[726, 344], [838, 351], [838, 790], [726, 797]], v("#1f1316", "#1b1418"));
  wood(730, 345, 106, 304, v("#5d3627", "#1f1a1e"), v("rgba(125,70,42,.5)", "rgba(40,50,54,.3)"), 3);
  round(g, 741, 369, 85, 266, 7, v("#4d2c22", "#1b1519"), v("#2b1713", "#2a3539"), 2); wood(744, 372, 28, 260, v("#573124", "#1c171b"), v("rgba(125,70,42,.45)", "rgba(44,56,60,.4)"), 8); rect(g, 772, 371, 53, 263, v("#1c1215", "#1a1519"));
  for (let i = 1; i <= 12; i++) label(g, String(i), 779, 368 + i * 17.9, 9.5, v("#c9b8b0", "#4d7a80"), { align: "center" });
  disc(g, 756, 389, 7, null, v("#1d1112", "#0f0b0d"), 2); rect(g, 755, 379, 2, 9, v("#1d1112", "#0f0b0d"));
  for (let i = 0; i < 13; i++) { const y = 657 + i * 9.7; poly(g, [[726, y], [833, y - 5 + i * .25], [833, y + 1 + i * .25], [726, y + 6]], v("#4f2c22", "#232226")); }
  poly(g, [[838, 340], [851, 343], [851, 786], [838, 789]], v("#23171a", "#1c2025"));
  hole(g, TV_GLASS.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${+y + 132}`));

  /* telephone */
  path(g, "M1584 182 L1700 181 Q1707 182 1706 196 Q1712 300 1703 398 Q1700 405 1690 406 L1585 408 Q1573 408 1574 398 L1570 200 Q1572 184 1584 182 Z", lit ? lin(g, 1570, 0, 1710, 0, "#6b4c3e", "#8f6d5a", "#7a5545", "#573a30") : lin(g, 1570, 0, 1710, 0, "#181115", "#1d2f31", "#192426", "#17171b"), v("#3a241f", "#141014"), 1.5);
  path(g, "M1604 185 L1646 185 L1650 214 Q1652 330 1645 390 Q1625 400 1605 392 Q1592 380 1592 300 L1590 205 Q1592 188 1604 185 Z", lit ? lin(g, 1590, 0, 1652, 0, "#6e4d3f", "#b2937a", "#c4a688", "#7d5747") : lin(g, 1590, 0, 1652, 0, "#18161a", "#1c3839", "#1b3233", "#171a1d"), v("#462c25", "#130e12"), 1.5);
  for (let i = 0; i < 13; i++) rect(g, 1659, 229 + i * 3.2, 42, 1.2, v("rgba(50,28,24,.55)", "rgba(12,8,11,.6)"));
  for (const y of [277, 293]) { rect(g, 1686, y, 19, 11, v("#2f5553", "#0f2428")); rect(g, 1689, y + 3, 13, 5, v("#7d9c92", "#24474a")); }
  for (const y of [283, 293, 303]) disc(g, 1669, y, 3, v("#2a1a18", "#0e0a0c")); disc(g, 1692, 357, 10.5, v("#80604f", "#1b2f32"), v("#38231e", "#0c090b"), 2); path(g, "M1677 352 A15 15 0 0 1 1692 341", null, v("#38231e", "#0c1418"), 4);
  path(g, "M1668 408 Q1674 520 1669 604", null, v("#241314", "#100a0d"), 1.6);
  const cord = new Path2D("M1618 404 C1618 470 1586 530 1590 560 C1596 604 1620 592 1630 566 C1648 520 1640 470 1619 432"); g.lineCap = "butt"; g.setLineDash([3.4, 2.6]); g.lineWidth = 11; g.strokeStyle = v("#8d705d", "#213236"); g.stroke(cord); g.setLineDash([]); g.lineWidth = 3; g.strokeStyle = v("rgba(200,170,140,.4)", "rgba(80,140,140,.25)"); g.stroke(cord);

  /* mug */
  path(g, "M1406 646 Q1440 644 1438 680 Q1436 712 1410 716", null, v("#3a2a2a", "#1b2124"), 9); path(g, "M1290 629 L1292 722 L1408 722 L1411 630 Z", lit ? lin(g, 1290, 0, 1411, 0, "#aebcb2", "#fbf8ee", "#8da099", "#5a4e4a", "#3f2f2f") : lin(g, 1290, 0, 1411, 0, "#1b0d12", "#1c151a", "#1f2427", "#181216")); g.beginPath(); g.ellipse(1350.5, 630, 60, 3.5, 0, 0, 7); g.fillStyle = v("#6d6660", "#181014"); g.fill();
  path(g, "M1297 668 q9 -8 18 0 t18 0 M1297 680 q9 -8 18 0 t18 0", null, v("#2d6c79", "#17242a"), 3.4);
  /* two photographs; what they show is in the living layer */
  poly(g, [[1466, 604], [1690, 608], [1698, 616], [1660, 726], [1440, 722]], v("#2a1c1f", "#170a0e")); poly(g, [[1468, 607], [1684, 611], [1650, 724], [1444, 720]], v("#211519", "#1b0d12"), v("rgba(255,190,140,.14)", "rgba(70,110,115,.12)"), 1.4); poly(g, [[1480, 617], [1668, 621], [1641, 726], [1455, 722]], v("#c08a5c", "#241318"));
  poly(g, [[1724, 565], [1868, 566], [1882, 574], [1846, 730], [1700, 726]], v("#241a1d", "#14080c")); poly(g, [[1726, 567], [1862, 570], [1826, 730], [1700, 726]], v("#1b1216", "#190b10"), v("rgba(255,190,140,.12)", "rgba(70,110,115,.12)"), 1.4); poly(g, [[1740, 578], [1849, 581], [1813, 726], [1705, 724]], v("#8f5732", "#221217"));

  micro(g, v, lit);
  if (!lit) { rect(g, 851, 132, 1069, 740, lin(g, 851, 0, 1100, 0, "rgba(22,9,14,.16)", "rgba(22,9,14,.3)")); path(g, "M1800 760 l22 2 -3 10 -16 -2 Z", "#b8f2ee"); g.save(); g.globalCompositeOperation = "lighter"; disc(g, 1812, 768, 60, rad(g, 1812, 768, 60, "rgba(70,150,160,.35)", "rgba(0,0,0,0)")); g.restore(); }
  return c;
}

function micro(g, v, lit) {
  poly(g, [[960, 812], [1880, 874], [1900, 862], [1000, 780]], "rgba(8,3,5,.6)");
  poly(g, [[972, 775], [1887, 822], [1893, 855], [1880, 868], [975, 824], [963, 806]], lit ? lin(g, 965, 0, 1890, 0, "#33282a", "#2c2325", "#221619", "#1d1216") : lin(g, 965, 0, 1890, 0, "#1b262c", "#1c2a30", "#18242a", "#13181d"));
  poly(g, [[1067, 700], [1862, 724], [1888, 822], [972, 775]], lit ? lin(g, 970, 0, 1890, 0, "#3c3a3c", "#38393a", "#312b2d", "#2d2527") : lin(g, 970, 0, 1890, 0, "#1b1a20", "#1b151b", "#18121a", "#171a20"));
  const top = inside([[1067, 700], [1862, 724], [1888, 822], [972, 775]]), quad = (a, b, s, t, fill, stroke) => poly(g, [top(a, s), top(b, s), top(b, t), top(a, t)], fill, stroke, 1);
  quad(0, 1, 0, .2, v("#3b3335", "#1b1218")); quad(.005, .995, .22, .29, v("#1a1113", "#120a0f"));
  for (let i = 0; i < 6; i++) { quad(.585, .995, .33 + i * .11, .336 + i * .11, v("rgba(12,6,8,.7)", "rgba(10,5,8,.7)")); quad(.0, .05, .33 + i * .11, .336 + i * .11, v("rgba(12,6,8,.6)", "rgba(10,5,8,.6)")); }
  quad(.05, .572, .3, .93, v("#1b1315", "#120b10"));
  const rows = [[14, .062], [13, .066], [13, .06], [12, .064]];
  rows.forEach(([n, x0], r) => { const s0 = .33 + r * .147, wide = (.56 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * wide + (r % 2) * .004; if (r === 3 && i > 2 && i < 8) continue; quad(a + .003, a + wide - .003, s0 + .012, s0 + .118, v("#383536", "#1c161c"), v("rgba(170,190,185,.28)", "rgba(80,120,130,.15)")); const [x, y] = top(a + wide * .45, s0 + .055); if (lit) rect(g, x - 2, y - 1, 5, 2.4, "rgba(210,205,200,.6)"); } });
  quad(.2, .39, .78, .895, v("#383536", "#1c161c"), v("rgba(170,190,185,.28)", "rgba(80,120,130,.15)"));
  /* the tape and four waves of colour */
  quad(.655, .945, .33, .8, v("#1a1214", "#140d12"));
  poly(g, [[1622, 747], [1802, 756], [1801, 779], [1610, 770]], v("#a9a693", "#273034")); poly(g, [[1650, 757], [1772, 763], [1768, 771], [1646, 765]], v("#2a1f20", "#120d11")); disc(g, 1668, 762, 3, v("#8b897a", "#1d2427")); disc(g, 1752, 767, 3, v("#8b897a", "#1d2427"));
  label(g, "SLACK WATER", 1710, 755, 6, v("#4a3f3a", "#141114"), { align: "center", turn: .05 });
  ["#d8532c", "#e0b23c", "#3f9a5e", "#38b6c0"].forEach((t, i) => path(g, `M1588 ${774 + i * 2.4} q30 -4 60 3 t60 3 t60 3 t62 3`, null, v(t, "#27383d"), 2.6));
  for (let i = 0; i < 6; i++) { const a = .69 + i * .041; quad(a, a + .037, .86, .95, v("#252021", "#15101a"), v("rgba(150,150,145,.25)", "rgba(70,100,110,.2)")); } const [rx, ry] = top(.708, .905); disc(g, rx, ry, 2.6, v("#c23c26", "#3a1a1a"));
  label(g, "EBBTIDE", 1122, 708.5, 13, v("#b83a22", "#2a1316"), { turn: .03, slant: -.35, squeeze: 1.35, align: "center" }); label(g, "TIDE 4", 1512, 720, 12, v("#b83a22", "#2a1316"), { turn: .03, slant: -.35, squeeze: 1.2, align: "center" }); label(g, "PERSONAL COMPUTER", 1690, 729, 7, v("#b5b1a8", "#24262b"), { turn: .03, squeeze: 1.4, align: "center" });
  if (!lit) { path(g, "M1780 757 L1830 760 L1826 778 L1786 774 Z", "#4f8a90"); path(g, "M1800 760 l22 2 -3 10 -16 -2 Z", "#b8f2ee"); path(g, "M972 776 L1887 823", null, "rgba(80,130,140,.35)", 1.6); }
  grime(g, 500, 21, [1000, 780, 880, 70], ["rgba(0,0,0,.18)", v("rgba(255,220,200,.05)", "rgba(120,190,200,.05)")], 2.4);
}

globalThis.ROOMS = { W, H, tools: { poly, path, lin, rad, rect, round, disc, label, seeded, inside, grime, stain, hole, canvas }, tv, TV_GLASS };
})();
