"use strict";
/* The three pictures of SHAFTLINE: the call, the machine sheet and the cockpit. */
((root) => {
const need = (k, f) => root[k] ?? require(f), { W, H, Pic, col, mix, grain, wrap } = need("PIC", "./pic.js"), PANEL = need("PANEL", "./panel.js"), { V } = need("MINE", "./mine.js"), { Eye, SPRITE, MINER, MODEL, HIGH } = need("EYE", "./eye.js"), { add, sub, unit, cross } = V;
const SOFT = col("#009000"), PER = 31;   // letters in a second on the machine sheet, measured on the trailer
const time = (s) => `${s / 60 | 0} MIN ${String(Math.floor(s % 60)).padStart(2, "0")} S`;
const CALL = [["HOLLOWROCK MINE RESCUE  CALL 0417"], ["TO:", "PIT WREN, ON WATCH"], ["FROM:", "THE OFFICE, LOW TOWN"], ["", "THE ROOF SETTLED IN SKARN DEEP AT TEN PAST FOUR. FIVE OF THE NIGHT SHIFT ARE BEHIND IT, UNHURT, KNOCKING ON THE PIPES. A WHITE LINE RUNS THROUGH THE MINE. FOLLOW IT, FETCH THEM, AND BRING THEM OUT BY THE LOCK."]];
const report = (F) => [["HOLLOWROCK MINE RESCUE  REPORT 0417"], ["TO:", "THE OFFICE, LOW TOWN"], ["FROM:", "PIT WREN, IN THE LOCK"], ["", `ALL FIVE ARE OUT AFTER ${time(F.took)}: ${F.people.map((p) => p.name).join(", ")}. ${F.lost ? "THE LINE HAD TO PULL US BACK ONCE OR MORE." : "THE SHIP CAME BACK ON ITS OWN FIELD."} PERRIN HAS SOUP FOR EVERYBODY.`]];
const SHEET = [["HAULER, OLD PATTERN"], ["CARRIES ORE FROM THE FACE TO THE WINCH."], ["SIZE:", "4 METRES"], ["CARRIES:", "2 TONNES"], ["TEMPER:", "PATIENT, CLUMSY"], null, ["THE ROOF CAME DOWN ON THE"], ["ORDER ROOM. SINCE THEN IT"], ["TAKES WHATEVER MOVES FOR"], ["A LOAD OF ORE."], ["TWO TONES OF THE HUSH HORN"], ["AND IT SITS DOWN."]];

/* ---- the call and the report: a planet, some rock, green letters ---- */
const noise = (x, y, k, seed) => { const u = x / k, v = y / k, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j); return (grain(i, j, seed) * (1 - a) + grain(i + 1, j, seed) * a) * (1 - b) + (grain(i, j + 1, seed) * (1 - a) + grain(i + 1, j + 1, seed) * a) * b; };
const many = (x, y, k, seed) => noise(x, y, k, seed) * .5 + noise(x, y, k / 2, seed + 1) * .3 + noise(x, y, k / 4, seed + 2) * .2;
const rgb = (r, g, b) => (255 << 24 | Math.min(252, b) << 16 | Math.min(252, g) << 8 | Math.min(252, r)) >>> 0;
function space(blue) {
  const P = new Pic(); P.px.fill(0xff000000); for (let i = 0; i < 260; i++) { const x = grain(i, 1, 5) * W, y = grain(i, 2, 5) * H, k = (blue ? 30 : 50) + grain(i, 3, 5) ** 3 * (blue ? 90 : 200); if (x > 220 || y > 126 || y < 14) P.dot(x, y, rgb(k, k, k)); }
  const [cx, cy, R] = blue ? [195, 88, 84] : [275, 165, 140];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x + .5 - cx) / R, b = (y + .5 - cy) / R, q = a * a + b * b; if (q > 1) { if (!blue && q < 1.03) P.dot(x, y, rgb(46, 42, 40)); continue; } const c = Math.sqrt(1 - q);
    if (blue) { const l = Math.max(0, a * .72 + b * .4 - c * .12 + .06), n = many((a + b * .6) * 44 + 200, (b - a * .55) * 230 + 300, 16, 11), w = Math.max(0, n - .5) * 1.1; P.dot(x, y, rgb(l * (14 + w * 95 + a * 14), l * (74 + w * 95), l * (112 + w * 95))); }
    else { const l = .5 + .75 * Math.max(0, -a * .55 - b * .3 + c * .35), n = .62 * many(a * 95 + b * 60 + 300, b * 60 + 300, 30, 31) + .38 * many(a * 170 + 400, b * 120 + a * 40 + 300, 8, 41) + (grain(x, y, 6) - .5) * .06, k = Math.max(0, Math.min(1.25, (n - .5) * 2.6 + .52)); P.dot(x, y, rgb(l * (70 + k * 150), l * (46 + k * 136), l * (14 + k * 96))); }
  }
  if (blue) {
    /* The little moon of the mine hangs over it: rock, with the lamps of the lock. */
    for (let x = 0; x < 292; x++) { const low = 62 - x * .1 - Math.max(0, x - 200) * .42 + (many(x + 40, 9, 40, 51) - .5) * 26; for (let y = 0; y < low; y++) { const n = many(x, y * 1.6, 18, 61), e = (low - y) / 14; P.dot(x, y, rgb(...[46, 44, 46].map((c) => c * (.25 + n) * Math.min(1, .35 + e)))); } }
    const iron = col("#24282c"), lip = col("#50585c"); P.poly([236, 26, 262, 20, 264, 28, 238, 34], iron); P.line(lip, 236, 26, 262, 20); P.line(iron, 243, 32, 247, 48, 251, 30); P.line(lip, 247, 48, 255, 46); P.line(iron, 245, 40, 250, 39); for (const [x, y] of [[241, 28], [246, 27], [251, 26], [256, 24]]) { P.dot(x, y, col("#fcf0a0")); P.dot(x + 1, y, col("#c8a850")); } P.dot(247, 49, col("#fc5030"));
  } else {
    /* The rescue station: a mast, a drum with windows, two docks. */
    const a = mix(91, "#0c1014", "#10141a", "#141a1e"), e = col("#283038"), win = col("#f0f0d8"); P.poly([0, 118, 70, 122, 84, 130, 84, 134, 0, 138], a); P.line(e, 0, 118, 70, 122, 84, 130); P.poly([14, 138, 40, 138, 44, 200, 10, 200], a); P.line(e, 14, 138, 10, 199); P.line(e, 40, 138, 44, 199); for (let y = 146; y < 200; y += 9) P.line(e, 12, y, 42, y); P.poly([52, 136, 66, 134, 68, 152, 54, 156], a); P.line(e, 52, 136, 54, 156, 68, 152); for (let i = 0; i < 15; i++) if (grain(i, 4, 8) > .3) { P.rect(4 + i * 5, 124 + (i >> 2), 2, 1, win); if (grain(i, 5, 8) > .5) P.rect(4 + i * 5, 128 + (i >> 2), 2, 1, col("#a8a080")); } P.line(e, 26, 118, 26, 92); P.dot(26, 91, col("#fc4030")); P.line(e, 20, 104, 32, 104);
  }
  return P;
}
function letter(P, rows, x, y, indent, wide, c) { const put = (t, a, b) => { P.text(t, a + 1, b + 1, 0xff000000); P.text(t, a, b, c); }; for (const r of rows) { put(r[0], x, y); if (r.length === 1) { y += 16; continue; } for (const l of wrap(r[1], wide - indent)) { put(l, indent, y); y += 8; } y += 8; } return y; }

