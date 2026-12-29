"use strict";
/* PETJADA, the figures: a body made of lofted tubes over a skeleton, worked out again for each picture, and the
   bright seams over it. Seen in the frames (A-): full of one colour, cut in thin level slices, paler skin, dark
   boots, seams along the limbs and a cross on the face. The letter of each figure is ours. */
(() => {
  const C = typeof module !== "undefined" ? require("./core.js") : CORE;
  const { mix, clamp, hash } = C, TAU = Math.PI * 2;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

  /* hands in metres for a body of 1.75 m: x to its right, y up, z ahead. e = how far the elbow goes out */
  const POSES = {
    rest: { r: [.27, .8, .06], l: [-.27, .8, .06] },
    hip: { r: [.2, 1.03, .07], l: [-.42, 1.06, .34], er: 1.6, el: .2, spread: .5 },
    open: { r: [.33, 1.1, .33], l: [-.27, .82, .1], er: .75, spread: 1 },
    both: { r: [.3, 1.08, .4], l: [-.3, 1.08, .4], spread: 1 },
    cross: { r: [-.13, 1.2, .23], l: [.13, 1.13, .25], er: .8, el: .8 },
    read: { r: [.12, 1.14, .38], l: [-.13, 1.12, .36], nod: .3 },
    reach: { r: [.16, 1.42, .58], l: [-.26, .85, .12] },
    hold: { r: [.12, 1.2, .36], l: [-.27, .8, .06], nod: .25 },
    show: { r: [.24, 1.36, .5], l: [-.36, 1.0, .3], spread: .6 },
    sit: { r: [.17, .8, .4], l: [-.17, .8, .4], sit: 1, nod: .1 },
    sitopen: { r: [.34, 1.0, .46], l: [-.18, .8, .4], sit: 1, spread: 1 },
  };
  function blend(poses) {
    const o = { r: [0, 0, 0], l: [0, 0, 0], er: 0, el: 0, spread: 0, nod: 0, sit: 0 };
    for (const k in poses) { const p = POSES[k], w = poses[k]; o.r = add(o.r, p.r, w); o.l = add(o.l, p.l, w); o.er += (p.er ?? .45) * w; o.el += (p.el ?? .45) * w; o.spread += (p.spread ?? 0) * w; o.nod += (p.nod ?? 0) * w; o.sit += (p.sit ?? 0) * w; }
    return o;
  }
  /* two bones from a to b; the joint goes towards pole */
  function bend(a, b, l1, l2, pole) {
    let d = sub(b, a), L = len(d); const max = (l1 + l2) * .995; if (L > max) { b = add(a, d, max / L); d = sub(b, a); L = max; }
    const n = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = unit(sub(pole, [n[0] * dot(pole, n), n[1] * dot(pole, n), n[2] * dot(pole, n)]));
    return [add(add(a, n, x), p, h), b];
  }

  const SKIN = 0, CLOTH = 1, DARK = 2, SIDES = 14;
  /* The shape is always the same list of rings, so the triangles are made once. */
  function make(who, person, opts = {}) {
    const { t = 0, talk = 0 } = opts, H = who.tall / 1.75, W = who.wide, seed = who.name.length * 7 + who.name.charCodeAt(0), pose = blend(person.poses);
    const rings = [], parts = [], seams = [];
    /* one tube: pts = [centre, rx, ry, zone] from end to end, side = where angle 0 is */
    const tube = (pts, side, rough = 1) => {
      const first = rings.length;
      pts.forEach(([c, rx, ry, zone, dir], i) => {
        const a = pts[Math.max(0, i - 1)][0], b = pts[Math.min(pts.length - 1, i + 1)][0], n = dir ?? unit(sub(b, a)), u = unit(sub(side, [n[0] * dot(side, n), n[1] * dot(side, n), n[2] * dot(side, n)])), v = cross(n, u);
        const j = 1 + (hash(seed + first * 3.7 + i * 1.31) - .5) * .17 * rough, off = (hash(seed + first * 1.9 + i * 2.77) - .5) * .011 * rough; rings.push({ c: add(c, u, off), u, v, rx: Math.max(.004, rx * j), ry: Math.max(.004, ry * j), zone });
      });
      parts.push([first, pts.length]); return first;
    };
    const edge = (r, a) => { const g = rings[r], c = Math.cos(a) * g.rx * 1.02, s = Math.sin(a) * g.ry * 1.02; return [g.c[0] + g.u[0] * c + g.v[0] * s, g.c[1] + g.u[1] * c + g.v[1] * s, g.c[2] + g.u[2] * c + g.v[2] * s]; };
    const along = (first, n, a, from = 0) => { const o = []; for (let i = from; i < n; i++) o.push(edge(first + i, a)); return o; };
    /* more rings between a few given ones, one each 3 or 4 cm: the slices of the figure */
    const fill = (keys, gap = .036) => { const out = []; for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1], n = keys.length > 20 ? 1 : Math.max(1, Math.round((opts.fine ?? 1) * a[4] || 1)); for (let k = 0; k < n; k++) { const q = k / n, s = q * q * (3 - 2 * q); out.push([lerp(a[0], b[0], q), mix(a[1], b[1], s), mix(a[2], b[2], s), a[3]]); } } out.push(keys.at(-1).slice(0, 4)); return out; };

    const v = person.v, step = person.d / .74 * Math.PI, breathe = Math.sin(t * 1.7 + seed) * .004, sway = talk * Math.sin(t * 3.1 + seed) * .02;
    const pelvis = mix(.93, .56, pose.sit) * H - Math.abs(Math.sin(step)) * .02 * v, lean = v * .05 + pose.sit * .04, P = [0, pelvis, 0];
    /* ---- body: one tube from the legs to the neck ---- */
    const up = (y, z) => [sway * y, pelvis + y * H, z + lean * y];
    const body = tube(fill([
      [up(-.07, 0), .1 * W, .085 * W, CLOTH, 2], [up(0, -.008), .168 * W, .122 * W, CLOTH, 3], [up(.12, 0), .15 * W, .108 * W, CLOTH, 3], [up(.24, .008), .15 * W, .108 * W + breathe, CLOTH, 4],
      [up(.37, .008), .172 * W, .122 * W + breathe, CLOTH, 2], [up(.44, 0), .183 * W, .115 * W, CLOTH, 2], [up(.5, -.008), .158 * W, .092 * W, CLOTH, 1], [up(.535, -.008), .108, .078, CLOTH, 1], [up(.56, 0), .066, .066, CLOTH, 1], [up(.62, .018), .058, .062, SKIN, 1],
    ]), [1, 0, 0]), nb = rings.length - body;
    /* ---- head ---- */
    const nod = pose.nod * .5 + talk * Math.sin(t * 4.3 + seed) * .05, tilt = [Math.sin(talk * Math.sin(t * 2.1 + seed) * .06), Math.cos(nod), Math.sin(nod)], base = up(.612, .02), hh = who.hair, head = (y, z = 0) => { const c = add(base, tilt, y * H); return [c[0], c[1] - z * Math.sin(nod), c[2] + z * Math.cos(nod)]; };
    const skull = tube([[head(-.035, .025), .02, .025], [head(-.015, .024), .047, .058], [head(.012, .02), .064, .078], [head(.045, .013), .076, .092], [head(.075, .004), .086 * hh, .104], [head(.105, -.004), .094 * hh, .114 * hh], [head(.135, -.01), .097 * hh, .12 * hh], [head(.165, -.013), .096 * hh, .12 * hh], [head(.195, -.016), .088 * hh, .112 * hh], [head(.222, -.018), .072 * hh, .094 * hh], [head(.245, -.018), .046 * hh, .064 * hh], [head(.256, -.018), .02, .03]].map((r) => [...r, SKIN]), [1, 0, 0], 1.15);
    /* ---- arms, with four fingers and a thumb ---- */
    const swing = (s) => Math.sin(step) * .2 * v * s;
    for (const s of [1, -1]) {
      const sh = up(.445, -.005); sh[0] += s * .176 * W; const aim = (s > 0 ? pose.r : pose.l).map((q) => q * H); aim[1] += mix(0, pelvis - .93 * H, 1) * (pose.sit > .5 ? 0 : 1); aim[2] += swing(s) + lean * .4; aim[1] += Math.abs(swing(s)) * .2;
      if (talk) { aim[0] += Math.sin(t * 2.6 + s + seed) * .03 * talk; aim[1] += Math.sin(t * 3.7 + s * 2) * .035 * talk * pose.spread; }
      const out = s > 0 ? pose.er : pose.el, [el, wr] = bend(sh, aim, .285 * H, .255 * H, [s * out, -.5, -.75]), fore = unit(sub(wr, el)), w = .9 + W * .1;
      const outer = unit([s, .25, -.15]), arm = tube(fill([[add(sh, [-s * .035, .034, 0]), .03, .04, CLOTH, 1], [add(sh, [-s * .004, .014, 0]), .058 * w, .064 * w, CLOTH, 1], [lerp(sh, el, .12), .064 * w, .067 * w, CLOTH, 3], [lerp(sh, el, .55), .052 * w, .054 * w, who.name[0] === "J" ? SKIN : CLOTH, 3], [el, .043 * w, .045 * w, who.name[0] === "B" ? CLOTH : SKIN, 2], [lerp(el, wr, .3), .043, .042, SKIN, 4], [wr, .026, .03, SKIN, 1], [add(wr, fore, .045), .02, .04, SKIN, 1], [add(wr, fore, .09), .017, .043, SKIN, 1], [add(wr, fore, .1), .008, .02, SKIN]]), outer), na = rings.length - arm;
      seams.push(along(arm, na - 2, 0, 1));
      const flat = rings[arm + na - 2].v, thick = rings[arm + na - 2].u, root = add(wr, fore, .085), curl = mix(.5, .08, pose.spread);
      for (let f = 0; f < 5; f++) {
        const thumb = f === 4, o = thumb ? -s * 1.35 : (f - 1.5) * .5, dir = unit(add(add(fore, flat, (thumb ? -s * .9 : (f - 1.5) * .16 * (.4 + pose.spread))), thick, -curl * .5)), l = thumb ? .055 : .078 - Math.abs(f - 1.4) * .008, p0 = add(add(root, flat, o * .024), fore, thumb ? -.05 : 0), p1 = add(p0, dir, l * .55), p2 = add(p1, unit(add(dir, thick, -curl)), l * .5);
        tube([[p0, .0095, .0095, SKIN], [p1, .0085, .0085, SKIN], [p2, .005, .005, SKIN]], thick, 0); seams.push([add(wr, fore, .01), p0, p1, p2]);
      }
    }
    /* ---- legs: the feet stay where they are put ---- */
    for (const s of [1, -1]) {
      const ph = step + (s > 0 ? 0 : Math.PI), hip = [s * .088 * W, pelvis - .02, 0], stand = [s * .1 + (s > 0 ? .015 : 0), .085, s > 0 ? .03 : -.03], sit = [s * .13, .085, .42], foot = lerp(stand, sit, pose.sit);
      foot[2] += Math.cos(ph) * .33 * v; foot[1] += Math.max(0, -Math.sin(ph)) * .11 * v;
      const [kn, an] = bend(hip, foot, .435 * H, .43 * H, [s * .12, 0, 1]), toe = Math.max(0, -Math.sin(ph)) * .3 * v, fw = [s * .16, -.12 - toe, 1], leg = tube(fill([[add(hip, [0, .05, 0]), .07 * W, .085 * W, CLOTH, 1], [hip, .09 * W, .1 * W, CLOTH, 5], [lerp(hip, kn, .5), .074 * W, .082 * W, CLOTH, 5], [kn, .055, .062, CLOTH, 4], [lerp(kn, an, .32), .055, .062, DARK, 5], [lerp(kn, an, .85), .037, .042, DARK, 1], [an, .04, .045, DARK, 1]]), [0, 0, 1]), nl = rings.length - leg;
      seams.push([edge(body + 3, s > 0 ? .9 : Math.PI - .9), ...along(leg, nl, 0, 1), add(an, unit(fw), .12)]);
      const f0 = add(an, [0, -.035, -.055]), F = unit(fw); tube([[f0, .02, .024, DARK, F], [add(f0, F, .03), .036, .042, DARK, F], [add(f0, F, .1), .042, .036, DARK, F], [add(f0, F, .17), .044, .025, DARK, F], [add(f0, F, .22), .034, .017, DARK, F], [add(f0, F, .235), .012, .008, DARK, F]], [1, 0, 0], .4);
    }
    /* ---- seams: middle of the front and of the back, shoulders, hips, and the cross of the face ---- */
    const front = -Math.PI / 2, rear = Math.PI / 2, at = (y) => { let b = body; for (let i = 0; i < nb; i++) if (Math.abs(rings[body + i].c[1] - pelvis - y * H) < Math.abs(rings[b].c[1] - pelvis - y * H)) b = body + i; return b; }, chest = at(.44), hips = at(.02), F = dot(rings[chest].v, [0, 0, 1]) > 0 ? rear : front, B = -F;
    for (const a of [F, B]) { seams.push(along(body, nb, a, 2)); const m = edge(at(.36), a); for (const s of [0, Math.PI]) seams.push([m, edge(chest, a + (s ? 1 : -1) * .75 * Math.sign(a)), edge(at(.47), s)]); for (const s of [0, Math.PI]) seams.push([edge(at(.12), a), edge(hips, a + (s ? 1 : -1) * .6 * Math.sign(a)), edge(hips, s)]); }
    const HF = dot(rings[skull + 5].v, [0, 0, 1]) > 0 ? rear : front; seams.push(along(skull, 9, HF, 1)); seams.push([-1, -.5, 0, .5, 1].map((q) => edge(skull + 4, HF + q)));

    /* ---- to the room: plan x, up, minus plan y ---- */
    const sn = Math.sin(person.a), cs = Math.cos(person.a), out = (p) => [person.x + cs * p[0] + sn * p[2], p[1], -(person.y - sn * p[0] + cs * p[2])], turnTo = (p) => [cs * p[0] + sn * p[2], p[1], -(-sn * p[0] + cs * p[2])];
    const verts = new Float32Array(rings.length * SIDES * 7); let k = 0;
    for (const g of rings) for (let i = 0; i < SIDES; i++) {
      const a = i / SIDES * TAU, c = Math.cos(a), s = Math.sin(a), l = [g.u[0] * c * g.rx + g.v[0] * s * g.ry, g.u[1] * c * g.rx + g.v[1] * s * g.ry, g.u[2] * c * g.rx + g.v[2] * s * g.ry], q = out(add(g.c, l)), n = turnTo(unit([g.u[0] * c / g.rx + g.v[0] * s / g.ry, g.u[1] * c / g.rx + g.v[1] * s / g.ry, g.u[2] * c / g.rx + g.v[2] * s / g.ry]));
      verts[k++] = q[0]; verts[k++] = q[1]; verts[k++] = q[2]; verts[k++] = n[0]; verts[k++] = n[1]; verts[k++] = n[2]; verts[k++] = g.zone;
    }
    /* seams are not straight in the frames: each point is some millimetres off */
    const lines = seams.map((l, i) => l.map((p, j) => out(add(p, [(hash(i * 9.1 + j * 3.3 + seed) - .5) * .012, (hash(i * 5.7 + j * 7.9 + seed) - .5) * .008, (hash(i * 2.3 + j * 1.7 + seed) - .5) * .006]))));
    const c = rings[at(.36)], tag = out(add(c.c, [0, 0, -(c.ry + .05)]));
    return { verts, parts, lines, head: out(head(.12)), chest: out(up(.36, 0)), tag, right: turnTo([1, 0, 0]), back: turnTo([0, 0, -1]), hand: null };
  }
  /* triangles: the tubes, closed at both ends */
  function triangles(parts) {
    const o = []; for (const [first, n] of parts) {
      for (let r = 0; r < n - 1; r++) for (let i = 0; i < SIDES; i++) { const a = (first + r) * SIDES + i, b = (first + r) * SIDES + (i + 1) % SIDES; o.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
      for (let i = 1; i < SIDES - 1; i++) { const a = first * SIDES, b = (first + n - 1) * SIDES; o.push(a, a + i + 1, a + i, b, b + i, b + i + 1); }
    }
    return new Uint16Array(o);
  }
  const BODY = { make, triangles, POSES, SIDES };
  if (typeof module !== "undefined") module.exports = BODY; else window.BODY = BODY;
})();
