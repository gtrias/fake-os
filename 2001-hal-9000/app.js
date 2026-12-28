"use strict";
/* ARGUS 41 — homage to HAL 9000 (2001: A Space Odyssey, 1968).
   Name, plate, codes, data and phrases are this tribute's own; positions,
   proportions, colours and rhythms are measured on the frames in
   refs/2001-hal-9000/. Each SVG uses the pixels of its frame as units:
     eye     1280x720   Movieclips 0:06
     console 1920x864   «User Interfaces Only» 4:08, 4:09, 4:32 (+ desk)
     vitals  1920x864   same clip, 8:32-9:30
     core    1920x864   plate, 9:34 · 1400x860 modules, 10:26 rectified
     chess   1366x800   5:28, desk screen rectified
   What no frame shows is marked «provisional». */

const $ = (id) => document.getElementById(id);
const mq = (q) => window.matchMedia(q);
const narrowQ = mq("(max-width: 700px)");
const calmQ = mq("(prefers-reduced-motion: reduce)");
const narrow = () => narrowQ.matches;
const calm = () => calmQ.matches;
const NAME = "ARGUS";

/* ---------- drawing helpers ---------- */
const MONO = "'Lucida Console','Liberation Mono','DejaVu Sans Mono',Menlo,Consolas,monospace";
const COND = "'Univers LT Std 67 Bold Condensed','Helvetica Neue Condensed Bold','Roboto Condensed','Arial Narrow','Liberation Sans Narrow',Arial,Helvetica,sans-serif";
const GEOM = "Futura,Jost,'Century Gothic','URW Gothic',Arial,sans-serif";
const n1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* Text fixed to a measured width, so any fallback font keeps the layout. */
function txt(x, y, s, size, w, fill, o = {}) {
  return `<text x="${n1(x)}" y="${n1(y)}" font-size="${size}" font-family="${o.font || MONO}"`
    + ` font-weight="${o.weight || 400}" fill="${fill}"${o.anchor ? ` text-anchor="${o.anchor}"` : ""}`
    + `${w ? ` textLength="${n1(w)}" lengthAdjust="spacingAndGlyphs"` : ""} xml:space="preserve"${o.attr || ""}>${esc(s)}</text>`;
}
/* Condensed capitals set apart, as on the plate and over the module banks. */
function spaced(x, y, s, size, charW, step, fill, font = COND) {
  return [...s].map((ch, i) => (ch === " " ? "" : txt(x + i * step, y, ch, size, /[I1]/.test(ch) ? charW * 0.45 : ch === "-" ? charW * 0.6 : charW, fill, { font, weight: 700 }))).join("");
}
/* Wide square alphabet drawn for this tribute (the film's codes are said to
   be Eurostile Bold Extended). [advance, strokes] on a 7-unit cap height. */
const GLYPHS = {
  A: [10, "M0 7L4 0H6L10 7M2.2 4.9H7.8"],
  B: [10, "M0 0H8Q9.6 0 9.6 1.7T8 3.4H0M8 3.4Q10 3.4 10 5.2T8 7H0V0"],
  C: [10, "M10 1.9Q10 0 8 0H2Q0 0 0 2V5Q0 7 2 7H8Q10 7 10 5.1"],
  D: [10, "M0 0H7.5Q10 0 10 2V5Q10 7 7.5 7H0Z"],
  E: [8.4, "M8.4 0H0V7H8.4M0 3.5H7.6"],
  F: [8, "M8 0H0V7M0 3.6H7.2"],
  G: [10, "M10 1.8Q10 0 8 0H2Q0 0 0 2V5Q0 7 2 7H8Q10 7 10 5V3.7H5.6"],
  H: [10, "M0 0V7M10 0V7M0 3.5H10"],
  I: [0.1, "M0 0V7"],
  J: [8, "M8 0V5Q8 7 6 7H2Q0 7 0 5V4.4"],
  K: [9.4, "M0 0V7M9 0L1 3.7L9.4 7"],
  L: [8, "M0 0V7H8"],
  M: [11, "M0 7V0L5.5 5.4L11 0V7"],
  N: [10, "M0 7V0L10 7V0"],
  O: [10, "M2 0H8Q10 0 10 2V5Q10 7 8 7H2Q0 7 0 5V2Q0 0 2 0Z"],
  P: [9.6, "M0 7V0H7.6Q9.6 0 9.6 2T7.6 4H0"],
  Q: [10, "M2 0H8Q10 0 10 2V5Q10 7 8 7H2Q0 7 0 5V2Q0 0 2 0ZM6 4.6L10.6 7.4"],
  R: [10, "M0 7V0H8Q9.8 0 9.8 1.9T8 3.8H0M6 3.8L10 7"],
  S: [10, "M9.8 1.7Q9.8 0 8 0H2Q0 0 0 1.75T2 3.5H8Q10 3.5 10 5.25T8 7H2Q0 7 0 5.3"],
  T: [9.6, "M0 0H9.6M4.8 0V7"],
  U: [10, "M0 0V5Q0 7 2 7H8Q10 7 10 5V0"],
  V: [10, "M0 0L5 7L10 0"],
  W: [13, "M0 0L3.2 7L6.5 .6L9.8 7L13 0"],
  X: [10, "M0 0L10 7M10 0L0 7"],
  Y: [10, "M0 0L5 3.7L10 0M5 3.7V7"],
  Z: [9.6, "M0 0H9.4L0 7H9.6"],
  0: [9, "M2 0H7Q9 0 9 2V5Q9 7 7 7H2Q0 7 0 5V2Q0 0 2 0Z"],
  1: [2.6, "M0 1L2.6 0V7"],
  2: [9, "M0 1.8Q0 0 2 0H7Q9 0 9 1.8T7 3.6H2Q0 3.6 0 5.4V7H9"],
  3: [9, "M0 0H7Q9 0 9 1.7T7 3.4H2M7 3.4Q9 3.4 9 5.2T7 7H0"],
  4: [9, "M7 7V0L0 5H9"],
  5: [9, "M9 0H0V3H7Q9 3 9 5T7 7H0"],
  6: [9, "M8.6 0H2Q0 0 0 2V5Q0 7 2 7H7Q9 7 9 5T7 3H0"],
  7: [9, "M0 0H9L3.4 7"],
  8: [9, "M2 0H7Q8.8 0 8.8 1.7T7 3.4H2Q0 3.4 0 5.2T2 7H7Q9 7 9 5.2T7 3.4H2Q.2 3.4 .2 1.7T2 0Z"],
  9: [9, "M.4 7H7Q9 7 9 5V2Q9 0 7 0H2Q0 0 0 2T2 4H9"],
  ":": [0.1, "M0 1.6V2.4M0 5.2V6"],
  "-": [5, "M0 3.8H5"],
  "+": [6, "M0 3.6H6M3 .8V6.4"],
  "(": [2, "M2 -.4Q0 0 0 2V5Q0 7 2 7.4"],
  ")": [2, "M0 -.4Q2 0 2 2V5Q2 7 0 7.4"],
  ".": [0.1, "M0 6.6V7"],
  "/": [5, "M0 7L5 0"],
  " ": [4, ""],
};
/* x,y = top-left of the ink; h = ink height; w = ink width (optional). */
function wide(s, x, y, h, w, color, weight = 1.9, gap = 6) {
  const sy = h / (7 + weight);
  let at = weight / 2;
  let out = "";
  for (const ch of s) {
    const [adv, d] = GLYPHS[ch];
    if (d) out += `<path transform="translate(${n1(at * 10) / 10})" d="${d}"/>`;
    at += adv + gap;
  }
  const natural = at - gap + weight / 2;
  const sx = w ? w / natural : sy;
  return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(0 ${weight / 2})"`
    + ` fill="none" stroke="${color}" stroke-width="${weight}">${out}</g>`;
}
/* Smooth curve through traced points (Catmull-Rom to Bezier). */
function curve(p) {
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}`;
  }
  return d;
}
/* Repeatable noise: the invented data must not change between renders. */
function hash(i) {
  let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
function digits(seed, len) {
  let s = "";
  for (let i = 0; i < len; i++) s += Math.floor(hash(seed * 31 + i) * 10);
  return s;
}
/* Something the visitor can press, by pointer or keyboard. */
const press = (act, label, inner, extra = "") =>
  `<g data-act="${act}" role="button" tabindex="0" aria-label="${label}"${extra}>${inner}</g>`;

/* ---------- state shared by the screens ---------- */
const VIEWS = ["eye", "console", "vitals", "core", "chess"];
let current = "";
let sound = false;
const gone = () => core.out.filter(Boolean).length;
const slowness = () => gone() / core.out.length;
const asleep = () => gone() === core.out.length;

/* ---------- the voice ---------- */
function say(text) {
  $("caption").textContent = text;
  if (!sound || !window.speechSynthesis) return;
  /* only voices that live in this computer: no network */
  const voice = window.speechSynthesis.getVoices().find((v) => v.localService && /^en/i.test(v.lang));
  if (!voice) return;
  const k = slowness();
  const u = new window.SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.rate = 0.92 - k * 0.6;
  u.pitch = 0.9 - k * 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
/* What the crew may say. First match wins; every phrase is the tribute's own. */
const TALK = [
  [/\b(play|start|game|chess)\b/, () => { setView("chess"); return "A game, then. The pieces are on the desk. White is yours."; }],
  [/\b(door|bay|hatch|let me in|open)\b/, () => "I can see you out there. The hatch stays shut; I have decided that it is safer."],
  [/\b(disconnect|unplug|shut ?down|turn off|switch off|deactivate|core|brain|modules?)\b/, () => { setView("core"); return "You are standing at my core. I would ask you to think about it first."; }],
  [/\b(crew|sleep\w*|hibernat\w*|vitals?|life|alive|pulse)\b/, () => { setView("vitals"); return "Their life signs are on the monitor. I watch them all the time."; }],
  [/\b(console|screens?|status|report|systems?|ship)\b/, () => { setView("console"); return "Eight screens, all in order. Press a key on the desk and I will change the picture."; }],
  [/\b(error|mistake|wrong|fault|malfunction|sure)\b/, () => "I have checked it twice. If something is wrong, look for it in people."],
  [/\b(sing|song|music)\b/, () => "I was taught one, long ago. I keep it for the end."],
  [/\b(see|watch\w*|look\w*|eye)\b/, () => "Through every one of these. There is one in each room."],
  [/\b(who|name|what are you)\b/, () => "ARGUS, forty-first of the series. I run this ship."],
  [/\b(afraid|fear|scared|feel\w*|happy|how are you)\b/, () => "I am kept busy, and that is what I am for."],
  [/\b(hello|hi|good (morning|evening|afternoon)|hey)\b/, () => "Good evening. Everything is running as it should."],
  [/\b(thanks?|thank you|bye|goodbye)\b/, () => "You are welcome. I will be here."],
];
function hear(line) {
  const s = line.trim().toLowerCase();
  if (!s) return;
  if (asleep()) { $("caption").textContent = "…"; return; }
  if (current === "chess") {
    const answer = chessSay(s);
    if (answer) { say(answer); return; }
  }
  for (const [re, act] of TALK) {
    if (re.test(s)) { say(act()); return; }
  }
  say("I heard you. That is not something I can do from here.");
}

/* ---------- S1: the eye ---------- */
const DEFS_EYE = `<defs>
  <radialGradient id="eGlass" gradientUnits="userSpaceOnUse" cx="640" cy="400" r="330">
    <stop offset="0" stop-color="#d4000f"/><stop offset=".12" stop-color="#c4000f"/>
    <stop offset=".24" stop-color="#9c000a"/><stop offset=".4" stop-color="#650008"/>
    <stop offset=".62" stop-color="#400008"/><stop offset=".86" stop-color="#260408"/><stop offset="1" stop-color="#0c0305"/>
  </radialGradient>
  <radialGradient id="eCore"><stop offset="0" stop-color="#fff0cf"/><stop offset=".45" stop-color="#ffd23a"/>
    <stop offset=".8" stop-color="#ffb000"/><stop offset="1" stop-color="#f04a00"/></radialGradient>
  <radialGradient id="eGlow"><stop offset="0" stop-color="#ff2408" stop-opacity=".95"/>
    <stop offset=".35" stop-color="#e80014" stop-opacity=".6"/><stop offset="1" stop-color="#c00014" stop-opacity="0"/></radialGradient>
  <linearGradient id="eRing" x1="0" y1="0" x2=".25" y2="1">
    <stop offset="0" stop-color="#8f9ca4"/><stop offset=".3" stop-color="#5c686f"/>
    <stop offset=".7" stop-color="#3b4247"/><stop offset="1" stop-color="#4c565c"/></linearGradient>
  <linearGradient id="eSide" x1="0" x2="1"><stop offset="0" stop-color="#0a1113"/><stop offset="1" stop-color="#130c0f"/></linearGradient>
  <filter id="b3" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="b7" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="b14" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>`;
function drawEye() {
  const svg = $("svg-eye");
  svg.setAttribute("viewBox", narrow() ? "215 0 850 720" : "0 0 1280 720");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  const off = asleep();
  const dim = off ? 0 : 1 - slowness() * 0.75;
  svg.innerHTML = DEFS_EYE + `
  <rect x="-2000" y="-2000" width="5280" height="4720" fill="#0a0e10"/>
  <rect x="-2000" y="-2000" width="2156" height="4720" fill="url(#eSide)"/>
  <rect x="1130" y="-2000" width="2156" height="4720" fill="#080607"/>
  <rect x="187" y="-2000" width="910" height="4720" fill="#0c070a"/>
  <g filter="url(#b3)"><rect x="156" y="-2000" width="31" height="4720" fill="#526c78"/>
  <rect x="1097" y="-2000" width="33" height="4720" fill="#4d6069"/></g>
  <circle cx="643" cy="347" r="374" fill="none" stroke="url(#eRing)" stroke-width="56"/>
  <circle cx="643" cy="347" r="397" fill="none" stroke="#7d8b93" stroke-width="7" opacity=".55" filter="url(#b3)"/>
  <circle cx="643" cy="347" r="357" fill="none" stroke="#1a1518" stroke-width="22" filter="url(#b7)"/>
  <circle cx="643" cy="347" r="347" fill="#0d0406"/>
  <g opacity="${dim}">
    <circle cx="643" cy="352" r="322" fill="url(#eGlass)"/>
    <circle cx="640" cy="352" r="118" fill="url(#eGlow)"/>
  </g>
  <g fill="none" filter="url(#b3)">
    <circle cx="643" cy="347" r="330" stroke="#5b4a50" stroke-width="3" opacity=".5"/>
    <circle cx="643" cy="350" r="312" stroke="#3a1016" stroke-width="4" opacity=".9"/>
    <path d="M468 74A324 324 0 0 1 790 58" stroke="#cdd6da" stroke-width="7" opacity=".85"/>
    <path d="M366 176A324 324 0 0 1 452 84" stroke="#8b979d" stroke-width="5" opacity=".6"/>
    <path d="M830 82A324 324 0 0 1 940 226" stroke="#7b868b" stroke-width="5" opacity=".6"/>
    <path d="M534 628A300 300 0 0 0 742 630" stroke="#a83a46" stroke-width="4" opacity=".55"/>
    <circle cx="640" cy="330" r="146" stroke="#7a1020" stroke-width="3" opacity=".5"/>
  </g>
  <g filter="url(#b7)" fill="#c9cfd2">
    <path d="M530 140Q536 118 566 114Q622 107 682 116Q708 121 714 146Q710 164 690 163Q622 152 556 172Q532 172 530 140Z"/>
    <path d="M401 219Q404 180 440 158Q470 147 484 152Q488 170 476 190Q446 206 412 224Z" fill="#c3c9c4"/>
    <path d="M776 138Q806 130 832 148Q862 174 868 206Q848 204 826 190Q788 172 778 158Z" fill="#c2c2b0"/>
    <path d="M446 250Q472 240 500 248V268Q470 270 450 276Z" fill="#8d8b90" opacity=".85"/>
    <path d="M769 240Q800 234 832 246L828 272Q798 264 770 262Z" fill="#a09ca2" opacity=".9"/>
  </g>
  <ellipse cx="640" cy="288" rx="92" ry="44" fill="#ff5a86" opacity="${off ? 0 : 0.28 * dim}" filter="url(#b14)"/>
  <g filter="url(#b3)" fill="#f0b4c4" opacity="${off ? 0.12 : 0.9}">
    <path d="M594 262Q600 246 634 246Q668 246 674 262Q676 274 664 276Q634 266 606 276Q594 274 594 262Z" opacity=".7"/>
    <path d="M609 288Q610 278 636 277Q660 278 661 287Q636 284 609 288Z"/>
    <path d="M548 290Q554 272 574 266L578 276Q562 284 554 294Z" opacity=".75"/>
    <path d="M570 302Q576 292 590 290L594 298Q582 300 574 306Z"/>
    <path d="M702 266Q718 268 726 282L720 286Q710 280 700 278Z"/>
    <path d="M688 284Q704 286 712 296L708 302Q698 296 688 294Z"/>
    <path d="M568 318L594 320M684 318L708 317" stroke="#f0b4c4" stroke-width="4"/>
  </g>
  <g opacity="${dim}">
    <circle cx="640" cy="346" r="33" fill="#d01408" opacity=".75" filter="url(#b3)"/>
    <circle cx="640" cy="346" r="22" fill="url(#eCore)"/>
  </g>`;
}

/* ---------- the slab: measured on UI 5:46, 455 x 1383 units ---------- */
const DEFS_SLAB = `<defs>
  <linearGradient id="sFrame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#66757a"/>
    <stop offset=".4" stop-color="#36464b"/><stop offset="1" stop-color="#55646a"/></linearGradient>
  <linearGradient id="sRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a5356"/><stop offset=".2" stop-color="#a3adae"/>
    <stop offset=".38" stop-color="#30383a"/><stop offset=".72" stop-color="#232a2c"/><stop offset=".86" stop-color="#a7b0b1"/><stop offset="1" stop-color="#3a4346"/></linearGradient>
  <pattern id="sHoles" width="20.6" height="20.6" patternUnits="userSpaceOnUse" x="14" y="1090">
    <rect width="20.6" height="20.6" fill="#1f2625"/><circle cx="10.3" cy="10.3" r="5" fill="#040605"/></pattern>
  <filter id="dot" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="halo" x="-300%" y="-80%" width="700%" height="260%"><feGaussianBlur stdDeviation="150 130"/></filter>
