"use strict";
/* ARGILA: homage to the behaviour tablet and the control room of Westworld,
   season 1 (2016). Positions, proportions and colours are measured on the
   corrected frames (docs/westworld-delos.md); names, people, traits, texts,
   emblem and land are the tribute's.

   Three screens share one small world: the profile (S1), the handset (S2) and
   the watch room (S3). What is uploaded to a person changes how they answer,
   and is written in the log of the watch room.

   No timing of the series is measured: every duration here is provisional.
   Inspection hooks (not film UI): window.ARGILA.* */

const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const n1 = (v) => Math.round(v * 10) / 10;
/* a rounder line through the traced points */
function smooth(pts, n = 6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, q = (m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); out.push([n1(q(0)), n1(q(1))]); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const smoothLine = (text) => smooth(text.split(" ").map((p) => p.split(",").map(Number)), 4).join(" ");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const rand = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
const NARROW = window.matchMedia("(max-width: 760px)");

const LIMIT = 16;                                   /* over this, two confirmations: invented */
const NAMES = TRAITS.map((t) => t[0]);
const MAIN_AT = MAIN.map((n) => NAMES.indexOf(n));
const RADAR_AT = RADAR.map((n) => NAMES.indexOf(n));

/* ---------- colours, sampled on the frames ---------- */
const C = { cyan: "#56c8d8", box: "#3c9cc0", pale: "#8cc4d4", white: "#e8f0f2", grey: "#8ba3ad", dim: "#5d7680", line: "#5f7c88", green: "#74a850", mint: "#5fd0b0", blue: "#4f9be8", vital: "#58c46c", amber: "#d8a040" };

/* ---------- state ---------- */
const PEOPLE_VALUES = PEOPLE.map((p, i) => {
  if (!p.main) return TRACED.slice();
  const r = rand(77 + i * 31), v = TRACED.map(() => 1 + Math.floor((r() * .6 + r() * .4) * 17));
  p.main.forEach((m, k) => { v[MAIN_AT[k]] = m; });
  return v;
});
const S = {
  view: "profile", sound: false, time: 0,
  who: 0, saved: PEOPLE_VALUES.map((v) => v.slice()), draft: TRACED.slice(), shown: TRACED.slice(),
  sel: NAMES.indexOf("Temper"), radar: false, question: 0, changed: null, over: null, history: [],
  hand: { app: "locate", step: "map", clock: 0, target: 0, hold: false, note: "", follow: false, sector: 0, people: true, path: false, notes: false,
    levels: 32, tilt: .85, light: 1, turn: 0, rise: 1, panX: 0, panY: 0, zoom: 1 },
  room: { hour: 14, turn: 0, close: 0, near: false, lamps: Array(10).fill(false), cam: 0, walk: 0 },
  log: ["07:10  gate open", "07:42  ferry on the water", "08:05  relief lamp changed"],
};
const TARGETS = ["WATCH ROOM", "WORKSHOP", "THE GATE"];
const dirty = new Set(["all"]);
const redraw = (...parts) => parts.forEach((p) => dirty.add(p));

/* ---------- the profile: change, upload, undo ---------- */
const snapshot = () => ({ who: S.who, saved: S.saved.map((v) => v.slice()), draft: S.draft.slice(), changed: S.changed, sel: S.sel });
function remember() { S.history.push(snapshot()); if (S.history.length > 60) S.history.shift(); }
const pending = () => S.draft.reduce((l, v, i) => { if (v !== S.saved[S.who][i]) l.push(i); return l; }, []);

function setValue(i, v, keep = true) {
  v = clamp(Math.round(v), 1, 20);
  if (v === S.draft[i] || S.over) return;
  if (keep) remember();
  S.draft[i] = v;
  tone(220 + v * 28, .05);
  redraw("profile");
}
function upload() {
  const list = pending();
  if (!list.length) return;
  const high = list.filter((i) => S.draft[i] > LIMIT);
  if (high.length && !S.over) { S.over = high; tone(150, .3); redraw("profile"); return; }
  remember();
  S.over = null;
  S.changed = list.includes(S.sel) ? S.sel : list[list.length - 1];
  const before = S.saved[S.who];
  for (const i of list) note(`${PEOPLE[S.who].name}  ${NAMES[i]} ${before[i]} → ${S.draft[i]}`);
  S.saved[S.who] = S.draft.slice();
  tone(520, .12); tone(780, .16, .1);
  redraw("profile");
}
function cancel() {
  if (S.over) { S.over = null; redraw("profile"); return; }
  if (!pending().length) return;
  remember();
  S.draft = S.saved[S.who].slice();
  tone(180, .1);
  redraw("profile");
}
function undo() {
  const h = S.history.pop();
  if (!h) return;
  if (h.saved[h.who].some((v, i) => v !== S.saved[h.who][i])) note(`${PEOPLE[h.who].name}  upload undone`);
  Object.assign(S, { who: h.who, saved: h.saved, draft: h.draft, changed: h.changed, sel: h.sel, over: null });
  tone(330, .08);
  redraw("profile");
}
function pickPerson(i) {
  if (i === S.who && !pending().length) return;
  if (pending().length) S.draft = S.saved[S.who].slice();
  Object.assign(S, { who: i, draft: S.saved[i].slice(), changed: null, over: null, history: [] });
  S.hand.target = i;
  tone(440, .06);
  redraw("profile", "hand", "room");
}
const pick = (i) => { if (i === S.sel || S.over) return; S.sel = i; tone(600, .02); redraw("profile"); };

/* chance that the change shows, and its size: both rules are invented */
const shift = () => Math.round(Math.abs(S.draft[S.sel] - S.saved[S.who][S.sel]) / 20 * 100);
const risk = () => Math.min(99, pending().reduce((sum, i) => sum + Math.abs(S.draft[i] - S.saved[S.who][i]) * 2 + Math.max(0, S.draft[i] - LIMIT) * 12, 0));

function answerFor(who, question, values, changed = null) {
  const p = PEOPLE[who];
  let best = null, top = 2.5;
  for (const [name, side, text] of ANSWERS[question]) {
    const i = NAMES.indexOf(name), away = (values[i] - 10) * side;
    const weight = away * (MAIN.includes(name) ? 1.6 : 1) * (i === changed ? 3 : 1);
    if (weight > top) { top = weight; best = { text, why: i }; }
  }
  let text = (best ? best.text : DEFAULTS[question]).replace("{work}", p.work).replace("{friend}", p.friend);
  if (values[MAIN_AT[0]] <= 3) text = text.split(/(?<=[.?!]) /)[0];
  const by = changed ?? (best ? best.why : null);
  const away = by == null ? 0 : values[by] - 10;
  const gesture = by == null || Math.abs(away) < 2 ? "" : TRAITS[by][away > 0 ? 1 : 2];
  return { text, gesture, why: best ? best.why : null };
}
const answer = () => answerFor(S.who, S.question, S.saved[S.who], S.changed);

/* ---------- small drawing helpers ---------- */
const T = (x, y, s, size, fill = C.white, more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${esc(s)}</text>`;
const R = (x, y, w, h, more) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" ${more}/>`;
const P = (d, more) => `<path d="${d}" ${more}/>`;
const O = (x, y, r, more) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" ${more}/>`;
const polar = (x, y, r, a) => [n1(x + r * Math.sin(a * Math.PI / 180)), n1(y - r * Math.cos(a * Math.PI / 180))];
const arc = (x, y, r, a0, a1) => { const [ax, ay] = polar(x, y, r, a0), [bx, by] = polar(x, y, r, a1); return `M${ax} ${ay}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${bx} ${by}`; };
/* box with the lower right corner cut, as most boxes of the frames */
const cut = (x, y, w, h, c = 8) => `M${x} ${y}h${w}v${h - c}l${-c} ${c}h${c - w}Z`;
const stroke = (col, w = 1.5, more = "") => `fill="none" stroke="${col}" stroke-width="${w}" ${more}`;
const squiggle = (x, y, w, h, seed, step = 3) => { const r = rand(seed); let d = `M${x} ${y}`; for (let i = step; i <= w; i += step) d += `L${n1(x + i)} ${n1(y + (r() - .5) * h)}`; return d; };

/* own emblem: a word in a pill, the crescent is a thumb mark in clay */
const pill = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${P("M8 0h84q14 14 0 28H8q-8 0-8-8V8q0-8 8-8Z", stroke("#9fb8c2", 1.6))}${P("M93 0q17 14 0 28q12-14 0-28Z", `fill="#9fb8c2"`)}<text x="0" y="0" transform="translate(8 20.5) scale(1.2 1)" font-size="17.5" font-weight="800" fill="${C.white}">ARGILA</text></g>`;
function statusIcons(x, y, gap, size, on) {
  const b = (i, d) => `<g transform="translate(${n1(x + gap * i)} ${y})">${R(-size / 2, -size / 2, size, size, `fill="#13303a" stroke="#2d5560"`)}${d}</g>`;
  return b(0, P("M-5 -3L0 -8L5 -3ZM-5 3L0 8L5 3Z", `fill="${on}"`)) + b(1, P("M0 -10Q8 0 0 10Q-8 0 0 -10Z", `fill="${on}"`))
    + b(2, O(0, 0, 3, `fill="${on}"`) + [0, 90, 180, 270].map((a) => P("M-3 -6L0 -10L3 -6Z", `fill="${on}" transform="rotate(${a})"`)).join("")) + b(3, O(0, 0, 7.5, stroke(on, 2.4)));
}

function face(who, x, y, r) {
  const { hair, skin, tone: dark } = PEOPLE[who].look, id = `f${who}${Math.round(r)}`;
  const HAIR = {
    tied: "M-31 -4Q-36 -50 0 -52Q36 -50 31 -4Q27 -28 12 -34Q-10 -36 -24 -22ZM-8 -52Q0 -70 10 -52Z",
    short: "M-30 -8Q-34 -46 0 -48Q34 -46 30 -8L26 -24Q0 -40 -26 -24Z",
    bob: "M-31 16Q-44 -50 0 -52Q44 -50 31 16L25 14Q32 -22 14 -30Q-8 -34 -24 -18Q-28 0 -25 14Z",
    beard: "M-30 -8Q-34 -47 0 -49Q34 -47 30 -8L25 -24Q0 -36 -25 -24ZM-28 8Q-26 50 0 52Q26 50 28 8Q20 24 10 22L-10 22Q-20 24 -28 8Z",
    curls: "M-30 2Q-46 -6 -36 -24Q-40 -44 -20 -46Q-6 -62 10 -50Q34 -50 34 -30Q46 -14 31 2Q30 -20 14 -28Q-10 -32 -26 -18Z",
  };
  return `<g transform="translate(${x} ${y}) scale(${n1(r * 10) / 720})">
    <defs><clipPath id="${id}"><circle r="72"/></clipPath><radialGradient id="${id}g" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="${skin}"/><stop offset=".62" stop-color="${skin}" stop-opacity=".78"/><stop offset="1" stop-color="${skin}" stop-opacity=".12"/></radialGradient></defs>
    <circle r="72" fill="#101c24"/><g clip-path="url(#${id})"><path d="M-50 76Q-44 50 -14 46V26H14V46Q44 50 50 76Z" fill="${skin}" opacity=".36"/>
    <path d="M-29 -10Q-30 -46 0 -46Q30 -46 29 -10Q28 18 16 32Q0 46 -16 32Q-28 18 -29 -10Z" fill="url(#${id}g)"/>
    <path d="${HAIR[hair]}" fill="${dark}"/>
    <path d="M-20 -10Q-13 -15 -6 -10M6 -10Q13 -15 20 -10" ${stroke(dark, 2.4, `opacity=".8"`)}/>
    <path d="M-19 -3Q-13 -8 -7 -3Q-13 0 -19 -3ZM7 -3Q13 -8 19 -3Q13 0 7 -3Z" fill="#14181a"/>
    <path d="M-3 -4L-5 12Q0 16 5 12" ${stroke("#2a2420", 1.6, `opacity=".45"`)}/><path d="M-10 22Q-4 20 0 21Q4 20 10 22Q0 28 -10 22Z" fill="#5a2f2a" opacity=".7"/>
    <path d="M12 -44Q30 -30 29 -8Q27 20 14 34Q24 4 12 -44Z" fill="#0c161c" opacity=".16"/><circle r="72" fill="#1b4152" opacity=".18"/></g></g>`;
}

/* ---------- S1: the wheel ---------- */
const CX = 483, CY = 547, FIRST = 4.74, STEP = 6;     /* measured: two rings of 60 */
const RINGS = [{ dot: 334, bar: 340, name: 343, wide: 10, size: 13.4 }, { dot: 187.5, bar: 197, name: 198, wide: 8, size: 12.6 }];
const ringOf = (i) => (i < 60 ? 0 : 1);
const angleOf = (i) => FIRST + STEP * (i % 60);
const PULL = 36;                                      /* the chosen name slides inwards */

function wheelNames(turn = 0) {
  const saved = S.saved[S.who];
  let out = "";
  for (let i = 0; i < 120; i++) {
    const g = RINGS[ringOf(i)], a = n1(angleOf(i) + turn), sel = i === S.sel, moved = S.draft[i] !== saved[i];
    const pull = sel && i < 60 ? PULL : 0, len = n1(S.shown[i] * 4);
    const ink = sel ? "#ffffff" : BRIGHT[i] === "1" ? (DOTS[i] === "b" ? "#62b8e0" : "#6cc6cc") : "#7f98a2";
    const bar = moved ? (S.draft[i] > LIMIT ? C.amber : "#d6f0a0") : BAR_GREEN[i] === "1" ? C.green : "#5d7170";
    if (i < 60) out += `<path d="M${CX} ${CY - 325}V${CY - 252}" transform="rotate(${a} ${CX} ${CY})" stroke="#4c6570" opacity=".55"/>`;
    out += `<g transform="rotate(${n1(a + 3)} ${CX} ${CY})">${R(CX - g.wide / 2, CY - g.bar - len, g.wide, len, `fill="${bar}"`)}${moved ? R(CX - g.wide / 2, CY - g.bar - saved[i] * 4, g.wide, saved[i] * 4, stroke("#ffffff", 1.2)) : ""}</g>`;
    out += `<g transform="rotate(${a} ${CX} ${CY})">${O(CX, CY - g.dot + pull, sel ? 6 : 4.6, `fill="${DOTS[i] === "b" ? C.blue : C.mint}"`)}<text transform="translate(${CX + 4.6} ${CY - g.name + pull}) rotate(-90)" font-size="${g.size}" fill="${ink}"${sel ? ` font-weight="700"` : ""}>${NAMES[i]}</text></g>`;
  }
  return out;
}
function hub() {
  const a = angleOf(S.sel), rs = risk(), sh = shift();
  const read = (r, label, v, id) => `<path id="${id}" d="M${CX - r} ${CY}A${r} ${r} 0 0 0 ${CX} ${CY + r}" fill="none"/><text class="s" font-size="25" fill="${C.white}" text-anchor="end"><textPath href="#${id}" startOffset="97%">${label}:[ <tspan fill="${C.cyan}">${v}</tspan> ]%</textPath></text>`;
  const small = (x, y, act, d) => `<g data-do="${act}">${O(x, y, 21, `fill="#22323a" opacity=".6"`)}<g transform="translate(${x} ${y})" ${stroke("#a9bfc8", 2.6)}>${d}</g></g>`;
  return O(CX, CY, 100, stroke("#3b4f59", 4, `opacity=".45"`)) + O(CX, CY, 140, stroke("#3b4f59", 11, `opacity=".35"`))
    + (sh ? P(arc(CX, CY, 135, 180, 180 + sh * 3.6), stroke(C.mint, 12, `opacity=".85"`)) : "")        /* each arc runs just inside its reading */
    + (rs ? P(arc(CX, CY, 88, 180, 180 + rs * 3.6), stroke(rs > 40 ? C.amber : "#c97a4a", 4)) : "")
    + P(`M${CX} ${CY + 66}V${CY + 181}`, stroke(C.cyan, 5)) + O(CX, CY, 66, stroke(C.cyan, 3.4))
    + `<g transform="rotate(${n1(a - 90)} ${CX} ${CY})">${R(CX - 18, CY - 19, 195, 39, `rx="8" fill="#1f2e36" stroke="${C.cyan}" stroke-width="3.6"`)}</g>`
    + read(111, "RISK", rs, "arcA") + read(161, "SHIFT", sh, "arcB")
    + small(407, 470, "less", P("M-8 0H8", "")) + small(483, 441, "undo", P("M-7 -4H4A5.5 5.5 0 0 1 4 7H-4M-3 -9L-8 -4L-3 1", "")) + small(559, 468, "more", P("M-8 0H8M0 -8V8", ""));
}
function wheelSvg() {
  const saw = []; for (let a = 0; a < 26; a++) saw.push(P(`M${CX} ${CY - 474}V${CY - 463}`, `stroke="#42565f" transform="rotate(${274 + a * 1.35} ${CX} ${CY})"`));
  return P(`M975 85H${CX}A462 462 0 0 0 460 1009`, stroke("#42565f", 1.6)) + saw.join("")
    + O(CX, CY, 325.5, stroke("#6f8a95", 1.7)) + O(CX, CY, 181, stroke("#7d98a3", 2.2)) + P(arc(CX, CY, 176, 60, 140) + arc(CX, CY, 176, 240, 320), stroke("#8fa9b3", 4, `stroke-dasharray="1.5 2.5" opacity=".7"`))
    + wheelNames() + hub() + (S.radar ? radarSvg() : "");
}

/* ---------- S1: the radar, from its own layer ---------- */
const RX = 583, RY = 590, RFULL = 278;
function radarSvg() {
  const small = NARROW.matches;
  let axes = "", dots = "", names = "";
  const pts = RADAR_AT.map((i, k) => {
    const a = k * 18, v = S.shown[i], tip = polar(RX, RY, RFULL, a), at = polar(RX, RY, v / 20 * RFULL, a);
    axes += P(`M${RX} ${RY}L${tip[0]} ${tip[1]}`, stroke("#6d6a66", 1.4, `opacity=".55"`));
    dots += O(at[0], at[1], i === S.sel ? 8 : 5, `fill="${S.draft[i] !== S.saved[S.who][i] ? "#d6f0a0" : "#dcecf0"}"`);
    const side = a === 0 || a === 180 ? 0 : a < 180 ? 1 : -1, x = tip[0] + side * 16, y = tip[1] + (a === 0 ? -14 : a === 180 ? 24 : 5);
    const label = small ? String(S.draft[i]) : `${NAMES[i]} (${S.draft[i]})`;
    names += (side && !small ? P(`M${tip[0]} ${tip[1]}L${tip[0] + side * 12} ${tip[1]}`, stroke("#6d8791", 1.4)) : "")
      + T(x, y, label, small ? 26 : 15, i === S.sel ? "#ffffff" : C.pale, `text-anchor="${side > 0 ? "start" : side < 0 ? "end" : "middle"}" data-do="pick:${i}"`);
    return at.join(" ");
  });
  return `<g>${P("M140 205H800L858 262V275H935L997 340V935H140Z", `fill="#05090d" fill-opacity=".98" stroke="#4d5f68" stroke-width="2"`)}${P("M140 205H800L840 247H140Z", `fill="#12304a" fill-opacity=".8"`)}${P("M865 275H935L997 340V410Z", `fill="#6b7276"`)}
    ${T(152, 233, "»", 20, C.cyan)}${T(174, 233, "TRAIT WHEEL,", 17, C.cyan, `font-weight="600"`)}${T(306, 233, `GROUP 01: ${PEOPLE[S.who].name.toUpperCase()}, ${PEOPLE[S.who].id}`, 17, C.white, `font-weight="600"`)}
    <g data-do="radar">${P(cut(158, 264, 92, 26), stroke(C.dim))}${T(172, 282, "CLOSE", 14)}</g><g data-do="undo">${P(cut(262, 264, 84, 26), stroke(C.dim))}${T(277, 282, "UNDO", 14)}</g>
    ${axes}<path d="M${pts.join("L")}Z" fill="#2c5464" fill-opacity=".88" stroke="#5b9aae" stroke-width="2"/>${P(RADAR_AT.map((i, k) => { const p = polar(RX, RY, S.shown[i] / 20 * RFULL, k * 18); return `M${RX} ${RY}L${p[0]} ${p[1]}`; }).join(""), stroke("#7fb0c0", 1.2, `opacity=".5"`))}
    ${O(RX, RY, 20, `fill="#2c5464" stroke="#7fb0c0" stroke-width="2"`)}${dots}${names}
    ${T(156, 912, "01", 34, "#b9c4c8", `font-weight="600"`)}${T(204, 918, "TWENTY OF 120", 13, C.dim)}</g>`;
}

