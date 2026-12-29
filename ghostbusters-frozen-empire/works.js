"use strict";
/* The rules of the evening, without a page: find it, knock, coax it out, give it a home. All times are the tribute's own. */
const GRID = 7, BAND = 9, ALARM = 4, BACK = 3, GAP = .8;
/* spots: where it hides, as column and row of the 7 × 7 places over the thing; from the second on, it moves there when it is half found.
   calm(t): the power it likes; loud: the power that frightens it. */
const GUESTS = [
  { id: "toaster", name: "CRUMB", pulse: 212, spots: [[5, 4]], calm: () => 38, loud: 64 },
  { id: "pot", name: "SIMMER", pulse: 148, spots: [[1, 5], [4, 1]], calm: (t) => 42 + 15 * Math.sin(t * 2 * Math.PI / 11), loud: 76 },
  { id: "clock", name: "QUARTER", pulse: 60, spots: [[5, 2], [1, 4]], calm: () => 40, loud: 62, alone: true },
];
class Bench {
  constructor(say = () => {}) { this.say = say; this.homes = []; this.job = 0; this.phase = "off"; this.t = 0; this.clear(); }
  get guest() { return GUESTS[this.job]; }
  clear() { Object.assign(this, { at: 0, win: [3, 3], spot: 0, found: 0, knocks: 0, knocked: -9, prog: 0, want: 0, power: 0, fear: 0, frights: 0, idle: 0, calmed: 0, mood: "", since: 0 }); }
  go(phase) { this.phase = phase; this.at = 0; this.since = 0; }
  start() { if (this.phase !== "off") return; this.go("warm"); this.say("warm"); }

  /* ---- where is it? ---- */
  get far() { const s = this.guest.spots[this.spot]; return Math.hypot(this.win[0] - s[0], this.win[1] - s[1]); }
  get on() { return this.phase === "find" && this.far < .75; }
  /* 0 to 1: what the seven pins show */
  get near() { return this.phase === "find" ? Math.max(0, 1 - this.far / 6) : 0; }
  look(x, y) {
    if (this.phase !== "find") return; const to = [x, y].map((v) => Math.max(0, Math.min(GRID - 1, v))), was = this.far; if (to[0] === this.win[0] && to[1] === this.win[1]) return;
    this.win = to; const is = this.far; this.since = 0; if (this.on) this.say("here"); else this.say(is < 1.6 ? "close" : is < was - .01 ? "warmer" : is > was + .01 ? "colder" : "same");
  }
  /* The hint in plain words: which way to go. */
  get way() { const s = this.guest.spots[this.spot], dx = s[0] - this.win[0], dy = s[1] - this.win[1]; return [Math.abs(dx) < .5 ? "" : dx > 0 ? "right" : "left", Math.abs(dy) < .5 ? "" : dy > 0 ? "lower" : "higher"].filter(Boolean); }

  /* ---- three knocks, slowly ---- */
  knock() {
    if (this.phase !== "ball" || this.knocks === 3) return; const quick = this.t - this.knocked < GAP; this.knocked = this.t;
    if (quick) { this.knocks = 0; this.say("quick"); return; } this.knocks++; this.since = 0; this.say("knock" + this.knocks);
  }

  /* ---- the lever ---- */
  get calm() { return this.guest.calm(this.still ? Math.floor(this.at / 2.75) * 2.75 : this.at); } // still: in steps, for reduced motion
  get alone() { return !!this.guest.alone; }
  set(p) { p = Math.max(0, Math.min(100, Math.round(p))); if (this.phase !== "coax" && this.phase !== "fright") return false; if (p !== this.want) this.since = 0; this.want = p; return true; }
  feel(mood) { if (mood === this.mood) return; this.mood = mood; this.say(mood); }
  coax(dt) {
    const { power: p, guest: g } = this;
    if (p > g.loud) { this.fear += dt * (1.2 + (p - g.loud) / 20); if (this.fear >= 1) { this.fear = 1; this.frights++; this.mood = ""; this.go("fright"); return this.say("fright"); } }
    else this.fear = Math.max(0, this.fear - dt * .6);
    if (this.calmed > 0) { this.calmed -= dt; return; }
    if (g.alone) { // this one comes only when nobody pulls
      if (p < 1) { this.idle += dt; if (this.idle > 1.5) { this.feel("alone"); this.prog += dt * 9; } } else { this.idle = 0; if (this.prog) this.prog = Math.max(0, this.prog - dt * 1.5); this.feel(p > g.loud ? "loud" : "stares"); }
    } else if (Math.abs(p - this.calm) <= BAND) { this.prog += dt * 9; this.feel(this.prog > 60 ? "nearly" : "comes"); }
    else if (p > this.calm) { this.prog = Math.max(0, this.prog - dt * 2); this.feel(p > g.loud ? "loud" : "stops"); }
    else this.feel("waits");
    if (this.prog >= 100) { this.prog = 100; this.want = 0; this.fear = 0; this.go("out"); this.say("out"); }
  }
  home(i) { if (this.phase !== "out" || !(i in [0, 1, 2])) return; this.homes[this.job] = i; this.go("home"); this.say("home"); }
  next() { if (this.phase !== "home") return; if (this.job === GUESTS.length - 1) { this.go("end"); this.say("end"); return; } this.job++; this.clear(); this.go("find"); this.say("find"); }

  step(dt) { for (let left = dt; left > 1e-9; left -= .05) this.beat(Math.min(.05, left)); }
  beat(dt) {
    this.t += dt; this.at += dt; this.since += dt; const d = this.want - this.power; this.power += Math.sign(d) * Math.min(Math.abs(d), dt * 120);
    switch (this.phase) {
      case "warm": if (this.at >= 2.4) { this.go("find"); this.say("find"); } break;
      case "find":
        if (this.on) { this.found += dt * 24; if (this.found >= 50 && this.spot + 1 < this.guest.spots.length) { this.found = 50; this.spot++; this.since = 0; this.say("moved"); } if (this.found >= 100) { this.found = 100; this.go("ball"); this.say("ball"); } }
        else this.found = Math.max(this.spot * 50, this.found - dt * 5); break;
      case "ball": if (this.knocks === 3 && this.t - this.knocked > 1) { this.go("coax"); this.say("coax"); } break;
      case "coax": this.coax(dt); break;
      case "fright": // the yellow box: let go in time, or it goes back in
        if (this.power < 20) { this.prog = Math.max(0, this.prog - 4); this.fear = .3; this.calmed = 1.2; this.go("coax"); this.say("calmed"); }
        else if (this.at >= ALARM) { this.want = 0; this.prog = Math.max(0, this.prog - 35); this.go("gone"); this.say("gone"); } break;
      case "gone": if (this.at >= BACK) { this.fear = 0; this.go("coax"); this.say("again"); } break;
    }
  }
}
if (typeof module !== "undefined") module.exports = { Bench, GUESTS, GRID, BAND, ALARM, BACK, GAP };
