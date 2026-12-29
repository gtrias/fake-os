"use strict";
/* Page of SHAFTLINE: keys, mouse, touch, clock, sound. The rules are in flight.js, the picture in view.js. */
(() => {
const { Flight } = window.FLIGHT, { View } = window.VIEW, { W, H } = window.PIC, { V } = window.MINE;
const $ = (id) => document.getElementById(id), stage = $("stage"), screen = $("screen"), close = $("close"), go = $("go"), say = $("say"), readout = $("read"), box = $("view");
const view = new View(), small = document.createElement("canvas"), less = matchMedia("(prefers-reduced-motion: reduce)"); small.width = W; small.height = H;
const sctx = small.getContext("2d"), image = new ImageData(new Uint8ClampedArray(view.pic.px.buffer), W, H), ctx = screen.getContext("2d", { alpha: false }), cctx = close.getContext("2d", { alpha: false });
let F = new Flight(), paused = false, held = new Set(), fresh = new Set(), pull = null, raf = 0, last = 0, drawn = 0, cost = 0, pictures = 0, spoken = "", numbers = "";

/* The keys of the ship do nothing outside the cockpit; a focus on one of them goes to the next step. */
const flying = [...document.querySelectorAll(".keys button:not(#go)")]; let shut = null, pages = "";

/* ---------- picture ---------- */
const PART = [40, 129, 240, 68];   // of the panel, for a narrow page
function draw() {
  const from = performance.now(); view.draw(F, { calm: less.matches, paused }); sctx.putImageData(image, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, screen.width, screen.height);
  if (close.offsetParent) { cctx.imageSmoothingEnabled = false; cctx.drawImage(small, ...PART, 0, 0, close.width, close.height); }
  const label = F.next.label; if (go.dataset.label !== label) { go.dataset.label = label; go.replaceChildren(label + " ", Object.assign(document.createElement("kbd"), { textContent: "Enter" })); }
  const page = F.state !== "fly"; if (page !== shut) { shut = page; if (page) box.dataset.page = F.state; else delete box.dataset.page; const mine = document.activeElement; for (const b of flying) b.disabled = page; if (page && flying.includes(mine)) go.focus({ preventScroll: true }); }
  const words = view.words(F); if (words !== spoken && (words || pages !== F.state)) { spoken = words; say.textContent = words; } pages = F.state;
  const n = page ? "" : `Aboard ${F.aboard.length}/${5 - F.out.length} · field ${Math.round(F.field)} · cells ${Math.round(F.cells)} · ${F.store === "FOAM" ? "foam" : "flares"} ${F.counts[F.store]}`; if (n !== numbers) { numbers = n; readout.textContent = n; }
  for (const k of ["CUTTER", "HUSH"]) press(k, F.tool === k); for (const k of ["FLARE", "FOAM"]) press(k, F.store === k); press("pause", paused); play(); pictures++; cost = performance.now() - from;
}
const press = (k, on) => { const b = document.querySelector(`[data-do=${k}]`), v = String(on); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); };
/* Whole pixels first, then the browser makes them fit: every dot of the picture stays the same size. */
function fit() {
  const d = devicePixelRatio || 1, k = Math.max(1, Math.min(6, Math.ceil(screen.clientWidth * d / W - .05))); if (screen.width !== W * k) { screen.width = W * k; screen.height = H * k; }
  const c = Math.max(1, Math.min(6, Math.ceil((close.clientWidth || 360) * d / PART[2] - .05))); if (close.width !== PART[2] * c) { close.width = PART[2] * c; close.height = PART[3] * c; } wake();
}

/* ---------- time: about 30 pictures a second, fewer on a slow computer, none when nothing moves ---------- */
const runs = () => F.moving && !paused && window.SHAFTLINE_HOLD !== true;
let dirty = true;
function frame(now) {
  raf = 0; if (dirty || now - drawn > Math.max(30, cost * 1.6)) { if (runs()) advance(Math.min(.2, last ? (now - last) / 1000 : 0)); last = now; drawn = now; dirty = false; draw(); }
  if (runs()) raf = requestAnimationFrame(frame); else last = 0; hum();
}
function wake() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
function advance(s) { for (let left = s; left > 1e-6; left -= 1 / 30) { F.step(Math.min(left, 1 / 30), stick()); fresh.clear(); } }

/* ---------- the stick ---------- */
const HOLD = { ahead: ["ahead", 1], back: ["ahead", -1], left: ["side", -1], right: ["side", 1], up: ["lift", 1], down: ["lift", -1], turnLeft: ["yaw", -1], turnRight: ["yaw", 1], noseUp: ["pitch", 1], noseDown: ["pitch", -1], rollLeft: ["roll", -1], rollRight: ["roll", 1], fire: ["fire", 1] };
function stick() { const s = {}; for (const h of new Set([...held, ...fresh])) { const [k, v] = HOLD[h]; s[k] = (s[k] ?? 0) + v; } if (pull?.far) { s.yaw = pull.x; s.pitch = pull.y; } return s; }
const KEYS = { w: "ahead", s: "back", a: "left", d: "right", r: "up", f: "down", q: "rollLeft", e: "rollRight", ArrowLeft: "turnLeft", ArrowRight: "turnRight", ArrowUp: "noseUp", ArrowDown: "noseDown", " ": "fire" };
const ONCE = { Enter: "act", 1: "CUTTER", 2: "HUSH", 3: "FLARE", 4: "FOAM", x: "drop", p: "pause" };
const restart = () => { F = new Flight(F.m); paused = false; held.clear(); fresh.clear(); pull = null; };
const DO = { act() { if (F.act().do === "again") restart(); }, drop() { F.drop(); }, pause() { if (F.state === "fly") paused = !paused; } };
function command(k) { if (paused && k !== "pause") paused = false; if (DO[k]) DO[k](); else F.pick(k); F.still = 0; wake(); }
/* A hand on the stick counts at once, also for a touch shorter than one picture. */
function hold(k, on) { if (on) { if (paused) paused = false; held.add(k); fresh.add(k); F.still = 0; if (F.state === "fly" && k === "fire" && F.fire()) release(); } else held.delete(k); for (const b of document.querySelectorAll(`[data-hold=${k}]`)) b.classList.toggle("held", held.has(k)); wake(); }
const release = () => { if (F.auto) { F.auto = false; F.job = null; } };
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, button = e.target.closest?.("button, a"), bar = e.target.closest?.(".site-bar"); if (bar && (k.startsWith("Arrow") || k === " " || k === "Enter")) return;
  if (KEYS[k] && !(k === " " && button)) { e.preventDefault(); if (!e.repeat) hold(KEYS[k], true); return; } if (!ONCE[k] || k === "Enter" && button) return; e.preventDefault(); if (!e.repeat) command(ONCE[k]);
});
document.addEventListener("keyup", (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (held.has(k)) hold(k, false); });
const drop = () => { for (const k of [...held]) hold(k, false); pull = null; };
addEventListener("blur", drop); document.addEventListener("visibilitychange", () => { if (document.hidden && F.state === "fly") { paused = true; drop(); } });
go.addEventListener("click", () => command("act")); for (const b of document.querySelectorAll("[data-do]")) b.addEventListener("click", () => command(b.dataset.do));
for (const b of document.querySelectorAll("[data-hold]")) {
  const k = b.dataset.hold, off = () => { if (held.has(k)) hold(k, false); }; b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture?.(e.pointerId); hold(k, true); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) b.addEventListener(t, off); b.addEventListener("contextmenu", (e) => e.preventDefault());
  b.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); hold(k, true); } }); b.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") off(); });
}
$("again").addEventListener("click", () => { restart(); wake(); stage.focus({ preventScroll: true }); });