/* ---------- S1: portrait and vital signs ---------- */
function vitals() {
  const v = S.shown, at = (n) => v[NAMES.indexOf(n)];
  return { pulse: Math.round(82 + at("Temper") * 3 + at("Dread")), oxygen: Math.round(98 - at("Sighing") / 5), breath: Math.round(14 + at("Temper") + at("Fatigue") / 4) };
}
function headSvg() {
  const p = PEOPLE[S.who], v = vitals(), X = 886, Y = 152;
  const ident = `FIGURE No. ${p.id}`;
  const data = [["TRADE", p.trade.toUpperCase()], ["SECTOR", `[${p.sector}]  TERRABRUNA`], ["LAST ANSWER", QUESTIONS[S.question].short.toUpperCase()], ["CHANGES WAITING", String(pending().length)], ["MADE OF", "CLAY, COPPER, PATIENCE"]];
  const tabs = ["TRAITS", "WORK", "MEMORY", "VOICE", "REST", "LOG"], tx = [1000, 1065, 1120, 1190, 1246, 1300], tw = [61, 51, 66, 52, 50, 46];
  const wave = (x, y, name, seed, col) => T(x, y + 4, name, 9.5, C.grey) + P(squiggle(x + 62, y, 104, 9, seed + Math.round(v.pulse), 2.6), stroke(col, 1.3));
  return P(`M${X} 47H1354Q1358 47 1358 51V226L1340 247H${X}`, stroke("#8fa9b4", 2.4))
    + O(X, Y, 97, `fill="#17232b" stroke="#a9bfc8" stroke-width="2.6"`) + O(X, Y, 72, stroke("#a9bfc8", 2.6)) + face(S.who, X, Y, 70)
    + P(arc(X, Y, 90, 42, 168), stroke("#4f8fc4", 6)) + P(arc(X, Y, 84, 42, 168), stroke("#3a5f7c", 2)) + P(arc(X, Y, 107, 242, 299), stroke("#4f8a58", 2.4))
    + `<path id="arcId" d="${arc(X, Y, 79, 186, 352)}" fill="none"/><text font-size="16.5" font-weight="700" letter-spacing=".6" fill="${C.white}"><textPath href="#arcId">${esc(ident)}</textPath></text>`
    + P("M854 50H922L888 88Z", `fill="#35b04c" stroke="#d6e6e4" stroke-width="3"`)
    + data.map(([a, b], i) => `<text x="986" y="${64 + i * 14.4}" font-size="10.5" fill="${C.pale}">${a}: <tspan fill="${i % 2 ? "#8fd07c" : C.white}">${esc(b)}</tspan></text>`).join("")
    + R(1236, 88, 108, 7, `fill="#24343c"`) + R(1236, 88, n1(5.4 * v.breath / 2), 7, `fill="#9fc455"`) + R(1236, 102, 84, 7, `fill="#24343c"`) + R(1236, 102, n1(84 * (100 - risk()) / 100), 7, `fill="${C.box}"`)
    + tabs.map((t, i) => P(cut(tx[i], 138, tw[i], 17, 5), stroke("#7d98a3", 1.4)) + T(tx[i] + 6, 150.5, t, 10)).join("")
    + P("M984 165H1356M984 206H1356", stroke("#4b616b", 1.2)) + T(986, 178, "SLEEP:", 9.5, C.grey) + T(1024, 178, "NONE", 9.5, "#8fd07c")
    + wave(986, 189, "HUM", 3, "#5b86c4") + wave(986, 200, "TIDE", 8, "#4a78b8") + wave(1172, 189, "SPARK", 5, "#5f9a6a") + wave(1172, 200, "DRIFT", 12, "#5f9a6a")
    + T(966, 227, "PLS:", 16, C.vital, `font-weight="600"`) + T(1006, 238, String(v.pulse).padStart(3, "0"), 35, C.vital, `font-weight="600"`)
    + T(1078, 227, "OXY:", 16, C.cyan, `font-weight="600"`) + T(1120, 238, String(v.oxygen), 35, C.cyan, `font-weight="600"`)
    + T(1188, 227, "BRT:", 16, C.white, `font-weight="600"`) + T(1188, 239, "12 – 30", 9, C.grey) + T(1230, 238, String(v.breath).padStart(3, "0"), 35, C.white, `font-weight="600"`)
    + [0, 1, 2, 3, 4].map((i) => O(1314 + i * 9, 220, 3.4, i < v.breath / 8 ? `fill="${C.white}"` : stroke(C.grey, 1.2))).join("") + [0, 1, 2, 3, 4].map((i) => O(1314 + i * 9, 233, 3.4, i < 2 ? `fill="${C.vital}"` : stroke(C.grey, 1.2))).join("");
}

/* ---------- S1: five columns ---------- */
const COLS = [{ x: 1069, w: 22, h: 22, y1: 987, step: 32.8, line: 1110, num: 1118, label: 1059 },
  { x: 1184, w: 22, h: 14, y1: 651, step: 20.05, line: 1222, num: 1243, label: 1174 }, { x: 1296, w: 22, h: 14, y1: 651, step: 20.05, line: 1335, num: 1356, label: 1286 },
  { x: 1184, w: 22, h: 11, y1: 992, step: 15.95, line: 1222, num: 1243, label: 1174 }, { x: 1296, w: 22, h: 11, y1: 992, step: 15.95, line: 1335, num: 1356, label: 1286 }];
function barsSvg() {
  return COLS.map((c, k) => {
    const i = MAIN_AT[k], v = Math.round(S.shown[i]), saved = S.saved[S.who][i], top = c.y1 - 19 * c.step, sel = i === S.sel;
    let out = "";
    for (let n = 1; n <= 20; n++) {
      const y = c.y1 - (n - 1) * c.step - c.h / 2, on = n <= v;
      const lit = n > LIMIT ? C.amber : k === 4 && n > 12 ? "#4fa796" : n < 4 ? "#3383ad" : "#45a6cc";
      out += on ? R(c.x, y, c.w, c.h, `fill="${lit}"`) : R(c.x + 1, y + 1, c.w - 2, c.h - 2, stroke("#4b616b", 1.5));
      if (n === saved && saved !== S.draft[i]) out += R(c.x - 4, y - 3, c.w + 8, c.h + 6, stroke("#ffffff", 1.6));
      if (k === 0) out += T(c.num, y + 17, n, 17.5, "#a4bac3") + P(`M${c.line - 8} ${y + 11}h3`, stroke("#7d98a3", 1.4));
      else if (n % 2 === 0) out += `<text transform="translate(${c.num} ${y + c.h / 2 + 7}) rotate(-90)" font-size="14" fill="#93aab4">${n}</text>`;
    }
    return out + P(`M${c.line} ${top}V${c.y1}`, stroke("#7d98a3", 1.8)) + O(c.line, top, 5, `fill="${C.box}"`) + O(c.line, c.y1, 5, `fill="${C.box}"`)
      + `<text class="s" transform="translate(${c.label} ${c.y1 + 12}) rotate(-90)" font-size="${k ? 20 : 22}" fill="${sel ? "#ffffff" : "#b4c8d0"}">${MAIN[k].toUpperCase()}</text>`;
  }).join("");
}

/* ---------- S1: nodes. The lower ones name the trait that answered. ---------- */
function nodesSvg() {
  const a = answer(), by = a.why == null ? "HABIT" : NAMES[a.why].toUpperCase(), v = S.shown;
  const node = (x, y, w, h, name, end, kind) => P(`M${x} ${y}h${w}v${h - 8}l-8 8h${8 - w}Z`, `fill="#17232bcc" stroke="#6d8791" stroke-width="1.8"`) + `<ellipse cx="${x + 10}" cy="${y + 11}" rx="6" ry="4" fill="#2f9a94"/>` + T(x + 21, y + 15, name, 10.5, C.white)
    + (end ? T(x + w - 18, y + 15, end, 9.5, C.white, `text-anchor="end"`) + `<ellipse cx="${x + w - 10}" cy="${y + 11}" rx="6" ry="4" fill="${kind || "#b8a04a"}"/>` : "") + O(x + 10, y + 25, 4, stroke("#6d8791", 1.4)) + R(x + 20, y + 20, 15, 10, `fill="#cfe6ee"`) + T(x + 38, y + 29, "in use", 9, "#5fb0b0");
  const loop = (y) => P(`M957 ${y}h-8q-10 0 -10 10v26q0 10 10 10h8`, stroke("#7d98a3", 2)) + R(934, y + 14, 9, 18, `rx="3" fill="#7d98a3"`);
  const wire = (d, col) => P(d, stroke(col, 2.2));
  const bars = [6, 64, 73, 88].map((i, k) => P(`M948 ${668 + k * 27}h106v12l-5 5h-101Z`, `fill="#17232b" stroke="#6d8791" stroke-width="1.6"`) + R(951, 671 + k * 27, n1(v[i] / 20 * 100), 11, `fill="#2f62a8"`) + P(squiggle(951, 676 + k * 27, 98, 5, i, 4), stroke("#9fc0d8", 1))).join("");
  const sparks = [0, 1, 2, 3, 4, 5].map((k) => { const x = 942 + (k % 3) * 35, y = 836 + (k > 2 ? 25 : 0); return P(cut(x, y, 29, 17, 5), stroke("#5f8a68", 1.4)) + P(`${squiggle(x + 2, y + 9, 24, 9, 40 + k + Math.round(v[k * 9]), 3)}V${y + 15}H${x + 2}Z`, `fill="#55a83c"`); }).join("");
  return node(958, 298, 222, 36, "Hearing, first sieve", "words") + node(958, 343, 102, 36, "Names", "who") + node(958, 388, 102, 36, "Tone", "how") + node(958, 433, 102, 36, "Places", "at") + node(958, 478, 102, 36, "Yesterday", "", "") + node(958, 523, 78, 36, "Habit", "") + loop(316) + loop(406) + loop(496)
    + P("M940 587h120v182l-8 8h-112Z", `fill="#17232bcc" stroke="#6d8791" stroke-width="1.8"`) + R(941, 588, 118, 18, `fill="#2a3a43"`) + T(950, 602, `Root: ${PEOPLE[S.who].name}`, 13, C.white, `font-weight="600"`)
    + ["Wants", "Says", "Hides"].map((t, k) => O(949, 618 + k * 14, 3.6, k ? `fill="#2f9a94"` : stroke(C.white, 1.3)) + T(960, 622 + k * 14, t, 10, C.white) + `<ellipse cx="1050" cy="${618 + k * 14}" rx="5" ry="3.6" fill="${k === 1 ? "#2f9a94" : "#b8a04a"}"/>`).join("") + bars + sparks
    + P("M920 892h120v50l-8 8h-112Z", `fill="#17232bcc" stroke="#6d8791" stroke-width="1.8"`) + T(946, 907, "if", 12, C.white, `font-style="italic"`) + `<ellipse cx="930" cy="925" rx="6.5" ry="4.5" fill="#b8a04a"/>` + T(940, 929, "Trait far out", 9.5, C.white) + T(1026, 916, "Yes", 9.5, C.white, `text-anchor="end"`) + T(1026, 940, "No", 9.5, C.white, `text-anchor="end"`)
    + wire("M847 951C890 951 880 926 920 926", "#8a8250") + wire("M847 966C895 966 890 938 920 938", "#3f8a84") + wire("M905 1030C980 1020 890 960 893 930Q895 915 920 915", "#8fa9b4") + wire("M634 1022C672 1012 676 962 747 954", "#8fa9b4") + wire("M634 1030C672 1018 700 1014 747 1012", "#8fa9b4")
    + P("M486 1000h148v80l-8 8h-140Z", `fill="#17232bcc" stroke="#6d8791" stroke-width="1.8"`) + T(496, 1020, "SETS", 13, C.white, `font-weight="600"`) + T(496, 1044, NAMES[S.sel], 13.5, "#9fd8e0", `font-weight="600"`) + R(496, 1054, 128, 9, `fill="#24343c"`) + R(496, 1054, n1(6.4 * v[S.sel]), 9, `fill="${C.green}"`) + T(496, 1078, `${S.saved[S.who][S.sel]} uploaded, ${S.draft[S.sel]} here`, 9.5, C.pale)
    + node(747, 938, 100, 42, "Question", "") + T(767, 978, QUESTIONS[S.question].short, 7.5, C.pale)
    + P("M747 990h160v88l-8 8h-152Z", `fill="#17232bcc" stroke="#6d8791" stroke-width="1.8"`) + R(762, 996, 76, 18, `fill="none" stroke="#9fb8c2" stroke-width="1.4"`) + T(768, 1010, "ANSWERS", 13, C.white, `font-weight="600"`)
    + T(757, 1034, "by", 10.5, C.pale) + T(776, 1034, by, 12, a.why == null ? C.white : "#f0d890", `font-weight="600"`) + T(757, 1052, "last change", 10.5, C.pale) + T(757, 1067, S.changed == null ? "none" : NAMES[S.changed].toUpperCase(), 12, C.white, `font-weight="600"`);
}

