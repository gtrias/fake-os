/* LAMPLIGHTER — the page: pointer, keys, the card, jumps between cameras, the wires, the opening, the call, the end. */
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), stage = $("stage"), T = TEXTS, Q = SQUARE;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let game = GAME(Q, T), view = null, W = 1, H = 1, k = 1;
  try { view = VIEW($("view"), Q, T, FACES); } catch (e) { console.error(e); }
  if (!view) $("nogl").hidden = false;
  /* The browser may take the drawing context away, and give it back later: then everything is made again. */
  $("view").addEventListener("webglcontextlost", (e) => { e.preventDefault(); $("view").style.visibility = "hidden"; });
  $("view").addEventListener("webglcontextrestored", () => { view = VIEW($("view"), Q, T, FACES); $("view").style.visibility = ""; size(); });

  /* mode: look, jump, net, film (the opening), end. cam: 0 is the street. */
  const S = { mode: "look", cam: 0, v: Q.start(0), sel: null, follow: false, keys: false, paused: false, frozen: false, jump: null, film: null, shown: null, note: null, call: null, talk: null, pointer: null, drag: null, clock: 0, hint: -1, hintFor: "", quiet: 0 };
  const JUNK = "%*/$xX_", calm = () => still.matches;
  const thingIds = Object.keys(T.things), isThing = (id) => id in T.things;

  /* ---- sound: own synthesis, off until asked ---- */
  let ac = null, out = null, on = false, tune = 0;
  function beep(f, at = 0, len = .05, gain = .05, type = "square") { if (!on) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
  function rush(len) { if (!on) return; const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / n * Math.PI) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = 1.4; f.frequency.setValueAtTime(300, ac.currentTime); f.frequency.exponentialRampToValueAtTime(2600, ac.currentTime + len); g.gain.value = .22; s.connect(f).connect(g).connect(out); s.start(); }
  const patter = () => { for (let i = 0; i < 8; i++) beep(1500 + (i * 577) % 900, i * .055, .018, .018); };
  $("sound").addEventListener("click", () => {
    on = !on; $("sound").setAttribute("aria-pressed", on); if (!on) { ac.suspend(); return; }
    if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination); } ac.resume(); beep(660, 0, .12, .05, "sine"); beep(880, .1, .2, .05, "sine");
  });
  function music(dt) {      /* the radio, a slow waltz; and the ringing */
    if (!on) return; tune -= dt; if (tune > 0) return;
    if (S.call?.state === "ring") { for (let i = 0; i < 12; i++) beep(i % 2 ? 480 : 440, i * .04, .05, .035, "sine"); tune = 1.6; return; }
    if (game.things.radio === 1) { const m = S.bar = ((S.bar || 0) + 1) % 8, r = [196, 220, 165, 196, 175, 147, 165, 196][m]; beep(r / 2, 0, .8, .03, "triangle"); for (const i of [1, 2]) { beep(r * 1.5, i * .5, .35, .012, "triangle"); beep(r * 1.25, i * .5, .35, .012, "triangle"); } beep(r * [3, 2.5, 3, 4, 3, 2.5, 2, 3][m], 0, 1.3, .02, "sine"); tune = 1.5; } else tune = .3;
  }

  /* ---- who can be seen, and where on the screen ---- */
  const head = (p, q) => [q.x, q.y, (p.sits && !q.up ? 1.2 : 1.66) * (p.look.small || 1)];
  function spots() {
    const v = S.v, list = [], add = (id, p, more) => { const [x, y, z] = Q.project(v, W, H, p); if (z < 1 || z > 68 || x < 8 || x > W - 8 || y < 8 || y > H - 8) return; list.push({ id, x, y, z, ...more }); };
    for (const p of T.people) { const q = game.where(p), h = head(p, q); if (!Q.hidden(v, h)) add(p.id, h, { tall: 1.7 }); }
    for (const id of thingIds) if (id === "letters" || !Q.hidden(v, Q.THINGS[id])) add(id, Q.THINGS[id], { thing: 1 });
    return list;
  }
  let seenNow = [];
  const focal = () => H / 2 / Math.tan(S.v.fov / 2);
  function nearest(x, y) { let best = null, d = 1e9; for (const s of seenNow) { const f = focal() / s.z, px = Math.abs(x - s.x), dy = y - s.y, py = s.thing ? Math.abs(dy) : dy < 0 ? -dy : Math.max(0, dy - 1.6 * f), e = Math.hypot(Math.max(0, px - .3 * f), py) + s.z * .05; if (e < d) { d = e; best = s; } } return d < 44 ? best.id : null; }

  /* ---- the card ---- */
  function content(id) {
    if (isThing(id)) {
      const t = T.things[id]; if (game.shut(id)) return { kind: "shut", name: T.shut[0], fact: T.shut[1], lines: [], acts: [], code: "*** ** **" };
      const small = id === "cabinet" && game.G.open ? "The east side is open" : game.small(id); return { kind: "", name: t.name, fact: t.fact, lines: [small], acts: id === "cabinet" && game.G.open ? [] : [["act", t.act]], code: "***-**" };
    }
    const p = game.byId[id], open = p.open.length > 0;
    return { kind: open ? "listens" : "", name: open && S.shown?.cyan ? "Open phone" : p.name, cyan: open && S.shown?.cyan, fact: p.fact, lines: [`Age: ${p.age}`, `Occupation: ${p.job}`, `Income: $${p.pay}`], acts: [...(open ? [["read", p.open.length > 1 && game.G.read[id] ? "Read on" : "Read"]] : p.with ? [] : [["follow", S.follow ? "Let go" : "Follow"]]), ["ask", "Ask"]], code: "***-**-****" };
  }
  let rows = [];
  function fillCard(box, c, note) {
    box.replaceChildren(); const add = (cls, text) => { const e = document.createElement("p"), s = document.createElement("span"); e.className = cls; s.textContent = text; e.append(s); e.dataset.now = ""; box.append(e); return { e, text }; };
    const r = [add("name" + (c.cyan ? " open" : ""), c.name), add("fact", c.fact), ...c.lines.map((l) => add("", l))]; if (note) r.push(add("note", note)); return r;
  }
  function show(id, { again = false } = {}) {
    const same = S.shown?.id === id; if (same && !again) return;
    S.shown = { id, t: S.clock, cyan: same && S.shown.cyan, from: same ? 9 : 0 }; if (!same) { S.note = null; game.look(id); patter(); refreshTask(); } paintCard(same ? "keep" : "");
    const g = $("photo").getContext("2d"); if (!same) { if (isThing(id)) game.shut(id) ? gate(g) : FACES.thing(g, 232, id); else FACES.portrait(g, 232, game.byId[id]); }
  }
  function gate(g) { g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = "#150a0a"; g.fillRect(0, 0, 116, 116); let s = 5; for (let i = 0; i < 240; i++) { s = s * 16807 % 2147483647; g.fillStyle = `rgba(200,60,60,${s % 9 / 60})`; g.fillRect(s % 29 * 4, (s >> 9) % 29 * 4, 4, 4); } g.strokeStyle = "#d03838"; g.lineWidth = 6; g.beginPath(); g.arc(58, 50, 26, Math.PI, 0); g.lineTo(84, 92); g.moveTo(32, 50); g.lineTo(32, 92); for (const x of [45, 58, 71]) { g.moveTo(x, 30); g.lineTo(x, 92); } g.moveTo(26, 92); g.lineTo(90, 92); g.moveTo(32, 62); g.lineTo(84, 62); g.stroke(); }
  function paintCard(keep) {
    const id = S.shown.id, c = content(id), card = $("card"), old = rows; rows = fillCard($("lines"), c, S.note); card.className = c.kind + (S.note ? " long" : "");
    rows.forEach((r, i) => { if (keep && old[i]?.text === r.text) r.done = true; }); S.shown.t = S.clock; S.shown.code = c.code;
    const focused = document.activeElement?.dataset?.act; $("acts").replaceChildren(...c.acts.map(([act, name], i) => { const b = document.createElement("button"), key = document.createElement("kbd"); b.type = "button"; b.dataset.act = act; key.textContent = act === "ask" ? "H" : i ? "F" : "↵"; b.append(key, " " + name); b.addEventListener("click", () => { deed(act); }); return b; }));
    if (focused) ($("acts").querySelector(`[data-act="${focused}"]`) || stage).focus();
    card.style.setProperty("--under", `${30 * k + $("lines").offsetHeight + 8}px`);
    const [a, b] = card.querySelectorAll(".tag span"); a.textContent = T.app[0]; b.textContent = T.app[1]; $("live").textContent = [c.name, c.fact, ...c.lines, S.note || ""].filter(Boolean).map((s) => /[.!?][”)]?$/.test(s) ? s : s + ".").join(" "); decode();
  }
  /* Half a second, all lines at once, one to three wrong signs at the end of each. */
  function decode() {
    if (!S.shown) return; const t = S.clock - S.shown.t, card = $("card"), quick = calm() || S.frozen === "still"; card.classList.toggle("flash", !quick && t > .04 && t <= .075 && !rows[0].done);
    const u = quick ? 1 : (t - .07) / .5; for (const r of rows) { const n = r.text.length, i = r.done || u >= 1 ? n : Math.max(0, Math.floor(n * u)); let s = r.text.slice(0, i); if (i < n && u > 0) for (let j = 0; j < Math.min(n - i, 1 + (Math.floor(S.clock * 60) % 3)); j++) s += JUNK[(Math.floor(S.clock * 60) * 5 + j * 3 + n) % JUNK.length]; if (r.e.dataset.now !== s) r.e.dataset.now = s; }
    const c = S.shown.code || ""; $("card").querySelector(".code span").textContent = c.slice(0, Math.ceil(c.length * Math.min(1, Math.max(0, u))));
    if (!isThing(S.shown.id) && t > .8 && !S.shown.cyan && game.byId[S.shown.id].open.length) { S.shown.cyan = true; paintCard("keep"); }
  }
  function choose(id, byKey) { if (S.mode !== "look") return; S.keys = !!byKey; if (id !== S.sel) S.follow = false; S.sel = id; $("card").hidden = !id; if (id) show(id); else { S.shown = null; } }
  function deed(act) {
    const id = S.sel; if (!id || S.mode !== "look") return; if (isThing(id) && game.shut(id)) { beep(180, 0, .12, .05); return; }
    if (act === "read") { S.note = game.read(id); beep(1200, 0, .04); show(id, { again: true }); refreshTask(); }
    else if (act === "ask") { S.note = game.ask(id); beep(700, 0, .06); show(id, { again: true }); }
    else if (act === "follow") { S.follow = !S.follow; paintCard("keep"); }
    else if (act === "act") use(id);
  }
  function use(id) {
    const r = game.act(id); beep(990, 0, .05); beep(1320, .06, .06);
    if (r === "net") return enterNet(); if (r === "call") ring(); if (r === "blink") S.blink = S.clock;
    show(id, { again: true }); refreshTask();
  }

  function refreshTask() { const t = game.task(); if (t.id + t.text !== S.hintFor) { S.hintFor = t.id + t.text; S.hint = -1; S.quiet = 0; $("hinted").textContent = ""; $("goal").textContent = t.text; } $("hint").hidden = !t.hints.length; }
  /* A hint comes when asked for, and by itself after a while without news. */
  const WAIT = 45;
  function help() { S.quiet = 0; if (S.mode === "net") netHint(); else hint(); }
  function waiting(dt) { if (S.paused || S.talk || S.won || !$("map").hidden || (S.mode !== "look" && S.mode !== "net")) return; if ((S.quiet += dt) > WAIT) help(); }
  function hint() { const h = game.task().hints; if (!h.length) return; S.hint = Math.min(S.hint + 1, h.length - 1); game.G.hints++; $("hinted").textContent = h[S.hint]; }

  /* ---- jumps ---- */
  const setMode = (m) => { S.mode = m; dress(); };
  function dress() { stage.className = [S.cam ? "cam" : "street", S.mode === "jump" ? "jump" : "", S.mode === "net" || S.jump?.net ? "net" : "", S.mode === "film" ? "film" : "", S.mode === "end" ? "over" : ""].join(" "); $("exit").hidden = !S.cam && S.mode !== "net"; $("spot").textContent = S.cam ? `Camera ${S.cam}\n${T.cams[S.cam]}` : ""; }
  function jump(i, { net = false, then } = {}) {
    if (S.mode !== "look" && S.mode !== "net" && S.mode !== "film") return; if (!net && i === S.cam && S.mode === "look") return;
    const to = net ? Q.netView(W, H) : Q.start(i); choose(null); $("net").hidden = true; if (!net) { game.G.jumps++; if (i) game.G.cams.add(i); S.cam = i; }
    S.jump = { from: { ...S.v }, to, t: 0, len: calm() ? 0 : i === 0 && !net ? 1.07 : 1, net, then, was: S.mode === "net" ? 1 : 0 }; rush(S.jump.len); setMode("jump");
  }
  function landed() { const j = S.jump; S.jump = null; S.v = { ...j.to }; if (j.net) { setMode("net"); openNet(); } else { setMode("look"); seenNow = spots(); aimFirst(); } j.then?.(); }
  function aimFirst() { const c = seenNow.filter((s) => s.x > W * .2 && s.x < W * .8 && !s.thing && s.id !== "wray" && !game.byId[s.id].with).sort((a, b) => a.z - b.z)[0]; if (c) choose(c.id, S.keys); }

  /* ---- the wires ---- */
  const LOCK = '<rect x="24" y="30" width="16" height="12" fill="currentColor" stroke="none"/><path d="M27 30v-5a5 5 0 0 1 10 0v5" stroke-width="3"/>';
  const shape = (p) => p.kind === "in" ? '<path class="plate" d="M32 8L56 32 32 56 8 32z" fill="#0c2c3a" stroke-width="4"/><path d="M27 27h10v10H27z" fill="currentColor" stroke="none"/>' : p.kind === "lock" ? `<path class="plate" d="M32 6L58 32 32 58 6 32z" fill="#000a" stroke-width="4"/>${LOCK}` : `<circle class="ring" cx="32" cy="32" r="25"/><path class="in" d="${p.kind === "L" ? "M32 7V32H57" : "M32 7V57"}"/>`;
  const nodes = Q.NET.pieces.map((p, i) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${shape(p)}</svg>`; b.className = p.kind; if (p.turn == null) b.disabled = true; b.addEventListener("click", () => turnNode(i)); $("nodes").append(b); return b; });
  const spun = Q.NET.pieces.map((p) => p.turn || 0);
  function enterNet() { S.home = S.cam; jump(S.cam, { net: true }); }
  function netHint() { if (S.won) return; const n = Q.next(game.G.turns); nodes.forEach((b, i) => b.classList.toggle("next", i === n.i)); nodes[n.i].focus({ preventScroll: true }); $("nethint").textContent = `Turn the marked ring ${["once", "twice", "three times"][n.q - 1]}.`; }
  function openNet() { S.quiet = 0; $("nethint").textContent = "Turn the rings until the blue line reaches the lock."; $("net").hidden = false; paintNet(); placeNodes(); nodes[1].focus({ preventScroll: true }); }
  function paintNet() { const f = Q.flow(game.G.turns); nodes.forEach((b, i) => { const p = Q.NET.pieces[i], lit = f.lit.has(i); b.classList.toggle("on", lit); const s = b.querySelector(".in"); if (s) s.style.transform = `rotate(${spun[i] * 90}deg)`; b.style.color = lit ? "#30c0f0" : "#e8f0f0"; b.setAttribute("aria-label", p.kind === "in" ? "Start of the line" : p.kind === "lock" ? `Lock, ${lit ? "open" : "shut"}` : `Ring, column ${p.c}, row ${3 - p.r}: opens ${Q.sides(p, game.G.turns[i]).map((x) => ["up", "right", "down", "left"][x]).join(" and ")}, ${lit ? "lit" : "dark"}`); }); return f; }
  function placeNodes() { nodes.forEach((b, i) => { const p = Q.NET.pieces[i], [x, y] = Q.project(S.v, W, H, Q.hang(p.c, p.r, W <= 700)); b.style.transform = `translate(${x}px, ${y}px)`; }); }
  function turnNode(i) { if (S.mode !== "net" || S.won || !game.turn(i)) return; spun[i]++; S.quiet = 0; if (Q.next(game.G.turns)?.i !== i) nodes[i].classList.remove("next"); beep(520 + 60 * game.G.turns[i], 0, .06); const f = paintNet(); if (f.open) { S.won = true; beep(880, .1, .2, .05, "sine"); beep(1320, .25, .3, .05, "sine"); S.wonAt = S.clock; } }
  function moveNode(dx, dy) { const i = nodes.indexOf(document.activeElement), a = Q.NET.pieces[i < 0 ? 1 : i]; let best = null, d = 1e9; Q.NET.pieces.forEach((p, j) => { if (p.turn == null || j === i) return; const x = (p.c - a.c) * dx + (p.r - a.r) * dy, y = Math.abs((p.c - a.c) * dy) + Math.abs((p.r - a.r) * dx); if (x > 0 && x + y * 2 < d) { d = x + y * 2; best = j; } }); if (best != null) nodes[best].focus({ preventScroll: true }); }
  const wires = () => { const f = Q.flow(game.G.turns); return Q.WIRES.map((w, i) => ({ a: Q.hang(Q.NET.pieces[w.a].c, Q.NET.pieces[w.a].r, W <= 700), b: Q.hang(Q.NET.pieces[w.b].c, Q.NET.pieces[w.b].r, W <= 700), on: f.wires.has(i) })); };

  /* ---- the opening: the town of points, the ribbon, the map ---- */
  const TOWN = 7, HEAD = 3.5, RIBBON = 3.5;
  function openEast() { game.unlock(); S.won = false; $("net").hidden = true; S.film = { t: calm() ? TOWN : 0 }; S.v = Q.start(S.home); S.cam = S.home; setMode("film"); $("skip").hidden = false; $("skip").focus({ preventScroll: true }); rush(3); }
  function film(dt) {
    const f = S.film; f.t += dt; const t = f.t - TOWN, r = $("ribbon"), type = (s, u) => u >= 1 ? s : u <= 0 ? "" : s.slice(0, Math.floor(s.length * u)) + JUNK[Math.floor(S.clock * 60) % 7]; r.hidden = t < 0; if (t < 0) return;
    r.querySelector(".mono").textContent = calm() ? "LINDEN EAST" : type("LINDEN EAST", t / .8); const l = r.querySelector(".lime"), open = t > HEAD - 1.6 || calm(); l.classList.toggle("on", open); l.textContent = open ? type("_The lamps listen to you", calm() ? 1 : (t - HEAD + 1.6) / .5) : ""; if (open && !f.rang) { f.rang = 1; for (const [i, n] of [440, 554, 659, 880].entries()) beep(n, i * .09, .4, .04, "sine"); }
    if (t > HEAD - 1.6 + RIBBON) endFilm();
  }
  function endFilm() { if (S.mode !== "film") return; S.film = null; $("ribbon").hidden = $("skip").hidden = true; S.sel = null; setMode("look"); refreshTask(); seenNow = spots(); stage.focus({ preventScroll: true }); openMap(true); }

  /* ---- the call ---- */
  function ring() { if (S.call && !S.call.gone) return; S.call = { state: game.there("wray") ? "talk" : "ring", t: 0, n: 0 }; $("call").hidden = false; paintCall(); }
  function paintCall() { const c = S.call, g = $("who").getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0c0c0e"; g.fillRect(0, 0, 264, 232); if (c.state === "ring") { $("callee").textContent = "Telephone"; $("line").textContent = T.call.ring; const o = document.createElement("canvas"); o.width = o.height = 232; FACES.thing(o.getContext("2d"), 232, "phone"); g.drawImage(o, 16, 0); } else { $("callee").textContent = "Anselm"; const o = document.createElement("canvas"); o.width = o.height = 232; FACES.portrait(o.getContext("2d"), 232, game.byId.wray); g.drawImage(o, 16, 0); $("line").textContent = T.call.hello[0]; } }
  function call(dt) {
    const c = S.call; if (!c || c.gone) return; c.t += dt; if (c.state === "ring" && game.there("wray")) { c.state = "talk"; c.t = 0; paintCall(); refreshTask(); if (S.shown?.id === "phone" || S.shown?.id === "lamp") show(S.shown.id, { again: true }); }
    if (c.state === "talk") { const n = Math.min(T.call.hello.length - 1, Math.floor(c.t / 5)); if (n !== c.n) { c.n = n; $("line").textContent = T.call.hello[n]; } }
    const g = $("wave").getContext("2d"), a = c.state === "talk" ? 9 : c.t % 1.6 < .5 ? 13 : 0; g.clearRect(0, 0, 320, 44); g.strokeStyle = "#c0d038"; g.lineWidth = 2; g.beginPath(); for (let x = 40; x <= 280; x += 2) { const y = 22 + (calm() ? 0 : Math.sin(x * .31 + c.t * 21) * Math.sin(x * .045 + c.t * 3) * a * Math.sin((x - 40) / 240 * Math.PI)); x === 40 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  }
  function hangUp() { if (!S.call) return; const talked = S.call.state === "talk"; S.call.gone = true; S.call = null; $("call").hidden = true; if (talked) say(T.call.bye, 3); beep(300, 0, .15, .04, "sine"); stage.focus({ preventScroll: true }); }
  let sayEnd = 0; function say(text, s) { $("say").textContent = text; sayEnd = S.clock + s; }

  /* ---- the meeting and the end ---- */
  function meeting(dt) {
    const G = game.G; if (!G.met && game.there("wray") && game.there("edda") && (S.mode === "look")) { G.met = true; if (S.call) { S.call = null; $("call").hidden = true; } refreshTask(); closeMap(); S.talk = { t: -1.2, n: -1 }; const face = () => { choose(null); const d = Q.towards(S.v, [27.8, 14.6, 1.4]); Object.assign(S.v, d, { fov: .5 }); }; if (S.cam === 5) face(); else jump(5, { then: face }); }
    const m = S.talk; if (!m || S.mode !== "look") return; m.t += dt; const n = Math.floor(m.t / 3.4); if (n !== m.n && n >= 0) { m.n = n; if (n < T.meet.length) say(`${T.meet[n][0]}: ${T.meet[n][1]}`, 3.3); else { S.talk = null; finish(); } }
  }
  function finish() {
    const c = game.card(), g = $("you").getContext("2d"); say("", 0); choose(null); closeMap(); setMode("end");
    g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = "#1c2226"; g.fillRect(0, 0, 116, 116); let s = 77; for (let i = 0; i < 500; i++) { s = s * 16807 % 2147483647; g.fillStyle = `rgba(150,170,180,${s % 11 / 110})`; g.fillRect(s % 29 * 4, (s >> 9) % 23 * 5, 4, 5); } g.fillStyle = "#07090a"; g.beginPath(); g.ellipse(58, 50, 23, 29, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(8, 116); g.quadraticCurveTo(14, 84, 44, 78); g.lineTo(72, 78); g.quadraticCurveTo(102, 84, 108, 116); g.fill();
    const r = fillCard($("endlines"), c); r.forEach((x) => { x.e.dataset.now = x.text; }); r[1].e.id = "endfact"; $("end").hidden = false; $("stay").focus({ preventScroll: true });
  }
  $("stay").addEventListener("click", () => { $("end").hidden = true; setMode("look"); stage.focus({ preventScroll: true }); });
  $("again").addEventListener("click", () => { game = GAME(Q, T); spun.splice(0, 99, ...game.G.turns); Object.assign(S, { cam: 0, v: Q.start(0), sel: null, shown: null, note: null, call: null, talk: null, hintFor: "", blink: null }); $("end").hidden = true; $("call").hidden = true; setMode("look"); refreshTask(); seenNow = spots(); aimFirst(); stage.focus({ preventScroll: true }); });

  /* ---- the map ---- */
  function plan(house = "#33383a", ground = "#121617") {
    let s = ""; for (const h of [...Q.FAR, ...Q.HOUSES]) s += `<rect x="${(h.x - h.w / 2).toFixed(1)}" y="${(-h.y - h.d / 2).toFixed(1)}" width="${h.w.toFixed(1)}" height="${h.d.toFixed(1)}" fill="${h.side ? house : "#1c2022"}"/>`;
    s = `<rect x="-39" y="-27" width="78" height="60" fill="${ground}"/><path d="M-90 28.5H90" stroke="#4e6a7a" stroke-width="1"/>` + s + `<rect x="${Q.TOWER.x - 3.5}" y="${-Q.TOWER.y - 3.5}" width="7" height="7" fill="#5a6062"/><circle cx="0" cy="-2" r="4" fill="#3c5662"/>`;
    for (const [x, y] of Q.TREES) s += `<circle cx="${x}" cy="${-y}" r="1.7" fill="#23302a"/>`; return s;
  }
  $("mini").innerHTML = `<svg viewBox="-46 -38 92 78">${plan("#07090a", "#454b4d")}<path d="M${Q.VIEWS[0].x} ${-Q.VIEWS[0].y - 2.6}l1.9 4.6-1.9-1.2-1.9 1.2z" fill="#fff" id="me"/></svg>`;
  let back = null;
  function openMap(opened) {
    if (S.mode !== "look") return; back = document.activeElement; const shut = !game.G.open; $("east").textContent = shut ? "EAST SIDE SHUT" : "EAST SIDE OPEN"; $("east").className = shut ? "" : "on";
    const pin = (x, y, d, text, cls, name) => `<g class="pin ${cls}" tabindex="0" role="button" data-${d} aria-label="${name}" transform="translate(${x} ${-y}) scale(${W <= 700 ? 1.35 : 1})"><circle r="3.4" fill="transparent"/><rect x="-1.9" y="-1.9" width="3.8" height="3.8" transform="rotate(45)"/>${text === "" ? '<rect class="dot" x="-.55" y="-.55" width="1.1" height="1.1"/>' : `<text y=".85">${text}</text>`}</g>`;
    let s = plan() + (shut ? '<rect x="22" y="-27" width="17" height="60" fill="#d0383830"/>' : opened ? '<rect x="22" y="-27" width="17" height="60" fill="#c0d03828"/>' : "");
    for (const id of thingIds) { const [x, y] = Q.THINGS[id], o = { phone: [-1.6, .4], lamp: [2.4, -.6], cabinet: [2.6, 1.6], radio: [-2.6, -1.4] }[id] || [0, 0]; s += pin(x + o[0], y + o[1], `thing="${id}"`, "", "thing" + (game.shut(id) ? " red" : ""), T.things[id].name); }
    Q.VIEWS.forEach((v, i) => { s += pin(v.x, Math.max(-31, v.y), `cam="${i}"`, i, "", i ? `Camera ${i}, ${T.cams[i]}` : "Street"); }); $("plan").innerHTML = s; $("plan").setAttribute("viewBox", W <= 700 ? "-42 -60 84 120" : "-52 -42 104 84");
    for (const g of $("plan").querySelectorAll(".pin")) { const name = g.getAttribute("aria-label"), go = () => { closeMap(); if (g.dataset.cam != null) jump(+g.dataset.cam); else goTo(g.dataset.thing); }; g.addEventListener("click", go); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); go(); } }); for (const t of ["focus", "pointerenter"]) g.addEventListener(t, () => { $("pin").textContent = name; }); }
    $("pin").textContent = opened ? "The east side is open" : ""; $("map").hidden = false; $("unmap").focus({ preventScroll: true });
  }
  function closeMap() { if ($("map").hidden) return; $("map").hidden = true; (back?.isConnected && back !== document.body && back.checkVisibility() ? back : stage).focus({ preventScroll: true }); }
  /* The camera from which a thing is seen best. */
  const BEST = { sign: 6, fountain: 1, radio: 2, cabinet: 6, phone: 5, lamp: 5, letters: 3 };
  function goTo(id) { const see = () => { Object.assign(S.v, Q.towards(S.v, Q.THINGS[id])); seenNow = spots(); choose(id, true); }; if (S.cam === BEST[id]) see(); else jump(BEST[id], { then: see }); }

  /* ---- marks on things and cameras ---- */
  const marks = [...thingIds.map((id) => ({ id })), ...Q.VIEWS.slice(1).map((v, i) => ({ cam: i + 1, p: [v.x, v.y, v.z] }))].map((m) => { const b = document.createElement("button"); b.type = "button"; b.tabIndex = -1; b.innerHTML = `<b><span>${m.cam || "<u></u>"}</span></b><i>${m.cam ? "Camera" : T.things[m.id].short}</i>`; b.setAttribute("aria-label", m.cam ? `Jump to camera ${m.cam}, ${T.cams[m.cam]}` : T.things[m.id].name); b.addEventListener("click", () => { if (m.cam) jump(m.cam); else { choose(m.id); } stage.focus({ preventScroll: true }); }); $("marks").append(b); return { ...m, b }; });
  function placeMarks() { for (const m of marks) { const p = m.cam ? m.p : Q.THINGS[m.id], [x, y, z] = Q.project(S.v, W, H, p), show = z > 2 && x > 24 && x < W - 24 && y > 24 && y < H - 24 && !(m.cam && m.cam === S.cam) && m.id !== S.sel && (m.id === "letters" || !Q.hidden(S.v, m.cam ? [p[0] + (Math.sign(-p[0])) * .3, p[1] - .6 * Math.sign(p[1]), p[2]] : p)); m.b.style.display = show ? "flex" : "none"; if (show) { m.b.style.transform = `translate(${x}px, ${y}px)`; if (m.id) m.b.classList.toggle("red", game.shut(m.id)); } } }
  let cardAt = null;
  function placeCard(dt) {
    const s = S.sel && seenNow.find((x) => x.id === S.sel), aim = $("aim"); if (S.sel && !s) { S.lost = (S.lost || 0) + dt; if (S.lost > 1.2) choose(null); } else S.lost = 0; aim.style.display = s ? "block" : "none"; if (!s) return;
    aim.style.transform = `translate(${s.x}px, ${s.y}px) scale(${Math.max(.55, Math.min(1.6, focal() / s.z / 60))})`; if (W <= 700) return;
    const wide = 120 * k + $("lines").offsetWidth, high = 260 * k, f = focal() / s.z; let x = s.x + Math.max(40 * k, .5 * f), y = s.y + 20 * k; if (x + wide > W * .93) x = Math.max(W * .02, s.x - wide - Math.max(40 * k, .5 * f)); y = Math.min(H * .86 - high, Math.max(H * .11 + $("task").offsetHeight + 10, y)); 
    if (!cardAt || cardAt.id !== s.id) cardAt = { x, y, id: s.id }; else { const e = 1 - Math.exp(-dt * 9); cardAt.x += (x - cardAt.x) * e; cardAt.y += (y - cardAt.y) * e; } $("card").style.transform = `translate(${cardAt.x.toFixed(1)}px, ${cardAt.y.toFixed(1)}px)`;
  }

  /* ---- pointer and keys ---- */
  const held = new Set(), cv = $("view"), touches = new Map(); let pinch = 0;
  const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
  cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); const [x, y] = local(e); touches.set(e.pointerId, [x, y]); S.drag = { x, y, moved: 0 }; stage.focus({ preventScroll: true }); });
  cv.addEventListener("pointermove", (e) => {
    const [x, y] = local(e); if (S.mode !== "look") return;
    if (touches.has(e.pointerId)) { touches.set(e.pointerId, [x, y]); if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; S.drag.moved = 99; return; } }
    if (S.drag) { const dx = x - S.drag.x, dy = y - S.drag.y; S.drag.moved += Math.abs(dx) + Math.abs(dy); if (S.drag.moved > 6) { S.follow = false; pan(-dx / focal(), dy / focal()); } S.drag.x = x; S.drag.y = y; return; }
    if (e.pointerType === "mouse") { S.keys = false; const id = nearest(x, y); if (id) choose(id); }
  });
  const up = (e) => { const [x, y] = local(e); touches.delete(e.pointerId); pinch = 0; const tap = S.drag && S.drag.moved <= 6; S.drag = null; if (tap && e.type === "pointerup" && S.mode === "look") { const id = nearest(x, y); if (id) choose(id); } };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("wheel", (e) => { e.preventDefault(); if (S.mode === "look") zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  function zoom(f) { S.v.fov = Math.max(.16, Math.min(1.2, S.v.fov * f)); }
  function pan(dx, dy) { const c = Q.start(S.cam), wide = S.cam ? 1.25 : 1.7; S.v.yaw = c.yaw + Math.max(-wide, Math.min(wide, Q.near(S.v.yaw + dx - c.yaw))); S.v.pitch = Math.max(-1.1, Math.min(.5, S.v.pitch + dy)); }
  function step(d) { if (S.mode !== "look") return; const list = [...seenNow].sort((a, b) => a.x - b.x); if (!list.length) return; const i = list.findIndex((s) => s.id === S.sel); choose(list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length].id, true); }
  function leave() { if (!$("map").hidden) return closeMap(); if (S.mode === "net") return jump(S.home, {}); if (S.mode === "look" && S.cam) jump(0); }
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const key = e.key.length === 1 ? e.key.toLowerCase() : e.key, el = document.activeElement, button = el?.matches?.("button, a, .pin"), bar = el?.closest?.(".site-bar"); if (bar) return; let used = true;
    if (key === "Escape") leave(); else if (S.mode === "film") { if (key === "Enter" || key === " ") { if (!button) endFilm(); else used = false; } else used = false; }
    else if (!$("map").hidden) { if (key === "m") closeMap(); else if (/^[0-6]$/.test(key)) { closeMap(); jump(+key); } else if (key === "Tab") trap(e, $("map"), "button, .pin"); else used = false; if (key === "Tab") return; }
    else if (S.mode === "end") { if (key === "Tab") return trap(e, $("end"), "button"); used = false; }
    else if (S.mode === "net") { const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key]; if (d) moveNode(...d); else if (key === "?" || key === "/") help(); else used = false; }
    else if (key === "ArrowRight") step(1); else if (key === "ArrowLeft") step(-1); else if (key === "Enter" && !button) { const c = S.sel && content(S.sel).acts[0]; if (c) deed(c[0]); }
    else if (key === "h" && S.sel && !isThing(S.sel)) deed("ask"); else if (key === "m") openMap(); else if (key === "?" || key === "/") help(); else if (key === "c") jump(S.cam % 6 + 1); else if (key === "p") pause(); else if (/^[0-6]$/.test(key)) jump(+key);
    else if ("wasd".includes(key) || key === "ArrowUp" || key === "ArrowDown" || key === "+" || key === "=" || key === "-") held.add(key); else used = false;
    if (used) e.preventDefault();
  });
  document.addEventListener("keyup", (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener("blur", () => held.clear());
  function trap(e, box, what) { const l = [...box.querySelectorAll(what)].filter((x) => x.checkVisibility()), a = document.activeElement; if (e.shiftKey ? a === l[0] : a === l.at(-1)) { e.preventDefault(); (e.shiftKey ? l.at(-1) : l[0]).focus(); } }
  const pause = () => { S.paused = !S.paused; $("pause").setAttribute("aria-pressed", S.paused); };
  $("pause").addEventListener("click", pause); $("hint").addEventListener("click", help); $("nethelp").addEventListener("click", help); $("closer").addEventListener("click", () => zoom(.8)); $("wider").addEventListener("click", () => zoom(1.25)); $("cameras").addEventListener("click", () => jump(S.cam % 6 + 1)); $("exit").addEventListener("click", leave); $("tomap").addEventListener("click", () => openMap()); $("unmap").addEventListener("click", closeMap); $("hang").addEventListener("click", hangUp); $("skip").addEventListener("click", endFilm);

  /* ---- each frame ---- */
  function size() { const r = stage.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); k = W <= 700 ? Math.min(.8, W / 480) : Math.max(.74, Math.min(1.25, Math.min(H / 1080, W / 1500))); document.documentElement.style.setProperty("--k", k); view?.resize(W, H); if (S.mode === "net") { S.v = Q.netView(W, H); placeNodes(); } if (S.shown) paintCard("keep"); }
  const me = { id: "you", age: 40, v: 0, look: { s: 1, h: "#2a2420", style: "short", coat: "#5a6a3a", legs: "#23272c", hood: 1, long: 1 } };
  function tick(dt) {
    S.clock += dt; if (!S.paused && S.mode !== "end") game.G.t += dt; const v = S.v; if (sayEnd && S.clock > sayEnd) { $("say").textContent = ""; sayEnd = 0; }
    if (S.mode === "look" && $("map").hidden) {
      const s = 1.1 * dt * Math.min(1, v.fov), dx = (held.has("d") ? s : 0) - (held.has("a") ? s : 0), dy = (held.has("w") || held.has("ArrowUp") ? s : 0) - (held.has("s") || held.has("ArrowDown") ? s : 0); if (dx || dy) { S.follow = false; pan(dx, dy); } if (held.has("+") || held.has("=")) zoom(Math.exp(-dt)); if (held.has("-")) zoom(Math.exp(dt));
      seenNow = spots(); const t = S.sel && seenNow.find((q) => q.id === S.sel); if (t && !S.drag && (S.follow || S.keys)) { const to = Q.towards(v, isThing(S.sel) ? Q.THINGS[S.sel] : head(game.byId[S.sel], game.where(game.byId[S.sel]))), a = Q.near(to.yaw - v.yaw), b = to.pitch - v.pitch, lx = S.follow ? 0 : v.fov * W / H * .24, ly = S.follow ? 0 : v.fov * .2, over = (q, l) => Math.sign(q) * Math.max(0, Math.abs(q) - l), e = calm() ? 1 : 1 - Math.exp(-dt * 4); pan(over(a, lx) * e, over(b, ly) * e); }
    }
    let cloud = 0, fly = 0, net = null, city = null;
    if (S.jump) { const j = S.jump; j.t += dt; const u = j.len ? Math.min(1, j.t / j.len) : 1, e = Q.smooth(u), m = Q.mix; Object.assign(v, { x: m(j.from.x, j.to.x, e), y: m(j.from.y, j.to.y, e), z: m(j.from.z, j.to.z, e) + Math.sin(e * Math.PI) * 1.4, yaw: j.from.yaw + Q.near(j.to.yaw - j.from.yaw) * e, pitch: m(j.from.pitch, j.to.pitch, e), fov: m(j.from.fov, j.to.fov, e) }); cloud = Math.min(1, j.was ? 1 : u / .14, j.net ? 1 : (1 - u) / .12); fly = Math.sin(u * Math.PI); if (u >= 1) landed(); }
    if (S.mode === "net" || S.jump?.net) { cloud = S.mode === "net" ? 1 : cloud; net = { wires: wires() }; if (S.won && S.clock - S.wonAt > (calm() ? .3 : 1)) openEast(); }
    if (S.mode === "film") { film(dt); if (S.film && S.film.t < TOWN) city = S.film.t / TOWN; else if (S.film) { cloud = .8; } }
    call(dt); meeting(dt); waiting(dt); music(dt); decode();
    if (S.mode === "look") { placeCard(dt); placeMarks(); } if (S.cam === 0) $("mini").style.setProperty("--turn", v.yaw);
    if (view && !document.hidden && !S.blind) {
      const t = calm() ? Math.floor(game.G.t / 2) * 2 : game.G.t, b = S.blink != null ? S.clock - S.blink : 99, lamps = Q.LAMPS.map((_, i) => i === 8 && b < 3.2 && !calm() ? (Math.floor(b * 2.5) % 2 ? .12 : 2) : i === 8 && game.G.trips.edda ? 1.6 : 1);
      const people = [...T.people, ...T.children].map((p) => ({ p, q: game.where(p), hold: p.open?.length > 0 || (p.id === "wray" && game.there("wray")) }));
      if (S.cam === 0 && W > 700 && (S.mode === "look" || S.jump || S.mode === "end")) { const s = Q.VIEWS[0], yaw = s.yaw * Q.RAD; people.push({ p: me, q: { x: s.x + Math.sin(yaw) * 2.35 - Math.cos(yaw) * .98, y: s.y + Math.cos(yaw) * 2.35 + Math.sin(yaw) * .98, yaw: v.yaw * .5 + yaw * .5, go: 0 } }); }
      water += ((game.things.fountain ? 1 : 0) - water) * Math.min(1, dt * 2); view.draw({ view: v, t, lamps, people, tram: Q.tram(game.G.t), letters: game.things.letters ? 5 : 3, sign: T.signs[game.things.sign], water: calm() ? game.things.fountain : water, cloud, fly, net, city, calm: calm() });
    }
  }
  let last = 0, water = 1;
  function loop(now) { const ms = Math.min(100, now - last || 16); last = now; if (!S.frozen) { tick(ms / 1000); view?.pace(ms); } requestAnimationFrame(loop); }
  addEventListener("resize", size); new ResizeObserver(size).observe(stage);
  dress(); size(); refreshTask(); seenNow = spots(); aimFirst(); stage.focus({ preventScroll: true });
  document.fonts?.load("12px 'Lamplighter Mono'").catch(() => {}); requestAnimationFrame(loop);

  /* For tests and captures; not part of the screen. */
  window.LAMPLIGHTER = { S, get game() { return game; }, get seen() { return seenNow; }, tick, jump, choose, deed, goTo, openMap, endFilm, finish, openEast, enterNet, turnNode, get view() { return view; }, run(s, dt = 1 / 30) { S.blind = true; for (let t = 0; t < s; t += dt) tick(dt); S.blind = false; } };
})();
