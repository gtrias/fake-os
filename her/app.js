"use strict";
/* WAVE — a Her (2013) tribute for fake-os.
   Researcher dossier: her-2013.md (tags A-/B/C/I, revision
   2027-01-26). Tribute, not copy: own name (WAVE), own palette and
   redrawn trace; the wavy trace and the «OS1» mark are film
   identifying elements and are not reproduced (dossier
   recommendation; the checklist asks for own drawing, not the OS1 trace).
   Principles (A-): warm almost-empty screen, a single element that
   breathes, voice setup with short personal questions that
   cut the answers, faceless voice-only assistant.
   (I) palette, typography, chimes, rhythms and simulated subtitles are
   the tribute's own: the dossier has a Gap for the film's font and sound,
   and the dialogue is not transcribed.
   Fake-os chrome hooks (not system UI): window.HER.* */

const $ = (id) => document.getElementById(id);

/* ---- estat ---- */
const WAVE = {
  state: { view: "v1", seq: -1, morph: 0, morphTarget: 0, faded: false },
  beepAttempts: 0,
  lastBeep: null,
};

/* ---- sound: soft chime at the end of the loading (I, not analysed) ---- */
let soundOn = true;
let actx = null;
function chime() {
  if (!soundOn) return;
  WAVE.beepAttempts++;
  WAVE.lastBeep = 523;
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
  } catch { /* sound is optional and provisional */ }
}

/* ---- trace: tribute's own drawing (checklist: not the OS1 trace) ---- */
/* A single trace that makes smooth waves like a ribbon and closes in a circle
   when the loading ends (A- principle). The wave, the amplitude and the ring
   are redrawn (I): open and symmetric waves, not the film's
   tangled ribbon. */
const TRACE = { w: 640, h: 360, n: 56 };

