"use strict";
/* ENCOM OS — Tron: Legacy (2010), per al dossier del Researcher
   (tron-legacy-2010.md, etiquetes A-/B/C/I) i els fotogrames de
   refs/tron/. Estructura, retícula i ritme copiats del dossier; noms,
   logotip i textos de pantalla són propis del tribut (els noms d'ordres
   Unix són genèrics). El que no surt a cap fotograma és provisional i
   queda marcat als comentaris i a style.css.

   Interactiu (el que surt a la pel·lícula): teclat físic als terminals
   S2 (eshell de la taula de llum) i S4 (oficina amagada); pestanyes /
   F1-F4 per navegar. El ratolí no respon: tot el demás és decoratiu.

   Hooks d'inspecció (NO són UI de la pel·lícula): window.TRON.* */

const $ = (id) => document.getElementById(id);

/* ---------- elements ---------- */
const body = document.body;
const views = {
  s1: { sec: $("view-s1"), tab: $("tab-s1") },
  s2: { sec: $("view-s2"), tab: $("tab-s2") },
  s3: { sec: $("view-s3"), tab: $("tab-s3") },
  s4: { sec: $("view-s4"), tab: $("tab-s4") },
};

/* ---------- utilitats ---------- */
/* generador pseudoaleatori determinista (LCG): captures reproduïbles i
   valors provisionals estables (el ritme real no és del dossier). */
function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const REDUCED = typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ============ S1. mur de la sala de juntes ============ */

/* indicadors amb barres grogues (A-); noms i valors propis del tribut
   (provisionals, Buit al dossier). */
const INDICATORS = [
  ["GRID NODES", 82, "1,204"],
  ["UPLINKS", 64, "38/59"],
  ["SERVER LOAD", 47, "0.47"],
  ["CACHE HIT", 91, "91%"],
  ["SESSIONS", 73, "8,4K"],
  ["BANDWIDTH", 58, "62 TB"],
  ["LATENCY", 22, "9 MS"],
  ["POWER DRAW", 69, "4.1 MW"],
  ["COOLING", 51, "OK"],
  ["BACKUP JOBS", 34, "12/36"],
  ["ENCOM STOCK", 78, "+27.4%"],
  ["PRESS SENT", 62, "214"],
  ["OS12 DEPLOY", 88, "T-4H"],
  ["ARCade LINK", 40, "1"],
];

function s1BuildIndicators() {
  const ul = $("s1Indicators");
  for (const [label, pct, val] of INDICATORS) {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = label;
    const v = document.createElement("span");
    v.className = "val";
    v.textContent = val;
    const bar = document.createElement("span");
    bar.className = "bar";
    const fill = document.createElement("i");
    fill.style.width = pct + "%";
    bar.appendChild(fill);
    li.appendChild(name);
    li.appendChild(v);
    li.appendChild(bar);
    ul.appendChild(li);
  }
}

/* franja de ciutats sota el compte enrere (A-: panells petits; textos
   propis, hores provisionals). */
const CITY_STRIP = [
  ["TOKYO", "09:41"], ["LONDON", "01:41"], ["MADRID", "02:41"],
  ["SÃO PAULO", "23:41"],
];
function s1BuildCityStrip() {
  const el = $("s1CityStrip");
  for (const [city, t] of CITY_STRIP) {
    const b = document.createElement("span");
    const c = document.createElement("b");
    c.textContent = city;
    b.appendChild(c);
    b.appendChild(document.createTextNode(t));
    el.appendChild(b);
  }
}

/* globus de punts i línies que gira (A-): projecció ortográfica d'una
   esfera; arc groc decoratiu. Amb prefers-reduced-motion: frame únic. */
