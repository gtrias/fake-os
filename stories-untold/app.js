"use strict";
/* EBBTIDE: joins the story, the bench and the radio to their rooms, the keyboard, the pointer and the sound.
   Time moves only through step(), so that tests and captures can hold it. window.EBBTIDE is for them. */
(() => {
const { Game, wrap } = SLACK, { Bench, Radio, manual, MODES, CALL } = LAB, { HITS, WARP } = BENCHES, { W, H } = VIEW;
const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const media = matchMedia("(prefers-reduced-motion: reduce)"); let calm = media.matches; media.addEventListener("change", () => { calm = media.matches; dirty = true; });
/* Letters a second: replies and the visitor's own hand are measured on the trailer (12.2 to 18.5 s); the place is ours. */
const PACE = { reply: 20, place: 70, hand: 6, page: 150 }, SEAL = 4, TAPE = 7.4, KEY = "ebbtide";

const canvas = $("glass"), stage = $("stage"), line = $("line"), word = $("word");
let view, dirty = true, held = false, saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* no storage: a visit without memory */ }
const G = {
  t: 0, scene: "tv", game: new Game(saved.game), bench: new Bench(saved.bench), radio: new Radio(saved.radio), lean: true, back: 0, cam: null, camTo: null,
  mix: 1, clock: "", power: 1, flash: 0, ring: 0, jolt: 0,
  tv: { mode: "tape", t: 0, second: false }, say: { place: 0, pages: [], at: 0, n: 1e9, hold: 0, ev: [], own: "", figure: 0, shake: 0 },
  book: { page: -1, t: 0 }, box: { hit: 0, press: 0, red: 0, knock: 0, key: "", after: 0 }, air: { sent: 0, stage: "", t: 0, note: "", back: "" },
};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ game: G.game.save(), bench: G.bench, radio: G.radio })); } catch { /* the same */ } };
const say = (text) => { const p = document.createElement("p"); p.textContent = text; $("said").append(p); while ($("said").children.length > 12) $("said").firstChild.remove(); };

/* ---- things that happen later ---- */
let plans = [];
const later = (s, f) => { plans.push({ at: G.t + s, f }); }, during = (s, f) => { const from = G.t; const go = () => { const k = Math.min(1, (G.t - from) / s); f(k); dirty = true; if (k < 1) plans.push({ at: G.t, f: go }); }; go(); };
const settle = () => { while (plans.length) { const p = plans.sort((a, b) => a.at - b.at).shift(); G.t = Math.max(G.t, p.at) + .05; p.f(); } };

/* ---- the television ---- */
const story = () => G.game.s, ready = () => G.tv.mode === "story" && G.say.at >= G.say.pages.length && G.say.place >= G.game.text.length;
const mode = (m, more = {}) => { G.tv = { mode: m, t: 0, second: false, ...more }; dirty = true; };
function boot(second = false) { G.say.pages = []; G.say.at = 0; mode("tape", { second }); if (!calm) { during(.8, (k) => { G.flash = 1 - k; }); } sound.tape(true); label(); }
function begin() { sound.tape(false); mode("story"); G.say.place = 0; const r = G.game.room; G.clock = r.clock; label(); say(G.game.text); }
function label() { $("ask").querySelector("label").textContent = G.tv.mode === "story" ? "What do you do?" : "Loading. Any key goes on."; }
function enter(text) {
  const s = G.say; flush(); const r = G.game.enter(text);
  s.pages = r.say; s.at = 0; s.n = 0; s.hold = 0; s.own = ""; s.ev = r.ev.filter((e) => e !== "room"); if (r.ev.includes("room")) { s.place = 0; if (!r.ev.includes("tvoff")) say(G.game.text); }
  r.say.forEach(say); keep(); dirty = true; if (!s.pages.length) happen();
  return r;
}
/* one page further: whole at once, then the next */
function onward() { const s = G.say; if (s.place < G.game.text.length) { s.place = 1e9; } if (s.at < s.pages.length) { if (s.n < s.pages[s.at].length) s.n = 1e9; else turn(); } dirty = true; }
function turn() { const s = G.say; s.at++; s.hold = 0; if (s.at < s.pages.length) s.n = 0; else happen(); }
function flush() { const s = G.say; s.place = 1e9; if (s.at < s.pages.length) { s.at = s.pages.length; happen(); } if (G.tv.mode === "tape") begin(); s.place = 1e9; }
const lookUp = (seconds, eye = "lamp") => { G.eye = eye; G.back = Math.max(G.back, G.t + seconds); aim(); };

