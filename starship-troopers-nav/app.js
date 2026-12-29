"use strict";
/* ESTIMA: the screens, the controls, the clock and the sounds. The sky is in sky.js, the voyage in voyage.js,
   the drawings in paint.js. Every state is a loop that waits for a key, as the studio did it on the set. */

(() => {
  const $ = (id) => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
  const { PORTS, PARCELS, SAFE, LIMIT, TIME } = VOYAGE, { clamp, mix, smooth } = PAINT;
  const IDS = Object.keys(PORTS), SCREENS = ["plot", "weigh", "rock", "land", "news", "school"];
  /* the studio's film shows the planets in this order; it has the Earth first, where nobody needs post */
  const SWEEP = ["mercury", "venus", "mars", "neptune", "uranus", "saturn", "jupiter"];
  const SHORT = { plot: "PLOT", weigh: "WEIGH", rock: "ROCK", land: "LAND", news: "NEWS", school: "DESK" };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const kbd = (...k) => k.map((x) => `<kbd>${x}</kbd>`).join("");

  const today = () => { const d = new Date(); return clamp(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()), SKY.FIRST, SKY.LAST); };
  const S = { screen: "plot", look: "studio", sound: false, t: 0, id: "jupiter", date: today(), names: false,
    plot: { phase: "sweep", t: 0, shown: "mercury" }, weigh: { phase: "find", t: 0 }, rock: { phase: "off", t: 0 }, land: { phase: "off", t: 0 },
    courses: null, ask: null, pick: null, voyage: null, news: null, page: 0, lesson: null, ink: 0,
    grid: true, waves: true, room: true, trail: false, clock: true, lines: true, spin: true, tags: true, served: [] };
  try { S.served = JSON.parse(localStorage.getItem("estima.ports") || "[]").filter((id) => IDS.includes(id)); } catch { /* private window: the ports are only kept for this visit */ }

  const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const day = (ms) => { const d = new Date(ms); return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const said = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const where = (id, ms) => SKY.where(SKY.planet(id), ms);
  const light = (id) => (SKY.len(SKY.minus(where(id, S.date), where("earth", S.date))) * SKY.LIGHT).toFixed(0);
  const name = (id) => SKY.planet(id).name, plain = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const text = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  const list = (id, items) => { const v = items.join("|"), e = $(id); if (e.dataset.v !== v) { e.dataset.v = v; e.replaceChildren(...items.map((x) => { const li = document.createElement("li"); li.textContent = x; return li; })); } };

  function say(words, keys = "") { text("say", words); if ($("hint").dataset.v !== keys) { $("hint").dataset.v = keys; $("hint").innerHTML = keys; } }
  const focus = (id) => $(id).focus({ preventScroll: true });

  /* ---------- sounds: own synthesis, off by default ---------- */
  let audio = null, hum = null;
  function beep(f, long = .05, gain = .03, type = "square", to = f) {
    if (!S.sound || !audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(1e-4, t + long);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long + .02);
  }
  const chime = (to = 780) => beep(520, .3, .03, "triangle", to);
  function drone(on) {
    if (!on || !S.sound || !audio) { hum?.stop(); hum = null; return; }
    if (hum) return;
    const g = audio.createGain(), f = audio.createBiquadFilter();
    hum = audio.createOscillator(); hum.type = "sawtooth"; hum.frequency.value = 92; f.type = "lowpass"; f.frequency.value = 420; g.gain.value = .018;
    hum.connect(f).connect(g).connect(audio.destination); hum.start();
  }

  /* ---------- drawing surfaces ---------- */
  function surface(id) {
    const c = $(id), w = c.clientWidth, h = c.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return null;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const g = c.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    return [g, w, h];
  }

  /* ---------- S1: the plot ---------- */
  const T = { zoom: .83, ring: .3, facts: 1.13, line: 1.42, drawn: 1.2, sign: 3.05 };   // s after the choice, from the studio's film
  let orbits = { era: null }, view = null, from = null, viewT = 9;

  const PLUTO = { base: [39.482, 0.24883, 17.14, 238.93, 224.07, 110.3], rate: [0, 0, 0, 145.21, 0, 0], period: 90560 };   // only its line: the film has nine
  function orbitLines() {
    const era = Math.floor(S.date / SKY.DAY / 3650);
    if (orbits.era !== era) orbits = { era, lines: [...SKY.PLANETS, PLUTO].map((p) => SKY.orbit(p, S.date)) };
    return orbits.lines;
  }
  /** The film's camera for a target: it ends where Jupiter ends in the film, whatever the planet and the day.
      With a course, the target is where the boat will meet it. */
  function camera(id, at, course) {
    const f = PAINT.film(at), p = where(id, course ? course.end : S.date), e = where("earth", S.date), r = SKY.len(SKY.seen(p));
    const cam = { ...f, s: f.s * mix(1, Math.min(2.56 / r, 1.45), smooth(at / 3)), turn: Math.atan2(p.y, p.x) };
    if (at < 3.8) return cam;
    /* turn the sky a little when the Earth or the port would be under the small picture or the figures */
    const free = (lean) => [p, e].every((q) => { const [x, y] = PAINT.project({ ...cam, lean }, 490, 278, q); return x > 24 && x < 474 && y > 26 && y < 254 && !(x > 352 && y > 126) && !(x < 112 && y < 212) && !(x < 150 && y > 205); });
    cam.lean = [0, -.2, -.4, .15, -.65, -.9, -1.15, -1.4, -2, -2.3, 2.9].map((a) => f.lean + a).find(free) ?? f.lean;
    return cam;
  }
  const angle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  function look(cam) { from = view; viewT = calm.matches || !from ? 9 : 0; view = cam; }
  function camNow(dur) {
    if (viewT >= dur || !from) return view;
    const t = smooth(viewT / dur), c = {};
    for (const k of Object.keys(view)) c[k] = (k === "turn" || k === "lean" ? angle : mix)(from[k], view[k], t);
    return c;
  }
  const forget = () => { S.courses = S.ask = S.pick = S.voyage = null; };

  function sweep() {
    forget(); from = null; viewT = 9; view = camera(S.id, 3);
    Object.assign(S.plot, { phase: calm.matches ? "hold" : "sweep", t: 0, shown: S.id });
  }
  const current = () => S.plot.phase === "sweep" ? S.plot.shown : S.id;
  function choose(id) { forget(); S.id = id; Object.assign(S.plot, { phase: "hold", t: 0, shown: id }); look(camera(id, 3)); beep(880, .04); }
  const plan = () => { if (!S.courses) { S.courses = SKY.courses(S.id, S.date); S.ask = VOYAGE.ask(S.id, S.courses); } };
  function draw(key = "A") {
    const again = S.plot.phase === "draw" || S.plot.phase === "done";
    S.id = current(); plan();
    S.pick = S.courses.find((c) => c.key === key);
    look(camera(S.id, 3.83, S.pick));
    Object.assign(S.plot, { phase: "draw", shown: S.id, t: calm.matches ? 9 : again ? T.facts : 0 }); beep(660, .08);
  }
  const facts = (c) => { const [b1, b2] = c.stop ? c.burns : [c.burn / 2, c.burn / 2]; return [`COURSE ${c.key}`, `DAYS ${c.days}`, "ARRIVES", day(c.end), c.stop ? `BY ${c.stop.name}` : "NO STOP", `BURN ${Math.round(b1)}`, `BURN ${Math.round(b2)}`, `TANK ${Math.round(c.fuel * 100)}%`, `SUN ${c.near.toFixed(2)}`, `LIGHT ${light(S.id)} M`]; };

  const DOTS = { mercury: "#9a8c86", venus: "#c8b070", earth: "#5a7cf0", mars: "#c46a3a", jupiter: "#dca468", saturn: "#c8a088", uranus: "#a8d4dc", neptune: "#4a90f0" };
  function drawPlot(dt) {
    const p = S.plot; p.t += dt; viewT += dt;
    let cam, blank = false, ring = 0, drawn = 0;
    if (p.phase === "sweep") {   /* 0.43 s for each planet: two frames with it, one without */
      const i = Math.min(SWEEP.length - 1, Math.floor(p.t / .43));
      if (p.shown !== SWEEP[i]) { p.shown = SWEEP[i]; beep(1100 + i * 40, .03, .02); }
      blank = p.t - i * .43 > .28 && i < SWEEP.length - 1;
      cam = view = camera("jupiter", Math.min(3, p.t));
      if (p.t >= 3.1) { S.id = "jupiter"; p.phase = "hold"; p.t = 1; }
    } else {
      cam = camNow(p.phase === "hold" ? .5 : T.zoom);
      blank = p.phase === "hold" && p.t < .13 && !calm.matches;
    }
    if (p.phase === "draw") {
      ring = p.t > T.zoom && p.t < T.zoom + T.ring + .1 ? mix(73, 26, clamp((p.t - T.zoom) / T.ring)) : 0;
      drawn = clamp((p.t - T.line) / T.drawn);
      if (p.t >= T.sign) { p.phase = "done"; p.t = 0; chime(); if (S.screen === "plot") focus("k-plot"); }
    }
    const done = p.phase === "done", going = done || p.phase === "draw", t = p.t; if (done) drawn = 1;
    /* the film blinks its signs every other frame; here they blink slowly enough for everybody */
    const lit = calm.matches || t % 1.35 < .8;
    text("plot-head", going ? "CLOSING IN ON THE PORT" : "CHOOSE A PLANET TO CARRY POST TO");
    $("plot-head").classList.toggle("off", done || (going ? t > T.zoom + .3 : p.phase === "sweep" && !lit));
    text("plot-where", `${day(S.date)}\n${name(p.shown)}, ${light(p.shown)} LIGHT MIN`);
    $("plot-where").classList.toggle("off", blank || (done ? lit : going && t > T.facts && !lit));   /* it shares a corner with the sign, so they take turns */
    list("plot-facts", going ? facts(S.pick).slice(0, done ? 10 : clamp(Math.floor((t - T.facts) / .17) + 1, 0, 10)) : []);
    $("plot-sign").hidden = !done; $("plot-sign").classList.toggle("off", !lit);
    const pic = $("preset-pic"), g = pic.getContext("2d"), shown = blank ? "" : p.shown;
    if (pic.dataset.id !== shown) { pic.dataset.id = shown; g.clearRect(0, 0, 68, 68); if (shown) g.drawImage(PAINT.planet(shown, 68), 0, 0); }
    text("k-plot", done ? "WEIGH" : "PLOT");
    const s = surface("plot-sky"); if (!s) return;
    const mark = (id) => id === "earth" ? p.phase === "hold" || going && t > T.zoom || done ? "home" : null : id !== S.id ? null : drawn >= 1 ? "line" : p.phase === "hold" ? "ring" : null;
    /* the port, and the planet of a stop, slide to where they will be when the boat is there */
    const met = smooth(viewT / T.zoom), then = (id) => !going ? S.date : id === S.id ? mix(S.date, S.pick.end, met) : id === S.pick.stop?.id ? mix(S.date, S.date + S.pick.legs[0].days * SKY.DAY, met) : S.date;
    const planets = SKY.PLANETS.map((q) => ({ id: q.id, at: where(q.id, then(q.id)), big: q.id === p.shown || q.id === "jupiter" || q.id === "saturn", colour: DOTS[q.id], mark: mark(q.id), ring: q.id === S.id ? ring : 0, name: S.names ? q.name : "" }));
    PAINT.plot(s[0], s[1], s[2], { cam, orbits: orbitLines(), planets: planets.sort((a, b) => a.big - b.big), course: going ? S.pick : null, drawn }, S.look);
  }
  const plotWords = { sweep: () => say("The boat looks at every port. Enter takes the one in the small picture.", kbd("Enter") + " take it"),
    hold: () => say(`${plain(name(S.id))}: ${plain(PORTS[S.id].port)} needs ${PORTS[S.id].cargo.toLowerCase()}. The planets are where they really are on ${said(S.date)}.`, `${kbd("←", "→")} planet ${kbd("↑", "↓")} month ${kbd("Enter")} draw the course`),
    draw: () => say(`Drawing a course to ${plain(name(S.id))}.`), done: () => say(`Course ${S.pick.key}, ${S.pick.name.toLowerCase()}: ${S.pick.days} days. There are three ways to go. Weigh them before you leave.`, `${kbd("↑", "↓")} see the others ${kbd("Enter")} weigh them`) };

  /* ---------- S2: finding, weighing, the drive ---------- */
  function toWeigh() {
    if (!S.courses) { draw(); Object.assign(S.plot, { phase: "done", t: 0 }); }
    if (calm.matches) scales(); else Object.assign(S.weigh, { phase: "find", t: 0 });
  }
  function scales() {
    const best = S.courses.find((c) => c.best); S.pick = best;
    Object.assign(S.weigh, { phase: "scales", t: 0, popup: true });
    text("best-name", `COURSE ${best.key} IS`); text("best-mark", `${best.marks.all} OF 100`);
    $("best").hidden = false; $("best").classList.add("opening"); bars(); chime(880);
    if (S.screen === "weigh") { screens(); focus("k-close"); }
  }
  function closeBest() { if (!S.weigh.popup) return; S.weigh.popup = false; $("best").hidden = true; beep(700, .04); if (S.screen === "weigh") focus("k-take"); }
  function pickCourse(key) { const c = S.courses.find((x) => x.key === key); if (!c) return; closeBest(); S.pick = c; bars(); beep(820, .04); }
  const ROWS = [["time", "TIME SAVED", (c) => `${c.days} D`], ["fuel", "LEFT IN THE TANK", (c) => `${Math.round(c.fuel * 100)}%`], ["shade", "AWAY FROM THE SUN", (c) => `${c.near.toFixed(2)} AU`], ["quiet", "CLEAR OF THE BELT", (c) => `${Math.round(c.belt * 100)}% IN`], ["all", "MEAN OF THE FOUR", (c) => `${c.marks.all}%`]];
  function bars() {
    const c = S.pick, L = S.courses, port = PORTS[S.id];
    $("bars").innerHTML = ROWS.map(([k, label, value], i) => `<div class="bar" style="top:calc(${2.4 + i * 58.6} * var(--u))"><h3>${label}</h3><div class="rail2"><i style="width:${c.marks[k]}%"></i></div><b>${c.marks[k]}%</b><p>${L.map((x) => `<span class="${x === c ? "me" : ""}">${x.key} ${value(x)}</span>`).join("")}</p></div>`).join("");
    for (const b of all("[data-pick]")) { const x = L.find((y) => y.key === b.dataset.pick); b.hidden = !x; if (x) { b.textContent = x.name.replace("STRAIGHT", "DIRECT"); b.setAttribute("aria-pressed", x === c); b.setAttribute("aria-label", `Course ${x.key}, ${x.name.toLowerCase()}`); } }
    text("ask-port", port.port); text("ask-cargo", `NEEDS ${port.cargo}`); text("ask-days", `IN ${S.ask.days} DAYS`); text("ask-fuel", `TANK ${S.ask.fuel}%+`);
    const line = Array.from({ length: 13 }, (_, i) => c.line[Math.round(i / 12 * (c.line.length - 1))]);
    $("matrix").replaceChildren(...[["DAY", (q) => Math.round(q.day)], ["X", (q) => q.x.toFixed(2)], ["Y", (q) => q.y.toFixed(2)], ["SUN", (q) => SKY.len(q).toFixed(1)]].map(([h, f]) => { const d = document.createElement("div"); d.textContent = [h, ...line.map(f)].join("\n"); return d; }));
  }
  const fits = (c) => { const late = c.days > S.ask.days, dry = c.fuel * 100 < S.ask.fuel; return late && dry ? "It is too slow, and leaves too little in the tank." : late ? "It is too slow for the port." : dry ? "It leaves too little in the tank for the port." : "It gives the port what it asks."; };
  const seed = () => Math.round(S.date / SKY.DAY) * 7 + IDS.indexOf(S.id);
  const sail = (course) => { S.voyage = { id: S.id, course, ask: S.ask, seed: seed(), burn: null }; };
  function take() { closeBest(); sail(S.pick); Object.assign(S.weigh, { phase: "wind", t: 0 }); screens(); focus("k-go"); beep(160, 1.2, .03, "sawtooth", 320); }
  function engage() { if (S.weigh.phase === "go") return; Object.assign(S.weigh, { phase: "go", t: 0 }); beep(220, 2.6, .035, "sawtooth", 1400); if (calm.matches) go("rock"); }

  function drawWeigh(dt) {
    const w = S.weigh; w.t += dt; const t = w.t;
    if (w.phase === "find") {
      const s = surface("find-sky"), xyz = (id) => { const q = where(id, S.date); return `X ${q.x.toFixed(2)}\nY ${q.y.toFixed(2)}\nZ ${q.z.toFixed(2)}`; };
      const close = (at) => t < at ? 0 : Math.max(3, mix(67, 3, (t - at) / .6));   /* the ring of the reel, 3.97 to 4.57 s; a dot stays */
      text("spot-here", t > 1.1 ? `WE ARE HERE\n${xyz("earth")}` : ""); text("spot-there", t > 2.3 ? `${name(S.id)} NOW\n${xyz(S.id)}` : "");
      if (s) PAINT.weigh(s[0], s[1], s[2], { here: close(.55), there: close(1.75) }, S.look);
      if (t > 3.6) scales();
    } else if (w.phase === "scales") {
      const a = calm.matches ? .7 : t / 1.9 * Math.PI * 2;
      for (const id of w.popup ? ["grid-big", "grid-small"] : ["grid-small"]) { const s = surface(id); if (s) PAINT.grids(s[0], s[1], s[2], a, id === "grid-big"); }
      if (t > .3) $("best").classList.remove("opening");
      all(".b2")[0].classList.toggle("off", !calm.matches && t % 1.1 > .75);
    } else {
      const go2 = w.phase === "go", full = go2 || t > 2.6, s = surface("well"), g = surface("gauge");
      $("charge").style.width = `${clamp(.2 + t / 2.6 * .8) * 100}%`; $("charge").parentNode.classList.toggle("full", full);
      text("drive-head", go2 ? "LETTING IT GO" : full ? "THE DRIVE IS WOUND" : "WINDING THE DRIVE");
      list("dials", [`COURSE ${S.pick.key}\n${S.pick.days} DAYS`, `TANK\n${Math.round(S.pick.fuel * 100)}%`, `BURN\n${Math.round(S.pick.burn)} KM/S`, `LEAVES\n${day(S.date).slice(0, 6)}`]);
      if (!$("strip").childElementCount) $("strip").innerHTML = Array.from({ length: 8 }, (_, i) => `<span>${1027 + i * 389}</span>`).join("");
      /* the film changes the whole field every 0.13 s; here a colour lasts half a second and melts into the next */
      if (s) PAINT.drive(s[0], s[1], s[2], { phase: go2 ? "go" : "wind", turn: calm.matches ? .3 : t * .9, step: t / .5, white: go2 ? smooth((t - 2.9) / .7) : 0 });
      if (g) PAINT.gauge(g[0], g[1], g[2], calm.matches ? 0 : t * (go2 ? 3 : 1));
      if (go2 && t > 3.7) go("rock");
    }
  }
  const weighWords = { find: () => say("Finding courses between where we are and where the port is.", kbd("Enter") + " skip"),
    scales: () => S.weigh.popup ? say("The boat marks the best average. The port may need something else: read what it asks.", kbd("Enter") + " see the bars") : say(`Course ${S.pick.key}, ${S.pick.name.toLowerCase()}: ${S.pick.days} days, ${Math.round(S.pick.fuel * 100)}% left. The port asks for ${S.ask.days} days at most and ${S.ask.fuel}% at least. ${fits(S.pick)}`, `${kbd("←", "→")} compare ${kbd("Enter")} take this one`),
    wind: () => say(`Course ${S.pick.key} is in. ${PORTS[S.id].why}`, kbd("Enter") + " engage"), go: () => say("Away.") };

  /* ---------- S3: the rock ---------- */
  function under() { if (S.voyage) return; S.id = current(); plan(); S.pick ??= S.ask.course; sail(S.pick); }   /* a tab opened out of turn: the course the port wants */
  const clock = (on) => { S.clock = on; $("k-clock").setAttribute("aria-pressed", !on); text("k-clock", on ? "STOP CLK" : "RUN CLK"); };
  function startRock() { under(); S.voyage.burn = null; S.rock = { of: S.voyage, phase: "aim", t: 0, left: TIME, turn: 0, rock: VOYAGE.rock(S.voyage.seed), tip: "" }; S.land.of = null; clock(true); $("k-on").disabled = true; $("k-burn").disabled = false; drone(true); }
  function steer(d) { const r = S.rock; if (r.phase !== "aim") return; r.turn = clamp(Math.round((r.turn + d) * 10) / 10, -12, 12); r.tip = ""; beep(d > 0 ? 560 : 500, .03, .02); }
  function burn() {
    const r = S.rock; if (r.phase !== "aim") return;
    S.voyage.burn = VOYAGE.burn(r.rock, r.turn, r.left);
    Object.assign(r, { phase: "pass", t: calm.matches ? 9 : 0, from: Math.max(r.left, 1) * VOYAGE.CLOSING, miss: r.left > 0 ? VOYAGE.pass(r.rock, r.turn, r.left) : Math.sign(r.rock.off) * 30 });
    $("k-burn").disabled = true; beep(90, .9, .06, "sawtooth", 50); drone(false);
  }
  const outcome = { clean: (b) => `Clear by ${b.km} km, and still on the line. Nicely done.`, close: (b) => `It went by at ${b.km} km. ${b.lost === 1 ? "One parcel is" : "Two parcels are"} not what they were.`, far: (b) => `Clear by ${b.km} km, but the line is lost. A second burn brings us back, for 8% of the tank.`, late: () => "No burn in time. The boat jumped aside by itself, and two parcels broke loose." };
  function drawRock(dt) {
    const r = S.rock; r.t += dt;
    if (r.phase === "aim" && S.clock) { r.left = Math.max(0, r.left - dt); if (!r.left) burn(); }
    if (r.phase === "pass" && r.t > 3.4) { r.phase = "past"; $("k-on").disabled = false; if (S.screen === "rock") focus("k-on"); chime(); }
    const aim = r.phase === "aim", done = S.voyage.burn, miss = aim ? VOYAGE.pass(r.rock, r.turn, r.left) : r.miss, clear = Math.abs(miss) >= SAFE;
    const far = aim ? r.left * VOYAGE.CLOSING : r.phase === "pass" ? r.from * (1 - r.t / 2.4) : -400, km = Math.round(done ? done.km : Math.abs(miss)), fuel = Math.round(S.voyage.course.fuel * 100 - (done ?? VOYAGE.cost(r.turn)).fuel);
    const three = (v) => String(Math.max(0, Math.round(v))).padStart(3, "0");
    list("rock-nums", [far, r.phase === "past" ? 0 : VOYAGE.CLOSING, aim ? Math.ceil(r.left) : 0, km, SAFE, fuel].map(three));
    if (!$("rock-labels").childElementCount) list("rock-labels", ["ROCK, KM AWAY", "KM NEARER A SECOND", "SECONDS LEFT", "KM IT PASSES AT", "KM OF ROOM WE WANT", "% IN THE TANK AFTER"]);
    text("alarm", aim ? "ROCK ON THE LINE" : r.phase === "pass" ? "ROCK GOING BY" : "THE LINE IS FREE"); $("alarm").classList.toggle("off", aim && !calm.matches && S.t % 1 > .62);
    text("turn", `${r.turn === 0 ? "" : r.turn > 0 ? "R " : "L "}${Math.abs(r.turn).toFixed(1)}°`);
    text("close", aim ? `IT PASSES ${three(km)} KM ${miss > 0 ? "RIGHT" : "LEFT"}` : `IT PASSED AT ${three(km)} KM`);
    text("state-a", Math.abs(r.turn) > LIMIT ? "TOO FAR" : "ON LINE"); text("state-b", aim ? "READY" : "SPENT");
    text("tail", calm.matches ? "" : String(Math.floor((aim ? r.left : r.t) * 9) * 7919 + 234932).repeat(9).slice(0, 44));
    const levels = [["ROOM", clamp(Math.abs(miss) / SAFE)], ["LINE", clamp(1 - Math.abs(r.turn) / (LIMIT * 2))], ["TANK", clamp(fuel / 100)], ["PARCELS", 1 - (done ? done.lost : clear ? 0 : 1) / PARCELS]];
    if (!$("levels").childElementCount) $("levels").innerHTML = levels.map(([n], i) => `<li style="top:calc(${7 + i * 40.5} * var(--u))"><i></i>${n}</li>`).join("");
    all("i", $("levels")).forEach((e, i) => e.style.setProperty("--n", Math.max(1, Math.round(levels[i][1] * 11))));
    $("olive").style.height = `${aim ? r.left / TIME * 100 : 0}%`;
    const s = surface("scope"), wave = !S.waves || !aim ? null : calm.matches ? .35 : S.t % 1.2 / 1.2;
    if (s) PAINT.scope(s[0], s[1], s[2], { look: S.look, grid: S.grid, wave, safe: S.room ? SAFE : 0, clear, turn: r.turn, t: calm.matches ? 0 : S.t, done: !aim, from: r.from, trail: S.trail, rock: r.phase === "past" ? null : { ...r.rock, km: far, pass: miss } });
  }
  function rockAim() {
    const r = S.rock, m = VOYAGE.pass(r.rock, r.turn, r.left), clear = Math.abs(m) >= SAFE, port = plain(name(S.voyage.id));
    say(r.tip || (r.turn === 0 ? `A rock will pass ${Math.abs(Math.round(m))} km ${m > 0 ? "right" : "left"} of the bow. Turn until it clears ${SAFE} km, then burn. You can burn once.` : !clear ? "Still too near. Turn more, or turn the other way." : Math.abs(r.turn) > LIMIT ? `It clears us, but more than ${LIMIT}° loses the line to ${port}. Try the other side.` : "It clears us. A smaller turn costs less. Burn when you are happy."), `${kbd("←", "→")} turn ${kbd("C")} stop the clock ${kbd("Enter")} burn`);
  }
  const rockWords = { aim: rockAim, pass: () => say("Burning."), past: () => say(outcome[S.voyage.burn.kind](S.voyage.burn), kbd("Enter") + " go on") };
  function hint() {
    const r = S.rock; if (r.phase !== "aim") return;
    const side = r.rock.off > 0, need = Math.asin(clamp((SAFE + 1 - Math.abs(r.rock.off)) / (11 * Math.max(1, r.left)))) * 180 / Math.PI;
    r.tip = `It already leans ${side ? "right" : "left"}, so turn ${side ? "left" : "right"}. With ${Math.round(r.left)} seconds left, ${(Math.ceil(need * 10) / 10).toFixed(1)}° is enough.`;
  }

  /* ---------- S4: the ground and the parcels ---------- */
  function startLand() { under(); S.voyage.burn ??= { kind: "none", lost: 0, fuel: 0, days: 0 }; S.land = { of: S.voyage, phase: "site", t: 0, i: 5, j: 4, ground: VOYAGE.ground(S.voyage.seed), done: false }; S.news = null; }
  function move(di, dj) { const l = S.land; if (l.phase !== "site") return; l.i = clamp(l.i + di, 0, VOYAGE.COLS - 1); l.j = clamp(l.j + dj, 0, VOYAGE.ROWS - 1); beep(500 + l.ground.flat(l.i, l.j) * 5, .04, .02); }
  function letGo() {
    const l = S.land, v = S.voyage; if (l.phase !== "site") return;
    v.flat = l.ground.flat(l.i, l.j); S.news = { ...VOYAGE.settle(v), id: v.id };
    if (!S.served.includes(v.id)) S.served.push(v.id);
    try { localStorage.setItem("estima.ports", JSON.stringify(S.served)); } catch { /* see above */ }
    Object.assign(l, { phase: "fall", t: 0, done: false });
    $("boxes").innerHTML = PORTS[v.id].parcels.map((n) => `<li><div><span>AWAY</span><span>SINKS</span><span>DOWN</span></div><p>${n}</p></li>`).join("");
    screens(); focus("k-news");
  }
  function drawLand(dt) {
    const l = S.land, v = S.voyage, port = PORTS[v.id]; l.t += dt;
    if (l.phase === "site") {
      const f = l.ground.flat(l.i, l.j), lost = VOYAGE.landing(f), s = surface("relief");
      text("site-name", `${port.port}\n${name(v.id)}`); text("site-a", `HEIGHT ${Math.round(400 + l.ground.height(l.i, l.j) * 380)} M\nSLOPE ${l.ground.slope(l.i, l.j)} IN 100`);
      text("site-b", `ACROSS ${String.fromCharCode(65 + l.i)}\nDEEP ${VOYAGE.ROWS - l.j}\nBEACON ${(Math.hypot(l.i - 5.5, l.j - 3.5) * .4).toFixed(1)} KM`); text("site-c", lost ? `${lost === 1 ? "ONE" : "TWO"} WOULD\nROLL AWAY` : "ALL WOULD\nSTAY PUT");
      text("flat", `${f.toFixed(1)}%`); $("flat").parentNode.classList.toggle("good", !lost); text("site-parcels", `${PARCELS - v.burn.lost} PARCELS`);
      if (s) PAINT.relief(s[0], s[1], s[2], { ground: l.ground, sway: calm.matches ? 0 : Math.sin(S.t * .5) * .12, pick: { i: l.i, j: l.j }, good: !lost });
      return;
    }
    const s = surface("drop"), t = calm.matches ? 99 : l.t, f = port.parcels.map((n, i) => ({ name: n, f: (t - .3 - i * .55) / 2.6, lost: i >= S.news.down })), done = f.at(-1).f >= 1;
    if (s) PAINT.drop(s[0], s[1], s[2], { parcels: f, grid: S.lines, names: S.tags, turn: S.spin && !calm.matches ? S.t * .12 : 0 });
    all("li", $("boxes")).forEach((li, i) => all("span", li).forEach((e, n) => e.classList.toggle("now", f[i].f > 0 && n === (f[i].f >= 1 ? 2 : f[i].f > .35 ? 1 : 0))));
    text("stat", !done ? "PARCELS SINKING" : S.news.down < PARCELS ? `${S.news.down} OF 6 ARE SAFE` : "ALL SIX ARE DOWN");
    if (done && !l.done) { l.done = true; chime(1040); }
  }
  const landWords = { site: () => say(`Find level ground for the parcels: 80% or more holds them all. This is ${S.land.ground.flat(S.land.i, S.land.j).toFixed(0)}%.`, `${kbd("←", "→", "↑", "↓")} move ${kbd("Enter")} land here`), fall: () => say(S.land.done ? S.news.text : "Letting the parcels go.", kbd("Enter") + " read the news") };

  /* ---------- S5: the news ---------- */
  function drawNews() {
    const n = S.news, id = n?.id ?? null, sky = $("chart"), was = `${id} ${sky.clientWidth} ${sky.clientHeight} ${window.devicePixelRatio}`;
    if (sky.dataset.is !== was) { const s = surface("chart"); if (s) { PAINT.chart(s[0], s[1], s[2], { id }); sky.dataset.is = was; } }   /* a still picture: drawn once */
    text("news-place", id ? `${name(id)}\nHAS POST` : "NO POST\nYET"); text("news-text", n ? n.text : "Nobody has sailed yet. Seven ports are waiting for a boat.");
    text("news-after", !n ? "" : n.down > 3 ? PORTS[id].after : "Some of it can be mended. The port has put the kettle on.");
    text("k-more", n ? "Another voyage" : "To the bridge");
    list("stamps", IDS.map(name)); all("li", $("stamps")).forEach((e, i) => { e.className = S.served.includes(IDS[i]) ? "done" : ""; e.setAttribute("aria-label", `${name(IDS[i])}, ${e.className ? "served" : "not yet"}`); });
    const c = $("news-pic"), key = String(id); if (c.dataset.id === key) return;
    const g = c.getContext("2d"), r = VOYAGE.random(8); c.dataset.id = key; g.fillStyle = "#0a0a14"; g.fillRect(0, 0, 130, 69); g.fillStyle = "#889"; for (let i = 0; i < 60; i++) g.fillRect(r() * 130, r() * 69, 1, 1);
    if (id) g.drawImage(PAINT.planet(id, 60), 34, 5);
  }
  const newsWords = () => say(S.served.length === IDS.length ? "All seven ports have had post. The sparrow may rest." : `${S.served.length} of ${IDS.length} ports have had post.`, kbd("Enter") + (S.news ? " another voyage" : " to the bridge"));

  /* ---------- S6: the school desk, worked with a pen ---------- */
  const PAGES = [["What a navigator does", "You take six parcels from the Earth to another planet. First you choose the port, then the way there, then you keep the boat in one piece until it lands.\n\nThe word estima is Catalan. It is how sailors call dead reckoning: finding your place from speed, time and heading. It also means fondness, which a post boat needs too."],
    ["Three ways to go", "A course straight there is quick and thirsty. A slow one waits for the planet to come round and costs little. A third way stops at another planet and fills the tank again.\n\nThe red label marks the best average of four bars. An average does not know who is waiting, or why."],
    ["One burn", "A rock is on the line. You may turn once. Every second you wait, the same turn moves you less.\n\nLook which side it already leans to, and turn away from that side. Six degrees is the most the line can bear."],
    ["Putting things down", "Parcels do not mind a hard landing. They mind a slope.\n\nMove the mark over the dots until the ground is level at eighty per cent or more. Then let go, and read in the news how you did."]];
  const LESSONS = [["WHERE THEY ARE", "#ff5a9c", "#a01060", "The planets stand where they really are on the day you choose. Their angles are true. Their distances are drawn closer together, or Neptune would be off the desk."],
    ["WHY LINES BEND", "#3cf0ff", "#0a50c8", "Nothing goes straight near the Sun. Between two burns the boat only falls, and its line is a piece of a circle that was pulled out of shape."],
    ["READING BARS", "#e070ff", "#6a10a8", "Time saved, tank, distance from the Sun, and how much of the way is clear of the belt of rocks. Longer is better in every bar."],
    ["THE GOOD DAY", "#f8f060", "#a88a08", "Go back to the plot and change the month. The same port can be much nearer. Waiting is also a way to travel."],
    ["TURNING AWAY", "#60f060", "#0c7a24", "If the rock already passes a little to the right, turn left. Turn right, and you must first cross its path."],
    ["THE TANK", "#ffc040", "#b85c08", "What you leave in the tank keeps the port warm. Big turns drink from it."],
    ["LEVEL GROUND", "#50e8c0", "#0c6a5a", "Where the rows of dots crowd together there is a slope. Where they lie evenly there is a floor."],
    ["PATIENCE", "#ff7a50", "#b01808", "You can stop the clock when a rock comes. Nobody will think less of you."]];
  function page(n) { S.page = n; S.lesson = null; desk(); }
  function desk() {
    const l = S.lesson, [h, t] = l === null ? PAGES[S.page] : [LESSONS[l][0][0] + LESSONS[l][0].slice(1).toLowerCase(), LESSONS[l][3]];
    text("lesson-head", h); text("lesson-text", t); text("desk-where", l === null ? `PAGE ${S.page + 1} OF 4: ${h.toUpperCase()}` : `LESSON: ${LESSONS[l][0]}`);
    for (const b of all("[data-page]")) b.setAttribute("aria-pressed", l === null && Number(b.dataset.page) === S.page);
    for (const b of all("[data-lesson]")) b.setAttribute("aria-pressed", Number(b.dataset.lesson) === l);
  }
  const schoolWords = () => say("The desk of a school for pilots. Read a page, or draw on it with the pen.", `${kbd("1")} to ${kbd("4")} pages ${kbd("Enter")} next page`);
  const INKS = ["#1838d0", "#d01830", "#0c8a30"]; let stroke = null;
  const wipe = () => { const c = $("ink"); c.getContext("2d").clearRect(0, 0, c.width, c.height); };

  /* ---------- the frame around the screens ---------- */
  function tabs() {
    for (const b of all("[role=tab]")) { b.setAttribute("aria-selected", b.dataset.go === S.screen); b.tabIndex = b.dataset.go === S.screen ? 0 : -1; }
    const open = { plot: true, weigh: S.courses, rock: S.voyage, land: S.voyage?.burn, news: S.news, school: true };
    for (const b of all(".tab")) { b.classList.toggle("dim", !open[b.dataset.go]); if (b.dataset.go === S.screen) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }
  }
  function screens() {
    for (const s of SCREENS) $(s).hidden = s !== S.screen;
    const w = S.weigh.phase, down = S.land.phase === "fall";
    $("find").hidden = w !== "find"; $("scales").hidden = w !== "scales"; $("drive").hidden = w !== "wind" && w !== "go"; $("site").hidden = down; $("fall").hidden = !down; tabs();
  }
  /* the control that Enter works when a screen opens */
  const MAIN = { plot: () => "k-plot", weigh: () => ({ find: "k-skip", scales: S.weigh.popup ? "k-close" : "k-take" })[S.weigh.phase] ?? "k-go", rock: () => S.rock.phase === "past" ? "k-on" : "k-burn", land: () => S.land.phase === "fall" ? "k-news" : "k-land", news: () => "k-more", school: () => "k-desk" };
  function go(screen, keep = false) {
    S.screen = screen; drone(false);
    if (screen === "weigh" && (S.weigh.phase === "go" || !S.courses || S.weigh.of !== S.courses)) { toWeigh(); S.weigh.of = S.courses; }
    if (screen === "rock" && (!S.voyage || S.rock.of !== S.voyage)) startRock();
    if (screen === "land" && (!S.voyage || S.land.of !== S.voyage)) startLand();
    screens(); frame(0);
    if (!keep) { focus(MAIN[screen]()); if (innerWidth <= 640) scrollTo(0, 0); }
  }
  const WORDS = { plot: () => plotWords[S.plot.phase](), weigh: () => weighWords[S.weigh.phase](), rock: () => rockWords[S.rock.phase](), land: () => landWords[S.land.phase](), news: newsWords, school: schoolWords };
  const DRAW = { plot: drawPlot, weigh: drawWeigh, rock: drawRock, land: drawLand, news: drawNews, school: () => {} };
  function frame(dt) { S.t += dt; const s = S.screen; DRAW[s](dt); if (S.screen === s) WORDS[s](); }

  /* ---------- what the keys do ---------- */
  function shift(d, months) {
    const x = new Date(S.date), id = current(); if (months) x.setUTCMonth(x.getUTCMonth() + d); else x.setUTCDate(x.getUTCDate() + d);
    S.date = clamp(x.getTime(), SKY.FIRST, SKY.LAST); forget(); S.id = id;
    Object.assign(S.plot, { phase: "hold", shown: id, t: 1 }); look(camera(id, 3)); beep(740, .03);
  }
  const step = (d) => choose(IDS[(IDS.indexOf(current()) + d + IDS.length) % IDS.length]);
  const flip = (k, id) => { S[k] = !S[k]; $(id).setAttribute("aria-pressed", S[k]); beep(600, .03); };
  const other = (d) => { const L = S.courses; return L[(L.indexOf(S.pick) + d + L.length) % L.length].key; };
  const DO = {
    plot: () => S.plot.phase === "done" ? go("weigh") : S.plot.phase === "draw" ? (S.plot.t = 9) : draw(), sweep, prev: () => step(-1), next: () => step(1), "day-": () => shift(-1), "day+": () => shift(1), "month-": () => shift(-1, true), "month+": () => shift(1, true),
    today: () => { S.date = today(); shift(0); }, names: () => flip("names", "k-names"),
    skip: scales, back: () => go("plot"), close: closeBest, take, go: engage,
    left1: () => steer(-1), right1: () => steer(1), left: () => steer(-.2), right: () => steer(.2), centre: () => steer(-S.rock.turn), flip: () => steer(-2 * S.rock.turn), burn, on: () => go("land"),
    clock: () => clock(!S.clock), again: () => { startRock(); focus("k-burn"); }, hint, help: () => { page(2); go("school"); },
    grid: () => flip("grid", "k-grid"), waves: () => flip("waves", "k-waves"), room: () => flip("room", "k-room"), trail: () => flip("trail", "k-trail"),
    "to-plot": () => go("plot"), "to-news": () => go("news"), west: () => move(-1, 0), east: () => move(1, 0), north: () => move(0, -1), south: () => move(0, 1), land: letGo,
    "again-drop": () => Object.assign(S.land, { t: 0, done: false }), lines: () => flip("lines", "k-lines"), spin: () => flip("spin", "k-turn"), tags: () => flip("tags", "k-tags"),
    more: () => { if (S.news) { S.news = null; sweep(); } go("plot"); }, "desk-home": () => page(0), "desk-next": () => page(S.lesson === null ? (S.page + 1) % 4 : S.page), "desk-wipe": wipe, "desk-ink": () => { S.ink = (S.ink + 1) % INKS.length; },
  };
  const act = (k) => { DO[k](); frame(0); tabs(); };

  for (const box of all(".tabs")) box.innerHTML = SCREENS.map((s) => `<button type="button" class="tab" data-go="${s}">${SHORT[s]}</button>`).join("");
  $("lessons").insertAdjacentHTML("beforeend", LESSONS.map(([n, a, b], i) => `<button type="button" data-lesson="${i}" aria-pressed="false" style="--a:${a};--b:${b}"><span>${n}</span></button>`).join(""));

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
    if (d.do) act(d.do); else if (d.go) go(d.go, b.getAttribute("role") === "tab"); else if (d.pick) { pickCourse(d.pick); frame(0); } else if (d.page) page(Number(d.page)); else if (d.lesson) { S.lesson = Number(d.lesson); desk(); }
    else if (b.id === "look") { S.look = S.look === "set" ? "studio" : "set"; document.body.classList.toggle("on-set", S.look === "set"); b.setAttribute("aria-pressed", S.look === "set"); frame(0); }
    else if (b.id === "sound") { S.sound = !S.sound; b.setAttribute("aria-pressed", S.sound); if (S.sound) { audio ??= new AudioContext(); audio.resume(); beep(880, .06); } drone(S.screen === "rock" && S.rock.phase === "aim"); }
  });

  const compare = (d) => { if (S.weigh.phase === "scales") pickCourse(other(d)); };
  const ARROWS = {
    plot: { ArrowLeft: () => step(-1), ArrowRight: () => step(1), ArrowUp: () => S.plot.phase === "done" ? draw(other(-1)) : shift(1, true), ArrowDown: () => S.plot.phase === "done" ? draw(other(1)) : shift(-1, true) },
    weigh: { ArrowLeft: () => compare(-1), ArrowRight: () => compare(1), ArrowUp: () => compare(-1), ArrowDown: () => compare(1) },
    rock: { ArrowLeft: () => steer(-.2), ArrowRight: () => steer(.2), ArrowDown: () => steer(-1), ArrowUp: () => steer(1) },
    land: { ArrowLeft: () => move(-1, 0), ArrowRight: () => move(1, 0), ArrowUp: () => move(0, -1), ArrowDown: () => move(0, 1) },
    school: { ArrowLeft: () => page((S.page + 3) % 4), ArrowRight: () => page((S.page + 1) % 4) },
  };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const f = /^F([1-6])$/.exec(e.key), inBar = e.target.closest?.(".site-bar"), k = e.key;
    if (f) { e.preventDefault(); return go(SCREENS[f[1] - 1]); }
    if (inBar) {
      if (e.target.closest("[role=tab]") && /^Arrow(Left|Right)$/.test(k)) { e.preventDefault(); const s = SCREENS[(SCREENS.indexOf(S.screen) + (k === "ArrowRight" ? 1 : 5)) % 6]; go(s, true); $("tab-" + s).focus(); }
      return;
    }
    if (k === "Enter" || k === " ") {   /* a focused control answers by itself; anywhere else it is the main one */
      if (!e.target.closest?.("button, a")) { e.preventDefault(); $(MAIN[S.screen]()).click(); }
      return;
    }
    const scalesOpen = S.screen === "weigh" && S.weigh.phase === "scales";
    const job = ARROWS[S.screen]?.[k] ?? (S.screen === "plot" && /^[1-7]$/.test(k) ? () => choose(IDS[k - 1]) : S.screen === "school" && /^[1-4]$/.test(k) ? () => page(k - 1) : scalesOpen && /^[abc]$/i.test(k) ? () => pickCourse(k.toUpperCase()) : scalesOpen && k === "Escape" ? closeBest : S.screen === "rock" && /^c$/i.test(k) ? DO.clock : null);
    if (job) { e.preventDefault(); job(); frame(0); tabs(); }
  });

  /* ---------- pointer: a planet on the plot, the bow on the scope, a place on the ground, ink on the desk ---------- */
  $("plot-sky").addEventListener("click", (e) => {
    const c = e.currentTarget, b = c.getBoundingClientRect(), cam = camNow(.5), near = IDS.map((id) => { const [x, y] = PAINT.project(cam, c.clientWidth, c.clientHeight, where(id, S.date)); return { id, d: Math.hypot(x - (e.clientX - b.x), y - (e.clientY - b.y)) }; }).sort((p, q) => p.d - q.d)[0];
    if (near.d < 28) { choose(near.id); frame(0); }
  });
  const drag = (el, f) => { el.addEventListener("pointerdown", (e) => { el.setPointerCapture(e.pointerId); f(e, el.getBoundingClientRect()); frame(0); }); el.addEventListener("pointermove", (e) => { if (e.buttons) { f(e, el.getBoundingClientRect()); frame(0); } }); };
  drag($("scope-box"), (e, b) => steer(Math.round(((e.clientX - b.x) / b.width * 2 - 1) * 40) / 5 - S.rock.turn));
  drag($("relief"), (e, b) => { const l = S.land; if (l.phase !== "site") return; const p = PAINT.cell(b.width, b.height, l.ground, e.clientX - b.x, e.clientY - b.y, VOYAGE.COLS, VOYAGE.ROWS); if (p.i !== l.i || p.j !== l.j) move(p.i - l.i, p.j - l.j); });
  const nib = (e) => { const b = $("ink").getBoundingClientRect(); return [(e.clientX - b.x) * 2, (e.clientY - b.y) * 2]; };
  $("lesson").addEventListener("pointerdown", (e) => { const c = $("ink"), b = c.getBoundingClientRect(), w = Math.round(b.width * 2), h = Math.round(b.height * 2); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } stroke = nib(e); });
  $("lesson").addEventListener("pointermove", (e) => { if (!stroke || !e.buttons) { stroke = null; return; } const g = $("ink").getContext("2d"), p = nib(e); g.strokeStyle = INKS[S.ink]; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(...stroke); g.lineTo(...p); g.stroke(); stroke = p; });

  /* ---------- the clock ---------- */
  let last = null, held = false;
  function tick(now) { const dt = last === null ? 0 : Math.min(.1, (now - last) / 1000); last = now; if (!held && !document.hidden) frame(dt); requestAnimationFrame(tick); }
  calm.addEventListener("change", () => { if (calm.matches && S.plot.phase === "sweep") sweep(); });
  /* the three faces, before the screen that first uses them */
  for (const f of ['400 16px "Estima"', '700 16px "Estima"', '400 16px "Estima Plain"']) document.fonts?.load(f).then(() => frame(0), () => {});   // without them the page shows a common sans serif
  sweep(); screens(); desk(); frame(0); focus("k-plot"); requestAnimationFrame(tick);

  /* for tests and captures; nothing in the page needs it */
  window.ESTIMA = { S, go, act, choose, draw, scales, steer, move, camera, hold(v = true) { held = v; }, advance(s, n = 1 / 60) { held = true; for (let t = 0; t < s - 1e-9; t += n) frame(n); } };
})();
