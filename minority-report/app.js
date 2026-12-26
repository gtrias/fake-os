"use strict";
/* VIDRE — homenatge a Minority Report (2002) per a fake-os.
   Dossier del Researcher: minority-report-2002.md (etiquetes A/A-/B/C/I,
   revisió 2027-01-26). Homenatge amb nom, dades i textos propis: cap
   diàleg ni text de pantalla de la pel·lícula es transcriu.
   Principis (A-): pantalla de vidre transparent i corbada gran com una
   paret; fragments de visió en gris i blanc sense marc amb les vores
   difuminades que suren a profunditats diferents; franja de xifres
   petites a la vora de dalt; fitxes de persones, llistes de cerca i
   plànols dibuixats de nou; gestos amplis de director d'orquestra amb
   guants negres i cap cursor.
   Provisional (I): la paleta i la monoestreta són valors de treball de
   les mostres del dossier; el ritme de la deriva, les disposicions i els
   llindars dels gestos no estan documentats.
   Hooks de chrome de fake-os (no UI del sistema): window.VIDRE.* */

const $ = (id) => document.getElementById(id);

/* ---- estat ---- */
const VIDRE = { state: { view: "v1", paused: false, t: 0 } };

/* ---- dades del tribut (invenció; no es copien de la pel·lícula) ---- */
const FILES = [
  { name: "M. ALSINA I COMAS", rows: ["DISTRICTE 7 · C. LLOMBA 14", "ESTAT: ENTREVISTA PENDENT", "VISIÓ 12-B · FRAG. 04"] },
  { name: "J. BERGUÉ I PRATS", rows: ["PG. MARFÀ 3 · 18:47", "ESTAT: VISA DE DETENCIÓ", "VISIÓ 12-B · FRAG. 06"] },
  { name: "L. CASTELLS I RIU", rows: ["R. DEL FARC 22", "ESTAT: FITXER OBERT", "VISIÓ 11-A · FRAG. 02"] },
  { name: "R. FERRÀN I VIDAL", rows: ["AV. MIRADOR 108", "ESTAT: DETENCIÓ PROVISIONADA", "VISIÓ 12-B · FRAG. 07"] },
];
const SEARCH = {
  header: "CERCA PER ÀREA — DISTRICTE 7",
  rows: [
    "0447 · 18:47 · C. LLOMBA 14",
    "0448 · 18:52 · PG. MARFÀ 3",
    "0451 · 19:03 · R. DEL FARC 22",
    "0452 · 19:05 · AV. MIRADOR 108",
    "0455 · 19:11 · C. OGASSA 7",
    "0459 · 19:18 · PL. FONT 1",
    "0463 · 19:26 · R. NOV 44",
    "0466 · 19:31 · PG. MARFÀ 18",
    "0470 · 19:40 · C. LLOMBA 29",
    "0474 · 19:47 · AV. PARAL·LEL 77",
  ],
};
const STRIP = [
  "VISIÓ 12-B", "FRAG 04/09", "CAS 4471-D", "ARC 03", "PRECÒG 1·2·3 ACTIUS",
  "DISTRICTE 7", "LAT 41.38", "LON 2.17", "VÍCTIMA: VISIONADA",
  "ASSASSÍ: EN CERCLES", "GRAD 2.4", "SYNC 99.1%", "T-00:41:12",
  "UNITAT 12", "REGLÓ 0.4", "NIVELL 3", "CANAL 7", "BUF 128",
  "MOSTRA 04", "EIX 0.77", "RETARD 0.2",
];
const RULER = ["00", "20", "40", "60", "80", "100", "120"];
const ROOMS = ["SALÓ", "CUINA", "HAB. 1", "BANYS"];
const CLOCK_BASE = 18 * 3600 + 47 * 60 + 22; /* hora de la visió (I, provisional) */

