"use strict";
/* CARLINGA: the orbital garden Linden Glass, its rules, the dive into the net. No DOM, no drawing.
   One unit is one cell. x to the east, y to the south, a = 0 looks east, a = -PI/2 looks north.
   Times marked B are in the game's published source, M measured on its trailer; the others are ours. */
(() => {
  const TIME = { beatRest: 1.73, beatTired: .32, sweepHeart: 2.8, sweepEnergy: 4.6, netLimits: [150, 120, 90], tick: 1 / 280 };   /* B B M M B */
  const MW = 24, MH = 18;
  const ROOMS = {                                   /* x0 y0 x1 y1, both ends inside */
    berth: { r: [2, 12, 5, 15], wall: "navy", floor: "floorTeal", top: "top", name: "BERTH" },
    spine: { r: [7, 3, 8, 15], wall: "teal", floor: "floorDark", top: "top", name: "SPINE" },
    workshop: { r: [10, 11, 14, 15], wall: "steel", floor: "floorDark", top: "top", name: "WORKSHOP" },
    store: { r: [2, 7, 5, 9], wall: "rack", floor: "floorDark", top: "top", name: "STORE" },
    booth: { r: [2, 3, 5, 5], wall: "booth", floor: "floorTeal", top: "top", name: "NET BOOTH" },
    garden: { r: [10, 2, 21, 9], wall: "brick", floor: "path", top: "blinds", name: "GARDEN" },
  };
  const DOORS = { berth: [6, 13], workshop: [9, 13], store: [6, 8], booth: [6, 4], garden: [9, 5] };   /* they slide in the x wall */
  const HATCH = [3, 6];
  const GLOW = [[5, 14], [5, 15], [2, 12], [8, 3], [7, 11], [2, 5], [5, 3]];                        /* and in the floor */
  const LAMPS = [[3, 14], [4, 13], [7, 4], [8, 7], [7, 10], [8, 13], [3, 8], [4, 4], [12, 13]];      /* bright panels in the ceiling */
  const cells = new Array(MW * MH).fill(null), at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? null : cells[y * MW + x]);
  for (const [id, { r, wall, floor, top }] of Object.entries(ROOMS)) for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) {
    const bed = id === "garden" && ((x >= 12 && x <= 14) || (x >= 16 && x <= 18)) && [3, 4, 7, 8].includes(y);
    cells[y * MW + x] = { x, y, room: id, wall, floor: bed ? "soil" : GLOW.some(([a, b]) => a === x && b === y) ? "floorLight" : floor, top: LAMPS.some(([a, b]) => a === x && b === y) ? "panelLight" : top, bed };
  }
  for (const [id, [x, y]] of Object.entries(DOORS)) cells[y * MW + x] = { x, y, room: "spine", wall: "steel", floor: "floorDark", top: "top", door: id };
  cells[HATCH[1] * MW + HATCH[0]] = { x: HATCH[0], y: HATCH[1], room: "store", wall: "steel", floor: "floorDark", top: "top", hatch: true };
  /* Things on a wall: the wall cell and the side of it that one sees. */
  const WALLS = {
    "3,11,s": { id: "locker", tex: "locker", label: "Locker" }, "4,11,s": { id: "locker", tex: "locker", label: "Locker" },
    "5,16,n": { id: "charge", tex: "charge", label: "Charge post" }, "1,14,e": { tex: "bunk" }, "1,13,e": { tex: "glass" },
    "12,10,s": { id: "bus", tex: "bus", label: "Current bus" }, "1,4,e": { id: "jack", tex: "jack", label: "Net socket" }, "22,5,w": { id: "console", tex: "console", label: "Blind console" },
    "9,12,w": { tex: "signWorkshop" }, "9,6,w": { tex: "signGarden" }, "6,9,e": { tex: "signStore" }, "6,5,e": { tex: "signBooth" }, "6,14,e": { tex: "signBerth" },
    "7,16,n": { tex: "glass" }, "8,16,n": { tex: "glass" }, "7,2,s": { tex: "glass" }, "8,2,s": { tex: "glass" },
  };
  const ITEMS = [
    { id: "log", x: 7.4, y: 11.2 }, { id: "cell", x: 13.6, y: 14.5 }, { id: "vitals", x: 10.6, y: 11.6 }, { id: "arc", x: 3.4, y: 7.5 }, { id: "shield", x: 2.5, y: 8.7 },
    { id: "flare", x: 4.6, y: 7.5, n: 2 }, { id: "balm", x: 4.6, y: 3.6 }, { id: "balm", x: 20.5, y: 8.6 }, { id: "brisk", x: 13.5, y: 11.6 },
  ];
  const CAMS = { workshop: [10.6, 15.4, -.95], garden: [10.5, 8.6, -.42], booth: [5.4, 5.4, -2.6], store: [5.4, 9.4, -2.5], spine: [7.5, 15.2, -1.5] };

  /* ---- the current bus: turn the tiles until the current crosses ---- */
  const N = 1, E = 2, S = 4, WW = 8, COLS = 4, ROWS = 3, turnBits = (b) => (b << 1 | b >> 3) & 15;
  const PATHS = [[4, 5, 1, 2, 6, 7], [4, 0, 1, 5, 6, 7], [4, 5, 9, 10, 6, 7]];     /* cells from the left feed to the right one */
  function busNew(seed, rnd) {
    const path = PATHS[seed % PATHS.length], bits = new Array(12).fill(0);
    path.forEach((c, i) => {
      const side = (d) => (d === undefined ? 0 : d === c - 4 ? N : d === c + 4 ? S : d === c + 1 ? E : WW);
      bits[c] = (i ? side(path[i - 1]) : WW) | (i < path.length - 1 ? side(path[i + 1]) : E);
    });
    const tiles = bits.map((b) => b || [N | S, N | E, N | E | S][Math.floor(rnd() * 3)]);
    for (let i = 0; i < 12; i++) for (let k = 1 + Math.floor(rnd() * 3); k--;) tiles[i] = turnBits(tiles[i]);
    if (busLit(tiles).done) tiles[4] = turnBits(tiles[4]);
    return tiles;
  }
  function busLit(tiles) {
    const lit = new Set(), todo = tiles[4] & WW ? [4] : [];
    while (todo.length) {
      const c = todo.pop(); if (lit.has(c)) continue; lit.add(c); const x = c % COLS, y = c / COLS | 0;
      for (const [bit, dx, dy, back] of [[N, 0, -1, S], [E, 1, 0, WW], [S, 0, 1, N], [WW, -1, 0, E]]) { const nx = x + dx, ny = y + dy; if (tiles[c] & bit && nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && tiles[ny * COLS + nx] & back) todo.push(ny * COLS + nx); }
    }
    return { lit, done: lit.has(7) && !!(tiles[7] & E) };
  }

  /* ---- the net: a bent tunnel, three latches, a clock ---- */
  const NETL = 210, STAND = 9, LATCHES = [56, 116, 172], HALF = [5, 3.6];
  const centre = (s) => [Math.sin(s * .031) * 13 + Math.sin(s * .067) * 4, Math.sin(s * .043 + 1) * 8, s * 1];
  function netNew(limit, rnd) {
    return {
      s: 0, u: 0, v: 0, left: limit, limit, hull: 23, t: 0, shots: [], input: { u: 0, v: 0 }, aim: null, cool: 0, flash: 0, over: null, faster: false,
      latches: LATCHES.map((s, i) => ({ s, u: (rnd() - .5) * 5, v: (rnd() - .5) * 3, hits: 0, open: false, n: i })),
      thorns: Array.from({ length: 13 }, (_, i) => ({ s: 24 + i * 13.5 + rnd() * 4, u: (rnd() - .5) * 8, v: (rnd() - .5) * 5.4, spin: rnd() * 6, dead: false })).filter((t) => LATCHES.every((l) => Math.abs(l - t.s) > 6)),
      gift: { s: 84, u: 0, v: 0, taken: false },
    };
  }
  /* The knot of a latch wanders, unless the visitor asked for less motion. */
  const knot = (l, t) => [Math.max(-3.6, Math.min(3.6, l.u + Math.sin(t * .9 + l.n) * 1.5)), Math.max(-2.4, Math.min(2.4, l.v + Math.cos(t * .7 + l.n) * .8))];
  function netStep(n, dt, emit) {
    if (n.over) return;
    n.t += dt; n.left -= dt; n.cool -= dt; n.flash = Math.max(0, n.flash - dt * 2);
    const speed = 7;
    if (n.aim) { n.u += Math.max(-speed * dt, Math.min(speed * dt, n.aim[0] - n.u)); n.v += Math.max(-speed * dt, Math.min(speed * dt, n.aim[1] - n.v)); }
    n.u = Math.max(-HALF[0] + .8, Math.min(HALF[0] - .8, n.u + n.input.u * speed * dt)); n.v = Math.max(-HALF[1] + .7, Math.min(HALF[1] - .7, n.v + n.input.v * speed * dt));
    const wall = n.latches.find((l) => !l.open), before = n.s, stop = wall ? wall.s - STAND : Infinity;
    n.s = Math.min(stop, n.s + 6.2 * dt);
    for (const h of n.thorns) if (!h.dead && before < h.s && n.s >= h.s - .5 && Math.abs(h.u - n.u) < 1.25 && Math.abs(h.v - n.v) < 1.1) { h.dead = true; n.hull -= 5; n.flash = 1; emit("hurt"); emit("say", "A thorn. The line shakes."); }
    if (!n.gift.taken && n.s >= n.gift.s && before < n.gift.s + 1) { n.gift.taken = n.faster = true; emit("take"); emit("say", "SICKLE v2 picked up."); }
    for (const b of n.shots) {
      const s0 = b.s; b.s += 60 * dt; b.life -= dt;
      for (const h of n.thorns) if (!h.dead && !b.dead && s0 <= h.s && b.s >= h.s && Math.abs(h.u - b.u) < 1.3 && Math.abs(h.v - b.v) < 1.2) { h.dead = b.dead = true; emit("cut"); }
      if (!b.dead && wall && b.s >= wall.s) {
        const [ku, kv] = knot(wall, n.still ? 0 : n.t); b.dead = true;
        if (Math.abs(ku - b.u) < 1.35 && Math.abs(kv - b.v) < 1.25) { wall.hits += n.faster ? 2 : 1; emit("cut"); if (wall.hits >= 3) { wall.open = true; const k = n.latches.filter((l) => !l.open).length; emit("open"); emit("say", k ? `Latch cut. ${k} left.` : "The last latch is cut. Go on to the end."); } } else emit("miss");
      }
    }
    n.shots = n.shots.filter((b) => !b.dead && b.life > 0);
    if (n.s >= NETL) n.over = "won"; else if (n.left <= 0) { n.left = 0; n.over = "late"; } else if (n.hull <= 0) { n.hull = 0; n.over = "torn"; }
  }
  const netFire = (n) => { if (n.over || n.cool > 0) return false; n.cool = .22; n.shots.push({ s: n.s + 1, u: n.u, v: n.v, life: 1.2 }); return true; };

  /* ---- the visit ---- */
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function create({ seed = 1 } = {}) {
    let s = seed * 7919 + 17; const rnd = () => (s = Math.imul(s, 1103515245) + 12345 >>> 0, (s >>> 8) / 16777216);
    const G = {
      me: { x: 2.75, y: 15.3, a: -.9, pitch: 0, pose: "stand", eye: .56 }, health: 100, energy: 42, tired: 0, t: 0, clock: 0, wide: false, paused: false,
      input: { ahead: 0, side: 0, turn: 0, run: false }, gear: { wide: "off", compass: "off", reader: "off" }, bag: { hook: 1, balm: 1 }, tool: "hook", chosen: { main: "hook", patch: "balm" }, swing: 0,
      items: ITEMS.map((i, n) => ({ ...i, key: n })), doors: Object.fromEntries(Object.keys(DOORS).map((id) => [id, { open: 0, moving: false }])), seen: new Set(),
      mail: ["iria1"], read: new Set(), reading: null, reply: null, line: "", events: [], panel: null, face: null, faceIn: 9, staticT: 0, staticD: 0, faint: 0, falls: 0,
      bus: null, power: false, released: false, blinds: [0, 0, 0], light: 0, pull: 0, done: false, lockerOpen: false, net: null, dives: 0, flare: null, last: "hook",
      tenders: [{ id: 1, x: 15.5, y: 2.6, path: [[15.5, 2.5], [15.5, 9.5]], leg: 0, hp: 2, down: 0, asleep: false, zap: 0, see: false }, { id: 2, x: 20.4, y: 7.6, path: [[20.5, 2.6], [20.5, 9.4], [19.5, 9.4], [19.5, 2.6]], leg: 0, hp: 2, down: 0, asleep: false, zap: 0, see: false }],
    };
    G.bus = busNew(seed, rnd);
    const emit = (type, text) => { if (type === "say") G.line = text; G.events.push({ type, text }); }, say = (t) => emit("say", t);
    G.emit = emit; G.say = say;
    const cellAt = (x, y) => at(Math.floor(x), Math.floor(y));
    const open = (id) => G.doors[id].open > .7;
    const free = (x, y, big = .24) => {
      for (const [dx, dy] of [[-big, -big], [big, -big], [-big, big], [big, big]]) { const c = cellAt(x + dx, y + dy); if (!c || c.bed || (c.door && !open(c.door)) || (c.hatch && G.me.pose === "stand")) return false; }
      return true;
    };
    const clear = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 8); for (let i = 1; i < n; i++) { const c = cellAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); if (!c || (c.door && !open(c.door)) || c.hatch) return false; } return true; };
    G.free = free; G.clear = clear; G.room = () => cellAt(G.me.x, G.me.y)?.room ?? "spine";

    /* What a line of sight meets first: a thing on the floor, a tender, a door, a hatch or a thing on a wall. */
    G.look = (angle = 0, reach = 1.7) => {
      const { x, y, a } = G.me, dir = a + angle, cx = Math.cos(dir), cy = Math.sin(dir); let best = null;
      const near = (px, py, size) => { const dx = px - x, dy = py - y, along = dx * cx + dy * cy, off = Math.abs(dx * cy - dy * cx); return along > .05 && off < size && clear(x, y, px, py) ? along : null; };
      for (const it of G.items) { const d = near(it.x, it.y, .42); if (d !== null && (!best || d < best.d)) best = { kind: "item", id: it.id, it, d, label: X[it.id] }; }
      for (const t of G.tenders) { const d = near(t.x, t.y, .4); if (d !== null && (!best || d < best.d)) best = { kind: "tender", id: "tender", t, d, label: t.asleep ? "Tender, asleep" : "Tender" }; }
      let px = x, py = y, gx = Math.floor(x), gy = Math.floor(y); const sx = Math.sign(cx) || 1, sy = Math.sign(cy) || 1, ddx = Math.abs(1 / (cx || 1e-9)), ddy = Math.abs(1 / (cy || 1e-9));
      let tx = (sx > 0 ? gx + 1 - px : px - gx) * ddx, ty = (sy > 0 ? gy + 1 - py : py - gy) * ddy, d = 0, side = "x";
      while (d < 24) {
        if (tx < ty) { d = tx; tx += ddx; gx += sx; side = "x"; } else { d = ty; ty += ddy; gy += sy; side = "y"; }
        const c = at(gx, gy), wallSide = side === "x" ? (sx > 0 ? "w" : "e") : (sy > 0 ? "n" : "s");
        if (!c) { const w = WALLS[`${gx},${gy},${wallSide}`]; if (w?.id && (!best || d < best.d)) best = { kind: "wall", id: w.id, label: w.label, d }; else if (best && best.d > d) best = null; break; }
        if (c.door && !open(c.door)) { if (!best || d < best.d) best = { kind: "door", id: c.door, label: ROOMS[c.door].name[0] + ROOMS[c.door].name.slice(1).toLowerCase() + " door", d: d + .4 }; break; }
        if (c.hatch) { if (!best || d < best.d) best = { kind: "hatch", id: "hatch", label: "Hatch", d }; break; }
      }
      return best && { ...best, near: best.d <= reach };
    };
    const X = Object.fromEntries(["lamp", "arc", "shield", "vitals", "flare", "balm", "brisk", "cell", "log"].map((k) => [k, { log: "Note", vitals: "Vitals reader" }[k] ?? k[0].toUpperCase() + k.slice(1)]));

    G.goal = () => {
      const to = (id, text, x, y) => ({ id, text, x, y });
      if (G.done) return to("done", "The garden has light. Walk in it as long as you like.", 15.5, 5.5);
      if (!G.read.has("iria1")) return to("mail", "A message is waiting. Read it.", null, null);
      if (G.mail.some((m) => /^(ombra2|iria2|iria3)$/.test(m) && !G.read.has(m))) return to("mail", "A new message is waiting. Read it.", null, null);
      if (!G.power) return G.gear.lamp ? to("bus", "Go to the workshop, light the lamp and set the current bus.", 12.5, 11.4) : to("lamp", "Take the lamp from the locker, here in the berth.", 4, 12.4);
      if (!G.released) return to("net", "Go through the hatch in the store, crouching, and plug in at the net socket.", ...(G.room() === "booth" ? [2.4, 4.5] : [3.5, 7.4]));
      return to("blinds", "Raise the three blinds at the console, on the east wall of the garden.", 21.4, 5.5);
    };

    /* ---- messages ---- */
    G.receive = (id) => { if (!G.mail.includes(id)) G.mail.push(id); emit("mail"); say("A message has come in."); };
    G.openMail = (id) => { G.reading = id; G.read.add(id); emit("open-mail"); };
    G.closeMail = (then) => { const id = G.reading; G.reading = null; if (then && id) { if (!G.mail.includes(then)) G.mail.push(then); if (!G.read.has(then)) G.openMail(then); } if (id === "ombra3" || (id === "iria4" && !then)) emit("end"); };
    G.unread = () => G.mail.filter((m) => !G.read.has(m));

    /* ---- hands ---- */
    const take = (id, n = 1) => {
      G.last = id;
      if (id === "log") { G.receive("roe"); say("Note picked up. It is with your messages."); return; }
      if (["lamp", "shield", "vitals"].includes(id)) { G.gear[id] = "off"; say(`${X[id]} fitted to the frame.`); } else { G.bag[id] = (G.bag[id] ?? 0) + n; say(`${X[id]} picked up.`); if (id === "arc") { G.tool = "arc"; G.chosen.main = "arc"; } }
      emit("take", id);
    };
    G.act = (target = G.look()) => {
      if (!target) { say("Nothing there to use."); return null; }
      if (!target.near) { say(`${target.label}. Too far away.`); return null; }
      const { kind, id } = target;
      if (kind === "item") { G.items = G.items.filter((i) => i !== target.it); take(id, target.it.n); }
      else if (kind === "tender") G.strike();
      else if (kind === "door") {
        const d = G.doors[id], why = id === "garden" && !G.power ? "No current. The bus is in the workshop." : id === "booth" && !G.power ? "No current. The bus is in the workshop." : id === "booth" && !G.released ? "OMBRA has locked it. There is a hatch in the store." : null;
        if (why) { say(why); emit("no"); } else if (!d.moving) { d.moving = true; emit("door"); say(`${target.label} opens.`); }
      } else if (kind === "hatch") say(G.me.pose === "stand" ? "Too low. Crouch, then go through." : "Low enough. Go through.");
      else if (id === "locker") { if (G.lockerOpen) say("The locker is empty."); else { G.lockerOpen = true; take("lamp"); } }
      else if (id === "charge") { G.energy = 100; say("Energy full."); emit("charge"); }
      else if (id === "bus") { if (G.power) say("The current is across."); else { G.panel = "bus"; say("Turn the tiles until the current gets across."); emit("panel"); } }
      else if (id === "jack") { if (G.released) say("The latches are cut. Nothing more to do in there."); else if (!G.power) { say("No current in the socket."); emit("no"); } else G.dive(); }
      else if (id === "console") { if (G.done) say("All three blinds are up."); else if (!G.released) { say(G.power ? "OMBRA holds the blinds. Cut the latches in the net." : "The console is dark."); emit("no"); } else { G.panel = "blinds"; say("Raise the three blinds. She pulls them down."); emit("panel"); } }
      return target;
    };
    G.turnTile = (i) => { if (G.panel !== "bus" || G.power) return; G.bus[i] = turnBits(G.bus[i]); emit("tile"); if (busLit(G.bus).done) { G.power = true; G.panel = null; emit("power"); say("The current is across. The doors wake."); G.reply = { t: 1.6, id: "ombra2" }; } };
    G.raise = (i) => {
      if (G.panel !== "blinds" || G.blinds[i] >= 4) return; G.blinds[i]++; emit("blind");
      if (G.blinds[i] === 4) say(`Blind ${i + 1} is up, and stays up.`);
      if (G.blinds.every((b) => b === 4)) { G.done = true; G.panel = null; G.face = null; G.tenders.forEach((t) => { t.asleep = true; }); emit("light"); say("The garden has light."); G.reply = { t: 4, id: "iria4" }; }
    };
    G.dive = () => { G.dives++; const limit = TIME.netLimits[Math.min(G.dives - 1, 2)]; G.net = netNew(limit, rnd); G.panel = null; G.face = null; emit("dive"); say("In the net. Cut three latches."); };
    G.surface = (how) => {
      G.net = null; emit("surface");
      if (how === "won") { G.released = true; say("The latches are off."); G.reply = { t: 1.4, id: "iria3" }; } else { say({ late: "Out of time. OMBRA put you out. Try again.", torn: "The line broke. Try again.", left: "Back in the booth." }[how]); if (how === "left") G.dives--; else hurt(8); }
    };
    G.strike = () => {
      if (G.swing > 0 || G.faint) return false;
      const arc = G.tool === "arc"; if (arc && G.energy < 4) { say("Not enough energy for the arc."); emit("no"); return false; }
      G.swing = arc ? .35 : .5; if (arc) G.energy -= 4; G.tired = Math.min(1, G.tired + .05); emit(arc ? "arc" : "hook");
      const hit = G.look(0, arc ? 5 : 1.5); G.aimed = hit?.kind === "tender" ? hit.t : G.aimed;
      if (hit?.kind === "tender" && hit.near && !hit.t.asleep) { hit.t.down = arc ? 4 : 3; if (arc && --hit.t.hp <= 0) { hit.t.asleep = true; say("The tender goes to sleep."); } else say("The tender stops for a moment."); emit("hit"); return true; }
      return false;
    };
    G.use = (id) => {
      const n = G.bag[id] ?? 0; if (!n) { say(`No ${X[id]?.toLowerCase() ?? id} left.`); return false; }
      if (id === "balm") { if (G.health >= 100) { say("You are well already."); return false; } G.health = Math.min(100, G.health + 40); say("Balm on. Better."); }
      else if (id === "brisk") { G.tired = 0; G.brisk = 25; say("Brisk on. Your heart slows down."); }
      else if (id === "cell") { G.energy = 100; say("Energy full."); }
      else if (id === "flare") { let d = 2.6; while (d > .4 && !clear(G.me.x, G.me.y, G.me.x + Math.cos(G.me.a) * d, G.me.y + Math.sin(G.me.a) * d)) d -= .2; G.flare = { x: G.me.x + Math.cos(G.me.a) * d, y: G.me.y + Math.sin(G.me.a) * d, t: 12 }; say("Flare thrown."); }
      else { G.tool = id; G.last = id; return true; }
      G.bag[id]--; emit("use"); return true;
    };
    G.gearTap = (id) => {
      const st = G.gear[id]; if (!st) { say("An empty socket."); emit("no"); return false; }
      if (st === "off" && ["lamp", "shield"].includes(id) && G.energy < 1) { say("Not enough energy."); emit("no"); return false; }
      G.gear[id] = st === "on" ? "off" : "on"; emit("tap");
      if (id === "wide") { G.wide = G.gear.wide === "on"; say(G.wide ? "Wide view." : "The frame is back."); } else say(`${{ lamp: "Lamp", shield: "Shield", vitals: "Vitals", compass: "Compass", reader: "Reader" }[id]} ${G.gear[id]}.`);
      return true;
    };
    G.posture = (p) => { const list = ["stand", "crouch", "lie"], next = p ?? list[(list.indexOf(G.me.pose) + 1) % 3]; if (next === "stand" && cellAt(G.me.x, G.me.y)?.hatch) { say("Too low to stand up here."); return; } G.me.pose = next; say({ stand: "Standing.", crouch: "Crouching.", lie: "Lying down." }[next]); emit("tap"); };
    G.tilt = (p) => { G.me.pitch = Math.max(-1, Math.min(1, p)); };

    function hurt(n) {
      if (G.faint || G.done) return; const k = G.gear.shield === "on" ? .35 : 1; G.health = Math.max(0, G.health - n * k);
      G.staticT = .7; G.staticD = Math.max(.1, n * k / 40); emit("hurt");                                    /* B: at least 10% */
      if (G.health <= 0) { G.faint = .001; G.panel = null; emit("faint"); }
    }
    G.hurt = hurt;

    /* ---- time ---- */
    G.move = (dt) => {
      const { me, input } = G, pose = { stand: 1, crouch: .5, lie: .28 }[me.pose], v = (input.run && me.pose === "stand" ? 3.5 : 2.3) * pose * (G.brisk > 0 ? 1.15 : 1);
      me.a = wrapA(me.a + input.turn * 2.1 * dt);
      const n = Math.max(1, Math.hypot(input.ahead, input.side)), dx = (Math.cos(me.a) * input.ahead - Math.sin(me.a) * input.side) / n * v * dt, dy = (Math.sin(me.a) * input.ahead + Math.cos(me.a) * input.side) / n * v * dt;
      G.push(dx, dy);
      const moving = Math.hypot(dx, dy) > 1e-5; G.walked = (G.walked ?? 0) + Math.hypot(dx, dy);
      G.tired = Math.max(0, Math.min(1, G.tired + dt * (moving && input.run ? .11 : moving ? .004 : -.07)));
      me.eye += ({ stand: .56, crouch: .32, lie: .16 }[me.pose] - me.eye) * Math.min(1, dt * 9);
    };
    G.push = (dx, dy) => { const { me } = G, steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / .1) || 1; for (let i = 0; i < steps; i++) { if (free(me.x + dx / steps, me.y)) me.x += dx / steps; if (free(me.x, me.y + dy / steps)) me.y += dy / steps; } };
    G.step = (dt) => {
      G.t += dt; G.staticT = Math.max(0, G.staticT - dt); G.swing = Math.max(0, G.swing - dt);
      for (const d of Object.values(G.doors)) if (d.moving && d.open < 1) d.open = Math.min(1, d.open + dt * 1.8);
      if (G.done) G.light = Math.min(1, G.light + dt * .4);
      if (G.net) { netStep(G.net, dt, emit); if (G.net.over) { G.net.end = (G.net.end ?? 0) + dt; if (G.net.end > 1.4) G.surface(G.net.over); } return; }
      if (G.faint) { G.faint += dt; if (G.faint > 2.3) { G.faint = 0; G.falls++; G.health = 60; G.staticT = 0; Object.assign(G.me, { x: 3.4, y: 14.6, a: -.6, pose: "stand" }); G.tenders.forEach((t) => { t.down = 0; }); say("You wake in your berth. The garden is still dark."); emit("wake"); } return; }
      if (G.reply && !G.reading && (G.reply.t -= dt) <= 0) { const { id } = G.reply; G.reply = null; G.receive(id); if (id === "iria4" || id === "ombra2") G.openMail(id); }
      if (G.paused || G.reading) return;
      G.clock += G.done ? 0 : dt; G.move(dt); G.brisk = Math.max(0, (G.brisk ?? 0) - dt);
      const drain = (G.gear.lamp === "on" ? .5 : 0) + (G.gear.shield === "on" ? 1.1 : 0); G.energy = Math.max(0, G.energy - drain * dt);
      if (drain && G.energy <= 0) { for (const k of ["lamp", "shield"]) if (G.gear[k] === "on") G.gear[k] = "off"; say("Out of energy. The charge post is in the berth."); }
      const c = cellAt(G.me.x, G.me.y), thing = { bus: [12.5, 11.2], blinds: [21.8, 5.5] }[G.panel]; if (thing && Math.hypot(thing[0] - G.me.x, thing[1] - G.me.y) > 2.4) { G.panel = null; emit("panel"); }
      if (G.flare && (G.flare.t -= dt) <= 0) G.flare = null;
      const inside = c?.room === "garden"; if (inside) { G.tenders.forEach((t) => tend(t, dt)); }
      /* OMBRA: her face takes a display, and at the console she pulls the blinds down. */
      if (G.face && (G.face.t -= dt) <= 0) { G.face = null; emit("face-off"); }
      if (!G.done && G.power && (inside || c?.room === "workshop")) { G.faceIn -= dt; if (G.faceIn <= 0) { G.faceIn = 17; G.face = { side: "right", t: 5 }; emit("face"); say(["OMBRA: Leave it dark.", "OMBRA: You are tired.", "OMBRA: I can feel you walking."][Math.floor(rnd() * 3)]); } }
      if (G.panel === "blinds") { G.pull += dt; if (G.pull > 2.4) { G.pull = 0; const down = G.blinds.map((b, i) => [b, i]).filter(([b]) => b > 0 && b < 4); if (down.length) { G.blinds[down[Math.floor(rnd() * down.length)][1]]--; emit("pull"); } } }
    };
    function tend(t, dt) {
      if (t.asleep) return; if (t.down > 0) { t.down -= dt; return; }
      const goal = G.flare && Math.hypot(G.flare.x - t.x, G.flare.y - t.y) < 7 ? G.flare : null, d = Math.hypot(G.me.x - t.x, G.me.y - t.y);
      const was = t.see; t.see = !goal && !G.done && d < 4.2 && G.me.pose !== "lie" && clear(t.x, t.y, G.me.x, G.me.y); if (t.see && !was) emit("alert");
      const [px, py] = goal ? [goal.x, goal.y] : t.see ? [G.me.x, G.me.y] : t.path[t.leg], dx = px - t.x, dy = py - t.y, l = Math.hypot(dx, dy) || 1, stop = goal ? .3 : t.see ? .75 : .1;
      if (l > stop) { const v = (t.see ? 1.35 : .8) * dt, ok = (x, y) => { const c = cellAt(x, y); return c && c.room === "garden" && !c.bed; }; if (ok(t.x + Math.sign(dx) * .2 + dx / l * v, t.y)) t.x += dx / l * v; if (ok(t.x, t.y + Math.sign(dy) * .2 + dy / l * v)) t.y += dy / l * v; } else if (!goal && !t.see) t.leg = (t.leg + 1) % t.path.length;
      t.zap -= dt; if (t.see && d < 1 && t.zap <= 0) { t.zap = 2.2; hurt(9); say("A tender stings you. Strike it or step back."); }
    }
    G.beat = () => TIME.beatRest + (TIME.beatTired - TIME.beatRest) * Math.min(1, G.tired);
    return G;
  }
  const api = { GLOW, TIME, MW, MH, ROOMS, DOORS, HATCH, LAMPS, WALLS, CAMS, NETL, STAND, HALF, COLS, ROWS, at, create, busLit, busNew, turnBits, netNew, netStep, netFire, centre, knot };
  if (typeof module !== "undefined") module.exports = api; else window.WORLD = api;
})();
