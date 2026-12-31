"use strict";
/* Rules: where the visitor is, what each gesture does and how long things take. No drawing here, so that test.js can run it alone.
   Times marked "frames" are counted on the frame sequences, at 24 a second; the others are ours. */
(() => {
  const S = window.SHAPES, F = 1 / 24;
  const STAGES = ["fly", "cross", "map", "lock", "plan", "desk", "ledger", "address", "road", "net", "shop", "machine", "times", "page", "device", "lift", "home"];
  const FACES = ["SLIP", "SIGNS", "WORLD", "START"];
  const SLIP = { number: "417", from: "NUNA", to: "BRU", room: 312, hotel: "TEN PLUMES", town: "HIGHTOR", code: "583", date: "03.11.31", time: "21:40" };
  const SPOT = [648, 290], REACH = 46;                                       /* the hotel on the map */
  const ADDRESS = ["FOOLSCAP COPIES", "28 EEL LANE", "PORT BURDOCK 0417"];
  const ROOMS = [[101, 103, 104, 107, 108, 110, 113, 116], [202, 203, 205, 208, 211, 214, 215, 218], [301, 304, 306, 309, 312, 315, 317, 320], [402, 405, 406, 408, 411, 413, 416, 419], [501, 503, 507, 508, 510, 514, 516, 517], [604, 606, 607, 609, 612, 613, 618, 621]].flat();
  const TIMES = (() => {
    const list = []; let m = 18 * 60 + 5, seed = 7;
    while (list.length < 96) { seed = (seed * 73 + 41) % 1009; const next = m + 1 + (seed % 5); if (m < 1300 && next >= 1300) list.push(1300, 1300, 1300); m = next === 1300 ? 1301 : next; list.push(m); }
    return list.slice(0, 96).map((v) => ({ date: v < 1440 ? "03.11.31" : "04.11.31", time: `${String(Math.floor(v / 60) % 24).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}` }));
  })();
  const PAGES = [
    { lines: ["200 copies, both", "sides, by noon."], sign: "HARBOUR OFFICE", from: "310-22 HARBOUR" },
    { lines: ["Lost: one grey", "cat. Eats paper."], sign: "ASK AT NO. 9", from: "118-07 EEL LANE" },
    { lines: ["Keep the bread", "warm for me."], sign: "NIGHT BOAT", from: "ROOM 312  NUNA > BRU" },
  ];
  const RIGHT = 2, SHOTS = [96, 62, 28], START = 320;
  const LOOSE = { right: [742, 250, 2], middle: [212, 300, 1], top: [262, 160, 5] };

  let G;
  const say = (text) => { G.said = { text, t: G.clock }; };
  const ring = (name) => { if (G.events.length < 40) G.events.push(name); };
  function fresh() {
    return { clock: 0, stage: "fly", t: 0, go: false, z: 0, v: 0, yaw: 0, pitch: 0, face: 0, spin: 0, names: false, globe: 0, pull: 0, held: false, auto: false,
      code: "", line: false, bad: -9, box: null, aim: [...SPOT], pieces: [], hand: 0, shut: true, shock: -9, open: -1, cursor: 0, card: null, found: -1, item: 0, page: 0, flung: null, kept: -1, count: START, shots: 0, snap: -9, said: null, events: [], tries: 0, thrown: 0 };
  }
  function pieces() { return S.BLOCKS.map((b) => ({ name: b.name, x: b.x, y: b.y, turn: 0, in: true })); }

  function enter(stage) {
    const at = STAGES.indexOf(stage);
    Object.assign(G, { stage, t: 0, go: false, v: 0, pull: 0, held: false, auto: false, found: -1, card: null, flung: null, box: null });
    if (stage === "fly" || stage === "road") Object.assign(G, { z: 0, yaw: 0, pitch: 0 });
    if (stage === "fly") Object.assign(G, { face: 0, spin: 0, globe: 0 });
    if (stage === "cross" || stage === "net") { G.z = 1; G.globe = 0; }
    if (stage === "map") Object.assign(G, { code: "", line: false, aim: [500, 330] });
    if (stage === "lock") Object.assign(G, { pieces: pieces(), shut: true, open: -1, hand: 0, shock: -9 });
    if (stage === "ledger") G.cursor = 0; if (stage === "times") G.cursor = 0; if (stage === "shop") G.item = 0;
    if (stage === "page") Object.assign(G, { page: 0, kept: -1 });
    if (stage === "lift" || stage === "device") Object.assign(G, { count: START, shots: 0, snap: -9 });
    G.furthest = Math.max(G.furthest || 0, at); ring("enter:" + stage);
  }

  /* ---- the city */
  function go(on = !G.go) { if (G.stage !== "fly" && G.stage !== "road") return; if (G.go !== on) ring(on ? "launch" : "stop"); G.go = on; }
  function look(dx, dy) { G.yaw = Math.max(-0.55, Math.min(0.55, G.yaw + dx)); G.pitch = Math.max(-0.3, Math.min(0.3, G.pitch + dy)); }
  const faceName = () => FACES[((G.face % 4) + 4) % 4];
  function flick(d) {
    if (G.stage !== "cross" || G.pull) return; G.face += d; ring("flick");
    say({ SLIP: "The slip. The dark block shows it.", SIGNS: "The names of the signs.", WORLD: "The world. Here it comes.", START: "Back to the start of the street." }[faceName()]); G.names = faceName() === "SIGNS";
  }

  /* ---- a gesture that opens something: hold and pull apart. The same rule for the globe, the drawer, the net, the memory. */
  const pullable = () => (G.stage === "cross" ? G.globe >= 1 : G.stage === "desk" ? G.t > 65 * F : G.stage === "net" || G.stage === "machine" ? G.t > 0.4 : false);
  function pull(v) { if (!pullable() || G.auto) return false; if (!G.held) { G.held = true; ring("grab"); } G.pull = Math.max(0, Math.min(1, v)); if (G.pull >= 1) letgo(); return true; }
  function letgo() { if (!G.held) return; G.held = false; if (G.pull > 0.5) { G.auto = true; ring("open"); } else say("Pull further apart."); }

  /* ---- the map */
  function digit(d) {
    if (G.stage !== "map" || G.line) return; if (d === "clear") { G.code = ""; return; }
    G.code += d; G.key = { d, t: G.clock }; ring("key"); if (G.code.length < 3) return;
    if (G.code === SLIP.code) { G.line = true; ring("found"); say("A straight line is open. Touch the light on the coast."); } else { G.bad = G.clock; G.code = ""; G.tries++; ring("deny"); say(`No line with that code. The slip says ${SLIP.code}.`); }
  }
  function touchMap(x, y) {
    if (G.stage !== "map" || (G.box && G.box.ok)) return; const near = Math.hypot(x - SPOT[0], y - SPOT[1]) < REACH;
    G.box = { x: near ? SPOT[0] : x, y: near ? SPOT[1] : y, t: G.clock, ok: near && G.line }; ring("touch");
    if (!G.line) say("No line yet. The area code comes first: it is on the slip."); else if (!near) say("Nothing there. Touch the light.");
  }

  /* ---- the lock */
  const sixth = (n) => ((n % 6) + 6) % 6;
  const fits = (i) => sixth(G.pieces[i].turn) % S.BLOCKS[i].turns === 0;
  const loose = () => G.pieces.map((p, i) => (p.in ? -1 : i)).filter((i) => i >= 0);
  function shock(why) { G.shock = G.clock; G.tries++; ring("shock"); say(why); }
  function burst() { G.shut = false; for (const p of G.pieces) { const to = LOOSE[p.name]; if (to) Object.assign(p, { x: to[0], y: to[1], turn: to[2], in: false }); } G.hand = loose()[0]; }
  function touchLock() { if (G.stage !== "lock" || !G.shut || G.clock - G.shock < 1.4) return; shock("Lock refused. Three blocks jump out: put them back."); }
  function take(i) { if (G.stage === "lock" && !G.shut && !G.pieces[i].in) { G.hand = i; return true; } return false; }
  function moveBlock(dx, dy) { const p = G.pieces[G.hand]; if (G.stage !== "lock" || G.shut || !p || p.in) return; p.x = Math.max(20, Math.min(976, p.x + dx)); p.y = Math.max(20, Math.min(530, p.y + dy)); }
  function turnBlock(d = 1) { const p = G.pieces[G.hand]; if (G.stage !== "lock" || G.shut || !p || p.in) return; p.turn += d; ring("flick"); say(fits(G.hand) ? "This way it fits its gap." : "Turned."); }
  function nextBlock() { const l = loose(); if (G.stage === "lock" && l.length) G.hand = l[(l.indexOf(G.hand) + 1) % l.length]; }
  /* Lets a block go. near: only try it if it is over the pyramid. */
  function drop(near = true) {
    const p = G.pieces[G.hand], b = S.BLOCKS[G.hand]; if (G.stage !== "lock" || G.shut || !p || p.in) return;
    if (near && Math.hypot(p.x - b.x, p.y - b.y) > 58) { const y = p.y - 133, inside = y > 20 && y < 280 && Math.abs(p.x - 503) < y * 0.57; if (inside) { Object.assign(p, { x: LOOSE[p.name][0], y: LOOSE[p.name][1] }); shock("Not its gap. The lock throws it out."); } return; }
    if (!fits(G.hand)) { Object.assign(p, { x: LOOSE[p.name][0], y: LOOSE[p.name][1] }); return shock("The right gap, the wrong way round. Turn it."); }
    Object.assign(p, { x: b.x, y: b.y, turn: 0, in: true }); ring("seat"); const left = loose(); G.hand = left[0] ?? -1;
    if (left.length) say(`It is in. ${left.length} to go.`); else { G.open = G.clock; ring("found"); say("Lock open."); }
  }

  /* ---- tables. A table is a list laid out in columns of the given height. */
  const TABLE = { ledger: { list: ROOMS, rows: 8 }, times: { list: TIMES, rows: 16 } };
  function nudge(dx, dy) {
    if (G.stage === "map") { G.aim = [Math.max(10, Math.min(986, G.aim[0] + dx * 24)), Math.max(10, Math.min(540, G.aim[1] + dy * 24))]; return; }
    if (G.stage === "lock") return moveBlock(dx * 16, dy * 16);
    if (G.stage === "shop") { const n = S.SHOP.things.length; G.item = (G.item + (dx || dy) + n) % n; return; }
    const T = TABLE[G.stage]; if (!T || G.card) return; const c = Math.floor(G.cursor / T.rows), r = G.cursor % T.rows, cols = T.list.length / T.rows;
    G.cursor = Math.max(0, Math.min(cols - 1, c + dx)) * T.rows + Math.max(0, Math.min(T.rows - 1, r + dy)); ring("tick");
  }
  function pick(i) {
    const T = TABLE[G.stage]; if (!T || (G.card && G.card.ok) || !(i in T.list)) return; G.cursor = i; ring("touch");
    if (G.stage === "ledger") { const ok = ROOMS[i] === SLIP.room; G.card = { i, t: G.clock, ok }; if (ok) ring("found"); say(ok ? "Room 312: one fax, and the place it went to." : `Room ${ROOMS[i]} sent no fax. The slip says room ${SLIP.room}.`); }
    else { const v = TIMES[i], ok = v.time === SLIP.time; G.card = { i, t: G.clock, ok }; if (ok) ring("found"); say(ok ? "Three faxes came in at that minute." : `That one came at ${v.time}. The slip says ${SLIP.time}.`); }
  }

  function touchThing(i) {
    if (G.stage !== "shop" || G.found >= 0 || !S.SHOP.things[i]) return; G.item = i; ring("touch"); const kind = S.SHOP.things[i][0];
    if (kind === "fax") { G.found = G.clock; ring("found"); say("The fax machine."); } else say({ copier: "A copier. It remembers nothing.", table: "A table and six chairs.", plotter: "The plotter, for large plans." }[kind]);
  }

  /* ---- the pages */
  function fling(d) { if (G.stage !== "page" || G.flung || G.kept >= 0) return; G.flung = { i: G.page, d, t: G.clock }; ring("sweep"); if (G.page === RIGHT) say("That one was for Bru. It comes back."); else { G.thrown++; say("Thrown away."); } }
  function keep() { if (G.stage !== "page" || G.flung || G.kept >= 0) return; if (G.page === RIGHT) { G.kept = G.clock; ring("found"); say("This is the one: from Nuna, to Bru."); } else { ring("deny"); say("Not signed by Nuna. Throw it away."); } }

  /* ---- the way back */
  const shown = () => G.stage === "lift" && G.shots < 3 && G.count <= SHOTS[G.shots] + 7;
  function shut() { if (G.stage !== "lift") return; if (!shown()) return say("Nothing in the air yet. Wait for a picture."); G.shots++; G.snap = G.clock; ring("shutter"); say(["First picture kept.", "Second picture kept.", "Third picture kept. That is the whole key."][G.shots - 1]); }

  /* Enter: the next gesture of the place. It never chooses for the visitor. */
  function act() {
    switch (G.stage) {
      case "fly": case "road": return go();
      case "cross": { const f = faceName(); if (f === "START") return enter("fly"); if (f === "WORLD") { if (pullable()) { G.auto = true; ring("open"); } return; } return say(f === "SLIP" ? slipText() : "The signs say their names."); }
      case "map": return touchMap(...(G.line ? SPOT : G.aim));
      case "lock": return G.shut ? touchLock() : drop(false);
      case "desk": case "net": case "machine": if (pullable()) { G.auto = true; ring("open"); } return;
      case "ledger": case "times": return pick(G.cursor);
      case "address": if (G.t > 2.6) enter("road"); return;
      case "shop": return touchThing(G.item);
      case "page": return keep();
      case "device": ring("found"); return enter("lift");
      case "lift": return shut();
      case "home": return reset();
    }
  }
  const slipText = () => `Fax ${SLIP.number}, from Nuna to Bru. Sent from room ${SLIP.room} of the hotel Ten Plumes in Hightor, area code ${SLIP.code}, at ${SLIP.time}. It never arrived.`;

  function step(dt) {
    G.clock += dt; G.t += dt;
    const flying = G.stage === "fly" || G.stage === "road";
    if (flying) {
      G.v = G.go ? Math.min(1, G.v + dt / (17 * F)) : Math.max(0, G.v - dt / (6 * F));     /* launch 17 frames, stop 6 frames */
      G.z = Math.min(1, G.z + G.v * dt / (G.stage === "fly" ? 3.4 : 2.6)); if (G.go && G.z > 0.965) go(false);
      if (!G.go && G.v === 0 && G.z > 0.9) { G.z = 1; const s = G.stage === "fly" ? "cross" : "net"; enter(s); say(s === "cross" ? "The crossing. The slip is on the dark block." : "The copy house is folded up in here."); }
    }
    if (G.stage === "cross") {
      G.yaw *= Math.exp(-dt * 0.6); G.pitch *= Math.exp(-dt * 0.6);
      G.spin += Math.sign(G.face - G.spin) * Math.min(Math.abs(G.face - G.spin), dt / (11 * F));
      const world = faceName() === "WORLD" && Math.abs(G.face - G.spin) < 0.02; G.globe = Math.max(0, Math.min(1, G.globe + (world ? dt / 0.7 : -dt / 0.3)));
    }
    if (G.auto) { G.pull += dt / (12 * F); if (G.pull >= 1) { G.pull = 1; G.auto = false; const to = { cross: "map", desk: "ledger", net: "shop", machine: "times" }[G.stage]; if (to) enter(to); } }
    else if (!G.held && G.pull > 0) G.pull = Math.max(0, G.pull - dt / 0.3);
    switch (G.stage) {
      case "map": if (G.box && G.box.ok && G.clock - G.box.t > 1.1) enter("lock"); break;
      case "lock": if (G.shut && G.shock > 0 && G.clock - G.shock > 0.9) burst(); if (G.open > 0 && G.clock - G.open > 1.3) enter("plan"); break;
      case "plan": if (G.t > 98 * F) { enter("desk"); say("The night desk. The ledger is behind it."); } break;
      case "ledger": if (G.card && G.clock - G.card.t > (G.card.ok ? 1.3 : 1.6)) { if (G.card.ok) { enter("address"); say("Foolscap Copies, 28 Eel Lane, Port Burdock."); } else G.card = null; } break;
      case "times": if (G.card && G.clock - G.card.t > (G.card.ok ? 1 : 1.4)) { if (G.card.ok) enter("page"); else G.card = null; } break;
      case "shop": if (G.found >= 0 && G.clock - G.found > 28 * F) enter("machine"); break;
      case "page": if (G.flung && G.clock - G.flung.t > 15 * F) { if (G.flung.i !== RIGHT) G.page = (G.page + 1) % PAGES.length; G.flung = null; } if (G.kept >= 0 && G.clock - G.kept > 1.2) { enter("device"); say("The box counts what is left to bring. Press its button."); } break;
      case "lift": { const wait = G.shots < 3 ? SHOTS[G.shots] - 5 : 0; G.count = Math.max(wait, G.count - dt * (G.count > 110 ? 42 : 11)); if (G.count <= 0 && G.clock - G.snap > 1) { enter("home"); ring("paper"); say("The fax has arrived. Keep the bread warm for me. The night boat is late, not lost. Nuna."); } break; }
    }
  }

  /* One line that says what to do now. */
  function goal() {
    switch (G.stage) {
      case "fly": return G.z < 0.02 && !G.go ? "A fax for you left a hotel and never arrived. Follow it. Press the picture or Enter to point ahead and fly." : G.go ? "Flying. Press again to raise your hands and stop." : "Stopped. Press the picture or Enter to fly on; drag to look around.";
      case "cross": return G.pull > 0 ? "Pull the globe apart until the map is flat." : faceName() === "WORLD" ? "Take the globe and pull it apart, or press Enter." : faceName() === "START" ? "Enter takes you back to the start. Flick again for the slip." : `The dark block shows the slip: hotel Ten Plumes, room ${SLIP.room}, area code ${SLIP.code}. Flick the violet selector, or press ← →, until the world comes.`;
      case "map": return G.box && G.box.ok ? "Going there." : G.line ? "The line is open. Touch the light on the coast, or press Enter." : `Area code of the hotel, from the slip: ${SLIP.code}. Use the pad or the number keys.${G.code ? " So far: " + G.code : ""}`;
      case "lock": return G.open > 0 ? "Open." : G.shut ? "The door of the hotel is a pyramid. Touch it." : `Put the blocks back. Drag one to its gap; a tap turns it. ${loose().length} left. Keys: N next, T turn, Enter put in.`;
      case "plan": return "The floor plan of the hotel.";
      case "desk": return pullable() ? "The room ledger. Take it with both hands and pull it open, or press Enter." : "Looking for the room ledger.";
      case "ledger": return `Which room sent it? The slip says ${SLIP.room}. Touch its card, or use the arrows and Enter.`;
      case "address": return G.t > 2.6 ? "It went to Foolscap Copies, Port Burdock. Press the picture or Enter to go there." : "Reading the address.";
      case "road": return G.go ? "Flying. Press again to stop." : "Port Burdock is down this street. Press the picture or Enter to fly.";
      case "net": return "The blue net is the copy house, folded. Pull it open, or press Enter.";
      case "shop": return G.found >= 0 ? "Found." : "Where would a lost fax be? Touch the machine that keeps faxes, or use the arrows and Enter.";
      case "machine": return "The memory of the machine is the dark panel. Pull it out, or press Enter.";
      case "times": return `Faxes by date and time. Touch one of ${SLIP.time}, 3 November, or use the arrows and Enter.`;
      case "page": return G.kept >= 0 ? "Found." : "Sweep a page aside to throw it away (← or →). Pull it down, or press Enter, to keep the one from Nuna to Bru.";
      case "device": return "Bring it back. Press the button on the box, or Enter.";
      case "lift": return G.shots >= 3 ? "The key is whole. Coming home." : shown() ? "Now! Close your hand on the picture: tap it or press Enter." : `Three pictures lock the packet, so that only you can open it. Wait for ${["the first", "the second", "the third"][G.shots]}.`;
      case "home": return "The fax has arrived. Press the picture or Enter to follow it again.";
    }
  }
  /* Buttons under the picture: [name, key, action]. */
  function actions() {
    const f = faceName();
    switch (G.stage) {
      case "fly": case "road": return [[G.go ? "Hands up: stop" : "Point: fly", "Enter", "act"], ["Look left", "←", "left"], ["Look right", "→", "right"]];
      case "cross": return [[f === "WORLD" ? "Open the globe" : f === "START" ? "Back to the start" : f === "SLIP" ? "Read the slip" : "Read the signs", "Enter", "act"], ["Flick left", "←", "left"], ["Flick right", "→", "right"]];
      case "map": return [["Touch the map", "Enter", "act"], ["Clear the code", "⌫", "clear"]];
      case "lock": return G.shut || G.open > 0 ? [["Touch the pyramid", "Enter", "act"]] : [["Put it in", "Enter", "act"], ["Turn", "T", "turn"], ["Next block", "N", "next"]];
      case "plan": return [];
      case "desk": case "net": case "machine": return [["Pull it open", "Enter", "act"]];
      case "ledger": case "times": return [["Touch the card", "Enter", "act"], ["Left", "←", "left"], ["Right", "→", "right"], ["Up", "↑", "up"], ["Down", "↓", "down"]];
      case "address": return [["Go there", "Enter", "act"]];
      case "shop": return [["Touch it", "Enter", "act"], ["Another", "→", "right"]];
      case "page": return [["Keep this one", "Enter", "act"], ["Throw left", "←", "left"], ["Throw right", "→", "right"]];
      case "device": return [["Press the button", "Enter", "act"]];
      case "lift": return [["Close your hand", "Enter", "act"]];
      case "home": return [["Follow it again", "Enter", "act"]];
    }
  }
  function side(dx, dy = 0) {
    if (G.stage === "fly" || G.stage === "road") return look(dx * 0.09, -dy * 0.07);
    if (G.stage === "cross") return dx ? flick(dx) : undefined; if (G.stage === "page") return dx ? fling(dx) : undefined; nudge(dx, dy);
  }
  function reset() { G = window.RULES.G = fresh(); ring("enter:fly"); return G; }

  window.RULES = { STAGES, SLIP, SPOT, ADDRESS, ROOMS, TIMES, PAGES, RIGHT, SHOTS, START, FACES, F, TABLE, reset, enter, step, go, look, flick, faceName, pull, letgo, pullable, digit, touchMap, touchLock, take, moveBlock, turnBlock, nextBlock, drop, fits, loose, nudge, side, pick, touchThing, fling, keep, shown, shut, act, goal, actions, slipText, G: null };
  reset();
})();
