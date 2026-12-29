"use strict";
/* The page of SIROCCO: hands, words, light, sound and pictures. The flight is in flight.js, the words in story.js. */
const SIROCCO = (() => {
  const $ = (id) => document.getElementById(id), stage = $("stage"), plate = $("plate"), lit = $("lit"), out = $("out"), F = FLIGHT, R = F.RAD;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), slim = matchMedia("(max-width: 760px)");
  let S = F.fresh(), view = "near", chosen = "auto", names = true, paused = false, clock = 0, quiet = 0, newsUntil = 0, hinted = 0, raf = 0, last = 0, frozen = false;
  const eye = { x: 0, y: 0, vx: 0, vy: 0 }, lens = [0, 0], look = { colours: structuredClone(GLASS.LIGHTS.warm), eye: [0, 0], burn: .06 }; let wind = 0, clear = 0, wave = 0, cageBy = null;

  /* ---- hands ---- */
  const held = new Map(); /* who holds → which way */
  const WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  let auto = null; const stick = () => { if (auto) return auto; let x = 0, y = 0; for (const [a, b] of held.values()) { x += a; y += b; } return { x: F.clamp(x, -1, 1), y: F.clamp(y, -1, 1) }; };
  const hold = (who, way) => { if (way) held.set(who, way); else held.delete(who); for (const [id, k] of [["left", "ArrowLeft"], ["right", "ArrowRight"], ["up", "ArrowUp"], ["down", "ArrowDown"]]) $(id).classList.toggle("held", held.has(k) || held.has(id)); };
  const flying = () => S.step !== "ground" && S.step !== "down";
  const lever = (by) => { if (!flying()) return; F.lever(S, by); say(`Wings at ${STORY.num[S.beat]}${S.beat < 2 ? ": the machine sinks by itself" : ""}.`, 2.5); wake(); };
  const go = () => { if (S.step === "ground") { F.start(S); paused = false; told = -1; $("tell").textContent = "Show me the dials"; say("", 0); labels(); words(); $("up").focus(); SOUND.start(); } else if (S.step === "down") { S = Object.assign(F.fresh(S.seed), { seen: S.seen }); /* the notebook stays */ clear = 0; clock = newsUntil = hinted = 0; if (view === "cabin" && autoView) look_("near"); say("", 0); words(); $("go").focus(); } wake(); };
  for (const [id, key] of [["left", "ArrowLeft"], ["right", "ArrowRight"], ["up", "ArrowUp"], ["down", "ArrowDown"]]) {
    const b = $(id); let own = false; const on = () => { own = true; hold(id, WAY[key]); wake(); }, off = () => hold(id);
    b.addEventListener("pointerdown", (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } on(); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) b.addEventListener(t, off);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) on(); } }); b.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); off(); own = false; } });
    /* a click without a finger or a key, from a helper tool: a short push */
    b.addEventListener("click", () => { if (own) { own = false; return; } hold(id, WAY[key]); wake(); setTimeout(off, 700); }); b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  let grab = null;
  stage.addEventListener("pointerdown", (e) => { if (e.button || !flying()) return; grab = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", (e) => { if (!grab) return; const d = (a) => Math.abs(a) < 8 ? 0 : F.clamp(a / 70, -1, 1); hold("drag", [d(e.clientX - grab[0]), d(grab[1] - e.clientY)]); wake(); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) stage.addEventListener(t, () => { grab = null; hold("drag"); });
  const pause = (on = !paused) => { if (!flying()) return; paused = on; $("pause").setAttribute("aria-pressed", String(on)); if (on) { held.clear(); hold("x"); say("The storm waits for you.", 1e9); SOUND.rest(); } else { say("", 0); last = 0; } wake(); };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, bar = e.target.closest?.(".site-bar");
    if (k === "F1" || k === "F2") { e.preventDefault(); autoView = false; look_(k === "F1" ? "near" : "cabin"); return; }
    if (WAY[k] && !bar && flying()) { e.preventDefault(); if (!e.repeat) { if (paused) pause(false); hold(k, WAY[k]); wake(); } }
    else if (WAY[k] && bar && e.target.role === "tab" && /Left|Right/.test(k)) { e.preventDefault(); look_(view === "near" ? "cabin" : "near"); $("tab-" + view).focus(); }
    else if (!e.repeat && { w: 1, "+": 1, s: -1, "-": -1 }[k]) lever({ w: 1, "+": 1, s: -1, "-": -1 }[k]); else if (k === "r") read(); else if (k === "p" && !e.repeat) pause(); else if (k === "l" && !e.repeat) nextLight();
  });
  addEventListener("keyup", (e) => { if (WAY[e.key]) hold(e.key); }); addEventListener("blur", () => { held.clear(); hold("x"); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && flying() && !paused) pause(true); });
  $("go").addEventListener("click", go); $("faster").addEventListener("click", () => lever(1)); $("slower").addEventListener("click", () => lever(-1)); $("tell").addEventListener("click", () => tell()); $("read").addEventListener("click", () => read()); $("pause").addEventListener("click", () => pause());
  const read = () => { if (flying()) say(STORY.readings(S), 9); };

  /* ---- words ---- */
  const signs = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt()};`).replace(/«(\d+)»/g, (_, n) => SIGNS.svg(+n));
  const say = (text, time) => { const el = $("news"); if (el.dataset.text !== text) { el.dataset.text = text; el.innerHTML = signs(text); } newsUntil = clock + time; };
  const words = () => {
    $("goal").innerHTML = signs(STORY.goal[S.step]); $("note").innerHTML = signs(S.step === "down" ? STORY.ending(S) : STORY.note[S.step]); const air = flying();
    $("go").hidden = $("tell").hidden = air; $("stick").hidden = $("wings").hidden = !air; $("go").textContent = S.step === "down" ? "Fly again" : "Start the wings"; stage.classList.toggle("flying", air);
  };
  const book = (fresh) => { for (let n = 0; n < 12; n++) { const li = $("book").children[n], known = Boolean(S.seen[n]); if (li.classList.contains("known") === known && li.dataset.set) continue; li.dataset.set = 1; li.classList.toggle("known", known); li.classList.toggle("new", known && fresh === n); li.innerHTML = `<svg class="sign" viewBox="-1 -1 14 18" aria-hidden="true"><path d="${SIGNS.path(n)}"/></svg><span>${known ? n : "–"}</span>`; li.setAttribute("aria-label", known ? `Sign ${n}, seen on the ${S.seen[n]}` : "a sign that you have not used"); } };
  $("book").innerHTML = "<li></li>".repeat(12);
  /* One dial after another, in words, with its name lit */
  let told = -1; const tell = () => { told = (told + 1) % STORY.dials.length; const [name, text] = STORY.dials[told]; if (view !== "near") look_("near"); backs(); if (!names) $("names").click(); say(text, 1e9); $("tell").textContent = told === STORY.dials.length - 1 ? "Once more" : "Next dial"; for (const s of $("labels").children) s.classList.toggle("now", s.textContent === name); };
  const news = () => {
    const e = S.event; if (!e) return; if (F.STEPS.includes(e)) { words(); say("", 0); hinted = clock; if (e === "call") SOUND.radio(); if (e === "down") { held.clear(); hold("x"); SOUND.down(); if (view === "near") { autoView = true; look_("cabin"); } $("go").focus(); } else if (e !== "lift") SOUND.tick(660); }
    else if (e.startsWith("sign ")) { book(+e.slice(5)); SOUND.tick(990); } else { say(STORY.news[e](S), e === "gust" ? 4.2 : 4); if (e === "gust") SOUND.gust(S.gust.to); else SOUND.thud(); }
  };

  /* ---- light and view ---- */
  let autoView = true; const LIGHT = ["auto", "warm", "cold", "red", "green"], LIGHT_NAME = { auto: "by itself", warm: "warm white", cold: "cold white", red: "red", green: "green" };
  const state = () => chosen === "auto" ? F.light(S) : chosen;
  const light = (name) => { chosen = name; $("light").textContent = slim.matches ? "Light" : `Light: ${LIGHT_NAME[name]}`; $("light").setAttribute("aria-label", `Light of the panel: ${LIGHT_NAME[name]}`); wake(); }, nextLight = () => light(LIGHT[(LIGHT.indexOf(chosen) + 1) % 5]);
  const look_ = (to) => { view = to; for (const v of ["near", "cabin"]) $("tab-" + v).setAttribute("aria-selected", String(v === to)); stage.className = to + (flying() ? " flying" : ""); plates = ""; wake(); };
  $("tab-near").addEventListener("click", () => { autoView = false; look_("near"); }); $("tab-cabin").addEventListener("click", () => { autoView = false; look_("cabin"); }); $("light").addEventListener("click", nextLight);
  $("names").addEventListener("click", () => { names = !names; $("names").setAttribute("aria-pressed", String(names)); labels(); }); $("sound").addEventListener("click", () => $("sound").setAttribute("aria-pressed", String(SOUND.toggle())));

  /* ---- pictures ---- */
  let engine = null, plates = "", box = null, L = null; try { engine = GLASS.make(lit); } catch (e) { console.warn(e); } let canvas2 = null;
  const plain = () => { canvas2 ??= Object.assign(document.createElement("canvas"), { id: "plain" }); lit.after(canvas2); canvas2.hidden = false; lit.hidden = true; engine = FLAT.make(canvas2); };
  if (!engine) plain(); let lost = 0; lit.addEventListener("webglcontextlost", (e) => { e.preventDefault(); glass = engine; lost++; plain(); wake(); }); let glass = null;
  lit.addEventListener("webglcontextrestored", () => { if (lost > 2 || !glass) return; glass.build(); engine = glass; lit.hidden = false; canvas2.hidden = true; size.k = .3; size.n = 0; wake(); });
  /* The lit canvas begins small, grows while its pictures are quick, and shrinks at once after one of more than 400 ms.
     Below .3 nobody can read a sign: a machine that is too slow even for that gets the dials with plain lines. */
  const size = { k: .3, top: 1.5, most: 1.5, good: 0, bad: 0, slow: 0, n: 0, fixed: false };
  const judge = (ms) => {
    if (size.fixed) return; const less = (f) => { if (size.k <= .3 && (size.slow += ms > 400 ? 1.5 : 1) > 2) { plain(); wake(); } size.top = Math.max(.3, size.k * .9); size.k = Math.max(.3, size.k * f); size.good = size.bad = 0; };
    if (ms > 400) { if (size.n > 2) less(.5); } else if (ms > (size.k > .3 ? 70 : 180)) { size.good = 0; if (++size.bad > 2) less(.8); }
    else if (ms < 18) { size.bad = 0; size.slow = Math.max(0, size.slow - .1); if (++size.good > 2 && size.k < size.top) { size.k = Math.min(size.top, size.k * 1.3); size.good = 0; } else if (size.good > 90) { size.top = Math.min(size.most, size.top * 1.25); size.slow = size.good = 0; } }
  };
  if (engine.soft) size.top = size.most = .4;
  const place = () => {
    const W = stage.clientWidth, H = stage.clientHeight; L = PLATE.LAYOUT[view === "cabin" ? "cabin" : slim.matches ? "tall" : "wide"]; let s, x, y;
    if (view === "cabin") { s = Math.min(Math.max(W / 1280, H / 620), W / 830); const w = W / s, h = H / s; x = w >= 1280 ? 640 - w / 2 : F.clamp(740 - w / 2, 0, 1280 - w); y = h > 620 ? (620 - h) * .5 : Math.min(40, (620 - h) * .5); } else { s = Math.min(W / L.w, H / L.h); x = (L.w - W / s) / 2; y = (L.h - H / s) / 2; }
    box = { W, H, s, x, y, w: W / s, h: H / s };
  };
  const fit = (k, scale) => { const w = Math.round(box.W * scale), h = Math.round(box.H * scale); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } return k; };
  const dpr = () => Math.min(2, devicePixelRatio || 1);
  const onto = (k) => { const c = fit(k, dpr()).getContext("2d"), s = box.s * dpr(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, k.width, k.height); c.setTransform(s, 0, 0, s, -box.x * s, -box.y * s); return c; };
  let tiles = false, drawnWave = -1;
  const backs = () => {
    const key = [view, slim.matches, stage.clientWidth, stage.clientHeight, dpr()].join(); if (key === plates) return; plates = key; place(); PLATE[view === "cabin" ? "cabin" : "near"](onto(plate), L, view === "cabin" ? box : slim.matches, box); drawnWave = -1;
    if (view === "cabin" && !tiles) { tiles = true; const url = `url(${PLATE.sand(256, 256).toDataURL()})`; for (const i of $("sky").querySelectorAll("i")) i.style.backgroundImage = url; } labels();
  };
  const NAMES = { compass: "Compass", pitch: "Horizon", cage: "Cage", range: "Range finder" };
  const labels = () => { $("labels").innerHTML = !names || view === "cabin" || !box ? "" : [...Object.entries(L.spheres).map(([k, [x, y, r]]) => [NAMES[k], x, y + r * .93]), ...L.tapes.map(([x, y, r], i) => [["Height", "Speed"][i], x, y + r * 1.1]), ["Wind", L.strip[0], L.strip[1] + L.strip[2] * (slim.matches ? 0 : 1.72)]].filter(([n]) => n !== "Wind" || !slim.matches).map(([n, x, y]) => `<span style="left:${(x - box.x) * box.s}px;top:${(y - box.y) * box.s}px">${n}</span>`).join(""); };
  /* The cage: its z axis points where the goal lies; far away it stays near the rim */
  const cage = () => {
    if (cageBy) return cageBy; const { x, y } = S.show, d = Math.hypot(x, y) || 1e-6, th = 1.2 * (1 - Math.exp(-d / 2.4)), Z = [x / d * Math.sin(th), y / d * Math.sin(th), Math.cos(th)], h = S.hdg * R;
    const A = [Math.cos(h), Math.sin(h), 0], dot = A[0] * Z[0] + A[1] * Z[1], X = [A[0] - dot * Z[0], A[1] - dot * Z[1], -dot * Z[2]], n = Math.hypot(...X); for (let i = 0; i < 3; i++) X[i] /= n; const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
    return [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]];
  };
  const things = () => {
    const at = ([x, y, r, squash]) => ({ x: (x - box.x) * box.s, y: (y - box.y) * box.s, r: r * box.s, squash }), c = look.colours, list = [];
    const own = { compass: { turn: F.compass(S) * R }, pitch: { tilt: [S.roll * R, S.nose * R] }, cage: { cage: cage() }, range: { way: [S.show.way, S.show.flown, S.show.way * 12] } };
    L.bars.forEach((b, i) => list.push({ kind: "flat", ...at(b), squash: 1, set: { what: 0, slide: i * .37, wide: b[3], hue: c.bar, power: i < S.bars ? 1 : .0 } })); L.keys.forEach((b, i) => list.push({ kind: "flat", ...at(b), squash: 1, set: { what: 0, slide: i * .2, wide: b[3], hue: c.key, power: 1 } }));
    list.push({ kind: "flat", ...at(L.strip), squash: 1, set: { what: 1, slide: wind, wide: L.strip[3], hue: c.strip, power: 1 } }); for (const [k, v] of Object.entries(L.spheres)) list.push({ kind: k, ...at(v), set: own[k] });
    L.tapes.forEach((t, i) => list.push({ kind: "tape", ...at(t), set: { value: i ? S.v : S.h, lens: lens[i], wide: .31 } })); return list;
  };
  /* The metal takes the light of the state: hardly any in cold white, red in red */
  const METAL = { near: { warm: "none", cold: "brightness(.82)", red: "brightness(.62) sepia(.8) hue-rotate(-48deg) saturate(1.8)", green: "brightness(.62) sepia(.2)" }, cabin: { warm: "brightness(.9) sepia(.35)", cold: "brightness(.5)", red: "brightness(.6) sepia(1) hue-rotate(-52deg) saturate(2.4)", green: "brightness(.55) sepia(.4)" } };
  const sky = () => {
    plate.style.filter = METAL[view][state()]; if (view !== "cabin") return; const I = PLATE.INKS[state()], el = $("sky"); el.style.background = `linear-gradient(${I[0]},${I[1]})`; const [a, b] = el.querySelectorAll("i"), t = S.t; a.style.transform = `translate(${(t * 160) % 1800}px,${(t * 13) % 700}px)`; b.style.transform = `translate(${(t * 390) % 1100}px,${420 - (t * 24) % 420}px)`; const dark = { warm: .30, cold: .05, red: .045, green: .10 }[state()]; a.style.opacity = dark * (1 - clear); b.style.opacity = dark * .6 * (1 - clear);
    out.style.opacity = clear; if (clear > 0 && Math.abs(drawnWave - wave) > .02) { drawnWave = wave; PLATE.outside(onto(out), wave); }
  };
  const paint = (fine = 0) => {
    backs(); sky(); const k = lit.hidden ? canvas2 : lit; const scale = lit.hidden ? dpr() : Math.min((fine || size.k) * dpr(), Math.sqrt(2.6e6 / (box.W * box.H))); fit(k, scale); const t = performance.now(); engine.paint(things(), look, box.W, box.H); if (!lit.hidden && !fine && (size.n++ < 60 || size.n % 10 === 0)) { engine.wait(); if (size.n > 1 || performance.now() - t > 400) judge(performance.now() - t); }
    document.documentElement.style.setProperty("--state", `rgb(${look.colours.lit.map((v) => Math.round(v * 255)).join()})`);
  };

  /* ---- time ---- */
  const tick = (dt) => {
    let moving = false; const near = (a, b, k) => { const d = b - a; if (Math.abs(d) > .002) moving = true; else return b; return a + d * Math.min(1, dt * k); };
    if (!paused) {
      clock += dt; if (flying()) { F.step(S, stick(), dt); news(); moving = true; if (S.low > 1.2 && clock > newsUntil) say(STORY.news.low(S), 3); if (flying() && S.since > 14 && clock - hinted > 11 && clock > newsUntil && !S.gust) { hinted = clock; say(STORY.hint(S), 7); } }
      else { F.step(S, { x: 0, y: 0 }, dt); if (Math.abs(S.roll) + Math.abs(S.nose) + S.v > .02 || Math.abs(S.show.way - F.way(S)) > .01) moving = true; }
      if (clock > newsUntil && $("news").dataset.text) say("", 0);
      const gust = S.gust, push = gust ? gust.to * Math.min(1, gust.t / .9) * (gust.t > 3.6 ? Math.max(0, (4.2 - gust.t) / .6) : 1) : 0, sway = calm.matches || !flying() ? 0 : .035 * Math.sin(S.t * 1.7) + (S.storm ? .05 * Math.sin(S.t * 3.1) : 0); wind = near(wind, push * .42 + sway, 5);
      const shake = calm.matches || !flying() ? 0 : (S.storm ? .16 : .04) * (gust ? 1.8 : 1); eye.x = near(eye.x, calm.matches ? 0 : -S.roll * .012 + shake * Math.sin(S.t * 7.3) * Math.sin(S.t * 1.9), 8); eye.y = near(eye.y, calm.matches ? 0 : S.nose * .012 + shake * Math.sin(S.t * 8.9), 8); lens[0] = near(lens[0], F.clamp(S.vs * .5, -.3, .3), 4); lens[1] = near(lens[1], F.clamp((S.beat - S.v) * .09, -.25, .25), 4);
      if (S.step === "down") { clear = near(clear, 1, calm.matches ? 60 : .7); if (!calm.matches && view === "cabin" && S.show && clock - (S.landed ??= clock) < 14) { wave = .5 - .5 * Math.cos((clock - S.landed) * 2.6); moving = true; } }
    }
    const want = GLASS.LIGHTS[state()], speed = calm.matches ? 60 : state() === "red" ? 4 : 1.8; for (const k in want) for (let i = 0; i < 3; i++) look.colours[k][i] = near(look.colours[k][i], want[k][i], speed); look.burn = view === "cabin" ? 1 : .05; look.eye = [eye.x, eye.y]; SOUND.fly(S, paused || !flying());
    return moving;
  };
  const frame = (now) => { raf = 0; const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60; last = now; let moving = false; for (let left = dt; left > 1e-4; left -= .034) moving = tick(Math.min(left, .034)) || moving;
    /* after a slow picture there is a pause as long as it was, so that a key finds the page free; a key ends the pause */
    const start = performance.now(), due = urgent || !moving || took < 60 || start - painted > took; if (due) { urgent = false; paint(); painted = performance.now(); took = painted - start; } const growing = !lit.hidden && !engine.soft && size.k < size.top && size.n < 40 && size.bad === 0; if (moving && !(paused && !growing) || growing || held.size || !due) raf = requestAnimationFrame(frame); else { last = 0; clearTimeout(rest); rest = setTimeout(finer, 250); } };
  /* When all is at rest: one last picture, as fine as a third of a second allows */
  let rest = 0; const finer = () => { if (raf || frozen || lit.hidden) return; const k = Math.min(size.most > 1 ? 1.5 : 1, size.k * Math.sqrt(300 / Math.max(took, 12))); if (k > size.k * 1.1) paint(k); };
  let urgent = false, took = 0, painted = 0; const wake = () => { urgent = true; clearTimeout(rest); if (!raf && !frozen) raf = requestAnimationFrame(frame); };
  new ResizeObserver(wake).observe(stage); slim.addEventListener("change", () => { plates = ""; light(chosen); });

  /* ---- sound: all of it made here, off until asked ---- */
  const SOUND = (() => {
    let a = null, on = false, wings, wind_, beat, master; const noise = () => { const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * .96 + (Math.random() * 2 - 1) * .2; d[i] = q; } const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    const filter = (type, f, q) => { const n = a.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }, gain = (v) => { const g = a.createGain(); g.gain.value = v; return g; };
    const open = () => { a = new AudioContext(); master = gain(.5); master.connect(a.destination); const n = noise(); wings = gain(0); const trem = gain(.5); beat = a.createOscillator(); beat.type = "sawtooth"; beat.frequency.value = 9; const deep = gain(.5); beat.connect(deep).connect(trem.gain); beat.start(); n.connect(filter("bandpass", 210, 1.1)).connect(trem).connect(wings).connect(master); wind_ = gain(0); n.connect(filter("bandpass", 620, .6)).connect(wind_).connect(master); };
    const note = (f, len, v = .12, type = "sine", later = 0) => { if (!on) return; const o = a.createOscillator(), g = gain(0), t = a.currentTime + later; o.type = type; o.frequency.value = f; g.gain.linearRampToValueAtTime(v, t + .01); g.gain.setValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len); };
    const to = (p, v, k = .15) => p.setTargetAtTime(v, a.currentTime, k);
    return { toggle() { on = !on; if (on && !a) open(); if (on) a.resume(); else { to(wings.gain, 0, .05); to(wind_.gain, 0, .05); setTimeout(() => { if (!on) a.suspend(); }, 300); } wake(); return on; }, start() { note(140, .5, .15, "triangle"); }, tick(f) { note(f, .14); note(f * 1.5, .2, .08, "sine", .08); }, radio() { for (let i = 0; i < 7; i++) note(420 + (i * 137) % 260, .09, .07, "square", i * .11); }, gust() { note(92, 1.4, .1, "triangle"); }, thud() { note(58, .4, .4, "triangle"); }, down() { [262, 330, 392, 523].forEach((f, i) => note(f, 1.3, .1, "sine", i * .16)); }, rest() { if (on) { to(wings.gain, 0); to(wind_.gain, 0); } },
      fly(S, off) { if (!on) return; to(wings.gain, off ? 0 : .16 + S.v * .05); to(beat.frequency, 4 + S.v * 1.8); to(wind_.gain, off ? 0 : (S.storm ? .32 : .1) + (S.gust ? .4 : 0)); } };
  })();

  light("auto"); look_("near"); words(); book(); $("go").focus({ preventScroll: true });
  /* For tests and captures, not part of the machine */
  return { get S() { return S; }, size, judge, look, tick, paint, get view_() { return view; }, get moving() { return raf !== 0; }, light, view: (v) => { autoView = false; look_(v); }, go, stick, names: (on) => { names = on; labels(); }, freeze: () => { frozen = true; clearTimeout(rest); cancelAnimationFrame(raf); raf = 0; }, cage: (m) => { cageBy = m; }, auto: (o) => { auto = o; }, set: (o) => { Object.assign(S, o); }, lens, sharp: (k) => { size.k = size.top = k; size.fixed = true; }, still: (o) => { if (o.wind !== undefined) wind = o.wind; if (o.clear !== undefined) clear = o.clear; }, settle: () => { words(); book(); for (let i = 0; i < 60; i++) for (const k in look.colours) look.colours[k] = [...GLASS.LIGHTS[state()][k]]; } };
})();
