"use strict";
/* WOPR — WarGames (1983), per al dossier del Researcher
   (wargames-1983.md, etiquetes A-/C/I) i els fotogrames de refs/wopr/.

   QUÈ FA AQUEST FITXER:
   - un motor de terminal de teletip (lletra a lletra, cursor de bloc,
     dues espais després de cada punt, línia en blanc entre torns, la
     pantalla puja quan s'omple) compartit per S1 (cian) i S2 (verd);
   - S1: seqüència documentada — logon amb «INDENTIFICATION NOT
     RECOGNIZED BY SYSTEM» (ortografia de la pel·lícula, A-), Help,
     llista de jocs, conversa amb Joshua, tria de bàndol amb contorns
     vectorials discontinus, «AWAITING FIRST STRIKE COMMAND» amb línia
     gruixuda i llista d'objectius;
   - S2: text literal del dossier + taula de kill ratios + franja inferior
     fixa amb els dos comptadors que compten (A-); «ZERO» talla a S3;
   - S3: paret de pantalles — mapes vectorials, tres en ratlla, taula de
     pèrdues, llista d'estratègies tot NONE, missatge final lletra a
     lletra i marcadors taronja en segments;
   - navegació entre vistes: pestanyes (chrome de fake-os) i F1/F2/F3;
     DINS del vidre el ratolí no fa res (A-: «no se'n veu cap»).

   QUÈ FA DE PROPÒSIT NO FA:
   - cap so, cap veu, cap reflexió del monitor (no documentat o Buit);
   - les entrades no documentades reben cap resposta (no s'inventa res);
   - les durades (ritme de teletip, fases de S3) són provisionals: el
     dossier no mesura cap temps («Velocitat del text … Buit»).

   Hooks d'inspecció (NO són UI de la pel·lícula): window.WOPR.* */

const $ = (id) => document.getElementById(id);

/* ---------- elements ---------- */
const body = document.body;
const views = {
  s1: { sec: $("view-s1"), tab: $("tab-s1") },
  s2: { sec: $("view-s2"), tab: $("tab-s2") },
  s3: { sec: $("view-s3"), tab: $("tab-s3") },
};

/* ---------- motor de terminal ---------- */
const TYPE_MS = 24;   /* provisional: el dossier no mesura el ritme */
const LINE_MS = 90;   /* provisional: separació entre línies */

function makeTerm(output) {
  let cursor = null;
  let mode = "idle"; /* idle | typing | await */
  let prefix = "";
  let buf = "";
  let onEnter = null;
  let promptLn = null;
  let promptBuf = null;

  function scroll() { output.scrollTop = output.scrollHeight; }
  function el(tag, cls) {
    const d = document.createElement(tag);
    if (cls) d.className = cls;
    return d;
  }
  function dropCursor() {
    if (cursor && cursor.parentNode) cursor.remove();
    cursor = null;
  }
  function moveCursor(ln) {
    dropCursor();
    cursor = el("span", "cursor");
    ln.appendChild(cursor);
  }
  function clear() {
    while (output.firstChild) output.removeChild(output.firstChild);
    mode = "idle";
    dropCursor();
    promptLn = null;
    promptBuf = null;
  }
  /* tipa una línia lletra a lletra; text "" = línia en blanc instantània */
  function typeLine(text, cls, done, instant) {
    const ln = el("div", cls ? "ln " + cls : "ln");
    output.appendChild(ln);
    if (instant || text === "") {
      ln.textContent = text;
      scroll();
      done();
      return;
    }
    mode = "typing";
    let i = 0;
    const tick = () => {
      i += 1;
      ln.textContent = text.slice(0, i);
      moveCursor(ln);
      scroll();
      if (i < text.length) setTimeout(tick, TYPE_MS);
      else setTimeout(() => { dropCursor(); done(); }, LINE_MS);
    };
    tick();
  }
  function typeLines(lines, done, instant) {
    let idx = 0;
    const next = () => {
      if (idx >= lines.length) { if (done) done(); return; }
      const l = lines[idx++];
      typeLine(l.text, l.cls, next, instant);
    };
    next();
  }
  function prompt(pre, handler) {
    mode = "await";
    prefix = pre;
    buf = "";
    onEnter = handler;
    promptLn = el("div", "ln");
    promptBuf = el("span");
    promptLn.appendChild(document.createTextNode(pre));
    promptLn.appendChild(promptBuf);
    output.appendChild(promptLn);
    moveCursor(promptLn);
    scroll();
  }
  function submit() {
    const text = buf;
    buf = "";
    dropCursor();
    promptLn.textContent = prefix + text;
    promptLn.classList.add("usr");
    promptLn = null;
    promptBuf = null;
    mode = "idle";
    scroll();
    return text;
  }
  function key(k) {
    if (mode !== "await") return false;
    if (k === "Enter") { const t = submit(); if (onEnter) onEnter(t); return true; }
    if (k === "Backspace") { buf = buf.slice(0, -1); promptBuf.textContent = buf; return true; }
    if (k.length === 1) { buf += k; promptBuf.textContent = buf; return true; }
    return false;
  }
  return {
    output, clear, typeLine, typeLines, prompt, key, el, scroll,
    get mode() { return mode; },
  };
}

