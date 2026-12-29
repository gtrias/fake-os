"use strict";
/* Page of LONGSPUR: keys, mouse, touch, clock, sound. The rules are in flight.js, the picture in view.js. */
(() => {
const { Flight, HOME } = window.FLIGHT, { View, CX, CY } = window.VIEW, { W, H } = window.PAINT;
const $ = (id) => document.getElementById(id), stage = $("stage"), screen = $("screen"), close = $("close"), go = $("go"), say = $("say");
const view = new View(), small = document.createElement("canvas"), less = matchMedia("(prefers-reduced-motion: reduce)");
small.width = W; small.height = H;
const sctx = small.getContext("2d"), image = new ImageData(new Uint8ClampedArray(view.pic.px.buffer), W, H), ctx = screen.getContext("2d", { alpha: false }), cctx = close.getContext("2d", { alpha: false });
let F = new Flight(), page = "card", paused = false, stick = [0, 0], held = new Set(), raf = 0, last = 0, drawn = 0, cost = 0, pictures = 0, spoken = "";

/* ---------- picture ---------- */
const PARTS = [[0, 0, 96, 96, 0, 11], [244, 296, 156, 118, 102, 0], [544, 0, 96, 96, 264, 11]];   // for a narrow page: radar, middle screen, radar
function draw() {
  const from = performance.now();
  view.draw(F, { page, calm: less.matches });
  if (paused) { view.pic.rect(276, 214, 90, 26, 0xff000000); view.pic.frame(276, 214, 90, 26, 0xff28ccf0); view.pic.text("PAUSED", 288, 221, 0xff28ccf0, { w: 8, h: 12, t: 2, gap: 4 }); }
  sctx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, screen.width, screen.height);
  if (close.offsetParent) { const k = close.width / 360; cctx.imageSmoothingEnabled = false; cctx.fillStyle = "#000"; cctx.fillRect(0, 0, close.width, close.height); 
    for (const [x, y, w, h, a, b] of PARTS) { cctx.save(); if (w === h) { cctx.beginPath(); cctx.arc((a + (x ? 48.5 : 47.5)) * k, (b + 48) * k, 48 * k, 0, 7); cctx.rect((x ? a + 84 : a) * k, b * k, 12 * k, 15 * k); cctx.clip(); } cctx.drawImage(small, x, y, w, h, a * k, b * k, w * k, h * k); cctx.restore(); } }
  const s = F.step_, label = s.label; if (go.dataset.label !== label) { go.dataset.label = label; go.replaceChildren(label + " ", Object.assign(document.createElement("kbd"), { textContent: "Enter" })); }
  const words = F.state === "ready" ? "DABCHICK is ready. She will follow your lamp. Press Enter or Cast off." : F.message?.text ?? ""; if (words !== spoken) { spoken = words; say.textContent = words; }
  for (const k of "FER") press(`[data-do=${k}]`, F.guard === k); press("[data-do=page]", page === "score"); press("[data-do=pause]", paused);
  play(); pictures++; cost = performance.now() - from;
}
const press = (q, on) => { const b = document.querySelector(q), v = String(on); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); };
/* Whole pixels first, then the browser makes them fit: every pixel of the picture stays the same size. */
function fit() {
  const d = devicePixelRatio || 1, k = Math.max(1, Math.min(4, Math.ceil(screen.clientWidth * d / W - .05))); if (screen.width !== W * k) { screen.width = W * k; screen.height = H * k; }
  const c = Math.max(1, Math.min(4, Math.ceil((close.clientWidth || 360) * d / 360 - .05))); if (close.width !== 360 * c) { close.width = 360 * c; close.height = 118 * c; }
  wake();
}

/* ---------- time: about 30 pictures a second, fewer on a slow computer, none when nothing moves ---------- */
const hold = () => window.LONGSPUR_HOLD === true, runs = () => F.moving && !paused && !hold();
let dirty = true;
function frame(now) {
  raf = 0;
  if (dirty || now - drawn > Math.max(30, cost * 1.6)) {
    if (runs()) advance(Math.min(.25, last ? (now - last) / 1000 : 0)); last = now; drawn = now; dirty = false; draw();
  }
  if (runs()) raf = requestAnimationFrame(frame); else last = 0;
  hum();
}
function wake() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
function advance(s) { for (let left = s; left > 1e-6; left -= 1 / 30) F.step(Math.min(left, 1 / 30), stick); }