/* ---- the frame of the machine sheet ---- */
function frame() {
  const P = new Pic(), metal = (x, y) => { const n = many(x, y, 14, 71), l = y < 9 ? 1.12 : 1; return rgb(...[52, 64, 64].map((c) => c * l * (.72 + n * .56))); }, lip = col("#586464"), low = col("#1c2424"), black = col("#000000");
  P.rect(0, 0, W, H, metal); P.poly([10, 17, 222, 17, 233, 33, 308, 33, 308, 198, 46, 198, 28, 186, 10, 186], black); P.line(low, 10, 16, 222, 16, 233, 32, 308, 32); P.line(low, 9, 17, 9, 186); P.line(lip, 308, 33, 308, 198); P.line(lip, 309, 33, 309, 198); P.line(lip, 46, 198, 308, 198); P.line(lip, 10, 186, 27, 186, 46, 198); P.line(low, 311, 0, 311, 199); P.line(low, 2, 0, 2, 199); P.line(lip, 0, 0, 319, 0);
  for (const [x, y, r] of [[301.5, 18.5, 5], [21.5, 194.5, 4.6]]) { P.oval(x + 1, y + 1, r + .6, r + .6, low); P.oval(x, y, r, r, (a, b) => rgb(...[150, 98, 84].map((c) => c * (.55 + .6 * Math.max(0, (x - a + y - b) / r / 1.4 + .35))))); }
  /* The mark of the rescue, our own: a bell in a square. */
  P.poly([254, 8, 280, 8, 280, 28, 254, 28], low); P.frame(254, 8, 26, 20, col("#8c7830")); const brass = col("#c8a030"); P.poly([264, 13, 270, 13, 272, 21, 274, 23, 260, 23, 262, 21], brass); P.rect(266, 11, 2, 2, brass); P.rect(265, 24, 4, 1, col("#e8d078")); P.line(col("#f0dc90"), 264, 14, 263, 20);
  return P;
}