function s1StartGlobe() {
  const cv = $("s1Globe");
  if (typeof cv.getContext !== "function") return;
  const ctx = cv.getContext("2d");
  const rand = lcg(20101112);
  const PTS = [];
  for (let i = 0; i < 240; i++) {
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    PTS.push([Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)]);
  }
  const cities = $("s1GlobeCities");
  const CITY_POS = [["VANCOUVER", "12%", "18%"], ["TOKYO", "78%", "30%"],
    ["LONDON", "30%", "62%"], ["SINGAPORE", "70%", "72%"]];
  for (const [name, x, y] of CITY_POS) {
    const s = document.createElement("span");
    s.textContent = name;
    s.style.left = x;
    s.style.top = y;
    cities.appendChild(s);
  }
  let angle = 0;
  function draw() {
    const w = cv.width = cv.clientWidth || 300;
    const h = cv.height = cv.clientHeight || 200;
    ctx.clearRect(0, 0, w, h);
    const r = Math.min(w, h) * 0.42;
    const cx = w / 2, cy = h / 2;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    ctx.fillStyle = "#8fb0cc";
    for (const [x0, y0, z0] of PTS) {
      const x = x0 * cos + z0 * sin;
      const z = -x0 * sin + z0 * cos;
      if (z < -0.15) continue; /* part posterior atenuada */
      const px = cx + x * r, py = cy + y0 * r;
      ctx.globalAlpha = 0.25 + 0.75 * Math.max(0, z);
      ctx.fillRect(px, py, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
    /* arc groc (ruta) decoratiu */
    ctx.strokeStyle = "#f2c624";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.06, -0.4 + angle * 0.3, 1.1 + angle * 0.3);
    ctx.stroke();
    ctx.strokeStyle = "#7090b0";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.98, 2.2 + angle * 0.3, 3.4 + angle * 0.3);
    ctx.stroke();
  }
  if (REDUCED) { draw(); return; }
  (function loop() { angle += 0.004; draw(); requestAnimationFrame(loop); })();
}

/* gràfica de borsa: barres blaves i punts grocs (A-); valors
   deterministes (provisionals). */
function s1DrawStock() {
  const cv = $("s1Stock");
  if (typeof cv.getContext !== "function") return;
  const ctx = cv.getContext("2d");
  const w = cv.width = cv.clientWidth || 300;
  const h = cv.height = cv.clientHeight || 74;
  const rand = lcg(42);
  ctx.fillStyle = "#3f78e8";
  let x = 4;
  while (x < w - 4) {
    const bh = 6 + rand() * (h - 20);
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x, h - bh - 6, 3, bh);
    x += 6;
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#f2c624";
  for (let i = 0; i < 6; i++) {
    const px = 8 + rand() * (w - 16);
    ctx.fillRect(px, 4 + rand() * (h - 16), 2.4, 2.4);
  }
}

/* compte enrere gran mm:ss:cc (A-): baixa en temps real; a 0 es queda
   (A-: quan s'atura el hack queda a zeros). Valor inicial provisional. */
let s1Cs = 4 * 60 * 100; /* 04:00:00, provisional (Buit al dossier) */
let s1Timer = null;
function s1RenderCountdown() {
  const cs = Math.max(0, s1Cs);
  const mm = String(Math.floor(cs / 6000)).padStart(2, "0");
  const ss = String(Math.floor(cs / 100) % 60).padStart(2, "0");
  const cc = String(cs % 100).padStart(2, "0");
  $("s1Countdown").textContent = `${mm}:${ss}:${cc}`;
}
function s1Start() {
  s1BuildIndicators();
  s1BuildCityStrip();
  s1StartGlobe();
  s1DrawStock();
  s1RenderCountdown();
  if (s1Timer == null) {
    s1Timer = setInterval(() => {
      s1Cs -= 1;
      s1RenderCountdown();
      if (s1Cs <= 0 && s1Timer != null) { clearInterval(s1Timer); s1Timer = null; }
    }, 100);
  }
}

/* ============ terminals compartits ============ */

function makeTerm(logId, typedId, getPrompt, exec) {
  const log = $(logId), typed = $(typedId);
  let buf = "";
  function append(text, cls) {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.textContent = text;
    log.appendChild(p);
  }
  function submit() {
    const cmd = buf.trim();
    buf = "";
    typed.textContent = "";
    if (!cmd) return;
    if (cmd === "clear") { clear(); return; }
    append(getPrompt() + " " + cmd);
    exec(cmd, append);
  }
  function key(k) {
    if (k === "Enter") { submit(); return true; }
    if (k === "Backspace") { buf = buf.slice(0, -1); typed.textContent = buf; return true; }
    if (k.length === 1) {
      if (buf.length < 80) { buf += k; typed.textContent = buf; }
      return true;
    }
    return false;
  }
  function clear() {
    while (log.firstChild) log.removeChild(log.firstChild);
  }
  function run(cmd) { buf = cmd; submit(); }
  return { append, submit, key, clear, run, get buf() { return buf; } };
}

