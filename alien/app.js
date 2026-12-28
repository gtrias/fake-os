"use strict";
/* MU/TH/UR 6000 «Mother» — Alien (1979), per the Researcher dossier
   (alien-1979.md, tags A-/B/C/I) and the frames in refs/alien/.

   WHAT THIS FILE DOES:
   - S1: the documented sequence of the Mother room (A-): boot
     noise → «OVERMONITORING ADDRESS MATRIX» table with a white line
     scanning it → «INTERFACE 2037» sign → underlined «INTERFACE 2037
     READY FOR INQUIRY» indicator → user question letter by letter
     with block cursor → light bar sweeping the line → answer
     of 1-5 lines in dim green. The tribute texts are OWN
     (dossier: do not transcribe the dialogue); they only follow its shape:
     evaluation and option requests, «unable to compute», «insufficient
     data», references to special orders.
   - S2: screens that light up alone with the ship empty (A-): sign of
     outline blocks (text not legible, A-/C), tilted green tables,
     blue columns, 0/1 matrix and helmets with red/blue reflection
     (decorative).
   - S3: blue/cyan vectors (orbit, wire planet, spinning
     squares), hh:mm:ss clock, orange relief and dot map with
     motion detector (A-).
   - S4: octagon with cross and 5-digit counter; blue stopped,
     red/orange when counting (A-).
   - view navigation: tabs (fake-os chrome) and F1-F4;
     INSIDE the screens the mouse does nothing (not in the film).

   WHAT IT DELIBERATELY DOES NOT DO:
   - no sound, no voice; the helmet reflections are decorative;
   - durations (noise, scan, text rhythm) are provisional: the
     dossier only gives ~10-15 letters/s by eye (I);
   - the concrete readings of tables, codes and values do not appear in any
     legible frame: they are working values marked provisional.

   Inspection hooks (NOT film UI): window.MOTHER.* */

const $ = (id) => document.getElementById(id);

/* ---------- elements ---------- */
const body = document.body;
const views = {
  s1: { sec: $("view-s1"), tab: $("tab-s1") },
  s2: { sec: $("view-s2"), tab: $("tab-s2") },
  s3: { sec: $("view-s3"), tab: $("tab-s3") },
  s4: { sec: $("view-s4"), tab: $("tab-s4") },
};

/* ---------- utilities ---------- */
/* deterministic pseudo-random generator (LCG): comparison captures
   must be reproducible; the film noise was not deterministic
   but we do not measure it either (provisional). */
function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const GLYPHS = "01ABCDEF#$%&*+=<>/\\|:.·—";

/* ---------- S1: Mother room ---------- */
const s1Noise = $("s1Noise");
const s1Matrix = $("s1Matrix");
const s1MatrixCols = $("s1MatrixCols");
const s1MatrixScan = $("s1MatrixScan");
const s1Tag = $("s1Tag");
const s1Console = $("s1Console");
const s1Indicator = $("s1Indicator");
const s1Log = $("s1Log");
const s1Typed = $("s1Typed");
const s1Sweep = $("s1Sweep");

/* Address table: subsystem names and PROVISIONAL codes (the dossier
   only reads «atmosphere, navigation, interface, deck…» and gives no
   legible codes). */
const MATRIX_PAIRS = [
  ["ATMOSPHERE", "AT-114"], ["NAVIGATION", "NV-207"],
  ["INTERFACE", "IF-2037"], ["DECK", "CB-004"],
  ["PROPULSION", "PR-330"], ["LIFE", "VD-118"],
  ["SENSORS", "SN-441"], ["COMMUNICATIONS", "CX-090"],
  ["REACTOR", "RX-770"], ["FORCE FIELDS", "CF-512"],
  ["BRIDGE MONITOR", "MP-016"], ["LIFEBOATS", "EX-623"],
  ["CHARGE", "CG-284"], ["LIFE SUPPORT", "SV-118"],
  ["DOCUMENTATION", "DC-905"], ["MASS CONTROL", "MS-337"],
];
const MATRIX_ROWS = MATRIX_PAIRS.length / 2;

/* Tribute answers: OWN texts in the dossier style (shape of the
   A- turns), not the film dialogue. */
const RESP_EVAL = ["UNABLE TO COMPUTE THIS VALUE.", "INSUFFICIENT DATA."];
const RESP_OPTIONS = ["UNABLE TO COMPUTE THIS VALUE.", "INSUFFICIENT DATA."];
const RESP_ORDER = [
  "EMERGENCY SPECIAL ORDER RECEIVED.",
  "VALID FOR THE SCIENCE OFFICER ONLY.",
  "", /* separate block (A-) */
  "PRIORITY: QUERY LOGGED.",
  "QUERY LIMITED TO LIFE SUPPORT.",
];
const RESP_DEFAULT = ["INSUFFICIENT DATA TO ANSWER."];
const RESP_SINGLE = ["QUERY LOGGED. NO ACTION NEEDED."];

