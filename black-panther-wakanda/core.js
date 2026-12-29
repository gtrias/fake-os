"use strict";
/* What happens in GROTTO, without a page: the bones, the two waves, the talk, the sand and the people under it. */
(function (root) {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const toward = (v, to, step) => v < to ? Math.min(to, v + step) : Math.max(to, v - step);

  /* Times of the two gestures, from the two film loops of the source: 1.11 s to raise, 2.04 s to pull apart (A-). */
  const RAISE = 1.11, SPREAD = 2.04, HOLD = 1.6, BAD = 5;
  /* Three tones: how many waves fit in the box, and how high they are. [hers, where yours starts] */
  const TONES = [{ her: [3, .5], your: [5, .9] }, { her: [5.5, .8], your: [2.5, .4] }, { her: [2, .95], your: [4.5, .5] }];

  /* The sand. The table is a long hexagon: x from -1 to 1, z from -.67 to .67, z towards the visitor. */
  const NX = 128, NZ = 88, CELL = 2 / NX, LOOSE = .03, WALK = .058;
  const inside = (x, z, m = 0) => Math.abs(x) <= 1 - m && Math.abs(z) <= .67 - .288 * Math.abs(x) - m;
  const cell = (x, z) => { const i = Math.floor((x + 1) / CELL), j = Math.floor((z + NZ * CELL / 2) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
  const place = (c) => [(c % NX + .5) * CELL - 1, (Math.floor(c / NX) + .5) * CELL - NZ * CELL / 2];
  const AX = Float64Array.from({ length: NX * NZ }, (_, c) => place(c)[0]), AZ = Float64Array.from({ length: NX * NZ }, (_, c) => place(c)[1]);   // the places of all piles
  const RING_C = new Int32Array(NX * NZ), RING_W = new Float64Array(NX * NZ);   // the bank before a hand
  const wob = (x, z) => Math.sin(x * 7.1 + z * 3.3) * .5 + Math.sin(z * 11.7 - x * 4.1 + 1.7) * .3 + Math.sin(x * 19 + z * 17) * .2;

  /* Houses: x, z, width, depth, turn. in: people inside, as steps from the middle. */
  const HOUSES = [
    { x: -.70, z: -.12, w: .23, d: .18, a: .35 }, { x: -.36, z: -.32, w: .27, d: .19, a: .12, in: [[-.06, .01, 1], [.03, -.03, .72], [.08, .03, .62]] }, { x: .02, z: -.36, w: .24, d: .18, a: -.05 }, { x: .40, z: -.28, w: .26, d: .18, a: -.22 },
    { x: .71, z: -.05, w: .22, d: .19, a: -.5 }, { x: -.43, z: .15, w: .25, d: .19, a: .1 }, { x: .0, z: .22, w: .24, d: .18, a: .02 }, { x: .43, z: .19, w: .27, d: .19, a: -.15, in: [[-.05, -.01, .95], [.05, .02, 1]] },
  ];
  const inHouse = (h, x, z, m = 0) => { const c = Math.cos(h.a), s = Math.sin(h.a), u = (x - h.x) * c + (z - h.z) * s, v = -(x - h.x) * s + (z - h.z) * c; return Math.abs(u) <= h.w / 2 + m && Math.abs(v) <= h.d / 2 + m ? [u, v] : null; };
  const BOAT = { x: -.40, z: .02, half: .36, beam: .125, dock: .33, people: [[-.16, .03, 1], [-.05, -.04, .95], [.05, .035, .7], [.13, -.02, 1]], deck: [-.24, .20, .085] };
  const roadZ = (x) => .13 + .06 * Math.sin(x * 2.6 + .4);
  const ROAD = { crew: -.86, people: [[.10, .02], [.52, -.03]] };

  const PLACES = {
    flat: { base: () => .03, extra: (x, z) => .008 * wob(x * 1.3, z * 2.2) },
    valley: { base: (x, z) => { const back = smooth(.12, -.6, z) * (.17 + .05 * Math.sin(x * 3.1 + 1)) + .05 * smooth(.28, .5, z), lake = smooth(1.15, .75, Math.hypot((x - .52) / .34, (z - .10) / .19)); return Math.max(.004, .035 + back * (1 - lake) + .012 * wob(x * 2, z * 2) * (1 - lake) - .03 * lake); },
      extra: (x, z) => smooth(.17, .04, Math.abs(x + .02 + (z + .1) * .25)) * smooth(-.62, -.45, z) * smooth(.24, .12, z) * (.045 + .02 * wob(x * 6, z * 6)) },
    town: { base: (x, z) => .03 + .07 * smooth(.1, -.6, z) + .006 * wob(x * 2, z * 2), extra: () => 0 },
    ferry: { wet: true, base: (x) => x > .74 ? .075 : .022, extra: (x, z) => x > .74 ? 0 : -.022 + .030 * smooth(-.03, .07, x - .055 * wob(3.1, z * 2.4)) * smooth(.74, .66, x) + .085 * smooth(.02, .14, x - .055 * wob(3.1, z * 2.4)) * smooth(.62, .5, x) * smooth(.62, .3, Math.abs(z)) * (1 + .18 * wob(x * 5, z * 5)) },
    road: { base: (x, z) => { const d = Math.abs(z - roadZ(x)); return .03 + .17 * smooth(-.02, -.52, z) + .02 * smooth(.09, .2, d) * (z < 0 ? 1 : -.6) + .005 * wob(x * 3, z * 3) * smooth(.08, .14, d); }, extra: (x, z) => smooth(-.36, -.16, x) * smooth(.84, .66, x) * smooth(.66, .54, z) * smooth(-.6, -.34, z) * (.115 + .02 * wob(x * 6, z * 6)) },
    home: { base: () => .035, extra: (x, z) => .006 * Math.sin(Math.hypot(x, z * 1.2) * 42) * smooth(1, .2, Math.hypot(x, z)) },
  };
  /* Everybody who is looked for: where, and how tall. */
  const PEOPLE = [...HOUSES.flatMap((h, i) => (h.in || []).map(([u, v, k]) => ({ at: "town", x: h.x + u * Math.cos(h.a) - v * Math.sin(h.a), z: h.z + u * Math.sin(h.a) + v * Math.cos(h.a), k, house: i }))),
    ...BOAT.people.map(([u, v, k]) => ({ at: "ferry", x: BOAT.x + u, z: BOAT.z + v, k })), ...ROAD.people.map(([x, z]) => ({ at: "road", x, z: roadZ(x) + z, k: 1 }))];
  const SITES = ["town", "ferry", "road"];

  /* Towards the rim every shape runs out into flat sand. */
  const shore = (x, z) => smooth(.0, .13, Math.min(1 - Math.abs(x), .67 - .288 * Math.abs(x) - Math.abs(z)));
  const hard = (name, x, z) => { const e = shore(x, z); return .022 + (PLACES[name].base(x, z) - .022) * e; }, extra = (name, x, z) => PLACES[name].extra(x, z) * (PLACES[name].wet ? 1 : shore(x, z));

  class Sand {
    constructor() { this.hard = new Float32Array(NX * NZ); this.loose = new Float32Array(NX * NZ); this.fall = new Float32Array(NX * NZ); this.off = new Uint8Array(NX * NZ); this.live = new Uint8Array(NX * NZ); for (let c = 0; c < this.live.length; c++) this.live[c] = +inside(AX[c], AZ[c], .005); this.many = this.live.reduce((n, v) => n + v, 0); this.set("flat"); }
    set(name) { this.name = name; for (let c = 0; c < this.hard.length; c++) { const x = AX[c], z = AZ[c]; this.hard[c] = hard(name, x, z); this.loose[c] = Math.max(0, LOOSE + extra(name, x, z)); } this.fall.fill(0); this.off.fill(0); this.pour = 0; this.boat = 0; this.busy = 0; this.moved = true; }
    height(x, z) { const c = cell(x, z); return c < 0 ? 0 : this.hard[c] + this.loose[c]; }
    /* A hand goes over the sand at x, z, on its way in the direction dx, dz. */
    sweep(x, z, dx, dz, force = 1, reach = .085) {
      const n = Math.hypot(dx, dz) || 1, ux = dx / n, uz = dz / n, R = Math.ceil(reach * 1.7 / CELL), ci = Math.floor((x + 1) / CELL), cj = Math.floor((z + NZ * CELL / 2) / CELL); let load = 0, room = 0, far = 0;
      for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) { if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const c = j * NX + i; if (!this.live[c]) continue; const px = AX[c], pz = AZ[c], ex = px - x, ez = pz - z, d = Math.hypot(ex, ez) / reach;
        if (d < 1) { const t = Math.min(this.loose[c], force * .024 * (1 - d * d)); this.loose[c] -= t; load += t; if (d < .95) this.uncover(px, pz); } else if (d < 1.65) { const ahead = (ex * ux + ez * uz) / (d * reach), w = Math.max(0, .35 + ahead) * (1.65 - d); if (w > 0) { RING_C[far] = c; RING_W[far++] = w; room += w; } } }
      const heap = room > 0 ? load * .5 : 0; for (let i = 0; i < far; i++) this.loose[RING_C[i]] += heap * RING_W[i] / room; this.pour += load - heap;   // half stays as a bank, half runs out over the table
      this.busy = 1.2; this.moved = true; return load;
    }
    uncover(x, z) { if (this.name === "town") { if (!HOUSES.some((h) => inHouse(h, x, z, .02))) return; } else if (this.name === "ferry") { x -= this.boat; const u = x - BOAT.x, v = z - BOAT.z; if (u < BOAT.deck[0] - .03 || u > BOAT.deck[1] + .03 || Math.abs(v) > BOAT.deck[2] + .03) return; } else return; const c = cell(x, z); if (c >= 0) this.off[c] = 1; }
    open(x, z) { let n = 0, k = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const c = cell(x + i * CELL, z + j * CELL); if (c >= 0) { n++; k += this.off[c]; } } return k / n; }
    thick(x, z) { let m = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = cell(x + a * CELL, z + b * CELL); if (c >= 0) m = Math.max(m, this.loose[c]); } return m; }
    /* Grains slide down where the pile is too steep; roofs that were swept fall. */
    step(dt) {
      if (this.pour) { const each = this.pour / this.many; this.pour = 0; for (let e = 0; e < this.loose.length; e++) if (this.live[e]) this.loose[e] += each; }
      for (let c = 0; c < this.off.length; c++) if (this.off[c] && this.fall[c] < 1) { this.fall[c] = Math.min(1, this.fall[c] + dt / .75); this.moved = true; }
      if (this.busy <= 0) return; this.busy -= dt; this.moved = true; const steep = CELL * .85, { hard, loose, live } = this; let most = 0;
      for (let pass = 0; pass < 2; pass++) for (let j = 1; j < NZ - 1; j++) for (let i = 1, c = j * NX + 1; i < NX - 1; i++, c++) { if (!live[c]) continue; for (let d = 1; d <= NX; d += NX - 1) { const e = c + d; if (!live[e]) continue; const diff = hard[c] + loose[c] - hard[e] - loose[e]; if (diff > steep) { const t = Math.min(loose[c], (diff - steep) * .3); loose[c] -= t; loose[e] += t; if (t > most) most = t; } else if (diff < -steep) { const t = Math.min(loose[e], (-diff - steep) * .3); loose[e] -= t; loose[c] += t; if (t > most) most = t; } } }
      if (most < 2e-5) this.busy = 0;   // everything lies still
    }
    total() { let t = this.pour; for (const v of this.loose) t += v; return t; }
    /* The lightest way for a crew: free ground is quick, deep sand is slow. */
    way(from, to) {
      const a = cell(...from), b = cell(...to); if (a < 0 || b < 0) return null; const cost = new Float32Array(NX * NZ).fill(Infinity), prev = new Int32Array(NX * NZ).fill(-1), rows = [[a]]; cost[a] = 0;   // rows[n]: cells that cost n
      for (let n = 0; n < rows.length; n++) for (const c of rows[n] || []) { if (cost[c] !== n) continue; if (c === b) { const out = []; for (let e = b; e >= 0; e = prev[e]) out.push(place(e)); return out.reverse(); } const i = c % NX; for (const d of [1, -1, NX, -NX]) { const e = c + d; if ((d === 1 && i === NX - 1) || (d === -1 && !i) || e < 0 || e >= NX * NZ || !this.live[e]) continue; const k = n + 1 + (this.loose[e] > WALK ? 4 + Math.round(this.loose[e] * 150) : 0); if (k < cost[e]) { cost[e] = k; prev[e] = c; (rows[k] ||= []).push(e); } } } return null;
    }
    /* A crew digs in front of it, much slower than the hand, and carries the sand away over the whole table. */
    dig(x, z, dt) { let load = 0; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const e = cell(x + i * CELL, z + j * CELL); if (e < 0 || !this.live[e] || Math.hypot(i, j) > 5) continue; const t = Math.min(this.loose[e], dt * .07); this.loose[e] -= t; load += t; } this.pour += load; this.busy = Math.max(this.busy, .3); this.moved = true; }
  }

  const QUESTIONS = ["who", "where", "how"];
  class Game {
    constructor() { this.sand = new Sand(); this.reset(); }
    reset() { this.phase = "raise"; this.t = 0; this.clock = 0; this.raise = 0; this.raiseTo = 0; this.spread = 0; this.spreadTo = 0; this.pick = 4; this.wrong = -1; this.tone = 0; this.her = [...TONES[0].her]; this.your = [...TONES[0].your]; this.hold = 0; this.heal = 0; this.asked = []; this.said = ""; this.up = 0; this.beats = []; this.beaten = {}; this.site = ""; this.done = {}; this.seen = PEOPLE.map(() => 0); this.found = PEOPLE.map(() => false); this.hand = [0, .1]; this.down = false; this.stroke = null; this.spot = ""; this.crew = { x: ROAD.crew, z: roadZ(ROAD.crew), path: null, wait: 0, digs: false }; this.safe = PEOPLE.map(() => false); this.events = []; this.sand.set("flat"); }
    say(e) { this.events.push(e); }
    go(phase) { this.phase = phase; this.t = 0; this.say(phase); }
    get near() { const a = Math.abs(Math.log(this.your[0] / this.her[0])) / .9, b = Math.abs(this.your[1] - this.her[1]) / .8; return clamp(1 - Math.hypot(a, b)); }
    get count() { return this.found.filter(Boolean).length; }
    /* The hand goes up, 0 to 1. Let go before the top and the bones sink back. */
    lift(v) { if (this.phase === "raise") this.raiseTo = clamp(v); }
    pull(v) { if (this.phase === "spread") this.spreadTo = clamp(v); }
    choose(i) { if (this.phase === "find") { this.pick = clamp(i, 0, 8); this.wrong = -1; } }
    take(i = this.pick) { if (this.phase !== "find") return; this.pick = i; if (i !== BAD) { this.wrong = i; this.say("no"); return; } this.go("tune"); }
    /* One press on a button: a long step while the wave is far from hers, a short one near it. */
    nudge(right, up) { const a = Math.abs(Math.log(this.your[0] / this.her[0])) > .4 ? 1.3 : 1.09, b = Math.abs(this.your[1] - this.her[1]) > .25 ? .18 : .06; this.tune(this.your[0] * a ** right, this.your[1] + up * b); }
    tune(length, height) { if (this.phase !== "tune") return; this.your = [clamp(length, 1, 8), clamp(height, .08, 1)]; }
    wake() { if (this.phase === "whole") this.go("talk"); }
    ask(q) { if (this.phase !== "talk" || this.asked.includes(q)) return; this.asked.push(q); this.said = q; this.t = 0; this.say("word"); if (this.asked.length === 2) { this.phase = "rising"; this.t = 0; } }
    calm() { if (this.phase === "up") { this.go("talk"); this.said = "calm"; } }
    toSand() { if (this.phase === "talk" && this.asked.length === QUESTIONS.length) { this.go("table"); this.sand.set("flat"); } }
    beat(x = this.hand[0], z = this.hand[1]) {
      if (this.phase === "table") { this.beats = [{ t: 0, x: 0, z: 0 }]; this.go("valley"); this.sand.set("valley"); return; }
      if (!["valley", ...SITES, "home"].includes(this.phase)) return; this.beats.push({ t: 0, x, z }); if (this.beats.length > 3) this.beats.shift(); this.beaten[this.phase] = true; this.say("beat");
    }
    enter(site) { if (this.phase !== "valley" || this.done[site] || !this.beaten.valley) return; this.site = site; this.beats = []; this.go(site); this.sand.set(site); this.down = false; if (site === "road") Object.assign(this.crew, { x: ROAD.crew, z: roadZ(ROAD.crew), path: null }); this.nextSpot(0); }
    leave() { if (!SITES.includes(this.phase)) return; this.beats = []; this.stop(); if (!this.done[this.phase]) PEOPLE.forEach((p, i) => { if (p.at === this.phase) this.found[i] = this.safe[i] = false; }); const all = SITES.every((s) => this.done[s]); this.site = ""; this.go(all ? "home" : "valley"); this.sand.set(all ? "home" : "valley"); }
    names() { if (this.phase === "home") this.go("glass"); }
    /* Moves the hand; when it is down it takes the sand with it. */
    move(x, z) { const [a, b] = this.hand; if (!inside(x, z, .03)) { const k = Math.min(1, .96 / Math.max(1e-6, Math.abs(x))); x *= k; const lim = .64 - .288 * Math.abs(x); z = clamp(z, -lim, lim); } this.hand = [x, z]; if (this.down && [...SITES, "table", "valley", "home"].includes(this.phase)) { const d = Math.hypot(x - a, z - b), n = Math.max(1, Math.ceil(d / .02)); for (let i = 1; i <= n; i++) this.sand.sweep(a + (x - a) * i / n, b + (z - b) * i / n, x - a, z - b, Math.min(1, d / n / .012)); } }
    /* The places where a hand has work to do, for a visitor who has two keys and not a mouse: [name, x, z, the way of the hand]. */
    spots() {
      const S = this.sand, lanes = (f, us, vs) => vs.flatMap((v, i) => (i % 2 ? [...us].reverse() : us).map((u) => f(u, v)));
      if (this.phase === "town") return HOUSES.flatMap((h, i) => S.open(h.x, h.z) > .55 ? [] : [["roof " + (i + 1), h.x, h.z, lanes((u, v) => [h.x + u * Math.cos(h.a) - v * Math.sin(h.a), h.z + u * Math.sin(h.a) + v * Math.cos(h.a)], [-h.w / 2, h.w / 2], [-.06, 0, .06])]]);
      const line = (x, a, b) => [[x, a], [x, b]], out = [];
      if (this.phase === "ferry") { const x = BOAT.x + S.boat - .02; if (PEOPLE.some((p, i) => p.at === "ferry" && !this.found[i])) out.push(["canvas", x, BOAT.z, lanes((u, v) => [x + u, BOAT.z + v], [-.20, .20], [-.06, 0, .06])]); for (let k = 0; k < 7; k++) { const q = .02 + k * .1; if (q > BOAT.x + S.boat + BOAT.half - .03 && Math.max(S.thick(q, -.04), S.thick(q, .02), S.thick(q, .08)) > .05) out.push(["way " + k, q, .02, line(q, -.08, .30)]); } }
      if (this.phase === "road") for (let k = 0; k < 12; k++) { const x = -.32 + k * .1, z = roadZ(x); if (Math.max(S.thick(x, z), S.thick(x, z - .03)) > WALK) out.push(["way " + k, x, z, line(x, z - .10, z + .28)]); }
      return out;
    }
    /* Lays the hand over the next of these places. */
    nextSpot(by = 1) { this.stop(); const all = this.spots(); if (!all.length) return; const i = all.findIndex((s) => s[0] === this.spot), to = by && i >= 0 ? (i + by) % all.length : by ? this.after(all) : 0; [this.spot] = all[to]; this.hand = [all[to][1], all[to][2]]; }
    after(all) { const i = all.findIndex((s) => s[1] > this.hand[0] + .01); return Math.max(0, i); }   // the last place is done and gone: go on from the hand
    /* Sweeps the place under the hand, or a small round where the hand was put by itself. When a place is done, the hand goes on to the next one. */
    sweepHere() { if (!SITES.includes(this.phase)) return; this.stop(); const [x, z] = this.hand, s = this.spots().find((q) => Math.hypot(q[1] - x, q[2] - z) < .02); this.stroke = s ? s[3].length > 2 ? [...s[3]] : [...s[3], ...[...s[3]].reverse(), ...s[3]] : [[x - .07, z - .04], [x + .07, z - .04], [x + .07, z + .04], [x - .07, z + .04]]; this.home = [x, z]; this.hand = this.stroke.shift(); this.press(true); }
    stop() { if (this.stroke) this.hand = this.home; this.stroke = null; this.down = false; }
    press(on) { this.down = on; if (on) this.sand.sweep(...this.hand, 0, 0, .6); }
    /* How bright a person shows through the sand now: 1 when found, or for a moment when the ring of a beat has passed. */
    glow(i) { const p = PEOPLE[i]; if (this.phase !== p.at) return 0; let g = this.seen[i]; const x = p.x + (p.at === "ferry" ? this.sand.boat : 0); for (const b of this.beats) { const a = b.t - Math.hypot(x - b.x, p.z - b.z) / RING; if (a > 0) g = Math.max(g, Math.min(1, a * 6) * Math.exp(-a * .55)); } return g; }
    step(dt) {
      this.t += dt; this.clock += dt; const S = this.sand;
      this.raise = toward(this.raise, this.phase === "raise" ? this.raiseTo : 1, dt / RAISE); if (this.phase === "raise" && this.raise >= .995) { this.raise = 1; this.go("spread"); }
      this.spread = toward(this.spread, this.phase === "raise" ? 0 : this.phase === "spread" ? this.spreadTo : 1, dt / SPREAD); if (this.phase === "spread" && this.spread >= .995) { this.spread = 1; this.go("find"); }
      if (this.phase === "tune") { if (this.near > .9) this.hold = Math.min(1, this.hold + dt / HOLD); else this.hold = Math.max(0, this.hold - dt * .4); this.heal = (this.tone + this.hold) / TONES.length; if (this.hold >= 1) { this.hold = 0; this.tone++; if (this.tone >= TONES.length) { this.heal = 1; this.go("whole"); } else { this.her = [...TONES[this.tone].her]; this.your = [...TONES[this.tone].your]; this.say("tone"); } } }
      if (this.phase === "rising" && this.t > 3.2) this.go("up"); this.up = toward(this.up, this.phase === "up" ? 1 : 0, dt / .7);
      for (const b of this.beats) b.t += dt; this.beats = this.beats.filter((b) => b.t < 9); S.step(dt);
      for (let go = this.stroke ? dt * 1.1 : 0; go > 0 && this.stroke;) { const [x, z] = this.hand, [a, b] = this.stroke[0], d = Math.hypot(a - x, b - z); if (d <= go) { this.move(a, b); go -= d; this.stroke.shift(); if (!this.stroke.length) { this.stop(); if (!this.spots().some((s) => s[0] === this.spot)) this.nextSpot(); } } else { this.move(x + (a - x) / d * go, z + (b - z) / d * go); go = 0; } }
      if (SITES.includes(this.phase)) this.search(dt);
      PEOPLE.forEach((p, i) => { this.seen[i] = toward(this.seen[i], +this.found[i], dt / .5); });
    }
    search(dt) {
      const S = this.sand, mine = PEOPLE.map((p, i) => i).filter((i) => PEOPLE[i].at === this.phase);
      for (const i of mine) if (!this.found[i]) { const p = PEOPLE[i]; if (this.phase === "road" ? S.thick(p.x, p.z) < .065 : S.open(p.x, p.z) > .55) { this.found[i] = true; this.say("found"); } }
      if (this.phase === "ferry") { const bow = BOAT.x + S.boat + BOAT.half; let bar = 0; for (const u of [.0, .02, .04]) for (let z = -.05; z <= .10; z += .028) bar = Math.max(bar, S.thick(bow + u, z)); this.stuck = bar > .050; if (!this.stuck && S.boat < BOAT.dock) { S.boat = Math.min(BOAT.dock, S.boat + dt * .10); } this.docked = S.boat >= BOAT.dock - .001; if (this.docked) for (const i of mine) if (this.found[i]) this.safe[i] = true; }
      else if (this.phase === "road") { const c = this.crew; c.wait -= dt; const next = mine.filter((i) => this.found[i] && !this.safe[i]).sort((a, b) => PEOPLE[a].x - PEOPLE[b].x)[0]; if (next === undefined) c.path = null; else { if (c.wait <= 0) { c.wait = .3; c.path = S.way([c.x, c.z], [PEOPLE[next].x, PEOPLE[next].z]); } if (c.path && c.path.length) { let go = dt * .22; while (go > 0 && c.path.length) { const [x, z] = c.path[0], d = Math.hypot(x - c.x, z - c.z); if (S.loose[cell(x, z)] > WALK) { S.dig(x, z, dt); c.digs = true; break; } c.digs = false; if (d <= go) { c.x = x; c.z = z; c.path.shift(); go -= d; } else { c.x += (x - c.x) / d * go; c.z += (z - c.z) / d * go; go = 0; } } } if (Math.hypot(PEOPLE[next].x - c.x, PEOPLE[next].z - c.z) < .05) { this.safe[next] = true; this.say("safe"); } } }
      else for (const i of mine) this.safe[i] = this.found[i];
      if (!this.done[this.phase] && mine.every((i) => this.safe[i])) { this.done[this.phase] = true; this.say("done"); }
    }
  }
  const RING = 1.05;
  const api = { Game, Sand, HOUSES, BOAT, ROAD, PEOPLE, PLACES, SITES, QUESTIONS, TONES, BAD, RAISE, SPREAD, HOLD, NX, NZ, CELL, LOOSE, WALK, RING, inside, inHouse, hard, extra, cell, place, roadZ, wob, smooth, clamp, toward };
  if (typeof module !== "undefined") module.exports = api; else root.CORE = api;
})(typeof window !== "undefined" ? window : globalThis);
