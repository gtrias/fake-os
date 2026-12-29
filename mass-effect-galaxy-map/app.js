"use strict";
/* The map: four levels that zoom into each other, the cross that moves over them, the
   survey of a world, the wheel of answers and the codex. Rules and places are in trip.js,
   talks and codex in texts.js, the sky in sky.js, drawings in art.js.
   A point of the page and a point of the plane of the map are the same thing seen by two
   sides: project() and unproject(). window.SINGLADURA is for tests and captures. */
(function () {
  const T = window.TRIP, X = window.TEXTS, A = window.ART;
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = $("stage"), scene = $("scene"), pen = $("lines").getContext("2d"), sky = new window.SKY.Sky($("sky"));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => x * x * (3 - 2 * x);

  /* Durations in ms. Those marked with * were measured on the recording by the dossier. */
  const TIME = { approach: 2500 /* * */, loading: 4000 /* * */, zoom: 1000 /* * */, dark: 2500 /* * */, burst: 500 /* * */, ship: 2600, panel: 1800 /* * */, exit: 900 };

  const S = {
    page: "bridge", under: "bridge", cluster: "ropewalk", system: "hearth", world: "vesper", trip: T.fresh(),
    cursor: { x: 0, y: 0 }, aim: { x: 0, y: 0 }, aimTo: { x: 0, y: 0 }, hot: null, talk: null, survey: null, move: null, codex: { open: 0, id: "orders", seen: [] },
  };
  const view = { w: 1280, h: 720, u: 1, k: 1, f: 660, narrow: false };
  const keys = new Set();
  let now = 0, last = 0, pointer = null, touch = null, cam = null, quality = 1, fixed = false, slow = 0, painted = "", waiting = [];

  /* ---------- the visit is kept on the visitor's computer ---------- */
  function load() { try { const v = JSON.parse(window.localStorage.getItem("singladura")); if (v && T.system(v.trip.at)) { S.trip = { ...T.fresh(), ...v.trip }; S.codex.seen = v.seen; } } catch { /* no visit, or no storage */ } }
  function save() { try { window.localStorage.setItem("singladura", JSON.stringify({ trip: S.trip, seen: S.codex.seen })); } catch { /* private window */ } }

  /* ---------- sound: own synthesis, off by default ---------- */
  const sound = {
    on: false, box: null,
    tone(from, to, long, loud = .05, type = "sine", after = 0) {
      if (!this.on) return;
      const b = this.box, t = b.currentTime + after, o = b.createOscillator(), g = b.createGain();
      o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + long);
      o.connect(g); g.connect(b.destination); o.start(t); o.stop(t + long + .05);
    },
    hush(from, to, long, loud = .06) {
      if (!this.on) return;
      const b = this.box, t = b.currentTime, n = b.createBuffer(1, b.sampleRate * long, b.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = b.createBufferSource(), f = b.createBiquadFilter(), g = b.createGain(); s.buffer = n; f.type = "bandpass"; f.Q.value = 1.2;
      f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + long * .3); g.gain.linearRampToValueAtTime(0, t + long);
      s.connect(f); f.connect(g); g.connect(b.destination); s.start(t);
    },
    toggle() { this.on = !this.on; if (this.on) { this.box ??= new window.AudioContext(); this.box.resume(); this.tone(440, 660, .2); } $("sound").textContent = this.on ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", String(this.on)); },
    point() { this.tone(1250, 1180, .06, .03, "triangle"); }, enter() { this.hush(300, 1800, .8); this.tone(180, 360, .7, .05); }, back() { this.hush(1600, 260, .8); this.tone(360, 170, .7, .05); },
    press() { this.tone(700, 520, .08, .05, "triangle"); }, no() { this.tone(170, 150, .16, .06, "square"); }, jump() { this.tone(48, 90, 2.5, .16, "sawtooth"); this.hush(90, 700, 2.6, .1); }, burst() { this.hush(4000, 200, 1.4, .16); },
    good() { [523, 659, 784].forEach((f, i) => this.tone(f, f, .5, .05, "sine", i * .12)); }, echo(e) { this.tone(260 + 700 * e, 240 + 700 * e, .09, .02 + .05 * e); },
  };

  /* ---------- the camera ---------- */
  /* Where the eye stands for each point it looks at; one unit above the plane. Read on ns16
     125, 130, 135 (galaxy), 143, 147 (cluster), 345, 352 (system). */
  const RIGS = {
    galaxy: { eye: (a) => [.75 * a.x - .13, -1.8 + .2 * (a.y + .85)], drop: 25, start: [.05, -.82], box: [-1.35, 1.6, -1.35, .7], reach: [.75, .55], ring: .057, line: .0052, speed: .8 },
    cluster: { eye: (a) => [.3 * a.x, -.97 + .22 * a.y], drop: 3, start: [0, 0], box: [-1, 1, -.62, 1], reach: [.5, .5], ring: .052, line: .007, speed: .7 },
    system: { eye: (a) => [.3 * a.x, -1.76 + .3 * a.y], drop: -10, start: [.36, -.05], box: [-1.6, 1.6, -1, 1.6], reach: [1, .95], ring: .075, line: .009, speed: 1 },
  };
  /* The turns are worked out once for each camera; project() runs hundreds of times in a frame. */
  const lensOf = (eye, yaw, pitch, middle) => ({ eye, yaw, pitch, focal: view.f, middle, cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch) });
  function camera(page, aim) {
    const rig = RIGS[page], [ex, ey] = rig.eye(aim), dx = aim.x - ex, dy = aim.y - ey;
    return lensOf([ex, ey, 1], Math.atan2(dx, dy), Math.atan2(1, Math.hypot(dx, dy)) - Math.atan(rig.drop / 661), [view.w / 2, view.h * (view.narrow ? .45 : .5)]);
  }
  /* The hologram on the bridge: the same galaxy, seen whole. */
  const hologram = () => lensOf([0, -1.56, 1.86], 0, .873, [view.w / 2, view.h * .5 - 75 * view.u]);

  function project(c, x, y) {
    const dx = x - c.eye[0], dy = y - c.eye[1], r = dx * c.cy - dy * c.sy, g = dx * c.sy + dy * c.cy;
    const z = g * c.cp + c.eye[2] * c.sp, up = g * c.sp - c.eye[2] * c.cp, d = Math.max(z, .02);
    return { x: c.middle[0] + c.focal * r / d, y: c.middle[1] - c.focal * up / d, z };
  }
  function unproject(c, px, py) {
    const qx = (px - c.middle[0]) / c.focal, qy = (c.middle[1] - py) / c.focal, g = c.cp + qy * c.sp, u = Math.min(-.12, -c.sp + qy * c.cp), t = -c.eye[2] / u;
    return { x: c.eye[0] + t * (qx * c.cy + g * c.sy), y: c.eye[1] + t * (-qx * c.sy + g * c.cy) };
  }

  /* ---------- what lies on each level ---------- */
  /* Orbits keep their order, not their scale: a map with true distances would be empty. */
  function orbit(s, i) { const n = s.worlds.length; return n === 1 ? .8 : .42 + (i / (n - 1)) * (n === 2 ? .7 : 1); }
  /* Beside its sun or behind it: in front it would lie under the buttons. */
  const angle = (w) => ((w.seed * 137.5) % 210 - 15) / 57.296;
  function places(page = S.page) {
    if (page === "galaxy") return T.CLUSTERS.map((c) => ({ id: c.id, name: c.name, x: c.at[0], y: c.at[1], ship: T.system(S.trip.at).cluster === c.id }));
    if (page === "cluster") return T.SYSTEMS.filter((s) => s.cluster === S.cluster).map((s) => ({ id: s.id, name: s.name, x: s.at[0], y: s.at[1], ship: S.trip.at === s.id }));
    if (page === "system") { const s = T.system(S.system); return s.worlds.map((w, i) => ({ id: w.id, name: w.name, x: orbit(s, i) * Math.cos(angle(w)), y: orbit(s, i) * Math.sin(angle(w)), r: orbit(s, i), ship: S.trip.near === w.id, world: w })); }
    return [];
  }
  const width = (text, size) => { pen.font = size + 'px "Singladura Text", sans-serif'; return pen.measureText(text).width; };
  /* Ring and flag of a place, in pixels of the page. */
  function spot(p) {
    const u = Math.max(view.u, view.narrow ? .8 : .72), at = project(cam, p.x, p.y), size = 19 * u, ring = RIGS[S.page].ring * view.f / Math.max(at.z, .1);
    const hot = p.id === S.hot, h = 26 * u, w = Math.max(width(p.name, size) + 48 * u, (hot ? 180 : 142) * (view.narrow ? .8 : 1) * u);
    let left = at.x + (p.ship && S.page === "galaxy" ? 56 : hot ? 79 : 63) * u, top = at.y - (p.ship && S.page === "galaxy" ? 28 : hot ? 72 : 36) * u, flip = false;
    if (left + w > view.w - 6) { flip = true; left = at.x - (hot ? 79 : 63) * u - w; if (left < 4) left = clamp(at.x - w / 2, 4, view.w - w - 4); }
    return { ...p, at, ring, u, size, flag: { left, top, w: w + (hot ? 12 * u : 0), h, flip }, hot, shown: hot || S.page === "galaxy" };
  }
  function pick(x, y, near = 24) {
    let best = null, least = 1e9;
    for (const p of places()) { const s = spot(p), d = Math.hypot(s.at.x - x, s.at.y - y), inFlag = s.shown && s.at.x > -20 && s.at.x < view.w + 20 && x > s.flag.left && x < s.flag.left + s.flag.w && y > s.flag.top && y < s.flag.top + s.flag.h, r = Math.max(near * Math.max(view.u, .8), s.ring * 1.15); if (inFlag && r < least) { best = p; least = r; } if (d < r && d < least) { best = p; least = d; } }
    return best;
  }

  /* ---------- words round the map ---------- */
  function sentence() {
    const hot = S.hot, t = S.trip;
    if (S.survey) return S.survey.say;
    if (S.page === "galaxy") { if (!hot) return view.narrow ? "Drag the map. Tap a cluster to point at it." : "Point at a cluster to see its suns."; const c = T.cluster(hot), n = T.SYSTEMS.filter((s) => s.cluster === hot).length; return `${c.name}: ${n} systems. ${T.system(t.at).cluster === hot ? "You are here." : ""}`; }
    if (S.page === "cluster") { if (!hot) return T.cluster(S.cluster).note; const s = T.system(hot), c = T.cost(t.at, hot); return `${T.sunLine(s)}. ${c === 0 ? "You are here." : c === 1 ? "One cell away." : c + " cells away."}${c > t.fuel ? " Too far for this tank." : ""}`; }
    if (S.page === "system") { const s = T.system(S.system); if (!hot) return T.sunLine(s) + "."; const w = T.world(hot), i = s.worlds.indexOf(w); return (w.type === "station" ? "Home." : (i === s.worlds.length - 1 && s.worlds.length > 1 ? "Outermost world" : i === 0 && s.worlds.length > 1 ? "Innermost world" : "World " + (i + 1)) + (w.type === "gas" ? ", a gas giant." : ".")) + (t.surveyed.includes(hot) ? " Surveyed." : t.skimmed.includes(hot) ? " Skimmed." : ""); }
    if (S.page === "planet") { const d = T.work(t, S.world); return d.why || ""; }
    return "";
  }
  const signed = (n) => (n > 0 ? "+" + n : "−" + -n);
  /* What each of the four buttons does now: [words, action, allowed]. */
  function buttons() {
    const t = S.trip, none = ["", null];
    if (S.talk) return { x: none, a: ["Say it", () => say()], y: none, b: S.talk.node === "found" || S.talk.node === "heard" || S.talk.node === "dry" ? none : ["Leave", () => hangUp()] };
    if (S.survey) return { x: ["Call it off", () => dropSurvey()], a: ["Mark", () => mark(), S.survey.echo >= .9], y: none, b: none };
    if (S.page === "bridge") return { x: ["Codex", () => codex(true)], a: ["Open map", () => openMap()], y: ["Pilot", () => talk("call")], b: none };
    if (S.page === "codex") return { x: ["Mark all read", () => { S.codex.seen = X.CODEX.flatMap((g) => g.entries.map((e) => e.id)); save(); listCodex(); }], a: none, y: none, b: ["Close", () => codex(false)] };
    const call = ["Pilot", () => talk("call")], exit = ["Exit", () => leave()];
    if (S.page === "galaxy") return { x: none, a: S.hot ? ["Look", () => enter()] : none, y: call, b: exit };
    const out = ["Zoom Out", () => zoomOut()];
    if (S.page === "cluster") { const c = S.hot ? T.cost(t.at, S.hot) : 0; return { x: out, a: !S.hot ? none : c ? ["Travel  " + signed(-c), () => enter(), c <= t.fuel] : ["Look", () => enter()], y: call, b: exit }; }
    if (S.page === "system") return { x: out, a: S.hot ? ["Approach", () => enter()] : none, y: call, b: exit };
    if (S.page === "planet") { const d = T.work(t, S.world); return { x: out, a: S.world === "hinge" && t.found && !t.end ? ["Answer her", () => talk("found")] : d.act ? [(d.act === "skim" ? "Skim  " : "Survey  ") + signed(d.cells), () => (d.act === "skim" ? skim() : startSurvey())] : none, y: call, b: exit }; }
    return { x: none, a: none, y: none, b: none };
  }

  /* The keys work from inside the map. When a change of screen takes away what had the focus, or shows a new level, the map takes it,
     and the next Tab goes to the first thing in it. The bar at the top keeps its own. Only called on such changes:
     a focus that left by Tab must not be pulled back. */
  function hold(fresh) { const a = document.activeElement; if (!a || a === document.body || stage.contains(a) && (fresh || a.disabled || a.closest("[hidden]"))) stage.focus({ preventScroll: true }); }
  function setText(id, text) { const e = $(id); if (e.textContent !== text) e.textContent = text; }
  function words() {
    const all = busy() ? { x: ["", null], a: ["", null], y: ["", null], b: ["", null] } : buttons();
    for (const k of "xayb") { const [text, , allowed = true] = all[k], b = $("b-" + k), label = b.children[k === "x" || k === "a" ? 0 : 1]; if (label.textContent !== text) label.textContent = text; const off = !text || !allowed; if (off !== b.disabled) { b.disabled = off; if (off && b === document.activeElement) hold(); } b.title = text ? `${text.trim()} (key ${k.toUpperCase()})` : ""; }
    $("bar").toggleAttribute("data-a", Boolean(all.a[0])); $("bar").toggleAttribute("data-y", Boolean(all.y[0]));
    setText("under", busy() ? "" : sentence());
    const n = S.trip.fuel, use = !busy() && S.page === "cluster" && S.hot ? T.cost(S.trip.at, S.hot) : 0, cells = $("cells");
    [...cells.children].forEach((c, i) => { const cls = i < n - use ? "on" : i < n && use <= n ? "use" : ""; if (c.className !== cls) c.className = cls; }); setText("count", String(n));
    setText("help", S.talk || S.page === "codex" || S.page === "end" || busy() ? "" : S.survey ? "Mouse or arrows move the cross" : S.page === "bridge" ? "Enter opens the map" : S.page === "planet" ? "Arrows scroll the text" : "Mouse or arrows move the cross · Tab jumps · Enter goes in");
  }
  function titles() {
    const name = { bridge: "Bridge", galaxy: "Our Galaxy", cluster: T.cluster(S.cluster).name, system: T.system(S.system).name, planet: T.world(S.world).name, codex: "Codex", transit: "", end: "" }[S.page];
    setText("title", name); $("title").className = name.length > 13 ? "long" : "";
    stage.setAttribute("data-level", S.page); stage.toggleAttribute("data-talk", Boolean(S.talk)); stage.toggleAttribute("data-survey", Boolean(S.survey));
    $("bar").hidden = S.page === "end" || S.page === "transit" || Boolean(S.talk); $("head").hidden = S.page === "end" || S.page === "transit"; $("codex").hidden = S.page !== "codex"; $("end").hidden = S.page !== "end"; $("tag").hidden = S.page !== "bridge" || Boolean(S.talk) || Boolean(S.move);
    $("tab-map").setAttribute("aria-selected", String(!S.talk && RIGS[S.page] !== undefined || S.page === "planet" && !S.talk)); $("tab-codex").setAttribute("aria-selected", String(S.page === "codex")); $("tab-talk").setAttribute("aria-selected", String(Boolean(S.talk))); hold();
  }

  /* Buttons that only the keyboard and readers use, one for each place. */
  function listPlaces() {
    const box = $("places"); while (box.firstChild) box.removeChild(box.firstChild); hold();
    if (!RIGS[S.page] || S.talk) return;
    for (const p of places()) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = p.name; b.setAttribute("data-place", p.id);
      b.addEventListener("focus", () => { if (!hurry()) return; pointer = null; setHot(p.id); S.cursor = { x: p.x, y: p.y }; S.aimTo = { x: p.x, y: p.y }; });
      b.addEventListener("click", () => { setHot(p.id); act("a"); });
      box.appendChild(b);
    }
  }
  function setHot(id) { if (S.hot === id) return; S.hot = id; if (id) sound.point(); painted = ""; }

  /* ---------- moving between levels ---------- */
  const busy = () => S.move !== null;
  const later = (ms, run) => waiting.push([now + ms, run]);
  /* A move is a list of steps; each has a length, a drawing for its share of time, and what happens at its end. */
  function start(steps) { if (calm) { for (const s of steps) if (s.end) s.end(); settle(); return; } S.move = { steps, i: 0, since: now }; titles(); }
  function settle() { S.move = null; veil(0); lens(1, 0, null); titles(); words(); }
  function skip() { const m = S.move; if (!m || !m.steps.some((s) => s.skip)) return; for (let i = m.i; i < m.steps.length; i++) if (m.steps[i].end) m.steps[i].end(); settle(); }
  /* Once the new level is there, the next press does not wait for the picture to settle. */
  function hurry() { const m = S.move; if (m && m.i === m.steps.length - 1 && !m.steps[m.i].end) settle(); return !busy(); }
  function veil(x, white) { const v = $("veil"); v.style.opacity = x; v.style.background = white ? "#fff" : "#000"; }
  function lens(scale, blur, at) { scene.style.transform = scale === 1 ? "" : `scale(${scale.toFixed(3)})`; scene.style.filter = blur > .2 ? `blur(${(blur * view.u).toFixed(1)}px)` : ""; if (at) scene.style.transformOrigin = `${at.x.toFixed(0)}px ${at.y.toFixed(0)}px`; }

  function show(page) {
    S.page = page; S.hot = null; painted = ""; const rig = RIGS[page];
    if (rig) { const from = page === "galaxy" && S.from ? T.cluster(S.from).at : page === "cluster" && S.from ? T.system(S.from).at : rig.start; S.cursor = { x: from[0], y: from[1] }; S.aim = { ...S.cursor }; S.aimTo = { ...S.cursor }; cam = camera(page, S.aim); }
    S.from = null; hold(true); titles(); listPlaces(); $("panel").hidden = page !== "planet" || Boolean(S.talk); if (page === "planet") { S.trip.near = S.world; fillPanel(); } words(); if (pointer) follow();
  }
  /* In: the picture runs into the place and loses focus; the name changes first, then the picture (ns16 141). */
  function zoom(way, change, at) {
    way === "in" ? sound.enter() : sound.back(); $("panel").hidden = true;
    const half = TIME.zoom / 2;
    start([
      { ms: half * .55, draw: (p) => lens(way === "in" ? 1 + 1.1 * p * p : 1, 6 * p * p, at), end: () => {} },
      { ms: half * .45, draw: (p) => { lens(way === "in" ? 2.1 + 1.9 * p : 1 + .1 * p, 6 + 16 * p, at); }, end: change },
      { ms: half, draw: (p) => lens(way === "in" ? 1.12 - .12 * ease(p) : 1 + 1.3 * (1 - ease(p)) ** 2, 22 * (1 - p), way === "in" ? { x: view.w / 2, y: view.h / 2 } : at) },
    ]);
  }
  function enter() {
    const id = S.hot; if (!id) return;
    const p = places().find((q) => q.id === id), at = project(cam, p.x, p.y);
    if (S.page === "galaxy") zoom("in", () => { S.cluster = id; show("cluster"); }, at);
    else if (S.page === "cluster") { if (T.cost(S.trip.at, id) === 0) zoom("in", () => { S.system = id; show("system"); }, at); else jump(id); }
    else if (S.page === "system") zoom("in", () => { S.world = id; show("planet"); }, at);
  }
  function zoomOut() {
    const c = { x: view.w / 2, y: view.h / 2 };
    if (S.page === "planet") zoom("out", () => show("system"), c);
    else if (S.page === "system") zoom("out", () => { S.from = S.system; show("cluster"); }, c);
    else if (S.page === "cluster") zoom("out", () => { S.from = S.cluster; show("galaxy"); }, c);
  }
  /* The jump: dark, a white burst, the ship, and the new system. */
  function jump(id) {
    if (!T.travel(S.trip, id)) { sound.no(); return; }
    save(); sound.jump(); const at = { x: view.w / 2, y: view.h / 2 };
    start([
      { ms: 260, draw: (p) => { veil(p); lens(1 + p, 12 * p, at); }, skip: true, end: () => { lens(1, 0); S.page = "transit"; S.hot = null; titles(); listPlaces(); } },
      { ms: TIME.dark - 260, draw: () => veil(1), skip: true, end: () => sound.burst() },
      { ms: TIME.burst, draw: (p) => veil(p < .3 ? 1 : 1 - ((p - .3) / .7) ** 2, true), skip: true },
      { ms: TIME.ship, draw: (p) => { S.fly = p; veil(clamp((p - .9) * 10, 0, 1)); painted = ""; }, skip: true, end: () => { S.system = id; S.cluster = T.system(id).cluster; show("system"); check(); } },
      { ms: 400, draw: (p) => { veil(1 - p); lens(1 + .2 * (1 - p), 8 * (1 - p), at); } },
    ]);
  }
  function openMap() {
    sound.enter(); const at = { x: view.w / 2, y: view.h * .5 - 75 * view.u }, t = S.trip;
    setText("subs", ""); S.system = t.at; S.cluster = T.system(t.at).cluster;
    const land = () => { if (t.near) { S.world = t.near; show("planet"); } else show("system"); };
    start([
      { ms: TIME.approach, draw: (p) => { lens(1 + 1.9 * ease(p), 0, at); veil(clamp((p - .86) / .14, 0, 1)); }, skip: true },
      { ms: TIME.loading, draw: () => { veil(1); S.loading = true; painted = ""; }, skip: true, end: () => { S.loading = false; lens(1, 0); land(); } },
      { ms: 300, draw: (p) => veil(1 - p) },
    ]);
  }
  function leave() { sound.back(); dropSurvey(true); start([{ ms: TIME.exit, draw: (p) => { veil(p); lens(1, 8 * p); }, end: () => { lens(1, 0); show("bridge"); } }, { ms: 400, draw: (p) => veil(1 - p) }]); }

  /* ---------- a world ---------- */
  function para(box, text, cls) { const p = document.createElement("p"); p.textContent = text; if (cls) p.className = cls; box.appendChild(p); }
  function fillPanel() {
    const w = T.world(S.world), s = T.system(S.system), box = $("text"), t = S.trip; while (box.firstChild) box.removeChild(box.firstChild);
    if (t.surveyed.includes(w.id)) { para(box, w.find, "found"); if (w.buoy) para(box, "Her note: “" + T.NOTES[w.buoy].text + "”", "note"); }
    if (t.skimmed.includes(w.id)) para(box, "Three cells of hydrogen on board. The scoops smell of ammonia.", "found");
    para(box, w.text);
    const list = document.createElement("dl"); for (const [k, v] of T.facts(w.id)) { const d = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd"); a.textContent = k; b.textContent = v; d.appendChild(a); d.appendChild(b); list.appendChild(d); } box.appendChild(list);
    box.scrollTop = 0;
    const c = $("view"), p = c.getContext("2d"); p.drawImage(w.type === "station" ? sky.rim() : sky.view(w, s), 0, 0, 512, 256); c.setAttribute("aria-label", w.type === "station" ? "The inside of the wheel: moss, lamps and roofs that curve up on both sides." : "The ground of " + w.name + ", as the ship’s lens sees it.");
    if (w.buoy && t.surveyed.includes(w.id)) { p.fillStyle = "#1c1410"; p.fillRect(388, 150, 14, 46); p.fillStyle = "#c86c30"; p.fillRect(391, 152, 8, 40); const g = p.createRadialGradient(395, 142, 0, 395, 142, 34); g.addColorStop(0, "#fff8d0"); g.addColorStop(.2, "#ffd878a0"); g.addColorStop(1, "#ffd87800"); p.fillStyle = g; p.fillRect(360, 108, 70, 70); }
    if (w.here && t.surveyed.includes(w.id)) A.probe(p, 372, 208, 74);
    const panel = $("panel"); panel.className = ""; if (!calm) { void panel.offsetWidth; panel.className = "opening"; later(TIME.panel, () => { panel.className = ""; slider(); }); } slider();
  }
  function slider() { const b = $("text"), all = b.scrollHeight || 1, bar = $("slide"); bar.style.setProperty("--part", clamp(b.clientHeight / all, .1, 1)); bar.style.setProperty("--from", b.scrollTop / all); bar.hidden = b.clientHeight >= all - 1; }
  function skim() { if (!T.skim(S.trip, S.world)) return; save(); sound.hush(200, 1200, 1.2, .1); sound.good(); fillPanel(); words(); }

  /* The survey: the ship pulls back, and the echo grows as the cross comes near the thing. */
  function startSurvey() {
    const seed = T.world(S.world).seed, r = (n) => ((seed * n) % 97) / 97;
    S.survey = { spot: view.narrow ? [.14 + .6 * r(31), .47 + .2 * r(53)] : [.1 + .42 * r(31), .56 + .2 * r(53)], x: .5, y: view.narrow ? .5 : .52, echo: 0, since: now, say: "", beep: 0 };
    $("panel").hidden = true; sound.press(); titles(); listen(); words(); painted = "";
  }
  /* 1 at the spot, about .5 a fifth of the window away. */
  function listen() { const v = S.survey, d = Math.hypot((v.x - v.spot[0]) * view.w, (v.y - v.spot[1]) * view.h) / Math.min(view.w * .62, view.h); v.echo = Math.min(1, 1.03 * Math.exp(-3.2 * Math.max(0, d - .012))); v.say = v.echo >= .9 ? "There. Mark it." : `Echo ${Math.round(v.echo * 100)}%. ${v.echo > .6 ? "Close." : v.echo > .3 ? "Something metal, or something odd." : "Move the cross over the ground."}`; }
  function mark() {
    if (S.survey.echo < .9) { sound.no(); return; }
    S.survey = null; T.survey(S.trip, S.world); save(); sound.good(); const w = T.world(S.world);
    if (w.buoy) S.codex.seen = S.codex.seen.filter((id) => id !== "notes");
    save(); $("panel").hidden = false; titles(); fillPanel(); painted = ""; words();
    if (w.here) later(calm ? 0 : 3400, () => { if (S.page === "planet" && !S.talk) talk("found"); }); else check();
  }
  function dropSurvey(quiet) { if (!S.survey) return; S.survey = null; painted = ""; if (!quiet) { $("panel").hidden = false; titles(); words(); } }
  function check() { if (T.adrift(S.trip)) later(calm ? 0 : 5000, () => { if (T.adrift(S.trip) && !S.talk && !busy()) { if (S.page === "codex") codex(false); talk("dry"); } }); }

  /* ---------- the wheel ---------- */
  const SEATS = { r0: [82, -34], r1: [98, -1.5], r2: [92, 32], l0: [78, -34], l1: [92, -1.5], l2: [87, 32] };
  function answers() { const n = X.TALKS[S.talk.node], o = {}; n.r.forEach((a, i) => a && (o["r" + i] = a)); n.l.forEach((a, i) => a && (o["l" + i] = a)); return o; }
  function talk(node) {
    if (S.page === "codex") codex(false); dropSurvey(true);
    if (node === "back") node = S.trip.jumps || S.talk.from === "call" ? "call" : "hello";
    S.talk = { node, from: S.talk ? S.talk.from : node, pick: "r1", since: now }; if (!answers().r1) S.talk.pick = Object.keys(answers())[0];
    $("panel").hidden = true; setText("subs", "Bruna: " + X.TALKS[node].say(S.trip)); titles(); listPlaces(); painted = "";
    const box = $("wheel"); while (box.firstChild) box.removeChild(box.firstChild); box.hidden = false;
    for (const k of ["l0", "l1", "l2", "r0", "r1", "r2"]) {
      const a = answers()[k]; if (!a) continue;
      const b = document.createElement("button"); b.type = "button"; b.textContent = a[0]; b.className = k[0]; b.setAttribute("data-seat", k); b.style.setProperty("--x", SEATS[k][0]);
      b.addEventListener("pointerenter", () => choose(k)); b.addEventListener("focus", () => choose(k)); b.addEventListener("click", () => { choose(k); say(); }); box.appendChild(b);
    }
    seat(); choose(S.talk.pick, true); words(); hold();
  }
  function seat() { for (const b of $("wheel").children) { const k = b.getAttribute("data-seat"), at = wheelAt(); b.style.top = at.y + (view.narrow ? 62 + 46 * Number(k[1]) : SEATS[k][1] * at.u) + "px"; } }
  const wheelAt = () => (view.narrow ? { x: view.w / 2, y: view.h - 190, u: 1.05 } : { x: view.w / 2 + 1.8 * view.u, y: view.h - 80 * view.u, u: view.u });
  function choose(k, quiet) { if (!S.talk || !answers()[k]) return; if (S.talk.pick !== k && !quiet) sound.point(); S.talk.pick = k; for (const b of $("wheel").children) b.toggleAttribute("data-on", b.getAttribute("data-seat") === k); painted = ""; }
  function hangUp() { S.talk = null; $("wheel").hidden = true; setText("subs", ""); titles(); listPlaces(); $("panel").hidden = S.page !== "planet"; painted = ""; words(); if (S.page === "bridge") brief(); }
  function say() {
    const next = answers()[S.talk.pick][1]; sound.press();
    if (next === "bye") hangUp(); else if (next === "go") { hangUp(); if (S.page === "bridge") openMap(); }
    else if (next === "tow") { T.tug(S.trip); save(); S.talk = null; $("wheel").hidden = true; setText("subs", ""); S.system = "hearth"; S.cluster = "ropewalk"; S.world = "vesper"; show("planet"); if (!calm) start([{ ms: 1200, draw: (p) => veil(1 - ease(p)) }]); }
    else if (next.startsWith("end:")) finish(next.slice(4)); else talk(next);
  }
  function finish(how) {
    S.trip.end = how; save(); S.talk = null; $("wheel").hidden = true; setText("subs", ""); S.page = "end"; titles(); sound.good();
    const c = $("shore").getContext("2d"), t = S.trip; c.drawImage(sky.view(T.world("hinge"), T.system("latch"), 1024), 0, 0); if (how !== "home") A.probe(c, 800, 372, 150);
    const box = $("closing"); while (box.firstChild) box.removeChild(box.firstChild); for (const l of X.ENDS[how]) para(box, l);
    para(box, `${t.spent} cells used, ${t.jumps} jumps, ${t.surveyed.length} worlds surveyed, ${t.notes.length} of 4 notes${t.tugs ? ", " + t.tugs + (t.tugs === 1 ? " tow" : " tows") : ""}.`);
    if (!calm) start([{ ms: 1600, draw: (p) => veil(1 - ease(p)), end: () => $("again").focus() }]); else $("again").focus();
  }
  function restart() { S.trip = T.fresh(); S.codex = { open: 0, id: "orders", seen: [] }; save(); S.system = "hearth"; S.cluster = "ropewalk"; S.world = "vesper"; show("bridge"); talk("hello"); }

  /* ---------- the codex ---------- */
  function codex(open) {
    hold(true);
    if (open) { if (S.talk) hangUp(); dropSurvey(true); if (S.page !== "codex") S.under = S.page === "end" ? "bridge" : S.page; S.page = "codex"; $("panel").hidden = true; if (S.codex.seen.includes("orders") && !S.codex.seen.includes("notes")) { S.codex.open = 0; S.codex.id = "notes"; } titles(); listPlaces(); listCodex(); readCodex(); setText("subs", ""); sound.press(); words(); }
    else if (S.page === "codex") { S.page = S.under; painted = ""; titles(); listPlaces(); $("panel").hidden = S.page !== "planet"; if (S.page === "planet") fillPanel(); if (S.page === "bridge") brief(); sound.press(); words(); }
  }
  function listCodex() {
    const box = $("entries"), mine = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-row"); while (box.firstChild) box.removeChild(box.firstChild);
    X.CODEX.forEach((g, i) => {
      const open = S.codex.open === i, b = document.createElement("button"); b.type = "button"; b.className = "group"; b.textContent = g.name; b.setAttribute("aria-expanded", String(open)); b.setAttribute("data-row", "g" + i); if (!open && g.entries.some((e) => !S.codex.seen.includes(e.id))) b.className += " new";
      b.addEventListener("click", () => { S.codex.open = open ? -1 : i; if (!open) S.codex.id = g.entries[0].id; listCodex(); readCodex(); sound.press(); }); box.appendChild(b);
      if (open) for (const e of g.entries) { const n = document.createElement("button"); n.type = "button"; n.className = "entry" + (S.codex.seen.includes(e.id) || e.id === S.codex.id ? "" : " new"); n.textContent = e.name; n.setAttribute("data-row", e.id); n.setAttribute("aria-current", String(e.id === S.codex.id)); n.addEventListener("click", () => { S.codex.id = e.id; listCodex(); readCodex(); sound.press(); }); box.appendChild(n); }
    });
    markRow(); if (mine) for (const b of box.children) if (b.getAttribute("data-row") === mine) b.focus();
  }
  /* The bright end of the bar, at the edge of the page. */
  function markRow() { const box = $("entries"), row = [...box.children].find((b) => b.getAttribute("aria-current") === "true"), m = $("mark"); m.hidden = !row; if (row) { const y = row.getBoundingClientRect().top - $("codex").getBoundingClientRect().top; m.style.top = y + "px"; m.hidden = y < 170 * view.u || y > 600 * view.u; } }
  function readCodex() {
    const e = X.CODEX.flatMap((g) => g.entries).find((x) => x.id === S.codex.id), box = $("entry"); while (box.firstChild) box.removeChild(box.firstChild);
    for (const l of typeof e.text === "function" ? e.text(S.trip) : e.text) para(box, l); box.scrollTop = 0;
    A.picture(e.picture, $("art").getContext("2d")); $("art").setAttribute("aria-label", "Drawing: " + e.name); if (!S.codex.seen.includes(e.id)) S.codex.seen.push(e.id); save();
  }
  function rowMove(by) { const rows = [...$("entries").children], i = rows.findIndex((b) => b === document.activeElement), at = i < 0 ? rows.findIndex((b) => b.getAttribute("data-row") === S.codex.id) : i, b = rows[clamp(at + by, 0, rows.length - 1)]; if (!b) return; b.focus(); if (b.className.startsWith("entry")) b.click(); }

  /* ---------- hands ---------- */
  function act(k) { if (busy() && !hurry()) { skip(); return; } if (S.page === "end") { if (k === "a") restart(); if (k === "b" || k === "x") { S.page = "planet"; show("planet"); } return; } const [text, run, allowed = true] = buttons()[k]; if (!text) return; if (!allowed) { sound.no(); return; } sound.press(); run(); words(); }
  const ARROWS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  function turnWheel([x, y]) { const all = answers(), side = S.talk.pick[0], row = Number(S.talk.pick[1]); if (x) { const want = x > 0 ? "r" : "l"; if (want !== side) for (const i of [row, 1, 0, 2]) if (all[want + i]) return choose(want + i); return; } for (let i = row - y; i >= 0 && i < 3; i -= y) if (all[side + i]) return choose(side + i); }
  function keydown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, on = e.target && e.target.tagName === "BUTTON", inBar = e.target && e.target.closest && e.target.closest(".site-bar");
    if (k === "F1" || k === "F2" || k === "F3") { e.preventDefault(); tab(k); return; }
    if (inBar) return; /* the bar keeps its own keys */
    if (busy()) { if (!(k === "Enter" || k === " " || k === "Escape" || k === "Backspace" || /^[axyb]$/i.test(k))) return; if (!hurry()) { e.preventDefault(); skip(); return; } }
    if (k in ARROWS) {
      e.preventDefault();
      if (S.talk) { if (!e.repeat) { turnWheel(ARROWS[k]); for (const b of $("wheel").children) if (b === document.activeElement) stage.focus(); } }
      else if (S.page === "codex") { if (document.activeElement === $("entry")) $("entry").scrollTop -= ARROWS[k][1] * 48; else if (ARROWS[k][1]) rowMove(-ARROWS[k][1]); }
      else if (S.page === "planet" && !S.survey) { $("text").scrollTop -= ARROWS[k][1] * 52; slider(); }
      else if (RIGS[S.page] || S.survey) { if (on) stage.focus(); pointer = null; keys.add(k); }
      return;
    }
    if (k === "Escape") { if (S.talk) act("b"); else if (S.page === "codex") codex(false); else if (S.page === "galaxy") act("b"); else act("x"); return; }
    if ((k === "Enter" || k === " ") && !on) { e.preventDefault(); act("a"); return; }
    if (k === "Backspace") { act("x"); return; }
    const l = k.toLowerCase(); if ("axyb".includes(l) && l.length === 1) { act(l); return; }
    if (l === "c") codex(S.page !== "codex");
  }
  function tab(k) {
    if (busy()) return;
    if (S.page === "end") show("planet");
    if (k === "F3") codex(S.page !== "codex");
    else if (k === "F2") { if (!S.talk) talk("call"); }
    else { if (S.talk && !X.TALKS[S.talk.node].forced) hangUp(); if (S.page === "codex") codex(false); if (S.page === "bridge") openMap(); }
  }
  const spotOf = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function follow() {
    if (!pointer || busy() || !cam) return;
    if (S.survey) { S.survey.x = clamp(pointer.x / view.w, 0, 1); S.survey.y = clamp(pointer.y / view.h, 0, 1); listen(); return; }
    const rig = RIGS[S.page]; if (!rig || S.talk) return;
    const mx = pointer.x / view.w * 2 - 1, my = 1 - pointer.y / view.h * 2;
    S.aimTo = { x: clamp(rig.start[0] + mx * rig.reach[0], rig.box[0], rig.box[1]), y: clamp(rig.start[1] + my * rig.reach[1], rig.box[2], rig.box[3]) };
    const hit = pick(pointer.x, pointer.y); setHot(hit ? hit.id : null); S.cursor = hit ? { x: hit.x, y: hit.y } : unproject(cam, pointer.x, pointer.y);
  }
  function wire() {
    scene.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") {
        if (!touch || busy()) return; const p = spotOf(e); if (Math.hypot(p.x - touch.x, p.y - touch.y) > 9) touch.moved = true;
        if (S.survey) { pointer = { x: p.x, y: p.y - 34 }; follow(); pointer = null; } else if (touch.moved && RIGS[S.page]) { const a = unproject(cam, touch.px, touch.py), b = unproject(cam, p.x, p.y), box = RIGS[S.page].box; S.cursor = { x: clamp(S.cursor.x + a.x - b.x, box[0], box[1]), y: clamp(S.cursor.y + a.y - b.y, box[2], box[3]) }; S.aimTo = { ...S.cursor }; nearCursor(); }
        touch.px = p.x; touch.py = p.y; return;
      }
      pointer = spotOf(e); follow();
    });
    scene.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") { const p = spotOf(e); touch = { ...p, px: p.x, py: p.y, moved: false }; if (S.survey) { pointer = { x: p.x, y: p.y - 34 }; follow(); pointer = null; } } });
    scene.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "touch" || !touch) return; const tap = !touch.moved, p = spotOf(e); touch = null; if (busy()) { skip(); return; }
      if (!tap || S.survey || !RIGS[S.page]) return; const hit = pick(p.x, p.y, 34);
      if (hit && hit.id === S.hot) act("a"); else if (hit) { setHot(hit.id); S.cursor = { x: hit.x, y: hit.y }; S.aimTo = { ...S.cursor }; words(); }
    });
    scene.addEventListener("pointercancel", () => { touch = null; }); scene.addEventListener("pointerleave", () => { pointer = null; });
    scene.addEventListener("click", (e) => { if (e.pointerType === "touch") return; if (busy()) { skip(); return; } pointer = spotOf(e); follow(); if (S.page === "bridge" && !S.talk) act("a"); else if (S.survey || S.hot) act("a"); });
    scene.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!busy()) act("x"); });
    scene.addEventListener("wheel", (e) => { if (busy() || S.talk || S.survey || Math.abs(e.deltaY) < 20) return; e.preventDefault(); act(e.deltaY > 0 ? "x" : S.page === "planet" ? "" : "a"); }, { passive: false });
    window.addEventListener("keydown", keydown); window.addEventListener("keyup", (e) => keys.delete(e.key)); window.addEventListener("blur", () => keys.clear()); window.addEventListener("resize", resize);
    for (const k of "xayb") $("b-" + k).addEventListener("click", () => act(k));
    $("open").addEventListener("click", () => act("a")); $("again").addEventListener("click", () => act("a")); $("roam").addEventListener("click", () => act("b")); $("text").addEventListener("scroll", slider); $("entries").addEventListener("scroll", markRow);
    for (const [id, k] of [["tab-map", "F1"], ["tab-talk", "F2"], ["tab-codex", "F3"]]) $(id).addEventListener("click", () => { tab(k); stage.focus(); });
    $("sound").addEventListener("click", (e) => { sound.toggle(); if (e.detail) stage.focus(); }); /* pressed with the mouse: the keys go back to the map */
  }
  function nearCursor() { const p = project(cam, S.cursor.x, S.cursor.y), hit = pick(p.x, p.y, 20); setHot(hit ? hit.id : null); return hit; }
  /* A game controller, if there is one: its letters are those of the bar. */
  const pad = { was: [] };
  function hands(dt) {
    const g = window.navigator && window.navigator.getGamepads ? [...window.navigator.getGamepads()].find(Boolean) : null; let dx = 0, dy = 0;
    if (g) { ["a", "b", "x", "y"].forEach((k, i) => { const on = g.buttons[i] && g.buttons[i].pressed; if (on && !pad.was[i]) act(k); pad.was[i] = on; }); if (Math.hypot(g.axes[0], g.axes[1]) > .25) { dx = g.axes[0]; dy = -g.axes[1]; pointer = null; } if (S.talk && Math.hypot(dx, dy) > .6) { const k = (dx < 0 ? "l" : "r") + (dy > .45 ? 0 : dy < -.45 ? 2 : 1); choose(k); } }
    for (const k of keys) { dx += ARROWS[k][0]; dy += ARROWS[k][1]; }
    if (busy() || S.talk) return;
    if (S.survey) { if (dx || dy) { S.survey.x = clamp(S.survey.x + dx * dt * .36 * view.h / view.w, .02, .98); S.survey.y = clamp(S.survey.y - dy * dt * .36, .05, .84); listen(); painted = ""; } if (now > S.survey.beep) { S.survey.beep = now + 900 - 720 * S.survey.echo; sound.echo(S.survey.echo); } return; }
    const rig = RIGS[S.page]; if (!rig) return;
    if (dx || dy) { S.cursor = { x: clamp(S.cursor.x + dx * dt * rig.speed, rig.box[0], rig.box[1]), y: clamp(S.cursor.y + dy * dt * rig.speed, rig.box[2], rig.box[3]) }; S.aimTo = { ...S.cursor }; nearCursor(); }
    else if (!pointer && S.hot) { const p = places().find((q) => q.id === S.hot); S.cursor = { x: p.x, y: p.y }; S.aimTo = { ...S.cursor }; }
  }

  /* ---------- drawing ---------- */
  const poly = (points, fill) => { A.path(pen, points.map((p) => [p.x, p.y]), true); pen.fillStyle = fill; pen.fill(); };
  function circle(x, y, r) { pen.beginPath(); const n = r > .2 ? 160 : 48; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, p = project(cam, x + r * Math.cos(a), y + r * Math.sin(a)); if (p.z < .05) { pen.moveTo(p.x, p.y); continue; } i ? pen.lineTo(p.x, p.y) : pen.moveTo(p.x, p.y); } }
  function stroke(color, w, glow = 0) { pen.strokeStyle = color; if (glow) { pen.globalAlpha = .28; pen.lineWidth = w + glow; pen.stroke(); pen.globalAlpha = 1; } pen.lineWidth = w; pen.stroke(); }
  /* Two lines on the plane, so they get thinner with the distance, as in the frames. */
  function cross(gap) {
    const { x, y } = S.cursor, half = RIGS[S.page].line;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let far = S.page === "system" && dy > 0 ? 3 : 5; const z0 = project(cam, x, y).z, slope = project(cam, x + dx, y + dy).z - z0; if (z0 + slope * far < .08) far = (.08 - z0) / slope;
      const side = (d, w) => [project(cam, x + dx * d - dy * w, y + dy * d + dx * w), project(cam, x + dx * d + dy * w, y + dy * d - dx * w)];
      for (const [w, color] of [[half * 2.6, "#ff283024"], [half * 1.6, "#ff283040"], [half, S.page === "galaxy" ? "#e03c54b0" : "#ee3a34d8"], [half * .3, "#ff908070"]]) { const [a, b] = side(gap, w), [c, d] = side(far, w); poly([a, c, d, b], color); }
    }
  }
  function flag(s) {
    const { left, top, w, h, flip } = s.flag, u = s.u, R = left + w, B = top + h, turn = (p) => (flip ? [left + R - p[0], p[1]] : p), shape = (pts) => A.path(pen, pts.map(turn), true);
    const edge = [flip ? left + w : left, 0][0], away = flip ? -1 : 1;
    if (s.hot) {
      A.path(pen, [[s.at.x + away * 12 * u, s.at.y - 8 * u], [edge, B + 1.5 * u]]); stroke("#f49a68", 2.2 * u);
      shape([[left, top], [R - 33 * u, top], [R, B + 4 * u], [left, B + 4 * u]]); pen.fillStyle = "#2c0d02d0"; pen.fill(); const g = pen.createLinearGradient(left, 0, R, 0); g.addColorStop(0, "#7c300c30"); g.addColorStop(1, "#8c3a10a0"); pen.fillStyle = g; pen.fill(); stroke("#e08050", 1 * u);
      shape([[left, B], [R - 4 * u, B], [R + 2 * u, B + 4.5 * u], [left, B + 4.5 * u]]); pen.fillStyle = "#f89a64"; pen.fill();
    } else {
      const y = s.ship ? s.at.y - 8 * u : s.at.y - s.ring * .45; A.path(pen, [[s.at.x + away * (s.ship ? 48 * u : s.ring * .8), y], [edge - away * 8 * u, top + 2 * u], [edge, top + 2 * u]]); pen.globalAlpha = .55; stroke("#2c7c98", 1.4 * u); pen.globalAlpha = 1;
      shape([[left, top + 3 * u], [R - 2 * u, top + 3 * u], [R - 24 * u, B], [left, B]]); pen.fillStyle = "#012435d0"; pen.fill(); const g = pen.createLinearGradient(left, 0, R, 0); g.addColorStop(0, "#00202000"); g.addColorStop(1, "#1c6c80a0"); pen.fillStyle = g; pen.fill(); stroke("#1c6478", 1 * u);
      shape([[left - 3 * u, top], [R + 4 * u, top], [R, top + 4 * u], [left, top + 4 * u]]); pen.fillStyle = "#1f8098"; pen.fill();
    }
    pen.font = s.size + 'px "Singladura Text", sans-serif'; pen.textAlign = "left"; pen.textBaseline = "alphabetic"; pen.fillStyle = s.hot ? "#ffa878" : "#b8d8dc"; pen.fillText(s.name, left + (flip ? w - width(s.name, s.size) - 5 * u : 4 * u), top + (s.hot ? 20.5 : 21.5) * u);
  }
  function drawMap() {
    const u = view.u, all = places().map(spot), t = Math.max(u, .6);
    if (S.page === "system") {
      const s = T.system(S.system); s.worlds.forEach((w, i) => { circle(0, 0, orbit(s, i)); const hot = S.hot === w.id; stroke(hot ? "#2c9cdc" : "#1c5c94", (hot ? 1.8 : 1.1) * t, hot ? 4 * t : 0); });
      for (const p of all) if (p.world.type === "station") { pen.save(); pen.translate(p.at.x, p.at.y); pen.rotate(-.35); pen.strokeStyle = "#d8c8f0"; pen.lineWidth = 2 * t; pen.beginPath(); pen.ellipse(0, 0, 13 * t, 5.5 * t, 0, 0, 7); pen.stroke(); pen.lineWidth = 1 * t; pen.beginPath(); pen.moveTo(-13 * t, 0); pen.lineTo(13 * t, 0); pen.moveTo(0, -5 * t); pen.lineTo(0, 5 * t); pen.stroke(); pen.restore(); }
    }
    const hot = all.find((p) => p.hot), sys = S.page === "system", r = RIGS[S.page].ring;
    cross(hot && sys ? .16 : r * (S.page === "cluster" ? 1.2 : 1));
    for (const p of all) {
      if (sys) { if (p.ship && !p.hot) A.ship(pen, p.at.x - 26 * t, p.at.y - 12 * t, 13 * t, "#a8e0e8"); continue; }
      if (p.ship) { A.ship(pen, p.at.x, p.at.y, (S.page === "galaxy" ? 52 : 26) * t, p.hot ? "#ffb890" : "#6cc0cc"); if (S.page === "galaxy") continue; }
      if (p.hot) continue;
      circle(p.x, p.y, r); stroke("#1f63d8", 3.6 * t, 4 * t); pen.fillStyle = "#e04838"; pen.beginPath(); pen.arc(p.at.x, p.at.y, 1.9 * t, 0, 7); pen.fill();
    }
    const c = S.cursor;
    if (sys) { if (hot) { circle(c.x, c.y, .16); stroke("#e83a30", 4.5 * t, 8 * t); circle(c.x, c.y, .125); stroke("#ff8068", 1.6 * t); circle(c.x, c.y, .075); stroke("#e83a30", 1.6 * t); } else { circle(c.x, c.y, .09); stroke("#f04838", 2.6 * t, 5 * t); } }
    else if (hot) { circle(c.x, c.y, r * 1.12); stroke("#f07a30", 3 * t, 6 * t); circle(c.x, c.y, r * .62); stroke("#ff9a60", 1.4 * t); }
    else { circle(c.x, c.y, r * (S.page === "cluster" ? 1.2 : .92)); stroke("#ff6a68", 3 * t, 4 * t); circle(c.x, c.y, r * (S.page === "cluster" ? 1.06 : .84)); stroke("#ffd8dc", 1.4 * t); }
    /* On a phone a flag gives way to the one pointed at. */
    const clear = (a) => !hot || a.flag.left + a.flag.w < hot.flag.left || hot.flag.left + hot.flag.w < a.flag.left || a.flag.top > hot.flag.top + 34 * u || hot.flag.top > a.flag.top + 34 * a.u;
    for (const p of all) if (p.shown && !p.hot && p.at.x > -20 && p.at.x < view.w + 20 && clear(p)) flag(p); if (hot) flag(hot);
    const kids = $("places").children; all.forEach((p, i) => { if (kids[i]) { kids[i].style.left = p.at.x + "px"; kids[i].style.top = p.at.y + "px"; } });
  }
  function drawSurvey() {
    const v = S.survey, u = Math.max(view.u, .75), x = v.x * view.w, y = v.y * view.h, r = (54 - 26 * v.echo) * u, good = v.echo >= .9, col = good ? "#f07a30" : "#ee3a34";
    for (const [w, c] of [[11, "#ff283020"], [6, "#ff283040"], [3.4, "#ee3a34e0"]]) { pen.strokeStyle = c; pen.lineWidth = w * u; pen.beginPath(); pen.moveTo(0, y - 6 * u); pen.lineTo(x - r, y); pen.moveTo(x + r, y); pen.lineTo(view.w, y + 6 * u); pen.moveTo(x + 6 * u, 0); pen.lineTo(x, y - r * .8); pen.moveTo(x, y + r * .8); pen.lineTo(x - 8 * u, view.h); pen.stroke(); }
    pen.beginPath(); pen.ellipse(x, y, r, r * .8, 0, 0, 7); stroke(col, 4 * u, 8 * u); const p = calm ? .5 : ((now - v.since) % (1100 - 800 * v.echo)) / (1100 - 800 * v.echo); pen.globalAlpha = (1 - p) * v.echo; pen.beginPath(); pen.ellipse(x, y, r * (1 + 1.6 * p), r * .8 * (1 + 1.6 * p), 0, 0, 7); stroke("#ff9868", 2 * u); pen.globalAlpha = 1;
    /* the strength of the echo, as an arc round the ring */
    pen.beginPath(); pen.ellipse(x, y, r + 11 * u, r * .8 + 9 * u, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * v.echo); stroke(good ? "#ffc890" : "#6fd0d8", 3 * u);
  }
  function drawWheel() {
    const { x, y, u } = wheelAt(), all = answers(), on = S.talk.pick, deg = Math.PI / 180;
    pen.save(); pen.translate(x, y); pen.scale(u, u); pen.lineJoin = "round"; pen.lineCap = "round";
    const HOOKS = { r0: [[21.5, -25], [34, -33], [74, -33]], r1: [[48, -5.6], [91, -5.6]], r2: [[36.5, 19], [51, 29.6], [84, 29.6]] }, hook = (k) => HOOKS["r" + k[1]].map(([a, b]) => [k[0] === "r" ? a : -a, b]);
    const lines = view.narrow ? [] : Object.keys(all);
    pen.strokeStyle = "#000"; pen.lineWidth = 13; for (const k of lines) { A.path(pen, hook(k)); pen.stroke(); } pen.lineWidth = 12; pen.beginPath(); pen.ellipse(0, 0, 48, 27.6, 0, 0, 7); pen.stroke();
    pen.fillStyle = "#0a0c1690"; pen.beginPath(); pen.ellipse(0, -4.3, 37.3, 20.7, 0, 0, 7); pen.fill();
    const part = (a, b, fill) => { pen.beginPath(); pen.ellipse(0, 0, 48, 27.6, 0, -a * deg, -b * deg, false); pen.ellipse(0, -4.3, 37.3, 20.7, 0, -b * deg, -a * deg, true); pen.closePath(); pen.fillStyle = fill; pen.fill(); };
    const cuts = { r0: [89, 51], r1: [49.5, -7], r2: [-9, -88.5], l0: [129, 91], l1: [187, 130.5], l2: [268.5, 189] };
    for (const k of Object.keys(cuts)) { const yes = k === on, g = pen.createLinearGradient(0, -30, 0, 28); (yes ? ["#ffef30", "#f8d800"] : ["#5c2c04", "#a85c10"]).forEach((c, i) => g.addColorStop(i, c)); if (yes) { pen.shadowColor = "#ffe000"; pen.shadowBlur = 6 * u; } part(cuts[k][0], cuts[k][1], g); pen.shadowBlur = 0; }
    pen.lineWidth = 3; for (const k of lines) { pen.strokeStyle = k === on ? "#f8e41c" : "#8c4a0c"; A.path(pen, hook(k)); pen.stroke(); }
    const row = Number(on[1]) - 1, away = on[0] === "r" ? 1 : -1; pen.translate(0, -4); pen.rotate(Math.atan2(row * 14, away * 24)); pen.fillStyle = "#e8b040"; A.path(pen, [[25, 0], [10, -5.5], [10, 5.5]], true); pen.fill(); pen.restore();
  }

  function balls() {
    const s = T.system(S.system), out = { sun: null, sunRadius: 0, other: null, worlds: [] }, c = project(cam, 0, 0), k = view.f / 661, size = { giant: 92, blue: 34, yellow: 38, orange: 34, red: 21, pulsar: 5, white: 7 }[s.star.kind];
    out.sun = [c.x, c.y]; out.sunRadius = size * k * 2.05 / Math.max(c.z, .4);
    if (s.second) { const near = s.second.at < 10, p = project(cam, near ? 1.5 : 1.7, near ? 2.1 : 3.8); out.other = [p.x, p.y]; }
    out.worlds = places("system").filter((p) => p.world.type !== "station").map((p) => { const at = project(cam, p.x, p.y); return { world: p.world, at: [at.x, at.y], radius: Math.max(2.5, view.f * (p.world.type === "gas" ? .034 : .017 + .0055 * p.world.radius) / Math.max(at.z, .3)) }; }).filter((b) => b.at[0] > -200 && b.at[0] < view.w + 200);
    return out;
  }
  const portrait = document.createElement("canvas"); let portraitKey = "";
  function paint() {
    const k = view.k * quality, still = calm || fixed, t = still ? 0 : now / 1000, page = S.talk ? "talk" : S.page === "codex" || S.page === "end" ? null : S.page;
    if (!page) return;
    if (RIGS[page]) cam = camera(page, S.aim);
    const blink = !still && now % 4700 < 130, mouth = S.talk && !still && now - S.talk.since < 55 * $("subs").textContent.length ? Math.abs(Math.sin(now / 90) * Math.sin(now / 173)) : 0;
    const moving = !still && (page === "system" || page === "planet" || page === "bridge" || page === "transit");
    const key = [page, view.w, view.h, quality, S.cluster, S.system, S.world, S.aim.x.toFixed(4), S.aim.y.toFixed(4), moving ? now : 0].join();
    const canvas = $("sky"), w = Math.round(view.w * k), h = Math.round(view.h * k);
    if (key !== painted || S.survey) {
      const before = window.performance.now();
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (page === "galaxy") { const c = project(cam, 0, 0); sky.galaxy(cam, k, [c.x, c.y - 8 * view.u]); }
      else if (page === "cluster") sky.cluster(cam, k, T.cluster(S.cluster).sky);
      else if (page === "system") sky.system(cam, k, T.system(S.system), balls(), t);
      else if (page === "bridge") { const c = hologram(), p = project(c, 0, 0); sky.galaxy(c, k, [p.x, p.y], 1, S.loading ? 0 : .92); }
      else if (page === "planet") {
        const world = T.world(S.world); S.lift = S.lift ?? 0;
        const box = { middle: [view.w * (view.narrow ? .5 : .5 + .1 * S.lift), view.h * (view.narrow ? .27 : .5 - .13 * S.lift)], focal: view.narrow ? view.h * .62 : view.f, toward: [-.343, -.939], port: view.narrow ? [view.w * .5, view.h * .25] : [300 * view.u, 435 * view.h / 720] };
        if (world.type === "station") sky.port(box, k, t * .1047); else sky.planet(world, T.system(S.system), box, k, clamp(1.12 + .05 * Math.log2(1 + world.radius), 1.1, 1.285) - .26 * S.lift, t * .004);
      }
      else if (page === "transit") sky.planet({ ...T.world("tock"), seed: 1 }, T.system("hearth"), { middle: [view.w / 2 - S.fly * 60, view.h / 2], focal: view.f * .6, toward: [.2, -1] }, k, .12, 0);
      painted = key;
      if (moving && !fixed) { slow = slow * .9 + (window.performance.now() - before + Math.max(0, now - last - 17)) * .1; if (slow > 34 && quality > .35) { quality *= .75; slow = 0; } }
    }
    const lines = $("lines"), d = view.k; if (lines.width !== Math.round(view.w * d) || lines.height !== Math.round(view.h * d)) { lines.width = Math.round(view.w * d); lines.height = Math.round(view.h * d); }
    pen.setTransform(d, 0, 0, d, 0, 0); pen.clearRect(0, 0, view.w, view.h); lines.style.mixBlendMode = "normal"; $("front").hidden = page !== "bridge" || Boolean(S.loading);
    if (RIGS[page]) drawMap(); else if (S.survey) drawSurvey();
    else if (page === "talk") {
      const pk = [view.w, view.h, blink, mouth.toFixed(1)].join(); if (pk !== portraitKey) { portraitKey = pk; const w2 = Math.round(view.w * Math.min(d, 1.5)), h2 = Math.round(view.h * Math.min(d, 1.5)); if (portrait.width !== w2 || portrait.height !== h2) { portrait.width = w2; portrait.height = h2; } A.pilot(portrait.getContext("2d"), w2, h2, blink, mouth); }
      pen.drawImage(portrait, 0, 0, view.w, view.h); drawWheel();
    } else if (page === "bridge") drawBridge();
    else if (page === "transit") { const p = S.fly ?? .5, z = view.h / 720; pen.fillStyle = "#c8dcff"; for (let i = 0; i < 70; i++) { const y = (i * 97.3) % view.h, sp = 1 + (i % 5), x = view.w * 1.2 - ((i * 313.7 + p * sp * 1100) % (view.w * 1.4)); pen.globalAlpha = .2 + .12 * sp; pen.fillRect(x, y, 14 * sp * z, 1.2); } pen.globalAlpha = 1; A.shipSide(pen, view.w * (.2 + .5 * ease(p)), view.h * (.56 - .08 * p), 250 * Math.min(z, view.w / 800) * (1 - .25 * p), true); }
    if (S.loading) { pen.fillStyle = "#000"; pen.fillRect(0, 0, view.w, view.h); }
  }
  /* The bridge is one still drawing; the hologram shines through it. */
  const deck = document.createElement("canvas"); let deckKey = "";
  function drawBridge() {
    const d = view.k, key = view.w + "x" + view.h; if (key !== deckKey) { deckKey = key; const f = $("front"); f.width = Math.round(view.w * d); f.height = Math.round(view.h * d); A.captain(f.getContext("2d"), f.width, f.height); deck.width = Math.round(view.w * d); deck.height = Math.round(view.h * d); A.bridge(deck.getContext("2d"), deck.width, deck.height); }
    $("lines").style.mixBlendMode = "screen"; pen.drawImage(deck, 0, 0, view.w, view.h);
  }

  function resize() {
    const r = stage.getBoundingClientRect(); view.w = Math.max(280, Math.round(r.width)); view.h = Math.max(300, Math.round(r.height)); view.narrow = view.w < 760 || view.w / view.h < 1.05;
    view.u = Math.min(view.w / 1280, view.h / 720); view.f = .918 * (view.narrow ? Math.min(view.h * .62, view.w * 1.15) : view.u * 720); view.k = Math.min(window.devicePixelRatio || 1, 2);
    stage.classList.toggle("narrow", view.narrow); stage.style.setProperty("--u", view.u.toFixed(4) + "px"); stage.style.setProperty("--stage-w", view.w + "px"); painted = ""; if (S.talk) seat(); if (S.page === "codex") markRow(); slider();
  }
  function step(time) {
    last = now; now = time; const dt = Math.min(.05, (now - last) / 1000);
    const ready = waiting.filter(([t]) => t <= now); waiting = waiting.filter(([t]) => t > now); for (const [, run] of ready) run();
    if (S.move) { const m = S.move; let s = m.steps[m.i]; while (s && now - m.since >= s.ms) { s.draw(1); m.since += s.ms; m.i++; if (s.end) s.end(); if (S.move !== m) break; s = m.steps[m.i]; } if (S.move === m) { if (s) s.draw((now - m.since) / s.ms); else settle(); } }
    hands(dt);
    const e = calm ? 1 : 1 - Math.exp(-dt * 6); S.aim.x += (S.aimTo.x - S.aim.x) * e; S.aim.y += (S.aimTo.y - S.aim.y) * e; const lift = S.survey ? 1 : 0; S.lift = calm ? lift : (S.lift ?? 0) + (lift - (S.lift ?? 0)) * e;
    if (pointer) follow(); paint(); words();
  }
  function brief() { setText("subs", S.trip.end ? "Bruna: The map is yours, captain." : S.trip.jumps ? "Bruna: Whenever you like." : "Bruna: Find the world where the Oreneta came down. The map is behind that rail."); }

  load();
  for (let i = 0; i < T.TANK; i++) $("cells").appendChild(document.createElement("i"));
  if (sky.weak) quality = .5;
  wire(); resize(); S.system = S.trip.at; S.cluster = T.system(S.trip.at).cluster; if (S.trip.near) S.world = S.trip.near;
  show("bridge"); if (S.trip.jumps || S.trip.end) brief(); else talk("hello");
  if (document.fonts) Promise.all([document.fonts.load('20px "Singladura Text"'), document.fonts.load('20px "Singladura Title"')]).then(() => { painted = ""; }, () => {});
  const loop = (t) => { step(t); window.requestAnimationFrame(loop); }; window.requestAnimationFrame(loop);

  window.SINGLADURA = {
    S, T, view, sky, act, show, talk, codex, skip, project: (x, y) => project(cam, x, y), pick, places, finish, setHot, busy, listen,
    /* For captures: a level as it is, without the way in. */
    pose(page, { cluster, system, world, cursor, hot, fuel } = {}) { S.move = null; veil(0); lens(1, 0); if (S.talk) { S.talk = null; $("wheel").hidden = true; setText("subs", ""); } if (cluster) S.cluster = cluster; if (system) { S.system = system; S.cluster = T.system(system).cluster; S.trip.at = system; } if (world) S.world = world; if (fuel !== undefined) S.trip.fuel = fuel; show(page); $("panel").className = ""; waiting = []; pointer = null; if (hot) { const p = places().find((q) => q.id === hot); cursor = [p.x, p.y]; } if (cursor) { S.cursor = { x: cursor[0], y: cursor[1] }; S.aim = { ...S.cursor }; S.aimTo = { ...S.cursor }; } S.hot = hot || null; quality = 1; fixed = true; if (sky.weak) { sky.weak = false; sky.maps = {}; } painted = ""; slider(); },
  };
})();