/* ---------- commands ---------- */
const restart = () => { F = new Flight(1 + Math.floor(Math.random() * 1e6)); page = "card"; paused = false; stick = [0, 0]; held.clear(); };
const DO = {
  act() { if (F.step_.do === "again") restart(); else F.act(); }, faster() { F.setThrottle(F.throttle + 1); }, slower() { F.setThrottle(F.throttle - 1); },
  T() { F.power("T"); }, L() { F.power("L"); }, G() { F.power("G"); }, F() { F.setGuard("F"); }, E() { F.setGuard("E"); }, R() { F.setGuard("R"); },
  behind() { page = "card"; F.behind(); }, next() { page = "card"; F.next(); }, flare() { F.flare(); }, page() { page = page === "card" ? "score" : "card"; }, pause() { if (F.moving) paused = !paused; },
};
const command = (k) => { if (paused && k !== "pause") paused = false; DO[k](); wake(); };
const KEYS = { w: "faster", "+": "faster", "=": "faster", s: "slower", "-": "slower", t: "T", l: "L", g: "G", f: "F", e: "E", r: "R", q: "behind", n: "next", " ": "flare", v: "page", p: "pause", Enter: "act" };
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const steer = () => { stick = [0, 0]; for (const k of held) { const a = ARROWS[k] ?? k.split(",").map(Number); stick[0] += a[0]; stick[1] += a[1]; } wake(); };
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, bar = e.target.closest?.(".site-bar");
  if (ARROWS[k] && !bar) { e.preventDefault(); if (!e.repeat) { held.add(k); steer(); } return; }
  if (!KEYS[k] || (k === "Enter" || k === " ") && e.target.closest?.("button, a")) return;
  e.preventDefault(); if (!e.repeat) command(KEYS[k]);
});
document.addEventListener("keyup", (e) => { if (held.delete(e.key)) steer(); });
addEventListener("blur", () => { if (held.size) { held.clear(); steer(); } });
document.addEventListener("visibilitychange", () => { if (document.hidden && F.state === "fly") { paused = true; wake(); } });
go.addEventListener("click", () => command("act"));
for (const b of document.querySelectorAll("[data-do]")) b.addEventListener("click", () => command(b.dataset.do));
for (const b of document.querySelectorAll("[data-hold]")) {
  const k = b.dataset.hold, on = (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); held.add(k); steer(); }, off = () => { if (held.delete(k)) steer(); };
  b.addEventListener("pointerdown", on); for (const t of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) b.addEventListener(t, off);
  b.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); held.add(k); steer(); } }); b.addEventListener("keyup", off);
}
$("again").addEventListener("click", () => { restart(); wake(); stage.focus({ preventScroll: true }); });

/* The panel itself: every instrument answers to a click. */
function touch(x, y) {
  const inside = (a, b, c, d) => x >= a && x <= c && y >= b && y <= d;
  for (const [side, cx] of [["F", 47.5], ["R", 592.5]]) if (Math.hypot(x - cx, y - 48) < 50) {
    if (!F.flying) return true;
    const near = F.contacts().filter((c) => !F.isMark(c) || c === F.mark).map((c) => ({ c, r: F.radar(c.p) })).filter(({ r }) => r.side === side).map(({ c, r }) => ({ c, d: Math.hypot(cx + r.x * 41 - x, 48 - r.y * 41 - y) })).sort((a, b) => a.d - b.d)[0];
    page = "card"; if (near && near.d < 16) F.pick(near.c.id); else if (side === "R") F.behind(); else F.pick(F.mark.id); return true;
  }
  if (inside(246, 296, 398, 414)) { if (F.state === "ready") F.start(); else DO.page(); return true; }
  if (inside(256, 415, 340, 446)) { F.setThrottle(Math.round((x - 262) / 74 * 3)); return true; }
  for (const [k, a] of [["T", 409], ["L", 427], ["G", 445]]) if (inside(a, 288, a + 18, 356)) { F.power(k); return true; }
  if (inside(176, 312, 234, 388)) { F.setGuard(y < 344 ? "F" : y > 362 ? "R" : "E"); return true; }
  if (inside(194, 391, 234, 437)) { F.setGuard(y < 407 ? "F" : y > 420 ? "R" : "E"); return true; }
  if (inside(296, 256, 340, 286)) { F.flare(); return true; }
  if (y > 250 && x > 180 && x < 480) return true;
  return false;
}
const place = (e, el, w, h) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
let drag = null;
screen.addEventListener("pointerdown", (e) => {
  const [x, y] = place(e, screen, W, H); stage.focus({ preventScroll: true }); e.preventDefault(); if (paused) paused = false;
  if (!touch(x, y)) { drag = { id: e.pointerId, x, y, far: false }; screen.setPointerCapture(e.pointerId); } wake();
});
screen.addEventListener("pointermove", (e) => {
  if (drag?.id !== e.pointerId) return; const [x, y] = place(e, screen, W, H), k = (v) => Math.max(-1, Math.min(1, v / 90));
  if (Math.hypot(x - drag.x, y - drag.y) > 6) drag.far = true; if (drag.far) { stick = [k(x - drag.x), k(drag.y - y)]; wake(); }
});
const drop = (e) => {
  if (drag?.id !== e.pointerId) return; const { x, y, far } = drag; drag = null; stick = [0, 0];
  if (!far && F.flying) { const near = F.contacts().filter((c) => !F.isMark(c) || c === F.mark).map((c) => { const q = view.eye(c.p), [a, b] = view.flat(q); return { c, d: q[2] > 5 ? Math.hypot(a - x, b - y) : 999 }; }).sort((a, b) => a.d - b.d)[0]; if (near.d < 40) F.pick(near.c.id); }
  wake();
};
screen.addEventListener("pointerup", drop); screen.addEventListener("pointercancel", drop);
close.addEventListener("click", (e) => { const [x, y] = place(e, close, 360, 118); for (const [sx, sy, w, h, a, b] of PARTS) if (x >= a && x < a + w && y >= b && y < b + h) touch(sx + x - a, sy + y - b); wake(); });

