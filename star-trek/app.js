"use strict";
/* LYRA — homenatge a Star Trek TNG (1987–94) per a fake-os.
   Dossier del Researcher: star-trek-tng-lcars.md (etiquetes A-/B/C/I).
   El disseny de pantalles de la sèrie és protegit per CBS: aquí no hi
   ha nom, siluetes de colzes, paleta ni textos de la sèrie. Tot el
   que no surt a cap fotograma va marcat com a provisional (I):
   paleta, tipografia, pitets, disposicions.
   Hooks de chrome de fake-os (no UI del sistema): window.LYRA.* */

const $ = (id) => document.getElementById(id);

/* colors: variables CSS provisionals amb el mateix nom a style.css */
function cssVar(name, fallback) {
  if (typeof getComputedStyle === "function") {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name);
    if (v && v.trim()) return v.trim();
  }
  return fallback;
}

/* aleatorietat determinista (LCG): captures reproduïbles */
let _seed = 246813579;
function rnd() {
  _seed = (_seed * 1103515245 + 12345) & 0x7fffffff;
  return _seed / 0x7fffffff;
}

/* ---- so: pitets quadrats curts (I, no analitzats al dossier) ---- */
let soundOn = true;
let actx = null;
const LYRA = {
  state: { view: "v1" },
  touched: 0,
  beepAttempts: 0,
  lastBeep: null,
  scan: 41,
};
function beep(freq, dur) {
  if (!soundOn) return;
  LYRA.beepAttempts++;
  LYRA.lastBeep = freq;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    actx = actx || new AC();
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.value = 0.03;
    osc.connect(gain);
    gain.connect(actx.destination);
    osc.start();
    osc.stop(actx.currentTime + dur);
  } catch { /* el so és opcional i provisional */ }
}

/* ---- utilitats de creació ---- */
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
const SVG_NS = "http://www.w3.org/2000/svg";
function sv(tag, attrs) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

/* ============ V1. Consola tàctil plana (A- 1:12–1:19, 3:29) ============ */
/* grups separats per barres de color; botons rectangulars arrodonits;
   cap tecla física: només tocs (A-). Disposició i colors propis (I). */
const CONSOLE_GROUPS = [
  { bar: "k-butter", rows: [
    [{ k: "k-butter", label: "escuts" }, { k: "k-teal", label: "sensors" }, { k: "k-butter" }, { k: "k-orchid", label: "fotons" }],
    [{ k: "k-teal" }, { k: "k-butter", label: "potència" }, { k: "k-coral" }],
    [{ k: "k-butter" }, { k: "k-teal" }, { k: "k-orchid" }],
  ] },
  { bar: "k-teal", rows: [
    [{ k: "k-orchid", label: "nav" }, { k: "k-butter" }, { k: "k-butter" }, { k: "k-teal", label: "com" }],
    [{ k: "k-butter" }, { k: "k-teal" }, { k: "k-coral", label: "vida" }, { k: "k-butter" }],
  ] },
  { bar: "k-coral", rows: [
    [{ k: "k-coral", label: "ops" }, { k: "k-teal" }, { k: "k-orchid" }, { k: "k-butter" }, { k: "k-teal" }],
    [{ k: "k-teal" }, { k: "k-butter" }, { k: "k-coral" }, { k: "k-teal" }],
  ] },
  { bar: "k-orchid", rows: [
    [{ k: "k-butter" }, { k: "k-butter", label: "comms" }, { k: "k-coral" }, { k: "k-teal", label: "tacs" }],
    [{ k: "k-teal" }, { k: "k-orchid" }, { k: "k-butter", label: "escan" }, { k: "k-coral" }],
  ] },
];

