"use strict";
/* GRAPNEL, the wreck: rooms, doors, drones, what lives there, and the orders.
   No screen here: app.js draws it, test.js plays it.

   Lengths are in units of half a door. In the reference frame a door is 43 px
   wide at 1600 px, rooms are whole numbers of half doors, and two rooms are one
   door apart. Every plan here is our own.

   The syntax follows the manual of the game: verb, drones, targets; r rooms,
   d doors, a airlocks; ";" between orders; "name=orders" for an alias; a door
   or an airlock alone opens or closes it. Words and answers are ours. Speeds,
   bites and waits are provisional: no source gives them. */
const WRECK = (() => {
  const UPGRADES = {
    gather: { name: "Gather", tip: "picks up fuel, scrap and cells" },
    generator: { name: "Generator", tip: "powers doors from a wall socket" },
    motion: { name: "Motion", uses: 12, tip: "hears what moves next door" },
    lure: { name: "Lure", uses: 3, tip: "leaves a noise that calls them" },
    plate: { name: "Plate", tip: "a bite takes half" },
    rotor: { name: "Rotor", tip: "moves a third faster" },
  };
  const SPEED = 4.4, CRAWL = 2.4, BITE = 14, NEED = 3;

  /* ---------- numbers from a seed ---------- */
  function dice(seed) {
    let a = seed >>> 0;
    const roll = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    roll.int = (from, to) => from + Math.floor(roll() * (to - from + 1));
    roll.pick = (list) => list[Math.floor(roll() * list.length)];
    return roll;
  }

  /* ---------- plans ---------- */
  const room = (n, x, y, w, h, more = {}) => ({ id: "r" + n, n, x, y, w, h, grid: 0, items: [], ...more });
  const door = (id, x, y, up, a, b, more = {}) => ({ id, x, y, up, a, b, open: false, air: !b, dock: false, strain: 0, stuck: false, ...more });
  const thing = (kind, x, y) => ({ kind, x, y });

  /* The first one is made by hand: each door teaches one order. */
  function firstShip() {
    const rooms = [
      room(1, 24, 31, 7, 5, { home: true }),
      room(2, 10, 31, 12, 4, { socket: { x: 12.4, y: 33 }, items: [thing("scrap", 18.6, 34)] }),
      room(3, 14, 23, 8, 6, { items: [thing("scrap", 15.4, 24.4), thing("scrap", 20.6, 27.6)] }),
      room(4, 4, 22, 8, 6, { items: [thing("fuel", 5.4, 26.6), thing("scrap", 9.6, 23.2)] }),
      room(5, 11, 17, 12, 4, { items: [thing("scrap", 14.4, 18.2)] }),
      room(6, 10, 8, 7, 7, { items: [thing("scrap", 11.3, 9.6), thing("fuel", 15.6, 9.4), thing("scrap", 15.4, 13.4)] }),
      room(7, 19, 8, 6, 7, { items: [thing("fuel", 23.6, 9.4), thing("scrap", 20.4, 13.6)] }),
      room(8, 13, 2, 12, 4, { items: [thing("fuel", 14.4, 4.6), thing("scrap", 18.4, 3.1)] }),
      room(9, 2, 15, 7, 5, { grid: 1, socket: { x: 7.6, y: 16.4 }, items: [thing("scrap", 3.4, 18.6)] }),
      room(10, 2, 7, 6, 6, { grid: 1, items: [thing("cell", 6.4, 8.6), thing("scrap", 3.4, 8.4), thing("scrap", 3.2, 11.6)] }),
    ];
    const doors = [
      door("a1", 22, 32, false, "r2", "r1", { air: true, dock: true }),
      door("d1", 18, 29, true, "r3", "r2"), door("d2", 12, 25, false, "r4", "r3"), door("d3", 17, 21, true, "r5", "r3"),
      door("d4", 12, 15, true, "r6", "r5"), door("d5", 20, 15, true, "r7", "r5"), door("d6", 17, 10, false, "r6", "r7"),
      door("d7", 21, 6, true, "r8", "r7"), door("d8", 6, 20, true, "r9", "r4"), door("d9", 4, 13, true, "r10", "r9"),
      door("a2", 11, 6, true, "r6", null), door("a3", 25, 3, false, "r8", null),
    ];
    return { name: "Tansy May", kind: "Lighter", age: 88, seed: 1, level: 1, first: true, need: NEED, rooms, doors, lodgers: ["r5"] };
  }

  const FIRST = ["Patient", "Second", "Idle", "Copper", "Late", "Salted", "Quiet", "Borrowed", "Northern", "Plain"];
  const LAST = ["Margaret", "Harvest", "Lantern", "Otter", "Ferry", "Apron", "Nephew", "Kettle", "Meridian", "Orchard"];
  const KINDS = ["Lighter", "Collier", "Tender", "Reefer", "Trawler"];
  const over = (a, b, gap) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
  const asBox = (d) => ({ x: d.x, y: d.y, w: 2, h: 2 });

  /* The others grow from the airlock, room by room. */
  function anyShip(seed, level = 2) {
    const roll = dice(seed * 7919 + level), want = Math.min(8 + level, 13);
    const face = { name: `${roll.pick(FIRST)} ${roll.pick(LAST)}`, kind: roll.pick(KINDS), age: roll.int(40, 260) };
    for (;;) {
      const rooms = [room(1, 0, 0, 7, 5, { home: true })], doors = [], tree = new Map(), hull = { x: -1, y: -4, w: 20, h: 13 };
      const w2 = roll.int(8, 12), h2 = roll.int(4, 6);
      rooms.push(room(2, -2 - w2, roll.int(3 - h2, 1), w2, h2));
      doors.push(door("a1", -2, 1, false, "r2", "r1", { air: true, dock: true }));
      const fits = (box, but = []) => box.x >= -30 && box.y >= -26 && box.y + box.h <= 12 && !over(box, hull, 0)
        && rooms.every((r) => but.includes(r) || !over(box, r, 1)) && doors.every((d) => !over(box, asBox(d), 0));
      for (let tries = 0; tries < 900 && rooms.length < want; tries++) {
        const from = roll.pick(rooms.slice(1)), up = roll() < .5, sign = roll() < .5 ? -1 : 1;
        const w = roll.int(4, 12), h = w > 9 ? roll.int(4, 5) : roll.int(4, 8);
        let d, r;
        if (up) {
          const dx = roll.int(from.x, from.x + from.w - 2), x = roll.int(dx + 2 - w, dx);
          d = { x: dx, y: sign < 0 ? from.y - 2 : from.y + from.h }; r = { x, y: sign < 0 ? d.y - h : d.y + 2, w, h };
        } else {
          const dy = roll.int(from.y, from.y + from.h - 2), y = roll.int(dy + 2 - h, dy);
          d = { x: sign < 0 ? from.x - 2 : from.x + from.w, y: dy }; r = { x: sign < 0 ? d.x - w : d.x + 2, y, w, h };
        }
        if (!fits(r) || rooms.some((q) => q !== from && over(asBox(d), q, 0)) || doors.some((q) => over(asBox(d), asBox(q), 0)) || over(asBox(d), hull, 0)) continue;
        const made = room(rooms.length + 1, r.x, r.y, w, h);
        rooms.push(made); tree.set(made.id, from.id);
        doors.push(door("d" + doors.length, d.x, d.y, up, from.id, made.id));
      }
      if (rooms.length < want) continue;
      /* a second way round, where two rooms happen to be one door apart */
      for (const a of rooms.slice(1)) for (const b of rooms.slice(1)) {
        const up = b.y === a.y + a.h + 2, side = b.x === a.x + a.w + 2;
        if (!(up || side) || doors.some((d) => (d.a === a.id && d.b === b.id) || (d.a === b.id && d.b === a.id))) continue;
        const from = up ? Math.max(a.x, b.x) : Math.max(a.y, b.y), to = up ? Math.min(a.x + a.w, b.x + b.w) : Math.min(a.y + a.h, b.y + b.h);
        if (to - from < 2 || roll() < .4) continue;
        const at = roll.int(from, to - 2), box = up ? { x: at, y: a.y + a.h, w: 2, h: 2 } : { x: a.x + a.w, y: at, w: 2, h: 2 };
        if (doors.some((d) => over(asBox(d), box, 0)) || rooms.some((r) => over(box, r, 0))) continue;
        doors.push(door("d" + doors.length, box.x, box.y, up, a.id, b.id));
      }
      /* one or two airlocks to space */
      for (let i = 0, n = 2; i < 60 && n < 4; i++) {
        const r = roll.pick(rooms.slice(2)), up = roll() < .5, sign = roll() < .5 ? -1 : 1;
        const box = up ? { x: roll.int(r.x, r.x + r.w - 2), y: sign < 0 ? r.y - 2 : r.y + r.h, w: 2, h: 2 } : { x: sign < 0 ? r.x - 2 : r.x + r.w, y: roll.int(r.y, r.y + r.h - 2), w: 2, h: 2 };
        if (over(box, hull, 0) || rooms.some((q) => q !== r && over(box, q, 0)) || doors.some((d) => over(asBox(d), box, 0))) continue;
        doors.push(door("a" + n++, box.x, box.y, up, r.id, null));
      }
      const depth = new Map([["r2", 0]]);
      for (const r of rooms.slice(2)) depth.set(r.id, depth.get(tree.get(r.id)) + 1);
      const under = (id, root) => { for (let k = id; k; k = tree.get(k)) if (k === root) return true; return false; };
      const spot = (r) => ({ x: r.x + 1 + roll() * (r.w - 2), y: r.y + 1 + roll() * (r.h - 2) });
      const set = (r, kind) => { for (let i = 0; i < 30; i++) { const p = spot(r); if (i === 29 || r.items.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 1.6)) { r.items.push(thing(kind, p.x, p.y)); return; } } };
      rooms[1].socket = { x: rooms[1].x + 1.6, y: rooms[1].y + rooms[1].h / 2 };
      /* a wing with its own socket, just inside its first room */
      const wings = rooms.slice(2).filter((r) => { const size = rooms.filter((q) => under(q.id, r.id)).length; return size >= 2 && size <= want / 2; });
      if (wings.length) { const w = roll.pick(wings); for (const r of rooms) if (under(r.id, w.id)) r.grid = 1; w.socket = spot(w); }
      const far = rooms.slice(2).filter((r) => depth.get(r.id) >= 2), homes = [];
      if (far.length < 3) continue;
      while (homes.length < (level >= 6 ? 3 : level >= 3 ? 2 : 1)) { const r = roll.pick(far); if (!homes.includes(r.id)) homes.push(r.id); }
      const free = rooms.slice(2).filter((r) => !homes.includes(r.id));
      if (free.length < NEED) continue;
      for (let i = 0; i < NEED + 2; i++) set(free[(i * 2 + (seed % 5)) % free.length], "fuel");
      for (const r of rooms.slice(1)) for (let i = roll.int(0, 2); i > 0; i--) set(r, "scrap");
      set(roll.pick(far), "cell");
      /* some doors were left open, never those of a room where something lives */
      for (const d of doors) if (!d.air && !homes.includes(d.a) && !homes.includes(d.b)) d.open = roll() < .25;
      const x0 = Math.min(...rooms.map((r) => r.x)), y0 = Math.min(...rooms.map((r) => r.y));
      for (const o of [...rooms, ...doors]) { o.x -= x0 - 2; o.y -= y0 - 2; }
      for (const r of rooms) for (const o of [...r.items, ...(r.socket ? [r.socket] : [])]) { o.x -= x0 - 2; o.y -= y0 - 2; }
      return { ...face, seed, level, first: false, need: NEED, rooms, doors, lodgers: homes };
    }
  }

  /* ---------- the four ---------- */
  const slot = (id) => (id ? { id, left: UPGRADES[id].uses } : null);
  const crew = () => [["Petrel", 100, "gather"], ["Heron", 120, "generator"], ["Dunlin", 80, "motion"], ["Knot", 90, "lure", "gather"]]
    .map(([name, max, ...up], i) => ({ n: i + 1, name, max, hp: max, slots: [slot(up[0]), slot(up[1]), null] }));
  const has = (d, id) => d.slots.find((s) => s && s.id === id);

  /* ---------- the orders ---------- */
  const ORDERS = {
    navigate: ["navigate 1 2 r3", "sends drones to a room, door or drone"],
    open: ["open d1 d2 · open r4", "opens doors, or all those of a room"],
    close: ["close d1 · close all", "closes them"],
    gather: ["gather · gather 1", "picks up what lies in the room"],
    generator: ["generator · generator off", "power from the socket of the room"],
    motion: ["motion", "hears the rooms next door"],
    lure: ["lure", "leaves a noise that calls them"],
    status: ["status", "the wreck, and what you have"],
    info: ["info r3 · info 1", "what is in a room, or in a drone"],
    flag: ["flag r5 · flag clear", "marks rooms on the plan"],
    degauss: ["degauss", "cleans the picture of a drone"],
    view: ["view", "plan or drone (also Space)"],
    alias: ["alias in=d3; navigate 1 r5", "one word for a whole line"],
    swap: ["swap", "changes upgrades, with all drones home"],
    time: ["time", "how long you have been here"],
    clear: ["clear", "empties the console"],
    help: ["help navigate", "this list, or one order"],
    exit: ["exit", "leaves the wreck"],
  };
  const plural = (n, word) => `${n} ${word}${n === 1 || word === "scrap" || word === "fuel" ? "" : "s"}`;
  const list = (load) => ["fuel", "scrap", "cell"].filter((k) => load[k]).map((k) => plural(load[k], k)).join(", ");

  /* ---------- one visit ---------- */
  function board(ship, drones, { say = () => {}, fx = () => {}, aliases = {} } = {}) {
    const roll = dice(ship.seed + 99);
    const byId = new Map([...ship.rooms, ...ship.doors].map((o) => [o.id, o]));
    const homeRoom = ship.rooms.find((r) => r.home), dock = ship.doors.find((d) => d.dock);
    const M = {
      ship, drones, aliases, t: 0, rev: 0, active: 1, on: new Set(), seen: new Set(["r1"]), flags: new Set(), air: new Set(), lure: null, over: null,
      lodgers: ship.lodgers.map((id, i) => { const r = byId.get(id); return { i, room: id, x: r.x + r.w * .62, y: r.y + r.h * .5, dir: 0, tasks: [], wait: 4, from: null, cool: 0, out: 0 }; }),
      warned: "", used: new Set(),
    };
    drones.forEach((d) => Object.assign(d, { room: "r1", ...rest(homeRoom, d.n), dir: Math.PI, tasks: [], load: { fuel: 0, scrap: 0, cell: 0 }, plug: null, listen: null, q: 1, dead: d.hp <= 0 ? 0 : null }));

    const change = () => { M.rev++; };
    const alive = () => drones.filter((d) => d.dead === null);
    const doorsOf = (id) => ship.doors.filter((d) => d.a === id || d.b === id);
    const beyond = (d, id) => (d.a === id ? d.b : d.a);
    const lit = (r) => r.home || M.on.has(r.grid);
    const powered = (d) => d.dock || [d.a, d.b].some((id) => id && lit(byId.get(id)));
    const names = (ds) => ds.map((d) => d.name).join(", ").replace(/, ([^,]*)$/, " and $1");

    /* rooms from one to another: the doors on the way, or null */
    function way(from, to, pass) {
      const back = new Map([[from, null]]), queue = [from];
      while (queue.length) {
        const at = queue.shift();
        if (at === to) { const path = []; for (let k = at; back.get(k); k = back.get(k).room) path.unshift(back.get(k).door); return path; }
        for (const d of doorsOf(at)) { const next = beyond(d, at); if (next && !back.has(next) && pass(d)) { back.set(next, { room: at, door: d }); queue.push(next); } }
      }
      return null;
    }
    const inside = (r, x, y, m = .75) => ({ x: Math.min(Math.max(x, r.x + m), r.x + r.w - m), y: Math.min(Math.max(y, r.y + m), r.y + r.h - m) });
    function legs(from, path) {
      const out = [];
      for (const d of path) {
        const next = beyond(d, from), cx = d.x + 1, cy = d.y + 1;
        out.push({ ...inside(byId.get(from), cx, cy) }, { x: cx, y: cy, door: d, next }, { ...inside(byId.get(next), cx, cy) });
        from = next;
      }
      return out;
    }

    /* ----- doors ----- */
    function exposed() {
      const out = new Set(), queue = ship.doors.filter((d) => d.air && !d.dock && d.open).map((d) => d.a);
      while (queue.length) { const at = queue.pop(); if (out.has(at)) continue; out.add(at); for (const d of doorsOf(at)) if (d.open && d.b) queue.push(beyond(d, at)); }
      return out;
    }
    const inTheWay = (d) => [...alive(), ...M.lodgers].find((b) => Math.abs(b.x - d.x - 1) < 1.35 && Math.abs(b.y - d.y - 1) < 1.35 && !(d.up ? Math.abs(b.y - d.y - 1) > 1.2 : Math.abs(b.x - d.x - 1) > 1.2));
    function setDoor(d, open, line = "") {
      if (d.open === open) return true;
      if (d.stuck) { say("warn", `${d.id} is broken. It stays open.`); return false; }
      if (!powered(d)) { say("warn", `${d.id} is dead: no power on either side`); fx("no"); return false; }
      if (!open) {
        const body = inTheWay(d);
        if (body) { say("warn", `${d.id} will not close: ${body.name || "something"} is in the way`); fx("no"); return false; }
      } else {
        d.open = true; const reach = exposed(); d.open = false;
        if (reach.has("r1")) { say("warn", `${d.id} stays shut: it would empty our own hold.`, "Close a1, or a door before it."); fx("no"); return false; }
        if (d.air && !d.dock && M.warned !== d.id) { M.warned = d.id; say("warn", `${d.id} opens on nothing: what is loose goes out`, "Give the order again to do it."); return false; }
      }
      d.open = open; d.strain = 0; M.warned = line; fx("door", d); change();
      M.air = exposed();
      if (d.air && !d.dock) say(open ? "warn" : "say", open ? `${[...M.air].join(" ")} open to space` : `${d.id} shut`);
      return true;
    }

    /* ----- drones ----- */
    function rest(r, n) { const fx_ = [.24, .5, .74, .4][n - 1], fy = [.32, .7, .36, .5][n - 1]; return { x: r.x + r.w * fx_, y: r.y + r.h * fy }; }
    function unplug(d) {
      if (d.listen) { d.listen = null; change(); }
      if (d.plug === null) return;
      const grid = d.plug; d.plug = null;
      if (!drones.some((o) => o.plug === grid)) M.on.delete(grid);
      say("warn", `${d.name} has left the socket: the power is off`); fx("off"); change();
    }
    function send(d, target) {
      const doorway = target.up !== undefined, to = doorway ? (way(d.room, target.a, (q) => q.open) ? target.a : target.b || target.a) : target.id;
      const path = way(d.room, to, (q) => q.open);
      if (!path) {
        const shut = way(d.room, to, () => true)?.find((q) => !q.open);
        say("warn", shut ? `${d.name} cannot reach ${target.id}: ${shut.id} is closed` : `${d.name} knows no way to ${target.id}`); fx("no"); return false;
      }
      const end = doorway ? inside(byId.get(to), target.x + 1, target.y + 1) : rest(byId.get(to), d.n);
      if (!path.length && Math.hypot(end.x - d.x, end.y - d.y) < .2) return true;
      unplug(d);
      d.tasks = [...legs(d.room, path), end];
      change();
      return true;
    }
    /* "after you arrive" for orders given on the move */
    function later(d, verb) { if (!d.tasks.length) return false; d.tasks.push({ verb }); say("say", `${d.name}: ${verb}, on arrival`); return true; }
    const DO = {
      gather(d) {
        const r = byId.get(d.room), things = [...r.items];
        if (!things.length) { say("say", `${r.id}: nothing to gather`); return; }
        unplug(d);
        let at = d; const run = [];
        while (things.length) { things.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y)); const it = things.shift(); run.push({ ...inside(r, it.x, it.y), take: it }); at = it; }
        run.push({ told: true }); d.tasks.unshift(...run);
      },
      generator(d) {
        const r = byId.get(d.room);
        if (d.plug !== null) { say("say", `${d.name} is already on the socket`); return; }
        if (!r.socket) { say("warn", `${r.id} has no socket. Look for ${ship.rooms.filter((q) => q.socket && M.seen.has(q.id)).map((q) => q.id).join(", ") || "one in another room"}`); return; }
        unplug(d); d.tasks.unshift({ ...inside(r, r.socket.x, r.socket.y), plug: r.grid });
      },
      motion(d) {
        const up = has(d, "motion");
        if (d.listen) { say("say", `${d.name} is already listening`); return; }
        if (!up.left) { say("bad", `${d.name}: the motion ear is worn out`); return; }
        up.left--; d.listen = new Map(); M.used.add("motion"); say("say", `${d.name} listens. It must stand still.`); hear(d, true); fx("ear"); change();
      },
      lure(d) {
        const up = has(d, "lure");
        if (!up.left) { say("bad", `${d.name} has no lures left`); return; }
        up.left--; M.lure = { room: d.room, x: d.x, y: d.y, until: M.t + 25 }; M.used.add("lure"); say("say", `A lure is calling in ${d.room}`); fx("lure"); change();
      },
    };
    function hear(d, first) {
      for (const door_ of [null, ...doorsOf(d.room)]) {
        const id = door_ ? beyond(door_, d.room) : d.room; if (!id || id === "r1") continue;
        const moves = M.lodgers.some((l) => l.room === id), before = d.listen.get(id);
        if (before === moves) continue;
        d.listen.set(id, moves); change();
        if (first || before !== undefined) { say(moves ? "bad" : "say", moves ? `   ${id}: something moves` : `   ${id}: still`); if (moves) fx("alarm"); }
      }
    }
    function enter(d, id) {
      d.room = id; const r = byId.get(id);
      if (!M.seen.has(id)) {
        M.seen.add(id); fx("room");
        const load = { fuel: 0, scrap: 0, cell: 0 }; r.items.forEach((i) => load[i.kind]++);
        say("info", `${id}: ${[list(load), r.socket ? "a socket" : ""].filter(Boolean).join(", ") || "empty"}`);
      }
      if (M.lodgers.some((l) => l.room === id)) { say("bad", `${id}: ${d.name} is not alone`); fx("alarm"); }
      change();
    }
    function hurt(d, by) {
      const loss = has(d, "plate") ? by / 2 : by;
      d.hp = Math.max(0, d.hp - loss); d.q = Math.max(.1, d.q - .22); d.hitAt = M.t; change();
      if (d.hp > 0) { say("bad", `Something bites ${d.name}: ${d.hp}/${d.max}`); fx("hit", d); return; }
      d.dead = M.t; d.tasks = []; unplug(d);
      const r = byId.get(d.room);
      for (const kind in d.load) for (; d.load[kind] > 0; d.load[kind]--) r.items.push(thing(kind, ...Object.values(inside(r, d.x + roll() * 2 - 1, d.y + roll() * 2 - 1))));
      say("bad", `${d.name} has stopped in ${d.room}`); fx("dead", d);
    }
    function walk(b, to, speed, dt) {
      const dx = to.x - b.x, dy = to.y - b.y, far = Math.hypot(dx, dy), step = speed * dt;
      if (far > .02) b.dir = Math.atan2(dy, dx);
      if (far <= step) { b.x = to.x; b.y = to.y; return true; }
      b.x += dx / far * step; b.y += dy / far * step; return false;
    }
    function moveDrone(d, dt) {
      const t = d.tasks[0]; if (!t) return;
      if (t.verb) { d.tasks.shift(); DO[t.verb](d); return; }
      if (t.told) { d.tasks.shift(); say("info", `${d.name} carries ${list(d.load) || "nothing"}`); change(); return; }
      if (t.door && !t.door.open) { d.tasks = []; say("warn", `${d.name} stops: ${t.door.id} is closed`); fx("no"); change(); return; }
      if (t.wait > 0) { t.wait -= dt; if (t.wait > 0) return; }
      else if (!walk(d, t, has(d, "rotor") ? SPEED * 4 / 3 : SPEED, dt)) return;
      else if (t.take && t.wait === undefined) { t.wait = .45; return; }
      if (t.take) { const r = byId.get(d.room), i = r.items.indexOf(t.take); if (i >= 0) { r.items.splice(i, 1); d.load[t.take.kind]++; fx("take", t.take); change(); } }
      if (t.plug !== undefined) {
        d.plug = t.plug; M.on.add(t.plug); fx("on");
        say("info", `Power in ${ship.rooms.filter((r) => !r.home && r.grid === t.plug && (ship.first || M.seen.has(r.id))).map((r) => r.id).join(" ")}`); change();
      }
      d.tasks.shift();
      if (t.next) enter(d, t.next);
      if (!d.tasks.length) change();
    }
    /* by hand, from the drone's view: walls and closed doors stop it */
    function drive(dx, dy, dt) {
      const d = drones[M.active - 1]; if (!d || d.dead !== null || (!dx && !dy)) return;
      if (d.tasks.length || d.plug !== null || d.listen) { d.tasks = []; unplug(d); }
      const far = Math.hypot(dx, dy), s = SPEED * dt * (has(d, "rotor") ? 4 / 3 : 1), r = byId.get(d.room);
      d.dir = Math.atan2(dy, dx);
      const free = (x, y) => (x >= r.x + .6 && x <= r.x + r.w - .6 && y >= r.y + .6 && y <= r.y + r.h - .6)
        || doorsOf(d.room).some((q) => q.open && (q.b || !q.air) && (q.up ? Math.abs(x - q.x - 1) < .45 && y > q.y - .7 && y < q.y + 2.7 : Math.abs(y - q.y - 1) < .45 && x > q.x - .7 && x < q.x + 2.7));
      const x = d.x + dx / far * s, y = d.y + dy / far * s;
      if (free(x, y)) { d.x = x; d.y = y; } else if (dx && free(x, d.y)) d.x = x; else if (dy && free(d.x, y)) d.y = y;
      else {      // close to a door but not in line with it: slide towards its middle
        const q = doorsOf(d.room).find((k) => k.open && k.b && (k.up ? dy && Math.abs(d.x - k.x - 1) < 1.3 && Math.abs(d.y - k.y - 1) < 2 : dx && Math.abs(d.y - k.y - 1) < 1.3 && Math.abs(d.x - k.x - 1) < 2));
        if (q && q.up) d.x += Math.sign(q.x + 1 - d.x) * Math.min(s, Math.abs(q.x + 1 - d.x)); else if (q) d.y += Math.sign(q.y + 1 - d.y) * Math.min(s, Math.abs(q.y + 1 - d.y));
      }
      for (const q of doorsOf(d.room)) if (q.open && q.b) {
        const other = byId.get(beyond(q, d.room)), now = q.up ? d.y - q.y - 1 : d.x - q.x - 1, side = q.up ? other.y - q.y : other.x - q.x;
        const within = q.up ? Math.abs(d.x - q.x - 1) < 1 && Math.abs(now) < 1.8 : Math.abs(d.y - q.y - 1) < 1 && Math.abs(now) < 1.8;
        if (within && Math.sign(now) === Math.sign(side) && Math.abs(now) > .05) { enter(d, other.id); break; }
      }
    }

    /* ----- what lives there. It never crosses a1. ----- */
    /* it is in the next room only when the door behind it is free to close */
    const through = (path) => path.map((t, i) => (t.door ? { x: t.x, y: t.y, door: t.door } : path[i - 1]?.door ? { ...t, next: path[i - 1].next } : t));
    function live(l, dt) {
      if (M.air.has(l.room)) { l.out += dt; if (l.out > 1.4) { M.lodgers.splice(M.lodgers.indexOf(l), 1); say("info", `What lived in ${l.room} has gone out`); fx("out"); change(); } return; }
      l.out = 0; l.cool -= dt;
      const prey = alive().filter((d) => d.room === l.room).sort((a, b) => Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y))[0];
      const loud = M.lure && M.lure.until > M.t ? M.lure : null;
      if (prey && !loud) {
        l.tasks = [];
        if (Math.hypot(prey.x - l.x, prey.y - l.y) > .95) walk(l, prey, CRAWL, dt);
        else if (l.cool <= 0) { l.cool = .9; hurt(prey, BITE); }
        return;
      }
      if (l.tasks.length) {
        const t = l.tasks[0];
        if (t.door && !t.door.open) { l.tasks = []; return; }
        if (walk(l, t, CRAWL, dt)) { l.tasks.shift(); if (t.next) { l.from = l.room; l.room = t.next; l.wait = 11; change(); if (alive().some((d) => d.room === l.room)) { say("bad", `${l.room}: something has come in`); fx("alarm"); } } }
        return;
      }
      const go = (id) => { const path = way(l.room, id, (d) => d.open && !d.dock); if (path?.length) l.tasks = [...through(legs(l.room, path)), inside(byId.get(id), byId.get(id).x + byId.get(id).w * (.3 + roll() * .4), byId.get(id).y + byId.get(id).h * (.3 + roll() * .4), 1)]; return !!path; };
      if (loud && loud.room !== l.room && go(loud.room)) return;
      if (loud?.room === l.room) { walk(l, loud, CRAWL, dt); return; }
      const open = doorsOf(l.room).filter((d) => d.open && d.b && !d.dock).map((d) => beyond(d, l.room));
      if (!open.length) { l.wait = Math.min(l.wait, 4); l.wait = Math.max(l.wait, 2.5); return; }
      const smell = open.find((id) => alive().some((d) => d.room === id));
      l.wait -= dt * (smell ? 3 : 1);
      if (l.wait <= 0) { l.wait = 5; go(smell || roll.pick(open.filter((id) => id !== l.from).length ? open.filter((id) => id !== l.from) : open)); }
    }
    /* from the second wreck on, a door does not hold for ever */
    function gnaw(dt) {
      for (const l of M.lodgers) for (const d of doorsOf(l.room)) {
        if (d.open || d.air || !alive().some((q) => q.room === beyond(d, l.room))) continue;
        const was = d.strain; d.strain += dt / M.lodgers.length;
        if (was < 25 && d.strain >= 25) { say("warn", `Something is working on ${d.id}. Do not stay there.`); fx("alarm"); change(); }
        if (d.strain >= 50) { d.open = d.stuck = true; say("bad", `${d.id} has given way`); fx("door", d); change(); }
      }
    }
    function tick(dt) {
      M.t += dt;
      const lost = drones[M.active - 1].dead;            // the lost picture stays for a moment, then the next drone
      if (lost !== null && M.t - lost > 4.4 && alive().length) { M.active = alive()[0].n; change(); }
      for (const d of alive()) moveDrone(d, dt);
      for (const d of alive()) if (d.listen) hear(d);
      for (const l of [...M.lodgers]) live(l, dt);
      if (!ship.first) gnaw(dt);
      if (M.lure && M.lure.until <= M.t) { M.lure = null; say("say", "The lure is silent"); change(); }
      if (M.air.size) for (const id of M.air) { const r = byId.get(id); if (r.items.length && M.t - (r.airAt ??= M.t) > 1) { if (M.seen.has(id)) say("warn", `${id}: what was loose has gone out`); r.items = []; change(); } }
      else for (const r of ship.rooms) delete r.airAt;
    }
    function step(dt) { if (M.over) return; for (; dt > 0 && !M.over; dt -= .05) tick(Math.min(dt, .05)); }

    /* ----- orders ----- */
    const CODE = /^[rda]\d+$/, one = (d) => d.name;
    function read(words) {
      const out = { ns: [], places: [], words: [], bad: null };
      for (const w of words) {
        if (/^\d+$/.test(w)) { if (drones[w - 1]) out.ns.push(+w); else out.bad ??= `There is no drone ${w}`; }
        else if (w === "home") out.places.push(homeRoom);
        else if (CODE.test(w)) { if (byId.has(w)) out.places.push(byId.get(w)); else out.bad ??= `There is no ${w} on this ship`; }
        else if (w === "all") out.all = true;
        else out.words.push(w);
      }
      return out;
    }
    const pickDrones = (a) => { const ds = a.all && !a.ns.length ? alive() : (a.ns.length ? [...new Set(a.ns)] : [M.active]).map((n) => drones[n - 1]); const dead = ds.find((d) => d.dead !== null); if (dead) say("bad", `${dead.name} does not answer`); return ds.filter((d) => d.dead === null); };
    /* who does it: the ones named, the active one, or whoever carries the tool */
    function withTool(a, id) {
      const own = drones.filter((d) => d.dead === null && has(d, id));
      if (a.all) return own;
      const asked = pickDrones(a), able = asked.filter((d) => has(d, id));
      if (able.length || !asked.length) return able;
      if (!a.ns.length && own.length) return [own.find((d) => d.room !== "r1") || own[0]];
      say("warn", `${names(asked)}: no ${id} on board.`, own.length ? `${names(own)} carries one.` : "Nobody carries one."); return [];
    }
    const RUN = {
      navigate(a) {
        let target = a.places[0], who = a;
        if (a.places.length > 1) { say("warn", "One place at a time. Join two orders with ;"); return; }
        if (!target && a.ns.length) { const named = a.all || a.ns.length > 1, to = drones[(named ? a.ns.at(-1) : M.active) - 1]; target = byId.get(to.room); who = { ns: named ? a.ns.slice(0, -1) : a.ns, all: a.all }; }
        if (!target) { say("warn", "Where to? For example: navigate 1 r3"); return; }
        if (target.air && !target.b) target = byId.get(target.a);
        const gone = pickDrones(who).filter((d) => send(d, target));
        if (gone.length) { say("say", `${names(gone)} to ${target.id}`); fx("go"); }
      },
      open(a) { doorsFor(a, true); }, close(a) { doorsFor(a, false); },
      gather(a) {
        if (a.words[0] === "list") { const rs = ship.rooms.filter((r) => M.seen.has(r.id) && r.items.length); rs.forEach((r) => { const load = { fuel: 0, scrap: 0, cell: 0 }; r.items.forEach((i) => load[i.kind]++); say("say", `   ${r.id}: ${list(load)}`); }); if (!rs.length) say("say", "Nothing left in the rooms you have seen"); return; }
        for (const d of withTool(a, "gather")) if (!later(d, "gather")) DO.gather(d);
      },
      generator(a) {
        for (const d of withTool(a, "generator")) if (a.words[0] === "off") unplug(d); else if (!later(d, "generator")) DO.generator(d);
      },
      motion(a) { for (const d of withTool(a, "motion")) if (!later(d, "motion")) DO.motion(d); },
      lure(a) { for (const d of withTool(a, "lure")) if (!later(d, "lure")) DO.lure(d); },
      status() {
        say("say", `${ship.name}, ${ship.kind.toLowerCase()}, ${ship.age} years old`);
        say("say", `   Rooms seen: ${M.seen.size - 1} of ${ship.rooms.length - 1}`);
        say("say", `   Power: ${M.on.size ? "on, " + names(drones.filter((d) => d.plug !== null)) : "off"}`);
        const c = carried(); say(c.fuel >= ship.need ? "info" : "say", `   Fuel with the drones: ${c.fuel}, needed ${ship.need}`);
        for (const d of drones) say(d.dead !== null ? "bad" : "say", `   ${d.n} ${one(d)}: ${d.dead !== null ? "stopped, " : ""}${d.room}, ${d.hp}/${d.max}`);
      },
      info(a) {
        if (a.ns.length) { for (const n of a.ns) { const d = drones[n - 1]; say("say", `${d.name}, ${d.room}: ${list(d.load) || "empty hands"}`); } return; }
        for (const r of a.places.length ? a.places : [byId.get(drones[M.active - 1].room)]) {
          if (r.up !== undefined) { say("say", `${r.id}: ${r.open ? "open" : "closed"}, ${powered(r) ? "power" : "no power"}, ${r.b ? `${r.a} to ${r.b}` : `${r.a} to space`}`); continue; }
          if (!M.seen.has(r.id)) { say("say", `${r.id}: nobody has been there yet`); continue; }
          const load = { fuel: 0, scrap: 0, cell: 0 }; r.items.forEach((i) => load[i.kind]++);
          say("say", `${r.id}: ${[list(load), r.socket ? "a socket" : "", "doors " + doorsOf(r.id).map((d) => d.id).join(" ")].filter(Boolean).join(", ")}`);
        }
      },
      flag(a) {
        if (a.words[0] === "clear") { M.flags.clear(); change(); return; }
        const rs = a.places.filter((r) => r.up === undefined); if (!rs.length) { say("warn", "Which rooms? For example: flag r5"); return; }
        for (const r of rs) if (!M.flags.delete(r.id)) M.flags.add(r.id);
        change();
      },
      degauss(a) { for (const d of pickDrones(a)) { d.q = 1; d.hitAt = null; say("say", `${d.name}: the picture is clean`); } fx("degauss"); change(); },
      time() { say("say", `${clock(M.t)} on this wreck`); },
      alias() { const all = Object.entries(aliases); all.forEach(([k, v]) => say("key", k, v)); say("say", all.length ? "alias name=  forgets one" : "None yet. For example: alias back=navigate all r1"); },
      help(a) {
        const w = a.words[0];
        if (w && Object.hasOwn(ORDERS, w)) { say("key", w, ORDERS[w][1]); say("say", `   ${ORDERS[w][0]}`); return; }
        if (w) { say("warn", `No order is called ${w}`); return; }
        for (const k in ORDERS) say("key", k, ORDERS[k][1]);
        say("say", "d1 or a1 alone opens it, and closes it"); say("say", "; joins orders: d3; navigate 1 r5; gather");
      },
      exit() {
        const out = alive().filter((d) => d.room !== "r1");
        if (out.length && M.warned !== "exit") { M.warned = "exit"; say("warn", `${names(out)} still over there.`, "exit again leaves them behind."); fx("no"); return; }
        if (dock.open && !out.length) { say("warn", "a1 is open. Close it first: a1"); fx("no"); return; }
        dock.open = false;
        const haul = { fuel: 0, scrap: 0, cell: 0 }; for (const d of alive()) if (d.room === "r1") for (const k in haul) haul[k] += d.load[k];
        M.over = { ...haul, lost: drones.filter((d) => d.dead !== null || d.room !== "r1").map((d) => d.n), enough: haul.fuel >= ship.need, time: M.t };
        fx("over"); change();
      },
      view() { fx("view"); }, swap() { fx("swap"); }, clear() { fx("clear"); },
    };
    function doorsFor(a, open) {
      let ds = a.places.flatMap((p) => (p.up !== undefined ? [p] : doorsOf(p.id)));
      if (a.all) ds = ship.doors.filter((d) => !d.air && powered(d));
      if (!ds.length) { say("warn", `Which doors? For example: ${open ? "open" : "close"} d1`); return; }
      const done = [...new Set(ds)].filter((d) => d.open !== open && setDoor(d, open));
      if (done.length > 1 || a.all) say("say", done.length ? `${open ? "Open" : "Closed"}: ${done.map((d) => d.id).join(" ")}` : "Nothing to change");
    }
    const carried = () => { const sum = { fuel: 0, scrap: 0, cell: 0 }; for (const d of alive()) for (const k in sum) sum[k] += d.load[k]; return sum; };

    function order(text, depth = 0) {
      const line = text.trim(); if (!line || M.over) return;
      const named = /^alias\s+([a-z][\w-]*)\s*=\s*(.*)$/i.exec(line);
      if (named) {
        const [, name, body] = named, key = name.toLowerCase();
        if (Object.hasOwn(ORDERS, key) || CODE.test(key)) { say("bad", `${key} is taken`); say("say", "help lists the orders"); return; }
        if (body) { aliases[key] = body; say("say", `${key} now means: ${body}`); } else { delete aliases[key]; say("say", `${key} forgotten`); }
        fx("alias"); return;
      }
      for (const part of line.split(";")) {
        const words = part.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) continue;
        if (words.every((w) => /^[da]\d+$/.test(w))) {
          const a = read(words); if (a.bad) { say("bad", a.bad); say("say", "help lists the orders"); continue; }
          for (const d of a.places) setDoor(d, !d.open); continue;
        }
        const verb = words[0];
        if (Object.hasOwn(aliases, verb) && words.length === 1) { if (depth > 3) { say("bad", `${verb} calls itself`); return; } order(aliases[verb], depth + 1); continue; }
        if (!Object.hasOwn(RUN, verb)) { say("bad", `No such order: ${part.trim()}`); say("say", "help lists the orders"); fx("no"); M.warned = ""; continue; }
        const a = verb === "help" ? { words: words.slice(1) } : read(words.slice(1));
        if (a.bad) { say("bad", a.bad); say("say", "help lists the orders"); fx("no"); continue; }
        if (verb !== "exit") M.warned = "";
        RUN[verb](a);
      }
    }
    /* the rest of the word being typed */
    function complete(text) {
      const part = text.split(";").at(-1).trimStart(), words = part.split(/\s+/), last = words.at(-1).toLowerCase();
      if (!last) return "";
      const pool = words.length === 1 ? [...Object.keys(ORDERS), ...Object.keys(aliases)] : words[0] === "help" ? Object.keys(ORDERS) : ["all", "home", "clear", "list", "off"];
      const hit = pool.find((w) => w.startsWith(last) && w !== last);
      return hit ? hit.slice(last.length) : "";
    }

    /* what to do next, in the first wreck: read from what is true now */
    function hint() {
      const [petrel, heron, dunlin] = drones, D = (id) => byId.get(id), at = (d, id) => d.room === id || d.tasks.some((t) => t.next === id), loads = carried(), up = alive();
      if (petrel.dead !== null && drones[3].dead !== null) return ["Nobody is left who can gather. Bring home what still moves.", "navigate all r1; exit"];
      const bitten = up.find((d) => M.lodgers.some((l) => l.room === d.room));
      if (bitten) { const out = doorsOf(bitten.room).find((d) => d.open && d.b && !M.lodgers.some((l) => l.room === beyond(d, bitten.room))); return [`It is on ${bitten.name}! Get out, then shut the door behind.`, out ? `navigate ${bitten.n} ${beyond(out, bitten.room)}` : ""]; }
      if (up.every((d) => d.room === "r1") && loads.fuel >= ship.need) return dock.open ? ["Everyone is home. Close the airlock.", "a1"] : ["That is all. Leave the wreck.", "exit"];
      if (loads.fuel >= ship.need) return [`${loads.fuel} fuel: enough to go on. Bring them home.`, "navigate all r1"];
      if (!ship.first) return !M.on.size ? [`Find ${ship.need} fuel and come home. First, power.`, "a1; navigate 2 r2; generator 2"] : [`Fuel: ${loads.fuel} of ${ship.need}. ${M.lodgers.length} alive in here. Listen before you open.`, "motion"];
      if (!dock.open && !up.some((d) => d.room !== "r1")) return ["Open the airlock: type its name and press Enter. Or press it on the plan.", "a1"];
      if (!M.on.has(0)) {
        if (heron.dead !== null) return ["Without Heron there is no power. Take what you can.", "gather"];
        if (!dock.open) return ["Open the airlock again.", "a1"];
        if (!at(heron, "r2")) return ["Send drone 2 across. With the pointer: press drone 2, then the room r2.", "navigate 2 r2"];
        return ["Heron carries a generator, and r2 has a socket.", "generator"];
      }
      const l = M.lodgers[0];
      if (!M.seen.has("r3")) return D("d1").open ? ["Send Petrel, who gathers, and Dunlin, who listens.", "navigate 1 3 r3"] : ["Power! The doors obey now. Open the first one.", "d1"];
      if (D("r3").items.length && petrel.dead === null && petrel.room === "r3" && !petrel.tasks.length) return ["Pick up what lies here.", "gather 1"];
      if (l) {
        const near = ["d3", "d4", "d5"].filter((id) => D(id).open);
        if (!M.used.has("motion") && dunlin.dead === null) return dunlin.room === "r3" ? ["Before you open another door, let Dunlin listen.", "motion 3"] : ["Dunlin can hear what moves next door. Bring it to r3.", "navigate 3 r3"];
        if (l.room === "r3" || (l.room === "r5" && D("d3").open)) return ["It can reach r3! Close the door between you.", "d3"];
        if (l.room === "r5" && !near.length) return ["It lives in r5, on your way. Offer it another room, and listen.", "d4"];
        if (l.room === "r5") return [`Now wait for Dunlin. When r5 is still, type ${near[0]} to shut it in.`, ""];
        if (l.room === "r6" && D("d4").open) return ["It has gone into r6. Shut it in, now!", "d4"];
        if (l.room === "r7" && D("d5").open) return ["It has gone into r7. Shut it in, now!", "d5"];
      }
      if (!M.seen.has("r4")) return ["r4 is safe: it was still. Several orders fit on one line.", "d2; navigate 1 r4; gather"];
      if (!M.seen.has("r5")) return ["The way is clear. Petrel first.", "d3; navigate 1 r5; gather"];
      const shut = l?.room === "r7" ? "r6" : "r7";
      if (!M.seen.has(shut)) return [`Fuel: ${loads.fuel} of ${ship.need}. Go on to ${shut}.`, `${shut === "r7" ? "d5" : "d4"}; navigate 1 ${shut}; gather`];
      if (!M.seen.has("r8") && shut === "r7") return [`Fuel: ${loads.fuel} of ${ship.need}. One more room.`, "d7; navigate 1 r8; gather"];
      return [`Fuel: ${loads.fuel} of ${ship.need}. See what is left in the rooms.`, "gather list"];
    }

    /* from the drone's view: a place of the floor, or another room */
    function walkTo(x, y) {
      const d = drones[M.active - 1], r = ship.rooms.find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);
      if (!r || d.dead !== null) return false;
      if (r.id !== d.room) return send(d, r);
      unplug(d); d.tasks = [inside(r, x, y)]; change(); return true;
    }

    Object.assign(M, { walkTo, order, step, complete, hint, drive, powered, lit: (id) => lit(byId.get(id)), get: (id) => byId.get(id), carried, doorsOf, beyond, way, alive });
    say("tip", "Type an order and press Enter. help lists them.");
    say("tip", "Tab ends a word. Ctrl and arrows: older orders.");
    say("tip", "Or press things: a door, a room, a drone.");
    say("tip", "Space: plan or drone's eyes. F8: big console.");
    return M;
  }
  const clock = (t) => [t / 3600, (t / 60) % 60, t % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");

  return { UPGRADES, ORDERS, NEED, dice, firstShip, anyShip, crew, slot, board, clock, list };
})();
if (typeof window !== "undefined") window.WRECK = WRECK;
