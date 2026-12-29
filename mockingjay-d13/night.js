"use strict";
/* The rules of the night, without a page. Seven parties are on their way home and twelve fans turn. Three shares of the
   fans move one thing: a door, the lift or a heater. The rest is air. Nobody can be lost: the worst night is a long one. */
const NIGHT = ((CHART) => {
  const HOUSE = 118, SPEED = 30, NEED = 3, DOORS = { 1: "Kiln", 2: "Mill", 3: "Well" }, HALLS = { 1: "Hearth hall", 2: "Loom hall", 3: "Fern hall" };
  /* who, where, how many, when the scope first hears them, the hall where their own people wait */
  const WHO = [["lamps", "The lamp keepers", "p7", 2, 0, 1, "0712-K3"], ["bread", "The bread sledge", "p3", 3, 0, 2, "0318-B6"], ["goats", "The goat herders", "p1", 4, 12, 3, "1140-G2"], ["choir", "The night choir", "p4", 5, 28, 2, "0925-C5"], ["post", "The letter carrier", "p5", 1, 46, 1, "0204-P1"], ["ropes", "The rope crew", "p2", 4, 64, 1, "1533-R4"], ["stoves", "The stove menders", "p6", 3, 84, 3, "0641-S7"]];
  const ICE = [[58, "b-d"], [104, "f-3"]], FROST = [[40, 11], [120, 2]];
  const fresh = (seed = 0) => {
    const n = WHO.map((w) => w[3]), side = (i) => ((seed * 7919 + i * 104729 + seed * i * 31) % 97) - 48;
    for (let i = n.length - 1; seed && i > 0; i--) { const j = (seed * 31 + i * 17) % (i + 1); [n[i], n[j]] = [n[j], n[i]]; }
    return { seed, phase: "before", t: 0, parties: WHO.map(([, name, id, , when, want, code], i) => ({ id, name, node: id, n: n[i], when, want, code, state: "quiet", guess: 0, heard: 0, lean: (side(i) < 0 ? -1 : 1) * (8 + Math.abs(side(i)) % 7), cold: 0, seed: i * 1.7 + seed })), shares: NEED, air: 100, thin: 0, ice: {}, fans: {}, jobs: [], beds: { 1: 8, 2: 9, 3: 8 }, news: [], stats: { recount: 0, waited: 0, own: 0, floor: 0, low: 100 } };
  };
  const party = (G, id) => G.parties.find((p) => p.id === id), total = (G) => HOUSE + G.parties.reduce((s, p) => s + p.n, 0), home = (G) => HOUSE + G.parties.reduce((s, p) => s + (p.state === "home" ? p.n : 0), 0);
  const say = (G, what, data = {}) => G.news.push({ what, ...data });
  const frozen = (G) => Object.keys(G.fans).length, forAir = (G) => 12 - G.shares - frozen(G), need = (G) => 4 + Math.floor((home(G) - HOUSE) / 5), free = (G) => Math.floor(G.shares / NEED) - G.jobs.length;
  const outside = (G) => Math.round(-12 - 19 * Math.min(1, G.t / 240)), slow = (G) => G.air < 40 ? .55 : 1;
  const start = (G) => { if (G.phase !== "before") return; G.phase = "watch"; hear(G); };
  const hear = (G) => { for (const p of G.parties) if (p.state === "quiet" && G.t >= p.when) { p.state = "heard"; p.heard = G.t; say(G, "heard", { p }); } };
  const count = (G, p, k) => { if (p.state !== "heard" || !(k >= 1 && k <= 6)) return false; p.guess = k; p.state = "known"; return true; };
  const way = (G, p, door) => CHART.route(p.node, door, G.ice), seconds = (G, p, door) => { const w = way(G, p, door); return w && Math.round(CHART.long(w) / SPEED); };
  const call = (G, p, door) => { const w = p.state === "known" && way(G, p, door); if (!w) return false; Object.assign(p, { state: "walking", path: w, leg: 0, f: 0, door: +door }); return true; };
  const job = (G, kind, left, data) => { if (free(G) < 1 || G.phase !== "watch") return null; const j = { kind, left, all: left, ...data }; G.jobs.push(j); return j; };
  const open = (G, p) => { if (p.state !== "door" || G.jobs.some((j) => j.kind === "door" && j.p.door === p.door) || !job(G, "door", 2.6 + .5 * Math.min(p.guess, p.n) + (p.guess > p.n ? 4 : 0), { p })) return false; p.state = "opening"; return true; };
  const lift = (G, p, hall) => { if (p.state !== "lock" || G.jobs.some((j) => j.kind === "lift") || !job(G, "lift", 5, { p, hall: +hall })) return false; p.state = "lift"; p.hall = +hall; return true; };
  const thaw = (G, fan) => Boolean(G.fans[fan] && !G.jobs.some((j) => j.fan === fan) && job(G, "thaw", 5, { fan })), warm = (G, edge) => Boolean(G.ice[edge] && !G.jobs.some((j) => j.edge === edge) && job(G, "warm", 6, { edge }));
  const give = (G, by) => { const v = Math.max(NEED, Math.min(9, G.shares + by)), used = G.jobs.length * NEED; if (v === G.shares || v < used) return false; G.shares = v; return true; };
  const done = (G, j) => {
    const p = j.p;
    if (j.kind === "door") {
      const out = p.n - p.guess; p.state = "lock"; p.since = G.t;
      if (out > 0) { p.n = p.guess; G.stats.recount++; const last = { ...p, id: p.id + "+", name: out > 1 ? `${out} of ${p.name.toLowerCase()}` : `One of ${p.name.toLowerCase()}`, n: out, guess: out, state: "door", seed: p.seed + 9 }; let k = 1; while (party(G, last.id)) last.id = `${p.id}+${++k}`; G.parties.splice(G.parties.indexOf(p) + 1, 0, last); say(G, "outside", { p: last, was: p, out }); }
      else { if (out < 0) { G.stats.waited++; G.air = Math.max(5, G.air - 8); say(G, "waited", { p }); } else say(G, "in", { p }); p.guess = p.n; }
    } else if (j.kind === "lift") { p.state = "home"; if (G.beds[j.hall] < p.n) G.stats.floor += p.n - Math.max(0, G.beds[j.hall]); G.beds[j.hall] -= p.n; p.own = p.want === j.hall; if (p.own) G.stats.own += p.n; say(G, "home", { p }); if (G.parties.every((q) => q.state === "home")) { G.phase = "end"; G.jobs.length = 0; say(G, "end"); } }
    else if (j.kind === "thaw") { delete G.fans[j.fan]; say(G, "thawed", { fan: j.fan }); } else { delete G.ice[j.edge]; say(G, "melted", { edge: j.edge }); }
  };
  const walk = (G, p, dt) => {
    p.f += dt * SPEED * slow(G) / CHART.edges[CHART.key(p.path[p.leg], p.path[p.leg + 1])];
    if (p.f < 1) return; p.f = 0; p.leg++; p.node = p.path[p.leg];
    if (p.leg === p.path.length - 1) { p.state = "door"; p.since = G.t; say(G, "door", { p }); return; }
    if (!G.ice[CHART.key(p.node, p.path[p.leg + 1])]) return;
    const w = way(G, p, p.door); if (w) { p.path = w; p.leg = 0; say(G, "turned", { p }); } else { p.state = "known"; say(G, "stopped", { p }); }
  };
  const step = (G, dt) => {
    if (G.phase !== "watch") return; const before = G.t; G.t += dt; hear(G);
    for (const [t, e] of ICE) if (before < t && G.t >= t) { G.ice[e] = 1; say(G, "ice", { edge: e }); }
    for (const [t, f] of FROST) if (before < t && G.t >= t) { G.fans[f] = 1; say(G, "frost", { fan: f }); }
    G.air = Math.max(5, Math.min(100, G.air + (forAir(G) - need(G)) * .6 * dt)); G.stats.low = Math.min(G.stats.low, G.air); if (G.air < 40 && !G.thin) { G.thin = 1; say(G, "thin"); } else if (G.air > 55) G.thin = 0;
    for (const p of [...G.parties]) { if (p.state === "walking") walk(G, p, dt); if (!["quiet", "lock", "lift", "home"].includes(p.state)) p.cold += dt; }
    for (const j of [...G.jobs]) { j.left -= dt * slow(G); if (j.left <= 0) { G.jobs.splice(G.jobs.indexOf(j), 1); done(G, j); if (G.phase === "end") return; } }
  };
  /* what waits for a hand: at the door first, then the lift, then who has a door to choose, then new steps */
  const asks = { door: 0, lock: 1, known: 2, heard: 3 }, next = (G) => G.parties.filter((p) => p.state in asks).sort((a, b) => asks[a.state] - asks[b.state] || a.when - b.when)[0] || null;
  return { WHO, DOORS, HALLS, HOUSE, NEED, ICE, FROST, fresh, party, total, home, start, count, way, seconds, call, open, lift, thaw, warm, give, step, next, asks, free, forAir, need, frozen, outside, slow };
})(typeof module !== "undefined" ? require("./chart.js") : CHART);
if (typeof module !== "undefined") module.exports = NIGHT;