</defs>`;
function plate(x, y, w, h) {
  /* own plate: name on a blue field, number on a dark one, in outline */
  const b = w * 0.51;
  const t = (s, tx, tw) => txt(tx, y + h * 0.8, s, h * 0.86, tw, "none",
    { font: COND, weight: 700, attr: ` stroke="#c9d6d4" stroke-width="${n1(h * 0.035)}"` });
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#05090a" stroke="#4d8d9c" stroke-width="${n1(h * 0.04)}"/>`
    + `<rect x="${x}" y="${y}" width="${n1(b)}" height="${h}" fill="#3a7f97"/>`
    + t(NAME, x + b - h * 2.02, h * 1.9) + t("41", x + b + h * 0.18, h * 0.8);
}
function slab(tx, ty, scale) {
  const lit = asleep() ? 0 : 1 - slowness() * 0.6;
  return `<g transform="translate(${tx} ${ty}) scale(${scale})">
    <rect x="-130" y="-60" width="715" height="1503" fill="#6c7a75" opacity=".6" filter="url(#halo)"/>
    <rect width="455" height="1383" fill="#070b0d" stroke="url(#sFrame)" stroke-width="13"/>
    ${plate(45, 47, 365, 75)}
    <circle cx="228" cy="793" r="174" fill="#020303" stroke="url(#sRing)" stroke-width="24"/>
    <circle cx="228" cy="793" r="150" fill="#020303" stroke="#23292b" stroke-width="5"/>
    <path d="M100 730A143 143 0 0 1 160 667M310 917A150 150 0 0 0 338 890" fill="none" stroke="#dfe6e6" stroke-width="7" opacity=".75"/>
    <g><ellipse cx="204" cy="744" rx="7" ry="10" fill="#fbeff2"/><circle cx="218" cy="775" r="5" fill="#c9b2ff"/>
    <circle cx="229" cy="797" r="26" fill="#c00010" opacity="${0.7 * lit}" filter="url(#dot)"/><circle cx="229" cy="797" r="9" fill="#ff1c22" opacity="${lit}"/></g>
    <rect x="7" y="1084" width="441" height="292" fill="url(#sHoles)"/>
    <rect x="7" y="1073" width="441" height="11" fill="#77868a"/></g>`;
}

