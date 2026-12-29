"use strict";
/* Hands, views, clock and sound. The rules are in works.js, the lake in lake.js, the words in words.js, the picture in panel.js. */
(() => {
  const $ = (id) => document.getElementById(id), P = PANEL, W = WORKS, reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ORDER = ["cell", "scope", "oil", "spark", "left", "right", "stride", "look", "knock", "vent", "up", "down", "hook", "lever0", "lever1", "lever2", "lever3", "light", "menuup", "menuok", "menudown", "pageleft", "pageright", "mug"];
  const VIEWS = { panel: P.FRAME, scope: [428, 172, 760, 484], glass: [886, 166, 580, 336] };
  let G = W.fresh();
  const V = { view: "panel", log: [], status: 0, menu: { page: "", row: 0 }, hand: {}, time: 9, touched: 0, calm: reduced.matches, tremble: false, frozen: false, narrow: false, grain: 1.5, flat: false };

  /* ---- where things are ---- */
  const canvas = $("panel"), ctx = canvas.getContext("2d"), fixed = document.createElement("canvas"), hands = {}; let q = 1, box = { w: 1, h: 1 }, cam = { s: 1, x: 0, y: 0 }, dirty = true, painted = "", frames = 0, quick = 0;
  const known = (id) => G.labels.has(id === "left" || id === "right" ? "wheel" : id === "up" || id === "down" ? "listen" : id);
  const spot = (name) => { if (!V.narrow || name === "wall") return cam; const [[x, y], [u, v, k]] = P.PARTS[name], s = cam.s * k; return { s, x: u * cam.s - x * s, y: v * cam.s - y * s }; };
  const place = () => {
    const width = document.documentElement.clientWidth, bar = document.querySelector(".site-bar").offsetHeight, room = Math.max(560, innerHeight) - bar, lean = V.view !== "panel", F = VIEWS[V.view]; V.narrow = width <= 700;
    const full = Math.min(width / P.FRAME[2], room / P.FRAME[3]), below = V.narrow || full < .82; document.body.classList.toggle("below", below); document.body.classList.toggle("lean", lean && !V.narrow);
    if (V.narrow) { box = { w: width, h: P.TALL * width / 300 }; cam = { s: width / 300, x: 0, y: 0 }; }
    else { box = { w: width, h: below ? Math.round(width * P.FRAME[3] / P.FRAME[2]) : room }; const h = lean && !below ? box.h - 78 : box.h, s = Math.min(box.w / F[2], h / F[3]); cam = { s, x: (box.w - F[2] * s) / 2 - F[0] * s, y: (h - F[3] * s) / 2 - F[1] * s }; }
    $("stage").style.height = below ? `${box.h}px` : "";
    for (const [id, x, w] of [["card", 124, 284], ["said", 1186, 284]]) Object.assign($(id).style, { left: `${cam.x + x * cam.s}px`, width: `${w * cam.s}px` });
    $("said").style.top = `${cam.y + 622 * cam.s}px`; $("card").style.setProperty("--k", Math.max(.92, Math.min(1.25, below ? 1 : cam.s))); if (!below && !lean) $("card").style.top = `${Math.min(cam.y + 492 * cam.s, box.h - $("card").offsetHeight - 10)}px`;
    for (const id of ORDER) { const [part, x, y, w, h] = P.HITS[id], m = spot(part), least = V.narrow ? 40 : 24, W0 = Math.max(least, w * m.s), H0 = Math.max(least, h * m.s); Object.assign(hands[id].style, { left: `${m.x + (x + w / 2) * m.s - W0 / 2}px`, top: `${m.y + (y + h / 2) * m.s - H0 / 2}px`, width: `${W0}px`, height: `${H0}px` }); }
    dirty = true; painted = "";
  };

  /* ---- pictures ---- */
  const paint = () => {
    const t0 = performance.now(), k = Math.min(2, devicePixelRatio || 1) * q, w = Math.round(box.w * k), h = Math.round(box.h * k); dirty = false; frames++;
    const at = (c, name) => { const m = spot(name); c.setTransform(m.s * k, 0, 0, m.s * k, m.x * k, m.y * k); }; V.grain = cam.s * k * (V.narrow ? 1.08 : 1);
    const sig = [P.mood(G), G.light, w, h, V.view, V.narrow].join(); if (canvas.width !== w || canvas.height !== h) { canvas.width = fixed.width = w; canvas.height = fixed.height = h; painted = ""; }
    if (sig !== painted) { const c = fixed.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#08080f"; c.fillRect(0, 0, w, h); P.still(c, G, V.narrow, at); painted = sig; }
    const t1 = performance.now(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fixed, 0, 0); P.live(ctx, G, V, V.narrow, at);
    /* only what is drawn every time counts: too slow, fewer points at once; quick for a while, more again */
    const live = performance.now() - t1; if (live > 400 && q > .4) { q = Math.max(.4, q * .6); quick = 0; dirty = true; } else if (q < 1 && live < 60 && ++quick > 25) { q = Math.min(1, q / .6); quick = 0; dirty = true; } return performance.now() - t0;
  };

  /* ---- clock: when nothing moves, nothing is drawn ---- */
  let last = 0, rest = 0, asked = false;
  const typing = () => { const l = V.log[V.log.length - 1]; return Boolean(l) && G.t < l.t + .2; };
  const busy = () => W.active(G) === 2 || typing() || V.time - V.touched < .6, moving = () => busy() || V.tremble || W.active(G) > 0;
  const tick = (dt) => { V.time += dt; W.step(G, dt); V.tremble = G.engine && !V.calm && V.time - V.touched < 20; hear(); };
  const wake = () => { if (!asked && !V.frozen) { asked = true; requestAnimationFrame(loop); } };
  const loop = (now) => {
    asked = false; if (V.frozen) return; const gap = busy() ? 30 : V.tremble ? 120 : 400, idle = !moving(); if (!dirty && idle) { last = 0; return; }
    if (!document.hidden && (now >= rest && (dirty || now - last >= gap))) { let dt = last ? Math.min(1, (now - last) / 1000) : .016; last = now; if (!idle) while (dt > 0) { tick(Math.min(dt, .1)); dt -= .1; } const took = paint(); rest = took > 40 ? performance.now() + took * .7 : 0; }
    wake();
  };

  /* ---- words ---- */
  const set = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
  const write = ([text, kind], wait) => { for (const l of TYPE.fold(text, P.MAX)) { const prev = V.log[V.log.length - 1]; V.log.push({ text: l, kind, t: Math.max(G.t + (V.calm ? 0 : wait), prev ? prev.t + .16 : 0) }); } V.log.splice(0, V.log.length - 40); };
  const hear = () => { while (G.news.length) { const e = G.news.shift(), { say, log = [] } = WORDS.said(G, e); if (say) set("say", say); for (const l of log) write(l, e.what === "cell.on" ? 1.5 : 0); noise(e.what); if (e.what === "end") finish(); if (e.what === "cell.off" || e.what === "dark") V.menu = { page: "", row: 0 }; } refresh(); };
  const name = (id) => { const [look, use] = WORDS.LOOKS[id], k = WORDS.KEYS[id], free = !(id in P.HITS) || /^(menu|page|mug|lever)/.test(id); return known(id) && !free ? `${WORDS.Cap(use)}: ${look.toLowerCase()}${k ? `, key ${k}` : ""}` : look; };
  const refresh = () => {
    for (const id of ORDER) { const b = hands[id], label = name(id); if (b.getAttribute("aria-label") !== label) b.setAttribute("aria-label", label); const on = { cell: G.cell, scope: G.scope, spark: G.engine, light: G.light, hook: Boolean(G.hook) }[id]; if (on !== undefined) b.setAttribute("aria-pressed", String(on)); }
    for (let i = 0; i < 4; i++) { const b = hands["lever" + i]; b.setAttribute("aria-valuenow", G.levers[i]); b.setAttribute("aria-valuetext", ["low", "middle", "high"][G.levers[i]]); b.setAttribute("aria-disabled", String(!G.hook)); }
    set("count", G.labels.size ? `Labels written: ${G.labels.size} of ${W.LABELS.length}` : "No labels yet");
  };
  const finish = () => { set("title", "The ferry is through"); const p = G.paces; $("note").replaceChildren(...[`Three lamps, ${p} paces, ${G.labels.size} labels. Forty-one people slept all the way and never knew.`, "I heard the bell from the pier. Now she has a manual. Come back tomorrow.", "Orla"].map((t) => Object.assign(document.createElement("p"), { textContent: t }))); $("again").hidden = false; };
  const begin = () => { set("title", G.labels.size ? "Another night" : "There is no manual"); $("note").replaceChildren(...(G.labels.size ? [`Mud again. Three other lamps this time: ${G.lamps.map((l) => l.name).join(", ")}.`, "Your labels are still on the panel. I left them there.", "Orla"] : WORDS.NOTE).map((t) => Object.assign(document.createElement("p"), { textContent: t }))); $("again").hidden = true; set("thing", ""); set("say", G.labels.size ? "It is dark again, and you know where the switch is." : "It is dark in here, and nothing has a label. Touch something."); };
  const read = () => {
    if (!W.sees(G)) return set("say", "The round glass is dark. There is nothing to read."); const free = (d) => { let n = 0, at = G.at; while (n < 3 && LAKE.open(...(at = LAKE.beside(...at, d)))) n++; return n; }, sides = ["ahead", "ahead right", "behind right", "behind", "behind left", "ahead left"], way = sides.map((s, i) => [s, free((G.way + i) % 6)]).filter(([, n]) => n).map(([s, n]) => `${s} ${WORDS.paces(n).replace("three", "three or more")}`);
    const l = G.lamps[G.pick], to = LAKE.toward(G.at, l.at); set("say", `You face ${LAKE.WIND[G.way]}. Free: ${way.join(", ")}. The ${l.name} lamp is ${to.far < .5 ? "right here" : `${WORDS.far(to.far)} ${WORDS.side(G, to.angle)}`}.`);
  };
  const hint = () => { const a = W.advice(G); set("thing", "A thought"); set("say", WORDS.hint(G, a)); mark(a.id); if (a.id && V.narrow && hands[a.id]) hands[a.id].scrollIntoView({ block: "center" }); if (a.id && hands[a.id] && hands[a.id].classList.contains("away")) show("panel"); };
  const mark = (id) => { for (const k of ORDER) hands[k].classList.toggle("hint", k === id); };

  /* ---- hands ---- */
  const touch = (id) => {
    V.touched = V.time; V.hand[id] = V.time; mark(null); set("thing", name(id)); const page = (d) => { V.status = (V.status + d + 3) % 3; set("say", W.live(G) ? "The left glass turns a page." : "Nothing. The left glass is dark."); noise("click"); };
    if (id === "pageleft") page(-1); else if (id === "pageright") page(1); else if (id.startsWith("menu")) choose(id); else if (id.startsWith("lever")) { const i = +id[5]; W.lever(G, i, (G.levers[i] + 1) % 3); } else W.touch(G, id);
    hear(); set("thing", name(id)); dirty = true; wake();
  };
  const choose = (id) => {
    noise("click"); if (!W.live(G)) return set("say", "Nothing. The right glass is dark."); if (G.hot) return id === "menuok" ? void W.touch(G, "vent") : undefined; const M = WORDS.MENU.items, m = V.menu;
    if (m.page) { if (id === "menuok") m.page = ""; } else if (id === "menuok") m.page = M[m.row][1]; else m.row = (m.row + (id === "menuup" ? -1 : 1) + M.length) % M.length;
    set("say", m.page ? WORDS.PAGE[m.page](G)[1].filter(Boolean).join(" ") : `The right glass: ${M[m.row][0]}.`);
  };
  const lever = (i, h) => { V.touched = V.time; mark(null); W.lever(G, i, h); hear(); set("thing", name("lever" + i)); dirty = true; wake(); };
  for (const id of ORDER) {
    const b = hands[id] = document.createElement("button"); b.type = "button"; b.id = "do-" + id; $("hands").append(b); b.addEventListener("focus", () => { set("thing", name(id)); if (b.classList.contains("away")) show("panel"); }); b.addEventListener("pointerenter", () => set("thing", name(id)));
    if (!id.startsWith("lever")) { b.addEventListener("click", () => touch(id)); continue; }
    const i = +id[5]; b.setAttribute("role", "slider"); b.setAttribute("aria-orientation", "vertical"); b.setAttribute("aria-valuemin", 0); b.setAttribute("aria-valuemax", 2); let held = false; const pull = (e) => { const r = b.getBoundingClientRect(); lever(i, 2 - Math.max(0, Math.min(2, Math.floor((e.clientY - r.top) / r.height * 3)))); };
    b.addEventListener("pointerdown", (e) => { held = true; b.setPointerCapture(e.pointerId); if (G.hook) pull(e); else touch(id); }); b.addEventListener("pointermove", (e) => { if (held && G.hook) pull(e); }); for (const n of ["pointerup", "pointercancel"]) b.addEventListener(n, () => { held = false; });
  }
  canvas.addEventListener("click", () => { set("thing", "Painted metal"); set("say", "That part does not move. Not for thirty years."); });

  /* ---- views ---- */
  const show = (v) => {
    if (!(v in VIEWS)) return; V.view = v; for (const k in VIEWS) $("tab-" + k).setAttribute("aria-selected", String(k === v)); const had = document.activeElement; place();
    if (V.narrow) { const top = { panel: "over", scope: "sonar", glass: "mon" }[v]; V.view = "panel"; place(); scrollTo(0, scrollY + $("stage").getBoundingClientRect().top + P.PARTS[top][1][1] * cam.s - 8); }
    for (const id of ORDER) { const r = hands[id].style, x = parseFloat(r.left) + parseFloat(r.width) / 2, y = parseFloat(r.top) + parseFloat(r.height) / 2; hands[id].classList.toggle("away", !V.narrow && V.view !== "panel" && (x < 0 || y < 0 || x > box.w || y > box.h - 60)); }
    if ((had && had.closest("#card") && document.body.classList.contains("lean")) || (had && had.classList.contains("away"))) hands[v === "glass" ? "menuok" : "look"].focus(); wake();
  };
  const again = () => { G = W.fresh(G.night + 1, G.labels); Object.assign(V, { log: [], menu: { page: "", row: 0 }, status: 0, hand: {} }); hands.cell.focus(); begin(); refresh(); dirty = true; wake(); };
  const calm = (on) => { V.calm = on; $("still").setAttribute("aria-pressed", String(on)); dirty = true; wake(); };

  /* ---- keys ---- */
  const KEY = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "stride", ArrowDown: "vent", l: "look", k: "knock" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const f = { F1: "panel", F2: "scope", F3: "glass" }[e.key]; if (f) { e.preventDefault(); return show(f); }
    const t = e.target, i = t.id && t.id.startsWith("do-lever") ? +t.id[8] : -1, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (i >= 0 && G.hook) { const d = { ArrowUp: 1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[k], to = { Home: 0, End: 2 }[k]; if (d || to !== undefined) { e.preventDefault(); return lever(i, d ? Math.max(0, Math.min(2, G.levers[i] + d)) : to); } if (k === "ArrowLeft" || k === "ArrowRight") { e.preventDefault(); return hands["lever" + Math.max(0, Math.min(3, i + (k === "ArrowLeft" ? -1 : 1)))].focus(); } }
    if (i >= 0 && (k === "Enter" || k === " ")) { e.preventDefault(); return touch("lever" + i); }
    if (k === "h") { e.preventDefault(); return hint(); } if (k === "r") { e.preventDefault(); set("thing", "The round glass"); return read(); } if (k === "Escape" && V.view !== "panel") return show("panel");
    if (KEY[k]) { e.preventDefault(); touch(KEY[k]); }
  });
  $("hint").addEventListener("click", hint); $("read").addEventListener("click", () => { set("thing", "The round glass"); read(); }); $("again").addEventListener("click", again); for (const v in VIEWS) $("tab-" + v).addEventListener("click", () => show(v)); $("still").addEventListener("click", () => calm(!V.calm)); reduced.addEventListener("change", (e) => calm(e.matches)); addEventListener("resize", () => { place(); if (V.view !== "panel") show(V.view); wake(); }); document.addEventListener("visibilitychange", () => { last = 0; wake(); });

  /* ---- sound: made here, off until asked for ---- */
  let audio = null, beat = 0;
  const tone = (f, n, { type = "sine", to = f, gain = .12, at = 0 } = {}) => { const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + n); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + n + .02); };
  const hiss = (n, gain, freq) => { const b = audio.createBuffer(1, audio.sampleRate * n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; g.gain.value = gain; s.connect(f).connect(g).connect(audio.destination); s.start(); };
  const SOUND = { click: () => tone(900, .03, { type: "square", gain: .04 }), "cell.on": () => { tone(90, .25, { to: 40, gain: .3 }); tone(220, 1.4, { to: 440, gain: .03, at: .3 }); }, "cell.off": () => tone(300, .7, { to: 40, gain: .1 }), "oil.pour": () => hiss(.8, .2, 420), "spark.on": () => { tone(60, .4, { to: 34, gain: .4 }); hiss(.4, .2, 300); }, "spark.cough": () => hiss(.25, .2, 260), step: () => { tone(70, .22, { to: 38, gain: .35 }); hiss(.3, .1, 900); }, turn: () => tone(140, .25, { type: "triangle", to: 180, gain: .08 }), vent: () => hiss(1.4, .4, 2400), look: () => tone(1320, .5, { to: 1240, gain: .06 }), knock: () => { tone(420, .5, { gain: .16 }); tone(415, .9, { gain: .05, at: .4 }); }, lever: () => tone(520 + 90 * G.levers.reduce((a, b) => a + b, 0), .3, { type: "triangle", gain: .06 }), lit: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 1.6, { gain: .07, at: i * .12 })), hot: () => { tone(330, .25, { type: "square", gain: .05 }); tone(330, .25, { type: "square", gain: .05, at: .4 }); }, eel: () => tone(110, 1.6, { to: 190, gain: .12 }), ferry: () => { tone(98, 3, { type: "triangle", gain: .16 }); tone(147, 3, { type: "triangle", gain: .1 }); }, end: () => { tone(880, 1.4, { gain: .1 }); tone(880, 1.8, { gain: .1, at: .7 }); } };
  Object.assign(SOUND, { arrive: SOUND.step, breath: SOUND.step, "arrive.lit": SOUND.step, "stride.rock": SOUND["spark.cough"], hook: SOUND.knock, "scope.on": SOUND.look, listen: SOUND.look });
  const noise = (what) => { if (audio && what !== "label") (SOUND[what] || SOUND.click)(); };
  $("sound").addEventListener("click", () => { const on = $("sound").getAttribute("aria-pressed") !== "true"; $("sound").setAttribute("aria-pressed", String(on)); clearInterval(beat); if (on) { audio = new AudioContext(); beat = setInterval(() => { if (G.engine && !document.hidden) { tone(48, .16, { to: 36, gain: .12 }); tone(62, .1, { to: 40, gain: .06, at: .24 }); } }, 900); } else { audio.close(); audio = null; } });

  begin(); refresh(); calm(V.calm); place(); new ResizeObserver(() => { if (document.documentElement.clientWidth !== box.w) { place(); wake(); } }).observe(document.body); $("stage").focus({ preventScroll: true }); wake();
  /* for the test and the captures, not part of the machine */
  window.MUDLARK = { get G() { return G; }, V, P, show, touch, lever, hint, read, calm, place, paint, get frames() { return frames; }, get cam() { return cam; }, get scale() { return q; }, camera(r) { VIEWS.panel = r; place(); paint(); }, night(n, labels) { G = W.fresh(n, labels); V.log = []; begin(); refresh(); paint(); }, freeze(on = true) { V.frozen = on; if (!on) { last = 0; dirty = true; wake(); } }, skip(s) { for (; s > .0001; s -= .05) tick(Math.min(.05, s)); paint(); } };
})();