class View {
  constructor() { this.pic = new Pic(); this.eye = new Eye(this.pic); this.small = new Eye(this.pic); this.small.view(120, 60, 306, 197, 218, 140, 230); this.panel = PANEL.build(); this.sets = {}; }
  page(k, make) { return this.sets[k] ??= make(); }
  draw(F, o = {}) {
    if (F.state === "call") this.call(CALL, true); else if (F.state === "home") this.call(report(F), false); else if (F.state === "sheet") this.sheet(F, o.calm); else this.cockpit(F, o);
    if (o.paused) { this.pic.rect(134, 84, 52, 14, 0xff000000); this.pic.frame(134, 84, 52, 14, SOFT); this.pic.text("PAUSED", 160, 89, col("#08e400"), .5); } return this.pic;
  }
  call(rows, blue) { this.pic.px.set(this.page(blue ? "blue" : "ochre", () => space(blue)).px); const [x, y, i] = blue ? [11, 20, 41] : [16, 15, 46]; letter(this.pic, rows, x, y, i, blue ? 217 : 250, col(blue ? "#00d000" : "#00fc00")); }
  sheet(F, calm) {
    const P = this.pic; P.px.set(this.page("frame", frame).px); let left = calm ? 1e4 : Math.floor((F.t - F.read) * PER), y = 22, end = null;
    for (const r of SHEET) { if (r) for (const [i, s] of r.entries()) { if (left <= 0) break; const t = s.slice(0, left); left -= s.length; const x = P.text(t, i ? 88 : 17, y, col("#10981c")); if (left <= 0) end = [x, y]; } y += 8; if (left <= 0) break; }
    const [x, z] = end ?? [17, y]; P.rect(x, z + 4, 5, 1, col("#10981c"));
    /* The hauler turns, once in eight seconds. */
    const a = calm ? .7 : (F.t - F.read) * .785 + .5, e = this.small; e.z.fill(0); e.look({ p: [0, 5.2, -15], r: [1, 0, 0], u: unit(cross([0, -.24, 1], [1, 0, 0])), f: unit([0, -.24, 1]) }); this.model(e, MODEL.hauler, [0, 0, 0], [Math.sin(a), 0, Math.cos(a)], 1, 20);
  }
  model(e, m, p, f, size, light) { let r = cross([0, 1, 0], f); r = unit(r); e.solid(m, p, [r, cross(f, r), f], size, light); }
  cockpit(F, { calm = false } = {}) {
    const P = this.pic, e = this.eye, m = F.m, t = F.t; e.look(F); const glows = F.lights.map((l) => ({ p: l.p, r: 26, k: 17 })).concat(F.shots.map((s) => ({ p: s.p, r: 13, k: 8 }))), seen = this.seen = e.rooms(m, F.at, glows), lit = (p, id) => m.light(p, id) * 27;
    for (const r of F.rocks) if (seen.has(r.room)) { const a = r.turn; e.solid(MODEL.rock[Math.abs(Math.round(r.turn)) % 3], r.p, [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]], r.size, lit(r.p, r.room), 9); }
    for (const h of F.haulers) if (seen.has(h.room)) this.model(e, h.state === "asleep" ? MODEL.asleep : MODEL.hauler, h.p, h.f, 1, lit(h.p, h.room) + 3);
    for (const s of F.pipes) if (seen.has(s.room)) { const [r, u] = F.across(s.n); e.solid(MODEL.pipe, s.p, [r, u, s.n], 1, lit(s.p, s.room)); if (s.shut) for (let i = 0; i < 6; i++) e.sprite(SPRITE.foam, add(add(add(s.p, s.n, 1 + i % 2 * .6), r, Math.sin(i * 2) * .8), u, Math.cos(i * 2) * .8), 1.7, 20); else if (s.on) for (let i = 0; i < 9; i++) { const d = (i + (calm ? .5 : t * 9 % 1)) * 1.4; e.sprite(SPRITE.steam, add(add(s.p, s.n, d), r, Math.sin(i * 5 + t * 3) * d * .1), 1.2 + d * .24, 26 - i); } }
    /* The line: a lamp every two metres; the light runs towards the next one who waits. */
    F.thread.forEach((p, i) => { const on = calm ? i % 5 === 0 : ((i - Math.floor(t * 14)) % 13 + 13) % 13 < 3; e.sprite(on ? SPRITE.ropeLit : SPRITE.rope, p, on ? .4 : .2, on ? 31 : 22); });
    for (const q of F.people) if (q.state === "waits" && seen.has(q.room)) e.sprite(MINER[q.id][!calm && t * 2.2 % 1 < .5 ? 1 : 0], q.p, 4, lit(q.p, q.room) + 4);
    for (const d of F.drops) if (!d.gone && seen.has(d.room)) e.sprite(SPRITE.field, d.p, 2.6); for (const l of F.lights) if (seen.has(l.room)) e.sprite(SPRITE.flare, l.p, 1.1, 31, 2);
    for (const s of F.shots) e.sprite(s.kind === "CUTTER" ? SPRITE.bolt : s.kind === "HUSH" ? SPRITE.tone : s.kind === "FOAM" ? SPRITE.foam : SPRITE.flare, s.p, s.kind === "HUSH" ? 1.4 + (2 - s.life) * 4 : .9); for (const b of F.bits) e.sprite(SPRITE.bits[b.kind], b.p, b.size);
    const px = P.px, q = this.panel.px; for (let i = 0; i < px.length; i++) if (q[i]) px[i] = q[i]; else if (i >= W * HIGH) px[i] = 0xff000000;
    PANEL.instruments(P, { cells: F.cells, field: F.field, tool: F.tool, store: F.store, count: F.counts[F.store], passes: F.passes, knock: F.knock }); const n = F.aboard.length, out = F.out.length;
    /* When the way is not in the window, a small arrow says where it is. */
    let arrow = null; const to = m.stops(F.goal.route.slice(0, 7)).find((x) => V.len(sub(x.p, F.p)) > 12)?.p ?? F.goal.p, c = e.eye(to), x = c[0] / Math.max(.1, Math.abs(c[2])), y = c[1] / Math.max(.1, Math.abs(c[2])); if (!F.auto && (c[2] < 0 || Math.abs(x) > .8 || y > .4 || y < -.4)) { const k = Math.hypot(c[0], c[1]) || 1; arrow = { x: c[0] / k, y: c[1] / k }; }
    PANEL.over(P, { sight: true, arrow, people: `ABOARD ${n}/${5 - out}`, lines: F.lines.flatMap((l) => wrap(l.text, 208)).slice(-4) });
    const shade = F.shade; if (shade) this.tint(shade.map((v) => v * (calm ? .35 : 1)));
  }
  /* The whole picture, panel too, moves towards one colour, as in the trailer. */
  tint([r, g, b]) { const px = this.pic.px, R = r | 0, G = g | 0, B = b | 0; for (let i = 0; i < px.length; i++) { const c = px[i], x = (c & 255) + R, y = (c >> 8 & 255) + G, z = (c >> 16 & 255) + B; px[i] = (255 << 24 | (z > 255 ? 255 : z) << 16 | (y > 255 ? 255 : y) << 8 | (x > 255 ? 255 : x)) >>> 0; } }
  /* The same words for a reader of the page. */
  words(F) { const flat = (rows) => rows.filter(Boolean).map((r) => r.join(" ")).join(". ").replace(/\.\. /g, ". ").replace(/: \. /g, ": "); return F.state === "call" ? flat(CALL) : F.state === "sheet" ? flat(SHEET) : F.state === "home" ? flat(report(F)) : F.lines.at(-1)?.text ?? ""; }
}
root.VIEW = { View, CALL, SHEET, report, PER };
if (typeof module !== "undefined") module.exports = root.VIEW;
})(typeof window !== "undefined" ? window : globalThis);
