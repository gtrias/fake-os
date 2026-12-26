"use strict";
/* ONA — homenatge a Her (2013) per a fake-os.
   Dossier del Researcher: her-2013.md (etiquetes A-/B/C/I, revisió
   2027-01-26). Homenatge, no còpia: nom propi (ONA), paleta pròpia i
   traç dibuixat de nou; el traç ondulat i la marca «OS1» són elements
   identificatius de la pel·lícula i no es reprodueixen (recomanació
   del dossier; la checklist demana dibuix propi, no el traç d'OS1).
   Principis (A-): pantalla càlida quasi buida, un sol element que
   respira, instal·lació per veu amb preguntes curtes i personals que
   talla les respostes, assistent només de veu sense cara.
   (I) paleta, tipografia, xilos, ritmes i subtitols simulats són
   propis del tribut: el dossier té Buit per a la font i el so de la
   pel·lícula, i el diàleg no es transcriu.
   Hooks de chrome de fake-os (no UI del sistema): window.HER.* */

const $ = (id) => document.getElementById(id);

/* ---- estat ---- */
const ONA = {
  state: { view: "v1", seq: -1, morph: 0, morphTarget: 0, faded: false },
  beepAttempts: 0,
  lastBeep: null,
};

/* ---- so: xilo suau al final de la càrrega (I, no analitzat) ---- */
let soundOn = true;
let actx = null;
function chime() {
  if (!soundOn) return;
  ONA.beepAttempts++;
  ONA.lastBeep = 523;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    actx = actx || new AC();
    [[523, 0], [659, 0.16]].forEach(([f, t]) => {
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      const t0 = actx.currentTime + t;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.035, t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      osc.connect(gain);
      gain.connect(actx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.65);
    });
  } catch { /* el so és opcional i provisional */ }
}

/* ---- traç: dibuix propi del tribut (checklist: no el traç d'OS1) ---- */
/* Un sol traç que fa ones suaus com una cinta i es tanca en cercle
   quan acaba la càrrega (principi A-). L'ona, l'amplitud i l'anell
   són redibuixats (I): ones obertes i simètriques, no la cinta
   enrevessada del film. */
const TRACE = { w: 640, h: 360, n: 56 };

function tracePoint(u, phase, amp, morph) {
  const { w, h } = TRACE;
  const env = Math.sin(Math.PI * u); /* estretiment als extrems */
  const x = w * (0.2 + 0.6 * u);
  const y = h / 2 + amp * env * Math.sin(u * Math.PI * 3.1 + phase);
  const a = -Math.PI / 2 + u * Math.PI * 2; /* anell de tancament */
  const r = Math.min(w, h) * 0.21;
  const cx = w / 2 + r * Math.cos(a);
  const cy = h / 2 + r * Math.sin(a);
  return [x + (cx - x) * morph, y + (cy - y) * morph];
}

function tracePath(phase, amp, morph) {
  const pts = [];
  for (let i = 0; i <= TRACE.n; i++) pts.push(tracePoint(i / TRACE.n, phase, amp, morph));
  let d = "M " + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += " Q " + pts[i][0].toFixed(1) + " " + pts[i][1].toFixed(1) +
      " " + mx.toFixed(1) + " " + my.toFixed(1);
  }
  return d;
}

/* ---- respir: un sol element que viu (principi del dossier) ---- */
const breath = {
  v1: { phase: 0.9, amp: 26, speed: 1, ampNow: 22 },
  v2: { phase: 0.5, amp: 15, speed: 0.45, ampNow: 13 },
};
function breathe(dt) {
  Object.keys(breath).forEach((k) => {
    const b = breath[k];
    b.phase += dt * 0.00075 * b.speed;
    b.ampNow = b.amp * (0.72 + 0.28 * Math.sin(b.phase * 0.9));
  });
}

/* ---- creació ---- */
const SVG_NS = "http://www.w3.org/2000/svg";
function sv(tag, attrs) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/* icones de la cantonada: quadradets de contorn fi amb un símbol
   simple; el primer, vermell (A- 1:14–1:26). Redibuixats (I). */
const ICON_SYMBOLS = [
  "", /* 0: quadrat vermell planer */
  "M 5 13 L 15 7", /* 1: diagonal */
  "M 10 7.5 a 2.5 2.5 0 1 0 0.01 0", /* 2: cercle */
  "M 10 9.6 a 0.5 0.5 0 1 0 0.01 0", /* 3: punt */
  "M 10 6.5 L 10 13.5 M 6.5 10 L 13.5 10", /* 4: creu */
  "M 6 13.5 L 13 6.5 L 14.5 8", /* 5: ploma */
];
function buildIcon(i) {
  const d = el("div", i === 0 ? "icon red" : "icon");
  const s = sv("svg", { viewBox: "0 0 20 20", width: "20", height: "20", "aria-hidden": "true" });
  s.appendChild(sv("rect", { x: 1, y: 1, width: 18, height: 18, rx: 2 }));
  if (ICON_SYMBOLS[i]) s.appendChild(sv("path", { d: ICON_SYMBOLS[i] }));
  d.appendChild(s);
  d.style.left = i * 16 + "px";
  d.style.bottom = i * 16 + "px";
  return d;
}

