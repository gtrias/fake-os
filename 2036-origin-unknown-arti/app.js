"use strict";
/* The page: question, answer, the head's own springs, keys, pointer, sound. TRIVET.* is for test.js, capture.js and the thumbnail. */
(() => {
  const $ = (id) => document.getElementById(id), make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), stage = $("stage"), view = $("view"), form = $("ask"), c = view.getContext("2d"), scene = new Scene(make);
  const SIDES = ["what", "alt", "who"];
  let night = new Night(), busy = false;

  /* ---------- clock ---------- */
  let now = 0, last = 0, touched = 0, held = false, frame = 0, nap = 0, queue = [];
  const later = (s, f) => queue.push({ at: now + s, f });
  /* Springs without overshoot: [value, speed, target, stiffness]. */
  const spring = (x, k) => ({ x, v: 0, to: x, k }), S = { yaw: spring(.05, 5), pitch: spring(.01, 5), roll: spring(0, 6), zoom: spring(1, 4), eye: spring(EYE, 4), fly: spring(0, 3.2), voice: spring(0, 9) };
  const look = Object.fromEntries(NAMES.map((n) => [n, spring(n === "rest" ? 1 : 0, 9)])), sides = SIDES.map(() => spring(0, 7)), all = [...Object.values(S), ...Object.values(look), ...sides];
  let move = null; // a nod, a shake or a doubt: { t, kind }
  const MOVES = { nod: ["pitch", -.2, 1, 1.2], shake: ["yaw", .2, 1.4, 1.5], doubt: ["roll", .13, .5, 1.6] }; // what turns, how far, turns per second, seconds
  function step(dt) {
    now += dt; for (const q of queue.filter((q) => q.at <= now)) { queue.splice(queue.indexOf(q), 1); q.f(); }
    S.voice.to = now < until ? 1 : 0;
    for (const s of all) { if (calm.matches) { s.x = s.to; s.v = 0; continue; } for (let left = dt; left > 1e-6; left -= .02) { const h = Math.min(.02, left); s.v += ((s.to - s.x) * s.k * s.k - 2 * s.k * s.v) * h; s.x += s.v * h; } if (Math.abs(s.to - s.x) < 4e-4 && Math.abs(s.v) < 2e-3) { s.x = s.to; s.v = 0; } }
    if (move && (move.t += dt) > MOVES[move.kind][3]) move = null;
  }
  const busyNow = () => queue.length > 0 || !!move || now < until || all.some((s) => s.x !== s.to || s.v);
  function wake() { if (held || frame || document.hidden) return; clearTimeout(nap); nap = 0; last = performance.now(); frame = requestAnimationFrame(tick); }
  function tick(ts) {
    frame = 0; step(Math.min(.5, Math.max(0, (ts - last) / 1000))); last = ts; draw(); if (held) return;
    if (busyNow()) frame = requestAnimationFrame(tick);
    else if (!calm.matches && now - touched < 30 && look.rest.x > 0 && !document.hidden) nap = setTimeout(() => { nap = 0; if (held || frame) return; step(TWINKLE); draw(); last = performance.now(); if (busyNow()) wake(); else tick(last); }, TWINKLE * 1000);
  }
  const TWINKLE = .45; // seconds between two changes of the dots at rest; half a minute after the last touch they stand still
  document.addEventListener("visibilitychange", wake); calm.addEventListener("change", wake);

  /* ---------- picture ---------- */
  let q = 1, slow = 0, quick = 0, pictures = 0, size = { w: 0, h: 0 }, slot = { x: 0, y: 0, w: 1, h: 1 }, fixed = null;
  function measure() {
    const r = view.getBoundingClientRect(), s = $("slot").getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1) * q, w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k));
    if (w !== view.width || h !== view.height) { view.width = w; view.height = h; } size = { w, h, k }; slot = { x: (s.x - r.x) * k, y: (s.y - r.y) * k, w: s.width * k, h: s.height * k };
  }
  function shot() {
    if (fixed) { const k = size.k, { pose: p, arm, lamps } = fixed; return { ...fixed, pose: { ...p, px: p.px * k, py: p.py * k, f: p.f * k }, arm: arm.map((v) => v * k), lamps: lamps && [...lamps.slice(0, 3).map((v) => v * k), lamps[3]], step: 3, beat: 0, voice: 0 }; }
    const R0 = Math.min(slot.w * .36, slot.h * .405), zoom = Math.min(S.zoom.x, Math.max(1, slot.w * .47 / R0)), R = R0 * zoom, px = slot.x + slot.w / 2, py = slot.y + slot.h * .985 - R * 1.05;
    const wave = move && !calm.matches ? MOVES[move.kind][1] * Math.sin(move.t * MOVES[move.kind][2] * 2 * Math.PI) * Math.exp(-move.t * 1.5) * Math.min(1, (MOVES[move.kind][3] - move.t) * 4) : 0, add = (n) => S[n].x + (move && MOVES[move.kind][0] === n ? wave : 0);
    return { pose: { px, py, f: R * Math.sqrt(S.eye.x ** 2 - 1), z: S.eye.x, yaw: add("yaw"), pitch: add("pitch"), roll: add("roll") }, arm: [px + R0 * .06, Math.min(-20, py - R * 2)], look: Object.fromEntries(NAMES.map((n) => [n, look[n].x])), sides: sides.map((s) => s.x), step: calm.matches ? 3 : Math.floor(now / TWINKLE), fly: S.fly.x, voice: S.voice.x, beat: now,
      dawn: Math.round((night.minute - 360) / 6) / 10, lamps: [px + R0 * 1.17, py + (R - R0) - R0 * .8, R0 * .15, night.left].map(Math.round) };
  }
  function draw() {
    const t = performance.now(); if (!size.w) measure(); scene.draw(c, { w: size.w, h: size.h, ...shot() }); pictures++;
    const ms = performance.now() - t; if (held) return;
    slow = ms > 70 ? slow + 1 : 0; quick = ms < 20 ? quick + 1 : 0; // a smaller picture on a weak machine, and back when it is quick again
    if ((ms > 400 || slow > 2) && q > .5) { q = Math.max(.5, q * .7); slow = 0; measure(); } else if (quick > 12 && q < 1) { q = Math.min(1, q / .7); quick = 0; measure(); }
  }
  new ResizeObserver(() => { measure(); if (held) draw(); else wake(); }).observe(view); new ResizeObserver(() => { measure(); wake(); }).observe($("slot"));

  /* ---------- voice ---------- */
  let until = 0;
  function say(text) {
    let i = 0; $("say").replaceChildren(el("span", {}, ...text.split(/(\s+)/).map((w) => { if (!w.trim()) return w; const e = el("span", { className: "w", textContent: w }); e.style.setProperty("--i", i++); return e; })));
    until = calm.matches ? now : now + i * .07 + .2; for (let k = 0; k < i; k += 2) tone(170 + 40 * ((k * 7 + text.length) % 5), .06, .035, k * .07);
  }

  /* ---------- sound: ours, and off until it is asked for ---------- */
  let audio = null;
  const NOTES = [196, 246.9, 293.7]; // one note for each side; together they are a chord
  function tone(f, len = .5, vol = .07, wait = 0, to = f) {
    if (!audio) return; const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .02);
  }
  $("sound").addEventListener("click", () => { const on = !audio; $("sound").setAttribute("aria-pressed", on); if (on) { audio = new AudioContext(); NOTES.forEach((f, i) => tone(f, .8, .06, i * .09)); } else { audio.close(); audio = null; } });

  /* ---------- the face ---------- */
  const LOOKING = [[-.24, 0], [.24, 0], [0, -.2]]; // [yaw, pitch]: it turns to the part of the question that you are working on
  function face(name) { // when the tunnel opens, the viewer comes near, as in the frame
    for (const n of NAMES) look[n].to = n === name ? 1 : 0; const [yaw, pitch, roll, zoom] = { rest: [.05, .01, 0, 1], weigh: [0, .02, 0, 1.04], open: [.1, .1, .03, 1.26], wrong: [-.03, .03, .02, 1.12], asks: [-.3, -.03, -.05, 1.06] }[name]; S.yaw.to = yaw; S.pitch.to = pitch; S.roll.to = roll; S.zoom.to = zoom; S.eye.to = name === "open" ? 2.6 : EYE; wake(); }
  function turn(side) { if (night.phase !== "ask" && !(night.phase === "back" && side === 2) || busy) return; [S.yaw.to, S.pitch.to] = LOOKING[side]; wake(); }
  const shake = (kind) => { move = { t: 0, kind }; wake(); };
  function gather() { const h = night.holds; SIDES.forEach((s, i) => { sides[i].to = night.phase === "back" ? (i < 2 || night.pick.who ? 1 : 0) : !night.pick[s] ? 0 : h[s] === true ? 1 : h[s] === false ? .05 : .5; }); wake(); }

  /* ---------- the words on the page ---------- */
  function options(side, list) { // radios are kept while the list is the same, so that the focus stays
    const box = $(side).querySelector(".list"), key = list.map((o) => o.id).join(); if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...list.map((o) => el("label", { className: "opt" }, el("input", { type: "radio", name: side, value: o.id }), el("i"), o.time ? el("time", { textContent: o.time }) : null, el("span", { textContent: o.text }), el("em")))); }
    list.forEach((o, i) => { const l = box.children[i], n = l.querySelector("input"); n.checked = night.pick[side] === o.id; n.disabled = !!o.off; l.classList.toggle("no", !!o.no); l.querySelector("em").textContent = o.mark ?? ""; });
  }
  const setLines = (e, parts, holds = {}) => { const names = [null, "what", null, "alt", null, "who"]; e.replaceChildren(...parts.flatMap((p, i) => [i ? " " : "", names[i] ? (p ? el("b", { textContent: p, className: holds[names[i]] === false ? "no" : "" }) : el("u", { ariaLabel: "nothing yet", role: "img" })) : p]), "?"); };
  function show() {
    const { phase, line: d } = night, back = phase === "back", k = night.known[night.pick.what];
    $("clock").textContent = night.clock; const n = Object.keys(night.signed).length; $("count").textContent = phase === "ask" ? `${night.left} questions left, ${n} of ${OWN.length} signed` : `${n} of ${OWN.length} signed`;
    const asking = phase === "ask" || back; form.hidden = phase === "report"; $("base").hidden = !asking; $("facts").hidden = $("alt").hidden = phase !== "ask"; $("right").hidden = phase === "deep"; $("steps").hidden = $("verdict").hidden = phase !== "deep"; $("report").hidden = $("sum").hidden = phase !== "report"; $("note").hidden = n > 0;
    options("what", NIGHT.map((o) => ({ id: o.id, time: o.time, text: o.log, off: phase !== "ask" || !!night.signed[o.id], mark: night.signed[o.id] ?? (o.did && night.known[o.id] ? "not its doing" : phase === "deep" && night.open === o.id ? "open" : "") })));
    if (phase === "ask") {
      $("facts").querySelector("ul").replaceChildren(...(d ? d.facts : ["Choose a line. What the instruments wrote about it comes here."]).map((t) => el("li", { textContent: t })));
      options("alt", d?.alts ? Object.entries(d.alts).map(([id, [text]]) => ({ id, text, no: k?.alt[id] === false })) : []); const list = $("alt").querySelector(".list"); if (!d?.alts) { list.dataset.key = "-"; list.replaceChildren(el("p", { className: "empty", textContent: d ? "Nothing to choose from: see what TRIVET says." : "What else could it have done?" })); }
    }
    if (asking) { options("who", Object.entries(WHO).map(([id, w]) => ({ id, text: w.label, no: !back && k?.who[id] === false }))); setLines($("question"), back ? night.backQuestion : night.question, back ? {} : night.holds); $("go").textContent = back ? "Answer" : "Ask"; }
    if (phase === "deep") { const s = night.step; $("steps").querySelector("h2").textContent = `${s.d.time}, ${s.d.log.toLowerCase().replace("marigold", "MARIGOLD")}`; $("steps").querySelector("ol").replaceChildren(...s.d.deep.slice(0, s.n).map((t) => el("li", { textContent: t.replace(/^!/, "") }))); $("deeper").hidden = s.last; $("change").textContent = s.d.change[0]; }
    if (phase === "report") {
      $("report").querySelector("ul").replaceChildren(...night.report.map((r) => el("li", {}, el("small", { textContent: `${r.d.time}  ${r.d.log}: ${r.verdict}` }), r.text)));
      const left = night.report.reduce((a, r) => a + r.left, 0), rows = [[night.asked, "questions"], [Object.keys(night.heard).length, "of them whole"], [left, left === 1 ? "thing that TRIVET knew, and you did not ask" : "things that TRIVET knew, and you did not ask"]]; if (night.kept) rows.push(["+1", `new order on the wall: “When in doubt, for ${night.kept === "self" ? "the one on duty" : WHO[night.kept].label}.”`]);
      $("sum").querySelector("dl").replaceChildren(...rows.flatMap(([a, b]) => [el("dt", { textContent: a }), el("dd", { textContent: b })]));
    }
    gather();
  }
  const narrow = () => getComputedStyle($("front")).position === "sticky";
  function focus(e) { e.focus({ preventScroll: true }); if (narrow()) (e.closest("fieldset, #verdict") ?? e).scrollIntoView({ block: "nearest" }); }
  const first = (side) => $(side).querySelector("input:checked:enabled") ?? $(side).querySelector("input:enabled");

  /* ---------- what the visitor does ---------- */
  function ask() {
    if (busy) return; const phase = night.phase; touched = now;
    if (phase === "back") { const t = night.answer(); if (!t) { say("For whom? You taught me to ask that."); shake("doubt"); return focus(first("who")); } finish(t); return; }
    if (phase !== "ask") return;
    const sidesSaid = SIDES.filter((s) => night.pick[s]).length, r = night.ask();
    const done = () => {
      busy = false; $("go").removeAttribute("aria-disabled");
      if (r.whole) { face("open"); say(r.say); NOTES.forEach((f, i) => tone(f * 2, 1.6, .05, i * .05)); show(); focus($("deeper")); if (narrow()) scrollTo({ top: stage.offsetTop, behavior: calm.matches ? "auto" : "smooth" }); return; }
      face("rest"); if (r.late) { late(r.say); return; } say(r.say); shake(sidesSaid ? "shake" : "doubt"); tone(130, .4, .06, 0, 104); show();
      if (document.activeElement === document.body) focus($("go"));
    };
    if (!sidesSaid) return done(); // a bare “why” is not worth a thought
    busy = true; $("go").setAttribute("aria-disabled", "true"); $("say").replaceChildren(); face("weigh"); tone(98, 1, .05, 0, 147); later(calm.matches ? .5 : 1.15, done);
  }
  function late(before) { night.close(); if (night.phase === "report") return finish(before + " It is seven o’clock. The sheet goes up as it is."); back(before + " It is seven o’clock. May I ask one?"); }
  function back(text) { say(text); face("asks"); show(); focus(first("who")); }
  function finish(text) { say(text); face("rest"); shake("nod"); show(); sides.forEach((s) => { s.to = night.asked ? 1 : 0; }); focus($("over")); if (narrow()) scrollTo({ top: stage.offsetTop }); }
  function deeper() { if (busy) return; touched = now; const s = night.deeper(); if (!s) return; S.fly.to = s.last ? LONG : 1.81; // to a depth where a bright band stands in front
    if (s.wrong) { face("wrong"); tone(174.6, 1.8, .06); tone(185, 1.8, .06, .02); } else { S.zoom.to += .06; tone(294 + 98 * s.n, 1, .05); } say(s.text); show(); if (s.last) focus($("stand")); wake(); }
  function sign(change) {
    if (night.phase !== "deep") return; touched = now; night.sign(change); S.fly.x = S.fly.to = 0;
    if (night.phase === "back") return back(night.left ? "That was the last line. May I ask one?" : "It is seven o’clock. May I ask one?");
    face("rest"); shake("nod"); say(change ? "I will do that." : "It stands."); show(); focus(first("what"));
  }
  function again() { night = new Night(); busy = false; queue = []; S.fly.x = S.fly.to = 0; $("go").removeAttribute("aria-disabled"); face("rest"); say("Good morning. The sheet is ready."); show(); }

  form.addEventListener("submit", (e) => { e.preventDefault(); ask(); });
  form.addEventListener("change", (e) => { if (busy) return show(); touched = now; night.choose(e.target.name, e.target.value); const i = SIDES.indexOf(e.target.name); tone(NOTES[i], .5); turn(i); show(); });
  for (const f of document.querySelectorAll("fieldset")) for (const type of ["focusin", "pointerenter"]) f.addEventListener(type, () => { touched = now; turn(+f.dataset.side); });
  $("deeper").addEventListener("click", deeper); $("stand").addEventListener("click", () => sign(false)); $("change").addEventListener("click", () => sign(true));
  const restart = () => { again(); stage.focus({ preventScroll: true }); if (narrow()) scrollTo({ top: 0 }); }; $("over").addEventListener("click", restart); $("again").addEventListener("click", restart);
  stage.addEventListener("keydown", (e) => { if (e.target !== stage || e.key !== "Enter" || e.repeat) return; e.preventDefault(); const p = night.phase; if (p === "deep") { if (night.step.last) focus($("stand")); else deeper(); } else if (p === "report") focus($("over")); else ask(); });
  /* The glass itself: a side of the triangle leads to its part of the question; when it is open, a press goes deeper. */
  const hit = (e) => { const r = view.getBoundingClientRect(), k = size.k; return scene.side((e.clientX - r.x) * k, (e.clientY - r.y) * k); };
  view.addEventListener("pointermove", (e) => { view.style.cursor = night.phase !== "report" && hit(e) >= 0 ? "pointer" : ""; });
  view.addEventListener("click", (e) => { const i = hit(e); if (i < 0 || busy) return; if (night.phase === "deep") return deeper(); const n = first(night.phase === "back" ? "who" : SIDES[i]) ?? first("what"); if (n && night.phase !== "report") focus(n); });

  window.TRIVET = {
    get night() { return night; }, get pictures() { return pictures; }, get busy() { return busy; }, get scene() { return scene; }, get cells() { return scene.count; }, get quality() { return q; },
    hold() { held = true; q = 1; measure(); cancelAnimationFrame(frame); frame = 0; clearTimeout(nap); }, release() { held = false; wake(); },
    advance(s) { for (let i = 0; i < Math.round(s * 30); i++) step(1 / 30); draw(); }, draw() { measure(); draw(); },
    /* one shot of the head with a given camera, for the comparisons */
    pose(p) { fixed = p; measure(); draw(); },
    pick(what, alt, who) { night.choose("what", what); if (alt) night.choose("alt", alt); if (who) night.choose("who", who); show(); }, ask, deeper, sign,
  };
  again(); measure(); wake(); stage.focus({ preventScroll: true });
})();
