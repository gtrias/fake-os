// What stays behind the four views: the room out of focus, the labels at the edges, and the stair of covers.
// Places and colours were measured on the four front frames, 1250 x 850.
"use strict";
(function () {
  const P = PEN, { C } = P, R = {};

  /* The room: light mist over a dark brown, given by thirty measured colours, then soft shapes. */
  const COLUMNS = [20, 190, 590, 900, 1232], ROWS = [0, 130, 290, 450, 620, 850];
  const LIGHT = { // rows from top to bottom
    shelf: ["221d19 231c17 84756b 938a83 8d837d", "2b2521 2e2620 4e443d 574f49 554d47", "3a312c 332a25 322922 27201b 211b18", "574d47 4d423b 3b332e 2a221e 1d1714", "7f756e 74675f 50463f 332a26 28221e", "8f847e 90857e 71665f 5a4f48 3f3732"],
    dark: ["110c09 1b110c 6e6057 80766e 746a62", "1b1410 1d1510 3b312b 3f3731 3c3531", "251e1a 2a201b 1e1612 120c09 100b08", "3d3530 382e28 251c17 130e0b 0d0907", "615650 5a4d45 3a312b 201a16 17120e", "73675f 766a61 5b5049 473e39 2d2622"],
    slip: ["17120f 22180f 746a64 8d847c 7a716b", "1f1815 1a120d 3a302a 4b3e35 3b3431", "2e2824 2b211a 201814 140e0b 1d1815", "3e3733 372c26 241b16 18110d 1b1614", "544a44 473c34 2c241f 1c1511 1b1613", "796e68 786d66 5c534d 45403c 342e2a"],
  };
  const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), ease = (t) => t * t * (3 - 2 * t);
  const mist = (name) => {
    const table = LIGHT[name].map((r) => r.split(" ").map(rgb)), c = P.canvas(125, 85), q = c.getContext("2d"), d = q.createImageData(125, 85);
    const spot = (list, v) => { let i = 0; while (i < list.length - 2 && v > list[i + 1]) i++; return [i, ease(Math.max(0, Math.min(1, (v - list[i]) / (list[i + 1] - list[i]))))]; };
    for (let j = 0, k = 0; j < 85; j++) for (let i = 0; i < 125; i++, k += 4) { const [a, u] = spot(COLUMNS, i * 10 + 5), [b, v] = spot(ROWS, j * 10 + 5); for (let n = 0; n < 3; n++) d.data[k + n] = (table[b][a][n] * (1 - u) + table[b][a + 1][n] * u) * (1 - v) + (table[b + 1][a][n] * (1 - u) + table[b + 1][a + 1][n] * u) * v; d.data[k + 3] = 255; }
    q.putImageData(d, 0, 0); return c;
  };
  // Shapes out of focus: x, y, width, height, colour, blur, strength.
  const SOFT = {
    shelf: [[840, 0, 300, 40, "#a29a94", 26, .35]],
    sheet: [[60, 40, 200, 200, "#5a2c18", 40, .5], [180, 380, 120, 260, "#7a4a34", 40, .45], [78, 322, 66, 92, "#d58c2e", 9, .95], [80, 330, 44, 70, "#efae4a", 9, .8], [190, 60, 90, 180, "#8a4522", 17, .9], [196, 380, 56, 170, "#96593a", 16, .9], [186, 712, 122, 140, "#c49e80", 14, .95], [320, 730, 150, 110, "#8f6d58", 24, .8], [505, 0, 55, 80, "#8d6450", 14, .7], [265, 44, 80, 80, "#6b4c3c", 12, .8], [842, 118, 128, 38, "#a8694a", 11, .8], [702, 496, 96, 156, "#d5823c", 17, .95], [790, 480, 90, 150, "#6b4020", 30, .6], [690, 300, 60, 40, "#6b3f22", 16, .7], [940, 430, 50, 120, "#5a3a1a", 22, .7], [76, 95, 70, 98, "#37302c", 3, .7], [76, 545, 66, 100, "#6a605a", 5, .5]],
    count: [[60, 520, 180, 190, "#8a5630", 40, .5], [880, 30, 180, 120, "#7a5c40", 46, .45], [78, 540, 66, 96, "#c98238", 12, .9], [196, 560, 60, 150, "#8a5a3c", 20, .6], [330, 0, 60, 60, "#6b3a20", 14, .6], [205, 0, 70, 44, "#6e3a1f", 2.5, .7], [860, 40, 130, 80, "#8a6844", 30, .55], [430, 760, 130, 80, "#8f6a4c", 24, .6], [490, 800, 60, 50, "#a8622e", 4, .5], [77, 95, 68, 90, "#332c28", 3, .7], [77, 435, 62, 100, "#4a403a", 6, .5]],
    ring: [[250, 560, 200, 260, "#7a5a48", 40, .55], [70, 130, 190, 160, "#4a2616", 34, .6], [990, 270, 76, 220, "#7a3c12", 36, .45], [966, 290, 112, 150, "#c46a22", 11, .95], [978, 300, 80, 90, "#d07a30", 14, .6], [322, 300, 88, 116, "#dc963c", 14, .95], [240, 300, 80, 130, "#5e3a1e", 26, .7], [585, 92, 104, 42, "#8f5230", 11, .9], [78, 96, 66, 66, "#8a4722", 4, .8], [207, 30, 52, 86, "#5b301d", 2, .9], [180, 658, 112, 135, "#b0907a", 13, .95], [325, 650, 95, 130, "#7a5e4e", 16, .8], [190, 0, 270, 60, "#4f3626", 14, .7], [430, 620, 70, 90, "#6a503e", 22, .5], [400, 800, 150, 60, "#8a5c40", 10, .6], [480, 0, 80, 40, "#7d5b47", 12, .7]],
  };
  let grain = null;
  R.room = (view) => {
    const { g, unit } = P; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(mist(view === "shelf" ? "shelf" : view === "count" ? "slip" : "dark"), 0, 0, 1250, 850);
    for (const [x, y, w, h, color, blur, a] of SOFT[view]) P.soft(P.box(x, y, w, h), color, blur * (blur > 7 ? 1.25 : 1), a);
    if (!grain) { grain = P.canvas(256, 256); const q = grain.getContext("2d"), d = q.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = P.hash(i & 255, i >> 8, 5); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v > .5 ? 255 : 0; d.data[i * 4 + 3] = Math.abs(v - .5) * 11; } q.putImageData(d, 0, 0); }
    g.save(); g.scale(1 / unit, 1 / unit); g.fillStyle = g.createPattern(grain, "repeat"); g.fillRect(0, 0, 1250 * unit, 850 * unit); g.restore();
  };

  /* Labels at the edges. The tabs are the four views; the one that is open is gold. */
  R.TABS = [["shelf", "THE SHELF 01.07", 0, 75, 272], ["sheet", "THE SHEET 02.07", 0, 272, 470], ["count", "THE COUNT 03.07", 0, 470, 668], ["ring", "THE RING 04.07 ", 1, 343, 573]];
  R.edges = (view) => {
    const a = view === "shelf" ? .85 : .38, t = (s, x, y, o = {}) => P.text(s, x, y, 6.2, o.color ?? "#d8cfc6", { spacing: .22, weight: 500, alpha: a, ...o });
    t("MARGINALIA INDEX 03.07", 35, 21.5, { alpha: view === "shelf" ? .85 : .6 }); t("2C", 163, 21.5); t("MARGIN.NOTES", 964, 21.5, { weight: 700 }); t("OB.12", 1038, 21.5, { weight: 700 }); t("44.120_MARGIN_CHECK", 1088, 21.5, { italic: true, alpha: a * .7 }); t("_ ×", 1207, 21.5, { alpha: .8, weight: 700 });
    t("MARGINALIA INDEX 03.07", 35, 822); t("7D", 163, 822); const orange = { color: view === "shelf" ? "#e8c896" : "#b8602a", alpha: view === "shelf" ? .9 : .6 }; t("MARGIN.NOTES", 737, 822, { ...orange, weight: 700 }); t("OB.12", 811, 822, { ...orange, weight: 700 }); t("44.120_NB 05519", 861, 822, { italic: true, color: "#d8a878", alpha: a * .7 }); t("30417", 950, 822, { italic: true, color: "#d8a878", alpha: a * .7 }); t("OSIER BANK ROOMS", 1138, 822, { alpha: .85, weight: 700 });
    const thin = "#b9ada2", b = view === "shelf" ? .5 : .3; P.wire([[18.5, 850], [18.5, 35], [197, 35], [204, 29]], 18, thin, .8, b);
    for (const y of [272, 470, 668]) P.wire([[18.5, y - 22], [18.5, y - 6], [6, y + 1], [0, y + 1]], 14, thin, .8, b); P.wire([[18.5, 48], [18.5, 66], [8, 75], [0, 75]], 14, thin, .8, b);
    P.wire([[1250, 343], [1240, 343], [1232.5, 352], [1232.5, 765], [1240, 775], [1250, 775]], 12, thin, .8, b); P.wire([[1232.5, 548], [1232.5, 562], [1240, 573], [1250, 573]], 12, thin, .8, b);
    for (const [id, s, side, y0] of R.TABS) { const on = id === view, x = side ? 1242 : 9.5, y = y0 + 152, color = on ? "#f2c763" : "#cfc6bd"; P.text(s, x, y, 7, color, { turn: -1, weight: 700, spacing: .1, alpha: on ? 1 : .75, glow: on ? 5 : 0 }); P.text(s, x, y - 73.5, 7, on ? "#c98a3a" : "#a99f96", { turn: -1, italic: true, spacing: .1, alpha: on ? .95 : .5 }); }
    P.text("OSIER BANK ROOMS", 1242, 725, 7, "#cfc6bd", { turn: -1, weight: 700, spacing: .1, alpha: .55 }); P.text("05.07 0551", 1242, 648, 7, "#a99f96", { turn: -1, italic: true, spacing: .1, alpha: .35 });
  };

  /* The stair of covers. It climbs from the bottom left: a row in front, a row behind, and so on. Slot 14 is the chosen book. */
  const q = (...n) => [[n[0], n[1]], [n[2], n[3]], [n[4], n[5]], [n[6], n[7]]], b = (x, y, w, h) => q(x, y, x + w, y, x + w, y + h, x, y + h);
  const SLOT = [ // corners, colour, blur, light on the edges
    [q(191, 718, 219, 732, 217, 846, 193, 830), "#cdb8a4", 1.3, .9], [q(223, 709, 293, 717, 293, 835, 223, 824), "#bfac9c", .6, .9], [b(302, 692, 86, 119), "#937e6f", .4, .9], [q(400, 665, 482, 658, 482, 774, 400, 784), "#ac9580", .4, .9], [q(494, 632, 546, 617, 545, 732, 494, 745), "#826550", 1.6, .5],
    [q(540, 578, 557, 570, 557, 690, 541, 690), "#7d5c48", 5, 0], [b(484, 540, 34, 80), "#785846", 5.5, 0], [b(406, 516, 56, 84), "#a88d7b", 5, 0], [b(331, 502, 46, 78), "#735748", 5.5, 0], [b(255, 500, 44, 64), "#6b574c", 6, 0], [b(200, 520, 12, 36), "#8f6d58", 3.5, 0],
    [q(191, 432, 199, 428, 199, 543, 192, 540), "#ba7248", 1.2, .6], [q(196, 409, 234, 407, 234, 523, 197, 520), "#a47b61", .8, .7], [q(242, 382, 316, 381, 316, 500, 242, 498), "#664b3d", .4, .8], [q(330, 355, 418, 356, 418, 474, 330, 474), "#b99a72", .4, 1], [q(432, 330, 504, 335, 504, 446, 432, 448), "#5b4538", .6, .6], [q(507, 310, 552, 316, 550, 420, 507, 421), "#6e564a", 2.6, .2],
    [b(526, 292, 26, 58), "#5a3f32", 5, 0], [b(466, 272, 36, 62), "#573d30", 5.5, 0], [b(388, 255, 46, 78), "#533a2e", 5.5, 0], [b(306, 238, 48, 74), "#4d372c", 5.5, 0], [b(224, 206, 58, 84), "#50372b", 5, 0], [b(196, 180, 10, 78), "#7d4629", 3, 0],
    [q(196, 116, 204, 113, 203, 228, 196, 226), "#bb693b", 1.4, .5], [q(205, 88, 254, 75, 254, 191, 205, 200), "#85513a", .5, 1], [q(264, 47, 345, 42, 345, 161, 264, 165), "#765746", .4, 1], [q(360, 16, 446, 24, 446, 141, 360, 135), "#5b4538", .5, .9], [q(459, 2, 522, 18, 522, 128, 459, 117), "#7b6455", 1.6, .4], [q(530, 4, 556, 15, 556, 118, 530, 100), "#a08571", 3.6, 0],
  ];
  const MID = 14, mix = (a, c, t) => a + (c - a) * t, blend = (a, c, t) => "#" + a.map((v, i) => Math.round(mix(v, c[i], t)).toString(16).padStart(2, "0")).join("");
  for (const s of SLOT) s.push(rgb(s[1].slice(1)));
  /* move: how many places the stair still has to go. */
  R.covers = (move, hit) => {
    const { g } = P, list = [];
    for (let i = -2; i < SLOT.length + 2; i++) {
      const at = i + move - Math.trunc(move) , k = Math.floor(at), t = at - k; if (k < 0 || k >= SLOT.length || (t > .001 && k + 1 >= SLOT.length)) continue; const a = SLOT[k], c = t > .001 ? SLOT[k + 1] : a;
      list.push({ i, t: at, points: a[0].map(([x, y], n) => [mix(x, c[0][n][0], t), mix(y, c[0][n][1], t)]), color: blend(a[4], c[4], t), blur: mix(a[2], c[2], t), edge: mix(a[3], c[3], t) });
    }
    list.sort((a, c) => c.blur - a.blur);
    for (const s of list) {
      const p = s.points, near = Math.max(0, 1 - Math.abs(s.t - MID)); if (s.blur > .7) { P.soft(p, s.color, s.blur, .85); } else {
        P.soft(p, s.color, .35, .93); g.save(); P.trace(p); g.clip(); const f = g.createLinearGradient(p[0][0], p[0][1], p[2][0], p[2][1]); f.addColorStop(0, "rgba(255,220,190,.10)"); f.addColorStop(1, "rgba(30,14,6,.14)"); g.fillStyle = f; g.fillRect(0, 0, 640, 850);
        if (near > 0) { P.glow(p[0][0] + 52, p[0][1] + 62, 74, 80, "240,184,20", near); P.glow(p[0][0] + 44, p[0][1] + 60, 90, 90, "214,168,80", near * .5); } g.restore();
      }
      if (s.edge > .05 && s.blur < 2.2) { g.save(); g.globalAlpha = Math.min(1, s.edge * .95); g.lineWidth = 1.1; g.lineCap = "round"; const L = (a, c, dx, dy, color) => { g.strokeStyle = color; g.beginPath(); g.moveTo(p[a][0] + dx, p[a][1] + dy); g.lineTo(p[c][0] + dx, p[c][1] + dy); g.stroke(); }; L(0, 3, -.4, 0, "#b4512a"); L(0, 1, 0, -1, "#d8492a"); L(0, 1, 0, 0, "#f5d08e"); L(0, 1, 0, 1, "rgba(86,186,150,.6)"); L(1, 2, .5, 0, "rgba(92,170,150,.6)"); L(1, 2, -.4, 0, "rgba(214,120,72,.7)"); L(3, 2, 0, 0, "#d48a58"); g.restore(); }
      if (hit && s.blur < 6) { const xs = p.map((c) => c[0]), ys = p.map((c) => c[1]), n = s.i - MID; hit(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), n ? { turn: n } : { act: "open" }); }
    }
  };
  globalThis.ROOM = R;
})();