/* ---- definició dels fragments (disposició i velocitats: I) ---- */
const DEFS = [
  { id: "f-street", kind: "street", z: 2, x: 0.16, y: 0.22, w: 0.30, h: 0.34, vx: 0.010, vy: 0.004, phase: 0.0 },
  { id: "f-figure", kind: "figure", z: 1, x: 0.55, y: 0.18, w: 0.22, h: 0.40, vx: -0.007, vy: 0.006, phase: 1.7 },
  { id: "f-rain", kind: "rain", z: 0, x: 0.30, y: 0.55, w: 0.34, h: 0.30, vx: 0.005, vy: -0.005, phase: 3.1 },
  { id: "f-file", kind: "file", z: 2, x: 0.68, y: 0.52, w: 0.20, h: 0.26, vx: -0.006, vy: -0.004, phase: 4.4 },
  { id: "f-list", kind: "list", z: 1, x: 0.08, y: 0.60, w: 0.18, h: 0.30, vx: 0.006, vy: 0.005, phase: 2.2 },
  { id: "f-plan", kind: "plan", z: 0, x: 0.40, y: 0.12, w: 0.26, h: 0.26, vx: -0.004, vy: 0.003, phase: 5.0 },
];

const fragsByView = { v1: [], v2: [] };
const built = { v1: false, v2: false };
let panelBuilt = false;
const clockEls = {};
const statusEls = {};
const BASE_OPACITY = [0.5, 0.72, 0.95]; /* profunditat: fons més tènue (A-) */

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
function clearEl(e) { while (e.children.length) e.removeChild(e.children[0]); }

/* ---- franja de xifres petites a la vora de dalt (A-) ---- */
function buildStrip(v) {
  const strip = $("strip-" + v);
  clearEl(strip);
  STRIP.forEach((tok) => strip.appendChild(el("span", "tok", tok)));
  clockEls[v] = el("span", "clk tok", "");
  strip.appendChild(clockEls[v]);
  statusEls[v] = el("span", "st", VIDRE.state.paused ? "ATURAT" : "CURS");
  strip.appendChild(statusEls[v]);
  tickClock();
}

function tickClock() {
  const s = CLOCK_BASE + Math.floor(VIDRE.state.t / 1000);
  const hh = String(Math.floor(s / 3600) % 24).padStart(2, "0");
  const mm = String(Math.floor(s / 60) % 60).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  for (const v of ["v1", "v2", "v3"]) {
    if (clockEls[v]) clockEls[v].textContent = hh + ":" + mm + ":" + ss;
  }
}

/* ---- fragments ---- */
function fillFrag(e, kind) {
  if (kind === "file") {
    e.appendChild(el("div", "photo"));
    const m = el("div", "meta");
    const f = FILES[1];
    m.appendChild(el("div", "f-name", f.name));
    f.rows.forEach((r) => m.appendChild(el("div", "f-row", r)));
    e.appendChild(m);
  } else if (kind === "list") {
    e.appendChild(el("div", "l-head", SEARCH.header));
    const box = el("div", "l-rows");
    SEARCH.rows.slice(0, 5).forEach((r) => box.appendChild(el("div", "l-row", r)));
    e.appendChild(box);
  } else if (kind === "plan") {
    const g = el("div", "p-grid");
    ROOMS.forEach((r) => g.appendChild(el("div", "p-room", r)));
    e.appendChild(g);
  }
  /* street/figure/rain: fons CSS pur, sense text */
}

function buildFragments(view) {
  const layer = $("layer-" + view);
  fragsByView[view] = DEFS.map((def) => {
    const e = el("div", "frag z" + def.z + " kind-" + def.kind);
    e.setAttribute("data-frag", def.id);
    e.style.width = def.w * 100 + "%";
    e.style.height = def.h * 100 + "%";
    fillFrag(e, def.kind);
    layer.appendChild(e);
    return { def, el: e, x: def.x, y: def.y, rot: 0, scale: 1, state: "drift", flungVx: 0, flingT: 0, dead: false };
  });
  built[view] = true;
}

function killFrag(view, f) {
  f.dead = true;
  f.el.remove();
  fragsByView[view] = fragsByView[view].filter((x) => x !== f);
}

