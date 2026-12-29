"use strict";
/* The page: which picture is shown, what the guide says, keys, pointer, sound. */
(function () {
  const $ = (id) => document.getElementById(id), view = $("view"), stage = $("stage"), guide = $("guide"), { Game, BAD, SITES, PEOPLE, clamp, toward, inside } = CORE;
  /* For tests: HOLD draws only when asked; PX, below 1, makes the pictures smaller and the grains few, for a machine without a graphics card. */
  const HOLD = !!window.GROTTO_HOLD, PX = window.GROTTO_PX || 1, calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = view.getContext("webgl2", { antialias: PX === 1, alpha: false, powerPreference: "high-performance" });
  if (!gl) { $("fail").hidden = false; guide.hidden = true; view.hidden = true; return; }

  const NAMES = ["Ruth Cabell", "Timo Cabell", "Ada Finch", "Sef Lindow", "Oda Lindow", "Bram Ostey", "Lia Marsh", "Per Marsh", "Hana Voss", "Idris Cole", "Wen Tarry"];
  const game = new Game();
  const ui = { screen: "bay", dim: 0, next: null, read: 0, readTo: 0, power: 0, open: 0, rings: [], eyes: 0, blink: 0, over: "", morph: 1, glow: 0, show: 0, you: "", rect: null, rectTo: null, lean: [0, 0], leanTo: [0, 0], keys: new Set(), drag: null, light: false, grains: 0, slow: 0, fps: [], coarse: matchMedia("(pointer: coarse)").matches };
  const calm = () => calmQuery.matches;
  let wall, bed, hall, sand;

  /* ---------- what the guide says ---------- */
  const screenOf = (p) => ["raise", "spread", "find", "tune", "whole"].includes(p) ? "bay" : ["talk", "rising", "up"].includes(p) ? "bed" : p === "glass" ? "hall" : "sand";
  const act = (id, label, run, key = "", on) => ({ id, label, run, key, on });
  const beatHere = () => { game.beat(...game.hand); };
  const nextSpot = () => { ui.seen = true; game.nextSpot(); }, sweepHere = () => { ui.seen = true; game.sweepHere(); };
  /* What a hand can do in a place: all of it works with one button after the other. */
  const HANDS = () => { const s = game.spot; return [act("beat", "Beat the sand", beatHere, "B"), act("next", game.phase === "town" ? "Next roof" : "Next place", nextSpot, "N"), act("sweep", s.startsWith("roof") ? "Wipe " + s : s === "canvas" ? "Wipe the canvas" : game.phase === "ferry" ? "Clear the way" : "Sweep here", sweepHere, "S"), back()]; };
  const BYHAND = () => ui.coarse || narrow() ? "" : " Drag, or use the arrows and the space bar.";
  const back = () => act("back", "Back to the valley", () => game.leave(), "Esc");
  const left = (site) => PEOPLE.filter((p, i) => p.at === site && !game.found[i]).length;
  const TONE = ["the edge", "the core", "the nerve"];
  const GUIDE = {
    raise: () => ["Nela Orsin, who drives the mail", "A slope came down on her van, and she has not woken up. Hold your hand flat over her chest and raise it: her bones of light come up with it.", [act("raise", "Raise your hand", () => game.lift(1), "↑")]],
    spread: () => ["Now her back hangs in the air.", "Pull the bones apart, so that you can see between them.", [act("spread", "Pull them apart", () => game.pull(1), "→")]],
    find: () => [game.wrong >= 0 ? "That one is whole." : "Nine bones. One is broken.", game.wrong >= 0 ? "Look for the one that has lost its white." : "Touch the broken one. The wall shows it from near, between its two neighbours.", [act("prev", "Left", () => game.choose(game.pick - 1), "←"), act("next", "Right", () => game.choose(game.pick + 1), "→"), act("take", "This one", () => game.take(), "Enter")]],
    tune: () => [`Bone listens to sound. Tone ${game.tone + 1} of 3: ${TONE[game.tone]}.`, game.near > .9 ? "That is her wave. Hold it there." : game.near > .72 ? "Close. Lay the thick wave on the thin one." : "Two waves run in the box at the top left of the wall. The thin one is hers. Make the thick one the same: drag it, or use the arrow keys.", []],
    whole: () => ["The bone is whole again.", "The strip on the wall is full and her heart beats slower. She will wake in her own time.", [act("wake", "Go to her", () => game.wake(), "Enter")]],
    talk: () => { const said = { who: ["“Nobody was in the van. But I had bread for the town.”", "“Ruth was teaching there, in one of the houses. The roofs came down.”"], where: ["“The boat had just left. Bram never turns back.”", "“There were children on it. The slope went into the lake as well.”"], how: ["“I heard it before I saw it. Like a drum.”", "“Two people walked behind me on the mill road. Look there. Please.”"], calm: ["“All right. I am lying down.”", "The tiles know her again. One question is left."] }[game.said] || ["She opens her eyes.", "The band around her head keeps watch. She was not alone out there: ask her. The three bright hexagons at the right are the questions."];
      const ask = (q, label, n) => act(q, label, () => game.ask(q), n); return [...said, game.asked.length === 3 ? [act("sand", "To the table of sand", () => game.toSand(), "Enter")] : [ask("who", "Who else was there?", "1"), ask("where", "Where did it fall?", "2"), ask("how", "What did you hear?", "3")].filter((a) => !game.asked.includes(a.id))]; },
    rising: () => { const g = GUIDE.talk(); return [g[0], g[1], []]; },
    up: () => ["She tries to sit up.", "The bed loses her, and its tiles turn away one after another. Lay a hand on her shoulder.", [act("calm", "Lay a hand on her shoulder", () => game.calm(), "Enter")]],
    table: () => ["Black sand, and nothing moves.", "The table is asleep. Beat it once, and it will take the shape of the valley.", [act("beat", "Beat the table", () => game.beat(0, 0), "B")]],
    valley: () => { const open = SITES.filter((s) => !game.done[s]); if (!game.beaten.valley) return ["Ostrel, as it is now.", "The town, the lake, the mill road, and the slope that fell between them. Beat the sand again: where people wait, it answers with light.", [act("beat", "Beat the sand", beatHere, "B")]]; return [open.length === 3 ? "Three places answer." : open.length === 2 ? "Two places are left." : "One place is left.", "Touch a light, and the sand comes nearer.", open.map((s) => act(s, { town: "The town", ferry: "The boat", road: "The mill road" }[s], () => game.enter(s), String(SITES.indexOf(s) + 1)))]; },
    town: () => game.done.town ? ["All five are found.", "They sat under the tables, as Ruth had told them to. People with ladders are on their way.", [back()]] : ["Somebody is under these roofs.", game.beaten.town ? `Wipe a roof off with your hand and look inside. ${left("town")} to find.` : "Beat the sand and watch where light comes through. Then wipe the roofs off with your hand." + BYHAND(), HANDS()],
    ferry: () => { const n = left("ferry"); return game.done.ferry ? ["The boat is home.", "Four people walk off it, one of them very small.", [back()]] : ["The slope fell in front of the boat.", n ? `Four people are under the canvas: wipe it off. ${game.stuck ? "Then clear the sand before the bow." : ""}` : "Push the sand out of the water in front of the bow. The boat goes on when its way is free.", HANDS()]; },
    road: () => { const n = left("road"); return game.done.road ? ["The crew has both of them.", "Cold and bruised, and able to walk.", [back()]] : ["Two people walked here.", !game.beaten.road ? "The slope lies on the road. Beat the sand to hear where they are." + BYHAND() : n ? "Sweep the sand away where it answers, until you see them." : "Found. The crew is digging towards them. Sweep a way along the road, and they come much faster.", HANDS()]; },
    home: () => ["Eleven, and Nela.", "The sand has one more shape. This is everybody who came home today.", [act("names", "Write their names on the glass", () => game.names(), "Enter"), act("beat", "Beat the sand", beatHere, "B")]],
    glass: () => ["The glass keeps everyone who was here.", "Twelve new names float among the old ones. Add yours if you like. “Read signs” shows them in our letters.", [act("again", "Start again", () => again(), "")]],
  };
  const LABEL = { bay: "The bay: a wall of tiles with a panel of light, and a patient on a bed. The arrow keys move your hands, Enter does the next step.", bed: "The head of the bed from above. Keys 1, 2 and 3 ask, Enter does the next step.", sand: "The table of sand. The arrow keys move your hand, the space bar puts it down and lifts it, N takes it to the next place, S sweeps there, B beats the table.", hall: "Two walls of glass full of signs, with the names of the people." };
  let shown = "", buttons = [];
  const button = (a, i) => { const b = document.createElement("button"); b.type = "button"; b.id = "act-" + a.id; b.textContent = a.label; if (a.on !== undefined) b.setAttribute("aria-pressed", String(a.on)); else if (!i && a.id !== "prev" || a.id === "take") b.className = "first"; if (a.key) { const k = document.createElement("kbd"); k.textContent = a.key; b.append(k); } b.addEventListener("click", () => { a.run(); write(); }); return b; };
  /* The one place where the actions are drawn. The focus moves before anything goes away: to the same action if it is still
     there, else to the next action, else to the picture. So it never falls out of the tribute. */
  function actions(acts, changed) {
    const box = $("acts"), at = document.activeElement, old = changed ? [...box.children] : [], fresh = changed ? acts.map(button) : [], shows = { tune: game.phase === "tune", name: game.phase === "glass" };
    const goes = old.includes(at) || Object.entries(shows).some(([id, on]) => !on && $(id).contains(at)); box.append(...fresh); for (const id in shows) if (shows[id]) $(id).hidden = false;
    if (goes) (fresh.find((b) => b.id === at.id) || (changed ? fresh[0] : box.firstElementChild) || (shows.tune ? $("shorter") : view)).focus({ preventScroll: !narrow() });
    for (const b of old) b.remove(); for (const id in shows) if (!shows[id]) $(id).hidden = true;
  }
  function write() {
    const [title, text, acts] = GUIDE[game.phase](), key = JSON.stringify([title, text, acts.map((a) => [a.id, a.label, a.on])]), changed = key !== shown;
    if (changed) { shown = key; $("title").textContent = title; if ($("text").textContent !== text) $("text").textContent = text; buttons = acts; } actions(acts, changed);
    const list = $("people"), inSand = screenOf(game.phase) === "sand" && !["table", "home"].includes(game.phase); list.hidden = !inSand;
    if (inSand) { const site = SITES.includes(game.phase) ? game.phase : "", k = site + game.found.map(Number).join(""); if (list.dataset.k !== k) { list.dataset.k = k; list.replaceChildren(...PEOPLE.map((p, i) => [p, i]).filter(([p]) => !site || p.at === site).map(([p, i]) => { const li = document.createElement("li"); li.textContent = game.found[i] ? NAMES[i] : "not found yet"; li.className = game.found[i] ? "on" : ""; return li; })); if (!site && !game.count) list.hidden = true; } if (!site && !game.count) list.hidden = true; }
    if (game.phase === "tune") { const a = Math.round((game.your[0] - 1) / 7 * 100), b = Math.round((game.your[1] - .08) / .92 * 100); if (+$("length").value !== a) $("length").value = a; if (+$("height").value !== b) $("height").value = b; const c = Math.round(game.heal * 100); if ($("closed").getAttribute("aria-valuenow") !== String(c)) { $("closed").setAttribute("aria-valuenow", c); $("closed").firstElementChild.style.width = c + "%"; } $("length").setAttribute("aria-valuetext", `${a}, match ${Math.round(game.near * 100)} percent`); $("height").setAttribute("aria-valuetext", `${b}, match ${Math.round(game.near * 100)} percent`); }
  }

  /* ---------- pictures ---------- */
  /* The part of the frame that must be seen in each step: [left, top, width, height] in pixels of the 1920 x 800 frame. */
  const FOCUS = {
    raise: [[0, 0, 1920, 800], [1010, 190, 760, 590]], spread: [[330, 20, 1590, 700], [1010, 150, 860, 560]], find: [[330, 20, 1590, 700], [1130, 180, 620, 420]], tune: [[190, -130, 760, 560], [180, -110, 560, 440]], whole: [[0, 0, 1920, 800], [560, 60, 1160, 760]],
    talk: [[180, -30, 1500, 830], [440, -40, 1060, 760]], rising: [[180, -30, 1500, 830], [440, -40, 1060, 760]], up: [[180, -90, 1500, 890], [440, -110, 1060, 830]], glass: [[0, 0, 1920, 800], [110, 20, 760, 720]],
    sand: [[150, 60, 1620, 700], [420, -60, 1080, 960]],
  };
  /* Measured once for each step or press: to measure makes the browser lay out the whole page. */
  let sizes = null; const measure = () => { const r = stage.getBoundingClientRect(); return { size: [Math.max(1, r.width), Math.max(1, r.height)], guide: guide.offsetHeight }; }, size = () => (sizes || measure()).size;
  const narrow = () => innerWidth <= 860;
  const tall = () => { const [w, h] = size(); return w / h < 1.25; };
  function rectFor(phase) {
    const [w, h] = size(), free = narrow() ? h : Math.max(h * .5, h - (sizes || measure()).guide - 26), f = (FOCUS[phase] || FOCUS.sand)[w / free < 1.25 ? 1 : 0], k = Math.min(w / f[2], free / f[3]);
    return [f[0] + f[2] / 2 - w / 2 / k, f[1] + f[3] / 2 - free / 2 / k, w / k, h / k];
  }
  const eyeNow = () => { const e = SAND.EYE; if (game.phase === "table") return ui.near; return tall() ? e.tall : e.play; };
  const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  let eye = SAND.EYE.wide, eyeT = 1, eyeFrom = SAND.EYE.wide; ui.near = SAND.EYE.wide;
  const viewSand = (rect) => GL.mul(GL.lens(SAND.LENS, rect, .05, 40), GL.look(eye.eye, eye.at, eye.roll));
  const viewBay = (rect) => { const m = GL.lens(WALL.LENS, rect, 1, 200), t = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -ui.lean[0], -ui.lean[1], 0, 1]); return GL.mul(m, t); };
  function resize() { const [w, h] = size(), d = Math.min(2, window.devicePixelRatio || 1) * PX, W = Math.round(w * d), H = Math.round(h * d); if (view.width !== W || view.height !== H) { view.width = W; view.height = H; return true; } return false; }
  const grainsFor = () => PX < 1 ? 6000 : ui.light ? 60000 : ui.grains || (ui.coarse || narrow() ? 110000 : 240000);

  function draw() {
    resize(); const rect = ui.rect; gl.viewport(0, 0, view.width, view.height); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(.012, .02, .028, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const dim = ui.dim, base = { dim, calm: calm(), clock: game.clock, read: ui.read };
    if (ui.screen === "bay") { if (!wall) { wall = start("wall"); if (pics.bay) hang("bay", pics.bay); } const p = game.phase; wall.frame(viewBay(rect), { ...base, power: ui.power, open: ui.open, ready: ui.bay, raise: game.raise, spread: game.spread, pick: p === "find" ? game.pick : -1, bad: BAD, heal: game.heal, tuning: p === "tune", her: game.her, your: game.your, near: game.near, rings: ui.rings }); }
    else if (ui.screen === "bed") { makeBed(); const talk = game.phase === "talk"; bed.frame(rect, { ...base, eyes: ui.eyes * (ui.blink > 0 ? 0 : 1), lift: game.up, turned: ui.turned || 0, power: ui.power, keys: talk ? CORE.QUESTIONS.filter((q) => !game.asked.includes(q)) : [], asked: game.asked, over: ui.over }); }
    else if (ui.screen === "hall") { hall ||= start("hall"); hall.frame(rect, { ...base, names: [...NAMES, "Nela Orsin"], you: ui.you, show: ui.show }); }
    else { sand ||= start("sand"); const k = view.width / rect[2]; sand.amount(grainsFor()); if (sand.name !== game.sand.name) { sand.change(game.sand.name, ui.kept); ui.morph = calm() ? 1 : 0; } const gap = Math.sqrt(1.9 / sand.count); sand.frame(viewSand(rect), eye.eye, { ...base, game, morph: ui.morph, glow: ui.glow, lit: game.phase === "table" ? .15 : 1, grain: gap * 1.85 * SAND.LENS * k, halo: .20 * SAND.LENS * k }); }
  }
  function makeBed() { if (bed) return; bed = start("bed"); for (const name in pics) if (name !== "bay") hang(name, pics[name]); }
  function start(name) { return { wall: () => WALL.make(gl, document, PX), bed: () => BED.make(gl, document, PX), hall: () => HALL.make(gl, document, PX), sand: () => SAND.make(gl, document, grainsFor(), PX) }[name](); }

  /* ---------- time ---------- */
  function react(e) {
    const from = ui.screen, to = screenOf(game.phase); if (["spread", "whole"].includes(e)) ring(15.5, 0, 1, e === "spread" ? 15 : 0); if (e === "tone") ring(7, -4.8, .8);
    sound.event(e); if (e === "found" && ui.screen === "sand") sound.event("chime"); if (to !== from && ui.next !== to) ui.next = to; if (["table", "valley"].includes(e) && from !== "sand") { eye = eyeFrom = ui.near = tall() ? SAND.EYE.tall : SAND.EYE.wide; eyeT = 1; } if (e === "valley" || e === "home") { eyeFrom = eye; eyeT = calm() ? 1 : 0; } if (e === "home") ui.glow = 0;
  }
  function ring(u, v, k, flip = 0) { if (calm()) return; ui.rings.push({ u, v, k, flip, t: 0 }); if (ui.rings.length > 4) ui.rings.shift(); }
  function step(dt) {
    sizes = measure();
    const slowly = (v, to, s) => calm() ? to : toward(v, to, dt / s);
    if (ui.next) { ui.dim = slowly(ui.dim, 0, .28); if (ui.dim <= 0) { ui.screen = ui.next; ui.next = null; ui.rect = null; ui.power = 0; ui.show = 0; $("main").dataset.screen = ui.screen; for (const t of ["bay", "bed", "sand", "hall"]) $("tab-" + t).setAttribute("aria-selected", String(t === ui.screen)); stage.setAttribute("aria-labelledby", "tab-" + ui.screen); view.setAttribute("aria-label", LABEL[ui.screen]); if (ui.screen === "bed") { ui.eyes = 0; ui.turned = 0; } } } else ui.dim = slowly(ui.dim, 1, .45);
    if (!ui.next) hands(dt); snapshot(game.sand); game.step(dt); while (game.events.length) react(game.events.shift());
    ui.power = slowly(ui.power, 1, .9); ui.open = slowly(ui.open, game.raise > .35 ? 1 : 0, .8); ui.read = slowly(ui.read, ui.readTo, .6); ui.morph = toward(ui.morph, 1, dt / 2.4); ui.show = slowly(ui.show, 1, 2.2); ui.glow = slowly(ui.glow, game.phase === "home" && ui.morph > .85 ? 1 : 0, 1.6); for (const r of ui.rings) r.t += dt; ui.rings = ui.rings.filter((r) => r.t < 4);
    if (ui.screen === "bed") { ui.eyes = slowly(ui.eyes, ui.power >= 1 ? 1 : 0, .5); ui.blink -= dt; if (ui.blink < -4.2 && !calm()) ui.blink = .13; ui.turned = slowly(ui.turned || 0, game.phase === "up" ? 1 : 0, 1.5); }
    if (eyeT < 1) { eyeT = Math.min(1, eyeT + dt / 2.2); const t = CORE.smooth(0, 1, eyeT), to = tall() ? SAND.EYE.tall : SAND.EYE.play; eye = { eye: mix(eyeFrom.eye, to.eye, t), at: mix(eyeFrom.at, to.at, t), roll: mix(eyeFrom.roll, to.roll, t) }; } else if (ui.screen === "sand" && game.phase !== "table") eye = tall() ? SAND.EYE.tall : SAND.EYE.play;
    const want = rectFor(game.phase === "table" ? "wideSand" : game.phase); ui.rect = !ui.rect || calm() ? want : ui.rect.map((v, i) => { const d = want[i] - v; return Math.abs(d) < .3 ? want[i] : v + d * (1 - Math.exp(-dt * 3.2)); }); ui.lean = ui.lean.map((v, i) => calm() ? 0 : v + (ui.leanTo[i] - v) * (1 - Math.exp(-dt * 3)));
    sound.step(dt); sizes = null; write();
  }
  /* The piles as they were, for the grains that leave them. */
  function snapshot(s) { if (!ui.kept) ui.kept = { hard: new Float32Array(s.hard), loose: new Float32Array(s.loose), fall: new Float32Array(s.fall) }; if (!sand || sand.name === s.name) { ui.kept.hard.set(s.hard); ui.kept.loose.set(s.loose); ui.kept.fall.set(s.fall); } }
  function hands(dt) { // keys that are held
    const K = ui.keys, x = (K.has("ArrowRight") ? 1 : 0) - (K.has("ArrowLeft") ? 1 : 0), y = (K.has("ArrowUp") ? 1 : 0) - (K.has("ArrowDown") ? 1 : 0); if (!x && !y) return; if (ui.screen === "sand" && game.phase !== "table") moveHand(x * dt * .62, y * dt * .62); else if (game.phase === "tune") game.tune(game.your[0] * Math.exp(x * dt * .75), game.your[1] + y * dt * .5);
  }
  function moveHand(right, up) { if (game.stroke) game.stop(); const [x, z] = game.hand; ui.seen = true; tall() ? game.move(x + up, z + right) : game.move(x + right, z - up); }

  /* ---------- small marks over the picture ---------- */
  function toStage(m, p) { const q = GL.project(m, p), [w, h] = size(); return [(q[0] + 1) / 2 * w, (1 - q[1]) / 2 * h]; }
  let marks = "";
  function spots() {
    const out = [], [w, h] = size(), on = (x, y) => [(x - ui.rect[0]) / ui.rect[2] * w, (y - ui.rect[1]) / ui.rect[3] * h];
    /* where a hand goes, until the visitor has begun */
    if (ui.screen === "bay" && !ui.next && ui.rect) { if (game.phase === "raise" && game.raise < .03) out.push(["u", ...on(1441, 452), ""]); if (game.phase === "spread" && game.spread < .03) out.push(["u left", ...on(1262, 392), ""], ["u right", ...on(1618, 392), ""]); }
    if (ui.screen === "sand" && !ui.next && ui.rect) { const m = viewSand(ui.rect); if (game.phase === "valley" && game.beaten.valley && eyeT >= 1) SITES.forEach((s) => { const [x, y] = toStage(m, SAND.SPOTS[s]); out.push([game.done[s] ? "b done" : "b", x, y - 14, { town: "Town", ferry: "Boat", road: "Mill road" }[s]]); }); if ([...SITES, "valley", "home"].includes(game.phase) && (ui.seen || game.down)) { const [x, z] = game.hand, [a, b] = toStage(m, [x, game.sand.height(x, z) - SAND.SINK, z]); out.push([game.down ? "i down" : "i", a, b, ""]); } }
    const k = JSON.stringify(out.map((o) => o.map((v) => typeof v === "number" ? Math.round(v) : v))); if (k === marks) return; marks = k; $("spots").replaceChildren(...out.map(([t, x, y, s]) => { const [tag, c] = t.split(" "), e = document.createElement(tag); if (c) e.className = c; e.textContent = s; e.style.left = Math.round(x) + "px"; e.style.top = Math.round(y) + "px"; return e; }));
  }

  /* ---------- pointer ---------- */
  const frameAt = (e) => { const r = stage.getBoundingClientRect(), R = ui.rect || rectFor(game.phase); return [R[0] + (e.clientX - r.left) / r.width * R[2], R[1] + (e.clientY - r.top) / r.height * R[3]]; };
  function sandAt([px, py]) { const m = GL.look(eye.eye, eye.at, eye.roll), d = [(px - 960) / SAND.LENS, (py - 400) / SAND.LENS, 1], w = [0, 1, 2].map((i) => m[i * 4] * d[0] + m[i * 4 + 1] * d[1] + m[i * 4 + 2] * d[2]); if (w[1] > -.02) return null; let t = -eye.eye[1] / w[1]; for (let i = 0; i < 3; i++) { const x = eye.eye[0] + w[0] * t, z = eye.eye[2] + w[2] * t; if (inside(x, z)) t = (game.sand.height(x, z) - SAND.SINK - eye.eye[1]) / w[1]; } return [eye.eye[0] + w[0] * t, eye.eye[2] + w[2] * t]; }
  const boneAt = ([x, y]) => { let best = -1, d = 60; for (let i = 0; i < 9; i++) { const p = WALL.spine(i, game.raise, game.spread), px = 960 + (p.x - 960), q = Math.hypot(x - px, (y - p.y) * .55); if (q < d) { d = q; best = i; } } return best; };
  const keyAt = ([x, y]) => (BED.KEYS.find(([u, v, r, k]) => k && Math.hypot(x - u, y - v) < r * 1.05) || [])[3] || "";
  const spotAt = (e) => { const m = viewSand(ui.rect), r = stage.getBoundingClientRect(); let best = "", d = 70; for (const s of SITES) { if (game.done[s]) continue; const [x, y] = toStage(m, SAND.SPOTS[s]), q = Math.hypot(e.clientX - r.left - x, (e.clientY - r.top - y + 8)); if (q < d) { d = q; best = s; } } return best; };
  view.addEventListener("pointerdown", (e) => { if (e.button || ui.next || !ui.rect) return; const p = frameAt(e), f = game.phase; try { view.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ } ui.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p, far: 0, t: performance.now(), your: [...game.your], raise: game.raise, spread: game.spread };
    if (f === "find") { const i = boneAt(p); if (i >= 0) game.take(i); } else if (f === "talk") { const q = keyAt(p); if (q) game.ask(q); } else if (f === "up") game.calm(); else if (f === "table") game.beat(0, 0); else if (f === "valley" && game.beaten.valley && spotAt(e)) { game.enter(spotAt(e)); ui.drag = null; } else if (ui.screen === "sand") { const s = sandAt(p); if (s && inside(...s, -.03)) { game.stop(); game.move(...s); ui.seen = true; } else ui.drag = null; } else if (ui.screen === "bay" && p[0] < 850) ring(...WALL.under(...p), 1, 2.2); write(); });
  view.addEventListener("pointermove", (e) => { if (!ui.rect) return; const p = frameAt(e), f = game.phase, d = ui.drag; if (e.pointerType === "mouse") { const r = stage.getBoundingClientRect(); ui.leanTo = [((e.clientX - r.left) / r.width - .5) * .9, ((e.clientY - r.top) / r.height - .5) * .5]; } 
    let hand = ""; if (f === "raise" || f === "spread") hand = d ? "grabbing" : "grab"; if (f === "find") { const i = boneAt(p); hand = i >= 0 ? "touch" : ""; if (i >= 0 && !d) game.choose(i); } if (f === "tune") hand = d ? "grabbing" : "grab"; if (f === "talk") { ui.over = keyAt(p); hand = ui.over && !game.asked.includes(ui.over) ? "touch" : ""; } if (["up", "table"].includes(f)) hand = "touch"; if (ui.screen === "sand" && f !== "table") hand = f === "valley" && game.beaten.valley && spotAt(e) ? "touch" : "sweep"; view.dataset.hand = hand;
    if (!d || d.id !== e.pointerId) { if (ui.screen === "sand" && e.pointerType === "mouse" && !game.down && !document.activeElement.closest("#acts")) { const s = sandAt(p); if (s && inside(...s)) { game.hand = s; ui.seen = true; } else ui.seen = false; } return; }
    const k = ui.rect[2] / stage.clientWidth, dx = (e.clientX - d.x) * k, dy = (e.clientY - d.y) * k; d.far = Math.max(d.far, Math.hypot(e.clientX - d.x, e.clientY - d.y));
    if (f === "raise") game.lift(d.raise - dy / 170); else if (f === "spread") game.pull(d.spread + Math.abs(dx) / 190); else if (f === "tune") game.tune(d.your[0] * Math.exp(dx / 420), d.your[1] - dy / 260); else if (ui.screen === "sand" && f !== "table") { const s = sandAt(p); if (s && d.far > 5) { if (!game.down) game.press(true); game.move(...s); } } });
  const release = (e) => { const d = ui.drag; if (!d || d.id !== e.pointerId) return; ui.drag = null; if (game.phase === "raise") game.lift(0); if (game.phase === "spread") game.pull(0); if (ui.screen === "sand" && game.phase !== "table") { if (game.down) game.press(false); else if (d.far <= 5 && e.type === "pointerup") game.beat(...game.hand); } write(); };
  view.addEventListener("pointerup", release); view.addEventListener("pointercancel", release);

  /* ---------- keys ---------- */
  const TABS = { F1: "bay", F2: "bed", F3: "sand", F4: "hall" };
  /* Tab goes round in the tribute: from the last control to the picture, and not out of the page. Shift+Tab leads out, to the bar. */
  function round(e) { if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return; const all = [...$("main").querySelectorAll("canvas, button, input")].filter((c) => c.checkVisibility()); if (document.activeElement !== all.at(-1)) return; e.preventDefault(); all[0].focus({ preventScroll: !narrow() }); }
  addEventListener("keydown", (e) => { round(e);
    if (TABS[e.key]) { e.preventDefault(); open(TABS[e.key]); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, inBar = t.closest && t.closest(".site-bar"), field = t.tagName === "INPUT"; if (inBar || field) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, f = game.phase, button = t.tagName === "BUTTON"; if (ui.next) return;
    if (/^Arrow/.test(k)) { e.preventDefault(); if (e.repeat && ui.keys.has(k)) return; ui.keys.add(k); if (f === "raise" && k === "ArrowUp") game.lift(1); else if (f === "raise" && k === "ArrowDown") game.lift(0); else if (f === "spread" && (k === "ArrowRight" || k === "ArrowLeft")) game.pull(1); else if (f === "find") game.choose(game.pick + (k === "ArrowRight" ? 1 : k === "ArrowLeft" ? -1 : 0)); else if (f === "tune") game.tune(game.your[0] * (k === "ArrowRight" ? 1.03 : k === "ArrowLeft" ? 1 / 1.03 : 1), game.your[1] + (k === "ArrowUp" ? .02 : k === "ArrowDown" ? -.02 : 0)); else if (ui.screen === "sand" && f !== "table") moveHand(.02 * ((k === "ArrowRight") - (k === "ArrowLeft")), .02 * ((k === "ArrowUp") - (k === "ArrowDown"))); }
    else if (k === "Enter" && !button) { e.preventDefault(); if (e.repeat) return; const a = f === "find" ? buttons[2] : buttons[0]; if (a) a.run(); }
    else if (k === " " && !button) { e.preventDefault(); if (e.repeat) return; if (SITES.includes(f) || f === "home") { const on = !game.down; game.stop(); game.press(on); } else if (buttons[0]) (f === "find" ? buttons[2] : buttons[0]).run(); }
    else if (k === "b") { if (ui.screen === "sand") { e.preventDefault(); f === "table" ? game.beat(0, 0) : beatHere(); } }
    else if (SITES.includes(f) && (k === "n" || k === "s")) { if (e.repeat) return; k === "n" ? nextSpot() : sweepHere(); }
    else if (k === "Escape") { if (SITES.includes(f)) game.leave(); } else if (k === "r") toggle("read"); else if (/^[1-9]$/.test(k)) { if (f === "find") game.take(+k - 1); else { const a = buttons.find((q) => q.key === k); if (a) a.run(); } } else return; write();
  });
  addEventListener("keyup", (e) => ui.keys.delete(e.key)); addEventListener("blur", () => ui.keys.clear());
  const toggle = (id) => { const b = $(id), on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); if (id === "read") ui.readTo = +on; if (id === "light") ui.light = on; if (id === "sound") sound.on(on); };
  for (const id of ["read", "light", "sound"]) $(id).addEventListener("click", () => toggle(id));
  for (const [k, s] of Object.entries(TABS)) $("tab-" + s).addEventListener("click", () => open(s));
  for (const [id, right, up] of [["shorter", -1, 0], ["longer", 1, 0], ["lower", 0, -1], ["higher", 0, 1]]) $(id).addEventListener("click", () => { game.nudge(right, up); write(); });
  for (const id of ["length", "height"]) $(id).addEventListener("input", () => game.tune(1 + $("length").value / 100 * 7, .08 + $("height").value / 100 * .92));
  $("you").addEventListener("input", () => { ui.you = $("you").value.replace(/[^a-z0-9 ]/gi, ""); }); $("name").addEventListener("submit", (e) => e.preventDefault());
  /* A tab opens a screen where its part of the story begins, or goes on. */
  function open(s) { if (screenOf(game.phase) === s) return; if (s === "bay") game.reset(); else if (s === "bed") { game.raise = game.spread = game.heal = 1; game.asked = []; game.said = ""; game.go("talk"); } else if (s === "sand") { const done = game.done; if (Object.keys(done).length === 3) { game.go("home"); game.sand.set("home"); } else { game.go("table"); game.sand.set("flat"); } } else game.go("glass"); game.events.length = 0; ui.next = s; if (s === "bay") ui.open = 0; eye = eyeFrom = ui.near = tall() ? SAND.EYE.tall : SAND.EYE.wide; eyeT = 1; if (game.phase === "home") eye = tall() ? SAND.EYE.tall : SAND.EYE.play; ui.keys.clear(); write(); }
  function again() { game.reset(); ui.next = "bay"; ui.open = 0; ui.you = ""; $("you").value = ""; view.focus({ preventScroll: true }); }

  /* ---------- sound: own synthesis, off until it is asked for ---------- */
  const sound = (() => { let ac, out, a, b, ga, sand, gs, last = [0, 0];
    const make = () => { ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); ga = ac.createGain(); ga.gain.value = 0; ga.connect(out); a = ac.createOscillator(); b = ac.createOscillator(); a.type = b.type = "sine"; a.connect(ga); b.connect(ga); a.start(); b.start(); const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = n; s.loop = true; sand = ac.createBiquadFilter(); sand.type = "bandpass"; sand.frequency.value = 2600; sand.Q.value = .7; gs = ac.createGain(); gs.gain.value = 0; s.connect(sand).connect(gs).connect(out); s.start(); };
    const note = (f, t, v, type = "sine", to = f) => { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .012); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(out); o.start(); o.stop(n + t + .05); };
    const live = () => ac && $("sound").getAttribute("aria-pressed") === "true";
    return { on(v) { if (v && !ac) make(); if (!ac) return; ac.resume(); out.gain.setTargetAtTime(v ? .5 : 0, ac.currentTime, .05); },
      event(e) { if (!live()) return; if (e === "beat" || e === "valley" || e === "town" || e === "ferry" || e === "road" || e === "home") { note(74, 1.1, .8, "sine", 38); note(150, .25, .25, "triangle", 60); } if (e === "chime") { note(660, 1.4, .22); note(990, 1.8, .14); } if (e === "tone" || e === "whole" || e === "done") [330, 440, 550].forEach((f, i) => setTimeout(() => live() && note(f, 1.6, .16), i * 110)); if (e === "no") note(150, .35, .2, "triangle", 110); if (e === "up") note(300, .9, .12, "triangle", 170); },
      step() { if (!live()) return; const n = ac.currentTime, p = game.phase, rise = p === "raise" && game.raise > .02 && game.raise < 1; let g = 0; if (p === "tune") { a.frequency.setTargetAtTime(90 * game.her[0] ** .8, n, .03); b.frequency.setTargetAtTime(90 * game.your[0] ** .8, n, .03); g = .09 + .06 * game.your[1]; } else if (rise) { a.frequency.setTargetAtTime(140 + 160 * game.raise, n, .03); b.frequency.setTargetAtTime(141 + 162 * game.raise, n, .03); g = .10; } ga.gain.setTargetAtTime(g, n, .06); const v = game.down ? Math.hypot(game.hand[0] - last[0], game.hand[1] - last[1]) : 0; last = [...game.hand]; gs.gain.setTargetAtTime(Math.min(.35, v * 9) + (ui.morph < 1 && ui.screen === "sand" ? .10 * Math.sin(ui.morph * Math.PI) : 0), n, .05); } }; })();

  /* ---------- start ---------- */
  const load = (name) => new Promise((r) => { const i = new Image(); i.onload = () => { if (PX === 1) return r(i); const c = document.createElement("canvas"); c.width = i.width / 4; c.height = i.height / 4; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); r(c); }; i.onerror = () => r(null); i.src = name + ".webp"; });
  const pics = {}, hang = (name, i) => { if (name === "bay") { if (wall) { wall.picture(i); ui.bay = true; } } else if (bed) bed.picture(name, i); };   // a picture goes to the graphics card when its screen is there
  const ready = Promise.all([document.fonts ? document.fonts.load('600 20px "Grotto"') : null, ...["bay", "bed-asleep", "bed-awake", "bed-up"].map((name) => load(name).then((i) => { if (i) hang(name, pics[name] = i); }))]).then(() => { ui.ready = true; if (HOLD || PX < 1) return; makeBed(); const forms = ["flat", "valley", ...SITES, "home"], idle = window.requestIdleCallback || ((f) => setTimeout(f, 400)); const next = () => { if (ui.screen !== "sand" && !sand) sand = start("sand"); else if (sand) while (forms.length && !sand.prepare(forms.shift())); if (forms.length) idle(next); }; setTimeout(() => idle(next), 1500); });
  let was = 0, frozen = HOLD; function loop(now) { if (frozen) return; const dt = Math.min(.05, (now - was) / 1000 || 0); was = now; if (!document.hidden) { step(dt); spots(); draw(); pace(dt); } requestAnimationFrame(loop); }
  /* A slow machine gets fewer grains by itself. */
  function pace(dt) { if (ui.screen !== "sand" || ui.next || ui.light) { ui.fps.length = 0; return; } ui.fps.push(dt); if (ui.fps.length < 45) return; const m = ui.fps.slice(10).sort((a, b) => a - b)[17]; ui.fps.length = 0; const n = grainsFor(); if (m > .034 && n > 45000) ui.grains = Math.round(n * .55); }
  view.addEventListener("webglcontextlost", (e) => { e.preventDefault(); $("fail").textContent = "The graphics card stopped drawing. Load the page again to go on."; $("fail").hidden = false; });
  view.setAttribute("aria-label", LABEL.bay); step(0); view.focus({ preventScroll: true });
  window.GROTTO = { game, ui, ready, step, draw, open, freeze() { frozen = true; }, advance(s, show = true) { for (let t = 0; t < s - 1e-9; t += 1 / 30) step(1 / 30); spots(); if (show) draw(); }, settle() { ui.next && (ui.dim = 0, step(0)); ui.dim = 1; ui.power = 1; ui.rect = rectFor(game.phase); }, look(e) { eye = eyeFrom = e; ui.near = e; eyeT = 1; }, sandAt, frameAt, toStage: (p) => toStage(viewSand(ui.rect), p), boneAt: (i) => WALL.spine(i, game.raise, game.spread) };
  if (!HOLD) requestAnimationFrame(loop);
})();
