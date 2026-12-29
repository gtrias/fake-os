/* The rules of the work, without a page: five lines that hold something, five joints, one box that is on no list. */
const SHIP = (() => {
  const LINES = ["power", "fuel", "cool", "air", "core"];                      // order of the colours in the sounder and of the five squares
  const NAMES = { power: "power", fuel: "fuel", cool: "cooling", air: "air", core: "a hot core" };
  const MASS = 41870, SKIN = 13, SHIFT = 15 * 60;

  const PARTS = {
    air: { kind: "valve", line: "air", name: "VENT WHEEL (AIR)", family: "DOOR", act: "Let the air out", kg: 14, value: 30, text: "Slowly, and by hand. Behind a thin plate, air pushes like a crowd at a door." },
    fuel: { kind: "valve", line: "fuel", name: "FUEL COCK", family: "PORT DRUM", act: "Pump the fuel out", kg: 9, value: 45, text: "The yard takes what is left in the drum. The pump needs the ship's own power." },
    port: { kind: "joint", lines: ["fuel"], name: "PORT JOINT (STEEL)", family: "JOINT", piece: "the port drum", kg: 5300, to: "MILL", value: 610, text: "One arm, four bolts, and the fuel pipe through the middle of it." },
    power: { kind: "valve", line: "power", name: "BREAKER", family: "ROOF", act: "Pull the breaker", kg: 21, value: 80, text: "The fuel pump, the core rods and the cooling all live on this. Pulled too early, everything stops halfway." },
    core: { kind: "valve", line: "core", name: "CORE RODS", family: "TAIL", act: "Lower the rods", kg: 310, value: 2200, text: "The core is hot. The rods need power, and the heat leaves through the cooling. Then it takes a moment." },
    tail: { kind: "joint", lines: ["power", "fuel", "cool", "core"], name: "TAIL JOINT (TITANIUM)", family: "JOINT", piece: "the tail", kg: 18400, to: "SMELTER", value: 3900, text: "Engine and core hang on this ring. Nearly everything in the ship comes through here." },
    starboard: { kind: "joint", lines: ["cool"], name: "STARBOARD JOINT (STEEL)", family: "JOINT", piece: "the starboard drum", kg: 4900, to: "MILL", value: 560, text: "The twin of the other arm. This drum holds the cooling." },
    cool: { kind: "valve", line: "cool", name: "COOLING COCK", family: "STARBOARD DRUM", act: "Drain the cooling", kg: 9, value: 45, text: "It carries the heat of the core away. Not to be opened before the core is cold." },
    plate: { kind: "joint", lines: ["air"], name: "GALLEY PLATE (TIN)", family: "JOINT", piece: "the plate", kg: 90, to: "SMELTER", value: 12, text: "Thin. Somebody has had it open before: the screws do not match." },
    lantern: { kind: "joint", lines: ["power", "air"], name: "LANTERN JOINT (BRASS)", family: "JOINT", piece: "the lantern", kg: 2140, to: "KEEP", value: 1500, text: "Holds the lamp room to the cabin. The lamp cable and the crew's way in run through it." },
    box: { kind: "thing", sort: "unlisted", name: "FLAT TIN BOX", family: "NOT ON THE LIST", act: "Take it", kg: 1, value: 0, text: "On no list. It hangs behind the galley plate on two magnets, where nobody would knock it." },
    kettle: { kind: "thing", sort: "common", name: "KETTLE", family: "GALLEY", kg: 1, value: 2, text: "Dented on the side where it met the table, every time the ship turned." },
    boots: { kind: "thing", sort: "common", name: "SEA BOOTS, SIZE 45", family: "CLOTHES", kg: 2, value: 4, text: "On a ship that never touched the sea." },
    bunks: { kind: "thing", sort: "unit", name: "THREE BUNKS", family: "CABIN", kg: 95, value: 60, text: "The lowest has a reading lamp made of a buoy light, and a clip for a pencil." },
    lamps: { kind: "thing", sort: "cargo", name: "SPARE LAMPS, 24", family: "STORES", kg: 130, value: 480, text: "Packed in straw. Somebody counted them every month and wrote it on the lid." }
  };
  const VALVES = Object.keys(PARTS).filter((k) => PARTS[k].kind === "valve"), JOINTS = Object.keys(PARTS).filter((k) => PARTS[k].kind === "joint"), THINGS = Object.keys(PARTS).filter((k) => PARTS[k].kind === "thing");

  /* What happens when a line is cut while it holds something, and how much of the suit's skin it costs. */
  const HARM = {
    power: [1, "The cable was live. Your visor went dark for a moment, and so did she."],
    fuel: [3, "There was fuel in the pipe. It burnt in one breath."],
    cool: [2, "The cooling was under pressure: a white cloud, hard as gravel."],
    air: [2, "She still held her air. All of it came out at once and took you along."],
    core: [3, "The core was hot. The yard had to turn the big hose on it."]
  };

  /* The people of the watch bill. All of them are adults, and have been told that their old ship is being taken apart. */
  const CREW = [
    { name: "Ada Thorne", what: "master", watch: "8 to 12", now: 71, reply: "Not mine. At half past four I was asleep, as a master should be. Ask who was not." },
    { name: "Joss Merrow", what: "engineer", watch: "12 to 4", now: 58, reply: "I played cards, and only for money. At four I was off, and by five past I was asleep." },
    { name: "Ruben Aske", what: "mate", watch: "4 to 8", now: 66, right: true, reply: "Nineteen years! I went to hospital in the middle of that game, and then she was sold. Please do not move anything. It is Sella's turn." }
  ];
  const LID = "White: me. Black: Sella, at Tarrock Light. By radio, one move a night, at half past four.";
  const LAST = "From Tarrock Light, for whoever found the board: knight to f6. Tell Ruben that I have had time to think about it.";

  const fresh = () => ({
    level: { power: 1, fuel: 1, cool: 1, air: 1, core: 1 }, open: {}, lost: [], known: {}, sounded: false,
    cut: {}, away: {}, cutting: null, live: 0, heat: 0, hot: false, wide: false,
    skin: SKIN, clock: SHIFT, breath: 1, gas: 1, box: "hidden", owner: null, tried: [], over: false, events: [], say: ""
  });

  const gone = (g, id) => (g.cut[id] ?? 0) >= 1;
  const live = (g, id) => PARTS[id].lines.filter((l) => g.level[l] > 0);
  const risk = (g) => LINES.filter((l) => g.level[l] > 0).length;
  const known = (g, id) => !!g.known[id] || !risk(g);                          // a cold ship has no secrets left
  const powered = (g) => g.level.power > 0;
  const progress = (g) => VALVES.filter((l) => !g.level[l]).length * .05 + JOINTS.reduce((s, j) => s + Math.min(1, g.cut[j] ?? 0), 0) * .11 + (g.box === "hidden" ? 0 : .1) + (g.owner ? .1 : 0);
  /* Parts that can be aimed at. The sounder also sees what lies inside. */
  const there = (g, id, tab = null) => {
    const p = PARTS[id], left = { port: ["fuel"], starboard: ["cool"], tail: ["core"] };
    for (const [j, held] of Object.entries(left)) if (held.includes(id) && gone(g, j)) return false;   // the handle left with its piece
    if (id === "box") return g.box === "hidden" && (gone(g, "plate") || tab === "loose");
    if (p.kind === "thing") return tab === "loose";
    if (gone(g, id)) return false;
    return !tab || (tab === "loose" ? false : tab === "frame" ? p.kind === "joint" : true);
  };
  const list = (g, tab = null) => Object.keys(PARTS).filter((id) => there(g, id, tab));

  /* What the big button does with a part: its words, and whether it does anything. */
  const offer = (g, id) => {
    const p = PARTS[id];
    if (p.kind === "joint") {
      if (g.cutting === id) return { label: "Stop the torch", can: true };
      const n = live(g, id).length;
      return { label: !known(g, id) ? "Cut without looking" : n ? "Cut it live" : g.cut[id] ? "Go on cutting" : "Cut", can: true, danger: !known(g, id) || n > 0 };
    }
    if (id === "box") return gone(g, "plate") ? { label: p.act, can: true } : { label: "Behind the plate", can: false };
    if (p.kind === "thing") return { label: "Goes with the cabin", can: false };
    if (id === "power") return g.lost.includes("power") ? { label: "The cable is dead", can: false } : !powered(g) && !g.level.core && !g.level.fuel ? { label: "Off", can: false } : { label: powered(g) ? p.act : "Put it back in", can: true };
    if (!g.level[id]) return { label: id === "core" ? "The core is cold" : "Empty", can: false };
    if (g.open[id]) return { label: id === "core" ? "Cooling down" : stuck(g, id) ? "The pump has stopped" : "Running out", can: false };
    return { label: p.act, can: true };
  };
  const stuck = (g, l) => l === "fuel" && g.open.fuel && !powered(g) && !g.lost.includes("power");

  const act = (g, id) => {
    const p = PARTS[id], o = offer(g, id);
    if (!there(g, id) || !o.can) return g.say = p.kind === "valve" ? status(g, id) : p.text;
    if (p.kind === "joint") {
      if (g.cutting) { g.cutting = null; return g.say = "The torch is out."; }
      if (g.hot) return g.say = "The torch is too hot. Give it a moment.";
      g.cutting = id; g.events.push({ type: "torch", id });
      return g.say = o.danger ? "Cutting. You do not know her as well as you should." : "Cutting. Nothing in this joint pushes back.";
    }
    if (id === "box") { g.box = "taken"; g.events.push({ type: "box" }); return g.say = "It comes off its magnets with a click."; }
    if (id === "power") {
      g.level.power = powered(g) ? 0 : 1; g.events.push({ type: "switch", on: powered(g) });
      if (powered(g)) return g.say = "The lamp in the lantern comes back, and the pumps with it.";
      if (stuck(g, "fuel") && g.level.fuel) return g.say = "She goes quiet, and the pump too. There is still fuel in the pipe: put the breaker back in.";
      if (g.level.core) return g.say = g.open.core ? "She goes quiet. Without the cooling pump, the core takes three times as long." : "She goes quiet. But the rods are still up, and they need power.";
      return g.say = "She goes quiet. The lamp in the lantern was the last thing to go out.";
    }
    if (id === "core" && !powered(g) && !g.lost.includes("power")) return g.say = "The rods do not move: the breaker is out.";
    if (id === "fuel" && !powered(g) && !g.lost.includes("power")) return g.say = "The pump does not turn: the breaker is out.";
    if (id === "cool" && g.level.core) return g.say = g.open.core ? "Not yet: the core is still giving off heat." : "The cock is pinned while the core is hot. Lower the rods first.";
    g.open[id] = true; g.events.push({ type: "open", id });
    return g.say = { core: "The rods go down. Now the cooling carries the heat away.", fuel: "The pump turns. The yard's hose fills.", cool: "The cooling runs out into the yard's tank.", air: "A long breath, and she gets quieter." }[id];
  };
  const status = (g, id) => {
    const l = Math.round(g.level[id] * 100);
    if (id === "power") return g.lost.includes("power") ? "The cable was cut live. Nothing runs through it now." : "The breaker is out, and nothing on board needs it any more.";
    if (!g.level[id]) return id === "core" ? "The core is cold. The cooling is not needed any more." : `No ${NAMES[id]} left in the ship.`;
    if (stuck(g, id)) return `The pump has stopped with ${l}% left. It needs the breaker.`;
    return g.open[id] ? (id === "core" ? `Still ${l}% of its heat.` : `Still ${l}% left.`) : PARTS[id].text;
  };

  const away = (g, id) => {
    const held = live(g, id), p = PARTS[id], piece = p.piece[0].toUpperCase() + p.piece.slice(1);
    g.away[id] = 0; g.events.push({ type: "cut", id, held });
    if (!held.length) return g.say = `A cold cut. ${piece} swings away, to the ${p.to.toLowerCase()}.`;
    g.live++;
    for (const l of held) { g.level[l] = 0; g.lost.push(l); g.skin = Math.max(2, g.skin - HARM[l][0]); }
    return g.say = held.length > 1 ? `Inside there were still ${held.slice(0, -1).map((l) => NAMES[l]).join(", ")} and ${NAMES[held.at(-1)]}. You wake up at the other side of the yard, with less skin on your suit.` : HARM[held[0]][1];
  };

  /* Seconds that a line needs to run empty; three times as long by hand, or without the cooling pump. */
  const RUN = { core: 9, fuel: 6, cool: 5, air: 6 }, CUT = { narrow: [3, .15], wide: [1.5, .5] };
  const tick = (g, dt) => {
    if (g.over) return;
    g.clock = Math.max(0, g.clock - dt); g.breath = Math.max(.3, g.breath - dt / 1500); g.gas = Math.max(.25, g.gas);
    for (const l of Object.keys(RUN)) if (g.open[l] && g.level[l] > 0 && !stuck(g, l)) {
      const slow = (l === "fuel" && !powered(g)) || (l === "core" && (!powered(g) || !g.level.cool));
      const left = g.level[l] - dt / RUN[l] / (slow ? 3 : 1); g.level[l] = left > 1e-6 ? left : 0;
      if (!g.level[l]) { g.events.push({ type: "empty", id: l }); g.say = l === "core" ? "The core is cold. Now the cooling can go." : `The ${NAMES[l]} is out. In the sounder its pipes are hollow now.`; }
    }
    if (g.cutting) {
      const id = g.cutting, [time, heat] = CUT[g.wide ? "wide" : "narrow"];
      g.cut[id] = Math.min(1, (g.cut[id] ?? 0) + dt / time); g.heat = Math.min(1, g.heat + heat * dt);
      if (g.cut[id] >= 1) { g.cutting = null; away(g, id); }
      else if (g.heat >= 1) { g.cutting = null; g.hot = true; g.say = "The torch is too hot and goes out. Give it a moment."; }
    } else { g.heat = Math.max(0, g.heat - .16 * dt); if (g.heat < .35) g.hot = false; }
    for (const id of Object.keys(g.away)) if (g.away[id] < 1) { g.away[id] = Math.min(1, g.away[id] + dt / 5.5); if (g.away[id] >= 1) g.events.push({ type: "home", id }); }
  };
  const moving = (g) => !!g.cutting || g.heat > 0 || Object.values(g.away).some((t) => t < 1) || Object.keys(RUN).some((l) => g.open[l] && g.level[l] > 0 && !stuck(g, l));

  /* Looking at a joint through the sounder tells what is in it. */
  const look = (g, id) => { g.sounded = true; if (id && PARTS[id].kind === "joint") g.known[id] = true; };
  const give = (g, i) => { const who = CREW[i]; g.tried.push(i); if (who.right) { g.owner = who.name; g.events.push({ type: "given" }); } return who.reply; };
  const cuts = (g) => JOINTS.filter((j) => gone(g, j)).length;
  const finish = (g) => { if (!g.over && cuts(g) === JOINTS.length && g.owner && Object.values(g.away).every((t) => t >= 1)) { g.over = true; g.events.push({ type: "over" }); } return g.over; };

  const goal = (g) => {
    if (g.over) return "WENDLETRAP is apart, and the board is on its way home";
    if (!g.sounded) return "Look through her before you cut";
    if (cuts(g) === JOINTS.length) return g.box === "hidden" ? "One thing is left: the box behind the plate" : g.owner ? "The last piece is on its way" : "Find out whose board it is";
    const n = risk(g), m = JOINTS.length - cuts(g), many = (k, what) => `${["no", "one", "two", "three", "four", "five"][k]} ${what}${k > 1 ? "s" : ""}`, first = (s) => s[0].toUpperCase() + s.slice(1);
    return n ? `${first(many(n, "line"))} to empty, ${many(m, "joint")} to cut` : `She is cold: ${many(m, "joint")} to cut`;
  };
  /* The next thing a careful hand would do. */
  const hint = (g) => {
    const on = (id, say) => ({ id, say });
    if (!g.sounded) return on(null, "Raise the sounder: it shows what runs inside. Filled means that it still holds something.");
    if (g.level.core && !g.open.core) return powered(g) || g.lost.includes("power") ? on("core", "The core first. It needs power for the rods, and the cooling for the heat.") : on("power", "The rods need power. Put the breaker back in.");
    if (g.level.fuel && !g.open.fuel) return powered(g) || g.lost.includes("power") ? on("fuel", "The fuel, while there is power for the pump.") : on("power", "The pump needs power. Put the breaker back in.");
    if (stuck(g, "fuel") && g.level.fuel) return on("power", "The pump has stopped. Put the breaker back in.");
    if (g.level.air && !g.open.air) return on("air", "The air can go at any time: a wheel, by hand.");
    if (g.level.cool && !g.open.cool) return g.level.core ? on("core", "Wait until the core is cold. Then the cooling can go.") : on("cool", "The core is cold, so the cooling can go.");
    if (g.level.fuel) return on("fuel", "The fuel is still running out.");
    if (powered(g)) return on("power", "Nothing needs power any more. Pull the breaker.");
    const j = JOINTS.find((id) => !gone(g, id) && !live(g, id).length);
    if (g.box === "hidden" && gone(g, "plate")) return on("box", "Behind the plate there is a box that is on no list.");
    if (j) return on(j, risk(g) ? "Nothing in this joint pushes back any more. Cut it." : "All lines are empty. This joint can be cut.");
    if (risk(g)) return on(VALVES.find((l) => g.level[l]), "It is still running out. A moment.");
    return on(null, g.owner ? "The last piece is on its way." : "The lid says when he played. The watch bill says who was awake.");
  };
  return { LINES, PARTS, VALVES, JOINTS, THINGS, CREW, LID, LAST, HARM, MASS, SKIN, fresh, gone, live, risk, known, progress, there, list, offer, act, status, tick, moving, look, give, cuts, finish, goal, hint };
})();
if (typeof module !== "undefined") module.exports = SHIP;
