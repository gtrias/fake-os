"use strict";
/* TRACES, the rules: the plan of the house, the clock of the recording, where the visitor stands, what is heard,
   what is known, and the report. No page and no picture here, so that test.js can use it alone. */
(() => {
  const S = typeof module !== "undefined" ? require("./story.js") : STORY;
  const { END, OUT, IDS, LINES, TALKS, DESKS, TRACKS, FLOAT } = S;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));

  /* ---- the plan, in metres: [x0, x1, y0, y1] ---- */
  const ROOMS = { hall: [-3, 3, 0, 6], kitchen: [-11, -3.4, 0, 6.6], workshop: [-4, 4.6, 6.4, 11.6], lamp: [3.4, 10.4, -.6, 6.4] };
  const DOORS = { kitchen: [-3.4, -3, .95, 2.45], workshop: [-1, 1, 6, 6.4], lamp: [3, 3.4, 2.55, 3.85] };
  const HATCH = [-3.4, -3, 3.2, 5.4];   /* seen and heard through, not walked through */
  const SOLIDS = [
    [-8.2, -5.7, 2.05, 3.3], [-11, -10.1, 0, 6.6], [-10.1, -6.2, 6.0, 6.6], [-8.45, -7.35, 5.0, 5.9], [-8.65, -8.15, 3.6, 4.1], [-6.2, -3.4, 5.7, 6.6], [-6.5, -4.1, 0, .55],   /* kitchen */
    [-4, -3.2, 6.9, 11.6], [-2.5, -1.25, 6.5, 8.1], [3.6, 4.6, 7.4, 9.8], [3.0, 4.6, 10.3, 11.6], [-1.05, -.62, 6.55, 7.0], [1.35, 4.6, 6.4, 6.85],   /* workshop */
    [6.0, 8.0, 1.9, 3.9], [9.0, 9.7, 4.6, 5.6],   /* lamp room */
    [-3, -2.45, 3.0, 5.6], [-2.48, -1.74, 5.1, 5.8], [2.4, 3, .2, 1.9], [-2.6, -1.3, 0, .5],   /* hall */
  ];
  const inside = (r, x, y, m = 0) => x >= r[0] + m && x <= r[1] - m && y >= r[2] + m && y <= r[3] - m;
  function zoneOf(x, y) {
    for (const k in ROOMS) if (inside(ROOMS[k], x, y)) return k;
    for (const k in DOORS) if (inside(DOORS[k], x, y)) return "hall";
    return null;
  }
  /* can a body of 25 cm stand here? */
  const FAT = .25;
  function free(x, y, open = true) {
    let ok = false;
    for (const k in ROOMS) if (inside(ROOMS[k], x, y, FAT)) ok = true;
    for (const k in DOORS) { const [a, b, c, d] = DOORS[k], m = FAT; if ((k !== "lamp" || open) && (b - a < d - c ? inside([a - m, b + m, c + m, d - m], x, y) : inside([a + m, b - m, c - m, d + m], x, y))) ok = true; }
    return ok && !SOLIDS.some(([a, b, c, d]) => x > a - FAT && x < b + FAT && y > c - FAT && y < d + FAT);
  }
  /* air for the eye and the ear. Two rooms can touch, so each one ends 7 cm before its wall and the openings begin there */
  const AIR = .07, airy = (x, y, open) => { for (const k in ROOMS) if (inside(ROOMS[k], x, y, AIR)) return true; const hole = ([a, b, c, d], over) => over ? inside([a, b, c - AIR * 2, d + AIR * 2], x, y) : inside([a - AIR * 2, b + AIR * 2, c, d], x, y); return hole(DOORS.kitchen) || hole(DOORS.workshop, true) || hole(HATCH) || (open && hole(DOORS.lamp)); };
  function sees(x0, y0, x1, y1, open) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .1); for (let i = 0; i <= n; i++) if (!airy(mix(x0, x1, i / n), mix(y0, y1, i / n), open)) return false; return true; }

  /* the rooms that can be seen from here: rays over the plan. The hall holds the frames of all doors, so it is always there */
  function seen(x, y, a, half, open) {
    const o = new Set([zoneOf(x, y) ?? "hall", "hall"]), N = 120;
    for (let i = 0; i <= N && o.size < 4; i++) { const d = a + (i / N * 2 - 1) * half, s = Math.sin(d) * .14, k = Math.cos(d) * .14; for (let n = 1, u = x + s, v = y + k; n < 160 && airy(u, v, open); n++, u += s, v += k) { const z = zoneOf(u, v); if (z) o.add(z); } }
    return o;
  }

  /* ---- ways: a grid of 20 cm, breadth first, then the corners that are not needed go ---- */
  const G = .2, X0 = -11.2, Y0 = -.8, NX = 110, NY = 64, cell = (x, y) => Math.round((y - Y0) / G) * NX + Math.round((x - X0) / G), spot = (i) => [X0 + (i % NX) * G, Y0 + Math.floor(i / NX) * G];
  let FREE = null;
  function clear(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .1); for (let i = 0; i <= n; i++) if (!free(mix(x0, x1, i / n), mix(y0, y1, i / n))) return false; return true; }
  function way(x0, y0, x1, y1) {
    FREE ??= Uint8Array.from({ length: NX * NY }, (_, i) => free(...spot(i)));
    const near = (x, y) => { let best = -1, d = 1e9; for (let i = 0; i < FREE.length; i++) if (FREE[i]) { const [a, b] = spot(i), q = Math.hypot(a - x, b - y); if (q < d) { d = q; best = i; } } return best; };
    const from = near(x1, y1), to = near(x0, y0), back = new Int32Array(NX * NY).fill(-1), queue = [from]; back[from] = from;
    for (let q = 0; q < queue.length && back[to] < 0; q++) { const i = queue[q]; for (const d of [1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -1 - NX]) { const j = i + d; if (FREE[j] && back[j] < 0 && (Math.abs(d) === 1 || Math.abs(d) === NX || (FREE[i + Math.sign(d) * NX] && FREE[j - Math.sign(d) * NX]))) { back[j] = i; queue.push(j); } } }
    if (back[to] < 0) return [];
    const path = [[x0, y0]]; for (let i = to; ; i = back[i]) { path.push(spot(i)); if (i === from) break; }
    if (free(x1, y1)) path.push([x1, y1]);
    const out = []; for (let i = 0; i < path.length - 1;) { let j = path.length - 1; while (j > i + 1 && !clear(...path[i], ...path[j])) j--; out.push(path[j]); i = j; }
    return out;
  }

  /* ---- the people at a second of the recording ---- */
  function raw(keys, t) {
    let i = 0; while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1] ?? a, k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t)) : 1, moves = b.walk && k < 1;
    return moves ? { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), a: b === keys.at(-1) || !keys[i + 2].walk ? Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI : b.a, pose: "rest", v: 1 } : { ...(k < 1 ? a : b), v: 0 };
  }
  for (const id of IDS) { let d = 0; TRACKS[id].keys.forEach((k, i, all) => { if (i) d += Math.hypot(k.x - all[i - 1].x, k.y - all[i - 1].y); k.d = d; }); }
  /* the angle and the pose are a mean of half a second, so nobody turns on the spot in one frame */
  function person(id, t) {
    const keys = TRACKS[id].keys, now = raw(keys, t), poses = {}; let sx = 0, sy = 0, v = 0; const N = 9;
    for (let i = 0; i < N; i++) { const q = raw(keys, clamp(t + (i / (N - 1) - .5) * .64, 0, END)), r = q.a * Math.PI / 180; sx += Math.sin(r); sy += Math.cos(r); v += q.v / N; poses[q.pose] = (poses[q.pose] ?? 0) + 1 / N; }
    let i = 0; while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1] ?? a, d = b.t > a.t ? mix(a.d, b.d, clamp((t - a.t) / (b.t - a.t))) : a.d;
    return { id, x: now.x, y: now.y, a: Math.atan2(sx, sy), v, d, poses, zone: zoneOf(now.x, now.y) };
  }
  function helper(t) { let i = 0; while (i < FLOAT.length - 2 && t >= FLOAT[i + 1][0]) i++; const a = FLOAT[i], b = FLOAT[i + 1], k = ease((t - a[0]) / (b[0] - a[0])), x = mix(a[1], b[1], k), y = mix(a[2], b[2], k); return { id: "warden", x, y, h: mix(a[3], b[3], k), zone: zoneOf(x, y) ?? "hall" }; }
  const where = (id, t) => id === "warden" ? helper(t) : person(id, t);

  const NOISE = "¤¬¦§±¶»¿÷×ßøþæ†‡=+<>{}[]|/\\", hash = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  /* pieces of a text, damaged or not. The letters that are lost are never in the page */
  const pieces = (text, seed = 0) => text.split("#").map((s, i) => i % 2 ? { bad: true, text: [...s].map((c, k) => c === " " ? " " : NOISE[Math.floor(hash(seed + i * 31 + k) * NOISE.length)]).join("") } : { bad: false, text: s }).filter((p) => p.text);

  /* ---------- the visit ---------- */
  const SPEED = 24, STEP = 1.7, EYE = 1.5;
  class Game {
    constructor({ calm = false } = {}) {
      Object.assign(this, { calm, stage: "sign", name: "", t: 0, mode: "pause", since: 0, me: { x: -4.7, y: 1.7, a: -1.1, p: -.04 }, open: false, path: [], follow: null, aim: null, heard: {}, facts: new Set(), read: new Set(), desk: null, file: -1, own: null, tab: 0, answer: { who: null, why: null }, verdict: "", ending: null, events: [], again: 0 });
    }
    say(kind, data) { this.events.push({ kind, ...data }); }
    get zone() { return zoneOf(this.me.x, this.me.y) ?? "hall"; }
    get playing() { return this.stage === "play" && this.mode === "play"; }

    sign(name) { if (this.stage !== "sign") return false; this.name = name.trim().slice(0, 24) || "Visitor"; this.stage = "found"; this.since = 0; this.say("sign"); return true; }
    recover() { if (this.stage !== "found") return false; this.stage = "recovering"; this.since = 0; this.say("recover"); return true; }

    /* ---- the bar ---- */
    set(mode) {
      if (this.stage !== "play") return false;
      if (mode === "play" && this.t >= END) { this.t = 0; this.again++; }
      if (mode === "back" && this.t <= 0) mode = "pause";
      if (mode === "fwd" && this.t >= END) return false;
      if (this.mode !== mode) { this.mode = mode; this.say("mode", { mode }); }
      return true;
    }
    toggle() { return this.set(this.mode === "play" ? "pause" : "play"); }
    seek(t) { if (this.stage !== "play") return false; this.t = clamp(t, 0, END); if (this.t >= END) this.mode = "end"; else if (this.mode === "end") this.mode = "pause"; return true; }

    /* ---- what is said now, and what of it is heard from here ---- */
    line(t = this.t) { return LINES.filter((l) => t >= l.from && t < l.to); }
    hears(l, t = this.t) { const p = where(l.who, t), d = Math.hypot(p.x - this.me.x, p.y - this.me.y); return (p.zone === this.zone || d < (l.from > 100 ? 5.5 : 2.4)) && sees(this.me.x, this.me.y, p.x, p.y, this.open); }
    get caption() { if (this.stage !== "play") return null; const here = this.line().filter((l) => this.hears(l)); return here.sort((a, b) => { const d = (l) => { const p = where(l.who, this.t); return Math.hypot(p.x - this.me.x, p.y - this.me.y); }; return d(a) - d(b); })[0] ?? null; }
    get elsewhere() { return this.stage === "play" ? [...new Set(this.line().filter((l) => !this.hears(l)).map((l) => l.room))] : []; }
    whole(l) { return (this.heard[l.id] ?? 0) >= .5; }
    heardOf(talk) { return talk.lines.filter((l) => this.whole(l)).length / talk.lines.length; }
    /* the next conversation that the visitor has not followed, from now on, then from the start */
    get missing() { const left = TALKS.filter((k) => this.heardOf(k) < .6); return left.find((k) => k.from >= this.t - 1) ?? left[0] ?? null; }
    learn(facts) { for (const fact of facts?.split(" ") ?? []) if (!this.facts.has(fact)) { this.facts.add(fact); this.say("fact", { fact }); } }

    /* ---- walking ---- */
    step(dx, dy) {
      const m = this.me, ok = (x, y) => free(x, y, this.open) || (!free(m.x, m.y, this.open) && zoneOf(x, y));
      if (ok(m.x + dx, m.y + dy)) { m.x += dx; m.y += dy; } else if (ok(m.x + dx, m.y)) m.x += dx; else if (ok(m.x, m.y + dy)) m.y += dy; else return false;
      return true;
    }
    walk(ahead, side, dt) { if (!ahead && !side) return; this.stop(); const { a } = this.me, k = STEP * dt / Math.max(1, Math.hypot(ahead, side)); this.step((Math.sin(a) * ahead + Math.cos(a) * side) * k, (Math.cos(a) * ahead - Math.sin(a) * side) * k); }
    look(da, dp) { this.aim = null; this.me.a = turn(this.me.a + da); this.me.p = clamp(this.me.p + dp, -1.1, 1.1); if (this.follow) this.follow.free = 2.5; }
    stop() { if (this.follow) this.say("follow", { who: null }); this.path = []; this.follow = null; this.aim = null; }
    go(x, y, aim = null) { this.follow = null; this.path = way(this.me.x, this.me.y, x, y); this.aim = aim; if (this.calm) this.arrive(); return this.path.length > 0; }
    /* less motion: no walk of the camera, it stands there at once */
    arrive() { const p = this.path.at(-1); if (!p) return; for (const [x, y] of this.path) if (zoneOf(x, y) === "lamp") this.unlock(); [this.me.x, this.me.y] = p; this.path = []; if (this.aim) this.face(...this.aim, 1); }
    after(who) { if (this.follow?.who === who) { this.stop(); return false; } this.path = []; this.aim = null; this.follow = { who, wait: 0, free: 0 }; this.say("follow", { who }); return true; }
    unlock() { if (!this.open) { this.open = true; this.say("door"); } }
    face(x, y, h, k) { const m = this.me, d = Math.hypot(x - m.x, y - m.y); if (d < .3) return; m.a = turn(m.a + turn(Math.atan2(x - m.x, y - m.y) - m.a) * k); m.p += (Math.atan2(h - EYE, d) - m.p) * k; }

    /* ---- what the marked action does here ---- */
    get act() {
      const m = this.me, near = (x, y, d) => Math.hypot(x - m.x, y - m.y) < d;
      if (this.stage === "found") return { id: "recover", text: "Recover the traces" };
      if (this.stage !== "play") return null;
      if (this.t >= END) return { id: "again", text: "Play again" };
      if (!this.open && near(3, 3.2, 1.9)) return { id: "door", text: "Open", x: 3.2, y: 3.2, h: 1.35 };
      const d = this.offered[0]; if (d) return { id: "desk", who: d.id, text: `Open ${S.PEOPLE[d.id].name.split(" ")[0]}'s desktop`, x: d.x, y: d.y, h: 1.6 };
      if (this.chart && near(S.CHART.x, S.CHART.y, 3.4) && this.off(S.CHART) < .75 && sees(m.x, m.y, S.CHART.x, S.CHART.y, this.open)) return { id: "tab", text: "Next chart", x: S.CHART.x, y: S.CHART.y, h: S.CHART.h };
      return null;
    }
    /* how far something is from the middle of the view, as an angle */
    off(p) { return Math.abs(turn(Math.atan2(p.x - this.me.x, p.y - this.me.y) - this.me.a)); }
    /* the desktops that can be opened from here, the one in view first */
    get offered() { if (this.stage !== "play") return []; const m = this.me; return IDS.filter((id) => this.t >= DESKS[id].from && this.t < DESKS[id].to).map((id) => { const p = person(id, this.t); return { ...p, d: Math.hypot(p.x - m.x, p.y - m.y) }; }).filter((p) => p.d < 3.6 && (p.d < .8 || this.off(p) < 1) && sees(m.x, m.y, p.x, p.y, this.open)).sort((a, b) => a.d + this.off(a) * 3 - b.d - this.off(b) * 3); }
    get chart() { return this.stage === "play" && this.t >= S.CHART.from; }
    get alert() { return this.stage === "play" && this.t >= S.ALERT.from; }
    do(act = this.act) {
      if (!act) return false;
      if (act.id === "recover") return this.recover();
      if (act.id === "again") return this.set("play");
      if (act.id === "door") { this.unlock(); return true; }
      if (act.id === "tab") { this.tab = (this.tab + 1) % 3; this.say("tab"); if (this.tab === 2) this.learn("birds"); if (this.tab === 1) this.learn("bearing"); return true; }
      this.desk = act.who; this.file = -1; this.own = null; this.since = 0; this.say("desk", { who: act.who }); return true;
    }

    /* ---- desktops ---- */
    pick(i) { const f = DESKS[this.desk]?.files[i]; if (!f) return null; this.file = i; if (f.icon === "broken") { this.say("broken"); return null; } this.read.add(this.desk + i); this.learn(f.fact); this.say("file"); return f; }
    mine(card = "map") { if (this.stage !== "play") return false; this.desk = null; this.own = card; this.say("own"); return true; }
    close() { if (!this.desk && !this.own) return false; this.desk = this.own = null; this.file = -1; this.say("close"); return true; }
    /* to a conversation that was missed: the second, and a place in its room */
    visit(talk) { if (!talk || this.stage !== "play") return false; const l = talk.lines[0]; this.t = Math.max(0, l.from - 2.2); this.mode = "play"; const p = where(l.who, l.from + .5), room = ROOMS[talk.room]; if (talk.room === "lamp") this.unlock(); let best = null; for (let i = 0; i < 24; i++) for (const r of [2.2, 1.6, 2.8]) { const a = i / 24 * Math.PI * 2, x = p.x + Math.sin(a) * r, y = p.y + Math.cos(a) * r; if (!inside(room, x, y) && zoneOf(x, y) !== p.zone) continue; if (!free(x, y) || !sees(x, y, p.x, p.y, true)) continue; const q = Math.cos(turn(a - (p.a ?? 0))) - Math.abs(r - 2.2); if (!best || q > best[2]) best = [x, y, q]; } if (best) { this.stop(); [this.me.x, this.me.y] = best; this.face(p.x, p.y, 1.45, 1); } this.close(); this.say("jump"); return true; }

    /* ---- the report ---- */
    get reasons() { return S.WHY.filter(([id]) => this.facts.has(id)); }
    get ready() { return this.reasons.length > 0; }
    choose(what, id) { if (what === "why" && !this.facts.has(id)) return false; this.answer[what] = id; this.verdict = ""; return true; }
    report() {
      const { who, why } = this.answer; if (!who || !why) return false;
      if (who !== "bruna") this.verdict = S.WRONG[who]; else if (why !== "birds") this.verdict = S.WRONG.reason; else if (!this.facts.has("lever")) this.verdict = S.WRONG.witness; else if (!this.facts.has("others")) this.verdict = S.WRONG.others; else this.verdict = "right";
      this.say("verdict", { right: this.verdict === "right" }); return this.verdict === "right";
    }
    finish(how) { if (this.verdict !== "right" || !S.ENDS[how]) return false; this.ending = how; this.mode = this.mode === "end" ? "end" : "pause"; this.say("ending"); return true; }

    /* ---- time ---- */
    tick(dt) {
      this.since += dt;
      if (this.stage === "recovering" && this.since >= (this.calm ? 1.2 : 7)) { this.stage = "play"; this.mode = "play"; this.t = 0; this.since = 0; this.say("play"); return; }   /* 7 s: T10 158-165 (A-) */
      if (this.stage === "play") {
        if (this.mode === "play") {
          for (const l of this.line()) if (this.hears(l)) { const had = this.whole(l); this.heard[l.id] = (this.heard[l.id] ?? 0) + dt / (l.to - l.from); if (!had && this.whole(l)) { this.learn(l.fact); this.say("line", { line: l }); } }
          this.t += dt;
        } else if (this.mode === "back") this.t -= dt * SPEED; else if (this.mode === "fwd") this.t += dt * SPEED;   /* 01:03 to 00:00 in about 3 s: T10 431-434 (A-) */
        if (this.t >= END) { this.t = END; if (this.mode !== "end") { this.mode = "end"; this.say("mode", { mode: "end" }); } }
        if (this.t <= 0 && this.mode === "back") { this.t = 0; this.set("pause"); }
      }
      if (this.desk || this.own) return;
      this.lead(dt);
      if (this.path.length) {
        const m = this.me, [x, y] = this.path[0], dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy), s = Math.min(d, STEP * 1.25 * dt);
        if (zoneOf(x, y) === "lamp" || this.path.some(([a, b]) => zoneOf(a, b) === "lamp") && Math.hypot(3 - m.x, 3.2 - m.y) < 1.4) this.unlock();
        if (d > 1e-6) { m.x += dx / d * s; m.y += dy / d * s; }
        if (!(this.follow?.free > 0) && !this.eyes) { m.a = turn(m.a + turn(Math.atan2(dx, dy) - m.a) * Math.min(1, dt * 4)); m.p *= 1 - Math.min(1, dt * 3); }
        if (d - s < .04) this.path.shift();
      } else if (this.aim) { this.face(...this.aim, Math.min(1, dt * 5)); }
    }
    /* following somebody: walk until near and in sight, then look at them */
    lead(dt) {
      const f = this.follow; this.eyes = false; if (!f || this.stage !== "play") return;
      const p = where(f.who, this.t), m = this.me, d = Math.hypot(p.x - m.x, p.y - m.y), sight = sees(m.x, m.y, p.x, p.y, true); f.wait -= dt; f.free -= dt;
      if (sight && d < 2.5 && (p.zone === this.zone || d < 1.6)) this.path = [];
      else if (f.wait <= 0) { f.wait = .35; this.path = way(m.x, m.y, p.x, p.y); if (this.calm) { while (this.path.length > 1) { [m.x, m.y] = this.path.shift(); if (zoneOf(m.x, m.y) === "lamp") this.unlock(); } const [x, y] = this.path[0] ?? [m.x, m.y], q = Math.hypot(x - m.x, y - m.y); if (q > 2) { m.x += (x - m.x) * (q - 2) / q; m.y += (y - m.y) * (q - 2) / q; } this.path = []; } }
      if (sight && f.free <= 0 && d > .5) { this.eyes = d < 6; if (this.eyes) this.face(p.x, p.y, p.h ? p.h - .3 : 1.42, this.calm ? 1 : Math.min(1, dt * 4)); }
    }
  }
  const CORE = { Game, ROOMS, DOORS, HATCH, SOLIDS, EYE, SPEED, zoneOf, free, sees, seen, way, person, helper, where, pieces, clamp, mix, ease, turn, hash };
  if (typeof module !== "undefined") module.exports = CORE; else window.CORE = CORE;
})();