/* ---------- S1: frame of the tablet ---------- */
const GLYPH = {
  wheel: O(0, 0, 13, stroke(C.cyan, 2.4)) + O(0, 0, 5, stroke(C.cyan, 2)) + P("M0 0L12 -6", stroke(C.cyan, 2.4)),
  radar: P("M0 -14L13 -4L7 12L-9 11L-13 -3Z", stroke(C.cyan, 2.2)) + P("M0 -7L6 -1L3 7L-5 4L-9 -2Z", `fill="${C.box}"`),
  find: O(0, 0, 9, stroke(C.cyan, 2.4)) + O(0, 0, 3, `fill="${C.cyan}"`) + P("M0 -16V-10M0 16V10M-16 0H-10M16 0H10", stroke(C.cyan, 2.4)),
};
const mark = (kind, k = 1) => { /* own pictograms for the five questions */
  const L = (d) => P(d, stroke("#7fd4ea", 2.6)), F = (d) => P(d, `fill="${C.box}"`);
  return `<g transform="scale(${k})">` + [L("M-15 9V-3M-8 9V-9M0 9V-5M8 9V-13M15 9V-1"), L("M-13 0C-13 -8 -3 -8 0 0S13 8 13 0S3 -8 0 0S-13 8 -13 0"), F("M-14 -10H14V6H2L-6 13V6H-14Z") + P("M-8 -2H8", stroke("#0f1a20", 2.4)), L("M-17 10L-6 -7L1 3L7 -5L17 10Z"), F("M0 -14L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z")][kind] + "</g>";
};
function baseSvg() {
  const frame = (x, y, w, h, act, on, inside) => `<g data-do="${act}">${P(`M${x} ${y}h${w - 12}l12 12v${h - 12}h${-w}Z`, `fill="${on ? "#1c4a5c" : "#1a2830"}" stroke="${on ? "#a8d8e6" : "#8fa9b4"}" stroke-width="2.6"`)}<g transform="translate(${x + w / 2} ${y + h / 2})">${inside}</g></g>`;
  const meter = (x, y, a, b, bx, w, part) => T(x, y, a, 9.6, "#9fb4bd") + T(x, y + 11.5, b, 9.6, "#9fb4bd") + P(cut(bx, y - 9, w, 18, 6), stroke("#8fa9b4", 1.4)) + R(bx + 2, y - 7, n1((w - 8) * part), 14, `fill="#4f9e42"`);
  const wait = pending().length, button = (x, w, name, act, on) => `<g data-do="${act}">${P(`M${x} 50h${w - 14}q12 2 14 14v8q-1 4 -4 4h${10 - w}Z`, `fill="${on ? "#24505c" : "#1f2d35"}" stroke="${on ? C.cyan : "#3d525c"}" stroke-width="1.6"`)}${T(x + 6, 70, name, 16.5, on ? "#ffffff" : "#c4d2d8", `font-weight="600"`)}</g>`;
  const bodies = [0, 1, 2, 3, 4].map((i) => `<g data-do="who:${i}" transform="translate(${118 + i * 13.5} 139)">${O(0, -5, 2.6, `fill="${i === S.who ? "#c8f0a0" : "#6f9a62"}"`)}${P("M-4 9L-2 -1H2L4 9Z", `fill="${i === S.who ? "#c8f0a0" : "#6f9a62"}"`)}</g>`).join("");
  return pill(22, 10, 1.02) + statusIcons(160, 24, 34.5, 28, C.box) + T(308, 28, "«", 15, C.dim) + O(334, 23, 3.4, `fill="${C.dim}"`) + P("M352 27L358 19L364 27Z", `fill="${C.dim}"`) + O(390, 17, 2.4, `fill="${C.pale}"`)
    + [0, 1, 2, 3, 4].map((i) => O(406 + i * 11, 24, 4.4, i < 3 ? `fill="${C.pale}"` : stroke("#a9bfc8", 1.8))).join("")
    + P("M480 14L472 24L480 34M522 14L530 24L522 34", stroke("#5f7681", 2.4)) + O(501, 24, 2.4, `fill="#8fa9b4"`)
    + `<text x="538" y="32" font-size="25" font-weight="400" fill="#9db2bb"><tspan fill="#4f9fd4" font-weight="500">Terrabruna</tspan>/${esc(PEOPLE[S.who].work.replace(" ", "-"))}/${esc(PEOPLE[S.who].name)}</text>`
    + T(936, 30, "TRAIT WHEEL", 20, C.white, `font-weight="600"`) + [0, 1, 2, 3, 4, 5, 6].map((i) => R(1206 + i * 22, 15, 15, 15, stroke("#4f6b77", 1.6))).join("")
    + button(104, 100, "UPLOAD", "upload", wait) + button(212, 100, "CANCEL", "cancel", wait)
    + meter(110, 92, "WAITING", `${wait} OF 120`, 201, 84, Math.min(1, wait / 10)) + meter(110, 113, "RISK", `${risk()} PER CENT`, 215, 84, risk() / 100) + bodies
    + meter(336, 60, "LAST UPLOAD", S.changed == null ? "NONE YET" : NAMES[S.changed].toUpperCase(), 440, 82, S.changed == null ? .1 : 1) + meter(560, 60, "LINE TO THE FIGURE", "OPEN", 676, 84, .92)
    + frame(15, 47, 77, 71, "wheel", !S.radar, `<g transform="scale(1.5)">${GLYPH.wheel}</g>`) + frame(15, 130, 73, 57, "radar", S.radar, `<g transform="scale(1.35)">${GLYPH.radar}</g>`) + frame(15, 199, 73, 59, "locate", false, `<g transform="scale(1.25)">${GLYPH.find}</g>`)
    + [15, 105, 195, 285, 375].map((x, i) => frame(x, 1027, 73, 62, `who:${i}`, i === S.who, face(i, 0, 1, 25))).join("")
    + frame(646, 1027, 74, 62, "undo", false, P("M-14 -5H6A9 9 0 0 1 6 13H-6M-6 -13L-15 -5L-6 3", stroke(S.history.length ? "#7fd4ea" : C.dim, 3)))
    + [926, 1016, 1106, 1196, 1286].map((x, i) => frame(x, 1027, 73, 62, `ask:${i}`, i === S.question, mark(i, 1.35))).join("") + T(1010, 1021, "ASK", 11, C.grey) + T(16, 1021, "PERSON", 11, C.grey);
}

const wheelHit = (x, y) => {
  const dx = x - CX, dy = y - CY, r = Math.hypot(dx, dy);
  if (r < 184 || r > 500) return null;
  const a = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, k = Math.floor(((a - FIRST + 1.5 + 360) % 360) / STEP) % 60;
  return { i: (r < 300 ? 60 : 0) + k, r };
};
const barHit = (x, y) => {
  const k = x < 1150 ? 0 : (x < 1265 ? 1 : 2) + (y > 668 ? 2 : 0), c = COLS[k];
  return { i: MAIN_AT[k], v: clamp(Math.round((c.y1 - y) / c.step + 1), 1, 20) };
};

let lastSaid = "";
function drawProfile() {
  const a = answer(), p = PEOPLE[S.who], wait = pending(), v = S.draft[S.sel];
  if (!NARROW.matches) { $("base").innerHTML = baseSvg(); $("nodes").innerHTML = nodesSvg(); }
  else $("loupe").innerHTML = O(CX, CY, 325.5, stroke("#6f8a95", 1.7)) + O(CX, CY, 181, stroke("#7d98a3", 2.2)) + wheelNames(-angleOf(S.sel));
  $("loupe").setAttribute("viewBox", S.sel < 60 ? "353 80 260 220" : "353 190 260 190");
  $("wheel").setAttribute("viewBox", S.radar && NARROW.matches ? "130 195 877 750" : "0 62 966 966");
  $("wheel").innerHTML = wheelSvg(); $("head").innerHTML = headSvg(); $("bars").innerHTML = barsSvg();
  const said = `<b>${esc(p.name)}</b>, asked “${esc(QUESTIONS[S.question].ask)}”: “${esc(a.text)}”${a.gesture ? ` <i>${esc(p.name)} ${esc(a.gesture)}.</i>` : ""} <small>${a.why == null ? "Answered out of habit." : `Answered by ${esc(NAMES[a.why])}, ${S.saved[S.who][a.why]}.`}${wait.length ? ` ${wait.length} change${wait.length > 1 ? "s" : ""} not uploaded.` : ""}</small>`;
  if (said !== lastSaid) $("answer").innerHTML = lastSaid = said;
  $("trait").value = String(S.sel); $("value").value = String(v);
  $("reading").textContent = `${v} of 20`;
  $("upload").disabled = $("cancel").disabled = !wait.length; $("undo").disabled = !S.history.length;
  $("radarBtn").setAttribute("aria-pressed", String(S.radar));
  pressed("questions", S.question); pressed("people", S.who);
  const box = $("confirm"), was = box.hidden;
  box.hidden = !S.over;
  if (S.over) {
    $("confirmTitle").textContent = `OVER ${LIMIT}`;
    $("confirmText").textContent = `${S.over.map((i) => `${NAMES[i]} ${S.draft[i]}`).join(", ")}. ${p.name} may notice. Confirm once more to upload.`;
    if (was) $("confirmNo").focus();
  } else if (!was) $("upload").focus();
}
const pressed = (id, on) => Array.from($(id).children).forEach((b, i) => b.setAttribute("aria-pressed", String(i === on)));

/* ---------- noise and the ground ---------- */
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(ix, iy, s), hash(ix + 1, iy, s), u), lerp(hash(ix, iy + 1, s), hash(ix + 1, iy + 1, s), u), v);
}
const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .28 + noise(x * 4.3, y * 4.3, s + 2) * .17;

/* Sector map. The first outline is traced on the corrected frame, on screen;
   the ground is lifted from it, so the opening view falls on the frame. */
