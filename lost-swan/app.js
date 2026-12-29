"use strict";
/* VETLLA — tribute to the green terminal of the Swan station (Lost, season 2),
   per the Researcher dossier (lost-swan.md, tags A-/C/I) and the frames in
   refs/lost-swan/. A homage: name, station, sequence, interval and texts are
   the tribute's own.

   WHAT THIS FILE DOES:
   - paints the line of the screen, `>:`, figures and block cursor, on the cell
     grid measured on the frame (A-);
   - runs the clock: input is taken only in the last stretch of a round (C),
     EXECUTE with the sequence starts a new round (C);
   - builds the keyboard, with the rows and the pitch of the frame (A-).

   PROVISIONAL (no source): early keys leave no trace, a wrong sequence is
   wiped, the cursor blinks while input is taken, the screen goes dark at zero.
   What happened is told in the page controls, never on the screen, because the
   frame shows nothing there but the prompt.

   Inspection hooks (NOT terminal UI): window.VETLLA.* */

const $ = (id) => document.getElementById(id);

/* ---------- the tribute's own rules ---------- */
const SEQUENCE = "7 12 19 31 38 54";
const ROUND = 11 * 60000;
const WINDOW = 2 * 60000;    /* the terminal takes input */
const QUICK = 30000;         /* the alarm hurries */
const FIRST = WINDOW + 8000; /* a visitor arrives just before the window */

