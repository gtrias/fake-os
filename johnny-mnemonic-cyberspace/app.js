"use strict";
/* Input, words, sound and the clock. The rules are in rules.js, the city in city.js, the rooms and gloves in rooms.js. */
(() => {
  const $ = (id) => document.getElementById(id), R = window.RULES, A = window.ROOMS, C = window.CITY, S = window.SHAPES;
  const glass = $("glass"), ctx = glass.getContext("2d"), stage = $("stage"), deck = [...$("deck").children], tabs = [...document.querySelectorAll("[data-to]")], boxed = $("box"), led = boxed.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), finger = window.matchMedia("(pointer: coarse)").matches;
  let calm = still.matches, box = { w: 996, h: 550, u: 1, ratio: 1 }, last = 0, frozen = false, ready = false, art, hand = null, byKeys = true, drag = null, scale = 1, slow = 0, words = "", lit = -1, spare = {};
  const G = () => R.G;
  still.addEventListener?.("change", (e) => { calm = e.matches; });

  /* ---- sound: our own synthesis, off until asked for */
  const sound = (() => {
    let ac, out, wind, windGain; const on = () => ac && ac.state !== "closed" && api.on;
    const tone = (f, to, d, k = 0.12, kind = "sine", late = 0) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + late; o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(k, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); };
    const hiss = (d, f, k = 0.2, to = f) => { const b = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; b.buffer = api.noise; b.loop = true; q.type = "bandpass"; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(to, t + d); q.Q.value = 0.8; g.gain.setValueAtTime(k, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); b.connect(q).connect(g).connect(out); b.start(t); b.stop(t + d); };
    const play = { launch: () => hiss(0.8, 200, 0.3, 1800), stop: () => hiss(0.3, 1500, 0.2, 200), flick: () => { hiss(0.12, 900, 0.2); tone(420, 640, 0.1, 0.05); }, grab: () => tone(180, 120, 0.12, 0.12), open: () => hiss(0.5, 400, 0.25, 2400), key: () => tone(880, 860, 0.09, 0.08, "triangle"), tick: () => tone(1200, 1100, 0.03, 0.03, "square"), touch: () => tone(520, 700, 0.08, 0.08, "triangle"), found: () => { tone(660, 660, 0.1, 0.08, "triangle"); tone(990, 990, 0.18, 0.08, "triangle", 0.11); }, deny: () => tone(180, 130, 0.3, 0.12, "square"), shock: () => { hiss(0.8, 3200, 0.5, 900); tone(70, 50, 0.7, 0.2, "sawtooth"); }, seat: () => { tone(140, 70, 0.25, 0.3); hiss(0.1, 600, 0.2); }, sweep: () => hiss(0.4, 700, 0.35, 2600), shutter: () => { hiss(0.05, 4000, 0.4); tone(300, 200, 0.1, 0.1); }, paper: () => { for (let i = 0; i < 9; i++) tone(1300 + (i * 271) % 700, 1200, 0.1, 0.04, "square", i * 0.13); } };
    const api = {
      on: false, noise: null,
      toggle() { if (!ac) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return false; ac = new K(); out = ac.createGain(); out.gain.value = 0.7; out.connect(ac.destination); api.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = api.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; wind = ac.createBufferSource(); wind.buffer = api.noise; wind.loop = true; const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; windGain = ac.createGain(); windGain.gain.value = 0; wind.connect(f).connect(windGain).connect(out); wind.start(); } api.on = !api.on; if (api.on) ac.resume(); else ac.suspend(); return api.on; },
      play(name) { if (on() && play[name]) play[name](); }, bed(v) { if (on()) windGain.gain.setTargetAtTime(v, ac.currentTime, 0.1); },
    }; return api;
  })();

  /* ---- size and drawing */
  function size() {
    const r = stage.getBoundingClientRect(), ratio = Math.min(2, window.devicePixelRatio || 1); if (r.width < 2 || r.height < 2) return; const u = r.height / 550, W = r.width / u; box = { w: r.width, h: r.height, u, ratio, W };
    glass.width = Math.round(r.width * ratio); glass.height = Math.round(r.height * ratio); glass.unit = u * ratio; const narrow = W < 720; A.resize(W, narrow); if (ready) C.resize(r.width * Math.min(1.5, ratio) * scale, r.height * Math.min(1.5, ratio) * scale, { W, narrow }); if (frozen) show();
  }
  const keyed = (g) => { const h = A.keyHand(g); return h && { ...h, keys: true }; };
  const CITY = new Set(["fly", "cross", "road", "net"]);
  function show() {
    const g = G(), k = box.u * box.ratio, gl = CITY.has(g.stage) || g.stage === "lift"; $("city").style.visibility = gl ? "visible" : "hidden";
    if (ready && CITY.has(g.stage)) { const p = g.stage === "cross" ? A.panel(g) : null; if (p) C.repaint(p); const world = g.stage === "cross" && g.globe > 0 ? A.globeAt(g) : null; C.render(g, { calm, dim: g.stage === "fly" || g.stage === "road" ? Math.min(1, 0.15 + g.t * 2) : 1, globe: world }); }
    if (ready && g.stage === "lift") C.tunnel(calm ? 0 : g.t * 5.2, calm ? 0 : g.t, calm ? 0 : Math.sin(g.t * 0.5) * 0.12);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, glass.width, glass.height); ctx.setTransform(k, 0, 0, k, 0, 0); A.draw(ctx, g, { hand: byKeys ? keyed(g) : hand, drag: drag && drag.page ? { dx: drag.dx, dy: drag.dy } : null, calm });
    const count = g.stage === "lift"; if (boxed.hidden === count) boxed.hidden = !count; if (count) { led.fillStyle = "#0a0a0b"; led.fillRect(0, 0, 300, 84); A.led(led, 56, 16, 52, A.figure(g)); }
  }

  /* ---- words: the line, the log, the buttons, the tabs */
  const FINGER = [[/ ?[^.:]*Keys:.*$/, ""], [/, or press Enter/g, ""], [/,? or Enter/g, ""], [/, or use the arrows and Enter/g, ""], [/, or press ← →,/g, ","], [/ or the number keys/g, ""], [/ \(← or →\)/g, ""], [/ or press Enter/g, ""], [/Enter takes you back to the start\. /, "The button takes you back to the start. "]];
  function speak() {
    let now = R.goal(); if (finger) for (const [a, b] of FINGER) now = now.replace(a, b); if (now !== words) { words = now; $("status").textContent = now; }
    const g = G(); if (g.said && g.said.t !== lit) { lit = g.said.t; $("live").textContent = g.said.text; }
    R.actions().concat(Array(5).fill(null)).slice(0, 5).forEach((a, i) => { const b = deck[i], key = a ? a.join("|") : ""; if (b.now === key) return; b.now = key; b.hidden = !a; b.textContent = ""; if (!a) { if (document.activeElement === b || !document.activeElement || document.activeElement === document.body) glass.focus({ preventScroll: true }); return; } b.append(a[0] + " "); const k = document.createElement("kbd"); k.textContent = a[1]; b.append(k); b.does = a[2]; });
    const group = { fly: "fly", cross: "fly", map: "map", lock: "lock", plan: "lock", desk: "lock", ledger: "lock", address: "lock", road: "road", net: "road", shop: "road", machine: "road", times: "road", page: "road", device: "device", lift: "device", home: "device" }[g.stage]; for (const t of tabs) { const v = String(t.dataset.to === group); if (t.getAttribute("aria-selected") !== v) t.setAttribute("aria-selected", v); }
  }
  const DOES = { act: () => R.act(), left: () => R.side(-1), right: () => R.side(1), up: () => R.side(0, -1), down: () => R.side(0, 1), clear: () => R.digit("clear"), turn: () => R.turnBlock(1), next: () => R.nextBlock() };
  function act(name) { byKeys = true; DOES[name]?.(); if (frozen) show(); }

  /* ---- keys. The picture has the focus when the page opens, so the first Enter and the first Tab stay in the net. */
  const ARROW = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return; const at = e.target, k = e.key; if (at?.closest?.(".site-bar, summary")) { if (k !== "m" && k !== "M") return; }
    const button = at?.closest?.("button"); if ((k === "Enter" || k === " ") && button) return;
    const g = G(); let did = true; if (k === "Enter" || k === " ") { if (!e.repeat) act("act"); } else if (ARROW[k]) { if (g.stage === "home" || g.stage === "device" || g.stage === "plan") return; act(ARROW[k]); } else if (k === "m" || k === "M") hear(); else if (g.stage === "map" && /^[0-9*#]$/.test(k)) { byKeys = true; R.digit(k); } else if (g.stage === "map" && (k === "Backspace" || k === "Delete")) act("clear"); else if (g.stage === "lock" && /^t$/i.test(k)) act("turn"); else if (g.stage === "lock" && /^n$/i.test(k)) act("next"); else did = false;
    if (did) e.preventDefault();
  }
  function hear() { $("sound").setAttribute("aria-pressed", String(sound.toggle())); }

  /* ---- pointer. x and y are in the plane of the picture: 550 high. */
  const where = (e) => { const r = glass.getBoundingClientRect(); return { x: (e.clientX - r.left) / box.u, y: (e.clientY - r.top) / box.u }; };
  const fingers = new Map(); let pinch = 0;
  const PULL = new Set(["desk", "net", "machine"]), TAP = new Set(["address", "device", "lift", "home"]);
  function down(e) {
    if (e.button) return; const p = where(e), g = G(); fingers.set(e.pointerId, p); glass.setPointerCapture?.(e.pointerId); byKeys = false; hand = p;
    if (fingers.size === 2 && R.pullable()) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); drag = { pull: true, pinch: true }; return; } if (fingers.size > 1) return;
    const h = A.hit(g, p.x, p.y); drag = { x: p.x, y: p.y, lx: p.x, ly: p.y, dx: 0, dy: 0, far: 0, t: g.clock, at: e.timeStamp, h, stage: g.stage };
    if (g.stage === "map") { if (h.digit !== undefined) R.digit(h.digit); else if (h.map) R.touchMap(...h.map); } else if (g.stage === "lock") { if (h.pyramid) R.touchLock(); else if (h.block !== undefined) drag.block = R.take(h.block); } else if (g.stage === "cross") drag.pull = !!h.globe; else if (PULL.has(g.stage)) drag.pull = true; else if (g.stage === "page") drag.page = true;
  }
  function move(e) {
    const p = where(e), g = G(); if (e.pointerType !== "touch" || drag) { hand = p; byKeys = false; } if (fingers.has(e.pointerId)) fingers.set(e.pointerId, p);
    if (!drag) { if (g.stage === "ledger" || g.stage === "times") { const h = A.hit(g, p.x, p.y); if (h.cell !== undefined && !g.card) { const W = A.view.W; if (p.x > 60 && p.x < W - 120) g.cursor = h.cell; } } else if (g.stage === "shop") { const h = A.hit(g, p.x, p.y); if (h.thing !== undefined && g.found < 0) g.item = h.thing; } return; }
    if (drag.pinch) { if (fingers.size === 2) { const [a, b] = [...fingers.values()]; R.pull((Math.hypot(a.x - b.x, a.y - b.y) - pinch) / (A.view.W * 0.35)); } return; } if (drag.stage !== g.stage) return;
    const mx = p.x - drag.lx, my = p.y - drag.ly; drag.lx = p.x; drag.ly = p.y; drag.dx = p.x - drag.x; drag.dy = p.y - drag.y; drag.far = Math.max(drag.far, Math.hypot(drag.dx, drag.dy)); if (drag.far < 7) return;
    if (drag.block) { const k = A.film("lock", 1, 0)[0] - A.film("lock", 0, 0)[0]; R.moveBlock(mx * k, my * k); } else if (drag.pull) R.pull((Math.hypot(drag.dx, drag.dy) - 7) / (A.view.W * 0.27)); else if (g.stage === "cross" && drag.h.selector) { if (Math.abs(p.x - (drag.fx ?? drag.x)) > 46) { R.flick(Math.sign(p.x - (drag.fx ?? drag.x))); drag.fx = p.x; } }
    else if (g.stage === "ledger" || g.stage === "times") { const from = drag.fx ?? drag.x; if (Math.abs(p.x - from) > 70) { R.nudge(p.x > from ? -1 : 1, 0); drag.fx = p.x; } } else if (CITY.has(g.stage) && !g.go) R.look(-mx / 620, -my / 620);
  }
  function up(e) {
    fingers.delete(e.pointerId); if (!drag) return; const d = drag, g = G(); if (d.pinch) { if (!fingers.size) drag = null; R.letgo(); return; } if (fingers.size) return; drag = null; if (d.stage !== g.stage) return; if (e.type === "pointercancel") { R.letgo(); if (g.stage === "fly" || g.stage === "road") R.go(false); return; } const tap = d.far < 7;
    if (g.stage === "fly" || g.stage === "road") { if (d.held) { if (e.timeStamp - d.at > 450) R.go(false); } else if (tap) R.go(); }   /* on a slow machine a short press can look like a hold: its own time decides */ else if (d.block) { if (tap) R.turnBlock(1); else R.drop(true); } else if (d.pull) { if (g.held) R.letgo(); else if (tap) R.act(); } else if (g.stage === "cross") { if (tap && d.h.selector) R.flick(1); }
    else if (g.stage === "ledger" || g.stage === "times") { if (tap && d.h.arrow) R.nudge(...d.h.arrow); else if (tap && d.h.cell !== undefined) R.pick(d.h.cell); } else if (g.stage === "shop") { if (tap && d.h.thing !== undefined) R.touchThing(d.h.thing); } else if (g.stage === "page") { if (Math.abs(d.dx) > A.view.W * 0.14 && Math.abs(d.dx) > Math.abs(d.dy)) R.fling(Math.sign(d.dx)); else if (d.dy > 70) R.keep(); } else if (TAP.has(g.stage) && tap) R.act();
    if (e.pointerType === "touch") hand = null; if (frozen) show();
  }
  /* hold to fly: after a fifth of a second a press is a hold, and it ends when the finger rises */
  function holding() { const g = G(); if (drag && !drag.held && !drag.pinch && drag.far < 7 && (g.stage === "fly" || g.stage === "road") && g.clock - drag.t > 0.22 && !g.go) { drag.held = true; R.go(true); } }

  function tick(dt) { holding(); R.step(dt); for (const n of G().events.splice(0)) { if (n.startsWith("enter:")) { drag = null; if (hand && finger) hand = null; } sound.play(n); } const g = G(); sound.bed(CITY.has(g.stage) || g.stage === "lift" ? 0.05 + g.v * 0.5 + (g.stage === "lift" ? 0.12 : 0) : 0.02); }
  function loop(now) {
    window.requestAnimationFrame(loop); const ms = now - last; last = now; if (frozen) return; let dt = Math.min(0.25, Math.max(0, ms / 1000)); while (dt > 0.0001) { const part = Math.min(dt, 1 / 30); tick(part); dt -= part; } speak(); show();
    if (ms > 45 && ms < 400) { if (++slow > 24 && scale > 0.5) { slow = 0; scale *= 0.75; size(); } } else slow = Math.max(0, slow - 0.5);   /* a slow machine gets a smaller city */
  }
  function light() { try { ready = C.init($("city"), art); } catch (err) { ready = false; console.warn(err); } $("wait").textContent = ready ? "" : "This browser has no WebGL 2, so the city stays dark. The gestures still work."; $("wait").hidden = ready; size(); }
  function start() { art = A.prepare(); $("city").addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; C.lost(); }); $("city").addEventListener("webglcontextrestored", light); light(); last = window.performance.now(); window.requestAnimationFrame(loop); }

  glass.addEventListener("pointerdown", down); glass.addEventListener("pointermove", move); glass.addEventListener("pointerup", up); glass.addEventListener("pointercancel", up); glass.addEventListener("pointerleave", () => { if (!drag) hand = null; });
  document.addEventListener("keydown", key); $("sound").addEventListener("click", hear); for (const b of deck) b.addEventListener("click", () => act(b.does)); for (const t of tabs) t.addEventListener("click", () => { R.enter(t.dataset.to); speak(); glass.focus({ preventScroll: true }); });
  window.addEventListener("resize", size); window.ResizeObserver && new window.ResizeObserver(size).observe(stage); size(); speak(); glass.focus({ preventScroll: true }); window.setTimeout(start, 30);

  /* For the tests and the captures; not part of the net. */
  window.TERANYINA = { get G() { return G(); }, R, tick, show, speak, size, key, set hand(v) { hand = v; byKeys = !v; }, freeze: (v = true) => { frozen = v; }, calm: (v) => { calm = v; }, get ready() { return ready; }, get view() { return A.view; } };
})();