const FLAT = Math.cos(.85), MIDX = 220, MIDY = 520;
const MESA = [[-60, 160], [500, 160], [500, 400], [416, 420], [388, 455], [386, 520], [381, 570], [393, 600], [376, 650], [362, 681], [330, 666], [270, 640], [240, 604], [180, 596], [166, 610], [166, 655], [194, 700], [199, 718], [100, 716], [-60, 722]];
const HUMP = [[356, 737], [372, 716], [392, 703], [500, 706], [500, 815], [398, 792], [370, 762]];
const SECTORS = [23, 8, 14, 31, 19];
const MAPS = {};
function outline(k) {
  if (!k) return [MESA, HUMP];
  const r = rand(500 + k * 17), shape = (cx, cy, rx, ry) => Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 2 * Math.PI, w = .72 + r() * .5; return [cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w]; });
  return [shape(60 + r() * 330, 360, 250, 170), shape(80 + r() * 280, 690, 130, 90)];
}
function inside(p, poly) {
  let d = 1e9, ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, t = clamp(((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    d = Math.min(d, Math.hypot(p[0] - ax - dx * t, p[1] - ay - dy * t));
    if ((ay > p[1]) !== (by > p[1]) && p[0] < dx * (p[1] - ay) / dy + ax) ins = !ins;
  }
  return ins ? d : -d;
}
function mapOf(k) {
  if (MAPS[k]) return MAPS[k];
  const polys = outline(k).map((poly) => poly.map(([x, y]) => [x - MIDX, (y - MIDY) / FLAT]));
  const G = 5, W = 116, H = 206, X0 = -290, Y0 = -560, z = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {                      /* how far uphill of the outline, along folds */
    const x = X0 + i * G, y = Y0 + j * G, d0 = Math.max(...polys.map((q) => inside([x, y], q))), w = clamp(d0 / 45, 0, 1);
    const u = x + (fbm(x / 120, y / 150, 31 + k) - .5) * 90 * w, v = y + (fbm(x / 120 + 9, y / 150, 37 + k) - .5) * 90 * w;
    const d = w ? Math.max(...polys.map((q) => inside([u, v], q))) : d0;
    z[j * W + i] = d + w * ((Math.abs(noise(x / 52 + 3, y / 210, 41 + k) - .5) * 2) * 62 + (fbm(x / 34, y / 60, 47 + k) - .5) * 30 - 16);
  }
  return (MAPS[k] = { G, W, H, X0, Y0, z, lines: {} });
}
const lift = (d) => 46 * (1 - Math.exp(-Math.max(0, d) / 130));
function contours(k, levels) {
  const m = mapOf(k);
  if (m.lines[levels]) return m.lines[levels];
  const out = [[], [], []], gap = 250 / levels;
  for (let j = 0; j < m.H - 1; j++) for (let i = 0; i < m.W - 1; i++) {
    const a = m.z[j * m.W + i], b = m.z[j * m.W + i + 1], c = m.z[(j + 1) * m.W + i + 1], d = m.z[(j + 1) * m.W + i];
    const from = Math.max(0, Math.ceil((Math.min(a, b, c, d) - 1) / gap)), to = Math.min(levels * 2 - 1, Math.floor((Math.max(a, b, c, d) - 1) / gap));
    if (from > to) continue;
    const t = fbm(i / 15, j / 15, 90 + k), bin = j < 42 + 22 * t ? out[2] : t > .5 ? out[1] : out[0];
    for (let l = from; l <= to; l++) {
      const h = 1 + l * gap, p = [], add = (u, v, x0, y0, x1, y1) => { if ((u < h) !== (v < h)) { const q = (h - u) / (v - u); p.push(m.X0 + (i + x0 + (x1 - x0) * q) * m.G, m.Y0 + (j + y0 + (y1 - y0) * q) * m.G); } };
      add(a, b, 0, 0, 1, 0); add(b, c, 1, 0, 1, 1); add(d, c, 0, 1, 1, 1); add(a, d, 0, 0, 0, 1);
      if (p.length >= 4) bin.push(p[0], p[1], p[2], p[3], lift(h));
    }
  }
  return (m.lines[levels] = out);
}
const project = (h, x, y, z) => { const c = Math.cos(h.turn), s = Math.sin(h.turn), X = x * c - y * s, Y = x * s + y * c; return [MIDX + (X + h.panX) * h.zoom, MIDY + ((Y + h.panY) * Math.cos(h.tilt) - (z * h.rise - .5) * Math.sin(h.tilt) * .55) * h.zoom]; };

function satellite(g, x, y, w, h, k) {     /* small picture of a sector from above */
  for (let j = 0; j < h; j += 1.5) for (let i = 0; i < w; i += 1.5) {
    const n = fbm(i / 30 + k * 9, j / 30, 60 + k), wet = clamp((n - .42 + (k % 2 ? .1 : -.02)) * 7, 0, 1), road = Math.abs(fbm(i / 40 + k, j / 40, 7 + k) - .5) < .012;
    const dry = [186, 172, 138], green = [92, 124, 98], f = .84 + noise(i / 4, j / 4, k) * .26;
    const c = road ? [228, 222, 200] : dry.map((v, q) => lerp(v, green[q], wet) * f);
    g.fillStyle = `rgb(${c.map(Math.round).join()})`; g.fillRect(x + i, y + j, 1.7, 1.7);
  }
}
const PICTURES = [];
function drawGround() {
  const cv = $("ground"), g = fit(cv, 440, 1085), h = S.hand;
  g.fillStyle = "#1c2222"; g.fillRect(0, 0, 440, 1085);
  if (h.app !== "ground") return;
  g.fillStyle = "#2a2726"; g.fillRect(0, 0, 440, 1085);
  SECTORS.forEach((_, i) => { if (!PICTURES[i]) { const c = PICTURES[i] = document.createElement("canvas"); c.width = 114; c.height = 156; const q = c.getContext("2d"); q.setTransform(2, 0, 0, 2, 0, 0); satellite(q, 0, 0, 57, 78, i); } g.drawImage(PICTURES[i], [57, 122, 187, 252, 317][i], 103, 57, 78); });
  g.save(); g.beginPath(); g.rect(21, 201, 398, 690); g.clip();
  const lines = contours(h.sector, h.levels);
  ["#c9a088", "#b06a5e", "#8d8078"].forEach((col, b) => {
    g.beginPath(); g.strokeStyle = col; g.lineWidth = 1.15; g.globalAlpha = clamp(h.light * [.85, .8, .5][b], .1, 1);
    const l = lines[b];
    for (let i = 0; i < l.length; i += 5) { const p = project(h, l[i], l[i + 1], l[i + 4]), q = project(h, l[i + 2], l[i + 3], l[i + 4]); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); }
    g.stroke();
  });
  if (h.path) { g.globalAlpha = 1; g.strokeStyle = "#74bca8"; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = -210 + i * 10, y = 60 + 90 * Math.sin(i / 7 + h.sector), p = project(h, x, y, 20); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
  g.restore(); g.globalAlpha = 1;
}
function fit(cv, w, h, scale) {          /* canvas in the units of the frame, at device pixels */
  const r = cv.getBoundingClientRect(), k = scale || Math.max(.1, r.width / w) * Math.min(2.5, window.devicePixelRatio || 1);
  const W = Math.round(w * k), H = Math.round(h * k);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); return g;
}

/* ---------- S2: the handset ---------- */
const MENU = ["Call", "Write", "Follow", "Note it", "Profile"];
const PHONE = "M-17 9Q-17 15 -11 14Q12 8 16 -13Q16 -18 10 -17L6 -15L7 -6Q2 2 -5 5L-13 2Z";
const CURVES = CONTOURS.map(smoothLine), RIVER_CURVE = smoothLine(RIVER), STREAM_CURVE = smoothLine(STREAM);
const mmss = (t) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const CALL = { ring: 2.2, weak: 2, clear: 7 };       /* seconds, provisional */
const callText = () => { const p = PEOPLE[S.hand.target]; return [`${p.name} is in sector ${p.sector}. We see the mark. Stay where you are.`, `Bring ${p.name} in before dark. The bench is free.`, `Nobody has passed the gate since seven. Not ${p.name} either.`][TARGETS.indexOf(S.hand.to || TARGETS[0])]; };
const broken = (text) => text.split(" ").map((w, i) => (hash(i, w.length, 5) < .5 ? "…" : w)).join(" ").replace(/(… )+/g, "… ");
const isClear = () => S.hand.hold && S.hand.clock >= CALL.clear;

function handDo(act, k) {
  const h = S.hand;
  const go = (step) => { h.step = step; h.clock = 0; redraw("hand"); };
  switch (act) {
    case "mark": h.note = ""; tone(700, .04); go(h.step === "menu" ? "map" : "menu"); break;
    case "menu":
      tone(620, .05);
      if (k === 0) { h.to = h.to || TARGETS[0]; h.hold = false; h.note = ""; go("ring"); }
      if (k === 1) { note(`handset  message: ${PEOPLE[h.target].name} found`); h.note = "Message sent to the watch room."; go("map"); }
      if (k === 2) { h.follow = !h.follow; h.note = h.follow ? `Following ${PEOPLE[h.target].name}.` : "Not following."; go("map"); }
      if (k === 3) { note(`handset  ${PEOPLE[h.target].name} seen, sector ${PEOPLE[h.target].sector}`); h.note = "Written in the log of the watch room."; go("map"); }
      if (k === 4) { pickPerson(h.target); open("profile"); }
      break;
    case "hold": if (h.step === "call" && !h.hold) { h.hold = true; h.clock = Math.max(h.clock, CALL.weak); tone(500, .08); redraw("hand"); } break;
    case "end": if (h.step === "ring" || h.step === "call") { note(`handset  call to the ${(h.to || TARGETS[0]).toLowerCase().replace("the ", "")}, ${mmss(h.step === "call" ? h.clock : 0)}`); h.note = "Call ended."; tone(200, .15); go("map"); } break;
    case "to": if (h.step === "map" || h.step === "menu") { h.to = TARGETS[(TARGETS.indexOf(h.to || TARGETS[0]) + (k || 1) + TARGETS.length) % TARGETS.length]; redraw("hand"); } break;
    case "ground": h.app = h.app === "ground" ? "locate" : "ground"; if (h.app === "ground") h.sector = SECTORS.indexOf(PEOPLE[h.target].sector); go("map"); break;
    case "lock": h.app = h.app === "lock" ? "locate" : "lock"; go("map"); break;
    case "find": h.target = k; h.note = ""; if (h.app === "lock") h.app = "locate"; h.sector = SECTORS.indexOf(PEOPLE[k].sector); go("map"); break;
    case "sector": Object.assign(h, { sector: (k + 5) % 5, turn: 0, tilt: .85, panX: 0, panY: 0, zoom: 1, rise: 1 }); tone(480, .05); redraw("hand"); break;
    case "show": h[k] = !h[k]; redraw("hand"); break;
    default: {                                       /* the seven pills of the map */
      const d = k, set = { levels: () => { h.levels = clamp(h.levels + d * 4, 8, 44); }, tilt: () => { h.tilt = clamp(h.tilt + d * .12, 0, 1.25); }, light: () => { h.light = clamp(h.light + d * .2, .3, 1.5); }, turnMap: () => { h.turn += d * .2; }, rise: () => { h.rise = clamp(h.rise + d * .25, 0, 2); }, panX: () => { h.panX -= d * 30 / h.zoom; }, panY: () => { h.panY -= d * 30 / h.zoom; }, zoom: () => { h.zoom = clamp(h.zoom * (d > 0 ? 1.2 : 1 / 1.2), .5, 4); } }[act];
      if (set) { set(); redraw("hand"); }
    }
  }
}

function handFrame() {
  const h = S.hand, on = "#38c4c4";
  const icon = (i, act, name, d) => `<g data-do="${act}" aria-label="${name}">${R([18, 103, 188, 274, 360][i], 900, 66, 57, `fill="#16302f" stroke="#8b9c9c" stroke-width="2.4"`)}<g transform="translate(${[18, 103, 188, 274, 360][i] + 33} 929)">${d}</g></g>`;
  const round = (x, act, d) => `<g data-do="${act}">${O(x, 1016, 39, `fill="#2c3636"`)}<g transform="translate(${x} 1016)" ${stroke("#92a2a2", 2)}>${d}</g></g>`;
  const f = `fill="${on}"`;
  return pill(18, 20, .93) + statusIcons(147, 32, 32, 25, on) + T(268, 36, "«", 13, "#566") + O(303, 31, 4, `fill="#566"`) + P("M325 37L330 26L335 37Z", `fill="#566"`) + O(358, 24, 3.4, `fill="${on}"`)
    + (h.app === "ground" ? [0, 1, 2, 3, 4].map((i) => O(378 + i * 10, 32, 4, i < 3 ? `fill="${on}"` : stroke("#9ab", 1.6))).join("") : T(420, 44, "No line", 14, "#dfe8e8", `text-anchor="end" font-weight="600"`) + [0, 1, 2, 3, 4].map((i) => O(376 + i * 9.5, 27, 3, stroke("#566", 1.3))).join(""))
    + icon(0, "hand:show:people", "Marks", O(0, 0, 9, stroke(on, 6)) + O(0, 0, 16, stroke(on, 4, `stroke-dasharray="6 6.5"`))) + icon(1, "hand:ground", "Ground", P("M-22 14L-7 -12L2 3L8 -5L22 14Z", f)) + icon(2, "hand:lock", "Lock the glass", R(-13, -3, 26, 19, f) + P("M-8 -3V-9A8 8 0 0 1 8 -9V-3", stroke(on, 4)))
    + icon(3, "hand:menu:3", "Write in the log", R(-20, -15, 23, 30, f) + P("M9 -13H21M9 -5H21M9 3H21M9 11H21", stroke(on, 3))) + icon(4, "hand:menu:4", "Open the profile", O(0, -7, 8, `fill="#3f9be0"`) + P("M-13 17Q-12 3 0 3Q12 3 13 17Z", `fill="#3f9be0"`))
    + round(141, "hand:ground", P("M0 -20L20 0L0 20L-20 0ZM-8 -4L2 -14M-2 6L10 -6M4 8L10 2", "")) + round(225, "hand:mark", O(0, 0, 18, "") + P("M-8 -6H8M-8 0H8M-8 6H8", "")) + round(310, "view:room", P("M0 -19L9 -10L0 -1L-9 -10ZM-12 -5L-3 4L-12 13L-21 4ZM12 -5L21 4L12 13L3 4Z", ""));
}
function locatorSvg() {
  const h = S.hand, on = "#2fb8a4", X = 220, Y = 428, p = PEOPLE[h.target], open_ = h.step === "menu", busy = h.step === "ring" || h.step === "call";
  const flip = [`translate(0 0)`, `translate(440 0) scale(-1 1)`, `translate(0 875) scale(1 -1)`, `translate(440 875) scale(-1 -1)`, `rotate(180 220 437.5)`][h.target];
  const hill = (k) => `M${HILL.map(([x, y]) => `${n1(lerp(382, x, k))} ${n1(lerp(138, y, k))}`).join("L")}Z`;
  const ticks = [-75, -62, -48, -33, -8, 12, 28, 46, 62, 128, 143, 158, 172, 190, 205, 221, 238, 255].map((a) => { const q = polar(X, Y, 252, a); return R(q[0] - 6, q[1] - 2, 12, 4, `fill="#c8d0cc" transform="rotate(${a} ${q[0]} ${q[1]})"`); }).join("");
  const thick = (a, b, col, o) => P(arc(X, Y, 202, a, b), stroke(col, 10, `opacity="${o}"`));
  let out = `<linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#1d2348" stop-opacity=".7"/><stop offset="1" stop-color="#1d2348" stop-opacity="0"/></linearGradient><radialGradient id="glow"><stop offset=".25" stop-color="#17b4b4" stop-opacity=".75"/><stop offset="1" stop-color="#0f8a8c" stop-opacity="0"/></radialGradient><clipPath id="mapClip"><path d="M30 60H410L420 70V795L402 815H30L20 805V70Z"/></clipPath><g clip-path="url(#mapClip)"${busy ? ` opacity=".55"` : open_ ? ` opacity=".75"` : ""}><rect x="20" y="60" width="400" height="755" fill="#15181f"/><rect x="20" y="60" width="400" height="260" fill="url(#dusk)"/>
    <g transform="${flip}">${CURVES.map((c) => `<polyline points="${c}" ${stroke("#8f7c80", 1.7, `stroke-linejoin="round"`)}/>`).join("")}<polyline points="${RIVER_CURVE}" ${stroke("#2f6f80", 5, `stroke-linejoin="round" opacity=".9"`)}/><polyline points="${STREAM_CURVE}" ${stroke("#2c3f8a", 2.2)}/>${[1, .8, .6, .42, .26].map((k) => P(hill(k), `fill="#5a4038" fill-opacity="${k === 1 ? .35 : .12}" stroke="#a07868" stroke-width="1.5"`)).join("")}</g>
    ${ticks}${thick(-32, 14, "#6f9a94", .8)}${thick(14, 34, "#dcdcae", .9)}${thick(148, 184, "#6f9a94", .75)}${thick(184, 212, "#e2e0a8", .9)}
    ${P(arc(X, Y, 180, 35, 95), stroke("#2a4660", 7, `opacity=".5"`))}
    <g data-do="hand:mark" class="mark">${O(X, Y, 125, `fill="#15181f" fill-opacity=".35" stroke="${on}" stroke-width="3.4"`)}${O(X, Y, 66, `fill="url(#glow)"`)}${O(X, Y, 60, stroke("#2c5a68", 1.4, `opacity=".55"`))}${P(`M${X - 10} ${Y - 18}h20l11 18l-11 18h-20l-11 -18Z`, `fill="#0c1c22" stroke="#4fe0e4" stroke-width="3.4"`)}${O(X, Y, 4, `fill="#ffffff"${h.follow ? ` class="blink"` : ""}`)}</g>
    ${P(`M20 ${Y}H95`, stroke(on, 2.6))}`;
  if (h.people) out += `<g data-do="hand:mark">${P("M228 366H370L376 372L364 392H250L228 380Z", `fill="#0f1a1c" fill-opacity=".85" stroke="#3f8a84" stroke-width="1.6"`)}${R(228, 366, 48, 27, `fill="#12403e"`)}${face(h.target, 252, 380, 12)}<text class="s" x="282" y="387" font-size="21" font-weight="600" fill="${on}">FIGURE</text>${T(303, 406, `sector ${p.sector}`, 11, "#c8d4d4")}
      ${P("M246 412H410V448L398 467H300L274 440H246Z", `fill="#0f1a1c" fill-opacity=".85" stroke="#7a8c8c" stroke-width="1.6"`)}${P("M264 427H252M257 421L251 427L257 433", stroke("#cfdada", 2.2))}<text class="s" x="270" y="435" font-size="22" font-weight="500" fill="#d3dede"><tspan fill="${on}">[1]</tspan> ${esc(p.name.toUpperCase())}</text><text class="s" x="303" y="460" font-size="${p.trade.length > 9 ? 15 : 20}" font-weight="500" fill="#d3dede">${esc(p.trade.toUpperCase())}</text></g>`;
  out += `${P("M202 74L192 84L202 94M232 74L242 84L232 94", stroke("#5f7078", 2))}${O(217, 84, 2, `fill="#9ab"`)}${R(111, 104, 215, 27, `fill="#0f1418" fill-opacity=".5" stroke="#aab8b8" stroke-width="1.5"`)}${P(Array.from({ length: 11 }, (_, i) => `M${121 + i * 19.5} 105v${i % 5 ? 4 : 8}`).join(""), stroke("#aab8b8", 1.2))}${T(217, 124, `${p.id} · ${h.follow ? "following" : "last seen"}`, 11, "#dfe8e8", `text-anchor="middle"`)}
    ${P("M115 806H338M125 806v-20M152 806v-14M250 806v-20M290 806v-14", stroke("#7f8f92", 1.6))}${T(120, 782, "0", 10, "#b8c4c4")}${T(243, 782, "500 m", 10, "#b8c4c4")}${O(390, 779, 29, `fill="#262e30" stroke="#5f6f70" stroke-width="1.6" data-do="hand:mark"`)}${P("M380 773H400M380 779H400M380 785H400", stroke("#92a2a2", 1.8))}</g>
    ${P("M30 60H410L420 70V795L402 815H30L20 805V70Z", stroke("#6a7a7c", 1.8))}`;
  if (open_) out += MENU.map((name, i) => { const y = 449 + i * 55.6, hot = S.hand.hot === i; return `<g data-do="hand:menu:${i}">${P(`M250 ${y}H412L418 ${y + 6}V${y + 47}H258L250 ${y + 39}Z`, `fill="#161d1f" stroke="${hot ? "#3fd0d8" : "#66787a"}" stroke-width="${hot ? 2.6 : 1.8}"`)}<g transform="translate(272 ${y + 24}) scale(.72)">${[P(PHONE, `fill="#e4ecec"`), P("M-16 -11H16V11H-16ZL0 2L16 -11", stroke("#c4d0d0", 2.4)), O(0, 0, 14, stroke("#c4d0d0", 2.4)) + O(0, 0, 5, `fill="#c4d0d0"`), P("M-13 -14H13V14H-13ZM-7 -7H7M-7 0H7M-7 7H3", stroke("#c4d0d0", 2.4)), O(0, -6, 7, stroke("#c4d0d0", 2.4)) + P("M-13 15Q-11 3 0 3Q11 3 13 15", stroke("#c4d0d0", 2.4))][i]}</g>${T(408, y + 32, name, 23, "#d9e3e3", `text-anchor="end"`)}</g>`; }).join("");
  if (busy) {
    const clear = isClear(), c4 = [118, 174, 269, 326];
    out += `${P("M77 164H362L376 178V408L362 422H77L63 408V178Z", `fill="#1b2021" fill-opacity=".96" stroke="#9aa8a8" stroke-width="2.4"`)}<g transform="translate(222 ${h.step === "ring" ? 222 : 216}) scale(1.75)">${P(PHONE, `fill="#22c0cc"`)}${h.step === "ring" ? P("M-21 -16H-8L-12 -12L-3 -3L-7 1L-16 -8L-20 -4Z", `fill="#1b2021" stroke="#5fb8a0" stroke-width="1.6"`) : ""}</g>
      ${T(220, 284, h.step === "ring" ? "Calling…" : mmss(h.clock), h.step === "ring" ? 27 : 28, "#eef4f4", `text-anchor="middle"`)}${T(220, 331, (h.to || TARGETS[0]).toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase()), 31, "#c9d4d4", `text-anchor="middle" font-weight="400"`)}
      ${c4.map((x, i) => O(x, 377, 23, `fill="#262d2e" stroke="#6a7878" stroke-width="1.6"`) + `<g transform="translate(${x} 377) scale(.62)">${[P("M-16 -11H16V11H-16ZL0 2L16 -11", stroke("#c4d0d0", 2.6)), P("M-14 -6H-6L4 -14V14L-6 6H-14ZM10 -8Q15 0 10 8", stroke("#c4d0d0", 2.6)), P("M-15 -10H15V10H-15ZM-5 -10V10M5 -10V10", stroke("#c4d0d0", 2.6)), O(-7, -4, 6, `fill="#c4d0d0"`) + O(8, -4, 6, `fill="#c4d0d0"`) + P("M-17 14Q-7 0 1 10Q8 0 18 14Z", `fill="#c4d0d0"`)][i]}</g>`).join("")}`;
    if (h.step === "call" && h.clock >= CALL.weak) {
      const tri = (x) => P(`M${x} 489L${x + 18} 522H${x - 18}Z`, `fill="${clear ? "#58c46c" : "#22c0dc"}"`) + (clear ? "" : P(`M${x} 499v12M${x} 514v4`, stroke("#17363c", 3.4)));
      out += `<g>${P("M25 468H392L408 484V544H25Z", `fill="#12181a" stroke="#93a1a1" stroke-width="2.2"`)}${R(27, 470, 38, 72, `fill="#454c4c"`)}${P("M370 470H391L406 485V542H370Z", `fill="#454c4c"`)}${tri(46)}${tri(389)}<text class="s${clear ? "" : " blink"}" x="218" y="518" font-size="33" font-weight="600" letter-spacing="1.2" text-anchor="middle" fill="${clear ? "#8fe09a" : "#2cc4d4"}">${clear ? "THE LINE IS CLEAR" : "A WEAK LINE"}</text></g>`;
    }
    if (h.step === "call") out += `<g data-do="hand:end">${P("M44 663H212V703L190 723H44Z", `fill="#2f3636" stroke="#8f9c9c" stroke-width="2.4"`)}${T(125, 701, "HANG UP", 22, "#d3dcdc", `text-anchor="middle"`)}</g><g data-do="hand:hold">${P("M227 663H393V703L371 723H227Z", `fill="${h.hold ? "#145a62" : "#1a2426"}" stroke="#22b8c8" stroke-width="3"`)}${T(306, 701, h.hold ? "HELD" : "HOLD", 23, "#2cc4d4", `text-anchor="middle"`)}</g>`;
    else out += `<g data-do="hand:end">${P("M136 663H304V703L282 723H136Z", `fill="#2f3636" stroke="#8f9c9c" stroke-width="2.4"`)}${T(216, 701, "HANG UP", 22, "#d3dcdc", `text-anchor="middle"`)}</g>`;
  }
  const to = h.to || TARGETS[0];
  return out + `${P("M69 826H379L387 834V869L379 877H69L61 869V834Z", `fill="#1a2020" stroke="#7f8f8f" stroke-width="2"`)}<g data-do="hand:to:-1">${R(61, 826, 50, 51, `fill="transparent"`)}${P("M92 840L82 851L92 862", stroke(on, 2.8))}</g><g data-do="hand:to:1">${R(337, 826, 50, 51, `fill="transparent"`)}${P("M356 840L366 851L356 862", stroke(on, 2.8))}</g>${T(224, 861, to, 27, "#dbe4e4", `text-anchor="middle" font-weight="400"`)}`;
}
const PILLS = [["LEVELS", "levels"], ["TILT", "tilt"], ["LIGHT", "light"], ["TURN", "turnMap"], ["RISE", "rise"], ["PAN", "panX"], ["ZOOM", "zoom"]];
function groundSvg() {
  const h = S.hand, on = "#5cc8b4", k = h.sector;
  const names = ["FIND", "PEOPLE", "GROUND", "PATHS", "NOTES"], x = [26, 74, 137, 213, 271], w = [44, 59, 72, 54, 54], acts = ["hand:ground", "hand:show:people", "", "hand:show:path", "hand:show:notes"], lit = [false, h.people, true, h.path, h.notes];
  const p = PEOPLE.findIndex((q) => q.sector === SECTORS[k]), at = project(h, (PEOPLE[p].at[0] - .5) * 200, (PEOPLE[p].at[1] - .5) * 200, 20);
  const scale = (sx, y0, n, from, end) => Array.from({ length: n }, (_, i) => T(sx, y0 + i * 25.4, from + i * 5, 10.5, "#cfc9bc", end ? `text-anchor="end"` : "")).join("");
  return P("M30 70H404L418 84V192H30L22 184V78Z", `fill="#2a2726" fill-opacity="0" stroke="#7a7470" stroke-width="1.6"`) + T(32, 85, "SECTORS", 12, "#e6e0d6", `font-weight="600"`)
    + SECTORS.map((s, i) => { const X = [57, 122, 187, 252, 317][i]; return `<g data-do="hand:sector:${i}">${P(`M${X - 2} 91H${X + 50}L${X + 59} 100V182H${X - 2}Z`, `fill="transparent" stroke="${i === k ? "#7fe8d4" : "#2f8a80"}" stroke-width="${i === k ? 3 : 1.6}"`)}${R(X - 1, 92, 51, 10, `fill="#123a38"`)}${T(X + 2, 100.5, `TB-${String(s).padStart(2, "0")}`, 8.5, on)}</g>`; }).join("")
    + P("M20 200H420V890H20Z", stroke("#7a7470", 1.6))
    + names.map((t, i) => `<g ${acts[i] ? `data-do="${acts[i]}"` : ""}>${P(`M${x[i]} 207h${w[i] - 5}l5 5v9l-5 6h${5 - w[i]}Z`, `fill="${lit[i] ? "#1d4b48" : "#2a2726"}" stroke="${lit[i] ? on : "#85807a"}" stroke-width="1.5"`)}${T(x[i] + w[i] / 2 - 1, 222, t, 12, lit[i] ? "#8ff0dc" : "#ebe5da", `text-anchor="middle" font-weight="600"`)}</g>`).join("")
    + PILLS.map(([t, act], i) => { const y = 240 + i * 39.8; return `${P(`M27 ${y}h62v25h-62Z`, `fill="#2a2726" fill-opacity=".8" stroke="#7a7470" stroke-width="1.4"`)}<g data-do="hand:${act}:-1">${R(18, y - 5, 36, 35, `fill="transparent"`)}${P(`M37 ${y + 7}l-6 5.500l6 5.500`, stroke("#cfc9bc", 1.6))}</g><g data-do="hand:${act}:1">${R(54, y - 5, 42, 35, `fill="transparent"`)}${P(`M80 ${y + 7}l6 5.500l-6 5.500`, stroke("#cfc9bc", 1.6))}</g>${T(58.5, y + 16.5, t, 10, "#d8d2c6", `text-anchor="middle" pointer-events="none"`)}`; }).join("")
    + P("M121 241H318V262L300 280H121Z", `fill="#2a2726" fill-opacity=".86" stroke="#5c5753" stroke-width="1.4"`) + `<text class="s" x="126" y="272" font-size="35" font-weight="500" fill="#f2ede2">SECTOR <tspan fill="${on}">[${String(SECTORS[k]).padStart(2, "0")}]</tspan></text>`
    + P(arc(219, 581, 171, -40, -2), stroke("#f0dcae", 9)) + P(arc(219, 581, 171, 6, 40), stroke("#f0dcae", 9)) + P(arc(219, 650, 172, 219, 141), stroke("#56605e", 9, `opacity=".8"`))
    + `<ellipse cx="220" cy="620" rx="50" ry="33" ${stroke("#3fa894", 2)}/>` + (h.people ? `<g data-do="hand:find:${p}">${O(at[0], at[1], 14, `fill="#3fa894" opacity=".35"`)}${O(at[0], at[1], 4.5, `fill="#dffaf2"`)}${T(at[0] + 12, at[1] + 4, PEOPLE[p].name, 13, "#8ff0dc")}</g>` : "")
    + `<g data-do="hand:panY:-1">${R(31, 686, 36, 36, `fill="#2a2726" stroke="#85807a" stroke-width="1.6"`)}${P("M40 708L49 699L58 708", stroke("#e6e0d6", 2))}</g><g data-do="hand:panY:1">${R(31, 731, 36, 36, `fill="#2a2726" stroke="#85807a" stroke-width="1.6"`)}${P("M40 745L49 754L58 745", stroke("#e6e0d6", 2))}</g>`
    + P("M33 535V665M33 800V880M405 680V800", stroke("#2f8a80", 2)) + scale(38, 540, 5, 40) + scale(38, 812, 3, 45) + scale(412, 226, 10, 0, true) + scale(400, 712, 4, 0, true)
    + (h.notes ? P("M110 300H400V372H110Z", `fill="#1c1a19" fill-opacity=".92" stroke="${on}" stroke-width="1.5"`) + ["Loose stone on the west side.", "Goats have the right of way.", "Water from the third bend on."].map((t, i) => T(122, 322 + i * 19, t, 13, "#e6e0d6")).join("") : "");
}
function handSvg() {
  const h = S.hand;
  if (h.app === "lock") return `<g data-do="hand:lock"><rect width="440" height="1085" fill="#0d1111"/>${R(192, 500, 56, 42, `fill="#24403f"`)}${P("M202 500V486A18 18 0 0 1 238 486V500", stroke("#24403f", 7))}${T(220, 585, "Locked. Touch to open.", 19, "#8aa0a0", `text-anchor="middle"`)}</g>`;
  return (h.app === "ground" ? groundSvg() : locatorSvg()) + handFrame();
}
function drawHand() {
  const h = S.hand, p = PEOPLE[h.target], keys = [];
  $("hand").innerHTML = handSvg();
  $("handset").classList.toggle("pan", h.app === "ground");
  drawGround();
  let say = h.note || (h.app === "ground" ? `Sector ${SECTORS[h.sector]}, seen from above. Drag the map, or use its buttons.` : `${p.name}, ${p.trade}, is in sector ${p.sector}.`);
  if (h.step === "ring") say = `Calling the ${(h.to || TARGETS[0]).toLowerCase().replace("the ", "")}…`;
  if (h.step === "call") say = isClear() ? `“${callText()}”` : h.clock < CALL.weak ? "The line is open." : `“${broken(callText())}” ${h.hold ? "The line is held; it may clear." : "A weak line. Hold it, or hang up."}`;
  if (h.app === "lock") { say = "The glass is locked."; keys.push(["hand:lock", "Unlock"]); }
  else if (h.step === "ring") keys.push(["hand:end", "Hang up"]);
  else if (h.step === "call") keys.push(["hand:hold", h.hold ? "Held" : "Hold"], ["hand:end", "Hang up"]);
  else if (h.app === "ground") keys.push(["hand:ground", "Back to the person"], ["hand:zoom:1", "Zoom in"], ["hand:zoom:-1", "Zoom out"], ["hand:turnMap:-1", "Turn left"], ["hand:turnMap:1", "Turn right"], [`hand:sector:${h.sector + 1}`, "Next sector"]);
  else if (h.step === "menu") keys.push(...MENU.map((m, i) => [`hand:menu:${i}`, m]), ["hand:mark", "Close"]);
  else keys.push(["hand:mark", "Open the menu"], ["hand:ground", "Show the ground"], ["hand:to:1", "Change who answers"]);
  if ($("handSay").textContent !== say) $("handSay").textContent = say;
  const sig = keys.join("|"), box = $("handKeys");
  if (box.dataset.sig !== sig) {
    const had = box.contains(document.activeElement);
    box.dataset.sig = sig; box.innerHTML = keys.map(([a, t]) => `<button type="button" data-do="${a}">${t}</button>`).join("");
    if (had) box.children[0].focus();
  }
  pressed("findPeople", h.target);
}

/* ---------- S3: relief ---------- */
const land = (u, v) => { const r = fbm(u * 5.5 + 3, v * 3.2 + 9, 21), ridge = 1 - Math.abs(fbm(u * 9 + 20, v * 6, 31) - .5) * 4, edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9); return clamp((r * .75 + ridge * .4 - .12) * (.55 + v * .75), 0, 1.25) * (.35 + .65 * edge); };
function landColour(u, v, z, slope) {
  const wet = clamp((fbm(u * 3 + 7, v * 3 + 2, 44) - .47) * 9 + (v - .62) * 5 - Math.abs(u - .4) * 5, 0, 1), blue = clamp((u - .55) * 2.6 + (fbm(u * 8, v * 8, 50) - .5), 0, .8);
  let c = [226, 184, 172]; c = c.map((k, i) => lerp(k, [166, 176, 198][i], blue)); c = c.map((k, i) => lerp(k, [58, 146, 108][i], wet));
  const f = clamp(1 + slope * 2.6 + z * .1 - Math.max(0, fbm(u * 46, v * 5, 83) - .5) * 1.5, .4, 1.25);
  return c.map((k) => k * f);
}
function hourTint(h) {   /* the light of the hour on the relief: third-party source says it follows the day */
  const day = clamp(Math.cos((h - 13) / 24 * 2 * Math.PI) * 1.5 + .45, 0, 1), low = clamp(1 - Math.abs(Math.abs(h - 13) - 6.2) / 2, 0, 1);
  return [lerp(.2, 1, day) + low * .25, lerp(.24, 1, day) + low * .02, lerp(.42, 1, day) - low * .1];
}
const walkerAt = (i) => { const p = PEOPLE[i].at, t = S.room.walk / 9 + i * 2; return [clamp(p[0] + Math.sin(t) * .035, .05, .95), clamp(p[1] + Math.cos(t * .8) * .05, .08, .92)]; };
const turned = (u, v, a) => { const x = (u - .5), y = (v - .5) * .6, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s + .5, (x * s + y * c) / .6 + .5]; };
const mirror = (t) => { t = Math.abs(t % 2); return t > 1 ? 2 - t : t; };
function reliefAt() {
  const k = S.room.close, F0 = [505, 249], F1 = [lerp(1082, 1016, k), 262], B0 = [lerp(533, 548, k), lerp(227, 176, k)], B1 = [lerp(1050, 975, k), lerp(220, 172, k)], rise = lerp(21, 34, k);
  return { F1, B0, B1, at: (u, v, z) => [lerp(lerp(F0[0], F1[0], u), lerp(B0[0], B1[0], u), v), lerp(lerp(F0[1], F1[1], u), lerp(B0[1], B1[1], u), v) - z * rise] };
}
function drawRelief(g, rough) {
  const { F1, B0, B1, at } = reliefAt(), NU = rough ? 95 : 190, NV = rough ? 24 : 46, a = S.room.turn, tint = hourTint(S.room.hour);
  const Z = [], src = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    let [u, v] = turned(i / NU, j / NV, a); u = mirror(u); v = mirror(v);
    const x = i / NU, y = j / NV, side = clamp(Math.min(x, 1 - x) * 16, 0, 1), cliff = clamp((y - .02 - fbm(x * 26, 2, 71) * .05) * 9, 0, 1), back = clamp((1 - y) * 6, 0, 1);
    Z.push((.5 * cliff + land(u, v) * (.12 + .62 * y)) * side * (.55 + .45 * back)); src.push(u, v);
  }
  g.fillStyle = "#060c0f"; g.beginPath(); g.moveTo(488, 250); g.lineTo(505, 243); g.lineTo(1090, 258); g.lineTo(1090, 345); g.lineTo(520, 322); g.lineTo(478, 296); g.closePath(); g.fill();
  g.fillStyle = "#0a1619"; g.beginPath(); g.moveTo(497, 262); g.lineTo(1090, 274); g.lineTo(1090, 300); g.lineTo(520, 288); g.closePath(); g.fill();
  const rim = tint.map((t, i) => Math.round([222, 208, 202][i] * clamp(t, .3, 1)));
  g.fillStyle = `rgb(${rim})`; g.beginPath(); g.moveTo(503, 251); g.lineTo(505, 232); g.lineTo(B0[0], B0[1] - 1); g.lineTo(B1[0], B1[1]); g.lineTo(F1[0], 266); g.closePath(); g.fill();
  for (let j = NV - 1; j >= 0; j--) for (let i = 0; i < NU; i++) {
    const q = j * (NU + 1) + i, z = Z[q], slope = z - Z[q + NU + 1] + (Z[q + 1] - z) * .8, u = src[q * 2], v = src[q * 2 + 1];
    let c = landColour(u, v, z, slope);
    const cell = Math.min(4, Math.floor(u * 5)) + (v > .5 ? 0 : 5), lamp = S.room.lamps[cell] ? 1.25 : 0;
    c = c.map((x, m) => Math.round(clamp(x * Math.max(tint[m], lamp * [1, .92, .72][m]), 0, 255)));
    const A = at(i / NU, j / NV, z), B = at((i + 1) / NU, j / NV, Z[q + 1]), D = at((i + 1) / NU, (j + 1) / NV, Z[q + NU + 2]), E = at(i / NU, (j + 1) / NV, Z[q + NU + 1]);
    g.fillStyle = `rgb(${c})`; g.beginPath(); g.moveTo(A[0] - .1, A[1] + .5); g.lineTo(B[0] + .35, B[1] + .5); g.lineTo(D[0] + .35, D[1]); g.lineTo(E[0] - .1, E[1]); g.closePath(); g.fill();   /* a little overlap instead of seams */
  }
}
function drawWalkers(g) {
  const { at } = reliefAt(), a = S.room.turn;
  PEOPLE.forEach((p, i) => {
    const [u, v] = walkerAt(i), t = turned(u, v, -a), z = .5 + land(u, v) * (.12 + .62 * clamp(t[1], 0, 1)); if (t[0] < .02 || t[0] > .98 || t[1] < .02 || t[1] > .98) return;
    const q = at(t[0], t[1], z), me = i === S.who, high = me ? 16 : 8;
    g.strokeStyle = g.fillStyle = me ? "#8ff4ff" : "#cfe8ea"; g.lineWidth = me ? 1 : .6; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - high); g.stroke();
    g.beginPath(); g.arc(q[0], q[1] - high, me ? 2.3 : 1.3, 0, 7); g.fill();
    if (me) { g.font = "600 9px 'Clay Round', sans-serif"; g.fillText(p.name, q[0] + 5, q[1] - high + 2); }
  });
}

/* ---------- S3: the room, traced on the frame ---------- */
const poly = (g, pts, close) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
const WALL = [...smooth([[0, 128], [67, 143], [133, 157], [253, 174], [400, 186], [500, 191]]), [501, 197], [580, 197], ...smooth([[582, 193], [700, 191], [850, 187], [1024, 177]])];
const FOOT = [[1024, 262], ...smooth([[487, 262], [430, 264], [350, 266], [200, 272], [90, 281], [0, 293]])];
const OUTER = smooth([[395, 0], [330, 28], [288, 60], [279, 90], [300, 118], [350, 142], [430, 160], [520, 171], [640, 176], [800, 174], [1024, 160]]);
const INNER = smooth([[600, 0], [470, 22], [400, 42], [355, 68], [347, 92], [365, 115], [420, 137], [500, 152], [620, 162], [760, 165], [900, 160], [1024, 150]]);
function drawBackdrop(g) {
  const grad = (x0, y0, x1, y1, ...stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  g.fillStyle = "#07090c"; g.fillRect(0, 0, 1024, 576);
  g.fillStyle = grad(0, 0, 0, 200, [0, "#0c1114"], [1, "#0a0d10"]); g.fillRect(0, 0, 1024, 200);
  g.lineJoin = "round";                                      /* beams of the coffered ceiling */
  const beam = (pts, w, c) => { poly(g, pts); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  beam([[0, 48], [150, 66], [280, 82]], 9, "#151c1f"); beam([[0, 80], [60, 100], [280, 106]], 7, "#13191c"); beam([[0, 118], [120, 122], [300, 122]], 6, "#11171a"); beam([[185, 0], [330, 30]], 15, "#1b2326"); beam(smooth([[122, 0], [111, 22], [114, 46], [130, 72], [190, 112], [300, 152]]), 22, "#182124");
  beam([[0, 86], [90, 130], [260, 172]], 5, "#13191c"); beam([[250, 104], [240, 128], [300, 170]], 5, "#12181b"); beam([[300, 128], [360, 162], [430, 184]], 4, "#13191c"); beam([[400, 160], [440, 188]], 3, "#13191c");
  for (let i = 0; i < 11; i++) beam([[470 + i * 56, 166 + (i > 6 ? (6 - i) : 0)], [462 + i * 58, 193 - Math.max(0, i - 5) * 2]], 3, "#1b2326");
  poly(g, [...OUTER, [1024, 0]], true); g.fillStyle = "#12181a"; g.fill();
  beam(OUTER, 6, "#1d2629"); beam(OUTER.map(([x, y]) => [x + 22, y - 5]), 2.5, "#0b0f11"); beam(OUTER.map(([x, y]) => [x + 38, y - 8]), 4, "#1a2225");
  poly(g, [...INNER, [1024, 0]], true); g.fillStyle = "#050709"; g.fill(); beam(INNER, 4, "#151c1f");
  g.save(); poly(g, [...INNER, [1024, 0]], true); g.clip();
  const red = (x, y, w, h, o) => { g.globalAlpha = o * .8; g.fillStyle = grad(0, y, 0, y + h, [0, "#ff2a24"], [.22, "#a00e0e"], [1, "#220304"]); g.fillRect(x, y, w, h); g.globalAlpha = 1; };
  red(418, 84, 10, 14, .8); red(463, 94, 10, 12, .8); red(593, 100, 38, 11, .9); red(640, 102, 20, 38, .7); red(756, 92, 44, 30, .8); red(818, 90, 28, 34, .8); red(892, 80, 30, 36, .8); red(972, 66, 42, 46, .8);
  for (let i = 0; i < 17; i++) { const x = 380 + i * 44; beam([[x + (x - 700) * .25 + 30, -5], [x, 172]], 15, i % 2 ? "#07090b" : "#0b0f11"); }
  [[559, 103], [728, 102]].forEach(([x, y]) => { const q = g.createRadialGradient(x, y, 0, x, y, 15); q.addColorStop(0, "#fff6da"); q.addColorStop(.25, "#e8c98a"); q.addColorStop(1, "#e8c98a00"); g.fillStyle = q; g.fillRect(x - 15, y - 15, 30, 30); });
  g.restore();
  poly(g, [...WALL, ...FOOT], true); g.fillStyle = grad(0, 140, 0, 285, [0, "#d3151a"], [.35, "#a50d12"], [.75, "#6c080c"], [1, "#8c1519"]); g.fill();
  g.save(); g.clip(); g.fillStyle = grad(0, 0, 1024, 0, [0, "#1a020433"], [.45, "#0000"], [.8, "#2a030655"], [1, "#30040766"]); g.fillRect(0, 100, 1024, 200);
  const r = rand(4); g.fillStyle = "#ff7a6a"; for (let i = 0; i < 40; i++) { g.globalAlpha = r() * .5; g.fillRect(r() * 500, 165 + r() * 90, 1.4, 1.4); } g.globalAlpha = .35; g.strokeStyle = "#ff8a78"; g.lineWidth = .8;
  poly(g, [[380, 215], [420, 213], [455, 218], [500, 214]]); g.stroke(); poly(g, [[0, 214], [60, 206], [130, 214], [250, 208]]); g.stroke(); g.restore(); g.globalAlpha = 1;
  poly(g, [[500, 191], [500, 262]]); g.strokeStyle = "#4a0608"; g.lineWidth = 2; g.stroke();
  for (const [w, c, blur] of [[7, "#ff3a34", 14], [2.4, "#ffd2c8", 5]]) { g.save(); g.shadowColor = "#ff2a24"; g.shadowBlur = blur; poly(g, WALL); g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = w > 5 ? .5 : 1; g.stroke(); g.restore(); }
  poly(g, [...FOOT.slice(1), [0, 576], [1024, 576], [1024, 262]], true); g.fillStyle = grad(0, 262, 0, 400, [0, "#3a2320"], [.35, "#241a19"], [1, "#0f1011"]); g.fill();
  g.save(); g.shadowColor = "#ff2a24"; g.shadowBlur = 16; poly(g, FOOT.slice(1)); g.strokeStyle = "#ff9c8c"; g.lineWidth = 3.2; g.stroke(); g.restore();
  g.fillStyle = "#101a1e"; g.beginPath(); g.ellipse(190, 296, 105, 13, -.09, 0, 7); g.fill();                         /* pit with people at work */
  g.fillStyle = "#1c1413"; [[140, 305], [247, 292], [286, 285], [210, 290]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 8, 8.500, 0, 0, 7); g.fill(); });
  const sheen = g.createRadialGradient(440, 345, 5, 440, 345, 170); sheen.addColorStop(0, "#7a2a2255"); sheen.addColorStop(1, "#7a2a2200"); g.fillStyle = sheen; g.fillRect(250, 270, 400, 200);
  g.fillStyle = "#08090b";
  const body = (x, y, h) => { const s = h / 110; g.beginPath(); g.ellipse(x, y + 7 * s, 7 * s, 8 * s, 0, 0, 7); g.fill(); poly(g, [[x - 6 * s, y + 14 * s], [x - 14 * s, y + 22 * s], [x - 13 * s, y + 56 * s], [x - 10 * s, y + 108 * s], [x - 1 * s, y + 108 * s], [x + 1 * s, y + 64 * s], [x + 5 * s, y + 108 * s], [x + 14 * s, y + 107 * s], [x + 15 * s, y + 50 * s], [x + 20 * s, y + 40 * s], [x + 11 * s, y + 20 * s], [x + 5 * s, y + 14 * s]], true); g.fill(); };
  body(334, 185, 108); body(980, 190, 60); body(1019, 187, 62); body(566, 208, 62); body(735, 209, 55); body(760, 208, 55);
}
const FAR = smooth([[268, 378], [330, 394], [400, 412], [470, 430], [560, 447], [650, 460], [780, 469], [900, 479], [1024, 488]]);
function solve8(from, to) {     /* homography: from[i] -> to[i] */
  const A = [];
  from.forEach(([x, y], i) => { const [u, v] = to[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; } }
  const h = A.map((r, i) => r[8] / r[i]);
  return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
}
const DW = 1700, DH = 302;                                    /* the console, flattened in two pieces */
const LEFT = [[0, 0], [760, 0], [760, DH], [0, DH]], RIGHT = [[760, 0], [1700, 0], [1700, DH], [760, DH]];
const LEFT_AT = [[268, 384], [560, 447], [497, 578], [180, 463]], RIGHT_AT = [[560, 447], [1010, 488], [1010, 640], [497, 578]];
const toRoom = [solve8(LEFT, LEFT_AT), solve8(RIGHT, RIGHT_AT)], toDesk = [solve8(LEFT_AT, LEFT), solve8(RIGHT_AT, RIGHT)];

let deskCanvas = null;
function warpDesk(g) {          /* the flat console laid on its place in the room, triangle by triangle */
  const k = deskCanvas.width / DW, NX = 34, NY = 7;
  const tri = (s, d) => {
    const [[x0, y0], [x1, y1], [x2, y2]] = s, [[u0, v0], [u1, v1], [u2, v2]] = d, D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / D, c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / D, b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / D, e = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / D;
    g.save(); const mx = (u0 + u1 + u2) / 3, my = (v0 + v1 + v2) / 3; poly(g, d.map(([u, v]) => [u + (u - mx) * .03, v + (v - my) * .03]), true); g.clip();
    g.transform(a, b, c, e, u0 - a * x0 - c * y0, v0 - b * x0 - e * y0); g.drawImage(deskCanvas, 0, 0, deskCanvas.width, deskCanvas.height, 0, 0, DW, deskCanvas.height / k); g.restore();
  };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const x0 = i * 50, x1 = x0 + 50, y0 = j * DH / NY, y1 = y0 + DH / NY, f = (x, y) => toRoom[x < 760 || (x === 760 && x1 > 760 && x0 < 760) ? 0 : 1](x, y);
    const s = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], d = s.map(([x, y]) => f(x, y));
    tri([s[0], s[1], s[2]], [d[0], d[1], d[2]]); tri([s[0], s[2], s[3]], [d[0], d[2], d[3]]);
  }
}
const LAYERS = {}, KEYS_OF = {};
function layer(name, cv, key, paint) {       /* a picture of the room, painted again only when its key changes */
  const c = LAYERS[name] = LAYERS[name] || document.createElement("canvas"), full = `${cv.width}|${key}`;
  if (KEYS_OF[name] === full) return c;
  KEYS_OF[name] = full; c.width = cv.width; c.height = cv.height;
  const g = c.getContext("2d"), k = cv.width / 1024;
  g.setTransform(k, 0, 0, k, 0, 0); paint(g, k);
  return c;
}
let deskVersion = 0;
function drawRoom() {
  const cv = $("room"), g = fit(cv, 1024, 576), z = S.room.close, zoom = lerp(1, 1.86, z), ox = lerp(0, 473, z), oy = lerp(0, 62, z), rough = !!drag || (z > 0 && z < 1);
  const wall = layer("wall", cv, "", drawBackdrop);
  const front = layer("front", cv, deskVersion, (f) => {
    poly(f, [[0, 417], [120, 398], [268, 374], ...FAR, [1024, 576], [0, 576]], true); f.fillStyle = "#0b0d10"; f.fill();      /* well of the desks */
    poly(f, [[0, 414], [120, 396], [268, 374]]); f.strokeStyle = "#3b3531"; f.lineWidth = 5; f.stroke();
    poly(f, FAR); f.strokeStyle = "#5a5450"; f.lineWidth = 6; f.stroke();
    warpDesk(f);
  });
  const view = (c, k) => c.setTransform(k * zoom, 0, 0, k * zoom, -ox * k * zoom, -oy * k * zoom);
  const all = layer("all", cv, [S.room.turn, S.room.hour, S.room.lamps, z, rough, deskVersion].join(), (f, k) => { view(f, k); f.drawImage(wall, 0, 0, 1024, 576); drawRelief(f, rough); if (z < .98) f.drawImage(front, 0, 0, 1024, 576); });
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(all, 0, 0); view(g, cv.width / 1024);
  drawWalkers(g);
}

/* ---------- S3: the console ---------- */
const HITS = [];
function streaks(g, x, y, w, h, seed, bright = 1) {            /* a camera seen from far away */
  const r = rand(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = `rgb(${8 + r() * 14 | 0},${38 + r() * 40 * bright | 0},${52 + r() * 34 * bright | 0})`; g.fillRect(x, y, w, h);
  for (let i = 0; i < 12; i++) { const c = r(); g.globalAlpha = Math.min(.95, (.28 + r() * .55) * bright); g.fillStyle = c > .84 ? "#c8ffe8" : c > .45 ? "#3fd8a8" : c > .25 ? "#1f7f86" : "#04141e"; g.fillRect(x + r() * w * .8 - 4, y + r() * h, w * (.15 + r() * .6), h * (.04 + r() * .14)); }
  g.restore();
}
function scene(g, x, y, w, h, i) {                             /* the big window: one camera, larger */
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, "#0b3a5c"); q.addColorStop(.45, "#157a86"); q.addColorStop(1, "#0a2f3c"); g.fillStyle = q; g.fillRect(x, y, w, h);
  const glow = g.createRadialGradient(x + w * .5, y + h * .5, 4, x + w * .5, y + h * .5, w * .4); glow.addColorStop(0, "#3affc0cc"); glow.addColorStop(1, "#3affc000"); g.fillStyle = glow; g.fillRect(x, y, w, h);
  for (let l = 0; l < 5; l++) { g.fillStyle = `rgba(${6 + l * 4},${60 - l * 9},${74 - l * 10},.85)`; g.beginPath(); g.moveTo(x, y + h); for (let k = 0; k <= 40; k++) g.lineTo(x + k / 40 * w, y + h * (.36 + l * .12) + (fbm(k / 7 + l * 5, i * 3 + l, 70 + i) - .5) * h * .5); g.lineTo(x + w, y + h); g.fill(); }
  g.strokeStyle = "#7affd8"; g.globalAlpha = .5; g.lineWidth = 2; g.beginPath(); g.ellipse(x + w * .75, y + h * .55, w * .7, h * .5, 0, 3.4, 5.6); g.stroke();
  g.restore();
}
function drawDesk() {
  if (!deskCanvas) deskCanvas = document.createElement("canvas");
  const scale = 1.5, g = fit(deskCanvas, DW, DH, scale), t = "#4fc4b8", d = "#1d6a78", o = S.room;
  HITS.length = 0;
  const hit = (x, y, w, h, act) => HITS.push([x, y, w, h, act]);
  const win = (x, y, w, h, c = d) => { g.strokeStyle = c; g.lineWidth = 1.2; g.strokeRect(x, y, w, h); };
  const text = (s, x, y, size, c = "#8fdcd4") => { g.fillStyle = c; g.font = `500 ${size}px 'Clay Round', sans-serif`; g.fillText(s, x, y); };
  const rows = (x, y, w, n, step, seed) => { const r = rand(seed); for (let i = 0; i < n; i++) { g.globalAlpha = .35 + r() * .4; g.fillStyle = r() > .7 ? t : d; g.fillRect(x, y + i * step, w * (.25 + r() * .75), step * .42); } g.globalAlpha = 1; };
  const q = g.createLinearGradient(0, 0, 0, DH); q.addColorStop(0, "#04101f"); q.addColorStop(1, "#061a30"); g.fillStyle = q; g.fillRect(0, 0, DW, DH);
  /* 1: the big window with the chosen camera */
  win(6, 8, 250, 52); rows(14, 14, 120, 6, 8, 3); rows(150, 14, 96, 6, 8, 4); streaks(g, 266, 42, 40, 26, 9, 1.4);
  scene(g, 40, 78, 255, 218, o.cam); win(40, 78, 255, 218, "#3a9a94"); text(`CAMERA ${String(o.cam + 1).padStart(2, "0")}`, 50, 97, 13, "#c8fff0"); rows(12, 84, 22, 24, 8.5, 6);
  /* 2: small mosaic */
  for (let i = 0; i < 12; i++) { const x = 320 + (i % 3) * 36, y = 106 + Math.floor(i / 3) * 32; streaks(g, x, y, 34, 30, 200 + i, i === o.cam ? 1.6 : 1); if (i === o.cam) win(x, y, 34, 30, "#d8fff4"); hit(x, y, 36, 32, `cam:${i}`); }
  win(312, 8, 84, 84); rows(318, 14, 70, 9, 8, 12);
  /* 3: log */
  win(440, 12, 68, 146); rows(446, 20, 56, 15, 9, 14); g.fillStyle = "#0d2a50"; g.fillRect(442, 60, 64, 60);
  win(552, 16, 222, 156, "#2f8a8c"); text("LOG", 560, 33, 12, "#c8fff0"); S.log.slice(-8).forEach((l, i) => text(l.length > 34 ? l.slice(0, 33) + "…" : l, 560, 52 + i * 15.5, 10.5, i === Math.min(7, S.log.length - 1) ? "#d8fff4" : "#6fb8b4"));
  /* 4: two round maps, and the hour */
  const ring = (cx, cy, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI; g.fillStyle = "#8fc8e8"; g.globalAlpha = .75; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  ring(625, 240, 55, "#131d5a"); ring(540, 240, 55, "#0c2f6a");
  g.save(); g.beginPath(); g.arc(540, 240, 52, 0, 7); g.clip(); const r = rand(31);
  for (let i = 0; i < 46; i++) { g.save(); g.translate(540 + (r() - .5) * 96, 240 + (r() - .5) * 96); g.rotate(r() > .5 ? .9 : -.65); g.globalAlpha = .35 + r() * .6; g.fillStyle = r() > .72 ? "#b8fff4" : "#39b8d8"; g.fillRect(-8, -2, 6 + r() * 18, 1.6 + r() * 4); g.restore(); }
  g.restore(); g.globalAlpha = 1;
  g.strokeStyle = "#4a62c8"; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(625, 240, i * 13, 0, 7); g.stroke(); } PEOPLE.forEach((p, i) => { const [u, v] = p.at, x = 625 + (u - .5) * 78, y = 240 - (v - .5) * 70; g.fillStyle = i === S.who ? "#d8fff4" : "#6fa8e8"; g.beginPath(); g.arc(x, y, i === S.who ? 5 : 3.2, 0, 7); g.fill(); hit(x - 10, y - 10, 20, 20, `who:${i}`); });
  ring(848, 150, 62, "#141f66"); g.strokeStyle = "#5a78d8"; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, n = i % 6 ? 34 : 24; g.globalAlpha = .6; g.beginPath(); g.moveTo(848 + Math.sin(a) * n, 150 - Math.cos(a) * n); g.lineTo(848 + Math.sin(a) * 52, 150 - Math.cos(a) * 52); g.stroke(); } g.globalAlpha = 1;
  const ha = o.hour / 24 * 2 * Math.PI; g.strokeStyle = "#a8f4ff"; g.lineWidth = 4; g.beginPath(); g.moveTo(848, 150); g.lineTo(848 + Math.sin(ha) * 56, 150 - Math.cos(ha) * 56); g.stroke(); g.lineWidth = 1; g.fillStyle = "#0b1540"; g.beginPath(); g.arc(848, 150, 21, 0, 7); g.fill(); g.textAlign = "center"; text(clockText(), 848, 154.5, 13, "#d8fff4"); g.textAlign = "left"; hit(783, 86, 130, 128, "hour");
  /* 5: ten lamps of the relief */
  for (let i = 0; i < 10; i++) { const x = 800 + (i % 5) * 21, y = 34 + Math.floor(i / 5) * 21; g.fillStyle = o.lamps[i] ? "#d8ffe8" : "#1f6a68"; g.fillRect(x, y, 16, 16); g.fillStyle = o.lamps[i] ? "#ffffff" : "#58d0b8"; g.fillRect(x + 4, y + 3, 6, 5); hit(x - 2, y - 2, 21, 21, `lamp:${i}`); }
  win(950, 10, 58, 76); rows(956, 18, 46, 7, 9, 41);
  for (const [x, s] of [[826, 51], [866, 52]]) { win(x, 222, 30, 74); const b = rand(s); g.fillStyle = "#2fae98"; for (let i = 0; i < 12; i++) g.fillRect(x + 3, 226 + i * 5.8, 4 + b() * 20, 4); }
  /* 6: five people */
  win(924, 98, 92, 160, "#2f8a8c");
  PEOPLE.forEach((p, i) => { const y = 114 + i * 31, me = i === S.who; g.fillStyle = me ? "#1f6a70" : "#0c2f44"; g.fillRect(940, y - 12, 74, 25); g.fillStyle = "#0a2432"; g.strokeStyle = me ? "#e8fff8" : "#5fd0c0"; g.lineWidth = 2; g.beginPath(); g.arc(938, y, 13, 0, 7); g.fill(); g.stroke(); g.fillStyle = me ? "#e8fff8" : "#7fd8cc"; g.beginPath(); g.arc(938, y - 3, 4, 0, 7); g.fill(); g.beginPath(); g.arc(938, y + 9, 7, 3.3, 6.12); g.fill(); text(p.name, 956, y - 1, 11, me ? "#ffffff" : "#a8e8dc"); text(`sector ${String(p.sector).padStart(2, "0")}`, 956, y + 10, 8.5, "#6fb8b4"); hit(922, y - 15, 96, 30, `who:${i}`); });
  /* 7: big mosaic and the wide one */
  for (let i = 0; i < 21; i++) { const x = 1055 + (i % 3) * 56, y = 95 + Math.floor(i / 3) * 29, c = 12 + i; streaks(g, x, y, 54, 27, 300 + i, c === o.cam ? 1.9 : 1.35); if (c === o.cam) win(x, y, 54, 27, "#ffffff"); hit(x, y, 56, 29, `cam:${c}`); }
  for (let i = 0; i < 12; i++) { const x = 1255 + (i % 6) * 64, y = 8 + Math.floor(i / 6) * 29, c = 33 + i; streaks(g, x, y, 62, 27, 400 + i, c === o.cam ? 1.8 : 1.2); if (c === o.cam) win(x, y, 62, 27, "#ffffff"); hit(x, y, 64, 29, `cam:${c}`); }
  /* 8: two long lists; the first one is the person who is followed */
  const p = PEOPLE[S.who]; win(1225, 76, 216, 96, "#2f8a8c"); g.fillStyle = "#124450"; g.fillRect(1226, 77, 214, 16); text(`${p.name.toUpperCase()}, ${p.trade}`, 1232, 89, 11, "#d8fff4"); MAIN.forEach((m, i) => { text(m, 1232, 106 + i * 13.5, 10); g.fillStyle = "#0e3a4a"; g.fillRect(1334, 99 + i * 13.5, 98, 7); g.fillStyle = S.saved[S.who][MAIN_AT[i]] > LIMIT ? "#d8a040" : "#3cc4a8"; g.fillRect(1334, 99 + i * 13.5, S.saved[S.who][MAIN_AT[i]] * 4.9, 7); });
  g.fillStyle = "#1c6f72"; g.fillRect(1332, 150 + 27, 110, 22); text("OPEN PROFILE", 1342, 192, 11.5, "#e8fff8"); hit(1225, 76, 220, 126, "openProfile");
  win(1450, 76, 206, 92, "#2f8a8c"); rows(1456, 82, 190, 9, 9, 61); win(1227, 178, 34, 118); rows(1231, 184, 26, 12, 9, 62); g.fillStyle = "#123a5c"; g.fillRect(1272, 210, 160, 86); rows(1280, 218, 140, 8, 9, 63); win(1664, 26, 34, 80); rows(1668, 32, 28, 8, 9, 64); streaks(g, 1664, 130, 36, 40, 77, 1.5); streaks(g, 1664, 176, 36, 60, 78, 1.2);
  /* on the page: one row, or three when narrow */
  const cv = $("desk");
  if (NARROW.matches) { const c = fit(cv, 567, 906); c.drawImage(deskCanvas, 0, 0, DW, DH); [1, 2].forEach((i) => c.drawImage(deskCanvas, -i * 566.6, i * 302, DW, DH)); }
  else fit(cv, DW, DH).drawImage(deskCanvas, 0, 0, DW, DH);
}
const clockText = () => `${String(Math.floor(S.room.hour)).padStart(2, "0")}:${S.room.hour % 1 ? "30" : "00"}`;
function deskPress(x, y) {
  const h = HITS.findLast((q) => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]);
  if (!h) return false;
  if (h[4] === "hour") setHour(((Math.atan2(x - 848, 150 - y) / (2 * Math.PI) + 1) % 1) * 24); else act(h[4]);
  return true;
}
function setHour(h) { S.room.hour = clamp(Math.round(((h % 24) + 24) % 24 * 2) / 2, 0, 23.5); redraw("room"); }
function note(line) { S.log.push(`${clockText()}  ${line}`); if (S.log.length > 40) S.log.shift(); redraw("room"); }
function drawRoomView(desk = true) {
  if (desk) { drawDesk(); deskVersion++; }
  drawRoom();
  if (!desk) return;
  const p = PEOPLE[S.who], [u, v] = [p.at[0], p.at[1]];
  const say = `${p.name}, ${p.trade}, sector ${p.sector}: ${v > .5 ? "far" : "near"} side of the relief, ${u < .4 ? "to the left" : u > .6 ? "to the right" : "in the middle"}. ${S.log.length > 3 ? `Log: ${S.log[S.log.length - 1].slice(7)}.` : "Nothing new in the log."}`;
  if ($("roomSay").textContent !== say) $("roomSay").textContent = say;
  $("hour").value = String(S.room.hour); $("hourOut").textContent = clockText();
  $("closer").setAttribute("aria-pressed", String(S.room.near)); pressed("watch", S.who);
}