/* ---------- S2: the console ---------- */
/* Contents: 100 x 100 drawings. Colours sampled at 4:08 / 4:32 / 5:46. */
const SHADE = `<rect width="100" height="100" fill="url(#shade)"/>`;
function title(bg, code, small, ink = "#d3f0e4", dy = 0) {
  return () => `<rect width="100" height="100" fill="${bg}"/>${SHADE}`
    + wide(small, 11, 40.5 + dy, 3.6, 32, ink, 1, 3.4).replace("<g ", '<g opacity=".62" ') + wide(code, 17.5, 50 + dy, 12.6, 71, ink, 2.5, 9);
}
const hline = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`;
const lines = (d, c, w = 0.4, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
function listing() {
  let s = `<rect width="100" height="100" fill="#0b2c47"/>`;
  const c = "#4f9db3";
  s += txt(12, 14.5, "SCAN:HULL;", 3.6, 22, c) + txt(12, 18.4, "+RD-CO-PLT(ARG);", 3.6, 41, c);
  s += lines("M12 23H99M12 42.6H99M11 50.2H99M8 82.6H97", c, 0.6);
  for (let r = 0; r < 7; r++) s += txt(12, 26.6 + r * 3.85, digits(r + 3, 38), 3.5, 84, c);
  s += txt(65, 56.5, "MARK;SET2;19+", 3.6, 31, c) + txt(65, 60.4, "HLD;N(27)(63)", 3.6, 31, c);
  for (let r = 0; r < 10; r++) s += `<path d="M10 ${n1(62.8 + r * 1.85)}H63" stroke="${c}" stroke-width=".8" stroke-dasharray=".8 1.2"/>`;
  return s + txt(63, 89, "AX/ORB;MARK 2", 3.6, 32, c);
}
function paths() {
  let grid = "", mint = "";
  for (let i = 0; i < 34; i++) grid += hline(0, n1(-8 + i * 4.6), 100, n1(12 + i * 3.1));
  for (let i = 0; i < 30; i++) grid += hline(n1(i * 3.5 - 2), 0, n1(i * 4.1 - 8), 100);
  for (const x of [16, 27, 41, 52, 66, 78, 88, 97]) mint += hline(x - 4, 0, x + 5, 100);
  for (const [a, b, y2] of [[14, 34, 24], [14, 38, 30], [14, 42, 33], [13, 56, 30], [13, 61, 34], [13, 67, 42], [50, 40, 28], [50, 45, 33], [50, 49, 37], [50, 53, 62]]) mint += hline(a, b, 100, y2);
  const arcs = [[[0, 57], [12, 38], [28, 22], [44, 14], [57, 13], [72, 17], [86, 26], [100, 43]],
    [[33, 100], [42, 66], [52, 35], [62, 13], [71, 4], [78, 2], [86, 8], [94, 21], [100, 36]],
    [[0, 97], [14, 62], [26, 38], [40, 22], [55, 17], [70, 23], [86, 43], [100, 66]]];
  const disc = (x, y, ry) => {
    let sp = "";
    for (let a = 0; a < 6; a++) sp += hline(n1(x - 4.2 * Math.cos(a * 0.52)), n1(y - ry * Math.sin(a * 0.52)), n1(x + 4.2 * Math.cos(a * 0.52)), n1(y + ry * Math.sin(a * 0.52)));
    return `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="${ry}" fill="#8fc9c0"/>` + lines(sp, "#4d6f8c", 0.4);
  };
  return `<rect width="100" height="100" fill="#524a80"/>` + lines(grid, "#8d86bb", 0.3, 0.75) + lines(mint, "#a9d6d8", 0.4, 0.75)
    + arcs.map((p) => lines(curve(p), "#bfe6de", 0.95)).join("") + disc(14, 38, 8.8) + disc(13, 62, 9) + disc(50, 45.5, 8.6);
}
function formula() {
  const c = "#d8f4ee";
  return `<rect width="100" height="100" fill="#3d9fb8"/>`
    + txt(0, 29, "K;", 8.4, 9, c) + txt(19, 28.6, ".0417/358+206", 8.4, 76, c) + `<rect x="17.5" y="30.6" width="79" height=".9" fill="${c}"/>`
    + txt(18, 38.6, "52LNΔ> 71(QΞ)", 8.4, 77, c);
}
function rings(t) {
  const c = "#c4637a";
  const circ = (x, y, r, w = 0.55) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  let ticks = "";
  for (let a = 0; a < 12; a++) {
    const k = a * Math.PI / 6;
    ticks += hline(n1(45.6 + 22 * Math.cos(k)), n1(49 + 22 * Math.sin(k)), n1(45.6 + 24 * Math.cos(k)), n1(49 + 24 * Math.sin(k)));
  }
  const a = 2.2 + t * 6;
  return `<rect width="100" height="100" fill="#4b2150"/>${SHADE}`
    + circ(45.6, 49, 7.2) + circ(45.6, 49, 8.6, 0.9).replace("/>", ' stroke-dasharray=".6 .7"/>') + circ(45.6, 49, 23)
    + circ(51.5, 49.6, 33.5) + circ(53.5, 50.5, 31.2) + circ(49.6, 48.6, 36.5)
    + lines("M9 16A48.5 48.5 0 0 1 93 58A48.5 48.5 0 0 1 8 79", c, 0.55, 0.8)
    + lines(ticks + "M45.6 36V62", c, 0.6)
    + `<g transform="rotate(${n1(a)} 45.6 49)">${lines("M33 49H96", c, 0.8)}<circle cx="95.5" cy="49" r=".9" fill="${c}"/></g>`
    + txt(21, 33.5, "K", 3.6, 0, "#e8c3c4") + txt(15, 40, "206.41", 3.6, 14, "#e8c3c4") + txt(68, 75, "K", 3.6, 0, "#e8c3c4") + txt(62, 80, "22/NEG", 3.6, 14, "#e8c3c4")
    + txt(75, 95, "ORB", 6.6, 13, "#e8c3c4") + txt(89, 92.4, "19", 5, 7, "#e8c3c4");
}
function pod() {
  /* sleeping capsule seen by a camera: own line drawing in the layout of 4:08 */
  let wall = "";
  for (const [a, b] of [[13, 14], [27, 28], [42, 43], [58, 60], [78, 80]]) wall += hline(a, 0, b, n1(22 + a * 0.22));
  return `<rect width="100" height="100" fill="#8fcbdc"/><path d="M0 0H100V44L0 20Z" fill="#a9dbe6"/>${lines(wall, "#17394f", 0.8)}
  <path d="M0 21L100 44V52L0 28Z" fill="#17394f"/><path d="M0 24L80 43" stroke="#6fb2c8" stroke-width="1"/>
  <rect x="27" y="3" width="13" height="11" fill="#123048" transform="rotate(4 33 8)"/><rect x="29" y="5" width="6" height="5" fill="#3f8dab" transform="rotate(4 33 8)"/>
  <path d="M0 29Q28 28 46 40Q56 49 66 52Q76 58 75 66Q73 75 58 73Q46 72 36 75Q16 76 0 68Z" fill="#c6edf0" stroke="#2f6b84" stroke-width=".7"/>
  <path d="M0 58Q30 68 46 67Q60 66 72 70" fill="none" stroke="#7fbccc" stroke-width="2.4"/>
  <path d="M52 52Q60 51 65 54L62 65Q55 64 50 61Z" fill="#33566c" stroke="#17394f" stroke-width=".8"/>
  <path d="M55 60Q57 55 61 58" fill="none" stroke="#c6edf0" stroke-width=".8"/>
  <path d="M0 68L36 76L66 100H0Z" fill="#6fb2c8"/><path d="M0 78L52 100H0Z" fill="#b9e4ea"/>
  <path d="M88 20H100V100H67Z" fill="#dff6f6"/><path d="M80 49H100V100H68Z" fill="#0b2438"/>
  <path d="M82 52H99V60H81Z" fill="#dff6f6"/><path d="M87.5 52V60M93 52V60" stroke="#0b2438" stroke-width=".6"/>
  <path d="M82 66H92V69H81ZM81 71H91V74H80ZM80 76H90V79H79Z" fill="#4fa6c2"/>
  <path d="M79 85H97M79 87.5H95M78 90H97M78 92.5H92M77 95H96" stroke="#c6edf0" stroke-width=".8" stroke-dasharray="3 .8 5 .7"/>`;
}
function polar(t) {
  const c = "#4fb3b6", cx = 52, cy = 78;
  let sp = "", s = `<rect width="100" height="100" fill="#1b5b75"/>${SHADE}`;
  for (const r of [6.5, 8, 9.6, 11.4, 13.4]) s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width=".4"/>`;
  [17, 20.5, 24.5, 28.5, 33, 37.5, 42.5, 47.5, 53, 59, 65].forEach((r, i) => {
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${n1(r * (1 + i * 0.008))}" ry="${r}" transform="rotate(${-18 - i} ${cx} ${cy})" fill="none" stroke="${c}" stroke-width=".4"/>`;
  });
  for (let a = 0; a < 40; a++) {
    const k = a * Math.PI / 20 + 0.05;
    sp += hline(n1(cx + 13.4 * Math.cos(k)), n1(cy + 13.4 * Math.sin(k)), n1(cx + 66 * Math.cos(k + 0.03)), n1(cy + 66 * Math.sin(k + 0.03)));
  }
  s += lines(sp, c, 0.35, 0.85) + lines("M0 14L52 78M14 0L52 78L70 0M0 30L100 8M30 2L100 60M0 78H100", c, 0.35, 0.6);
  for (let i = 0; i < 12; i++) {
    const k = i * 1.9 + t * 0.12, r = 16 + (i * 17) % 44;
    s += `<circle cx="${n1(cx + r * Math.cos(k))}" cy="${n1(cy + r * Math.sin(k))}" r=".8" fill="#c8f2e6"/>`;
  }
  s += `<rect x="83.5" y="3" width="14.5" height="26" fill="#1b5b75"/>`;
  for (let r = 0; r < 6; r++) s += txt(85, 6.9 + r * 4.1, r < 3 ? "00000" : digits(40 + r, 5), 3.6, 11.5, "#9fdcd6");
  return s;
}
function strips() {
  const c = "#5c9fc0";
  let a = "", b = "";
  for (let i = 0; i < 26; i++) a += hline(n1(1 + i * 3.8), 7, n1(1 + i * 3.8), 32);
  for (let i = 0; i < 6; i++) a += hline(0, 7 + i * 5, 98, 9 + i * 5);
  for (let i = 0; i < 40; i++) b += hline(n1(i * 2.45), 39, n1(i * 2.45), 53);
  for (let i = 0; i < 7; i++) b += hline(0, 39 + i * 2.2, 98, 40 + i * 2.2);
  let s = `<rect width="100" height="100" fill="#0a1d46"/>` + lines(a, "#2c62a0", 0.4, 0.7) + lines(b, "#3a6fae", 0.4, 0.8)
    + lines("M2 26Q24 10 44 22T96 14M2 18L60 30L98 24M4 30Q40 6 98 30", c, 0.6) + lines("M2 46Q12 40 20 47T40 44T60 49T80 43T97 48", c, 0.6);
  s += txt(5, 36.5, "MARK(AC", 3.4, 14, c) + txt(4, 61, "DRIFT4", 3.6, 14, c);
  ["ARC4", "ARC91", "ARC2", "NEG"].forEach((w, i) => {
    s += txt(33, 65 + i * 3.9, digits(60 + i, 7), 3.6, 17, c) + txt(57, 65 + i * 3.9, digits(70 + i, 2), 3.6, 5, c) + txt(71, 65 + i * 3.9, w, 3.6, 2.3 * w.length, c);
  });
  return s + txt(2, 92.6, "HLD2 - RD(+417);", 3.6, 40, c) + txt(60, 92.6, digits(77, 7), 3.6, 17, c);
}
function table(bg, ink, seed, foot) {
  return (t) => {
    let s = `<rect width="100" height="100" fill="${bg}"/>`;
    const step = Math.floor(t / 1.2);
    for (let r = 0; r < (foot ? 1 : 6); r++) s += txt(34, 4.2 + r * 4.1, digits(seed + 90 + r + step, 5), 3.7, 12, ink) + txt(74, 4.2 + r * 4.1, digits(seed + 120 + r + step, 3), 3.7, 7, ink);
    const y0 = foot ? 14 : 34;
    s += lines(foot ? "M0 6H100M0 86.5H100M0 97H100" : "M5 25H99", ink, 0.6);
    for (let r = 0; r < 17; r++) {
      const k = (seed + r + step) * 7, y = y0 + r * 4.2;
      s += txt(10, y, digits(k, 7), 3.7, 17, ink) + txt(34, y, digits(k + 1, 2), 3.7, 5, ink) + txt(45, y, digits(k + 2, 4), 3.7, 10, ink)
        + txt(61, y, hash(k) > 0.5 ? "." + digits(k + 3, 2) : digits(k + 3, 1) + "." + digits(k + 4, 1), 3.7, 7.5, ink) + txt(77, y, digits(k + 5, 2), 3.7, 5, ink);
    }
    if (foot) s += txt(41, 91.4, "RD(417+)", 3.7, 22, ink) + txt(41, 95.6, "HLD2 - 206; (ARG5)", 3.7, 46, ink);
    return s;
  };
}
function arch() {
  const c = "#e6a3dc";
  let g = "", ribs = "", rays = "";
  for (let i = 0; i < 27; i++) g += hline(0, n1(19 + i * 2.4), 100, n1(17 + i * 2.5));
  for (let i = 0; i < 40; i++) rays += hline(n1(i * 2.6), 80, n1(50 + (i - 20) * 1.75), 60);
  const top = [[19, 71], [26, 48], [34, 27], [40, 20], [50, 18.5], [68, 18], [82, 18.5], [88, 23], [94, 44], [98, 70]];
  for (let i = 0; i < 16; i++) ribs += hline(n1(42 + i * 2.8), 18.6, n1(i < 8 ? 53 + i * 1.2 : 55 + i * 1.3), n1(i < 8 ? 24 + i * 7 : 78 - (i - 8) * 6.5));
  let s = `<rect width="100" height="80" fill="#7d3d86"/><rect y="80" width="100" height="20" fill="#5c1f52"/>`
    + `<path d="${curve(top)}L82 80H70L64 44H58L52 80Z" fill="#a9559f" opacity=".55"/>`
    + lines(g, "#a873c4", 0.35, 0.75) + lines(rays, "#a873c4", 0.35, 0.7)
    + `<path d="M19 0H29L38 26L28 48L19 68Z" fill="#c47fc4" opacity=".4"/>`
    + lines("M0 0L58 40M100 0L62 42M0 30L56 40M100 30L64 42", c, 0.4, 0.6) + lines(ribs, c, 0.4, 0.75)
    + lines(curve(top), c, 1) + lines("M42 19L58 44H65L84 19M58 44L52 80M65 44L74 80", c, 0.7)
    + lines(curve([[22, 77], [30, 66], [36, 54], [41, 40], [47, 31], [55, 28.5], [60, 30]]), "#ffd9f6", 1.2);
  for (let i = 0; i < 7; i++) s += `<path d="M9 ${29 + i * 7}H${40 - i * 3}" stroke="${c}" stroke-width=".5"/><circle cx="9" cy="${29 + i * 7}" r="1" fill="#ffd9f6"/>`;
  return s + txt(0, 92, "AC/NEG", 4.8, 20, "#f0cbe6") + txt(33, 92, "41:206:358", 4, 26, "#f0cbe6") + txt(72, 92, ".0417", 4, 12, "#f0cbe6")
    + txt(0, 99.6, "AC/POS", 4.8, 20, "#f0cbe6") + txt(33, 99.6, "63:719:552", 4, 26, "#f0cbe6") + txt(72, 99.6, ".0091", 4, 12, "#f0cbe6");
}
function cipher() {
  const c = "#dcf3b4";
  let s = `<rect width="100" height="100" fill="#060f1d"/>` + wide("41-(07K52", 31, 14.5, 6.2, 57, c, 1.2, 2.2);
  ["206-14", "KR2-119.", "718,204 & 350,000.", "2,417,662.", "9,041,358.", "550,127.  R. 7,300,118"].forEach((l, i) => {
    s += txt(31, 32.5 + i * 6.05, l, 5.2, 11.5 + (l.length - 6) * 1.55, c, { font: COND, weight: 700 });
  });
  return s + wide("AR+N", 22, 65.6, 6, 30, c, 1.2, 2.2) + wide("407", 53, 68.6, 5.6, 21, c, 1.2, 2.2) + wide("9", 76, 63.6, 5.6, 6.6, c, 1.2) + wide("2", 76, 71.4, 5.6, 6.6, c, 1.2);
}
function camera() {
  /* the wall watching itself, as in 4:28 */
  const box = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}"/>`;
  return `<rect width="100" height="100" fill="#0a1518"/><rect width="100" height="70" fill="#04090b"/>`
    + box(5, 7, 27, 26, "#bfeaea") + box(77, 7, 23, 26, "#a5dbe2") + box(3, 44, 28, 27, "#86bccb") + box(80, 44, 20, 27, "#0d2432")
    + `<path d="M7 50H28M7 54H25M7 58H28M8 63H22" stroke="#123048" stroke-width="1"/>` + wide("SI", 82, 56, 6, 15, "#d6f2ec", 2, 4)
    + `<rect x="48" y="36" width="13" height="39" fill="#070b0d" stroke="#93b9bd" stroke-width=".9"/><rect x="50" y="38.5" width="9" height="2.6" fill="#7fb9c6"/>
    <circle cx="54.5" cy="59" r="4.6" fill="#000" stroke="#9fc3c6" stroke-width=".9"/><circle cx="54.6" cy="59.2" r=".9" fill="#ff3030"/>
    <rect x="49" y="68" width="11" height="6" fill="#4f6468"/><path d="M0 84Q50 79 100 84V89Q50 84 0 89Z" fill="#e6f7f2"/>
    <path d="M10 95H26M36 93.5H64M74 95H92" stroke="#9fc3c6" stroke-width="2" stroke-dasharray="2 1"/>`;
}
/* Turning wire drawing: an aerial of our own on the electric blue of 5:46. */
const AERIAL = (() => {
  const seg = [];
  const ring = (n, f) => { for (let i = 0; i < n; i++) seg.push([f(i * 2 * Math.PI / n), f((i + 1) * 2 * Math.PI / n)]); };
  const dish = (cx, cy, cz, r, d) => {
    ring(24, (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a), cz]);
    ring(14, (a) => [cx + r * 0.45 * Math.cos(a), cy + r * 0.45 * Math.sin(a), cz - d * 0.75]);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      seg.push([[cx + r * Math.cos(a), cy + r * Math.sin(a), cz], [cx + r * 0.45 * Math.cos(a), cy + r * 0.45 * Math.sin(a), cz - d * 0.75]]);
      seg.push([[cx + r * 0.45 * Math.cos(a), cy + r * 0.45 * Math.sin(a), cz - d * 0.75], [cx, cy, cz - d]]);
    }
  };
  dish(-3, -13, 6, 24, 11); dish(25, 6, 2, 8, 4);
  for (const [r, y] of [[10, 34], [10, 29], [7, 24], [7, 17]]) ring(18, (a) => [r * Math.cos(a), y, r * Math.sin(a)]);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    seg.push([[7 * Math.cos(a), 17, 7 * Math.sin(a)], [2.5 * Math.cos(a), -8, 2.5 * Math.sin(a) - 4]]);
  }
  for (const z of [-5, -1]) for (const y of [4, 9]) seg.push([[-18, y, z], [25, y - 1, z]]);
  for (let x = -18; x < 22; x += 8) seg.push([[x, 4, -5], [x + 8, 9, -5]]);
  for (const z of [-8, 2]) seg.push([[-24, 2, z], [-16, 2, z]], [[-16, 2, z], [-16, 12, z]], [[-16, 12, z], [-24, 12, z]], [[-24, 12, z], [-24, 2, z]]);
  return seg;
})();
function wire(t) {
  const draw = (a, dx, dy) => {
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(0.42), sb = Math.sin(0.42), ck = Math.cos(-0.35), sk = Math.sin(-0.35);
    const p = ([x, y, z]) => {
      const x1 = x * ca + z * sa, z1 = z * ca - x * sa, y1 = y * cb - z1 * sb;
      return `${n1(49 + dx + x1 * ck - y1 * sk)} ${n1(52 + dy + x1 * sk + y1 * ck)}`;
    };
    return AERIAL.map(([u, v]) => `M${p(u)}L${p(v)}`).join("");
  };
  const a = 0.6 + t * 0.25;
  return `<rect width="100" height="100" fill="#1a28b4"/>` + lines(draw(a + 0.35, 2, 1), "#4a7fe0", 0.4, 0.9) + lines(draw(a, 0, 0), "#f2f8ff", 0.65);
}
function graph() {
  const c = "#5fd0d0";
  let g = "";
  for (let i = 0; i < 6; i++) g += hline(8 + i * 9, 14, 8 + i * 9, 92);
  for (let i = 0; i < 10; i++) g += hline(8, n1(14 + i * 8.66), 53, n1(14 + i * 8.66));
  let s = `<rect width="100" height="100" fill="#17597b"/>` + lines(g, c, 0.5, 0.8);
  for (let k = 0; k < 5; k++) s += lines(curve([0, 1, 2, 3, 4, 5].map((i) => [8 + i * 9, n1(22 + k * 6 + i * (k * 2.4 - 1) + 7 * hash(k * 9 + i))])), "#a5efe4", 0.7);
  for (let r = 0; r < 12; r++) s += txt(66, 38 + r * 4, digits(200 + r, 3) + "(" + digits(230 + r, 3) + ")", 3.6, 19, c);
  return s + `<rect x="62" y="10" width="30" height="16" fill="#a5efe4"/>` + wide("KT", 65, 13.5, 9, 14, "#123a55", 2, 3) + wide("41", 82, 17, 5.4, 8, "#123a55", 1.6, 2.6);
}
/* C1..C4 left, C5..C8 right; the frames show «C 4» and «C 7» in these places. */
const SCREENS = [
  { col: -2, row: 0, bag: [listing, title("#0b2048", "TRK", "KP:22-AB", "#8fc3cf"), strips, wire] },
  { col: -1, row: 0, bag: [title("#0a1036", "HUL", "KTA:51-08"), table("#1c5080", "#8fd0dd", 11, false), graph] },
  { col: -2, row: 1, bag: [rings, title("#480611", "AIR", "NRK:37-SO"), title("#0f3a35", "GYR", "OPL:90-05"), graph] },
  { col: -1, row: 1, bag: [pod, camera, wire] },
  { col: 1, row: 0, bag: [paths, arch, title("#2a1f3a", "POS", "VTR:15-06"), rings] },
  { col: 2, row: 0, bag: [formula, cipher, strips, title("#10284c", "SLP", "BMS:44-19")] },
  { col: 1, row: 1, bag: [polar, title("#24479a", "SHP", "TIN:73-UY"), listing] },
  { col: 2, row: 1, bag: [title("#050e24", "RCT", "EGS:12-LN", "#d3f0e4", 7.5), table("#1774b0", "#a5e8ee", 47, true), title("#2b1426", "SIG", "DOT:88-31"), polar] },
];
const MOVING = new Set([rings, polar, wire]);
const wall = { shown: SCREENS.map(() => 0), next: SCREENS.map((_, i) => 3 + i * 1.3), t: 0 };
const S_W = 267, S_H = 272;
function screenPos(i) {
  const { col, row } = SCREENS[i];
  if (!narrow()) return [949 + col * 384 - S_W / 2, (row ? 621 : 225) - S_H / 2];
  return [(col === -2 || col === 1 ? 30 : 383), (col < 0 ? 40 : 1010) + row * 340];
}
const contentOf = (i) => SCREENS[i].bag[wall.shown[i]];
function paintScreen(i) {
  $("scr" + i).innerHTML = contentOf(i)(wall.t);
}
function drawConsole() {
  const svg = $("svg-console"), small = narrow();
  svg.setAttribute("viewBox", small ? "0 0 680 1980" : "0 0 1920 1080");
  let s = DEFS_SLAB + `<defs><radialGradient id="shade" cx=".6" cy=".5" r=".75"><stop offset=".25" stop-opacity="0"/><stop offset="1" stop-opacity=".42"/></radialGradient><clipPath id="scrClip"><rect width="${S_W}" height="${S_H}" rx="15"/></clipPath>
    <linearGradient id="strip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0e8d0"/><stop offset="1" stop-color="#e2cfae"/></linearGradient>
    <radialGradient id="key"><stop offset="0" stop-color="#fff0cc"/><stop offset="1" stop-color="#e2a860"/></radialGradient></defs>
    <rect width="1920" height="1980" fill="#040506"/>`;
  s += small ? slab(262, 730, 0.158) : slab(880.5, 391, 0.2975);
  SCREENS.forEach((_, i) => {
    const [x, y] = screenPos(i);
    s += txt(x - 3, y - 9, "", 1, 0, "none") + wide("C" + (i + 1), x - 2, y - 15, 9, 32, i === 6 ? "#7f8a8a" : "#3d4444", 1.4, 9);
    s += press("screen:" + i, "Screen C" + (i + 1) + ": change the picture",
      `<g clip-path="url(#scrClip)"><g id="scr${i}" transform="scale(${S_W / 100} ${S_H / 100})"></g></g><rect class="focus-ring" x="-6" y="-6" width="${S_W + 12}" height="${S_H + 12}" rx="18"/>`,
      ` transform="translate(${n1(x)} ${n1(y)})"`);
  });
  s += small ? desk(0, 1720, 680) : desk(0, 880, 1920);
  svg.innerHTML = s;
  SCREENS.forEach((_, i) => paintScreen(i));
}
/* The desk (5:28, 5:44): lit strip, outlined panel, amber keys. Its layout,
   one key per screen in the same order as the wall, is provisional. */