const screens = {};
function buildScreen(view, opts) {
  const host = $("screen-" + view);
  const rec = { host, icons: [] };
  if (opts.panel) {
    rec.panel = el("div", "panel");
    host.appendChild(rec.panel);
  }
  rec.svg = sv("svg", {
    class: "trace", viewBox: "0 0 640 360",
    "aria-hidden": "true", preserveAspectRatio: "none",
  });
  rec.path = sv("path", { d: "" });
  rec.svg.appendChild(rec.path);
  host.appendChild(rec.svg);
  if (opts.ladder) {
    rec.ladder = el("div", "ladder");
    for (let i = 0; i < 6; i++) {
      const ic = buildIcon(i);
      rec.ladder.appendChild(ic);
      rec.icons.push(ic);
    }
    host.appendChild(rec.ladder);
  }
  screens[view] = rec;
}

function updateIcons(view, target) {
  screens[view].icons.forEach((ic, i) => ic.classList.toggle("up", i < target));
}

/* ============ V3. seqüència d'instal·lació per veu (simulada) ============ */
/* Veu neutra que fa tres preguntes curtes i personals (descripcions
   d'A-: sociabilitat, veu d'home o de dona, relació amb la mare),
   talla les respostes abans qu acabin i demana que s'esperi (A-);
   al final el traç es tanca en cercle, les icones pugen una a una i
   el rectangle s'esvaeix deixa la pantalla crema (A- 1:14–1:26).
   Els textos són paràfrasis propies: el dossier no transcriu el
   diàleg (I, provisional). Cap cara ni avatar (A-/C). */
const SCRIPT = [
  { id: "saluda", voice: "Hola. Abans de començar, tres preguntes curtes.", ms: 2400, reset: true },
  { id: "q1", voice: "Com d'extrovertit ets?", ms: 2200 },
  { id: "a1", user: "Doncs la veritat és que amb la gent nova", ms: 1700, cut: 0.62 },
  { id: "w1", voice: "Un moment, si us plau.", ms: 1700 },
  { id: "q2", voice: "Vols una veu d'home o de dona?", ms: 2200 },
  { id: "a2", user: "La que vulguis, però prefereixo", ms: 1500, cut: 0.55 },
  { id: "w2", voice: "Espera un segon.", ms: 1700 },
  { id: "q3", voice: "Com és la teva relació amb la mare?", ms: 2400 },
  { id: "a3", user: "És una relació complicada, diria jo", ms: 1700, cut: 0.6 },
  { id: "w3", voice: "Ja estic aquí. Deixa'm carregar.", ms: 1900 },
  { id: "circle", morph: true, ms: 3200 },
  { id: "fade", fade: true, chime: true, ms: 2400 },
  { id: "done", voice: "Gràcies per esperar. Estic aquí.", ms: 0 },
];
const CIRCLE = 10;
const FADE = 11;
const TYPE_MS = 70; /* (I) velocitat de teclat provisional */

let timers = [];
let typeTimer = 0;
function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
  clearInterval(typeTimer);
}
function cutText(s) {
  return s.user.slice(0, Math.max(1, Math.floor(s.user.length * s.cut)));
}

function setCaption(s, instant) {
  const capUser = $("cap-user");
  const capVoice = $("cap-voice");
  if (s.reset) capUser.textContent = "";
  if (s.user) {
    const cut = cutText(s).length;
    capUser.textContent = instant ? cutText(s) : "";
    if (!instant) {
      let n = 0;
      clearInterval(typeTimer);
      typeTimer = setInterval(() => {
        n++;
        capUser.textContent = s.user.slice(0, n);
        if (n >= cut) clearInterval(typeTimer); /* el sistema talla la resposta */
      }, TYPE_MS);
    }
  }
  capVoice.textContent = s.voice || "";
}

function iconCount(i) {
  if (i < 0) return 1;
  if (i <= 3) return 2;
  if (i <= 6) return 3;
  if (i <= 9) return 4;
  if (i === CIRCLE) return 5;
  return 6;
}

function resetSeqVisuals() {
  ONA.state.morph = 0;
  ONA.state.morphTarget = 0;
  ONA.state.faded = false;
  screens.v3.panel.classList.remove("faded");
  screens.v3.svg.classList.remove("faded");
  $("cap-user").textContent = "";
  $("cap-voice").textContent = "";
}

