"use strict";
/* The flight, without a page: a small machine with beating wings, a storm, a mast and a well.
   One unit of way, height or speed is one sign on the dials. Angles in degrees, courses clockwise from sign 0. */
const FLIGHT = (() => {
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (d) => ((d + 180) % 360 + 360) % 360 - 180;
  const from = (p, sign, way) => ({ x: p.x + way * Math.sin(sign * 30 * RAD), y: p.y + way * Math.cos(sign * 30 * RAD) });
  const START = { x: 0, y: 0 }, FIRST = 4, SECOND = 8, MAST = from(START, FIRST, 7), WELL = from(MAST, SECOND, 8);
  const STEPS = ["ground", "lift", "turn", "mast", "turn2", "way", "cage", "call", "land", "down"];
  const fresh = (seed = 7) => ({ step: "ground", t: 0, since: 0, held: 0, seed, x: 0, y: 0, h: 0, v: 0, beat: 0, vs: 0, hdg: 30, roll: 0, spin: 0, nose: 0, dip: 0,
    wander: 0, drift: 0, storm: false, gust: null, next: 6, side: 1, bars: 3, scrapes: 0, low: 0, near: 99, seen: {}, watch: {}, show: { x: 0, y: 7, vx: 0, vy: 0, way: 7, vway: 0, flown: 0 }, flapping: 0, event: "" });
  const rand = (S) => { S.seed = (S.seed * 16807) % 2147483647; return S.seed / 2147483647; };
  const goalOf = (S) => STEPS.indexOf(S.step) < 4 ? MAST : WELL;
  const way = (S) => { const g = goalOf(S); return Math.hypot(g.x - S.x, g.y - S.y); };
  /* Where the goal lies, seen from the seat: right is +, ahead is up */
  const ahead = (S) => { const g = goalOf(S), dx = g.x - S.x, dy = g.y - S.y, a = S.hdg * RAD; return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }; };
  const compass = (S) => S.hdg + S.wander;
  const stormy = (S) => ["mast", "turn2", "way", "cage"].includes(S.step);
  const go = (S, step) => { S.step = step; S.since = 0; S.held = 0; S.near = 99; S.event = step; };
  const start = (S) => { if (S.step !== "ground") return; S.beat = 5; go(S, "lift"); };
  const lever = (S, by) => { if (S.step !== "ground" && S.step !== "down") S.beat = clamp(S.beat + by, 0, 8); };
  /* A second-order pull with inertia, like a mass on a spring */
  const pull = (at, speed, to, k, d, dt) => { speed += (k * (to - at) - d * speed) * dt; return [at + speed * dt, speed]; };

  /* What stands in the window of a dial for most of a second is learnt */
  const learn = (S, dial, value, close, dt) => {
    const n = Math.round(value), near = Math.abs(value - n) < close; const w = S.watch[dial] ??= { n: -1, t: 0 };
    if (!near || w.n !== n) { w.n = near ? n : -1; w.t = 0; return; }
    w.t += dt; const s = (n % 12 + 12) % 12; if (w.t > .7 && !S.seen[s]) { S.seen[s] = dial; S.event ||= "sign " + s; }
  };

  /* One step of dt seconds. stick: { x: −1 … 1 to the right, y: −1 … 1 nose up }. Leaves the news in S.event. */
  const step = (S, stick, dt) => {
    S.event = ""; if (S.step === "ground" || S.step === "down") { S.v += (0 - S.v) * Math.min(1, dt * 2); [S.roll, S.spin] = pull(S.roll, S.spin, 0, 14, 5, dt); [S.nose, S.dip] = pull(S.nose, S.dip, 0, 14, 5, dt); follow(S, dt); return S; }
    S.t += dt; S.since += dt; S.flapping += dt * (2 + S.beat);
    /* wind */
    if (stormy(S) && (S.step !== "mast" || S.since > 5)) {
      S.storm = true;
      if (S.gust) { S.gust.t += dt; if (S.gust.t > 4.2) { S.gust = null; S.next = 4.5 + rand(S) * 3.5; } }
      else if ((S.next -= dt) <= 0) { S.side = rand(S) > .3 ? -S.side : S.side; S.gust = { to: S.side, t: 0 }; S.event = "gust"; }
    } else { S.gust = null; if (S.step === "call" || S.step === "land") S.storm = false; }
    const push = S.gust && S.gust.t > 1.3 ? S.gust.to * Math.sin(Math.min(1, (S.gust.t - 1.3) / 2.9) * Math.PI) : 0;
    [S.roll, S.spin] = pull(S.roll, S.spin, clamp(stick.x, -1, 1) * 34 + push * 36, 9, 4.2, dt);
    [S.nose, S.dip] = pull(S.nose, S.dip, clamp(stick.y, -1, 1) * 18, 9, 4.6, dt);
    S.hdg = (S.hdg + S.roll * .62 * dt + 360) % 360; S.v += (S.beat - S.v) * Math.min(1, dt * .8);
    const lift = S.v < 1.5 ? -(1.5 - S.v) * .22 : 0; S.vs = S.nose / 18 * (.22 + .055 * S.v) + lift - Math.abs(push) * .16 * (.3 + Math.abs(S.roll) / 24);
    const move = S.v * .05 * dt; S.x += Math.sin(S.hdg * RAD) * move; S.y += Math.cos(S.hdg * RAD) * move; S.show.flown += move; S.h = Math.min(10.4, S.h + S.vs * dt);
    if (S.h <= 0) touch(S);
    if (S.step === "down") return S;
    /* sand in the compass */
    if (["cage", "call", "land"].includes(S.step)) { S.drift += (Math.sin(S.t * .9) * 60 + Math.sin(S.t * 2.3) * 40 - S.drift) * dt; S.wander += S.drift * dt; }
    else learn(S, "course", compass(S) / 30, .24, dt);
    if (S.step !== "lift" || S.h > .3) learn(S, "height", S.h, .25, dt); learn(S, "speed", S.v, .2, dt);
    /* the task in hand */
    const d = way(S), hold = (ok, time) => { S.held = ok ? S.held + dt : 0; return S.held > time; }; S.near = Math.min(S.near, d);
    if (S.step === "lift" && hold(Math.abs(S.h - 3) < .4, .8)) go(S, "turn");
    else if (S.step === "turn" && hold(Math.abs(wrap(S.hdg - FIRST * 30)) < 8, 1)) go(S, "mast");
    else if (S.step === "mast" && (d < .6 || (S.near < 1.6 && d > S.near + .15))) go(S, "turn2");
    else if (S.step === "turn2" && hold(Math.abs(wrap(S.hdg - SECOND * 30)) < 9, .8)) go(S, "way");
    else if (S.step === "way" && (S.since > 7 || d < 5.6)) go(S, "cage");
    else if (S.step === "cage" && d < 2.6) go(S, "call");
    else if (S.step === "call" && hold(S.h < 1.45 && S.v < 2.5, .5)) go(S, "land");
    S.low = S.h < .8 && !["lift", "call", "land"].includes(S.step) ? S.low + dt : 0;
    follow(S, dt); return S;
  };
  const touch = (S) => {
    const there = way(S) < .75 && (S.step === "land" || S.step === "call"), soft = S.vs > -.62 && Math.abs(S.roll) < 15 && S.v < 3.2;
    if (S.step === "lift") { S.h = 0; S.vs = Math.max(0, S.vs); return; }
    if (there && soft) { S.h = 0; S.beat = 0; S.vs = 0; go(S, "down"); return; }
    const hard = S.vs < -.3 || Math.abs(S.roll) > 15 || S.v > 3.5; S.h = .45; S.dip = 30; S.scrapes++; if (hard && S.bars > 1) S.bars--; S.event = hard ? "scrape" : there ? "scrape" : "away";
  };
  /* The dials are masses too: they come after the machine, and swing a little */
  const follow = (S, dt) => { const a = ahead(S), w = S.show; [w.x, w.vx] = pull(w.x, w.vx, a.x, 11, 5, dt); [w.y, w.vy] = pull(w.y, w.vy, a.y, 11, 5, dt); [w.way, w.vway] = pull(w.way, w.vway, way(S), 13, 6, dt); };
  /* The light of the panel */
  const light = (S) => S.step === "ground" ? "warm" : ["call", "land", "down"].includes(S.step) ? "green" : S.gust || S.low > .4 || S.event === "scrape" ? "red" : "cold";
  return { RAD, STEPS, START, MAST, WELL, FIRST, SECOND, clamp, wrap, fresh, start, lever, step, way, ahead, compass, light };
})();
if (typeof module !== "undefined") module.exports = FLIGHT;
