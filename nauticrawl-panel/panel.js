"use strict";
/* The panel, drawn. All places are measured on the open view of the reference, in a frame 1568 wide.
   still(): metal, leather, frames, painted once for each light. live(): needles, glasses, lamps, levers. */
const PANEL = (() => {
  const TAU = Math.PI * 2, L = LAKE, W = WORKS;
  const FRAME = [118, 22, 1362, 786];
  /* parts: their box in the frame, and their place on a narrow page 300 wide: x, y, scale */
  const PARTS = {
    over: [[585, 62, 305, 68], [5, 0, .95]], dials: [[438, 202, 330, 206], [2, 68, .9]], sonar: [[618, 308, 268, 254], [5, 258, 1.08]], foot: [[610, 564, 280, 98], [3, 536, 1.05]],
    left: [[422, 404, 192, 408], [2, 644, .95]], wheel: [[784, 644, 104, 158], [184, 648, 1.1]], mug: [[614, 690, 156, 86], [184, 836, .73]],
    mon: [[896, 178, 282, 316], [3, 1036, 1.04]], under: [[896, 498, 282, 94], [3, 1368, 1.04]], flap: [[896, 592, 270, 176], [3, 1470, 1.09]], menu: [[1186, 176, 270, 312], [4, 1666, 1.08]], stat: [[120, 204, 276, 276], [4, 2008, 1.06]],
  };
  const TALL = 2304;
  const LIGHTS = {
    off: { rim: "#474a5c", top: "#565a6c", low: "#23252f", bolt: "#565766", lit: [60, 40, 44], wash: null },
    blue: { rim: "#28569c", top: "#2b90e2", low: "#1d2e46", bolt: "#5b86bd", lit: [62, 60, 98], wash: [38, 84, 255] },
    amber: { rim: "#7d5634", top: "#a5713c", low: "#2c2b2a", bolt: "#8a6a4a", lit: [120, 40, 26], wash: [255, 120, 30] },
    red: { rim: "#8c1620", top: "#d3161c", low: "#2c1f28", bolt: "#a03038", lit: [150, 14, 26], wash: [225, 20, 34] },
  };
  const mood = (G) => !W.live(G) ? "off" : G.hot ? "red" : G.charge <= 2 && !G.engine ? "amber" : "blue";
  /* the lamps come on one after the other */
  const since = (G) => W.live(G) ? G.t - G.woke : -1;

  /* ---- small things ---- */
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const fill = (c, ink) => { c.fillStyle = ink; c.fill(); }, line = (c, ink, w) => { c.strokeStyle = ink; c.lineWidth = w; c.stroke(); };
  const down = (c, y0, y1, ...stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const across = (c, x0, x1, ...stops) => { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const round = (c, x, y, r0, r1, ...stops) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const glow = (c, x, y, r, [a, b, d], power) => { c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = round(c, x, y, 0, r, `rgba(${a},${b},${d},${power})`, `rgba(${a},${b},${d},${power * .28})`, `rgba(${a},${b},${d},0)`); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
  const bolt = (c, x, y, ink, r = 3.4) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + r * Math.cos(i * TAU / 6 + .3), y + r * Math.sin(i * TAU / 6 + .3)); c.closePath(); fill(c, ink); line(c, "#05060c", .8); c.beginPath(); c.moveTo(x - r * .5, y); c.lineTo(x + r * .5, y - r * .2); line(c, "rgba(0,0,0,.45)", .8); };
  const plate = (c, x, y, w, h, r, T, a = "#1a1b27", b = "#101119") => { box(c, x, y, w, h, r); fill(c, down(c, y, y + h, a, b)); line(c, "#04050a", 1.6); box(c, x + 1, y + 1, w - 2, h - 2, r); c.save(); c.globalAlpha = .55; line(c, down(c, y, y + h * .6, T.rim, "rgba(0,0,0,0)"), .9); c.restore(); };
  const led = (c, x, y, r, rgb, on) => { disc(c, x, y, r + 1.3); fill(c, "#05050a"); disc(c, x, y, r); if (on) { fill(c, round(c, x, y, 0, r, "#fff", `rgb(${rgb})`, `rgb(${rgb})`)); glow(c, x, y, r * 4.2, rgb, .55); } else { fill(c, `rgb(${rgb.map((v) => Math.round(v * .27 + 12))})`); disc(c, x + r * .3, y + r * .3, r * .3); fill(c, "rgba(255,255,255,.35)"); } };
  const pad = (c, x, y, s, T) => { box(c, x - s, y - s, 2 * s, 2 * s, 1.5); fill(c, across(c, x - s, x + s, "#2b2836", "#1d1b28")); line(c, "#05050a", 1); disc(c, x, y, s * .66); fill(c, "#0a0a12"); line(c, T.bolt, 1.1); bolt(c, x - s + 2.4, y - s + 2.4, "#6a6a78", 1); };
  const tick = (c, x, y, up, T) => { disc(c, x, y, 5.2); fill(c, round(c, x, y, 0, 5.4, "#4c5060", "#14151e")); const to = up ? -8.5 : 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1, y + to); c.lineCap = "round"; line(c, "#0a0b12", 6); line(c, "#8c93a6", 3.6); disc(c, x + 1, y + to, 2.3); fill(c, "#d4dbea"); };
  const handle = (c, x0, y0, x1, y1, w) => {
    const a = Math.atan2(y1 - y0, x1 - x0), n = Math.hypot(x1 - x0, y1 - y0); c.save(); c.translate(x0, y0); c.rotate(a);
    box(c, -2, -w * .5, n + 4, w, w * .42); fill(c, down(c, -w / 2, w / 2, "#8a4a4c", "#5c2b32", "#2a141c")); line(c, "#08060c", 1.2); box(c, n - w * .5, -w * .56, w * .62, w * 1.12, w * .4); fill(c, down(c, -w / 2, w / 2, "#93585a", "#3a1b22")); c.beginPath(); c.moveTo(3, -w * .24); c.lineTo(n - w * .6, -w * .24); line(c, "rgba(255,190,190,.24)", 1.4); c.restore();
  };
  const rod = (c, pts, w, a = "#565a6a", b = "#14151d") => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineJoin = "round"; c.lineCap = "round"; line(c, "#05050a", w + 2); line(c, b, w); c.save(); c.translate(-w * .18, -w * .18); line(c, a, w * .36); c.restore(); };
  const bolts = (c, T, ...pts) => { for (const p of pts) bolt(c, ...p, T.bolt); };
  let grain = null;
  const noise = () => { if (grain) return grain; grain = document.createElement("canvas"); grain.width = grain.height = 160; const c = grain.getContext("2d"), d = c.createImageData(160, 160); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); return grain; };
  const dust = (c, x, y, w, h, a) => { c.save(); c.globalAlpha = a; c.globalCompositeOperation = "overlay"; c.fillStyle = c.createPattern(noise(), "repeat"); c.fillRect(x, y, w, h); c.restore(); };

  /* ---- what stands still ---- */
  const wall = (c, T, light, m) => {
    const dim = { off: 1, blue: .62, amber: .62, red: .78 }[m];
    c.fillStyle = "#08080f"; c.fillRect(0, 0, 1568, 882);
    /* the padded wall: studs in a lattice, folds from stud to stud */
    c.save(); c.beginPath(); c.moveTo(528, 0); c.lineTo(1060, 0); c.lineTo(1106, 180); c.lineTo(1106, 340); c.lineTo(440, 340); c.lineTo(440, 200); c.closePath(); c.clip(); c.fillStyle = "#0b070c"; c.fillRect(430, 0, 690, 350);
    const X = 53.2, Y = 44.3, at = (i, j) => [46 + i * X, 14 + j * Y], [lr, lg, lb] = T.lit;
    for (let j = -1; j < 8; j++) for (let i = 6; i < 21; i++) {
      if ((i + j) & 1) continue; const [x, y] = at(i, j), my = y + Y, near = Math.max(0, 1 - Math.hypot(x - 1090, my - 60) / 470), far = Math.max(0, 1 - Math.hypot(x - 560, my - 40) / 700), v = (.13 + near * near * .62) * dim + far * (light ? .6 : .12 * dim), hue = ((i * 7 + j * 5) % 5) / 14;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + X * .56, y + Y * .44, x + X, my); c.quadraticCurveTo(x + X * .44, my + Y * .46, x, y + 2 * Y); c.quadraticCurveTo(x - X * .56, my + Y * .54, x - X, my); c.quadraticCurveTo(x - X * .44, y + Y * .54, x, y); c.closePath();
      const mix = (k) => `rgb(${Math.min(255, (lr * v + 26 * v) * k * (1 + hue))},${Math.min(255, (lg * v + 12 * v) * k)},${Math.min(255, (lb * v + 14 * v) * k)})`; c.fillStyle = round(c, x + 5, my - 10, 2, X * 1.02, mix(1.18), mix(.8), mix(.2)); c.fill(); line(c, "rgba(2,1,4,.8)", 1.6);
      c.save(); c.globalAlpha = .1 + v * .1; for (const [a, b] of [[.2, .3], [-.24, .26], [.1, .42], [-.08, .46]]) { c.beginPath(); c.moveTo(x, y + 3); c.quadraticCurveTo(x + X * a * .4, y + Y * b, x + X * a, y + Y * (b + .4)); line(c, a > 0 ? "#d8a8a0" : "#000", .8); } c.restore();
    }
    for (let j = 0; j < 8; j++) for (let i = 6; i < 21; i++) { if ((i + j) & 1) continue; const [x, y] = at(i, j); disc(c, x, y + 1, 6.4); fill(c, "rgba(0,0,0,.6)"); disc(c, x, y, 3.8); fill(c, round(c, x - 1.2, y - 1.4, 0, 4, "#c9d9a6", "#5d7a5c", "#1d2c24")); c.beginPath(); c.moveTo(x - 2.4, y + .4); c.lineTo(x + 2.4, y - .4); line(c, "#15201a", .9); }
    c.restore();
    /* beams of the hull at both sides, and the light above the shoulder */
    c.beginPath(); c.moveTo(0, 0); c.lineTo(536, 0); c.lineTo(484, 180); c.lineTo(446, 204); c.lineTo(400, 206); c.lineTo(0, 206); fill(c, across(c, 0, 540, "#07070d", "#0d0d16")); line(c, "#15161f", 2); c.beginPath(); c.moveTo(1058, 0); c.lineTo(1112, 180); c.lineTo(1186, 182); c.lineTo(1186, 200); c.lineTo(1568, 200); c.lineTo(1568, 0); fill(c, across(c, 1050, 1568, "#0e0e18", "#07070c")); line(c, "#15161f", 2);
    c.beginPath(); c.moveTo(118, 118); c.lineTo(338, 176); c.lineTo(338, 193); c.lineTo(118, 186); fill(c, "#130d10");
    disc(c, 326, 2, 46); fill(c, "#0b0b12"); disc(c, 326, 2, 36); fill(c, light ? round(c, 326, 2, 4, 36, "#fff", "#f4efe2", "#cfc4b4") : "#14141c"); if (light) glow(c, 326, 2, 330, [214, 196, 190], .34);
  };
  const cage = (c, m, T, s) => { /* the caged lamp, top right */
    const on = m !== "off" && s > .12; disc(c, 1175, 34, 45); fill(c, "#090a10"); if (T.wash && on) { glow(c, 1178, 34, 270, T.wash, m === "blue" ? .5 : m === "red" ? .2 : .32); glow(c, 1178, 34, 96, T.wash, .8); }
    c.save(); c.beginPath(); c.ellipse(1174, 36, 44, 38, -.4, 0, TAU); fill(c, on ? round(c, 1170, 34, 4, 46, m === "red" ? "#fff" : "#d8fbff", m === "red" ? "#ff9a9e" : "#5cd8ff", m === "red" ? "#b32632" : "#1c78e0") : "#12141d"); c.beginPath(); c.moveTo(1130, 52); c.quadraticCurveTo(1176, 62, 1220, 16); c.moveTo(1166, -2); c.quadraticCurveTo(1154, 38, 1176, 76); c.moveTo(1136, 22); c.quadraticCurveTo(1180, 30, 1208, 2); line(c, "#0a0f1c", 3.4); c.restore();
  };
  const overhead = (c, T, narrow) => {
    if (!narrow) { c.beginPath(); c.moveTo(586, 0); c.lineTo(890, 0); c.lineTo(884, 116); c.lineTo(874, 126); c.lineTo(602, 126); c.lineTo(588, 108); c.closePath(); fill(c, down(c, 0, 126, "#0c0d15", "#171822")); line(c, "#05050a", 2.5); box(c, 598, 4, 122, 62, 5); fill(c, "#0c0d15"); line(c, "#23252f", 1.2); box(c, 746, -8, 116, 116, 6); fill(c, "#0b0b12"); line(c, "#262834", 1.6); for (let i = 0; i < 4; i++) { c.fillStyle = ["#1f1a21", "#2b1f25", "#35242a", "#1d181f"][i]; c.fillRect(764, 18 + i * 14, 80, 13); }
      for (let i = 0; i < 5; i++) { c.fillStyle = "#05060a"; c.fillRect(612 + i * 21, 14, 8, 44); c.fillStyle = i ? "#22262f" : "#3b6450"; c.fillRect(612 + i * 21, 44 - ((i * 13) % 26), 8, 6); } }
    else { box(c, 588, 64, 299, 62, 6); fill(c, down(c, 64, 126, "#0f1018", "#171822")); line(c, "#262834", 1.4); }
    box(c, 618, 80, 108, 30, 4); fill(c, "#07080e"); line(c, "#2a2c38", 1.4); bolts(c, T, [606, 116], [872, 116]);
  };
  const dialsPlate = (c, T, narrow) => {
    c.beginPath(); c.moveTo(440, narrow ? 408 : 812); c.lineTo(440, 290); c.quadraticCurveTo(442, 206, 526, 205); c.lineTo(766, 205); c.lineTo(766, 274); c.arc(750, 443, 169, -1.476, -2.88, true); c.lineTo(narrow ? 586 : 612, narrow ? 408 : 402); c.lineTo(narrow ? 586 : 612, narrow ? 408 : 812); c.closePath();
    fill(c, down(c, 205, 420, "#20202c", "#171721", "#12121b")); line(c, "#05050a", 2); c.save(); c.globalAlpha = .7; c.beginPath(); c.moveTo(441.5, 330); c.lineTo(441.5, 290); c.quadraticCurveTo(444, 208, 526, 206.5); c.lineTo(764, 206.5); line(c, across(c, 440, 766, "#2b2d3a", "#40434f", T.rim), 1.3); c.restore();
    /* struts between the plate and the round glass */
    for (const a of [-2.5, -1.98, -1.72]) rod(c, [[750 + 166 * Math.cos(a), 443 + 166 * Math.sin(a)], [750 + 128 * Math.cos(a + .06), 443 + 128 * Math.sin(a + .06)]], 4, "#8b5a4c", "#2c1a1e");
    /* raised fields around the instruments */
    const field = (pts, r) => { c.beginPath(); const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], z = pts[(i + n - 1) % n]; if (!i) c.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); c.arcTo(...a, ...b, r); } c.closePath(); fill(c, down(c, 220, 400, "#1c1c27", "#13131c")); line(c, "#06060b", 1.8); c.save(); c.translate(-.7, -.7); c.globalAlpha = .55; line(c, "#3c3e4c", .8); c.restore(); };
    field([[480, 233], [500, 233], [500, 238], [537, 238], [537, 284], [497, 284], [497, 321], [467, 321], [467, 251], [480, 251]], 4); field([[575, 231], [600, 231], [600, 239], [634, 239], [634, 228], [682, 228], [682, 268], [660, 274], [650, 292], [630, 305], [544, 305], [544, 262], [575, 250]], 5); field([[486, 325], [560, 325], [560, 338], [576, 350], [576, 392], [560, 397], [454, 402], [448, 388], [448, 356], [470, 340], [486, 338]], 7);
    box(c, 471, 254, 23, 64, 3); fill(c, "#0a0a10"); line(c, "#30313d", 1.2); for (const [x, y] of [[474, 257], [491, 257], [474, 315], [491, 315]]) bolt(c, x, y, "#8a8c98", 1.2); box(c, 503, 241, 31, 39, 3); fill(c, "#09090f"); line(c, "#30313d", 1.2); box(c, 511, 246, 14, 28, 6); fill(c, "#020206");
    box(c, 547, 247, 79, 56, 3); fill(c, "#0c0c13"); line(c, "#34353f", 1.4); for (const [x, y] of [[551, 251], [622, 251], [551, 299], [622, 299]]) bolt(c, x, y, "#a5a7b2", 1.4); box(c, 637, 232, 42, 33, 3); fill(c, "#0c0b11"); line(c, "#34353f", 1.2);
    box(c, 692, 209, 60, 63, 2); fill(c, "#10121f"); line(c, "#05060b", 1.6); box(c, 503, 327, 27, 12, 2); fill(c, "#07070c"); line(c, "#4a4650", 1); bolts(c, T, [527, 214], [756, 214], [446, 337], [584, 395], [449, 402]);
    /* the bright rim that runs around the scope */
    c.save(); c.lineCap = "butt"; c.beginPath(); c.moveTo(628, 304); c.quadraticCurveTo(642, 288, 652, 286); c.lineTo(680, 270); line(c, "#4d7b84", 1.4); c.restore();
  };
  const leftPlate = (c, T, narrow) => {
    if (narrow) plate(c, 424, 406, 186, 402, 5, T, "#14141d", "#0b0b12"); else { c.fillStyle = "#0b0b12"; c.fillRect(441, 404, 170, 408); }
    plate(c, 448, 428, 42, 40, 2, T, "#191923", "#101018"); bolt(c, 453, 433, "#5b5b68", 1.3); led(c, 565, 432, 2.2, [70, 190, 255], false);
    rod(c, [[525, 466], [525, 536]], 4.5, "#87764c", "#2c2417"); box(c, 520, 462, 10, 13, 2); fill(c, "#5f5128"); line(c, "#0a0805", 1);
    rod(c, [[520, 536], [546, 535], [557, 543], [559, 600], [566, 609], [612, 611]], 6); rod(c, [[612, 629], [596, 631], [590, 642], [588, 664]], 6); box(c, 460, 527, 56, 20, 2); fill(c, down(c, 527, 547, "#7a6a35", "#3c3217", "#1c170c")); line(c, "#080603", 1.2);
    box(c, 498, 672, 46, 24, 3); fill(c, down(c, 672, 696, "#4e4424", "#1f1a0e")); line(c, "#080603", 1.2); box(c, 571, 545, 24, 54, 5); fill(c, across(c, 571, 595, "#0d0d14", "#23242f", "#0a0a10")); line(c, "#05050a", 1.4);
    for (const [x, y] of [[482, 598], [533, 751]]) { disc(c, x + 7, y - 2, 58); fill(c, "#141a10"); line(c, "#05050a", 2); disc(c, x, y, 57); fill(c, round(c, x, y, 44, 57, "#0b0b10", "#1d1e22", "#0a0b0e")); line(c, "#05050a", 1.5); c.beginPath(); c.arc(x + 7, y - 2, 57, -1, .9); line(c, "#4d5a30", 1.4); for (let i = 0; i < 8; i++) { const a = -TAU / 4 + i * TAU / 8; bolt(c, x + 54 * Math.cos(a), y + 54 * Math.sin(a), "#6b6e74", 2.2); } }
  };
  const sonarPlate = (c, T) => {
    box(c, 621, 335, 262, 226, 6); fill(c, down(c, 335, 561, "#15151f", "#0f0f17")); line(c, "#04040a", 2); disc(c, 750, 443, 132); fill(c, down(c, 311, 480, "#171822", "#0c0c14")); line(c, "#04040a", 2); c.beginPath(); c.arc(750, 443, 130.5, -2.7, -.5); c.save(); c.globalAlpha = .6; line(c, across(c, 640, 860, "#22242e", T.rim), 1.4); c.restore();
    disc(c, 750, 443, 121); fill(c, down(c, 322, 564, T.rim, "#14182a", "#0a0b12")); disc(c, 750, 445, 118); fill(c, "#080910"); pad(c, 640, 541, 13.5, T); bolts(c, T, [667, 351], [876, 344], [626, 490], [874, 556]);
  };
  const footPlate = (c, T, narrow) => {
    c.fillStyle = down(c, 566, 575, T.rim, "#1c2030"); c.fillRect(610, 565, 276, 3); box(c, 611, 567, 274, narrow ? 92 : 245, 2); fill(c, down(c, 567, 812, "#1b1c28", "#101018", "#0c0c13")); line(c, "#04040a", 1.5); if (!narrow) { c.fillStyle = "#0a0a10"; c.fillRect(611, 652, 274, 2); }
    box(c, 614, 575, 104, 49, 4); fill(c, "#0b0b12"); line(c, across(c, 614, 718, "#2b2d3a", T.rim), 1.5); pad(c, 740, 598, 14, T); box(c, 762, 571, 94, 58, 7); fill(c, "#0a0a10"); line(c, "#363946", 2); box(c, 756, 631, 116, 17, 1.5); fill(c, "#090a08"); line(c, "#24262a", 1.2);
    for (const [x, y, d] of [[870, 580, -1], [870, 617, 1]]) { c.beginPath(); c.moveTo(x - 11, y - d * 6); c.lineTo(x + 11, y - d * 6); c.lineTo(x, y + d * 10); c.closePath(); fill(c, "#07080d"); }
  };
  const mugStill = (c, narrow) => {
    if (narrow) { box(c, 616, 692, 152, 82, 5); fill(c, "#0d0d15"); } box(c, 652, 710, 49, 57, 5); fill(c, across(c, 652, 701, "#1b1b24", "#4c4a53", "#2a2932")); line(c, "#07070c", 1.4); c.beginPath(); c.ellipse(676, 711, 24, 6, 0, 0, TAU); fill(c, "#1c1216"); line(c, "#5c5560", 2.2); c.beginPath(); c.arc(652, 741, 11, 1.7, 4.6); line(c, "#07070c", 7); line(c, "#3c3a44", 4); c.beginPath(); c.moveTo(616, 736); c.quadraticCurveTo(690, 768, 764, 730); line(c, "#05050a", 6); line(c, "#3b3f4e", 3);
  };
  /* a tube: frame, lip, black gap; the glass itself is live */
  const tube = (c, T, [x, y, w, h], b, strong) => {
    box(c, x - b, y - b * .86, w + 2 * b, h + 1.75 * b, b * .8); fill(c, down(c, y - b, y + h + b, strong ? T.top : T.rim, T.low, "#161d28", T.low)); line(c, "#04050a", 2);
    if (strong) { c.save(); c.globalAlpha = .9; c.fillStyle = across(c, x - b, x + w + b, "rgba(0,0,0,.55)", "rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,.5)"); c.fillRect(x - b + 2, y - b * .8, w + 2 * b - 4, b * .7); c.restore(); }
    box(c, x - b * .52, y - b * .4, w + b * 1.04, h + b * .84, b * .7); fill(c, down(c, y, y + h, "#0d1220", "#18202c", "#101722")); line(c, across(c, x, x + w, strong ? T.top : T.rim, T.rim, T.low), 1.2); box(c, x - 4, y - 4, w + 8, h + 8, 14); fill(c, "#030408"); dust(c, x - b, y - b, w + 2 * b, h + 2 * b, .1);
  };
  const GLASS = { mon: [921, 217, 225, 257], menu: [1235, 238, 202, 224], stat: [160, 246, 166, 172] };
  const monPlate = (c, T, narrow) => { c.beginPath(); c.moveTo(884, narrow ? 494 : 592); c.lineTo(884, 200); c.lineTo(900, 181); c.lineTo(1176, 181); c.lineTo(1176, narrow ? 494 : 592); c.closePath(); fill(c, down(c, 181, 592, "#171824", "#11121b", "#0d0d15")); line(c, "#04040a", 2); c.save(); c.globalAlpha = .6; c.beginPath(); c.moveTo(885, 200); c.lineTo(901, 182.5); c.lineTo(1175, 182.5); line(c, T.rim, 1.3); c.restore(); tube(c, T, GLASS.mon, 18, true); bolts(c, T, [899, 196], [1167, 196], [897, 494], [1167, 494]); };
  const underPlate = (c, T, narrow) => {
    if (narrow) plate(c, 898, 500, 278, 90, 4, T, "#14141d", "#0d0d15"); plate(c, 906, 506, 138, 76, 3, T, "#13131c", "#0e0e16"); disc(c, 948, 526, 11); fill(c, "#0a0a10"); c.beginPath(); c.arc(948, 526, 9, 0, Math.PI); fill(c, "#451823"); c.beginPath(); c.arc(948, 526, 9, Math.PI, TAU); fill(c, "#1c1420"); box(c, 935, 547, 67, 33, 3); fill(c, "#0a0a10"); line(c, "#30313c", 1.2); pad(c, 1083, 522, 14.5, T); disc(c, 1025, 571, 7.5); fill(c, "#0a0a10"); line(c, "#3a3b46", 1.2); bolts(c, T, [1058, 562], [1150, 566]);
  };
  const flapPlate = (c, T, narrow) => { c.beginPath(); c.moveTo(906, 760); c.lineTo(906, 612); c.quadraticCurveTo(908, 597, 924, 597); c.lineTo(1142, 597); c.quadraticCurveTo(1158, 597, 1158, 612); c.lineTo(1158, 760); c.closePath(); fill(c, down(c, 597, 660, "#1c1d28", "#0f1018")); line(c, "#04040a", 2); c.save(); c.globalAlpha = .6; c.translate(0, 1.2); line(c, down(c, 597, 625, T.rim, "rgba(0,0,0,0)"), 1.1); c.restore(); for (const x of [974, 1010, 1056, 1092]) { c.fillStyle = "#05050a"; c.fillRect(x, 595, 7, 7); } box(c, 922, 610, 217, 19, 3); fill(c, "#060508"); line(c, "#3d3620", 1.2); };
  const menuPlate = (c, T, narrow) => {
    if (!narrow) { box(c, 1190, 200, 330, 330, 4); fill(c, across(c, 1190, 1520, "#101119", "#0a0a10")); line(c, "#04040a", 2); c.fillStyle = T.rim; c.globalAlpha = .4; c.fillRect(1192, 200, 260, 1.4); c.globalAlpha = 1; c.beginPath(); c.moveTo(1190, 470); c.lineTo(1492, 470); c.lineTo(1492, 530); c.lineTo(1190, 530); c.closePath(); fill(c, down(c, 470, 530, "#0d0e16", "#1a1c27")); pad(c, 1237, 496, 12, T); plate(c, 1206, 541, 252, 64, 6, T, "#13141d", "#0b0b12"); for (const y of [548, 558]) { box(c, 1224, y, 98, 4, 1); fill(c, "#05050a"); } for (const x of [1232, 1270, 1306]) { disc(c, x, 590, 10); fill(c, "#0a0a10"); line(c, "#3a3c48", 1.2); tick(c, x, 588, false, T); } disc(c, 1413, 583, 29); fill(c, round(c, 1413, 583, 22, 29, "#0b0b10", "#23252d")); line(c, "#05050a", 1.5); disc(c, 1413, 583, 21); fill(c, round(c, 1406, 574, 2, 22, "#7a8ea2", "#3b4654")); c.beginPath(); c.moveTo(1400, 576); c.lineTo(1426, 588); line(c, "#0c0f16", 2); c.save(); c.beginPath(); c.ellipse(1350, 606, 140, 62, 0, 0, Math.PI); fill(c, "#0b0b11"); c.restore(); }
    else plate(c, 1188, 178, 266, 306, 5, T, "#12131c", "#0b0b12"); tube(c, T, GLASS.menu, 11, false);
    box(c, 1204, 180, 76, 33, 4); fill(c, "#0c0d15"); line(c, T.rim, 1.2); for (const [x, y, d] of [[1206, 274, -1], [1206, 382, 1]]) { c.beginPath(); c.moveTo(x - 11, y - d * 7); c.lineTo(x + 11, y - d * 7); c.lineTo(x, y + d * 9); c.closePath(); fill(c, "#06070c"); }
  };
  const statPlate = (c, T, narrow) => { box(c, 122, 206, narrow ? 272 : 312, 274, 4); fill(c, across(c, 122, 434, "#0b0b12", "#11121b")); line(c, "#04040a", 2); tube(c, T, GLASS.stat, 12, false); pad(c, 312, 451, 9, T); for (const [x, d] of [[223, -1], [265, 1]]) { c.beginPath(); c.moveTo(x - d * 6, 442); c.lineTo(x - d * 6, 464); c.lineTo(x + d * 9, 453); c.closePath(); fill(c, "#06070c"); } };
  const wheelStill = (c, narrow) => { if (narrow) { box(c, 786, 646, 100, 154, 5); fill(c, "#0d0d15"); } };

  const still = (c, G, narrow, at) => {
    const m = mood(G), T = LIGHTS[m], light = G.light, part = (name, draw) => { c.save(); at(c, name); draw(); c.restore(); };
    if (!narrow) part("wall", () => { wall(c, T, light, m); cage(c, m, T, m === "off" ? 0 : 9); });
    part("over", () => overhead(c, T, narrow)); part("stat", () => statPlate(c, T, narrow)); part("menu", () => menuPlate(c, T, narrow)); part("mon", () => monPlate(c, T, narrow)); part("under", () => underPlate(c, T, narrow)); part("flap", () => flapPlate(c, T, narrow)); part("dials", () => dialsPlate(c, T, narrow)); part("left", () => leftPlate(c, T, narrow)); part("sonar", () => sonarPlate(c, T)); part("foot", () => footPlate(c, T, narrow)); part("wheel", () => wheelStill(c, narrow)); part("mug", () => mugStill(c, narrow));
    if (!narrow) part("wall", () => {
      if (T.wash) { const [a, b, d] = T.wash; glow(c, 1080, 90, 560, T.wash, m === "blue" ? .09 : .06); glow(c, 1035, 192, 190, [a, b, d], .2); glow(c, 760, 560, 330, T.wash, .035); }
      c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = round(c, 350, 0, 40, 760, light ? "rgba(150,132,128,.34)" : m === "off" ? "rgba(92,84,96,.12)" : "rgba(60,56,70,.04)", light ? "rgba(120,104,104,.13)" : m === "off" ? "rgba(70,64,76,.06)" : "rgba(40,38,50,.02)", "rgba(60,50,60,0)"); c.fillRect(0, 0, 1568, 882); c.restore();
      if (m !== "off" && !light) { c.fillStyle = "rgba(5,5,13,.2)"; c.fillRect(0, 0, 1568, 882); } c.fillStyle = round(c, 800, 420, 420, 960, "rgba(3,3,8,0)", "rgba(3,3,8,.3)", "rgba(3,3,8,.8)"); c.fillRect(0, 0, 1568, 882); dust(c, 0, 0, 1568, 882, .13);
    });
  };

  /* ---- instruments ---- */
  const BIG = (v) => (-66 + 132 * Math.max(0, Math.min(1, v))) * Math.PI / 180;
  const hand = (c, x, y, a, n, w, ink, tail = 0) => { c.beginPath(); c.moveTo(x - Math.sin(a) * tail, y + Math.cos(a) * tail); c.lineTo(x + Math.sin(a) * n, y - Math.cos(a) * n); c.lineCap = "round"; line(c, ink, w); };
  const bigDial = (c, x, y, v, next, sign, on) => {
    disc(c, x, y, 48.5); fill(c, on ? round(c, x - 6, y - 8, 6, 52, "#f2eed0", "#dcd9b8", "#a9a88c") : round(c, x - 6, y - 8, 6, 52, "#8f8d80", "#6d6b62", "#45443f")); c.save(); c.beginPath(); c.arc(x, y, 45, -TAU / 4 + (sign === "drop" ? BIG(0) : BIG(.8)), -TAU / 4 + (sign === "drop" ? BIG(.15) : BIG(1))); c.arc(x, y, 29, -TAU / 4 + (sign === "drop" ? BIG(.15) : BIG(1)), -TAU / 4 + (sign === "drop" ? BIG(0) : BIG(.8)), true); c.closePath(); c.globalAlpha = .62; fill(c, "#b5463c"); c.restore();
    c.beginPath(); c.arc(x, y, 29, -TAU / 4 + BIG(0), -TAU / 4 + BIG(1)); for (let i = 0; i <= 6; i++) { const a = BIG(i / 6); c.moveTo(x + 29 * Math.sin(a), y - 29 * Math.cos(a)); c.lineTo(x + 45 * Math.sin(a), y - 45 * Math.cos(a)); } line(c, "#3d3b33", .9); c.fillStyle = "#33322c"; for (const d of [-37, 37]) { disc(c, x + d, y, 2.7); c.fill(); }
    c.beginPath(); if (sign === "drop") { c.moveTo(x, y + 13); c.bezierCurveTo(x + 9, y + 23, x + 7, y + 30, x, y + 30); c.bezierCurveTo(x - 7, y + 30, x - 9, y + 23, x, y + 13); } else { c.moveTo(x + 1, y + 12); c.bezierCurveTo(x + 2, y + 19, x + 10, y + 21, x + 6, y + 29); c.bezierCurveTo(x + 4, y + 32, x - 5, y + 32, x - 6, y + 28); c.bezierCurveTo(x - 8, y + 23, x - 3, y + 21, x - 3, y + 17); c.bezierCurveTo(x - 1, y + 20, x + 1, y + 17, x + 1, y + 12); } line(c, "#6b685a", 1.3); c.fillStyle = "#716e60"; c.font = "4.6px Georgia, 'Times New Roman', serif"; c.textAlign = "center"; c.fillText("Marrow & Teal, Kettlewick", x, y + 39.5);
    if (next !== null) hand(c, x, y, BIG(next), 43, 1.1, "#24232a", 8); hand(c, x, y, BIG(v), 41, 2.6, "#0c0c10", 10); disc(c, x, y, 8); fill(c, "#0c0c10"); disc(c, x - 2, y - 2, 2); fill(c, "#3a3a42"); if (on) glow(c, x, y, 74, [210, 205, 150], .1);
  };
  const gauge = (c, x, y, r, a, on, band) => { disc(c, x, y, r + 3); fill(c, "#0a0a10"); line(c, "#3a3b46", 1.1); disc(c, x, y, r); fill(c, on ? round(c, x - r * .3, y - r * .4, 1, r * 1.1, "#cfcdc6", "#a29f9c", "#66636b") : round(c, x - r * .3, y - r * .4, 1, r * 1.1, "#7d7a7c", "#5d5a60", "#37353d")); c.save(); disc(c, x, y, r); c.clip(); c.beginPath(); c.moveTo(x - r, y + r); c.quadraticCurveTo(x - r * .4, y + r * .25, x, y + r * .2); c.quadraticCurveTo(x + r * .4, y + r * .25, x + r, y + r); fill(c, "rgba(30,28,38,.62)"); c.restore(); c.beginPath(); for (let i = 0; i <= 10; i++) { const t = (-120 + i * 24) * Math.PI / 180; c.moveTo(x + r * .78 * Math.sin(t), y - r * .78 * Math.cos(t)); c.lineTo(x + r * .93 * Math.sin(t), y - r * .93 * Math.cos(t)); } line(c, "#1d1b25", .9); if (band) { c.beginPath(); c.arc(x, y, r * .7, -2.9, .1); line(c, "#3c4360", 2.4); } hand(c, x, y, a, r * .74, r * .1, "#17151d", r * .24); disc(c, x, y, r * .15); fill(c, "#17151d"); };
  const meter = (c, x, y, w, h, v, on, flip) => { const a = on ? "#c98784" : "#57393d", b = on ? "#e8dcc4" : "#6e655c"; box(c, x, y, w, h, 2); fill(c, flip ? across(c, x, x + w, b, b, a, a) : across(c, x, x + w, a, a, b, b)); c.fillStyle = on ? "#b9a268" : "#5d5340"; c.fillRect(x + w * .42, y, w * .13, h); c.beginPath(); for (let i = 1; i < 7; i++) { c.moveTo(x + w * i / 7, y + 1); c.lineTo(x + w * i / 7, y + h * (i & 1 ? .32 : .2)); } line(c, "#2a2126", 1); hand(c, x + w * .5, y + h * .94, (-52 + 104 * v) * Math.PI / 180, h * .8, 1.1, "#18141a"); c.beginPath(); c.moveTo(x, y + h); c.quadraticCurveTo(x + w * .5, y + h * .62, x + w, y + h); fill(c, "#15131a"); if (on) glow(c, x + w * .6, y + h * .5, w * .8, [235, 200, 170], .12); };
  const dymo = (c, id, x, y) => { const s = WORDS.LABEL[id], w = s.length * 6 + 7; c.save(); c.translate(x, y); c.rotate(((id.charCodeAt(1) % 5) - 2) * .009); c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(1, 1.4, w, 12); c.fillStyle = down(c, 0, 12, "#254a86", "#1b3767"); c.fillRect(0, 0, w, 12); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(0, 0, w, 1); TYPE.write(c, s, 4.4, 2.7, 1.1, 6, "#f3f6ff", 1); c.restore(); };
  const LABELS = { cell: ["dials", 498, 220], spark: ["dials", 443, 323], scope: ["sonar", 656, 547], knock: ["sonar", 846, 486], look: ["sonar", 819, 556], oil: ["left", 470, 531], stride: ["left", 566, 405], vent: ["left", 484, 678], wheel: ["wheel", 820, 789], listen: ["foot", 771, 650], light: ["under", 1066, 541], hook: ["flap", 1046, 633] };

  /* ---- the round glass ---- */
  const CX = 750, CY = 443, R = 107, PACE = R / 4.2;
  let chart = null, key = "", dots = null;
  const track = (c, pts, at, s) => { c.beginPath(); c.moveTo(at[0] * s, at[1] * s); for (const p of pts) c.lineTo(p[0] * s, p[1] * s); c.closePath(); };
  const memory = (G, s) => { /* what was seen before, kept as a picture of the lake bed */
    const last = G.sweeps[G.sweeps.length - 1], k = `${G.night}/${last ? last.t : 0}/${G.sweeps.length}/${s}/${G.lamps.filter((l) => l.lit).length}`; if (k === key && chart) return chart; key = k; chart ||= document.createElement("canvas"); const w = Math.ceil(13.4 * s), h = Math.ceil(16 * s); if (chart.width !== w || chart.height !== h) { chart.width = w; chart.height = h; } const c = chart.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.translate(s * .6, s * 1.6);
    const n = G.sweeps.length; for (let i = 0; i < n - 1; i++) { track(c, G.sweeps[i].edge, L.xy(...G.sweeps[i].at), s); fill(c, i < n - 4 ? "#1d4f6b" : "#267389"); }
    c.scale(s, s); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(14,36,60,.62)"; c.fill(dotted()); c.globalCompositeOperation = "source-over"; return chart;
  };
  const dotted = () => { if (dots) return dots; dots = new Path2D(); for (let y = -1.4, j = 0; y < 14; y += .36, j++) for (let x = -.4 + (j & 1 ? .24 : 0); x < 12.6; x += .48) dots.rect(x - .042, y - .042, .084, .084); return dots; };
  const spin = (G, calm) => { if (!G.turned) return G.way * 60; const p = calm ? 1 : Math.min(1, (G.t - G.turned.t) / .2); return (G.turned.from + G.turned.d * Math.floor(p * 3 + .001) / 3) * 60; };
  const stand = (G, calm) => { const to = L.xy(...G.at); if (!G.moved || calm) return to; const p = Math.floor(Math.min(1, (G.t - G.moved.t) / .25) * 3 + .001) / 3, a = L.xy(...G.moved.from); return [a[0] + (to[0] - a[0]) * p, a[1] + (to[1] - a[1]) * p]; };
  /* a place on the lake bed as a place on the panel; outside the glass it is held at its rim */
  const spot = (G, at, calm, hold = R - 9) => { const [x, y] = stand(G, calm), [u, v] = L.xy(...at), a = -spin(G, calm) * Math.PI / 180, dx = (u - x) * PACE, dy = (v - y) * PACE, X = dx * Math.cos(a) - dy * Math.sin(a), Y = dx * Math.sin(a) + dy * Math.cos(a), d = Math.hypot(X, Y), k = d > hold ? hold / d : 1; return [CX + X * k, CY + Y * k, d > hold]; };
  const lampSign = (c, x, y, lit, out) => { c.save(); c.translate(x, y); c.lineCap = "square"; const ink = lit ? "#ffd98a" : "#e6f59a"; if (lit) glow(c, 0, -3, 20, [255, 190, 90], .6); c.beginPath(); c.moveTo(0, 7); c.lineTo(0, 0); c.moveTo(-3.4, 7); c.lineTo(3.4, 7); c.rect(-3.2, -7, 6.4, 6.6); c.moveTo(-1.6, -9.4); c.lineTo(1.6, -9.4); if (lit) { c.moveTo(-7, -4); c.lineTo(-5.4, -4); c.moveTo(5.4, -4); c.lineTo(7, -4); } line(c, ink, 1.35); if (lit) { c.fillStyle = "#fff3c8"; c.fillRect(-1.6, -5.4, 3.2, 3.4); } if (out) { c.globalAlpha = .7; } c.restore(); };
  const eelSign = (c, x, y, awake, t) => { c.save(); c.translate(x, y); c.beginPath(); if (awake) { const k = Math.sin(t * 4) * 1.2; c.moveTo(-8, 3); c.bezierCurveTo(-4, -6 + k, 0, 8 - k, 4, 0); c.quadraticCurveTo(6, -4, 8, -2); } else { c.arc(0, 0, 6, .4, 5.6); c.moveTo(3, 1); c.arc(0, .6, 3, 0, 4); } c.lineCap = "round"; line(c, "#c880f0", 1.7); disc(c, awake ? 8 : 4.8, awake ? -2.4 : -3.8, 1.1); fill(c, "#f4dcff"); c.restore(); };
  const sonar = (c, G, V) => {
    const calm = V.calm, on = W.sees(G) && G.t - G.seen > 0; c.save(); disc(c, CX, CY, R + 2); fill(c, "#05070c"); disc(c, CX, CY, R + 1.5); c.clip();
    if (!on) { c.fillStyle = round(c, CX - 40, CY - 60, 4, 190, "#141722", "#090a11", "#05060a"); c.fillRect(CX - 115, CY - 115, 230, 230); c.restore(); shine(c); return; }
    c.fillStyle = round(c, CX, CY, 10, R + 4, "#14283c", "#122236", "#0e1826"); c.fillRect(CX - 115, CY - 115, 230, 230);
    const s = Math.max(8, Math.round(PACE * V.grain)), map = memory(G, s), [x, y] = stand(G, calm), n = G.sweeps[G.sweeps.length - 1];
    c.save(); c.translate(CX, CY); c.rotate(-spin(G, calm) * Math.PI / 180); c.scale(PACE, PACE); c.translate(-x, -y); c.drawImage(map, -.6, -1.6, map.width / s, map.height / s);
    if (n) { /* a narrow beam first, then the sector opens */
      const p = calm ? 1 : Math.max(0, Math.min(1, (G.t - n.t - .1) / .7)), a = L.xy(...n.at), to = n.from + Math.max(4, (n.to - n.from) * p), fan = (u, v) => { const o = []; for (let i = 0; i <= 24; i++) { const t = (u + (v - u) * i / 24) * Math.PI / 180; o.push([a[0] + 5 * Math.sin(t), a[1] - 5 * Math.cos(t)]); } track(c, o, a, 1); };
      c.save(); if (p < 1) { fan(n.from, to); c.clip(); } track(c, n.edge, a, 1);
      const g = c.createRadialGradient(...a, 0, ...a, W.SIGHT), old = G.t - n.t; g.addColorStop(0, "#a8fff6"); g.addColorStop(.12, "#4fe6e2"); g.addColorStop(.55, "#33bcc6"); g.addColorStop(1, "#2a9fb1"); c.fillStyle = g; if (old > 0) { c.fill(); c.save(); c.clip(); c.fillStyle = "rgba(10,52,74,.86)"; c.fill(dotted()); c.restore(); track(c, n.edge, a, 1); } if (p < 1 && old > 0) { c.save(); c.clip(); fan(to - 7, to); fill(c, "#8ffcf4"); c.restore(); }
      c.restore();
    }
    for (const l of G.lamps) if (l.lit) glow(c, ...L.xy(...l.at), 1.8, [255, 180, 80], .5); c.restore();
    /* the lines on the glass */
    c.beginPath(); c.moveTo(CX - R, CY); c.lineTo(CX + R, CY); c.moveTo(CX, CY - R); c.lineTo(CX, CY + R); line(c, "rgba(208,240,248,.62)", .9); disc(c, CX, CY, R * .4625); line(c, "rgba(208,240,248,.66)", .9); disc(c, CX, CY, R * .9375); line(c, "rgba(208,240,248,.6)", .9);
    const pick = G.lamps[G.pick]; if (!pick.lit && G.t - G.seen > .9) { const [u, v] = spot(G, pick.at, calm), d = Math.hypot(u - CX, v - CY); if (d > 12) { c.beginPath(); c.moveTo(CX + (u - CX) * 9 / d, CY + (v - CY) * 9 / d); c.lineTo(u - (u - CX) * 10 / d, v - (v - CY) * 10 / d); line(c, "#dcec6a", 1.4); } }
    if (G.t - G.seen > .5) for (const l of G.lamps) { const [u, v, out] = spot(G, l.at, calm); c.globalAlpha = l === pick || l.lit ? 1 : .6; lampSign(c, u, v, l.lit, out); c.globalAlpha = 1; }
    if (G.eel.awake || G.seenEel || G.woken > 0) { const e = G.eel.awake && G.moved ? G.eel.at : G.eel.at, [u, v] = spot(G, e, calm); if (Math.hypot(u - CX, v - CY) > 3) eelSign(c, u, v, G.eel.awake, calm ? 0 : G.t); }
    const P = G.ping; if (P) { const t = G.t - P.t, [u, v] = spot(G, P.at, calm); c.lineWidth = 1.7; if (P.kind === "out") { if (t < .6 && !calm) { disc(c, CX, CY, 6 + t / .6 * R); line(c, `rgba(226,244,140,${1 - t / .6})`, 1.8); } } else { const p = calm ? 1 : Math.min(1, t / .35), r = R * 1.05 + (11 - R * 1.05) * p; if (t < 1.2) { disc(c, CX + (u - CX) * p, CY + (v - CY) * p, r); line(c, `rgba(226,244,140,${t < .8 ? .95 : Math.max(0, (1.2 - t) / .4)})`, 1.8); } } }
    if (W.lampHere(G) && !W.lampHere(G).lit) { disc(c, CX, CY, R * .27); line(c, "#ffb04a", 2.6); glow(c, CX, CY, R * .4, [255, 150, 40], .18); }
    if (G.passing && !G.end) { const p = (G.t - G.ferry) / W.FERRY, u = CX - 70 + 140 * p, v = CY - 150 + 300 * p; c.save(); c.translate(u, v); c.rotate(2.7); c.beginPath(); c.moveTo(0, -58); c.bezierCurveTo(24, -34, 24, 30, 15, 54); c.lineTo(-15, 54); c.bezierCurveTo(-24, 30, -24, -34, 0, -58); fill(c, "rgba(12,24,40,.82)"); line(c, "#f2e2b4", 1.8); c.fillStyle = "#ffe08a"; for (let i = 0; i < 8; i++) for (const d of [-12, 9]) c.fillRect(d, -28 + i * 9, 3.4, 4.4); c.restore(); glow(c, u, v, 90, [255, 200, 110], .3); }
    /* the machine, and where she looks */
    c.beginPath(); c.moveTo(CX, CY); c.lineTo(CX, CY - 13); c.moveTo(CX - 3.4, CY - 13); c.lineTo(CX + 3.4, CY - 13); line(c, "#f4ffff", 1.2); glow(c, CX, CY, 24, [140, 255, 250], .7); disc(c, CX, CY, 3.6); fill(c, "#fff");
    c.fillStyle = "rgba(4,14,26,.16)"; for (let i = CY - R; i < CY + R; i += 2.6) c.fillRect(CX - R, i, 2 * R, 1); c.restore();
    disc(c, CX, CY, R); line(c, "#c4f4fa", 1.1); disc(c, CX, CY, R + 3.4); c.setLineDash([2.2, 1.2]); line(c, "rgba(150,226,244,.8)", .9); c.setLineDash([]); shine(c);
  };
  const shine = (c) => { c.save(); c.translate(CX - 62, CY - 60); c.rotate(-.86); c.scale(1, .17); c.fillStyle = round(c, 0, 0, 0, 23, "rgba(240,236,240,.62)", "rgba(200,206,226,.2)", "rgba(200,206,226,0)"); c.fillRect(-24, -24, 48, 48); c.restore(); };

  /* ---- the square glasses ---- */
  const KIND = [["#8ff0b4", "#8fdcf6"], ["#e9b493", "#dcae9c"], ["#9c86ff", "#7a78f0"]];
  const ink = (c, y, h, kind) => down(c, y, y + h, ...KIND[kind]);
  const glass = (c, g, on, draw) => { const [x, y, w, h] = g; c.save(); box(c, x, y, w, h, 13); c.clip(); c.fillStyle = on ? down(c, y, y + h, "#20333f", "#203146", "#1a2939") : down(c, y, y + h, "#0a0b12", "#0d0f18", "#07080d"); c.fillRect(x, y, w, h); if (on) { draw(x, y, w, h); c.fillStyle = "rgba(6,14,26,.15)"; for (let i = y; i < y + h; i += 2.5) c.fillRect(x, i, w, .9); } c.fillStyle = round(c, x + w / 2, y + h / 2, Math.min(w, h) * .38, Math.max(w, h) * .72, "rgba(0,0,0,0)", on ? "rgba(2,6,14,.12)" : "rgba(0,0,0,.2)", "rgba(1,3,8,.62)"); c.fillRect(x, y, w, h); c.restore(); c.save(); c.beginPath(); c.moveTo(x + w - 9, y + h - 9); c.quadraticCurveTo(x + w * .72, y + h - 3.4, x + w * .5, y + h - 4); line(c, "rgba(190,220,240,.16)", 1.6); c.restore(); };
  const says = (c, s, x, y, kind, u = 1.36, step = 8.05, soft = true) => { if (soft) { c.globalAlpha = .13; TYPE.write(c, s, x, y, u, step, KIND[kind][1], 2.4); c.globalAlpha = 1; } TYPE.write(c, s, x, y, u, step, ink(c, y, u * 7, kind), .78); };
  const hum = (h, x) => { const q = Math.max(0, Math.min(3, x * 4 - .5)), i = Math.min(2, Math.floor(q)), t = (1 - Math.cos((q - i) * Math.PI)) / 2; return h[i] + (h[i + 1] - h[i]) * t - 1; };
  const wave = (c, x, y, w, h, heights, t, ripple, tint, thick) => { c.beginPath(); for (let i = 0; i <= 64; i++) { const p = i / 64, v = heights ? hum(heights, p) : 0; c.lineTo(x + w * p, y - v * h - Math.sin(p * 58 + t * 7) * ripple); } c.lineJoin = "round"; c.lineCap = "butt"; line(c, tint, thick); };
  const board = (c, x, y, w, h, tall) => { /* the fine grid with a clear field, and a box with a double frame */
    c.beginPath(); const s = w / 27.7, X = x + s * 1.05, Y = y + s * .95, a = .142, b = .884, top = .233, low = tall ? .8 : .705; for (let i = 0; i <= 26; i++) { const u = X + i * s, in0 = u > x + w * a + 2 && u < x + w * b - 2; if (in0) { c.moveTo(u, Y); c.lineTo(u, y + h * top); c.moveTo(u, y + h * low); c.lineTo(u, y + h - s); } else { c.moveTo(u, Y); c.lineTo(u, y + h - s); } }
    for (let v = Y + s * .4; v < y + h - s; v += s) { if (v > y + h * top + 2 && v < y + h * low - 2) { c.moveTo(X, v); c.lineTo(x + w * a, v); c.moveTo(x + w * b, v); c.lineTo(X + 26 * s, v); } else { c.moveTo(X, v); c.lineTo(X + 26 * s, v); } } line(c, "rgba(74,126,150,.62)", .9);
    c.beginPath(); for (const u of [x + w * a, x + w * b]) for (const v of [y + h * top, y + h * low]) { c.moveTo(u - 3, v - 3); c.lineTo(u + 3, v + 3); c.moveTo(u + 3, v - 3); c.lineTo(u - 3, v + 3); } line(c, "#7fb0c0", 1);
    const [bx, by, bw, bh] = [x + w * .19, y + h * .27, w * .658, h * (tall ? .5 : .397)]; c.fillStyle = "#22344e"; c.fillRect(bx, by, bw, bh); c.strokeStyle = "#5f9fb8"; c.lineWidth = 1.5; c.strokeRect(bx, by, bw, bh); c.strokeStyle = "#37617f"; c.lineWidth = 1.6; c.strokeRect(bx + 4, by + 4, bw - 8, bh - 8); c.beginPath(); c.moveTo(bx, by + .4); c.lineTo(bx + bw, by + .4); c.lineTo(bx + bw, by + bh); line(c, "#8fd6de", 2.2); c.beginPath(); c.moveTo(bx + 8, by + 9); c.lineTo(bx + 8, by + bh - 9); c.lineTo(bx + bw - 9, by + bh - 9); line(c, "#a6eef0", 2.2);
    /* its corner: a bar with three notches */
    c.fillStyle = "#74bfd2"; c.fillRect(bx + bw - 30, by, 30, 8); c.fillRect(bx + bw - 8, by, 8, 34); c.fillStyle = "#22344e"; for (const d of [6, 13, 20]) c.fillRect(bx + bw - 30 + d, by + 2.4, 2.4, 5.6); c.fillRect(bx + bw - 6, by + 22, 6, 2.2); return [bx + 9, by + 9, bw - 18, bh - 18];
  };
  const middle = (c, s, x, y, u, step) => { const w = s.length * step - (step - 4 * u); TYPE.write(c, s, x - w / 2, y, u, step, "rgba(150,230,240,.13)", 2.2); TYPE.write(c, s, x - w / 2, y, u, step, down(c, y, y + 6 * u, "#c2ffe0", "#9ceef0"), .74); };
  const MAX = 25, ROWS = 19;
  const monitor = (c, G, V) => {
    const s = since(G), on = s > .9; glass(c, GLASS.mon, on, (x, y, w, h) => {
      if (s < 1.35 && !V.calm) { const p = Math.min(1, (s - .9) / .35); for (const d of [-1, 1]) { const v = y + h / 2 + d * p * (h / 2 - 16); c.beginPath(); c.moveTo(x + 8, v); c.quadraticCurveTo(x + w / 2, v + d * 2.5, x + w - 8, v); line(c, "#5fdce6", 3); glow(c, x + w / 2, v, 90, [70, 220, 240], .16); } return; }
      if (G.hot) { const [bx, by, bw, bh] = board(c, x, y, w, h); middle(c, "TOO WARM", bx + bw / 2, by + bh * .3, 1.5, 9.6); middle(c, "LET HER BREATHE", bx + bw / 2, by + bh * .56, 1.36, 8.3); return; }
      if (G.hook) { const [bx, by, bw, bh] = board(c, x, y, w, h, true); middle(c, `${G.hook.name} lamp`, bx + bw / 2, by + 8, 1.36, 8.2); c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip(); c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(bx + bw * i / 4, by + 26); c.lineTo(bx + bw * i / 4, by + bh - 6); } line(c, "rgba(95,159,184,.4)", .8); const t = V.calm ? 0 : G.t, v = by + bh * .6; wave(c, bx + 3, v, bw - 6, 25, G.hook.wave, t, 1.6, "#f0dca0", 3.4); wave(c, bx + 3, v, bw - 6, 25, G.levers, t, 1.6, "#3df0f3", 1.7); c.restore(); middle(c, "HERS  AND  YOURS", x + w / 2, y + h * .845, 1.3, 8); return; }
      if (G.end) { const [bx, by, bw, bh] = board(c, x, y, w, h); middle(c, "FERRY THROUGH", bx + bw / 2, by + bh * .26, 1.4, 9); middle(c, "GOOD NIGHT", bx + bw / 2, by + bh * .56, 1.4, 9); return; }
      let top = y + 15, rows = ROWS; const X = x + 14;
      if (mood(G) === "amber") { c.beginPath(); for (const v of [top, top + 27]) for (let i = 0; i < 29; i++) { c.moveTo(X + i * 6.9, v + 5); c.lineTo(X + i * 6.9 + 4, v); } line(c, "#d9b3a6", 1.1); says(c, "Battery is nearly empty", X, top + 10, 1); top += 40; rows -= 3; }
      const lines = V.log.slice(-rows); lines.forEach((l, i) => { const p = V.calm ? 1 : Math.min(1, (G.t - l.t) / .15); if (p > 0) says(c, l.text.slice(0, Math.ceil(l.text.length * p)), X, top + i * 12.3, l.kind); });
    }); if (on && !V.flat) glow(c, 1033, 345, 210, [60, 110, 150], .1);
  };
  const rule = (c, x, y, w, title) => { c.beginPath(); if (title) { const t = title.length * 7.4 + 14; c.moveTo(x, y); c.lineTo(x + 8, y); c.moveTo(x + t + 8, y); } else c.moveTo(x, y); c.lineTo(x + w, y); c.lineCap = "butt"; line(c, "#a5e6f2", 2.1); if (title) says(c, title, x + 15, y - 4.6, 0, 1.25, 7.4); };
  const menu = (c, G, V) => {
    const on = since(G) > 2; glass(c, GLASS.menu, on, (x, y, w, h) => {
      const X = x + 11, B = w - 22, put = (s, i, kind = 0) => says(c, s, X, y + 28 + i * 13, kind, 1.25, 7.4); if (G.hot) { rule(c, X, y + 17, B, "alert"); put("too warm. legs locked.", 0, 1); rule(c, X, y + 48, B); put(">breathe out", 3); return; }
      const M = WORDS.MENU; if (V.menu.page) { const [t, lines] = WORDS.PAGE[V.menu.page](G); rule(c, X, y + 17, B, t); lines.forEach((l, i) => put(l, i)); says(c, ">back", X, y + h - 26, 0, 1.25, 7.4); return; }
      rule(c, X, y + 17, B, M.title); M.items.forEach(([s], i) => put((V.menu.row === i ? ">" : " ") + s, i)); rule(c, X, y + h - 58, B, "she carries"); says(c, G.eel.awake ? "one eel, awake" : "nobody but you", X, y + h - 46, G.eel.awake ? 2 : 0, 1.25, 7.4); if (G.ferry === null) says(c, `${W.left(G)} dark on the bed`, X, y + h - 33, 0, 1.25, 7.4);
    });
  };
  const status = (c, G, V) => {
    const on = since(G) > 1.7, sign = (n) => (n > 0 ? "+" : n < 0 ? "" : " ") + n; glass(c, GLASS.stat, on, (x, y, w, h) => {
      const X = x + 8, B = w - 16, put = (s, i, kind = 0) => says(c, s, X, y + 24 + i * 11.6, kind, 1.12, 6.8);
      const bar = (title, v) => { c.beginPath(); const t = title.length * 6.8 + 11; c.moveTo(X, v); c.lineTo(X + 6, v); c.moveTo(X + t + 5, v); c.lineTo(X + B, v); line(c, "#a5e6f2", 2); says(c, title, X + 11, v - 4.2, 0, 1.12, 6.8); };
      if (V.status === 0) { bar("next pace", y + 14); put(`steam:  ${sign(-W.STEP)}`, 0); put(`heat:   ${sign(7)}`, 1, G.heat > W.WARM ? 1 : 0); put(`oil:    ${sign(-2)}`, 2, G.oil < 12 ? 1 : 0); put(`power:  ${sign(G.engine ? 1 : 0)}`, 3); bar("now", y + 78); const v = (n) => String(Math.round(n)).padStart(3); for (const [i, s, n, bad] of [[5.6, "steam: ", G.steam, G.steam < W.STEP], [6.6, "heat:  ", G.heat, G.heat > W.WARM], [7.6, "oil:   ", G.oil, G.oil < 12], [8.6, "power: ", G.charge, G.charge <= 2]]) put(s + v(n), i, bad ? 1 : 0); }
      else if (V.status === 1) { bar("lamps", y + 14); G.lamps.forEach((l, i) => { put(`${G.pick === i ? ">" : " "}${l.name}`, i * 2, 0); put(l.lit ? "  burns" : `  ${WORDS.far(L.toward(G.at, l.at).far)} off`, i * 2 + 1, l.lit ? 2 : 0); }); }
      else { bar("walk", y + 14); put(`${G.paces} paces`, 0); put(`facing ${L.WIND[G.way]}`, 1); put(G.engine ? "engine on" : "engine off", 2, G.engine ? 0 : 1); put(`${G.labels.size} labels`, 3); }
    });
  };

  /* ---- everything that moves ---- */
  const swing = (V, id, n = .28) => { const t = V.time - (V.hand[id] ?? -9); return V.calm || t > n ? 0 : Math.sin(Math.PI * t / n); };
  const GRID = { x: [953, 1001, 1053, 1107], y: [744, 703, 662] };
  const live = (c, G, V, narrow, at) => {
    const part = (name, draw) => { c.save(); at(c, name); draw(); c.restore(); }, m = mood(G), T = LIGHTS[m], s = since(G), lit = (t) => s >= t || (s >= 0 && V.calm), shake = (k) => V.tremble && !V.calm && G.engine ? Math.sin(V.time * 31 * k) * .012 : 0, tape = (name) => { for (const id in LABELS) if (LABELS[id][0] === name && G.labels.has(id)) dymo(c, id, LABELS[id][1], LABELS[id][2]); };
    part("over", () => { const n = Math.round(G.charge); for (let i = 0; i < 10; i++) { const x = 623 + i * 10, on = lit(.05) && i < n, warm = i >= 2 && n <= 3; box(c, x, 86, 8, 18, 1); fill(c, on ? (warm ? "#d0587a" : "#50f8f8") : "#141c24"); if (on) glow(c, x + 4, 95, 17, warm ? [210, 80, 120] : [60, 230, 240], .3); } if (!narrow) for (let i = 0; i < 5; i++) if (lit(.1) && i < 2) { c.fillStyle = i ? "#c17af0" : "#79e8b4"; c.fillRect(612 + i * 21, 40, 8, 7); } led(c, 799, 119, 5, [240, 70, 90], lit(.15)); led(c, 717, 121, 4, [190, 220, 255], lit(.2) && G.engine); });
    part("dials", () => {
      led(c, 489, 241, 4.4, [204, 93, 246], lit(.1)); led(c, 585, 241, 4.4, [204, 93, 246], lit(.1) && G.engine); led(c, 643, 283, 5.2, [250, 80, 96], lit(.2) && G.steam > 99);
      { const up = !G.cell, y = up ? 256 : 266; c.beginPath(); c.moveTo(518, 262); c.lineTo(518, up ? 250 : 276); c.lineCap = "round"; line(c, "#020205", 9); line(c, "#4d5262", 5.5); disc(c, 518, up ? 249 : 277, 4.6); fill(c, round(c, 517, (up ? 249 : 277) - 1.5, 0, 5, "#eaf2ff", "#76808f", "#262a34")); if (lit(0)) glow(c, 518, 277, 14, [120, 220, 230], .25); }
      { const on = G.engine, y = 260 + (on ? 0 : 36); box(c, 475, on ? 262 : 292, 15, on ? 50 : 18, 3); const hot = lit(.1); fill(c, on ? "#ff5a66" : hot ? "#8c2a38" : "#3b1d25"); if (on) glow(c, 482, 286, 46, [255, 60, 76], .5); if (!on) { c.fillStyle = hot ? "#c78a3c" : "#33282a"; c.fillRect(475, 286, 15, 2.4); } }
      meter(c, 556, 258, 62, 40, (G.engine ? .3 + .5 * G.steam / 100 : .06) + shake(2) * 2, lit(.1)); { c.save(); box(c, 641, 236, 34, 25, 1); c.clip(); c.fillStyle = lit(.1) ? "#7a5048" : "#3a2828"; c.fillRect(641, 236, 34, 25); c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(644 + i * 5.6, 237); c.lineTo(644 + i * 5.6, 240); } c.moveTo(644, 249); c.lineTo(648, 249); c.moveTo(668, 249); c.lineTo(672, 249); c.moveTo(670, 247); c.lineTo(670, 251); line(c, "#1d1216", 1); hand(c, 658, 257, -.5 + .16 * (G.way % 3) + shake(1), 13, 5, "#170f13"); disc(c, 658, 257, 5); fill(c, "#170f13"); c.restore(); }
      { const l = W.lampHere(G), gold = W.live(G) && l && l.lit, pass = G.passing && !G.end ? Math.sin(Math.PI * Math.min(1, (G.t - G.ferry) / W.FERRY)) : 0; box(c, 702, 217, 40, 51, 2); fill(c, gold ? down(c, 217, 268, "#ffe2a0", "#d9a04c", "#7c5a34") : lit(.4) ? down(c, 217, 268, "#86bcd0", "#6ea4bc", "#4e7e98") : down(c, 217, 268, "#262d3a", "#1b212c")); if (pass) { c.save(); c.globalAlpha = pass; fill(c, "#fff2c8"); c.restore(); } line(c, "#0a0c14", 1.5); c.beginPath(); c.moveTo(702, 250); c.quadraticCurveTo(720, 246, 742, 252); c.lineTo(742, 268); c.lineTo(702, 268); fill(c, "rgba(20,44,64,.3)"); if (l && W.live(G)) { c.beginPath(); c.moveTo(722, 262); c.lineTo(722, 236); c.rect(717, 226, 10, 10); line(c, gold ? "#fffbe6" : "#1c3444", 2); } if (lit(.4)) glow(c, 722, 242, 60, gold || pass ? [255, 200, 110] : [80, 170, 220], .25 + pass * .3); }
      c.fillStyle = "#e6e2dc"; c.fillRect(G.engine ? 517 : 507, 329.4, 9, 7); led(c, 496, 333.5, 2.8, [250, 70, 80], lit(.2) && !G.engine); led(c, 547, 333.5, 2.8, [120, 240, 110], lit(.2) && G.engine);
      const [, y] = L.xy(...G.at); gauge(c, 483, 370, 27, (-100 + 16 * y) * Math.PI / 180 + shake(1), true, true); gauge(c, 548, 368, 19, (40 - 9 * y) * Math.PI / 180, true);
      /* the line of light around the scope is the steam */
      const a0 = -2.88, a1 = -1.476, k = G.steam / 100; c.lineCap = "butt"; c.beginPath(); c.arc(750, 443, 168, a0, a1); c.lineTo(766, 275); line(c, lit(.1) ? "#2e6470" : "#2c323c", 2); if (k > .01) { c.beginPath(); c.arc(750, 443, 168, a0, a0 + (a1 - a0) * k); const enough = G.steam >= W.STEP; line(c, enough ? "rgba(110,236,250,.28)" : "rgba(230,150,110,.25)", 7); line(c, enough ? "#a2f4fb" : "#e6a484", 2.4); } tape("dials");
    });
    part("left", () => {
      led(c, 480, 416, 4.4, [250, 70, 80], lit(.2) && G.hot); disc(c, 467, 447, 11.5); fill(c, "#090a0e"); line(c, "#33353f", 1.2); led(c, 467, 447, 7.6, G.warm || G.hot ? [255, 170, 80] : [111, 203, 118], lit(.2) && G.engine); led(c, 565, 432, 2.2, [90, 200, 255], lit(.2)); led(c, 554, 662, 3.8, [204, 93, 246], lit(.3));
      disc(c, 524, 440, 26); fill(c, round(c, 524, 440, 18, 26, "#241d0c", "#7a6530", "#2e2611")); line(c, "#080603", 1.3); gauge(c, 521, 440, 18, (-120 + 240 * G.steam / 100) * Math.PI / 180 + shake(3), true);
      /* the tall lever */
      { const d = swing(V, "stride", .5) * 34; rod(c, [[584, 575], [583, 466 + d]], 8, "#7e869a", "#2a2d38"); c.beginPath(); c.moveTo(597, 446 + d); c.quadraticCurveTo(598, 466 + d, 590, 480 + d); line(c, "#0a0b12", 5); line(c, lit(.1) ? "#7fa6c8" : "#4b505e", 2.8); disc(c, 591, 480 + d, 4.4); fill(c, "#1b1d26"); line(c, "#7e869a", 1.4); handle(c, 583, 470 + d, 583, 426 + d, 14.5); }
      for (const [id, x, y, v, next, sign] of [["oil", 482, 598, G.oil / 100, Math.max(0, G.oil - 2.4) / 100, "drop"], ["vent", 533, 751, G.heat / 100, Math.min(100, G.heat + 7.2) / 100, "flame"]]) { bigDial(c, x, y, v + shake(1.7), G.engine ? next : null, sign, true); const a = .62 + swing(V, id, .5) * .62, r0 = 62, r1 = 98; rod(c, [[x + 40 * Math.sin(a), y - 40 * Math.cos(a)], [x + r0 * Math.sin(a), y - r0 * Math.cos(a)]], 5, "#8a8f9e", "#1a1b24"); handle(c, x + r0 * Math.sin(a), y - r0 * Math.cos(a), x + (r1 - 5) * Math.sin(a), y - (r1 - 5) * Math.cos(a), 14); } tape("left");
      if (G.vented && G.t - G.vented < 1.1 && !V.calm) { const t = G.t - G.vented; for (let i = 0; i < 7; i++) glow(c, 594 + i * 14 * t + (i % 3) * 6, 660 - t * 50 - i * 9, 26 + 44 * t, [190, 196, 214], .3 * (1 - t / 1.1)); }
    });
    part("sonar", () => { sonar(c, G, V); tick(c, 640, 541, !G.scope, T); led(c, 860, 361, 5.4, [250, 70, 90], lit(.2) && !G.scope); for (const [id, x, y, r] of [["knock", 865, 505, 7.6], ["look", 835, 543, 10.6]]) { const on = lit(1.4) && (id === "knock" || W.sees(G)), p = swing(V, id); disc(c, x, y, r + 2.6); fill(c, "#090a12"); line(c, T.rim, .8); disc(c, x, y, r - p * 1.4); fill(c, on ? round(c, x - r * .2, y - r * .3, 0, r * 1.2, "#dff6ff", "#66c6ff", "#3a96ee") : "#26374c"); if (on) glow(c, x, y, r * 3.4, [60, 150, 255], .42); } tape("sonar"); });
    part("foot", () => {
      const on = lit(.5); box(c, 618, 582, 95, 37, 2); fill(c, on ? round(c, 662, 602, 4, 62, "#c4bda0", "#8f8a78", "#3a3936") : down(c, 582, 619, "#3a3935", "#232321")); c.fillStyle = "rgba(20,20,26,.6)"; c.fillRect(618, 582, 95, 7); c.save(); box(c, 618, 589, 95, 30, 1); c.clip(); c.font = "600 21px Georgia, 'Times New Roman', serif"; c.textAlign = "center"; c.fillStyle = "#33312b"; const d = spin(G, V.calm) / 60, k = Math.round(d); for (let i = -1; i < 2; i++) c.fillText(L.WIND[(k + i + 12) % 6], 665 + (k + i - d) * 74, 611); c.restore(); if (on) glow(c, 662, 602, 60, [200, 190, 150], .12);
      tick(c, 740, 598, true, T);
      const ear = lit(1) && W.live(G), l = G.lamps[G.pick], far = L.toward(G.at, l.at).far; box(c, 766, 575, 86, 50, 6); fill(c, ear ? round(c, 806, 598, 4, 62, "#8d7b2f", "#6d5c24", "#3b3216") : "#151310"); if (ear) { c.save(); c.clip(); const t = V.calm ? 0 : V.time; if (G.hook) { wave(c, 769, 601, 80, 13, G.hook.wave, t, 1, "#f3ecc0", 2.6); wave(c, 769, 601, 80, 13, G.levers, t, 1, "#4df0ee", 1.5); } else { const near = 1 / (1 + far / 3.4), h = l.wave.map((v) => 1 + (v - 1) * near); wave(c, 769, 600, 80, 14, h, t, .7 + near * .9, "#efe9b8", 1.9); } c.restore(); glow(c, 808, 600, 62, [200, 160, 50], .14); } if (ear) TYPE.write(c, G.hook ? "on the line" : l.lit ? `${l.name}  burns` : far < .5 ? `${l.name}  here` : `${l.name}  ${WORDS.far(far)}`, 761, 636, 1.05, 6.2, "#b9b04c", .9);
      for (const [id, y, d] of [["up", 580, -1], ["down", 617, 1]]) tri(c, 870, y, 0, d, ear, swing(V, id)); tape("foot");
    });
    part("wheel", () => { const a = -(G.turned && !V.calm ? 1 - Math.min(1, (G.t - G.turned.t) / .3) : 0) * (G.turned ? G.turned.d : 0) * TAU / 6; c.save(); c.translate(835, 738); c.rotate(a); handle(c, 0, -50, 0, -88, 13); disc(c, 0, 0, 43); line(c, "#05050a", 9); line(c, "#262834", 6.5); c.beginPath(); c.arc(-.6, -.8, 44, -2.6, -.6); line(c, lit(0) ? "#5c6274" : "#4a4550", 1.8); for (let i = 0; i < 6; i++) { const t = i * TAU / 6 + TAU / 12; c.beginPath(); c.moveTo(9 * Math.cos(t), 9 * Math.sin(t)); c.lineTo(41 * Math.cos(t), 41 * Math.sin(t)); line(c, "#05050a", 5.5); line(c, "#232530", 3.4); disc(c, 48 * Math.cos(t), 48 * Math.sin(t), 2.8); fill(c, "#2f323e"); } disc(c, 0, 0, 12); fill(c, round(c, -3, -4, 0, 13, "#4a4e5c", "#15161e")); disc(c, 0, 0, 27); line(c, "#1b1d27", 2.4); c.restore(); tape("wheel"); });
    part("mon", () => monitor(c, G, V)); part("menu", () => { menu(c, G, V); const on = lit(2); tri(c, 1206, 274, 0, -1, on, swing(V, "menuup")); tri(c, 1206, 382, 0, 1, on, swing(V, "menudown")); disc(c, 1206, 331, 11.6); fill(c, "#090a12"); disc(c, 1206, 331, 9 - swing(V, "menuok")); fill(c, on ? round(c, 1204, 328, 0, 10, "#dff6ff", "#66c6ff", "#3a96ee") : "#26374c"); if (on) glow(c, 1206, 331, 28, [60, 150, 255], .42); meter(c, 1209, 184, 40, 25, .3 + .05 * G.charge, lit(.3), true); if (lit(.3) && m === "blue") { c.save(); c.globalCompositeOperation = "color"; c.fillStyle = "#3a9ef0"; c.fillRect(1209, 184, 40, 25); c.restore(); glow(c, 1229, 196, 40, [50, 140, 255], .4); } led(c, 1265, 196, 6, [225, 230, 130], lit(.3) && m === "red"); });
    part("stat", () => { status(c, G, V); const on = lit(1.7); tri(c, 223, 453, -1, 0, on, swing(V, "pageleft")); tri(c, 265, 453, 1, 0, on, swing(V, "pageright")); tick(c, 312, 451, false, T); });
    part("under", () => { led(c, 1025, 532, 5.4, [250, 80, 90], lit(.2) && !G.engine); led(c, 1121, 519, 5, [250, 80, 90], lit(.2) && G.hot); meter(c, 938, 550, 61, 27, G.charge / 10, lit(.2), true); tick(c, 1083, 522, !G.light, T); tick(c, 1025, 571, false, T); tape("under"); });
    part("flap", () => {
      const l = W.lampHere(G), glows = W.live(G) && !G.hot && l && !l.lit, open = G.hook ? (V.calm ? 1 : Math.min(1, (G.t - G.hooked) / .3)) : 0;
      if (G.hook) { const good = G.levers.filter((v, i) => v === G.hook.wave[i]).length; for (const [x, w, n] of [[926, 101, Math.min(2, good) / 2], [1034, 101, Math.max(0, good - 2) / 2]]) { c.fillStyle = "#3a1518"; c.fillRect(x, 616, w, 7); c.fillStyle = "#ff6a58"; c.fillRect(x, 616, w * n, 7); if (n) glow(c, x + w * n / 2, 619, w * .55, [255, 90, 70], .4); } }
      c.save(); c.beginPath(); c.rect(908, 652, 248, 110); c.clip(); c.fillStyle = "#07070d"; c.fillRect(908, 652, 248, 110);
      if (G.hook) { GRID.y.forEach((y, h) => { c.fillStyle = "#4a4a56"; c.font = "13px Georgia, serif"; c.textAlign = "center"; c.fillText("ABC"[2 - h], 924, y + 5); GRID.x.forEach((x) => { disc(c, x, y, 4.4); fill(c, "#aab2c6"); glow(c, x, y, 15, [120, 130, 230], .4); }); }); GRID.x.forEach((x, i) => { const y = GRID.y[G.levers[i]], good = G.levers[i] === G.hook.wave[i]; rod(c, [[x - 13, 768], [x, y + 4]], 3.4, "#aab0c0", "#4c5060"); disc(c, x, y, 8); fill(c, good ? round(c, x - 2, y - 2, 0, 9, "#eaffff", "#4de6ea", "#1d8a9a") : round(c, x - 2, y - 2, 0, 9, "#fff", "#b4b9c8", "#555a6a")); line(c, "#0a0a10", 1.2); glow(c, x, y, 22, good ? [60, 230, 240] : [180, 180, 230], .4); }); }
      if (open < 1) { c.translate(0, open * 116); c.fillStyle = down(c, 652, 762, "#15161f", "#0d0d14"); c.fillRect(908, 652, 248, 110); c.strokeStyle = "#04040a"; c.lineWidth = 1.5; c.strokeRect(909, 653, 246, 108); bolts(c, T, [917, 754], [1147, 754]); bird(c); } c.restore();
      disc(c, 1029, 638, 12); fill(c, "#0b0a10"); line(c, "#3b3a44", 1.4); disc(c, 1029, 638, 9.6); fill(c, glows || G.hook ? round(c, 1027, 635, 0, 11, "#ffe2b8", "#ff9a50", "#e8641c") : round(c, 1026, 634, 0, 11, "#7e4a4c", "#4a262b", "#241216")); if (glows || G.hook) glow(c, 1029, 638, 46, [255, 120, 40], glows ? .62 : .4); tape("flap");
    });
    if (!narrow && G.passing && !G.end) part("wall", () => { const p = (G.t - G.ferry) / W.FERRY; glow(c, 200 + 1200 * p, 60, 520, [255, 214, 140], .26 * Math.sin(Math.PI * p)); });
  };
  const tri = (c, x, y, dx, dy, on, p) => { const k = 8.2 - p * 1.4; c.beginPath(); if (dy) { c.moveTo(x - k, y - dy * k * .55); c.lineTo(x + k, y - dy * k * .55); c.lineTo(x, y + dy * k * .85); } else { c.moveTo(x - dx * k * .5, y - k * .9); c.lineTo(x - dx * k * .5, y + k * .9); c.lineTo(x + dx * k * .8, y); } c.closePath(); fill(c, on ? down(c, y - k, y + k, "#bfe6ff", "#58acf6") : "#26374c"); if (on) glow(c, x, y, 24, [60, 140, 255], .36); };
  /* pressed into the flap: a small bird that walks in the mud */
  const bird = (c) => { c.save(); c.translate(1032, 704); c.lineJoin = c.lineCap = "round"; const draw = () => { c.beginPath(); c.moveTo(-30, 2); c.quadraticCurveTo(-10, -16, 10, -13); c.quadraticCurveTo(14, -27, 25, -22); c.lineTo(45, -15); c.lineTo(26, -14); c.quadraticCurveTo(23, 6, 4, 10); c.quadraticCurveTo(-14, 12, -30, 2); c.moveTo(-2, 11); c.lineTo(-5, 23); c.lineTo(2, 34); c.moveTo(8, 9); c.lineTo(13, 21); c.lineTo(8, 34); c.moveTo(-54, 36); c.quadraticCurveTo(-30, 32, -8, 36); c.quadraticCurveTo(20, 40, 56, 35); }; draw(); line(c, "#05050a", 3.2); c.translate(0, 1.4); draw(); line(c, "#2c2e3a", 1.2); c.restore(); };

  /* ---- places of the hands: part, x, y, width, height ---- */
  const HITS = {
    cell: ["dials", 499, 238, 38, 46], spark: ["dials", 467, 251, 31, 70], scope: ["sonar", 624, 525, 32, 32], oil: ["left", 512, 508, 40, 42], left: ["wheel", 787, 652, 47, 134], right: ["wheel", 836, 652, 47, 134], stride: ["left", 566, 418, 38, 82], vent: ["left", 562, 661, 43, 42],
    look: ["sonar", 820, 528, 30, 30], knock: ["sonar", 851, 491, 28, 28], up: ["foot", 857, 568, 27, 24], down: ["foot", 857, 604, 27, 24], hook: ["flap", 1014, 624, 30, 29], lever0: ["flap", 934, 654, 38, 106], lever1: ["flap", 982, 654, 38, 106], lever2: ["flap", 1034, 654, 38, 106], lever3: ["flap", 1088, 654, 38, 106],
    light: ["under", 1067, 506, 32, 32], menuup: ["menu", 1192, 260, 28, 28], menuok: ["menu", 1192, 317, 28, 28], menudown: ["menu", 1192, 368, 28, 28], pageleft: ["stat", 208, 439, 28, 28], pageright: ["stat", 251, 439, 28, 28], mug: ["mug", 640, 702, 64, 66],
  };
  return { FRAME, PARTS, TALL, HITS, GRID, still, live, mood, spot, MAX, GLASS, spin };
})();