function applyStep(i, instant) {
  const s = SCRIPT[i];
  ONA.state.seq = i;
  setCaption(s, instant);
  updateIcons("v3", iconCount(i));
  if (s.morph || i > CIRCLE) {
    ONA.state.morphTarget = 1;
    if (instant) ONA.state.morph = 1;
  }
  if (s.fade || i > FADE) {
    ONA.state.faded = true;
    screens.v3.panel.classList.add("faded");
    screens.v3.svg.classList.add("faded");
  }
  if (s.chime) chime();
}

function startSeq() {
  clearTimers();
  resetSeqVisuals();
  applyStep(0, false);
  const chain = (i) => {
    if (i + 1 >= SCRIPT.length) return;
    timers.push(setTimeout(() => {
      applyStep(i + 1, false);
      chain(i + 1);
    }, SCRIPT[i].ms));
  };
  chain(0);
}

function jump(i) {
  clearTimers();
  resetSeqVisuals();
  /* reprodueix la línia tallada: l'últim pas d'usuari abans de i (A-) */
  for (let j = i; j >= 1; j--) {
    if (SCRIPT[j].user) {
      $("cap-user").textContent = cutText(SCRIPT[j]);
      break;
    }
  }
  applyStep(i, true);
  drawTraces();
}

/* ============ navegació i dibuix (chrome) ============ */
const VIEWS = ["v1", "v2", "v3"];
function setView(v) {
  ONA.state.view = v;
  document.body.className = "view-" + v;
  VIEWS.forEach((id) => {
    $("view-" + id).hidden = id !== v;
    $("tab-" + id).setAttribute("aria-selected", String(id === v));
  });
  $("replay").hidden = v !== "v3";
  if (v === "v3" && ONA.state.seq < 0) startSeq();
  drawTraces();
}

function drawTraces() {
  const b1 = breath.v1;
  const b2 = breath.v2;
  screens.v1.path.setAttribute("d", tracePath(b1.phase, b1.ampNow, 0));
  screens.v2.path.setAttribute("d", tracePath(b2.phase, b2.ampNow, 0));
  screens.v3.path.setAttribute("d", tracePath(b1.phase, b1.ampNow, ONA.state.morph));
}

let reduced = false;
function startLoop() {
  const step = (ts) => {
    const dt = Math.min(60, ts - (startLoop.last ?? ts));
    startLoop.last = ts;
    breathe(dt);
    const t = ONA.state.morphTarget;
    ONA.state.morph += (t - ONA.state.morph) * Math.min(1, dt * 0.004);
    if (Math.abs(t - ONA.state.morph) < 0.001) ONA.state.morph = t;
    drawTraces();
    if (window.requestAnimationFrame) window.requestAnimationFrame(step);
  };
  if (window.requestAnimationFrame) window.requestAnimationFrame(step);
}

function boot() {
  buildScreen("v1", { panel: true, ladder: true });
  buildScreen("v2", {});
  buildScreen("v3", { panel: true, ladder: true });
  updateIcons("v1", 6);
  reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  VIEWS.forEach((id) => $("tab-" + id).addEventListener("click", () => setView(id)));
  window.addEventListener("keydown", (ev) => {
    const i = ["F1", "F2", "F3"].indexOf(ev.key);
    if (i >= 0) setView(VIEWS[i]);
  });
  $("soundToggle").addEventListener("change", (ev) => { soundOn = ev.target.checked; });
  $("replay").addEventListener("click", () => startSeq());
  setView("v1");
  if (reduced) {
    breathe(0);
    drawTraces();
  } else {
    startLoop();
  }
}

/* hooks de chrome de fake-os per a proves i captures */
ONA.setView = setView;
ONA.jump = jump;
ONA.replay = startSeq;
ONA.halt = clearTimers;
ONA.step = (dt) => { breathe(dt); drawTraces(); };
ONA.script = () => SCRIPT.map((s) => ({ id: s.id, voice: s.voice || "", user: s.user || "" }));
ONA.icons = (v) => screens[v].icons.filter((ic) => ic.classList.contains("up")).length;
ONA.iconsEls = (v) => screens[v].icons;
ONA.traceD = (v) => screens[v].path.getAttribute("d");
ONA.amp = (v) => breath[v].ampNow;
ONA.panel = () => screens.v3.panel;
ONA.traceEl = (v) => screens[v].svg;
ONA.caption = () => ({ user: $("cap-user").textContent, voice: $("cap-voice").textContent });
window.HER = ONA;

if (typeof document !== "undefined" && document.getElementById) boot();