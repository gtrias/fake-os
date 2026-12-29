/* HEARSAY — the three screens over the town: the map with both routes, the grey search, the grey review. */
"use strict";
(function (root) {
  const M = root.MAP, { NODES } = root.CITY, { WORD } = root.TEXTS, DEG = Math.PI / 180;
  const RED = "224,0,0", GREEN = "0,196,0", MINT = "78,232,128";

  /* The turned plan, fitted on seven points that both pictures share: 45.5 degrees, 15.6 off the vertical, 545 high. He always walks to the upper left. */
  const CLOSE = { high: 545, pitch: 15.6 * DEG, yaw: -45.5 * DEG, dim: .57 };
  const FAR = { x: 1000, y: 60, yaw: 92 * DEG, pitch: 36 * DEG, high: 5000, tall: 1 }, TARGET = { yaw: 122 * DEG, pitch: 47 * DEG, high: 1500, tall: 2.1 };
  const closeCam = (at, heading) => ({ x: at[0] + Math.cos(heading) * 120, y: at[1] + Math.sin(heading) * 120, yaw: CLOSE.yaw - heading - Math.PI / 2, pitch: CLOSE.pitch, high: CLOSE.high, dim: CLOSE.dim });
  const mapCam = (view) => ({ x: view[0], y: view[1], yaw: 0, pitch: 0, high: 1000, dim: 1 });
  const targetCam = (goal) => { const p = NODES[goal]; return { x: p[0] - 209, y: p[1] - 138, ...TARGET }; /* the place stands at the left, a little under the middle */ };
  function mix(a, b, t) { const e = t * t * (3 - 2 * t), o = {}; for (const k in a) { let d = b[k] - a[k]; if (k === "yaw") { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; } o[k] = b[k] === undefined ? a[k] : k === "high" ? a[k] * (b[k] / a[k]) ** e : a[k] + d * e; } return o; }

  /* the two ways as curves on the ground, from where he is */
  function ways(w) { const at = w.place, line = (s) => M.curve([at, ...s.path.map((k) => NODES[k])]); const green = line(w.green), red = w.split ? line(w.red) : null; let split = 0; if (red) { let i = 0; while (i < green.length && i < red.length && Math.hypot(green[i][0] - red[i][0], green[i][1] - red[i][1]) < 5) i++; split = green[Math.max(0, i - 1)][2]; } return { green, red, split }; }

  function map(g, L, w, o) {
    const { green, red, split } = ways(w), W = Math.max(5.2, 6.4 * L.scale ** .72), G = green.length_, near = o.close, grow = o.grow ?? 1, goal = NODES[w.errand.goal];
    if (w.stage !== "there") {
      const solid = Math.min(G - 34, (near ? Math.max(split + 85, G - 46) : split + 85)) * grow, joint = split + 6;
      if (red) { /* red and green lie on the same street: the light between them turns to amber */
        const both = M.part(L, green, 0, Math.min(joint, solid)); g.globalCompositeOperation = "lighter"; g.lineCap = "butt"; g.lineJoin = "round"; if (both.length > 1) for (const [m, a] of near ? [[9, .03], [5, .06]] : [[13, .045], [9, .07], [5.5, .13]]) { g.strokeStyle = `rgba(200,130,0,${a})`; g.lineWidth = W * m; g.beginPath(); M.trace(g, both, false); g.stroke(); } g.globalCompositeOperation = "source-over";
        const R = red.length_, end = Math.min(R - 36, near ? R : R - Math.hypot(NODES[w.red.path.at(-1)][0] - NODES[w.red.path.at(-2)]?.[0], NODES[w.red.path.at(-1)][1] - NODES[w.red.path.at(-2)]?.[1]) - 14 || R) * grow; M.light(g, M.part(L, red, 0, Math.max(end, joint), -W * .3), RED, W, near ? 1.7 : 1.2);
        M.light(g, M.part(L, green, 0, solid, W * .3), GREEN, W, .55);
      } else M.light(g, M.part(L, green, 0, solid), GREEN, W, .8);
      if (grow === 1 && G - solid > 20) M.chevrons(g, L, green, solid + 12, G - 6, MINT, o.wave);
    }
    M.diamond(g, L, goal, Math.max(20, 52 * L.k * (near ? 1.83 : 1) * (o.k ?? 1) * (near ? 1 : .62)), w.stage === "there");
    const p = w.plan; if (p?.to && !o.bare) M.hook(g, L, w.a, w.b, p.to);
    if (!o.bare) { M.man(g, L, w.stage === "there" ? goal : w.place, w.heading, o.beat ?? 0); const q = L(...w.place), s = Math.max(12, 12 * L.k); if (q && w.stage !== "there") { g.font = `${s}px ${M.FACE}`; g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = "rgba(0,0,0,.8)"; g.fillStyle = "#fff"; const t = w.stuck ? w.errand.why : "WILF", x = Math.min(L.W - g.measureText(t).width - 6, q[0] + 18); g.strokeText(t, x, q[1] + 5); g.fillText(t, x, q[1] + 5); } }
    if (!o.bare && w.split && !w.stuck) { const [a, b] = w.errand.block, q = L((NODES[a][0] + NODES[b][0]) / 2, (NODES[a][1] + NODES[b][1]) / 2 - (near ? 0 : 26)); if (q) { const s = Math.max(10.5, 10.5 * L.k); g.font = `${s}px ${M.FACE}`; g.textAlign = "center"; const t = w.errand.why, m = g.measureText(t).width; if (q[0] > m / 2 && q[0] < L.W - m / 2) { g.fillStyle = "rgba(20,0,0,.75)"; g.fillRect(q[0] - m / 2 - 5, q[1] - s, m + 10, s * 1.45); g.fillStyle = "#ff8a80"; g.fillText(t, q[0], q[1] + s * .08); } g.textAlign = "left"; } }
    const at = w.place; M.signs(g, L.W, L.H, L.k, ["WILF FEED", "ROUTE SOLVE", "TRACE RESULT", "SAT LINK", `${(93 + at[1] / 4000).toFixed(5)},${(19 + at[0] / 4000).toFixed(5)}`], L.W < 700); // no such latitude, on purpose
  }

  /* 4:3 with plain sides, as in the grey pictures */
  function sides(g, W, H) { const w = Math.min(W, H * 888 / 675), x = (W - w) / 2; if (x > 1) { g.fillStyle = "#23222a"; g.fillRect(0, 0, x, H); g.fillRect(W - x, 0, x, H); } return [x, w]; }
  const place = (W, H, k) => [(x) => W / 2 + (x - 600) * k, (y) => H / 2 + (y - 337.5) * k];
  function rule(g, x0, y, x1, x2, tail) { g.fillStyle = "rgba(228,228,214,.75)"; g.fillRect(x0, y, x1 - x0, 1); g.fillStyle = "#f4f4ee"; g.fillRect(x2, y + 3, tail, 4); }

  function find(g, L, w, o) { /* o.phase: idle, search, fly, found; o.t 0..1 */
    const { W, H, k } = L, [X, Y] = place(W, H, k), wide = W >= 700, e = w.errand; g.font = `${Math.max(12, 13 * k)}px ${M.FACE}`;
    if (o.phase === "idle" || o.phase === "search") {
      const a = wide ? X(185) : 14, b = wide ? X(405) : W - 14, y = Y(326), h = Math.max(8, 8 * k), t = o.phase === "search" ? o.t : 0; g.fillStyle = "rgba(224,0,0,.32)"; g.fillRect(a, y, b - a, h); g.fillStyle = "#e60000"; g.fillRect(a, y, (b - a) * t, h); rule(g, wide ? X(280) : 14, Y(357), wide ? X(1020) : W - 14, wide ? X(280) : 14, 58 * k);
      g.fillStyle = "#f8f8f8"; g.textAlign = "right"; g.fillText(o.phase === "idle" ? "CARD INDEX" : "ASKING THE CARDS", b + 3, y - 3); g.textAlign = "left"; g.font = `${Math.max(9, 8 * k)}px ${M.FACE}`; g.fillText(String(w.n + 1).padStart(2, "0"), wide ? X(1010) : W - 26, Y(357) + 14 * Math.max(k, .8));
      if (wide) { M.corners(g, [[X(511), Y(230)], [X(596), Y(230)], [X(596), Y(230)], [X(511), Y(230)]].slice(0, 2), 11 * k, "rgba(236,236,220,.9)"); g.strokeStyle = "rgba(220,220,205,.3)"; g.lineWidth = 1; g.beginPath(); g.moveTo(X(413), Y(132)); g.lineTo(X(509), Y(228)); g.moveTo(X(692), Y(133)); g.lineTo(X(600), Y(228)); g.stroke(); g.strokeRect(X(637), Y(308), 84 * k, 88 * k); g.fillStyle = "#f4f4ee"; g.fillRect(X(699), Y(401), 22 * k, 4 * k); rule(g, X(801), Y(517), X(1043), X(801), 59 * k); }
      return;
    }
    const p = NODES[e.goal], r = 100, q = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => L(p[0] + x, p[1] + y, 40)), i = [[-44, -44], [44, -44], [44, 44], [-44, 44]].map(([x, y]) => L(p[0] + x, p[1] + y, 40)); if (o.phase === "fly" || q.includes(null)) return;
    const walk = M.curve([e.from, ...w.first.path].map((n) => NODES[n])); g.lineCap = "round"; const line = M.part(L, walk, 0, walk.length_ - 40); M.light(g, line, "214,214,208", 4 * k, .5); if (w.split) { const [a, b] = e.block; M.light(g, [L(...NODES[a]), L(...NODES[b])], "232,40,36", 4 * k, 1.4); }
    M.poly(g, q, "rgba(214,36,46,.42)"); g.lineCap = "butt"; g.strokeStyle = "#f4f4e0"; g.lineWidth = 1.6; g.beginPath(); M.trace(g, i); g.moveTo(i[0][0], i[0][1]); g.lineTo(i[2][0], i[2][1]); g.moveTo(i[1][0], i[1][1]); g.lineTo(i[3][0], i[3][1]); g.stroke();
    const c = L(p[0], p[1], 40), s = Math.max(15, 15 * k), left = Math.max(10, Math.min(...q.map((a) => a[0]))), top = Math.min(...q.map((a) => a[1])); M.poly(g, [[c[0], c[1] + 12 * k], [c[0] - 8 * k, c[1] - 8 * k], [c[0] + 9 * k, c[1] - 14 * k]], "#f01010"); g.strokeStyle = "rgba(240,240,225,.85)"; g.lineWidth = 1.2; g.beginPath(); q.forEach((a, n) => { for (const b of [q[(n + 1) % 4], q[(n + 3) % 4]]) { g.moveTo(a[0] + (b[0] - a[0]) * .12, a[1] + (b[1] - a[1]) * .12); g.lineTo(a[0], a[1]); } }); g.stroke();
    g.font = `${s}px ${M.FACE}`; g.fillStyle = "#f4f4ee"; g.fillText("TARGET", left, top - 9 * k); g.font = `${Math.max(12, 12 * k)}px ${M.FACE}`; g.fillText(e.place, left + 70 * Math.max(k, 1), top - 9 * k);
  }

  /* The way he went (red) and the quickest one (white). */
  const reviewCam = (d, wide) => { const q = [...d.trail, ...d.path].map((n) => typeof n === "string" ? NODES[n] : n), x = q.map((p) => p[0]), y = q.map((p) => p[1]), a = [Math.min(...x), Math.max(...x)], b = [Math.min(...y), Math.max(...y)]; return { x: (a[0] + a[1]) / 2, y: (b[0] + b[1]) / 2, yaw: 66 * DEG, pitch: 8 * DEG, high: Math.max(1150, Math.hypot(a[1] - a[0], b[1] - b[0]) * 1.65) * Math.max(1, 860 / wide) }; };
  function review(g, L, d, e, o) {
    const { W, H, k } = L, [X, Y] = place(W, H, k), wide = W >= 700, w = 6 * k * Math.min(1, L.scale * 1.2), to = (l) => M.curve(l.map((n) => typeof n === "string" ? NODES[n] : n), 30);
    const was = to(d.trail), best = to(d.path), t = o.t ?? 1; M.light(g, M.part(L, best, 0, best.length_ * t, w * .55), "248,248,248", w, .7); M.light(g, M.part(L, was, 0, was.length_ * t, -w * .55), "226,36,44", w, 1.2);
    const p = L(...NODES[e.goal]), r = Math.max(26, 43 * k), i = r * .46; g.fillStyle = "rgba(206,32,44,.5)"; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); M.corners(g, [[p[0] - r, p[1] - r], [p[0] + r, p[1] - r], [p[0] + r, p[1] + r], [p[0] - r, p[1] + r]], 9 * k, "#efe0dc"); g.strokeStyle = "rgba(255,190,180,.9)"; g.lineWidth = 1.2; g.beginPath(); g.rect(p[0] - i, p[1] - i, 2 * i, 2 * i); g.moveTo(p[0] - i, p[1] - i); g.lineTo(p[0] + i, p[1] + i); g.moveTo(p[0] + i, p[1] - i); g.lineTo(p[0] - i, p[1] + i); g.stroke(); g.fillStyle = "#ff0d0d"; g.fillRect(p[0] - i * .3, p[1] - i * .3, i * .6, i * .6);
    const tag = (text, x, y, s, back) => { g.font = `${s}px ${M.FACE}`; const m = g.measureText(text).width; if (x + m > W - 8) x = W - 8 - m; if (back) { g.fillStyle = "rgba(216,40,50,.75)"; g.fillRect(x, y - s * .5, m + 12, s * .5); } g.lineWidth = 3; g.strokeStyle = "rgba(24,24,30,.7)"; g.strokeText(text, x, y); g.fillStyle = "#f4f4ee"; g.fillText(text, x, y); }, small = Math.max(10.5, 9.5 * k);
    tag("TARGET", p[0] + i + 4 * k, p[1] + i, Math.max(14, 14 * k), true); tag(e.place, p[0] + i + 4 * k, p[1] + i + small * 1.5, small);
    if (t === 1) { /* where the two ways part */
      let j = 1; const at = (l, n) => String(l[n]); while (j < d.path.length && at(d.trail, j) === at(d.path, j)) j++; if (j < d.path.length && j > 0) { const q = L(...NODES[d.path[j - 1]]), s = 20 * k; g.strokeStyle = "rgba(244,236,224,.8)"; g.strokeRect(q[0] - s, q[1] - s, 2 * s, 2 * s); tag("JUNCTION", q[0] - s, q[1] + s + small * 1.25, small); }
      const m = best.find((a) => a[2] > best.length_ * .7), q = L(m[0], m[1]); if (q && wide) tag("QUICKEST WAY", q[0] + 14 * k, q[1] + 5 * k, small);
    }
    if (wide) { M.corners(g, [[X(525), Y(173)], [X(958), Y(173)], [X(958), Y(544)], [X(525), Y(544)]], 11 * k, "rgba(236,230,205,.9)"); rule(g, X(227), Y(565), X(972), X(227), 60 * k); g.font = `${Math.max(11, 9.5 * k)}px ${M.FACE}`; g.fillStyle = "#e6e2dc"; g.fillText(`HE WALKED ${d.walked}    QUICKEST ${d.best}    CALLS ${d.calls}    NOT HEARD ${d.lost}`, X(227), Y(565) + 21 * Math.max(k, .85)); g.fillText(String(d.n + 1).padStart(2, "0"), X(961), Y(565) + 14 * Math.max(k, .85)); }
  }
  /* The roofs near the place, or near the way, are lighter than the rest. */
  const lit = { target: (e) => { const p = NODES[e.goal]; return (b) => M.clamp(1.25 - Math.hypot(b.c[0] - p[0], b.c[1] - p[1]) / 480, .08, 1); }, review: (d) => { const q = M.curve([...d.trail, ...d.path].map((n) => typeof n === "string" ? NODES[n] : n)); return (b) => { let m = 1e9; for (const p of q) m = Math.min(m, Math.hypot(b.c[0] - p[0], b.c[1] - p[1])); return M.clamp(1.55 - m / 170, .3, 1); }; } };
  root.SCREENS = { lit, map, find, review, sides, closeCam, mapCam, targetCam, reviewCam, mix, FAR, CLOSE, ways,
    SPOTS: { find: [[.13, .5, .34, "150,156,128,.3"], [.87, .42, .26, "130,140,120,.24"], [.4, .5, .36, "120,122,108,.1"]], found: [[.3, .22, .5, "140,146,122,.36"], [.72, .55, .4, "120,122,110,.22"]], review: [[.17, .42, .6, "128,134,120,.5"], [.55, .5, .7, "74,76,92,.4"], [.95, .4, .35, "120,120,120,.2"]] } };
})(window);
