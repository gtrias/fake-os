"use strict";
/* CARMINE — tribute to the machine vision of The Terminator (1984), per the
   Researcher dossier (terminator-1984-hud.md, tags A-/C/I) and the frames in
   refs/terminator-t800-vision/.

   WHAT THIS FILE DOES:
   - paints the scenes of scenes.js in the red tones of the film;
   - S1: the reply menu. Header, six replies, light bar, chosen reply;
   - S2: four shots of code columns, all made from one 6502 routine;
   - S3: the aiming disc over a runner, instruments, and the range lines;
   - S4: an address book whose handwriting is read into big lettering.

   WHAT IT DELIBERATELY DOES NOT DO:
   - it copies no reply, code, name or number of the film;
   - no sound (Gap in the dossier);
   - no fast flicker: the film flashes the menu up to 12 times a second,
     here it stays under three (photosensitive viewers).

   In the film nobody operates this picture. The keys are the tribute's.
   Inspection hooks (NOT film UI): window.CARMINE.* */

const $ = (id) => document.getElementById(id);
const body = document.body;
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/* ---------- timers of the current shot: a cut cancels them all ---------- */
let pending = [];
function later(ms, fn) { pending.push(setTimeout(fn, ms)); }
function cut() { pending.forEach(clearTimeout); pending = []; }

/* ---------- scenes ---------- */
/* Tone -> colour, medians of the frames 0:13.6 and 0:34.0 (A-):
   black, pure red up to half the scale, then pink to a warm white. */