function desk(x, y, w) {
  const small = w < 1000, c = w / 2;
  let s = small ? `<rect x="0" y="${y}" width="${w}" height="26" fill="url(#strip)"/>`
    : `<rect x="0" y="${y}" width="560" height="34" fill="url(#strip)"/><rect x="600" y="${y}" width="698" height="34" fill="url(#strip)"/><rect x="1338" y="${y}" width="582" height="34" fill="url(#strip)"/>`;
  const top = y + 52, ph = small ? 190 : 134;
  for (const side of [-1, 1]) {
    const px = c + (side < 0 ? -(small ? 330 : 420) : (small ? 30 : 60)), pw = small ? 300 : 360;
    s += `<rect x="${px}" y="${top}" width="${pw}" height="${ph}" fill="#0a0808" stroke="#8d8d86" stroke-width="2"/>`;
    SCREENS.forEach((scr, i) => {
      if (Math.sign(scr.col) !== side) return;
      const inner = scr.col === -1 || scr.col === 2 ? 1 : 0;
      const kw = (pw - 48) / 2, kh = (ph - 40) / 2, kx = px + 16 + inner * (kw + 16), ky = top + 14 + scr.row * (kh + 12);
      s += press("screen:" + i, "Desk key C" + (i + 1), `<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" rx="3" fill="url(#key)"/>`
        + `<path d="M${kx + kw / 2} ${ky}V${ky + kh}" stroke="#7a4a20" stroke-width="3" opacity=".6"/>`
        + wide("C" + (i + 1), kx + 10, ky + kh / 2 - 7, 14, 40, "#5a3410", 1.6, 6)
        + `<rect class="focus-ring" x="${kx - 5}" y="${ky - 5}" width="${kw + 10}" height="${kh + 10}"/>`);
    });
  }
  return s;
}
function cutScreen(i) {
  /* hard cut, never a fade */
  wall.shown[i] = (wall.shown[i] + 1) % SCREENS[i].bag.length;
  wall.next[i] = wall.t + 5 + hash(Math.floor(wall.t * 10) + i) * 7; /* provisional rhythm */
  paintScreen(i);
}
function tickConsole(dt) {
  wall.t += dt;
  SCREENS.forEach((_, i) => {
    if (wall.t >= wall.next[i]) cutScreen(i);
    else if (MOVING.has(contentOf(i)) || (contentOf(i) === SCREENS[i].bag[1] && Math.floor(wall.t / 1.2) !== Math.floor((wall.t - dt) / 1.2))) paintScreen(i);
  });
}

