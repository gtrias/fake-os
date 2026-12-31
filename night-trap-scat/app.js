"use strict";
/* Hands, looks and clock of the page. The rules are in party.js; what is drawn, in desk.js and classic.js. */
(function () {
  const P = PARTY, $ = (id) => document.getElementById(id), stage = $("stage"), canvas = $("screen"), [out, onTube, onStrip] = ["screen", "tube", "strip"].map((id) => $(id).getContext("2d", { alpha: false }));
  let G = P.fresh(), L = DESK.WIDE, scale = 1, quality = 1, dirty = true, frames = 0, frozen = false, after = 0, last = 0, drawn = 0, gap = 1000 / 24, quick = 0, slow = 0, turnOf = 0, first = false, warming = 0;
  const calmer = matchMedia("(prefers-reduced-motion: reduce)"), V = { look: "console", over: null, marked: false, menu: 0, calm: calmer.matches, tick: 0, clock: 0, small: [], parts: {}, rate: 1 };
  calmer.addEventListener("change", () => { V.calm = calmer.matches; dirty = true; });

  /* ---- buttons over the picture ---- */
  const rooms = P.ROOMS.map((name, i) => { const b = document.createElement("button"); b.type = "button"; b.id = "room-" + (i + 1); b.textContent = `${i + 1} ${name.toLowerCase()}`; b.title = name.toLowerCase(); b.addEventListener("click", () => enter(i)); b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { V.over = i; dirty = true; } }); b.addEventListener("pointerleave", () => { if (V.over === i) { V.over = null; dirty = true; } }); $("rooms").append(b); return b; });
  P.LIST.forEach(([t, what, where]) => { const li = document.createElement("li"), b = document.createElement("b"); b.textContent = t; li.append(b, ` ${what}, ${where}`); $("list").querySelector("ol").append(li); });

  function place() {
    const small = innerWidth <= 700, plate = V.look === "plate"; L = plate ? (small ? CLASSIC.LONG : CLASSIC.BIG) : small ? DESK.TALL : DESK.WIDE;
    const w = document.documentElement.clientWidth, room = small ? Infinity : Math.max(300, innerHeight - document.querySelector(".site-bar").offsetHeight - (innerWidth <= 1080 ? 250 : plate ? 128 : 150)); scale = Math.min(w / L.W, room / L.H); const dpr = devicePixelRatio || 1; if (plate) scale = Math.max(1, Math.floor(scale * dpr * (small ? 8 : 1)) / (small ? 8 : 1)) / dpr;
    stage.style.width = L.W * scale + "px"; stage.style.height = L.H * scale + "px"; stage.classList.toggle("loose", !small && !plate && L.W * scale < w - 4); stage.classList.toggle("plate", plate); V.k = plate ? 1 : scale * Math.min(dpr, 2); size(canvas, Math.round(L.W * V.k), Math.round(L.H * V.k)); if (!plate) live();
    const put = (el, [x, y, a, b]) => Object.assign(el.style, { left: x * scale + "px", top: y * scale + "px", width: a * scale + "px", height: b * scale + "px" }); rooms.forEach((b, i) => put(b, L.rooms[i])); put($("glass"), L.tube); put($("lens"), plate ? [92, 143, 45, 10] : [L.bar[0], L.bar[1], L.bar[2] * 9, L.bar[3]]);
    const [x, y, a, b] = L.tube, row = (i) => plate ? [x + a - 86, y + b - 29 + i * 11, 82, 11] : [x + a * .55, y + b * (L.menu[2 + i] - .01), a * .43, b * (L.menu[3] - L.menu[2])]; put($("go"), small ? [x, y, a, b * (G.hold ? .84 : 1)] : row(0)); put($("new"), row(1)); dirty = true; clearTimeout(warming); warming = setTimeout(warm, 60, 0);
  }
  /* A canvas of a new size is empty, so what was on it is forgotten; the same size keeps its picture. */
  function size(c, w, h) { if (c.width === w && c.height === h && V[c.id] === L.name) return false; c.width = w; c.height = h; V[c.id] = L.name; V.desk = c === canvas ? "" : V.desk; return true; }
  /* Only the glass and the strip move, so they have their own small canvases, on whole points of the screen. The desk always keeps all its points. */
  function live() {
    const k = V.k, q = k * quality, at = (id, [x, y, w, h]) => { const c = $(id), a = Math.round(x * k), b = Math.round(y * k); if (size(c, Math.round(w * q), Math.round(h * q))) { V.glass = id === "tube" ? "" : V.glass; if (id === "strip") V.mode = ""; } Object.assign(c.style, { left: a / k * scale + "px", top: b / k * scale + "px", width: c.width / q * scale + "px", height: c.height / q * scale + "px" }); return [a, b]; };
    const [bx, by, bw, bh] = L.black; at("tube", L.tube); const [a, b] = at("strip", [bx, by + 1, bw, bh - 2]); onStrip.setTransform(q, 0, 0, q, -a * quality, -b * quality); V.full = Math.round(L.tube[2] * k) / 570; dirty = true;
  }
  /* While nobody waits, the walls of all rooms and the small pictures are made ready, one at a time. */
  function warm(i) { if (V.look === "plate" || i > 16) return; if (i < 8) { if (!V.small[i]) { thumb(i); dirty = true; } } else if (i < 16) PICTURES.wall(i - 8, V.full); else DESK.shell(L, V.k); warming = setTimeout(warm, 30, i + 1); }

  /* ---- words ---- */
  const playing = () => !G.hold && ["run", "ask", "last"].includes(G.phase), set = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  /* The same sentence again would be silent, for a screen reader and for the eye: a space at its end makes it new, and it lights up for a moment. */
  function tell(text, now = false) { const say = $("say"); if (text) { const again = say.textContent === text; say.textContent = again ? text + "\u00a0" : text; say.classList.remove("again"); if (again || say.dataset.last === text) { void say.offsetWidth; say.classList.add("again"); } say.dataset.last = text; } say.classList.toggle("now", now); }
  /* A button that would do nothing is off, and out of the way of Tab. If it had the focus, the hint gets it. */
  function off(b, v) { if (b.disabled === v) return; if (v && document.activeElement === b) $("hint").focus({ preventScroll: true }); b.disabled = v; }
  function words() {
    const plays = playing(); off($("shoot"), !plays); off($("turn"), !plays); off($("pause"), !plays && !G.hold); for (const b of rooms) off(b, !plays && G.phase !== "wait"); $("glass").hidden = $("lens").hidden = !plays;
    document.body.classList.toggle("waiting", G.phase === "wait");
    const now = plays && P.on(G) && !G.kept.has(P.on(G)), [name, tone] = P.LAMPS[G.filter];
    set($("where"), G.phase === "wait" ? "Otis is seventy tonight" : P.ROOMS[G.room].toLowerCase()); set($("turn").children[1], "Filter: " + name); if (V.tone !== tone) $("turn").style.setProperty("--tone", V.tone = tone); $("turn").classList.toggle("off", plays && G.phase !== "ask" && G.filter !== P.lamp(G)); $("shoot").classList.toggle("now", !!now); set($("shoot").firstChild, now ? "Now! Keep it " : "Keep the picture ");
    set($("pause").firstChild, G.hold ? "Continue " : "Hold "); rooms.forEach((b, i) => { const v = String(i === G.room); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); });
    [...$("list").querySelectorAll("li")].forEach((li, i) => { const [m, s] = P.LIST[i][0].split(":"); li.classList.toggle("past", G.phase !== "wait" && G.t > m * 60 + +s + 8); });
  }
  function news() {
    for (const { what, text } of G.news.splice(0)) { SOUND.play(what); dirty = first = true; if (what === "resume") tell(P.overheard(G) || text); else if (what !== "moment" && what !== "loaded") tell(text, what === "now"); if (what === "room" && !text) tell("Nobody here at the moment."); if (what === "end") after = 1.8; if (["hold", "resume", "begin", "end"].includes(what)) menu(); }
    if (P.on(G) && $("say").dataset.last === P.on(G).now) $("say").classList.add("now"); words();
  }
  /* Every key and button gets an answer: when the rules have none, the hint is one. */
  const answer = (r) => { const said = G.news.length; news(); if (!r && !said) hint(); };
  const enter = (i) => { answer(G.phase === "wait" ? P.begin(G, i) : P.look(G, i)); };

  /* ---- the menu on the glass: begin, continue, new party ---- */
  function menu() {
    const open = G.phase === "wait" || G.hold, had = $("menu").contains(document.activeElement); $("menu").hidden = !open; $("new").hidden = !G.hold; $("go").textContent = G.hold ? "Continue" : "Begin"; V.menu = 0; if (open) { place(); $("go").focus(); } words(); if (!open && (had || document.activeElement === document.body)) $("shoot").focus({ preventScroll: true }); dirty = true;
  }
  function start() { answer(G.hold ? P.hold(G, false) : P.begin(G)); }
  function renew() { G = P.fresh(); after = 0; V.clock = 0; for (const id of ["tab-console", "tab-plate"]) $(id).disabled = false; $("album").hidden = true; $("stage").hidden = $("under").hidden = false; P.begin(G); place(); news(); $("shoot").focus({ preventScroll: true }); scrollTo(0, 0); }
  $("go").addEventListener("click", start); $("new").addEventListener("click", renew); $("again").addEventListener("click", renew); for (const [i, id] of ["go", "new"].entries()) for (const e of ["focus", "pointerenter"]) $(id).addEventListener(e, () => { V.menu = i; dirty = true; });

  const shoot = () => answer(P.shoot(G)), turn = () => answer(P.turn(G)), pause = () => answer(P.hold(G)); function hint() { tell(P.hint(G)); }
  $("shoot").addEventListener("click", shoot); $("glass").addEventListener("click", shoot); $("turn").addEventListener("click", turn); $("lens").addEventListener("click", turn); $("pause").addEventListener("click", pause); $("hint").addEventListener("click", hint);
  for (const id of ["glass", "lens"]) $(id).addEventListener("pointerdown", (e) => e.preventDefault());

  function look(name) { if (V.look === name) return tell(`This is the ${name === "plate" ? "look of 1992" : "console of 2017"} already.`); V.look = name; for (const [id, n] of [["tab-console", "console"], ["tab-plate", "plate"]]) $(id).setAttribute("aria-selected", n === name); place(); words(); }
  $("tab-console").addEventListener("click", () => look("console")); $("tab-plate").addEventListener("click", () => look("plate"));
  const toggle = (id, f) => $(id).addEventListener("click", () => { const v = $(id).getAttribute("aria-pressed") !== "true"; $(id).setAttribute("aria-pressed", v); f(v); }); toggle("slow", (v) => { V.rate = v ? .5 : 1; }); toggle("sound", (v) => SOUND.set(v));

  /* ---- keys ---- */
  const inBar = (e) => e.target.closest?.(".site-bar");
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, done = () => e.preventDefault();
    if (k === "F1" || k === "F2") { done(); if ($("stage").hidden) return; return look(k === "F1" ? "console" : "plate"); } if (inBar(e) && [" ", "Enter"].includes(k)) return; if (G.phase === "end") return;
    if (k === " " && playing()) { done(); if (!e.repeat) shoot(); return; }
    if (e.repeat && !k.startsWith("Arrow")) { if (k === "Enter") done(); return; }
    if (/^[1-8]$/.test(k)) { done(); return enter(k - 1); }
    if (k.startsWith("Arrow")) { if (G.hold && /Up|Down/.test(k)) { done(); return $(document.activeElement.id === "go" ? "new" : "go").focus(); } if (!playing()) return; done(); const c = G.room % 4, r = G.room >> 2, at = { ArrowLeft: r * 4 + (c + 3) % 4, ArrowRight: r * 4 + (c + 1) % 4, ArrowUp: (1 - r) * 4 + c, ArrowDown: (1 - r) * 4 + c }[k]; const r1 = P.look(G, at); if ($("rooms").contains(document.activeElement)) rooms[G.room].focus(); return answer(r1); }
    const f = { c: turn, p: pause, Escape: pause, h: hint, "?": hint }[k.length === 1 ? k.toLowerCase() : k]; if (f) { done(); f(); }
  });
  /* a button would also be pressed when the space bar comes up */
  addEventListener("keyup", (e) => { if (e.key === " " && playing() && !inBar(e)) e.preventDefault(); });

  /* ---- the album ---- */
  function album() {
    const kept = [...G.kept.keys()], n = kept.length, todo = [], next = () => { todo.shift()?.(); if (todo.length) requestAnimationFrame(next); }; set($("pages"), `Otis’s album: ${n} ${n === 1 ? "picture" : "pictures"} of ${P.REACH}`); set($("verdict"), `${P.verdict(G)} There were ${P.MOMENTS.length} moments, but always two at a time.${G.tries ? ` The cake took you ${G.tries + 1} tries.` : " And you knew where the cake was."}`);
    $("cards").replaceChildren(...kept.sort((a, b) => b.at - a.at).map((m) => { const f = document.createElement("figure"), c = document.createElement("canvas"), t = document.createElement("figcaption"), s = document.createElement("small"), k = m.last ? 1.6 : .8; f.className = m.last ? "last" : ""; c.width = 570 * k; c.height = 417 * k; c.setAttribute("role", "img"); c.setAttribute("aria-label", m.now); const t0 = G.kept.get(m); todo.push(() => { const g = c.getContext("2d"); g.scale(k, k); PICTURES.paint(g, m.room, t0, { k, calm: true, party: !!m.last }); c.dataset.done = 1; }); s.textContent = `${P.ROOMS[m.room].toLowerCase()}, ${DESK.time(m.at)}`; t.append(m.name, s); f.append(c, t); return f; }));
    const missed = P.MOMENTS.filter((m) => !G.kept.has(m)); $("missing").hidden = !missed.length; $("missed").replaceChildren(...missed.map((m) => { const li = document.createElement("li"), b = document.createElement("b"), at = G.seat.get(m); b.textContent = m.name; li.append(b, `. ${DESK.time(m.at)}, ${P.ROOMS[m.room].toLowerCase()}; ${at === m.room ? "you were there" : "you were looking at the " + P.ROOMS[at].toLowerCase()}.`); return li; }));
    $("stage").hidden = $("under").hidden = true; $("album").hidden = false; $("album").scrollTop = 0; $("again").focus(); scrollTo(0, 0); for (const id of ["tab-console", "tab-plate"]) $(id).disabled = true; next();
  }

  /* ---- the clock and the pictures ---- */
  const alive = () => !G.hold && (G.phase === "run" || G.phase === "last" || (G.phase !== "wait" && (G.charge < 1 || G.flash < 1)) || after > 0);
  function step(dt) { P.step(G, dt); if (!G.hold) V.clock += dt; if (after > 0 && (after -= dt) <= 0) { after = 0; album(); } if (G.news.length) news(); else if (P.on(G) !== V.was) { V.was = P.on(G); words(); } SOUND.music(G.t, G.phase === "run" && !G.hold && G.room === 3 && G.t > 42 && G.t < 176); }
  /* One small picture. It keeps its size when the quality of the moving parts changes. */
  function thumb(i) { const [, , w, h] = L.rooms[i], c = V.small[i] ??= document.createElement("canvas"), a = Math.max(8, Math.round(w * V.k)), b = Math.max(6, Math.round(h * V.k)); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } c.name = name(i); c.version = (c.version ?? 0) + 1; DESK.view(c.getContext("2d"), G, V, i, 0, 0, a, b, a / 570); }
  const name = (i) => { const last = G.phase === "last" || G.phase === "end"; return last && i === 3 ? "" : PICTURES.still(i, last ? 999 : G.phase === "ask" ? 251.9 : G.t); };
  /* The next one that has something new: a room where somebody moves, or whose lamps have changed. */
  function nextThumb() { for (let n = 0; n < 8; n++) { const i = turnOf = (turnOf + 1) % 8, c = V.small[i], now = name(i); if (!c || !now || c.name !== now) return thumb(i); } }
  /* all: for captures and for a page that has just changed. quick: the answer to a key, so the glass and the strip go first and the rest follows in the next picture. */
  function draw(all, quick) {
    if ($("stage").hidden) return; const t = performance.now(); V.tick = Math.floor(V.clock * 12); frames++; dirty = false;
    if (V.look === "plate") { CLASSIC.draw(out, G, V, L); return performance.now() - t; }
    if (!(G.hold || G.phase === "wait" || P.lost(G))) { if (all) for (let i = 0; i < 8; i++) thumb(i); else if (!quick && frames % 2) nextThumb(); }
    if (all) { V.desk = V.glass = V.mode = ""; } if (quick) dirty = true; else { out.setTransform(V.k, 0, 0, V.k, 0, 0); DESK.desk(out, G, V, L, V.k); }
    DESK.tube(onTube, G, V, L, V.full); DESK.strip(onStrip, G, V, L); return performance.now() - t;
  }
  function pace(cost) { // a slow machine gets fewer points and fewer pictures, a quick one more
    if (cost > 400 && quality > .5) { quality = Math.max(.5, quality * .6); quick = slow = 0; gap = 125; return live(); } if (cost > 70) { quick = 0; if (++slow > 5) { slow = 0; if (gap < 120) gap = Math.min(125, gap * 1.6); else if (quality > .5) { quality = Math.max(.5, quality * .75); live(); } } } else if (cost < 30) { slow = 0; if (++quick > 20) { quick = 0; if (gap > 43) gap = Math.max(1000 / 24, gap / 1.4); else if (quality < 1) { quality = Math.min(1, quality * 1.2); live(); } } }
  }
  let beatAt = 0;
  function loop(now) {
    requestAnimationFrame(loop); if (frozen) return; const dt = Math.min(.25, (now - last) / 1000); last = now; if (alive()) step(dt * V.rate); const every = V.calm ? 1000 : gap; if (!(dirty || (alive() && now - drawn >= every - 4))) return;
    const wait = now - beatAt; const busy = drawn && now - drawn < every * 2; drawn = beatAt = now; const cost = draw(V.calm, first); first = false; if (cost !== undefined) pace(Math.max(cost, busy ? wait - every : 0));
  }
  addEventListener("resize", () => { place(); draw(true); }); place(); menu(); words(); requestAnimationFrame(loop);

  /* for tests and captures; not a part of the console */
  window.WALLFLOWER = { get G() { return G; }, V, get L() { return L; }, get scale() { return scale; }, get frames() { return frames; }, get quality() { return quality; }, look, freeze(v = true) { frozen = v; if (!v) last = performance.now(); }, full() { quality = 1; place(); }, skip(s, dt = .05) { for (; s > 1e-9; s -= dt) step(Math.min(dt, s)); if (dirty || alive()) draw(true); }, to(t) { while (G.phase === "run" && G.t < t) step(Math.min(.05, t - G.t)); draw(true); }, draw: () => draw(true), reset() { G = P.fresh(); after = 0; V.clock = 0; $("album").hidden = true; $("stage").hidden = $("under").hidden = false; for (const id of ["tab-console", "tab-plate"]) $(id).disabled = false; menu(); draw(true); }, press: { start, shoot, turn, pause, hint, look: (i) => { P.look(G, i); news(); } } };
})();
