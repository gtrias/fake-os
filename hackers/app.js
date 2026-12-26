"use strict";
/* GIBSON — Hackers (1995), per al dossier del Researcher
   (hackers-1995.md, etiquetes A-/B/C/I). Llenguatge visual seguit:
   torres de text translúcides (A-), vol de càmera entre torres sense
   cursor (A-), etiquetes de fitxer de contorn neó (A-), terra de
   placa de circuit lila (A-), murs de dades verd/groc i lila/vermell
   en atac (A-), virus en estil multimèdia dels 90 (A-) i filferro
   vermell per a l'amenaça física (A-). Textos, noms i icones són
   propis del tribut; el rètol «system command shell», «LAUNCHING» i
   «Da Vinci» els autoritza el dossier/encàrrec. Durades i ritmes:
   provisionals (Buit al dossier). Hooks d'inspecció de fake-os
   (chrome, no UI de la pel·lícula): window.HACKERS.* */

const $ = (id) => document.getElementById(id);
const body = document.body;

/* generador pseudoaleatori determinista (LCG): mateix patró que
   tron/app.js — captures i estats provisionals estables. */
function lcg(seed) {
  let s = (seed >>> 0) || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
const REDUCED = typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (REDUCED) body.classList.add("reduced");

const state = { view: "s1", attack: false, grow: 0, depth: 0, sel: 0, opened: null };

function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

/* ============ S1. ciutat de text ============ */

const WORDS = ["fitxer", "ones", "bloc", "rutes", "cotes", "corrent", "onda",
  "dada", "node", "sys", "gibson", "tribut", "escombraries", "worm", "mapa", "factor"];

/* càmera del vol (A-: la càmera vola entre les torres, gira i s'hi apropa) */
const cam = { x: 0, z: 0, yaw: 0, zoom: 1 };
const towerEls = [];

function s1BuildCity() {
  const rnd = lcg(7);
  const layers = [$("layerFar"), $("layerMid"), $("layerNear")];
  for (let i = 0; i < 18; i++) {
    const t = document.createElement("div");
    t.className = "tower" + (i % 4 === 1 ? " mal" : "");
    t.style.left = Math.round(4 + rnd() * 88) + "%";
    t.style.top = Math.round(14 + rnd() * 52) + "%";
    const h = Math.round(160 + rnd() * 240);
    const w = Math.round(56 + rnd() * 84);
    t.style.width = w + "px";
    t.style.height = h + "px";
    const rows = Math.floor(h / 12);
    for (let l = 0; l < rows; l++) {
      const ln = document.createElement("span");
      ln.className = "tl";
      let row = "";
      const n = 4 + Math.floor(rnd() * 6);
      for (let k = 0; k < n; k++) row += WORDS[Math.floor(rnd() * WORDS.length)] + " ";
      ln.textContent = row;
      t.appendChild(ln);
    }
    layers[i % 3].appendChild(t);
    towerEls.push(t);
  }
  /* etiquetes de fitxer que suren entre les torres (A-); △ marca
     directori (C, scifiinterfaces). Noms propis del tribut. */
  const rnd2 = lcg(23);
  const fl = $("flabels");
  const NAMES = [
    ["CORRENTS", "△", "c-y"], ["ONDES", "□", "c-m"], ["BLOC 7", "△", "c-y"],
    ["RUTES", "□", ""], ["COTES", "□", "c-m"], ["DADES", "△", ""],
  ];
  for (const nm of NAMES) {
    const el = document.createElement("div");
    el.className = "flabel" + (nm[2] ? " " + nm[2] : "");
    el.style.left = Math.round(6 + rnd2() * 84) + "%";
    el.style.top = Math.round(12 + rnd2() * 60) + "%";
    const name = document.createElement("span");
    name.textContent = nm[0];
    const sym = document.createElement("span");
    sym.className = "fsym";
    sym.textContent = nm[1];
    el.appendChild(name);
    el.appendChild(sym);
    fl.appendChild(el);
  }
}

/* vol de càmera: simulació 2.5D — cada capa de paral·laxi es mou, gira
   i zoom amb el seu factor (A-: la càmera vola entre les torres, gira
   i s'hi apropa). */
const LAYER_F = { layerFar: 0.35, layerMid: 0.7, layerNear: 1.15 };
function applyCam() {
  for (const id of Object.keys(LAYER_F)) {
    const f = LAYER_F[id];
    $(id).style.transform =
      "translate(" + Math.round(-cam.x * f) + "px, " + Math.round(-cam.z * f * 0.4) + "px) " +
      "rotate(" + (cam.yaw * f).toFixed(1) + "deg) " +
      "scale(" + (1 + (cam.zoom - 1) * f).toFixed(3) + ")";
  }
}

/* ---- navegació per fitxers: llistes de contorn (A-/C) ---- */

const TREE = {
  root: [
    { t: "dir", name: "escombraries", child: "escombraries" },
    { t: "dir", name: "corrents", child: "corrents" },
    { t: "file", name: "informe_mineral" },
    { t: "file", name: "planta_gibson" },
  ],
  escombraries: [
    { t: "file", name: "worm" },        /* el worm amagat (C, scifiinterfaces) */
    { t: "file", name: "brossa_0912" },
  ],
  corrents: [
    { t: "file", name: "mapa_ons" },
    { t: "file", name: "factor_h" },
  ],
};
const SYM = { dir: "△", file: "□" };

function activeEntries() {
  return state.depth === 1 && state.opened ? TREE[state.opened] : TREE.root;
}

function makeRow(it, isSel) {
  const r = document.createElement("div");
  r.className = "row" + (isSel ? " sel" : "");
  const sym = document.createElement("span");
  sym.className = "sym";
  sym.textContent = SYM[it.t];
  r.appendChild(sym);
  r.appendChild(document.createTextNode(" " + it.name));
  return r;
}

function renderNav() {
  const rootEl = $("listRoot");
  clear(rootEl);
  TREE.root.forEach((it, i) =>
    rootEl.appendChild(makeRow(it, state.depth === 0 && state.sel === i)));
  const childEl = $("listChild");
  if (state.depth === 1 && state.opened) {
    childEl.hidden = false;
    clear(childEl);
    TREE[state.opened].forEach((it, i) => childEl.appendChild(makeRow(it, state.sel === i)));
  } else {
    childEl.hidden = true;
    clear(childEl);
  }
}

function navMove(d) {
  const n = activeEntries().length;
  state.sel = Math.max(0, Math.min(n - 1, state.sel + d));
  renderNav();
}

let previewIter = 0;
let previewTimer = null;

function renderPreview() {
  previewIter++;
  /* previsualització amb notació matemàtica i fractals (C: la del
     worm mostra fractals i notació; aquí genèrica, provisional) */
  $("previewBody").textContent =
    "∮ E·dl = −dΦ/dt\nz → z² + c\nΣ n·2ⁿ\niter " + String(previewIter).padStart(4, "0");
}

function showPreview(name) {
  previewIter = 0;
  $("preview").hidden = false;
  $("previewTitle").textContent = name;
  renderPreview();
  if (!previewTimer && !REDUCED) previewTimer = setInterval(renderPreview, 240);
}

function hidePreview() {
  $("preview").hidden = true;
  if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
}

function navEnter() {
  const it = activeEntries()[state.sel];
  if (!it) return;
  if (it.t === "dir") {
    state.opened = it.child;
    state.depth = 1;
    state.sel = 0;
    hidePreview();
    renderNav();
  } else {
    showPreview(it.name);
  }
}

function navBack() {
  if (!$("preview").hidden) { hidePreview(); return; }
  if (state.depth === 1) {
    state.depth = 0;
    state.opened = null;
    state.sel = 0;
    renderNav();
  }
}

/* ============ S2. murs de dades ============ */

const WALL_COLS = 20;
const WALL_ROWS = 10;
const blkEls = [];
let s2Timer = null;

function s2Build() {
  const g = $("wallGrid");
  clear(g);
  blkEls.length = 0;
  const rnd = lcg(41);
  for (let i = 0; i < WALL_COLS * WALL_ROWS; i++) {
    const b = document.createElement("div");
    const r = rnd();
    const col = r < 0.06 ? "c-r" : (r < 0.32 ? "c-y" : "c-g");
    b.className = "blk on " + col;
    if (rnd() < 0.18) b.classList.remove("on");
    g.appendChild(b);
    blkEls.push(b);
  }
}

/* els blocs s'encenen i s'apaguen (A-); ritme provisional */
function s2Start() {
  if (s2Timer || REDUCED) return;
  const rnd = lcg(43);
  s2Timer = setInterval(() => {
    for (let k = 0; k < 6; k++) {
      const b = blkEls[Math.floor(rnd() * blkEls.length)];
      if (b) b.classList.toggle("on");
    }
  }, 140);
}

/* ============ S3. virus i atacs ============ */

const s3 = { pos: 0, timer: null };

function s3BuildCols(extraRows) {
  const wrap = $("s3Cols");
  clear(wrap);
  const rnd = lcg(97 + state.grow);
  const rows = 8 + extraRows;
  for (let c = 0; c < 24; c++) {
    const col = document.createElement("div");
    col.className = "ncol " + (c % 3 === 1 ? "t1" : c % 3 === 2 ? "t2" : "");
    let txt = "";
    for (let r = 0; r < rows; r++) {
      let line = "";
      for (let k = 0; k < 6; k++) line += Math.floor(rnd() * 10);
      txt += line + "\n";
    }
    col.textContent = txt;
    wrap.appendChild(col);
  }
}

function placeMuncher() {
  $("muncher").style.left = Math.round(s3.pos) + "%";
}

function eatUpTo() {
  const cols = $("s3Cols").children;
  const cut = Math.floor((s3.pos / 100) * cols.length);
  for (let i = 0; i < cut; i++) {
    if (!cols[i].classList.contains("eaten")) cols[i].classList.add("eaten");
  }
}

/* LLANÇA: personatge de dibuix que recorre la pantalla menjant-se
   columnes de números (A-); text gran en groc i icona rodona groga */
function launch() {
  $("s3Attack").hidden = false;
  s3.pos = 0;
  s3BuildCols(state.grow * 2);
  placeMuncher();
  $("s3Dot").classList.add("run");
  clearInterval(s3.timer);
  if (REDUCED) { s3.pos = 55; placeMuncher(); eatUpTo(); return; }
  s3.timer = setInterval(() => {
    s3.pos = Math.min(100, s3.pos + 2);
    placeMuncher();
    eatUpTo();
    if (s3.pos >= 100) { clearInterval(s3.timer); s3.timer = null; }
  }, 90);
}

/* INFECTA: amenaça física Da Vinci — rostre posteritzat, petrolier
   de filferro vermell i mosaic amb lectures verdes (A-) */
function buildMosaic() {
  const tiles = $("dvTiles");
  clear(tiles);
  const NS = "http://www.w3.org/2000/svg";
  for (let i = 0; i < 12; i++) {
    const t = document.createElement("div");
    t.className = "tile";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 40 40");
    if (i % 3 === 2) {
      /* silueta de vaixell en vermell (A-) */
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", "M4 24 L12 18 L30 18 L36 24 L30 30 L8 30 Z");
      p.setAttribute("fill", "#d02838");
      svg.appendChild(p);
    } else {
      /* silueta de rostre en vermell (A-) */
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", "20"); c.setAttribute("cy", "16"); c.setAttribute("r", "9");
      c.setAttribute("fill", "#d02838");
      const m = document.createElementNS(NS, "path");
      m.setAttribute("d", "M12 27 L28 27 L26 34 L14 34 Z");
      m.setAttribute("fill", "#d02838");
      svg.appendChild(c);
      svg.appendChild(m);
    }
    tiles.appendChild(t);
    t.appendChild(svg);
  }
  /* petites lectures verdes (A-); valors propis del tribut */
  $("dvRead").textContent =
    "RUMB 041 · VELOCITAT 12\nCÀRREGA 84% · RUMIG 2\nAVÍS: ESCULL A BABORD";
}

function infect() {
  $("s3Davinci").hidden = false;
  buildMosaic();
  if (!REDUCED) $("tankerSvg").classList.add("move");
}

/* CREIX: el virus creix (provisional): icones més grans i més files
   de columnes si l'atac és en marxa */
function grow() {
  state.grow++;
  $("growCount").textContent = "CREIX: " + state.grow;
  $("s3Icons").style.transform = "scale(" + (1 + 0.08 * state.grow) + ")";
  if (!$("s3Attack").hidden) s3BuildCols(state.grow * 2);
}

/* ============ atac global (chrome) ============ */

function setAttack(on) {
  state.attack = !!on;
  body.classList.toggle("attack", state.attack);
  $("btn-attack").setAttribute("aria-pressed", state.attack ? "true" : "false");
}

/* ============ navegació entre vistes (chrome) ============ */

const VIEWS = ["s1", "s2", "s3"];
const inited = { s1: false, s2: false, s3: false };
const INIT = {
  s1: () => { s1BuildCity(); renderNav(); applyCam(); },
  s2: () => { s2Build(); s2Start(); },
  s3: () => {},
};

function setView(v) {
  if (VIEWS.indexOf(v) === -1) return;
  state.view = v;
  for (const k of VIEWS) {
    $("view-" + k).hidden = k !== v;
    $("tab-" + k).setAttribute("aria-selected", k === v ? "true" : "false");
  }
  for (const k of VIEWS) body.classList.remove("view-" + k);
  body.classList.add("view-" + v);
  if (!inited[v]) { inited[v] = true; INIT[v](); }
}

/* ============ teclat ============ */

window.addEventListener("keydown", (e) => {
  const k = e.key;
  if (k === "F1") { e.preventDefault(); setView("s1"); return; }
  if (k === "F2") { e.preventDefault(); setView("s2"); return; }
  if (k === "F3") { e.preventDefault(); setView("s3"); return; }
  if (state.view === "s1") {
    switch (k) {
      case "w": case "W": cam.z += 60; break;
      case "s": case "S": cam.z -= 60; break;
      case "a": case "A": cam.yaw -= 12; break;
      case "d": case "D": cam.yaw += 12; break;
      case "q": case "Q": cam.x -= 60; break;
      case "e": case "E": cam.x += 60; break;
      case "z": case "Z": cam.zoom = Math.min(2.4, +(cam.zoom + 0.2).toFixed(2)); break;
      case "x": case "X": cam.zoom = Math.max(0.6, +(cam.zoom - 0.2).toFixed(2)); break;
      case "ArrowUp": e.preventDefault(); navMove(-1); return;
      case "ArrowDown": e.preventDefault(); navMove(1); return;
      case "Enter": e.preventDefault(); navEnter(); return;
      case "Backspace": e.preventDefault(); navBack(); return;
      default: return;
    }
    e.preventDefault();
    applyCam();
  } else if (state.view === "s3") {
    if (k === "l" || k === "L") launch();
    else if (k === "i" || k === "I") infect();
    else if (k === "c" || k === "C") grow();
  }
});

/* ============ enllaços UI (chrome + panell S3) ============ */

$("tab-s1").addEventListener("click", () => setView("s1"));
$("tab-s2").addEventListener("click", () => setView("s2"));
$("tab-s3").addEventListener("click", () => setView("s3"));
$("btn-attack").addEventListener("click", () => setAttack(!state.attack));
$("btnLaunch").addEventListener("click", launch);
$("btnInfect").addEventListener("click", infect);
$("btnGrow").addEventListener("click", grow);

/* arrencada */
setView("s1");

/* Hooks d'inspecció: no són UI de la pel·lícula. */
window.HACKERS = {
  state, cam, TREE,
  setView, setAttack,
  launch, infect, grow,
  nav: { move: navMove, enter: navEnter, back: navBack },
  towerCount: () => towerEls.length,
  towers: () => towerEls,
};