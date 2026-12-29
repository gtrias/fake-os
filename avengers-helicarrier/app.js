"use strict";
/* AIRGLOW, the page: guide, keys, pointer, sound, and what is drawn when. The story is in core.js. */
window.AIRGLOW = (() => {
  const { POSTS, STATIONS, WATCHES, CHAIR, clock, clamp } = CORE, { WIDE, TALL, TABS, KEYS } = GLASS, $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), g = new CORE.Game(), day = Math.floor((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 0)) / 864e5);
  const S = { shot: "glass", L: WIDE, k: 1, layers: new Set(["Grid", "Log", "Bars"]), look: null, behind: false, speak: { id: null, left: 0 }, drop: { main: 0, l: 0, r1: 0, r2: 0 }, push: 0, moves: [], t: 0, frozen: false, sharp: 1, still: true, tired: false, note: "", size: [0, 0], fine: null, sound: false };
  const SLOTS = ["main", "l", "r1", "r2"], CALLERS = [CHAIR, ...POSTS], FALL = { main: 0, l: .06, r1: .08, r2: .14 };   // seconds, from the film loop
  const pictures = new Map(), townImage = new Image(); townImage.src = "town.webp";

  /* ---------- what stands on the glass ---------- */
  const PLAN = { calls: [SLOTS, 0], rings: [["l", "r1", "r2"], 0], orbit: [[], 1], deck: [[], 1], lift: [[], 0], fly: [[], 0], look: [[], 1], found: [[], 1], keeper: [["r1"], 1], quiet: [["r1"], 1] };
  const LOOKS = { calls: () => [late() ? ["r1"] : g.phase === "calls" ? SLOTS : ["l", "r1", "r2"], late() ? 1 : 0], map: () => [[], 0], town: () => [[], 1] };
  const late = () => g.phase === "keeper" || g.phase === "quiet";
  const wanted = () => { const [open, push] = S.look ? LOOKS[S.look]() : PLAN[g.phase]; return [late() && open.length && S.L === TALL ? ["r2"] : open, push]; };   // on a narrow window the keeper sits at the right
  function arrange(now = calm.matches) {                                        // windows fall, then the picture is pushed out sideways: .84 s together, as in the film loop
    const [open, push] = wanted(); S.moves = []; let falls = false;
    for (const id of SLOTS) { const to = open.includes(id) ? 0 : 1; if (S.drop[id] === to) continue; if (now) { S.drop[id] = to; continue; } if (to) falls = true; S.moves.push({ of: S.drop, key: id, from: S.drop[id], to, wait: to ? FALL[id] : FALL[id] + .1, time: to ? .24 : .3, ease: to ? (x) => x * x : (x) => 1 - (1 - x) ** 3 }); }
    if (S.push !== push) { if (now) S.push = push; else S.moves.push({ of: S, key: "push", from: S.push, to: push, wait: falls ? .4 : 0, time: .44, ease: (x) => x * x * (3 - 2 * x) }); }
  }
  function advance(dt) { S.moves = S.moves.filter((m) => { m.wait -= dt; if (m.wait > 0) return true; m.at = Math.min(1, (m.at || 0) + (m.at === undefined ? -m.wait : dt) / m.time); m.of[m.key] = m.from + (m.to - m.from) * m.ease(m.at); return m.at < 1; }); }
  const settle = () => { for (const m of S.moves) m.of[m.key] = m.to; S.moves = []; };

  /* ---------- the guide ---------- */
  const said = (who, text) => [who + ": ", "“" + text + "”"], cap = (s) => s[0].toUpperCase() + s.slice(1), far = () => Math.round(CORE.km(CORE.SHIP, g.watch.at) / 10) * 10;
  function guide() {
    const w = g.watch, st = STATIONS.find((s) => s.id === g.pick), done = g.stations[st.id];
    if (S.shot !== "glass" && !["deck", "lift"].includes(g.phase)) return { title: g.up ? "The deck, in the air" : "The deck, on the water", text: said(`${st.who}, ${st.name.toLowerCase()}`, done === "flight" ? st.done : st.tip), acts: [["Back to the glass", () => show("glass")], S.shot === "desk" ? ["Stand up", () => show("deck")] : ["Sit at this desk", () => show("desk")]], crew: true };
    if (g.phase === "calls" && S.look === "town") return { title: "A town, seen from orbit", text: "There are a thousand harbours like this one. The people on the lines know more.", acts: [["Open the lines again", () => look(null)]] };
    switch (g.phase) {
      case "calls": { const left = POSTS.filter((p) => !g.asked.includes(p.id)); return { title: left.length ? "Four lines are open" : "Three times, one note", text: said(g.line.who, g.line.text), acts: left.length ? left.map((p) => ["Ask " + p.who, () => ask(p.id)]) : [["Close the main line", () => { g.close(); }]] }; }
      case "rings": return { title: "Where do the three rings meet?", text: S.note || "Each ring shows how far the note still had to travel to a post. Turn the clock back until all three cross in one point.", acts: [["They meet here", meet], ["15 min back", () => turn(g.back + .25)], ["15 min on", () => turn(g.back - .25)]], clock: true };
      case "orbit": return { title: w.town + ", from orbit", text: "One square is forty metres. Something in this town hums, and it is too small to see from here. Take Airglow off the water and fly there.", acts: [["Go to the deck", () => { g.board(); show("deck"); }]] };
      case "deck": { const busy = g.busy === st.id, text = busy ? [st.who + ": ", st.doing + " …"] : done === "flight" ? said(st.who, st.done) : S.note ? [st.who + ": ", "“" + S.note + " " + st.tip + "”"] : said(st.who + ", " + st.name.toLowerCase(), st.tip);
        return { title: `Take-off: ${g.up} of 6 on flight`, text, acts: [done === "water" ? [`Turn ${st.name} to flight`, () => flip(st.id)] : ["Next station", () => { const i = STATIONS.indexOf(st), next = [1, 2, 3, 4, 5].map((k) => STATIONS[(i + k) % 6]).find((s) => g.stations[s.id] === "water"); if (next) choose(next.id); }], S.shot === "glass" ? ["Go to the deck", () => show("deck")] : S.shot === "desk" ? ["Stand up", () => show("deck")] : ["Sit at this desk", () => show("desk")]], crew: true }; }
      case "lift": return { title: "She is off the water", text: `Six stations on flight. ${w.town} is ${far().toLocaleString("en")} km away.`, acts: [["Fly to " + w.town, () => { show("glass"); g.fly(); if (calm.matches) g.flown = 1; }]] };
      case "fly": return { title: "On the way to " + w.town, text: "The three posts are listening too.", acts: [["Skip the flight", () => { g.flown = 1; }]] };
      case "look": return { title: "Something down there hums", text: S.note || "Move the sight over the town. The rings are strong where the hum is loud. Listen where it is loudest.", acts: [["Listen here", listen], ["Follow the sound", () => { S.note = ""; g.follow(); }]] };
      case "found": return { title: cap(w.what), text: w.found, acts: [["Call the " + w.job, () => g.call()]] };
      case "keeper": return { title: w.keeper + ", " + w.job, text: said(w.keeper, w.says), acts: w.acts.map(([a], i) => [a, () => g.decide(i)]) };
      default: { const next = WATCHES[(g.n + 1) % WATCHES.length]; return { title: "It is quiet", text: `${w.acts[g.act][1]} Your watch over ${w.town} is done. Three needles draw a straight line.`, acts: [["Take the next watch", () => { g.start(g.n + 1); S.look = null; S.note = ""; g.say("phase"); speak("chair"); show("glass"); }], ["Fly over the town", () => { S.look = S.look === "town" ? null : "town"; g.say("look"); }]], next }; }
    }
  }
  let shown = "", made = [];
  function paint() {                                                            // words and buttons; only what changed is replaced
    const q = guide(), key = [g.n, g.phase, S.look, S.shot, q.acts.map((a) => a[0])].join("|"); if ($("title").textContent !== q.title) $("title").textContent = q.title;
    const text = Array.isArray(q.text) ? q.text : ["", q.text]; if ($("text").textContent !== text.join("")) { $("text").textContent = ""; if (text[0]) $("text").append(Object.assign(document.createElement("b"), { textContent: text[0] })); $("text").append(text[1]); }
    made = q.acts; if (key !== shown) { shown = key; $("acts").replaceChildren(...q.acts.map(([label], i) => { const b = Object.assign(document.createElement("button"), { type: "button", textContent: label, className: i ? "" : "first" }); b.onclick = () => act(i); return b; })); }
    $("clock").hidden = !q.clock; $("crew").hidden = !q.crew; $("hour").textContent = clock(g.at); $("turn").max = g.range; $("turn").value = g.back; $("turn").setAttribute("aria-valuetext", `${clock(g.at)}, the rings miss each other by ${Math.round(g.miss / 10) * 10} km`);
    for (const box of [$("crew"), $("seats")]) [...box.children].forEach((b, i) => { const s = STATIONS[i], state = g.stations[s.id]; b.className = state === "water" ? "" : "flight"; b.setAttribute("aria-pressed", g.pick === s.id); b.setAttribute("aria-label", `${s.name}, on ${state === "flight" ? "flight" : state === "turning" ? "its way to flight" : "water"}`); });
    $("middle").setAttribute("aria-label", { calls: S.look ? "Touch the glass: open the lines again" : "Touch the middle: close the windows and look from above", rings: "Touch the middle: the rings meet here", look: "Touch the town: move the sight, or listen under it" }[g.phase] || "The middle of the glass");
    for (const b of $("spots").children) { const { slot, layer, key: at } = b.dataset; if (slot) { b.hidden = S.drop[slot] === 1 && !S.moves.some((m) => m.key === slot) || !wanted()[0].includes(slot); b.setAttribute("aria-label", late() ? g.watch.keeper : "Talk to " + CALLERS[SLOTS.indexOf(slot)].who); } if (layer) b.setAttribute("aria-pressed", S.layers.has(layer)); if (at) b.setAttribute("aria-pressed", at === "3" ? S.behind : keyOf() === +at); }
    for (const n of ["glass", "deck", "desk"]) { $("tab-" + n).setAttribute("aria-selected", S.shot === n); $(n).hidden = S.shot !== n; } $("view").classList.toggle("half", S.shot !== "glass"); $("glass").classList.toggle("behind", S.behind); $("room").hidden = S.shot !== "glass"; $("sound").setAttribute("aria-pressed", S.sound);
    const on = document.activeElement; if (!on || on === document.body || !on.checkVisibility()) primary()?.focus({ preventScroll: true }); S.still = true; wake();
  }
  const primary = () => $("acts").querySelector("button"), keyOf = () => S.push || S.look === "town" ? 2 : wanted()[0].length ? 0 : 1;
  function act(i) { beep(520); made[i][1](); after(); }
  function after() { const seen = g.events.splice(0); for (const e of seen) heard(e); if (seen.some((e) => e.kind === "phase" || e.kind === "look")) { arrange(); town(); } paint(); if (S.size[0] !== $("view").clientWidth || S.size[1] !== $("view").clientHeight) size(); }
  function heard(e) {
    if (e.kind === "phase") { S.look = null; S.note = ""; if (["look", "fly", "lift", "orbit", "keeper"].includes(e.phase) && !(e.phase === "lift" && S.shot !== "glass")) S.shot = "glass"; if (e.phase === "orbit" || e.phase === "look") sweep(); if (e.phase === "rings") beep(300, .2); }
    if (e.kind === "talk") speak(e.id); if (e.kind === "near") beep(880, .25); if (e.kind === "ready") { beep(660, .2); if (g.pick === e.id) S.note = ""; }
    if (e.kind === "refuse") { S.note = "Not yet."; beep(170, .22); } if (e.kind === "wait") { S.note = "One at a time."; beep(170, .22); }
  }

  /* ---------- what the visitor can do ---------- */
  const speak = (id) => { S.speak = { id, left: 2.6 }; };
  function ask(id) { S.look = null; g.ask(id); }
  function look(name) { S.look = name; g.say("look"); }
  function turn(h) { S.note = ""; g.turn(h); }
  function meet() { if (!g.meet()) { S.note = `Not here: the rings miss each other by ${(Math.round(g.miss / 10) * 10).toLocaleString("en")} km. ${g.at > g.watch.began ? "Turn the clock further back." : "That is too far back."}`; beep(170, .22); } }
  function listen() { const v = Math.round(g.loud * 100); if (!g.listen()) { S.note = `Only roofs and wind here. Loudness ${v} of 100.`; beep(170, .22); } }
  function choose(id) { S.note = ""; g.choose(id); }
  function flip(id) { S.note = ""; g.flip(id); }
  function show(shot) { S.shot = shot; }
  function touch(at) {                                                          // the middle of the glass; `at` is a place on the sheet, or nothing from the keyboard
    if (g.phase === "calls") look(S.look ? null : "town"); else if (g.phase === "rings") meet();
    else if (g.phase === "look") { if (at) { const [u, v] = GLASS.through(GLASS.invert(GLASS.ground(S.L)), ...at), x = u / 1500, y = v / 1200, close = Math.hypot(x - g.sight[0], (y - g.sight[1]) * .8) < .045; if (close) listen(); else { S.note = ""; g.aim(x, y); } } else listen(); }
    else return void primary()?.focus();
    after();
  }
  function press(i) { if (i === 3) S.behind = !S.behind; else look(["calls", "map", "town"][i]); }
  function layer(name) { S.layers.has(name) ? S.layers.delete(name) : S.layers.add(name); }

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; const on = document.activeElement, bar = on?.closest?.(".site-bar"), free = !on || on === document.body || on === $("stage"); let used = true;
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (/^F[123]$/.test(e.key)) show(["glass", "deck", "desk"][e.key[1] - 1]);
    else if (bar) return;
    else if (e.key === "Enter" && free) return e.preventDefault(), primary()?.click();
    else if (way && on !== $("turn") && S.shot === "glass" && g.phase === "rings") turn(g.back - (way[0] || -way[1]) * (e.shiftKey ? .5 : .05));
    else if (way && S.shot === "glass" && g.phase === "look") { S.note = ""; const s = e.shiftKey ? .08 : .025, m = GLASS.ground(S.L), p = GLASS.through(m, g.sight[0] * 1500, g.sight[1] * 1200), q = GLASS.through(GLASS.invert(m), p[0] + way[0] * s * 1500, p[1] + way[1] * s * 1100); g.aim(q[0] / 1500, q[1] / 1200); }
    else if (/^[1-6]$/.test(e.key) && (g.phase === "deck" || S.shot !== "glass")) choose(STATIONS[e.key - 1].id);
    else if (/^[1-4]$/.test(e.key) && g.phase === "calls") ask(CALLERS[e.key % 4].id);
    else if (e.key === "b" || e.key === "B") press(3);
    else used = false;
    if (used) { e.preventDefault(); after(); }
  });
  { let from = null; const mid = $("middle"), spot = (e) => { const r = $("pane").getBoundingClientRect(), x = (e.clientX - r.left) / r.width; return [(S.behind ? 1 - x : x) * S.L.W, (e.clientY - r.top) / r.height * S.L.H]; };
    mid.addEventListener("pointerdown", (e) => { if (e.button) return; from = { at: spot(e), back: g.back, moved: false }; mid.setPointerCapture(e.pointerId); });
    mid.addEventListener("pointermove", (e) => { if (!from) return; const p = spot(e); if (!from.moved && Math.hypot(p[0] - from.at[0], p[1] - from.at[1]) < S.L.W * .012) return; from.moved = true; if (g.phase === "rings") turn(from.back - (p[0] - from.at[0]) / S.L.W * g.range); else if (g.phase === "look") { const q = GLASS.through(GLASS.invert(GLASS.ground(S.L)), ...p); S.note = ""; g.aim(q[0] / 1500, q[1] / 1200); } else return; after(); });
    mid.addEventListener("pointerup", (e) => { const f = from; from = null; if (f && !f.moved) { beep(520); touch(spot(e)); } }); mid.addEventListener("pointercancel", () => { from = null; });
    mid.addEventListener("click", (e) => { if (e.detail === 0) touch(); }); }
  $("turn").addEventListener("input", () => { turn(+$("turn").value); after(); });
  for (const n of ["glass", "deck", "desk"]) $("tab-" + n).onclick = () => { show(n); after(); };
  $("sound").onclick = () => { S.sound = !S.sound; beep(520); paint(); };

  /* ---------- sound: our own, off until asked for ---------- */
  let audio = null, drone = null;
  function beep(f, d = .07) { if (!S.sound) return; audio ??= new AudioContext(); const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime; o.type = "triangle"; o.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(.12, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + d); }
  function sweep() { if (!S.sound) return; audio ??= new AudioContext(); const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime; o.type = "sine"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(420, t + .5); v.gain.setValueAtTime(.1, t); v.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .7); }
  function hum() {                                                              // the note itself, as loud as the sight is near
    const level = !S.sound || document.hidden ? 0 : g.phase === "look" ? .03 + g.loud * .22 : ["found", "keeper"].includes(g.phase) ? .2 : g.phase === "calls" && S.speak.left > 0 && S.speak.id !== "chair" ? .1 : 0; if (!level && !drone) return;
    audio ??= new AudioContext(); if (!drone) { const v = audio.createGain(); v.gain.value = 0; v.connect(audio.destination); for (const f of [58, 58.7, 116.4]) { const o = audio.createOscillator(); o.frequency.value = f; o.connect(v); o.start(); } drone = v; } drone.gain.setTargetAtTime(level, audio.currentTime, .12);
  }

  /* ---------- drawing ---------- */
  const fit = (canvas, w, h, k) => { const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } return canvas.getContext("2d"); };
  const dpr = () => Math.min(2, devicePixelRatio || 1) * S.sharp;
  function size() {
    const v = $("view"), w = v.clientWidth, h = v.clientHeight, film = document.body.classList.contains("film"); if (!w || !h) return; S.size = [w, h]; const L = w < 640 ? TALL : WIDE, turned = L !== S.L; S.L = L; if (turned) arrange(true); const k = S.k = film ? 1 : L === TALL ? Math.min((w - 10) / L.W, (h - 8) / L.H) : Math.min(w * .88 / L.W, (h - 26) / L.H), pw = L.W * k, ph = L.H * k, p = $("pane").style, x = (w - pw) / 2, y = (h - ph) / 2 + (L === WIDE ? 3 : 0);
    S.fresh = true; Object.assign(p, { left: x + "px", top: y + "px", width: pw + "px", height: ph + "px", transform: film ? S.pose : "" }); pictures.clear();
    for (const [i, el] of [...document.querySelectorAll(".side")].entries()) Object.assign(el.style, { width: pw + "px", height: ph + "px", top: y + "px", left: (i ? x + pw + 14 : x - pw - 14) + "px" });
    Object.assign($("map").style, { left: (L.X0 - 711 * L.DEG / 4.87) * k + "px", top: (L.Y0 - 380 * L.DEG / 4.87) * k + "px", width: 1600 * L.DEG / 4.87 * k + "px", height: 600 * L.DEG / 4.87 * k + "px" }); $("town").style.transform = GLASS.css(GLASS.ground(L), k);
    const at = (b, [bx, by, bw, bh]) => Object.assign(b.style, { left: bx / L.W * 100 + "%", top: by / L.H * 100 + "%", width: bw / L.W * 100 + "%", height: bh / L.H * 100 + "%" });
    [...$("spots").children].forEach((b, i) => at(b, i < 4 ? L.win[SLOTS[i]] : i < 15 ? [L.tabs[i - 4][0], L.tabs[i - 4][1], 84 * L.tab, 27.4 * L.tab] : [...L.keys[i - 15], L.key, L.key]));
    deckSize(w, h); backdrop(); S.still = true; wake();
  }
  function backdrop() {                                                         // the room behind the glass, out of focus: a small picture made large
    const c = $("room"), x = c.getContext("2d"); c.width = 240; c.height = 135; const f = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }; x.filter = "blur(1.6px)"; f(-5, -5, 250, 145, "#090b0f");
    if (!S.behind) { f(0, 0, 240, 10, "#14171c"); for (const u of [40, 62, 150, 176, 212]) f(u, 0, 3, 9, "#333940"); f(-4, 5, 14, 6, "#8a5c18"); f(-4, 14, 12, 4, "#56767c"); f(-4, 20, 9, 9, "#4a8b90"); f(228, 18, 14, 3, "#3b444a"); f(224, 40, 18, 6, "#59646a"); f(228, 62, 14, 5, "#4a545b"); f(0, 34, 8, 60, "#101a20"); f(-2, 70, 8, 5, "#7a1626"); }
    else { f(0, 10, 240, 12, "#17313c"); f(0, 22, 240, 5, "#75736c"); for (let r = 0; r < 22; r++) for (let k = 0; k < 8; k++) f(k * 31 + 1, 30 + r * 4.4, 28, 1.4, (r * 5 + k * 3) % 7 ? "#20262c" : "#a7a69e"); x.save(); x.translate(56, 34); x.rotate(.42); f(-18, -60, 34, 90, "#2b323a"); f(-18, 14, 34, 12, "#a01626"); f(-24, 26, 46, 30, "#0d1013"); x.restore(); for (const u of [54, 160, 198, 233]) f(u, 7, 2, 2, "#fff"); }
    x.filter = "none";
  }
  const picture = (who, slot) => { const L = S.L, key = who + slot, k = S.k * dpr(); if (!pictures.has(key)) { const [, , w, h] = GLASS.inner(L, slot), c = document.createElement("canvas"), x = fit(c, w, h, k); x.scale(k, k); PEOPLE.draw(x, who, 0, 0, w, h); pictures.set(key, c); S.fresh = true; } return pictures.get(key); };
  function town() {                                                             // from orbit one square is forty metres; from the ship every roof is there
    if (!townImage.complete || !townImage.naturalWidth) return; const fine = ["look", "found", "keeper", "quiet"].includes(g.phase), key = fine + "|" + g.watch.flip; if (S.fine === key) return; S.fine = key; const x = $("town").getContext("2d", { willReadFrequently: true }); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 1500, 1200); let from = townImage; if (!fine) { from = document.createElement("canvas"); from.width = 150; from.height = 120; from.getContext("2d").drawImage(townImage, 0, 0, 150, 120); }
    x.setTransform(g.watch.flip ? -1 : 1, 0, 0, 1, g.watch.flip ? 1500 : 0, 0); x.imageSmoothingEnabled = fine; x.drawImage(from, 0, 0, 1500, 1200);
    x.imageSmoothingEnabled = true; x.globalCompositeOperation = "destination-in"; for (const v of [0, 1]) { const f = x.createLinearGradient(0, 0, v ? 0 : 1500, v ? 1200 : 0), e = v ? .2 : .14; f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(e, "#000"); f.addColorStop(1 - (v ? .04 : e), "#000"); f.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = f; x.fillRect(0, 0, 1500, 1200); } x.globalCompositeOperation = "source-over"; wake();
  }
  function draw() {
    S.drawn = (S.drawn || 0) + 1; DECK.blink.on = !calm.matches; const start = performance.now(), L = S.L, k = S.k * dpr();
    if (S.shot === "glass") {
      const st = { game: g, layers: S.layers, up: g.stations, push: S.push, t: S.t, day, watch: g.n, time: clock(g.phase === "rings" ? g.at : g.now), name: "RESEARCH SHIP AIRGLOW", rail: "AIRGLOW WATCH", key: keyOf(), level: ["look", "found", "keeper"].includes(g.phase) ? g.loud : null };
      const name = (slot) => late() ? { id: "keeper" + g.n, who: g.watch.keeper, post: g.watch.town } : CALLERS[SLOTS.indexOf(slot)];
      st.wins = SLOTS.filter((id) => S.drop[id] < 1).map((slot) => { const p = name(slot); return { slot, name: p.who.toUpperCase(), note: { chair: "OFFICE", grey: "GH 1", flat: "FP 2", goat: "GC 3" }[p.id] || "TOWN", speaking: S.speak.left > 0 && (S.speak.id === p.id || (S.speak.id === "keeper" && late())), picture: picture(p.id, slot), drop: S.drop[slot] }; });
      $("map").style.transform = `translateX(${-S.push * L.W * 1.12 * S.k}px)`; $("map").style.visibility = S.push < 1 ? "" : "hidden"; $("ground").style.transform = `translateX(${(1 - S.push) * L.W * 1.12 * S.k}px)`; $("ground").style.visibility = S.push > 0 ? "" : "hidden";
      let c = fit($("moving"), L.W * S.k, L.H * S.k, dpr()); c.setTransform(k, 0, 0, k, 0, 0); GLASS.live(c, L, st);
      if (S.still || st.level !== null) { c = fit($("still"), L.W * S.k, L.H * S.k, dpr()); c.setTransform(k, 0, 0, k, 0, 0); GLASS.still(c, L, st); }
      if (L === WIDE && S.still) for (const el of document.querySelectorAll(".side canvas")) { const x = fit(el, L.W, L.H, .5); x.setTransform(.5, 0, 0, .5, 0, 0); x.clearRect(0, 0, L.W, L.H); if (S.push < .5) x.drawImage($("map"), 0, 288, 1600, 600); else { x.fillStyle = "rgba(60,68,80,.3)"; x.fillRect(0, 150, L.W, L.H); } x.drawImage($("moving"), 0, 0, L.W, L.H); x.drawImage($("still"), 0, 0, L.W, L.H); }
    } else if (S.shot === "deck") drawDeck(); else drawDesk();
    const ms = performance.now() - start; S.still = false; if (S.frozen || S.fresh) { S.fresh = false; return; }   // a picture that also made portraits or the room does not count
    if (ms > 400 || (ms > 70 && (S.slow = (S.slow || 0) + 1) > 4)) { S.slow = 0; S.tired = true; if (S.sharp > .5) { S.sharp = Math.max(.5, S.sharp * (ms > 400 ? .5 : .7)); pictures.clear(); } }
  }
  const quad = (w, h, [a, b, d, e], k, ox = 0, oy = 0) => {                      // the matrix that lays a w x h picture on four corners
    const [x0, y0, x1, y1, x2, y2, x3, y3] = [a, b, d, e].flatMap(([x, y]) => [(x - ox) * k, (y - oy) * k]), dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, z = dx1 * dy2 - dx2 * dy1, p = (dx3 * dy2 - dx2 * dy3) / z, q = (dx1 * dy3 - dx3 * dy1) / z;
    return GLASS.css([[(x1 - x0 + p * x1) / w, (x3 - x0 + q * x3) / h, x0], [(y1 - y0 + p * y1) / w, (y3 - y0 + q * y3) / h, y0], [p / w, q / h, 1]]);
  };
  const D = { cam: "far", k: 1, x: 0, y: 0, dk: 1, dx: 0, dy: 0 }, flat = {}, FLATS = { left: [420, 400], middle: [440, 500], right: [440, 400] };
  function deckSize(w, h) {
    D.cam = w < 640 ? "near" : "far"; const [cx, cy, cw, ch] = DECK.CAMS[D.cam]; D.k = Math.max(w / cw, h / ch); D.x = cx + (cw - w / D.k) / 2; D.y = cy + (ch - h / D.k) * (D.cam === "far" ? .22 : .3); D.w = w; D.h = h;
    D.dk = D.cam === "near" ? Math.max(w / 800, h / 900) : Math.min(w / DECK.DESK.w * 1.02, h / 800); if (D.cam === "far") D.dk = Math.max(D.dk, w / DECK.DESK.w); D.dx = D.cam === "near" ? DECK.DESK.w - 20 - w / D.dk : (DECK.DESK.w - w / D.dk) / 2; D.dy = D.cam === "near" ? 60 : Math.min(40, 960 - h / D.dk); if (D.dy < 0) D.dy = 0;
    for (const [n, [fw, fh]] of Object.entries(FLATS)) flat["s" + n].style.transform = quad(fw, fh, DECK.SHEETS[n], D.k, D.x, D.y); for (const [n, [fw, fh]] of Object.entries(DECK.FLAT)) flat["d" + n].style.transform = quad(fw, fh, DECK.DESK.screens[n], D.dk, D.dx, D.dy);
    [...$("seats").children].forEach((b, i) => { const [x, y, bw, bh] = DECK.SEATS[D.cam][STATIONS[i].id]; Object.assign(b.style, { left: (x - D.x) * D.k - 4 + "px", top: (y - D.y) * D.k - 6 + "px", width: bw * D.k + 8 + "px", height: Math.max(26, bh * D.k + 12) + "px" }); }); D.room = "";
  }
  function canvasFor(el, w, h) { el.style.width = w + "px"; el.style.height = h + "px"; return fit(el, w, h, dpr() / S.sharp); }   // drawn once and then left alone, so always sharp
  function drawDeck() {
    const turning = g.busy && !calm.matches && Math.sin(S.t * 12) > 0, key = [D.w, D.h, STATIONS.map((s) => g.stations[s.id][0]).join(""), turning].join("|");
    if (D.room !== key) { D.room = key; S.fresh = true; const c = canvasFor($("crowd"), D.w, D.h), k = D.k * dpr() / S.sharp; c.setTransform(k, 0, 0, k, -D.x * k, -D.y * k); DECK.room(c, { up: g.stations, t: S.t }, D.cam); const f = canvasFor($("front"), D.w, D.h); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, 9999, 9999); f.setTransform(k, 0, 0, k, -D.x * k, -D.y * k); DECK.arms(f); }
    for (const [n, [w, h]] of Object.entries(FLATS)) DECK.sheet(flat["s" + n].getContext("2d"), n, w, h, g, S.t);
  }
  function drawDesk() {
    const key = [D.w, D.h].join("|"); if (D.table !== key) { D.table = key; S.fresh = true; const c = canvasFor($("table"), D.w, D.h), k = D.dk * dpr() / S.sharp; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#0b0e12"; c.fillRect(0, 0, 9999, 9999); c.setTransform(k, 0, 0, k, -D.dx * k, -D.dy * k); DECK.desk(c); const f = canvasFor($("cup"), D.w, D.h); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, 9999, 9999); f.setTransform(k, 0, 0, k, -D.dx * k, -D.dy * k); DECK.cup(f); }
    for (const n of Object.keys(DECK.FLAT)) DECK.screen(flat["d" + n].getContext("2d"), n, g, S.t);
  }

  /* ---------- time: a picture is drawn only when something moves ---------- */
  let last = 0, ticking = 0, due = 0;
  const pace = () => {                                                          // pictures a second that are needed now; 0: stand still
    if (S.moves.length || g.phase === "fly") return 60; if (g.busy) return calm.matches ? 6 : 30; if (calm.matches) return 0; const rate = S.tired ? .5 : 1;
    if (S.shot !== "glass") return g.stations.fans === "flight" || g.pick ? 12 * rate : 0; if (S.speak.left > 0 && SLOTS.some((id) => S.drop[id] < 1)) return 20 * rate; if (["look", "found", "keeper"].includes(g.phase) && S.push) return 20 * rate; if (g.phase === "rings" && g.met) return 15 * rate; return S.layers.has("Winds") && !S.push ? 12 * rate : 0;
  };
  function step(dt) {
    S.t += dt; const was = g.phase, before = g.events.length; if (S.speak.left > 0) S.speak.left -= dt; const moved = S.moves.length; advance(dt); g.step(dt); hum(); if (g.phase !== was || g.events.length !== before) after(); else if (moved && !S.moves.length) paint(); draw();
  }
  function tick(now) { ticking = 0; if (S.frozen) return; const rate = pace(); if (!rate && !S.still) { last = 0; return; } if (last && now - due < 1000 / (rate || 60) - 4) return wake(); const dt = last ? Math.min(.2, (now - last) / 1000) : 1 / 60; last = due = now; step(dt); if (pace() || S.still) return wake(); last = 0; if (S.sharp < 1) { const low = S.sharp, tired = S.tired; S.sharp = 1; S.still = S.fresh = true; pictures.clear(); draw(); S.sharp = low; S.tired = tired; pictures.clear(); } }   // the picture that stays is always a sharp one
  function wake() { if (!ticking && !S.frozen) ticking = requestAnimationFrame(tick); }

  /* ---------- start ---------- */
  const button = (box, data, does) => { const b = Object.assign(document.createElement("button"), { type: "button" }); Object.assign(b.dataset, data); b.onclick = () => { beep(520); does(); after(); }; $(box).append(b); return b; };
  SLOTS.forEach((slot, i) => button("spots", { slot }, () => { if (late()) return speak("keeper"); if (g.phase === "calls") ask(CALLERS[i].id); else speak(CALLERS[i].id); }));
  TABS.forEach(([, name]) => button("spots", { layer: name }, () => layer(name)).setAttribute("aria-label", name + " on the map"));
  KEYS.forEach(([, name], i) => button("spots", { key: i }, () => { press(i); if (i === 3) backdrop(); }).setAttribute("aria-label", name));
  STATIONS.forEach((s) => { const b = button("crew", {}, () => choose(s.id)); b.textContent = s.name; button("seats", {}, () => choose(s.id)).append(Object.assign(document.createElement("span"), { textContent: s.name })); });
  for (const [box, set, p] of [["sheets", FLATS, "s"], ["screens", DECK.FLAT, "d"]]) for (const [n, [w, h]] of Object.entries(set)) { const c = flat[p + n] = document.createElement("canvas"); c.width = w; c.height = h; $(box).append(c); }
  for (const c of document.querySelectorAll("#stage canvas")) c.addEventListener("contextrestored", () => { S.fine = null; D.room = D.table = ""; pictures.clear(); town(); S.still = true; if (S.frozen) draw(); else wake(); });   // a canvas that lost its picture gets it again
  addEventListener("resize", () => { size(); }); townImage.onload = town; $("map").onload = () => { S.still = true; wake(); }; calm.addEventListener?.("change", () => { settle(); wake(); }); document.addEventListener("visibilitychange", () => { hum(); wake(); });
  $("stage").focus({ preventScroll: true }); speak("chair"); paint(); size(); const ready = document.fonts.ready.then(() => Promise.all(["Airglow Head", "Airglow Figures", "Airglow Text"].map((f) => document.fonts.load(`20px "${f}"`)))).then(() => townImage.decode?.().catch(() => 0)).then(() => { town(); S.still = true; wake(); });

  /* for test.js, capture.js and the thumbnail */
  return { S, g, ready, after, show: (n) => { show(n); after(); }, touch, press, layer, size, draw, settle,
    hold(on = true) { S.frozen = on; if (!on) { last = 0; wake(); } }, step(t, dt = 1 / 30) { for (let i = 0; i < Math.round(t / dt); i++) { S.t += dt; if (S.speak.left > 0) S.speak.left -= dt; advance(dt); g.step(dt); if (g.events.length) after(); } paint(); draw(); },
    film(on = true) { const H = [[1.92725453671, -.11232422473, 69.11642389922], [.07215205258, 1.76601357857, 8.4959382048], [8.3698474e-5, -1.23365082e-4, 1]]; S.pose = GLASS.css(H.map((r) => [r[0] / 1.6, r[1] / 1.6, r[2]])); document.body.classList.toggle("film", on); size(); draw(); } };
})();
