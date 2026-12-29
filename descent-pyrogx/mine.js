"use strict";
/* The mine SKARN DEEP: rooms of six sides joined by those sides. Each room is a ring of four corners behind and one ahead;
   a new room grows out of any side of another, so a gallery can bend, sink, climb and roll. */
((root) => {
const { grain } = root.PIC ?? require("./pic.js");
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mid = (...p) => mul(p.reduce((a, b) => add(a, b)), 1 / p.length), lerp = (a, b, t) => add(mul(a, 1 - t), b, t);
const V = { add, sub, mul, dot, cross, len, unit, mid, lerp };
const BACK = 0, FRONT = 1, LEFT = 2, RIGHT = 3, TOP = 4, LOW = 5, SIDES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5], [0, 1, 5, 4], [3, 2, 6, 7]];
/* Axes for a way d: right, up. Left-handed: x right, y up, z ahead. */
const axes = (d, hint) => { let r = cross(hint, d); if (len(r) < .05) r = cross([0, 0, 1], d); if (len(r) < .05) r = cross([1, 0, 0], d); r = unit(r); return [r, cross(d, r)]; };
const turnAbout = (v, k, a) => add(add(mul(v, Math.cos(a)), cross(k, v), Math.sin(a)), k, dot(k, v) * (1 - Math.cos(a)));

