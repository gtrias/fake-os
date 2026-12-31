"use strict";
/* The rules of the flight, without a page: ship, lamp, tug, strays, hail, sight and messages.
   Metres and seconds; x is right, y up, z ahead at the start. */
(() => {
const MARKS = [
  { id: "candle", name: "CANDLE", p: [0, 40, 1300] }, { id: "dice", name: "DICE", p: [1450, 260, 2250] }, { id: "hourglass", name: "HOURGLASS", p: [2900, -60, 1500] },
  { id: "plumb", name: "PLUMB", p: [3300, -420, 3200] }, { id: "anvil", name: "ANVIL", p: [1700, 60, 4100] },
];
const HOME = { id: "light", name: "HARROW LIGHT", p: [-600, 320, 3300] };
const DUST = { p: [3100, -240, 2350], r: 620 };
const PIERS = [[-330, -60, 700, 260, 30, 420, .4, .1], [420, 250, 1300, 180, 26, 300, 1.1, -.4], [900, -140, 1500, 420, 40, 240, .7, .25], [2100, 420, 2300, 300, 30, 520, 1.9, .3], [2500, -330, 1500, 500, 44, 260, .2, -.2],
  [3650, -100, 2100, 220, 30, 480, .1, .5], [2700, -640, 3500, 460, 40, 460, .8, .1], [2300, 380, 3900, 260, 26, 360, 2.2, -.35], [900, -160, 3900, 420, 36, 300, 1.2, .15], [700, 560, 3300, 260, 26, 300, .5, .4]].map(([x, y, z, w, h, d, yaw, pitch], n) => ({ p: [x, y, z], w, h, d, yaw, pitch, n }));
const REACH = [300, 700, 1200, 1700, 2300], MEND = [-3, 1, 3, 6, 10], CAP = { F: [100, 25], E: [62, 62], R: [25, 100] };
const TUG = 55, CLOCK = 480, GREEN = 1.2, YELLOW = 1.5, SIGN = 650;   // the frames show green for 1.1 s at least, and yellow for 1.4
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* Right, up and ahead of something that points to yaw and pitch. */
const axes = (yaw, pitch) => { const s = Math.sin(yaw), c = Math.cos(yaw), u = Math.sin(pitch), v = Math.cos(pitch); return [[c, 0, -s], [-s * u, v, -c * u], [s * v, u, c * v]]; };

class Flight {
  constructor(seed = 7) {
    this.seed = seed; this.state = "ready"; this.t = 0; this.clock = CLOCK;
    this.p = [0, 0, 0]; this.yaw = 0; this.pitch = 0; this.roll = 0; this.spin = [0, 0]; this.turning = false;
    this.throttle = 0; this.speed = 0; this.e = { T: 2, L: 2, G: 2 }; this.guard = "E"; this.arc = [62, 62]; this.cells = 4; this.flares = 4; this.flareT = 0;
    this.tug = { id: "tug", name: "DABCHICK", p: [-46, 12, 190], v: [0, 0, 0], yaw: -1.05, pitch: 0, follows: "you", slow: 0, blind: 0 };
    this.stray = null; this.strays = 0; this.led = this.asked = 0; this.hail = null; this.warned = 0;
    this.passed = 0; this.done = []; this.legT = 0; this.events = new Set(); this.sight = null; this.chosen = null; this.known = {};
    this.lost = 0; this.knocks = 0; this.dull = 0; this.shake = 0; this.message = null; this.queue = []; this.sounds = []; this.log = [];
  }
  rnd() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647; }

  /* ---------- words: "y:yellow|b: blue|g: green" ---------- */
  say(text, urgent = false) {
    const m = { parts: text.split("|").map((s) => [s[0], s.slice(2)]), at: this.t, text: text.replace(/(^|\|)[ybg]:/g, "") };
    this.log.push(m.text);
    if (!this.message || urgent || this.t - this.message.at > 3.4) this.message = m; else { this.queue.push(m); if (this.queue.length > 3) this.queue.shift(); }
  }
  sound(s) { this.sounds.push(s); }

  /* ---------- what is where ---------- */
  get mark() { return MARKS[this.passed] ?? HOME; }
  get flying() { return this.state === "fly"; }
  get moving() { return this.state === "jump" || this.flying || this.state === "end" && !this.still; }
  contacts() {
    if (this.state === "ready") return [this.tug];
    return [...MARKS, HOME, this.tug, ...(this.stray ? [this.stray] : [])];
  }
  find(id) { return this.contacts().find((c) => c.id === id) ?? null; }
  isMark(c) { return c === HOME || MARKS.includes(c); }
  dist(c) { return len(sub(c.p, this.p)); }
  /* Seen from the seat: right, up, ahead. */
  seen(p) { const d = sub(p, this.p); return axes(this.yaw, this.pitch).map((a) => dot(a, d)); }
  off(c) { const [x, y, z] = this.seen(c.p); return Math.atan2(Math.hypot(x, y), z); }
  /* The place on the radars. The middle of F is straight ahead, the middle of R straight behind, and both rims are level with the seat. */
  radar(p) { const [x, y, z] = this.seen(p), flat = Math.hypot(x, y) || 1, a = Math.atan2(flat, Math.abs(z)) / (Math.PI / 2); return { side: z >= 0 ? "F" : "R", x: x / flat * a, y: y / flat * a }; }
  named(c) { return this.isMark(c) || this.t - (this.known[c.id] ?? -99) < 20; }   // a name holds for 20 seconds, or while it is chosen
  name(c) { return this.named(c) ? c.name : "UNKNOWN"; }
  near(p) { return len(sub(p, DUST.p)) < DUST.r; }
  get reach() { return (this.flareT > 0 ? 6000 : REACH[this.e.L]) * (this.near(this.p) ? .5 : 1); }
  get topSpeed() { return (60 + 20 * this.e.T) * (this.dull > 0 ? .5 : 1); }
  /* How well the tug sees the lamp of this ship: under 1 it does not. */
  get glow() { return this.reach / Math.max(1, len(sub(this.tug.p, this.p))); }

  /* ---------- commands ---------- */
  start() { if (this.state !== "ready") return false; this.state = "jump"; this.jumpT = 0; this.say("g:HARROW LIGHT:|y: LONGSPUR, you lead. Take DABCHICK round the five marks.", true); this.sound("go"); return true; }
  arrive() {
    this.state = "fly"; this.throttle = 1; this.speed = 20; this.tug.p = [20, -12, -230]; this.tug.yaw = 0; this.chosen = this.mark.id; this.known.tug = this.t;
    this.say("y:DABCHICK:|b: I am old and slow. I see nothing but your lamp.");
  }
  setThrottle(n) {
    if (!this.flying) return false; n = clamp(n, 0, 3); if (n === this.throttle) return false; this.throttle = n;
    this.say(`g:Engine throttle set to|y: ${["no power", "1/3 power", "2/3 power", "full power"][n]}.`, true); this.sound("tick"); return true;
  }
  power(k) {
    if (!this.flying || this.e[k] >= 4) return false;
    const from = Object.keys(this.e).filter((x) => x !== k).sort((a, b) => this.e[b] - this.e[a])[0]; this.e[k]++; this.e[from]--;
    this.say(`g:${{ T: `Thrust|y: ${60 + 20 * this.e.T}|b: at full throttle`, L: `Lamp|b: seen at|y: ${(REACH[this.e.L] / 1000).toFixed(1)} km`, G: `Guard|b: mends|y: ${["not at all", "slowly", "well", "fast", "very fast"][this.e.G]}` }[k]}|b:, taken from the ${{ T: "thrust", L: "lamp", G: "guard" }[from]}.`, true); this.sound("tick"); return true;
  }
  setGuard(k) { if (!this.flying || this.guard === k) return false; this.guard = k; this.say(`g:Guard|b: ${{ F: "turned to the|y: front", R: "turned to the|y: rear", E: "shared by|y: front and rear" }[k]}.`, true); this.sound("tick"); return true; }
  pick(id) {
    const c = this.find(id); if (!c || !this.flying) return false; this.chosen = id; this.turning = false;
    if (!this.isMark(c) && this.dist(c) < 1600) { this.known[id] = this.t; this.asked = this.t; }
    this.sound("pick"); return true;
  }
  next() { const l = [this.mark, ...this.contacts().filter((c) => !this.isMark(c)).sort((a, b) => this.dist(a) - this.dist(b))], i = l.findIndex((c) => c.id === this.chosen); return this.pick(l[(i + 1) % l.length].id); }
  /* Names the nearest one on the rear radar. */
  behind() {
    if (!this.flying) return false;
    const c = this.contacts().filter((k) => !this.isMark(k) && this.seen(k.p)[2] < 0).sort((a, b) => this.dist(a) - this.dist(b))[0];
    if (!c) { this.say("b:Nobody is behind you.", true); return false; }
    this.pick(c.id); const n = this.name(c);
    this.say(`b:Nearest behind you: |y:${n}|b:, ${(this.dist(c) / 1000).toFixed(2)} km${c === this.tug && this.tug.follows === "you" ? ", on your lamp" : c === this.tug ? ", not on your lamp" : n === "UNKNOWN" ? ", too far to read" : ", no friend of yours"}.`, true); return true;
  }
  turn() { if (!this.flying || !this.chosen) return false; this.turning = true; this.sound("tick"); return true; }
  flare() {
    if (!this.flying || !this.flares || this.flareT > 0) return false; this.flares--; this.flareT = 10;
    this.say("g:Flare away.|b: For ten seconds your lamp is seen from|y: 6 km.", true); this.sound("flare"); return true;
  }
  /* The visitor has seen, or was told, that the tug follows another lamp. */
  get astray() { return this.stray?.mode === "lead" && this.tug.follows === "stray" && (this.stray.hint === 2 || this.asked >= this.led); }
  /* The next useful thing, for Enter and the main button. */
  get step_() {
    if (this.state === "ready") return { do: "start", label: "Cast off" };
    if (this.state === "jump") return { do: "", label: "Under way" };
    if (this.state === "end") return { do: "again", label: "Fly again" };
    const c = this.find(this.chosen), blind = this.tug.follows === null;
    if (blind && c !== this.tug) return { do: "tug", label: "Turn to DABCHICK" };
    if (this.astray && c !== this.stray) return { do: "stray", label: `Turn to ${this.name(this.stray)}` };
    if (!c || (this.isMark(c) && c !== this.mark)) return { do: "mark", label: `Turn to ${this.mark.name}` };
    if (c === this.tug && !blind) return { do: "mark", label: `Back to ${this.mark.name}` };
    if (this.turning && this.off(c) > .05) return { do: "", label: `Turning to ${this.name(c)}` };
    if (this.off(c) > .05) return { do: "turn", label: `Turn to ${this.name(c)}` };
    if (c === this.stray && this.throttle < 3) return { do: "full", label: "Full power" };
    if (this.throttle === 0 && !(this.sight?.id === c.id)) return { do: "go", label: "Go on" };
    if (this.isMark(c) && this.tug.follows === "you" && this.glow < 1.6 && this.throttle > 1) return { do: "slow", label: "Slow down for her" };
    if (this.isMark(c) && this.throttle === 1 && this.glow > 3 && this.dist(c) > SIGN && !this.stray) return { do: "go", label: "Faster" };
    if (!this.isMark(c)) return { do: "", label: `After ${this.name(c)}` };   // the ship keeps its nose on something that moves
    return { do: "behind", label: "Who is behind?" };
  }
  act() {
    const d = this.step_.do;
    if (d === "start") return this.start(); if (d === "tug") { this.pick("tug"); return this.turn(); } if (d === "stray") { this.pick(this.stray.id); return this.turn(); } if (d === "mark") { this.pick(this.mark.id); return this.off(this.mark) > .05 ? this.turn() : true; }
    if (d === "turn") return this.turn(); if (d === "go") return this.setThrottle(2); if (d === "slow") return this.setThrottle(this.throttle - 1); if (d === "full") return this.setThrottle(3); if (d === "behind") return this.behind();
    return false;
  }

  /* ---------- time ---------- */
  step(dt, stick = [0, 0]) {
    if (!this.moving) return;
    this.t += dt;
    if (this.queue.length && this.t - this.message.at > 3.4) { this.message = this.queue.shift(); this.message.at = this.t; }
    else if (this.message && this.state !== "end" && this.t - this.message.at > 9) this.message = null;
    this.shake = Math.max(0, this.shake - dt);
    if (this.state === "jump") { this.jumpT += dt; if (this.jumpT >= 1.6) this.arrive(); return; }
    this.fly(dt, stick); this.moveTug(dt);
    if (this.state === "end") { this.endT += dt; this.still = this.endT > 28 || this.endT > 9 && len(this.tug.v) < 1; return; }
    this.clock = Math.max(0, this.clock - dt); this.legT += dt; this.flareT = Math.max(0, this.flareT - dt); this.dull = Math.max(0, this.dull - dt); this.cells = Math.min(4, this.cells + dt * this.e.L / 12);
    CAP[this.guard].forEach((cap, i) => { const a = this.arc[i]; this.arc[i] = a > cap ? Math.max(cap, a - 25 * dt) : clamp(a + MEND[this.e.G] * (this.guard === "E" ? 1 : i === (this.guard === "R" ? 1 : 0) ? 2 : .5) * dt, 0, cap); });
    { const c = this.find(this.chosen); if (c && !this.isMark(c) && (this.named(c) || this.dist(c) < 1600)) this.known[c.id] = this.t; }
    this.story(); this.moveStray(dt); this.moveHail(dt); this.look(dt);
    if (this.clock === 0) this.finish(false);
  }
  fly(dt, stick) {
    let want = [stick[0] * .8, stick[1] * .8];
    if (stick[0] || stick[1]) this.turning = false;
    const c = this.state === "end" ? (this.home ? HOME : this.tug) : this.turning && this.find(this.chosen);
    if (c) {
      const d = sub(c.p, this.p), y = wrap(Math.atan2(d[0], d[2]) - this.yaw), q = Math.atan2(d[1], Math.hypot(d[0], d[2])) - this.pitch, m = this.state === "end" ? .3 : .75;
      want = [clamp(y * 2.6, -m, m), clamp(q * 2.6, -m, m)];
      if (this.turning && this.isMark(c) && Math.abs(y) < .012 && Math.abs(q) < .012) { this.turning = false; want = [0, 0]; this.spin = [0, 0]; }
    }
    for (let i = 0; i < 2; i++) this.spin[i] += (want[i] - this.spin[i]) * Math.min(1, dt * 6);
    this.yaw = wrap(this.yaw + this.spin[0] * dt); this.pitch = clamp(this.pitch + this.spin[1] * dt, -1.3, 1.3); this.roll += (this.spin[0] * .55 - this.roll) * Math.min(1, dt * 4);
    const top = this.state === "end" ? 0 : this.topSpeed * this.throttle / 3; this.speed += clamp(top - this.speed, -40 * dt, 30 * dt);
    this.p = add(this.p, axes(this.yaw, this.pitch)[2], this.speed * dt);
    for (const b of PIERS) {
      const d = sub(this.p, b.p); if (len(d) > 420) continue;
      const q = axes(b.yaw, b.pitch).map((a) => dot(a, d)); if (Math.abs(q[0]) > b.w / 2 + 12 || Math.abs(q[1]) > b.h / 2 + 12 || Math.abs(q[2]) > b.d / 2 + 12) continue;
      this.p = add(this.p, axes(b.yaw, b.pitch)[1], (q[1] < 0 ? -1 : 1) * (b.h / 2 + 13) - q[1]); if (!(this.bumped > this.t)) { this.bumped = this.t + 4; this.hit(0, 30); this.speed *= .4; this.say("g:You scrape along|y: an old pier.", true); }
    }
  }
  moveTug(dt) {
    const g = this.tug; g.slow = Math.max(0, g.slow - dt); let aim = null, room = 140;
    if (this.state === "end") { aim = this.berth; room = 30; if (len(sub(g.p, aim)) < 40) aim = null; } else {
      const own = this.glow, other = this.stray?.lit ? 800 / Math.max(1, len(sub(this.stray.p, g.p))) : 0, was = g.follows;
      if (g.follows === "stray" ? other > 1 && own < other * 1.1 : other > 1 && other > own * 1.1) g.follows = "stray"; else if (own > (was === "you" ? .98 : 1.35)) g.follows = "you"; else g.follows = null;
      if (g.follows !== was) {
        if (was === "you") this.lost++;
        if (g.follows === "stray") { this.led = this.t; this.say("y:DABCHICK:|b: Right behind you, LONGSPUR. A fine steady lamp.", true); this.sound("radio"); }
        else if (g.follows === null) { this.say("y:DABCHICK|b: has lost your light, and waits. Go nearer, or give the lamp more.", true); this.sound("lost"); }
        else { this.say(`y:DABCHICK:|b: ${was === "stray" ? "That was not you? Then I follow you again" : "There you are. I follow"}.`, true); this.sound("radio"); }
      }
      if (g.follows === "you") aim = this.p; else if (g.follows === "stray") { aim = this.stray.p; room = 110; }
    }
    let v = [0, 0, 0];
    if (aim) { const d = sub(aim, g.p), l = len(d), s = clamp((l - room) / 1.2, 0, g.slow ? 28 : TUG); v = unit(d).map((x) => x * s); const y = Math.atan2(d[0], d[2]), k = Math.min(1, dt * 1.5); g.yaw = wrap(g.yaw + wrap(y - g.yaw) * k); g.pitch += (Math.atan2(d[1], Math.hypot(d[0], d[2])) - g.pitch) * k; }
    g.v = g.v.map((x, i) => x + (v[i] - x) * Math.min(1, dt * 1.2)); g.p = add(g.p, g.v, dt);
  }
  /* What happens on the way from one mark to the next. */
  story() {
    const once = (id, f) => { if (!this.events.has(id)) { this.events.add(id); f(); } }, leg = this.passed, t = this.legT;
    if (leg === 0 && t > 6) once("a", () => this.say("b:First mark |y:CANDLE|b:, straight ahead. Throttle: |y:W|b: faster, |y:S|b: slower."));
    if (leg === 0 && t > 15) once("b", () => this.say("b:Radar |y:R|b: shows who is behind you. |y:Q|b: asks for the name."));
    if (leg === 1 && t > 6) once("hail1", () => this.sendHail(0));
    if (leg === 2 && t > 5) once("stray1", () => this.sendStray("TEASEL 4", 1));
    if (leg === 3 && this.near(this.p)) once("dust", () => this.say("b:Dust. Your lamp reaches |y:half as far|b: in here.", true));
    if (leg === 3 && t > 9) once("hail2", () => this.sendHail(1));
    if (leg === 4 && t > 5) once("stray2", () => this.sendStray("BURDOCK 11", -1));
    if (leg === 5 && t > 6) once("hail3", () => this.sendHail(1));
    if (this.clock < 60) once("minute", () => this.say("g:HARROW LIGHT:|y: One minute, LONGSPUR.", true));
  }
  sendStray(name, s) { const a = axes(this.yaw, 0); this.stray = { id: `stray${++this.strays}`, name, p: add(add(this.tug.p, a[2], -900), a[0], s * 400), side: s, mode: "come", t: 0, yaw: this.yaw, pitch: 0, lit: false }; }
  moveStray(dt) {
    const s = this.stray, g = this.tug; if (!s) return; s.t += dt;
    const a = axes(this.yaw, 0), to = (p, speed) => { const d = sub(p, s.p), l = len(d); s.p = add(s.p, unit(d), Math.min(l, speed * dt)); if (l > 5) s.yaw = Math.atan2(d[0], d[2]); return l; };
    if (s.mode === "come") { if (to(add(g.p, a[0], s.side * 105), 130) < 30) { s.mode = "tempt"; s.t = 0; s.lit = true; if (this.strays === 1) this.say("g:HARROW LIGHT:|y: Two lights behind you now.|b: Slow down, and give the lamp more.", true); this.sound("radio"); } }
    else if (s.mode === "tempt") { to(add(g.p, a[0], s.side * 105), 90); if (g.follows === "stray") { s.mode = "lead"; s.t = 0; const d = unit(sub(g.p, this.p)); s.way = unit([d[0] + a[0][0] * s.side, d[1] * .5, d[2] + a[0][2] * s.side]); } else if (s.t > 30) this.sendHome("b: finds nobody to lead, and goes."); }
    else if (s.mode === "lead") {
      s.p = add(s.p, s.way, 32 * dt); s.yaw = Math.atan2(s.way[0], s.way[2]);
      if (g.follows !== "stray") { this.sendHome("b: goes home without a friend."); }
      else if (s.t > 8 && !s.hint) { s.hint = 1; this.say("g:HARROW LIGHT:|y: LONGSPUR, who is behind you?", true); this.sound("radio"); }
      else if (s.t > 18 && s.hint === 1) { s.hint = 2; this.say("g:HARROW LIGHT:|y: She follows the wrong lamp. Send it home, or burn a flare.", true); }
      else if (s.t > 60) this.sendHome("b: is tired of it, and goes home.");
    } else { s.p = add(s.p, unit([s.side * a[0][0], .6, s.side * a[0][2]]), 150 * dt); if (s.t > 14) { if (this.chosen === s.id) this.chosen = this.mark.id; this.stray = null; } }
  }
  sendHome(why) { const s = this.stray; s.mode = "leave"; s.lit = false; s.t = 0; this.say(`y:${s.name}|${why}`); }
  /* Hail comes along one line, from the front (0) or from behind (1), and keeps its place beside the ship: it cannot be dodged. */
  sendHail(from) {
    const z = axes(this.yaw, this.pitch)[2], along = from ? z.map((x) => -x) : z, [x, y] = axes(this.yaw, this.pitch);
    this.hail = { along, from, grains: Array.from({ length: 18 }, (_, i) => { const a = this.rnd() * 6.28, r = i < 12 ? 10 + this.rnd() * 40 : 54 + this.rnd() * 30; return { s: 1500 + this.rnd() * 420, o: add(x.map((k) => k * Math.cos(a) * r), y, Math.sin(a) * r), r }; }) };
    this.say(from ? "g:Hail from behind.|b: Guard to the rear: |y:R|b:. Keep |y:DABCHICK|b: close, she has none." : "g:Hail ahead.|b: Guard to the front: |y:F|b:.", true); this.sound("alarm");
  }
  grain(g) { return add(add(this.p, this.hail.along, g.s), g.o); }
  moveHail(dt) {
    const h = this.hail; if (!h) return; const tug = dot(sub(this.tug.p, this.p), h.along);
    for (const g of h.grains) {
      const was = g.s; g.s -= 165 * dt;
      if (was > tug && g.s <= tug && g.r < 45 && this.t - (h.tugHit ?? -9) > .8) {
        h.tugHit = this.t; const arc = this.arc[dot(h.along, axes(this.yaw, this.pitch)[2]) > 0 ? 0 : 1];
        if (!(len(sub(this.tug.p, this.p)) < 380 && arc > 0)) { if (!this.tug.slow) this.say("y:DABCHICK:|b: That hurt. I have to go slower for a while.", true); this.tug.slow = 14; }
      }
      if (was > 0 && g.s <= 0 && g.r < 52) this.hit(dot(h.along, axes(this.yaw, this.pitch)[2]) > 0 ? 0 : 1, 8);
    }
    h.grains = h.grains.filter((g) => g.s > -900); if (!h.grains.length) this.hail = null;
  }
  hit(arc, force) {
    this.shake = .3; this.sound("hit");
    if (this.arc[arc] >= force) { this.arc[arc] -= force; return; }
    this.arc[arc] = 0; if (this.dull > 0) return;
    this.dull = 7; this.knocks++; this.say(`g:Knocked.|b: The ${arc ? "rear" : "front"} guard is empty; thrust is|y: half|b: for a while.`, true);
  }
  /* The sight: green while the other one reads the lamp, yellow until the tug is there too. */
  look(dt) {
    const c = this.find(this.chosen), s = this.sight, held = c && c !== this.tug && !(this.isMark(c) && c !== this.mark) && c.mode !== "leave" && this.dist(c) < SIGN && this.off(c) < .1;
    if (s?.phase === "yellow") {
      s.t += dt; const m = this.find(s.id); if (!m || m.mode === "leave") { this.sight = null; return; }
      const both = !this.isMark(m) || len(sub(this.tug.p, m.p)) < SIGN + 250 && this.tug.follows === "you";
      if (!both && s.t > YELLOW && !s.told) { s.told = true; this.say(`y:${m.name}|b: has read you. It waits for |y:DABCHICK|b:.`, true); }
      if (both && s.t >= YELLOW) { this.sight = null; this.signed(m); }
      return;
    }
    if (!held) { if (s) this.sight = null; return; }
    if (!s || s.id !== c.id) { if (this.cells < 1) return; this.cells--; this.sight = { id: c.id, phase: "green", t: 0 }; this.sound("green"); return; }
    s.t += dt; if (s.t >= GREEN) { s.phase = "yellow"; s.t = 0; this.sound("yellow"); }
  }
  signed(c) {
    this.sound("signed");
    if (!this.isMark(c)) { this.sendHome("b: has read your lamp, and turns for home."); this.chosen = this.mark.id; return; }
    if (c === HOME) return this.finish(true);
    this.done.push(c.id); this.passed++; this.legT = 0; this.chosen = this.mark.id; const [x, , z] = this.seen(this.mark.p);
    this.say(`y:${c.name}|b: signed by two. ${this.passed === 5 ? "Now home: |y:" : "Next mark: |y:"}${this.mark.name}|b:, ${z < 0 ? "behind you, " : ""}${x < 0 ? "left" : "right"}. |y:Enter|b: turns.`, true);
  }
  finish(home) {
    this.state = "end"; this.home = home; this.endT = 0; this.hail = this.sight = this.stray = null; this.turning = false; this.throttle = 0; this.chosen = "tug";
    this.known.tug = this.t; const z = home ? unit(sub(HOME.p, this.p)) : axes(this.yaw, 0)[2]; this.berth = add(add(this.p, z, 210), [z[2], 0, -z[0]], -48);   // she goes past, and stops in front
    const n = this.lost, times = ["", "once", "twice"][n] ?? `${n} times`;
    this.say(home ? `g:Passed.|y: DABCHICK|b: ${n ? `lost your light |y:${times}|b:, and you went back for her` : "never lost your light"}.` : `g:Time is out.|b: You come home together, with |y:${this.passed} of 5|b: marks.`, true); this.queue = []; this.sound(home ? "home" : "lost");
  }
}
const API = { Flight, MARKS, HOME, DUST, PIERS, REACH, TUG, GREEN, YELLOW, SIGN, axes, vec: { sub, add, dot, len, unit } };
if (typeof module === "object") module.exports = API; else window.FLIGHT = API;
})();
