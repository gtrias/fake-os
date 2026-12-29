"use strict";
/* ESCOLTA. The search, the windows, the player, the checker, the report and the
   game in the bin. window.ESCOLTA is for tests and captures, not game interface. */
(() => {
  const { WHO, CLIPS, REPORT, TEXTS, ENDINGS } = window.TAPES, { draw, wall, dial, THINGS } = window.SCENES;
  const $ = (id) => document.getElementById(id);
  const LIMIT = 5, QUERY_MS = 840;                       /* both from the dossier: 5 clips; 20 frames of the trailer */
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const phone = window.matchMedia("(max-width: 720px), (max-height: 520px)");
  const fresh = () => ({ seen: [], last: -1, tags: {}, session: [], past: [], answers: {}, ending: "", subs: true, glare: true, query: "BELL" });
  const KEY = "escolta";
  let S = fresh(), result = null, clip = null, play = null, querying = 0, sound = false, audio = null;

  /* The visit is kept on this computer. A browser that forbids it only forgets. */
  const save = () => { try { window.localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage is off */ } };
  const load = () => { try { Object.assign(S, JSON.parse(window.localStorage.getItem(KEY)) || {}); } catch { /* storage is off, or not ours */ } };

  const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k in n && k !== "role") n[k] = v; else n.setAttribute(k, v); for (const k of kids) n.appendChild(k); return n; };
  const empty = (n) => { while (n.firstChild) n.removeChild(n.firstChild); return n; };
  const icon = (id) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#" + id); s.appendChild(u); return s; };

  /* ---- search: whole words; all of them; "side by side" in quotes; tags too; by date ---- */
  const plain = (s) => " " + s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
  const SAID = CLIPS.map((c) => plain(c.lines.join(" ")));
  const parts = (query) => { const out = []; query.replace(/[“”„]/g, '"').split('"').forEach((piece, i) => { const p = plain(piece); if (p.trim()) out.push(...(i % 2 ? [p] : p.trim().split(" ").map((w) => ` ${w} `))); }); return out; };
  function search(query) {
    const need = parts(query);
    return need.length ? CLIPS.filter((c) => need.every((p) => SAID[c.n].includes(p) || plain(S.tags[c.n] || "").includes(p))) : [];
  }
  const countLine = (n) => `${n} ${n === 1 ? "entry" : "entries"} found.${n > LIMIT ? ` SHOWING THE OLDEST ${LIMIT}. ${n - LIMIT} STAY HIDDEN.` : ""}`;

  function thumb(c, session) {
    const pic = el("canvas", { width: 220, height: 165 }), seen = S.seen.includes(c.n);
    draw(pic, c);
    const b = el("button", { type: "button", className: "clip", "aria-label": `${WHO[c.who].name}, ${c.date}, ${c.time.slice(0, 5)}${seen ? "" : ", not seen yet"}`, "data-clip": c.n }, pic);
    if (!seen && !session) b.appendChild(icon("i-eye"));
    b.addEventListener("click", () => openClip(c.n));
    return b;
  }
  function strips() {
    const found = empty($("found")), kept = empty($("session"));
    if (result) for (const c of result.slice(0, LIMIT)) found.appendChild(thumb(c));
    for (const n of S.session) kept.appendChild(thumb(CLIPS[n], true));
    $("count").textContent = result ? countLine(result.length) : "No search yet.";
  }
  function ask(query) {
    if (querying) return;
    $("query").value = S.query = query;
    if (!parts(query).length) { result = []; strips(); $("count").textContent = "Type a word first."; return; }
    const from = window.performance.now(), turn = ++asks;
    $("wait").hidden = false; querying = turn; tick("search");
    const step = (now) => {
      if (querying !== turn) return;
      const part = Math.min(1, (now - from) / QUERY_MS);
      $("wait-bar").value = part * 100;
      if (part < 1) { window.requestAnimationFrame(step); return; }
      $("wait").hidden = true; querying = 0; result = search(query);
      S.past = [query, ...S.past.filter((q) => q !== query)].slice(0, 40); save(); strips(); past();
    };
    window.requestAnimationFrame(step);
  }
  let asks = 0;
  function past() {
    const box = empty($("past"));
    if (!S.past.length) box.appendChild(el("p", { textContent: "None yet." }));
    for (const q of S.past) { const b = el("button", { type: "button", textContent: q }); b.addEventListener("click", () => { close("past"); ask(q); }); box.appendChild(b); }
  }

  /* ---- windows ---- */
  const NAMES = ["clip", "check", "text", "bin", "game", "clock", "past", "set", "report", "off"];
  let top = 10; const stack = [], back = {};
  const raise = (name) => { if (name === "main") { $("w-main").style.zIndex = phone.matches ? 1 : ++top; return; } const i = stack.indexOf(name); if (i >= 0) stack.splice(i, 1); stack.push(name); $("w-" + name).style.zIndex = ++top; };
  function open(name) {
    const w = $("w-" + name);
    if (w.hidden) back[name] = document.activeElement;
    w.hidden = false; raise(name);
    if (name === "check") checker(); if (name === "past") past(); if (name === "report") report(); if (name === "game" && !G) newGame();
    if (name === "clock") clockHands();
    w.querySelector(name === "clip" ? "#play" : name === "off" ? "#stay" : ".x").focus({ preventScroll: true });
  }
  function close(name) {
    const w = $("w-" + name); if (w.hidden) return;
    w.hidden = true; stack.splice(stack.indexOf(name), 1);
    /* the strip is drawn again when a clip has been seen, so the button is looked up */
    const to = (name === "clip" && $("found").childNodes.length && [...$("found").childNodes].find((b) => b.getAttribute("data-clip") === String(clip.n))) || back[name]; (to && to.isConnected && to !== document.body ? to : $("query")).focus({ preventScroll: true });
  }
  function drag(name) {
    const w = $("w-" + name), bar = w.querySelector("header"); let grip = null;
    bar.addEventListener("pointerdown", (e) => { if (phone.matches || e.button || e.target.closest(".x")) return; const a = w.getBoundingClientRect(), b = $("screen").getBoundingClientRect(); grip = [e.clientX - a.left + b.left, e.clientY - a.top + b.top, b.width / 93.4, a.width, b]; bar.setPointerCapture(e.pointerId); });
    /* the title always stays on the screen, so that a window can be caught again */
    bar.addEventListener("pointermove", (e) => { if (!grip) return; const [gx, gy, rem, width, b] = grip, x = Math.min(Math.max(e.clientX - gx, 60 - width), b.width - 60), y = Math.min(Math.max(e.clientY - gy, 0), b.height - 3 * rem); w.style.left = x / rem + "rem"; w.style.top = y / rem + "rem"; });
    for (const type of ["pointerup", "pointercancel"]) bar.addEventListener(type, () => { grip = null; });
    w.addEventListener("pointerdown", () => raise(name)); w.addEventListener("focusin", () => { if (stack.at(-1) !== name || name === "main") raise(name); });
  }
  function note(id) { const t = TEXTS[id]; $("t-text").textContent = t.title; $("t-text").insertBefore(icon("i-note"), $("t-text").firstChild); $("text").textContent = t.text; $("text").scrollTop = 0; open("text"); }

  /* ---- a clip ---- */
  function openClip(n) {
    clip = CLIPS[n]; $("t-clip").textContent = `Escolta - [${clip.name}]`; $("t-clip").insertBefore(icon("i-reel"), $("t-clip").firstChild); draw($("still-pic"), clip);
    $("long").textContent = `0 min ${String(clip.seconds).padStart(2, "0")} sec`; $("tags").value = S.tags[n] || ""; keepLabel(); open("clip");
  }
  const keepLabel = () => { $("keep").textContent = S.session.includes(clip.n) ? "Take it out" : "Add to Session"; };
  function keep() { const i = S.session.indexOf(clip.n); if (i < 0) S.session.push(clip.n); else S.session.splice(i, 1); keepLabel(); strips(); save(); }

  /* ---- the player ---- */
  function start() {
    if (!S.seen.includes(clip.n)) S.seen.push(clip.n);
    S.last = clip.n; save(); strips();
    play = { clip, t: 0, on: true, line: -1, drawn: -1, awake: 3 };
    $("seek").max = clip.seconds; $("player").hidden = false; $("player").focus({ preventScroll: true }); frame(); loop();
  }
  const lineAt = (c, t) => { let sum = 0; for (let i = 0; i < c.spans.length; i++) { sum += c.spans[i]; if (t < sum) return i; } return -1; };
  function frame() {
    const p = play, line = lineAt(p.clip, p.t);
    /* twelve pictures a second are enough for a worn tape; none for a visitor who wants no movement */
    const n = calm.matches ? line * 1000 + Math.floor(p.t) : Math.floor(p.t * 12);
    if (n !== p.drawn) { draw($("film"), p.clip, p.t, { talking: line >= 0 && p.on ? 1 : 0, still: calm.matches }); p.drawn = n; }
    if (line !== p.line) { p.line = line; $("sub").textContent = S.subs && line >= 0 ? p.clip.lines[line] : ""; if (line >= 0) voice(p.clip, line); }
    $("seek").value = p.t; $("seek").setAttribute("aria-valuetext", `second ${Math.floor(p.t)} of ${p.clip.seconds}`);
    $("player").classList.toggle("paused", !p.on); $("deck").classList.toggle("on", p.awake > 0);
    $("pause").setAttribute("aria-label", p.on ? "Pause" : "Play");
  }
  function step(ms) { if (!play) return; play.awake -= ms / 1000; if (play.on) play.t += ms / 1000; if (play.t >= play.clip.seconds) { stop(); return; } frame(); }
  let looping = false;
  function loop() {
    if (looping) return; looping = true; let last = window.performance.now();
    const next = (now) => { if (!play) { looping = false; return; } step(Math.min(250, now - last)); last = now; window.requestAnimationFrame(next); };
    window.requestAnimationFrame(next);
  }
  function stop() { play = null; hush(); $("player").hidden = true; $("sub").textContent = ""; if (!$("w-clip").hidden) $("play").focus({ preventScroll: true }); }
  const seek = (t) => { play.t = Math.min(Math.max(t, 0), play.clip.seconds - 0.05); play.line = -2; play.awake = 3; hush(); frame(); };
  const pause = () => { play.on = !play.on; play.awake = 3; play.drawn = -1; if (play.on) play.line = -2; else hush(); frame(); };

  /* ---- the checker: one block for 2.2 seconds of tape, 24 in a row as in the frame ---- */
  const BLOCKS = CLIPS.flatMap((c) => Array(Math.round(c.seconds / 2.2)).fill(c.n));
  const blockColour = (n) => (n === S.last ? "#d8d820" : S.seen.includes(n) ? "#30d030" : "#62181a");
  function checker() {
    const c = $("grid").getContext("2d"); c.fillStyle = "#0b0b0c"; c.fillRect(0, 0, 504, 488);
    BLOCKS.forEach((n, i) => { c.fillStyle = blockColour(n); c.fillRect(i % 24 * 21, Math.floor(i / 24) * 40.6, 19.6, 39); });
    $("grid-say").textContent = `[REELS 1-7] ${S.seen.length} of ${CLIPS.length} seen`;
    $("grid").setAttribute("aria-label", `Blocks of tape: ${S.seen.length} of ${CLIPS.length} clips seen, in green; the last one in yellow; the rest in red`);
  }

  /* ---- the report ---- */
  const right = (q) => q.options.findIndex((o) => o.startsWith("* "));
  function report() {
    const box = empty($("asks"));
    for (const q of REPORT) {
      const pick = el("select", { id: "ask-" + q.id }); pick.appendChild(el("option", { value: "", textContent: "I do not know yet" }));
      q.options.forEach((o, i) => pick.appendChild(el("option", { value: String(i), textContent: o.replace("* ", "") })));
      pick.value = S.answers[q.id] ?? ""; pick.addEventListener("change", () => { S.answers[q.id] = pick.value; $("verdict").textContent = ""; empty($("ending")); S.ending = ""; save(); });
      const label = el("label", { textContent: q.ask }); label.appendChild(pick); box.appendChild(label);
    }
    $("verdict").textContent = ""; empty($("ending")); if (S.ending) solved();
  }
  const good = () => REPORT.filter((q) => S.answers[q.id] === String(right(q))).length;
  function judge() {
    const n = good(), unseen = REPORT.filter((q) => !S.seen.includes(q.proof)).length;
    if (n === REPORT.length) { S.ending = S.ending || "ready"; save(); solved(); return n; }
    $("verdict").textContent = `${n} of ${REPORT.length} answers agree with the tapes. ${unseen ? `You have not seen ${unseen} of the ${REPORT.length} clips that prove them.` : "You have seen every clip that proves them."}`;
    return n;
  }
  function solved() {
    $("verdict").textContent = "All five answers agree with the tapes. Now you know. What do you write to the Office?";
    const box = empty($("ending"));
    if (S.ending === "ready") for (const [id, label] of [["send", "Send it as it is"], ["keep", "Write: stolen, not found"]]) { const b = el("button", { type: "button", textContent: label, id: "end-" + id }); b.addEventListener("click", () => { S.ending = id; save(); solved(); $("w-report").querySelector(".x").focus(); }); box.appendChild(b); }
    else { $("verdict").textContent = ENDINGS[S.ending]; box.appendChild(el("p", { textContent: "THE END. The clips that show it:" })); }
    for (const q of REPORT) { const c = CLIPS[q.proof], b = el("button", { type: "button", className: "proof", textContent: `${q.options[right(q)].replace("* ", "")}: ${WHO[c.who].name}, ${c.name}` }); b.addEventListener("click", () => openClip(c.n)); box.appendChild(el("p", {}, b)); }
  }

  /* ---- Turncoats: Reversi, a game of the 1880s in the public domain. You are red. ---- */
  let G = null;
  const DIRS = [-9, -8, -7, -1, 1, 7, 8, 9];
  function flips(cells, at, who) {
    if (cells[at]) return [];
    return DIRS.flatMap((d) => { const run = []; for (let p = at, q = at + d; ; p = q, q += d) { if (q < 0 || q > 63 || Math.abs(q % 8 - p % 8) > 1 || !cells[q]) return []; if (cells[q] === who) return run; run.push(q); } });
  }
  const moves = (cells, who) => cells.map((_, i) => i).filter((i) => flips(cells, i, who).length);
  const put = (cells, at, who) => { const next = cells.slice(); for (const i of [at, ...flips(cells, at, who)]) next[i] = who; return next; };
  const worth = (i) => { const x = Math.min(i % 8, 7 - i % 8), y = Math.min(i >> 3, 7 - (i >> 3)); return x + y === 0 ? 50 : x < 2 && y < 2 ? -15 : x === 0 || y === 0 ? 6 : 0; };
  function newGame() { const cells = Array(64).fill(0); cells[27] = cells[36] = 2; cells[28] = cells[35] = 1; G = { cells, who: 1, over: false, at: 19, wait: 0 }; board(); }
  function board() {
    const box = $("board"), can = G.over ? [] : moves(G.cells, G.who), n = (w) => G.cells.filter((x) => x === w).length;
    if (!box.firstChild) for (let i = 0; i < 64; i++) { const b = el("button", { type: "button" }); b.addEventListener("click", () => turn(i)); b.addEventListener("keydown", (e) => { const d = { ArrowLeft: i % 8 ? -1 : 0, ArrowRight: i % 8 < 7 ? 1 : 0, ArrowUp: i > 7 ? -8 : 0, ArrowDown: i < 56 ? 8 : 0 }[e.key]; if (d === undefined) return; e.preventDefault(); G.at = i + d; board(); box.childNodes[G.at].focus(); }); box.appendChild(b); }
    [...box.childNodes].forEach((b, i) => { const v = G.cells[i]; b.className = v ? "p" + v : G.who === 1 && can.includes(i) ? "can" : ""; empty(b); if (v) b.appendChild(el("i")); b.tabIndex = i === G.at ? 0 : -1; b.setAttribute("aria-label", `${"abcdefgh"[i % 8]}${(i >> 3) + 1}, ${v ? ["", "red", "violet"][v] : b.className ? "free, you can play here" : "free"}`); });
    $("red").textContent = `YOU: ${n(1)}`; $("violet").textContent = `IT: ${n(2)}`; $("turn").textContent = G.over ? "GAME OVER" : G.who === 1 ? "YOUR TURN" : "ITS TURN";
    $("over").hidden = !G.over; if (G.over) $("over").textContent = `${n(1) > n(2) ? "YOU TURNED THEM" : n(1) < n(2) ? "YOU WERE TURNED" : "ALL SQUARE"}\nPress to play again`;
  }
  function turn(at) {
    if (G.over || !flips(G.cells, at, G.who).length) return;
    G.cells = put(G.cells, at, G.who); G.at = at; tick("key");
    if (moves(G.cells, 3 - G.who).length) G.who = 3 - G.who; else if (!moves(G.cells, G.who).length) G.over = true;
    board(); if (G.over) $("over").focus(); else reply();
  }
  function reply() { if (G.over || G.who !== 2) return; const game = G; window.setTimeout(() => { if (G !== game || G.over || G.who !== 2) return; turn(moves(G.cells, 2).reduce((a, b) => (worth(b) + flips(G.cells, b, 2).length > worth(a) + flips(G.cells, a, 2).length ? b : a))); }, 600); }
  const playOn = (e) => { if (e.target.closest("#over")) { newGame(); $("board").childNodes[G.at].focus(); } };

  let ticking = 0;
  function clockHands() { window.clearTimeout(ticking); if ($("w-clock").hidden) return; dial($("dial"), new Date()); ticking = window.setTimeout(clockHands, 1000); }

  /* ---- sound: ours, off by default. Keys, the search, and a murmur in place of a voice ---- */
  let gain = null, murmur = [];
  function tone(freq, at, long, type, loud) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.012); g.gain.linearRampToValueAtTime(0, t + long); o.connect(g); g.connect(gain); o.start(t); o.stop(t + long + 0.02); return o; }
  function tick(kind) { if (!sound) return; if (kind === "key") tone(1500 + Math.random() * 500, 0, 0.03, "square", 0.05); else for (let i = 0; i < 6; i++) tone(320 + i % 2 * 60, i * 0.13, 0.06, "triangle", 0.08); }
  function hush() { for (const o of murmur) o.stop(); murmur = []; }
  function voice(c, line) { if (!sound || !play || !play.on) return; hush(); const words = c.lines[line].split(" "), base = WHO[c.who].voice, slot = (c.spans[line] - 0.5) / words.length; words.forEach((w, i) => murmur.push(tone(base * (1 + ((w.length * 7 + i * 3) % 9 - 4) / 40), i * slot, Math.min(slot * 0.85, 0.09 + w.length * 0.03), "sawtooth", 0.035))); }
  function soundOn(on) { sound = on; if (on && !audio) { audio = new window.AudioContext(); gain = audio.createGain(); const low = audio.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 1400; gain.connect(low); low.connect(audio.destination); } if (!on) hush(); $("sound").textContent = on ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", String(on)); }

  function glare(on) { S.glare = on; document.documentElement.classList.toggle("glare", on); $("filter").checked = !on; $("glare").textContent = on ? "Glare on" : "Glare off"; $("glare").setAttribute("aria-pressed", String(on)); }
  function apply() { glare(S.glare); $("subs").checked = S.subs; $("query").value = S.query; strips(); past(); report(); checker(); }
  function again() { S = { ...fresh(), subs: S.subs, glare: S.glare }; result = null; clip = null; save(); for (const n of NAMES) if (!$("w-" + n).hidden) close(n); apply(); note("first"); }

  /* ---- wiring ---- */
  for (const n of ["main", ...NAMES]) { drag(n); if (n !== "main") $("w-" + n).querySelector(".x").addEventListener("click", () => close(n)); }
  for (const b of document.querySelectorAll("[data-open]")) b.addEventListener("click", () => open(b.getAttribute("data-open")));
  for (const b of document.querySelectorAll("[data-text]")) b.addEventListener("click", () => note(b.getAttribute("data-text")));
  $("search").addEventListener("submit", (e) => { e.preventDefault(); ask($("query").value.trim()); });
  $("query").addEventListener("input", () => tick("key"));
  $("still").addEventListener("click", start); $("play").addEventListener("click", start); $("keep").addEventListener("click", keep);
  $("tags").addEventListener("input", () => { const v = $("tags").value; if (v.trim()) S.tags[clip.n] = v; else delete S.tags[clip.n]; save(); });
  $("eject").addEventListener("click", stop); $("pause").addEventListener("click", pause); $("seek").addEventListener("input", () => seek(Number($("seek").value)));
  $("player").addEventListener("pointermove", () => { if (play) play.awake = 3; });
  $("refresh").addEventListener("click", checker); $("over").addEventListener("click", playOn);
  $("report").addEventListener("submit", (e) => { e.preventDefault(); judge(); });
  $("subs").addEventListener("change", () => { S.subs = $("subs").checked; save(); }); $("filter").addEventListener("change", () => { glare(!$("filter").checked); save(); }); $("glare").addEventListener("click", () => { glare(!S.glare); save(); });
  $("wipe").addEventListener("click", () => { S.session = []; if (clip) keepLabel(); strips(); save(); });
  $("again").addEventListener("click", again); $("stay").addEventListener("click", () => close("off"));
  $("sound").addEventListener("click", () => soundOn(!sound));
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (play) {
      if (e.key === "Escape") { e.preventDefault(); stop(); }
      else if (e.key === " " && !(e.target.closest && e.target.closest("button"))) { e.preventDefault(); pause(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); seek(play.t + (e.key === "ArrowLeft" ? -3 : 3)); }
      else if (e.key === "Tab") { /* focus stays in the player */ const ring = [$("pause"), $("seek"), $("eject")], i = ring.indexOf(document.activeElement); e.preventDefault(); ring[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + 3) % 3].focus(); play.awake = 3; }
      return;
    }
    if (e.key === "Escape" && stack.length) { e.preventDefault(); close(stack.at(-1)); }
  });

  load(); wall($("wall")); apply();
  if (!S.seen.length) note("first");
  window.ESCOLTA = { get S() { return S; }, get play() { return play; }, get result() { return result; }, get game() { return G; }, CLIPS, BLOCKS, THINGS, LIMIT, search, ask, open, close, note, openClip, start, step, seek, stop, judge, again, flips, moves, put, newGame, blockColour, glare, strips, checker };
})();