const TYPE_MS = 75;        /* ~13 l/s: dossier 10-15 l/s (I), provisional */
const GAP_LINES_MS = 1800; /* pause before erasing the screen (provisional) */

let s1Stage = "boot"; /* boot | matrix | tag | ready | answer */
let s1Buf = "";

function s1Line(text, cls) {
  const d = document.createElement("div");
  d.className = cls ? "ln " + cls : "ln";
  d.textContent = text;
  s1Log.appendChild(d);
  return d;
}

function s1BuildMatrix() {
  if (s1MatrixCols.children.length) return; /* skipBoot does not duplicate it */
  const rnd = lcg(2037);
  for (const [name, code] of MATRIX_PAIRS) {
    const p = document.createElement("div");
    p.className = "pair";
    const n = document.createElement("span");
    n.textContent = name;
    const c = document.createElement("span");
    c.className = "code";
    c.textContent = rnd() < 0.5 ? code : code + "-" + Math.floor(rnd() * 9);
    p.appendChild(n);
    p.appendChild(c);
    s1MatrixCols.appendChild(p);
  }
}

function s1ScanMatrix(done) {
  const pairs = s1MatrixCols.children;
  let i = 0;
  const step = () => {
    for (const p of pairs) p.classList.remove("scan");
    if (i >= MATRIX_PAIRS.length) { done(); return; }
    /* one row = two pairs (grid columns) */
    const row = Math.floor(i / 2);
    const pct = 14 + row * (72 / MATRIX_ROWS);
    s1MatrixScan.style.top = pct + "%";
    pairs[i].classList.add("scan");
    if (i + 1 < pairs.length) pairs[i + 1].classList.add("scan");
    i += 2;
    setTimeout(step, 130); /* provisional: dossier scan rhythm (A-) */
  };
  step();
}

function s1NoiseBurst(done) {
  const rnd = lcg(48);
  let burst = 0;
  const tick = () => {
    burst += 1;
    let out = "";
    const lines = 10;
    for (let r = 0; r < lines; r++) {
      let ln = "";
      const width = 20 + Math.floor(rnd() * 44);
      for (let c = 0; c < width; c++) {
        ln += rnd() < 0.35 ? " " : GLYPHS[Math.floor(rnd() * GLYPHS.length)];
      }
      out += ln + (r === 3 || r === 7 ? "\n" : "");
    }
    s1Noise.textContent = out;
    if (burst < 5) setTimeout(tick, 220); /* provisional (A-: «data that aligns») */
    else { s1Noise.textContent = ""; done(); }
  };
  tick();
}

function s1ShowIndicator() {
  s1Indicator.textContent = "INTERFACE 2037 READY FOR INQUIRY";
}

function s1Start(instant) {
  s1Stage = "boot";
  s1BuildMatrix();
  if (instant) {
    s1Noise.hidden = true;
    s1Matrix.hidden = true;
    s1Tag.hidden = true;
    s1Console.hidden = false;
    s1ShowIndicator();
    s1Stage = "ready";
    return;
  }
  s1NoiseBurst(() => {
    s1Noise.hidden = true;
    s1Matrix.hidden = false;
    s1Stage = "matrix";
    s1ScanMatrix(() => {
      s1Matrix.hidden = true;
      s1Tag.hidden = false;
      s1Stage = "tag";
      setTimeout(() => {
        s1Tag.hidden = true;
        s1Console.hidden = false;
        s1ShowIndicator();
        s1Stage = "ready";
      }, 700); /* provisional: sign duration (A-) */
    });
  });
}

/* vertical position of the sweep bar: line index × line height */
function s1SweepTop() {
  const n = 2 /* indicator */ + s1Log.children.length;
  s1Sweep.style.top = n * 1.9 + "em";
}

function s1Submit() {
  const text = s1Buf.trim();
  s1Buf = "";
  s1Typed.textContent = "";
  if (!text) return;
  s1Line(text, "sent"); /* the sent line stays underlined (A-, I) */
  s1Stage = "answer";
  s1Sweep.hidden = false;
  s1SweepTop();
  s1Sweep.classList.remove("run");
  void s1Sweep.offsetWidth; /* restarts the animation (I) */
  s1Sweep.classList.add("run");
  setTimeout(() => {
    s1Sweep.hidden = true;
    s1Sweep.classList.remove("run");
    s1Answer(pickAnswer(text));
  }, 520); /* provisional: light bar duration (A-) */
}

