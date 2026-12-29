"use strict";
/* DRIFTVISOR, the page: guide, keys, pointer, sound, and what is drawn when. The search is in core.js, the glass in hud.js, the field in world.js, the start in tunnel.js. */
window.DRIFTVISOR = (() => {
  const { RAD, clamp, ease, GIFTS, STOPS, Game } = CORE, $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const g = new Game(0), canvas = $("lens"), c = canvas.getContext("2d", { alpha: false }), TOP = 72 * RAD, zero = () => ({ range: 0, age: 0, pulse: 0, height: 0 });
  /* shot: "start" or "visor". seen: what the glass shows now; it follows what is true a little later */
  const S = { shot: "start", tt: 0, dress: "cyan", sharp: 1, held: new Set(), open: 0, typed: 1, scan: 0, signal: 0, read: zero(), dirty: true, frozen: false, sound: false, film: null, slow: 0, drawn: 0, W: 0, H: 0 };
  let scene = new WORLD.Scene(g), frame = null, mesh = null;

  /* ---------- the guide ---------- */
  const noun = (t) => t.kind === "voice" ? "voice" : t.kind, showing = () => S.shot === "start" ? (g.phase === "off" ? "off" : "tunnel") : g.phase;
  function words() {
    const p = showing(), s = g.stop, m = g.message;
    if (p === "off") return ["Put the visor on", "It takes you to Lumenfield, a small world made of light. Tonight somebody has hidden a lantern there. You will make five stops on the way."];
    if (p === "tunnel") return ["On the way in", "The visor wakes up red, then blue, and lets you go when you are there."];
    if (p === "message") return [`A message from ${m.from}`, m.lines.join(" ") + (m.voice ? (m.pulse ? " The visor counts a pulse." : " The visor counts no pulse at all.") : "")];
    if (p === "look") return [s.ask, (g.note ? g.note + " " : "") + s.how];
    if (p === "scan") { const t = g.scan, r = g.read(t); return [t.real ? "Something is there" : "Nothing is there", !t.real ? "No distance, no years, no height. The field only drew it, because you hoped for it." : t.kind === "lantern" ? "An old lantern, warm, and high above everybody’s head." : r.height < 2 ? "A real door, but a toy. It is one metre high." : r.age > 40 ? "Forty-seven years old. Somebody built this one by hand." : `A real door, ${r.range} metres away and ${r.age} years old.`]; }
    if (p === "fly") return [g.flight.door.kind === "lantern" ? "Up" : "Through", g.flight.door.kind === "lantern" ? "You reach for the lantern." : "You drift through the door."];
    if (p === "give") return ["Who gets the lantern?", "You looked for it all night, and it is yours. Whom do you give it to?"];
    return ["The field is lit", g.gift.end + " Look around as long as you like."];
  }
  function acts() {
    const p = showing(), t = g.target, act = (id, label, does, first) => ({ id, label, does, first });
    if (p === "off") return [act("on", "Put the visor on", () => start(), true)];
    if (p === "tunnel") return [act("skip", "Be there now", () => arrive(), true)];
    if (p === "message") return [act("close", g.message.voice ? "Back to the field" : g.message === CORE.PRIZE ? "Take it down" : "Look around", () => g.close(), true)];
    if (p === "scan") return [act("back", "Back", () => g.close(), !g.scan.real), act("through", g.scan.kind === "lantern" ? "Take this lantern" : "Go through", () => g.through(), g.scan.real)];
    if (p === "fly") return [act("skip", "Be there now", () => g.land(), true)];
    if (p === "give") return GIFTS.map((x, i) => act("give-" + x.id, x.label, () => g.give(x.id), !i));
    if (p === "done") return [act("another", "Another night", () => { g.another(); scene = new WORLD.Scene(g); }, true), act("off", "Take the visor off", () => { g.takeOff(); scene = new WORLD.Scene(g); S.shot = "start"; S.tt = 0; })];
    const next = act("next", g.n === 3 ? "Next voice or door" : `Next ${STOPS[g.n].noun}`, () => g.next(), !t || !t.real || t.heard), list = [next];
    if (t) list.push(...(t.kind === "voice" ? [act("closer", `Hear ${t.who}`, () => g.closer(), !t.heard)] : [act("through", t.kind === "lantern" ? "Take this lantern" : "Go through", () => g.through(), t.real), act("closer", "Look closer", () => g.closer())]));
    return [...list, act("again", "Message", () => g.again())];
  }
  const written = {}; const put = (id, html) => { if (written[id] !== html) { written[id] = html; $(id).innerHTML = html; } };
  /* The buttons keep their element while their id stays. If the one with the focus goes away, the focus goes to the next action. */
  function paint() {
    const [title, text] = words(), list = acts(), box = $("acts"), had = box.contains(document.activeElement) || S.lost, where = document.activeElement?.dataset?.act; put("title", title); put("text", text);
    const now = new Map([...box.children].map((b) => [b.dataset.act, b])); let first = null, kept = false;
    list.forEach((a, i) => { let b = now.get(a.id); if (!b) { b = document.createElement("button"); b.type = "button"; b.dataset.act = a.id; } now.delete(a.id); if (b.textContent !== a.label) b.textContent = a.label; b.classList.toggle("first", !!a.first); b.onclick = () => { sound("click"); a.does(); after(); }; if (box.children[i] !== b) box.insertBefore(b, box.children[i] || null); if (a.first && !first) first = b; if (a.id === where) kept = true; });
    S.first = first || box.children[0]; const gone = [...now.values()]; if (had && !kept) S.first.focus({ preventScroll: true }); gone.forEach((b) => b.remove()); S.lost = false;
    const p = showing(); if (document.activeElement?.closest("#pad") && !["look", "done"].includes(p)) S.first.focus({ preventScroll: true }); $("pad").hidden = !["look", "done"].includes(p);
    $("tab-start").setAttribute("aria-selected", String(S.shot === "start")); $("tab-visor").setAttribute("aria-selected", String(S.shot !== "start"));
    for (const b of $("dress").children) b.setAttribute("aria-pressed", String(b.dataset.dress === S.dress)); reading();
  }
  function reading() {
    if (g.turning || S.held.size || S.drag) return; const p = showing(), t = g.target; if (p !== "look") return put("reading", ""); if (!t) return put("reading", g.height > 0 ? "The small arrow above the sight is lit." : g.height < 0 ? "The small arrow below the sight is lit." : "Nothing in the sight. Drag the view, or use the arrow keys."); const r = g.read(t), n = (v) => String(v).padStart(2, "0");
    put("reading", `In the sight: a ${noun(t)}${t.sign ? ` with a ${t.sign}` : t.who ? `, ${t.who}` : ""}. <span class="${t.real ? "" : "air"}">Range <b>${n(r.range)}</b> m, age <b>${n(r.age)}</b>, pulse <b>${n(r.pulse)}</b>, height <b>${n(r.height)}</b> m.</span>` + (g.n === 4 && !t.real && g.height ? ` The small arrow ${g.height > 0 ? "above" : "below"} the sight is lit.` : ""));
  }
  function after() {                                                             // something happened: tell the guide, the ear and the eye
    for (const e of g.events.splice(0)) { if (e.kind === "see") sound(e.real ? "real" : "air"); else if (e.kind === "right") sound("right"); else if (e.kind === "wrong") sound("wrong"); else if (e.kind === "phase") { if (e.phase === "message") { S.open = S.typed = 0; } if (e.phase === "scan") S.scan = 0; if (e.phase === "fly") sound("fly"); if (e.phase === "done") sound("lit"); } }
    if (calm.matches) settle(); paint(); S.dirty = true; wake();
  }
  function settle() { if (g.turning) g.step(CORE.TURN); if (g.phase === "fly") { g.land(); return after(); } if (g.phase === "done") g.step(8); g.events.length = 0; S.open = S.typed = S.scan = 1; S.signal = g.signal; S.read = g.read(); }

  /* ---------- the two shots ---------- */
  function start() { if (g.phase === "off") g.putOn(); S.shot = "start"; S.tt = 0; S.stop = 0; S.wait = 0; sound("tunnel"); }
  function arrive() { S.shot = "visor"; S.tt = 0; if (g.phase === "tunnel") g.arrive(); hush(); }
  function show(shot) { if (shot === "start") start(); else { if (g.phase === "off") g.putOn(); arrive(); } after(); }
  $("tab-start").onclick = () => show("start"); $("tab-visor").onclick = () => show("visor"); for (const b of $("dress").children) b.onclick = () => { S.dress = b.dataset.dress; sound("click"); after(); };

  /* ---------- keys and pointer ---------- */
  const TURNS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, GLIDE = { w: [1, 0], s: [-1, 0], a: [0, -1], d: [0, 1] };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === "F1" || e.key === "F2") { e.preventDefault(); return show(e.key === "F1" ? "start" : "visor"); } if (e.target.closest?.(".site-bar")) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((TURNS[key] || GLIDE[key]) && S.shot === "visor" && ["look", "done", "give"].includes(g.phase)) { e.preventDefault(); if (!e.repeat) { S.held.add(key); if (calm.matches) { move(.17); S.held.delete(key); after(); } else { move(.03); wake(); } } }
    else if (key === "Escape" && (["message", "scan"].includes(showing()))) { g.close(); after(); }
    else if ((key === "Enter" || key === " ") && (e.target === canvas || e.target === $("stage") || e.target === document.body)) { e.preventDefault(); if (!e.repeat) S.first?.click(); }
    else if (key === "c" && !e.repeat) { const list = HUD.NAMES; S.dress = list[(list.indexOf(S.dress) + 1) % list.length]; after(); }
  });
  addEventListener("keyup", (e) => { const key = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (S.held.delete(key)) after(); }); addEventListener("blur", () => { if (S.held.size) { S.held.clear(); after(); } });
  for (const b of $("pad").children) { const id = "pad" + b.dataset.turn, way = b.dataset.turn.split(",").map(Number); TURNS[id] = way; let held = 0; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); held = performance.now(); S.held.add(id); wake(); }; b.onpointerup = b.onpointercancel = () => { if (S.held.delete(id) && performance.now() - held > 220) held = -1; after(); }; b.onclick = () => { if (held === -1) { held = 0; return; } held = 0; g.look(g.yaw + way[0] * 14 * RAD, g.pitch + way[1] * 14 * RAD); after(); }; }
  function move(dt) {                                                            // what the held keys do in this time
    let x = 0, y = 0, ahead = 0, side = 0; for (const k of S.held) { const a = TURNS[k], b = GLIDE[k]; if (a) { x += a[0]; y += a[1]; } if (b) { ahead += b[0]; side += b[1]; } }
    if (x || y) g.look(g.yaw + x * TOP * dt, g.pitch + y * TOP * .8 * dt); if (ahead || side) g.drift(ahead, side, dt); if ((x || y || ahead || side) && S.lastTarget !== g.target) { S.lastTarget = g.target; paint(); }
  }
  canvas.onpointerdown = (e) => { if (S.shot !== "visor") return; canvas.setPointerCapture(e.pointerId); S.drag = { x: e.clientX, y: e.clientY, far: 0 }; };
  canvas.onpointermove = (e) => { const d = S.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.far += Math.hypot(dx, dy); d.x = e.clientX; d.y = e.clientY; if (d.far < 6) return; const f = (scene.cam?.f || 800) * S.u; g.look(g.yaw - dx / f, g.pitch + dy / f); if (S.lastTarget !== g.target) { S.lastTarget = g.target; paint(); } S.dirty = true; wake(); };
  canvas.onpointerup = (e) => {
    const d = S.drag; S.drag = null; if (!d) return; if (d.far >= 6) return after(); const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left - S.cx) / S.u, y = (e.clientY - r.top - S.cy) / S.u; if (g.phase !== "look") return; let best = null, least = 1;
    for (const t of g.stop.things) { const p = scene.cam && scene.point(t.at); if (!p) continue; const k = Math.hypot(p[0] - x, p[1] - y) / Math.max(40, scene.cam.f * t.size * .6 / p[2]); if (k < least) { least = k; best = t; } } if (best) { if (best === g.target && g.off(best) < 3 * RAD) g.closer(); else g.turnTo(best); after(); }
  };
  canvas.onpointercancel = () => { S.drag = null; };

  /* ---------- sound: made here, off until asked for ---------- */
  let ear = null; const out = () => { if (!ear) { ear = new AudioContext(); ear.all = ear.createGain(); ear.all.gain.value = .22; ear.all.connect(ear.destination); } return ear; };
  function tone(f, at, long, loud, type = "sine", to = f) { const a = out(), o = a.createOscillator(), v = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + .012); v.gain.exponentialRampToValueAtTime(.0008, t + long); o.connect(v).connect(a.all); o.start(t); o.stop(t + long + .05); return o; }
  function wind(long, from, to, loud) { const a = out(), n = Math.ceil(a.sampleRate * long), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(), t = a.currentTime; s.buffer = b; f.type = "bandpass"; f.Q.value = 1.6; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .6); v.gain.linearRampToValueAtTime(0, t + long); s.connect(f).connect(v).connect(a.all); s.start(); return s; }
  let blowing = null; const hush = () => { try { blowing?.stop(); } catch { /* it has ended by itself */ } blowing = null; };
  function sound(kind) {
    if (!S.sound) return; if (kind === "click") tone(660, 0, .07, .25, "triangle"); if (kind === "real") { tone(523, 0, .22, .35, "triangle"); tone(784, .07, .3, .3, "triangle"); } if (kind === "air") tone(196, 0, .16, .25, "sine", 150);
    if (kind === "right") [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .07, .4, .25, "triangle")); if (kind === "wrong") { tone(220, 0, .3, .3, "triangle", 150); } if (kind === "fly") blowing = wind(CORE.FLIGHT, 300, 1500, .5); if (kind === "tunnel") { hush(); blowing = wind(TUNNEL.LENGTH, 120, 2400, .55); } if (kind === "lit") [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, i * .22, 2.4, .2));
  }
  $("sound").onclick = () => { S.sound = !S.sound; $("sound").setAttribute("aria-pressed", String(S.sound)); if (S.sound) { out().resume(); sound("real"); } else { hush(); ear?.suspend(); } };

  /* ---------- the picture ---------- */
  function size() {
    const r = $("view").getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); S.W = Math.max(1, S.film ? S.film.w : r.width); S.H = Math.max(1, S.film ? S.film.h : r.height); S.dpr = dpr * S.sharp; canvas.width = Math.round(S.W * S.dpr); canvas.height = Math.round(S.H * S.dpr);
    S.wide = S.W / S.H > 1.3; const P = HUD.PLAN[S.wide ? "wide" : "tall"]; S.cx = S.W / 2; S.cy = S.H / 2;
    if (S.film?.lens) [S.cx, S.cy, S.lw, S.lh] = S.film.lens; else if (S.film) { S.lw = S.W / 2; S.lh = S.H / 2; } else if (S.wide) { S.lw = Math.min(S.W * .474, S.H * .472 * 2.32); S.lh = Math.min(S.H * .472, S.lw / 2.3); } else { S.lw = S.W * .475; S.lh = S.H * .475; }
    S.u = S.film && !S.film.lens ? S.W / 1600 : S.wide ? Math.min(S.lw / 800, S.lh / 340) * .885 : Math.min(S.lw / P.hw, S.lh / P.hh) * .97; S.um = S.film?.lens ? 1 : S.wide ? Math.min(S.lw / 435 * .97, S.lh / 168 * .93) : S.lw / 345 * .955; frame = null; S.dirty = true;
  }
  function shell() {                                                             // plastic, edge of the glass and the shade inside it: drawn once
    frame = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height }); const x = frame.getContext("2d"); x.scale(S.dpr, S.dpr); const shape = S.film?.lens ? "film" : S.wide ? "wide" : "tall"; HUD.housing(x, shape, S.W, S.H, S.cx, S.cy, S.lw, S.lh); x.save(); x.translate(S.cx, S.cy); HUD.glass(x, shape, S.lw, S.lh); x.clip(); x.clearRect(-S.lw, -S.lh, 2 * S.lw, 2 * S.lh); x.shadowColor = "rgba(3,8,20,.95)"; x.shadowBlur = S.lw * .07 * S.dpr; x.lineWidth = S.lw * .03; x.strokeStyle = "#04070e"; HUD.glass(x, shape, S.lw + S.lw * .015, S.lh + S.lw * .015); x.stroke(); x.stroke(); x.shadowBlur = 0; x.lineWidth = 1.5; x.strokeStyle = "rgba(60,130,190,.4)"; HUD.glass(x, shape, S.lw - 1, S.lh - 1); x.stroke(); x.restore();
  }
  function texture() { const t = Object.assign(document.createElement("canvas"), { width: 4, height: 4 }), x = t.getContext("2d"); x.fillStyle = "rgba(0,0,0,.075)"; x.fillRect(0, 0, 4, 1); x.fillRect(0, 0, 1, 4); x.fillStyle = "rgba(150,190,255,.035)"; x.fillRect(2, 2, 1, 1); return c.createPattern(t, "repeat"); }
  function camera(hw, hh) {
    const cam = { pos: g.pos, yaw: g.yaw, pitch: g.pitch, f: 800, x: 0, y: 0 }; if (!S.wide) cam.f = 560;
    if (g.phase === "scan" && g.scan) { const e = ease(S.scan), a = g.angles(g.scan), z = Math.min(9, (S.wide ? 330 : 270) * a.dist / (g.scan.size * cam.f)); cam.yaw += CORE.wrap(a.yaw - cam.yaw) * e; cam.pitch += (a.pitch - cam.pitch) * e; cam.f *= 1 + (z - 1) * e; cam.x = (S.wide ? -200 : 0) * e; cam.y = (S.wide ? 0 : -110) * e; } return cam;
  }
  function draw() {
    if (!S.W) size(); const from = performance.now(); S.drawn++; c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); c.globalAlpha = 1; c.shadowBlur = 0; const wide = S.wide, P = HUD.PLAN[wide ? "wide" : "tall"], bare = !!S.film?.bare; c.fillStyle = "#04050a"; c.fillRect(0, 0, S.W, S.H); c.save(); c.translate(S.cx, S.cy); c.beginPath(); c.rect(-S.lw, -S.lh, 2 * S.lw, 2 * S.lh); c.clip();
    if (S.shot === "start") {
      c.unit = S.dpr; const off = g.phase === "off"; TUNNEL.draw(c, S.lw, S.lh, off ? .02 : S.tt, calm.matches);
      if (off) { const h = wide ? S.lh * .13 : S.lw * .1; HUD.text(c, "DRIFTVISOR", 0, -h * .75, h, "#ffe6e2", { w: 1.06, lw: .19, glow: "rgba(255,170,160,.9)", blur: 16 }); HUD.text(c, "ASLEEP", 0, h * .75, h * .3, "#ffc2ba", { w: 1.05, lw: .17 }); }
    } else {
      const u = S.u, hw = S.lw / u, hh = S.lh / u, open = ease(S.open) * (g.phase === "message" ? 1 : 0), scan = g.phase === "scan" ? S.scan : 0; c.save(); c.scale(u, u); c.unit = u * S.dpr; const cam = camera(hw, hh), target = g.phase === "look" ? g.target : null; scene.draw(c, cam, { dress: S.dress, hw, hh, target: g.scan || target, bare, wide, dim: 1 - .3 * scan });
      if (scan) { const t = g.scan, marks = scene.marks(t); HUD.scan(c, { ...P, hw: hw / 1.2 + 2, hh: hh / 1.2 + 2, wide }, S.dpr, { title: t.kind === "door" ? "DOOR" : "LANTERN", what: t.real ? "THERE" : "NOTHING THERE", read: g.read(t), real: t.real, points: marks, open: clamp(S.scan * 1.5 - .4, 0, 1), sure: t.real ? 10 : 0 }); }
      else if (open < 1) { c.globalAlpha = 1 - open; HUD.rest(c, P, c.unit, S.film?.values || { dress: S.dress, signal: S.signal, read: S.read, score: g.score, height: g.height, target, player: CORE.PLAYER, n: g.n, name: g.stop.name.toUpperCase(), list: list(target), clock: `21:${10 + g.n * 9}`, bare }); c.globalAlpha = 1; } c.restore();
      if (open) { c.save(); c.globalAlpha = open; c.fillStyle = "rgba(4,14,26,.93)"; c.fillRect(-S.lw, -S.lh, 2 * S.lw, 2 * S.lh); const s = c.createRadialGradient(0, -S.lh * .1, 0, 0, 0, S.lw * .8); s.addColorStop(0, "rgba(8,70,96,.5)"); s.addColorStop(1, "rgba(6,30,56,0)"); c.fillStyle = s; c.fillRect(-S.lw, -S.lh, 2 * S.lw, 2 * S.lh); c.scale(S.um, S.um); c.unit = S.um * S.dpr; HUD.message(c, S.dpr * S.um, { ...(S.film?.message || g.message), player: CORE.PLAYER, typed: S.typed, charge: g.charge, lamps: g.message === CORE.PRIZE ? 5 : g.n, blink: true }, wide); c.restore(); }
    }
    c.restore(); mesh ??= texture(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = mesh; c.fillRect((S.cx - S.lw) * S.dpr, (S.cy - S.lh) * S.dpr, 2 * S.lw * S.dpr, 2 * S.lh * S.dpr); if (!S.film || S.film.lens) { if (!frame) shell(); c.drawImage(frame, 0, 0); }
    /* a slow machine gets fewer dots, never fewer answers */
    const ms = performance.now() - from; S.ms = ms; S.dirty = false; if (S.frozen) return; if (S.drawn < 3 || HUD.fresh()) return; if (ms > 400 || (ms > 60 && ++S.slow > 4)) { S.slow = 0; if (S.sharp > .4) { S.sharp = Math.max(.4, S.sharp * (ms > 400 ? .5 : .75)); size(); } } else if (ms < 25) S.slow = Math.max(0, S.slow - .25);
  }
  const list = (target) => g.stop.things.filter((t) => t.real && t.seen).map((t) => ({ on: t === target, text: `${(t.sign || t.who || noun(t)).toUpperCase()} ${HUD.figures(g.angles(t).dist, 2)} M` })).slice(0, 7);

  /* ---------- time: a picture is drawn only when something moves ---------- */
  const near = () => Math.abs(S.signal - g.signal) > .004 || Object.entries(g.read()).some(([k, v]) => Math.abs(S.read[k] - v) > .4);
  const busy = () => S.shot === "start" ? g.phase !== "off" : g.moving || S.held.size > 0 || (g.phase === "message" && (S.open < 1 || S.typed < 1)) || (g.phase === "scan" && S.scan < 1) || (["look", "scan"].includes(g.phase) && near());
  function step(dt) {
    if (S.shot === "start") { if (g.phase !== "off" ) { if (calm.matches) { S.wait = (S.wait || 0) + dt; S.stop = Math.floor(S.wait / 1.5); if (S.stop >= TUNNEL.STOPS.length) { arrive(); after(); } else S.tt = TUNNEL.STOPS[S.stop]; } else { S.tt += dt / TUNNEL.LENGTH; if (S.tt >= 1) { arrive(); after(); } } } S.dirty = true; return; }
    move(dt); const was = g.phase, turned = !!g.turning; g.step(dt); if (g.phase !== was || g.events.length || (turned && !g.turning)) after();
    if (g.phase === "message") { S.open = Math.min(1, S.open + dt / .45); if (S.open > .6) S.typed = Math.min(1, S.typed + dt / 1.9); } if (g.phase === "scan") S.scan = Math.min(1, S.scan + dt / 1.1);
    const k = calm.matches ? 1 : 1 - Math.exp(-dt * 8), read = g.read(); S.signal += (g.signal - S.signal) * k; if (Math.abs(S.signal - g.signal) < .004) S.signal = g.signal; for (const n of Object.keys(read)) { S.read[n] += (read[n] - S.read[n]) * k; if (Math.abs(S.read[n] - read[n]) < .4) S.read[n] = read[n]; } S.dirty = true;
  }
  let last = 0, ticking = 0;
  function tick(now) { ticking = 0; if (S.frozen) return; const go = busy(), slow = calm.matches && S.shot === "start"; if (go) step(clamp(last ? (now - last) / 1000 : 1 / 60, 0, .12)); last = go ? now : 0; if (S.dirty) draw(); if (busy()) { if (slow) setTimeout(wake, 200); else wake(); } else last = 0; }
  function wake() { if (!ticking && !S.frozen) ticking = requestAnimationFrame(tick); }

  new ResizeObserver(() => { size(); if (S.frozen) draw(); else wake(); }).observe($("view")); calm.addEventListener?.("change", after); canvas.addEventListener("contextrestored", () => { HUD.clear(); frame = mesh = null; S.dirty = true; wake(); });
  document.addEventListener("visibilitychange", () => { last = 0; wake(); }); size(); paint(); $("stage").focus({ preventScroll: true }); wake();

  /* for test.js, capture.js and the thumbnail */
  return { g, S, show, after, draw, size, words, acts, get scene() { return scene; }, hold(on = true) { S.frozen = on; last = 0; if (!on) wake(); }, step(t, dt = 1 / 30) { for (let i = 0; i < Math.round(t / dt); i++) if (busy()) step(dt); draw(); },
    film(f) { S.film = f; const v = $("view"); for (const e of [document.querySelector(".site-bar"), $("guide")]) e.style.display = f ? "none" : ""; Object.assign(v.style, f ? { flex: "none", width: f.w + "px", height: f.h + "px" } : { flex: "", width: "", height: "" }); size(); draw(); } };
})();
