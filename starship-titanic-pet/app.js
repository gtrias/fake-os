"use strict";
/* The page: what is said goes to game.js, what comes back is shown after a short wait. Nothing runs when nothing moves. */
(() => {
  const $ = (id) => document.getElementById(id), body = document.body;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const PIC = (n) => `pictures/${n}.webp`, STRIP = ["ticket", "sweet", "key", "spoon", "napkin", "tie", "chit", "lamp", "chair", "clock", "gramophone", "picture", "door", "tube-linen", "tube-galley", "tube-baggage"];
  // Parts of the room, in the 1200 by 680 pixels of the picture.
  const PART = { left: [0, 80, 540, 600], back: [200, 92, 150, 186], pomfret: [540, 170, 190, 180], tansy: [180, 490, 80, 50], barnaby: [40, 310, 360, 170], "tansy-chair": [330, 400, 100, 70], "barnaby-chair": [40, 310, 360, 170] };
  const TABS = { natter: "Natter", pockets: "Pockets", meddler: "Meddler" };
  let G, mode, page, chosen, past, pastAt, minutes;

  /* A clock of our own: test.js holds it and moves it. */
  let jobs = [], held = null, timer = 0;
  const now = () => held ?? performance.now();
  const arm = () => { clearTimeout(timer); if (held === null && jobs.length) timer = setTimeout(run, Math.max(0, jobs[0].at - now())); };
  const later = (ms, fn, tag = "") => { jobs.push({ at: now() + ms, fn, tag }); jobs.sort((a, b) => a.at - b.at); arm(); };
  const cancel = (tag) => { jobs = jobs.filter((j) => j.tag !== tag); arm(); };
  function run() { while (jobs.length && jobs[0].at <= now()) jobs.shift().fn(); arm(); }
  function step(ms) { const end = now() + ms; while (jobs.length && jobs[0].at <= end) { held = Math.max(held, jobs[0].at); jobs.shift().fn(); } held = end; }

  /* Room */
  const show = (img, name, box) => { img.hidden = !name; if (!name) return; if (img.dataset.at !== name) { img.src = PIC(name); img.dataset.at = name; } if (box) { const [x, y, w, h] = PART[box]; img.style.cssText = `left:${x / 12}%;top:${y / 6.8}%;width:${w / 12}%;height:${h / 6.8}%`; } };
  function room() {
    const { S } = G, seat = S.on.chair ? "-chair" : "";
    show($("supper"), S.won && "supper"); $("room").hidden = S.won;
    show($("left"), S.won ? S.on.chair && "left-supper-chair" : (S.guest || seat) && `left-${S.guest ? S.guest + seat : "chair"}`, "left");
    show($("back"), S.on.picture && "picture-back", "back");
    $("scene").classList.toggle("dim", S.on.lamp); $("notes").toggleAttribute("hidden", !S.on.gramophone);
    const g = $("room-guest"), at = { tansy: ["7%", "42%", "28%", "58%"], barnaby: ["3%", "46%", "32%", "54%"], "tansy-chair": ["24%", "35%", "20%", "60%"] };
    g.hidden = !S.guest; if (S.guest) { [g.style.left, g.style.top, g.style.width, g.style.height] = at[S.guest + seat] || at[S.guest]; g.dataset.who = S.guest; g.setAttribute("aria-label", `Talk to ${WHO[S.guest]}`); }
    const p = $("room-pomfret"); [p.style.left, p.style.top, p.style.width, p.style.height] = S.won ? ["64%", "40%", "19%", "38%"] : [];
    $("hour").setAttribute("transform", `rotate(${minutes / 2} 896 88)`); $("minute").setAttribute("transform", `rotate(${minutes * 6} 896 88)`);
  }
  function tick() { if (!G.S.on.clock) return; minutes--; room(); later(1000, tick, "clock"); }

  /* A mouth that moves while a line is said */
  const face = (open) => { const i = $("portrait").firstElementChild, k = Object.keys(WHO).indexOf(G.S.who); i.style.backgroundSize = "1000% 100%"; i.style.backgroundPosition = `${(4 + k * 2 + open) / 9 * 100}% 0`; };
  function mouth(who, left) {
    const S = G.S, name = who + (who !== "pomfret" && S.on.chair ? "-chair" : ""), open = left > 0 && left % 3 !== 0, cross = who === "pomfret" && S.sulk.pomfret;
    show($("mouth"), S.won ? null : open ? `talk-${name}` : cross ? "cross-pomfret" : null, name); face(open ? 1 : 0);
    if (left > 0) later(110, () => mouth(who, left - 1), "mouth");
  }
  function speak(who, text) { cancel("mouth"); SOUND.say(who, text); if (calm.matches) { mouth(who, 0); return; } mouth(who, Math.min(40, Math.ceil(text.length / 2.6))); }

  /* Talk */
  let waiting = [];
  function put({ by, text }) {
    const p = document.createElement("p"); p.className = by in WHO ? "robot-line" : by; p.textContent = by === "you" ? `- ${text}` : text; $("log").append(p);
    while ($("log").childElementCount > 120) $("log").firstElementChild.remove();
    if (by in WHO) speak(by, text); return p;
  }
  const follow = (first) => { const l = $("log"), end = l.scrollHeight - l.clientHeight; l.scrollTop = first ? Math.min(end, Math.max(0, first.offsetTop)) : end; arrows(); };
  const arrows = () => { const l = $("log"); $("log-up").classList.toggle("more", l.scrollTop > 2); $("log-down").classList.toggle("more", l.scrollTop < l.scrollHeight - l.clientHeight - 2); };
  function flush() { if (!waiting.length) return; cancel("reply"); const all = waiting; waiting = []; $("dots").hidden = true; $("say").placeholder = ""; const first = all.map(put)[0]; const l = $("log"); follow(l.scrollHeight - first.offsetTop > l.clientHeight ? first : null); update(); }
  function reply(lines, wait = 650) {
    flush(); while (lines[0] && (lines[0].by === "you" || lines[0].by === "head")) put(lines.shift()); follow();
    if (!lines.length) { update(); return; }
    waiting = lines; $("dots").hidden = !!$("say").value; $("say").placeholder = ""; later(wait, flush, "reply");
  }
  const send = () => { const t = $("say").value; $("say").value = ""; flush(); if (t.trim()) { past.push(t.trim()); pastAt = past.length; } reply(G.send(t)); };

  /* Drawers */
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const picture = (name) => { const i = document.createElement("i"); i.style.backgroundPosition = `${STRIP.indexOf(name) / 15 * 100}% 0`; return i; };
  const slot = (n, name, label, on, pick) => { const x = `calc(${15 + n * 70.2} * var(--u))`; if (!name) { const d = el("div", { className: "well slot" }); d.style.left = x; return d; } const b = el("button", { type: "button", className: "well slot full", title: label, onclick: pick }, picture(name)); b.style.left = x; b.dataset.key = name; b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", String(on)); return b; };
  const TURN = { left: '<svg viewBox="0 0 26 12"><path class="lit" d="M1.6 6.8 25 1.6v10z"/><path d="M1 6 24.4.8v10z"/></svg>', right: '<svg viewBox="0 0 26 12"><path class="lit" d="M25 6.8 1.6 1.6v10z"/><path d="M24.4 6 1 .8v10z"/></svg>' };
  const turn = (side, x, go, off) => { const b = el("button", { type: "button", className: `arrow page ${side}`, innerHTML: TURN[side], onclick: go, disabled: off }); b.style.left = `calc(${x} * var(--u))`; b.dataset.key = `page-${side}`; b.setAttribute("aria-label", side === "left" ? "Previous drawers" : "Next drawers"); return b; };
  const stamp = (id, text, act, off) => el("button", { type: "button", id, className: "stamp", onclick: act, disabled: off }, el("span", { textContent: text }));
  let word = ""; // the line under the drawers

  function pockets() {
    const { S } = G, box = $("pockets"), bag = page.pockets ? [] : S.bag; if (S.hold && !S.bag.includes(S.hold)) S.hold = null;
    const kids = Array.from({ length: 7 }, (_, n) => { const t = bag[n]; return slot(n, t, t && THINGS[t][0], t === S.hold, () => { S.hold = t; word = ""; draw(); }); });
    kids.push(turn("left", 499, () => { page.pockets = 0; draw(); }, !page.pockets), turn("right", 499, () => { page.pockets = 1; draw(); }, !!page.pockets));
    const t = S.hold; kids.push(el("p", { className: "note", textContent: word || (t ? THINGS[t][1] : page.pockets ? "More pockets. More nothing." : "Choose a thing. Then give it, or drag it to somebody in the room.") }));
    if (t) kids.push(stamp("give", t === "tie" ? "Wear" : `Give to ${WHO[S.who]}`, () => use(t)));
    box.replaceChildren(...kids);
  }
  function use(t, who) { const lines = t === "tie" && !who ? G.wear() : G.offer(t, who); SOUND.clunk(); open("natter", true); reply(lines, 250); }
  function meddler() {
    const { S } = G, box = $("meddler"), tubes = page.meddler === 1, names = Object.keys(tubes ? TUBES : GADGETS), c = chosen[page.meddler], kids = [];
    for (let n = 0; n < 6; n++) { const g = names[n]; kids.push(slot(n, g && (tubes ? `tube-${g}` : g), g && (tubes ? TUBES : GADGETS)[g][0], g === c, () => { chosen[page.meddler] = g; word = ""; draw(); })); }
    const flip = (p) => () => { page.meddler = p; word = ""; draw(); }; kids.push(turn("left", 429, flip(0), !tubes), turn("right", 429, flip(1), tubes));
    if (tubes) { const work = (op) => () => { SOUND.clunk(); word = G.tube(c, op); draw(); }; kids.push(stamp("transmit", "Transmit", work("transmit")), stamp("fetch", "Fetch", work("fetch"))); }
    else { const l = el("button", { type: "button", id: "lever", onclick: pull }, document.createElement("i")); l.setAttribute("role", "switch"); l.setAttribute("aria-checked", String(S.on[c] && c !== "door")); l.setAttribute("aria-label", `Lever: ${GADGETS[c][S.on[c] ? 2 : 1]}`); kids.push(l); }
    kids.push(el("p", { className: "note", textContent: word || (tubes ? `${TUBES[c][1]}. ${S.hold ? `In your hand: ${THINGS[S.hold][0].toLowerCase()}.` : "Fetch what is there, or transmit what you hold."}` : GADGETS[c][S.on[c] ? 2 : 1]) }));
    kids.at(-1).setAttribute("role", "status"); box.replaceChildren(...kids);
  }
  function pull() {
    flush(); const g = chosen[0], lines = G.lever(g), said = lines.findLast((l) => l.by in WHO); SOUND.clunk();
    if (g === "clock") { cancel("clock"); if (G.S.on.clock) later(1000, tick, "clock"); }
    if (g === "gramophone") SOUND.record(G.S.on.gramophone);
    for (const l of lines) put(l); follow(); word = said ? `${WHO[said.by]}: ${said.text.replace(/\n/g, " ")}` : lines[0]?.text || ""; update();
  }
  // A list that is drawn again keeps the focus: the same button, or the next one that can act.
  function draw() {
    const box = mode === "pockets" ? $("pockets") : mode === "meddler" ? $("meddler") : null; if (!box) return;
    const f = box.contains(document.activeElement) ? document.activeElement : null, key = f && (f.id || f.dataset.key); (mode === "pockets" ? pockets : meddler)();
    if (f) { const same = [...box.querySelectorAll("button:enabled")].find((b) => (b.id || b.dataset.key) === key); (same || box.querySelector("button:enabled") || $(`mode-${mode}`)).focus({ preventScroll: true }); }
  }
  const JOKES = { stairs: "The fourth drawing is only painted on. The painter was paid by the drawing.", window: "The fifth drawing is painted on too. There is no picture of what it does, so it does nothing, very neatly." };
  function open(m, focus) {
    if (JOKES[m]) { if (mode === "natter") reply([{ by: "system", text: JOKES[m] }], 0); else { word = JOKES[m]; draw(); } return; }
    if (m !== mode) { word = ""; page = { pockets: 0, meddler: 0 }; } mode = m; body.dataset.mode = m; for (const k of Object.keys(TABS)) { $(k).hidden = k !== m; $(`mode-${k}`).setAttribute("aria-pressed", String(k === m)); }
    $("tab").textContent = TABS[m]; draw(); if (m === "natter") { follow(); if (focus) $("say").focus({ preventScroll: true }); }
  }
  function call(who) { if (who === G.S.who && who !== "pomfret") who = "pomfret"; const lines = G.call(who); if (mode !== "natter") open("natter", true); reply(lines, 350); update(); }

  function dials() {
    const S = G.S, v = [S.patience[S.who] / 6, S.understood, (3 - G.missing().length) / 3];
    document.querySelectorAll("#dials polygon").forEach((n, i) => { n.style.transform = `rotate(${82 - v[i] * 130}deg)`; });
  }
  function update() {
    const S = G.S; room(); dials(); draw(); if (!jobs.some((j) => j.tag === "mouth")) mouth(S.who, 0);
    $("to").textContent = WHO[S.who]; $("portrait").title = WHO[S.who]; for (const w of ["tansy", "barnaby"]) $(`call-${w}`).setAttribute("aria-pressed", String(S.who === w));
    $("has-tie").classList.toggle("done", S.tie === "worn"); $("has-chit").classList.toggle("done", S.chit === "given"); $("has-reason").classList.toggle("done", S.reason);
    if (S.won && !body.dataset.won) { body.dataset.won = "1"; SOUND.chime(); $("goal").innerHTML = "<b>You are in to supper.</b> "; $("goal").append(`It took ${S.said} sentences.`); $("again").textContent = "Another evening"; $("clue").textContent = ""; }
  }
  function start() {
    jobs = []; clearTimeout(timer); waiting = []; G = evening(); mode = ""; page = { pockets: 0, meddler: 0 }; chosen = ["lamp", "linen"]; past = []; pastAt = 0; minutes = 7 * 60 + 52; word = ""; SOUND.record(false);
    delete body.dataset.won; $("log").replaceChildren(); $("dots").hidden = true; $("say").value = ""; $("say").placeholder = "Write to Pomfret here, and press Enter"; $("goal").innerHTML = "<b>You want supper.</b> Talk Pomfret into opening the door."; $("again").textContent = "Start again"; $("clue").textContent = "";
    put({ by: "pomfret", text: "Good evening. This is the supper room. It is closed to passengers who want supper.\nDo you want supper? I thought so. Then it is closed." });
    open("natter"); update(); $("say").focus({ preventScroll: true });
  }

  /* Hands: pointer, keys */
  $("ask").addEventListener("submit", (e) => { e.preventDefault(); send(); });
  $("say").addEventListener("input", () => { $("dots").hidden = true; });
  $("say").addEventListener("keydown", (e) => { if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return; e.preventDefault(); if (!past.length) return; pastAt = Math.max(0, Math.min(past.length, pastAt + (e.key === "ArrowUp" ? -1 : 1))); $("say").value = past[pastAt] || ""; });
  const scroll = (n) => { const l = $("log"), h = parseFloat(getComputedStyle(l).lineHeight); l.scrollTop = Math.round(l.scrollTop / h + n) * h; };
  $("log-up").onclick = () => scroll(-4); $("log-down").onclick = () => scroll(4); $("log").addEventListener("scroll", arrows, { passive: true });
  for (const b of document.querySelectorAll("[data-call]")) b.onclick = () => call(b.dataset.call);
  for (const b of document.querySelectorAll(".robot")) b.onclick = () => { const w = b.dataset.who; if (G.S.who !== w) call(w); else { if (mode !== "natter") open("natter"); $("say").focus({ preventScroll: true }); } };
  for (const b of document.querySelectorAll("#modes button")) b.onclick = () => open(b.dataset.mode);
  for (const b of document.querySelectorAll(".site-bar [data-skin]")) b.onclick = () => { body.dataset.skin = b.dataset.skin; for (const o of document.querySelectorAll(".site-bar [data-skin]")) o.setAttribute("aria-pressed", String(o === b)); };
  $("sound").onclick = async () => { const want = !SOUND.on; $("sound").setAttribute("aria-pressed", String(want)); await SOUND.toggle(want); if (want) { SOUND.clunk(); SOUND.record(G.S.on.gramophone); } };
  $("hint").onclick = () => { flush(); $("clue").textContent = G.hint(); }; $("again").onclick = start;
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const f = { F1: "natter", F2: "pockets", F3: "meddler" }[e.key], a = document.activeElement;
    if (f) { e.preventDefault(); open(f, true); if (f !== "natter") ($(f).querySelector("button:enabled") || $(`mode-${f}`)).focus({ preventScroll: true }); }
    else if (e.key === "Escape") { if (mode !== "natter") open("natter", true); else if (G.S.who !== "pomfret") call("pomfret"); }
    else if (e.key === "PageUp" || e.key === "PageDown") { if (mode === "natter") { e.preventDefault(); scroll(e.key === "PageUp" ? -4 : 4); } }
    else if (e.key.startsWith("Arrow") && a?.matches(".slot")) { const all = [...a.parentNode.querySelectorAll("button.slot")], n = all[all.indexOf(a) + (/Left|Up/.test(e.key) ? -1 : 1)]; if (n) { e.preventDefault(); n.focus(); } }
    else if (mode === "natter" && e.key.length === 1 && e.key !== " " && (a === body || a === $("log"))) $("say").focus({ preventScroll: true });
  });
  // Drag a thing out of a pocket and let it go over somebody.
  let drag = null, dragged = 0;
  $("pockets").addEventListener("pointerdown", (e) => { const s = e.target.closest("button.slot"); if (s && e.button === 0) drag = { t: s.dataset.key, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId }; });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return; if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { drag.ghost = el("div", { id: "ghost" }); drag.ghost.style.cssText = `background:#000 url(${PIC("things")}) ${STRIP.indexOf(drag.t) / 15 * 100}% 0 / 1600% 100%`; body.append(drag.ghost); }
    if (drag.ghost) { drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`; }
  });
  const letGo = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const { t, ghost } = drag; drag = null; if (!ghost) return; ghost.remove(); dragged = performance.now();
    if (e.type === "pointercancel") return; const over = document.elementFromPoint(e.clientX, e.clientY); if (!over?.closest("#scene")) return; use(t, over.closest(".robot")?.dataset.who || G.S.who);
  };
  addEventListener("pointerup", letGo); addEventListener("pointercancel", letGo);
  $("pockets").addEventListener("click", (e) => { if (performance.now() - dragged < 60) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener("resize", () => mode === "natter" && follow());

  $("dials").innerHTML = [27, 64, 101].map((y) => `<circle class="lit" cx="1.6" cy="${y + .6}" r="16.6"/><circle cx="1" cy="${y}" r="16.6"/>${Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * .3; return `<path d="M${1 + Math.cos(a) * 6} ${y + Math.sin(a) * 6}L${1 + Math.cos(a) * 15} ${y + Math.sin(a) * 15}"/>`; }).join("")}<polygon points="0,${y - 2} 14,${y} 0,${y + 2}" style="transform-origin:0 ${y}px"/>`).join("");
  start();
  addEventListener("load", () => { for (const n of ["left-tansy", "left-barnaby", "left-chair", "left-tansy-chair", "talk-pomfret", "talk-tansy", "talk-barnaby", "talk-tansy-chair", "things"]) new Image().src = PIC(n); }, { once: true });
  window.BUTTONHOLE = { get G() { return G; }, open, start, update, flush, call, use, hold() { held = performance.now(); clearTimeout(timer); }, step, get jobs() { return jobs.length; } };
})();
