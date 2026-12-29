/* CALIU: the page. Time, picture, keys, pointer, the night desk, sound. window.CALIU is for tests and captures. */
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), { sin, cos, atan2, atan, hypot, min, max, abs, PI } = Math, R = ROUND, FRAME = 1 / 24; // the film runs at 24 pictures a second
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)"), all = (sel) => [...document.querySelectorAll(sel)];
  const still = PARK.build(), live = PARK.bag(900), lamps = [], canvas = $("eye"), eye = EYE.create(canvas, still, live.most);
  const PLACES = { // for each camera: where it hangs, what it looks at, and where the robot goes from it (x, z, heading)
    hill: [[7.4, 8, 24.5], [.8, 3.6, 34], [2, 20.5, .06]], roundabout: [[7.6, 4.4, -8.4], [0, 1.4, 0], [0, -10.5, 0]], theatre: [[24.8, 4.6, 9.6], [17.8, .9, 3.6], [23.4, 4, -PI / 2]],
    glasshouse: [[-17.6, 3.6, -3.6], [-22.4, 1.3, 5.4], [-21.8, -2.6, 0]], fire: [[15.8, 3.6, -14.6], [21.8, .9, -21.6], [17.4, -16.6, 2.3]], paddock: [[-11.6, 4, -11], [-17.4, .6, -17.6], [-17, -10.4, PI]],
  };
  if (!eye) { canvas.hidden = true; $("blind").hidden = false; }
  let S = R.make(0), view = "eyes", tick = 0, camera = "roundabout", near = false, held = {}, pulse = null, drawn = -1, news = -1, last = 0, spare = 0;

  /* ---------- picture ---------- */
  const narrow = () => canvas.clientWidth < 700, tanOf = () => (narrow() ? .3 : .25) / S.zoom;
  function sight() { const [x, y, z] = R.eyeOf(S); return { x, y: y + (calm.matches ? 0 : .018 * sin(S.beat * PI * 2)), z, head: S.head, pitch: S.pitch, tan: tanOf() }; }
  function size() { const k = min(window.devicePixelRatio || 1, 2), w = max(1, min(1920, Math.round(canvas.clientWidth * k))), h = max(1, Math.round(w * canvas.clientHeight / max(1, canvas.clientWidth))); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
  const grain = () => (calm.matches ? 0 : tick % 97);
  function paint() {
    if (!eye) return; const day = R.day(S); R.draw(S, live, day); R.lights(S, day, lamps);
    if (view === "eyes") { size(); eye.see(live, sight(), { day: S.phase === "end" ? day * (1 - S.out) : day, heat: S.sight === "heat" ? 1 : 0, lamps, lift: 0 }, grain()); return; }
    const names = Object.keys(PLACES), i = tick % 3, id = names[(names.indexOf(camera) + [0, 1, 3][i]) % names.length], c = screens[i]; if (canvas.width !== c.width || canvas.height !== c.height) { canvas.width = c.width; canvas.height = c.height; }
    const [[x, y, z], [a, b, d]] = PLACES[id]; eye.watch(live, { x, y, z, head: atan2(a - x, d - z), pitch: atan2(b - y, hypot(a - x, d - z)), tan: .27 }, { day, lamps, lift: .2 * (1 - day) + .06 }, grain()); c.getContext("2d").drawImage(canvas, 0, 0);
  }

  /* ---------- text and keys ---------- */
  const lampsRow = $("lamps"), dots = R.VISITORS.map(() => { const i = document.createElement("i"); lampsRow.append(i); return i; });
  const put = (e, text) => { if (e.textContent !== text) e.textContent = text; }, press = (e, on) => { const v = String(!!on); if (e.getAttribute("aria-pressed") !== v) e.setAttribute("aria-pressed", v); };
  function write() {
    if (news !== S.news) { news = S.news; put($("say"), S.says); }
    const T = R.target(S), k = R.step(S), word = { eyes: k ? TEXTS.main[k] : S.phase === "wait" ? "Waiting for them" : "The lamps go out", desk: "Send Caliu there" };
    put($("act"), word.eyes); $("act").setAttribute("aria-disabled", String(!k)); put($("clock"), R.hour(S.clock)); put($("count"), `${S.found.length} of 5 on the way home,`); dots.forEach((d, i) => { d.className = i < S.found.length ? "on" : ""; });
    put($("ahead"), view === "desk" ? `Near monitor: ${TEXTS.places[camera]}` : S.path ? "Walking" : T ? R.describe(S, T) : S.phase === "round" ? "Nothing in front" : "");
    for (const b of all("[data-sight]")) press(b, b.dataset.sight === S.sight);
    const m = $("mark"); if (T && !S.path && S.phase !== "end") { const { side } = R.bearing(S, T), at = .5 + Math.tan(side) / (tanOf() * canvas.clientWidth / max(1, canvas.clientHeight)) / 2; m.className = abs(side) < 1 && at > 0 && at < 1 ? "" : "off"; m.style.transform = `translateX(${(at * 100).toFixed(2)}%)`; } else m.className = "off";
    if (view === "desk") { for (const b of all("[data-camera]")) press(b, b.dataset.camera === camera); press($("near"), near); }
  }
  const redraw = () => { drawn = -1; };
  const act = () => { if (R.step(S) === "book") openBook(); else R.act(S); redraw(); }, name = (kind) => { R.name(S, kind); redraw(); if (S.found.length > chimed) { chimed = S.found.length; chime(); } };
  let chimed = 0;
  function show(to, focus = true) {
    if (to === view) return; view = to; $("stage").dataset.view = to; for (const v of ["eyes", "desk"]) { $(v).hidden = v !== to; $(`set-${v}`).hidden = v !== to; $(`tab-${v}`).setAttribute("aria-selected", String(v === to)); }
    halt(); if (to === "desk") { fit(); put($("say"), TEXTS.desk); } else { news = -1; } if (focus) $(to === "desk" ? "send" : "act").focus(); redraw(); write();
  }
  function sheet(id, on, back = "act") { $(id).hidden = !on; if (id === "keys") press($("help"), on); if (on) { halt(); $(id === "keys" ? "close-keys" : "again").focus(); } else $(view === "desk" ? "send" : back).focus(); }
  function openBook() {
    const b = R.book(S), rows = b.rows.map((r) => { const li = document.createElement("li"), n = document.createElement("span"), s = document.createElement("span"); n.textContent = r.done ? r.name : "Not named"; s.textContent = !r.done ? "—" : r.said.length === 1 ? "first time" : `time ${r.said.length}`; if (!r.done) li.className = "not"; li.append(n, s); return li; });
    $("book-rows").replaceChildren(...rows); put($("book-sum"), `All five home. Gate closed at ${R.hour(b.closed)}. You gave a name to ${b.named} of ${b.rows.length}, ${b.right} of them the first time.`); sheet("book", true);
  }
  function again() { S = R.make(S.night + 1); chimed = 0; news = -1; sheet("book", false); redraw(); }

  /* ---------- walking by hand ---------- */
  const WAY = { left: ["turn", -1], right: ["turn", 1], on: ["go", 1], back: ["go", -1] };
  function steer() { const v = { turn: 0, go: 0 }; for (const k of Object.keys(held)) if (held[k]) v[WAY[k][0]] += WAY[k][1]; if (pulse) v[WAY[pulse.k][0]] += WAY[pulse.k][1]; S.turn = max(-1, min(1, v.turn)); S.go = max(-1, min(1, v.go)); }
  const halt = () => { held = {}; pulse = null; steer(); };
  const canWalk = () => S.phase === "round" || S.phase === "gate";
  const hold = (k, on) => { if (on && !canWalk()) return; held[k] = on; steer(); };

  /* ---------- keyboard ---------- */
  const ARROWS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "on", ArrowDown: "back", a: "left", d: "right", w: "on", s: "back" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, open = !$("keys").hidden ? "keys" : !$("book").hidden ? "book" : null, done = () => e.preventDefault();
    if (k === "F1") { done(); return show("eyes"); } if (k === "F2") { done(); return show("desk"); }
    if (k === "Escape") { if (open) sheet(open, false); else if (view === "desk") show("eyes"); return; }
    if (e.repeat && !(k in ARROWS)) { if (k === "Enter") done(); return; }
    if (k === "h") return sheet("keys", $("keys").hidden); if (k === "m") return noise(); if (open) return;
    if (k === "Enter" && (e.target === document.body || e.target === canvas || !e.target)) { done(); if (view === "desk") send(); else act(); return; }
    if (view === "desk") { const c = Object.keys(PLACES)[Number(k) - 1]; if (c) look(c); return; }
    if (k in ARROWS) { if (e.target?.closest?.(".site-bar")) return; done(); return hold(ARROWS[k], true); }
    if (R.KINDS[Number(k) - 1]) name(R.KINDS[Number(k) - 1]); else if (k === "v") { R.sight(S); redraw(); } else if (k === "n" && canWalk()) { R.next(S); redraw(); } else if (k === "l") { R.longer(S); redraw(); }
  });
  document.addEventListener("keyup", (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in ARROWS) hold(ARROWS[k], false); });
  window.addEventListener("blur", halt);

  /* ---------- buttons and pointer ---------- */
  $("act").addEventListener("click", act); $("tab-eyes").addEventListener("click", () => show("eyes")); $("tab-desk").addEventListener("click", () => show("desk")); $("help").addEventListener("click", () => sheet("keys", $("keys").hidden)); $("close-keys").addEventListener("click", () => sheet("keys", false)); $("again").addEventListener("click", again); $("sound").addEventListener("click", () => noise());
  for (const b of all("[data-name]")) b.addEventListener("click", () => name(b.dataset.name));
  for (const b of all("[data-sight]")) b.addEventListener("click", () => { R.sight(S, b.dataset.sight); redraw(); });
  for (const b of all("[data-walk]")) {
    const k = b.dataset.walk; b.addEventListener("pointerdown", (e) => { b.setPointerCapture?.(e.pointerId); hold(k, true); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, () => hold(k, false));
    b.addEventListener("click", (e) => { if (!e.detail && canWalk()) { pulse = { k, left: .3 }; steer(); } }); b.addEventListener("contextmenu", (e) => e.preventDefault()); // a click without a pointer comes from the keyboard: one short step
  }
  let drag = null; canvas.addEventListener("mousedown", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!drag || !canWalk()) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += abs(dx) + abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.far < 7) return; if (S.path) R.stop(S); R.free(S); const k = 2 * tanOf() / canvas.clientHeight; S.head -= dx * k; S.pitch = max(-.5, min(.5, S.pitch + dy * k)); redraw(); });
  canvas.addEventListener("pointercancel", () => { drag = null; });
  canvas.addEventListener("pointerup", (e) => { if (!drag) return; const far = drag.far; drag = null; if (far < 7 && canWalk()) { const b = canvas.getBoundingClientRect(); pick((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, b.width / b.height); redraw(); } });
  /** A click on the picture: a figure, or else the ground. */
  function pick(u, v, aspect) {
    const t = tanOf(), side = atan(u * t * aspect), rise = S.pitch + atan(v * t); let best = null, k = 1;
    for (const T of S.things) { const b = R.bearing(S, T), a = hypot((b.side - side) / (.02 + T.wide / b.d), (b.rise - rise) / (.03 + T.tall * .6 / b.d)); if (b.d < 34 && a < k && R.seen(S, T)) { k = a; best = T; } }
    if (best) { R.face(S, best.id); return R.say(S, `${R.describe(S, best)}.`); }
    const [x, y, z] = R.eyeOf(S), a = S.head + side; for (let d = 1; d < 36; d += .4) if (y + Math.tan(rise) * d < PARK.height(x + sin(a) * d, z + cos(a) * d)) return R.walkTo(S, x + sin(a) * d, z + cos(a) * d);
  }

  /* ---------- night desk ---------- */
  $("room").innerHTML = ROOM.svg(); const screens = ROOM.SCREENS.map((at, i) => { const c = document.createElement("canvas"); c.width = i ? 160 : 320; c.height = i ? 120 : 240; c.style.transform = `matrix3d(${ROOM.onto(c.width, c.height, at).map((v) => +v.toFixed(7)).join()})`; $("room").append(c); return c; });
  for (const [i, id] of Object.keys(PLACES).entries()) { const b = document.createElement("button"), k = document.createElement("kbd"); b.type = "button"; b.dataset.camera = id; k.textContent = i + 1; b.append(k, ` ${TEXTS.places[id]}`); b.addEventListener("click", () => look(id)); $("cameras").append(b); }
  function fit() { const w = $("desk").clientWidth, h = $("desk").clientHeight, close = near || w < 700, k = close ? h / 330 : w / 1920, x = close ? 1484 : 960, y = close ? 288 : 400; $("room").style.transform = `scale(${k.toFixed(4)}) translate(${(w / 2 / k - x).toFixed(1)}px,${(h / 2 / k - y).toFixed(1)}px)`; $("near").hidden = w < 700; }
  function look(id) { camera = id; near = true; fit(); redraw(); write(); }
  function send() { const [, , spot] = PLACES[camera]; if (canWalk()) R.send(S, spot, TEXTS.places[camera]); show("eyes"); }
  $("send").addEventListener("click", send); $("near").addEventListener("click", () => { near = !near; fit(); write(); }); $("leave").addEventListener("click", () => show("eyes")); window.addEventListener("resize", () => { fit(); redraw(); });

  /* ---------- sound: made here, off until asked. The film's own is not known. ---------- */
  let air = null, hum = null, note = 0, stepped = 0;
  const tone = (f, at, long, loud, type = "sine") => { const o = air.createOscillator(), g = air.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + long); o.connect(g).connect(air.destination); o.start(at); o.stop(at + long + .05); };
  function noise() { if (!air) { const A = window.AudioContext; if (!A) return; air = new A(); hum = air.createGain(); hum.gain.value = 0; for (const [f, v] of [[55, .5], [110.6, .25], [331, .04]]) { const o = air.createOscillator(), g = air.createGain(); o.type = "triangle"; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(hum); o.start(); } hum.connect(air.destination); note = air.currentTime; } const on = $("sound").getAttribute("aria-pressed") !== "true"; press($("sound"), on); if (on) { note = air.currentTime + .1; air.resume(); } else air.suspend(); }
  const chime = () => { if (air?.state === "running") [392, 494, 587, 784].forEach((f, i) => tone(f, air.currentTime + i * .13, 1.2, .07)); };
  const TUNE = [0, 2, 4, 7, 4, 2, 5, 4, 0, 4, 7, 9, 7, 5, 4, 2]; let bar = 0;
  function hear() {
    if (air?.state !== "running") return; hum.gain.value = view === "eyes" ? .035 : .015; if (Math.floor(S.beat) !== stepped) { stepped = Math.floor(S.beat); if (S.moved) tone(74, air.currentTime, .09, .16, "square"); }
    while (note < air.currentTime + .12) { const loud = view === "eyes" && S.turning ? .06 / (1 + (hypot(S.x, S.z) / 9) ** 2) : 0; if (loud > .003) { tone(523.25 * 2 ** (TUNE[bar % 16] / 12), note, .5, loud); if (bar % 4 === 0) tone(261.6 * 2 ** ([0, 5, 0, 7][bar / 4 % 4] / 12), note, .7, loud); } bar++; note += .27; }
  }

  /* ---------- time ---------- */
  function advance(dt) { if (pulse && (pulse.left -= dt) <= 0) { pulse = null; steer(); } R.tick(S, dt); hear(); }
  function frame(now) {
    window.requestAnimationFrame(frame); const dt = min(.1, (now - last) / 1000 || 0); last = now; if (!$("book").hidden || !$("keys").hidden) return;
    spare += dt; if (spare < FRAME) return; while (spare >= FRAME) { spare -= FRAME; advance(FRAME); } tick++; write();
    /* With less motion, the picture is a row of stills: two in a second, or at once after a key. */
    if (calm.matches && drawn >= 0 && now - drawn < 500) return; drawn = now; paint();
  }
  /** One monitor of the desk now, for a capture. */
  const monitors = (i) => { tick = i; paint(); };
  window.CALIU = { monitors, get S() { return S; }, get view() { return view; }, R, eye, still, live, paint, write, show, look, pick, tick: (s) => { for (let t = 0; t < s; t += FRAME) advance(FRAME); redraw(); write(); } };
  $("act").focus({ preventScroll: true }); write(); window.requestAnimationFrame(frame);
})();