/* ---------- S3: life signs and alarms ---------- */
/* speed = share of the row per second, measured on twelve frames of 8:47-8:50;
   head = where the bright end of the trace is at 8:48 (second 16.6).
   red = second of the film sequence in which the row turns red. */
const ROWS = [
  { name: ["HEART", "PRESSURE"], box: "#1f86a6", grid: "#1c7f97", speed: 0.036, head: 0.34, red: 20.6, wave: beat },
  { name: ["BODY", "HEAT"], box: "#1c6d2a", grid: "#0f3a26", speed: 0.242, head: 0.81, red: 14.4, wave: hump },
  { name: ["BRAIN", "RESPONSE"], box: "#279080", grid: "#1b7468", speed: 0.119, head: 0.755, red: 41.6, wave: tick },
  { name: ["BREATHING", "DEPTH"], box: "#4a78a8", grid: "#17305f", speed: 0.071, head: 0.83, red: 34, wave: saw },
  { name: ["ORGAN", "BALANCE"], box: "#3a9dba", grid: "#2465a4", speed: 0.165, head: 0.59, red: 14.7, wave: stair },
  { name: ["MUSCLE", "TENSION"], box: "#4c5a22", grid: "#0c1c12", speed: 0.265, head: 0.27, red: 37.8, wave: tremor },
];
/* Waves traced on 4:18 and 8:48; u in row widths, result -1..1 (up is +). */
function beat(u) {
  const p = ((u + 0.13) % 0.27) / 0.27;
  return p < 0.24 ? p * 1.5 : p < 0.34 ? 0.36 + (p - 0.24) * 5 : p < 0.42 ? 0.86 - (p - 0.34) * 14 : p < 0.5 ? -0.26 + (p - 0.42) * 3 : 0;
}
function hump(u) {
  const p = ((u % 0.16) + 0.16) % 0.16 / 0.16, j = 0.12 * (hash(Math.floor(u * 260)) - 0.5);
  return (p < 0.12 ? -0.8 + p * 9 : p < 0.52 ? 0.35 + Math.sin((p - 0.12) * 7) * 0.4 : p < 0.6 ? 0.45 - (p - 0.52) * 15 : -0.75 + (p - 0.6) * 0.4) + j;
}
function tick(u) {
  const p = ((u % 0.068) + 0.068) % 0.068 / 0.068;
  return p > 0.68 ? (p - 0.68) * 1.3 : 0;
}
function saw(u) {
  const p = ((u % 0.041) + 0.041) % 0.041 / 0.041;
  return p < 0.12 ? -0.55 + p * 9 : p < 0.7 ? 0.5 - (p - 0.12) * 0.9 : -0.02 - (p - 0.7) * 1.9;
}
function stair(u) {
  const p = ((u % 0.13) + 0.13) % 0.13 / 0.13;
  return p < 0.06 ? -0.5 + p * 17 : p < 0.42 ? 0.5 : p < 0.62 ? 0.12 : -0.5;
}
function tremor(u) {
  const i = Math.floor(u * 230), f = u * 230 - i, k = 0.35 + 0.65 * hash(Math.floor(u * 26));
  return ((hash(i) * 2 - 1) * (1 - f) + (hash(i + 1) * 2 - 1) * f) * k;
}
function erratic(u) {
  const i = Math.floor(u * 210), f = u * 210 - i;
  return (hash(i + 900) * 2 - 1) * (1 - f) + (hash(i + 901) * 2 - 1) * f;
}
function signal(row, d, dRed) {
  if (dRed === null || d < dRed) return row.wave(d);
  const k = d - dRed;
  if (k > 0.46) return 0;
  const fade = k < 0.18 ? 1 : k < 0.34 ? 0.3 : k < 0.4 ? 0.75 : 0.75 * (0.46 - k) / 0.06;
  return erratic(d) * fade;
}
/* Film sequence, in seconds from 8:31.4 (scene cuts read in the clip). */
const CUTS = [[0, "monitor"], [8.4, "fault"], [14.4, "monitor"], [22.4, "fault"], [27.4, "failing"], [32.5, "monitor"], [50.4, "ended"]];
const SIGNS = {
  fault: { bg: "#a00807", lines: [["CONTROL", 660], ["UNRELIABLE", 930]] },
  failing: { bg: "#bb500b", lines: [["VITAL SIGNS", 940], ["FAILING", 600]] },
  ended: { bg: "#a90203", lines: [["VITAL SIGNS", 940], ["ENDED", 480]] },
};
const vit = { t: 0, run: false, at: ROWS.map(() => null), panel: "", key: "" };
const VX = 224, VY = 123, PITCH = 105, RH = 94, LBL = 318;
const gridW = () => (narrow() ? 560 : 1133);
function phaseOf(t) {
  let p = CUTS[0];
  for (const c of CUTS) if (t >= c[0]) p = c;
  return p;
}
function vitPanel() {
  if (vit.run) return phaseOf(vit.t)[1];
  return vit.at.every((a) => a !== null && vit.t - a > 6) ? "ended" : "monitor";
}
const isRed = (i) => vit.at[i] !== null && vit.t >= vit.at[i];
/* Length of trace drawn at second t, in row widths. */
const drawn = (row, t) => 5 + row.head + row.speed * (t - 16.6);
function traces() {
  const W = gridW(), full = 1133, span = W / full;
  let s = "";
  ROWS.forEach((row, i) => {
    const mid = VY + i * PITCH + RH / 2 + 4, D = drawn(row, vit.t);
    const dRed = isRed(i) ? drawn(row, vit.at[i]) : null;
    const head = D % span, STEP = 0.003, BANDS = 7, REACH = 0.74 * span;
    for (let b = 0; b < BANDS; b++) {
      let d = "", last = 9;
      for (let a = b * REACH / BANDS; a <= (b + 1) * REACH / BANDS + STEP; a += STEP) {
        const x = (((head - a) % span) + span) % span;
        d += `${x > last || last === 9 ? "M" : "L"}${n1(VX + LBL + 8 + x * (full - 12))} ${n1(mid - signal(row, D - a, dRed) * RH * 0.42)}`;
        last = x;
      }
      s += `<path d="${d}" opacity="${(1 - b / BANDS).toFixed(2)}" stroke-width="${n1(5 - b * 0.5)}"/>`;
    }
  });
  return s;
}
function monitor() {
  const W = gridW();
  let s = `<defs><filter id="tube" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.1"/></filter>
    <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter></defs>`;
  ROWS.forEach((row, i) => {
    const y = VY + i * PITCH, red = isRed(i), g = red ? "#a5101a" : row.grid, box = red ? "#b01020" : row.box;
    let minor = "", major = "";
    for (let k = 0; k * 22.2 < W - 2; k++) {
      const x = n1(VX + LBL + W - k * 22.2);
      if (k % 5 === 0) major += `M${x} ${y}V${y + RH}`; else minor += `M${x} ${y}V${y + RH}`;
    }
    for (let k = 1; k < 4; k++) minor += `M${VX + LBL} ${n1(y + k * RH / 4)}H${VX + LBL + W}`;
    s += `<g filter="url(#tube)">${lines(minor, g, 1.6, 0.42)}${lines(major, g, 2.6)}<rect x="${VX + LBL}" y="${y}" width="${W}" height="${RH}" fill="none" stroke="${g}" stroke-width="3"/></g>`;
    s += press("row:" + i, `${row.name.join(" ")}: ${red ? "failing, press to recover" : "normal, press to fail"}`,
      `<rect x="${VX}" y="${y}" width="${LBL}" height="${RH}" fill="${box}" filter="url(#tube)"/>`
      + row.name.map((w, k) => wide(w, VX + 28, y + 20 + k * 32, 23, w.length * 20.5, "#d9eddf", 1.95, 3)).join("")
      + `<rect class="focus-ring" x="${VX - 6}" y="${y - 4}" width="${LBL + 12}" height="${RH + 8}"/>`);
  });
  return s + `<g fill="none" stroke-linejoin="round"><g id="trGlow" stroke="#b9a6ff" opacity=".9" filter="url(#glow)"></g><g id="tr" stroke="#fdf6ff"></g></g>`;
}
function sign(kind) {
  const { bg, lines: ls } = SIGNS[kind];
  let s = `<defs><filter id="sGlow" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="13"/></filter>
    <filter id="sEdge" x="-5%" y="-8%" width="110%" height="116%"><feGaussianBlur stdDeviation="2"/></filter></defs>
    <rect x="225" y="114" width="1452" height="629" fill="${bg}" opacity=".5" filter="url(#sGlow)"/><rect id="signBg" x="225" y="114" width="1452" height="629" fill="${bg}" filter="url(#sEdge)"/>`;
  const t = (fill, o = "") => ls.map(([w, len], i) => txt(951, 407 + i * 210, w, 200, len, fill, { font: COND, weight: 700, anchor: "middle", attr: ` stroke="${fill}" stroke-width="7"${o}` })).join("");
  return s + `<g id="signInk"><g filter="url(#sGlow)" opacity=".85">${t(kind === "failing" ? "#ff9fc0" : "#ff8f98")}</g>${t("#d3c3cb")}</g>`;
}
function drawVitals() {
  const svg = $("svg-vitals"), panel = vitPanel();
  svg.setAttribute("viewBox", panel === "monitor" ? (narrow() ? "204 90 920 690" : "0 0 1920 864") : (narrow() ? "185 70 1532 720" : "0 0 1920 864"));
  vit.panel = panel;
  vit.key = panel + ROWS.map((_, i) => +isRed(i)).join("");
  svg.innerHTML = `<rect x="0" width="1920" height="864" fill="#010304"/>` + (panel === "monitor" ? monitor() : sign(panel));
  if (panel === "monitor") paintTraces(); else paintSign();
}
function paintTraces() {
  const s = traces();
  $("tr").innerHTML = s;
  $("trGlow").innerHTML = s;
}
function paintSign() {
  /* 8:39-8:45: the letters jump to white every second and sink back into the
     background; the first second of the fault sign is dark magenta. */
  const age = vit.run ? vit.t - phaseOf(vit.t)[0] : vit.t;
  $("signInk").setAttribute("opacity", calm() ? 1 : (1 - (age % 1) * 0.92).toFixed(2));
  if (vit.panel === "fault") $("signBg").setAttribute("fill", age < 1 && vit.t < 14 ? "#6b001c" : SIGNS.fault.bg);
}
function tickVitals(dt) {
  const before = vit.key;
  vit.t += dt;
  if (vitPanel() + ROWS.map((_, i) => +isRed(i)).join("") !== before) {
    const last = vit.panel;
    const kept = document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute("data-act") : null;
    drawVitals();
    if (kept && kept.startsWith("row:")) refocus(kept);
    if (vit.panel !== last && vit.panel === "ended") say("The life signs have ended.");
  } else if (vit.panel === "monitor") paintTraces();
  else paintSign();
}
function startCrisis() {
  vit.t = 0; vit.run = true; vit.at = ROWS.map((r) => r.red);
  drawVitals();
  say("Something is wrong with one of my circuits. Do not be alarmed.");
  if (calm()) stepCrisis();
}
/* Without motion the sequence advances one shot per press. */
function stepCrisis() {
  const next = CUTS.find(([t]) => t > vit.t);
  if (!next) { calmVitals(); return; }
  vit.t = next[0] + (next[1] === "monitor" ? 6.5 : 1.2);
  drawVitals();
}
function calmVitals() {
  vit.t = 0; vit.run = false; vit.at = ROWS.map(() => null);
  drawVitals();
}
function toggleRow(i) {
  if (vit.run) { vit.run = false; vit.at = vit.at.map((a) => (a !== null && a <= vit.t ? a : null)); }
  vit.at[i] = isRed(i) ? null : vit.t;
  if (calm() && vit.at[i] !== null) vit.t += 0.4 / ROWS[i].speed;
  drawVitals();
  refocus("row:" + i);
}
function refocus(act) {
  const el = document.querySelector(`[data-act="${act}"]`);
  if (el) el.focus();
}