/* ---------- navegació entre vistes ---------- */
let current = "s1";
const inited = { s1: false, s2: false, s3: false };
function setView(v) {
  if (!views[v]) return;
  current = v;
  for (const k of Object.keys(views)) {
    views[k].sec.hidden = k !== v;
    views[k].tab.setAttribute("aria-selected", k === v ? "true" : "false");
  }
  body.className = "view-" + v;
  if (!inited[v]) { inited[v] = true; INIT[v](); }
}

/* init lazy per vista (les funcions estan declarades més avall) */
const INIT = { s1: () => s1Start(), s2: () => s2Start(), s3: () => s3Start() };

/* ---------- S1: terminal de casa del David ---------- */
const s1 = makeTerm($("s1Output"));
let s1Stage = "boot";

const LOGON_BLOCK = [
  "(311) 767-8739",
  "(311) 936-2364",
  "-          PRT. STAT.                     CRT. DEF.",
  "====================================================",
  "FSKDJLSD: SDSDKJ: SDFJSL:          DKSJL: SKFJJ: SDKFJLJ:",
  "SYSPROC FUNCT READY                ALT NET READY",
  "CPU AUTH RV-345-AX8      SYSCOMP STATUS:  ALL PORTS ACTIVE",
  "22/34534.90/3209                          ↑↑CVB-3904-39490",
  "(311) 936-2364",
];
const GAMES = [
  "FALKEN'S MAZE", "BLACK JACK", "GIN RUMMY", "HEARTS", "BRIDGE",
  "CHECKERS", "CHESS", "POKER", "FIGHTER COMBAT", "GUERRILLA ENGAGEMENT",
  "DESERT WARFARE", "AIR-TO-GROUND ACTIONS", "THEATERWIDE TACTICAL WARFARE",
  "THEATERWIDE BIOTOXIC AND CHEMICAL WARFARE", "", "GLOBAL THERMONUCLEAR WAR",
];
/* cua de la conversa amb Joshua (dossier SP 3:51-5:10). «FINE.» és Buit:
   no vist en cap fotograma; el dossier el conserva a la seqüència. */
const CONV_QUEUE = [
  "HOW ARE YOU FEELING TODAY?",
  "EXCELLENT.  IT'S BEEN A LONG TIME.  CAN YOU EXPLAIN",
  "THE REMOVAL OF YOUR USER ACCOUNT NUMBER ON 6/23/73?",
  "YES THEY DO.  SHALL WE PLAY A GAME?",
  "WOULDN'T YOU PREFER A GOOD GAME OF CHESS?",
  "FINE.",
];
let convIdx = 0;

function s1Start(instant) {
  s1Stage = "boot";
  s1.clear();
  s1.typeLines([
    { text: "LOGON: 000001" },
    { text: "INDENTIFICATION NOT RECOGNIZED BY SYSTEM" },
    { text: "--CONNECTION TERMINATED--" },
  ], () => {
    s1.clear(); /* després de TERMINATED, pantalla buida (A-) */
    s1.prompt("LOGON:  ", s1Enter);
    s1Stage = "logon";
  }, instant);
}

