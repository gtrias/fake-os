"use strict";
/* The knot game, without a page. The board is 16 wide (x from -8 to 8) and 12.4 deep (z from 0, near, to 12.4).
   Time moves only through step(dt, input), and chance comes from the seed. */
(function (root) {
  const W = 8, D = 12.4, SPEED = 6.6;
  const ROUNDS = [   /* arms of the spiral, seconds between rings, their speed and turn, weight of the core */
    { arms: 5, every: .29, speed: 2.4, turn: .36, hp: 50, dark: true },
    { arms: 7, every: .27, speed: 2.7, turn: .44, hp: 78, burrs: 4, warm: 6 },
    { arms: 7, every: .25, speed: 2.9, turn: .48, hp: 125, blocks: 5, warm: 5, beams: 4.6, sway: 2.4 },
  ];
  const DEFAULTS = { round: 0, seed: 1, easy: false, hold: 100, every: .15, weight: 1, fan: 1, cost: 20, slim: false, clock: 60, slow: 1 };
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function create(options) {
    const O = { ...DEFAULTS, ...options }, R = ROUNDS[O.round];
    let seed = O.seed >>> 0 || 1;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const pace = O.slow * (O.easy ? .62 : 1), cost = O.easy ? O.cost / 2 : O.cost, body = O.slim ? .1 : .16;
    const G = {
      round: O.round, phase: R.dark ? "dark" : "intro", t: 0, since: 0, clock: O.clock, timed: !O.easy, hold: O.hold, safe: 0, why: null, light: R.dark ? 1.7 : 99,
      ship: { x: 0, z: 1.8, to: Math.PI / 2 }, core: { x: 0, z: 8.4, hp: R.hp, max: R.hp, flash: 0 }, dots: [], shots: [], burrs: [], blocks: [], beams: [], sparks: [], nodes: [], events: [], hits: 0,
    };
    if (R.dark) G.nodes = [-5, 0, 5].map((x) => ({ x, z: 6.2, lit: false }));
    for (let i = 0; i < (R.burrs || 0); i++) G.burrs.push({ a: i * Math.PI * 2 / R.burrs + .4, x: 0, z: 0, hp: 7, max: 7, wait: 1.2 + i * .45, flash: 0 });
    for (let i = 0; i < (R.blocks || 0); i++) G.blocks.push({ x: (i - 2) * 1.7, z: 6.1 - Math.abs(i - 2) * .35, hp: 9, max: 9, flash: 0 });
    let ring = 0, rings = 0, spin = 0, cool = 0, beam = 3;
    const go = (phase) => { G.phase = phase; G.since = 0; G.events.push(phase); };
    const place = () => G.burrs.forEach((b) => { b.x = G.core.x + Math.cos(b.a) * 2.5; b.z = G.core.z + Math.sin(b.a) * 2.1; });
    place();
    const spark = (x, z, n, warm) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = 1 + rnd() * 4; G.sparks.push({ x, z, h: .3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vh: 1 + rnd() * 3, life: .5 + rnd() * .6, warm }); } };
    const dot = (x, z, a, v, warm) => G.dots.push({ x: x + Math.cos(a) * .8, z: z + Math.sin(a) * .8, vx: Math.cos(a) * v * pace, vz: Math.sin(a) * v * pace, warm });

    /** The nearest thing worth a stitch. The core counts only without burrs around it. */
    function target() {
      const list = G.burrs.length ? G.burrs : [G.core];
      return list.reduce((a, b) => (far(b, G.ship) < far(a, G.ship) ? b : a));
    }
    function hurt() {
      if (G.safe > 0) return;
      G.hold = Math.max(0, G.hold - cost); G.safe = 1.4; G.hits++; G.events.push("hit"); spark(G.ship.x, G.ship.z, 8);
      G.dots = G.dots.filter((d) => far(d, G.ship) > 1.9);
      if (G.hold <= 0) { G.why = "hold"; go("lost"); }
    }
    function move(dt, input) {
      const s = G.ship; let dx = input.x || 0, dz = input.z || 0, v = SPEED;
      if (input.to) { dx = input.to.x - s.x; dz = input.to.z - s.z; v = Math.min(SPEED * 1.15, Math.hypot(dx, dz) * 14); }
      const n = Math.hypot(dx, dz); if (n > .001) { s.x += dx / n * v * dt; s.z += dz / n * v * dt; }
      for (const b of G.blocks) { const ox = s.x - b.x, oz = s.z - b.z, q = .72; if (Math.abs(ox) < q && Math.abs(oz) < q) { if (Math.abs(ox) > Math.abs(oz)) s.x = b.x + Math.sign(ox) * q; else s.z = b.z + (oz < 0 ? -q : q); } }
      s.x = Math.max(-W + .3, Math.min(W - .3, s.x)); s.z = Math.max(.3, Math.min(D - .3, s.z));
      if (G.phase === "dark") { if (n > .001) s.to = Math.atan2(dz, dx); } else { const t = target(); s.to = Math.atan2(t.z - s.z, t.x - s.x); }
    }
    function sew(dt, on) {
      cool -= dt; if (!on || cool > 0) return; cool = O.every;
      const s = G.ship;
      for (let i = 0; i < O.fan; i++) { const a = s.to + (i - (O.fan - 1) / 2) * .16; G.shots.push({ x: s.x + Math.cos(a) * .5, z: s.z + Math.sin(a) * .5, vx: Math.cos(a) * 17, vz: Math.sin(a) * 17, a, w: O.weight }); }
      G.events.push("stitch");
    }
    function threat(dt) {
      const late = O.round === 2 && G.core.hp < G.core.max / 2, arms = R.arms + (late ? 2 : 0);
      if (R.sway) G.core.x = Math.sin(G.t * .5) * R.sway;
      spin += R.turn * dt * (late ? -1.15 : 1); ring -= dt * pace;
      if (ring <= 0) { ring = R.every; rings++; for (let i = 0; i < arms; i++) dot(G.core.x, G.core.z, spin + i * 6.2832 / arms, R.speed, R.warm && rings % R.warm === 0); }
      for (const b of G.burrs) { b.a += dt * .35 * pace; b.wait -= dt * pace; if (b.wait <= 0) { b.wait = 1.6; dot(b.x, b.z, Math.atan2(G.ship.z - b.z, G.ship.x - b.x), 3, true); } }
      place();
      if (R.beams) { beam -= dt * pace; if (beam <= 0) { beam = R.beams; const a = Math.atan2(G.ship.z - G.core.z, G.ship.x - G.core.x); for (const o of late ? [-.55, 0, .55] : [-.3, .3]) G.beams.push({ a: a + o, t: 0 }); } }
      for (const b of G.beams) {
        b.t += dt * pace; if (b.t < 1 || b.t > 1.9) continue;
        const dx = G.ship.x - G.core.x, dz = G.ship.z - G.core.z, on = dx * Math.cos(b.a) + dz * Math.sin(b.a), off = Math.abs(dz * Math.cos(b.a) - dx * Math.sin(b.a));
        if (on > 0 && off < .16 + body) hurt();
      }
      G.beams = G.beams.filter((b) => b.t < 2);
    }
    function strike(shot) {
      for (const d of G.dots) if (d.warm && far(d, shot) < .42) { d.gone = true; spark(d.x, d.z, 3, true); return true; }
      for (const list of [G.blocks, G.burrs]) for (const b of list) if (far(b, shot) < (list === G.blocks ? .68 : .55)) { b.hp -= shot.w; b.flash = .08; if (b.hp <= 0) { spark(b.x, b.z, 14); G.events.push("burst"); } return true; }
      if (far(G.core, shot) < .85) { if (!G.burrs.length) { G.core.hp -= shot.w; G.core.flash = .08; } return true; }
      return false;
    }
    function step(dt, input = {}) {
      G.t += dt; G.since += dt;
      for (const p of G.sparks) { p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.h += p.vh * dt; p.vh -= 9 * dt; }
      G.sparks = G.sparks.filter((p) => p.life > 0);
      if (G.phase === "won" || G.phase === "lost") return;
      move(dt, input);
      if (G.phase === "dark") {
        for (const n of G.nodes) if (!n.lit && far(n, G.ship) < .85) { n.lit = true; G.light += .9; G.events.push("node"); }
        if (G.nodes.every((n) => n.lit)) go("light");
        return;
      }
      if (G.phase === "light") { G.light += dt * 14; if (G.since > 1.2) { G.light = 99; go("intro"); } return; }
      if (G.phase === "intro") { if (G.since > 1) go("play"); return; }
      if (G.timed && (G.clock -= dt) <= 0) { G.clock = 0; G.why = "clock"; go("lost"); return; }
      G.safe -= dt;
      for (const b of [G.core, ...G.burrs, ...G.blocks]) b.flash -= dt;
      sew(dt, input.sew || O.easy); threat(dt);
      if (G.phase !== "play") return;
      for (const s of G.shots) { s.x += s.vx * dt; s.z += s.vz * dt; s.gone = strike(s) || Math.abs(s.x) > W + .5 || s.z < -.5 || s.z > D + .5; }
      for (const d of G.dots) {
        d.x += d.vx * dt; d.z += d.vz * dt;
        if (Math.abs(d.x) > W + .2 || d.z < -.2 || d.z > D + .2 || G.blocks.some((b) => Math.abs(b.x - d.x) < .6 && Math.abs(b.z - d.z) < .6)) d.gone = true;
      }
      G.shots = G.shots.filter((s) => !s.gone); G.burrs = G.burrs.filter((b) => b.hp > 0); G.blocks = G.blocks.filter((b) => b.hp > 0);
      G.dots = G.dots.filter((d) => !d.gone);
      if (G.dots.some((d) => far(d, G.ship) < .2 + body)) hurt();
      if (far(G.core, G.ship) < .95 || G.burrs.some((b) => far(b, G.ship) < .6)) hurt();
      if (G.phase === "play" && G.core.hp <= 0) { G.dots = []; G.beams = []; G.shots = []; spark(G.core.x, G.core.z, 60, true); go("won"); }
    }
    G.step = step; G.target = target; G.pace = pace;
    return G;
  }
  const api = { create, ROUNDS, W, D, SPEED };
  if (typeof module === "object") module.exports = api; else root.KNOTS = api;
})(typeof window === "object" ? window : globalThis);
