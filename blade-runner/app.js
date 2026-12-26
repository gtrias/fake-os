"use strict";
/* ESPER — Blade Runner (1982): motor d'una sola escena.
   Ordres pròpies del tribut (no el diàleg de la pel·lícula). El patró seguit
   és el del dossier (A-): creu que es desplaça, comptadors que compten de
   pressa, salt d'enquadrament, rectangles concèntrics en ampliar, cian en
   moviment i color en repòs, còpia en paper al final. Sense errors ni
   respostes escrites. Duracions i so: provisionals (Buit al dossier). */

const $ = (id) => document.getElementById(id);

/* Ruta d'anàlisi pròpia del tribut: punts de la foto generada per fake-os.
   ns/ew es deriveixen de les coordenades (y*10, x*10), com lectures de mapa. */
const ROUTE = [
  { id: "carrer", x: 50,   y: 50 },
  { id: "far",    x: 57,   y: 16 },
  { id: "dona",   x: 69,   y: 42 },
  { id: "cara",   x: 68.5, y: 38 },
  { id: "senyal", x: 24,   y: 20 },
  { id: "emblem", x: 47,   y: 84 },
];

const state = {
  idx: 0,
  x: 50,
  y: 50,
  z: 1,
  zm: 0,
  moving: false,
  history: [],
};

const els = {
  body: document.body,
  feed: $("feed"),
  crossH: $("crossH"),
  crossV: $("crossV"),
  zoomRects: $("zoomRects"),
  roZm: $("roZm"),
  roNs: $("roNs"),
  roEw: $("roEw"),
  print: $("print"),
  printImg: $("printImg"),
  btnMove: $("btn-move"),
  btnZoom: $("btn-zoom"),
  btnStop: $("btn-stop"),
  btnBack: $("btn-back"),
  btnPrint: $("btn-print"),
  soundToggle: $("soundToggle"),
};

/* ---- so mecànic (provisional): pitits quadrats curts ---- */
let soundOn = true;
let actx = null;
function beep(freq, dur) {
  if (!soundOn) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    actx = actx || new AC();
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.value = 0.035;
    osc.connect(gain);
    gain.connect(actx.destination);
    osc.start();
    osc.stop(actx.currentTime + dur);
  } catch { /* el so és opcional i provisional */ }
}

/* ---- utilitats ---- */
const pad4 = (v) => String(Math.max(0, Math.min(9999, Math.round(v)))).padStart(4, "0");
const nsOf = (y) => Math.round(y * 10);
const ewOf = (x) => Math.round(x * 10);
const shown = (el) => parseInt(el.textContent, 10) || 0;

let pending = [];
const later = (fn, ms) => { const id = setTimeout(fn, ms); pending.push(id); return id; };
const every = (fn, ms) => { const id = setInterval(fn, ms); pending.push(id); return id; };
function cancelPending() {
  for (const id of pending) { clearTimeout(id); clearInterval(id); }
  pending = [];
}

/* ---- comptadors: compten de pressa fins al valor nou (A-) ---- */
function countTo(el, to) {
  const id = every(() => {
    const cur = shown(el);
    if (cur === to) { clearInterval(id); return; }
    const step = Math.max(1, Math.ceil(Math.abs(to - cur) / 6)) +
      (Math.random() < 0.3 ? 2 : 0);
    const next = cur < to ? Math.min(to, cur + step) : Math.max(to, cur - step);
    el.textContent = pad4(next);
    if (next === to) clearInterval(id);
  }, 45);
}

/* ---- estat visual ---- */
function setMoving(on) {
  state.moving = on;
  els.body.classList.toggle("moving", on);
}

function applyFraming() {
  const origin = state.x + "% " + state.y + "%";
  els.feed.style.transformOrigin = origin;
  els.feed.style.transform = "scale(" + state.z + ")";
}

function moveCross(x, y) {
  els.crossH.style.top = y + "%";
  els.crossV.style.left = x + "%";
}

function setRects(on, x, y) {
  if (on) {
    els.zoomRects.style.left = x + "%";
    els.zoomRects.style.top = y + "%";
    els.zoomRects.classList.remove("active");
    /* reactiva l'animació de tancament */
    void els.zoomRects.offsetWidth;
    els.zoomRects.classList.add("active");
  } else {
    els.zoomRects.classList.remove("active");
  }
}

