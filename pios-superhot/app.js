"use strict";
/* DRAWER: what is on the glass, and the hands that touch it. The rules are in core.js. */
(() => {
  const { STEP, PAPERS, TALKS, WALLS, PACE, Spider, Lamps } = CORE;
  const $ = (id) => document.getElementById(id), canvas = $("screen"), word = $("word"), tube = new Tube(canvas);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const VERSION = "DRAWER 4.2 oak", STORE = "drawer";

  /* ---- what stays in this browser ---- */
  const FRESH = { step: 0, glow: 1, curve: 1, calm: false, best: {} };
  let saved = { ...FRESH };
  try { saved = { ...FRESH, ...JSON.parse(localStorage.getItem(STORE) ?? "{}") }; } catch { /* the store is closed or broken: start fresh */ }
  if (!Number.isInteger(saved.step) || saved.step < 0 || saved.step > 7) saved.step = 0;
  const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* no store: the visit still works */ } };
  const reach = (step) => { if (step > saved.step) { saved.step = step; keep(); } };
  const calm = () => still.matches || saved.calm;

  /* ---- sound: our own, off until somebody asks for it ---- */
  let audio = null, loud = false;
  function tone(freq, time, { type = "square", gain = .03, to = freq, at = 0 } = {}) {
    if (!loud || !audio) return;
    const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + time);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + time); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + time + .02);
  }
  function hiss(time, gain = .03, cut = 1800) {
    if (!loud || !audio) return;
    const n = Math.floor(audio.sampleRate * time), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; f.type = "lowpass"; f.frequency.value = cut; g.gain.value = gain; g.gain.setValueAtTime(gain, audio.currentTime + time * .8); g.gain.linearRampToValueAtTime(0, audio.currentTime + time); s.connect(f).connect(g).connect(audio.destination); s.start();
  }
  const tick = (red) => tone(red ? 92 : 1250 + Math.random() * 200, red ? .05 : .012, { gain: red ? .035 : .012 });
  const S = { move: () => tone(420, .03), open: () => { tone(300, .05); tone(600, .07, { at: .05 }); }, back: () => tone(260, .06, { to: 180 }), no: () => tone(110, .22, { type: "sawtooth", to: 70, gain: .05 }), drop: () => tone(900, .06, { type: "sine", to: 420, gain: .04 }), moth: () => { tone(700, .06, { type: "triangle" }); tone(1050, .1, { type: "triangle", at: .06 }); }, thin: () => tone(660, .5, { type: "sine", gain: .06 }), heavy: () => tone(82, .7, { type: "triangle", gain: .16, to: 60 }) };

  /* ---- the page of characters: 64 × 24, or a tall one on a narrow window ---- */
  let narrow = false, dirty = true, view = null, clock = 0, zones = [], stopped = false;
  function fit() {
    document.documentElement.style.setProperty("--bar", `${Math.ceil(document.querySelector(".site-bar").getBoundingClientRect().height)}px`);
    const b = $("glass").getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (!b.width || !b.height) return;
    narrow = b.width < 700 && b.width < b.height * 1.25;
    const C = !narrow ? 64 : view?.fine ? 62 : 38, R = !narrow ? 24 : Math.max(27, Math.min(64, Math.floor(b.height / (2 * b.width / (C + .6)) - .7)));
    tube.page(C, R); tube.size(b.width * dpr, b.height * dpr); dirty = true;
  }
  const say = (text) => { const e = $("read"); if (e.textContent !== text) e.textContent = text; };
  const zone = (c0, r0, c1, r1, act) => zones.push([c0, r0, c1, r1, act]);
  const pad = (n) => String(n).padStart(2, "0"), hour = () => { const d = app.now ?? new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const blink = (t) => t % (PACE.on + PACE.off) < PACE.on;
  /** The frame of a program: title at the top left, how to leave at the bottom right. */
  function frame(title, leave) {
    const { C, R } = tube; tube.box(0, 0, C - 1, R - 1); if (title) tube.label(3, 0, title);
    if (leave) { const c = C - 3 - leave.length; tube.label(c, R - 1, leave, GREY); zone(c, R - 2, C - 1, R - 1, () => key("Escape")); }
  }
  const centre = (r, text, ink) => tube.text(Math.round((tube.C - text.length) / 2), r, text, ink);
  function show(next, ...args) {
    word.hidden = true; const from = view; view = { t: 0, ...VIEWS[next](...args), name: next, args }; if (!!from?.fine !== !!view.fine) fit(); dirty = true; view.enter?.();
  }
  const files = (path = "", pick) => show("files", path, pick);

  const TAG = { PAPER: "-PAPER->", GAME: "--PLAY->", PICTURE: "--PIC-->", TOOL: "--TOOL->", NEW: " *NEW*  ", DRAWER: "[DRAWER]", BACK: "<-BACK--", SHUT: "[ SHUT ]", CALL: " *CALL* " };
  const step = (k, d, low, high) => () => { const v = Math.round((saved[k] + d) * 10) / 10; saved[k] = v > high ? low : v < low ? high : v; keep(); tube.glow = saved.glow; tube.curve = saved.curve; };
  const SETUP = [
    { name: "Glow", tell: "The light around the letters. Turn it down if they are hard to read.", value: () => saved.glow.toFixed(1), more: step("glow", .1, 0, 1.6), less: step("glow", -.1, 0, 1.6) },
    { name: "Curve", tell: "How round the glass is. At 0.0 it is flat.", value: () => saved.curve.toFixed(1), more: step("curve", .1, 0, 1.4), less: step("curve", -.1, 0, 1.4) },
    { name: "Sound", tell: "Keys, water and the voice of the machine.", value: () => (loud ? "ON" : "OFF"), more: () => sound(!loud) },
    { name: "Calm", tell: "No static, no blocks and no words that come and go. Your computer can ask for this too.", value: () => (calm() ? "ON" : "OFF"), more: () => { saved.calm = !saved.calm; keep(); } },
    null,
    { name: "forget.bat", kind: "TOOL", tell: "Shut every drawer and start again.", run: () => again() },
  ];

  /* ---- noise: blocks of the page, always the same for the same seed ---- */
  const BITS = "█▌▐▄▀▪▓▒░▖▗▘▝";
  const noise = (c0, r0, c1, r1, seed, dense, ink, back) => { const rnd = CORE.random(seed); for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const a = rnd(), b = rnd(); if (back !== undefined) tube.set(c, r, " ", ink, back); if (a < dense) tube.set(c, r, BITS[Math.floor(b * BITS.length)], ink, back); } };
  const ROWS = "▄█▒▓▌█▓▀▄█▒▓█▀▓▓▌█▒▄▀█▓█";
  function bands(hole) {
    const { C, R } = tube;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (hole) { const d = Math.abs(c + .5 - C / 2) / (C * .31) + Math.abs(r + .5 - R / 2) / (R * .52); if (d < 1) continue; if (d < 1.03) { tube.set(c, r, r % 3 ? "▓" : "▐"); continue; } }
      tube.set(c, r, ROWS[(r + (hole ? 11 : 0)) % ROWS.length]);
    }
  }

  const VIEWS = {
    /* ---- start: 10 s, as measured ---- */
    boot: () => {
      const lines = [["Waking up DRAWER 4.2", .8, 0], ["Handles:", 1.8, 2, " all there."], ["Drawers:", 2.6, 3, " five, shut."], ["Dust:", 3.4, 4, " a great deal."], ["Cellar:", 4.1, 5, " do not ask."]];
      const art = (text) => Array.from({ length: 10 }, (_, r) => [...text].map((ch) => Array.from({ length: 8 }, (_, x) => (FONT[ch][r + 3] & (128 >> x) ? "#" : " ")).join("")).join(""));
      return {
        enter() { say("DRAWER is starting. Press any key to go on."); },
        tick(dt) { const was = this.t - dt; if (calm() && this.t < 7.2) this.t = 7.2; if (this.t < 9 || calm()) dirty = true; for (const [text, at] of lines) if (was < at && this.t >= at) hiss(.08, .02, 900); if (was < 6.6 && this.t >= 6.6) S.heavy(); },
        draw() {
          const { R } = tube, t = this.t;
          if (t < 4.9) for (const [text, at, r, end] of lines) { if (t < at) continue; const c = tube.text(0, r, text.slice(0, Math.floor((t - at) * PACE.start)), r ? GREY : WHITE); if (end && t > at + .45) tube.text(c, r, end.slice(0, Math.floor((t - at - .45) * PACE.start)), GREY); }
          if (t < 6.6) return;
          const all = narrow ? [...art("DRA"), "", ...art("WER")] : art("DRAWER"), w = all[0].length, top = narrow ? 1 : 3, up = Math.min(1, (t - 6.6) / .6);
          all.forEach((l, i) => { const r = Math.round(top + i + (1 - up) * (R - top)); if (r < R) tube.text(Math.floor((tube.C - w) / 2) - (narrow ? 0 : 1), r, l); });
          if (t > 7.2) centre(narrow ? 23 : 15, '"a place for each thing"', GREY);
          if (t > 8) centre(narrow ? 25 : 20, "press ENTER to open the drawers");
        },
        key() { if (this.t < 7.2) this.t = 7.2; else files(); }, click() { this.key(); },
      };
    },

    /* ---- the drawers ---- */
    files: (path = "", pick = 0) => ({
      path, at: 0, call: false, asked: false,
      list() { return this.path === "SETUP" ? CORE.list("SETUP", saved.step).concat(SETUP) : CORE.list(this.path, saved.step); },
      enter() { const l = this.list(), i = typeof pick === "string" ? l.findIndex((f) => f?.name === pick) : pick; this.at = Math.max(0, i); this.tell(); },
      tell() { const f = this.list()[this.at]; say(`${this.path || "Top"}. ${f.name}${f.value ? ` ${f.value()}` : ""}, ${f.kind ?? "setting"}. ${f.tell}. ${this.path ? "" : this.note()}`); },
      note() { const n = CORE.note(saved.step); return `${n.title}: ${n.text} ${n.more ?? ""}`; },
      tick() { if (!this.path && !this.asked && CORE.due(saved.step) >= 0 && this.t > 1.2) { this.asked = this.call = true; dirty = true; tone(880, .12); tone(660, .16, { at: .14 }); say("Somebody is on the line. Press Enter to answer, Escape to let it ring."); } const h = hour(); if (h !== this.h) { this.h = h; dirty = true; } },
      draw() {
        const { C, R } = tube, l = this.list(), x0 = narrow ? 0 : 3, x1 = narrow ? C - 1 : 60, v1 = narrow ? 17 : 16, tag = narrow ? 21 : 17, v2 = 25, low = narrow ? 13 : R - 3, name = x0 + 1 + (narrow ? 1 : 0), end = narrow ? C - 2 : 24;
        tube.box(x0, 0, x1, R - 1);
        for (let r = 1; r < low; r++) { const f = l[r - 1]; tube.set(v1, r, "│", f ? WHITE : GREY); if (!narrow) tube.set(v2, r, "│", GREY); }
        for (let c = x0 + 1; c < x1; c++) { tube.set(c, R - 3, "─", GREY); if (narrow) tube.set(c, low, "─", GREY); }
        for (const r of narrow ? [low, R - 3] : [R - 3]) { tube.set(x0, r, "├", GREY); tube.set(x1, r, "┤", GREY); }
        for (const c of narrow ? [v1] : [v1, v2]) { tube.set(c, 0, "┬", GREY); tube.set(c, low, "┴", GREY); }
        l.forEach((f, i) => {
          const r = i + 1; if (!f) { for (let c = x0 + 1; c < (narrow ? C - 1 : v2); c++) if (c !== v1) tube.set(c, r, "┄", GREY); return; }
          const ink = f.red ? ALARM : WHITE; tube.text(name, r, f.name, ink); tube.text(tag, r, f.value ? (f.less ? `<  ${f.value()} >` : `[ ${f.value().padEnd(4)} ]`) : TAG[f.kind], ink);
          if (i === this.at) { for (let c = name; c <= end; c++) { const q = tube.cells[r * C + c]; q.back = 1; q.ink = WHITE; } tube.band(r - .02, r + 1.02); }
          zone(x0, r, narrow ? C : v2, r, () => { if (this.at === i) this.open(); else { this.at = i; S.move(); this.tell(); } });
        });
        tube.label(x1 - 7, 0, hour()); const v = VERSION; tube.label(x1 - 2 - v.length, R - 1, v);
        tube.text(name, R - 2, `DRAWER:\\${this.path ? this.path + "\\" : ""}`);
        const hint = "ENTER opens"; tube.text(x1 - 1 - hint.length, R - 2, hint, GREY);
        this.panel(l[this.at], narrow ? 2 : 27, narrow ? low + 1 : 1, narrow ? C - 3 : 58, R - 4);
        if (this.call) {
          const text = saved.step === STEP.CALL ? "SOMEBODY IS ON THE LINE" : "THE LINE IS OPEN AGAIN.", half = Math.ceil(text.length / 2) + 3, m = C / 2, a = Math.floor(m - half), b = a + text.length + 5, r = narrow ? 7 : 8;
          tube.erase(a, r, b, r + 4); tube.box(a, r, b, r + 4); tube.text(a + 3, r + 2, text, saved.step === STEP.CALL ? WHITE : RED); if (saved.step !== STEP.CALL) tube.band(r + 2.1, r + 2.9);
          tube.label(b - 13, r + 4, "ENTER answers", GREY); zone(a, r, b, r + 4, () => show("line"));
        }
      },
      /** The third column: what is chosen, and the note that says what there is to do. */
      panel(f, c0, r, c1, last) {
        const n = CORE.note(saved.step), w = c1 - c0 - 3, box = (at) => {
          const lines = CORE.wrap(n.text, w), ink = n.red ? RED : WHITE; tube.box(c0, at, c1, at + lines.length + 1, n.red ? RED : GREY, true); tube.label(c0 + 2, at, `NOTE FROM ${n.title}`, n.red ? RED : GREY); lines.forEach((t, i) => tube.text(c0 + 2, at + 1 + i, t, ink)); if (n.red) tube.band(at + .4, at + lines.length + 1.6);
          let end = at + lines.length + 2; if (n.more) for (const t of CORE.wrap(n.more, w)) tube.text(c0 + 2, end++, t, GREY); return end;
        };
        if (f.kind === "NEW") return void box(r);
        const said = f.value || f.run ? CORE.wrap(f.tell, c1 - c0) : null;
        if (said) return void said.forEach((t, i) => tube.text(c0, r + i, t, GREY));
        const size = f.kind === "PAPER" ? PAPERS[f.name].join(" ").length : null;
        tube.text(c0, r, `${f.kind === "DRAWER" || f.kind === "BACK" ? "to" : "it"}: ${f.name}`, GREY); if (size) tube.text(c1 - 14, r, `|${TAG[f.kind]} ${size}`, GREY);
        tube.text(c0 + 4, r + 1, f.tell, GREY); let end = r + 2; if (!this.path || narrow === false) end = box(r + 3);
        if (f.kind === "SHUT" && last - end > 3) { noise(c0, end + 1, c1, last, 7, .55, GREY); const m = Math.floor((end + 1 + last) / 2), text = " DO NOT OPEN "; tube.erase(c0, m, c1, m); tube.text(c0, m, text.trim(), GREY); }
      },
      open() {
        const f = this.list()[this.at]; if (this.call) { this.call = false; return show("line"); }
        if (f.more) { f.more(); S.move(); return this.tell(); } if (f.run) return f.run();
        const [what, arg] = f.open; if (what === "shut") { S.no(); return show("noise", "IT IS NOT YOURS", ["files", this.path, this.at]); }
        S.open(); if (what === "files") return files(arg, arg === "" ? this.path : 0);
        if (what === "spider") return show("cut", "open", ["spider", arg, this.path], `opening ${f.name}`); show(what, arg, this.path);
      },
      key(k) {
        const l = this.list(), f = l[this.at];
        if (this.call) { if (k === "Enter" || k === " ") return this.open(); if (k === "Escape") { this.call = false; return this.tell(); } this.call = false; }
        const go = (d) => { let i = this.at; do i = (i + d + l.length) % l.length; while (!l[i]); this.at = i; S.move(); this.tell(); };
        if (k === "ArrowDown") go(1); else if (k === "ArrowUp") go(-1); else if (k === "Home") { this.at = 0; this.tell(); } else if (k === "End") { this.at = l.length - 1; this.tell(); }
        else if (k === "Enter" || k === " ") this.open(); else if ((k === "ArrowRight" || k === "ArrowLeft") && f.value) { (k === "ArrowLeft" && f.less || f.more)(); S.move(); this.tell(); }
        else if ((k === "Escape" || k === "Backspace") && this.path) { S.back(); files("", this.path); }
      },
    }),

    /* ---- a paper ---- */
    paper: (name, path) => ({
      enter() { say(PAPERS[name].filter(Boolean).join(" ")); if (calm()) this.t = 99; },
      lines() { return PAPERS[name].flatMap((p) => CORE.wrap(p, Math.min(52, tube.C - 5))); },
      tick() { if (this.t < 6) dirty = true; },
      draw() { frame(`PAPER: ${name}`, "press ESC to put it back"); let left = Math.floor(this.t * PACE.start * 4); const c = narrow ? 2 : 6, top = narrow ? 2 : 3; this.lines().forEach((l, i) => { if (left > 0) tube.text(c, top + i, l.slice(0, left), i ? WHITE : GREY); left -= l.length + 1; }); },
      key(k) { if (this.t * PACE.start * 4 < PAPERS[name].join("").length && k !== "Escape") { this.t = 99; return; } if (name === "last.txt") reach(STEP.OPEN); S.back(); files(path, name); }, click() { this.key("Enter"); },
    }),

    /* ---- a picture ---- */
    picture: (name, path) => ({
      fine: true, turn: 0, now: 0,
      enter() { say({ boat: "A sailing boat on the sea. On her side is the name MAGPIE.", candle: "A candle in a dish. The flame moves.", moon: "The moon, with its craters. Left and right turn it." }[name]); this.now = 3; },
      tick(dt) { if (calm()) return; const was = Math.floor(this.now * 9); this.now += dt; if (Math.floor(this.now * 9) !== was) dirty = true; },
      draw() { frame(`PICTURE: ${name}.pic`, "press ESC to put it back"); const c = Math.floor((tube.C - 60) / 2), r = Math.floor((tube.R - 20) / 2); PICTURES[name](this.now, this.turn).forEach((l, i) => [...l].forEach((ch, x) => { if (ch !== " ") tube.set(c + x, r + i, ch, name === "boat" && i > 16 ? GREY : WHITE); })); },
      key(k) { if (k === "ArrowLeft") this.turn--; else if (k === "ArrowRight") this.turn++; else if (k === "Escape" || k === "Enter" || k === "Backspace") { S.back(); files(path, `${name}.pic`); } else if (calm()) this.now += .3; }, click(c) { this.key(c < tube.C / 2 ? "ArrowLeft" : "ArrowRight"); },
    }),

    /* ---- the line ---- */
    line: () => {
      const n = CORE.due(saved.step), script = n < 0 ? [["b", "I am not here now. leave me a paper"]] : TALKS[n];
      return {
        said: [], i: 0, typed: 0, wait: .6, peak: 0, rest: 0, over: false, script,
        enter() { this.next(); },
        next() { const m = this.script[this.i]; this.typed = 0; this.peak = 0; this.rest = 0; if (!m) { this.over = true; this.wait = calm() ? 1.6 : 2.2; say("The line is cut."); hiss(.3, .04, 600); return; } if (m[0] === "y") say(`Your answer: ${m[1]}. Press any key to write it, Enter to send it.`); this.wait = this.i ? .35 : .6; },
        tick(dt) {
          const m = this.script[this.i], full = m?.[1].length;
          if (this.over) { this.wait -= dt; dirty = true; if (this.wait < 0) this.end(); return; }
          if (m[0] === "y") { this.rest += dt; if (m[2] === "pulls" && this.typed < full && this.rest > .9 && this.typed > Math.max(4, this.peak - 6)) { this.typed--; this.rest = .78; tick(true); } dirty = true; return; }
          if (this.wait > 0) { this.wait -= dt; return; }
          if (this.typed < full) { const was = Math.floor(this.typed); this.typed = calm() ? full : Math.min(full, this.typed + dt * (m[0] === "k" ? PACE.keeper : PACE.friend)); if (Math.floor(this.typed) !== was) { tick(m[0] === "k"); dirty = true; } if (this.typed >= full) { this.rest = 0; say(`${m[0] === "b" ? "Berta" : "The keeper"}: ${m[1]}`); } return; }
          this.rest += dt; dirty = true; if (this.rest > PACE.settle + (calm() ? m[1].length / 22 : .5)) { this.said.push(m); this.i++; this.next(); }
        },
        /** One box of the talk. Its right or left side is fixed, and it grows with what is written. */
        layout() {
          const { C, R } = tube, width = narrow ? 27 : 36, out = [], add = (m, typed, live) => {
            const all = CORE.wrap(m[1], width), lines = []; let left = Math.floor(typed); for (const l of all) { if (left <= 0 && lines.length) break; lines.push(l.slice(0, Math.max(0, left))); left -= l.length + 1; }
            const mine = m[0] === "y", done = typed >= m[1].length, label = !live ? "" : mine ? (done ? "ENTER" : "ANY KEY") : done ? "" : "WRITING", w = Math.max(...lines.map((l) => l.length), live ? (mine ? 7 : 8) : 0) + (live && mine && !done ? 1 : 0);
            out.push({ who: m[0], lines, w: Math.min(w, width + 1), h: lines.length + 2, label, live, mine, done });
          };
          this.said.forEach((m) => add(m, 999)); const m = this.script[this.i]; if (!this.over && m && (m[0] === "y" || this.wait <= 0)) add(m, this.typed, true);
          let r = 1; for (const b of out) { b.r = r; r += b.h; b.c = b.mine ? (narrow ? 1 : 2) : (narrow ? C - 2 : C - 3) - b.w - 3; } if (this.over) r += 3;
          const up = Math.max(0, r - (R - 2)); for (const b of out) b.r -= up; this.foot = r - up - 3; return out;
        },
        draw() {
          const { C, R, cells } = tube, boxes = this.layout();
          for (const b of boxes) {
            const red = b.who === "k", ink = red ? RED : WHITE, c1 = b.c + b.w + 3, r1 = b.r + b.h - 1; if (r1 < 1) continue;
            tube.box(b.c, b.r, c1, r1, red ? RED : GREY); b.lines.forEach((l, i) => tube.text(b.c + 2, b.r + 1 + i, l, ink));
            if (red) tube.band(Math.max(1, b.r) + .1, r1 + .9);
            if (b.label) { let t = b.label; if (!b.mine && !calm()) { const rnd = CORE.random(Math.floor(clock * 9)); t = [...t].map(() => "ABDEGIKLNORSTUW"[Math.floor(rnd() * 15)]).join(""); }; tube.label(c1 - t.length, r1, t, red ? RED : GREY); }
            if (b.live && (!b.done || b.mine) && (blink(this.rest) || calm() || !b.mine)) { const l = b.lines.length - 1; tube.set(b.c + 2 + b.lines[l].length, b.r + 1 + l, "█", ink); }
          }
          for (let c = 0; c < C; c++) { cells[c].ch = " "; cells[c].back = 0; }
          if (this.over) { const t = "-- LINE CUT --", a = Math.floor((C - t.length) / 2) - 2; tube.box(a, this.foot, a + t.length + 3, this.foot + 2); tube.text(a + 2, this.foot + 1, t.slice(0, calm() ? 99 : Math.floor((2.2 - this.wait) * 30)), GREY); }
          frame(n === 0 || n < 0 ? "xerra: Berta" : "xerra: ?", "press ESC to hang up"); for (let c = 0; c < 1; c++) tube.set(c, R - 1, "└", GREY);
        },
        end() {
          if (n < 0) return files("", "line.exe"); reach(STEP.SPIDER + [0, 2, 5][n]);
          if (n === 0) files("", "spider.exe"); else if (n === 1) { files("", "CELLAR"); } else files("CELLAR", "last.txt");
        },
        key(k) {
          if (k === "Escape") { S.back(); return files("", "line.exe"); } const m = this.script[this.i]; if (this.over) { this.wait = Math.min(this.wait, .15); return; }
          if (m[0] !== "y") { if (this.wait > 0) this.wait = 0; else if (this.typed < m[1].length) this.typed = m[1].length - .01; else this.rest = 9; return; }
          if (this.typed >= m[1].length) { if (k === "Enter" || k === "tap") { S.open(); this.said.push(m); this.i++; this.next(); } return; }
          this.typed = Math.min(m[1].length, this.typed + 2); this.peak = Math.max(this.peak, this.typed); this.rest = 0; tick();
        },
        click() { this.key("tap"); },
      };
    },

    /* ---- the word of the cellar ---- */
    lock: () => ({
      typed: "", wrong: 0,
      enter() { word.value = ""; word.hidden = false; this.place(); word.focus({ preventScroll: true }); say("The cellar is shut. What was the name of the boat? Write it and press Enter."); },
      place() { const m = tube.C / 2, r = this.top() + 5, d = canvas.width / $("glass").clientWidth, a = tube.bend(m - 9 - tube.C / 2, r - tube.R / 2), b = tube.bend(m + 9 - tube.C / 2, r + 3 - tube.R / 2); Object.assign(word.style, { left: `${a[0] / d}px`, top: `${a[1] / d}px`, width: `${(b[0] - a[0]) / d}px`, height: `${(b[1] - a[1]) / d}px` }); },
      top() { return narrow ? 7 : 8; },
      tick() { if (word.value !== this.typed) { this.typed = word.value; tick(); } dirty = true; },
      draw() {
        const r = this.top(), n = this.typed.length, w = Math.max(9, n + 1), a = Math.floor((tube.C - w) / 2) - 2; centre(r, "THE CELLAR IS SHUT.", RED); tube.band(r + 2 / 16, r + 13 / 16, .12);
        centre(r + 2, "Say the word, or leave it alone.", GREY); centre(r + 3, "What was the name of the boat?", GREY);
        tube.box(a, r + 5, a + w + 3, r + 7); tube.text(a + 2, r + 6, "*".repeat(n)); if (blink(this.t) || calm()) tube.set(a + 2 + n, r + 6, "█"); tube.label(a + w - 2, r + 7, "ENTER", GREY);
        if (this.wrong) { centre(r + 10, "it is written down somewhere:", GREY); centre(r + 11, "look in LETTERS and PICTURES", GREY); } const t = "press ESC to leave it"; centre(tube.R - 3, t, GREY); zone(0, tube.R - 4, tube.C, tube.R, () => key("Escape")); zone(a, r + 7, a + w + 3, r + 7, () => key("Enter"));
      },
      key(k) {
        if (k === "Escape") { S.back(); canvas.focus({ preventScroll: true }); return files("", "CELLAR"); } if (k !== "Enter" || !word.value.trim()) return;
        canvas.focus({ preventScroll: true }); if (CORE.says(word.value)) { reach(STEP.CELLAR); S.open(); tone(900, .3, { at: .12 }); say("The cellar opens."); return files("CELLAR", "spider.exe"); }
        S.no(); show("noise", "NO BOAT OF THAT NAME", ["lock"], () => { view.wrong = 1; });
      },
      click() { word.focus({ preventScroll: true }); },
    }),

    /* ---- the machine says no: red blocks, one second ---- */
    noise: (text, back, then) => ({
      enter() { say(text); hiss(.5, .05, 500); },
      tick() { if (this.t > 1.1) this.key(); },
      draw() { const { C, R } = tube, low = R - 9; frame(); if (!calm()) { noise(1, 1, C - 2, low, 41, .5, RED, 2); tube.erase(Math.floor(C / 2) - 13, 2, Math.floor(C / 2) + 13, 2); } tube.band(1, low + 1, .3); centre(2, text); centre(R - 4, "THE DRAWERS STAY SHUT.", RED); tube.band(R - 3.9, R - 3.1, .12); centre(R - 3, text); },
      key() { const [v, ...a] = back; if (v === "files") files(...a); else show(v, ...a); then?.(); }, click() { this.key(); },
    }),

    /* ---- blocks, a ring that comes near, static; or static with a hole and red words ---- */
    cut: (kind, next, text) => {
      const old = tube.cells.map((q) => ({ ...q })), rnd = CORE.random(5), when = old.map(() => rnd()), bit = old.map(() => BITS[Math.floor(rnd() * BITS.length)]);
      const a = PACE.dissolve, b = a + PACE.ring, end = kind === "open" ? b + PACE.still : 2.6;
      return {
        enter() { say(text); if (kind === "open") hiss(.9, .03, 3000); },
        tick(dt) { const was = this.t - dt; if (this.t > (calm() ? 1.2 : end)) return this.key(); if (calm()) return; if (kind !== "open" || this.t < b + .1) dirty = true; if (kind === "open" && was < b && this.t >= b) hiss(2, .03, 1400); },
        draw() {
          const { C, R } = tube, t = this.t; if (calm()) return void centre(Math.floor(R / 2), text, kind === "open" ? WHITE : RED);
          if (kind !== "open") { bands(true); const lines = CORE.wrap(text, 20), r = Math.floor(R / 2) - 1; let left = Math.floor(t * PACE.keeper); lines.forEach((l, i) => { const c = Math.round((C - l.length) / 2); if (left > 0) { tube.text(c, r + i, l.slice(0, left), RED); tube.band(r + i + .1, r + i + .95, .1); } left -= l.length; }); return; }
          if (t < a && old.length === C * R) old.forEach((q, i) => { const d = t / a - when[i] * .8; if (d < 0) Object.assign(tube.cells[i], q); else if (d < .2 && q.ch !== " ") Object.assign(tube.cells[i], { ch: bit[i], ink: q.ink === RED ? RED : WHITE, back: 0 }); });
          if (t > a * .45 && t < b) { // the ring grows from the middle until it is past the page
            const k = (t - a * .45) / (b - a * .45), h = (1 + 27 * k ** 1.8) * R / 24, w = h * 1.3 * (C / 64) / (R / 24), thick = .3;
            for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const x = Math.abs(c + .5 - C / 2) / w, y = Math.abs(r + .5 - R / 2) / h, m = Math.max(x, y); if (m < 1 && m > 1 - thick) tube.set(c, r, m > .97 ? "▒" : m < 1 - thick + .05 ? "░" : "█"); }
          }
          if (t >= b) bands(false);
        },
        key() { show(...next); }, click() { this.key(); },
      };
    },

    /* ---- the spider: time goes on when she does ---- */
    spider: (n, path) => ({
      n, game: new Spider(WALLS[n]), from: path,
      enter() { const w = WALLS[n]; say(`Spider, wall ${n + 1} of 3. ${w.say.join(" ")} Arrows are one step, Space waits one beat.`); },
      place() { return narrow ? [2, 1] : [3, 3]; },
      paint(game, light = false) { // the wall, the water and the spider
        const [c0, r0] = this.place(), { rows } = game.wall;
        rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") tube.set(c0 + x, r0 + y, "▀", GREY); }));
        const wy = 0, wx = rows[0].indexOf("W"), open = !game.left.includes(true); tube.box(c0 + wx, r0 + wy, c0 + wx + 5, r0 + wy + 1, open ? WHITE : GREY); if (open) for (let c = 1; c < 5; c++) { tube.set(c0 + wx + c, r0, "▒"); tube.set(c0 + wx + c, r0 + 1, "▒"); }
        game.wall.rain.forEach(([x, , speed], i) => { for (const y of game.drops(i)) { if (!light && !game.done) for (let k = 1; k <= speed; k++) if (y + k < game.wet[i]) tube.set(c0 + x, r0 + y + k, "°", DARK); } for (const y of game.drops(i)) tube.set(c0 + x, r0 + y, "¡"); });
        game.moths.forEach(([x, y], i) => { if (game.left[i]) tube.set(c0 + x, r0 + y, "^"); });
        const back = game.hit ? 1 : 0; tube.set(c0 + game.x, r0 + game.y, "@", WHITE, back); if (game.hit) tube.band(r0 + game.y, r0 + game.y + 1); else tube.set(c0 + game.x, r0 + game.y, "@", WHITE, 1);
      },
      draw() {
        const g = this.game, { C, R } = tube; frame(`SPIDER by O. wall ${n + 1} of 3`, "press ESC to quit"); this.paint(g);
        const caught = g.left.filter((v) => !v).length, best = saved.best[n], c = narrow ? 2 : 40; let r = narrow ? 20 : 3;
        const row = (a, b) => { tube.text(c, r, a, GREY); tube.text(c + (narrow ? 8 : 9), r++, String(b)); };
        if (narrow) { tube.text(2, r, `steps ${g.t}`, GREY); if (g.moths.length) tube.text(14, r, `moths ${caught}/${g.moths.length}`, GREY); if (best) tube.text(26, r, `best ${best}`, GREY); r += 2; } else { row("steps", g.t); if (g.moths.length) row("moths", `${caught} of ${g.moths.length}`); if (best) row("best", best); r = 7; }
        if (g.hit) { tube.text(c, r, "WASHED DOWN.", RED); tube.band(r + .1, r + .9, .12); tube.text(c, r + 1, "any key: try again"); if (g.falls > 2) tube.text(c, r + 2, "N: next wall", GREY); zone(c, r + 2, C, r + 2, () => key(g.falls > 2 ? "n" : "Enter")); return; }
        if (narrow) CORE.wrap(WALLS[n].say.join(" "), 34).forEach((l) => tube.text(c, r++, l, GREY)); else { WALLS[n].say.forEach((l) => tube.text(c, r++, l)); r = 13; tube.text(c, r++, "arrows  one step", GREY); tube.text(c, r++, "space   wait a beat", GREY); r++; tube.text(c, r++, "° the water, after", GREY); tube.text(c, r++, "  your next step", GREY); }
      },
      key(k) {
        const g = this.game; if (k === "Escape") { S.back(); return files(this.from, "spider.exe"); }
        if (g.hit) { if (k === "n" || k === "N") return this.won(); g.reset(); S.move(); return; }
        const dir = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D", " ": ".", ".": ".", a: "L", d: "R", w: "U", s: "D" }[k]; if (!dir) return;
        const left = g.left.filter(Boolean).length; if (!g.move(dir)) return S.no(); if (g.hit) { S.no(); hiss(.25, .05, 900); return say("Washed down. Press any key to try again."); } S.drop(); if (g.left.filter(Boolean).length < left) S.moth();
        if (g.done) { if (!saved.best[n] || g.t < saved.best[n]) saved.best[n] = g.t; keep(); say(`Wall ${n + 1} climbed in ${g.t} steps.`); this.won(); }
      },
      won() { show("words", n, this.from, this.game); },
      click(c, r) { const g = this.game, [c0, r0] = this.place(), dx = c - c0 - g.x, dy = r - r0 - g.y; if (g.hit) return this.key("Enter"); this.key(!dx && !dy ? " " : Math.abs(dx) > Math.abs(dy) * 2 ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : dy < 0 ? "ArrowUp" : "ArrowDown"); },
    }),

    /* ---- two giant words, one second each, over the climb played again ---- */
    words: (n, path, game) => {
      const sum = PACE.words.reduce((a, b) => a + b), KIND = ["thin", "", "heavy", "thin", "heavy", "thin", "heavy"], replay = new Spider(WALLS[n]), room = VIEWS.spider(n, path);
      return {
        enter() { say("Keep still."); this.kind = ""; tube.over = null; },
        phase() { let t = this.t; for (let i = 0; i < KIND.length; i++) { if (t < PACE.words[i]) return KIND[i]; t -= PACE.words[i]; } return ""; },
        tick() {
          if (this.t > (calm() ? 3 : sum)) return this.key(); const k = calm() ? "both" : this.phase(); if (k !== this.kind) { this.kind = k; dirty = true; if (k === "thin") S.thin(); if (k === "heavy") S.heavy(); }
          if (calm()) return; const at = Math.floor(this.t * 9) % (game.path.length + 6); if (at !== this.at) { if (at < (this.at ?? 0)) replay.reset(); while (replay.path.length <= Math.min(at, game.path.length - 1)) replay.move(game.path[replay.path.length]); this.at = at; dirty = true; } if (this.kind === "thin" && Math.floor(this.t * 8) !== this.q) { this.q = Math.floor(this.t * 8); dirty = true; }
        },
        draw() { frame(); room.paint(calm() ? game : replay, true); centre(tube.R - 2, "press ENTER to go on"); const k = this.kind; tube.over = (g) => { if (k === "both") { giant(g, "thin", -.115); giant(g, "heavy", .1); } else if (k) giant(g, k, 0, calm() ? 0 : this.q); }; },
        key() {
          tube.over = null; const last = n === 0 ? STEP.SPIDER : n === 2 ? STEP.CELLAR : -1;
          if (saved.step === last) { reach(last + 1); return show("cut", "hole", ["line"], n ? "SO YOU GOT TO THE TOP" : "WHO IS THERE"); }
          if (saved.step === STEP.SPIDER || n === 2) return files(path, "spider.exe"); show("cut", "open", ["spider", n + 1, path], `wall ${n + 2}`);
        },
        click() { this.key(); },
      };
    },

    /* ---- lamps ---- */
    lamps: (_, path) => ({
      at: 12, level: 4, game: null,
      enter() { this.game ??= new Lamps(Math.random, this.level); say("Lamps. Put out every lamp. A lamp also turns the ones next to it."); },
      place() { return narrow ? [2, 2] : [6, 3]; },
      draw() {
        const g = this.game, [c0, r0] = this.place(), c = narrow ? 2 : 42; let r = narrow ? 19 : 4; frame("LAMPS", "press ESC to quit");
        g.on.forEach((on, i) => { const x = c0 + (i % 5) * 7, y = r0 + Math.floor(i / 5) * (narrow ? 3 : 4), h = narrow ? 1 : 2; for (let a = 0; a < h; a++) for (let b = 1; b < 5; b++) tube.set(x + b, y + 1 + a - (narrow ? 1 : 0), on ? "█" : "░", on ? WHITE : DARK);
          const y0 = y + (narrow ? 0 : 1); if (i === this.at) { for (let a = 0; a < h; a++) { tube.set(x, y0 + a, "[", WHITE, 1); tube.set(x + 5, y0 + a, "]", WHITE, 1); } tube.band(y0, y0 + h); } zone(x, y0, x + 5, y0 + h - 1, () => { this.at = i; this.press(); }); });
        const lines = g.done ? ["ALL DARK.", `${g.turns} turns.`, "", "ENTER: a harder one"] : ["Put out every lamp.", "", "A lamp also turns", "the ones beside it."]; (narrow ? lines.filter(Boolean) : lines).forEach((l) => tube.text(c, r++, l)); r++; if (!g.done) tube.text(c, r, `turns  ${g.turns}`, GREY);
      },
      press() { const g = this.game; if (g.done) { this.level = Math.min(9, this.level + 1); this.game = new Lamps(Math.random, this.level); S.open(); return say("New lamps."); } g.press(this.at); tone(g.on[this.at] ? 640 : 320, .07); const left = g.on.filter(Boolean).length; if (g.done) { S.moth(); say(`All dark in ${g.turns} turns. Press Enter for a harder one.`); } else say(`Lamp ${this.at % 5 + 1}, row ${Math.floor(this.at / 5) + 1}, is ${g.on[this.at] ? "on" : "off"}. ${left} on.`); },
      key(k) { const x = this.at % 5, y = Math.floor(this.at / 5), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (d) { this.at = (y + d[1] + 5) % 5 * 5 + (x + d[0] + 5) % 5; S.move(); say(`Lamp ${this.at % 5 + 1}, row ${Math.floor(this.at / 5) + 1}, ${this.game.on[this.at] ? "on" : "off"}`); } else if (k === "Enter" || k === " ") this.press(); else if (k === "Escape") { S.back(); files(path, "lamps.exe"); } },
    }),

    /* ---- off ---- */
    off: () => ({
      enter() { say("The machine is off. Press any key to turn it on."); tone(900, .5, { type: "sine", to: 60, gain: .06 }); if (calm()) this.t = 2; },
      tick() { if (this.t < 1.7) dirty = true; },
      draw() { const { C, R } = tube, t = this.t, r = Math.floor(R / 2); if (t < .25) { const h = Math.round((1 - t / .25) * R / 2); for (let y = r - h; y <= r + h; y++) for (let c = 0; c < C; c++) tube.set(c, y, "░", GREY); } else if (t < .6) { const w = Math.round((1 - (t - .25) / .35) * C / 2); for (let c = C / 2 - w; c < C / 2 + w; c++) tube.set(Math.round(c), r, "─"); } else if (t < 1.4) tube.set(C / 2, r, "▪", t < 1 ? WHITE : GREY); else centre(r, "press any key", DARK); },
      key() { if (this.t > .6) show("boot"); }, click() { this.key(); },
    }),
  };

  /** A giant word, bent like the rest of the glass. In a narrow window it is as wide as the page. */
  function giant(g, kind, shift, shake) {
    const { set, tall, pen } = PICTURES.WORDS[kind], { w, h, u, C, R } = tube, full = Math.min(w, h * 1.8), high = tall * full * (shift ? .6 : 1), wob = (i) => (kind === "thin" && shake !== undefined ? Math.sin(i * 2.6 + shake * 1.9) * .0045 : 0);
    g.save(); g.strokeStyle = "#fbffff"; g.lineWidth = pen * full * (shift ? .6 : 1); g.lineCap = kind === "thin" ? "round" : "butt"; g.lineJoin = kind === "thin" ? "round" : "miter";
    set.forEach(([ch, x, wide], n) => { for (const line of PICTURES.LETTERS[ch]) {
      g.beginPath(); line.forEach(([a, b], i) => { const p = i ? line[i - 1] : [a, b], parts = i ? 8 : 1; for (let k = 1; k <= parts; k++) { const X = p[0] + (a - p[0]) * k / parts, Y = p[1] + (b - p[1]) * k / parts, px = (x + X * wide - .5) * full * (shift ? .6 : 1) + wob(n + Y) * full, py = (Y - .5) * high + shift * full; const [sx, sy] = tube.bend(px / u, py / u / 2); if (i || k > 1) g.lineTo(sx, sy); else g.moveTo(sx, sy); } }); g.stroke();
    } });
    g.restore();
  }

  /* ---- hands ---- */
  function key(k) { view.key(k); dirty = true; }
  const PASS = new Set(["Tab", "Shift", "Control", "Alt", "Meta", "CapsLock", "Dead"]);
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || PASS.has(e.key) || /^F\d+$/.test(e.key)) return;
    const at = document.activeElement; if (at === word) { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); if (!e.repeat) key(e.key); } return; }
    if (at !== canvas && at !== document.body) return;
    // A key that is held down moves; it does not open one thing after another.
    e.preventDefault(); if (e.repeat && (e.key === "Enter" || e.key === "Escape") && !(view.name === "line" && e.key === "Enter")) return; key(e.key);
  });
  const under = (e) => { const b = canvas.getBoundingClientRect(), d = canvas.width / b.width; return tube.cell((e.clientX - b.x) * d, (e.clientY - b.y) * d); };
  const hit = ([c, r]) => zones.findLast(([a, b, x, y]) => c >= a && c <= x && r >= b && r <= y);
  canvas.addEventListener("click", (e) => { if (view.name === "files" && view.t < .35) return; // a press too many on the line must not choose a drawer
    const at = under(e), z = hit(at); if (z) z[4](); else view.click?.(...at); if (view.name !== "lock") canvas.focus({ preventScroll: true }); dirty = true; });
  canvas.addEventListener("pointermove", (e) => canvas.classList.toggle("press", !!hit(under(e)) || (!!view.click && view.name !== "files")));
  $("pad").addEventListener("pointerdown", (e) => e.preventDefault());
  $("pad").addEventListener("click", (e) => { const k = e.target.closest("button")?.dataset.key; if (k) key(k); });
  function sound(on) { loud = on; if (on) { audio ??= new AudioContext(); audio.resume(); tone(600, .06); } $("sound").setAttribute("aria-pressed", String(on)); dirty = true; }
  $("sound").addEventListener("click", () => sound(!loud));
  function again() { saved = { ...saved, step: 0, best: {} }; keep(); show("boot"); }
  $("again").addEventListener("click", () => { again(); canvas.focus({ preventScroll: true }); });

  /* ---- time ---- */
  function paint() { dirty = false; tube.clear(); zones = []; view.draw(); tube.draw(); if (view.place && !word.hidden) view.place(); }
  function advance(dt) { clock += dt; view.t += dt; view.tick?.(dt); }
  let before = 0;
  function loop(now) { const dt = Math.min(.1, (now - before) / 1000); before = now; if (!stopped) { advance(dt); if (dirty) paint(); } requestAnimationFrame(loop); }

  // For tests and captures. Not part of the machine.
  const app = window.DRAWER = {
    CORE, tube, saved: () => saved, get view() { return view; }, show, files, key, paint, now: null,
    stop() { stopped = true; }, go() { stopped = false; }, at(s) { saved.step = s; }, run(seconds, dt = .05) { for (let t = 0; t < seconds - 1e-6; t += dt) advance(dt); paint(); },
    text: () => Array.from({ length: tube.R }, (_, r) => tube.cells.slice(r * tube.C, (r + 1) * tube.C).map((q) => q.ch).join("").trimEnd()).join("\n"),
    cellPoint(c, r) { const b = canvas.getBoundingClientRect(), d = canvas.width / b.width, p = tube.bend(c + .5 - tube.C / 2, r + .5 - tube.R / 2); return [b.x + p[0] / d, b.y + p[1] / d]; },
  };
  tube.glow = saved.glow; tube.curve = saved.curve;
  show("boot"); fit(); new ResizeObserver(fit).observe($("glass")); addEventListener("resize", fit); still.addEventListener("change", () => { dirty = true; });
  canvas.focus({ preventScroll: true }); requestAnimationFrame((t) => { before = t; loop(t); });
})();
