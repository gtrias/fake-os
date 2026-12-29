"use strict";
/* VOLVELLE: the page. What is set and what happens is in words.js, how it looks in signs.js, places.js and window.js. */
const VOLVELLE = (() => {
  const $ = (id) => document.getElementById(id), W = WORDS, S = SIGNS, TAU = Math.PI * 2, mix = S.mix, g = W.fresh(), PARTS = ["place", "hour", "rings", "first", "second", "knot", "go"], el = Object.fromEntries(PARTS.map((id) => [id, $(id)]));
  const still = matchMedia("(prefers-reduced-motion: reduce)"), LEAVE = .9, WAY = 2.8, PAINT = 2.6;
  let view = "drawing", phase = "set", since = 0, now = 0, ghost = "hill", heldClock = false, drag = null, choices = null;

  /* ---- what is seen, on its way to what is set ---- */
  const it = Object.fromEntries(W.THINGS.map((k) => [k, { kind: k, x: 647, y: 417, rx: 100, ry: 100, c: 0, fade: 0 }])), v = { hour: 0, rings: 0, spin: 0, go: 0, knot: 1, touch: 0, flat: .72, first: { kind: "house", fade: 1 }, second: { kind: "water", fade: 1 }, order: [], found: 0, trips: 0, way: 0, here: 0, glints: [] };
  const target = () => { const l = S.layout(g.set); return { [g.set.a]: l.a, [g.set.b]: l.b }; };
  function ease(dt) {
    const k = still.matches ? 1 : 1 - Math.exp(-dt * 9), T = target(); let far = 0; const to = (o, p, x, scale = 1) => { const d = x - o[p]; if (Math.abs(d) < .004 * scale) o[p] = x; else { o[p] += d * k; far = 1; } };
    for (const kind of W.THINGS) { const i = it[kind], t = T[kind]; if (!t) { to(i, "fade", 0); continue; } if (i.fade < .01) Object.assign(i, t, { fade: .02 }); to(i, "fade", 1); for (const p of ["rx", "ry"]) to(i, p, t[p], 100); to(i, "c", t.c); if (drag?.kind !== kind) for (const p of ["x", "y"]) to(i, p, t[p], 100); }
    let h = (g.set.hour - 4) * TAU / 8 - v.hour; h -= Math.round(h / TAU) * TAU; if (Math.abs(h) < .003) v.hour = (g.set.hour - 4) * TAU / 8; else { v.hour += h * k; far = 1; }
    to(v, "rings", g.set.rings); to(v, "knot", g.set.rel === "in" ? 1 : 0); to(v, "touch", g.set.rel === "by" && !drag ? 1 : 0); for (const [p, w] of [["first", "a"], ["second", "b"]]) { if (v[p].kind !== g.set[w]) v[p] = { kind: g.set[w], fade: 0 }; to(v[p], "fade", 1); }
    v.order = W.THINGS.map((x) => it[x]).filter((i) => i.fade > .01).sort((p, q) => q.c - p.c || (q.kind === g.set.b) - (p.kind === g.set.b)); v.found = g.found.length; v.trips = g.trips; v.ghost = ghost; return far;
  }

  /* ---- time. The page has one clock; a test can hold it and move it by hand ---- */
  const quick = { sharp: 1, slow: false }; let raf = 0, last = 0, stale = true, idle = 0, timer = 0;
  function advance(dt) {
    now += dt; since += dt; let moving = ease(dt); v.flat = still.matches ? .72 : .84 - .12 * Math.cos(now * .16);
    if (phase === "leave") { v.go = Math.min(1, since / LEAVE); v.spin = .5 * v.go ** 2; moving = 1; if (since >= LEAVE) { phase = "way"; since = 0; v.way = .001; show("window"); } }
    else { if (v.go) { v.go = 0; v.spin = 0; moving = 1; } if (phase === "way") { v.way = Math.min(.999, since / WAY); moving = 1; if (since >= WAY && WINDOW.nebula(heldClock ? 1e9 : 8)) land(); } else if (phase === "there" && WINDOW.busy) { const q = WINDOW.paint(still.matches || since > PAINT * 3 ? 1 : (since / PAINT) ** 1.25, heldClock ? 1e9 : 14); v.here = Math.max(v.here, still.matches ? (q === 1 ? 1 : 0) : Math.min(1, since / PAINT * 1.6)); moving = 1; if (!WINDOW.busy) v.here = 1; } else if (phase === "there" && v.here < 1) { v.here = 1; moving = 1; } }
    return moving;
  }
  function frame(t) {
    raf = 0; const gap = Math.min(100, t - last || 16); last = t; let more = 0; if (!heldClock) more = advance(gap / 1000); if (!more && idle > performance.now() && !still.matches) glint();
    if (more || stale) { const t0 = performance.now(); draw(); const took = performance.now() - t0; if (took > 400 || quick.slow && took > 60) quick.sharp = Math.max(.4, quick.sharp * .6); else if (took < 12 && quick.sharp < Math.min(2, devicePixelRatio)) { quick.sharp = Math.min(2, devicePixelRatio, quick.sharp + .1); stale = true; } quick.slow = took > 60; }
    if (more && !heldClock) wake(); else rest();
  }
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  /* At rest the drawing turns slowly, ten times a second, for a while after the last touch; then nothing is drawn. */
  function rest() { clearTimeout(timer); if (heldClock || still.matches || quick.slow || document.hidden || performance.now() > idle) return; timer = setTimeout(() => { stale = true; wake(); }, 100); }
  const touch = () => { idle = performance.now() + 40e3; stale = true; wake(); };
  function glint() { if (view !== "window" || v.here < 1 || !g.at) { v.glints = []; return; } const d = g.at, wet = /water/.test(W.place(d)), dark = W.dark(d.hour); v.glints = !wet && !dark ? [] : [...Array(16)].map((_, i) => { const a = Math.sin(now * (1.1 + i * .13) + i * 2.4), r = S.dice(i + 5); return [120 + r() * 1040, d.rel === "in" && d.b === "water" ? 90 + r() * 300 : wet ? 480 + r() * 150 : 90 + r() * 150, dark ? "#dfe8ff" : "#fffbe8", Math.max(0, a) * .5]; }); }

  /* ---- drawing ---- */
  let blue = null; const metal = {};
  function draw() {
    stale = false; const box = $(view), glass = box.querySelector(".glass"), canvas = glass.querySelector("canvas"), w = glass.clientWidth, h = glass.clientHeight; if (!w) return; const units = view === "drawing" ? 1000 : 1280, k = quick.sharp, cw = Math.round(w * k), ch = Math.round(h * k); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const ctx = canvas.getContext("2d"); ctx.setTransform(cw / units, 0, 0, ch / (view === "drawing" ? 800 : 720), 0, 0);
    if (view === "drawing") { blue ??= S.glow(WINDOW.make); ctx.imageSmoothingQuality = "high"; ctx.drawImage(blue, 0, 0, 1000, 800); S.screen(ctx, v, still.matches ? 0 : now); } else WINDOW.screen(ctx, v);
    const m = box.querySelector(".metal"), key = box.clientWidth + "x" + devicePixelRatio; if (metal[view] !== key) { metal[view] = key; const r = Math.min(2, devicePixelRatio); m.width = box.clientWidth * r; m.height = box.clientHeight * r; const c = m.getContext("2d"), s = w * r / units; c.setTransform(s, 0, 0, s, glass.offsetLeft * r, glass.offsetTop * r); view === "drawing" ? WINDOW.aluminium(c) : WINDOW.grey(c); }
  }
  function chalk(canvas, d, thick) { const c = canvas.getContext("2d"); c.clearRect(0, 0, canvas.width, canvas.height); S.slate(c, d, canvas.width, canvas.height, thick); }

  /* ---- words ---- */
  function show(name) {
    if (view !== name) { view = name; for (const n of ["drawing", "window"]) { $(n).hidden = n !== name; $("tab-" + n).setAttribute("aria-selected", n === name); } document.querySelector("main").classList.toggle("out", name === "window"); if (document.activeElement === document.body || document.activeElement?.closest("[hidden]")) $("act").focus({ preventScroll: true }); }
    write(); touch();
  }
  let said = "";
  function write(text) {
    if (text !== undefined) said = text; const step = W.STEPS[g.step], b = phase === "there" && view === "window" ? W.beat(g) : null, act = $("act");
    $("goal").textContent = step.goal; if ($("say").textContent !== said) $("say").textContent = said; $("read").textContent = view === "drawing" ? W.read(g, g.set) : g.at && phase === "there" ? W.read(g, g.at) : "";
    const slate = !b && step.slate && (g.step || W.place(g.set) !== W.place(step.want) || g.trips) ? step.slate : null, fig = $("slate"); if (fig.hidden === !!slate || fig.dataset.step !== String(g.step)) { fig.hidden = !slate; fig.dataset.step = g.step; if (slate) { const c = fig.querySelector("canvas"); chalk(c, slate, 9); c.setAttribute("aria-label", (g.step ? "On the slate: " : "The drawing that was here: ") + W.describe(slate)); } }
    /* an answer to choose, or one thing to do */
    const wanted = b?.pick ?? null; if (wanted !== choices) { const box = $("pick"), inside = box.contains(document.activeElement) || document.activeElement === act; choices = wanted; act.hidden = !!wanted; if (!wanted && inside) act.focus({ preventScroll: true }); box.replaceChildren(...(wanted ?? []).map((p, n) => { const e = document.createElement("button"); e.type = "button"; if (p.draw) { const c = Object.assign(document.createElement("canvas"), { width: 312, height: 240 }); chalk(c, p.draw, 15); e.append(c); e.setAttribute("aria-label", "Draw her " + W.describe(p.draw)); } else e.textContent = p.label; e.addEventListener("click", () => onward(n)); return e; })); box.hidden = !wanted; if (wanted && inside) box.firstChild.focus({ preventScroll: true }); }
    const label = view === "drawing" ? "Go" : phase === "leave" || phase === "way" ? "Arrive now" : b ? b.then ?? "" : "Back to the drawing"; if (act.dataset.label !== label) { act.dataset.label = label; act.textContent = label; if (label === "Go") act.insertAdjacentHTML("beforeend", " <kbd>G</kbd>"); }
    const d = g.set, known = (w) => g.known.has(w); const name = (x) => W.SIGN[x] + (known(x) ? `, ${x}` : ""); const labels = { first: `First sign: ${name(d.a)}`, second: `Second sign: ${name(d.b)}`, knot: `Knot: ${d.rel === "in" ? "the first inside the second" : "the two circles touch"}`, hour: `Day: the bead is ${W.BEAD[d.hour]}${known("hour") ? ", " + W.HOURS[d.hour] : ""}`, rings: `Oval: ${["no rings", "one ring", "two rings", "three rings"][d.rings]}${known("ring") && d.rings ? ", " + W.AGO[d.rings] : ""}`, place: `Large circle: ${W.SIGN[d.a]} ${d.rel === "in" ? "inside" : "touching"} ${W.SIGN[d.b]}. Press to change which one is ${d.rel === "in" ? "inside" : "first"}` };
    for (const [id, l] of Object.entries(labels)) if (el[id].ariaLabel !== l) { el[id].ariaLabel = l; el[id].title = l; } $("window").querySelector(".glass canvas").setAttribute("aria-label", phase === "there" && g.at ? "Outside: " + W.OTHER[W.place(g.at)] : "A cloud of light between two rows of nine red dots: the machine is between places");
    const words = [...W.THINGS, "in", "by", "hour", "ring"].filter((w) => g.known.has(w)), list = $("known"); if (list.children.length !== words.length) list.replaceChildren(...words.map((w) => { const li = document.createElement("li"), c = Object.assign(document.createElement("canvas"), { width: 60, height: 60 }); glyph(c, w); li.append(c, { in: "inside", by: "beside", hour: "hour", ring: "50 years" }[w] ?? w); return li; }));
  }
  function glyph(c, w) {
    const ink = new S.Ink(), x = c.getContext("2d"); if (W.THINGS.includes(w)) S.sign(ink, w, 30, 30, 24, 24, 0, 3); else if (w === "in") { ink.oval(3, 1, 30, 30, 25); ink.oval(3, 1, 25, 24, 10); } else if (w === "by") { ink.oval(3, 1, 20, 21, 14); ink.oval(3, 1, 40, 40, 14); } else if (w === "ring") { ink.oval(3.4, 1, 30, 30, 25, 18); const p = new Path2D(); p.ellipse(30, 30, 12, 8, 0, 0, TAU); ink.fill(1, p); } else { ink.oval(2.5, 1, 30, 32, 26, 12); ink.line(2, .8, [2, 32], [58, 32]); const p = new Path2D(); p.arc(48, 24, 7, 0, TAU); ink.fill(1, p); }
    ink.draw(x, { halo: null, solid: "#d6ecff" });
  }

  /* ---- what the visitor does ---- */
  const wrongs = () => { for (const p of PARTS) el[p].classList.remove("here"); };
  function change(part, by = 1) {
    if (phase === "leave" || phase === "way") return; if (view !== "drawing") show("drawing"); wrongs(); const d = g.set;
    if (part === "hour") W.set.hour(d, by); else if (part === "rings") W.set.rings(d, by); else if (part === "first") W.set.thing(d, "a", by); else if (part === "second") W.set.thing(d, "b", by); else if (part === "knot") W.set.knot(d); else if (part === "place") W.set.swap(d);
    chime(part); write(); touch();
  }
  function go() {
    if (phase === "leave" || phase === "way") return skip(); if (view !== "drawing") show("drawing"); wrongs(); chime("go"); since = 0; v.here = 0; g.beat = -1; WINDOW.nebula(6);
    if (still.matches) { phase = "way"; v.way = 0; land(); return; } phase = "leave"; write("The circles lock, and the picture begins to turn."); $("act").focus({ preventScroll: true }); touch(); label("Arrive now");
  }
  const label = (l) => { const a = $("act"); a.dataset.label = l; a.textContent = l; };
  function skip() { WINDOW.nebula(); if (phase === "leave" || phase === "way") land(); }
  function props(d) { const t = W.there(g, d); return { slate: g.step === 0, maud: t && (g.step === 1 || g.step === 3), young: t && g.step === 2, planted: g.step === 4 || g.step === 3 && g.beat === 2 }; }
  function land() { ghost = g.set.b; v.go = v.spin = v.way = 0; v.here = 0; const had = phase; phase = "there"; since = 0; const s = props(g.set), text = W.arrive(g); WINDOW.plan(g.at, s); if (view !== "window") show("window"); write(text); if (had) chime("land"); touch(); }
  function onward(n = 0) {
    const was = g.beat, text = W.next(g, n); chime("word"); if (text === null) { phase = "set"; g.set = { ...g.set }; write(W.STEPS[g.step].ask); show("drawing"); if (g.step === 4) v.here = 0; return; }
    if (g.step === 3 && was === 1) { WINDOW.plan(g.at, props(g.at), { over: true }); since = 0; } write(text); touch();
  }
  function act() {
    if (view === "drawing" || phase === "leave" || phase === "way") return go(); const b = phase === "there" && W.beat(g); if (b) return b.pick ? undefined : onward(); write(W.STEPS[g.step].ask); show("drawing");
  }
  function hint() {
    if (phase === "leave" || phase === "way") return; if (view === "window" && phase === "there" && W.beat(g)) { write(W.beat(g).pick?.[0].draw ? W.beat(g).say + " (Which drawing leads to the bench where you met Maud?)" : W.beat(g).say); return; }
    const h = W.hint(g); if (view !== "drawing") show("drawing"); wrongs(); void el[h.part].offsetWidth; el[h.part].classList.add("here"); write(h.say); touch();
  }

  /* pressing and dragging the circles */
  const at = (e) => { const r = $("drawing").querySelector(".glass").getBoundingClientRect(); return [(e.clientX - r.x) / r.width * 1000, (e.clientY - r.y) / r.height * 800]; };
  for (const id of PARTS) { const [x, y, r] = S.C[id === "place" ? "big" : id], e = el[id]; e.style.setProperty("--x", x); e.style.setProperty("--y", y); e.style.setProperty("--r", r); }
  for (const id of ["rings", "first", "second", "knot"]) el[id].addEventListener("click", () => change(id)); el.go.addEventListener("click", go);
  /* the bead goes where the finger is; a press in the middle, or a key, turns it by one */
  let turned = false; const point = (e) => { const [x, y] = at(e), dx = x - S.C.hour[0], dy = y - S.C.hour[1]; if (Math.hypot(dx, dy) < 40) return false; const h = ((Math.round(Math.atan2(dx, -dy) / TAU * 8) + 4) % 8 + 8) % 8; if (h !== g.set.hour) change("hour", h - g.set.hour); return true; };
  el.hour.addEventListener("pointerdown", (e) => { if (e.button) return; turned = false; try { el.hour.setPointerCapture(e.pointerId); } catch { /* the finger is already up */ } el.hour.dataset.on = 1; });
  el.hour.addEventListener("pointermove", (e) => { if (el.hour.dataset.on && (turned || Math.hypot(e.movementX, e.movementY) > 0)) turned = point(e) || turned; });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) el.hour.addEventListener(n, () => { delete el.hour.dataset.on; });
  el.hour.addEventListener("click", (e) => { if (turned) { turned = false; return; } if (!e.detail || !point(e)) change("hour"); });
  /* the two circles: one can be drawn into the other, or out of it */
  let moved = false; const inside = ([x, y], i, k = 1) => ((x - i.x) / i.rx) ** 2 + ((y - i.y) / i.ry) ** 2 < k;
  el.place.addEventListener("pointerdown", (e) => { if (e.button || phase === "leave") return; moved = false; const p = at(e), hit = [...v.order].reverse().find((i) => inside(p, i)); if (!hit) return; drag = { kind: hit.kind, dx: hit.x - p[0], dy: hit.y - p[1], from: p }; el.place.classList.add("held"); try { el.place.setPointerCapture(e.pointerId); } catch { /* the finger is already up */ } });
  el.place.addEventListener("pointermove", (e) => {
    if (!drag) return; const p = at(e); if (!moved && Math.hypot(p[0] - drag.from[0], p[1] - drag.from[1]) < 14) return; moved = true; const i = it[drag.kind], d = g.set, other = d.a === drag.kind ? d.b : d.a, o = it[other]; i.x = p[0] + drag.dx; i.y = p[1] + drag.dy; const big = d.rel === "in" && d.b === drag.kind, rel = (big ? Math.hypot(i.x - o.x, i.y - o.y) < 200 : inside([i.x, i.y], o, d.rel === "in" ? 1.1 : .55)) ? "in" : "by";
    if (rel !== d.rel) { wrongs(); if (rel === "in" && d.a !== drag.kind) W.set.swap(d); d.rel = rel; chime("knot"); write(); } touch();
  });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) el.place.addEventListener(n, () => { if (drag) { drag = null; el.place.classList.remove("held"); touch(); } });
  el.place.addEventListener("click", () => { if (moved) { moved = false; return; } change("place"); });
  $("act").addEventListener("click", act); $("hint").addEventListener("click", hint); for (const n of ["drawing", "window"]) $("tab-" + n).addEventListener("click", () => tab(n));
  function tab(n) { if (phase === "leave" || phase === "way") skip(); if (n === "window" && phase !== "there") { write("Nothing outside yet. The machine is between places."); } else if (n === "drawing" && phase === "there" && !W.beat(g)) write(W.STEPS[g.step].ask); else if (n === "window" && W.beat(g)) write(W.beat(g).say); show(n); }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; const k = e.key, on = document.activeElement, by = e.shiftKey ? -1 : 1, digit = /^Digit([1-6])$/.exec(e.code)?.[1] ?? (/^[1-6]$/.test(k) ? k : null);
    if (k === "F1" || k === "F2") { e.preventDefault(); if (!e.repeat) tab(k === "F1" ? "drawing" : "window"); return; } if (e.repeat && (k === "Enter" || k === " ")) { e.preventDefault(); return; }
    if (digit) { e.preventDefault(); change(["first", "second", "knot", "place", "hour", "rings"][digit - 1], by); return; } if (e.repeat) return; if (/^g$/i.test(k)) { e.preventDefault(); go(); return; } if (/^h$|^\?$/i.test(k)) { e.preventDefault(); hint(); return; }
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[k]; if (step && on?.classList.contains("part") && on.id !== "go") { e.preventDefault(); change(on.id, step); }
  });

  /* ---- sound: glass and breath, our own, off until it is asked for ---- */
  let audio = null, on = false; const tone = (f, t = 0, long = 1.2, loud = .05, type = "sine") => { const o = audio.createOscillator(), a = audio.createGain(), s = audio.currentTime + t; o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(loud, s + .02); a.gain.exponentialRampToValueAtTime(.0004, s + long); o.connect(a).connect(audio.destination); o.start(s); o.stop(s + long + .05); };
  function chime(part) {
    if (!on) return; const d = g.set, base = 220 * 2 ** ([0, 3, 7, 10][W.THINGS.indexOf(d.a)] / 12); if (part === "hour") tone(330 * 2 ** (d.hour / 8)); else if (part === "rings") for (let i = 0; i <= d.rings; i++) tone(196 / (1 + i * .5), i * .09, 1.6); else if (part === "word") tone(523, 0, .5, .025); else if (part === "land") [1, 1.5, 2].forEach((k, i) => tone(base * k, i * .12, 2.4)); else if (part === "go") [1, 1.25, 1.5, 2, 2.5].forEach((k, i) => tone(base * k, i * .16, 3, .03, "triangle")); else { tone(base * 2); tone(base * (d.rel === "in" ? 3 : 2.5), .07); }
  }
  $("sound").addEventListener("click", () => { on = !on; $("sound").setAttribute("aria-pressed", on); if (on) { audio ??= new AudioContext(); audio.resume(); tone(440); } });

  /* ---- begin ---- */
  addEventListener("resize", touch); document.addEventListener("visibilitychange", touch); still.addEventListener("change", touch); for (const n of ["pointerdown", "pointermove"]) addEventListener(n, () => { idle = performance.now() + 40e3; if (!raf && !quick.slow && !heldClock) rest(); }, { passive: true });
  ease(1e3); v.order.forEach((i) => { i.fade = 1; }); write(W.STEPS[0].ask); if (document.activeElement === document.body || !document.activeElement) $("act").focus({ preventScroll: true }); touch();
  const bake = () => { if (!WINDOW.nebula(6)) setTimeout(bake, 30); else if (view === "window") touch(); }; setTimeout(bake, 300);

  return { g, v, it, words: W, change, go, hint, onward, act, skip, show, get view() { return view; }, get phase() { return phase; }, get busy() { return WINDOW.busy; }, hold() { heldClock = true; cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); }, free() { heldClock = false; touch(); }, step(s, dt = .1) { for (let t = 0; t < s - 1e-9; t += dt) advance(Math.min(dt, s - t)); draw(); }, set(d) { Object.assign(g.set, d); write(); touch(); } };
})();