function s1Enter(text) {
  const cmd = text.trim().toLowerCase();
  if (s1Stage === "logon") {
    if (cmd === "help") {
      s1.typeLines([
        { text: "HELP NOT AVAILABLE" },
        { text: "" },
      ], () => s1.prompt("LOGON:  ", s1Enter));
    } else if (cmd === "help games") {
      s1.typeLines([
        { text: "'GAMES' REFERS TO MODELS, SIMULATIONS AND GAMES" },
        { text: "WHICH HAVE TACTICAL AND STRATEGIC APPLICATIONS." },
        { text: "" },
      ], () => s1.prompt("LOGON:  ", s1Enter));
    } else if (cmd === "list games") {
      s1.typeLines(GAMES.map((g) => ({ text: g })), () => {
        s1.typeLines([{ text: "" }], () => s1.prompt("LOGON:  ", s1Enter));
      });
    } else if (cmd === "joshua") {
      s1.typeLines(LOGON_BLOCK.map((t) => ({ text: t })), () => {
        s1.typeLines([
          { text: "" },
          { text: "GREETINGS PROFESSOR FALKEN." },
          { text: "" },
        ], () => {
          convIdx = 0;
          s1.prompt("LOGON:  ", s1Enter);
          s1Stage = "conv";
        });
      });
    } else {
      /* entrada no documentada: cap resposta (no surt a la pel·lícula) */
      s1.prompt("LOGON:  ", s1Enter);
    }
    return;
  }
  if (s1Stage === "conv") {
    convIdx += 1;
    if (convIdx < CONV_QUEUE.length) {
      s1.typeLines([
        { text: "" },
        { text: CONV_QUEUE[convIdx - 1] },
        { text: "" },
      ], () => s1.prompt("LOGON:  ", s1Enter));
    } else {
      s1Side();
    }
    return;
  }
  if (s1Stage === "side") {
    if (text.trim() === "1" || text.trim() === "2") {
      const chosen = s1SideLines[text.trim() === "1" ? 0 : 1];
      if (chosen) chosen.classList.add("dim"); /* la triada s'apaga (A-, SP 5:21) */
      setTimeout(() => s1Strike(), 1200); /* provisional: sense durada al dossier */
    }
    return;
  }
  if (s1Stage === "strike") {
    s1.prompt("", s1Enter); /* objectius: cada línia es conserva tal qual */
    return;
  }
}

let s1SideLines = [];
function s1Side(instant) {
  s1Stage = "side";
  s1.clear();
  s1.output.appendChild(sidesSvg());
  s1SideLines = [];
  s1.typeLines([
    { text: "WHICH SIDE DO YOU WANT?" },
    { text: "" },
    { text: "  1.    UNITED STATES" },
    { text: "  2.    SOVIET UNION" },
    { text: "" },
  ], () => {
    s1SideLines = Array.from(s1.output.children)
      .filter((c) => /^  [12]\./.test(c.textContent));
    s1.prompt("PLEASE CHOOSE ONE:  ", s1Enter);
  }, instant);
}

function sidesSvg() {
  const NS = "http://www.w3.org/2000/svg";
  const wrap = s1.el("div", "sides");
  const shapes = [
    ["UNITED STATES", "M10,40 L60,18 L120,14 L170,22 L190,44 L178,70 L150,92 L90,100 L40,84 L14,60 Z"],
    ["SOVIET UNION", "M12,50 L40,20 L110,10 L170,16 L192,40 L170,66 L110,78 L40,72 Z"],
  ];
  for (const [name, d] of shapes) {
    const box = s1.el("div", "sidebox");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 200 110");
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
    const nm = s1.el("div", "name");
    nm.textContent = name;
    box.appendChild(svg);
    box.appendChild(nm);
    wrap.appendChild(box);
  }
  return wrap;
}

function s1Strike(instant) {
  s1Stage = "strike";
  s1.clear();
  s1.typeLines([
    { text: "AWAITING FIRST STRIKE COMMAND", cls: "big" },
  ], () => {
    s1.output.appendChild(s1.el("div", "rule-thick"));
    s1.typeLines([
      { text: "", cls: "big" },
      { text: "PLEASE LIST PRIMARY TARGETS BY", cls: "big" },
      { text: "CITY AND/OR COUNTY NAME:", cls: "big" },
      { text: "", cls: "big" },
    ], () => s1.prompt("", s1Enter), instant);
  }, instant);
}

/* ---------- S2: terminal verd de NORAD ---------- */
const s2 = makeTerm($("s2Output"));
const elapsedEl = $("s2Elapsed");
const remainingEl = $("s2Remaining");
let s2Step = 0;
let s2Zero = false;
let countersTimer = null;
let elapsedSec = 45 * 3600 + 34 * 60 + 8;   /* valors del dossier, provisionals */
let remainingSec = 27 * 3600 + 58 * 60 + 26;