function tracePoint(u, phase, amp, morph) {
  const { w, h } = TRACE;
  const env = Math.sin(Math.PI * u); /* tapering at the ends */
  const x = w * (0.2 + 0.6 * u);
  const y = h / 2 + amp * env * Math.sin(u * Math.PI * 3.1 + phase);
  const a = -Math.PI / 2 + u * Math.PI * 2; /* closing ring */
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

/* ---- breath: a single element that lives (dossier principle) ---- */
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

/* ---- creation ---- */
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

/* corner icons: thin-outline little squares with a simple
   symbol; the first one, red (A- 1:14–1:26). Redrawn (I). */
const ICON_SYMBOLS = [
  "", /* 0: plain red square */
  "M 5 13 L 15 7", /* 1: diagonal */
  "M 10 7.5 a 2.5 2.5 0 1 0 0.01 0", /* 2: circle */
  "M 10 9.6 a 0.5 0.5 0 1 0 0.01 0", /* 3: dot */
  "M 10 6.5 L 10 13.5 M 6.5 10 L 13.5 10", /* 4: cross */
  "M 6 13.5 L 13 6.5 L 14.5 8", /* 5: pen */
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

/* ============ V3. voice setup sequence (simulated) ============ */
/* Neutral voice asking three short personal questions (A- descriptions:
   sociability, man's or woman's voice, relationship with the mother),
   cutting the answers before they end and asking to wait (A-);
   at the end the trace closes in a circle, the icons rise one by one and
   the rectangle fades leaving the cream screen (A- 1:14–1:26).
   The texts are own paraphrases: the dossier does not transcribe the
   dialogue (I, provisional). No face or avatar (A-/C). */
const SCRIPT = [
  { id: "greet", voice: "Hi. Before we start, three short questions.", ms: 2400, reset: true },
  { id: "q1", voice: "How extroverted are you?", ms: 2200 },
  { id: "a1", user: "Well the truth is that with new people", ms: 1700, cut: 0.62 },
  { id: "w1", voice: "One moment, please.", ms: 1700 },
  { id: "q2", voice: "Do you want a man's or a woman's voice?", ms: 2200 },
  { id: "a2", user: "Any one you like, but I prefer", ms: 1500, cut: 0.55 },
  { id: "w2", voice: "Hold on a second.", ms: 1700 },
  { id: "q3", voice: "What is your relationship with your mother like?", ms: 2400 },
  { id: "a3", user: "It's a complicated relationship, I would say", ms: 1700, cut: 0.6 },
  { id: "w3", voice: "I'm here now. Let me load.", ms: 1900 },
  { id: "circle", morph: true, ms: 3200 },
  { id: "fade", fade: true, chime: true, ms: 2400 },
  { id: "done", voice: "Thanks for waiting. I'm here.", ms: 0 },
];
const CIRCLE = 10;
const FADE = 11;
const TYPE_MS = 70; /* (I) provisional keyboard speed */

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
        if (n >= cut) clearInterval(typeTimer); /* the system cuts the answer */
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
  WAVE.state.morph = 0;
  WAVE.state.morphTarget = 0;
  WAVE.state.faded = false;
  screens.v3.panel.classList.remove("faded");
  screens.v3.svg.classList.remove("faded");
  $("cap-user").textContent = "";
  $("cap-voice").textContent = "";
}

function applyStep(i, instant) {
  const s = SCRIPT[i];
  WAVE.state.seq = i;
  setCaption(s, instant);
  updateIcons("v3", iconCount(i));
  if (s.morph || i > CIRCLE) {
    WAVE.state.morphTarget = 1;
    if (instant) WAVE.state.morph = 1;
  }
  if (s.fade || i > FADE) {
    WAVE.state.faded = true;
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
  /* replays the cut line: the last user step before i (A-) */
  for (let j = i; j >= 1; j--) {
    if (SCRIPT[j].user) {
      $("cap-user").textContent = cutText(SCRIPT[j]);
      break;
    }
  }
  applyStep(i, true);
  drawTraces();
}

/* ============ navigation and drawing (chrome) ============ */
const VIEWS = ["v1", "v2", "v3"];
function setView(v) {
  WAVE.state.view = v;
  document.body.className = "view-" + v;
  VIEWS.forEach((id) => {
    $("view-" + id).hidden = id !== v;
    $("tab-" + id).setAttribute("aria-selected", String(id === v));
  });
  $("replay").hidden = v !== "v3";
  if (v === "v3" && WAVE.state.seq < 0) startSeq();
  drawTraces();
}

function drawTraces() {
  const b1 = breath.v1;
  const b2 = breath.v2;
  screens.v1.path.setAttribute("d", tracePath(b1.phase, b1.ampNow, 0));
  screens.v2.path.setAttribute("d", tracePath(b2.phase, b2.ampNow, 0));
  screens.v3.path.setAttribute("d", tracePath(b1.phase, b1.ampNow, WAVE.state.morph));
}

let reduced = false;
function startLoop() {
  const step = (ts) => {
    const dt = Math.min(60, ts - (startLoop.last ?? ts));
    startLoop.last = ts;
    breathe(dt);
    const t = WAVE.state.morphTarget;
    WAVE.state.morph += (t - WAVE.state.morph) * Math.min(1, dt * 0.004);
    if (Math.abs(t - WAVE.state.morph) < 0.001) WAVE.state.morph = t;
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

/* fake-os chrome hooks for tests and captures */
WAVE.setView = setView;
WAVE.jump = jump;
WAVE.replay = startSeq;
WAVE.halt = clearTimers;
WAVE.step = (dt) => { breathe(dt); drawTraces(); };
WAVE.script = () => SCRIPT.map((s) => ({ id: s.id, voice: s.voice || "", user: s.user || "" }));
WAVE.icons = (v) => screens[v].icons.filter((ic) => ic.classList.contains("up")).length;
WAVE.iconsEls = (v) => screens[v].icons;
WAVE.traceD = (v) => screens[v].path.getAttribute("d");
WAVE.amp = (v) => breath[v].ampNow;
WAVE.panel = () => screens.v3.panel;
WAVE.traceEl = (v) => screens[v].svg;
WAVE.caption = () => ({ user: $("cap-user").textContent, voice: $("cap-voice").textContent });
window.HER = WAVE;

if (typeof document !== "undefined" && document.getElementById) boot();