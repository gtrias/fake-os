"use strict";
/* PENYAL — the page: puts the drawings of art.js on the stage, shows the state of the
   machine (talk.js) on them, and listens to the visitor.
   window.PENYAL is for tests and captures, not part of the interface. */

const $ = (id) => document.getElementById(id);
const VIEWS = ["room", "station", "map", "eye", "voice", "lamps"];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(pointer: coarse)");  /* a phone or a tablet: focus opens a keyboard over the page */
const narrow = matchMedia("(max-width: 760px)");

let mind = makeMind();
let view = "room", phase = "", frozen = false;
const seen = new Set();

/* ---------- pictures ---------- */
$("view-room").innerHTML = drawRoom();
$("view-station").innerHTML = drawStation("sta", "PENYAL") + drawStation("stb", "ESCULL");
$("view-map").innerHTML = drawMap();
$("view-eye").innerHTML = drawEye();
$("view-voice").innerHTML = drawVoice();
$("view-lamps").innerHTML = drawLamps();

/* On a narrow screen each picture moves closer to the part that speaks. */
const CLOSE = {
  "room-svg": ["0 0 1021 434", "280 168 302 266"], sta: ["0 0 790 640", "126 96 504 420"], stb: ["0 0 790 640", "126 96 504 420"],
  "eye-svg": ["0 0 1021 434", "150 0 560 434"], "voice-svg": ["0 0 1021 434", "70 60 480 374"], "lamps-svg": ["0 0 440 250", "0 0 440 250"],
};
function frame() {
  for (const [id, boxes] of Object.entries(CLOSE)) {
    const box = boxes[narrow.matches ? 1 : 0], [, , w, h] = box.split(" ");
    $(id).setAttribute("viewBox", box); $(id).style.setProperty("--ratio", w / h);
  }
}

/* ---------- sound: own synthesis, off until asked for ---------- */
let audio = null, soundOn = false;
function burst(at, freq, long, gain, type = "square") {
  const o = audio.createOscillator(), g = audio.createGain(), f = audio.createBiquadFilter();
  o.type = type; o.frequency.value = freq; f.type = "bandpass"; f.frequency.value = freq * 2.2; f.Q.value = 1.5;
  g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(.0001, at + long);
  o.connect(f); f.connect(g); g.connect(audio.destination); o.start(at); o.stop(at + long + .02);
}
function clatter(text) { /* a teleprinter: one knock a letter */
  if (!soundOn) return;
  [...text].forEach((ch, i) => burst(audio.currentTime + i * .062, 95 + ch.charCodeAt(0) % 9 * 14, .035, ch === " " ? .03 : .16));
}
function murmur(text) { /* a metal voice: a low saw through a ring of a fixed tone; no words */
  if (!soundOn) return;
  [...text].forEach((ch, i) => {
    if (/[ .?=]/.test(ch)) return;
    const t = audio.currentTime + i * .085, code = ch.charCodeAt(0);
    const o = audio.createOscillator(), ring = audio.createOscillator(), m = audio.createGain(), f = audio.createBiquadFilter(), g = audio.createGain();
    o.type = "sawtooth"; o.frequency.value = 82 + code % 5 * 3; ring.frequency.value = 47; m.gain.value = 0;
    f.type = "bandpass"; f.Q.value = 5; f.frequency.value = "AEIOU".includes(ch) ? { A: 760, E: 520, I: 330, O: 480, U: 300 }[ch] * 1.6 : 1200 + code % 7 * 160;
    g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.001, t + .1);
    o.connect(m); ring.connect(m.gain); m.connect(f); f.connect(g); g.connect(audio.destination);
    for (const x of [o, ring]) { x.start(t); x.stop(t + .12); }
  });
}
const relayClick = () => { if (soundOn) burst(audio.currentTime, 160, .05, .22); };
$("sound").addEventListener("click", () => {
  soundOn = !soundOn;
  if (soundOn) { audio ??= new AudioContext(); audio.resume(); }
  $("sound").setAttribute("aria-pressed", String(soundOn));
  if (soundOn) relayClick();
});

