"use strict";
/* The rules, without a page: the ship PIT WREN, five people behind a fall of rock, and what stands in the way. */
((root) => {
const { skarn, V } = root.MINE ?? require("./mine.js"), { add, sub, mul, dot, cross, len, unit, lerp } = V;
const HULL = 2, TOP = 22, FULL = 200, TINT = { red: { add: [121, 0, 0], long: 1.65 }, violet: { add: [66, 0, 58], long: 1.1 }, yellow: { add: [59, 59, 27], long: 1.35 } };   // the tints and their times are measured
const PEOPLE = [
  { id: "maren", name: "MAREN TULL", short: "MAREN", work: "PUMP FITTER", at: "niche1", pass: "blue", line: "MAREN: GOOD TO SEE A LAMP. TAKE MY BLUE PASS." },
  { id: "corin", name: "CORIN BIRKETT", short: "CORIN", work: "DRILLER", at: "niche2", line: "CORIN: I KNOCKED IN THREES, AS THEY TAUGHT US." },
  { id: "ruta", name: "RUTA VOSS", short: "RUTA", work: "SURVEYOR", at: "niche3", pass: "yellow", line: "RUTA: HERE IS THE YELLOW PASS. MIND THE HAULERS." },
  { id: "ewan", name: "EWAN TOLLER", short: "EWAN", work: "WINCH HAND", at: "winch", pass: "red", line: "EWAN: THE RED PASS OPENS THE WAY UP." },
  { id: "perrin", name: "PERRIN AMORY", short: "PERRIN", work: "COOK", at: "niche5", line: "PERRIN: THE SOUP IS STILL WARM. MIND THE LID." },
];
const TELL = { rock: "ROCK ACROSS THE GALLERY. THE CUTTER OPENS IT.", steam: "STEAM AHEAD. FOAM STOPS IT, OR PASS IN A PAUSE.", hauler: "A LOST HAULER. TWO TONES OF THE HORN AND IT SITS." }, ACT = { rock: "Cut the rock", steam: "Foam the pipe", hauler: "Hush the hauler" };
const clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));

