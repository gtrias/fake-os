"use strict";
/* NORTHSLOPE: a homage to the main computer of a far base of 1975. State, controls, keys, pointer and sound.
   The names and the text are the tribute's own. NORTHSLOPE.* are hooks for the tests and the captures. */
(() => {
  const { story, scenes } = NORTHSLOPE, $ = (id) => document.getElementById(id);
  const calmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TABS = ["wall", "panels", "hand", "monitors", "cards"];
  const TITLES = { wall: "The big screen of the base", panels: "A panel with 81 keys without labels, and a printer of paper slips", far: "The whole wall of panels, eight banks", hand: "The hand set, with a small screen", monitors: "Four monitors under the big screen", cards: "The desk of punched cards" };

  /* Times in seconds. No permitted source shows them moving, so all of them are provisional. */
  const LETTERS = 20, STAY = 1.5, PER_LETTER = .075, FEED = 1.5, CARD = 1.1, BEAT = .42, SILENCE = 2, AGAIN = 17;

  const INTRO = "Northslope is a water station on the night side of a far world. Something knocks under the ice, and the drill has stopped. Does it go on?";
  const size = (page) => page.reduce((n, row) => n + row.length, 0); // letters of a page
  const fresh = () => ({
    scene: "wall", part: "", stage: "open", end: null, kept: false, clock: 0, beat: 0, frame: 0, blink: true, calm: calmQuery.matches,
    say: INTRO,
    wall: { pages: story.OPENING, at: 0, page: story.OPENING[0], shown: calmQuery.matches ? size(story.OPENING[0]) : 0, wait: 0, picture: false, told: false },
    squares: new Map([[12, "two"], [21, "block"], [44, "four"], [58, "steps"], [61, "moon"]]), rhythm: { next: 9, taps: [], done: 0 },
    seen: {}, facts: new Set(), slips: [], read: new Set(), hours: 4,
    panels: { down: -1, plate: -1, busy: false, slip: null, fed: 0, held: false, far: false, focus: [7, 6] },
    hand: { on: false, call: false, talk: 0 }, knock: { at: [] },
    monitors: { at: { left: 0, right: 0, upper: 0, lower: 0 }, off: {}, hold: null, down: null },
    cards: { down: null, fed: 0, out: null, held: false, lamps: false, kind: null }, pumps: [],
  });
  const G = NORTHSLOPE.G = fresh();
  let dirty = true, held = false, filmed = 0;
  const SEED = 1999, seed = { n: SEED }, dice = () => (seed.n = (seed.n * 48271) % 2147483647) / 2147483647;

  /* ---------- Sound: made here, off until asked for ---------- */
  let audio = null, loud = false; const sounding = new Set();
  const tone = (freq, time, { type = "square", level = .04, to = freq, late = 0 } = {}) => {
    if (!loud) return;
    const o = audio.createOscillator(), v = audio.createGain(), at = audio.currentTime + late;
    o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(to, at + time);
    v.gain.setValueAtTime(level, at); v.gain.exponentialRampToValueAtTime(.0001, at + time); o.connect(v).connect(audio.destination); o.start(at); o.stop(at + time + .02);
    sounding.add(o); o.onended = () => sounding.delete(o);
  };
  const SOUND = {
    letter: () => tone(1180, .018, { level: .012 }), key: () => tone(210, .035, { level: .05, to: 120 }), knock: () => tone(92, .24, { type: "sine", level: .32, to: 46 }),
    call: () => { tone(620, .09, { type: "triangle", level: .06 }); tone(465, .16, { type: "triangle", level: .06, late: .11 }); }, print: () => tone(1500 + dice() * 500, .012, { level: .02 }), punch: () => tone(130, .03, { level: .05, to: 70 }), pump: () => tone(58, .9, { type: "sawtooth", level: .05, to: 88 }),
  };

  /* ---------- The wall ---------- */
  const pagesLeft = () => G.wall.at < G.wall.pages.length - 1 || G.wall.shown < size(G.wall.page);
  function showPages(pages) { Object.assign(G.wall, { pages, at: -1, picture: false }); turnPage(); }
  function turnPage() {
    const W = G.wall; W.at++; W.page = W.pages[W.at]; W.wait = 0; W.shown = G.calm || W.page === story.ASK ? size(W.page) : 0; dirty = true;
    $("glass").setAttribute("aria-label", `The big screen: ${W.page.join(", ").toLowerCase()}`);
  }
  function nextPage() { // a press first ends the page, then turns it
    const W = G.wall;
    if (W.picture) { W.picture = false; return refresh(); }
    if (W.shown < size(W.page)) W.shown = size(W.page);
    else if (W.at < W.pages.length - 1) turnPage();
    else return G.stage === "open" ? pagesDone() : undefined; // the last page of the opening stays until the next press
    if (!pagesLeft() && G.stage !== "open") pagesDone();
    refresh();
  }
  function pagesDone() {
    if (G.stage === "open") { G.stage = "ask"; showPages([story.ASK]); G.say = "Ask the wall. What you learn opens ways to answer."; }
    else if (G.stage === "refusing") { G.stage = "called"; G.hand.call = true; SOUND.call(); G.say = "The computer has counted twice and will not choose. The hand set is calling: it is the drill head."; }
    else if (G.stage === "ending") { G.stage = "done"; G.say = "The wall has written it down. The card desk has a card of your answer."; }
    refresh();
  }
  function ask(id) {
    G.seen[id] = true; showPages(story.QUESTIONS[id].pages);
    G.say = { count: "Three numbers. None of them says what knocks.", knock: "The slips are behind the keys of the panels: the black column is the knock.", stop: "The second white column of the panels is the ice. Row 4 is shift 4.", drill: "It can count the water. It cannot count what is in the hollow.", decide: "The computer counts again." }[id];
    if (id === "decide") G.stage = "refusing";
    if (!pagesLeft()) pagesDone();
    refresh();
  }

  /* ---------- The keys, the slips and the plates ---------- */
  function pressKey(col, row) {
    const P = G.panels;
    Object.assign(P, { down: col * 9 + row, busy: !G.calm, slip: story.slip(col, row), fed: G.calm ? 1 : 0, held: false, focus: [col, row] }); SOUND.key();
    G.say = `${story.COLUMNS[col].say}, row ${row + 1}. The printer runs.`;
    if (G.calm) printed();
    refresh();
  }
  function printed() {
    const P = G.panels, { col, row, plain } = P.slip; Object.assign(P, { down: -1, busy: false, fed: 1, held: true });
    G.slips = [[col, row], ...G.slips.filter(([c, r]) => c !== col || r !== row)].slice(0, 6); G.read.add(col * 9 + row);
    G.say = `Slip about ${story.COLUMNS[col].name}, shift ${row + 1}: ${plain}${learn(story.factOf(col, row))}`; refresh();
  }
  function learn(fact) {
    if (!fact || G.facts.has(fact)) return "";
    G.facts.add(fact); return ` You know something new. ${story.FACTS[fact].long}`;
  }
  function plate(i) {
    if (!G.slips[i]) return;
    const [col, row] = G.slips[i], slip = story.slip(col, row);
    halt(); Object.assign(G.panels, { slip, fed: 1, held: true, plate: i }); SOUND.key(); G.say = `Slip about ${story.COLUMNS[col].name}, shift ${row + 1}: ${slip.plain}`; refresh();
  }

  /* ---------- The hand set, and the answer ---------- */
  function hand(e) { // any key of it answers a call, as in the series
    const H = G.hand;
    if (G.stage === "knock") return tap(e);
    if (G.stage === "called") { H.call = false; H.on = true; G.stage = "choose"; speak(G.facts.size < 1 ? "Remei Soler, at the drill head: “The wall says I need somebody with hands. Do I drill on? The slips may know another way.”" : "Remei Soler, at the drill head: “The wall says I need somebody with hands. So. What do I do?”"); }
    else if (G.stage === "choose") speak("“I am still here. What do I do?”");
    else if (!H.on) { H.on = true; speak(G.end ? "“Come down and listen, when you have a moment.”" : "Remei Soler, at the drill head: “It stands still, as ordered. Ask the wall, read the slips, and then tell me.”"); }
    else { H.on = false; G.say = "The small screen is off."; }
    refresh();
  }
  function speak(words) { G.hand.talk = Math.min(5, words.length * .055); G.say = words; SOUND.key(); }
  function choose(id) {
    if (id === "knock") { G.stage = "knock"; G.knock.at = []; speak("“The pipe goes down to the hollow. It said 2, then 3, then 1. Knock the same, with a short wait between.”"); return refresh(); }
    answer(id);
  }
  function tap(e) { G.knock.at.push(e?.timeStamp ?? window.performance.now()); /* the time of the press itself, also on a slow machine */ SOUND.knock(); dirty = true; }
  function listen() { // it has been quiet for a moment
    const { at } = G.knock, heard = story.groups(at);
    if (story.answers(at)) return answer("knock");
    G.knock.at = []; speak(`“That was ${heard.join(", ")}. It said 2, 3, 1. Wait a little between them, not inside them.”`); refresh();
  }
  function answer(id) {
    const a = story.ANSWERS[id]; G.end = id; G.stage = "ending"; G.rhythm.taps = []; G.knock.at = [];
    G.hand.on = true; speak(`${id === "knock" ? "" : `You: “${a.order}” `}Remei: “${a.reply}”`); G.wall.told = false; refresh();
  }

  /* ---------- Monitors, cards, pumps ---------- */
  function monitor(id) {
    const M = G.monitors, k = scenes.monitors.KEYS.find((x) => x.id === id), NAMES = { sign: "a notice", yard: "the yard outside", card: "the test card", snow: "no signal", clock: "the clock of the water tank", trace: "a trace" };
    SOUND.key(); M.down = id;
    if (id === "hold") {
      M.hold = M.hold === null ? (G.clock % 6 < 5.5 ? Math.ceil(G.clock / 6) * 6 - .06 : G.clock) : null; G.seen.listen = true;
      G.say = M.hold === null ? "The traces run again." : G.end === "drill" ? "The traces stand still. The lower one is flat." : `The traces stand still, so you can count: 2 knocks, 3, and 1.${learn("tonight")}`;
    } else if (k.by) { M.off[k.tube] = false; const list = scenes.monitors.PICTURES[k.tube]; M.at[k.tube] = (M.at[k.tube] + k.by + list.length) % list.length; G.say = `${k.name.split(",")[0]}: ${NAMES[list[M.at[k.tube]]]}.`; }
    else { M.off[k.tube] = !M.off[k.tube]; G.say = `${k.name.split(" on")[0]} is ${M.off[k.tube] ? "off" : "on"}.`; }
    refresh();
  }
  function takeCard(id) {
    const C = G.cards, n = G.read.size;
    const text = id === "slips" ? (n ? `SLIPS READ: ${n} OF 81. ${story.COLUMNS.filter((_, c) => [...G.read].some((k) => Math.floor(k / 9) === c)).map((c) => c.code).join(", ")}` : "SLIPS READ: 0 OF 81.")
      : id === "water" ? { drill: "WATER FOR 400 SHIFTS.", move: "HALF WATER FOR 8 SHIFTS, THEN ENOUGH.", knock: "WATER BY A CLEAR WAY. GO EAST.", null: "WATER FOR 11 SHIFTS. NOBODY HAS ANSWERED YET." }[G.end]
        : G.end ? story.ANSWERS[G.end].card.join(" ") : `NO ANSWER YET. KNOWN: ${G.facts.size} OF 3. SOMEBODY HAS TO CHOOSE.`;
    Object.assign(C, { down: id, fed: G.calm ? 1 : 0, out: { text, punch: story.punch(text) }, held: false, kind: id }); SOUND.key(); G.say = "The desk punches a card.";
    if (G.calm) punched(); refresh();
  }
  function punched() { const C = G.cards; Object.assign(C, { down: null, fed: 1, held: true }); G.say = `The card says: “${C.out.text.toLowerCase().replace(/(^|[.] )([a-z])/g, (m) => m.toUpperCase())}” Its holes are the same words.`; if (C.kind === "answer" && G.end) G.kept = true; refresh(); }
  function pump(i) {
    SOUND.pump();
    if (!G.end) G.say = "The pump turns, and stops. There is no water to pump yet.";
    else if (G.pumps.includes(i)) G.say = `Pump ${i + 1} already runs.`;
    else if (i !== G.pumps.length) { G.pumps = []; G.say = "Not in this order. The pumps stop: first 1, then 2, then 3."; }
    else { G.pumps.push(i); const on = document.activeElement?.id === `pump-${i + 1}`; if (on && i < 2) $(`pump-${i + 2}`).focus({ preventScroll: true }); G.say = G.pumps.length === 3 ? { drill: "All three run. The tank fills in one shift.", move: "All three run, at half. It is enough.", knock: "All three run. The water is clear, and it comes from the east." }[G.end] : `Pump ${i + 1} runs.`; }
    refresh();
  }

  /* ---------- What can be done now ---------- */
  const act = (id, label, run, more = {}) => ({ id, label, run, ...more });
  const wallAct = (main) => act("to-wall", "Back to the wall", () => go("wall"), { main });
  function actions() {
    const { stage, scene } = G, out = [];
    if (scene === "wall") {
      if (G.wall.picture) out.push(act("inside", "Back to the text", nextPage, { main: true }));
      else if (pagesLeft() || stage === "open") out.push(act("next", "Next page", nextPage, { main: true }));
      if (stage === "open") out.push(act("skip", "Skip to the questions", () => { G.wall.at = G.wall.pages.length - 1; pagesDone(); }));
      if (stage === "ask" || stage === "refusing" && !pagesLeft()) {
        const known = G.facts.size, free = !pagesLeft() && !G.wall.picture, order = ["count", "knock", "stop", "drill"], first = known < 2 && ["count", "knock"].find((q) => !G.seen[q]);
        for (const q of order) out.push(act(`ask-${q}`, story.QUESTIONS[q].label, () => ask(q), { main: free && q === first, asked: G.seen[q] }));
        out.push(act("to-panels", "Go to the panels", () => go("panels"), { main: free && !first && known < 2 }));
        out.push(act("ask-decide", story.QUESTIONS.decide.label, () => ask("decide"), { main: free && !first && known >= 2 }));
      }
      if (stage === "called" || stage === "choose" || stage === "knock") { out.push(act("to-hand", "Take the hand set", () => go("hand"), { main: !G.wall.picture })); out.push(act("to-panels", "Go to the panels", () => go("panels"))); }
      if (stage === "done") { out.push(act("to-cards", "Take the card", () => go("cards"), { main: !G.kept && !G.wall.picture })); out.push(act("again", "Read it again", () => { showPages(story.ANSWERS[G.end].wall); refresh(); })); out.push(act("restart", "Begin again", restart, { main: G.kept && !G.wall.picture })); }
      if (stage !== "open" && !G.wall.picture) out.push(act("outside", "Look outside", () => { G.wall.picture = true; G.say = G.end === "knock" ? "The yard. There are lights under the ice, and they go east." : G.end === "move" ? "The yard. The drill stands sixty metres further east." : "The yard, with its two rows of lamps and the drill. It is always night here."; refresh(); }));
    }
    if (scene === "panels") {
      const P = G.panels;
      if (P.far) out.push(act("near", "Go near the keys", () => { P.far = false; go("panels"); }, { main: true }));
      else {
        if (P.held) out.push(act("down", "Put the slip down", putDown, { main: true }));
        out.push(act("back", "Step back", () => { P.far = true; halt(); go("panels"); G.say = "Eight banks, 128 panels. The one with the keys is in the middle."; refresh(); }));
      }
      out.push(wallAct(!P.held && !P.far && G.facts.size >= 2));
      if (stage === "called" || stage === "choose") out.push(act("to-hand", "Take the hand set", () => go("hand"), { main: !P.held && !P.far && G.facts.size >= 2 }));
    }
    if (scene === "hand") {
      if (stage === "called") out.push(act("hand", "Answer the call", hand, { main: true }));
      else if (stage === "choose") {
        for (const [id, a] of Object.entries(story.ANSWERS)) if (!a.needs || G.facts.has(a.needs)) out.push(act(`do-${id}`, a.label, () => choose(id), { main: id === (G.facts.has("tonight") ? "knock" : G.facts.has("other") ? "move" : "") }));
        if (!G.facts.has("other") || !G.facts.has("tonight")) out.push(act("to-panels", "Wait. I want to read more slips", () => go("panels"), { main: !G.facts.has("other") && !G.facts.has("tonight") }));
      } else if (stage === "knock") { out.push(act("tap", "Knock", tap, { main: true }), act("tap-all", "Let Remei knock", () => { G.knock.at = []; answer("knock"); }), act("other", "Something else", () => { G.stage = "choose"; G.knock.at = []; speak("“What, then?”"); refresh(); })); }
      else if (stage === "ending" || stage === "done") out.push(act("see-wall", "Look at the wall", () => go("wall"), { main: true }));
      else out.push(act("hand", G.hand.on ? "Switch it off" : "Call the drill head", hand, { main: !G.hand.on }), wallAct(G.hand.on));
    }
    if (scene === "monitors") out.push(act("hold", G.monitors.hold === null ? "Hold the traces" : "Let the traces run", () => monitor("hold"), { main: G.monitors.hold === null && !G.seen.listen }), wallAct(!!G.seen.listen));
    if (scene === "cards") {
      const C = G.cards, dry = G.kept && !C.held && G.pumps.length < 3;
      if (C.held) out.push(act("down", "Put the card down", putDown, { main: true }));
      else if (!C.lamps) out.push(act("card", "Take the card of your answer", () => takeCard("answer"), { main: !G.kept }));
      out.push(act("lamps", C.lamps ? "Back to the desk" : "Look at the lamps", () => { C.lamps = !C.lamps; halt(); go("cards"); G.say = C.lamps ? (G.end ? "The black panels. Press the pumps in their order: 1, 2, 3." : "The black panels. The red lamps are the tank and the drill.") : "The desk of cards."; refresh(); if (C.lamps) focusMain(); }, { main: dry && !C.lamps }));
      if (G.kept) out.push(act("restart", "Begin again", restart, { main: !C.held && G.pumps.length === 3 })); else out.push(wallAct());
    }
    if (narrow() && !G.panels.far && !(scene === "cards")) {
      const parts = Object.keys(scenes[sceneName()].narrow);
      if (parts.length > 1) out.push(act("turn", { keys: "See the printer", printer: "See the keys", left: "See the traces", traces: "See the right screen", right: "See the left screen" }[G.part] ?? "Look further", () => { G.part = parts[(parts.indexOf(G.part) + 1) % parts.length]; place(); refresh(); }));
    }
    return out;
  }
  /* What moves belongs to the place where it began: the paper, the card, the knocks and the voice stop when it is left.
     A slip or a card that was not finished is gone; a slip that hangs from the printer stays there. */
  function halt() {
    const P = G.panels; if (P.busy) { P.slip = null; P.fed = 0; }
    Object.assign(P, { down: -1, plate: -1, busy: false, held: false });
    Object.assign(G.cards, { down: null, fed: 0, out: null, held: false, kind: null });
    G.knock.at = []; G.hand.talk = 0;
    for (const o of sounding) o.stop(); sounding.clear();
  }
  function putDown() { G.panels.held = false; G.panels.plate = -1; G.cards.held = false; if (G.scene === "cards") { G.cards.fed = 0; G.cards.out = null; } refresh(); }
  // From here on it is a first visit again: nothing of the old one goes on, not even its dice.
  function restart() { halt(); Object.assign(G, fresh()); seed.n = SEED; filmed = 0; place(); refresh(); focusMain(); }

  /* The actions are buttons that stay while they are possible, so the keyboard keeps its place. */
  const shown = new Map(); let list = [];
  function refresh() {
    dirty = true; list = actions(); const box = $("acts"), lost = [...shown.values()].find((b) => b === document.activeElement);
    for (const [id, b] of shown) if (!list.some((a) => a.id === id)) { b.remove(); shown.delete(id); }
    for (const a of list) {
      let b = shown.get(a.id);
      if (!b) { b = document.createElement("button"); b.setAttribute("type", "button"); b.id = `act-${a.id}`; b.addEventListener("click", (e) => list.find((x) => x.id === a.id)?.run(e)); shown.set(a.id, b); }
      b.textContent = a.label; b.className = a.main ? "main" : a.asked ? "asked" : ""; box.append(b);
    }
    if (lost) { if (shown.has(lost.id.slice(4))) lost.focus({ preventScroll: true }); else focusMain(); }
    $("say").textContent = G.say;
    $("know").textContent = G.end ? `Your answer: ${story.ANSWERS[G.end].label.toLowerCase()}.` : G.facts.size ? `You know ${G.facts.size} of 3: ${[...G.facts].map((f) => story.FACTS[f].short.toLowerCase()).join(" · ")}.` : "You know 0 of 3 things that could help.";
    for (const id of TABS) $(`tab-${id}`).setAttribute("aria-selected", String(G.scene === id));
    const call = $("tab-hand"); call.setAttribute("aria-label", G.hand.call ? "Hand set, it is calling" : "Hand set");
    label();
  }
  const main = () => list.find((a) => a.main) ?? list[0];
  function focusMain() {
    if (G.scene === "panels" && !G.panels.far && !G.panels.held) return $(`key-${G.panels.focus.join("-")}`).focus({ preventScroll: true });
    if (G.scene === "cards" && G.cards.lamps && G.end && G.pumps.length < 3) return $(`pump-${G.pumps.length + 1}`).focus({ preventScroll: true });
    shown.get(main()?.id)?.focus({ preventScroll: true });
  }

  /* ---------- The picture and its buttons ---------- */
  const glass = $("glass"), pen = glass.getContext("2d"), back = document.createElement("canvas");
  let W = 0, H = 0, dpr = 1, V = null, spots = [];
  const narrow = () => W > 0 && W < 700;
  const sceneName = () => (G.scene === "panels" && G.panels.far ? "far" : G.scene);
  function go(scene, { focus = true } = {}) {
    const moved = G.scene !== scene; G.scene = scene;
    if (moved) {
      G.part = ""; halt();
      if (scene === "wall" && G.stage === "ending" && !G.wall.told) { G.wall.told = true; showPages(story.ANSWERS[G.end].wall); G.say = "The wall writes it down."; if (!pagesLeft()) pagesDone(); }
      else { if (scene === "wall" && G.stage === "ask") showPages([story.ASK]); G.say = {
        wall: { open: INTRO, ask: "Ask the wall. What you learn opens ways to answer.", called: "The hand set is calling.", done: "The wall has written it down." }[G.stage] ?? "The wall waits for somebody with hands.",
        panels: "No labels. A column is a subject and a row is a shift, 1 to 9. The black column is the knock; the second white one is the ice.",
        hand: G.stage === "called" ? "It calls. Any key answers." : G.stage === "knock" ? "“2, then 3, then 1.”" : G.stage === "choose" ? "“So. What do I do?”" : G.end ? "Remei Soler is on the line." : "The hand set reaches the drill head.",
        monitors: G.end === "drill" ? "The lower small screen listens to the ice. It is flat now." : "The upper small screen is the drill, which stands still. The lower one listens to the ice. Hold the traces to count.",
        cards: G.end ? "The desk keeps every answer on a card. The red key gives yours." : "The desk writes down what is decided. Nothing is, yet.",
      }[scene]; }
    }
    if (scene === "monitors" && moved) G.monitors.down = null;
    place(); refresh(); if (focus) focusMain();
  }
  /* Finds the view, paints what stands still, and puts a button over each control of the picture. */
  function place() {
    const r = $("stage").getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
    const s = scenes[sceneName()], parts = narrow() ? s.narrow : s.parts, wanted = G.scene === "cards" ? (G.cards.lamps ? "lamps" : "desk") : G.part;
    G.part = parts[wanted] ? wanted : Object.keys(parts)[0];
    const p = parts[G.part], k = Math.min(W / p.w, H / p.h); V = { s: k, w: W / k, h: H / k }; V.x = p.x + p.w / 2 - V.w / 2; V.y = p.y + p.h / 2 - V.h / 2;
    for (const c of [glass, back]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const g = back.getContext("2d"); aim(g); s.still(g, V); grain(g); $("glass").setAttribute("aria-label", TITLES[sceneName()]);
    const next = s.spots(G), box = $("spots");
    if (next.length !== spots.length || next.some((n, i) => n.id !== spots[i].id)) {
      box.replaceChildren(...next.map((n) => {
        const b = document.createElement("button"); b.setAttribute("type", "button"); b.id = n.id; b.tabIndex = n.skip || n.group ? -1 : 0; if (n.skip) b.className = "wide";
        b.addEventListener("click", (e) => use(n.act, n.arg, e)); b.addEventListener("focus", () => reach(n)); return b;
      }));
    }
    spots = next; label(); $("stage").scrollTo?.(0, 0);
    for (const { id, rect: [x, y, w, h] } of spots) $(id).style.cssText = `left:${((x - V.x) * k).toFixed(1)}px;top:${((y - V.y) * k).toFixed(1)}px;width:${(w * k).toFixed(1)}px;height:${(h * k).toFixed(1)}px`;
    roam(); dirty = true;
  }
  const aim = (g) => g.setTransform(V.s * dpr, 0, 0, V.s * dpr, -V.x * V.s * dpr, -V.y * V.s * dpr);
  function label() { for (const n of scenes[sceneName()].spots(G)) { const b = spots.some((x) => x.id === n.id) && $(n.id); if (!b) continue; b.setAttribute("aria-label", n.label); b.setAttribute("aria-disabled", String(!!n.off)); } }
  const roam = () => { if (G.scene === "panels" && !G.panels.far) for (const n of spots) if (n.group) $(n.id).tabIndex = n.arg[0] === G.panels.focus[0] && n.arg[1] === G.panels.focus[1] ? 0 : -1; };
  function reach(n) { // a control got the keyboard: in a narrow window the picture goes to it
    if (n.group) { G.panels.focus = n.arg; roam(); }
    if (narrow() && n.part && n.part !== G.part && scenes[sceneName()].narrow[n.part]) { G.part = n.part; place(); }
    $("stage").scrollTo?.(0, 0);
  }
  function use(kind, arg, e) {
    if (kind === "next") return nextPage(); if (kind === "key") return pressKey(...arg); if (kind === "plate") return plate(arg);
    if (kind === "near") { G.panels.far = false; return go("panels"); } if (kind === "hand") return hand(e); if (kind === "monitor") return monitor(arg);
    if (kind === "card") return takeCard(arg); pump(arg);
  }
  let noise = null;
  function grain(g) { // the grain of the film, on what stands still
    if (!noise) { noise = document.createElement("canvas"); noise.width = noise.height = 160; const n = noise.getContext("2d"), d = NORTHSLOPE.ink.dice(7); for (let i = 0; i < 9000; i++) { const v = d(); n.fillStyle = v < .5 ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.045)"; n.fillRect(Math.floor(d() * 160), Math.floor(d() * 160), 1 + (v > .9 || v < .1), 1); } }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(noise, "repeat"); g.fillRect(0, 0, back.width, back.height);
  }
  function paint() {
    if (!V) return; dirty = false;
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(back, 0, 0); aim(pen); scenes[sceneName()].live(pen, V, G);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (G.scene === "panels" && G.panels.held) { // the slip in the hand, big enough to read
      const rows = story.LONG, h = Math.min(H * .94, W * .9 * 1.09), w = h / (rows * 1.62) * story.WIDE, x = narrow() ? (W - w) / 2 : Math.min(W - w - 16, W * .56), y = (H - h) / 2;
      pen.save(); pen.translate(x + w / 2, y + h / 2); pen.rotate(-.012); pen.shadowColor = "rgba(0,0,0,.65)"; pen.shadowBlur = 26; pen.shadowOffsetY = 8; pen.fillStyle = "#e6e0d8"; pen.fillRect(-w / 2, -h / 2, w, h); pen.shadowColor = "transparent";
      scenes.panels.paper(pen, -w / 2, -h / 2, w, G.panels.slip, rows, { shade: false, bold: true }); pen.restore();
    }
    if (G.scene === "cards" && G.cards.held) { const w = Math.min(W * .97, H * 1.9, 1180), h = w * .44; scenes.cards.card(pen, (W - w) / 2, Math.max(8, (H - h) / 2), w, G.cards.out); }
  }

  /* ---------- Time ---------- */
  function step(dt) {
    G.clock += dt; G.frame++;
    const beat = Math.floor(G.clock / BEAT), W0 = G.wall, moving = G.scene === "monitors" && G.monitors.hold === null || G.scene === "monitors" && G.monitors.at.left === 3 || G.scene === "hand" && G.hand.on;
    if (moving && !G.calm && (G.clock - filmed > 1 / 20 || G.clock < filmed)) { filmed = G.clock; dirty = true; } // the tubes run at 20 pictures a second
    if (beat !== G.beat) { G.beat = beat; if (!G.calm) { G.blink = beat % 4 < 3; flicker(); dirty = true; } }
    if (G.scene === "wall" && !W0.picture) {
      const all = size(W0.page), before = Math.floor(W0.shown);
      if (W0.shown < all) { W0.shown = Math.min(all, W0.shown + dt * LETTERS); if (Math.floor(W0.shown) !== before) { SOUND.letter(); dirty = true; } if (W0.shown >= all && !pagesLeft() && G.stage !== "open") pagesDone(); }
      else if (W0.at < W0.pages.length - 1 && !G.calm && (W0.wait += dt) > STAY + all * PER_LETTER) { turnPage(); refresh(); }
      else if (G.stage === "open" && W0.at === W0.pages.length - 1 && !G.calm && (W0.wait += dt) > STAY + all * PER_LETTER) pagesDone();
    }
    const P = G.panels; if (P.busy) { P.fed = Math.min(1, P.fed + dt / FEED); SOUND.print(); dirty = true; if (P.fed === 1) printed(); }
    const C = G.cards; if (C.down) { C.fed = Math.min(1, C.fed + dt / CARD); SOUND.punch(); dirty = true; if (C.fed === 1) punched(); }
    if (G.hand.talk > 0) { G.hand.talk = Math.max(0, G.hand.talk - dt); dirty = true; }
    if (G.knock.at.length && window.performance.now() - G.knock.at.at(-1) > SILENCE * (story.answers(G.knock.at) ? 500 : 1000)) listen(); // no need to wait when it is right
    knocks();
    if (dirty) paint();
  }
  // Squares go on and off, one at a time. Nothing in the frames says what they mean.
  function flicker() {
    if (G.beat % 2) return; const free = scenes.wall.cells.length;
    if (G.squares.size > 4 && dice() < .6) G.squares.delete([...G.squares.keys()][0]);
    if (G.squares.size < 8 && dice() < .55) G.squares.set(Math.floor(dice() * (free - 15)), scenes.wall.KINDS[Math.floor(dice() * scenes.wall.KINDS.length)]); // the last row is for the knock
  }
  // Now and then it knocks, and the strip below the screen lights one square for each knock.
  function knocks() {
    const R = G.rhythm; if (G.end === "drill" || G.calm || G.scene !== "wall") return;
    if (G.clock > R.next) { let at = G.clock; R.taps = story.TONIGHT.flatMap((n) => { const t = Array.from({ length: n }, (_, i) => at + i * .32); at += n * .32 + .75; return t; }); R.done = 0; R.next = at + AGAIN; }
    while (R.done < R.taps.length && R.taps[R.done] <= G.clock) { const k = scenes.wall.cells.length - 15 + 2 + R.done + (R.done > 1) + (R.done > 4); G.squares.set(k, "block"); R.done++; SOUND.knock(); dirty = true; }
    if (R.taps.length && G.clock > R.taps.at(-1) + 1.4) { for (const k of [...G.squares.keys()]) if (k >= scenes.wall.cells.length - 15) G.squares.delete(k); R.taps = []; dirty = true; }
  }

  /* ---------- Keys, pointer, window ---------- */
  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const f = /^F([1-5])$/.exec(e.key); if (f) { e.preventDefault(); return go(TABS[f[1] - 1]); }
    const here = document.activeElement, inside = here && $("main").contains(here);
    if (here && here !== document.body && !inside) return; // the bar keeps its own keys
    if (e.key === "Escape" && (G.panels.held || G.cards.held)) { e.preventDefault(); return putDown(); }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step && G.scene === "panels" && !G.panels.far && (!here || here === document.body || here.id.startsWith("key-"))) {
      e.preventDefault(); const [c, r] = G.panels.focus; G.panels.held = false; refresh(); return $(`key-${Math.max(0, Math.min(8, c + step[0]))}-${Math.max(0, Math.min(8, r + step[1]))}`).focus({ preventScroll: true });
    }
    if (/^[1-9]$/.test(e.key) && list[e.key - 1]) { e.preventDefault(); return list[e.key - 1].run(e); }
    if ((e.key === "Enter" || e.key === " ") && (!here || here === document.body)) { e.preventDefault(); main()?.run(e); }
  }
  window.addEventListener("keydown", onKey);
  // A press on the picture, away from its controls, leaves the keyboard where it was. It also puts a slip or a card down.
  $("stage").addEventListener("pointerdown", (e) => { if (e.target.id === "glass" || e.target.id === "spots") { e.preventDefault(); if (G.panels.held || G.cards.held) putDown(); } });
  for (const id of TABS) $(`tab-${id}`).addEventListener("click", () => go(id, { focus: false }));
  $("sound").addEventListener("click", () => { if (!audio) audio = new window.AudioContext(); loud = !loud; if (loud) { audio.resume(); SOUND.call(); } $("sound").setAttribute("aria-pressed", String(loud)); });
  calmQuery.addEventListener("change", () => { G.calm = calmQuery.matches; G.wall.shown = size(G.wall.page); refresh(); });
  window.addEventListener("resize", () => { place(); refresh(); });

  let last = 0;
  function loop(now) { if (!held) step(Math.min(.1, (now - last) / 1000 || 0)); last = now; window.requestAnimationFrame(loop); }
  Object.assign(NORTHSLOPE, { go, ask, use, answer, choose, nextPage, restart, paint, place, refresh, hold: () => { held = true; }, run: (s) => { for (let t = 0; t < s; t += .05) step(.05); paint(); }, view: () => V });
  place(); refresh(); focusMain(); window.requestAnimationFrame(loop);
})();
