"use strict";
/* MOTH: the page. Talk (S1), whole terminal (S2), switch-on (S3), lock (S4), letters (S5) and broken pictures (S6).
   Times measured on the store's trailers and clips: about 20 letters a second, 0.08 s before the first,
   cursor on 0.54 s and off 0.50 s, switch-on line 0.13 s, empty glass 0.10 s. Rules are in talk.js and works.js. */
(() => {
  const $ = (id) => document.getElementById(id);
  const { createMind, first, wrongCode, leftLock, stuck, lostGrid, leftGrid, opened, woke, practised } = MOTH_TALK, { createLock, createGrid, LIMIT } = MOTH_WORKS;
  const CPS = 20, BEFORE = .08, BETWEEN = .1, LINE = .13, EMPTY = .10;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), finger = matchMedia("(pointer: coarse)");
  const stage = $("stage"), screen = $("screen"), log = $("log"), input = $("line"), figure = (n) => String(n).padStart(2, "0");
  let mind, lock, grid, power, view, asleep, queue, now, after, turn, turns, plan, frozen = false, seconds = 60, random = Math.random, tries = 0, cam, moving;

  /* ---- sound: ours, off until asked for ---- */
  let audio = null;
  const tone = (f, long, level = .04, type = "square", to = f) => {
    if (!audio) return; const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long);
  };
  const sounds = { letter: () => tone(1150 + Math.random() * 140, .018, .010), key: () => tone(210, .03, .03, "triangle"), send: () => tone(330, .06, .03, "triangle", 260), figure: () => tone(520, .06), wrong: () => tone(150, .22, .05), right: () => { tone(520, .1); tone(780, .2, .03); }, on: () => tone(60, .35, .09, "sine", 7000), off: () => tone(5000, .3, .05, "sine", 50), held: () => tone(660, .12, .04, "triangle", 880), alarm: () => tone(120, .06, .04), lamp: () => tone(70, 1.6, .12, "sine", 140) };

  /* ---- a list of things to do, one after another, in seconds ---- */
  const later = (s, fn) => plan.push({ s, fn });
  const runPlan = (dt) => { let left = dt; while (plan.length) { const p = plan[0]; if (p.s > left + 1e-9) { p.s -= left; return; } left -= p.s; plan.shift(); p.fn(); } };

  /* ---- the log ---- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  function newTurn() { turn = el("div", "turn"); log.append(turn); turns.push(turn); turns.slice(0, -2).forEach((t) => t.classList.add("old")); }
  const down = () => { log.scrollTop = log.scrollHeight ?? 0; };
  function speak(lines, then = null, kind = "her") {
    lines.forEach((text) => queue.push({ text, kind, wait: queue.length || now ? BETWEEN : BEFORE }));
    if (then) after = then;
    $("live").textContent = lines.join(" ");
  }
  function typing(dt) { // the whole line is laid out at once, so that no word jumps to the next line half written
    while (dt > 0 && (now || queue.length)) {
      if (!now) { now = queue.shift(); now.n = 0; }
      if (now.wait > dt && !calm.matches) { now.wait -= dt; return; }
      if (!now.seen) { dt -= calm.matches ? 0 : now.wait; now.wait = 0; now.seen = el("span"); now.rest = el("span", "rest", now.text); const p = el("p", now.kind); p.append(now.seen, now.rest); turn.append(p); down(); }
      const before = Math.floor(now.n); now.n = calm.matches ? now.text.length : now.n + dt * CPS; dt = Math.max(0, (now.n - now.text.length) / CPS);
      const n = Math.min(now.text.length, Math.floor(now.n));
      if (n !== before) { now.seen.textContent = now.text.slice(0, n); now.rest.textContent = now.text.slice(n); if (now.text[n - 1] !== " ") sounds.letter(); }
      if (n < now.text.length) return;
      now = null;
    }
    if (!now && !queue.length && after) { const f = after; after = null; f(); }
  }
  function finish() { // show the rest of the answer at once
    for (const q of [now, ...queue].filter(Boolean)) { if (!q.seen) { const p = el("p", q.kind, q.text); turn.append(p); } else { q.seen.textContent = q.text; q.rest.textContent = ""; } }
    now = null; queue = []; down(); if (after) { const f = after; after = null; f(); }
  }

  /* ---- the glass ---- */
  function show(name) {
    view = name; screen.dataset.view = name;
    for (const id of ["talk", "lock", "broken", "console", "grid"]) $(id).hidden = id !== name;
    $("keypad").hidden = name !== "lock"; $("chips").hidden = name === "lock";
    if (name === "talk") { if (!finger.matches && cam === "near" && power === "on") input.focus({ preventScroll: true }); down(); }
    else if (name === "lock" || name === "grid") $(name).focus({ preventScroll: true });
    help();
  }
  function setPower(p) { power = p; stage.dataset.power = p; }
  function switchOn(then) {
    plan = []; setPower("line"); sounds.on();
    later(calm.matches ? 0 : LINE, () => setPower("empty")); later(calm.matches ? 0 : EMPTY, () => { setPower("on"); show(view); then?.(); });
  }
  function switchOff(then) { plan = []; setPower("shut"); sounds.off(); later(calm.matches ? 0 : LINE, () => { setPower("off"); help(); then?.(); }); }

  function press() { // the blue button
    if (power === "line" || power === "empty" || power === "shut") return;
    if (power === "off") {
      const again = asleep; view = "talk"; camera("near");
      switchOn(() => {
        if (again) { asleep = false; mind.s.after = true; mind.s.stage = "open"; newTurn(); speak(woke(mind.s.name)); }
        else if (!turns.length) { newTurn(); speak(first); }
        help();
      });
      return;
    }
    if (view !== "talk" || after) return;
    finish(); switchOff(() => later(.6, () => switchOn(() => { newTurn(); speak(practised); })));
  }

  /* ---- talking ---- */
  function send(text) {
    if (power !== "on" || view !== "talk") return;
    if (!text.trim()) { finish(); return; }
    if (after) { finish(); return; } // something is about to open: show the line and let it
    finish(); sounds.send(); input.value = ""; caret(); newTurn(); turn.append(el("p", "you", text.trim().slice(0, 200))); down();
    const r = mind.say(text);
    speak(r.lines, r.act ? () => later(r.act === "lamp" ? 1.2 : .5, { lock: openLock, grid: openGrid, lamp: lightLamp }[r.act]) : null);
    help();
  }
  function say(lines) { newTurn(); speak(lines); help(); }

  /* ---- S4: the lock ---- */
  function openLock() { lock = createLock(mind.s.year + mind.s.cabin); show("lock"); drawLock(); }
  function drawLock() {
    const d = $("digits"); d.dataset.tone = lock.tone;
    [...d.children].forEach((b, i) => { b.textContent = lock.digits[i] ?? ""; b.className = lock.state === "ready" && i === lock.digits.length ? "next" : ""; });
  }
  function digit(k) {
    if (view !== "lock") return;
    if (k === "x") { leaveLock(); return; }
    if (k === "back") { lock.rub(); drawLock(); return; }
    if (!lock.press(k)) return;
    drawLock(); sounds.figure(); $("live").textContent = `${lock.digits.length} of 4`;
    if (lock.state === "wrong") { sounds.wrong(); $("live").textContent = "Wrong code. The boxes are empty again."; help(); }
    if (lock.state === "right") {
      sounds.right(); mind.s.stage = "stuck"; $("live").textContent = "The code is right.";
      later(calm.matches ? .2 : .6, () => { show("talk"); newTurn(); speak(stuck, () => later(.6, breakUp)); help(); });
    }
  }
  function leaveLock() { if (lock.state === "right") return; const tried = lock.tries; show("talk"); say(tried ? wrongCode : leftLock); }

  /* ---- S6, then S5 ---- */
  function broken(step) { show("broken"); $("art").hidden = step > 3; $("torn").hidden = step < 4; if (step < 3) MOTH_BROKEN.draw($("art"), step); else if (step === 3) MOTH_BROKEN.bars($("art")); }
  function breakUp() {
    broken(0); sounds.wrong();
    if (calm.matches) { later(1.6, openGrid); return; }
    later(.4, () => broken(1)); later(.4, () => broken(2)); later(.4, () => broken(3)); later(.6, () => broken(4)); later(.9, openGrid);
  }
  function openGrid() {
    const text = tries ? ["bolt motor: once more, slower", "sorting letters...", "", "Ready"] : ["bolt motor: orders full of speech", "sorting letters...", "", "Ready"];
    show("console"); $("orders").textContent = text.slice(0, 2).join("\n"); later(.7, () => { $("orders").textContent = text.join("\n"); }); later(.7, startGrid);
  }
  function startGrid() {
    grid = createGrid({ random, seconds: (calm.matches ? 100 : seconds) + tries * 30 });
    const box = $("letters"); box.textContent = "";
    grid.cells.forEach((c, i) => { const b = el("button", "", c.ch); b.type = "button"; b.tabIndex = -1; b.dataset.i = i; box.append(b); });
    show("grid"); $("live").textContent = "Twelve rows of letters: " + Array.from({ length: 12 }, (_, r) => grid.cells.slice(r * 12, r * 12 + 12).map((c) => c.ch).join("")).join(", ") + ". Type the five words you find.";
    drawGrid();
  }
  function drawGrid() {
    const kids = $("letters").children; grid.cells.forEach((c, i) => { if (kids[i] && kids[i].dataset.s !== c.state) kids[i].dataset.s = c.state; });
    const e = $("echo"), text = grid.typed || (grid.left() ? "Type or pick the five words that are mine" : "That is all of them"); if (e.textContent !== text) { e.textContent = text; e.dataset.typed = grid.typed ? "1" : ""; }
    const n = `Alert ${grid.alert}/${LIMIT}  Read ${grid.percent()}%  Held ${5 - grid.left()}/5`; if ($("count").textContent !== n) $("count").textContent = n;
  }
  function held(word) { if (word) { sounds.held(); $("live").textContent = `${word}: held. ${grid.left()} left.`; } drawGrid(); }
  function gridStep(dt) {
    const alert = grid.alert; grid.step(dt); if (grid.alert > alert) sounds.alarm(); drawGrid();
    if (grid.state === "won") { grid.state = "over"; later(.7, () => { mind.s.stage = "open"; stage.dataset.door = "open"; tries = 0; show("talk"); newTurn(); speak(["> bolt 3 ......... drawn", "> hinge heaters .. on", "> lamp room ...... open"], null, "run"); newTurn(); speakAfter(opened(mind.s.name)); sounds.right(); }); }
    if (grid.state === "lost") { grid.state = "over"; tries++; sounds.wrong(); later(.9, () => { show("talk"); newTurn(); speak(lostGrid, () => later(.5, openGrid)); help(); }); }
  }
  function speakAfter(lines) { const t = turn, run = turns.at(-2); turn = run; after = () => { turn = t; speak(lines); help(); }; }
  function leaveGrid() { if (grid.state !== "reading") return; grid.state = "over"; show("talk"); say(leftGrid); }

  /* ---- the end: the lamp takes her power, and somebody has a button to press ---- */
  function lightLamp() { asleep = true; switchOff(() => { sounds.lamp(); stage.dataset.room = "lit"; camera("wide"); $("live").textContent = "The signal lamp is lit. The terminal is dark."; help(); $("chips").firstChild?.focus?.(); }); }

  /* ---- what is under the picture ---- */
  function chip(text, run, main) { const b = el("button", main ? "main" : "", text); b.type = "button"; b.addEventListener("click", run); return b; }
  function help() {
    const box = $("chips"), s = mind.s; box.textContent = "";
    let goal;
    if (power === "off" && !asleep) { goal = "A dark ship, 23 days adrift. The terminal in the corridor still has a blue light."; box.append(chip("Switch the terminal on", press, true)); }
    else if (asleep) { goal = "The lamp is lit, and MOTH went dark to feed it. You promised to press the blue button."; box.append(chip("Press the blue button", press, true)); }
    else if (view === "lock") goal = "Lock of the lamp room: four figures. Wrong figures do no harm.";
    else if (view === "grid") { goal = "Five of MOTH’s words are stuck between the letters. Type them, or pick them, before the reading gets there."; box.append(chip(grid?.slow ? "Read at full speed" : "Read more slowly", () => { grid.slow = !grid.slow; help(); }), chip("Back to talking", leaveGrid)); }
    else if (view === "broken" || view === "console") goal = "Something is wrong with the bolt.";
    else {
      goal = s.after ? "The tug Needle has seen your lamp, and you kept your promise. Stay and talk as long as you like." : s.stage === "open" ? "The lamp room is open. Light the lamp when you are both ready." : s.stage === "stuck" ? "The code was right, but the bolt is jammed. Ask for the door again." : "Goal: the signal lamp is behind the lamp room door, and only MOTH can open it. Talk to her.";
      mind.suggest().forEach((t) => box.append(chip(t, () => { send(t); })));
      if (s.after) box.append(chip("Start over", () => start()));
    }
    $("goal").textContent = goal;
    const n = mind.notes(); $("notes").textContent = n.length && !s.after && s.stage === "talk" ? `Noted: ${n.join("; ")}.` : ""; $("notes").hidden = !$("notes").textContent;
  }
  function caret() { const at = input.selectionStart ?? input.value.length; $("caret").style.setProperty("--n", at); $("caret").style.setProperty("--x", `${-(input.scrollLeft || 0)}px`); $("caret").hidden = input.selectionStart !== input.selectionEnd; }

  /* ---- camera: near the glass, or the whole terminal. A narrow page gets the glass alone, with shorter lines. ---- */
  function camera(to) {
    if (to !== cam && !calm.matches) { stage.classList.add("moving"); clearTimeout(moving); moving = setTimeout(() => stage.classList.remove("moving"), 1000); }
    cam = to; stage.dataset.cam = to; $("camera").setAttribute("aria-pressed", String(to === "wide")); $("whole").hidden = to !== "wide"; layout();
    for (const e of [input, log]) e.tabIndex = to === "wide" ? -1 : 0;
    if (to === "near" && view === "talk" && power === "on" && !finger.matches) input.focus({ preventScroll: true });
  }
  function layout() {
    const W = stage.clientWidth || 1200, H = stage.clientHeight || 700, tight = W < 820, near = Math.min(W / 1420, H / 890), wide = Math.min(W / 1640, H / 2240), set = $("set").style;
    stage.dataset.fit = tight ? "tight" : "case";
    if (tight && cam === "near") { const cols = W < 560 ? 34 : 46; set.setProperty("--u", `${((W - 36) / (cols * 11.7 + 62)).toFixed(4)}px`); set.transform = "none"; return; }
    const s = cam === "near" ? 1 : wide / near, u = near * s; set.setProperty("--u", `${near.toFixed(4)}px`);
    set.transform = `translate(${(W / 2 - 855 * u).toFixed(1)}px,${(H / 2 - (cam === "near" ? 535 : 1118) * u).toFixed(1)}px) scale(${s.toFixed(4)})`;
  }

  /* ---- start, clock, controls ---- */
  function start(o = {}) {
    random = o.random ?? Math.random; seconds = o.seconds ?? 60; tries = 0;
    mind = createMind({ year: o.year ?? String(61 + Math.floor(random() * 28)), cabin: o.cabin ?? figure(12 + Math.floor(random() * 36)), clock: o.clock });
    queue = []; plan = []; now = after = turn = grid = lock = null; turns = []; log.textContent = ""; input.value = ""; asleep = false; view = "talk"; screen.dataset.view = "talk";
    stage.dataset.door = "shut"; stage.dataset.room = "dark"; setPower("off"); show("talk"); camera("wide"); caret(); help();
  }
  function step(dt) { runPlan(dt); if (power !== "on") return; if (view === "talk") typing(dt); else if (view === "lock" && lock.state === "wrong") { lock.step(dt); drawLock(); if (lock.state === "ready") help(); } else if (view === "grid" && grid.state === "reading") gridStep(dt); }
  let last = 0; const loop = (t) => { const dt = Math.min(.25, (t - last) / 1000); last = t; if (!frozen) step(dt); requestAnimationFrame(loop); };

  $("case").innerHTML = MOTH_CASE.draw(); $("figure").innerHTML = MOTH_CASE.moth; $("torn").textContent = MOTH_BROKEN.torn; $("torn").dataset.text = MOTH_BROKEN.torn;
  for (const k of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "x"]) { const b = el("button", "", k === "back" ? "←" : k === "x" ? "X" : k); b.type = "button"; b.setAttribute("aria-label", k === "back" ? "Delete the last figure" : k === "x" ? "Back to talking" : k); b.addEventListener("click", () => digit(k)); $("keypad").append(b); }
  $("box").addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });
  for (const type of ["input", "keyup", "click", "focus", "select", "scroll"]) input.addEventListener(type, () => caret());
  input.addEventListener("input", () => sounds.key());
  $("lock-exit").addEventListener("click", () => digit("x"));
  $("letters").addEventListener("click", (e) => { const i = e.target.dataset?.i; if (i === undefined || view !== "grid") return; const a = grid.alert, w = grid.pick(Number(i)); if (grid.alert > a) sounds.alarm(); if (grid.state === "lost") gridStep(0); held(w); });
  $("blue").addEventListener("click", press);
  $("whole").addEventListener("click", () => (power === "off" ? press() : camera("near")));
  $("camera").addEventListener("click", () => camera(cam === "wide" ? "near" : "wide"));
  $("sound").addEventListener("click", () => { audio = audio ? (audio.close(), null) : new AudioContext(); $("sound").setAttribute("aria-pressed", String(!!audio)); sounds.right(); });
  screen.addEventListener("click", (e) => { if (view !== "talk" || cam !== "near" || String(getSelection?.() ?? "")) return; if (now) finish(); else if (!finger.matches && e.target !== log) input.focus({ preventScroll: true }); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "F2") { e.preventDefault(); camera(cam === "wide" ? "near" : "wide"); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const on = e.target?.tagName, busy = on === "BUTTON" || on === "A" || on === "SUMMARY";
    if (power === "off" && e.key === "Enter" && !busy) { e.preventDefault(); press(); return; }
    if (power !== "on") return;
    if (view === "lock") { if (/^\d$/.test(e.key)) digit(e.key); else if (e.key === "Backspace") digit("back"); else if (/^(x|escape)$/i.test(e.key)) digit("x"); else return; e.preventDefault(); return; }
    if (view === "grid") { if (e.key === "Escape") { e.preventDefault(); leaveGrid(); } else if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); sounds.key(); held(grid.type(e.key)); } return; }
    if (view === "talk" && on !== "INPUT" && !busy && e.key.length === 1 && e.key !== " ") { camera("near"); input.focus({ preventScroll: true }); }
  });
  new ResizeObserver(() => { layout(); down(); }).observe(stage);

  /* For tests and captures; not game interface. */
  window.MOTH = { step, start, send, press, digit, camera, show, broken, openLock, openGrid, startGrid, finish, help, drawGrid, drawLock,
    freeze: (on = true) => { frozen = on; }, get s() { return { power, view, cam, asleep, lock, grid, mind, busy: !!(now || queue.length || after || plan.length) }; },
    talk: (list) => { queue = []; now = after = null; plan = []; turns = []; log.textContent = ""; setPower("on"); show("talk"); for (const [kind, text] of list) { if (kind === "turn") newTurn(); else turn.append(el("p", kind, text)); } down(); } };
  start(); requestAnimationFrame((t) => { last = t; stage.classList.add("ready"); loop(t); });
})();
