"use strict";
/* WARMER: draws what the round says, and takes keys, pointer, focus and sound. */
(function () {
  const P = PEOPLE, F = FOREST, E = EYE, W = WRIST, R = ROUND, $ = (id) => document.getElementById(id), { clamp, mix, smooth, noise } = P;
  const stage = $("stage"), eyes = $("eyes"), box = $("wrist"), ink = eyes.getContext("2d"), pen = box.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let g = R.fresh(), forest = null, plates = null, e = null, blue = null, image = null, lines = 200, quick = 0, grain = 0, wide = 0, tall = 0, dirty = true, until = 0, loop = true, tail = 0, life = 0, shown = "";
  const held = new Set(), rest = 12;                 // seconds without a visitor after which the picture stands still

  /* ---- the picture of the eyes ---- */
  const woods = () => forest || (forest = F.make());
  function man(who, pose, o) { E.body(e, P.bodyOf(who, pose), o); E.body(e, P.headOf(who), { ...o, size: .1, pivot: [0, 1.61, 0], spin: o.look || 0 }); }
  const breath = (seed, much = 1) => calm.matches ? 0 : Math.sin(life * 1.1 + seed * 2) * much;
  const wet = (x, y, z) => z > .35 && y > -.2 && y < .3 ? 1.1 : .17;
  /* what the mud has let go: patches that grow together */
  const mud = (x, y, z) => g.wipe >= 1 ? 1 : smooth(-.035, .05, g.wipe * 1.12 - .06 - (noise(x * 2.1 + 3, y * 2.1, z * 2.1) * .72 + .28 * smooth(.9, -1.1, y)));

  function people() {
    const k = e.h / 250, z = g.zoom, px = F.DEG * k * z, rise = g.el * F.DEG * k * z, inside = (id, more = 9) => Math.abs(R.away(g, id)) * px < e.w / 2 + more * px;
    for (const id of R.left(g)) {
      if (id === "sedge" || !inside(id)) continue; const a = g.at[id], kind = F.PLACES[a.place].kind, o = { at: [0, 0, a.far], zoom: z, cx: R.away(g, id) * px + breath(a.place, .7) * k, cy: rise };
      if (id === "osk") man(id, "peep", { ...o, at: [kind === "fig" ? .1 : 0, kind === "fig" ? -1.5 : -1.62, a.far], turn: .25 + breath(1, .04), look: breath(3, .18) });
      if (id === "hanne") { E.body(e, P.bodyOf(id, "sit"), { ...o, at: [0, -1.82, a.far], cool: () => .2 }); E.body(e, P.headOf(id), { ...o, at: [0, -1.82, a.far], size: .1, pivot: [0, 1.61, 0], spin: breath(5, .15), cool: wet }); }
      if (id === "tibor") man(id, "sit", { ...o, at: [0, -1.8, a.far], turn: -.3, look: breath(2, .12) });
    }
    if (inside("kettle") && !g.found.includes("tibor")) { const a = g.at.kettle; E.body(e, P.thing("kettle"), { at: [0, -1.42, a.far], zoom: z, size: 1.1, cx: R.away(g, "kettle") * px, cy: rise }); }
    if (inside("cow", 16)) { const a = g.at.cow; E.body(e, P.thing("cow"), { at: [0, -1.62, a.far], zoom: z, turn: -.45, cx: R.away(g, "cow") * px, cy: rise }); }
    if (inside("stone", 12)) { const a = g.at.stone; E.body(e, P.thing("stone"), { at: [0, -1.55, a.far], zoom: z, size: 1.25, cx: R.away(g, "stone") * px, cy: rise }); }
  }
  /* close shots, in the framing of the film: a face alone; two people; two faces */
  function close() {
    const s = g.shot, t = calm.matches ? 0 : s.t, r = e.w / e.h, /* they stand in front of the leaves, so nothing hides them */
      dim = (light, az, zoom) => { const keep = e.warm.slice(); F.look(woods(), e, blue, { az, el: 0, zoom }); e.warm.set(keep); return { blue, light }; }, last = s.who[s.who.length - 1];
    const sway = (a, much = .05) => breath(a, much) + s.turn;
    if (s.kind === "face" || s.kind === "mud") {
      /* the clip: three seconds from the front, a turn to the side, and back */
      const u = s.t % 11, auto = calm.matches || s.kind === "mud" && g.wipe < 1 ? 0 : smooth(3, 4.6, u) * (1 - smooth(8.6, 10.2, u)), turn = clamp(-auto * 1.02 + s.turn, -1.5, 1.5);
      E.body(e, P.headOf(last), { at: [.004 + turn * .012, .002, .5], turn, nod: breath(1, .02), size: .1, zoom: 2.7 * Math.min(1, r / 1.6), k: 1, cy: -.045 * e.h, rim: .95, soft: 1, cool: s.kind === "mud" ? mud : null, gain: s.kind === "mud" ? 1.05 : 1 });
      return { bands: "near", grain: .022, ...(s.kind === "mud" ? dim(1, g.az, 1.9) : {}) };
    }
    if (s.kind === "pair") { const c = clamp(r / 1.3, .5, 1); man(s.who[0], "stand", { at: [-.36 * c, -1.3, 1.75 / Math.min(1, c + .1)], turn: .3 + sway(1), look: .12 + breath(3, .2) }); man(last, "table", { at: [.36 * c, -1.28, 1.68 / Math.min(1, c + .1)], turn: -.25 + sway(2), look: -.4 + breath(4, .15) }); return after(dim(.3, 205, 1.1)); }
    if (s.kind === "faces") { const c = clamp(r / 1.6, .52, 1); man(s.who[0], "stand", { at: [-.33 * c, -1.6, .92], add: .05, zoom: mix(.8, 1.12, c), turn: .2 + sway(1), look: breath(2, .15) }); man(last, "wave", { at: [.27 * c, -1.53, .9], add: .06, zoom: mix(.8, 1.12, c), turn: -.25 + sway(2), look: breath(5, .15) }); return after(dim(.38, 60, 1.6)); }
    /* supper: everybody, and the kettle in the middle */
    const z = clamp(r / 1.62, .55, 1); [["tibor", "stand", -.98, 2.75], ["sedge", "table", -.34, 2.55], ["hanne", "stand", .3, 2.7], ["osk", "table", .98, 2.6]].forEach(([who, pose, x, far], i) => man(who, pose, { at: [x, -1.33, far], zoom: z, turn: -x * .4 + sway(i, .06), look: breath(i * 3, .3) }));
    E.body(e, P.thing("kettle"), { at: [0, -.93, 1.75], zoom: z, size: .82 }); return after(dim(.3, 20, 1));
    function after(o) { return { bands: "far", ...o }; }
  }
  function size() {
    const r = clamp(wide / tall || 1.6, .7, 3), h = lines, w = Math.round(h * r); if (e && e.w === w && e.h === h) return; e = E.create(w, h); blue = new Uint8Array(w * h); eyes.width = w; eyes.height = h; image = new ImageData(w, h); e.out = new Uint32Array(image.data.buffer);
  }
  function look() {
    size(); E.clear(e); let o;
    if (g.shot) o = close();
    else { people(); F.look(woods(), e, blue, { az: g.az, el: g.el, zoom: g.zoom, smear: calm.matches ? 0 : Math.abs(g.speed) * F.DEG * lines / 250 * g.zoom * .03 }); o = { bands: "far", blue }; }
    E.soften(e, 1); tail = calm.matches || !loop && !g.speed ? E.decay(e, 0) : E.decay(e, g.shot && g.shot.t < .1 ? 0 : .62); E.develop(e, { ...o, seed: calm.matches ? 1 : grain }); ink.putImageData(image, 0, 0);
  }
  const SVG = "http://www.w3.org/2000/svg";
  function bars() {
    const mark = $("mark"), t = g.aim ? calm.matches ? E.WHOLE - .1 : g.aim.t : -1, list = E.bars(t), r = wide / tall || 1.6; mark.setAttribute("viewBox", `${-r / 2} -.5 ${r} 1`);
    while (mark.children.length > list.length) mark.lastChild.remove(); while (mark.children.length < list.length) mark.append(document.createElementNS(SVG, "polygon"));
    const flash = t > E.WHOLE - E.TIMES.line && t < E.WHOLE - E.TIMES.line + .045; list.forEach((b, i) => { mark.children[i].setAttribute("points", b.points.map((p) => p.map((v) => v.toFixed(4)).join()).join(" ")); mark.children[i].setAttribute("class", flash ? "flash" : b.kind); });
  }

  /* ---- the wrist ---- */
  const signs = W.SIGNS.map((s) => s.map((p) => [p[0], new Path2D(W.path(p))]));
  /* the plan of the box to the screen: as in the frame when it is wide; straighter and nearer on a narrow one */
  function plan() {
    if (wide / tall < 1.32) { const s = wide / 930, a = 13; return { s, a, x: wide / 2, y: tall / 2, ox: 302, oy: 60 }; }
    const s = tall / 1080 * Math.min(1, wide / tall / 1.5); return { s, a: W.PLAN.angle, x: wide / 2 - (960 - 710) * s, y: tall / 2 - (540 - 238) * s, ox: 0, oy: 0 };
  }
  function wrist() {
    const q = Math.min(2, devicePixelRatio || 1), w = Math.round(wide * q), h = Math.round(tall * q); if (box.width !== w || box.height !== h) { box.width = w; box.height = h; }
    const near = g.stage === "count" && g.count >= R.MARKS * R.STEP ? R.burning(g) : -1, p = plan(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = "#050404"; pen.fillRect(0, 0, w, h); if (!plates) return;
    if (near >= 0) { const s = Math.min(tall / 1080 * 2.9, wide / 330), a = 33 * Math.PI / 180; pen.setTransform(q, 0, 0, q, 0, 0); pen.translate(wide * (wide / tall < 1.32 ? .5 : .63), tall * .5); pen.rotate(a); pen.scale(s, s); pen.translate(-62 - near * W.PLAN.pitch, -122); }
    else { pen.setTransform(q, 0, 0, q, 0, 0); pen.translate(p.x, p.y); pen.rotate(p.a * Math.PI / 180); pen.scale(p.s, p.s); pen.translate(-p.ox, -p.oy); }
    const put = (name) => { const [, x, y, W2, H2] = W.LAYERS[name]; pen.drawImage(plates[name], x, y, W2, H2); }; put("ground");
    pen.save(); pen.shadowColor = "#000"; pen.shadowBlur = 50 * p.s * q; pen.shadowOffsetX = -14 * p.s * q; pen.shadowOffsetY = 30 * p.s * q; put("panel"); pen.restore();
    /* as in the film: once the marks burn, the metal round them is darker; from near it is nearly black */
    if (g.stage !== "lid") { pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalCompositeOperation = "multiply"; pen.fillStyle = near >= 0 ? "#3a606e" : "#b09c8a"; pen.fillRect(0, 0, w, h); pen.restore(); }
    if (g.lid > .5) R.ORDER.forEach((id, i) => {
      const n = R.marks(g, id); pen.save(); pen.translate(i * W.PLAN.pitch, 0); pen.lineCap = "butt";
      signs[i].forEach(([kind, path], j) => { if (j >= n) return; for (const [more, tone] of near >= 0 ? [[16, "#ff101018"], [8, "#ff101030"], [0, "#c8000c"], [-5, "#ee0a0e"]] : [[13, "#ff10201c"], [6, "#ff102040"], [0, "#c60413"], [-5, "#f3141c"]]) { pen.lineWidth = Math.max(1, kind === "dot" ? Math.abs(more) : W.STROKE + more); if (kind === "dot") { if (more >= 0) { pen.fillStyle = tone; pen.fill(path); if (more) { pen.strokeStyle = tone; pen.stroke(path); } } } else { pen.strokeStyle = tone; pen.stroke(path); } } }); pen.restore();
    });
    if (near < 0) lid();
  }
  /* the lid turns on the cord: strips, wider when they are nearer to the eye */
  function lid() {
    const a = g.lid * g.lid * (3 - 2 * g.lid) * 2.62, c = Math.cos(a), s = Math.sin(a), name = c > 0 ? "lid" : "inside", [, X, Y, w, h] = W.LAYERS[name], img = plates[name], n = 44, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; if (Math.abs(c) < .01) return;
    for (let i = 0; i < n; i++) { const t = i / n, k = 1 + .2 * s * t, y = Y + h * t * c, row = c > 0 ? t : 1 - t - 1 / n; pen.drawImage(img, 0, row * ih, iw, ih / n, X + w / 2 - w * k / 2, c > 0 ? y : y - h / n * -c, w * k, h / n * Math.abs(c) + .8); }
    if (c < 0) { const dark = pen.createLinearGradient(0, Y, 0, Y + h * c); dark.addColorStop(0, "#000a"); dark.addColorStop(.16, "#0000"); pen.fillStyle = dark; pen.fillRect(X, Y + h * c, w, -h * c); }
  }

  /* ---- words and buttons ---- */
  const small = R.ORDER.map((id, i) => {
    const b = document.createElement("button"), s = document.createElementNS(SVG, "svg"), t = document.createElement("span"), n = document.createElement("small"); b.type = "button"; b.id = "ask-" + id; s.setAttribute("viewBox", "0 0 125 243"); s.setAttribute("aria-hidden", "true");
    const marks = W.SIGNS[i].map((p) => { const q = document.createElementNS(SVG, "path"); q.setAttribute("d", W.path(p)); if (p[0] === "dot") q.setAttribute("class", "dot"); s.append(q); return q; }); t.append(R.FOLK[id].name.split(" ")[0], n); b.append(s, t); b.onclick = () => press(id); $("friends").append(b);
    const over = document.createElement("button"); over.type = "button"; over.id = "window-" + id; over.onclick = () => press(id); $("glass").append(over); return { id, b, marks, n, over };
  });
  function text(node, s) { if (node.textContent !== s) node.textContent = s; }
  function write() {
    const view = g.view === "eyes" || g.shot ? "eyes" : "wrist", a = R.offer(g), looking = g.stage === "look" && !g.aim, turning = looking && view === "eyes" || g.stage === "close" && !(g.shot.kind === "mud" && g.wipe < 1); text($("goal"), R.goal(g)); text($("note"), R.note(g));
    if ($("do").dataset.act !== a.act || $("do").dataset.label !== a.label) { $("do").textContent = a.label; $("do").dataset.act = a.act; $("do").dataset.label = a.label; }
    for (const id of ["turn-left", "turn-right"]) $(id).disabled = !turning; $("closer").disabled = !(looking && view === "eyes"); $("closer").firstChild.data = g.to.zoom > 1.3 ? "Back " : "Closer ";
    eyes.hidden = view !== "eyes"; $("mark").toggleAttribute("hidden", view !== "eyes"); box.hidden = view === "eyes"; const open = view === "wrist" && g.lid > .9 && (g.stage === "press" || g.stage === "look"); $("glass").hidden = !open; $("lines").hidden = !(g.shot && (g.shot.kind === "face" || g.shot.kind === "mud")) || tall < 420;
    $("tab-eyes").setAttribute("aria-selected", view === "eyes"); $("tab-wrist").setAttribute("aria-selected", view === "wrist");
    small.forEach(({ id, b, marks, n, over }, i) => { const m = R.marks(g, id), here = g.found.includes(id), word = here ? "with you" : g.stage === "look" || g.stage === "close" ? R.WORDS[m].replace("A little less cold", "Less cold").replace("As warm as it gets", "Burning") : g.stage === "count" ? "hiding" : "ready"; marks.forEach((p, j) => p.classList.toggle("lit", j < m)); text(n, word); b.classList.toggle("here", here); const name = `Window ${i + 1}, ${R.FOLK[id].name}: ${m} of 6 marks, ${word.toLowerCase()}`; if (b.getAttribute("aria-label") !== name) { b.setAttribute("aria-label", name); over.setAttribute("aria-label", name); } });
    eyes.setAttribute("aria-label", g.shot ? g.shot.kind === "supper" ? "Four friends round a kettle, in the colours of their warmth" : "Close: " + g.shot.who.map((w) => R.FOLK[w].name).join(" and ") + ", in flat colours, from blue for cold to violet for hot" : "The forest, blue and black. " + (R.target(g) ? "Something warm in the middle." : "Nothing warm in the middle."));
    keep(); if (shown !== view + g.stage) { shown = view + g.stage; place(); }
  }
  /* the focus never falls out of the game: a button that goes away gives it to the big one */
  let was = null; document.addEventListener("focusin", (ev) => { was = ev.target; });
  function keep() { const a = document.activeElement; if (was && (a === document.body || !a) && !(was.isConnected && was.checkVisibility() && !was.disabled) || a && a !== document.body && (a.disabled || !a.checkVisibility())) $("do").focus({ preventScroll: true }); }
  function place() { const p = plan(), a = p.a * Math.PI / 180; small.forEach(({ over }, i) => { const X = i * W.PLAN.pitch + 62.5 - p.ox, Y = 121 - p.oy, w = Math.max(44, 135 * p.s), h = Math.max(44, 250 * p.s); Object.assign(over.style, { width: w + "px", height: h + "px", left: p.x + (X * Math.cos(a) - Y * Math.sin(a)) * p.s - w / 2 + "px", top: p.y + (X * Math.sin(a) + Y * Math.cos(a)) * p.s - h / 2 + "px", transform: `rotate(${p.a}deg)` }); }); }

  /* ---- what the visitor does ---- */
  function changed() { until = g.t + rest; dirty = true; hear(); write(); start(); }
  function act() { const { act: a } = R.offer(g); ({ lid: () => R.lid(g), press: () => R.press(g), eyes: () => R.eyes(g), point: () => R.point(g), back: () => R.see(g, "eyes"), wipe: () => R.wipe(g), on: () => R.on(g), again: () => { g = R.fresh(g.night + 1, 1); } })[a](); changed(); }
  function press(id) { if (g.stage === "lid") R.lid(g); else if (g.stage === "press") R.press(g); else if (g.stage === "look") R.ask(g, id); changed(); }
  function turn(d, up = 0) { if (g.stage === "look" && g.view === "eyes") R.turn(g, d, up); else if (g.shot && !(g.shot.kind === "mud" && g.wipe < 1)) g.shot.to = clamp(g.shot.to + d * .025, -1.4, 1.4); changed(); }
  function view(v) { R.see(g, v); changed(); }
  function closer() { R.closer(g); changed(); }

  $("do").onclick = act; $("closer").onclick = closer; $("tab-eyes").onclick = () => view("eyes"); $("tab-wrist").onclick = () => view("wrist");
  for (const [id, d] of [["turn-left", -1], ["turn-right", 1]]) { const b = $(id); b.onclick = (ev) => { if (!ev.detail || !b.did) turn(d * 9); b.did = false; }; b.onpointerdown = () => { b.did = false; b.wait = setTimeout(() => { held.add(id); start(); b.did = true; }, 220); }; b.onpointerup = b.onpointerleave = b.onpointercancel = b.onblur = () => { clearTimeout(b.wait); held.delete(id); }; }
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0] };
  addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (k === "F1" || k === "F2") { ev.preventDefault(); return view(k === "F1" ? "eyes" : "wrist"); } if (ev.target.closest?.(".site-bar")) return;
    if (ARROWS[k]) { const [x, y] = ARROWS[k]; if (g.stage !== "look" && !g.shot || y && (g.view !== "eyes" || g.shot)) return; ev.preventDefault(); if (held.has(k)) return; held.add(k); turn(x * 5, y * 4); return; }
    if (ev.repeat) return; if (k === "Enter" && ev.target === document.body) act(); else if (k === "c") closer(); else if (k === "w") view(g.view === "eyes" ? "wrist" : "eyes"); else if (k >= "1" && k <= "4") press(R.ORDER[k - 1]); else if (k === "Escape" && g.view === "wrist") view("eyes");
  });
  addEventListener("keyup", (ev) => held.delete(ev.key.length === 1 ? ev.key.toLowerCase() : ev.key)); addEventListener("blur", () => held.clear());

  /* drag the forest, or press a place to turn to it; a cloth for the mud; the wheel goes closer */
  let from = null; const degrees = (px) => px / tall * 250 / F.DEG / g.zoom;
  /* the focus stays where it is while the mouse works in the picture */
  stage.addEventListener("mousedown", (ev) => { if (!ev.target.closest("button")) ev.preventDefault(); });
  eyes.addEventListener("pointerdown", (ev) => { if (ev.button) return; from = { x: ev.clientX, y: ev.clientY, far: 0 }; eyes.setPointerCapture(ev.pointerId); eyes.classList.add("held"); });
  eyes.addEventListener("pointermove", (ev) => {
    if (!from) return; const dx = ev.clientX - from.x, dy = ev.clientY - from.y; from.far += Math.hypot(dx, dy); from.x = ev.clientX; from.y = ev.clientY; if (from.far < 6) return;
    if (g.shot && g.shot.kind === "mud" && g.wipe < 1) R.wipe(g, Math.hypot(dx, dy) / tall * .22); else if (g.shot) g.shot.to = clamp(g.shot.to + dx / wide * 2.4, -1.4, 1.4); else { R.turn(g, -degrees(dx), ev.pointerType === "mouse" ? degrees(dy) : 0); }
    changed();
  });
  const drop = (ev) => { if (!from) return; const still = from.far < 6; from = null; eyes.classList.remove("held"); if (ev.type !== "pointerup" || !still) return; if (g.shot) { if (g.shot.kind === "mud") R.wipe(g, .2); return changed(); } const r = eyes.getBoundingClientRect(), d = degrees(ev.clientX - r.x - r.width / 2); if (Math.abs(d) < 4 && R.target(g)) R.point(g); else turn(d); changed(); };
  eyes.addEventListener("pointerup", drop); eyes.addEventListener("pointercancel", drop);
  eyes.addEventListener("wheel", (ev) => { if (g.stage !== "look") return; ev.preventDefault(); R.closer(g, g.to.zoom - Math.sign(ev.deltaY) * .15); changed(); }, { passive: false });

  /* ---- sound: our own, and off until somebody turns it on ---- */
  let audio = null, on = false;
  function tone(f, at, long, v, type = "sine", to = f) { const t = audio.currentTime + at, o = audio.createOscillator(), a = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .01); a.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(a).connect(audio.out); o.start(t); o.stop(t + long); }
  function hear() {
    const list = g.events.splice(0); if (!on || !audio) return;
    for (const what of list) { if (what === "tick") tone(196, 0, .16, .12, "triangle", 174); if (what === "lid") tone(90, 0, .9, .1, "triangle", 150); if (what === "press") tone(240, 0, .3, .14, "triangle"); if (what === "eyes") tone(330, 0, .5, .08, "sine", 494); if (what === "aim") { tone(110, 0, .6, .1, "triangle", 130); tone(165, .54, .75, .1, "triangle", 196); } if (what === "miss") tone(150, 0, .4, .1, "triangle", 100); if (what === "wipe") tone(300, 0, .25, .05, "sine", 420); if (["found", "clean", "supper"].includes(what)) [262, 330, 392, 523].forEach((f, i) => tone(f, i * .09, .7, .07)); }
  }
  $("sound").onclick = () => { on = !on; $("sound").setAttribute("aria-pressed", on); if (on && !audio) { audio = new AudioContext(); audio.out = audio.createGain(); audio.out.gain.value = .6; audio.out.connect(audio.destination); } if (audio) on ? audio.resume() : audio.suspend(); };

  /* ---- time ---- */
  function render() {
    const t = performance.now(); if (g.view === "eyes" || g.shot) { look(); bars(); } else wrist(); dirty = false; const took = performance.now() - t; if (!loop || !g.shot && g.view !== "eyes") return took;
    /* few lines at first; more while the pictures are quick, fewer at once when one is slow */
    if (took > 400 && lines > 110) { lines = Math.max(110, Math.round(lines * .6)); quick = 0; } else if (took > 45) { if (++quick > 0) quick = Math.min(quick, 0) - 1; if (quick < -6 && lines > 130) { lines -= 20; quick = 0; } } else if (took < 24 && lines < E.LINES && ++quick > 10) { lines = Math.min(E.LINES, lines + 25); quick = 0; } return took;
  }
  function step(dt) {
    for (const k of held) { const d = k === "turn-left" ? [-1, 0] : k === "turn-right" ? [1, 0] : ARROWS[k]; if (d) { if (g.shot) g.shot.to = clamp(g.shot.to + d[0] * dt * 1.1, -1.4, 1.4); else R.turn(g, d[0] * dt * 48, d[1] * dt * 14); until = g.t + rest; } }
    const stageWas = g.stage; R.tick(g, dt, calm.matches);
    /* without a visitor nobody breathes, so that the last pictures come to an end */
    if (g.t < until) life += dt; else if (g.shot) g.shot.t -= dt; if (g.stage !== stageWas) until = g.t + rest;
  }
  let last = 0, running = false, spent = 0;
  const busy = () => R.moving(g) || held.size > 0 || dirty || tail > 0 || (!calm.matches && g.t < until && (g.view === "eyes" || !!g.shot));
  function start() { if (loop && !running) { running = true; requestAnimationFrame((t) => { last = t; frame(t); }); } }
  function frame(t) {
    if (!loop) { running = false; return; } const dt = Math.min(.12, (t - last) / 1000);
    /* the film has 24 pictures a second, and so has this */
    if (dt >= 1 / 26 || dirty) { last = t; step(dt); grain++; if (g.view === "eyes" || g.shot || dirty || R.moving(g)) spent = render(); hear(); write(); }
    if (busy()) requestAnimationFrame(frame); else running = false;
  }
  function layout() { const r = stage.getBoundingClientRect(); wide = r.width; tall = r.height; $("lines").style.setProperty("--pitch", Math.max(3, Math.round(tall / 162)) + "px"); place(); dirty = true; if (loop) start(); else render(); write(); }
  new ResizeObserver(layout).observe(stage); calm.addEventListener("change", () => changed());

  layout(); $("do").focus({ preventScroll: true });
  const ready = Promise.all(Object.keys(W.LAYERS).map((name) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([name, i]); i.onerror = () => ok(null); i.src = "layers/" + W.LAYERS[name][0]; }))).then((l) => { if (l.every(Boolean)) plates = Object.fromEntries(l); dirty = true; if (loop) start(); else render(); });
  /* the forest and the friends are made while the visitor reads, one at a time */
  const later = [woods, ...R.ORDER.map((id) => () => P.headOf(id)), () => P.bodyOf("osk", "peep"), () => P.bodyOf("hanne", "sit"), () => P.bodyOf("tibor", "sit"), () => P.thing("kettle"), () => P.thing("cow"), () => P.thing("stone"), ...R.ORDER.flatMap((id) => [() => P.bodyOf(id, "table"), () => P.bodyOf(id, "stand")])];
  (function next() { const job = later.shift(); if (job) setTimeout(() => { if (loop) job(); next(); }, 60); })();
  /* for tests and captures; not part of the game */
  window.WARMER = { get g() { return g; }, get lines() { return lines; }, get running() { return running; }, ready, hold() { loop = false; }, go() { loop = true; dirty = true; start(); }, step(s) { for (let r = s; r > 1e-6; r -= .05) step(Math.min(.05, r)); const t = render(); write(); return t; }, run(f) { f(g, R); write(); return render(); }, sharp(n) { lines = n; return render(); }, render, act };
})();
