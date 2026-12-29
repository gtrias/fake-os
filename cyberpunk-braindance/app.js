"use strict";
/* CALITJA — tribute to the recording editor and the code matrix of a 2020 game.
   Layout, colours, order of the picks, clock and speeds come from the frames in
   refs/ and from the dossier (A-); story, names, texts and clues are our own.
   No requests, no dependencies. window.CALITJA.* are hooks for the tests and
   the captures, not game UI. */

const $ = (id) => document.getElementById(id);
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const LAYERS = ["visual", "thermal", "audio"], END = SCENE.END;
const INK = { visual: "#f8d04a", thermal: "#30f8f0", audio: "#38f89a" };
const THIN = { visual: "#a87a2c", thermal: "#2c7f86", audio: "#24905a" };
const WIDE = { visual: "#8f7230", thermal: "#2f8784", audio: "#2c9c68" };
const put = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
const press = (id, on) => $(id).setAttribute("aria-pressed", String(on));
const limit = (v, a, b) => Math.min(b, Math.max(a, v));
let view = "editor";

/* ---------- sound: own synthesis, off by default ---------- */
let audio = null, sound = false;
function blip(freq, length = 0.06, type = "square", volume = 0.04) {
  if (!sound) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + length);
}

/* ============ S1. The recording editor ============ */
const E = {
  t: 0, run: "pause", layer: "visual", playback: false, found: [], shown: null, scan: null, since: 0, help: false, list: false,
  cam: { x: 0.15, y: 1.62, z: 2.35, yaw: 0, pitch: -0.03 }, tear: 0, pulse: 0, load: 1, unlocked: false, said: 0, dirty: true,
};
/* The recorder sat still, up on the sacks (own story). */
const SEAT = { x: -1.9, y: 1.75, z: 2.2, yaw: 0.42, pitch: -0.1 };
const held = new Set();   /* keys and buttons that are down */
let narrow = false, drag = null;
const clueOf = (id) => SCENE.CLUES.find((c) => c.id === id);
const inTime = (c) => E.t >= c.from && E.t <= c.to;
/* a clue can be scanned in its own layer, inside its hatched section (A-) */
const ready = () => E.playback ? [] : SCENE.CLUES.filter((c) => c.layer === E.layer && inTime(c) && !E.found.includes(c.id));
const mmss = (t) => String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(Math.floor(t % 60)).padStart(2, "0");
const guide = (text) => { $("guide").innerHTML = text ? `<b>Bru:</b> ${text}` : ""; E.said = 7; };

/* ---- timeline: three tracks that sag 10 px in the middle (A-) ---- */
const BASE = { visual: 46, thermal: 63, audio: 80.5 };   /* height at the ends, from the top of the strip */
const X0 = 29;
const across = () => narrow ? 600 : 1036;
const sag = (u) => 10 * (1 - (2 * u - 1) ** 2);
const tx = (u) => X0 + u * (across() - X0);
const curve = (base, a, b) => Array.from({ length: 13 }, (_, i) => {
  const u = a + (b - a) * i / 12;
  return `${i ? "L" : "M"}${tx(u).toFixed(1)} ${(base + sag(u)).toFixed(1)}`;
}).join("");
const GLYPH = {
  visual: '<path d="M4 7.5Q12 0 20 7.5Q12 15 4 7.5Z"/><circle cx="12" cy="7.5" r="2"/>',
  thermal: '<path d="M7 3q-3 3 0 5t0 5M13 3q-3 3 0 5t0 5M19 3q-3 3 0 5t0 5"/>',
  audio: '<path d="M4 6v3M7.5 5v5M11 2.5v10M14 4v7M17 5.5v4M20.5 6.5v2"/>',
};
/* the hatched sections of a layer, and the solid ones where two cross */
function sections(layer, found = E.found) {
  const cuts = SCENE.CLUES.filter((c) => c.layer === layer && !found.includes(c.id)).map((c) => [c.from, c.to]).sort((a, b) => a[0] - b[0]);
  const cross = [];
  cuts.forEach(([a, b], i) => cuts.slice(i + 1).forEach(([p, q]) => { if (Math.max(a, p) < Math.min(b, q)) cross.push([Math.max(a, p), Math.min(b, q)]); }));
  return { cuts, cross };
}
function tracks(layer, found, key = "") {
  const W = across();
  let s = "<defs>" + LAYERS.map((l) => `<pattern id="${key}h-${l}" width="8.5" height="9" patternUnits="userSpaceOnUse" patternTransform="skewX(-45)"><rect width="5.3" height="9" fill="${INK[l]}"/></pattern>`).join("")
    + `<linearGradient id="${key}in" gradientUnits="userSpaceOnUse" x1="${X0}" x2="${X0 + 170}"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>`
    + `<mask id="${key}fade" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="160"><rect width="${W}" height="160" fill="url(#${key}in)"/></mask></defs>`;
  LAYERS.forEach((l, i) => {
    const on = l === layer, h = on ? 9 : 5, gap = 5 / (W - X0);
    s += `<g transform="translate(0 ${38 + i * 17})" fill="none" stroke="#11150e" stroke-width="1.6"><rect width="24" height="15" fill="${on ? INK[l] : THIN[l]}" stroke="none"/>${GLYPH[l]}</g>`;
    s += `<path d="${curve(BASE[l], 0, 1)}" fill="none" stroke="${on ? WIDE[l] : THIN[l]}" stroke-width="${on ? 8 : 1.6}" mask="url(#${key}fade)"/>`;
    const { cuts, cross } = sections(l, found);
    for (const [a, b] of cuts) {
      const d = curve(BASE[l], a / END + gap, b / END - gap);
      s += `<path d="${d}" fill="none" stroke="#0b1418" stroke-width="${h}"/><path d="${d}" fill="none" stroke="url(#${key}h-${l})" stroke-width="${h}"/>`;
      for (const u of [a / END, b / END]) s += `<path d="M${tx(u).toFixed(1)} ${(BASE[l] + sag(u) - h * 0.9).toFixed(1)}v${(h * 1.8).toFixed(1)}" stroke="${INK[l]}" stroke-width="1.6"/>`;
    }
    for (const [a, b] of cross) s += `<path d="${curve(BASE[l], a / END, b / END)}" fill="none" stroke="${INK[l]}" stroke-width="${h}"/>`;
  });
  return s;
}
/* two bars in pause, two arrows in play, as in p4_30_30 and p4_29_06 (A-); the
   arrows to the left are inferred (I) */
