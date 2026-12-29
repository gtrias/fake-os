"use strict";
/* Hands, views, clock and sound. The rules are in night.js, the words in story.js, the screens in scope.js and walls.js. */
(() => {
  const $ = (id) => document.getElementById(id), N = NIGHT, reduced = matchMedia("(prefers-reduced-motion: reduce)"), VIEWS = ["scope", "desk", "plan", "fans"];
  let G = N.fresh();
  const V = { view: "scope", theme: "film", sel: null, listen: null, shown: 0, hall: 1, fan: 0, edge: "b-d", planned: false, paused: false, still: reduced.matches, time: 0, sweep: CHART.film.sweep, turn: 0, frozen: false };
  const P = () => G.parties.find((p) => p.id === V.sel) || null, calm = () => V.still, locked = () => { const p = P(); return p && p.state === "lock" ? p : G.parties.find((q) => q.state === "lock") || null; };

  /* ---- pictures ---- */
  const ctx = Object.fromEntries(["scope", "wheel", "levels", "plan", "fans", "ice"].map((id) => [id, $(id).getContext("2d")])); let q = 1, dirty = true, frames = 0, box = { w: 1, h: 1 };
  const scopeState = () => ({ f: SCOPE.fit(box.w, box.h), k: Math.min(2, devicePixelRatio || 1) * q, theme: V.theme, G, sel: V.sel, sweep: V.sweep, listen: V.listen && { p: P(), tilt: V.listen.tilt }, time: V.time, calm: calm(), shown: V.shown });
  const cols = () => box.w < 700 ? 4 : 6;
  const SHOWS = { desk: () => [["wheel", WALLS.SIZE.wheel, .47, .86], ["levels", WALLS.SIZE.levels, .47, .86]], plan: () => [["plan", WALLS.SIZE.plan, .96, .97]], fans: () => [["fans", cols() === 6 ? WALLS.SIZE.fans : WALLS.SIZE.tall, .63, .96], ["ice", WALLS.SIZE.ice, .335, .8]] };
  const paint = () => {
    const t0 = performance.now(); dirty = false; frames++; if (V.view === "scope") SCOPE.paint(ctx.scope, scopeState());
    else for (const [id, [w, h], fw, fh] of SHOWS[V.view]()) { const c = $(id), one = box.w < 700, s = one ? (box.w - (V.view === "fans" ? 0 : 24)) / w : Math.min(box.w * fw / w, box.h * fh / h), k = Math.min(2, devicePixelRatio || 1) * q, W = Math.round(w * s * k), H = Math.round(h * s * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = `${w * s}px`; c.style.height = `${h * s}px`; } const x = ctx[id]; x.setTransform(W / w, 0, 0, H / h, 0, 0); WALLS[id](x, { G, hall: V.hall, fan: V.fan, edge: V.edge, time: V.time, calm: calm(), cols: cols() }); }
    const took = performance.now() - t0; if (took > 400 && q > .35) { q = Math.max(.35, q * .55); dirty = true; } return took;
  };
  const size = () => { const r = $("stage").getBoundingClientRect(); if (r.width !== box.w || r.height !== box.h) { box = { w: r.width, h: r.height }; dirty = true; } };
  new ResizeObserver(size).observe($("stage"));

  /* ---- clock: when nothing moves, nothing is drawn ---- */
  const moving = () => G.phase === "watch" && !V.paused; let last = 0, rest = 0;
  const tick = (dt) => {
    if (moving()) { N.step(G, dt); V.time += calm() ? 0 : dt; if (!calm()) V.sweep = (V.sweep + dt * 14) % 360; }
    if (V.listen) { const L = V.listen; if (V.turn && !L.level) L.tilt += V.turn * 15 * dt; settle(); dirty = true; }
    heard(); if (!V.listen && V.view === "scope") { const p = P(); if (!p || !(p.state in N.asks)) { const n = N.next(G); if (n && n !== p) choose(n.id); } }
    refresh();
  };
  const settle = () => { const L = V.listen; L.tilt = Math.max(-24, Math.min(24, L.tilt)); if (!L.level && Math.abs(L.tilt) <= 1.5) { L.level = true; tone("level"); } if (L.level) L.tilt = 0; };
  const loop = (now) => {
    requestAnimationFrame(loop); if (V.frozen || document.hidden) { last = now; return; }
    const run = moving(), gap = run || V.turn ? (V.view === "scope" ? (calm() ? 200 : 45) : 125) : 0; if (now < rest || (!dirty && !(run || V.turn)) || (!dirty && now - last < gap)) return;
    const dt = Math.min(1, (now - last) / 1000); last = now; if (run || V.turn) tick(Math.min(dt, .25)); const took = paint(); rest = took > 30 ? performance.now() + took : 0;
  };

  /* ---- words and keys ---- */
  let lines = [], spoken = "";
  const print = (s) => { lines.push(s); lines = lines.slice(-2); $("news").replaceChildren(...lines.map((l) => Object.assign(document.createElement("li"), { textContent: l }))); };
  const heard = () => { while (G.news.length) { const e = G.news.shift(); print(STORY.news(G, e)); tone(e.what); if (e.what === "ice") V.edge = e.edge; if (e.what === "frost") V.fan = e.fan; if (e.what === "end") { V.listen = null; V.sel = null; show("scope"); } } };
  const set = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  const busy = () => N.free(G) < 1, wait = () => print(G.jobs.length ? "All shares for moving are in use. A moment, or take more from the air at the desk." : "No share is free.");
  const lifts = (p) => [1, 2, 3].map((h) => ({ id: `hall${h}`, cls: V.planned && p.want === h ? "main" : "", label: `Lift to the ${N.HALLS[h]}`, sub: `${G.beds[h] > 0 ? `${G.beds[h]} beds` : "blankets on the floor"}${V.planned && p.want === h ? ", their own people wait there" : ""}`, off: busy(), act: () => { V.hall = h; N.lift(G, p, h) || wait(); } }));
  const back = { id: "back", label: "Back to the scope", act: () => show("scope") };
  const options = () => {
    const p = P(); if (G.phase === "before") return [{ id: "start", cls: "main", label: "Take the watch", act: begin }]; if (G.phase === "end") return [{ id: "again", cls: "main", label: "Another night", act: again }, { id: "see", label: "See them on the plan", act: () => show("plan") }];
    if (V.listen) return V.listen.level ? [{ id: "tell", label: "Tell me what you hear", act: () => print(STORY.lamps(p)) }, ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `n${n}`, cls: "count", label: String(n), say: `Count ${n}`, act: () => { N.count(G, p, n); V.listen = null; shown(); tone("count"); } })), { id: "leave", label: "Leave", act: leave }]
      : [{ id: "left", cls: V.listen.tilt > 0 ? "main" : "", label: "← Turn left", hold: -1 }, { id: "right", cls: V.listen.tilt < 0 ? "main" : "", label: "Turn right →", hold: 1 }, { id: "leave", label: "Leave", act: leave }];
    if (V.view === "desk") { const l = locked(); return [{ id: "more", label: "One more share for moving", sub: `Now ${G.shares}. Three shares move one thing.`, off: G.shares >= 9, act: () => N.give(G, 1) || print("Nine is the most. The house has to breathe.") }, { id: "less", label: "One share back to the air", sub: `Now ${N.forAir(G)}; the house breathes ${N.need(G)}.`, off: G.shares <= 3 || G.shares - 1 < G.jobs.length * 3, act: () => N.give(G, -1) || print("These shares are needed for one door.") }, ...(l ? lifts(l).slice(V.hall - 1, V.hall).map((o) => ({ ...o, label: `${o.label}: ${l.name.toLowerCase()}` })) : []), back]; }
    if (V.view === "plan") { const l = locked(); return [...[1, 2, 3].map((h) => { const w = N.WHO.filter((o) => o[5] === h).map((o) => o[1].slice(4)); return { id: `room${h}`, cls: "wide", on: V.hall === h, label: `${N.HALLS[h]}, ${Math.max(0, G.beds[h])} beds`, sub: `Their people wait here: ${w.join(", ")}`, act: () => { V.hall = h; } }; }), ...(l ? [{ id: "send", cls: "main", label: `Send ${l.name.toLowerCase()} there`, off: busy(), act: () => N.lift(G, l, V.hall) || wait() }] : []), back]; }
    if (V.view === "fans") return [...Object.keys(G.fans).map((f) => ({ id: `fan${f}`, cls: "main", label: G.jobs.some((j) => +j.fan === +f) ? `Fan ${f.padStart(2, "0")} is thawing` : `Thaw fan ${f.padStart(2, "0")}`, off: busy(), act: () => { V.fan = +f; N.thaw(G, +f) || wait(); } })), ...Object.keys(G.ice).map((e) => ({ id: `ice${e}`, label: G.jobs.some((j) => j.edge === e) ? "Warm air is blowing" : `Blow warm air into ${STORY.EDGE[e]}`, off: busy(), act: () => { V.edge = e; N.warm(G, e) || wait(); } })), back];
    if (p && p.state === "heard") return [{ id: "listen", cls: "main", label: "Listen", act: listen }];
    if (p && p.state === "known") return [1, 2, 3].map((d) => { const s = N.seconds(G, p, d); return { id: `door${d}`, cls: V.shown === d ? "main" : "", label: `${N.DOORS[d]} door`, sub: s === null ? "shut off by ice" : `${s} seconds to walk`, off: s === null, look: d, act: () => { if (N.call(G, p, d)) tone("call"); else print("Ice shuts every way to that door."); } }; });
    if (p && p.state === "door") return [{ id: "open", cls: "main", label: `Open ${STORY.door(p.door)}`, sub: busy() ? "all shares are in use, a moment" : "takes three shares", off: busy(), act: () => { N.open(G, p) ? tone("open") : wait(); } }];
    if (p && p.state === "lock") return [...lifts(p), { id: "who", label: "Who waits where?", act: () => show("plan") }];
    const more = Object.keys(G.fans).length || Object.keys(G.ice).length; return [{ id: "moment", label: "A moment: nobody needs you", off: true, act: () => print(STORY.note(G, P(), "scope", 0)) }, more ? { id: "look", label: "Look at the fans and the ice", act: () => show("fans") } : { id: "look", label: "Look at the desk", act: () => show("desk") }];
  };
  /* The same key keeps its element, so the focus stays; when the focused one goes, the focus goes to the next action. */
  const refresh = () => {
    const list = options(), root = $("options"), had = root.contains(document.activeElement) ? document.activeElement.id : "", sig = list.map((o) => o.id).join();
    if (root.dataset.sig !== sig) { root.dataset.sig = sig; const old = Object.fromEntries([...root.children].map((b) => [b.id, b])); root.replaceChildren(...list.map((o) => old["do-" + o.id] || Object.assign(document.createElement("button"), { type: "button", id: "do-" + o.id }))); if (had) ($(had) || root.firstElementChild).focus({ preventScroll: true }); }
    list.forEach((o, i) => { const b = root.children[i], html = o.label + "\n" + (o.sub || ""); b.todo = o; if (b.dataset.t !== html) { b.dataset.t = html; b.replaceChildren(o.label, ...(o.sub ? [Object.assign(document.createElement("small"), { textContent: o.sub })] : [])); } const cls = o.cls || ""; if (b.className !== cls) b.className = cls; o.off ? b.setAttribute("aria-disabled", "true") : b.removeAttribute("aria-disabled"); if (o.say) b.setAttribute("aria-label", o.say); if ("on" in o) b.setAttribute("aria-pressed", String(o.on)); });
    const p = P(), view = V.listen ? "listen" : V.view; set($("goal"), STORY.goal(G)); set($("note"), STORY.note(G, p, view, V.listen ? V.listen.tilt : 0, calm())); board();
  };
  const board = () => {
    const root = $("board"), key = G.parties.map((o) => o.id).join(); if (root.dataset.key !== key) { root.dataset.key = key; const f = root.contains(document.activeElement) && document.activeElement.dataset.id; root.replaceChildren(...G.parties.map((p) => { const b = document.createElement("button"); b.type = "button"; b.dataset.id = p.id; b.append(p.name.replace(/^The /, ""), document.createElement("small")); return b; })); if (f) (root.querySelector(`[data-id="${f}"]`) || root.firstElementChild).focus({ preventScroll: true }); }
    G.parties.forEach((p, i) => { const b = root.children[i], cls = p.state === "home" ? "home" : p.state in N.asks ? "asks" : ""; set(b.lastChild, STORY.status(p)); if (b.className !== cls) b.className = cls; const on = String(p.id === V.sel); if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on); });
  };

  /* ---- what the visitor does ---- */
  const act = (o) => { if (!o || o.hold) return; o.act(); dirty = true; heard(); if (V.view === "scope" && !V.listen) { const p = P(); if (!p || !(p.state in N.asks)) { const n = N.next(G); if (n) choose(n.id); } } refresh(); };
  const shown = () => { const p = P(); V.shown = 0; if (p && p.state === "known") { const w = [1, 2, 3].map((d) => [N.seconds(G, p, d), d]).filter((o) => o[0] !== null).sort((a, b) => a[0] - b[0]); V.shown = w.length ? w[0][1] : 0; } };
  const choose = (id) => { const p = G.parties.find((o) => o.id === id); if (!p || p.state === "quiet") return; if (V.sel !== id) V.listen = null; V.sel = id; shown(); dirty = true; };
  const begin = () => { N.start(G); choose("p7"); tone("start"); }, again = () => { G = N.fresh(G.seed + 1); lines = []; print("The wind rises again."); V.sel = null; V.listen = null; V.planned = false; begin(); show("scope"); };
  const listen = () => { const p = P(); if (p && p.state === "heard") { V.listen = { tilt: p.lean, level: false }; V.turn = 0; } }, leave = () => { V.listen = null; V.turn = 0; };
  const show = (v) => { V.view = v; V.turn = 0; if (v !== "scope") V.listen = null; if (v === "plan") V.planned = true; $("stage").dataset.view = v; for (const o of VIEWS) { $("view-" + o).hidden = o !== v; $("tab-" + o).setAttribute("aria-selected", String(o === v)); } size(); dirty = true; refresh(); };
  const nudge = (d) => { if (V.listen && !V.listen.level) { V.listen.tilt += d * 2; settle(); dirty = true; refresh(); } };
  const cycle = (d) => { const l = G.parties.filter((p) => !["quiet", "home"].includes(p.state)); if (l.length) choose(l[(l.findIndex((p) => p.id === V.sel) + d + l.length) % l.length].id); refresh(); };
  const pause = () => { V.paused = !V.paused; $("pause").setAttribute("aria-pressed", String(V.paused)); dirty = true; print(V.paused ? "The clock stands still." : "The clock runs."); };

  $("options").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.todo.hold) { if (!e.detail) nudge(b.todo.hold); return; } act(b.todo); });
  $("options").addEventListener("pointerdown", (e) => { const b = e.target.closest("button"); if (b && b.todo.hold) { V.turn = b.todo.hold; nudge(b.todo.hold * 1.2); } }); for (const n of ["pointerup", "pointercancel", "blur"]) addEventListener(n, () => { V.turn = 0; });
  for (const n of ["pointerover", "focusin"]) $("options").addEventListener(n, (e) => { const b = e.target.closest("button"); if (b && b.todo && b.todo.look && !b.todo.off && V.shown !== b.todo.look) { V.shown = b.todo.look; dirty = true; refresh(); } });
  $("board").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (V.view !== "scope") show("scope"); const p = G.parties.find((o) => o.id === b.dataset.id); if (p.state === "quiet") print(`${p.name}: nothing to hear yet.`); else if (p.state === "home") print(`${p.name}: home, in the ${N.HALLS[p.hall]}.`); else choose(p.id); refresh(); });
  $("read").addEventListener("click", () => print(STORY.reading(G))); $("pause").addEventListener("click", pause);
  for (const v of VIEWS) $("tab-" + v).addEventListener("click", () => show(v));
  $("colours").addEventListener("click", () => theme(V.theme === "film" ? "set" : "film")); $("still").addEventListener("click", () => still(!V.still)); $("sound").addEventListener("click", () => sound(!audio));
  const theme = (t) => { V.theme = t; V.sweep = CHART[t].sweep; document.body.classList.toggle("cream", t === "set"); $("colours").setAttribute("aria-pressed", String(t === "set")); dirty = true; };
  const still = (on) => { V.still = on; V.sweep = CHART[V.theme].sweep; $("still").setAttribute("aria-pressed", String(on)); dirty = true; };
  reduced.addEventListener("change", () => still(reduced.matches));

  /* the screens themselves */
  const spot = (e) => { const c = e.currentTarget, r = c.getBoundingClientRect(); return [e.offsetX / c.clientWidth, e.offsetY / c.clientHeight, r]; }; let drag = null;
  $("scope").addEventListener("pointerdown", (e) => { if (V.listen) { drag = { x: e.clientX, tilt: V.listen.tilt }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is gone */ } } });
  $("scope").addEventListener("pointermove", (e) => { if (drag && V.listen && !V.listen.level) { V.listen.tilt = drag.tilt + (e.clientX - drag.x) * 60 / box.w; settle(); dirty = true; refresh(); } }); for (const n of ["pointerup", "pointercancel"]) $("scope").addEventListener(n, () => { drag = null; });
  $("scope").addEventListener("click", (e) => { if (V.listen || G.phase !== "watch") return; const r = e.currentTarget.getBoundingClientRect(), hit = SCOPE.pick(scopeState(), e.clientX - r.x, e.clientY - r.y), p = P(); if (!hit) return; if (hit.party) { if (hit.party === V.sel && p.state === "heard") listen(); else choose(hit.party); } else if (p && p.state === "known") { if (N.call(G, p, hit.door)) tone("call"); else print("Ice shuts every way to that door."); } else { const d = G.parties.find((o) => o.state === "door" && +o.door === hit.door); if (d) { choose(d.id); N.open(G, d) ? tone("open") : wait(); } } dirty = true; refresh(); });
  $("wheel").addEventListener("click", (e) => { const [x, y] = spot(e), k = WALLS.wheelAt(x * 1333, y * 1000); if (k && G.phase === "watch") { N.give(G, WALLS.blue(G).has(k) ? -1 : 1) || print("That share has to stay where it is."); dirty = true; refresh(); } });
  $("levels").addEventListener("click", (e) => { const [x, y] = spot(e), h = WALLS.levelsAt(x * 1480, y * 1130); if (h) { V.hall = h; dirty = true; refresh(); } });
  $("plan").addEventListener("click", (e) => { const [x, y] = spot(e), h = WALLS.planAt(x * 1180, y * 780); if (h) { V.hall = h; dirty = true; refresh(); } });
  $("fans").addEventListener("click", (e) => { const [x, y] = spot(e), c = cols(), k = WALLS.fansAt(x * (c * 310 + 60), y * 12 / c * 436, c); if (!k) return; V.fan = k; if (G.fans[k]) N.thaw(G, k) || wait(); else print(`Fan ${String(k).padStart(2, "0")} turns.`); dirty = true; refresh(); });
  $("ice").addEventListener("click", () => { const e = Object.keys(G.ice); if (e.length && G.ice[V.edge]) N.warm(G, V.edge) || wait(); else print("No ice in this tunnel."); dirty = true; refresh(); });

  const held = new Set();
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, f = VIEWS[["F1", "F2", "F3", "F4"].indexOf(k)]; if (f) { e.preventDefault(); show(f); return; }
    if (e.target.closest && e.target.closest(".site-bar")) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[k];
    if (d) { e.preventDefault(); if (V.listen) { if (!e.repeat) nudge(d * .5); V.turn = d; held.add(k); } else if (V.view === "desk") act(options().find((o) => o.id === (d > 0 ? "more" : "less"))); else if (V.view === "plan") { V.hall = (V.hall + d + 2) % 3 + 1; dirty = true; refresh(); } else cycle(d); return; }
    if (k === "Enter" && e.target === $("stage")) { e.preventDefault(); act($("options").firstElementChild.todo); $("options").firstElementChild.focus({ preventScroll: true }); return; }
    if (k === "Escape") { if (V.listen) leave(); else show("scope"); refresh(); dirty = true; return; }
    if (/^[1-6]$/.test(k)) { const o = options().find((x) => x.id === (V.listen ? "n" : P() && P().state === "known" && V.view === "scope" ? "door" : V.view === "plan" ? "room" : "hall") + k); if (o) { o.off ? wait() : act(o); } return; }
    if (k === "r" || k === "R") print(STORY.reading(G)); else if (k === "p" || k === "P") pause();
  });
  addEventListener("keyup", (e) => { if (held.delete(e.key)) V.turn = 0; });

  /* ---- sound: our own, off until asked for ---- */
  let audio = null; const sound = (on) => { if (on) { try { audio = new AudioContext(); } catch { print("This browser gives no sound."); return; } } else { audio.close(); audio = null; } $("sound").setAttribute("aria-pressed", String(on)); if (on) tone("start"); };
  const NOTES = { start: [[110, .5, .1], [165, .6, .08, .15]], heard: [[70, .09, .3], [64, .09, .25, .32]], level: [[330, .5, .08]], count: [[220, .15, .1]], call: [[262, .2, .08], [330, .3, .08, .12]], open: [[46, 1.2, .25], [92, .8, .08, .1]], door: [[84, .08, .3], [84, .08, .3, .2]], in: [[196, .3, .08]], home: [[220, .5, .08], [277, .5, .07, .1], [330, .8, .07, .2]], outside: [[147, .4, .1], [139, .6, .1, .2]], ice: [[1250, .1, .03], [1700, .12, .02, .07]], frost: [[1500, .15, .03]], thin: [[98, .8, .12]], end: [[110, 2, .1], [165, 2, .08, .2], [220, 2.4, .08, .4], [277, 2.8, .06, .7]] };
  const tone = (what) => { if (!audio || !NOTES[what]) return; for (const [f, long, loud, late = 0] of NOTES[what]) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + late; o.type = f < 100 ? "triangle" : "sine"; o.frequency.setValueAtTime(f, t); if (f < 90) o.frequency.exponentialRampToValueAtTime(f * .6, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long + .05); } };

  /* for tests and captures */
  window.HOLDFAST = { V, get G() { return G; }, get frames() { return frames; }, get scale() { return q; }, freeze: (on = true) => { V.frozen = on; }, skip: (s) => { for (let i = 0; i < Math.round(s * 20); i++) tick(.05); paint(); }, paint: () => { size(); refresh(); paint(); }, show, theme, still, choose, listen, night: (seed) => { G = N.fresh(seed); refresh(); }, scopeState };
  $("still").setAttribute("aria-pressed", String(V.still)); $("stage").dataset.view = "scope"; size(); refresh(); $("stage").focus({ preventScroll: true }); requestAnimationFrame(loop);
})();