/* ---- seqüència d'ordre: creu → comptadors → salt → so (A-) ---- */
function runSequence(opts) {
  cancelPending();
  setRects(false);
  setMoving(true);
  beep(640, 0.06);
  moveCross(state.x, state.y);
  for (const f of opts.count || []) later(() => countTo(f.el, f.to), 120);
  if (opts.rects) later(() => setRects(true, state.x, state.y), 100);
  later(() => { applyFraming(); beep(420, 0.05); }, 650);
  later(() => {
    setMoving(false);
    beep(880, 0.04);
  }, 1050);
}

function pushHistory() {
  state.history.push({ idx: state.idx, x: state.x, y: state.y, z: state.z, zm: state.zm });
  if (state.history.length > 32) state.history.shift();
}

/* ---- ordres del tribut ---- */
const commands = {
  move() {
    pushHistory();
    state.idx = (state.idx + 1) % ROUTE.length;
    const p = ROUTE[state.idx];
    state.x = p.x;
    state.y = p.y;
    runSequence({ count: [
      { el: els.roNs, to: nsOf(p.y) },
      { el: els.roEw, to: ewOf(p.x) },
    ] });
  },
  zoom() {
    pushHistory();
    state.z = Math.min(8, state.z * 1.8);
    state.zm = Math.min(9999, state.zm === 0 ? 50 : state.zm * 2 + 50);
    runSequence({ count: [{ el: els.roZm, to: state.zm }], rects: true });
  },
  stop() {
    /* «atura't»: la imatge es queda on és (A-) */
    cancelPending();
    setMoving(false);
    setRects(false);
  },
  back() {
    if (!state.history.length) return;
    const h = state.history.pop();
    state.idx = h.idx; state.x = h.x; state.y = h.y; state.z = h.z; state.zm = h.zm;
    runSequence({ count: [
      { el: els.roZm, to: state.zm },
      { el: els.roNs, to: nsOf(state.y) },
      { el: els.roEw, to: ewOf(state.x) },
    ] });
  },
  print() {
    /* còpia instantània en paper amb la cara ampliada (A-) */
    cancelPending();
    setMoving(false);
    setRects(false);
    /* la còpia emmarca la cara si no hi ha zoom en curs (A-) */
    const cara = ROUTE.find((p) => p.id === "cara");
    const pz = state.z > 1 ? state.z : 2.2;
    const px = state.z > 1 ? state.x : cara.x;
    const py = state.z > 1 ? state.y : cara.y;
    els.printImg.style.transformOrigin = px + "% " + py + "%";
    els.printImg.style.transform = "scale(" + pz + ")";
    els.body.classList.add("printing");
    beep(300, 0.09);
    later(() => beep(240, 0.12), 250);
    later(() => {
      els.print.hidden = false;
      els.print.classList.remove("out");
      void els.print.offsetWidth;
      els.print.classList.add("out");
    }, 420);
    later(() => els.body.classList.remove("printing"), 1700);
  },
};

function command(name) {
  if (commands[name]) commands[name]();
}

/* ---- enllaç UI ---- */
els.btnMove.addEventListener("click", () => command("move"));
els.btnZoom.addEventListener("click", () => command("zoom"));
els.btnStop.addEventListener("click", () => command("stop"));
els.btnBack.addEventListener("click", () => command("back"));
els.btnPrint.addEventListener("click", () => command("print"));
els.soundToggle.addEventListener("change", () => { soundOn = !!els.soundToggle.checked; });

window.addEventListener("keydown", (ev) => {
  const k = (ev.key || "").toLowerCase();
  const map = { m: "move", z: "zoom", t: "stop", r: "back", p: "print" };
  if (map[k]) { ev.preventDefault(); command(map[k]); }
});

/* arrencada: vista general en color */
moveCross(state.x, state.y);
applyFraming();
els.roZm.textContent = pad4(state.zm);
els.roNs.textContent = pad4(nsOf(state.y));
els.roEw.textContent = pad4(ewOf(state.x));

/* hooks d'inspecció de fake-os (chrome, no UI de la pel·lícula) */
window.ESPER = { state, ROUTE, command, pad4, els };