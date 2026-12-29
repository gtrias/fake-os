/* CALIU: the park. Ground, buildings, bodies and how each of them moves and warms. No DOM, no WebGL.
   Metres. x to the right on the map, z towards the hill, y up. A heading of 0 looks along +z, and grows to the right.
   A part is 20 numbers: three rows of a 3x4 matrix, colour and own light, heat (0 to 1 on the infrared ramp), kind. */
"use strict";
const PARK = (() => {
  const { sin, cos, PI, hypot, min, max, floor, abs, exp } = Math;
  const SHAPES = ["box", "limb", "ball", "cone"], SIZE = 20, GLASS = 1, FLAME = 2;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = floor(x), j = floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  /* What lives never repeats itself: a slow value between -1 and 1 without a period. */
  const stray = (t, seed) => noise(t, seed * 17.3) * 2 - 1;

  /* ---------- parts ---------- */
  /** Room for `most` parts of each shape. Nothing is allocated while the park moves. */
  const bag = (most) => ({ most, n: { box: 0, limb: 0, ball: 0, cone: 0 }, data: Object.fromEntries(SHAPES.map((s) => [s, new Float32Array(most * SIZE)])) });
  const empty = (b) => { for (const s of SHAPES) b.n[s] = 0; return b; };
  function put(b, shape, ax, ay, az, bx, by, bz, cx, cy, cz, x, y, z, col, heat, glow = 0, kind = 0) {
    const n = b.n[shape]; if (n === b.most) throw new Error(`too many parts: ${shape}`);
    const d = b.data[shape]; let o = n * SIZE; b.n[shape]++;
    d[o++] = ax; d[o++] = bx; d[o++] = cx; d[o++] = x; d[o++] = ay; d[o++] = by; d[o++] = cy; d[o++] = y; d[o++] = az; d[o++] = bz; d[o++] = cz; d[o++] = z;
    d[o++] = col[0]; d[o++] = col[1]; d[o++] = col[2]; d[o++] = glow; d[o++] = heat; d[o++] = kind; d[o++] = 0; d[o] = 0;
  }
  /** A box by its middle, half sizes and turn. */
  const box = (b, x, y, z, w, h, d, col, heat, { turn = 0, glow = 0, kind = 0 } = {}) => { const c = cos(turn), s = sin(turn); put(b, "box", c * w, 0, -s * w, 0, h, 0, s * d, 0, c * d, x, y, z, col, heat, glow, kind); };
  const ball = (b, x, y, z, w, h, d, col, heat, { turn = 0, glow = 0, kind = 0 } = {}) => { const c = cos(turn), s = sin(turn); put(b, "ball", c * w, 0, -s * w, 0, h, 0, s * d, 0, c * d, x, y, z, col, heat, glow, kind); };
  const cone = (b, x, y, z, r, h, col, heat, { glow = 0, kind = 0 } = {}) => put(b, "cone", r, 0, 0, 0, h, 0, 0, 0, r, x, y, z, col, heat, glow, kind);
  /** A round bar between two points. */
  function limb(b, x0, y0, z0, x1, y1, z1, r, col, heat, glow = 0) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = hypot(dx, dy, dz) || 1e-6;
    let ux = dz, uy = 0, uz = -dx; if (hypot(ux, uz) < 1e-5 * len) { ux = 1; uz = 0; } const u = hypot(ux, uz); ux /= u; uz /= u;
    const vx = (dy * uz - dz * uy) / len, vy = (dz * ux - dx * uz) / len, vz = (dx * uy - dy * ux) / len;
    put(b, "limb", ux * r, uy * r, uz * r, dx, dy, dz, vx * r, vy * r, vz * r, x0, y0, z0, col, heat, glow);
  }

  /* ---------- ground ---------- */
  const EDGE = { x0: -40, x1: 40, z0: -40, z1: 40 };
  /* The crest falls from left to right, as in the still of the desert. */
  const crest = (x) => 2.5 + 3.6 * smooth(-1, -13, x) - .5 * smooth(2, 14, x) + .25 * sin(x * .7);
  const height = (x, z) => { const up = smooth(20, 33.5, z) * (1 - .8 * smooth(35, 52, z)); return up ? crest(x) * up + (noise(x * .6, z * .6) - .5) * .35 * up : 0; };
  /* Paths as chains of points; the ground is pale there, and the lamps stand beside them. */
  const PATHS = [
    [[0, -40], [0, -9]], [[0, 9], [2, 18], [5.5, 23], [6.5, 28], [3.5, 32.4], [.8, 32.8]], [[9, 0], [11, 1]], [[-9, 2], [-18, 4]],
    [[-6, -7], [-14, -12]], [[6, -7], [12, -13], [17, -17]], [[6, 11], [12, 15]],
  ];
  const ring = [...Array(25)].map((_, i) => [9 * sin(i / 12 * PI), 9 * cos(i / 12 * PI)]); PATHS.push(ring);
  const toPath = (x, z) => { let best = 99; for (const p of PATHS) for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); best = min(best, hypot(x - ax - dx * k, z - az - dz * k)); } return best; };
  const POND = { x: 15, z: 18, r: 4.2 };
  /** Colour and heat of the ground at one place, written to `out`: r, g, b, heat. */
  function soil(x, z, out) {
    const n = noise(x * .45 + 9, z * .45), m = noise(x * 1.7, z * 1.7 + 40), path = 1 - smooth(.9, 1.7, toPath(x, z) + (m - .5) * .5), dark = .72 + .56 * n;
    out[0] = mix(.36 * dark, .78, path); out[1] = mix(.31 * dark, .62, path); out[2] = mix(.27 * dark, .57, path); out[3] = .17 + .07 * n + .07 * path;
    if (hypot(x - POND.x, z - POND.z) < POND.r) { out[0] = .1; out[1] = .3; out[2] = .36; out[3] = .08; }
    return out;
  }

  /* ---------- what stands in the way ---------- */
  const solid = []; // circles [x, z, r] and boxes [x, z, half w, half d]
  const inWay = (x, z, room) => { for (const s of solid) if (s.length === 3 ? hypot(x - s[0], z - s[1]) < s[2] + room : abs(x - s[0]) < s[2] + room && abs(z - s[1]) < s[3] + room) return true; return x < EDGE.x0 + 1 || x > EDGE.x1 - 1 || z < EDGE.z0 + 1 || z > 36; };

  /* ---------- the still part of the park ---------- */
  const WOOD = [.36, .25, .18], PALE = [.78, .76, .7], IRON = [.16, .17, .18], RED = [.66, .14, .12], CREAM = [.85, .78, .62], TEAL = [.12, .48, .5], LEAF = [.13, .2, .12], STONE = [.42, .39, .37], STRAW = [.68, .54, .26];
  const HOUSE = { x: -24, z: 6, w: 4.5, d: 3.2 }, STAGE = { x: 27, z: 4 }, FIRE = { x: 21, z: -21 }, STOVE = { x: 10, z: -14.6 }, WHEEL = { x: -37, z: 24, r: 11 };
  const LAMPS = [[-2.4, -30], [2.4, -23], [-2.4, -16], [6.6, 9.4], [-7, 8.6], [-9.6, -5], [10.6, -4.4], [-15.5, 1.6], [-13.4, -14], [13.6, -11.4], [12.2, 9.4], [8.6, 21.4]];
  const TORCHES = [[-4.6, -36], [4.6, -36]];
  function build() {
    const b = bag(700), r = (i) => hash(i, 77);
    /* Trees round the edge, in two lines; none on the hill, so that its edge stays clean. */
    for (let i = 0; i < 74; i++) {
      const k = i / 74, side = floor(k * 3), f = k * 3 - side, o = 41 + r(i) * 5; const [x, z] = side === 0 ? [-o, mix(-40, 18, f)] : side === 1 ? [mix(-40, 40, f), -o - 1] : [o, mix(-40, 26, f)];
      const h = 4 + r(i + 200) * 4; limb(b, x, 0, z, x, h * .5, z, .2, WOOD, .14); ball(b, x, h * .72, z, 1.7 + r(i + 90), h * .42, 1.7 + r(i + 91), LEAF.map((c) => c * (.8 + r(i + 5) * .5)), .13);
    }
    /* Scrub and stones on the hill. */
    for (let i = 0; i < 170; i++) { const x = mix(-34, 34, r(i + 300)), z = mix(19, 33, r(i + 600)), s = .15 + r(i + 900) * .5; if (toPath(x, z) < 1.2 || hypot(x - POND.x, z - POND.z) < POND.r + .5) continue; const c = .5 + r(i + 1200) * .9; ball(b, x, height(x, z) + s * .3, z, s, s * .8, s, i % 3 ? [.26 * c, .22 * c, .2 * c] : [.2 * c, .25 * c, .2 * c], .15 + r(i) * .1); }
    /* The wall on the crest. */
    const wy = height(.8, 34); box(b, .8, wy + .28, 34, 1.35, .42, .22, STONE, .24);
    for (const [x, z] of LAMPS) { limb(b, x, height(x, z), z, x, height(x, z) + 3.1, z, .05, IRON, .16); solid.push([x, z, .15]); }
    /* Gate: two towers, a beam, three turnstiles, and an iron basket on each side. */
    for (const s of [-1, 1]) { box(b, s * 6.4, 2.2, -38, .8, 2.2, .8, CREAM, .2); cone(b, s * 6.4, 4.4, -38, 1.3, 1.5, RED, .17); solid.push([s * 6.4, -38, .8, .8]); }
    box(b, 0, 4, -38, 6, .32, .2, TEAL, .18); for (const x of [-2.4, 0, 2.4]) { box(b, x, .5, -38, .16, .5, .5, IRON, .18); limb(b, x - .9, .9, -38, x + .9, .9, -38, .04, PALE, .18); } solid.push([0, -38.4, 6, .7]);
    for (const [x, z] of TORCHES) { limb(b, x, 0, z, x, 1.2, z, .06, IRON, .3); cone(b, x, 1.55, z, .3, -.45, IRON, .55); solid.push([x, z, .35]); }
    /* Roundabout: floor, pillar and roof stand still; what turns is drawn with the bodies. */
    limb(b, 0, .4, 0, 0, 4.4, 0, .75, CREAM, .3); box(b, 0, 1, 0, .8, .5, .8, IRON, .78); cone(b, 0, 3.7, 0, 6, 2, RED, .19); cone(b, 0, 5.1, 0, 1.5, 1.2, CREAM, .19); solid.push([0, 0, 5.9]);
    /* Puppet theatre and its benches. */
    const { x: sx, z: sz } = STAGE; box(b, sx + 1.6, 2.6, sz, .2, 2.6, 5, WOOD, .2); box(b, sx, .5, sz, 1.6, .5, 5, WOOD, .22); box(b, sx, 5, sz, 1.8, .25, 5.2, RED, .18);
    for (const s of [-1, 1]) { box(b, sx, 2.9, sz + s * 4.6, 1.5, 2, .4, [.6, .1, .1], .2); limb(b, sx - 1.5, 0, sz + s * 5, sx - 1.5, 5, sz + s * 5, .12, CREAM, .2); } solid.push([sx, sz, 2, 5.2]);
    for (const x of [17, 19.4]) { box(b, x + .1, .42, 4, .22, .05, 4.1, WOOD, .3); for (const z of [.6, 4, 7.4]) box(b, x + .1, .2, z, .16, .2, .06, WOOD, .24); solid.push([x, 4, .5, 4.2]); }
    /* Glasshouse. No heat goes through glass, so the infrared eye finds a wall there. */
    const { x: hx, z: hz, w, d } = HOUSE;
    for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { const x = hx + i * w / 3; limb(b, x, 0, hz + s * d, x, 2.6, hz + s * d, .05, PALE, .24); limb(b, x, 2.6, hz + s * d, x, 3.9, hz, .045, PALE, .22); }
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) limb(b, hx + s * w, 0, hz + i * d, hx + s * w, i ? 2.6 : 3.9, hz + i * d, .05, PALE, .24);
    for (const s of [-1, 1]) { box(b, hx, 2.6, hz + s * d, w, .05, .05, PALE, .24); box(b, hx, .35, hz + s * d, w, .35, .07, STONE, .26); box(b, hx + s * w, .35, hz, .07, .35, d, STONE, .26); }
    limb(b, hx - w, 3.9, hz, hx + w, 3.9, hz, .06, PALE, .2); const G = [.6, .75, .72];
    for (const s of [-1, 1]) { box(b, hx, 1.65, hz + s * d, w, .95, .02, G, .27, { kind: GLASS }); box(b, hx + s * w, 1.65, hz, .02, .95, d, G, .27, { kind: GLASS }); put(b, "box", w, 0, 0, 0, .66, -s * d / 2, 0, 0, .02, hx, 3.25, hz + s * d / 2, G, .23, 0, GLASS); }
    for (let i = 0; i < 9; i++) { const x = hx - 3.8 + i * .95, z = hz + (i % 2 ? 1.7 : -2.2) * (i === 6 ? -1 : 1); if (abs(x - hx - 2.2) < 1 && z > hz) continue; const h = .9 + r(i + 40) * 1.4; limb(b, x, 0, z, x, h, z, .06, WOOD, .2); for (let k = 0; k < 4; k++) limb(b, x, h, z, x + .7 * cos(k * 1.6 + i), h + .05 + r(k + i) * .3, z + .7 * sin(k * 1.6 + i), .1, [.12, .36, .16], .2); }
    solid.push([hx, hz, w + .1, d + .1]);
    /* Paddock: rails, hay, a shed. */
    for (let i = 0; i <= 6; i++) { const x = -29 + i * 2.6; limb(b, x, 0, -14, x, 1.1, -14, .06, WOOD, .18); limb(b, -13.4, 0, -14 - i * 2, -13.4, 1.1, -14 - i * 2, .06, WOOD, .18); }
    for (const y of [.55, 1]) { limb(b, -29, y, -14, -13.4, y, -14, .04, WOOD, .18); limb(b, -13.4, y, -14, -13.4, y, -26, .04, WOOD, .18); }
    box(b, -25, 1.2, -28, 3, 1.2, 1.6, WOOD, .2); box(b, -25, 2.6, -28, 3.4, .12, 2, RED, .17); for (const [x, z] of [[-20.4, -24.4], [-19, -25], [-19.8, -24.8]]) box(b, x, .35, z, .55, .35, .4, STRAW, .26, { turn: x }); solid.push([-21.2, -20.5, 7.9, 6.7]);
    /* Stalls by the south path, the roasting stove, the basket of the big fire. */
    for (const [x, z, c] of [[6, -19.6, TEAL], [6, -24.4, RED], [-6, -20, CREAM], [-6, -27, TEAL]]) { box(b, x, .5, z, 1.1, .5, 1.5, WOOD, .2); box(b, x, 2.4, z, 1.4, .1, 1.8, c, .17); for (const s of [-1, 1]) limb(b, x + s * 1.1, 0, z + s * 1.5, x + s * 1.1, 2.4, z + s * 1.5, .05, PALE, .18); solid.push([x, z, 1.3, 1.7]); }
    limb(b, STOVE.x, 0, STOVE.z, STOVE.x, .85, STOVE.z, .34, IRON, .7); solid.push([STOVE.x, STOVE.z, .5], [STOVE.x + 1.1, STOVE.z - .5, .4]);
    for (let i = 0; i < 8; i++) { const a = i / 4 * PI; limb(b, FIRE.x + .6 * cos(a), 0, FIRE.z + .6 * sin(a), FIRE.x + .85 * cos(a), .9, FIRE.z + .85 * sin(a), .035, IRON, .6); } limb(b, FIRE.x - .5, .25, FIRE.z, FIRE.x + .5, .4, FIRE.z + .1, .13, WOOD, .8); solid.push([FIRE.x, FIRE.z, 1.1]);
    for (const [x, z] of [[18.6, -23], [23.2, -23.4], [18.2, -19.4]]) { box(b, x, .22, z, .5, .22, .22, WOOD, .22, { turn: x + z }); solid.push([x, z, .5]); }
    /* Slide tower and reeds. */
    for (let i = 0; i < 7; i++) limb(b, 34, i * 1.3, -7, 34, i * 1.3 + 1.3, -7, 2.1 - i * .14, i % 2 ? CREAM : TEAL, .2); cone(b, 34, 9.1, -7, 1.6, 2, RED, .17); solid.push([34, -7, 2.4]);
    for (let i = 0; i < 26; i++) { const a = r(i + 50) * 6.28; if (abs(a - 3.9) < .8) continue; const x = POND.x + cos(a) * (POND.r + .1), z = POND.z + sin(a) * (POND.r + .1); limb(b, x, 0, z, x + .08, .8 + r(i) * .6, z, .025, [.32, .32, .16], .16); } solid.push([POND.x, POND.z, POND.r - .5]);
    /* Big wheel, beyond the hedge. Its rim turns with the bodies. */
    for (const s of [-1, 1]) limb(b, WHEEL.x + s * 4, 0, WHEEL.z, WHEEL.x, WHEEL.r + 2, WHEEL.z, .22, IRON, .16);
    return b;
  }

  /* ---------- bodies ---------- */
  const joint = (ax, ay, az, bx, by, bz, l, ox, oy, oz) => { // middle joint of two bones of length l, bent towards o
    const d = hypot(bx - ax, by - ay, bz - az), k = Math.sqrt(max(0, l * l - d * d / 4)); return [(ax + bx) / 2 + ox * k, (ay + by) / 2 + oy * k, (az + bz) / 2 + oz * k];
  };
  /* Heat by part. A person: read on the still of the red figure, hips and thighs hottest, head less. The machines are the tribute's. */
  const WARM = { head: .7, chest: .87, hips: .98, arm: .88, hand: .76, thigh: .97, shin: .8, heart: 0 }, COLD = { head: .32, chest: .34, hips: .3, arm: .28, hand: .27, thigh: .27, shin: .26, heart: .97 };
  const SKIN = [.72, .5, .4];
  /** Someone, or something built like someone. Hands and feet are given in the body's own frame: right, up, forward. */
  function figure(b, x, y, z, yaw, p, look, warm = WARM) {
    const s = look.size || 1, c = cos(yaw), n = sin(yaw), wx = (r, f) => x + (r * c + f * n) * s, wz = (r, f) => z + (f * c - r * n) * s, wy = (u) => y + u * s;
    const hip = p.hip ?? .93, lean = p.lean || 0, sway = p.sway || 0, neck = hip + .52, top = look.top, legs = look.legs, skin = look.skin || SKIN;
    const bone = (a, q, r, col, h) => limb(b, wx(a[0], a[2]), wy(a[1]), wz(a[0], a[2]), wx(q[0], q[2]), wy(q[1]), wz(q[0], q[2]), r * s, col, h);
    bone([sway * .4, hip - .06, 0], [sway * .6, hip + .16, lean * .3], .17, legs, warm.hips); bone([sway * .6, hip + .12, lean * .3], [sway, neck, lean], .21, top, warm.chest);
    for (const e of [-1, 1]) {
      const sh = [sway + e * .22, neck - .05, lean], hand = e < 0 ? p.left : p.right, el = joint(...sh, ...hand, .29, e * .55, -.6, -.35);
      bone(sh, el, .075, top, warm.arm); bone(el, hand, .062, look.bare ? skin : top, warm.arm); ball(b, wx(hand[0], hand[2]), wy(hand[1]), wz(hand[0], hand[2]), .06 * s, .07 * s, .06 * s, skin, warm.hand);
      const h = [sway * .4 + e * .1, hip - .04, 0], foot = e < 0 ? p.footL : p.footR, kn = joint(...h, ...foot, .46, e * .1, .1, 1); bone(h, kn, .1, legs, warm.thigh); bone(kn, foot, .066, legs, warm.shin); bone(foot, [foot[0], foot[1] - .02, foot[2] + .16], .05, IRON, warm.shin - .15);
    }
    const nod = p.nod || 0, turn = yaw + (p.turn || 0), hx = wx(sway * 1.05, lean + .02 + nod * .12), hz = wz(sway * 1.05, lean + .02 + nod * .12), hy = wy(neck + .2 - nod * .05);
    bone([sway, neck, lean], [sway, neck + .12, lean + .02], .06, skin, warm.head); ball(b, hx, hy, hz, .1 * s, .13 * s, .115 * s, skin, warm.head, { turn }); ball(b, hx - sin(turn) * .025 * s, hy + .045 * s, hz - cos(turn) * .025 * s, .108 * s, .105 * s, .11 * s, look.hair, warm.head - .1, { turn });
    if (warm.heart) box(b, wx(sway * .8, lean * .7 + .13), wy(hip + .3), wz(sway * .8, lean * .7 + .13), .07 * s, .07 * s, .08 * s, IRON, warm.heart, { turn: yaw });
  }
  const REST = { footL: [-.12, .06, 0], footR: [.12, .06, 0], left: [-.3, .9, .05], right: [.3, .9, .05] };
  /** Walking: `beat` counts steps. */
  const stride = (beat, more) => { const a = sin(beat * PI), u = cos(beat * PI); return { hip: .92 + abs(u) * .02, lean: .06, left: [-.28, .92, -a * .24], right: [.28, .92, a * .24], footL: [-.1, .06 + max(0, u) * .13, a * .32], footR: [.1, .06 + max(0, -u) * .13, -a * .32], ...more }; };
  /** Arms wide and a little raised: the person has seen the robot. */
  const greet = (t, seed) => { const a = stray(t * .7, seed), c = stray(t * .9, seed + 3); return { ...REST, footL: [-.2, .06, .02], footR: [.2, .06, -.02], left: [-.56, 1.02 + a * .1, .14], right: [.6, 1.06 + c * .12, .14], sway: a * .03, nod: .2 * c, turn: a * .3 }; };

  function beast(b, x, y, z, yaw, s, col, { graze = 0, step = 0, tail = 0, ears = .1 } = {}) {
    const c = cos(yaw), n = sin(yaw), at = (r, u, f) => [x + (r * c + f * n) * s, y + u * s, z + (f * c - r * n) * s], bone = (a, q, r, h, k = col) => limb(b, ...at(...a), ...at(...q), r * s, k, h);
    bone([0, .92, -.52], [0, .95, .5], .27, .92); const hy = mix(1.5, .32, graze), hf = mix(.98, 1.05, graze);
    bone([0, 1.02, .42], [0, hy, hf], .13, .88); bone([0, hy + .03, hf - .04], [0, hy - .14, hf + .3], .095, .9); for (const e of [-1, 1]) bone([e * .06, hy + .06, hf], [e * .08, hy + .06 + ears, hf - .03], .03, .75);
    for (const [e, f, k] of [[-1, .42, 0], [1, .42, 1], [-1, -.46, 1], [1, -.46, 0]]) { const a = sin(step * PI + k * PI) * .16; bone([e * .15, .78, f], [e * .15, .4, f + a * .5], .075, .74); bone([e * .15, .42, f + a * .5], [e * .15, .03, f + a], .05, .58); }
    bone([0, 1.02, -.74], [tail * .3, .5, -.92], .05, .5);
  }
  function heron(b, x, y, z, yaw, t) {
    const c = cos(yaw), n = sin(yaw), at = (r, u, f) => [x + r * c + f * n, y + u, z + f * c - r * n], bone = (a, q, r, h, col) => limb(b, ...at(...a), ...at(...q), r, col, h), G = [.5, .54, .58], dip = smooth(.25, .6, stray(t * .23, 5)), a = stray(t * .3, 6) * .08;
    bone([0, .95, -.3], [0, 1.05, .16], .14, .9, G); for (const e of [-1, 1]) bone([e * .05, .9, 0], [e * .05, 0, .02], .02, .45, STRAW);
    const h = [a, mix(1.72, .7, dip), mix(.2, .62, dip)]; bone([0, 1.05, .12], [a, mix(1.4, 1.1, dip), mix(.02, .42, dip)], .045, .86, PALE); bone([a, mix(1.4, 1.1, dip), mix(.02, .42, dip)], h, .04, .86, PALE); bone(h, [h[0], h[1] - .04 - dip * .14, h[2] + .26], .03, .7, STRAW);
  }
  /* The same tongues of flame for every fire. They jump, they lean, they never leave the spot. */
  function flames(b, x, y, z, s, t, seed) {
    for (let i = 0; i < 6; i++) { const f = noise(t * 5 + i * 9, seed), g = noise(t * 3.3, seed + i * 5), a = i * 2.4; cone(b, x + cos(a) * .2 * s * (i ? 1 : 0) + (g - .5) * .1 * s, y, z + sin(a) * .2 * s * (i ? 1 : 0), (i ? .11 + .06 * f : .15 + .05 * f) * s, (i ? .35 + .4 * hash(i, 9) : .95) * s * (.55 + .85 * f), i % 3 ? [1, .5, .1] : [1, .78, .3], 1, { glow: 1, kind: FLAME }); }
  }

  return { SHAPES, SIZE, GLASS, FLAME, EDGE, LAMPS, TORCHES, HOUSE, STAGE, FIRE, STOVE, WHEEL, POND, PATHS, WARM, COLD, REST, bag, empty, box, ball, cone, limb, figure, stride, greet, beast, heron, flames, height, soil, inWay, build, clamp, mix, smooth, hash, noise, stray, exp };
})();
if (typeof module !== "undefined") module.exports = PARK;