class Flight {
  constructor(mine) {
    this.m = mine ?? skarn(); for (const d of this.m.doors) { d.open = 0; d.moving = false; } this.m.path.clear();
    const m = this.m, P = m.at, room = (i) => m.rooms[i]; this.t = 0; this.state = "call"; this.sounds = []; this.lines = []; this.log = []; this.said = "";
    this.at = P.lock; this.p = [0, 0, 7]; this.r = [1, 0, 0]; this.u = [0, 1, 0]; this.f = [0, 0, 1]; this.v = [0, 0, 0]; this.spin = [0, 0, 0];
    this.field = 141; this.cells = 142; this.tool = "CUTTER"; this.store = "FLARE"; this.counts = { FLARE: 20, FOAM: 5 }; this.passes = []; this.tint = null; this.sore = 0; this.reload = 0; this.still = 0; this.auto = false; this.job = null; this.safe = P.lock; this.warned = new Set(); this.lost = 0; this.told = 0;
    this.people = PEOPLE.map((p) => { const id = P[p.at], r = room(id), way = unit(sub(r.mid, m.gate(id, 0))), low = this.floor(id, 2.1), wide = p.at === "winch" ? 5 : 0; return { ...p, room: id, p: Math.abs(way[1]) > .7 ? add(r.mid, way, 1.5) : add(add(low, way, wide ? 6 : 1.5), [1, 0, 0], wide), state: "waits" }; });
    this.rocks = []; for (const [id, k] of [[P.g2[2], 0], [P.chimney[7], 1]]) { const c = m.gate(id, 0), d = unit(sub(room(id).mid, c)), [r, u] = this.across(d); for (const [x, y, z, s] of [[-4.2, -3.4, 0, 4.6], [3.8, -3.6, 1, 4.9], [0, .2, .6, 5], [-4.4, 3.8, 1.2, 4.6], [4.4, 3.4, 0, 4.7]]) this.rocks.push({ room: id, heap: k, p: add(add(add(c, r, x), u, y), d, z + 2), size: s, hits: 2, turn: x + y * 3 }); }
    this.pipes = [P.steam[1], P.steam[3]].map((id, i) => { const c = room(id).mid, q = m.mouth(id, 1), s = [0, 1, 2, 3, 4, 5].filter((x) => room(id).join[x] < 0).sort((x, y) => dot(m.out(id, y), q.r) - dot(m.out(id, x), q.r))[i], g = m.gate(id, s), n = mul(m.out(id, s), -1); return { room: id, p: g, n, c, long: 12, phase: i * 1.7, shut: false }; });
    this.haulers = [[0, 2], [2, 4]].map(([a, b], i) => ({ from: P.road[a], to: P.road[b], room: P.road[i ? 4 : 2], p: this.floor(P.road[i ? 4 : 2], 2.4), f: [i ? -1 : 1, 0, 0], goal: i ? "from" : "to", state: "walks", hushed: 0, wait: 0 }));
    this.drops = [[P.g1[3], 0], [P.shaft[1], 0], [P.road[3], 1], [P.chimney[3], 0]].map(([id]) => ({ room: id, p: [...room(id).mid], gone: false })); this.lights = []; this.shots = []; this.bits = []; this.line = [];
  }
  floor(id, up = 2.2) { const m = this.m, low = m.rooms[id].planes.reduce((a, b) => b.n[1] > a.n[1] ? b : a); return add(low.g, low.n, up); }
  across(d) { let r = cross([0, 1, 0], d); r = len(r) < .1 ? [1, 0, 0] : unit(r); return [r, cross(d, r)]; }
  say(text, long = 0) { this.said = text; this.log.push(text); this.lines.push({ text, until: this.t + Math.max(3, 1.6 + text.length * .055, long) }); if (this.lines.length > 3) this.lines.shift(); }   // two to three seconds in the frames; a long line gets more
  sound(k) { this.sounds.push(k); }
  colour(k) { this.tint = { k, t: this.t }; }
  /* What is added to every colour now: a jump, then a straight fall. */
  get shade() { if (!this.tint) return null; const { add: a, long } = TINT[this.tint.k], n = 1 - (this.t - this.tint.t) / long; return n > 0 ? a.map((x) => x * n) : null; }

  /* ---- people ---- */
  get aboard() { return this.people.filter((p) => p.state === "aboard"); }
  get out() { return this.people.filter((p) => p.state === "out"); }
  get waiting() { return this.people.filter((p) => p.state === "waits"); }
  get goal() {
    if (this.goalAt === this.at && this.goalFor === this.waiting.length) return this.goalIs; let best = null; for (const p of this.waiting) { const r = this.m.route(this.at, p.room, this.passes); if (r && (!best || this.m.way(r) < best.way)) best = { who: p, room: p.room, p: p.p, way: this.m.way(r), route: r }; }
    if (!best) { const r = this.m.route(this.at, this.m.at.lock, this.passes); best = { who: null, room: this.m.at.lock, p: this.m.rooms[this.m.at.lock].mid, way: this.m.way(r), route: r }; }
    this.goalAt = this.at; this.goalFor = this.waiting.length; return this.goalIs = best;
  }
  /* The plate: three knocks, sooner when somebody is near. */
  get knock() { const g = this.goal; if (!g.who || this.state !== "fly") return false; const n = 1.3 + Math.min(1, g.way / 260) * 3.2, t = this.t % n; return t < .78 && t % .28 < .16; }