const TONES = [
  [0, 7, 4, 7], [0.08, 24, 4, 6], [0.25, 88, 0, 3], [0.5, 174, 0, 3], [0.56, 180, 21, 40],
  [0.66, 195, 72, 86], [0.8, 219, 146, 152], [0.92, 243, 199, 193], [1, 248, 238, 234],
];
const LUT = new Uint8ClampedArray(256 * 3);
for (let i = 0, k = 0; i < 256; i++) {
  const v = i / 255;
  while (v > TONES[k + 1][0]) k++;
  const [a, b] = [TONES[k], TONES[k + 1]];
  const f = (v - a[0]) / (b[0] - a[0]);
  for (let c = 0; c < 3; c++) LUT[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
}
const FILL = [0.14, 0.27, 0.39, 0.5, 0.6, 0.75, 0.96]; /* paint of each outline level */

const W = 960, H = 518;
const painted = {};
/* three-tap blur, both axes, in place */
function soften(a, times) {
  for (; times > 0; times--) {
    for (const [step, n, lines, jump] of [[1, W, H, W], [W, H, W, 1]]) {
      for (let l = 0; l < lines; l++) {
        let i = l * jump, prev = a[i];
        for (let k = 1; k < n - 1; k++) {
          i += step;
          const here = a[i];
          a[i] = (prev + here * 2 + a[i + step]) / 4;
          prev = here;
        }
      }
    }
  }
}
function paint(name) {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  SCENES[name].forEach((d, i) => {
    const t = Math.round(FILL[i] * 255);
    g.fillStyle = `rgb(${t},${t},${t})`;
    g.fill(new Path2D(d), "evenodd");
  });
  const img = g.getImageData(0, 0, W, H);
  const px = img.data, n = W * H;
  const tone = new Float32Array(n), grain = new Float32Array(n);
  let seed = 1984;
  for (let i = 0; i < n; i++) {
    tone[i] = px[i * 4] / 255;
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    grain[i] = (seed >>> 16) / 65536 - 0.5;
  }
  const wall = name === "wall";
  if (name !== "book") {
    soften(tone, 1);
    /* the outlines are flat steps: melt the steps between half tones, keep hard edges */
    const melted = tone.slice();
    soften(melted, 16);
    const edge = melted.map((v, i) => Math.abs(v - tone[i]));
    soften(edge, 8);
    for (let i = 0; i < n; i++) if (tone[i] < 0.52 && edge[i] < 0.035) tone[i] = melted[i];
  }
  soften(grain, 1);
  for (let i = 0; i < n; i++) {
    const v = tone[i];
    /* plaster and lamps break up near white; half tones are mottled */
    const amount = v > 0.52 ? (wall ? 0.75 : 0.5) : v > 0.12 && v < 0.44 ? 0.24 : 0.05;
    const k = Math.max(0, Math.min(255, (v + grain[i] * amount) * 255)) | 0;
    px[i * 4] = LUT[k * 3]; px[i * 4 + 1] = LUT[k * 3 + 1]; px[i * 4 + 2] = LUT[k * 3 + 2]; px[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return cv;
}
let sceneName = "";
function showScene(name) {
  if (name === sceneName) return;
  sceneName = name;
  const g = $("scene").getContext("2d");
  if (g) g.drawImage(painted[name] ??= paint(name), 0, 0);
}

/* ---------- the program behind the columns ---------- */
/* A 6502 routine written for this tribute: find the brightest column of a
   scan line, turn towards it, keep the line. The film shows Apple II listings
   whose hex dump is their real machine code (A-), so this one is assembled
   here and every column comes from the same source. */
const EQUATES = [
  ["ROW", 0xfa, "SCAN LINE IN VIEW (INDIRECT)"],
  ["ROWH", 0xfb, "HIBYTE OF ROW"],
  ["PEAK", 0xfc, "<<< BRIGHTEST POINT (0 TO 255)"],
  ["COL", 0xfd, "<<< COLUMN OF PEAK (0 TO 39)"],
  ["TURN", 0xfe, "OFFSET FROM CENTER (COL-20)"],
  ["OLD", 0x06, "LAST LINE KEPT (INDIRECT)"],
  ["OLDH", 0x07, "HIBYTE OF OLD"],
  ["FRAME", 0x08, "FRAMES SEEN SINCE START"],
  ["FRAMEH", 0x09, "HIBYTE OF FRAME"],
  ["SERVO", 0x7500, "NECK MOTOR (X=1 LEFT, 2 RIGHT)"],
];
const ORG = 0x7200;
const SOURCE = [
  ["SEEK", "LDY", "#39"], ["NEXT", "LDA", "(ROW),Y"], ["", "CMP", "PEAK"], ["", "BCC", "DIM"],
  ["", "STA", "PEAK"], ["", "STY", "COL"], ["DIM", "DEY", ""], ["", "BPL", "NEXT"],
  "turn to it",
  ["", "LDA", "COL"], ["", "SEC", ""], ["", "SBC", "#20"], ["", "STA", "TURN"], ["", "BEQ", "KEEP"], ["", "BPL", "RIGHT"],
  ["", "LDX", "#1"], ["", "JSR", "SERVO"], ["", "JMP", "KEEP"], ["RIGHT", "LDX", "#2"], ["", "JSR", "SERVO"], ["", "CLC", ""],
  "Keep it for next time",
  ["KEEP", "LDY", "#0"], ["COPY", "LDA", "(ROW),Y"], ["", "STA", "(OLD),Y"], ["", "INY", ""], ["", "CPY", "#40"], ["", "BNE", "COPY"],
  ["", "INC", "FRAME"], ["", "BNE", "DONE"], ["", "INC", "FRAMEH"], ["DONE", "LDA", "#0"], ["", "STA", "PEAK"], ["", "RTS", ""],
];
/* opcode by mnemonic and addressing mode */
const OPS = {
  "LDA #": 0xa9, "LDA (),Y": 0xb1, "LDA zp": 0xa5, "LDX #": 0xa2, "LDY #": 0xa0, "STA zp": 0x85, "STA (),Y": 0x91, "STY zp": 0x84,
  "CMP zp": 0xc5, "CPY #": 0xc0, "SBC #": 0xe9, "INC zp": 0xe6, "JSR abs": 0x20, "JMP abs": 0x4c,
  "BCC rel": 0x90, "BPL rel": 0x10, "BEQ rel": 0xf0, "BNE rel": 0xd0,
  SEC: 0x38, CLC: 0x18, DEY: 0x88, INY: 0xc8, RTS: 0x60,
};
const LENGTH = { "#": 2, "(),Y": 2, zp: 2, rel: 2, abs: 3, "": 1 };
function modeOf(op, arg) {
  if (!arg) return "";
  if (arg[0] === "#") return "#";
  if (arg[0] === "(") return "(),Y";
  if (op[0] === "B") return "rel";
  return op[0] === "J" ? "abs" : "zp";
}
function assemble() {
  const names = Object.fromEntries(EQUATES.map(([n, v]) => [n, v]));
  let at = ORG;
  const code = SOURCE.filter(Array.isArray).map(([label, op, arg]) => {
    const line = { label, op, arg, at, mode: modeOf(op, arg) };
    if (label) names[label] = at;
    at += LENGTH[line.mode];
    return line;
  });
  for (const l of code) {
    const opcode = OPS[l.mode ? `${l.op} ${l.mode}` : l.op];
    const value = l.mode === "#" ? Number(l.arg.slice(1)) : names[l.arg.replace(/[(),]|,Y$/g, "").replace(/Y$/, "")] ?? names[l.arg];
    l.bytes = l.mode === "" ? [opcode]
      : l.mode === "abs" ? [opcode, value & 255, value >> 8]
      : l.mode === "rel" ? [opcode, (value - l.at - 2) & 255]
      : [opcode, value];
  }
  return code;
}
const CODE = assemble();
const hex = (v, n = 2) => v.toString(16).toUpperCase().padStart(n, "0");

/* The object file: the routine, then a made-up picture table. */
const OBJECT = CODE.flatMap((l) => l.bytes);
for (let v = 0x41; OBJECT.length < 16 * 0x50 + 7;) { v = (v * 5 + 0x33) & 255; OBJECT.push(v); }

/* ---------- column texts ---------- */
function dumpLines() {
  const out = [];
  let n = 136, i = 0;
  for (const s of SOURCE) {
    if (Array.isArray(s)) {
      const l = CODE[i++];
      out.push(`${n++}  ${hex(l.at, 4)}  ${l.bytes.map((b) => hex(b)).join(" ")}`);
    } else for (let k = 0; k < 3; k++) out.push(String(n++));
  }
  return out;
}
function sumLines() {
  const pad = (t, at) => " ".repeat(at) + t;
  const out = [pad("SUM CHECK 1.0", 10), pad("RUN ON", 13), pad("SEEK.OBJ", 12), "=".repeat(30),
    "    CODE      ADDR# - ADDR#", "  ------      -------------"];
  for (let a = 0; a < OBJECT.length; a += 0x50) {
    const part = OBJECT.slice(a, a + 0x50);
    const sum = part.reduce((s, b) => s + b, 0);
    out.push(`    ${hex(sum).padStart(4)}       ${hex(ORG + a, 4)} - ${hex(ORG + a + part.length - 1, 4)}`);
  }
  out.push(` OBJECT LENGTH IS  : ${hex(OBJECT.length, 4)}`);
  return out;
}
function routineLines() {
  const out = [];
  for (const s of SOURCE) {
    if (Array.isArray(s)) out.push(`${s[0].padEnd(9)}${s[1]} ${s[2]}`);
    else out.push("", `   ${s}`, "");
  }
  return out;
}
function listingLines() {
  const dots = (n) => "*".repeat(n);
  const eq = (n) => `${n.padEnd(9)}=    $${hex(EQUATES.find((e) => e[0] === n)[1])}`;
  const keep = SOURCE.slice(SOURCE.findIndex((s) => s[0] === "KEEP"));
  return [
    dots(19), "", `         ORG  $${hex(ORG)}`, eq("ROW"), eq("OLD"), eq("FRAME"), eq("PEAK"), "",
    dots(28), "* KEEP - save the line in", "* view, so the next pass can", "* tell what moved (40 bytes,", "* 0-39)", dots(26),
    ...keep.map(([label, op, arg]) => `${label.padEnd(9)}${op}  ${arg}`), "", "         DS   4", dots(15),
  ].map((t, i) => `${String(i + 8).padStart(2)} ${t}`.trimEnd());
}

/* A column that grows a line at a time, top to bottom (A-). */
function column(root, cls, lines, perSecond) {
  const box = make("div", "code " + cls);
  lines.forEach((t, i) => {
    const ln = make("div", "ln");
    for (const part of [].concat(t)) ln.appendChild(typeof part === "string" ? make("span", "", part) : part);
    if (!calm.matches) {
      ln.classList.add("off");
      later(((i + 1) * 1000) / perSecond, () => ln.classList.remove("off"));
    }
    box.appendChild(ln);
  });
  root.appendChild(box);
}
/* lines per second, counted on the clip (A-, sampled at 1.6 to 10 fps) */
const RATE = { dump: 16, sums: 11, routine: 22, listing: 20, equates: 8 };
const addDump = (root) => column(root, "dump", dumpLines(), RATE.dump);
const addSums = (root) => column(root, "sums wide", sumLines(), RATE.sums);
const addRoutine = (root) => column(root, "routine", routineLines(), RATE.routine);
const addListing = (root) => column(root, "listing wide", listingLines(), RATE.listing);
const addEquates = (root) => column(root, "equates", EQUATES.map(([n, v, note], i) => [
  `${29 + i} ${n.padEnd(8)}EQU  $${hex(v).padEnd(5)}`, make("span", "gap", " ".repeat(7)), ";" + note,
]), RATE.equates);

/* ---------- vector instruments ---------- */
function svg(root, cls, box, inner) {
  const wrap = make("div", cls);
  wrap.innerHTML = `<svg viewBox="${box}" width="100%" height="100%" overflow="visible" aria-hidden="true">${inner}</svg>`;
  root.appendChild(wrap);
}
/* plotter letters, 21 x 25 */
const STROKES = {
  N: "M0 25V0L21 25V0", E: "M21 0H0V25H21M0 12.5H14", S: "M21 0H0V12.5H21V25H0", W: "M0 0V25L10.5 14L21 25V0",
  1: "M2 0V25", 2: "M0 0H21V12.5H0V25H21", 3: "M2 0H21V25H2M7 12.5H21", 4: "M21 14H0L15 0V25",
};
const word = (t, x, y) => [...t].map((c, i) => `<path transform="translate(${x + (i - (t.length - 1) / 2) * 28 - 10.5} ${y - 12.5})" d="${STROKES[c]}"/>`).join("");
/* Compass rose, measured on 0:01.3 and 0:30.0: spokes 66 and 72 px, diagonals 54 x 59 */
function addCompass(root) {
  svg(root, "compass", "0 0 480 280",
    `<path d="M240 68V212M174 140H306"/><path class="dots" d="M186 81L294 199M294 81L186 199"/><circle cx="240" cy="140" r="7"/>`
    + word("N", 240, 32) + word("S", 240, 250) + word("W", 142, 141) + word("E", 335, 141)
    + word("NW", 151, 69) + word("NE", 326, 69) + word("SW", 152, 213) + word("SE", 326, 213)
    + [[56, 21, 1, 2], [57, 261, 2, 13], [424, 260, 3, 469], [424, 19, 4, 469]]
      .map(([x, y, n, tx]) => `<rect x="${x - 13.5}" y="${y - 13.5}" width="27" height="27" rx="3"/>` + word(String(n), tx, y)).join(""));
}
/* Sight with degrees, measured on 0:30.0: an ellipse of 109 x 93 px */
function addSight(root) {
  svg(root, "sight", "0 0 450 360",
    `<path d="M225 56V303M81 180H367"/><path class="draw" pathLength="1" d="M225 87A109 93 0 0 1 225 273A109 93 0 0 1 225 87"/>`
    + `<text class="late" x="231" y="36">0°</text><text class="late" x="402" y="189">90°</text>`
    + `<text class="late" x="222" y="342">180°</text><text class="late" x="34" y="191">270°</text>`);
}
/* Response graph: log grid of 3 x 2 decades (A-). The curves are computed
   here: gain and phase of a second order low-pass filter. */
function addGraph(root) {
  const GW = 331.5, GH = 268, dx = GW / 3, dy = GH / 2;
  let grid = `M0 0H${GW}V${GH}H0Z`;
  for (let d = 0; d < 3; d++) for (let k = 1; k < 10; k++) grid += `M${((d + Math.log10(k)) * dx).toFixed(1)} 0V${GH}`;
  for (let d = 0; d < 2; d++) for (let k = 1; k < 10; k++) grid += `M0 ${((d + 1 - Math.log10(k)) * dy).toFixed(1)}H${GW}`;
  let gain = "", phase = "";
  for (let x = 0; x <= GW; x += 3) {
    const f = 10 ** (x / dx - 1.87), re = 1 - f * f, im = f / 1.3;
    const db = -10 * Math.log10(re * re + im * im), deg = (-Math.atan2(im, re) * 180) / Math.PI;
    if (db > -20) gain += `${gain ? "L" : "M"}${x} ${(GH / 2 - (db * GH) / 40).toFixed(1)}`;
    phase += `${phase ? "L" : "M"}${x} ${((-deg / 200) * GH).toFixed(1)}`;
  }
  const label = (x, y, t, more = "") => `<text x="${x}" y="${y}" ${more}>${t}</text>`;
  svg(root, "graph", `0 0 ${GW} ${GH}`,
    `<g class="unroll"><path d="${grid}"/><path class="plot" d="${gain}"/><path class="plot" d="${phase}"/></g><g class="late">`
    + label(-24, 4, "20") + label(-13, 139, "0") + label(-34, 268, "-20") + label(143, -5, "GAIN")
    + label(334, 0, "0") + label(336, 139, "-100") + label(336, 272, "-200")
    + label(-8, 289, "100") + label(dx - 10, 289, "1K") + label(2 * dx - 14, 289, "10K") + label(GW - 20, 289, "100K")
    + label(18, -372, "PHASE", 'transform="rotate(90)"') + label(146, -372, "DEGREES", 'transform="rotate(90)"') + "</g>");
}

/* ---------- antenna diagram and address table (S1, range) ---------- */
/* Own labels on the layout measured at 0:12.3: 45 columns, bars at 20 and 34 */
function mastText(blink) {
  const rows = Array.from({ length: 15 }, () => new Array(45).fill(" "));
  const put = (r, c, t) => [...t].forEach((ch, i) => { rows[r][c + i] = ch; });
  const rod = (r, mid, arm) => { put(r, mid - arm, "-".repeat(arm) + "|" + "-".repeat(arm) + "°"); };
  if (blink) { put(0, 15, "MAST"); put(1, 0, "LONG WAVE"); put(3, 0, "FEED WIRE"); put(12, 28, "LOOK THIS WAY°"); }
  put(0, 20, "|°"); rod(1, 20, 10); put(2, 20, "|°"); rod(3, 20, 9);
  [["1ST", 8], ["2ND", 7], ["3RD", 6], ["4TH", 5]].forEach(([n, arm], i) => {
    put(4 + i * 2, 34, "|°"); put(5 + i * 2, 14, n + " ROD"); rod(5 + i * 2, 34, arm);
  });
  put(13, 20, "|°"); put(14, 20, "V°");
  return rows.map((r) => r.join("").trimEnd()).join("\n");
}
/* Two groups of rows: an address of the object file and the byte in it */
function tableText(step) {
  const bin = (v) => v.toString(2).padStart(8, "0");
  const at = (step * 3) % 0xf8, rows = (step % 4) + 2;
  const row = (a) => `${hex(a)}    ${bin(a)}   ${hex(OBJECT[a])}    ${bin(OBJECT[a])}`;
  const out = ["    Address           Data", "Hex   Binary     Hex   Binary"];
  for (let i = 0; i < rows; i++) { if (i === 3) out.push("..."); out.push(row(at + i)); }
  return out.join("\n");
}
let beat = 0;
function drawGauges() {
  for (const v of ["s1", "s3"]) {
    $(v + "Mast").textContent = mastText(calm.matches || beat % 3 !== 1);
    $(v + "Table").textContent = tableText(calm.matches ? 3 : beat);
  }
}

/* ---------- S1: reply menu ---------- */
/* Own replies on the structure of the film's six (A-): a pair with a bar, a
   short question, two words, a polite long line, a two-part insult with a
   comma (the one it picks) and the same insult cut short. */
const REPLIES = ["HI/BYE", "WHO, ME?", "NOT NOW", "KINDLY TRY NEXT DOOR", "BUZZ OFF, TOASTER", "BUZZ OFF"];
const PICK = 4;
/* measured at 30 fps on 0:09.8 to 0:14.6 (A-) */
const HEAD_MS = 670, ROW_MS = 160, BAR_MS = [130, 100, 70, 100];
const PULSE_MS = 220; /* 100 ms in the film; slowed, see the note above */

let lit = -1, phase = "idle"; /* idle | typing | scan | said */
const opts = REPLIES.map((t, i) => {
  const b = make("button", "opt", t);
  b.type = "button";
  /* a pointer at rest does not count: the menu may appear under it */
  b.addEventListener("pointermove", (e) => { if (phase !== "said" && lit !== i && (e.movementX || e.movementY)) takeOver(i); });
  b.addEventListener("focus", () => { if (phase !== "said") takeOver(i); });
  b.addEventListener("click", () => choose(i));
  $("s1Opts").appendChild(b);
  return b;
});
function light(i, on = true) {
  lit = i;
  opts.forEach((o, k) => o.classList.toggle("lit", on && k === i));
  dashes(i);
}
function dashes(row) {
  for (const d of [$("s1DashL"), $("s1DashR")]) {
    d.classList.toggle("on", row >= 0);
    d.style.setProperty("--row", String(Math.max(0, row)));
  }
}
function wipe(el, ms) { el.style.setProperty("--d", ms + "ms"); el.classList.add("wipe"); el.classList.add("on"); }
function knock() {
  cut();
  phase = "typing";
  const head = $("s1Head"), said = $("s1Said");
  said.hidden = true;
  $("s1Opts").hidden = head.hidden = false;
  for (const e of [head, ...opts]) for (const c of ["wipe", "on", "gone", "lit"]) e.classList.remove(c);
  if (calm.matches) { phase = "scan"; light(PICK); say("The bar is on: " + REPLIES[PICK]); return; }
  lit = -1;
  dashes(-1);
  void head.offsetWidth; /* restart the CSS wipes */
  wipe(head, HEAD_MS);
  opts.forEach((o) => o.classList.add("wipe"));
  let t = HEAD_MS + 200;
  opts.forEach((o, i) => { later(t, () => { dashes(i); wipe(o, ROW_MS - 30); }); t += ROW_MS; });
  later(t, () => { phase = "scan"; });
  BAR_MS.forEach((ms, i) => { later(t, () => light(i)); t += ms; });
  for (let i = 0; i < 6; i++) { later(t, () => light(PICK, i % 2 === 0)); t += PULSE_MS; }
  later(t, () => choose(PICK));
}
/* the visitor moves the bar: the machine stops choosing by itself */
function takeOver(i) {
  if (phase === "typing") opts.forEach((o) => o.classList.remove("wipe"));
  cut();
  $("s1Head").classList.remove("wipe");
  phase = "scan";
  light((i + REPLIES.length) % REPLIES.length);
}
function choose(i) {
  if (phase === "said") return;
  if (phase === "typing") takeOver(i);
  cut();
  light(i, false);
  phase = "said";
  const said = $("s1Said"), from = opts[i].getBoundingClientRect();
  said.textContent = REPLIES[i];
  said.hidden = false;
  said.classList.remove("zoom");
  /* long replies shrink to the width the film's line takes (79 % of the picture) */
  const room = $("pov").getBoundingClientRect().width * (narrow.matches ? 0.92 : 0.79);
  said.style.setProperty("--fit", "1");
  said.style.setProperty("--fit", String(Math.min(1, room / (said.getBoundingClientRect().width || 1))));
  const to = said.getBoundingClientRect();
  const pad = (from.height || 0) * 0.42;
  said.style.setProperty("--ds", String((from.width - pad * 2) / (to.width || 1)));
  said.style.setProperty("--dx", from.left + from.width / 2 - to.left - to.width / 2 + "px");
  said.style.setProperty("--dy", from.top + from.height / 2 - to.top - to.height / 2 + "px");
  dashes(-1);
  const clear = () => { $("s1Head").hidden = $("s1Opts").hidden = true; };
  if (calm.matches) clear();
  else {
    said.classList.add("zoom");
    for (const e of [$("s1Head"), ...opts]) e.classList.add("gone");
    later(200, clear);
  }
  say("Reply: " + REPLIES[i]);
}
const narrow = window.matchMedia("(max-width: 760px)");

/* ---------- S2: code columns, one shot per cut ---------- */
const SHOTS = [
  { scene: "door", name: "hex dump and sum check", build: [addDump, addSums] },
  { scene: "car", name: "routine and response graph", build: [addRoutine, addGraph] },
  { scene: "court", name: "assembler listing", build: [addListing] },
  { scene: "lot", name: "compass, sight and equates", build: [addCompass, addSight, addEquates] },
];
let shot = 0;
function cutTo(i) {
  cut();
  shot = (i + SHOTS.length) % SHOTS.length;
  const root = $("s2Shot");
  root.textContent = "";
  showScene(SHOTS[shot].scene);
  SHOTS[shot].build.forEach((f) => f(root));
  say(`Shot ${shot + 1} of ${SHOTS.length}: ${SHOTS[shot].name}`);
}

/* ---------- S3: aiming disc and range ---------- */
const DISC_R = 204; /* px, A- */
const disc = { x: 1057, y: 429 };
let aim = { x: 1057, y: 429 }, manual = false, range = false, near = 0, clock = 0;
const gear = { compass: true, sight: true, graph: false };
/* The runner's path is the tribute's (I); at clock 0 it stands where 0:01.3 has it. */
function runnerAt(t) {
  const away = (1 - Math.cos(t * 0.35)) / 2;
  return { x: 1057 + Math.sin(t * 0.8) * 230 * (1 - away * 0.55), y: 420 - away * 40, s: 1 - away * 0.42 };
}
const onTarget = () => { const r = runnerAt(clock); return Math.hypot(disc.x - r.x, disc.y - r.y) < DISC_R * 0.6; };

function placeDisc() {
  for (const e of [$("disc"), $("ring")]) {
    e.style.setProperty("--x", disc.x.toFixed(1));
    e.style.setProperty("--y", disc.y.toFixed(1));
  }
}
function placeRunner() {
  const r = runnerAt(clock), e = $("runner"), swing = calm.matches ? 0.9 : Math.sin(clock * 9);
  e.style.setProperty("--x", r.x.toFixed(1));
  e.style.setProperty("--y", r.y.toFixed(1));
  e.style.setProperty("--s", r.s.toFixed(3));
  e.innerHTML = runnerSvg(swing);
}
/* Own silhouette: pale back, dark legs, as the lit figure of 0:01.3 */
function runnerSvg(a) {
  const leg = (s) => `M75 112L${(75 + 26 * s).toFixed(1)} 152L${(75 + 14 * s - 12).toFixed(1)} ${(198 - 14 * Math.max(0, -s)).toFixed(1)}h14`;
  const arm = (s) => `M75 52L${(75 + 24 * s).toFixed(1)} 82L${(75 + 40 * s).toFixed(1)} 70`;
  return `<svg viewBox="0 0 150 210"><radialGradient id="lamp"><stop stop-color="#a80f2a"/><stop offset=".55" stop-color="#8e0a22" stop-opacity=".7"/><stop offset="1" stop-color="#8e0a22" stop-opacity="0"/></radialGradient>`
    + `<ellipse cx="75" cy="160" rx="120" ry="66" fill="url(#lamp)"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">`
    + `<path stroke="#160205" stroke-width="19" d="${leg(a)}${leg(-a)}"/><path stroke="#5c0208" stroke-width="13" d="${arm(-a)}"/>`
    + `<path stroke="#b0142a" stroke-width="42" d="M75 58V98"/><path stroke="#dc5a70" stroke-width="20" d="M70 54V88"/>`
    + `<path stroke="#7a0410" stroke-width="13" d="${arm(a)}"/></g><ellipse cx="77" cy="20" rx="15" ry="18" fill="#3a0206"/></svg>`;
}
/* Range lines (A-, 0:36.6 to 0:39): five full lines part in the middle, the
   top one first, until two short dashes are left at each side. */
const MARK_Y = [350, 421, 484, 549, 620];
const DASH = 33 / 513.5;
const marks = MARK_Y.flatMap((y) => [y, y]).map((y) => {
  const m = make("i");
  m.style.top = ((y / 1036) * 100).toFixed(2) + "%";
  $("s3Marks").appendChild(m);
  return m;
});
function markWidth(i, p) {
  const k = Math.max(0, Math.min(1, (p - i * 0.085) / 0.45));
  return 1 - (1 - DASH) * k;
}
function placeMarks() {
  marks.forEach((m, k) => {
    const i = k >> 1;
    m.style.setProperty("--h", markWidth(i, near).toFixed(3));
    m.hidden = near > 0.99 && i > 2; /* the lower dashes go out last (A-) */
  });
}
function setNear(p) { near = Math.max(0, Math.min(1, p)); placeMarks(); }

function buildGear() {
  const root = $("s3Gear");
  root.textContent = "";
  root.hidden = range;
  if (range) return;
  if (gear.compass) addCompass(root);
  if (gear.sight) addSight(root);
  if (gear.graph) { addGraph(root); addRoutine(root); }
  if (gear.compass) addEquates(root);
}
function showTarget() {
  cut();
  showScene(range ? "walk" : "alley");
  for (const id of ["disc", "ring", "runner"]) $(id).hidden = range;
  for (const id of ["s3Marks", "s3Mast", "s3Table"]) $(id).hidden = !range;
  buildGear();
  if (range) setNear(calm.matches ? 0.26 : 0);
  placeDisc();
  placeRunner();
  approaching = range && !calm.matches;
  sayTarget();
}
let approaching = false;
/* The graph comes with its routine and takes the place of the other two, as in
   the shots of the film (0:01.3 and 0:03.0, A-). */
function toggleGear(name) {
  range = false;
  gear[name] = !gear[name];
  if (gear[name]) { if (name === "graph") gear.compass = gear.sight = false; else gear.graph = false; }
  showTarget();
  drawDeck();
}
function toggleRange() { range = !range; showTarget(); drawDeck(); }
function track() { manual = !manual; aim = { ...disc }; sayTarget(); drawDeck(); }
function steer(x, y) {
  manual = true;
  aim = { x: Math.max(0, Math.min(1920, x)), y: Math.max(0, Math.min(1036, y)) };
  if (calm.matches) { Object.assign(disc, aim); placeDisc(); }
  sayTarget();
  drawDeck();
}
function sayTarget() {
  say(range ? `Range: ${Math.round(near * 100)} % of the way`
    : `${manual ? "You steer" : "Tracking"}: ${onTarget() ? "runner in the disc" : "runner outside the disc"}`);
}
function pointer(e) {
  if (current !== "s3") return;
  const r = $("world").getBoundingClientRect();
  if (range) { if (e.buttons) { approaching = false; setNear(1 - (e.clientY - r.top) / r.height); sayTarget(); } return; }
  steer(((e.clientX - r.left) / r.width) * 1920, ((e.clientY - r.top) / r.height) * 1036);
}
$("world").addEventListener("pointermove", pointer);
$("world").addEventListener("pointerdown", pointer);

/* ---------- S4: reading ---------- */
/* Own entries. 555-01xx numbers are reserved for fiction. */
const BOOK = [
  { x: 1152, y: 136, lines: ["Uncle Bert", "Mill Creek 555-0168", "9 Quarry Road"] },
  { x: 1126, y: 292, lines: ["Nan's Diner", "Elk Ford 555-0142", "207 Walnut Lane"] },
  { x: 1100, y: 440, lines: ["Boat Shed", "Heron Bay 555-0117", "Pier 12"] },
];
let entry = 1;
const entries = BOOK.map((b, i) => {
  const e = make("button", "entry", b.lines.join("\n"));
  e.type = "button";
  e.style.setProperty("--x", b.x);
  e.style.setProperty("--y", b.y);
  e.addEventListener("click", () => readEntry(i));
  e.addEventListener("focus", () => { if (i !== entry) readEntry(i); });
  $("entries").appendChild(e);
  return e;
});
/* the three lines are uncovered together, left to right, in 0.3 s (A-) */
function readEntry(i) {
  cut();
  entry = (i + BOOK.length) % BOOK.length;
  entries.forEach((e, k) => e.classList.toggle("lit", k === entry));
  const out = $("s4Read");
  out.textContent = "";
  for (const t of BOOK[entry].lines) {
    const ln = make("span", "", t.toUpperCase());
    if (!calm.matches) wipe(ln, 300);
    out.appendChild(ln);
  }
  say("Read: " + BOOK[entry].lines.join(", "));
}

/* ---------- views, controls, keys ---------- */
let current = "";
let frozen = false;
const VIEWS = {
  s1: { start: () => { showScene("wall"); knock(); }, hint: "↑ ↓ or point: move the bar · Enter: say it · K: knock again",
    deck: () => [["▲", () => takeOver(lit - 1), "Bar up"], ["▼", () => takeOver(lit + 1), "Bar down"], ["Say it", () => choose(lit < 0 ? PICK : lit)], ["Knock again", knock]] },
  s2: { start: () => cutTo(shot), hint: "← → or Space: cut to another shot",
    deck: () => [["◀ Cut", () => cutTo(shot - 1)], ["Cut ▶", () => cutTo(shot + 1)]] },
  s3: { start: showTarget, hint: "Point or arrow keys: steer the disc · Space: track · 1 2 3: instruments · R: range, then ↑ ↓",
    deck: () => [["Track", track, "", !manual && !range], ["Compass", () => toggleGear("compass"), "", gear.compass && !range],
      ["Sight", () => toggleGear("sight"), "", gear.sight && !range], ["Graph", () => toggleGear("graph"), "", gear.graph && !range], ["Range", toggleRange, "", range]] },
  s4: { start: () => { showScene("book"); readEntry(entry); }, hint: "↑ ↓ or click the handwriting: read another entry · Enter: read again",
    deck: () => [["▲", () => readEntry(entry - 1), "Entry above"], ["▼", () => readEntry(entry + 1), "Entry below"], ["Read", () => readEntry(entry)]] },
};
function say(t) { if ($("status").textContent !== t) $("status").textContent = t; }

/* Buttons are kept while only their state changes, so focus is not lost. */
let deckView = "";
function drawDeck() {
  const root = $("deck"), items = VIEWS[current].deck();
  if (deckView !== current) {
    deckView = current;
    root.textContent = "";
    items.forEach(([text, fn, label]) => {
      const b = make("button", "", text);
      b.type = "button";
      if (label) b.setAttribute("aria-label", label);
      b.addEventListener("click", fn);
      root.appendChild(b);
    });
  }
  items.forEach(([, , , on], i) => { if (on !== undefined) root.children[i].setAttribute("aria-pressed", String(on)); });
}
function setView(v) {
  if (!VIEWS[v]) return;
  cut();
  current = v;
  for (const k of Object.keys(VIEWS)) {
    $("view-" + k).hidden = k !== v;
    $("tab-" + k).setAttribute("aria-selected", String(k === v));
  }
  body.className = "view-" + v + (frozen ? " frozen" : "");
  $("entries").hidden = v !== "s4";
  for (const id of ["disc", "ring", "runner"]) $(id).hidden = v !== "s3" || range;
  $("hint").textContent = VIEWS[v].hint;
  drawDeck();
  VIEWS[v].start();
}
for (const v of Object.keys(VIEWS)) {
  $("tab-" + v).addEventListener("click", (e) => { setView(v); if (e && e.detail) $("tab-" + v).blur(); });
}
function freeze() {
  frozen = !frozen;
  $("freeze").setAttribute("aria-pressed", String(frozen));
  body.classList.toggle("frozen", frozen);
}
$("freeze").addEventListener("click", freeze);

const STEP = 40;
const KEYS = {
  s1: { ArrowUp: () => takeOver(lit - 1), ArrowDown: () => takeOver(lit + 1), Enter: () => (phase === "said" ? knock() : choose(lit < 0 ? PICK : lit)), k: knock },
  s2: { ArrowLeft: () => cutTo(shot - 1), ArrowRight: () => cutTo(shot + 1), " ": () => cutTo(shot + 1), Enter: () => cutTo(shot + 1) },
  s3: {
    ArrowLeft: () => push(-STEP, 0), ArrowRight: () => push(STEP, 0), ArrowUp: () => push(0, -STEP), ArrowDown: () => push(0, STEP),
    " ": () => { if (!range) track(); }, 1: () => toggleGear("compass"), 2: () => toggleGear("sight"), 3: () => toggleGear("graph"), r: toggleRange,
  },
  s4: { ArrowUp: () => readEntry(entry - 1), ArrowDown: () => readEntry(entry + 1), Enter: () => readEntry(entry) },
};
for (let i = 0; i < 6; i++) KEYS.s1[i + 1] = () => { if (phase !== "said") choose(i); };
function push(dx, dy) {
  if (range) { approaching = false; if (dy) setNear(near - Math.sign(dy) * 0.05); sayTarget(); return; }
  const from = manual ? aim : disc;
  steer(from.x + dx, from.y + dy);
}
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tab = { F1: "s1", F2: "s2", F3: "s3", F4: "s4" }[e.key];
  if (tab) { e.preventDefault(); setView(tab); return; }
  /* a focused button or link keeps its own Enter and Space */
  const own = e.target && e.target.closest && e.target.closest("button, a");
  if (own && (e.key === "Enter" || e.key === " ")) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === "p") { freeze(); return; }
  const fn = KEYS[current][k];
  if (fn) { e.preventDefault(); fn(); }
});