function happen() { const ev = G.say.ev; G.say.ev = []; for (const e of ev) (EVENTS[e] ?? (() => {}))(); follow(); }
/* the room as the story has left it; events may take their time to get there */
function follow() { const r = G.game.room; if (!G.busyClock) G.clock = r.clock; if (!G.busyLamp) G.mix = r.dark ? 0 : 1; $("phone").hidden = !(story().box === "carried" && !story().end); dirty = true; }
const EVENTS = {
  lampout() {
    lookUp(4.4); G.busyLamp = G.busyClock = true; const end = () => { G.mix = 0; G.busyLamp = false; sound.click(); }; shake();
    if (calm) end(); else { later(.9, () => { G.mix = .4; dirty = true; }); later(1.05, () => { G.mix = 1; dirty = true; }); later(1.7, end); }
    later(1.7, () => { G.clock = ""; dirty = true; }); later(2.6, () => { G.busyClock = false; follow(); });
  },
  ring() { lookUp(3, "phone"); },
  typing() { const s = G.say, text = G.game.s.room === "office" ? "do not look round" : "who is there"; if (calm) { s.own = text; later(3, () => { s.own = ""; dirty = true; }); return; } during(text.length / PACE.hand + 1.4, (k) => { const n = Math.floor(k * (text.length + 1.4 * PACE.hand)); if (line.value) { s.own = ""; return; } s.own = text.slice(0, n); if (Math.floor(n) !== G.lastKey) { G.lastKey = n; if (n <= text.length) sound.key(); } if (k === 1) s.own = ""; }); },
  clockrun() { if (calm) return; G.busyClock = true; const [h, m] = (G.clock || "00:00").split(":").map(Number), from = h * 60 + m, to = 23 * 60 + 40; during(2.6, (k) => { const v = Math.round(from + (to - from) * k * k); G.clock = `${String(v / 60 | 0).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`; if (k === 1) { G.busyClock = false; follow(); } }); },
  figure() { const s = G.say; if (calm) { s.figure = 1; later(4, () => { s.figure = 0; dirty = true; }); return; } during(6.5, (k) => { s.figure = Math.min(1, k * 4, (1 - k) * 5); }); },
  touch() { EVENTS.figure(); if (!calm) during(.7, (k) => { G.power = 1 - .5 * Math.sin(k * Math.PI); }); },
  knock() { for (const at of [.2, .55, .9]) later(at, () => { sound.knock(); if (!calm) during(.18, (k) => { G.jolt = Math.sin(k * Math.PI) * 5; }); }); },
  bell() { sound.bell(); shake(); },
  tvoff() {
    lookUp(9, "tv"); sound.click(); if (calm) { boot(true); later(2, begin); return; }
    mode("closing"); during(.6, (k) => { G.tv.k = k; }); later(.6, () => { G.power = .25; mode("dead"); }); later(3, () => { G.power = 1; mode("white"); during(.8, (k) => { G.flash = .3 * (1 - k); }); }); later(3.8, () => { mode("dead"); }); later(5, () => boot(true));
  },
  handover() { lookUp(1e9, "phone"); },
  restart() { calmDown(); G.bench = new Bench(); G.radio = new Radio(); G.book.page = -1; G.air = { sent: 0, stage: "", t: 0, note: "", back: "" }; benchDeck(); radioDeck(); keep(); aim(); boot(); },
  undo() { calmDown(); aim(); },
  pickup() { G.back = 0; const s = G.say; s.pages = ["\"Thank you for signing for it. Bring it to the bench. The manual is in the green computer. Read it first.\""]; s.at = 0; s.n = 0; s.hold = 0; say(s.pages[0]); s.ev = ["bench"]; },
  bench() { later(.6, () => { if (G.scene === "tv") go("manual"); }); },
};
/* whatever was still going to happen does not */
function calmDown() { plans = []; G.busyLamp = G.busyClock = false; Object.assign(G, { back: 0, flash: 0, power: 1, jolt: 0 }); Object.assign(G.say, { own: "", figure: 0, shake: 0 }); }
const shake = () => { if (!calm) during(1, (k) => { G.say.shake = (1 - k) * (Math.floor(k * 12) % 2 ? 1 : .4); }); };

function submit(text) {
  if (G.tv.mode === "tape") { begin(); if (!text.trim()) return; }
  if (G.tv.mode !== "story") return;
  if (!text.trim()) { if (ready()) enter(""); else onward(); return; }
  flush(); if (G.tv.mode !== "story") return; // the last reply had something to finish first
  enter(text); sound.click(); line.value = "";
}
$("ask").addEventListener("submit", (e) => { e.preventDefault(); submit(line.value); });
line.addEventListener("input", () => { G.say.own = ""; sound.key(); dirty = true; });
line.addEventListener("keydown", (e) => { if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { if (G.tv.mode !== "story") { e.preventDefault(); if (G.tv.mode === "tape") begin(); } else if (!ready()) onward(); } });
$("words").addEventListener("click", (e) => { const b = e.target.closest("[data-line]"); if (b) submit(b.dataset.line); });
$("phone").addEventListener("click", () => { submit("answer the telephone"); line.focus({ preventScroll: true }); });
$("lean").addEventListener("click", () => { G.lean = !G.lean; if (G.lean) G.back = 0; $("lean").setAttribute("aria-pressed", String(G.lean)); aim(); });

