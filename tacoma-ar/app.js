"use strict";
/* TRACES, the page: keys, pointer, bar, texts over the picture, sound, and the loop.
   window.TRACES is for test.js and capture.js, not part of the tribute. */
(() => {
  const C = window.CORE, S = window.STORY, V = window.VIEW, D = window.DESK, $ = (id) => document.getElementById(id), { clamp, ease } = C;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), stage = $("stage"), world = $("world"), HELD = !!window.TRACES_HOLD;
  const NAMES = { hall: "hall", kitchen: "kitchen", workshop: "workshop", lamp: "lamp room" }, MODE = { play: "Running", pause: "Held", back: "Going back", fwd: "Going on", end: "Once more?" };
  let G, clock = 0, talk, held, door, keys = new Set(), resume = false, spoken = "", hintFor = 0, tip = "";

  function start() {
    G = new C.Game({ calm: still.matches }); talk = { bruna: 0, teo: 0, ada: 0, jon: 0, warden: 0 }; held = 0; door = 0; keys.clear(); resume = false; tip = ""; spoken = ""; D.start(G, closed); D.render(); document.querySelectorAll("#follow button").forEach((b) => b.remove());
    for (const [i, id] of S.IDS.entries()) { const b = document.createElement("button"); b.type = "button"; b.id = "f-" + id; b.style.setProperty("--c", S.PEOPLE[id].tint); b.setAttribute("aria-pressed", "false"); b.disabled = true; b.innerHTML = `${S.PEOPLE[id].name.split(" ")[0]} <kbd>${i + 1}</kbd>`; b.setAttribute("aria-label", `Follow ${S.PEOPLE[id].name}`); b.addEventListener("click", (e) => { G.after(id); after(e); }); $("follow").append(b); }
    $("sign").hidden = false; $("name").value = ""; $("name").focus({ preventScroll: true });
  }
  /* a click gives the keyboard back to the picture; Enter on a button leaves it there */
  const after = (e) => { if (e?.detail > 0) world.focus({ preventScroll: true }); changed(); };
  const say = (text, s = 6) => { tip = text; hintFor = s; };

  /* ---------- what the rules tell ---------- */
  const FACTS = { birds: "A reason for the report: the birds.", bearing: "A reason for the report: the hot bearing.", boat: "A reason for the report: the mail boat.", fuse: "A reason for the report: a fuse.", lever: "You saw the lamp room at 01:18. That is for the report.", others: "You know where the other three were at 01:18. That is for the report." };
  function events() {
    for (const e of G.events.splice(0)) {
      if (e.kind === "sign") { $("sign").hidden = true; world.focus({ preventScroll: true }); say("Enter, or the button in the picture, brings the traces back.", 60); hum(); }
      else if (e.kind === "recover") { sweep(180, 900, 2.5, .05); world.focus({ preventScroll: true }); say("", 0); }
      else if (e.kind === "play") { for (const b of document.querySelectorAll("#follow button")) b.disabled = false; $("mine").disabled = false; say("They will part. Follow one of them: 1 to 4, or the buttons.", 14); G.aim = [-7.6, 3.3, 1.3]; }
      else if (e.kind === "mode") { if (e.mode === "end") say("That was the evening. Go back and follow somebody else, or write the report on your desktop.", 20); tick(e.mode === "play" ? 660 : 440); }
      else if (e.kind === "follow") { for (const id of S.IDS) $("f-" + id)?.setAttribute("aria-pressed", String(e.who === id)); if (e.who) say(`Following ${S.PEOPLE[e.who]?.name ?? "Warden"}. Move, and you are on your own again.`, 5); }
      else if (e.kind === "fact" && FACTS[e.fact]) { say(FACTS[e.fact], 7); tick(880); }
      else if (e.kind === "door") { sweep(120, 70, .7, .06); say("The door slides open.", 3); }
      else if (e.kind === "desk" || e.kind === "own") { D.render(); tick(520); }
      else if (e.kind === "tab") { say(S.CHART.tabs[G.tab].say, 8); tick(700); }
      else if (e.kind === "file") tick(760); else if (e.kind === "broken") tick(160);
      else if (e.kind === "ending") tick(330);
    }
  }
  function closed() { D.stop(); G.close(); D.render(); if (resume) { G.set("play"); resume = false; } world.focus({ preventScroll: true }); changed(); }
  function mine(card) { if (G.stage !== "play") return; if (G.own) return closed(); if (G.mode === "play") { resume = true; G.set("pause"); } else if (G.mode !== "end") G.set("pause"); G.mine(card); changed(); }

  /* ---------- the texts over the picture ---------- */
  let last = {};
  const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }, show = (id, v) => { const e = $(id); if (e.hasAttribute("hidden") === !!v) e.toggleAttribute("hidden", !v); };
  const typed = (text, t, rate = 30) => still.matches ? text : text.slice(0, Math.max(0, Math.floor(t * rate)));   /* letter by letter (A-); the rate is ours */
  function whom() {
    if (G.stage !== "play") return null; const cap = G.caption, w = world.clientWidth, h = world.clientHeight; let best = null;
    for (const id of [...S.IDS, "warden"]) { const p = C.where(id, G.t), d = Math.hypot(p.x - G.me.x, p.y - G.me.y), q = V.project(p.x, p.y, p.h ?? 1.3); if (!q || d > 6.5 || !C.sees(G.me.x, G.me.y, p.x, p.y, G.open)) continue; const off = Math.hypot((q[0] - w / 2) / h, (q[1] - h / 2) / h * .5); if (off > .3) continue; const k = off + d * .03 + (id === "warden" ? .08 : 0) - (cap?.who === id ? .06 : 0); if (!best || k < best.k) best = { id, k }; }
    return best?.id ?? cap?.who ?? null;
  }
  function hud() {
    stage.dataset.stage = G.stage; const act = G.act, playing = G.stage === "play", desk = !!(G.desk || G.own);
    /* S5, the warning; S1, what can be brought back */
    const T = G.since; let news = "", found = "";
    if (G.stage === "found") { const a = "THE GREAT LAMP WAS DARK FOR ELEVEN MINUTES.", b = "WHO TURNED IT OFF, AND WHY?"; news = typed(a, T, 24) + "\n" + typed(b, T - a.length / 24, 24); found = "TRACES OF FOUR PEOPLE IN THIS HOUSE.|Left 9 nights ago"; }
    else if (G.stage === "recovering") { if (T < 1.1) found = "TRACES OF FOUR PEOPLE IN THIS HOUSE.|Left 9 nights ago"; else if (T < 5.4) found = typed("Traces of the evening… brought back!", T - 1.2, 22); }
    if (last.news !== news) { last.news = news; $("news").replaceChildren(...news.split("\n").flatMap((s) => [document.createTextNode(s), document.createElement("br")])); }
    if (last.found !== found) { last.found = found; const [a, b] = found.split("|"); $("found").replaceChildren(document.createTextNode(a)); if (b) { const s = document.createElement("small"); s.textContent = b; $("found").append(s); } }
    $("found").style.opacity = G.stage === "recovering" ? clamp(5.4 - T) : 1;
    /* the marked action */
    const label = desk ? null : act; show("act", label); if (label) set("act-text", label.text);
    const q = label?.x !== undefined && label.id !== "door" ? V.project(label.x, label.y, label.h) : null, spot = $("spot"), inside = q && q[0] > 0 && q[0] < world.clientWidth && q[1] > 0 && q[1] < world.clientHeight; show("spot", inside); if (inside) { spot.style.left = q[0] + "px"; spot.style.top = q[1] + "px"; }
    /* the label */
    const who = desk && G.desk ? G.desk : desk ? null : whom(); show("tag", who); if (who && last.who !== who) { const p = S.PEOPLE[who] ?? S.HELPER; last.who = who; $("tag-name").textContent = p.name; $("tag-job").textContent = p.job; $("tag").style.setProperty("--edge", p.edge); $("tag-face").innerHTML = who === "warden" ? D.RING : D.face(who); } if (!who) last.who = null;
    /* what is said */
    const line = playing ? G.caption : null; show("caption", line && !G.own); if (line) { const n = (S.PEOPLE[line.who] ?? S.HELPER).name.split(" ")[0]; set("caption-who", n); set("caption-text", line.text); if (spoken !== line.id && G.mode === "play") { spoken = line.id; } } else spoken = "";
    /* the bar */
    show("player", playing && !G.own); if (playing) {
      const m = G.mode; set("p-mode", MODE[m]); set("p-time", `${D.stamp(G.t)} / ${D.stamp(S.END)}`); $("p-mark").setAttribute("transform", `translate(${(829 + G.t / S.END * 444).toFixed(1)} 0)`);
      const icon = m === "play" ? "pause" : m === "end" ? "again" : "play"; if (last.icon !== icon) { last.icon = icon; for (const k of ["pause", "play", "again"]) $("p-" + k).style.display = k === icon ? "" : "none"; $("b-play").setAttribute("aria-label", { pause: "Hold the recording", play: "Play the recording", again: "Play it again from the start" }[icon]); }
      $("p-back").classList.toggle("on", m === "back"); $("p-fwd").classList.toggle("on", m === "fwd"); show("arrows", m === "back" || m === "fwd"); $("arrows").classList.toggle("on", m === "fwd");
      const sec = String(Math.round(G.t)); if (last.sec !== sec) { last.sec = sec; $("slider").setAttribute("aria-valuenow", sec); $("slider").setAttribute("aria-valuetext", `${D.stamp(G.t)}, ${MODE[m]}`); }
    }
    /* below the picture: where there are voices, or what has just happened */
    const far = playing && G.playing ? G.elsewhere.filter((r) => r !== G.zone) : []; const text = hintFor > 0 ? tip : far.length ? `Voices in the ${far.map((r) => NAMES[r]).join(" and in the ")}.` : playing ? (G.facts.has("lever") && G.facts.has("others") ? "You have seen both rooms at 01:18. The report is on your desktop." : `You are in the ${NAMES[G.zone]}.`) : ""; set("hint", text);
  }
  function changed() { events(); hud(); if (G.desk && !$("desk").hidden) return; }

  /* ---------- the picture ---------- */
  function scene() {
    const r = G.stage === "recovering" ? G.since : -1, calm = still.matches, near = G.act?.id === "desk" ? G.act.who : null;
    return { me: G.me, t: G.t, pose: calm ? Math.floor(G.t) : G.t, time: calm ? 0 : clock, on: G.stage === "play", figures: G.stage !== "sign", shard: G.stage !== "play", talk, held, open: G.open, door, tab: G.tab, desks: G.stage === "play" ? S.IDS.filter((id) => G.t >= S.DESKS[id].from && G.t < S.DESKS[id].to && G.desk !== id) : [], near, helper: C.helper(G.t), calm, eye: PET.eye,
      grain: calm || r < 0 ? 0 : clamp(r * 3) * clamp((2.2 - r) * 1.2) * .9, blocks: calm ? 0 : r >= 0 ? clamp((r - 4.8) * 1.4) * .85 : G.stage === "play" && G.t < 1.2 && G.again === 0 && G.since < 1.2 ? .85 * clamp(1 - G.since / 1.1) : 0 };
  }
  function advance(dt) {
    clock += dt; if (!G.desk && !G.own && !["sign"].includes(G.stage)) { const f = (keys.has("w") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("s") || keys.has("ArrowDown") ? 1 : 0), s = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0), t = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0); if (f || s) G.walk(f, s, dt); if (t) G.look(t * dt * 1.7, 0); }
    G.tick(dt); const line = G.stage === "play" ? G.line() : [], k = still.matches ? 1 : Math.min(1, dt * 7); for (const id in talk) talk[id] += ((line.some((l) => l.who === id) && G.mode !== "back" && G.mode !== "fwd" ? 1 : 0) - talk[id]) * k; held += ((G.stage === "play" && G.mode === "pause" ? 1 : 0) - held) * (still.matches ? 1 : Math.min(1, dt * 5)); door += ((G.open ? 1 : 0) - door) * (still.matches ? 1 : Math.min(1, dt * 4)); hintFor -= dt; voice(dt);
  }
  const draw = (keep = false) => { V.draw(Object.assign(scene(), { keep })); show("nogl", !V.ok); hud(); };
  /* The recording keeps real time on a slow machine too: long frames are cut in steps. The picture starts coarse and grows
     while the machine keeps up; a size that was once too slow (top) is not tried again. When even the coarsest picture is
     slow, there is a rest after each one, so that keys are
     answered (the bar and the texts first, then the picture), the glow is worked out every second time, and a scene that
     stands still is not drawn again */
  let before = 0, slow = 0, count = 0, top = 1, drew = false, mean = .2, rest = 0, last3 = "", odd = false;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(.6, (now - before) / 1000 || 0); before = now; if (document.hidden || !dt) return;
    if (!PET.frozen) for (let n = Math.ceil(dt / .05), i = 0; i < n; i++) advance(dt / n); events();
    if (drew && !PET.frozen) {
      count++; slow += dt; mean = mean * .7 + dt * .3; const m = slow / count, s = V.scale;
      if (slow > .8 && count > 2 && m > .045) { if (s > .2) { top = s * .9; V.scale = Math.max(.2, s * .75); } count = slow = 0; }
      else if (count > 20) { if (m < .036 && s < top) V.scale = Math.min(top, s * 1.25); count = slow = 0; }
    }
    const heavy = mean > .09, still3 = G.stage === "sign" || G.own ? [G.stage, G.own, V.scale, world.clientWidth, world.clientHeight, V.version].join() : "";
    drew = PET.frozen || !heavy || (performance.now() >= rest && !(still3 && still3 === last3));
    if (drew) { last3 = still3; odd = !odd; draw(heavy && odd && !still3); rest = performance.now() + Math.min(500, mean * 2000); } else hud();
  }
  document.addEventListener("visibilitychange", () => { before = performance.now(); count = slow = 0; });

  /* ---------- keys ---------- */
  document.addEventListener("keydown", (e) => { if (!e.repeat) rest = Math.max(rest, performance.now() + 120); }, true);
  const MOVES = new Set(["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, bar = t.closest?.(".site-bar"); if (t.id === "name") return; if (bar) return;
    if (k === "Escape") { if (G.desk || G.own) { e.preventDefault(); closed(); } return; }
    if (t.id === "slider" && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(k)) { e.preventDefault(); G.seek(k === "Home" ? 0 : k === "End" ? S.END : G.t + (k === "ArrowLeft" ? -5 : 5)); changed(); return; }
    if (G.stage === "sign") return; const button = t.closest?.("button, summary, a, [role=slider]");
    if (k === "Enter" && !button) { e.preventDefault(); if (!e.repeat && !G.desk && !G.own) { G.do(); changed(); } return; }
    if (k === " " && !(button && t.tagName !== "DIV")) { e.preventDefault(); if (!e.repeat && !G.own) { G.toggle(); changed(); } return; }
    if (k === "c") { e.preventDefault(); if (!e.repeat) G.desk ? closed() : mine(); return; }
    if (G.own) return;
    if ((k === "q" || k === "e") && !e.repeat) { G.set(k === "q" ? "back" : "fwd"); changed(); return; }
    if (G.desk) return;
    if (/^[1-5]$/.test(k) && G.stage === "play") { G.after([...S.IDS, "warden"][k - 1]); changed(); return; }
    if (MOVES.has(k) && !(t.closest?.("details"))) { e.preventDefault(); keys.add(k); }
  });
  document.addEventListener("keyup", (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.delete(k); if ((k === "q" && G.mode === "back") || (k === "e" && G.mode === "fwd")) { G.set("pause"); changed(); } });
  addEventListener("blur", () => { keys.clear(); if (G.mode === "back" || G.mode === "fwd") G.set("pause"); });

  /* ---------- pointer: drag looks, a press goes there or does it ---------- */
  let grab = null;
  /* without this, Chrome takes a quick look around for a fling, and drops the next press on a button */
  world.addEventListener("touchstart", (e) => { if (G.stage !== "sign") { e.preventDefault(); world.focus({ preventScroll: true }); } }, { passive: false });
  world.addEventListener("pointerdown", (e) => { if (e.button || G.stage === "sign") return; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0 }; world.setPointerCapture?.(e.pointerId); });
  world.addEventListener("pointermove", (e) => { if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0)); grab.x = e.clientX; grab.y = e.clientY; if (grab.far > 6) { const k = 1.9 / Math.max(420, world.clientHeight); G.look(-dx * k, dy * k); } });
  world.addEventListener("pointerup", (e) => { if (!grab || e.pointerId !== grab.id) return; const g = grab; grab = null; if (g.far <= 6) { const r = world.getBoundingClientRect(); press(e.clientX - r.left, e.clientY - r.top); } });
  world.addEventListener("pointercancel", () => { grab = null; });
  function press(x, y) {
    if (G.stage !== "play") return; const act = G.act, hit = (px, py, h, size) => { const q = V.project(px, py, h); return q && Math.hypot(q[0] - x, q[1] - y) < Math.max(26, size * world.clientHeight / q[2]) ? q[2] : 0; };
    if (act?.x !== undefined && hit(act.x, act.y, act.h, .3)) { G.do(act); changed(); return; }
    if (!G.open && hit(3.2, 3.2, 1.36, .35) && C.sees(G.me.x, G.me.y, 2.8, 3.2, false)) { G.go(2.2, 3.2, [3.2, 3.2, 1.36]); changed(); return; }
    let best = null; for (const id of S.IDS) { const p = C.person(id, G.t), z = Math.max(hit(p.x, p.y, 1.35, .24), hit(p.x, p.y, 1.65, .16), hit(p.x, p.y, .95, .2)); if (z && C.sees(G.me.x, G.me.y, p.x, p.y, G.open) && (!best || z < best.z)) best = { id, z }; }
    if (best) { if (G.follow?.who !== best.id) G.after(best.id); changed(); return; }
    if (G.alert && hit(S.ALERT.x, S.ALERT.y, S.ALERT.h, .5)) { G.go(1.3, 3.75, [S.ALERT.x, S.ALERT.y, 1.5]); changed(); say(G.t < S.ALERT.fuse ? "The panel: lamp out at 20:41, cause not known yet." : "The panel: lamp out at 20:41, cause a fuse. That line was changed twice.", 9); return; }
    const p = V.ground(x, y); if (p && C.zoneOf(...p)) { G.go(...p); changed(); }
  }

  /* ---------- the bar, the buttons ---------- */
  for (const [id, mode] of [["b-back", "back"], ["b-fwd", "fwd"]]) { const b = $(id), stop = () => { if (G.mode === mode) { G.set("pause"); changed(); } }; b.addEventListener("pointerdown", (e) => { b.setPointerCapture?.(e.pointerId); G.set(mode); changed(); }); for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(k, stop); b.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); e.stopPropagation(); G.set(mode); changed(); } }); b.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") stop(); }); b.addEventListener("contextmenu", (e) => e.preventDefault()); }
  $("b-play").addEventListener("click", (e) => { G.toggle(); after(e); });
  { const s = $("slider"); let on = false; const to = (e) => { const r = s.getBoundingClientRect(); G.seek((e.clientX - r.left) / r.width * S.END); changed(); }; s.addEventListener("pointerdown", (e) => { on = true; s.setPointerCapture?.(e.pointerId); to(e); }); s.addEventListener("pointermove", (e) => { if (on) to(e); }); for (const k of ["pointerup", "pointercancel"]) s.addEventListener(k, () => { on = false; }); }
  $("act").addEventListener("click", (e) => { G.do(); after(e); }); $("mine").addEventListener("click", () => { if (G.desk) closed(); mine(); });
  $("sign").addEventListener("submit", (e) => { e.preventDefault(); G.sign($("name").value); changed(); });

  /* ---------- sound: made here, off until it is asked for. No sound of the game is copied ---------- */
  let audio = null, out = null, air = null, loud = false, next = 0;
  $("sound").addEventListener("click", () => { loud = !loud; $("sound").setAttribute("aria-pressed", String(loud)); if (loud && !audio) { const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return; audio = new A(); out = audio.createGain(); out.gain.value = 0; out.connect(audio.destination); hum(); } audio?.resume?.(); out?.gain.setTargetAtTime(loud ? .5 : 0, audio.currentTime, .08); });
  function hum() { if (!audio || air) return; air = audio.createGain(); air.gain.value = .035; air.connect(out); for (const f of [55, 82.6, 110.4]) { const o = audio.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(air); o.start(); } }
  function note(f, s, v, type = "sine", to = f) { if (!audio || !loud) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + s); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, s / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + s); o.connect(g); g.connect(out); o.start(t); o.stop(t + s + .02); }
  const tick = (f) => note(f, .09, .12, "triangle", f * 1.2), sweep = (a, b, s, v) => note(a, s, v, "sine", b);
  const PITCH = { bruna: 165, teo: 118, ada: 205, jon: 138, warden: 440 };
  function voice(dt) { if (!loud || !audio) return; next -= dt; if (next > 0) return; const l = G.playing ? G.caption : null; if (l) { note(PITCH[l.who] * (.9 + Math.random() * .3), .11, .09, l.who === "warden" ? "sine" : "triangle"); next = .1 + Math.random() * .1; } else { if (G.playing && G.zone === "lamp" && G.t < S.OUT) { note(90, .16, .3, "sine", 45); next = .7 + Math.random() * 1.6; } else if (G.mode === "back" || G.mode === "fwd") { note(900 + Math.random() * 500, .03, .04, "square"); next = .06; } else next = .15; } }

  /* ---------- start ---------- */
  const PET = window.TRACES = { get G() { return G; }, get held() { return HELD; }, get talk() { return talk; }, eye: undefined, frozen: false, changed, closed, mine, press, draw,
    restart() { D.stop(); start(); hud(); }, advance(s) { for (let i = Math.round(s * 30); i > 0; i--) { advance(1 / 30); events(); } hud(); }, settle() { const l = G.line(); for (const id in talk) talk[id] = l.some((q) => q.who === id) ? 1 : 0; held = G.mode === "pause" ? 1 : 0; door = G.open ? 1 : 0; }, noise(r) { G.stage = "recovering"; G.since = r; } };
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; stage.style.setProperty("--u", Math.max(Math.min(w / 1920, h / 1080), Math.min(.54, w / 668)) + "px"); stage.style.setProperty("--v", h / 1080 + "px"); };
  new ResizeObserver(fit).observe(stage); fit();
  V.init(world); show("nogl", !V.ok); start(); hud(); document.fonts?.ready.then(() => Promise.all(["300", "400", "600"].map((w) => document.fonts.load(`${w} 20px Traces`)))).catch(() => { /* no typeface: the panels keep the one of the system */ }).then(() => {
    V.paint(); if (HELD || G.stage !== "sign") return;
    /* behind the sign-in panel, one picture with everything in it: the browser prepares its shaders now and not at the first key */
    V.draw(Object.assign(scene(), { on: true, figures: true, shard: false, t: 14, pose: 14, helper: C.helper(14), grain: .01, blocks: .01 }));
  });
  if (!HELD) { V.scale = .25; requestAnimationFrame(loop); }
})();