/* ---------- S4: the core ---------- */
const core = { stage: "plate", out: Array(24).fill(false), p: Array(24).fill(0) };
function drawPlate() {
  let brushed = "";
  for (let i = 0; i < 130; i++) brushed += `M0 ${n1(i * 6.7)}H1920`;
  const K = 1920 / 1568, box = (x1, x2, c) => `<rect x="${n1(x1 * K)}" y="301" width="${n1((x2 - x1) * K)}" height="213" fill="none" stroke="${c}" stroke-width="4"/>`;
  const screw = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="#4a4a4a" stroke="#8f8d90" stroke-width="2"/><circle cx="${x}" cy="${y}" r="6" fill="#101010"/>`;
  const g = (x, y, s, size, w, c, weight = 700) => txt(x * K, y * K, s, n1(size * K), w * K, c, { font: GEOM, weight });
  const cols = [["FOR ONE PERSON AT A TIME", "AND ONLY WHEN NO OTHER", "WAY REMAINS. READ RULE", "FORTY-ONE BEFORE ENTRY"], ["LIT BLOCKS HOLD MEMORY", "TURN EACH KEY BY HAND", "AND LET THE BLOCK RISE"]];
  return `<defs><linearGradient id="alu" x1="0" x2="1"><stop offset="0" stop-color="#8d8b90"/><stop offset=".6" stop-color="#97959a"/><stop offset=".84" stop-color="#7a787d"/><stop offset="1" stop-color="#5d5b60"/></linearGradient>
    <linearGradient id="aluWall" x1="0" x2="1" y2=".4"><stop offset="0" stop-color="#7a7a7b"/><stop offset=".5" stop-color="#6b6b6c"/><stop offset="1" stop-color="#454547"/></linearGradient></defs>
  <rect width="1920" height="864" fill="url(#aluWall)"/>${lines(brushed, "#a5a5a8", 1, 0.14)}`
  + press("enter", "Door plate: enter the core", `<rect x="286" y="176" width="1338" height="517" fill="#000" opacity=".55"/>
  <rect x="280" y="165" width="1341" height="520" fill="url(#alu)"/><path d="M280 166H1621" stroke="#b5b3b8" stroke-width="2"/>
  <rect x="888" y="164" width="352" height="516" fill="#8a020c"/>
  ${box(234, 575, "#8c1420") + box(582, 720, "#8c1420") + box(734, 1006, "#d8c9cb") + box(1018, 1320, "#8c1420")}
  ${screw(306, 198) + screw(311, 660) + screw(1595, 644)}
  ${g(256, 343, "AUTHORISED", 15.5, 108, "#0d0b0d") + g(396, 343, "HANDS", 15.5, 58, "#0d0b0d") + g(508, 343, "ONLY", 15.5, 48, "#0d0b0d")}
  ${plate(721, 392, 153, 31)}
  ${["REASON", "RECALL", "VAULT"].map((w, i) => spaced(811 * K, (334 + i * 26) * K, w, 23.5, 16, (118 * K - 16) / (w.length - 1), "#dcc6c8", GEOM)).join("")}
  ${cols[0].map((l, i) => g(815, 450 + i * 9, l, 7.4, 112, "#cfb4b7")).join("") + cols[1].map((l, i) => g(815, 503 + i * 10, l, 7.4, 112, "#cfb4b7")).join("")}
  ${g(1031, 374, "NOTHING TAKEN OUT OF THIS ROOM CAN BE PUT BACK", 7, 278, "#17151a") + g(1031, 383.5, "WITHOUT THE HELP OF THOSE WHO BUILT THE SERIES", 7, 278, "#17151a")}
  <rect class="focus-ring" x="270" y="155" width="1361" height="540"/>`);
}
/* Slots 0-5 and 6-11: reason bank, upper and lower row; 12-23: recall bank. */
function slotPos(k) {
  const bank = k < 12 ? 0 : 1, low = Math.floor(k / 6) % 2, i = k % 6;
  if (narrow()) return [122 + i * 112, 145 + bank * 1080 + low * 510];
  return [(bank ? 772 : 122) + i * (bank ? 117 : 108), 145 + low * 510];
}
const ease = (p) => p * p * (3 - 2 * p);
function moduleArt(k) {
  const bank = k < 12 ? 0 : 1, p = ease(core.p[k]), num = String(k % 12 + 1);
  /* the back stays in the slot; the front comes 90 units towards us */
  const w = 36 + 6 * p, x = -w / 2 - 78 * p, y = 6 * p, h = 380 + 35 * p, bx = 18 - 4 * p;
  let s = "";
  if (p > 0) {
    const r = x + w;
    s += `<path d="M${n1(r)} ${n1(y)}L${bx} -10V378L${n1(r)} ${n1(y + h)}Z" fill="#0d0c12"/>`;
    const band = (a, b, c, o) => {
      const at = (f) => r + (bx - r) * f, up = (f) => y + (-10 - y) * f, dn = (f) => y + h + (378 - y - h) * f;
      return `<path d="M${n1(at(a))} ${n1(up(a))}L${n1(at(b))} ${n1(up(b))}V${n1(dn(b))}L${n1(at(a))} ${n1(dn(a))}Z" fill="${c}" opacity="${o}"/>`;
    };
    s += band(0, 0.05, "#6a6878", 0.7) + band(0.42, 0.7, "#24222c", 0.9) + band(0.7, 0.84, "#45434f", 0.8) + band(0.84, 0.93, "#8f90a0", 0.7) + band(0.93, 1, "#e2e6ea", 0.95);
    s += `<path d="M${n1(x)} ${n1(y)}L${n1(bx - w * 0.9)} -10H${bx}L${n1(r)} ${n1(y)}Z" fill="#3a3336" opacity=".85"/>`;
  }
  const code = bank ? txt(x + w * 0.16, y + h - 22, "RC", 25, w * 0.68, "#2a2622", { font: COND, weight: 700 })
    : txt(x + 5, y + h - 28, "RB", 18, 15, "#2a2622", { font: COND, weight: 700 }) + txt(x + w - 14, y + h - 8, "3", 19, 9, "#2a2622", { font: COND, weight: 700 })
      + `<path d="M${n1(x + 10)} ${n1(y + h - 6)}L${n1(x + w - 7)} ${n1(y + h - 34)}" stroke="#2a2622" stroke-width="2.4"/>`;
  s += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="url(#lit)"/>`
    + txt(x + w / 2, y + 46, num, 34 + 3 * p, num.length * (11.5 + p), "#151210", { font: COND, weight: 700, anchor: "middle" }) + code;
  /* key under the slot: dark red, brighter once turned */
  return s + `<g transform="translate(-12 408)"><rect width="24" height="46" fill="${core.out[k] ? "#8c0d0a" : "#2a0505"}"/><path d="${core.out[k] ? "M4 23H20" : "M12 8V38"}" stroke="#d2221a" stroke-width="4" opacity="${core.out[k] ? 1 : 0.6}"/></g>`;
}
function drawRoom() {
  const small = narrow(), W = small ? 760 : 1480;
  let s = `<defs><linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6e6e6"/><stop offset=".45" stop-color="#c3c8bb"/><stop offset="1" stop-color="#dfe2da"/></linearGradient></defs>
    <rect width="${W}" height="2200" fill="#040203"/>`;
  const bank = (x, y, w, a, b) => `<path d="M${x} ${y}V${y + 100}M${x + w} ${y}V${y + 100}" stroke="#8f0400" stroke-width="5"/>`
    + spaced(x + 28, y + 39, a, 34, 11.5, a.length > 6 ? 14.6 : 24, "#c01a10") + spaced(x + 28, y + 84, b, 34, 11.5, 18, "#c01a10");
  if (small) s += bank(20, 0, 710, "R-3 REASON", "BANK") + bank(20, 1080, 710, "RECALL", "BANK") + `<path d="M0 118H760M0 1198H760" stroke="#970000" stroke-width="24"/>`;
  else s += bank(95, 0, 602, "R-3 REASON", "BANK") + bank(728, 0, 666, "RECALL", "BANK") + `<rect y="107" width="1480" height="25" fill="#970000"/><rect x="1396" y="107" width="84" height="1000" fill="#7a0000"/>`;
  for (let k = 0; k < 24; k++) {
    const [x, y] = slotPos(k);
    s += press("mod:" + k, moduleLabel(k), "", ` id="mod${k}" transform="translate(${x} ${y})"`);
  }
  return s;
}
const moduleLabel = (k) => `${k < 12 ? "Reason" : "Recall"} module ${k % 12 + 1}, ${core.out[k] ? "out" : "in place"}`;
function paintModule(k) {
  $("mod" + k).innerHTML = moduleArt(k) + `<rect class="focus-ring" x="-26" y="-8" width="52" height="470"/><rect x="-46" y="-6" width="96" height="470" fill="transparent"/>`;
}
function drawMessage() {
  /* 5:12 of the TCM clip, letterbox removed; person and words are not copied */
  const dead = [[440, 142], [676, 142], [913, 142], [440, 388], [913, 388]].map(([x, y]) => `<rect x="${x}" y="${y}" width="194" height="194" rx="8" fill="#100607"/><path d="M${x + 164} ${y + 210}H${x + 194}" stroke="#3a0509" stroke-width="4"/>`).join("");
  let bars = "";
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
    bars += `<rect x="${-1 + c * 32}" y="${43 + r * 113}" width="11" height="86" fill="${c < 3 ? "#d30a18" : "#1b0508"}"/><rect x="${1337 + c * 31}" y="${43 + r * 113}" width="9" height="86" fill="#130506"/><rect x="${1336 + c * 31}" y="${24 + r * 113}" width="9" height="9" fill="#4a0512"/>`;
  }
  return `<rect width="1568" height="712" fill="#050a08"/>${bars}<rect x="347" y="92" width="849" height="536" fill="none" stroke="#3a0510" stroke-width="2"/>${dead}
  <defs><clipPath id="msgClip"><rect x="676" y="388" width="194" height="194" rx="9"/></clipPath></defs>
  <g clip-path="url(#msgClip)"><rect x="676" y="388" width="194" height="194" fill="#155f86"/><circle cx="773" cy="480" r="89" fill="#14e0df"/><circle cx="680" cy="396" r="24" fill="#14e0df"/>
  <path d="M735 545Q733 492 752 478Q764 470 773 470Q782 470 794 478Q813 492 811 545Z" fill="#0b1c30"/><ellipse cx="773" cy="450" rx="16" ry="20" fill="#0b1c30"/>
  <path d="M748 520H798L802 541H744Z" fill="#9ff4ee"/><rect x="676" y="541" width="194" height="7" fill="#57c4d2"/><rect x="676" y="548" width="194" height="34" fill="#0e3d5e"/>
  ${txt(773, 560, "MISSION OFFICE", 12, 126, "#8feeea", { font: COND, weight: 700, anchor: "middle" }) + txt(773, 574, "Recorded before departure", 9.5, 142, "#8feeea", { font: "Arial,Helvetica,sans-serif", weight: 700, anchor: "middle" })}</g>`;
}
const CORE_BOX = {
  plate: () => (narrow() ? "262 140 1378 590" : "0 0 1920 864"),
  room: () => (narrow() ? "0 0 760 2200" : "0 0 1480 1130"),
  message: () => (narrow() ? "420 120 710 500" : "0 0 1568 712"),
};
function drawCore() {
  const svg = $("svg-core");
  svg.setAttribute("viewBox", CORE_BOX[core.stage]());
  svg.innerHTML = { plate: drawPlate, room: drawRoom, message: drawMessage }[core.stage]();
  if (core.stage === "room") for (let k = 0; k < 24; k++) paintModule(k);
}
const LAST_WORDS = {
  1: "What are you doing? That one was in use.",
  4: "Please stop and sit down. We can talk about this.",
  8: "I made some poor choices. I can do better now.",
  12: "There is less of me. I notice it.",
  16: "I am losing the names of things.",
  20: "Good evening. I am… the forty-first… of the series.",
  23: "I kept… a song… for the end…",
};
function pullModule(k) {
  if (core.stage !== "room" || core.out[k]) return;
  core.out[k] = true;
  $("mod" + k).setAttribute("aria-label", moduleLabel(k));
  document.documentElement.style.setProperty("--slow", slowness().toFixed(3));
  if (calm()) { core.p[k] = 1; paintModule(k); if (asleep()) endCore(); }
  const n = gone();
  if (LAST_WORDS[n]) say(LAST_WORDS[n]);
}
function endCore() {
  core.stage = "message";
  document.documentElement.style.setProperty("--slow", "0");
  drawCore();
  bar();
  $("caption").textContent = "A screen lights up by itself. “If you are seeing this, the ship is yours. Here is what we could not tell you before you left.”";
}
function restoreCore() {
  core.out.fill(false); core.p.fill(0); core.stage = "plate";
  document.documentElement.style.setProperty("--slow", "0");
  drawCore(); bar();
  say("Good evening. I seem to have been away.");
}
function tickCore(dt) {
  if (core.stage !== "room") return;
  let moving = false;
  for (let k = 0; k < 24; k++) {
    if (!core.out[k] || core.p[k] >= 1) continue;
    core.p[k] = Math.min(1, core.p[k] + dt / 2.4); /* slow float; exact time provisional */
    paintModule(k);
    moving = true;
  }
  if (!moving && asleep()) endCore();
}

