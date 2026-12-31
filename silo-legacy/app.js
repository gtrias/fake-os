// The page of MARGINALIA: size, time, hands and sound.
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), glass = $("glass"), now = $("now"), keys = $("keys"), W = ARCHIVE.start(), S = W.S, P = PEN;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // Seconds. How the slate moves is ours: no frame we may use shows it moving.
  const LAST = { fade: .4, turn: .5, spin: .35, pin: .5, cross: 1.8, run: 2.6 }, READ = .065;

  /* ---- time ---- */
  let clock = 0, frozen = false, asked = 0, last = 0, frames = 0, slow = 0, heavy = false, old = null, nextLetter = 0;
  const run = new Map(); // what is moving: name -> { t0, by }
  const begin = (name, by = 1) => { if (still.matches || heavy) return run.delete(name); run.set(name, { t0: clock, by }); };
  const part = (name) => { const r = run.get(name); return r ? Math.min(1, (clock - r.t0) / LAST[name]) : 1; }, smooth = (t) => t * t * (3 - 2 * t);
  const moving = () => run.size > 0 || S.reading;
  function step(dt) {
    clock += dt; for (const name of run.keys()) if (part(name) >= 1) { run.delete(name); if (name === "fade") old = null; }
    if (S.reading) { if (still.matches) W.act("skip"); else while (S.reading && clock >= nextLetter) { nextLetter += READ; W.letterRead(); } listen(); }
  }
  const wake = () => { if (!asked && !frozen) { last = 0; asked = requestAnimationFrame(tick); } };
  function tick(t) { asked = 0; step(last ? Math.min(.25, (t - last) / 1000) : 0); last = t; paint(); if (moving()) asked = requestAnimationFrame(tick); }

  /* ---- the picture ---- */
  // In a narrow window the parts of a view come one below the other: [x, y, w, h] of the picture, each as wide as the window.
  const PARTS = {
    shelf: [[186, 298, 376, 214], [612, 284, 214, 66], [842, 106, 178, 196], [885, 608, 222, 100], [664, 446, 226, 222]],
    sheet: [[318, 194, 354, 520], [744, 226, 182, 376]],
    count: [[320, 338, 358, 372], [872, 60, 256, 602]],
    ring: [[360, 160, 530, 530], [985, 424, 188, 210]],
  };
  let wide = true, scale = 1, hits = [], blocks = [], lamp = 1;
  function layout() {
    const w = document.documentElement.clientWidth; wide = w > 760;
    if (wide) { const free = Math.max(420, innerHeight - $("desk").getBoundingClientRect().top - scrollY - Math.max(52, $("hand").offsetHeight) - 56); scale = Math.max(.52, Math.min((w - 52) / 1250, free / 850)); blocks = [{ from: [0, 0, 1250, 850], y: 0, k: scale }]; }
    else { const inner = w - 18; let y = 0; blocks = PARTS[S.view].map((from) => { const k = inner / from[2], b = { from, y, k }; y += Math.round(from[3] * k) + 6; return b; }); scale = 1; }
    const W0 = wide ? 1250 * scale : w - 18, H0 = wide ? 850 * scale : blocks.at(-1).y + blocks.at(-1).from[3] * blocks.at(-1).k, dots = heavy ? 1 : Math.min(2, devicePixelRatio || 1);
    const cw = Math.round(W0 * dots), ch = Math.round(H0 * dots); glass.style.width = Math.round(W0) + "px"; glass.style.height = Math.round(H0) + "px";
    if (glass.width !== cw || glass.height !== ch) { glass.width = cw; glass.height = ch; P.forget(); old = null; run.delete("fade"); }
    glass.dots = dots;
  }
  function paint() {
    const t0 = performance.now(), g = glass.getContext("2d"), m = { turn: 0, spin: 0, lamp, cross: 1, run: 1, pulse: 0, pin: -1 }; frames++; P.made = 0;
    const r = (n) => run.get(n); if (r("turn")) m.turn = r("turn").by * (1 - smooth(part("turn"))); if (r("spin")) m.spin = -r("spin").by * (1 - smooth(part("spin"))); if (r("pin")) { m.pin = r("pin").by; m.pulse = 1 - part("pin"); } if (r("cross")) m.cross = part("cross"); if (r("run")) m.run = part("run");
    hits = []; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0e0a08"; g.fillRect(0, 0, glass.width, glass.height);
    for (const b of blocks) {
      const [x, y, w, h] = b.from, k = b.k * glass.dots, before = P.use(g, k); g.save(); g.setTransform(k, 0, 0, k, -x * k, (b.y - y * b.k) * glass.dots); g.beginPath(); g.rect(x, y, w, h); g.clip();
      P.seen = b.from; const hit = (a, c, e, f, what) => { if (a < x + w && a + e > x && c < y + h && c + f > y) hits.push([a, c, e, f, what, b]); }; VIEWS[S.view](W, m, hit); if (wide) for (const [id, , side, y0] of ROOM.TABS) hit(side ? 1232 : 0, y0, 18, 197, { view: id }); g.restore(); P.use(...before);
    }
    if (old) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - smooth(part("fade")); g.drawImage(old, 0, 0, glass.width, glass.height); g.restore(); }
    const took = performance.now() - t0; paint.took = took; // a machine that needs long for a picture gets fewer of them; making a layer for the first time does not count
    if (moving() && !frozen && !P.made) { slow = took > 90 ? slow + 1 : 0; if (took > 400 || slow > 4) { heavy = true; run.clear(); old = null; layout(); } }
  }

  /* ---- words and buttons ---- */
  const made = new Map(); let aloudKey = "";
  function words() {
    const list = W.keys(), had = keys.contains(document.activeElement); if (now.textContent !== W.now()) now.textContent = W.now();
    list.forEach(([act, label, key], i) => { let b = made.get(i); if (!b) { b = document.createElement("button"); b.type = "button"; b.append(document.createElement("span"), " ", document.createElement("kbd")); b.addEventListener("click", () => act_(b.dataset.act)); made.set(i, b); keys.append(b); } b.hidden = false; b.dataset.act = act; b.children[0].textContent = label; b.children[1].textContent = key; });
    for (const [i, b] of made) if (i >= list.length) { if (b === document.activeElement) made.get(0).focus(); b.hidden = true; } // the focus goes to the next action
    if (had && !keys.contains(document.activeElement)) made.get(0).focus();
    for (const v of ARCHIVE.VIEWS) { const t = $("tab-" + v); t.setAttribute("aria-selected", v === S.view); t.tabIndex = 0; }
    if (!S.done && !$("leave").hidden) { $("leave").hidden = true; $("line").value = ""; $("own").textContent = ""; }
    // The same text for a screen reader.
    const key = `${S.view} ${S.book} ${S.sheet} ${S.sel} ${S.counted} ${S.done} ${S.from}`; if (key !== aloudKey) { aloudKey = key; const p = (s) => { const e = document.createElement("p"); e.textContent = s; return e; }, b = S.view === "shelf" ? W.chosen() : W.book(), A = ARCHIVE;
      const text = S.view === "shelf" ? [`${b.title.join(" ")}, by ${b.by}. ${b.blurb}`, b.loans.length ? `Lent to ${b.loans.map((l) => `${l[0]}, ${l[1]}`).join("; ")}.` : "Lent to nobody yet."] : S.view === "sheet" ? [b.title.join(" "), ...(Array.isArray(W.sheets()[S.sheet]) ? W.sheets()[S.sheet].map(([, s]) => s.replace(/\{(.)\}/g, S.slip ? "$1 (pinhole)" : "$1")) : ["A sheet without running text."]), ...(W.onSlipSheet() ? TEXTS.NOTE : [])] : S.view === "count" ? (S.slip ? [`A is ${S.from}. The numbers of the slip: ${A.SLIP.name.join(" ")}. ${A.SLIP.numbers.map((l) => l.map((w) => w.join(" ")).join(", ")).join(". ")}.`] : ["No slip yet."]) : S.done ? [...TEXTS.LINES, TEXTS.NAME] : S.counted ? A.SLIP.lines : ["Two alphabets in a ring."];
      $("aloud").replaceChildren(...text.map(p)); }
  }

  /* ---- what happened ---- */
  function listen() {
    let any = false;
    for (const e of W.take()) {
      any = true;
      if (e.name === "view") { if (!still.matches && !heavy && wide) { old = P.canvas(glass.width, glass.height); old.getContext("2d").drawImage(glass, 0, 0); begin("fade"); } run.delete("turn"); run.delete("spin"); if (!wide) scrollTo(0, 0); layout(); tone([420, 630], .05); }
      if (e.name === "turn") { begin("turn", Math.max(-6, Math.min(6, e.by))); tone([300 + S.sel * 14], .04); }
      if (e.name === "spin") { begin("spin", e.by); tone([500 + S.top * 12], .03); }
      if (e.name === "pin") { begin("pin", e.i); tone([660 + S.found.length * 55], .07); }
      if (e.name === "cross") { begin("cross"); tone([392, 494, 587, 784], .09); }
      if (e.name === "run") { begin("run"); tone([392, 440, 523, 659], .09); }
      if (e.name === "slip") tone([523, 784], .12);
      if (e.name === "read") nextLetter = clock + .3;
      if (e.name === "letter" && S.read % 2) tone([620 + S.read % 7 * 40], .02);
      if (e.name === "done") tone([392, 523, 659, 784, 1047], .16);
      if (e.name === "no") tone([240, 210], .09);
      if (e.name === "count" || e.name === "leaf" || e.name === "sort") tone([360 + S.from * 20], .04);
    }
    if (any) words();
  }
  function act_(name) {
    if (name === "leave") { $("leave").hidden = false; layout(); paint(); $("line").focus(); return; }
    if (name === "again") { $("leave").hidden = true; $("line").value = ""; $("own").textContent = ""; }
    after(W.act(name));
  }
  function after(done) { if (done) { listen(); if (!wide) layout(); } if (frozen) paint(); else wake(); return done; }

  /* ---- keys ---- */
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const f = ["F1", "F2", "F3", "F4"].indexOf(e.key); if (f >= 0) { e.preventDefault(); after(W.go(ARCHIVE.VIEWS[f])); return; }
    if (e.target.id === "line") { if (e.key === "Escape") { e.preventDefault(); $("leave").hidden = true; layout(); paint(); made.get(0).focus(); } return; }
    const button = e.target.closest?.("button, a"), k = e.key; if ((k === "Enter" || k === " ") && button) return;
    const list = W.keys(), has = (a) => list.some((x) => x[0] === a);
    if (S.view === "ring" && S.counted && !S.done && !S.reading && /^[a-z]$/i.test(k) && !button?.closest(".site-bar")) { e.preventDefault(); after(W.topTo(ARCHIVE.A.indexOf(k.toUpperCase()))); return; }
    const act = k === "Enter" || k === " " ? list[0][0] : k === "ArrowLeft" || k === "ArrowUp" ? "prev" : k === "ArrowRight" || k === "ArrowDown" ? "next" : k === "Escape" ? "back" : k === "s" || k === "S" ? "sort" : k === "r" || k === "R" ? "again" : "";
    if (!act || !has(act) || (!wide && (k === "ArrowUp" || k === "ArrowDown"))) return; e.preventDefault(); act_(act);
  });

  /* ---- pointer ---- */
  const point = (e) => { const r = glass.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = blocks.find((q) => y >= q.y && y < q.y + q.from[3] * q.k); return b ? [b.from[0] + x / b.k, b.from[1] + (y - b.y) / b.k, b] : null; };
  const find = (p) => { if (!p) return null; const [x, y, b] = p; let best = null, d = 1e9; for (const [a, c, w, h, what, q] of hits) if (q === b && x >= a && x < a + w && y >= c && y < c + h) { const n = "pin" in what ? Math.hypot(x - a - w / 2, y - c - h / 2) - 1e6 : w * h; if (n < d) { d = n; best = what; } } return best; };
  const touch = (w) => { if (!w) return;
    if (w.act) act_(w.act); else if (w.turn) after(W.turn(w.turn)); else if (w.sort) { if (w.sort !== S.sort) act_("sort"); } else if ("sheet" in w) after(W.leaf(w.sheet)); else if ("pin" in w) after(W.pin(w.pin)); else if ("open" in w) after(W.open(w.open)); else if (w.view) after(W.go(w.view)); else if ("top" in w) after(W.topTo(w.top)); };
  const onRing = (p) => { if (S.view !== "ring" || !p || S.reading) return null; const [x, y, r0, r1] = VIEWS.centre, d = Math.hypot(p[0] - x, p[1] - y); return d > r0 && d < r1 ? Math.atan2(p[1] - y, p[0] - x) : null; };
  let drag = null, wheel = 0;
  glass.addEventListener("pointerdown", (e) => { const p = point(e), a = onRing(p); drag = { a, moved: false, what: find(p), x: e.clientX, y: e.clientY }; if (a !== null) { glass.setPointerCapture(e.pointerId); } });
  glass.addEventListener("pointermove", (e) => {
    const p = point(e), a = onRing(p); if (drag && drag.a !== null && e.buttons) { const [x, y] = VIEWS.centre; if (!p) return; const b = Math.atan2(p[1] - y, p[0] - x), one = Math.PI * 2 / 26; let d = b - drag.a; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; const n = Math.round(d / one); if (n) { drag.moved = true; drag.a += n * one; after(W.spin(n)); } return; }
    glass.classList.toggle("grab", a !== null && !find(p)); glass.classList.toggle("can", !!find(p));
  });
  glass.addEventListener("pointerup", (e) => { const d = drag; drag = null; if (!d || d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return; touch(d.what); });
  glass.addEventListener("pointercancel", () => { drag = null; });
  glass.addEventListener("wheel", (e) => { if (!wide || !(S.view === "shelf" || S.view === "ring") || e.ctrlKey) return; e.preventDefault(); wheel += e.deltaY; if (Math.abs(wheel) > 50) { const n = Math.sign(wheel); wheel = 0; act_(n > 0 ? "next" : "prev"); } }, { passive: false });
  // On a phone the ring turns under the finger; elsewhere on the picture the page scrolls.
  glass.addEventListener("touchstart", (e) => { if (drag && drag.a !== null) e.preventDefault(); }, { passive: false });
  glass.addEventListener("touchmove", (e) => { if (drag && drag.a !== null) e.preventDefault(); }, { passive: false });

  for (const v of ARCHIVE.VIEWS) $("tab-" + v).addEventListener("click", () => after(W.go(v)));
  $("line").addEventListener("input", () => { W.write($("line").value); W.take(); $("own").textContent = W.ownNumbers(); paint(); });
  $("leave").addEventListener("submit", (e) => { e.preventDefault(); $("own").textContent = W.ownNumbers(); if (S.own) { now.textContent = "In numbers from six, with W at the top. Copy it, and put it in a book that nobody lends. Nothing is kept here."; tone([523, 659, 784], .12); } });

  /* ---- sound: short soft strokes on glass, off until asked for ---- */
  let audio = null, sound = false;
  $("sound").addEventListener("click", () => { sound = !sound; $("sound").setAttribute("aria-pressed", sound); if (sound) { audio ??= new AudioContext(); audio.resume(); tone([523, 784], .08); } });
  function tone(list, gap) { if (!sound) return; list.forEach((f, i) => { const t = audio.currentTime + i * gap; for (const [k, v] of [[1, .045], [2.76, .012]]) { const o = audio.createOscillator(), a = audio.createGain(); o.frequency.value = f * k; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + .5 / k); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + .55); } }); }

  const fit = () => { const w = glass.width, h = glass.height, n = blocks.length; layout(); if (w !== glass.width || h !== glass.height || n !== blocks.length) paint(); };
  addEventListener("resize", fit); new ResizeObserver(fit).observe(document.querySelector(".site-bar")); // the bar can grow when its style comes late
  still.addEventListener("change", () => { run.clear(); old = null; paint(); });
  globalThis.MARGINALIA = {
    W, S, act: act_, get frames() { return frames; }, get took() { return paint.took; }, get heavy() { return heavy; }, moving, paint, layout, blocks: () => blocks, hits: () => hits, part,
    /* A picture that was asked for is drawn now, or the one of the view before would stay. */
    freeze() { frozen = true; heavy = false; if (asked) { cancelAnimationFrame(asked); asked = 0; paint(); } }, skip(s) { step(s); paint(); }, settle() { listen(); run.clear(); old = null; paint(); },
  };
  words(); layout(); paint(); glass.focus({ preventScroll: true });
  document.fonts.load('500 10px "Slate Mono"').then(() => Promise.all(['700 10px "Slate Mono"', 'italic 500 10px "Slate Mono"', '400 10px "Slip Mono"'].map((f) => document.fonts.load(f)))).then(() => { P.forget(); layout(); paint(); globalThis.MARGINALIA.ready = true; });
})();
