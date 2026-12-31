/* HEARSAY — time, keys, pointer, sound and the desk. Nothing is drawn when nothing moves. */
"use strict";
(() => {
  const { ERRANDS, WORD, END } = TEXTS, $ = (id) => document.getElementById(id), screen = $("screen"), ctx = screen.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const walk = new WALK.Walk(), A = { view: "map", close: false, cam: null, from: null, to: null, glide: 1, grow: 0, wave: 0, look: "idle", lookT: 0, drawn: 0, over: false, frozen: false, hold: null };
  const GLIDE = 1.4, SEARCH = 2.2, FLY = 2; // seconds, ours: no picture moves
  let W = 0, H = 0, k = 1, dots = 1, cap = 1, fast = .7, slow = 200, rough = false, kept = null, last = 0, asked = 0, frames = 0, took = 0, edge = "", heardCall = null, ready = false;
  walk.patient = calm.matches;

  /* ---- where the camera wants to be ---- */
  const narrow = () => W / k < 900;
  function goal() {
    if (A.hold) return A.hold;
    if (A.view === "find") return A.look === "idle" || A.look === "search" ? { ...SCREENS.FAR } : SCREENS.targetCam(walk.errand.goal);
    if (A.view === "review") { const d = walk.done[walk.n]; return d ? SCREENS.reviewCam(d, W / k) : { ...SCREENS.FAR }; }
    if (A.close) return SCREENS.closeCam(walk.place, walk.heading);
    if (narrow()) { const p = walk.place, h = walk.heading; return SCREENS.mapCam([p[0] + Math.cos(h) * 90, p[1] + Math.sin(h) * 90]); }
    return SCREENS.mapCam(walk.errand.view);
  }
  function aim(cut) { const to = goal(); if (cut || calm.matches || !A.cam || !("dim" in to) !== !("dim" in A.cam)) { A.cam = to; A.to = null; A.glide = 1; } else if (JSON.stringify(to) !== JSON.stringify(A.to ?? A.cam)) { A.from = A.cam; A.to = to; A.glide = 0; } draw(); }
  const follows = () => A.view === "map" && (A.close || narrow());

  /* ---- time ---- */
  const moving = () => A.glide < 1 || A.grow < 1 || (A.view === "map" && walk.stage === "walk" && !(walk.stand && walk.patient)) || (A.view === "find" && (A.look === "search" || A.look === "fly"));
  function step(s) {
    if (A.glide < 1) { A.glide = Math.min(1, A.glide + s / (A.look === "fly" ? FLY : GLIDE)); A.cam = SCREENS.mix(A.from, A.to, A.glide); if (A.glide === 1) A.to = null; }
    if (A.grow < 1) A.grow = calm.matches ? 1 : Math.min(1, A.grow + s / 1.1);
    if (A.view === "map" && walk.stage === "walk") {
      const n = walk.event, was = walk.stage, strike = walk.striking; walk.step(s); A.wave += s; ring(strike);
      if (walk.event !== n && walk.stage === "walk" && walk.plan?.by === "parrot") sound("parrot"); if (walk.stage !== was) { sound("home"); aim(); }
      const now = walk.a + walk.b + Math.floor(walk.d / 130); if (now !== edge) { edge = now; if (follows()) aim(); }
    }
    if (A.view === "find" && A.look === "search") { A.lookT = Math.min(1, A.lookT + s / SEARCH); if (A.lookT === 1) { A.look = calm.matches ? "found" : "fly"; aim(); } }
    else if (A.view === "find" && A.look === "fly" && A.glide === 1) A.look = "found";
  }
  function advance(s) { for (; s > 1e-6; s -= .05) step(Math.min(s, .05)); desk(); }
  function tick(now) { asked = 0; if (A.frozen) return; const s = Math.min(.12, (now - last) / 1000 || 0); if (now - last < 26 && last && moving()) return ask(); last = now; if (moving()) { advance(s); paint(); if (moving()) ask(); else { last = 0; paint(); } } else { last = 0; paint(); } }
  const ask = () => { if (!asked && !A.frozen) asked = requestAnimationFrame(tick); }, draw = () => { if (A.frozen) return; if (!last) last = performance.now(); ask(); };

  /* ---- pictures ---- */
  function size() { const r = screen.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dots = Math.min(2, devicePixelRatio || 1); k = W < 700 ? Math.max(W / 560, H / 675) : Math.min(W / 1200, H / 675); MAP.forget(); kept = null; }
  /* The town stays as one picture until the camera moves. On the way it has fewer points, as many as this machine can do. */
  function town() {
    const c = A.cam, way = A.glide < 1, id = [A.view, A.look === "found", walk.n, c.x, c.y].join(); let q = way ? fast : cap;
    /* A key gets a quick picture first when the good one takes long; the good one follows at once. */
    rough = !way && !A.frozen && slow > 120 && fast < cap && kept?.id !== id; if (rough) q = Math.min(fast, .5); const key = [A.view, A.look, walk.n, c.x, c.y, c.yaw, c.pitch, c.high, c.dim, W, H, dots * q].map((v) => typeof v === "number" ? +v.toFixed(3) : v).join(); if (kept?.key === key) return kept.c;
    const w = Math.round(W * dots * q), h = Math.round(H * dots * q), t = performance.now(), p = kept && kept.c.width === w && kept.c.height === h ? kept.c : MAP.canvas(w, h), g = p.getContext("2d"); g.setTransform(dots * q, 0, 0, dots * q, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const L = MAP.lens(c, W, H, k); if (A.view === "map") MAP.town(g, L, { block: walk.errand.block, glow: walk.errand.glow, dim: c.dim, quick: way || rough }); else { const done = A.view === "review" && walk.done[walk.n], near = A.view === "find" && (A.look === "found" || (A.look === "fly" && A.glide > .5)); MAP.greyTown(g, L, done ? { quick: way || rough, mode: "review", spots: SCREENS.SPOTS.review, lit: SCREENS.lit.review(done) } : near ? { quick: way || rough, mode: "target", spots: SCREENS.SPOTS.found, lit: SCREENS.lit.target(walk.errand) } : { quick: way || rough, mode: "far", spots: SCREENS.SPOTS.find }); }
    g.getImageData(0, 0, 1, 1); const ms = performance.now() - t; if (!way && !rough) slow = ms; if (way || rough) fast = MAP.clamp(ms > 400 ? fast * .4 : ms > 45 ? fast * .8 : ms < 16 ? fast * 1.1 : fast, .3, 1); else if (ms > 400) cap = Math.max(.35, cap * .6);
    kept = { key, id, c: p }; return p;
  }
  function paint() {
    if (!W) return; const t = performance.now(), w = Math.round(W * dots), h = Math.round(H * dots); if (screen.width !== w || screen.height !== h) { screen.width = w; screen.height = h; }
    const g = ctx, L = MAP.lens(A.cam, W, H, k); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(town(), 0, 0, w, h); g.setTransform(dots, 0, 0, dots, 0, 0);
    if (A.view === "map") {
      if (A.grow < 1) tiles(g, A.grow); const still = calm.matches || walk.stage !== "walk";
      SCREENS.map(g, L, walk, { close: A.close, grow: MAP.clamp((A.grow - .35) / .65), wave: still ? null : A.wave, beat: still ? .3 : A.wave * .8 % 1, bare: A.bare });
    } else if (A.view === "find") { SCREENS.find(g, L, walk, { phase: A.look, t: A.lookT }); SCREENS.sides(g, W, H); }
    else { const d = walk.done[walk.n]; if (d) SCREENS.review(g, L, d, ERRANDS[d.n], { t: MAP.clamp(A.grow) }); SCREENS.sides(g, W, H); }
    frames++; took = performance.now() - t; label(); if (rough) ask();
  }
  /* a new map comes in square by square */
  function tiles(g, t) { const s = 74 * k, R = CITY.seeded(31); g.fillStyle = "#000"; for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) if (R() * .5 > t) g.fillRect(x, y, s + 1, s + 1); }

  /* ---- the desk ---- */
  const time = (s) => { const n = Math.abs(Math.trunc(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; }, set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  const CALLS = [["left", "← Left"], ["on", "↑ Straight on"], ["right", "Right →"], ["back", "↓ Turn round"], ["wait", "Wait", "W"]];
  function keysNow() {
    const n = walk.n, next = ERRANDS[n + 1];
    if (A.view === "find") return A.look === "idle" ? [["lookup", "Look it up", "Enter"]] : A.look === "found" ? [["tomap", "To the map", "Enter"]] : [["skip", "Skip the search", "Enter"]];
    if (A.view === "review") return !walk.done[n] ? [["tomap", "To the map", "Enter"]] : next ? [["next", `Next: ${next.title.toLowerCase()}`, "Enter"]] : A.over ? [["again", "Start again", "Enter"]] : [["finish", "Finish the day", "Enter"]];
    return walk.stage === "ready" ? [["begin", "Talk to Wilf", "Enter"]] : walk.stage === "there" ? [["review", "See the way he went", "Enter"]] : walk.stuck ? [["hurry", "Tell him to come on", "Enter"]] : CALLS.map((c) => c[0] === "wait" && walk.waiting ? ["wait", "Walk on", "W"] : c);
  }
  function now() {
    const e = walk.errand, d = walk.done[walk.n];
    if (A.view === "find") return A.look === "found" ? `${e.item}. It belongs at: ${e.place}. ${e.card}` : A.look === "idle" ? `${e.item}. Somebody must know where it belongs. Ask the card index.` : "The cards are being asked.";
    if (A.view === "review") return !d ? "Red is the way he goes, white is the quickest way. There is nothing here until he arrives." : A.over ? END[["none", "some", "some", "all"][walk.done.filter((q) => q.ok).length]] : `Red is the way he went, white is the quickest one. ${d.walked - d.best < 40 ? "They are the same street for street." : `He went ${d.walked - d.best} steps further than he had to.`} ${d.ok ? "He was in time." : "He was late."}`;
    if (walk.stage === "ready") return e.brief; if (walk.stage === "there") return `${walk.left >= 0 ? `Delivered, with ${time(walk.left)} to spare.` : `Delivered, ${time(walk.left)} late.`}`;
    if (walk.stuck) return `He walked into the red street. ${e.why}: this takes time.`; return e.quirk;
  }
  function desk() {
    if (!ready) return; const w = walk, map = A.view === "map", go = map && w.stage === "walk", p = go ? w.plan : null, keys = keysNow(), sig = keys.map((q) => q.join()).join("|"), box = $("keys");
    set("said", `“${w.said}”`); set("now", now());
    const h = $("heard"), wrong = w.mis && w.heard; h.className = wrong ? "wrong" : "";
    const line = !go ? "" : wrong ? `You said ${WORD[w.mis]}. He heard *${WORD[w.heard]}*.` : w.striking ? "*It is striking.* He hears nothing." : w.heard ? `He heard *${WORD[w.heard]}*.` : w.errand.id === "clock" ? `The clock strikes in ${Math.ceil(w.strikesIn)}.` : w.errand.id === "parrot" && w.last ? `The parrot still says *${WORD[w.last]}*.` : "He is listening.";
    if (h.dataset.t !== line) { h.dataset.t = line; h.replaceChildren(...line.split("*").map((t, i) => { if (i % 2) { const b = document.createElement("b"); b.textContent = t; return b; } return t; })); }
    const due = w.stage === "ready" ? w.errand.due : w.left; set("due-what", due < 0 ? "LATE BY" : w.stage === "there" ? "TO SPARE" : "NEEDED IN"); set("due", time(due)); $("due").className = due < 0 ? "late" : "";
    set("next", !go ? "–" : w.b === w.errand.goal ? "THE DOOR" : w.stand ? "HE WAITS FOR YOU" : p.call ? WORD[p.call] : w.patient ? "HE WILL ASK" : "HE WILL STOP"); $("close").setAttribute("aria-pressed", A.close); $("patient").setAttribute("aria-pressed", w.patient);
    for (const v of ["map", "find", "review"]) $("tab-" + v).setAttribute("aria-selected", A.view === v);
    if (box.dataset.sig !== sig) {
      const f = document.activeElement, id = f?.dataset?.act, mine = box.contains(f) || (f === document.body && box.dataset.sig), same = box.childElementCount === keys.length;
      if (same && keys.every((q, i) => box.children[i].dataset.act === q[0])) keys.forEach((q, i) => fillKey(box.children[i], q)); else box.replaceChildren(...keys.map((q) => { const b = document.createElement("button"); b.type = "button"; b.dataset.act = q[0]; if (keys.length === 1) b.className = "first"; b.onclick = () => act(q[0]); fillKey(b, q); return b; }));
      box.dataset.sig = sig; if (mine) (box.querySelector(`[data-act="${id}"]`) ?? box.querySelector('[data-act="on"]') ?? box.firstElementChild).focus({ preventScroll: true });
    }
  }
  function fillKey(b, [, text, key]) { b.textContent = text; if (key) { const q = document.createElement("kbd"); q.textContent = key; b.append(" ", q); } }
  function label() { const w = walk, t = A.view === "map" ? `Map of Ottermouth. Wilf is on ${CITY.street(w.a, w.b)}. Next corner: ${CITY.NEXT[w.b].map((n) => CITY.street(w.b, n)).filter((s, i, l) => l.indexOf(s) === i && s !== CITY.street(w.a, w.b)).join(", ") || "none"}.${w.want && w.stage === "walk" ? ` The green line goes ${WORD[w.want].toLowerCase()} there.` : ""}` : A.view === "find" ? "The town in grey, with the place that the card index finds." : "The town in grey, with the way he went and the quickest one."; if (screen.getAttribute("aria-label") !== t) screen.setAttribute("aria-label", t); }

  /* ---- what the visitor does ---- */
  function go(view) { A.view = view; if (view === "review") A.grow = calm.matches ? 1 : 0; aim(true); }
  function act(what) {
    if (!keysNow().some((q) => q[0] === what)) return false; const w = walk; let done = true;
    if (WORD[what]) { done = w.call(what); sound(w.striking ? "bell" : w.mis ? "wrong" : "call"); if (what === "back" || w.d === 0) aim(); }
    else if (what === "hurry") { w.call("on"); sound("call"); }
    else if (what === "begin") { w.begin(); edge = w.a + w.b + 0; sound("call"); }
    else if (what === "lookup") { A.look = calm.matches ? "found" : "search"; A.lookT = 0; aim(true); }
    else if (what === "skip") { A.look = "found"; aim(true); }
    else if (what === "tomap") { A.grow = calm.matches || w.stage !== "ready" ? 1 : 0; go("map"); }
    else if (what === "review") go("review");
    else if (what === "next") { w.open(w.n + 1); A.look = "idle"; A.lookT = 0; go("find"); }
    else if (what === "finish") A.over = true;
    else if (what === "again") { w.done = []; A.over = false; w.open(0); A.look = "idle"; A.grow = 0; go("map"); }
    desk(); draw(); return done;
  }
  function turn() { A.close = !A.close; if (A.view === "map") aim(); desk(); draw(); }
  function patient() { walk.patient = !walk.patient; desk(); draw(); }
  function show(view) { if (view !== A.view) { go(view); desk(); } }

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const tab = { F1: "map", F2: "find", F3: "review" }[e.key]; if (tab) { e.preventDefault(); show(tab); return; }
    if (e.target.closest?.(".site-bar")) return; const call = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "on", ArrowDown: "back", w: "wait" }[e.key] ?? { W: "wait" }[e.key], keys = keysNow();
    if (call) { if (keys.some((q) => q[0] === call)) { e.preventDefault(); if (!e.repeat) act(call); } return; }
    if (e.repeat) return; if (e.key === "v" || e.key === "V") turn(); else if (e.key === "p" || e.key === "P") patient();
    else if (e.key === "Enter" && !e.target.closest?.("button, a") && keys.length === 1) { e.preventDefault(); act(keys[0][0]); }
  });
  for (const v of ["map", "find", "review"]) $("tab-" + v).onclick = () => show(v);
  $("close").onclick = turn; $("patient").onclick = patient;
  /* A press on a street that leaves the next corner says that street; a press on Wilf tells him to wait. */
  const spots = () => { if (A.view !== "map" || walk.stage !== "walk" || walk.stuck) return []; const L = MAP.lens(A.cam, W, H, k), Q = CITY.NODES[walk.b], out = Object.entries(walk.ways).map(([c, n]) => { const p = CITY.NODES[n], d = CITY.dist(walk.b, n); return [c, L(Q[0] + (p[0] - Q[0]) * 60 / d, Q[1] + (p[1] - Q[1]) * 60 / d)]; }); out.push(["wait", L(...walk.place)]); return out.filter((q) => q[1]); };
  const hit = (e) => { const r = screen.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y; let best = null, d = 48; for (const [c, p] of spots()) { const m = Math.hypot(p[0] - x, p[1] - y); if (m < d) { d = m; best = c; } } return best; };
  screen.addEventListener("click", (e) => { const c = hit(e); if (c) act(c); }); screen.addEventListener("pointermove", (e) => { screen.style.cursor = hit(e) ? "pointer" : ""; });

  /* ---- sound: a few tones made here, off until asked for ---- */
  let audio = null, on = false, rung = -1;
  function tone(f, to, s, type = "sine", v = .12, at = 0) { const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + s); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + s); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + s + .02); }
  function sound(what) { if (!on) return; if (what === "call") tone(880, 860, .07, "square", .04); else if (what === "wrong") { tone(92, 88, .3, "sawtooth", .09); tone(73, 70, .4, "sawtooth", .09, .22); } else if (what === "bell") { tone(523, 520, 1.4, "sine", .13); tone(1318, 1310, .7, "sine", .05); } else if (what === "parrot") { tone(900, 1700, .12, "sawtooth", .05); tone(1600, 700, .18, "sawtooth", .05, .13); } else [392, 494, 587, 784].forEach((f, i) => tone(f, f, .5, "triangle", .08, i * .11)); }
  function ring(was) { const s = walk.striking; if (s && Math.floor(walk.clock) !== rung) { rung = Math.floor(walk.clock); sound("bell"); } if (was !== s) desk(); }
  $("sound").onclick = () => { on = !on; $("sound").setAttribute("aria-pressed", on); if (on) { audio ??= new AudioContext(); audio.resume(); sound("call"); } };

  calm.addEventListener("change", () => { if (calm.matches) walk.patient = true; aim(true); desk(); });
  document.addEventListener("visibilitychange", () => { last = 0; draw(); });
  (document.fonts?.ready ?? Promise.resolve()).then(async () => { await Promise.all(["400", "700"].map((w) => document.fonts.load(`${w} 12px "Hearsay Sans"`).catch(() => {}))); size(); ready = true; desk(); size(); A.grow = calm.matches ? 1 : 0; aim(true); new ResizeObserver(() => { const r = screen.getBoundingClientRect(); if (Math.abs(r.width - W) > .5 || Math.abs(r.height - H) > .5) { size(); aim(true); if (A.frozen) paint(); } }).observe(screen); if (document.activeElement === document.body) screen.focus({ preventScroll: true }); H_.ready = true; });

  /* For tests and captures: the clock by hand. */
  const H_ = window.HEARSAY = { walk, A, act, show, turn, moving, spots, ready: false, get frames() { return frames; }, get took() { return took; }, get quality() { return [cap, fast]; }, get k() { return k; },
    freeze() { A.frozen = true; if (asked) cancelAnimationFrame(asked); asked = 0; }, resume() { A.frozen = false; last = 0; draw(); }, skip(s) { advance(s); aim(false); paint(); }, paint, cam(c) { A.hold = c; aim(true); paint(); }, size: (w, h) => { W = w; H = h; } };
})();