/* ============ S2. taula de llum + eshell ============ */

/* processos de la taula (propis, provisionals): ps -ef + grep dels
   fotogrames (A-: el fil de Dillinger busca el procés d'OS12 amb ps
   filtrat amb grep). */
const PS2 = [
  "quinn  4211     1  0  12:03 ?  0:04  os12d --stack=light-table",
  "quinn  4390     1  0  12:05 ?  0:01  gridctl --uplink",
  "root      1     0  0  09:12 ?  0:38  /sbin/init",
  "root   902     1  0  09:14 ?  0:02  sshd -D",
];

function s2Exec(cmd, append) {
  const [base, ...rest] = cmd.split("|");
  const b = base.trim().split(/\s+/);
  const name = b[0];
  const pipe = rest.length ? rest.join("|").trim() : null;
  const emit = pipe && pipe.startsWith("grep ")
    ? (lines) => lines.filter((l) => l.toLowerCase().includes(pipe.slice(5).toLowerCase()))
    : (lines) => lines;
  switch (name) {
    case "help":
      append("comandes: help ls ps whoami uname kill pwd clear");
      break;
    case "ls":
      append("/dev/pts/0  /dev/pts/1  /dev/tty01  /dev/tty02");
      append("/dev/udev/names/pty0  /dev/udev/names/pty1  /dev/udev/names/pty2");
      append("/dev/grid0  /dev/laser0  /dev/encom0");
      break;
    case "ps":
      emit(PS2).forEach((l) => append(l));
      break;
    case "whoami":
      append("quinn");
      break;
    case "uname":
      append(b[1] === "-a"
        ? "ENCOM Linux office-table 4.19.0-grid #1 SMP x86_64"
        : "ENCOM Linux");
      break;
    case "kill": {
      const pid = b[1];
      const hit = PS2.find((l) => l.split(/\s+/)[1] === pid);
      if (hit && !hit.includes("/sbin/init") && !hit.includes("sshd")) append("killed " + pid);
      else append("kill: no such process");
      break;
    }
    case "pwd":
      append("/home/quinn");
      break;
    default:
      append("eshell: comanda desconeguda: " + name);
  }
}

const s2Term = makeTerm("s2Log", "s2Typed", () => "/home/quinn #", s2Exec);

/* sessió pre-ompluda (A-): llistat de dispositius, prompt amb camí i
   #, ps -ef filtrada amb grep per buscar el procés d'OS12. */
function s2Seed() {
  s2Term.append("/home/quinn # ls /dev");
  s2Term.append("/dev/pts/0  /dev/pts/1  /dev/tty01  /dev/tty02");
  s2Term.append("/dev/udev/names/pty0  /dev/udev/names/pty1  /dev/udev/names/pty2");
  s2Term.append("/dev/grid0  /dev/laser0  /dev/encom0");
  s2Term.append("/home/quinn # ps -ef | grep OS12");
  s2Term.append(PS2[0]);
  s2Term.append("/home/quinn #");
}

const KBD_ROWS = [
  [["ESC", 1], ["1"], ["2"], ["3"], ["4"], ["5"], ["6"], ["7"], ["8"], ["9"], ["0"], ["-"], ["BACK", 1.6]],
  [["Q"], ["W"], ["E"], ["R"], ["T"], ["Y"], ["U"], ["I"], ["O"], ["P"], ["["], ["]"], ["ENTER", 1.8]],
  [["A"], ["S"], ["D"], ["F"], ["G"], ["H"], ["J"], ["K"], ["L"], [";"], ["'"]],
  [["Z"], ["X"], ["C"], ["V"], ["B"], ["N"], ["M"], [","], ["."], ["/"]],
];
function s2BuildKeyboard() {
  const kb = $("s2Keyboard");
  for (const row of KBD_ROWS) {
    const r = document.createElement("div");
    r.className = "kbd-row";
    for (const [label, wide] of row) {
      const k = document.createElement("span");
      k.className = "key" + (wide ? " wide" : "");
      k.textContent = label;
      /* tecles dibuixades: decoratives (la taula és tàctil a la
         pel·lícula; aquí el teclat físic escriu, no el ratolí) */
      r.appendChild(k);
    }
    kb.appendChild(r);
  }
}

