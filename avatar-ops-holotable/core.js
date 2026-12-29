"use strict";
/* The link, without a page: scan, five areas, two rhythms, a walk, a way back, and a search on the table.
   step(dt) moves the time; every other function is something the visitor does and returns true when it counts. */
(function (root) {
  const G = root.GROUND || require("./ground.js"), { clamp } = G;
  /* Areas in units of the glass (1280 x 720), head looking to the right. */
  const AREAS = [
    { id: "ST", name: "Sight", x: 552, y: 236, r: 62, hint: "Sight sits at the very back of the head." },
    { id: "TC", name: "Touch", x: 690, y: 116, r: 62, hint: "Touch runs over the crown, at the very top." },
    { id: "SP", name: "Speech", x: 868, y: 232, r: 60, hint: "Speech is at the front, behind the brow." },
    { id: "HR", name: "Hearing", x: 748, y: 312, r: 54, hint: "Hearing is low, in the middle, level with the ear." },
    { id: "BL", name: "Balance", x: 606, y: 344, r: 52, hint: "Balance is low at the back, above the neck." },
  ];
  const LID = 1.6, SCAN = 6, HOLD = 2, WAKE = 5, LEG = 9, LIE = 3, LEAVE = 4, PASS = 4;
  const DRIFT = .010, WEAK = .40, LIMIT = .06;
  const near = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);

  function create(seed = 1) {
    let s = seed >>> 0 || 1; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    const S = {
      phase: "open", t: 0, lid: 1, ring: 0, lit: AREAS.map(() => false), order: AREAS.map((_, i) => i), misses: 0,
      rate: 40, lag: 40, goal: { rate: 58 + Math.round(rnd() * 14), lag: -30 + Math.round(rnd() * 24) }, held: 0,
      sync: 0, link: 0, way: 0, lying: false, pulse: 72, beats: 0, safe: null, body: null, last: null,
      pass: [0, 0], running: -1, echo: null, spots: [], flag: { u: .5, v: .5 }, tries: 0, said: "", saved: false,
    };
    for (let i = 4; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [S.order[i], S.order[j]] = [S.order[j], S.order[i]]; }
    const go = (phase) => { S.phase = phase; S.t = 0; S.said = ""; return true; };
    const wanted = () => S.phase === "areas" ? S.order[S.lit.filter(Boolean).length] : -1;
    const match = () => clamp(1 - Math.abs(S.rate - S.goal.rate) / 26 - Math.abs(S.lag - S.goal.lag) / 60);
    const where = () => { const i = Math.min(G.WALK.length - 2, Math.floor(S.way)), f = Math.min(1, S.way - i), a = G.WALK[i], b = G.WALK[i + 1]; return { u: a.u + (b.u - a.u) * f, v: a.v + (b.v - a.v) * f, heading: Math.atan2(b.u - a.u, -(b.v - a.v)) }; };
    const place = () => G.WALK[Math.round(S.way)];

    /* Two passes, two echoes each: four crossings, and only one has her ground height. */
    function hide(b) {
      let best = null; const c = Array.from({ length: 19 }, (_, i) => .14 + i * .04);
      for (const u of c) for (const v of c) {
        if (Math.abs(u - b.u) < .15 || Math.abs(v - b.v) < .15) continue;
        const all = [b, { u, v: b.v }, { u: b.u, v }, { u, v }]; if (!all.every((p) => G.land(p.u, p.v))) continue;
        const hs = all.map((p) => G.height(p.u, p.v)), gap = Math.min(...hs.slice(1).map((h) => Math.abs(h - hs[0]))); if (!best || gap > best.gap) best = { gap, u, v };
      }
      S.echo = { u: [b.u, best.u], v: [b.v, best.v] };
      S.spots = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => ({ u: S.echo.u[i], v: S.echo.v[j] })).sort((p, q) => p.u - q.u || p.v - q.v).map((p, i) => ({ n: i + 1, ...p, h: Math.round(G.height(p.u, p.v)) }));
    }
    function leave(safe) {
      const w = where(); S.safe = safe; S.body = { u: w.u, v: w.v, h: Math.round(G.height(w.u, w.v)) }; S.last = place().name;
      const m = G.MARKS.map((k) => ({ k, d: near(k, w) })).sort((a, b) => a.d - b.d)[0], a = Math.atan2(m.k.u - w.u, -(m.k.v - w.v));
      S.body.mark = m.k.name; S.body.far = Math.round(m.d * G.SPAN / 10) * 10; S.body.side = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][(Math.round(a / (Math.PI / 4)) + 8) % 8];
      hide(w); S.pulse = safe ? 80 : 168; S.sync = safe ? S.sync : 0; if (!safe) S.lit.fill(false);
      return go(safe ? "leaving" : "back");
    }
    const api = {
      S, AREAS, wanted, match, where, place,
      lid() { return S.phase === "open" && S.lid === 1 ? go("closing") : false; },
      scan() { return S.phase === "scan" && !S.t ? ((S.t = .001), true) : false; },
      touch(i) {
        const w = wanted(); if (w < 0 || !AREAS[i]) return false;
        if (S.lit[i]) { S.said = `${AREAS[i].name} is already open.`; return false; }
        if (i !== w) { S.misses++; S.pulse = Math.min(130, S.pulse + 9); S.said = `That was ${AREAS[i].name.toLowerCase()}. It closed again.`; return false; }
        S.lit[i] = true; S.said = `${AREAS[i].name} is open.`; if (S.lit.every(Boolean)) go("tune"); return true;
      },
      tune(rate, lag) { if (S.phase !== "tune") return false; S.rate = clamp(Math.round(rate), 40, 90); S.lag = clamp(Math.round(lag), -50, 50); return true; },
      steady() { if (S.phase !== "there" && S.phase !== "lie") return false; S.sync = Math.min(1, S.sync + .22); return true; },
      lie() { if (S.phase !== "there" || S.t < WAKE) return false; S.lying = true; return go("lie"); },
      off() { if (S.phase === "there") return leave(false); if (S.phase === "lie" && S.t >= LIE) return leave(true); if (S.phase === "lie") return leave(false); return false; },
      up() { return S.phase === "back" && S.lid === 1 ? go("search") : false; },
      pass(i) { if (S.phase !== "search" || S.running >= 0 || S.pass[i] >= 1) return false; S.running = i; return true; },
      point(u, v) { if (S.phase !== "search" || !G.land(u, v)) return false; S.flag.u = u; S.flag.v = v; return true; },
      nudge(du, dv) { return api.point(S.flag.u + du, S.flag.v + dv); },
      plant() {
        if (S.phase !== "search") return false;
        if (S.pass.some((p) => p < 1)) { S.said = "Listen first: run both passes."; return false; }
        S.tries++; if (near(S.flag, S.body) <= LIMIT) return go("found");
        const h = Math.round(G.height(S.flag.u, S.flag.v)); S.said = S.spots.some((p) => near(p, S.flag) <= LIMIT) ? `Nobody here. The ground is ${h} m; hers was ${S.body.h} m.` : "No echo here. Put the flag where two stripes cross."; return false;
      },
      save() { if (S.phase !== "found" || S.saved) return false; return S.saved = true; },
      stage() { return ["open", "closing", "scan"].includes(S.phase) ? 0 : S.phase === "areas" ? 1 : S.phase === "tune" ? 2 : S.phase === "there" ? 3 : ["lie", "leaving", "back"].includes(S.phase) ? 4 : 5; },
      step(dt) {
        const P = S.phase, calm = (to, k = .25) => { S.pulse += (to - S.pulse) * Math.min(1, dt * k); };
        if (P !== "scan" || S.t) S.t += dt; if (P !== "open") S.beats += dt * S.pulse / 60;
        if (P === "closing") { S.lid = clamp(1 - S.t / LID); if (!S.lid) { go("scan"); S.t = 0; } }
        else if (P === "scan") { S.ring = clamp(S.t / SCAN); calm(66); if (S.ring === 1) go("areas"); }
        else if (P === "areas") calm(66);
        else if (P === "tune") { const m = match(); S.sync = m; S.held = m >= .86 ? S.held + dt : 0; calm(60); if (S.held >= HOLD) { S.sync = 1; go("there"); } }
        else if (P === "there" || P === "lie") {
          S.link += dt; S.sync = clamp(S.sync - DRIFT * dt); calm(S.sync < WEAK ? 112 : 58);
          if (P === "there" && S.t > WAKE) S.way = Math.min(G.WALK.length - 1, S.way + dt / LEG);
          if (!S.sync) leave(false);
        } else if (P === "leaving") { const left = Math.ceil(5 * (1 - S.t / LEAVE)); S.lit = S.lit.map((_, i) => i < left); S.sync = Math.min(S.sync, clamp(1 - S.t / LEAVE)); calm(72); if (S.t >= LEAVE) { S.lit.fill(false); S.sync = 0; go("back"); } }
        else if (P === "back") { S.lid = clamp(S.t / LID); calm(76, .12); }
        else if (P === "search") { calm(74, .12); if (S.running >= 0) { S.pass[S.running] = clamp(S.pass[S.running] + dt / PASS); if (S.pass[S.running] === 1) S.running = -1; } }
      },
      /** What to do now, in plain words. */
      task() {
        const w = AREAS[wanted()], b = S.body;
        switch (S.phase) {
          case "open": return ["Lie down", "Ada Quill will sleep here and wake in another body, on the isle of Carrow. Close the lid to begin."];
          case "closing": return ["Lie down", "The lid is closing."];
          case "scan": return ["First scan", S.t ? "The rings are reading her head, from the crown to the neck." : "She lies still. Start the scan."];
          case "areas": return [`Open: ${w.name.toLowerCase()}`, `${S.said ? S.said + " " : ""}${w.hint} Touch it on the brain.`];
          case "tune": return ["Match the two rhythms", S.held ? "They match. Hold it there." : "White is Ada, yellow is the other body. Move rate and lag until the lines are one."];
          case "there": return S.t < WAKE ? ["Awake on Carrow", "The other body opens its eyes."] : [S.sync < WEAK ? "The link is thin" : "Awake on Carrow", S.sync < WEAK ? "Steady the link now, or it will break by itself." : S.way < G.WALK.length - 1 ? `She is walking to ${G.WALK[Math.min(G.WALK.length - 1, Math.floor(S.way) + 1)].name}. Before you break off, let her lie down.` : "She has reached the pine. Let her lie down before you break off."];
          case "lie": return S.t < LIE ? ["Lying down", "Wait until the other body lies still."] : ["Safe to break off", "The body rests on the ground. You can break off now."];
          case "leaving": return ["Coming back", "The areas close one by one."];
          case "back": return S.safe ? ["Back", "Ada is awake in the link room. The other body sleeps outside. Find it on the table."] : ["Back too fast", "The link broke while the body was on its feet. It fell where it stood. Find it on the table."];
          case "search": return [S.said ? "Not yet" : S.pass.every((p) => p === 1) ? "Which crossing?" : "Listen for the body", S.said || (S.pass.every((p) => p === 1) ? `Four crossings, one body. Ada remembers ground at ${b.h} m and ${markWords(b)}. Put the flag there.` : S.running >= 0 ? "The pass is reading the isle." : S.pass.some(Boolean) ? "One stripe is not enough. Run the other pass." : "Run the two passes. Each leaves stripes where something breathes.")];
          default: return S.saved ? ["Entry kept", "A crew is on its way. The next link can begin."] : ["Found", `${b.h} m, ${markWords(b)}. The body is ${S.safe ? "asleep and dry" : "bruised, but breathing"}. Keep the entry in the log.`];
        }
      },
    };
    return api;
  }
  const markWords = (b) => `the ${b.mark.toLowerCase()} ${b.far} m to the ${b.side}`;
  root.CORE = { create, AREAS, markWords, LIMIT, WAKE, LIE, LEG };
  if (typeof module !== "undefined") module.exports = root.CORE;
})(typeof window === "undefined" ? globalThis : window);
