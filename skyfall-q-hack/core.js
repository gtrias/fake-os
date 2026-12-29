"use strict";
/* MADEIXA without a page: the city and its transport lines, the forms of the net, the pairs with the hidden
   word, and the order of the story. Lengths are units of the wall, 1900 x 1000; the city has its origin in its centre. */
(function (root) {
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---------- the city ---------- */
  const CENTRE = [905, 600], FIELD = { left: 60, right: 1840, top: 104, bottom: 880 };
  const BOUNDS = [FIELD.left - CENTRE[0], FIELD.top - CENTRE[1], FIELD.right - CENTRE[0], FIELD.bottom - CENTRE[1]];
  const inside = ([x, y]) => x >= BOUNDS[0] && x <= BOUNDS[2] && y >= BOUNDS[1] && y <= BOUNDS[3];
  const STATIONS = {   /* name: [x, y, open] */
    "SPINDLE CROSS": [0, 0, 1], SALTCOTE: [-440, 70, 1], TIDEGATE: [-310, 26, 1], "FENNEL ROW": [-160, 18, 1], MILLRUSH: [140, -34, 1], "OSTLER YARD": [276, -66, 1], GALLOWMEAD: [420, -84, 1], CORVANE: [590, -150, 1],
    "THISTLE BANK": [-170, -420, 1], "HARRIER LANE": [-130, -280, 1], "BOBBIN HILL": [-64, -140, 1], "SEVEN LOOMS": [104, 84, 1], "LANTERN STAIR": [214, 166, 0], "WHELK STEPS": [430, 186, 1],
    "BITTERN DOCK": [-390, 178, 1], WEXMILL: [-220, 168, 1], "PENNY BASIN": [-90, 108, 1], "PLOVER GREEN": [112, -196, 1], OLDWATER: [210, -330, 1], DUNMARROW: [330, -440, 1],
    LARKSPUR: [-446, -330, 1], LINTMOOR: [-262, -214, 0], ROOKWYND: [340, -240, 0], "QUARREL HILL": [540, -330, 1], HEMPFIELD: [-450, -110, 1], "SEXTON PARK": [452, 118, 1], INKHORN: [618, 44, 1],
  };
  const LINES = {
    Dyer: ["SALTCOTE", "TIDEGATE", "FENNEL ROW", "SPINDLE CROSS", "MILLRUSH", "OSTLER YARD", "GALLOWMEAD", "CORVANE"],
    Fuller: ["THISTLE BANK", "HARRIER LANE", "BOBBIN HILL", "SPINDLE CROSS", "SEVEN LOOMS", "LANTERN STAIR", "WHELK STEPS"],
    Carder: ["BITTERN DOCK", "WEXMILL", "PENNY BASIN", "SPINDLE CROSS", "PLOVER GREEN", "OLDWATER", "DUNMARROW"],
    Reeler: ["LARKSPUR", "LINTMOOR", "BOBBIN HILL", "PLOVER GREEN", "ROOKWYND", "QUARREL HILL"],
    Warp: ["HEMPFIELD", "TIDEGATE", "PENNY BASIN", "SEVEN LOOMS", "SEXTON PARK", "INKHORN"],
  };
  const SHUT = Object.keys(STATIONS).filter((n) => !STATIONS[n][2]);
  const PLACE = [0, 1].map((i) => SHUT.reduce((sum, n) => sum + STATIONS[n][i], 0) / SHUT.length);   /* the middle of the three closed stations */
  const RIVER = [[700, -520], [610, -430], [480, -405], [400, -350], [428, -270], [505, -200], [500, -110], [400, -10], [300, 40], [190, 52], [60, 60], [-60, 62], [-130, 96], [-150, 160], [-240, 200], [-300, 262], [-420, 300]];
  const WIDE = [   /* the ribbons of the net: points and width */
    [[[-845, -60], [-700, -92], [-560, -30], [-470, -40], [-385, 20], [-300, 60], [-215, 48], [-140, 20], [-70, 22]], 10], [[[-385, 20], [-450, 110], [-560, 150], [-640, 90], [-700, 120]], 9],
    [[[-520, -390], [-430, -300], [-330, -250], [-240, -130], [-190, -70], [-110, -45]], 9], [[[-205, -470], [-215, -340], [-160, -230], [-150, -150], [-70, -80]], 5.5],
    [[[30, -70], [60, -120], [70, -260], [150, -330], [150, -492]], 7.5], [[[70, -260], [190, -300], [300, -390], [330, -492]], 5],
    [[[60, -14], [140, -34], [276, -66], [420, -84], [500, -50], [620, -80], [760, -190], [900, -230]], 12], [[[420, -84], [470, 40], [600, 90], [700, 30], [810, 40], [935, 0]], 11],
    [[[60, 50], [104, 84], [214, 176], [380, 224], [520, 285]], 7.5], [[[104, 84], [40, 180], [70, 285]], 4.5], [[[-140, 20], [-260, 120], [-440, 170], [-620, 230]], 5.5],
    [[[-150, 0], [-110, -70], [0, -98], [120, -80], [180, -10], [130, 66], [0, 92], [-110, 64], [-150, 0]], 5], [[[-300, 60], [-330, -60], [-240, -200], [-60, -260], [70, -260], [230, -200], [300, -66]], 3.5],
  ];
  const smooth = (pts, step = 26) => {   /* Catmull-Rom through the points, sampled */
    const out = []; const at = (i) => pts[clamp(i, 0, pts.length - 1)];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
    }
    out.push(pts.at(-1)); return out;
  };
  function city(seed = 11) {
    const R = rng(seed), xs = [], ys = [], cells = new Map(), edges = [], known = new Set(), wide = [], spread = () => R() + R() + R() - 1.5;
    const node = (x, y) => {
      const cx = Math.floor(x / 8), cy = Math.floor(y / 8);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of cells.get(`${cx + i},${cy + j}`) || []) if (Math.hypot(xs[n] - x, ys[n] - y) < 7) return n;
      const key = `${cx},${cy}`, n = xs.length; xs.push(x); ys.push(y); (cells.get(key) || cells.set(key, []).get(key)).push(n); return n;
    };
    const join = (a, b, w, kind) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (a === b || known.has(key)) return; known.add(key); edges.push([a, b, w, kind]); };
    const road = (pts, w, kind = "street") => { let last = -1; for (const p of pts) { if (!inside(p)) { last = -1; continue; } const n = node(...p); if (last >= 0) join(last, n, w, kind); last = n; } };
    for (const [pts, w] of WIDE) { const line = smooth(pts).filter(inside); wide.push({ pts: line, w }); road(line, w, "wide"); }
    const wander = (x, y, heading, length, w) => {
      const pts = [[x, y]]; let turn = 0;
      for (let d = 0; d < length; d += 30) { if (R() < .42) { turn = spread() * .62 - turn * .4; heading += turn; } x += Math.cos(heading) * 30; y += Math.sin(heading) * 30; pts.push([x, y]); if (!inside([x, y])) break; if (R() < .1) wander(x, y, heading + (R() < .5 ? -1 : 1) * (.5 + R() * .8), length * (.25 + R() * .4) - d * .2, Math.max(1.3, w * .6)); }
      road(pts, w);
    };
    for (let i = 0; i < 58; i++) { const a = i / 58 * TAU + spread() * .07; wander(Math.cos(a) * (20 + R() * 90), Math.sin(a) * (10 + R() * 60), a, 240 + R() * R() * 900, 1.5 + R() ** 3 * 6.5); }
    for (let i = 0; i < 230; i++) {   /* long straight strokes across */
      const a = R() * TAU, r = 20 + R() * 400, x = Math.cos(a) * r * 1.35, y = Math.sin(a) * r * .8, h = R() * TAU, l = 50 + R() * R() * 300, n = Math.ceil(l / 40);
      road(Array.from({ length: n + 1 }, (_, k) => [x + Math.cos(h) * l * k / n, y + Math.sin(h) * l * k / n]), 1.2 + R() * 1.7);
    }
    const core = []; for (let i = 0; i < 560; i++) core.push(node(spread() * 158, spread() * 92));
    const near = (n, list, k, max) => { const best = []; for (const m of list) { const d = Math.hypot(xs[n] - xs[m], ys[n] - ys[m]); if (m === n || d >= max || (best.length === k && d >= best[k - 1][1])) continue; let i = best.length; while (i && best[i - 1][1] > d) i--; best.splice(i, 0, [m, d]); if (best.length > k) best.pop(); } return best; };
    const buckets = new Map(), spot = (v) => Math.floor(v / 60), ids = new Set(core); xs.forEach((x, n) => { const key = `${spot(x)},${spot(ys[n])}`; (buckets.get(key) || buckets.set(key, []).get(key)).push(n); });
    const around = (n) => { const out = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const b = buckets.get(`${spot(xs[n]) + i},${spot(ys[n]) + j}`); if (b) out.push(...b); } return out; };
    for (const n of ids) for (const [m] of near(n, around(n).filter((m) => ids.has(m)), 5, 60)) join(n, m, 1.9, "core");
    const all = xs.map((_, i) => i); for (const n of all) for (const [m] of near(n, around(n), 3, 60)) join(n, m, 1, "mesh");
    /* place of every node on a sheet: turn round the centre and rank outwards. Neighbours stay neighbours in each form. */
    const far = all.map((n) => Math.hypot(xs[n], ys[n] / .62)), rank = []; [...all].sort((p, q) => far[p] - far[q]).forEach((n, i) => { rank[n] = i / (all.length - 1); });
    const deep = new Set(edges.filter((e) => e[3] === "wide").flatMap((e) => e.slice(0, 2)));   /* the ribbons lie lower: seen from the side they are a second layer */
    const nodes = all.map((n) => ({ x: xs[n], y: ys[n], turn: (Math.atan2(ys[n] / .62, xs[n]) / TAU + 1) % 1, rank: rank[n], own: R(), deep: deep.has(n) }));
    return { nodes, edges, wide, river: smooth(RIVER, 14) };
  }

  /* ---------- the forms of the net, after the nine of the proof sheet: a = turn, q = rank, both 0 to 1 ---------- */
  const { sin, cos, abs, PI } = Math, bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
  const FORMS = [
    ["ball", (a, q, n) => { const t = a * TAU, f = q * PI, r = .8 + .26 * sin(7 * t + 9 * q) * sin(11 * q + 2 * t) + .2 * (n.own - .5); return [1.42 * r * sin(f) * cos(t), .98 * r * cos(f), 1.05 * r * sin(f) * sin(t)]; }],
    ["bloom", (a, q, n) => { const t = a * TAU, p = abs(cos(2.5 * t)) ** .7, r = .16 + 1.15 * q * (.42 + .62 * p); return [1.05 * r * cos(t) - .1, 1.05 * r * sin(t) * .92, .75 * cos(q * PI) * (.4 + .6 * p) + .12 * n.own]; }],
    ["bust", (a, q, n) => { const t = a * TAU; if (q < .62) { const f = q / .62 * PI * .62, r = .86 + .08 * sin(5 * t); return [r * sin(f) * cos(t), -.1 - .85 * r * cos(f), r * sin(f) * sin(t)]; } const d = (q - .62) / .38; return [-.18 + (.62 - .28 * d) * cos(t) + .1 * n.own, .02 + 1.05 * d, .5 * sin(t)]; }],
    ["hull", (a, q, n) => { const t = a * TAU, x = (Math.round(q * 9) / 9 * .55 + q * .45 - .5) * 2.1, r = .88 * Math.sqrt(1 - .5 * x * x * .8) * (1 - .34 * bump(a, .75, .14)); return [x * .95, r * cos(t) + .06 * n.own, r * sin(t)]; }],
    ["crystal", (a, q, n) => { const m = abs(a * 2 - 1), t = m * PI, r = .1 + 1.15 * q * (.55 + .45 * cos(6 * t)); return [r * cos(t) * 1.15, (a < .5 ? -1 : 1) * r * sin(t) * .95, .6 * sin(3 * t) * (1 - q) + .1 * n.own]; }],
    ["gate", (a, q, n) => { const t = a * TAU, w = (r, y, d) => [r * cos(t) * 1.25 + (r > .7 ? .3 * sin(3 * t) : 0), y + d * sin(2 * t + 3 * q), r * sin(t) * .8]; if (q < .42) return w(.1 + 1.1 * q / .42, -.66, .12); if (q < .6) return [.22 + .3 * cos(t) + .1 * n.own, -.62 + 1.2 * (q - .42) / .18, .3 * sin(t)]; return w(.15 + 1.1 * (q - .6) / .4, .62, .16); }],
    ["reef", (a, q, n) => { const x = (a - .5) * 3, h = .55 * (.5 + .5 * sin(9 * a + 1)) + .2; return [x + .16 * sin(21 * q), .42 * sin(x * 1.7) + (q - .5) * h * 1.6 + .12 * sin(14 * a + 8 * q), .5 * cos(x * 2 + q * 3) + .1 * n.own]; }],
    ["comb", (a, q, n) => { const x = (a - .5) * 3.2, e = clamp(abs(x) - .7, 0, 1), y = (q - .5) * 1.25, k = Math.round(y * 5) / 5; return [x, y * (1 - e) * (.75 + .3 * sin(4 * x)) + (k + .1 * sin(5 * x)) * e, .5 * (1 - e) * sin(q * TAU + 2 * x) + .05 * n.own]; }],
    ["veins", (a, q, n) => [n.x / 420, n.y / 300, .26 * sin(n.x / 90) * cos(n.y / 80) + .1 * n.own]],
  ];
  const SCALE = 292;
  const shapes = (nodes) => FORMS.map(([, f]) => { const out = new Float32Array(nodes.length * 3); nodes.forEach((n, i) => { const p = f(n.turn, n.rank, n); out[i * 3] = p[0] * SCALE; out[i * 3 + 1] = p[1] * SCALE; out[i * 3 + 2] = p[2] * SCALE; }); return out; });

  /* ---------- the pairs ---------- */
  const ROWS = 26, COLS = 6, HEX = "0123456789ABCDEF", foreign = (pair) => /[^0-9A-F]/.test(pair), split = (word) => word.replace(/[^A-Z]/g, "").match(/../g), clean = (text) => String(text).toUpperCase().replace(/[^A-Z]/g, "");
  const LEVELS = [
    { place: "LINTMOOR", note: "shut 1931, flooded" },
    { place: "ROOKWYND", note: "shut 1948, one bench left", others: ["MILLRUSH", "OSTLER YARD"] },
    { place: "LANTERN STAIR", note: "shut 1962, stairs in use", others: ["GR", "OS", "MI", "TH", "KE", "RN"] },
  ];
  function pairs(level, seed) {
    const R = rng(seed * 7919 + level * 104729 + 13), pick = (n) => Math.floor(R() * n), shuffle = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = pick(i + 1); [list[i], list[j]] = [list[j], list[i]]; } return list; };
    const grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => HEX[pick(16)] + HEX[pick(16)])), shut = new Set(), answer = [], L = LEVELS[level], word = split(L.place);
    const rows = shuffle(Array.from({ length: ROWS }, (_, i) => i)), lay = (list, row, keep) => { const from = pick(COLS - list.length + 1); list.forEach((p, i) => { grid[row][from + i] = p; if (keep) answer.push([row, from + i]); }); };
    if (level < 2) { const row = rows.pop(); lay(word, row, true); shut.add(row); for (const o of L.others || []) lay(split(o), rows.pop()); for (let i = 0; i < 4; i++) shut.add(rows.pop()); }
    else { word.forEach((p, c) => { const row = rows.pop(); grid[row][c] = p; shut.add(row); answer.push([row, c]); }); shuffle([...L.others]).forEach((p, c) => { grid[rows.pop()][c] = p; }); shut.add(rows.pop()); }
    return { grid, shut, answer, coords: Array.from({ length: ROWS }, () => (100 + pick(800)) + "." + String(pick(1000)).padStart(3, "0")) };
  }

  /* ---------- the story ---------- */
  const TIMES = { morph: 1.5, red: [0, 2.6], flat: [2.2, 5], tubes: [6.6, 9.4], mesh: [9.2, 11], map: [10.6, 13.2], done: 13.4, meet: [13.2, 16], end: 16.4 };   /* seconds after the right key; all provisional */
  const part = (t, [a, b]) => clamp((t - a) / (b - a));
  const HINTS = [
    ["Look for letters after F. A real pair has only 0 to 9 and A to F.", "The four pairs are side by side, in one row.", "They are lit now. Pick them from left to right."],
    ["Three names are hidden, one in each of three rows.", "Look up the number of each row in the tracker table. The key is a station that is SHUT.", "The row is lit now. Pick its pairs from left to right."],
    ["One pair in each column, 001 to 006. Together they make two words.", "Each column has two pairs that do not belong. Take the one whose row is SHUT.", "They are lit now. Pick them column by column, 001 to 006."],
  ];
  function create(seed = 1) {
    const S = { level: 0, phase: "rings", form: 0, last: 0, since: 9, touches: 0, key: "", picks: [], hints: 0, wrong: 0, t: 0, seed, sheet: null, found: [] };
    const deal = () => { S.seed++; S.sheet = pairs(S.level, S.seed); S.picks = []; S.key = ""; S.hints = Math.min(S.hints, 2); };
    const turn = () => { S.last = S.form; S.form = (S.form + 1 + (S.seed * 5 + S.touches * 3) % (FORMS.length - 1)) % FORMS.length; S.since = 0; };
    const lit = () => S.hints >= 3;
    deal();
    return {
      S, lit,
      touch() { if (S.phase === "rings") { S.phase = "white"; S.since = 0; S.last = S.form; S.touches++; deal(); return "open"; } if (S.phase !== "white") return false; S.touches++; turn(); deal(); return "moved"; },
      pick(row, col) {
        if (S.phase !== "white") return false; const at = S.picks.findIndex(([r, c]) => r === row && c === col);
        if (at >= 0) S.picks.splice(at, 1); else { if (S.picks.length >= 8) return false; S.picks.push([row, col]); } S.key = S.picks.map(([r, c]) => S.sheet.grid[r][c]).join(""); return true;
      },
      type(text) { if (S.phase !== "white") return false; const now = String(text).toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, 16); if (now !== S.key) { S.key = now; S.picks = []; } return true; },
      clear() { S.picks = []; S.key = ""; },
      hint() { if (S.phase !== "white") return null; S.hints = Math.min(3, S.hints + 1); return HINTS[S.level][S.hints - 1]; },
      test() {
        if (S.phase !== "white" || !S.key.trim()) return "empty";
        if (clean(S.key) !== clean(LEVELS[S.level].place)) { const said = S.key, real = (LEVELS[S.level].others || []).some((o) => clean(o) === clean(said)); S.wrong++; S.touches++; turn(); deal(); return real ? "open station" : "wrong"; }
        S.phase = "solve"; S.t = 0; S.found.push(LEVELS[S.level].place); return "right";
      },
      next() { if (S.phase !== "map") return false; S.level++; S.phase = "rings"; S.t = 0; S.hints = 0; S.since = 9; turn(); S.since = 9; deal(); return true; },
      skip() { if (S.phase !== "solve") return false; S.t = 99; this.step(0); return true; },
      again() { Object.assign(S, { level: 0, phase: "rings", t: 0, hints: 0, wrong: 0, touches: 0, found: [] }); deal(); },
      step(dt) { S.since += dt; if (S.phase !== "solve") return; S.t += dt; const last = S.level === LEVELS.length - 1; if (S.t >= (last ? TIMES.end : TIMES.done)) { S.t = last ? TIMES.end : TIMES.done; S.phase = last ? "end" : "map"; } },
      /* how far each part of the picture is, 0 to 1 */
      view() {
        const on = ["solve", "map", "end"].includes(S.phase), t = on ? S.t : -1, v = Object.fromEntries(["red", "flat", "tubes", "mesh", "map", "meet"].map((k) => [k, on ? part(t, TIMES[k]) : 0]));
        if (S.level < LEVELS.length - 1) v.meet = 0; return { ...v, flat: ease(v.flat), rings: S.phase === "rings" ? 1 : clamp(1 - S.since / .9), morph: ease(S.since / TIMES.morph), from: S.last, to: S.form };
      },
    };
  }

  const API = { rng, clamp, ease, smooth, part, CENTRE, FIELD, STATIONS, LINES, SHUT, PLACE, RIVER, city, FORMS, shapes, ROWS, COLS, LEVELS, HINTS, TIMES, foreign, split, clean, pairs, create };
  if (typeof module === "object" && module.exports) module.exports = API; else root.CORE = API;
})(typeof window === "undefined" ? globalThis : window);