const SIGN = {
  pause: "M-6 0h4.5v11h-4.5ZM1.5 0h4.5v11h-4.5Z",
  play: "M-7 0l6.5 5.5-6.5 5.5ZM.5 0l6.5 5.5-6.5 5.5Z",
  rew: "M7 0l-6.5 5.5 6.5 5.5ZM-.5 0l-6.5 5.5 6.5 5.5Z",
};
function drawTrack() {
  const ink = INK[E.layer];
  $("track").setAttribute("viewBox", `0 0 ${narrow ? 608 : 1048} 160`);
  $("track").innerHTML = tracks(E.layer, E.found) + `<g id="head"><path d="M0 32V115" stroke="#e24a55" stroke-width="2.2"/><path id="sign" transform="translate(0 14)" fill="${ink}"/>
    <circle id="bead" r="4.5" fill="none" stroke="${ink}" stroke-width="2.2"/><path d="M0 116L9 125V129H-9V125Z" fill="${ink}"/>
    <path d="M-21.5 134V152H21.5V134" fill="#0b0b10" stroke="#e24a55" stroke-width="2.2"/><text id="stamp" y="149" text-anchor="middle" fill="#b4babc"></text></g>`;
}
function drawHead() {
  const u = E.t / END;
  $("head").setAttribute("transform", `translate(${tx(u).toFixed(2)} ${(sag(u) - 6).toFixed(2)})`);
  $("bead").setAttribute("cy", BASE[E.layer] + 6);
  $("sign").setAttribute("d", SIGN[E.run === "ff" ? "play" : E.run]);
  put("stamp", mmss(E.t));
  $("time").setAttribute("aria-valuenow", String(Math.floor(E.t)));
  $("time").setAttribute("aria-valuetext", mmss(E.t));
}

/* ---- panels ---- */
function goal() {
  if (E.found.length === SCENE.CLUES.length) return "Oda has the starter. It is in her bag.";
  if (!E.t && !E.found.length) return "Play the recording.";
  const l = LAYERS.find((k) => SCENE.CLUES.some((c) => c.layer === k && !E.found.includes(c.id))), all = SCENE.CLUES.filter((c) => c.layer === l);
  return `Scan the ${l} clues: ${all.filter((c) => E.found.includes(c.id)).length} of ${all.length}.`;
}
function drawPanels() {
  const c = E.shown && clueOf(E.shown);
  $("editor").dataset.layer = E.layer;
  put("layer", E.layer.toUpperCase()); put("goal", goal());
  $("extra").hidden = !E.found.includes("phone") || E.unlocked;
  $("help").hidden = !E.help; put("help-word", E.help ? "Close help" : "Help");
  press("playback", E.playback); press("tab-data", !E.list); press("tab-clues", E.list);
  $("data").hidden = !(c || E.list) || E.help;
  $("sheet").hidden = E.list || !c; $("clues").hidden = !E.list;
  $("cam").hidden = !c?.camera || E.list || E.help;
  if (c) {
    put("d-name", c.name); put("d-note", E.unlocked && c.open || c.note);
    put("d-layer", c.layer.toUpperCase()); put("d-kind", c.kind);
  }
  $("clues").innerHTML = SCENE.CLUES.map((q) => `<li>${E.found.includes(q.id) ? `<button type="button" data-clue="${q.id}">${q.name}</button>` : `${q.layer} clue, not found`}</li>`).join("");
}
function refresh() { drawTrack(); drawHead(); drawPanels(); E.dirty = true; }