const consoleButtons = [];
function buildConsole() {
  const root = $("console");
  for (const g of CONSOLE_GROUPS) {
    const grp = el("div", "grp");
    grp.appendChild(el("div", "bar " + g.bar));
    for (const row of g.rows) {
      const r = el("div", "row");
      for (const b of row) {
        const btn = el("button", "btn " + b.k, b.label || "");
        btn.type = "button";
        btn.setAttribute("data-label", b.label || ("blk-" + consoleButtons.length));
        btn.addEventListener("click", () => touchConsole(btn));
        consoleButtons.push(btn);
        r.appendChild(btn);
      }
      grp.appendChild(r);
    }
    root.appendChild(grp);
  }
}
function touchConsole(btn) {
  const i = consoleButtons.indexOf(btn);
  beep(560 + (i % 5) * 90, 0.05);
  btn.classList.toggle("lit");
  LYRA.touched++;
  $("status").textContent = "toc: " + btn.getAttribute("data-label");
}

/* ============ V2. Panell mural de dades (A- 2:31–2:55, 3:29) ============ */
/* marcs de corba dibuixats de nou: arcs de questó amb cap rodó i buits,
   no els colzes de la sèrie. Barres arrodonides, xifres en verd/blanc
   (A-), finestres petites a les cantonades (A-). */
function arcFrame(colorA, colorB) {
  const s = sv("svg", { viewBox: "0 0 200 160" });
  s.appendChild(sv("path", {
    d: "M 14 150 A 136 136 0 0 1 150 14", fill: "none",
    stroke: colorA, "stroke-width": 16, "stroke-linecap": "round",
  }));
  s.appendChild(sv("path", {
    d: "M 46 150 A 104 104 0 0 1 150 46", fill: "none",
    stroke: colorB, "stroke-width": 4, "stroke-linecap": "round",
  }));
  s.appendChild(sv("circle", { cx: 172, cy: 14, r: 7, fill: colorB }));
  return s;
}

const wall = { cols: 0, segs: 0, digits: [], corners: 0 };
function buildWall() {
  const root = $("wall");
  const f1 = el("div", "frame f-tl"); f1.appendChild(arcFrame(cssVar("--c-orchid", "#b18cd9"), cssVar("--c-coral", "#ef8f73"))); root.appendChild(f1);
  const f2 = el("div", "frame f-br"); f2.appendChild(arcFrame(cssVar("--c-teal", "#6fc7cd"), cssVar("--c-butter", "#e8c964"))); root.appendChild(f2);

  const cols = el("div", "cols");
  const small = ["k-mint", "k-teal", "k-ink", "k-orchid"];
  const big = ["k-butter", "k-orchid", "k-coral", "k-teal", "k-mint"];
  for (let c = 0; c < 10; c++) {
    const col = el("div", "col");
    const pal = c < 6 ? small : big;
    const n = c < 6 ? 8 + Math.floor(rnd() * 5) : 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const h = c < 6 ? 1.2 + rnd() * 2.2 : 2.8 + rnd() * 4;
      const seg = el("div", "seg " + pal[Math.floor(rnd() * pal.length)]);
      seg.style.height = h.toFixed(2) + "vh";
      col.appendChild(seg);
      wall.segs++;
    }
    cols.appendChild(col);
    wall.cols++;
  }
  root.appendChild(cols);

  const digits = el("div", "digits");
  const rows = [
    ["d-mint", "0451 · 084"], ["d-ink", "30040"], ["d-mint", "8692015"], ["d-ink", "2241 · 12"],
  ];
  for (const [cls, txt] of rows) {
    const d = el("div", cls, txt);
    digits.appendChild(d);
    wall.digits.push(txt);
  }
  root.appendChild(digits);

  const corners = [
    ["c-tl", ["reg 04 · escan", "buit: 0", "cua: −0.02"]],
    ["c-tr", ["reactor 84%", "deje 12 min", "fletxa γ"]],
    ["c-bl", ["coblerts ok", "pressió 1.0", "llum: calma"]],
    ["c-br", ["escan següent", "a 30 s", "nota: 7"]],
  ];
  for (const [cls, lines] of corners) {
    const w = el("div", "corner " + cls);
    for (const t of lines) w.appendChild(el("div", null, t));
    root.appendChild(w);
    wall.corners++;
  }
}

