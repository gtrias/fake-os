"use strict";
/* The net of MADEIXA on a canvas: rings, white net, red net, transport lines, city. Units of the wall, 1900 x 1000. */
(function (root) {
  const CORE = root.CORE || require("./core.js"), { clamp, CENTRE, STATIONS, LINES, SHUT, PLACE } = CORE, TAU = Math.PI * 2;
  const WHITE = "#cdd4d8", RED = "#c13d54", MONO = '"Madeixa Mono", monospace', LABEL = '"Madeixa Label", sans-serif';
  const MID = [975, 490];   /* where the free forms turn; the flat net has its own centre */

  function make(city) {
    const { nodes, edges, wide, river } = city, N = nodes.length, forms = CORE.shapes(nodes), X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), R = CORE.rng(5);
    const streets = edges.filter((e) => e[3] !== "mesh"), order = edges.map((e, i) => ({ a: e[0], b: e[1], w: e[2], mesh: e[3] === "mesh", core: e[3] === "core", late: R() * 260 }));
    const tags = Array.from({ length: 16 }, () => [Math.floor(R() * N), "ABCDEFKTW"[Math.floor(R() * 9)] + "ELNORX"[Math.floor(R() * 6)] + "-" + (10 + Math.floor(R() * 890))]);
    const redTags = Array.from({ length: 15 }, () => { let n; do n = nodes[Math.floor(R() * N)]; while (Math.hypot(n.x, n.y) < 150 || n.x < -430 || n.x > 640); return [n.x + 8, n.y - 6, (10 + Math.floor(R() * 89)) + "-" + ["rep", "drv", "stm", "low"][Math.floor(R() * 4)]]; });
    const weave = [...wide, { pts: river, w: 13, river: true }].map(({ pts, w, river: wet }) => {   /* a ribbon: outline and the dark triangles inside it */
      const half = w * (wet ? .85 : .68), side = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), bits = [];
      for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < w / 1.7; k++) { const t = R(), s = (R() * 1.7 - .85) * half, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + side[i][0] * s, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + side[i][1] * s, r = 1.2 + R() * 1.9, h = R() * TAU; bits.push([x + Math.cos(h) * r, y + Math.sin(h) * r, x + Math.cos(h + 2.2) * r, y + Math.sin(h + 2.2) * r, x + Math.cos(h + 4) * r, y + Math.sin(h + 4) * r]); }
      return { pts, w: half * 2, wet, bits };
    });
    const trace = (ctx, pts, share = 1) => { const n = (pts.length - 1) * share, whole = Math.floor(n); ctx.moveTo(...pts[0]); for (let i = 1; i <= whole; i++) ctx.lineTo(...pts[i]); if (whole < pts.length - 1 && n > whole) { const [a, b] = [pts[whole], pts[whole + 1]], f = n - whole; ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); } };
    const flatStreets = (ctx) => { for (const [a, b] of streets) { ctx.moveTo(nodes[a].x, nodes[a].y); ctx.lineTo(nodes[b].x, nodes[b].y); } };
    const tubes = Object.entries(LINES).map(([name, stops]) => ({ name, pts: CORE.smooth(stops.map((s) => STATIONS[s]), 12) }));
    const names = Object.keys(STATIONS), triangles = [];   /* triangulation: every pair of stations with no third one in the circle between them */
    for (let i = 0; i < names.length; i++) for (let j = 0; j < i; j++) { const a = STATIONS[names[i]], b = STATIONS[names[j]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2; if (names.every((n, k) => k === i || k === j || Math.hypot(STATIONS[n][0] - m[0], STATIONS[n][1] - m[1]) >= r * .86)) triangles.push([a, b]); }

    /* where every node is now */
    function place(v, time, side) {
      const A = forms[v.from], B = forms[v.to], m = v.morph, f = v.flat, bend = .3 * Math.sin(time * .31) + 2.6 * Math.sin(Math.PI * m) * (1 - f), rot = .75 * Math.sin(time * .21), tilt = .22 * Math.sin(time * .19), ct = Math.cos(tilt), st = Math.sin(tilt), dx = (MID[0] - CENTRE[0]), dy = (MID[1] - CENTRE[1]);
      for (let i = 0; i < N; i++) {
        const k = i * 3; let x = A[k] + (B[k] - A[k]) * m, y = A[k + 1] + (B[k + 1] - A[k + 1]) * m, z = A[k + 2] + (B[k + 2] - A[k + 2]) * m;
        if (f < 1) { const h = rot + bend * y / 300, c = Math.cos(h), s = Math.sin(h), u = x * c + z * s; z = -x * s + z * c; x = u; const w = y * ct - z * st; z = y * st + z * ct; y = w; const p = 1150 / (1150 + z); x = x * p + dx; y = y * p + dy; }
        if (f > 0) { const n = nodes[i]; x += (n.x - x) * f; y += (side ? (n.deep ? 150 + n.y * .03 + (n.own - .5) * 7 : (n.own - .5) * 46 + n.y * .13) - y : n.y - y) * f; z *= 1 - f; }
        X[i] = x; Y[i] = y; Z[i] = z;
      }
    }
    /* lines are collected by colour, strength and width, so that each group is one stroke */
    const groups = Array.from({ length: 2 * 4 * 4 }, () => []);
    function lines(ctx, v, o) {
      for (const g of groups) g.length = 0;
      const f = v.flat, front = v.red >= 1 ? 1e9 : v.red <= 0 ? -1e9 : -900 + 2100 * v.red;
      for (let i = 0; i < order.length; i++) {
        const e = order[i]; if (o.lite && e.mesh && i % 2) continue;
        const { a, b } = e, len = Math.hypot(X[a] - X[b], Y[a] - Y[b], Z[a] - Z[b]); let s = clamp(1.25 - len / (e.mesh ? 120 : 190)) * (e.mesh ? .55 : .95) * (Z[a] > 120 ? .6 : 1);
        if (f > 0) s += ((e.mesh ? 0 : e.core ? .8 : clamp(.7 + e.w * .06)) - s) * f;
        if (s < .05) continue;
        const red = X[a] + e.late < front ? 1 : 0, w = f > 0 && !e.mesh ? 1 + (e.w - 1) * f : 1;
        groups[red * 16 + Math.min(3, Math.floor(s * 4)) * 4 + (w < 1.5 ? 0 : w < 2.6 ? 1 : w < 4.4 ? 2 : 3)].push(a, b);
      }
      ctx.lineCap = "round"; if (v.red <= 0) ctx.globalCompositeOperation = "lighter";   /* where white threads meet, they shine */
      groups.forEach((g, i) => {
        if (!g.length) return; ctx.beginPath(); for (let k = 0; k < g.length; k += 2) { ctx.moveTo(X[g[k]], Y[g[k]]); ctx.lineTo(X[g[k + 1]], Y[g[k + 1]]); }
        ctx.strokeStyle = i >= 16 ? RED : WHITE; ctx.globalAlpha = o.alpha * (v.red <= 0 ? [.13, .27, .42, .6] : [.2, .44, .68, .94])[Math.floor(i / 4) % 4]; ctx.lineWidth = [1.2, 2, 3.4, 5.6][i % 4] * (o.weight || 1); ctx.stroke();
      });
      if (f < 1 && !o.lite) { ctx.globalAlpha = .9 * (1 - f) * o.alpha; ctx.fillStyle = v.red > .5 ? RED : "#f6f9fa"; for (let i = 0; i < N; i += 2) ctx.fillRect(X[i] - 1.4, Y[i] - 1.4, 2.8, 2.8); }
      ctx.globalCompositeOperation = "source-over";
    }
    function ribbons(ctx, share) {
      for (const { pts, w, wet, bits } of weave) {
        ctx.globalAlpha = share * .94; ctx.strokeStyle = wet ? "#bf4a61" : RED; ctx.lineCap = "butt"; ctx.lineJoin = "round"; ctx.lineWidth = w; ctx.beginPath(); trace(ctx, pts); ctx.stroke();
        ctx.globalAlpha = share * .45; ctx.fillStyle = "#5d1f34"; ctx.beginPath(); for (const b of bits) { ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.lineTo(b[4], b[5]); } ctx.fill();
      }
    }
    const text = (ctx, s, x, y, size, colour, font = LABEL, align = "left") => { ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.fillStyle = colour; ctx.fillText(s, x, y); };
    function cityMap(ctx, v, o) {
      const L = o.layers;
      if (v.map > 0 && L.river) { ctx.lineCap = "butt"; ctx.lineJoin = "round"; for (const [w, c, a] of [[40, "#9fd4ee", .55], [36, "#1f7fb0", .95]]) { ctx.globalAlpha = v.map * a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); trace(ctx, river, v.map); ctx.stroke(); } }
      if (v.map > 0 && L.streets) { ctx.globalAlpha = v.map * .5; ctx.strokeStyle = "#7fc3e6"; ctx.lineWidth = 1.3; ctx.beginPath(); flatStreets(ctx); ctx.stroke(); }
      if (v.mesh > 0 && L.mesh) { ctx.globalAlpha = .75 - .45 * v.map; ctx.strokeStyle = "#e8edf0"; ctx.lineWidth = 1.4; ctx.beginPath(); triangles.forEach(([a, b], i) => { const p = clamp(v.mesh * 2 - i / triangles.length); if (p) { ctx.moveTo(...a.slice(0, 2)); ctx.lineTo(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p); } }); ctx.stroke(); }
      if (v.tubes > 0 && L.tubes) {
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        tubes.forEach(({ pts }, i) => { const p = clamp(v.tubes * 1.6 - i * .15); if (!p) return; for (const [w, c, d] of [[8.5, "#e8edf0", []], [5, ["#e8edf0", "#17283b", "#4fb3e0", "#17283b", "#8aa9c0"][i], []], ...(i === 3 ? [[2.4, "#e8edf0", [9, 9]]] : [])]) { ctx.globalAlpha = 1; ctx.setLineDash(d); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); trace(ctx, pts, p); ctx.stroke(); } ctx.setLineDash([]); });
        for (const [name, [x, y, open]] of Object.entries(STATIONS)) {
          if (v.tubes < clamp(.15 + (x + 460) / 1300)) continue; ctx.globalAlpha = 1; ctx.lineWidth = 2.6; ctx.fillStyle = open ? "#17283b" : RED; ctx.strokeStyle = "#f2f5f6"; ctx.beginPath(); ctx.arc(x, y, open ? 6 : 8, 0, TAU); ctx.fill(); ctx.stroke();
          if (!open) { ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke(); }
          if (v.map > .3 && L.labels && (!o.names || !open || !x) && (name !== CORE.LEVELS[o.level].place || v.map < .75 || v.meet > 0)) { ctx.globalAlpha = clamp((v.map - .3) * 3); ctx.strokeStyle = "#13243a"; ctx.lineWidth = 5; ctx.font = `${o.names || 11}px ${LABEL}`; ctx.textAlign = "left"; ctx.strokeText(name, x + 13, y - 9); ctx.fillStyle = open ? "#d7e2e8" : "#ff9dab"; ctx.fillText(name, x + 13, y - 9); }
        }
      }
      const mark = ([x, y], a, title, note, big) => {
        const r = (big ? 34 : 26) + 90 * (1 - a), s = o.names ? 1.5 : 1; ctx.globalAlpha = a; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(x + i * r, y + j * (r - 12)); ctx.lineTo(x + i * r, y + j * r); ctx.lineTo(x + i * (r - 12), y + j * r); } ctx.moveTo(x, y - r - 60); ctx.lineTo(x, y - r); ctx.moveTo(x, y + r); ctx.lineTo(x, y + r + 60); ctx.moveTo(x - r - 60, y); ctx.lineTo(x - r, y); ctx.stroke();
        ctx.font = `${17 * s}px ${LABEL}`; const w = Math.max(ctx.measureText(title).width, note.length * 8.6 * s) + 26; ctx.fillStyle = "#e9eef0"; ctx.fillRect(x + r + 14, y - 26 * s, w, 50 * s); text(ctx, title, x + r + 26, y - 5 * s, 17 * s, "#10233a"); text(ctx, note, x + r + 26, y + 14 * s, 15 * s, "#10233a", MONO);
      };
      if (v.map > .75 && v.meet < .05) { const l = CORE.LEVELS[o.level]; mark(STATIONS[l.place], clamp((v.map - .75) * 4), l.place, l.note); }
      if (v.meet > 0) {
        ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.setLineDash([14, 10]); SHUT.forEach((n, i) => { const a = STATIONS[n], b = STATIONS[SHUT[(i + 1) % 3]], p = clamp(v.meet * 3 - i * .4), q = clamp(v.meet * 3 - 1.6); ctx.globalAlpha = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p); if (q) { ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (PLACE[0] - a[0]) * q, a[1] + (PLACE[1] - a[1]) * q); } ctx.stroke(); }); ctx.setLineDash([]);
        if (v.meet > .85) mark(PLACE, clamp((v.meet - .85) * 7), "THE WEAVER'S ROOM", "under plover green, door 3", true);
      }
    }

    /* rings: a bright circle in the middle, arcs of small blocks round it, long blocks at the edges */
    const arcs = [[180, 30, 9, 7], [235, 40, 8, 9], [325, 70, 24, 16], [430, 170, 32, 15], [476, 170, 44, 15], [545, 60, 26, 12]].map(([r, n, long, thick], k) => ({ r, turn: (k % 2 ? -1 : 1) * (.05 + .03 * k), bits: Array.from({ length: n * 2 }, () => ({ a: Math.pow(R(), k > 2 ? 1.5 : 1) * TAU * (k > 2 ? .8 : 1), dr: (R() + R() - 1) * 24, l: long * (.4 + R()), t: thick * (.4 + R() * .9), s: .55 + R() * .45 })) })), dust = Array.from({ length: 620 }, () => [R() * TAU, 90 + (R() + R() * R()) * 330, .8 + R() * 1.6]);
    const flare = Array.from({ length: 120 }, () => ({ a: (R() < .5 ? 0 : Math.PI) + (R() + R() - 1) * .62, d: 700 + R() * 420, l: 40 + R() * 120, t: 8 + R() * 20, s: .35 + R() * .6 })), rays = Array.from({ length: 34 }, () => ({ a: R() * TAU, c: (R() - .5) * 1.2, l: 180 + R() * 420, n: R() })), inner = Array.from({ length: 90 }, () => [R() * TAU, Math.sqrt(R()) * 58, R() * TAU, Math.sqrt(R()) * 58]);
    const codes = Array.from({ length: 34 }, () => [R() * TAU, 130 + R() * 520, (10 + Math.floor(R() * 89)) + "-" + (R() < .5 ? CORE.rng(R() * 1e6)().toString(16).slice(3, 6).toUpperCase() : Math.floor(R() * 990))]);
    function rings(ctx, a, time) {
      const go = 1 + (1 - a) * 1.6, cx = 950, cy = 500; ctx.save(); ctx.translate(cx, cy); ctx.scale(go, go); ctx.fillStyle = "#d3dad6"; ctx.strokeStyle = "#d3dad6";
      ctx.lineWidth = 1.2; ctx.setLineDash([2, 6]); for (const { a: h, c, l, n } of rays) { ctx.globalAlpha = a * (.25 + .4 * n); ctx.beginPath(); ctx.moveTo(Math.cos(h) * 88, Math.sin(h) * 88); ctx.quadraticCurveTo(Math.cos(h + c * .3) * l * .6, Math.sin(h + c * .3) * l * .6, Math.cos(h + c) * l, Math.sin(h + c) * l); ctx.stroke(); } ctx.setLineDash([]);
      for (const { r, turn, bits } of arcs) for (const b of bits) { ctx.save(); ctx.rotate(b.a + time * turn); ctx.globalAlpha = a * b.s; ctx.fillRect(r + b.dr - b.t / 2, -b.l / 2, b.t, b.l); ctx.restore(); }
      for (const b of flare) { const d = 700 + (b.d - 700 + time * 26) % 420, k = d / 760; ctx.save(); ctx.rotate(b.a + Math.sin(time * .1) * .05); ctx.globalAlpha = a * b.s * clamp((d - 690) / 90); ctx.fillRect(d, -b.t / 2, b.l * k, b.t * k); ctx.restore(); }
      ctx.globalAlpha = a * .75; for (const [h, r, s] of dust) ctx.fillRect(Math.cos(h + time * .03) * r, Math.sin(h + time * .03) * r, s * 1.5, s * 1.5);
      for (const [w, s] of [[64, .1], [40, .16], [26, .3], [15, .8], [6, 1]]) { ctx.globalAlpha = a * s; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, 80, 0, TAU); ctx.stroke(); }
      ctx.lineWidth = 1; ctx.globalAlpha = a * .5; ctx.beginPath(); for (const [p, q, r, s] of inner) { ctx.moveTo(Math.cos(p + time * .2) * q, Math.sin(p + time * .2) * q); ctx.lineTo(Math.cos(r + time * .2) * s, Math.sin(r + time * .2) * s); } ctx.stroke();
      ctx.globalAlpha = a * .95; for (const [h, r, s] of codes) text(ctx, s, Math.cos(h) * r, Math.sin(h) * r * .8, 13, "#e3e9e6", MONO); ctx.restore();
    }

    /* o: alpha, layers, level, lite, side, weight, names */
    function draw(ctx, v, time, o) {
      ctx.save();
      if (v.rings < 1) {
        ctx.save(); ctx.translate(...CENTRE); place(v, v.still ? 1.7 : time, o.side); const fade = (1 - v.rings) * (1 - .74 * v.map);
        if (!o.off) { lines(ctx, v, { ...o, alpha: fade }); if (v.flat > .6 && !o.side) ribbons(ctx, (v.flat - .6) * 2.5 * v.red * (1 - .8 * v.map)); }
        if (v.flat > .9 && v.map < .9 && !o.side && o.layers.labels) { ctx.globalAlpha = (1 - v.map) * .9; for (const [x, y, s] of redTags) text(ctx, s, x, y, 13, "#c94a5f", MONO); }
        if (v.flat < .3 && !o.lite && o.layers.labels) { ctx.globalAlpha = (1 - v.flat * 3) * (1 - v.rings); for (const [n, s] of tags) text(ctx, s, X[n] + 7, Y[n] - 5, 12, v.red > .5 ? "#e08a98" : "#e3e9e6", MONO); }
        if (!o.side) cityMap(ctx, v, o); ctx.restore();
      }
      if (v.rings > 0 && !o.side) rings(ctx, v.rings, v.still ? 2 : time);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    return { draw, trace, flatStreets, tubes, count: N };
  }
  const API = { make, WHITE, RED, MONO, LABEL };
  if (typeof module === "object" && module.exports) module.exports = API; else root.NET = API;
})(typeof window === "undefined" ? globalThis : window);
