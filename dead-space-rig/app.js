"use strict";
/* WICK: the page. The state is in rules.js; here are the pictures, the order of the lights, keys, pointer, focus and sound.
   One clock moves everything: later(ms, what). It stops when there is nothing to do. */
(() => {
  const R = window.RULES, P = window.PLAN, K = R.KINDS, $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = $("stage"), panel = $("panel"), shop = $("shop"), act = $("act"), TABS = ["inventory", "map", "tasks", "records"];
  const NAME = { inventory: "INVENTORY", map: "MAP", tasks: "TASKS", records: "RECORDS" }, ART = ["lock", "supply", "fan", "boiler"], FULL_NAME = "Odalys Brandt, pipe fitter, 44";
  let g = R.fresh(), view = P.start();
  const S = { mode: "room", tab: "map", sel: 0, menu: null, row: 0, shift: 0, reading: null, paths: true, call: null, shopTab: "shop", shopRow: 0, ask: null, busy: false, warm: g.warm, hold: g.hold, toast: "", typed: 0 };

  /* ---- the clock ---- */
  let now = 0, queue = [], frame = 0, timer = 0, last = 0, held = false, running = false;
  const time = () => (held || running || !frame ? now : now + performance.now() - last);
  const later = (ms, what, tag = "") => { queue.push({ at: time() + ms, what, tag }); wake(); }, forget = (tag) => { queue = queue.filter((q) => q.tag !== tag); };
  function advance(ms) {
    const end = now + ms; running = true;
    for (;;) { const due = queue.filter((q) => q.at <= end).sort((a, b) => a.at - b.at)[0]; if (!due) break; queue.splice(queue.indexOf(due), 1); now = Math.max(now, due.at); due.what(); }
    running = false; now = end; if (g.held && S.mode === "room") { const r = R.tick(g, ms / 1000); S.hold = g.hold; suit(); if (r === "turns") { say("The ring is empty. The fan turns again."); beep("fan"); room(); } }
    const near = (k) => { const d = g[k] - S[k]; if (d) S[k] = Math.abs(d) < .3 || calm.matches ? g[k] : S[k] + d * Math.min(1, ms / 130); return d; }, w = near("warm"), h = near("hold"); if (w || h) suit();
  }
  const live = () => (g.held && S.mode === "room") || S.warm !== g.warm || S.hold !== g.hold, moving = () => queue.length || live();
  function loop() { frame = 0; if (held) return; const t = performance.now(); advance(Math.min(live() ? 100 : 1e4, t - last)); last = t; wake(); }
  /* While something moves, every picture; while something is only expected, one timer; else nothing. */
  function wake() {
    if (held || running || frame < 0) return; if (frame) clearTimeout(timer); else last = performance.now(); if (!moving()) { frame = 0; return; }
    if (live()) { frame = -1; requestAnimationFrame(loop); } else { frame = 1; timer = setTimeout(loop, Math.max(0, Math.min(...queue.map((q) => q.at)) - time()) + 1); }
  }
  const finish = () => { let n = 0; while (S.busy && n++ < 40) advance(100); if (n) last = performance.now(); };

  /* ---- shapes ---- */
  const svg = (w, h, d, c = "") => `<svg class="shape ${c}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${d}</svg>`;
  const ICON = {
    heat: '<circle cx="20" cy="20" r="18"/><path class="in" d="M20 7c7 7 9 11 9 16a9 9 0 0 1-18 0c0-4 2-6 4-9 1 3 2 4 4 5 0-5-1-8 1-12Z"/>',
    metal: '<circle cx="20" cy="20" r="18"/><path class="in" d="M9 15h22l-3 12H12ZM15 11h10v3H15Z"/>', hold: '<circle cx="20" cy="20" r="18"/><path class="in line" d="M20 9a11 11 0 1 1-10 7M20 20l6-6"/>',
    part: '<circle cx="20" cy="20" r="18"/><path class="in line" d="M20 8l10 6v12l-10 6-10-6V14ZM20 15a5 5 0 1 0 .1 0"/>', coat: '<circle cx="20" cy="20" r="18"/><path class="in" d="M14 9l6 4 6-4 6 5-3 5-2-1v14H13V18l-2 1-3-5Z"/>',
    door: '<circle cx="20" cy="20" r="18"/><path class="in line" d="M13 31V10h14v21M23 20v2"/>', call: '<circle cx="20" cy="20" r="18"/><path class="in line" d="M12 23v-4a8 8 0 0 1 16 0v4M11 22h3v6h-3ZM26 22h3v6h-3ZM28 28c0 3-3 4-6 4"/>',
    hatch: '<path class="plain" d="M4 10h32v22H4ZM12 5h16v5H12Z"/><circle class="hole" cx="20" cy="21" r="6"/>', bench: '<path class="green" d="M6 5h9v20h10V5h9v26H6ZM9 34h22v4H9Z"/>', supply: '<path class="sand" d="M3 5h34v8H3Z"/><path class="plain" d="M6 14h4v22H6ZM30 14h4v22h-4Z"/><circle class="blue" cx="20" cy="24" r="8"/>', burn: '<circle class="warm" cx="20" cy="20" r="17"/><path class="ink" d="M20 8c6 6 8 10 8 14a8 8 0 0 1-16 0c0-6 6-7 8-14Z"/>',
    tab0: '<path d="M16 6h9v8h-9ZM5 12h9v8H5ZM27 12h9v8h-9ZM16 16h9v8h-9ZM5 22h9v8H5ZM27 22h9v8h-9ZM16 26h9v8h-9Z"/>', tab1: '<path class="stroke" d="M4 8h32v24H4ZM10 20h10M15 15v10M26 14h5"/>', tab2: '<path d="M5 7h14v21H5ZM21 7h14v21H21ZM5 31h30v3H5Z"/>', tab3: '<path d="M5 6h30v4H5ZM5 13h30v4H5ZM5 20h30v4H5ZM5 27h30v4H5ZM8 33h6v2H8ZM17 33h6v2h-6ZM26 33h6v2h-6Z"/>',
    cart: '<path class="stroke" d="M6 18h28l-3 15H9ZM13 8l8-4 5 9-9 4Z"/>', safe: '<path d="M8 18h24v17H8Z"/><path class="stroke" d="M13 18v-6a7 7 0 0 1 14 0v6"/><circle class="hole" cx="20" cy="26" r="3"/>',
  };
  const mark = (n) => ICON[n] || "", badge = (n) => `<svg class="ic ic-${n}" viewBox="0 0 40 40" aria-hidden="true">${mark(n)}</svg>`, pic = (n, c = "") => `<img decoding="sync" src="img/${n}.webp" alt="" class="${c}">`;
  const cap = (s) => s.toUpperCase();
  /* A place of the grid: its sides lock into the next one, the middle column has a step on top. l, r: -1 out, 1 in, 0 straight. */
  function cell(l, r, step) { const w = 80, h = 84, L = l * 8, Q = r * 8, t = step ? `L20 0 28-9H52L60 0` : "", b = step ? `L60 ${h} 52 ${h - 9}H28L20 ${h}` : ""; return `<svg class="shape" viewBox="-9 -11 98 106" aria-hidden="true"><path d="M0 0${t}H${w}V28L${w - Q} 37V67L${w} 76V${h}${b}H0V76L${L} 67V37L0 28Z"/></svg>`; }
  const SIDES = [[-1, 1, 0], [-1, 1, 0], [-1, -1, 1], [1, -1, 0], [1, -1, 0]];
  const bar = (list) => `<div class="bar plate">${list.join("")}</div>`, order = (key, word, id, tone = "") => (id ? `<button type="button" data-do="${id}"><kbd class="${tone}">${key}</kbd>${word}</button>` : `<span><kbd class="move" aria-hidden="true">✛</kbd>${word}</span>`);

  /* ---- the suit: tube and ring ---- */
  const LINE = [[160, 452], [142, 492], [124, 540], [108, 600], [97, 660], [91, 715], [89, 768]];
  const along = (t) => { const lens = LINE.slice(1).map((p, i) => Math.hypot(p[0] - LINE[i][0], p[1] - LINE[i][1])); let d = t * lens.reduce((a, b) => a + b, 0); for (let i = 0; i < lens.length; i++) { if (d <= lens[i] || i === lens.length - 1) { const k = d / lens[i]; return LINE[i].map((v, j) => v + (LINE[i + 1][j] - v) * k); } d -= lens[i]; } };
  const piece = (a, b) => "M" + Array.from({ length: 7 }, (_, i) => along(a + (b - a) * i / 6).map((v) => v.toFixed(1)).join(" ")).join("L");
  const arc = (part) => { if (part < .004) return ""; const a = -62 * Math.PI / 180, b = a + Math.min(part, 1) * 300 * Math.PI / 180, r = 47, p = (t) => `${(192 + r * Math.cos(t)).toFixed(1)} ${(580 + r * Math.sin(t)).toFixed(1)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`; };
  function suit() {
    let out = ""; for (let i = 0; i < 4; i++) { const a = i / 4 + .012, b = (i + 1) / 4 - .02, fill = Math.max(0, Math.min(1, (S.warm - i * 25) / 25)); out += `<path class="off" d="${piece(a, b)}"/>`; if (fill > .02) out += `<path class="on" d="${piece(a, a + (b - a) * fill)}"/>`; }
    $("tube").innerHTML = out; $("ringback").setAttribute("d", arc(1)); $("ring").setAttribute("d", arc(S.hold / 100)); $("wearer").classList.toggle("low", g.warm <= 25);
    $("wearer").setAttribute("aria-label", `${FULL_NAME}, from behind. Tube on the back: warmth ${Math.round(g.warm)} percent. Ring on the shoulder: hold ${Math.round(g.hold)} percent.`);
    $("fan").classList.toggle("still", g.held > 0);
  }

  /* ---- sound: own synthesis, off until asked for ---- */
  let audio = null, on = false;
  function beep(kind) {
    if (!on || !audio) return; const t = audio.currentTime, out = audio.createGain(); out.connect(audio.destination);
    const tone = (f, f2, at, long, vol, type = "sine") => { const o = audio.createOscillator(), v = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f2, t + at + long); v.gain.setValueAtTime(0, t + at); v.gain.linearRampToValueAtTime(vol, t + at + .008); v.gain.exponentialRampToValueAtTime(.0008, t + at + long); o.connect(v).connect(out); o.start(t + at); o.stop(t + at + long + .02); };
    const hiss = (f, f2, long, vol) => { const n = audio.createBufferSource(), b = audio.createBuffer(1, audio.sampleRate * long, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = b; const q = audio.createBiquadFilter(); q.type = "bandpass"; q.Q.value = 3; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + long); const v = audio.createGain(); v.gain.value = vol; n.connect(q).connect(v).connect(out); n.start(t); };
    ({ open: () => { hiss(300, 2600, .5, .22); tone(180, 520, 0, .45, .07, "triangle"); }, shut: () => { hiss(2400, 260, .4, .2); tone(420, 140, 0, .35, .06, "triangle"); }, tab: () => { hiss(900, 2200, .2, .14); tone(620, 640, 0, .08, .04, "square"); }, move: () => tone(880, 860, 0, .045, .03, "square"), ok: () => { tone(520, 540, 0, .09, .06, "triangle"); tone(780, 800, .07, .14, .06, "triangle"); }, no: () => tone(190, 150, 0, .2, .07, "sawtooth"), warm: () => { tone(220, 440, 0, .7, .09); tone(330, 660, .1, .7, .05); }, still: () => { tone(1400, 90, 0, .9, .09); hiss(1800, 200, .8, .12); }, fan: () => hiss(120, 700, .8, .25), burn: () => { hiss(200, 900, 1.6, .4); tone(70, 140, 0, 1.6, .14); }, step: () => { tone(90, 60, 0, .1, .12); tone(85, 58, .28, .1, .12); }, call: () => { tone(980, 980, 0, .09, .05); tone(740, 740, .13, .12, .05); } })[kind]();
  }
  $("sound").addEventListener("click", () => { on = !on; if (on) { audio ||= new AudioContext(); audio.resume(); beep("ok"); } else audio?.suspend(); $("sound").setAttribute("aria-pressed", on); });

  /* ---- words and focus ---- */
  function say(s) { $("say").textContent = s; $("say").classList.remove("new"); void $("say").offsetWidth; $("say").classList.add("new"); }
  const aim = (el) => { if (el) el.focus({ preventScroll: false }); };
  const word = (r) => { say(r.say); beep(r.ok ? "ok" : "no"); wake(); return r; };

  /* ---- the room ---- */
  const CALLS = {
    start: ["Odalys? Teodor, shift desk. The boiler at Low Tarn went out at four this morning.", "It lacks three parts: a flame glass, a spark lead and a drive belt. All of them are in the station.", "Your pack is full, so make room first. And look at the light on your back: it is all the warmth you have."],
    end: ["There it is! The needle moves. The whole street will have hot water by six.", null, "Sit down by it for a while. I will put the kettle on up here."],
  };
  const lineOf = (c) => (c.list[c.i] ?? `${g.walks} walks, ${g.used} ${g.used === 1 ? "warmer" : "warmers"} used, ${g.chits} chits left in your pocket. ${g.used <= 1 ? "Nobody has done it with less." : "Not bad for a night like this."}`);
  function room() {
    const n = R.next(g), call = S.call; stage.dataset.room = g.at; const src = `img/${g.lit ? "boiler-lit" : ART[g.at]}.webp`; if ($("room").getAttribute("src") !== src) $("room").src = src; $("fan").hidden = g.at !== 2; stage.classList.toggle("lit", g.lit);
    $("link").hidden = !call; $("card").classList.toggle("calling", !!call);
    $("card-name").textContent = call ? "Shift desk" : n.name; $("card-icon").innerHTML = badge(call ? "call" : n.id === "walk" ? "door" : n.kind ? K[n.kind].icon : n.cold || n.id === "light" || g.lit ? "heat" : "door");
    const show = !call && n.kind ? n.kind : null; $("model").innerHTML = show && n.id !== "supply" ? pic(show) : show ? pic(show, "small") : ""; $("carried").innerHTML = !call && g.at === 3 && !g.lit ? R.PARTS.map((k) => `<span class="${g.fitted.includes(k) ? "has" : ""}">${pic(k)}<i class="vh">${K[k].name}: ${g.fitted.includes(k) ? "fitted" : "missing"}</i></span>`).join("") : "";
    $("carried").hidden = !$("carried").innerHTML; $("full").hidden = !!call || !(n.full || n.cold); $("full").textContent = n.cold ? "Too cold" : "Pack full"; act.querySelector("span").textContent = call ? (call.i < call.list.length - 1 ? "Go on" : "Hang up") : n.label;
    for (const [id, d] of [["left", -1], ["right", 1]]) { const to = g.at + d, b = $(id), can = to >= 0 && to < 4 && !g.lit && !call; if (!can && document.activeElement === b) aim(act); b.hidden = !can; b.querySelector("span").textContent = can ? R.ROOMS[to] : ""; }
    const last = !call || call.i === call.list.length - 1; if (last && document.activeElement === $("skip")) aim(act); $("skip").hidden = last; $("pack").hidden = $("map").hidden = !!call; $("goal").textContent = call ? "" : `${R.ROOMS[g.at]} · Task: ${R.task(g)}`; suit(); wake();
  }
  function ring(kind) { S.call = { list: CALLS[kind], i: 0, kind }; $("link").classList.remove("on"); void $("link").offsetWidth; $("link").classList.add("on"); beep("call"); speak(); room(); }
  function speak() { const s = lineOf(S.call); say(s); forget("face"); if (!calm.matches) for (let i = 0; i < Math.min(26, s.length / 4); i++) later(i * 130, () => { $("face").src = `img/caller${[0, 1, 2, 1][i % 4]}.webp`; }, "face"); later(3500, () => { $("face").src = "img/caller0.webp"; }, "face"); }
  function flag(state) { const f = $("flag"); f.innerHTML = `TASK<br>${state}`; f.hidden = false; f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); forget("flag"); later(3200, () => { f.hidden = true; }, "flag"); }

  function go(to) { const r = R.walk(g, to); word(r); if (r.ok) { beep("step"); stage.classList.remove("walk"); void stage.offsetWidth; stage.classList.add("walk"); } room(); }
  function main() {
    if (S.call) { const c = S.call; if (++c.i < c.list.length) { beep("move"); speak(); return room(); } S.call = null; forget("face"); beep("shut"); if (c.kind === "start") { flag("NEW"); say("The flame glass is on the shelf."); } else say("Low Tarn is warm."); return room(); }
    const n = R.next(g), before = R.task(g);
    if (n.id === "open") return open("inventory"); if (n.id === "supply") return openShop(); if (n.id === "walk") return go(n.to);
    if (n.id === "again") { g = R.fresh(); view = P.start(); Object.assign(S, { warm: g.warm, hold: g.hold, sel: 0, tab: "map", row: 0, shift: 0, shopRow: 0, shopTab: "shop" }); $("flag").hidden = true; return ring("start"); }
    word(n.id === "take" ? R.take(g) : n.id === "still" ? R.still(g) : n.id === "charge" ? R.charge(g) : n.id === "stamp" ? R.stamp(g) : n.id === "fit" ? R.fit(g, n.kind) : R.light(g)); if (n.id === "still") beep("still");
    if (g.lit) { beep("burn"); flag("DONE"); later(1500, () => { if (g.lit && S.mode === "room") ring("end"); }, "end"); } else if (R.task(g) !== before) flag("DONE"); room();
  }

  /* ---- the display: hexagon, header, sweep, content ---- */
  const inside = (yes) => { for (const e of [$("card"), $("foot"), $("link")]) e.inert = yes; };
  function sweep(c) { const s = $("sweep"); s.className = "sweep"; void s.offsetWidth; s.className = `sweep on ${c}`; }
  function hexagon() {
    const word = { W: "M0 0V46H76V0M38 46V14", I: "M0 0V46", C: "M70 0H0V46H70", K: "M0 0V46M68 0V12L56 23H0M56 23 68 34V46" }; let x = 236;
    $("hex").innerHTML = `<defs><pattern id="beam" width="920" height="22" patternUnits="userSpaceOnUse"><path fill="url(#ray)" d="M300 5H620V12H300Z"/></pattern><linearGradient id="ray" gradientUnits="userSpaceOnUse" x1="300" x2="620"><stop stop-color="#aaf5f0" stop-opacity="0"/><stop offset=".45" stop-color="#aaf5f0" stop-opacity=".55"/><stop offset="1" stop-color="#aaf5f0" stop-opacity="0"/></linearGradient></defs><rect class="beam" x="300" y="180" width="320" height="430"/><path class="edge" d="M4 354 226 4H694L916 354 694 704H226Z"/><g class="name">${[..."WICK"].map((c) => { const p = `<path transform="translate(${x} 60)" d="${word[c]}"/>`; x += c === "W" ? 146 : c === "I" ? 72 : 142; return p; }).join("")}</g><rect class="load" x="262" y="126" width="396" height="34" rx="16"/>`;
  }
  function open(tab) {
    if (S.mode !== "room" || S.call) return; S.mode = "panel"; S.tab = tab; S.menu = S.reading = null; stage.classList.add("near"); inside(true); beep("open"); panel.hidden = false; panel.className = "panel wait"; content(); first();
    if (calm.matches) return ready(); S.busy = true; hexagon(); $("hex").removeAttribute("class"); $("hex").setAttribute("class", "hex on"); $("hex").removeAttribute("hidden"); sweep("wide");
    later(1000, () => { $("hex").setAttribute("hidden", ""); panel.className = "panel head"; }, "panel"); later(1200, () => { panel.className = "panel build"; sweep("mid"); }, "panel"); later(1600, ready, "panel");
  }
  function ready() { forget("panel"); S.busy = false; $("hex").setAttribute("hidden", ""); panel.className = "panel"; }
  function tab(to) {
    finish(); if (to === S.tab) return; S.tab = to; S.menu = S.reading = null; beep("tab"); content(); first(); if (calm.matches) return; S.busy = true; panel.className = "panel wait";
    later(200, () => { panel.className = "panel head"; }, "panel"); later(300, () => { panel.className = "panel build"; sweep("mid"); }, "panel"); later(700, ready, "panel");
  }
  const turn = (d) => tab(TABS[(TABS.indexOf(S.tab) + d + 4) % 4]);
  function shut() { ready(); S.mode = "room"; S.menu = S.reading = null; panel.hidden = true; panel.innerHTML = ""; stage.classList.remove("near"); inside(false); beep("shut"); if (!calm.matches) { hexagon(); $("hex").removeAttribute("hidden"); $("hex").setAttribute("class", "hex off"); sweep("off"); later(600, () => { if (S.mode === "room") $("hex").setAttribute("hidden", ""); }, "panel"); } room(); aim(act); }

  function content() {
    const i = TABS.indexOf(S.tab); const head = `<div class="top"><div class="icons">${TABS.map((t, n) => `<button type="button" tabindex="-1" data-tab="${t}" aria-label="${NAME[t]}" aria-pressed="${n === i}">${badge("tab" + n)}</button>`).join("")}</div><button type="button" class="side" data-do="prev" aria-label="Previous screen">Q</button><h2>${NAME[S.tab]}</h2><button type="button" class="side r" data-do="next" aria-label="Next screen">E</button></div>`;
    panel.innerHTML = head + `<div class="screen s-${S.tab}">${({ inventory, map, tasks, records })[S.tab]()}</div>`;
  }
  /* Draws the display again and gives the focus back to the same place. */
  function again() { const a = panel.contains(document.activeElement) ? document.activeElement : null, key = a && ["data-i", "data-do", "data-tab", "data-row", "data-use"].map((k) => a.hasAttribute(k) && `[${k}="${a.getAttribute(k)}"]`).find(Boolean); content(); if (a) aim((key && panel.querySelector(key)) || firstOf()); }
  const firstOf = () => panel.querySelector(S.menu !== null ? "[data-use]" : S.tab === "inventory" ? `[data-i="${S.sel}"]` : S.tab === "map" ? "#view" : S.tab === "records" && S.reading === null ? `[data-row="${S.row}"]` : '[data-do="exit"]') || panel.querySelector('[data-do="exit"]');
  const first = () => aim(firstOf());

  function inventory() {
    const k = g.pack[S.sel], it = K[k], cells = Array.from({ length: 25 }, (_, i) => {
      const x = i % 5, y = Math.floor(i / 5), kind = g.pack[i], free = i < g.slots, style = `--x:${x};--y:${y}`; if (!free) return `<div class="cell out" style="${style}">${cell(...SIDES[x])}</div>`;
      return `<button type="button" class="cell ${kind ? "has" : ""} ${i === S.sel ? "sel" : ""}" style="${style}" data-i="${i}" tabindex="${i === S.sel ? 0 : -1}" aria-label="${kind ? K[kind].name + (K[kind].count ? ", 25" : "") : "Empty"}, place ${i + 1} of ${g.slots}">${cell(...SIDES[x])}${kind ? pic(kind, kind) : ""}${kind && K[kind].count ? `<b>${K[kind].count}</b>` : ""}</button>`;
    }).join("");
    const hexes = [[62, 0], [-9, 92], [133, 92], [62, 183]].map(([x, y], i) => `<div class="tool" style="--x:${x};--y:${y}">${svg(129, 112, '<path d="M32 1H97L128 56 97 111H32L1 56Z"/>')}${i ? "" : pic("spanner")}</div>`).join("");
    const kept = [["glass", "Flame glass"], ["lead", "Spark lead"], ["belt", "Drive belt"]].map(([p, n], i) => `<div class="key" style="--x:${i};--y:0">${cell(-1, 1, 0)}${g.got.includes(p) ? pic(p) + `<i class="vh">${n}: ${g.fitted.includes(p) ? "fitted" : "found"}</i>` : `<i class="vh">${n}: missing</i>`}</div>`).join("") + [0, 1, 2].map((i) => `<div class="key" style="--x:${i};--y:1">${cell(-1, 1, 0)}</div>`).join("");
    const menu = S.menu === null ? "" : `<div class="menu" style="--x:${S.sel % 5};--y:${Math.floor(S.sel / 5)}" role="group" aria-label="${it.name}">${["Use", "Drop"].map((w, i) => `<button type="button" data-use="${i}" class="${S.menu === i ? "sel" : ""}"><kbd class="go">↵</kbd>${w}</button>`).join("")}</div>`;
    return `<i class="wire w1"></i><i class="wire w2"></i><i class="wire w3"></i>
      <section class="tools"><h3 class="plate">TOOLS</h3><div class="hexes">${hexes}<svg class="cross" viewBox="0 0 50 50" aria-hidden="true"><path d="M25 0 34 13H16ZM25 50 34 37H16ZM0 25 13 16V34ZM50 25 37 16V34Z"/></svg></div></section><section class="keys"><h3 class="plate">PARTS</h3><div>${kept}</div></section>
      <section class="grid" aria-label="Pack, ${R.items(g).length} of ${g.slots} places taken">${cells}${menu}</section>
      <section class="column"><h3 class="plate">SUIT</h3><div class="well a"><p>${g.slots > 10 ? "SECOND" : "FIRST"} LINING</p><dl><dt>WARMTH</dt><dd>${Math.round(g.warm)}%</dd><dt>HOLD</dt><dd>${Math.round(g.hold)}%</dd></dl></div><h3 class="plate">SEALS</h3><div class="well b"><p>${g.seals}</p>${pic("seal")}</div><h3 class="plate">CHITS</h3><div class="well c"><p>${g.chits}</p>${pic("chit")}</div></section>
      <section class="about" aria-live="polite"><h3 class="plate">${it ? badge(it.icon) + cap(it.name) : "EMPTY PLACE"}</h3><p>${it ? it.text : `${g.slots - R.items(g).length} of ${g.slots} places are free.`}</p></section>
      ${bar([order("", "Navigate"), order("↵", "Select", "select", "go"), order("Esc", "Exit", "exit", "stop")])}<p class="toast" id="toast">${S.toast || ""}</p>`;
  }
  const LEGEND = [["hatch", "HATCH"], ["bench", "BENCH"], ["supply", "SUPPLY"], ["burn", "BOILER"], ["hold", "HOLD"]];
  const target = () => { const n = R.next(g); if (g.lit) return 3; const k = R.PARTS.find((p) => !g.fitted.includes(p) && !g.pack.includes(p)); return n.id === "walk" || n.cold ? (k ? (g.safe.includes(k) ? 1 : { glass: 0, lead: 1, belt: 2 }[k]) : 3) : g.at; };
  const drawn = () => P.plan(view, g.at, target(), S.paths, mark);
  function map() {
    return `<h3 class="plate title">${R.ROOMS[g.at]}</h3><ul class="legend">${LEGEND.map(([n, w]) => `<li>${badge(n)}${w}</li>`).join("")}</ul>
      <div id="view" tabindex="0" role="group" aria-label="Plan of Low Tarn. You are in the ${R.ROOMS[g.at]}; the task is in the ${R.ROOMS[target()]}. The arrow keys turn it."><svg viewBox="0 0 834 430" aria-hidden="true">${drawn()}</svg></div>
      <p class="aimed"><i aria-hidden="true"></i>${R.task(g)} – ${R.ROOMS[target()]}</p>
      ${bar([order("", "Turn"), order("+", "Zoom In", "in", "warm"), order("-", "Zoom Out", "out", "cool"), order("↵", "Paths", "paths", "go"), order("Esc", "Exit", "exit", "stop")])}`;
  }
  const remap = () => { const v = $("view"); if (v) v.firstElementChild.innerHTML = drawn(); };
  function tasks() {
    const now = R.task(g); return `<i class="wire w1"></i><div class="two"><section><h3>TASKS</h3><ul>${R.tasks(g).map(([t, done]) => `<li class="${done ? "done" : t === now ? "now" : ""}">${t}<i class="vh">${done ? ", done" : t === now ? ", now" : ""}</i></li>`).join("")}</ul></section><section><h3>OWN NOTES</h3><ul class="notes">${g.journal.slice(-7).map((t) => `<li>${t}</li>`).join("")}</ul></section></div>${bar([order("", "Navigate"), order("Esc", "Exit", "exit", "stop")])}`;
  }
  const RECORDS = () => [[
    ["Word from the shift desk", "SHIFT DESK, 04:10\nTo: O. Brandt, pipe fitter\nThe boiler at Low Tarn is out. Outside it is minus sixty and falling.\n- Find the three parts.\n- Fit them, light it, call me.\n- The kettle is on. T. Achebe"],
    ["How the boiler is fitted", "BOILER, LOW TARN\nThree parts come out for cleaning:\n- the flame glass, kept in the Lock Room;\n- the spark lead, sold at the supply window;\n- the drive belt, behind the duct fan.\nFit all three in any order. Then light it."],
    ["The fan in the duct", "FAN PASSAGE, NOTICE\nThe fan has no switch. It never had one.\n- Hold it still with the ring on your shoulder: it takes half a ring.\n- You have twenty-five seconds.\n- The charger on the wall is free. Use it."],
    ["Prices at the window", "SUPPLY WINDOW\nThe window sells and buys.\n- Solder bars: we pay 80.\n- Warmers: we pay two thirds.\n- Spark lead: 320, as it was last year.\nThings in the safe are safe."],
    ["Who has the big spanner", "NOTE ON THE DOOR\nWho has the big spanner?\n- Me, still. Sorry. O.B.\n- Keep it, then. But oil it.\n- Oiled."],
    ["Warmers, a reminder", "CARE OF THE SUIT\nThe light on your back is your warmth.\n- It burns from the lower end up.\n- One flask is one length of it.\n- Open the pack, choose a flask, use it.\nDo not wait for the last length."],
  ], [
    ["Yesterday: all quiet", "SHIFT DESK, YESTERDAY\nWater: warm. Ice: thick.\nThe duct fan makes a new noise. Or an old noise, louder."],
    ["Yesterday: a sound below", "OWN VOICE\nSomething knocked under the lake at noon.\n- It was the feed pipe.\n- It is always the feed pipe."],
  ], g.lit ? [["Low Tarn is warm", `SHIFT DESK, 06:00\nBoiler lit by O. Brandt.\n- Walks: ${g.walks}.\n- Warmers used: ${g.used}.\n- Chits left: ${g.chits}.\nHot water on every tap of the street.`]] : []];
  const ROW = svg(800, 68, '<path class="a" d="M1 1H556L614 45H676L706 67H24L1 49Z"/><path class="b" d="M562 1H742L752 9M562 1 620 44H682L712 67H765V56"/>');
  function records() {
    const list = RECORDS()[S.shift]; if (S.reading !== null) return reader(list[S.reading]);
    return `<i class="wire w1"></i><div class="shifts" role="group" aria-label="Shifts">${[0, 1, 2].map((i) => `<button type="button" data-shift="${i}" tabindex="-1" aria-pressed="${i === S.shift}">${svg(250, 50, '<path d="M1 12 11 1H238L249 14V37H242L230 49H170L163 37H18V32H8V37H1Z"/>')}<span>SHIFT 0${i + 1}</span></button>`).join("")}</div>
      <div class="rows">${list.length ? list.map(([t], i) => `<button type="button" data-row="${i}" tabindex="${i === S.row ? 0 : -1}" class="${i === S.row ? "sel" : ""}">${ROW}<span>${cap(t)}</span><i class="sheet" aria-hidden="true"></i></button>`).join("") : '<p class="none">Nothing yet. This shift is not over.</p>'}</div>${bar([order("", "Navigate"), order("↵", "Select", "select", "go"), order("Esc", "Exit", "exit", "stop")])}`;
  }
  const DRAWING = { boiler: '<path d="M40 200V120Q40 60 90 60T140 120V200ZM90 60V20M60 200V230M120 200V230M40 150H140"/><circle cx="90" cy="140" r="24"/><path class="d" d="M110 128 150 100H168M90 40 150 40H168"/><path class="w" d="M172 96H200M172 104H192M172 36H200M172 44H188"/>', fan: '<circle cx="90" cy="130" r="66"/><circle cx="90" cy="130" r="12"/><path d="M90 118Q70 90 84 66M101 124Q130 106 150 116M100 138Q126 156 122 186M88 142Q90 176 62 188M79 134Q50 146 30 128M82 121Q56 104 60 78"/><path class="d" d="M140 86 156 50H168"/><path class="w" d="M172 46H200M172 54H190"/>' };
  function reader([t, text]) {
    const shown = text.slice(0, S.typed ?? text.length); return `<i class="wire w1"></i><article class="reader" aria-label="${t}"><h3>${cap(t)}</h3><div class="text"><span class="vh">${text}</span><p aria-hidden="true">${shown.replace(/\n/g, "<br>")}</p></div><div class="plates" aria-hidden="true"><svg viewBox="0 0 210 240">${DRAWING.boiler}</svg><svg viewBox="0 0 210 240">${DRAWING.fan}</svg></div></article>${bar([order("", "Navigate"), order("Esc", "Exit", "exit", "stop")])}`;
  }
  function type() { const text = RECORDS()[S.shift][S.reading][1]; forget("type"); if (calm.matches) { S.typed = text.length; return; } S.typed = 0; const go = () => { if (S.reading === null) return; S.typed = Math.min(text.length, S.typed + 3); const p = panel.querySelector(".text p"); if (p) p.innerHTML = text.slice(0, S.typed).replace(/\n/g, "<br>"); if (S.typed < text.length) later(100, go, "type"); }; later(100, go, "type"); }

  /* ---- what the display does ---- */
  function toast(r) { S.toast = r.say; beep(r.ok ? "ok" : "no"); forget("toast"); later(3600, () => { S.toast = ""; const t = $("toast"); if (t) t.textContent = ""; }, "toast"); }
  function choose(i) { S.sel = i; S.menu = null; again(); first(); }
  function doUse(which) {
    const kind = g.pack[S.sel], r = which ? R.drop(g, S.sel) : R.use(g, S.sel), before = R.full(g); S.menu = null; toast(r); say(r.say); if (r.ok && K[kind].warm && !which) beep("warm"); again(); first(); if (r.ok) { room(); panel.querySelector(`[data-i="${S.sel}"]`)?.classList.add("flash"); if (!before && g.at === 0 && !g.got.includes("glass")) say("There is room now. Close the display and pick it up."); }
  }
  function select() { if (S.tab === "inventory") { if (S.menu !== null) return doUse(S.menu); if (!g.pack[S.sel]) { toast({ ok: false, say: "This place is empty." }); return again(); } S.menu = 0; beep("move"); again(); return first(); } if (S.tab === "map") { S.paths = !S.paths; beep("move"); return remap(); } if (S.tab === "records" && S.reading === null && RECORDS()[S.shift].length) { S.reading = S.row; beep("tab"); type(); again(); sweep("mid"); return first(); } }
  function back() { finish(); if (S.menu !== null) { S.menu = null; beep("move"); again(); return first(); } if (S.reading !== null) { S.reading = null; forget("type"); beep("move"); again(); return first(); } shut(); }
  function spin(dx, dy) { view.yaw = ((view.yaw + dx + 540) % 360) - 180; view.tilt = Math.max(18, Math.min(86, view.tilt + dy)); remap(); }
  function zoom(k) { view.zoom = Math.max(.6, Math.min(2.6, view.zoom * k)); beep("move"); remap(); }
  function arrows(dx, dy) {
    if (S.tab === "inventory") { if (S.menu !== null) { if (dy) { S.menu = dy > 0 ? 1 : 0; beep("move"); again(); aim(panel.querySelector(`[data-use="${S.menu}"]`)); } return; } const x = S.sel % 5 + dx, y = Math.floor(S.sel / 5) + dy; if (x >= 0 && x < 5 && y >= 0 && y * 5 + x < g.slots) { beep("move"); choose(y * 5 + x); } return; }
    if (S.tab === "map") return spin(dx * 8, dy * 6);
    if (S.tab === "records" && S.reading === null) { if (dx) return shift(S.shift + dx); const n = RECORDS()[S.shift].length; S.row = Math.max(0, Math.min(n - 1, S.row + dy)); beep("move"); again(); return first(); }
    if (S.tab === "tasks") return;
  }
  function shift(i) { if (i < 0 || i > 2 || i === S.shift) return; S.shift = i; S.row = 0; beep("move"); content(); first(); }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; finish(); const d = b.dataset; if (d.tab) return tab(d.tab); if (d.i) { const i = +d.i; if (i === S.sel && S.menu === null) return select(); return choose(i); } if (d.use) return doUse(+d.use); if (d.shift) return shift(+d.shift);
    if (d.row) { S.row = +d.row; return select(); } ({ prev: () => turn(-1), next: () => turn(1), select, exit: back, in: () => zoom(1.25), out: () => zoom(.8), paths: select })[d.do]?.();
  });
  let drag = null;
  panel.addEventListener("pointerdown", (e) => { const v = e.target.closest("#view"); if (!v) return; finish(); drag = [e.clientX, e.clientY]; v.setPointerCapture(e.pointerId); });
  panel.addEventListener("pointermove", (e) => { if (!drag) return; spin((e.clientX - drag[0]) * -.4, (e.clientY - drag[1]) * .3); drag = [e.clientX, e.clientY]; });
  for (const n of ["pointerup", "pointercancel"]) panel.addEventListener(n, () => { drag = null; });
  panel.addEventListener("wheel", (e) => { if (e.target.closest("#view")) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : .9); } }, { passive: false });

  /* ---- the supply window ---- */
  const LISTS = { shop: () => R.SHOP.map((k) => ({ k, n: 1, o: R.offer(g, k) })), pack: () => R.stacks(R.items(g)).map((s) => ({ ...s, o: { price: K[s.k].sell || 0, can: true } })), safe: () => R.stacks(g.safe).map((s) => ({ ...s, o: { price: K[s.k].sell || 0, can: !R.full(g) } })) };
  const OUTER = svg(915, 583, '<path d="M2 26 28 2H890L913 26V560L892 581H790L782 592H130L122 583H24L2 556Z"/>'), CROWN = svg(800, 90, '<path d="M2 26H70L94 2H208V9H590V2H706L730 26H798V56L774 88H668L660 81H140L132 88H26L2 60Z"/><circle cx="42" cy="50" r="7"/><circle cx="756" cy="50" r="7"/>'), FLOOR = svg(918, 72, '<path d="M2 2 24 22H122L132 36H784L794 22H894L916 2V44L892 66H26L2 40Z"/>');
  const ROWS = svg(664, 32, '<path d="M1 31V8L12 1H663V18L640 31Z"/>');
  function drawShop() {
    const list = LISTS[S.shopTab](); S.shopRow = Math.max(0, Math.min(list.length - 1, S.shopRow)); const it = list[S.shopRow], k = it?.k, ask = S.ask;
    const about = !it ? (S.shopTab === "safe" ? "The safe is empty. Put things in it from the pack." : "The pack is empty.") : S.shopTab === "shop" && !it.o.can ? it.o.why : K[k].text;
    shop.innerHTML = `${OUTER}<header>${CROWN}<h2>SUPPLY</h2></header>
      <div class="shown">${k ? pic(k) : ""}</div><p class="desc" aria-live="polite"><span>${S.toast || about}</span></p><dl class="purse"><dt>CHITS</dt><dd>${g.chits}</dd><dt>SEALS</dt><dd>${g.seals}</dd></dl>
      <div class="tabs" role="group" aria-label="Lists">${[["shop", "SHOP", "cart"], ["pack", "PACK", "tab0"], ["safe", "SAFE", "safe"]].map(([t, w, i]) => `<button type="button" tabindex="-1" data-list="${t}" aria-pressed="${t === S.shopTab}">${badge(i)}${w}</button>`).join("")}</div>
      <div class="table"><p class="heads" aria-hidden="true"><span>ITEM</span><span>QTY</span><span>CHITS</span></p>${list.map(({ k: q, n, o }, i) => `<button type="button" class="line ${i === S.shopRow ? "sel" : ""} ${o.can ? "" : "dim"}" data-line="${i}" tabindex="${i === S.shopRow ? 0 : -1}" aria-label="${K[q].name}${n > 1 ? `, ${n}` : ""}, ${o.price} chits${o.can ? "" : ". " + (o.why || "The pack is full.")}">${badge(K[q].icon)}<span class="name">${ROWS}<span>${cap(K[q].name)}${S.shopTab === "shop" && K[q].part && o.price ? '<i class="need"></i>' : ""}</span><span>${S.shopTab === "shop" && !K[q].count ? "" : (K[q].count || 1) * n}</span><span>${o.price || "–"}</span></span></button>`).join("") || '<p class="none">Nothing here.</p>'}</div>
      <p class="legend"><i class="need"></i>NEEDED FOR THE BOILER</p><footer>${FLOOR}${order("", "Navigate")}${order("↵", "Select", "pick", "go")}${order("Esc", "Exit", "leave", "stop")}</footer>
      ${ask ? `<div class="ask" role="dialog" aria-label="${ask.title} ${K[ask.k].name}"><p>${ask.title}</p>${ask.list.map(([w], i) => `<button type="button" data-answer="${i}"><kbd class="${i === ask.list.length - 1 ? "stop" : "go"}">${i === ask.list.length - 1 ? "N" : i ? i + 1 : "Y"}</kbd>${w}</button>`).join("")}</div>` : ""}`;
    for (const e of shop.querySelectorAll(".tabs, .table, footer")) e.inert = !!ask;
  }
  const inShop = () => aim(shop.querySelector(S.ask ? "[data-answer]" : `[data-line="${S.shopRow}"]`) || shop.querySelector('[data-do="leave"]'));
  function openShop() { if (S.mode !== "room" || S.call || g.at !== 1) return; S.mode = "shop"; S.shopTab = "shop"; S.shopRow = 0; S.ask = null; S.toast = ""; stage.classList.add("counter"); inside(true); shop.hidden = false; shop.className = "shop"; drawShop(); inShop(); beep("open"); if (calm.matches) return; S.busy = true; shop.className = "shop light"; later(500, () => { shop.className = "shop empty"; }, "panel"); later(1500, () => { S.busy = false; shop.className = "shop"; }, "panel"); }
  function leaveShop() { forget("panel"); S.busy = false; S.mode = "room"; S.toast = ""; shop.hidden = true; shop.innerHTML = ""; stage.classList.remove("counter"); inside(false); beep("shut"); room(); aim(act); }
  function list(t) { S.shopTab = t; S.shopRow = 0; S.ask = null; S.toast = ""; beep("tab"); drawShop(); inShop(); }
  function pick() {
    const it = LISTS[S.shopTab]()[S.shopRow]; if (!it) return; const k = it.k; S.toast = "";
    if (S.shopTab === "shop") { if (!it.o.can) { S.toast = it.o.why; beep("no"); drawShop(); return inShop(); } S.ask = { k, title: "Buy?", list: [["Yes", () => R.buy(g, k)], ["No"]] }; }
    else if (S.shopTab === "pack") S.ask = { k, title: K[k].sell ? `Sell for ${K[k].sell}?` : "Put away?", list: [...(K[k].sell ? [["Yes", () => R.sell(g, k)]] : []), ["In the safe", () => R.stow(g, k)], ["No"]] };
    else S.ask = { k, title: "Take it?", list: [["Yes", () => R.unpack(g, k)], ["No"]] };
    beep("move"); drawShop(); inShop();
  }
  function answer(i) { const a = S.ask.list[i], before = R.task(g); S.ask = null; const r = a[1]?.(); if (r) { S.toast = r.say; beep(r.ok ? "ok" : "no"); if (r.ok && R.task(g) !== before) { flag("DONE"); } room(); } else beep("move"); drawShop(); inShop(); }
  shop.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; finish(); const d = b.dataset; if (d.answer) return answer(+d.answer); if (d.list) return list(d.list); if (d.line) { const i = +d.line; if (i !== S.shopRow) { S.shopRow = i; S.toast = ""; beep("move"); drawShop(); return inShop(); } return pick(); } if (d.do === "pick") pick(); if (d.do === "leave") leaveShop(); });
  function shopKey(key) {
    const list3 = ["shop", "pack", "safe"], i = list3.indexOf(S.shopTab);
    if (S.ask) { const bs = [...shop.querySelectorAll("[data-answer]")], at = bs.indexOf(document.activeElement); if (key === "ArrowDown" || key === "ArrowRight") aim(bs[(at + 1) % bs.length]); else if (key === "ArrowUp" || key === "ArrowLeft") aim(bs[(at + bs.length - 1) % bs.length]); else if (key === "y") answer(0); else if (key === "n" || key === "Escape") answer(bs.length - 1); else return false; return true; }
    if (key === "Escape") leaveShop(); else if (key === "ArrowDown" || key === "ArrowUp") { S.shopRow += key === "ArrowDown" ? 1 : -1; S.toast = ""; beep("move"); drawShop(); inShop(); } else if (key === "ArrowRight" || key === "e") list(list3[(i + 1) % 3]); else if (key === "ArrowLeft" || key === "q") list(list3[(i + 2) % 3]); else return false; return true;
  }

  /* ---- keys ---- */
  act.addEventListener("click", main); const hang = () => { S.call.i = 9; main(); aim(act); }; $("skip").addEventListener("click", hang); $("left").addEventListener("click", () => go(g.at - 1)); $("right").addEventListener("click", () => go(g.at + 1)); $("pack").addEventListener("click", () => open("inventory")); $("map").addEventListener("click", () => open("map"));
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.activeElement?.closest(".site-bar")) return; const key = e.key.length === 1 ? e.key.toLowerCase() : e.key, D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key]; if (key === "Tab" || key === "Shift") return; const lost = document.activeElement === document.body, press = key === "Enter" || key === " "; if (S.busy) finish(); let done = true;
    if (S.mode === "shop") done = shopKey(key) || (press && lost && (inShop(), true));
    else if (S.mode === "panel") { if (D) arrows(...D); else if (key === "Escape") back(); else if (key === "i" || (key === "m" && S.tab === "map")) shut(); else if (key === "m") tab("map"); else if (key === "q" || key === "PageUp") turn(-1); else if (key === "e" || key === "PageDown") turn(1); else if (S.tab === "map" && (key === "+" || key === "=")) zoom(1.25); else if (S.tab === "map" && key === "-") zoom(.8); else if (press && (lost || document.activeElement.id === "view")) select(); else done = false; }
    else if (S.call) { if (press && lost) main(); else if (key === "Escape") hang(); else done = false; }
    else if (D && D[0]) { if (!g.lit) go(g.at + D[0]); } else if (key === "i") open("inventory"); else if (key === "m") open("map"); else if (press && lost) main(); else done = false;
    if (done) e.preventDefault();
  });

  /* Hooks for the test, the captures and the thumbnail. */
  window.WICK = { get g() { return g; }, S, get view() { return view; }, open, tab, shut, openShop, room, draw: () => { S.warm = g.warm; S.hold = g.hold; suit(); if (S.mode === "panel") again(); if (S.mode === "shop") drawShop(); room(); }, hold: () => { held = true; clearTimeout(timer); }, step: (s) => advance(s * 1000), finish, busy: () => !!moving(), skip: () => { S.call = null; forget("face"); $("flag").hidden = true; say("The flame glass is on the shelf."); room(); }, ring, flag, list, pick, type: (i) => { S.reading = i; type(); again(); } };
  ring("start"); aim(act); suit();
})();