/* ============ V3. Esquema de la nau (A- 2:22–3:26) ============ */
/* tall lateral en línies blau clar sobre negre amb etiquetes petites
   (A-). El traç és una nau dibuixada per al tribut (I), no la de la
   sèrie: casc allargat, bombarda al davant, cub a pop amb dos mòduls. */
const SCHEMA_LABELS = ["pont", "proa", "casc", "eix", "cubs", "potència"];
function buildSchema() {
  const root = $("schema");
  const line = cssVar("--line", "#9fd4e8");
  const dim = cssVar("--ink-dim", "#8d8a80");
  const s = sv("svg", { viewBox: "0 0 1600 520", preserveAspectRatio: "xMidYMid meet" });
  const poly = (pts, w) => s.appendChild(sv("polygon", {
    points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: line, "stroke-width": w || 2,
  }));
  /* casc allargat */
  poly([[140, 290], [262, 246], [1178, 232], [1178, 318], [262, 332]]);
  /* bombarda de pont */
  poly([[430, 244], [472, 210], [562, 210], [602, 244]]);
  /* cub de pop */
  poly([[1178, 204], [1462, 204], [1462, 336], [1178, 336]]);
  /* dos mòduls (cubs) sota el cub */
  poly([[1222, 336], [1332, 336], [1332, 406], [1222, 406]]);
  poly([[1362, 336], [1452, 336], [1452, 392], [1362, 392]]);
  /* línies de coberta amb marcatges */
  for (const y of [262, 280, 298]) {
    s.appendChild(sv("line", { x1: 280, y1: y, x2: 1150, y2: y, stroke: line, "stroke-width": 1, opacity: .55 }));
    for (let x = 320; x < 1150; x += 70) {
      s.appendChild(sv("line", { x1: x, y1: y - 4, x2: x, y2: y + 4, stroke: line, "stroke-width": 1, opacity: .4 }));
    }
  }
  /* eix vertical del cub */
  s.appendChild(sv("line", { x1: 1318, y1: 204, x2: 1318, y2: 336, stroke: line, "stroke-width": 1, opacity: .6 }));
  /* etiquetes petites amb línia guia (A-) */
  const tags = [
    ["pont", 516, 186, 516, 208],
    ["proa", 150, 372, 200, 306],
    ["casc", 700, 392, 700, 334],
    ["eix", 1318, 170, 1318, 202],
    ["cubs", 1277, 452, 1277, 408],
    ["potència", 1408, 178, 1408, 202],
  ];
  for (const [label, tx, ty, lx, ly] of tags) {
    s.appendChild(sv("line", { x1: tx, y1: ty + 6, x2: lx, y2: ly, stroke: dim, "stroke-width": 1 }));
    const t = sv("text", { x: tx, y: ty, fill: dim, "font-size": 17, "letter-spacing": 2 });
    t.textContent = label.toUpperCase();
    s.appendChild(t);
  }
  root.appendChild(s);
}

/* ============ V4. Taula de situació (A- 1:49–1:58) ============ */
/* taula horitzontal amb gràfics il·luminats (Colors plans, sense
   ombres) i terminal vertical petit al costat (A-). */
