"use strict";
/* The city under the glider. Noctera is the tribute's own: its shores, canal,
   districts and streets are drawn here and follow no real plan. What does come
   from the film frame, after correcting its perspective, is the scale: the size
   of the blocks, how many there are, how thick the lines are and where the
   camera stands. Metres; x to the right, y up, z away from the start. */
(function (root) {
  const RAD = Math.PI / 180;

  /* ---- shores ---- */
  const ISLAND = [
    [-20, 1075], [55, 1092], [88, 1180], [104, 1290], [118, 1430], [150, 1590], [238, 1742], [340, 1868], [452, 1948],
    [548, 2030], [560, 2110], [500, 2180], [428, 2200], [446, 2300], [372, 2470], [250, 2650], [214, 2880], [262, 3140],
    [226, 3500], [60, 3860], [-300, 3930], [-560, 3840], [-722, 3500], [-790, 3100], [-836, 2760], [-800, 2470],
    [-742, 2262], [-650, 2070], [-500, 1812], [-352, 1570], [-236, 1350], [-160, 1196], [-96, 1100],
  ];
  /* A canal cuts the island; nothing stands on it. */
  const canal = (x, z) => Math.abs(z - 1985 - x * 0.16) < 17;
  const EAST_BANK = [
    [560, 700], [522, 880], [470, 1062], [430, 1240], [398, 1396], [372, 1486], [330, 1520], [322, 1590], [372, 1640],
    [410, 1700], [486, 1752], [556, 1862], [640, 1930], [742, 1968], [900, 1990], [1400, 2060],
  ];
  const FAR_BANK = [
    [1400, 2250], [900, 2150], [760, 2190], [676, 2280], [602, 2390], [566, 2520], [520, 2690], [420, 2762], [330, 2830],
    [318, 2980], [352, 3090], [520, 3150], [640, 3170], [700, 3290], [676, 3420],
  ];
  const HARBOUR = [ // two breakwaters west of the point
    [[-96, 1100], [-190, 1108], [-300, 1200], [-372, 1330]], [[-404, 1392], [-452, 1490], [-430, 1560], [-352, 1570]],
  ];

  /* ---- districts: letter, turn of the streets, block, lots, heights ---- */
  const DISTRICTS = {
    E: { turn: 8, wild: 26, block: [64, 62], lots: [2, 1], street: 14, tall: [34, 104], skip: 0.2, size: [0.62, 0.92] },
    F: { turn: -15, wild: 0, block: [62, 66], lots: [2, 3], street: 9, tall: [9, 32], skip: 0.09, size: [0.42, 0.95] },
    G: { turn: 10, wild: 0, block: [60, 66], lots: [2, 3], street: 9, tall: [8, 36], skip: 0.1, size: [0.4, 0.95] },
    H: { turn: 7, wild: 0, block: [66, 70], lots: [2, 3], street: 11, tall: [8, 28], skip: 0.16, size: [0.42, 0.95] },
    K: { turn: 0, wild: 0, block: [74, 78], lots: [2, 2], street: 16, tall: [16, 74], skip: 0.2, size: [0.6, 0.92] },
  };

  /* ---- roofs the glider can be sent to ---- */
  const ROOFS = [
    { name: "North star", x: -186, z: 1530, w: 42, d: 46, h: 164, turn: 0,
      start: { x: 0, y: 535, z: 0, yaw: 0, pitch: -17, speed: 36 } },
    { name: "Long street", x: -330, z: 3560, w: 54, d: 50, h: 92, turn: 0,
      start: { x: -314, y: 262, z: 2650, yaw: 0, pitch: -19, speed: 32 } },
  ];
  const AVENUE = { x: -330, half: 34, from: 2690, to: 3600 }; // towers on both sides

  function inside(shape, x, z) {
    let is = false;
    for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
      const [ax, az] = shape[i], [bx, bz] = shape[j];
      if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is;
    }
    return is;
  }
  /* cut the corners of a line, so that it runs round */
  function soften(pts, times = 2) {
    for (let n = 0; n < times; n++) pts = [pts[0], ...pts.slice(1).flatMap((b, i) => { const a = pts[i], m = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; return [m(0.25), m(0.75)]; }), pts[pts.length - 1]];
    return pts;
  }
  function toShore(x, z) {
    let best = Infinity;
    ISLAND.forEach(([ax, az], i) => {
      const [bx, bz] = ISLAND[(i + 1) % ISLAND.length], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    });
    return best;
  }
  function part(x, z) { // cheap: which side of the borders
    if (z < 1470) return x < -150 && z > 1330 ? "F" : "E";
    if (z > 2560) return "K";
    if (z < 1985 + x * 0.16) return x < -120 - (z - 1470) * 0.35 ? "F" : "G";
    return x < -190 ? "H" : "G";
  }
  const within = (id, x, z) => x > -840 && x < 564 && z > 1070 && z < 3935 && part(x, z) === id && !canal(x, z) && inside(ISLAND, x, z);

  /* ---- buildings: { x, z, w, d, h, base, turn, face } ----
     face: 0 squares, 1 bars, 2 stripes, 3 tall windows, 4 broken bars, 8 roof to land on */
  function buildings() {
    let seed = 41;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const list = [];
    const add = (x, z, w, d, h, turn, face, base = 0) => list.push({ x, z, w, d, h, base, turn, face });
    ROOFS.forEach((r) => add(r.x, r.z, r.w, r.d, r.h, r.turn, 8));
    /* own silhouette beside the first roof: a stepped needle, taller than its neighbours */
    add(-176, 1240, 26, 26, 132, 14, 2); add(-176, 1240, 17, 17, 162, 14, 2, 132);
    /* the long street, as high as the close views of the film */
    for (const side of [-1, 1]) for (let z = AVENUE.from + 30, i = 0; z < AVENUE.to - 60; i++) {
      const d = 46 + rnd() * 34, w = 40 + rnd() * 16, h = 118 + rnd() * 128, face = Math.floor(rnd() * 5);
      add(AVENUE.x + side * (AVENUE.half + w / 2), z + d / 2, w, d, h, 0, face);
      if (i % 3 === 1) add(AVENUE.x + side * (AVENUE.half + w / 2), z + d / 2, w * 0.6, d * 0.6, h + 16, 0, 2, h);
      z += d + 9 + rnd() * 10;
    }
    add(AVENUE.x, 3700, 104, 40, 214, 0, 2); add(AVENUE.x, 3700, 74, 30, 232, 0, 2, 214);

    for (const [id, D] of Object.entries(DISTRICTS)) {
      const a = D.turn * RAD, c = Math.cos(a), s = Math.sin(a);
      const pw = D.block[0] + D.street, pd = D.block[1] + D.street;
      for (let j = -12; j < 62; j++) for (let i = -28; i < 28; i++) {
        const mx = i * pw * c + j * pd * s, mz = 1000 + j * pd * c - i * pw * s;
        if (mx < -920 || mx > 640 || mz < 1000 || mz > 4000) continue;
        const bent = D.turn + (D.wild ? (rnd() - 0.5) * 2 * D.wild : 0);
        for (let q = 0; q < D.lots[1]; q++) for (let p = 0; p < D.lots[0]; p++) {
          const [k1, k2, k3, k4, k5, k6, k7, k8] = Array.from({ length: 8 }, rnd);
          const lw = D.block[0] / D.lots[0], ld = D.block[1] / D.lots[1];
          const u = i * pw + (p + 0.5) * lw - D.block[0] / 2 + (k7 - 0.5) * lw * 0.34, v = j * pd + (q + 0.5) * ld - D.block[1] / 2 + (k8 - 0.5) * ld * 0.3;
          const own = bent + (D.wild || id === "K" ? 0 : (k6 - 0.5) * (k1 > 0.8 ? 40 : 9)); // models set by hand are never square
          const x = u * c + v * s, z = 1000 + v * c - u * s;
          if (k1 < D.skip || !within(id, x, z)) continue;
          const w = lw * (D.size[0] + k2 * (D.size[1] - D.size[0])), d = ld * (D.size[0] + k3 * (D.size[1] - D.size[0])) * (D.lots[1] === 1 ? 0.6 : 1);
          const shore = toShore(x, z);
          if (shore < 12 + Math.max(w, d) / 2) continue;
          let h = D.tall[0] + (D.tall[1] - D.tall[0]) * k4 * k4;
          if (id === "E") h = D.tall[0] + (D.tall[1] - D.tall[0]) * k4;
          if (id === "G" && x > 60 && shore < 80 && k5 < 0.42) h = 34 + k4 * 44; // tall row on the east shore
          const near = (r, gap) => Math.abs(x - r.x) < gap + w / 2 && Math.abs(z - r.z) < gap + d / 2;
          if (ROOFS.some((r) => near(r, r.w / 2 + 16)) || near({ x: -176, z: 1240 }, 24)) continue;
          if (id === "K" && Math.abs(x - AVENUE.x) < AVENUE.half + 66 && z < 3760) continue;
          add(x, z, w, d, h, own, Math.floor(k5 * 5));
          if (h > 58 && k6 < 0.3 && id !== "G") add(x, z, w * 0.55, d * 0.55, h + 9, own, 2, h);
        }
      }
    }
    return list;
  }

  /* ---- lines on the ground: { pts, w: width, far: visible up to } ---- */
  function groundLines() {
    const lines = [], line = (w, far, ...pts) => lines.push({ pts, w, far });
    const along = (shape, from, to, every, visit) => { // walk a shore and stop every so often
      let left = 0;
      for (let i = from; i < to; i++) {
        const [ax, az] = shape[i], [bx, bz] = shape[i + 1], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
        for (; left < len; left += every) visit(ax + dx * left, az + dz * left, dx, dz);
        left -= len;
      }
    };
    const round = [...soften([...ISLAND.slice(29), ...ISLAND.slice(0, 5)], 3), ...ISLAND.slice(5)];
    line(7, 5200, ...round.slice(0, -13)); line(4, 4400, ...ISLAND.slice(16, 25)); line(4.4, 5200, ...ISLAND.slice(24, 30));
    /* the quay road, a second line inside the shore */
    line(3, 3000, ...soften([[-60, 1112], [30, 1128], [58, 1200], [72, 1300], [88, 1440], [122, 1604], [214, 1764], [318, 1892], [430, 1972], [512, 2046], [520, 2098], [470, 2150]]));
    HARBOUR.forEach((h) => line(6.5, 5200, ...soften(h)));
    /* piers: thick and even to the east, long, thin and uneven to the west */
    let n = 0;
    along(ISLAND, 3, 9, 23, (x, z, dx, dz) => { n++; const L = [44, 36, 47, 40, 45][n % 5]; line(n % 4 ? 5 : 2.4, 3400, [x, z], [x + dz * L, z - dx * L]); });
    n = 0;
    along(ISLAND, 25, 29, 17, (x, z, dx, dz) => { n++; const L = [74, 78, 52, 80, 70][n % 5]; line(n % 3 ? 2.4 : 3.4, 3600, [x, z], [x + dz * L, z - dx * L]); });
    line(3.4, 3600, [-742, 2262], [-816, 2230], [-700, 2030], [-650, 2070]);
    /* canal */
    for (const off of [-17, 17]) line(2.6, 2600, [-590, 1985 - 590 * 0.16 + off], [400, 1985 + 400 * 0.16 + off]);
    /* the bank to the east: shore, docks and a wide net of squares */
    line(6, 5200, ...EAST_BANK); line(4.4, 5600, ...FAR_BANK);
    along(EAST_BANK, 1, 4, 64, (x, z, dx, dz) => {
      const p = (a, b) => [x + dx * a - dz * b, z + dz * a + dx * b];
      line(5, 5200, p(0, 0), p(0, 62), p(34, 62), p(34, 0));
    });
    along(EAST_BANK, 8, 11, 24, (x, z, dx, dz) => line(3.4, 4200, [x, z], [x - dz * 34, z + dx * 34]));
    const t = -14 * RAD, turn = (u, v) => [430 + u * Math.cos(t) + v * Math.sin(t), 1300 - u * Math.sin(t) + v * Math.cos(t)];
    const onLand = (x, z) => inside([...EAST_BANK, [1400, 700]], x, z);
    const clipped = (w, far, a, b, ok) => { // the part of a line that lies on land
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); let from = null, last = null;
      for (let i = 0; i <= steps; i++) {
        const p = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps], is = ok(...p);
        if (is && !from) from = p;
        if (from && (!is || i === steps)) { if (last && last !== from) line(w, far, from, last); from = null; }
        last = p;
      }
    };
    for (let u = -240; u <= 960; u += 120) clipped(3.4, 4600, turn(u, -700), turn(u, 900), onLand);
    for (let v = -600; v <= 900; v += 118) clipped(2.4, 4600, turn(-300, v), turn(1000, v), onLand);
    /* two bridges, and thin parallels on the far bank with a long straight dyke */
    line(1.7, 4600, [146, 1572], [330, 1552]); line(1.7, 4600, [236, 1740], [412, 1702]); line(1.4, 4600, [520, 2160], [700, 2256]);
    const onFar = (x, z) => inside([...FAR_BANK, [900, 4200], [1400, 4200]], x, z);
    for (let u = 0; u < 6; u++) clipped(2, 5200, [1230 - u * 118, 2050], [690 - u * 118 + 60, 4000], onFar);
    line(7, 7000, [1210, 2150], [930, 2830], [560, 4300]);
    line(4, 6000, [-900, 3450], [-960, 3050], [-930, 2820], [-990, 2560]);
    /* kerbs, only from close */
    for (const [id, D] of Object.entries(DISTRICTS)) {
      const a = D.turn * RAD, c = Math.cos(a), s = Math.sin(a), pw = D.block[0] + D.street, pd = D.block[1] + D.street;
      for (let j = -12; j < 62; j++) for (let i = -28; i < 28; i++) {
        const at = (u, v) => [u * c + v * s, 1000 + v * c - u * s], [x, z] = at(i * pw, j * pd);
        if (!within(id, x, z) || toShore(x, z) < 50 || (id === "K" && Math.abs(x - AVENUE.x) < AVENUE.half + 66)) continue;
        const hw = D.block[0] / 2 + 2, hd = D.block[1] / 2 + 2, k = 6;
        const ring = [[-hw + k, -hd], [hw - k, -hd], [hw, -hd + k], [hw, hd - k], [hw - k, hd], [-hw + k, hd], [-hw, hd - k], [-hw, -hd + k], [-hw + k, -hd]];
        line(0.9, 620, ...ring.map(([u, v]) => at(i * pw + u, j * pd + v)));
      }
    }
    /* the long street: kerbs, crossings and a planted strip with soft edges */
    const { x, from, to } = AVENUE;
    for (let z = from; z < to - 80; z += 132) {
      for (const side of [-1, 1]) for (const o of [16, 20]) line(0.8, 700, [x + side * 34, z], [x + side * (o + 5), z], [x + side * o, z + 5], [x + side * o, z + 107], [x + side * (o + 5), z + 112], [x + side * 34, z + 112]);
      line(0.8, 700, [x - 7, z], [x + 7, z], [x + 7, z + 112], [x - 7, z + 112], [x - 7, z]);
      for (const side of [-1, 1]) line(0.6, 700, ...Array.from({ length: 29 }, (_, i) => [x + side * (3 + 1.7 * Math.sin(i * 0.68)), z + i * 4]));
    }
    return lines;
  }

  /* ---- streets of a district for the map of the control room ---- */
  const PARK = [-70, 170, 2960, 3280], UNEVEN = [0, 22, -14, 30, -26, 8, 0, -20, 26, -8];
  function streets(id, every) {
    const D = DISTRICTS[id], a = D.turn * RAD, c = Math.cos(a), s = Math.sin(a), out = [];
    for (const across of [0, 1]) for (let k = -24; k < 34; k++) {
      let from = null, last = null;
      for (let t = -2400; t <= 4200; t += 12) {
        const lane = k * every + UNEVEN[(k + 40) % 10], u = across ? t : lane, v = across ? lane : t, x = u * c + v * s, z = 1000 + v * c - u * s;
        const is = within(id, x, z) && toShore(x, z) > 34 && !(x > PARK[0] && x < PARK[1] && z > PARK[2] && z < PARK[3]);
        if (is && !from) from = [x, z];
        if (!is && from) { if (last && Math.hypot(last[0] - from[0], last[1] - from[1]) > 60) out.push([from, last]); from = null; }
        last = [x, z];
      }
    }
    /* one road runs across every district, askew */
    let from = null, last = null;
    for (let i = 0; i <= 260; i++) {
      const p = [30 - i * 2.9, 1200 + i * 10.4], is = within(id, ...p);
      if (is && !from) from = p;
      if (!is && from) { out.push([from, last]); from = null; }
      last = p;
    }
    if (from) out.push([from, last]);
    return out;
  }

  /* ---- hits: does a flight line meet a building? ----
     Returns { t, box, top } for the first one, t in units of the direction. */
  function firstHit(list, p, dir, reach, wing = 0) {
    let best = null;
    const flat = Math.hypot(dir[0], dir[2]) * reach, low = Math.min(p[1], p[1] + dir[1] * reach);
    for (const b of list) {
      const dx = p[0] - b.x, dz = p[2] - b.z, r = flat + (Math.max(b.w, b.d) / 2 + wing) * 1.5;
      if (b.h < low || dx > r || -dx > r || dz > r || -dz > r) continue;
      const a = b.turn * RAD, c = Math.cos(a), s = Math.sin(a);
      const o = [dx * c - dz * s, p[1], dx * s + dz * c], d = [dir[0] * c - dir[2] * s, dir[1], dir[0] * s + dir[2] * c];
      const lo = [-b.w / 2 - wing, b.base, -b.d / 2 - wing], hi = [b.w / 2 + wing, b.h, b.d / 2 + wing];
      let t0 = 0, t1 = reach, axis = -1;
      for (let i = 0; i < 3 && t0 <= t1; i++) {
        if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) t1 = -1; continue; }
        let m = (lo[i] - o[i]) / d[i], n = (hi[i] - o[i]) / d[i];
        if (m > n) [m, n] = [n, m];
        if (m > t0) { t0 = m; axis = i; }
        t1 = Math.min(t1, n);
      }
      if (t0 <= t1 && (!best || t0 < best.t)) best = { t: t0, box: b, top: axis === 1 };
    }
    return best;
  }

  root.CITY = { ISLAND, EAST_BANK, FAR_BANK, HARBOUR, DISTRICTS, ROOFS, AVENUE, inside, buildings, groundLines, streets, firstHit };
})(typeof window === "undefined" ? module.exports : window);