/* ---- actions ---- */
const tear = () => { E.tear = calm.matches ? 0 : 0.12; };
function setLayer(l) {
  if (E.playback || l === E.layer) return;
  E.layer = l; E.scan = null; E.shown = null; tear();
  blip(300 + 120 * LAYERS.indexOf(l)); refresh();
}
function seek(t) { E.t = limit(t, 0, END); E.scan = null; E.dirty = true; put("goal", goal()); drawHead(); }
function play() {
  if (E.run === "pause") { if (E.t >= END) seek(0); E.run = "play"; } else E.run = "pause";
  blip(E.run === "play" ? 520 : 390); refresh();
}
const HOLDS = { f: "scan", e: "ff", q: "rew", r: "restart" };
function holdOn(what) {
  if (held.has(what)) return;
  held.add(what); E.since = 0; $("hold-" + what).classList.toggle("held", true);
  if (what === "scan") aimAtClue();
}
function holdOff(what) {
  if (!held.delete(what)) return;
  $("hold-" + what).classList.toggle("held", false);
  if (what === "scan") { E.scan = null; E.dirty = true; }
  if (E.run === "ff" || E.run === "rew") E.run = "pause";
  drawHead();
}
function release() {
  for (const h of Object.values(HOLDS)) holdOff(h);
  if (E.scan) { E.scan = null; E.dirty = true; }
  drag = null;
}
const offCentre = (c) => { const p = SCENE.project(c.where(SCENE.world(E.t)), E.cam); return p.z > 0 ? Math.hypot(p.x - 0.5, p.y - 0.5) : 9; };
function aimAtClue() {
  if (E.playback) return guide("Playback has no scan. Leave Playback Mode (V) first.");
  const c = ready().sort((a, b) => offCentre(a) - offCentre(b))[0];
  if (c) { E.scan = { id: c.id, k: 0, touch: false }; return; }
  const other = SCENE.CLUES.find((q) => inTime(q) && !E.found.includes(q.id));
  guide(other ? `Nothing to scan in this layer now. Try the ${other.layer} layer.` : "Nothing here. Move the playhead into a hatched section.");
}
function discover(id) {
  if (E.found.includes(id)) return;
  release();
  E.found.push(id); E.shown = id; E.list = false; E.load = calm.matches ? 1 : 0;
  blip(880, 0.1); blip(1320, 0.16, "sine");
  if (E.found.length === SCENE.CLUES.length) guide("That is all of it. She took the starter while he saved a tray that was fine.");
  else guide(id === "phone" && !E.unlocked ? "The message is locked. Open it in the Lock screen (F2)." : "");
  refresh();
}
function togglePlayback() {
  E.playback = !E.playback; E.scan = null; E.shown = null; tear();
  guide(E.playback ? "This is how it was recorded, from the flour sacks." : ""); refresh();
}
function look(yaw, pitch, x = 0, z = 0) {
  const c = E.cam;
  c.yaw += yaw; c.pitch = limit(c.pitch + pitch, -0.9, 0.7); c.x = limit(c.x + x, -4.6, 4.6); c.z = limit(c.z + z, 0.3, 8.2); E.dirty = true;
}

/* one step of the recording; dt in seconds */
function stepEditor(dt) {
  if (E.said > 0 && E.run !== "pause" && (E.said -= dt) <= 0) $("guide").innerHTML = "";
  E.since += dt;
  if (held.has("restart") && E.since > 0.35) { holdOff("restart"); E.run = "pause"; tear(); seek(0); refresh(); }   /* under a second (A-) */
  if (held.has("ff")) E.run = "ff"; else if (held.has("rew")) E.run = "rew";
  /* 1x; about 2x forward; backwards it speeds up, ten seconds in 4.5 (A-) */
  const v = { pause: 0, play: 1, ff: 2, rew: -(1 + 0.54 * E.since) }[E.run];
  if (v) {
    E.t = limit(E.t + v * dt, 0, END); E.dirty = true; put("goal", goal());
    if (E.t >= END && v > 0) { holdOff("ff"); E.run = "pause"; guide("End of the memory. Hold Rewind (Q) or Restart (R)."); }
  }
  if (!E.playback) {
    const pair = (a, b) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0), x = pair("d", "a"), z = pair("w", "s"), yaw = pair("ArrowRight", "ArrowLeft"), pitch = pair("ArrowUp", "ArrowDown");
    const go = 1.8 * dt, c = Math.cos(E.cam.yaw), s = Math.sin(E.cam.yaw);
    if (x || z || yaw || pitch) look(yaw * 1.3 * dt, pitch * dt, (x * c + z * s) * go, (z * c - x * s) * go);
  }
  if (E.scan) scanStep(dt);
  $("ring").style.setProperty("stroke-dasharray", `${E.scan ? Math.round(E.scan.k * 100) : 0} 100`);
  if (E.load < 1 || $("cam-load").hidden === false) {
    E.load = Math.min(1, E.load + dt / 1.3);
    $("cam").classList.toggle("wait", E.load < 1); $("cam-load").hidden = E.load >= 1;
    put("cam-n", Math.round(E.load * 100) + "%"); $("cam-bar").style.setProperty("width", Math.round(E.load * 100) + "%");
  }
  if (E.tear > 0) { E.tear -= dt; E.dirty = true; }
  if (E.layer === "audio" && !E.playback && !calm.matches) { E.pulse += dt; E.dirty = true; }
  drawHead();
}
/* F turns the view to the clue first; holding the marker scans at once. The
   length of a scan is our choice: no frame shows it. */
const SCAN = 1.5;
function scanStep(dt) {
  const c = clueOf(E.scan.id);
  E.dirty = true;
  if (!ready().includes(c)) { E.scan = null; return; }
  const p = c.where(SCENE.world(E.t)), dx = p[0] - E.cam.x, dy = p[1] - E.cam.y, dz = p[2] - E.cam.z, a = Math.atan2(dx, dz) - E.cam.yaw;
  const yaw = Math.atan2(Math.sin(a), Math.cos(a)), pitch = Math.atan2(dy, Math.hypot(dx, dz)) - E.cam.pitch, k = calm.matches ? 1 : Math.min(1, dt * 6);
  if (!E.scan.touch) look(yaw * k, pitch * k);
  if (E.scan.touch || Math.hypot(yaw, pitch) < 0.12) E.scan.k += dt / SCAN;
  if (E.scan.k >= 1) discover(c.id);
}

