// The page of PLUMELINE: size, time, keys, pointer and sound.
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), screen = $("screen"), room = $("room"), keys = $("keys"), F = FLIGHT.start(), S = F.S, P = PEN, still = matchMedia("(prefers-reduced-motion: reduce)");
  // How long the pictures of the tribute move, in seconds. Ours: no frame shows it.
  const LAST = { nose: .35, pass: 2.6, said: 2.4, film: 12 };

  /* ---- time ---- */
  const m = { t: 0, tick: 0, nose: 0, pass: 1, said: 1, film: 1 }, run = new Map();
  let frozen = false, asked = 0, timer = 0, last = 0, frames = 0, heavy = false, slow = 0, count = 0;
  const begin = (n) => { if (still.matches || heavy && n !== "film") { m[n] = n === "nose" ? 0 : 1; return run.delete(n); } run.set(n, 0); if (n !== "nose") m[n] = 0; };
  const moving = () => F.running() || run.size > 0;
  function step(dt) {
    if (!still.matches) m.t += dt; F.step(dt, still.matches); const c = Math.floor(S.clock); if (c !== count) { count = c; tick(); }
    for (const [n, t] of run) { const u = t + dt / LAST[n]; if (u >= 1) { run.delete(n); m[n] = n === "nose" ? 0 : 1; } else { run.set(n, u); if (n !== "nose") m[n] = u; } } listen();
  }
  function tick() { m.tick++; P.drop("desks "); }
  // While something moves: at most 30 pictures a second. At rest: the small figures change, three times a second on the plot (measured), once a second on the wall (ours).
  const wake = () => { if (frozen) return; if (moving()) { if (!asked) { last = 0; asked = requestAnimationFrame(turn); } } else rest(); };
  function turn(t) { asked = 0; if (frozen) return; const dt = last ? (t - last) / 1000 : 0; if (last && dt < .03) { asked = requestAnimationFrame(turn); return; } step(Math.min(.25, dt)); last = t; paint(); if (moving()) asked = requestAnimationFrame(turn); else { words(); rest(); } }
  function rest() { clearTimeout(timer); if (still.matches || heavy || !["wall", "plot"].includes(S.view)) return; timer = setTimeout(() => { if (!frozen && !document.hidden && !moving()) { tick(); paint(); } if (!moving()) rest(); }, S.view === "plot" ? 340 : 1000); }

  /* ---- the picture ---- */
  // In a narrow window the parts of a screen come one below the other: [x, y, w, h], each as wide as the window.
  const PARTS = { wall: () => S.stage === "poll" ? [(([[x, r], y]) => [x - 8, y - 40, r - x + 16, 84])(WALL.BAD[S.desk]), WALL.MID, WALL.LEFT, WALL.RIGHT] : [WALL.MID, WALL.LEFT, WALL.RIGHT], plot: () => [[70, 44, 1052, 580], [70, 655, 410, 225], [930, 890, 512, 172], [1140, 120, 300, 500]], track: () => [[70, 44, 1374, 735], [1150, 790, 290, 112], [70, 790, 330, 112], [1150, 915, 290, 160]], link: () => [[401, 249, 700, 505], [99, 249, 294, 488], [99, 743, 294, 215]] };
  let blocks = [], hits = [], zoom = null, wide = true;
  function layout() {
    const w = document.documentElement.clientWidth; wide = w > 900; if (!wide) zoom = null; const whole = S.view === "wall" ? zoom ?? WALL.FULL : S.view === "link" ? SCREENS.SHEET : SCREENS.ALL, below = wide && whole === WALL.FULL; room.className = below ? "below" : "side";
    let W0, H0; if (wide) { const free = innerHeight - $("room").getBoundingClientRect().top - scrollY - 26, k = below ? Math.min((w - 28) / whole[2], Math.max(240, free - 250) / whole[3]) : Math.min((w - 390) / whole[2], Math.max(420, free) / whole[3]); blocks = [{ from: whole, y: 0, k }]; W0 = whole[2] * k; H0 = whole[3] * k; }
    else { let y = 0; blocks = PARTS[S.view]().map((from) => { const k = w / from[2], b = { from, y, k }; y += Math.ceil(from[3] * k) + 4; return b; }); W0 = w; H0 = y - 4; }
    const dots = heavy ? .75 : Math.min(2, devicePixelRatio || 1), cw = Math.round(W0 * dots), ch = Math.round(H0 * dots); screen.style.width = W0 + "px"; screen.style.height = H0 + "px"; if (screen.width !== cw || screen.height !== ch || screen.dots !== dots) { screen.width = cw; screen.height = ch; P.forget(); } screen.dots = dots;
  }
  function paint() {
    const t0 = performance.now(), g = screen.getContext("2d"); frames++; P.made = 0; hits = []; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0a1013"; g.fillRect(0, 0, screen.width, screen.height); m.nose = run.has("nose") ? m.side : 0;
    for (const b of blocks) { const [x, y, w, h] = b.from, k = b.k * screen.dots; g.save(); g.setTransform(k, 0, 0, k, -x * k, (b.y - y * b.k) * screen.dots); g.beginPath(); g.rect(x, y, w, h); g.clip(); P.seen = b.from; const hit = (a, c, e, f, what) => { if (what && a < x + w && a + e > x && c < y + h && c + f > y) hits.push([a, c, e, f, what, b]); }; (S.view === "wall" ? WALL.draw : SCREENS[S.view])(g, F, m, hit, k); g.restore(); }
    // A machine that needs long for a picture gets smaller and fewer ones. Painting something for the first time does not count.
    paint.took = performance.now() - t0; if (!frozen && !P.made && moving()) { slow = paint.took > 90 ? slow + 1 : 0; if (paint.took > 400 || slow > 4) { if (!heavy) { heavy = true; run.clear(); m.pass = m.said = 1; layout(); } } }
  }

  /* ---- the desk ---- */
  const made = [], lamps = TEXTS.DESKS.map((d, i) => { const b = document.createElement("button"), s = document.createElement("b"); b.type = "button"; b.append(d.id === "GUIDANCE" ? "GUIDE" : d.id, s); b.setAttribute("aria-label", d.id.toLowerCase()); b.addEventListener("click", () => { if (F.ask(i)) after(); }); $("desks").append(b); return b; });
  const put = (e, s) => { if (e.textContent !== s) e.textContent = s; }; let place = "";
  function words() {
    put($("now"), F.now()); const list = F.keys(), away = F.away(), poll = S.stage === "poll" && !away, had = keys.contains(document.activeElement) || document.activeElement?.closest?.("#desks"); keys.className = poll || ["dish", "talk"].includes(S.stage) && !away ? "list" : "";
    list.forEach(([a, label, key], i) => { let b = made[i]; if (!b) { b = made[i] = document.createElement("button"); b.type = "button"; b.append(document.createElement("span"), document.createElement("kbd")); b.addEventListener("click", () => act(b.dataset.act)); b.addEventListener("focus", () => { if (keys.className && F.keys()[i]?.[0] === b.dataset.act && S.sel !== i) { F.pick(i); marks(); if (!moving()) paint(); } }); keys.append(b); } b.hidden = false; b.dataset.act = a; put(b.children[0], label); put(b.children[1], key); if (a === "wait" || a === "call" && !key) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); });
    // What had the focus went away or means something else now: the focus goes to the next action.
    const here = `${S.view} ${S.stage} ${S.desk} ${S.burn} ${list.length}`, other = here !== place; place = here; if (had && (other && !document.activeElement.closest("#desks") || document.activeElement.hidden || $("desks").contains(document.activeElement) && !poll)) made[0].focus({ preventScroll: true });
    made.forEach((b, i) => { if (i >= list.length) b.hidden = true; }); marks();
    $("desks").hidden = !poll; lamps.forEach((b, i) => { b.className = S.go[i] ? "go" : ""; put(b.lastChild, S.go[i] ? "GO" : "NO"); b.setAttribute("aria-pressed", i === S.desk); });
    for (const v of FLIGHT.VIEWS) $("tab-" + v).setAttribute("aria-selected", v === S.view); $("closer").hidden = S.view !== "wall" || !wide; $("closer").setAttribute("aria-pressed", !!zoom); put($("closer").firstChild, zoom ? "Step back " : "Step closer "); screen.setAttribute("aria-label", "The " + S.view);
    const up = S.clock >= 0; put($("count-time"), (up ? "+" : "−") + WALL.clock(up ? S.clock : Math.ceil(-S.clock))); put($("count-what"), up ? "SINCE LIFT-OFF" : S.held ? "COUNT HELD" : "TO LIFT-OFF"); put($("count-go"), S.go.filter(Boolean).length + "/5"); put($("count-calls"), S.call + "/2"); put($("count-burns"), S.burn + "/2"); reading(away);
  }
  function marks() { made.forEach((b, i) => { if (keys.className && i === S.sel) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }
  function reading(away) {
    const e = $("reading"), d = F.desk(), c = FLIGHT.CALLS[S.call]; let r = null; if (!away) { if (S.stage === "poll") r = [d.row, d.bad, `must be ${d.limit}${/\d$/.test(d.limit) ? " " + d.unit : ""}`, true]; else if (S.stage === "ascent" && c && S.clock >= c.from) r = [c.name.toUpperCase(), F.mark() > .94 ? "NOW" : `${Math.ceil((c.at - S.clock) / FLIGHT.RATE)} s`, "until the mark is in the gap", F.mark() <= .94, F.mark()]; else if (S.stage === "burn" && !F.running()) r = ["NOSE", `${S.angle > 0 ? "+" : ""}${S.angle}°`, "must be 0°", S.angle !== 0]; else if (S.stage === "tune") r = ["ACT", String(S.act), `must be ${FLIGHT.REF}, like REF`, S.act !== FLIGHT.REF]; }
    e.hidden = !r; if (!r) return; e.className = r[3] ? "bad" : ""; put(e.children[0], r[0]); put(e.children[1], r[1]); put(e.children[2], r[2]); e.children[3].hidden = r.length < 5; if (r.length > 4) e.querySelector("i").style.left = r[4] * 50 + "%";
  }

  /* ---- what happened ---- */
  function listen() {
    let any = false;
    for (const e of F.take()) { any = true;
      if (e.name === "view") { zoom = null; if (!wide) scrollTo(0, 0); layout(); tone([392, 523], .05); } if ((e.name === "stage" || e.name === "go" || e.name === "ask") && !wide) layout();
      if (e.name === "nose") { m.side = Math.sign(e.by); begin("nose"); hiss(.16, .1); } if (e.name === "pass") begin("pass"); if (e.name === "contact" || e.name === "done") { begin("said"); tone([523, 659, 784], .12); } if (e.name === "film") { begin("film"); tone([440], .05); } if (e.name === "again") { run.clear(); m.pass = m.said = m.film = 1; tick(); }
      if (e.name === "go") { tick(); tone([523, 784], .08); } if (e.name === "no") tone([220], .05); if (e.name === "second" || e.name === "held") tone([S.clock > -4 ? 880 : 660], .04); if (e.name === "ignite") hiss(26, .3, 160); if (e.name === "call" || e.name === "burn") hiss(1.6, .22, 300); if (e.name === "mark") tone([880, 880], .14); if (e.name === "tune") tone([300 + e.near * 500], .05);
    } if (any) words(); else if (S.stage === "ascent") words(); return any;
  }
  function after() { listen(); words(); layout(); paint(); wake(); }
  function act(a) { if (a === "wait") return false; const done = F.act(a); after(); return done; }
  function closer(b) { zoom = zoom ? null : b ?? (S.stage === "poll" ? WALL.RIGHT : WALL.MID); after(); }

  /* ---- keys ---- */
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; const f = /^F([1-4])$/.exec(e.key), done = (fn) => { e.preventDefault(); fn(); }; if (f) return done(() => { F.go(FLIGHT.VIEWS[f[1] - 1]); after(); });
    if (e.target.closest?.(".site-bar")) return; const list = F.keys(), has = (a) => list.some((k) => k[0] === a), k = e.key.length === 1 ? e.key.toLowerCase() : e.key, onButton = e.target.closest?.("button");
    if ((k === "Enter" || k === " ") && !onButton) return e.repeat ? e.preventDefault() : done(() => act(keys.className ? list[S.sel][0] : list[0][0]));
    if (/^[1-5]$/.test(k) && keys.className && list[k - 1]) return done(() => act(list[k - 1][0]));
    if (k === "z" && S.view === "wall" && wide) return done(() => closer()); if (k === "Escape" && zoom) return done(() => closer()); if (k === "h" && has("hold")) return done(() => act("hold")); if (k === "r" && has("again")) return done(() => act("again"));
    const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[k]; if (!d) return;
    if (has("up")) return k === "ArrowUp" || k === "ArrowDown" ? done(() => act(d < 0 ? "up" : "down")) : undefined; if (has("left")) return k === "ArrowLeft" || k === "ArrowRight" ? done(() => act(d < 0 ? "left" : "right")) : undefined;
    if (S.stage === "poll" && !F.away() && /Left|Right/.test(k)) return done(() => { let i = S.desk; do i = (i + d + 5) % 5; while (S.go[i]); F.ask(i); after(); }); if (keys.className) return done(() => { F.pick((S.sel + d + list.length) % list.length); marks(); if (keys.contains(document.activeElement)) made[S.sel].focus(); paint(); });
  });

  /* ---- pointer ---- */
  const point = (e) => { const r = screen.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y, b = blocks.find((q) => y >= q.y && y < q.y + q.from[3] * q.k); return b && [b.from[0] + x / b.k, b.from[1] + (y - b.y) / b.k, b]; };
  const find = (p) => p && hits.findLast(([x, y, w, h, , b]) => b === p[2] && p[0] >= x && p[0] < x + w && p[1] >= y && p[1] < y + h)?.[4];
  screen.addEventListener("click", (e) => { const p = point(e), w = find(p); if (w?.act) act(w.act); else if (w && "desk" in w) { if (F.ask(w.desk)) after(); } else if (w && "film" in w) { F.film(w.film); after(); } else if (p && S.view === "wall" && wide) closer(p[0] < 545 ? WALL.LEFT : p[0] < 1287 ? WALL.MID : WALL.RIGHT); });
  screen.addEventListener("pointermove", (e) => screen.classList.toggle("can", !!find(point(e)) || S.view === "wall" && wide));
  $("closer").addEventListener("click", () => closer()); for (const v of FLIGHT.VIEWS) $("tab-" + v).addEventListener("click", () => { F.go(v); after(); });

  /* ---- sound: soft tones and the noise of the engines, off until asked for ---- */
  let audio = null, sound = false, out = null, white = null;
  $("sound").addEventListener("click", () => { sound = !sound; $("sound").setAttribute("aria-pressed", sound); if (!audio) { audio = new AudioContext(); out = audio.createGain(); out.connect(audio.destination); } audio.resume(); out.gain.value = sound ? 1 : 0; tone([523, 784], .08); });
  function tone(list, gap) { if (!sound) return; list.forEach((f, i) => { const t = audio.currentTime + i * gap, o = audio.createOscillator(), a = audio.createGain(); o.type = "triangle"; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.05, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(a).connect(out); o.start(t); o.stop(t + .25); }); }
  function hiss(s, v, low = 900) { if (!sound) return; if (!white) { white = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const d = white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const t = audio.currentTime, o = audio.createBufferSource(), f = audio.createBiquadFilter(), a = audio.createGain(); o.buffer = white; o.loop = true; f.type = "lowpass"; f.frequency.value = low; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + Math.min(2, s * .3)); a.gain.linearRampToValueAtTime(0, t + s); o.connect(f).connect(a).connect(out); o.start(t); o.stop(t + s); }

  let size = ""; const fit = () => { const now = `${document.documentElement.clientWidth} ${innerHeight} ${document.querySelector(".site-bar").offsetHeight}`; if (now === size) return; size = now; layout(); words(); paint(); };
  addEventListener("resize", fit); new ResizeObserver(fit).observe(document.querySelector(".site-bar")); still.addEventListener("change", () => { run.clear(); m.pass = m.said = 1; after(); }); document.addEventListener("visibilitychange", () => { if (!document.hidden) { last = 0; wake(); } });
  globalThis.PLUMELINE = { F, S, m, act, paint, layout, moving, closer: (b) => { zoom = null; closer(b); }, hits: () => hits, blocks: () => blocks, get frames() { return frames; }, get took() { return paint.took; }, get heavy() { return heavy; },
    freeze() { frozen = true; heavy = false; cancelAnimationFrame(asked); asked = 0; clearTimeout(timer); }, skip(s) { for (; s > 0; s -= .1) step(Math.min(.1, s)); words(); paint(); }, settle() { run.clear(); m.pass = m.said = m.film = 1; words(); layout(); paint(); } };
  words(); layout(); paint(); screen.focus({ preventScroll: true }); wake();
  Promise.all([400, 500, 700].map((w) => document.fonts.load(`${w} 10px "Plume Sans"`))).then(() => { P.forget(); layout(); paint(); globalThis.PLUMELINE.ready = true; FILM.AHEAD.push(SCREENS.lights); const ahead = () => { FILM.AHEAD.shift()?.(); if (FILM.AHEAD.length) setTimeout(ahead, 250); }; setTimeout(ahead, 400); });
})();
