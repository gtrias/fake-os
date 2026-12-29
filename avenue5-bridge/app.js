"use strict";
/* The bridge itself: what is on, what is pressed, what is said. The rules are in rules.js, the pictures in show.js and real.js. */
(() => {
  const $ = (id) => document.getElementById(id), canvas = $("screen"), c = canvas.getContext("2d");
  const less = window.matchMedia("(prefers-reduced-motion: reduce)"), DECKS = { show: SHOW.SCENES, real: REAL.SCENES }, TAKE = 1568, TALL = 882;
  let P, seed = Math.floor(Math.random() * 1e6), dirty = true;
  const S = {
    get P() { return P; }, deck: "show", at: { show: "saturn", real: "trace" }, now: 0, lamps: {}, lit: null, point: null, glass: false, sound: false, paused: false, off: false, shutUntil: 0, line: "",
    get still() { return less.matches; }, lamp: (id) => S.now < (S.lamps[id] || 0), get dialog() { return S.now >= S.shutUntil; }, get compose() { return P.compose?.id; }, get cover() { return P.cover?.id; },
  };
  const scene = () => DECKS[S.deck][S.at[S.deck]];
  const say = (text) => { S.line = text; };
  const over = () => P.phase === "won" || P.phase === "lost";

  /* ---- what is said ---- */
  const COVER = { toast: ["A toast to the rings. Everyone holds a glass, and so holds still.", "Another toast. Some guests are now toasting the toast."], waltz: ["A waltz. Whatever leans now is dancing.", "The same waltz. The cellist asks for a chair."], flares: ["Flares to port. They are not flares, but they are to port.", "More flares. There are fewer than before."] };
  const CLOSE = ["It closes. It opens.", "It closes. It opens, a little larger in spirit.", "Pym: “I have been closing it since spring.”"];
  function hear(e) {
    const degrees = RULES.degrees;
    if (e.name === "start") say(`Pym, engine room: “Captain, smile and do not turn round. We are ${degrees(P.err)} off course, and nothing up there is connected.”`);
    if (e.name === "compose") say("The bulletin is composing itself. The guests adore the suspense.");
    if (e.name === "cover") { say(COVER[e.id][Math.min(1, e.n - 1)]); chime(3); }
    if (e.name === "over" && !P.burn) say("The guests have sat down again. Nothing hides a burn now.");
    if (e.name === "burn") { say(e.hidden ? "The ship leans. Upstairs they call it choreography." : "The ship leans. Soup on four ceilings. The guests ask for the captain."); rumble(P.burn.len * .4); }
    if (e.name === "burnt" && P.sensor === "ok" && Math.abs(P.err) > RULES.NEAR) say(`Now ${degrees(P.err)} too far to ${RULES.where(P.err)}. One more.`);
    if (e.name === "burnt" && P.sensor !== "ok") say("Something turned. Without the sensor, nobody can say how much.");
    if (e.name === "lost-sensor") { S.shutUntil = 0; S.at.real = "warning"; say("The burn worked. The course sensor did not. A red light, downstairs."); beep(); }
    if (e.name === "shut") { S.shutUntil = S.now + 700; say(CLOSE[Math.min(2, e.n - 1)]); }
    if (e.name === "scan") { S.at.real = "scan"; say("The hull scan takes a while. It is older than the ship."); }
    if (e.name === "found") { say(`Pym: “${P.found[0] + P.found.slice(1).toLowerCase()}. Do not ask.”`); chime(2); }
    if (e.name === "pull") { S.at.real = "trace"; if (Math.abs(P.err) > RULES.NEAR) say(`Out it comes. The sensor answers: ${degrees(P.err)} too far to ${RULES.where(P.err)}.`); }
    if (e.name === "won") { S.deck = "show"; S.at.show = "saturn"; const n = Math.round(P.calm); say(`On course, ${degrees(P.err)} from the line, with ${RULES.clock(P.left)} left. ${n > 60 ? "The guests give the captain a standing ovation. For the toast." : n > 25 ? "The guests clap, politely. For the view." : "The guests are writing a letter. It is about the soup."} ${P.shaken ? `Unannounced burns: ${P.shaken}.` : "Nobody noticed a thing."} Pym gets a dry towel.`); chime(6); }
    if (e.name === "lost") { say(P.why === "guests" ? `The guests have found the stairs to the real deck. They are disappointed, and wet. The ship was ${degrees(P.err)} off course.` : `Titan went by on the wrong side, ${degrees(P.err)} off course. The next one is in three years. The guests ask if breakfast is included.`); beep(); }
  }

  /* ---- what can be done now ---- */
  function choices() {
    if (P.phase === "ready") return [{ id: "start", label: "Take the bridge", main: true }];
    if (over()) return [{ id: "again", label: "Fly again", main: true }];
    const at = S.at[S.deck], busy = !!P.burn;
    if (S.deck === "show") return scene().acts.map(([id, label]) => ({ id, label, main: id in RULES.COVERS, off: id in RULES.COVERS && !!P.compose }));
    const lost = P.sensor === "lost", find = { id: "scan", label: P.sensor === "found" ? "Pull it out" : P.sensor === "scan" ? "Scanning" : "Scan the hull", main: P.sensor !== "scan" && P.sensor !== "ok", off: P.sensor === "scan" || P.sensor === "ok" };
    if (at === "trace") return [{ id: "port", label: "Port", on: P.side === "port", off: busy }, { id: "starboard", label: "Starboard", on: P.side === "starboard", off: busy }, { id: "less", label: "Shorter", off: busy || P.len === 1 }, { id: "more", label: "Longer", off: busy || P.len === 9 }, { id: "burn", label: busy ? "Burning" : `Burn ${P.len} s to ${P.side}`, main: true, off: busy }, ...(lost || P.sensor === "found" ? [find] : [])];
    if (at === "warning") return [...(P.sensor === "ok" ? [] : [find]), { id: "close", label: "Close the warning" }, { id: "offline", label: "Sensor off", on: S.off }, { id: "online", label: "Sensor on", on: !S.off }, { id: "route", label: "Back to the course" }];
    if (at === "scan") return [find, { id: "auto", label: "Auto" }, { id: "esc", label: "Back to the course" }];
    return [{ id: "peek", label: "Read the guests' faces" }];
  }
  function act(id) {
    const now = choices().find((a) => a.id === id); wake(); S.lit = id; S.lamps[id] = S.now + 900; dirty = true; if (now?.off) return render(); if (S.paused) pause(false);
    if (id === "start") { RULES.start(P); tick(0); return; }
    if (id === "again") { fresh(seed + 1); S.at = { show: "saturn", real: "trace" }; S.deck = "show"; render(); return; }
    if (P.phase === "flying" && now) {
      if (S.deck === "show") { if (id in RULES.COVERS) RULES.announce(P, id); else if (RULES.dazzle(P, id)) { say(scene().acts.find((a) => a[0] === id)[3] + (P.seen[id] > 2 ? " They have seen it before." : "")); chime(1 + id.length % 3); } }
      else if (id === "port" || id === "starboard") RULES.steer(P, id); else if (id === "less" || id === "more") RULES.length(P, id === "less" ? -1 : 1); else if (id === "burn") RULES.burn(P);
      else if (id === "scan") P.sensor === "found" ? RULES.pull(P) : RULES.scan(P);
      else if (id === "close") { if (!RULES.shut(P)) { S.shutUntil = S.now + 700; say("There is no error. The window says so, and will not go."); } }
      else if (id === "offline" || id === "online") { S.off = id === "offline"; say(S.off ? "The sensor is off. The warning is still on." : P.sensor === "ok" ? "The sensor is on. It was before, too." : "Off and on again. The oldest cure. It does not cure."); }
      else if (id === "auto") say("AUTO. The button is not connected on this deck either."); else if (id === "route" || id === "esc") S.at.real = "trace";
      else if (id === "peek") say(P.calm > 70 ? "They are delighted. One is asleep, delighted." : P.calm > 40 ? "They are looking at the menu." : P.calm > 20 ? "They are looking at the doors." : "They are looking at the ceiling, where you are.");
    }
    tick(0);
  }
  function go(deck, at) { if (deck !== S.deck) { S.deck = deck; if (deck === "real" && P.phase === "flying" && P.sensor === "lost" && S.at.real === "trace") S.at.real = "warning"; } if (at) S.at[deck] = at; dirty = true; render(); }
  function pause(on = !S.paused) { S.paused = on; dirty = true; render(); }
  function fresh(n) { seed = n; P = RULES.make(n); S.now = 0; S.lamps = {}; S.lit = null; S.shutUntil = 0; S.off = false; say("Two decks. This one is for the guests: gold, glass and lamps. The other one, below, has the wheel."); dirty = true; }

  /* ---- the controls under the screen ---- */
  function fill(box, list, press) {
    const had = [...box.children], keep = new Set(list.map((a) => a.id)), lost = had.some((b) => b === document.activeElement && !keep.has(b.dataset.key));
    const next = list.map((a) => {
      let b = had.find((e) => e.dataset.key === a.id);
      if (!b) { b = document.createElement("button"); b.type = "button"; b.dataset.key = a.id; b.addEventListener("click", () => press(a.id)); b.addEventListener("focus", () => { S.point = a.id; dirty = true; }); b.addEventListener("blur", () => { if (S.point === a.id) S.point = null; dirty = true; }); }
      const text = a.label; if (b.dataset.text !== text) { b.dataset.text = text; b.textContent = text; } b.className = a.main ? "main" : "";
      a.on === undefined ? b.removeAttribute("aria-pressed") : b.setAttribute("aria-pressed", String(!!a.on)); a.off ? b.setAttribute("aria-disabled", "true") : b.removeAttribute("aria-disabled"); return b;
    });
    if (next.length !== had.length || next.some((b, i) => b !== had[i])) { for (const b of had) if (!next.includes(b)) { if (lost && b === document.activeElement) continue; b.remove(); } for (const [i, b] of next.entries()) if (box.children[i] !== b) box.insertBefore(b, box.children[i] || null); }
    /* The button with the focus has gone: the focus passes to the next action before it leaves the page. */
    if (lost) { const gone = document.activeElement; (next.find((b) => b.className === "main" && !b.getAttribute("aria-disabled")) || next[0]).focus(); gone.remove(); }
  }
  const put = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
  function render() {
    document.body.dataset.deck = S.deck; document.body.classList.toggle("glass", S.glass); fill($("acts"), choices(), act); fill($("screens"), Object.entries(DECKS[S.deck]).map(([id, s]) => ({ id, label: s.name, on: S.at[S.deck] === id })), (id) => go(S.deck, id));
    put("say", S.line); put("next", S.paused ? "Paused. Press Pause again, or any action." : RULES.hint(P, S.deck)); $("calm").value = Math.round(P.calm); put("calm-n", `${Math.round(P.calm)}%`); put("course", RULES.reading(P)); put("left", RULES.clock(P.left)); put("cover", P.compose ? "composing" : P.cover ? `${RULES.COVERS[P.cover.id].toLowerCase()}, ${Math.ceil(P.cover.left / 1000)} s` : "nothing");
    for (const d of ["show", "real"]) $(`deck-${d}`).setAttribute("aria-pressed", String(S.deck === d)); for (const [id, on] of [["glass", S.glass], ["hold", S.paused], ["sound", S.sound]]) $(id).setAttribute("aria-pressed", String(on)); canvas.setAttribute("aria-label", `${S.deck === "show" ? "Show" : "Real"} deck, screen: ${scene().name}`);
  }
  function tick(ms) { S.now += ms; RULES.tick(P, ms, S.deck); for (const e of P.events.splice(0)) { hear(e); dirty = true; } render(); }

  /* ---- the picture ---- */
  const stills = new Map(); let view = { k: 1, x: 0, y: 0, w: TAKE, h: TALL }, q = .7, lowered = false, built = 0, begun = "";
  function measure() {
    const box = $("stage"), narrow = window.innerWidth <= 760, s = scene(), w = narrow ? s.zoom || 1030 : TAKE, h = narrow ? w * 882 / 1030 : TALL, fixed = narrow || window.innerHeight <= 520;
    let cw = box.clientWidth || 1200, ch = fixed ? Math.max(260, window.innerHeight - 60) : box.clientHeight || 675; const k = Math.min(cw / w, ch / h); cw = Math.round(w * k); ch = Math.round(h * k);
    const pw = Math.max(2, Math.round(cw * q)), ph = Math.max(2, Math.round(ch * q)); if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; } if (canvas.style.width !== `${cw}px`) canvas.style.width = `${cw}px`; if (canvas.style.height !== `${ch}px`) canvas.style.height = `${ch}px`;
    view = { k: pw / w, x: narrow ? Math.min(s.crop, TAKE - w) : 0, y: narrow && s.zoom ? 120 : 0, w, h };
  }
  const lay = (g) => g.setTransform(view.k, 0, 0, view.k, -view.x * view.k, -view.y * view.k);
  const palette = () => S.deck === "show" ? S.glass ? SHOW.GLASS : SHOW.GOLD : REAL.TEAL;
  const name = () => [S.deck, S.at[S.deck], S.deck === "show" && S.glass, canvas.width, canvas.height].join();
  function still() {
    const key = name(), from = performance.now(); let s = stills.get(key); if (s) return s;
    s = document.createElement("canvas"); s.width = canvas.width; s.height = canvas.height; const g = s.getContext("2d"), p = PEN.pen(g, palette()); g.fillStyle = p.pal.bg; g.fillRect(0, 0, s.width, s.height); lay(g); if (S.deck === "show") p.air = 1.7; scene().prepare?.(Math.min(1.5, view.k)); scene().still(p); PEN.bloom(s, S.deck === "show" ? .36 : S.at.real === "trace" || S.at.real === "remote" ? .18 : .12); if (S.deck === "show") { SHOW.frame(p); PEN.grade(s, p.pal.ramp); scene().top?.(p); }
    while (stills.size > (s.width * s.height > 1.2e6 ? 3 : 10)) stills.delete(stills.keys().next().value); stills.set(key, s); c.getImageData(0, 0, 1, 1); built = performance.now() - from; return s;
  }
  /* The first picture of a screen comes in two steps: what answers and moves at once, the drawn ground in the next picture. */
  function draw(quick) {
    measure(); const id = name(), wait = quick === true && !stills.has(id) && begun !== id, t = S.still ? 1.3 : S.now / 1000 + 1.3, s = wait ? null : still(), p = PEN.pen(c, palette()); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; if (s) c.drawImage(s, 0, 0); else { c.fillStyle = "#000"; c.fillRect(0, 0, canvas.width, canvas.height); } lay(c); scene().move(p, t, S); splendour(p); dirty = wait; begun = id;
    const box = S.point && places().find(([id]) => id === S.point)?.[1]; if (box) { const [x, y, w, h] = box, e = 7, l = 13; for (const [a, b, i, j] of [[x - e, y - e, 1, 1], [x + w + e, y - e, -1, 1], [x - e, y + h + e, 1, -1], [x + w + e, y + h + e, -1, -1]]) p.line([a + l * i, b, a, b, a, b + l * j], 2.4, "#fff"); }
  }
  /* A press on the show deck: a ring of light from the place that was touched. */
  function splendour(p) { if (S.deck !== "show" || !S.lit || S.still) return; const left = (S.lamps[S.lit] || 0) - S.now, box = places().find(([id]) => id === S.lit)?.[1]; if (left <= 0 || !box) return; const u = 1 - left / 900, x = box[0] + box[2] / 2, y = box[1] + box[3] / 2, r = 40 + u * 700; p.haze(x, y, 260, 260, .5 * (1 - u)); p.hot((c) => c.arc(x, y, r, 0, PEN.TAU), 2, 1 - u, PEN.rgba([255, 246, 232], 1 - u)); const rnd = PEN.rnd(S.lit.length * 97 + 3); for (let i = 0; i < 70; i++) { const a = rnd() * PEN.TAU, d = r * (.3 + rnd() * .8), s = 1 + rnd() * 3; p.c.fillStyle = PEN.rgba([255, 240, 214], (1 - u) * rnd()); p.c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s); } }
  const places = () => { const s = scene(); return [...(s.keys?.(S) || []), ...s.acts.map((a) => [a[0], a[2]])]; };
  const under = (e) => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * view.w + view.x, y = (e.clientY - r.top) / r.height * view.h + view.y; return places().find(([, [a, b, w, h]]) => x >= a && x <= a + w && y >= b && y <= b + h)?.[0]; };
  canvas.addEventListener("click", (e) => { const id = under(e); if (!id) return; if (choices().some((a) => a.id === id)) act(id); else if (P.phase !== "flying") { S.lit = id; S.lamps[id] = S.now + 900; dirty = true; } });
  canvas.addEventListener("pointermove", (e) => { canvas.style.cursor = under(e) ? "pointer" : "default"; });

  /* ---- sound: our own, off at first ---- */
  let audio; const wake = () => { if (S.sound) { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } };
  function tone(f, at, len, vol, type = "sine") { if (!S.sound || !audio) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); }
  const chime = (n) => { for (let i = 0; i < n; i++) tone([523, 659, 784, 988, 1175, 1568][i], i * .09, 1.2, .07); }, rumble = (len) => { tone(41, 0, len + .5, .3, "triangle"); tone(55, .05, len, .1, "sawtooth"); }, beep = () => { for (let i = 0; i < 3; i++) tone(880, i * .28, .14, .06, "square"); };

  /* ---- keys and the bar ---- */
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.(".site-bar")) return; const k = e.key.toLowerCase(), list = choices();
    if (k === "d") go(S.deck === "show" ? "real" : "show"); else if (/^[1-9]$/.test(k) && list[k - 1]) act(list[k - 1].id);
    else if (S.deck === "real" && S.at.real === "trace" && P.phase === "flying" && { arrowleft: 1, arrowright: 1, arrowup: 1, arrowdown: 1 }[k]) act({ arrowleft: "port", arrowright: "starboard", arrowup: "more", arrowdown: "less" }[k]); else return; e.preventDefault();
  });
  $("deck-show").addEventListener("click", () => go("show")); $("deck-real").addEventListener("click", () => go("real")); $("glass").addEventListener("click", () => { S.glass = !S.glass; dirty = true; render(); }); $("hold").addEventListener("click", () => pause()); $("sound").addEventListener("click", () => { S.sound = !S.sound; wake(); chime(2); render(); });
  window.addEventListener("resize", () => { dirty = true; });

  /* ---- the loop: 25 pictures a second at most, as in the frames; fewer pixels at once when a picture is slow ---- */
  let raf = 0, last = 0, drawn = 0, quick = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop); const ms = Math.min(1000, now - last); last = now; if (!S.paused && ms > 0) { S.gap = (S.gap || 0) + ms; if (S.gap >= 40) { tick(S.gap); S.gap = 0; } }
    const calm = S.still || S.paused, busy = P.burn || P.sensor === "scan" || P.cover || P.compose; if (calm ? !(dirty || (!S.paused && busy && now - drawn > 500)) : !dirty && now - drawn < 38) return;
    const gap = now - drawn; if (!calm && drawn && !dirty) { if (gap > 400) { q = Math.max(.4, q * .6); lowered = true; quick = 0; } else if (gap < 60) { const top = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); if (++quick > (lowered ? 200 : 25) && built < 250 && q < top) { q = Math.min(q < 1 ? 1 : top, q * 1.5); quick = 0; } } else quick = 0; }
    const had = stills.size && stills.has(name()); draw(true); drawn = had ? now : 0; /* the picture that builds a ground does not count as slow */
  }
  fresh(seed); render(); $("acts").children[0].focus({ preventScroll: true });
  window.LUSTRE = { S, RULES, get P() { return P; }, act, go, draw, fresh(n) { fresh(n); render(); }, step(ms, by = 100) { for (let t = 0; t < ms; t += by) tick(Math.min(by, ms - t)); }, hold() { cancelAnimationFrame(raf); }, run() { last = performance.now(); raf = requestAnimationFrame(loop); }, scale(n) { q = n; lowered = true; dirty = true; }, get quality() { return q; }, choices };
  raf = requestAnimationFrame((t) => { last = t; loop(t); });
})();