/* ---- the manual ---- */
function open(page) { G.book = { page, t: 0 }; all("[data-page]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.page === page))); if (page >= 0) { const m = manual(page, G.bench.stage); say([m.title, ...(m.lines ?? [m.why, ...m.steps]), m.result ?? ""].filter(Boolean).join(" ")); sound.click(); } dirty = true; }
$("deck-manual").addEventListener("click", (e) => { const b = e.target.closest("[data-page]"); if (b) open(+b.dataset.page); });
$("to-bench").addEventListener("click", () => go("bench"));
function manualKey(key) { const p = G.book.page; if (/^[0-3]$/.test(key)) open(+key); else if (key === "ArrowRight" || key === "PageDown") open(Math.min(3, p + 1)); else if (key === "ArrowLeft" || key === "PageUp") open(Math.max(0, p - 1)); else if (key === "Enter" || key === " ") { if (p < 0) open(0); else if (p === 0 && !G.bench.over) open(G.bench.stage + 1); else go("bench"); } else return false; return true; }

/* ---- the bench ---- */
function benchDeck() {
  const b = G.bench, press = (id, on) => $(id).setAttribute("aria-pressed", String(on)); press("camera", b.camera); press("gen", b.gen); press("amp", b.amp); press("laser", b.laser);
  all("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.view === b.view))); all("[data-wave]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.wave === b.wave)));
  $("freq").value = b.freq; $("freq-out").textContent = `${b.freq} Hz`; $("level").value = b.level; $("level-out").textContent = b.level; if ($("nm").value !== b.nm) $("nm").value = b.nm; $("nm").disabled = !b.laser;
  $("charge-out").textContent = b.charge >= 1 ? "READY" : b.charging ? "charging" : "empty"; $("to-radio").hidden = !b.over; dirty = true;
}
const tell = (text) => { $("bench-say").textContent = text; say(text); };
function use(what, value) {
  const b = G.bench; sound.click();
  if (what === "camera" || what === "gen" || what === "amp" || what === "laser") b[what] = !b[what]; else if (what === "charge") { if (b.charge < 1) b.charging = true; } else if (what === "key") { b.key(value); G.box.key = value; later(.15, () => { G.box.key = ""; dirty = true; }); } else if (what === "nm") b.nm = b.laser ? String(value).replace(/\D/g, "").slice(0, 3) : b.nm; else if (what === "run") return run(); else b[what] = clamp(value, ...{ view: [0, 2], wave: [0, 2], freq: [30, 60], level: [0, 10] }[what]);
  if (/^(Nothing|Now)/.test($("bench-say").textContent)) $("bench-say").textContent = b.missing ? `Now: ${b.missing}.` : "All as the manual says. Press the green button.";
  sound.tone(); benchDeck(); keep();
}
function run() {
  const r = G.bench.press(), x = G.box; during(.35, (k) => { x.press = 1 - k; }); benchDeck(); keep();
  if (!r.ok) { tell(r.say[0]); return; }
  x.after = r.test; tell(r.say[0]); r.say.slice(1).forEach((t, i) => later(3 + i * 3, () => tell(t)));
  if (r.test === 1) { if (!calm) during(.5, (k) => { x.hit = Math.sin(k * Math.PI); }); for (const at of [1.2, 1.8, 2.4]) later(at, () => { sound.knock(); if (!calm) during(.45, (k) => { x.knock = k < 1 ? k + .05 : 0; }); }); }
  if (r.test === 2) { sound.bell(); if (!calm) during(.7, (k) => { G.flash = .5 * (1 - k); }); }
  if (r.test === 3) { sound.hum(3); during(calm ? .01 : 1.6, (k) => { x.red = k; }); later(6, () => during(calm ? .01 : 2, (k) => { x.red = 1 - k; })); }
}
for (const id of ["camera", "gen", "amp", "laser", "charge", "run"]) $(id).addEventListener("click", () => use(id));
all("[data-view]").forEach((b) => b.addEventListener("click", () => use("view", +b.dataset.view))); all("[data-wave]").forEach((b) => b.addEventListener("click", () => use("wave", +b.dataset.wave)));
for (const id of ["freq", "level", "nm"]) $(id).addEventListener("input", () => use(id, id === "nm" ? $(id).value : +$(id).value));
$("to-manual").addEventListener("click", () => { go("manual"); open(G.bench.over ? 0 : G.bench.stage + 1); }); $("to-radio").addEventListener("click", () => go("radio"));