function render(view) {
  const glass = $("glass-" + view);
  const W = glass.clientWidth || 1280;
  const H = glass.clientHeight || 960;
  for (const f of fragsByView[view]) {
    const wob = f.state === "held" || f.state === "flung"
      ? 0
      : Math.sin((VIDRE.state.t + f.def.phase * 900) / 1300) * 0.004;
    const px = (f.x + wob) * W;
    const py = (f.y + wob * 0.6) * H;
    f.el.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) +
      "px,0) rotate(" + f.rot.toFixed(1) + "deg) scale(" + f.scale.toFixed(2) + ")";
    const fade = f.state === "flung" ? Math.max(0, 1 - f.flingT / 900) : 1;
    f.el.style.opacity = String(BASE_OPACITY[f.def.z] * fade);
  }
}

/* ---- deriva i llançament ---- */
function step(dt) {
  VIDRE.state.t += dt;
  for (const view of ["v1", "v2"]) {
    if (!built[view]) continue;
    for (const f of fragsByView[view]) {
      if (f.state === "flung") {
        f.flingT += dt;
        f.x += f.flungVx * dt;
        if (f.flingT > 900) killFrag(view, f);
        continue;
      }
      if (f.state === "held") continue;
      if (!VIDRE.state.paused) {
        const sp = (0.6 + f.def.z * 0.45) * dt / 1000; /* paral·laxi per profunditat (I) */
        f.x += f.def.vx * sp;
        f.y += f.def.vy * sp;
        const mX = 0.02, mY = 0.06;
        if (f.x < mX) { f.x = mX; f.def.vx = Math.abs(f.def.vx); }
        if (f.x > 1 - mX - f.def.w) { f.x = 1 - mX - f.def.w; f.def.vx = -Math.abs(f.def.vx); }
        if (f.y < mY) { f.y = mY; f.def.vy = Math.abs(f.def.vy); }
        if (f.y > 0.94 - f.def.h) { f.y = 0.94 - f.def.h; f.def.vy = -Math.abs(f.def.vy); }
      }
    }
    render(view);
  }
  tickClock();
}

/* ============ gestos (V2, simulats amb ratolí o tàctil) ============ */
/* Gestos del dossier (A-): mà oberta endavant = aturar; escombrada
   lateral = apartar; pinça o roda = ampliar; gir de canell = girar;
   agafar i arrossegar = moure. Els llindars són provisionals (I). */
const pointers = new Map();
let held = null;
let twist = null;

function glassXY(e) {
  const g = $("glass-v2");
  const r = g.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
}

function fragAt(view, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const f of fragsByView[view]) {
    if (f.dead) continue;
    const inside = x >= f.x && x <= f.x + f.def.w && y >= f.y && y <= f.y + f.def.h;
    const d = inside
      ? -1 - f.def.z /* més proper a la càmera guanya */
      : Math.hypot(x - (f.x + f.def.w / 2), y - (f.y + f.def.h / 2));
    if (d < bestD) { bestD = d; best = f; }
  }
  return best && bestD <= 0.15 ? best : null;
}