/* ---------- sound: own synthesis, off by default ---------- */
let audio = null;
function tone(f, len, after = 0) {
  if (!S.sound) return;
  audio = audio || new AudioContext();
  const t = audio.currentTime + after, o = audio.createOscillator(), g = audio.createGain();
  o.type = "triangle"; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len + .05);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .08);
}

/* ---------- commands ---------- */
function open(view) {
  S.view = view;
  for (const v of ["profile", "field", "room"]) { $("view-" + v).hidden = v !== view; const t = $("tab-" + v); t.setAttribute("aria-selected", String(v === view)); t.tabIndex = v === view ? 0 : -1; }
  redraw("profile", "hand", "room");
}
function act(name) {
  const [a, b, c] = String(name).split(":"), k = c === undefined ? Number(b) : Number(c);
  switch (a) {
    case "view": open(b); break;
    case "pick": pick(Number(b)); break;
    case "more": setValue(S.sel, S.draft[S.sel] + 1); break;
    case "less": setValue(S.sel, S.draft[S.sel] - 1); break;
    case "upload": upload(); break;
    case "confirm": if (S.over) upload(); break;
    case "cancelConfirm": case "cancel": cancel(); break;
    case "undo": undo(); break;
    case "radar": S.radar = !S.radar; redraw("profile"); break;
    case "wheel": S.radar = false; redraw("profile"); break;
    case "who": pickPerson(Number(b)); break;
    case "ask": S.question = Number(b); tone(660, .05); redraw("profile"); break;
    case "locate": S.hand.app = "locate"; handDo("find", S.who); open("field"); break;
    case "openProfile": open("profile"); break;
    case "hand": handDo(b, b === "show" ? c : c === undefined ? undefined : k); break;
    case "turn": S.room.turn += Number(b) * .22; redraw("walk"); break;
    case "close": S.room.near = !S.room.near; if (REDUCED.matches) S.room.close = S.room.near ? 1 : 0; redraw("room"); break;
    case "lamp": S.room.lamps[Number(b)] = !S.room.lamps[Number(b)]; tone(900, .03); redraw("room"); break;
    case "cam": S.room.cam = Number(b); tone(560, .03); redraw("room"); break;
    case "sound": S.sound = !S.sound; $("sound").textContent = S.sound ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", String(S.sound)); tone(520, .1); break;
  }
}
const KEYS = {
  profile: { ArrowLeft: () => pick(Math.floor(S.sel / 60) * 60 + (S.sel % 60 + 59) % 60), ArrowRight: () => pick(Math.floor(S.sel / 60) * 60 + (S.sel % 60 + 1) % 60), ArrowUp: "more", ArrowDown: "less", o: () => pick((S.sel + 60) % 120), Enter: () => act(S.over ? "confirm" : "upload"), Escape: "cancel", z: "undo", r: "radar", q: () => act(`ask:${(S.question + 1) % 5}`), p: () => pickPerson((S.who + 1) % 5) },
  field: { Enter: () => (S.hand.app === "locate" ? (S.hand.step === "menu" ? handDo("menu", 0) : S.hand.step === "map" && handDo("mark")) : handDo(S.hand.app)), h: "hand:hold", e: "hand:end", t: "hand:to:1", g: () => (S.hand.step === "map" || S.hand.step === "menu") && handDo("ground"), Escape: () => (S.hand.step === "menu" ? handDo("mark") : handDo("end")) },
  ground: { ArrowLeft: "hand:panX:-1", ArrowRight: "hand:panX:1", ArrowUp: "hand:panY:-1", ArrowDown: "hand:panY:1", "+": "hand:zoom:1", "=": "hand:zoom:1", "-": "hand:zoom:-1", "[": "hand:turnMap:-1", "]": "hand:turnMap:1", i: "hand:tilt:1", k: "hand:tilt:-1", s: () => handDo("sector", S.hand.sector + 1), g: "hand:ground", Escape: "hand:ground" },
  room: { ArrowLeft: "turn:-1", ArrowRight: "turn:1", ArrowUp: () => setHour(S.room.hour + .5), ArrowDown: () => setHour(S.room.hour - .5), c: "close", Enter: "openProfile" },
};
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tab = { F1: "profile", F2: "field", F3: "room" }[e.key], tag = e.target && e.target.tagName, key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (tab) { e.preventDefault(); open(tab); return; }
  if (e.target && e.target.getAttribute && e.target.getAttribute("role") === "tab" && /^Arrow(Left|Right)$/.test(key)) { const l = ["profile", "field", "room"], n = l[(l.indexOf(S.view) + (key === "ArrowRight" ? 1 : 2)) % 3]; e.preventDefault(); open(n); $("tab-" + n).focus(); return; }
  if ((tag === "SELECT" || tag === "INPUT") && key !== "Escape" && !/^[a-z]$/.test(key)) return;
  if (tag === "SELECT" && key !== "Escape") return;
  if ((tag === "BUTTON" || tag === "A") && (key === "Enter" || key === " ")) return;
  if (key === "m") { act("sound"); return; }
  if (S.over && !["Enter", "Escape", "z"].includes(key)) return;
  const map = S.view === "field" && S.hand.app === "ground" ? KEYS.ground : KEYS[S.view];
  let todo = map[key];
  if (/^[1-5]$/.test(key)) todo = S.view === "profile" ? () => pick(MAIN_AT[key - 1]) : S.view === "room" ? `who:${key - 1}` : `hand:find:${key - 1}`;
  if (!todo) return;
  e.preventDefault();
  if (typeof todo === "string") act(todo); else todo();
}