function pickAnswer(q) {
  const t = q.toUpperCase();
  if (t.includes("SPECIAL ORDER") || t.includes("OVERWRITE") || t.includes("CODE")) return RESP_ORDER;
  if (t.includes("REINFORCE") || t.includes("ENHANCE")) return RESP_ORDER;
  if (t.includes("EVALUATE") || t.includes("CALCULATE") || t.includes("ASSESS")) return RESP_EVAL;
  if (t.includes("OPTION") || t.includes("ALTERNATIVE")) return RESP_OPTIONS;
  if (q.trim().endsWith("?") && q.trim().length <= 24) return RESP_SINGLE;
  return RESP_DEFAULT;
}

function s1Answer(lines) {
  const rnd = lcg(7);
  let idx = 0;
  const nextLine = () => {
    if (idx >= lines.length) {
      setTimeout(() => {
        /* the screen is erased and starts again from the indicator (A-) */
        while (s1Log.firstChild) s1Log.removeChild(s1Log.firstChild);
        s1ShowIndicator();
        s1Stage = "ready";
      }, GAP_LINES_MS);
      return;
    }
    const text = lines[idx++];
    if (text === "") {
      const g = document.createElement("div");
      g.className = "gap";
      s1Log.appendChild(g);
      nextLine();
      return;
    }
    const ln = s1Line("", "resp");
    let c = 0;
    const type = () => {
      c += 1;
      ln.textContent = text.slice(0, c);
      if (c < text.length) setTimeout(type, TYPE_MS);
      else setTimeout(nextLine, 240); /* provisional: between lines (A-) */
    };
    type();
  };
  nextLine();
}

/* ---------- S2: ship boot ---------- */
function s2Start() {
  const table = $("s2Table");
  const rnd = lcg(1979);
  const tags = ["ATMOS", "NAV", "PWR", "THR", "O2", "CO2", "TMP", "PRS", "GRV", "RAD", "H2O", "FUEL"];
  for (let r = 0; r < 12; r++) {
    const row = document.createElement("div");
    row.className = "row";
    for (let c = 0; c < 4; c++) {
      const cell = document.createElement("span");
      cell.textContent = tags[r] + " " + (rnd() * 100).toFixed(1);
      row.appendChild(cell);
    }
    table.appendChild(row);
  }
  const cols = $("s2Cols");
  for (let c = 0; c < 5; c++) {
    const col = document.createElement("div");
    col.className = "col";
    let out = "";
    for (let r = 0; r < 26; r++) out += String(Math.floor(rnd() * 10)) + " ";
    col.textContent = out;
    cols.appendChild(col);
  }
  const bin = $("s2BinMatrix");
  let bits = "";
  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 22; c++) bits += rnd() < 0.5 ? "0" : "1";
    bits += "\n";
  }
  bin.textContent = bits;
  /* the screens light up alone, one after another (A-) */
  const order = ["s2Magenta", "s2Green", "s2Blue", "s2Bin"];
  order.forEach((id, i) => {
    setTimeout(() => $(id).classList.add("on"), 300 + i * 420); /* provisional */
  });
}

/* ---------- S3: bridge screens ---------- */
const s3Clock = $("s3Clock");
const s3OrbitLbl = $("s3OrbitLbl");
const ORBIT_LABELS = ["ORBIT INSERTION", "APPROACH PARK ORBIT", "PARK ORBIT"]; /* A- */
let s3Sec = 7 * 3600 + 23 * 60 + 20; /* value of the UI frame 1:34 (A-), provisional */
let s3LabelIdx = 0;
let s3Timer = null;
let s3ClockTimer = null;

function s3FmtClock(t) {
  const h = Math.floor(t / 3600) % 24;
  const m = Math.floor(t / 60) % 60;
  const s = t % 60;
  const p = (n) => String(n).padStart(2, "0");
  return p(h) + ":" + p(m) + ":" + p(s);
}

