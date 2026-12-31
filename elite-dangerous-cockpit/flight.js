"use strict";
/* The rules of the trip, without a page: places, contacts, the ship, the berth, the jump and
   the two orders. Metres, seconds and radians; x goes right, y up and z ahead when yaw is 0.
   What is on the scanner is worked out here, from where things are around the ship. */
(function () {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
  const turn = (a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };

  /* Seconds. Those marked * come from the clips; the others are the tribute's own. */
  const TIME = { answer: 1.4, berth: 240, charge: 3 /* * at least 3 */, count: 5 /* * */, burst: .4 /* * */, dark: 2.6, exit: 2.4 /* * about 2 */, crate: .4, rise: 3.2 };
  const HOVER = { from: 340, lose: 460, mark: 12, side: 26, climb: 9 };
  const JUMP = { reach: 8, clear: 1800, height: 600 };
  const SHARES = ["push", "turn", "skin", "eyes"];

  /* Systems of the chart: light years, colour of the sun, and a line about each. */
  const SYSTEMS = [
    { id: "threepines", name: "THREE PINES", at: [0, 0, 0], sun: "yellow", note: "Three suns, one of them awake. Tallow turns in its light.", people: "41,000", trade: "Kitchens, lamps", home: "tallow" },
    { id: "saltern", name: "SALTERN", at: [1.9, .9, -5.8], sun: "orange", note: "A dry world, Cinder, with one greenhouse on it.", people: "19", trade: "Saplings", home: "garden" },
    { id: "lavender", name: "LAVENDER", at: [-4.4, 1.6, 2.7], sun: "blue", note: "Nobody lives here. A survey lamp still blinks.", people: "0", trade: "None" },
    { id: "palmetto", name: "PALMETTO", at: [4.1, -1, 3.5], sun: "red", note: "A small red sun and a lot of gravel.", people: "0", trade: "Gravel" },
    { id: "juniper", name: "JUNIPER", at: [-3.6, -1.9, -4.9], sun: "yellow", note: "Good light, no ground to stand on.", people: "0", trade: "None" },
    { id: "savin", name: "SAVIN", at: [6.2, 2.6, -2.4], sun: "white", note: "An old white sun, very small and very far from supper.", people: "0", trade: "None" },
    { id: "fennel", name: "FENNEL", at: [-7.8, 2.9, -7.2], sun: "red", note: "Out of reach of this ship.", people: "300", trade: "Ice" },
    { id: "mulberry", name: "MULBERRY", at: [9.5, 1.2, 6.8], sun: "yellow", note: "Out of reach of this ship.", people: "5,200", trade: "Paper" },
    { id: "reedbed", name: "REEDBED", at: [-10.5, -1.4, 6.1], sun: "red", note: "Out of reach of this ship.", people: "80", trade: "Reeds" },
    { id: "mastic", name: "MASTIC", at: [5.2, -1, -11.5], sun: "orange", note: "Beyond Saltern: one jump more.", people: "0", trade: "None" },
    { id: "rosemary", name: "ROSEMARY", at: [-1.8, 3.2, 10.4], sun: "blue", note: "Out of reach of this ship.", people: "12", trade: "Letters" },
    { id: "arbutus", name: "ARBUTUS", at: [12.2, 3, -7.4], sun: "white", note: "Out of reach of this ship.", people: "0", trade: "None" },
  ];
  const system = (id) => SYSTEMS.find((s) => s.id === id);
  const lightYears = (a, b) => len(sub(system(a).at, system(b).at));

  /* The deck of Tallow has four berths in a row. */
  const DECK = { y: -420, z: -1500, xs: [-240, -80, 80, 240] };
  const round = (cx, cy, cz, rx, rz, speed, phase) => (t) => [cx + rx * Math.cos(phase + t * speed), cy, cz + rz * Math.sin(phase + t * speed)];
  const fixed = (...p) => () => p;
  const CONTACTS = {
    threepines: [
      { id: "tallow", name: "TALLOW", kind: "station", what: "LANTERN PORT", lines: ["THREE PINES", "KITCHENS AND LAMPS"], at: fixed(0, 0, 0), size: 900 },
      { id: "lamp1", name: "LANE LAMP 1", kind: "buoy", what: "LAMP", lines: ["MARKS THE LANE", "TO THE BERTHS"], at: fixed(-260, -160, -4300), size: 14 },
      { id: "lamp2", name: "LANE LAMP 2", kind: "buoy", what: "LAMP", lines: ["MARKS THE LANE", "TO THE BERTHS"], at: fixed(300, -300, -3000), size: 14 },
      { id: "seagull", name: "SEAGULL", kind: "ship", what: "MAIL BOAT", lines: ["PILOT: OTILIA SERRA", "LETTERS"], at: round(0, 340, -700, 1900, 900, .045, 1.2), size: 30 },
      { id: "whirligig", name: "WHIRLIGIG", kind: "ship", what: "TUG", lines: ["PILOT: BIEL MAS", "IDLE"], at: round(700, 60, -1700, 500, 700, -.06, .4), size: 30 },
      { id: "cowbell", name: "COWBELL", kind: "ship", what: "WATER CARRIER", lines: ["PILOT: ROSA VENT", "WATER"], at: round(-300, -520, -5200, 900, 1100, .035, 4.6), size: 34 },
      { id: "salad fork", name: "SALAD FORK", kind: "ship", what: "KITCHEN SKIFF", lines: ["PILOT: PAU OLI", "FORKS"], at: round(-900, 420, -2600, 420, 500, .07, 3), size: 26 },
    ],
    saltern: [
      { id: "garden", name: "GARDEN SIX", kind: "field", what: "GREENHOUSE", lines: ["CINDER", "SAPLINGS, FIGS"], at: fixed(0, 0, 0), size: 90 },
      { id: "mast", name: "WIND MAST", kind: "buoy", what: "MAST", lines: ["CINDER", "NO WIND TODAY"], at: fixed(-520, 40, 420), size: 20 },
      { id: "scissors", name: "SCISSORS", kind: "ship", what: "CROP SKIFF", lines: ["PILOT: MIREIA COSTA", "PRUNING"], at: round(260, 180, 100, 700, 520, .08, 2), size: 24 },
    ],
  };
  const contactsOf = (id) => CONTACTS[id] || [
    { id: "survey", name: "SURVEY LAMP", kind: "buoy", what: "LAMP", lines: [system(id).name, "NOBODY HOME"], at: fixed(300, -120, -1800), size: 16 },
  ];

  const ORDERS = [
    { system: "threepines", to: "tallow", goods: "LEMONS", crates: 12, who: "NURI PLA", desk: "KITCHEN OF TALLOW", line: "Twelve crates of lemons for the kitchen of Tallow." },
    { system: "saltern", to: "garden", goods: "FIG SAPLINGS", crates: 8, who: "TOMEU RAS", desk: "GREENHOUSE GARDEN SIX", line: "Eight crates of fig saplings for the greenhouse on Cinder.", offer: "Tomeu has another load for you." },
  ];

  function enter(S, id) {
    Object.assign(S, { system: id, contacts: contactsOf(id), mode: "fly", jump: null, berth: null, ask: null, course: null, aim: null, v: 60, throttle: 0, vel: [0, 0, 0], pitch: 0, roll: 0, spin: 0, tip: 0, rose: 0 });
    if (id === "threepines") { S.p = [-2570, 980, -5118]; S.yaw = .5; S.pitch = -.225; }
    else if (id === "saltern") { S.p = [-900, 1650, -3900]; S.yaw = .12; S.pitch = -.1; }
    else { S.p = [0, 0, -4200]; S.yaw = 0; }
    S.target = S.contacts[0].id;
  }
  function fresh() {
    const S = { t: 0, clock: 16 * 3600 + 21 * 60 + 9, legs: false, skin: 100, hull: 100, fuel: 1, heat: .27, shares: [3, 3, 3, 3], range: 8000, order: 0, crates: ORDERS[0].crates, whole: ORDERS[0].crates, unload: null, bumps: 0, hit: -9, done: [], log: [], over: false };
    enter(S, "threepines"); say(S, "Twelve crates of lemons aboard"); return S;
  }
  const say = (S, text) => { S.log.push({ text, t: S.t }); if (S.log.length > 40) S.log.shift(); };

  /* ---------- where things are ---------- */
  const orderOf = (S) => ORDERS[S.order] || null;
  const home = (S) => S.contacts[0];
  const ground = (S) => S.system === "saltern";
  function pad(S) { return S.berth ? (home(S).id === "tallow" ? [DECK.xs[S.berth.n - 1], DECK.y, DECK.z] : [0, 0, 0]) : null; }
  function place(S, id) { if (S.berth && id === home(S).id) return pad(S); const c = S.contacts.find((q) => q.id === id); return c.at(S.t); }
  function axes(yaw, pitch, roll) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp];
    return [[r[0] * cr + u[0] * sr, u[1] * sr, r[2] * cr + u[2] * sr], [u[0] * cr - r[0] * sr, u[1] * cr, u[2] * cr - r[2] * sr], [sy * cp, sp, cy * cp]];
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /* A place of the world, seen from the ship: [right, up, ahead]. */
  function around(S, p) { const d = sub(p, S.p), m = axes(S.yaw, S.pitch, S.roll); return [dot(d, m[0]), dot(d, m[1]), dot(d, m[2])]; }
  /* The rings of the frame: ten, a tenth of the range each. The first two are as far apart as
     they should be; the others close up. Read on the corrected frame, within .025 of the radius. */
  function ring(tenths) { const d = Math.abs(tenths); return d <= 2 ? d * .3 : .6 + .4 * Math.log(d / 2) / Math.log(5); }
  /* What the scanner shows: place on the disc, height of the pole, and whether it is beyond the rim. */
  function scan(S) {
    const eyes = 1500 + 2500 * S.shares[3];
    return S.contacts.map((c) => {
      const [x, y, z] = around(S, place(S, c.id)), far = Math.hypot(x, z), away = Math.hypot(far, y), k = far > 1e-6 ? Math.min(1, ring(far / S.range * 10)) / far : 0;
      const h = Math.sign(y) * Math.min(1.1, ring(Math.min(12, y / S.range * 10 * Math.sign(y))));
      return { id: c.id, name: c.name, kind: c.kind, x: x * k, z: z * k, h, away, beyond: far > S.range, seen: c.id === S.target || away <= eyes };
    });
  }
  const distance = (S, id = S.target) => len(sub(place(S, id), S.p));
  /* Where the ship stands on the berth: right, height of the legs, ahead of the middle. */
  function over(S) { const q = pad(S); return q ? sub(S.p, q) : null; }
  function heading(d) { return [Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / (len(d) || 1), -1, 1))]; }
  const starWay = (S, to) => { const d = sub(system(to).at, system(S.system).at), l = len(d); return d.map((v) => v / l); };
  /* Turn needed to point at something: [right, up]. */
  function off(S, what) { const [y, p] = heading(what === "star" ? starWay(S, S.course) : sub(place(S, what), S.p)); return [turn(y - S.yaw), p - S.pitch]; }
  const tooNear = (S) => ground(S) ? S.p[1] < JUMP.height : S.system === "threepines" && len(S.p) < JUMP.clear;
  const top = (S) => 90 + 50 * S.shares[0];

  /* ---------- what the pilot can do; each answers with a line, or nothing ---------- */
  const DO = {
    ask(S) {
      if (S.berth) return "You have a berth already.";
      if (S.ask !== null) return "Wait for the answer.";
      if (S.mode !== "fly" || !["station", "field"].includes(home(S).kind)) return "Nobody here gives berths.";
      if (distance(S, home(S).id) > 7500) return "Too far to ask.";
      S.ask = TIME.answer; S.target = home(S).id; say(S, `Asking ${home(S).name === "TALLOW" ? "Tallow" : "Garden Six"} for a berth`); return "";
    },
    legs(S) { if (S.mode === "down") return "The ship stands on them."; if (S.mode === "jump") return "Not during a jump."; S.legs = !S.legs; say(S, S.legs ? "Legs out" : "Legs in"); return ""; },
    align(S) { if (S.mode !== "fly") return ""; S.aim = S.course && !wantsBerth(S) ? "star" : S.target; return ""; },
    next(S) { const list = scan(S).filter((c) => c.seen).sort((a, b) => a.away - b.away), i = list.findIndex((c) => c.id === S.target); S.target = list[(i + 1) % list.length].id; S.aim = null; return ""; },
    full(S) { if (S.mode === "fly") S.throttle = 1; return ""; },
    stop(S) { if (S.mode === "fly") S.throttle = 0; else if (S.mode === "hover") S.vel = [0, 0, 0]; return ""; },
    range(S, step) { S.range = clamp(S.range * (step > 0 ? 2 : .5), 1000, 16000); return ""; },
    /* Twelve parts of energy in four columns. What one takes, the fullest of the others gives. */
    share(S, i, step = 1) {
      const s = S.shares; if (step > 0 ? s[i] > 3 : s[i] < 1) return "";
      let from = -1; for (let j = 0; j < 4; j++) if (j !== i && (step > 0 ? s[j] > 0 && (from < 0 || s[j] > s[from]) : s[j] < 4 && (from < 0 || s[j] < s[from]))) from = j;
      if (from < 0) return ""; s[i] += step; s[from] -= step; return "";
    },
    course(S, to) { if (to === S.system) return "You are here."; if (lightYears(S.system, to) > JUMP.reach) return "Too far for this ship."; S.course = to; S.aim = null; say(S, `Course set: ${title(system(to).name)}`); return ""; },
    jump(S) {
      if (S.mode === "jump") { if (S.jump.phase === "align" || S.jump.phase === "charge" || S.jump.phase === "count") { S.mode = "fly"; S.jump = null; say(S, "Jump called off"); } return ""; }
      if (S.mode !== "fly") return "Take off first."; if (!S.course) return "Set a course on the chart first."; if (tooNear(S)) return "Too near to jump.";
      if (S.legs) DO.legs(S); S.mode = "jump"; S.jump = { phase: "align", t: 0, to: S.course }; S.berth = null; S.ask = null; say(S, `Getting ready to jump to ${title(system(S.course).name)}`); return "";
    },
    takeOff(S) { if (S.mode !== "down") return ""; if (S.unload !== null) return "The bay is still open."; S.mode = "rise"; S.rose = 0; S.legs = false; S.berth = { ...S.berth, left: 1e9 }; say(S, "Lines off"); return ""; },
    order(S) { if (S.mode !== "down" || S.unload !== null || S.crates > 0) return "Deliver this one first."; if (S.order >= ORDERS.length - 1) { S.over = true; return ""; } S.order++; const o = orderOf(S); S.crates = S.whole = o.crates; say(S, `${o.crates} crates of ${title(o.goods).toLowerCase()} aboard`); return ""; },
  };
  const title = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  const wantsBerth = (S) => { const o = orderOf(S); return Boolean(o && S.crates > 0 && o.system === S.system); };

  function bump(S, text, crate) {
    if (S.t - S.hit < 1.2) return; S.hit = S.t; S.bumps++;
    if (S.skin >= 30) S.skin -= 30; else { S.skin = 0; S.hull = Math.max(20, S.hull - 10); crate = true; }
    if (crate && S.whole > 0 && S.crates > 0) S.whole--;
    say(S, text);
  }
  /* The hull of Tallow and its deck, as simple bodies. */
  function hits(p) {
    const flat = Math.hypot(p[0], p[1]), ringAway = Math.hypot(flat - 900, p[2]);
    if (ringAway < 100 || (flat < 170 && Math.abs(p[2]) < 620)) return true;
    return Math.abs(p[0]) < 340 && Math.abs(p[2] - DECK.z) < 95 && p[1] < DECK.y && p[1] > DECK.y - 46;
  }

  /* ---------- time ---------- */
  /* hold: x and y from -1 to 1 (right, up), fast and slow from 0 to 1 (up and down in a hover). */
  function step(S, dt, hold = {}) {
    const h = { x: 0, y: 0, fast: 0, slow: 0, ...hold }; S.t += dt; S.clock += dt;
    if (S.ask !== null && (S.ask -= dt) <= 0) { S.ask = null; const n = home(S).id === "tallow" ? 3 : 1; S.berth = { n, left: TIME.berth }; S.target = home(S).id; S.aim = null; say(S, `Berth ${n} is yours`); }
    if (S.berth && S.mode !== "down" && S.mode !== "rise" && (S.berth.left -= dt) <= 0) { S.berth = null; if (S.mode === "hover") { S.mode = "fly"; S.v = S.throttle = 0; } say(S, "The berth went to another ship. Ask again"); }
    S.skin = Math.min(100, S.skin + dt * .5 * S.shares[2]);
    const work = S.mode === "jump" ? .62 : S.mode === "down" ? .2 : .24 + .2 * Math.abs(S.v) / 290; S.heat += (work - S.heat) * Math.min(1, dt * .5);
    if (S.mode === "fly") fly(S, dt, h); else if (S.mode === "hover") hover(S, dt, h); else if (S.mode === "jump") leap(S, dt); else if (S.mode === "rise") rise(S, dt); else if (S.unload !== null) empty(S, dt);
  }
  function steer(S, dt, x, y) {
    const most = .15 + .1 * S.shares[1], e = Math.min(1, dt * 5); S.spin += (x * most - S.spin) * e; S.tip += (y * most * .8 - S.tip) * e;
    S.yaw = turn(S.yaw + S.spin * dt); S.pitch = clamp(S.pitch + S.tip * dt, -1.25, 1.25); S.roll += (-S.spin * .55 - S.roll) * Math.min(1, dt * 3);
  }
  function fly(S, dt, h) {
    if (h.x || h.y) S.aim = null;
    if (S.aim) { const o = off(S, S.aim), n = Math.hypot(...o); if (n < .006) S.aim = null; else { const k = Math.min(1, n * 5) / n; h = { ...h, x: o[0] * k, y: o[1] * k / .8 }; } }
    steer(S, dt, h.x, h.y); S.throttle = clamp(S.throttle + (h.fast - h.slow) * dt * .7, 0, 1);
    let want = S.throttle * top(S); const away = S.berth ? distance(S, home(S).id) : 1e9;
    if (away < 1700) want = Math.min(want, Math.max(55, (away - 200) * .16)); /* the ship slows down by itself near its berth */
    S.v += (want - S.v) * Math.min(1, dt * (want < S.v ? 1.1 : .7)); S.fuel = Math.max(.1, S.fuel - dt * S.throttle * .0006);
    const f = axes(S.yaw, S.pitch, 0)[2], q = S.p.map((v, i) => v + f[i] * S.v * dt);
    if (ground(S) ? q[1] < 3 : S.system === "threepines" && hits(q)) { bump(S, ground(S) ? "Bump. That was the ground" : "Bump. That was Tallow"); S.v = 0; S.throttle = 0; S.aim = null; if (ground(S)) { S.p[1] = 25; S.pitch = .1; } else S.p = S.p.map((v, i) => v - f[i] * 40); }
    else S.p = q;
    if (S.berth && distance(S, home(S).id) < HOVER.from) { S.mode = "hover"; S.vel = f.map((v) => v * Math.min(S.v, 24)); S.vel[1] = Math.min(0, S.vel[1]); S.throttle = 0; S.aim = null; say(S, "Over the berth: hovering"); }
  }
  function hover(S, dt, h) {
    const o = over(S), low = o[1] < 14, v = S.vel, drag = Math.exp(-dt * 1.1), push = 26 * dt * (.55 + .15 * S.shares[1]);
    v[0] = clamp(v[0] * drag + h.x * push, -HOVER.side, HOVER.side); v[2] = clamp(v[2] * drag + h.y * push, -HOVER.side, HOVER.side);
    v[1] = clamp(v[1] * Math.exp(-dt * 1.8) + (h.fast - h.slow) * 20 * dt, low ? -3.5 : -HOVER.climb, HOVER.climb);
    S.p = S.p.map((q, i) => q + v[i] * dt); S.v = Math.hypot(...v); S.fuel = Math.max(.1, S.fuel - dt * .0002);
    const e = Math.min(1, dt * 1.4), away = Math.hypot(o[0], o[2]), /* the nose goes down, so that the berth stays in the window */ look = -clamp(Math.atan2(Math.max(0, o[1] - 6), Math.max(30, -o[2])) * .95, 0, .62);
    S.yaw += turn(-S.yaw) * e; S.pitch += ((o[2] < 40 ? look : 0) - S.pitch) * e; S.roll += (-v[0] * .006 - S.roll) * e;
    if (o[1] > 260) v[1] = Math.min(0, v[1]);
    if (Math.hypot(away, o[1]) > HOVER.lose) { S.mode = "fly"; S.v = 0; S.throttle = 0; say(S, "Too far from the berth"); return; }
    const q = over(S); if (q[1] > 0) return;
    S.p[1] -= q[1];
    if (S.legs && Math.abs(q[0]) < HOVER.mark && Math.abs(q[2]) < HOVER.mark) { S.mode = "down"; S.vel = [0, 0, 0]; S.v = 0; S.yaw = S.pitch = S.roll = 0; S.fuel = 1; S.at = S.t; say(S, "Down. Lines on"); if (wantsBerth(S)) S.unload = 0; return; }
    v[1] = 5; S.p[1] += .4;
    if (!S.legs) bump(S, "The belly touched: the legs are in", true); else { S.off = S.t; say(S, "Not on the mark: the ship goes up again"); }
  }
  function empty(S, dt) {
    S.unload += dt; const o = orderOf(S), left = o.crates - Math.floor(S.unload / TIME.crate); S.crates = Math.max(0, left);
    if (left <= 0) { S.unload = null; S.done.push({ goods: o.goods, crates: o.crates, whole: S.whole, bumps: S.bumps, time: S.t - (S.done.length ? S.done[S.done.length - 1].end : 0), end: S.t }); S.bumps = 0; S.skin = S.hull = 100; say(S, `${S.whole} of ${o.crates} crates arrived whole`); }
  }
  function rise(S, dt) {
    S.rose += dt; const e = clamp(S.rose / TIME.rise, 0, 1), q = pad(S); S.p = [q[0], q[1] + 150 * e * e, q[2]];
    const away = ground(S) ? S.yaw : turn(Math.PI * e * e * (3 - 2 * e)); S.yaw = away; S.pitch = .12 * Math.sin(Math.PI * e);
    if (e >= 1) { S.mode = "fly"; S.berth = null; S.v = 30; S.throttle = .3; S.pitch = 0; say(S, "Flying"); }
  }
  function leap(S, dt) {
    const j = S.jump, go = (phase) => { j.phase = phase; j.t = 0; }; j.t += dt;
    if (j.phase === "align") {
      const o = off(S, "star"), n = Math.hypot(...o), k = n > 0 ? Math.min(1.8, n * 5) / n : 0; steer(S, dt, o[0] * k, o[1] * k / .8); S.v += (60 - S.v) * dt;
      if (n < .01) { [S.yaw, S.pitch] = heading(starWay(S, j.to)); S.spin = S.tip = 0; go("charge"); }
    } else { S.roll *= 1 - Math.min(1, dt * 3);
      if (j.phase === "charge" && j.t >= TIME.charge) go("count");
      else if (j.phase === "count" && j.t >= TIME.count) go("dark");
      else if (j.phase === "dark" && j.t >= TIME.dark) { const to = j.to; S.fuel = Math.max(.2, S.fuel - lightYears(S.system, to) * .05); enter(S, to); S.mode = "jump"; S.jump = { phase: "exit", t: 0, to }; say(S, `${title(system(to).name)}. The brake is on`); }
      else if (j.phase === "exit" && j.t >= TIME.exit) { S.mode = "fly"; S.jump = null; S.v = 60; if (!system(S.system).home) say(S, system(S.system).note); }
    }
  }

  /* ---------- words that follow from the state ---------- */
  const span = (m) => m >= 10000 ? (m / 1000).toFixed(1) + "km" : m >= 1000 ? (m / 1000).toFixed(2) + "km" : Math.round(m) + "m";
  const minutes = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  /* The cyan sign over the scanner. */
  function sign(S) {
    if (S.t - S.hit < 2.5) return ["BUMP", S.skin > 0 ? `THE SKIN HOLDS: ${Math.round(S.skin)}%` : "THE HULL TOOK IT"];
    if (S.t - (S.off ?? -9) < 2.5) return ["NOT ON THE MARK", "TRY AGAIN"];
    if (S.ask !== null) return [`${home(S).name} IS ANSWERING`, ". . ."];
    if (S.berth && (S.mode === "fly" || S.mode === "hover")) return [`BERTH ${S.berth.n} IS YOURS UNTIL`, minutes(S.berth.left)];
    if (S.mode === "fly" && S.course && tooNear(S)) return ["TOO NEAR TO JUMP", ground(S) ? `CLIMB TO ${JUMP.height}m` : `${span(JUMP.clear - len(S.p))} MORE`];
    return null;
  }
  function state(S) {
    if (S.mode === "down") return S.unload !== null ? "BAY OPEN" : "ON THE BERTH"; if (S.mode === "hover") return "HOVERING"; if (S.mode === "jump") return "JUMP"; if (S.mode === "rise") return "LINES OFF";
    if (S.berth && distance(S, home(S).id) < 1700 && S.v > 120) return "TOO FAST"; if (S.throttle < .02 && S.v < 5) return "STOPPED"; return S.v > .8 * top(S) ? "FULL AHEAD" : "FLYING";
  }
  /* The next useful thing: a sentence for the visitor and, when a button can do it, its name and its action. */
  function guide(S) {
    const o = orderOf(S), here = home(S), n = here.name === "TALLOW" ? "Tallow" : "Garden Six";
    if (S.over) return { id: "over", say: "Both orders are delivered. The day is done.", button: "Another day", act: "again" };
    if (S.mode === "jump") return { id: "jumping", say: { align: "The ship turns to the star.", charge: "The jump is charging.", count: "Counting down.", dark: "Between two suns.", exit: "The brake is on." }[S.jump.phase], button: ["align", "charge", "count"].includes(S.jump.phase) ? "Call it off" : "Jumping", act: "jump", wait: !["align", "charge", "count"].includes(S.jump.phase) };
    if (S.mode === "rise") return { id: "rise", say: "Going up.", button: "Going up", wait: true };
    if (S.mode === "down") {
      if (S.unload !== null) return { id: "unload", say: `The crates go out: ${o.crates - S.crates} of ${o.crates}.`, button: "Unloading", wait: true };
      if (S.crates === 0) return S.order < ORDERS.length - 1 ? { id: "order", say: `Delivered: ${S.whole} of ${o.crates} crates whole. ${ORDERS[S.order + 1].offer}`, button: "Take the next order", act: "order" } : { id: "finish", say: `Delivered: ${S.whole} of ${o.crates} crates whole.`, button: "End the day", act: "order" };
      if (o.system !== S.system && !S.course) return { id: "chart", say: o.line + " Set a course on the chart.", button: "Open the chart", act: "chart" };
      return { id: "takeoff", say: o.line, button: "Take off", act: "takeOff" };
    }
    if (S.mode === "hover") {
      const q = over(S), side = Math.abs(q[0]) > 7 ? `${Math.round(Math.abs(q[0]))} m ${q[0] > 0 ? "left" : "right"}` : "", deep = Math.abs(q[2]) > 7 ? `${Math.round(Math.abs(q[2]))} m ${q[2] > 0 ? "back" : "ahead"}` : "";
      if (!S.legs) return { id: "legs", say: "You hover over the berth. First, the legs.", button: "Legs out", act: "legs" };
      if (side || deep) return { id: "centre", say: `Bring the ship over the red rings: ${[side, deep].filter(Boolean).join(", ")}. Arrows, or drag the window.`, button: "Hold still", act: "stop" };
      return { id: "lower", say: `Over the rings. Hold S to go down: ${Math.max(0, Math.round(q[1]))} m.`, button: "Down", hold: "slow" };
    }
    if (wantsBerth(S)) {
      if (S.ask !== null) return { id: "wait", say: `${n} is answering.`, button: "Waiting", wait: true };
      if (!S.berth) return { id: "ask", say: `${o.line} Ask for a berth.`, button: "Ask for a berth", act: "ask" };
      const a = off(S, here.id), wide = Math.hypot(...a);
      if (S.aim) return { id: "turning", say: "The ship turns to the berth.", button: "Turning", wait: true };
      if (wide > .09) return { id: "align", say: `The berth is ${Math.abs(a[0]) > .09 ? (a[0] > 0 ? "to the right" : "to the left") : a[1] > 0 ? "higher" : "lower"}. Steer with the arrows, or let the ship turn.`, button: "Turn to the berth", act: "align" };
      if (S.throttle < .3) return { id: "full", say: "The berth is ahead. Hold W to go faster.", button: "Full ahead", act: "full" };
      return { id: "way", say: `On the way: ${span(distance(S, here.id))}. The ship slows down by itself near the berth.`, button: "On the way", wait: true };
    }
    if (!S.course) return { id: "chart", say: o && S.crates > 0 ? `${title(o.goods)} for ${title(system(o.system).name)}. Set a course on the chart.` : "Set a course on the chart.", button: "Open the chart", act: "chart" };
    if (tooNear(S)) {
      if (S.aim) return { id: "turning", say: "The ship turns.", button: "Turning", wait: true };
      if (ground(S) && S.pitch < .25) return { id: "climb", say: "Too near the ground to jump. Pull up with the up arrow.", button: "Turn to the star", act: "align" };
      if (S.throttle < .6) return { id: "leave", say: "Too near to jump. Fly away first.", button: "Full ahead", act: "full" };
      return { id: "leaving", say: "Flying away.", button: "Flying away", wait: true };
    }
    return { id: "jump", say: `${title(system(S.course).name)} is ${lightYears(S.system, S.course).toFixed(2)} light years away.`, button: "Jump", act: "jump" };
  }

  window.FLIGHT = { TIME, HOVER, JUMP, SHARES, SYSTEMS, ORDERS, DECK, DO, fresh, enter, step, say, system, lightYears, contactsOf, orderOf, home, ground, pad, place, axes, around, ring, scan, distance, over, off, starWay, tooNear, top, wantsBerth, span, minutes, sign, state, guide, title, turn, clamp };
})();
