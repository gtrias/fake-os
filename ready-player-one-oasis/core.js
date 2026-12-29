"use strict";
/* DRIFTVISOR, the search: five stops in Lumenfield, what is there, what only seems to be there, and a lantern to give away.
   No drawing and no page here, so that test.js can play a whole night without a browser. Angles in radians, lengths in metres. */
const CORE = (() => {
  const RAD = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
  const wrap = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
  const random = (seed) => { let s = (seed * 2654435761 + 1) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  const PLAYER = "KESTREL", SIGNS = ["boat", "star", "key"], FLIGHT = 2.6, TURN = .55, LOOK_UP = 78 * RAD, STRAY = 7;
  const TRUE_VOICE = {
    bram: { who: "Bram Tolley", lines: (s) => ["I keep the ferry here.", "I went this way an hour ago.", `Take the door with the ${s}.`] },
    sunniva: { who: "Sunniva Aas", lines: (s) => ["I teach at the night school.", "I marked the way with chalk.", `Take the door with the ${s}.`] },
  };
  const FALSE_LINES = (s) => ["Good news! You are nearly there.", `Everybody likes the door with the ${s}.`, "There is no need to check."];

  /* what each stop asks; the message comes first, then the question */
  const STOPS = [
    { name: "The landing", from: "Odile Fenn", lines: ["My lantern is in the field tonight.", "The field shows you what you hope for.", "Your visor shows what is there."],
      ask: "Which door is really there?", how: "Three doors, and two are only pictures. Put the sight on each one. If something is there, the thick arrows close in and the counters count. If they say 00, it is air.",
      wrong: "That door was a picture. You went through air, and here you are again.", noun: "door" },
    { name: "The canal", from: "Odile Fenn", lines: ["Two doors that look the same.", "One is a toy, and it is near.", "The far one lets you through."],
      ask: "Which door is far away?", how: "Both doors are there, but only one is big enough. RANGE, at the top left, says how many metres away each one is.",
      wrong: "It was a toy, as high as your knee. You step back over it.", noun: "door" },
    { name: "The five arches", from: "Odile Fenn", lines: ["I built one of these doors long ago.", "The field made the other four this year.", "It only wanted to help."],
      ask: "Which door is old?", how: "AGE, at the top right, counts the years. One door is much older than the others.",
      wrong: "A new door. It leads round the corner and back to the same place.", noun: "door" },
    { name: "The towers", from: "Odile Fenn", lines: ["Two friends will call you here.", "One of them is not anybody.", "Listen to the one who has a pulse."],
      ask: "Whom do you believe?", how: "Two voices, three doors. Hear both voices. PULSE, at the bottom left, says 00 if nobody is behind a voice. Then take the door that the other one names.",
      wrong: "This door leads round the towers and back. Somebody told you wrong, or you did not ask.", noun: "door" },
    { name: "The dome", from: "Odile Fenn", lines: ["Nothing in front of you is real here.", "I hung my lantern", "where nobody ever looks."],
      ask: "Where does nobody look?", how: "Six lanterns stand around you, and the counters say 00 for every one. The small arrows above and below the sight light up on the side where something is.",
      wrong: "Your hand closes on nothing. It was a picture of a lantern.", noun: "lantern" },
  ];
  const PRIZE = { from: "Odile Fenn", lines: ["You found it. It is yours.", "It burns brightest", "when somebody else holds it."] };
  const GIFTS = [
    { id: "bram", label: "Bram’s ferry", end: "Bram hangs it at the bow. People cross at night again, and nobody has to guess where the water ends." },
    { id: "sunniva", label: "Sunniva’s night school", end: "Sunniva puts it on the long table. Tonight everybody reads until late." },
    { id: "next", label: "Whoever comes next", end: "You leave it on the landing. The next visitor begins with a light in the hand." },
  ];

  /* the things of one stop, in polar form around the visitor: yaw to the right, up, and distance */
  function things(n, r) {
    const pick = (k) => Math.floor(r() * k), door = (yaw, dist, more) => ({ kind: "door", yaw: yaw * RAD, dist, size: 5, up: 0, real: true, right: false, age: 1 + pick(3), pulse: 0, ...more });
    if (n === 0) { const right = pick(2) * 2; return [-34, 0, 34].map((yaw, i) => door(yaw, 27, { real: i === right, right: i === right, age: 12 })); }
    if (n === 1) { const far = pick(2); return [-21, 21].map((yaw, i) => i === far ? door(yaw, 62, { size: 7.75, right: true, age: 31 }) : door(yaw, 8, { size: 1, age: 2 })); }
    if (n === 2) { const old = pick(5); return [-62, -31, 0, 31, 62].map((yaw, i) => door(yaw, 30, { right: i === old, age: i === old ? 47 : 0 + (i * 2 + old) % 3 })); }
    if (n === 3) {
      const signs = [...SIGNS]; for (let i = 2; i > 0; i--) { const j = pick(i + 1); [signs[i], signs[j]] = [signs[j], signs[i]]; }
      const right = pick(3), lie = (right + 1 + pick(2)) % 3, living = pick(2), names = pick(2) ? ["bram", "sunniva"] : ["sunniva", "bram"];
      const voice = (yaw, i) => { const p = TRUE_VOICE[names[i]], alive = i === living; return { kind: "voice", yaw: yaw * RAD, dist: 15, size: 2.4, up: 1.6, real: true, right: false, age: alive ? 52 + i * 9 : 0, pulse: alive ? 68 + i * 5 : 0, who: p.who, says: alive ? p.lines(signs[right]) : FALSE_LINES(signs[lie]), names: signs[alive ? right : lie] }; };
      return [door(-50, 34, { sign: signs[0], right: right === 0 }), voice(-24, 0), door(0, 34, { sign: signs[1], right: right === 1 }), voice(24, 1), door(50, 34, { sign: signs[2], right: right === 2 })];
    }
    const lamp = (yaw, more) => ({ kind: "lantern", yaw: yaw * RAD, dist: 15, size: 2.6, up: 1.4, real: false, right: false, age: 0, pulse: 0, ...more });
    return [...[0, 60, 120, 180, 240, 300].map((yaw) => lamp(yaw)), lamp(20 + pick(8) * 40, { dist: 9, up: 19, size: 3, real: true, right: true, age: 63 })];
  }

  class Game {
    constructor(seed = 0) { this.start(seed); }
    /* a night: five stops one behind the other, each at the end of the way through the right door of the one before */
    start(seed) {
      this.seed = seed; const r = random(seed + 5); let at = [0, 0, 0], heading = 0; this.stops = STOPS.map((text, n) => {
        const list = things(n, r).map((t, i) => { const a = heading + t.yaw, p = [at[0] + Math.sin(a) * t.dist, t.up, at[2] + Math.cos(a) * t.dist]; return { ...t, id: `${n}-${i}`, n: i, at: p, face: a, seen: false, known: false }; });
        const stop = { ...text, n, at, heading, things: list }, right = list.find((t) => t.right);
        heading = wrap(right.face); const reach = right.dist + 70; at = [at[0] + Math.sin(right.face) * reach, 0, at[2] + Math.cos(right.face) * reach]; return stop;
      });
      this.n = 0; this.phase = "off"; this.time = 0; this.events = []; this.score = 0; this.charge = 4; this.tries = 0; this.gift = null; this.lit = 0; this.night = seed; this.stand(0); this.note = null;
    }
    get stop() { return this.stops[this.n]; }
    say(kind, more = {}) { this.events.push({ kind, ...more }); }
    go(phase) { this.phase = phase; this.time = 0; this.say("phase", { phase }); }
    stand(n) { this.n = n; this.pos = [...this.stop.at]; this.yaw = this.stop.heading; this.pitch = 0; this.turning = null; this.flight = null; this.scan = null; this.message = null; this.rise = null; }

    putOn() { if (this.phase !== "off") return false; this.go("tunnel"); return true; }
    arrive() { if (this.phase !== "tunnel") return false; this.stand(this.n); this.open({ from: this.stop.from, lines: this.stop.lines }); return true; }
    open(message) { this.message = message; this.scan = null; this.go("message"); }
    close() {
      if (this.phase === "message") { const last = this.message; this.message = null; this.go(last === PRIZE ? "give" : "look"); this.see(); return true; }
      if (this.phase === "scan") { this.scan = null; this.go("look"); return true; } return false;
    }
    again() { if (this.phase === "look") this.open({ from: this.stop.from, lines: this.stop.lines }); }

    /* the sight */
    angles(t) { const d = [t.at[0] - this.pos[0], t.at[1] - this.pos[1], t.at[2] - this.pos[2]], flat = Math.hypot(d[0], d[2]); return { yaw: Math.atan2(d[0], d[2]), pitch: Math.atan2(d[1], flat), dist: Math.hypot(flat, d[1]) }; }
    off(t) { const a = this.angles(t); return Math.acos(clamp(Math.sin(a.pitch) * Math.sin(this.pitch) + Math.cos(a.pitch) * Math.cos(this.pitch) * Math.cos(a.yaw - this.yaw), -1, 1)); }
    reach(t) { return Math.max(4.5 * RAD, Math.atan(t.size * .62 / this.angles(t).dist)); }                // how far from its middle the sight still counts as on it
    get target() { if (!["look", "scan"].includes(this.phase)) return null; let best = null, least = 1; for (const t of this.stop.things) { const k = this.off(t) / this.reach(t); if (k < least) { least = k; best = t; } } return best; }
    /* 0 … 1: how near the sight is to something that is really there */
    get signal() { if (this.phase === "done") return 1; if (!["look", "scan"].includes(this.phase)) return 0; let s = 0; for (const t of this.stop.things) if (t.real) { const past = this.off(t) - this.reach(t) * .8; s = Math.max(s, past <= 0 ? 1 : .55 * clamp(1 - past / (40 * RAD), 0, 1) ** 1.5); } return s; }
    /* −1 below, 1 above, 0 level: only when nothing real is near the height of the sight */
    get height() { if (this.phase !== "look") return 0; const real = this.stop.things.filter((t) => t.real); if (!real.length || real.some((t) => Math.abs(this.angles(t).pitch - this.pitch) < 9 * RAD)) return 0; return Math.sign(this.angles(real[0]).pitch - this.pitch); }
    /* the four counters. For something that is not there all of them say 0 */
    read(t = this.target) { if (!t || !t.real) return { range: 0, age: 0, pulse: 0, height: 0 }; return { range: clamp(Math.round(this.angles(t).dist), 1, 99), age: t.age, pulse: t.pulse, height: Math.round(t.kind === "door" ? t.size : t.up + 1) }; }

    look(yaw, pitch) { if (!["look", "give", "done"].includes(this.phase)) return; this.turning = null; if (this.rise) this.lift(1); this.yaw = wrap(yaw); this.pitch = clamp(pitch, -50 * RAD, LOOK_UP); this.see(); }
    turnTo(t) { if (!t || this.phase !== "look") return false; const a = this.angles(t); this.turning = { from: [this.yaw, this.pitch], by: [wrap(a.yaw - this.yaw), a.pitch - this.pitch], t: 0, id: t.id }; return true; }
    /* the next thing to the right, and round again; the lantern above is not in this list, because the visitor has to find it */
    next(way = 1) {
      if (this.phase !== "look") return false; const list = this.stop.things.filter((t) => !(this.n === 4 && t.right) || t.seen).sort((a, b) => a.yaw - b.yaw), now = this.turning ? list.findIndex((t) => t.id === this.turning.id) : list.indexOf(this.target);
      if (now >= 0) return this.turnTo(list[(now + way + list.length) % list.length]);
      const right = (t) => { const d = wrap(this.angles(t).yaw - this.yaw) * way; return d < -.001 ? d + 2 * Math.PI : d; }; return this.turnTo([...list].sort((a, b) => (list.length > 5 ? right(a) - right(b) : a.yaw - b.yaw))[0]);
    }
    see() { const t = this.target; if (t && !t.seen) { t.seen = true; this.score += t.real ? 150 : 50; this.say("see", { id: t.id, real: t.real }); } }
    /* drift around, a few steps from the middle of the stop */
    drift(ahead, side, dt) { if (this.phase !== "look" || this.turning) return false; const v = 4 * dt, s = Math.sin(this.yaw), c = Math.cos(this.yaw), p = [this.pos[0] + (s * ahead + c * side) * v, 0, this.pos[2] + (c * ahead - s * side) * v], o = this.stop.at, d = Math.hypot(p[0] - o[0], p[2] - o[2]); if (d > STRAY) { p[0] = o[0] + (p[0] - o[0]) * STRAY / d; p[2] = o[2] + (p[2] - o[2]) * STRAY / d; } this.pos = p; this.see(); return true; }

    /* look closer: the round view for a thing, the lens with a message for a voice */
    closer() {
      const t = this.target; if (this.phase !== "look" || !t) return false; t.known = true; this.turning = null;
      if (t.kind === "voice") { t.heard = true; this.open({ from: t.who, lines: t.says, voice: t.id, pulse: t.pulse }); return true; }
      const a = this.angles(t); this.yaw = a.yaw; this.pitch = clamp(a.pitch, -50 * RAD, LOOK_UP); this.scan = t; this.go("scan"); return true;
    }
    /* go to the door or the lantern in the sight */
    through() {
      const t = this.target; if (!["look", "scan"].includes(this.phase) || !t || t.kind === "voice") return false; this.scan = null; this.turning = null; t.known = true;
      const a = this.angles(t), next = t.right ? this.stops[this.n + 1] : null, end = next ? [...next.at] : t.right ? [t.at[0] - Math.sin(a.yaw) * 2.6, t.at[1], t.at[2] - Math.cos(a.yaw) * 2.6] : [this.pos[0] + Math.sin(a.yaw) * a.dist * 1.25, t.kind === "door" ? 0 : t.at[1], this.pos[2] + Math.cos(a.yaw) * a.dist * 1.25];
      this.flight = { from: [...this.pos], to: end, yaw: [this.yaw, wrap((next ? next.heading : a.yaw) - this.yaw)], pitch: [this.pitch, next || !t.right ? 0 : a.pitch], right: t.right, door: t, t: 0 }; this.go("fly"); return true;
    }
    land() {
      const f = this.flight; if (this.phase !== "fly" || !f) return false; this.flight = null;
      if (!f.right) { this.tries++; this.charge = this.charge > 1 ? this.charge - 1 : 4; const n = this.n; this.stand(n); this.note = this.stop.wrong; this.go("look"); this.say("wrong", { id: f.door.id }); return true; }
      this.score += this.tries ? 1000 : 2500; this.tries = 0; this.note = null; this.charge = 4; this.say("right", { n: this.n });
      if (this.n < 4) { this.stand(this.n + 1); this.open({ from: this.stop.from, lines: this.stop.lines }); return true; }
      this.pos = f.to; this.pitch = 0; this.holds = true; this.open(PRIZE); return true;
    }
    give(id) {
      if (this.phase !== "give") return false; this.gift = GIFTS.find((g) => g.id === id); if (!this.gift) return false; this.score += 10000; this.holds = false; this.lit = .0001; const back = this.stops[1].at, to = [this.stop.at[0] * .9 + back[0] * .1, 64, this.stop.at[2] * .9 + back[2] * .1], turn = wrap(Math.atan2(back[0] - to[0], back[2] - to[2]) - this.yaw);
      this.rise = { from: [...this.pos], to, yaw: [this.yaw, turn], pitch: [this.pitch, -15 * RAD - this.pitch] }; this.go("done"); return true;
    }
    /* the last view: up through the top of the dome, and back over the whole way */
    lift(t) { const m = this.rise, e = ease(t); this.pos = m.from.map((v, i) => v + (m.to[i] - v) * e); this.yaw = wrap(m.yaw[0] + m.yaw[1] * e); this.pitch = m.pitch[0] + m.pitch[1] * e; if (t >= 1) this.rise = null; }
    another() { this.start(this.seed + 1); this.phase = "tunnel"; this.arrive(); }
    takeOff() { this.start(this.seed); this.say("phase", { phase: "off" }); }

    step(dt) {
      this.time += dt;
      if (this.turning) { const k = this.turning; k.t = Math.min(1, k.t + dt / TURN); const e = ease(k.t); this.yaw = wrap(k.from[0] + k.by[0] * e); this.pitch = clamp(k.from[1] + k.by[1] * e, -50 * RAD, LOOK_UP); if (k.t >= 1) { this.turning = null; this.see(); this.say("aimed"); } }
      if (this.phase === "fly") { const f = this.flight; f.t = Math.min(1, f.t + dt / FLIGHT); const e = ease(f.t); this.pos = f.from.map((v, i) => v + (f.to[i] - v) * e); this.yaw = wrap(f.yaw[0] + f.yaw[1] * ease(clamp(f.t * 1.4 - .4, 0, 1))); this.pitch = f.pitch[0] + (f.pitch[1] - f.pitch[0]) * e; if (f.t >= 1) this.land(); }
      if (this.phase === "done" && this.lit < 1) { this.lit = Math.min(1, this.lit + dt / 8); if (this.rise) this.lift(Math.min(1, this.lit * 1.5)); }
    }
    get moving() { return !!this.turning || this.phase === "fly" || (this.phase === "done" && this.lit < 1); }
  }
  return { RAD, clamp, ease, wrap, random, PLAYER, SIGNS, STOPS, PRIZE, GIFTS, FLIGHT, TURN, Game };
})();
if (typeof module !== "undefined") module.exports = CORE;
