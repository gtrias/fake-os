"use strict";
/* NIGHTJAR — the ship, its wheel, its lamp, the wind and the people. No page here: step(S, hands, dt) moves everything.
   Two ways of flying, and the wheel changes them: push it and the ship goes; pull it until the ship stands, and the wheel turns the lamp. */
(function (root, make) { if (typeof module === "object") module.exports = make(require("./town.js")); else root.FLIGHT = make(root.TOWN); })(this, (TOWN) => {
  const RAD = Math.PI / 180, SEATS = 4, FAST = 19, LIMIT = 62, REACH = 60, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), to = (v, w, d) => v < w ? Math.min(w, v + d) : Math.max(w, v - d), wrap = (a) => ((a % 360) + 540) % 360 - 180;
  const fresh = (seed = 1) => ({
    phase: "moored", mode: "flight", t: 0, air: 0, seed, x: TOWN.HILL.x - 32, y: TOWN.HILL.y + 25, alt: 30, vs: 0, hdg: 128, yaw: 0, v: 0, wheel: 0, push: 0, nose: 0, bank: 0,
    ax: 0, ay: 0, width: 9, wind: 18, from: 235, trips: 0, landings: [], fans: [1, 1, 1, 1], starting: 0, troubled: false,
    groups: TOWN.groups.map((g) => ({ id: g.id, state: "waits", open: Boolean(g.first), exact: false, look: 0, answer: 0 })), aboard: [], goal: "chapel", chosen: false, on: null, job: null, hail: 0, since: 0, events: [],
  });
  const info = (id) => TOWN.groups.find((g) => g.id === id), of = (S, id) => S.groups.find((g) => g.id === id), free = (S) => SEATS - S.aboard.reduce((n, id) => n + info(id).n, 0), saved = (S) => S.groups.reduce((n, g) => n + (g.state === "safe" ? info(g.id).n : 0), 0), ALL = TOWN.groups.reduce((n, g) => n + g.n, 0);
  /* Where the caller said, until somebody has seen or heard them. */
  const spot = (S, id) => { if (id === "hill") return TOWN.HILL; const g = info(id); return of(S, id).exact ? g : { x: g.near[0], y: g.near[1] }; };
  const range = (S, id = S.goal) => { const p = spot(S, id); return Math.hypot(p.x - S.x, p.y - S.y); }, bearing = (S, p) => Math.atan2(p.x - S.x, p.y - S.y) / RAD, turnTo = (S, id = S.goal) => wrap(bearing(S, spot(S, id)) - S.hdg);
  const waiting = (S) => S.groups.filter((g) => g.open && ["waits", "seen", "found"].includes(g.state)), home = (S) => Math.hypot(S.x - TOWN.HILL.x, S.y - TOWN.HILL.y) < 44, need = (S) => .5 + S.width * .1;
  /* The next sensible goal: a group that fits, the nearest first; with nobody left, or with no seat, the hill. */
  const choose = (S) => { const f = free(S), fit = waiting(S).filter((g) => info(g.id).n <= f).sort((a, b) => range(S, a.id) - range(S, b.id)); S.goal = fit.length ? fit[0].id : "hill"; S.chosen = false; };
  const steer = (S, id) => { S.goal = id; S.chosen = true; };
  const say = (S, name, more) => S.events.push({ name, ...more });
  /* The wind: slow swings and short gusts, stronger with every trip. It turns a little, too. Speeds in km/h. */
  const wind = (S) => { const t = S.t + S.seed * 11, g = Math.sin(t / 7) * 13 + Math.sin(t / 2.7 + 1) * 7 + Math.max(0, Math.sin(t / 11 + 2) - .55) * 34; return clamp(20 + S.trips * 9 + g, 6, 80); };
  const lampAhead = (S, d = 54) => { const a = (S.hdg + S.wheel * 16) * RAD; return [S.x + Math.sin(a) * d, S.y + Math.cos(a) * d]; };
  /* The lamp seen from the ship: how far ahead and how far to the side. */
  const local = (S, x = S.ax, y = S.ay) => { const s = Math.sin(S.hdg * RAD), c = Math.cos(S.hdg * RAD), dx = x - S.x, dy = y - S.y; return { ahead: dx * s + dy * c, side: dx * c - dy * s }; };
  const world = (S, side, ahead) => { const s = Math.sin(S.hdg * RAD), c = Math.cos(S.hdg * RAD); return [S.x + s * ahead + c * side, S.y + c * ahead - s * side]; };
  const wide = (ahead) => 9 + Math.max(0, ahead) * .75;

  const castOff = (S) => { if (S.phase !== "moored") return; S.phase = "fly"; [S.ax, S.ay] = lampAhead(S); say(S, "off"); };
  const lit = (S, g) => Math.hypot(S.ax - g.x, S.ay - g.y);
  /* What the main button does now. */
  const next = (S) => {
    if (S.phase === "moored") return "off"; if (S.phase === "done") return "again"; if (S.job) return "busy";
    if (S.mode === "scan" && S.on && of(S, S.on).state === "found") return info(S.on).n <= free(S) ? "lower" : "full";
    if (S.mode === "scan" && home(S) && S.aboard.length) return "down"; return "hail";
  };
  const act = (S) => {
    const what = next(S);
    if (what === "off") castOff(S); else if (what === "hail") hail(S); else if (what === "lower") { S.job = { what, id: S.on, t: 0, long: 2 + info(S.on).n * 1.3, over: false }; say(S, "lower", { id: S.on }); }
    else if (what === "full") say(S, "full", { id: S.on }); else if (what === "down") { S.job = { what, t: 0, long: 2.4 }; say(S, "setting"); } return what;
  };
  const hail = (S) => { if (S.phase !== "fly" || S.hail > 0) return false; S.hail = 5; let near = null; for (const g of S.groups) { if (!["waits", "seen"].includes(g.state)) continue; const p = info(g.id), d = Math.hypot(p.x - S.x, p.y - S.y); if (d > 175) continue; g.answer = 7; g.exact = g.open = true; if (!near || d < near.d) near = { id: g.id, d }; } say(S, "hail", { id: near?.id ?? null, d: near?.d, side: near ? turnTo(S, near.id) : 0 }); return true; };
  const restart = (S) => { if (S.fans.every((f) => f === 1) || S.starting) return false; S.starting = 2.6; say(S, "starting"); return true; };
  const toScan = (S) => { S.mode = "scan"; S.since = 0; say(S, "scan"); }, toFlight = (S) => { S.mode = "flight"; S.since = 0; if (S.job) { say(S, "left"); S.job = null; } S.on = null; say(S, "flight"); };

  const step = (S, hands, dt) => {
    S.t += dt; S.since += dt; S.wind = wind(S); S.from = 235 + Math.sin(S.t / 31) * 40; if (S.phase !== "fly") { S.nose = Math.sin(S.t * 1.1) * .5; S.bank = Math.sin(S.t * .8) * .7; return; }
    S.air += dt; S.hail = Math.max(0, S.hail - dt); for (const g of S.groups) g.answer = Math.max(0, g.answer - dt);
    const turn = clamp(hands.turn || 0, -1, 1), push = clamp(hands.push || 0, -1, 1), going = S.v;
    S.wheel = to(S.wheel, turn, dt * (turn ? 2.4 : 3)); S.push = to(S.push, push, dt * 4);
    if (S.starting) { S.starting = Math.max(0, S.starting - dt); if (!S.starting) { S.fans = [1, 1, 1, 1]; say(S, "started"); } }
    if (S.trips === 1 && !S.troubled && S.mode === "flight" && S.v > 9 && Math.hypot(S.x - TOWN.HILL.x, S.y - TOWN.HILL.y) > 120) { S.troubled = true; S.fans = [1, 0, 1, 1]; say(S, "fan"); }
    const fast = S.fans.includes(0) ? 10 : FAST, w = S.from * RAD, blow = Math.max(0, S.wind - 16) / 46;
    if (S.mode === "flight") {
      if (push > 0) S.v = to(S.v, fast, dt * 5.5 * push); else if (push < 0) S.v = to(S.v, 0, dt * 7.5 * -push); if (S.v > fast) S.v = to(S.v, fast, dt * 3);
      S.yaw += (S.wheel * (14 + 15 * S.v / FAST) - S.yaw) * Math.min(1, dt * 1.8); S.hdg = wrap(S.hdg + S.yaw * dt);
      const [x, y] = lampAhead(S); S.ax += (x - S.ax) * Math.min(1, dt * 5); S.ay += (y - S.ay) * Math.min(1, dt * 5);
      if (S.v < 2.6 && push < 0) { S.v = 0; toScan(S); }
    } else {
      /* The wheel turns the lamp. At the end of its reach the ship follows: it turns, it backs, or it goes again. */
      const L = local(S), side = wide(L.ahead); let back = 0; S.yaw = to(S.yaw, 0, dt * 60);
      if (hands.lamp && !S.job?.coming) { const dx = hands.lamp[0] - S.ax, dy = hands.lamp[1] - S.ay, d = Math.hypot(dx, dy), m = Math.min(d, 22 * dt); if (d > .01) { S.ax += dx / d * m; S.ay += dy / d * m; } }
      L.side += S.wheel * 15 * dt; L.ahead += S.push * 15 * dt;
      if (S.wheel && Math.abs(L.side) >= side && Math.sign(L.side) === Math.sign(S.wheel)) S.yaw = S.wheel * 24;
      if (S.push < 0 && L.ahead <= 2) back = S.push * 3.2; const gone = S.push > .2 && L.ahead >= REACH;
      if (S.wheel || S.push) [S.ax, S.ay] = world(S, L.side, L.ahead); S.hdg = wrap(S.hdg + S.yaw * dt); S.v = back;
      /* Gusts pull at the lamp. */
      S.ax += Math.sin(w + Math.PI) * blow * 1.9 * dt; S.ay += Math.cos(w + Math.PI) * blow * 1.9 * dt;
      const K = local(S), lim = wide(K.ahead); if (K.ahead < 1 || K.ahead > REACH || Math.abs(K.side) > lim) [S.ax, S.ay] = world(S, clamp(K.side, -lim, lim), clamp(K.ahead, 1, REACH));
      if (gone) toFlight(S);
    }
    S.x += (Math.sin(S.hdg * RAD) * S.v - Math.sin(w) * blow * .5 * (S.mode === "flight" ? 1 : 0)) * dt; S.y += (Math.cos(S.hdg * RAD) * S.v - Math.cos(w) * blow * .5 * (S.mode === "flight" ? 1 : 0)) * dt;
    if (Math.abs(S.x) > TOWN.EDGE.x || Math.abs(S.y) > TOWN.EDGE.y) { S.x = clamp(S.x, -TOWN.EDGE.x, TOWN.EDGE.x); S.y = clamp(S.y, -TOWN.EDGE.y, TOWN.EDGE.y); S.hdg = wrap(S.hdg + clamp(wrap(bearing(S, { x: 0, y: 0 }) - S.hdg), -30 * dt, 30 * dt)); if (!(S.edge > 0)) say(S, "edge"); S.edge = 4; } else S.edge = Math.max(0, (S.edge || 0) - dt);
    const z = TOWN.height(S.x, S.y), up = clamp((z - S.alt) * .55, -3.5, 5); S.vs += (up - S.vs) * Math.min(1, dt * 2); S.alt += S.vs * dt;
    const pull = (S.v - going) / dt, sway = blow * .8; S.nose += (clamp(-pull * .45 + S.vs * .8, -6, 6) + Math.sin(S.t * 2.9) * (.5 + sway) - S.nose) * Math.min(1, dt * 3); S.bank += (S.yaw * .42 + Math.sin(S.t * 1.7 + 1) * (.6 + sway) - S.bank) * Math.min(1, dt * 3);

    /* Who stands in the light? In flight a wave is enough to know that they are there; the lamp must rest on them to count them. */
    S.on = null; for (const g of S.groups) {
      if (!["waits", "seen", "found"].includes(g.state)) continue; const p = info(g.id), d = lit(S, p);
      if (g.state === "waits" && d < S.width + 6) { g.state = "seen"; g.open = g.exact = true; if (S.mode === "flight") say(S, "seen", { id: g.id, side: local(S, p.x, p.y).side }); }
      if (d < S.width) { if (S.mode === "scan") { S.on = g.id; g.look += dt; if (g.state === "seen" && g.look >= need(S)) { g.state = "found"; say(S, "found", { id: g.id }); } } } else if (g.state !== "found") g.look = 0;
    }
    if (!S.chosen && S.on) S.goal = S.on;
    const J = S.job; if (J) {
      J.stop = "";
      if (J.what === "lower") { const p = info(J.id), [tx, ty] = [p.x - Math.sin(S.hdg * RAD) * 5, p.y - Math.cos(S.hdg * RAD) * 5], d = Math.hypot(tx - S.x, ty - S.y); J.coming = d > 1.5; if (d > .05) { const m = Math.min(d, dt * Math.min(9, 1.5 + d)); S.x += (tx - S.x) / d * m; S.y += (ty - S.y) / d * m; } if (lit(S, p) > S.width) J.stop = "light"; else if (S.wind > LIMIT) J.stop = "wind"; else if (J.coming) J.stop = "coming"; }
      if (!J.stop) J.t += dt; else if (J.stop !== J.was && J.stop !== "coming") say(S, "stop", { why: J.stop }); J.was = J.stop;
      if (J.t >= J.long) { S.job = null; if (J.what === "lower") { of(S, J.id).state = "aboard"; S.aboard.push(J.id); choose(S); say(S, "aboard", { id: J.id }); }
        else { const who = [...S.aboard]; for (const id of who) of(S, id).state = "safe"; S.aboard = []; S.trips++; S.landings.push(who); if (S.fans.includes(0)) S.fans = [1, 1, 1, 1]; const more = S.groups.filter((g) => !g.open); for (const g of S.groups) g.open = true; choose(S); if (saved(S) === ALL) { S.phase = "done"; S.job = null; S.v = 0; } say(S, S.phase === "done" ? "done" : "safe", { who, more: more.map((g) => g.id) }); } }
    }
  };
  /* The fewest trips that these groups need with four seats, whatever is known at first. */
  const fewest = 3;
  return { RAD, SEATS, FAST, LIMIT, REACH, ALL, fewest, fresh, step, act, next, hail, restart, steer, choose, info, of, free, saved, spot, range, bearing, turnTo, waiting, home, need, local, world, wrap, clamp, castOff };
});