/* ---------- pointer ---------- */
let drag = null;
const where = (svg, e) => { const m = svg.getScreenCTM().inverse(); return [m.a * e.clientX + m.e, m.d * e.clientY + m.f]; };
const spot = (cv, e, w, h) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ } };
function pointers() {
  document.addEventListener("click", (e) => { const t = e.target.closest && e.target.closest("[data-do]"); if (t && !t.closest("canvas") && !(drag && drag.moved)) act(t.getAttribute("data-do")); });
  const w = $("wheel");
  w.addEventListener("pointerdown", (e) => {
    if (S.radar || S.over || (e.target.closest && e.target.closest("[data-do]"))) return;
    const [x, y] = where(w, e), h = wheelHit(x, y);
    if (!h) return;
    pick(h.i); remember(); drag = { kind: "wheel", i: h.i, r: h.r, from: S.draft[h.i], mark: S.history.length, moved: false }; grab(w, e);
  });
  w.addEventListener("pointermove", (e) => { if (!drag || drag.kind !== "wheel") return; const [x, y] = where(w, e), r = Math.hypot(x - CX, y - CY), v = drag.from + Math.round((r - drag.r) / 9); if (v !== S.draft[drag.i]) { drag.moved = true; setValue(drag.i, v, false); } });
  const b = $("bars");
  const pull = (e) => { const [, y] = where(b, e), c = COLS[drag.col], v = clamp(Math.round((c.y1 - y) / c.step + 1), 1, 20); if (v !== S.draft[drag.i]) { drag.moved = true; setValue(drag.i, v, false); } };
  b.addEventListener("pointerdown", (e) => { if (S.over) return; const [x, y] = where(b, e), h = barHit(x, y); pick(h.i); remember(); drag = { kind: "bars", i: h.i, col: MAIN_AT.indexOf(h.i), moved: false }; grab(b, e); pull(e); });
  b.addEventListener("pointermove", (e) => { if (drag && drag.kind === "bars") pull(e); });
  const h = $("hand");
  h.addEventListener("pointerdown", (e) => { if (S.hand.app !== "ground" || (e.target.closest && e.target.closest("[data-do]"))) return; const [x, y] = where(h, e); if (y < 200 || y > 890) return; drag = { kind: "map", x, y, px: S.hand.panX, py: S.hand.panY }; grab(h, e); });
  h.addEventListener("pointermove", (e) => {
    if (drag && drag.kind === "map") { const [x, y] = where(h, e); S.hand.panX = drag.px + (x - drag.x) / S.hand.zoom; S.hand.panY = drag.py + (y - drag.y) / S.hand.zoom; redraw("hand"); return; }
    const t = e.target.closest && e.target.closest("[data-do]"), m = t && /^hand:menu:(\d)/.exec(t.getAttribute("data-do")), hot = m && S.hand.step === "menu" ? Number(m[1]) : null;
    if (hot !== (S.hand.hot ?? null)) { S.hand.hot = hot; redraw("hand"); }
  });
  const room = $("room");
  room.addEventListener("pointerdown", (e) => {
    const [x, y] = spot(room, e, 1024, 576);
    if (!S.room.near && y > 380 && x > 180) { for (const k of [0, 1]) { const [u, v] = toDesk[k](x, y); if (v >= 0 && v <= DH && (k ? u >= 760 && u <= DW : u >= 0 && u < 760)) { deskPress(u, v); return; } } return; }
    drag = { kind: "room", x, turn: S.room.turn }; grab(room, e);
  });
  room.addEventListener("pointermove", (e) => { if (!drag || drag.kind !== "room") return; S.room.turn = drag.turn + (spot(room, e, 1024, 576)[0] - drag.x) / 260; redraw("walk"); });
  const desk = $("desk"), flat = (e) => { if (!NARROW.matches) return spot(desk, e, DW, DH); const [x, y] = spot(desk, e, 567, 906), row = clamp(Math.floor(y / 302), 0, 2); return [x + row * 566.6, y - row * 302]; };
  desk.addEventListener("pointerdown", (e) => { const [x, y] = flat(e); if (Math.hypot(x - 848, y - 150) < 66) { drag = { kind: "hour" }; grab(desk, e); } deskPress(x, y); });
  desk.addEventListener("pointermove", (e) => { if (drag && drag.kind === "hour") { const [x, y] = flat(e); setHour(((Math.atan2(x - 848, 150 - y) / (2 * Math.PI) + 1) % 1) * 24); } });
  const end = () => { if (drag && (drag.kind === "wheel" || drag.kind === "bars") && !drag.moved) S.history.pop(); if (drag) redraw("profile", "walk"); drag = null; };
  window.addEventListener("pointerup", () => setTimeout(end, 0)); window.addEventListener("pointercancel", end);
}

