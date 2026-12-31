"use strict";
/* What happens in the depot: health, charge, implants, bag, thaw, watch camera, doors, goals. No DOM here.
   [M] measured on the frames; [B] the game's own published code, by the dossier; the rest is ours. */
(() => {
  const W = typeof module !== "undefined" ? require("./world.js") : window.WORLD;
  const T = {
    message: 3,        /* s a message stays [B] */
    flash: .4,         /* white flash of the part that is hit [B] */
    thaw: 10,          /* s until the terminal opens [M] */
    line: 25,          /* s until the line is traced; the bar is this long [M] */
    traced: 3,         /* s of warning before being thrown out [B] */
    keypad: .6, splice: 5, walk: 3.1, turn: 1.9, reach: 2.3, sweep: 8, noticed: 1, spark: 1.6,
  };
  const PARTS = { head: "Head", torso: "Torso", rightArm: "Right Arm", leftArm: "Left Arm", rightLeg: "Right Leg", leftLeg: "Left Leg" };
  /* r = 633 (0.795 - p) fits the nine bars of the recording to within 2 %; what lies under 0.39 was not seen */
  const colour = (p) => `rgb(${Math.round(Math.max(0, Math.min(1, 2.48 * (.795 - p))) * 255)},${Math.round(Math.min(1, p / .38) * 255)},0)`;

  const KINDS = {      /* w, h in cells; belt name; second line */
    splicer: { w: 1, h: 1, name: "Splicer", belt: "SPLICER", unit: "Uses", text: "Bridges two wires of a keypad. Every lock takes two uses and five seconds of standing still.\n\nHold it, look at a keypad, and use the keypad." },
    ration: { w: 1, h: 1, name: "Oat Bar", belt: "OAT BAR", text: "Pressed oats and apricot. Mends the torso by 5." },
    prybar: { w: 2, h: 1, name: "Prybar", belt: "PRYBAR", text: "For lids and doors that have rusted shut.\n\nHold it, look at a jammed locker, and use the locker." },
    scope: { w: 1, h: 1, name: "Scope", belt: "SCOPE", text: "Brings far things three times nearer. Use it again to put it down." },
    mender: { w: 1, h: 1, name: "Mender", belt: "MENDER", unit: "Count", text: "A patch that knits skin and wire. Mends the part you choose by 30, on the Health screen, or the worst one when used from the belt." },
    cell: { w: 1, h: 1, name: "Cell", belt: "CELL", unit: "Count", text: "Gives the implants 25 of charge." },
    jack: { w: 4, h: 2, name: "Track Jack", belt: "TRK JACK", text: "Lifts one end of a tram. It takes a lot of room and there is nothing to lift tonight: it is worth leaving behind." },
  };
  const IMPLANTS = {   /* drain is charge a second */
    lamp: { name: "Lamp", slot: "default", key: "F2", drain: .25, text: "Lights what is near and in front of you.\n\nSTEP ONE: a short beam.\n\nSTEP TWO: the same beam for half the charge." },
    mica: { name: "Mica", slot: "torso", key: "F4", drain: .8, text: "Plates under the skin that turn sparks away.\n\nSTEP ONE: sparks hurt half as much.\n\nSTEP TWO: the same for half the charge." },
    hush: { name: "Hush", slot: "under", key: "F8", drain: .9, text: "Occupies place: Skin\n\nCools the skin to the temperature of the wall, so that a watch camera needs to be much nearer to notice you.\n\nSTEP ONE: a camera sees you at half its distance.\n\nSTEP TWO: the same for half the charge." },
    stride: { name: "Stride", slot: "legs", key: "F9", drain: .9, text: "Occupies place: Legs\n\nSprings along the shin that give back what each step loses.\n\nSTEP ONE: you walk half as fast again.\n\nSTEP TWO: the same for half the charge." },
  };
  const LOGINS = { desk: ["desk", "lantern"], panel: ["platform", "four-bells"], cash: ["118204", "7730"] };

  function create({ code = String(1000 + Math.floor(Math.random() * 9000)) } = {}) {
    const G = {
      T, code, time: 0, me: { x: 7, y: 1.65, z: 1.3, yaw: 0, pitch: 0 }, input: { ahead: 0, side: 0, turn: 0, look: 0 },
      health: Object.fromEntries(Object.keys(PARTS).map((k) => [k, 100])), hit: {}, energy: 85, hurts: 0,
      implants: { lamp: { on: false, step: 1 }, mica: { on: false, step: 1 } }, capsule: false, tuner: 0,
      bag: [], belt: Array(10).fill(null), held: null, tokens: 40, bank: 375, passes: [],
      messages: [], log: [], notes: [], goals: [{ id: "code", text: "Find the code of the strongroom. The night clerk keeps a slate in the office, through the door on the east side of the hall." }, { id: "key", text: "Take the route key out of the strongroom." }, { id: "eye", side: true, text: "Get past the watch camera without a scratch." }],
      gone: new Set(), read: null, term: null, thaw: null, pad: null, splice: 0, zoom: false, paused: false, done: false, call: null,
      camera: { on: true, yaw: Math.PI, swing: 0, notice: 0, hot: false, spark: 0, arc: true }, door: { open: false, t: 0 }, events: [],
    };
    let serial = 0;
    const emit = (name, data) => G.events.push([name, data]);
    const say = (text) => { G.messages.push({ text, t: T.message, n: ++serial }); if (G.messages.length > 4) G.messages.shift(); G.log.push(text); emit("message", text); };
    const goal = (id) => { const g = G.goals.find((q) => q.id === id); if (g && !g.done && !g.failed) { g.done = true; say("Goal accomplished"); } };

    /* ---- the bag: 5 by 6 cells ---- */
    const covers = (it, x, y) => x >= it.x && x < it.x + KINDS[it.kind].w && y >= it.y && y < it.y + KINDS[it.kind].h;
    const fits = (kind, x, y, but = null) => {
      const { w, h } = KINDS[kind]; if (x < 0 || y < 0 || x + w > 5 || y + h > 6) return false;
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (G.bag.some((o) => o !== but && covers(o, i, j))) return false;
      return true;
    };
    const has = (kind) => G.bag.find((it) => it.kind === kind) || null;
    function give(kind, count = 1, quiet = false) {
      const old = has(kind); if (old && KINDS[kind].unit) { old.count += count; if (!quiet) say(`Found: ${KINDS[kind].name}`); return old; }
      for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) if (fits(kind, x, y)) {
        const it = { id: ++serial, kind, x, y, count }; G.bag.push(it);
        const free = G.belt.findIndex((b, i) => i && !b); if (free > 0) G.belt[free] = it.id;
        if (!quiet) say(`Found: ${KINDS[kind].name}`); return it;
      }
      say(`No room for the ${KINDS[kind].name}`); return null;
    }
    const item = (id) => G.bag.find((it) => it.id === id) || null;
    function take(it, n = 1) { it.count -= n; if (it.count <= 0) { G.bag.splice(G.bag.indexOf(it), 1); G.belt = G.belt.map((b) => (b === it.id ? null : b)); if (G.held === it.id) G.held = null; } }
    function move(id, x, y) { const it = item(id); if (!it || !fits(it.kind, x, y, it)) return false; it.x = x; it.y = y; return true; }
    function drop(id) { const it = item(id); if (!it) return; const name = KINDS[it.kind].name; if (it.kind === "scope") G.zoom = false; take(it, it.count); say(`Left behind: ${name}`); }
    function onBelt(id, place) { if (place < 1 || place > 9 || !item(id)) return false; G.belt = G.belt.map((b) => (b === id ? null : b)); G.belt[place] = id; return true; }
    [["splicer", 2, 0, 0], ["ration", 1, 1, 0], ["prybar", 1, 2, 0], ["scope", 1, 4, 0], ["mender", 1, 0, 1], ["jack", 1, 1, 1], ["cell", 1, 0, 2]].forEach(([k, n, x, y]) => { const it = give(k, n, true); it.x = x; it.y = y; });
    { const at = (k) => has(k).id; G.belt = [null, at("prybar"), at("scope"), at("mender"), at("cell"), at("splicer"), at("ration"), at("jack"), null, null]; }

    /* ---- body ---- */
    const worst = () => Object.keys(PARTS).reduce((a, b) => (G.health[b] < G.health[a] ? b : a));
    function heal(part, by = 30) { if (!PARTS[part] || G.health[part] >= 100) return false; G.health[part] = Math.min(100, G.health[part] + by); emit("heal"); return true; }
    function mend(part) { const m = has("mender"); if (!m || !PARTS[part] || G.health[part] >= 100) return false; take(m); heal(part); return true; }
    function mendAll() { let n = 0; while (has("mender") && G.health[worst()] < 100) { mend(worst()); n++; } return n; }
    const order = ["torso", "leftArm", "rightLeg", "torso", "rightArm", "leftLeg", "head"];
    function hurt(amount, part = order[G.hurts % order.length]) {
      if (G.implants.mica?.on) amount = Math.round(amount / 2);
      G.hurts++; G.health[part] = Math.max(0, G.health[part] - amount); G.hit[part] = T.flash; emit("hurt", part);
      const eye = G.goals.find((g) => g.id === "eye"); if (!eye.done && !eye.failed) eye.failed = true;
      if (G.health.torso <= 0 || G.health.head <= 0) wake();
    }
    function wake() {
      close(); for (const k in G.health) G.health[k] = Math.max(G.health[k], 60);
      Object.assign(G.me, { x: 7, z: 1.3, yaw: 0, pitch: 0 }); Object.assign(G.camera, { notice: 0, hot: false, spark: 0 }); G.zoom = false; G.splice = 0;
      say("You wake up by the south wall. Somebody has patched you."); emit("wake");
    }

    /* ---- implants ---- */
    function toggle(id) {
      const a = G.implants[id]; if (!a) return false;
      if (!a.on && G.energy <= 0) { say("No charge left"); return false; }
      a.on = !a.on; say(`${IMPLANTS[id].name} ${a.on ? "on" : "off"}`); emit("implant", a.on); return true;
    }
    function install(id) { if (!G.capsule || G.implants[id] || !["hush", "stride"].includes(id)) return false; G.capsule = false; G.implants[id] = { on: false, step: 1 }; say(`${IMPLANTS[id].name} fitted. Its key is ${IMPLANTS[id].key}`); return true; }
    function upgrade(id) { const a = G.implants[id]; if (!a || !G.tuner || a.step > 1) return false; G.tuner--; a.step = 2; say(`${IMPLANTS[id].name} is now step two`); return true; }
    function charge() { const c = has("cell"); if (!c || G.energy >= 100) return false; take(c); G.energy = Math.min(100, G.energy + 25); emit("heal"); return true; }

    /* ---- items in use ---- */
    function use(id) {
      const it = item(id); if (!it) return false;
      if (it.kind === "mender") { if (!mend(worst())) { say("Nothing to mend"); return false; } say("Mended"); return true; }
      if (it.kind === "cell") { if (!charge()) { say("Already full"); return false; } say(`Charge ${Math.round(G.energy)} %`); return true; }
      if (it.kind === "ration") { heal("torso", 5); take(it); say("Crumbs"); return true; }
      if (it.kind === "scope") { G.zoom = !G.zoom; G.held = G.zoom ? it.id : null; return true; }
      equip(id); return true;
    }
    function equip(id) { const it = item(id); if (!it) return; G.held = G.held === id ? null : id; G.zoom = false; if (G.held) say(`In hand: ${KINDS[it.kind].name}`); }
    function pick(place) {           /* a number of the belt */
      if (place === 0) { say(G.passes.length ? `Passes: ${G.passes.join(", ")}` : "The pass ring is empty"); return; }
      const it = item(G.belt[place]); if (!it) return;
      if (["mender", "cell", "ration", "scope"].includes(it.kind)) use(it.id); else equip(it.id);
    }

    /* ---- things in the place ---- */
    const thing = (id) => W.THINGS.find((t) => t.id === id);
    const middle = (t) => [(t.box[0] + t.box[3]) / 2, (t.box[1] + t.box[4]) / 2, (t.box[2] + t.box[5]) / 2];
    const away = (t) => { const [x, , z] = middle(t); return Math.hypot(x - G.me.x, z - G.me.z); };
    const off = (t) => { const [x, , z] = middle(t); let a = Math.atan2(x - G.me.x, z - G.me.z) - G.me.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a); };
    const usable = (t) => !G.gone.has(t.id) && !(t.id === "door" && G.door.open) && !(t.id === "locker" && G.gone.has("locker"));
    const seen = (t) => { const [x, y, z] = middle(t), d = Math.hypot(x - G.me.x, z - G.me.z) || 1, k = Math.max(0, d - .5) / d; return W.clear(G.me.x, G.me.y, G.me.z, G.me.x + (x - G.me.x) * k, G.me.y + (y - G.me.y) * k, G.me.z + (z - G.me.z) * k, G.door.open); };
    function looked() {              /* what the white corners hold now */
      let best = null, least = .5;
      for (const t of W.THINGS) { if (!usable(t)) continue; const d = away(t); if (d > T.reach) continue; const a = off(t) + d * .05; if (a < least && seen(t)) { least = a; best = t; } }
      return best;
    }
    function act(t = looked()) {
      if (!t || !usable(t) || away(t) > T.reach + .2) return false;
      const held = item(G.held)?.kind, id = t.id;
      if (id === "slate" || id === "paper" || id === "book") {
        if (G.read === id) { G.read = null; return true; }
        G.read = id; emit("open"); if (id !== "paper" && !G.notes.some((n) => n.id === id)) { G.notes.push({ id }); say("Copied to your notes"); }
        if (id === "slate") goal("code"); return true;
      }
      G.read = null;
      if (id === "capsule") { G.capsule = true; G.gone.add(id); say("Found: Implant Capsule. Open Implants to fit it"); }
      else if (id === "cell" || id === "mender") { if (give(id)) G.gone.add(id); }
      else if (id === "locker") { if (held !== "prybar") say("Jammed. A prybar would do it"); else { G.gone.add(id); G.tuner++; say("The door gives"); say("Found: Tuner"); give("mender"); G.tokens += 25; say("Found: 25 tokens"); } }
      else if (id === "door") say(G.door.open ? "Open" : "Locked. The keypad is on the right");
      else if (id === "keypad") { if (G.door.open) say("Already open"); else if (held === "splicer" && item(G.held).count >= 2) { if (!G.splice) { G.splice = T.splice; say("Splicing. Stay where you are"); } } else { G.pad = { typed: "", result: null, t: 0 }; emit("open"); } }
      else if (id === "key") { G.gone.add(id); G.passes.push("Route key"); say("Found: Route Key"); G.goals.find((g) => g.id === "key").done = true; const eye = G.goals.find((g) => g.id === "eye"); if (!eye.failed) eye.done = true; G.done = true; emit("done"); }
      else openTerminal(id);
      return true;
    }

    /* ---- terminals and the thaw ---- */
    function openTerminal(id) { G.term = { id, screen: id === "kiosk" ? "news" : "login", status: "", chosen: 0 }; G.thaw = id === "kiosk" ? null : { phase: "ready", t: 0 }; G.zoom = false; emit("open"); }
    function login(user, pass) {
      const t = G.term; if (!t || t.screen !== "login") return false;
      const [u, p] = LOGINS[t.id]; if (user.trim().toLowerCase() !== u || pass.trim().toLowerCase() !== p) { t.status = "NOT KNOWN HERE. TRY AGAIN"; emit("wrong"); return false; }
      t.status = ""; t.user = u; t.screen = t.id; G.thaw = null; emit("right"); return true;
    }
    function startThaw() { if (G.thaw?.phase !== "ready") return false; G.thaw.phase = "run"; emit("thaw"); return true; }
    function close() { G.term = null; G.thaw = null; G.pad = null; G.read = null; }
    function sleepCamera(on = !G.camera.on) { G.camera.on = on; G.camera.notice = 0; G.camera.hot = false; emit("switch"); }
    function leave() { const slept = G.term?.id === "panel" && !G.camera.on; close(); if (slept) say("Watch camera asleep"); }
    function withdraw(n) { if (!(n > 0) || n > G.bank || n % 1) return false; G.bank -= n; G.tokens += n; emit("right"); return true; }
    function press(k) {
      const p = G.pad; if (!p || p.result) return; emit("tone", k);
      if (k === "*") { p.typed = ""; return; }
      if (k !== "#") p.typed += k; if (p.typed.length >= 4 || k === "#") { p.result = p.typed === G.code ? "OPEN" : "WRONG"; p.t = T.keypad * (p.result === "OPEN" ? 1.6 : 1.4); emit(p.result === "OPEN" ? "right" : "wrong"); }
    }
    function openDoor() { G.door.open = true; G.pad = null; say("The strongroom is open"); emit("door"); }

    /* ---- time ---- */
    function step(dt) {
      if (G.thaw) {                  /* the line runs on while the terminal is in use */
        const h = G.thaw; if (h.phase !== "ready") h.t += dt;
        if (h.phase === "run" && h.t >= T.thaw) { h.phase = "in"; G.term.status = ""; G.term.screen = G.term.id; emit("right"); }
        if (h.phase === "in" && h.t >= T.line) { h.phase = "traced"; emit("wrong"); }
        if (h.phase === "traced" && h.t >= T.line + T.traced) { close(); hurt(12, "rightArm"); say("The terminal throws you out and stings your hand"); }
      }
      if (G.paused || G.term) return;
      G.time += dt;
      for (const m of G.messages) m.t -= dt; G.messages = G.messages.filter((m) => m.t > 0);
      for (const k in G.hit) if ((G.hit[k] -= dt) <= 0) delete G.hit[k];
      for (const [k, a] of Object.entries(G.implants)) if (a.on) { G.energy = Math.max(0, G.energy - IMPLANTS[k].drain * dt / a.step); if (!G.energy) { a.on = false; say("No charge left"); } }
      const { me, input: i } = G;
      if (!G.pad) {
        me.yaw += i.turn * T.turn * dt * (G.zoom ? .4 : 1); me.pitch = Math.max(-1, Math.min(1, me.pitch + i.look * 1.2 * dt));
        const n = Math.hypot(i.ahead, i.side);
        if (n) {
          const v = T.walk * (G.implants.stride?.on ? 1.5 : 1) * (G.health.leftLeg < 30 || G.health.rightLeg < 30 ? .6 : 1) * dt / Math.max(1, n), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
          const dx = (s * i.ahead + c * i.side) * v, dz = (c * i.ahead - s * i.side) * v, open = G.door.t > .9;
          if (W.free(me.x + dx, me.z, open)) me.x += dx; if (W.free(me.x, me.z + dz, open)) me.z += dz;
        }
      }
      if (G.read) { const t = thing(G.read); if (away(t) > T.reach + .3 || off(t) > .9) G.read = null; }
      if (G.pad) { const p = G.pad; if (p.result && (p.t -= dt) <= 0) { if (p.result === "OPEN") openDoor(); else { p.result = null; p.typed = ""; } } }
      if (G.splice) {
        if (away(thing("keypad")) > T.reach + .3) { G.splice = 0; say("Too far. The splice came loose"); }
        else if ((G.splice -= dt) <= 0) { G.splice = 0; const s = has("splicer"); if (s) take(s, 2); openDoor(); }
      }
      if (G.door.open && G.door.t < 1) G.door.t = Math.min(1, G.door.t + dt / 1.1);
      watch(dt);
    }
    function watch(dt) {
      const c = G.camera; if (!c.on) { c.notice = 0; c.hot = false; return; }
      c.swing += dt; c.yaw = Math.PI + Math.sin(c.swing * 2 * Math.PI / T.sweep) * .6;
      const dx = G.me.x - W.CAMERA.x, dz = G.me.z - W.CAMERA.z, d = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - c.yaw; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const sees = d < (G.implants.hush?.on ? 3 : 6.4) && (a < .55 || d < 1.6) && G.me.z > 11.2 && W.clear(W.CAMERA.x, W.CAMERA.y, W.CAMERA.z - .3, G.me.x, G.me.y, G.me.z);
      const was = c.hot; c.notice = Math.max(0, Math.min(1, c.notice + (sees ? dt / T.noticed : -dt / 2))); c.hot = c.notice >= 1 || (c.hot && c.notice > .2);
      if (c.hot && !was) { say("The watch camera has seen you"); c.spark = .5; emit("alarm"); }
      if (c.hot && (c.spark -= dt) <= 0) { c.spark = T.spark; if (sees && c.arc) { hurt(14); say("Spark"); } }
    }
    return Object.assign(G, { step, looked, act, say, give, has, item, move, drop, onBelt, equip, use, pick, mend, mendAll, hurt, toggle, install, upgrade, charge, openTerminal, login, startThaw, close, leave, sleepCamera, withdraw, press, fits, thing, away, off, middle, seen });
  }
  const api = { create, T, PARTS, KINDS, IMPLANTS, LOGINS, colour };
  if (typeof module !== "undefined") module.exports = api; else window.RULES = api;
})();