/* ---- the radio ---- */
MODES.forEach((m, i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.mode = m; b.textContent = m; b.addEventListener("click", () => tuneTo({ mode: MODES[i] })); $("modes").append(b); });
function radioDeck() {
  const r = G.radio; all("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === r.mode))); $("khz").value = r.khz; $("khz-out").textContent = `${r.khz} kHz`;
  const name = !r.open ? "Code" : r.found && !r.sent ? "Message" : ""; $("send").hidden = !name; $("word-name").textContent = name; $("word-go").textContent = r.open ? "Send" : "Enter"; word.inputMode = r.open ? "text" : "numeric";
  $("radio-say").textContent = !r.open ? G.air.note || "The terminal wants a code. The note on it says: code = last boat, 23:40." : r.sent ? "The message is on its way." : r.found ? "She hears you. Write anything, and send it." : `Find the boat: ${r.says.toLowerCase()}. The note says: her radio, 1640 AM.`; dirty = true;
}
function tuneTo({ mode: m, khz }) { const r = G.radio, was = r.found; if (r.sent) return; if (m) r.mode = m; if (khz !== undefined) r.tune(khz); sound.click(); sound.air(); if (r.found && !was) { G.air.t = 0; say(CALL.join(" ")); aim("glass"); } radioDeck(); keep(); }
$("khz").addEventListener("input", () => tuneTo({ khz: +$("khz").value })); all("[data-tune]").forEach((b) => b.addEventListener("click", () => tuneTo({ khz: G.radio.khz + +b.dataset.tune })));
word.addEventListener("input", () => { sound.key(); dirty = true; });
$("send").addEventListener("submit", (e) => {
  e.preventDefault(); const r = G.radio, text = word.value.trim(); if (!text) return;
  if (!r.open) { word.value = ""; if (r.code(text)) { G.air.note = ""; sound.bell(); say("Code accepted. Find the boat."); } else { G.air.note = r.tries > 2 ? "Not that. The last boat is at 23:40: 2340." : "Not that. Look at the note: the hour of the last boat, four figures."; say(G.air.note); } radioDeck(); aim(r.open ? "receiver" : "glass"); if (r.open) document.querySelector("[data-mode='AM']").focus({ preventScroll: true }); keep(); return; }
  if (!r.found || r.sent) return;
  r.sent = text.toUpperCase().slice(0, 40); word.value = ""; keep(); send();
});
function send() {
  const r = G.radio; G.air.stage = "sending"; radioDeck(); aim("glass"); say("Sending."); sound.hum(5);
  during(calm ? .5 : 6, (k) => { G.air.sent = k; if (k === 1) { G.air.stage = "heard"; say("The boat has heard you. She is coming in."); later(4, arrive); } });
}
function arrive() {
  const s = story(), told = s.box === "carried" && !s.end;
  if (!told) { G.air.stage = "in"; $("radio-say").textContent = s.end ? "The boat is in." : "The boat is in. How it began is on the television."; dirty = true; return; }
  G.game.finish(G.radio.sent); keep(); G.busyLamp = true; G.mix = 0; go("tv"); G.say.pages = ["Somebody steps off, goes past you into the office, and sits down at the desk. A light comes on.", `THE END, in ${s.turns} turns. RESTART begins again.`]; G.say.at = 0; G.say.n = 0; G.say.ev = ["light"]; G.say.place = 0; say(G.game.text); G.say.pages.forEach(say); G.back = G.t + 2.2; aim();
}
EVENTS.light = () => { lookUp(7); const end = () => { G.busyLamp = false; follow(); sound.click(); }; if (calm) end(); else later(1.4, end); };

/* ---- where the visitor is ---- */
const NAMES = { tv: "A table with an old television, a lamp, a telephone and a small black computer", manual: "A computer with a green screen: the manual", bench: "A bench with a steel vault, a monitor and instruments", radio: "A terminal and a radio receiver by a window" };
function go(scene) {
  if (!NAMES[scene]) return; G.scene = scene; document.body.dataset.scene = scene; loadRoom(scene); for (const n of Object.keys(NAMES)) { $(`deck-${n}`).hidden = n !== scene; $(`tab-${n}`).setAttribute("aria-selected", String(n === scene)); }
  canvas.setAttribute("aria-label", NAMES[scene]); G.part = ""; G.cam = null; sigs = {}; sound.tone(); sound.air();
  if (scene === "manual") { if (G.book.page < 0) G.book.t = 0; $("deck-manual").querySelector("[aria-pressed='true']")?.focus({ preventScroll: true }); if (G.book.page >= 0) open(G.book.page); }
  if (scene === "bench") { benchDeck(); if (!$("bench-say").textContent) $("bench-say").textContent = "One box, in the vault. The manual says what to do with it."; $("camera").focus({ preventScroll: true }); }
  if (scene === "radio") { if (G.radio.sent && G.air.stage !== "sending" && !story().end) { G.radio.sent = ""; G.air.stage = ""; } radioDeck(); (G.radio.open ? $("khz") : word).focus({ preventScroll: true }); }
  if (scene === "tv") { follow(); line.focus({ preventScroll: true }); }
  aim(); scrollTo(0, 0);
}
for (const n of Object.keys(NAMES)) $(`tab-${n}`).addEventListener("click", () => go(n));
addEventListener("keydown", (e) => {
  const f = { F1: "tv", F2: "manual", F3: "bench", F4: "radio" }[e.key]; if (f) { e.preventDefault(); go(f); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return; const at = document.activeElement, free = !at || at === document.body || at === canvas;
  if (G.scene === "tv" && free && (e.key.length === 1 || e.key === "Enter")) { line.focus({ preventScroll: true }); if (G.tv.mode === "tape") { e.preventDefault(); begin(); } else if (e.key === "Enter") submit(line.value); }
  if (G.scene === "manual" && !at?.closest?.(".site-bar, summary") && !(at?.closest?.("button") && (e.key === "Enter" || e.key === " ") && at.id === "to-bench") && manualKey(e.key)) e.preventDefault();
});

/* what the camera looks at: the whole room, or a part of it */
const PARTS = {
  tv: { lean: [52, 92, 800, 600], narrow: [118, 186, 570, 482], lamp: [480, 70, 830, 700], phone: [1180, 20, 740, 700], tv: [0, 60, 900, 756] }, manual: { lean: [900, 0, 1000, 640], narrow: [1030, 6, 732, 572] },
  bench: { monitor: [1290, 0, 480, 408], generator: [1290, 400, 456, 230], amplifier: [1748, 340, 172, 280], laser: [1270, 618, 650, 198], charger: [20, 540, 620, 268], vault: [380, 0, 900, 816] }, radio: { glass: [212, 30, 800, 530], receiver: [1046, 256, 850, 456] },
};
function frame() {
  const a = canvas.width / canvas.height, narrow = stage.clientWidth < 700, p = PARTS[G.scene]; let r = [0, 0, W, H];
  if (G.scene === "tv" || G.scene === "manual") { if (G.scene === "manual" || (G.lean && G.t >= G.back)) r = narrow ? p.narrow : p.lean; else if (narrow && G.t < G.back) r = p[G.eye] ?? r; } else if (narrow) r = p[G.part || (G.scene === "bench" ? "monitor" : "glass")] ?? r;
  let [x, y, w, h] = r; const cx = x + w / 2, cy = y + h / 2; if (w / h < a) w = h * a; else h = w / a;
  x = cx - w / 2; y = cy - h / 2; x = w >= W ? (W - w) / 2 : clamp(x, 0, W - w); y = h >= H ? (H - h) / 2 : clamp(y, 0, H - h); return [x, y, w, h];
}
function aim(part) { if (part !== undefined) G.part = part; G.camTo = frame(); if (calm || !G.cam) G.cam = [...G.camTo]; dirty = true; }
for (const f of all("[data-part]")) f.addEventListener("focusin", () => aim(f.dataset.part === "radio" ? "receiver" : f.dataset.part)); word.addEventListener("focus", () => { if (G.scene === "radio") aim("glass"); });

/* ---- the pointer in the picture ---- */
const point = (e) => { const r = canvas.getBoundingClientRect(), c = G.cam; return [c[0] + (e.clientX - r.left) / r.width * c[2], c[1] + (e.clientY - r.top) / r.height * c[3]]; };
const hit = ([x, y]) => HITS[G.scene].find(([, a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h)?.[0] ?? "";
let drag = null;
canvas.addEventListener("pointerdown", (e) => {
  const at = point(e), what = hit(at); if (e.button) return; e.preventDefault();
  if (G.scene === "tv") {
    line.focus({ preventScroll: true }); if (G.tv.mode === "tape") return begin(); if (G.tv.mode !== "story") return;
    if (what === "phone") submit("answer the telephone"); else if (what === "power") { if (story().room === "office" && !story().off) submit("turn off the television"); else { G.power = G.power < .5 ? 1 : .12; sound.click(); dirty = true; } } else if (!ready()) onward();
  } else if (G.scene === "manual") manualKey("Enter");
  else if (G.scene === "bench") {
    const m = /^(view|wave|key)(.)$/.exec(what); if (m) use(m[1], m[1] === "key" ? m[2] : +m[2]); else if (what === "freq" || what === "level") drag = { what, x: at[0], v: G.bench[what], moved: false, side: at[0] < (what === "freq" ? 1641 : 1859) ? -1 : 1 }; else if (what) use(what);
  } else { const m = /^(tune|mode)(.+)$/.exec(what); if (m?.[1] === "tune") tuneTo({ khz: G.radio.khz + +m[2] }); else if (m) tuneTo({ mode: MODES[+m[2]] }); else if (what === "dial") drag = { what: "khz", x: at[0], v: G.radio.khz, moved: false, side: at[0] < 1648 ? -1 : 1 }; else if (!$("send").hidden) word.focus({ preventScroll: true }); }
  if (drag) canvas.setPointerCapture?.(e.pointerId);
});
const turnTo = (v) => (drag.what === "khz" ? tuneTo({ khz: v }) : use(drag.what, v));
canvas.addEventListener("pointermove", (e) => { const at = point(e); if (drag) { const v = drag.v + Math.round((at[0] - drag.x) / (drag.what === "level" ? 9 : 5)); if (v !== drag.last) { drag.last = v; drag.moved ||= v !== drag.v; if (drag.moved) turnTo(v); } } else canvas.style.cursor = hit(at) ? "pointer" : ""; });
canvas.addEventListener("pointerup", () => { if (drag && !drag.moved) turnTo(drag.v + drag.side); drag = null; }); canvas.addEventListener("pointercancel", () => { drag = null; });

/* ---- sound: made here, off until asked for ---- */
const sound = (() => {
  let ac, out, on = false, loops = {};
  const osc = (type, f, t0, t1, v, to) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t + t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t + t1); g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + t0); g.gain.linearRampToValueAtTime(v, t + t0 + .006); g.gain.exponentialRampToValueAtTime(.0001, t + t1); o.connect(g).connect(out); o.start(t + t0); o.stop(t + t1 + .02); };
  const noise = (len, f, v) => { const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = len >= 1; q.type = "bandpass"; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(out); if (!s.loop) g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + len); s.start(); return { stop: () => s.stop(), gain: g.gain }; };
  const loop = (name, make) => { loops[name]?.stop(); delete loops[name]; if (on && make) loops[name] = make(); };
  const tone = (type, f, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(out); o.start(); return { stop: () => o.stop(), gain: g.gain }; };
  const S = {
    toggle() { on = !on; if (on && !ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (on) ac.resume(); loop("hum", () => tone("triangle", 100, .012)); S.tone(); S.air(); S.tape(G.tv.mode === "tape"); return on; },
    key() { if (on) noise(.03, 1900, .12); }, click() { if (on) { noise(.03, 700, .3); } }, knock() { if (on) osc("sine", 120, 0, .16, .5, 55); },
    bell() { if (on) for (const [f, v] of [[523, .16], [1245, .08], [1830, .04]]) osc("sine", f, 0, 3.2, v); },
    phone() { if (on) for (let i = 0; i < 20; i++) osc("sine", i % 2 ? 1180 : 940, i * .05, i * .05 + .06, .07); },
    hum(s) { if (on) osc("sawtooth", 48, 0, s, .06, 96); },
    tape(play) { loop("tape", play && on && G.scene === "tv" ? () => { const a = tone("square", 810, .018), lfo = ac.createOscillator(), g = ac.createGain(); lfo.type = "square"; lfo.frequency.value = 23; g.gain.value = .014; lfo.connect(g).connect(a.gain); lfo.start(); return { stop() { a.stop(); lfo.stop(); } }; } : null); },
    tone() { loop("tone", G.scene === "bench" && G.bench.gen && ac ? () => tone(["square", "sine", "triangle"][G.bench.wave], G.bench.freq * 2, G.bench.amp ? .02 + G.bench.level * .008 : .02) : null); },
    air() { loop("air", G.scene === "radio" && ac ? () => noise(1, 1500, .05 * (1 - G.radio.signal * .7)) : null); loop("boat", G.scene === "radio" && G.radio.signal && ac ? () => tone("sine", 400 + Math.abs(G.radio.khz - LAB.BOAT) * 60, .02 * G.radio.signal) : null); },
  };
  return S;
})();
$("sound").addEventListener("click", () => $("sound").setAttribute("aria-pressed", String(sound.toggle())));

/* ---- pictures ---- */
const live = SCREENS.sheet(W, H), flat = { tv: SCREENS.sheet(1440, 1100), manual: SCREENS.sheet(1280, 960), bench: SCREENS.sheet(960, 720), radio: SCREENS.sheet(1200, 900) };
const PAINT = { tv: (k) => [ROOMS.tv(k, true), ROOMS.tv(k, false)], manual: (k) => [BENCHES.green(k)], bench: (k) => [BENCHES.bench(k)], radio: (k) => [BENCHES.radio(k)] }, rooms = {};
let sigs = {};
function loadRoom(scene) { rooms[scene] ??= PAINT[scene](Math.min(stage.clientWidth * (devicePixelRatio || 1), 4000) > 1100 ? 1.5 : 1); view.put("roomA", rooms[scene][0]); view.put("roomB", rooms[scene].at(-1)); }
/* redraw a picture only when what it shows has changed */
const fresh = (name, state, paint, g) => { const sig = JSON.stringify(state); if (sigs[name] === sig) return; sigs[name] = sig; paint(); view.put(name, g.canvas); };

function tape(t, second) { // seconds since the tape began -> what is on the glass (trailer 2.3 to 9.7 s; second start, 25.5 to 28.7 s)
  if (calm) return { bands: "red", drift: 0, lines: 176, full: 176, colour: second ? 0 : 9999, broken: second, scrawl: second ? 1 : 0 };
  const run = (a, b) => clamp((t - a) / (b - a), 0, 1), d = Math.floor(t * 9) / 9;
  if (second) return { bands: t < .3 ? "plain" : t < .9 ? "red" : t < 1.3 ? "wide" : t < 2.2 ? "brick" : "wide", drift: d * .4 % 1, lines: Math.floor(run(.8, 2.1) * 176), full: Math.floor(run(2, 2.5) * 176), colour: 0, broken: true, scrawl: Math.round(run(2.2, 3.1) * 22) / 22 };
  return { bands: t < .9 ? "red" : t < 3.5 ? "wide" : t < 5.1 ? "brick" : t < 7.3 ? "wide" : "red", drift: d * .4 % 1, lines: Math.floor(run(1.5, 4.5) * 176), full: Math.floor(run(4.5, 5.2) * 176), colour: Math.floor(run(6.7, TAPE) * 23) * 30, broken: false, scrawl: 0 };
}
function paint() {
  const w = WARP[G.scene], tick = calm ? 0 : Math.floor(G.t * 2) % 2;
  if (G.scene === "tv") {
    const s = G.say, m = G.tv, r = G.game.room, g = flat.tv; let st;
    if (m.mode === "story") { const page = s.pages.length ? wrap(s.pages[Math.min(s.at, s.pages.length - 1)]) : []; let left = s.at < s.pages.length ? Math.floor(s.n) : 1e9; const reply = page.map((l) => { const x = l.slice(0, Math.max(0, left)); left -= l.length + 1; return x; });
      st = { place: G.game.text.slice(0, Math.floor(s.place)), reply, wait: !ready() && !s.own, input: line.value || s.own, caret: tick === 0, figure: Math.round(s.figure * 20) / 20, shake: Math.round(s.shake * 10) / 10 }; fresh("screen", st, () => SCREENS.story(g, st), g); }
    else if (m.mode === "tape") { st = tape(m.t, m.second); fresh("screen", st, () => SCREENS.tape(g, st), g); }
    else fresh("screen", [m.mode, m.mode === "closing" ? G.tv.k : 0], () => (m.mode === "closing" ? SCREENS.closing(g, G.tv.k ?? 0) : SCREENS[m.mode](g)), g);
    const lv = { clock: G.clock, photo: r.photo, dark: G.mix < .5, ring: Math.round(G.ring * 8) / 8 }; fresh("live", lv, () => SCREENS.tvLive(live, lv), live);
  } else if (G.scene === "manual") {
    const b = G.book, st = b.page < 0 ? { seal: calm ? 1 : Math.min(1, Math.round(b.t / SEAL * 60) / 60) } : { manual: manual(b.page, G.bench.stage), typed: calm ? 1e9 : Math.floor(b.t * PACE.page) }; if (st.typed > 900) st.typed = 1e9;
    fresh("screen", st, () => BENCHES.page(flat.manual, st), flat.manual); fresh("live", 0, () => live.clearRect(0, 0, W, H), live);
  } else if (G.scene === "bench") {
    const b = G.bench, x = G.box, moving = !calm && b.camera && b.shake > 0; fresh("live", [b, x, b.missing], () => BENCHES.benchLive(live, b, x), live);
    fresh("screen", [b.camera, b.view, b.stage, b.charge >= 1, b.shake, x.after, x.knock, moving && Math.floor(G.t * 20)], () => BENCHES.boxView(flat.bench, b, { t: calm ? 1.3 : Math.floor(G.t * 20) / 20, still: calm, after: x.after, knock: x.knock }), flat.bench);
  } else {
    const r = G.radio, a = G.air; fresh("live", [r.mode, r.khz, r.open, !calm && Math.floor(G.t * 6)], () => BENCHES.radioLive(live, r, G.t, calm), live); let st;
    if (!r.open) st = { screen: "code", text: word.value, caret: tick === 0, note: a.note ? "NOT THAT. LOOK AT THE NOTE" : "" };
    else if (a.stage === "sending") st = { title: "SENDING", label: "PROGRESS", bar: Math.round(a.sent * 60) / 60, line: a.sent < .3 ? "WARMING UP..." : "ONE LETTER AT A TIME...", body: ["", "", r.sent.slice(0, Math.floor(clamp((a.sent - .3) / .65, 0, 1) * r.sent.length))] };
    else if (r.sent) st = { title: a.stage === "in" ? "THE BOAT IS IN" : "HEARD", label: "FROM", value: "THE HALCYON", line: "ANSWER", body: ["", "WE HAVE IT. WE ARE COMING IN.", "", `"${r.sent}"`] };
    else if (r.found) { let left = calm ? 1e9 : Math.floor(a.t * PACE.reply); st = { title: "THE HALCYON", label: "VOICE", value: `AM ${r.khz}`, line: "SHE IS WAITING FOR YOU", body: [...CALL.map((l) => { const t = l.slice(0, Math.max(0, left)); left -= l.length; return t; }), "", `> ${word.value.toUpperCase()}${tick ? "" : "_"}`] }; }
    else st = { title: "LISTENING", label: "TUNED TO", value: `${r.mode} ${r.khz}`, line: r.says, body: ["", "THE NOTE SAYS WHERE SHE IS.", "SET THE MODE, THEN TURN THE TUNER."] };
    fresh("screen", st, () => BENCHES.terminal(flat.radio, st), flat.radio);
  }
  const c = G.cam; view.draw({ warp: w, cam: [c[0], c[1] + G.jolt, c[2], c[3]], mix: G.scene === "tv" ? G.mix : 1, time: calm ? 0 : G.t % 600, power: G.scene === "bench" ? 1 : G.power, flash: G.flash });
}

/* ---- time ---- */
function step(dt) {
  G.t += dt; const due = plans.filter((p) => p.at <= G.t); plans = plans.filter((p) => p.at > G.t); for (const p of due.sort((a, b) => a.at - b.at)) p.f();
  if (G.cam && G.camTo) { if (G.back && G.t >= G.back) { G.back = 0; aim(); } const k = calm ? 1 : 1 - Math.exp(-dt * 4.2); let far = 0; G.cam = G.cam.map((v, i) => { const d = G.camTo[i] - v; far = Math.max(far, Math.abs(d)); return Math.abs(d) < .3 ? G.camTo[i] : v + d * k; }); if (far > .3) dirty = true; }
  if (G.scene === "tv") {
    G.tv.t += dt; const s = G.say;
    if (G.tv.mode === "tape" && G.tv.t > (G.tv.second ? 3.8 : TAPE + 2.6)) begin();
    if (G.tv.mode === "story") {
      const text = G.game.text; if (s.place < text.length) { s.place = calm ? 1e9 : s.place + dt * PACE.place; dirty = true; }
      else if (s.at < s.pages.length) { const p = s.pages[s.at]; if (s.n < p.length) { const was = Math.floor(s.n); s.n = calm ? 1e9 : s.n + dt * PACE.reply; if (Math.floor(s.n) !== was) dirty = true; } else if ((s.hold += dt) > (s.at < s.pages.length - 1 ? 1.1 + p.length / 60 : .25)) turn(); dirty = true; }
    }
    const beat = G.game.room.ringing && G.tv.mode === "story" ? G.t % 3 : 9; if (beat < dt * 1.01) sound.phone(); G.ring = beat < 1.1 ? (calm ? .8 : .45 + .55 * Math.abs(Math.sin(G.t * 9))) : G.game.room.ringing && calm ? .8 : 0;
  } else if (G.scene === "manual") { G.book.t += dt; if (G.book.page < 0 && G.book.t > SEAL + 2.4) open(0); }
  else if (G.scene === "bench") { if (G.bench.tick(dt)) { tell("The lamp unit is READY."); benchDeck(); keep(); } if (G.bench.charging) dirty = true; }
  else G.air.t += dt;
}
let before = 0, drawn = 0, slow = 0, fine = 1, rate = 1;
function tick(now) {
  requestAnimationFrame(tick); if (held) return; const gap = (now - before) / 1000 || 0, dt = Math.min(.25, gap); before = now; for (let i = 0; i < rate; i++) step(dt);
  /* a computer that cannot keep up gets a smaller picture, not a slower story */
  if (drawn === before - gap * 1000 && gap < 1) { slow = slow * .85 + gap * .15; if (slow > .07 && fine === 1) { fine = .72; slow = 0; size(); } }
  if (dirty || (!calm && now - drawn > 80)) { dirty = false; drawn = now; paint(); }
}
function size() { const k = Math.min(devicePixelRatio || 1, 2), w = stage.clientWidth, h = stage.clientHeight, s = Math.min(k, Math.sqrt(2.6e6 / (w * h || 1))) * fine; canvas.width = Math.max(1, Math.round(w * s)); canvas.height = Math.max(1, Math.round(h * s)); G.cam = null; aim(); if (held) paint(); }

view = VIEW.View(canvas); view.lost = () => { sigs = {}; loadRoom(G.scene); dirty = true; };
G.clock = G.game.room.clock; G.mix = G.game.room.dark ? 0 : 1; if (story().box === "carried" && !story().end) { G.back = 1e9; G.eye = "phone"; }
go("tv"); benchDeck(); radioDeck(); size(); new ResizeObserver(size).observe(stage); boot();
requestAnimationFrame(tick);

globalThis.EBBTIDE = { G, go, step, paint, enter, submit, open, use, tuneTo, begin, boot, settle, aim, ready, tape, send, EVENTS, point: (x, y) => { const r = canvas.getBoundingClientRect(), c = G.cam; return [r.left + (x - c[0]) / c[2] * r.width, r.top + (y - c[1]) / c[3] * r.height]; }, get plans() { return plans.length; }, hold() { held = true; fine = 1; size(); }, run(s) { for (let i = 0; i < s * 20; i++) step(.05); paint(); }, rush(n) { rate = n; }, calm(on) { calm = on; sigs = {}; } };
})();