/* ---------- time ---------- */
function step(ms) {
  const dt = ms / 1000, h = S.hand, still = REDUCED.matches;
  S.time += dt;
  let moving = false;
  for (let i = 0; i < 120; i++) { const d = S.draft[i] - S.shown[i]; if (!d) continue; moving = true; S.shown[i] = still || Math.abs(d) < .06 ? S.draft[i] : S.shown[i] + d * Math.min(1, dt * 14); }
  if (moving) redraw("profile");
  if (h.step === "ring" || h.step === "call") {
    const before = Math.floor(h.clock); h.clock += dt;
    if (h.step === "ring" && h.clock >= CALL.ring) { h.step = "call"; h.clock = 0; tone(880, .08); redraw("hand"); }
    if (Math.floor(h.clock) !== before) redraw("hand");
  }
  if (S.view === "room") {
    const to = S.room.near ? 1 : 0;
    if (S.room.close !== to) { S.room.close = still || Math.abs(to - S.room.close) < .01 ? to : S.room.close + (to - S.room.close) * Math.min(1, dt * 5); redraw("walk"); }
    if (!still) { const was = Math.floor(S.room.walk * 4); S.room.walk += dt; if (Math.floor(S.room.walk * 4) !== was) redraw("walk"); }
  }
}
function draw() {
  if (!dirty.size) return;
  const all = dirty.has("all");
  if (S.view === "profile" && (all || dirty.has("profile"))) drawProfile();
  if (S.view === "field" && (all || dirty.has("hand"))) drawHand();
  if (S.view === "room") { if (all || dirty.has("room")) drawRoomView(); else if (dirty.has("walk")) drawRoomView(false); }
  dirty.clear();
}

