"use strict";
/* The lines of the machine over the picture. Numbers with P(x, y) are pixels of the 1920 × 1080 frames, where the picture
   takes the rows 102 to 978; P takes off the bend of the glass, which the shader puts back. A narrow picture has its own places. */
const Hud = (() => {
  const CREAM = "#f8f8e0", RED = "#f01800", GREEN = "#08c030", PALE = "#70d870", NAME = "#00f840";
  let g, hw, hh, narrow; // half of the picture, in units

  const P = (x, y) => { const u = (x - 960) / 960, v = (y - 540) / 438; return [(x - 960) / (1 - .018 * v * v), (y - 540) / (1 - .0225 * u * u)]; };
  const say = (t, x, y, px, { c = CREAM, w = 700, gap = 0, align = "left" } = {}) => { g.font = `${w} ${px}px Masover`; g.letterSpacing = `${gap}px`; g.textAlign = align; g.fillStyle = c; g.fillText(t, x, y); };
  const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const plus = (x, y, r, w, c) => { box(x - r, y - w / 2, r * 2, w, c); box(x - w / 2, y - r, w, r * 2, c); };
  /* a part of the frame, moved and enlarged for a narrow picture: ax, ay is its corner in the frame, x, y the new place */
  const group = (ax, ay, x, y, k, work) => { g.save(); if (narrow) { const [a, b] = P(ax, ay); g.translate(x, y); g.scale(k, k); g.translate(-a, -b); } work(); g.restore(); };
  const corners = (x0, y0, x1, y1, ax, ay, w, c) => { for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) line([[x + sx * ax, y], [x, y], [x, y + sy * ay]], w, c); };

  /* what can be connected: a frame around it, its name below, as on the glass of the probe */
  function links(G, marks, c, tab) {
    const f = G.focus();
    for (const { l, x, y, w, h, on } of marks) {
      const k = narrow ? 1.5 : 1, X = x * hw, Y = -y * hh; if (Math.abs(x) > 1 || Math.abs(y) > 1) continue;
      if (l !== f) { if (on !== false) { plus(X, Y, 7 * k, 2.4 * k, c); box(X + 11 * k, Y - 8 * k, (l.label.length * 8.35 + 5) * k, 16 * k, "rgba(0,0,0,.6)"); say(l.label, X + 14 * k, Y + 5 * k, 15 * k, { c, w: 700, gap: .6 }); } continue; }
      const W = Math.max(w * hw, 95 * k), H = Math.max(h * hh, 58 * k); g.strokeStyle = c; g.lineWidth = 2 * k; g.strokeRect(X - W, Y - H, W * 2, H * 2);
      const top = tab ? "CONNECTABLE" : "LINK", tw = (tab ? 137 : 62) * k; box(X - W + 2, Y - H + 2, tw, 20 * k, "#101018"); say(top, X - W + 6 * k, Y - H + 17 * k, 18 * k, { gap: .8 });
      const nw = Math.max(l.label.length * 13 + 40, W * 1.4 / k) * k; box(X - nw / 2, Y + H - 34 * k, nw, 23 * k, "#000"); say(l.label, X, Y + H - 16 * k, 21 * k, { align: "center", gap: 1 });
    }
  }

  const shade = (on) => { g.shadowColor = on ? "rgba(0,0,0,.85)" : "transparent"; g.shadowBlur = on ? 5 : 0; }; // letters stay readable over a white wall
  function camera(G, marks) {
    const L = "rgba(248,248,240,.46)", W = 2.1;
    if (!narrow) { // the outer frame, open below for the keys; then the middle and the small corners
      const [l, t] = P(29, 127), [r, b] = [P(1887, 943)[0], P(1887, 943)[1]], up = P(20, 321)[1], low = P(20, 752)[1];
      line([[l, up], [l, t], [r, t], [r, up]], W, L); line([[l, low], [l, b], [P(429, 949)[0], b]], W, L); line([[r, low], [r, b], [P(1490, 949)[0], b]], W, L);
      corners(P(102, 186)[0], P(120, 184)[1], P(1814, 186)[0], P(120, 893)[1], 133, 135, W, L); corners(P(430, 340)[0], P(440, 333)[1], P(1487, 340)[0], P(440, 745)[1], 62, 64, W, L);
    } else { corners(-hw + 14, -hh + 14, hw - 14, hh - 14, hw * .8, hh * .42, 3, L); corners(-hw * .56, -hh * .5, hw * .56, hh * .5, 60, 60, 3, L); }
    const c = P(958, 540); plus(c[0], c[1], narrow ? 20 : 17, narrow ? 3 : 2.6, "rgba(200,200,200,.62)");
    group(118, 196, -hw + 40, -hh + 40, 1.75, () => {
      const [x, y] = P(111, 192), cam = G.cam(); box(x, y, 137, 41, "#000"); say(cam.id, ...P(120.5, 226), 34, { w: 400, gap: .9 }); shade(true); say("CURRENT", ...P(261, 210), 19.5, { gap: .1 }); say("LOCATION", ...P(261, 229), 19.5, { gap: .1 }); say("CURRENT ANGLE", ...P(120.5, 250), 19.2, { gap: .1 }); shade(false);
      const out = G.scene === "out"; (out ? ["1", "2"] : ["A", "B", "C", "D"]).forEach((k, i) => { const [a, b] = P(118 + i * 41.8, 256), all = out ? true : G.hasAngle(k), on = cam.letter === k; if (on) box(a, b, 36, 39.5, "#fefff8"); else { g.strokeStyle = all ? CREAM : "rgba(152,152,152,.75)"; g.lineWidth = 2.6; g.strokeRect(a + 1.3, b + 1.3, 33.4, 36.9); box(a + 2.6, b + 2.6, 30.8, 34.3, all ? "rgba(0,0,0,.5)" : "rgba(60,60,64,.35)"); } say(k, a + 18.2, b + 30.8, 31, { c: on ? "#1c1c40" : all ? CREAM : "rgba(152,152,152,.85)", w: on ? 400 : 700, align: "center" }); });
    });
    group(1866, 540, hw - 40, 0, 1.7, () => { const [x, y] = P(1858, 447), h = 185, z = zoomOf(G); box(x, y, 9, h, "rgba(110,112,110,.62)"); const f = 14 + z * 160; box(x, y + h - f, 9, f, "#fefff8"); shade(true); say("T", x - 14, y + 16, 20, { align: "center" }); say("W", x - 14, y + h - 1, 20, { align: "center" }); shade(false); });
    links(G, marks, CREAM, false);
  }
  const zoomOf = (G) => (G.scene === "out" ? G.outAim[G.out] : G.aim[G.at]).zoom;

  function probe(G, marks) {
    const w = 3, arc = (cx, cy, R, a, b, k = w, c = GREEN) => { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.arc(cx, cy, R, a, b); g.stroke(); }, half = Math.asin(218.6 / 328), h2 = Math.asin(102.8 / 154.4), h3 = Math.asin(94 / 150);
    const s = narrow ? .60 : 1, X = (x) => (x - 960) * s, y0 = 2; g.save(); if (narrow) g.translate(0, -hh * .06);
    arc(X(728.4), y0, 328 * s, Math.PI - half, Math.PI + half, 4); arc(X(1181.8), y0, 328 * s, -half, half, 4); arc(X(952.8), y0, 154.4 * s, Math.PI - h2, Math.PI + h2); arc(X(963), y0, 150 * s, Math.PI - h3, Math.PI + h3); arc(X(966), y0, 154.4 * s, -h2, h2); arc(X(955.5), y0, 150 * s, -h3, h3);
    line([[X(799), y0], [X(1120), y0]], 2.2, GREEN); line([[X(370), y0 + 1], [X(401), y0 + 1]], 2.4, GREEN); line([[X(1509), y0 + 1], [X(1540), y0 + 1]], 2.4, GREEN);
    for (const [from, n] of [[182, 15], [1277, 15]]) for (let i = 0; i < n; i++) { const x = X(from + i * 32.4); if (Math.abs(x) > hw) continue; box(x - 1, y0 - 12, 2, 16, "rgba(8,192,48,.85)"); for (const d of [-15, 17]) box(X(from + i * 32.4 + d) - 1.2, y0 + 3, 3, 2.6, GREEN); } g.restore();
    const scale = (x0, x1, at) => { const [a, b] = P(x0, 745), [c, d] = P(x1, 746); line([[a, b], [c, d]], 3, "#10d040"); for (let i = 0; i < 10; i++) { const [p, q] = P(at + i * 27, 779); say(String(i), p, q, 14.5, { c: "#5fe85f" }); } };
    group(157, 779, -hw + 34, hh - 30, 1.45, () => scale(157, 421, 158)); 
    const p = G.probe, deg = (a) => (((a * 180 / Math.PI) % 360 + 360) % 360).toFixed(1).padStart(5, " ");
    group(1755, 779, hw - 34, hh - 30, 1.45, () => { scale(1491, 1755, 1490); [["X_ROT:", p.pitch, 696, 695], ["Y_ROT:", p.yaw, 718, 712], ["Z_ROT:", p.roll, 740, 729.5]].forEach(([n, a, y, v]) => { say(n, ...P(1617, y), 18, { c: PALE, w: 400, gap: .9 }); say(deg(a), ...P(1756, v), 18, { c: PALE, w: 400, gap: .9, align: "right" }); }); });
    group(1738, 316, hw - 40, -hh + 46, 1.25, () => { const [a, b] = G.roomName(); say(a, ...P(1741, 388.5), 104, { c: NAME, w: 400, gap: 7, align: "right" }); say(b, ...P(1741, 478), 104, { c: NAME, w: 400, gap: 7, align: "right" }); });
    links(G, marks, "#10d040", true);
  }

  function outside(G, marks) {
    const c = "rgba(224,216,200,.62)", n = narrow, [cx, cy] = P(961, 536); for (let i = -26; i <= 26; i++) { const x = i * 32.6; if (Math.abs(x) < 20 || Math.abs(x) > hw - 60) continue; box(cx + x - (i % 3 ? .9 : 1.7), -12, i % 3 ? 1.8 : 3.4, 25, `rgba(224,216,200,${Math.abs(x) < 300 ? .26 : .6})`); }
    for (let y = -13; y <= 12; y++) if (Math.abs(y) > 2) box(cx - 6, y * 33 - 1, 12, 2, c); plus(cx, cy, 17, 3.6, "#f4f0e6"); const F = "rgba(236,232,220,.42)"; for (const s of [-1, 1]) { line([[-82, s * 86 - 32 * s], [-82, s * 86], [88, s * 86], [88, s * 86 - 32 * s]], 2, F); }
    for (const [x, l] of [[57, [491, 540, 556]], [1881, [524, 540, 590]]]) for (const y of l) { const p = n ? [Math.sign(x - 960) * (hw - 24), y - 540] : P(x, y); plus(...p, 5.5, 3.2, "#f4f4ec"); }
    group(64, 709, -hw + 56, hh - 172, 1.5, () => { shade(true); say("CONNECTION ACTIVE", ...P(64, 709), 20, { gap: -.1 }); [["HUL 2210", 40 + Math.floor(G.t / 7) % 9], ["TMP 0317", 18], ["LCK 0808", G.done.free ? 8 : 0]].forEach(([a, b], i) => say(`// ${a} . ${String(b).padStart(2, "0")}`, ...P(66, 744 + i * 33.4), 20, { gap: -.1 })); shade(false); });
    group(1866, 540, hw - 40, 0, 1.7, () => { if (!n) return; const [x, y] = P(1858, 447); box(x, y, 9, 185, "rgba(110,112,110,.5)"); const f = 14 + zoomOf(G) * 160; box(x, y + 185 - f, 9, f, "#fefff8"); });
    links(G, marks, CREAM, false);
  }

  /* the clamp: eight hooks on a ring, the one chosen, the one whose mark is lit, the time */
  const RING = { x: 393.5 - 960, y: 533.5 - 540, r: 215 };
  function ringAt() { return narrow ? { x: 0, y: -hh + 112 + (hh * 1.4 - 196) / 2, k: (hh * 1.4 - 196) / 2 / 252 } : { ...RING, k: 1 }; }
  function clamp(G) {
    const h = G.hooks, at = ringAt(); g.fillStyle = "#000";
    if (narrow) { g.fillRect(-hw, -hh, hw * 2, hh * 1.4); } else { g.fillRect(-hw, -hh, (.4922) * 1920, 432); g.fillRect(-hw, -hh, .3932 * 1920, 876); }
    const words = () => {
      if (!narrow) { say("Clamp Release", P(409, 178)[0], P(409, 178)[1], 45, { c: RED, gap: 4.2, align: "center" }); say("Release Sequence", P(404, 219)[0], P(404, 219)[1], 24, { gap: 1.1, align: "center" }); }
      else { say("Clamp Release", 0, -hh + 62, 56, { c: RED, gap: 4, align: "center" }); say("Release Sequence", 0, -hh + 100, 30, { gap: 1, align: "center" }); }
    }; words();
    g.save(); g.translate(at.x, at.y); g.scale(at.k, at.k); const x0 = -291, x1 = 306, yt = -272, yb = 270;
    if (!narrow) for (const [x, d] of [[x0, 1], [x1, -1]]) { line([[x + d * 16, yt], [x, yt], [x - d * 3, 0], [x, yb], [x + d * 16, yb]], 4.6, "#b41c0c"); line([[x + 3, yt + 2], [x - d * 3 + 3, 0], [x + 3, yb - 2]], 4, "#700800"); }
    g.lineWidth = 2; g.strokeStyle = "#807e7e"; for (const r of [RING.r, 104]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    const left = h.mark === null ? 1 : 1 - h.markAt / 6, count = h.open.filter(Boolean).length; g.lineWidth = 25; g.strokeStyle = "#3a3a3a"; g.beginPath(); g.arc(0, 0, 49, 0, 7); g.stroke(); g.strokeStyle = h.over && count < 8 ? RED : "#f8f8f8"; g.beginPath(); g.arc(0, 0, 49, -Math.PI / 2, -Math.PI / 2 + Math.max(.001, left) * 2 * Math.PI); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8 - .25) * 2 * Math.PI, o = h.swing[i], x = Math.cos(a), y = Math.sin(a), R = RING.r + o * 26, lit = h.mark === i;
      if (h.pick === i) { g.lineWidth = 15; g.strokeStyle = "#787878"; g.beginPath(); g.arc(x * RING.r, y * RING.r, 42, a + Math.PI / 2, a - Math.PI / 2 + 2 * Math.PI); g.stroke(); }
      for (const t of [Math.PI, Math.PI / 3, -Math.PI / 3]) line([[x * 173, y * 173], [x * 173 + Math.cos(a + t) * 19, y * 173 + Math.sin(a + t) * 19]], lit ? 5 : 2.6, lit ? RED : h.open[i] ? "#241810" : "#5c4018");
      g.beginPath(); for (let k = 0; k < 8; k++) { const b = a + k / 8 * 2 * Math.PI; g[k ? "lineTo" : "moveTo"](x * R + Math.cos(b) * 25.5, y * R + Math.sin(b) * 25.5); } g.closePath();
      if (o > .5) { g.lineWidth = 2.4; g.strokeStyle = "#8a8a8a"; g.stroke(); } else { g.fillStyle = "#f2f2f2"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#5a5870"; g.beginPath(); g.arc(x * R, y * R, 18, 0, 7); g.stroke(); g.fillStyle = "#d8d8d8"; g.beginPath(); g.arc(x * R, y * R, 17, 0, 7); g.fill(); }
      if (o > .5) { g.lineWidth = 2; g.strokeStyle = "#6a6a6a"; g.beginPath(); g.arc(x * R, y * R, 18, 0, 7); g.stroke(); }
    }
    g.restore(); const time = h.left.toFixed(2).padStart(5, "0"), note = h.note || "Open each hook when its mark lights";
    if (!narrow) { say("Release in T -", P(126, 858)[0], P(126, 858)[1], 37, { w: 400, gap: 3.4 }); say(time, P(533, 863)[0], P(533, 863)[1], 55, { c: RED, gap: 3 }); say(note, P(406, 911)[0], P(406, 911)[1], 25, { w: 400, gap: 1.4, align: "center" }); say(`CREW REQUEST LOCATION: ${G.her.place === "ferry" ? "GAVINA" : "MOL 9"}`, ...P(786, 451), 24, { gap: .4 }); say("RELEASE CLAMP", ...P(787, 895), 24, { gap: .4 }); }
    else { const y = hh * .4 - 24; say("T -", -hw + 60, y, 44, { w: 400, gap: 3 }); say(time, hw - 60, y, 76, { c: RED, gap: 3, align: "right" }); say("CREW: MOL 9", -hw + 20, hh - 22, 27); say("CLAMP", 22, hh - 22, 27); }
  }

  /* own dot letters, 13 × 20, with stems of three dots */
  const DOTS = { S: "0,2,3,7 11,2,2,4 1,1,11,1 2,0,9,3 1,8,4,3 3,9,8,3 9,10,4,3 10,12,3,6 2,17,9,3 1,17,11,2 0,15,3,3", T: "0,0,13,4 5,0,3,20", I: "2,0,9,4 5,0,3,20 2,16,9,4", L: "0,0,3,20 0,16,13,4", H: "0,0,3,20 10,0,3,20 0,8,13,4", E: "0,0,3,20 0,0,13,4 0,8,10,4 0,16,13,4", R: "0,0,3,20 0,0,10,4 10,1,2,2 10,3,3,4 9,7,3,2 0,8,10,4 5,11,3,2 6,13,3,2 8,15,3,2 9,17,3,2 10,18,3,2" };
  function signal(G) {
    const X = (x) => x - 960, Y = (y) => y - 540, k = narrow ? hw / 700 : 1; g.save(); if (narrow) { g.translate(-hw + 50, -hh + 60); g.scale(k, k); g.translate(-X(172), -Y(120)); }
    const known = G.signals > 2; say(`${G.stamp}  // // // //  LISTENING`.replace(/ {2}/g, " "), X(172), Y(143), 24, { gap: 4.9, c: "#c4c4c4" }); say("ERROR / RESET", X(172), Y(172), 17, { c: "#c04a3a", gap: 3.8 });
    [..."STILL HERE"].forEach((ch, i) => { for (const r of (DOTS[ch] ?? "").split(" ")) { if (!r) continue; const [a, b, w, h] = r.split(",").map(Number); box(X(176) + i * (narrow ? 104 : 113) + a * 7.7, Y(190) + b * 7, w * 7.7 + .4, h * 7 + .4, "#f8f8f0"); } });
    g.restore(); const low = narrow ? hh - 250 : Y(780); ["SIGNAL", "SOURCE:", known ? "SUIT 1 //" : "UNKNOWN //", "FREQUENCY", known ? "121.5 //" : "UNKNOWN //"].forEach((t, i) => say(t, narrow ? -hw + 50 : X(173), low + i * (narrow ? 46 : 33.5), narrow ? 38 : 28, { c: "#a8a8b0", gap: 2.8 }));
  }

  /* the camcorder: own dot letters again */
  const SMALL = { 1: ["..##..", ".###..", "####..", "..##..", "..##..", "..##..", "..##..", "..##..", "..##..", "######"], 0: [".####.", "##..##", "##..##", "##..##", "##.###", "###.##", "##..##", "##..##", "##..##", ".####."], b: ["##....", "##....", "##....", "#####.", "##..##", "##..##", "##..##", "##..##", "##..##", "#####."], i: ["..##..", "..##..", "......", "####..", "..##..", "..##..", "..##..", "..##..", "..##..", "######"], t: [".##...", ".##...", ".##...", "#####.", ".##...", ".##...", ".##...", ".##...", ".##.##", "..###."] };
  function tape(G) {
    const k = narrow ? 1.35 : 1, right = narrow ? hw * .767 - 30 : 1572 - 960, top = narrow ? -hh + 34 : 126 - 540; g.save(); g.translate(right, top); g.scale(k, k);
    box(-112, -3, 115, 63, "rgba(0,0,0,.75)"); g.strokeStyle = "#18e820"; g.lineWidth = 8.5; g.strokeRect(-105, 4.2, 100.6, 48.6); g.lineWidth = 7.5; for (const x of [-77.5, -32]) { g.beginPath(); g.arc(x, 28.5, 16, 0, 7); g.stroke(); } if (G.tape > .8) { g.fillStyle = "#e80020"; g.beginPath(); g.arc(-180, 27, 29, 0, 7); g.fill(); } g.restore();
    g.save(); g.translate(right + 14 * k, narrow ? hh - 34 : 954 - 540); g.scale(k, k); g.fillStyle = "#f8f8f8"; let x = -147; for (const ch of "10bit") { SMALL[ch].forEach((row, j) => [...row].forEach((d, i) => { if (d === "#") g.fillRect(x + i * 4.4, -127 + j * 4.6, 4.7, 4.9); })); x += 30; }
    g.beginPath(); for (const [i, p] of [[-95, -56], [-82, -56], [-74, -51], [-20, -51], [-12, -56], [0, -56], [-2, 0], [-14, 0], [-22, -5], [-76, -5], [-84, 0], [-97, 0]].entries()) g[i ? "lineTo" : "moveTo"](...p); g.fill(); say("4:3", -48, -15, 38, { c: "#101010", align: "center", gap: 4 }); g.restore();
  }

  /* k: units for one pixel of the canvas */
  function draw(ctx, G, marks) {
    g = ctx; const { width: w, height: h } = ctx.canvas; narrow = !!G.narrow; hw = narrow ? 480 : 960; const k = w / 2 / hw; hh = h / 2 / k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, w / 2, h / 2); g.textBaseline = "alphabetic"; g.lineJoin = "miter";
    if (G.black > 0) { say("40 MINUTES LATER", 0, 8, narrow ? 34 : 30, { align: "center", gap: 6 }); return; }
    if (G.signal !== null) signal(G); else if (G.scene === "cam") camera(G, marks); else if (G.scene === "out") outside(G, marks); else if (G.scene === "probe") probe(G, marks); else if (G.scene === "clamp") clamp(G); else tape(G);
  }
  /* which hook is under a point of the picture, −1 to 1 on both sides */
  function hookAt(x, y) { const at = ringAt(), X = (x * hw - at.x) / at.k, Y = (-y * hh - at.y) / at.k, r = Math.hypot(X, Y); if (r < 135 || r > 285) return null; return (Math.round((Math.atan2(Y, X) / (2 * Math.PI) + .25) * 8) + 8) % 8; }
  function angleAt(G, x, y) { if (narrow) { const X = (x * hw + hw - 40) / 1.75, Y = (-y * hh + hh - 40) / 1.75; return Y > 52 && Y < 108 && X > -10 && X < 170 ? "ABCD"[Math.floor((X + 3) / 42)] : null; } const X = x * hw + 960, Y = -y * hh + 540; return Y > 246 && Y < 304 && X > 112 && X < 290 ? "ABCD"[Math.min(3, Math.floor((X - 115) / 41.8))] : null; }
  return { draw, hookAt, angleAt };
})();
if (typeof module === "object") module.exports = Hud;
