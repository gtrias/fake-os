"use strict";
/* The page: one canvas for the wall and for what its screens show, the guide, keys, pointer and sound. */
(function () {
  const CORE = window.UNDERTONE_CORE, TOWN = window.UNDERTONE_TOWN, BODIES = window.UNDERTONE_BODIES, SCENE = window.UNDERTONE_SCENE, ECHO = window.UNDERTONE_ECHO, ROOM = window.UNDERTONE_ROOM;
  const { ROWS, COLS, N, hash, clamp, at, rc, dist, garble, clear, placeName } = CORE, $ = (id) => document.getElementById(id), view = $("view"), stage = $("stage"), media = matchMedia("(prefers-reduced-motion: reduce)");
  const plural = (n, a, b = a + "s") => `${n} ${n === 1 ? a : b}`, many = ["Nobody talks", "One person talks", "Two people talk", "Three people talk", "Four people talk", "Five people talk"];
  let calm = media.matches; media.addEventListener("change", () => { calm = media.matches; });
  let game = CORE.create(1 + Math.floor(Math.random() * 1e6)), S = game.S, t = 20, frozen = !!window.UNDERTONE_HOLD, last = 0;
  /* ui: where the eye of the visitor is. zoom 0 is the whole wall, 1 is right in front of it. */
  const ui = { zoom: 0, zoomTo: 0, row: 3.5, col: 23.5, rowTo: 3.5, colTo: 23.5, back: 0, dive: 0, cam: null, from: null, slide: 1, own: null, ownAt: -9, hold: {}, press: null, fine: .5, slow: 1 / 60 };
  const gl = view.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" }); let pics, room, data, drawn, order, turnAt, slots, queue, lost = false;
  function light() { data = data || TOWN.build(); pics = ECHO.create(gl, data); room = ROOM.create(gl, ECHO); queue = [...BODIES.NAMES]; drawn = new Uint8Array(N); order = Array.from({ length: N }, (_, i) => i).sort((a, b) => hash(a + 71) - hash(b + 71)); turnAt = 0; slots = new Int16Array(room.SLOTS).fill(-1); }
  const ready = () => { const n = queue.shift(); if (n) pics.mesh(n, made[n] = made[n] || BODIES.mesh(n)); return !queue.length; }, made = {};

  /* ---- stills of the wall: a few are drawn again in each frame, the others wait ---- */
  function still(s, out, quick) { const { cam, scene } = SCENE.still(s, t, game), look = SCENE.look(s, t, calm); if (quick) look.grain = .1; pics.draw(cam, scene, look, out); }
  function refresh(n) {
    for (let i = 0; i < n; i++) { const s = order[turnAt = (turnAt + 1) % N]; still(s, room.slot(s)); drawn[s] = 1; }
    if (ui.zoom < .5) { slots.fill(-1); return; }
    /* the 16 panes in front of the eye get a sharper picture */
    const want = []; for (let r = 0; r < ROWS; r++) for (let c = Math.floor(ui.col) - 5; c <= ui.col + 5; c++) if (c >= 0 && c < COLS) want.push([Math.hypot((r - ui.row) * 1.3, c - ui.col), at(r, c)]); want.sort((a, b) => a[0] - b[0]); const best = want.slice(0, slots.length).map((w) => w[1]);
    for (let k = 0; k < slots.length; k++) if (!best.includes(slots[k])) slots[k] = -1; let budget = window.UNDERTONE_PX ? 1 : 2;
    for (const s of best) if (!slots.includes(s)) { const k = slots.indexOf(-1); if (k < 0) break; if (budget-- <= 0) break; slots[k] = s; still(s, room.close(k)); }
    for (; budget > 0; budget--) { const k = ui.next = ((ui.next || 0) + 1) % slots.length; if (slots[k] >= 0) still(slots[k], room.close(k)); }
  }
  /* Light of each pane: its own, the ring of an echo, the screens that are left, the fire. */
  function panes() {
    const st = room.state, p = S.ping, rings = S.phase === "search" ? S.pings : [], end = ["burn", "quiet"].includes(S.phase);
    for (let s = 0; s < N; s++) {
      let gain = drawn[s] ? hash(s + 4000) < .07 ? .16 : 1 + hash(s + 5000) * .7 : 0, white = 0, mark = 0; if (!calm && hash(s * 3 + Math.floor(t * 9)) < .01) gain *= .55;
      if (p) { const d = dist(p.at, s) - p.r; gain *= d > 0 ? .42 : .42 + .9 * Math.exp(d * .3); if (Math.abs(d) < .55) { mark = .9; gain = 1.5; } }
      else if (rings.length) { const on = rings.filter((q) => Math.abs(dist(q.at, s) - q.dist) <= .5).length; if (on === rings.length) { gain = Math.max(1.15, gain * 1.25); mark = 1; } else { gain *= on ? .7 : .34; mark = on ? .14 : 0; } }
      if (end) { const b = game.burnt(s); white = b <= 1 ? b : 2 - b; if (b > 1) gain = 0; }
      if (S.phase === "late") gain *= rc(s)[0] >= 3 ? .3 : .8;
      const k = slots.indexOf(s); st[s * 4] = gain; st[s * 4 + 1] = white; st[s * 4 + 2] = mark; st[s * 4 + 3] = k + 1;
    }
  }
  /* ---- sparks of the cabinets ---- */
  let sparks = [];
  function fire(dt) {
    const b = S.phase === "burn" ? S.burn : 0, on = [b > .16 && b < .86, b > .42 && b < .95], from = [[-7.0, 1.35, -9.5], [5.6, 1.35, -6.2]], flash = [0, 1].map((i) => on[i] ? calm ? .4 : .55 + .45 * Math.sin(t * 9 + i * 2) * Math.sin(t * 3.7 + i) : 0);
    if (dt) { for (const q of sparks) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= 9.8 * dt; q.a -= dt * q.k; if (q.y < .02 && q.vy < 0) { q.y = .02; q.vy *= -.35; q.vx *= .6; } } sparks = sparks.filter((q) => q.a > 0); }
    [0, 1].forEach((i) => { const n = !on[i] ? 0 : calm ? sparks.length < 60 && 60 : dt ? Math.min(60, Math.floor(1900 * dt * flash[i])) : 0; for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = calm ? 0 : 1 + Math.random() * 4, [x, y, z] = from[i]; sparks.push({ x: x + (Math.random() - .5) * .45, y: y + (Math.random() - .5) * 1.3, z, vx: Math.cos(a) * v + (i ? -.6 : .6), vy: Math.sin(a) * v + 1.2, vz: Math.random() * 1.8, a: 1.6, k: calm ? .4 : k % 3 ? 5 + Math.random() * 8 : 1.4 + Math.random() * 2 }); } }); return flash;
  }

  /* ---- the picture of this moment ---- */
  const inRoom = () => ["search", "choice", "burn", "quiet", "late"].includes(S.phase), lerpCam = (a, b, k) => { const o = {}; for (const i in b) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
  /* In a tall window the ear turns to the people and narrows, so that they are not lost in the picture. */
  function closer(e) { const h = heads(); if (!h.length) return e; const m = ["x", "y", "z"].map((i) => h.reduce((a, p) => a + p[i], 0) / h.length), d = Math.hypot(m[0] - e.x, m[2] - e.z), far = Math.max(...h.map((p) => Math.abs((p.x - m[0]) * (e.z - m[2]) + (p.z - m[2]) * (m[0] - e.x)) / d)); return { ...e, yaw: Math.atan2(m[0] - e.x, e.z - m[2]), pitch: Math.atan2(m[1] - .6 - e.y, d), fov: clamp(2 * Math.atan((far + 1.3) / d) * 57.3, 34, 84) }; }
  function ear() {
    if (S.phase === "kept") return SCENE.seen(data.room, t);
    if (S.phase === "inside" || S.phase === "found") { const f = S.far, h = game.her(), y = CORE.ground(rc(game.path.at(-1))[0]) + 1.55; let a = f.a; if (S.phase === "found") a = Math.atan2(h.x - f.x, f.z - h.z); return { cam: { x: f.x, y, z: f.z, yaw: a, pitch: S.phase === "found" ? -.22 : -.04, roll: calm ? 0 : Math.sin(t * .7) * .012, fov: 84 }, wide: 4 }; }
    const goal = TOWN.ear(S.sel, game.path.includes(S.sel)), k = ui.slide * ui.slide * (3 - 2 * ui.slide), near = ui.tall && S.phase === "look" ? closer(goal) : goal, cam = ui.from && k < 1 ? lerpCam(ui.from, near, k) : { ...near }; if (!calm) { cam.yaw += Math.sin(t * .31) * .02; cam.x += Math.sin(t * .23) * .12; } return { cam, wide: 3 };
  }
  function render() {
    const w = view.width, h = view.height, seed = calm ? 1 : Math.floor(t * 24) % 999;
    if (inRoom()) { panes(); const e = ui.at ? { ...ui.at } : ROOM.eye(ui.zoom, ui.row, ui.col, ui.back); if (ui.dive) { const p = ROOM.spot(ui.row, ui.col), k = ui.dive * ui.dive; for (const [i, a] of [["x", 0], ["y", 1], ["z", 2]]) e[i] += (p[a] - e[i]) * k * .97; } ui.cam = room.draw(e, w, h, { lamps: S.phase === "quiet" ? .55 : 1, flash: ui.flash || [0, 0], seed, sparks }); return; }
    const e = ear(), own = t - ui.ownAt < 2.4 ? [ui.own.x, ui.own.y, ui.own.z, .4 + (t - ui.ownAt) * 13, 1.1 * Math.min(1, 2.4 - (t - ui.ownAt))] : null, scene = e.scene || SCENE.around(e.cam, t, game, { wide: e.wide, s: S.sel, own, most: S.phase === "inside" ? 3 : 4 }), fast = S.phase === "inside" && (ui.hold.up || ui.press) ? .25 : 0, slide = ui.slide < 1 ? .6 : 0;
    ui.eye = e.cam; ui.cam = pics.draw(e.cam, scene, { mid: [.5, .52], streak: .13 + (calm ? 0 : fast + slide), gain: S.phase === "inside" ? 2.7 : 2, mist: .05, shake: calm ? 0 : .8, fringe: 1.2, grain: .13, seed: calm ? 3 : Math.floor(t * 12) % 997 }, { name: "big", w, h, pic: [Math.round(w * ui.fine), Math.round(h * ui.fine)] });
  }
  /* UNDERTONE_PX: pixels of the canvas per CSS pixel, for the test on a machine without a graphics card; the stills are then small too, one is drawn per picture, the room has little furniture and the bodies are coarse. */
  function resize() { const b = stage.getBoundingClientRect(), k = window.UNDERTONE_PX || (ui.coarse ? .75 : Math.min(devicePixelRatio || 1, 1.5)), w = Math.max(2, Math.round(b.width * k)), h = Math.max(2, Math.round(b.height * k)); if (view.width !== w || view.height !== h) { view.width = w; view.height = h; } ui.tall = b.width / b.height < 1.25; }

  /* ---- marks over the canvas ---- */
  function marks() {
    const mark = $("mark"), b = stage.getBoundingClientRect(), on = S.phase === "search" && !ui.dive; mark.hidden = !on;
    if (on) { const [r, c] = rc(S.sel), a = ROOM.angle(c), p = ROOM.spot(r, c), q = [-1, 1].map((s) => ui.cam.to(p[0] + Math.cos(a) * s * ROOM.W / 2, p[1] + s * ROOM.H / 2, p[2] + Math.sin(a) * s * ROOM.W / 2)), x = (q[0][0] + q[1][0]) / 4 + .5, y = .5 - (q[0][1] + q[1][1]) / 4, w = Math.max(18, Math.abs(q[1][0] - q[0][0]) / 2 * b.width + 8), h = Math.max(13, Math.abs(q[1][1] - q[0][1]) / 2 * b.height + 8); mark.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${(x * b.width - w / 2).toFixed(1)}px,${(y * b.height - h / 2).toFixed(1)}px)`; }
    const tags = $("tags"), list = S.phase === "look" && ui.slide > .9 ? heads() : []; while (tags.children.length > list.length) tags.lastChild.remove(); while (tags.children.length < list.length) tags.append(document.createElement("b"));
    const put = []; list.forEach((p, i) => { const [x, y, w] = ui.cam.to(p.x, p.y, p.z), e = tags.children[i], u = clamp((w > 0 ? x * .5 + .5 : .5 - x * .5) * b.width, 16, b.width - 16); let v = clamp((.5 - y * .5) * b.height, 26, b.height - 12); for (let k = 0; k < 6; k++) for (const [q, z] of put) if (Math.abs(q - u) < 28 && Math.abs(z - v) < 26) v = z > 54 ? z - 27 : z + 27; put.push([u, v]); e.textContent = i + 1; e.className = S.wrong && S.wrong.id === p.id ? "no" : ""; e.style.transform = `translate(${u.toFixed(1)}px,${v.toFixed(1)}px)`; });
  }
  /* Head of each voice of the open screen, in the order of the list. */
  function heads() { const stay = TOWN.crowd(S.sel).filter((p) => p.talks); let i = 0; return game.people(S.sel).map((p) => { const q = p.her ? SCENE.girl(game) : stay[i++], high = /sit/.test(q.pose || q.mesh) ? 1.42 : 1.95; return { id: p.id, x: q.x, y: q.y + high * q.size, z: q.z }; }); }

  /* ---- guide ---- */
  const quote = (x) => `“${x}”`, time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, go = { left: "left", right: "right", up: "up the steps", down: "back down the steps" };
  const bearing = () => { const h = game.her(), f = S.far, a = Math.atan2(h.x - f.x, f.z - h.z) - f.a, d = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(d) < .18 ? "straight ahead" : Math.abs(d) > 2.2 ? "behind you" : d < 0 ? "to the left" : "to the right"; };
  const hint = () => { const [r, c] = rc(S.sel), [y, x] = rc(game.cell()); return y < r ? "up" : y > r ? "down" : x < c ? "left" : "right"; };
  function say() {
    const n = S.pings.length, left = n ? game.crossing().length : 0;
    switch (S.phase) {
      case "search": return S.ping ? ["The echo is on its way.", "It runs from screen to screen until it meets her."] : !n ? ["Find one voice before the water does.", `Mirla, eleven, rang once: ${quote(CORE.CALL)} Then the line went. She is on one of these 384 screens. Choose a screen and send an echo: when it meets her, her voice comes back.`]
        : [`Her voice, from ${plural(Math.round(S.pings.at(-1).dist), "screen")} away`, `${quote(garble(CORE.SEEK, clear(S.pings.at(-1).dist), n))} ${left === 1 ? "Only one screen is left. Look inside." : n === 1 ? "She is on the ring of bright screens. Send another echo from a screen on that ring." : `${left} bright screens are left, where the rings cross. ${left > 3 ? "Send the next echo from one of them: the nearer you are, the smaller the ring." : "Look inside them."}`}`];
      case "look": { const k = game.people(S.sel).length; return [placeName(S.sel), S.wrong ? `Number ${game.people(S.sel).findIndex((p) => p.id === S.wrong.id) + 1} is not lost, and did not call you. You have heard it all the same.` : k ? `${many[k]} here. Which voice is the lost one?` : game.wet(rc(S.sel)[0]) ? "Only water talks here now." : "Nobody talks here."]; }
      case "follow": return S.gone ? S.lost ? ["She is not here.", `She went ${go[hint()]}.`] : ["She has left the picture.", "Which way did she go? The next screen is the next place."] : ["She runs. Stay with her.", S.girl ? "Watch where she leaves the picture." : "The wall is a map: when she leaves the picture on one side, go to the next screen on that side. Uphill is up."];
      case "inside": return ["She is behind the walls.", "Sound needs no doors. Turn to where the rings start, and go through."];
      case "found": return [quote("Is somebody there?"), `Yes. She sits in the back room of ${placeName(game.path.at(-1))}. The boat knows the way now.`];
      case "choice": return ["Mirla is in the boat. The wall is still on.", `To find one voice you heard ${plural(S.heard.size, "other person", "other people")}. None of them had called you, and none of them knows. Two keys burn the machine. What do you do with it?`];
      case "kept": return ["There is a new screen.", "It shows a room, a wall of screens, and somebody in front of them. The machine hears everybody. Both keys still turn."];
      case "burn": return ["Both keys are turned.", "One screen after another goes white, and then it hears nothing."];
      case "quiet": return ["Nobody is listening now.", "Mirla is home. You know it because she rang to tell you."];
      case "late": return ["The water was first.", "Her line is silent. At dawn a neighbour brought her down from a roof. He had heard her shout, without any machine."];
    }
  }
  const ACTS = {
    echo: ["Send an echo", "Enter", () => act("echo")], open: ["Look inside", "Space", () => act("open")], zoom: ["Closer", "Z", () => act("zoom")], wall: ["Back to the wall", "Esc", () => act("wall")],
    left: ["◀\uFE0E", "", () => arrow("left"), "Left"], up: ["▲\uFE0E", "", () => arrow("up"), "Up"], down: ["▼\uFE0E", "", () => arrow("down"), "Down"], right: ["▶\uFE0E", "", () => arrow("right"), "Right"],
    home: ["Back to the wall", "Enter", () => act("home")], key0: ["Turn key 1", "1", () => act("key0")], key1: ["Turn key 2", "2", () => act("key1")], keep: ["Leave it on", "L", () => act("keep")], again: ["Listen again", "Enter", () => act("again")],
  };
  const NOW = { search: ["echo", "open", "zoom"], look: ["left", "up", "down", "right", "wall"], follow: ["left", "up", "down", "right"], inside: ["left", "up", "right"], found: ["home"], choice: ["key0", "key1", "keep"], kept: ["key0", "key1"], burn: [], quiet: ["again"], late: ["again"] };
  const put = (e, x) => { if (e.textContent !== x) e.textContent = x; };
  function guide() {
    const [a, b] = say(), acts = $("acts"), ids = NOW[S.phase]; put($("title"), a); put($("text"), b); $("main").dataset.phase = S.phase;
    const [r] = rc(S.sel), first = game.people(S.sel)[0]; put($("here"), S.phase === "search" && !S.ping ? `${placeName(S.sel)}: ${first ? quote(first.line) : game.wet(r) ? "water" : "silence"}` : S.phase === "inside" ? `Her voice: ${Math.max(1, Math.round(game.left()))} metres, ${bearing()}` : "");
    if (acts.dataset.ids !== ids.join()) { const had = acts.contains(document.activeElement); acts.dataset.ids = ids.join(); acts.replaceChildren(...ids.map((id) => { const [label, k, f, name] = ACTS[id], e = document.createElement("button"); e.type = "button"; e.id = "act-" + id; e.dataset.act = id; if (name) { e.className = "way"; e.setAttribute("aria-label", name); } e.append(Object.assign(document.createElement("span"), { textContent: label })); if (k) e.append(Object.assign(document.createElement("kbd"), { textContent: k })); e.addEventListener("click", f); return e; })); if (had) view.focus({ preventScroll: true }); }
    const e = (id) => $("act-" + id); if (S.phase === "search") { for (const id of ["echo", "open"]) e(id).disabled = !!S.ping || !!ui.dive; put(e("zoom").firstChild, ui.zoomTo > .4 ? "Whole wall" : "Closer"); } if (S.phase === "inside") put(e("up").firstChild, "Forward"); if (S.phase === "quiet") put(e("again").firstChild, "Start again");
    for (const i of [0, 1]) if (e("key" + i)) { e("key" + i).setAttribute("aria-pressed", S.keys[i]); put(e("key" + i).firstChild, S.keys[i] ? `Key ${i + 1} is turned` : `Turn key ${i + 1}`); }
    const list = S.phase === "look" ? game.people(S.sel) : [], ol = $("voices"), key = list.map((p) => p.id).join(); ol.hidden = !list.length; if (ol.dataset.key !== key) { const had = ol.contains(document.activeElement); ol.dataset.key = key; ol.replaceChildren(...list.map((p, i) => { const li = document.createElement("li"), q = document.createElement("button"); q.type = "button"; q.textContent = quote(p.line); q.addEventListener("click", () => pick(i)); li.append(q); return li; })); if (had) view.focus({ preventScroll: true }); }
    [...ol.children].forEach((li, i) => li.firstChild.classList.toggle("no", !!S.wrong && list[i].id === S.wrong.id));
    const run = game.running(); $("tide").hidden = !run; put($("clock"), time(Math.ceil(game.rest()))); $("clock").classList.toggle("short", game.rest() < 60); $("hold").setAttribute("aria-pressed", S.held); put($("hold"), S.held ? "Let it come" : "Hold the tide");
  }

  /* ---- what the visitor does ---- */
  const veil = (kind) => { const v = $("veil"); v.className = "veil"; void v.offsetWidth; v.className = "veil " + kind; };
  function focusOn(s) { const [r, c] = rc(s); ui.rowTo = clamp(r, 1, ROWS - 2); ui.colTo = c; }
  function arrow(dir) {
    if (S.phase === "inside") { calmMove(dir); return true; } if (!["search", "look", "follow"].includes(S.phase) || S.ping || ui.dive) return false; const from = S.phase === "search" ? null : { ...ui.eye };
    if (!game.go(dir)) return false; if (from) { ui.from = from; ui.slide = calm ? 1 : 0; note("step"); } focusOn(S.sel); return true;
  }
  /* One press goes one step; a held key or finger glides (see tick). */
  function calmMove(dir) { game.move(dir === "up" ? 1.2 : dir === "down" ? -1.2 : 0, dir === "left" ? -.22 : dir === "right" ? .22 : 0); }
  function pick(i) { const p = game.people(S.sel)[i]; if (!p || S.phase !== "look") return; if (game.pick(i)) { ui.slide = 1; ui.from = null; note("found"); } else note("no"); guide(); }
  function act(id) {
    if (ui.dive) return;
    if (id === "echo" && game.echo()) { note("ping"); if (calm) { S.ping.r = S.ping.dist; } }
    if (id === "open" && S.phase === "search" && !S.ping) { focusOn(S.sel); if (calm) { game.open(); ui.slide = 1; veil("cut"); } else { ui.dive = .001; ui.rowTo = rc(S.sel)[0]; } note("step"); }
    if (id === "zoom" && S.phase === "search") { ui.zoomTo = ui.zoomTo > .4 ? 0 : .86; if (ui.zoomTo) focusOn(S.sel); }
    if (id === "wall" && game.back()) { ui.dive = 0; veil("cut"); focusOn(S.sel); }
    if (id === "home" && game.home()) { veil("cut"); ui.zoomTo = ui.zoom = ui.tall ? .3 : 0; note("step"); }
    if (id === "keep" && game.keep()) { veil("cut"); note("no"); } if (id === "key0" || id === "key1") { const kept = S.phase === "kept"; if (game.turn(+id[3])) { note("key"); if (S.phase === "burn") { sparks = []; if (kept) veil("cut"); ui.zoomTo = ui.zoom = 0; ui.back = kept || calm ? 1 : ui.back; note("burn"); } } }
    if (id === "again" && ["quiet", "late"].includes(S.phase)) { start(); veil("cut"); } guide();
  }
  function start(seed = 1 + Math.floor(Math.random() * 1e6)) { game = CORE.create(seed); S = game.S; sparks = []; Object.assign(ui, { dive: 0, back: 0, slide: 1, from: null, ownAt: -9, zoomTo: ui.tall ? .8 : 0 }); ui.zoom = ui.zoomTo; focusOn(S.sel); ui.row = ui.rowTo; ui.col = ui.colTo; hook(); }

  const ARROWS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest(".site-bar")) return; const dir = ARROWS[e.key], k = e.key.toLowerCase(), onButton = e.target.matches("button");
    if (dir) { e.preventDefault(); if (S.phase === "inside") { if (!e.repeat) { ui.hold[dir] = t; calmMove(dir); } } else arrow(dir); return; }
    if (onButton && (e.key === "Enter" || e.key === " ")) return; if (e.key === "Enter" || e.key === " ") e.preventDefault(); if (e.repeat) return;
    if (e.key === "Enter") { if (S.phase === "search") act("echo"); else if (S.phase === "found") act("home"); else act("again"); } else if (e.key === " ") { if (S.phase === "search") act("open"); else if (S.phase === "look") act("wall"); }
    else if (e.key === "Escape") act("wall"); else if (k === "z") act("zoom"); else if (k === "l") act("keep"); else if (/^[1-6]$/.test(k)) { if (S.phase === "look") pick(k - 1); else if (k < 3) act("key" + (k - 1)); }
  });
  document.addEventListener("keyup", (e) => { const d = ARROWS[e.key]; if (d) delete ui.hold[d]; }); addEventListener("blur", () => { ui.hold = {}; ui.press = null; });
  const spotAt = (e) => { const b = view.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, b]; };
  view.addEventListener("pointerdown", (e) => { const [x, y] = spotAt(e); ui.press = { x, y, x0: e.clientX, y0: e.clientY, col: ui.colTo, row: ui.rowTo, moved: false, at: t }; try { view.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
  view.addEventListener("pointermove", (e) => { const p = ui.press; if (!p) return; [p.x, p.y] = spotAt(e); const dx = e.clientX - p.x0, dy = e.clientY - p.y0; if (Math.hypot(dx, dy) > 8) p.moved = true; if (p.moved && S.phase === "search" && ui.zoom > .15) { const a = ui.cam.to(...ROOM.spot(3, 20)), b = ui.cam.to(...ROOM.spot(3, 28)), w = Math.max(14, Math.abs(b[0] - a[0]) / 16 * view.clientWidth) || 40; ui.colTo = clamp(p.col - dx / w, 0, COLS - 1); ui.rowTo = clamp(p.row - dy / (w * CORE.ROW), 1, ROWS - 2); } });
  view.addEventListener("pointerup", (e) => {
    const p = ui.press; ui.press = null; if (!p || p.moved || !ui.cam) return; const [x, y, b] = spotAt(e);
    if (S.phase === "search" && !S.ping && !ui.dive) { let best = 1e9, hit = -1; for (let s = 0; s < N; s++) { const [r, c] = rc(s), q = ui.cam.to(...ROOM.spot(r, c)); if (q[2] <= 0) continue; const d = Math.hypot((q[0] - x) * b.width / 2, (q[1] - y) * b.height); if (d < best) { best = d; hit = s; } } if (hit < 0 || best > 60) return; if (hit === S.sel) act("open"); else { game.select(hit); note("step"); } }
    if (S.phase === "look") { const list = heads().map((q, i) => { const [a, c, w] = ui.cam.to(q.x, q.y - .6, q.z); return [w > 0 ? Math.hypot((a - x) * b.width / 2, (c - y) * b.height / 4) : 1e9, i]; }).sort((a, c) => a[0] - c[0]); if (list.length && list[0][0] < 70) pick(list[0][1]); }
  });
  view.addEventListener("pointercancel", () => { ui.press = null; });
  view.addEventListener("wheel", (e) => { if (S.phase !== "search") return; e.preventDefault(); const was = ui.zoomTo; ui.zoomTo = clamp(ui.zoomTo - e.deltaY * .0012, 0, 1); if (was < .15 && ui.zoomTo > was) focusOn(S.sel); }, { passive: false });
  $("hold").addEventListener("click", () => { game.hold(); guide(); });

  /* ---- sound: our own, off until it is asked for ---- */
  let snd = null; const heard = $("sound");
  heard.addEventListener("click", () => { const on = heard.getAttribute("aria-pressed") !== "true"; heard.setAttribute("aria-pressed", on); if (on && !snd) { const A = new AudioContext(), out = A.createGain(), noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; out.connect(A.destination); const hum = A.createBufferSource(), low = A.createBiquadFilter(), g = A.createGain(); hum.buffer = noise; hum.loop = true; low.type = "bandpass"; low.frequency.value = 210; low.Q.value = 1.2; g.gain.value = .035; hum.connect(low).connect(g).connect(out); hum.start(); snd = { A, out, noise, low, g }; } if (snd) { snd.A.resume(); snd.out.gain.setTargetAtTime(on ? .8 : 0, snd.A.currentTime, .05); } });
  function note(kind) {
    if (!snd || heard.getAttribute("aria-pressed") !== "true") return; const { A, out, noise } = snd, now = A.currentTime, tone = (f, to, len, v, when = 0, type = "sine") => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, now + when); o.frequency.exponentialRampToValueAtTime(to, now + when + len); g.gain.setValueAtTime(0, now + when); g.gain.linearRampToValueAtTime(v, now + when + .01); g.gain.exponentialRampToValueAtTime(.0001, now + when + len); o.connect(g).connect(out); o.start(now + when); o.stop(now + when + len + .02); };
    const hiss = (f, len, v, when = 0) => { const b = A.createBufferSource(), q = A.createBiquadFilter(), g = A.createGain(); b.buffer = noise; q.type = "bandpass"; q.frequency.value = f; q.Q.value = 4; g.gain.setValueAtTime(v, now + when); g.gain.exponentialRampToValueAtTime(.0001, now + when + len); b.connect(q).connect(g).connect(out); b.start(now + when, Math.random()); b.stop(now + when + len); };
    if (kind === "ping") { tone(1180, 760, .9, .16); const d = S.ping ? S.ping.dist / CORE.SPEED : .4; for (let i = 1; i < 4; i++) tone(1180, 760, .5, .05 / i, d * i / 3 + .1); hiss(1900, .7, .1, d); } if (kind === "back") { hiss(1500, .5, .16); hiss(1900, .4, .12, .22); hiss(1300, .5, .12, .5); } if (kind === "step") hiss(700, .12, .12); if (kind === "no") tone(190, 150, .3, .12); if (kind === "found") { tone(520, 540, .5, .1); tone(780, 800, .7, .08, .14); } if (kind === "key") { hiss(3000, .05, .4); tone(90, 60, .15, .25); } if (kind === "burn") for (let i = 0; i < 60; i++) hiss(1500 + Math.random() * 5000, .03 + Math.random() * .09, .25 * Math.random(), 1 + Math.random() * 6.5);
  }

  /* ---- time ---- */
  function tick(dt) {
    t += dt; const phase = S.phase, pings = S.pings.length, voices = S.voices.length; game.tick(dt);
    if (S.voices.length !== voices) note("back"); if (S.phase !== phase) { if (S.phase === "inside") { veil("cut"); ui.hold = {}; } if (S.phase === "found") note("found"); if (S.phase === "late") { veil("cut"); ui.dive = 0; ui.zoomTo = ui.zoom = ui.tall ? .3 : 0; } if (S.phase === "quiet" && snd) snd.g.gain.setTargetAtTime(0, snd.A.currentTime, .4); }
    const k = calm ? 1 : 1 - Math.exp(-dt * 5); ui.zoom += (ui.zoomTo - ui.zoom) * k; ui.row += (ui.rowTo - ui.row) * k; ui.col += (ui.colTo - ui.col) * k; if (ui.slide < 1) ui.slide = Math.min(1, ui.slide + dt / .6);
    if (ui.dive) { ui.dive = Math.min(1, ui.dive + dt / .65); if (ui.dive >= 1) { ui.dive = 0; ui.slide = 1; game.open(); veil("cut"); } }
    if (["burn", "quiet"].includes(S.phase)) ui.back += (1 - ui.back) * (calm ? 1 : 1 - Math.exp(-dt * 1.3));
    if (S.phase === "inside") { const held = (d) => d in ui.hold && t - ui.hold[d] > .22, v = 5.2 * dt, a = 1.25 * dt; let ahead = 0, turn = 0; if (!calm) { if (held("up")) ahead += v; if (held("down")) ahead -= v; if (held("left")) turn -= a; if (held("right")) turn += a; if (ui.press && t - ui.press.at > .15) { ahead += v; turn += ui.press.x * a * 1.2; } } else if (ui.press && t - ui.press.at > .5) { ui.press.at = t; calmMove(Math.abs(ui.press.x) < .35 ? "up" : ui.press.x < 0 ? "left" : "right"); } if (ahead || turn) game.move(ahead, turn); if (t - ui.ownAt > 3 && S.phase === "inside") { ui.ownAt = t; ui.own = { ...ear().cam }; note("step"); } }
    ui.flash = fire(dt);
  }
  function show() { resize(); if (S.phase !== "kept" && inRoom()) refresh(frozen || window.UNDERTONE_PX ? 1 : drawn.includes(0) ? ui.slow > .035 ? 4 : 10 : calm || ui.slow > .025 ? 1 : 3); render(); marks(); guide(); }
  function loop(now) { requestAnimationFrame(loop); const real = (now - last) / 1000 || 0, dt = Math.min(.1, real); last = now; if (document.hidden || lost || !gl) return; if (!ready() && queue.length > 14) return; if (frozen) return; tick(dt); show();
    /* a slow machine gets a coarser picture, a quick one a finer one */
    { ui.slow += (Math.min(.5, real) - ui.slow) * .06; if (ui.slow > .06) ui.coarse = true; if (ui.slow > .024) ui.fine = Math.max(.28, ui.fine * .985); else if (ui.slow < .0185) ui.fine = Math.min(.8, ui.fine * 1.004); } }
  function hook() { window.UNDERTONE = { game, S, ui, start, act, arrow, pick, guide, freeze: (on = true) => { frozen = on; }, advance: (s) => { for (let i = 0; i < s * 30; i++) tick(1 / 30); show(); }, draw: (all) => { while (!ready()); resize(); if (all) { ui.fine = .8; refresh(all === true ? N : all); } if (all && ui.zoom >= .5) for (let i = 0; i < 9; i++) refresh(1); render(); marks(); guide(); }, clock: (x) => { t = x; }, calm: (x) => { calm = x; } }; }   // for tests and captures
  if (!gl) { $("fail").hidden = false; view.hidden = true; guide(); return; }
  view.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; }); view.addEventListener("webglcontextrestored", () => { light(); lost = false; });
  light(); resize(); start(); guide(); view.focus({ preventScroll: true }); requestAnimationFrame(loop);
})();
