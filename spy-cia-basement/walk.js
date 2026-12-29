/* HEARSAY — the walk by its rules: where Wilf is, what he heard, and both routes. No picture is needed here. */
"use strict";
(function (root) {
  const CITY = root.CITY ?? require("./city.js"), TEXTS = root.TEXTS ?? require("./texts.js"), { NODES, NEXT, dist } = CITY, { ERRANDS, SAY, WORD } = TEXTS;
  const SPEED = 24, STUCK = 7, SLOW = 5, STRIKE = [14, 4];                       // units a second; seconds in the red street, and what each one costs; the clock: every 14 s, for 4 s. All ours.
  const WRONG = new Set([2, 4, 7, 9, 12, 14, 17, 19]);                 // the calls that a man with a tuba mishears
  const angle = (a, b) => Math.atan2(NODES[b][1] - NODES[a][1], NODES[b][0] - NODES[a][0]);
  const turn = (a, b, c) => { let d = angle(b, c) - angle(a, b); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  /* the ways out of corner b for somebody who comes from a: { left, on, right } */
  function exits(a, b) { const out = {}; for (const c of NEXT[b]) if (c !== a) { const d = turn(a, b, c); out[Math.abs(d) < .65 ? "on" : d < 0 ? "left" : "right"] = c; } return out; }
  /* The shortest way from a corner, without going back to `not` at once. `shut`: a street to avoid. */
  function way(from, goal, shut, not) {
    const best = { [from]: 0 }, prev = {}, open = new Set([from]);
    while (open.size) {
      let u = null; for (const k of open) if (u === null || best[k] < best[u]) u = k; open.delete(u); if (u === goal) break;
      for (const v of NEXT[u]) { if (v === "pier" || (u === from && v === not) || (shut && shut.includes(u) && shut.includes(v))) continue; const d = best[u] + dist(u, v); if (d < (best[v] ?? Infinity)) { best[v] = d; prev[v] = u; open.add(v); } }
    }
    if (!(goal in best)) return null; const path = [goal]; while (path[0] !== from) path.unshift(prev[path[0]]); return { path, length: best[goal] };
  }
  /* from the middle of a street: ahead, or back when that is clearly shorter */
  function solve(a, b, d, goal, shut) {
    const ahead = way(b, goal, shut, a), back = a === "pier" ? null : way(a, goal, shut, b), x = ahead ? ahead.length + dist(a, b) - d : Infinity, y = back ? back.length + d + 60 : Infinity;
    return x <= y ? { back: false, path: ahead.path, length: x } : { back: true, path: back.path, length: y };
  }

  class Walk {
    constructor() { this.done = []; this.patient = false; this.open(0); }
    open(n) {
      this.n = n; const e = this.errand = ERRANDS[n]; Object.assign(this, { stage: "ready", a: e.from, b: e.to, d: e.at ?? 0, heard: null, by: null, stand: false, waiting: false, stuck: 0, was: false, clock: 0, walked: 0, calls: 0, lost: 0, mis: null, last: null, passed: 0, trail: [e.from], said: e.ready, event: 0 });
      this.first = solve(this.a, this.b, this.d, e.goal, e.block); this.trace(); return this;
    }
    trace() { const e = this.errand; this.green = solve(this.a, this.b, this.d, e.goal, e.block); this.red = solve(this.a, this.b, this.d, e.goal, null); this.split = this.red.path.join() !== this.green.path.join() || this.red.back !== this.green.back; this.traced = (this.traced ?? 0) + 1; }
    say(t) { this.said = t; this.event++; }
    get left() { return this.errand.due - this.clock; }
    get striking() { return this.errand.id === "clock" && this.stage === "walk" && this.clock % STRIKE[0] >= STRIKE[0] - STRIKE[1]; }
    get strikesIn() { return STRIKE[0] - STRIKE[1] - this.clock % STRIKE[0]; }
    get ways() { return exits(this.a, this.b); }
    /* what he does at the next corner, as it stands now */
    get plan() { if (this.stage !== "walk" || this.b === this.errand.goal) return null; const w = this.ways, h = this.heard ?? (this.errand.id === "parrot" ? this.last : null), by = this.heard ? "you" : h ? "parrot" : "habit"; const go = h && w[h] ? h : w.on && !this.patient ? "on" : null; return { call: go, to: go && w[go], by, missing: !!(h && !w[h]) }; }
    /* the call that keeps him on the green line; for tests and for the hint */
    get want() { if (this.green.back) return "back"; const w = this.ways, to = this.green.path[1]; return Object.keys(w).find((k) => w[k] === to) ?? null; }
    begin() { if (this.stage !== "ready") return false; this.stage = "walk"; this.say(SAY.go); return true; }

    call(what) {
      if (this.stage !== "walk" || !WORD[what]) return false; const id = this.errand.id;
      if (this.stuck) { this.say(this.errand.stuck); return false; }
      if (what === "wait") { if (this.striking) return this.deaf(); this.waiting = !this.waiting; this.say(this.waiting ? SAY.wait : SAY.go); return true; }
      this.calls++; if (this.striking) return this.deaf();
      let heard = what, line = SAY[what];
      if (id === "tuba") { if (this.mis) { line = `${SAY.again} ${SAY[what]}`; this.mis = null; } else if (WRONG.has(this.calls)) { [heard, line] = SAY.wrong[what]; this.mis = what; this.lost++; } }
      this.last = heard === "back" ? null : heard; this.waiting = false;
      if (heard === "back") { if (this.a === "pier" && this.b === "q3") { this.say("Back is the ferry, and it has gone."); return true; } const L = dist(this.a, this.b); this.trail.push(this.place); [this.a, this.b] = [this.b, this.a]; this.d = L - this.d; this.heard = null; this.stand = false; this.say(line); this.trace(); return true; }
      this.heard = heard; this.by = "you"; this.say(line); if (this.stand) this.corner(); return true;
    }
    deaf() { this.lost++; this.say(SAY.deaf); return false; }

    /* at the corner b */
    corner() {
      const e = this.errand, w = this.ways, p = this.plan; let go = this.heard;
      if (!go && p.by === "parrot") go = this.last;
      if (go && !w[go]) { this.say(SAY.none[go]); this.heard = null; if (e.id === "parrot") this.last = null; if (!w.on || this.patient) { this.stand = true; return; } go = "on"; }
      else if (!go) { if (!w.on) { this.stand = true; this.say(SAY.none.null); return; } if (this.patient) { this.stand = true; this.say(SAY.corner); return; } go = "on"; if (this.passed++ % 2) this.say(SAY.silent[(this.passed >> 1) % SAY.silent.length]); }
      else if (!this.heard) this.say(SAY.parrot(WORD[go][0] + WORD[go].slice(1).toLowerCase()));
      this.trail.push(this.b); [this.a, this.b, this.d] = [this.b, w[go], 0]; this.heard = null; this.mis = null; this.stand = false; this.trace();
      if (e.block.includes(this.a) && e.block.includes(this.b) && !this.was) { this.stuck = STUCK; this.was = true; this.d = Math.min(30, dist(this.a, this.b) / 2); this.say(e.stuck); }
      else if (this.b === e.goal) this.say(SAY.goal);
    }
    /* true while something changes */
    step(s) {
      if (this.stage !== "walk") return false; if (this.stand && this.patient) return false; this.clock += this.stuck ? s * SLOW : s;
      if (this.stuck) { this.stuck -= s; if (this.stuck <= 0) { this.stuck = 0; this.say(this.errand.out); } return true; }
      if (this.waiting || this.stand) return true;
      this.d += SPEED * s; this.walked += SPEED * s; const L = dist(this.a, this.b);
      if (this.d >= L) { if (this.b === this.errand.goal) { this.d = L; this.arrive(); } else { this.d = L; this.corner(); } } return true;
    }
    arrive() { this.stage = "there"; this.trail.push(this.b); const ok = this.left >= 0; this.say(ok ? this.errand.good : this.errand.late); this.done[this.n] = { n: this.n, trail: [...this.trail], path: [this.errand.from, ...this.first.path], walked: Math.round(this.walked), best: Math.round(this.first.length), calls: this.calls, lost: this.lost, clock: this.clock, ok }; }
    get place() { const p = NODES[this.a], q = NODES[this.b], t = this.d / dist(this.a, this.b); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
    get heading() { return angle(this.a, this.b); }
  }
  const WALK = { Walk, exits, way, solve, SPEED, STUCK, STRIKE, angle };
  if (typeof module === "object") module.exports = WALK; else root.WALK = WALK;
})(typeof window === "object" ? window : globalThis);
