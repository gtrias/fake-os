"use strict";
/* CALITJA, the recording: a bakery at four in the morning, drawn as a cloud of
   points. Own scene, own people, own objects.

   Every surface is sampled once into points. Each point carries three colours,
   one per layer; a small z-buffered rasteriser paints them as blocks, like the
   blocks of the frames p4_29_06 and p4_30_30 (A-). People are capsules whose
   joints follow the time of the recording, so any second can be drawn alone.

   Units are metres: x to the right, y up, z away from the camera. */

const SCENE = (() => {
  const END = 54;   /* seconds; the frames give 54 for the first recording: 00:22 at 40.7 % and 00:48 at 88.2 % (A-) */

  /* ---- deterministic noise: a frame of the recording is always the same ---- */
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  /* value of a list of [time, value] at t, eased between keys */
  function at(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) {
        const [t0, a] = keys[i - 1], [t1, b] = keys[i], k = ease((t - t0) / (t1 - t0));
        return Array.isArray(a) ? a.map((v, n) => mix(v, b[n], k)) : mix(a, b, k);
      }
    }
    return keys.at(-1)[1];
  }

  /* ---- colours ---- */
  const pack = (r, g, b) => (255 << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
  /* thermal ramp, matched to p4_47_40: deep blue, teal blue, lilac, orange, yellow (A-) */
  const HEAT = [[0, 3, 18, 32], [.2, 9, 58, 88], [.42, 20, 102, 142], [.55, 128, 104, 152], [.7, 222, 138, 92], [.82, 246, 186, 30], [1, 250, 222, 40]];
  function heat(h) {
    h = clamp(h);
    let i = 1;
    while (HEAT[i][0] < h) i += 1;
    const a = HEAT[i - 1], b = HEAT[i], k = (h - a[0]) / (b[0] - a[0]);
    return pack(mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k));
  }

  /* ---- point store ---- */
  const MAX = 90000;
  const X = new Float32Array(MAX), Y = new Float32Array(MAX), Z = new Float32Array(MAX), W = new Float32Array(MAX), H = new Float32Array(MAX);
  const VIS = new Uint32Array(MAX), THERM = new Uint32Array(MAX), GREY = new Uint8Array(MAX), REAL = new Uint32Array(MAX), TAG = new Uint8Array(MAX);
  let n = 0;
  const OVEN = [0, 1.15, 8.6], LAMP = [0.1, 2.5, 4.6];
  const tags = {};
  const tagOf = (name) => name ? (tags[name] ??= Object.keys(tags).length + 1) : 0;

  /* one point; s = [width, height] of its block, m = material */
  function dot(x, y, z, s, m, facing = 1) {
    if (n >= MAX) throw new Error("too many points");
    const i = n++;
    X[i] = x; Y[i] = y; Z[i] = z; W[i] = s[0]; H[i] = s[1]; TAG[i] = tagOf(m.tag);
    const oven = Math.hypot(x - OVEN[0], y - OVEN[1], z - OVEN[2]), lamp = Math.hypot(x - LAMP[0], y - LAMP[1], z - LAMP[2]);
    const glow = Math.exp(-oven / 1.5), light = (m.lit ?? .1) + 1.15 * Math.exp(-lamp / 1.7) + .8 * glow, grain = .55 + .9 * rnd() * rnd() + .15 * rnd();
    const [r, g, b] = m.color, own = m.glow || 0, k = (own || light) * grain * facing;
    /* stray cyan and orange blocks, as in p4_29_06 */
    const stray = rnd(), sr = stray > .985 ? 90 : 0, sb = stray < .02 ? 70 : 0;
    VIS[i] = pack(r * k + 60 * glow * grain + (sr * k), g * k + 26 * glow * grain + 4 + (sr + sb) * .6 * k, b * k + 4 + sb * k);
    REAL[i] = pack(r * (own || light * 1.5) * facing * (.93 + .1 * rnd()) + 70 * glow, g * (own || light * 1.5) * facing + 34 * glow, b * (own || light * 1.5) * facing + 10 * glow);
    const cold = m.heat ?? .3;
    THERM[i] = heat(m.solid ? cold - .3 * (1 - facing) + .05 * rnd() : cold + .62 * Math.exp(-oven / .95) + .07 * (rnd() - .5));
    GREY[i] = clamp((r + g + b) / 3 * light * facing * (.3 + 1.1 * rnd() * rnd()) * .8 + 520 * Math.exp(-Math.hypot(x * .6, (y - 1.5) * 1.3, z - 8.8) / 1.1) * (.55 + .45 * rnd()), 0, 255);
    return i;
  }
  /* a flat patch from corner o along u and v (vectors), with steps in metres */
  function patch(o, u, v, du, dv, m, skip) {
    const lu = Math.hypot(...u), lv = Math.hypot(...v), nu = Math.max(1, Math.round(lu / du)), nv = Math.max(1, Math.round(lv / dv));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = (i + .5) / nu, b = (j + .3 + .4 * rnd()) / nv;
      const p = [0, 1, 2].map((k) => o[k] + u[k] * a + v[k] * b);
      if (skip && skip(p)) continue;
      dot(...p, [lu / nu, lv / nv], m, m.wave ? .55 + .45 * Math.sin(i * 1.9) : 1);
    }
  }
  function box(x, y, z, w, h, d, m, step = .05) {
    patch([x, y, z], [w, 0, 0], [0, h, 0], step, step, m);
    patch([x, y, z], [0, 0, d], [0, h, 0], step, step, { ...m, color: m.color.map((c) => c * .6) });
    patch([x + w, y, z], [0, 0, d], [0, h, 0], step, step, { ...m, color: m.color.map((c) => c * .6) });
    patch([x, y + h, z], [w, 0, 0], [0, 0, d], step, step, { ...m, color: m.color.map((c) => c * 1.2) });
  }
  function ball(x, y, z, rx, ry, rz, m, count) {
    const s = Math.sqrt(4 * Math.PI * rx * ry / count) * 1.25;
    for (let i = 0; i < count; i++) {
      const v = 1 - 2 * (i + .5) / count, a = i * 2.39996, q = Math.sqrt(1 - v * v);
      dot(x + rx * q * Math.cos(a), y + ry * v, z + rz * q * Math.sin(a), [s, s], m, clamp(.55 + .45 * v - .25 * Math.sin(a) * q, .2, 1));
    }
  }

  /* ---- the room ---- */
  const inOven = (p) => Math.abs(p[0]) < 1.15 && p[1] > .8 && p[1] < 1.5;
  const inWindow = (p) => p[1] > 1 && p[1] < 2.45 && [[1.3, 2.9], [3.4, 5], [5.5, 7.1]].some(([a, b]) => p[2] > a && p[2] < b);
  const inDoor = (p) => p[2] > 6.3 && p[2] < 7.5 && p[1] < 2.3;
  patch([-5, 0, 9], [10, 0, 0], [0, 3.2, 0], .075, .055, { color: [40, 128, 112], heat: .4, wave: true, lit: .5 }, inOven);
  patch([-1.15, .8, 9.3], [2.3, 0, 0], [0, .7, 0], .05, .05, { color: [255, 170, 60], heat: 1, glow: 1 });
  patch([-1.35, .68, 8.9], [2.7, 0, 0], [0, .12, 0], .05, .04, { color: [210, 170, 110], heat: .85 });
  patch([-1.3, 1.5, 8.75], [2.6, 0, 0], [0, .12, .1], .05, .04, { color: [150, 150, 140], heat: .8 });
  patch([-5, 0, 0], [0, 0, 9], [0, 3.2, 0], .085, .06, { color: [46, 92, 84], heat: .32, lit: .32 }, inWindow);
  patch([5, 0, 0], [0, 0, 9], [0, 3.2, 0], .085, .06, { color: [40, 86, 88], heat: .3, lit: .32 }, inDoor);
  patch([-5, 0, 0], [10, 0, 0], [0, 0, 9], .09, .09, { color: [70, 84, 76], heat: .33 });
  patch([-5, 3.2, 0], [10, 0, 0], [0, 0, 9], .13, .13, { color: [16, 34, 34], heat: .24 });
  for (const z of [1.3, 3.4, 5.5]) for (const y of [1, 1.7, 2.45]) patch([-4.96, y, z], [0, 0, 1.6], [0, .05, 0], .05, .05, { color: [150, 120, 70], heat: .38 });
  /* outside the windows: a street lamp, a few lit panes */
  for (let i = 0; i < 260; i++) dot(-9 - rnd() * 3, .6 + rnd() * 2.6, 1 + rnd() * 7, [.07, .1], { color: [220, 150, 70], glow: rnd() * .8, heat: .1 });
  /* table, with a dark front so that it hides the legs behind it */
  box(-1.7, .86, 4.2, 3.4, .06, 1.1, { color: [190, 160, 120], heat: .4 }, .04);
  patch([-1.6, .1, 4.25], [3.2, 0, 0], [0, .76, 0], .05, .05, { color: [70, 56, 44], heat: .3 });
  for (let i = 0; i < 4; i++) ball(-1.25 + i * .32, .97, 4.62, .12, .07, .12, { color: [225, 205, 165], heat: .56 }, 90);   /* dough */
  box(-.15, .92, 4.95, .55, .02, .3, { color: [240, 235, 220], heat: .4 }, .035);   /* flour */
  /* sacks, shelf of loaves, crates */
  for (const [x, y, z] of [[-3.9, .35, 7.7], [-3.1, .35, 7.9], [-3.5, .95, 7.8], [-4.2, .35, 6.8]]) ball(x, y, z, .45, .36, .34, { color: [170, 150, 118], heat: .34 }, 520);
  for (const y of [.9, 1.45, 2]) {
    box(2.1, y, 8.45, 2.3, .04, .4, { color: [120, 88, 56], heat: .36 }, .05);
    for (let i = 0; i < 6; i++) ball(2.35 + i * .36, y + .14, 8.62, .16, .1, .15, { color: [205, 140, 70], heat: y < 1 ? .62 : .5 }, 70);
  }
  box(3.7, 0, 3.1, .9, .7, .8, { color: [90, 74, 56], heat: .3 }, .06);
  /* pendant lamps */
  for (const x of [-1.2, .1, 1.4]) {
    patch([x - .01, 2.6, 4.6], [.02, 0, 0], [0, .6, 0], .02, .05, { color: [90, 90, 90], heat: .4 });
    ball(x, 2.5, 4.6, .2, .1, .2, { color: [255, 214, 130], glow: .95, heat: .5 }, 130);
  }
  /* door: frame, and the small screen of the street camera beside it */
  for (const z of [6.3, 7.5]) patch([4.94, 0, z], [0, 0, .08], [0, 2.3, 0], .04, .05, { color: [190, 120, 60], heat: .4 });
  patch([4.94, 2.3, 6.3], [0, 0, 1.28], [0, .08, 0], .05, .04, { color: [190, 120, 60], heat: .4 });
  patch([4.9, 1.45, 5.35], [0, 0, .62], [0, .42, 0], .035, .035, { color: [120, 220, 235], glow: .8, heat: .55, tag: "screen" });
  patch([4.88, 1.4, 5.3], [0, 0, .72], [0, .05, 0], .04, .04, { color: [60, 70, 80], heat: .45, tag: "screen" });
  /* the tray in the mouth of the oven, and the ring of flour under the jar */
  box(-.55, .84, 8.75, 1.1, .05, .3, { color: [230, 190, 110], glow: .8, heat: .78, tag: "tray" }, .035);
  for (let i = 0; i < 70; i++) dot(.95 + .13 * Math.cos(i), .935, 4.75 + .13 * Math.sin(i), [.03, .02], { color: [255, 250, 235], glow: .9, heat: .5, tag: "ring" });
  const still = n;

  /* ---- things that move: local points, placed for each time ---- */
  const parts = [];
  /* a capsule from a to b, given by a function of the pose */
  function limb(who, a, b, r0, r1, m, count) {
    const from = n;
    for (let i = 0; i < count; i++) {
      const k = (i + .5) / count, ang = i * 2.39996, s = Math.sqrt(2 * Math.PI * (r0 + r1) / 2 * m.len / count) * 1.3;
      dot(0, 1.3, 4.4, [s, s], m, .45 + .55 * Math.abs(Math.sin(ang * .5 + .9)));
      X[n - 1] = k; Y[n - 1] = Math.cos(ang); Z[n - 1] = Math.sin(ang);
    }
    parts.push({ who, a, b, r0, r1, from, to: n });
  }
  const px = new Float32Array(MAX), py = new Float32Array(MAX), pz = new Float32Array(MAX);
  function person(who, c) {
    const skin = { color: c.skin, heat: .93, solid: true }, top = { color: c.top, heat: .84, solid: true }, low = { color: c.low, heat: .74, solid: true };
    limb(who, "neck", "crown", .085, .1, { ...skin, len: .3 }, 420);
    limb(who, "nape", "crown", .11, .115, { color: c.hair, heat: .72, solid: true, len: .24 }, 380);
    limb(who, "chest", "neck", .2, .1, { ...top, len: .3 }, 420);
    limb(who, "hips", "chest", .17, .215, { ...top, len: .45 }, 800);
    if (c.apron) limb(who, "apronLow", "apronTop", .14, .15, { color: c.apron, heat: .66, solid: true, len: .8 }, 520);
    for (const s of ["L", "R"]) {
      limb(who, "shoulder" + s, "elbow" + s, .068, .055, { ...top, len: .3 }, 240);
      limb(who, "elbow" + s, "hand" + s, .05, .04, { ...skin, len: .3 }, 220);
      limb(who, "hand" + s, "tip" + s, .045, .035, { ...skin, heat: .96, len: .1, tag: who === "oda" && s === "R" ? "cuff" : undefined }, 90);
      limb(who, "hip" + s, "knee" + s, .095, .07, { ...low, len: .45 }, 300);
      limb(who, "knee" + s, "foot" + s, .065, .05, { ...low, len: .45 }, 260);
    }
  }
  person("nil", { skin: [214, 150, 106], hair: [70, 60, 54], top: [220, 216, 200], low: [60, 72, 92], apron: [196, 84, 56] });
  person("oda", { skin: [170, 112, 80], hair: [40, 30, 40], top: [40, 118, 150], low: [70, 60, 80] });
  limb("bag", "a", "b", .17, .15, { color: [150, 96, 50], heat: .5, len: .3, tag: "bag" }, 420);
  limb("jar", "a", "b", .085, .085, { color: [225, 215, 180], glow: .9, heat: .9, solid: true, len: .22, tag: "jar" }, 220);
  limb("phone", "a", "b", .03, .03, { color: [130, 230, 240], glow: 1, heat: .62, len: .13, tag: "phone" }, 60);

  /* ---- what happens (own story) ---- */
  const nilWalk = [[0, [-.6, 5.75]], [21.5, [-.6, 5.75]], [24.5, [-.3, 7.9]], [33, [-.3, 7.9]], [35.6, [-.4, 5.75]], [END, [-.2, 5.75]]];
  const odaWalk = [[5, [5.6, 6.9]], [6, [4.6, 6.9]], [10.5, [1.75, 5.7]], [25.5, [1.75, 5.7]], [27, [1.35, 5.65]], [30.5, [1.35, 5.65]], [32, [1.9, 5.7]], [43.5, [1.9, 5.7]], [48.5, [4.6, 6.9]], [50, [5.8, 6.9]]];
  function pose(who, t) {
    const walk = who === "nil" ? nilWalk : odaWalk, [x, z] = at(walk, t), [x2, z2] = at(walk, t + .1), [x0, z0] = at(walk, t - .1);
    const go = Math.hypot(x2 - x0, z2 - z0) / .2, moving = clamp(go / .6);
    let turn;   /* 0 looks away from the camera, pi looks at it */
    if (who === "nil") turn = at([[0, Math.PI], [21.2, Math.PI], [22.2, 0], [33, 0], [34, Math.PI]], t);
    else turn = at([[5, -1.9], [10, -1.9], [11, -2.2], [31, -2.2], [42.5, -1.8], [44, 1.2]], t);
    const step = Math.sin(t * 7.5) * .3 * moving, breath = Math.sin(t * 1.7 + (who === "nil" ? 0 : 1)) * .008;
    const s = who === "nil" ? 1.04 : .98, c = Math.cos(turn), q = Math.sin(turn);
    /* f = forward, r = to the right of the body */
    const p = (r, y, f) => [x + (r * c + f * q) * s, y * s, z + (f * c - r * q) * s];
    const knead = who === "nil" && t < 21 ? Math.sin(t * 4.2) * .07 : 0, tray = who === "nil" ? at([[24, 0], [25, 1], [32, 1], [33, 0]], t) : 0;
    const reach = who === "oda" ? at([[26, 0], [27.6, 1], [28.6, 1], [30, .35], [31.5, 0]], t) : 0, call = who === "oda" ? at([[12, 0], [13, 1], [19, 1], [20, 0]], t) : 0;
    const lean = who === "nil" ? mix(.12, .2, tray) * (1 - moving) : .04 + .16 * reach;
    const j = {
      hips: p(0, .95, 0), chest: p(0, 1.34 + breath, lean), neck: p(0, 1.5 + breath, lean + .02), nape: p(0, 1.6 + breath, lean), crown: p(0, 1.71 + breath, lean + .05),
      apronLow: p(0, .6, .1), apronTop: p(0, 1.22, lean + .09),
    };
    for (const [n, d] of [["L", -1], ["R", 1]]) {
      const swing = step * d;
      j["shoulder" + n] = p(.2 * d, 1.42 + breath, lean);
      let hand = [.27 * d, .86, .08 - swing * .8], elbow = [.29 * d, 1.13, -.03 - swing * .3];
      const to = (k, h, e) => { hand = hand.map((v, i) => mix(v, h[i], k)); elbow = elbow.map((v, i) => mix(v, e[i], k)); };
      if (who === "nil") {
        to(1 - moving, [.13 * d, .98 + Math.max(0, knead * d), .52 + knead * d], [.3 * d, 1.12, .2]);
        to(tray, [.3 * d, .95, .55], [.34 * d, 1.1, .22]);
      } else {
        if (d > 0) to(reach, [-.02, 1, .55], [.24, 1.16, .26]);
        if (d < 0) to(call, [-.1, 1.12, .3], [-.3, 1.08, .06]);
        if (d < 0) to((1 - call) * .6, [-.25, .95, .1], [-.3, 1.15, -.06]);
      }
      j["elbow" + n] = p(...elbow); j["hand" + n] = p(...hand); j["tip" + n] = p(hand[0] * .92, hand[1] - .04, hand[2] + .08);
      j["hip" + n] = p(.1 * d, .93, 0); j["knee" + n] = p(.11 * d, .5, .05 + swing * .7); j["foot" + n] = p(.11 * d, .06, -.02 + swing * (moving ? 1.3 : 0));
    }
    j.bagA = p(-.3, .98, -.1); j.bagB = p(-.32, .72, -.1); j.mouth = p(0, 1.6, lean + .1);
    return j;
  }
  function world(t) {
    const nil = pose("nil", t), oda = pose("oda", t), jarOn = [.95, .93, 4.75];
    const h = oda.tipR, k = ease((t - 28) / .4), d = ease((t - 30) / 1.3), jar = jarOn.map((v, i) => mix(mix(v, [h[0], h[1] - .1, h[2]][i], k), [oda.bagA[0], .78, oda.bagA[2]][i], d));
    return { nil, oda, bag: { a: oda.bagA, b: oda.bagB }, jar: { a: jar, b: [jar[0], jar[1] + .2, jar[2]] }, phone: { a: oda.tipL, b: [oda.tipL[0], oda.tipL[1] + .13, oda.tipL[2]] }, inBag: t > 30.8 };
  }
  function place(t) {
    const w = world(t);
    for (const p of parts) {
      const a = w[p.who][p.a], b = w[p.who][p.b];
      let hide = (p.who === "oda" || p.who === "bag" || p.who === "phone") && a[0] > 5.05 || (p.who === "jar" && w.inBag) || (p.who === "phone" && (t < 12 || t > 20));
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, ux = dx / l, uy = dy / l, uz = dz / l;
      /* two axes across the limb */
      let ax = uz, ay = 0, az = -ux, al = Math.hypot(ax, az);
      if (al < .05) { ax = 1; az = 0; al = 1; }
      ax /= al; az /= al;
      const bx = uy * az - uz * ay, by = uz * ax - ux * az, bz = ux * ay - uy * ax;
      for (let i = p.from; i < p.to; i++) {
        const k = X[i], round = Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(k * 2 - 1) - .7) ** 2 / .09 * .75)), r = mix(p.r0, p.r1, k) * round;
        px[i] = hide ? 1e6 : a[0] + dx * k + (ax * Y[i] + bx * Z[i]) * r;
        py[i] = a[1] + dy * k + (ay * Y[i] + by * Z[i]) * r;
        pz[i] = a[2] + dz * k + (az * Y[i] + bz * Z[i]) * r;
      }
    }
    return w;
  }

  /* ---- the text of the recording ---- */
  const LINES = [
    [2, 6, "nil", "One more tray and I can sit down."],
    [8, 12, "oda", "Only me. I came in out of the rain."],
    [14.5, 18.5, "nil", "Mind the jar. That starter is older than both of us."],
    [20, 22, "oda", "Is something burning?"],
    [22.4, 25, "nil", "The tray!"],
    [34.5, 38, "nil", "Not a mark on it. You scared me."],
    [40, 44, "oda", "I should go. Good night, Nil."],
    [49, 53, "nil", "Oda? Where is the jar?"],
  ];
  const line = (t) => LINES.find(([a, b]) => t >= a && t < b);

  /* ---- clues ---- */
  const CLUES = [
    { id: "screen", layer: "visual", from: 8, to: 18, name: "DOOR SCREEN", kind: "STREET CAMERA", note: "The street is dry. A van waits with its lamps off.", camera: true, where: () => [4.9, 1.66, 5.66] },
    { id: "ring", layer: "visual", from: 32, to: 43, name: "RING OF FLOUR", kind: "TABLE", note: "Something round stood here a minute ago.", where: () => [.95, .94, 4.75] },
    { id: "cuff", layer: "visual", from: 38, to: 46, name: "FLOUR ON A CUFF", kind: "ODA", note: "She never touched the dough. She touched the table.", where: (w) => w.oda.tipR },
    { id: "tray", layer: "thermal", from: 16, to: 27, name: "OVEN TRAY", kind: "190 °C", note: "Nothing is burning, and nothing was.", where: () => [0, .9, 8.75] },
    { id: "bag", layer: "thermal", from: 31.5, to: 46, name: "SHOULDER BAG", kind: "27 °C", note: "Warm inside, like something alive. A starter is alive.", where: (w) => w.oda.bagA },
    { id: "phone", layer: "audio", from: 12, to: 20, name: "PHONE", kind: "MESSAGE", note: "The message is locked. Open it in the lock screen.", open: "The message says: “Do you have the jar?”", where: (w) => w.phone.b },
    { id: "engine", layer: "audio", from: 36, to: 52, name: "ENGINE", kind: "OUTSIDE", note: "A van starts in the street, before she says good night.", where: () => [4.95, 1.1, 6.9] },
  ];
  function sources(t, w) {
    const out = [[0, 1.1, 8.9, .3]], l = line(t);
    if (l) out.push([...w[l[2]].mouth, 1]);
    if (t >= 12 && t < 20) out.push([...w.phone.b, .8]);
    if (t >= 36 && t < 52) out.push([5.3, .9, 6.9, 1.2]);
    return out;
  }

  /* ---- the rasteriser ---- */
  const VW = 800, VH = 450, FOCAL = 520;
  let buf = null, depth = null, image = null;
  function project(p, cam, vw = VW, vh = VH) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const x = p[0] - cam.x, y = p[1] - cam.y, z = p[2] - cam.z, a = x * cy - z * sy, b = x * sy + z * cy, d = b * cp + y * sp;
    return { x: .5 + FOCAL * a / d / vw, y: .5 - FOCAL * (y * cp - b * sp) / d / vh, z: d };
  }
  /* mode: visual, thermal, audio or playback; marks: tag number -> packed colour */
  function render(ctx, t, cam, mode, { marks = {}, pulse = 0, tear = 0, dim = 1 } = {}) {
    const vw = ctx.canvas.width, vh = ctx.canvas.height;
    if (!image || image.width !== vw || image.height !== vh) {
      image = ctx.createImageData(vw, vh); buf = new Uint32Array(image.data.buffer); depth = new Float32Array(vw * vh);
    }
    buf.fill(mode === "thermal" ? pack(4, 20, 34) : mode === "audio" ? pack(6, 8, 7) : pack(8, 9, 8)); depth.fill(1e9);
    const w = place(t), color = mode === "thermal" ? THERM : mode === "playback" ? REAL : VIS;
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const full = mode === "thermal" || mode === "playback", fw = full ? 1.25 : mode === "audio" ? .62 : .66, fh = full ? 1.35 : mode === "audio" ? 1.15 : .82;
    const src = mode === "audio" ? sources(t, w) : [], marked = [];
    for (const k in marks) marked[k] = marks[k];
    for (let i = 0; i < n; i++) {
      const live = i >= still, x = (live ? px[i] : X[i]) - cam.x, y = (live ? py[i] : Y[i]) - cam.y, z = (live ? pz[i] : Z[i]) - cam.z;
      const b = x * sy + z * cy, d = b * cp + y * sp;
      if (d < .25) continue;
      const f = FOCAL / d, sx = vw / 2 + (x * cy - z * sy) * f, sy2 = vh / 2 - (y * cp - b * sp) * f;
      if (sx < -20 || sx > vw + 20 || sy2 < -20 || sy2 > vh + 20) continue;
      /* people stay closed, so that the room does not show through them */
      const bw = Math.min(26, W[i] * f * (live ? Math.max(1, fw) : fw)), bh = Math.min(26, H[i] * f * (live ? 1 : fh));
      let c;
      if (marked[TAG[i]] && (i * 7 & 3 || mode === "thermal")) c = marked[TAG[i]];
      else if (mode === "audio") {
        let g = 0, core = 0;
        for (const s of src) {
          const q = Math.hypot(x + cam.x - s[0], y + cam.y - s[1], z + cam.z - s[2]);
          g += s[3] * Math.exp(-q / 1.5) * (.5 + .5 * Math.sin(q * 9 - pulse * 5));
          if (s[3] > .3) core += .6 * Math.exp(-q * q * 9);
        }
        const v = GREY[i];
        c = pack(v * .9 + 200 * core, v * .97 + 190 * g + 150 * core, v * .88 + 95 * g);
      } else c = color[i];
      const fog = full ? clamp(1.12 - d / 26) : clamp(1.15 - d / 14);
      if (fog * dim < 1 && !marked[TAG[i]]) { const k = fog * dim; c = pack((c & 255) * k, (c >> 8 & 255) * k, (c >> 16 & 255) * k); }
      const x0 = Math.max(0, Math.round(sx - bw / 2)), x1 = Math.min(vw, Math.max(x0 + 1, Math.round(sx + bw / 2))), y0 = Math.max(0, Math.round(sy2 - bh / 2)), y1 = Math.min(vh, Math.max(y0 + 1, Math.round(sy2 + bh / 2)));
      for (let r = y0; r < y1; r++) for (let q = r * vw + x0, e = r * vw + x1; q < e; q++) if (d < depth[q]) { depth[q] = d; buf[q] = c; }
    }
    /* reading error: strips of the picture slip sideways (A-, dossier) */
    if (tear) for (let r = 0; r < vh;) {
      const h = 4 + Math.floor(rnd() * 34), off = Math.round((rnd() - .5) * 90 * tear);
      for (let q = r; q < Math.min(vh, r + h); q++) {
        const row = buf.slice(q * vw, (q + 1) * vw);
        for (let k = 0; k < vw; k++) buf[q * vw + k] = row[k - off] ?? 0xff000000;
      }
      r += h + Math.floor(rnd() * 40);
    }
    ctx.putImageData(image, 0, 0);
    return w;
  }
  return { END, CLUES, LINES, VW, VH, FOCAL, line, world, project, render, tags, points: () => n };
})();
if (typeof window !== "undefined") window.SCENE = SCENE;
