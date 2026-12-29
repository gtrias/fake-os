"use strict";
/* Puts the rules on the page: the deck and the tracker, the green desks, the breaker board, the opening, the input and the sound. */
(() => {
  const W = RustleWorld, D = RustleDesks, $ = (id) => document.getElementById(id), stage = $("stage");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { world: W.create(), view: "tape", tape: 0, desk: null, boot: 0, blank: 0, zoom: 0, board: { place: 0, item: 0, t: 0, off: 0 }, up: 0, noteFor: 0, dark: 0, voice: 0, look: 0, tick: 0, told: 0, said: "", frozen: false };
  const held = { go: 0, side: 0, turn: 0, run: false }, down = new Set();
  const deck = RustleDeck.make($("deck"), W), tape = RustleTape.make($("tape-canvas"));
  let drawTracker = RustleTracker.make($("tracker"), .62), first = true;

  /* ---- sound: all of it is made here, and it is off until the visitor asks ---- */
  const sound = (() => {
    let ctx, out, hum;
    function start() {
      ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
      hum = ctx.createGain(); hum.gain.value = .05; hum.connect(out); for (const f of [43, 64.6, 86.3]) { const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = f; o.connect(hum); o.start(); }
    }
    function tone(f, length, volume, type = "sine", to = f, wait = 0) {
      if (!ctx || ctx.state !== "running") return; const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + length); o.connect(g).connect(out); o.start(t); o.stop(t + length + .02);
    }
    return { toggle(on) { if (on && !ctx) start(); if (ctx) on ? ctx.resume() : ctx.suspend(); }, tone,
      key: () => tone(240, .04, .1, "square"), open: () => { tone(330, .07, .1, "triangle"); tone(495, .1, .1, "triangle", 495, .07); }, no: () => tone(120, .22, .16, "sawtooth", 90), step: () => tone(75, .09, .3, "sine", 40),
      read: (near) => { tone(520 - near * 420, .05, .16, "triangle", 380 - near * 300); tone(1500, .012, .05, "square"); }, voice: () => tone(110 + Math.random() * 60, .09, .12, "sawtooth", 100 + Math.random() * 60), bell: () => { for (let i = 0; i < 4; i++) tone(620, .5, .1, "sine", 610, i * .45); }, lost: () => tone(160, 1.4, .4, "sawtooth", 28), lift: () => tone(50, 3, .4, "triangle", 70) };
  })();

  const sentence = (t) => `${t[0]}${t.slice(1).toLowerCase()}.`;
  const live = (text) => { $("live").textContent = text; };
  function note(text, seconds = 5) { $("note").textContent = text; s.noteFor = seconds; if (text) live(text); }

  /* ---- which screen is in front ---- */
  function show(view) {
    s.view = view; stage.dataset.view = view;
    for (const [id, name] of [["deck-view", "deck"], ["desk", "desk"], ["board", "board"], ["tape", "tape"]]) $(id).hidden = name !== view && !(name === "deck" && view !== "tape");
    $("deck-view").inert = view !== "deck"; $("hands").inert = view !== "deck"; down.clear(); hands();
  }
  function sit(c) {
    sound.open(); note("", 0);
    if (c === "R") { s.board = { place: s.board.place, item: 0, t: still.matches ? 9 : 0, off: 0 }; show("board"); $("board-note").textContent = ""; drawBoard(); focusHere(); return; }
    s.desk = D.open(c); s.boot = still.matches ? 9 : 0; show("desk"); $("subtitle").textContent = ""; drawDesk(); phase();
  }
  function stand() { W.stand(s.world); show("deck"); s.desk = null; $("counter").textContent = ""; sound.key(); note(sentence(W.goal(s.world).text), 5); }

  /* ---- the green desk ---- */
  /* Boot: mark and bar 2.25 s, blocks 0.25 s, then the menu: measured in the dossier (S2, steps 3 to 5). */
  function phase() {
    const p = s.boot < 2.25 ? "boot" : s.boot < 2.5 ? "blocks" : "menu", g = $("glass");
    if (p === "boot") $("load").style.width = `${Math.min(100, s.boot / 2.1 * 100)}%`;
    if (g.dataset.phase !== p) { g.dataset.phase = p; if (p === "menu") { focusHere(); live($("desk-name").textContent + ". " + $("text").textContent); } }
  }
  function button(parent, label, press, current, extra = "") { const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (current) b.setAttribute("aria-current", "true"); if (extra) b.className = extra; b.addEventListener("click", press); parent.append(b); return b; }
  function drawDesk(fresh) {
    const w = s.world, d = s.desk, c = D.content(w, d.desk), tab = c.tabs[d.tab], rows = tab.rows || [], inside = d.level !== "tab";
    $("desk-name").textContent = c.name; $("tabs").replaceChildren(); $("rows").replaceChildren();
    c.tabs.forEach((t, i) => button($("tabs"), t.name, () => { const same = i === d.tab && d.level !== "tab"; if (i !== d.tab || same) D.pick(w, d, i); else D.select(w, d); sound.key(); drawDesk(true); focusHere(); }, i === d.tab, i === d.tab && inside ? "in" : ""));
    const y = [350, 523, 694, 864][d.tab], box = tab.sealed || tab.keypad, line = inside && !box ? 153 + d.row * 84 : 153;
    $("tree").innerHTML = box ? `<path d="M${inside ? 344 : 320} ${y}H366"/>` : `<path d="M${inside ? 316 : 320} ${y}H366V${line}${inside ? "H410" : ""}"/>` + [153, 237].filter((r, i) => !inside || i !== d.row).map((r) => `<path class="dots" d="M366 ${r}H398"/>`).join("");
    $("frame").hidden = !box; $("rows").hidden = !!box; $("pane").hidden = !!box || !inside; $("sealed").hidden = !tab.sealed; $("keypad").hidden = !tab.keypad;
    for (let i = 0; i < 2 && !box; i++) {
      const r = rows[i], b = button($("rows"), r ? r.title : "", () => pressRow(i), inside && i === d.row && r);
      if (!r) { b.disabled = true; b.setAttribute("aria-hidden", "true"); continue; }
      if (r.play || r.act) { const t = document.createElement("span"); t.className = "tail"; t.textContent = r.play ? (i === d.row && d.playing !== null ? "STOP" : "PLAY") : "OPEN"; if (r.play) { const a = document.createElement("b"); a.setAttribute("aria-hidden", "true"); t.append(a); } b.append(t); }
    }
    if (tab.keypad) {
      $("ask").textContent = d.wrong ? "NOT THESE. TRY AGAIN" : "SEALED BOX: SET FOUR FIGURES"; $("typed").textContent = d.typed.padEnd(4, "_"); $("typed").setAttribute("aria-label", `${d.typed.length} of 4 figures`);
      if (!$("keys").childElementCount) [..."7894561230"].forEach((k, i) => { const b = button($("keys"), k, () => pressDigit(k)), x = [336, 444, 555][i % 3], row = Math.floor(i / 3); b.dataset.key = k; b.style.left = `calc(${k === "0" ? 452 : x} * var(--u))`; b.style.top = `calc(${[286, 388, 490, 595][row]} * var(--u))`; });
      for (const b of $("keys").children) b.toggleAttribute("aria-current", d.level === "keypad" && b.dataset.key === (s.key || "7"));
    }
    const text = $("text"), r = rows[d.row]; if (r) { text.textContent = d.result || r.text || ""; }
    if (fresh) { text.scrollTop = 0; if (inside && !box && !still.matches) { text.classList.add("blank"); s.blank = .55; } }
    if (d.playing === null) { $("counter").textContent = ""; $("subtitle").textContent = ""; }
  }
  function focusHere() {
    if (s.view === "desk" && $("glass").dataset.phase === "menu") { const q = s.desk.level === "keypad" ? $("keys").querySelector("[aria-current]") : $(s.desk.level === "tab" ? "tabs" : "rows").querySelector("[aria-current]"); (q || $("tabs").querySelector("[aria-current]"))?.focus({ preventScroll: true }); }
    if (s.view === "board") $("systems").querySelector("[aria-current]")?.focus({ preventScroll: true });
  }
  function acted(what) {
    const text = { door: "The switch room door is released.", ring: "Bells in the packing hall.", refused: "Refused: not your desk.", sealed: "Sealed.", right: "The box opens.", wrong: "Not these figures." }[what]; if (text) live(text);
    if (["door", "right", "play"].includes(what)) sound.open(); else if (["refused", "sealed", "wrong"].includes(what)) sound.no(); else if (what === "ring") sound.bell(); else sound.key();
  }
  function pressRow(i) {
    const d = s.desk, w = s.world, r = D.list(w, d)[i], fresh = d.level !== "row" || d.row !== i; if (!r) return;
    if (fresh) D.openRow(w, d, i);
    if (!fresh || r.play || r.act) { acted(D.select(w, d)); if (d.playing === 0) s.voice = 0; } else sound.key();
    drawDesk(fresh); focusHere(); if (fresh && !r.act) live(`${r.title}. ${r.text}`);
  }
  function pressDigit(k) { s.key = /\d/.test(k) ? k : s.key; acted(D.digit(s.world, s.desk, k)); drawDesk(); focusHere(); }
  function deskDo(what) {
    const d = s.desk, w = s.world; if ($("glass").dataset.phase !== "menu") { if (what === "back") stand(); else { s.boot = 9; phase(); } return; }
    if (what === "back") { if (D.back(d)) return stand(); sound.key(); drawDesk(); focusHere(); }
    else if (what === "open") { if (d.level === "row") pressRow(d.row); else if (d.level === "keypad") pressDigit(s.key || "7"); else { acted(D.select(w, d)); drawDesk(true); focusHere(); } }
    else if (what === "scroll") { const t = $("text"); t.scrollTop = t.scrollTop + t.clientHeight >= t.scrollHeight - 4 ? 0 : t.scrollTop + t.clientHeight * .8; }
    else if (what === "next") { if (d.level === "row" && D.list(w, d)[d.row + 1]) deskMove(0, 1); else { D.pick(w, d, (d.tab + 1) % 4); drawDesk(true); focusHere(); } }
  }
  const PAD = [["7", "8", "9"], ["4", "5", "6"], ["1", "2", "3"], ["0", "0", "0"]];
  function deskMove(dx, dy) {
    const d = s.desk; if ($("glass").dataset.phase !== "menu") return;
    if (d.level === "keypad") {
      const k = s.key || "7"; let r = PAD.findIndex((p) => p.includes(k)), c = k === "0" ? 1 : PAD[r].indexOf(k);
      if (dx < 0 && (c === 0 || k === "0")) D.move(s.world, d, -1, 0); else { r = Math.min(3, Math.max(0, r + dy)); c = Math.min(2, Math.max(0, c + dx)); s.key = PAD[r][c]; }
    } else D.move(s.world, d, dx, dy);
    sound.key(); drawDesk(true); focusHere();
  }

  /* ---- the breaker board ---- */
  const ROOM = [(x, y) => y >= 5 && y <= 10 || y === 11 && x > 8 && x < 16, (x, y) => y >= 1 && y <= 3 && x > 8 && x < 16];
  /* The plan is traced from the rules: the edge between floor and wall, square by square. */
  function outline(inside) {
    let d = ""; const k = 40, px = (x) => (60 + x * k).toFixed(0), py = (y) => (32 + y * 38.4).toFixed(0);
    const on = (x, y) => ".DG".includes(W.cell(x, y)) && inside(x, y);
    const next = new Map(); const add = (a, b) => next.set(a.join(), [...(next.get(a.join()) || []), b]);
    for (let y = 0; y < W.H; y++) for (let x = 0; x < W.W; x++) if (on(x, y)) { if (!on(x, y - 1)) add([x, y], [x + 1, y]); if (!on(x + 1, y)) add([x + 1, y], [x + 1, y + 1]); if (!on(x, y + 1)) add([x + 1, y + 1], [x, y + 1]); if (!on(x - 1, y)) add([x, y + 1], [x, y]); }
    while (next.size) { const [key] = next.keys(); let p = key.split(",").map(Number); const start = p.join(); d += `M${px(p[0])} ${py(p[1])}`; do { const l = next.get(p.join()), q = l.pop(); if (!l.length) next.delete(p.join()); p = q; d += `L${px(p[0])} ${py(p[1])}`; } while (p.join() !== start && next.has(p.join())); d += "Z"; }
    return d;
  }
  const ALL = outline(() => true), HERE = ROOM.map(outline);
  function drawPlan() {
    const at = (x, y, t, full) => { const cx = 60 + x * 40, cy = 32 + y * 38.4, p = Array.from({ length: 8 }, (_, i) => `${(cx + 27 * Math.cos((i + .5) * Math.PI / 4)).toFixed(1)},${(cy + 27 * Math.sin((i + .5) * Math.PI / 4)).toFixed(1)}`).join(" "); return `<polygon class="icon${full ? " full" : ""}" points="${p}"/><text x="${cx}" y="${cy + 12}">${t}</text>`; };
    let edge = ""; for (let i = 0; i < 17; i++) for (const y of [0, 772]) edge += `<rect class="edge" x="${8 + i * 65}" y="${y}" width="34" height="21"/>`;
    $("plan").innerHTML = `${edge}<g class="deck-plan"><path class="room" fill-rule="evenodd" d="${ALL}"/><path class="here" fill-rule="evenodd" d="${HERE[s.board.place]}"/><path class="lead" d="M340 685L420 742H560"/><text x="574" y="754">MYRTLE, STORE DECK</text>${at(24.4, 15.5, "B", true)}${at(12.5, .6, "L", s.world.power.lift)}${at(12.5, 4.5, "D", s.world.power.door)}${at(.6, 2.5, "1")}${at(24.4, 2.5, "2")}</g>`;
  }
  function drawBoard() {
    const b = s.board, w = s.world, S = W.SYSTEMS[b.place];
    $("places").replaceChildren(...W.SYSTEMS.map((p, i) => { const e = document.createElement("button"); e.type = "button"; e.textContent = p.place; if (i === b.place) e.setAttribute("aria-current", "true"); e.addEventListener("click", () => { b.place = i; b.item = 0; sound.key(); drawBoard(); focusHere(); }); return e; }), ...["NO PLACE", "NO PLACE"].map((t) => { const e = document.createElement("span"); e.textContent = t; return e; }));
    $("place").textContent = S.place; $("systems").replaceChildren();
    S.items.forEach(([id, name, cost], i) => { const e = document.createElement("button"); e.type = "button"; e.innerHTML = `<span>${name}</span><em>${cost}</em><i>ON</i>`; e.setAttribute("aria-label", `${name}, costs ${cost}`); e.setAttribute("aria-pressed", String(w.power[id])); if (i === b.item) e.setAttribute("aria-current", "true"); e.addEventListener("click", () => { b.item = i; flip(); }); $("systems").append(e); });
    const u = W.used(w); $("left").textContent = W.FEED - u; $("used").textContent = `${u}/${W.LOAD}`; drawPlan();
  }
  const EFFECT = { heaters: ["The heaters are on.", "Cold comes down from the ceiling. Nothing else changes."], siren: ["The siren covers part of your steps.", "Quiet. Now it hears you from further away."], bells: ["The bells ring in the hall now and then, and it goes to look.", "The bells stop."], hall: ["Light in the packing hall.", "The packing hall goes dark."], lift: ["The lift has power.", "The lift has no power."], fan: ["The fan covers a little of your steps.", "The fan stops."], door: ["The lobby door opens.", "The lobby door shuts."], lobby: ["Light in the lobby.", "The lobby goes dark."] };
  function flip() {
    const [id, name, cost] = W.SYSTEMS[s.board.place].items[s.board.item], w = s.world, was = w.power[id], ok = W.toggle(w, id); let text;
    if (ok) { sound.open(); text = EFFECT[id][was ? 1 : 0]; if (w.power.lift && w.power.door) text += " That is all it takes: go to the lift."; } else { sound.no(); text = was ? "The lift is moving." : `${name} takes ${cost}, and ${W.FEED - W.used(w)} is left. Turn something off first.`; }
    drawBoard(); $("board-note").textContent = text; focusHere();
  }
  /* Start: flash 0.25 s, mark behind bands 2 s, flash 0.25 s, empty menu 1 s (S3, steps 1 to 5). */
  function boardPhase(dt) {
    const b = s.board; b.t += dt; if (b.off) { b.off -= dt; if (b.off <= 0) { b.off = 0; $("console").dataset.phase = "menu"; stand(); } return; }
    const p = b.t < .25 ? "flash" : b.t < 2.75 ? "logo" : b.t < 3 ? "flash" : b.t < 4 ? "init" : "menu", c = $("console");
    if (c.dataset.phase !== p) { c.dataset.phase = p; $("place").textContent = p === "init" ? "STARTING" : W.SYSTEMS[b.place].place; if (p === "menu") focusHere(); }
    if (p === "logo") { const k = Math.max(0, 1 - (b.t - .25) / 1.7), bars = document.querySelector(".bars"); bars.style.setProperty("--roll", `${Math.floor(b.t * 14) * 23}px`); bars.style.visibility = k ? "" : "hidden"; document.querySelector(".b-boot b").style.clipPath = `inset(0 ${k * 42}% 0 0)`; }
    if (p !== "menu" && p !== "flash") $("spin").style.transform = `rotate(${Math.floor(b.t * 6) * 45}deg)`;
  }
  function boardDo(what) {
    const b = s.board; if (b.off) return; if (what === "back") { if (still.matches) return stand(); b.off = .5; $("console").dataset.phase = "off"; return; }
    if (b.t < 4) { b.t = 9; boardPhase(0); return; }
    if (what === "toggle") return flip();
    if (what === "place") { b.place = 1 - b.place; b.item = 0; } else if (what === "next") b.item = (b.item + 1) % 4;
    sound.key(); drawBoard(); focusHere();
  }
  function boardMove(dx, dy) { const b = s.board; if (b.t < 4) return; if (dx) b.item = b.item & 2 | (dx > 0 ? 1 : 0); if (dy) b.item = b.item & 1 | (dy > 0 ? 2 : 0); sound.key(); drawBoard(); focusHere(); }
  function hardware() {
    let t = ""; for (let i = 0; i < 6; i++) { const x = 95 + i * 155; t += `<circle cx="${x}" cy="105" r="34" fill="#1b1d1e" stroke="#2c2f30" stroke-width="6"/><circle cx="${x - 22}" cy="108" r="20" fill="#7d8894"/><circle cx="${x}" cy="222" r="60" fill="#3aff2e" opacity=".14"/><circle cx="${x}" cy="222" r="42" fill="#7dff5c"/><circle cx="${x}" cy="222" r="26" fill="#d8ffc8"/>`; }
    $("switches").innerHTML = `<rect x="14" y="0" width="1212" height="330" fill="#1d1f1d"/>${t}<circle cx="1025" cy="140" r="98" fill="#17191a" stroke="#4a5358" stroke-width="7"/><circle cx="1025" cy="160" r="44" fill="#0d0e0f" stroke="#33383a" stroke-width="8"/><rect x="1150" y="50" width="66" height="180" fill="#0a0b0b" stroke="#2c2f30" stroke-width="5"/>`;
    $("white").innerHTML = "0111110111111111111111111111".split("").map((c) => `<i${c === "0" ? ' class="no"' : ""}></i>`).join("");
  }

  /* ---- the opening and the end ---- */
  function openTape(end) {
    show("tape"); s.tape = still.matches || end ? RustleTape.END : 0; s.ended = !!end; $("card").hidden = true; $("skip").hidden = !!end; if (s.tape) finishTape(); else tape(0);
  }
  function finishTape() {
    s.tape = RustleTape.END; tape(s.tape); $("skip").hidden = true; $("card").hidden = false; const w = s.world, m = Math.floor(w.clock / 60), sec = String(Math.floor(w.clock % 60)).padStart(2, "0");
    $("card-text").textContent = s.ended ? `The doors shut. Below, the lamps go down, and come back up.\n\nUp in ${m}:${sec}. ${w.caught ? `It found you ${w.caught === 1 ? "once" : `${w.caught} times`}.` : "It never found you."}` : "The last one on the store deck. Find the lift.\nSomething moves down here. You will only see it on the tracker.";
    $("begin").textContent = s.ended ? "GO DOWN AGAIN" : "GO IN"; if (!first || s.ended) $("begin").focus({ preventScroll: true }); if (s.ended) live($("card-text").textContent);
  }
  function begin() { if (s.ended) s.world = W.create(); s.ended = false; first = false; show("deck"); s.up = 0; raise(true); $("begin").blur(); note("Walk with the arrows or W A S D. The pale bar on the edge of the tracker points the way.", 9); if (matchMedia("(pointer: coarse)").matches) note("Walk with the buttons below. Drag the picture to turn. The pale bar on the tracker points the way.", 9); }
  function restart() { s.world = W.create(); s.board = { place: 0, item: 0, t: 0, off: 0 }; s.key = null; $("dark").hidden = true; s.dark = 0; openTape(false); if (!still.matches) finishTape(); }

  /* ---- the deck ---- */
  function raise(up = !s.world.tracker) { s.world.tracker = up; $("deck-view").dataset.tracker = up ? "up" : "down"; $("raise").setAttribute("aria-pressed", String(up)); if (up) s.up = 0; }
  function use() { if (s.view !== "deck" || s.dark) return; const c = W.use(s.world); events(); if (s.world.seated) sit(c); }
  function events() {
    for (const e of s.world.events.splice(0)) {
      if (e.kind === "caught") { s.dark = 2.6; $("dark").hidden = false; sound.lost(); down.clear(); hands(); note(`Something takes the light out of your hand. You come to in ${e.text}.`, 7); }
      else if (e.kind === "over") openTape(true);
      else if (e.kind === "heard") { if (s.world.clock - (s.warned ?? -60) > 25) { s.warned = s.world.clock; note("It heard you. Stand still, lower the tracker.", 4); } }
      else { note(e.text, 5); if (e.kind === "bells") sound.bell(); if (e.kind === "lift" || e.kind === "arrived") sound.lift(); }
    }
  }
  function hands() {
    held.go = held.side = held.turn = 0; held.run = false;
    for (const k of down) { const [a, v] = k.split(":"); if (a === "run") held.run = true; else held[a] = Math.sign(held[a] + Number(v)) || 0; }
    for (const b of document.querySelectorAll("[data-hold]")) b.classList.toggle("held", down.has(b.dataset.hold));
  }
  let size = "", lastDeck = 0;
  function fit() { const r = stage.getBoundingClientRect(), k = `${Math.round(r.width)}x${Math.round(r.height)}`; if (k === size || !r.width) return; size = k; deck.size(r.width / r.height); }
  function drawDeck(now) {
    const w = s.world, r = W.read(w), beat = r.near === null ? 1 : .55 + r.near, pulse = still.matches ? 1 : Math.max(0, 1 - (now / 1000 % beat) / beat * 1.15);
    deck.draw(w); if (w.tracker) drawTracker(r, pulse, s.up > .3);
    $("goal").textContent = W.goal(w).text; const c = s.dark ? null : W.reach(w), u = $("use"), label = { 1: "SIT AT THE DESK", 2: "SIT AT THE DESK", R: "OPEN THE BOARD", D: "TRY THE DOOR", G: "TRY THE DOOR", L: w.lift === 0 ? "STEP INTO THE LIFT" : w.lift ? "WAIT" : "CALL THE LIFT" }[c];
    if (u.dataset.for !== (label || "")) { u.dataset.for = label || ""; u.hidden = !label; u.innerHTML = label ? `<kbd>E</kbd>${label}` : ""; }
    const said = !w.tracker || r.near === null ? "" : r.dot ? "ahead" : r.side === "back" ? "behind you" : `on your ${r.side}`; $("tracker").setAttribute("aria-label", said ? `Motion tracker: movement ${said}, ${r.near.toFixed(2)}` : "Motion tracker: nothing moves");
    if (said && (said !== s.said || now - s.told > 6000) && now - s.told > 2500) { s.told = now; s.said = said; live(`Movement ${said}, ${r.near.toFixed(2)}`); }
  }
  function step(dt) {
    const w = s.world;
    if (s.view === "tape") { if (s.tape < RustleTape.END) { s.tape += dt; if (s.tape >= RustleTape.END) finishTape(); else tape(s.tape); } return; }
    if (s.view === "desk") { if (s.boot < 2.5) { s.boot += dt; phase(); } if (s.blank > 0 && (s.blank -= dt) <= 0) $("text").classList.remove("blank"); play(dt); }
    if (s.view === "board") boardPhase(dt);
    if (s.dark) { s.dark -= dt; if (s.dark <= 0) { s.dark = 0; $("dark").hidden = true; } return; }
    const walked = w.step; W.step(w, dt, s.view === "deck" ? { ...held, look: s.look } : {}); s.look = 0; s.up += dt;
    if (Math.floor(w.step / .9) !== Math.floor(walked / .9)) sound.step();
    events();
    if (s.view === "deck" && w.tracker) { const r = W.read(w); s.tick -= dt; if (r.near !== null && s.tick <= 0) { sound.read(r.near); s.tick = .55 + r.near; } }
    if (s.noteFor > 0 && (s.noteFor -= dt) <= 0) $("note").textContent = "";
  }
  function play(dt) {
    const d = s.desk; if (!d || d.playing === null) return; const r = D.list(s.world, d)[d.row]; d.playing += dt;
    if (d.playing >= r.play) { d.playing = null; drawDesk(); return; }
    const parts = r.text.split(/(?<=[.?])\s+/), total = r.text.length; let n = 0, now = ""; for (const p of parts) { now = p; n += p.length + 1; if (n / total * r.play > d.playing) break; }
    $("subtitle").textContent = now; $("counter").textContent = `${r.title}\n${d.playing.toFixed(2)}`; if ((s.voice -= dt) <= 0) { sound.voice(); s.voice = .13 + Math.random() * .12; }
  }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.3, (now - last) / 1000); last = now; if (s.frozen) return; fit(); for (; dt > 0; dt -= .034) step(Math.min(.034, dt)); /* the same pace on a slow machine */
    if (s.view === "deck" && now - lastDeck > 30) { lastDeck = now; drawDeck(now); }
  }

  /* ---- input ---- */
  const KEYS = { w: "go:1", arrowup: "go:1", s: "go:-1", arrowdown: "go:-1", a: "turn:-1", arrowleft: "turn:-1", d: "turn:1", arrowright: "turn:1", z: "side:-1", c: "side:1", shift: "run" };
  const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), t = e.target, inPage = t === document.body || stage.contains(t) || t.closest?.("#hands"), control = t.closest?.("button, a, summary");
    if (!inPage && (e.key === "Enter" || e.key === " " || e.key === "Escape")) return;
    if (s.view === "tape") { if (!control && (e.key === "Enter" || e.key === " " || e.key === "Escape")) { e.preventDefault(); if (s.tape < RustleTape.END) finishTape(); else begin(); } return; }
    if (s.view === "deck") {
      if (KEYS[k]) { if (k.startsWith("arrow")) e.preventDefault(); down.add(KEYS[k]); hands(); }
      else if (k === " " && !e.repeat && !control) { e.preventDefault(); raise(); } else if ((k === "e" || k === "enter" && !control) && !e.repeat) { e.preventDefault(); use(); }
      return;
    }
    const a = ARROWS[e.key], scroll = e.key === "PageDown" || e.key === "PageUp";
    if (a) { e.preventDefault(); s.view === "desk" ? deskMove(...a) : boardMove(...a); }
    else if (e.key === "Escape" || e.key === "Backspace" && !(s.desk && s.desk.typed)) { e.preventDefault(); if (!e.repeat) s.view === "desk" ? deskDo("back") : boardDo("back"); }
    else if (s.view === "desk") {
      if (scroll) { e.preventDefault(); const x = $("text"); x.scrollTop += (e.key === "PageDown" ? 1 : -1) * x.clientHeight * .8; }
      else if ($("glass").dataset.phase === "menu" && D.here(s.world, s.desk).keypad && (/^\d$/.test(e.key) || e.key === "Backspace")) { e.preventDefault(); pressDigit(e.key === "Backspace" ? "back" : e.key); }
      else if (e.key === "Enter" && !control) { e.preventDefault(); deskDo("open"); }
    } else if (k === "q" || k === "e") { if (!e.repeat) boardDo("place"); } else if (e.key === "Enter" && !control) { e.preventDefault(); boardDo("toggle"); }
  });
  document.addEventListener("keyup", (e) => { const k = KEYS[e.key.toLowerCase()]; if (k) { down.delete(k); hands(); } });
  addEventListener("blur", () => { down.clear(); hands(); });
  for (const b of document.querySelectorAll("[data-hold]")) {
    const off = () => { down.delete(b.dataset.hold); hands(); };
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); down.add(b.dataset.hold); hands(); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, off);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); down.add(b.dataset.hold); hands(); } }); b.addEventListener("keyup", off); b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  let drag = null; const view = $("deck");
  view.addEventListener("pointerdown", (e) => { drag = e.clientX; view.setPointerCapture(e.pointerId); }); view.addEventListener("pointermove", (e) => { if (drag !== null) { s.look -= (e.clientX - drag) * .0065; drag = e.clientX; } }); for (const t of ["pointerup", "pointercancel"]) view.addEventListener(t, () => { drag = null; });
  let pressed = 0;
  /* These three answer to the press, not to the click: after a quick drag the browser keeps the click of the next tap to itself. A click without a pointer comes from the keyboard. */
  for (const [id, act] of [["raise", () => raise()], ["touch", use], ["use", use]]) { $(id).addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); pressed = e.timeStamp; act(); }); $(id).addEventListener("click", (e) => { if (!e.detail) act(); }); }
  /* the click of that same press may fall on what the press has just put on screen */
  document.addEventListener("pointerdown", () => { pressed = 0; }, true);
  document.addEventListener("click", (e) => { if (e.detail && pressed && e.timeStamp - pressed < 700) { e.preventDefault(); e.stopPropagation(); } pressed = 0; }, true);
  $("desk-strip").addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) deskDo(b.dataset.do); }); $("board-strip").addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) boardDo(b.dataset.do); });
  $("other").addEventListener("click", () => boardDo("place")); $("skip").addEventListener("click", finishTape); $("begin").addEventListener("click", begin);
  $("again").addEventListener("click", restart); $("sound").addEventListener("click", () => { const on = $("sound").getAttribute("aria-pressed") !== "true"; $("sound").setAttribute("aria-pressed", String(on)); sound.toggle(on); });

  /* Hooks for the tests and the captures. They are not part of the interface. */
  window.RUSTLE = { s, W, D, show, sit, begin, finishTape, raise, use, drawDesk, drawBoard, phase, boardPhase, focusHere, deskDo, boardDo, fit, drawDeck, step, tape, openTape,
    tracker(r, pulse = 1, lit = true) { drawTracker(r, pulse, lit); }, redraw(scale) { drawTracker = RustleTracker.make($("tracker"), scale); } };
  hardware(); fit(); document.fonts.ready.then(() => { drawTracker = RustleTracker.make($("tracker"), .62); openTape(false); requestAnimationFrame((t) => { last = t; frame(t); }); });
})();
