// CUTAWAY: the studio of The Evening Lamp, its people, its goat, and the tapes. Everything is drawn here; no film.
// The studio is one place, 1800 x 900. A camera is a window on it, so the four monitors always agree.
"use strict";
const STUDIO = (() => {
  const P = typeof PEN !== "undefined" ? PEN : require("./pen.js"), { ramp, round, poly, clamp, mix, glow } = P, TAU = Math.PI * 2;
  const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
  const FLOOR = 800;

  /* ---- people ---- */
  const WHO = {
    D: { skin: "#eec3a4", shade: "#b77a5f", hair: "#d9d6cf", hair2: "#9a958f", top: "#d59a2a", top2: "#93600f", under: "#f4efe2", legs: "#3b4654", brow: "#8d8881", lip: "#b1483f", style: "bob", glasses: "#7a2e2a" },
    T: { skin: "#a9704c", shade: "#6b3f28", hair: "#2a1d18", hair2: "#120c0a", top: "#5d7f86", top2: "#33515a", under: "#e9e2d2", legs: "#6b4a34", brow: "#1d1412", lip: "#8a4a3c", style: "curls", beard: true, apron: "#efe6d3" },
    I: { skin: "#f0cdb4", shade: "#bd8468", hair: "#8e3a1e", hair2: "#5a200e", top: "#274a3c", top2: "#12291f", under: "#274a3c", legs: "#20242c", brow: "#6b2c17", lip: "#a8443c", style: "bun" },
    M: { skin: "#d9a98a", shade: "#96644a", hair: "#f1efea", hair2: "#b9b6b0", top: "#26364f", top2: "#121b2c", under: "#c8b48a", legs: "#3a3a40", brow: "#cfcac2", lip: "#a2554a", style: "plait" },
  };
  const limb = (c, w, color, ...p) => { c.lineCap = c.lineJoin = "round"; c.lineWidth = w; c.strokeStyle = color; c.beginPath(); c.moveTo(p[0][0], p[0][1]); if (p.length === 3) c.quadraticCurveTo(p[1][0], p[1][1], p[2][0], p[2][1]); else c.lineTo(p[1][0], p[1][1]); c.stroke(); };
  const oval = (c, x, y, a, b, color, turn = 0) => { c.beginPath(); c.ellipse(x, y, a, b, turn, 0, TAU); c.fillStyle = color; c.fill(); };

  /** A head, 80 wide and 104 high, around (0, 0). say: 0 to 1, look: -1 to 1, joy: 0 to 1, shut: eyes closed. */
  function head(c, k, { say = 0, look = 0, joy = .4, shut = 0, tilt = 0, up = 0 } = {}) {
    const f = look * 9;
    c.save(); c.rotate(tilt);
    /* behind the face */
    c.fillStyle = k.hair2;
    if (k.style === "bob") { c.beginPath(); c.moveTo(-46, 32); c.bezierCurveTo(-60, -20, -50, -64, 0, -64); c.bezierCurveTo(50, -64, 60, -20, 46, 32); c.quadraticCurveTo(0, 46, -46, 32); c.fill(); }
    if (k.style === "bun") { oval(c, -10, -62, 21, 19, k.hair); oval(c, -14, -66, 9, 7, "rgba(255,190,140,.25)"); c.beginPath(); c.ellipse(0, -12, 46, 47, 0, 0, TAU); c.fillStyle = k.hair2; c.fill(); }
    if (k.style === "plait") { c.beginPath(); c.ellipse(0, -10, 47, 48, 0, 0, TAU); c.fill(); for (let i = 0; i < 6; i++) oval(c, 41 + Math.sin(i) * 3, 30 + i * 15, 10 - i * .6, 11, i % 2 ? k.hair : k.hair2, .5 * (i % 2 ? 1 : -1)); oval(c, 41, 118, 6, 5, "#a03028"); }
    if (k.style === "curls") for (let i = 0; i < 11; i++) { const a = Math.PI * (1.06 + i * .088); oval(c, Math.cos(a) * 41, -14 + Math.sin(a) * 41, 15, 14, i % 3 ? k.hair2 : k.hair); }
    limb(c, 32, k.shade, [0, 34], [0, 66]);
    /* ears, face */
    oval(c, -40 + f * .3, 0, 7, 12, k.shade); oval(c, 40 + f * .3, 0, 7, 12, k.shade);
    c.beginPath(); c.moveTo(-39, -14); c.bezierCurveTo(-41, 22, -26, 50, 0, 51); c.bezierCurveTo(26, 50, 41, 22, 39, -14); c.bezierCurveTo(37, -58, -37, -58, -39, -14); c.closePath();
    c.fillStyle = ramp(c, -40, -20, 42, 20, k.skin, k.skin, k.shade); c.fill();
    c.save(); c.clip(); c.globalAlpha = .28; oval(c, -20 + f, 17, 12, 8, "#d8583f"); oval(c, 21 + f, 17, 11, 8, "#d8583f"); c.globalAlpha = .25; oval(c, 34, 30, 26, 50, k.shade); c.restore();
    /* beard */
    if (k.beard) { c.beginPath(); c.moveTo(-39, 0); c.bezierCurveTo(-46, 40, -26, 74, 0, 75); c.bezierCurveTo(26, 74, 46, 40, 39, 0); c.bezierCurveTo(33, 24, 22, 17, f, 15); c.bezierCurveTo(-22, 17, -33, 24, -39, 0); c.fillStyle = ramp(c, -40, 0, 40, 30, "#3d2a22", k.hair2); c.fill(); for (let i = 0; i < 9; i++) limb(c, 1.6, "rgba(190,140,110,.22)", [-26 + i * 6.5, 40], [-24 + i * 6.2, 54], [-22 + i * 5.6, 64]); }
    /* eyes */
    for (const s of [-1, 1]) {
      const x = s * 16 + f, y = -4 - up * 2;
      limb(c, 4.2, k.brow, [x - 9, y - 15 - joy * 2 + (s > 0 ? -1 : 1)], [x, y - 19 - joy * 3], [x + 9, y - 15 - joy * 2 + (s > 0 ? 1 : -1)]);
      if (shut > .5) limb(c, 2.6, "#3a2018", [x - 8, y], [x, y + 5], [x + 8, y]);
      else { oval(c, x, y, 8.4, 6.2 - joy * 1.2, "#fbf6ee"); oval(c, x + look * 3.2, y - up, 4.1, 4.3, "#3b2a22"); oval(c, x + look * 3.2 + 1.3, y - 1.6 - up, 1.2, 1.2, "#fff"); limb(c, 2.6, "#3a2018", [x - 9, y - 1], [x, y - 8.4 + joy], [x + 9, y - 1]); }
    }
    if (k.glasses) { c.strokeStyle = k.glasses; c.lineWidth = 3; for (const s of [-1, 1]) { round(c, s * 16 + f - 13, -15, 26, 22, 9); c.stroke(); c.fillStyle = "rgba(255,255,255,.12)"; c.fill(); } limb(c, 3, k.glasses, [f - 3, -6], [f, -9], [f + 3, -6]); limb(c, 2.4, k.glasses, [f + 29, -6], [40, -4]); limb(c, 2.4, k.glasses, [f - 29, -6], [-40, -4]); }
    limb(c, 3, k.shade, [f * 1.3 + 2, -2], [f * 1.5 + 9, 13], [f * 1.3 - 2, 15]);
    /* mouth */
    const mx = f * 1.1, w = 11 + joy * 5;
    if (say > .12) { c.beginPath(); c.moveTo(mx - w, 27 - joy * 2); c.quadraticCurveTo(mx, 24, mx + w, 27 - joy * 2); c.quadraticCurveTo(mx, 31 + say * 17, mx - w, 27 - joy * 2); c.fillStyle = "#4a1512"; c.fill(); c.save(); c.clip(); c.fillStyle = "#f6efe2"; c.fillRect(mx - w, 23, w * 2, 5); oval(c, mx, 37 + say * 5, 7, 5, "#c0544a"); c.restore(); c.strokeStyle = k.lip; c.lineWidth = 2.4; c.stroke(); } else limb(c, 3.4, k.lip, [mx - w, 28 - joy * 3], [mx, 30 + joy * 7], [mx + w, 28 - joy * 3]);
    if (k.style === "plait" || k.style === "bob") { c.globalAlpha = .4; for (const s of [-1, 1]) limb(c, 1.6, k.shade, [s * 28 + f, 1], [s * 32 + f, 4]); c.globalAlpha = 1; }
    /* hair in front */
    const hair = ramp(c, -30, -60, 40, 0, k.hair, k.hair, k.hair2); c.fillStyle = hair;
    if (k.style === "bob") { c.beginPath(); c.moveTo(-44, 28); c.bezierCurveTo(-56, -30, -44, -64, 4, -64); c.bezierCurveTo(48, -62, 54, -20, 45, 28); c.bezierCurveTo(40, 8, 41, -12, 32, -24); c.bezierCurveTo(8, -22, -14, -28, -24, -38); c.bezierCurveTo(-30, -22, -38, -10, -36, 10); c.closePath(); c.fill(); for (let i = 0; i < 5; i++) limb(c, 1.5, "rgba(90,86,82,.35)", [-20 + i * 14, -58 + Math.abs(i - 2) * 2], [-10 + i * 12, -42], [4 + i * 9, -30 + i]); }
    if (k.style === "bun") { c.beginPath(); c.moveTo(-42, 4); c.bezierCurveTo(-50, -48, -20, -62, 2, -60); c.bezierCurveTo(36, -60, 48, -34, 42, 6); c.bezierCurveTo(38, -18, 30, -30, 4, -40); c.bezierCurveTo(-20, -34, -36, -22, -42, 4); c.fill(); limb(c, 1.8, "rgba(255,190,140,.35)", [-34, -28], [-14, -52], [10, -52]); }
    if (k.style === "plait") { c.beginPath(); c.moveTo(-43, 8); c.bezierCurveTo(-50, -46, -24, -61, 0, -60); c.bezierCurveTo(30, -61, 50, -44, 44, 12); c.bezierCurveTo(40, -14, 24, -32, -6, -42); c.bezierCurveTo(-24, -32, -38, -16, -43, 8); c.fill(); for (let i = 0; i < 4; i++) limb(c, 1.4, "rgba(120,116,110,.4)", [-4, -46], [14 + i * 6, -44 + i * 4], [36 + i, -24 + i * 8]); }
    if (k.style === "curls") for (const [x, y, r] of [[-31, -37, 13], [-15, -49, 14], [4, -52, 15], [22, -46, 14], [35, -32, 11]]) { oval(c, x, y, r, r - 2, k.hair); limb(c, 1.6, "rgba(255,210,180,.16)", [x - 6, y - 2], [x, y - 8], [x + 6, y - 2]); }
    c.restore();
  }
  const hand = (c, x, y, k, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); oval(c, 0, 0, 14, 11, k.skin); for (let i = 0; i < 4; i++) limb(c, 5.4, k.skin, [7, -6 + i * 4.4], [17 - Math.abs(i - 1.5) * 1.6, -6 + i * 4.6]); limb(c, 5.6, k.skin, [0, -7], [8, -13]); c.globalAlpha = .4; for (let i = 0; i < 3; i++) limb(c, 1, k.shade, [8, -4 + i * 4.4], [15, -4 + i * 4.5]); c.restore(); };

  /** A person. Seated or standing; hands: two points measured from the neck. */
  function person(c, who, x, y, o = {}) {
    const k = WHO[who], stand = !!o.stand, hands = o.hands || [[-34, 196], [30, 200]], bob = o.bob || 0;
    c.save(); c.translate(x, y); if (o.scale) c.scale(o.scale, o.scale);
    const hip = 232;
    /* legs */
    if (stand) for (const s of [-1, 1]) { limb(c, 46, s < 0 ? k.legs : P_dark(k.legs), [s * 24, hip], [s * 26, 392]); oval(c, s * 28 + 6, 404, 30, 13, "#1b1512"); }
    else for (const s of [-1, 1]) { limb(c, 50, s < 0 ? k.legs : P_dark(k.legs), [s * 26, hip + 14], [s * 48, hip + 38]); limb(c, 38, s < 0 ? k.legs : P_dark(k.legs), [s * 48, hip + 44], [s * 44, 372]); oval(c, s * 46 + (o.boots ? 2 : 6), 388, 32, 14, o.boots ? "#b8902e" : "#1b1512"); if (o.boots) limb(c, 42, "#c89a30", [s * 45, 330], [s * 45, 378]); }
    /* body */
    c.translate(0, bob);
    c.beginPath(); c.moveTo(-24, 58); c.bezierCurveTo(-60, 66, -82, 74, -88, 112); c.bezierCurveTo(-88, 160, -72, 200, -70, 254); c.quadraticCurveTo(0, 272, 70, 254); c.bezierCurveTo(72, 200, 88, 160, 88, 112); c.bezierCurveTo(82, 74, 60, 66, 24, 58); c.closePath();
    c.fillStyle = ramp(c, -88, 60, 92, 150, k.top, k.top, k.top2); c.fill(); c.save(); c.clip();
    if (who === "D") { c.fillStyle = k.under; poly(c, [[-22, 50], [22, 50], [2, 150]]); c.fill(); c.fillStyle = "#e8b451"; poly(c, [[-26, 54], [-52, 84], [-30, 98], [-34, 110], [0, 172], [-4, 150], [-20, 56]]); c.fill(); c.fillStyle = "#b47a1a"; poly(c, [[26, 54], [52, 84], [30, 98], [34, 110], [0, 172], [6, 150], [20, 56]]); c.fill(); oval(c, 0, 196, 5, 5, "#5a3a0a"); oval(c, 0, 226, 5, 5, "#5a3a0a"); round(c, -58, 124, 20, 14, 5); c.fillStyle = "#21577a"; c.fill(); }
    if (who === "T") { for (let i = 0; i < 9; i++) limb(c, 2, "rgba(20,40,46,.28)", [-90, 74 + i * 22], [0, 82 + i * 22], [90, 74 + i * 22]); c.fillStyle = k.under; poly(c, [[-20, 54], [20, 54], [0, 88]]); c.fill(); c.fillStyle = ramp(c, -60, 0, 60, 0, k.apron, "#b7ab93"); round(c, -48, 128, 96, 150, 10); c.fill(); limb(c, 8, k.apron, [-42, 132], [-30, 62]); limb(c, 8, "#c9bda4", [42, 132], [30, 62]); P.dust(c, -48, 130, 96, 100, 26, 5, "rgba(255,255,255,.5)", 5); }
    if (who === "I") { limb(c, 13, "#3c6a57", [-20, 60], [0, 74], [20, 60]); for (let i = 0; i < 6; i++) oval(c, -54 + i * 22, 110 + (i % 2) * 18, 3.4, 3.4, "#e2c46b"); }
    if (who === "M") { c.fillStyle = k.under; poly(c, [[-20, 54], [20, 54], [4, 104], [-4, 104]]); c.fill(); for (let i = 0; i < 5; i++) limb(c, 2, "#8f7a50", [-14, 60 + i * 9], [14, 60 + i * 9]); c.fillStyle = "#33476a"; poly(c, [[-24, 54], [-62, 88], [-22, 124], [-4, 104]]); c.fill(); c.fillStyle = "#1a2740"; poly(c, [[24, 54], [62, 88], [22, 124], [4, 104]]); c.fill(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) oval(c, s * 18, 144 + i * 34, 5.5, 5.5, "#d6b04a"); }
    c.globalAlpha = .3; oval(c, 0, 62, 44, 16, "#000"); c.restore();
    if (o.front) o.front(c);
    /* arms */
    const arms = () => { for (const s of [0, 1]) { const g = s ? 1 : -1, h = hands[s], el = [g * 94, 178 + (h[1] - 196) * .25]; limb(c, 38, s ? k.top2 : k.top, [g * 72, 98], el, [h[0] + g * 14, h[1]]); limb(c, 2, "rgba(0,0,0,.22)", [g * 62, 122], [el[0] - g * 16, el[1] - 6], [h[0] + g * 10, h[1] - 16]); hand(c, h[0], h[1], k, s ? Math.PI + .2 : -.2); } };
    const held = () => o.hold && o.hold(c, hands);
    if (o.over) c.translate(0, 0), head(c, k, o), arms(), held(); else arms(), held(), head(c, k, o);
    c.restore();
  }
  const P_dark = (hex) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * .68).toString(16).padStart(2, "0")).join("");

  /* ---- things ---- */
  function goat(c, x, y, { t = 0, walk = 0, left = true, ribbon = 0, lie = 0, chew = 0 } = {}) {
    c.save(); c.translate(x, y + lie * 34); if (!left) c.scale(-1, 1); const sw = (i) => Math.sin(t * 9 + i * 1.7) * 13 * walk, b = "#efe7d8", s = "#b4a68e";
    if (lie < .5) for (const [i, lx] of [[0, -44], [1, -28], [2, 36], [3, 52]]) { limb(c, 13, i % 2 ? s : b, [lx, -52], [lx + sw(i), -6]); oval(c, lx + sw(i) - 3, -3, 9, 6, "#3b2f28"); }
    oval(c, 4, -78, 72, 36, ramp(c, 0, -110, 0, -40, "#fbf5e9", s)); for (let i = 0; i < 7; i++) limb(c, 3, "rgba(120,104,80,.25)", [-40 + i * 14, -58], [-38 + i * 14, -48], [-42 + i * 14, -42]);
    oval(c, 34, -84, 26, 20, "#7a5236"); limb(c, 9, b, [72, -92], [90, -112 + Math.sin(t * 7) * 6]);
    limb(c, 30, b, [-54, -92], [-78, -132]); c.save(); c.translate(-88, -146); c.rotate(-.12 + Math.sin(t * 2.1) * .06);
    limb(c, 8, "#8b7a60", [8, -20], [22, -44], [34, -46]); limb(c, 8, "#a08e70", [-2, -22], [8, -48], [20, -54]);
    c.beginPath(); c.moveTo(18, -20); c.bezierCurveTo(6, -34, -20, -26, -34, 6); c.bezierCurveTo(-42, 22, -30, 30, -18, 24); c.bezierCurveTo(4, 20, 22, 8, 18, -20); c.fillStyle = ramp(c, 0, -30, 0, 28, "#fff9ee", s); c.fill();
    oval(c, 28, -10, 19, 8, "#7a5236", .5); oval(c, -7, -8, 5, 5.4, "#e2b84a"); oval(c, -7, -8, 4.6, 1.8, "#1c120c"); oval(c, -34, 10, 2.6, 2, "#5a4038"); limb(c, 2, "#8a6a5a", [-34, 19], [-26, 19 + Math.sin(t * 8) * 2 * chew], [-17, 16]); limb(c, 6, b, [-20, 26], [-22, 42]);
    if (ribbon) { limb(c, 7, "#c23a3a", [-36, 18], [-60, 34 + Math.sin(t * 5) * 5], [-52, 62]); limb(c, 7, "#e05a4c", [-34, 18], [-22, 44], [-34, 66 + Math.sin(t * 4) * 5]); } c.restore(); c.restore();
  }
  function cake(c, x, y, { cloth = 0, candles = 0, t = 0 } = {}) {
    c.save(); c.translate(x, y);
    oval(c, 0, 0, 62, 13, "#cfc7b6"); oval(c, 0, -4, 60, 12, "#f8f2e4");
    for (let i = 0; i < 5; i++) { const w = 44 - i * 5, yy = -8 - i * 26; c.fillStyle = i % 2 ? ramp(c, -w, 0, w, 0, "#d8483c", "#c23a30", "#7e1d1a") : ramp(c, -w, 0, w, 0, "#fffaf0", "#f6eddc", "#b7a88e"); c.beginPath(); c.moveTo(-w, yy); c.lineTo(-w + 4, yy - 26); c.lineTo(w - 4, yy - 26); c.lineTo(w, yy); c.quadraticCurveTo(0, yy + 12, -w, yy); c.fill(); for (let k = -3; k <= 3; k++) oval(c, k * w / 3.4, yy + 2 + (3 - Math.abs(k)) * 1.2, 5, 5, "#fffaf0"); }
    c.fillStyle = "#2f2a2a"; c.fillRect(-16, -160, 32, 24); c.fillStyle = "#ffe49a"; c.fillRect(-12, -157, 24, 18); poly(c, [[-22, -160], [22, -160], [0, -182]]); c.fillStyle = "#c23a30"; c.fill(); glow(c, 0, -148, 50, "rgba(255,220,130,.8)", .7);
    if (candles) for (let i = 0; i < 7; i++) { const a = -48 + i * 16; limb(c, 5, "#f4ead2", [a, -2 + Math.abs(i - 3) * -1], [a, -24]); oval(c, a, -32, 3.4, 7 + Math.sin(t * 9 + i) * 1.4, "#ffd35a"); glow(c, a, -32, 26, "rgba(255,190,80,.8)", .6); }
    if (cloth > 0) { c.beginPath(); c.moveTo(-14, -188); c.bezierCurveTo(-40, -150, -66, -60, -78, 8); for (let i = 0; i <= 6; i++) c.quadraticCurveTo(-78 + i * 24, i % 2 ? 20 : 4, -66 + i * 24, 8); c.bezierCurveTo(66, -60, 40, -150, 14, -188); c.quadraticCurveTo(0, -196, -14, -188); c.fillStyle = ramp(c, -70, 0, 74, 0, "#dfe7ea", "#b7c6cd", "#6f8089"); c.fill(); for (let i = 0; i < 5; i++) limb(c, 3, "rgba(60,80,90,.3)", [-16 + i * 8, -180], [-34 + i * 17, -90], [-52 + i * 26, 4]); }
    c.restore();
  }
  const FLAGS = ["#d8483c", "#e8a92e", "#2f7f86", "#f2ead8"];
  /** The banner between two points. open: 0 rolled up, 1 with all its letters. */
  function banner(c, x0, y0, x1, y1, open, t = 0) {
    const n = 14, text = "THANK YOU MAUD"; c.save(); c.lineWidth = 4; c.strokeStyle = "#8a5a3a";
    const pt = (i) => { const u = i / n; return [mix(x0, x1, u), mix(y0, y1, u) + Math.sin(u * Math.PI) * 26 * open + Math.sin(t * 1.5 + i) * 1.2 * open]; };
    if (open < .05) { limb(c, 20, "#c9bda4", [x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 + 8], [x1, y1]); limb(c, 20, "#efe6d3", [x0, y0 - 3], [(x0 + x1) / 2, (y0 + y1) / 2 + 4], [x1, y1 - 3]); for (const u of [.2, .5, .8]) { const x = mix(x0, x1, u), y = mix(y0, y1, u) + 3; limb(c, 7, "#c23a3a", [x - 4, y - 14], [x + 4, y + 14]); } c.restore(); return; }
    c.beginPath(); for (let i = 0; i <= n; i++) { const p = pt(i); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke();
    const w = Math.hypot(x1 - x0, y1 - y0) / n, h = w * 1.5 * open;
    for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1); if (text[i] === " ") continue; c.save(); c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); poly(c, [[-w * .46, 0], [w * .46, 0], [w * .46, h], [0, h * 1.18], [-w * .46, h]]); c.fillStyle = FLAGS[i % 3]; c.fill(); c.scale(1, open); P.letters(c, text[i], -w * .24, h * .22 / Math.max(open, .1), w * .68, "#fff8e8"); c.restore(); }
    c.restore();
  }
  function squeeze(c, x, y, t, on) { // the accordion
    const w = 52 + (on ? Math.sin(t * 2.6) * 20 : 0); c.save(); c.translate(x, y); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#7d1f24" : "#d8b26a"; const u = -w + i * w * 2 / 9; c.beginPath(); c.moveTo(u, -40 + (i % 2) * 5); c.lineTo(u + w * 2 / 9 + 1, -40 + ((i + 1) % 2) * 5); c.lineTo(u + w * 2 / 9 + 1, 42 - ((i + 1) % 2) * 5); c.lineTo(u, 42 - (i % 2) * 5); c.fill(); }
    for (const s of [-1, 1]) { round(c, s > 0 ? w : -w - 30, -46, 30, 94, 6); c.fillStyle = ramp(c, 0, -46, 0, 48, "#a5282c", "#5e1216"); c.fill(); for (let i = 0; i < 7; i++) { if (s < 0) { round(c, -w - 26, -40 + i * 12, 14, 10, 2); c.fillStyle = "#f3ecdb"; c.fill(); } else oval(c, w + 10 + (i % 2) * 9, -36 + i * 12, 3, 3, "#f3ecdb"); } } c.restore();
  }

  /* ---- the set: painted once ---- */
  function set(c, night) {
    c.fillStyle = ramp(c, 0, 0, 0, 660, "#1f3f4a", "#3c7078", "#5b8f8d"); c.fillRect(0, 0, 1800, 680);
    const r = P.dice(9);
    for (let i = 0; i < 46; i++) { const x = i * 40; c.fillStyle = `rgba(0,14,22,${.05 + (i % 2) * .08})`; c.fillRect(x, 0, 20, 560); }
    for (let x = 60; x < 1800; x += 80) for (let y = 40; y < 540; y += 90) { const yy = y + (x / 80 % 2 ? 0 : 45); c.save(); c.translate(x, yy); c.rotate(.6); oval(c, 0, 0, 9, 3, "rgba(240,214,150,.16)"); oval(c, 0, 9, 7, 2.6, "rgba(240,214,150,.12)"); c.restore(); }
    c.fillStyle = ramp(c, 0, 556, 0, 684, "#5b3423", "#7a4a30", "#3c2016"); c.fillRect(0, 556, 1800, 128); for (let x = 0; x < 1800; x += 90) { c.strokeStyle = "rgba(20,8,4,.5)"; c.lineWidth = 3; c.strokeRect(x + 10, 574, 70, 88); } c.fillStyle = "#a06a44"; c.fillRect(0, 550, 1800, 9);
    /* window with the bay and the lighthouse */
    c.fillStyle = "#6a3f28"; c.fillRect(252, 150, 236, 300); c.fillStyle = ramp(c, 0, 164, 0, 440, "#0e1c3e", "#3a3f70", "#c9706a"); c.fillRect(266, 164, 208, 272); c.fillStyle = "#16294a"; c.fillRect(266, 374, 208, 62); for (let i = 0; i < 16; i++) { c.fillStyle = "rgba(230,150,130,.35)"; c.fillRect(270 + r() * 190, 378 + r() * 52, 8 + r() * 22, 1.6); }
    poly(c, [[380, 392], [402, 352], [440, 344], [474, 356], [474, 398]]); c.fillStyle = "#101a2c"; c.fill(); poly(c, [[424, 346], [428, 268], [444, 268], [449, 346]]); c.fillStyle = "#e9e2d2"; c.fill(); for (let i = 0; i < 2; i++) { c.fillStyle = "#b03a34"; c.fillRect(425 + i, 326 - i * 34, 23 - i * 3, 15); } c.fillStyle = "#2a2430"; c.fillRect(427, 252, 18, 17); poly(c, [[423, 252], [449, 252], [436, 240]]); c.fill();
    c.strokeStyle = "#7d4c32"; c.lineWidth = 8; c.beginPath(); c.moveTo(370, 164); c.lineTo(370, 436); c.moveTo(266, 290); c.lineTo(474, 290); c.stroke(); for (const [x, s] of [[236, 1], [506, -1]]) { c.beginPath(); c.moveTo(x - s * 26, 122); c.lineTo(x + s * 44, 122); c.quadraticCurveTo(x + s * 34, 300, x + s * 6, 480); c.lineTo(x - s * 26, 480); c.fillStyle = ramp(c, x - 30, 0, x + 40, 0, "#8d2f33", "#b8474a", "#6b1f26"); c.fill(); } limb(c, 10, "#c79a4a", [196, 122], [548, 122]);
    /* shelves */
    for (const [x, y, w] of [[600, 210, 130], [600, 330, 130]]) { let u = x + 6; while (u < x + w - 16) { const bw = 8 + r() * 11, bh = 40 + r() * 30; c.fillStyle = ["#a33b32", "#d3a044", "#2c5f66", "#e2d7bf", "#5a3a52"][Math.floor(r() * 5)]; c.fillRect(u, y - bh, bw, bh); c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(u + bw - 2, y - bh, 2, bh); u += bw + 1; } c.fillStyle = "#8a5a3a"; c.fillRect(x, y, w, 10); c.fillStyle = "rgba(0,0,0,.3)"; c.fillRect(x, y + 10, w, 6); }
    /* pictures of boats */
    for (const [x, y] of [[1290, 250], [1396, 290]]) { c.fillStyle = "#c79a4a"; c.fillRect(x, y, 84, 66); c.fillStyle = "#cfe0dc"; c.fillRect(x + 7, y + 7, 70, 52); c.fillStyle = "#3f7f8a"; c.fillRect(x + 7, y + 42, 70, 17); poly(c, [[x + 24, y + 44], [x + 60, y + 44], [x + 52, y + 52], [x + 30, y + 52]]); c.fillStyle = "#a33b32"; c.fill(); poly(c, [[x + 42, y + 14], [x + 42, y + 42], [x + 60, y + 42]]); c.fillStyle = "#fff8e8"; c.fill(); }
    /* door */
    c.fillStyle = "#4a2a1c"; c.fillRect(1548, 196, 200, 500); c.fillStyle = "#0b1020"; c.fillRect(1564, 212, 168, 484);
    /* floor */
    c.fillStyle = ramp(c, 0, 680, 0, 900, "#5a3524", "#8a5a3a", "#5d3a26"); c.fillRect(0, 680, 1800, 220); for (let i = 0; i < 13; i++) { c.strokeStyle = "rgba(30,12,6,.45)"; c.lineWidth = 2; c.beginPath(); const y = 684 + i * i * 1.5; c.moveTo(0, y); c.lineTo(1800, y); c.stroke(); }
    oval(c, 790, 806, 470, 62, "#7e2a30"); oval(c, 790, 804, 440, 54, "#a83e3c"); oval(c, 790, 804, 400, 46, "#8a2f34"); c.setLineDash([16, 12]); c.strokeStyle = "#e6c273"; c.lineWidth = 4; c.beginPath(); c.ellipse(790, 804, 420, 50, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  function chair(c, x, color, dark) { c.save(); c.translate(x, 0); round(c, -112, 440, 224, 260, 56); c.fillStyle = ramp(c, -112, 440, 112, 700, color, color, dark); c.fill(); for (let i = 0; i < 6; i++) oval(c, -60 + (i % 3) * 60, 490 + Math.floor(i / 3) * 56, 5, 5, dark); round(c, -124, 640, 248, 84, 26); c.fillStyle = ramp(c, 0, 640, 0, 724, color, dark); c.fill(); for (const s of [-1, 1]) { round(c, s * 124 - 27, 566, 54, 158, 26); c.fillStyle = ramp(c, s * 124 - 27, 0, s * 124 + 27, 0, color, dark); c.fill(); c.fillStyle = "#2a1610"; c.fillRect(s * 104 - 7, 720, 14, 74); } c.restore(); }

  /* ---- what is where, at a moment of the evening ---- */
  function scene(w, t) {
    const G = w.G, m = w.moment(t), p = m.part, s = m.s, z = { t, m, goat: null, banner: 0, held: null, cake: null, lit: 1, crowd: 0, maud: null, door: 0, lampOn: 1, fx: G.fx && t >= G.fx.t && t < G.fx.t + 2.4 ? G.fx.kind : null, power: 1 };
    if (p === "one") {
      if (s > 8 && s < 17.5) z.held = { up: ease((s - 14.5) / 2.5) }; z.up = s >= 17.5;
      if (s > 39) { const x = s < 47 ? mix(1690, 1230, ease((s - 39.5) / 7)) : s < 62 ? 1230 : mix(1230, 690, ease((s - 62) / 6)); z.goat = { x, walk: (s < 46.5 && s > 39.5) || (s > 62 && s < 68) ? 1 : 0, ribbon: s > 50.4 && s < 66 ? 1 : 0, lie: ease((s - 69) / 1.5) }; }
      z.door = s > 38.5 && s < 43 ? 1 : 0;
      z.banner = s > 50.6 && s < 62 ? ease((s - 50.6) / .9) * (1 - ease((s - 60.8) / 1.1)) : 0;
    } else z.up = !!p;
    if (p === "two") {
      z.goat = { x: 690, walk: 0, lie: 1 }; if (s < 6) z.lampOn = Math.sin(s * 13) * Math.sin(s * 5) > -.3 ? 1 : .15;
      if (s > 8.6 && s < 17.6) z.held = { up: ease((s - 15) / 2.4), again: 1 };
      if (s > 23.5) z.cake = { x: mix(170, 772, ease((s - 24) / 9)), cloth: ease((s - 35) / 1.6) };
      z.nod = s > 18.5 && s < 23;
      if (s > w_len.two) { z.lit = 0; z.lampOn = 0; }
    }
    if (p === "two" && G.phase === "dark" && t >= G.tripped) { z.lit = 0; z.lampOn = 0; z.maud = { x: 1642, stand: 1, lantern: 1 }; z.door = 1; }
    if (p === "three") {
      z.lit = .14 + .86 * ease((s - 4.2) / .8); z.lampOn = s > 4.6 ? 1 : 0; z.lamp4 = 1; z.goat = { x: 690, walk: 0, lie: s < 20 ? 1 : 0, chew: 1, ribbon: s > 20 ? 1 : 0 }; z.banner = ease((s - 4.4) / .7); z.cake = { x: 772, cloth: 1 - ease((s - 4.4) / .7), candles: G.shown === 0 }; z.door = s < 7 || s > 21 ? 1 : 0;
      z.maud = s < 8 ? { x: 1642, stand: 1, lantern: 1 } : s < 13 ? { x: mix(1642, 1222, ease((s - 8) / 4.6)), stand: 1, lantern: 1, walk: 1 } : { x: 1222, stand: 0 }; z.crowd = ease((s - 21) / 3); z.joy = s > 4.4;
    }
    return z;
  }
  const w_len = { two: 46.99 };
  const blink = (t, k) => ((t * .27 + k * .37) % 1 < .035 ? 1 : 0);

  let painted = null;
  const backdrop = () => { if (painted) return painted; painted = document.createElement("canvas"); painted.width = 2340; painted.height = 1170; const c = painted.getContext("2d"); c.scale(1.3, 1.3); set(c); return painted; };

  /** Paints the studio through a window [x, y, width, height] into a picture of pw x ph points. */
  function shoot(c, w, z, view, pw, ph) {
    const [vx, vy, vw, vh] = view, t = z.t, m = z.m, b = m.beat, k = pw / vw, sees = (x, r) => x + r > vx && x - r < vx + vw;
    c.save(); c.scale(k, ph / vh); c.translate(-vx, -vy); c.drawImage(backdrop(), 0, 0, 1800, 900);
    const speaks = (id) => (b && b.w === id && b.w !== "I" && w.voice(t).v > .1 ? w.voice(t).v : 0), listens = b && !b.note ? b.w : null, party = z.joy ? 1 : 0;
    /* the light of the lighthouse, and its nod */
    if (sees(436, 180)) { const a = t * .7, on = Math.abs(Math.cos(a)); c.save(); c.beginPath(); c.rect(266, 164, 208, 272); c.clip(); glow(c, 436, 260, 26 + on * 34, "rgba(255,236,170,.95)", .5 + on * .5); c.globalAlpha = .2 + .3 * on; c.fillStyle = "#ffeeb0"; const dy = z.nod ? Math.sin(t * 4) * 26 : 0; poly(c, [[436, 258], [250, 236 + dy], [250, 272 + dy]]); c.fill(); c.restore(); }
    /* the evening lamp */
    if (sees(1130, 130)) { limb(c, 9, "#c79a4a", [1130, 300], [1130, 796]); oval(c, 1130, 798, 46, 10, "#8d6a2c"); poly(c, [[1088, 214], [1172, 214], [1204, 306], [1056, 306]]); c.fillStyle = z.lampOn > .5 ? ramp(c, 0, 214, 0, 306, "#ffdf96", "#fff3c4") : "#8a7a58"; c.fill(); c.fillStyle = "#b8474a"; c.fillRect(1054, 302, 152, 6); if (z.lampOn > .5) glow(c, 1130, 268, 260, "rgba(255,196,96,.55)", .8); }
    /* the roll above the chairs, or the banner in full */
    if (z.up && !z.held) banner(c, 800, z.banner > 0 ? 96 : 84, 1240, 90, z.banner, t);
    /* the door */
    if (sees(1640, 130)) { if (z.door) { c.fillStyle = "#141a30"; c.fillRect(1564, 212, 168, 484); for (let i = 0; i < 9; i++) oval(c, 1576 + i * 37 % 150, 230 + i * 53 % 200, 1.6, 1.6, "#fff"); poly(c, [[1564, 212], [1534, 190], [1534, 740], [1564, 696]]); c.fillStyle = "#8a4a30"; c.fill(); } else { c.fillStyle = ramp(c, 1564, 0, 1732, 0, "#a35a38", "#7a3f28"); c.fillRect(1564, 212, 168, 484); c.strokeStyle = "#5a2a1a"; c.lineWidth = 5; c.strokeRect(1584, 236, 128, 180); c.strokeRect(1584, 446, 128, 220); oval(c, 1712, 440, 8, 8, "#e6c273"); round(c, 1596, 250, 104, 40, 4); c.fillStyle = "#f2ead8"; c.fill(); P.letters(c, "STUDIO", 1604, 262, 14, "#a33b32"); } }
    /* neighbours */
    if (z.crowd > 0) { const n = w.neighbours(), r = P.dice(4); for (let i = 0; i < n; i++) { const x = 330 + i * 1180 / n + r() * 26, col = ["#b8474a", "#d59a2a", "#2f7f86", "#6a4a6e", "#4a6a3a", "#c8703a"][i % 6], sk = ["#eec3a4", "#8a5a3c", "#c98f6a", "#f0cdb4", "#6b4430"][Math.floor(r() * 5)], hop = Math.abs(Math.sin(t * 4 + i * 1.3)) * 14, y = 372 + (1 - z.crowd) * 420 - hop + (i % 2) * 24; if (!sees(x, 80)) { r(); continue; } limb(c, 80, col, [x, y + 92], [x, y + 330]); const up = i % 3 === 0; limb(c, 24, col, [x - 34, y + 74], [x - 56, y + (up ? 20 : 120)], [x - (up ? 46 : 30), y - (up ? 34 : -150)]); limb(c, 24, col, [x + 34, y + 74], [x + 58, y + 30], [x + 48, y - 30]); oval(c, x + 48, y - 36, 11, 12, sk); if (up) oval(c, x - 46, y - 40, 11, 12, sk); oval(c, x, y - 6, 34, 38, ["#2a1d18", "#8e8a84", "#7a4a26", "#d9c08a"][i % 4]); oval(c, x, y + 6, 28, 33, sk); limb(c, 3, "#2a1a14", [x - 13, y + 1], [x - 9, y - 3], [x - 5, y + 1]); limb(c, 3, "#2a1a14", [x + 5, y + 1], [x + 9, y - 3], [x + 13, y + 1]); c.beginPath(); c.arc(x, y + 14, 10, 0, Math.PI); c.fillStyle = "#6a1f1a"; c.fill(); if (w.G.shown === 1 && i === 1) umbrella(c, x + 48, y - 40); } }
    /* Ines */
    if (sees(1440, 190)) { const play = b && b.w === "I", up = z.held ? z.held.up : 0; if (z.held) { person(c, "I", 1450, 392 - up * 4, { stand: true, hands: [[-108, 40 - up * 130], [96, 46 - up * 130]], look: Math.sin(t) * .5, joy: .7, shut: blink(t, 3), tilt: Math.sin(t * 1.3) * .04 }); banner(c, mix(1306, 1270, up), mix(438, 190, up), mix(1590, 1560, up), mix(444, 196, up), 1 - up * .96, t); } else { round(c, 1386, 650, 128, 26, 8); c.fillStyle = "#4a2a1c"; c.fill(); for (const x of [1398, 1492]) { c.fillStyle = "#38201a"; c.fillRect(x, 676, 12, 120); } const w0 = 52 + (play ? Math.sin(t * 2.6) * 20 : 0); person(c, "I", 1450, 412, { hands: [[-w0 - 16, 172], [w0 + 16, 172]], look: play ? Math.sin(t * .9) * .5 : -.7, joy: play || party ? .9 : .5, shut: play ? (Math.sin(t * .8) > -.2 ? 1 : 0) : blink(t, 3), tilt: play ? Math.sin(t * 2.6) * .09 : .03, bob: play ? Math.abs(Math.sin(t * 5.2)) * 3 : 0, front: (q) => squeeze(q, 0, 172, t, play) }); if (play) for (let i = 0; i < 3; i++) { const u = (t * .4 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI); const nx = 1540 + Math.sin(u * 5 + i) * 20 + i * 14, ny = 520 - u * 170; oval(c, nx, ny, 8, 6, "#ffe6a8", -.4); limb(c, 3, "#ffe6a8", [nx + 7, ny], [nx + 7, ny - 26]); c.globalAlpha = 1; } } }
    /* the two chairs and who sits there */
    if (sees(520, 200)) { chair(c, 520, "#2f6d74", "#173c44"); const v = speaks("D"), g = v ? Math.sin(t * 3.1) : 0, shocked = m.part === "one" && m.s > 51 && m.s < 60; person(c, "D", 520, 408, { say: v, look: listens === "D" ? Math.sin(t * .5) * .25 : listens === "I" ? .9 : .65, joy: shocked ? .1 : party ? 1 : .55, shut: blink(t, 0), tilt: Math.sin(t * .9) * .04 + (v ? g * .03 : 0), bob: Math.sin(t * 1.7) * 1.4, up: shocked ? 2 : 0, hands: [[-40 - (v ? 16 + g * 10 : 0), 200 - (v ? 26 + g * 18 : 0)], [34, 204]], hold: (q, h) => { q.save(); q.translate(h[1][0] - 4, h[1][1] - 14); q.rotate(-.1); q.fillStyle = "#f8f2e4"; q.fillRect(-34, -44, 62, 46); for (let i = 0; i < 4; i++) { q.fillStyle = "rgba(60,60,80,.4)"; q.fillRect(-28, -37 + i * 9, 48 - i % 2 * 14, 2.6); } q.restore(); } }); }
    if (sees(1000, 210)) { chair(c, 1000, "#b5683a", "#6a3418"); const v = speaks("T"), g = v ? Math.sin(t * 2.7) : 0, oops = b && b.bad && m.b > b.bad[1] - .3 && m.b < b.bad[1] + 1.4; person(c, "T", 1000, 402, { say: v, look: listens === "T" ? -.25 + Math.sin(t * .6) * .3 : listens === "I" ? .9 : listens === "M" ? .8 : -.7, joy: oops ? 0 : party ? 1 : .6, shut: blink(t, 1), tilt: Math.sin(t * .8 + 1) * .05, bob: Math.sin(t * 1.5 + 1) * 1.6, over: oops && b.w === "T", hands: oops && b.w === "T" ? [[-15, 33], [15, 38]] : [[-36 - (v ? 20 + g * 14 : 0), 198 - (v ? 50 + g * 22 : 0)], [36 + (v ? 14 - g * 10 : 0), 200 - (v ? 40 - g * 24 : 0)]] }); }
    /* Maud */
    if (z.maud && sees(z.maud.x, 190)) { const u = z.maud, v = speaks("M"); if (!u.stand) { round(c, u.x - 70, 640, 140, 28, 10); c.fillStyle = "#4a2a1c"; c.fill(); for (const x of [-60, 48]) { c.fillStyle = "#38201a"; c.fillRect(u.x + x, 668, 12, 126); } } person(c, "M", u.x, u.stand ? 396 + (u.walk ? Math.abs(Math.sin(t * 5)) * 5 : 0) : 414, { stand: !!u.stand, boots: w.G.shown === 3 && !u.stand, say: v, look: listens === "D" ? -.9 : -.45, joy: party ? 1 : .5, shut: blink(t, 2), tilt: Math.sin(t * .8) * .04, hands: u.lantern ? [[-66, 150], [40, 214]] : [[-30, 206], [30 + (v ? 14 : 0), 204 - (v ? 40 + Math.sin(t * 3) * 18 : 0)]], hold: u.lantern ? (q, h) => { q.save(); q.translate(h[0][0] - 4, h[0][1] + 14); q.strokeStyle = "#3a3a40"; q.lineWidth = 4; q.beginPath(); q.arc(0, 8, 15, Math.PI, 0); q.stroke(); q.fillStyle = "#ffe08a"; q.fillRect(-14, 12, 28, 38); q.strokeRect(-14, 12, 28, 38); q.fillStyle = "#3a3a40"; q.fillRect(-19, 50, 38, 9); q.fillRect(-17, 5, 34, 8); glow(q, 0, 30, 90, "rgba(255,206,110,.9)"); q.restore(); } : null }); }
    /* the low table */
    if (sees(772, 160)) { if (!z.cake || z.cake.x > 760) { oval(c, 772, 700, 128, 24, "#3c2016"); oval(c, 772, 694, 128, 24, "#9a6240"); for (const x of [690, 846]) { c.fillStyle = "#4a2a1c"; c.fillRect(x, 706, 12, 86); } teapot(c, w.G.shown === 2 && m.part === "three" ? 846 : 700, 688, w.G.shown === 2 && m.part === "three" ? 1.5 : 1, t); } if (m.part === "three" && w.G.shown === 4) { c.fillStyle = "#3f7a4a"; c.fillRect(640, 634, 44, 58); P.letters(c, "KELP", 645, 654, 9, "#fff"); } }
    if (z.cake && sees(z.cake.x, 90)) { if (z.cake.x < 760) { c.fillStyle = "#b9b4a8"; c.fillRect(z.cake.x - 72, 690, 144, 10); c.fillRect(z.cake.x - 66, 760, 132, 8); for (const s of [-60, 54]) { c.fillRect(z.cake.x + s, 694, 6, 92); oval(c, z.cake.x + s + 3, 792, 9, 9, "#2a2a2e"); } } cake(c, z.cake.x, 690, { cloth: z.cake.cloth, candles: z.cake.candles, t }); }
    if (z.goat && sees(z.goat.x, 130)) goat(c, z.goat.x, FLOOR + 26, { t, ...z.goat });
    /* what the desk plays reaches the people */
    if (z.fx === "clap" || (z.joy && m.s > 4.6 && m.s < 9)) { const r = P.dice(3); for (let i = 0; i < 44; i++) { const x = vx + r() * vw, u = (r() + t * .22) % 1; c.save(); c.translate(x + Math.sin(t * 2 + i) * 14, vy + u * vh); c.rotate(t * 2 + i); c.fillStyle = FLAGS[i % 4]; c.fillRect(-vw / 130, -vw / 240, vw / 65, vw / 120); c.restore(); } }
    /* light */
    if (z.lit < 1) { c.globalCompositeOperation = "multiply"; c.globalAlpha = 1 - z.lit; c.fillStyle = "#10142e"; c.fillRect(vx, vy, vw, vh); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; if (z.maud?.lantern) { const lx = z.maud.x - 70, ly = 590; glow(c, lx, ly, 330, "rgba(255,170,70,.55)", 1 - z.lit); glow(c, lx, ly, 70, "rgba(255,230,160,.9)", 1 - z.lit); } }
    c.restore();
  }
  function teapot(c, x, y, k, t) { c.save(); c.translate(x, y); c.scale(k, k); limb(c, 8, "#d8e2de", [22, -22], [44, -26], [46, -40]); c.strokeStyle = "#a9bab4"; c.lineWidth = 6; c.beginPath(); c.arc(-26, -22, 13, 1.2, 5); c.stroke(); oval(c, 0, -20, 28, 22, ramp(c, -28, 0, 28, 0, "#f6fbf8", "#8fa39c")); oval(c, 0, -42, 12, 4, "#b8474a"); oval(c, 0, -47, 4, 4, "#b8474a"); for (const s of [58, 92]) { c.fillStyle = "#f2ead8"; round(c, s, -14, 22, 14, 4); c.fill(); } c.globalAlpha = .3; for (let i = 0; i < 2; i++) limb(c, 4, "#fff", [48 + i * 6, -46], [54 + i * 8 + Math.sin(t * 2 + i) * 6, -62], [48 + i * 8, -78]); c.restore(); }
  function umbrella(c, x, y) { c.save(); c.translate(x, y); limb(c, 6, "#5a3a22", [0, 0], [0, -90]); c.beginPath(); c.moveTo(-92, -76); c.bezierCurveTo(-80, -160, 80, -160, 92, -76); for (let i = 0; i < 4; i++) c.quadraticCurveTo(92 - 23 - i * 46, -96, 92 - 46 - i * 46, -76); c.fillStyle = ramp(c, -90, 0, 90, 0, "#f0c04a", "#b8801e"); c.fill(); c.restore(); }

  /* Four cameras. They breathe a little, because somebody stands behind them. */
  function windowOf(n, z) {
    const t = z.t, m = z.m, dx = Math.sin(t * .31 + n) * 5, dy = Math.sin(t * .43 + n * 2) * 3;
    if (n === 1) { const s = m.part === "one" && m.s > 50 && m.s < 62 ? .9 : 1; return [230 + (1 - s) * 700 + dx, 10, 1200 * s, 890 * s]; }
    if (n === 2) return [322 + dx, 300 + dy, 400, 300];
    if (n === 3) return m.part === "three" && m.s > 13 ? [862 + dx, 306 + dy, 500, 375] : [806 + dx, 304 + dy, 400, 300];
    return m.part === "three" || z.lit < .5 ? [1370 + dx, 280 + dy, 430, 322] : [1230 + dx, 244 + dy, 520, 390];
  }

  /* ---- the tapes: eleven seconds each ---- */
  const SPOTS = [
    (c, u, t) => { c.fillStyle = "#0c0a18"; c.fillRect(0, 0, 400, 300); const on = Math.floor(u * 9); for (let i = 0; i < 7; i++) { const x = 56 + i * 48, h = 60 + (i * 37 % 50), lit = i < on; c.fillStyle = ramp(c, x - 10, 0, x + 10, 0, "#f8efd8", "#c9b68e"); c.fillRect(x - 10, 226 - h, 20, h); if (lit) { oval(c, x, 214 - h, 5, 11 + Math.sin(t * 9 + i) * 2, "#ffd35a"); glow(c, x, 214 - h, 90, "rgba(255,170,70,.8)"); } } c.fillStyle = "#3a2418"; c.fillRect(0, 226, 400, 74); },
    (c, u, t) => { c.fillStyle = ramp(c, 0, 0, 0, 300, "#51708a", "#8fa9b4"); c.fillRect(0, 0, 400, 300); c.fillStyle = "#3a5060"; c.fillRect(0, 226, 400, 74); const x = 60 + u * 220; for (let i = 0; i < 60; i++) { const rx = i * 53 % 420, ry = (i * 97 + t * 260) % 320; limb(c, 1.6, "rgba(230,244,255,.5)", [rx, ry], [rx - 5, ry + 16]); } c.save(); c.translate(x, 226); for (const [o, col, h] of [[-24, "#8a5a34", 66], [22, "#c8703a", 44]]) { round(c, o - 17, -h, 34, h, 15); c.fillStyle = col; c.fill(); oval(c, o - 6, -h + 14, 3, 3, "#111"); oval(c, o + 7, -h + 14, 3, 3, "#111"); oval(c, o, -h + 22, 6, 4, "#3a2014"); limb(c, 1.4, "#f0e0c0", [o - 5, -h + 23], [o - 18, -h + 20]); limb(c, 1.4, "#f0e0c0", [o + 5, -h + 23], [o + 18, -h + 20]); } c.scale(.8, .8); umbrella(c, 0, -20); c.restore(); },
    (c, u, t) => { c.fillStyle = "#e9dcc0"; c.fillRect(0, 0, 400, 300); c.fillStyle = "#b8895a"; c.fillRect(0, 220, 400, 80); teapot(c, 190, 222, 3, t * .3); round(c, 24, 26, 60, 60, 30); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 4; c.strokeStyle = "#5a3a22"; c.stroke(); limb(c, 3, "#5a3a22", [54, 56], [54 + Math.sin(u * 40) * 20, 56 - Math.cos(u * 40) * 20]); limb(c, 4, "#5a3a22", [54, 56], [54 + Math.sin(u * 4) * 13, 56 - Math.cos(u * 4) * 13]); },
    (c, u, t) => { c.fillStyle = ramp(c, 0, 0, 0, 220, "#f3b76a", "#f8e0a8"); c.fillRect(0, 0, 400, 300); oval(c, 320, 80, 30, 30, "#fff3c4"); for (let i = 0; i < 5; i++) oval(c, i * 110 - (u * 160) % 110, 236, 90, 44, i % 2 ? "#5f7f4a" : "#769a5a"); c.fillStyle = "#8a6a42"; c.fillRect(0, 238, 400, 62); for (const s of [0, 1]) { const a = Math.sin(t * 5 + s * Math.PI); c.save(); c.translate(180 + a * 34, 238 - Math.max(0, Math.cos(t * 5 + s * Math.PI)) * 22); round(c, -18, -78, 36, 70, 6); c.fillStyle = s ? "#c89a30" : "#e2b442"; c.fill(); round(c, -18, -22, 62, 24, 11); c.fill(); c.fillStyle = "#4a3010"; c.fillRect(-18, 0, 62, 5); c.restore(); } },
    (c, u, t) => { c.fillStyle = ramp(c, 0, 0, 0, 300, "#2f8f8a", "#8fd0b8"); c.fillRect(0, 0, 400, 300); c.fillStyle = "#e9dcc0"; c.fillRect(0, 236, 400, 64); round(c, 40, 74, 96, 162, 6); c.fillStyle = "#2f6a3f"; c.fill(); P.letters(c, "KELP", 53, 100, 22, "#f8f2e4"); for (let i = 0; i < 4; i++) limb(c, 8, "#7ab05a", [60 + i * 19, 226], [50 + i * 19 + Math.sin(t * 2 + i) * 9, 190], [62 + i * 19, 146]); c.save(); c.translate(mix(420, 232, ease(u * 2)), 248); c.scale(1.1, 1.1); goat(c, 0, 0, { t, walk: u < .5 ? 1 : 0, chew: 1 }); c.restore(); },
  ];
  function spot(c, id, u, t, pw, ph, tapes) { c.save(); c.scale(pw / 400, ph / 300); SPOTS[id](c, clamp(u), t); if (u > .16) { const T = tapes[id], open = ease((u - .16) * 6); c.globalAlpha = open; c.fillStyle = "rgba(10,10,20,.72)"; c.fillRect(0, 238, 400, 48); P.letters(c, T.name, 200, 246, 15, "#fff4d8", "center"); if (u > .4) P.letters(c, T.line, 200, 269, 9, "#ffcf6a", "center"); c.globalAlpha = 1; } c.restore(); }

  /** Words on black, as the desk writes them. */
  function slate(c, pw, ph, a, b) { c.fillStyle = "#000"; c.fillRect(0, 0, pw, ph); const s = Math.min(ph * .088, pw * .74 / Math.max(a.length, b.length) / .886); P.letters(c, a, pw * .15, ph * .3, s, "#f8f8f8"); P.letters(c, b, pw * .15, ph * .66, s, "#f8f8f8"); }
  function bars(c, pw, ph) { c.fillStyle = "#000"; c.fillRect(0, 0, pw, ph); ["#ffffff", "#ffff7c", "#1cf8ff", "#25f707", "#f511f0", "#f51d2c", "#3b05f6", "#000000"].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * pw / 8, 0, pw / 8 + 1, ph * .77); }); c.fillStyle = "#1cf8ff"; c.fillRect(pw / 8, ph * .74, pw / 8, ph * .13); c.fillStyle = "#f511f0"; c.fillRect(pw * 3 / 8, ph * .74, pw / 8, ph * .13); c.fillStyle = "#fff"; c.fillRect(0, ph * .74, pw / 8, ph * .14); c.fillStyle = "#fff"; c.fillRect(pw * .86, ph * .74, pw * .14, ph * .26); c.fillStyle = ramp(c, 0, 0, pw * .9, 0, "#000", "#fff"); c.fillRect(0, ph * .87, pw * .9, ph * .13); c.fillStyle = "#000"; c.fillRect(pw * .18, ph * .57, pw * .7, ph * .2); P.letters(c, "NO FEED", pw * .53, ph * .62, ph * .1, "#fff", "center"); }
  return { scene, shoot, windowOf, spot, slate, bars, head, WHO };
})();
if (typeof module !== "undefined") module.exports = STUDIO;
