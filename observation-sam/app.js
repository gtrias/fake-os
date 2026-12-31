"use strict";
/* The page: the picture and its time, the keys, the pointer and the buttons. window.CARETAKER is for tests and captures. */
(() => {
  const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)], screen = $("screen"), still = matchMedia("(prefers-reduced-motion: reduce)"), FLAT = { well: 70, ill: 160, from: 2, least: 1 };
  let G = Core.create({ calm: still.matches }), glass = $("glass"), engine = null, kit = null, ready = false, wanted = false, held = false, last = 0;
  let pace = Pace.create(), pinned = null, over = false, waiting = false, away = false, fresh = true, seen = "", was = "", grain = 0, sharp = false, spent = 0, doneAt = 0, wrote = 0, born = 0;
  const lines = document.createElement("canvas"), pen = lines.getContext("2d"), sheet = document.createElement("canvas"), blank = document.createElement("canvas"), down = new Set(), young = new Set(), gone = new Set(), hand = { turn: [0, 0], push: [0, 0, 0], roll: 0, zoom: 0 }, attr = (e, k, v) => { if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v); }, text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  sheet.id = "lines"; sheet.hidden = true; sheet.setAttribute("aria-hidden", "true"); blank.width = blank.height = 1; screen.append(sheet);

  /* ---- the picture ---- */
  const renew = () => { fresh = true; seen = ""; };
  function fit(k) {
    const r = screen.getBoundingClientRect(), W = Math.min(1920, Math.round(r.width * Math.min(2, devicePixelRatio || 1))), H = Math.round(W * r.height / r.width); G.narrow = r.width / r.height < 1.5;
    const w = Math.max(2, Math.round((engine?.flat ? Math.min(W, Flat.MOST) : W) * k)), h = Math.max(2, Math.round(w * r.height / r.width)); engine?.resize(w, h); if (lines.width !== W || lines.height !== H) { lines.width = W; lines.height = H; }
  }
  function size() { const k = pinned ?? pace.scale; fit(k); over = !!engine && (engine.flat || k < .5); sheet.hidden = !over; renew(); }
  /* over a small picture the letters stand by themselves, at full size, and come with the picture they belong to */
  function lay() { if (!over) return; if (sheet.width !== lines.width || sheet.height !== lines.height) { sheet.width = lines.width; sheet.height = lines.height; } const g = sheet.getContext("2d"); g.clearRect(0, 0, sheet.width, sheet.height); g.drawImage(lines, 0, 0); }
  /* what can be connected, and where it is in the picture, −1 to 1 on both sides */
  function marks() {
    if (!["cam", "out", "probe"].includes(G.scene)) return [];
    const ratio = lines.width / lines.height, fov = G.eye().fov, lens = G.scene === "probe" ? .16 : .035; return G.links().flatMap((l) => { const s = G.seen(G.spot(l)); if (s.far < .2) return []; const [x, y] = View.onGlass(G, s, ratio, lens), k = 1 / Math.tan(fov / 2) / s.far; return [{ l, x, y, w: l.size[0] * k, h: l.size[1] * k * ratio, on: G.scene !== "probe" || s.far < 7 }]; });
  }
  let shown = [];
  /* what the letters say, and what the picture shows: nothing is drawn again while these stay the same */
  const sign = () => { shown = marks(); const c = G.cam(); return JSON.stringify([G.scene, G.at, G.out, G.black > 0, G.signal === null ? -1 : 1, G.focus()?.id, Object.keys(G.done).length, G.scene === "tape" ? G.tape > .8 : 0, G.scene === "clamp" ? [G.hooks] : 0, shown.map((m) => [m.x.toFixed(4), m.y.toFixed(4), m.w.toFixed(3)]), G.scene === "probe" ? [G.probe.yaw, G.probe.pitch, G.probe.roll] : c && G.scene !== "tape" ? (G.scene === "out" ? G.outAim[G.out] : G.aim[G.at]).zoom : 0, G.calm ? 0 : Math.floor(G.t / 7), lines.width, lines.height]); };
  const world = () => JSON.stringify([G.scene, G.at, G.out, G.aim, G.outAim, G.probe, G.hatch, G.signal, G.her, G.ferry, G.hooks?.swing, G.lamp, G.lampAt, G.black > 0, G.calm || G.scene !== "tape" ? G.tape > .8 : G.tape, G.calm ? 1 : G.cut]);
  const write = (s = sign()) => { if (s === seen) return false; Hud.draw(pen, G, shown); seen = s; return true; };
  function paint() { if (!ready) return; const news = write(), v = View.see(G); engine.draw(v.views, v.post, over ? blank : news ? lines : null); fresh = false; was = world(); grain = Math.floor(G.t * 24); if (!v.views.length) away = true; }

  /* ---- time ---- */
  let act = "";
  function step(dt) {
    const speed = G.scene === "probe" ? 1 : .55 * G.eye().fov, [x, y] = hand.turn; if (!G.black) { if (G.scene === "probe") { G.push = [...hand.push]; G.spin = [x, y, hand.roll]; } else if (x || y) G.turn(x * speed * dt, y * speed * dt); if (hand.zoom) G.zoom(hand.zoom * dt * .55); }
    young.clear(); if (gone.size) { for (const k of gone) down.delete(k); gone.clear(); weigh(); } // a key that came and went between two steps has had its step
    G.step(dt); for (const e of G.events.splice(0)) { Sound.play(e); if (e.kind === "say") $("words").replaceChildren(Object.assign(document.createElement("b"), { textContent: e.who }), e.text); if (e.kind === "hush" || e.kind === "later") $("words").replaceChildren(); if (e.kind === "cut" || e.kind === "goal") renew(); } desk();
  }
  /* a picture took ms */
  function took(ms) {
    doneAt = performance.now(); spent = ms; if (engine.flat || !pace.starting || ms > 100 || doneAt - born > 600) $("boot").hidden = true; // a quick card is at full size before the picture is uncovered
    if (away || pinned) return; if (sharp) return pace.stood(ms); const next = pace.took(ms); if (engine.flat) return; if (next === "size") size(); if (next === "none") useFlat();
  }
  /* one picture at a time: nothing is asked of the card, or of the worker, before it has finished the last one */
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.1, (now - last) / 1000 || 0)); last = now; if (!ready || held || document.hidden) return; step(dt); if (waiting) return;
    const s = sign(), flat = engine.flat, rest = now - doneAt, news = fresh || (!over && s !== seen) || world() !== was;
    if (!news && s !== seen && now - wrote > 90) { wrote = now; write(s); lay(); }
    if (news) { if (flat && rest < Math.min(100, spent / 2)) return; sharp = false; }
    else if (flat && !sharp) { if (rest < 120) return; sharp = true; } // it stands still: once more, with all the dots
    else if (flat || !pace.starting) { if (G.calm || (flat || spent > 40 ? rest < Math.min(2000, Math.max(250, spent * 8)) : Math.floor(G.t * 24) === grain)) return; } // only the grain moves, 24 times a second, and far less on a slow computer
    if (flat) fit(pinned ?? (sharp ? pace.still : pace.scale)); away = false; const t = performance.now(), mine = engine; paint(); waiting = true; mine.after(() => { if (mine !== engine) return; waiting = false; lay(); took(performance.now() - t); });
  }
  document.addEventListener("visibilitychange", () => { away = true; }); // the time of a hidden or an empty picture says nothing

  /* ---- the words and buttons below ---- */
  const HELP = { cam: "Arrows turn · + − zoom · A to D change the angle · Enter goes to the next thing, and then connects", out: "Arrows turn · + − zoom · 1 and 2 change the camera · Enter goes to the clamp, and then connects", probe: "Arrows look · W A S D fly · R F up and down · Q E roll · Enter flies to the next thing, and then connects", clamp: "← → or 1 to 8 choose a hook · Enter opens it · or press the hook in the picture", tape: "Enter or Esc leaves the tape" };
  const button = (t, data) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; Object.assign(b.dataset, data); return b; };
  $("angles").append(..."ABCD".split("").map((k) => button(k, { angle: k }))); $("places").append(...Core.PLACES.map(([n, p]) => button(n === "EXT" ? "Outside" : n, { place: p }))); $("hooks").append(...Array.from({ length: 8 }, (_, i) => button(String(i + 1), { hook: i }))); for (const b of all("[data-hook]")) b.setAttribute("aria-label", `Hook ${Number(b.dataset.hook) + 1}`);
  function desk() {
    const g = G.goal(), s = G.scene, f = G.focus(), black = G.black > 0; text($("goal-text"), g.text); text($("goal-hint"), g.hint); text($("keys-help"), HELP[s]);
    act = s === "tape" ? "Leave the tape" : s === "clamp" ? (G.hooks.over ? G.has("free") ? "Released" : "Try again" : `Open hook ${G.hooks.pick + 1}`) : f && (f.id === g.id || G.mine) ? `Connect: ${f.label}` : G.has("end") ? "Next camera" : s === "probe" ? "Fly to the next thing" : "Go to the next thing"; text($("act-text"), act);
    for (const e of all("[data-in]")) { const hide = !e.dataset.in.split(" ").includes(s) || black; if (e.hidden !== hide) { if (hide && e.contains(document.activeElement)) screen.focus({ preventScroll: true }); e.hidden = hide; } }
    for (const b of all("[data-angle]")) { const k = b.dataset.angle, out = s === "out"; if (/\d/.test(k) !== out) continue; attr(b, "aria-pressed", G.cam().letter === k); attr(b, "aria-disabled", !(out || G.hasAngle(k))); }
    for (const b of all("[data-place]")) { attr(b, "aria-pressed", G.place() === b.dataset.place); attr(b, "aria-disabled", !G.known(b.dataset.place)); }
    if (s === "clamp") for (const b of all("[data-hook]")) { const i = Number(b.dataset.hook), h = G.hooks; attr(b, "aria-pressed", h.pick === i); b.classList.toggle("lit", h.mark === i); b.classList.toggle("done", h.open[i]); attr(b, "aria-label", `Hook ${i + 1}${h.open[i] ? ", open" : h.mark === i ? ", its mark is lit" : ""}`); }
  }

  /* ---- hands ---- */
  const go = () => { if (!ready) { wanted = true; return; } if (G.scene === "cam" || G.scene === "out") { hand.turn = [0, 0]; } G.act(); desk(); };
  const KEYS = { ArrowLeft: ["turn", 0, 1], ArrowRight: ["turn", 0, -1], ArrowUp: ["turn", 1, 1], ArrowDown: ["turn", 1, -1], "+": ["zoom", 1], "=": ["zoom", 1], "-": ["zoom", -1], w: ["push", 2, 1], s: ["push", 2, -1], a: ["push", 0, -1], d: ["push", 0, 1], r: ["push", 1, 1], f: ["push", 1, -1], q: ["roll", 1], e: ["roll", -1] };
  function weigh() { const h = { turn: [0, 0], push: [0, 0, 0], roll: 0, zoom: 0 }; for (const k of down) { const [n, i, v] = typeof k === "string" ? KEYS[k] : k; Array.isArray(h[n]) ? h[n][i] += v : h[n] += i; } Object.assign(hand, h); }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.activeElement?.closest(".site-bar, details")) return; const s = G.scene, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, onButton = document.activeElement?.tagName === "BUTTON";
    if (k === "Enter" || k === " ") { if (onButton) return; e.preventDefault(); if (!e.repeat) go(); return; } if (!ready) return;
    if (k === "Escape") { if (["probe", "tape", "clamp"].includes(s)) { G.leave(); desk(); } return; }
    if (s === "clamp") { const i = { ArrowLeft: G.hooks.pick - 1, ArrowUp: G.hooks.pick - 1, ArrowRight: G.hooks.pick + 1, ArrowDown: G.hooks.pick + 1 }[k] ?? (/^[1-8]$/.test(k) ? Number(k) - 1 : null); if (i !== null) { e.preventDefault(); G.pick(i); desk(); } return; }
    if (s === "cam" && /^[a-d]$/.test(k) || s === "out" && /^[12]$/.test(k)) { G.angle(k.toUpperCase()); desk(); return; }
    const m = KEYS[k]; if (!m || s === "tape" || (["push", "roll"].includes(m[0]) && s !== "probe") || (m[0] === "zoom" && s === "probe")) return; e.preventDefault(); down.add(k); young.add(k); gone.delete(k); weigh();
  });
  addEventListener("keyup", (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (young.has(k)) gone.add(k); else { down.delete(k); weigh(); } }); addEventListener("blur", () => { down.clear(); weigh(); });
  /* a button that works while it is held, by finger, mouse or key */
  function hold(b, move) {
    let at = 0; const on = () => { if (!down.has(move)) { at = performance.now(); down.add(move); weigh(); } }, off = () => { if (!down.has(move)) return; const wait = 140 - (performance.now() - at); if (wait > 0) setTimeout(() => { down.delete(move); weigh(); }, wait); else { down.delete(move); weigh(); } };
    b.addEventListener("pointerdown", (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch { /* the pointer has gone */ } on(); }); for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(k, off);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); on(); } }); b.addEventListener("keyup", off); b.addEventListener("blur", off); b.addEventListener("click", (e) => { if (!e.detail && !down.has(move)) { on(); off(); } }); b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  for (const b of all("[data-turn]")) { const [x, y] = b.dataset.turn.split(" ").map(Number); hold(b, x ? ["turn", 0, x] : ["turn", 1, y]); } for (const b of all("[data-zoom]")) hold(b, ["zoom", Number(b.dataset.zoom)]); for (const b of all("[data-roll]")) hold(b, ["roll", Number(b.dataset.roll)]); for (const b of all("[data-push]")) { const p = b.dataset.push.split(" ").map(Number), i = p.findIndex(Boolean); hold(b, ["push", i, p[i]]); }
  $("act").addEventListener("click", go); $("leave").addEventListener("click", () => { G.leave(); desk(); });
  $("controls").addEventListener("click", (e) => { const d = e.target.closest("button")?.dataset; if (!d || !ready) return; if (d.angle) G.angle(d.angle); else if (d.place) G.go(d.place); else if (d.hook) { G.pick(Number(d.hook)); if (G.hooks.mark === G.hooks.pick) G.act(); } else return; desk(); });
  for (const b of all("[data-jump]")) b.addEventListener("click", () => { if (!ready) return; G.jump(b.dataset.jump); renew(); desk(); screen.focus({ preventScroll: true }); scrollTo({ top: 0 }); });
  $("again").addEventListener("click", () => { G = Core.create({ calm: still.matches }); $("words").replaceChildren(); size(); desk(); screen.focus({ preventScroll: true }); scrollTo({ top: 0 }); });
  $("sound").addEventListener("click", () => { const yes = $("sound").getAttribute("aria-pressed") !== "true"; $("sound").setAttribute("aria-pressed", yes); Sound.on(yes); });

  const points = new Map(); let pinch = 0, moved = 0;
  const where = (e) => { const r = screen.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  screen.addEventListener("pointerdown", (e) => { if (e.button) return; points.set(e.pointerId, [e.clientX, e.clientY]); moved = points.size > 1 ? 99 : 0; pinch = 0; try { screen.setPointerCapture(e.pointerId); } catch { /* the pointer has gone */ } });
  screen.addEventListener("pointermove", (e) => {
    const p = points.get(e.pointerId); if (!p || !ready) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size > 1) { const [a, b] = [...points.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) G.zoom((d - pinch) / 260); pinch = d; return; }
    moved += Math.hypot(dx, dy); if (moved < 6) return; const k = G.eye().fov / screen.clientWidth; if (["cam", "out", "probe"].includes(G.scene)) G.turn(dx * k, dy * k);
  });
  const up = (e) => {
    if (!points.delete(e.pointerId) || e.type !== "pointerup" || moved >= 6 || !ready) return; const [x, y] = where(e), s = G.scene;
    if (s === "clamp") { const i = Hud.hookAt(x, y); if (i !== null) { G.pick(i); if (G.hooks.mark === i || G.hooks.over) G.act(); } else if (G.hooks.over) G.act(); return desk(); } if (s === "tape") return go();
    if (s === "cam") { const k = Hud.angleAt(G, x, y); if (k) { G.angle(k); return desk(); } }
    const near = shown.map((m) => ({ m, d: Math.max(Math.abs(m.x - x) - Math.max(m.w, .06), Math.abs(m.y - y) - Math.max(m.h, .09)) })).filter((q) => q.d < 0).sort((a, b) => Math.hypot(a.m.x - x, a.m.y - y) - Math.hypot(b.m.x - x, b.m.y - y))[0]?.m; if (!near) return;
    if (near.l === G.focus()) G.connect(near.l.id); else { G.mine = true; G.face(near.l); } desk();
  }; for (const k of ["pointerup", "pointercancel"]) screen.addEventListener(k, up);
  screen.addEventListener("wheel", (e) => { if (!ready || (G.scene !== "cam" && G.scene !== "out")) return; e.preventDefault(); G.zoom(-Math.sign(e.deltaY) * .06); }, { passive: false });

  /* ---- the start ---- */
  still.addEventListener("change", () => { G.calm = still.matches; renew(); }); addEventListener("resize", () => { size(); });
  const part = (n) => $("boot").style.setProperty("--part", `${n}%`);
  const breathe = (ms) => new Promise((r) => setTimeout(r, ms));
  function fill() { for (const [k, m] of Object.entries(kit.solids)) engine.add(k, m, m.b); engine.pictures(kit.paints, kit.S, Pictures.NAMES.length); size(); }
  function other(c) { glass.replaceWith(c); glass = c; } // a canvas keeps its first kind for ever
  function useCard(card) {
    const c = glass; engine = card; waiting = false; pace = Pace.create();
    c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (c === glass) useFlat(); }); // the card is gone: the flat engine at once, and the card once more if it comes back
    c.addEventListener("webglcontextrestored", async () => { if (tries++) return; const n = glass.cloneNode(), next = Engine.make(n), old = engine; if (!next) return; try { while (!next.compiled()) await breathe(20); } catch { return; } if (next.gl.isContextLost()) return; other(n); useCard(next); old.end?.(); });
    fill();
  }
  let tries = 0;
  function useFlat() { const old = engine; other(glass.cloneNode()); engine = Flat.make(glass); waiting = false; pace = Pace.create(FLAT); fill(); old?.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  async function begin() {
    let card = Engine.make(glass); const S = !card || innerWidth < 700 ? 512 : 1024, solids = {};
    const made = new Promise((ok) => { // in a worker; if that does not start, here
      const here = () => { Object.assign(solids, Body.solids()); ok(); }; try { const w = new Worker("body.js"); w.onerror = (e) => { e.preventDefault(); w.terminate(); here(); }; w.onmessage = ({ data }) => { if (data.done) { w.terminate(); ok(); } else solids[data.name] = data.m; }; } catch { here(); }
    });
    await Promise.allSettled([document.fonts.load("700 20px Caretaker"), document.fonts.load("20px Caretaker")]); // without them there is another font
    const paints = await Pictures.paint(S, async (n) => { part(10 + n * 7); await breathe(); }); await made; part(90); await breathe(); kit = { solids, paints, S };
    try { while (card && !card.compiled()) await breathe(20); } catch (e) { console.warn(e); card = null; } await breathe();
    if (card) useCard(card); else useFlat(); ready = true; born = last = performance.now(); desk(); if (wanted) go();
  }
  /* the whole picture at one scale, whatever it takes: for captures */
  async function full(k = 1) {
    pinned = k; if (engine.flat) { const c = glass.cloneNode(), card = Engine.make(c, true), old = engine; if (card) { const S = innerWidth < 700 ? 512 : 1024; if (kit.S !== S) Object.assign(kit, { S, paints: await Pictures.paint(S) }); card.compiled(true); other(c); useCard(card); old.end(); } } size(); $("boot").hidden = true;
  }
  desk(); screen.focus({ preventScroll: true }); requestAnimationFrame(frame);
  const started = begin(); started.catch((e) => { $("boot").querySelector("span").textContent = "The cameras do not start in this browser."; console.error(e); });
  window.CARETAKER = { get G() { return G; }, started, step, paint() { renew(); paint(); return new Promise((r) => { if (engine.flat) engine.after(r); else r(); }).then(lay); }, hold(yes = true) { held = yes; if (yes) $("boot").hidden = true; }, full, size, get engine() { return engine; }, get pace() { return pace; }, get ready() { return ready; }, get marks() { return shown; } };
})();
