"use strict";
/* The rules: the plan of the deck, the visitor, the thing that moves, and what the tracker reads.
   No DOM here, so that test.js can walk the whole visit. Lengths are in squares of the plan. */
const FressaWorld = (() => {
  /* # wall, X crate, . floor. Things in a wall: 1 2 desks, R breaker board, L lift. Doors: D switch room, G lobby. */
  const PLAN = [
    "############L############",
    "#......##.......##......#",
    "1......##.......##......2",
    "#......##.......##......#",
    "#......#####G#####......#",
    "###.######.....######.###",
    "###.####.........####.###",
    "#.........XX.XX.........#",
    "#.XX......XX.XX......XX.#",
    "#.XX....................#",
    "#.......X.......X.......#",
    "####.####...X...####.####",
    "####.####.......####D####",
    "#......##.......#.......#",
    "#......##.XX.XX.#.......#",
    "#......#..XX.XX.#.......R",
    "#...............#.......#",
    "#......#........#########",
    "#########################",
  ];
  const W = PLAN[0].length, H = PLAN.length;
  const START = { x: 2.5, y: 15.5, a: -Math.PI / 2 };
  /* Where one stands to use each thing. */
  const SPOTS = { 1: [1, 2], 2: [23, 2], R: [23, 15], L: [12, 1] };
  /* Ceiling lamps: x, y, strength, and the system that feeds them. */
  const LAMPS = [
    [3.5, 14.5, .75, ""], [3.5, 2.5, .8, ""], [21.5, 2.5, .8, ""], [20.5, 14.5, .7, ""], [3.5, 9.2, .5, "hall"], [12.5, 9.4, .8, "hall"], [21, 9.4, .55, "hall"],
    [12.5, 5.6, .4, "hall"], [12, 15.8, .5, "hall"], [12.5, 2.2, .95, "lobby"],
  ];
  const FEED = 9, LOAD = 13;
  /* The board: two places, four systems each, with their cost. */
  const SYSTEMS = [
    { place: "PACKING HALL", items: [["heaters", "HEATERS", 3], ["siren", "SIREN", 3], ["bells", "BELLS", 2], ["hall", "LAMPS", 2]] },
    { place: "LIFT LOBBY", items: [["lift", "LIFT", 4], ["fan", "FAN", 1], ["door", "LOBBY DOOR", 2], ["lobby", "LAMPS", 1]] },
  ];
  const COST = Object.fromEntries(SYSTEMS.flatMap((s) => s.items.map(([id, , c]) => [id, c])));

  const CONE = 41.2 * Math.PI / 180, RANGE = 12, SCALE = .049; /* cone: measured; reach and scale: ours */
  const WALK = 1.9, RUN = 3.1, TURN = 1.9, BODY = .24;
  const turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  function create(random = Math.random) {
    const two = () => 10 + Math.floor(random() * 90);
    const first = two(); let second = two(); while (second === first) second = two();
    const w = {
      random, clock: 0, me: { ...START }, thing: { x: 12.5, y: 12.4, moving: true, path: [], rest: 0, pause: 0, hunt: 0, deaf: 14 },
      lockers: [first, second], code: `${first}${second}`, store: false, switchDoor: false,
      power: { heaters: true, siren: true, bells: false, hall: true, lift: false, fan: false, door: false, lobby: true },
      tracker: true, seated: null, saved: { ...START }, savedAt: "the cold store", caught: 0, lift: null, over: false,
      step: 0, noise: 0, lure: null, ring: 0, events: [], seen: { 1: false, 2: false, R: false },
    };
    w.thing.path = route(w, 12, 12, 21, 3, true) || [];
    return w;
  }
  const cell = (x, y) => (PLAN[y] || "")[x] || "#";
  function solid(w, x, y) {
    const c = cell(x, y);
    if (c === "D") return !w.switchDoor;
    if (c === "G") return !w.power.door;
    return c !== ".";
  }
  /* Steps from one square to every other one. */
  function flood(w, x, y) {
    const d = new Int16Array(W * H).fill(-1); const todo = [[x, y]]; d[y * W + x] = 0;
    for (let i = 0; i < todo.length; i++) {
      const [a, b] = todo[i], n = d[b * W + a] + 1;
      for (const [u, v] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (u >= 0 && v >= 0 && u < W && v < H && d[v * W + u] < 0 && !solid(w, u, v)) { d[v * W + u] = n; todo.push([u, v]); }
    }
    return d;
  }
  function route(w, x, y, tx, ty) {
    const d = flood(w, tx, ty); let n = d[y * W + x]; if (n < 0) return null;
    const path = [];
    while (n > 0) {
      for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (u >= 0 && v >= 0 && u < W && v < H && d[v * W + u] === n - 1) { x = u; y = v; break; }
      path.push([x, y]); n--;
    }
    return path;
  }
  function sight(w, ax, ay, bx, by) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 6);
    for (let i = 1; i < n; i++) if (solid(w, Math.floor(ax + (bx - ax) * i / n), Math.floor(ay + (by - ay) * i / n))) return false;
    return true;
  }
  const steps = (w) => { const t = w.thing, d = flood(w, Math.floor(w.me.x), Math.floor(w.me.y))[Math.floor(t.y) * W + Math.floor(t.x)]; return d < 0 ? 999 : d; };

  /* What to do now, and where. */
  function goal(w) {
    if (w.lift !== null && w.lift <= 0) return { at: "L", text: "THE LIFT IS HERE. STEP IN" };
    if (w.lift !== null) return { at: "L", text: "THE LIFT IS COMING. KEEP STILL" };
    if (w.power.lift && w.power.door) return { at: "L", text: "CALL THE LIFT IN THE LOBBY" };
    if (w.switchDoor) return { at: "R", text: "GIVE POWER TO THE LIFT AND THE LOBBY DOOR" };
    if (w.seen[1]) return { at: "2", text: "OPEN THE STORES AT THE OFFICE DESK" };
    return { at: "1", text: "READ THE DESK IN THE WATCH ROOM" };
  }
  /* Direction to the goal along the way one can walk, as far as one can see it. */
  function bearing(w) {
    const [tx, ty] = SPOTS[goal(w).at], x = Math.floor(w.me.x), y = Math.floor(w.me.y), path = route(w, x, y, tx, ty);
    if (!path) return 0;
    let to = [tx, ty];
    if (path.length < 2) { const f = facingOf(goal(w).at); to = [tx + f[0], ty + f[1]]; }
    else for (const p of path) { if (!sight(w, w.me.x, w.me.y, p[0] + .5, p[1] + .5)) break; to = p; }
    return turnTo(Math.atan2(to[1] + .5 - w.me.y, to[0] + .5 - w.me.x) - w.me.a);
  }
  const facingOf = (at) => ({ 1: [-1, 0], 2: [1, 0], R: [1, 0], L: [0, -1] })[at];
  function togo(w) { const [tx, ty] = SPOTS[goal(w).at]; return flood(w, tx, ty)[Math.floor(w.me.y) * W + Math.floor(w.me.x)]; }

  /* What the screen of the tracker says. A thing that keeps still is not on it. */
  function read(w) {
    const t = w.thing, dx = t.x - w.me.x, dy = t.y - w.me.y, d = Math.hypot(dx, dy), rel = turnTo(Math.atan2(dy, dx) - w.me.a);
    const r = { dot: null, side: null, near: null, goal: bearing(w), togo: Math.max(0, togo(w)) * SCALE };
    if (!t.moving || d > RANGE) return r;
    r.near = d * SCALE;
    if (Math.abs(rel) <= CONE) r.dot = { angle: rel, at: d / RANGE };
    else r.side = Math.abs(rel) > Math.PI * .75 ? "back" : rel < 0 ? "left" : "right";
    return r;
  }

  /* What is in front, near enough to touch. */
  function reach(w) {
    for (let s = .2; s <= 1.5; s += .1) {
      const x = Math.floor(w.me.x + Math.cos(w.me.a) * s), y = Math.floor(w.me.y + Math.sin(w.me.a) * s), c = cell(x, y);
      if (c === "D" && !w.switchDoor || c === "G" && !w.power.door || "12RL".includes(c)) return c;
      if (solid(w, x, y)) return null;
    }
    return null;
  }
  const say = (w, kind, text) => w.events.push({ kind, text });

  function use(w) {
    const c = reach(w);
    if (!c || w.over) return null;
    if (c === "D") say(w, "note", "Shut. The office desk keeps it closed.");
    else if (c === "G") say(w, "note", "No power in the lobby door. The board is in the switch room.");
    else if (c === "L") {
      if (!w.power.lift) say(w, "note", "The lift has no power.");
      else if (w.lift === null) { w.lift = 14; w.noise = 16; say(w, "lift", "The lift is coming down. It is not a quiet lift."); }
      else if (w.lift > 0) say(w, "note", "Not yet. Keep still.");
      else { w.over = true; say(w, "over", ""); }
    } else { w.seated = c; w.seen[c] = true; w.saved = { ...w.me }; w.savedAt = { 1: "the watch room", 2: "the office", R: "the switch room" }[c]; }
    return c;
  }
  function stand(w) {
    if (!w.seated) return;
    w.seated = null;
    if (steps(w) < 6) away(w);
    w.thing.deaf = 5;
  }

  /* Power. */
  const used = (w) => Object.keys(COST).reduce((n, id) => n + (w.power[id] ? COST[id] : 0), 0);
  function toggle(w, id) {
    if (!w.power[id] && used(w) + COST[id] > FEED) return false;
    if (id === "lift" && w.power.lift && w.lift !== null) return false;
    w.power[id] = !w.power[id];
    return true;
  }
  /* The thing hears less over other noise. */
  const cover = (w) => (w.power.siren ? .6 : 1) * (w.power.fan ? .85 : 1) * Math.max(.25, .7 ** w.caught); /* and less each time it finds you: a visit has to end */

  function away(w) { /* put it at the other end, out of sight */
    const d = flood(w, Math.floor(w.me.x), Math.floor(w.me.y)); let best = 0, at = 0;
    for (let i = 0; i < d.length; i++) if (d[i] > best) { best = d[i]; at = i; }
    Object.assign(w.thing, { x: at % W + .5, y: Math.floor(at / W) + .5, path: [], hunt: 0, rest: 2, pause: 5, moving: false });
  }
  function wander(w) {
    const t = w.thing, mine = flood(w, Math.floor(w.me.x), Math.floor(w.me.y)), its = flood(w, Math.floor(t.x), Math.floor(t.y)), list = [];
    const low = w.seated ? 6 : t.deaf > 0 ? 7 : 3, high = w.seated ? 16 : 13;
    for (let i = 0; i < mine.length; i++) if (its[i] > 1 && mine[i] >= low && mine[i] <= high) list.push(i);
    if (!list.length) return;
    const i = list[Math.floor(w.random() * list.length)];
    t.path = route(w, Math.floor(t.x), Math.floor(t.y), i % W, Math.floor(i / W)) || [];
  }

  function step(w, dt, input = {}) {
    if (w.over) return;
    w.clock += dt;
    const t = w.thing, me = w.me;
    /* the visitor */
    let loud = 0;
    if (!w.seated) {
      me.a = turnTo(me.a + (input.turn || 0) * TURN * dt + (input.look || 0));
      const f = Math.sign(input.go || 0), s = Math.sign(input.side || 0), run = input.run && f > 0;
      if (f || s) {
        const v = (run ? RUN : f < 0 ? WALK * .7 : WALK) * dt / Math.hypot(f, s), nx = me.x + (Math.cos(me.a) * f - Math.sin(me.a) * s) * v, ny = me.y + (Math.sin(me.a) * f + Math.cos(me.a) * s) * v;
        const free = (x, y) => ![[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([i, j]) => solid(w, Math.floor(x + i * BODY), Math.floor(y + j * BODY)));
        const ox = me.x, oy = me.y;
        if (free(nx, me.y)) me.x = nx;
        if (free(me.x, ny)) me.y = ny;
        w.step += Math.hypot(me.x - ox, me.y - oy);
        if (me.x !== ox || me.y !== oy) loud = run ? 9 : 3.4;
      }
      if (w.tracker && read(w).near !== null) loud = Math.max(loud, 2.6); /* the tracker is heard when it reads something */
    }
    w.noise = Math.max(loud, w.noise - dt * 12);
    if (loud) w.heard = w.clock;
    /* bells and lift */
    if (w.power.bells) { w.ring -= dt; if (w.ring <= 0) { w.ring = 16; w.lure = [12, 13, 7]; say(w, "bells", "Bells in the packing hall."); } }
    if (w.lift !== null && w.lift > 0) { w.lift -= dt; if (w.lift <= 0) { w.lift = 0; say(w, "arrived", "The lift is here."); } }
    /* the thing */
    t.deaf = Math.max(0, t.deaf - dt); t.hunt = Math.max(0, t.hunt - dt);
    const far = steps(w);
    if (!w.seated && !t.deaf && w.noise && far <= w.noise * cover(w)) {
      if (!t.hunt) say(w, "heard", "It heard you.");
      t.hunt = 2.6; t.pause = 0; t.path = route(w, Math.floor(t.x), Math.floor(t.y), Math.floor(me.x), Math.floor(me.y)) || [];
    } else if (w.lure && !t.hunt) {
      t.path = route(w, Math.floor(t.x), Math.floor(t.y), w.lure[0], w.lure[1]) || []; t.pause = 0; t.rest = w.lure[2]; w.lure = null;
    }
    if (t.pause > 0) { t.pause -= dt; t.moving = false; if (t.pause <= 0 && !t.path.length) wander(w); }
    else if (t.path.length) {
      const [x, y] = t.path[0], dx = x + .5 - t.x, dy = y + .5 - t.y, d = Math.hypot(dx, dy), v = (t.hunt ? 1.55 : 1.15) * dt;
      if (solid(w, x, y)) t.path = [];
      else if (d <= v) { t.x = x + .5; t.y = y + .5; t.path.shift(); if (!t.path.length || !t.hunt && w.random() < .12) t.pause = t.rest || 1.2 + w.random() * 2; if (!t.path.length) t.rest = 0; }
      else { t.x += dx / d * v; t.y += dy / d * v; }
      t.moving = true;
    } else { t.moving = false; t.pause = .8; }
    /* near: it takes the light of whoever it has heard and still hears, and goes past the rest */
    if (!w.seated && !t.deaf && Math.hypot(t.x - me.x, t.y - me.y) < .75) {
      if (t.hunt && w.clock - (w.heard ?? -9) < .7) {
        w.caught++; w.me = { ...w.saved }; w.lift = w.lift === null ? null : Math.max(w.lift, 0); w.noise = 0; away(w); t.deaf = 14;
        say(w, "caught", w.savedAt);
      } else { t.deaf = 6; t.hunt = 0; t.path = []; t.pause = .1; say(w, "past", "Something goes past you."); }
    }
  }
  /* How much of a lamp is left: it goes down where the thing stands. */
  function lamp(w, [x, y, strength, feed]) {
    if (feed && !w.power[feed]) return 0;
    const d = Math.hypot(w.thing.x - x, w.thing.y - y);
    return strength * Math.min(1, Math.max(.12, (d - 1) / 3.5));
  }
  return { PLAN, W, H, START, SPOTS, LAMPS, SYSTEMS, COST, FEED, LOAD, CONE, RANGE, SCALE, create, cell, solid, flood, route, sight, goal, bearing, read, reach, use, stand, step, toggle, used, lamp, away, turnTo };
})();
if (typeof module !== "undefined") module.exports = FressaWorld;
