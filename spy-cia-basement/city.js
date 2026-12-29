/* HEARSAY — Ottermouth, an invented town. One unit is one pixel of the front picture, on the ground; x goes east, y south, z up.
   The street axes and the sizes of the blocks around the first errand are measured on that picture; plan, names and roofs are ours. */
"use strict";
(function (root) {
  const NODES = {
    pier: [593, 712],
    q1: [302, 588], q2: [458, 592], q3: [599, 604], q4: [772, 607], q5: [925, 600], q6: [1108, 592], q7: [1270, 586], q8: [1430, 592], q9: [1590, 600],
    e1: [301, 400], e2: [458, 433], e3: [605, 445], e4: [774, 441], e5: [926, 440], e6: [1108, 433], e7: [1272, 420], e8: [1432, 426], e9: [1588, 436],
    p3: [605, 298], p4: [764, 298], m6: [1108, 280], m7: [1270, 272], m8: [1430, 278],
    w1: [302, 131], w2: [458, 129], w3: [604, 128], w4: [763, 125], w5: [925, 112], w6: [1108, 103], w7: [1270, 98], w8: [1428, 104], w9: [1585, 112],
    n1: [300, -104], n3: [606, -108], n4: [768, -112], n5: [926, -116], n6: [1106, -112], n7: [1268, -106], n8: [1426, -100], n9: [1582, -96],
    o1: [304, -290], o3: [612, -296], o4: [770, -300], o5: [930, -304], o6: [1104, -296], o7: [1264, -288], o8: [1424, -284],
    t1: [310, -478], t3: [618, -486], t4: [776, -490], t5: [934, -492], t6: [1100, -484], t7: [1260, -474], t8: [1420, -468],
  };
  const STREETS = [
    ["Ferry Steps", "pier q3"], ["Kettle Quay", "q1 q2 q3 q4 q5 q6 q7 q8 q9"], ["Elbow Row", "e1 e2 e3 e4 e5 e6 e7 e8 e9"], ["Eel Passage", "p3 p4"], ["Crumb Alley", "m6 m7 m8"],
    ["Wayline St.", "w1 w2 w3 w4 w5 w6 w7 w8 w9"], ["Muffin Hill", "n1 n3 n4 n5 n6 n7 n8 n9"], ["Sublevel Ave.", "o1 o3 o4 o5 o6 o7 o8"], ["Top Shelf", "t1 t3 t4 t5 t6"], ["Top Shelf", "t7 t8"],
    ["Snug Ln.", "e1 w1 n1 o1 t1"], ["Spoon Ln.", "q2 e2"], ["Steeple Rd.", "q3 e3 p3 w3"], ["Steeple Rd.", "n3 o3 t3"], ["Right St.", "q4 e4 p4 w4"], ["Right St.", "n4 o4"], ["Button Ln.", "q5 e5 w5"], ["Button Ln.", "o5 t5"],
    ["Plum St.", "q6 e6 m6 w6"], ["Plum St.", "n6 o6"], ["Wicket St.", "q7 e7 m7"], ["Wicket St.", "w7 n7 o7"], ["Bolster St.", "e8 m8 w8 n8 o8 t8"], ["Farthing St.", "q9 e9 w9 n9"],
  ];
  const dist = (a, b) => Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
  const NEXT = Object.fromEntries(Object.keys(NODES).map((k) => [k, []])), EDGES = [];
  for (const [name, line] of STREETS) { const q = line.split(" "); for (let i = 1; i < q.length; i++) { NEXT[q[i - 1]].push(q[i]); NEXT[q[i]].push(q[i - 1]); EDGES.push([q[i - 1], q[i], name]); } }
  const street = (a, b) => EDGES.find((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))?.[2] ?? "";
  /* Roads that nobody walks in the tribute. */
  const ROADS = [
    [[-900, 290], [0, 527], [190, 574], [302, 588]], [[195, 590], [510, 640], [800, 638], [1200, 618], [1700, 648], [2600, 610]], [[232, 584], [400, 604], [470, 606], [640, 606]], [[640, 606], [700, 616], [772, 607]],
    [[-900, 20], [0, 106], [200, 130], [302, 131]], [[296, 24], [338, 28], [378, 62], [402, 130]], [[302, 40], [300, 96], [340, 131]], [[1585, 112], [2600, 60]], [[1588, 436], [2600, 480]], [[1590, 600], [2600, 640]],
  ];

  /* ---- a small seeded generator, so that every visit has the same town ---- */
  const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mix = (a, b, t) => a + (b - a) * t, between = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];

  /* Triangles over loose points (Bowyer and Watson): the mesh of a scanned roof. */
  function triangles(points) {
    const n = points.length, P = [...points, [-9999, -9999], [9999, -9999], [0, 19999]]; let T = [[n, n + 1, n + 2]];
    const inside = ([a, b, c], p) => { const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (!d) return false; const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d; return (p[0] - x) ** 2 + (p[1] - y) ** 2 < (ax - x) ** 2 + (ay - y) ** 2; };
    for (let i = 0; i < n; i++) {
      const bad = T.filter((t) => inside(t, P[i])), rim = new Map(); for (const [a, b, c] of bad) for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = Math.min(u, v) + "," + Math.max(u, v); rim.set(k, rim.has(k) ? null : [u, v]); }
      const gone = new Set(bad); T = T.filter((t) => !gone.has(t)); for (const e of rim.values()) if (e) T.push([e[0], e[1], i]);
    }
    const seen = new Set(), out = []; for (const t of T) if (t.every((k) => k < n)) for (const [u, v] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = Math.min(u, v) + "," + Math.max(u, v); if (!seen.has(k)) { seen.add(k); out.push([points[u], points[v]]); } }
    return out;
  }

  /* A block: base polygon, height, roof faces {p, s: shade, e: shade at the other end}, holes, wire lines, white dots and black specks. All points are [x, y, z]. */
  const BLOCKS = [];
  function block(kind, base, h, seed, more = {}) {
    const R = seeded(seed), b = { base, h, faces: [], holes: [], wire: [], dots: [], specks: [], c: base.reduce((s, p) => [s[0] + p[0] / base.length, s[1] + p[1] / base.length], [0, 0]) };
    const [A, B, C, D] = base, at = (u, v, z = h) => { const p = between(between(A, B, u), between(D, C, u), v); return [p[0], p[1], z]; };
    const line = (p, q) => { b.wire.push([p, q]); }, up = (p, z = h) => [p[0], p[1], z];
    const cluster = (u, v, n, w = 7) => { const c = at(u, v); for (let i = 0; i < n; i++) { const p = [c[0] + (R() - .5) * 2.4 * w, c[1] + (R() - .5) * 2 * w, h]; (R() < .45 ? b.dots : b.specks).push(p); } };
    const hole = (u0, v0, u1, v1) => { const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]; b.holes.push(q); for (const p of q) b.dots.push(p); return q; };
    if (kind === "slab") {
      b.faces.push({ p: base.map((p) => up(p)), s: 1, e: .92 }); const n = more.n ?? 2, m = more.m ?? 2, k = base.length === 4;
      if (k) { for (let i = 1; i <= n; i++) { const t = i / (n + 1) + (R() - .5) * .08, d = (R() - .5) * .06; line(at(t, 0), at(t + d, 1)); b.dots.push(at(t, 0), at(t + d, 1)); } for (let i = 1; i <= m; i++) { const t = i / (m + 1) + (R() - .5) * .08, d = (R() - .5) * .04; line(at(0, t), at(1, t + d)); b.dots.push(at(0, t), at(1, t + d)); } }
      else for (const p of base) line(up(b.c), up(p));
    } else if (kind === "mesh") {
      b.faces.push({ p: base.map((p) => up(p)), s: 1, e: .93 }); const pts = [];
      for (let i = 0; i < base.length; i++) { const p = base[i], q = base[(i + 1) % base.length], n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 30)); for (let j = 0; j < n; j++) pts.push(between(p, q, (j + (j ? (R() - .5) * .3 : 0)) / n)); }
      for (const [u0, v0, u1, v1] of more.yards ?? [[.4, .3, .62, .42]]) for (const p of hole(u0, v0, u1, v1)) pts.push([p[0], p[1]]);
      for (const [u, v] of more.pins ?? []) { const p = at(u, v); pts.push([p[0], p[1]]); cluster(u, v, 7, 3.5); }
      for (let i = 0; i < (more.loose ?? 9); i++) { const p = at(.12 + R() * .76, .08 + R() * .84); pts.push([p[0], p[1]]); }
      for (const [p, q] of triangles(pts)) line(up(p), up(q)); for (const p of pts) if (R() < .7) b.dots.push(up(p));
    } else if (kind === "parcels") {
      const cols = more.cols ?? 2, rows = more.rows ?? 4, seam = .05; b.faces.push({ p: base.map((p) => up(p, h * .5)), s: .22, e: .22 });
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const j0 = j ? (R() - .5) * .03 : 0, u0 = i / cols + (i ? seam / 2 : 0), u1 = (i + 1) / cols - (i < cols - 1 ? seam / 2 : 0), v0 = j / rows + (j ? .012 + j0 : 0), v1 = (j + 1) / rows - (j < rows - 1 ? .012 : 0), w = u1 - u0, s = .52 + R() * .2, cut = u1 - w * (.18 + R() * .1), low = h * (.62 + R() * .2);
        b.faces.push({ p: [at(u0, v0), at(cut, v0), at(cut, v1), at(u0, v1)], s, e: s + .32 }, { p: [at(cut, v0), at(u1, v0, low), at(u1, v1, low), at(cut, v1)], s: 1.3 + R() * .5, e: 1.2 }); if (R() < .4) { const d = (v1 - v0) * .3; b.faces.push({ p: [at(u0 + w * .3, v1 - d), at(cut, v1 - d * 1.4), at(cut, v1), at(u0 + w * .1, v1)], s: s - .1, e: s - .02 }); }
        line(at(cut, v0), at(cut, v1)); line(at(u0, v0), at(u1, v0, low)); line(at(u0, v1), at(u1, v1, low)); line(at(u0, v0), at(u0, v1)); line(at(u1, v0, low), at(u1, v1, low));
        const mu = mix(u0, cut, .3 + R() * .4), mv = mix(v0, v1, .35 + R() * .3); line(at(mu, v0), at(mu + (R() - .5) * .05, v1)); line(at(u0, mv), at(u1, mv + (R() - .5) * .03, low)); if (R() < .7) line(at(mu, mv), at(R() < .5 ? u0 : cut, R() < .5 ? v0 : v1)); for (let n = 0; n < 2; n++) { const t = mix(u0, cut, R()), v = R() < .5 ? v0 : v1; line(at(t, v), R() < .5 ? at(mu, mv) : at(mix(cut, u1, .5), mix(v0, v1, R()), (h + low) / 2)); } for (const t of [.25, .5, .75]) b.dots.push(at(mix(u0, u1, t), v0 - .008, h * .9));
        for (const [u, v] of [[u0, v0], [cut, v0], [u1, v0], [u0, mv], [mu, v1], [u1, mv], [mu, v0]]) b.dots.push(at(u, v)); if (i < cols - 1) { cluster(u1 + seam / 2, v1, 34, 8); for (let k = 0; k < 14; k++) line(at(u1 - .02 - R() * .03, mix(v0, v1, R())), at(u1 + seam / 2, v1 - R() * .02)); } if (R() < .45) cluster(mix(u0, u1, .3 + R() * .5), v1, 12, 5);
      }
      for (const y of more.yards ?? []) hole(...y);
    } else { /* court: four slopes around a yard */
      const [u0, v0, u1, v1] = more.yard ?? [.3, .36, .72, .7], low = h * .7, o = [at(0, 0, low), at(1, 0, low), at(1, 1, low), at(0, 1, low)], n = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], s = [.72, .86, 1.12, .95];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.faces.push({ p: [o[i], o[j], n[j], n[i]], s: s[i], e: s[i] + .12 }); line(o[i], n[i]); line(o[i], o[j]); line(n[i], n[j]); for (let k = 1; k < 5; k++) { const t = k / 5, p = [0, 1, 2].map((c) => mix(o[i][c], o[j][c], t)), q = [0, 1, 2].map((c) => mix(n[i][c], n[j][c], Math.min(1, Math.max(0, t + (R() - .5) * .3)))); line(p, q); b.dots.push(p); } b.dots.push(o[i], n[i]); }
      hole(u0, v0, u1, v1); if (more.nib) hole(...more.nib); cluster(u0, v1, 10, 5); cluster(u1, v0, 10, 5);
    }
    BLOCKS.push(b);
  }
  /* The picture shows the roofs, so a traced roof is brought down to the ground under the camera of that picture (1000 high, over 600, 337). */
  const traced = (kind, roof, h, seed, more) => block(kind, roof.map(([x, y]) => [600 + (x - 600) * (1 - h / 1000), 337 + (y - 337) * (1 - h / 1000)]), h, seed, more);
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  traced("slab", [[112, 185], [231, 194], [231, 331], [92, 302]], 42, 1, { n: 2, m: 1 });
  traced("slab", [[-30, 134], [69, 148], [68, 160], [-30, 149]], 20, 2, { n: 3, m: 0 });
  traced("slab", [[104, 152], [220, 163], [218, 175], [104, 166]], 20, 3, { n: 3, m: 0 });
  traced("slab", [[33, 428], [92, 443], [77, 501], [19, 485]], 34, 4, { n: 1, m: 1 });
  traced("mesh", [[288, 20], [322, 26], [352, 50], [370, 100], [312, 104], [290, 84]], 40, 5, { yards: [], loose: 3 });
  traced("mesh", [[307, 142], [437, 137], [437, 415], [305, 390]], 40, 6, { yards: [[.28, .36, .5, .5], [.1, .52, .36, .64]], pins: [[.7, .4]], loose: 9 });
  traced("mesh", [[462, -120], [590, -120], [589, 427], [463, 426]], 46, 7, { yards: [[.26, .53, .48, .56], [.82, .62, .99, .65], [.2, .76, .36, .782], [.56, .765, .74, .785]], pins: [[.18, .59], [.5, .57], [.47, .68], [.78, .68], [.03, .71], [.5, .74]], loose: 12 });
  traced("mesh", [[380, 42], [424, -40], [462, -110], [462, 92]], 46, 8, { yards: [], loose: 3 });
  traced("parcels", [[618, 141], [772, 135], [772, 449], [624, 449]], 48, 9, { rows: 5, yards: [[.62, .1, .74, .24]] });
  traced("parcels", [[786, 136], [921, 134], [921, 326], [785, 334]], 48, 10, { rows: 3 });
  traced("court", [[853, 330], [921, 328], [921, 436], [853, 436]], 46, 11, { yard: [.28, .42, .7, .68] });
  traced("slab", [[596, -10], [920, -10], [920, 66], [592, 63]], 96, 12, { n: 5, m: 1 });
  traced("parcels", [[596, -120], [920, -120], [920, -14], [596, -14]], 70, 13, { cols: 4, rows: 1 });
  traced("slab", [[932, -90], [998, -90], [998, 76], [938, 78]], 60, 14, { n: 2, m: 2 });
  traced("slab", [[301, 434], [414, 455], [424, 466], [416, 592], [299, 578]], 42, 15);
  traced("slab", [[470, 457], [592, 470], [578, 582], [456, 571]], 40, 16, { n: 1, m: 1 });
  traced("court", [[622, 463], [764, 463], [760, 579], [610, 579]], 44, 17, { yard: [.25, .5, .72, .72], nib: [.62, .3, .78, .52] });
  traced("court", [[787, 461], [920, 461], [925, 580], [794, 582]], 44, 18, { yard: [.55, .5, .8, .8] });
  traced("parcels", [[1020, 268], [1092, 268], [1092, 428], [1020, 428]], 46, 19, { cols: 2, rows: 3 });
  /* The rest of the town: every space between streets, with a roof from the seed. */
  const KINDS = ["parcels", "mesh", "parcels", "court", "slab", "parcels", "mesh"];
  const fill = (a, b, c, d, seed, kind = KINDS[seed % KINDS.length], in_ = 15) => { const q = [a, b, c, d].map((k) => typeof k === "string" ? NODES[k] : k), m = q.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), base = q.map(([x, y]) => [x + Math.sign(m[0] - x) * in_, y + Math.sign(m[1] - y) * in_]), tall = Math.abs(q[3][1] - q[0][1]); block(kind, base, 36 + (seed * 37 % 34), seed + 40, kind === "parcels" ? { rows: Math.max(2, Math.round(tall / 62)), cols: 2 } : kind === "mesh" ? { yards: [[.2, .3, .42, .44], [.6, .62, .8, .74]], pins: [[.3, .7], [.7, .3], [.5, .5]], loose: 7 } : {}); };
  [["w6", "w7", "m7", "m6"], ["w7", "w8", "m8", "m7"], ["m6", "m7", "e7", "e6"], ["m7", "m8", "e8", "e7"], ["w8", "w9", "e9", "e8"], ["e5", "e6", "q6", "q5"], ["e6", "e7", "q7", "q6"], ["e7", "e8", "q8", "q7"], ["e8", "e9", "q9", "q8"],
    ["n6", "n7", "w7", "w6"], ["n7", "n8", "w8", "w7"], ["n8", "n9", "w9", "w8"], [[1010, -116], "n6", "w6", [1010, 108]],
    ["o1", [458, -293], [458, -106], "n1"], [[458, -293], "o3", "n3", [458, -106]], ["o3", "o4", "n4", "n3"], ["o4", "o5", "n5", "n4"], ["o5", "o6", "n6", "n5"], ["o6", "o7", "n7", "n6"], ["o7", "o8", "n8", "n7"],
    ["t1", [462, -482], [458, -293], "o1"], [[462, -482], "t3", "o3", [458, -293]], ["t3", "t4", "o4", "o3"], ["t4", "t5", "o5", "o4"], ["t5", "t6", "o6", "o5"], ["t6", "t7", "o7", "o6"], ["t7", "t8", "o8", "o7"],
    [[310, -680], [618, -690], "t3", "t1"], [[618, -690], [776, -692], "t4", "t3"], [[776, -692], [934, -694], "t5", "t4"], [[934, -694], [1100, -690], "t6", "t5"], [[1100, -690], [1260, -680], "t7", "t6"], [[1260, -680], [1420, -670], "t8", "t7"],
    [[120, -290], "o1", "n1", [120, -104]], [[120, -480], "t1", "o1", [120, -290]], ["o8", [1590, -290], "n9", "n8"], ["w9", [1750, 100], [1750, 440], "e9"], ["e9", [1750, 440], [1750, 610], "q9"], ["n9", [1750, -90], [1750, 100], "w9"]].forEach((q, i) => fill(...q, i));

  /* Far away the town is only streets and specks; the grey screens show them. The river has its other bank in the south. */
  const FAR = { lines: [], specks: [] }, F = seeded(77);
  const bend = (x) => 700 + 90 * Math.sin(x / 900) + (x < 0 ? x * x / 9000 : 0), over = (x) => bend(x) + 620 + 60 * Math.sin(x / 500);
  for (let x = -2600; x < 5200; x += 150 + F() * 60) for (let y = bend(x) - 160; y > -3600; y -= 260) if (F() < .72 - Math.abs(y + 300) / 9000 && !(x > 250 && x < 1700 && y > -760)) { const a = F() * 30 - (y + 200) * .12, b = F() < .2 ? 0 : 1; FAR.lines.push([[x + a, y], [x + a + (F() - .5) * 30, y - 250], b]); if (F() < .66) FAR.lines.push([[x + a, y], [x + a + 175, y + F() * 24 - 12], b]); }
  for (const [p, q] of [[[1750, 440], [5200, -1300]], [[1750, 100], [4200, 900]], [[-900, 20], [-2500, -900]], [[1420, -670], [3300, -3000]], [[310, -680], [-600, -2900]]]) for (let i = 0; i < 14; i++) FAR.lines.push([between(p, q, i / 14), between(p, q, (i + 1) / 14), 2]);
  for (let i = 0; i < 5200; i++) { const x = -2600 + F() * 7800, y = bend(x) - 120 - F() * F() * 3300; if (!(x > 250 && x < 1700 && y > -760)) FAR.specks.push([x, y, 14 + F() * 46, F()]); }
  for (let i = 0; i < 700; i++) { const x = -2600 + F() * 7800; FAR.specks.push([x, over(x) + 60 + F() * 700, 10 + F() * 20, F()]); }
  const SHORE = { near: [], mid: [], far: [] }; for (let x = -3200; x <= 5600; x += 160) { SHORE.near.push([x, bend(x)]); SHORE.mid.push([x, bend(x) + 300]); SHORE.far.push([x, over(x)]); }

  const CITY = { NODES, NEXT, EDGES, STREETS, ROADS, BLOCKS, FAR, SHORE, dist, street, seeded, triangles };
  if (typeof module === "object") module.exports = CITY; else root.CITY = CITY;
})(typeof window === "object" ? window : globalThis);
