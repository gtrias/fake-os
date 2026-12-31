"use strict";
/* The page of MAINSPRING: monitor, office, hud, night book, keys, sound. The rules of the night are in story.js.
   One clock of our own moves everything, ten times a second, so that a test can move it by hand. */
const MAINSPRING = (() => {
  const $ = (id) => document.getElementById(id), stage = $("stage"), N = NIGHT, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const NS = "http://www.w3.org/2000/svg", svg = (tag, at, to) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); to.append(e); return e; };
  let G = N.fresh(), T = 0, held = false, pan = .5, lost = 0, cut = 0, lastCut = -9, line = N.START, shown = {};

  /* ---- the plan, traced over the frame of 1280 x 720 ---- */
  const BOXES = [null, [955, 335], [935, 390.5], [829, 418], [903, 469], [871, 567], [954, 585], [954, 625], [1167, 419], [1158, 550], [1061, 586], [1061, 626]];
  $("walls").setAttribute("d", "M908 390.500H1145.500V530.500H908Z M975.500 372V390.500 M1012 357.500H1079.500V390.500 M858.500 390.500H895.500V459.500H858.500Z M895.500 401.500H908 M895.500 414H908 M908 475.500H872.500V523.500H908 M1159.500 412.500H1187.500V528.500H1159.500Z M1145.500 432H1159.500 M1145.500 444.500H1159.500 M1200.500 445.500H1228.500V473.500H1200.500Z M1187.500 465.500H1200.500 M1200.500 500.500H1228.500V528.500H1200.500Z M1187.500 508H1200.500 M1187.500 520.500H1200.500 M954.500 543H994.500V676.500H954.500Z M968 530.500V543 M980.500 530.500V543 M1058.500 543H1099.500V676.500H1058.500Z M1073 530.500V543 M1086 530.500V543 M1118.500 530.500V543 M1131.500 530.500V543 M1114.500 586V543H1195.500V610.500H1118 M904.500 560.500H941.500V629.500H904.500Z M941.500 588H954.500 M941.500 600.500H954.500 M1007.500 617.500H1046.500V676.500H1007.500Z M1046.500 644H1058.500 M1046.500 657H1058.500");
  const cams = BOXES.map((b, i) => {
    if (!b) return null; const e = document.createElement("button"); e.type = "button"; e.innerHTML = `CAM<br>${i}`; e.style.setProperty("--x", b[0] - 820); e.style.setProperty("--y", b[1] - 325);
    e.setAttribute("aria-label", `Camera ${i}, ${N.ROOMS[i]}`); e.addEventListener("click", () => (i === G.cam && G.phase === "night" ? write() : camera(i))); $("plan").append(e); return e;
  });
  { const e = document.createElement("span"); e.id = "here"; e.textContent = "DESK"; $("plan").append(e); }

  /* ---- clocks in the pictures: hands, and a pendulum when they go ---- */
  function movement(to, c) {
    const g = svg("g", {}, to), X = [c.dx[0] - c.dial[0], c.dx[1] - c.dial[1]], Y = [c.dy[0] - c.dial[0], c.dy[1] - c.dial[1]], b = [c.bob[0] - c.pivot[0], c.bob[1] - c.pivot[1]], e = [c.bx[0] - c.bob[0], c.bx[1] - c.bob[1]], l = Math.hypot(...b), r = Math.hypot(...e);
    const rod = svg("line", { stroke: "#4c4229", "stroke-width": Math.max(1.5, r / 6), x1: c.pivot[0], y1: c.pivot[1] }, g), bob = svg("circle", { r: 1, fill: "#5f5232" }, g);
    const dial = svg("g", { transform: `matrix(${X[0]} ${X[1]} ${-Y[0]} ${-Y[1]} ${c.dial[0]} ${c.dial[1]})`, stroke: "#0c0b09" }, g), hour = svg("line", { y1: .1, y2: -.45, "stroke-width": .09 }, dial), minute = svg("line", { y1: .1, y2: -.76, "stroke-width": .055 }, dial);
    return (h, swing) => {
      hour.setAttribute("transform", `rotate(${h * 30})`); minute.setAttribute("transform", `rotate(${h * 360 % 360})`); const on = swing !== null; rod.style.display = bob.style.display = on ? "" : "none"; if (!on) return;
      const s = Math.sin(swing), k = Math.cos(swing), x = c.pivot[0] + b[0] * k + e[0] / r * l * s, y = c.pivot[1] + b[1] * k + e[1] / r * l * s; rod.setAttribute("x2", x); rod.setAttribute("y2", y); bob.setAttribute("transform", `matrix(${e[0]} ${e[1]} ${b[0] / l * r} ${b[1] / l * r} ${x} ${y})`);
    };
  }
  const STOPPED = 11 + 50 / 60, now = () => (G.phase === "end" && G.end >= 5 || G.phase === "over" ? 6 : Math.min(5, G.t / N.HOUR));
  const moves = CLOCKS && Object.fromEntries(Object.entries(CLOCKS).map(([r, c]) => { const g = svg("g", { visibility: "hidden" }, r.startsWith("12") ? $("wall") : $("clock")); return [r, { g, set: movement(g, c) }]; })); for (const r of ["12", "12L", "12R"]) moves[r].g.setAttribute("visibility", "visible");

  /* ---- the plates beside the doors ---- */
  const plate = {}; {
    const defs = svg("defs", {}, $("wall")); for (const [id, a, b, c] of [["red", "#d80a06", "#a80000", "#7d0000"], ["green", "#3fae3c", "#23812a", "#155019"], ["lit", "#e4e6ea", "#b4c4ea", "#4a68c0"], ["unlit", "#59606f", "#3e4860", "#26304a"]]) { const g = svg("radialGradient", { id: "p-" + id }, defs); svg("stop", { offset: 0, "stop-color": a }, g); svg("stop", { offset: .5, "stop-color": b }, g); svg("stop", { offset: 1, "stop-color": c }, g); }
    for (const s of ["R", "L"]) {
      const g = svg("g", s === "R" ? {} : { transform: "translate(1595 -16) scale(-1 1)" }, $("wall")); svg("path", { d: "M1517.500 306 1574 293.500V558.500L1517.500 535Z", fill: "#1a1917" }, g); svg("path", { d: "M1574 293.500 1577 294V559L1574 558.500Z", fill: "#0b0b0b" }, g);
      plate["door" + s] = svg("path", { d: "M1520 316 1558 310.500V391L1520 390Z" }, g); svg("path", { d: "M1553.500 311 1557 310.500V391H1553.500Z", fill: "#ffd8d2", opacity: .85 }, g); plate["lamp" + s] = svg("path", { d: "M1520 427.500 1558 431.500V512L1520 500Z" }, g); svg("path", { d: "M1553.500 431 1557 431.500V511.500L1553.500 510.500Z", fill: "#fff", opacity: .85 }, g);
      const word = (t, y, k) => { const e = svg("text", { transform: `matrix(${s === "R" ? 1 : -1} ${s === "R" ? k : -k} 0 1 ${s === "R" ? 1521 : 1557} ${y + (s === "R" ? 0 : 36 * k)})`, "font-family": "Arial Narrow, Liberation Sans Narrow, Arial, sans-serif", "font-size": 21, "font-weight": 700, fill: "#a9a78e", textLength: 35, lengthAdjust: "spacingAndGlyphs" }, g); e.textContent = t; }; word("DOOR", 416, .02); word("LAMP", 525, .26);
    }
  }
  const SIDES = ["", "lit", "fig"], pictureOf = (s) => { const shut = G["door" + s], lit = G["lamp" + s], k = lit ? (N.outside(G) === s ? 2 : 1) : 0; return shut || lit ? (s === "L" ? 0 : 5) + (shut ? 3 + k : k) : 0; };

  /* ---- noise: short horizontal streaks, measured on the dark parts of the frames (about 25 px long, 2 px high) ---- */
  { const c = $("noise").firstElementChild.getContext("2d"); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 848; y += 1.5) for (let x = -40 * r(); x < 1408;) { const w = 7 + 34 * r() ** 1.6, a = r(); if (a > .5) { c.fillStyle = `rgba(214,218,228,${(.19 * (a - .5) * 2 * r()).toFixed(3)})`; const d = 1 + 1.3 * r(); c.fillRect(x, y, w, d); c.fillRect(x + w * .2, y, w * .6, d); } else if (a < .24) { c.fillStyle = `rgba(0,0,0,${(.45 * r()).toFixed(3)})`; c.fillRect(x, y, w * 1.4, 1.5 + r()); } x += w * (.5 + r()); }
    for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(230,225,245,${(.15 + .4 * r()).toFixed(2)})`; c.fillRect(1408 * r(), 848 * r(), 2 + 12 * r() ** 3, 1.4); } }
  let rate = 2, waited = 0, quick = 0;                                                  /* noise pictures a second: 2 at first, up to 10 while they are quick */
  function shake() {
    const asked = performance.now(); $("noise").style.transform = `translate(${(-8.5 * Math.random()).toFixed(2)}%, ${(-9 * Math.random()).toFixed(2)}%)`;
    if (held) return; requestAnimationFrame(() => setTimeout(() => { const ms = performance.now() - asked; if (ms > 400) { rate = 1; quick = 0; } else if (ms > 150) { rate = Math.max(1, rate / 2); quick = 0; } else if (++quick > 3) rate = Math.min(10, rate + 2); }));
  }

  /* ---- sound: our own, off at first, never loud ---- */
  let audio = null, out = null, hum = null, on = false;
  function tone(f, len, vol, type = "sine", at = 0) { if (!on) return; const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
  const SOUND = { click: () => tone(520, .05, .05, "triangle"), slide: () => { tone(95, .3, .09, "triangle"); tone(140, .2, .05, "triangle", .1); }, door: () => { tone(62, .6, .16, "triangle"); tone(88, .3, .07, "triangle", .22); }, tick: () => tone(1500, .03, .016, "triangle"), tock: () => tone(1150, .035, .016, "triangle"), knock: () => [0, .5, 1].forEach((t) => { tone(130, .13, .16, "sine", t); tone(210, .06, .05, "triangle", t); }), step: () => { tone(110, .1, .06); tone(300, .04, .03, "triangle", .35); }, off: () => tone(70, 1.4, .1), strike: () => [0, 1, 2, 3, 4, 5].forEach((i) => tone(392, 1.6, .05, "sine", i * .55)), write: () => tone(900, .03, .02, "triangle") };
  $("sound").addEventListener("click", () => {
    on = !on; $("sound").setAttribute("aria-pressed", on);
    if (on && !audio) { audio = new AudioContext(); out = audio.createGain(); out.gain.value = .7; out.connect(audio.destination); hum = audio.createGain(); hum.gain.value = .012; for (const f of [50, 100, 150]) { const o = audio.createOscillator(); o.frequency.value = f; o.connect(hum); o.start(); } hum.connect(out); }
    if (audio) on ? audio.resume() : audio.suspend();
  });

  /* ---- drawing: only what changed ---- */
  const put = (key, v, f) => { if (shown[key] !== v) { shown[key] = v; f(v); } };
  const text = (id, v) => put(id, v, () => { $(id).textContent = v; });
  function paint() {
    const night = G.phase === "night", s = N.state(G.cam, G.t), traces = s === 2 && ![3, 6, 7, 9, 11].includes(G.cam) ? 0 : s;
    put("view", G.up, () => { stage.classList.toggle("down", !G.up); $("monitor").inert = !G.up; $("office").inert = G.up; $("bar").setAttribute("aria-label", G.up ? "Lower the monitor" : "Raise the monitor"); $("flip").firstElementChild.textContent = G.up ? "Lower the monitor" : "Raise the monitor"; });
    put("phase", G.phase, () => { for (const [c, v] of [["dead", G.phase === "dark"], ["blackout", G.phase === "dark"], ["end", G.phase === "end" || G.phase === "over"], ["torchlit", G.battery <= 0]]) stage.classList.toggle(c, v); $("page").classList.toggle("night", night); $("bar").hidden = $("lookL").hidden = $("lookR").hidden = G.phase !== "night" && G.phase !== "ready"; $("office").inert = G.up || !night; });
    put("pic", `rooms/${G.cam}-${traces}.webp`, (v) => { $("pic").src = v; }); put("cam", G.cam, (v) => { $("room").textContent = N.ROOMS[v]; cams.forEach((b, i) => { if (b) { b.setAttribute("aria-pressed", i === v); b.tabIndex = i === v ? 0 : -1; } }); for (const r in moves) if (!r.startsWith("12")) moves[r].g.setAttribute("visibility", +r === v ? "inherit" : "hidden"); });
    if (G.up) moves[G.cam].set(s === 2 ? now() : STOPPED, s === 2 ? (calm.matches ? 0 : .15 * Math.sin(T * Math.PI * 2 / 1.7)) : null); else {
      const swing = (k) => (calm.matches ? 0 : .13 * Math.sin(T * Math.PI + k)), out = N.outside(G), over = G.phase === "end" || G.phase === "over"; moves[12].set(now(), over ? null : G.t < 5 * N.HOUR ? swing(0) : 0);
      for (const [k, r] of [["L", 7], ["R", 11]]) { const goes = N.state(r, G.t) === 2; moves["12" + k].g.setAttribute("visibility", G["door" + k] ? "hidden" : "visible"); moves["12" + k].g.setAttribute("opacity", G["lamp" + k] ? .9 : .3); moves["12" + k].set(goes ? now() : STOPPED, out === k ? null : goes ? swing(r) : 0); }
    }
    put("desk", G.phase === "end" || G.phase === "over" ? "rooms/12-11.webp" : "rooms/12-0.webp", (v) => { $("desk").src = v; });
    for (const k of ["L", "R"]) { put("side" + k, G.phase === "night" ? pictureOf(k) : 0, (v) => { $("side" + k).hidden = !v; if (v) $("side" + k).src = `rooms/12-${v}.webp`; }); put("d" + k, G["door" + k], (v) => { plate["door" + k].setAttribute("fill", `url(#p-${v ? "green" : "red"})`); $("door" + k).setAttribute("aria-pressed", v); }); put("l" + k, G["lamp" + k], (v) => { plate["lamp" + k].setAttribute("fill", `url(#p-${v ? "lit" : "unlit"})`); $("lamp" + k).setAttribute("aria-pressed", v); }); }
    put("pan", pan, (v) => { stage.style.setProperty("--pan", v); stage.classList.toggle("at-left", v <= 0); stage.classList.toggle("at-right", v >= 1); });
    // Half a tick of performance.now(): T is a sum of rounded steps, and one that falls just short of an edge would move it by a whole step.
    put("dot", (T + 5e-5) % 1.7 < .9, (v) => $("dot").classList.toggle("off", !v)); put("lost", lost > 0, (v) => $("feed").classList.toggle("lost", v)); put("cut", cut > 0, (v) => $("cut").classList.toggle("on", v));
    const h = N.hour(G); text("h", h + " AM"); put("n", h === 12, (v) => { $("night").hidden = !v; }); text("pct", String(Math.ceil(G.battery))); put("use", G.phase === "dark" || G.phase === "end" || G.phase === "over" ? 0 : N.use(G), (v) => { $("bars").innerHTML = Array.from({ length: v }, (_, i) => `<i style="--n:${i}"></i>`).join(""); $("usage").setAttribute("aria-label", `In use: ${v}`); });
    text("goal", N.goal(G)); text("say", line);
    put("notes", G.notes.join(), () => { $("notes").innerHTML = N.ORDER.map((_, i) => `<li>${G.notes[i] ? N.FOUND[G.notes[i]].short : "&nbsp;"}</li>`).join(""); });
    text("keys", !night ? "Keys: Tab and Enter." : G.up ? "Keys: arrows or 1–9, 0 and - choose a camera · N or Enter writes down what you see · Space lowers the monitor · H hint" : "Keys: Q left door · A left lamp · E right door · D right lamp · ← → look around · Space raises the monitor · H hint");
    put("write", night && G.up, (v) => { $("write").hidden = !v; }); put("flip", night, (v) => { $("flip").hidden = !v; });
  }

  /* ---- what the visitor does ---- */
  const focus = (e) => e.focus({ preventScroll: true });
  function begin() { if (G.phase !== "ready") return; G.phase = "night"; line = "The camera at the front door is on. The house is shut and nobody else is in."; $("begin").hidden = true; paint(); focus(cams[G.cam]); }
  function camera(i, keep) { if (G.phase === "ready") begin(); if (G.phase !== "night" || !cams[i]) return; if (i !== G.cam) { G.cam = i; lost = 0; if (!calm.matches && T - lastCut > .4) { cut = .15; lastCut = T; const [a, b] = $("cut").children, y = 8 + 55 * Math.random(); a.style.cssText = `top:${y}%;height:${6 + 22 * Math.random()}%`; b.style.cssText = `top:${(y + 45) % 92}%;height:7%`; } SOUND.click(); } if (!G.up) flip(); paint(); if (!keep) focus(cams[i]); }
  function flip() {
    if (G.phase === "ready") return begin(); if (G.phase !== "night") return; const at = document.activeElement; G.up = !G.up; if (G.up) G.lampL = G.lampR = false; SOUND.slide();
    if (!G.up) { const s = N.outside(G); if (s) pan = s === "L" ? 0 : 1; line = "The office. Doors and lamps are on the wall at each side."; } else line = `Camera ${G.cam}, ${N.ROOMS[G.cam]}.`;
    const lose = at === document.body || $("monitor").contains(at) || $("office").contains(at) || at === $("write"); paint(); if (lose) focus(G.up ? cams[G.cam] : pan < .5 ? $("lampL") : pan > .5 ? $("lampR") : $("bar"));
  }
  function button(what, s) {
    if (G.phase !== "night") return; if (G.up) { line = "Doors and lamps are on the walls of the office. Lower the monitor first."; return paint(); }
    G[what + s] = !G[what + s]; pan = s === "L" ? 0 : 1; const v = G[what + s], side = s === "L" ? "left" : "right"; SOUND[what === "door" ? "door" : "click"]();
    line = what === "door" ? (v ? `The ${side} door is shut. That costs battery as long as it is.` : `The ${side} door is open.`) : !v ? `The ${side} lamp is out.` : N.outside(G) === s ? N.SAY["fig" + s] : N.SAY["lamp" + s]; paint(); focus($(what + s));
  }
  function look(d) { pan = Math.max(0, Math.min(1, Math.round((pan + d * .5) * 2) / 2)); const at = document.activeElement; paint(); if (at && at.offsetParent === null) focus($(d < 0 ? "lookR" : "lookL")); }
  function write() { if (G.phase !== "night" || !G.up) return; const r = N.write(G); line = r.say; if (r.id) SOUND.write(); paint(); }
  function hint() { line = N.hint(G); paint(); }
  function restart() { G = N.fresh(); pan = .5; lost = cut = 0; line = N.START; $("begin").hidden = false; ends(null); paint(); focus($("begin")); }
  /* The end: two lines for the book, then another night. */
  function ends(list) { for (const e of [...document.querySelectorAll(".ending")]) e.remove(); $("hint").hidden = !!list; if (!list) return; const made = list.map(([label, act]) => { const e = document.createElement("button"); e.type = "button"; e.className = "ending main"; e.textContent = label; e.addEventListener("click", act); $("act").append(e); return e; }); focus(made[0]); }
  function choose(id) { G.choice = id; G.phase = "over"; line = `${N.CHOICES[id].say} ${N.score(G)}`; ends([["Another night", restart]]); paint(); }

  function happened(list) {
    for (const e of list) {
      if ((e === "arrive" || e === "leave") && G.up && !calm.matches) { const w = N.where(G.t); if (w.room === G.cam) lost = 1.1; } if (e === "arrive" && (N.outside(G) || G.up && N.where(G.t).room === G.cam)) SOUND.step();
      if (N.SAY[e] && e !== "in") line = N.SAY[e]; if (e[0] === "k") SOUND.knock(); if (e === "quiet") line = N.hint(G);
      if (e === "dark") { SOUND.off(); pan = .5; paint(); focus($("hint")); } if (e === "in") { line = N.SAY.in; pan = 0; SOUND.step(); paint(); if ($("office").contains(document.activeElement) || document.activeElement === document.body || $("act").contains(document.activeElement)) focus($("hint")); }
      if (e === "six") { SOUND.strike(); line = N.END; ends(Object.entries(N.CHOICES).map(([id, c]) => [`Write: “${c.line}”`, () => choose(id)])); }
    }
  }
  function tick(dt) {
    T += dt; lost = Math.max(0, lost - dt); cut = Math.max(0, cut - dt); happened(N.step(G, dt));
    if (on && G.phase === "night" && Math.floor(T / .85) !== Math.floor((T - dt) / .85) && (G.up ? N.state(G.cam, G.t) === 2 : G.t < 5 * N.HOUR)) SOUND[Math.floor(T / .85) % 2 ? "tick" : "tock"]();
    if (G.up && !calm.matches && (waited += dt) >= .999 / rate) { waited = 0; shake(); } paint();
  }

  /* ---- keys and pointer ---- */
  const NEAR = (d) => { const [x, y] = BOXES[G.cam]; let best = 0, least = 1e9; BOXES.forEach((b, i) => { if (!b || i === G.cam) return; const u = b[0] - x, w = b[1] - y, along = u * d[0] + w * d[1], off = Math.abs(u * d[1]) + Math.abs(w * d[0]); if (along > 12 && along + 2.2 * off < least) { least = along + 2.2 * off; best = i; } }); return best || G.cam; };
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, KEYS = { q: ["door", "L"], a: ["lamp", "L"], e: ["door", "R"], d: ["lamp", "R"] };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest(".site-bar")) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, button_ = e.target.closest("button"), act = (f) => { e.preventDefault(); f(); };
    if (k === "h" || k === "?") return act(hint); if (G.phase !== "night") return;
    if (k === "m" || k === " " && (!button_ || $("plan").contains(button_) || button_ === $("bar"))) return e.repeat ? e.preventDefault() : act(flip); if (k === "n") return act(write);
    if (ARROWS[k]) return act(() => (G.up ? camera(NEAR(ARROWS[k])) : ARROWS[k][0] && look(ARROWS[k][0]))); if (KEYS[k]) return e.repeat || act(() => button(...KEYS[k]));
    const i = "1234567890-".indexOf(k) + 1; if (i && k.length === 1) act(() => camera(i));
  });
  $("begin").addEventListener("click", begin); $("write").addEventListener("click", write); $("flip").addEventListener("click", flip); $("bar").addEventListener("click", flip); $("hint").addEventListener("click", hint);
  for (const s of ["L", "R"]) { $("door" + s).addEventListener("click", () => button("door", s)); $("lamp" + s).addEventListener("click", () => button("lamp", s)); for (const w of ["door", "lamp"]) $(w + s).addEventListener("focus", (e) => { if (e.target.matches(":focus-visible")) { pan = s === "L" ? 0 : 1; paint(); } }); }
  $("lookL").addEventListener("click", () => look(-1)); $("lookR").addEventListener("click", () => look(1));
  let from = null; $("office").addEventListener("pointerdown", (e) => { from = e.pointerType === "mouse" ? null : e.clientX; }); $("office").addEventListener("pointerup", (e) => { if (from !== null && Math.abs(e.clientX - from) > 40) look(e.clientX > from ? -1 : 1); from = null; });
  $("office").addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || G.up || G.phase !== "night") return; const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, to = x < .22 ? 0 : x > .78 ? 1 : x > .36 && x < .64 ? .5 : pan; if (to !== pan) { pan = to; paint(); } });

  $("begin").className = "main"; $("write").className = "main"; paint(); focus($("begin"));
  let then = performance.now(); setInterval(() => { const t = performance.now(), dt = Math.min(.5, (t - then) / 1000); then = t; if (!held && !document.hidden) tick(dt); }, 100);
  addEventListener("load", () => { const list = []; for (const r of [2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11]) for (const s of [0, 1, 2]) if (s < 2 || [3, 6, 7, 9, 11].includes(r)) list.push(`${r}-${s}`); for (let i = 1; i < 12; i++) list.push("12-" + i); const next = () => { const n = list.shift(); if (!n) return; const i = new Image(); i.onload = i.onerror = next; i.src = `rooms/${n}.webp`; (next.kept ||= []).push(i); }; next(); next(); });

  return { get G() { return G; }, get line() { return line; }, get rate() { return rate; }, hold() { held = true; }, go() { held = false; }, step(s) { for (let left = s; left > 1e-6; left -= .1) tick(Math.min(.1, left)); }, begin, camera, flip, button, write, hint, restart, paint, look };
})();
