"use strict";
/* CAPARRUT: the page. It performs the lines of story.js with the face, the voice and the ship.
   All times are the tribute's: no video could be measured. */
(() => {
  const $ = (id) => document.getElementById(id), { REST, LOOKS } = FACE;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), slim = matchMedia("(max-width: 700px)");
  const VIEWS = ["monitor", "window", "bridge", "console"], KEYS = [["moon", "MOON"], ["suns", "SUNS"], ["world", "WORLD"], ["ring", "RING"]];
  const PICTURES = { flat: "flat tones", plain: "plain", edge: "grey edge", blue: "blue field", ring: "blue ring" };
  const SIZES = [[364, 324], [292, 260], [218, 194], [164, 146]]; // the picture gets smaller on a slow machine
  const FPS = 25, PASS = 1.7;

  let mind, view = "monitor", picture = "flat", queue = [], current = null, waiting = 0, spoken = "", whole = "", done = true;
  let mood = "rest", gaze = [0, 0], lamp = 1, lampTo = 1, bars = false, shut = false, act = null, clock = 0, pose = { ...REST }, blink = 3, dart = [0, 0, 2];
  let rise = 0, slide = 0, drift = 0, driftTo = 0, shake = 0, passed = 0, tier = slim.matches ? 1 : 0, slow = 0, frozen = false, random = Math.random, face = null, voice = null, dirty = true;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  /* ---- performing a line: words, waits and directions, one after another ---- */
  const TIMED = { wink: .7, tongue: 1, nod: 1 };
  function perform(line, mine = null) {
    finish(); if (!line) return;
    whole = STORY.words(line); queue = STORY.script(line); spoken = ""; done = false; mood = mind.S.patience < 2 ? "cross" : "rest"; gaze = [0, 0]; shut = false; waiting = .16;
    if (mine) say2("mine", mine); if (whole) say2("", whole);
    $("you").textContent = mine ? `You: ${mine}` : ""; $("live").textContent = whole; caption();
  }
  function say2(cls, text) { $("said").append(el("li", cls, text)); }
  function caption() { $("caption").replaceChildren(...(spoken ? [el("span", "", spoken)] : [])); }
  function direct([op, a, b]) {
    switch (op) {
      case "wait": waiting = calm.matches ? Math.min(a, .5) : a; break;
      case "mood": mood = a; break;
      case "look": gaze = [a, b]; break;
      case "shut": shut = true; break;
      case "wake": shut = false; if (bars) { bars = false; dirty = true; } break;
      case "lamp": lampTo = a === "on" ? 1 : 0; break;
      case "bars": bars = true; dirty = true; voice?.blip(1000, 1000, .5, .05, "sine"); break;
      case "view": open(a); break;
      case "next": next(); break;
      case "ship": if (a === "turn") driftTo += 95; else if (a === "brake") driftTo += 6; else shake = .8; voice?.blip(90, 55, .9, .2, "sine"); break;
      default: act = { op, t: 0 };
    }
  }
  function speakOn(dt) {
    while (dt > 0 && !done) {
      if (waiting > 0) { const d = Math.min(waiting, dt); waiting -= d; dt -= d; continue; }
      if (current) {
        if (calm.matches) current.t = current.track.end; else { const d = Math.min(dt, current.track.end - current.t); current.t += d; dt -= d; }
        const s = current.track.sounds.findLast((x) => x.at <= current.t), to = current.t >= current.track.end ? current.text.length : current.text.indexOf(" ", s?.char ?? 0);
        const seen = current.before + current.text.slice(0, to < 0 ? undefined : to); if (seen !== spoken) { spoken = seen; caption(); }
        if (current.t >= current.track.end) current = null; else return;
        continue;
      }
      const token = queue.shift(); if (!token) { ended(); return; }
      if (token[0] === "say") { const text = token[1], long = !calm.matches && spoken.length > 105; current = { text, t: 0, track: VOICE.read(text), before: spoken && !long ? `${spoken} ` : "" }; voice?.speak(text, current.track); }
      else direct(token);
    }
  }
  /** The rest of a line at once. */
  function finish() {
    if (done) return; voice?.stop(); current = null; waiting = 0; for (const t of queue) if (t[0] === "say") continue; else if (t[0] !== "wait") direct(t); waiting = 0; queue = []; spoken = whole; caption(); ended();
  }
  function ended() { done = true; shut = false; refresh(); }

  /* ---- what the visitor can do ---- */
  function send(text) { text = text.trim(); if (!text) return; const line = mind.say(text); refresh(true); perform(line, text); dirty = true; }
  function refresh(quick = false) {
    const running = mind.S.running; $("deck").classList.toggle("running", running); if (quick) return;
    const ideas = mind.suggest(), held = [...$("chips").children].indexOf(document.activeElement); $("line").placeholder = ideas[0]; $("goal").textContent = mind.goal();
    $("chips").replaceChildren(...ideas.map((q) => { const b = el("button", "", q); b.type = "button"; b.addEventListener("click", () => { send(q); }); return b; })); if (held >= 0) $("chips").children[Math.min(held, ideas.length - 1)].focus({ preventScroll: true });
    $("notes").replaceChildren(...mind.notes().map((n) => el("li", "", n)));
    const over = mind.S.act === "end"; if (over && $("report").hidden) { $("entries").replaceChildren(...mind.report().flatMap(([k, v]) => [el("dt", "", k), el("dd", "", v)])); } $("report").hidden = !over;
    dirty = true;
  }
  function open(name) {
    if (!VIEWS.includes(name)) return; const inside = $("stage").contains(document.activeElement); view = name; dirty = true; if (name === "window") mind.S.looked = true;
    for (const v of VIEWS) { $(v).hidden = v !== name; $(`tab-${v}`).setAttribute("aria-selected", String(v === name)); } if (inside) $("line").focus({ preventScroll: true });
  }
  function next(name) { const names = Object.keys(PICTURES); picture = name ?? names[(names.indexOf(picture) + 1) % names.length]; $("picture").textContent = `Picture: ${PICTURES[picture]}`; const lens = picture === "ring"; $("set").classList.toggle("ring", lens); $("case").innerHTML = lens ? SHIP.lens() : SHIP.monitor(); dirty = true; }
  function press(which) {
    if (which === "start") { const was = mind.S.running, line = mind.start(); if (!was && mind.S.running) { passed = 0; slide = calm.matches ? 0 : .8; voice?.blip(140, 900, .7, .2, "sawtooth"); if (document.activeElement === $("start")) $("stop").focus({ preventScroll: true }); } refresh(true); perform(line, "START"); }
    else { const line = mind.stop() ?? "We have stopped. {wait .5} We have stopped very well."; slide = 0; voice?.blip(300, 60, .5, .25, "sine"); shake = calm.matches ? 0 : .35; refresh(true); perform(line, "STOP"); }
    dirty = true;
  }
  function ask(key) { const { lit, line } = mind.ask(key), b = [...$("keys").children].find((x) => x.dataset.key === key); if (lit) { b.dataset.lit = lit; b.querySelector(".verdict").innerHTML = verdict(lit); b.setAttribute("aria-label", `${key}: ${lit === "yes" ? "green, right" : "red, wrong"}`); voice?.blip(lit === "yes" ? 880 : 180, lit === "yes" ? 880 : 150, .25, .12, "square"); } perform(line, `${key[0].toUpperCase()}${key.slice(1)}?`); }
  const verdict = (lit) => SHIP.svg(lit === "yes" ? 22 * 2 : 16 * 2, 20, SHIP.tape(lit === "yes" ? "YES" : "NO", 0, 0, 2, lit === "yes" ? "#0d5c3c" : "#8e1a2c"));

  function begin() {
    mind = STORY.create(random); mood = "rest"; bars = false; lamp = lampTo = 1; rise = 0; act = null; $("said").replaceChildren(); $("report").hidden = true;
    $("keys").replaceChildren(...KEYS.map(([key, name]) => { const b = el("button"); b.type = "button"; b.dataset.key = key; b.setAttribute("aria-label", `Ask the console: ${key}`); b.innerHTML = `<span class="strips">${key === "moon" ? SHIP.fan() : SHIP.block()}</span><span class="tapes">${SHIP.svg((name.length * 6 + 4) * 2, 20, SHIP.tape(name, 0, 0, 2))}<span class="verdict"></span></span>`; b.addEventListener("click", () => ask(key)); return b; }));
    open("monitor"); refresh(); perform(STORY.FIRST);
  }

  /* ---- the face: where every part wants to be now ---- */
  const MOODS = { rest: {}, cross: { knit: .9, browL: -.15, browR: -.15, lids: .24, smile: -.55, pitch: .05 }, proud: { browL: .55, browR: .55, lids: .3, smile: .3, pitch: -.1 }, doubt: { browL: 1, browR: -.1, smile: -.4, roll: .07, lids: .08 }, shy: { lids: .2, smile: .4, pitch: .1, browL: .4, browR: .4, knit: .4, yaw: .12 }, hurt: { knit: .7, browL: .7, browR: .7, smile: -.9, lids: .22, pitch: .06 }, far: { browL: .4, browR: .4 }, smile: { smile: 1, lids: .16, browL: .3, browR: .3 } };
  function target(dt) {
    const m = MOODS[mood] ?? {}, still = calm.matches, sway = still ? 0 : 1, t = clock;
    const p = { ...REST, ...m }; delete p.lids; let lids = m.lids ?? (mind.S.patience < 3 ? .12 : 0);
    p.yaw = (m.yaw ?? 0) + gaze[0] * .3 + sway * (.045 * Math.sin(t * .61) + .03 * Math.sin(t * 1.37 + 1)); p.pitch = (m.pitch ?? 0) - gaze[1] * .16 + sway * .03 * Math.sin(t * .83 + 2); p.roll = (m.roll ?? 0) + sway * .022 * Math.sin(t * .47);
    if (!still && (dart[2] -= dt) < 0) dart = random() < .55 ? [0, 0, 1 + random() * 2.4] : [(random() - .5) * .5, (random() - .5) * .3, .4 + random() * .8];
    p.gazeX = gaze[0] * .8 + dart[0] - p.yaw * .5; p.gazeY = gaze[1] * .8 + dart[1];
    if (current && !still) { const [o, w, r] = VOICE.shape(current.track, current.t); p.open = o; p.wide = w; p.round = r; p.pitch += .03 * o; p.browL += .12 * Math.sin(current.t * 2.2); p.browR += .1 * Math.sin(current.t * 2.2 + .6); }
    let l = lids, r = lids; if (!still) { if ((blink -= dt) < -.15) blink = 2.2 + random() * 3.6; if (blink < 0) l = r = 1; }
    if (shut) l = r = 1;
    if (act) { act.t += dt; const k = act.t / TIMED[act.op]; if (k >= 1) act = null; else if (act.op === "wink") { r = 1; p.smile = .5; p.browR = -.3; } else if (act.op === "tongue") { p.tongue = 1; p.open = .75; p.wide = .2; } else if (act.op === "nod") p.pitch += .2 * Math.sin(k * 12.6); }
    p.lidL = l; p.lidR = r; p.y = -.04; if (picture === "ring") { p.roll -= .16; p.near = .85; p.y = 0; }
    return p;
  }
  function move(dt) {
    const p = target(dt), hard = calm.matches || dt > .4; for (const k in pose) { const rate = /lid/.test(k) ? 38 : /open|wide|round/.test(k) ? 30 : /gaze/.test(k) ? 22 : 7; pose[k] += (p[k] - pose[k]) * (hard ? 1 : 1 - Math.exp(-rate * dt)); }
    const ease = (v, to, rate) => hard ? to : v + (to - v) * (1 - Math.exp(-rate * dt)); lamp = ease(lamp, lampTo, 9); drift = ease(drift, driftTo, 1.8); shake = Math.max(0, shake - dt);
    rise = ease(rise, mind.S.act === "moon" ? Math.min(1, mind.S.clues.length / STORY.NEED) : .35, 1.1);
    if (mind.S.running) { const every = calm.matches ? PASS * 2 : PASS; passed += dt; if (passed > every) { passed -= every; mind.pass(); voice?.blip(420, 300, .12, .06); } const k = passed / every; slide = calm.matches ? 0 : k < .22 ? 1.0 * (1 - k / .22) ** 2 : k > .82 ? -1.0 * ((k - .82) / .18) ** 2 : 0; }
  }

  /* ---- painting: one drawing of the head for the screen that is open ---- */
  const fit = (c, w, h) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c.getContext("2d"); };
  function paint() {
    const [W, H] = SIZES[tier];
    if (view === "monitor") {
      const g = fit($("glass"), W, H); if (bars) { g.canvas.width = 728; g.canvas.height = 648; SHIP.bars(g, 728, 648); return; }
      if (lamp < .01) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); } else g.drawImage(face.draw(pose, picture, W, H, lamp, Math.floor(clock * FPS)), 0, 0);
    } else if (view === "window") {
      const g = fit($("sky"), 900, 657); SHIP.stars(g, 900, 657, drift + (shake ? Math.sin(clock * 60) * 2 : 0)); if (lamp < .01 || bars) return;
      /* a mirror: what the face does to its left, the moon does to ours */
      const w = Math.round(H * .9 * 300 / 219), h = Math.round(H * .9), c = face.draw({ ...pose, near: 1.23, y: -1.26 + rise * .47 }, "moon", w, h, lamp, 0);
      g.globalCompositeOperation = "source-over"; const top = 657 * (.7 - rise * .27); g.fillStyle = "#000"; g.beginPath(); g.ellipse(450, top + 330, 205, 330, 0, 0, 7); g.fill(); g.globalCompositeOperation = "lighter"; g.save(); g.scale(-1, 1); g.drawImage(c, -900, 0, 900, 657); g.restore();
    } else if (view === "bridge") {
      const g = fit($("small"), 180, 160); if (bars) SHIP.bars(g, 180, 160); else if (lamp < .01) { g.fillStyle = "#000"; g.fillRect(0, 0, 180, 160); } else g.drawImage(face.draw(pose, "plain", 180, 160, lamp, 0), 0, 0);
      const p = fit($("place"), 734, 282), at = mind.passing(); SHIP.place(p, 734, 282, at === null ? null : STORY.PLACES[at], slide, at ?? 0);
      $("place").setAttribute("aria-label", at === null ? "Screen of the far-away box: nowhere in particular" : `Screen of the far-away box: ${STORY.describe(STORY.PLACES[at])}`);
      const n = $("needle"); if (n) n.setAttribute("transform", `rotate(${mind.S.running ? -70 + (mind.S.step % 8) * 20 : at === null ? -70 : -70 + at * 20} 529 616)`);
    }
  }
  function step(dt) {
    clock += dt; const talking = !done; speakOn(dt); move(dt);
    /* at rest with less motion asked for, nothing changes, so nothing is drawn */
    if (!calm.matches || dirty || talking || act || mind.S.running || Math.abs(lamp - lampTo) > .01) { dirty = false; paint(); }
  }

  /* ---- controls ---- */
  $("box").addEventListener("submit", (e) => { e.preventDefault(); const f = $("line"), text = f.value; if (text.trim()) { f.value = ""; send(text); } else if (!done && !mind.S.running) finish(); else send(f.placeholder); });
  $("poke").addEventListener("click", () => { act = null; perform(mind.poke()); });
  $("caption").addEventListener("click", finish);
  $("start").addEventListener("click", () => press("start")); $("stop").addEventListener("click", () => press("stop"));
  $("picture").addEventListener("click", () => { next(); open("monitor"); });
  $("sound").addEventListener("click", () => { if (voice) { voice.stop(); voice.close(); voice = null; } else { const ctx = new AudioContext(); voice = { ...VOICE.create(ctx), close: () => ctx.close() }; if (current) voice.speak(current.text, current.track); } $("sound").setAttribute("aria-pressed", String(!!voice)); });
  $("again").addEventListener("click", () => { finish(); begin(); $("line").focus({ preventScroll: true }); });
  for (const v of VIEWS) $(`tab-${v}`).addEventListener("click", () => open(v));
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const n = /^F([1-4])$/.exec(e.key);
    if (n) { e.preventDefault(); open(VIEWS[n[1] - 1]); } else if (e.key === "Escape") open("monitor");
    else if (e.key.length === 1 && e.key !== " " && document.activeElement !== $("line")) $("line").focus({ preventScroll: true }); // the letter itself lands in the field
  });
  calm.addEventListener("change", () => { dirty = true; }); addEventListener("resize", () => { dirty = true; });

  face = FACE.create() ?? FACE.sprites("face.webp", () => { dirty = true; });
  $("room").innerHTML = SHIP.bridge(); next("flat"); begin(); $("line").focus({ preventScroll: true });
  let last = 0, saved = 0;
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop); if (frozen) return; const gap = now - (last || now); last = now; saved += gap; if (saved < 1000 / FPS - 4 && last) return;
    /* pictures that take long to come out: use a smaller one */
    slow = gap > 70 ? slow + 1 : Math.max(0, slow - .25); if (slow > 6 && tier < SIZES.length - 1) { tier++; slow = 0; }
    const dt = Math.min(saved / 1000, .25); saved = 0; step(dt);
  });
  document.fonts?.ready.then(() => { dirty = true; });

  /* for the test and the captures, not part of the fiction */
  window.CAPARRUT = { get mind() { return mind; }, get view() { return view; }, get done() { return done; }, get bars() { return bars; }, get pose() { return pose; }, get picture() { return picture; }, get tier() { return tier; }, open, next, send, press, ask, finish, step, perform,
    freeze(t = 0, seed = 5) { frozen = true; let n = seed; random = () => (n = (n * 16807) % 2147483647) / 2147483647; clock = t; blink = 9; dart = [0, 0, 99]; tier = 0; },
    pose_(p, l = picture) { finish(); if (l !== picture) next(l); Object.assign(pose, REST, p); paint(); } };
})();
