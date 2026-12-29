"use strict";
/* The bay: a wall of tiles that bends, the panel of light in front of it, the patient, and the bones of her back.
   Everything on the wall is in wall units (one unit is the side of a tile). The bend of the wall and the lens were
   solved on 191 joints of the tiles in the frame of the lifting gesture; the panel was traced on the flattened wall. */
(function (root) {
  const GL = root.GL || require("./gl.js"), GLYPHS = root.GLYPHS || require("./glyphs.js");
  const LENS = 1282.74, BEND = .0393277, TALL = 1.09971, SHIFT = [-13.17369, -.63919, 19.52105];
  const R = [-.0559208, -.0038987, -.9984276, -.0281813, .9996001, -.0023249, .9980374, .028007, -.0560083];   // rows
  const turn = (v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
  /* A point of the wall, up units in front of it, in the space of the shot. */
  function at(u, v, up = 0) { const r = 1 / BEND - up, p = turn([Math.sin(BEND * u) * r, v * TALL, -(1 / BEND - r * Math.cos(BEND * u))]); return [p[0] + SHIFT[0], p[1] + SHIFT[1], p[2] + SHIFT[2]]; }
  const px = (p) => [960 + LENS * p[0] / p[2], 400 + LENS * p[1] / p[2]];
  const axes = (u) => ({ u: turn([Math.cos(BEND * u), 0, -Math.sin(BEND * u)]), v: turn([0, 1, 0]), n: turn([-Math.sin(BEND * u), 0, -Math.cos(BEND * u)]) });
  /* The place on the wall under a pixel of the frame. */
  function under(x, y) { let u = 12, v = 0; for (let i = 0; i < 24; i++) { const p = px(at(u, v)), a = px(at(u + .01, v)), b = px(at(u, v + .01)), J = [(a[0] - p[0]) / .01, (b[0] - p[0]) / .01, (a[1] - p[1]) / .01, (b[1] - p[1]) / .01], d = J[0] * J[3] - J[1] * J[2], ex = x - p[0], ey = y - p[1]; u += Math.max(-4, Math.min(4, (J[3] * ex - J[1] * ey) / d)); v += Math.max(-4, Math.min(4, (J[0] * ey - J[2] * ex) / d)); } return [u, v]; }

  /* Tracing of the panel, on the flattened wall. */
  const T = {
    A: [15.56, -6.26], M: [17.1, -6.55], B: [19.3, -6.32], C: [19.78, 4.57], D: [16.02, 4.78], E: [9.37, 1.47], F: [9.3, .66], G: [10.97, .63], P: [14.68, .47], Q: [16.2, .4], R: [19.55, .62], N: [16.42, -3.77], O: [18, -3.95], S: [19.38, -4.05],
    glass: [[14.5, -6.92], [18.75, -7.05], [19.05, -2], [19.12, 4.86], [15.05, 5.0], [7.62, 1.42], [7.62, .22]],
    monitor: [[3.28, -2.92], [4.15, -2.4], [4.96, -2.9], [5.8, -2.43], [6.63, -2.93], [7.5, -2.47], [8.35, -2.95], [9.2, -2.5], [10.05, -3], [10.05, -4], [10.88, -4.5], [10.88, -5.42], [9.98, -5.9], [9.95, -6.82], [9.13, -7.27], [8.2, -6.84], [7.36, -7.3], [6.5, -6.86], [5.65, -7.3], [4.85, -6.86], [4.08, -7.3], [3.28, -6.86], [3.28, -5.8], [4.1, -5.32], [4.1, -4.35], [3.28, -3.85]],
    gauge: [[5.65, 1.42], [6.52, 1.9], [6.55, 2.87], [5.75, 3.35], [5.75, 4.35], [6.7, 4.85], [6.72, 5.82], [5.87, 6.3], [5, 5.85], [5, 4.85], [4.1, 4.4], [4.1, 3.4], [4.9, 2.95], [4.86, 1.92]],
  };
  const BOX = { l: 2.6, t: -9.4, w: 19.6, h: 18.2 }, LIVE = { l: 3.1, t: -7.5, w: 8.0, h: 5.3 }, SIDE = { l: 19.7, t: -3, w: 1.6, h: 3.8 }, HEAT = { l: 3.9, t: 1.2, w: 4.2, h: 5.4 };
  const CYAN = "#b7e3eb", LINE = "#8bc2cb", DIM = "#49828d", ORANGE = "#f0a878", HOT = "#ffd9b8";
  const hexagon = (x, y, r, squeeze = 1) => Array.from({ length: 6 }, (_, i) => [x + Math.cos(Math.PI / 6 + i * Math.PI / 3) * r * squeeze, y + Math.sin(Math.PI / 6 + i * Math.PI / 3) * r]);

  function paper(doc, box, S) {
    const c = doc.createElement("canvas"); c.width = Math.round(box.w * S); c.height = Math.round(box.h * S); const x = c.getContext("2d"); x.setTransform(S, 0, 0, S, -box.l * S, -box.t * S); x.lineJoin = "round"; x.lineCap = "round";
    const go = (pts, shut) => { x.beginPath(); pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a, b)); if (shut) x.closePath(); };
    const line = (pts, w, colour = CYAN, glow = .12, shut = false) => { x.save(); x.strokeStyle = colour; x.lineWidth = w; if (glow) { x.shadowColor = colour; x.shadowBlur = glow * S; } go(pts, shut); x.stroke(); x.restore(); };
    const text = (s, a, b, h, o = {}) => { x.save(); if (o.turn) { x.translate(a, b); x.rotate(o.turn); a = b = 0; } if (o.glow !== 0) { x.shadowColor = o.colour || LINE; x.shadowBlur = (o.glow || .10) * S; } GLYPHS.write(x, s, a, b, h, { colour: CYAN, ...o }); x.restore(); };
    return { c, x, S, go, line, text, clear() { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.restore(); } };
  }
  const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

  /* The dark glass behind the drawings. */
  function paintDeep(b) {
    const { x, S } = b; b.go(T.glass, true); const g = x.createLinearGradient(8, 3, 19, -5); g.addColorStop(0, "rgba(20,46,58,.93)"); g.addColorStop(.45, "rgba(42,80,96,.91)"); g.addColorStop(1, "rgba(56,96,112,.88)"); x.fillStyle = g; x.fill(); x.save(); b.go(T.glass, true); x.clip();
    const spot = (u, v, r, c) => { const g2 = x.createRadialGradient(u, v, 0, u, v, r); g2.addColorStop(0, c); g2.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); x.fillStyle = g2; x.fillRect(u - r, v - r, 2 * r, 2 * r); };
    for (const [u, v, r] of [[12.9, -4.2, 1.1], [11.6, -1.2, 1.1], [10.9, -.1, .9], [13.3, -2.0, .9], [10.3, 1.3, 1.1], [8.6, 1.5, .8], [12.5, -3.0, 1.2], [17.9, -2.4, 1.6], [17.2, 2.0, 1.5], [15.4, .1, .9]]) { spot(u, v, r, "rgba(3,8,13,.62)"); spot(u + .2, v, r * .6, "rgba(2,5,9,.55)"); }
    spot(12.9, -2.7, 1.0, "rgba(214,98,70,.38)"); spot(12.3, -2.6, .7, "rgba(190,80,60,.25)"); spot(13.2, -.6, 1.0, "rgba(70,150,160,.24)"); for (const [u, v, r] of [[12.4, 2.0, 1.1], [13.4, 2.6, 1.2], [14.2, 1.9, .9]]) spot(u, v, r, "rgba(80,155,175,.26)");
    x.globalAlpha = .5; for (let i = 0; i < 9; i++) b.line([[11.8 + i * .33, 1.5 + (i % 3) * .3], [12.0 + i * .33, 3 + (i % 4) * .3]], .10, "rgba(98,170,190,.35)", .3); x.restore();
  }
  /* Rim, hexagons, small signs: the part of the panel that lies on the wall. */
  function paintRim(b, r) {
    const { x } = b, { line, text } = b;
    line([[15.42, -6.12], [8.97, .62], [9.02, 1.52], [15.2, 4.68]], .075, "rgba(90,150,168,.55)", .1); line(T.glass, .035, "rgba(110,175,190,.75)", .08, true);
    line([[15.68, -7.82], [14.35, -7.07], [7.42, .17]], .05); line([[15.76, -7.6], [14.44, -6.93], [7.66, .16]], .03, LINE); line([[7.5, 1.62], [16.22, 6.0]], .05); line([[7.62, 1.44], [16.0, 5.68]], .025, DIM);
    for (const [u, v, l, w] of [[11.4, -3.95, .42, .13], [7.62, -.04, .3, .13], [12.7, -5.3, .3, .1], [9.3, -1.75, .5, .07]]) line([[u - l * .69, v + l * .72], [u + l * .69, v - l * .72]], w); for (const [u, v, l] of [[11.8, 3.78, .3], [10.4, 3.07, .14]]) line([[u - l * .89, v - l * .45], [u + l * .89, v + l * .45]], .13);
    { const a = [14.15, -6.1], z = [8.35, .02], p = (t) => [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t]; line([p(0), p(.33)], .03); line([[a[0] - .06, a[1] - .1], [a[0] + .1, a[1] + .06]], .035); x.save(); x.setLineDash([.06, .09, .22, .1]); line([p(.36), p(.78)], .05, LINE); x.setLineDash([.02, .08]); line([p(.8), p(1)], .05, LINE); x.restore(); for (const t of [.13, .22, .34, .56, .77]) line([p(t - .008), p(t + .008)], .13, CYAN, .05); text("on", ...p(.40).map((v, i) => v + (i ? .1 : .16)), .15, { read: r, turn: -.8 }); }
    line(Array.from({ length: 31 }, (_, i) => [14.72 + i * .125, -6.88 + (i % 2) * .16 - i * .0035]), .03, LINE); text("ok", 18.25, -6.7, .13, { read: r });
    line([[17.4, -7.92], [18.85, -7.25], [18.97, -6.4]], .045); line([[19, -3.8], [21.2, -2.8], [21.34, .95], [19.25, 2.25]], .06); line([[19.05, -3.62], [21.08, -2.66], [21.2, .9], [19.2, 2.12]], .025, LINE); line([[21.12, -.45], [21.42, -.45]], .06); line([[19.2, 2.05], [19.4, 2.36]], .07);
    line([[19, -6.3], [18.9, -4], [18.88, 1], [19.18, 4.8]], .03, DIM); line([[19.24, 4.3], [19.32, 5.0]], .04, LINE); line([[19.27, 5.22], [18.1, 5.9]], .05); line([[19.17, 5.13], [19.36, 5.25]], .06);
    for (const [u, v] of [[6.86, .94], [16.55, -8.36], [17.15, 6.42]]) { x.fillStyle = v > 6 || v < -8 ? "rgba(16,34,44,.35)" : "rgba(8,16,23,.92)"; b.go(hexagon(u, v, .91), true); x.fill(); line(hexagon(u, v, .91), .06, CYAN, .12, true); line(hexagon(u, v, .36), .055, ORANGE, .16, true); }
    line([[15.42, -8.06], [15.75, -7.82]], .06); line([[17.32, -7.78], [17.66, -8.02]], .06); line([[15.98, 6.12], [16.34, 5.86]], .06); line([[17.98, 5.78], [18.32, 6.1]], .06);
    x.fillStyle = "rgba(20,44,56,.7)"; b.go(hexagon(18, 6.98, .57), true); x.fill(); line(hexagon(18, 6.98, .57), .045, CYAN, .1, true); text("b", 17.88, 6.78, .4, { read: r });
    for (let i = 0; i < 5; i++) { const a = -.15 + i * .72, c = Math.cos(a), s = Math.sin(a); line([[18.02 + c * .78 - s * .08, 7.95 + s * .78 + c * .08], [18.02 + c * .78 + s * .08, 7.95 + s * .78 - c * .08]], .12, "#6cc3d2"); }
    line([[20.02, -2.52], [20.78, -2.52]], .025, DIM); line([[20.02, .27], [20.86, .27]], .03, LINE); line([[20.1, .6], [20.9, .6]], .025, DIM); text("own", 20.1, .36, .16, { read: r });
    line([[19.42, -.1], [19.78, 0], [19.62, .22], [19.3, .2], [19.36, .42], [19.86, .5], [19.84, .78], [19.32, .76], [19.38, .96]], .05, ORANGE);
    /* satellites of the monitor */
    line(hexagon(10.85, -6.5, .93).slice(3).concat(hexagon(10.85, -6.5, .93).slice(0, 3)), .03, DIM, .06, true); text("n6", 10.25, -6.62, .42, { colour: ORANGE, weight: .2, read: r }); text("side", 10.95, -7.0, .13, { colour: LINE, read: r }); text("back", 11.55, -6.7, .12, { colour: LINE, read: r, turn: 1.57 }); text("ward 2", 11.25, -7.95, .36, { read: r });
    x.fillStyle = "rgba(22,40,52,.86)"; b.go(T.monitor, true); x.fill(); line(T.monitor, .045, CYAN, .1, true); line([[10.02, -4.12], [10.72, -4.55], [10.72, -5.34], [10.0, -5.74]], .03);
    x.fillStyle = "rgba(20,38,50,.9)"; b.go(T.gauge, true); x.fill(); line(T.gauge, .065, CYAN, .12, true);
    line(hexagon(6.97, 4.15, .55), .04, LINE, .1, true); for (let i = 0; i < 9; i++) { const a = Math.PI * (.85 + i * .125); x.fillStyle = CYAN; x.beginPath(); x.arc(6.97 + Math.cos(a) * .76, 4.15 + Math.sin(a) * .76, .035, 0, 7); x.fill(); }
    line([[7.0, 4.2], [8.3, 6.5]], .10, "rgba(120,190,210,.35)", .1); line([[7.0, 4.2], [9.4, 8.6]], .025, "rgba(140,205,220,.6)", .1); for (const [u, v] of [[7.45, 5.55], [7.65, 5.68], [8.55, 6.05], [9, 7.4]]) line([[u - .07, v], [u + .07, v + .03]], .06, LINE);
  }
  /* The box in perspective and its texts: it stands in front of the glass. */
  function paintBox(b, r) {
    const { line, text } = b, t = T;
    line([t.A, t.B, t.S, t.R, t.C, t.D, t.E, t.F, t.G], .085); line([t.G, t.P, t.R], .05); line([t.P, t.Q], .04); line([t.M, t.G], .115, "#cdf0f5", .18); line([t.D, t.E], .11, "#cdf0f5", .15); line([t.M, t.O], .035); line([t.A, t.N], .04); line([t.N, t.O, t.S], .065); line([t.N, t.P], .04); line([t.O, t.Q], .04); line([t.P, t.D], .065);
    text("n orsin", 19.0, -6.02, .40, { align: "right", read: r }); text("driver", 19.0, -5.52, .40, { align: "right", read: r }); text("back and chest", 19.0, -5.0, .19, { align: "right", read: r, colour: LINE }); text("6 of 9", 19.0, -4.72, .17, { align: "right", read: r, colour: LINE });
    text("breathing alone", 18.62, -.98, .17, { read: r, turn: -Math.PI / 2, colour: LINE }); text("one by one", 11.9, .10, .34, { read: r, turn: -.022 }); text("ostrel", 11.75, .78, .42, { read: r, turn: -.03, weight: .2 }); text("mill road", 11.3, 1.30, .34, { read: r, turn: -.03, colour: LINE });
  }
  const NERVE = [[[16.8, 3.55], [16.35, 2.75], [15.95, 1.75], [15.86, .7]], [[15.95, 1.75], [15.3, 1.65], [15.05, 1.85]], [[16.8, 3.55], [17.25, 2.85], [17.35, 2.1], [17.32, 1.4], [16.75, 1.0], [16.5, .75]], [[17.32, 1.4], [17.5, .85]], [[17.25, 2.85], [17.9, 2.15], [18.25, 1.45], [18.35, .8]], [[18.0, 2.0], [18.7, 1.75]], [[16.8, 3.55], [17.7, 3.1], [18.6, 2.95], [19.45, 3.2]], [[17.7, 3.1], [18.5, 2.4], [18.9, 2.5]], [[16.8, 3.55], [16.1, 3.9], [15.9, 4.0]]];
  function paintWarm(b, r, s) { // the parts that change with her state: label, nerve and captions
    const { x, text } = b, good = s.heal >= 1, c = good ? "#8fe3cf" : ORANGE, n = Math.min(1, .55 + s.heal * .45);
    const word = good ? "whole" : "break", w = GLYPHS.width(word, .68); x.save(); x.globalAlpha = .35; x.fillStyle = good ? "#3f9d8c" : "#b4553c"; x.filter = `blur(${.3 * b.S}px)`; x.fillRect(16.5, -.55, w, .8); x.restore(); text(word, 16.62, -.62, .64, { colour: good ? "#c9fff0" : "#ffc79c", weight: .2, glow: .2, read: r }); text(good ? "nothing is missing" : "sixth from the neck", 17.55, .12, .13, { colour: c, read: r });
    for (const p of NERVE) for (const [wd, col, gl] of [[.035, good ? "rgba(140,225,205,.8)" : "rgba(226,104,82,.75)", .12]]) { const m = Math.max(2, Math.ceil(p.length * n)); b.line(p.slice(0, m), wd, col, gl); }
    const g = x.createRadialGradient(16.8, 3.55, 0, 16.8, 3.55, .55); g.addColorStop(0, good ? "rgba(170,245,225,.95)" : "rgba(255,150,120,.95)"); g.addColorStop(.35, good ? "rgba(90,190,170,.6)" : "rgba(214,86,66,.6)"); g.addColorStop(1, "rgba(180,70,60,0)"); x.fillStyle = g; x.fillRect(16.2, 3, 1.2, 1.1);
    text(good ? "nerve is whole" : "nerve holds on", 19.42, 3.72, .25, { align: "right", colour: c, read: r, turn: 0 }); text("left side", 19.46, 4.1, .25, { align: "right", colour: c, read: r });
  }
  /* The waves. hers is the wave she needs, yours the one of the visitor. */
  function paintLive(b, s, r) {
    const { x, line, text } = b, t = s.clock; b.clear(); const L = 4.55, W = 5.2, soft = "rgba(222,128,92,.62)", wave = (y, f, a, ph, w, c, g = 0, n = 150) => line(Array.from({ length: n + 1 }, (_, i) => [L + W * i / n, y + Math.sin(i / n * 6.283 * f + ph) * a]), w, c, g);
    x.fillStyle = "rgba(230,130,95,.75)"; x.fillRect(4.26, -6.7, .06, 3.55); x.fillRect(4.36, -4.4, .05, 1.25); line(Array.from({ length: 50 }, (_, i) => [4.14 + (i % 2) * .05, -6.7 + i * .07]), .02, soft); text("nela", 5, -6.6, .36, { read: r }); text("n e l a", 6.9, -6.5, .22, { colour: "#d98a68", read: r, weight: .2 });
    for (const y of [-6.0, -5.18, -4.4, -3.5]) line([[L, y], [L + W + .05, y]], .02, "rgba(214,120,90,.6)");
    wave(-5.6, 5, .24, t * 1.1, .025, soft); wave(-5.6, 5, .24, t * 1.1 + 2.1, .02, "rgba(214,120,90,.38)");
    /* row two: her wave is thin and quick to see, yours is thick */
    if (s.tuning) { wave(-4.79, s.her[0], s.her[1] * .34, t * 1.4, .045, "#9fe0ea", .06); wave(-4.79, s.your[0], s.your[1] * .34, t * 1.4, .075, s.near > .9 ? "#fff0dc" : ORANGE, .14); } else { wave(-4.79, 7, .2, t * 1.4, .02, "rgba(214,120,90,.4)"); wave(-4.79, 2.9, .22, t * 1.4, .05, ORANGE, .1); }
    /* row three: the heart */
    const beat = s.heal >= 1 ? 4 : 5.2, pts = []; for (let i = 0; i <= 260; i++) { const u = i / 260 * beat - t * .55, f = u - Math.floor(u), k = Math.sin(i * 12.9898) * 43758.5, n = (k - Math.floor(k) - .5) * .06; pts.push([L + W * i / 260, -3.84 + n - (f < .02 ? .46 * f / .02 : f < .045 ? .46 - .6 * (f - .02) / .025 : f < .06 ? -.14 + .14 * (f - .045) / .015 : f > .25 && f < .4 ? .07 * Math.sin((f - .25) / .15 * 3.14) : 0)]); } line(pts, .03, "#ef9a78", .06);
    line([[3.42, -3.0], [6.0, -3.0]], .02, soft); text("quiet please", 3.44, -3.17, .09, { colour: "#d98a68", read: r }); text("listening", 9.72, -3.34, .13, { colour: "#e39a76", align: "right", read: r, weight: .16 }); line([[8.5, -3.26], [9.0, -3.26]], .03, soft); line([[7.2, -3.58], [7.9, -3.58]], .03, soft);
  }
  function paintSide(b, s) { // three sliders: length, match, height
    const { line, x } = b; b.clear(); const v = s.tuning ? [(s.your[0] - 1) / 7, s.near, s.your[1]] : [.52, .73, .6];
    [[20.17, v[0], LINE], [20.42, v[1], "#e9805e"], [20.7, v[2], LINE]].forEach(([u, k, c], i) => { const y = .2 - 2.6 * Math.min(1, Math.max(.02, k)); line([[u, .2], [u, -2.5]], .015, "rgba(120,180,195,.35)"); line([[u, .2], [u, y]], i === 1 ? .08 : .04, c, .1); x.save(); x.shadowColor = c; x.shadowBlur = .2 * b.S; x.fillStyle = i === 1 ? HOT : "#c9eef4"; x.beginPath(); x.arc(u, y, .085, 0, 7); x.fill(); x.restore(); });
  }
  function paintHeat(b, s, r) { // the strip that fills while the bone closes
    const { x, line, text } = b; b.clear(); const top = 2.05, low = 5.42, h = s.heal >= 1 ? 1 : s.heal, y = low - (low - top) * h;
    x.fillStyle = "rgba(150,66,48,.45)"; x.fillRect(5.23, top, .34, low - top); for (let i = 0; i < 48; i++) { const v = top + (low - top) * i / 47; x.fillStyle = v > y ? "#ffc79c" : "rgba(232,122,92,.75)"; x.fillRect(5.26, v, .10, .03); x.fillRect(5.44, v, .10, .03); } x.fillStyle = "rgba(240,160,120,.9)"; x.fillRect(5.23, y, .34, low - y); x.save(); x.shadowColor = ORANGE; x.shadowBlur = .2 * b.S; x.fillStyle = "#ffc79c"; x.fillRect(5.2, 5.44, .5, .26); x.restore();
    text(String(Math.round(h * 100)).padStart(2, "0"), 4.35, 3.76, .42, { colour: "#ffb58c", read: r, weight: .1 }); text("bone", 5.24, 1.84, .12, { read: r });
    for (const u of [5.86, 6.04, 6.2]) for (let i = 0; i < 30; i++) { const v = i < 15 ? 1.98 + i * .075 : 4.72 + (i - 15) * .075; if ((i * 7 + Math.round(u * 50)) % 5) { x.fillStyle = "rgba(110,185,205,.6)"; x.fillRect(u, v, .06 + ((i * 13 + u * 100) % 3) * .02, .035); } }
    line([[6.97, 4.15], [6.97 + Math.cos(s.clock * .6) * .3, 4.15 + Math.sin(s.clock * .6) * .3]], .03, CYAN);
  }

  /* One bone of the back, own model: a waisted body, an arch behind it and three spurs. x runs along the back, y to the back, z to the side. */
  const { smin, capsule } = GL;
  function bone(x, y, z) {
    const w = 1 - .16 * Math.cos(Math.max(-1, Math.min(1, x / .44)) * Math.PI / 2), body = Math.max(Math.hypot(y / (.56 * w), z / (.68 * w)) * .6 - .6, Math.abs(x) - .40) , a = Math.abs(z);
    let d = smin(body, Math.hypot(Math.max(0, Math.abs(x) - .36), Math.max(0, Math.hypot(y / .84, z) - .60)) - .05, .08);
    d = smin(d, capsule(x, y, a, [-.05, .45, .36], [-.02, .95, .38], .15, .13), .10); d = smin(d, capsule(x, y, a, [-.02, .95, .38], [.05, 1.25, .02], .13, .13), .08); d = smin(d, capsule(x, y, a, [0, .92, .4], [-.06, 1.12, 1.12], .13, .15), .08);
    d = smin(d, Math.max(capsule(x, y, z, [.05, 1.2, 0], [.55, 2.05, 0], .15, .13), a - .10), .10); d = smin(d, capsule(x, y, a, [-.36, .98, .33], [.36, 1.02, .33], .10, .10), .06); return d;
  }

  const VS_TILE = `layout(location=0) in vec2 at; layout(location=1) in vec3 pos; layout(location=2) in vec3 eu; layout(location=3) in vec3 ev; layout(location=4) in vec4 move;
uniform mat4 view; out vec2 h; out vec3 n, w; out float glow, side, away;
void main() { vec3 nn = normalize(cross(ev, eu)); float c = cos(move.x), s = sin(move.x); vec3 a = eu * c + nn * s; vec3 p = pos + (a * at.x * .866 + ev * at.y) * 1.012 + nn * move.y; h = at; n = normalize(cross(ev, a)); w = p; glow = move.z; side = c; away = move.w; gl_Position = view * vec4(p, 1.); }`;
  const FS_TILE = `in vec2 h; in vec3 n, w; in float glow, side, away; uniform vec3 lamp; uniform float dim; out vec4 o;
${GL.NOISE}
void main() { vec2 p = abs(h); vec2 q = vec2(p.x * .866, p.y); float e = max(q.x, q.x * .5 + q.y * .866); // half height of a side is .866
  float gap = .866 - e; vec2 c1 = q - vec2(.866, .5), c2 = q - vec2(0., 1.); float corner = min(length(c1), length(c2));
  float notch = .040 * (1. - smoothstep(.24, .33, corner)) - .012 * smoothstep(.33, .36, corner); if (gap < notch) discard;
  vec3 N = normalize(n) * (gl_FrontFacing ? 1. : -1.); float bright = .80 + .20 * noise(w * .35) + .05 * noise(w * 9.);
  vec3 base = mix(vec3(.275, .455, .530), vec3(.348, .570, .608), smoothstep(-12., 22., w.x + w.y * .5)); float d = max(0., dot(N, normalize(vec3(.35, -.55, -.75)))) * .50 + .66;
  if (side < 0.) base *= .62; vec3 col = base * bright * d; col += vec3(.25, .33, .36) * pow(max(0., dot(N, normalize(vec3(-.3, -.6, -.74)))), 24.) * .35;
  col *= 1. - .22 * (1. - smoothstep(.0, .035, gap - notch)); col += vec3(.30, .55, .62) * glow * (.35 + .65 * smoothstep(.25, 0., gap)); o = vec4(col * 1.42 * dim * (1. - .85 * away), 1.); }`;
  const VS_SHEET = `layout(location=0) in vec3 pos; layout(location=1) in vec2 uv; uniform mat4 view; uniform float near; out vec2 t; void main() { t = uv; gl_Position = view * vec4(pos * near, 1.); }`;
  const FS_SHEET = `in vec2 t; uniform sampler2D map; uniform float alpha, flick, time; out vec4 o; void main() { vec4 c = texture(map, t); o = c * alpha * (1. - flick * .5 * step(.5, fract(time * 19. + t.y * 3.))); }`;
  const VS_BAY = `layout(location=0) in vec2 at; uniform mat4 view; uniform vec4 box; uniform float deep; out vec2 t, f; void main() { t = at; f = box.xy + at * box.zw; gl_Position = view * vec4((f.x - 960.) / ${LENS.toFixed(2)} * deep, (f.y - 400.) / ${LENS.toFixed(2)} * deep, deep, 1.); }`;
  const FS_BAY = `in vec2 t, f; uniform sampler2D map, band; uniform float breath, dim, glow, time; uniform vec4 box, tex; out vec4 o;
void main() { float y = f.y; float e = 864. + 63. * exp(-max(y, -20.) / 45.) + .0001 * (max(y, -20.) - 330.) * (max(y, -20.) - 330.) + 1.7 * max(0., -20. - y); float d = f.x - e; if (d < 0.) discard;
  vec2 u = (f - tex.xy) / tex.zw; float chest = smoothstep(1330., 1480., f.x) * smoothstep(1900., 1600., f.x) * smoothstep(700., 540., f.y); u.y += breath * chest / tex.w;
  vec4 c = texture(map, u); vec3 col = c.rgb; float who = smoothstep(.55, .95, c.a);
  /* signs on the headrest, seen from the side */
  vec3 ray = vec3((f.x - 960.) / 1283. * .99905 + .04362, -(f.y - 400.) / 1283., (f.x - 960.) / 1283. * .04362 - .99905); vec3 bp = vec3(-.278, .238, 1.5) + ray * (-.350 / min(ray.y, -.01)); vec2 b = bp.xz; float x0 = b.x - .025;
  float outer = (x0 < 0. ? length(vec2(x0 / .80, b.y)) : abs(b.y)) - .232, inner = length(vec2((b.x - .03) * .66, b.y)) - .150; float lit = smoothstep(.004, -.004, max(outer, max(-inner, b.x - .16)));
  vec2 g = b * 52.; float cells = step(.45, fract(g.x)) * step(.25, fract(g.y * 2.)) * step(.55, fract(sin(floor(g.x / 3.) * 12.9 + floor(g.y / 1.5) * 78.2) * 437.5)); col = mix(col, mix(col * vec3(.56, .72, .80), vec3(.34, .78, .86), .85 * cells * glow), lit * (1. - who));
  col *= dim; float rim = smoothstep(15., 12., d); vec3 r = mix(vec3(.20, .28, .33), vec3(.52, .66, .72), smoothstep(12., 3., d)) * (.8 + .2 * smoothstep(800., 0., y)); col = mix(col, r, rim); col *= 1. - .5 * smoothstep(34., 14., d) * (1. - rim); o = vec4(col, 1.); }`;
  const VS_BONE = `layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; uniform mat4 view; uniform mat3 turn; uniform vec3 at; uniform float size, crack; out vec3 n, l, w;
void main() { float side = sign(pos.x * .55 + pos.y * .35 + pos.z * .75 - .12); vec3 p = pos + vec3(.35, .55, .9) * crack * max(side, 0.); l = pos; n = turn * nor; w = at + turn * p * size; gl_Position = view * vec4(w, 1.); }`;
  const FS_BONE = `in vec3 n, l, w; uniform vec3 colour; uniform float alpha, crack, smoke, time, pick; out vec4 o; ${GL.NOISE}
void main() { vec3 v = normalize(-w), N = normalize(n); if (dot(N, v) < 0.) N = -N; float f = 1. - abs(dot(N, v)); float cut = l.x * .55 + l.y * .35 + l.z * .75 - .12 + .16 * (noise(l * 7.) - .5);
  if (crack > .004 && abs(cut) < .05 + crack * .1) discard;
  if (smoke > .5) { float m = noise(l * 2.2 + vec3(time * .12, 0., time * .07)) * .55 + noise(l * 5.5 - time * .1) * .3 + noise(l * 13.) * .15; float a = smoothstep(.30, .72, m) * pow(1. - f, 1.5) * alpha; o = vec4(colour * (.55 + .75 * m) * a, a * .55); return; }
  float light = .45 + .55 * max(0., dot(N, normalize(vec3(-.35, -.7, -.6)))); vec3 c = colour * (light + .55 * pow(f, 1.6)) + vec3(.9) * pow(f, 5.) * .5 + pick * vec3(.25, .4, .42) * (.4 + f); float a = clamp(alpha * (.50 + .5 * pow(f, 1.4)), 0., 1.); a *= .93 + .07 * noise(vec3(l.y * 40., time * 8., 1.)); o = vec4(c * a, a * .86); }`;

  const BAY = { l: 850, t: -260, w: 1330, h: 1500 }, DEEP = 40.5;
  /* Where the nine bones are: from the chest up, then apart. In pixels of the frame. */
  const spine = (i, raise, spread) => { const k = i - 4, gap = 23.8 + 27 * ease(spread); return { x: 1441 + k * gap - 40 * ease(spread), y: 545 - 156 * ease(raise) + k * k * .55 * ease(raise) - 26 * ease(spread), size: 25 * (1 + .30 * ease(spread)) }; };

  function make(gl, doc, px = 1) {
    const fine = Math.max(.12, px), brush = (d, b, S) => paper(d, b, S * fine);
    const quad = GL.mesh(gl, [[0, 2, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])]]), tile = GL.program(gl, VS_TILE, FS_TILE), sheet = GL.program(gl, VS_SHEET, FS_SHEET), bay = GL.program(gl, VS_BAY, FS_BAY), bones = GL.program(gl, VS_BONE, FS_BONE);
    /* tiles */
    const spots = []; for (let r = -17; r <= 14; r++) for (let c = -6; c <= 24; c++) { const u = Math.sqrt(3) * (c + (r & 1) / 2), v = 1 + 1.5 * r; if (u < 41) spots.push([u, v]); }
    const n = spots.length, pos = new Float32Array(n * 3), eu = new Float32Array(n * 3), ev = new Float32Array(n * 3), move = new Float32Array(n * 4); spots.forEach(([u, v], i) => { const a = axes(u); pos.set(at(u, v), i * 3); eu.set(a.u, i * 3); ev.set(a.v.map((q) => q * TALL), i * 3); });
    const fan = [0, 0]; const six = Array.from({ length: 6 }, (_, i) => [Math.cos(Math.PI / 6 + i * Math.PI / 3) / .866, Math.sin(Math.PI / 6 + i * Math.PI / 3)]), tri = []; six.forEach((p, i) => tri.push(...fan, ...p, ...six[(i + 1) % 6])); const tiles = GL.mesh(gl, [[0, 2, new Float32Array(tri)], [1, 3, pos, 1], [2, 3, eu, 1], [3, 3, ev, 1], [4, 4, move, 1]]);
    const patch = ({ l, t, w, h }) => { const X = 28, Y = 14, p = [], q = [], idx = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { p.push(...at(l + w * i / X, t + h * j / Y)); q.push(i / X, j / Y); if (i < X && j < Y) { const a = j * (X + 1) + i; idx.push(a, a + 1, a + X + 1, a + 1, a + X + 2, a + X + 1); } } return GL.mesh(gl, [[0, 3, new Float32Array(p)], [1, 2, new Float32Array(q)]], new Uint16Array(idx)); };
    const whole = patch(BOX), liveAt = patch(LIVE), sideAt = patch(SIDE), heatAt = patch(HEAT);
    const deep = brush(doc, BOX, 44), rim = brush(doc, BOX, 100), box = brush(doc, BOX, 100), live = brush(doc, LIVE, 100), side = brush(doc, SIDE, 100), heat = brush(doc, HEAT, 100); paintDeep(deep);
    const tx = { deep: GL.texture(gl, deep.c), rim: GL.texture(gl), box: GL.texture(gl), live: GL.texture(gl, null, { mips: false }), side: GL.texture(gl), heat: GL.texture(gl), bay: GL.texture(gl, null, { straight: true }) };
    let drawn = "", slow = "";
    const sh = GL.shell(bone, [-.7, -.75, -1.4], [.8, 2.3, 1.4], px < 1 ? .17 : .062), vertebra = GL.mesh(gl, [[0, 3, sh.pos], [1, 3, sh.nor]], sh.idx);
    function frame(view, s) {
      const r = Math.round(s.read * 12) / 12, key = [r, s.heal >= 1, Math.round(s.heal * 20)].join(); if (key !== drawn) { drawn = key; rim.clear(); paintRim(rim, r); tx.rim.set(rim.c); box.clear(); paintBox(box, r); paintWarm(box, r, s); tx.box.set(box.c); }
      paintLive(live, s, r); tx.live.set(live.c); const k2 = [s.your, s.near.toFixed(2), s.heal.toFixed(2), s.tuning, r, s.calm ? 0 : Math.round(s.clock * 12)].join(); if (k2 !== slow) { slow = k2; paintSide(side, s); tx.side.set(side.c); paintHeat(heat, s, r); tx.heat.set(heat.c); }
      /* tiles: rings that run from a touch, turning tiles behind the panel */
      spots.forEach(([u, v], i) => { let turnBy = 0, push = 0, glow = 0; for (const p of s.rings) { const d = Math.hypot(u - p.u, (v - p.v)), a = p.t * 11 - d, near = Math.exp(-d * .10) * p.k; if (a > 0 && a < 9) { const e = Math.sin(a * 1.15) * Math.exp(-a * .42) * near; push += e * .55; glow += Math.max(0, e) * .5; } if (p.flip && d < p.flip) { const seed = Math.abs(Math.sin(i * 91.7)) ; if (seed < .22) turnBy += Math.PI * 2 * ease((p.t - d * .09 - seed) / 1.1); } } move.set([turnBy, push, glow, 0], i * 4); }); tiles.set(4, move);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); tile.use({ view, dim: s.dim }); tiles.draw(gl.TRIANGLES, n);
      gl.disable(gl.DEPTH_TEST); bay.use({ view, box: [BAY.l, -1500, 3200, 4000], tex: [BAY.l, BAY.t, BAY.w, BAY.h], deep: DEEP, map: tx.bay, breath: s.calm ? 0 : Math.sin(s.clock * 1.5) * 2.2, dim: s.dim, glow: s.power, time: s.clock }); if (s.ready) quad.draw(gl.TRIANGLE_STRIP);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const f = s.calm ? 0 : Math.max(0, 1 - s.power) * .8, base = { view, time: s.clock, flick: f };
      sheet.use({ ...base, near: 1, alpha: s.power * (.42 + .58 * s.open), map: tx.deep }); whole.draw(); sheet.use({ ...base, near: 1, alpha: s.power, map: tx.rim }); whole.draw();
      sheet.use({ ...base, near: 1, alpha: s.power, map: tx.live }); liveAt.draw(); sheet.use({ ...base, near: 1, alpha: s.power, map: tx.side }); sideAt.draw(); sheet.use({ ...base, near: 1, alpha: s.power, map: tx.heat }); heatAt.draw();
      /* the broken bone and its neighbours, as smoke inside the glass */
      const a = axes(15.5), c = Math.SQRT1_2, col = (p, q, t) => a.u.map((v, i) => v * p + a.v[i] * q + a.n[i] * t), sway = s.calm ? .5 : .5 + Math.sin(s.clock * .5) * .28, cs = Math.cos(sway), sn = Math.sin(sway), X = col(c, -c, 0), Y0 = col(c, c, 0), Z0 = col(0, 0, 1), Y = Y0.map((v, i) => v * cs + Z0[i] * sn), Z = Y0.map((v, i) => -v * sn + Z0[i] * cs);
      const good = s.heal >= 1; for (const [u, v, size, who] of [[16.45, -3.85, .66, 0], [14.45, -1.35, .76, 0], [15.30, -2.62, .84, 1]]) { const p = at(u, v).map((q) => q * 1.012); for (const puff of [1.22, 1]) { bones.use({ view, turn: [...X, ...Y, ...Z], at: p, size: size * puff, crack: who && !good ? .34 * (1 - s.heal) : 0, colour: who && !good ? [1.0, .50, .36] : [.52, .82, .92], alpha: s.power * (who ? 1.2 : .95) * (.55 + .45 * s.open) * (puff > 1 ? .5 : 1), smoke: 1, time: (s.calm ? 0 : s.clock) + puff * 9, pick: 0 }); vertebra.draw(); } }
      sheet.use({ ...base, near: 1 - .012 * s.open, alpha: s.power, map: tx.box }); whole.draw();
      /* the nine bones over the chest */
      if (s.raise > .005) { gl.enable(gl.DEPTH_TEST); for (let i = 0; i < 9; i++) { const p = spine(i, s.raise, s.spread), bad = i === s.bad && !good, size = p.size * .82, q = [(p.x - 960) / LENS * DEEP * .9, (p.y - 400) / LENS * DEEP * .9, DEEP * .9], sz = size / LENS * DEEP * .9, ya = -.62 + (s.calm ? 0 : Math.sin(s.clock * .7) * .05), cy = Math.cos(ya), sy = Math.sin(ya); const X2 = [1, (i - 4) * .025 * s.raise, 0], Y2 = [0, cy, -sy], Z2 = [0, sy, cy];
        gl.colorMask(false, false, false, false); const set = { view, turn: [...X2, ...Y2, ...Z2], at: q, size: sz, crack: bad ? .30 * (1 - s.heal) : 0, colour: bad ? [1.25, .36, .33] : [1.12, 1.22, 1.26], alpha: ease(s.raise * 1.5) * (bad ? 1.15 : .98), smoke: 0, time: s.calm ? 0 : s.clock, pick: s.pick === i ? 1 : 0 }; bones.use(set); vertebra.draw(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); bones.use(set); vertebra.draw(); gl.depthFunc(gl.LESS); } gl.disable(gl.DEPTH_TEST); }
    }
    return { frame, picture(img) { tx.bay.set(img); } };
  }
  const api = { make, at, px, under, axes, spine, bone, T, BOX, LENS, DEEP, hexagon, brush: paper };
  if (typeof module !== "undefined") module.exports = api; else root.WALL = api;
})(typeof window !== "undefined" ? window : globalThis);