function fmtHMS(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n) => String(n).padStart(2, "0");
  return `${h} HRS ${m} MIN ${p(sec)} SEC`;
}
function tickCounters() {
  elapsedSec += 1;
  remainingSec = Math.max(0, remainingSec - 1);
  elapsedEl.textContent = "GAME TIME ELAPSED  " + fmtHMS(elapsedSec);
  remainingEl.textContent = "ESTIMATED TIME REMAINING  " + fmtHMS(remainingSec);
}

/* Taula de kill ratios: capçaleres i 49/72 MILLION del dossier (A-);
   files MILITARY SUBS/TACTICAL AIRCRAFT/GROUND FORCES i percentatges
   12/39/58/69/22/45/70/89 llegides per aquest worker del clip MC4
   (0:30-0:34), provisionals fins a vistiplau. La disposició en columnes
   és una aproximació (I). */
const KILL_TABLE = [
  ["g", "UNITED STATES / UNITS DESTROYED"],
  ["g", "MILITARY FORCES"],
  ["r", "12%", "MILITARY SUBS"],
  ["r", "39%", "TACTICAL AIRCRAFT"],
  ["r", "58%", "GROUND FORCES"],
  ["g", "CIVILIAN ASSETS"],
  ["r", "69%", "HOUSING"],
  ["r", "22%", "COMMUNICATIONS"],
  ["r", "45%", "TRANSPORTATION"],
  ["r", "70%", "FOOD STOCKPILES"],
  ["r", "89%", "HOSPITALS"],
  ["g", "HUMAN RESOURCES"],
  ["r", "49 MILLION", "NON-FATAL INJURED"],
  ["r", "72 MILLION", "POPULATION DEATHS"],
];
function killTable() {
  const t = s2.el("div", "tbl");
  for (const row of KILL_TABLE) {
    const line = s2.el("span", row[0] === "g" ? "g" : "r");
    if (row[0] === "g") {
      line.textContent = row[1];
    } else {
      const p = s2.el("span", "p");
      p.textContent = row[1];
      line.appendChild(p);
      line.appendChild(document.createTextNode(row[2]));
    }
    t.appendChild(line);
  }
  return t;
}

function s2Start() {
  s2Step = 0;
  s2Zero = false;
  s2.clear();
  countersTimer = setInterval(tickCounters, 1000); /* provisional: 1 s */
  s2Run();
}
function s2Run() {
  if (s2Step === 0) {
    s2.typeLines([
      { text: "GREETINGS PROFESSOR FALKEN." },
      { text: "" },
    ], s2User);
  } else if (s2Step === 1) {
    s2.typeLines([
      { text: "OF COURSE.  I SHOULD REACH DEFCON 1 AND" },
      { text: "LAUNCH MY MISSILES IN 28 HOURS." },
      { text: "WOULD YOU LIKE TO SEE SOME PROJECTED KILL RATIOS?" },
    ], () => {
      s2.output.appendChild(killTable());
      s2.output.appendChild(s2.el("div", "ln"));
      s2.scroll();
      s2User();
    });
  } else if (s2Step === 2) {
    s2.typeLines([
      { text: "WHAT'S THE DIFFERENCE?" },
      { text: "" },
    ], s2User);
  } else if (s2Step === 3) {
    s2.typeLines([
      { text: "YOU ARE A HARD MAN TO REACH.  COULD NOT FIND" },
      { text: "…AND NO TERMINAL IS AT YOUR CLASSIFIED ADDRESS." },
      { text: "" },
    ], s2User);
  } else {
    s2.typeLines([
      { text: "DOD PENSION FILES INDICATE" },
      { text: "CURRENT MAILING AS:" },
      { text: "" },
      { text: "DR. ROBERT HUME (A.K.A. STEPHEN W. FALKEN)" },
      { text: "5 TALL CED…" },
    ], s2ZeroPrompt);
  }
}
function s2User() {
  s2.prompt("", (text) => {
    void text; /* el David escriu lliurement; el guió avança igual */
    s2Step += 1;
    s2Run();
  });
}
function s2ZeroPrompt() {
  s2.prompt("", (text) => {
    if (text.trim().toLowerCase() === "zero") {
      s2Zero = true;
      setView("s3"); /* a la pel·lícula, ZERO talla a les pantalles grans */
      return;
    }
    s2ZeroPrompt(); /* qualsevol altra cosa: no es respon */
  });
}

/* ---------- S3: pantalles grans ---------- */
const NS = "http://www.w3.org/2000/svg";
const boardEl = $("s3Board");
const stratEl = $("s3Strat");
const finalEl = $("s3Final");
const countersEl = $("s3Counters");