/* ---- picture, markers and speech ---- */
let ctx = null, marked = "";
const MARK = '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M13 5H31L39 13V31L31 39H13L5 31V13Z"/><path d="M13 22H31M22 13V31"/></svg>';
function draw() {
  E.dirty = false;
  const canvas = $("view"), cam = E.playback ? SEAT : E.cam, paint = {}, open = ready(), shown = E.shown && !E.playback ? clueOf(E.shown) : null;
  ctx ??= canvas.getContext("2d", { alpha: false });
  for (const c of open) if (SCENE.tags[c.id]) paint[SCENE.tags[c.id]] = 0xff40c8f0;       /* yellow: can be scanned (A-) */
  if (shown && SCENE.tags[shown.id]) paint[SCENE.tags[shown.id]] = 0xffe6b4b8;             /* lilac: scanned (A-, p4_33_40) */
  const w = SCENE.render(ctx, E.t, cam, E.playback ? "playback" : E.layer, { marks: paint, pulse: E.pulse, tear: E.tear > 0 ? 1 : 0, dim: E.t >= END ? 0.35 : 1 });
  const where = (p) => SCENE.project(p, cam, canvas.width, canvas.height);
  const show = open.map((c) => [c, false]);
  if (shown && inTime(shown)) show.push([shown, true]);
  const key = show.map(([c, got]) => c.id + got).join();
  if (marked !== key) {
    marked = key;
    $("marks").innerHTML = show.map(([c, got]) => got ? `<button type="button" id="m-${c.id}" class="got" tabindex="-1" aria-hidden="true">${MARK}</button>` : `<button type="button" id="m-${c.id}" data-mark="${c.id}" aria-label="Hold to scan: ${c.name.toLowerCase()}">${MARK}</button>`).join("");
  }
  for (const [c] of show) {
    const p = where(c.where(w)), e = $("m-" + c.id);
    e.hidden = !(p.z > 0.3 && p.x > 0.02 && p.x < 0.98 && p.y > 0.05 && p.y < 0.97);
    e.style.setProperty("left", (p.x * 100).toFixed(2) + "%"); e.style.setProperty("top", (p.y * 100).toFixed(2) + "%");
  }
  const l = SCENE.line(E.t);
  put("said", l ? l[3] : "");
  if (l) {
    const m = w[l[2]].crown, p = where([m[0], m[1] + 0.2, m[2]]), edge = narrow ? 0.33 : 0.12;
    $("said").style.setProperty("left", ((p.z > 0.3 ? limit(p.x, edge, 1 - edge) : p.x < 0.5 ? 1 - edge : edge) * 100).toFixed(2) + "%");
    $("said").style.setProperty("top", ((p.z > 0.3 ? limit(p.y, narrow ? 0.2 : 0.27, 0.8) : 0.4) * 100).toFixed(2) + "%");
  }
  $("over").hidden = E.t < END;
}

/* ============ S2. The code matrix ============ */
const CODES = ["1C", "55", "BD", "E9", "7A", "FF"];
const LOCKS = [
  /* one sequence of two, buffer of four, 30.00 (A-, p2_08_54) */
  { time: 30, buffer: 4, codes: 4, cut: [[0, 2]], names: ["LATCH"] },
  /* three sequences of 2, 3 and 3, and 31.50 (A-, dossier, on a clip); buffer of six (I) */
  { time: 31.5, buffer: 6, codes: 6, cut: [[0, 2], [1, 4], [3, 6]], names: ["LATCH", "HINGE", "HUSH"] },
];
const ABOUT = { LATCH: "Opens the message on the phone.", HINGE: "Shows who sent it.", HUSH: "Leaves no trace of the visit." };
const M = { level: 0, cells: [], walk: [], wanted: [], buffer: [], axis: "row", line: 0, at: { r: 0, c: 0 }, live: false, time: 30, phase: "pick", why: "", clock: 0, lines: 0, help: false, lit: null };
const FIVE = [0, 1, 2, 3, 4];