/* The picture answers too: the two screens change what they show, a tap on the glass uses the tool, a drag steers. */
function touch(x, y) {
  if (F.state !== "fly") { command("act"); return true; } if (y < 118) return false;
  if (x >= 60 && x <= 126 && y >= 146) command(F.tool === "CUTTER" ? "HUSH" : "CUTTER"); else if (x >= 197 && x <= 268 && y >= 146) command(F.store === "FLARE" ? "FOAM" : "FLARE"); else if (Math.hypot(x - 163, y - 171) < 28) command("act"); return true;
}
const place = (e, el, a, b, w, h) => { const r = el.getBoundingClientRect(); return [a + (e.clientX - r.left) / r.width * w, b + (e.clientY - r.top) / r.height * h]; };
screen.addEventListener("pointerdown", (e) => { const [x, y] = place(e, screen, 0, 0, W, H); e.preventDefault(); stage.focus({ preventScroll: true }); if (paused) { command("pause"); return; } if (!touch(x, y)) { pull = { id: e.pointerId, x0: x, y0: y, x: 0, y: 0, far: false }; screen.setPointerCapture(e.pointerId); } wake(); });
screen.addEventListener("pointermove", (e) => { if (pull?.id !== e.pointerId) return; const [x, y] = place(e, screen, 0, 0, W, H), k = (v) => { const a = Math.max(0, Math.abs(v) - 3) / 45; return Math.sign(v) * Math.min(1, a) ** 1.3; }; if (Math.hypot(x - pull.x0, y - pull.y0) > 4) pull.far = true; pull.x = k(x - pull.x0); pull.y = k(pull.y0 - y); F.still = 0; wake(); });
const up = (e) => { if (pull?.id !== e.pointerId) return; const tap = !pull.far; pull = null; if (tap && e.type === "pointerup" && F.fire()) release(); wake(); };
screen.addEventListener("pointerup", up); screen.addEventListener("pointercancel", up); close.addEventListener("click", (e) => { touch(...place(e, close, ...PART)); wake(); });

