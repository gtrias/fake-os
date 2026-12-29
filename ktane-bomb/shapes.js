/* SIXBAY — the case and its bays as triangles. No DOM. One unit is a thousandth of the height of the case; x goes
   right, y up, z towards the one who looks at the face. Sizes marked (A-) were measured on the straightened frames. */
"use strict";

const SHAPES = (() => {
  const W = 1490, H = 1000, D = 500;                 // the case (A-)
  const FRONT = D / 2, FLOOR = 118, PLATE = 178, LIFT = 15; // depths: face; in a bay, its floor and the face of its plate; how far the bays stand forward
  const BAY = [[-465, 225], [0, 225], [465, 225], [-465, -225], [0, -225], [465, -225]]; // middles (A-)
  const BAYW = 424, BAYH = 408;
  const C = { rim: "#a9d2dd", rimIn: "#9db6c8", band: "#24507a", wall: "#2c3440", floor: "#232934", rib: "#a8c2d2", side: "#98b2c2", plate: "#a4afc0", edge: "#c8e2e8", tab: "#c3dce4", key: "#d0b890", keySide: "#8d7a5a", dark: "#282e3a", steel: "#8e97a8", brass: "#c08a3e", brassHi: "#e3b768", copper: "#a4603a", lamp: "#7fbac6", bulb: "#4d423c", white: "#e6ebe6", red: "#c03028", rubber: "#22252c", cell: "#d9b13c", cellCap: "#a33a2c", rust: "#b4633a" };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  /* ---- small matrices, columns first ---- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const turn = (axis, a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array(axis === "x" ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : axis === "y" ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  /* From the plane of a side (x right, y up, z out, as one sees it) to the case. */
  const SIDE = {
    front: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, FRONT, 1]),
    right: new Float32Array([0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, W / 2, 0, 0, 1]),
    left: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, -W / 2, 0, 0, 1]),
    top: new Float32Array([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, H / 2, 0, 1]),
    base: new Float32Array([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, -H / 2, 0, 1]),
    back: new Float32Array([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, -FRONT, 1]),
  };

  /* ---- outlines ---- */
  const cut = (x0, y0, x1, y1, c) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]]; // counter-clockwise
  const circle = (r, n, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
  function inset(p, d) {
    if (!d) return p;
    return p.map((b, i) => {
      const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
      const n = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; };
      const m = n(a, b), k = n(b, c), q = 1 + m[0] * k[0] + m[1] * k[1];
      return [b[0] + d * (m[0] + k[0]) / q, b[1] + d * (m[1] + k[1]) / q];
    });
  }
  function ears(p) {
    const idx = p.map((_, i) => i), out = [], area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let guard = 0; idx.length > 3 && guard < 4000; guard++) {
      const n = idx.length, i = guard % n, a = p[idx[(i + n - 1) % n]], b = p[idx[i]], c = p[idx[(i + 1) % n]];
      if (area(a, b, c) <= 1e-6) continue;
      if (idx.some((k) => { const q = p[k]; return q !== a && q !== b && q !== c && area(a, b, q) >= 0 && area(b, c, q) >= 0 && area(c, a, q) >= 0; })) continue;
      out.push([idx[(i + n - 1) % n], idx[i], idx[(i + 1) % n]]); idx.splice(i, 1);
    }
    if (idx.length === 3) out.push(idx.slice()); return out.length === p.length - 2 ? out : p.slice(2).map((_, i) => [0, i + 1, i + 2]); // a bevel wider than a corner: a plain fan
  }

  /* ---- the builder: every triangle goes to one list; a part is a piece of it with its own movement ---- */
  function builder() {
    let room = 1 << 15, data = new ArrayBuffer(room * 28), f32 = new Float32Array(data), u8 = new Uint8Array(data), i8 = new Int8Array(data), count = 0, M = null;
    const parts = [], grow = () => { room *= 2; const old = u8; data = new ArrayBuffer(room * 28); f32 = new Float32Array(data); u8 = new Uint8Array(data); i8 = new Int8Array(data); u8.set(old); };
    const at = (m, p) => (m ? [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]] : p);
    const dir = (m, n) => (m ? [m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]] : n);
    const cross = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map((e) => e / l); };
    /* shine: 1 dull, .5 polished, 0 gives its own light. */
    function tri(p, color, { n, uv, shine = 1 } = {}) {
      const f = n ? null : cross(...p), c = typeof color === "string" ? rgb(color) : color;
      if (count + 3 > room) grow();
      for (let i = 0; i < 3; i++, count++) { // position 3 × 4 bytes, normal 4, colour 4, place in the atlas 2 × 4
        const q = at(M, p[i]), m = dir(M, n ? n[i] : f), k = Array.isArray(c[0]) ? c[i] : c, o = count * 28;
        f32.set(q, count * 7); for (let j = 0; j < 3; j++) { i8[o + 12 + j] = Math.round(m[j] * 127); u8[o + 16 + j] = k[j]; }
        u8[o + 19] = shine * 255; f32[count * 7 + 5] = uv ? uv[i][0] : -1; f32[count * 7 + 6] = uv ? uv[i][1] : -1;
      }
    }
    const quad = (a, b, c, d, color, o = {}) => { const s = (l, k) => l && k.map((i) => l[i]); for (const k of [[0, 1, 2], [0, 2, 3]]) tri(k.map((i) => [a, b, c, d][i]), color, { ...o, n: s(o.n, k), uv: s(o.uv, k) }); };
    const B = {
      tri, quad,
      place(m, f) { const old = M; M = m && old ? mul(old, m) : m; f(); M = old; return B; },
      /* A part: its triangles turn about `pivot`, in the coordinates of the bay or side it is on. */
      part(name, pivot, f, extra = {}) { const first = count, frame = M; f(); parts.push({ name, first, count: count - first, frame, pivot, ...extra }); return B; },
      face(p, z, color, o) { for (const t of ears(p)) tri(t.map((i) => [...p[i], z]), color, o); },
      /* Rings of one outline, each with its own inset and depth. */
      loft(p, rings, o = {}) { for (let k = 0; k + 1 < rings.length; k++) { const [i0, z0] = rings[k], [i1, z1, color] = rings[k + 1], a = inset(p, i0), b = inset(p, i1); for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; quad([...a[i], z0], [...a[j], z0], [...b[j], z1], [...b[i], z1], color, o); } } },
      /* A block with a bevel: the light edge of every piece of the case comes from here. */
      block(p, z0, z1, { top = C.plate, edge = C.edge, side = C.steel, bevel = 6, shine } = {}) { B.loft(p, [[0, z0], [0, z1 - bevel * .8, side], [bevel, z1, edge]], { shine }); B.face(inset(p, bevel), z1, top, { shine }); },
      /* A turned piece about the z axis: [radius, z, colour] from the outside in. */
      lathe(x, y, rings, n = 24, o = {}) {
        for (let k = 0; k + 1 < rings.length; k++) {
          const [r0, z0] = rings[k], [r1, z1, color] = rings[k + 1], l = Math.hypot(r0 - r1, z1 - z0) || 1, nr = (z1 - z0) / l, nz = (r0 - r1) / l;
          for (let i = 0; i < n; i++) {
            const [a, b] = [i, i + 1].map((e) => e / n * 2 * Math.PI), P = (r, t, z) => [x + r * Math.cos(t), y + r * Math.sin(t), z], N = (t) => [nr * Math.cos(t), nr * Math.sin(t), nz];
            quad(P(r0, a, z0), P(r0, b, z0), P(r1, b, z1), P(r1, a, z1), color, { ...o, n: o.flat ? undefined : [N(a), N(b), N(b), N(a)] });
          }
        }
      },
      tube(path, r, color, n = 8, o = {}) {
        const rings = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t), u = Math.abs(t[2] / l) > .9 ? [1, 0, 0] : [0, 0, 1], e = cross([0, 0, 0], t, u), f = cross([0, 0, 0], e, t); return Array.from({ length: n }, (_, k) => { const c = Math.cos(k / n * 2 * Math.PI), s = Math.sin(k / n * 2 * Math.PI), m = [0, 1, 2].map((q) => e[q] * c + f[q] * s); return [m.map((v, q) => p[q] + v * r), m]; }); });
        for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n, [a, b, c, d] = [rings[i][k], rings[i + 1][k], rings[i + 1][j], rings[i][j]]; quad(d[0], c[0], b[0], a[0], color, { n: [d[1], c[1], b[1], a[1]], ...o }); }
      },
      ball(x, y, z, r, color, n = 14, o = {}) { const rings = []; for (let i = 0; i <= n / 2; i++) { const a = i / (n / 2) * Math.PI - Math.PI / 2; rings.push([r * Math.cos(a), z + r * Math.sin(a), color]); } B.lathe(x, y, rings, n, o); },
      /* A picture: r is its place in the atlas, [u0, v0, u1, v1], v downwards. */
      label(x0, y0, x1, y1, z, r, color = "#ffffff", o = {}) { quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color, { uv: [[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]], ...o }); },
      /* A round picture, seen in the middle of its place in the atlas. */
      disc(x, y, z, radius, r, n = 32) { const p = (a) => [x + radius * Math.cos(a), y + radius * Math.sin(a), z], u = (a) => [(r[0] + r[2]) / 2 + (r[2] - r[0]) / 2 * Math.cos(a), (r[1] + r[3]) / 2 - (r[3] - r[1]) / 2 * Math.sin(a)]; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI; tri([[x, y, z], p(a), p(b)], C.dark, { uv: [[(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], u(a), u(b)] }); } },
      finish: () => ({ data: data.slice(0, count * 28), count, parts }),
    };
    return B;
  }

  /* Where a hand can touch each bay, on its plate: name → [x, y, width, height, depth]. app.js puts a real button there. */
  const TAPX = [-138, -46, 46, 138], ARMX = [-150, -68, 14, 96], GATES = [[-40, 78], [-104, 0], [24, 0]], CUPX = [-136, -72, -8, 56];
  const HANDS = {
    manifold: { ...Object.fromEntries(TAPX.map((x, i) => [`tap-${i}`, [x, -66, 86, 86, 40]])), seal: [128, 24, 104, 56, 18] },
    drop: { ...Object.fromEntries(GATES.map(([x, y], i) => [`gate-${i}`, [x, y, 72, 70, 20]])), go: [138, -146, 92, 54, 18] },
    tumbler: { left: [-128, -146, 84, 56, 18], right: [32, -146, 84, 56, 18], set: [136, -146, 92, 56, 18] },
    flags: { ...Object.fromEntries(ARMX.map((x, i) => [`arm-${i}`, [x + 20, 10, 80, 178, 24]])), show: [128, -146, 108, 54, 18] },
    tape: { left: [-138, -128, 84, 60, 18], right: [30, -128, 84, 60, 18], punch: [128, -128, 104, 60, 18] },
  };
  const KEYS = { seal: "SEAL", go: "LET GO", set: "SET", show: "SHOW", punch: "PUNCH", left: "<", right: ">" };

  /* The whole charge. `pic` gives the places of the pictures in the atlas (see scene.js). */
  function build(charge, pic) {
    const B = builder(), shell = cut(-W / 2, -H / 2, W / 2, H / 2, 42);
    /* Shell: sides, bevels, the rim of the face, the dark blue band inside it, the floor of the bays. */
    B.loft(shell, [[20, -FRONT], [0, -FRONT + 22, C.rim], [0, -20, C.side], [-9, -13, C.rim], [-9, 13, C.rim], [0, 20, C.rim], [0, FRONT - 24, C.side], [6, FRONT - 6, C.rim], [18, FRONT, C.edge], [44, FRONT, C.rim], [52, FRONT - 8, C.edge], [64, FRONT - 40, C.band], [66, FLOOR + LIFT, C.wall]]);
    B.face(inset(shell, 60), FLOOR + LIFT, C.floor);
    B.place(SIDE.back, () => { const p = shell; B.loft(p, [[20, 0], [60, 0, C.rim], [66, -7, C.wall]]); B.face(inset(p, 64), -7, C.side); });
    /* Ribs between the bays. */
    const rib = { top: C.rib, edge: C.edge, side: "#5c6c80", bevel: 5 };
    B.place(move(0, 0, LIFT), () => { B.block(cut(-690, -22, 690, 22, 4), FLOOR, 196, rib); for (const x of [-232, 232]) B.block(cut(x - 21, -440, x + 21, 440, 4), FLOOR, 208, rib); });
    /* Corners of brass on the four sides, each with one screw. */
    for (const s of ["left", "right", "top", "base"]) B.place(SIDE[s], () => {
      const w = s === "left" || s === "right" ? D : W, h = s === "left" || s === "right" ? H : D;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [[0, 0], [118, 0], [118, 34], [34, 118], [0, 118]].map(([a, b]) => [x * (w / 2 - 30 - a), y * (h / 2 - 40 - b)]);
        B.block(x * y > 0 ? p : p.reverse(), 0, 11, { top: C.brass, edge: C.brassHi, side: "#7a5424", bevel: 5, shine: .6 });
        B.lathe(x * (w / 2 - 66), y * (h / 2 - 76), [[15, 11], [12, 19, C.steel], [0, 20, C.edge]], 10, { shine: .5 });
      }
    });
    sides(B, charge, pic);
    /* The bays. */
    charge.layout.forEach((m, i) => B.place(move(BAY[i][0], BAY[i][1], LIFT), () => {
      if (m === "clock") clock(B, pic); else if (m === "blank") blank(B); else { plate(B, m, i, pic); BAYS[m](B, charge, pic); for (const [name, [x, y, w, h]] of Object.entries(HANDS[m])) if (KEYS[name]) key(B, m, name, x, y, w, h, pic); }
      /* The yellow frame of the one who looks (A-): it lies on the edge of the bay in focus. */
      B.part(`frame-${i}`, [0, 0, 0], () => { const p = cut(-BAYW / 2 - 12, -BAYH / 2 - 14, BAYW / 2 + 12, BAYH / 2 + 14, 2); B.loft(p, [[0, 200], [0, 214, "#b8a200"], [15, 214, "#ecd000"], [15, 196, "#a08c00"]], { shine: .02 }); });
    }));
    return B.finish();
  }

  function sides(B, charge, pic) {
    const { facts } = charge;
    B.place(SIDE.right, () => { // the serial plate, upright on the side as it is read when the case is turned
      B.block(cut(-186, 40, 186, 222, 12), 0, 18, { top: "#d8dccf", edge: C.white, side: C.steel, bevel: 4 }); B.label(-178, 48, 178, 214, 18.8, pic.serial);
      B.block(cut(-120, -250, 120, -120, 8), 0, 16, { top: C.dark, edge: C.steel, side: C.dark, bevel: 4 }); B.label(-112, -242, 112, -128, 16.8, pic.care);
    });
    B.place(SIDE.left, () => { // four wells for cells
      B.block(cut(-196, -170, 196, 170, 14), 0, 16, { top: C.dark, edge: C.steel, side: C.wall, bevel: 7 });
      B.block(cut(-92, 184, 92, 234, 8), 0, 15, { top: C.plate, edge: C.edge, side: C.steel, bevel: 4 }); B.label(-90, 190, 90, 226, 15.8, pic.cells, C.plate);
      for (let i = 0; i < 4; i++) {
        const x = -138 + i * 92; B.block(cut(x - 40, -146, x + 40, 146, 10), 16, 20, { top: "#14171e", edge: C.steel, side: C.wall, bevel: 3 });
        if (i < facts.cells) B.place(mul(move(x, -118, 30), turn("x", -Math.PI / 2)), () => { B.lathe(0, 0, [[0, 0], [34, 0, C.steel], [34, 58, C.cellCap], [34, 190, C.cell], [34, 212, C.cellCap], [14, 214, C.steel], [14, 232, C.edge], [0, 232, C.edge]], 20, { shine: .7 }); });
      }
    });
    B.place(SIDE.top, () => { // the pilot lamp
      B.lathe(0, 0, [[104, 0], [98, 14, C.brassHi], [74, 18, C.brass], [70, 4, C.dark], [0, 4, C.dark]], 28, { shine: .6 });
      B.part("pilot", [0, 0, 0], () => B.lathe(0, 0, [[62, 4], [60, 30, "#ffffff"], [48, 52, "#ffffff"], [26, 66, "#ffffff"], [0, 70, "#ffffff"]], 24, { shine: .5 }));
      B.label(-100, -196, 100, -128, 1.2, pic.pilot, C.side);
    });
    B.place(SIDE.base, () => { // the stamp of the inspector, and four feet
      B.lathe(0, 0, [[150, 0], [144, 10, C.edge], [0, 10, "#b9c4cc"]], 32); B.label(-104, -104, 104, 104, 10.8, pic.stamp, "#b9c4cc");
      for (const x of [-1, 1]) for (const y of [-1, 1]) B.lathe(x * 470, y * 96, [[46, 0], [40, 30, C.rubber], [0, 30, "#33373f"]], 18);
    });
    B.place(SIDE.back, () => { // the maker's plate and the key that winds it
      B.block(cut(-430, -190, 130, 190, 16), -7, 6, { top: "#1f3f5c", edge: C.brassHi, side: C.brass, bevel: 6 }); B.label(-420, -180, 120, 180, 6.8, pic.maker);
      B.lathe(400, 0, [[130, -7], [122, 14, C.brassHi], [40, 16, C.brass], [36, 6, C.dark], [0, 6, C.dark]], 30, { shine: .6 });
      B.part("winder", [400, 0, 0], () => { B.lathe(400, 0, [[22, 0], [22, 70, C.brass], [0, 70, C.brassHi]], 14, { shine: .5 }); for (const s of [-1, 1]) B.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [400 + s * (62 - 44 * Math.cos(a)), 40 * Math.sin(a), 62]; }), 10, C.brass, 8, { shine: .5 }); });
    });
  }

  function clock(B, pic) { // box for the errors, speaker, display (A-, straightened frames)
    B.block(cut(-122, 88, 66, 200, 5), FLOOR, 205, { top: "#8494a8", edge: C.edge, side: "#6a7a90", bevel: 6 });
    B.quad([-100, 108, 206], [44, 108, 206], [44, 182, 206], [-100, 182, 206], "#39404e");
    B.part("errors", [0, 0, 0], () => B.label(-92, 114, 36, 176, 206.8, pic.errors, "#ffffff", { shine: 0 }), { live: true });
    B.lathe(134, 148, [[58, FLOOR], [58, 172, "#7f8f9c"], [50, 186, C.edge], [34, 194, "#a4aeb6"], [0, 196, "#8d979f"]], 22);
    for (let r = 0; r < 4; r++) for (let i = 0; i < (r ? r * 7 : 1); i++) { const a = i / (r * 7 || 1) * 2 * Math.PI + r; B.lathe(134 + r * 11 * Math.cos(a), 148 + r * 11 * Math.sin(a), [[2.6, 197 - r * .7], [0, 197.2 - r * .7, "#3b434b"]], 5); }
    B.block(cut(-206, -190, 206, 70, 6), FLOOR, 212, { top: "#7d8ca2", edge: C.edge, side: "#5b6a80", bevel: 8 });
    B.loft(cut(-176, -162, 176, 46, 7), [[0, 212.6], [10, 204, "#454c5e"]]);
    B.part("clock", [0, 0, 0], () => B.label(-167, -153, 167, 37, 213, pic.clock, "#ffffff", { shine: 0 }), { live: true });
  }
  function blank(B) { // a cover for a bay that is not in use
    B.block(cut(-196, -190, 196, 190, 8), FLOOR, 192, { top: C.rust, edge: "#dc9466", side: "#6e3a22", bevel: 7 });
    for (let i = 0; i < 9; i++) B.block(cut(-164 + i * 38, -150, -140 + i * 38, 150, 4), 191, 200, { top: "#a45632", edge: "#d48a5c", side: "#6e3a22", bevel: 4 });
  }
  function plate(B, m, i, pic) { // our own outline: corners cut, a round bite for the lamp, a tongue on each side
    const bite = Array.from({ length: 7 }, (_, k) => { const a = -Math.PI / 2 - k / 6 * Math.PI / 2; return [152 + 62 * Math.cos(a), 148 + 62 * Math.sin(a)]; });
    const p = [[-176, -188], [-60, -188], [-52, -196], [52, -196], [60, -188], [176, -188], [190, -174], [190, 86], ...bite, [90, 188], [-60, 188], [-68, 194], [-150, 194], [-190, 160], [-190, -174]];
    B.block(p, FLOOR + 14, PLATE, { bevel: 7, side: "#5e7086" });
    for (const [x, y] of [[-172, -170], [172, -170]]) B.lathe(x, y, [[13, PLATE], [10, PLATE + 6, C.steel], [0, PLATE + 7, C.edge]], 8);
    for (const [x, y, w, h] of [[-120, 200, 70, 12], [30, 200, 70, 12], [-120, -201, 70, 12], [120, -201, 70, 12], [-201, 70, 12, 84], [-201, -90, 12, 84], [201, -40, 12, 100]]) B.block(cut(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 5), FLOOR, 170, { top: C.tab, edge: "#e4f2f4", side: "#6f8a96", bevel: 4 });
    B.label(-148, 157, 12, 181, PLATE + .8, pic[`name-${m}`], C.plate);
    /* The lamp that turns green when the bay is safe (A-: at the upper right of every module). */
    B.lathe(152, 148, [[50, FLOOR], [50, 178, "#5d98a6"], [44, 190, C.lamp], [27, 204, "#a8dbe2"], [24, 212, C.lamp], [0, 212, C.dark]], 14, { flat: true });
    B.part(`lamp-${m}`, [0, 0, 0], () => { B.lathe(152, 148, [[20, 206], [21, 224, "#ffffff"], [16, 242, "#ffffff"], [7, 252, "#ffffff"], [0, 253, "#ffffff"]], 14, { shine: .5 }); });
  }
  function key(B, m, name, x, y, w, h, pic) {
    B.part(`key-${m}-${name}`, [0, 0, 0], () => { const p = cut(x - w / 2 + 2, y - h / 2 + 2, x + w / 2 - 2, y + h / 2 - 2, 7); B.block(p, PLATE - 4, PLATE + 16, { top: C.key, edge: "#efe0bd", side: C.keySide, bevel: 6 }); const s = h * .5; B.label(x - w / 2 + 6, y - s / 2, x + w / 2 - 6, y + s / 2, PLATE + 16.8, pic[`key-${name}`], C.key); });
  }

  const BAYS = {
    manifold(B, charge, pic) {
      for (const [i, x] of TAPX.entries()) B.tube([[x, -66, 186], [x, -18, 186], [x * .55 - 18, 0, 186], [x * .3 - 26, 26, 186]], 9, C.copper, 8, { shine: .6 });
      B.lathe(-34, 70, [[98, PLATE], [98, 196, C.steel], [90, 204, C.edge], [82, 204, C.rimIn], [80, 194, C.dark]], 32, { shine: .7 });
      B.disc(-34, 70, 195, 80, pic.gauge);
      B.part("needle", [-34, 70, 0], () => { B.tri([[-40, 70, 199], [-28, 70, 199], [-34, 136, 199]], "#c8281c"); B.tri([[-28, 70, 199], [-40, 70, 199], [-34, 48, 199]], "#c8281c"); B.lathe(-34, 70, [[10, 199], [8, 206, C.dark], [0, 207, C.steel]], 12); });
      TAPX.forEach((x, i) => {
        B.lathe(x, -66, [[17, PLATE], [15, 208, C.brass], [0, 208, C.brass]], 12, { shine: .6 });
        /* A lever: across the pipe it is shut, along it is open. */
        B.part(`tap-${i}`, [x, -66, 0], () => { B.block(cut(x - 40, -76, x + 40, -56, 8), 206, 219, { top: C.red, edge: "#ee8a76", side: "#6c1812", bevel: 4, shine: .7 }); B.lathe(x, -66, [[15, 206], [13, 226, C.steel], [0, 227, C.edge]], 12, { shine: .6 }); });
        B.label(x - 40, -146, x + 40, -110, PLATE + .8, pic[`tap-${i}`], C.plate);
      });
    },
    drop(B, charge, pic) {
      B.block(cut(-182, -178, 92, 152, 10), PLATE, 190, { top: C.dark, edge: C.rimIn, side: C.steel, bevel: 6 });
      B.quad([-172, -168, 190.6], [82, -168, 190.6], [82, 142, 190.6], [-172, 142, 190.6], [[24, 36, 52], [24, 36, 52], [44, 62, 84], [44, 62, 84]]);
      B.block(cut(-64, 122, -50, 152, 2), 190, 206, { top: C.brass, edge: C.brassHi, bevel: 3 }); B.block(cut(-30, 122, -16, 152, 2), 190, 206, { top: C.brass, edge: C.brassHi, bevel: 3 });
      for (const x of [-170, -104, -40, 24, 88]) B.block(cut(x - 5, -170, x + 5, -78, 1), 190, 208, { top: C.rib, edge: C.edge, bevel: 3 });
      CUPX.forEach((x, i) => { B.quad([x - 27, -168, 191.4], [x + 27, -168, 191.4], [x + 27, -96, 191.4], [x - 27, -96, 191.4], "#14202e"); B.label(x - 25, -166, x + 25, -126, 192, pic[`cup-${charge.cups[i]}`], "#14202e"); });
      GATES.forEach(([x, y], i) => { B.lathe(x, y, [[9, 190], [8, 212, C.brassHi], [0, 213, C.brass]], 12, { shine: .6 }); B.part(`gate-${i}`, [x, y, 0], () => { B.block(cut(x - 31, y - 6, x + 31, y + 6, 4), 192, 207, { top: C.key, edge: "#f4e6c4", side: C.keySide, bevel: 3 }); }); });
      B.part("ball", [0, 0, 0], () => B.ball(0, 0, 203, 12, "#c9d2da", 14, { shine: .5 }));
    },
    tumbler(B, charge, pic) {
      B.lathe(-48, 22, [[134, PLATE], [130, 188, C.edge], [112, 190, C.rimIn]], 40);
      B.part("dial", [-48, 22, 0], () => { B.lathe(-48, 22, [[114, 186], [112, 202, "#50586a"], [70, 206, C.dark], [54, 208, C.dark], [50, 232, C.steel], [42, 238, C.edge], [0, 239, C.steel]], 36, { shine: .8 }); B.disc(-48, 22, 208.6, 111, pic.dial, 48); B.block(cut(-53, 28, -43, 60, 3), 238, 243, { top: C.red, edge: "#ee8a76", bevel: 2 }); });
      B.block([[-60, 164], [-48, 142], [-36, 164]], PLATE, 214, { top: "#ecd000", edge: "#fff09a", side: "#8c7c00", bevel: 3 });
      [62, 26, -10].forEach((y, i) => { B.lathe(142, y, [[17, PLATE], [15, 186, C.dark], [12, 186, C.dark]], 12); B.part(`stop-${i}`, [0, 0, 0], () => B.lathe(142, y, [[12, 186], [10, 194, "#ffffff"], [0, 197, "#ffffff"]], 12, { shine: .5 })); });
    },
    flags(B, charge, pic) {
      ARMX.forEach((x, i) => {
        B.label(x - 14, -96, x + 66, 104, PLATE + .8, pic.levels, C.plate);
        B.block(cut(x - 7, -100, x + 7, 118, 3), PLATE, 192, { top: "#59657a", edge: C.rimIn, bevel: 3 });
        B.part(`arm-${i}`, [x, 4, 0], () => { B.block([[x - 14, -6], [x + 24, -6], [x + 24, -17], [x + 68, -17], [x + 58, 4], [x + 68, 25], [x + 24, 25], [x + 24, 14], [x - 14, 14]], 194, 206, { top: i % 2 ? C.white : C.red, edge: i % 2 ? "#ffffff" : "#ee8a76", side: "#4a3a3a", bevel: 3.5 }); B.lathe(x, 4, [[11, 206], [9, 213, C.brass], [0, 214, C.brassHi]], 12, { shine: .5 }); });
      });
    },
    tape(B, charge, pic) {
      B.block(cut(-184, -84, 92, 146, 12), PLATE, 206, { top: "#66748a", edge: C.edge, side: C.steel, bevel: 7 });
      B.loft(cut(-166, -62, 74, 124, 6), [[0, 206.6], [12, 190, C.dark]]); B.quad([-154, -50, 207], [62, -50, 207], [62, 112, 207], [-154, 112, 207], "#101319");
      B.part("tape", [0, 0, 0], () => B.label(-154, -40, 62, 102, 207.8, pic.tape, "#ffffff"), { slide: true });
      for (const s of [-1, 1]) B.block(cut(-46 + s * 39 - 3, -50, -46 + s * 39 + 3, 112, 1), 207, 214, { top: "#ecd000", edge: "#fff09a", side: "#8c7c00", bevel: 1.5 });
      { const [x, y] = [142, 40]; B.lathe(x, y, [[44, PLATE], [44, 188, "#e9dfc4"], [18, 189, "#d8caa4"], [16, 200, C.steel], [0, 201, C.dark]], 24); B.part("reel", [x, y, 0], () => { for (let k = 0; k < 3; k++) { const a = k * 2.094; B.ball(x + 10 * Math.cos(a), y + 10 * Math.sin(a), 201, 4, C.edge, 8); } }); }
    },
  };

  return { W, H, D, FRONT, FACE: PLATE + LIFT, FLOOR: FLOOR + LIFT, BAY, BAYW, BAYH, SIDE, HANDS, KEYS, TAPX, ARMX, GATES, CUPX, C, rgb, mul, move, turn, build, ears, inset, cut };
})();
if (typeof module !== "undefined") module.exports = SHAPES;