  /* ---- what the ship can do ---- */
  act() { const s = this.next; if (s.do === "again") return s; if (s.do === "read") { this.state = "sheet"; this.read = this.t; } else if (s.do === "board") this.start(); else if (s.do === "stop") { this.auto = false; this.job = null; this.say("YOU HAVE THE STICK."); } else if (s.do === "line") { this.auto = true; this.job = null; this.told = 0; this.say(this.goal.who ? "THE SHIP FOLLOWS THE LINE." : "THE SHIP FOLLOWS THE LINE OUT."); } else { this.job = { kind: s.do, what: s.what, t: this.t }; this.auto = true; } this.still = 0; return s; }
  start() { this.state = "fly"; this.began = this.t; this.sound("go"); this.say("PIT WREN IN THE LOCK. FIVE PEOPLE ARE KNOCKING.", 5); this.say("THE LIT LINE SHOWS THE WAY TO THE NEAREST ONE.", 6); }
  /* The next useful thing, for Enter and for the big button. */
  get next() {
    if (this.state === "call") return { do: "read", label: "Read the machine sheet" }; if (this.state === "sheet") return { do: "board", label: "Board the PIT WREN" }; if (this.state === "home") return { do: "again", label: "Go down again" };
    if (this.job) return { do: "stop", label: "Take the stick" }; const a = this.ahead; if (a) return { do: a.kind, what: a.what, label: ACT[a.kind] }; if (this.auto) return { do: "stop", label: "Take the stick" }; return { do: "line", label: this.goal.who ? "Follow the line" : "Follow the line out" };
  }
  /* What stands in the way, near and in sight. */
  get ahead() {
    if (this.aheadAt === this.t && this.aheadIs !== undefined) return this.aheadIs; let out = null; const near = this.goal.route.slice(0, 5), try_ = (kind, what, p, room, far) => { if (!out && near.includes(room) && len(sub(p, this.p)) < far && this.m.sees(this.p, this.at, p)) out = { kind, what, p }; };
    for (const r of this.rocks) try_("rock", r, r.p, r.room, 30); for (const h of this.haulers) if (!out && h.state !== "asleep" && len(sub(h.p, this.p)) < 46 && (h.state === "comes" || this.goal.route.slice(0, 8).includes(h.room)) && this.m.sees(this.p, this.at, h.p)) out = { kind: "hauler", what: h, p: h.p }; if (this.counts.FOAM) for (const s of this.pipes) if (!s.shut) try_("steam", s, add(s.p, s.n, .8), s.room, 27);
    this.aheadAt = this.t; return this.aheadIs = out;
  }
  pick(k) { if (k === "CUTTER" || k === "HUSH") this.tool = k; else this.store = k; this.sound("click"); }
  fire() {
    if (this.state !== "fly" || this.reload > 0) return false; const cost = this.tool === "CUTTER" ? 1 : 2; if (this.cells < cost) { this.reload = .8; this.say("NO ENERGY. THE CELLS FILL SLOWLY."); this.sound("no"); return false; } this.cells -= cost; this.reload = this.tool === "CUTTER" ? .22 : .5; this.still = 0;
    for (const x of this.tool === "CUTTER" ? [-1.5, 1.5] : [0]) { const p = add(add(this.p, this.r, x), this.u, -1), aim = unit(sub(add(this.p, this.f, 40), p)); this.shots.push({ kind: this.tool, p, at: this.m.locate(p, this.at), v: mul(aim, this.tool === "CUTTER" ? 95 : 60), life: 2 }); } this.sound(this.tool === "CUTTER" ? "cut" : "hush"); return true;
  }
  drop() {
    if (this.state !== "fly" || this.reload > 0) return false; if (!this.counts[this.store]) { this.say(this.store === "FOAM" ? "NO FOAM CANS LEFT." : "NO FLARES LEFT."); this.sound("no"); this.reload = .5; return false; }
    this.counts[this.store]--; this.reload = .4; this.still = 0; const p = add(this.p, this.u, -1); this.shots.push({ kind: this.store, p, at: this.m.locate(p, this.at), v: mul(unit(sub(add(this.p, this.f, 30), p)), 45), life: 4 }); this.sound("drop"); return true;
  }
  knockShip(n, k, text) { if (this.sore > 0) return; this.sore = 1.1; this.field = Math.max(0, this.field - n); this.colour("red"); this.sound("hit"); if (text) this.say(text); this.v = add(this.v, k, 1); if (this.field <= 0) this.tow(); }
  /* No end without a way on: the line pulls the ship back, everybody stays aboard. */
  tow() { this.lost++; const r = this.m.rooms[this.safe]; this.p = [...r.mid]; this.at = this.safe; this.v = [0, 0, 0]; this.field = 60; this.auto = false; this.job = null; this.goalAt = -1; this.say("THE FIELD IS DOWN. THE LINE PULLED YOU BACK.", 5); }

