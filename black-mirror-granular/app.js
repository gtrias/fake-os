"use strict";
/* The desk: windows, keys, focus, time, sound. What is true tonight is in night.js; the pictures are in hum, bee and valley. */
const SKEP = (() => {
  const $ = (id) => document.getElementById(id), VIEWS = ["hum", "bee", "valley"], TITLES = { hum: "Hum", bee: "Bee", valley: "Valley" };
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FRONT = { yaw: 0, pitch: 0, zoom: 1 };
  const POSE = { wings: { yaw: 0, pitch: .3, zoom: 1 }, eyes: { yaw: -.32, pitch: 0, zoom: 1.12 }, clock: { yaw: 0, pitch: .42, zoom: 1.12 }, feelers: { yaw: -.2, pitch: .12, zoom: 1.06 }, baskets: { yaw: -.16, pitch: -.06, zoom: 1.08 }, cell: { yaw: .24, pitch: -.3, zoom: 1.05 } };
  const U = {
    view: "hum", card: null, listening: false, held: false, t: 0, row: 0, line: 0, pick: 0, place: "meadow", tries: 0, solved: 0, sound: false,
    spin: { ...FRONT }, goal: { ...FRONT }, turning: false, show: { grid: true, rings: true, solid: true, off: [] }, danceOn: true,
    layers: new Set(["hives", "places", "dance"]), picture: "flags", cam: { x: -255, y: 20 }, flight: null, cost: 0, bare: false, plain: false,
  };
  let E = NIGHT.evening(1);
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k in e && k !== "list") e[k] = v; else e.setAttribute(k, v); e.append(...kids); return e; };
  const put = (e, text) => { if (e.textContent !== text) e.textContent = text; };

  /* ---- parts that stay ---- */
  const groups = Array.from({ length: 8 }, (_, g) => { const b = el("button", { type: "button", id: `group-${g}`, role: "radio" }, el("span", {}, String(g))); b.setAttribute("aria-label", `Group ${g}`); b.style.setProperty("--at", `${[56, 36, 40, 30, 22, 6, 28, 23][g]}%`); b.onclick = () => pickGroup(g); return b; });
  $("groups").append(...groups);
  const partKeys = NIGHT.PARTS.map((p) => p.id);
  const marks = NIGHT.PARTS.map((p) => { const b = el("button", { type: "button", id: `part-${p.id}` }, el("span")); b.setAttribute("aria-label", p.name); b.onclick = () => lookAt(p.id); return b; });
  $("parts").append(...marks);
  const minis = Array.from({ length: 25 }, (_, i) => { const b = el("button", { type: "button", tabIndex: i ? -1 : 0 }); b.onclick = () => pickBee(i); return b; });
  $("minis").append(...minis);

  /* Twenty-four tools, two columns of twelve as in the still. */
  const spin = (yaw, pitch, zoom = 1) => () => { U.turning = false; U.goal = { yaw: U.goal.yaw + yaw, pitch: Math.max(-1.2, Math.min(1.2, U.goal.pitch + pitch)), zoom: Math.max(.6, Math.min(2.4, U.goal.zoom * zoom)) }; };
  const face = (yaw, pitch) => () => { U.turning = false; U.goal = { yaw, pitch, zoom: 1 }; }, flip = (k) => () => { U.show[k] = !U.show[k]; }, hide = (k) => () => { const l = U.show.off; if (l.includes(k)) l.splice(l.indexOf(k), 1); else l.push(k); };
  const seen = (k) => () => !U.show.off.includes(k);
  const TOOLS = [
    ["Wings", "M9 9C4 2 1 4 2 7s5 3 7 2c2 1 6 1 7-2S14 2 9 9v6", () => lookAt("wings"), () => E.part === "wings"], ["Eyes", "M1.5 9Q9 2 16.5 9 9 16 1.5 9M9 6.3a2.7 2.7 0 1 0 .01 0", () => lookAt("eyes"), () => E.part === "eyes"],
    ["Sun clock", "M9 2.5a6.5 6.5 0 1 0 .01 0M9 5v4l3 2", () => lookAt("clock"), () => E.part === "clock"], ["Feelers", "M9 16V11L4 7 2 2M9 11l5-4 2-5", () => lookAt("feelers"), () => E.part === "feelers"],
    ["Baskets", "M3 7h12l-2 9H5zM5 7q4-8 8 0M4 11h10", () => lookAt("baskets"), () => E.part === "baskets"], ["Cell", "M4 5h10v11H4zM7 2h4v3H7zM9 8v5M6.5 10.5h5", () => lookAt("cell"), () => E.part === "cell"],
    ["Turn left", "M15 14A7 7 0 1 0 3 9M1 6l2 3 3-2", spin(-.3, 0)], ["Turn right", "M3 14A7 7 0 1 1 15 9M17 6l-2 3-3-2", spin(.3, 0)],
    ["Tip up", "M9 15V3M5 7l4-4 4 4M4 16h10", spin(0, -.25)], ["Tip down", "M9 3v12M5 11l4 4 4-4M4 2h10", spin(0, .25)],
    ["Closer", "M8 2.5a5.5 5.5 0 1 0 .01 0M12 12l4.5 4.5M5.5 8h5M8 5.5v5", spin(0, 0, 1.25)], ["Farther", "M8 2.5a5.5 5.5 0 1 0 .01 0M12 12l4.5 4.5M5.5 8h5", spin(0, 0, .8)],
    ["From the front", "M9 3a6 6 0 1 0 .01 0M3 9h12M9 3v12", face(0, 0)], ["From the side", "M2 9q3-5 8-4 5 1 6 4-1 3-6 4-5 1-8-4M10 5v8", face(1.35, .05)],
    ["From above", "M9 2l6 4v6l-6 4-6-4V6zM3 6l6 4 6-4M9 10v6", face(0, 1.1)], ["Slow turn", "M2 9q7-6 14 0M2 9q7 6 14 0M13 6l3 3-3 3", () => { U.turning = !U.turning; }, () => U.turning],
    ["Solid", "M9 2l7 13H2z", flip("solid"), () => U.show.solid], ["Coat", "M4 15q0-10 5-10t5 10M9 5V1M5 7L3 4M13 7l2-3", hide("back"), seen("back")],
    ["Legs", "M9 4v4M9 8L4 10 2 16M9 8l5 2 2 6M7 4h4", hide("legs"), seen("legs")], ["Wings on", "M8 9Q1 2 1.5 8T8 9M10 9q7-7 6.5-1T10 9", hide("wings"), seen("wings")],
    ["Grid", "M3 3h12v12H3zM7 3v12M11 3v12M3 7h12M3 11h12", flip("grid"), () => U.show.grid], ["Circles", "M9 2a7 7 0 1 0 .01 0M9 5.5a3.5 3.5 0 1 0 .01 0", flip("rings"), () => U.show.rings],
    ["Dance", "M4 15L14 3M10 3h4v4M9 2a7 7 0 1 0 .01 0", () => { U.danceOn = !U.danceOn; }, () => U.danceOn], ["As it was", "M3 9a6 6 0 1 1 2 4.5M2 5l1 4 4-1", () => { U.goal = { ...FRONT }; U.turning = false; Object.assign(U.show, { grid: true, rings: true, solid: true, off: [] }); U.danceOn = true; }],
  ];
  const tools = TOOLS.map(([name, d, run], i) => { const b = el("button", { type: "button", title: name, tabIndex: i ? -1 : 0 }); b.setAttribute("aria-label", name); b.innerHTML = `<svg viewBox="0 0 18 18" aria-hidden="true"><path d="${d}"/></svg>`; b.onclick = () => { roam(tools, i, false); run(); paint(); }; return b; });
  $("tools").append(...tools);

  const LAYERS = ["hives", "places", "dance", "wind", "bloom", "cold", "light", "signal", "flags"];
  const TOLD = {
    hives: "HIVES: the eight boxes on the roofs of the hive house. A dull one is empty.", places: "PLACES: the eight places that the groups know.", dance: "DANCE: from the hive house to the sun, and in cyan the way the missing group danced. One second is a hundred metres.",
    wind: "WIND: how strong it is at each place, and where it goes.", bloom: "BLOOM: what grows at each place, and whether it is open.", cold: "COLD: the air at each place, tonight.", light: "LIGHT: how bright it is at each place, now that the sun is down.",
    signal: "SIGNAL: each small mark is a visit of today, with a red core in the middle. A place without a core had almost none.", flags: "FLAGS: flowers that got pollen this week, with the grams.",
  };
  const layers = LAYERS.map((k) => { const b = el("button", { type: "button", id: `layer-${k}` }, k); b.onclick = () => layer(k); return b; });
  $("layers").append(...layers);

  /* In a row of small buttons Tab stops once; the arrows walk. */
  function roam(list, i, go = true) { list.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; }); if (go) list[i].focus(); }

  /* ---- what the visitor does ---- */
  function pickGroup(g) { U.pick = (g + 8) % 8; if (groups.includes(document.activeElement)) groups[U.pick].focus(); hum(); if (!U.held) piece = 4; paint(); }
  function pickBee(i) { E.bee = (i + 25) % 25; if (minis.includes(document.activeElement)) minis[E.bee].focus(); paint(null); }
  function pickLine(i) { U.line = Math.max(0, Math.min(E.log.length - 1, i)); paint(null); $("lines").children[U.line].scrollIntoView({ block: "nearest" }); }
  function lookAt(id) { E.look(id); U.turning = false; U.goal = { ...POSE[id] }; const r = E.read(id); E.said = `${r.name}: ${r.value}. ${r.odd ? `Usual is ${r.usual}. ` : ""}${r.say}`; paint(); }
  function goPlace(id) { U.place = id; const p = NIGHT.place(id); if (E.stage === "place") E.said = ""; aim(p.x, p.y); paint(); }
  const nextPlace = (d) => { const l = NIGHT.PLACES, i = l.findIndex((p) => p.id === U.place); goPlace(l[(i + d + l.length) % l.length].id); };
  function layer(k) {
    if (k === "signal" || k === "flags") U.picture = U.picture === k ? (k === "signal" ? "flags" : "bare") : k; else if (U.layers.has(k)) U.layers.delete(k); else U.layers.add(k);
    if (E.stage !== "home") E.said = TOLD[k]; paint();
  }
  let sail = null;
  function aim(x, y) { if (calm.matches || U.held || U.picture === "signal" || U.view !== "valley") { sail = null; U.cam = { x, y }; } else sail = { from: { ...U.cam }, to: { x, y }, k: 0 }; }

  function show(view) {
    if (U.flight !== null) return;
    const lost = $("screen").contains(document.activeElement) && document.activeElement.offsetParent !== null && !$("menu").contains(document.activeElement);
    U.view = view; if (E.group !== null && view !== "hum") U.pick = E.group; if (E.stage !== "home") E.said = "";
    paint(); hum(); if (lost) $("next").focus();
  }

  /* One button always holds the next step. */
  function step() {
    if (U.flight !== null) return ["They are on their way", () => {}];
    if (E.stage === "home") return ["Next evening", () => evening(E.number + 1)];
    if (E.stage === "group") {
      if (U.view !== "hum") return ["Back to the hum", () => show("hum")];
      if (E.fill < 1) return ["Wait for dusk", () => { U.listening = true; E.dusk(1); E.said = ""; dusk(); }];
      return [`Group ${U.pick} is missing`, () => { if (E.choose(U.pick)) { hum(); } }];
    }
    if (E.stage === "why") return ["Say why", () => open("why")];
    if (U.view === "bee") return ["Find them in the valley", () => show("valley")];
    if (U.view === "valley") return [`Look at ${NIGHT.place(U.place).name}`, look];
    return ["Look at one of them", () => show("bee")];
  }
  function look() { if (E.stage === "place") E.go(U.place); else if (E.stage === "group") E.said = "First find out which group is missing. The Hum screen shows it."; else E.said = `Group ${E.C.group} is at ${NIGHT.place(E.C.at).name}. Say why.`; paint(); }
  function advice() {
    if (E.said) return E.said;
    if (E.stage === "group") {
      if (U.view !== "hum") return "Everybody you see here belongs to all groups. First listen to the hive: which group does not come home?";
      if (E.fill < 1) return "The groups come home one after the other. Each stem is a bee: grey for the way back, down to its violet dot. Listen with ← →, or wait for dusk.";
      return `It is dark. ${200 - E.count()} bees are still out. Which group has stems that never turned grey? Choose it with ← → or a click.`;
    }
    if (E.stage === "why") return `Group ${E.C.group} is at ${NIGHT.place(E.C.at).name}. Look around as long as you like, then say why they stay.`;
    const D = NIGHT.words(E.dance());
    if (U.view === "bee") return `This is one of group ${E.group}, seen by its own mirror. Walk over its parts with ← → and look for a reading that is not the usual. Its last dance, in cyan, says where they went: ${D}.`;
    if (U.view === "valley") return `Their dance says ${D}. Go from place to place with ← → until place and dance agree, then look there. WIND, BLOOM, COLD and LIGHT show the evening.`;
    return `Group ${E.group} is missing. Look at one of its bees, then find them in the valley.`;
  }
  function dusk() { E.said = ""; if (E.fill >= 1) hum(); }

  function because(id) {
    if (E.because(id)) { U.tries += E.tries; U.solved += 1; close(false); home(); return; }
    open("why");
  }
  /* The ring on the kettle that calls bees home, and their flight. */
  function home() {
    U.view = "valley"; U.picture = "flags"; const p = NIGHT.place(E.place), d = Math.hypot(p.x, p.y); sail = null; U.cam = { x: p.x / 2, y: p.y / 2 + 10, back: Math.max(1, d / 165) }; bell();
    if (calm.matches) { U.flight = null; U.cam = { x: 0, y: 40 }; open("end", ask); return; }
    U.flight = 0; paint(); $("next").focus();
  }
  function evening(n) {
    if (n > NIGHT.CASES.length) { open("all"); return; }
    if (n === 1) U.tries = U.solved = 0;
    E = NIGHT.evening(n); Object.assign(U, { view: "hum", pick: 0, line: 0, place: n % 2 ? "meadow" : "wall", listening: false, flight: null, picture: "flags", spin: { ...FRONT }, goal: { ...FRONT }, turning: false, cam: {} }); { const p = NIGHT.place(U.place); U.cam = { x: p.x, y: p.y }; }
    U.layers = new Set(["hives", "places", "dance"]); hum(); open("start", ask, true);
  }

  /* ---- cards ---- */
  const button = (text, run, cls = "do", id = "") => { const b = el("button", { type: "button", className: cls }, text); if (id) b.id = id; b.onclick = run; return b; };
  const facts = () => { const d = el("dl"); for (const [k, v] of E.notes()) d.append(el("dt", {}, k), el("dd", {}, v)); return d; };
  const CARDS = {
    start: () => ["SKEP 1.00", el("h3", {}, E.number === 1 ? "A hive of small machine bees, late in a cold spring" : `Evening ${E.number}, ${E.date}`),
      el("p", {}, E.number === 1 ? "Two hundred of them help the real bees in the valley, in eight groups. You have the evening desk. Tonight seven groups come home, and one does not." : "Again seven groups come home, and one does not. The spring is still late, and the reason is another one."),
      el("p", {}, "Listen to the hive, find the missing group, look at one of its bees, find the place, and say why they stay. Nobody is hurt, and nobody is in a hurry."),
      el("div", { className: "row" }, button("Listen", () => { U.listening = true; if (calm.matches) E.dusk(1); close(); }, "do", "ok"), button("Keys", () => open("keys"), "plain", "to-keys"))],
    why: () => ["SKEP 1.01", el("h3", {}, `Why does group ${E.C.group} not come home?`), ...(E.ruled.length ? [el("p", { className: "told", role: "status" }, E.told)] : []), facts(),
      (() => { const d = el("div", { id: "why" }); NIGHT.REASONS.forEach((r, i) => { const b = button("", () => because(r.id), "", `why-${r.id}`); b.append(el("b", {}, String(i + 1)), el("span", {}, r.text), el("small", {}, r.help)); b.disabled = E.ruled.includes(r.id); d.append(b); }); return d; })(),
      el("div", { className: "row" }, button("Look around first", () => close(), "plain", "later"))],
    end: () => ["SKEP 1.02", el("h3", {}, `${E.time()}. All 200 are home.`), el("p", {}, E.C.end.replace("{time}", E.time())), el("p", {}, E.tries === 1 ? "You were right the first time." : `You were right at the ${["", "", "second", "third", "fourth", "fifth", "sixth"][E.tries]} try. They did not mind.`),
      el("div", { className: "row" }, button(E.number < NIGHT.CASES.length ? "Next evening" : "Close the desk", () => evening(E.number + 1), "do", "ok"), button("Stay a little", () => close(), "plain", "stay"))],
    all: () => ["SKEP 1.03", el("h3", {}, "It is summer."), el("p", {}, U.solved === 6 ? `Six evenings, six reasons, and every bee slept at home. You needed ${U.tries} answers. The cherries were late, and very sweet.` : `You brought a group home on ${U.solved} of six evenings; on the others somebody else had the desk. The cherries were late, and very sweet.`), el("div", { className: "row" }, button("Begin again", () => evening(1), "do", "ok"))],
    notes: () => ["NOTES", el("h3", {}, `Evening ${E.number}, ${E.date}, ${E.time()}`), E.group === null ? el("p", {}, "Nothing yet. One of the eight groups does not come home; the Hum screen shows which.") : facts(),
      el("p", {}, `Marked in the hive log: ${E.log[U.line].at} ${E.log[U.line].text}`), el("div", { className: "row" }, button("Close", () => close(), "do", "ok"))],
    keys: () => ["KEYS", (() => { const d = el("dl"); for (const [k, v] of [["Enter", "the next step, on the button at the bottom"], ["← →", "next group, part of the bee, or place"], ["↑ ↓", "hive log; next bee; on the map, next place"], ["0 … 7", "a group, on the Hum screen"], ["F1 F2 F3", "Hum, Bee, Valley"], ["W", "say why, when they are found"], ["N", "notes"], ["M", "sound, off at the start"], ["H", "this list"], ["Esc", "close"], ["Pointer", "turn the bee and pull the map; click a group, a part, a place"]]) { const t = el("dt"); t.append(el("kbd", {}, k)); d.append(t, el("dd", {}, v)); } return d; })(),
      el("div", { className: "row" }, button("Close", () => (U.fromStart ? open("start") : close()), "do", "ok"))],
  };
  /* A card covers the desk, never the bar above it. */
  const below = () => { $("veil").style.top = `${Math.max(0, document.querySelector(".site-bar").getBoundingClientRect().bottom)}px`; };
  /* later: the card is the answer to the key, and the screen behind it changes one moment after it. */
  function open(kind, draw = null, later = false) {
    if (kind === "keys") U.fromStart = U.card === "start"; U.card = kind; const [title, ...body] = CARDS[kind](); $("card").replaceChildren(el("h2", { id: "card-title" }, title), el("div", {}, ...body)); $("veil").hidden = false; below(); $("guide").inert = $("screen").inert = true;
    const first = $("card").querySelector(kind === "why" ? "#why button:not(:disabled)" : "button"); first.focus(); $("veil").scrollTop = 0;
    if (!later || U.held) paint(draw); else requestAnimationFrame(() => setTimeout(() => paint(draw)));
  }
  function close(focus = true) { U.card = null; $("veil").hidden = true; $("guide").inert = $("screen").inert = false; paint(null); if (focus) $("next").focus({ preventScroll: true }); }
  function escape() { if (!U.card) return; if (U.card === "keys" && U.fromStart) open("start"); else if (U.card === "all" || U.card === "start") $("ok").click(); else close(); }
  $("veil").addEventListener("pointerdown", (e) => { if (e.target === $("veil") && ["why", "notes", "keys", "end"].includes(U.card)) escape(); });

  /* ---- pictures ---- */
  const lens = () => (U.picture === "signal" ? { x: 0, y: 62, above: true } : U.cam);
  const path = (g) => `$VALE/HIVE_HOUSE/GROUP_${g}/BEE_0${g}${String(E.bee + 1).padStart(2, "0")}/LIVE/$F`;
  const timed = (f) => { const t = performance.now(); f(); U.cost = U.cost * .5 + (performance.now() - t) * .5; };
  function pictures() {
    if (U.view === "hum") { HUM.big($("big"), U.t, E); voice(); }
    if (U.view === "bee") bee();
    if (U.view === "valley") map(); else table();
  }
  const voice = () => HUM.dots($("dots"), U.t, U.plain ? NIGHT.VOICES.hive : E.voice(U.pick));
  const table = () => HUM.table($("table"), U.row, { col: E.group ?? 3, row: 14 });
  const beeNow = () => { const known = E.group !== null && E.stage !== "home"; return { spin: { ...U.spin }, show: { ...U.show, off: [...U.show.off] }, part: U.plain ? null : E.part, dance: known && U.danceOn && !U.plain ? E.dance() : null, off: E.part ? E.read(E.part).off : 0 }; };
  const mapNow = () => ({ E, on: new Set(U.layers), view: U.picture, cam: { ...lens() }, place: U.bare ? null : U.place, bare: U.bare, flight: U.flight });
  const bee = () => BEE.draw($("wire"), beeNow()), map = () => VALLEY.draw($("map"), mapNow());
  /* A picture is made in turns of a few milliseconds, with a pause for keys between them. ask() wants a new one; a picture that
     has begun is finished first, so that a key held down cannot stop it. */
  let piece = 0, wanted = false, scene = null, spent = 0, waiting = 0;
  function ask() { if (U.held) timed(pictures); else wanted = true; }
  function turn() {
    const t = performance.now(), V = U.view;
    if (piece === 0) { scene = { V, now: V === "bee" ? beeNow() : V === "valley" ? mapNow() : null }; spent = 0; wanted = false; }
    /* Hum: four turns for the large graph, then the waves and the table. */
    if (scene.V !== V) { piece = 0; wanted = true; return; }
    if (V === "hum") { if (piece < 4) piece = HUM.turn($("big"), U.t, E, piece) || 4; else { voice(); table(); piece = 0; } }
    else if (V === "bee") { piece = BEE.turn($("wire"), scene.now, piece); if (!piece) { pins(scene.now.spin); table(); } }
    else piece = VALLEY.turn($("map"), scene.now, piece);
    spent += performance.now() - t; if (!piece) U.cost = U.cost * .5 + spent * .5;
  }
  const same = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v); };

  /* Everything that is text or state, and then the pictures that change with it. */
  function paint(draw = ask) {
    $("screen").dataset.view = U.view; $("valley").dataset.picture = U.picture;
    for (const v of VIEWS) $(`tab-${v}`).setAttribute("aria-selected", String(v === U.view));
    const [label] = step(); put($("next"), label); put($("say"), advice());
    const stage = ["group", "place", "why", "home"].indexOf(E.stage), odd = E.seen.some((id) => E.read(id).odd), done = [stage > 0, stage > 0 && (odd || stage === 3), stage > 1, stage > 2], now = done.indexOf(false);
    const at = done.join(); if ($("steps").dataset.at !== at) { $("steps").dataset.at = at; $("steps").replaceChildren(...["Which group?", "What is odd?", "Where?", "Why?"].map((t, i) => { const l = el("li", { className: done[i] ? "done" : i === now ? "now" : "" }, `${i + 1} ${t}`); if (i === now) l.setAttribute("aria-current", "step"); return l; })); }
    put($("where"), `VALE/HIVE HOUSE/DESK#2170/${E.date}/${E.time()}`); put($("hour"), E.time());
    if (U.view === "hum") {
      const title = $("path-hive"), home = U.plain ? "" : `${E.count()} of 200 home`; if (title.dataset.of !== `${home}.`) { title.dataset.of = `${home}.`; title.replaceChildren(`$VALE`, el("span", {}, "/HIVE_HOUSE"), `/GROUPS_0-7/LIVE/$F`, ...(home ? [el("b", {}, home)] : [])); }
      groups.forEach((b, g) => { same(b, "aria-checked", String(g === U.pick && !U.plain)); same(b, "tabindex", g === U.pick ? "0" : "-1"); same(b, "aria-label", `Group ${g}, ${Math.round(E.home(g) * 25)} of 25 home`); });
      const V = E.voice(U.pick), says = `${U.plain}${U.pick}${V.say}`; if ($("heard").dataset.of !== says) { $("heard").dataset.of = says; $("heard").replaceChildren(...(U.plain ? [] : [el("b", {}, `Group ${U.pick}, ${V.hz} Hz. `), V.say])); }
      if ($("lines").dataset.of !== String(E.number)) { $("lines").dataset.of = E.number; $("lines").scrollTop = 0; $("lines").replaceChildren(...E.log.map((l, i) => { const e = el("li", { id: `line-${i}`, role: "option" }, el("i", {}, `${l.no} ${l.at} ${l.who.padEnd(7)}`), l.text); e.onclick = () => pickLine(i); return e; })); }
      [...$("lines").children].forEach((e, i) => same(e, "aria-selected", String(i === U.line))); $("lines").setAttribute("aria-activedescendant", `line-${U.line}`);
    }
    if (U.view === "bee") {
      const g = E.group ?? U.pick; put($("path-bee"), path(g));
      minis.forEach((b, i) => { const key = [E.number, g, E.group].join(); if (b.dataset.of !== key) { b.dataset.of = key; b.innerHTML = HUM.mini(E.flights(g, i)); b.setAttribute("aria-label", `Bee ${i + 1}`); } b.setAttribute("aria-pressed", String(i === E.bee && !U.plain)); b.tabIndex = i === E.bee ? 0 : -1; });
      tools.forEach((b, i) => { const on = TOOLS[i][3]; if (on) b.setAttribute("aria-pressed", String(Boolean(on()) && !U.plain)); }); $("parts").hidden = U.plain; pins();
    }
    if (U.view === "valley") {
      layers.forEach((b, i) => { const k = LAYERS[i]; b.setAttribute("aria-pressed", String(k === "signal" || k === "flags" ? U.picture === k : U.layers.has(k) && !U.bare)); });
      const p = NIGHT.place(U.place), a = NIGHT.dance(U.place), b = E.dance(), short = (d) => `${Math.abs(d.angle)} ${d.angle < 0 ? "L" : "R"}`, gap = b && Math.abs(((a.angle - b.angle + 540) % 360) - 180), rest = b && Math.abs(a.run - b.run);
      const cells = $("match").querySelectorAll("td"); [short(a), b ? short(b) : "-", b ? `${gap}°` : "-", `${a.run.toFixed(1)} s`, b ? `${b.run.toFixed(1)} s` : "-", b ? rest.toFixed(1) : "-"].forEach((t, i) => { put(cells[i], t); cells[i].className = b && (i === 2 ? gap === 0 : i === 5 ? rest < .05 : false) ? "fit" : ""; });
      put($("spot"), p.name); put($("spot-at").querySelector("dd"), `${p.x}.0 / ${p.y}.0`);
    }
    if (draw) draw(); start();
  }
  /* The six marks lie on the parts of the bee, also when it turns. */
  function pins(spin = U.spin) {
    const r = $("wire").getBoundingClientRect(); if (!r.width) return; const at = BEE.anchors(r.width, r.height, spin), top = $("wire").offsetTop, inner = getComputedStyle($("parts")).position === "absolute" ? 0 : top;
    marks.forEach((b, i) => { const id = partKeys[i], [x, y] = at[id], q = E.read(id); b.style.left = `${Math.max(b.offsetWidth / 2, Math.min(r.width - b.offsetWidth / 2, x))}px`; b.style.top = `${Math.max(b.offsetWidth / 2, Math.min(r.height - b.offsetWidth / 2, y)) + inner}px`; b.className = `${x > r.width * .5 ? "left" : ""} ${E.seen.includes(id) ? "read" : ""}`; b.setAttribute("aria-pressed", String(E.part === id)); put(b.firstChild, E.part === id ? `${q.name}  ${q.value}\nusual   ${q.usual}` : q.name); });
  }

  /* ---- time ---- */
  let last = 0, timer = 0, beat = 0, rest = 0, hush = false;
  /* The curves stand still for a moment after a key or a press: the answer to it goes first. */
  for (const type of ["keydown", "pointerdown"]) window.addEventListener(type, () => { 
    rest = performance.now() + (U.cost > 40 ? 450 : 200); if (hush) return;
    /* No turn of a picture begins before the words that answer the key are on the screen. */
    hush = true; requestAnimationFrame(() => setTimeout(() => { hush = false; start(); }));
  }, true);
  const busy = () => { if (document.hidden) return false; if (wanted || piece) return true; if (U.card) return false; const s = U.spin, g = U.goal; if (U.view === "bee" && (U.turning || Math.abs(s.yaw - g.yaw) + Math.abs(s.pitch - g.pitch) + Math.abs(s.zoom - g.zoom) > .002)) return true; return Boolean(sail) || U.flight !== null || (!calm.matches && U.view !== "valley"); };
  const quick = () => sail || U.flight !== null || (U.view === "bee" && (U.turning || Math.abs(U.spin.yaw - U.goal.yaw) + Math.abs(U.spin.pitch - U.goal.pitch) + Math.abs(U.spin.zoom - U.goal.zoom) > .002));
  function start() { if (timer || hush || U.held || !busy()) return; last = performance.now(); timer = setTimeout(frame, wanted ? 0 : 40); }
  /* The next picture waits until this one is on the screen, and longer when that was slow, so that a key is answered first. */
  function frame() {
    timer = 0; if (U.held || hush || !busy()) return; const n = performance.now(); if (n < rest && !quick() && !wanted && (U.view === "hum" ? piece !== 4 : !piece)) { last = n; timer = setTimeout(frame, rest - n); return; } tick(Math.min(400, n - last)); last = n; if (!busy()) return;
    if (piece) { const took = performance.now() - n; timer = setTimeout(frame, quick() || wanted ? Math.min(took, 12) : Math.max(12, took * 2)); return; }
    timer = -1; requestAnimationFrame(() => requestAnimationFrame(() => { const took = performance.now() - n; if (timer !== -1) return; timer = setTimeout(frame, quick() || wanted ? 4 : Math.max(60 - took, took)); }));
  }
  /* One step of what moves by itself: the bee that turns, the map that glides, the bees on their way home. Says if it moved. */
  function move(s) {
    let moved = false;
    if (U.view === "bee") {
      if (U.turning && !calm.matches) U.goal.yaw += s * .5; const k = calm.matches || U.cost > 60 ? 1 : 1 - Math.exp(-s * 7); moved = quick(); for (const a of ["yaw", "pitch", "zoom"]) { U.spin[a] += (U.goal[a] - U.spin[a]) * k; if (Math.abs(U.goal[a] - U.spin[a]) < .002) U.spin[a] = U.goal[a]; }
    }
    if (sail) { moved = true; sail.k = Math.min(1, sail.k + s / .7); const q = U.cost > 60 ? 1 : sail.k, e = q * q * (3 - 2 * q); U.cam = { x: sail.from.x + (sail.to.x - sail.from.x) * e, y: sail.from.y + (sail.to.y - sail.from.y) * e }; if (q >= 1) sail = null; }
    if (U.flight !== null) { moved = true; U.flight = Math.min(1, U.flight + s / 6); if (U.flight >= 1) { U.flight = null; U.cam = { x: 0, y: 40 }; open("end", ask); } }
    return moved;
  }
  function tick(ms) {
    if (!U.card) {
      const s = ms / 1000; if (!calm.matches) U.t += s; waiting += s;
      if (U.listening && U.view === "hum" && E.stage === "group" && E.fill < 1) { E.dusk(s / 14); if (!U.held && (U.bees !== E.count() || E.fill >= 1)) { U.bees = E.count(); paint(null); } }
      if (!calm.matches && U.view !== "valley") { beat += ms; if (beat > 620) { beat = 0; U.row += 1; if (U.view === "bee" && !piece && !U.held) table(); } }
      if (piece === 0 || U.held) { if (move(waiting)) wanted = !U.held; waiting = 0; }
    }
    if (!U.held && (piece || wanted || (U.view === "hum" && !U.card && !calm.matches))) turn();
  }

  /* ---- keys ---- */
  const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function grid(list, wide, [dx, dy]) { const i = list.indexOf(document.activeElement), k = i + dx + dy * wide; if (k >= 0 && k < list.length) roam(list, k); }
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const bar = e.target.closest?.(".site-bar"), stop = () => e.preventDefault(), k = e.key;
    if (/^F[123]$/.test(k)) { stop(); if (!U.card) show(VIEWS[k[1] - 1]); return; }
    if (k === "Escape") { if (U.card) { stop(); escape(); } return; }
    if (k === "Tab" && U.card) {
      /* Tab goes round inside the card; Shift+Tab from its first control leads to the bar. */
      const l = [...$("card").querySelectorAll("button:not(:disabled)")], i = l.indexOf(document.activeElement); if (!bar && !e.shiftKey && (i === l.length - 1 || i < 0)) { stop(); l[0].focus(); } return;
    }
    if (bar) return; const low = k.toLowerCase();
    if (low === "m") { sound(); return; } if (low === "h" && U.card !== "keys") { stop(); open("keys"); return; }
    if (U.card) {
      const l = [...$("card").querySelectorAll("button:not(:disabled)")], i = l.indexOf(document.activeElement); if (ARROW[k]) { stop(); const d = ARROW[k][0] + ARROW[k][1]; l[(i + d + l.length) % l.length].focus(); }
      if (U.card === "why" && /^[1-6]$/.test(k)) { const b = $("why").children[k - 1]; if (!b.disabled) b.focus(); } return;
    }
    if (low === "n") { open("notes"); return; } if (low === "w" && E.stage === "why") { open("why"); return; }
    if (k === "Enter" && document.activeElement === document.body) { stop(); $("next").focus(); $("next").click(); return; }
    if (U.view === "hum" && /^[0-7]$/.test(k)) { pickGroup(Number(k)); return; }
    const a = ARROW[k]; if (!a || U.flight !== null) return; stop(); const at = document.activeElement;
    if (tools.includes(at)) { grid(tools, matchMedia("(max-width: 860px)").matches ? 8 : 2, a); return; } if (minis.includes(at)) { const i = E.bee + a[0] + a[1] * 5; if (i >= 0 && i < 25) pickBee(i); return; }
    if (U.view === "hum") { if (a[0]) pickGroup(U.pick + a[0]); else pickLine(U.line + a[1]); }
    else if (U.view === "bee") { if (a[0]) { const i = partKeys.indexOf(E.part); lookAt(partKeys[(i < 0 ? (a[0] > 0 ? 0 : 5) : i + a[0] + 6) % 6]); if (marks.includes(at)) $(`part-${E.part}`).focus(); } else pickBee(E.bee + a[1]); }
    else nextPlace(a[0] + a[1]);
  });
  $("next").onclick = () => { step()[1](); if (!U.card) paint(U.view === "hum" ? ask : null); };
  for (const v of VIEWS) $(`tab-${v}`).onclick = () => { if (U.card) { if (U.card === "start") { U.listening = true; } if (U.card !== "all") close(false); } show(v); };
  $("m-evening").onclick = () => evening(E.number + 1); $("m-notes").onclick = () => open("notes"); $("m-window").onclick = () => show(VIEWS[(VIEWS.indexOf(U.view) + 1) % 3]); $("m-help").onclick = () => open("keys");
  $("look").onclick = look; $("before").onclick = () => nextPlace(-1); $("after").onclick = () => nextPlace(1); $("sound").onclick = () => sound();

  /* ---- pointer: turn the bee, pull the map ---- */
  function drag(canvas, move, up) {
    let from = null;
    canvas.addEventListener("pointerdown", (e) => { if (U.flight !== null) return; from = [e.clientX, e.clientY, 0, e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from[2] += Math.abs(dx) + Math.abs(dy); if (from[2] > 4) move(dx, dy, e); from[0] = e.clientX; from[1] = e.clientY; });
    canvas.addEventListener("pointerup", (e) => { if (from) up(from[2] > 4, e); from = null; }); canvas.addEventListener("pointercancel", () => { from = null; });
  }
  drag($("wire"), (dx, dy) => { U.turning = false; U.goal = { ...U.goal, yaw: U.goal.yaw + dx * .008, pitch: Math.max(-1.2, Math.min(1.2, U.goal.pitch + dy * .008)) }; U.spin = { ...U.goal }; ask(); start(); }, () => {});
  drag($("map"), (dx, dy) => { if (U.picture === "signal") return; const c = $("map"), r = c.getBoundingClientRect(), a = VALLEY.from(c, r.width / 2 - dx, r.height / 2 - dy, U.cam); sail = null; U.cam = { x: Math.max(-420, Math.min(420, a[0])), y: Math.max(-200, Math.min(380, a[1])) }; ask(); start(); }, (moved, e) => {
    if (moved && U.picture !== "signal") { let best = null; for (const p of NIGHT.PLACES) { const d = Math.hypot(p.x - U.cam.x, p.y - U.cam.y); if (!best || d < best[0]) best = [d, p.id]; } goPlace(best[1]); return; }
    const r = $("map").getBoundingClientRect(), id = VALLEY.hit($("map"), e.clientX - r.left, e.clientY - r.top, lens()); if (id) goPlace(id);
  });
  let sized = 0; new ResizeObserver(() => { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => { below(); ask(); start(); if (U.view === "bee") pins(); }); }).observe($("screen"));
  document.addEventListener("visibilitychange", () => { start(); if (audio) audio.ctx[document.hidden ? "suspend" : "resume"](); });

  /* ---- sound: own synthesis, off until asked for ---- */
  let audio = null;
  function sound() { U.sound = !U.sound; $("sound").setAttribute("aria-pressed", String(U.sound)); if (U.sound && !audio) { const ctx = new AudioContext(), out = ctx.createGain(), low = ctx.createBiquadFilter(), shake = ctx.createOscillator(), depth = ctx.createGain(), body = ctx.createGain(); low.type = "lowpass"; low.frequency.value = 620; out.gain.value = 0; body.gain.value = .6; const tones = [1, 1.006, 2.01].map((k, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i < 2 ? "sawtooth" : "triangle"; g.gain.value = i < 2 ? .4 : .2; o.connect(g).connect(low); o.start(); return [o, k]; }); shake.connect(depth).connect(body.gain); shake.start(); low.connect(body).connect(out).connect(ctx.destination); audio = { ctx, out, tones, shake, depth }; } hum(); }
  function hum() { if (!audio) return; const V = E.voice(U.view === "hum" ? U.pick : E.group ?? U.pick), t = audio.ctx.currentTime; for (const [o, k] of audio.tones) o.frequency.setTargetAtTime(V.hz * k, t, .12); audio.shake.frequency.setTargetAtTime(V.ripple > .3 ? 17 : 1 + V.fast * 1.6, t, .1); audio.depth.gain.setTargetAtTime(.1 + V.ripple * .7 + V.gust * .25, t, .1); audio.out.gain.setTargetAtTime(U.sound ? .035 + V.amp * .035 : 0, t, .15); }
  function bell() { if (!audio || !U.sound) return; const { ctx } = audio; for (let i = 0; i < 9; i++) for (const [k, v] of [[1, .09], [2.32, .05], [4.1, .025]]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .42 + (i % 3 === 2 ? .08 : 0); o.frequency.value = 660 * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .5 / Math.sqrt(k)); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .6); } }

  document.fonts.ready.then(() => paint()); evening(1);
  /* For tests and captures, not part of the screen. */
  return { get E() { return E; }, U, show, open, close, evening, paint, lookAt, goPlace, layer, pickGroup, hold: () => { U.held = true; clearTimeout(timer); timer = 0; }, go: () => { U.held = false; start(); }, advance: (ms) => { for (let left = ms; left > 0; left -= 100) tick(Math.min(100, left)); if (!U.card) paint(); } };
})();