/* ---------- the line of the screen ---------- */
/* Cell of 16 x 38 units from (108, 108): `>` at 108, cursor at 140 (A-). */
const CELL = 16, LEFT = 108, TOP = 108, PX = CELL / 7, PY = 38 / 7;
const MAX = 30; /* figures and spaces that fit before the post */
/* Own letters: thick strokes on a 6 x 7 grid, as the frame suggests. */
const GLYPHS = {
  ">": "###... .###.. ..###. ...### ..###. .###.. ###...",
  ":": "...... .####. .####. ...... ...... .####. .####.",
  0: ".####. ##..## ##..## ##..## ##..## ##..## .####.",
  1: "..##.. .###.. ..##.. ..##.. ..##.. ..##.. .####.",
  2: ".####. ##..## ....## ...##. ..##.. .##... ######",
  3: ".####. ##..## ....## ..###. ....## ##..## .####.",
  4: "...##. ..###. .####. ##.##. ###### ...##. ...##.",
  5: "###### ##.... #####. ....## ....## ##..## .####.",
  6: ".####. ##.... ##.... #####. ##..## ##..## .####.",
  7: "###### ....## ...##. ...##. ..##.. ..##.. ..##..",
  8: ".####. ##..## ##..## .####. ##..## ##..## .####.",
  9: ".####. ##..## ##..## .##### ....## ....## .####.",
};
const n1 = (v) => Math.round(v * 10) / 10;
const box = (x, y, w, h) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
function linePath(text) {
  let d = "";
  [...text].forEach((c, i) => {
    if (c === " ") return;
    GLYPHS[c].split(" ").forEach((row, y) => {
      for (const run of row.matchAll(/#+/g)) d += box(LEFT + i * CELL + run.index * PX, TOP + y * PY, run[0].length * PX, PY);
    });
  });
  return d;
}

/* ---------- state ---------- */
const S = { left: FIRST, out: false, held: false, line: "", say: "", sound: false };
const isOpen = () => !S.out && S.left <= WINDOW;
/* Waiting, the cursor touches the colon (frame 1); with figures, a space
   follows the colon (dossier). */
const shown = () => ">:" + (S.line ? " " + S.line : "");
const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const mins = (ms) => `${ms / 60000} minutes`;

const SAY = {
  start: `The terminal takes the sequence only in the last ${mins(WINDOW)} of a round.`,
  open: "The terminal is listening. Type the sequence, with spaces, and press EXECUTE.",
  quick: "Thirty seconds left.",
  early: `Too early. The terminal takes nothing until the last ${mins(WINDOW)}.`,
  wrong: "That is not the sequence. The line is wiped and the time still runs.",
  empty: "Nothing typed yet.",
  other: "The terminal takes only figures and spaces.",
  full: "The line is full.",
  taken: `Sequence taken. The next round lasts ${mins(ROUND)}.`,
  out: "Nobody typed the sequence in time. The screen has gone dark.",
  dark: "The set is off. Light it again to start a new round.",
};

function advance(ms) {
  if (S.held || S.out) return;
  const before = S.left;
  S.left = Math.max(0, before - ms);
  if (S.left === 0) { S.out = true; S.line = ""; S.say = SAY.out; ring("out"); return; }
  if (before > QUICK && S.left <= QUICK) S.say = SAY.quick;
  else if (before > WINDOW && isOpen()) S.say = SAY.open;
}

/* One key of the terminal: a figure, " ", "back", "execute" or anything else. */
function press(key) {
  sync();
  ring("key");
  if (S.out) S.say = SAY.dark;
  else if (!isOpen()) S.say = SAY.early;
  else if (key === "execute") execute();
  else if (key === "back") S.line = S.line.slice(0, -1);
  else if (!/^[0-9 ]$/.test(key)) S.say = SAY.other;
  else if (S.line.length >= MAX) S.say = SAY.full;
  else if (key !== " " || S.line) S.line += key;
  draw();
}
function execute() {
  const typed = S.line.trim().split(/ +/).join(" ");
  S.line = "";
  if (!typed) S.say = SAY.empty;
  else if (typed !== SEQUENCE) S.say = SAY.wrong;
  else { S.left = ROUND; S.say = SAY.taken; ring("taken"); }
}
/* Page control: the last minutes of the round, or a new start after zero. */
function skip() {
  sync();
  if (S.out) Object.assign(S, { out: false, left: FIRST, say: SAY.start });
  else if (S.left > WINDOW) Object.assign(S, { left: WINDOW, say: SAY.open });
  draw();
}

/* ---------- sound: own synthesis, off by default ---------- */
let audio = null, nextRing = 0;
function tone(freq, at, dur, level) {
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
  o.type = "triangle";
  o.frequency.value = freq;
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + dur);
}
function ring(what) {
  if (!S.sound) return;
  if (what === "key") tone(130, 0, 0.04, 0.12);
  else if (what === "taken") [330, 440, 587].forEach((f, i) => tone(f, i * 0.09, 0.25, 0.12));
  else if (what === "out") tone(82, 0, 1.4, 0.2);
  else if (what === "quick") tone(622, 0, 0.12, 0.12);
  else if (what === "alarm") { tone(466, 0, 0.3, 0.12); tone(349, 0.3, 0.4, 0.12); }
}
function alarm(now) {
  if (!S.sound || S.held || !isOpen() || now < nextRing) return;
  const quick = S.left <= QUICK;
  ring(quick ? "quick" : "alarm");
  nextRing = now + (quick ? 500 : 2400);
}

/* ---------- picture ---------- */
const put = (el, key, v) => { if (el[key] !== v) el[key] = v; };
let painted = null;
function draw() {
  const text = shown();
  if (text !== painted) {
    painted = text;
    const line = linePath(text), cursor = box(LEFT + text.length * CELL - 0.6, TOP, CELL + 1.2, 38);
    for (const id of ["textHalo", "textEdge", "textCore"]) $(id).setAttribute("d", line);
    for (const id of ["cursorHalo", "cursorEdge", "cursorCore"]) $(id).setAttribute("d", cursor);
  }
  put($("spoken"), "textContent", S.out ? "The screen is dark." : "On the screen: " + text);
  put($("set"), "className", "set" + (S.out ? " out" : isOpen() ? " open" : ""));
  put($("time"), "textContent", S.out ? "none" : clock(S.left));
  put($("status"), "textContent", S.say);
  put($("skip"), "textContent", S.out ? "Light it again" : `Go to the last ${mins(WINDOW)}`);
  $("skip").setAttribute("aria-disabled", String(isOpen()));
  $("hold").setAttribute("aria-pressed", String(S.held));
  put($("sound"), "textContent", S.sound ? "Sound on" : "Sound off");
  $("sound").setAttribute("aria-pressed", String(S.sound));
}

/* ---------- keyboard ---------- */
/* Rows of the frame (A-): 13, 13, 13 and 12 keys and the space bar, one key
   every 53.7 units. x and y in the plane of the deck. The letters are those of
   any keyboard of the time; EXECUTE is the wide key after `/` (dossier). */
const PITCH = 53.7, KEY_W = 46, KEY_H = 51, TALL = 78; /* no key hides the front of the tall ones */
const ROWS = [
  [202, 166, "1 2 3 4 5 6 7 8 9 0 : - RESET"],
  [175, 217.5, "ESC Q W E R T Y U I O P REPT RETURN"],
  [188, 269, "CTRL A S D F G H J K L ; ← →"],
  [269, 320.5, "Z X C V B N M , . /"],
];
const KEYS = ROWS.flatMap(([x, y, names]) => names.split(" ").map((name, i) => ({ name, x: x + i * PITCH, y, w: name === "RETURN" ? 74 : KEY_W, h: name === "Z" || name === "/" ? TALL : KEY_H })));
KEYS.push({ name: "SHIFT", x: 188, y: 320.5, w: 74, h: TALL }, { name: "EXECUTE", x: 806, y: 320.5, w: 84, h: TALL }, { name: "SPACE", x: 336, y: 372, w: 410, h: 62 });
const ACTS = { "←": "back", EXECUTE: "execute", SPACE: " " };
const SPOKEN = { "←": "Take one back", "→": "Right arrow", SPACE: "Space", ":": "Colon", ";": "Semicolon", "-": "Minus", ",": "Comma", ".": "Full stop", "/": "Slash" };
const buttons = {}; /* act → the buttons that do it, on the deck and on the keypad */

function addButton(parent, name, className) {
  const b = document.createElement("button"), act = ACTS[name] || name;
  b.type = "button";
  b.className = className;
  b.textContent = name === "SPACE" && className === "key" ? "" : name;
  if (SPOKEN[name]) b.setAttribute("aria-label", SPOKEN[name]);
  b.addEventListener("mousedown", (e) => e.preventDefault()); /* the focus stays where it was */
  b.addEventListener("click", () => press(act));
  parent.appendChild(b);
  (buttons[act] ??= []).push(b);
  return b;
}
for (const k of KEYS) {
  const b = addButton($("keys"), k.name, "key");
  if (k.name !== "EXECUTE") b.tabIndex = -1; /* 51 stops less: the real keyboard types */
  const size = { EXECUTE: 15.5, SHIFT: 16, RETURN: 15, RESET: 12.5, REPT: 14, CTRL: 14, ESC: 16 }[k.name] || 23;
  const v = { x: 80 + 0.95 * k.x, y: 919 + 0.95 * k.y, w: 0.95 * k.w, h: 0.95 * k.h, f: size };
  for (const p of Object.keys(v)) b.style.setProperty("--" + p, n1(v[p]));
}
for (const name of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "SPACE", "←"]) addButton($("pad"), name, "");
addButton($("pad"), "EXECUTE", "exe");

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const own = e.target.closest?.("button, a"); /* a focused control keeps its own keys */
  if (own && (e.key === "Enter" || e.key === " ")) return;
  const key = { Enter: "execute", Backspace: "back", ArrowLeft: "back" }[e.key] || e.key;
  if (key.length > 1 && key !== "execute" && key !== "back") return;
  if (key === "execute" && e.repeat) return;
  e.preventDefault();
  if (own) $("set").focus({ preventScroll: true }); /* so that Space types from now on */
  for (const b of buttons[key.length === 1 ? key.toUpperCase() : key] || []) {
    b.classList.add("down");
    setTimeout(() => b.classList.remove("down"), 120);
  }
  press(key);
});

/* ---------- page controls ---------- */
$("skip").addEventListener("click", () => { if (isOpen()) return; skip(); $("set").focus({ preventScroll: true }); });
$("hold").addEventListener("click", () => { sync(); S.held = !S.held; draw(); });
$("sound").addEventListener("click", () => {
  S.sound = !S.sound;
  if (S.sound) { audio ??= new window.AudioContext(); audio.resume(); }
  draw();
});

/* ---------- clock ---------- */
let last = performance.now();
function sync() {
  const now = performance.now();
  advance(now - last);
  last = now;
  return now;
}
$("sequence").textContent = SEQUENCE;
S.say = SAY.start;
draw();
setInterval(() => { alarm(sync()); draw(); }, 100);

window.VETLLA = { S, SAY, SEQUENCE, ROUND, WINDOW, QUICK, FIRST, MAX, KEYS, GLYPHS, press, advance, skip, draw, shown, isOpen, clock };
