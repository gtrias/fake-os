/* CALIU: the round. Who is in the park, how each one moves, the walk of the robot, the names it gives. No DOM, no WebGL. */
"use strict";
const ROUND = ((PARK, TEXTS) => {
  const { sin, cos, PI, hypot, atan2, min, max, abs, floor, round } = Math, { clamp, mix, smooth, hash, stray, height, REST, WARM, COLD, HOUSE, FIRE, STOVE, STAGE, POND } = PARK;
  const VISITORS = ["remei", "nil", "tomeu", "aniol", "berta"], KINDS = ["visitor", "machine", "fire", "animal"];
  const START = 20 * 60 + 58, DARK = 21 * 60 + 28, RATE = 6 / 60; // clock in minutes; six seconds of the park in one of yours
  const NEAR = 9, FAR = 20; // from here one can look longer; from here one can give a name
  const EYE = 1.9, GATE = [0, -27.5], CALM = { ...REST };
  const wrap = (a) => a - 2 * PI * round(a / (2 * PI));

  /* ---------- ways ---------- */
  const N = 80, cell = (x, z) => clamp(floor(x + 40), 0, N - 1) + N * clamp(floor(z + 40), 0, N - 1), place = (c) => [c % N - 39.5, floor(c / N) - 39.5];
  let shut; const isShut = () => shut ||= Uint8Array.from({ length: N * N }, (_, c) => (PARK.inWay(...place(c), .6) ? 1 : 0));
  const open = (x0, z0, x1, z1) => { const n = Math.ceil(hypot(x1 - x0, z1 - z0) * 3); for (let i = 1; i < n; i++) if (PARK.inWay(mix(x0, x1, i / n), mix(z0, z1, i / n), .5)) return false; return true; };
  const freeNear = (x, z) => { const s = isShut(); let best = -1, d = 1e9; for (let c = 0; c < N * N; c++) if (!s[c]) { const [a, b] = place(c), e = hypot(a - x, b - z); if (e < d) { d = e; best = c; } } return best; };
  /** The shortest way between two places round everything that stands there, as a list of points. */
  function way(x0, z0, x1, z1) {
    const s = isShut(), from = freeNear(x0, z0), to = freeNear(x1, z1), cost = new Int32Array(N * N).fill(1e9), back = new Int32Array(N * N).fill(-1), rows = [[from]]; cost[from] = 0;
    for (let k = 0; k < rows.length; k++) for (const c of rows[k] || []) {
      if (cost[c] !== k) continue; if (c === to) { k = rows.length; break; }
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const x = c % N + i, y = floor(c / N) + j, n = x + N * y; if ((!i && !j) || x < 0 || y < 0 || x >= N || y >= N || s[n] || (i && j && (s[c + i] || s[c + N * j]))) continue;
        const v = k + (i && j ? 14 : 10); if (v < cost[n]) { cost[n] = v; back[n] = c; (rows[v] ||= []).push(n); }
      }
    }
    const all = [[x1, z1]]; for (let c = to; c >= 0; c = back[c]) all.unshift(place(c)); if (PARK.inWay(x1, z1, .45)) all.pop();
    const out = []; let at = [x0, z0]; for (let i = 0; i < all.length;) { let j = all.length - 1; while (j > i && !open(...at, ...all[j])) j--; out.push(at = all[j]); i = j + 1; } return out;
  }

  /* ---------- who is there ---------- */
  const look = (top, legs, hair, more) => ({ top, legs, hair, ...more });
  const LOOK = {
    remei: look([.42, .16, .34], [.2, .18, .24], [.75, .74, .72]), nil: look([.86, .7, .16], [.16, .22, .44], [.3, .18, .1], { size: .72 }), tomeu: look([.2, .36, .32], [.22, .2, .2], [.18, .13, .1]),
    aniol: look([.72, .3, .2], [.3, .3, .26], [.5, .34, .18]), berta: look([.18, .3, .55], [.14, .14, .18], [.12, .09, .08]), sweeper: look([.45, .46, .46], [.4, .41, .42], [.3, .3, .3]), vendor: look([.75, .72, .64], [.25, .2, .18], [.35, .2, .12]),
  };
  const SEATS = [[17, .6], [17, 2.9], [17, 5.1], [17, 7.4], [19.4, .6], [19.4, 2.9], [19.4, 5.1], [19.4, 7.4]], SEAT_TOPS = [[.5, .2, .18], [.24, .3, .42], [.5, .44, .3], [.2, .36, .32], [.36, .22, .36], [.6, .56, .5], [.2, .2, .26], [.46, .3, .2]];
  const SIT = { hip: .5, footL: [-.13, .06, .46], footR: [.13, .06, .46] };
  const TURN = 8, HORSE = 4.3; // horses, and how far they stand from the middle

  /** A new evening. `night` 0 is the first one; later ones start later and change some places. */
  function make(night = 0) {
    const S = {
      night, t: 0, clock: START + min(night, 1) * 34, x: 2, z: 20.5, head: .06, pitch: .015, zoom: 1, sight: "colour", target: null, lock: false, path: null, after: null, phase: "round", looking: null,
      book: {}, found: [], spin: .6 + night, turning: 1, beat: 0, passed: {}, says: TEXTS.intro, news: 0, out: 0, turn: 0, go: 0, moved: false,
      seat: [5, 2, 4, 7, 0][night % 5], horse: [2, 5, 0, 6][night % 4], things: [], by: {},
    };
    const add = (id, kind, tall, stand, draw, move, more) => { const T = { id, kind, tall, stand, draw, move, x: 0, y: 0, z: 0, yaw: 0, state: "lost", wide: .45, ...more }; S.things.push(T); S.by[id] = T; S.book[id] = { said: [], looks: {}, done: false, at: 0 }; };
    const still = (x, z, yaw = 0) => (T) => { T.x = x; T.z = z; T.y = height(x, z); T.yaw = yaw; };

    const wall = height(.8, 34) + .7;
    add("remei", "visitor", .95, () => [1, 29.7], (b, T, t) => { const up = smooth(.35, .6, stray(t * .33, 2)), n = stray(t * .5, 3); PARK.figure(b, T.x, T.y - .5, T.z, T.yaw, { ...SIT, footL: [-.13, .1, .36], footR: [.13, .1, .36], left: [-.25, .56, .22], right: mix3([.25, .56, .22], [.1, 1.12, .28], up), turn: n * .5, lean: .06 + .03 * n, sway: .03 * stray(t * .4, 9) }, LOOK.remei); }, (T) => { T.x = .45; T.z = 34; T.y = wall; T.yaw = .5; }, { bias: -3 });
    add("dog", "animal", .5, () => [2.2, 29.9], (b, T, t) => dog(b, T, t, S.by.remei.state === "walk" ? S.by.remei.beat * 1.7 : 0), (T) => { const R = S.by.remei; if (R.state === "lost" || R.state === "greet") { T.x = 1.75; T.z = 34; T.y = wall; T.yaw = 1.1; } else { const k = R.yaw + 2.4; T.x = R.x + sin(k) * .9; T.z = R.z + cos(k) * .9; T.y = height(T.x, T.z); T.yaw = R.yaw; } });
    add("nil", "visitor", .8, () => { const T = S.by.nil, a = atan2(T.x, T.z) + (S.turning ? .27 * hypot(S.x - T.x, S.z - T.z) / 4 : 0); return [8.3 * sin(a), 8.3 * cos(a)]; }, (b, T, t) => { const w = smooth(.1, .5, stray(t * .45, 12)), a = sin(t * 7.3) * .1 * w; PARK.figure(b, T.x, T.y - .36, T.z, T.yaw, { hip: .5, footL: [-.26, .2, .1], footR: [.26, .2, .1], left: mix3([-.14, .84, .34], [-.62, 1.2 + a, .1], w), right: [.12, .86, .34], sway: -.1 * w + .05 * stray(t * .5, 15), turn: -.6 * w + .4 * stray(t * .4, 17), lean: .05 }, LOOK.nil); }, (T) => { const a = S.spin + S.horse / TURN * 2 * PI; T.x = HORSE * sin(a); T.z = HORSE * cos(a); T.y = 1.42 + bob(S.horse, S.spin); T.yaw = a + PI / 2; }, { near: 13 });
    const seated = (i) => still(SEATS[i][0], SEATS[i][1], PI / 2);
    add("tomeu", "visitor", 1.3, () => [23.4, 4], (b, T, t) => { const c = smooth(-.1, .2, stray(t * .4, 21)), k = smooth(.4, .7, stray(t * .31, 25)), g = .05 + .14 * abs(sin(t * 4.1 + stray(t * .3, 8) * 3)); PARK.figure(b, T.x, T.y, T.z, T.yaw, { ...SIT, left: mix3([-.18, .6, .3], [-g, .92, .34], c), right: mix3(mix3([.18, .6, .3], [g, .92, .34], c), [.12, 1.14, -.04], k), turn: 1.5 * stray(t * .27, 23), lean: .08 * stray(t * .3, 27), sway: .06 * stray(t * .36, 28) }, LOOK.tomeu); }, seated(S.seat));
    add("audience", "machine", 1.3, () => [23.4, 4], (b, T, t) => { const k = t % 2.5 / 2.5, g = .04 + .2 * abs(sin(k * 3 * PI)) * (k < .67), nod = max(0, sin((k - .67) * 3 * PI)); SEATS.forEach(([x, z], i) => { if (i !== S.seat) PARK.figure(b, x, 0, z, PI / 2, { ...SIT, left: [-g, .92, .34], right: [g, .92, .34], nod, lean: nod * .07 }, { top: SEAT_TOPS[i], legs: [.2, .18, .2], hair: SEAT_TOPS[(i + 3) % 8].map((v) => v * .5) }, { ...WARM, heart: 0 }); }); }, seated(S.seat === 6 ? 5 : 6));
    add("aniol", "visitor", 1.75, () => [-21.8, -1.4], (b, T, t) => { const l = smooth(-.1, .3, stray(t * .5, 31)), r = smooth(-.1, .3, stray(t * .43, 35)), w = sin(t * 6.1) * .14; PARK.figure(b, T.x, T.y, T.z, T.yaw, { ...REST, left: mix3(REST.left, [-.42 + w, 1.78, .1], l), right: mix3(REST.right, [.42 + w, 1.78, .1], r), sway: .05 * stray(t * .6, 36) }, LOOK.aniol); }, (T, t) => { T.x = -21.8 + .25 * stray(t * .2, 33); T.z = 4.9; T.y = 0; T.yaw = PI; }, { door: [-21.8, 1.9], hint: "glass" });
    add("berta", "visitor", 1.7, () => [17.4, -17.2], (b, T, t) => { const s = stray(t * .55, 41), h = smooth(-.3, .2, stray(t * .3, 44)); PARK.figure(b, T.x, T.y, T.z, T.yaw, { ...REST, footL: [-.12, .06 + max(0, s) * .1, 0], footR: [.12, .06 + max(0, -s) * .1, 0], left: mix3([-.1, 1.12, .2], [-.16, 1.02, .5], h), right: mix3([.1, 1.12, .2], [.16, 1.06, .5], h), sway: s * .09, turn: .3 * stray(t * .3, 45) }, LOOK.berta); }, still(22.7, -21.7, -1.3));
    add("sweeper", "machine", 1.75, () => [-10.4, 6.6], (b, T, t) => { const k = t % 1.5 / 1.5 * 2 * PI; PARK.figure(b, T.x, T.y, T.z, T.yaw, { ...PARK.stride(t % 1.5 / .75), left: [-.05 + .1 * sin(k), 1.12, .3], right: [.1 + .16 * sin(k), .82, .36] }, LOOK.sweeper, COLD); const c = cos(T.yaw), n = sin(T.yaw), g = (r, u, f) => [T.x + r * c + f * n, T.y + u, T.z + f * c - r * n]; PARK.limb(b, ...g(-.1 + .06 * sin(k), 1.3, .24), ...g(.2 + .3 * sin(k), .12, .62), .025, [.5, .36, .2], .2); PARK.box(b, ...g(.2 + .3 * sin(k), .08, .64), .2, .08, .06, [.6, .5, .26], .2, { turn: T.yaw }); }, (T, t) => { const k = t % 12 / 12; T.x = -13 + 6 * (k < .5 ? k * 2 : 2 - k * 2); T.z = 12; T.y = height(T.x, T.z); T.yaw = k < .5 ? PI / 2 : -PI / 2; });
    add("vendor", "machine", 1.75, () => [8.2, -10.6], (b, T, t) => { const k = t % 4 / 4, a = k * 4 * PI, bow = max(0, sin((k - .5) * 4 * PI)) * (k > .5 && k < .75); PARK.figure(b, T.x, T.y, T.z, T.yaw, { ...REST, left: [-.3, .95, .12], right: [.16 + .1 * cos(a), 1.02, .42 + .1 * sin(a)], turn: k < .5 ? .7 * sin(k * 4 * PI) : 0, nod: bow, lean: bow * .22 }, LOOK.vendor, COLD); }, still(11.1, -15.4, -.95));
    add("stove", "fire", 1.35, () => [9.6, -9.6], (b, T, t) => PARK.flames(b, T.x, .8, T.z, .75, t, 3), still(STOVE.x, STOVE.z), { wide: .3 });
    add("bonfire", "fire", 1.6, () => [21.4, -15.8], (b, T, t) => PARK.flames(b, T.x, .25, T.z, 1.7, t, 11), still(FIRE.x, FIRE.z), { wide: .8 });
    add("torch", "fire", 2.4, () => [-3, -30.6], (b, T, t) => { for (const [i, [x, z]] of PARK.TORCHES.entries()) PARK.flames(b, x, 1.5, z, .8, t, 21 + i * 7); }, still(...PARK.TORCHES[0]), { wide: .3, up: 1.4 });
    add("ponies", "animal", 1.4, () => [-17, -10.4], (b, T, t) => { [[0, 0, .9, .9, [.36, .24, .16]], [2, -2.6, 2.2, .82, [.62, .56, .46]], [-3.2, -1.4, -1.2, .95, [.22, .17, .15]]].forEach(([dx, dz, yaw, s, col], i) => { const go = stray(t * .14, 51 + i), x = -17 + dx + go * 1.1, z = -17 + dz + stray(t * .1, 61 + i) * .6; PARK.beast(b, x, 0, z, yaw + go * .5, s, col, { graze: smooth(-.2, .3, stray(t * .17, 71 + i)), step: go * 9, tail: stray(t * 1.3, 81 + i), ears: .1 + .04 * stray(t * 2, 91 + i) }); }); }, still(-17, -17), { wide: 1.6 });
    add("heron", "animal", 1.7, () => [10, 16.4], (b, T, t) => PARK.heron(b, T.x, T.y, T.z, T.yaw, t), still(17.9, 19.2, -1.9), { wide: .3 });
    for (const T of S.things) T.move(T, 0);
    return S;
  }
  const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], bob = (i, a) => .18 * sin(3 * a + i * 2.1);
  function dog(b, T, t, step) {
    const s = .52, c = cos(T.yaw), n = sin(T.yaw), wag = step ? .2 : smooth(-.2, .2, stray(t * .4, 13)), sit = step ? 0 : 1, col = [.3, .2, .13], g = (r, u, f) => [T.x + (r * c + f * n) * s, T.y + u * s, T.z + (f * c - r * n) * s], bone = (p, q, r, h) => PARK.limb(b, ...g(...p), ...g(...q), r * s, col, h), l = stray(t * .37, 14) * .15;
    bone([0, sit ? .22 : .62, -.36], [0, .74, .22], .2, .92); bone([0, .74, .18], [l, 1.08, .38], .13, .9); bone([l, 1.1, .3], [l * 1.6, 1.04, .74], .12, .9); for (const e of [-1, 1]) { bone([l + e * .1, 1.14, .32], [l + e * .15, 1.32, .27], .05, .8); const a = sin(step * PI + e) * .2 * (step ? 1 : 0); bone([e * .12, .6, .2], [e * .12, .03, .24 + a], .06, .7); bone([e * .14, .5 - sit * .3, -.34], [e * .16, .03, -.3 + sit * .2 - a], .07, .7); }
    bone([0, .3 + (1 - sit) * .35, -.42], [sin(t * 17) * .3 * wag, .55 + (1 - sit) * .4, -.72], .045, .6);
  }

  /** Every part that moves now, in one bag. `day` from 1 (light) to 0 (night). */
  function draw(S, b, day) {
    PARK.empty(b); const t = S.t, off = S.out, lamp = 1 - smooth(.35, .75, day);
    for (const T of S.things) {
      if (T.kind === "visitor" && T.state !== "lost") PARK.figure(b, T.x, T.y, T.z, T.yaw, T.state === "walk" ? PARK.stride(T.beat, { turn: .4 * stray(t * .4, T.seed), sway: .03 * stray(t, T.seed) }) : T.state === "gate" ? wave(t, T.seed) : PARK.greet(t, T.seed), LOOK[T.id]);
      else T.draw(b, T, t);
    }
    /* The turning part of the roundabout: floor lights, poles, eight cold horses. */
    PARK.limb(b, 0, .05, 0, 0, .4, 0, 5.4, [.4, .24, .2], .2);
    for (let i = 0; i < TURN; i++) { const a = S.spin + i / TURN * 2 * PI, x = HORSE * sin(a), z = HORSE * cos(a), y = .52 + bob(i, S.spin); PARK.limb(b, x, .4, z, x, 3.8, z, .04, [.85, .75, .4], .2); PARK.beast(COOL(b), x, y, z, a + PI / 2, .82, [[.85, .82, .76], [.62, .16, .14], [.16, .42, .48], [.82, .66, .3]][i % 4], { ears: .1 }); COOL(null); }
    const lit = off > 0 ? 0 : 1; for (let i = 0; i < 16; i++) { const a = S.spin + i / 8 * PI; PARK.ball(b, 5.7 * sin(a), 3.72, 5.7 * cos(a), .13, .13, .13, [1, .82, .5], mix(.24, .5, lit), { glow: lit }); }
    PARK.LAMPS.forEach(([x, z], i) => { const on = lamp * (off * PARK.LAMPS.length > i ? 0 : 1); PARK.ball(b, x, height(x, z) + 3.15, z, .2, .2, .2, [1, .86, .6], mix(.18, .7, on), { glow: on }); });
    { const on = off > .5 ? 0 : 1; PARK.ball(b, HOUSE.x + 1, 2.4, HOUSE.z - 2.2, .2, .16, .2, [1, .9, .66], .6, { glow: on }); PARK.ball(b, STAGE.x - 1, 4.5, STAGE.z, .2, .2, 1.6, [1, .85, .6], .6, { glow: on }); }
    /* Two puppets that bow in turns. */
    for (const [i, z] of [2.2, 5.6].entries()) { const k = (t + i * 2.5) % 5 / 5, bow = max(0, sin(k * 4 * PI)) * (k < .25); PARK.figure(b, STAGE.x - .2, 1, z, -PI / 2, { ...REST, left: [-.5, .9 + .5 * bow, .2], right: [.5, .9 + .5 * bow, .2], lean: bow * .4, nod: bow }, { top: i ? [.75, .6, .2] : [.2, .5, .55], legs: [.6, .55, .5], hair: [.8, .3, .1], size: .85 }, COLD); }
    /* The rim of the big wheel. */
    const W = PARK.WHEEL, w = t * .05; for (let i = 0; i < 12; i++) { const a = w + i / 6 * PI, e = w + (i + 1) / 6 * PI, x = W.x + W.r * cos(a), y = W.r + 2 + W.r * sin(a); PARK.limb(b, x, y, W.z, W.x + W.r * cos(e), W.r + 2 + W.r * sin(e), W.z, .16, [.2, .2, .22], .16); PARK.limb(b, W.x, W.r + 2, W.z, x, y, W.z, .07, [.2, .2, .22], .16); PARK.box(b, x, y - .7, W.z, .6, .5, .5, i % 2 ? [.6, .16, .14] : [.14, .44, .46], .17); if (lamp && !off) PARK.ball(b, x, y, W.z - .3, .2, .2, .2, [1, .8, .5], .4, { glow: lamp }); }
    return b;
  }
  /* Painted wood: the parts put after this keep the shape of an animal and none of its heat. */
  let from = null, bag = null; function COOL(b) { if (b) { bag = b; from = b.n.limb; return b; } const d = bag.data.limb; for (let i = from; i < bag.n.limb; i++) d[i * PARK.SIZE + 16] = .2; return null; }
  const wave = (t, seed) => { const w = smooth(-.3, .1, stray(t * .4, seed)), a = sin(t * (5 + hash(seed) * 3)) * .14; return { ...CALM, right: mix3(REST.right, [.4 + a, 1.72, .1], w), sway: .04 * stray(t * .5, seed + 2), turn: .5 * stray(t * .3, seed + 4) }; };

  /** The lights that fall on other things: x, y, z, reach, r, g, b, strength. */
  function lights(S, day, out) {
    let n = 0; const lamp = 1 - smooth(.35, .75, day), put = (x, y, z, reach, r, g, b, k) => { if (k > 0) out[n++] = [x, y, z, reach, r, g, b, k]; }, f = (i) => .8 + .4 * PARK.noise(S.t * 6, i);
    put(FIRE.x, 1.1, FIRE.z, 6, 1, .5, .18, 1.7 * f(1)); put(STOVE.x, 1.2, STOVE.z, 3, 1, .5, .18, f(2)); for (const [i, [x, z]] of PARK.TORCHES.entries()) put(x, 2, z, 5, 1, .52, .2, 1.1 * f(3 + i));
    if (S.out < .5) { put(HOUSE.x + 1, 2.4, HOUSE.z - 2.2, 5, 1, .92, .7, 2.2); put(STAGE.x - 2.4, 4.3, STAGE.z, 7, 1, .82, .56, 1.2); } if (!S.out) for (const a of [0, 2.1, 4.2]) put(5.4 * sin(a), 3.5, 5.4 * cos(a), 4.5, 1, .8, .5, .7);
    PARK.LAMPS.forEach(([x, z], i) => { if (S.out * PARK.LAMPS.length <= i) put(x, height(x, z) + 3.1, z, 4.5, 1, .84, .58, .95 * lamp); }); out.length = n; return out;
  }
  const day = (S) => 1 - smooth(START + 6, DARK, S.clock);

  /* ---------- what the robot does ---------- */
  const say = (S, text) => { S.says = text; S.news++; return S; };
  const eyeOf = (S) => [S.x, height(S.x, S.z) + EYE, S.z];
  const middle = (T) => T.y + (T.up || 0) + (T.tall - (T.up || 0)) / 2;
  const gap = (S, T) => hypot(T.x - S.x, T.z - S.z);
  const bearing = (S, T) => { const [, y] = eyeOf(S), d = gap(S, T); return { d, side: wrap(atan2(T.x - S.x, T.z - S.z) - S.head), rise: atan2(middle(T) - y, d) }; };
  /* Buildings that hide what is behind them. */
  const HIGH = [[STAGE.x + 1.6, STAGE.z, .4, 5], [-25, -28, 3, 1.6], [6, -19.6, 1, 1.4], [6, -24.4, 1, 1.4], [-6, -20, 1, 1.4], [-6, -27, 1, 1.4], [0, 0, .8, .8]];
  const seen = (S, T) => { const n = 24; for (let i = 1; i < n; i++) { const x = mix(S.x, T.x, i / n), z = mix(S.z, T.z, i / n); if (HIGH.some(([a, b, w, d]) => abs(x - a) < w && abs(z - b) < d) || height(x, z) > mix(eyeOf(S)[1], T.y + T.tall, i / n)) return false; } return true; };
  const todo = (S) => S.things.filter((T) => !S.book[T.id].done), free = (S) => { S.lock = false; S.looking = null; };
  const target = (S) => (S.target ? S.by[S.target] : null);
  /** What the big key does now. */
  function step(S) {
    if (S.phase === "end") return S.out >= 1 ? "book" : null; if (S.phase === "wait") return null; if (S.path) return "stop"; if (S.phase === "gate") return "gate";
    const T = target(S); if (!S.looked) return "next"; if (!T) return "other"; if (S.book[T.id].done) return "other"; if (gap(S, T) > (T.near || NEAR)) return "closer"; return S.looking === null && !S.book[T.id].looks[S.sight] ? "look" : "other";
  }
  const face = (S, id) => { free(S); S.path = null; S.target = id; S.lock = true; S.looked = true; };
  const describe = (S, T) => { const n = max(1, round(gap(S, T))), b = S.book[T.id]; return b.done ? `${TEXTS.things[T.id].name}, ${n} m` : `Something ${TEXTS.things[T.id].where}, ${n} m`; };
  function next(S) {
    const all = todo(S).filter((T) => !S.looked || T.id !== S.target); if (!all.length) return say(S, TEXTS.last);
    /* The nearest of those passed by least, so that nothing is ever out of reach of the big key. */
    const far = (T) => (S.passed[T.id] || 0) * 1000 + gap(S, T) + (T.bias || 0), T = all.reduce((a, b) => (far(a) <= far(b) ? a : b)); S.passed[T.id] = (S.passed[T.id] || 0) + 1;
    face(S, T.id); return say(S, `${describe(S, T)}. Go closer, or look at it from here.`);
  }
  function closer(S) { const T = target(S); if (!T) return S; S.looking = null; S.path = way(S.x, S.z, ...T.stand()); S.lock = true; return S; }
  function walkTo(S, x, z) { free(S); S.target = null; S.path = way(S.x, S.z, x, z); return S; }
  function longer(S) { const T = target(S); if (!T || S.path) return S; S.lock = true; S.looking = 0; return say(S, `You keep still and look. ${TEXTS.sight[S.sight]}`); }
  function sight(S, to = S.sight === "colour" ? "heat" : "colour") { if (to === S.sight) return S; S.sight = to; if (S.looking !== null) S.looking = 0; return say(S, TEXTS.sight[to]); }
  /** Says what the thing in front is. */
  function name(S, kind) {
    const T = target(S); if (S.phase !== "round" && S.phase !== "gate") return S; if (!T) return say(S, "Nothing is in front of you. Turn, or look for someone.");
    const b = S.book[T.id], w = TEXTS.things[T.id]; if (b.done) return say(S, `You know this one: ${w.name}.`); if (gap(S, T) > FAR) return say(S, "Too far away to say. Go closer.");
    b.said.push(kind); if (S.path) S.path = null; S.looking = null; if (kind !== T.kind) { S.clock += 3; return say(S, TEXTS.wrong[T.kind][kind]); }
    b.done = true; b.at = S.clock; say(S, w.right); if (kind !== "visitor") return S;
    S.found.push(T.id); S.clock += 4; T.seed = 100 + S.found.length * 7; T.beat = 0; T.state = "greet"; T.until = S.t + 3.4; if (T.id === "nil") S.turning = 0;
    if (T.door) [T.x, T.z] = T.door; if (T.id === "remei") { T.z = 33.2; T.y = height(T.x, T.z); } if (T.id === "nil") { const a = atan2(T.x, T.z); T.x = 6.4 * sin(a); T.z = 6.4 * cos(a); T.y = 0; } if (T.id === "berta") { T.x = 23.1; T.z = -19.6; }
    T.yaw = atan2(S.x - T.x, S.z - T.z); if (S.found.length === 5) { S.phase = "gate"; say(S, `${w.right} ${TEXTS.gateCall}`); } return S;
  }
  function gate(S) { free(S); S.target = null; S.path = way(S.x, S.z, ...GATE); S.after = "gate"; return S; }
  const stop = (S) => { S.path = null; S.after = null; return S; };
  /** The big key: always one useful thing to do. */
  const act = (S) => { const k = step(S); if (k === "next" || k === "other") next(S); else if (k === "closer") closer(S); else if (k === "look") longer(S); else if (k === "gate") gate(S); else if (k === "stop") stop(S); return k; };
  /** From the night desk to a place of the park. */
  function send(S, spot, label) { free(S); S.path = null; S.target = null; [S.x, S.z, S.head] = spot; S.pitch = 0; S.clock += 3; S.looked = true; return say(S, TEXTS.sent(label)); }

  /* ---------- time ---------- */
  function go(S, dx, dz) { const x = S.x + dx, z = S.z + dz; if (!PARK.inWay(x, z, .45)) { S.x = x; S.z = z; } else if (!PARK.inWay(x, S.z, .45)) S.x = x; else if (!PARK.inWay(S.x, z, .45)) S.z = z; }
  function follow(path, at, far) { while (path.length && far > 0) { const [x, z] = path[0], d = hypot(x - at.x, z - at.z); if (d <= far) { at.x = x; at.z = z; far -= d; path.shift(); } else { at.x += (x - at.x) / d * far; at.z += (z - at.z) / d * far; at.to = atan2(x - at.x, z - at.z); far = 0; } } }
  function tick(S, dt) {
    S.t += dt; if (S.phase !== "end") S.clock = min(S.clock + dt * RATE, 23 * 60 + 50);
    S.turning = S.turning && S.phase !== "end" ? 1 : 0; S.speed = (S.speed ?? .27) + ((S.turning ? .27 : 0) - (S.speed ?? .27)) * min(1, dt * 1.2); S.spin += S.speed * dt;
    for (const T of S.things) {
      if (T.kind !== "visitor" || T.state === "lost") { T.move(T, S.t); continue; }
      if (T.state === "greet" && S.t > T.until) { T.state = "walk"; T.path = way(T.x, T.z, -3 + 1.5 * VISITORS.indexOf(T.id), -34); }
      else if (T.state === "walk") { const pace = 2.3 + .25 * stray(S.t * .5, T.seed); follow(T.path, T, pace * dt); T.y = height(T.x, T.z); T.yaw += wrap((T.to ?? T.yaw) - T.yaw) * min(1, dt * 5); T.beat += pace * dt / .72; if (!T.path.length) { T.state = "gate"; T.yaw = 0; } }
    }
    const x0 = S.x, z0 = S.z, h0 = S.head;
    if (S.turn || S.go) { if (S.path) stop(S); free(S); S.head = wrap(S.head + S.turn * 1.15 * dt); const v = (S.go < 0 ? -1.6 : 2.8) * abs(S.go) * dt; if (S.go) go(S, sin(S.head) * v, cos(S.head) * v); S.pitch += (0 - S.pitch) * min(1, dt * 1.5); }
    if (S.path) {
      const at = { x: S.x, z: S.z, to: null }; follow(S.path, at, 4 * dt); S.x = at.x; S.z = at.z; if (at.to !== null) S.head = wrap(S.head + clamp(wrap(at.to - S.head) * 4 * dt, -2.4 * dt, 2.4 * dt)); S.pitch += (0 - S.pitch) * min(1, dt * 2);
      if (!S.path.length) { S.path = null; const T = target(S); if (T && S.lock && !S.book[T.id].done) say(S, `${describe(S, T)}. Look longer with both sights, then say what it is.`); }
    } else if (S.lock && target(S)) { const { side, rise } = bearing(S, target(S)); S.head = wrap(S.head + clamp(side * 5 * dt, -1.6 * dt, 1.6 * dt)); S.pitch += clamp((rise - S.pitch) * 5 * dt, -dt, dt); }
    if (S.after === "gate" && !S.path) { S.after = null; S.lock = false; S.target = null; S.phase = "wait"; }
    if (S.phase === "wait") { S.head = wrap(S.head + wrap(PI - S.head) * min(1, dt * 3)); S.pitch += (-.03 - S.pitch) * min(1, dt * 3); const late = VISITORS.filter((v) => S.by[v].state !== "gate").length; if (late !== S.late) { S.late = late; if (late) say(S, TEXTS.waiting(late)); } if (!late && abs(wrap(PI - S.head)) < .05) { S.phase = "end"; S.sight = "heat"; S.closed = S.clock; S.wait = 5; say(S, TEXTS.end); } }
    if (S.phase === "end") { S.wait -= dt; if (S.wait < 0) S.out = min(1, S.out + dt / 6); }
    /* Free eyes: whatever is near the middle of the picture is what you look at. */
    if (!S.lock && !S.path && (S.phase === "round" || S.phase === "gate")) { let best = null, k = 1; for (const T of S.things) { const { d, side } = bearing(S, T), a = abs(side) / (.06 + T.wide / d); if (d < FAR && a < k && seen(S, T)) { k = a; best = T.id; } } if (best !== S.target) { S.target = best; S.looking = null; } }
    if (S.looking !== null) { S.looking += dt; const T = target(S); if (!T) S.looking = null; else if (S.looking > 3.2) { const w = TEXTS.things[T.id], b = S.book[T.id]; S.looking = null; b.looks[S.sight] = true; say(S, `${S.sight === "heat" ? "Infrared" : "Full colour"}: ${w[S.sight]} ${T.hint && S.sight === "heat" ? "" : w.moves}${b.done || Object.keys(b.looks).length > 1 ? "" : " What is it?"}`); } }
    S.zoom += ((S.looking !== null || (S.lock && !S.path && target(S) && S.book[S.target].looks[S.sight]) ? 1.55 : 1) - S.zoom) * min(1, dt * 2.5);
    const far = hypot(S.x - x0, S.z - z0); S.beat += far / .8; S.moved = far > 1e-4 || abs(wrap(S.head - h0)) > 1e-4; return S;
  }
  /** What the round book says at the end. */
  function book(S) {
    const rows = S.things.map((T) => ({ id: T.id, name: TEXTS.things[T.id].name, kind: T.kind, ...S.book[T.id] })), right = rows.filter((r) => r.done && r.said.length === 1).length, named = rows.filter((r) => r.done).length;
    return { rows, named, right, wrong: rows.reduce((n, r) => n + r.said.length - (r.done ? 1 : 0), 0), closed: S.closed ?? S.clock };
  }
  const hour = (c) => `${String(floor(c / 60) % 24).padStart(2, "0")}:${String(floor(c % 60)).padStart(2, "0")}`;
  return { VISITORS, KINDS, START, EYE, NEAR, FAR, make, draw, lights, day, tick, step, act, next, closer, longer, sight, name, gate, stop, walkTo, face, free, send, book, hour, describe, bearing, middle, eyeOf, way, target, seen, say };
})(typeof PARK === "undefined" ? require("./world.js") : PARK, typeof TEXTS === "undefined" ? require("./texts.js") : TEXTS);
if (typeof module !== "undefined") module.exports = ROUND;