/* Llista d'estratègies del dossier (MC11); les tres últimes línies
   llegides per aquest worker del clip MC11 (0:42-0:56), provisionals. */
const STRATEGIES = [
  "USSR FIRST STRIKE", "U.S. FIRST STRIKE", "NATO / WARSAW PACT",
  "ARGENTINA ESCALATION", "ATLANTIC HEAVY", "ATLANTIC SUDDEN",
  "MONGOLIAN THRUST", "POLISH DECOY", "ALASKAN DISCRETIONARY",
  "CANADIAN THRUST", "ARABIAN LIGHT", "TUNISIAN INCIDENT",
  "MALAYSIAN MANEUVER", "JAMAICA DECOY", "RUSSIAN SOVEREIGNTY",
  "INDIA PAKISTAN WAR", "MEDITERRANEAN WAR", "HONGKONG VARIANT",
  "TURKISH HEAVY", "NATO INCURSION", "ICELAND ESCALATION",
  "VIETNAMESE RETALIATION",
];
const FINAL_LINES = [
  "GREETINGS PROFESSOR FALKEN",
  "",
  "HELLO",
  "",
  "A STRANGE GAME.",
  "THE ONLY WINNING MOVE IS",
  "NOT TO PLAY.",
  "",
  "HOW ABOUT A NICE GAME OF CHESS?",
];
/* partides de tres en ratlla: seqüència provisional (el dossier: Buit) */
const BOARDS = [
  { n: 3, marks: [["X", 0, 0], ["O", 1, 1], ["X", 2, 0], ["O", 1, 2], ["X", 2, 2]] },
  { n: 3, marks: [["X", 0, 0], ["X", 0, 1], ["X", 0, 2], ["O", 1, 0], ["O", 2, 2]] },
  { n: 5, marks: [["X", 0, 0], ["O", 0, 4], ["X", 2, 2], ["O", 2, 3], ["X", 4, 0], ["O", 4, 4], ["X", 1, 1]] },
];
const COUNTER_VALUES = ["8342", "3513", "9055", "4456", "8754", "6566"]; /* dossier, provisionals */
const SEGMENTS = {
  0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc",
  5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcfgd",
};

function segDigit(d) {
  const g = document.createElementNS(NS, "g");
  const on = SEGMENTS[d];
  const rects = {
    a: [2, 0, 12, 3], b: [14, 2, 3, 12], c: [14, 18, 3, 12], d: [2, 30, 12, 3],
    e: [0, 18, 3, 12], f: [0, 2, 3, 12], g: [2, 15, 12, 3],
  };
  for (const name of Object.keys(rects)) {
    const [x, y, w, h] = rects[name];
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", x); r.setAttribute("y", y);
    r.setAttribute("width", w); r.setAttribute("height", h);
    r.setAttribute("class", on.includes(name) ? "seg-on" : "seg-off");
    g.appendChild(r);
  }
  return g;
}
function buildCounters() {
  for (const value of COUNTER_VALUES) {
    const c = document.createElement("div");
    c.className = "counter";
    const chip = document.createElement("span");
    chip.className = "chip";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 76 34");
    let x = 0;
    for (const d of value) {
      const g = segDigit(d);
      g.setAttribute("transform", `translate(${x},0)`);
      svg.appendChild(g);
      x += 20;
    }
    c.appendChild(chip);
    c.appendChild(svg);
    countersEl.appendChild(c);
  }
}
function drawBoard(idx) {
  const b = BOARDS[idx];
  while (boardEl.firstChild) boardEl.removeChild(boardEl.firstChild);
  const grid = document.createElementNS(NS, "g");
  grid.setAttribute("class", "grid");
  const size = 220 / b.n;
  for (let i = 0; i <= b.n; i++) {
    const v = document.createElementNS(NS, "line");
    v.setAttribute("x1", i * size); v.setAttribute("y1", 0);
    v.setAttribute("x2", i * size); v.setAttribute("y2", 220);
    grid.appendChild(v);
    const h = document.createElementNS(NS, "line");
    h.setAttribute("x1", 0); h.setAttribute("y1", i * size);
    h.setAttribute("x2", 220); h.setAttribute("y2", i * size);
    grid.appendChild(h);
  }
  boardEl.appendChild(grid);
  for (const [ch, r, c] of b.marks) {
    const cx = c * size + size / 2;
    const cy = r * size + size / 2;
    const rad = size * 0.3;
    if (ch === "X") {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "x");
      const l1 = document.createElementNS(NS, "line");
      l1.setAttribute("x1", cx - rad); l1.setAttribute("y1", cy - rad);
      l1.setAttribute("x2", cx + rad); l1.setAttribute("y2", cy + rad);
      const l2 = document.createElementNS(NS, "line");
      l2.setAttribute("x1", cx - rad); l2.setAttribute("y1", cy + rad);
      l2.setAttribute("x2", cx + rad); l2.setAttribute("y2", cy - rad);
      g.appendChild(l1);
      g.appendChild(l2);
      boardEl.appendChild(g);
    } else {
      const o = document.createElementNS(NS, "circle");
      o.setAttribute("class", "o");
      o.setAttribute("cx", cx);
      o.setAttribute("cy", cy);
      o.setAttribute("r", rad);
      boardEl.appendChild(o);
    }
  }
}
function buildStrat() {
  const mk = (cls, name, winner) => {
    const row = document.createElement("span");
    row.className = cls;
    const a = document.createElement("span");
    a.textContent = name;
    const b = document.createElement("span");
    b.textContent = winner;
    row.appendChild(a);
    row.appendChild(b);
    stratEl.appendChild(row);
  };
  mk("hd", "STRATEGY:", "WINNER:");
  for (const s of STRATEGIES) mk("r", s, "NONE");
}
let finalStarted = false;
function typeFinal() {
  if (finalStarted) return;
  finalStarted = true;
  let li = 0;
  const nextLine = () => {
    if (li >= FINAL_LINES.length) return;
    const text = FINAL_LINES[li++];
    const div = document.createElement("div");
    finalEl.appendChild(div);
    let i = 0;
    const tick = () => {
      i += 1;
      div.textContent = text.slice(0, i);
      if (i < text.length) setTimeout(tick, TYPE_MS);
      else setTimeout(nextLine, LINE_MS);
    };
    tick();
  };
  nextLine();
}