/* ---------- sound: our own, off at the start ---------- */
let audio = null, engine = null;
const beep = (f, at, long, type = "square", to = f, loud = .05) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long); };
const hiss = (at, long, f, loud = .12) => { const b = audio.createBuffer(1, audio.sampleRate * long, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = audio.createBufferSource(), q = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; q.type = "bandpass"; q.frequency.value = f; g.gain.value = loud; s.connect(q).connect(g).connect(audio.destination); s.start(audio.currentTime + at); };
const SOUNDS = {
  tick: () => beep(1300, 0, .03), pick: () => { beep(880, 0, .04); beep(1170, .05, .05); }, green: () => beep(620, 0, .5, "triangle", 640, .08), yellow: () => { beep(930, 0, .12); beep(930, .18, .12); }, signed: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, i * .09, .16)),
  alarm: () => { for (let i = 0; i < 4; i++) beep(i % 2 ? 440 : 660, i * .16, .15, "sawtooth", undefined, .04); }, hit: () => { hiss(0, .3, 300, .5); beep(110, 0, .25, "triangle", 45, .2); }, radio: () => { hiss(0, .12, 2400); beep(1500, .1, .04); beep(1900, .16, .04); },
  lost: () => beep(520, 0, .7, "triangle", 180, .09), flare: () => hiss(0, 1.1, 900, .3), go: () => { hiss(0, 1.5, 500, .3); beep(90, 0, 1.4, "sawtooth", 380, .05); }, home: () => [392, 523, 659, 784, 1047].forEach((f, i) => beep(f, i * .16, .5, "triangle", f, .08)),
};
const play = () => { const s = F.sounds.splice(0); if (audio) for (const k of s) SOUNDS[k](); };
const hum = () => { if (engine) { engine.o.frequency.setTargetAtTime(38 + F.speed * .5, audio.currentTime, .2); engine.g.gain.setTargetAtTime(runs() ? .035 : 0, audio.currentTime, .1); } };
$("sound").addEventListener("click", () => {
  if (audio) { audio.close(); audio = engine = null; } else { audio = new AudioContext(); const o = audio.createOscillator(), q = audio.createBiquadFilter(), g = audio.createGain(); o.type = "sawtooth"; q.frequency.value = 220; g.gain.value = 0; o.connect(q).connect(g).connect(audio.destination); o.start(); engine = { o, g }; beep(880, 0, .06); hum(); }
  $("sound").setAttribute("aria-pressed", String(!!audio));
});

new ResizeObserver(fit).observe($("view")); less.addEventListener("change", wake); fit();
stage.focus({ preventScroll: true });
/* For tests and captures. */
window.LONGSPUR = { get F() { return F; }, set F(f) { F = f; }, get page() { return page; }, set page(p) { page = p; }, get paused() { return paused; }, get pictures() { return pictures; }, view, HOME, CX, CY, advance(s) { advance(s); draw(); }, draw, command, hold() { window.LONGSPUR_HOLD = true; }, get stick() { return stick; } };
})();