  /* ---- time ---- */
  step(dt, stick = {}) {
    this.t += dt; this.lines = this.lines.filter((l) => l.until > this.t); if (this.state !== "fly") return;
    this.sore -= dt; this.reload -= dt; const moved = ["yaw", "pitch", "roll", "ahead", "side", "lift"].some((k) => stick[k]); if (moved || stick.fire) { this.still = 0; if (this.auto) { this.auto = false; this.job = null; this.say("YOU HAVE THE STICK."); } } else this.still = this.auto ? 0 : this.still + dt;
    const s = this.auto ? this.pilot() : stick; if (stick.fire) this.fire(); this.move(dt, s); this.world(dt);
  }
  /* After half a minute without a hand on the stick the mine waits too, and nothing is drawn. */
  get moving() { return this.state === "fly" ? this.still < 30 || this.lines.length > 0 : this.state === "sheet" ? this.t - this.read < 16 : false; }
  move(dt, s) {
    const g = (x) => clamp(x ?? 0), k = 1 - Math.exp(-dt / .12), want = [g(s.pitch) * 1.5, g(s.yaw) * 1.7, g(s.roll) * 1.7]; for (let i = 0; i < 3; i++) this.spin[i] += (want[i] - this.spin[i]) * k;
    const [pitch, yaw, roll] = this.spin.map((x) => x * dt); let { r, u, f } = this; const turn = (a, b, x) => [add(mul(a, Math.cos(x)), b, Math.sin(x)), add(mul(b, Math.cos(x)), a, -Math.sin(x))];
    [f, r] = turn(f, r, yaw); [f, u] = turn(f, u, pitch); [u, r] = turn(u, r, roll);
    /* Nobody rolls: the ship rights itself slowly, unless it looks straight up or down. */
    if (!s.roll && Math.abs(f[1]) < .8) { const [, b] = this.across(f), x = Math.atan2(dot(b, r), dot(b, u)); [u, r] = turn(u, r, clamp(x, -.7 * dt, .7 * dt)); }
    f = unit(f); r = unit(sub(r, mul(f, dot(r, f)))); u = cross(f, r); Object.assign(this, { r, u, f });
    let w = add(add(mul(f, g(s.ahead)), r, g(s.side) * .8), u, g(s.lift) * .8); const l = len(w); if (l > 1) w = mul(w, 1 / l); w = mul(w, TOP); const j = 1 - Math.exp(-dt / .32); this.v = add(this.v, sub(w, this.v), j); if (len(this.v) < .05) this.v = [0, 0, 0];
    const n = Math.max(1, Math.ceil(len(this.v) * dt / .8)); for (let i = 0; i < n; i++) {
      const p = add(this.p, this.v, dt / n); for (const o of this.solids()) { const d = sub(p, o.p), q = len(d); if (q < o.r + HULL) { const e = q ? mul(d, 1 / q) : mul(f, -1), into = -dot(this.v, e); p.splice(0, 3, ...add(o.p, e, o.r + HULL)); if (into > 0) this.v = add(this.v, e, into); if (o.hit) o.hit(e); } }
      const at = this.m.locate(p, this.at), res = this.m.slide(p, at < 0 ? this.at : at, HULL, this.v), next = this.m.locate(res.p, at < 0 ? this.at : at, 1.5); if (next < 0) { this.v = [0, 0, 0]; break; } const hard = res.hard; this.p = res.p; this.v = res.v; if (next !== this.at) this.enter(next);
      if (res.hit && this.m.rooms[res.hit.room].name === "hot" && res.hit.n[1] > .6) this.knockShip(12, [0, 26, 0], "TOO HOT DOWN THERE."); else if (hard > 15) { this.knockShip(4, mul(res.hit.n, 5)); }
    }
  }
  *solids() { for (const r of this.rocks) if (this.m.rooms[this.at].near.includes(r.room)) yield { p: r.p, r: r.size * .62 }; for (const h of this.haulers) if (Math.abs(h.p[1] - this.p[1]) < 12) yield { p: h.p, r: 2.9, hit: h.state === "asleep" ? null : (e) => { this.knockShip(10, mul(e, 16), "THE HAULER TOOK YOU FOR ORE."); h.state = "back"; h.wait = 2.5; } }; }
  enter(id) { this.at = id; const r = this.m.rooms[id]; if (r.safe) this.safe = id; if (r.name === "bay") this.inBay = 0; }
  world(dt) {
    const m = this.m, near = (p, d) => len(sub(p, this.p)) < d;
    for (const d of m.doors) { if (d.moving) { d.open = Math.min(1, d.open + dt / .9); if (d.open === 1) d.moving = false; } else if (!d.open && (this.at === d.a || this.at === d.b || m.rooms[this.at].join.includes(d.a) || m.rooms[this.at].join.includes(d.b)) && near(m.gate(d.a, d.s), 13) && (this.passes.includes(d.pass) || dot(unit(sub(m.gate(d.a, d.s), this.p)), this.f) > .6)) { if (this.passes.includes(d.pass)) { d.moving = true; d.open = .01; this.sound("door"); m.path.clear(); this.goalAt = -1; } else if (!this.warned.has(d) || this.t - d.told > 8) { this.warned.add(d); d.told = this.t; this.say(`THIS DOOR WANTS THE ${d.pass.toUpperCase()} PASS.`); this.sound("no"); } } }
    /* Somebody needs a second beside the ship to climb in. */
    for (const p of this.people) if (p.state === "waits") { if (!near(p.p, 9) || !m.sees(this.p, this.at, p.p)) { p.climbs = 0; continue; } if ((p.climbs = (p.climbs ?? 0) + dt) < 1) continue; p.state = "aboard"; this.sound("aboard"); this.say(p.line, 5); if (p.pass) { this.passes.push(p.pass); m.path.clear(); } this.goalAt = -1; this.say(this.waiting.length ? `${p.short} IS ABOARD. ${this.waiting.length} STILL KNOCKING.` : "ALL ABOARD. TAKE THEM OUT BY THE LOCK.", 5); }
    if (this.at === m.at.lock && this.aboard.length) { const g = this.aboard; for (const p of g) p.state = "out"; this.goalAt = -1; this.field = Math.max(this.field, 141); this.cells = Math.max(this.cells, 142); if (!this.waiting.length) { this.state = "home"; this.took = this.t - this.began; this.sound("home"); this.auto = false; this.job = null; this.said = "All five are out."; return; } this.say(`${g.map((p) => p.short).join(" AND ")} OUT. ${this.waiting.length} STILL KNOCKING.`, 5); this.sound("aboard"); }
    for (const d of this.drops) if (!d.gone && this.field < FULL && near(d.p, 4.6)) { d.gone = true; this.field = Math.min(FULL, this.field + 25); this.colour("violet"); this.sound("take"); this.say(`HULL FIELD UP TO ${Math.round(this.field)}.`); }
    if (m.rooms[this.at].name === "bay" && this.cells < 150) { const was = this.inBay; this.inBay = (was ?? 0) + dt; this.cells = Math.min(150, this.cells + 45 * dt); if (!was || this.inBay > 1.5) { this.colour("yellow"); this.inBay = .01; this.sound("take"); } if (this.cells >= 150) this.say("CELLS UP TO 150."); } else if (this.cells < 20) this.cells = Math.min(20, this.cells + dt * 1.5);
    /* Steam: 1.6 s on, 2.2 s off. */
    for (const s of this.pipes) { s.on = !s.shut && (this.t + s.phase) % 3.8 < 1.6; if (s.on && m.rooms[this.at].near.includes(s.room)) { const d = sub(this.p, s.p), k = clamp(dot(d, s.n), 0, s.long); if (len(sub(d, mul(s.n, k))) < 3.4) this.knockShip(8, add(mul(s.n, 5), this.v, -1.5), "STEAM ON THE HULL."); } }
    for (const h of this.haulers) this.haul(h, dt);
    this.shots = this.shots.filter((s) => this.fly(s, dt)); this.bits = this.bits.filter((b) => { b.p = add(b.p, b.v, dt); b.v[1] -= 9 * dt; return (b.life -= dt) > 0; });
  }
  haul(h, dt) {
    if (h.state === "asleep") { if (h.sink > 0) { h.sink -= dt; h.p = add(h.p, [0, -1, 0], dt * .9); } return; } const m = this.m, d = sub(this.p, h.p), far = len(d), road = m.at.road, sees = far < 40 && road.includes(this.at) && m.sees(h.p, h.room, this.p);
    if (h.state === "back") { h.wait -= dt; if (h.wait <= 0) h.state = "walks"; } else if (sees && h.state !== "comes") { h.state = "comes"; this.sound("hauler"); } else if (!sees && h.state === "comes") h.state = "walks";
    let to = this.p, speed = 6.5; if (h.state === "back") { to = add(h.p, d, -1); speed = 7; } else if (h.state === "walks") { const id = h.goal === "to" ? h.to : h.from; to = this.floor(id, 2.4); speed = 4.5; if (len(sub(to, h.p)) < 3) h.goal = h.goal === "to" ? "from" : "to"; const w = m.route(h.room, id, []); if (w && w.length > 1) to = add(m.between(w[0], w[1]), [0, -4, 0]); }
    const e = sub(to, h.p); e[1] *= .35; const g = unit(e); h.f = unit(lerp(h.f, unit([g[0], g[1] * .3, g[2]]), Math.min(1, dt * 2.5))); const p = add(h.p, mul(g, speed * dt)), at = m.locate(p, h.room); if (at < 0 || !road.includes(at)) return; const s = m.slide(p, at, 2.6, mul(g, speed)); h.p = s.p; h.room = m.locate(h.p, at) < 0 ? at : m.locate(h.p, at);
  }
  burst(p, n, kinds, v = 9) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.random() * 2 - 1, c = Math.sqrt(1 - b * b), k = v * (.4 + Math.random()); this.bits.push({ p: [...p], v: [Math.cos(a) * c * k, b * k + 2, Math.sin(a) * c * k], life: .4 + Math.random() * .6, kind: kinds[Math.random() * kinds.length | 0], size: .5 + Math.random() * 1 }); } }
  fly(s, dt) {
    if ((s.life -= dt) <= 0) return false; const n = Math.max(1, Math.ceil(len(s.v) * dt / 1)); for (let i = 0; i < n; i++) {
      const p = add(s.p, s.v, dt / n), at = this.m.locate(p, s.at, 0), door = at >= 0 && at !== s.at && this.m.doors.some((d) => d.open < .75 && (d.a === s.at && d.b === at || d.b === s.at && d.a === at));
      if (at < 0 || door) { this.land(s); return false; } s.p = p; s.at = at;
      for (const r of this.rocks) if (len(sub(p, r.p)) < r.size * .72) { if (s.kind === "CUTTER") { r.hits--; this.burst(p, 5, [0, 1, 4], 7); if (r.hits <= 0) { this.rocks = this.rocks.filter((x) => x !== r); this.burst(r.p, 26, [0, 1, 2, 3, 4, 5]); this.sound("break"); if (!this.rocks.some((x) => x.heap === r.heap)) this.say("THE GALLERY IS OPEN."); } } else if (s.kind === "FLARE") this.lights.push({ p: s.p, room: s.at }); return false; }
      for (const h of this.haulers) if (len(sub(p, h.p)) < 3.6) { if (s.kind === "HUSH" && h.state !== "asleep") { if (++h.hushed >= 2) { h.state = "asleep"; h.sink = .8; this.say("IT SITS DOWN AND SLEEPS."); this.sound("sleep"); } else { h.state = "back"; h.wait = 1.2; this.sound("hauler"); } } else if (s.kind !== "HUSH") this.burst(p, 4, [3, 5], 5); return false; }
    } return true;
  }
  land(s) {
    if (s.kind === "CUTTER") this.burst(s.p, 3, [0, 1], 5); if (s.kind === "FLARE") { this.lights.push({ p: s.p, room: s.at }); if (this.lights.length > 20) this.lights.shift(); }
    if (s.kind === "FOAM") { const v = this.pipes.find((v) => !v.shut && len(sub(v.p, s.p)) < 4.5); if (v) { v.shut = true; this.say("THE PIPE IS SHUT."); this.sound("foam"); } this.burst(s.p, 10, [3], 3); }
  }

  /* ---- the line: the ship flies itself ---- */
  aim(p) { const d = sub(p, this.p), x = dot(d, this.r), y = dot(d, this.u), z = dot(d, this.f), yaw = Math.atan2(x, z), pitch = Math.atan2(y, Math.hypot(x, z)); return { yaw: clamp(yaw * 2.6), pitch: clamp(pitch * 2.6), off: Math.hypot(yaw, pitch) }; }
  pilot() {
    const j = this.job; if (j) {
      const alive = j.kind === "rock" ? this.rocks.some((r) => r.heap === j.what.heap) : j.kind === "hauler" ? j.what.state !== "asleep" : !j.what.shut; if (!alive || this.t - j.t > 25) { this.job = null; return {}; }
      if (j.kind === "rock") { this.tool = "CUTTER"; const r = this.rocks.filter((r) => r.heap === j.what.heap).sort((a, b) => len(sub(a.p, this.p)) - len(sub(b.p, this.p)))[0], a = this.aim(r.p), d = len(sub(r.p, this.p)); if (a.off < .06) this.fire(); return { yaw: a.yaw, pitch: a.pitch, ahead: d < 12 ? -.4 : d > 24 ? .4 : 0 }; }
      if (j.kind === "hauler") { this.tool = "HUSH"; const a = this.aim(j.what.p), d = len(sub(j.what.p, this.p)); if (a.off < .07 && !this.shots.some((s) => s.kind === "HUSH")) this.fire(); return { yaw: a.yaw, pitch: a.pitch, ahead: d < 16 ? -1 : 0 }; }
      this.store = "FOAM"; const a = this.aim(j.what.p); if (a.off < .05 && !this.shots.some((s) => s.kind === "FOAM")) this.drop(); return { yaw: a.yaw, pitch: a.pitch };
    }
    const o = this.ahead; if (o) { if (this.told !== o.what && !(o.what.heap !== undefined && this.told === "heap" + o.what.heap)) { this.told = o.what.heap !== undefined ? "heap" + o.what.heap : o.what; this.say(TELL[o.kind], 5); this.sound("stop"); } const a = this.aim(o.p); return { yaw: a.yaw * .7, pitch: a.pitch * .7, ahead: o.kind === "hauler" && len(sub(o.p, this.p)) < 20 ? -.9 : 0 }; }
    const g = this.goal, m = this.m, all = m.stops(g.route.slice(0, 7)), stops = all.slice(0, 6).map((x) => x.p); if (g.route.length < 5 || !stops.length) stops.push(g.p);
    /* The first stop that is still ahead. Far from the axis of a mouth, first a place in front of it. */
    let to = stops[0]; if (all[0]?.mouth) { const n = all[0].n, q = sub(this.p, stops[0]), d = dot(q, n), off = len(add(q, n, -d)); if (d < 3.5 && off < 3) to = stops[1]; else if (off > 2) to = add(stops[0], n, Math.min(9, (off - 2) * 2)); }
    const wait = !this.counts.FOAM && this.pipes.some((s) => { const x = (this.t + s.phase) % 3.8, d = len(sub(s.c, this.p)); return !s.shut && g.route.slice(0, 2).includes(s.room) && (x < 1.7 || x > 2.4) && d > 5 && d < 18; }), gate = m.doors.some((x) => x.open < .9 && g.route.includes(x.a) && g.route.includes(x.b) && len(sub(m.gate(x.a, x.s), this.p)) < 9); if (wait || gate) return this.aim(to);
    /* It looks a little further than it goes. */
    const last = to === g.p && g.who, far = len(sub(to, this.p)); if (last && far < 7.5) return this.aim(to); const see = last || g.who && len(sub(g.p, this.p)) < 18 && m.sees(this.p, this.at, g.p) ? g.p : far < 7 ? stops.find((x) => len(sub(x, this.p)) > 9) ?? g.p : to, a = this.aim(see), way = mul(sub(to, this.p), 1 / (far || 1)), k = (a.off > .9 ? .15 : a.off > .45 ? .4 : .62) * (to === g.p ? clamp(far / 16, .3, 1) : 1); return { yaw: a.yaw, pitch: a.pitch, ahead: dot(way, this.f) * k, side: dot(way, this.r) * k / .8, lift: dot(way, this.u) * k / .8 };
  }
  /* The lit line from here to the goal, as places along the floors. */
  get thread() {
    const g = this.goal, key = g.route.slice(0, 9).join() + this.waiting.length; if (this.threadKey === key) return this.threadIs; const m = this.m, pts = []; const low = (p, id, k) => { const f = m.rooms[id].planes.reduce((a, b) => b.n[1] > a.n[1] ? b : a); if (f.n[1] < .5) { const w = m.rooms[id].planes.filter((_, s) => m.rooms[id].join[s] < 0)[0]; return add(p, w.n, -(dot(sub(p, w.g), w.n) - 1) * k); } return add(p, [0, -1, 0], (dot(sub(p, f.g), f.n) - .7) / f.n[1] * k); };
    const mouth = (x) => { const id = g.route[g.route.indexOf(x.id) - 1], side = m.side(id, m.rooms[id].join.indexOf(x.id)).map((i) => m.v[i]); return [x.p[0], Math.max(Math.min(...side.map((q) => q[1])) + .7, x.p[1] - 5), x.p[2]]; };
    pts.push(low(m.rooms[this.at].mid, this.at, .9)); for (const x of m.stops(g.route.slice(0, 10))) pts.push(x.mouth ? mouth(x) : low(x.p, x.id, .9)); if (g.route.length < 10) pts.push(add(g.p, [0, -1.6, 0]));
    const out = []; let rest = 0; for (let i = 0; i + 1 < pts.length; i++) { const l = len(sub(pts[i + 1], pts[i])); for (let x = rest; x < l; x += 2) out.push(lerp(pts[i], pts[i + 1], x / l)); rest = Math.ceil((l - rest) / 2) * 2 + rest - l; } this.threadKey = key; return this.threadIs = out;
  }
}
root.FLIGHT = { Flight, PEOPLE, TINT, HULL, TOP };
if (typeof module !== "undefined") module.exports = root.FLIGHT;
})(typeof window !== "undefined" ? window : globalThis);
