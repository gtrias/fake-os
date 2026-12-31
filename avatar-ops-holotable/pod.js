"use strict";
/* The monitor of the pod, in the units of the enlarged frame (1568 x 810), as three windows:
   the camera on the sleeper, the column of stages, and the readings with the big window. */
(function (root) {
  const L = root.GLASS, { clamp, noise } = root.GROUND;
  const PARTS = { cam: [40, 20, 590, 764], column: [652, 26, 256, 754], right: [940, 26, 596, 754] };
  const T = (c, s, x, y, size, fill = "#dff", o = {}) => { c.font = `${o.w || 700} ${size}px ${o.mono ? "ui-monospace, 'DejaVu Sans Mono', Menlo, Consolas, monospace" : "Threshold, 'Arial Narrow', sans-serif"}`; c.textAlign = o.align || "left"; c.fillStyle = fill; c.fillText(s, x, y); };
  const box = (c, x, y, w, h, stroke, fill, lw = 2) => { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x, y, w, h); } };
  const poly = (c, p, stroke, fill, lw = 2) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const pill = (c, x, y, w, h, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, h * .35); c.fill(); };
  const two = (n) => String(Math.floor(n)).padStart(2, "0");
  const clock = (t) => `${two(t / 3600)}:${two(t / 60 % 60)}:${two(t % 60)}.${two(t % 1 * 100)}`;
  const RIM = "#3b9fcb", TEAL = "#2fc0c8";
  /** The two rhythms: heart-like peaks, `rate` a minute, moved by `lag`. */
  const beat = (x, rate, lag) => { const p = (((x * rate / 60 + lag / 100) % 1) + 1) % 1; return Math.exp(-(((p - .40) / .035) ** 2)) - .34 * Math.exp(-(((p - .48) / .035) ** 2)) + .24 * Math.exp(-(((p - .70) / .07) ** 2)); };

  let pics = null;
  function pictures() {
    if (pics) return pics; const s = (k, w, h, st) => L.slice(k, w, h, st);
    return pics = { top: s(3, 370, 270, "rain"), side: s(1, 350, 260, "flakes"), front: s(0, 220, 270, "scan"), here: s(1, 260, 200, "rain"), there: s(2, 260, 200, "rain"), small: [s(0, 80, 90, "scan"), s(1, 90, 80, "heat"), s(2, 90, 80, "scan")] };
  }

  function cam(c, S, now, face) {
    box(c, 47, 62, 568, 712, null, "#0d5a48");
    c.save(); c.beginPath(); c.rect(48, 63, 566, 710); c.clip();
    let g = c.createLinearGradient(48, 0, 614, 0); g.addColorStop(0, "#0b4d3d"); g.addColorStop(.10, "#1c9a70"); g.addColorStop(.24, "#0c5a47"); g.addColorStop(.74, "#0c6a50"); g.addColorStop(.88, "#2cc08a"); g.addColorStop(1, "#0a4a3a"); c.fillStyle = g; c.fillRect(48, 63, 566, 710);
    L.glow(c, 128, 545, 95, "160,255,215", .85); L.glow(c, 535, 520, 90, "160,255,215", .8);
    c.strokeStyle = "#07201d"; c.lineWidth = 24; c.beginPath(); c.moveTo(136, 505); c.quadraticCurveTo(92, 190, 214, 66); c.moveTo(544, 470); c.quadraticCurveTo(590, 190, 470, 66); c.stroke(); c.strokeStyle = "#2a6a62"; c.lineWidth = 3; c.beginPath(); c.moveTo(150, 505); c.quadraticCurveTo(106, 190, 226, 66); c.moveTo(530, 470); c.quadraticCurveTo(576, 190, 458, 66); c.stroke();
    c.fillStyle = "rgba(4,24,22,.7)"; c.fillRect(48, 63, 18, 710); for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(60,170,140,.6)"; c.fillRect(52, 480 + i * 7, 3 + L.lcg(i + 3)() * 9, 2); }
    if (face) c.drawImage(face, 0, 40, 680, 733);
    g = c.createRadialGradient(330, 330, 170, 330, 380, 520); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,22,22,.72)"); c.fillStyle = g; c.fillRect(48, 63, 566, 710);
    /* the lid, seen from inside */
    if (S.lid > 0) { c.fillStyle = "rgba(150,230,210,.16)"; c.fillRect(48, 63, 566 * S.lid, 710); }
    if (S.phase === "scan" && S.ring) { const y = 80 + 620 * S.ring; g = c.createLinearGradient(0, y - 60, 0, y + 8); g.addColorStop(0, "rgba(120,255,220,0)"); g.addColorStop(1, "rgba(180,255,235,.55)"); c.fillStyle = g; c.fillRect(48, y - 60, 566, 68); c.fillStyle = "#d8fff2"; c.fillRect(48, y + 6, 566, 3); }
    c.restore(); box(c, 47, 62, 568, 712, "#2fa8c4", null, 3);
    for (const [x, w, f] of [[60, 42, "#5fb8b4"], [104, 42, "#5fb8b4"], [248, 92, "#62bcb8"], [344, 90, "#62bcb8"]]) pill(c, x, 28, w, 12, f); box(c, 442, 28, 86, 12, "#4a6a70", null, 1.5); for (const x of [158, 170, 182]) { c.fillStyle = "#cfe8e8"; c.fillRect(x, 31, 6, 6); }
    T(c, "POD", 58, 72, 19, "#e8ffff"); T(c, "4", 100, 78, 34, "#ffffff"); T(c, "SLEEPER", 597, 67, 25, "#ffffff", { align: "right" }); T(c, "LINK ROOM, NORTH SHORE", 597, 78, 9, "#bfe", { align: "right" });
    const m = { mono: true }; T(c, `R${S.pulse.toFixed(2).padStart(6, "0")}`, 247, 112, 20, "#e8fff8", m); T(c, `L${S.lag < 0 ? "-" : "+"}${two(Math.abs(S.lag))}.00`, 247, 136, 20, "#e8fff8", m); T(c, "FRONT", 254, 163, 21, "#e8fff8", m);
    T(c, `S${two(S.sync * 100)}%`, 545, 112, 20, "#e8fff8", { mono: true, align: "right" }); T(c, `A${S.lit.filter(Boolean).length}/5`, 545, 136, 20, "#e8fff8", { mono: true, align: "right" }); T(c, "R", 206, 212, 24, "#e8fff8", m); T(c, "L", 555, 168, 24, "#e8fff8", m); T(c, "CARROW ISLE", 78, 98, 13, "#8fd4c4", m); T(c, "cam 1", 78, 126, 13, "#8fd4c4", m);
    g = c.createLinearGradient(0, 170, 0, 402); g.addColorStop(0, "#fff"); g.addColorStop(.6, "#fff"); g.addColorStop(1, "#1d6a80"); c.fillStyle = g; c.fillRect(134, 170, 15, 232);
    c.fillStyle = "rgba(0,8,10,.75)"; c.fillRect(88, 710, 322, 30); T(c, clock(S.link), 93, 724, 13, "#dff4ee", m); T(c, "one night, one link", 93, 737, 11, "#dff4ee", m); if (now % 2 < 1.3) { c.fillStyle = "#f03a1c"; c.fillRect(354, 713, 16, 12); }
    T(c, "QUILL A.", 580, 738, 23, "#ffffff", { align: "right" }); for (const x of [413, 510]) box(c, x, 750, 90, 13, "#3cc0d4", "#0f6f86", 2);
  }

  function column(c, S, now, stage) {
    const P = pictures(), rim = "#5a8fb8"; poly(c, [[659, 32], [899, 32], [899, 775], [690, 775], [690, 562], [659, 532]], rim, "#061a34", 3); box(c, 666, 38, 228, 11, null, "#69c79c"); c.fillStyle = "#0b2f5c"; c.fillRect(666, 458, 228, 108); c.fillRect(696, 562, 198, 206);
    poly(c, [[670, 70], [890, 70], [890, 236], [672, 236]], "#b9c4b0", "#071c36", 2); T(c, "CARROW", 838, 84, 21, "#e8f6ff", { align: "right" }); T(c, "WAYS TO LOOK", 679, 102, 15, "#2f8fe0");
    [["FOLDS", 0], ["HEAT", 1], ["CORE", 2]].forEach(([s, i]) => { const x = 681 + i * 71; box(c, x, 108, 60, 66, i === 0 ? "#b7d8c8" : "#295b80", "#0a2438", 2); c.drawImage(P.small[i], x + 4, 110, 52, 60); T(c, s, x + 30, 187, 12, i ? "#3aa0e8" : "#eff", { align: "center" }); });
    const all = [0, .12, .42, .62, .9, 1][stage] || 0; box(c, 679, 192, 204, 15, "#8c8f6a", "#2c3626", 1.5); c.fillStyle = "#f4e65a"; c.fillRect(680, 193, 202 * all, 13); T(c, "ASLEEP ›  LINK ›  BACK ›", 680, 224, 14, "#cfe4e8");
    T(c, "TIME IN THE LINK", 675, 262, 11, "#9fc4d8"); box(c, 675, 278, 208, 14, "#2f5f88", "#071426", 2); c.fillStyle = "#2f86b0"; c.fillRect(677, 280, clamp(S.link / 60) * 204, 10);
    box(c, 682, 314, 66, 34, "#2c5f88", "#1a0b14", 3); if (S.phase === "there" && S.sync < .4 && now % 1 < .6) { c.fillStyle = "#c82a2a"; c.fillRect(690, 321, 50, 20); } T(c, S.beats.toFixed(2).padStart(7, "0"), 678, 370, 19, "#b98a6c", { w: 500 }); T(c, "BEATS SO FAR", 678, 382, 9, "#a88468");
    ["SCAN", "AREAS", "RHYTHM", "LINK"].forEach((s, i) => { const y = 314 + i * 36, done = stage > i, cur = stage === i; T(c, `STAGE ${i + 1}`, 762, y - 3, 9, "#a9c8d8"); T(c, done ? "DONE" : cur ? "NOW" : "WAITS", 876, y - 3, 9, "#a9c8d8", { align: "right" }); pill(c, 757, y, 124, 18, done ? "#f2dc50" : cur ? "#f08c3c" : i === 3 ? "#1a5aa0" : "#7c4f34"); T(c, s, 764, y + 14, 14, done || cur ? "#2a1a08" : "#e8d8c8"); });
    root.CORE.AREAS.forEach((a, i) => { const y = 478 + i * 11.5, on = S.lit[i]; T(c, a.name.toUpperCase(), 722, y + 9, 10, "#d8ecf4", { align: "right" }); c.fillStyle = "#28d0d4"; c.fillRect(726, y, 105, 10); if (on) { c.fillStyle = i & 1 ? "#f0a830" : "#f0dc3c"; c.fillRect(726, y, 105 * (.72 + .28 * noise(now * .8 + i * 9, i)), 10); } T(c, a.id, 836, y + 9, 10, "#d8ecf4"); }); T(c, "OPEN · SHUT", 776, 551, 11, "#d8ecf4", { align: "center" });
    box(c, 714, 586, 166, 84, "#2f7fae", "#04101e", 2.5); ["HERE", "THERE", "BOTH"].forEach((s, i) => { const y = 606 + i * 25; T(c, s, 806, y + 4, 11, "#cfe6f0", { align: "right" }); for (const x of [828, 857]) { const on = i === 0 || S.sync > .5; c.fillStyle = on ? "#8fd8ec" : "#234a5c"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.strokeStyle = "#1d6a88"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5, now + i, now + i + 4); c.stroke(); } });
    box(c, 714, 678, 166, 76, "#2f7fae", "#04101e", 2.5); [["RATE", (S.rate - 40) / 50], ["LAG", (S.lag + 50) / 100], ["LINK", S.sync], ["CALM", clamp((150 - S.pulse) / 100)], ["LID", 1 - S.lid]].forEach(([s, v], i) => { const y = 685 + i * 13; T(c, s, 736, y + 8, 9, "#cfe6f0", { align: "right" }); c.fillStyle = "#153a50"; c.fillRect(740, y, 88, 8); c.fillStyle = i === 3 ? "#48d08c" : "#7fd0dc"; c.fillRect(740, y, 88 * clamp(v), 8); }); for (const y of [684, 718]) box(c, 838, y, 30, 28, "#2f7fae", "#0a2438", 2);
  }

  const view = [968, 470, 540, 284];
  function right(c, S, now, eyes) {
    const P = pictures(), frame = (x, g0, notch) => { poly(c, [[x, 36], [x + 238, 36], [x + 238, 206], [x + 180, 206], [x + 166, 220], [x, 220]], RIM, g0, 3); c.fillStyle = notch; c.fillRect(x + 6, 40, 200, 11); };
    let g = c.createRadialGradient(1068, 125, 10, 1068, 125, 130); g.addColorStop(0, "#128a94"); g.addColorStop(1, "#03263e"); frame(950, g, "#66d4ec"); g = c.createRadialGradient(1358, 125, 10, 1358, 125, 130); g.addColorStop(0, "#0d8a86"); g.addColorStop(1, "#03263e"); frame(1240, g, "#5fd8a8");
    c.drawImage(P.top, 976, 58, 186, 132); if (S.phase === "open" || S.phase === "closing") c.drawImage(P.front, 1308, 52, 100, 140); else c.drawImage(P.side, 1252, 58, 176, 128);
    for (let i = 0; i < 9; i++) for (const x of [956, 1170]) { c.fillStyle = "#58b8a0"; c.fillRect(x, 66 + i * 14, 9, 1.5); } T(c, "ADA", 962, 211, 12, "#bfe8f0"); T(c, "THE OTHER", 1250, 211, 12, "#bfe8f0"); c.fillStyle = "#0c2f86"; c.fillRect(1318, 200, 102, 10);
    ["#8fd8ec", "#5fc0d8", "#e8705c"].forEach((f, i) => { box(c, 1034 + i * 29, 204, 22, 40, "#4f6470", "#050b10", 2); c.fillStyle = f; c.fillRect(1036 + i * 29, 199, 18, 9); T(c, ["U", "V", "H"][i], 1045 + i * 29, 230, 12, "#dff", { align: "center" }); });
    box(c, 950, 270, 238, 60, RIM, "#04122a", 3); box(c, 1240, 270, 238, 60, RIM, "#04122a", 3);
    for (let i = 0; i < 100; i++) { const n = S.lid === 1 ? .06 : Math.pow(noise(i / 7 + 3, now * .5), 2.2) * 1.5 + .25 * noise(i, now * 2), h = clamp(n) * 38; c.fillStyle = "#1f8f96"; c.fillRect(963 + i * 2.12, 318 - h, 2, h); c.fillStyle = "#cdf4ee"; c.fillRect(963 + i * 2.12, 318 - h * .55, 2, h * .55); }
    c.fillStyle = "#123a90"; c.fillRect(1262, 280, 202, 40); c.fillStyle = "#36c878"; c.fillRect(1246, 276, 12, 48); c.strokeStyle = "#bfe0ff"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 150; i++) { const y = 306 - 22 * beat(i / 60 + now, S.pulse, 0); i ? c.lineTo(1290 + i, y) : c.moveTo(1290 + i, y); } c.stroke(); T(c, String(Math.round(S.pulse)), 1268, 300, 15, "#dff");
    poly(c, [[950, 380], [1292, 380], [1292, 402], [968, 402], [968, 410], [950, 410]], RIM, "#071d38", 2.5); [["BOTH", "#eef4f4"], ["RHYTHM", S.phase === "tune" ? "#f0c83c" : "#2f7fd8"], ["HER EYES", S.phase === "there" || S.phase === "lie" ? "#8fdc3c" : "#1f5f98"]].forEach(([s, f], i) => { pill(c, 1015 + i * 92, 385, 86, 12, f); T(c, s, 1058 + i * 92, 395, 11, "#04222e", { align: "center" }); });
    g = c.createRadialGradient(1300, 640, 30, 1240, 600, 380); g.addColorStop(0, "#0a78ac"); g.addColorStop(1, "#04283f"); box(c, 950, 410, 573, 364, RIM, g, 3.5); c.fillStyle = "#8fdcf0"; c.fillRect(954, 414, 565, 11); T(c, "TWO BODIES, ONE HEAD", 1500, 423, 10, "#063247", { align: "right" });
    for (const [x, w, f] of [[976, 40, "#5fb8b4"], [1019, 40, "#5fb8b4"], [1155, 86, "#c8c03c"], [1340, 80, "#0c3448"]]) pill(c, x, 433, w, 12, f); const [x, y, w, h] = view;
    if (S.phase === "there" || S.phase === "lie") { if (eyes) c.drawImage(eyes, x, y - 14, w, h + 6); box(c, x, y - 14, w, h + 6, "#58c4d8", null, 2); pill(c, x + w - 78, y + h - 34, 68, 18, "rgba(4,34,46,.8)"); T(c, "ENLARGE", x + w - 44, y + h - 20, 13, "#dff", { align: "center" }); return; }
    if (S.phase === "tune") {
      box(c, x, y - 14, w, h + 6, "#58c4d8", "rgba(3,26,44,.75)", 2); c.strokeStyle = "rgba(90,190,210,.22)"; c.lineWidth = 1; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(x + i * 54, y - 14); c.lineTo(x + i * 54, y + h - 8); c.stroke(); }
      for (const [rate, lag, col, lw] of [[S.goal.rate, S.goal.lag, "#f4e04c", 5], [S.rate, S.lag, "#f0ffff", 2.5]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 270; i++) { const v = beat(i / 270 * 4, rate, lag); i ? c.lineTo(x + i * 2, y + 180 - v * 128) : c.moveTo(x, y + 180 - v * 128); } c.stroke(); }
      T(c, "ADA", x + 12, y + 12, 17, "#f0ffff"); T(c, "THE OTHER BODY", x + 56, y + 12, 17, "#f4e04c"); T(c, `${Math.round(S.sync * 100)} %`, x + w - 12, y + 16, 26, S.held ? "#9cff7c" : "#dff", { align: "right" }); if (S.held) { c.fillStyle = "#9cff7c"; c.fillRect(x, y + h - 14, w * clamp(S.held / 2), 6); } return;
    }
    box(c, 985, 465, 236, 285, "#6fc8d8", "rgba(8,56,84,.7)", 2); c.drawImage(P.here, 1034, 494, 136, 106); c.globalAlpha = .35 + .65 * S.sync; c.drawImage(P.there, 1034, 624, 136, 106); c.globalAlpha = 1; for (const q of [506, 604, 706]) { c.fillStyle = "#7f9a70"; c.fillRect(1008, q, 188, 1.5); } T(c, "ADA", 992, 484, 13, "#dff"); T(c, "THE OTHER BODY", 992, 620, 13, "#dff");
    box(c, 1232, 462, 276, 82, "#7fa8b4", "rgba(110,150,166,.55)", 2); T(c, "THIS LINK", 1242, 478, 13, "#eff"); T(c, S.safe === null ? "NOT YET MADE" : S.safe ? "ENDED SAFELY" : "BROKE OFF TOO FAST", 1242, 504, 19, "#ffffff"); T(c, `${clock(S.link).slice(3, 8)} MINUTES THERE`, 1242, 530, 15, "#d8f0f4");
  }
  /** Lines between the windows: only where the three stand side by side. */
  function wires(c) { c.strokeStyle = "#24506e"; c.lineWidth = 3; for (const [a, y, b] of [[618, 31, 950], [618, 268, 655], [618, 285, 655], [902, 268, 950], [902, 285, 950], [1188, 268, 1240]]) { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); } }
  root.POD = { PARTS, view, cam, column, right, wires, beat, clock, T };
})(window);