function onDown(e) {
  const p = glassXY(e);
  pointers.set(e.pointerId, p);
  if (pointers.size === 1) {
    const f = fragAt("v2", p.x, p.y);
    held = {
      frag: f,
      dx: f ? p.x - f.x : 0,
      dy: f ? p.y - f.y : 0,
      t0: Date.now(),
      moved: 0,
      lx: p.x, ly: p.y, lt: Date.now(),
      vx: 0, vy: 0,
    };
    if (f) f.state = "held";
  } else if (pointers.size === 2) {
    const pts = [...pointers.values()];
    const target = (held && held.frag) ||
      fragAt("v2", (pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
    if (held && held.frag) held.frag.state = "drift";
    held = null;
    twist = {
      frag: target,
      a: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x),
      d: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
    };
  }
}

function onMove(e) {
  if (!pointers.has(e.pointerId)) return;
  const p = glassXY(e);
  pointers.set(e.pointerId, p);
  if (held && pointers.size === 1 && held.frag) {
    const f = held.frag;
    f.x = p.x - held.dx;
    f.y = p.y - held.dy;
    held.moved += Math.hypot(p.x - held.lx, p.y - held.ly);
    const now = Date.now();
    const dtms = Math.max(16, now - held.lt); /* terra: evita vx infinita (I) */
    held.vx = (p.x - held.lx) / dtms;
    held.vy = (p.y - held.ly) / dtms;
    held.lx = p.x; held.ly = p.y; held.lt = now;
  } else if (twist && twist.frag && pointers.size === 2) {
    const pts = [...pointers.values()];
    const a = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    twist.frag.rot += (a - twist.a) * 180 / Math.PI; /* gir de canell (A-) */
    twist.frag.scale = clamp(twist.frag.scale * (d / Math.max(0.01, twist.d)), 0.5, 2.4); /* pinça (A-) */
    twist.a = a;
    twist.d = d;
  }
}

function onUp(e) {
  pointers.delete(e.pointerId);
  if (twist && pointers.size < 2) twist = null;
  if (pointers.size === 0 && held) {
    const f = held.frag;
    const dtms = Date.now() - held.t0;
    const tap = held.moved < 0.02 && dtms < 400;
    if (f && tap) f.state = "drift";
    if (tap) {
      togglePaused(); /* mà oberta endavant: aturar/reprendre (A-) */
    } else if (f && Math.abs(held.vx) > 0.0012) {
      f.state = "flung"; /* escombrada lateral: apartar (A-) */
      f.flungVx = clamp(held.vx * 1.6, -0.004, 0.004);
      f.flingT = 0;
    } else if (f) {
      f.state = "drift";
    }
    held = null;
  }
}

function onWheel(e) {
  if (e.preventDefault) e.preventDefault();
  const p = glassXY(e);
  const f = fragAt("v2", p.x, p.y);
  if (f) f.scale = clamp(f.scale * (1 - (e.deltaY || 0) * 0.001), 0.5, 2.4); /* roda = ampliar (A-) */
}

function togglePaused() {
  VIDRE.state.paused = !VIDRE.state.paused;
  const label = VIDRE.state.paused ? "ATURAT" : "CURS";
  for (const v of ["v1", "v2", "v3"]) {
    if (statusEls[v]) statusEls[v].textContent = label;
  }
}

/* ---- V3: panell de dades ---- */
function buildPanel() {
  const panel = $("panel-v3");
  clearEl(panel);

  const colList = el("div", "pcol");
  colList.appendChild(el("div", "p-head", SEARCH.header));
  const body = el("div", "p-body");
  body.id = "panel-list";
  SEARCH.rows.forEach((r) => body.appendChild(el("div", "l-row", r)));
  colList.appendChild(body);
  const colList2 = el("div", "pcol");
  colList2.appendChild(el("div", "p-head", "VISIÓ 12-B — FRAGMENTS"));
  const body2 = el("div", "p-body");
  ["FRAG 04 · C. LLOMBA 14", "FRAG 05 · INTERSECCIÓ", "FRAG 06 · PG. MARFÀ 3",
   "FRAG 07 · AV. MIRADOR 108", "FRAG 08 · PATI INTERN", "FRAG 09 · ESCALA",
  ].forEach((r) => body2.appendChild(el("div", "l-row", r)));
  colList2.appendChild(body2);
  panel.appendChild(colList);
  panel.appendChild(colList2);

  const colFiles = el("div", "pcol");
  colFiles.appendChild(el("div", "p-head", "FITXES DE PERSONES"));
  const grid = el("div", "");
  grid.id = "panel-files";
  FILES.forEach((f) => {
    const c = el("div", "card3");
    c.appendChild(el("div", "photo"));
    const m = el("div", "meta");
    m.appendChild(el("div", "f-name", f.name));
    f.rows.forEach((r) => m.appendChild(el("div", "f-row", r)));
    c.appendChild(m);
    grid.appendChild(c);
  });
  colFiles.appendChild(grid);
  panel.appendChild(colFiles);

  const colPlans = el("div", "pcol");
  colPlans.appendChild(el("div", "p-head", "PLÀNOLS — C. LLOMBA 14"));
  const street = el("div", "plan-street");
  street.appendChild(el("div", "plot"));
  street.appendChild(el("div", "plot-label", "PARCELA 14"));
  colPlans.appendChild(street);
  const house = el("div", "plan-house");
  house.id = "panel-house";
  ROOMS.forEach((r) => house.appendChild(el("div", "p-room", r)));
  colPlans.appendChild(house);
  panel.appendChild(colPlans);

  const ruler = el("div", "ruler");
  ruler.id = "panel-ruler";
  RULER.forEach((t) => ruler.appendChild(el("span", "tick", t)));
  panel.appendChild(ruler);

  panelBuilt = true;
}

/* ---- navegació i cicle (chrome) ---- */
const VIEWS = ["v1", "v2", "v3"];

function setView(v) {
  VIDRE.state.view = v;
  document.body.className = "view-" + v;
  for (const x of VIEWS) $("view-" + x).hidden = x !== v;
  for (const x of VIEWS) {
    $("tab-" + x).setAttribute("aria-selected", x === v ? "true" : "false");
  }
  if (v === "v2" && !built.v2) buildFragments("v2");
  if (v === "v3" && !panelBuilt) buildPanel();
  if (v !== "v3") render(v);
}

let raf = 0;
let last = 0;
function frame(ts) {
  const dt = last ? Math.min(64, ts - last) : 16;
  last = ts;
  step(dt);
  raf = window.requestAnimationFrame(frame);
}
function startLoop() {
  if (!raf) {
    last = 0;
    raf = window.requestAnimationFrame(frame);
  }
}
function halt() {
  if (raf) window.cancelAnimationFrame(raf);
  raf = 0;
}

function boot() {
  buildStrip("v1");
  buildStrip("v2");
  buildStrip("v3");
  buildFragments("v1");
  const g = $("glass-v2");
  g.addEventListener("pointerdown", onDown);
  g.addEventListener("pointermove", onMove);
  g.addEventListener("pointerup", onUp);
  g.addEventListener("pointercancel", onUp);
  g.addEventListener("wheel", onWheel);
  window.addEventListener("keydown", (e) => {
    if (e.key === "F1") setView("v1");
    if (e.key === "F2") setView("v2");
    if (e.key === "F3") setView("v3");
  });
  for (const v of VIEWS) {
    $("tab-" + v).addEventListener("click", () => setView(v));
  }
  const reduced = typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setView(VIDRE.state.view);
  if (!reduced) startLoop();
}

/* hooks de chrome de fake-os per a proves i captures */
VIDRE.setView = setView;
VIDRE.step = step;
VIDRE.halt = halt;
VIDRE.tap = togglePaused;
VIDRE.frags = (v) => fragsByView[v]
  .filter((f) => !f.dead)
  .map((f) => ({ id: f.def.id, kind: f.def.kind, z: f.def.z, w: f.def.w, h: f.def.h, x: f.x, y: f.y, rot: f.rot, scale: f.scale, state: f.state }));
VIDRE.frag = (v, id) => {
  const f = fragsByView[v].find((x) => x.def.id === id && !x.dead);
  return f ? { x: f.x, y: f.y, rot: f.rot, scale: f.scale, state: f.state, w: f.def.w, h: f.def.h } : null;
};
VIDRE.strip = (v) => $("strip-" + v).textContent;
VIDRE.panel = () => ({
  rows: $("panel-list") ? $("panel-list").childCount : 0,
  cards: $("panel-files") ? $("panel-files").childCount : 0,
  ticks: $("panel-ruler") ? $("panel-ruler").childCount : 0,
  rooms: $("panel-house") ? $("panel-house").childCount : 0,
});
VIDRE.gest = {
  down: (fx, fy, id = 1) => {
    const r = $("glass-v2").getBoundingClientRect();
    onDown({ pointerId: id, clientX: r.left + fx * r.width, clientY: r.top + fy * r.height });
  },
  move: (fx, fy, id = 1) => {
    const r = $("glass-v2").getBoundingClientRect();
    onMove({ pointerId: id, clientX: r.left + fx * r.width, clientY: r.top + fy * r.height });
  },
  up: (fx, fy, id = 1) => {
    const r = $("glass-v2").getBoundingClientRect();
    onUp({ pointerId: id, clientX: r.left + fx * r.width, clientY: r.top + fy * r.height });
  },
  wheel: (fx, fy, dy) => {
    const r = $("glass-v2").getBoundingClientRect();
    onWheel({ clientX: r.left + fx * r.width, clientY: r.top + fy * r.height, deltaY: dy, preventDefault() {} });
  },
};
window.VIDRE = VIDRE;

if (typeof document !== "undefined" && document.getElementById) boot();