/* SIXBAY — the lesson: looking, turning, pressing, reading, time. rules.js decides, scene.js draws, binder.js prints.
   Every bay, key and side is a real button laid over the picture. window.SIXBAY is for tests and captures. */
"use strict";

(() => {
  const $ = (id) => document.getElementById(id), { HANDS, BAY, BAYW, BAYH, FACE: PLATE, FLOOR } = SHAPES;
  const el = { stage: $("stage"), room: $("room"), red: $("room-red"), lesson: $("lesson"), hold: $("hold"), view: $("view"), canvas: $("case"), hands: $("hands"), paper: $("paper"), report: $("report"), said: $("said"), acts: $("acts"), binder: $("binder"), slip: $("slip"), tabs: $("tabs"), page: $("page"), setup: $("setup"), keys: $("keys") };
  const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)"), narrow = window.matchMedia("(max-width: 899px)");
  const scene = SCENE.create(el.canvas);
  const S = { screen: "lesson", play: null, at: "front", bay: null, from: null, page: 0, seen: {}, option: { minutes: 8, bays: 5, calm: false, strict: false }, help: "clock", report: false, looking: false, busy: null, over: null, red: 0, lessons: 0 };
  const P = () => S.play, charge = () => S.play.charge;
  const reduced = () => calmMotion.matches;

  /* ---- sound: a few short tones of our own, off by default ---- */
  let audio = null;
  function tone(f, t, { type = "triangle", gain = .12, to = f, at = 0 } = {}) { if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(gain, n); g.gain.exponentialRampToValueAtTime(.0005, n + t); o.connect(g).connect(audio.destination); o.start(n); o.stop(n + t); }
  const SOUND = { tick: () => tone(1500, .03, { gain: .04 }), press: () => tone(210, .06, { to: 120 }), turn: () => tone(320, .05, { gain: .06, to: 260 }), good: () => [523, 659, 784].forEach((f, i) => tone(f, .3, { at: i * .09, gain: .09 })), bad: () => tone(150, .4, { type: "sawtooth", to: 90, gain: .08 }), end: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, { at: i * .13, gain: .09 })), pop: () => { tone(420, .25, { to: 60, gain: .2 }); for (let i = 0; i < 14; i++) tone(900 + (i * 733) % 1900, .05, { at: .1 + i * .06, gain: .025 }); } };

  /* ---- moving values: each goes to its aim, and the picture is drawn only while one is on its way ---- */
  const V = new Map();
  const aim = (name, to, rate = 11, from) => { const v = V.get(name); if (!v || reduced()) V.set(name, { now: from !== undefined && !reduced() ? from : to, to, rate }); else { v.to = to; v.rate = rate; if (from !== undefined) v.now = from; } wake(); };
  const now = (name, or = 0) => V.get(name)?.now ?? or;
  function ease(dt) { let moving = false; for (const v of V.values()) if (v.now !== v.to) { v.now += (v.to - v.now) * (1 - Math.exp(-dt * v.rate)); if (Math.abs(v.to - v.now) < 2e-3 * Math.max(1, Math.abs(v.to) * .1)) v.now = v.to; else moving = true; } return moving; }

  /* ---- where one looks from ---- */
  const VIEW = { front: [1490, 1000, 190, -.13, .06], right: [620, 1000, 745, -Math.PI / 2 + .1, .03], left: [620, 1000, 745, Math.PI / 2 - .1, .03], top: [1490, 560, 520, -.02, Math.PI / 2 - .13], base: [1490, 560, 520, -.02, -Math.PI / 2 + .13], back: [1490, 1000, 270, -Math.PI + .06, .04] };
  function pose(at, bay) {
    const { w, h, f } = scene ? scene.view : { w: 1, h: 1, f: 1 }, fit = (a, b) => Math.max(f * a / (w * .95), f * b / (h * .9));
    if (bay !== null) return { x: BAY[bay][0], y: BAY[bay][1], z: PLATE, dist: fit(BAYW + 26, BAYH + 26), yaw: 0, pitch: 0 };
    const [a, b, d, yaw, pitch] = VIEW[at]; return { x: 0, y: 0, z: 0, dist: fit(a * 1.08, b) + d, yaw, pitch };
  }
  function look(at, bay = null, jump = false) { S.at = at; S.bay = bay; S.free = null; const p = pose(at, bay); for (const k in p) if (jump) V.set(k, { now: p[k], to: p[k], rate: 8 }); else aim(k, p[k], 8); wake(); }
  const eye = () => S.free || Object.fromEntries(["x", "y", "z", "dist", "yaw", "pitch"].map((k) => [k, now(k)]));

  /* ---- what every moving part does ---- */
  const LAMP = { on: "#2cf56a", off: "#5a4c44" };
  function part(name) {
    const p = P(), [kind, a, b] = name.split("-");
    if (kind === "pilot") { const { lamp } = charge().facts, c = SCENE.PILOT[lamp]; return lamp === "out" ? { color: c } : { color: c, own: .8, glow: [0, 0, 90, 230, .42] }; }
    if (kind === "winder") return { turn: now("wind") };
    if (kind === "frame") return S.bay === null && S.mark === +a && S.at === "front" ? { own: .85 } : null;
    if (kind === "lamp") return p.done[a] ? { color: LAMP.on, own: .8, glow: [152, 148, 235, 130, .8] } : { color: LAMP.off };
    if (kind === "needle") return { turn: -SCENE.gaugeAngle(now("needle")) };
    if (kind === "tap") return { turn: -now(name) * Math.PI / 2 };
    if (kind === "gate") return { turn: now(name) };
    if (kind === "ball") return { move: [now("ballx"), now("bally"), 0] };
    if (kind === "dial") return { turn: now("dial") * Math.PI / 6 };
    if (kind === "stop") return p.done.tumbler || p.bay.tumbler.stops.length > +a ? { color: "#ffb42c", own: .85 } : { color: "#4a3a24" };
    if (kind === "arm") return { turn: (now(name) - 2) * .74 };
    if (kind === "tape") return { slide: (now("tape") + 8) % 8 * SCENE.FRAME };
    if (kind === "reel") return { turn: now("tape") * .8 };
    if (kind === "key") return { move: [0, 0, -9 * now(`press-${a}-${b}`)] };
    return {};
  }
  function settle(jump) { // the movements that belong to the state of the bays
    const { bay } = P(), go = (k, v, r) => (jump ? V.set(k, { now: v, to: v, rate: r || 11 }) : aim(k, v, r));
    bay.manifold.open.forEach((o, i) => go(`tap-${i}`, o)); go("needle", RULES.pressure(P()), 6);
    bay.drop.gates.forEach((g, i) => go(`gate-${i}`, g ? -.5 : .5)); bay.flags.arms.forEach((n, i) => go(`arm-${i}`, n, 9));
    const round = (k, at, n) => { const t = V.get(k)?.to ?? at; const d = ((at - t) % n + n + n / 2) % n - n / 2; go(k, t + d, 12); }; round("dial", bay.tumbler.at, 12); round("tape", bay.tape.at, 8);
    if (jump) { V.set("ballx", { now: -40, to: -40, rate: 9 }); V.set("bally", { now: 138, to: 138, rate: 9 }); }
  }

  /* ---- drawing ---- */
  let asked = 0, last = 0, timer = 0, shown = "", held = false, sharpen = 0;
  const wake = () => { if (!asked && !held) asked = requestAnimationFrame(frame); };
  const state = () => ({ pose: eye(), part, red: now("red"), time: RULES.clock(P()), errors: P().errors, allowed: RULES.limit(P()) === 1 ? 1 : 3 });
  function clockBox() { // where the clock is seen now, for a small drawing
    const i = charge().layout.indexOf("clock"); if (S.at !== "front" || (S.bay !== null && S.bay !== i)) return null;
    const m = scene.model(eye()), pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [FLOOR, PLATE + 36].map((z) => scene.project(m, [BAY[i][0] + a * 214, BAY[i][1] + b * 206, z]))), x = pts.map((p) => p[0]), y = pts.map((p) => p[1]), x0 = Math.max(0, Math.min(...x) - 2), y0 = Math.max(0, Math.min(...y) - 2);
    return [x0, y0, Math.min(scene.view.w, Math.max(...x) + 2) - x0, Math.min(scene.view.h, Math.max(...y) + 2) - y0];
  }
  function draw(options) { if (!scene || S.screen !== "lesson") return; const s = state(); shown = s.time; scene.draw(s, options); el.red.style.opacity = now("red"); el.stage.style.setProperty("--red", now("red")); }
  function frame(t) {
    asked = 0; const dt = Math.min(.1, last ? (t - last) / 1000 : .016); last = t;
    roll(dt); const moving = ease(dt) || !!S.busy; draw(); hands(); fall(dt);
    clearTimeout(sharpen); if (moving || paper.length) wake(); else { last = 0; if (scene?.canSharpen()) sharpen = setTimeout(() => draw({ sharp: true }), 120); }
  }
  const redraw = () => (held ? (draw(), hands()) : wake());

  /* ---- time ---- */
  let before = 0;
  function pass(ms) {
    const p = P(); if (p.phase !== "running" || S.screen !== "lesson" || !el.keys.hidden) return; const s = Math.ceil(p.left / 1000);
    RULES.tick(p, ms); if (!p.calm && Math.ceil(p.left / 1000) !== s) SOUND.tick();
    if (p.phase === "spent") return finish();
    if (RULES.clock(p) !== shown && scene && !asked) { const only = clockBox(); if (only) draw({ only }); }
  }
  function clockwork() { clearTimeout(timer); if (held) return; const t = performance.now(), ms = t - before; before = t; if (!document.hidden) pass(ms); const p = P(); if (p.phase === "running") timer = setTimeout(clockwork, p.calm ? 1000 : p.left < 60000 ? 70 : Math.min(250, p.left % 1000 / RULES.speed(p) + 8)); }

  /* ---- the ball ---- */
  function drop() {
    const { gates } = P().bay.drop, { gate, cup } = RULES.way(P()), [g0, g1] = [SHAPES.GATES[0], SHAPES.GATES[gate]], side = (g) => (gates[g] ? 1 : -1), x1 = g0[0] + side(0) * 34, x2 = g1[0] + side(gate) * 34;
    const path = [[g0[0], 138, 0], [g0[0], g0[1] + 20, .18], [x1, g0[1] - 2, .34], [g1[0] + side(0) * -4, g1[1] + 26, .2], [x2, g1[1] - 2, .34], [SHAPES.CUPX[cup], -84, .24], [SHAPES.CUPX[cup], -108, .12]];
    S.busy = { path, i: 1, t: 0, done: () => press("drop", "go") }; if (reduced()) { S.busy = null; ball(path.at(-1)); press("drop", "go"); } else wake();
  }
  const ball = ([x, y]) => { V.set("ballx", { now: x, to: x, rate: 9 }); V.set("bally", { now: y, to: y, rate: 9 }); };
  function roll(dt) { const b = S.busy; if (!b) return; b.t += dt; while (b.i < b.path.length && b.t >= b.path[b.i][2]) { b.t -= b.path[b.i][2]; b.i++; } if (b.i >= b.path.length) { ball(b.path.at(-1)); S.busy = null; b.done(); return; } const p = b.path[b.i - 1], q = b.path[b.i], k = b.t / q[2]; ball([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k * k]); }

  /* ---- paper: the charge is a training charge ---- */
  let paper = [];
  function confetti() {
    const { w, h } = scene?.view || { w: 300, h: 200 }, c = el.paper; c.width = w; c.height = h; const colors = ["#ecd000", "#e64a38", "#58b6d8", "#f2f0e2", "#6cc474"]; let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    paper = Array.from({ length: 190 }, (_, i) => ({ x: w / 2 + (r() - .5) * w * .3, y: h / 2, vx: (r() - .5) * w * 1.7, vy: -h * (.5 + r() * 1.5), a: r() * 6, va: (r() - .5) * 12, s: 4 + r() * 7, c: colors[i % 5], end: h * (.72 + r() * .27) }));
    if (reduced()) { for (const p of paper) { p.x = r() * w; p.y = p.end; } bits(); paper = []; } else wake();
  }
  function bits() { const c = el.paper.getContext("2d"); c.clearRect(0, 0, el.paper.width, el.paper.height); for (const p of paper) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, .35 + .65 * Math.abs(Math.cos(p.a * 1.7))); c.fillStyle = p.c; c.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); c.restore(); } }
  function fall(dt) { if (!paper.length) return; const h = el.paper.height; let live = false; for (const p of paper) if (p.y < p.end || p.vy < 0) { live = true; p.vy += h * 2.6 * dt; p.vy = Math.min(p.vy, h * .55); p.vx *= Math.exp(-dt * 2.2); p.x += p.vx * dt; p.y = Math.min(p.end, p.y + p.vy * dt); p.a += p.va * dt; } bits(); if (!live) paper = []; }

  /* ---- buttons over the picture ---- */
  const TURNS = { left: ["Left side", "◄"], right: ["Right side", "►"], top: ["Top", "▲"], base: ["Base", "▼"] };
  const focused = () => document.activeElement?.dataset?.key ?? null;
  const find = (key) => (S.screen === "setup" ? el.setup : el.lesson).querySelector(`[data-key="${key}"]`);
  const focus = (key) => { const e = find(key); if (e) e.focus({ preventScroll: true }); return !!e; };
  const title = (m) => (m === "clock" ? "Clock" : m === "blank" ? "Covered bay" : BINDER.NAMES[m]);
  function bayWords(i) { const m = charge().layout[i]; return m === "clock" ? `Clock, ${RULES.clock(P())}` : m === "blank" ? "Covered bay" : `${title(m)}, ${P().done[m] ? "safe" : "not safe yet"}`; }
  function handWords(m, name) {
    const [k, n] = name.split("-"), b = P().bay[m], i = +n;
    if (k === "tap") return `Tap ${i + 1}, adds ${charge().taps[i]}, ${b.open[i] ? "open" : "shut"}`;
    if (k === "gate") return `${["Top", "Left", "Right"][i]} gate, leans ${b.gates[i] ? "right" : "left"}`;
    if (k === "arm") return `Arm ${i + 1}, ${["low, 1", "level, 2", "high, 3"][b.arms[i] - 1]}`;
    if (k === "left" || k === "right") return m === "tumbler" ? `Turn the dial ${k === "left" ? "down" : "up"}` : `Tape ${k === "left" ? "back" : "on"}`;
    return { seal: "Seal", go: "Let go", set: "Set", show: "Show", punch: "Punch" }[k];
  }
  /* Keeps the buttons that stay, so that the focus stays with them. */
  function sync(box, list) {
    const have = new Map([...box.querySelectorAll("[data-key]")].map((e) => [e.dataset.key, e]));
    for (const [i, it] of list.entries()) {
      let e = have.get(it.key); if (!e) { e = document.createElement("button"); e.type = "button"; e.dataset.key = it.key; } have.delete(it.key);
      if (e === document.activeElement) while (box.children[i] !== e) box.append(box.children[i]); else if (box.children[i] !== e) box.insertBefore(e, box.children[i] || null); // the one with the focus stays in the page
      if (e.className !== it.cls) e.className = it.cls; if (it.html !== undefined && e.innerHTML !== it.html) e.innerHTML = it.html;
      for (const [k, v] of Object.entries(it.attrs || {})) if (v === null) e.removeAttribute(k); else if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v);
    }
    for (const e of have.values()) e.remove();
  }
  function hands() { // the places follow the case while it moves
    if (!scene || S.screen !== "lesson") return; const m = scene.model(eye()), put = (key, x, y, w, h, z) => { const e = find(key); if (!e) return; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => scene.project(m, [x + a * w / 2, y + b * h / 2, z])), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0, H = Math.max(...ys) - y0, a = Math.max(0, 44 - W) / 2, b = Math.max(0, 44 - H) / 2; e.style.cssText = `left:${(x0 - a).toFixed(1)}px;top:${(y0 - b).toFixed(1)}px;width:${(W + 2 * a).toFixed(1)}px;height:${(H + 2 * b).toFixed(1)}px`; /* never smaller than a finger */ };
    if (S.bay !== null) { const [bx, by] = BAY[S.bay], hs = HANDS[charge().layout[S.bay]] || {}; for (const [name, [x, y, w, h, z]] of Object.entries(hs)) put(`hand-${name}`, bx + x, by + y, w, h, PLATE + z); }
    else if (S.at === "front") for (let i = 0; i < 6; i++) put(`bay-${i}`, ...BAY[i], BAYW, BAYH, PLATE + 22);
  }
  const act = (key, words, k, main) => ({ key, cls: main ? "act main" : "act", html: `${words}${k ? ` <kbd>${k}</kbd>` : ""}` });
  function render() {
    const p = P(), m = S.bay === null ? null : charge().layout[S.bay], list = [], on = p.phase === "running", front = S.at === "front";
    if (p.phase !== "ready" && !S.report) {
      if (m) for (const name of Object.keys(HANDS[m] || {})) { const b = p.bay[m], [k, n] = name.split("-"); list.push({ key: `hand-${name}`, cls: "hand", attrs: { "aria-label": handWords(m, name), "aria-disabled": !on || p.done[m] || S.busy ? "true" : null, "aria-pressed": k === "tap" ? !!b.open[n] : null } }); }
      else if (front) for (let i = 0; i < 6; i++) list.push({ key: `bay-${i}`, cls: "bay", attrs: { "aria-label": bayWords(i) } });
    }
    if (p.phase !== "ready" && !S.report && !m && front) for (const [s, [words, sign]] of Object.entries(TURNS)) list.push({ key: `turn-${s}`, cls: `turn ${s}`, html: `<i aria-hidden="true">${sign}</i><span>${words}</span>`, attrs: { "aria-label": words } });
    sync(el.hands, list);
    const acts = [];
    if (p.phase === "ready") acts.push(act("start", "Start the clock", "Enter", true), act("calm", "Without a clock"));
    else if (S.report) { /* the report has its own */ }
    else {
      if (!front) { if (S.from !== null) acts.push(act("back", `Back to ${title(charge().layout[S.from])}`, "Esc", true)); acts.push(act("front", "Turn to the front", S.from === null ? "Esc" : "", S.from === null)); }
      else if (m) { const k = BINDER.ASKS[m]; if (k && on && !p.done[m]) acts.push(act("peek", `Look at the ${sideName(k)}`, "L", !S.seen[k])); acts.push(act("back", "Step back", "Esc")); }
      if (S.looking) acts.push(act("hand-in", "Hand in the binder", "", true));
    }
    sync(el.acts, acts);
    el.report.hidden = !S.report; if (S.report && el.report.dataset.for !== S.report) { el.report.innerHTML = BINDER.slipOfPaper(p); el.report.dataset.for = S.report; }
    const paperOut = String(!!S.report); if (el.stage.dataset.report !== paperOut) { el.stage.dataset.report = paperOut; if (narrow.matches) size(); }
    slip(); tabs(); el.stage.dataset.phase = p.phase; el.stage.dataset.view = m || S.at; hands();
  }
  function slip() { sync(el.slip, Object.entries(BINDER.FACT).map(([k, name]) => ({ key: `fact-${k}`, cls: S.seen[k] ? "fact known" : "fact", html: `<span>${name}</span><b>${S.seen[k] ? BINDER.fact(charge(), k) : sideName(k)}</b>`, attrs: { title: `Look at the ${sideName(k)}` } }))); }
  function tabs() { const names = ["Read first", ...charge().pages.map((m) => BINDER.NAMES[m])]; sync(el.tabs, names.map((n, i) => ({ key: `page-${i}`, cls: `tab t${i}`, html: `${n}${i && P().done[charge().pages[i - 1]] ? ' <i aria-label="safe">●</i>' : ""}`, attrs: { role: "tab", "aria-selected": S.page === i, tabindex: S.page === i ? 0 : -1, "aria-controls": "page" } }))); }
  function print() { const key = focused(); tabs(); el.page.innerHTML = BINDER.page(charge(), S.page, P().mark); el.page.scrollTop = 0; if (key?.startsWith("row-") && !focus(key)) focus(`page-${S.page}`); }
  function say(words) { if (el.said.textContent !== words) el.said.textContent = words; }

  /* ---- what one can do ---- */
  const nextBay = () => { const l = charge().layout, i = charge().pages.map((m) => l.indexOf(m)).sort((a, b) => a - b).find((k) => !P().done[l[k]]); return i ?? l.indexOf("clock"); };
  function begin(calm) {
    const p = P(); if (p.phase !== "ready") return; if (calm) p.calm = true; p.phase = "running"; before = performance.now(); aim("wind", now("wind") + 6.28, 3); SOUND.press();
    render(); say(`${p.calm ? "No clock, no limit of errors." : "The clock runs."} Choose a bay. Its page opens by itself; the sides of the case say which line is yours.`); focus(`bay-${nextBay()}`); clockwork(); redraw();
  }
  function turnPage(n, quiet) { S.page = (n + charge().pages.length + 1) % (charge().pages.length + 1); print(); tabs(); if (!quiet && focused()?.startsWith("page-")) focus(`page-${S.page}`); SOUND.turn(); }
  function enter(i) {
    const m = charge().layout[i]; S.from = null; look("front", i); if (HANDS[m]) { S.page = charge().pages.indexOf(m) + 1; print(); } render(); SOUND.press();
    if (m === "clock") say(P().calm ? "The clock is off." : `${RULES.clock(P())} left. ${P().errors ? `Errors make it run faster: ${P().errors} so far.` : "It runs faster after an error."}`); else if (m === "blank") say("A cover. There is no lesson under it."); else if (P().done[m]) say(`${title(m)} is safe.`); else say(status(m));
    const first = Object.keys(HANDS[m] || {})[0]; if (!first || !focus(`hand-${first}`)) focus("back"); redraw();
  }
  const sideName = (k) => ({ left: "left side", right: "right side" }[BINDER.SIDE[k]] || BINDER.SIDE[k]);
  const peek = () => { const m = S.bay === null ? null : charge().layout[S.bay], k = BINDER.ASKS[m]; if (k) side(BINDER.SIDE[k], S.bay); };
  function status(m) {
    const p = P(), b = p.bay[m], k = BINDER.ASKS[m], need = S.seen[k] ? "" : ` Which line is yours? The ${sideName(k)} of the case says it.`;
    return { manifold: () => `Pressure ${RULES.pressure(p)}.`, drop: () => `The top gate leans ${b.gates[0] ? "right" : "left"}, the lower ones ${b.gates[1] ? "right" : "left"} and ${b.gates[2] ? "right" : "left"}.`, tumbler: () => `The dial stands at ${b.at}.${b.stops.length ? ` ${b.stops.length} of 3 set: ${b.stops.join(", ")}.` : ""}`, flags: () => `Arms ${b.arms.join(", ")}.`, tape: () => `Pattern ${b.at + 1} of 8, ${RULES.count(charge().frames[b.at])} holes.` }[m]() + need;
  }
  const SAYS = { left: () => `Left side: ${charge().facts.cells} of four wells hold a cell.`, right: () => `Right side: serial plate ${charge().facts.serial}.`, top: () => `Top: the pilot lamp is ${charge().facts.lamp}.`, base: () => `Base: the inspector’s stamp, a ${charge().facts.stamp}.`, back: () => "Back: the maker’s plate, and the key that winds the clock.", front: () => "Front. Choose a bay." };
  function side(at, from = S.from) {
    if (P().phase === "ready") return; S.from = at === "front" ? null : from; look(at); for (const [k, s] of Object.entries(BINDER.SIDE)) if (s === at) S.seen[k] = true; render(); say(SAYS[at]()); SOUND.turn();
    if (at === "front") focus(`bay-${S.mark ?? nextBay()}`); else focus(S.from !== null ? "back" : "front"); redraw();
  }
  function back() {
    if (S.at !== "front") { if (S.from !== null) return enter(S.from); return side("front"); }
    if (S.bay !== null) { const i = S.bay; look("front"); S.mark = i; render(); say(P().phase === "running" ? "Choose a bay, or turn the case." : ""); focus(`bay-${i}`); redraw(); }
  }
  /* A key or a gesture in the open bay. */
  function use(name) {
    const m = S.bay === null ? null : charge().layout[S.bay], [k, n] = name.split("-"), p = P(); if (!m || p.phase !== "running" || p.done[m] || S.busy) return;
    if (SHAPES.KEYS[k]) { aim(`press-${m}-${k}`, 0, 9, 1); }
    if (k === "go") { SOUND.press(); drop(); render(); say("The ball rolls."); return; }
    press(m, k, +n || 0);
  }
  function press(m, k, n) {
    const p = P(), good = RULES.act(p, m, k, n); settle(); if (good === null) { ["set"].includes(k) ? SOUND.press() : SOUND.turn(); say(status(m)); render(); return redraw(); }
    if (good) {
      SOUND.good(); if (p.phase === "safe") { render(); return finish(); }
      const left = charge().pages.filter((x) => !p.done[x]).length; if (S.bay !== null) { look("front"); S.mark = nextBay(); } render(); say(`${title(m)} is safe. ${left} to go.`); focus(`bay-${S.mark}`);
    } else {
      SOUND.bad(); if (!reduced() || p.phase !== "spent") { aim("red", 1, 7); clearTimeout(S.over); if (!held) S.over = setTimeout(() => aim("red", 0, 1.6), 5200); }
      if (m === "drop") { if (reduced() || held) ball([-40, 138]); else setTimeout(() => { if (!S.busy) { ball([-40, 138]); wake(); } }, 700); }
      if (p.phase === "spent") return finish();
      render(); if (m === "drop") focus("hand-go");
      say(`${title(m)} does not agree. Error ${p.errors}${p.calm ? "" : ` of ${RULES.limit(p)}, and the clock runs faster`}. ${p.wrong[m].asWritten ? "Yet that is what the page says. The case has never read the binder: look at that line again, margin and all." : "Find your line again, and compare."}`);
    }
    redraw();
  }
  function finish() {
    const p = P(), safe = p.phase === "safe"; clearTimeout(timer); clearTimeout(S.over); aim("red", 0, 2); S.busy = null; look("front"); S.from = null; S.mark = null; S.lessons++;
    if (safe) SOUND.end(); else { SOUND.pop(); confetti(); }
    say(safe ? "Every bay is safe. The clock has stopped." : p.left ? "The last error was one too many. Paper everywhere." : "The clock ran out. Paper everywhere."); render();
    const open = () => { hand(); }; focus(`bay-${charge().layout.indexOf("clock")}`); if (held || reduced()) open(); else S.over = setTimeout(open, safe ? 1100 : 1900); redraw();
  }
  function hand() { S.looking = false; S.mark = null; S.report = `${S.lessons}-${P().mark ? `${P().mark.page}${P().mark.line}` : "none"}-${charge().seed}`; look("front"); S.from = null; render(); const r = BINDER.report(P()); say(`Report. ${r.grade}`); focus(r.found ? "again" : "look"); redraw(); }
  function seek() { S.report = false; S.looking = true; S.mark = null; render(); say("Read the tables again. The margin is the number of the line and its figures added up. Click the line that is wrong, then hand in the binder."); if (!S.page) { S.page = 1; print(); tabs(); } focus("row-0"); el.binder.scrollIntoView?.({ block: "nearest" }); }
  function mark(i) {
    const page = charge().pages[S.page - 1], p = P(), same = p.mark && p.mark.page === page && p.mark.line === i; p.mark = same ? null : { page, line: i }; print(); SOUND.turn();
    say(same ? "The mark is rubbed out." : `Line ${i + 1} of ${BINDER.NAMES[page]} is marked in red. The report will say if you were right.`); render();
  }
  function wind(seed, first = false) { // a new charge on the bench
    clearTimeout(S.over); clearTimeout(timer); S.report = false; S.looking = false; S.busy = null; S.seen = {}; S.from = null; S.mark = null; S.page = 0; paper = []; el.paper.width = el.paper.width; V.clear();
    S.play = RULES.play(RULES.make(seed, { first, bays: S.option.bays }), S.option); scene?.load(charge()); settle(true); aim("red", 0); look("front", null, true); print(); render();
  }
  function again() { wind(1 + Math.floor(Math.random() * 1e9)); say(`Another charge on the bench: ${charge().facts.serial}. New bays, new binder. Somebody has had that one in hand too.`); focus("start"); redraw(); }

  /* ---- the set-up case ---- */
  function show(screen) {
    S.screen = screen; el.lesson.hidden = screen !== "lesson"; el.setup.hidden = screen !== "setup"; for (const n of ["lesson", "setup"]) $(`tab-${n}`).setAttribute("aria-selected", String(n === screen));
    if (screen === "setup") { option(); focus("start"); } else { size(); render(); before = performance.now(); if (P().phase === "running") clockwork(); if (!S.report || !focus("again")) focus(P().phase === "ready" ? "start" : S.bay !== null || S.at !== "front" ? (find("back") ? "back" : "front") : `bay-${S.mark ?? nextBay()}`); redraw(); }
  }
  function option(key) {
    const o = S.option, [k, d] = (key || "").split("-"), step = { less: -1, more: 1 }[d] || 0;
    if (k === "clock" && !o.calm) o.minutes = Math.min(12, Math.max(3, o.minutes + step)); if (k === "bays") o.bays = Math.min(5, Math.max(3, o.bays + step)); if (k === "calm") { o.calm = !o.calm; if (o.calm) o.strict = false; } if (k === "strict") { o.strict = !o.strict; if (o.strict) o.calm = false; }
    if (key) S.help = k; const f = focused(); el.setup.innerHTML = BINDER.setup(o, S.help); if (f) focus(f); if (key) SOUND.press();
  }

  /* ---- one place for every button ---- */
  function command(key) {
    const [k, a, b] = key.split("-");
    if (S.screen === "setup") { if (k === "start") { show("lesson"); again(); } else option(key); return; }
    if (k === "start") begin(); else if (k === "calm") begin(true); else if (k === "bay") { S.mark = +a; enter(+a); } else if (k === "hand" && a === "in") hand(); else if (k === "hand") use(b === undefined ? a : `${a}-${b}`);
    else if (k === "turn") side(a); else if (k === "front") side("front"); else if (k === "back") back(); else if (k === "peek") peek(); else if (k === "page") turnPage(+a); else if (k === "row") mark(+a); else if (k === "look") seek(); else if (k === "again") again();
    else if (k === "fact") { if (P().phase === "ready") say("Start first: the case stays shut until then."); else if (S.report) return; else side(BINDER.SIDE[a], S.bay ?? S.from); }
  }
  el.stage.addEventListener("click", (e) => { const b = e.target.closest?.("[data-key]"); if (!b || b.getAttribute("aria-disabled") === "true" || drag.moved) return; command(b.dataset.key); });
  el.stage.addEventListener("focusin", (e) => { const k = e.target.dataset?.key; if (S.screen === "setup") { const h = e.target.dataset?.help; if (h && h !== S.help) { S.help = h; el.setup.querySelector(".screen").innerHTML = BINDER.help(h); for (const i of el.setup.querySelectorAll(".led")) i.classList.toggle("on", i.dataset.for === h); } return; } const i = k?.startsWith("bay-") ? +k.slice(4) : null; if (i !== null && i !== S.mark) { S.mark = i; redraw(); } });
  el.hands.addEventListener("pointerover", (e) => { const k = e.target.closest?.("[data-key]")?.dataset.key; if (k?.startsWith("bay-") && +k.slice(4) !== S.mark) { S.mark = +k.slice(4); redraw(); } });

  /* ---- the hand: drag the case, the dial or the tape ---- */
  const drag = { on: null, moved: false };
  el.view.addEventListener("pointerdown", (e) => { drag.moved = false; if (!scene || e.button || P().phase === "ready" || S.report || S.busy) return; const m = S.bay === null ? null : charge().layout[S.bay]; drag.on = { id: e.pointerId, x: e.clientX, y: e.clientY, m, yaw: now("yaw"), pitch: now("pitch"), a: null, step: 0 }; });
  window.addEventListener("pointermove", (e) => {
    const d = drag.on; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!drag.moved && Math.hypot(dx, dy) < 7) return; drag.moved = true;
    if (d.m === "tumbler" || d.m === "tape") {
      const box = el.view.getBoundingClientRect(), m = scene.model(eye()), [bx, by] = BAY[S.bay];
      if (d.m === "tape") { const n = Math.trunc(-dx / (72 * scene.view.f / now("dist"))); while (d.step !== n) { use(n > d.step ? "right" : "left"); d.step += Math.sign(n - d.step); } return; }
      const [cx, cy] = scene.project(m, [bx - 48, by + 22, PLATE + 30]), a = Math.atan2(e.clientY - box.top - cy, e.clientX - box.left - cx); if (d.a === null) d.a = a; let t = a - d.a; t -= Math.round(t / (2 * Math.PI)) * 2 * Math.PI; if (Math.abs(t) >= Math.PI / 6) { use(t > 0 ? "left" : "right"); d.a += Math.sign(t) * Math.PI / 6; } return;
    }
    if (d.m) return; const k = 3 / scene.view.w; V.set("yaw", { now: d.yaw + dx * k, to: d.yaw + dx * k, rate: 8 }); V.set("pitch", { now: Math.max(-1.6, Math.min(1.6, d.pitch + dy * k)), to: Math.max(-1.6, Math.min(1.6, d.pitch + dy * k)), rate: 8 }); wake();
  });
  /* Let go: the case settles on the side that looks at us most. */
  const letGo = (e) => {
    const d = drag.on; if (!d || e.pointerId !== d.id) return; drag.on = null; if (!drag.moved) return; setTimeout(() => { drag.moved = false; }, 0); if (d.m) return;
    const dx = (e.clientX - d.x) * 3 / scene.view.w, dy = (e.clientY - d.y) * 3 / scene.view.w, ring = ["front", "right", "back", "left"]; let to = S.at;
    if (Math.abs(dy) > Math.abs(dx)) { if (Math.abs(dy) > .35) to = S.at === "top" ? (dy < 0 ? "front" : "top") : S.at === "base" ? (dy > 0 ? "front" : "base") : dy > 0 ? "top" : "base"; } else if (Math.abs(dx) > .35) { const i = ring.indexOf(S.at); to = i < 0 ? "front" : ring[(i + (dx < 0 ? 1 : 3) + (Math.abs(dx) > 2 ? (dx < 0 ? 1 : 3) : 0)) % 4]; }
    if (to !== S.at) side(to, null); else { look(S.at); redraw(); }
  };
  window.addEventListener("pointerup", letGo); window.addEventListener("pointercancel", letGo);

  /* ---- the keyboard ---- */
  const RING = { front: { left: "left", right: "right", up: "top", down: "base" }, right: { left: "front", right: "back" }, back: { left: "right", right: "left" }, left: { left: "back", right: "front" }, top: { down: "front" }, base: { up: "front" } };
  function arrow(d) {
    const key = focused() || "";
    if (key.startsWith("page-")) { turnPage(S.page + (d === "left" || d === "up" ? -1 : 1)); return true; }
    if (key.startsWith("row-")) { const n = +key.slice(4) + (d === "up" ? -1 : d === "down" ? 1 : 0); return focus(`row-${n}`); }
    if (key.startsWith("fact-") || el.binder.contains?.(document.activeElement)) return false;
    if (S.report || P().phase === "ready") return false;
    if (S.bay !== null) {
      const m = charge().layout[S.bay], names = Object.keys(HANDS[m] || {}), i = names.findIndex((n) => key === `hand-${n}`), name = names[i] || "", flat = d === "left" || d === "right", [k, n] = name.split("-");
      if (flat && (m === "tumbler" || m === "tape")) { use(d); return true; }
      if (flat) { focus(`hand-${names[Math.min(names.length - 1, Math.max(0, (i < 0 ? 0 : i) + (d === "left" ? -1 : 1)))]}`); return true; }
      if (k === "arm") use(`${d === "up" ? "raise" : "lower"}-${n}`); else if (k === "tap" && !!P().bay.manifold.open[n] !== (d === "up")) use(name); else if (k === "gate") use(name); return true;
    }
    if (S.at !== "front") { const to = RING[S.at][d]; if (to) side(to, to === "front" ? null : S.from); return true; }
    if (key.startsWith("turn-")) { const s = key.slice(5), into = { left: "right", right: "left", top: "down", base: "up" }[s]; if (d === into) focus(`bay-${S.mark ?? 0}`); else if (RING.front[d] === s) side(s, null); return true; }
    const i = key.startsWith("bay-") ? +key.slice(4) : S.mark ?? nextBay(), x = i % 3, y = i / 3 | 0, nx = x + (d === "right") - (d === "left"), ny = y + (d === "down") - (d === "up");
    if (nx < 0 || nx > 2 || ny < 0 || ny > 1) side(RING.front[d], null); else focus(`bay-${ny * 3 + nx}`); return true;
  }
  const toggleKeys = (on = el.keys.hidden) => { el.keys.hidden = !on; $("help").setAttribute("aria-pressed", String(on)); if (on) { S.away = document.activeElement; $("close-keys").focus(); } else { before = performance.now(); if (S.away?.isConnected !== false && S.away?.focus && S.away !== document.body) S.away.focus(); else rest(); } };
  const rest = () => { if (S.screen === "setup") return focus("start"); for (const k of ["start", "hand-in", "again", "back", "front", `bay-${S.mark ?? nextBay()}`]) if (focus(k)) return true; return false; };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const { key } = e, inBar = document.activeElement?.closest?.(".site-bar"), low = key.length === 1 ? key.toLowerCase() : key; let done = true;
    if (low === "h") toggleKeys(); else if (low === "n") sound(); else if (!el.keys.hidden) { if (key === "Escape") toggleKeys(false); else done = false; }
    else if (inBar) done = false;
    else if (key === "Escape") { if (S.screen === "setup") show("lesson"); else if (el.binder.contains?.(document.activeElement)) rest(); else if (!S.report) back(); }
    else if (S.screen === "setup") done = false;
    else if (low === "l") { if (S.at !== "front" && S.from !== null) back(); else peek(); }
    else if (low === "b") { if (el.binder.contains?.(document.activeElement)) rest(); else focus(S.page && find("row-0") ? "row-0" : `page-${S.page}`); }
    else if (key === "PageDown" || key === "PageUp") turnPage(S.page + (key === "PageDown" ? 1 : -1));
    else if (key.startsWith("Arrow")) done = arrow(key.slice(5).toLowerCase());
    else if ((key === "Enter" || key === " ") && (document.activeElement === document.body || document.activeElement === el.stage)) { rest(); if (P().phase === "ready") begin(); }
    else done = false;
    if (done) e.preventDefault();
  });
  function sound() { const on = !audio; if (on) { const A = window.AudioContext || window.webkitAudioContext; if (A) audio = new A(); } else { audio.close?.(); audio = null; } $("sound").setAttribute("aria-pressed", String(!!audio)); SOUND.press(); }
  $("sound").addEventListener("click", sound); $("help").addEventListener("click", () => toggleKeys()); $("close-keys").addEventListener("click", () => toggleKeys(false));
  $("tab-lesson").addEventListener("click", () => show("lesson")); $("tab-setup").addEventListener("click", () => show("setup"));
  document.addEventListener("visibilitychange", () => { before = performance.now(); if (!document.hidden) clockwork(); });

  /* ---- size ---- */
  let wide = 0, tall = 0;
  function size() {
    if (S.screen !== "lesson") return; const b = el.view.getBoundingClientRect(), s = el.stage.getBoundingClientRect(), w = Math.round(b.width), h = Math.round(b.height); if (!w || !h) return;
    if (scene) { scene.resize(w, h); look(S.at, S.bay, true); }
    const rw = Math.round(narrow.matches ? el.hold.getBoundingClientRect().width : s.width), rh = Math.round(narrow.matches ? el.hold.getBoundingClientRect().height : s.height); if (rw !== wide || rh !== tall) { wide = rw; tall = rh; ROOM.paint(el.room, rw, rh, false); ROOM.paint(el.red, rw, rh, true); }
  }
  window.addEventListener("resize", () => { size(); redraw(); }); el.canvas.addEventListener("again", () => redraw()); calmMotion.addEventListener?.("change", () => redraw());

  if (!scene) el.view.classList.add("flat"); // no WebGL: the buttons get names and the text says the rest
  wind(1, true); size(); say("The last lesson: one case, five bays, one clock, and a binder that others have used before you."); focus("start"); draw(); hands();
  window.SIXBAY = {
    S, V, scene, wind, begin, enter, side, back, use, command, hand, show, mark, turnPage, option, render, now, focused, find,
    get P() { return S.play; },
    hold() { held = true; cancelAnimationFrame(asked); asked = 0; clearTimeout(timer); clearTimeout(S.over); clearTimeout(sharpen); },
    /* Time by hand: for tests and captures. */
    step(ms, dt = 16) { for (let t = 0; t < ms; t += dt) { pass(dt); roll(dt / 1000); ease(dt / 1000); fall(dt / 1000); } draw({ sharp: true }); hands(); },
    free() { held = false; before = performance.now(); clockwork(); wake(); },
  };
})();