function s2DrawMini() {
  const wave = $("s2Wave");
  if (typeof wave.getContext !== "function") return;
  const ctx = wave.getContext("2d");
  const w = wave.width = wave.clientWidth || 200;
  const h = wave.height = 24;
  ctx.strokeStyle = "#a0c0d0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < w; x++) {
    const y = h / 2 + Math.sin(x / 9) * (h / 3) * Math.sin(x / 53);
    x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  for (const id of ["s2Mini1", "s2Mini2"]) {
    const cv = $(id);
    const c2 = cv.getContext("2d");
    const cw = cv.width = cv.clientWidth || 200;
    const ch = cv.height = 24;
    const rand = lcg(id === "s2Mini1" ? 7 : 13);
    c2.fillStyle = "#7090b0";
    let x = 2;
    while (x < cw - 2) {
      const bh = 3 + rand() * (ch - 6);
      c2.fillRect(x, ch - bh - 1, 3, bh);
      x += 5;
    }
  }
}

function s2Start() {
  const thumbs = $("s2Thumbs");
  for (let i = 0; i < 12; i++) {
    const t = document.createElement("span");
    t.className = "thumb";
    thumbs.appendChild(t);
  }
  $("s2Up").textContent =
    "uplink 62 TB\nlatency 9 ms\nnodes 1204";
  $("s2Build").textContent =
    "shard 01 ok\nshard 02 ok\nshard 03 ok\nstack: light-table";
  s2BuildKeyboard();
  s2DrawMini();
  s2Seed();
}

/* ============ S3. tauleta i mòbil ============ */

