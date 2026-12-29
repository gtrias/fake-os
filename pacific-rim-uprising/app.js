"use strict";
/* The page of TANDEM VISOR: hands, words, pictures, clock, sound. The rules are in crew.js, the words in story.js. */
const TANDEM = (() => {
  const $ = (id) => document.getElementById(id), stage = $("stage"), world = $("world"), glass = $("glass"), g = glass.getContext("2d"), { clamp, near } = CREW;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), VIEWS = ["visor", "cabin", "crew", "chart", "office"], MARK = { wade: "TOWER", grip: "TOWER", raise: "LIFT", turn: "GATE", gate: "PUSH" };
  let S = CREW.fresh(), view = "visor", paused = false, frozen = false, clock = 0, newsUntil = 0, stuck = 0, raf = 0, last = 0, W = 0, H = 0, ratio = 1;
  const look = { heat: 0, boot: 1, rest: 0 }; S.lamp = 0; S.end = 0;
  const moving = () => S.step !== "dark" && S.step !== "done";

  /* ---- hands ---- */
  const held = { L: new Map(), R: new Map() }, WAY = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }, KEY = { ArrowUp: ["R", "up"], ArrowDown: ["R", "down"], ArrowLeft: ["R", "left"], ArrowRight: ["R", "right"], KeyW: ["L", "up"], KeyS: ["L", "down"], KeyA: ["L", "left"], KeyD: ["L", "right"] }, drag = { L: null, R: null };
  let auto = null;
  const wish = (h) => { if (auto) return auto(S, h); if (drag[h]) return { to: drag[h].to }; let x = 0, y = 0; for (const w of held[h].values()) { x += WAY[w][0]; y += WAY[w][1]; } return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }; };
  const hold = (h, who, way) => { if (way) held[h].set(who, way); else held[h].delete(who); const on = new Set(held[h].values()); for (const w in WAY) $(`${h}-${w}`).classList.toggle("held", on.has(w)); };
  const letGo = () => { for (const h of ["L", "R"]) { held[h].clear(); hold(h, ""); drag[h] = null; } };
  for (const h of ["L", "R"]) for (const w in WAY) {
    const b = $(`${h}-${w}`); let own = false; const on = () => { own = true; if (paused) pause(false); hold(h, b, w); wake(); }, off = () => hold(h, b);
    b.addEventListener("pointerdown", (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } on(); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) b.addEventListener(t, off);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) on(); } }); b.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); off(); own = false; } });
    /* a click without a finger or a key, from a helper tool: a short push */
    b.addEventListener("click", () => { if (own) { own = false; return; } if (paused) pause(false); hold(h, b, w); wake(); setTimeout(off, 350); }); b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  const place = (e) => { const r = stage.getBoundingClientRect(), f = VISOR.fit(r.width, r.height); return [(e.clientX - r.x - f.cx) / f.unit, (f.cy - e.clientY + r.y) / f.unit]; };
  stage.addEventListener("pointerdown", (e) => { if (e.button || !moving()) return; if (paused) pause(false); const to = place(e), h = S.two && to[0] < (S.L.x + S.R.x) / 2 ? "L" : "R"; drag[h] = { id: e.pointerId, to }; stage.setPointerCapture(e.pointerId); wake(); });
  stage.addEventListener("pointermove", (e) => { for (const h of ["L", "R"]) if (drag[h]?.id === e.pointerId) drag[h].to = place(e); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) stage.addEventListener(t, (e) => { for (const h of ["L", "R"]) if (drag[h]?.id === e.pointerId) drag[h] = null; });
  const start = (two) => { S = CREW.fresh(two); S.lamp = S.end = 0; look.boot = 1; look.rest = 0; look.heat = 0; paused = false; stuck = 0; CREW.start(S); if (tired) { engine = tired; tired = null; size.slow = size.n = 0; } news(); words(); $("R-up").focus({ preventScroll: true }); SOUND.start(); wake(); };
  const pause = (on = !paused) => { if (!moving()) return; paused = on; $("pause").setAttribute("aria-pressed", String(on)); letGo(); if (on) say("Everything stands still. Any arrow goes on.", 1e9); else { say("", 0); last = 0; } SOUND.hum(S, on); wake(); };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = KEY[e.code] ?? KEY[e.key], tab = e.target.getAttribute?.("role") === "tab";
    if (tab && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); show(VIEWS[(VIEWS.indexOf(view) + (e.key === "ArrowLeft" ? 4 : 1)) % 5]); $("tab-" + view).focus(); return; }
    if (k && moving() && (k[0] === "R" || S.two)) { e.preventDefault(); if (!e.repeat) { if (paused) pause(false); hold(k[0], e.code || e.key, k[1]); wake(); } return; }
    if (e.repeat) return; if (/^[1-5]$/.test(e.key)) show(VIEWS[e.key - 1]); else if (e.key === "p" || e.key === "P") pause();
  });
  addEventListener("keyup", (e) => { const k = KEY[e.code] ?? KEY[e.key]; if (k) hold(k[0], e.code || e.key); }); addEventListener("blur", letGo);
  document.addEventListener("visibilitychange", () => { if (document.hidden && moving() && !paused) pause(true); });
  $("go").addEventListener("click", () => start(false)); $("pair").addEventListener("click", () => start(true)); $("pause").addEventListener("click", () => pause());
  const show = (v) => { view = v; for (const n of VIEWS) $("tab-" + n).setAttribute("aria-selected", String(n === v)); world.hidden = v !== "visor" && v !== "cabin"; worldAt = -1e9; wake(); };
  for (const v of VIEWS) $("tab-" + v).addEventListener("click", (e) => { show(v); if (e.detail && moving()) $("R-up").focus({ preventScroll: true }); });
  $("sound").addEventListener("click", () => $("sound").setAttribute("aria-pressed", String(SOUND.toggle())));

  /* ---- words ---- */
  const say = (text, time) => { if ($("news").textContent !== text) $("news").textContent = text; newsUntil = clock + time; };
  const words = () => {
    const go = moving(); $("goal").textContent = STORY.goal[S.step]; $("note").textContent = S.step === "done" ? STORY.ending(S) : S.two && STORY.two[S.step] || STORY.note[S.step];
    for (const [id, off] of [["go", go], ["pair", go], ["right-pad", !go], ["pause", !go], ["left-pad", !go || !S.two]]) $(id).hidden = off; for (const id of ["left-pad", "right-pad"]) $(id).classList.toggle("two", S.two); $("right-pad").firstElementChild.textContent = S.two ? "Right half" : "Right half: you";
    $("go").textContent = S.step === "done" ? "Again, with Ines" : "Step in as the right half"; $("pair").textContent = S.step === "done" ? "Again, two people" : "Two people at this keyboard"; stage.classList.toggle("moving", go); stage.style.touchAction = go ? "none" : "auto"; reading();
  };
  const reading = () => { $("reading").textContent = moving() ? STORY.reading(S) : ""; };
  const news = () => { for (const e of S.events.splice(0)) { if (STORY.says[e]) say(STORY.says[e](S), 5.5); if (CREW.STEPS.includes(e)) { words(); stuck = 0; SOUND.tick(e === "done" ? 3 : 1); if (e === "done") { letGo(); $("go").focus({ preventScroll: true }); } } else if (e.startsWith("wave")) SOUND.wave(e.at(-1)); else if (e === "slip" || e === "late") SOUND.thud(); else if (e === "found") SOUND.tick(0); } };

  /* ---- pictures ---- */
  let engine = null; try { engine = WORLD.make(world); } catch (e) { console.warn(e); } if (location.hash === "#plain") engine = null;
  world.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = engine; engine = null; wake(); }); world.addEventListener("webglcontextrestored", () => { if (lost) { lost.build(); engine = lost; size.k = .3; wake(); } }); let lost = null;
  /* The world begins small, grows while its pictures are quick, and shrinks at once after one of more than 400 ms */
  const size = { k: .3, top: 1.4, good: 0, bad: 0, slow: 0, n: 0, fixed: false, took: 0 };
  let tired = null; const judge = (ms) => {
    size.took = ms; if (size.fixed || ++size.n < 2) return; if (ms > 400) { /* too slow even when small: the places with lines, until the next start */ if (engine && size.k <= .12 && ++size.slow > 2) { tired = engine; engine = null; worldAt = -1e9; } size.top = Math.max(.12, size.k * .8); size.k = Math.max(.12, size.k * .5); size.good = size.bad = 0; return; } if (ms < 150) size.slow = 0;
    if (ms > 45) { size.good = 0; if (++size.bad > 2) { size.top = Math.max(.12, size.k * .92); size.k = Math.max(.12, size.k * .8); size.bad = 0; } } else if (ms < 22) { size.bad = 0; if (++size.good > 3 && size.k < size.top) { size.k = Math.min(size.top, size.k * 1.3); size.good = 0; } } else size.good = size.bad = 0;
  };
  const measure = () => { const r = stage.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1); if (r.width === W && r.height === H && q === ratio && glass.width) return; W = r.width; H = r.height; ratio = q; glass.width = Math.round(W * q); glass.height = Math.round(H * q); worldAt = -1e9; };
  let worldAt = -1e9, sight = null;
  const eyes = () => { const f = VISOR.fit(W, H), fov = (f.big ? 56 : 42) * Math.PI / 180, k = f.unit / (H / 2 / Math.tan(fov / 2)), D = CREW.done(S), c = WORLD.camera(S, D, k, clock, calm.matches), shift = (f.cy / H - .5) * 2, v = WORLD.view(c, fov, W / H); /* the middle of the sight is not the middle of the window */ const M = [...v.m]; for (let i = 0; i < 4; i++) M[i * 4 + 1] -= shift * v.m[i * 4 + 3]; v.m = M; v.shift = shift; v.U0 = v.F.map((q, i) => q + v.U[i] * shift / v.f); return { c, v: { ...v, F: v.U0 }, D }; };
  const paint = (all = true) => {
    measure(); if (!W || !H) return; const outside = view === "visor", inside = view === "cabin"; g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, W, H);
    if (outside) { const e = eyes(), hidden = S.step === "dark" ? .86 : S.step === "sync" ? .9 : 0; sight = e; if (look.black) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); } else if (engine) { if (all) { const t = performance.now(); engine.outside(Math.max(2, Math.round(W * ratio * size.k)), Math.max(2, Math.round(H * ratio * size.k)), S, e.D, e.c, e.v, clock); engine.sync(); judge(performance.now() - t); } } else { world.width = world.height = 1; plain(e); }
      if (S.lamp > .02 && !look.black) beam(e); if (S.step !== "sync" && S.step !== "dark") { splash(); VISOR.draw(g, W, H, ratio, S, { heat: look.heat, mark: moving() ? mark() : null, tide: S.tide, clock: calm.matches ? 0 : clock }); } if (look.boot > .01) { g.save(); g.globalAlpha = Math.min(1, look.boot); VISOR.boot(g, W, H, S, { dark: look.dark ?? hidden * look.boot }); g.restore(); } }
    else if (inside) { const c = WORLD.room(W / H), v = WORLD.view(c, (W / H < 1.4 ? 52 : 38) * Math.PI / 180, W / H, .1, 60); if (engine) { if (all) { const t = performance.now(); engine.cabin(Math.max(2, Math.round(W * ratio * size.k)), Math.max(2, Math.round(H * ratio * size.k)), S, c, v, calm.matches ? 0 : clock); engine.sync(); judge(performance.now() - t); } } else { g.fillStyle = "#04191b"; g.fillRect(0, 0, W, H); } CABIN.draw(g, W, H, S, v, clock, calm.matches); }
    else PANELS[view](g, W, H, S, calm.matches ? 0 : clock);
  };
  const mark = () => { const f = VISOR.fit(W, H); return [f.cx + S.G.x * f.unit, f.cy - S.G.y * f.unit, MARK[S.step]]; };
  const spot = (e, p) => { const q = WORLD.seen(e.v, p); return q && [(q[0] * .5 + .5) * W, (.5 - q[1] * .5) * H, q[2]]; };
  /* the light of the tower, that turns */
  const lampAt = (e) => WORLD.at(WORLD.mul(WORLD.move(WORLD.BASE), WORLD.turnZ(e.c.tilt)), [0, 48, 0]);
  const beam = (e) => { const p = lampAt(e), a = calm.matches ? .9 : clock * .55, q = spot(e, p); if (!q) return; g.save(); g.globalCompositeOperation = "lighter"; const r = H * 40 / q[2] * 1.2, w = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); w.addColorStop(0, `rgba(255,225,160,${.95 * S.lamp})`); w.addColorStop(.12, `rgba(255,190,110,${.4 * S.lamp})`); w.addColorStop(1, "rgba(255,150,70,0)"); g.fillStyle = w; g.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
    for (const turn of [0, Math.PI]) { const d = [Math.cos(a + turn), -.03, Math.sin(a + turn)], end = spot(e, WORLD.add(p, d, d[2] > 0 ? Math.min(300, 60 / d[2]) : 300)); if (!end) continue; const x = end[0] - q[0], y = end[1] - q[1], n = Math.hypot(x, y) || 1, wide = Math.min(H * .2, H * 24 / end[2]) + 3, f = g.createLinearGradient(q[0], q[1], end[0], end[1]); f.addColorStop(0, `rgba(255,226,170,${.42 * S.lamp})`); f.addColorStop(.4, `rgba(255,214,150,${.14 * S.lamp})`); f.addColorStop(1, "rgba(255,200,130,0)"); g.fillStyle = f; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(end[0] - y / n * wide, end[1] + x / n * wide); g.lineTo(end[0] + y / n * wide, end[1] - x / n * wide); g.fill(); } g.restore(); };
  /* water on the glass after a wave */
  const splash = () => { const w = S.wave, t = w ? w.t - 1.25 : 9; if (t < 0 || t > .7 || calm.matches) return; let r = 7; const q = () => (r = r * 16807 % 2147483647) / 2147483647, from = w.half === "L" ? 0 : 1; g.save(); g.fillStyle = `rgba(190,220,216,${.16 * (1 - t / .7)})`; g.fillRect(0, 0, W, H); g.strokeStyle = `rgba(215,238,232,${.5 * (1 - t / .7)})`; for (let i = 0; i < 90; i++) { const x = q(), y = q() * H, n = 20 + q() * 90; if (Math.abs(x - from) > .2 + t) continue; g.lineWidth = 1 + q() * 2.6; g.beginPath(); g.moveTo(x * W, y); g.lineTo(x * W + (from ? -n : n), y + n * .3); g.stroke(); } g.restore(); };
  /* Without WebGL: the same places, with lines */
  const plain = (e) => { g.fillStyle = "#04191b"; g.fillRect(0, 0, W, H); g.lineJoin = "round"; const wire = (list, c, w = 1.4) => { const P = list.map((p) => spot(e, p)); if (P.every(Boolean)) KIT.line(g, P, c, w); }, T = WORLD.mul(WORLD.move(WORLD.BASE), WORLD.turnZ(e.c.tilt)); for (let z = -170; z > -400; z -= 40) for (let x = -400; x < 560; x += 60) wire([[x, 8 + (-z - 170) * .2, z], [x, 22 + (-z - 170) * .2, z], [x + 34, 22 + (-z - 170) * .2, z], [x + 34, 8 + (-z - 170) * .2, z]], "#2a5a58"); wire([[-440, 11, -60], [153, 11, -60], [153, 24, -60]], "#8fd0c4"); wire([[520, 11, -60], [227, 11, -60], [227, 24, -60]], "#8fd0c4"); for (const s of [-1, 1]) wire([[7 * s, 0, 0], [5 * s, 43, 0], [4 * s, 51, 0], [0, 59, 0]].map((p) => WORLD.at(T, p)), "#e6fff6", 2.4); for (const y of [10, 17, 34, 43]) wire([[-6, y, 0], [6, y, 0]].map((p) => WORLD.at(T, p)), "#ff8a45", 2); for (const l of WORLD.leaves(S, e.D)) wire([l.hinge, l.tip, WORLD.add(l.tip, [0, -10, 0]), WORLD.add(l.hinge, [0, -8, 0])], "#ffb04a", 2.4); for (const h of WORLD.hands(S, e.D, e.c)) wire([h.elbow, WORLD.add(h.p, h.f, -5), WORLD.add(h.p, h.f, 8)], "#7ff0e0", 7); };

  /* ---- clock ---- */
  const tick = (dt) => {
    clock += dt; let alive = false;
    if (moving() && !paused) { alive = true; const p = S.p, step = S.step; CREW.step(S, wish("R"), wish("L"), dt); news(); stuck = S.p > p || S.step !== step ? 0 : stuck + dt; if (stuck > 4 && clock > newsUntil) { const t = STORY.hint(S); if (t) say(t, 4); stuck = 1; } if (clock > newsUntil) say("", 0); if (Math.floor(clock * 4) !== Math.floor((clock - dt) * 4)) reading(); }
    const D = CREW.done(S), quick = calm.matches ? 60 : 1; const want = { raise: 1, gate: 1, grip: S.p, turn: .55, done: 0 }[S.step] ?? 0; look.heat = near(look.heat, Math.max(want, S.lost || S.wave?.t > 1.3 ? 1 : 0), 2.2 * quick, dt); look.boot = S.step === "dark" || S.step === "sync" ? 1 : near(look.boot, 0, 3 * quick, dt); S.lamp = D.raise >= 1 ? near(S.lamp, 1, .9 * quick, dt) : 0;
    if (S.step === "done") { S.end = calm.matches ? 1 : Math.min(1, S.end + dt / 7); look.rest += dt; if (!calm.matches && look.rest < 40 || look.rest < .5) alive = true; } if (Math.abs(look.heat - want) > .01 && moving()) alive = true; SOUND.hum(S, paused || !moving()); return alive;
  };
  let urgent = false, hudTook = 0, hudAt = 0;
  const frame = (now) => {
    raf = 0; const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60; last = now; let alive = false; for (let left = dt; left > 1e-4; left -= .034) alive = tick(Math.min(left, .034)) || alive;
    /* a slow world is drawn less often than the visor over it, so that a key finds the page free */
    const t = performance.now(), all = !alive || !urgent && t - worldAt > (size.took > 200 ? size.took * 3 : size.took > 60 ? size.took * 1.6 : 0); if (urgent || !alive || hudTook < 40 || t - hudAt > hudTook) { urgent = false; paint(all); hudAt = performance.now(); if (all) worldAt = hudAt; hudTook = hudAt - t - (all ? size.took : 0); }
    if (alive) raf = requestAnimationFrame(frame); else { last = 0; clearTimeout(rest); rest = setTimeout(finer, 200); }
  };
  /* When all is at rest: one last picture, as fine as a third of a second allows */
  let rest = 0; const finer = () => { if (raf || frozen || !engine || world.hidden || size.fixed) return; const k = size.k; size.k = Math.min(1, k * Math.sqrt(300 / Math.max(size.took, 12))); if (size.k > k * 1.1) { size.fixed = true; paint(); size.fixed = false; } size.k = k; };
  const wake = () => { urgent = true; clearTimeout(rest); if (!raf && !frozen) raf = requestAnimationFrame(frame); }; new ResizeObserver(wake).observe(stage);

  /* ---- sound: all of it made here, off until asked. Two tones, one for each half: together they are one tone, apart they beat. ---- */
  const SOUND = (() => {
    let a = null, on = false, master, tones, level, sea; const gain = (v) => { const n = a.createGain(); n.gain.value = v; return n; }, to = (p, v, k = .12) => p.setTargetAtTime(v, a.currentTime, k);
    const noise = () => { const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * .97 + (Math.random() * 2 - 1) * .16; d[i] = q; } const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    const open = () => { a = new AudioContext(); master = gain(.5); master.connect(a.destination); level = gain(0); const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; level.connect(f).connect(master); tones = [-.6, .6].map((side) => { const o = a.createOscillator(), p = a.createStereoPanner(); o.type = "sawtooth"; o.frequency.value = 55; p.pan.value = side; o.connect(p).connect(level); o.start(); return o; }); sea = gain(0); const low = a.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 700; noise().connect(low).connect(sea).connect(master); };
    const note = (f, len, v = .1, later = 0, type = "sine") => { if (!on) return; const o = a.createOscillator(), n = gain(0), t = a.currentTime + later; o.type = type; o.frequency.setValueAtTime(f, t); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + .015); n.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(n).connect(master); o.start(t); o.stop(t + len); };
    return { toggle() { on = !on; if (on && !a) open(); if (on) a.resume(); else setTimeout(() => { if (!on) a.suspend(); }, 300); if (!on) { to(level.gain, 0, .05); to(sea.gain, 0, .05); } wake(); return on; }, start() { note(110, .8, .14, 0, "triangle"); }, tick(n) { [440, 554, 659, 880].slice(0, n + 1).forEach((f, i) => note(f, .5, .09, i * .13)); }, thud() { note(46, .7, .4, 0, "triangle"); }, wave() { if (on) { to(sea.gain, .9, .35); setTimeout(() => to(sea.gain, .14, .6), 1700); } },
      hum(S, off) { if (!on) return; to(level.gain, off ? 0 : .1 + .05 * S.together); to(tones[0].frequency, 55 - S.gap * 5); to(tones[1].frequency, 55 + S.gap * 5); if (!S.wave) to(sea.gain, off ? .05 : .14, .5); } };
  })();

  show("visor"); words(); $("go").focus({ preventScroll: true });
  /* For tests and captures, not part of the machine */
  return { get S() { return S; }, set S(v) { S = v; }, look, size, judge, tick, paint, show, start, get view() { return view; }, get busy() { return raf !== 0; }, get sight() { return sight; }, get engine() { return engine; }, words, auto: (f) => { auto = f; }, freeze: () => { frozen = true; clearTimeout(rest); cancelAnimationFrame(raf); raf = 0; }, sharp: (k) => { size.k = k; size.fixed = true; }, clock: (t) => { clock = t; } };
})();
