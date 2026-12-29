"use strict";
/* The page: hands, clock, words, sound. COAX.* is for test.js, capture.js and the thumbnail. */
(() => {
  const $ = (id) => document.getElementById(id), /* Painted by the processor: hundreds of small dots are quicker so, and every machine needs the same time. */
    paper = (e) => { e.getContext("2d", { willReadFrequently: true }); return e; }, make = (w, h) => paper(Object.assign(document.createElement("canvas"), { width: w, height: h })), stage = $("stage"), view = $("view"), act = $("act"), lever = $("power"), homes = $("homes"), c = paper(view).getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), screen = new Screen(make);
  let bench, said = "off", x = { t: 0, out: 0, beat: 0, look: [0, 0], still: false };

  /* ---------- words ---------- */
  const thing = () => THINGS[bench.guest.id], home = () => thing().homes[bench.homes[bench.job]];
  function say(key) {
    said = key; const text = key === "out" ? thing().out + " Where will it live?" : key === "home" ? home()[1] : of(SAYS[key], bench.guest.id); tell(text); chime(key); show();
  }
  const tell = (text) => { if ($("say").textContent !== text) $("say").textContent = text; };
  const label = (s) => s === "home" ? bench.job + 1 < GUESTS.length ? "Next: " + THINGS[GUESTS[bench.job + 1].id].the : "Close the shop" : KEYS[s] ?? "";
  /* The desk follows the phase. A key that goes away gives its focus to the next one. */
  function show() {
    const p = bench.phase, t = thing(), had = document.activeElement, end = p === "end", off = p === "off";
    $("count").textContent = off ? "Tansy Row Repairs" : end ? "Tansy Row Repairs" : `No. ${bench.job + 1} of 3`; $("thing").textContent = off ? "Evening shift" : end ? "All done" : t.the[0].toUpperCase() + t.the.slice(1);
    $("told").textContent = off ? "Two brought back, one brought for the first time. Please be kind to all three." : end ? "Lights off. Leave the radio on, low." : t.tag; $("from").textContent = off || end ? "" : t.from;
    const choose = p === "out"; { if (choose && (homes.hidden || homes.dataset.job !== String(bench.job))) { homes.dataset.job = bench.job; homes.replaceChildren(...t.homes.map(([name], i) => { const b = Object.assign(document.createElement("button"), { type: "button", textContent: name }); b.addEventListener("click", () => give(i)); return b; })); homes.hidden = false; } }
    act.hidden = choose; if (choose && (had === act || had === lever || had === stage || had === document.body)) homes.firstChild.focus({ preventScroll: true });
    if (!choose && !homes.hidden) { const inside = homes.contains(had); homes.hidden = true; if (inside) act.focus({ preventScroll: true }); }
    act.textContent = label(p); act.classList.toggle("let", p === "fright"); act.setAttribute("aria-disabled", p === "warm" || p === "gone" || p === "ball" && bench.knocks === 3);
    $("lever").hidden = choose; $("lever").classList.toggle("off", p !== "coax" && p !== "fright"); view.setAttribute("aria-label", LOOKS[p](t));
    const log = bench.homes.map((h, i) => { const g = GUESTS[i], li = document.createElement("li"), b = document.createElement("b"); b.textContent = `${g.name[0]}${g.name.slice(1).toLowerCase()}: ${THINGS[g.id].homes[h][0].toLowerCase()}. `; li.append(b, end ? THINGS[g.id].homes[h][1] : ""); return li; }); $("log").replaceChildren(...log); $("log").hidden = !log.length || p === "home" && log.length === 1;
    gauges();
  }
  const LOOKS = {
    off: () => "A dark screen with the word COAX.", warm: () => "A green screen that warms up.", find: (t) => `A green screen. At the left ${t.the}, made of bright dots, with a small white frame over it.`, ball: () => "A ball of amber dots, and a white frame that is drawn a little more with each knock.",
    coax: (t) => `At the left ${t.the} in thin white dots. In the middle a scale with a green dot, the power, and a dotted bracket.`, fright: () => "A yellow warning over the amber ball: too much power.", gone: () => "A red box over the amber ball: gone back inside.",
    out: (t) => `At the left ${t.the}, amber. At the right a small guest of blue dots, with two eyes.`, home: (t) => `At the left ${t.the}, amber. At the right a small guest of blue dots, with two eyes.`, end: () => "Three small guests of blue dots, side by side.",
  };
  let shown = "";
  function gauges() { const n = Math.round(bench.power), key = String(n); if (key !== shown) { shown = key; $("figures").innerHTML = seven(String(n).padStart(4, "0")); } if (+lever.value !== bench.want) lever.value = bench.want; }
  /* Red figures of seven lit bars, leaning, as on the cabinet. */
  const LIT = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f], BARS = ["3,1 13,1 11,4 5,4", "2,2 4.5,5 4.5,11 2,13.5", "14,2 14,13.5 11.5,11 11.5,5", "3,14 5,12.5 11,12.5 13,14 11,15.5 5,15.5", "2,14.5 4.5,17 4.5,23 2,26", "14,14.5 14,26 11.5,23 11.5,17", "3,27 5,24 11,24 13,27"];
  const seven = (s) => `<svg viewBox="0 0 72 28" aria-hidden="true"><g transform="skewX(-7) translate(3 0)">${[...s].map((d, i) => BARS.map((p, j) => `<polygon transform="translate(${i * 17} 0)" points="${p}" fill="${LIT[d] >> j & 1 ? "#ff5a45" : "#3a1512"}"/>`).join("")).join("")}</g></svg>`;

  /* ---------- hands ---------- */
  const touch = () => { touched = now; wake(); };
  function press() {
    touch(); const p = bench.phase; if (p === "off") bench.start(); else if (p === "find") hint(); else if (p === "ball") bench.knock(); else if (p === "coax" || p === "fright") { bench.set(0); if (p === "coax") tell(bench.alone ? "The lever is down. Leave it there for a moment." : "The lever is down. It rests."); } else if (p === "home") { x.out = 0; bench.next(); } else if (p === "end") again(); gauges(); draw();
  }
  function hint() { touch(); const p = bench.phase, w = p === "find" && bench.way; tell(w ? bench.on ? "It is right there. Hold still." : `Try ${w.map((d) => d.endsWith("er") ? d : "further " + d).join(", and ")}.` : of(HINTS[p], bench.guest.id)); }
  function give(i) { touch(); bench.home(i); draw(); }
  function move(dx, dy) { touch(); if (bench.phase === "find") bench.look(bench.win[0] + dx, bench.win[1] + dy); else if (bench.phase === "coax" || bench.phase === "fright") bench.set(bench.want + (dx - dy) * 4); else return false; gauges(); draw(); return true; }
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const at = e.target, ours = at === document.body || stage.contains(at); if (!ours) return;
    if (ARROWS[e.key]) {
      const choice = homes.contains(at) && (e.key === "ArrowDown" || e.key === "ArrowUp") && [...homes.children]; if (choice) { choice[(choice.indexOf(at) + ARROWS[e.key][1] + 3) % 3].focus(); e.preventDefault(); return; }
      if (move(...ARROWS[e.key])) e.preventDefault(); return;
    }
    if (e.key === "Enter" || e.key === " ") { if (e.repeat) { e.preventDefault(); return; } if (at.tagName === "BUTTON") return; e.preventDefault(); if (bench.phase === "out") homes.firstChild.focus(); else press(); }
    else if (e.key === "h" || e.key === "H") hint(); else if ((e.key === "k" || e.key === "K") && bench.phase === "ball" && !e.repeat) press();
  });
  act.addEventListener("click", () => { if (act.getAttribute("aria-disabled") !== "true") press(); }); $("hint").addEventListener("click", hint);
  lever.addEventListener("input", () => { touch(); if (!bench.set(+lever.value)) { lever.value = bench.want; tell("The lever is locked until somebody has said hello."); } });
  /* On the glass: the frame goes where the thing is pressed; the scale is a lever too; a press on the ball is a knock. */
  const where = (e) => { const r = view.getBoundingClientRect(); return screen.from((e.clientX - r.x) * view.width / r.width, (e.clientY - r.y) * view.height / r.height); };
  let held = false, hand = false;
  function on(e, down) {
    const [X, Y] = where(e), a = screen.a, p = bench.phase; if (p === "find") { if (!down && !hand) return; const gx = (X - 290 - a.left) / 34 + 3, gy = (Y - 470) / screen.reach(bench.guest.id) + 3; if (gx < -2 || gx > 8 || gy < -2 || gy > 8) return; touch(); bench.look(Math.round(gx), Math.round(gy)); }
    else if (p === "coax" || p === "fright") { if (!down && !hand) return; if (down && Math.abs(X - 600 - a.mid) > 70) { hand = false; return; } touch(); bench.set((724 - Y) / 4.94); gauges(); } else if (down) { if (p === "off" || p === "ball") press(); hand = false; }
  }
  view.addEventListener("pointerdown", (e) => { if (e.button) return; hand = true; view.setPointerCapture(e.pointerId); on(e, true); });
  view.addEventListener("pointermove", (e) => { on(e, false); if (e.pointerType === "mouse" && (bench.phase === "out" || bench.phase === "home")) { const [X, Y] = where(e); x.look = [Math.sign(Math.round((X - 905 - screen.a.right) / 90)), Math.sign(Math.round((Y - 470) / 90))]; touch(); } });
  for (const t of ["pointerup", "pointercancel"]) view.addEventListener(t, () => { hand = false; });
  $("again").addEventListener("click", () => { again(); stage.focus({ preventScroll: true }); });
  function again() { bench = new Bench(say); x.out = 0; said = "off"; tell(SAYS.off); touched = now; show(); wake(); draw(); }

  /* ---------- clock: pictures only while something moves ---------- */
  let now = 0, last = 0, touched = 0, frame = 0, pictures = 0, sign = "", wait = 60, stopped = false; const REST = 25;
  function step(dt) {
    now += dt; bench.still = calm.matches; bench.step(dt); x.still = calm.matches; x.t = calm.matches ? 0 : x.t + dt; x.at = bench.at; const out = bench.phase === "out" || bench.phase === "home" || bench.phase === "end"; x.out = out ? calm.matches ? 1 : Math.min(1, x.out + dt / 2.2) : 0;
    const q = now * bench.guest.pulse / 60 % 1; x.beat = calm.matches || !out ? 0 : Math.max(0, 1 - q * 3); gauges(); hum();
  }
  const working = () => ["warm", "fright", "gone"].includes(bench.phase) || bench.on || bench.phase === "ball" && bench.knocks === 3 || bench.phase === "coax" && (bench.mood === "alone" || bench.mood === "comes" || bench.mood === "nearly" || bench.want !== bench.power || bench.calmed > 0) || bench.phase === "out" && x.out < 1;
  function wake() { if (stopped || frame || document.hidden) return; last = performance.now(); frame = requestAnimationFrame(tick); }
  function tick(ts) {
    frame = 0; const dt = (ts - last) / 1000; if (dt * 1000 >= wait - 4) { step(Math.min(.5, Math.max(0, dt))); last = ts; draw(true); }
    if (!stopped && !document.hidden && bench.phase !== "off" && (working() || now - touched < REST)) frame = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", wake); calm.addEventListener("change", wake);

  /* ---------- picture: fewer points when the machine is slow ---------- */
  let q = 1, slow = 0, quick = 0, cost = 0;
  function measure() { const r = view.getBoundingClientRect(); if (!r.width) return; let k = Math.min(2, devicePixelRatio || 1); k = Math.min(k, Math.sqrt(1.3e6 / (r.width * r.height))) * q; const w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k)); if (w !== view.width || h !== view.height) { view.width = w; view.height = h; } screen.fit(w, h, r.width / r.height < 1.1); }
  function draw(clocked) {
    if (x.still && clocked) { const b = bench, s = [b.phase, b.job, b.win, b.on, b.knocks, Math.floor(b.found), Math.floor(b.prog), Math.round(b.power), Math.round(b.calm), b.fear.toFixed(1), x.out, b.idle > 1.5].join(); if (s === sign) return; sign = s; }
    measure(); const t0 = performance.now(), key = screen.stills; screen.draw(c, bench, x); pictures++; const ms = performance.now() - t0; cost = Math.max(ms, cost * .8); if (stopped || key !== screen.stills) return;
    if (ms > 400) { q = Math.max(.35, q / 2); slow = quick = 0; } else if (ms > 45) { quick = 0; if (++slow > 5 && q > .35) { q = Math.max(.35, q * .8); slow = 0; } } else { slow = 0; if (ms < 12 && q < 1 && ++quick > 60) { q = Math.min(1, q * 1.2); quick = 0; } }
  }
  new ResizeObserver(() => { if (bench) draw(); }).observe(view);

  /* ---------- sound: our own, off until asked ---------- */
  let audio = null, drone = null; const loud = () => audio && $("sound").getAttribute("aria-pressed") === "true";
  $("sound").addEventListener("click", () => { const was = $("sound").getAttribute("aria-pressed") === "true"; $("sound").setAttribute("aria-pressed", String(!was)); if (was) { drone?.gain.setTargetAtTime(0, audio.currentTime, .05); return; } audio ??= new AudioContext(); audio.resume(); if (!drone) { drone = audio.createGain(); drone.gain.value = 0; drone.connect(audio.destination); drone.osc = audio.createOscillator(); drone.osc.type = "triangle"; drone.osc.connect(drone); drone.osc.start(); } note(330, .2); });
  function note(f, s = .15, v = .05, when = 0, type = "sine", to = f) { if (!loud()) return; const t = audio.currentTime + when, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + s); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + s); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + s + .02); }
  function hum() { if (!loud()) return; const on = bench.phase === "coax" || bench.phase === "fright"; drone.gain.setTargetAtTime(on ? .008 + bench.power * .0004 : 0, audio.currentTime, .1); drone.osc.frequency.setTargetAtTime(62 + bench.power * 1.1, audio.currentTime, .1); }
  function chime(key) {
    if (!loud()) return; if (/^(warmer|colder|same|close)$/.test(key)) note(260 + bench.near * 620, .09, .04); else if (key === "here") { note(880, .12); note(1175, .2, .04, .1); } else if (/^knock/.test(key)) note(150, .12, .16, 0, "triangle", 80); else if (key === "quick" || key === "moved") note(520, .22, .05, 0, "sine", 300);
    else if (key === "fright") { note(420, .3, .05, 0, "square", 380); note(420, .3, .05, .4, "square", 380); } else if (key === "gone") note(300, .7, .06, 0, "sine", 90); else if (key === "out") [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, .35, .05, i * .09)); else if (key === "comes" || key === "alone") note(700, .18, .03, 0, "sine", 940); else if (key === "home" || key === "end") [392, 494, 587].forEach((f, i) => note(f, .9, .04, i * .07));
  }

  again();
  window.COAX = {
    get bench() { return bench; }, get pictures() { return pictures; }, get quality() { return q; }, get cost() { return Math.round(cost); }, get x() { return x; }, get screen() { return screen; }, get resting() { return !frame; },
    hold() { stopped = true; q = 1; cancelAnimationFrame(frame); frame = 0; }, release() { stopped = false; touched = now; wake(); }, advance(s) { for (let i = 0; i < Math.round(s * 20); i++) step(.05); draw(); }, draw() { sign = ""; draw(); },
    /* the end of a phase at once, for captures: COAX.to("coax", 1, { prog: 60 }) */
    to(phase, job = 0, more = {}, look = {}) { bench = new Bench(say); bench.phase = phase; bench.job = job; bench.homes = [0, 0, 0].slice(0, phase === "end" ? 3 : phase === "home" ? job + 1 : job); Object.assign(bench, more); if (SAYS[phase] !== undefined) say(phase); else show(); x = { ...x, out: 1, film: false, ...look }; draw(); }, press, hint, give, move,
  };
  stage.focus({ preventScroll: true });
})();