/* ---------- start ---------- */
const button = (a, t) => `<button type="button" data-do="${a}" aria-pressed="false">${esc(t)}</button>`;
$("questions").innerHTML = QUESTIONS.map((q, i) => button(`ask:${i}`, q.short)).join("");
$("people").innerHTML = $("watch").innerHTML = PEOPLE.map((p, i) => button(`who:${i}`, p.name)).join("");
$("findPeople").innerHTML = PEOPLE.map((p, i) => button(`hand:find:${i}`, p.name)).join("");
$("trait").innerHTML = `<optgroup label="Main traits">${MAIN_AT.map((i) => `<option value="${i}">${NAMES[i]}</option>`).join("")}</optgroup>` + [0, 1].map((r) => `<optgroup label="${r ? "Inner" : "Outer"} ring">${NAMES.map((n, i) => (ringOf(i) === r && !MAIN_AT.includes(i) ? `<option value="${i}">${n}</option>` : "")).join("")}</optgroup>`).join("");
$("trait").addEventListener("change", (e) => pick(Number(e.target.value)));
$("value").addEventListener("input", (e) => setValue(S.sel, Number(e.target.value)));
$("hour").addEventListener("input", (e) => setHour(Number(e.target.value)));
document.addEventListener("keydown", onKey);
pointers();
const everything = () => { dirty.add("all"); };
window.addEventListener("resize", everything); NARROW.addEventListener("change", everything);
if (document.fonts) document.fonts.ready.then(everything);
open("profile");

let running = true, last = 0;
function frame(t) { if (running) { step(Math.min(100, t - last)); draw(); } last = t; requestAnimationFrame(frame); }
draw();
requestAnimationFrame(frame);
window.ARGILA = { S, act, step, draw, hold: () => { running = false; }, answerFor, pending, risk, shift, wheelHit, barHit, vitals, deskPress, toRoom, toDesk, contours, wheelSvg, radarSvg, barsSvg, handSvg, NAMES, MAIN_AT, RADAR_AT, HITS, LIMIT, redraw };