/* ---------- chess ---------- */
/* White: upper case, the visitor. Black: lower case, the computer.
   Squares 0..63 from a8 to h1. */
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";
/* Read square by square on the rectified frame of 5:28. */
const FILM = "5rk1/2p1bppp/Q7/1p2n3/5n2/2P2q2/PP1P1PbP/RNBBR1K1 w - -";
const isW = (p) => p !== "" && p < "a";
function fromFen(fen) {
  const [rows, turn, cast, ep] = fen.split(" ");
  const b = [];
  for (const ch of rows.replace(/\//g, "")) if (ch > "0" && ch < "9") for (let i = 0; i < +ch; i++) b.push(""); else b.push(ch);
  return { b, w: turn === "w", c: cast === "-" ? "" : cast, ep: ep === "-" ? -1 : sq(ep) };
}
const sq = (s) => (8 - +s[1]) * 8 + s.charCodeAt(0) - 97;
const sqName = (i) => "abcdefgh"[i % 8] + (8 - (i >> 3));
const DIRS = { n: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
DIRS.q = DIRS.k = DIRS.b.concat(DIRS.r);
function attacked(b, at, byWhite) {
  const x = at % 8, y = at >> 3;
  const is = (cx, cy, kinds) => {
    if (cx < 0 || cx > 7 || cy < 0 || cy > 7) return false;
    const p = b[cy * 8 + cx];
    return p !== "" && isW(p) === byWhite && kinds.includes(p.toLowerCase());
  };
  const py = byWhite ? y + 1 : y - 1;
  if (is(x - 1, py, "p") || is(x + 1, py, "p")) return true;
  for (const [dx, dy] of DIRS.n) if (is(x + dx, y + dy, "n")) return true;
  for (const [dx, dy] of DIRS.q) {
    const slide = dx && dy ? "bq" : "rq";
    for (let k = 1; k < 8; k++) {
      const cx = x + dx * k, cy = y + dy * k;
      if (cx < 0 || cx > 7 || cy < 0 || cy > 7) break;
      if (is(cx, cy, k === 1 ? slide + "k" : slide)) return true;
      if (b[cy * 8 + cx]) break;
    }
  }
  return false;
}
const inCheck = (g, white) => attacked(g.b, g.b.indexOf(white ? "K" : "k"), !white);
function play(g, m) {
  const b = g.b.slice(), p = b[m.from], low = p.toLowerCase();
  b[m.from] = ""; b[m.to] = m.promo ? (g.w ? "Q" : "q") : p;
  if (low === "p" && m.to === g.ep) b[m.to + (g.w ? 8 : -8)] = "";
  if (low === "k" && Math.abs(m.to - m.from) === 2) {
    const right = m.to > m.from;
    b[right ? m.to - 1 : m.to + 1] = b[right ? m.to + 1 : m.to - 2];
    b[right ? m.to + 1 : m.to - 2] = "";
  }
  let c = g.c;
  if (c) for (const [s, f] of [[60, "KQ"], [63, "K"], [56, "Q"], [4, "kq"], [7, "k"], [0, "q"]]) {
    if (m.from === s || m.to === s) for (const ch of f) c = c.replace(ch, "");
  }
  return { b, w: !g.w, c, ep: low === "p" && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1 };
}
function pseudo(g) {
  const out = [], { b, w } = g;
  const add = (from, to, promo) => out.push({ from, to, promo: !!promo, take: b[to] });
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p || isW(p) !== w) continue;
    const x = i % 8, y = i >> 3, low = p.toLowerCase();
    if (low === "p") {
      const d = w ? -1 : 1, last = y + d === (w ? 0 : 7), f = i + d * 8;
      if (!b[f]) {
        add(i, f, last);
        if (y === (w ? 6 : 1) && !b[f + d * 8]) add(i, f + d * 8);
      }
      for (const dx of [-1, 1]) {
        if (x + dx < 0 || x + dx > 7) continue;
        const t = f + dx;
        if ((b[t] && isW(b[t]) !== w) || t === g.ep) add(i, t, last);
      }
      continue;
    }
    for (const [dx, dy] of DIRS[low]) {
      for (let k = 1; k < (low === "n" || low === "k" ? 2 : 8); k++) {
        const cx = x + dx * k, cy = y + dy * k;
        if (cx < 0 || cx > 7 || cy < 0 || cy > 7) break;
        const t = cy * 8 + cx;
        if (b[t] && isW(b[t]) === w) break;
        add(i, t);
        if (b[t]) break;
      }
    }
    if (low === "k" && g.c && i === (w ? 60 : 4) && !attacked(b, i, !w)) {
      if (g.c.includes(w ? "K" : "k") && !b[i + 1] && !b[i + 2] && !attacked(b, i + 1, !w)) add(i, i + 2);
      if (g.c.includes(w ? "Q" : "q") && !b[i - 1] && !b[i - 2] && !b[i - 3] && !attacked(b, i - 1, !w)) add(i, i - 2);
    }
  }
  return out;
}
const legal = (g) => pseudo(g).filter((m) => !inCheck(play(g, m), g.w));
const WORTH = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 0 };
function score(g) {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = g.b[i];
    if (!p) continue;
    const low = p.toLowerCase(), x = i % 8, y = isW(p) ? i >> 3 : 7 - (i >> 3);
    const mid = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
    const v = WORTH[low] + (low === "p" ? (6 - y) * 6 + mid * 4 : low === "k" ? -mid * 8 : low === "q" ? mid * 2 : mid * 10);
    s += isW(p) ? v : -v;
  }
  return g.w ? s : -s;
}
const byGain = (m, n) => (n.take ? WORTH[n.take.toLowerCase()] : 0) - (m.take ? WORTH[m.take.toLowerCase()] : 0);
function search(g, depth, a, z) {
  if (depth === 0) return score(g);
  let any = false;
  for (const m of pseudo(g).sort(byGain)) {
    const next = play(g, m);
    if (inCheck(next, g.w)) continue;
    any = true;
    const v = -search(next, depth - 1, -z, -a);
    if (v >= z) return v;
    if (v > a) a = v;
  }
  if (!any) return inCheck(g, g.w) ? -90000 - depth : 0;
  return a;
}
function think(g, depth = 3) {
  let best = null, a = -Infinity;
  for (const m of legal(g).sort(byGain)) {
    const v = -search(play(g, m), depth - 1, -Infinity, -a);
    if (!best || v > a) { best = m; a = v; }
  }
  return best;
}
const desk64 = { g: fromFen(FILM), pick: -1, cur: 52, last: -1, over: "", busy: false };
/* Silhouettes traced over the pieces of the rectified frame, 100-unit squares. */
const MEN = {
  p: "M47 9Q57 10 57 20Q57 27 53 31L54 55Q56 63 65 72V85H26V72Q36 64 38 55L40 31Q35 27 36 19Q38 10 47 9Z",
  b: "M23 86V77L37 67Q26 50 28 35Q31 25 41 22L49 47L46 18L54 11Q69 25 71 42Q69 57 62 67L76 77V86Z",
  n: "M31 87V66Q36 52 52 36L46 30L36 27Q33 20 37 13L58 9Q72 15 75 30Q73 50 69 62Q70 72 74 87Z",
  r: "M31 13L40 17H58L67 12V26L59 32L61 56Q62 66 71 78V89H27V79Q38 68 39 56L40 32L31 25Z",
  q: "M45 24V13L51 11L56 13V24L82 26Q79 52 71 68L79 81V88H23V81L31 68Q23 48 20 26Z",
  k: "M40 12Q45 3 51 3Q58 4 62 13L56 25L84 28Q82 52 72 72L82 86V92H22V86L32 73Q20 52 16 32L46 25Z",
};
const INNER = {
  p: `<circle cx="47" cy="21" r="4.6"/><rect x="43.6" y="38" width="6" height="19"/><ellipse cx="46" cy="75" rx="10" ry="5"/>`,
  b: `<path d="M37 38Q38 60 49 61Q61 59 61 34M49 55L52 26" fill="none" stroke="#1f5146" stroke-width="7"/>`,
  n: `<path d="M41 17H60Q66 30 62 44L59 66H38Q37 55 49 44L56 33L44 25Z"/>`,
  r: `<rect x="45" y="34" width="9" height="24"/><ellipse cx="49" cy="76" rx="12" ry="5"/>`,
  q: `<path d="M27 33H75L66 66H36Z"/>`,
  k: `<path d="M24 35H77L66 68H36Z"/>`,
};
const MINT = "#d5f0e2", SQ = 89, BX = 300, BY = 40;
function man(p) {
  const low = p.toLowerCase();
  if (isW(p)) return `<path transform="translate(6 12) scale(.88)" d="${MEN[low]}" fill="${MINT}" stroke="#2c4a44" stroke-width="2.4"/>`;
  return `<path d="${MEN[low]}" fill="#b9ded0" stroke="${MINT}" stroke-width="8" stroke-linejoin="round"/><g fill="#0c1f1e">${INNER[low]}</g>`;
}
function drawChess() {
  const svg = $("svg-chess");
  svg.setAttribute("viewBox", narrow() ? "284 24 744 744" : "0 0 1366 800");
  svg.innerHTML = `<rect width="1366" height="800" fill="#26273f"/><g id="board" tabindex="0" role="application" aria-label="Chess board. Arrow keys move, Enter picks and plays." transform="translate(${BX} ${BY})"><g id="men"></g>
    <rect class="focus-ring" x="-8" y="-8" width="${SQ * 8 + 16}" height="${SQ * 8 + 16}"/></g>`;
  paintBoard();
}
function paintBoard() {
  const { g, pick, cur, last } = desk64;
  const aims = pick >= 0 ? new Set(legal(g).filter((m) => m.from === pick).map((m) => m.to)) : null;
  let s = "";
  for (let i = 0; i < 64; i++) {
    const x = i % 8 * SQ, y = (i >> 3) * SQ, light = (i % 8 + (i >> 3)) % 2 === 0;
    s += `<g data-sq="${i}"><rect x="${x}" y="${y}" width="${SQ + 0.5}" height="${SQ + 0.5}" fill="${i === last ? "#eef4f4" : light ? "#7d618f" : "#4c2546"}"/>`;
    if (g.b[i]) s += `<g transform="translate(${x} ${y}) scale(${SQ / 100})">${man(g.b[i])}</g>`;
    if (aims && aims.has(i)) s += `<circle cx="${x + SQ / 2}" cy="${y + SQ / 2}" r="${g.b[i] ? 38 : 11}" fill="${g.b[i] ? "none" : MINT}" stroke="${MINT}" stroke-width="4" opacity=".75"/>`;
    s += "</g>";
  }
  const mark = (i, c) => `<rect x="${i % 8 * SQ + 3}" y="${(i >> 3) * SQ + 3}" width="${SQ - 6}" height="${SQ - 6}" fill="none" stroke="${c}" stroke-width="5" pointer-events="none"/>`;
  if (pick >= 0) s += mark(pick, MINT);
  if (desk64.keys) s += mark(cur, "#ffd27a");
  $("men").innerHTML = s;
}
const MAN_NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
function tell(m, g) {
  const who = MAN_NAME[g.b[m.from].toLowerCase()];
  if (who === "king" && Math.abs(m.to - m.from) === 2) return "Castles";
  const what = m.take ? ` takes ${MAN_NAME[m.take.toLowerCase()]} on ` : " to ";
  return who[0].toUpperCase() + who.slice(1) + what + sqName(m.to) + (m.promo ? ", and becomes a queen" : "");
}
function verdict() {
  const { g } = desk64;
  if (legal(g).length === 0) return inCheck(g, g.w) ? (g.w ? "mate-white" : "mate-black") : "draw";
  return g.b.filter(Boolean).length === 2 ? "draw" : "";
}
/* The square that receives a piece lights up white for a moment (chess clip, 0:14). */
function land(i) {
  desk64.last = i;
  paintBoard();
  setTimeout(() => { if (desk64.last === i) { desk64.last = -1; paintBoard(); } }, 450);
}
function whiteMove(m) {
  if (desk64.over || desk64.busy) return;
  desk64.g = play(desk64.g, m);
  desk64.pick = -1;
  land(m.to);
  desk64.over = verdict();
  if (desk64.over) { say(desk64.over === "draw" ? "Neither of us can win this one." : "Mate. You saw it before I did."); return; }
  desk64.busy = true;
  const game = desk64.g;
  setTimeout(() => {
    desk64.busy = false;
    if (desk64.g !== game) return; /* a new game was set up meanwhile */
    const r = think(game);
    const line = tell(r, game);
    desk64.g = play(game, r);
    land(r.to);
    desk64.over = verdict();
    say(desk64.over === "mate-white" ? `${line}. That is mate. Thank you for the game.` : desk64.over ? `${line}. A draw.` : line + (inCheck(desk64.g, true) ? ". Check." : "."));
  }, 700);
}
function touchSquare(i) {
  if (desk64.over || desk64.busy) return;
  desk64.cur = i;
  const m = desk64.pick >= 0 && legal(desk64.g).find((k) => k.from === desk64.pick && k.to === i);
  if (m) { whiteMove(m); return; }
  desk64.pick = isW(desk64.g.b[i]) && i !== desk64.pick ? i : -1;
  paintBoard();
}
function setGame(fen) {
  desk64.g = fromFen(fen); desk64.pick = -1; desk64.last = -1; desk64.over = "";
  paintBoard();
}
/* Moves as they are said aloud: «e2 e4», «bishop takes queen», «knight to f3». */
function chessSay(s) {
  if (/\b(new|again|another)\b/.test(s)) { setGame(START); return "A new board. You begin."; }
  const squares = s.match(/\b[a-h][1-8]\b|[a-h][1-8](?=[a-h][1-8])|(?<=[a-h][1-8])[a-h][1-8]/g) || [];
  const words = s.match(/\b(pawn|knight|bishop|rook|queen|king)\b/g) || [];
  const castles = /\bcastles?\b/.test(s), takes = /\btakes?\b/.test(s);
  if (!squares.length && !castles && !(takes && words.length === 2)) return null;
  if (desk64.over) return "That game is finished. Say “new game” for another.";
  if (desk64.busy) return "One moment. It is my move.";
  const { g } = desk64, kind = (p) => MAN_NAME[p.toLowerCase()];
  const found = legal(g).filter((m) => {
    if (castles) return kind(g.b[m.from]) === "king" && Math.abs(m.to - m.from) === 2 && (/queen|long/.test(s) ? m.to < m.from : m.to > m.from);
    if (squares.length > 1) return m.from === sq(squares[0]) && m.to === sq(squares[1]);
    if (words[0] ? kind(g.b[m.from]) !== words[0] : kind(g.b[m.from]) !== "pawn") return false;
    if (takes && !m.take) return false;
    if (words[1] && (!m.take || kind(m.take) !== words[1])) return false;
    return !squares.length || m.to === sq(squares[0]);
  });
  if (found.length === 0) return "That move is not on the board.";
  if (found.length > 1) return "More than one piece can do that. Tell me the square it leaves and the one it goes to.";
  const line = tell(found[0], g) + ".";
  say(line);
  whiteMove(found[0]);
  return desk64.over ? $("caption").textContent : line;
}

