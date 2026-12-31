"use strict";
/* Port Sarrel: eight streets on a slope, 48 places in each. One place is one screen of the wall.
   Plain data: boxes and tubes for the shells, where people stand, where the ear of each screen is.
   x goes along the street (the next screen), -z goes uphill (the row above), y goes up. All of it is our own. */
(function () {
  const CORE = typeof module !== "undefined" ? require("./core.js") : window.UNDERTONE_CORE;
  const { ROWS, COLS, N, PLACE: { L, D, RISE }, hash, rc, ground, talkers } = CORE;
  const HOUSE = 9.5, BACK = -17, FRONT = -7, FLOAT = 16;            // the house, the alley with the stairs beside it, numbers per piece
  const KINDS = ["kitchen", "cafe", "shop", "work", "bed", "school", "laundry", "garage", "music", "store", "kitchen", "bed"];
  const kind = (s) => { const [r] = rc(s); return r === ROWS - 1 ? (hash(s + 900) < .5 ? "boats" : "store") : KINDS[Math.floor(hash(s * 5 + 41) * KINDS.length)]; };

  function piece(out, x, y, z, w, h, d, { f = .12, e = .5, p = 0, yaw = 0, pitch = 0, roll = 0 } = {}, seed = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
    // R = Ry * Rx * Rz, its columns times the half sizes
    const r = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx], a = w / 2, b = h / 2, c = d / 2;
    out.push(r[0] * a, r[1] * b, r[2] * c, x, r[3] * a, r[4] * b, r[5] * c, y, r[6] * a, r[7] * b, r[8] * c, z, f, e, p, seed);
  }
  /* Everything of one place, in metres from its left end and the front of its street. */
  function place(s, boxes, tubes) {
    const [r, c] = rc(s), X = c * L, Y = ground(r), Z = r * D; let k = s * 61 + 7; const rnd = (a = 0, b = 1) => a + (b - a) * hash(++k);
    const box = (x, y, z, w, h, d, o) => piece(boxes, X + x, Y + y, Z + z, w, h, d, o, rnd(0, 50)), tube = (x, y, z, rad, len, o) => piece(tubes, X + x, Y + y, Z + z, rad * 2, len, rad * 2, o, rnd(0, 50));
    const what = kind(s), quay = r === ROWS - 1, floors = quay ? 1 : hash(s + 77) < .22 ? 1 : hash(s + 78) < .7 ? 2 : 3;
    /* street, kerb, retaining wall with its rail, the alley with its steps */
    box(6, -.05, -2.5, 12, .1, 5, { f: .5, e: .15 }); box(6, .06, -6, 12, .16, 2, { f: .42, e: .5, p: 1.5 });
    if (hash(r + 300) < .5) for (const z of [-2.2, -3.7]) box(6, .03, z, 12, .05, .08, { f: .5, e: .7 });
    if (r) { box(6, RISE / 2, -20, 12, RISE, .2, { f: .1, e: .4, p: .4 }); for (let i = 0; i < 6; i++) tube(1 + i * 2, RISE + .5, -19.9, .03, 1, { f: .5, e: .2 }); for (const y of [.55, 1]) box(6, RISE + y, -19.9, 12, .05, .05, { f: .6, e: .6 }); }
    if (!quay) for (let i = 0; i < 16; i++) box(10.75, (i + .5) * RISE / 16, -7.6 - i * .78, 2.3, RISE / 16, .8, { f: .1, e: .55 });
    box(10.75, 1.5, -7.1, 2.4, .06, .06, { f: .3 }); for (const x of [9.65, 11.85]) box(x, 2.5, -13.5, .05, .05, 13.4, { f: .5, e: .6, pitch: Math.atan2(RISE, 12.5) });
    /* lamp, wires, and one thing in the street */
    const lamp = rnd(1, 9); tube(lamp, 2.1, -5.3, .05, 4.2, { f: .6, e: .3 }); box(lamp, 4.15, -4.9, .1, .08, .9, { f: .6 }); box(lamp, 4.05, -4.5, .3, .1, .5, { f: 1.2, e: 1 });
    for (let i = 0; i < 2; i++) box(6, 5.4 + i * .35, -4.6 + i * .3, 12, .02, .02, { f: .5, e: .3 });
    const thing = hash(s + 501);
    if (thing < .34) car(rnd(3, 8.5), -3 + rnd(-.8, .8), rnd(-.06, .06)); else if (thing < .5) for (let i = 0; i < 5; i++) box(rnd(1, 8), .3, rnd(-6.6, -5.4), .6, .5, .45, { f: .1, yaw: rnd(0, 1) });
    else if (thing < .64) { const x = rnd(2, 7); box(x, .45, -5.7, 1.8, .06, .45, { f: .3 }); box(x, .75, -5.95, 1.8, .4, .05, { f: .2, p: .12 }); for (const q of [-.8, .8]) box(x + q, .22, -5.7, .06, .44, .4, { f: .3 }); }
    else if (thing < .8) { const x = rnd(2, 8), h = rnd(2.4, 3.4); tube(x, h / 2, -5.6, .11, h, { f: .25, p: .3 }); for (let i = 0; i < 9; i++) box(x + rnd(-.9, .9), h + rnd(-.3, 1.3), -5.6 + rnd(-.9, .9), rnd(.7, 1.4), .02, rnd(.5, 1), { f: .16, e: .5, yaw: rnd(0, 3), pitch: rnd(-.8, .8), roll: rnd(-.8, .8) }); }
    function car(x, z, yaw) { box(x, .62, z, 4.1, .55, 1.7, { f: .16, e: .9, yaw }); box(x - .15, 1.15, z, 2.2, .55, 1.5, { f: .08, e: .9, yaw }); for (const i of [-1.3, 1.3]) for (const j of [-.8, .8]) tube(x + i, .33, z + j, .33, .2, { f: .3, e: 1, pitch: Math.PI / 2 }); box(x + 2.05, .65, z, .06, .16, 1.4, { f: 1, yaw }); }
    if (quay) {
      box(6, -.6, 3.5, 12, .1, 7, { f: .12, e: .1, p: .7 }); for (let i = 0; i < 3; i++) tube(2 + i * 4, .3, .2 - .6, .14, .6, { f: .4, e: .8 });
      if (what === "boats") { const x = rnd(3, 8); for (const j of [-1, 1]) box(x, .1, 2.6 + j * .75, 5.4, .8, .06, { f: .2, e: .8, p: .2, pitch: j * -.3 }); box(x + .6, .8, 2.6, 1.5, 1.2, 1.1, { f: .1, e: .8 }); tube(x - .6, 2.6, 2.6, .05, 4.6, { f: .6 }); box(x - 1.4, 1.5, 2.6, 2.9, .05, .05, { f: .6, roll: .5 }); }
    }
    /* the house: glass walls, slabs, front with door and windows */
    const wide = HOUSE, depth = FRONT - BACK, mid = (FRONT + BACK) / 2;
    for (let i = 0; i <= floors; i++) box(wide / 2, i * 3 + .02, mid, wide, .12, depth, { f: i ? .1 : .4, e: .7, p: i ? 0 : .5 });
    for (let i = 0; i < floors; i++) {
      const y = i * 3; for (const x of [.05, wide - .05]) box(x, y + 1.5, mid, .1, 2.9, depth, { f: .07, e: .6 }); box(wide / 2, y + 1.5, BACK, wide, 2.9, .12, { f: .1, e: .5, p: i ? 0 : .6 });
      box(wide / 2, y + 2.72, FRONT, wide, .5, .16, { f: .12, e: .5 }); const door = i ? -1 : Math.floor(rnd(0, 4)), cell = wide / 4;
      for (let j = 0; j < 4; j++) { const x = (j + .5) * cell; box(j * cell, y + 1.25, FRONT, .7, 2.5, .16, { f: .13, e: .5, p: .3 }); if (j === door) { box(x + .1, y + 1.1, FRONT, 1, 2.2, .05, { f: .1, e: .9 }); continue; } box(x, y + .45, FRONT, cell - .7, .9, .16, { f: .12, e: .4 }); box(x, y + 1.7, FRONT, cell - .8, 1.5, .03, { f: .02, e: 1 }); box(x, y + 1.7, FRONT, .04, 1.5, .05, { f: .5 }); }
      if (i) { const x = rnd(1.5, 3); box(x, y + .45, -14.8, 1.5, .4, 2.1, { f: .2, e: .7 }); box(x, y + .8, -15.8, 1.5, .8, .06, { f: .3 }); box(rnd(5, 8), y + 1.1, -16.4, 1.5, 2.1, .6, { f: .1, e: .7, p: .7 }); box(4.6, y + 1.5, -11.5, .1, 2.9, 5, { f: .06, e: .5 }); tube(7, y + .6, -9, .3, 1.1, { f: .2 }); }
    }
    const top = floors * 3; if (!quay && hash(s + 9) < .55) for (const j of [-1, 1]) box(wide / 2, top + .85, mid + j * depth / 4, wide + .3, .08, 5.35, { f: .07, e: .5, p: .45, pitch: j * -.34 }); else { box(wide / 2, top + .35, FRONT, wide, .6, .1, { f: .14 }); for (let i = 0; i < 4; i++) box(2 + i * 1.5, top + 1, -11, .8, 1, .02, { f: .16, e: .4, yaw: rnd(-.2, .2) }); }
    box(rnd(1.5, 8), top + 1.6, -15, .6, 1.6, .6, { f: .16, e: .8 });
    /* the room on the street */
    const table = (x, z, w = 1.5, d = .8, h = .75) => { box(x, h, z, w, .05, d, { f: .3, e: 1 }); for (const i of [-1, 1]) for (const j of [-1, 1]) box(x + i * (w / 2 - .06), h / 2, z + j * (d / 2 - .06), .05, h, .05, { f: .4 }); };
    const chair = (x, z, yaw = 0) => { box(x, .45, z, .42, .05, .42, { f: .25, yaw }); box(x - Math.sin(yaw) * -.2, .8, z - Math.cos(yaw) * -.2, .42, .6, .04, { f: .15, e: .8, yaw }); box(x, .22, z, .36, .42, .36, { f: .02, e: .8, yaw }); };
    const shelf = (x, z, w, h, yaw = 0) => { box(x, h / 2, z, w, h, .4, { f: .04, e: .8, yaw, p: .42 }); for (let i = 0; i < 6; i++) box(x + Math.cos(yaw) * rnd(-w / 2.3, w / 2.3), .55 + Math.floor(rnd(0, h / .45 - .4)) * .42, z - Math.sin(yaw) * rnd(-w / 2.3, w / 2.3), rnd(.12, .3), rnd(.15, .32), .2, { f: .4, e: .7, yaw }); };
    if (what === "kitchen") { box(5, .45, -16.5, 6, .9, .7, { f: .1, e: .8, p: .6 }); box(5, 2, -16.7, 5, .7, .4, { f: .08, e: .8 }); box(8.4, 1, -16.5, .8, 2, .7, { f: .12, e: 1 }); table(3.8, -11.5, 2, 1); chair(2.4, -11.5, 1.6); chair(3.4, -12.6, Math.PI); chair(5.3, -11.4, -1.6); tube(3.8, 2.4, -11.5, .28, .25, { f: .9, e: 1 }); box(3.8, 2.75, -11.5, .02, .5, .02, { f: .6 }); }
    if (what === "cafe") { box(5.5, .55, -15, 6, 1.1, .7, { f: .12, e: 1, p: .4 }); shelf(5, -16.6, 5, 2.3); for (const [x, z] of [[2, -9.2], [5, -10], [7.8, -9]]) { tube(x, .72, z, .45, .05, { f: .5, e: 1 }); tube(x, .36, z, .04, .7, { f: .5 }); chair(x - .8, z, 1.6); chair(x + .8, z, -1.6); } }
    if (what === "shop") { for (const x of [2.2, 4.7, 7.2]) shelf(x, -12.5, 3.6, 1.9, Math.PI / 2); box(4.7, .5, -8.7, 2, 1, .6, { f: .15, e: 1 }); shelf(4.7, -16.6, 8, 2.4); }
    if (what === "work") { table(3, -10.5, 2.8, 1, .9); table(6.8, -14, 2.4, 1, .9); for (let i = 0; i < 8; i++) box(1 + i * .35, 1.6 + rnd(0, .4), -16.8, .08, rnd(.3, .8), .06, { f: .7 }); for (let i = 0; i < 7; i++) box(rnd(6, 9), rnd(.4, 1.8), rnd(-16.5, -10), .08, 3.2, .16, { f: .2, roll: rnd(-.5, .5), pitch: rnd(-.3, .3) }); tube(7, 1.2, -9.4, .5, .12, { f: .3, e: 1, pitch: Math.PI / 2 }); }
    if (what === "bed") { box(3, .4, -14.4, 1.7, .5, 2.1, { f: .2, e: .8 }); box(3, .75, -15.4, 1.7, .9, .08, { f: .25 }); box(3, .75, -14.9, 1.3, .16, .45, { f: .5 }); box(4.4, .35, -15.2, .5, .6, .5, { f: .15 }); tube(4.4, .95, -15.2, .16, .3, { f: 1.1, e: 1 }); box(8.4, 1.1, -13, .7, 2.2, 2, { f: .08, e: .9, p: .7 }); box(6, .4, -9.4, 2.2, .45, .9, { f: .2 }); box(6, .75, -8.95, 2.2, .7, .2, { f: .16 }); }
    if (what === "school") { for (let i = 0; i < 6; i++) { const x = 1.8 + i % 3 * 2.6, z = -9.4 - Math.floor(i / 3) * 2.2; table(x, z, 1.2, .55, .68); chair(x, z + .6, 0); } box(4.7, 1.6, -16.8, 4.5, 1.3, .06, { f: .1, e: 1 }); table(4.7, -15.3, 1.7, .7); }
    if (what === "laundry") { for (let i = 0; i < 5; i++) { box(1.4 + i * 1.5, .5, -16.4, 1.1, 1, .9, { f: .1, e: 1 }); tube(1.4 + i * 1.5, .55, -15.92, .33, .06, { f: .5, e: 1, pitch: Math.PI / 2 }); } for (let i = 0; i < 6; i++) box(1.5 + i * 1.25, 1.75, -11 + rnd(-.4, .4), .95, 1.3, .02, { f: .2, e: .5, yaw: rnd(-.3, .3) }); box(4.7, 2.42, -11, 8, .03, .03, { f: .6 }); }
    if (what === "garage") { car(4.4, -11.8, .5); shelf(4.5, -16.6, 7, 2); tube(8.2, .45, -9, .42, .9, { f: .16, e: 1, p: .3 }); tube(8.4, .45, -10.2, .42, .9, { f: .16, e: 1, p: .3 }); }
    if (what === "music") { box(3, .55, -15.6, 1.6, 1.1, .7, { f: .15, e: 1 }); box(3, .75, -15.1, 1.5, .06, .35, { f: .7 }); for (let i = 0; i < 4; i++) { const x = 3 + i * 1.5; tube(x, .6, -12, .02, 1.2, { f: .6 }); box(x, 1.25, -12, .5, .35, .02, { f: .3, pitch: -.4 }); chair(x, -11.2, 0); } tube(7.8, .5, -15, .42, .5, { f: .2, e: 1 }); }
    if (what === "store" || what === "boats") for (let i = 0; i < 16; i++) { const w = rnd(.6, 1.3); box(rnd(.9, 8.6), w / 2 + Math.floor(rnd(0, 2.4)) * w * .9, rnd(-16.2, -9.5), w, w * .9, w, { f: .08, e: .8, p: .25, yaw: rnd(-.2, .2) }); }
    if (!["store", "boats"].includes(what)) box(4.7, 2.93, -12, 1.6, .06, .35, { f: 1.3, e: 1 });
  }
  /* Where people are: [x, z, pose, heading]. Heading 0 looks uphill, like the ear. */
  const SPOTS = {
    kitchen: [[2.4, -11.5, "sitcall", 1.6], [5.3, -11.4, "sit", -1.6], [6.6, -15.6, "stand", .2], [3.4, -12.7, "sit", 3.1], [7.6, -9.4, "call", 2.6]], cafe: [[1.2, -9.2, "sit", 1.6], [2.8, -9.2, "sitcall", -1.6], [5.6, -15.9, "point", 3.1], [8.6, -9, "sitcall", -1.6], [5.8, -10, "sit", -1.6]],
    shop: [[4.7, -9.4, "call", 3], [3.4, -12, "reach", 1.6], [6, -11, "stand", -1.6], [8.3, -9, "call", 2.4]], work: [[3, -11.4, "bend", 3.1], [6.8, -13.1, "call", 0], [5, -8.6, "stand", 2.7], [8.6, -9.5, "call", 2]], bed: [[6, -9.4, "sitcall", 2.8], [3, -13.2, "sit", 2.2], [6.8, -13.4, "call", 1.2], [4.9, -11, "child", .6]],
    school: [[4.7, -16, "point", 3.1], [1.8, -8.8, "sit", 0], [4.4, -8.8, "sit", 0], [7, -11, "sitcall", 0], [4.4, -11, "sit", 0]], laundry: [[3, -15, "bend", 0], [6.3, -9.4, "call", 2.9], [8, -13, "call", -1.7], [4.6, -9, "child", 2]], garage: [[6.9, -10.4, "bend", -1], [2.3, -9.3, "call", 2.8], [7, -14.4, "call", 3], [8.6, -12, "stand", -2]],
    music: [[3, -14.5, "sit", 0], [4.5, -11, "sitcall", 0], [6, -11, "sit", 0], [7.5, -11, "sitcall", 0], [5.2, -13.6, "point", 3.1]], store: [[4, -8.5, "call", 2.8], [6.8, -9, "bend", 1], [2, -5.8, "call", .6], [8.4, -6, "stand", 3]], boats: [[3.6, -3.4, "call", 2.8], [6.4, -2.2, "bend", 3], [8, -6, "call", .4], [5, -4.5, "stand", 1]],
  };
  const spots = (s) => SPOTS[kind(s)];
  /* The people of a place who stay in it; the first `talkers` of them have a telephone in use. */
  function crowd(s) { const [r, c] = rc(s), n = talkers(s), list = spots(s), all = Math.min(list.length, n + (hash(s + 60) < .5 ? 1 : 0)); return list.slice(0, all).map(([x, z, pose, yaw], i) => ({ x: c * L + x, y: ground(r) + (z > -5 ? 0 : .08), z: r * D + z, pose: i < n && pose === "stand" ? "call" : pose, yaw, size: pose === "child" ? .68 : .93 + hash(s * 9 + i) * .13, talks: i < n })); }
  /* People who walk along a street: they leave one screen and come into the next. */
  const walkers = (r, t) => Array.from({ length: 9 }, (_, i) => { const v = (hash(r * 50 + i) < .5 ? -1 : 1) * (.9 + hash(r * 51 + i) * .6), W = COLS * L, x = ((hash(r * 52 + i) * W + v * t) % W + W) % W; return { x, y: ground(r) + .02, z: r * D - 1.2 - hash(r * 53 + i) * 3.6, pose: "walk", yaw: v > 0 ? Math.PI / 2 : -Math.PI / 2, size: .92 + hash(r * 54 + i) * .14, stride: Math.abs(x) / 1.35, talks: hash(r * 55 + i) < .5 }; });
  /* Where the ear of a screen is. plain: from the front, so that right on the screen is the screen to the right. */
  function ear(s, plain = false) {
    const [r, c] = rc(s), X = c * L, Y = ground(r), Z = r * D, h = (i) => hash(s * 17 + i), k = plain ? 0 : h(1), put = (x, y, z, yaw, pitch, roll, fov) => ({ x: X + x, y: Y + y, z: Z + z, yaw, pitch, roll, fov });
    if (plain) return put(6, 3, 3.6, 0, -.2, .02, 78);
    /* most ears are telephones: near somebody, and turned to them */
    const folk = crowd(s); if (k < .6 && folk.length) { const p = folk[Math.floor(h(9) * folk.length)], a = (h(10) - .5) * 1.7, d = 1.7 + h(11) * 1.5, side = (h(12) - .5) * .7; return { x: p.x - Math.sin(a) * d, y: p.y + 1 + h(3) * .9, z: Math.min(Z + 4.2, p.z + Math.cos(a) * d), yaw: a + side, pitch: -.02 - h(3) * .2, roll: (h(6) - .5) * .24, fov: 80 }; }
    if (k < .7) return put(5 + h(2) * 2, 1.7 + h(3) * 1.6, 1.5 + h(4) * 3, (h(5) - .5) * .5, -.03 - h(3) * .1, (h(6) - .5) * .16, 80);
    if (k < .82) { const side = h(2) < .5; return put(side ? .6 : 8.9, 1.5 + h(3) * 1.2, -7.6 - h(4) * 1.4, (side ? 1 : -1) * (.5 + h(5) * .45), -.08 - h(3) * .14, (h(6) - .5) * .24, 84); }
    if (k < .92) { const side = h(2) < .5; return put(side ? .5 : 11, 1.4 + h(3), -5 + h(4) * 2, (side ? 1 : -1) * (.95 + h(5) * .3), -.04, (h(6) - .5) * .2, 88); }
    return put(5 + h(2) * 2, 5.4 + h(3) * 1.5, -2 + h(4) * 3, (h(5) - .5) * .6, -.5, (h(6) - .5) * .3, 84);
  }
  /* All pieces in one list, with the first piece of each place, so that a picture draws only the places near its ear. */
  function build() {
    const boxes = [], tubes = [], boxAt = [0], tubeAt = [0]; for (let s = 0; s < N; s++) { place(s, boxes, tubes); boxAt.push(boxes.length / FLOAT); tubeAt.push(tubes.length / FLOAT); }
    /* The observatory itself, as an ear in its ceiling would hear it. */
    const O = { x: 0, y: -100, z: 400 }, add = (x, y, z, w, h, d, o) => piece(boxes, O.x + x, O.y + y, O.z + z, w, h, d, o, x + y);
    for (let i = 0; i < 48; i += 2) { const a = -1.149 + (i + 1) * .04786, x = 7.52 * Math.sin(a), z = -7.52 * Math.cos(a); for (let j = 0; j < 8; j++) add(x, 1.13 + j * .206, z, .62, .13, .035, { f: .5, e: 1, yaw: -a }); const q = 5.9; add(q * Math.sin(a), .74, -q * Math.cos(a), .62, .05, 1, { f: .1, e: .5, yaw: -a }); add((q - .4) * Math.sin(a), .78, -(q - .4) * Math.cos(a), .34, .03, .14, { f: .3, e: .8, yaw: -a }); }
    add(0, -.03, -2, 18, .06, 14, { f: .12, e: .2, p: .6 }); for (const x of [-9, 9]) add(x, 1.2, -1, .8, 2.4, 1.2, { f: .1, e: 1, p: .25 }); add(.2, .45, -4.2, .5, .06, .5, { f: .2, e: .8 }); add(.2, .85, -3.95, .5, .6, .05, { f: .1, e: .8, p: .1 }); add(0, 3.6, -5, 16, .4, 1, { f: .06, e: .6 });
    boxAt.push(boxes.length / FLOAT); tubeAt.push(tubes.length / FLOAT);
    return { boxes: new Float32Array(boxes), tubes: new Float32Array(tubes), boxAt, tubeAt, room: O };
  }
  const TOWN = { FLOAT, HOUSE, kind, crowd, walkers, ear, build, spots };
  if (typeof module !== "undefined") module.exports = TOWN; else window.UNDERTONE_TOWN = TOWN;
})();
