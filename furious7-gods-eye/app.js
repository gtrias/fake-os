/* SKYGLASS — the page: clock, keys, pointer, sound, and what is drawn when. Nothing is stored and nothing is sent. */
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), { Case, PEOPLE, MARKS, ORDER, STOPS } = STORY, { ease } = SCREENS;
  const canvas = $("screen"), calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 820px)");
  const SEARCH = 5.6, FOUND = 1.9;                                       // seconds of a search, and when the circle comes. No clip was allowed, so these times are ours
  let c = new Case();
  const studio = new STUDIO.Studio(() => { S.dirty = true; wake(); }), view = new SCREENS.Screens(canvas, studio);
  const S = { screen: "match", t: 99, held: false, dirty: true, sharp: .5, most: 1, cap: 1, until: 3, now: 0, last: 0, waits: 0, slow: 0, quick: 0, wipe: 1, yaw: 27, goal: 27, swing: 0, way: 0, globe: 2, dark: 0, pair: 0, pct: 0, saw: 0, sound: false };

  /* ---- the picture for this moment ---- */
  function pose() {
    const t = S.t, asked = c.phase === "ask", p = c.person, u = asked ? 2 : t < FOUND ? 0 : t < 2.5 ? (t - FOUND) / .6 : t < 3.9 ? 1 : 1 + Math.min(1, (t - 3.9) / .6), name = asked ? 11 : p?.name.length ?? 0;
    return { u, pct: asked ? 0 : t < FOUND ? 18 * ease(t / FOUND) : t < 4 ? 18 : S.pct, saw: asked ? 0 : t < 4 ? 55 * ease(t / 1.4) : S.saw, typed: asked ? 99 : t < 2.7 ? 0 : t < 4.2 ? 1 : 1 + (t - 4.2) * 26, head: asked ? "ONE PHOTOGRAPH" : "FACE MATCHING".slice(0, t < .5 ? Math.round(t * 26) : 13) || " ",
      spin: calm.matches ? 0 : (Math.min(t, 4.5) - 3.2) * .35, pair: S.pair, tick: calm.matches ? 0 : Math.floor(S.now * 6), wipe: calm.matches ? 1 : S.wipe, yaw: S.yaw, way: S.way, globe: S.globe, dark: S.dark, map: false };
  }
  const draw = () => { view.draw(S.screen, c, pose()); S.dirty = false; };

  /* ---- time ---- */
  const go = (a, b, k) => Math.abs(b - a) < .004 ? b : a + (b - a) * k;
  function step(dt) {
    S.now += dt; const p = c.person, k = calm.matches ? 1 : 1 - Math.exp(-dt * 9), was = S.t;
    if (S.t < SEARCH + 1) { if (calm.matches) S.t = S.t < .5 ? S.t + dt : 99; else if (!(S.t > FOUND - .3 && S.t < FOUND && p && !view.face(p, c))) S.t += dt; if (was < FOUND && S.t >= FOUND) tone("found"); if (was < 4 && S.t >= 4) tone("lock"); if (was < SEARCH && S.t >= SEARCH) { S.t = 99; update(); } S.dirty = true; }
    const set = (n, v, f = k) => { const q = go(S[n], v, f); if (q !== S[n]) { S[n] = q; S.dirty = true; } };
    if (p) { set("pct", c.confidence(p)); set("saw", c.seen(p)); }
    set("pair", c.mark && c.phase === "match" ? 1 : 0, calm.matches ? 1 : 1 - Math.exp(-dt * 12));
    if (S.wipe < 1) { S.wipe = Math.min(1, S.wipe + dt / .7); S.dirty = true; }
    if (S.screen === "head") { if (S.swing > 0 && !calm.matches) { S.swing -= dt; S.goal = 27 + 40 * Math.sin((8 - S.swing) * .8) * Math.min(1, S.swing); $("turn").value = S.goal; dials(); S.until = Math.max(S.until, S.now + .3); } set("yaw", S.goal); }
    if (S.screen === "trace" && S.way < c.step) { S.way = calm.matches ? c.step : Math.min(c.step, S.way + dt / 2.1); S.dirty = true; if (S.way === c.step) tone("ping"); }
    if (S.screen === "feed") { const off = c.phase === "done" && !c.left; if (off && S.dark < 1) { S.dark = calm.matches ? 1 : Math.min(1, S.dark + dt / 3.4); S.dirty = true; } else if (!calm.matches && S.now < S.until && S.dark < 1) { S.globe += dt * .09; S.dirty = true; } }
    if (!calm.matches && S.now < S.until && Math.floor(S.now * 6) !== Math.floor((S.now - dt) * 6)) S.dirty = true;
  }
  const moving = () => S.dirty || S.t < SEARCH + 1 || S.wipe < 1 || (!calm.matches && S.now < S.until) || (S.screen === "head" && S.yaw !== S.goal) || (S.screen === "trace" && S.way < c.step) || (S.screen === "feed" && c.phase === "done" && !c.left && S.dark < 1) || S.pair !== (c.mark && c.phase === "match" ? 1 : 0) || (c.person && (S.pct !== c.confidence(c.person) || S.saw !== c.seen(c.person)));
  let queued = 0;
  /* a picture that stays is drawn once more, finer; the next movement goes back to the scale that this machine can keep */
  let resting = false, rest = 0;
  function wake() { clearTimeout(rest); if (resting && !S.held) { resting = false; fit(); } if (!queued && !S.held && !document.hidden) queued = requestAnimationFrame(frame); }
  function frame(t) {
    queued = 0; if (S.held) return; const gap = S.last ? (t - S.last) / 1000 : 0, dt = Math.min(.1, gap || .016); S.last = t; step(dt);
    if (S.dirty) {
      const from = performance.now(); draw(); const spent = Math.max((performance.now() - from) / 1000, gap < 2 ? gap : 0);
      /* a weak machine gets a coarser picture at once; a quick one a finer picture, little by little */
      if (spent > .4) { fit(Math.max(.35, S.sharp * .5)); S.quick = S.slow = 0; } else if (spent > .07) { S.quick = 0; if (++S.slow > 5) { fit(Math.max(.35, S.sharp * .8)); S.slow = 0; } } else if (spent < .03) { S.slow = 0; if (++S.quick > 12 && S.sharp < S.most) { fit(Math.min(S.most, S.sharp * 1.25)); S.quick = 0; } }
    }
    if (moving()) wake(); else { S.last = 0; if (S.sharp < S.most && !studio.waiting) rest = setTimeout(() => { if (S.held || moving()) return; const keep = S.sharp, from = performance.now(); resting = true; fit(S.most); S.sharp = keep; draw(); if (performance.now() - from > 400) S.cap = Math.max(.4, S.cap * .7); }, 350); }
  }
  function fit(sharp = S.sharp) { S.sharp = sharp; view.narrow = narrow.matches; const w = canvas.clientWidth || 360; S.most = Math.min(2, Math.max(1, devicePixelRatio || 1)) * S.cap; view.size(w, Math.min(sharp, S.most)); S.dirty = true; }
  const alive = (s = 4) => { S.until = Math.max(S.until, S.now + s); wake(); };

  /* ---- what the visitor does ---- */
  function show(name) { if (S.screen !== name) { S.screen = name; S.wipe = 0; if (name === "head") { S.swing = 8; } } for (const n of ["match", "head", "trace", "feed"]) $("tab-" + n).setAttribute("aria-selected", n === name); alive(name === "feed" ? 14 : 5); update(); }
  const begin = (from) => { S.t = calm.matches ? 0 : from; S.pct = 18; S.pair = 0; S.saw = 55; alive(8); tone("search"); };
  const ACT = {
    search() { if (c.search()) { begin(0); show("match"); } }, skip() { S.t = 99; alive(3); }, match() { show("match"); }, yes() { if (c.yes()) { S.way = 0; show("trace"); } else tone("no"); }, no() { c.no(); tone("no"); }, next() { const was = c.phase; c.next(); if (c.phase !== was) S.wipe = 0; }, stop() { c.stop(); S.wipe = 0; }, tell() { c.tell(true); tone("ping"); show("feed"); }, quiet() { c.tell(false); show("feed"); },
    off() { c.power(true); tone("off"); show("feed"); }, on() { c.power(false); show("feed"); }, again() { c = new Case();  Object.assign(S, { t: 99, way: 0, dark: 0, pair: 0, pct: 0, saw: 0 }); show("match"); }, years() { $("years").focus(); }, lamp() { $("lamp").focus(); },
  };
  for (const m of ORDER) ACT["mark " + m] = () => mark(m);
  /* the two buttons: first the one that leads on */
  function choices() {
    const ph = c.phase, s = S.screen, p = c.person;
    if (s === "feed" && ph !== "power" && ph !== "done") return [["match", "Back to the match"], ["off", "Switch the machine off"]];
    if (ph === "done") return [["again", "Start again"]];
    if (s === "head" || (s === "trace" && c.finding)) return [["match", "Back to the match"]];
    if (ph === "power") return s === "feed" ? [["off", "Switch it off"], ["on", "Leave it on"], 1] : [["feed", "To the switch"]];
    if (ph === "trace" || ph === "tell") { if (s !== "trace") return [["follow", "Back to the trace"]]; return ph === "tell" ? [["tell", "Tell Nessa who is asking"], ["quiet", "Do not tell her"], 1] : [["next", c.step === STOPS.length ? "Look from above" : c.step ? "Let it go on" : "Let it follow her"], c.step < STOPS.length ? ["stop", "Stop it here"] : null]; }
    if (ph === "ask") return [["search", "Search with this photograph"]];
    if (S.t < SEARCH) return [["skip", "Skip"]];
    if (c.out.has(c.n)) return !c.moved.years ? [["years", "Set the years"], ["search", "Search again"]] : c.out.size > 1 && !c.moved.lamp ? [["lamp", "Set the light"], ["search", "Search again"]] : [["search", "Search again"]];
    if (c.differs()) return [["no", "Not her"], ["yes", "It is her"]];
    if (c.count() >= 3) return [["yes", "It is her"], ["no", "Not her"]];
    const m = nextMark(); if (m) return [["mark " + m, `Compare the ${MARKS[m].word.toLowerCase()}`], ["yes", "It is her"], 0, ["no", "Not her"]];
    return [["lamp", "Move the light"], ["no", "Not her"]];
  }
  ACT.follow = () => show("trace"); ACT.feed = () => show("feed");
  const nextMark = () => { const p = c.person, q = c.seenMarks[p?.id] ?? {}; return p && ORDER.find((m) => !(m in q) && c.visible(p, m)); };
  function act(name) { ACT[name]?.(); alive(); update(); }
  function mark(m) { if (c.phase !== "match") return; if (S.t < SEARCH) S.t = 99; if (S.screen !== "match") show("match"); if (c.mark === m) { c.mark = null; } else { const f = c.check(m); tone(!f?.seen ? "dim" : f.same ? "same" : "no"); } alive(); update(); }
  function pick(i) { if (!c.pick(i)) return; begin(2.0); if (S.screen !== "match") show("match"); update(); }

  /* ---- words and controls ---- */
  const cap = (s) => s[0] + s.slice(1).toLowerCase();
  function dials() { const l = +$("lamp").value; $("years-out").textContent = `${$("years").value} (age ${22 + +$("years").value})`; $("lamp-out").textContent = Math.abs(l) < 5 ? "from the front" : `${Math.abs(l)}° ${l < 0 ? "left" : "right"}`; const t = Math.round($("turn").value); $("turn-out").textContent = `${Math.abs(t)}° ${t < 0 ? "left" : "right"}`; }
  for (const m of ORDER) { const b = document.createElement("button"); b.type = "button"; b.id = "mark-" + m; b.append(document.createElement("i"), MARKS[m].word); b.onclick = () => mark(m); $("marks").append(b); }
  PEOPLE.forEach((p, i) => { const b = document.createElement("button"); b.type = "button"; b.id = "cam-" + (i + 1); const s = document.createElement("span"), n = document.createElement("b"); s.textContent = p.place[0] + p.place.slice(1).toLowerCase(); b.append(s, n); b.onclick = () => pick(i); $("cams").append(b); });
  function update() {
    const busy = c.phase === "match" && S.t < SEARCH, early = S.screen === "feed" && !["power", "done"].includes(c.phase), here = S.screen === "head";
    $("title").textContent = busy ? "Searching every camera" : early ? "Everything that looks" : here ? "A head from one photograph" : S.screen === "trace" && c.finding ? "Nobody to follow yet" : c.title;
    const text = busy ? "Port Ellery has nine million cameras. The machine wants an age, a lamp and a face." : early ? "Every dot is a camera, a telephone or a doorbell. You can switch the machine off at any moment, also now." : here ? "Turn it, add the years, move the light. The four marks are what age does not change. The machine gives them no points." : S.screen === "trace" && c.finding ? "Find Nessa first. Then the machine would follow her from here, street by street." : c.text; if ($("text").textContent !== text) $("text").textContent = text;
    const [a, b, even, d] = choices(), focus = document.activeElement; $("go").textContent = a[1]; $("go").dataset.act = a[0]; $("no").hidden = !b; if (b) { $("no").textContent = b[1]; $("no").dataset.act = b[0]; } document.body.classList.toggle("even", !!even);
    if (d && b) { $("no").textContent = d[1]; $("no").dataset.act = d[0]; }
    const match = S.screen === "match"; $("dials").hidden = !((match || here) && c.finding); $("set-turn").hidden = !here; $("cams").hidden = !(match && c.finding && c.phase === "match"); $("marks").hidden = !(match && c.phase === "match"); $("work").hidden = $("dials").hidden && $("cams").hidden && $("marks").hidden;
    $("set-years").classList.toggle("hint", a[0] === "years"); $("set-lamp").classList.toggle("hint", a[0] === "lamp"); $("years").value = c.years; $("lamp").value = c.lamp; dials();
    const known = c.person ? c.seenMarks[c.person.id] ?? {} : {}; for (const m of ORDER) { const e = $("mark-" + m); e.setAttribute("aria-pressed", c.mark === m); e.dataset.seen = m in known ? known[m] ? "same" : "other" : ""; e.setAttribute("aria-label", MARKS[m].word + (m in known ? known[m] ? ": the same" : ": different" : ": not compared")); }
    PEOPLE.forEach((p, i) => { const e = $("cam-" + (i + 1)), out = c.out.has(i); e.lastChild.textContent = c.confidence(p) + " %"; e.classList.toggle("out", out); e.setAttribute("aria-pressed", c.n === i); e.setAttribute("aria-label", `Camera ${i + 1}, ${cap(p.place)}: ${c.confidence(p)} percent${out ? ", ruled out" : ""}`); });
    canvas.setAttribute("aria-label", S.screen === "head" ? "A head made of points, with four marked places, and the three highest cameras" : S.screen === "trace" ? c.finding ? "The town from above, without a route" : c.phase === "trace" ? `The town from above. A red line has ${c.step} of ${STOPS.length} parts` : "A square from above: a van, an old woman beside it, and everything the machine wrote about her" : S.screen === "feed" ? S.dark ? "A globe of dots going dark" : "A globe of dots: all the cameras" : c.person ? `${c.person.name}, ${c.person.age}, in a red circle. Confidence ${c.confidence(c.person)} percent, ${c.seen(c.person)} percent of the face seen` : "A photograph of a young woman between pictures of street cameras");
    /* a control that goes away gives the focus to the next action */
    if (focus && focus !== document.body && !focus.checkVisibility()) $("go").focus({ preventScroll: true });
    S.dirty = true; wake();
  }

  $("go").onclick = () => act($("go").dataset.act); $("no").onclick = () => { act($("no").dataset.act); if (!$("no").checkVisibility()) $("go").focus({ preventScroll: true }); };
  for (const id of ["years", "lamp"]) $(id).oninput = () => { c.set(id === "years" ? "years" : "lamp", +$(id).value); alive(1.5); update(); };
  $("turn").oninput = () => { S.swing = 0; S.goal = +$("turn").value; dials(); alive(1); };
  for (const n of ["match", "head", "trace", "feed"]) $("tab-" + n).onclick = () => show(n);
  $("sound").onclick = () => { S.sound = !S.sound; $("sound").setAttribute("aria-pressed", S.sound); tone("ping"); };

  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; const on = document.activeElement, bar = on?.closest(".site-bar"), f = { F1: "match", F2: "head", F3: "trace", F4: "feed" }[e.key];
    if (f) { e.preventDefault(); show(f); return; } if (bar) return;
    if (e.key === "Enter" || e.key === " ") { if (e.repeat) { e.preventDefault(); return; } if (on?.tagName === "BUTTON" || (e.key === " " && on !== document.body)) return; e.preventDefault(); act($("go").dataset.act); $("go").focus({ preventScroll: true }); return; }
    if (e.key >= "1" && e.key <= "6" && c.phase === "match") pick(+e.key - 1); else if (/^m$/i.test(e.key) && c.phase === "match") { const m = nextMark() ?? ORDER[(ORDER.indexOf(c.mark) + 1) % 4]; if (c.mark !== m) mark(m); } else if (/^n$/i.test(e.key) && !$("no").hidden && c.phase === "match" && S.t >= SEARCH) act("no");
    else if (S.screen === "head" && on?.tagName !== "INPUT" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); S.swing = 0; S.goal = Math.max(-60, Math.min(60, S.goal + (e.key === "ArrowRight" ? 6 : -6))); $("turn").value = S.goal; dials(); alive(1); }
  });

  /* ---- pointer on the picture ---- */
  let grab = null; const place = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * view.W, (e.clientY - r.top) / r.height * view.H]; }, hit = ([x, y]) => view.hits.find(({ rect: [a, b, w, h] }) => x >= a && y >= b && x <= a + w && y <= b + h);
  canvas.onpointerdown = (e) => { const h = hit(place(e)); if (h?.turn) { grab = { x: e.clientX, from: S.goal }; S.swing = 0; canvas.setPointerCapture(e.pointerId); } };
  canvas.onpointermove = (e) => { if (grab) { S.goal = Math.max(-60, Math.min(60, grab.from + (e.clientX - grab.x) * .5)); $("turn").value = S.goal; dials(); alive(.5); return; } const h = hit(place(e)); canvas.className = h ? h.turn ? "turn" : "point" : ""; };
  canvas.onpointerup = canvas.onpointercancel = () => { grab = null; };
  canvas.onclick = (e) => { const h = hit(place(e)); if (!h) return; if (h.mark) mark(h.mark); else if (h.pick !== undefined) pick(h.pick); };

  /* ---- sound: made here, off until asked for ---- */
  let audio = null;
  function tone(name) {
    if (!S.sound) return; audio ??= new AudioContext(); const t0 = audio.currentTime + .01, beep = (at, f, len, v, type = "sine", to = f) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0 + at); o.frequency.exponentialRampToValueAtTime(to, t0 + at + len); g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v, t0 + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + len); o.connect(g).connect(audio.destination); o.start(t0 + at); o.stop(t0 + at + len + .02); };
    if (name === "search") for (let i = 0; i < 14; i++) beep(i * .12, 900 + 240 * ((i * 5) % 7), .05, .025, "triangle"); else if (name === "found") { beep(0, 220, .5, .06, "sawtooth", 330); } else if (name === "lock") { beep(0, 660, .12, .07, "triangle"); beep(.13, 990, .3, .07, "triangle"); } else if (name === "same") { beep(0, 740, .1, .06); beep(.09, 1110, .2, .06); } else if (name === "no") beep(0, 200, .25, .09, "triangle", 150); else if (name === "dim") beep(0, 300, .2, .05, "sine", 290); else if (name === "ping") beep(0, 880, .5, .05); else if (name === "off") beep(0, 420, 2.6, .09, "triangle", 40);
  }

  window.SKYGLASS = { get case() { return c; }, S, view, studio, show, act, pick, mark, step, draw, update, pose, fit, alive, hold(on = true) { S.held = on; if (!on) { S.last = 0; wake(); } }, get busy() { return studio.waiting; } };
  new ResizeObserver(() => { const n = narrow.matches; fit(); if (n !== view.narrow) view.narrow = n; wake(); }).observe(canvas); narrow.addEventListener("change", () => { fit(); wake(); }); document.addEventListener("visibilitychange", () => { S.last = 0; wake(); });
  /* before pictures arrive there is already something to press */
  fit(); update(); $("go").focus({ preventScroll: true });
})();