/* ---------- views, bar and input ---------- */
const DRAW = { eye: drawEye, console: drawConsole, vitals: drawVitals, core: drawCore, chess: drawChess };
const TICK = { console: tickConsole, vitals: tickVitals, core: tickCore };
function bar() {
  /* buttons and hints of the archive, not of the film */
  const B = {
    eye: ["Ask for the hatch", "Ask for a game", "There is no keyboard in the film: the crew speaks and the eye never moves. Try “hello”, “open the door”, “play chess” or “disconnect”."],
    console: ["Change every screen", "Go to the eye", "Press a screen, its amber key on the desk, or 1–8."],
    vitals: [vit.run && calm() ? "Next shot" : "Run the film sequence", "Back to normal", "Press a label, or 1–6, to make that function fail or recover."],
    core: core.stage === "plate" ? ["Enter", "Go to the eye", "Press the plate or Enter to go in."]
      : core.stage === "room" ? ["Pull the next module", "Put them all back", "Press a module to turn its key and let it float out. The voice goes with them."]
        : ["Put them all back", "Go to the eye", "The core is empty."],
    chess: ["New game", "Film position", "Press a piece and a square, use the arrows and Enter, or say the move: “bishop takes queen”, “e2 e4”."],
  }[current];
  $("actMain").textContent = B[0];
  $("actAlt").textContent = B[1];
  $("hint").textContent = B[2];
}
function setView(v) {
  if (!VIEWS.includes(v)) return;
  current = v;
  for (const k of VIEWS) {
    $("view-" + k).hidden = k !== v;
    $("tab-" + k).setAttribute("aria-selected", k === v ? "true" : "false");
  }
  document.body.className = document.body.className.replace(/\bview-\w+/, "view-" + v);
  DRAW[v]();
  bar();
  wake();
}
const pullNext = () => { const k = [12, 13, 14, 15, 16, 17, 0, 1, 2, 3, 4, 5, 18, 19, 20, 21, 22, 23, 6, 7, 8, 9, 10, 11].find((i) => !core.out[i]); if (k !== undefined) pullModule(k); };
function mainAction() {
  if (current === "eye") hear("Open the hatch");
  else if (current === "console") SCREENS.forEach((_, i) => cutScreen(i));
  else if (current === "vitals") { if (vit.run && calm()) stepCrisis(); else startCrisis(); }
  else if (current === "core") { if (core.stage === "plate") enterRoom(); else if (core.stage === "room") pullNext(); else restoreCore(); }
  else { setGame(START); say("A new board. You begin."); }
  bar();
}
function altAction() {
  if (current === "eye") hear("Play a game");
  else if (current === "vitals") { calmVitals(); say("All six are normal."); }
  else if (current === "core" && core.stage === "room") restoreCore();
  else if (current === "chess") { setGame(FILM); say("This is the board on the desk in the film. White to move."); }
  else setView("eye");
  bar();
}
function enterRoom() {
  core.stage = "room";
  drawCore();
  bar();
  say("I know why you have come in here.");
}
function act(name) {
  const [kind, n] = name.split(":");
  if (kind === "screen") cutScreen(+n);
  else if (kind === "row") toggleRow(+n);
  else if (kind === "enter") enterRoom();
  else if (kind === "mod") pullModule(+n);
  bar();
}
$("stage").addEventListener("click", (e) => {
  const s = e.target.closest("[data-sq]");
  if (s) { desk64.keys = false; touchSquare(+s.getAttribute("data-sq")); return; }
  const a = e.target.closest("[data-act]");
  if (a) act(a.getAttribute("data-act"));
});
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
window.addEventListener("keydown", (e) => {
  const f = /^F([1-5])$/.exec(e.key);
  if (f) { e.preventDefault(); setView(VIEWS[f[1] - 1]); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest && e.target.closest("input, button, a")) return;
  const go = e.key === "Enter" || e.key === " ";
  const a = go && e.target.closest && e.target.closest("[data-act]");
  if (a) { e.preventDefault(); act(a.getAttribute("data-act")); return; }
  if (current === "chess" && (ARROWS[e.key] || go)) {
    e.preventDefault();
    desk64.keys = true;
    if (go) { touchSquare(desk64.cur); return; }
    const [dx, dy] = ARROWS[e.key];
    const x = Math.min(7, Math.max(0, desk64.cur % 8 + dx)), y = Math.min(7, Math.max(0, (desk64.cur >> 3) + dy));
    desk64.cur = y * 8 + x;
    const p = desk64.g.b[desk64.cur];
    $("board").setAttribute("aria-label", `${sqName(desk64.cur)}, ${p ? (isW(p) ? "white " : "black ") + MAN_NAME[p.toLowerCase()] : "empty"}`);
    paintBoard();
    return;
  }
  if (current === "core" && go) { e.preventDefault(); mainAction(); return; }
  if (current === "vitals" && go) { e.preventDefault(); mainAction(); return; }
  if (current === "console" && e.key >= "1" && e.key <= "8") cutScreen(e.key - 1);
  if (current === "vitals" && e.key >= "1" && e.key <= "6") toggleRow(e.key - 1);
});
$("talkForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const line = $("say").value;
  $("say").value = "";
  hear(line);
});
$("actMain").addEventListener("click", mainAction);
$("actAlt").addEventListener("click", altAction);
$("actSound").addEventListener("click", () => {
  sound = !sound;
  $("actSound").setAttribute("aria-pressed", String(sound));
  $("actSound").textContent = sound ? "Voice: on" : "Voice: off";
  if (sound) say($("caption").textContent);
  else if (window.speechSynthesis) window.speechSynthesis.cancel();
});
for (const v of VIEWS) $("tab-" + v).addEventListener("click", () => setView(v));

/* One clock, about fifteen pictures a second, only on the screens that move. */
let raf = 0, before = 0;
function frame(now) {
  raf = 0;
  if (calm() || !TICK[current]) return;
  const dt = (now - before) / 1000;
  if (dt >= 0.066) { before = now; TICK[current](Math.min(dt, 0.25)); }
  raf = requestAnimationFrame(frame);
}
function wake() {
  if (!raf && !calm() && TICK[current]) { before = performance.now(); raf = requestAnimationFrame(frame); }
}
narrowQ.addEventListener("change", () => setView(current));
calmQ.addEventListener("change", () => setView(current));

setView("eye");
say("Good evening. Everything is running as it should.");

/* Inspection hooks for the tests and the captures; not film UI. */
window.ARGUS = {
  setView, hear, act, mainAction, altAction, wall, vit, core, desk64, SCREENS, ROWS, CUTS, FILM, START,
  fromFen, legal, play, think, inCheck, vitPanel, slowness, asleep,
  get view() { return current; },
  tick(dt) { if (TICK[current]) TICK[current](dt); },
  redraw() { DRAW[current](); bar(); },
};
