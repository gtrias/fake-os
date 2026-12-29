// CUTAWAY: the desk, seen from the chair. Every number is a point of the 1920 x 1080 frame, or of a panel straightened from it.
"use strict";
const DESK = (() => {
  const P = PEN, { poly, round, ramp, glow, wood, clamp } = P, TAU = Math.PI * 2, SANS = '"Gill Sans", "Trebuchet MS", "DejaVu Sans", sans-serif', PLAIN = "Arial, Helvetica, sans-serif", MONO = '"DejaVu Sans Mono", Menlo, Consolas, monospace';
  /* Panels: corners on the frame, and their flat size. */
  const CAM = P.panel([[132, 657.6], [542.4, 652.7], [540, 1026], [96.7, 1053]], 900, 820);
  const MIX = P.panel([[658.8, 658.8], [1099.6, 658.8], [1116.7, 1023.7], [630.6, 1023.7]], 900, 720);
  const SIG = P.panel([[1206, 667.3], [1704.5, 688.2], [1727.8, 928], [1190, 900]], 1000, 470);
  const TAPE = P.panel([[1710.6, 652.7], [1845.3, 664.9], [1867.3, 983.3], [1738.8, 969.8]], 380, 900);
  const MONITORS = [null, [121.6, 181, 254, 189, 17], [409.6, 181, 254, 189, 17], [125, 408, 252.5, 187, 17], [413, 408, 252.5, 187, 17]], MAIN = [716.5, 194, 506, 377, 34], OUT = [1293, 194, 506, 377, 34];
  const LAMPS = [null, [248, 380], [537, 380], [250, 605.5], [539, 605.5]];
  const KEYS = [null, [62, 260, 212, 195], [347, 257, 212, 195], [60, 522, 212, 198], [347, 518, 215, 198]];
  const HUSH = [25, 443, 218, 175], WAVE = [15, 265, 237, 140], DIAMOND = { ooh: [712, 167], clap: [620, 258], horn: [804, 258], laugh: [712, 350] };
  const SPOTS = [[75, 88, 215, 180], [78, 310, 215, 200], [85, 560, 215, 205]];

  const screw = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = ramp(c, x - r, y - r, x + r, y + r, "#c9ccc9", "#6d7070"); c.fill(); c.strokeStyle = "rgba(10,14,18,.7)"; c.lineWidth = r * .22; c.stroke(); c.beginPath(); c.moveTo(x - r * .55, y - r * .3); c.lineTo(x + r * .55, y + r * .3); c.moveTo(x + r * .3, y - r * .55); c.lineTo(x - r * .3, y + r * .55); c.stroke(); };
  const led = (c, x, y, r, color, on, halo = r * 5) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = on ? color : "#0f2a16"; c.fill(); if (on) { glow(c, x, y, halo, color, .75); c.beginPath(); c.arc(x, y, r * .55, 0, TAU); c.fillStyle = "rgba(235,255,235,.85)"; c.fill(); } };
  const text = (c, s, x, y, size, color, font = PLAIN, align = "left", weight = "") => { c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = color; c.fillText(s, x, y); };

  /* ---- the part that never changes ---- */
  function base(c) {
    c.fillStyle = "#04040d"; c.fillRect(0, 0, 1920, 1080);
    c.fillStyle = ramp(c, 0, 0, 95, 0, "#141c30", "#0b1024", "#03030a"); c.fillRect(0, 0, 95, 1080); c.fillStyle = ramp(c, 1830, 0, 1920, 0, "#03030c", "#0a0f26", "#1a2338"); c.fillRect(1830, 0, 90, 1080);
    c.fillStyle = ramp(c, 0, 0, 1920, 0, "#0d0f22", "#15182c", "#0d0f22"); c.fillRect(0, 0, 1920, 14);
    /* hood and its ears */
    wood(c, [[80, 12], [1862, 12], [1846, 40], [92, 40]], "#3a2224", { seed: 2 }); c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(92, 38, 1754, 5);
    wood(c, [[84, 40], [1852, 40], [1852, 632], [84, 632]], "#20191f", { seed: 3, light: .05 });
    c.fillStyle = "#10131f"; c.fillRect(338, 42, 1264, 122); c.fillStyle = ramp(c, 0, 48, 0, 160, "#1d1823", "#120f1a"); c.fillRect(346, 50, 1248, 108);
    for (const [x, big, small, s] of [[92, 252, 157, 1], [1602, 1686, 1780, -1]]) {
      const w = x < 500 ? 246 : 244; wood(c, [[x, 32], [x + w, 32], [x + w, 166], [x, 166]], "#2c2a30", { seed: 5 + x, light: .06 }); c.fillStyle = "#0c1322"; c.fillRect(x + 16, 46, w - 32, 106); c.strokeStyle = "rgba(120,140,170,.22)"; c.lineWidth = 2; c.strokeRect(x + 16, 46, w - 32, 106);
      for (const [cx, cy, r] of [[big, 98, 46], [small, 117, 21]]) { c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = "#04060e"; c.fill(); c.strokeStyle = "#27304a"; c.lineWidth = r * .1; c.stroke(); const g = c.createRadialGradient(cx + r * .1, cy, 1, cx, cy, r * .9); g.addColorStop(0, "#2a3246"); g.addColorStop(.16, "#0a0e1b"); g.addColorStop(.75, "#141b2d"); g.addColorStop(1, "#02040a"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * .88, 0, TAU); c.fill(); }
      const edge = x < 500 ? x + w - 14 : x; wood(c, [[edge, 32], [edge + 14, 32], [edge + 14, 166], [edge, 166]], "#4a2c28", { up: true, seed: 8 });
    }
    /* sign, clock, meter, arrows: their housings */
    c.fillStyle = "#070912"; round(c, 389, 66, 170, 88, 44); c.fill(); c.strokeStyle = "#2a2f40"; c.lineWidth = 4; c.stroke();
    c.fillStyle = "#272c38"; c.fillRect(594, 50, 432, 104); c.strokeStyle = "#5a6170"; c.lineWidth = 3; c.strokeRect(596, 52, 428, 100); c.fillStyle = "#000010"; c.fillRect(603, 59, 414, 87);
    c.fillStyle = "#04060c"; c.fillRect(1036, 58, 460, 100); c.strokeStyle = "#1b2230"; c.lineWidth = 2; c.strokeRect(1036, 58, 460, 100);
    /* monitor cells */
    const cell = (x, y, w, h, metal) => { if (metal) { for (let i = 0; i < 4; i++) { c.fillStyle = ["#2b3950", "#40516c", "#1c2739", "#34435c"][i]; c.fillRect(x + i * 4, y + i * 4, w - i * 8, h - i * 8); } } else { wood(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], "#33302f", { seed: x + y, light: .07 }); c.strokeStyle = "rgba(0,0,0,.6)"; c.lineWidth = 2; c.strokeRect(x, y, w, h); } const m = metal ? 17 : 11; c.fillStyle = ramp(c, 0, y, 0, y + h, "#040410", "#0c1526"); c.fillRect(x + m, y + m, w - m * 2, h - m * 2); };
    cell(104, 164, 290, 230); cell(394, 164, 290, 230); cell(104, 392, 290, 226); cell(394, 392, 290, 226); cell(686, 164, 572, 454, true); cell(1262, 164, 574, 454, true);
    for (const m of [...MONITORS.slice(1), MAIN, OUT]) { round(c, m[0] - 5, m[1] - 5, m[2] + 10, m[3] + 10, m[4] + 5); c.fillStyle = "#000"; c.fill(); }
    /* the shelf between the two floors */
    wood(c, [[84, 616], [1846, 616], [1858, 640], [76, 640]], "#3f2a28", { seed: 12 }); wood(c, [[78, 638], [1862, 638], [1868, 654], [72, 654]], "#5a4634", { seed: 13 });
    /* lower desk: warm board behind, posts between the bays, floor */
    wood(c, [[80, 650], [1860, 650], [1912, 1080], [22, 1080]], "#6c4929", { seed: 21, light: .18 });
    wood(c, [[1190, 900], [1880, 940], [1900, 1066], [1176, 1040]], "#19110f", { seed: 22 }); wood(c, [[1186, 950], [1880, 984], [1884, 1004], [1186, 968]], "#4b3726", { seed: 23 });
    c.fillStyle = "#23232a"; poly(c, [[1286, 984], [1505, 990], [1494, 1043], [1284, 1016]]); c.fill(); c.fillStyle = "#6a675f"; poly(c, [[1290, 1012], [1492, 1034], [1493, 1040], [1288, 1018]]); c.fill();
    c.fillStyle = "#a7a49c"; poly(c, [[1552, 992], [1778, 1002], [1798, 1077], [1547, 1048]]); c.fill(); c.save(); poly(c, [[1552, 992], [1778, 1002], [1798, 1077], [1547, 1048]]); c.clip(); c.setTransform(c.getTransform().multiply(new DOMMatrix([1, .06, .02, .9, 1560, 998]))); c.fillStyle = "#3d4352"; c.fillRect(0, 0, 230, 14); text(c, "SAFETY AT THE DESK", 112, 34, 15, "#2b2e38", SANS, "center", "bold"); text(c, "and how to carry tea", 112, 50, 12, "#4a4d58", SANS, "center"); c.restore();
    wood(c, [[22, 1034], [560, 1010], [1170, 1022], [1912, 1048], [1912, 1080], [22, 1080]], "#4a3c36", { seed: 25, light: .1 }); wood(c, [[32, 1036], [545, 1012], [1172, 1022], [1900, 1046], [1900, 1060], [1172, 1040], [545, 1032], [30, 1062]], "#523822", { seed: 26 });
    for (const [pts, s] of [[[[78, 652], [112, 652], [58, 1064], [16, 1070]], 31], [[[576, 645], [608, 645], [586, 1038], [562, 1038]], 32], [[[1157, 645], [1184, 645], [1182, 1040], [1150, 1040]], 33], [[[1842, 645], [1868, 645], [1914, 1070], [1872, 1066]], 34]]) { wood(c, pts, "#4b3826", { up: true, seed: s, light: .16 }); }
    c.fillStyle = "rgba(0,0,0,.4)"; poly(c, [[576, 645], [582, 645], [566, 1038], [560, 1038]]); c.fill(); poly(c, [[1184, 645], [1192, 645], [1192, 1040], [1182, 1040]]); c.fill();
    cams(c); mixer(c); signal(c); tapes(c);
    /* the room: cold from the sides, one warm lamp over the middle, shadows of the blind */
    c.save(); c.globalCompositeOperation = "multiply"; let g = c.createRadialGradient(960, 660, 200, 960, 600, 1180); g.addColorStop(0, "#fff"); g.addColorStop(.5, "#b9bac8"); g.addColorStop(1, "#3e4678"); c.fillStyle = g; c.fillRect(0, 0, 1920, 1080);
    c.fillStyle = "rgba(24,18,34,.5)"; c.filter = `blur(${7 * c.getTransform().a}px)`; for (const pts of [[[640, 1080], [770, 940], [800, 958], [700, 1080]], [[1180, 700], [1330, 740], [1330, 790], [1170, 752]], [[380, 1080], [560, 900], [590, 925], [450, 1080]], [[930, 640], [1130, 640], [1160, 720], [1100, 735], [1010, 668]]]) { poly(c, pts); c.fill(); } c.restore();
    c.save(); c.translate(985, 629); c.scale(1, .16); glow(c, 0, 0, 330, "rgba(255,196,110,.75)"); glow(c, 0, 0, 120, "rgba(255,240,200,.9)"); c.restore(); glow(c, 985, 650, 260, "rgba(255,190,100,.2)"); glow(c, 1500, 626, 420, "rgba(40,70,190,.42)"); c.save(); c.translate(1838, 420); c.scale(.22, 1); glow(c, 0, 0, 240, "rgba(50,80,230,.55)"); c.restore();
  }

  function cams(c) {
    c.fillStyle = "rgba(0,0,0,.55)"; CAM.rect(c, -4, 8, 916, 826, 40); c.fill();
    CAM.rect(c, 0, 0, 900, 820, 36); c.fillStyle = "#a7a990"; c.fill(); c.save(); c.clip(); P.dust(c, 95, 650, 450, 400, 900, 41, "rgba(60,64,48,.16)"); P.dust(c, 95, 650, 450, 400, 500, 42, "rgba(255,255,235,.2)");
    const r = P.dice(7); for (const [x, y, w, h] of [[0, 0, 62, 200], [830, 0, 80, 230], [850, 330, 60, 300], [0, 770, 330, 60], [740, 770, 170, 60], [835, 640, 70, 190]]) { const pts = []; for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, k = .8 + r() * .32; pts.push([x + w / 2 + Math.cos(a) * w / 2 * k * 1.15, y + h / 2 + Math.sin(a) * h / 2 * k * 1.1]); } CAM.path(c, pts); c.fillStyle = "#474c50"; c.fill(); c.strokeStyle = "rgba(225,228,200,.4)"; c.lineWidth = 1; c.stroke(); } c.restore();
    CAM.rect(c, 82, 2, 728, 117, 4); c.fillStyle = "rgba(0,0,0,.4)"; c.fill(); CAM.rect(c, 76, -4, 728, 115, 4); c.fillStyle = "#4d5558"; c.fill(); CAM.rect(c, 88, 6, 704, 95, 3); c.fillStyle = "#5b6466"; c.fill();
    CAM.rect(c, 130, 28, 156, 42); c.fillStyle = "#07080e"; c.fill(); CAM.rect(c, 134, 32, 118, 34); c.fillStyle = "#15131f"; c.fill(); for (const x of [155, 230]) { CAM.rect(c, x, 80, 38, 10); c.fillStyle = "#6b1c26"; c.fill(); }
    CAM.lie(c, 545, 62, (q) => text(q, "HOLLIN", 0, 0, 30, "#aeb6b6", SANS, "center")); CAM.lie(c, 716, 53, (q) => { q.beginPath(); q.arc(0, 0, 24, 0, TAU); q.fillStyle = "#c8ccc8"; q.fill(); q.beginPath(); q.arc(0, 0, 17, 0, TAU); q.fillStyle = ramp(q, -10, -12, 10, 14, "#e2483e", "#6c0f12"); q.fill(); });
    for (const [x, y, up] of [[709, 157, 0], [800, 157, 1]]) CAM.lie(c, x, y, (q) => { q.beginPath(); for (let i = 0; i < 6; i++) q.lineTo(Math.cos(i * TAU / 6) * 23, Math.sin(i * TAU / 6) * 20); q.fillStyle = "#8d9290"; q.fill(); q.strokeStyle = "#33383a"; q.lineWidth = 2; q.stroke(); q.beginPath(); q.arc(0, 0, 12, 0, TAU); q.fillStyle = "#565c5e"; q.fill(); if (up) { q.lineWidth = 9; q.lineCap = "round"; q.strokeStyle = "#c2c6c3"; q.beginPath(); q.moveTo(0, 0); q.lineTo(-4, -34); q.stroke(); } else { q.beginPath(); q.arc(0, 0, 6, 0, TAU); q.fillStyle = "#b9bdba"; q.fill(); } });
    CAM.lie(c, 680, 194, (q) => { q.fillStyle = "#1a1c20"; q.fillRect(0, 0, 150, 42); q.fillStyle = "#a7a990"; q.fillRect(4, 4, 142, 34); text(q, "VX-4", 10, 32, 30, "#1a1c20", PLAIN, "left", "bold"); text(q, "FOUR", 92, 19, 13, "#1a1c20", PLAIN, "left", "bold"); text(q, "EYES", 92, 33, 13, "#1a1c20", PLAIN, "left", "bold"); });
    /* frame and its word */
    c.strokeStyle = "#d8d3cc"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(...CAM.at(228, 228)); for (const [x, y, a] of [[73, 273, 2], [73, 705, 1], [550, 705, 0], [550, 273, 3]]) for (let i = 0; i <= 6; i++) { const t = (a + 1 - i / 6) * Math.PI / 2; c.lineTo(...CAM.at(x + Math.cos(t) * 45, y + Math.sin(t) * 45)); } c.lineTo(...CAM.at(398, 226)); c.stroke();
    CAM.lie(c, 313, 238, (q) => text(q, "Cameras", 0, 0, 38, "#d8d3cc", SANS, "center"));
    /* the plate with a rubbed label */
    CAM.rect(c, 652, 252, 214, 348, 20); c.fillStyle = "rgba(0,0,0,.4)"; c.fill(); CAM.rect(c, 650, 246, 212, 346, 20); c.fillStyle = "#575f66"; c.fill(); for (const y of [295, 477]) CAM.rect(c, 860, y, 34, 60, 4), (c.fillStyle = "#3a4044"), c.fill();
    const q0 = P.dice(77); for (const [y, n] of [[330, 26], [420, 22], [500, 30]]) for (let i = 0; i < n; i++) { for (let j = 0; j < 9; j++) { CAM.rect(c, 676 + q0() * 140, y - 26 + q0() * 52, 4 + q0() * 26, 2 + q0() * 6); c.fillStyle = `rgba(176,182,182,${.2 + q0() * .55})`; c.fill(); } } CAM.lie(c, 700, 340, (q) => text(q, "spare", 0, 0, 26, "rgba(110,40,44,.8)", SANS)); CAM.lie(c, 690, 520, (q) => text(q, "and tea", 0, 0, 26, "rgba(110,40,44,.8)", SANS));
    for (const k of KEYS.slice(1)) { CAM.rect(c, ...k); c.fillStyle = "#0b0a10"; c.fill(); } for (const [x, y] of [[45, 45], [857, 35], [868, 763], [35, 778]]) CAM.lie(c, x, y, (q) => screw(q, 0, 0, 17));
  }

  function mixer(c) {
    c.fillStyle = "rgba(0,0,0,.5)"; poly(c, [[600, 1020], [1130, 1020], [1150, 1034], [598, 1034]]); c.fill();
    for (const [pts, l] of [[[[664, 655], [636, 690], [612, 830], [602, 1000], [616, 1024], [634, 1024], [661, 658]], 1], [[[1099, 655], [1127, 684], [1144, 800], [1150, 990], [1140, 1022], [1116, 1024], [1098, 658]], 0]]) { poly(c, pts); c.fillStyle = ramp(c, pts[2][0], 0, pts[6][0], 0, l ? "#17191f" : "#0d0f15", l ? "#545a63" : "#2b2f37"); c.fill(); }
    MIX.rect(c, 0, 0, 900, 720, 6); c.fillStyle = ramp(c, 0, 658, 0, 1024, "#c6c8c8", "#b4b6b7", "#c0c2c2"); c.fill(); c.save(); c.clip(); P.dust(c, 630, 658, 490, 366, 500, 51, "rgba(70,70,80,.12)"); c.restore();
    c.strokeStyle = "#191a20"; c.lineWidth = 2; for (const l of [[[0, 25], [900, 25]], [[258, 25], [252, 675]], [[517, 25], [515, 675]], [[256, 495], [900, 495]], [[0, 675], [900, 675]]]) { MIX.line(c, ...l); c.stroke(); }
    c.lineWidth = 1; for (const b of [[20, 40, 155, 200], [182, 110, 62, 130]]) { MIX.rect(c, ...b); c.stroke(); } MIX.line(c, [20, 110], [175, 110]); c.stroke();
    for (const x of [62, 134]) MIX.lie(c, x, 74, (q) => { q.beginPath(); q.arc(0, 0, 28, 0, TAU); q.fillStyle = "#23252c"; q.fill(); q.beginPath(); q.arc(0, 0, 21, 0, TAU); q.fillStyle = "#3c3f47"; q.fill(); for (const a of [.6, 2.1, 4.7]) { q.beginPath(); q.arc(Math.cos(a) * 10, Math.sin(a) * 10, 3.4, 0, TAU); q.fillStyle = "#0a0b10"; q.fill(); } });
    for (const x of [62, 134, 214]) for (const y of [138, 202]) MIX.lie(c, x, y, (q) => { q.beginPath(); q.arc(0, 0, 13, 0, TAU); q.fillStyle = "#777b80"; q.fill(); q.lineWidth = 8; q.lineCap = "round"; q.strokeStyle = "#34373e"; q.beginPath(); q.moveTo(0, 0); q.lineTo(-3, -13); q.stroke(); });
    for (const [s, x, y] of [["out", 97, 47], ["in", 62, 172], ["in", 134, 172], ["1", 62, 238], ["2", 134, 238], ["3", 214, 238]]) MIX.lie(c, x, y, (q) => text(q, s, 0, 0, 13, "#30333a", PLAIN, "center"));
    MIX.rect(c, WAVE[0], WAVE[1], WAVE[2], WAVE[3]); c.fillStyle = "#000010"; c.fill(); MIX.rect(c, HUSH[0] - 4, HUSH[1] - 2, HUSH[2] + 10, HUSH[3] + 8, 14); c.fillStyle = "#15171d"; c.fill();
    for (const x of [320, 445]) { for (const [y, w] of [[123, 16], [202, 16], [242, 22], [280, 22], [326, 16], [360, 16], [400, 16], [420, 12], [440, 22]]) for (const s of [-1, 1]) { MIX.rect(c, x + s * 30 - w / 2, y - 2, w, 5); c.fillStyle = "#191a20"; c.fill(); } MIX.rect(c, x - 5, 122, 9, 320); c.fillStyle = "#101218"; c.fill(); }
    for (const [s, y] of [["+10", 128], ["+5", 207], ["0", 247], ["-5", 285], ["-10", 365], ["-15", 405], ["-35", 445]]) MIX.lie(c, 383, y, (q) => text(q, s, 0, 0, 15, "#30333a", PLAIN, "center"));
    MIX.lie(c, 322, 470, (q) => { q.fillStyle = "#1c1e25"; q.fillRect(-18, -4, 28, 20); poly(q, [[10, 4], [22, -4], [22, 16], [10, 9]]); q.fill(); for (const x of [-10, 4]) { q.beginPath(); q.arc(x, -10, 8, 0, TAU); q.fill(); } }); MIX.lie(c, 445, 470, (q) => { q.strokeStyle = "#1c1e25"; q.lineWidth = 3; q.beginPath(); q.arc(0, -6, 10, Math.PI, 0); q.stroke(); q.fillStyle = "#1c1e25"; q.fillRect(-14, -6, 8, 16); q.fillRect(6, -6, 8, 16); });
    MIX.rect(c, 254, 497, 262, 178); c.fillStyle = "#26282f"; c.fill(); for (const [s, x] of [["L", 298], ["R", 338], ["L", 422], ["R", 460]]) MIX.lie(c, x, 670, (q) => text(q, s, 0, 0, 17, "#e0e2e2", PLAIN, "center", "bold"));
    for (const [s, y] of [["+10", 518], ["+5", 548], ["0", 566], ["-5", 584], ["-10", 618], ["-35", 652]]) MIX.lie(c, 380, y, (q) => text(q, s, 0, 0, 11, "#d0d2d2", PLAIN, "center"));
    /* the four faces lie on a yellow cross */
    MIX.path(c, [[712, 90], [882, 258], [712, 428], [540, 258]]); c.fillStyle = "#16171c"; c.fill(); c.strokeStyle = "#a59a1e"; c.lineWidth = 9; for (const [a, b] of [[[632, 176], [796, 342]], [[796, 176], [632, 342]]]) { MIX.line(c, a, b); c.stroke(); }
    MIX.lie(c, 888, 70, (q) => text(q, "TARN", 0, 0, 44, "#1c1e25", PLAIN, "right", "bold")); MIX.lie(c, 888, 94, (q) => text(q, "Sound desk 12", 0, 0, 15, "#1c1e25", PLAIN, "right", "bold")); MIX.lie(c, 888, 482, (q) => text(q, "EVENING MIXER", 0, 0, 16, "#1c1e25", PLAIN, "right"));
    for (const [x, y, a] of [[597, 541, -.5], [711, 541, .8], [827, 541, 0], [597, 633, -1.4], [711, 633, -1.2], [827, 633, -.4]]) MIX.lie(c, x, y, (q) => { q.strokeStyle = "#22252c"; q.lineWidth = 2; for (let i = 0; i < 11; i++) { const t = -4 + i * .485; q.beginPath(); q.moveTo(Math.cos(t) * 28, Math.sin(t) * 28); q.lineTo(Math.cos(t) * 36, Math.sin(t) * 36); q.stroke(); } q.beginPath(); q.arc(0, 0, 22, 0, TAU); q.fillStyle = "#1a1c22"; q.fill(); q.beginPath(); q.arc(-2, -2, 15, 0, TAU); q.fillStyle = "#3a3d45"; q.fill(); q.rotate(a); q.fillStyle = "#e8eaea"; q.fillRect(-2.5, -22, 5, 18); });
  }

  function signal(c) {
    SIG.rect(c, 6, 10, 1000, 474, 14); c.fillStyle = "rgba(0,0,0,.6)"; c.fill(); SIG.rect(c, 0, 0, 1000, 470, 14); c.fillStyle = ramp(c, 1190, 0, 1728, 0, "#59625f", "#3a434d", "#232c3d"); c.fill(); c.strokeStyle = "rgba(190,205,215,.3)"; c.lineWidth = 2; c.stroke();
    c.save(); SIG.rect(c, 0, 0, 1000, 470, 14); c.clip(); P.dust(c, 1190, 667, 538, 262, 500, 61, "rgba(0,0,0,.18)"); c.restore();
    c.strokeStyle = "#cfd3cd"; c.lineWidth = 2; SIG.rect(c, 28, 37, 194, 402, 8); c.stroke(); SIG.line(c, [158, 37], [160, 439]); c.stroke(); SIG.rect(c, 165, 47, 46, 382, 3); c.fillStyle = "#151a20"; c.fill(); SIG.rect(c, 186, 128, 5, 250); c.fillStyle = "#3b444c"; c.fill();
    const knob = (x, y, r) => SIG.lie(c, x, y, (q) => { q.beginPath(); q.arc(3, 5, r, 0, TAU); q.fillStyle = "rgba(0,0,0,.5)"; q.fill(); q.beginPath(); q.arc(0, 0, r, 0, TAU); q.fillStyle = "#1d2127"; q.fill(); q.beginPath(); q.arc(0, 0, r * .72, 0, TAU); q.fillStyle = ramp(q, -r, -r, r, r, "#585f66", "#14171c"); q.fill(); q.beginPath(); q.arc(0, -r * .1, r * .34, 0, TAU); q.fillStyle = "#6d747a"; q.fill(); }); knob(60, 62, 24); knob(98, 240, 43); knob(66, 372, 22); knob(122, 374, 22);
    c.strokeStyle = "#cfd3cd"; c.lineWidth = 2; for (const y of [402, 412, 422]) { SIG.line(c, [122 - (430 - y), y], [122 + (430 - y), y]); c.stroke(); }
    SIG.lie(c, 97, 178, (q) => { q.strokeStyle = q.fillStyle = "#cfd3cd"; q.lineWidth = 6; for (const r of [18, 30, 42]) { q.beginPath(); q.arc(0, 0, r, Math.PI * 1.2, Math.PI * 1.8); q.stroke(); } q.beginPath(); q.arc(0, 0, 8, 0, TAU); q.fill(); });
    for (const [x, y, s] of [[135, 68, 1], [142, 340, -1]]) SIG.lie(c, x, y, (q) => { q.scale(1, s); q.fillStyle = "#cfd3cd"; poly(q, [[0, -22], [15, 6], [6, 4], [6, 20], [-6, 20], [-6, 4], [-15, 6]]); q.fill(); });
    SIG.rect(c, 240, 18, 750, 426, 12); c.fillStyle = "#1a212b"; c.fill(); SIG.rect(c, 248, 26, 734, 410, 10); c.fillStyle = ramp(c, 0, 675, 0, 920, "#4b5663", "#39434f", "#2c3542"); c.fill(); SIG.rect(c, 268, 50, 686, 358, 30); c.fillStyle = "#0c0f15"; c.fill(); for (const [x, y] of [[258, 36], [972, 42], [258, 426], [978, 438]]) SIG.lie(c, x, y, (q) => screw(q, 0, 0, 7));
    c.lineCap = "round"; for (const [w, k] of [[15, "#05060b"], [11, "#14161d"], [3, "rgba(150,160,175,.35)"]]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.moveTo(1230, 846); c.bezierCurveTo(1250, 900, 1200, 930, 1190, 968); c.bezierCurveTo(1186, 1000, 1218, 985, 1224, 972); c.stroke(); }
  }

  function tapes(c) {
    TAPE.rect(c, -10, 0, 400, 906, 12); c.fillStyle = "rgba(0,0,0,.55)"; c.fill(); TAPE.rect(c, 0, 0, 380, 900, 10); c.fillStyle = ramp(c, 1710, 0, 1866, 0, "#3a4454", "#27303f", "#161e33"); c.fill(); TAPE.rect(c, 50, 14, 270, 850, 6); c.fillStyle = "#2b3442"; c.fill(); c.strokeStyle = "rgba(140,160,190,.3)"; c.lineWidth = 1.5; c.stroke();
    TAPE.lie(c, 98, 20, (q) => { q.fillStyle = "#b9aeae"; poly(q, [[0, 0], [146, 4], [150, 62], [-4, 58]]); q.fill(); q.strokeStyle = "#8a2f38"; q.lineWidth = 5; q.strokeRect(14, 12, 116, 38); for (const x of [44, 100]) { q.beginPath(); q.arc(x, 31, 12, 0, TAU); q.stroke(); } });
    for (const s of SPOTS) { TAPE.rect(c, s[0] - 8, s[1] - 6, s[2] + 16, s[3] + 16, 6); c.fillStyle = "#06070d"; c.fill(); }
  }

  /* ---- the part that lives ---- */
  const SEG = { a: [[.1, 0], [.9, 0], [.98, .035], [.8, .11], [.2, .11], [.02, .035]], b: [[1, .055], [1, .465], [.91, .5], [.82, .45], [.82, .125]], c: [[1, .535], [1, .945], [.82, .875], [.82, .55], [.91, .5]], d: [[.2, .89], [.8, .89], [.98, .965], [.9, 1], [.1, 1], [.02, .965]], e: [[0, .535], [.09, .5], [.18, .55], [.18, .875], [0, .945]], f: [[0, .055], [.18, .125], [.18, .45], [.09, .5], [0, .465]], g: [[.12, .5], [.22, .447], [.78, .447], [.88, .5], [.78, .553], [.22, .553]], z1: [[.64, .13], [.79, .13], [.66, .43], [.5, .43]], z2: [[.34, .57], [.5, .57], [.36, .87], [.21, .87]] };
  const DIGIT = { 0: ["a", "b", "c", "d", "e", "f", "z1", "z2"], 1: ["b", "c"], 2: ["a", "b", "g", "e", "d"], 3: ["a", "b", "g", "c", "d"], 4: ["f", "g", "b", "c"], 5: ["a", "f", "g", "c", "d"], 6: ["a", "f", "g", "e", "c", "d"], 7: ["a", "b", "c"], 8: ["a", "b", "c", "d", "e", "f", "g"], 9: ["a", "b", "c", "d", "f", "g"] };
  function clock(c, now, on) {
    if (!on) return; const color = now.cyan ? "#00f0f8" : "#f80818", X = [615, 675, 752.5, 812.5, 889, 949], d = now.text.replace(/:/g, ""), y = 64, h = 83.5, w = 50.5;
    const seg = (x, k) => { poly(c, SEG[k].map(([u, v]) => [x + u * w, y + v * h])); c.fill(); };
    c.fillStyle = now.cyan ? "rgba(0,240,248,.05)" : "rgba(248,8,24,.055)"; for (const x of X) for (const k in SEG) seg(x, k);
    c.fillStyle = color; X.forEach((x, i) => DIGIT[d[i]].forEach((k) => seg(x, k))); for (const x of [734, 871]) for (const yy of [82, 119.5]) c.fillRect(x, yy, 9, 9); glow(c, 810, 105, 240, now.cyan ? "rgba(0,200,220,.35)" : "rgba(255,20,30,.35)", .35);
  }
  function sign(c, state) { // "red", "cyan" or "off"
    const red = state === "red", g = state === "off" ? ramp(c, 0, 72, 0, 150, "#6a0a10", "#4a0408", "#2a0205") : ramp(c, 0, 72, 0, 150, ...(red ? ["#5a0a12", "#a01c26", "#4a080e"] : ["#0a5a68", "#1492a4", "#084a58"]));
    round(c, 399, 75, 150, 69, 35); c.fillStyle = g; c.fill(); if (state === "off") { round(c, 420, 80, 108, 12, 6); c.fillStyle = "rgba(255,120,120,.16)"; c.fill(); return; }
    const halo = red ? "rgba(255,60,66," : "rgba(60,240,250,"; glow(c, 472, 108, 300, halo + ".62)", .8); c.save(); c.translate(472, 108); c.scale(1, .5); glow(c, 0, 0, 96, halo + "1)", .85); c.restore();
    c.lineCap = c.lineJoin = "round"; for (const [w, k] of [[11, halo + ".55)"], [5.6, "#fff"]]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); for (const l of [[[424, 93], [424, 124], [443, 124]], [[456, 93], [456, 124]], [[468, 93], [481, 124], [494, 93]], [[524, 93], [506, 93], [506, 124], [524, 124]], [[506, 108], [521, 108]]]) l.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); }
  }
  function meter(c, bars, trend, on) {
    for (let i = 0; i < 49; i++) { const lit = on && i < bars, x = 1048 + i * 8.88; c.fillStyle = i < 6 ? (lit ? "#a81018" : "#1a0406") : i < 20 ? (lit ? "#f0a808" : "#1c1404") : lit ? "#08f010" : "#021806"; poly(c, [[x + 1.2, 66], [x + 8.2, 66], [x + 7.4, 147], [x + .4, 147]]); c.fill(); if (lit) { c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(x + 6.4, 66, 1.6, 81); } }
    if (on) glow(c, 1048 + bars * 5, 106, 230, "rgba(120,220,40,.16)"); for (const [up, y0, y1] of [[1, 52, 100], [0, 110, 156]]) { const lit = on && (up ? trend > 0 : trend < 0); poly(c, up ? [[1547, y0], [1578, y1], [1515, y1]] : [[1515, y0], [1578, y0], [1546, y1]]); c.fillStyle = up ? (lit ? "#10e828" : "#04210a") : lit ? "#e01820" : "#260408"; c.fill(); c.fillStyle = "rgba(2,3,8,.85)"; for (const u of [.36, .68]) c.fillRect(1512, y0 + (y1 - y0) * u, 70, 2.4); if (lit) glow(c, 1547, (y0 + y1) / 2, 80, up ? "rgba(20,240,50,.5)" : "rgba(240,30,40,.5)"); }
  }
  const INK = { green: "#18f820", amber: "#f8b018", "amber-": "#f8b018", red: "#e01820", off: "#1a0a10" };
  const lamp = (c, x, y, w, color) => { c.fillStyle = "#05060c"; c.fillRect(x - w / 2 - 2, y - 5, w + 4, 10); c.fillStyle = INK[color]; c.fillRect(x - w / 2, y - 3.5, w, 7); if (color !== "off") glow(c, x, y, 44, INK[color], .4); };
  /** The glass over a picture: lines, the light of the room, dark edges. */
  function glass(c, [x, y, w, h, r]) { c.save(); round(c, x, y, w, h, r); c.clip(); c.fillStyle = "rgba(0,0,0,.13)"; const n = w > 300 ? 5 : 4; for (let i = 0; i < h; i += n) c.fillRect(x, y + i, w, n * .45); const g = c.createRadialGradient(x + w / 2, y + h / 2, w * .3, x + w / 2, y + h / 2, w * .72); g.addColorStop(0, "rgba(255,255,255,.05)"); g.addColorStop(.7, "rgba(0,0,0,.04)"); g.addColorStop(1, "rgba(0,0,12,.5)"); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }
  function picture(c, box, image) { c.save(); round(c, ...box); c.clip(); c.drawImage(image, box[0], box[1], box[2], box[3]); c.restore(); }
  function note(c, x, y, n, turn) { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = "#76797a"; poly(c, [[-17, -17], [15, -18], [17, 16], [6, 18], [-16, 17]]); c.fill(); c.strokeStyle = "#5a1a2a"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); for (const l of { 1: [[-5, -7], [1, -11], [0, 10]], 2: [[-7, -6], [-1, -11], [6, -7], [4, 0], [-7, 9], [8, 8]], 3: [[-6, -10], [6, -9], [-1, -1], [6, 4], [2, 10], [-7, 9]], 4: [[-1, -10], [-7, 2], [8, 1]] }[n].entries()) l[0] ? c.lineTo(...l[1]) : c.moveTo(...l[1]); if (n === 4) { c.moveTo(4, -5); c.lineTo(3, 11); } c.stroke(); c.restore(); }

  function button(c, k, n, color, down) {
    const [x, y, w, h] = KEYS[n], s = down ? 5 : 0, K = { olive: ["#a59a3c", "#8a7f2a", "#544c14", "#d6cd7a"], green: ["#3fc04a", "#2ba038", "#0e5a1a", "#a6f0a4"], grey: ["#434962", "#343a50", "#191c2e", "#6a7090"] }[color];
    CAM.rect(c, x, y, w, h); c.fillStyle = "#0b0a10"; c.fill(); CAM.rect(c, x + 9 + s, y + 9 + s, w - 18, h - 14, 18); c.fillStyle = K[2]; c.fill(); CAM.rect(c, x + 10 + s, y + 7 + s, w - 21, h - 34 + s, 18); const b = CAM.box(x, y, w, h); c.fillStyle = ramp(c, b[0], b[1], b[0] + b[2] * .3, b[1] + b[3], K[0], K[1]); c.fill(); c.strokeStyle = K[3]; c.globalAlpha = .5; c.lineWidth = 1.4; c.stroke(); c.globalAlpha = 1;
    CAM.lie(c, x + w / 2 - 4 + s, y + h / 2 - 12 + s, (q) => { const g = q.createRadialGradient(24, 18, 8, 0, 0, 76); g.addColorStop(0, K[0]); g.addColorStop(.8, K[1]); g.addColorStop(1, K[2]); q.globalAlpha = .7; q.beginPath(); q.arc(0, 0, 72, 0, TAU); q.fillStyle = g; q.fill(); q.globalAlpha = 1; text(q, String(n), 0, 40, 110, "rgba(0,0,0,.35)", SANS, "center"); text(q, String(n), -3, 37, 110, color === "grey" ? "#8a93b2" : "#dfe2d2", SANS, "center"); });
    if (color === "green") { const p = CAM.at(x + w / 2, y + h / 2); glow(c, p[0], p[1], 90, "rgba(60,255,90,.4)", .7); }
  }
  function faces(c, kind, x, y, lit) {
    const r = 71, w = MIX; w.path(c, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]]); c.fillStyle = "#4a0a0e"; c.fill(); w.path(c, [[x, y - r + 9], [x + r - 9, y - 1], [x, y + r - 11], [x - r + 9, y - 1]]); c.fillStyle = lit === "now" ? "#ff8a2a" : lit ? "#f2c81e" : "#c22a32"; c.fill(); if (lit) { const p = w.at(x, y); glow(c, p[0], p[1], 70, "rgba(255,190,40,.6)"); }
    w.lie(c, x, y - 2, (q) => { q.strokeStyle = q.fillStyle = "#2a0608"; q.lineWidth = 4; q.lineCap = q.lineJoin = "round"; const line = (...p) => { q.beginPath(); p.forEach((v, i) => (i ? q.lineTo(...v) : q.moveTo(...v))); q.stroke(); };
      if (kind === "ooh") { q.beginPath(); q.arc(0, 0, 33, 0, TAU); q.stroke(); for (const s of [-13, 13]) { q.beginPath(); q.arc(s, -9, 6, Math.PI, 0); q.stroke(); } q.beginPath(); q.ellipse(0, 14, 7, 9, 0, 0, TAU); q.stroke(); }
      if (kind === "laugh") { q.beginPath(); q.arc(0, 0, 33, 0, TAU); q.stroke(); for (const s of [-14, 14]) line([s - 7, -6], [s, -13], [s + 7, -6]); q.beginPath(); q.moveTo(-19, 4); q.lineTo(19, 4); q.arc(0, 4, 19, 0, Math.PI); q.fill(); }
      if (kind === "clap") { for (const s of [-1, 1]) { q.save(); q.scale(s, 1); q.rotate(.28); round(q, 4, -26, 18, 48, 8); q.fill(); q.restore(); } for (const a of [-.7, 0, .7]) line([Math.sin(a) * 34, -Math.cos(a) * 34 + 2], [Math.sin(a) * 44, -Math.cos(a) * 44 + 2]); }
      if (kind === "horn") { poly(q, [[-26, -7], [-6, -9], [20, -24], [20, 24], [-6, 9], [-26, 7]]); q.fill(); line([29, -13], [36, -17]); line([31, 0], [40, 0]); line([29, 13], [36, 17]); q.fillRect(-14, 9, 9, 14); } });
  }

  function live(c, w, pics, ui) {
    const G = w.G, on = G.board.main, t = G.t, vision = w.powered("pictures"), sound = w.powered("sound"), running = G.phase !== "ready" && G.phase !== "end";
    if (!on) { c.fillStyle = "rgba(4,6,30,.5)"; c.fillRect(0, 0, 1920, 1080); }
    for (const [x, y] of [[136, 59], [1802, 59]]) led(c, x, y, 5, "#38ff68", w.powered("speakers"), 60);
    sign(c, G.live && w.srcAt(t).src !== "tape" ? "red" : (G.phase === "count" || G.tape != null) ? "cyan" : "off"); clock(c, w.clock(), on); meter(c, Math.round(G.viewers), running ? G.trend : 0, on);
    for (let n = 1; n <= 4; n++) { picture(c, MONITORS[n], pics[n]); glass(c, MONITORS[n]); lamp(c, ...LAMPS[n], 24, !on ? "off" : w.light(n)); note(c, [0, 246, 538, 247, 537][n], [0, 176, 176, 405, 404][n], n, [0, .03, -.09, .06, -.05][n]); }
    picture(c, MAIN, pics.main); glass(c, MAIN); picture(c, OUT, pics.out); glass(c, OUT); const src = G.tape != null ? "tape" : G.cam, gone = w.srcAt(t - SHOW.DELAY).src; lamp(c, 971.5, 583, 22, !on ? "off" : G.phase === "end" ? "off" : typeof src === "number" ? w.light(src) : "amber"); lamp(c, 1547, 583, 22, !on ? "off" : G.phase === "end" ? "off" : G.wave.ok < 0 ? "red" : typeof gone === "number" ? w.light(gone, t - SHOW.DELAY) : "amber");
    /* cameras */
    CAM.lie(c, 395, 57, (q) => led(q, 0, 0, 6, "#30ff50", vision, 34)); for (let n = 1; n <= 4; n++) button(c, null, n, !vision ? "grey" : G.cam === n ? "green" : "olive", ui.down === "cam" + n);
    /* sound */
    for (const [x, k] of [[214, 1], [325, 1], [446, 1], [565, 1]]) MIX.lie(c, x, 50, (q) => led(q, 0, 0, 8, "#28e838", sound && k, 46));
    const pressed = G.hush || t < G.hushUntil, [wx, wy, ww, wh] = WAVE; MIX.rect(c, wx, wy, ww, wh); c.fillStyle = pressed && sound ? "#3a0408" : "#000010"; c.fill(); if (sound) {
      c.save(); c.clip(); const N = 74, amp = [], shut = []; for (let i = 0; i <= N; i++) { const at = t - 3 + i / N * 3, v = running && at <= t ? w.voice(at) : { v: .02 }; amp.push(v); shut.push(at < t - 2 && G.hushes.some((h) => at >= h.from && at <= h.to)); }
      const fill = (test, color) => { c.fillStyle = color; for (let i = 0; i < N; i++) { if (!test(i)) continue; const a = 5 + amp[i].v * 46, b = 5 + amp[i + 1].v * 46, x0 = wx + 2 + i / N * (ww - 4), x1 = wx + 2.6 + (i + 1) / N * (ww - 4), m = wy + wh / 2; MIX.path(c, [[x0, m - a], [x1, m - b], [x1, m + b], [x0, m + a]]); c.fill(); } }; fill((i) => !amp[i].bad && !shut[i], "#e8e8e8"); fill((i) => amp[i].bad && !shut[i], "#ff3038"); fill((i) => shut[i], "#8a1018"); c.restore(); const x = wx + ww / 3; c.strokeStyle = "#ff1020"; c.lineWidth = 2.6; MIX.line(c, [x + 2, wy + 5], [x - 2, wy + wh - 5]); c.stroke(); }
    { const [x, y, a, b] = HUSH; MIX.rect(c, x, y, a, b, 12); const k = MIX.box(x, y, a, b); c.fillStyle = pressed && sound ? ramp(c, 0, k[1], 0, k[1] + k[3], "#ff8a48", "#ffc060", "#ff7038") : ramp(c, 0, k[1], 0, k[1] + k[3], "#d9936c", "#c98058", "#a8623e"); c.fill(); c.strokeStyle = pressed ? "#ff3a30" : "rgba(255,214,180,.45)"; c.lineWidth = pressed ? 4 : 1.5; c.stroke(); if (pressed && sound) glow(c, k[0] + k[2] / 2, k[1] + k[3] / 2, 190, "rgba(255,40,30,.8)");
      MIX.lie(c, x + a / 2, y + b / 2 - 6, (q) => { q.strokeStyle = "#5a1810"; q.lineWidth = 5; q.lineJoin = q.lineCap = "round"; round(q, -58, -42, 116, 66, 20); q.stroke(); q.beginPath(); q.moveTo(-26, 26); q.lineTo(-38, 46); q.lineTo(-4, 26); q.stroke(); q.lineWidth = 6; q.beginPath(); q.moveTo(-30, -9); q.lineTo(30, -9); q.stroke(); for (const s of [-22, 0, 22]) { q.beginPath(); q.moveTo(s, -19); q.lineTo(s, 1); q.stroke(); } text(q, "HUSH", 0, 66, 22, "#5a1810", PLAIN, "center", "bold"); }); }
    const talk = running && sound ? w.voice(t - 2).v : 0, back = running && sound ? w.voice(t).v : 0; for (const [x, y] of [[320, 178], [445, 398]]) { MIX.rect(c, x - 27, y - 58, 56, 122, 8); c.fillStyle = "rgba(0,0,0,.35)"; c.fill(); MIX.rect(c, x - 29, y - 61, 56, 120, 8); const k = MIX.box(x - 29, y - 61, 56, 120); c.fillStyle = ramp(c, 0, k[1], 0, k[1] + k[3], "#4d525c", "#22252d", "#3a3e48", "#14161c"); c.fill(); MIX.rect(c, x - 29, y - 3, 56, 5); c.fillStyle = "#e4e6e6"; c.fill(); }
    for (let i = 0; i < 4; i++) { const v = pressed && i < 2 ? .1 : i < 2 ? talk : back; for (let r = 0; r < 10; r++) { const lit = sound && r < 1 + v * 8.6; MIX.rect(c, [285, 324, 408, 446][i], 645 - r * 15.2, 28, 10); c.fillStyle = r > 8 ? (lit ? "#f05058" : "#6a2830") : r > 5 ? (lit ? "#f0b838" : "#6e5420") : lit ? "#70f080" : "#1f5a30"; c.fill(); } }
    const cue = running ? w.cueNow() : null; for (const [k, p] of Object.entries(DIAMOND)) faces(c, k, ...p, G.fx?.kind === k ? "now" : cue === k ? "cue" : null);
    scope(c, w); SIG.lie(c, 95, 103, (q) => led(q, 0, 0, 11, G.wave.ok < 0 ? "#ff3828" : "#38ff58", true, 66)); { const y = 236 - G.wave.lever * 105; SIG.rect(c, 172, y - 30, 34, 70, 6); c.fillStyle = "rgba(0,0,0,.5)"; c.fill(); SIG.rect(c, 171, y - 35, 34, 70, 6); const k = SIG.box(171, y - 35, 34, 70); c.fillStyle = ramp(c, 0, k[1], 0, k[1] + k[3], "#8a2a30", "#5a1218", "#8a2a30", "#3a0a10"); c.fill(); for (const o of [-14, 0, 14]) { SIG.rect(c, 173, y + o - 1.5, 30, 3); c.fillStyle = "rgba(230,160,160,.45)"; c.fill(); } }
    SPOTS.forEach((s, i) => { const has = G.slots[i] != null, lit = w.powered("tapes"), playing = G.tape != null && G.slots[i] === G.tape, free = w.canPlay(i); TAPE.rect(c, ...s, 4); const k = TAPE.box(...s); const [a, b] = !lit ? ["#262a3e", "#1a1d2e"] : playing ? ["#2f8a48", "#1f6a34"] : free ? ["#c02a34", "#8a1820"] : ["#5a1420", "#3a0a14"]; c.fillStyle = ramp(c, 0, k[1], 0, k[1] + k[3], a, b); c.fill(); if (free || playing) glow(c, k[0] + k[2] / 2, k[1] + k[3] / 2, 90, playing ? "rgba(60,255,100,.45)" : "rgba(255,40,50,.5)");
      TAPE.lie(c, s[0], s[1], (q) => { if (!free && !playing) { q.globalAlpha = .8; q.strokeStyle = "#2a0810"; q.lineWidth = 22; q.beginPath(); q.arc(108, 72, 38, Math.PI, 0); q.stroke(); q.fillStyle = "#2a0810"; q.fillRect(52, 78, 112, 80); q.globalAlpha = 1; } text(q, "ABC"[i], 26, 134, 122, free || playing ? "#f2e8ea" : "#8e7a88", PLAIN); q.fillStyle = has ? (free || playing ? "#f2e8ea" : "#75687c") : "#32202c"; poly(q, [[138, 56], [184, 84], [138, 112]]); q.fill(); }); });
  }
  /** Two waves on a glass with a grid: the white one is the signal, the orange one is ours. */
  function scope(c, w) {
    const W = w.G.wave, t = w.G.t; c.save(); SIG.rect(c, 275, 60, 664, 338, 40); c.fillStyle = "#010103"; c.fill(); {
      c.clip(); c.strokeStyle = "rgba(220,224,226,.62)"; c.lineWidth = 1.5; const bend = (x, y) => [x + (x - 606) * .035 * (1 - ((y - 229) / 169) ** 2) * 1.2, y + (y - 229) * .06 * (1 - ((x - 606) / 332) ** 2)];
      for (const x of [380, 490, 712, 828]) { SIG.line(c, ...Array.from({ length: 13 }, (_, i) => bend(x, 60 + i * 28.2))); c.stroke(); } for (const y of [100, 143, 186, 272, 315, 358]) { SIG.line(c, ...Array.from({ length: 15 }, (_, i) => bend(275 + i * 47.4, y))); c.stroke(); }
      c.setLineDash([5, 6]); c.lineWidth = 2.2; c.strokeStyle = "#f8f8f8"; SIG.line(c, [275, 229], [940, 229]); c.stroke(); c.lineWidth = 3; SIG.line(c, [603, 60], [603, 398]); c.stroke(); c.setLineDash([]);
      const bad = W.ok < 0, one = !bad && W.sig === W.lever, wave = (mid, amp, len, shift, width, color, noisy) => { c.lineWidth = width; c.strokeStyle = color; c.lineJoin = c.lineCap = "round"; SIG.line(c, ...Array.from({ length: 111 }, (_, i) => { const x = 268 + i * 6.2; return [x, mid + Math.sin((x - shift) / len * TAU) * amp + (noisy ? Math.sin(i * 2.7 + t * 31) * 3.4 : 0)]; })); c.stroke(); }, run = t * 60;
      const y = (v) => 229 - v * 105; if (one) { wave(y(W.sig), 46, 126, run, 9, "#c4c8c6"); wave(y(W.sig), 46, 126, run, 4.6, "#2f8a28"); } else { wave(y(W.sig), 48, 104, run * 1.2, 13, "#f8f8f8", bad); wave(y(W.lever), 60, 113, run, 17, "#f08848"); wave(y(W.lever), 60, 113, run, 5, "#2c8420"); }
      if (!bad && W.mended && W.ok < 1.6) { c.globalAlpha = clamp(1.6 - W.ok); c.strokeStyle = "#48e858"; c.lineWidth = 22; c.lineCap = "butt"; SIG.line(c, [470, 220], [570, 320], [770, 130]); c.stroke(); c.globalAlpha = 1; }
    } c.restore(); SIG.rect(c, 275, 60, 664, 338, 40); c.strokeStyle = "rgba(0,0,0,.7)"; c.lineWidth = 3; c.stroke();
  }

  /** Where a hand can press: [name, x, y, width, height] on the frame. */
  const ZONES = [
    ...[1, 2, 3, 4].map((n) => ["cam" + n, ...CAM.box(...KEYS[n])]), ["hush", ...MIX.box(...HUSH)], ["lever", ...SIG.box(150, 40, 74, 396)],
    ...Object.entries(DIAMOND).map(([k, p]) => [k, ...MIX.box(p[0] - 50, p[1] - 50, 100, 100)]), ...SPOTS.map((s, i) => ["play" + i, ...TAPE.box(...s)]),
  ];
  return { base, live, glass, picture, screw, led, text, ZONES, MONITORS, MAIN, OUT, CAM, MIX, SIG, TAPE, SANS, PLAIN, MONO, button };
})();
