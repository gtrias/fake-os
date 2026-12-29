"use strict";
/* AIRGLOW, what happens: the watch, the calls, the three rings, the stations and the town. No page and no drawing here,
   so test.js can run it in Node. Time only passes in step(dt). */
const CORE = (() => {
  const RAD = Math.PI / 180, EARTH = 6371, NOTE = 1080;                       // km, and km/h: how fast a low note travels in air
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- the globe: places are [latitude, longitude] in degrees ---------- */
  const km = ([a, b], [c, d]) => { const h = Math.sin((c - a) * RAD / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin((d - b) * RAD / 2) ** 2; return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h))); };
  const from = ([a, b], far, way) => { const d = far / EARTH, p = a * RAD, w = way * RAD, s = Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(w); return [Math.asin(clamp(s, -1, 1)) / RAD, ((b + Math.atan2(Math.sin(w) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * s) / RAD + 540) % 360) - 180]; };
  const ring = (at, far, n = 180) => Array.from({ length: n + 1 }, (_, i) => from(at, far, i * 360 / n));
  const along = (a, b, k) => {                                                  // a point of the shortest way from a to b
    const v = ([p, q]) => [Math.cos(p * RAD) * Math.cos(q * RAD), Math.cos(p * RAD) * Math.sin(q * RAD), Math.sin(p * RAD)], A = v(a), B = v(b), d = km(a, b) / EARTH, s = Math.sin(d) || 1;
    const c = A.map((x, i) => (Math.sin((1 - k) * d) * x + Math.sin(k * d) * B[i]) / s); return [Math.asin(clamp(c[2], -1, 1)) / RAD, Math.atan2(c[1], c[0]) / RAD];
  };
  const clock = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };

  /* ---------- people and places, all made up ---------- */
  const CHAIR = { id: "chair", who: "Ingrid Vaas", post: "Survey office", win: "main" };
  const POSTS = [
    { id: "grey", who: "Tom Pellerin", post: "Grey Head post", at: [47.6, -53], win: "l", heard: "Every dog on the headland sat down at once." },
    { id: "flat", who: "Marisa Couto", post: "Flat Point post", at: [-7.1, -34.8], win: "r1", heard: "My coffee had circles in it. Nothing else moved." },
    { id: "goat", who: "Idris Samatar", post: "Goat Cape post", at: [11.8, 51.2], win: "r2", heard: "Too low to hear. The needle drew it, and the goats left." },
  ];
  const SHIP = [33, -29];                                                       // Airglow lies on the water here
  const GROUND = { gate: [.3914, .6667], stack: [.7533, .4667], bridge: [.5, .3583] };   // places in town.webp, printed by make-town.py
  const WATCHES = [
    { town: "Gatewater", at: [43.4, -8.4], began: 19.4, src: "gate", flip: false, what: "the tide gate", keeper: "Elin Roca", job: "gate keeper",
      found: "One of the eight steel gates hangs loose. The tide runs under it, and the river sounds like a pipe.",
      says: "I can feel it in the floor. The pin of the sixth gate is out. What do I do?",
      acts: [["Open all eight", "She opens the river. The water goes through without a sound."], ["Drop it and wedge it", "She lets the gate down on two oak wedges. The note stops in the middle."]] },
    { town: "Sugar Quay", at: [5.1, -2.8], began: 17.1, src: "stack", flip: true, what: "the old chimney", keeper: "Kojo Menlah", job: "night porter",
      found: "The sugar works closed years ago. The iron cap of its chimney is gone, and the sea wind plays it like a bottle.",
      says: "So that is why nobody sleeps. I have the keys, and I have a ladder.",
      acts: [["Open the furnace door", "He opens the door at the foot. Air runs through, and the bottle is a pipe with no voice."], ["Put a cap on it", "He pulls a tin roof over the mouth with a rope. The town turns over and sleeps."]] },
    { town: "Port Hadley", at: [34.9, 33.4], began: 20.2, src: "bridge", flip: false, what: "the lifting bridge", keeper: "Maro Stavrou", job: "bridge hand",
      found: "The bridge stopped half open. Its two long arms swing a finger's width in the wind, and the whole harbour hears them.",
      says: "The motor tripped at dusk. I can move her by hand, but only one way.",
      acts: [["Wind it down", "Four hundred turns of the handle. The arms meet, and it is quiet."], ["Lift it all the way", "The arms stand straight up, out of the wind. It is quiet."]] },
  ];
  const STATIONS = [                                                            // in the order they stand on the deck; `needs` makes the order of the take-off
    { id: "helm", name: "Helm", who: "Aldo", needs: "trim", tip: "I can only steer her when she flies level.", doing: "Taking the wheel", done: "She answers." },
    { id: "fans", name: "Fans", who: "Wen", needs: "tanks", tip: "My six fans hang in the water. She must float higher first.", doing: "Fans coming up", done: "Six fans turn." },
    { id: "hatch", name: "Hatches", who: "Rosa", needs: null, tip: "Twelve open doors at the water line. Nobody has to wait for that.", doing: "Closing twelve doors", done: "All twelve are shut." },
    { id: "lines", name: "Lines", who: "Piet", needs: "fans", tip: "Four ropes hold us against the wind. I let go when something else holds us.", doing: "Letting go", done: "She hangs free." },
    { id: "tanks", name: "Tanks", who: "Ama", needs: "hatch", tip: "I blow the water out. With a door open it would come straight back in.", doing: "Blowing the tanks", done: "Dry. She floats high." },
    { id: "trim", name: "Trim", who: "Jory", needs: "lines", tip: "I move weights until she is level. I cannot while she is tied.", doing: "Moving weights", done: "Level." },
  ];
  const BUSY = 1.6, FLIGHT = 3.2, NEAR = .04, SLACK = .13;                       // seconds, seconds, part of the town, hours

  class Game {
    constructor(n = 0) { this.start(n); }
    start(n) {
      this.n = ((n % WATCHES.length) + WATCHES.length) % WATCHES.length; this.watch = WATCHES[this.n]; this.phase = "calls"; this.time = 0; this.events = [];
      this.asked = []; this.line = { who: CHAIR.who, text: "Airglow, good evening. Three of our posts felt the same low note tonight. Ask each one when it came, then find where it begins." };
      const w = this.watch; this.heard = Object.fromEntries(POSTS.map((p) => [p.id, w.began + km(p.at, w.at) / NOTE])); this.last = Math.max(...Object.values(this.heard)); this.now = Math.ceil(this.last * 2) / 2 + .5;
      this.back = 0; this.tries = 0;                                            // hours the clock is turned back from now
      this.stations = Object.fromEntries(STATIONS.map((s) => [s.id, "water"])); this.busy = null; this.busyFor = 0; this.pick = "hatch"; this.wrong = 0;
      this.flown = 0; this.sight = [.62, .7]; this.act = -1;
    }
    say(kind, more = {}) { this.events.push({ kind, ...more }); }
    get at() { return this.now - this.back; }                                   // the time on the turned clock
    get range() { return Math.ceil(this.now - this.watch.began) + 3; }
    radius(id) { return Math.max(0, (this.heard[id] - this.at) * NOTE); }
    get miss() { return Math.abs(this.at - this.watch.began) * NOTE; }          // km between each ring and the place
    get met() { return Math.abs(this.at - this.watch.began) <= SLACK; }

    ask(id) {
      if (this.phase !== "calls") return false;
      if (id === "chair") { this.line = { who: CHAIR.who, text: this.asked.length < 3 ? "Ask the three posts first. I will stay on the line." : "Good. A note spreads like a ring on water. Close the lines, turn the clock back, and see where the three rings meet." }; this.say("talk", { id }); return true; }
      const p = POSTS.find((x) => x.id === id); if (!p) return false;
      if (!this.asked.includes(id)) this.asked.push(id);
      this.line = { who: p.who, text: `It came at ${clock(this.heard[id])}. ${p.heard}` }; this.say("talk", { id }); return true;
    }
    close() { if (this.phase !== "calls" || this.asked.length < 3) return false; this.go("rings"); return true; }
    turn(h) { if (this.phase !== "rings") return; const was = this.met; this.back = clamp(Math.round(h * 20) / 20, 0, this.range); if (this.met && !was) this.say("near"); }
    meet() {
      if (this.phase !== "rings") return false;
      if (!this.met) { this.tries++; this.say("miss"); return false; }
      this.back = this.now - this.watch.began; this.go("orbit"); return true;
    }
    board() { if (this.phase === "orbit") this.go("deck"); }
    get order() { const out = []; for (let need = null; out.length < STATIONS.length;) { const s = STATIONS.find((x) => x.needs === need); out.push(s.id); need = s.id; } return out; }
    get up() { return STATIONS.filter((s) => this.stations[s.id] === "flight").length; }
    choose(id) { this.pick = id; }
    flip(id = this.pick) {                                                      // "flight", "busy", "not yet" or "done"
      this.pick = id; const s = STATIONS.find((x) => x.id === id); if (this.phase !== "deck") return "not yet";
      if (this.stations[id] !== "water") return "done"; if (this.busy) { this.say("wait"); return "busy"; }
      if (s.needs && this.stations[s.needs] !== "flight") { this.wrong++; this.say("refuse", { id }); return "not yet"; }
      this.stations[id] = "turning"; this.busy = id; this.busyFor = 0; this.say("turn", { id }); return "flight";
    }
    get source() { const [x, y] = GROUND[this.watch.src]; return [this.watch.flip ? 1 - x : x, y]; }
    get off() { const [x, y] = this.source; return Math.hypot((this.sight[0] - x), (this.sight[1] - y) * .8); }
    get loud() { return clamp(1 - this.off / .62, 0, 1) ** 1.6; }               // 0 … 1
    aim(x, y) { this.sight = [clamp(x, .04, .96), clamp(y, .06, .94)]; }
    follow() { const [x, y] = this.source, d = this.off, k = Math.min(1, .11 / (d || 1)); this.aim(this.sight[0] + (x - this.sight[0]) * k, this.sight[1] + (y - this.sight[1]) * k); }
    listen() { if (this.phase !== "look") return false; if (this.off > NEAR) { this.say("empty"); return false; } this.sight = [...this.source]; this.go("found"); return true; }
    call() { if (this.phase === "found") { this.go("keeper"); this.line = { who: this.watch.keeper, text: this.watch.says }; this.say("talk", { id: "keeper" }); } }
    decide(i) { if (this.phase !== "keeper") return; this.act = i; this.go("quiet"); }
    go(phase) { this.phase = phase; this.time = 0; this.say("phase", { phase }); }
    step(dt) {
      this.time += dt;
      if (this.busy) { this.busyFor += dt; if (this.busyFor >= BUSY) { const id = this.busy; this.stations[id] = "flight"; this.busy = null; this.say("ready", { id }); const next = this.order.find((x) => this.stations[x] === "water"); if (!next) this.go("lift"); } }
      if (this.phase === "fly") { this.flown = Math.min(1, this.flown + dt / FLIGHT); if (this.flown >= 1) this.go("look"); }
    }
    fly() { if (this.phase === "lift") this.go("fly"); }
    get place() { return along(SHIP, this.watch.at, this.flown * this.flown * (3 - 2 * this.flown)); }
  }
  return { RAD, NOTE, km, from, ring, along, clock, clamp, CHAIR, POSTS, SHIP, GROUND, WATCHES, STATIONS, BUSY, FLIGHT, NEAR, SLACK, Game };
})();
if (typeof module !== "undefined") module.exports = CORE;