function s3Start() {
  const rnd = lcg(3);
  /* data columns at the right (A-) */
  const dcols = $("s3Dcols");
  for (let c = 0; c < 3; c++) {
    const col = document.createElement("div");
    col.className = "col";
    let out = "";
    for (let r = 0; r < 16; r++) {
      out += String(Math.floor(rnd() * 9000) + 999) + "\n";
    }
    col.textContent = out;
    dcols.appendChild(col);
  }
  /* orange line relief with peaks (A-) */
  const ridge = (seed, base, amp) => {
    const r2 = lcg(seed);
    let pts = "0," + (160 - base);
    for (let x = 20; x <= 400; x += 20) {
      const spike = r2() < 0.22 ? r2() * amp : r2() * amp * 0.35;
      pts += " " + x + "," + Math.round(160 - base - spike);
    }
    return pts;
  };
  $("s3Ridge1").setAttribute("points", ridge(11, 30, 110));
  $("s3Ridge2").setAttribute("points", ridge(29, 12, 60));
  /* yellow-green dot map (A-) */
  const dots = $("s3MapDots");
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 14; c++) {
      if (rnd() < 0.55) continue;
      const el = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      el.setAttribute("cx", String(14 + c * 27 + Math.round(rnd() * 10 - 5)));
      el.setAttribute("cy", String(14 + r * 26 + Math.round(rnd() * 8 - 4)));
      el.setAttribute("r", rnd() < 0.3 ? "3" : "2");
      dots.appendChild(el);
    }
  }
  /* hh:mm:ss clock and orbit label rotation (A-) */
  s3Clock.textContent = s3FmtClock(s3Sec);
  s3Timer = setInterval(() => {
    s3Sec += 1;
    s3Clock.textContent = s3FmtClock(s3Sec);
  }, 1000);
  s3ClockTimer = setInterval(() => {
    s3LabelIdx = (s3LabelIdx + 1) % ORBIT_LABELS.length;
    s3OrbitLbl.textContent = ORBIT_LABELS[s3LabelIdx];
  }, 6000); /* provisional: label cycle rhythm (Gap in the dossier) */
}

/* ---------- S4: self-destruction ---------- */
const s4Screen = $("s4Screen");
const s4Box = $("s4Box");
let s4N = 10371; /* 5 digits: value of the UI frame 4:20 (A-), provisional */
let s4Counting = false;
let s4Timer = null;

function s4Render() {
  s4Box.textContent = String(Math.max(0, s4N)).padStart(5, "0");
  s4Screen.classList.toggle("counting", s4Counting);
}

function s4Start(instant) {
  s4Render();
  if (instant) { s4Counting = true; s4Render(); return; }
  /* starts counting right away: the film shows no control (A-) */
  setTimeout(() => {
    s4Counting = true;
    s4Render();
    s4Timer = setInterval(() => {
      s4N -= 1;
      if (s4N <= 0) { clearInterval(s4Timer); s4Timer = null; }
      s4Render();
    }, 260); /* provisional: counter rhythm (Gap in the dossier) */
  }, 1200);
}

/* ---------- view navigation ---------- */
let current = "s1";
const inited = { s1: false, s2: false, s3: false, s4: false };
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
const INIT = { s1: () => s1Start(), s2: () => s2Start(), s3: () => s3Start(), s4: () => s4Start() };

/* ---------- global keyboard ---------- */
window.addEventListener("keydown", (e) => {
  const k = e.key;
  if (k === "F1") { setView("s1"); e.preventDefault(); return; }
  if (k === "F2") { setView("s2"); e.preventDefault(); return; }
  if (k === "F3") { setView("s3"); e.preventDefault(); return; }
  if (k === "F4") { setView("s4"); e.preventDefault(); return; }
  /* the Mother room is the only screen with a keyboard in the film (A-) */
  if (current !== "s1" || s1Stage !== "ready") return;
  if (k === "Enter") { s1Submit(); e.preventDefault(); return; }
  if (k === "Backspace") { s1Buf = s1Buf.slice(0, -1); s1Typed.textContent = s1Buf; e.preventDefault(); return; }
  if (k.length === 1 && /[A-Z0-9 .,'?/:;+=-]/i.test(k) && s1Buf.length < 60) {
    s1Buf += k.toUpperCase();
    s1Typed.textContent = s1Buf;
    e.preventDefault();
  }
});

/* ---------- tabs (fake-os chrome, not film UI) ---------- */
$("tab-s1").addEventListener("click", () => setView("s1"));
$("tab-s2").addEventListener("click", () => setView("s2"));
$("tab-s3").addEventListener("click", () => setView("s3"));
$("tab-s4").addEventListener("click", () => setView("s4"));

/* ---------- boot ---------- */
setView("s1");

/* Inspection hooks: not film UI. */
window.MOTHER = {
  get view() { return current; },
  get s1Stage() { return s1Stage; },
  setView,
  /* skips the S1 boot sequence (for deterministic captures) */
  skipBoot: () => s1Start(true),
  ask: (q) => { s1Buf = q.toUpperCase(); s1Typed.textContent = s1Buf; s1Submit(); },
  get s4Counting() { return s4Counting; },
  get s4Value() { return s4Box.textContent; },
  ORBIT_LABELS,
  MATRIX_PAIRS,
};