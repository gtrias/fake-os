"use strict";
/* The depot of Marrow Lane: rooms, light and a small software renderer.
   Metres; x to the east, y up, z to the north. Every surface is a parallelogram whose light is
   baked into its own texture, so a frame is only texture reads. No DOM in this file. */
(() => {
  const D = 40;                      /* texels per metre */
  const ROOMS = [                    /* x0, z0, x1, z1, height, wall, floor, ceiling */
    { id: "hall", x0: 0, z0: 0, x1: 14, z1: 11, h: 4.6, wall: "block", floor: "setts", top: "plate" },
    { id: "office", x0: 14.3, z0: 2, x1: 20.3, z1: 8, h: 3, wall: "plaster", floor: "boards", top: "plaster" },
    { id: "store", x0: -5.3, z0: 1.5, x1: -0.3, z1: 6.5, h: 2.8, wall: "block", floor: "concrete", top: "concrete" },
    { id: "passage", x0: 5.5, z0: 11.3, x1: 8.5, z1: 18, h: 3, wall: "panel", floor: "tread", top: "plate" },
    { id: "strongroom", x0: 3.5, z0: 18.3, x1: 10.5, z1: 24, h: 3.2, wall: "panel", floor: "concrete", top: "plate" },
  ];
  const WAYS = [                     /* openings between rooms, through the thickness of the wall */
    { x0: 14, z0: 4, x1: 14.3, z1: 5.3, h: 2.2 }, { x0: -0.3, z0: 3.3, x1: 0, z1: 4.6, h: 2.2 },
    { x0: 5.9, z0: 11, x1: 8.1, z1: 11.3, h: 2.6 }, { x0: 6.3, z0: 18, x1: 7.7, z1: 18.3, h: 2.2 },
  ];
  const DOOR = { x0: 6.3, y0: 0, z0: 18.08, x1: 7.7, y1: 2.2, z1: 18.22 };
  /* x0 y0 z0 x1 y1 z1 material; a face may carry a picture: { s: "name" } on n, s, e, w, t */
  const box = (x0, y0, z0, x1, y1, z1, mat, more = {}) => ({ x0, y0, z0, x1, y1, z1, mat, ...more });
  const BOXES = [
    ...[[3.6, 3.2], [9.8, 3.2], [3.6, 7.4]].map(([x, z]) => box(x, 0, z, x + .6, 4.6, z + .6, "rivets")),
    box(3.4, 0, 3, 4.4, .25, 4, "concrete"), box(9.6, 0, 3, 10.6, .25, 4, "concrete"), box(3.4, 0, 7.2, 4.4, .25, 8.2, "concrete"),
    box(0, 3.4, 5.3, 14, 3.75, 5.6, "rivets", { free: true }), box(0, 3.4, 1.6, 14, 3.75, 1.9, "rivets", { free: true }),
    box(10.9, .35, 6.6, 13.3, 3.05, 10.95, "tram", { s: "tramFront", w: "tramSide" }), box(11.1, 0, 6.8, 13.1, .35, 10.9, "dark"),
    box(.15, 0, 6.9, .75, .45, 8.9, "wood"),
    box(1.7, 0, 10.45, 2.6, 1.75, 11, "metal", { s: "kiosk" }),
    box(9.1, 1.15, 10.86, 9.9, 1.8, 11, "metal", { s: "panel", free: true }),
    box(0, .85, 9.6, .35, 1.85, 10.4, "metal", { e: "cash", free: true }),
    box(8.25, .3, 10.7, 8.85, 1.2, 11, "metal"),
    box(17.2, 0, 6.5, 19.5, .74, 7.4, "wood"), box(18.35, .74, 6.85, 18.95, 1.24, 7.3, "metal", { s: "desk" }),
    box(18.3, .74, 6.62, 19, .78, 6.8, "dark"),
    box(14.4, 0, 7.4, 15.6, 1.35, 7.95, "metal", { s: "drawers" }), box(19.7, 0, 2.1, 20.25, 2.1, 4.1, "wood", { w: "books" }),
    box(18, 0, 5.4, 18.5, .46, 5.9, "dark"), box(18, .46, 5.4, 18.5, .95, 5.46, "dark"),
    box(16, 1.1, 7.94, 17, 1.9, 8, "plaster", { s: "map", free: true }),
    box(-5.25, 0, 4.7, -4.65, 1.95, 6.2, "metal", { e: "lockers" }), box(-3.4, 0, 5.4, -2.3, .9, 6.4, "wood"), box(-2.2, 0, 5.6, -1.5, .6, 6.3, "wood"),
    box(-5.2, .8, 1.6, -3.2, .85, 2.1, "wood"), box(-5.2, 0, 1.6, -5.1, .8, 2.1, "metal"), box(-3.3, 0, 1.6, -3.2, .8, 2.1, "metal"),
    box(5.5, 2.55, 11.3, 5.75, 2.8, 18, "pipe", { free: true }), box(5.5, 2.2, 11.3, 5.65, 2.35, 18, "pipe", { free: true }), box(8.3, .2, 11.3, 8.5, .45, 18, "pipe", { free: true }),
    box(6.8, 2.75, 14.8, 7.2, 3, 15.2, "dark", { free: true, b: "arc" }),
    box(7.95, 1.2, 17.92, 8.2, 1.6, 18, "metal", { s: "keypad", free: true }),
    box(6.6, 0, 21.6, 7.4, 1, 22.4, "rivets"),
    box(3.55, 0, 19, 4.1, 2.2, 23.5, "metal", { e: "shelves" }), box(9.9, 0, 19, 10.45, 2.2, 23.5, "metal", { w: "shelves" }),
    box(6.1, 1.3, 23.92, 7.9, 2.3, 24, "plaster", { s: "sign", free: true }),
    box(5.6, 2.65, 10.93, 8.4, 3.05, 11, "dark", { s: "notice", free: true }),
  ];
  /* Things one can use. The box is what the white corners hold. */
  const THINGS = [
    { id: "kiosk", label: "News Post", box: [1.7, .75, 10.4, 2.6, 1.75, 10.5] },
    { id: "panel", label: "Watch Panel", box: [9.1, 1.15, 10.8, 9.9, 1.8, 10.9] },
    { id: "cash", label: "Fare Bank", box: [.3, .85, 9.6, .4, 1.85, 10.4] },
    { id: "desk", label: "Desk Terminal", box: [18.35, .74, 6.8, 18.95, 1.24, 6.9] },
    { id: "slate", label: "Slate", box: [17.45, .74, 6.6, 17.8, .78, 6.85], pic: "slate" },
    { id: "paper", label: "Newspaper", box: [.25, .45, 7.5, .65, .48, 8.1], pic: "paper" },
    { id: "book", label: "Handbook", box: [-2.05, .6, 5.75, -1.7, .66, 6.15], pic: "book" },
    { id: "capsule", label: "Implant Capsule", box: [-4.5, .85, 1.7, -4.3, 1.15, 1.9], pic: "capsule" },
    { id: "cell", label: "Cell", box: [-3.1, .9, 5.7, -2.9, 1, 5.9], pic: "cell" },
    { id: "mender", label: "Mender", box: [14.9, 1.35, 7.55, 15.25, 1.6, 7.8], pic: "mender" },
    { id: "locker", label: "Locker", box: [-4.65, .1, 5, -4.55, 1.85, 5.5] },
    { id: "keypad", label: "Keypad", box: [7.95, 1.2, 17.88, 8.2, 1.6, 17.95] },
    { id: "door", label: "Strongroom Door", box: [6.3, 0, 18, 7.7, 2.2, 18.08] },
    { id: "key", label: "Route Key", box: [6.86, 1, 21.9, 7.14, 1.3, 22.1], pic: "key", glow: true },
  ];
  const LIGHTS = [                   /* x y z, colour, reach */
    [2.2, 3.2, 2, [1.0, .92, .72], 7], [7, 3.9, 8.5, [.72, .8, .96], 8.5], [12.4, 3.2, 3, [1.05, .82, .5], 6.5], [2.1, 2.3, 9.7, [.35, .95, .8], 3.6],
    [9.5, 2.4, 10, [.55, .7, 1.05], 3], [17.4, 2.7, 5, [1.25, 1.02, .68], 6.5], [18.6, 1.4, 6.2, [.4, .8, .95], 2.4], [-2.8, 2.5, 4, [.95, .85, .66], 5.6],
    [7, 2.8, 13, [.8, .9, 1.02], 5], [7, 2.6, 17.3, [1.35, .36, .22], 3.4], [7, 2.9, 21, [.85, 1.02, .95], 6], [7, 1.7, 21.7, [1.3, 1.05, .4], 2.4],
  ];
  const AMBIENT = [.1, .105, .125];
  const CAMERA = { x: 7, y: 2.62, z: 17.72 };

  /* ---- where one can stand ---- */
  const within = (v, x, z) => x > v.x0 && x < v.x1 && z > v.z0 && z < v.z1;
  const FLOOR = [...ROOMS, ...WAYS.map((w) => (w.x1 - w.x0 < .4 ? { ...w, x0: w.x0 - .4, x1: w.x1 + .4 } : { ...w, z0: w.z0 - .4, z1: w.z1 + .4 }))];
  const SOLID = BOXES.filter((b) => !b.free && b.y0 < 1.5);
  function free(x, z, doorOpen, r = .28) {
    for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (!FLOOR.some((v) => within(v, x + dx, z + dz))) return false;
    if (SOLID.some((b) => x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1)) return false;
    return doorOpen || !(x + r > DOOR.x0 && x - r < DOOR.x1 && z + r > DOOR.z0 && z - r < DOOR.z1);
  }
  const roomAt = (x, z) => ROOMS.find((r) => within(r, x, z))?.id ?? null;
  /* clear line between two points, for light and for the camera */
  const AIR = [...ROOMS, ...WAYS];
  function clear(ax, ay, az, bx, by, bz, doorOpen = true) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, n = Math.max(4, Math.ceil(Math.hypot(dx, dy, dz) / .22));
    const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), z0 = Math.min(az, bz), z1 = Math.max(az, bz), near = [];
    for (const b of BOXES) if (b.x1 > x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < y1 && b.z1 > z0 && b.z0 < z1) near.push(b);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = ax + dx * t, y = ay + dy * t, z = az + dz * t;
      let air = false;
      for (const v of AIR) if (x >= v.x0 && x <= v.x1 && z >= v.z0 && z <= v.z1 && y <= v.h && y >= 0) { air = true; break; }
      if (!air) return false;
      if (!doorOpen && z > DOOR.z0 && z < DOOR.z1 && y < DOOR.y1) return false;
      for (const b of near) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return false;
    }
    return true;
  }

  /* ---- materials: two metres square, repeating ---- */
  const N = D * 2;
  function noise(seed) {
    let s = seed; const g = Float32Array.from({ length: 1024 }, () => (s = (s * 16807) % 2147483647) / 2147483647);
    return (x, y, cells) => {        /* smooth, repeats every N texels */
      const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      const at = (p, q) => g[(((p % cells) + cells) % cells * 37 + ((q % cells) + cells) % cells * 101 + cells) & 1023], f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b);
      return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - h) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * h;
    };
  }
  const n1 = noise(71), grain = (x, y) => n1(x, y, 5) * .34 + n1(x, y, 13) * .3 + n1(x, y, 40) * .36;
  const seams = (x, y, w, h, shift) => {   /* distance to the joint of a course, and the block's own number */
    const row = Math.floor(y / h), px = ((x + (row & 1) * shift) % N + N) % N, col = Math.floor(px / w);
    return [Math.min(px - col * w, y - row * h), (row * 7 + col * 13) % 11 / 11];
  };
  const paint = {
    block: (x, y) => { const [d, k] = seams(x, y, 40, 20, 20), g = grain(x, y) * .55 + .5 + k * .16; return d < 1 ? [40, 44, 56] : d < 2 ? [130 * g, 138 * g, 156 * g] : [104 * g, 112 * g, 132 * g]; },
    setts: (x, y) => { const [d, k] = seams(x, y, 20, 10, 10), g = grain(x, y) * .6 + .42 + k * .18; return d < 1 ? [36, 36, 40] : [98 * g, 98 * g, 104 * g]; },
    concrete: (x, y) => { const g = grain(x, y) * .7 + .5, e = x % 80 < 1 || y % 80 < 1 ? .5 : 1; return [106 * g * e, 104 * g * e, 98 * g * e]; },
    plaster: (x, y) => { const g = grain(x, y) * .35 + .75; return [138 * g, 124 * g, 98 * g]; },
    boards: (x, y) => { const d = x % 10, k = Math.floor(x / 10) * 5 % 7 / 7, g = n1(x * 5, y, 16) * .5 + .5 + k * .2; return d < 1 ? [30, 22, 14] : [124 * g, 84 * g, 50 * g]; },
    wood: (x, y) => { const d = y % 16, g = n1(x, y * 5, 14) * .5 + .6; return d < 1 ? [34, 24, 15] : [118 * g, 82 * g, 48 * g]; },
    plate: (x, y) => { const g = grain(x, y) * .4 + .6, e = x % 40 < 1 || y % 40 < 1 ? .45 : 1; return [72 * g * e, 76 * g * e, 84 * g * e]; },
    panel: (x, y) => { const g = grain(x, y) * .3 + .7, px = x % 40, py = y % 80, rib = px < 1 || px > 38 ? .45 : px < 3 ? 1.35 : 1, belt = py > 38 && py < 46; return belt ? [70 * g, 72 * g, 82 * g] : [92 * g * rib, 100 * g * rib, 118 * g * rib]; },
    rivets: (x, y) => { const g = grain(x, y) * .4 + .6, px = x % 20 - 10, py = y % 20 - 10, r = Math.hypot(px, py), e = y % 80 < 1 ? .4 : 1; const k = r < 1.6 ? 1.6 : r < 2.6 ? .6 : e; return [82 * g * k, 92 * g * k, 100 * g * k]; },
    tread: (x, y) => { const g = grain(x, y) * .3 + .65, u = (x + y) % 10, v = (x - y + N) % 10, k = u < 2 && Math.floor(v / 5) ? 1.5 : 1; return [82 * g * k, 86 * g * k, 94 * g * k]; },
    metal: (x, y) => { const g = grain(x, y) * .2 + .8; return [96 * g, 100 * g, 104 * g]; },
    dark: (x, y) => { const g = grain(x, y) * .4 + .6; return [44 * g, 46 * g, 50 * g]; },
    pipe: (x, y) => { const g = grain(x, y) * .3 + .7, k = 1 - Math.abs(y % 10 - 5) / 9; return [140 * g * k, 96 * g * k, 60 * g * k]; },
    tram: (x, y) => { const g = grain(x, y) * .15 + .85; return [150 * g, 44 * g, 38 * g]; },
    brass: (x, y) => { const g = grain(x, y) * .3 + .8; return [226 * g, 178 * g, 66 * g]; },
  };
  const sheets = {};
  const sheet = (name) => sheets[name] ||= (() => { const a = new Float32Array(N * N * 3), f = paint[name]; for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++) for (const c of f(x, y)) a[i++] = c; return a; })();

  /* ---- surfaces ---- */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  /* p is the upper left corner as one looks at it, u goes right and v goes down */
  function surface(p, u, v, mat, more = {}) { return { p, u, v, w: len(u), h: len(v), mat, ...more }; }
  function sides(b, tag) {
    const { x0, y0, z0, x1, y1, z1, mat } = b, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, out = [];
    const add = (k, p, u, v) => out.push(surface(p, u, v, mat, { pic: b[k], glow: b.glow, tag, face: k }));
    add("s", [x0, y1, z0], [dx, 0, 0], [0, -dy, 0]); add("n", [x1, y1, z1], [-dx, 0, 0], [0, -dy, 0]);
    add("w", [x0, y1, z1], [0, 0, -dz], [0, -dy, 0]); add("e", [x1, y1, z0], [0, 0, dz], [0, -dy, 0]);
    add("t", [x0, y1, z1], [dx, 0, 0], [0, 0, -dz]); if (y0 > .3) add("b", [x0, y0, z0], [dx, 0, 0], [0, 0, dz]);
    return out;
  }
  function shell() {
    const out = [];
    const strip = (r, side) => {     /* one wall of a room, less its openings */
      const along = side === "n" || side === "s", at = { n: r.z1, s: r.z0, e: r.x1, w: r.x0 }[side], from = along ? r.x0 : r.z0, to = along ? r.x1 : r.z1;
      const holes = WAYS.filter((w) => (along ? [w.z0, w.z1] : [w.x0, w.x1]).some((k) => Math.abs(k - at) < .01) && (along ? w.x0 > r.x0 - .01 && w.x1 < r.x1 + .01 : w.z0 > r.z0 - .01 && w.z1 < r.z1 + .01)).map((w) => (along ? [w.x0, w.x1, w.h] : [w.z0, w.z1, w.h]));
      const put = (a, b, y0, y1) => {
        if (b - a < .01 || y1 - y0 < .01) return; const k = b - a, v = [0, y0 - y1, 0], shift = { phase: [a, y1] };
        out.push(side === "n" ? surface([a, y1, at], [k, 0, 0], v, r.wall, shift) : side === "s" ? surface([b, y1, at], [-k, 0, 0], v, r.wall, shift) : side === "e" ? surface([at, y1, b], [0, 0, -k], v, r.wall, shift) : surface([at, y1, a], [0, 0, k], v, r.wall, shift));
      };
      let a = from; for (const [h0, h1, h] of holes) { put(a, h0, 0, r.h); put(h0, h1, h, r.h); a = h1; } put(a, to, 0, r.h);
    };
    for (const r of ROOMS) {
      for (const s of "nsew") strip(r, s);
      const w = r.x1 - r.x0, d = r.z1 - r.z0;
      out.push(surface([r.x0, 0, r.z1], [w, 0, 0], [0, 0, -d], r.floor), surface([r.x0, r.h, r.z0], [w, 0, 0], [0, 0, d], r.top));
    }
    for (const w of WAYS) {
      const dx = w.x1 - w.x0, dz = w.z1 - w.z0;
      out.push(surface([w.x0, 0, w.z1], [dx, 0, 0], [0, 0, -dz], "tread"), surface([w.x0, w.h, w.z0], [dx, 0, 0], [0, 0, dz], "rivets"));
      if (dx > dz) out.push(surface([w.x0, w.h, w.z0], [0, 0, dz], [0, -w.h, 0], "rivets"), surface([w.x1, w.h, w.z1], [0, 0, -dz], [0, -w.h, 0], "rivets"));
      else out.push(surface([w.x0, w.h, w.z1], [dx, 0, 0], [0, -w.h, 0], "rivets"), surface([w.x1, w.h, w.z0], [-dx, 0, 0], [0, -w.h, 0], "rivets"));
    }
    return out;
  }
  function lit(x, y, z, n) {
    let r = AMBIENT[0], g = AMBIENT[1], b = AMBIENT[2];
    for (const [lx, ly, lz, c, reach] of LIGHTS) {
      const dx = lx - x, dy = ly - y, dz = lz - z, d = Math.hypot(dx, dy, dz); if (d > reach) continue;
      const facing = (dx * n[0] + dy * n[1] + dz * n[2]) / d; if (facing <= 0) continue;
      if (!clear(x + n[0] * .06, y + n[1] * .06, z + n[2] * .06, lx, ly, lz)) continue;
      const k = 1.12 * (1 - d / reach) ** 1.4 * (.25 + .75 * facing); r += c[0] * k; g += c[1] * k; b += c[2] * k;
    }
    return [r, g, b];
  }
  function bake(s, picture) {
    const pic = s.pic && picture ? picture(s.pic) : null;
    const w = s.tw = Math.max(2, Math.round(pic ? pic.width : s.w * D)), h = s.th = Math.max(2, Math.round(pic ? pic.height : s.h * D)), out = s.tex = new Uint32Array(w * h);
    const c = cross(s.u, s.v), l = len(c), n = s.n = c.map((k) => k / l);     /* towards whoever looks at it */
    const base = pic ? null : sheet(s.mat), [ph, pv] = s.phase ? [Math.round(s.phase[0] * D), Math.round(-s.phase[1] * D)] : [Math.round((s.p[0] + s.p[2]) * D), 0];
    const nu = Math.max(1, Math.ceil(s.w / .45)), nv = Math.max(1, Math.ceil(s.h / .45)), lum = new Float32Array((nu + 1) * (nv + 1) * 3);
    if (!s.glow) for (let j = 0, i = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) {
      const a = Math.min(.985, Math.max(.015, k / nu)), b = Math.min(.985, Math.max(.015, j / nv));
      for (const q of lit(s.p[0] + s.u[0] * a + s.v[0] * b, s.p[1] + s.u[1] * a + s.v[1] * b, s.p[2] + s.u[2] * a + s.v[2] * b, n)) lum[i++] = q;
    }
    for (let y = 0, i = 0; y < h; y++) {
      const fy = y / h * nv, j = Math.floor(fy), b = fy - j, ty = (((y + pv) % N) + N) % N;
      for (let x = 0; x < w; x++, i++) {
        const fx = x / w * nu, k = Math.floor(fx), a = fx - k, q = (j * (nu + 1) + k) * 3, q2 = q + (nu + 1) * 3;
        let c0, c1, c2, own = 0;
        if (pic) { const o = i * 4; c0 = pic.data[o]; c1 = pic.data[o + 1]; c2 = pic.data[o + 2]; own = 1 - pic.data[o + 3] / 255; }     /* less than opaque: shines by itself */
        else { const o = (ty * N + (((x + ph) % N) + N) % N) * 3; c0 = base[o]; c1 = base[o + 1]; c2 = base[o + 2]; }
        const mix = (m) => (s.glow ? 1 : Math.max(own * 2, (lum[q + m] * (1 - a) + lum[q + 3 + m] * a) * (1 - b) + (lum[q2 + m] * (1 - a) + lum[q2 + 3 + m] * a) * b));
        const r = Math.min(255, c0 * mix(0)), g = Math.min(255, c1 * mix(1)), v = Math.min(255, c2 * mix(2));
        out[i] = 0xff000000 | (v << 16) | (g << 8) | r;
      }
    }
    s.half = halve(out, w, h); s.quarter = halve(s.half.tex, s.half.w, s.half.h);
    return s;
  }
  /* the same picture at half the size, for what is far or seen at a slant */
  function halve(tex, w, h) {
    const W2 = Math.max(1, w >> 1), H2 = Math.max(1, h >> 1), out = new Uint32Array(W2 * H2);
    for (let y = 0, i = 0; y < H2; y++) for (let x = 0; x < W2; x++, i++) {
      const a = Math.min(h - 1, y * 2) * w + Math.min(w - 1, x * 2), b = w > 1 ? 1 : 0, c = h > 1 ? w : 0, p = tex[a], q = tex[a + b], r = tex[a + c], s = tex[a + b + c];
      out[i] = 0xff000000 | (((p & 0xff00ff) + (q & 0xff00ff) + (r & 0xff00ff) + (s & 0xff00ff) >>> 2) & 0xff00ff) | (((p & 0xff00) + (q & 0xff00) + (r & 0xff00) + (s & 0xff00) >>> 2) & 0xff00);
    }
    return { tex: out, w: W2, h: H2 };
  }

  function build(picture) {
    const all = shell(); for (const b of BOXES) all.push(...sides(b));
    for (const t of THINGS) if (t.pic) { const [x0, y0, z0, x1, y1, z1] = t.box; all.push(...sides({ x0, y0, z0, x1, y1, z1, mat: t.id === "key" ? "brass" : "metal", t: t.pic, s: t.pic, glow: t.glow }, t.id)); }
    all.push(...sides({ ...DOOR, mat: "metal", s: "door", n: "door" }, "door"));
    const lens = 0.17, head = sides({ x0: -.11, y0: -.1, z0: -lens, x1: .11, y1: .1, z1: lens + .1, mat: "metal", s: "eye" }, "camera").map((s) => ({ ...s, home: [s.p, s.u, s.v] }));
    for (const s of head) { s.p = [s.p[0] + CAMERA.x, s.p[1] + CAMERA.y, s.p[2] + CAMERA.z]; }
    all.push(...head, ...sides(box(CAMERA.x - .04, CAMERA.y + .1, CAMERA.z + .05, CAMERA.x + .04, 3, CAMERA.z + .13, "dark")));
    for (const s of all) { bake(s, picture); s.reach = Math.hypot(s.w, s.h) / 2; }
    return { all, head };
  }

  /* ---- a frame ---- */
  const mix = (p, q, f) => { const g = 256 - f; return ((p & 0xff00ff) * g + (q & 0xff00ff) * f >>> 8 & 0xff00ff) | ((p >>> 8 & 0xff) * g + (q >>> 8 & 0xff) * f & 0xff00); };
  function target(width, height, buffer) { return { width, height, px: buffer || new Uint32Array(width * height), z: new Float32Array(width * height), f: 0 }; }
  function view(e) {                 /* e: x y z yaw pitch */
    const cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), cp = Math.cos(e.pitch || 0), sp = Math.sin(e.pitch || 0);
    return { F: [sy * cp, sp, cy * cp], R: [cy, 0, -sy], U: [-sy * sp, cp, -cy * sp] };
  }
  const poly = Array.from({ length: 6 }, () => new Float64Array(3)), cam = Array.from({ length: 4 }, () => new Float64Array(3));
  function draw(t, e, model, state = {}) {
    const { width: W, height: H, px, z: zb } = t, { F, R, U } = view(e), f = t.f = (state.zoom || 1) * Math.max(W, H * 4 / 3) / 2 / Math.tan(37.5 * Math.PI / 180), cx = W / 2, cy = H / 2;
    px.fill(0xff000000); zb.fill(0);
    if (state.camera !== undefined) {
      const c = Math.cos(state.camera), s = Math.sin(state.camera), turn = (a) => [a[0] * c + a[2] * s, a[1], -a[0] * s + a[2] * c];
      for (const q of model.head) { const p = turn(q.home[0]); q.p = [p[0] + CAMERA.x, p[1] + CAMERA.y, p[2] + CAMERA.z]; q.u = turn(q.home[1]); q.v = turn(q.home[2]); }
    }
    const lift = (state.door || 0) * 2.15, gone = state.gone, list = [];
    for (const s of model.all) {
      if (s.tag && gone && gone.has(s.tag)) continue;
      const y = s.tag === "door" ? s.p[1] + lift : s.p[1];
      const o = [s.p[0] - e.x, y - e.y, s.p[2] - e.z], n = cross(s.u, s.v); if (o[0] * n[0] + o[1] * n[1] + o[2] * n[2] >= 0) continue;
      const mx = o[0] + (s.u[0] + s.v[0]) / 2, my = o[1] + (s.u[1] + s.v[1]) / 2, mz = o[2] + (s.u[2] + s.v[2]) / 2; if (mx * F[0] + my * F[1] + mz * F[2] < -s.reach) continue;
      list.push([Math.hypot(mx, my, mz) - s.reach, s, o]);
    }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, s, o] of list) {
      for (let i = 0; i < 4; i++) {
        const a = i === 1 || i === 2 ? 1 : 0, b = i > 1 ? 1 : 0, x = o[0] + s.u[0] * a + s.v[0] * b, y = o[1] + s.u[1] * a + s.v[1] * b, z = o[2] + s.u[2] * a + s.v[2] * b, c = cam[i];
        c[0] = x * R[0] + y * R[1] + z * R[2]; c[1] = x * U[0] + y * U[1] + z * U[2]; c[2] = x * F[0] + y * F[1] + z * F[2];
      }
      let m = 0; const near = .04;
      for (let i = 0; i < 4; i++) {
        const a = cam[i], b = cam[(i + 1) & 3];
        if (a[2] > near) { poly[m][0] = cx + f * a[0] / a[2]; poly[m++][1] = cy - f * a[1] / a[2]; }
        if ((a[2] > near) !== (b[2] > near)) { const k = (near - a[2]) / (b[2] - a[2]); poly[m][0] = cx + f * (a[0] + (b[0] - a[0]) * k) / near; poly[m++][1] = cy - f * (a[1] + (b[1] - a[1]) * k) / near; }
      }
      if (m < 3) continue;
      let top = Infinity, low = -Infinity; for (let i = 0; i < m; i++) { top = Math.min(top, poly[i][1]); low = Math.max(low, poly[i][1]); }
      const y0 = Math.max(0, Math.ceil(top - .5)), y1 = Math.min(H - 1, Math.ceil(low - .5) - 1); if (y0 > y1) continue;
      const nn = cross(s.u, s.v), va = cross(s.v, o), vb = cross(o, s.u), k = o[0] * nn[0] + o[1] * nn[1] + o[2] * nn[2]; if (Math.abs(k) < 1e-9) continue;
      const along = (v) => [(v[0] * R[0] + v[1] * R[1] + v[2] * R[2]) / f, -(v[0] * U[0] + v[1] * U[1] + v[2] * U[2]) / f, v[0] * F[0] + v[1] * F[1] + v[2] * F[2]];
      const gn = along(nn), ga = along(va), gb = along(vb), dz = gn[0] / k, fine = Math.sqrt(s.tw / s.w * len(nn) / (f * Math.abs(k)) / 1.3), rough = fine / Math.SQRT2;
      const { half, quarter } = s;
      for (let y = y0; y <= y1; y++) {
        const yy = y + .5; let xa = Infinity, xb = -Infinity;
        for (let i = 0; i < m; i++) { const a = poly[i], b = poly[i + 1 === m ? 0 : i + 1]; if ((a[1] <= yy) === (b[1] <= yy)) continue; const x = a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); if (x < xa) xa = x; if (x > xb) xb = x; }
        let x = Math.max(0, Math.ceil(xa - .5)); const end = Math.min(W - 1, Math.ceil(xb - .5) - 1); if (x > end) continue;
        const qx = x + .5 - cx, qy = yy - cy; let dn = gn[0] * qx + gn[1] * qy + gn[2], da = ga[0] * qx + ga[1] * qy + ga[2], db = gb[0] * qx + gb[1] * qy + gb[2], iz = dn / k;
        for (let i = y * W + x; x <= end; x++, i++, dn += gn[0], da += ga[0], db += gb[0], iz += dz) {
          if (iz <= zb[i]) continue;
          zb[i] = iz; const q = 1 / dn, odd = (x ^ y) & 1; let tex = s.tex, tw = s.tw, th = s.th;
          if (iz < fine) { const far = iz < rough ? quarter : half; tex = far.tex; tw = far.w; th = far.h; }   /* by the size of a texel on the screen */
                             /* a dither in place of smoothing */
          if (s.pic) {                 /* letters and small drawings are smoothed */
            const u = Math.max(0, Math.min(tw - 1.001, da * q * tw - .5)), v = Math.max(0, Math.min(th - 1.001, db * q * th - .5)), a = u | 0, b = v | 0, fu = (u - a) * 256 | 0, fv = (v - b) * 256 | 0, o = b * tw + a;
            px[i] = 0xff000000 | mix(mix(tex[o], tex[o + 1], fu), mix(tex[o + tw], tex[o + tw + 1], fu), fv); continue;
          }
          const d = tex === s.tex ? .25 : 0; let a = da * q * tw + (odd ? d : -d) | 0, b = db * q * th + (y & 1 ? d : -d) | 0;
          if (a < 0) a = 0; else if (a >= tw) a = tw - 1; if (b < 0) b = 0; else if (b >= th) b = th - 1;
          px[i] = tex[b * tw + a];
        }
      }
    }
    if (state.lamp) glow(t, cx, cy);
  }
  /* The lamp implant: what is near and in the middle gets brighter. */
  function glow({ width: W, height: H, px, z }, cx, cy) {
    const r2 = 1 / (H * H * .3);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const d = ((x - cx) ** 2 + (y - cy) ** 2) * r2; if (d >= 1) continue;
      const k = 1 + 2.3 * (1 - d) * Math.min(1, z[i] * 2.4), c = px[i];
      const r = Math.min(255, (c & 255) * k + 2), g = Math.min(255, (c >> 8 & 255) * k + 2), b = Math.min(255, (c >> 16 & 255) * k * .92);
      px[i] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  }
  /* where a box falls on the picture, or null when any of it is behind */
  function bounds(e, b, W, H, f) {
    const { F, R, U } = view(e); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      const x = b[i & 1 ? 3 : 0] - e.x, y = b[i & 2 ? 4 : 1] - e.y, z = b[i & 4 ? 5 : 2] - e.z, d = x * F[0] + y * F[1] + z * F[2]; if (d < .1) return null;
      const sx = W / 2 + f * (x * R[0] + y * R[1] + z * R[2]) / d, sy = H / 2 - f * (x * U[0] + y * U[1] + z * U[2]) / d;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    return { x0, y0, x1, y1 };
  }
  const api = { ROOMS, WAYS, BOXES, THINGS, LIGHTS, CAMERA, DOOR, free, clear, roomAt, build, target, draw, bounds, view };
  if (typeof module !== "undefined") module.exports = api; else window.WORLD = api;
})();