/* ---------- sign: the lines run in from the right and stop in the middle ---------- */
let shift = 0;
function paintSign() {
  const dots = mind.S.sign.flatMap((line, i) => lampDots(line, i, shift));
  const d = signPath(dots);
  $("sign-lit").setAttribute("d", d); $("sign-glow").setAttribute("d", d);
}

/* ---------- station glass ---------- */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function wrap(text, max = 12) {
  const rows = [""];
  for (const word of text.split(" ").filter(Boolean)) {
    if (rows.at(-1) && (rows.at(-1) + " " + word).length > max) rows.push(word);
    else rows[rows.length - 1] = (rows.at(-1) + " " + word).trim();
  }
  return rows;
}
const rough = (s) => [...s].reduce((w, c) => w + (c === SIGN ? .8 : /[IJ.:' ]/.test(c) ? .34 : /[MW]/.test(c) ? .84 : .62), 0);
/* Up to three lines as in the frame: capitals 36 high, 61 from line to line. More lines: smaller. */
function glass(rows) {
  const n = Math.max(3, rows.length), size = Math.min(51, 214 / n / 1.12, (rows.length <= 3 ? 294 : 276) / Math.max(...rows.map(rough), 1));
  const step = rows.length <= 3 ? 61 : 226 / n, top = rows.length <= 3 ? 217 : 152 + step * .78;
  const x = rows.length <= 3 ? 225 : 228;
  return rows.map((r, i) => `<text x="${x}" y="${(top + i * step).toFixed(1)}" style="font-size:${size.toFixed(1)}px"${size < 34 ? ' class="small"' : ""}>${esc(r).replaceAll(SIGN, `<tspan class="sign" dx=".14em">${SIGN}</tspan><tspan dx=".14em">\u200b</tspan>`)}</text>`).join("");
}
function paintStations() {
  const S = mind.S, words = S.sign.flatMap((l) => wrap(l)).filter(Boolean), sums = S.phase === "tongue";
  const depth = [3, 3, 4, 5, 6, 6 + (S.round >> 2)][S.level];
  const pair = Boolean(S.road) && S.phase !== "alone" && S.phase !== "asked";
  const cutOff = pair && !mind.linked() && !["count"].includes(S.phase) && S.end !== "third" && S.end !== "voice" && S.end !== "rock";
  $("stb").style.display = pair ? "" : "none"; $("view-station").classList.toggle("pair", pair);
  const show = (id, html) => { if ($(id).dataset.now !== html) { $(id).dataset.now = html; $(id).innerHTML = html; } };
  show("sta-text", glass(sums ? S.left.slice(-depth) : words));
  show("stb-text", sums ? glass(S.right.slice(-depth)) : cutOff ? glass(S.right.slice(-1)) : glass(words));
  const paper = (list) => list.slice(-6).map((t, i, all) => `<text x="212" y="${537 + (6 - all.length + i) * 19}">${esc(t.slice(0, 30))}</text>`).join("");
  show("sta-paper", paper(S.log.slice(-6).flatMap(([who, t]) => wrap((who === "YOU" ? "> " : "") + t.toUpperCase(), 30))));
  show("stb-paper", paper(S.right));
  show("room-glass", words.slice(0, 4).map((w, i) => `<rect x="425" y="${377 + i * 5}" width="${Math.min(33, w.length * 2.4)}" height="2.4"/>`).join(""));
}

/* ---------- map ---------- */
const CLOCKS = [["RIF", -9], ["COL", -6], ["ILL", -3], ["UTC", 0], ["MAR", 3], ["PAS", 6], ["ESC", 9]];
let lit = "";
function paintMap() {
  const S = mind.S, now = S.tubes.join();
  if (now !== lit) {
    lit = now;
    for (const k of Object.keys(MAP.tubes)) for (const p of ["tube", "halo"]) $(`${p}-${k}`).classList.toggle("on", S.tubes.includes(k));
    if (view === "map") relayClick();
  }
  const idle = !["alone", "asked", "search"].includes(S.phase);
  for (const r of ROADS) {
    const el = $(`relay-${r.relay}`);
    el.setAttribute("aria-pressed", String(S.closed.has(r.relay)));
    el.classList.toggle("idle", idle); el.setAttribute("aria-disabled", String(idle));
  }
  $("strike").toggleAttribute("hidden", !(S.phase === "count" || S.end === "rock"));
  $("strike").classList.toggle("done", S.end === "rock");
}
function paintClocks() {
  const d = new Date(), two = (n) => String(n).padStart(2, "0");
  CLOCKS.forEach(([name, off], i) => $(`clock-${i}`).setAttribute("d", lampPath(name, name.length < 4 ? 8 : 0, 0, 2.6, 1.45) + (off ? lampPath(two((d.getUTCHours() + off + 24) % 24) + two(d.getUTCMinutes()), 0, 23, 2.6, 1.45) : "")));
  $("clock-z").setAttribute("d", lampPath(two(d.getUTCHours()) + two(d.getUTCMinutes()) + two(d.getUTCSeconds()), 0, 0, 2));
}

/* ---------- eye ---------- */
const eye = { x: 515, y: 217, r: 214, to: null, on: false };
function aim(x, y, r = eye.r) {
  eye.to = { x: Math.max(0, Math.min(1021, x)), y: Math.max(0, Math.min(434, y)), r: Math.max(40, Math.min(214, r)) };
  eye.on = true;
  if (calm.matches || frozen) { Object.assign(eye, eye.to); eye.to = null; }
  paintEye();
}
function paintEye() {
  $("eye-hole").setAttribute("cx", eye.x.toFixed(1)); $("eye-hole").setAttribute("cy", eye.y.toFixed(1));
  $("eye-hole").setAttribute("rx", eye.r.toFixed(1)); $("eye-hole").setAttribute("ry", (eye.r * .895).toFixed(1));
  document.querySelector(".veil")?.classList.toggle("off", !eye.on);
}
function stepEye() {
  if (!eye.to) return;
  for (const k of ["x", "y", "r"]) eye[k] += (eye.to[k] - eye[k]) * .22;
  if (Math.abs(eye.x - eye.to.x) + Math.abs(eye.y - eye.to.y) + Math.abs(eye.r - eye.to.r) < 1) { Object.assign(eye, eye.to); eye.to = null; }
  paintEye();
}
function look(id) { const [x, y, r] = SPOTS[id]; aim(x, y, r); mind.look(id); paint(); }
function nearest(x, y) {
  const [id] = Object.entries(SPOTS).map(([k, [sx, sy, r]]) => [k, Math.hypot(sx - x, sy - y) / r]).sort((a, b) => a[1] - b[1])[0];
  return id;
}

/* ---------- lamps ---------- */
const sw = [false, false];
let beat = 0;
function paintLamps() {
  const S = mind.S, up = mind.linked() || S.phase === "search";
  if (up) sw[0] = sw[1] = true; else if (sw[0] && sw[1]) sw[0] = sw[1] = false;
  for (let n = 0; n < 2; n++) {
    $(`switch-${n}`).setAttribute("aria-checked", String(sw[n]));
    let any = 0;
    CAPS.forEach((c, i) => {
      const k = n * 13 + i;
      let on = true;
      if (S.phase === "count" || S.end === "rock") on = k < S.lamps;
      else if (up) on = (k * 7 + beat * (k % 5 + 1)) % 9 < 6;
      const hue = S.phase === "count" && !c ? "#ffdf9c" : (on ? HUE : HUE_OFF)[c];
      const fill = on ? hue : S.phase === "count" || S.end === "rock" ? "#3d342c" : HUE_OFF[c];
      any += on;
      $(`cap-${n}-${i}`).setAttribute("fill", fill);
    });
    $(`cap-glow-${n}`).setAttribute("opacity", (any / 13).toFixed(2));
  }
}
function flip(n) {
  const up = mind.linked() || mind.S.phase === "search";
  if (mind.S.phase === "end") return;
  sw[n] = !sw[n]; relayClick();
  if (up && !sw[n]) mind.cut();
  else if (!up && sw[0] && sw[1]) mind.open();
  paint();
}

/* ---------- dock ---------- */
let turn = -1, movesKey = "";
function paintDock() {
  const S = mind.S;
  const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  put("title", S.end ? `${ENDS[S.end][0]} · end ${seen.size} of 5` : "You hold the line");
  put("goal", mind.goal());
  put("note", S.note);
  const moves = mind.moves();
  if (S.end) moves.push(["Start again", restart]);
  if (view === "eye" && eye.on) moves.push(["See the whole room", () => { eye.on = false; paintEye(); }]);
  if (view === "voice") moves.push(["Say it again", () => { mind.S.turn++; }]);
  const key = moves.map((m) => m[0]).join("|");
  if (key !== movesKey) {
    movesKey = key;
    const had = $("moves").contains?.(document.activeElement);
    $("moves").replaceChildren(...moves.map(([label], i) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = label;
      b.addEventListener("click", () => {
        const all = [...mind.moves()];
        if (mind.S.end) all.push(["Start again", restart]);
        (all.find((m) => m[0] === label) ?? moves[i])[1](); paint();
      });
      return b;
    }));
    if (had) (touch.matches ? $("moves").firstElementChild : $("field"))?.focus({ preventScroll: true });
  }
  if (turn !== S.turn) { /* a new message: sign, dock, sound */
    turn = S.turn;
    const text = S.sign.join(" ").trim();
    put("who", S.log.length ? (S.log.findLast(([w]) => w !== "YOU")?.[0] ?? "PENYAL") : "PENYAL");
    put("said", text);
    shift = calm.matches || frozen ? 0 : COLS * 6;
    if (view === "voice") {
      murmur(text);
      $("view-voice").classList.add("talking");
      setTimeout(() => $("view-voice").classList.remove("talking"), text.length * 85);
    } else clatter(text);
    paintSign();
  }
}

/* The page goes to the screen where the next thing happens. The visitor can always leave it. */
const FOLLOW = { search: "map", tongue: "station", joined: "room", cut: "station", count: "lamps" };
const FOLLOW_END = { quiet: "room", voice: "voice", third: "station", rock: "map", down: "lamps" };
function paint() {
  const S = mind.S;
  S.calm = calm.matches;
  if (S.phase !== phase) {
    phase = S.phase;
    if (S.end) seen.add(S.end);
    const to = S.end ? FOLLOW_END[S.end] : FOLLOW[phase];
    if (to && !frozen) open(to);
    $("field").disabled = S.end === "voice";
  }
  paintDock(); paintStations(); paintMap(); paintLamps();
}
function open(name) {
  view = name;
  for (const v of VIEWS) { $(`view-${v}`).hidden = v !== name; $(`tab-${v}`).setAttribute("aria-selected", String(v === name)); }
  if (name === "map") { const box = $("view-map"); box.scrollLeft = (box.scrollWidth - box.clientWidth) * .55; }
  if (!frozen) paintDock();
}
function restart() {
  mind = makeMind(); phase = "alone"; turn = -1; lit = "?"; eye.on = false; paintEye();
  $("field").disabled = false; open("room"); paint(); ready();
}

/* ---------- the visitor ---------- */
/* The field waits for the visitor. Not where the finger is the pointer: a keyboard would cover the page. */
function ready() { if (!touch.matches) $("field").focus({ preventScroll: true }); }
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("field").value; $("field").value = "";
  mind.hear(text); paint();
});
VIEWS.forEach((v) => $(`tab-${v}`).addEventListener("click", () => open(v)));
/* A drawn thing acts like a button: click, Enter or Space. */
function press(id, act) {
  $(id).addEventListener("click", (e) => { e.stopPropagation(); act(); });
  $(id).addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); act(); } });
}
press("hot-sign", () => { mind.S.turn++; paint(); });
press("hot-station", () => open("station"));
press("hot-map", () => open("map"));
for (const r of ROADS) press(`relay-${r.relay}`, () => { mind.toggle(r.relay); paint(); });
for (const k of Object.keys(SPOTS)) press(`spot-${k}`, () => look(k));
for (const n of [0, 1]) {
  press(`switch-${n}`, () => flip(n));
  CAPS.forEach((c, i) => $(`key-${n}-${i}`).addEventListener("click", () => { $(`key-${n}-${i}`).classList.toggle("down"); relayClick(); }));
}
const toPicture = (e) => {
  const m = $("eye-svg").getScreenCTM().inverse(); return [m.a * e.clientX + m.e, m.d * e.clientY + m.f];
};
$("eye-svg").addEventListener("pointermove", (e) => { const [x, y] = toPicture(e); aim(x, y, SPOTS[nearest(x, y)][2]); });
$("eye-svg").addEventListener("click", (e) => look(nearest(...toPicture(e))));
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const field = $("field"), inField = e.target === field;
  if (inField && e.key === "Escape") return field.blur();
  if (inField && field.value) return;
  if (e.key === "/" && !inField) { e.preventDefault(); return field.focus(); }
  /* 1-6 change the screen while nothing is written. With a sum open, a figure is the start of an answer. */
  if (/^[1-6]$/.test(e.key) && !mind.S.ask && !field.value) { e.preventDefault(); return open(VIEWS[e.key - 1]); }
  const eyeKey = view === "eye" && /^[-+=]$/.test(e.key);
  /* The key goes on to whatever has the focus after this, so the letter is written in the field. */
  if (!eyeKey && !inField && !field.disabled && (e.key === "Dead" || (e.key.length === 1 && e.key !== " "))) return field.focus({ preventScroll: true });
  if (view !== "eye") return;
  if (eyeKey) e.preventDefault();
  const move = { ArrowLeft: [-34, 0], ArrowRight: [34, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] }[e.key], from = eye.to ?? eye;
  if (move) { e.preventDefault(); aim(from.x + move[0], from.y + move[1], Math.min(from.r, 110)); }
  else if (e.key === "+" || e.key === "=") aim(from.x, from.y, from.r + 20);
  else if (e.key === "-") aim(from.x, from.y, from.r - 20);
  else if (e.key === "Enter" && (inField || e.target === document.body)) { e.preventDefault(); look(nearest(from.x, from.y)); }
});
narrow.addEventListener("change", frame);

/* ---------- clock ---------- */
let last = 0, beatAt = 0;
function loop(now) {
  const dt = Math.min(250, now - last); last = now;
  if (frozen || document.hidden) return;
  mind.tick(dt);
  if (shift > 0) { shift = Math.max(0, shift - 4); paintSign(); }
  stepEye();
  if (now - beatAt > (calm.matches ? 4000 : 700)) { beatAt = now; beat++; paintClocks(); }
  paint();
}
frame(); paintClocks(); paintEye(); paint(); ready();
setInterval(() => loop(performance.now()), 40);

window.PENYAL = {
  get mind() { return mind; }, open, look, flip, aim, restart, paint, eye,
  /* Stops the clock and shows one state. */
  hold(name, change = () => {}) { frozen = true; change(mind.S, mind); phase = mind.S.phase; mind.S.turn++; shift = 0; open(name); paint(); paintSign(); paintEye(); },
};