function buildTable() {
  const root = $("htable");
  const pal = ["k-butter", "k-teal", "k-orchid", "k-coral", "k-mint"];
  const charts = [
    { cap: "flux de potència", type: "bars" },
    { cap: "escuts", type: "gauge" },
    { cap: "sonsors", type: "bars" },
  ];
  for (const c of charts) {
    const ch = el("button", "chart");
    ch.type = "button";
    ch.appendChild(el("div", "cap", c.cap));
    if (c.type === "bars") {
      const plot = el("div", "plot");
      for (let i = 0; i < 6; i++) {
        const b = el("div", "cb " + pal[Math.floor(rnd() * pal.length)]);
        b.style.height = 20 + Math.floor(rnd() * 75) + "%";
        plot.appendChild(b);
      }
      ch.appendChild(plot);
    } else {
      const line = cssVar("--c-teal", "#6fc7cd");
      const s = sv("svg", { viewBox: "0 0 200 90" });
      s.appendChild(sv("path", { d: "M 15 85 A 85 85 0 0 1 185 85", fill: "none", stroke: line, "stroke-width": 6, "stroke-linecap": "round" }));
      s.appendChild(sv("path", { d: "M 15 85 A 85 85 0 0 1 120 8", fill: "none", stroke: cssVar("--c-butter", "#e8c964"), "stroke-width": 6, "stroke-linecap": "round" }));
      ch.appendChild(s);
    }
    ch.appendChild(el("div", "readout d-mint", c.type === "gauge" ? "escuts 84%" : "flux 0.84"));
    ch.addEventListener("click", () => touchChart(ch, c.cap));
    root.appendChild(ch);
    LYRA.charts = (LYRA.charts || 0) + 1;
  }
  const side = el("div", "chart");
  side.appendChild(el("div", "cap", "situació"));
  side.appendChild(el("div", "readout d-ink", "escan " + String(LYRA.scan).padStart(3, "0")));
  const plot = el("div", "plot");
  for (let i = 0; i < 4; i++) {
    const b = el("div", "cb " + pal[i % pal.length]);
    b.style.height = 30 + Math.floor(rnd() * 60) + "%";
    plot.appendChild(b);
  }
  side.appendChild(plot);
  root.appendChild(side);

  const vt = $("vterm");
  vt.appendChild(el("div", "vcap", "terminal lateral · (I)"));
  const vrows = [
    ["vrow", "lyra 4.2 · niu vespra"],
    ["vrow alt", "curs: estable"],
    ["vrow", "reactor: 84%"],
    ["vblock k-teal", ""],
    ["vrow alt", "llum: calma"],
    ["vblock k-butter", ""],
    ["vrow", "deje: 12 min"],
    ["vrow alt", "fletxa: γ"],
  ];
  for (const [cls, txt] of vrows) vt.appendChild(el("div", cls, txt));
}
function touchChart(ch, cap) {
  beep(700, 0.05);
  LYRA.touched++;
  LYRA.scan++;
  const side = $("htable").children[3];
  side.children[1].textContent = "escan " + String(LYRA.scan).padStart(3, "0");
}

/* ============ navegació (chrome) ============ */
const VIEWS = ["v1", "v2", "v3", "v4"];
function setView(v) {
  if (!VIEWS.includes(v)) return;
  LYRA.state.view = v;
  for (const id of VIEWS) {
    $("view-" + id).hidden = id !== v;
    $("tab-" + id).setAttribute("aria-selected", id === v ? "true" : "false");
  }
  document.body.className = "view-" + v;
}

function boot() {
  buildConsole();
  buildWall();
  buildSchema();
  buildTable();
  for (const id of VIEWS) {
    $("tab-" + id).addEventListener("click", () => setView(id));
  }
  $("soundToggle").addEventListener("change", (e) => { soundOn = !!(e.target && e.target.checked); });
  window.addEventListener("keydown", (e) => {
    const i = ["F1", "F2", "F3", "F4"].indexOf(e.key);
    if (i >= 0) { setView(VIEWS[i]); e.preventDefault(); }
  });
  setView("v1");
}

/* hooks de chrome de fake-os per a proves i captures */
LYRA.setView = setView;
LYRA.touchConsole = (btn) => touchConsole(btn);
LYRA.buttons = () => consoleButtons;
LYRA.wall = () => wall;
LYRA.schemaLabels = () => SCHEMA_LABELS;
LYRA.status = () => $("status").textContent;
window.LYRA = LYRA;

if (typeof document !== "undefined" && document.getElementById) boot();