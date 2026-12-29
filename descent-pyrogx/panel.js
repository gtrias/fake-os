"use strict";
/* The cockpit: the two bent posts of the window, the panel and what changes on it. All places are dots of the frames
   (640 x 400, two pixels a dot), read on the middle value of the seven cockpit stills. The drawing is our own. */
((root) => {
const { W, H, Pic, col, mix, grain, wrap } = root.PIC ?? require("./pic.js");
const BLACK = col("#000000"), GREEN = col("#00a000"), LIT = col("#00fc00"), SAY = col("#08e400"), RED = col("#a80000"), AMBER = col("#c88c28"), VIOLET = col("#7474bc");
const BAR = ["#b87820", "#a05410", "#8c3c04", "#6c2000", "#501000", "#300400", "#1c0000"].map(col), TICK = col("#403810");
const LAMPS = { blue: ["#000024", "#0c0cd8", "#3834fc"], yellow: ["#181800", "#c48828", "#e0ac48"], red: ["#180000", "#cc0000", "#f02820"] };
/* The two posts, from the outside of the window to the inside. */
const POST = {
  left: { out: [0, 43, 10, 51, 20, 61, 30, 71, 40, 81, 50, 93, 60, 106, 70, 122], pale: [0, 15, 10, 23, 20, 33, 30, 43, 40, 54, 50, 65, 60, 78, 70, 91, 80, 106, 88, 119], in: [0, 3, 10, 12, 20, 21, 30, 32, 40, 43, 50, 55, 60, 67, 70, 81, 80, 97, 90, 114, 92, 118] },
  right: { out: [320, 47, 310, 56, 300, 66, 290, 76, 280, 88, 270, 100, 260, 114, 252, 125], pale: [320, 20, 310, 28, 300, 38.5, 290, 49.5, 280, 60, 270, 71, 260, 84, 250, 98, 240, 114, 237, 119], in: [320, 8, 310, 18, 300, 28, 290, 38, 280, 50, 270, 61.5, 260, 75, 250, 89, 240, 105, 232, 118] },
};
const JOINTS = { left: [[0, 33, 7, 29], [11, 49, 20, 44], [24, 59, 34, 55], [35, 70, 47, 66], [43, 82, 55, 78], [50, 91, 63, 87], [59, 101, 70, 98], [66, 111, 78, 108]], right: [[319, 35, 315, 32], [303, 43, 313, 49], [291, 53, 301, 59], [280, 65, 291, 70], [270, 77, 281, 80], [262, 87, 273, 90], [254, 98, 267, 100], [245, 110, 258, 112]] };
const pairs = (q) => q.reduce((a, v, i) => (i % 2 ? a.at(-1).push(v) : a.push([v]), a), []), back = (q) => pairs(q).reverse().flat();
const along = (q, y) => { for (let i = 0; i + 3 < q.length; i += 2) if (y >= q[i + 1] && y <= q[i + 3]) return q[i] + (q[i + 2] - q[i]) * (y - q[i + 1]) / (q[i + 3] - q[i + 1]); return y < q[1] ? q[0] : q.at(-2); };
const ORB = [156, 155, 171, 155, 173, 157, 177, 158, 179, 160, 181, 163, 181, 179, 180, 182, 178, 184, 175, 186, 173, 187, 153, 187, 151, 186, 149, 184, 147, 182, 146, 179, 146, 163, 148, 160, 150, 158, 154, 157];
const shrink = (q, n) => pairs(q).flatMap(([x, y]) => [163.5 + (x - 163.5) * (1 - n / 17.5), 171 + (y - 171) * (1 - n / 16)]);

/* The ship from behind, our own: a round hull with one hatch, a duct at each side, a lamp on the roof and two skids. */
const SHIP = [
  "...........oo...........",
  "...........ww...........",
  ".........dmmmmd.........",
  ".......dmllllllmd.......",
  "......dmlwllllllmd......",
  ".....dmllkkkkkkllmd.....",
  "..dd.mlkkbbbbbbkkln.dd..",
  ".dlldmlkbkkkkkkbklndlld.",
  ".lkklmlkbkddddkbklnlkkl.",
  ".lkkldlkbkdmmdkbkldlkkl.",
  ".lkklmlkbkdmmdkbklnlkkl.",
  ".dlldmlkbbbbbbbbklndlld.",
  "..vv.dmlkkkkkkkklmd.vv..",
  "..vv..dmllllllllmd..vv..",
  "..v....dmmmmmmmmd....v..",
  "......d..dnnnnd..d......",
  ".....mm...dddd...mm.....",
  "....mlld........dllm....",
];
const INK = { d: "#383838", m: "#686868", l: "#8c8c8c", w: "#d8d8d8", n: "#505050", k: "#181818", b: "#586870", o: "#e8c858", v: "#5454a8" };

/* ---- the fixed part, drawn once; 0 is glass ---- */
function build() {
  const S = new Pic(), body = mix(1, "#202830", "#202830", "#20282c", "#222a32", "#1e262c", "#242c30", "#26282c"), dark = mix(2, "#101818", "#141c1c", "#181c1c", "#202020"), soft = mix(3, "#34363e", "#34343c", "#343840", "#32343a", "#34363c"), pylon = mix(4, "#384040", "#3a4242", "#3a4240", "#384042");
  const night = mix(5, "#101418", "#0c1014", "#14141c", "#101010"), ledge = mix(6, "#24282a", "#2c2c2a", "#28282e", "#202828"), slab = mix(7, "#404448", "#48484a", "#3c4044"), edge = col("#303840"), shine = mix(8, "#484c50", "#505850", "#484848"), deep = col("#0c1010"), pale = mix(9, "#606860", "#707870", "#686c70");
  /* side ledges */
  S.poly([0, 133, 17, 129, 52, 129, 41, 134, 0, 134], ledge); S.poly([0, 134, 42, 134, 38, 140, 0, 140], dark); S.rect(0, 139, 39, 1, soft); S.poly([0, 140, 40, 140, 27, 147, 0, 149], night);
  S.poly([280, 130, 320, 130, 320, 134, 288, 134], ledge); S.poly([274, 131, 320, 131, 320, 140, 292, 140], dark); S.rect(290, 139, 30, 1, soft); S.poly([289, 140, 320, 140, 320, 149, 303, 147], night);
  /* the panel */
  S.poly([88, 118, 232, 118, 252, 123, 268, 128, 276, 132, 284, 137, 292, 141, 303, 146, 320, 149, 320, 200, 0, 200, 0, 149, 27, 146, 39, 139, 47, 134, 55, 129, 70, 121, 80, 120], body);
  S.line(shine, 85, 119, 238, 119, 249, 121); S.line(shine, 74, 123, 80, 121, 85, 119); S.rect(90, 118, 142, 1, mix(10, "#505850", "#586058", "#4c5450")); S.rect(152, 119, 28, 1, col("#586070"));
  S.line(edge, 42, 137, 48, 134, 54, 131, 61, 127); S.line(shine, 270, 129, 276, 132, 281, 135, 287, 138);
  /* bars: black beds with a light lower lip */
  const bed = (q, lip) => { S.poly(q, deep); S.line(edge, ...lip); };
  bed([75, 129, 138, 129, 134, 141, 62, 141], [64, 140, 134, 140]); bed([186, 129, 249, 129, 260, 141, 190, 141], [190, 140, 259, 140]);
  S.poly([60, 141, 138, 141, 133, 146, 50, 146], dark); S.poly([190, 141, 262, 141, 270, 146, 280, 150, 270, 150, 262, 146, 192, 146], dark); S.rect(64, 141, 68, 1, deep); S.rect(192, 141, 68, 1, deep);
  /* the beds of the two screens */
  S.poly([66, 147, 126, 147, 130, 152, 126, 200, 58, 200, 62, 151], body); S.poly([197, 146, 262, 146, 268, 151, 273, 200, 202, 200, 196, 151], body);
  S.line(edge, 63, 150, 69, 146, 122, 146, 128, 150, 129, 153, 128, 172, 125, 199); S.line(edge, 63, 150, 62, 168, 59, 194); S.line(shine, 59, 194, 120, 194); S.line(edge, 60, 195, 121, 195);
  S.line(edge, 196, 151, 200, 145, 261, 145); S.line(shine, 196, 151, 197, 172, 201, 199); S.line(shine, 263, 150, 264, 166, 268, 195, 204, 195); S.line(edge, 264, 150, 265, 166, 269, 195);
  const glass = (x0, x1, x2, x3, y0, y1) => { S.poly([x0 + 6, y0, x1 - 6, y0, x1 - 3, y0 + 1.4, x1 - 1, y0 + 3.4, x1, y0 + 7, x2, y1 - 7, x2 - 1, y1 - 3.4, x2 - 3, y1 - 1.4, x2 - 7, y1, x3 + 7, y1, x3 + 3, y1 - 1.4, x3 + 1, y1 - 3.4, x3, y1 - 7, x0, y0 + 7, x0 + 1, y0 + 3.4, x0 + 3, y0 + 1.4], BLACK); };
  glass(66, 120, 119, 63, 151, 194); glass(203, 261, 264, 204, 151, 194); S.line(deep, 122, 151, 121, 194); S.line(deep, 201, 151, 203, 195);
  const screw = (x, y) => { S.rect(x, y, 3, 2, mix(11, "#402020", "#582828", "#482424")); S.dot(x + 1, y, col("#703030")); }; screw(124, 151); screw(122, 193); screw(56, 193); screw(197, 150); screw(200, 192); screw(265, 150); screw(271, 192);
  /* right: a channel, an edge, a hose with a striped sleeve */
  S.poly([271, 150, 281, 150, 288, 200, 276, 200], mix(12, "#202020", "#242424", "#1c2020")); S.line(deep, 270, 146, 279, 151, 281, 153); S.line(edge, 281, 151, 284, 168, 288, 188); S.line(shine, 282, 154, 284, 164);
  S.poly([305, 158, 312, 158, 320, 162, 320, 172, 308, 165], soft); S.poly([299, 165, 308, 165, 320, 172, 320, 177], pale); S.line(col("#808880"), 303, 166, 308, 167, 319, 173); S.poly([300, 166, 320, 177, 320, 200, 304, 194, 302, 176], mix(13, "#303438", "#34343c", "#2c343c")); S.poly([304, 193, 309, 194, 320, 200, 309, 200], pale);
  S.line(shine, 304, 174, 300, 176, 296, 177, 293, 181, 291, 185); S.line(mix(14, "#2c2c1c", "#303020"), 305, 175, 301, 178, 297, 179, 294, 183, 292, 186);
  for (let y = 186; y < 200; y++) for (let x = 288; x < 293; x++) S.dot(x, y, col(x < 289 ? "#302420" : (x + y >> 1) % 2 ? "#706808" : "#382018"));
  /* left: slab, bar, plate with a word, lever */
  S.poly([0, 161, 8, 158, 21, 158, 21, 164, 0, 171], slab); S.poly([0, 169, 21, 162, 21, 167, 0, 175], soft); S.poly([0, 174, 20, 165, 29, 165, 28, 167, 20, 169, 0, 180], pale); S.line(col("#808880"), 0, 175, 20, 166, 25, 166); S.poly([0, 181, 29, 168, 29, 171, 4, 182, 4, 196, 0, 198], soft);
  S.poly([5, 181, 29, 170, 29, 180, 5, 194], BLACK); S.rect(4, 181, 1, 15, slab); S.poly([5, 195, 27, 181, 29, 181, 29, 184, 8, 199, 5, 199], soft); S.line(shine, 5, 195, 27, 182);
  S.poly([19, 189, 30, 181, 36, 181, 36, 186, 29, 194, 23, 194], (x, y) => col(y < 187 - (x - 19) * .22 ? "#6c5c34" : (x * 2 + y * 3) % 7 < 3 ? "#706808" : "#402824")); S.poly([10, 199, 24, 188, 27, 190, 15, 200, 10, 200], pale); S.line(col("#909890"), 12, 198, 24, 189); S.poly([0, 197, 11, 196, 11, 200, 0, 200], (x, y) => col(y < 199 ? "#6c5c34" : "#706808"));
  /* beds of the three lamps */
  for (let i = 0; i < 3; i++) { const x = 46 - i, y = 153 + i * 10; S.rect(x - 1, y + 6, 10, 1, slab); S.line(edge, x, y - 1, x - 1, y + 6); }
  /* the middle: pylon, ring, hole */
  S.poly([142, 130, 185, 130, 186, 141, 190, 143, 191, 152, 197, 170, 200, 200, 126, 200, 130, 170, 135, 152, 136, 143, 141, 141], soft); S.poly([142, 133, 185, 133, 186, 141, 190, 144, 178, 153, 149, 153, 136, 144, 141, 141], pylon); S.rect(142, 130, 43, 3, soft);
  S.line(shine, 141, 141, 136, 144, 135, 152, 131, 168, 129, 184, 126, 199); S.line(shine, 186, 141, 190, 144, 190, 152, 196, 170, 200, 194, 201, 199);
  S.poly([137, 146, 146, 150, 142, 152], deep); S.poly([190, 146, 181, 150, 185, 152], deep);
  S.oval(163, 171, 32.5, 28, deep); S.oval(163, 170, 32, 27, soft); for (let i = 0; i < 26; i++) { const a = 3.35 + i * .045, b = 5.1 + i * .02; S.dot(163 + 30.5 * Math.cos(a), 170 + 25.5 * Math.sin(a), shine); S.dot(163 + 30.5 * Math.cos(b), 170 + 25.5 * Math.sin(b), shine); } for (let i = 0; i < 30; i++) { const a = 1.1 + i * .03; S.dot(163 + 26.4 * Math.cos(a), 170 + 21.6 * Math.sin(a), col("#4c4848")); }
  S.oval(163, 170, 26, 21, deep); S.oval(163.5, 170, 25, 20, (x, y) => col(y < 167 ? "#101818" : y < 174 ? "#0c1010" : "#040404"));
  S.poly([133, 200, 138, 191, 146, 196, 150, 200], slab); S.poly([184, 192, 189, 192, 193, 200, 187, 200], slab);
  S.rect(154, 131, 19, 9, slab); S.rect(155, 130, 17, 9, BLACK); S.rect(156, 131, 15, 8, col("#202020")); S.rect(153, 143, 20, 8, slab); S.poly([155, 143, 172, 143, 172, 152, 177, 156, 150, 156, 155, 152], col("#182020")); S.rect(155, 143, 17, 1, BLACK);
  /* the posts, over the panel */
  for (const side of ["left", "right"]) {
    const p = POST[side], s = side === "left" ? 1 : -1; S.poly([...p.out, ...back(p.pale)], body); S.poly([...p.pale, ...back(p.in)], pale);
    for (let y = 0; y < 124; y++) {
      const o = along(p.out, y), m = along(p.pale, y), i = along(p.in, y);
      if (y >= p.out[1] && y < 122) for (let k = 0; k < 3; k++) S.dot(Math.round(o) + (s > 0 ? k : -1 - k), y, col(k < 2 ? "#080c0c" : "#101818"));
      if (y >= p.pale[1] && y < 118) for (const [k, c] of [[-1, "#181c1c"], [-2, "#202424"], [-3, "#2c3030"], [-6, "#303438"], [-7, "#1c2020"]]) { const x = Math.round(m) + (s > 0 ? k : -1 - k); if (s > 0 ? x > o + 3 : x < o - 4) S.dot(x, y, col(c)); }
      if (y >= p.in[1] && y < 117) for (let x = Math.ceil(Math.min(m, i)); x < Math.max(m, i); x++) { const t = (x + .5 - m) / (i - m), d = y > 78 ? "#586060" : "#848478"; S.dot(x, y, col(t < .5 ? (y > 78 && grain(x, y, 21) > .5 ? "#687068" : d) : t < .72 ? "#5c6470" : t < .9 ? "#707870" : "#586058")); }
    }
    for (const [a, b, c, d] of JOINTS[side]) { S.line(col("#0c1414"), a, b, c, d); S.line(col("#303c3c"), a + s, b + 1, c, d + 1); }
  }
  S.rect(90, 117, 143, 1, col("#202428"));
  /* The window: in each row the glass goes on under everything that is still 0. */
  return S;
}

/* ---- tools and stores, our own drawings ---- */
const round = (P, x, y, w, h, hex) => { const n = parseInt(hex.slice(1), 16); for (let i = 0; i < w; i++) { const k = .38 + .75 * Math.sin(Math.PI * (i + .8) / (w + .6)) ** 1.2 * (i < w * .55 ? 1 : .8), v = [n >> 16, n >> 8 & 255, n & 255].map((c) => Math.min(252, c * k) & 252); for (let j = 0; j < h; j++) P.dot(x + i, y + j, (255 << 24 | v[2] << 16 | v[1] << 8 | v[0]) >>> 0); } };
const ART = {
  /* a burner: long nozzle, two gas tubes, striped collar, grip */
  CUTTER(P) { round(P, 75, 155, 3, 4, "#d0d0c8"); round(P, 73, 159, 7, 3, "#787878"); round(P, 74, 162, 5, 11, "#a8a8a0"); round(P, 71, 164, 2, 12, "#b06828"); round(P, 80, 164, 2, 12, "#b06828"); for (let y = 173; y < 178; y++) for (let x = 71; x < 82; x++) P.dot(x, y, col((x + y) % 4 < 2 ? "#a09010" : "#30301c")); round(P, 70, 178, 13, 8, "#c86c20"); P.rect(73, 180, 4, 2, col("#402008")); P.poly([71, 186, 80, 186, 78, 192, 70, 192], mix(31, "#703808", "#884410", "#603008")); P.rect(82, 181, 3, 2, col("#808078")); P.rect(80, 188, 4, 1, col("#787870")); P.rect(83, 183, 1, 5, col("#787870")); },
  /* a horn: wide bell upwards, a drum and a crank */
  HUSH(P) { for (let y = 0; y < 11; y++) round(P, 69 + (y * .36 | 0), 155 + y, 15 - 2 * (y * .36 | 0), 1, y === 0 ? "#e0d890" : "#b0a040"); P.rect(72, 156, 9, 1, col("#403808")); round(P, 74, 166, 5, 5, "#908438"); round(P, 71, 171, 11, 12, "#5868b8"); P.rect(71, 174, 11, 1, col("#202850")); P.rect(71, 179, 11, 1, col("#202850")); P.rect(82, 176, 3, 1, col("#909090")); P.rect(84, 176, 1, 5, col("#909090")); P.poly([73, 183, 80, 183, 79, 192, 73, 192], mix(32, "#303c70", "#283060", "#384880")); },
  /* a stick lamp with a spike */
  FLARE(P) { round(P, 246, 158, 6, 3, "#fcf8b0"); round(P, 245, 161, 8, 6, "#fcd848"); round(P, 246, 167, 6, 14, "#c8c8c4"); P.rect(246, 171, 6, 1, col("#b02818")); P.rect(246, 175, 6, 1, col("#b02818")); round(P, 245, 181, 8, 3, "#807870"); P.poly([247, 184, 251, 184, 249.5, 190, 248.5, 190], col("#8c8c88")); },
  /* a can of foam with a valve and a cone */
  FOAM(P) { P.poly([247, 153, 253, 153, 251.5, 157, 248.5, 157], col("#606060")); round(P, 247, 157, 6, 3, "#a0a098"); P.rect(253, 157, 4, 1, col("#a0a098")); round(P, 243, 160, 14, 26, "#d8c020"); round(P, 243, 166, 14, 8, "#e0e0dc"); for (const [x, y] of [[246, 169], [249, 168], [252, 170], [248, 171]]) P.rect(x, y, 2, 2, col("#3878b0")); P.rect(243, 181, 14, 1, col("#605408")); round(P, 244, 186, 12, 3, "#585858"); },
};
const NAMES = { CUTTER: ["CUTTER", "TWIN"], HUSH: ["HUSH", "HORN"], FLARE: ["FLARE", "LAMPS"], FOAM: ["FOAM", "CANS"] };
const THIN = { K: [5, 5, 6, 4, 6, 5, 5], N: [5, 7, 7, 7, 5, 5, 5], O: [7, 5, 5, 5, 5, 5, 7], C: [7, 4, 4, 4, 4, 4, 7] };
const DIM = (hex, k) => { const n = parseInt(hex.slice(1), 16); return (255 << 24 | (n & 255) * k << 16 | (n >> 8 & 255) * k << 8 | (n >> 16) * k) >>> 0; };
const three = (n) => String(Math.max(0, Math.round(n))).padStart(3, "0");

/* ---- what changes ---- */
function instruments(P, s) {
  /* Energy: the bars are full at 100 and empty from the outside in. */
  const e = Math.min(1, Math.max(0, s.cells / 100));
  for (let y = 0; y < 8; y++) for (const side of [0, 1]) {
    const a = side ? 190 + (y >> 2) : 77 - y, b = side ? 247 + y : 134 - (y >> 2), n = b - a;
    for (let x = a; x < b; x++) { const inner = side ? x - a : b - 1 - x, t = inner / n, seg = Math.min(6, Math.floor((inner + (y >> 2)) / 9.2)); P.dot(x, 131 + y, t > e ? BLACK : BAR[6 - seg]); }
  }
  for (let x = 80; x < 132; x += 6) { P.dot(x, 131, TICK); P.dot(x - 1, 138, TICK); } for (let x = 195; x < 246; x += 6) { P.dot(x, 131, TICK); P.dot(x + 1, 138, TICK); }
  P.text(String(Math.max(0, Math.round(s.cells))), 163.5, 132, AMBER, .5); P.text(String(Math.max(0, Math.round(s.field))), 163.5, 145, VIOLET, .5);
  /* The field round the ship: darker when it is weak. */
  const f = s.field >= 100 ? 1 : .22 + .78 * Math.max(0, s.field) / 100;
  [["#7474bc", 0], ["#5c5c9c", 1.8], ["#484880", 2.9], ["#303060", 4.2]].forEach(([c, n]) => P.poly(shrink(ORB, n), DIM(c, f))); P.poly(shrink(ORB, 5.4), col("#0c1010")); for (const [x, y] of [[148, 163], [150, 184], [177, 160], [180, 176]]) P.dot(x, y, DIM("#a4a4ec", f));
  SHIP.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== ".") P.dot(152 + i, 162 + j, col(INK[row[i]])); });
  /* The two screens. */
  const left = NAMES[s.tool], right = NAMES[s.store]; ART[s.tool](P); left.forEach((t, i) => P.text(t, 87, 157 + i * 8, GREEN));
  ART[s.store](P); right.forEach((t, i) => P.text(t, 207, 157 + i * 6, GREEN)); P.text(three(s.count), 213, 171, RED);
  /* The three passes, and the plate that knocks. */
  ["blue", "yellow", "red"].forEach((k, i) => { const x = 46 - i, y = 153 + i * 10, on = s.passes.includes(k), c = LAMPS[k]; for (let j = 0; j < 6; j++) P.rect(x - (j > 2 ? 1 : 0), y + j, 10, 1, col(on ? j > 0 && j < 5 ? c[1] : c[1] : c[0])); if (on) P.rect(x + 1, y + 1, 5, 3, col(c[2])); });
  const lit = s.knock ? col("#fcc048") : col("#3c2c0c"), PLATE = "KNOCK"; if (s.knock) P.poly([6, 182, 28, 171.5, 28, 180, 6, 192.5], col("#381c00"));
  [...PLATE].forEach((ch, i) => { const x = 6.6 + i * 4.6, y = 184.4 - i * 2.15; THIN[ch].forEach((row, j) => { for (let k = 0; k < 3; k++) if (row >> 2 - k & 1) P.dot(x + k, Math.round(y + j - k * .5), lit); }); });
}
/* Over the glass: the sight, the count of people, the messages. The sight is our own: an open lozenge with a level at each side. */
function over(P, s) {
  if (s.sight) { const g = col("#00a800"), b = LIT; for (const [x, y] of [[160, 63], [158, 65], [162, 65], [156, 67], [164, 67], [158, 69], [162, 69], [160, 71]]) P.dot(x, y, g); for (const k of [-1, 1]) { P.rect(k < 0 ? 146 : 171, 73, 4, 1, b); P.line(g, 160 + k * 10, 73, 160 + k * 7, 72); P.rect(160 + k * 14 - (k < 0 ? 1 : 0), 74, 2, 2, b); P.dot(160 + k * 11, 68, b); P.dot(160 + k * 11, 67, b); } }
  if (s.arrow) { const { x, y } = s.arrow; P.poly([163.5 + x * 20 - y * 4, 68 - y * 20 - x * 4, 160.5 + x * 27, 68 - y * 27, 157.5 + x * 20 + y * 4, 68 - y * 20 + x * 4], LIT); }
  /* A dark edge under the letters: without it they are lost on light walls. */
  const words = (t, x, y, c, at) => { P.text(t, x + 1, y + 1, BLACK, at); P.text(t, x, y, c, at); }; if (s.people) words(s.people, 316, 3, LIT, 1); s.lines.forEach((t, i) => words(t, 160, 3 + i * 7, SAY, .5));
}

root.PANEL = { build, instruments, over, POST, JOINTS, ORB, ART, SHIP, LAMPS, GREEN, along };
if (typeof module !== "undefined") module.exports = root.PANEL;
})(typeof window !== "undefined" ? window : globalThis);
