"use strict";
/* NEST, the page: scenes, camera, keys, pointer and time. The machine is in core.js, its glass in screen.js,
   the tree house in room.js. window.NEST is for tests and captures; it is not part of the machine. */
(function () {
  const N = NEST_CORE, V = NEST_SCREEN, R = NEST_ROOM, P = NEST_PICTURES, A = NEST_SOUND, G = NEST_GEO, T = NEST_THINGS, $ = (id) => document.getElementById(id);
  const canvas = $("house"), over = $("over"), stage = $("stage"), line = $("line"), KEEP = "nest-house";
  const still = matchMedia("(prefers-reduced-motion: reduce)"); let calm = still.matches; still.addEventListener?.("change", () => { calm = still.matches; dirty = true; });
  const store = { get() { try { return localStorage.getItem(KEEP); } catch { return null; } }, set(v) { try { v === null ? localStorage.removeItem(KEEP) : localStorage.setItem(KEEP, v); } catch { /* private window */ } } };
  let s = N.restore(store.get() ?? ""), dirty = true, held = false, fast = false;
  const save = () => { store.set(JSON.stringify({ ...s, writing: null, game: null })); paper(); };

  /* ----- what is on the picture ----- */
  const STOPS = ["computer", "arm", "cupboard", "ship", "pictures", "off"], NAMES = { computer: "Computer", arm: "Robot arm", cupboard: "Cupboard", ship: "Ship", pictures: "Pictures", off: "Switch off" }, WALK = { "computer arm": .75, "arm cupboard": .9, "cupboard ship": 1.5, "ship pictures": 1.3, "pictures off": 1.3, "off computer": 1.5 };
  const M = { scene: "boot", stop: 0, label: "", open: 0, labelOn: false, okOn: true, press: 0, t: 0 };
  const tube = { open: 0, wash: 0, flash: 0, dot: 0 }, C = { rows: [], queue: [], ahead: [], prompt: false, line: "", shown: 0, more: false, act: null, first: false, writing: false }, W = { id: N.ORDER[0], spin: 20, fly: null }, K = { at: "wind", spin: 20 }, L = { step: 0, shown: 0 }, D = { at: 0, t: 0, open: 0, press: 0 };
  let glass = "blank", cam = R.eyeOf("computer"), zones = ["A"], script = null, flight = null, fade = 1, squeeze = null;
  const H = { reels: 0, film: 0, lid: 0, touch: 0, green: false, night: false, open: 0, wash: 0, spark: s.spark, loaded: s.loaded, passed: s.passed, done: s.done, beam: false, handle: 0, sw: [false, false, false], stick: 0, push: 0, needle: 205, little: 60, live: false, red: false, blue: false, carry: null, arm: null };
  const SK = { docked: true, hatch: 0, white: 0, live: false, sweep: 0, on: false };

  /* ----- time: a scene is a generator that gives the seconds to wait ----- */
  function run(gen) { script = { gen, wait: 0 }; tick(0); }
  function tick(dt) {
    if (!script) return; script.wait -= dt;
    for (let i = 0; script && (script.wait <= 0 || fast) && i < 5000; i++) { const me = script, r = me.gen.next(); dirty = true; if (script !== me) return; if (r.done) { script = null; fast = false; } else me.wait = fast ? 0 : Math.max(me.wait, -.05) + r.value; }
  }
  const ease = (t) => t * t * (3 - 2 * t);
  function* over_(sec, f) { if (!calm) for (let t = 0; t < sec && !fast; t += 1 / 60) { f(t / sec); yield 1 / 60; } f(1); }
  function* fly(to, sec, more) { const a = { ...cam }, b = R.eyeOf(to), turns = Math.round((a.yaw - b.yaw) / 360) * 360; yield* over_(sec, (t) => { const k = ease(t); cam = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + (b.yaw + turns - a.yaw) * k }; more?.(t); }); cam = b; }
  const place = (name) => { cam = R.eyeOf(name); zones = [cam.zone]; };
  function* tubeOn() { tube.dot = 0; if (calm) { tube.open = 1; tube.wash = tube.flash = 0; return; } A.play.on(); tube.wash = 1; tube.flash = 1; tube.open = .006; yield .16; yield* over_(.2, (t) => { tube.open = .006 + .12 * t; }); yield* over_(.45, (t) => { tube.open = .126 + .874 * ease(t); tube.flash = 1 - t; }); yield* over_(.35, (t) => { tube.wash = 1 - t; }); }
  function* tubeOff() { if (calm) { tube.open = tube.dot = 0; return; } A.play.off(); glass = "blank"; yield* over_(.16, (t) => { tube.wash = t; }); tube.flash = 1; yield* over_(.22, (t) => { tube.open = Math.max(.005, 1 - t); }); yield .06; yield* over_(.31, (t) => { tube.open = t < .3 ? .004 : 0; tube.dot = 1 - t; }); tube.open = tube.dot = tube.flash = tube.wash = 0; }
  function* labelOff() { yield* over_(.25, (t) => { M.open = 1 - t; }); M.open = 0; }
  function* labelOn(text, ok = true) { M.label = text; M.labelOn = true; M.okOn = ok; M.press = 0; yield* over_(.25, (t) => { M.open = t; }); M.open = 1; }

  /* ----- scenes and their controls ----- */
  const DECK = { boot: "console", console: "console", coming: "console", things: "things", settings: "settings", room: "room", walk: "room", cupboard: "cupboard", ship: "ship", fly: "fly", pictures: "pictures", off: "off" }, FIRST = { console: "line", things: "pick", settings: "set-ok", room: "open", cupboard: "hand", ship: "lever", fly: "home", pictures: "film-play", off: "wake" };
  const TAB = { boot: "computer", console: "computer", coming: "computer", things: "computer", settings: "computer", room: "room", walk: "room", pictures: "room", off: "room", cupboard: "cupboard", ship: "ship", fly: "ship" };
  function scene(name) {
    const f = document.activeElement, before = DECK[M.scene], deck = DECK[name]; M.scene = name; M.steer = null;
    for (const d of Object.keys(FIRST)) $("deck-" + d).hidden = d !== deck;
    for (const t of ["computer", "room", "cupboard", "ship"]) $("tab-" + t).setAttribute("aria-selected", String(TAB[name] === t));
    if (before !== deck && (!f || f === document.body || f.closest?.(".deck"))) $(FIRST[deck]).focus({ preventScroll: true });
    A.ambient(tube.open && !["fly", "ship"].includes(name) ? 1 : 0, name === "fly" ? .7 : 0); words(); dirty = true;
  }
  const plainly = (t) => t.replace(/ {3}(.+?)(?: {3}|$)/g, " “$1” ").trimEnd(); // on the glass three spaces mark a word to type
  const say = (t) => { t = plainly(t); if ($("say").textContent !== t) $("say").textContent = t; };
  const tell = (t) => { const p = document.createElement("p"); p.textContent = t.split("\n").map(plainly).join("\n"); $("log").append(p); while ($("log").childNodes.length > 30) $("log").firstChild.remove(); };
  const hints = () => N.hint(s).map(plainly).join(" ").replace(/”(?= (?:then|type))/g, "”,");
  function paper() { const all = N.steps(s), next = all.findIndex((x) => !x[1]); $("list").replaceChildren(...all.map(([t, ok], i) => { const li = document.createElement("li"); li.textContent = t; if (ok) li.className = "done"; if (i === next) li.setAttribute("aria-current", "step"); return li; })); }
  /* Buttons with the words that help now */
  function words() {
    if (M.scene !== "console" && M.scene !== "boot") return;
    const list = M.scene === "boot" ? [] : C.more ? [["Next page", ""]] : [s.done ? "read log" : null, !s.loaded.length ? "read ship" : null, !N.thingsRight(s) ? "things" : null, N.thingsRight(s) && !s.spark && !s.name ? "read cupboard" : null, s.name && !s.spark ? "cupboard" : null, s.spark && N.thingsRight(s) && !s.passed ? "check" : null, s.passed ? "ship" : null, "look", "room", "settings", "help"].filter(Boolean).map((w) => [w, w]);
    if ($("words").dataset.now === JSON.stringify(list)) return; $("words").dataset.now = JSON.stringify(list); const back = $("words").contains(document.activeElement);
    $("words").replaceChildren(...list.map(([t, w], i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.dataset.line = w; if (!i && !s.done) b.className = "next"; return b; })); if (back) line.focus({ preventScroll: true });
  }

  /* ----- the start ----- */
  function* type(text, cps = 9) { for (let i = 0; i <= text.length; i++) { C.shown = i; if (i) A.play.key(); if (!calm) yield 1 / cps; } }
  function* boot(short) {
    scene("boot"); place("computer"); zones = ["A"]; Object.assign(tube, { open: 0, wash: 0, flash: 0, dot: 0 }); glass = "blank"; M.labelOn = false; fade = 1; squeeze = null; H.night = false; H.handle = 0; say("The machine wakes up. Any key goes faster.");
    yield calm ? 0 : .6; const on = tubeOn(); let r = on.next(); const look = fly("screen", short ? 1 : 2); let q = look.next();
    while (!r.done || !q.done) { yield 1 / 60; if (!q.done) q = look.next(); if (!r.done) { waitOn -= 1 / 60; if (waitOn <= 0 || fast) { r = on.next(); waitOn = r.done ? 0 : r.value; } } if (glass === "blank" && tube.open === 1 && tube.wash < .5) glass = "head"; }
    if (!short) {
      Object.assign(C, { rows: [], first: true, typing: true, prompt: false, more: false, shown: 1e9 }); glass = "console"; yield calm ? 0 : .3; C.rows = V.rows(["BARK ROM version 0.37Q"]); A.play.line(); yield calm ? 0 : .7;
      C.rows.push(...V.rows([">get up, lazy machine"])); C.shown = 1; yield* type(">get up, lazy machine"); yield calm ? 0 : .25; C.rows.push(...V.rows([">OK"])); C.shown = 1e9; A.play.yes(); yield calm ? .4 : .5; glass = "blank"; yield calm ? 0 : .25;
      fast = false; glass = "mission"; L.step = 0; A.play.line(); yield calm ? 0 : .25; L.step = 1; A.play.line(); yield calm ? 0 : .25; L.step = 2; M.wait = !C.ahead.length; if (M.wait) say("Press Enter."); tell("MISSION FIG. HURRY 10. Press Enter."); while (M.wait) { yield .05; fast = false; } A.play.yes(); fast = C.ahead.length > 0; // a line is waiting: no more ceremony
      glass = "cursor"; yield calm ? 0 : .7; const all = V.LIST.reduce((n, [k, v]) => n + k.length + v.length, 15); glass = "list"; for (L.shown = 0; L.shown <= all && !calm; L.shown += 1) { A.play.letter(); yield 1 / 26; } L.shown = 1e9; tell("branches OK. electricity OK. ship UNFINISHED. SUPPER IN 52 min"); yield 1.1; glass = "blank"; yield calm ? 0 : .25;
    }
    fast = false; C.first = C.typing = false; C.rows = []; toConsole(short ? [s.name ? { big: s.name } : "hello again.", ...N.hint(s)] : s.done || s.loaded.length ? ["hello" + (s.name ? " " + s.name : "") + ". you came back.", ...N.hint(s)] : N.enter(s, "read me").out);
  }
  let waitOn = 0;

  /* ----- the console ----- */
  function toConsole(out, echo) { glass = "console"; say(""); scene("console"); C.prompt = false; C.first = C.typing = false; H.night = false; if (echo) C.rows.push(...V.rows([echo])); print(out); }
  function print(out, { slow = false, act = null, page = false, echo = [] } = {}) {
    const rows = V.rows(out), size = rows.reduce((n, r) => n + r.n, 0); if (size >= V.ROWS - 1 || page) C.rows = [...echo]; C.queue = rows; // a long answer needs the whole glass; the echo goes when the last line comes
    C.act = act; C.slow = slow; C.shown = 1e9; C.more = false; C.prompt = !rows.length; C.used = 0;
    const text = (r) => r.text ?? (r.items ? r.items.map((i) => i.item).join(", ") : r.big ?? (r.pic ? "a map: the tree, the hens, the tower, the quarry and fig" : `${r.k}: ${r.v}`)); if (rows.length) tell(rows.map(text).join("\n")); if (s.set.sound !== "off" && C.slow) A.play.line(); words(); dirty = true;
    if (!rows.length) finish();
  }
  const length = (r) => (r.text ?? (r.k ? r.k + r.v : r.big ?? "")).length;
  function room_(n) { while (C.rows.reduce((k, r) => k + r.n, 0) + n > V.ROWS - 1) C.rows.shift(); }
  function flow(dt) { // the letters come out one after the other
    if (C.prompt && !script && C.ahead.length) { const next = C.ahead.shift(); if (next.trim() || s.writing) obey(next); return; }
    if (C.prompt || C.more || (!C.queue.length && C.shown >= 1e9)) return; const last = C.rows[C.rows.length - 1];
    if (C.shown < 1e9) { C.shown += dt * (C.slow ? 60 : 130) * (fast ? 99 : 1); C.typing = true; dirty = true; if (last && C.shown < length(last) && !calm) return; C.shown = 1e9; if (C.slow && !calm && !fast) { C.rest = .16; if (last?.ok === false) A.play.no(); else A.play.line(); } if (!C.queue.length) { C.typing = false; finish(); return; } }
    if (C.rest > 0 && !fast) { C.rest -= dt; return; }
    const next = C.queue[0]; if (C.used + next.n > V.ROWS - 1 && C.ahead.length) C.used = 0; // somebody has gone on: the page rolls
    else if (C.used + next.n > V.ROWS - 1) { C.more = true; C.typing = fast = false; words(); dirty = true; return; }
    C.queue.shift(); C.used += next.n; room_(next.n); C.rows.push(next); C.shown = 0; dirty = true;
  }
  function finish() { C.prompt = true; C.typing = fast = false; dirty = true; words(); const act = C.act; C.act = null; if (act) { C.prompt = false; run((function* () { yield calm ? .3 : .55; go(act); })()); } }
  /* A line is obeyed when the machine is ready. Until then it waits its turn in C.ahead, and the machine writes faster. */
  function enter(text) {
    if (M.scene === "console" && C.prompt && !script && !C.ahead.length) { obey(text); return; }
    if (text.trim() || C.ahead.length) C.ahead.push(text); hurry();
  }
  function hurry() {
    if (M.scene === "boot") { if (M.wait) M.wait = false; else fast = true; return; }
    if (script || C.prompt) return;
    if (C.more) { C.more = false; if (!C.ahead.length) C.rows = []; C.used = 0; A.play.key(); words(); return; }
    fast = true;
  }
  /* The line is open from the moment the camera goes to the glass (coming). */
  function submit() { const text = line.value; line.value = C.line = ""; dirty = true; enter(text); }
  function obey(text) {
    if (!text.trim() && !s.writing) { A.play.no(); say(hints()); return; }
    if (past[0] !== text && text.trim()) past.unshift(text); at = -1; A.play.key(); const was = s.writing, said = (was ? "" : ">") + text.trim(), echo = V.rows([said]).map((r) => ({ ...r, dim: true })); room_(1); C.rows.push(...echo); tell(said);
    const r = N.enter(s, text); if (r.act === "clear") C.rows = []; if (r.act === "restart") { s = N.fresh(); sync(); store.set(null); paper(); C.rows = []; run(boot(false)); return; }
    C.writing = !!s.writing; sync(); save(); print(r.out, { slow: r.slow, act: r.act === "clear" ? null : r.act, echo }); say("");
  }
  const past = []; let at = -1;
  function sync() { H.spark = s.spark; H.loaded = s.loaded; H.passed = s.passed; H.done = s.done; A.set(s.set.sound); $("sound").setAttribute("aria-pressed", String(s.set.sound !== "off")); for (const b of document.querySelectorAll("[data-set]")) { const k = b.dataset.set; b.textContent = `${{ control: "Controls", wind: "Wind", sound: "Sound" }[k]}: ${N.SETTINGS[k].find((o) => o[0] === s.set[k])[1]}`; } dirty = true; }

  /* ----- the chooser ----- */
  function thing(by) { if (W.fly || M.scene !== "things") return; const i = N.ORDER.indexOf(W.id); W.id = N.ORDER[(i + by + N.ORDER.length) % N.ORDER.length]; W.spin = calm ? 20 : -50; A.play.move(); chooser(); }
  function chooser() { const t = N.THINGS[W.id], full = s.pack.length === N.SLOTS; $("pick").textContent = full ? "Send the arm" : s.pack.includes(W.id) ? "Already taken" : `Take the ${t.name}`; $("back").disabled = !s.pack.length; say(full ? "Six things. The arm can bring them to the ship." : `${t.name}: ${t.note}`); dirty = true; }
  function take() {
    if (M.scene !== "things" || W.fly) return; if (s.pack.length === N.SLOTS) { run(bring()); return; }
    if (!N.pick(s, W.id)) { A.play.no(); return; } A.play.take(); tell(`${N.THINGS[W.id].name}: box ${s.pack.length}.`); save(); W.fly = { id: W.id, t: 0 }; run((function* () { yield* over_(.5, (t) => { W.fly.t = t; }); W.fly = null; let i = N.ORDER.indexOf(W.id); do i = (i + 1) % N.ORDER.length; while (s.pack.includes(N.ORDER[i])); W.id = N.ORDER[i]; chooser(); })());
  }
  function drop(i) { if (M.scene !== "things" || W.fly || !s.pack.length) return; const id = N.putBack(s, i); if (!id) return; W.id = id; A.play.put(); save(); chooser(); }
  const GRAB = [[38, 62, 68, 0], [-24, -30, -40, 34]];
  function* bring() { // the arm takes the six things, one after the other
    N.load(s); sync(); save(); scene("walk"); say("The arm brings the six things to the ship."); zones = ["A"]; yield* fly("arm", .8); H.loaded = []; const pose = (a, b, sec) => over_(sec, (t) => { H.arm = a.map((v, i) => v + (b[i] - v) * ease(t)); });
    for (const id of s.loaded) { A.play.arm(); yield* pose(H.arm ?? R.REST, GRAB[0], .22); H.carry = id; yield* pose(GRAB[0], GRAB[1], .3); H.carry = null; A.play.put(); H.loaded = [...H.loaded, id]; }
    yield* pose(GRAB[1], R.REST, .25); H.arm = null; sync(); yield calm ? .5 : .1; scene("coming"); yield* fly("screen", .8); C.rows = []; toConsole(["six things, all in the ship.", ...N.hint(s)]);
  }

  /* ----- the settings ----- */
  function setting(k) { if (M.scene !== "settings") return; K.at = k; dirty = true; }
  function change(k) { if (M.scene !== "settings") return; if (k === "ok") { A.play.yes(); run((function* () { glass = "blank"; yield calm ? 0 : .25; C.rows = []; toConsole([`controls: ${label("control")}. wind: ${label("wind")}. sound: ${label("sound")}.`]); })()); return; } K.at = k; N.turnSetting(s, k); sync(); save(); A.play.move(); say(N.SETTINGS[k].find((o) => o[0] === s.set[k])[2]); }
  const label = (k) => N.SETTINGS[k].find((o) => o[0] === s.set[k])[1];

  /* ----- the tree house ----- */
  function* toRoom(stop, from = 0) { // leave what is open and look at a thing
    scene("walk"); say(""); if (from) yield* from; M.stop = STOPS.indexOf(stop); $("open").textContent = NAMES[stop]; zones = [R.eyeOf(stop).zone]; yield* labelOn(NAMES[stop]); scene("room"); tell(NAMES[stop]);
  }
  function walk(by) {
    if (M.scene !== "room" || script) return; const a = STOPS[M.stop], b = STOPS[(M.stop + by + STOPS.length) % STOPS.length]; A.play.step();
    run((function* () { scene("walk"); yield* labelOff(); zones = [...new Set([R.eyeOf(a).zone, R.eyeOf(b).zone])]; if (calm) zones = [R.eyeOf(b).zone]; yield* fly(b, WALK[`${a} ${b}`] ?? WALK[`${b} ${a}`]); M.stop = STOPS.indexOf(b); $("open").textContent = NAMES[b]; zones = [R.eyeOf(b).zone]; yield* labelOn(NAMES[b]); scene("room"); tell(NAMES[b]); })());
  }
  function open_() {
    if (M.scene !== "room" || script) return; const stop = STOPS[M.stop]; A.play.yes(); M.press = 1;
    run((function* () {
      scene("walk"); yield calm ? 0 : .08; yield* labelOff(); M.labelOn = false;
      if (stop === "computer") yield* toScreen(); else if (stop === "arm") { A.play.arm(); yield* over_(.5, (t) => { const k = Math.sin(t * Math.PI); H.arm = R.REST.map((v, i) => v + (GRAB[0][i] - v) * k * .5); }); H.arm = null; yield* fly("computer", .75); yield* toScreen("things"); }
      else if (stop === "cupboard") yield* toGlove(); else if (stop === "ship") yield* toShip(); else if (stop === "pictures") yield* toFilms(); else yield* night();
    })());
  }
  function* toScreen(what) { if (!what) scene("coming"); const on = tubeOn(), look = fly("screen", .9); let r = on.next(), q = look.next(), w = r.value ?? 0; while (!r.done || !q.done) { yield 1 / 60; if (!q.done) q = look.next(); if (!r.done) { w -= 1 / 60; if (w <= 0) { r = on.next(); w = r.value ?? 0; } } } if (what) goScreen(what); else { C.rows = []; toConsole([s.name ? `hello ${s.name}.` : "hello.", ...N.hint(s)]); } }
  function goScreen(what) { if (what === "things") { glass = "things"; W.fly = null; scene("things"); chooser(); } else { glass = "settings"; K.at = "wind"; scene("settings"); say("Three settings of this machine. They are real."); } }

  /* ----- the cupboard ----- */
  function* toGlove() { yield* fly("glove", .7); scene("cupboard"); glove(); yield* labelOn("Your hand here", false); }
  function glove() { $("hand").textContent = H.lid ? (s.spark ? "Close it" : "Take the jar") : "Hold your hand on the glove"; say(H.lid ? (s.spark ? "Only the helmet is left. Quim says: helmets are for landing." : "Lightning, in a jar.") : s.name ? "Hold until the lamp is green." : "A red lamp. It knows only its friends. At the computer: friend and your name."); }
  let press = null;
  function hand(down) {
    if (M.scene !== "cupboard") return;
    if (H.lid === 1) { if (!down || script) return; run(s.spark ? shut() : jar()); return; } if (H.lid) return;
    if (!down) { if (press && !H.green) { if (performance.now() - press.since > 1100) { green(); return; } press = null; H.touch = 0; say("Too short. Hold until the lamp is green."); dirty = true; } return; }
    if (press || script) return; A.play.click(); if (!s.name) { A.play.no(); say("The lamp stays red: it does not know you. At the computer, type: friend and your name."); H.touch = 0; run((function* () { for (let i = 0; i < 3 && !calm; i++) { H.night = true; yield .12; H.night = false; yield .12; } M.labelOn = true; M.label = "It does not know you"; yield 2.2; M.label = "Your hand here"; })()); return; }
    press = { t: 0, since: performance.now() }; say("Hold …"); dirty = true;
  }
  function holding(dt) { if (!press) return; press.t += dt; if (press.t > .35 && !H.touch) { H.touch = 1; A.play.lamp(); dirty = true; } if (press.t > 1.1) green(); }
  function green() { press = null; H.touch = 1; H.green = true; A.play.lamp(); run(lid()); }
  function* lid() { say(`Green. Hello, ${s.name}.`); yield calm ? .3 : .55; M.labelOn = false; A.play.slide(); const q = fly("inside", 1); for (let r = q.next(), t = 0; ; r = q.next()) { t += 1 / 60; H.lid = calm || r.done ? .999 : ease(Math.min(1, t)) * .999; if (r.done) break; yield r.value; } H.lid = 1; H.touch = 0; glove(); yield* labelOn(s.spark ? "Only the helmet" : "Take the jar", true); $("hand").focus({ preventScroll: true }); }
  function* jar() { M.press = 1; A.play.spark(); s.spark = true; sync(); save(); say("You have the spark. It goes to the ship. Now type check at the computer."); tell("You have the spark."); yield* labelOff(); M.labelOn = false; yield .7; yield* shut(); }
  function* shut() { M.labelOn = false; A.play.slide(); yield* fly("cupboard", .8, (t) => { H.lid = 1 - t; }); H.lid = 0; H.green = false; yield* toRoom("cupboard"); }

  /* ----- the ship ----- */
  const PANEL_SAY = () => (s.passed || s.done ? (H.sw.every(Boolean) ? "The green ball is awake. Push the lever." : "Three switches: fan, lantern, spark. Then the lever.") : "The panel is dead. " + hints());
  function* dip(f) { yield* over_(.25, (t) => { fade = 1 - t; }); f(); yield* over_(.3, (t) => { fade = t; }); fade = 1; }
  function* toShip() { const a = { ...cam }; yield* over_(.5, (t) => { cam = { ...a, x: a.x + 200 * ease(t) }; fade = 1 - t; }); board(); yield* over_(.35, (t) => { fade = t; }); fade = 1; scene("ship"); yield* labelOn(panelLabel(), false); }
  const panelLabel = () => (s.passed || s.done ? (H.sw.every(Boolean) ? "Push the lever" : "Three switches") : "No spark, no ship");
  function board() { place("lean"); Object.assign(SK, { docked: true, hatch: 0, white: 0, live: false, on: false }); H.sw = [false, false, false]; H.live = false; H.push = H.stick = 0; H.red = H.blue = false; flight = N.flight(s.set, Math.random() * 6); switches(); say(PANEL_SAY()); }
  function switches() { document.querySelectorAll("[data-switch]").forEach((b, i) => b.setAttribute("aria-pressed", String(H.sw[i]))); }
  function flick(i) { if (M.scene !== "ship" || script) return; A.play.click(); H.sw[i] = !H.sw[i]; const ready = s.passed || s.done; H.red = ready && H.sw[0]; H.blue = ready && H.sw[2]; const on = ready && H.sw.every(Boolean); if (on && !H.live) A.play.yes(); H.live = SK.live = on; M.label = panelLabel(); switches(); say(PANEL_SAY()); dirty = true; }
  function lever() {
    if (M.scene !== "ship" || script) return; A.play.click();
    if (!H.live) { A.play.no(); say(PANEL_SAY()); run((function* () { yield* over_(.2, (t) => { H.push = .25 * Math.sin(t * Math.PI); }); H.push = 0; })()); return; }
    run((function* () { M.labelOn = false; A.play.on(); say("The roof opens."); yield* over_(.5, (t) => { H.push = t; }); H.push = 1; yield* fly("fly", 1, (t) => { SK.hatch = ease(t); }); yield* over_(.45, (t) => { SK.white = t; }); SK.docked = false; SK.white = 1; scene("fly"); yield* over_(.6, (t) => { SK.white = 1 - t; }); SK.white = 0; say("Keep Fig on the cross of the green ball. The arrows turn the ship."); tell("You fly. Keep Fig on the cross."); yield* labelOn("Fig on the cross", false); yield 3.5; yield* labelOff(); M.labelOn = false; })());
  }
  const keysDown = new Set(); let steerSay = 0;
  function steer() { const d = { dx: 0, dy: 0 }; for (const k of keysDown) { const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k]; if (v) { d.dx += v[0]; d.dy += v[1]; } } if (M.steer) { d.dx += M.steer[0]; d.dy += M.steer[1]; } d.dx = Math.max(-1, Math.min(1, d.dx)); d.dy = Math.max(-1, Math.min(1, d.dy)); return d; }
  function flying(dt) {
    if (M.scene !== "fly" || !flight || flight.there) return; const d = steer(), was = flight.on; N.fly(flight, dt, d); H.stick += (-d.dx * 24 - H.stick) * Math.min(1, dt * 9); H.push += (1 - d.dy * .3 - H.push) * Math.min(1, dt * 9); SK.on = flight.on; if (flight.on !== was) A.play[flight.on ? "lamp" : "move"]();
    H.needle = 205 - 250 * (1 - flight.far / 100); H.little = 60 - flight.t * 6; H.red = !flight.on; H.blue = flight.on; steerSay -= dt;
    if (steerSay <= 0) { steerSay = 2.5; const far = Math.ceil(flight.far), side = Math.abs(flight.x) > Math.abs(flight.y) ? (flight.x > 0 ? "right" : "left") : flight.y > 0 ? "up" : "down"; say(flight.on ? `Good. She is ${far} metres away.` : `She is ${side}, ${far} metres away. ${s.set.control === "kite" ? "Pull the other way: it is like a kite." : ""}`); }
    if (flight.there) run(got()); dirty = true;
  }
  function* got() { const first = !s.done; keysDown.clear(); M.steer = null; A.play.goat(); N.land(s, flight); sync(); save(); say(`Fig is on board. ${s.trip} seconds.`); tell("Fig is on board."); yield* labelOn("Meh!", false); yield 1.8; M.labelOn = false; yield* dip(() => { place("ship"); }); A.play.song(); yield* labelOn("Home", false); yield 2; yield* labelOff(); M.labelOn = false; yield* dip(() => { place("computer"); }); yield* toScreenOn(first); }
  function* toScreenOn(first) { scene("coming"); yield* fly("screen", .1); yield* tubeOn(); C.rows = []; toConsole([...N.enter(s, "read log").out, ...(first ? ["there is a new film in   pictures"] : [])]); }
  function climb() { if (!["ship", "fly"].includes(M.scene) || (script && M.scene === "ship")) return; script = null; SK.white = 0; keysDown.clear(); M.steer = null; run((function* () { M.labelOn = false; scene("walk"); yield* dip(() => { place("ship"); H.push = 0; H.live = false; }); yield* toRoom("ship"); })()); }

  /* ----- the films, the switch ----- */
  function* toFilms() { H.beam = true; A.play.click(); const a = { ...cam }; yield* over_(.9, (t) => { cam = { ...a, z: a.z + 110 * ease(t), x: a.x - 14 * t }; }); scene("pictures"); D.t = 0; yield* over_(.75, (t) => { D.open = t; }); D.open = 1; D.t = 0; film(0); }
  function film(by) { D.at = (D.at + by + P.FILMS.length) % P.FILMS.length; D.t = 0; const f = P.FILMS[D.at]; if (by) A.play.move(); say(f.locked && !s.done ? "This film is not made yet. First somebody has to bring Fig home." : `Film ${D.at + 1}: ${f.name}.`); dirty = true; }
  function closeFilms() { if (M.scene !== "pictures" || script) return; run((function* () { A.play.click(); yield* over_(.6, (t) => { D.open = 1 - t; }); D.open = 0; H.beam = false; yield* fly("pictures", .5); yield* toRoom("pictures"); })()); }
  function* night() { say("Good night."); A.play.click(); yield* over_(.45, (t) => { H.handle = ease(t); }); H.handle = 1; A.play.spark(); yield calm ? .2 : .25; A.play.off(); yield* over_(.3, (t) => { squeeze = { y: 1 - t * .995, dot: 0 }; }); yield* over_(.45, (t) => { squeeze = { y: 0, dot: 1 - t, line: 1 - Math.min(1, t * 2.4) }; }); squeeze = { y: 0, dot: 0, line: 0 }; tube.open = 0; scene("off"); say("It is all dark. Any key turns it on again."); }

  /* ----- to a part, from wherever ----- */
  const onGlass = () => ["boot", "console", "things", "settings"].includes(M.scene);
  function go(what) {
    script = null; fast = false; press = null; keysDown.clear(); M.wait = false; M.labelOn = false; W.fly = null; H.carry = null; H.arm = null; H.touch = 0; H.green = H.night = false; H.lid = 0; SK.white = 0; fade = 1; const glassy = onGlass(); C.queue = []; C.act = null; C.more = false; C.shown = 1e9; C.first = C.typing = false; if (M.scene === "off" || squeeze) { squeeze = null; H.handle = 0; } D.open = 0; H.beam = false; sync();
    if (what === "off") { M.stop = 5; $("open").textContent = NAMES.off; run((function* () { yield* tubeOff(); place("computer"); scene("walk"); yield* dip(() => place("off")); yield* night(); })()); return; }
    if (["things", "settings", "computer"].includes(what)) { const open = () => { if (what === "computer") { C.rows = []; toConsole([s.name ? `hello ${s.name}.` : "hello.", ...N.hint(s)]); } else goScreen(what); }; if (glassy && tube.open === 1) { place("screen"); open(); } else { place("computer"); run((function* () { scene("walk"); yield* toScreen(what === "computer" ? null : what); })()); } return; }
    const stop = { room: "computer", arm: "arm", cupboard: "cupboard", ship: "ship", pictures: "pictures" }[what];
    run((function* () {
      scene("walk"); say("");
      if (glassy) { zones = ["A"]; const off = tubeOff(), back = fly("computer", .9); let r = off.next(), q = back.next(), w = r.value ?? 0; while (!r.done || !q.done) { yield 1 / 60; if (!q.done) q = back.next(); if (!r.done) { w -= 1 / 60; if (w <= 0) { r = off.next(); w = r.value ?? 0; } } } tube.open = 0; } else { tube.open = 0; if (stop === "computer") yield* dip(() => place("computer")); }
      if (what === "room") { yield* toRoom("computer"); return; }
      if (stop === "cupboard" && glassy) yield* fly("cupboard", 1.1); else if (stop !== "computer") yield* dip(() => place(stop)); M.stop = STOPS.indexOf(stop);
      if (what === "cupboard") yield* toGlove(); else if (what === "ship") yield* toShip(); else if (what === "pictures") yield* toFilms(); else yield* toRoom(stop);
    })());
  }
  function escape() { if (M.scene === "boot") { hurry(); return; } if (M.scene === "console") { if (C.line || C.ahead.length) { line.value = C.line = ""; C.ahead = []; dirty = true; } else go("room"); return; } if (script && M.scene !== "fly") return; if (M.scene === "things" || M.scene === "settings") go("computer"); else if (M.scene === "cupboard") { if (H.lid === 1) run(shut()); else run((function* () { M.labelOn = false; yield* fly("cupboard", .6); yield* toRoom("cupboard"); })()); } else if (M.scene === "ship" || M.scene === "fly") { script = null; climb(); } else if (M.scene === "pictures") closeFilms(); else if (M.scene === "room") go("computer"); }
  function wake() { if (M.scene === "off" && !script) run(boot(true)); }

  /* ----- drawing ----- */
  let house = null, view = { w: 0, h: 0, k: 1, x: 0 }; const flat = document.createElement("canvas"), sky = document.createElement("canvas"), ball = document.createElement("canvas"); flat.width = V.WIDTH; flat.height = V.HEIGHT; sky.width = 1024; sky.height = 576; ball.width = ball.height = 256;
  const fc = flat.getContext("2d"), sc = sky.getContext("2d"), bc = ball.getContext("2d"), oc = over.getContext("2d");
  /* A slow computer gets a smaller picture. The glass at rest has its own scale: only the glass is painted again, and it is for reading.
     One picture above 400 ms lowers the scale at once, six slow ones too; it grows after twenty quick ones, if the bigger picture would still be quick. */
  const scales = { move: { q: 1, limit: 45, least: 380 }, rest: { q: 1, limit: 120, least: 380 } }; for (const p of Object.values(scales)) Object.assign(p, { slow: 0, quick: 0, wait: 10, not: 0 });
  function judge(cost, p) {
    const q = p.q; if (cost > 400) p.q *= Math.max(.5, Math.sqrt(200 / cost)); else if (cost > p.limit) { p.quick = 0; if (++p.slow > 5) { p.slow = 0; p.q *= .8; } } else { p.slow = Math.max(0, p.slow - .25); if (cost * 1.9 < p.limit && ++p.quick > 20 && M.t > p.not && p.q < 1) p.q *= 1.25; }
    p.q = Math.max(.1, Math.min(1, p.q)); if (p.q === q) return; if (p.q < q) { p.not = M.t + p.wait; p.wait = Math.min(300, p.wait * 2); } p.slow = p.quick = 0; size();
  }
  const glassRests = () => ["console", "things", "settings"].includes(M.scene) && tube.open === 1 && !tube.wash; let rested = false;
  function size() { const w = stage.clientWidth || 640, h = stage.clientHeight || 480, dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(dpr, Math.sqrt(1.9e6 / (w * h))); over.width = Math.round(w * dpr); over.height = Math.round(h * dpr); const p = scales[glassRests() ? "rest" : "move"], q = Math.min(1, Math.max(p.q, p.least / (h * k))), a = Math.round(w * k * q), b = Math.round(h * k * q); if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; } view = { w, h, k: h / 480, x: (w - 640 * h / 480) / 2, dpr }; dirty = true; }
  const beat = () => calm || Math.floor(M.t * 2.7) % 2 === 0;
  function glassState() { const c = { calm, cursor: beat() }; if (glass === "console") return { mode: glass, ...C, ...c, line: C.line, writing: C.writing }; if (glass === "mission") return { mode: glass, step: L.step, ...c }; if (glass === "list") return { mode: glass, shown: L.shown }; if (glass === "things") return { mode: glass, id: W.id, spin: W.spin, fly: W.fly, blink: beat(), pack: s.pack, full: s.pack.length === N.SLOTS && !W.fly }; if (glass === "settings") return { mode: glass, at: K.at, spin: K.spin, set: s.set }; return { mode: glass, ...c }; }
  function draw() {
    const seen = tube.open > 0 && zones.includes("A"); if (seen) V.paint(fc, glassState(), M.t); oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, over.width, over.height); const F = zones.includes("F"); if (F) { SK.calm = calm; P.sky(sc, flight, SK); P.radar(bc, { ...flight, x: flight.x, y: flight.y }, SK); }
    if (house) {
      if (seen || !house.fed) { house.view.picture("flat", 0, flat, true); house.fed = true; } if (F || !house.fedF) { house.view.picture("radar", 2, ball, true); house.view.picture("sky", 3, sky); house.fedF = true; }
      H.open = tube.open; H.wash = tube.flash; R.pose(house, H); const list = zones.map((z) => house.zones[z]), moving = H.carry || H.arm || H.lid || M.scene === "ship" || M.scene === "fly" || H.handle; if (moving || house.last !== zones.join() || house.was) { for (const z of list) z.stale = true; } house.was = moving; house.last = zones.join();
      const big = glass === "settings", eye = G.mul(G.move(cam.x, cam.y, cam.z), G.turn("y", cam.yaw)), bandY = calm ? 0 : [-14, 90, 222, 352][Math.floor(M.t * 10) % 4];
      const same = JSON.stringify([cam, zones, H, tube, fade, canvas.width, canvas.height, glass === "settings"]), only = same === house.same && seen && !F ? "glass" : null; house.same = same;
      house.view.draw(list, eye, { open: tube.open, band: !calm && !big && tube.open === 1, bandY: bandY + 16, wash: tube.wash, flash: tube.flash, dot: tube.dot, edge: big ? 1 : 0, glare: big ? [168, 236, 100, .72] : ["things", "list", "cursor"].includes(glass) && tube.open ? [223, 137, 40, 0] : tube.open ? [223, 137, 40, .95] : [180, 300, 130, .22], fade }, only);
    } else plain(F, seen);
    const o = view.dpr * view.k; oc.setTransform(o, 0, 0, o, view.x * view.dpr, 0);
    if (M.labelOn && (M.scene !== "boot")) P.label(oc, M.label, M.open, { arrows: ["room", "walk"].includes(M.scene), ok: M.okOn, press: M.press, at: M.okOn ? 417 : M.scene === "fly" ? 62 : 452 });
    if (D.open > 0) P.films(oc, { ...D, done: s.done, calm }, M.t);
    if (squeeze) { oc.setTransform(o, 0, 0, o, view.x * view.dpr, 0); const X = -view.x / view.k, Wd = view.w / view.k; oc.fillStyle = "#000"; const h = 240 * squeeze.y; if (h) { oc.fillRect(X, 0, Wd, 240 - h); oc.fillRect(X, 240 + h, Wd, 240 - h); } else oc.fillRect(X, 0, Wd, 480); if (squeeze.y > 0) { oc.fillStyle = `rgba(255,255,255,${.8 * (1 - squeeze.y)})`; oc.fillRect(X, 240 - h, Wd, h * 2); } if (squeeze.line > 0) { oc.fillStyle = "#fff"; const w = Wd * squeeze.line; oc.fillRect(320 - w / 2, 238.6, w, 2.8); } if (squeeze.dot > 0) { const g = oc.createRadialGradient(320, 240, 0, 320, 240, 34 * squeeze.dot + 4); g.addColorStop(0, "#fff"); g.addColorStop(.35, "#e8f6ff"); g.addColorStop(1, "rgba(90,150,255,0)"); oc.fillStyle = g; oc.fillRect(270, 190, 100, 100); } }
  }
  /* Without WebGL 2 there is no tree house, but the machine, the labels, the films and the flight still work. */
  function plain(F, seen) {
    const o = view.dpr * view.k; oc.setTransform(o, 0, 0, o, view.x * view.dpr, 0); oc.fillStyle = "#14130d"; oc.fillRect(-2000, 0, 4640, 480);
    if (seen) { oc.fillStyle = "#003808"; oc.fillRect(0, 0, 640, 480); oc.globalCompositeOperation = "lighter"; oc.drawImage(flat, -20, -20, 680, 520); oc.globalCompositeOperation = "multiply"; oc.fillStyle = "#20ff20"; oc.fillRect(0, 0, 640, 480); oc.globalCompositeOperation = "source-over"; }
    else if (F) { oc.drawImage(sky, 280, 100, 480, 270, 0, 0, 640, 360); oc.fillStyle = "#6d7174"; oc.beginPath(); oc.ellipse(320, 480, 330, 190, 0, 0, 7); oc.fill(); oc.drawImage(ball, 250, 300, 170, 170); if (M.scene === "ship") H.sw.forEach((v, i) => { oc.fillStyle = v ? "#ff4a18" : "#5c1408"; oc.fillRect(R.SWITCHES[i][0] - 13, R.SWITCHES[i][1] - 27, 26, 54); }); }
    else { const c = STOPS[M.stop]; oc.strokeStyle = "#8b7f56"; for (let i = -12; i < 20; i++) { oc.lineWidth = 2; oc.beginPath(); oc.moveTo(i * 60, 0); oc.lineTo(i * 60, 480); oc.stroke(); } const show = c === "arm" ? "clock" : c === "ship" ? "umbrella" : c === "pictures" ? "candle" : "lantern"; T.wires(oc, T.solid(show), { x: 320, y: 200, size: 1.4, spin: 20, stroke: "#c9b87a", fill: "#14130d" }); }
  }

  /* ----- every picture ----- */
  let before = 0, rest = 0, unseen = false; document.addEventListener?.("visibilitychange", () => { unseen = true; }); // a hidden page has no pictures: its next cost says nothing
  function step(dt, real = dt) {
    M.t += dt; tick(dt); if (M.scene === "console") flow(dt); holding(real); flying(dt);
    if (M.scene === "things" && !calm) { W.spin += dt * 62; dirty = true; } if (M.scene === "settings" && !calm) { K.spin += dt * 110; dirty = true; } if (M.scene === "pictures") { if (!calm) H.film += dt; D.t += dt; dirty = true; if (H.beam && s.set.sound !== "off" && Math.floor(M.t * 8) !== Math.floor((M.t - dt) * 8)) A.play.letter(); }
    if (H.live) { SK.sweep += calm ? 0 : dt * .5; dirty = true; } if (tube.open === 1 && !calm && Math.floor(M.t * 10) !== Math.floor((M.t - dt) * 10)) dirty = true;
  }
  function frame(now) {
    if (held) return; const real = Math.min(1, (now - before) / 1000 || 0), dt = Math.min(.25, real); before = now; step(dt, real);
    const cost = house ? house.view.busy() : -1; if (cost !== Infinity) {
      if (cost >= 0) { if (!unseen) judge(cost, scales[rested ? "rest" : "move"]); unseen = false; rest = cost > 45 ? now + Math.min(400, cost) / 2 : 0; } // a slow computer gets time for the keys too
      if (glassRests() !== rested) { rested = !rested; size(); }
      if (dirty && now >= rest) { dirty = false; draw(); house?.view.mark(); }
    }
    requestAnimationFrame(frame);
  }

  /* ----- keys ----- */
  const inBar = (e) => e.closest?.(".site-bar, details");
  addEventListener("keydown", (e) => {
    A.resume(); const k = e.key, f = { F1: "computer", F2: "room", F3: "cupboard", F4: "ship" }[k]; if (f) { e.preventDefault(); if (!e.repeat) tab(f); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || inBar(e.target)) return; if (k === "Escape") { e.preventDefault(); escape(); return; }
    const sc = M.scene, button = e.target.closest?.("button"), text = e.target === line, go_ = (fn) => { e.preventDefault(); fn(); };
    if (sc === "off") { if (!["Tab", "Shift"].includes(k)) go_(wake); return; }
    if (sc === "boot") { if (k === "Enter") go_(submit); else if (k === " " && !C.line) go_(hurry); else if (k.length === 1) { if (!M.wait) fast = true; if (!text) line.focus({ preventScroll: true }); } return; }
    if (sc === "console") {
      if (text) { if (k === "ArrowUp" || k === "ArrowDown") go_(() => { at = Math.max(-1, Math.min(past.length - 1, at + (k === "ArrowUp" ? 1 : -1))); line.value = C.line = past[at] ?? ""; dirty = true; }); else if (k === "Tab" && !e.shiftKey) { const c = N.complete(s, line.value); if (c) go_(() => { line.value = C.line = c; dirty = true; }); } else if (k !== "Enter" && k.length === 1 && !C.prompt) { if (C.more) { if (k === " " && !C.line) go_(hurry); } else fast = true; } }
      else if (k.length === 1 && k !== " ") { line.focus({ preventScroll: true }); if (!C.prompt) fast = true; } return;
    }
    const press_ = (k === "Enter" || k === " ") && !button, arrow = { ArrowLeft: -1, ArrowRight: 1 }[k];
    if (sc === "things") { if (arrow) go_(() => thing(arrow)); else if (press_) go_(take); else if (k === "Backspace" || k === "Delete") go_(() => drop()); }
    else if (sc === "settings") { const order = ["control", "wind", "sound"]; if (arrow) go_(() => { const i = order.indexOf(K.at === "ok" ? "wind" : K.at); mark(order[(i + arrow + 3) % 3]); }); else if (k === "ArrowDown") go_(() => mark("ok")); else if (k === "ArrowUp") go_(() => mark("wind")); else if (press_) go_(() => change(K.at)); }
    else if (sc === "room") { if (arrow) go_(() => walk(arrow)); else if (press_) go_(open_); }
    else if (sc === "cupboard") { if (k === "Enter" || k === " ") { if (button && button.id !== "hand") return; e.preventDefault(); if (!e.repeat) hand(true); } }
    else if (sc === "ship") { if ("123".includes(k)) go_(() => flick(+k - 1)); else if (k === "ArrowUp" || press_) go_(lever); }
    else if (sc === "fly") { if (k.startsWith("Arrow")) { e.preventDefault(); keysDown.add(k); } }
    else if (sc === "pictures") { if (arrow) go_(() => film(arrow)); else if (press_) go_(() => { D.t = 0; dirty = true; }); }
  });
  const mark = (k) => { K.at = k; const b = k === "ok" ? $("set-ok") : document.querySelector(`[data-set="${k}"]`); b.focus({ preventScroll: true }); A.play.move(); dirty = true; };
  addEventListener("keyup", (e) => { keysDown.delete(e.key); if (M.scene === "cupboard" && (e.key === "Enter" || e.key === " ")) { if (e.target.id === "hand") e.preventDefault(); hand(false); } });
  addEventListener("blur", () => { keysDown.clear(); M.steer = null; hand(false); });

  /* ----- buttons ----- */
  $("ask").addEventListener("submit", (e) => { e.preventDefault(); submit(); });
  line.addEventListener("input", () => { C.line = line.value; A.play.key(); dirty = true; });
  $("words").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || script) return; if (e.detail > 1) { hurry(); return; } const w = b.dataset.line; line.focus({ preventScroll: true }); enter(w); });
  const click = (id, f) => $(id).addEventListener("click", f);
  click("prev", () => thing(-1)); click("next", () => thing(1)); click("pick", take); click("back", () => drop()); click("leave", () => { go("computer"); print(N.enter(s, "read ship").out, { page: true }); });
  for (const b of document.querySelectorAll("[data-set]")) { b.addEventListener("click", () => change(b.dataset.set)); b.addEventListener("focus", () => setting(b.dataset.set)); } click("set-ok", () => change("ok")); $("set-ok").addEventListener("focus", () => setting("ok"));
  click("left", () => walk(-1)); click("right", () => walk(1)); click("open", open_); click("away", escape); click("climb", climb); click("home", climb); click("lever", lever); click("wake", wake); click("film-prev", () => film(-1)); click("film-next", () => film(1)); click("film-play", () => { D.t = 0; dirty = true; }); click("film-close", closeFilms);
  for (const b of document.querySelectorAll("[data-switch]")) b.addEventListener("click", () => flick(+b.dataset.switch));
  let pressed = false; $("hand").addEventListener("pointerdown", (e) => { pressed = true; e.target.setPointerCapture?.(e.pointerId); hand(true); }); $("hand").addEventListener("contextmenu", (e) => e.preventDefault());
  click("hand", (e) => { if (!pressed && e.detail === 0 && M.scene === "cupboard" && !press) hand(true); pressed = false; }); // a press from an assistive tool has no length: it holds by itself
  for (const b of document.querySelectorAll("[data-steer]")) { const v = b.dataset.steer.split(",").map(Number); b.addEventListener("pointerdown", (e) => { M.steer = v; b.setPointerCapture?.(e.pointerId); }); b.addEventListener("click", (e) => { if (e.detail === 0) { M.steer = v; setTimeout(() => { if (M.steer === v) M.steer = null; }, 350); } }); b.addEventListener("contextmenu", (e) => e.preventDefault()); }
  function tab(what) { if (what === "computer" && ["boot", "console"].includes(M.scene)) { line.focus(); return; } if (TAB[M.scene] === what && M.scene !== "off" && !script) return; go(what); }
  for (const t of ["computer", "room", "cupboard", "ship"]) click("tab-" + t, () => tab(t));
  click("sound", () => { s.set.sound = s.set.sound === "off" ? "loud" : "off"; sync(); save(); A.play.yes(); });

  /* ----- the picture itself can be pressed ----- */
  const spot = (e) => { const b = stage.getBoundingClientRect(); return [(e.clientX - b.left - view.x) / view.k, (e.clientY - b.top) / view.k]; }, near = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
  const toFlat = (x, y) => { const q = [(x - 311.6) / 320, (y - 252.1) / 320], r = q[0] ** 2 + q[1] ** 2, k = 1 + .00433 * r + .03046 * r * r; return [311.6 + (x - 311.6) * k, 252.1 + (y - 252.1) * k]; };
  const toPanel = (x, y) => { const [cx, cy, d] = [cam.x, cam.y, cam.z], k = (d - 30) / 640; return [320 + cx + (x - 320) * k, 240 - cy + (y - 240) * k]; };
  function what(x, y) { // what is under the pointer: a function to call, or nothing
    const c = M.scene; if (c === "boot") return hurry; if (c === "console") return () => { hurry(); line.focus({ preventScroll: true }); }; if (c === "off") return wake;
    if (c === "things") { const [a, b] = toFlat(x, y); for (let i = 0; i < N.SLOTS; i++) { const q = V.BOX(i); if (a > q.x && a < q.x + q.w && b > q.y && b < q.y + q.h) return i < s.pack.length ? () => drop(i) : null; } const q = V.WINDOW; if (a > q.x && a < q.x + q.w && b > q.y && b < q.y + q.h) return a < q.x + 60 ? () => thing(-1) : a > q.x + q.w - 60 ? () => thing(1) : take; return null; }
    if (c === "settings") { const [a, b] = toFlat(x, y); for (const [k, , px] of V.PANEL) if (Math.abs(a - px) < 86 && b > 105 && b < 312) return () => { mark(k); change(k); }; return near(a, b, 320, 380, 62) ? () => change("ok") : null; }
    if (c === "room") { if (y > 380) { if (x < 200) return () => walk(-1); if (x > 440) return () => walk(1); return open_; } if (x < 70) return () => walk(-1); if (x > 570) return () => walk(1); return open_; }
    if (c === "cupboard") return () => hand(true);
    if (c === "ship") { const [a, b] = toPanel(x, y); for (const [i, [px, py]] of R.SWITCHES.entries()) if (Math.abs(a - px) < 24 && Math.abs(b - py) < 38) return () => flick(i); return Math.abs(a - R.LEVER[0]) < 44 && b > 300 ? lever : null; }
    if (c === "pictures") { if (Math.abs(x - 320) < 76) { if (Math.abs(y - 411) < 20) return () => { D.t = 0; }; if (Math.abs(y - 454) < 20) return closeFilms; } if (y < 370) return () => film(x < 320 ? -1 : 1); return null; }
    return null;
  }
  const pull = (x, y) => { const dx = (x - 320) / 130, dy = -(y - (y > 300 ? 415 : 150)) / 110, r = Math.max(1, Math.hypot(dx, dy)); M.steer = [dx / r, dy / r]; };
  stage.addEventListener("pointerdown", (e) => { A.resume(); if (e.button) return; const [x, y] = spot(e); if (M.scene === "fly") { stage.setPointerCapture?.(e.pointerId); pull(x, y); e.preventDefault(); return; } const f = what(x, y); if (M.scene !== "console") e.preventDefault(); if (M.scene === "cupboard") stage.setPointerCapture?.(e.pointerId); if (f) { if (M.scene === "console" || M.scene === "boot") setTimeout(f); else f(); } });
  stage.addEventListener("pointermove", (e) => { const [x, y] = spot(e); if (M.scene === "fly" && M.steer && e.buttons) pull(x, y); stage.style.cursor = M.scene === "fly" ? "move" : what(x, y) ? "pointer" : ""; });
  addEventListener("pointerup", () => { M.steer = null; if (M.scene === "cupboard") hand(false); }); addEventListener("pointercancel", () => { M.steer = null; hand(false); });

  /* ----- begin ----- */
  let lost = 0, tries = 0; // a busy computer may refuse WebGL at the start: ask again a few times
  function make() { try { house = R.build(canvas); } catch (e) { console.warn(e); house = null; } if (house) { house.fed = house.fedF = false; if (house.view.soft) { scales.move.least = 240; scales.move.q = scales.rest.q = .1; } } canvas.hidden = !house; dirty = true; if (!house && tries++ < 4) setTimeout(() => { if (!house) { make(); size(); } }, 1500 * tries); }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); house = null; dirty = true; lost++; }); canvas.addEventListener("webglcontextrestored", () => { tries = 0; make(); size(); });
  window.NEST = { get s() { return s; }, set s(v) { s = v; sync(); paper(); }, M, C, W, K, H, D, SK, tube, get flight() { return flight; }, get script() { return script; }, get cam() { return cam; }, get glass() { return glass; }, get house() { return house; }, get lost() { return lost; }, scales, N, go, enter, judge, tab, walk, open: open_, take, thing, hand, flick, lever, steer: (v) => { M.steer = v; }, draw: () => { size(); draw(); }, async drawn() { for (let i = 0; i < 100 && !house; i++) await new Promise((r) => setTimeout(r, 100)); size(); draw(); draw(); house?.view.gl.readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame); }, step, hold: () => { held = true; for (const p of Object.values(scales)) p.q = 1; }, pass(sec) { for (let t = 0; t < sec; t += 1 / 60) step(1 / 60); }, restart() { run(boot(false)); }, rush() { for (let i = 0; i < 4000 && (script || C.queue.length || C.shown < 1e9) && !C.more && !M.wait; i++) { fast = true; step(1 / 30); } fast = false; }, toFlat };
  flight = N.flight(s.set); make(); sync(); paper(); size(); new ResizeObserver(size).observe(stage); line.focus({ preventScroll: true }); run(boot(false)); requestAnimationFrame((t) => { before = t; frame(t); });
})();