class Mine {
  constructor() { this.v = []; this.rooms = []; this.doors = []; this.lamps = []; this.decals = []; this.path = new Map(); }
  point(p) { this.v.push(p); return this.v.length - 1; }
  room(back, front, o) { const id = this.rooms.length, r = { id, c: [...back, ...front], join: [-1, -1, -1, -1, -1, -1], look: o.look ?? "slate", amb: o.amb ?? .3, safe: !!o.safe, name: o.name }; this.rooms.push(r); r.mid = mid(...r.c.map((i) => this.v[i])); return id; }
  side(id, s) { return SIDES[s].map((k) => this.rooms[id].c[k]); }
  gate(id, s) { return mid(...this.side(id, s).map((i) => this.v[i])); }
  out(id, s) { const [a, b, c, d] = this.side(id, s).map((i) => this.v[i]), n = unit(cross(sub(c, a), sub(d, b))); return dot(n, sub(this.gate(id, s), this.rooms[id].mid)) < 0 ? mul(n, -1) : n; }
  ring(c, r, u, w, h, rough = 0) { return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b], i) => { const p = add(add(c, r, a * w / 2), u, b * h / 2), n = this.v.length + i; return this.point(rough ? p.map((x, k) => x + (grain(n, k, 77) - .5) * rough) : p); }); }
  first(c, w, h, long, o) { const x = [1, 0, 0], y = [0, 1, 0]; return this.room(this.ring(c, x, y, w, h), this.ring(add(c, [0, 0, long]), x, y, w, h), o); }
  /* The four corners of a side, in the order of a ring seen along the way out. */
  mouth(id, s) {
    const d = this.out(id, s), old = this.rooms[id], hint = Math.abs(d[1]) < .8 ? [0, 1, 0] : Math.abs(d[1]) > .8 && (s === FRONT || s === BACK) ? sub(this.v[old.c[0]], this.v[old.c[3]]) : mul(sub(this.gate(id, FRONT), this.gate(id, BACK)), -Math.sign(d[1]));
    const [r, u] = axes(d, unit(hint)), m = this.gate(id, s), at = (i) => { const q = sub(this.v[i], m); return Math.atan2(dot(q, u), dot(q, r)); };
    return { ring: [...this.side(id, s)].sort((a, b) => at(b) - at(a)), d, r, u, m };
  }
  grow(id, s, o = {}) {
    const { ring, d, r, u, m } = this.mouth(id, s), a = (o.yaw ?? 0) * Math.PI / 180, p = (o.pitch ?? 0) * Math.PI / 180, w0 = len(sub(this.v[ring[0]], this.v[ring[1]])), h0 = len(sub(this.v[ring[0]], this.v[ring[3]]));
    let e = turnAbout(d, u, a); let r1 = turnAbout(r, u, a); e = turnAbout(e, r1, -p); let u1 = cross(e, r1); const t = -(o.roll ?? 0) * Math.PI / 180; r1 = turnAbout(r1, e, t); u1 = turnAbout(u1, e, t);
    const c = add(add(add(m, unit(add(d, e)), o.len ?? 16), r, o.x ?? 0), u, o.y ?? 0), look = o.look ?? this.rooms[id].look;
    const n = this.room(ring, this.ring(c, r1, u1, o.w ?? w0, o.h ?? h0, o.rough ?? 0), { ...o, look }); this.join(id, s, n, BACK); return n;
  }
  join(a, s, b, t) { this.rooms[a].join[s] = b; this.rooms[b].join[t] = a; }
  /* A smooth gallery of n rooms from one mouth to another. */
  bridge(a, sa, b, sb, n, o = {}) {
    const A = this.mouth(a, sa), B = this.mouth(b, sb), P = A.m, Q = B.m, span = len(sub(P, Q)) * (o.pull ?? 1), T = mul(A.d, span), U = mul(B.d, -span);
    const at = (t) => { const t2 = t * t, t3 = t2 * t; return add(add(add(mul(P, 2 * t3 - 3 * t2 + 1), T, t3 - 2 * t2 + t), Q, -2 * t3 + 3 * t2), U, t3 - t2); }, way = (t) => t >= 1 ? mul(B.d, -1) : unit(sub(at(t + .01), at(t - .01)));
    const frames = []; let r = A.r; for (let i = 1; i <= n; i++) { const d = way(i / n); r = unit(sub(r, mul(d, dot(r, d)))); frames.push([d, r, cross(d, r)]); }
    /* The last ring is there already: find its best order and spread what is left of the roll. */
    const [, re, ue] = frames[n - 1], ang = (i) => { const q = sub(this.v[i], Q); return Math.atan2(dot(q, ue), dot(q, re)); }, end = [...B.ring].sort((x, y) => ang(y) - ang(x)), ids = [];
    let ring = A.ring; for (let i = 1; i <= n; i++) { const [, x, y] = frames[i - 1], next = i === n ? end : this.ring(at(i / n), x, y, o.w ?? 13, o.h ?? 13, o.rough ?? 0); const id = this.room(ring, next, { ...o, name: undefined }); ids.push(id); this.join(i === 1 ? a : ids[i - 2], i === 1 ? sa : FRONT, id, BACK); ring = next; }
    this.join(b, sb, ids[n - 1], FRONT); return ids;
  }
  door(a, s, pass) { const b = this.rooms[a].join[s]; this.doors.push({ a, s, b, t: this.rooms[b].join.indexOf(a), pass, open: 0, moving: false }); return this.doors.at(-1); }
  doorAt(id, s) { return this.doors.find((d) => d.a === id && d.s === s || d.b === id && d.t === s); }
  /* A lit strip on a side: at x, y (-1 … 1) of it, w by h. */
  strip(id, s, tex, w, h, x = 0, y = 0, light = 0) {
    const n = mul(this.out(id, s), -1), { r, u, m } = this.mouth(id, s), W = len(sub(this.v[this.side(id, s)[0]], this.v[this.side(id, s)[1]])) / 2, c = add(add(add(m, r, x * W), u, y * W), n, .15), R = mul(r, w / 2), U = mul(u, h / 2);
    this.decals.push({ room: id, tex, n, p: [add(sub(c, R), U), add(add(c, R), U), sub(add(c, R), U), sub(sub(c, R), U)] }); if (light) this.lamps.push({ room: id, p: add(c, n, 1.5), k: light }); return c;
  }

  /* ---- after the last room ---- */
  finish() {
    for (const r of this.rooms) { r.mid = mid(...r.c.map((i) => this.v[i])); r.planes = SIDES.map((_, s) => { const n = mul(this.out(r.id, s), -1), g = this.gate(r.id, s); return { n, g, k: dot(n, g) }; }); { const n = this.out(r.id, FRONT); r.thin = Math.abs(dot(n, sub(this.gate(r.id, FRONT), this.gate(r.id, BACK)))) < 1.5; } r.size = Math.max(...r.c.map((i) => len(sub(this.v[i], r.mid)))); }
    /* Walls: two triangles for a side, the same for the eye and for the hull. */
    for (const r of this.rooms) { r.walls = []; SIDES.forEach((_, s) => { if (r.join[s] < 0) { const [a, b, c, d] = this.side(r.id, s).map((i) => this.v[i]); r.walls.push([a, b, c, s], [a, c, d, s]); } }); }
    for (const r of this.rooms) { const near = this.near(r.id, 2); r.near = [...near.keys()]; }
    this.lamp = this.rooms.map((r) => this.lamps.filter((l) => this.near(r.id, 3).has(l.room)));
    return this;
  }
  near(id, far) { const seen = new Map([[id, 0]]), q = [id]; while (q.length) { const a = q.shift(), n = seen.get(a); if (n < far) for (const b of this.rooms[a].join) if (b >= 0 && !seen.has(b)) { seen.set(b, n + 1); q.push(b); } } return seen; }
  light(p, id) { let l = this.rooms[id].amb; for (const k of this.lamp[id]) { const d = len(sub(p, k.p)); l += k.k / (1 + d * d / 90); } return Math.min(1.2, l); }
  depth(p, id) { let m = Infinity; for (const w of this.rooms[id].planes) { const d = p[0] * w.n[0] + p[1] * w.n[1] + p[2] * w.n[2] - w.k; if (d < m) m = d; } return m; }
  /* The room a place is in, looked for from the room it was in; -1 in the rock. */
  locate(p, from, give = .4) { let best = -1, top = -give; if (this.depth(p, from) >= 0) return from; for (const id of this.rooms[from].near) { const d = this.depth(p, id); if (d > top) { top = d; best = id; } } return best; }
  shut(a, s) { const d = this.doorAt(a, s); return !!d && d.open < .75; }
  /* Free sight between two places. */
  sees(p, id, q, step = .6) {
    const d = sub(q, p), n = Math.ceil(len(d) / step); let at = id; for (let i = 1; i <= n; i++) { const was = at; at = this.locate(add(p, d, i / n), at); if (at < 0) return false; if (at !== was && this.doors.some((x) => x.open < .75 && (x.a === was && x.b === at || x.b === was && x.a === at))) return false; } return true;
  }
  /* Rooms from one to another, through doors that are open or that the passes open. */
  route(a, b, passes) {
    const key = a + ">" + b + ":" + passes.join(), old = this.path.get(key); if (old !== undefined) return old;
    const from = new Map([[a, -1]]), q = [a]; let out = null;
    while (q.length) { const x = q.shift(); if (x === b) { out = []; for (let i = b; i >= 0; i = from.get(i)) out.unshift(i); break; } this.rooms[x].join.forEach((y, s) => { if (y < 0 || from.has(y)) return; const d = this.doorAt(x, s); if (d && !passes.includes(d.pass)) return; from.set(y, x); q.push(y); }); }
    this.path.set(key, out); return out;
  }
  /* The places to pass on a route: the mouths and the middles, without the mouths that are only a whole wall. */
  stops(route) {
    const out = [], wide = (a, b) => { const q = this.side(a, this.rooms[a].join.indexOf(b)).map((i) => this.v[i]); return len(sub(q[0], q[2])); }, thin = (id) => this.rooms[id].thin;
    for (let i = 0; i + 1 < route.length; i++) { const [a, b, c, z] = [route[i], route[i + 1], route[i + 2], route[i - 1]], w = wide(a, b); if (!(thin(b) && c !== undefined && wide(b, c) < w || thin(a) && z !== undefined && wide(z, a) <= w)) out.push({ p: this.between(a, b), n: this.rooms[a].planes[this.rooms[a].join.indexOf(b)].n, id: b, mouth: true }); if (!thin(b)) out.push({ p: this.rooms[b].mid, id: b }); }
    return out;
  }
  between(a, b) { return this.gate(a, this.rooms[a].join.indexOf(b)); }
  way(route) { if (route.n !== undefined) return route.n; let n = 0; for (let i = 1; i < route.length; i++) { const g = this.between(route[i - 1], route[i]); n += len(sub(g, this.rooms[route[i - 1]].mid)) + len(sub(this.rooms[route[i]].mid, g)); } return route.n = n; }
  /* Pushes a ball out of the walls near it. Gives the place, and the hardest wall it met. */
  slide(p, id, r, v) {
    let hit = null, hard = 0; const tri = (a, b, c, room, s) => {
      const q = nearest(p, a, b, c), d = sub(p, q), l = len(d); if (l >= r || l < 1e-6) return; const n = mul(d, 1 / l), in_ = this.rooms[room].planes[s].n; if (dot(n, in_) < -.2) return;
      p = add(p, n, r - l); const k = -dot(v, n); if (k > hard) { hard = k; hit = { n, room, s }; } if (k > 0) v = add(v, n, k);
    };
    for (let pass = 0; pass < 2; pass++) { for (const i of this.rooms[id].near) for (const [a, b, c, s] of this.rooms[i].walls) tri(a, b, c, i, s); for (const d of this.doors) if (d.open < .75 && (this.rooms[id].near.includes(d.a) || this.rooms[id].near.includes(d.b))) { const q = this.side(d.a, d.s).map((i) => this.v[i]), flip = this.depth(p, d.a) > this.depth(p, d.b); const [room, s] = flip ? [d.a, d.s] : [d.b, d.t]; tri(q[0], q[1], q[2], room, s); tri(q[0], q[2], q[3], room, s); } }
    return { p, v, hit, hard };
  }
}
/* The nearest place of a triangle. */
function nearest(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return add(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return add(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return add(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)); const k = 1 / (va + vb + vc); return add(add(a, ab, vb * k), ac, vc * k);
}

/* ---------- SKARN DEEP ---------- */
function skarn() {
  const m = new Mine(), G = (id, s, o) => m.grow(id, s, o), wall = (id, s, w, h, x = 0, y = 0, look) => G(id, s, { len: .8, w, h, x, y, look }), P = {};
  /* the lock, and the hall behind it */
  P.lock = m.first([0, 0, 0], 16, 13, 20, { look: "plate", amb: .55, safe: true, name: "lock" });
  P.hall = G(wall(P.lock, FRONT, 46, 26, 0, 5, "slate"), FRONT, { len: 46, amb: .3, safe: true, name: "hall" });
  /* the top gallery: down and to the left, a niche for the foreman */
  let a = G(wall(P.hall, FRONT, 15, 12, -9, -6), FRONT, { len: 14 }); P.g1 = [a];
  for (const o of [{ yaw: -22, pitch: -10 }, { yaw: -20, pitch: -14, w: 17 }, { yaw: -14, pitch: 6, w: 14 }, { yaw: 12, pitch: 10, h: 14 }]) P.g1.push(a = G(a, FRONT, { len: 18, rough: 2.2, ...o }));
  P.niche1 = G(wall(P.g1[2], RIGHT, 10, 10, 0, -.5), FRONT, { len: 13, amb: .4 });
  P.works = G(wall(a, FRONT, 34, 22, 0, 2), FRONT, { len: 32, safe: true, amb: .32, name: "works" });
  P.bay = G(wall(P.works, LEFT, 14, 12, 0, -3, "bay"), FRONT, { len: 14, look: "bay", amb: .7, name: "bay" });
  /* blue door, the fall of rock, a niche in the roof */
  P.d1 = wall(P.works, FRONT, 12, 11, 3, -2, "plate"); a = G(P.d1, FRONT, { len: 10, look: "plate", amb: .4 }); m.door(P.d1, FRONT, "blue"); P.g2 = [a];
  for (const o of [{ yaw: 18, w: 14, h: 13, look: "slate", rough: 1 }, { yaw: 24, pitch: 10, roll: 12 }, { yaw: 20, pitch: 8, roll: 8 }, { yaw: 10, pitch: -8, roll: -19, w: 15, h: 15, rough: 0 }]) P.g2.push(a = G(a, FRONT, { len: 17, rough: 1.8, ...o }));
  P.niche2 = G(wall(P.g2[3], TOP, 10, 10), FRONT, { len: 14, amb: .4 });
  /* the shaft, straight down, and the hot hall under it */
  P.head = G(a, FRONT, { len: 17, w: 15, h: 15, safe: true, name: "head" }); a = G(P.head, LOW, { len: 16, w: 14, h: 14, look: "slate" }); P.shaft = [a];
  for (const o of [{ roll: 14, look: "slate" }, { roll: 14, look: "ember" }, { roll: 10, look: "ember" }]) P.shaft.push(a = G(a, FRONT, { len: 17, rough: 1.5, ...o }));
  P.hot = G(wall(a, FRONT, 52, 46, 0, 0, "ember"), FRONT, { len: 34, amb: .5, safe: true, name: "hot" });
  /* sides of the hot hall by their direction */
  const flat = [2, 3, 4, 5].filter((s) => Math.abs(m.out(P.hot, s)[1]) < .3), dirs = flat.map((s) => ({ s, d: m.out(P.hot, s) })), east = dirs.sort((x, y) => y.d[0] - x.d[0])[0].s, west = dirs.at(-1).s;
  /* steam: a dead end with two broken pipes */
  a = G(wall(P.hot, west, 14, 12, 0, 4), FRONT, { len: 14 }); P.steam = [a]; for (const o of [{ yaw: 16, pitch: 6 }, { yaw: 18, pitch: 8 }, { yaw: 10 }]) P.steam.push(a = G(a, FRONT, { len: 18, rough: 1.4, ...o })); P.niche3 = G(a, FRONT, { len: 13, w: 14, h: 12, amb: .4 });
  /* yellow door, the hauling road, the winch room */
  P.d2 = wall(P.hot, east, 16, 13, 0, 3, "plate"); a = G(P.d2, FRONT, { len: 14, w: 20, h: 15, look: "plate", amb: .4 }); m.door(P.d2, FRONT, "yellow"); P.road = [a];
  for (const o of [{ yaw: -6 }, { yaw: -12 }, { yaw: -12 }, { yaw: 6 }]) P.road.push(a = G(a, FRONT, { len: 21, ...o }));
  P.winch = G(wall(a, FRONT, 28, 18, 0, 1.5), FRONT, { len: 24, amb: .45, safe: true, name: "winch" });
  /* red door in the roof, and the chimney back up to the hall */
  P.d3 = wall(P.winch, TOP, 12, 12, 0, 0, "plate"); a = G(P.d3, FRONT, { len: 12, look: "plate", amb: .4 }); m.door(P.d3, FRONT, "red");
  P.d4 = wall(P.hall, TOP, 12, 12, 6, 0, "plate"); const b = G(P.d4, FRONT, { len: 12, look: "plate", amb: .4 }); m.door(P.d4, FRONT, "red");
  P.chimney = m.bridge(a, FRONT, b, FRONT, 11, { look: "violet", w: 14, h: 14, rough: 1.6, pull: 1.2, amb: .32 });
  P.niche5 = G(wall(P.chimney[5], RIGHT, 10, 10), FRONT, { len: 13, amb: .4 });

  /* lamps and marks */
  const roof = (id) => [0, 1, 2, 3, 4, 5].filter((s) => m.rooms[id].join[s] < 0).sort((x, y) => m.out(id, y)[1] - m.out(id, x)[1])[0], wallOf = (id, k = 0) => [0, 1, 2, 3, 4, 5].filter((s) => m.rooms[id].join[s] < 0 && Math.abs(m.out(id, s)[1]) < .6)[k];
  const lamp = (id, w = 7, h = 1.6, k = .8, s = roof(id)) => m.strip(id, s, "lamp", w, h, 0, 0, k);
  lamp(P.lock, 8, 2, .7); for (const x of [-.55, .25]) m.strip(P.hall, LEFT, "lamp", 9, 2, x, .3, .8); m.strip(P.hall, RIGHT, "lamp", 9, 2, 0, .3, .8); m.strip(P.hall, FRONT, "lamp", 2, 9, .3, -.1, .6);
  for (const i of [1, 3]) lamp(P.g1[i], 6, 1.4, .6); lamp(P.niche1, 3, 1, .6); m.strip(P.works, RIGHT, "lamp", 10, 2, 0, .2, .9); lamp(P.works, 8, 2, .7); lamp(P.g2[0], 5, 1.4, .5); lamp(P.g2[2], 5, 1.4, .5); lamp(P.niche2, 3, 1, .6, LEFT); lamp(P.head, 5, 1.4, .8); lamp(P.shaft[1], 5, 1.4, .6, LEFT); lamp(P.shaft[3], 5, 1.4, .6, RIGHT);
  for (const s of flat) if (m.rooms[P.hot].join[s] < 0) m.strip(P.hot, s, "lamp", 9, 2, 0, 0, .8); lamp(P.steam[1], 5, 1.4, .5); lamp(P.niche3, 4, 1.2, .8); for (const i of [0, 2, 4]) for (const x of [-.45, .45]) m.strip(P.road[i], roof(P.road[i]), "lamp", 2, 8, x, 0, .5); lamp(P.winch, 9, 2, .8, wallOf(P.winch)); lamp(P.niche5, 3, 1, .6);
  for (const i of [1, 4, 7, 9]) lamp(P.chimney[i], 5, 1.4, .6);
  m.strip(P.lock, BACK, "gate", 13, 11); m.lamps.push({ room: P.hot, p: add(m.rooms[P.hot].mid, [0, -14, 0]), k: .7 }, { room: P.bay, p: m.rooms[P.bay].mid, k: .8 });
  m.finish(); m.at = P; return m;
}

root.MINE = { Mine, skarn, V, SIDES, axes, BACK, FRONT, LEFT, RIGHT, TOP, LOW };
if (typeof module !== "undefined") module.exports = root.MINE;
})(typeof window !== "undefined" ? window : globalThis);
