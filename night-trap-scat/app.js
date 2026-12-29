"use strict";
/* Hands, looks and clock of the page. The rules are in party.js; what is drawn, in desk.js and classic.js. */
(function () {
  const P = PARTY, $ = (id) => document.getElementById(id), stage = $("stage"), canvas = $("screen"), out = canvas.getContext("2d");
  let G = P.fresh(), L = DESK.WIDE, scale = 1, quality = 1, dirty = true, frames = 0, frozen = false, after = 0, last = 0, drawn = 0, gap = 1000 / 24, quick = 0, slow = 0, turnOf = 0;
  const calmer = matchMedia("(prefers-reduced-motion: reduce)"), V = { look: "console", over: null, marked: false, menu: 0, calm: calmer.matches, tick: 0, clock: 0, small: [], rate: 1 };
  calmer.addEventListener("change", () => { V.calm = calmer.matches; dirty = true; });

  /* ---- buttons over the picture ---- */
  const rooms = P.ROOMS.map((name, i) => { const b = document.createElement("button"); b.type = "button"; b.id = "room-" + (i + 1); b.textContent = `${i + 1} ${name.toLowerCase()}`; b.title = name.toLowerCase(); b.addEventListener("click", () => act(P.look(G, i))); b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { V.over = i; dirty = true; } }); b.addEventListener("pointerleave", () => { if (V.over === i) { V.over = null; dirty = true; } }); $("rooms").append(b); return b; });
  P.LIST.forEach(([t, what, where]) => { const li = document.createElement("li"), b = document.createElement("b"); b.textContent = t; li.append(b, ` ${what}, ${where}`); $("list").querySelector("ol").append(li); });

  function place() {
    const small = innerWidth <= 700, plate = V.look === "plate"; L = plate ? (small ? CLASSIC.LONG : CLASSIC.BIG) : small ? DESK.TALL : DESK.WIDE;
    const w = document.documentElement.clientWidth, room = small ? Infinity : Math.max(300, innerHeight - document.querySelector(".site-bar").offsetHeight - (innerWidth <= 1080 ? 250 : plate ? 128 : 150)); scale = Math.min(w / L.W, room / L.H); const dpr = devicePixelRatio || 1; if (plate) scale = Math.max(1, Math.floor(scale * dpr * (small ? 8 : 1)) / (small ? 8 : 1)) / dpr;
    stage.style.width = L.W * scale + "px"; stage.classList.toggle("loose", !small && !plate && L.W * scale < w - 4); stage.style.height = L.H * scale + "px"; const k = plate ? scale * dpr : scale * Math.min(dpr, 2) * quality; canvas.width = Math.round(L.W * k); canvas.height = Math.round(L.H * k); V.k = k; V.full = k / (plate ? 1 : quality); // what is kept (walls, desk) stays at the full size
    const put = (el, [x, y, a, b]) => Object.assign(el.style, { left: x * scale + "px", top: y * scale + "px", width: a * scale + "px", height: b * scale + "px" }); rooms.forEach((b, i) => put(b, L.rooms[i])); put($("glass"), L.tube); put($("lens"), plate ? [92, 143, 45, 10] : [L.bar[0], L.bar[1], L.bar[2] * 9, L.bar[3]]);
    const [x, y, a, b] = L.tube, row = (i) => plate ? [x + a - 86, y + b - 29 + i * 11, 82, 11] : [x + a * .55, y + b * (L.menu[2 + i] - .01), a * .43, b * (L.menu[3] - L.menu[2])]; put($("go"), small ? [x, y, a, b * (G.hold ? .84 : 1)] : row(0)); put($("new"), row(1)); V.small = []; V.desk = ""; dirty = true; // a canvas of a new size is empty
  }

  /* ---- words ---- */
  const set = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  function tell(text, now = false) { if (text) set($("say"), text); $("say").classList.toggle("now", now); }
  function words() {
    document.body.classList.toggle("waiting", G.phase === "wait");
    const playing = !G.hold && ["run", "ask", "last"].includes(G.phase), now = playing && P.on(G) && !G.kept.has(P.on(G)), [name, tone] = P.LAMPS[G.filter];
    set($("where"), G.phase === "wait" ? "Otis is seventy tonight" : P.ROOMS[G.room].toLowerCase()); set($("turn").children[1], "Filter: " + name); $("turn").style.setProperty("--tone", tone); $("turn").classList.toggle("off", playing && G.phase !== "ask" && G.filter !== P.lamp(G)); $("shoot").classList.toggle("now", !!now); set($("shoot").firstChild, now ? "Now! Keep it " : "Keep the picture ");
    set($("pause").firstChild, G.hold ? "Continue " : "Hold "); rooms.forEach((b, i) => { const v = String(i === G.room); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); });
    [...$("list").querySelectorAll("li")].forEach((li, i) => { const [m, s] = P.LIST[i][0].split(":"); li.classList.toggle("past", G.phase !== "wait" && G.t > m * 60 + +s + 8); });
  }
  function news() {
    for (const { what, text } of G.news.splice(0)) { SOUND.play(what); dirty = true; if (what === "resume") tell(P.overheard(G) || text); else if (what !== "moment" && what !== "loaded") tell(text, what === "now"); if (what === "room" && !text) tell("Nobody here at the moment."); if (what === "end") after = 1.8; if (["hold", "resume", "begin", "end"].includes(what)) menu(); }
    if (P.on(G) && $("say").textContent === P.on(G).now) $("say").classList.add("now"); words();
  }
  const act = () => { news(); };

  /* ---- the menu on the glass: begin, continue, new party ---- */
  function menu() {
    const open = G.phase === "wait" || G.hold, had = $("menu").contains(document.activeElement); $("menu").hidden = !open; $("new").hidden = !G.hold; $("go").textContent = G.hold ? "Continue" : "Begin"; $("glass").hidden = open; V.menu = 0; if (open) { place(); $("go").focus(); } else if (had || document.activeElement === document.body) $("shoot").focus({ preventScroll: true }); dirty = true;
  }
  function start() { if (G.hold) P.hold(G, false); else P.begin(G); news(); }
  function renew() { G = P.fresh(); after = 0; V.clock = 0; V.small = []; $("album").hidden = true; $("stage").hidden = $("under").hidden = false; P.begin(G); place(); news(); $("shoot").focus({ preventScroll: true }); scrollTo(0, 0); }
  $("go").addEventListener("click", start); $("new").addEventListener("click", renew); $("again").addEventListener("click", renew); for (const [i, id] of ["go", "new"].entries()) for (const e of ["focus", "pointerenter"]) $(id).addEventListener(e, () => { V.menu = i; dirty = true; });

  const shoot = () => { P.shoot(G); news(); }, turn = () => { P.turn(G); news(); }, pause = () => { P.hold(G); news(); }, hint = () => { tell(P.hint(G)); };
  $("shoot").addEventListener("click", () => { if (G.phase === "wait" || G.hold) return start(); shoot(); }); $("glass").addEventListener("click", shoot); $("turn").addEventListener("click", turn); $("lens").addEventListener("click", turn); $("pause").addEventListener("click", pause); $("hint").addEventListener("click", hint);
  for (const id of ["glass", "lens"]) $(id).addEventListener("pointerdown", (e) => e.preventDefault());

  function look(name) { V.look = name; for (const [id, n] of [["tab-console", "console"], ["tab-plate", "plate"]]) $(id).setAttribute("aria-selected", n === name); place(); words(); }
  $("tab-console").addEventListener("click", () => look("console")); $("tab-plate").addEventListener("click", () => look("plate"));
  const toggle = (id, f) => $(id).addEventListener("click", () => { const v = $(id).getAttribute("aria-pressed") !== "true"; $(id).setAttribute("aria-pressed", v); f(v); }); toggle("slow", (v) => { V.rate = v ? .5 : 1; }); toggle("sound", (v) => SOUND.set(v));

  /* ---- keys ---- */
  const playing = () => !G.hold && ["run", "ask", "last"].includes(G.phase), inBar = (e) => e.target.closest?.(".site-bar");
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, done = () => e.preventDefault();
    if (k === "F1" || k === "F2") { done(); return look(k === "F1" ? "console" : "plate"); } if (inBar(e) && [" ", "Enter"].includes(k)) return; if (G.phase === "end") return;
    if (k === " " && playing()) { done(); if (!e.repeat) shoot(); return; }
    if (e.repeat && !k.startsWith("Arrow")) { if (k === "Enter") done(); return; }
    if (/^[1-8]$/.test(k)) { if (playing()) { done(); P.look(G, k - 1); news(); } return; }
    if (k.startsWith("Arrow")) { if (G.hold && /Up|Down/.test(k)) { done(); return $(document.activeElement.id === "go" ? "new" : "go").focus(); } if (!playing()) return; done(); const c = G.room % 4, r = G.room >> 2, at = { ArrowLeft: r * 4 + (c + 3) % 4, ArrowRight: r * 4 + (c + 1) % 4, ArrowUp: (1 - r) * 4 + c, ArrowDown: (1 - r) * 4 + c }[k]; P.look(G, at); if ($("rooms").contains(document.activeElement)) rooms[G.room].focus(); return news(); }
    const f = { c: turn, p: pause, Escape: pause, h: hint, "?": hint }[k.length === 1 ? k.toLowerCase() : k]; if (f) { done(); f(); }
  });
  /* a button would also be pressed when the space bar comes up */
  addEventListener("keyup", (e) => { if (e.key === " " && playing() && !inBar(e)) e.preventDefault(); });

  /* ---- the album ---- */
  function album() {
    const kept = [...G.kept.keys()], n = kept.length; set($("pages"), `Otis’s album: ${n} ${n === 1 ? "picture" : "pictures"} of ${P.REACH}`); set($("verdict"), `${P.verdict(G)} There were ${P.MOMENTS.length} moments, but always two at a time.${G.tries ? ` The cake took you ${G.tries + 1} tries.` : " And you knew where the cake was."}`);
    $("cards").replaceChildren(...kept.sort((a, b) => b.at - a.at).map((m) => { const f = document.createElement("figure"), c = document.createElement("canvas"), t = document.createElement("figcaption"), s = document.createElement("small"), k = m.last ? 1.6 : .8; f.className = m.last ? "last" : ""; c.width = 570 * k; c.height = 417 * k; c.setAttribute("role", "img"); c.setAttribute("aria-label", m.now); const g = c.getContext("2d"); g.scale(k, k); PICTURES.paint(g, m.room, G.kept.get(m), { k, calm: true, party: !!m.last }); s.textContent = `${P.ROOMS[m.room].toLowerCase()}, ${DESK.time(m.at)}`; t.append(m.name, s); f.append(c, t); return f; }));
    const missed = P.MOMENTS.filter((m) => !G.kept.has(m)); $("missing").hidden = !missed.length; $("missed").replaceChildren(...missed.map((m) => { const li = document.createElement("li"), b = document.createElement("b"), at = G.seat.get(m); b.textContent = m.name; li.append(b, `. ${DESK.time(m.at)}, ${P.ROOMS[m.room].toLowerCase()}; ${at === m.room ? "you were there" : "you were looking at the " + P.ROOMS[at].toLowerCase()}.`); return li; }));
    $("stage").hidden = $("under").hidden = true; $("album").hidden = false; $("album").scrollTop = 0; $("again").focus(); scrollTo(0, 0);
  }

  /* ---- the clock and the pictures ---- */
  const alive = () => !G.hold && (G.phase === "run" || G.phase === "last" || (G.phase !== "wait" && (G.charge < 1 || G.flash < 1)) || after > 0);
  function step(dt) { P.step(G, dt); if (!G.hold) V.clock += dt; if (after > 0 && (after -= dt) <= 0) { after = 0; album(); } if (G.news.length) news(); else if (P.on(G) !== V.was) { V.was = P.on(G); words(); } SOUND.music(G.t, G.phase === "run" && !G.hold && G.room === 3 && G.t > 42 && G.t < 176); }
  function thumb(i) { if (V.look === "plate" || !$("album").hidden) return; const [, , w, h] = L.rooms[i], c = V.small[i] ??= document.createElement("canvas"), a = Math.max(8, Math.round(w * V.k)), b = Math.max(6, Math.round(h * V.k)); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } DESK.view(c.getContext("2d"), G, V, i, 0, 0, a, b, w * V.full / 570); }
  function draw(all) {
    if ($("stage").hidden) return; const t = performance.now(); V.tick = Math.floor(V.clock * 12); if (!(G.hold || G.phase === "wait" || P.lost(G))) for (let i = 0; i < (all || V.small.length < 8 ? 8 : 1); i++) thumb(all || V.small.length < 8 ? i : turnOf = (turnOf + 1) % 8);
    out.setTransform(V.k, 0, 0, V.k, 0, 0); (V.look === "plate" ? CLASSIC : DESK).draw(out, G, V, L, V.full); frames++; dirty = false; return performance.now() - t;
  }
  function pace(cost) { // a slow machine gets fewer points and fewer pictures, a quick one more
    if (cost > 400 && quality > .5) { quality = Math.max(.5, quality * .6); quick = slow = 0; gap = 125; return place(); } if (cost > 70) { quick = 0; if (++slow > 5) { slow = 0; if (gap < 120) gap = Math.min(125, gap * 1.6); else if (quality > .5) { quality = Math.max(.5, quality * .75); place(); } } } else if (cost < 30) { slow = 0; if (++quick > 20) { quick = 0; if (gap > 43) gap = Math.max(1000 / 24, gap / 1.4); else if (quality < 1) { quality = Math.min(1, quality * 1.2); place(); } } }
  }
  let beatAt = 0;
  function loop(now) {
    requestAnimationFrame(loop); if (frozen) return; const dt = Math.min(.25, (now - last) / 1000); last = now; if (alive()) step(dt * V.rate); const every = V.calm ? 1000 : gap; if (!(dirty || (alive() && now - drawn >= every - 4))) return;
    const wait = now - beatAt; const busy = drawn && now - drawn < every * 2; drawn = beatAt = now; const cost = draw(V.calm); if (cost !== undefined) pace(Math.max(cost, busy ? wait - every : 0));
  }
  addEventListener("resize", () => { place(); draw(true); }); place(); menu(); words(); requestAnimationFrame(loop);

  /* for tests and captures; not a part of the console */
  window.WALLFLOWER = { get G() { return G; }, V, get L() { return L; }, get scale() { return scale; }, get frames() { return frames; }, get quality() { return quality; }, look, freeze(v = true) { frozen = v; if (!v) last = performance.now(); }, full() { quality = 1; place(); }, skip(s, dt = .05) { for (; s > 1e-9; s -= dt) step(Math.min(dt, s)); if (dirty || alive()) draw(true); }, to(t) { while (G.phase === "run" && G.t < t) step(Math.min(.05, t - G.t)); draw(true); }, draw: () => draw(true), press: { start, shoot, turn, pause, hint, look: (i) => { P.look(G, i); news(); } } };
})();
