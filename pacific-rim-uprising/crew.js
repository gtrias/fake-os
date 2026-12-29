"use strict";
/* Two halves that move one body. No page here: a state, a step in time, and the other half.
   Places are in the circle of the visor: 1 is its radius, x to the right, y up. */
const CREW = (() => {
  const STEPS = ["dark", "sync", "wade", "grip", "raise", "turn", "gate", "done"];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt)), mixed = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
  /* Seconds that each step takes when nobody is apart */
  const TIME = { sync: 1.6, wade: 19, grip: 3.5, raise: 19, turn: 7, gate: 17 };
  const FAST = 1.15, HERS = .8, REACH = [1.45, 1], TIDE = { from: 410, to: 530, time: 200 }, METRES = 4;
  /* Where the work is, seen from the head of the machine, at p of the step */
  const goal = (step, p) => {
    if (step === "wade") return { x: .72 * Math.sin(p * Math.PI * 3) * (1 - p * .25), y: .16 * Math.sin(p * Math.PI * 4) };
    if (step === "grip") return { x: mixed(0, -.95, ease(p)), y: mixed(0, -.52, ease(p)) };
    if (step === "raise") { const a = ease(clamp(p / .9, 0, 1)) * Math.PI / 2; return { x: -.95 * Math.cos(a), y: -.52 + .82 * Math.sin(a) }; }
    if (step === "turn") return { x: .5 * Math.sin(p * Math.PI), y: mixed(.3, -.5, ease(p)) };
    if (step === "gate") return { x: .5 * Math.sin(p * Math.PI * 2), y: mixed(-.5, .42, p) };
    return { x: 0, y: 0 };
  };
  /* What comes from the sea: at p of a step it pushes one half away */
  const WAVES = [{ step: "wade", at: .55, half: "L", x: -1, y: .5 }, { step: "raise", at: .3, half: "R", x: 1, y: -.55 }, { step: "raise", at: .66, half: "L", x: -.9, y: -.75 }, { step: "gate", at: .5, half: "R", x: 1, y: .1 }];
  const half = (x, y) => ({ x, y, vx: 0, vy: 0 });
  const fresh = (two = false) => ({ step: "dark", p: 0, t: 0, two, L: half(-.95, .34), R: half(.95, -.3), G: { x: 0, y: 0 }, gap: 1.9, together: 0, near: 0, load: 50, wave: null, met: 0, lost: null, tide: TIDE.from, late: false, work: 0, one: 0, widest: 0, slips: 0, slipping: false, events: [], track: [] });
  const gap = (S) => Math.hypot(S.L.x - S.R.x, S.L.y - S.R.y);
  const start = (S) => { if (S.step === "dark") { S.step = "sync"; S.events.push("sync"); } };
  const push = (h, want, dt) => { const n = Math.hypot(want.x, want.y), k = n > 1 ? 1 / n : 1; h.vx = near(h.vx, want.x * k * FAST, 7, dt); h.vy = near(h.vy, want.y * k * FAST, 7, dt); };
  const toward = (h, x, y, speed) => { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); if (d < .004) return { x: 0, y: 0 }; const v = Math.min(speed, d * 3.2) / FAST; return { x: dx / d * v, y: dy / d * v }; };
  /* The other half. She goes to the work, waits when you are far, and cannot come back alone when a wave took her. */
  const partner = (S) => {
    if (S.lost === "L") return toward(S.L, S.L.x + (S.R.x - S.L.x) * .12, S.L.y + (S.R.y - S.L.y) * .12, .1);
    const g = S.G, slow = S.lost === "R" ? .1 : S.gap > .6 ? .22 : 1, hand = .018;
    return toward(S.L, g.x + hand * Math.sin(S.t * 1.3) + (S.R.x - g.x) * .16, g.y + hand * Math.sin(S.t * 1.7) + (S.R.y - g.y) * .16, HERS * slow);
  };
  /* right, left: { x, y } between −1 and 1, or { to: [x, y] } for a finger. left counts only with two people. */
  const step = (S, right, left, dt) => {
    if (S.step === "dark" || S.step === "done") return;
    S.t += dt;
    const wish = (h, w) => w?.to ? toward(h, w.to[0], w.to[1], FAST) : w ?? { x: 0, y: 0 };
    push(S.R, wish(S.R, right), dt); push(S.L, S.two ? wish(S.L, left) : partner(S), dt);
    if (S.wave) {
      const w = S.wave; w.t += dt;
      if (w.t > 1.3 && w.t < 1.95) for (const k of S.two ? ["L", "R"] : [w.half]) { const sign = k === w.half ? 1 : -1; S[k].vx = sign * w.x * 1.5; S[k].vy = sign * w.y * 1.5; }
      if (w.t >= 1.95) { S.lost = S.two ? null : w.half; S.wave = null; S.events.push(S.two ? "apart" : "lost" + w.half); }
    } else if (S.step === "gate" && S.p > .55 && !S.lost) S.R.vx += 1.1 * dt; /* the current through the gate pulls at the right */
    for (const h of [S.L, S.R]) { h.x = clamp(h.x + h.vx * dt, -REACH[0], REACH[0]); h.y = clamp(h.y + h.vy * dt, -REACH[1], REACH[1]); }
    S.gap = gap(S); if (S.lost && S.gap < .24) { S.lost = null; S.events.push("found"); }
    S.G = goal(S.step, S.p); const mx = (S.L.x + S.R.x) / 2, my = (S.L.y + S.R.y) / 2;
    S.together = clamp(1 - (S.gap - .16) / .4, 0, 1); S.near = clamp(1 - (Math.hypot(mx - S.G.x, my - S.G.y) - .2) / .4, 0, 1);
    /* Who is nearer to the work carries more of it */
    const dl = Math.hypot(S.L.x - S.G.x, S.L.y - S.G.y), dr = Math.hypot(S.R.x - S.G.x, S.R.y - S.G.y); S.load = near(S.load, clamp(50 + (dl - dr) * 38, 4, 96), 6, dt);
    if (S.step !== "sync") {
      S.work += dt; S.one += S.together * dt; S.widest = Math.max(S.widest, S.gap);
      S.tide = Math.min(TIDE.to, TIDE.from + (TIDE.to - TIDE.from) * S.work / TIDE.time); if (S.tide >= TIDE.to && !S.late) { S.late = true; S.events.push("late"); }
    }
    if (!(S.track.length && S.t - S.track.at(-1)[0] < .12)) { S.track.push([S.t, S.L.x, S.L.y, S.R.x, S.R.y, S.gap]); if (S.track.length > 260) S.track.shift(); }
    const heavy = S.step === "raise" || S.step === "gate"; let rate = S.together * S.near / TIME[S.step]; if (S.step === "sync") rate = S.gap < .22 ? 1 / TIME.sync : 0;
    if (S.step === "raise" && S.p > .92 && S.gap > .3) rate = 0; /* the stones only sit when both are quiet */
    const slips = heavy && S.gap > .62 && S.p > .02 && S.p < .97; if (slips && !S.slipping && !S.wave && !S.lost) { S.slips++; S.events.push("slip"); } S.slipping = slips; if (slips) rate = -.012;
    S.p = clamp(S.p + rate * dt, 0, 1);
    const w = WAVES[S.met]; if (w && !S.wave && !S.lost && (w.step === S.step && S.p >= w.at)) { S.met++; S.wave = { ...w, t: 0 }; S.events.push("wave" + w.half); }
    if (S.p >= 1 && !S.wave && !S.lost) { S.step = STEPS[STEPS.indexOf(S.step) + 1]; S.p = 0; S.events.push(S.step); while (WAVES[S.met] && STEPS.indexOf(WAVES[S.met].step) < STEPS.indexOf(S.step)) S.met++; if (S.step === "done") S.slipping = false; }
  };
  /* What the machine has done so far, from 0 to 1, for the picture */
  const done = (S) => { const i = STEPS.indexOf(S.step), at = (name) => { const j = STEPS.indexOf(name); return i > j ? 1 : i === j ? S.p : 0; }; return { wade: at("wade"), grip: at("grip"), raise: at("raise"), turn: at("turn"), gate: at("gate") }; };
  const metres = (S) => S.gap * METRES;
  return { STEPS, TIDE, WAVES, fresh, start, step, goal, done, metres, clamp, near, mixed, ease };
})();
if (typeof module !== "undefined") module.exports = CREW;