/* ---------- sound: our own, off at the start ---------- */
let audio = null, engine = null, knocked = -9;
const beep = (f, at, long, type = "square", to = f, loud = .05) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long); };
const hiss = (at, long, f, loud = .12, to = f) => { const b = audio.createBuffer(1, audio.sampleRate * long, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = audio.createBufferSource(), q = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime + at; s.buffer = b; q.type = "bandpass"; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.value = loud; s.connect(q).connect(g).connect(audio.destination); s.start(t); };
const SOUNDS = {
  click: () => beep(1500, 0, .03), cut: () => { beep(900, 0, .12, "sawtooth", 220, .05); hiss(0, .1, 2600, .12); }, hush: () => { beep(392, 0, .5, "triangle", 388, .12); beep(587, .04, .5, "triangle", 582, .07); }, drop: () => hiss(0, .18, 700, .3), no: () => beep(150, 0, .2, "square", 130, .05),
  hit: () => { hiss(0, .4, 260, .7); beep(95, 0, .35, "triangle", 40, .25); }, break: () => { hiss(0, .9, 500, .6, 120); beep(70, 0, .5, "triangle", 32, .2); }, door: () => { hiss(0, .9, 300, .25, 900); beep(60, .75, .14, "square", 45, .08); }, take: () => [660, 990].forEach((f, i) => beep(f, i * .07, .16, "triangle", f, .08)), aboard: () => [392, 494, 587].forEach((f, i) => beep(f, i * .1, .3, "triangle", f, .08)),
  hauler: () => { beep(110, 0, .3, "sawtooth", 82, .06); beep(82, .32, .4, "sawtooth", 110, .06); }, sleep: () => beep(220, 0, 1.1, "triangle", 55, .12), foam: () => hiss(0, 1.1, 3200, .25, 900), stop: () => { beep(740, 0, .08); beep(740, .14, .08); }, go: () => { hiss(0, 1.4, 400, .3, 1200); beep(60, 0, 1.2, "sawtooth", 150, .05); }, home: () => [392, 494, 587, 784, 988].forEach((f, i) => beep(f, i * .15, .55, "triangle", f, .08)),
};
const play = () => { const s = F.sounds.splice(0); if (audio) for (const k of s) SOUNDS[k](); };
function hum() {
  if (!engine) return; const on = F.state === "fly" && runs(); engine.o.frequency.setTargetAtTime(44 + V.len(F.v) * 2.4, audio.currentTime, .15); engine.g.gain.setTargetAtTime(on ? .04 : 0, audio.currentTime, .1);
  if (on && F.knock) { if (F.t - knocked > .2) { const near = Math.max(.05, 1 - F.goal.way / 200); beep(1240, 0, .09, "triangle", 1180, .12 * near); beep(2710, 0, .05, "sine", 2650, .06 * near); knocked = F.t; } } else if (F.t < knocked) knocked = -9;
}
$("sound").addEventListener("click", () => {
  if (audio) { audio.close(); audio = engine = null; } else { audio = new AudioContext(); const o = audio.createOscillator(), q = audio.createBiquadFilter(), g = audio.createGain(); o.type = "sawtooth"; q.frequency.value = 190; g.gain.value = 0; o.connect(q).connect(g).connect(audio.destination); o.start(); engine = { o, g }; beep(880, 0, .06); hum(); } $("sound").setAttribute("aria-pressed", String(!!audio));
});

new ResizeObserver(fit).observe(box); less.addEventListener("change", wake); fit(); stage.focus({ preventScroll: true });
/* For tests and captures. */
window.SHAFTLINE = { get F() { return F; }, get paused() { return paused; }, get pictures() { return pictures; }, get cost() { return cost; }, view, advance(s) { advance(s); draw(); }, draw, command, stick, hold() { window.SHAFTLINE_HOLD = true; } };
})();
