/* BASTAIX: the clock, the picture, the keys and the sound. */
const BASTAIX = (() => {
  const { clamp, mix, ease } = KIT, { LINK, HABITS, ASK } = STORY, $ = (id) => document.getElementById(id);
  const quiet = matchMedia("(prefers-reduced-motion: reduce)"), slim = matchMedia("(max-width: 700px)"), view = $("view"), c = view.getContext("2d");
  let S = STORY.fresh(), held = false, last = 0, dirty = true, keysDown = new Set();
  const still = () => quiet.matches;

  /* ---- words ---- */
  const say = (text, seconds = 2 + text.length * .062) => { S.sub = text; S.subFor = seconds; $("sub").textContent = text ? `BASTAIX: ${text}` : ""; $("sub").hidden = !text; };
  const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  const WORDS = {
    open: ["Get Elna Roure out of the storm.", "She is alone on the roof of the weir house. This is the machine that will carry her, and it does not know you yet."],
    close: ["The hatch closes.", ""],
    link: ["The machine is linking to you.", "Its habits are written on the screen. The third one is still empty."],
    walk: () => S.ask ? ["Answer the machine.", "↑ or ↓, or press the one you want. If the ring runs out, it decides by itself."] : [S.rider ? `Carry Elna to the bank: ${Math.max(0, Math.ceil(STORY.FORD + 10 - S.at))} m.` : `Walk to the weir house: ${Math.max(0, Math.ceil(STORY.HOUSE - S.at))} m.`, "Keep the light mark inside the ring: lean against the wind with ← →, or stand still until the gust has passed."],
    house: ["Elna steps onto the hand.", ""],
    hit: ["The river brings a tree.", ""],
    broken: () => S.ask ? ["Answer the machine.", "↑ or ↓, or press the one you want."] : [S.pulls ? `Pull the handle ${3 - S.pulls} more time${S.pulls === 2 ? "" : "s"}.` : "Pull the handle three times to leave.", "Elna is already on the stones and holds out her arm."],
    down: ["The hatch opens.", ""], out: ["You are out, and so is she.", "Mind the step."],
    end: () => ["Habit three is learnt.", STORY.ending(S)]
  };
  const DO = { open: "Close the hatch", close: "Wait", link: "Go on", house: "Wait", hit: "Wait", down: "Wait", out: "Step out", end: "Walk it again" };
  const label = () => S.ask ? S.ask.step === "chosen" ? "Listen" : "Answer above" : S.phase === "walk" ? S.walking ? "Stand still" : "Walk" : S.phase === "broken" ? "Pull the handle" : DO[S.phase];
  const lines = () => { /* what the link has written: [head, text, colour] */
    const t = S.t, white = "#e0e0e0", new_ = "#d8c000", soft = "#cdbd3e", out = [], add = (n, text, fresh) => out.push([`HABIT ${n} - `, text, fresh ? new_ : white, fresh ? soft : white]);
    if (S.phase === "end") { add(1, HABITS[0]); add(2, HABITS[1] + ": ELNA ROURE IS HOME"); if (t > 1.2) add(3, STORY.habit(S.answers, S.silent), true); return out; }
    if (S.phase !== "link" && !(S.phase === "walk" && S.linked && S.clock - S.linked < .6)) return out; const k = S.phase === "walk" ? 99 : t;
    if (k >= LINK.line1 && !(k >= LINK.dark && k < LINK.again)) add(1, HABITS[0], k < LINK.line2); if (k >= LINK.line2 && !(k >= LINK.longer - .12 && k < LINK.longer)) add(2, HABITS[1] + (k >= LINK.longer ? HABITS[2] : ""), k < LINK.line3); if (k >= LINK.line3) add(3, HABITS[3], true); return out;
  };
  const words = () => {
    const w = WORDS[S.phase], [goal, note] = typeof w === "function" ? w() : w; put("goal", goal); put("note", note); put("do", label()); const wait = Boolean(S.ask) || label() === "Wait"; $("do").classList.toggle("wait", wait); $("do").setAttribute("aria-disabled", String(wait));
    const steer = S.phase === "walk" && !S.ask; for (const id of ["left", "right"]) if ($(id).hidden === steer) { if (!steer && document.activeElement === $(id)) $("do").focus({ preventScroll: true }); $(id).hidden = !steer; }
    const early = ["open", "link"].includes(S.phase); if ($("skip").hidden === early) { if (!early && document.activeElement === $("skip")) $("do").focus({ preventScroll: true }); $("skip").hidden = !early; }
    $("pull").hidden = !(S.phase === "broken" && !S.ask); [...$("pull").querySelectorAll("i")].forEach((e, i) => e.classList.toggle("on", i < S.pulls));
    const tab = { close: "open", house: "walk", hit: "broken", down: "broken", out: "broken", end: "link", walk: S.at >= STORY.FORD - 12 ? "broken" : "walk" }[S.phase] ?? S.phase; for (const n of ["open", "link", "walk", "broken"]) $(`tab-${n}`).setAttribute("aria-selected", String(n === tab));
    const all = lines().map(([a, b]) => a + b), list = $("lines"); if (list.dataset.now !== all.join("|")) { list.dataset.now = all.join("|"); list.replaceChildren(...all.map((s) => { const li = document.createElement("li"); li.textContent = s; return li; })); }
  };

  /* ---- questions ---- */
  const ask = (id) => { const q = ASK[id]; S.ask = { id, t: 0, step: "sweep" }; S.walking = false; S.lean = 0; say(q.say, 60); q.answers.forEach(([, text], i) => { const b = $(`answer-${i}`); b.querySelector("span").textContent = text; b.className = ""; b.disabled = true; }); $("ask").className = "sweep"; $("ask").hidden = false; sound.blip(520); };
  const choose = (i, silent = false) => {
    const a = S.ask; if (!a || a.step !== "open") return; const q = ASK[a.id], [name] = q.answers[i]; S.answers[a.id] = name; if (silent) S.silent++; a.step = "chosen"; a.t = 0; a.silent = silent; const inside = $("ask").contains(document.activeElement);
    if (inside) $("do").focus({ preventScroll: true }); for (const k of [0, 1]) { const b = $(`answer-${k}`); b.className = k === i ? "mine" : ""; b.disabled = true; } $("ask").className = "chosen"; say(silent ? q.silent : q.reply[name], silent || a.id === "last" ? 9 : undefined); sound.blip(silent ? 300 : 700); if (a.id === "last" && name === "step") { S.stepUp = .01; S.at += 1.5; } words(); dirty = true;
  };
  const asking = (dt) => {
    const a = S.ask; a.t += dt; const sweep = $("sweep").style;
    if (a.step === "sweep") { sweep.width = still() ? "0" : `${clamp(a.t / .3) * 100}%`; if (a.t >= .5) { a.step = "open"; a.t = 0; sweep.width = "0"; $("ask").className = ""; for (const i of [0, 1]) $(`answer-${i}`).disabled = false; if (!document.activeElement?.closest?.(".site-bar")) $("answer-0").focus({ preventScroll: true }); } }
    else if (a.step === "open") { $("ring").querySelector(".left").style.strokeDashoffset = String(clamp(a.t / STORY.RING) * 100); if (a.t >= STORY.RING) choose(0, true); }
    else if (a.t >= 3.5) { $("ask").hidden = true; S.ask = null; if (a.id === "door") enter("house"); words(); }
  };

  /* ---- the way through the parts ---- */
  const enter = (phase) => { S.phase = phase; S.t = 0; S.walking = false; S.lean = 0; if (phase !== "walk") S.gust = null; if (phase === "end") say("Habit three. I think I have it now."); if (phase === "out") say("Mind the step. I can see her hand. Take it."); if (phase === "hit") say("Something is coming down the river."); words(); };
  const start = (seed) => { S = STORY.fresh(seed); $("ask").hidden = true; keysDown.clear(); say("Sit down, driver. Close the hatch, please. It is raining on my papers.", 1e9); words(); dirty = true; };
  const go = (name) => { /* tabs: any part, at once */
    const seed = S.random() * 1e6 | 0; start(seed); if (name === "open") return; say("", 0); if (name === "link") return enter("link"); S.told = []; if (name === "walk") { enter("walk"); return; }
    Object.assign(S, { at: STORY.FORD - 12, rider: true, cover: .6, hull: 4, told: ["fear", "road", "house", "drop"], answers: { fear: "talk", road: "dyke", door: "face", drop: "truth" } }); enter("walk"); S.calm = 99; S.walking = true;
  };
  const press = () => { /* the main button: always the next thing to do */
    dirty = true; if (S.ask) return; const p = S.phase; sound.blip(440);
    if (p === "open") { say("", 0); enter("close"); } else if (p === "link") { const next = [LINK.line1, LINK.again, LINK.line2, LINK.longer, LINK.line3, LINK.end].find((t) => t > S.t + .05); S.t = next ?? LINK.end; } else if (p === "walk") S.walking = !S.walking;
    else if (p === "broken") { S.pulls++; sound.thud(); if (S.pulls >= 3) enter("down"); } else if (p === "out") enter("end"); else if (p === "end") start(S.random() * 1e6 | 0); words();
  };

  const tick = (dt) => {
    S.t += dt; S.clock += dt; if (S.subFor > 0 && (S.subFor -= dt) <= 0) say("", 0); if (S.ask) asking(dt); const t = S.t;
    if (S.phase === "close" && t >= (still() ? .1 : .5)) { sound.thud(); enter("link"); }
    else if (S.phase === "link") { for (const [at, text] of STORY.LINK_TALK) if (t >= at && !S.told.includes(at)) { if (t < at + .5) say(text); S.told.push(at); } if (t >= LINK.end) { S.told = []; S.linked = S.clock; enter("walk"); } }
    else if (S.phase === "walk") {
      if (!S.ask && !S.told.includes("fear") && t > 1.6) { S.told.push("fear"); ask("fear"); }
      else if (!S.ask) {
        const before = Math.floor(S.at / 2.3), event = STORY.walk(S, dt); if (Math.floor(S.at / 2.3) !== before) sound.thud(.5);
        if (event === "gust" && S.answers.fear !== "quiet") say(S.gust.dir > 0 ? "Wind from the left. Lean left." : "Wind from the right. Lean right.", 4); if (event === "fall") { say(["Both hands on the wall. I am up again.", "That one hurt. Stand still when it blows hard.", "I have fallen worse. Slowly now."][S.falls % 3]); sound.thud(1.4); }
        if (event === "road") ask("road"); if (event === "house") ask("door"); if (event === "drop") ask("drop"); if (event === "ford") enter("hit");
      }
    } else if (S.phase === "house") { const face = S.answers.door === "face"; if (t > (face ? 3 : 1.6)) S.rider = true; if (t > (face ? 6.2 : 3.4)) { enter("walk"); S.t = 9; say(face ? "She is on. She says you look young. Walk on, gently." : "Walk on, and keep the hand steady. She did not ask for this."); } }
    else if (S.phase === "hit" && t > 1.4) { if (!S.broken) { S.broken = true; sound.thud(2); } if (t > 2.2) { enter("broken"); ask("last"); } }
    else if (S.phase === "down" && t > 1.6) enter("out");
    if (S.stepUp) S.stepUp = Math.min(1, S.stepUp + dt); sound.set(S); words();
  };

  /* ---- the picture ---- */
  let box = [0, 0, 1920, 1080], scale = 1, light = false, inside, spare, mixed, fine = 1, slow = 0; /* fine: how sharp the outside is; goes down on a slow machine */
  const fit = () => { box = slim.matches ? [330, 0, 1260, 1080] : [0, 0, 1920, 1080]; const w = Math.min(light ? 240 : 1920, Math.max(200, view.clientWidth * Math.min(2, devicePixelRatio || 1))) | 0, h = Math.round(w * box[3] / box[2]); if (view.width !== w || view.height !== h) { view.width = w; view.height = h; } scale = w / box[2]; CABIN.size(scale); dirty = true; };
  const outside = () => { if (fine < 1) c.drawImage(within(), 0, 0, 1920, 1080); else valley(c); };
  const within = () => { const k = (light ? .12 : Math.min(.7, scale)) * fine, w = Math.round(1920 * k), h = Math.round(1080 * k); if (inside?.width !== w) [inside, spare, mixed] = [0, 0, 0].map(() => KIT.canvas(w, h)); const x = inside.getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0); valley(x); return inside; };
  const valley = (x) => {
    const step = S.at / 2.3, moving = S.walking && !still(), hit = S.phase === "hit" ? S.t : 0, shake = still() ? 0 : (S.hurt * 16 + (hit > 1.2 ? Math.max(0, 1 - (hit - 1.2)) * 24 : 0)) * Math.sin(S.clock * 38), flood = S.at < 45 ? .08 : S.answers.road === "water" ? S.at < 140 ? mix(.08, .95, clamp((S.at - 45) / 14)) : .7 : S.at < 140 ? .02 : mix(.1, .78, clamp((S.at - 140) / 70)), house = S.phase === "house" ? S.t / (S.answers.door === "face" ? 6.2 : 3.4) : 0;
    WORLD.draw(x, { at: S.at, t: still() ? 3 : S.clock, look: S.phase === "house" || S.ask?.id === "door" ? -120 * (S.ask ? clamp(S.ask.t * .8) : 1 - ease(house * 2 - 1)) : 0, roll: -S.tilt * .085, bob: (moving ? Math.abs(Math.sin(step * Math.PI)) * -13 : 0) + shake, step, flood, lamp: 1, wind: STORY.wind(S.gust), rider: S.rider && !["broken"].includes(S.phase), waiting: !S.rider && S.at > 30, calm: S.answers.door !== "take" || S.answers.drop === "hold", reach: house ? 1 - Math.abs(house * 2 - 1) : 0, log: S.broken ? 1 : hit ? clamp(hit / 1.4) : 0, still: still(), hand: true });
  };
  const wake = (t) => ({ centre: ease(t / .12), left: ease((t - .1) / .12), right: ease((t - .24) / .14), top: ease((t - .36) / .14), bottom: ease((t - .5) / .14) }); /* as on the trailer: middle first, then the sides, then above */
  const panels = (level, apart, sharp, blocks = 0) => { /* the screen sheet by sheet; apart: distance between its colours; sharp: the sheet without that fault; blocks: coloured blocks and bands of the start */
    within(); const k = inside.width / 1920; if (apart > .8) KIT.split(mixed, inside, spare, apart * k, apart * k * .35);
    if (blocks > 0 && apart > .8) { const x = mixed.getContext("2d"), r = KIT.random(9); x.save(); x.scale(k, k); for (let i = 0; i < 230; i++) { const y = 130 + r() * 930, big = r() > .86; x.globalCompositeOperation = r() > .45 ? "lighter" : "multiply"; x.globalAlpha = blocks * (.2 + r() * .4); x.fillStyle = ["#ff1f5a", "#28e03c", "#2a2cff", "#c01cff", "#10d8c0"][r() * 5 | 0]; const w = big ? 40 + r() * 110 : 60 + r() * 260, a = r() * 1920; x.beginPath(); x.moveTo(a, y); x.lineTo(a + w, y - w * .08 - r() * 12); x.lineTo(a + w * .9, y + (big ? 50 : 7) + r() * 12); x.lineTo(a + 8, y + (big ? 60 : 6)); x.fill(); } x.restore(); }
    for (const [name, shape] of Object.entries(CABIN.PANELS)) { const l = level[name]; KIT.poly(c, shape, "#0a0a0a"); if (l <= 0) continue; c.save(); KIT.path(c, shape); c.clip(); c.globalAlpha = clamp(l); c.drawImage(apart > .8 && name !== sharp ? mixed : inside, 0, 0, 1920, 1080); c.restore(); }
  };
  const write = (t) => { const s = slim.matches, size = s ? 1.6 : 1, wide = s ? 41 : 999; let y = s ? 330 : 388; for (const [head, text, a, b] of lines()) { const x = s ? 372 : 251, rows = [""]; for (const w of text.split(" ")) { const used = rows.length === 1 ? head.length : 0; if ((rows.at(-1) + w).length + used > wide) rows.push(""); rows[rows.length - 1] += w + " "; } KIT.letters(c, head, x, y, a, { weight: 3.7, size }); rows.forEach((r, i) => KIT.letters(c, r, x + (i ? 0 : head.length * KIT.PITCH * size), y + i * 48, b, { weight: 2, size })); y += (s ? 52 : 0) + 72 + (rows.length - 1) * 48; } };
  const rain = (k, t) => { /* green lines of the link */
    c.save(); c.globalCompositeOperation = "lighter"; const r = KIT.random(5); for (let i = 0; i < 30; i++) { const x = r() * 1960 - 20, big = r() > .62, w = big ? 26 + r() * 40 : 6 + r() * 9, len = 420 + r() * 700, v = 500 + r() * 900, y0 = r() * 2600, y = still() ? y0 % 1500 - 200 : (y0 + t * v) % 2600 - 760, from = r(); if (from > k) continue; c.save(); c.translate(x, y); c.scale(w, len / 2); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(225,255,215,1)"); g.addColorStop(.14, "rgba(120,240,120,.95)"); g.addColorStop(.45, "rgba(56,160,64,.62)"); g.addColorStop(1, "rgba(24,90,30,0)"); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
    for (let i = 0; i < 26; i++) { const x = r() * 1920, y = still() ? r() * 1080 : (r() * 1080 + 1080 - t * 60 * (1 + r()) % 1080) % 1080; if (r() > k) continue; KIT.glow(c, x, y, 16, "rgba(90,230,100,.8)", "rgba(40,120,50,0)"); KIT.glow(c, x, y, 5, "rgba(230,255,225,.95)", "rgba(120,240,120,0)"); } c.restore();
  };
  const v = () => ({ tilt: S.tilt, hull: S.hull, cover: S.cover, broken: S.broken, way: S.at / STORY.FORD, wind: S.gust ? STORY.wind(S.gust) || S.gust.dir * .45 * clamp(S.gust.t * 2) : 0, warn: Boolean(S.gust), foot: S.walking ? Math.floor(S.at / 2.3) % 2 : -1, t: S.clock, still: still(), level: 1 });
  const paint = () => {
    const bx = slim.matches && S.phase === "out" ? 460 : box[0], by = box[1], k = v(), t = S.t, hud = (more = {}) => { CABIN.seams(c, { ...k, ...more }); CABIN.hud(c, { ...k, ...more }); }; c.setTransform(scale, 0, 0, scale, -bx * scale, -by * scale); c.globalAlpha = 1;
    if (S.phase === "open") { outside(); CABIN.front(c, k); }
    else if (S.phase === "close") { outside(); CABIN.plateDown(c, still() ? 1 : t / .5); CABIN.hud(c, { ...k, level: .75 * clamp(t * 3), sight: false }); CABIN.front(c, k); }
    else if (S.phase === "link") {
      const up = t < LINK.dark, image = t - LINK.line3, open = ease((t - LINK.lamps + .4) / .4); c.fillStyle = up && t > LINK.line1 ? "#050505" : "#0a0a0a"; c.fillRect(0, 0, 1920, 1080);
      if (up) { c.save(); c.globalAlpha = ease((t - LINK.line1) / .5) * (t < LINK.lamps ? .75 : 1); CABIN.lookUp(c, k); c.restore(); if (t < LINK.lamps && t > LINK.line1) { c.fillStyle = `rgba(5,5,5,${1 - open})`; c.fillRect(360, 130, 520, 190); } if (t >= LINK.rain && t < LINK.flash + .2) rain(clamp((t - LINK.rain) / 1.6 + .25), t); }
      else { if (image > 0) { const l = (d, w) => ease((image - d) / w); panels({ centre: l(0, 2.3), left: l(.4, 2.1), top: l(.7, 1.8), right: l(1.4, 1.1), bottom: l(1.7, .8) }, still() ? 0 : mix(40, 3, clamp(image / 2.4)), "", still() ? 0 : clamp(1.15 - image / 2.2)); hud({ level: ease((image - 1) / .6) }); } CABIN.front(c, { ...k, light: ease((image - .5) / 1.6) }); }
      write(); if (t >= LINK.flash && t < LINK.dark && !still()) { c.fillStyle = "#b8f8b8"; const f = t - LINK.flash; c.globalAlpha = clamp(f / .12) * clamp((2 - f) / 1.3); c.fillRect(0, 0, 1920, 1080); c.globalAlpha *= clamp(f / .3); c.fillStyle = "#fff"; c.fillRect(0, 0, 1920, 1080); c.globalAlpha = 1; write(); }
    }
    else if (S.phase === "house" && S.answers.door === "face" && t < 5.6) { /* the hatch opens for her, closes, and the screen starts sheet by sheet */
      if (t < 4.6) { outside(); const p = t < .5 ? 1 - t / .5 : t > 4.1 ? (t - 4.1) / .5 : 0; CABIN.plateDown(c, still() ? 0 : p); if (t < .3) hud({ level: 1 - t / .3 }); CABIN.front(c, k); }
      else { const w = t - 4.6; panels(still() ? wake(9) : wake(w), 0); if (w < .16 && !still()) { KIT.poly(c, CABIN.PANELS.centre, `rgba(236,248,250,${.85 * (1 - w / .16)})`); } hud(); CABIN.front(c, k); }
    }
    else if (S.phase === "down") CABIN.down(c, k); else if (S.phase === "out") CABIN.out(c, k);
    else if (S.phase === "end") { c.fillStyle = "#0a0a0a"; c.fillRect(0, 0, 1920, 1080); CABIN.front(c, { ...k, light: 0 }); write(); }
    else if (S.broken) {
      const hot = clamp(S.phase === "hit" ? (S.t - 1.4) / .5 : 1); panels({ centre: 1, left: .8, right: .85, top: .5, bottom: .2 }, still() ? 0 : 9, "centre"); const red = (shape, a, b, box) => { c.globalAlpha = hot; KIT.poly(c, shape, KIT.slope(c, box, a, b)); c.globalAlpha = 1; };
      for (const n of ["left", "right", "centre"]) red(CABIN.PANELS[n], "rgba(84,26,14,.34)", "rgba(60,14,8,.2)", [0, 0, 0, 900]); red(CABIN.PANELS.top, "rgba(70,14,2,.86)", "rgba(116,24,6,.8)", [0, 80, 0, 250]); c.save(); c.globalCompositeOperation = "lighter"; KIT.glow(c, 1000, 800, 520, `rgba(255,74,40,${.85 * hot})`, "rgba(160,20,10,0)"); KIT.glow(c, 1010, 850, 260, `rgba(255,214,190,${.75 * hot})`, "rgba(255,120,80,0)"); c.restore(); red(CABIN.PANELS.bottom, "#c82a08", "#a01c04", [0, 912, 0, 1080]);
      if (!still()) { const r = KIT.random(3); c.beginPath(); for (let i = 0; i < 90; i++) { const life = (r() + S.clock * (.5 + r() * .5)) % 1, x = (r() > .5 ? 240 : 1520) + (r() - .5) * 420 + life * (r() - .5) * 200, y = 120 + r() * 420 + life * life * 620; c.moveTo(x, y); c.lineTo(x + (r() - .5) * 12, y + 10 + life * 34); } c.strokeStyle = "rgba(255,238,206,.75)"; c.lineWidth = 3; c.stroke(); }
      CABIN.seams(c, { ...k, edge: "#58b4c8" }); KIT.line(c, [[480, 440], [676, 676]], "#5fa8bc", 13); CABIN.hud(c, k); c.beginPath(); c.arc(960, 520, 137, -2.28, -.86); c.strokeStyle = "#cc0a08"; c.lineWidth = 15; c.stroke(); CABIN.front(c, { ...k, red: hot });
    }
    else { outside(); hud(); CABIN.front(c, k); write(); }
  };

  /* ---- sound: made here, off until asked for ---- */
  const sound = (() => {
    let a, gale, hum, on = false; const env = (g, top, long) => { const t = a.currentTime; g.gain.setValueAtTime(top, t); g.gain.exponentialRampToValueAtTime(.0004, t + long); };
    const toggle = () => { on = !on; $("sound").setAttribute("aria-pressed", String(on)); if (on && !a) { a = new AudioContext(); const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = l * .97 + (Math.random() * 2 - 1) * .09; const n = a.createBufferSource(), f = a.createBiquadFilter(); n.buffer = b; n.loop = true; f.type = "bandpass"; f.frequency.value = 420; f.Q.value = .6; gale = a.createGain(); gale.gain.value = 0; n.connect(f).connect(gale).connect(a.destination); n.start(); const o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.value = 46; g.gain.value = 0; hum = g; o.connect(g).connect(a.destination); o.start(); } if (a) on ? a.resume() : a.suspend(); };
    const note = (type, from, to, top, long) => { if (!on || !a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); env(g, top, long); o.connect(g).connect(a.destination); o.start(); o.stop(t + long); };
    return { toggle, get on() { return on; }, get running() { return a?.state === "running"; }, blip: (f) => note("sine", f, f * 1.3, .09, .16), thud: (k = 1) => note("sine", 90, 30, .25 * k, .3), set: (s) => { if (!on || !a) return; const w = Math.abs(STORY.wind(s.gust)); gale.gain.setTargetAtTime(s.phase === "link" || s.phase === "end" ? .05 : .35 + w * .8, a.currentTime, .3); hum.gain.setTargetAtTime(s.phase === "end" || s.phase === "out" ? 0 : s.broken ? .05 : .03, a.currentTime, .3); } };
  })();

  /* ---- hands ---- */
  $("do").addEventListener("click", press); $("skip").addEventListener("click", () => { say("", 0); S.told = []; enter("walk"); }); for (const i of [0, 1]) $(`answer-${i}`).addEventListener("click", () => choose(i)); $("sound").addEventListener("click", sound.toggle);
  for (const n of ["open", "link", "walk", "broken"]) $(`tab-${n}`).addEventListener("click", () => { go(n); $("do").focus({ preventScroll: true }); });
  const steer = (to) => { S.lean = S.phase === "walk" && !S.ask ? to : 0; };
  for (const [id, to] of [["left", -1], ["right", 1]]) { const b = $(id); b.addEventListener("pointerdown", (e) => { b.setPointerCapture?.(e.pointerId); steer(to); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => steer(0)); b.addEventListener("click", (e) => { if (e.detail === 0) { S.push = .5; S.pushTo = to; } }); b.addEventListener("contextmenu", (e) => e.preventDefault()); }
  view.addEventListener("pointerdown", (e) => { if (S.phase !== "walk" || S.ask) return; const r = view.getBoundingClientRect(); view.setPointerCapture?.(e.pointerId); steer(e.clientX < r.left + r.width / 2 ? -1 : 1); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) view.addEventListener(n, () => steer(0));
  const KEYS = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
  const lean = () => steer((keysDown.has("right") ? 1 : 0) - (keysDown.has("left") ? 1 : 0));
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.(".site-bar")) return; const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k) { if ((e.key === "Enter" || e.key === " ") && document.activeElement === document.body && !e.repeat) { e.preventDefault(); press(); } return; }
    if (S.phase !== "walk" && !S.ask) return; e.preventDefault(); if (k === "left" || k === "right") { keysDown.add(k); return lean(); } if (e.repeat) return; if (S.ask) choose(k === "up" ? 0 : 1); else { S.walking = k === "up"; words(); }
  });
  document.addEventListener("keyup", (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k && keysDown.delete(k)) lean(); }); addEventListener("blur", () => { keysDown.clear(); steer(0); });

  const frame = (now) => { requestAnimationFrame(frame); if (held) return; const dt = (now - last) / 1000; if (dt < .03) return; last = now; tick(Math.min(dt, .1)); slow = clamp(slow + (dt > .05 && dt < .5 ? dt : -dt), 0, 2); if (slow >= 1.5 && fine > .5) { fine *= .75; slow = 0; } if (still() && !dirty && (S.clock * 10 | 0) % 3) return; dirty = false; paint(); };
  addEventListener("resize", () => { fit(); paint(); }); for (const m of [slim, quiet]) m.addEventListener("change", () => { fit(); paint(); });
  const hold = (small) => { held = true; if (small) { light = true; inside = null; WORLD.make(true); fit(); } };
  start(); fit(); $("do").focus({ preventScroll: true }); requestAnimationFrame(frame);
  return { get S() { return S; }, tick, paint, hold, go, press, choose, ask, enter, start, fit, say, words, sound };
})();