/* ---------- clock: tracking, range and gauges ---------- */
let lastFrame = 0, lastSaid = null;
function advance(dt) {
  if (current !== "s3") return;
  if (approaching) { setNear(near + dt / 1.9); if (near === 1) approaching = false; sayTarget(); }
  if (range) return;
  clock += dt;
  placeRunner();
  const goal = manual ? aim : runnerAt(clock);
  const pull = 1 - Math.exp(-dt * (manual ? 18 : 5));
  disc.x += (goal.x - disc.x) * pull;
  disc.y += (goal.y - disc.y) * pull;
  placeDisc();
  if (lastSaid !== onTarget()) { lastSaid = onTarget(); sayTarget(); }
}
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!frozen && !calm.matches) advance(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
drawGauges();
/* the film rewrites the table several times a second (A-); slowed here */
setInterval(() => { if (!frozen && !calm.matches && (current === "s1" || range)) { beat++; drawGauges(); } }, 450);

window.CARMINE = {
  REPLIES, PICK, CODE, OBJECT, SHOTS, BOOK, EQUATES,
  setView, knock, light, takeOver, choose, cutTo, readEntry, steer, toggleGear, toggleRange, setNear, markWidth, advance, runnerAt, freeze,
  dumpLines, sumLines, routineLines, listingLines,
  get view() { return current; }, get phase() { return phase; }, get lit() { return lit; }, get shot() { return shot; },
  get entry() { return entry; }, get disc() { return { ...disc }; }, get manual() { return manual; }, get range() { return range; },
  get near() { return near; }, get frozen() { return frozen; }, get onTarget() { return onTarget(); },
};
setView("s1");
