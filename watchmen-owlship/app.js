"use strict";
/* NIGHTJAR — the visitor's hands, the views, the clock and the pictures. The flight is in flight.js, the words are in story.js. */
window.NIGHTJAR = (() => {
  const $ = (id) => document.getElementById(id), F = FLIGHT, VIEWS = ["wheel", "window", "chart", "loupe", "dials", "fans", "tools"], still = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(pointer: coarse)");
  let S = F.fresh(1 + Math.floor(Math.random() * 5)), view = "wheel", paused = false, frozen = false, nights = 0, idle = 0, dawn = 0, mix = 0, flashes = {}, news = "", box = {}, cam = null;
  const look = { yaw: S.hdg, pitch: -19, roll: 0, zoom: 1, high: 1.5 }, side = { spin: 0, zoom: 1, to: 1, grey: false, scale: 2, near: 2, age: 9, turn: 0, knob: 0 }, down = new Set(), nudge = {}, drag = { on: null, turn: 0, push: 0, lamp: null };
  const glass = $("glass"), pens = { screen: PEN.make($("screen")), tube: PEN.make($("tube")), lines: PEN.make($("lines")) }, size = { k: .35, top: 1, n: 0, good: 0, bad: 0, slow: 0, fixed: false };
  let engine = null, soft = null;

  /* ---- the window: WebGL, or thin lines ---- */
  const plain = () => { if (soft) return; soft = Object.assign(document.createElement("canvas"), { id: "plain" }); glass.after(soft); glass.hidden = true; engine = NIGHT.plain(soft); if (box.W) lay(); };
  try { engine = NIGHT.make(glass); } catch (e) { console.warn(e.message); } if (!engine) plain();
  glass.addEventListener("webglcontextlost", (e) => { e.preventDefault(); plain(); wake(); });
  /* The picture begins small and grows while it is quick. One of more than 400 ms makes it smaller at once. */
  const judge = (ms) => {
    if (size.fixed || soft) return; const less = (f) => { if (size.k <= .25) { if (ms > 160 && ++size.slow > 2) plain(); size.bad = 0; return; } size.top = Math.max(.25, size.k * .9); size.k = Math.max(.25, size.k * f); size.good = size.bad = 0; };
    if (ms > 400) less(.5); else if (ms > 48) { size.good = 0; if (++size.bad > 2) less(.8); } else { size.bad = 0; if (ms < 20 && ++size.good > 2) { size.k = Math.min(size.top, size.k * 1.3); size.good = 0; } }
  };

  /* ---- places ---- */
  const dpr = () => Math.min(2, devicePixelRatio || 1), narrow = () => innerWidth < 760;
  const fit = (c, w, h, k) => { const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } };
  function lay() {
    const ship = $("ship"), W = ship.clientWidth, small = narrow(), put = (o) => { for (const k in o) ship.style.setProperty(`--${k}`, `${Math.round(o[k])}px`); }; let H = ship.clientHeight, sw, win, under, mw;
    if (small) { sw = W - 52; const sh = sw * WHEEL.H / WHEEL.W; under = sh * .09 + 3; mw = W - 8; win = Math.max(104, Math.min(210, innerHeight - 580)); H = Math.max(win + sh * 1.05 + under, view === "wheel" ? 0 : mw / 1.441 + 40); put({ stage: H }); if (view !== "wheel") win = H; else win = H - under - sh * 1.05; }
    else { sw = Math.min(W * (W < 1180 ? .47 : .52), H * .56 * 1.777); under = sw * .562 * .1 + 8; win = H - under - sw / 1.777 * 1.06; mw = Math.min((H - 60) * 1.441, W - 2 * Math.max(210, W * .185) - 60); if (view !== "wheel") win = H; put({ side: Math.min(330, view === "wheel" ? (W - sw * 1.2) / 2 - (W < 1180 ? 14 : 34) : (W - mw) / 2 - (W < 1180 ? 16 : 34)) }); }
    const sh = sw * WHEEL.H / WHEEL.W, mh = (mw - 24) / 1.441 + 24; put({ win, under, sw, sh, mw, mh }); box = { W, H, win, sw, sh, mw: mw - (small ? 10 : 24), mh: mh - (small ? 10 : 24), small };
    fit(pens.screen.g.canvas, sw, sh, dpr()); fit(pens.tube.g.canvas, box.mw, box.mh, dpr()); fit(pens.lines.g.canvas, W, win, dpr()); wake();
  }
  const camera = (dt) => {
    let yaw = S.hdg + S.wheel * 5, pitch = -21 + S.nose * .5; let zoom = 1, high = 1.5; const q = dawn * dawn * (3 - 2 * dawn), eye = [S.x + (TOWN.HILL.x - 36 - S.x) * q, S.y + (TOWN.HILL.y + 28 - S.y) * q, S.alt + (30 - S.alt) * q], on = S.on || S.job?.id; if (on) high = F.info(on).z + .8; if (S.mode === "scan" && S.phase === "fly") zoom = .66;
    if (S.mode === "scan" || S.phase === "moored") { const x = S.phase === "moored" ? S.x + 60 : S.ax, y = S.phase === "moored" ? S.y - 50 : S.ay, d = Math.hypot(x - S.x, y - S.y), a = F.wrap(Math.atan2(x - S.x, y - S.y) / F.RAD - S.hdg) * Math.max(0, Math.min(1, (d - 3) / 9)); yaw = S.hdg + a; pitch = Math.max(-80, -Math.atan2(S.alt - look.high, d) / F.RAD); } if (S.phase === "moored" || S.phase === "done") { yaw = 126; pitch = -15; }
    const k = dt ? Math.min(1, dt * 4.2) : 1; look.yaw = F.wrap(look.yaw + F.wrap(yaw - look.yaw) * k); look.pitch += (pitch - look.pitch) * k; look.zoom += (zoom - look.zoom) * k; look.high += (high - look.high) * k; look.roll = still.matches ? 0 : S.bank * .5; cam = VIEW.camera(eye, look.yaw, look.pitch, look.roll, box.W / Math.max(1, box.win), look.zoom);
  };

  /* ---- words ---- */
  const set = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
  const tellNews = (text) => { if (text) { news = text; set("news", text); } };
  const words = () => {
    const G = STORY.guide(S, touch.matches); set("goal", G.title); set("note", G.note); set("go", G.button); $("go").setAttribute("aria-disabled", String(F.next(S) === "busy"));
    if (S.phase === "done") set("news", STORY.morning(S).map((m) => m.lines.join(" ")).join(" "));
    for (const li of $("calls").children) { const id = li.dataset.id, b = li.firstChild, g = id !== "hill" && F.of(S, id); li.hidden = Boolean(g && !g.open); b.setAttribute("aria-pressed", String(S.goal === id && S.phase === "fly")); const state = !g ? `${F.saved(S)} of ${F.ALL}` : { waits: g.exact ? "answered" : "calls", seen: "seen", found: "found", aboard: "aboard", safe: "safe" }[g.state]; if (b.lastChild.textContent !== state) b.lastChild.textContent = state; li.classList.toggle("home", Boolean(g) && ["aboard", "safe"].includes(g.state)); }
    set("extra-text", { chart: side.near < 3 ? "Chart nearer" : "Chart wider", loupe: side.grey ? "Heat colours" : "Grey picture", fans: S.fans.includes(0) ? "Start fan 2" : "Fans turn" }[view] ?? (S.width > 7 ? "Lamp: wide" : "Lamp: narrow")); set("pause-text", paused ? "Go on" : "Pause"); $("pause").setAttribute("aria-pressed", String(paused));
  };
  const list = () => { const add = (id, name, n) => { const li = document.createElement("li"), b = document.createElement("button"); li.dataset.id = id; b.type = "button"; b.append(Object.assign(document.createElement("b"), { textContent: n ? `${STORY.up(name)}, ${n}` : name }), document.createElement("span")); b.addEventListener("click", () => steer(id)); li.append(b); $("calls").append(li); }; for (const g of TOWN.groups) add(g.id, g.at, g.n); add("hill", "Kiln Hill"); };

  /* ---- what the hands can do ---- */
  const wake = () => { idle = 0; urgent = true; if (!raf && !frozen) raf = requestAnimationFrame(frame); };
  const go = () => { if (paused) return pause(false); if (S.phase === "done") { nights++; const focus = $("calls").contains(document.activeElement); S = F.fresh(2 + nights * 3); dawn = mix = 0; news = ""; set("news", ""); camera(0); if (focus) $("go").focus(); words(); return wake(); } F.act(S); drain(); words(); wake(); };
  const steer = (id) => { if (S.phase !== "fly") return; const g = id !== "hill" && F.of(S, id); if (g && ["aboard", "safe"].includes(g.state)) return tellNews(g.state === "safe" ? "They are on the hill, in the dry." : "They are aboard."); F.steer(S, id); flashes.call = S.t; words(); wake(); };
  const nextCall = () => { const all = [...F.waiting(S).map((g) => g.id), "hill"]; steer(all[(all.indexOf(S.goal) + 1) % all.length]); };
  const horn = () => { if (S.phase === "moored") return go(); if (paused) pause(false); if (F.hail(S)) flashes.hail = S.t; drain(); wake(); };
  const width = () => { S.width = S.width > 7 ? 6 : 9; flashes.lamp = S.t; words(); wake(); };
  const extra = () => { if (view === "chart") { side.near = side.near < 3 ? 3.4 : 2; words(); wake(); } else if (view === "loupe") { side.grey = !side.grey; words(); wake(); } else if (view === "fans") { if (!F.restart(S)) tellNews(S.starting ? "It is starting." : "All four fans turn."); drain(); wake(); } else width(); };
  const pause = (on = !paused) => { if (S.phase !== "fly") return; paused = on; down.clear(); SOUND.rest(on); words(); wake(); };
  const show = (v, focus) => { view = v; $("ship").dataset.view = v; for (const q of VIEWS) { const t = $(`tab-${q}`); t.setAttribute("aria-selected", String(q === v)); t.tabIndex = q === v ? 0 : -1; if (focus && q === v) t.focus(); } if (v === "chart") { side.scale = still.matches ? side.near : 1; side.age = 0; } $("tube").setAttribute("aria-label", { chart: "Chart of the valley: the ship in the middle, the calls round it", loupe: "Heat glass: the roofs under the lamp, warm people bright", dials: "Five round dials: horizon, speed, compass, climb, height", fans: "The four fans: which ones turn", tools: "Horn, searchlight and basket" }[v] ?? "Another screen of the cabin"); lay(); words(); };
  const act = { hail: horn, lamp: width, chart: () => show("chart"), loupe: () => show("loupe"), fans: () => show("fans"), hill: () => steer("hill"), call: nextCall };

  let said = 0;
  /* What happened in the flight: a sentence, a sound, a lamp. */
  const drain = () => { const list = S.events.splice(0); if (list.length) said = 0; for (const e of list) { SOUND.event(e); tellNews(STORY.news(e, S)); if (["scan", "flight"].includes(e.name)) flashes.mode = S.t; if (e.name === "aboard") flashes.seats = S.t; } };
  const hands = () => { const h = { turn: 0, push: 0, lamp: null }; if (down.has("ArrowLeft") || nudge.left > 0) h.turn--; if (down.has("ArrowRight") || nudge.right > 0) h.turn++; if (down.has("ArrowUp") || nudge.push > 0) h.push++; if (down.has("ArrowDown") || nudge.pull > 0) h.push--; h.turn += drag.turn; h.push += drag.push; if (h.turn || h.push) drag.lamp = null; h.lamp = drag.lamp; return h; };

  /* One step of the page's own clock. Returns whether anything still moves. */
  const tick = (dt) => {
    if (S.phase === "fly" && !paused) {
      const h = hands(); if (h.turn || h.push || h.lamp || S.job || S.starting || drag.on) idle = 0; else idle += dt; F.step(S, h, dt); for (const k in nudge) nudge[k] = Math.max(0, nudge[k] - dt); if (drag.lamp && Math.hypot(drag.lamp[0] - S.ax, drag.lamp[1] - S.ay) < .5 && drag.on !== "glass") drag.lamp = null; drain();
      if (idle > 60) { pause(true); tellNews(STORY.news({ name: "rest" }, S)); }
    } else if (S.phase === "done") F.step(S, {}, dt);
    const quick = still.matches, aim = S.mode === "scan" && S.phase !== "done" ? 1 : 0; mix = quick ? aim : aim > mix ? Math.min(aim, mix + dt / .3) : Math.max(aim, mix - dt / .3); if (S.phase === "done") dawn = quick ? 1 : Math.min(1, dawn + dt / 9);
    side.age += dt; side.scale += (side.near - side.scale) * Math.min(1, dt * 2.6); side.zoom = 1; if (!quick) { side.spin += dt * (1.5 + Math.abs(S.wheel) * 14); side.turn += dt * 6; } side.knob += ((S.width > 7 ? 90 : 0) - side.knob) * Math.min(1, dt * 7);
    camera(dt); if ((said -= dt) <= 0) { said = .25; words(); } SOUND.weather(S.wind, 1 - dawn); return (S.phase === "fly" && !paused) || (S.phase === "done" && dawn < 1) || Math.abs(side.near - side.scale) > .02 && view === "chart" || Math.abs(mix - aim) > .001;
  };

  /* ---- pictures ---- */
  const numbers = () => { const age = S.t - (flashes.mode ?? -9), quick = still.matches, f = (key, on, t = flashes[key]) => quick || t === undefined ? on : WHEEL.flash(S.t - t, on), n = S.aboard.reduce((q, id) => q + F.info(id).n, 0); return WHEEL.numbers(S, { mix, from: S.from, vs: S.vs, fans: S.fans, blink: !quick && S.phase === "fly" && WHEEL.numbers(S).word === "SCANNING", seats: [0, 1, 2, 3].map((i) => f("seats", i < n)), breath: 1 - S.hail / 5, rope: S.job?.what === "lower" ? Math.min(1, S.job.t / S.job.long * 2) : 1, width: S.width > 7 ? 1 : .5, roofs: S.groups.map((g) => ["aboard", "safe"].includes(g.state) ? "white" : "red"), nums: [S.trips + 1, 4 - n, Math.round(S.wind), Math.round(S.alt)],
    keys: { hail: S.hail > 0 && S.phase === "fly" ? f("hail", true) : false, lamp: f("lamp", S.width > 7), chart: false, loupe: quick || age > .48 ? false : WHEEL.flash(age, false), fans: S.fans.includes(0) ? quick || Math.floor(S.t / .5) % 2 === 0 : false, hill: S.goal === "hill" ? f("call", true) : F.free(S) === 0 } }); };
  const overlay = (v) => { const p = pens.lines, c = p.g.canvas; if (S.phase !== "fly") { p.g.setTransform(1, 0, 0, 1, 0, 0); p.g.clearRect(0, 0, c.width, c.height); return; }
    const full = view === "window" && !box.small, w = box.W, h = box.win; if (S.mode === "scan" && ["wheel", "window"].includes(view)) DIALS.hud(p, v, still.matches ? 9 : S.since, !full, full ? [300, 190, 1320, 700] : [660.7, 228, 600, 621]); else { p.begin(0, 0, w, h, null); }
    const s = F.spot(S, S.goal), R = F.range(S); if (R > 55) { const q = VIEW.place(cam, [s.x, s.y, S.goal === "hill" ? 30 : 16]); p.g.setTransform(c.width / w, 0, 0, c.height / h, 0, 0); if (q && q[0] > .03 && q[0] < .97) DIALS.mark(p, [q[0] * w, q[1] * h], `${Math.round(R)} M`, F.home(S)); } };
  const paint = (fine) => {
    const c = soft || glass, k = soft ? dpr() : Math.min((fine || size.k) * dpr(), Math.sqrt(2.4e6 / (box.W * box.win))), t0 = performance.now(), t = still.matches ? 3 : S.t; fit(c, box.W, box.win, k); if (!cam) camera(0);
    engine.paint({ S, cam, t, dawn, rain: still.matches ? 0 : 1 - dawn, power: S.phase === "fly" ? 1 : 1 - dawn, high: look.high }); if (!soft && !fine && (size.n++ < 50 || size.n % 12 === 0)) { engine.wait(); if (size.n > 1) judge(performance.now() - t0); }
    lines();
  };
  const lines = () => { const v = numbers(); overlay(v); if (view === "wheel") WHEEL.draw(pens.screen, v, box.small); else if (view !== "window") { const o = { ...side, t: still.matches ? 0 : S.t, still: still.matches }; MONITORS.draw[view](pens.tube, S, v, o); } if (view === "wheel") { const a = box.small ? 5 : 11; $("wheel").style.transform = `translateY(${(-S.push * 5).toFixed(1)}px) rotate(${(S.wheel * a).toFixed(2)}deg) scale(${(1 - S.push * .012).toFixed(4)})`; } };

  /* ---- the clock: runs while something moves; after a slow picture it rests as long as the picture took, and a key ends that rest ---- */
  let raf = 0, last = 0, urgent = true, first = false, painted = 0, took = 0, rest = 0;
  function frame(now) {
    raf = 0; const dt = last ? Math.min(.12, (now - last) / 1000) : 1 / 60, moving = tick(dt); last = now; const t = performance.now(), due = urgent || took < 60 || t - painted > took;
    /* After slow pictures a key first moves the wheel and its screen; the window follows in the next picture. */
    if (urgent && took > 120 && !first) { first = true; lines(); raf = requestAnimationFrame(frame); return; }
    if (due) { urgent = first = false; paint(); painted = performance.now(); took = painted - t; } const growing = !soft && !size.fixed && size.n < 30 && size.k < size.top && !size.bad;
    if (moving || growing || !due) raf = requestAnimationFrame(frame); else { last = 0; clearTimeout(rest); rest = setTimeout(() => { if (!raf && !frozen && !soft && size.k < 1 && took < 90) paint(Math.min(1, size.k * Math.sqrt(280 / Math.max(took, 14)))); }, 260); }
  }

  /* ---- keys and pointers ---- */
  const KEY = { w: "ArrowUp", a: "ArrowLeft", s: "ArrowDown", d: "ArrowRight" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const tab = e.target.closest?.('[role="tab"]'), k = KEY[e.key.toLowerCase()] ?? e.key;
    if (tab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) { const i = VIEWS.indexOf(view), n = VIEWS.length; e.preventDefault(); return show(VIEWS[e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : n - 1)) % n], true); }
    if (/^Arrow/.test(k)) { e.preventDefault(); if (S.phase === "done") return; if (paused) pause(false); if (S.phase === "moored") { F.castOff(S); drain(); words(); } if (!down.has(k)) { down.add(k); wake(); } return; }
    if (e.key === "Enter" && e.target === document.body) { e.preventDefault(); return go(); } if (e.repeat || e.key.length > 1 && e.key !== "Escape") return;
    const f = { h: horn, c: nextCall, x: extra, t: () => tellNews(STORY.tell(S)), p: () => pause(), m: sound, escape: () => show("wheel") }[e.key.toLowerCase()] ?? (/^[1-7]$/.test(e.key) ? () => show(VIEWS[e.key - 1]) : null); if (f) { if (paused && e.key !== "p") pause(false); f(); wake(); }
  });
  document.addEventListener("keyup", (e) => { const k = KEY[e.key.toLowerCase()] ?? e.key; if (down.delete(k)) wake(); }); addEventListener("blur", () => { down.clear(); drag.turn = drag.push = 0; });
  document.addEventListener("visibilitychange", () => { if (document.hidden && S.phase === "fly" && !paused) pause(true); });
  const awake = () => { if (S.phase === "moored") { F.castOff(S); drain(); words(); } if (paused) pause(false); };
  for (const [id, k] of [["push", "ArrowUp"], ["pull", "ArrowDown"], ["left", "ArrowLeft"], ["right", "ArrowRight"]]) { const b = $(id), off = () => { if (b.classList.contains("down")) { b.classList.remove("down"); down.delete(k); wake(); } }; b.addEventListener("pointerdown", (e) => { if (e.button) return; if (S.phase === "done") return; awake(); try { b.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ } b.classList.add("down"); down.add(k); wake(); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, off); b.addEventListener("contextmenu", (e) => e.preventDefault()); b.addEventListener("click", (e) => { if (e.detail || S.phase === "done") return; awake(); nudge[id] = .6; wake(); }); }
  { /* The wheel: pull it to a side to turn, away or near to push or pull. A short press on a lit key works that key. */
    const w = $("wheel"); let from = null; const spot = (e) => { const r = w.getBoundingClientRect(); return [(e.clientX - r.x - r.width / 2) / box.sw * WHEEL.W + WHEEL.W / 2, (e.clientY - r.y - r.height / 2) / box.sh * WHEEL.H + WHEEL.H / 2]; };
    w.addEventListener("pointerdown", (e) => { if (e.button) return; from = [e.clientX, e.clientY, false]; try { w.setPointerCapture(e.pointerId); } catch { /* gone */ } }); w.addEventListener("pointermove", (e) => { if (!from) return w.classList.toggle("key", Boolean(WHEEL.hit(...spot(e)))); const x = e.clientX - from[0], y = e.clientY - from[1]; if (!from[2] && Math.hypot(x, y) < 7) return; if (S.phase === "done") return; if (!from[2]) { from[2] = true; awake(); drag.on = "wheel"; w.classList.add("held"); } const dead = (v, m) => Math.abs(v) < 8 ? 0 : F.clamp((v - Math.sign(v) * 8) / m, -1, 1); drag.turn = dead(x, box.sw * .13); drag.push = dead(-y, box.sh * .16); wake(); });
    const off = (e) => { if (!from) return; const tap = !from[2] && e.type === "pointerup"; from = null; drag.on = null; drag.turn = drag.push = 0; w.classList.remove("held"); if (tap) { const k = WHEEL.hit(...spot(e)); if (S.phase === "moored") go(); else if (k && S.phase === "fly") { awake(); act[k](); } } wake(); }; w.addEventListener("pointerup", off); w.addEventListener("pointercancel", off); }
  { /* The window: press a place, and the lamp goes there; in flight the ship turns to that side. */
    const w = $("window"); let on = false; const move = (e) => { const r = w.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height; if (S.mode === "scan") { drag.turn = 0; drag.lamp = VIEW.ground(cam, x, y, 2); } else drag.turn = F.clamp((x - .5) * 3.2, -1, 1); wake(); };
    w.addEventListener("pointerdown", (e) => { if (e.button || S.phase !== "fly") return; awake(); on = true; drag.on = "glass"; try { w.setPointerCapture(e.pointerId); } catch { /* gone */ } move(e); }); w.addEventListener("pointermove", (e) => { if (on) move(e); }); for (const n of ["pointerup", "pointercancel"]) w.addEventListener(n, () => { on = false; if (drag.on === "glass") drag.on = null; drag.turn = 0; wake(); }); }
  const sound = () => { $("sound").setAttribute("aria-pressed", String(SOUND.toggle())); };
  $("go").addEventListener("click", go); $("horn").addEventListener("click", horn); $("extra").addEventListener("click", extra); $("tell").addEventListener("click", () => tellNews(STORY.tell(S))); $("pause").addEventListener("click", () => pause()); $("sound").addEventListener("click", sound); for (const v of VIEWS) $(`tab-${v}`).addEventListener("click", () => show(v));
  addEventListener("resize", lay); still.addEventListener("change", wake); touch.addEventListener("change", words);
  list(); lay(); camera(0); words(); $("go").focus({ preventScroll: true }); document.fonts.ready.then(wake);
  /* For tests and captures, not part of the ship. */
  return { get S() { return S; }, get view() { return view; }, get cam() { return cam; }, get moving() { return raf !== 0; }, get soft() { return soft; }, size, judge, side, tick, paint, lines, pens, numbers, go, show, freeze: () => { frozen = true; clearTimeout(rest); cancelAnimationFrame(raf); raf = 0; }, set: (o) => { Object.assign(S, o); }, settle: () => { camera(0); mix = S.mode === "scan" ? 1 : 0; words(); }, dawn: (v) => { dawn = v; }, sharp: (k) => { size.k = size.top = k; size.fixed = true; } };
})();
