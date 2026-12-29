"use strict";
/* Halcyon Bay: its plan, the camera that looks at it, and the pen that draws it. No DOM here.

   Two spaces. The GROUND has a (towards us and to the right) and b (away to the right), about a metre each.
   The FLAT screen is 1920 by 1080, before the glass bends it; GLASS.bend gives the bent place.
   The camera was solved from the still steam_map: both families of streets run to one horizon 1320 px above the
   middle of the map, at -960 and +4550 px, so the lens is 1620 px long and looks down 39 degrees. */

const GLASS = {
  /* Fitted to the frame of the map, the cards and the panels of two stills: within about 3 px of every corner. */
  bend(x, y) {
    const u = (x - 960) / 960, v = (y - 540) / 540;
    return [960 + (x - 960) * (1 - .0165 * v * v - .03 * u * u), 540 + (y - 540) * (1 - .045 * u * u)];
  },
  MAP: { x: 78, y: 71.5, w: 1769, h: 698 },
};

const CITY = (() => {
  const F = 1620, CX = 960, CY = 420, PITCH = Math.atan(1320 / 1620), YAW = Math.atan(-960 * Math.cos(PITCH) / F), DIST = 900;
  const SP = Math.sin(PITCH), CP = Math.cos(PITCH), SY = Math.sin(YAW), CO = Math.cos(YAW);
  const EYE = { a: DIST * CP * CO, b: DIST * CP * SY };

  /* ground → flat screen, and how far it is */
  function flat(a, b, z = 0) {
    const right = -a * SY + b * CO, g = -a * CO - b * SY + DIST * CP, up = z - DIST * SP, d = g * CP - up * SP;
    return [CX + F * right / d, CY - F * (g * SP + up * CP) / d, d];
  }
  const see = (a, b, z) => { const p = flat(a, b, z), q = GLASS.bend(p[0], p[1]); return [q[0], q[1], p[2]]; };
  function ground(x, y) {
    const r = (x - CX) / F, s = (CY - y) / F, g = DIST * SP * (CP + s * SP) / (SP - s * CP), d = g * CP + DIST * SP * SP, right = r * d, f = g - DIST * CP;
    return [-right * SY - f * CO, right * CO - f * SY];
  }

  /* ---------------------------------------------------------------- the plan */
  /* Streets: each family has the middle of the street and its width. */
  const LONG = [[-520, 9], [-440, 7], [-352, 13], [-262, 7], [-178, 7], [-88, 12], [4, 7], [92, 7], [184, 13], [276, 7], [362, 7], [456, 12], [548, 7], [640, 7], [734, 12], [826, 7], [910, 7]];   /* b */
  const CROSS = [[-750, 7], [-662, 7], [-572, 12], [-484, 7], [-398, 7], [-306, 12], [-214, 7], [-126, 7], [-36, 13], [54, 7], [142, 7], [232, 12], [318, 7], [400, 7]];                                /* a */

  /* The bay, drawn on the flat screen, then laid on the ground. */
  const SHORE = [[-260, 20], [318, 40], [336, 130], [392, 196], [430, 262], [452, 330], [446, 388], [416, 430], [398, 472], [352, 508], [300, 534], [236, 560], [178, 604], [40, 668], [-260, 780]];
  const SEA = SHORE.map(([x, y]) => ground(x, y));
  const wet = (a, b) => {
    let inside = false;
    for (let i = 0, j = SEA.length - 1; i < SEA.length; j = i++) {
      const [a1, b1] = SEA[i], [a2, b2] = SEA[j];
      if ((b1 > b) !== (b2 > b) && a < (a2 - a1) * (b - b1) / (b2 - b1) + a1) inside = !inside;
    }
    return inside;
  };

  /* The Lode: an old canal through the grid. The streets cross it on bridges. */
  const LODE = [], bends = [[1372, 20], [1352, 90], [1306, 190], [1216, 282], [1092, 368], [1006, 470], [930, 570], [834, 640], [790, 720], [770, 840]];
  for (let i = 0; i < bends.length - 1; i++) for (let k = 0; k < 6; k++) {
    const [p, q, r, s] = [bends[Math.max(0, i - 1)], bends[i], bends[i + 1], bends[Math.min(bends.length - 1, i + 2)]], t = k / 6;
    LODE.push(ground(...[0, 1].map((n) => .5 * (2 * q[n] + (r[n] - p[n]) * t + (2 * p[n] - 5 * q[n] + 4 * r[n] - s[n]) * t * t + (3 * q[n] - p[n] - 3 * r[n] + s[n]) * t ** 3))));
  }
  const canalBy = (a, b) => Math.min(...LODE.map(([p, q]) => Math.hypot(p - a, q - b)));

  /* Always the same town. */
  function dice(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

  /* Solids: { k: kind, a, b, A, B: ground box, z: foot, h: height }. */
  const box = (a, b, A, B, h, more) => ({ k: "box", a, b, A, B, z: 0, h, ...more });
  const FILL = {
    /* Rows of small houses, back to back. */
    rows(c, r, out) {
      const wide = c.B - c.b, rows = Math.max(1, Math.round(wide / 27)), step = wide / rows;
      for (let i = 0; i < rows; i++) {
        const b = c.b + i * step + 3, n = Math.max(3, Math.round((c.A - c.a - 6) / 9.5)), d = (c.A - c.a - 6) / n;
        for (let j = 0; j < n; j++) { if (r() < .05) continue; const h = 5 + r() * 2.5; for (const [f, t] of [[0, .43], [.5, .93]]) out.push({ k: "house", a: c.a + 3 + j * d + .5, A: c.a + 3 + (j + 1) * d - .5, b: b + (step - 6) * f, B: b + (step - 6) * t, z: 0, h, ridge: "b" }); }
      }
    },
    /* Assorted blocks along the streets, a yard in the middle. */
    mixed(c, r, out) {
      const deep = 17 + r() * 6, side = (from, to, put) => { for (let p = from; p < to - 10;) { const w = Math.min(to - p, 12 + r() * 19); put(p, Math.min(p + w, to) - 1.8, 7 + r() * r() * 25); p += w; } };
      side(c.a + 4, c.A - 4, (p, q, h) => house(r, out, p, c.b + 4, q, c.b + 4 + deep, h));
      side(c.a + 4, c.A - 4, (p, q, h) => house(r, out, p, c.B - 4 - deep, q, c.B - 4, h));
      if (c.B - c.b > 70) side(c.b + 8 + deep, c.B - 8 - deep, (p, q, h) => house(r, out, c.a + 4, p, c.a + 4 + deep, q, h * .8));
    },
    /* Long sheds. */
    sheds(c, r, out) {
      const n = Math.max(2, Math.round((c.A - c.a) / 32)), d = (c.A - c.a - 8) / n;
      for (let i = 0; i < n; i++) for (const [f, t] of r() < .5 ? [[.05, .95]] : [[.05, .46], [.54, .95]]) out.push({ k: "house", a: c.a + 4 + i * d + 2, A: c.a + 4 + (i + 1) * d - 2, b: c.b + (c.B - c.b) * f, B: c.b + (c.B - c.b) * t, z: 0, h: 9 + r() * 4, ridge: "b" });
    },
    /* A big house round a court. */
    court(c, r, out) {
      const m = 6, h = 11 + r() * 8, t = 14, a = c.a + m, b = c.b + m, A = c.A - m, B = c.B - m;
      out.push(box(a, b, a + t, B, h), box(a + t, B - t, A - t, B, h), box(a + t, b, A - t, b + t, h * .8), box(A - t, b, A, B, h * .9, { rows: 3 }));
      out.push(box(a + 4, b + 6, a + 12, b + 20, 4, { z: h }), box(A - 13, B - 30, A - 5, B - 14, 4, { z: h * .9 }));
    },
    towers(c, r, out) {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const a = c.a + 8 + i * (c.A - c.a - 10) / 2, b = c.b + 8 + j * (c.B - c.b - 10) / 2, w = 18 + r() * 8, h = 13 + r() * 24;
        out.push(box(a, b, a + w, b + w, h, { rows: Math.round(h / 6) }), box(a + 5, b + 5, a + w - 8, b + w - 6, 6, { z: h }));
      }
    },
    park(c, r, out) { for (let i = 0; i < 13; i++) out.push({ k: "tree", a: c.a + 8 + r() * (c.A - c.a - 16), b: c.b + 8 + r() * (c.B - c.b - 16), z: 0, h: 13 + r() * 6 }); },
    /* Allotments: beds, and a hut in each corner. */
    beds(c, r, out) {
      const n = 4, m = 3, d = (c.A - c.a - 8) / n, e = (c.B - c.b - 8) / m;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = c.a + 4 + i * d, b = c.b + 4 + j * e; out.push({ k: "bed", a: a + 1.5, A: a + d - 1.5, b: b + 1.5, B: b + e - 1.5, z: 0, h: 0 }); if (r() < .5) out.push({ k: "house", a: a + 2, A: a + 8, b: b + e - 10, B: b + e - 3, z: 0, h: 5, ridge: "a" }); else if (r() < .4) out.push({ k: "tree", a: a + d / 2, b: b + e / 2, z: 0, h: 9 }); }
    },
  };
  function house(r, out, a, b, A, B, h) {
    if (r() < .3 && h < 15) out.push({ k: "house", a, b, A, B, z: 0, h, ridge: A - a > B - b ? "a" : "b" });
    else {
      out.push(box(a, b, A, B, h, { rows: h > 14 ? Math.round(h / 6) : 0 }));
      if (r() < .55) out.push(box(a + 3, b + 3, a + 3 + (A - a) * .34, b + 3 + (B - b) * .4, 3 + r() * 3, { z: h }));
      if (h > 20 && r() < .6) out.push(box(a + (A - a) * .45, b + (B - b) * .2, A - 2, B - 2, 6 + r() * 8, { z: h, rows: 2 }));
    }
  }

  /* Places people ring from. at: cell [cross, long]; each draws its own ground. pin: where the pin stands, and how high. */
  const PLACES = {
    gasworks: { name: "Old Gasworks", at: [8, 10], draw(c, r, out) {
      out.push({ k: "drum", a: c.a + 30, b: c.b + 26, r: 21, z: 0, h: 20 }, { k: "cage", a: c.a + 30, b: c.b + 26, r: 25, z: 0, h: 38 }, { k: "drum", a: c.a + 73, b: c.b + 54, r: 17, z: 0, h: 27 }, { k: "cage", a: c.a + 73, b: c.b + 54, r: 21, z: 0, h: 38 });
      out.push({ k: "house", a: c.a + 58, A: c.a + 92, b: c.b + 6, B: c.b + 24, z: 0, h: 10, ridge: "a" }, box(c.a + 10, c.b + 58, c.a + 40, c.b + 70, 9));
    } },
    chapel: { name: "Harbour Chapel", at: [9, 3], draw(c, r, out) {
      const b = c.b + 26; out.push({ k: "house", a: c.a + 30, A: c.a + 84, b, B: b + 26, z: 0, h: 22, ridge: "a" }, { k: "house", a: c.a + 44, A: c.a + 60, b: b - 12, B: b + 38, z: 0, h: 15, ridge: "b" }, box(c.a + 10, b + 3, c.a + 30, b + 23, 38, { rows: 4 }), { k: "spire", a: c.a + 10, A: c.a + 30, b: b + 3, B: b + 23, z: 38, h: 34 });
      for (let i = 0; i < 7; i++) out.push({ k: "tree", a: c.a + 12 + i * 12, b: c.B - 8, z: 0, h: 13 });
    } },
    steps: { name: "Lantern Steps", at: [5, 4], draw(c, r, out) {
      for (let i = 0; i < 6; i++) { const a = c.a + 8 + i * 15; out.push(box(a, c.b + 8, a + 13, c.b + 34, 30 - i * 3, { rows: 4 }), box(a, c.b + 48, a + 13, c.B - 8, 34 - i * 3.6, { rows: 5 })); }
      for (let i = 0; i < 9; i++) out.push(box(c.a + 6 + i * 10, c.b + 37, c.a + 15 + i * 10, c.b + 45, 11 - i * 1.2));
    } },
    market: { name: "The Saltmarket", at: [8, 5], draw(c, r, out) {
      for (let i = 0; i < 4; i++) out.push({ k: "vault", a: c.a + 10, A: c.A - 14, b: c.b + 7 + i * 17.5, B: c.b + 7 + (i + 1) * 17.5, z: 0, h: 12 });
      out.push(box(c.A - 12, c.b + 24, c.A - 4, c.b + 52, 21, { rows: 3 }));
    } },
    dome: { name: "Observatory Hill", at: [7, 8], draw(c, r, out) {
      const a = c.a + 50, b = c.b + 48; out.push({ k: "drum", a, b, r: 40, z: 0, h: 7 }, { k: "drum", a, b, r: 33, z: 7, h: 6 }, box(a - 12, b - 44, a + 12, b - 22, 15, { z: 7 }), { k: "drum", a, b, r: 23, z: 13, h: 15 }, { k: "dome", a, b, r: 23, z: 28, h: 23 });
      for (let i = 0; i < 8; i++) out.push({ k: "tree", a: c.a + 7 + i * 12, b: c.B - 6, z: 0, h: 13 });
    } },
    slip: { name: "The Ferry Slip", at: [7, 0], draw() {} },
    tannery: { name: "Tannery Row", at: [10, 7], draw(c, r, out) {
      for (let i = 0; i < 5; i++) { const a = c.a + 5 + i * 14.2; out.push(box(a, c.b + 10, a + 13.4, c.b + 34, 21 + (i * 7) % 5, { rows: 4 }), box(a + 3, c.b + 14, a + 6, c.b + 18, 7, { z: 21 + (i * 7) % 5 })); }
      out.push({ k: "stack", a: c.a + 44, b: c.b + 58, r: 6, z: 0, h: 58 }, { k: "house", a: c.a + 8, A: c.a + 68, b: c.b + 48, B: c.b + 72, z: 0, h: 11, ridge: "a" });
    } },
    ward: { name: "Hill Street Hospital", at: [9, 8], draw(c, r, out) {
      out.push(box(c.a + 10, c.b + 8, c.a + 28, c.B - 8, 34, { rows: 6 }), box(c.a + 28, c.b + 32, c.a + 64, c.b + 50, 26, { rows: 4 }), box(c.a + 64, c.b + 10, c.a + 82, c.B - 10, 22, { rows: 4 }), box(c.a + 14, c.b + 34, c.a + 24, c.b + 48, 9, { z: 34 }), { k: "cross", a: c.a + 46, b: c.b + 41, z: 26.2, r: 7 });
    } },
    clock: { name: "The Harbour Clock", at: [7, 3], draw(c, r, out) {
      const a = c.a + 44, b = c.b + 42; out.push(box(a - 22, b - 26, a + 22, b + 26, 13, { rows: 2 }), box(a - 9, b - 9, a + 9, b + 9, 52, { rows: 5 }), { k: "face", a: a + 9, b, z: 47, r: 7 }, { k: "spire", a: a - 9, A: a + 9, b: b - 9, B: b + 9, z: 52, h: 17 });
      out.push({ k: "house", a: c.a + 74, A: c.a + 90, b: c.b + 8, B: c.B - 12, z: 0, h: 9, ridge: "b" });
    } },
    /* Nobody rings from these: a round bandstand arena, a tram shed, the exchange where the desk is. */
    round: { name: "The Round", at: [5, 7], draw(c, r, out) { out.push({ k: "ring", a: c.a + 54, b: c.b + 50, r: 44, z: 0, h: 21 }); } },
    exchange: { name: "The Exchange", at: [10, 5], draw(c, r, out) {
      out.push(box(c.a + 8, c.b + 12, c.a + 66, c.b + 44, 17, { rows: 3 }), box(c.a + 14, c.b + 18, c.a + 34, c.b + 38, 14, { z: 17, rows: 2 }), { k: "mast", a: c.a + 24, b: c.b + 28, z: 31, h: 26 }, box(c.a + 12, c.b + 62, c.a + 62, c.b + 86, 10, { rows: 2 }));
    } },
  };

  const cells = [], roof = dice(1931), KINDS = ["rows", "mixed", "mixed", "court", "sheds", "rows", "towers", "park", "mixed", "rows", "beds", "mixed", "court"];
  for (let i = 0; i < CROSS.length - 1; i++) for (let j = 0; j < LONG.length - 1; j++) {
    const c = { i, j, a: CROSS[i][0] + CROSS[i][1] / 2 + 3, A: CROSS[i + 1][0] - CROSS[i + 1][1] / 2 - 3, b: LONG[j][0] + LONG[j][1] / 2 + 3, B: LONG[j + 1][0] - LONG[j + 1][1] / 2 - 3, solids: [] };
    const place = Object.keys(PLACES).find((p) => PLACES[p].at[0] === i && PLACES[p].at[1] === j), p = flat((c.a + c.A) / 2, (c.b + c.B) / 2);
    c.place = place ?? null; c.kind = KINDS[Math.floor(roof() * KINDS.length)]; c.tone = roof(); c.far = p[2];
    const corners = [[c.a, c.b], [c.A, c.b], [c.A, c.B], [c.a, c.B]];
    if (p[2] < 120 || corners.every(([a, b]) => wet(a, b))) continue;
    c.shore = corners.some(([a, b]) => wet(a, b));
    const made = [];
    if (place) {
      /* Drawn on a plot of 100 by 90, then fitted to this one. */
      PLACES[place].draw({ a: 0, b: 0, A: 100, B: 90 }, roof, made); const p = (c.A - c.a) / 100, q = (c.B - c.b) / 90, k = Math.min(p, q);
      for (const s of made) { s.a = c.a + s.a * p; s.b = c.b + s.b * q; if ("A" in s) { s.A = c.a + s.A * p; s.B = c.b + s.B * q; } if (s.r) s.r *= k; s.z *= k; s.h *= k; }
    } else FILL[c.kind](c, roof, made);
    c.solids = made.filter((s) => { const A = s.A ?? s.a, B = s.B ?? s.b; return ![[s.a, s.b], [A, s.b], [A, B], [s.a, B], [s.a - 8, s.b - 8]].some(([a, b]) => wet(a, b) || (!place && canalBy(a, b) < 15)); });
    for (const s of c.solids) s.far = flat(((s.A ?? s.a) + s.a) / 2, ((s.B ?? s.b) + s.b) / 2)[2] - (s.z || 0) * 1.1;
    c.solids.sort((s, t) => t.far - s.far);
    cells.push(c);
  }
  cells.sort((c, d) => d.far - c.far);

  /* ---------------------------------------------------------------- the pen */
  const TEAL = { top: "#0ba592", near: "#09917f", side: "#078074", line: "#76f0d6", soft: "rgba(80,225,200,.36)", dark: "#045f5b" };
  const GOLD = { top: "#eeb83c", near: "#d08a14", side: "#b8720a", line: "#ffeab0", soft: "rgba(255,240,200,.5)", dark: "#8a5206" };
  const SAFE = { top: "#d8f2dc", near: "#9fd6bd", side: "#7fbfa9", line: "#ffffff", soft: "rgba(230,255,235,.4)", dark: "#4d8f7d" };
  const GONE = { top: "#33504f", near: "#2a4544", side: "#233c3c", line: "#6d8a86", soft: "rgba(120,150,145,.12)", dark: "#152b2b" };

  function pen(ctx) {
    const go = (pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };
    const P = {
      ctx, face(pts, fill, ink, wide = 1) { go(pts); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (ink) { ctx.lineWidth = 2.6 * wide; ctx.strokeStyle = ink.soft; ctx.stroke(); ctx.lineWidth = 1.05 * wide; ctx.strokeStyle = ink.line; ctx.stroke(); } },
      line(pts, color, w) { go(pts); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke(); },
      /* a street on the ground, broken into short pieces so that it bends with the glass */
      way(a, b, A, B, w, color) { const n = 16, pts = []; for (let i = 0; i <= n; i++) pts.push(see(a + (A - a) * i / n, b + (B - b) * i / n, 0)); const long = a !== A; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, q = (t, s) => long ? see(a + (A - a) * t, b + s * w / 2, 0) : see(a + s * w / 2, b + (B - b) * t, 0); P.face([q(t0, -1), q(t1, -1), q(t1, 1), q(t0, 1)], color); } },
    };
    return P;
  }
  const circle = (a, b, r, z, n = 28) => Array.from({ length: n }, (_, i) => see(a + r * Math.cos(i / n * 2 * Math.PI), b + r * Math.sin(i / n * 2 * Math.PI), z));
  /* The outline of a round body: the lowest and highest points of two circles, as one shape. */
  const hull = (pts) => {
    const s = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    return [...half(s), ...half(s.reverse())];
  };

  const DRAW = {
    box(P, s, c) {
      const { a, b, A, B, z, h } = s, t = z + h, n = EYE.b < b ? b : B, m = EYE.b < b ? B : b;
      P.face([see(a, n, z), see(A, n, z), see(A, n, t), see(a, n, t)], c.side, c);
      P.face([see(A, b, z), see(A, B, z), see(A, B, t), see(A, b, t)], c.near, c);
      if (s.rows) for (let i = 1; i < s.rows; i++) { const y = z + h * i / s.rows; P.line([see(a + 1, n, y), see(A, n, y), see(A, m, y)], c.soft, 1.5); }
      if (s.rows) for (let y = b + 4; y < B - 1; y += 4) P.line([see(A, y, z + 1), see(A, y, t)], c.soft, .8);
      P.face([see(a, b, t), see(A, b, t), see(A, B, t), see(a, B, t)], c.top, c);
    },
    house(P, s, c) {
      const { a, b, A, B, z, h } = s, n = EYE.b < b ? b : B, t = z + h * .6, r = z + h * 1.05;
      P.face([see(a, n, z), see(A, n, z), see(A, n, t), see(a, n, t)], c.side, c);
      P.face([see(A, b, z), see(A, B, z), see(A, B, t), see(A, b, t)], c.near, c);
      if (s.ridge === "b") {
        const m = (a + A) / 2;
        P.face([see(a, b, t), see(a, B, t), see(m, B, r), see(m, b, r)], c.top, c); P.face([see(A, b, t), see(A, B, t), see(m, B, r), see(m, b, r)], c.top, c); P.face([see(a, n, t), see(A, n, t), see(m, n, r)], c.side, c);
      } else {
        const m = (b + B) / 2;
        P.face([see(a, b, t), see(A, b, t), see(A, m, r), see(a, m, r)], c.top, c); P.face([see(a, B, t), see(A, B, t), see(A, m, r), see(a, m, r)], c.top, c); P.face([see(A, b, t), see(A, B, t), see(A, m, r)], c.near, c);
      }
    },
    vault(P, s, c) {
      const { a, A, b, B, h } = s, n = 7, arc = (x) => Array.from({ length: n + 1 }, (_, i) => see(x, b + (B - b) * i / n, h * .45 + h * .6 * Math.sin(i / n * Math.PI)));
      const near = arc(A), far = arc(a); P.face(hull([...near, ...far, see(a, b, 0), see(A, b, 0), see(A, B, 0)]), c.top, c);
      for (let i = 1; i < 9; i++) P.line(arc(a + (A - a) * i / 9), c.soft, 1.6);
      P.face([see(A, b, 0), ...near, see(A, B, 0)], c.near, c); for (let i = 1; i < n; i += 2) P.line([near[i], see(A, b + (B - b) * i / n, 0)], c.soft, 1.5);
    },
    drum(P, s, c) {
      const low = circle(s.a, s.b, s.r, s.z), top = circle(s.a, s.b, s.r, s.z + s.h); P.face(hull([...low, ...top]), c.near, c);
      for (let i = 0; i < low.length; i += 2) if (low[i][1] > see(s.a, s.b, s.z)[1]) P.line([low[i], top[i]], c.soft, 1.5);
      P.face(top, c.top, c);
    },
    stack(P, s, c) { const low = circle(s.a, s.b, s.r, 0, 14), top = circle(s.a, s.b, s.r * .6, s.h, 14); P.face(hull([...low, ...top]), c.near, c); P.face(top, c.dark, c); for (const f of [.3, .6, .85]) P.line(hull(circle(s.a, s.b, s.r * (1 - .4 * f), s.h * f, 14)).filter((p) => p[1] > see(s.a, s.b, s.h * f)[1]).sort((p, q) => p[0] - q[0]), c.soft, 2); },
    cage(P, s, c) { const at = (z) => circle(s.a, s.b, s.r, z, 12), low = at(0); for (const z of [s.h, s.h * .55]) { const r = at(z); P.line([...r, r[0]], c.line, 1.3); } at(s.h).forEach((p, i) => P.line([low[i], p], c.line, 1.1)); },
    dome(P, s, c) {
      const ring = (f) => circle(s.a, s.b, s.r * Math.cos(f), s.z + s.h * Math.sin(f)), all = [0, .35, .7, 1.05, 1.35].map(ring); P.face(hull([...all.flat(), see(s.a, s.b, s.z + s.h)]), c.top, c);
      for (let i = 0; i < 28; i += 3) P.line([...all.map((r) => r[i]), see(s.a, s.b, s.z + s.h)], c.soft, 1.5);
      const slit = (d) => [0, .3, .6, .9, 1.2, 1.5].map((f) => see(s.a + s.r * Math.cos(f) * Math.cos(d), s.b + s.r * Math.cos(f) * Math.sin(d), s.z + s.h * Math.sin(f)));
      P.face([...slit(-.75), ...slit(-.45).reverse()], c.dark, c);
    },
    ring(P, s, c) {
      const at = (f, z) => circle(s.a, s.b, s.r * f, z, 40), low = at(.94, 0), top = at(1.06, s.h), inn = at(.62, 4);
      P.face(hull([...low, ...top]), c.near, c); for (let i = 0; i < 40; i += 1) if (low[i][1] > see(s.a, s.b, 0)[1] - 4) P.line([low[i], top[i]], c.line, 1);
      for (const f of [.4, .7]) { const m = at(.94 + .12 * f, s.h * f).filter((p) => p[1] > see(s.a, s.b, s.h * f)[1]).sort((p, q) => p[0] - q[0]); P.line(m, c.line, 1); }
      P.face(top, c.top, c); for (const f of [.95, .84, .73]) P.face(at(f, s.h * (f - .55) * 2), null, c, .8);
      for (let i = 0; i < 40; i += 4) P.line([top[i], inn[i]], c.soft, 2); P.face(inn, c.dark, c); P.face(at(.4, 4), null, c, .7);
    },
    spire(P, s, c) { const m = see((s.a + s.A) / 2, (s.b + s.B) / 2, s.z + s.h), n = EYE.b < s.b ? s.b : s.B; P.face([see(s.a, n, s.z), see(s.A, n, s.z), m], c.top, c); P.face([see(s.A, s.b, s.z), see(s.A, s.B, s.z), m], c.near, c); },
    face(P, s, c) { P.face(Array.from({ length: 20 }, (_, i) => see(s.a, s.b + s.r * Math.cos(i / 10 * Math.PI), s.z + s.r * Math.sin(i / 10 * Math.PI))), c.top, c); P.line([see(s.a, s.b - 4, s.z + 1), see(s.a, s.b, s.z), see(s.a, s.b, s.z + 5)], c.line, 1.6); },
    cross(P, s, c) { const r = s.r, w = r / 3; P.face([[w, r], [w, w], [r, w], [r, -w], [w, -w], [w, -r], [-w, -r], [-w, -w], [-r, -w], [-r, w], [-w, w], [-w, r]].map(([a, b]) => see(s.a + a, s.b + b, s.z)), c.dark, c); },
    mast(P, s, c) { const t = see(s.a, s.b, s.z + s.h); for (const [a, b] of [[-5, -5], [5, -5], [5, 5]]) P.line([see(s.a + a, s.b + b, s.z), t], c.line, 1.1); for (const f of [.25, .5, .75]) { const w = 5 * (1 - f); P.line([see(s.a - w, s.b - w, s.z + s.h * f), see(s.a + w, s.b - w, s.z + s.h * f), see(s.a + w, s.b + w, s.z + s.h * f)], c.line, 1); } },
    bed(P, s, c) { P.face([see(s.a, s.b, 0), see(s.A, s.b, 0), see(s.A, s.B, 0), see(s.a, s.B, 0)], "rgba(3,90,86,.55)", c, .8); for (let i = 1; i < 6; i++) { const a = s.a + (s.A - s.a) * i / 6; P.line([see(a, s.b + 1, 0), see(a, s.B - 1, 0)], c.soft, 1.2); } },
    /* A poplar: a leaf on a stalk. */
    tree(P, s, c) { const [x, y, d] = see(s.a, s.b, 0), k = F / d, h = s.h * k * .8, w = h * .17; P.ctx.beginPath(); P.ctx.moveTo(x, y); P.ctx.lineTo(x, y - h * .22); P.ctx.bezierCurveTo(x - w * 1.5, y - h * .3, x - w, y - h * .7, x, y - h); P.ctx.bezierCurveTo(x + w, y - h * .7, x + w * 1.5, y - h * .3, x, y - h * .22); P.ctx.fillStyle = c.near; P.ctx.fill(); P.ctx.lineWidth = 1.1; P.ctx.strokeStyle = c.line; P.ctx.stroke(); },
  };

  /* A plot with round corners. */
  function plot(c, m = 0) {
    const a = c.a + m, b = c.b + m, A = c.A - m, B = c.B - m, r = 9, out = [];
    for (const [x, y, from] of [[A - r, B - r, 0], [a + r, B - r, 1], [a + r, b + r, 2], [A - r, b + r, 3]]) for (let i = 0; i <= 3; i++) { const t = (from + i / 3) * Math.PI / 2; out.push(see(x + r * Math.cos(t), y + r * Math.sin(t), 0)); if (i === 3) { const n = { 0: [a + r, B], 1: [a, b + r], 2: [A - r, b], 3: [A, B - r] }[from], s = [x + r * Math.cos(t), y + r * Math.sin(t)]; for (const f of [.33, .66]) out.push(see(s[0] + (n[0] - s[0]) * f, s[1] + (n[1] - s[1]) * f, 0)); } }
    return out;
  }
  const inMap = (p, m = 0) => p[0] > 60 - m && p[0] < 1860 + m && p[1] > 60 - m && p[1] < 790 + m;

  /* The whole town. The context is already scaled: 1920 units across the glass. */
  function draw(ctx) {
    const P = pen(ctx); ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.fillStyle = "#045551"; ctx.fillRect(0, 0, 1920, 1080);
    for (const c of cells) {
      const pts = plot(c); if (!pts.some((p) => inMap(p, 60))) continue;
      const light = c.place || c.kind === "park" ? "#078b7c" : c.kind === "beds" ? "#087f74" : c.tone > .7 ? "#088878" : c.tone > .4 ? "#077d71" : "#066e67";
      P.face(pts, light);
      if (c.kind === "park" || c.place) {
        ctx.save(); ctx.beginPath(); plot(c, 4).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.clip(); ctx.beginPath();
        const [x0, y0, x1, y1] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
        for (let y = Math.floor(y0 / 13) * 13, k = 0; y < y1; y += 13, k++) for (let x = Math.floor(x0 / 12) * 12 + k % 2 * 6; x < x1; x += 12) { ctx.moveTo(x, y); ctx.lineTo(x, y + 5); }
        ctx.lineWidth = 2; ctx.strokeStyle = "rgba(3,78,76,.75)"; ctx.stroke(); ctx.restore();
      }
    }
    /* The canal, then the streets over it. */
    const bank = (w) => { const l = [], r = []; LODE.forEach((p, i) => { const q = LODE[Math.min(i + 1, LODE.length - 1)], o = LODE[Math.max(i - 1, 0)], d = Math.hypot(q[0] - o[0], q[1] - o[1]), n = [-(q[1] - o[1]) / d * w, (q[0] - o[0]) / d * w]; l.push(see(p[0] + n[0], p[1] + n[1], 0)); r.push(see(p[0] - n[0], p[1] - n[1], 0)); }); return [...l, ...r.reverse()]; };
    P.face(bank(11), "#0a8a7d", TEAL); P.face(bank(7.5), "#033842");
    for (const [b, w] of LONG) LODE.forEach(([p, q], i) => { const n = LODE[i + 1]; if (n && (q > b) !== (n[1] > b)) P.way(p - 24, b, p + 24, b, w + 2, "#0a6d67"); });
    for (const [a, w] of CROSS) LODE.forEach(([p, q], i) => { const n = LODE[i + 1]; if (n && (p > a) !== (n[0] > a)) P.way(a, q - 20, a, q + 20, w + 2, "#0a6d67"); });
    /* A pale line down the middle of the wide streets. */
    for (const [b, w] of LONG) if (w > 11) for (let a = -750; a < 400; a += 16) if (!wet(a, b)) P.line([see(a, b, 0), see(a + 7, b, 0)], "rgba(60,170,155,.28)", 1);
    bay(P);
    for (const c of cells) if (inMap(flat((c.a + c.A) / 2, (c.b + c.B) / 2), 230)) for (const s of c.solids) DRAW[s.k](P, s, TEAL);
    /* The town is lighter where the lamp of the tube is, darker to the right. */
    const g = ctx.createLinearGradient(200, 0, 1860, 300); g.addColorStop(0, "rgba(120,245,220,.16)"); g.addColorStop(.45, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,30,40,.24)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
  }

  function bay(P) {
    const { ctx } = P, sea = SHORE.map(([x, y]) => GLASS.bend(x, y)), path = () => {
      ctx.beginPath(); ctx.moveTo(...sea[0]); for (let i = 1; i < sea.length - 1; i++) { const n = sea[i + 1]; ctx.quadraticCurveTo(sea[i][0], sea[i][1], (sea[i][0] + n[0]) / 2, (sea[i][1] + n[1]) / 2); } ctx.lineTo(...sea.at(-1)); ctx.lineTo(20, 700); ctx.lineTo(20, 20); ctx.closePath(); };
    path(); ctx.lineWidth = 34; ctx.strokeStyle = "#0a8a7d"; ctx.stroke(); path(); ctx.fillStyle = "#01222b"; ctx.fill(); ctx.save(); path(); ctx.clip();
    ctx.beginPath(); for (let x = 90; x < 470; x += 62) { ctx.moveTo(x, 40); ctx.lineTo(x, 720); } for (let y = 90; y < 700; y += 62) { ctx.moveTo(60, y); ctx.lineTo(480, y); } ctx.lineWidth = 1; ctx.strokeStyle = "rgba(20,110,115,.35)"; ctx.stroke();
    ctx.fillStyle = "rgba(40,150,150,.5)"; for (let x = 90; x < 470; x += 124) for (let y = 90; y < 700; y += 124) ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.restore();
    /* Breakwater, light, piers and boats: on the flat screen, because they lie outside the grid of streets. */
    const g = (x, y, z = 0) => { const [a, b] = ground(x, y); return see(a, b, z); }, wall = (l, w, h, c = TEAL) => { for (let i = 0; i < l.length - 1; i++) { const [x, y] = l[i], [X, Y] = l[i + 1], d = Math.hypot(X - x, Y - y), nx = -(Y - y) / d * w, ny = (X - x) / d * w, q = [[x + nx, y + ny], [X + nx, Y + ny], [X - nx, Y - ny], [x - nx, y - ny]]; P.face(hull([...q.map(([p, r]) => g(p, r)), ...q.map(([p, r]) => g(p, r, h))]), c.near, c); P.face(q.map(([p, r]) => g(p, r, h)), c.top, c); } };
    wall([[330, 122], [226, 150], [168, 208]], 7, 5); wall([[438, 372], [330, 402]], 8, 4); wall([[446, 300], [330, 322], [334, 344]], 6, 4); wall([[404, 440], [318, 462]], 5, 4);
    const [la, lb] = ground(168, 208); DRAW.stack(P, { a: la, b: lb, r: 7, h: 40 }, TEAL); DRAW.drum(P, { a: la, b: lb, r: 5.5, z: 40, h: 6 }, TEAL);
    const boat = (x, y, k) => { const p = (u, v, z) => g(x + u * k, y + v * k, z * k); P.face([p(-26, 6, 0), p(20, -7, 0), p(32, -8, 6), p(24, 0, 6), p(-24, 13, 6), p(-29, 8, 6)], TEAL.near, TEAL); P.face([p(-26, 5, 6), p(22, -9, 6), p(32, -8, 6), p(24, 0, 6), p(-24, 13, 6)], TEAL.top, TEAL); P.face([p(-14, 5, 6), p(6, -1, 6), p(6, -1, 15), p(-14, 5, 15)], TEAL.near, TEAL); P.face([p(-14, 5, 15), p(6, -1, 15), p(5, -5, 15), p(-15, 1, 15)], TEAL.top, TEAL); };
    boat(296, 372, 1); boat(262, 286, .55); boat(318, 432, .5); boat(150, 420, .5); boat(222, 508, .45);
  }

  /* One place in another colour, with a pale edge round it: a call (gold), helped, or not. */
  function light(ctx, id, how) {
    const P = pen(ctx), c = cells.find((x) => x.place === id), col = { call: GOLD, safe: SAFE, gone: GONE }[how]; ctx.lineJoin = "round"; ctx.lineCap = "round";
    if (id === "slip") { const g = (x, y, z = 0) => { const [a, b] = ground(x, y); return see(a, b, z); }; const q = [[330, 394], [438, 364], [438, 380], [330, 410]]; P.face(hull([...q.map(([x, y]) => g(x, y)), ...q.map(([x, y]) => g(x, y, 4))]), col.near, { soft: "#f8f0d8", line: "#f8f0d8" }, 2); P.face(q.map(([x, y]) => g(x, y, 4)), col.top, col); return; }
    if (!c) return;
    const pale = { top: "#f8f0d8", near: "#f8f0d8", side: "#f8f0d8", dark: "#f8f0d8", line: "#f8f0d8", soft: "#f8f0d8" };
    if (how === "call") { P.face(plot(c, 3), "rgba(238,184,60,.3)"); for (const s of c.solids) if (s.k !== "tree") { ctx.save(); ctx.lineWidth = 6; const thick = { ...P, face(p) { P.face(p, "#f8f0d8", pale, 2.2); }, line(p, k, w) { P.line(p, "#f8f0d8", w + 3); } }; DRAW[s.k](thick, s, pale); ctx.restore(); } }
    for (const s of c.solids) DRAW[s.k](P, s, col);
  }

  /* ---------------------------------------------------------------- where things are */
  const TOP = { gasworks: 40, chapel: 46, steps: 34, market: 22, dome: 52, slip: 8, tannery: 40, ward: 40, clock: 62, exchange: 34, round: 20 };
  function pin(id) { if (id === "slip") { const [a, b] = ground(384, 387); return see(a, b, 24); } const c = cells.find((x) => x.place === id); return see((c.a + c.A) / 2, (c.b + c.B) / 2, TOP[id] * .8); }
  /* The door of a place: the corner of streets below it. */
  function door(id) { const [i, j] = PLACES[id].at; return id === "slip" ? [7, 3] : [i + 1, j]; }
  /* A walk along the streets between two places, as corners on the ground. */
  function walk(from, to) {
    const [i, j] = door(from), [k, l] = door(to), at = (x, y) => [CROSS[x][0], LONG[y][0]], out = [at(i, j)];
    if (i !== k && j !== l) out.push(at(i, l)); if (i !== k || j !== l) out.push(at(k, l)); return out;
  }
  const long = (way) => way.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0);
  /* The point after so many metres, and the last stretch behind it. */
  function along(way, m) {
    let left = Math.max(0, Math.min(m, long(way)));
    for (let i = 1; i < way.length; i++) { const [p, q] = [way[i - 1], way[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (left <= d || i === way.length - 1) { const f = d ? Math.min(1, left / d) : 0; return { at: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], leg: i }; } left -= d; }
    return { at: way[0], leg: 1 };
  }
  function trail(way, m, back = 46) { const head = along(way, m), tail = along(way, Math.max(0, m - back)); return [tail.at, ...way.slice(tail.leg, head.leg), head.at].map(([a, b]) => see(a, b, 0)); }

  return { PLACES, cells, see, flat, ground, wet, draw, light, pin, walk, long, trail };
})();
if (typeof module === "object") module.exports = { CITY, GLASS };
