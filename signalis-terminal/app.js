/* HOARFROST: one night at the relay post. The rules are in rules.js and the pictures in the files of the machines;
   here are the visitor's hands, the clock and the words. */
const HOARFROST = (() => {
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), slim = matchMedia("(max-width: 700px)");
  const ORDER = ["board", "boot", "cards", "store", "lock", "cab"];
  const list = (a) => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`;

  /* On a narrow screen: pieces of the picture, [x, y, width, height, twelfths of the width]. */
  const PIECES = {
    board: [[492, 60, 82, 62, 6], [492, 137, 82, 62, 6], [208, 82, 268, 218, 12], [466, 202, 108, 110, 7], [92, 240, 78, 110, 5]],
    boot: [[58, 58, 350, 240, 12]],
    cards: [[88, 34, 192, 142, 12], [140, 66, 98, 64, 12], [176, 130, 94, 20, 12], [340, 226, 270, 86, 12]],
    store: [[290, 0, 300, 322, 12], [70, 76, 184, 144, 5], [100, 250, 112, 104, 7]],
    lock: [[336, 8, 266, 114, 12], [340, 108, 170, 80, 12], [292, 186, 176, 166, 7], [484, 174, 116, 104, 5]],
    cab: [[253, 166, 134, 98, 12], [138, 194, 76, 54, 6], [426, 194, 76, 54, 6], [354, 210, 30, 54, 6], [298, 300, 46, 40, 6], [80, 74, 124, 78, 12]]
  };

  const TEXT = {
    board: { name: "1. Fuse board", goal: () => `Bring rail A to ${S.night.board.want[0]} volts and rail B to ${S.night.board.want[1]}, then pull the red lever.`, note: "Elna’s note: “The current runs from left to right. In a column that is on, a coil adds its volts, striped resistors halve, and the round contacts make A and B change places. The order matters.”" },
    boot: { name: "2. The computer wakes up", goal: () => "Read what HOARFROST needs tonight. The stores ask for a card with a number.", note: "Elna’s note: “It talks to itself for seven seconds. Let it.”" },
    cards: { name: "3. Card desk", goal: () => S.cards.phase === "empty" ? "Put a blank card in the slot." : `Set the dots so that the five figures say ${S.night.code.join(" ")}, then print the card.`, note: "Elna’s note: “In every column the top dot is worth 4, the middle one 2 and the bottom one 1.”" },
    store: { name: "4. Store under the snow", goal: () => `Steer the yellow carriage to shelf ${S.night.store.goal[0] + 1}, box ${S.night.store.goal[1] + 1}, and press the middle key.`, note: "Elna’s note: “Parcels that stick out stop the carriage. Go around them.”" },
    lock: { name: "5. Lock of the tractor hall", goal: () => "Move the four pins until every dark joint lies on the white line. LISTEN takes a new picture.", note: "Elna’s note: “The picture is always the last echo. Move first, listen after.”" },
    cab: { name: "6. Cab of the snow tractor", goal: () => S.done.cab ? "The tractor feeds the relay post." : "Turn the knobs until the tractor’s wave is the wave of the line, then press JOIN.", note: "Elna’s note: “Its engine can light the whole post. Speed is how many waves, lift is how high, place is where they begin.”" }
  };

  let S, clock = 0, last = null, timers = [], dirty = true, panes = [], shape = "", backs = new Map();
  const picture = KIT.make(), sheet = document.createElement("canvas"); sheet.width = KIT.W; sheet.height = KIT.H;
  const ink = sheet.getContext("2d"), image = ink.createImageData(KIT.W, KIT.H);

  const after = (seconds, what, tag = "") => { timers.push({ at: clock + seconds, what, tag }); };
  const forget = (tag) => { timers = timers.filter((t) => t.tag !== tag); };
  const say = (words, bad = false) => { S.said = words; $("say").textContent = words; $("say").classList.toggle("bad", bad); };

  function start(seed = Math.floor(Math.random() * 1e6)) {
    const night = RULES.night(seed); timers = []; backs = new Map();
    S = {
      night, at: "board", open: 1, done: {}, helps: 0, asked: "", said: "", fuzz: 0,
      board: { on: Array(RULES.COLUMNS).fill(false), show: [RULES.START, RULES.START], up: false }, boot: { from: null, all: false },
      cards: { phase: "empty", dots: Array.from({ length: 5 }, () => [false, false, false]), pick: "set", wrong: false, slide: 0 },
      store: { at: [...night.store.start], took: false, press: null }, lock: { set: [...night.pins.start], seen: [...night.pins.start], light: 1, open: false, press: null, look: false },
      cab: { set: { ...night.wave.start }, awake: 1, joined: false, rooms: 1, thaw: 0, lamps: false, press: null }
    };
    go("board"); say("The post is dark. Only the battery is alive: 160 volts on both rails.");
  }

  /* From machine to machine */
  function go(name, first = false) {
    if (ORDER.indexOf(name) >= S.open) return;
    const moved = S.at !== name; S.at = name; S.asked = ""; forget("scene"); shape = "";
    if (moved && !calm.matches) { S.fuzz = 1; after(.25, () => { S.fuzz = 0; dirty = true; }, "scene"); sound("fuzz"); }
    if (name === "boot" && S.boot.from === null) { S.boot.from = clock; S.boot.all = calm.matches; }
    if (name === "lock") light();
    if (name === "cab" && first && !calm.matches) { S.cab.awake = 0; for (let i = 1; i <= 5; i++) after(.25 + i * .1, () => { S.cab.awake = i / 5; dirty = true; }, "scene"); }
    if (name === "cab" && S.cab.joined && S.cab.thaw < 1) dawn();
    words(); layout(); focus();
  }
  const FIRST = { board: "sw0", boot: "next", cards: () => S.cards.phase === "empty" ? "slot" : "dot00", store: "take", lock: "look", cab: "speed-" };
  function focus() { const id = S.done[S.at] || S.at === "boot" ? "next" : typeof FIRST[S.at] === "function" ? FIRST[S.at]() : FIRST[S.at]; (spot(id) ?? $(id))?.focus({ preventScroll: slim.matches ? id !== "next" : true }); }
  const spot = (id) => panes.flatMap((p) => p.spots).find((b) => b.dataset.id === id);

  function finish(words_) {
    S.done[S.at] = true; S.open = Math.max(S.open, ORDER.indexOf(S.at) + 2); say(words_); words(); label(); sound("done");
    const b = $("next"); b.focus({ preventScroll: !slim.matches });
  }
  const NEXT = { board: "See the computer wake up", boot: "Go to the card desk", cards: "Take the card to the store", store: "Take the key to the lock", lock: "Climb into the tractor", cab: "Another night" };
  function onward() {
    if (S.at === "boot" && !S.done.boot) { S.boot.all = true; dirty = true; ready(); return; }
    if (S.at === "cab") { start(); return; }
    go(ORDER[ORDER.indexOf(S.at) + 1], !S.done[ORDER[ORDER.indexOf(S.at) + 1]]);
    const hello = { boot: "Battery power is on the net. The computer wakes up.", cards: "The desk has power. A blank card lies next to the slot.", store: `Card accepted. The carriage stands at shelf ${S.store.at[0] + 1}, box ${S.store.at[1] + 1}.`, lock: "The yellow key is in the lock, with no teeth cut yet.", cab: "The cut key turns the starter. The engine runs, but not yet in step with the line." }[S.at];
    if (!S.done[S.at]) say(hello);
  }

  function words() {
    const t = TEXT[S.at]; $("name").textContent = t.name; $("goal").textContent = t.goal(); $("note").textContent = t.note;
    const { night, done } = S, bag = [done.boot && !done.cards && `the card number ${night.code.join("")}`, done.cards && !done.store && `the card for shelf ${night.store.goal[0] + 1}, box ${night.store.goal[1] + 1}`, done.store && !done.lock && "a yellow key, not cut", done.lock && `a yellow key, cut ${night.pins.goal.join("-")}`].filter(Boolean);
    $("bag").textContent = `You carry: ${list(["a torch", ...bag])}.`;
    const n = $("next"), boot = S.at === "boot" && !done.boot; n.hidden = !(done[S.at] || boot); n.textContent = boot ? "Show it all now" : NEXT[S.at]; if (S.at === "cab" && S.cab.thaw < 1) n.hidden = true;
    $("help").hidden = Boolean(done[S.at]) || S.at === "boot";
    ORDER.forEach((name, i) => { const b = $(`tab-${name}`); b.disabled = i >= S.open; b.setAttribute("aria-selected", String(name === S.at)); });
  }

  /* 1. Board */
  function flip(i) {
    const B = S.board; if (S.done.board) return; B.on[i] = !B.on[i]; forget("reader"); sound("click"); B.up = false; settle();
    const [a, b] = RULES.run(S.night.board.columns, B.on), [p, q] = S.night.board.want;
    say(`Switch ${i + 1} ${B.on[i] ? "on" : "off"}. A ${a}, wanted ${p}. B ${b}, wanted ${q}.${a === p && b === q ? " Both are right: pull the lever." : ""}`);
  }
  /* The readers change at once with a click and are quiet within half a second. */
  function settle() {
    const B = S.board, now = RULES.run(S.night.board.columns, B.on); dirty = true;
    if (calm.matches) { B.show = now; return; } B.move = { from: B.show, to: now, since: clock };
  }
  function needles() { const { from, to, since } = S.board.move; S.board.show = to.map((v, i) => RULES.needle(from[i], v, clock - since)); if (S.board.show.every((v, i) => v === to[i])) S.board.move = null; dirty = true; }
  function drift() {
    if (!calm.matches && S.at === "board" && !S.board.move) { const now = RULES.run(S.night.board.columns, S.board.on), one = Math.floor(clock) % 2; S.board.show = now.map((v, i) => v + (i === one ? 1 : 0)); dirty = true; after(.25, () => { S.board.show = now; dirty = true; }, "reader"); }
    after(2.6, drift, "drift");
  }
  function pull() {
    const B = S.board, now = RULES.run(S.night.board.columns, B.on); if (S.done.board) return; B.up = true; dirty = true;
    if (now.every((v, i) => v === S.night.board.want[i])) { sound("power"); finish("The main switch holds. Lamps come on along the corridor."); return; }
    sound("trip"); say(`The lever jumps back: A is ${now[0]} and must be ${S.night.board.want[0]}, B is ${now[1]} and must be ${S.night.board.want[1]}.`, true); after(calm.matches ? 0 : .35, () => { B.up = false; dirty = true; }, "lever");
  }

  /* 2. Start */
  const ready = () => { if (S.done.boot) return; finish(`HOARFROST is awake. The stores want a card with the number ${S.night.code.join(" ")}.`); };

  /* 3. Cards */
  function insert() {
    const C = S.cards; if (C.phase !== "empty") return; C.phase = "slide"; sound("slide"); say("The desk takes the card.");
    const end = () => { C.slide = 1; C.phase = "dots"; dirty = true; words(); layout(); spot("dot00")?.focus({ preventScroll: true }); };
    if (calm.matches) { end(); return; } for (let i = 1; i < 5; i++) after(i * .1, () => { C.slide = i / 5; dirty = true; }, "scene"); after(.5, end, "scene"); dirty = true;
  }
  const figures = () => S.cards.dots.map(RULES.figure);
  function dot(c, r) { const C = S.cards; if (C.phase !== "dots") return; C.wrong = false; C.dots[c][r] = !C.dots[c][r]; dirty = true; sound("tick"); const f = figures(), right = f.join() === S.night.code.join(); C.pick = right ? "print" : "set"; label(); say(`The card says ${f.join(" ")}.${right ? " That is the number: print it." : ""}`); }
  function print() {
    const C = S.cards; if (C.phase !== "dots") return;
    if (figures().join() !== S.night.code.join()) { C.wrong = true; dirty = true; sound("trip"); say(`The desk does not know ${figures().join(" ")}. The number is ${S.night.code.join(" ")}.`, true); forget("wrong"); after(1.6, () => { C.wrong = false; dirty = true; }, "wrong"); return; }
    C.phase = "done"; dirty = true; sound("print"); finish(`Printed. The card opens the store and names shelf ${S.night.store.goal[0] + 1}, box ${S.night.store.goal[1] + 1}.`);
  }

  /* 4. Store */
  const blocked = () => Object.fromEntries(Object.entries(RULES.WAYS).map(([k, [dy, dx]]) => [k, !RULES.free(S.night.store, S.store.at[0] + dy, S.store.at[1] + dx)]));
  function steer(way) {
    const T = S.store; if (S.done.store) return; tap(T, way);
    if (blocked()[way]) { sound("trip"); say(`Something is in the way ${{ up: "above", down: "below", left: "on the left", right: "on the right" }[way]}.`, true); return; }
    const [dy, dx] = RULES.WAYS[way]; T.at = [T.at[0] + dy, T.at[1] + dx]; sound("rail"); label();
    say(`Shelf ${T.at[0] + 1}, box ${T.at[1] + 1}.${T.at.join() === S.night.store.goal.join() ? " This is the box: press the middle key." : ""}`);
  }
  function take() { const T = S.store; if (S.done.store) return; tap(T, "take"); if (T.at.join() !== S.night.store.goal.join()) { sound("trip"); say(`Not this one. The card says shelf ${S.night.store.goal[0] + 1}, box ${S.night.store.goal[1] + 1}.`, true); return; } T.took = true; sound("done"); finish("In the box lies a long yellow key without teeth, and a label: tractor hall."); }
  const tap = (where, id) => { where.press = id; dirty = true; forget("press"); after(.14, () => { where.press = null; dirty = true; }, "press"); };

  /* 5. Lock: the picture is bright at the echo and dims in half a second. */
  function light() { const L = S.lock; forget("echo"); L.light = calm.matches ? .7 : 1; if (!calm.matches) for (let i = 1; i <= 5; i++) after(i * .1, () => { L.light = 1 - i * .09; dirty = true; }, "echo"); dirty = true; }
  function lift(i, by) { const L = S.lock; if (S.done.lock) return; tap(L, [i, by]); const v = L.set[i] + by; if (v < RULES.LOW || v > RULES.HIGH) { sound("trip"); say(`Pin ${i + 1} goes no further.`, true); return; } L.set[i] = v; sound("tick"); say(`Pin ${i + 1} ${by > 0 ? "up" : "down"}. LISTEN shows where it is now.`); label(); }
  function listen() {
    const L = S.lock; if (S.done.lock) return; L.seen = [...L.set]; L.look = true; after(.14, () => { L.look = false; dirty = true; }, "press"); light(); sound("ping");
    const off = L.set.map((v, i) => S.night.pins.goal[i] - v);
    if (off.every((v) => !v)) { L.open = true; sound("power"); finish("All four joints are on the line. The key turns, and it is cut for the tractor too."); return; }
    say(off.map((v, i) => v ? `Pin ${i + 1}: joint ${v > 0 ? "below" : "above"} the line` : `Pin ${i + 1}: on the line`).join(". ") + "."); label();
  }

  /* 6. Cab */
  function turn(k, by) { const C = S.cab; if (S.done.cab) return; tap(C, `${k}${by > 0 ? "+" : "-"}`); const [a, z] = RULES.KNOBS[k]; C.set[k] = k === "shift" ? (C.set[k] + by + 8) % 8 : Math.max(a, Math.min(z, C.set[k] + by)); sound("tick"); label(); say(same() ? "The two waves are one. Press JOIN." : `${KNOB[k]} ${C.set[k]}. ${unlike()}`); }
  const KNOB = { speed: "Speed", lift: "Lift", shift: "Place" };
  const same = () => Object.keys(KNOB).every((k) => S.cab.set[k] === S.night.wave.goal[k]);
  function unlike() { const { set } = S.cab, { goal } = S.night.wave; return set.speed !== goal.speed ? `The line has ${set.speed < goal.speed ? "more" : "fewer"} waves.` : set.lift !== goal.lift ? `The line’s wave is ${set.lift < goal.lift ? "higher" : "lower"}.` : "The line’s wave begins at another place."; }
  function join() { const C = S.cab; if (S.done.cab) return; if (!same()) { sound("trip"); say(`The breaker opens again. ${unlike()}`, true); return; } C.joined = true; S.done.cab = true; sound("power"); say("Joined. The engine pulls, and the line takes it."); words(); dawn(); }
  function dawn() {
    const C = S.cab, end = () => { C.rooms = 5; C.thaw = 1; C.lamps = true; dirty = true; sound("done"); say(`White Lea has power again. Heat in every room, ice off the glass, and the snow gauges report. ${S.helps ? `You asked for help ${S.helps === 1 ? "once" : `${S.helps} times`}.` : "You did it without help."}`); words(); $("next").focus({ preventScroll: !slim.matches }); };
    forget("dawn"); if (calm.matches) { end(); return; }
    for (let i = 1; i <= 8; i++) after(i * .4, () => { C.thaw = Math.max(C.thaw, i / 9); C.rooms = Math.min(5, 1 + Math.floor(i / 2)); dirty = true; }, "dawn"); after(3.6, end, "dawn");
  }

  /* Help: first a thought, then the next step. */
  function help() {
    const again = S.asked === S.at; S.asked = S.at; S.helps++; const { night } = S;
    if (S.at === "board") {
      const { answer, columns } = night.board, i = answer.findIndex((v, k) => v !== S.board.on[k]);
      return say(i < 0 ? "Both readers are right. Pull the red lever." : again ? `Switch ${i + 1} must be ${answer[i] ? "on" : "off"}.` : `${answer.filter(Boolean).length} switches are on in the answer, and number ${columns.findIndex((c) => c.cross) + 1}, with the round contacts, is one of them. Start from the wanted volts and work back from the right.`);
    }
    if (S.at === "cards") { if (S.cards.phase === "empty") return say("Press the slot of the printer, at the right."); const i = figures().findIndex((v, k) => v !== night.code[k]), n = night.code[i]; return say(i < 0 ? "The number is right. Press PRINT CARD." : `Figure ${i + 1} is ${n}: ${RULES.WORTH.filter((w) => n & w).join(" + ")}. Light only the ${list(["top", "middle", "bottom"].filter((_, k) => n & RULES.WORTH[k]))} dot${[1, 2, 4].includes(n) ? "" : "s"} of column ${i + 1}.`); }
    if (S.at === "store") { const steps = RULES.far(night.store), [r, c] = S.store.at, here = steps.get(RULES.cell(r, c)); if (!here) return say("You are there. Press the middle key."); const way = Object.entries(RULES.WAYS).find(([, [dy, dx]]) => RULES.free(night.store, r + dy, c + dx) && steps.get(RULES.cell(r + dy, c + dx)) === here - 1)[0]; return say(`${here} steps to go. Next: ${way}.`); }
    if (S.at === "lock") { const i = night.pins.goal.findIndex((v, k) => v !== S.lock.set[k]); if (i < 0) return say("All pins are in place. Press LISTEN."); const n = night.pins.goal[i] - S.lock.set[i]; return say(`Pin ${i + 1}: ${n > 0 ? "up" : "down"} ${Math.abs(n)} step${Math.abs(n) > 1 ? "s" : ""}.`); }
    const { set } = S.cab, { goal } = night.wave, k = Object.keys(KNOB).find((q) => set[q] !== goal[q]); if (!k) return say("The waves are one. Press JOIN."); return say(again ? `${KNOB[k]} must be ${goal[k]}. It is ${set[k]}.` : `Begin with the speed: count the waves on the left glass, then the lift, then the place. ${unlike()}`);
  }

  /* What can be pressed, and what it is called */
  const DO = (id) => {
    if (id.startsWith("sw")) return flip(Number(id[2])); if (id === "main") return pull(); if (id === "slot") return insert(); if (id.startsWith("dot")) return dot(Number(id[3]), Number(id[4])); if (id === "print") return print();
    if (id in RULES.WAYS) return steer(id); if (id === "take") return take(); if (/^(up|down)\d$/.test(id)) return lift(Number(id.at(-1)), id.startsWith("up") ? 1 : -1); if (id === "look") return listen(); if (id === "join") return join(); return turn(id.slice(0, -1), id.endsWith("+") ? 1 : -1);
  };
  const partName = (p) => p.kind === "coil" ? `adds ${p.volts}` : "halves";
  function describe(id) {
    const { night } = S; if (id.startsWith("sw")) { const c = night.board.columns[id[2]]; return [`Switch ${Number(id[2]) + 1}: ${c.cross ? "A and B change places" : `A ${partName(c.a)}, B ${partName(c.b)}`}`, S.board.on[id[2]]]; }
    if (id.startsWith("dot")) return [`Figure ${Number(id[3]) + 1}, dot worth ${RULES.WORTH[id[4]]}`, S.cards.dots[id[3]][id[4]]];
    if (/^(up|down)\d$/.test(id)) return [`Pin ${Number(id.at(-1)) + 1} ${id.startsWith("up") ? "up" : "down"}`]; if (/[+-]$/.test(id)) { const k = id.slice(0, -1); return [`${KNOB[k]} ${id.endsWith("+") ? "up" : "down"}, now ${S.cab.set[k]}`]; }
    return [{ main: "Main lever", slot: "Slot of the card printer", print: "Print card", up: "Carriage up", down: "Carriage down", left: "Carriage left", right: "Carriage right", take: "Take what is in this box", look: "Listen: new picture of the pins", join: "Join the tractor to the line" }[id]];
  }
  const NOW = { board: () => BOARD.spots(), boot: () => [], cards: () => CARDS.spots().filter((s) => S.cards.phase === "done" ? false : (s.id === "slot") === (S.cards.phase !== "dots")), store: () => STORE.spots(), lock: () => LOCK.spots(), cab: () => CAB.spots() };
  function label() { for (const p of panes) for (const b of p.spots) { const [name, on] = describe(b.dataset.id); b.setAttribute("aria-label", name); if (on !== undefined) b.setAttribute("aria-pressed", String(on)); b.disabled = Boolean(S.done[S.at]); } dirty = true; }

  /* One picture on a wide screen, pieces of it on a narrow one. A spot goes to the last piece that shows it whole. */
  function layout() {
    const now = NOW[S.at](), key = `${S.at} ${slim.matches} ${now.map((s) => s.id)}`; if (key === shape) return; shape = key;
    const held = document.activeElement?.dataset?.id, pieces = slim.matches ? PIECES[S.at] : [[0, 0, KIT.W, KIT.H, 12]];
    panes = pieces.map(([x, y, w, h, span]) => { const box = document.createElement("div"), canvas = document.createElement("canvas"); box.className = "pane"; box.style.setProperty("--span", span); canvas.setAttribute("aria-hidden", "true"); /* A browser short of memory may empty a canvas: draw it again. */
      canvas.addEventListener("contextrestored", () => { dirty = true; }); box.append(canvas); return { x, y, w, h, box, canvas, spots: [] }; });
    for (const { id, at: [x, y, w, h] } of now) {
      const cx = x + w / 2, cy = y + h / 2, p = panes.findLast((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h) ?? panes[0], b = document.createElement("button");
      b.type = "button"; b.className = "spot"; b.dataset.id = id; Object.assign(b.style, { left: `${(x - p.x) / p.w * 100}%`, top: `${(y - p.y) / p.h * 100}%`, width: `${w / p.w * 100}%`, height: `${h / p.h * 100}%` });
      b.addEventListener("click", () => DO(id)); if (id === "print") for (const [e, v] of [["focus", "print"], ["blur", "set"], ["pointerenter", "print"], ["pointerleave", "set"]]) b.addEventListener(e, () => { S.cards.pick = v; dirty = true; });
      p.box.append(b); p.spots.push(b);
    }
    $("stage").replaceChildren(...panes.map((p) => p.box)); label(); size(); if (held) spot(held)?.focus({ preventScroll: true });
  }
  function size() { for (const p of panes) { const k = Math.max(1, Math.min(8, Math.ceil((p.box.clientWidth || p.w) * (devicePixelRatio || 1) / p.w))); if (p.canvas.width !== p.w * k) { p.canvas.width = p.w * k; p.canvas.height = p.h * k; } } dirty = true; }

  const back = (key, make) => { if (!backs.has(key)) { if (backs.size > 8) backs.delete(backs.keys().next().value); backs.set(key, make()); } return backs.get(key); };
  function paint() {
    const { night } = S, b = picture;
    if (S.at === "board") { KIT.copy(back("board", () => BOARD.back(night)), b); BOARD.draw(b, { ...S.board, lamp: S.done.board ? .5 : 0 }); }
    else if (S.at === "boot") { KIT.rect(b, 0, 0, KIT.W, KIT.H, 0); const t = S.boot.all || S.done.boot ? BOOT.END : clock - S.boot.from; BOOT.draw(b, { t, code: night.code, torn: !calm.matches && !S.boot.all && t > 6.75 && t < BOOT.END ? 1 + Math.floor(t * 8) : 0 }); }
    else if (S.at === "cards") { KIT.copy(back("cards", CARDS.back), b); CARDS.draw(b, { ...S.cards, phase: S.cards.phase === "slide" ? "empty" : S.cards.phase, code: night.code, goal: night.store.goal }); }
    else if (S.at === "store") { KIT.copy(back("store", () => STORE.back(night.store)), b); STORE.draw(b, { ...S.store, store: night.store, blocked: blocked() }); }
    else if (S.at === "lock") { KIT.copy(back("lock", LOCK.back), b); LOCK.draw(b, { ...S.lock, goal: night.pins.goal }); }
    else { const C = S.cab, bare = back("cab", CAB.back); KIT.copy(back(`glass ${C.thaw} ${C.lamps}`, () => { const g = KIT.copy(bare, KIT.make()); CAB.glass(g, C.thaw, C.lamps); return g; }), b); CAB.draw(b, { ...C, goal: night.wave.goal }); }
    if (S.fuzz) fuzz(b);
    image.data.set(b.d); ink.putImageData(image, 0, 0);
    for (const p of panes) { const c = p.canvas.getContext("2d"); c.imageSmoothingEnabled = false; c.drawImage(sheet, p.x, p.y, p.w, p.h, 0, 0, p.canvas.width, p.canvas.height); }
  }
  /* A quarter of a second of torn colour between two machines, as in the trailers. Never with less motion. */
  function fuzz(b) { const s = Math.floor(clock * 12); for (let y = 0; y < b.h; y++) { const band = KIT.grain(Math.floor(y / 9), s, 5); for (let x = 0; x < b.w; x++) { const i = (y * b.w + x) * 4, g = KIT.grain(x >> 1, y, s) * 70; b.d[i] = b.d[i] * .45 + g * (band > .7 ? 1.3 : .5); b.d[i + 1] = b.d[i + 1] * .45 + g * (band < .3 ? 1.1 : .5); b.d[i + 2] = b.d[i + 2] * .45 + g * .9; } } }

  function tick(seconds) {
    clock += seconds; const due = timers.filter((t) => t.at <= clock).sort((a, b) => a.at - b.at); timers = timers.filter((t) => t.at > clock); due.forEach((t) => t.what());
    if (S.board.move) needles(); if (S.at === "boot" && !S.done.boot) { dirty = true; if (S.boot.all || clock - S.boot.from >= BOOT.END) ready(); } if (S.fuzz) dirty = true;
    if (dirty) { dirty = false; paint(); }
  }
  function frame(now) { if (last === null) last = now; const gone = (now - last) / 1000; if (gone >= 1 / 30) { last = now; tick(Math.min(gone, .25)); } requestAnimationFrame(frame); }

  /* Sound: own synthesis, off until asked for */
  let air = null, noise = null;
  function sound(kind) {
    if (!air || $("sound").getAttribute("aria-pressed") !== "true") return;
    const t = air.currentTime, out = (g0, long) => { const g = air.createGain(); g.gain.setValueAtTime(g0, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); g.connect(air.destination); return g; };
    const tone = (type, a, z, long, g) => { const o = air.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(z, t + long); o.connect(out(g, long)); o.start(t); o.stop(t + long); };
    const hiss = (low, long, g) => { const s = air.createBufferSource(), f = air.createBiquadFilter(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = low; s.connect(f); f.connect(out(g, long)); s.start(t); s.stop(t + long); };
    ({ click: () => { hiss(2400, .05, .5); tone("square", 180, 70, .06, .08); }, tick: () => hiss(3400, .03, .35), trip: () => { hiss(700, .12, .5); tone("square", 110, 55, .16, .1); }, power: () => { hiss(300, .3, .7); tone("sawtooth", 50, 100, 1.2, .09); tone("sine", 100, 200, 1.4, .12); }, done: () => { tone("sine", 440, 440, .18, .1); tone("sine", 660, 660, .4, .06); }, slide: () => hiss(900, .45, .25), print: () => { hiss(1600, .6, .3); tone("square", 90, 130, .6, .04); }, rail: () => { tone("triangle", 220, 160, .12, .12); hiss(1200, .08, .15); }, ping: () => tone("sine", 1900, 1500, .5, .12), fuzz: () => hiss(1800, .2, .12) })[kind]?.();
  }
  function toggle() { const b = $("sound"), on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); if (on && !air) { air = new AudioContext(); noise = air.createBuffer(1, air.sampleRate, air.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (on) { air.resume?.(); sound("done"); } }

  /* Keys that work anywhere on the page, except on the bar */
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || document.activeElement?.closest?.(".site-bar")) return;
    const k = e.key, here = document.activeElement?.dataset?.id, way = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[k]; if (S.done[S.at]) return; let did = true; const to = (id) => spot(id)?.focus();
    if (S.at === "board" && /^[1-7]$/.test(k)) { flip(k - 1); to(`sw${k - 1}`); }
    else if (S.at === "board" && (way === "left" || way === "right")) { const ids = [0, 1, 2, 3, 4, 5, 6].map((i) => `sw${i}`).concat("main"), i = ids.indexOf(here); to(ids[Math.max(0, Math.min(7, i + (way === "left" ? -1 : 1)))]); }
    else if (S.at === "cards" && way && S.cards.phase === "dots") { let c = Number(here?.[3] ?? 0), r = Number(here?.[4] ?? 0); if (here === "print") { if (way === "up") to("dot02"); } else if (way === "down" && r === 2) to("print"); else to(`dot${Math.max(0, Math.min(4, c + (way === "left" ? -1 : way === "right" ? 1 : 0)))}${Math.max(0, Math.min(2, r + (way === "up" ? -1 : way === "down" ? 1 : 0)))}`); }
    else if (S.at === "store" && way) steer(way);
    else if (S.at === "lock" && way) { const i = /\d$/.test(here ?? "") ? Number(here.at(-1)) : null; if (way === "left" || way === "right") to(`up${i === null ? way === "right" ? 0 : 3 : (i + (way === "left" ? 3 : 1)) % 4}`); else { lift(i ?? 0, way === "up" ? 1 : -1); to(`${way}${i ?? 0}`); } }
    else if (S.at === "lock" && /^[el]$/i.test(k)) listen();
    else if (S.at === "cab" && way) { const ks = Object.keys(KNOB), q = ks.findIndex((n) => here?.startsWith(n)); if (way === "left" || way === "right") { turn(ks[Math.max(0, q)], way === "right" ? 1 : -1); to(`${ks[Math.max(0, q)]}${way === "right" ? "+" : "-"}`); } else if (way === "down" && q === 2) to("join"); else to(`${ks[here === "join" ? 2 : Math.max(0, Math.min(2, q + (way === "up" ? -1 : 1)))]}+`); }
    else if (/^[hH?]$/.test(k)) help(); else did = false;
    if (did) e.preventDefault();
  }

  document.addEventListener("keydown", key); $("next").addEventListener("click", onward); $("help").addEventListener("click", help); $("sound").addEventListener("click", toggle);
  ORDER.forEach((name) => $(`tab-${name}`).addEventListener("click", () => { if (name !== S.at) { go(name); say(S.done[name] ? "This machine has done its part." : TEXT[name].goal()); } }));
  addEventListener("resize", () => { layout(); size(); }); slim.addEventListener("change", () => { shape = ""; layout(); }); calm.addEventListener("change", () => { dirty = true; });
  start(); after(2.6, drift, "drift"); requestAnimationFrame(frame);
  return { get S() { return S; }, get panes() { return panes; }, start, go, tick, press: DO, help, open: (n) => { S.open = n; words(); }, paint, layout, words };
})();
