// CUTAWAY: time, hands and the page. The rules are in show.js, the pictures in studio.js, desk.js and rooms.js.
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), stage = $("stage"), deskEl = $("desk"), view = $("view"), calm = matchMedia("(prefers-reduced-motion: reduce)"), thin = matchMedia("(max-width: 700px)");
  let w = SHOW.start(), G = w.G, look = "desk", paused = false, frozen = false, dirty = true, ui = { down: null, bounce: 0, night: false }, quality = 1, gap = 1000 / 24, back = 0, frames = 0;
  const running = () => G.phase !== "ready" && G.phase !== "end", make = (a, b) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(a)); c.height = Math.max(1, Math.round(b)); return c; };

  /* ---- places: what a hand can press, and where it stands ---- */
  const NAMES = {
    cam1: "Camera 1, the whole studio", cam2: "Camera 2, Dilys", cam3: "Camera 3, Tobias", cam4: "Camera 4, Ines and the door", hush: "Hush, hold", lever: "Signal lever",
    clap: "Applause", laugh: "Laughter", ooh: "Ooh", horn: "Foghorn", play0: "Play tape A", play1: "Play tape B", play2: "Play tape C",
    main: "Big handle", ...Object.fromEntries(ROOMS.SOCKETS.map((s) => ["sw-" + s[0], s[3].join(" ").toLowerCase() + ", switch"])), ...Object.fromEntries(SHOW.TAPES.map((t, i) => ["tape" + i, "Load " + t.name])), eject0: "Eject A", eject1: "Eject B", eject2: "Eject C",
  };
  const ZONES = { desk: DESK.ZONES, tapes: ROOMS.TAPE_ZONES, power: ROOMS.POWER_ZONES }, zone = {};
  for (const [room, list] of Object.entries(ZONES)) for (const [id, x, y, a, b] of list) {
    const e = document.createElement(id === "lever" ? "input" : "button"); e.className = "zone"; e.id = id; e.dataset.room = room; e.box = [x, y, a, b]; e.setAttribute("aria-label", NAMES[id]);
    if (id === "lever") Object.assign(e, { type: "range", min: -1, max: 1, step: .02, value: 0 }); else { e.type = "button"; e.textContent = NAMES[id]; }
    zone[id] = e;
  }
  /* A narrow window shows these parts of the same picture: [x, y, width, height, share of the row]. */
  const PARTS = {
    desk: [[[380, 34, 1210, 132, 1]], [[688, 166, 1146, 442, 1]], [[104, 164, 580, 454, .56], [112, 742, 336, 338, .44]], [[632, 778, 152, 204, .27], [1192, 666, 536, 262, .73]], [[905, 684, 206, 180, .5], ...DESK.ZONES.filter((z) => z[0].startsWith("play")).map((z) => [z[1] - 3, z[2] - 3, z[3] + 6, z[4] + 6, .165])]],
    tapes: [[[880, 366, 910, 520, 1]], [[88, 396, 790, 338, 1]]],
    power: [[[486, 640, 474, 300, 1]], [[952, 640, 440, 296, 1]], [[700, 60, 1220, 560, 1]]],
  };
  let parts = [];
  function lay() {
    const held = document.activeElement; for (const p of deskEl.querySelectorAll(".row, .part")) p.remove(); parts = [];
    const put = (host, [x, y, a, b]) => { for (const [id, zx, zy, za, zb] of ZONES[look]) { const e = zone[id], mx = zx + za / 2, my = zy + zb / 2; if (mx < x || mx > x + a || my < y || my > y + b) continue; const l = Math.max(0, zx - x), t = Math.max(0, zy - y); e.style.cssText = `left:${l / a * 100}%;top:${t / b * 100}%;width:${Math.min(za, a - l) / a * 100}%;height:${Math.min(zb, b - t) / b * 100}%`; host.append(e); } };
    if (thin.matches) for (const row of PARTS[look]) { const r = document.createElement("div"); r.className = "row"; for (const p of row) { const d = document.createElement("div"); d.className = "part"; d.style.width = p[4] * 100 + "%"; const c = make(1, 1); c.setAttribute("aria-hidden", "true"); d.append(c); r.append(d); put(d, p); parts.push({ c, p, d }); } deskEl.append(r); }
    else { const d = document.createElement("div"); d.className = "part"; d.style.cssText = "position:absolute;inset:0"; put(d, [0, 0, 1920, 1080]); deskEl.append(d); }
    if (held && held.isConnected && held !== document.body && document.activeElement !== held) held.focus({ preventScroll: true });
    size();
  }
  const bases = {};
  function size() {
    const wide = deskEl.clientWidth || 360, dpr = Math.min(devicePixelRatio || 1, 2), need = thin.matches ? wide * dpr / 1146 * 1.15 : wide * dpr / 1920, s = Math.min(1.4, Math.max(.36, need * quality)), W = Math.round(1920 * s), H = Math.round(1080 * s);
    if (view.width !== W || view.height !== H) { view.width = W; view.height = H; for (const k in bases) delete bases[k]; pics = null; }
    for (const { c, p, d } of parts) { const k = Math.min(1.4, d.clientWidth * dpr * Math.max(.7, quality) / p[2]); c.width = Math.max(1, Math.round(p[2] * k)); c.height = Math.max(1, Math.round(p[3] * k)); }
    dirty = true;
  }

  /* ---- pictures ---- */
  let pics = null, snow = null;
  const flakes = () => { if (snow) return snow; const r = PEN.dice(5); snow = [0, 1, 2].map(() => { const c = make(160, 120), x = c.getContext("2d"), d = x.createImageData(160, 120); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = v; d.data[i + 2] = Math.min(255, v + 20); d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; }); return snow; };
  /** With less motion the studio is a row of still pictures, one each second. */
  const still = (t) => (calm.matches ? Math.floor(t) + .5 : t);
  let turn = 0;
  function shootAll(all) {
    const k = view.width / 1920; if (!pics) { pics = { 1: make(254 * k, 189 * k), 2: make(254 * k, 189 * k), 3: make(254 * k, 189 * k), 4: make(254 * k, 189 * k), main: make(506 * k, 377 * k), out: make(506 * k, 377 * k) }; all = true; }
    const draw = (c, work) => work(c.getContext("2d"), c.width, c.height), t = still(G.t), z = STUDIO.scene(w, t), feed = w.powered("pictures"), off = G.phase === "end";
    const cam = (c, n, z0) => draw(c, (x, a, b) => STUDIO.shoot(x, w, z0, STUDIO.windowOf(n, z0), a, b)), tape = (c, id, at) => draw(c, (x, a, b) => STUDIO.spot(x, id, calm.matches ? Math.max(.5, at / SHOW.COUNT) : at / SHOW.COUNT, still(at), a, b, SHOW.TAPES)), words = (c, a1, b1) => draw(c, (x, a, b) => STUDIO.slate(x, a, b, a1, b1));
    for (let n = 1; n <= 4; n++) { if (!all && n !== turn % 4 + 1) continue; if (!feed) draw(pics[n], STUDIO.bars); else if (off) words(pics[n], "OFF AIR", "GOOD NIGHT"); else if (G.phase === "ready" && n > 2) words(pics[n], "UP NEXT:", n === 3 ? "TOBIAS PENN" : "INES ROOK"); else cam(pics[n], n, z); }
    turn++;
    if (!feed) draw(pics.main, STUDIO.bars); else if (off) words(pics.main, "OFF AIR", "LEAVE A LIGHT ON"); else if (G.tape != null) tape(pics.main, G.tape, G.t - w.srcAt(G.t).t); else cam(pics.main, G.cam, z);
    const at = G.t - SHOW.DELAY, s = w.srcAt(at), dark = G.phase === "dark" ? at > G.tripped : !feed;
    if (G.phase === "ready" || s.src === "slate") words(pics.out, "THE EVENING LAMP", G.phase === "ready" ? "TONIGHT, LIVE" : "IN A MOMENT"); else if (off) words(pics.out, "THE EVENING LAMP", "GOOD NIGHT"); else if (dark) words(pics.out, "ONE MOMENT", "PLEASE"); else if (s.src === "tape") tape(pics.out, s.tape, at - s.t); else cam(pics.out, s.src, STUDIO.scene(w, still(at)));
    if (G.wave.ok < 0 && running()) draw(pics.out, (x, a, b) => { const bad = Math.min(1, G.wave.bad / .5), f = flakes()[calm.matches ? 0 : turn % 3], roll = calm.matches ? 0 : Math.sin(G.t * 23) * a * .02; x.save(); x.globalAlpha = bad; x.drawImage(pics.out, 0, b * .3, a, b * .16, roll * 3, b * .3, a, b * .16); x.drawImage(pics.out, 0, b * .62, a, b * .1, -roll * 4, b * .62, a, b * .1); x.globalAlpha = .5 * bad; x.drawImage(f, 0, 0, a, b); x.restore(); });
  }
  function draw(all) {
    const c = view.getContext("2d"), k = view.width / 1920, night = ui.night, key = look === "power" ? "power" + night : look, t0 = performance.now();
    if (!bases[key]) { const b = bases[key] = make(view.width, view.height), x = b.getContext("2d"); x.scale(k, k); if (look === "desk") DESK.base(x); else if (look === "tapes") ROOMS.tapesBase(x); else ROOMS.powerBase(x, night); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(bases[key], 0, 0); c.setTransform(k, 0, 0, k, 0, 0);
    if (look === "desk") { shootAll(all || !running()); DESK.live(c, w, pics, ui); } else if (look === "tapes") ROOMS.tapesLive(c, w, ui); else ROOMS.powerLive(c, w, ui);
    for (const { c: to, p } of parts) to.getContext("2d").drawImage(view, p[0] * k, p[1] * k, p[2] * k, p[3] * k, 0, 0, to.width, to.height);
    frames++; dirty = false; return performance.now() - t0;
  }

  /* ---- words and buttons ---- */
  let shown = {}; const set = (id, key, work) => { if (shown[id] !== key) { shown[id] = key; work($(id)); } };
  const next = () => {
    if (paused) return { id: "resume", text: "Go on" };
    if (G.phase === "ready") return look === "desk" ? { id: "go", text: "Go on the air" } : { id: "desk", text: "Back to the desk" };
    if (G.phase === "end") return { id: "again", text: "Once more" };
    if (!w.powered("pictures") || !w.powered("sound") || (G.phase === "break" && !G.board.tapes)) { if (look !== "power") return { id: "power", text: "To the power board" }; return G.board.main ? { id: "desk", text: "Back to the desk" } : null; }
    if (G.phase === "break" && G.tape == null && look === "desk" && G.slots.every((s) => s == null)) return { id: "tapes", text: "Look at the tapes" };
    return look === "desk" ? null : { id: "desk", text: "Back to the desk" };
  };
  const inDesk = () => { const a = document.activeElement; return !a || a === document.body || stage.contains(a); };
  /** The button for the next action keeps the focus, also when it goes away. */
  const place = () => { const go = $("go"); if (!go.hidden) return go; return look === "desk" ? zone["cam" + G.cam] : look === "tapes" ? zone.tape0 : G.board.urn ? zone["sw-urn"] : zone.main; };
  function words() {
    const n = next(); set("go", n ? n.id : "", (e) => { const had = document.activeElement === e, came = e.hidden; e.hidden = !n; if (n) { e.textContent = n.text; e.dataset.do = n.id; } if (had && !n) place().focus({ preventScroll: true }); else if (n && came && look === "desk" && deskEl.contains(document.activeElement)) e.focus({ preventScroll: true }); });
    const s = look === "desk" ? w.said() : null; set("said", s ? s.who + s.text : "", (e) => { e.replaceChildren(); if (!s) return; if (s.who) { const b = document.createElement("b"); b.textContent = s.who; e.append(b); } if (!s.who) { const i = document.createElement("i"); i.textContent = s.text; e.append(i); } else if (s.slip) { const [a, b] = s.text.split(s.slip), m = document.createElement("mark"); m.textContent = s.slip; e.append(a, m, b); } else e.append(s.text); });
    const tip = paused ? "Everybody holds still." : look === "tapes" && G.board.main && G.phase !== "dark" ? "Three tapes fit. Touch a tape to load it, or a player's button to take it out." : look === "power" && G.phase !== "dark" && G.board.main && G.board.pictures && G.board.sound ? "Everything that needs power, and one or two things that do not." : w.hint(); set("now", tip, (e) => { e.textContent = tip; });
    for (const r of ["desk", "tapes", "power"]) $("tab-" + r).setAttribute("aria-selected", String(look === r)); $("pause").setAttribute("aria-pressed", String(paused)); $("pause").disabled = !running();
    for (const k of [1, 2, 3, 4]) zone["cam" + k].setAttribute("aria-pressed", String(G.cam === k)); for (const k of [0, 1, 2]) { zone["play" + k].setAttribute("aria-disabled", String(!w.canPlay(k))); zone["eject" + k].setAttribute("aria-disabled", String(G.slots[k] == null)); }
    SHOW.TAPES.forEach((_, i) => { const e = zone["tape" + i], gone = G.slots.includes(i); if (gone && document.activeElement === e) { e.hidden = true; (Object.keys(SHOW.TAPES).map((j) => zone["tape" + j]).find((x) => !x.hidden && x !== e && !G.slots.includes(+x.id.slice(4))) || $("go")).focus({ preventScroll: true }); } e.hidden = gone; });
    for (const [id] of ROOMS.SOCKETS) zone["sw-" + id].setAttribute("aria-pressed", String(G.board[id])); zone.main.setAttribute("aria-pressed", String(G.board.main)); if (document.activeElement !== zone.lever || +zone.lever.value !== G.wave.lever) zone.lever.value = G.wave.lever;
    set("report", G.phase, (e) => { e.hidden = G.phase !== "end"; if (G.phase === "end") tellReport(); });
  }
  function tellReport() {
    const n = G.leaks.length; $("verdict").textContent = n === 0 ? "The surprise was a surprise." : n < 3 ? "The surprise was nearly a surprise." : "Maud was very surprised. She said so.";
    $("rows").replaceChildren(...w.report().flatMap(([a, b]) => { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = a; dd.textContent = b; return [dt, dd]; }));
    const c = $("reel").getContext("2d"), at = (id, s) => { const p = G.parts.find((x) => x.id === id); return p ? p.at + s : null; }; c.fillStyle = "#000"; c.fillRect(0, 0, 1000, 150);
    [["one", 24], ["one", 37], ["one", 53.5], ["two", 38.5], ["three", 7]].forEach(([id, s], i) => { const t = at(id, s); if (t == null) return; const src = w.srcAt(t); c.save(); c.translate(i * 201, 0); c.beginPath(); c.rect(0, 0, 196, 147); c.clip(); if (typeof src.src === "number") { const z = STUDIO.scene(w, t); STUDIO.shoot(c, w, z, STUDIO.windowOf(src.src, z), 196, 147); } else STUDIO.slate(c, 196, 147, "ONE", "MOMENT"); c.restore(); });
  }

  /* ---- hands ---- */
  function show(room) {
    if (room === look) return; const had = inDesk() && document.activeElement !== document.body && document.activeElement !== stage && document.activeElement !== $("go"); look = room; stage.dataset.view = room; if (room === "power") ui.night = running() || G.phase === "end"; lay(); shown.go = null; words(); if (had || !document.activeElement || document.activeElement === document.body) place().focus({ preventScroll: true }); dirty = true;
  }
  function act(id) {
    const lit = () => { words(); dirty = true; };
    if (id === "resume") { hold(false); return lit(); }
    if (paused) return;
    if (id === "go") { if (G.phase !== "ready") return; show("desk"); w.go(); SOUND.play("deck"); lit(); if (inDesk()) zone["cam" + G.cam].focus({ preventScroll: true }); return; }
    if (id === "again") { const slots = [...G.slots]; w = SHOW.start(); G = w.G; G.slots = slots; back = 0; ui.night = false; look = ""; show("desk"); lit(); $("go").focus(); return; }
    if (id === "desk" || id === "tapes" || id === "power") return show(id);
    if (id.startsWith("cam")) { if (w.cut(+id[3])) SOUND.play("cut"); } else if (id === "hush") w.hush(true), w.hush(false);
    else if (["clap", "laugh", "ooh", "horn"].includes(id)) { if (w.fx(id)) SOUND.play(id); } else if (id.startsWith("play")) { if (w.play(+id[4])) SOUND.play("deck"); }
    else if (id.startsWith("tape")) { if (w.load(+id[4])) SOUND.play("deck"); } else if (id.startsWith("eject")) { if (w.eject(+id[5])) SOUND.play("deck"); }
    else if (id.startsWith("sw-")) { w.flip(id.slice(3)); SOUND.play("cut"); }
    else if (id === "main") { const was = G.board.main, ok = w.flip("main"); SOUND.play("knock"); if (!ok && !was) ui.bounce = 1; if (ok && !was) back = performance.now() + 1100; }
    lit();
  }
  const hold = (v) => { paused = v && running(); w.hush(false); keys.up = keys.down = false; };
  stage.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b === $("go")) act(b.dataset.do); else if (b.id === "hush" && e.detail) return; else act(b.id); });
  zone.hush.addEventListener("pointerdown", (e) => { if (paused) return; zone.hush.setPointerCapture(e.pointerId); w.hush(true); dirty = true; }); for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) zone.hush.addEventListener(k, () => { w.hush(false); dirty = true; });
  zone.hush.addEventListener("contextmenu", (e) => e.preventDefault());
  zone.lever.addEventListener("input", () => { if (!paused) w.lever(+zone.lever.value); dirty = true; });
  const keys = { up: false, down: false }, PRESS = { 1: "cam1", 2: "cam2", 3: "cam3", 4: "cam4", q: "clap", w: "laugh", e: "ooh", r: "horn", a: "play0", b: "play1", c: "play2" };
  addEventListener("keydown", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, f = { F1: "desk", F2: "tapes", F3: "power" }[k]; if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (f) { e.preventDefault(); if (!paused) show(f); return; }
    if (!inDesk()) return;
    if (k === "p" && running()) { hold(!paused); words(); return; }
    if (k === "Enter" && (document.activeElement === stage || document.activeElement === document.body)) { const n = next(); if (n) { e.preventDefault(); act(n.id); } return; }
    if (look !== "desk") { if (k === "Escape") show("desk"); return; }
    if ((k === " " && document.activeElement !== $("go")) || k === "h") { e.preventDefault(); if (!e.repeat && !paused) w.hush(true); dirty = true; return; }
    if (k === "ArrowUp" || k === "ArrowDown") { e.preventDefault(); if (!e.repeat && !paused) { w.lever(G.wave.lever + (k === "ArrowUp" ? .06 : -.06)); keys[k === "ArrowUp" ? "up" : "down"] = true; dirty = true; } return; }
    if (PRESS[k] && !e.repeat) { ui.down = PRESS[k]; act(PRESS[k]); }
  });
  addEventListener("keyup", (e) => { const k = e.key; if (k === " " || k.toLowerCase() === "h") { if (k === " " && look === "desk" && inDesk() && document.activeElement !== $("go")) e.preventDefault(); w.hush(false); dirty = true; } if (k === "ArrowUp") keys.up = false; if (k === "ArrowDown") keys.down = false; if (ui.down) { ui.down = null; dirty = true; } });
  addEventListener("blur", () => { w.hush(false); keys.up = keys.down = false; });
  for (const r of ["desk", "tapes", "power"]) $("tab-" + r).addEventListener("click", () => { if (!paused) show(r); });
  $("pause").addEventListener("click", () => { hold(!paused); words(); }); $("sound").addEventListener("click", () => { const v = $("sound").getAttribute("aria-pressed") !== "true"; $("sound").setAttribute("aria-pressed", String(v)); SOUND.turn(v); });

  /* ---- time ---- */
  function step(dt) {
    for (let s = dt; s > 1e-6; s -= 1 / 30) { const d = Math.min(s, 1 / 30); if (keys.up !== keys.down) w.lever(G.wave.lever + (keys.up ? 1.1 : -1.1) * d); w.step(d); }
    for (const n of w.take()) { if (n === "leak") SOUND.play("knock"); if (n === "dark") { w.hush(false); SOUND.play("knock"); } }
  }
  let last = 0, due = 0;
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(.25, (now - last) / 1000); if (now < due) return; last = now;
    if (!frozen) { if (running() && !paused && !document.hidden) { step(dt); dirty = true; } if (ui.bounce) { ui.bounce = Math.max(0, ui.bounce - dt * 4); dirty = true; } if (look === "power" && G.board.fan && G.board.main && !calm.matches && !running()) { ui.air = (ui.air || 0) + dt; dirty = true; } if (back && now > back) { back = 0; show("desk"); } }
    SOUND.follow(w, running() && !paused); if (!dirty) return; words(); const cost = draw(false); pace(cost); due = now + (calm.matches ? 240 : gap) - 4;
  }
  /** A slow machine gets a smaller picture and fewer of them; a quick one gets them back. */
  let slow = 0, quick = 0;
  function pace(ms) {
    if (ms > 400) { quality = .5; gap = 160; size(); slow = quick = 0; return; }
    if (ms > gap * .8) { quick = 0; if (++slow > 5) { slow = 0; if (quality > .5) { quality = Math.max(.5, quality - .2); size(); } else gap = Math.min(200, gap * 1.4); } } else { slow = 0; if (ms < gap * .25 && ++quick > 90) { quick = 0; if (gap > 1000 / 24 + 1) gap = Math.max(1000 / 24, gap / 1.4); else if (quality < 1) { quality = Math.min(1, quality + .1); size(); } } }
  }
  addEventListener("resize", () => size()); thin.addEventListener("change", lay); calm.addEventListener("change", () => { dirty = true; }); document.addEventListener("visibilitychange", () => { last = performance.now(); });

  window.CUTAWAY = {
    get w() { return w; }, get G() { return G; }, get look() { return look; }, get frames() { return frames; }, act, show, ui,
    freeze() { frozen = true; }, thaw() { frozen = false; }, sharp(v = 1) { quality = v; size(); },
    skip(s) { step(s); words(); draw(true); }, until(test, most = 120) { for (let i = 0; i < most * 30; i++) { if (test(G, w)) { words(); draw(true); return true; } step(1 / 30); if (i % 6 === 0) words(); } return false; }, draw() { words(); draw(true); },
  };
  lay(); words(); stage.focus({ preventScroll: true }); requestAnimationFrame(tick);
})();
