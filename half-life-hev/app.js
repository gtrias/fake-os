"use strict";
/* CARAPACE — the page: keys, pointer, sound, and the loop that joins the rules, the scene and the display. */
(() => {
  const R = window.RULES, S = window.SCENE, H = window.HUD, $ = (id) => document.getElementById(id);
  const stage = $("stage"), glass = $("hud"), ctx = glass.getContext("2d"), motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const held = new Set(); let G = R.reset(), last = 0, frozen = false, ready = false, tap = null, turn = 0, tilt = 0, sound = null, box = { w: 1, h: 1 }, u = 1, slow = 0, fired = 0, goal = "", lit = -1, walked = 0;
  let calm = motion.matches; motion.addEventListener?.("change", (e) => { calm = e.matches; });

  /* ---- sound: everything is made here, and nothing is made until it is asked for */
  function speaker() {
    const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return null;
    const a = new Audio(), out = a.createGain(); out.gain.value = .3; out.connect(a.destination);
    const len = a.sampleRate, noise = a.createBuffer(1, len, len), d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const env = (vol, dur, at) => { const g = a.createGain(), t = a.currentTime + at; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur); g.connect(out); return g; };
    const tone = (f, dur, vol = .4, type = "sine", to = f, at = 0) => { const o = a.createOscillator(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); o.connect(env(vol, dur, at)); o.start(t); o.stop(t + dur + .02); };
    const hiss = (f, dur, vol = .4, q = 1, at = 0, type = "bandpass") => { const s = a.createBufferSource(), l = a.createBiquadFilter(); s.buffer = noise; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; s.connect(l); l.connect(env(vol, dur, at)); s.start(a.currentTime + at); s.stop(a.currentTime + at + dur + .02); };
    const loop = (f, q, type) => { const s = a.createBufferSource(), l = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l); l.connect(g); g.connect(out); s.start(); return g.gain; };
    const steam = loop(3200, .6, "bandpass"), room = loop(110, 1, "lowpass");
    const bed = () => { const me = G.me; let near = 0; window.WORKS.jets.forEach((j, i) => { if (R.jetOn(i)) near = Math.max(near, 1 - Math.hypot(j.x - me.x, j.z - me.z) / 14); }); steam.setTargetAtTime(near * .5, a.currentTime, .1); room.setTargetAtTime(G.phase === "ride" ? 1.2 : .55, a.currentTime, .3); };
    /* The voice: that of the browser if there is one; if not, a murmur in its place. */
    const talk = (text) => {
      const s = window.speechSynthesis, v = s ? s.getVoices().filter((x) => /^en/i.test(x.lang)) : [];
      if (v.length) { const w = new window.SpeechSynthesisUtterance(text); w.voice = v.find((x) => /female|samantha|victoria|zira|aria|libby/i.test(x.name)) || v[0]; w.rate = .95; w.pitch = .95; s.cancel(); s.speak(w); return; }
      let at = 0; for (const word of text.split(" ")) { const n = Math.max(1, Math.round(word.length / 3)); for (let i = 0; i < n; i++) { const f = 190 + (word.charCodeAt(i) % 7) * 9; tone(f, .11, .16, "sawtooth", f * .94, at); tone(f * 3.6, .1, .06, "sine", f * 3, at); at += .12; } at += .05; }
    };
    const PLAY = {
      menuOpen: () => tone(620, .06, .25, "square"), menuMove: () => tone(740, .05, .22, "square"), menuTake: () => { tone(520, .05, .25, "square"); tone(880, .08, .2, "square", 880, .05); }, empty: () => tone(180, .05, .3, "square"),
      bar: () => hiss(700, .16, .35, .8), knock: () => { tone(150, .14, .7, "triangle", 70); hiss(900, .1, .5); }, break: () => { tone(120, .3, .8, "triangle", 50); hiss(1400, .4, .6); }, foam: () => hiss(2400, .2, .45, .7), splat: () => tone(260, .08, .3, "sine", 120), plugged: () => { hiss(500, .5, .5); tone(300, .3, .3, "sine", 90); },
      driver: () => { tone(210, .09, .8, "square", 60); hiss(3000, .06, .6); }, latch: () => { tone(1240, .5, .4, "triangle", 1180); hiss(2500, .15, .5); }, rods: () => hiss(1100, .18, .3), earth: () => { hiss(5000, .5, .8, .4); tone(90, .5, .6, "sawtooth", 40); }, clink: () => tone(1900, .16, .3, "triangle"),
      reload: () => { tone(320, .05, .3, "square"); tone(260, .06, .3, "square", 260, 1.25); }, pick: () => { tone(660, .07, .3, "triangle"); tone(990, .12, .3, "triangle", 990, .07); }, power: () => { tone(60, 1.6, .8, "sawtooth", 100); tone(900, .1, .4, "square"); }, charge: () => { if (Math.random() < .12) tone(430 + G.energy * 3, .07, .16); },
      zap: () => { hiss(4200, .24, .9, .5); tone(110, .2, .7, "sawtooth", 55); }, hurt: () => tone(130, .16, .6, "triangle", 80), dead: () => tone(220, 2.4, .5, "sine", 60), jump: () => hiss(500, .08, .15), land: () => tone(90, .12, .6, "sine", 50), crash: () => { tone(70, .7, 1, "triangle", 30); hiss(300, .6, .8); }, quake: () => { hiss(90, 2.4, 1.6, .7, 0, "lowpass"); tone(44, 2, .9, "triangle", 30); },
      slide: () => hiss(420, .7, .4, 1.4), gate: () => hiss(900, .5, .5, 2), bridge: () => { hiss(300, 3, .7); tone(70, 3, .4, "sawtooth", 50); }, hoist: () => tone(50, 8, .5, "sawtooth", 78), torch: () => tone(1500, .025, .3, "square"), suit: () => { tone(110, .5, .5, "triangle", 220); tone(440, .3, .3, "sine", 660, .5); }, done: () => [440, 554, 660].forEach((f, i) => tone(f, 1.6, .22, "sine", f, i * .18)),
      step: () => hiss(240 + Math.random() * 90, .07, .28, 1.2), voice: () => talk(G.said.text),
    };
    return { play: (name) => PLAY[name] && PLAY[name](), bed, hush: () => { a.suspend(); window.speechSynthesis?.cancel(); }, wake: () => a.resume(), on: true };
  }
  function setSound(on) {
    if (on && !sound) sound = speaker(); if (!sound) return;
    sound.on = on; if (on) sound.wake(); else sound.hush(); $("sound").setAttribute("aria-pressed", String(on));
  }

  /* ---- what the visitor does */
  function enter() { if (G.phase === "ride") R.skip(); else if (G.phase === "dead") { if (G.t - G.ended > .5) R.again(); } else if (G.phase === "done") restart(); else return false; return true; }
  function restart() { G = R.reset(); S.clear?.(); walked = 0; held.clear(); }
  function press() { if (enter()) return; fired = G.t; R.fire(); }
  const DO = {
    torch: R.torch, reload: () => R.reload(), fire: press, restart, sound: () => setSound(!(sound && sound.on)), cancel: R.cancel, enter,
    look: () => { if (document.pointerLockElement) document.exitPointerLock(); else glass.requestPointerLock?.()?.catch?.(() => {}); },
    ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => ["column" + n, () => R.choose(n - 1)])),
  };
  const KEYS = { w: "ahead", ArrowUp: "ahead", s: "back", ArrowDown: "back", a: "left", d: "right", ArrowLeft: "turnLeft", ArrowRight: "turnRight", PageUp: "up", PageDown: "down", " ": "jump", e: "use", x: "fire", Enter: "fire" };
  const TAPS = { f: "torch", r: "reload", m: "sound", l: "look", Escape: "cancel", 1: "column1", 2: "column2", 3: "column3", 4: "column4", 5: "column5" };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, own = e.target?.closest?.("a, button, summary");
    if (own && (k === "Enter" || k === " ")) return;                          /* a focused button keeps its own keys */
    if (KEYS[k]) { e.preventDefault(); if (!e.repeat) { held.add(KEYS[k]); if (KEYS[k] === "fire") press(); } }
    else if (TAPS[k]) { if (e.repeat) return; if (k !== "Escape") e.preventDefault(); DO[TAPS[k]](); }
  });
  window.addEventListener("keyup", (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (KEYS[k]) held.delete(KEYS[k]); });
  window.addEventListener("blur", () => { held.clear(); tap = null; });

  const place = (e) => { const r = glass.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  glass.addEventListener("pointerdown", (e) => {
    if (e.button) return; glass.focus?.({ preventScroll: true }); if (document.pointerLockElement === glass) { held.add("fire"); press(); return; }
    glass.setPointerCapture?.(e.pointerId); tap = { ...place(e), id: e.pointerId, far: 0, px: e.clientX, py: e.clientY };
  });
  glass.addEventListener("pointermove", (e) => {
    const locked = document.pointerLockElement === glass; if (!locked && (!tap || tap.id !== e.pointerId)) return;
    const dx = locked ? e.movementX : e.clientX - tap.px, dy = locked ? e.movementY : e.clientY - tap.py; if (tap) { tap.px = e.clientX; tap.py = e.clientY; tap.far += Math.abs(dx) + Math.abs(dy); }
    if (locked || tap.far > 6) { const k = locked ? .0024 : -2.2 / Math.max(300, box.h); turn += dx * k; tilt -= dy * k; }
  });
  glass.addEventListener("pointerup", (e) => {
    if (document.pointerLockElement === glass) { held.delete("fire"); return; } const p = tap; tap = null; if (!p || p.far > 6 || enter()) return;
    const on = H.hit(p.x, p.y, box.w, u);
    if (on?.lamp) return R.torch(); if (on?.tool) { G.menu.id = on.tool; return R.fire(); } if (on?.column >= 0) return R.choose(on.column);
    R.fire(G.menu ? undefined : S.toward(p.x / box.w * 2 - 1, 1 - p.y / box.h * 2));
  });
  glass.addEventListener("pointercancel", () => { tap = null; });
  glass.addEventListener("contextmenu", (e) => e.preventDefault());
  for (const b of document.querySelectorAll("[data-do]")) b.addEventListener("click", () => DO[b.getAttribute("data-do")]());
  for (const b of document.querySelectorAll("[data-hold]")) {
    const k = b.getAttribute("data-hold"), off = () => held.delete(k);
    b.addEventListener("pointerdown", (e) => { if (e.button) return; b.setPointerCapture?.(e.pointerId); held.add(k); if (k === "fire") press(); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) b.addEventListener(t, off);
    b.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); held.add(k); if (k === "fire") press(); } }); b.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") off(); });
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  /* ---- the loop */
  function size() {
    const r = stage.getBoundingClientRect(), ratio = Math.min(2, window.devicePixelRatio || 1); box = { w: Math.max(1, r.width), h: Math.max(1, r.height) }; u = H.scale(box.w, box.h);
    glass.width = Math.round(box.w * ratio); glass.height = Math.round(box.h * ratio); if (ready) S.resize(box.w, box.h, Math.min(1.5, ratio)); if (frozen) show(0);
  }
  function show(dt) {
    const ratio = glass.width / box.w; let veil = "0,0,0,0";
    if (ready) { const s = S.render(dt, { calm }); if (G.phase === "ride") veil = `0,0,0,${calm ? 1 : 1 - s.dark}`; else if (G.phase === "dead") veil = "120,0,0,.45"; else if (s.bright) veil = `236,240,232,${(s.bright * .72).toFixed(3)}`; else if (G.hurt > 0 && !calm) veil = `160,0,0,${(G.hurt * .22).toFixed(3)}`; }
    if (G.phase === "done") veil = "10,14,14,.82"; $("veil").style.background = `rgba(${veil})`;
    H.draw(ctx, glass.width, glass.height, u * ratio, calm);
  }
  const finger = window.matchMedia("(pointer: coarse)").matches;             /* a phone has no keys to name */
  const FINGER = [[/Enter skips the ride/, "the button skips the ride"], [/Press Enter/, "Press the button"], [/with W A S D/, "with the arrows"], [/^E: /, "Hand: "], [/click or X takes it/, "a tap on the picture takes it"], [/ Esc closes\./, ""], [/Click or X/, "Tap the picture"], [/and click/, "and tap the picture"], [/: Space\./, ", with Jump."], [/Space jumps/, "Jump clears"]];
  function words() {
    let now = R.goal(); if (finger) for (const [a, b] of FINGER) now = now.replace(a, b); if (now !== goal) { goal = now; $("status").textContent = now; }
    if (G.said && G.said.t !== lit) { lit = G.said.t; $("live").textContent = "Suit: " + G.said.text; }
    const col = G.menu ? G.menu.column : -1; for (let i = 0; i < 5; i++) { const b = $("col" + (i + 1)), on = String(col === i); if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on); }
    const text = { ride: "Skip the ride", dead: "Try again", done: "Walk it again" }[G.phase]; $("next").hidden = !text; if (text && $("next").textContent !== text) $("next").textContent = text;
  }
  function tick(dt) {
    const on = (k) => (held.has(k) ? 1 : 0), again = on("fire") && !G.menu && G.hand === "foam" && G.t - fired > .28;
    turn += (on("turnRight") - on("turnLeft")) * 2 * dt; tilt += (on("up") - on("down")) * 1.4 * dt;
    R.step(dt, { ahead: on("ahead") - on("back"), side: on("right") - on("left"), jump: on("jump"), use: on("use"), fire: again, turn, tilt }); turn = tilt = 0;
    for (const e of G.events.splice(0)) { if (ready) S.happen(e); if (sound?.on) sound.play(e.name); }
    if (G.me.walked - walked > 2) { walked = G.me.walked; if (G.me.ground && sound?.on) sound.play("step"); } if (sound?.on) sound.bed();
  }
  function loop(now) {
    window.requestAnimationFrame(loop); const ms = now - last; last = now; if (frozen) return;
    let dt = Math.min(.25, Math.max(0, ms / 1000)); const all = dt; while (dt > .0001) { const part = Math.min(dt, 1 / 60); tick(part); dt -= part; }
    show(all); words();
    if (ms > 45 && ms < 400) { if (++slow > 30 && S.scale > .5) { slow = 0; S.scale = S.scale * .75; size(); } } else slow = Math.max(0, slow - .5);   /* a slow machine gets a smaller picture */
  }
  function light() {
    try { ready = S.init($("scene")) !== false; } catch (err) { ready = false; console.warn(err); }
    if (!ready) { $("wait").textContent = "This browser cannot draw the works: it needs WebGL."; } $("wait").hidden = ready; size();
  }
  function start() {
    const c = $("scene"); c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; }); c.addEventListener("webglcontextrestored", light);
    light(); last = window.performance.now(); window.requestAnimationFrame(loop);
  }
  window.addEventListener("resize", size); window.ResizeObserver && new window.ResizeObserver(size).observe(stage);
  size(); words(); window.setTimeout(start, 30);                              /* let the first words be painted before the light is worked out */

  /* For the tests and the captures; not part of the display. */
  window.CARAPACE = { get G() { return G; }, R, tick, words, show, size, press, held, freeze: (v = true) => { frozen = v; }, calm: (v) => { calm = v; }, get ready() { return ready; }, get u() { return u; }, get box() { return box; } };
})();