function newLock(level = M.level, rand = Math.random) {
  const L = LOCKS[level], any = (list) => list[Math.floor(rand() * list.length)];
  const cells = FIVE.map(() => FIVE.map(() => ({ code: any(CODES.slice(0, L.codes)), used: false })));
  /* The sequences are cut from a legal walk, so every table can be opened. */
  const walk = [], seen = new Set();
  let r = 0, c = any(FIVE);
  for (let i = 0; i < L.cut.at(-1)[1]; i++) {
    if (i % 2) r = any(FIVE.filter((k) => !seen.has(k * 5 + c)));
    else if (i) c = any(FIVE.filter((k) => !seen.has(r * 5 + k)));
    seen.add(r * 5 + c); walk.push([r, c]);
  }
  Object.assign(M, {
    level, cells, walk, buffer: [], axis: "row", line: 0, at: { r: 0, c: 0 }, live: false, time: L.time, phase: "pick", why: "", clock: 0, lines: 0, lit: null,
    wanted: L.cut.map(([a, b], i) => ({ name: L.names[i], codes: walk.slice(a, b).map(([y, x]) => cells[y][x].code), state: "wait" })),
  });
  drawLock();
}
const legal = (r, c) => M.phase === "pick" && (M.axis === "row" ? r : c) === M.line && !M.cells[r][c].used;
/* how many codes of a sequence the end of the buffer already has */
function progress(codes, buffer = M.buffer) {
  for (let k = Math.min(codes.length, buffer.length); k > 0; k--) if (codes.slice(0, k).every((v, i) => v === buffer[buffer.length - k + i])) return k;
  return 0;
}
function pick(r, c) {
  if (!legal(r, c)) return false;
  M.cells[r][c].used = true; M.buffer.push(M.cells[r][c].code); M.live = true;   /* the clock starts here (A-) */
  blip(620 + 90 * M.buffer.length, 0.07);
  [M.axis, M.line] = M.axis === "row" ? ["col", c] : ["row", r];
  const left = LOCKS[M.level].buffer - M.buffer.length;
  for (const w of M.wanted) {
    if (w.state !== "wait") continue;
    const k = progress(w.codes);
    if (k === w.codes.length) { w.state = "open"; blip(1180, 0.18, "sine"); } else if (w.codes.length - k > left) w.state = "shut";
  }
  const free = FIVE.find((k) => M.axis === "row" ? legal(r, k) : legal(k, c));
  if (free === undefined || M.wanted.every((w) => w.state !== "wait")) finish("");
  else { M.at = M.axis === "row" ? { r, c: free } : { r: free, c }; drawLock(); }
  return true;
}
const opened = () => M.wanted.filter((w) => w.state === "open").length;
function finish(why) {
  for (const w of M.wanted) if (w.state === "wait") w.state = "shut";
  Object.assign(M, { why, phase: "fill", clock: 0, lines: 0, live: false });
  if (M.wanted[0].state === "open") E.unlocked = true;
  if (opened()) blip(900, 0.3, "sine"); else blip(150, 0.3, "sawtooth");
  drawLock();
}
/* own lines, in the rhythm of p2_09_02: four of them end in a result */
function logOf() {
  const pins = (word) => [1, 2, 3, 4].map((i) => [`//TURNING PIN_${i}`, word]);
  return opened() ? ["//KNOCK", "//WHO_IS_THERE", "//KNOWN_HAND", ...pins("SET"), "//SHACKLE", "//SHACKLE_LIFTED", "//", "//READING", "//READ!"]
    : ["//KNOCK", "//WHO_IS_THERE", "//KNOCK_AGAIN", "//NO_ANSWER", ...pins("STUCK"), "//PINS_DROPPED", "//"];
}
function verdict() {
  const n = opened(), all = M.wanted.length;
  if (n === all) return all === 1 ? "THE LOCK IS OPEN" : "ALL THREE ARE OPEN";
  if (n) return `${n} OF ${all} ARE OPEN`;
  return { closed: "YOU CLOSED IT BEFORE THE END", time: "THE TIME RAN OUT" }[M.why] || "NO ROOM LEFT FOR A SEQUENCE";
}
function stepLock(dt) {
  if (M.phase === "done" || (M.phase === "pick" && !M.live)) return;
  if (M.phase === "pick") {
    M.time = Math.max(0, M.time - dt);
    if (M.time) drawClock(); else finish("time");
    return;
  }
  M.clock += dt;
  if (M.phase === "fill" && (calm.matches || M.clock > 0.9)) { M.phase = "log"; M.clock = 0; }
  if (M.phase === "log") {
    const all = logOf().length;
    M.lines = calm.matches ? all : Math.min(all, Math.floor(M.clock * 13));
    if (M.lines === all) M.phase = "done";
  }
  drawResult();
}
function leave() {
  if (M.phase === "pick") return;
  const back = E.found.includes("phone") && M.wanted[0].state === "open";
  newLock();
  if (!back) { veil("lime"); return; }
  setView("editor"); E.shown = "phone"; E.list = false; guide("The message is open. She was asked for the jar."); refresh();
}
function closeLock() { if (M.help) { M.help = false; drawLock(); } else if (M.phase === "pick") finish("closed"); else leave(); }
function moveTo(dr, dc) {
  const d = M.axis === "row" ? dc : dr;
  if (M.phase !== "pick" || !d) return;
  let k = M.axis === "row" ? M.at.c : M.at.r;
  for (let i = 0; i < 5; i++) {
    k = (k + d + 5) % 5;
    const p = M.axis === "row" ? { r: M.line, c: k } : { r: k, c: M.line };
    if (legal(p.r, p.c)) { M.at = p; break; }
  }
  blip(240, 0.03); drawLock(); $(`c${M.at.r}${M.at.c}`).focus({ preventScroll: true });
}