let s3BoardIdx = 0;
function s3Start() {
  buildCounters();
  buildStrat();
  drawBoard(0);
  /* fases provisionals: el dossier no dona cap durada per a S3 */
  setTimeout(() => { s3BoardIdx = 1; drawBoard(1); }, 6000);
  setTimeout(() => { s3BoardIdx = 2; drawBoard(2); }, 12000);
  setTimeout(typeFinal, 8000);
}

/* ---------- teclat global ---------- */
window.addEventListener("keydown", (e) => {
  /* F1/F2/F3: hooks d'inspecció per saltar de pantalla, no UI de la pel·lícula */
  if (e.key === "F1") { setView("s1"); e.preventDefault(); return; }
  if (e.key === "F2") { setView("s2"); e.preventDefault(); return; }
  if (e.key === "F3") { setView("s3"); e.preventDefault(); return; }
  if (current === "s1" || current === "s2") {
    const term = current === "s1" ? s1 : s2;
    if (term.key(e.key)) e.preventDefault();
  }
  /* S3: a la pel·lícula no hi ha cap entrada en aquestes pantalles */
});

/* ---------- pestanyes (chrome de fake-os, no és UI de la pel·lícula) ---------- */
$("tab-s1").addEventListener("click", () => setView("s1"));
$("tab-s2").addEventListener("click", () => setView("s2"));
$("tab-s3").addEventListener("click", () => setView("s3"));

/* ---------- arrencada ---------- */
setView("s1");

/* Hooks d'inspecció: no són UI de la pel·lícula. */
window.WOPR = {
  setView,
  get view() { return current; },
  get s1Stage() { return s1Stage; },
  get s2Step() { return s2Step; },
  get s2Zero() { return s2Zero; },
  jumpS1(stage, instant) {
    if (stage === "games") {
      s1.clear();
      s1Stage = "logon";
      s1.typeLines(GAMES.map((g) => ({ text: g })), () => {
        s1.typeLines([{ text: "" }], () => s1.prompt("LOGON:  ", s1Enter));
      }, instant);
    } else if (stage === "conv") {
      s1.clear();
      convIdx = 0;
      s1Stage = "conv";
      s1.typeLines([
        { text: "GREETINGS PROFESSOR FALKEN." },
        { text: "" },
      ], () => s1.prompt("LOGON:  ", s1Enter), instant);
    } else if (stage === "side") {
      s1Side(instant);
    } else if (stage === "strike") {
      s1Strike(instant);
    } else {
      s1Start(instant);
    }
  },
  STRATEGIES, FINAL_LINES, COUNTER_VALUES, BOARDS,
};