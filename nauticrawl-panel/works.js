"use strict";
/* The works of the machine, without a page: what each control does, steam, oil, heat, cells, the walk, the lamps.
   Every time is on the machine's own clock G.t, in seconds. Nothing here can be lost for good: whatever stops can be started again. */
const WORKS = (() => {
  const L = typeof LAKE === "undefined" ? require("./lake.js") : LAKE;
  const NIGHTS = [{ lamps: ["4", "1", "2"], wave: [[0, 2, 1, 2], [2, 0, 0, 1], [1, 2, 0, 2]] }, { lamps: ["6", "3", "5"], wave: [[2, 1, 2, 0], [0, 0, 2, 1], [2, 0, 1, 0]] }];
  const LABELS = ["cell", "scope", "oil", "spark", "wheel", "stride", "vent", "look", "knock", "listen", "hook", "light"];
  const STEP = 20, TURN = 6, WARM = 68, HOT = 88, COOL = 62, SIGHT = 3.1, FERRY = 9, same = (a, b) => a[0] === b[0] && a[1] === b[1];

  const fresh = (night = 0, labels = []) => {
    const n = NIGHTS[night % NIGHTS.length], lamps = n.lamps.map((m, i) => ({ mark: m, name: L.SPOTS[m], at: L.find(m), wave: n.wave[i], lit: false }));
    /* the eel sleeps three paces along the way between the last two lamps */
    let eel = lamps[1].at; for (let i = 0; i < 3; i++) eel = L.beside(...eel, L.way(eel, lamps[2].at).first);
    return { t: 0, night, cell: false, charge: 5, scope: false, oil: 0, engine: false, steam: 0, heat: 12, hot: false, warm: false, at: L.find("S"), way: 0, lamps, pick: 0, hook: null, levers: [1, 1, 1, 1],
      eel: { at: eel, awake: false }, sweeps: [], turned: null, moved: null, ping: null, woken: -9, woke: -9, seen: -9, rest: 0, ferry: null, end: false, light: false, labels: new Set(labels), paces: 0, news: [] };
  };
  const tell = (G, what, more) => { G.news.push({ what, ...more }); return what; };
  const learn = (G, id) => { if (!G.labels.has(id)) { G.labels.add(id); G.news.push({ what: "label", id }); } };
  const live = (G) => G.cell && G.charge > 0, lampHere = (G) => G.lamps.find((l) => same(l.at, G.at)) || null, left = (G) => G.lamps.filter((l) => !l.lit).length;
  const sees = (G) => live(G) && G.scope;
  const ahead = (G) => L.beside(...G.at, G.way), eelAt = (G, at) => !G.eel.awake && same(G.eel.at, at);
  const near = (G) => { let best = 0, far = 99; G.lamps.forEach((l, i) => { if (l.lit) return; const d = L.way(G.at, l.at).paces; if (d < far) { far = d; best = i; } }); return best; };

  const sweep = (G, from, to) => { if (!sees(G)) return; G.sweeps.push({ at: G.at, t: G.t, from, to, edge: L.look(...G.at, from, to, SIGHT) }); if (G.sweeps.length > 90) G.sweeps.splice(0, 1); };
  const ahead3 = (G) => sweep(G, G.way * 60 - 62, G.way * 60 + 62);
  const ring = (G, at, kind) => { if (sees(G)) G.ping = { at, kind, t: G.t }; };
  const drain = (G, n) => { if (G.engine) return; G.charge = Math.max(0, G.charge - n); if (G.charge === 0) { G.rest = 0; tell(G, "dark"); } else if (G.charge <= 2) tell(G, "low"); };

  const DO = {
    cell(G) {
      G.cell = !G.cell; G.woke = G.seen = G.t; if (!G.cell) { G.engine = false; G.hook = null; G.rest = 0; return tell(G, "cell.off"); }
      if (G.charge < 1) return tell(G, "cell.flat"); learn(G, "cell"); tell(G, "cell.on"); if (G.scope) { G.seen = G.t + 1.5; ring0(G); } return "cell.on";
    },
    scope(G) { G.scope = !G.scope; if (!live(G)) return tell(G, "scope.dead"); if (!G.scope) return tell(G, "scope.off"); learn(G, "scope"); G.seen = G.t; ring0(G); return tell(G, "scope.on"); },
    oil(G) { learn(G, "oil"); if (G.oil > 82) { G.oil = 100; return tell(G, "oil.over"); } G.oil = Math.min(100, G.oil + 30); return tell(G, "oil.pour"); },
    spark(G) {
      if (G.engine) { G.engine = false; return tell(G, "spark.off"); } if (!live(G)) return tell(G, "spark.dry"); if (G.oil < 1) return tell(G, "spark.cough");
      learn(G, "spark"); G.engine = true; return tell(G, "spark.on");
    },
    left: (G) => turn(G, -1), right: (G) => turn(G, 1),
    stride(G) {
      if (G.end || G.ferry !== null) return tell(G, "stride.wait"); if (G.hot) return tell(G, "stride.hot"); if (G.steam < STEP) return tell(G, G.engine ? "stride.soon" : "stride.cold");
      const to = ahead(G); if (!L.open(...to)) { G.steam -= 4; return tell(G, "stride.rock"); } if (eelAt(G, to)) { ring(G, to, "eel"); G.seenEel = true; return tell(G, "stride.soft"); }
      if (G.hook) { G.hook = null; tell(G, "unhook"); }
      learn(G, "stride"); G.moved = { from: G.at, t: G.t }; const was = G.at; G.at = to; G.paces++; G.steam -= STEP; warm(G, 6); if (G.eel.awake) G.eel.at = was; ahead3(G);
      if (!G.lamps[G.pick] || G.lamps[G.pick].lit) G.pick = near(G);
      const l = lampHere(G), s = L.sign(...to); if (l) { ring(G, to, "lamp"); return tell(G, l.lit ? "arrive.lit" : "arrive", { lamp: l }); }
      if (sees(G) && eelNear(G) && !G.seenEel) { G.seenEel = true; ring(G, G.eel.at, "eel"); return tell(G, "breath"); }
      return tell(G, "step", { sign: s });
    },
    vent(G) { if (G.steam < 5 && G.heat < 35) return tell(G, "vent.none"); learn(G, "vent"); G.heat = Math.max(20, G.heat - 48); G.steam = Math.max(0, G.steam - 45); G.vented = G.t; tell(G, "vent"); cool(G); wake(G); return "vent"; },
    look(G) { if (!sees(G)) return tell(G, "look.blind"); learn(G, "look"); sweep(G, G.way * 60, G.way * 60 + 360); tell(G, "look"); drain(G, 1); return "look"; },
    knock(G) {
      if (!live(G)) return tell(G, "knock.dead"); learn(G, "knock"); const l = G.lamps[G.pick]; ring(G, G.at, "out"); if (!wake(G)) { ring(G, l.at, "lamp"); tell(G, "knock", { lamp: l, ...L.toward(G.at, l.at) }); } drain(G, 1); return "knock";
    },
    up: (G) => pick(G, -1), down: (G) => pick(G, 1),
    hook(G) {
      if (!live(G)) return tell(G, "hook.dead"); if (G.hook) { G.hook = null; return tell(G, "unhook"); } const l = lampHere(G); if (!l) return tell(G, "hook.none"); if (l.lit) return tell(G, "hook.lit", { lamp: l });
      learn(G, "hook"); G.hook = l; G.hooked = G.t; G.levers = [1, 1, 1, 1]; return tell(G, "hook", { lamp: l });
    },
    light(G) { learn(G, "light"); G.light = !G.light; return tell(G, G.light ? "light.on" : "light.off"); },
    mug: (G) => tell(G, "mug"),
  };
  const ring0 = (G) => { G.sweeps.push({ at: G.at, t: G.seen, from: G.way * 60, to: G.way * 60 + 360, edge: L.look(...G.at, G.way * 60, G.way * 60 + 360, SIGHT) }); };
  const eelNear = (G) => !G.eel.awake && L.way(G.at, G.eel.at).paces <= 2;
  const wake = (G) => { if (!eelNear(G)) return false; G.eel.awake = true; G.woken = G.t; const back = G.at; ring(G, G.eel.at, "eel"); G.eel.at = back; tell(G, "eel"); return true; };
  const turn = (G, d) => {
    if (G.steam < TURN) return tell(G, G.engine ? "stride.soon" : "turn.cold"); if (G.hot) return tell(G, "stride.hot"); learn(G, "wheel");
    G.turned = { from: G.way, d, t: G.t }; G.way = (G.way + d + 6) % 6; G.steam -= TURN; warm(G, 1); ahead3(G); return tell(G, "turn", { d });
  };
  const pick = (G, d) => { if (!live(G)) return tell(G, "listen.dead"); learn(G, "listen"); G.pick = (G.pick + d + 3) % 3; const l = G.lamps[G.pick]; ring(G, l.at, "lamp"); return tell(G, "listen", { lamp: l, ...L.toward(G.at, l.at) }); };
  const warm = (G, n) => { G.heat = Math.min(100, G.heat + n); if (!G.hot && G.heat >= HOT) { G.hot = true; tell(G, "hot"); } else if (!G.warm && G.heat >= WARM) { G.warm = true; tell(G, "warm"); } };
  const cool = (G) => { if (G.heat < COOL) { G.warm = false; if (G.hot) { G.hot = false; tell(G, "cool"); } } };

  const touch = (G, id) => DO[id](G);
  /* Lever i to height 0 (low), 1 or 2 (high). */
  const lever = (G, i, h) => {
    if (!G.hook) return tell(G, "lever.shut"); h = Math.max(0, Math.min(2, h)); if (h === G.levers[i]) return ""; G.levers[i] = h;
    if (G.levers.some((v, k) => v !== G.hook.wave[k])) return tell(G, "lever", { i, right: h === G.hook.wave[i] });
    const l = G.hook; l.lit = true; l.t = G.t; G.hook = null; tell(G, "lit", { lamp: l, left: left(G) }); if (left(G)) G.pick = near(G); else G.ferry = G.t + 1.2; return "lit";
  };

  const step = (G, dt) => {
    G.t += dt;
    if (G.engine) {
      const rise = Math.min(100 - G.steam, 22 * dt); G.steam += rise; G.oil = Math.max(0, G.oil - rise * .12); warm(G, rise * .05); G.charge = Math.min(10, G.charge + dt / 3);
      if (G.oil <= 0) { G.engine = false; tell(G, "oil.out"); } else if (G.oil < 12 && !G.dry) { G.dry = true; tell(G, "oil.low"); }
    } else G.steam = Math.max(0, G.steam - 1.5 * dt);
    if (G.oil > 20) G.dry = false;
    const floor = G.engine ? 30 : 12; if (G.heat > floor) { G.heat = Math.max(floor, G.heat - (G.engine ? .7 : 1.5) * dt); cool(G); }
    if (!G.cell && G.charge < 4) { G.rest += dt; if (G.rest > 2.5) { G.charge = 4; tell(G, "rested"); } }
    if (G.ferry !== null && !G.end && G.t > G.ferry) { if (!G.passing) { G.passing = true; tell(G, "ferry"); } if (G.t > G.ferry + FERRY) { G.end = true; tell(G, "end"); } }
  };
  /* Is anything still on its way? 2: quick, 1: only a needle that creeps, 0: nothing has to be drawn. */
  const active = (G) => {
    const ago = (t) => G.t - t; if ((G.cell && (ago(G.woke) < 3.4 || ago(G.seen) < 3.4)) || (G.engine && G.steam < 99.9) || (G.sweeps.length && ago(G.sweeps[G.sweeps.length - 1].t) < 1.2) || (G.turned && ago(G.turned.t) < .5) || (G.moved && ago(G.moved.t) < .5) || (G.ping && ago(G.ping.t) < 1.3) || (G.vented && ago(G.vented) < 1.2) || (G.hook && ago(G.hooked) < .4) || G.lamps.some((l) => l.lit && ago(l.t) < 2.5) || (G.ferry !== null && !G.end)) return 2;
    return (G.engine ? G.charge < 10 || G.heat > 30.1 : G.steam > 0 || G.heat > 12.1) || (!G.cell && G.charge < 4) ? 1 : 0;
  };

  /* What one could do next: the control, and why. The hint uses it, and the test walks a whole night with it. */
  const advice = (G) => {
    if (G.end) return { id: "again", why: "end" }; if (G.ferry !== null) return { id: null, why: "ferry" };
    if (!live(G)) return G.cell || G.charge >= 1 ? { id: "cell", why: G.charge < 1 ? "rest" : "cell" } : { id: null, why: "resting" };
    if (!G.scope) return { id: "scope", why: "scope" };
    if (G.hook) { const i = G.levers.findIndex((v, k) => v !== G.hook.wave[k]); return { id: "lever" + i, why: "lever", i, up: G.hook.wave[i] > G.levers[i] }; }
    if (G.hot) return { id: "vent", why: "vent" }; if (G.oil < 10) return { id: "oil", why: "oil" }; if (!G.engine) return { id: "spark", why: "spark" };
    const l = lampHere(G); if (l && !l.lit) return { id: "hook", why: "hook" }; if (G.steam < STEP) return { id: null, why: "steam" };
    const goal = G.lamps[G.pick].lit ? G.lamps[near(G)] : G.lamps[G.pick], { first, paces } = L.way(G.at, goal.at), d = (first - G.way + 6) % 6;
    if (d) return { id: d <= 3 ? "right" : "left", why: "turn", lamp: goal, paces }; if (eelAt(G, ahead(G))) return { id: "knock", why: "eel" }; return { id: "stride", why: "stride", lamp: goal, paces };
  };
  return { fresh, touch, lever, step, active, advice, live, sees, lampHere, left, ahead, near, LABELS, NIGHTS, STEP, TURN, WARM, HOT, SIGHT, FERRY };
})();
if (typeof module !== "undefined") module.exports = WORKS;