function drawClock() { put("left", M.time.toFixed(2)); $("left-bar").style.setProperty("width", (M.time / LOCKS[M.level].time * 100).toFixed(2) + "%"); }
/* own drawings: a padlock, a hinge, a closed mouth */
const ICON = {
  LATCH: "M10 28V19a13 13 0 0 1 26 0M4 28H42V58H4ZM23 38v10M44 14l10-6M47 23h11M42 6l4-5",
  HINGE: "M31 3V59M9 10H31V52H9ZM31 10H53V52H31M17 19h5M17 43h5M40 19h5M40 43h5",
  HUSH: "M4 32Q31 8 58 32Q31 56 4 32ZM4 32H58M16 25v14M26 23v18M36 23v18M46 25v14",
};
function drawLock() {
  const { r, c } = M.at, on = M.phase === "pick", next = on ? M.cells[r][c].code : null, row = M.axis === "row";
  $("lock").classList.toggle("done", !on); $("lockhelp").hidden = !M.help; $("table").hidden = !on;
  if (on) {
    const focused = /^c\d\d$/.test(document.activeElement?.id || "");
    $("grid").innerHTML = `<div class="${row ? "col" : "row"} cross" style="--${row ? "c" : "r"}:${row ? c : r}"></div><div class="${row ? "row" : "col"} on" style="--${row ? "r" : "c"}:${M.line}"></div>`
      + M.cells.map((l, y) => l.map((q, x) => {
        const here = y === r && x === c, open = legal(y, x), cls = [q.used && "used", open && "open", here && "here", M.lit === q.code && !q.used && "lit"].filter(Boolean).join(" ");
        return `<button type="button" id="c${y}${x}" data-cell="${y}${x}" style="--r:${y};--c:${x}" class="${cls}" tabindex="${here ? 0 : -1}"${open ? "" : ' aria-disabled="true"'} aria-label="${q.used ? "used" : q.code}, row ${y + 1}, column ${x + 1}">${q.used ? "[ ]" : q.code}</button>`;
      }).join("")).join("");
    if (focused) $(`c${r}${c}`).focus({ preventScroll: true });
  }
  $("buffer").innerHTML = Array.from({ length: LOCKS[M.level].buffer }, (_, i) => i < M.buffer.length ? `<li class="full">${M.buffer[i]}</li>` : i === M.buffer.length && next ? `<li class="next">${next}</li>` : "<li></li>").join("");
  $("wanted").innerHTML = M.wanted.map((w, i) => {
    const what = `<svg viewBox="0 0 62 62" aria-hidden="true"><path d="${ICON[w.name]}"/></svg><span class="what"><b>${w.name}</b>${ABOUT[w.name]}</span>`, k = progress(w.codes);
    if (w.state !== "wait") return `<li class="${w.state}"><span class="state">${w.state === "open" ? "OPENED" : "FAILED"}</span>${what}</li>`;
    return `<li data-seq="${i}"><span class="codes">${w.codes.map((q, n) => `<span class="${n < k ? "hit" : n > k ? "" : q === next ? "now hot" : "now"}">${q}</span>`).join("")}</span>${what}</li>`;
  }).join("");
  press("level0", M.level === 0); press("level1", M.level === 1);
  drawClock(); drawResult();
}
function drawResult() {
  const e = $("result");
  e.hidden = M.phase === "pick";
  if (e.hidden) return;
  e.classList.toggle("bad", !opened()); e.classList.toggle("filling", M.phase === "fill");
  /* the panel fills from the bottom up in about a second (A-) */
  $("fill").style.setProperty("--from", (M.phase === "fill" ? Math.round((1 - Math.min(1, M.clock / 0.6)) * 100) : 0) + "%");
  $("log").innerHTML = logOf().slice(0, M.lines).map((l) => typeof l === "string" ? `<p>${l}</p>` : `<p>${l[0]}<i></i>${l[1]}</p>`).join("");
  put("verdict", M.phase === "done" ? verdict() : "");
}
/* frame, rulers and small print of the lock, in pixels of p2_08_54; the small
   print of the game cannot be read, so ours is bars */
function drawLines() {
  const line = (d, w = 2, o = 1) => `<path d="${d}" stroke-width="${w}" opacity="${o}"/>`;
  let s = '<defs><filter id="soft" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="20"/></filter></defs><g fill="none" stroke="#c0e35c">';
  s += line("M0 38.5L500 42M0 46.5L500 49M0 77L500 78.5M0 53.5H32M0 69H32M229 54.5L500 56M229 70.5L500 71.5", 2.4);
  s += line("M125 115L960 117.5L1795 115M125 975L960 973L1795 974", 2.6) + line("M122 931L1797 930", 1.6, 0.8);
  s += line("M137.5 116V974M1764 116V974M1783 116V974", 1.8, 0.85) + line("M182.5 116V974M1737 116V974", 1.5, 0.65);
  s += line("M123.5 290V491M117 670V709M1805 139V289M1805 728V753", 3) + line("M126 872H167V974M126 872V896L137 906V940L126 950V974", 1.6, 0.8) + "</g>";
  s += '<rect x="830" y="40" width="800" height="36" fill="#1f7a2a" opacity=".55" filter="url(#soft)"/><path d="M830 43L1631 40V69L830 72Z" fill="#e1ff6c"/>';
  s += '<text x="1167" y="57" font-size="15" letter-spacing="1" fill="#6f8a2c">LOCK 0411 · CODE TABLE</text><g fill="#c0e35c">';
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) s += `<rect x="${515 + i * 27}" y="${39 + j * 25}" width="5" height="3" opacity=".8"/>`;
  let q = 5;
  const some = () => (q = (q * 73 + 41) % 101) / 101;
  const print = (x, y, w, rows = 1, h = 4, more = "") => {
    for (let k = 0; k < rows; k++) {
      const end = x + w * (k && k === rows - 1 ? 0.5 : 0.85 + 0.15 * some());
      for (let at = x; at < end;) { const l = 3 + some() * 14; s += `<rect x="${at.toFixed(1)}" y="${y + k * (h + 4)}" width="${Math.min(l, end - at).toFixed(1)}" height="${h}" ${more}/>`; at += l + 2.5; }
    }
  };
  print(1634, 41, 122, 1, 14); print(1645, 58, 110); print(1611, 92, 108); print(1737, 90, 57, 1, 9, 'fill="#e05050"');
  print(205, 175, 254, 1, 3, 'opacity=".5"'); print(820, 121, 196, 1, 5);
  print(249, 688, 74, 4, 3); print(410, 688, 112, 3); print(542, 688, 118, 3); print(706, 679, 68, 1, 8); print(706, 691, 60, 2, 4);
  s += '<path d="M206 685h12v6h12v-6h12v12h-12v-4h-12v8h-12ZM206 704h36v5h-36ZM206 712h36v5h-36Z"/>';
  print(1676, 440, 68, 1, 9); print(1468, 323, 78); print(1643, 311, 54, 4, 2);
  print(125, 982, 206, 3); print(1230, 978, 560, 1, 5, 'opacity=".7"'); print(142, 884, 20); print(143, 908, 14, 3); print(143, 960, 18);
  /* own emblem where the game has a globe: a keyhole in a ring */
  s += '</g><g fill="none" stroke="#a9c94e" stroke-width="2"><circle cx="65" cy="124" r="23"/><circle cx="65" cy="124" r="17" stroke-dasharray="3 3"/><path d="M61 134L63 124A5 5 0 1 1 67 124L69 134Z"/></g>';
  $("lines").innerHTML = s;
}