let s3BarPct = 0;
let s3Timer = null;
function s3RenderBar() {
  $("s3Bar").style.width = s3BarPct + "%";
  const remain = Math.max(0, 258 - Math.floor(s3BarPct * 2.58));
  const mm = String(Math.floor(remain / 60)).padStart(2, "0");
  const ss = String(remain % 60).padStart(2, "0");
  $("s3Remain").textContent = `00:${mm}:${ss}`;
}
function s3DrawGraph() {
  const cv = $("s3Graph");
  if (typeof cv.getContext !== "function") return;
  const ctx = cv.getContext("2d");
  const w = cv.width = cv.clientWidth || 200;
  const h = cv.height = 54;
  const rand = lcg(99);
  ctx.strokeStyle = "#f2c624";
  ctx.lineWidth = 1;
  ctx.beginPath();
  let y = h * 0.35;
  for (let x = 0; x < w; x += 4) {
    y += (rand() - 0.55) * 6;
    y = Math.max(4, Math.min(h - 4, y));
    x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
}
function s3Start() {
  s3RenderBar();
  s3DrawGraph();
  if (s3Timer == null) {
    s3Timer = setInterval(() => {
      if (s3BarPct < 100) { s3BarPct += 2; s3RenderBar(); }
    }, 250);
  }
}

/* ============ S4. oficina amagada (provisional, font C) ============ */

const HISTORY4 = [
  "cd /usr/local/laser",
  "vim driver/laserd.c",
  "make driver",
  "sudo make install",
  "./laserd --check",
  "vim /etc/laserd.conf",
  "vim /etc/will.txt",
  "free -m",
  "ps -ef",
  "kill 4211",
  "kill 4390",
  "touch ok",
  "tail -f /var/log/laserd.log",
  "vim notes/for-kids.txt",
  "/usr/sbin/laserd -beam",
];

const PS4 = [
  "quinn  5150  5148  0  02:41 pts/0  0:00 bash",
  "root   4211     1  0  12:03 ?      0:04 laserd -check",
  "root   4390     1  0  12:05 ?      0:01 gridctl --uplink",
  "root      1     0  0  09:12 ?      0:38 /sbin/init",
];

const s4State = { user: "quinn", priv: false };
function s4Prompt() { return `quinn@arcade ${s4State.priv ? "#" : "$"}`; }

function s4Exec(cmd, append) {
  const b = cmd.trim().split(/\s+/);
  const name = b[0];
  switch (name) {
    case "whoami":
      append(s4State.user);
      break;
    case "uname":
      append("SolarOS 4.0.1 office-arcade i386/sun4m");
      break;
    case "login": {
      const user = b[1];
      if (!user) { append("usage: login <user>"); break; }
      if (user === s4State.user) {
        s4State.priv = true;
        $("s4Prompt").textContent = s4Prompt();
        append("login correcte: " + s4Prompt());
      } else {
        append("Login incorrect.");
      }
      break;
    }
    case "ps":
      PS4.forEach((l) => append(l));
      break;
    case "kill": {
      const pid = b[1];
      const hit = PS4.find((l) => l.split(/\s+/)[1] === pid);
      if (hit) append("killed " + pid);
      else append("kill: no such process");
      break;
    }
    case "history":
      HISTORY4.forEach((l, i) => append(`${String(i + 1).padStart(2)}  ${l}`));
      break;
    case "laserd":
      if (cmd.includes("-beam")) append("laserd: beam ONLINE");
      else append("laserd: -check OK, feix apagat");
      break;
    default:
      append("SolarOS: comanda desconeguda: " + name);
  }
}

const s4Term = makeTerm("s4Log", "s4Typed", s4Prompt, s4Exec);

function s4Seed() {
  s4Term.append("SolarOS 4.0.1 (consola de l'oficina)");
  s4Term.append("encom arcade · baixos");
  s4Term.append("quinn@arcade $");
}

/* panells laterals tipus top / iostat (C): monoespaiada, valors
   deterministes amb jitter (provisionals). */
let s4TopJitter = lcg(5);
let s4IoJitter = lcg(11);
function s4RenderSides() {
  const j = s4TopJitter;
  $("s4Top").textContent = [
    `CPU  ${(8 + j() * 14).toFixed(1)}%  MEM ${(30 + j() * 18).toFixed(1)}%`,
    "PID   USER     CPU",
    "4211  root     9.2",
    "4390  root     3.1",
    "5150  quinn    0.4",
  ].join("\n");
  const j2 = s4IoJitter;
  $("s4Iostat").textContent = [
    "device  await  util",
    `sd0     ${(2 + j2() * 6).toFixed(1)}  ${(8 + j2() * 20).toFixed(0)}%`,
    `sd1     ${(1 + j2() * 4).toFixed(1)}  ${(3 + j2() * 12).toFixed(0)}%`,
    "laser0  0.0     0%",
  ].join("\n");
}
function s4Start() {
  s4Seed();
  s4RenderSides();
  setInterval(s4RenderSides, 1000);
}

/* ---------- navegació entre vistes ---------- */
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

/* ---------- teclat global ---------- */
window.addEventListener("keydown", (e) => {
  const k = e.key;
  if (k === "F1") { setView("s1"); e.preventDefault(); return; }
  if (k === "F2") { setView("s2"); e.preventDefault(); return; }
  if (k === "F3") { setView("s3"); e.preventDefault(); return; }
  if (k === "F4") { setView("s4"); e.preventDefault(); return; }
  /* terminals amb teclat: S2 (eshell) i S4 (oficina); la resta és
     decorativa (el ratolí no respon a la pel·lícula). */
  let term = null;
  if (current === "s2") term = s2Term;
  else if (current === "s4") term = s4Term;
  if (!term) return;
  if (term.key(k)) e.preventDefault();
});

/* ---------- pestanyes (chrome de fake-os, no és UI de la pel·lícula) ---------- */
$("tab-s1").addEventListener("click", () => setView("s1"));
$("tab-s2").addEventListener("click", () => setView("s2"));
$("tab-s3").addEventListener("click", () => setView("s3"));
$("tab-s4").addEventListener("click", () => setView("s4"));

/* ---------- arrencada ---------- */
setView("s1");

/* Hooks d'inspecció: no són UI de la pel·lícula. */
window.TRON = {
  get view() { return current; },
  setView,
  get countdown() { return $("s1Countdown").textContent; },
  setCountdown: (cs) => { s1Cs = cs; s1RenderCountdown(); },
  run2: (cmd) => s2Term.run(cmd),
  run4: (cmd) => s4Term.run(cmd),
  get s4Prompt() { return s4Prompt(); },
  INDICATORS,
  HISTORY4,
};