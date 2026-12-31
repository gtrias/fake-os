"use strict";
/* CARAPACE — the rules: body, suit, tools, dangers, voice. No screen and no sound, so the test can play them.
   Numbers marked (code) are those of the published client and server code; see docs/half-life-hev.md.
   One metre is 40 units of that code. */
(() => {
  const W = window.WORKS;
  const UNIT = 40, GRAVITY = 20, JUMP = Math.sqrt(2 * 800 * 45) / UNIT /* (code) */, WALK = 4.4, HALF = .35, TALL = 1.75, EYE = 1.6, STEP = .46;
  const FADE = 100, FADE_RATE = 20, LOW = 25, WORST = 15, ARMOUR = .2, BONUS = .5, FALL_SAFE = 580, FALL_FATAL = 1024;          /* (code) */
  const DRAIN = 1.2, CHARGE = .2, TILE_LIFE = 2, HISTORY = 5, HISTORY_MAX = 12, QUEUE = 4, VOICE_GAP = 3.5, VOICE_FIRST = .1;     /* (code) */
  const TOOLS = {
    bar: { name: "Pry bar", column: 0, wait: .5 },
    foam: { name: "Foam gun", column: 2, wait: .28, clip: 10, max: 40, range: 8 },
    driver: { name: "Stud driver", column: 2, wait: .3, clip: 8, max: 32, range: 45 },
    rods: { name: "Earthing rods", column: 4, wait: .7, max: 5 },
  };
  const ORDER = Object.keys(TOOLS), RELOAD = 1.5, EARTHED = 12, PLUG = 3, RIDE = 23, FALL_AT = 21.4;
  /* Words of the suit, all our own. [text, seconds without repeating it] */
  const SAY = {
    hello: ["Shell closed. I have your heart, your breath and your lamp.", 1800], hello2: ["Tools and cells are counted at your hand. Mind the works tonight.", 1800],
    medic: ["Hard knock. Mending has started.", 1800], numb: ["Something for the pain. Go gently.", 1800],
    dropping: ["You are getting weaker.", 600], critical: ["Very little left in you. Find a first aid box.", 600], near: ["Stay with me.", 600], aid: ["Find first aid.", 300],
    sprain: ["Bad landing. The ankle holds.", 30], bone: ["A bone has gone. Splint closed.", 30], air: ["Bad air. Climb.", 60],
    heat: ["Steam ahead, one hundred and sixty degrees. Foam will plug it.", 1800], water: ["That water is live. Earth it, or keep your feet dry.", 1800],
    gas: ["Heavy gas under the ducts. Stay high.", 1800], shaft: ["No bridge. Two latches hold it, on the far side.", 1800], stair: ["Seven metres to the floor. Take it in steps.", 1800], out: ["Daylight above. You did well.", 1800],
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

  let G;
  function reset() {
    G = {
      t: 0, phase: "ride", me: { x: 0, y: 48, z: .3, vy: 0, yaw: Math.PI, pitch: 0, ground: true, air: 0, walked: 0 }, cage: 48,
      suit: false, health: 100, energy: 0, healthFade: 0, energyFade: 0, ammoFade: 0, torch: { on: false, charge: 100 },
      tools: {}, hand: null, wait: 0, reload: 0, swing: 0, menu: null, history: [], tiles: [], pain: { front: 0, right: 0, rear: 0, left: 0 },
      voice: { queue: new Array(QUEUE).fill(null), next: 0, at: 0, last: {} }, said: null, taken: {}, thrown: [], tick: 0,
      door: 0, planks: 0, jets: [0, 0, 0], earth: 0, power: false, hatch: 0, posts: { energy: 75, aid: 50 }, latches: [false, false], bridge: 0,
      shake: 0, hurt: 0, saved: null, tally: { hurt: 0, falls: 0, tries: 0 }, ended: 0, events: [],
    };
    return G;
  }
  const emit = (name, at) => G.events.push({ name, at });

  /* ---- voice: a queue of four, 3.5 s apart, and a time without repeating for each sentence (code) */
  function say(id) {
    if (!G.suit) return;
    const v = G.voice; if (v.last[id] > G.t) return;
    v.last[id] = G.t + (Array.isArray(SAY[id]) ? SAY[id][1] : 30);
    v.queue[v.next] = id; v.next = (v.next + 1) % QUEUE;
    if (v.at <= G.t) v.at = G.t + (v.at === 0 ? VOICE_FIRST : VOICE_GAP);
  }
  function speak() {
    const v = G.voice; if (!v.at || G.t < v.at) return;
    let i = v.next; for (let n = 0; n < QUEUE && !v.queue[i]; n++) i = (i + 1) % QUEUE;
    const id = v.queue[i]; if (!id) { v.at = 0; return; }
    v.queue[i] = null; v.at = G.t + VOICE_GAP;
    G.said = { text: SAY[id] ? SAY[id][0] : `Cells at ${id.slice(5)} percent.`, t: G.t }; emit("voice");
  }

  /* ---- numbers that light up */
  const lit = (fade) => Math.round(100 + fade / FADE * 128);
  function setHealth(v) { v = clamp(v, 0, 100); if (Math.ceil(v) !== Math.ceil(G.health)) G.healthFade = FADE; G.health = v; }
  function setEnergy(v) { v = clamp(v, 0, 100); if (Math.floor(v) !== Math.floor(G.energy)) G.energyFade = FADE; G.energy = v; }

  function damage(amount, kind, from) {
    if (G.phase !== "walk" || G.health <= 0) return;
    const before = G.health; let hit = amount;
    if (G.energy > 0 && kind !== "fall") {                                   /* energy takes 80 %, at half price (code) */
      let fresh = amount * ARMOUR, spent = (amount - fresh) * BONUS;
      if (spent > G.energy) { spent = G.energy; fresh = amount - spent / BONUS; }
      setEnergy(G.energy - spent); hit = fresh;
    }
    hit = Math.floor(hit); G.tally.hurt += hit; setHealth(G.health - hit); G.hurt = 1; emit("hurt");
    if (from) {                                                             /* which sides light up (code) */
      const dx = from.x - G.me.x, dy = from.y - (G.me.y + EYE), dz = from.z - G.me.z, d = Math.hypot(dx, dy, dz) || 1, p = G.pain, s = Math.sin(G.me.yaw), c = Math.cos(G.me.yaw);
      if (d <= 50 / UNIT) p.front = p.right = p.rear = p.left = 1;
      else {
        const ahead = (dx * s - dz * c) / d, side = (dx * c + dz * s) / d;
        if (ahead > .3) p.front = Math.max(p.front, ahead); if (ahead < -.3) p.rear = Math.max(p.rear, -ahead);
        if (side > .3) p.right = Math.max(p.right, side); if (side < -.3) p.left = Math.max(p.left, -side);
      }
    }
    if (kind !== "fall") { const tile = G.tiles.find((o) => o.kind === kind); if (tile) tile.until = G.t + TILE_LIFE; else G.tiles.unshift({ kind, until: G.t + TILE_LIFE }); }
    const small = G.health > 75 || amount < 5, major = amount > 25, critical = G.health < 30;   /* diagnosis (code) */
    if (!small && kind === "fall") say(major ? "bone" : "sprain");
    if (kind === "gas") say("air");
    if (!small && major && before >= 75) { say("medic"); say("numb"); }
    if (!small && critical && before < 75) { if (G.health < 6) say("near"); else if (G.health < 20) say("critical"); if (before < 50) say("aid"); }
    else if (kind === "gas" && before < 75) say("dropping");
    if (G.health <= 0) { G.phase = "dead"; G.ended = G.t; G.menu = null; G.tally.tries++; emit("dead"); }
  }

  /* ---- body */
  const solids = () => {
    const list = [];
    if (G.door < .9) list.push(W.door); if (G.planks < PLUG) list.push(W.planks); if (G.hatch < .9) list.push(W.hatch); if (G.bridge >= 1) list.push(W.bridge);
    return list;
  };
  const touches = (b, x, y, z) => x + HALF > b.x0 && x - HALF < b.x1 && y + TALL > b.y0 && y < b.y1 && z + HALF > b.z0 && z - HALF < b.z1;
  const stuck = (x, y, z, list) => W.blocked(x - HALF, y, z - HALF, x + HALF, y + TALL, z + HALF) || list.some((b) => touches(b, x, y + 1e-4, z));
  function move(dt, input) {
    const me = G.me, list = solids(), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
    let f = input.ahead || 0, r = input.side || 0; const n = Math.hypot(f, r); if (n > 1) { f /= n; r /= n; }
    const pace = WALK * dt, dx = (f * s + r * c) * pace, dz = (r * s - f * c) * pace, x0 = me.x, z0 = me.z;
    for (const [ax, az] of [[dx, 0], [0, dz]]) {
      if (!ax && !az) continue;
      if (!stuck(me.x + ax, me.y, me.z + az, list)) { me.x += ax; me.z += az; }
      else if (me.ground) for (let up = .06; up <= STEP; up += .05) if (!stuck(me.x + ax, me.y + up, me.z + az, list) && !stuck(me.x, me.y + up, me.z, list)) { me.x += ax; me.z += az; me.y += up; break; }
    }
    me.walked += Math.hypot(me.x - x0, me.z - z0);
    if (input.jump && me.ground) { me.vy = JUMP; me.ground = false; emit("jump"); }
    me.vy -= GRAVITY * dt; let dy = me.vy * dt; const was = me.vy;
    while (Math.abs(dy) > 1e-5) {                                            /* small steps, so that nothing is crossed */
      const part = clamp(dy, -.05, .05);
      if (stuck(me.x, me.y + part, me.z, list)) {
        if (part < 0) { let lo = 0, hi = -part; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (stuck(me.x, me.y - m, me.z, list)) hi = m; else lo = m; } me.y -= lo; if (!me.ground) land(-was * UNIT); me.ground = true; }
        me.vy = 0; dy = 0; break;
      }
      me.y += part; dy -= part; if (part < 0 && me.vy < -1.2) me.ground = false;
    }
  }
  function land(speed) {
    if (speed > 200) emit(speed > FALL_SAFE ? "crash" : "land");
    if (speed > FALL_SAFE) { G.tally.falls++; damage((speed - FALL_SAFE) * 100 / (FALL_FATAL - FALL_SAFE), "fall"); }   /* (code) */
  }

  /* ---- tools */
  const have = (id) => !!G.tools[id], ready = (id) => id === "bar" || G.tools[id].spare + (G.tools[id].clip || 0) > 0;
  const column = (n) => ORDER.filter((id) => TOOLS[id].column === n && have(id));
  function choose(n) {                                                     /* keys 1 to 5 (code) */
    if (!G.suit || G.phase !== "walk") return;
    const list = column(n);
    if (!list.length) { G.menu = { column: n, id: null }; emit("menuOpen"); return; }
    const same = G.menu && G.menu.column === n, at = same ? list.indexOf(G.menu.id) : -1;
    G.menu = { column: n, id: list[(at + 1) % list.length] }; emit(same ? "menuMove" : "menuOpen");
  }
  const cancel = () => { const open = !!G.menu; G.menu = null; return open; };
  function take(id) { if (!have(id)) return; if (G.hand !== id) { G.hand = id; G.wait = .35; G.reload = 0; } G.ammoFade = 200; }
  function reload() {
    const def = TOOLS[G.hand], own = G.tools[G.hand];
    if (!def || !def.clip || G.reload || own.clip >= def.clip || !own.spare) return false;
    G.reload = RELOAD; emit("reload"); return true;
  }
  const ray = (aim) => aim || { x: Math.sin(G.me.yaw) * Math.cos(G.me.pitch), y: Math.sin(G.me.pitch), z: -Math.cos(G.me.yaw) * Math.cos(G.me.pitch) };
  const eye = () => ({ x: G.me.x, y: G.me.y + EYE, z: G.me.z });
  /* Is a mark in the line of the tool? A little help, for fingers and arrow keys. */
  function inLine(mark, aim, range, radius) {
    const e = eye(), d = ray(aim), v = { x: mark.x - e.x, y: mark.y - e.y, z: mark.z - e.z }, l = Math.hypot(v.x, v.y, v.z);
    if (l > range) return false;
    const cos = (v.x * d.x + v.y * d.y + v.z * d.z) / l, off = Math.acos(clamp(cos, -1, 1));
    return off < Math.max(.07, Math.atan(radius / l)) && W.reach(e.x, e.y, e.z, v.x / l, v.y / l, v.z / l, l) > l - .35;
  }
  function fire(aim) {
    if (G.menu) { const id = G.menu.id; G.menu = null; if (id) { take(id); emit("menuTake"); } return; }
    if (G.phase !== "walk" || !G.hand || G.wait > 0 || G.reload) return;
    const id = G.hand, def = TOOLS[id], own = G.tools[id];
    if (def.clip && !own.clip) { if (!reload()) { emit("empty"); G.wait = .4; } return; }
    if (id === "rods" && !own.spare) { emit("empty"); G.wait = .4; return; }
    G.wait = def.wait; G.swing = 1; emit(id, ray(aim));
    if (def.clip) own.clip--; if (id === "rods") own.spare--; if (id !== "bar") G.ammoFade = 200;
    if (id === "bar" && G.planks < PLUG) {
      const p = W.planks, near = { x: p.x0, y: clamp(G.me.y + EYE - .3, .4, 2), z: clamp(G.me.z, p.z0, p.z1) };
      if (inLine(near, aim, 1.9, .9)) { G.planks++; emit(G.planks >= PLUG ? "break" : "knock", near); }
    }
    if (id === "foam") W.jets.forEach((j, i) => { if (G.jets[i] < PLUG && inLine(j, aim, def.range, .5)) { G.jets[i]++; emit(G.jets[i] >= PLUG ? "plugged" : "splat", j); } });
    if (id === "driver") W.latches.forEach((l, i) => { if (!G.latches[i] && inLine(l, aim, def.range, .45)) { G.latches[i] = true; emit("latch", l); } });
    if (id === "rods") { const d = ray(aim), e = eye(); G.thrown.push({ x: e.x, y: e.y - .2, z: e.z, vx: d.x * 9, vy: d.y * 9 + 2.5, vz: d.z * 9 }); }
  }
  function throwing(dt) {
    for (const r of G.thrown) {
      if (r.done) continue;
      r.vy -= GRAVITY * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; const p = W.pool;
      if (r.y < W.WATER && r.x > p.x0 && r.x < p.x1 && r.z > p.z0 && r.z < p.z1) { r.done = true; r.wet = true; if (!G.power) { G.earth = EARTHED; emit("earth", r); } }
      else if (!W.openAt(r.x, r.y, r.z)) { r.done = true; r.x -= r.vx * dt; r.y -= r.vy * dt; r.z -= r.vz * dt; emit("clink", r); }
    }
    if (G.thrown.length > 6) G.thrown.shift();
  }

  /* ---- things on the floor */
  function note(kind, n) {
    if (!G.history.length) G.slot = 0;
    if (G.slot >= HISTORY_MAX) G.slot = 0;
    G.history.push({ kind, n, slot: G.slot++, until: G.t + HISTORY });
  }
  function give(id, spare, clip) { const def = TOOLS[id]; G.tools[id] = { clip: def.clip ? clip : undefined, spare }; note(id, 0); take(id); }
  const more = (id, n) => { const own = G.tools[id], was = own.spare; own.spare = Math.min(TOOLS[id].max, was + n); if (own.spare > was) { note(id, own.spare - was); if (G.hand === id) G.ammoFade = 200; return true; } return false; };
  const PICK = {
    cell: () => { if (G.energy >= 100) return false; setEnergy(G.energy + 15); note("cell"); const p = Math.floor((G.energy + .5) / 5) * 5; say("cells" + p); return true; },
    aid: () => { if (G.health >= 100) return false; setHealth(G.health + 15); note("aid"); return true; },
    bar: () => { G.tools.bar = {}; note("bar"); take("bar"); return true; },
    foam: () => { give("foam", 20, 10); return true; }, foambox: () => have("foam") && more("foam", 20),
    driver: () => { give("driver", 16, 8); return true; }, studbox: () => have("driver") && more("driver", 16),
    rods: () => { if (!have("rods")) { give("rods", 3); return true; } return more("rods", 3); },
  };
  function pick() {
    for (const it of W.items) {
      const gone = G.taken[it.id];
      if (gone && !(it.again && G.t - gone > 10)) continue;
      if (Math.hypot(it.x - G.me.x, it.z - G.me.z) < (it.y - G.me.y > .5 ? 1.7 : .9) && Math.abs(it.y - G.me.y - .4) < 1.2 && G.suit && PICK[it.kind]()) { G.taken[it.id] = G.t; emit("pick"); }
    }
  }

  /* ---- things to use */
  function usable() {
    if (G.phase !== "walk" || !G.suit) return null;
    const list = [{ id: "breaker", label: "throw the mains switch", at: W.breaker, on: !G.power }, { id: "lever", label: "start the hoist", at: W.lever, on: true },
      ...W.posts.map((p) => ({ id: p.kind, label: p.kind === "energy" ? "hold to charge the suit" : "hold for first aid", at: p, on: G.power && G.posts[p.kind] > 0 && (p.kind === "energy" ? G.energy : G.health) < 100 }))];
    const e = eye(), d = ray(); let best = null, score = .45;
    for (const o of list) { if (!o.on) continue; const l = dist(e, o.at); if (l > 2.1) continue; const cos = ((o.at.x - e.x) * d.x + (o.at.y - e.y) * d.y + (o.at.z - e.z) * d.z) / l; if (cos > score) { score = cos; best = o; } }
    return best;
  }
  function use(dt) {
    const o = usable(); if (!o) return;
    if (o.id === "breaker") { G.power = true; G.earth = 0; emit("power"); }
    else if (o.id === "lever") { G.phase = "leave"; G.ended = G.t; G.menu = null; say("out"); emit("hoist"); }
    else {
      const n = Math.min(12 * dt, G.posts[o.id]); G.posts[o.id] -= n; (o.id === "energy" ? setEnergy : setHealth)((o.id === "energy" ? G.energy : G.health) + n); emit("charge");
      if (G.posts[o.id] < .01) G.posts[o.id] = 0;
    }
  }

  /* ---- dangers and places */
  const jetOn = (i) => G.jets[i] < PLUG;
  function dangers(dt) {
    const me = G.me; G.tick -= dt; const beat = G.tick <= 0; if (beat) G.tick = .5;
    const p = W.pool, wading = me.x > p.x0 && me.x < p.x1 && me.z > p.z0 && me.z < p.z1 && me.y < W.WATER - .02;
    if (beat) {
      W.jets.forEach((j, i) => { const along = (me.z - j.z) * j.dir; if (jetOn(i) && Math.abs(me.x - j.x) < .75 && along > -.2 && along < j.len && me.y < 2) damage(10, "heat", j); });
      if (wading && !G.power && !G.earth) { damage(20, "shock", { x: W.cable.x, y: 0, z: W.cable.z }); emit("zap"); }
      const g = W.pit; if (me.x > g.x0 && me.x < g.x1 && me.z > g.z0 && me.z < g.z1 && me.y < W.GAS - .1) damage(6, "gas");
    }
    if (me.y < W.PIT && G.phase === "walk") { G.energy = 0; damage(200, "fall"); }
    G.wading = wading;
  }
  /* Where a new try starts: [id, test, x, y, z, yaw] */
  const SAVES = [
    ["suit", (m) => G.suit && m.x > 6 && m.x < 14, 10.1, 0, 7.4, 1.9], ["hot", (m) => m.x > 23 && m.x < 26, 24, 0, 8, Math.PI / 2], ["water", (m) => m.x > 42 && m.x < 44 && m.z < 13 && m.y > -.1, 42.8, 0, 8, Math.PI / 2],
    ["gas", (m) => m.x > 52 && m.z > 13.6 && m.z < 16 && m.y > -.1, 55, 0, 14.4, Math.PI], ["shaft", (m) => m.z > 37 && m.z < 41 && m.y > -.1, 55, 0, 38.4, Math.PI], ["stair", (m) => m.z > 56 && m.z < 57.6 && m.y > -.1, 55, 0, 56.6, Math.PI], ["exit", (m) => m.z > 65 && m.y < -5, 55, -8, 66, Math.PI],
  ];
  const HINTS = [["heat", (m) => m.x > 23 && m.x < 27 && m.z < 13], ["water", (m) => m.x > 42 && m.x < 44], ["gas", (m) => m.x > 52 && m.z > 13.6 && m.z < 16], ["shaft", (m) => m.z > 37 && m.z < 41], ["stair", (m) => m.z > 56 && m.z < 57.6]];
  function places() {
    const me = G.me;
    if (!G.suit && Math.hypot(me.x - W.suit.x, me.z - W.suit.z) < 1.6) { G.suit = true; G.suitAt = G.t; emit("suit"); }
    if (G.suit) for (const [id, at] of [["hello", 1], ["hello2", 6]]) if (G.t - G.suitAt > at) say(id);
    for (const [id, test] of HINTS) if (test(me)) say(id);
    const n = SAVES.findIndex(([id, test]) => test(me));
    if (n >= 0 && (!G.saved || G.saved.n < n)) G.saved = { n, health: Math.max(60, G.health), energy: G.energy };
  }
  function again() {
    if (G.phase !== "dead") return false;
    const s = G.saved || { n: 0, health: 100, energy: 0 }, [, , x, y, z, yaw] = SAVES[s.n];
    Object.assign(G.me, { x, y, z, yaw, pitch: 0, vy: 0, ground: true }); Object.assign(G, { phase: "walk", health: s.health, energy: s.energy, healthFade: FADE, energyFade: FADE, hurt: 0, tiles: [], earth: 0, reload: 0, said: null });
    G.voice.queue.fill(null); return true;                                   /* the queue is cleared at spawn (code) */
  }
  function skip() { if (G.phase !== "ride" || G.t >= RIDE - .1) return false; G.t = RIDE - .1; return true; }

  /* What to do now, in one line. */
  function goal() {
    const me = G.me, o = usable();
    if (G.phase === "ride") return "You are going down to Gallery 3. Drag to look around; Enter skips the ride.";
    if (G.phase === "dead") return "You did not make it. Press Enter to try again from the last safe place.";
    if (G.phase === "leave") return "Going up."; if (G.phase === "done") return "You are out. Press Enter to walk it again.";
    if (o) return `E: ${o.label}.`;
    if (G.menu) return G.menu.id ? `${TOOLS[G.menu.id].name}: click or X takes it. Same number, next tool. Esc closes.` : "Nothing in this column. Esc closes.";
    if (!G.suit) return "The works shook and the way up is gone. Walk with W A S D, drag to look, and find the suit room.";
    if (me.x < 13.4) return "Pick up what you need by walking over it, and leave by the steel door.";
    if (G.planks < PLUG) return !have("bar") ? "Planks close the passage. Take the pry bar from the crate." : G.hand === "bar" ? "Click or X: break the planks." : "Press 1 and click: the pry bar.";
    if (me.x < 41 && me.z < 13.4) {
      if (me.x < 23) return "Go on, into the hot gallery."; if (!have("foam")) return "Steam blocks the way. There is a foam gun on the bench at your right.";
      const j = W.jets.findIndex((_, i) => jetOn(i)); if (j < 0) return "The steam is stopped. Go on.";
      return G.hand !== "foam" ? "Press 3 and click: the foam gun." : `Aim at the brass mouth of the leak: ${PLUG - G.jets[j]} more to plug it.`;
    }
    if (me.x >= 41 && me.z < 13.4) {
      if (G.power) return "The mains are back. Use the wall posts if you need them, then take the door on the south side.";
      if (!have("rods")) return "The water is live. Take the earthing rods from the bench, or jump over the crates.";
      if (G.earth) return `The water is safe for ${Math.ceil(G.earth)} s. Cross, and throw the mains switch.`;
      return me.x > 54 ? "Throw the mains switch on the wall." : G.hand === "rods" ? "Throw a rod into the water, then cross. Or jump over the crates: Space." : "Press 5 and click: the earthing rods. Or jump over the crates: Space.";
    }
    if (me.z < 36) return me.y < -.6 ? "Bad air. Get up the steps." : "Gas lies below. Cross on the ducts; Space jumps the gaps.";
    if (me.z < 50 && G.bridge < 1) {
      if (!have("driver")) return "The bridge is up. Take the stud driver from the crate.";
      return G.latches.every(Boolean) ? "Here it comes." : G.hand !== "driver" ? "Press 3 until the stud driver is chosen, and click." : `Two latches glow on the far frame. Shoot ${G.latches.some(Boolean) ? "the other one" : "them"}.`;
    }
    if (me.z < 56) return "Cross the bridge and take the door under the sign."; if (me.z < 64) return "The stair has fallen. Go down from ledge to ledge.";
    return "Start the hoist with the lever in the cage.";
  }

  function step(dt, input = {}) {
    dt = Math.min(dt, .05); G.t += dt; const me = G.me;
    if (input.turn) me.yaw += input.turn; if (input.tilt) me.pitch = clamp(me.pitch + input.tilt, -1.45, 1.45);
    const down = (k, rate) => { if (G[k] > 0) G[k] = Math.max(0, G[k] - rate * dt); };
    down("healthFade", FADE_RATE); down("energyFade", FADE_RATE); down("ammoFade", FADE_RATE); down("wait", 1); down("swing", 3.2); down("shake", .8); down("hurt", 1.6); down("earth", 1);
    for (const k in G.pain) G.pain[k] = G.pain[k] > .4 ? G.pain[k] - 2 * dt : 0;                                 /* (code) */
    if (G.phase === "ride") {
      const bump = 1.6, t = G.t, was = G.cage;
      G.cage = t < FALL_AT ? 48 - (48 - bump) * t / FALL_AT : t < 22.2 ? bump : Math.max(0, bump - 10 * (t - 22.2) ** 2);
      if (t >= FALL_AT && t - dt < FALL_AT) { G.shake = 1; emit("quake"); } if (was > 0 && G.cage === 0) { G.shake = .8; emit("crash"); }
      me.y = G.cage; const s = Math.sin(me.yaw), c = Math.cos(me.yaw), f = input.ahead || 0, r = input.side || 0;
      me.x = clamp(me.x + (f * s + r * c) * 2 * dt, -1, 1); me.z = clamp(me.z + (r * s - f * c) * 2 * dt, -1, 1);
      if (t >= RIDE) { G.cage = 0; me.y = 0; G.phase = "walk"; emit("gate"); }
      return;
    }
    if (G.phase === "leave") { me.y += 3.2 * dt * Math.min(1, (G.t - G.ended) / 2); G.cage = me.y + 8; speak(); if (G.t - G.ended > 9) { G.phase = "done"; G.tally.time = G.ended - RIDE; emit("done"); } return; }
    if (G.phase !== "walk") return;
    move(dt, input); places(); pick(); if (input.use) use(dt);
    if (input.fire) fire(input.aim); throwing(dt); dangers(dt);
    if (G.reload) { G.reload = Math.max(0, G.reload - dt); if (!G.reload) { const own = G.tools[G.hand], n = Math.min(TOOLS[G.hand].clip - own.clip, own.spare); own.clip += n; own.spare -= n; G.ammoFade = 200; } }
    const near = (b) => me.x > b.x0 - 2 && me.x < b.x1 + 2 && me.z > b.z0 - 2 && me.z < b.z1 + 2;
    const slide = (k, b, may) => { const to = may && near(b) ? 1 : 0; if (to > G[k]) { if (!G[k]) emit("slide"); G[k] = Math.min(1, G[k] + dt * 1.4); } else if (to < G[k] && !touches(b, me.x, me.y, me.z)) G[k] = Math.max(0, G[k] - dt * 1.4); };
    slide("door", W.door, G.suit); slide("hatch", W.hatch, G.power);
    if (G.latches.every(Boolean) && G.bridge < 1) { if (!G.bridge) emit("bridge"); G.bridge = Math.min(1, G.bridge + dt * (.12 + G.bridge * .9)); if (G.bridge >= 1) { G.shake = .6; emit("crash"); } }
    const l = G.torch;                                                       /* a unit each 1.2 s, back in .2 s (code) */
    if (l.on) { l.charge = Math.max(0, l.charge - dt / DRAIN); if (!l.charge) l.on = false; } else l.charge = Math.min(100, l.charge + dt / CHARGE);
    G.history = G.history.filter((h) => h.until > G.t); G.tiles = G.tiles.filter((o) => !(G.t >= o.until && blink() * 256 < 40));
    speak();
  }
  const blink = () => Math.abs(Math.sin(G.t * 2));                           /* (code) */
  const torch = () => { if (G.suit && G.phase === "walk") { G.torch.on = !G.torch.on && G.torch.charge > 0; emit("torch"); } };

  window.RULES = { reset, step, damage, say, choose, cancel, take, fire, reload, torch, again, skip, goal, usable, jetOn, blink, column, ready, have, eye, ray, note, setHealth, setEnergy,
    get G() { return G; }, TOOLS, ORDER, SAY, SAVES, EYE, RIDE, LOW, WORST, lit, HISTORY };
})();