/* own drawing: the street camera */
function drawStreet() {
  let s = '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0b1c22"/><stop offset="1" stop-color="#16383c"/></linearGradient><radialGradient id="pool"><stop stop-color="#e8c890" stop-opacity=".75"/><stop offset="1" stop-color="#e8c890" stop-opacity="0"/></radialGradient></defs><rect width="750" height="426" fill="url(#sky)"/>';
  for (let i = 0; i < 6; i++) {
    s += `<path d="M${i * 130 - 20} ${40 + i % 2 * 26}h118v240h-118Z" fill="#0f2a2e" stroke="#2c5a5c"/>`;
    for (let k = 0; k < 6; k++) s += `<rect x="${i * 130 - 4 + k % 2 * 48}" y="${70 + (k >> 1) * 50}" width="30" height="30" fill="${(i * 5 + k) % 11 === 3 ? "#d8a860" : "#0a1c20"}"/>`;
  }
  s += '<path d="M0 272H750V426H0Z" fill="#1b2f30"/><path d="M0 286H750M0 300H750" stroke="#48686a"/><path d="M60 372h90M220 372h90M380 372h90M540 372h90" stroke="#7d9490" stroke-width="5"/><ellipse cx="470" cy="330" rx="230" ry="60" fill="url(#pool)"/><path d="M640 300V70Q640 50 610 52H560" fill="none" stroke="#5c7678" stroke-width="6"/><path d="M536 46h34v12h-34Z" fill="#ffe2a8"/>';
  s += '<path d="M330 330V232Q330 220 344 220H470L520 268H556Q566 270 566 282V330Z" fill="#c8d2cc"/><path d="M460 232h12l36 36h-48Z" fill="#1a3034"/><path d="M344 330V236H446V330" fill="none" stroke="#8c9a96" stroke-width="2"/><g fill="#0a1214" stroke="#76868a" stroke-width="5"><circle cx="378" cy="332" r="19"/><circle cx="520" cy="332" r="19"/></g>';
  for (let y = 0; y < 426; y += 5) s += `<path d="M0 ${y}H750" stroke="#000" stroke-width="1.5" opacity=".28"/>`;
  s += '<path d="M312 204H584V360H312ZM16 16h24v24H16ZM22 28h12" fill="none" stroke="#f8505a" stroke-width="2"/><g fill="#f8505a" font-weight="700" font-size="17" letter-spacing="2"><text x="312" y="194">NO LAMPS ON</text><text x="16" y="414">CAM 04</text><text x="640" y="414">04:11:19</text><text x="330" y="414">DRY ROAD</text></g>';
  $("street").innerHTML = s;
}

/* ============ both ============ */
function veil(kind) { const v = $("veil"); v.setAttribute("class", "veil"); void v.offsetWidth; v.setAttribute("class", "veil " + kind); }
function setView(v) {
  release(); held.clear(); view = v;
  $("editor").hidden = v !== "editor"; $("lock").hidden = v !== "lock";
  press("tab-editor", v === "editor"); press("tab-lock", v === "lock");
  if (v === "lock" && E.run !== "pause") { E.run = "pause"; drawHead(); }
  veil(v === "editor" ? "white" : "lime"); measure();
}
function measure() {
  const was = narrow, c = $("view");
  narrow = $("frame").clientWidth < 860;
  const w = narrow ? 560 : SCENE.VW, h = narrow ? 420 : SCENE.VH;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  if (was !== narrow) refresh();
  E.dirty = true;
}
const DO = {
  play, playback: togglePlayback, layer: () => setLayer(LAYERS[(LAYERS.indexOf(E.layer) + 1) % 3]), pick: () => pick(M.at.r, M.at.c), close: closeLock,
  help: () => { if (view === "lock") { M.help = !M.help; drawLock(); } else { E.help = !E.help; refresh(); } },
};
const EDITOR_KEYS = { " ": "play", v: "playback", l: "layer", h: "help" }, LOCK_KEYS = { f: "pick", Enter: "pick", h: "help", c: "close", Escape: "close" };
const LOOK = ["w", "a", "s", "d", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const nameOf = (e) => e.key.length === 1 ? e.key.toLowerCase() : e.key;
const hit = (e, selector) => e.target?.closest?.(selector) || null;

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = nameOf(e), on = hit(e, "button, a, [role=slider]"), native = on && on.id !== "time" && (k === " " || k === "Enter");   /* the browser clicks it */
  if (k === "F1" || k === "F2") { e.preventDefault(); setView(k === "F1" ? "editor" : "lock"); return; }
  if (view === "lock") {
    if (ARROWS[k]) { e.preventDefault(); moveTo(...ARROWS[k]); return; }
    if (!LOCK_KEYS[k] || native || e.repeat) return;
    e.preventDefault();
    if (k === "Enter" && M.phase === "done") leave(); else DO[LOCK_KEYS[k]]();
    return;
  }
  if (on?.id === "time" && (ARROWS[k] || k === "Home" || k === "End")) {
    e.preventDefault(); seek({ ArrowLeft: E.t - 1, ArrowDown: E.t - 1, ArrowRight: E.t + 1, ArrowUp: E.t + 1, Home: 0, End: END }[k]); return;
  }
  if (native) {
    if (!on.dataset.hold && !on.dataset.mark) return;
    e.preventDefault();
    if (!e.repeat) { if (on.dataset.mark) hold(on.dataset.mark); else holdOn(on.dataset.hold); }
    return;
  }
  if (k === "Escape") { E.help = E.list = false; E.shown = null; refresh(); } else if (LOOK.includes(k)) { e.preventDefault(); held.add(k); }
  else if (e.repeat) { if (k === " ") e.preventDefault(); } else if (HOLDS[k]) holdOn(HOLDS[k]);
  else if (k === "1" || k === "2" || k === "3") setLayer(LAYERS[k - 1]);
  else if (k === "z") { E.list = !E.list; refresh(); }
  else if (EDITOR_KEYS[k]) { e.preventDefault(); DO[EDITOR_KEYS[k]](); }
});
window.addEventListener("keyup", (e) => {
  const k = nameOf(e);
  if (k === " " || k === "Enter") release(); else if (HOLDS[k]) holdOff(HOLDS[k]); else held.delete(k);
});
window.addEventListener("blur", () => { release(); held.clear(); });
window.addEventListener("resize", measure);

