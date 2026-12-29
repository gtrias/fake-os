/* The ship and the yard, built from plain shapes. Everything here is this tribute's own drawing: no model of the game.
   x is starboard, y is up, z is towards the bow. A point is [x, y, z]; a corner in the buffer is place, normal, colour, glow. */
const YARD = (() => {
  const { sin, cos, PI, hypot } = Math, TAU = PI * 2, GLYPHS = (typeof LETTERS === "undefined" ? require("./lettering.js") : LETTERS).strokes;
  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

  /* ---- a mesh: corners, the edges that one sees, and the diagonals that only the sounder shows ---- */
  const mesh = () => {
    const corners = [], edges = [], diagonals = [], stack = [(p) => p];
    const at = (p) => stack[stack.length - 1](p);
    const tri = (a, b, c, col, glow = 0) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1;
      for (const p of [a, b, c]) corners.push(...p, n[0] / l, n[1] / l, n[2] / l, ...col, glow);
    };
    const m = {
      corners, edges, diagonals,
      inside(f, work) { const now = stack[stack.length - 1]; stack.push((p) => now(f(p))); work(); stack.pop(); },
      quad(a, b, c, d, col, glow) {
        [a, b, c, d] = [a, b, c, d].map(at); tri(a, b, c, col, glow); tri(a, c, d, col, glow);
        edges.push(...a, ...b, ...b, ...c, ...c, ...d, ...d, ...a); diagonals.push(...a, ...c);
      },
      box([x, y, z], [w, h, l], col, glow) {
        const p = (i) => [x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? l : -l) / 2];
        for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) m.quad(...f.map(p), col, glow);
      },
      /* A ring of n corners from z0 to z1, with one radius at each end; c0 and c1 close the ends. */
      drum(n, r0, r1, z0, z1, col, { c0, c1, turn = 0, glow } = {}) {
        const p = (i, r, z) => [r * cos(turn + i / n * TAU), r * sin(turn + i / n * TAU), z];
        for (let i = 0; i < n; i++) m.quad(p(i, r0, z0), p(i + 1, r0, z0), p(i + 1, r1, z1), p(i, r1, z1), col, glow);
        for (const [cap, r, z] of [[c0, r0, z0], [c1, r1, z1]]) if (cap) for (let i = 0; i < n; i++) {
          const a = at([0, 0, z]), b = at(p(i, r, z)), c = at(p(i + 1, r, z)); tri(a, b, c, cap, glow); diagonals.push(...a, ...b);
        }
      },
      pipe(points, r, col, n = 6, glow) {
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), w = d.map((k) => k / l);
          const q = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u0 = [q[1] * w[2] - q[2] * w[1], q[2] * w[0] - q[0] * w[2], q[0] * w[1] - q[1] * w[0]], k = hypot(...u0), u = u0.map((e) => e / k), v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
          m.inside(([x, y, z]) => [0, 1, 2].map((e) => a[e] + u[e] * x + v[e] * y + w[e] * z), () => m.drum(n, r, r, -r * .5, l + r * .5, col, { c0: col, c1: col, glow }));
        }
      }
    };
    return m;
  };
  const shift = (x, y, z) => (p) => [p[0] + x, p[1] + y, p[2] + z];
  const alongX = ([x, y, z]) => [z, y, -x];                                   // a drum that lies along x

  /* ---- the hull is an octagon: facet k looks to k × 45°, starboard first ---- */
  const HALF = 1.45, FACET = HALF * Math.tan(PI / 8);                         // from the axis to a facet; half the width of a facet
  const facet = (k, extra = 0) => { const c = cos(k * PI / 4), s = sin(k * PI / 4); return ([u, h, z]) => [c * (HALF + extra + h) - s * u, s * (HALF + extra + h) + c * u, z]; };
  const C = { cream: hex("#cbc5b2"), shade: hex("#b9b5a6"), teal: hex("#2c6f76"), dark: hex("#23282c"), black: hex("#101316"), steel: hex("#5a6268"), rust: hex("#a8472a"), blue: hex("#6f9caa"), yellow: hex("#d9a514"), brass: hex("#a9823c"), glass: hex("#17323c"), warm: hex("#ffdf9a"), inside: hex("#6a5842"), red: hex("#b3271c"), ink: hex("#26343a"), wall: hex("#20262b"), ribs: hex("#2c343a"), rail: hex("#3a4046"), orange: hex("#ff7a22"), white: hex("#ffffff"), wood: hex("#7a5534") };
  const HOLE = { u: .43, z0: .16, z1: 1.64, deep: .62 };

  const parts = [];
  /* piece: what it moves with. seen: whether the naked eye sees it. in: its colour in each tab of the sounder. */
  const part = (piece, id, { seen = true, ...tabs }, draw) => { const m = mesh(); draw(m); parts.push({ piece, id, seen, tabs, mesh: m }); };

  /* ---- letters as thin plates on a facet ---- */
  const letters = (m, text, k, z, size, col) => {
    const way = k < 2 || k > 6 ? -1 : 1;
    m.inside(facet(k, .012), () => [...text].forEach((ch, i) => { for (const line of GLYPHS[ch] ?? []) for (let j = 1; j < line.length; j++) {
      const p = ([x, y]) => [(6 - y) / 12 * size * (k > 2 && k < 6 ? -1 : 1), z + way * (i * size * .98 + x / 12 * size)], [a, b] = [p(line[j - 1]), p(line[j])], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = size * .065, n = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w], e = [(b[0] - a[0]) / l * w, (b[1] - a[1]) / l * w];
      m.quad([a[0] + n[0] - e[0], 0, a[1] + n[1] - e[1]], [b[0] + n[0] + e[0], 0, b[1] + n[1] + e[1]], [b[0] - n[0] + e[0], 0, b[1] - n[1] + e[1]], [a[0] - n[0] - e[0], 0, a[1] - n[1] - e[1]], col);
    } }));
  };

  /* ================= the ship ================= */
  part("cabin", "hull", { frame: "heavy" }, (m) => {
    const cuts = [-2.6, -1.9, -.9, HOLE.z0, HOLE.z1, 2.2], tone = [C.teal, C.cream, C.cream, C.cream, C.shade];
    for (let k = 0; k < 8; k++) m.inside(facet(k), () => {
      for (let i = 0; i < 5; i++) {
        const [a, b] = [cuts[i], cuts[i + 1]], col = tone[i];
        if (k === 1 && i === 3) { for (const s of [-1, 1]) m.quad([s * HOLE.u, 0, a], [s * FACET, 0, a], [s * FACET, 0, b], [s * HOLE.u, 0, b], col); } else m.quad([-FACET, 0, a], [FACET, 0, a], [FACET, 0, b], [-FACET, 0, b], col);
      }
      m.quad([-FACET, 0, 2.2], [FACET, 0, 2.2], [FACET * .72, -.42, 2.44], [-FACET * .72, -.42, 2.44], C.shade); m.quad([-FACET, 0, -2.6], [FACET, 0, -2.6], [FACET * .72, -.42, -2.76], [-FACET * .72, -.42, -2.76], C.shade);
      if (k % 2 === 0) m.box([0, .02, -1.4], [FACET * 1.2, .05, .06], C.steel);
      m.box([FACET, .0, -.2], [.09, .07, 4.7], C.steel);
    });
    for (const k of [0, 4]) m.inside(facet(k, .02), () => { for (const z of [-2.25, 1.9]) m.box([0, 0, z], [.62, .05, .3], C.glass); });
    m.inside(facet(4), () => { m.box([0, .03, 1.15], [.98, .08, 1.02], C.shade); m.box([0, .08, 1.15], [.8, .05, .84], C.teal); });     // the door
    letters(m, "WENDLETRAP", 3, -1.72, .255, C.ink); letters(m, "61", 1, -1.2, .62, C.ink);
  });
  /* The hole behind the galley plate: a shelf, with the lamp still on. */
  part("cabin", "niche", { frame: null }, (m) => m.inside(facet(1), () => {
    const { u, z0, z1, deep } = HOLE, p = (s, h, z) => [s * u, h ? -deep : 0, z], g = .16;
    m.quad(p(-1, 1, z0), p(1, 1, z0), p(1, 1, z1), p(-1, 1, z1), C.inside, g); for (const s of [-1, 1]) m.quad(p(s, 0, z0), p(s, 1, z0), p(s, 1, z1), p(s, 0, z1), C.wood, g); for (const z of [z0, z1]) m.quad(p(-1, 0, z), p(1, 0, z), p(1, 1, z), p(-1, 1, z), C.wood, g);
    m.box([0, -.35, .52], [.84, .5, .03], C.wood, g); m.box([.02, -.5, .34], [.5, .18, .06], C.warm, .8);
  }));
  part("cabin", "roof", { frame: "rib" }, (m) => {                              // the boom that lifted buoys, folded on the roof
    m.inside(facet(2), () => {
      for (const s of [-1, 1]) for (const h of [.3, .62]) m.box([s * .17, h, -.3], [.06, .06, 3.9], C.yellow);
      for (let i = 0; i < 9; i++) { const z = -2.2 + i * .46, w = i % 2 ? 1 : -1; for (const s of [-1, 1]) m.pipe([[s * .17, .3, z], [s * .17, .62, z + .23], [s * .17, .3, z + .46]], .018, C.steel, 3); m.box([0, w > 0 ? .3 : .62, z], [.34, .035, .035], C.steel); }
      m.box([0, .2, -1.9], [.5, .44, .34], C.steel); m.box([0, .14, 1.3], [.42, .3, .2], C.steel); m.box([0, .62, -2.35], [.5, .36, .4], C.yellow); m.pipe([[0, .3, 1.55], [0, .12, 1.62], [0, .1, 1.76]], .035, C.steel, 5);
    });
    m.inside(shift(0, 0, 0), () => { for (const s of [-1, 1]) m.pipe([[s * .95, -1.3, 1.6], [s * 1.25, -1.75, 1.5], [s * 1.25, -1.75, -1.6], [s * .95, -1.3, -1.8]], .06, C.steel, 5); });
  });
  part("cabin", "ribs", { seen: false, frame: "rib" }, (m) => {
    for (const z of [-2.45, -1.65, -.9, 0, 1.75]) { const p = (k) => [cos((k + .5) * PI / 4) * 1.42, sin((k + .5) * PI / 4) * 1.42, z]; for (let k = 0; k < 8; k++) if (!(k === 0 && z === 0)) m.pipe([p(k), p(k + 1)], .06, C.steel, 4); }
    for (const k of [0, 3, 4, 7]) m.pipe([[cos((k + .5) * PI / 4) * 1.4, sin((k + .5) * PI / 4) * 1.4, -2.5], [cos((k + .5) * PI / 4) * 1.4, sin((k + .5) * PI / 4) * 1.4, 2.1]], .05, C.steel, 4);
    m.box([0, -.62, -.2], [2.1, .06, 4.4], C.steel);
  });

  /* The lantern: this ship looked after beacons, and carries a lamp room at its bow. */
  part("lantern", "cage", { frame: "light" }, (m) => {
    m.drum(8, 1.02, 1.2, 2.72, 2.95, C.brass, { turn: PI / 8, c0: C.dark }); m.drum(8, 1.2, 1.2, 2.95, 3.08, C.brass, { turn: PI / 8, c1: C.dark });
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, p = (r, z) => [cos(a) * r, sin(a) * r, z]; m.pipe([p(1.12, 3.05), p(1.12, 4.12)], .04, C.brass, 5); }
    for (const z of [3.4, 3.76]) for (let i = 0; i < 8; i++) { const p = (k) => [cos((k + .5) / 8 * TAU) * 1.12, sin((k + .5) / 8 * TAU) * 1.12, z]; m.pipe([p(i), p(i + 1)], .022, C.brass, 4); }
    m.drum(8, 1.24, 1.24, 4.1, 4.2, C.brass, { turn: PI / 8, c0: C.dark }); m.drum(8, 1.24, .3, 4.2, 4.72, C.teal, { turn: PI / 8 }); m.drum(8, .3, .3, 4.72, 4.86, C.brass, { turn: PI / 8, c1: C.brass }); m.pipe([[0, 0, 4.86], [0, 0, 5.4]], .025, C.steel, 4);
  });
  part("lantern", "lamp", { lines: "power", lit: true }, (m) => { m.drum(10, .26, .26, 3.1, 3.3, C.brass, {}); m.drum(10, .26, .42, 3.3, 3.5, C.warm, { glow: 1 }); m.drum(10, .42, .42, 3.5, 3.75, C.warm, { glow: 1 }); m.drum(10, .42, .24, 3.75, 3.95, C.warm, { glow: 1, c1: C.brass }); });

  /* The two drums on their arms. */
  for (const [id, s, col, line] of [["port", -1, C.rust, "fuel"], ["starboard", 1, C.blue, "cool"]]) {
    part(id, "drum", { frame: "light" }, (m) => {
      m.inside(shift(s * 2.95, -.1, 0), () => {
        m.drum(14, .4, .78, -2.95, -2.7, col, { c0: C.dark }); m.drum(14, .78, .78, -2.7, .45, col); m.drum(14, .78, .4, .45, .7, col, { c1: C.dark });
        for (const z of [-2.35, -1.45, -.55, .2]) m.drum(14, .82, .82, z - .07, z + .07, z === -1.45 ? C.yellow : C.steel, {}); m.drum(8, .16, .16, .7, .86, C.steel, { c1: C.dark });
        m.inside(([x, y, z]) => [x, y, z], () => m.box([0, .82, -1], [.3, .1, 1.5], C.dark));
      });
      m.box([s * 2.12, -.02, -1.1], [.34, .34, .9], C.steel);
    });
    part(id, "tank", { seen: false, lines: line }, (m) => { m.inside(shift(s * 2.95, -.1, 0), () => { m.drum(12, .3, .62, -2.7, -2.45, C.white, { c0: C.white }); m.drum(12, .62, .62, -2.45, .2, C.white); m.drum(12, .62, .3, .2, .42, C.white, { c1: C.white }); }); m.pipe([[s * 2.4, -.02, -1.1], [s * 1.95, -.02, -1.1]], .09, C.white); });
  }

  part("tail", "shell", { frame: "heavy" }, (m) => {
    m.drum(8, 1.0, 1.32, -3.02, -3.2, C.shade, { turn: PI / 8, c0: C.dark }); m.drum(8, 1.32, 1.32, -3.2, -3.95, C.cream, { turn: PI / 8 }); m.drum(8, 1.32, 1.32, -3.95, -4.7, C.teal, { turn: PI / 8 }); m.drum(8, 1.32, .7, -4.7, -5, C.dark, { turn: PI / 8 });
    m.drum(12, .55, 1.12, -5, -6.05, C.dark, {}); m.drum(12, 1.12, 1.0, -6.05, -6, C.steel, {}); m.drum(12, 1.0, .4, -6, -5.1, C.black, { c1: C.black });
    for (const x of [-.55, .55]) m.box([x, -1.34, -4], [.2, .16, 1.2], C.steel);
  });
  const fin = (s) => ([x, y, z]) => [s * (1.2 + x * cos(.35)), .25 + x * sin(.35) + y, z];
  part("tail", "fins", { frame: "light" }, (m) => { for (const s of [-1, 1]) m.inside(fin(s), () => { m.box([1.35, 0, -4.15], [2.5, .07, 1.35], C.dark); for (let i = 0; i < 9; i++) m.box([.35 + i * .27, .055, -4.15], [.05, .05, 1.3], C.steel); m.box([2.62, 0, -4.15], [.08, .13, 1.45], C.yellow); }); });
  part("tail", "loop", { seen: false, lines: "cool" }, (m) => {
    m.pipe([[.75, -.6, -2.7], [.75, -.6, -3.1], [.72, 0, -3.3], [.72, 0, -4.4]], .08, C.white);
    for (const z of [-3.35, -3.7, -4.05, -4.4]) for (let i = 0; i < 8; i++) { const p = (k) => [cos(k / 8 * TAU) * .72, sin(k / 8 * TAU) * .72, z]; m.pipe([p(i), p(i + 1)], .06, C.white, 5); }
    for (const s of [-1, 1]) { const f = fin(s), p = []; for (let i = 0; i < 6; i++) { const z = i % 2 ? [-4.7, -3.6] : [-3.6, -4.7]; p.push(f([.2 + i * .45, 0, z[0]]), f([.2 + i * .45, 0, z[1]])); } m.pipe([[s * .72, 0, -3.7], ...p], .05, C.white, 5); }
  });
  part("tail", "heart", { seen: false, lines: "core" }, (m) => { m.drum(6, .44, .44, -4.45, -3.35, C.white, { c0: C.white, c1: C.white }); for (let i = 0; i < 4; i++) m.pipe([[cos(i * PI / 2) * .2, sin(i * PI / 2) * .2, -3.35], [cos(i * PI / 2) * .2, sin(i * PI / 2) * .2, -3.05]], .05, C.white, 5); });
  part("tail", "feed", { seen: false, lines: "fuel" }, (m) => { m.pipe([[-.75, -.7, -2.7], [-.75, -.85, -3.2], [-.75, -.95, -4.5], [0, -.3, -4.9], [0, 0, -5.4]], .09, C.white); m.drum(8, .3, .16, -5.2, -5.5, C.white, { c0: C.white, c1: C.white }); });
  part("tail", "wire", { seen: false, lines: "power" }, (m) => { m.pipe([[0, 1.0, -2.7], [0, 1.02, -3.4]], .045, C.white, 5); m.box([0, 1.08, -3.7], [.6, .16, .5], C.white); });

  /* What runs through the cabin. */
  part("cabin", "wire", { seen: false, lines: "power" }, (m) => {
    m.box([-.35, -.95, -1.7], [.7, .42, .9], C.white); m.box([.5, -.95, -1.7], [.7, .42, .9], C.white); m.inside(shift(.1, -.92, -.55), () => m.inside(alongX, () => m.drum(8, .3, .3, -.55, .55, C.white, { c0: C.white, c1: C.white })));
    m.pipe([[.1, -.7, -1.7], [-.85, -.35, -1.7], [-.95, .85, -1.7], [0, 1.15, -1.7]], .045, C.white, 5); m.pipe([[0, 1.0, -2.7], [0, 1.15, -1.7], [0, 1.15, 1.9], [0, .95, 2.6], [0, .4, 2.9], [0, 0, 3.1]], .045, C.white, 5);
    for (const [x, y, z] of [[-.7, .85, -.2], [.75, -.2, -.9], [-.7, .85, 1.5]]) { m.box([x, y, z], [.24, .1, .34], C.white); m.pipe([[x, y, z], [0, 1.15, z]], .03, C.white, 4); }
  });
  part("cabin", "feed", { seen: false, lines: "fuel" }, (m) => { m.pipe([[-1.9, -.02, -1.1], [-1.2, -.02, -1.1], [-.95, -.7, -1.1], [-.75, -.7, -2.7]], .09, C.white); m.box([-.95, -.72, -1.4], [.36, .36, .5], C.white); });
  part("cabin", "loop", { seen: false, lines: "cool" }, (m) => { m.pipe([[1.9, -.02, -1.1], [1.2, -.02, -1.1], [1.0, -.6, -1.1], [.75, -.6, -2.7]], .085, C.white); m.inside(shift(1.0, -.45, -2.2), () => m.drum(8, .22, .22, -.3, .3, C.white, { c0: C.white, c1: C.white })); });
  part("cabin", "duct", { seen: false, lines: "air" }, (m) => {
    for (const x of [-.55, 0, .55]) m.inside(shift(x, -.98, 1.1), () => { m.drum(10, .22, .22, -.6, .45, C.white); m.drum(10, .22, .06, .45, .62, C.white, { c1: C.white }); m.drum(10, .08, .22, -.72, -.6, C.white, { c0: C.white }); });
    m.pipe([[-.55, -.8, 1.7], [-1.05, -.3, 1.75], [-1.1, .5, 1.75], [-.6, 1.0, 1.75], [.6, 1.0, 1.75], [.5, .95, 1.9], [.35, .7, 2.7], [.35, .7, 3.0]], .1, C.white, 8); m.pipe([[-.6, 1.0, 1.75], [-.6, 1.0, -2.1]], .1, C.white, 8); m.pipe([[.6, 1.0, 1.75], [.95, .62, 1.7], [.62, .72, .9], [.95, .45, .1]], .07, C.white, 8); for (const z of [-2, -1.1, -.2, .7]) m.box([-.6, .88, z], [.2, .1, .2], C.white);
  });

  /* Handles. */
  part("cabin", "air", { lines: "air" }, (m) => m.inside(facet(4, .16), () => {
    m.box([.0, -.02, 1.15], [.16, .1, .16], C.steel); for (let i = 0; i < 10; i++) { const p = (k) => [cos(k / 10 * TAU) * .27, .06, 1.15 + sin(k / 10 * TAU) * .27]; m.pipe([p(i), p(i + 1)], .035, C.yellow, 5); } for (let i = 0; i < 3; i++) m.pipe([[0, .05, 1.15], [cos(i / 3 * TAU) * .26, .06, 1.15 + sin(i / 3 * TAU) * .26]], .025, C.yellow, 4);
  }));
  for (const [id, s, line, col] of [["port", -1, "fuel", C.red], ["starboard", 1, "cool", C.blue]]) part(id, line, { lines: line }, (m) => { m.pipe([[s * 2.12, -.02, -.7], [s * 2.12, -.02, -.42]], .1, C.brass, 8); m.box([s * 2.12, .02, -.36], [.24, .24, .16], C.brass); m.box([s * 2.12, .2, -.36], [.09, .16, .09], C.steel); m.box([s * 2.12, .3, -.28], [.11, .07, .46], col); });
  part("tail", "core", { lines: "core" }, (m) => { m.box([0, 1.36, -3.55], [.7, .14, .56], C.steel); m.box([0, 1.45, -3.55], [.56, .05, .42], C.black); for (const x of [-.18, 0, .18]) { m.pipe([[x, 1.44, -3.62], [x, 1.7, -3.62]], .03, C.steel, 5); m.box([x, 1.72, -3.62], [.1, .1, .1], C.red); } });
  part("cabin", "power", { lines: "power", lit: true }, (m) => m.inside(facet(3, .02), () => { m.box([.1, .08, 1.35], [.62, .18, .62], C.steel); m.box([.1, .18, 1.35], [.5, .04, .5], C.black); m.box([.1, .26, 1.3], [.1, .16, .34], C.yellow); m.box([-.1, .205, 1.5], [.06, .03, .06], C.warm, 1); }));

  /* Loose things. */
  part("cabin", "box", { seen: "plate", loose: "unlisted", lines: null }, (m) => m.inside(facet(1), () => { m.box([.02, -.32, 1.1], [.56, .07, .56], hex("#2f4a3c"), .1); for (let i = 0; i < 16; i++) if ((i + (i >> 2)) % 2) m.box([-.17 + (i % 4) * .127, -.28, .91 + (i >> 2) * .127], [.12, .012, .12], C.cream, .1); }));
  part("cabin", "kettle", { seen: false, loose: "common" }, (m) => m.inside(shift(.38, .52, .4), () => { m.inside(([x, y, z]) => [x, z, y], () => { m.drum(8, .17, .13, -.13, .1, C.steel, { c0: C.steel, c1: C.dark }); }); m.pipe([[.12, .02, 0], [.26, .12, 0]], .03, C.steel, 5); m.pipe([[-.1, .1, 0], [-.06, .24, 0], [.06, .24, 0], [.1, .1, 0]], .018, C.black, 4); }));
  part("cabin", "boots", { seen: false, loose: "common" }, (m) => { for (const x of [-1.0, -.78]) { m.box([x, -.4, 1.75], [.14, .4, .16], C.white); m.box([x, -.55, 1.84], [.14, .12, .32], C.white); } });
  part("cabin", "bunks", { seen: false, loose: "unit" }, (m) => { for (const y of [-.5, .05, .6]) { m.box([-.85, y, -1.1], [.62, .1, 1.7], C.white); m.box([-.85, y + .1, -1.8], [.5, .1, .28], C.white); } for (const z of [-1.95, -.25]) m.box([-.56, .1, z], [.05, 1.3, .05], C.white); });
  part("cabin", "lamps", { seen: false, loose: "cargo" }, (m) => { for (const [y, z] of [[-.35, -2.0], [-.35, -1.35], [.2, -2.0]]) m.box([.8, y, z], [.55, .48, .58], C.white); });

  /* The collars: yellow, notched, where the torch goes. */
  const collar = (m, r, z, w) => { m.drum(8, r, r, z - w / 2, z + w / 2, C.yellow, { turn: PI / 8 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1; m.inside(([x, y, q]) => [cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y, q], () => m.box([r * (i % 2 ? .985 : .955), 0, z], [.09, r * .2, w * .55], C.black)); } };
  part("cabin", "lantern", { frame: "joint" }, (m) => collar(m, 1.04, 2.58, .3));
  part("cabin", "tail", { frame: "joint" }, (m) => collar(m, 1.06, -2.89, .3));
  for (const [id, s] of [["port", -1], ["starboard", 1]]) part("cabin", id, { frame: "joint" }, (m) => { m.box([s * 1.55, -.02, -1.1], [.28, .42, 1], C.steel); m.box([s * 1.82, -.02, -1.1], [.26, .3, .8], C.yellow); for (const z of [-1.36, -1.1, -.84]) m.box([s * 1.82, .0, z], [.2, .37, .1], C.black); });
  const plate = (m, col, edge) => m.inside(facet(1), () => { m.box([0, .05, .9], [HOLE.u * 2 + .1, .05, 1.62], col); for (const u of [-.36, .36]) for (const z of [.22, .9, 1.58]) m.box([u, .085, z], [.07, .03, .07], z === .9 ? C.brass : C.steel); m.box([0, .085, .9], [.3, .03, .5], edge); });
  part("plate", "plate", { frame: "joint" }, (m) => plate(m, C.teal, C.shade));

  /* ================= the yard ================= */
  part("yard", "slip", { frame: null }, (m) => {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) { const z = 12 - i * 5; m.box([s * 11.6, -1.3, z - 2.5], [.6, 9, 4.9], C.wall); for (let j = 0; j < 4; j++) m.box([s * 11.2, -1.3, z - .7 - j * 1.2], [.3, 8.6, .34], C.ribs); }
      m.box([s * 11.0, 3.3, -7.5], [1.4, .5, 40], C.rail); m.box([s * 10.9, -5.4, -7.5], [1.8, .9, 40], C.rail); m.box([s * 10.7, 1.6, -7.5], [.7, .3, 40], C.rail);
      for (let i = 0; i < 9; i++) m.box([s * 10.28, 1.6, 10 - i * 4.4], [.08, .14, .7], C.warm, 1);
      m.box([s * 4.2, -6.4, -8], [1.5, .5, 38], C.wall); for (let i = 0; i < 12; i++) m.box([s * 3.5, -6.1, 9 - i * 3], [.09, .06, 1.5], hex("#bfe9ff"), .85);
    }
    for (let i = 0; i < 5; i++) m.box([0, -6.6, 6 - i * 8], [8.4, .3, .7], C.ribs);
    for (const s of [-1, 1]) { m.box([s * 8.6, -1.3, -28], [6.6, 9, .6], C.wall); for (let i = 0; i < 3; i++) m.box([s * (6 + i * 2.4), -1.3, -27.6], [.4, 8.6, .3], C.ribs); m.box([s * 5.2, -1.3, -27.7], [.5, 9.6, .9], C.yellow); } m.box([0, 3.4, -28], [24, .8, 1], C.rail); m.box([0, 3.4, -27.4], [7, .16, .1], C.warm, 1);
  });
  part("yard", "mouths", { frame: null }, (m) => {                              // starboard the smelter, port the mill
    m.inside(shift(10.9, -.6, -5), () => m.inside(alongX, () => { m.drum(16, 3.3, 3.0, -.5, -.9, C.rail, {}); m.drum(16, 3.0, 2.6, -.9, -.3, hex("#4a3a30"), {}); m.drum(16, 2.6, 2.6, -.3, -.28, C.orange, { c1: C.orange, glow: 1 }); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; m.box([cos(a) * 3.35, sin(a) * 3.35, -.7], [.5, .5, .5], C.yellow); } }));
    m.inside(shift(-10.9, -.6, -5), () => { m.box([.2, 0, 0], [.8, 5.4, 6.6], C.rail); for (let i = 0; i < 6; i++) m.box([.66, -2.1 + i * .84, 0], [.1, .3, 5.6], hex("#9fd6e0"), .75); for (const z of [-3.1, 3.1]) m.box([.7, 0, z], [.3, 5.4, .3], C.yellow); });
  });
  const HOOPS = [[-6.4, 4.9, -4, .5, 1.5], [5.6, 6.4, -11, -.4, 1.4], [-3.2, 8.2, -17, .2, 1.5], [7.4, -2.6, 5.5, .9, 1.1]], LAMPS = [];
  part("yard", "hoops", { frame: null }, (m) => {                               // work lights: a hoop, four lamps, a small motor in the middle
    for (const [x, y, z, tilt, r] of HOOPS) {
      const turn = ([a, b, c]) => [x + a * cos(tilt) + c * sin(tilt), y + b * cos(tilt * .7) - c * .2, z - a * sin(tilt) + c * cos(tilt)];
      m.inside(turn, () => { for (let i = 0; i < 12; i++) { const p = (k) => [cos(k / 12 * TAU) * r, sin(k / 12 * TAU) * r, 0]; m.pipe([p(i), p(i + 1)], .1, i % 3 ? C.yellow : C.shade, 5); } for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2; m.pipe([[0, 0, 0], [cos(a) * r, sin(a) * r, 0]], .05, C.steel, 4); m.box([cos(a) * r, sin(a) * r, .16], [.42, .42, .26], C.dark); m.box([cos(a) * r, sin(a) * r, .3], [.3, .3, .05], C.white, 1); } m.box([0, 0, 0], [.4, .4, .5], C.rail); });
      for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2; LAMPS.push([...turn([cos(a) * r, sin(a) * r, .36]), .8, .85, .93, 1, .6]); }
    }
  });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) LAMPS.push([s * 10.2, 1.6, 10 - i * 4.4, .7, 1, .8, .5, .7]);

  /* The torch in the hand of the visitor, in front of the eye: x right, y up, z towards the eye. */
  const TORCH = mesh(), TIP = [.86, -.2, -2.1];
  TORCH.pipe([[1.5, -.62, -1.0], TIP], .05, C.steel, 8); TORCH.pipe([[1.42, -.56, -1.14], [1.02, -.3, -1.82]], .085, C.dark, 8); TORCH.pipe([[.9, -.225, -2.03], [.865, -.202, -2.09]], .075, C.brass, 8);
  for (const k of [.2, .42, .64]) TORCH.pipe([[1.5 - .64 * k, -.62 + .42 * k, -1 - 1.1 * k], [1.5 - .64 * (k + .04), -.62 + .42 * (k + .04), -1 - 1.1 * (k + .04)]], .125, C.yellow, 8);
  TORCH.box([1.36, -.42, -1.35], [.1, .34, .72], C.yellow); TORCH.box([1.38, -.24, -1.3], [.16, .06, .5], C.dark); TORCH.box([1.5, -.78, -1.05], [.34, .4, .4], C.teal); TORCH.box([1.5, -.56, -1.02], [.36, .06, .42], C.yellow); TORCH.pipe([[1.44, -.95, -1.1], [1.2, -1.25, -1.2], [1.5, -1.6, -1.1]], .055, C.black, 7);

  /* ---- where to look for each part, from which side ([yaw, pitch] in degrees, metres), and where its piece flies to ---- */
  const AIM = {
    air: [-1.62, 0, 1.15, -62, 14, 4.6], fuel: [-2.12, .2, -.35, -34, 34, 4.8], port: [-1.82, .14, -1.1, -24, 50, 5.4], power: [-1.2, 1.1, 1.35, -48, 44, 4.8], core: [0, 1.6, -3.6, 152, 40, 5.4], tail: [.3, 1.02, -2.89, 128, 36, 5.6],
    starboard: [1.82, .14, -1.1, 26, 52, 5.4], cool: [2.12, .2, -.35, 36, 34, 4.8], plate: [1.08, 1.08, .9, 60, 40, 4.8], lantern: [.42, .92, 2.58, 42, 28, 5.2],
    box: [.82, .82, 1.1, 58, 44, 4.1], kettle: [.38, .52, .4, 52, 40, 5], boots: [-.89, -.4, 1.75, -48, 18, 5], bunks: [-.85, .1, -1.1, -50, 32, 5.6], lamps: [.8, -.1, -1.8, 118, 30, 5.6]
  };
  const HOME = { port: [-13, 0, -4], starboard: [-13, 1, -5], lantern: [3, -5, 34], tail: [16, -.6, -5], plate: [16, -.6, -5] };
  const MID = { port: [-2.9, 0, -1.1], starboard: [2.9, 0, -1.1], lantern: [0, 0, 3.6], tail: [0, 0, -4.2], plate: [1.05, 1.05, .9] };
  return { parts, AIM, HOME, MID, LAMPS, TORCH, TIP, SMELTER: [10.6, -.6, -5], hex };
})();
if (typeof module !== "undefined") module.exports = YARD;
