"use strict";
/* Screen 4: the coast in large dots, with its roads and a square to watch. A van goes north from town to town. 1500 x 700. */
(function (root) {
  const CORE = root.CORE || require("./core.js"), { MONO, LABEL } = root.NET || require("./net.js"), { say, box, rule, code } = root.CHROME || require("./chrome.js"), W = 1500, H = 700, P = 5;
  const CELL = { x: 94, y: 5, w: 187, h: 230, cols: 7, rows: 3 }, name = (i) => "DEF"[Math.floor(i / CELL.cols)] + (i % CELL.cols + 1), cellOf = ([x, y]) => Math.floor((y - CELL.y) / CELL.h) * CELL.cols + Math.floor((x - CELL.x) / CELL.w);
  const TOWNS = { TARNWICK: [770, 640], "SALT END": [905, 560], ASKERBY: [770, 400], "NETHER WICK": [600, 330], DUNLOW: [905, 300], "CROOK HEAD": [735, 150], "GREY KNOLL": [585, 90], HALLOWMERE: [250, 520], TORRAN: [330, 340], "FERRY NESS": [905, 100] };
  const ROADS = [["TARNWICK", "SALT END"], ["TARNWICK", "ASKERBY"], ["SALT END", "DUNLOW"], ["ASKERBY", "NETHER WICK"], ["ASKERBY", "DUNLOW"], ["ASKERBY", "CROOK HEAD"], ["DUNLOW", "FERRY NESS"], ["CROOK HEAD", "FERRY NESS"], ["CROOK HEAD", "GREY KNOLL"], ["NETHER WICK", "GREY KNOLL"], ["HALLOWMERE", "TORRAN"], ["TARNWICK", "NETHER WICK"], ["DUNLOW", "CROOK HEAD"]];
  const ROUTE = ["TARNWICK", "SALT END", "DUNLOW", "ASKERBY", "CROOK HEAD", "GREY KNOLL"], TIMES = ["02.58", "03.21", "04.02", "04.40", "05.27", "06.15"];
  function create() {
    const S = { step: 0, cell: cellOf(TOWNS[ROUTE[0]]), note: "", done: false, since: 9 };
    return {
      S, right: () => S.done ? -1 : cellOf(TOWNS[ROUTE[S.step + 1]]),
      watch(i) { if (S.done) return false; S.cell = i; if (i !== this.right()) { S.note = `Nothing passes in ${name(i)}. The van waits at a light.`; return false; } S.step++; S.since = 0; S.note = ""; S.done = S.step === ROUTE.length - 1; return true; },
      again() { Object.assign(S, { step: 0, cell: cellOf(TOWNS[ROUTE[0]]), note: "", done: false, since: 9 }); },
      goal: () => S.done ? "The van stops at Grey Knoll, at a wool shop. Nothing to fear: she was out of yarn." : S.note || `The Weaver's van is in ${ROUTE[S.step].toLowerCase().replace(/(^| )./g, (c) => c.toUpperCase())}. The last box says where it goes next. Choose the square with that town.`,
      hint: () => S.done ? null : `${ROUTE[S.step + 1]} is in square ${name(cellOf(TOWNS[ROUTE[S.step + 1]]))}.`,
    };
  }
  function build() {
    const R = CORE.rng(43), blob = (x, y, cx, cy, rx, ry) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2, salt = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    const value = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = CORE.ease(x - i), v = CORE.ease(y - j), a = salt(i, j), b = salt(i + 1, j), c = salt(i, j + 1), d = salt(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }, rough = (x, y) => (value(x / 130, y / 130) - .5) * 1.5 + (value(x / 52, y / 60) - .5) * .95 + (value(x / 21, y / 24) - .5) * .5 + (value(x / 9, y / 9) - .5) * .24;
    const cols = W / P, rows = H / P, land = new Uint8Array(cols * rows); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = i * P, y = j * P, main = Math.max(blob(x, y, 790, 660, 265, 215), blob(x, y, 720, 270, 235, 250), blob(x, y, 880, 100, 130, 120)), isle = Math.max(blob(x, y, 280, 440, 190, 185), blob(x, y, 470, 640, 26, 50), blob(x, y, 395, 80, 46, 74)); land[j * cols + i] = Math.max(main, isle) + rough(x, y) > .16 ? 1 : 0; }
    for (const [x, y] of Object.values(TOWNS)) for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) land[(Math.round(y / P) + j) * cols + Math.round(x / P) + i] = 1;
    const wild = (a, b, k) => { const n = 5, pts = [a], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let i = 1; i < n; i++) { const t = i / n, s = (R() - .5) * k; pts.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / l * s, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / l * s]); } pts.push(b); return CORE.smooth(pts, 9).map(([x, y], i, all) => i && i < all.length - 1 ? [x + (R() - .5) * 4.4, y + (R() - .5) * 4.4] : [x, y]); };
    const roads = ROADS.map(([a, b]) => ({ a, b, pts: wild(TOWNS[a], TOWNS[b], 76) })), lanes = [], on = (e) => land[Math.round(e[1] / P) * cols + Math.round(e[0] / P)]; for (const [x, y] of Object.values(TOWNS)) for (let i = 0; i < 11; i++) { const h = i * .571 + R() * .3, l = 60 + R() * 130, e = [x + Math.cos(h) * l, y + Math.sin(h) * l]; if (on(e)) { lanes.push(wild([x, y], e, 50)); const f = [e[0] + (R() - .5) * 120, e[1] + (R() - .5) * 120]; if (on(f)) lanes.push(wild(e, f, 30)); } }
    return { land, cols, rows, roads, lanes };
  }
  function painter() {
    const M = build(), base = {};   /* sea, land and coast do not change: drawn once */
    const paint = (ctx) => {
      ctx.fillStyle = "#4e6794"; ctx.fillRect(0, 0, W, H); const at = (i, j) => i < 0 || j < 0 || i >= M.cols || j >= M.rows ? 0 : M.land[j * M.cols + i]; ctx.fillStyle = "#92a7c6"; for (let j = 0; j < M.rows; j++) for (let i = 0; i < M.cols; i++) if (!at(i, j)) ctx.fillRect(i * P + .6, j * P + .6, P - 1.3, P - 1.3);
      ctx.fillStyle = "#0a0f2e"; for (let j = 0; j < M.rows; j++) for (let i = 0; i < M.cols; i++) if (at(i, j)) ctx.fillRect(i * P, j * P, P + .5, P + .5); ctx.fillStyle = "#dfe7fb"; for (let j = 0; j < M.rows; j++) for (let i = 0; i < M.cols; i++) if (at(i, j)) { if (!at(i - 1, j)) ctx.fillRect(i * P - 1.5, j * P, 2.6, P); if (!at(i + 1, j)) ctx.fillRect(i * P + P - 1, j * P, 2.6, P); if (!at(i, j - 1)) ctx.fillRect(i * P, j * P - 1.5, P, 2.6); if (!at(i, j + 1)) ctx.fillRect(i * P, j * P + P - 1, P, 2.6); }
    };
    const stroke = (ctx, list, colour, width) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.beginPath(); for (const p of list) p.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](...q)); ctx.stroke(); };
    const between = (a, b) => { const r = M.roads.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a)); return r.a === a ? r.pts : [...r.pts].reverse(); };
    return {
      M, draw(ctx, t, G, make, near) {   /* near: the closer view of a phone, with larger names and without the boxes */
        const S = G.S; if (!base.c) { base.c = make(W, H); paint(base.c.getContext("2d")); } ctx.globalAlpha = 1; ctx.drawImage(base.c, 0, 0, W, H);
        ctx.setLineDash([3, 4]); rule(ctx, Array.from({ length: 8 }, (_, i) => [CELL.x + i * CELL.w, 0, CELL.x + i * CELL.w, H]), "#4fc2de", 2.6); rule(ctx, Array.from({ length: 4 }, (_, i) => [0, CELL.y + i * CELL.h, W, CELL.y + i * CELL.h]), "#4fc2de", 2.6); ctx.setLineDash([2, 2]); rule(ctx, [...Array.from({ length: 8 }, (_, i) => [CELL.x + (i + .5) * CELL.w - CELL.w, 0, CELL.x + (i + .5) * CELL.w - CELL.w, H]), ...Array.from({ length: 3 }, (_, i) => [0, CELL.y + (i + .5) * CELL.h, W, CELL.y + (i + .5) * CELL.h])], "#dfe7fb99", 1.6); ctx.setLineDash([]);
        const cx = CELL.x + S.cell % CELL.cols * CELL.w, cy = CELL.y + Math.floor(S.cell / CELL.cols) * CELL.h; ctx.globalAlpha = .74; box(ctx, cx, cy, CELL.w, CELL.h, "#1f93bd"); ctx.globalAlpha = 1;
        stroke(ctx, M.lanes, "#1f6fb0", 2.2); stroke(ctx, M.roads.map((r) => r.pts), "#2f9fce", 4.4); stroke(ctx, M.roads.map((r) => r.pts), "#8fe6ea", 1.8);
        const way = []; for (let i = 0; i < S.step; i++) { const pts = between(ROUTE[i], ROUTE[i + 1]); way.push(...pts.slice(0, i === S.step - 1 ? Math.ceil(pts.length * CORE.clamp(S.since / 1.4)) + 1 : pts.length)); } if (way.length > 1) { ctx.setLineDash([8, 5]); stroke(ctx, [way], "#fff", 6); ctx.setLineDash([]); }
        const big = near ? 1.45 : 1; say(ctx, name(S.cell), cx + 8, cy + 12 + 10 * big, 16 * big, "#e6f7fb"); if (!near) say(ctx, "WATCHED", cx + CELL.w - 8, cy + 22, 14, "#e6f7fb", LABEL, "right"); for (let i = 0; i < CELL.cols * CELL.rows; i++) if (i !== S.cell) say(ctx, name(i), CELL.x + i % CELL.cols * CELL.w + 8, CELL.y + Math.floor(i / CELL.cols) * CELL.h + 12 + 10 * big, 13 * big, "#7fdcf0");
        for (let i = 0; i <= S.step; i++) {
          const [x, y] = TOWNS[ROUTE[i]], by = 632 - i * 84, bx = 1130, last = i === S.step; ctx.globalAlpha = 1; if (!near) rule(ctx, [[x + 12, y, bx - 60, by + 26], [bx - 60, by + 26, bx, by + 26]], "#e9f0fb", 2.4); box(ctx, x - 12, y - 12, 24, 24, "#0a0f2e", "#fff", 4); box(ctx, x - 5, y - 7, 10, 14, null, "#fff", 2.6); if (near) continue;
          box(ctx, bx, by, 300, 54, "#0a1034"); ctx.strokeStyle = "#e9f0fb"; ctx.lineWidth = 3; ctx.beginPath(); for (const [i2, j2] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const X = bx + 300 * i2, Y = by + 54 * j2, q = i2 ? -12 : 12, r = j2 ? -12 : 12; ctx.moveTo(X + q, Y); ctx.lineTo(X, Y); ctx.lineTo(X, Y + r); } ctx.stroke(); say(ctx, `${TIMES[i]} / ${ROUTE[i]}`, bx + 12, by + 22, 14, "#e9f0fb"); say(ctx, last && S.done ? "STOPPED" : `NEXT / ${ROUTE[i + 1]}`, bx + 12, by + 44, 13, last ? "#8fe6ea" : "#3f73c0");
        }
        ctx.font = `${14 * big}px ${LABEL}`; for (const [n, [x, y]] of Object.entries(TOWNS)) { const w = ctx.measureText(n).width + 14, h = 22 * big, left = near ? CORE.clamp(x - w / 2, 444, 1056 - w) : x - w - 18, top = near ? y - 20 - h : y - 28; if (near && x < 440) continue; box(ctx, left, top, w, h, "#04071a"); say(ctx, n, left + 7, top + h * .73, 14 * big, "#6fd6ee"); }
        box(ctx, 1130, 10, 356, 150, "#0a1034", "#4fc2de", 2); box(ctx, 1130, 124, 356, 36, "#15628f", "#4fc2de", 2); say(ctx, "/WATCH/NORTH/ROADS.LOG", 1142, 147, 11, "#bfeaf5"); for (let i = 0; i < 5; i++) [String(12160 + i * 7), code(i + 60), "0." + (i * 3 % 9), "00:0" + i + "." + String(Math.floor(t * (i + 1)) % 60).padStart(2, "0")].forEach((s, k) => say(ctx, s, 1142 + [0, 90, 190, 250][k], 34 + i * 20, 17, "#bfeaf5", MONO));
      },
    };
  }
  const API = { create, painter, build, CELL, TOWNS, ROUTE, cellOf, name, W, H, P };
  if (typeof module === "object" && module.exports) module.exports = API; else root.REGION = API;
})(typeof window === "undefined" ? globalThis : window);