const hold = (id) => { E.scan = { id, k: 0, touch: true }; };
const scrub = (e) => { const b = $("time").getBoundingClientRect(); seek(((e.clientX - b.left) / b.width * (narrow ? 608 : 1048) - X0) / (across() - X0) * END); };
document.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  const button = hit(e, "[data-hold], [data-mark]");
  if (button?.dataset.hold) holdOn(button.dataset.hold);
  else if (button) hold(button.dataset.mark);
  else if (hit(e, "#time")) { drag = "time"; scrub(e); }
  else if (e.target.id === "view" && !E.playback) drag = { x: e.clientX, y: e.clientY };
});
document.addEventListener("pointermove", (e) => {
  if (drag === "time") scrub(e);
  else if (drag) { look(-(e.clientX - drag.x) * 0.0022, (e.clientY - drag.y) * 0.0022); drag = { x: e.clientX, y: e.clientY }; }
  if (view !== "lock" || e.pointerType === "touch") return;
  const f = $("lock").getBoundingClientRect(), cell = hit(e, "[data-cell]"), seq = hit(e, "[data-seq]");
  $("hand").classList.toggle("live", true);
  $("hand").style.setProperty("transform", `translate(${(e.clientX - f.left).toFixed(1)}px, ${(e.clientY - f.top).toFixed(1)}px)`);
  if (cell) {
    const [r, c] = [...cell.dataset.cell].map(Number);
    if (legal(r, c) && (r !== M.at.r || c !== M.at.c)) { M.at = { r, c }; drawLock(); }
  }
  /* pointing at a sequence lights its next code in the table (C) */
  const lit = seq ? M.wanted[seq.dataset.seq].codes[progress(M.wanted[seq.dataset.seq].codes)] : null;
  if (lit !== M.lit) { M.lit = lit; drawLock(); }
});
document.addEventListener("pointerup", release);
document.addEventListener("pointercancel", release);
document.addEventListener("contextmenu", (e) => { if (hit(e, "[data-hold], [data-mark]")) e.preventDefault(); });
document.addEventListener("click", (e) => {
  const b = hit(e, "button");
  if (!b) return;
  const d = b.dataset;
  if (d.do) DO[d.do]();
  else if (d.cell) pick(+d.cell[0], +d.cell[1]);
  else if (d.level) newLock(+d.level);
  else if (d.clue) { E.shown = d.clue; E.list = false; refresh(); }
  else if (d.mark) { if (!e.detail) discover(d.mark); }   /* a click without a pointer (screen readers) is one whole hold */
  else if (d.hold) {
    if (e.detail) return;
    if (d.hold === "scan") { if (ready()[0]) discover(ready()[0].id); else aimAtClue(); } else seek({ ff: E.t + 2, rew: E.t - 2, restart: 0 }[d.hold]);
  }
  else if (b.id === "tab-editor" || b.id === "tab-lock") setView(b.id.slice(4));
  else if (b.id === "tab-data" || b.id === "tab-clues") { E.list = b.id === "tab-clues"; refresh(); }
  else if (b.id === "cam-close") { E.shown = null; refresh(); }
  else if (b.id === "leave") leave();
  else if (b.id === "sound") {
    sound = !sound;
    if (sound) { audio ??= new window.AudioContext(); audio.resume(); }
    press("sound", sound); blip(700);
  }
});

/* ---- the loop: draws only what changed, at most about 30 pictures a second ---- */
let last = 0, painted = 0, frozen = false;
function step(dt) { if (view === "editor") stepEditor(dt); else stepLock(dt); }
function tick(now) {
  const dt = limit((now - last) / 1000, 0, 0.1);
  last = now;
  if (!frozen) step(dt);
  if (view === "editor" && E.dirty && now - painted > 30) { painted = now; draw(); }
  window.requestAnimationFrame(tick);
}

drawLines(); drawStreet(); newLock(0);
narrow = true; $("sample").innerHTML = `<g transform="translate(8 -12) scale(.72 1)">${tracks("visual", [], "s-")}</g>`; narrow = false;
refresh(); setView("editor");
guide("Someone took the starter. Play the memory (Space).");
window.requestAnimationFrame(tick);

window.CALITJA = { E, M, LOCKS, SCENE, SCAN, step, draw, refresh, setLayer, seek, setView, newLock, pick, legal, progress, drawLock, discover, sections, ready, look, guide, freeze(on = true) { frozen = on; } };
