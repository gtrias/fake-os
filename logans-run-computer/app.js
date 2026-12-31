"use strict";
/* DOMEWARDEN on the page: clock, picture, buttons, keys, pointer and sound. window.DOMEWARDEN is for tests and captures. */
(() => {
  const R = RULES, { W, H, D, clamp, ease, rand } = VIEW, $ = (id) => document.getElementById(id), stage = $("stage"), pen = stage.getContext("2d", { alpha: false });
  const still = matchMedia("(prefers-reduced-motion: reduce)"), INKS = ["#dfeaf0", "#e8a93a", "#2fdcc2", "#ea5a40"], MORPH = 3.7 /* s, measured on one uncut shot */, ROW = .08, SURGE = 9;
  const g = R.fresh(), whole = (k) => R.whole(g, k), fits = (k) => g.rings[k].filter((r) => !r).length;
  const S = { t: 0, tab: "hall", view: "tray", cut: 1, from: null, level: [1, 1, 1, 1], house: 1, day: 0, key: 1, lit: 0, sign: 0, green: 0, sweep: 0, busy: 0, surge: 0, spin: 0, sparks: [], flash: 0, cam: 1, link: 0, who: 0, fill: [0, 1, 2, 3].map((k) => fits(k) / 4), turn: R.BOARDS.map((b) => b.start.map((r) => r > 6 ? r - 12 : r)), over: -1, note: "" };
  let held = false, frame = 0, last = 0, quality = 1, drag = null, dirty = true, draws = 0;

  /* ---- clock: everything that moves goes to where the rules say it is ---- */
  const VIEWS = { tray: "tray", screen: "screen", board: "board", scan: "scan", judge: "scan", surge: "board" }, wanted = () => S.tab === "link" ? "link" : VIEWS[g.at] ?? "hall";
  const go = (from, to, by) => Math.abs(to - from) <= by ? to : from + Math.sign(to - from) * by;
  const aim = () => ({ house: g.at === "open" || g.at === "out" ? .55 : 1, day: g.at === "open" ? .45 : g.at === "out" ? 1 : 0, level: S.level.map((_, k) => g.at === "open" || g.at === "out" ? 0 : ["tray", "hall", "screen", "left"].includes(g.at) ? 1 : whole(k) ? 1 : .38), green: g.at === "judge" || g.heard ? 1 : 0 });
  function step(dt) {
    const quick = still.matches; S.t += dt; let moves = false; const to = (key, v, speed, on = S) => { if (on[key] !== v) { on[key] = quick ? v : go(on[key], v, dt * speed); moves = true; } };
    if (S.view !== wanted()) { S.view = wanted(); S.cut = quick ? 1 : 0; S.lit = S.sign = 0; S.cam = quick ? 1 : 0; S.busy = 6; S.over = -1; moves = true; }
    to("cut", 1, 2.6); const a = aim(); to("house", a.house, .8); to("day", a.day, .5); a.level.forEach((v, k) => to(k, v, 1.4, S.level)); to("green", a.green, 1.6);
    if (S.view === "screen") { to("lit", 1, 5); if (S.lit === 1 && !S.sign) { S.sign = 1; tone("sign"); moves = true; } } /* the sign comes at once, without a fade */
    if (S.view === "board") { to("cam", 1, 1.3); for (let k = 0; k < 4; k++) { to(k, fits(k) / 4, 1 / (25 * ROW), S.fill); for (let r = 0; r < 4; r++) { if (drag?.moved && drag.k === k && drag.r === r) continue; const want = g.rings[k][r], now = S.turn[k][r], near = want + 12 * Math.round((now - want) / 12); if (now !== near) to(r, near, 7, S.turn[k]); } } }
    if (S.view === "scan" && S.busy > 0 && !quick) { S.busy -= dt; S.sweep = 46 * Math.sin(S.t * 1.1); moves = true; }
    if (S.view === "link" && S.who !== g.caller && !g.linked) { S.who = g.caller; moves = true; }
    if (S.view === "link") { const was = S.link; if (g.linked) to("link", 1, 1 / MORPH); else to("link", 0, 1.2); if (was < 1 && S.link === 1) { tone("whole"); words(); } }
    if (g.at === "surge" && S.tab === "hall") { surge(dt, quick); moves = true; } else if (S.flash > 0 || S.sparks.length) { S.flash = Math.max(0, S.flash - dt * 1.4); fly(dt); moves = true; }
    return moves;
  }
  function fly(dt) { for (const p of S.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.life -= dt * p.fade; } S.sparks = S.sparks.filter((p) => p.life > 0 && p.y < H + 60); }
  function surge(dt, quick) {
    const old = S.surge; S.surge += dt * (quick ? 2 : 1); const at = (s) => old < s && S.surge >= s;
    if (!quick) { S.spin += dt * (.25 + 2.2 * ease(S.surge / SURGE)); S.flash = Math.max(0, S.flash - dt * 1.4); if (at(2.4) || at(6)) S.flash = .5; if (at(4.4)) S.flash = .85; if (at(8.2)) S.flash = 1.4;
      if (S.surge > 1.6 && S.surge < 8.6) for (let i = 0; i < 3 && S.sparks.length < 150; i++) { const n = S.t * 997 + i * 31, u = rand(n) * TAU, v = 160 + 620 * rand(n + 1), left = rand(S.surge | 0) < .6; S.sparks.push({ x: (left ? 640 : 1190) * D, y: (left ? 355 : 300) * D, vx: Math.cos(u) * v, vy: Math.sin(u) * v - 180, life: .6 + .5 * rand(n + 2), fade: .7 + rand(n + 3), w: 1.4 + 2.4 * rand(n + 4), warm: rand(n + 5) < .55 }); } }
    fly(dt); if ((old * 2 | 0) !== (S.surge * 2 | 0)) tone("tick"); if (S.surge >= SURGE) does("calm");
  }
  const TAU = Math.PI * 2;

  /* ---- picture ---- */
  const FOCUS = { tray: 1010, hall: 1085, screen: 968, board: 960, scan: 975, link: 660 };
  function fit() { const w = stage.clientWidth, h = stage.clientHeight, k = Math.max(w / W, h / H), half = w / k / 2; return { w, h, k, x: clamp(FOCUS[S.view], half, W - half) - half }; }
  const PLAY = { x: 1588, y: 94, s: .9 }, board = () => { const e = g.at === "surge" ? 0 : ease(S.cam), s = 1 + (PLAY.s - 1) * e; return [s, 0, 0, s, e * (960 - PLAY.x * s), e * (401 - PLAY.y * s)]; };
  function lamps(k, side) {
    if (g.at !== "surge") return (mx, row) => clamp(S.fill[k] * 25 - (24 - row)); const t = S.surge, end = clamp((t - 7.4) / 1.2);
    return (mx, row, col) => { if (still.matches) return row / 25 > t / SURGE * 1.1 ? 1 : 0; const wave = t < 2.6 || t > 4.4 && t < 6 ? 1 : ((Math.floor(t / ROW) + row + side * 5) % 25) < 13 + t ? 1 : .15; return end > rand(row * 25 + col + side) ? 0 : wave; };
  }
  const look = (k, side, sel) => ({ turn: g.at === "surge" ? [0, 0, 0, 0] : S.turn[k], sel, lamps: lamps(k, side), spin: g.at === "surge" && !still.matches ? S.spin : 0, eye: g.at === "surge" ? 1 : .45 + .55 * S.fill[k], drawing: g.at === "surge" ? clamp(1 - S.surge / 2.2) * .8 : 1 });
  function draw() {
    const f = fit(), dpr = Math.min(devicePixelRatio || 1, W / f.w), q = quality, w = Math.max(1, Math.round(f.w * dpr * q)), h = Math.max(1, Math.round(f.h * dpr * q)); if (stage.width !== w || stage.height !== h) { stage.width = w; stage.height = h; }
    const k = f.k * w / f.w, c = pen, v = S.view; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.setTransform(k, 0, 0, k, -f.x * k, 0);
    if (v === "tray" || v === "hall") { VIEW.room(c, v, { house: S.house, level: S.level, day: S.day, key: g.at === "tray", t: 0 }); if (v === "hall") { if (g.at === "boards" && S.over >= 0) VIEW.outline(c, VIEW.SPOT[S.over], .95); if (g.at === "open") VIEW.outline(c, VIEW.DOOR, .8); } }
    else if (v === "screen") VIEW.screen(c, { lit: S.lit, sign: S.sign });
    else if (v === "board") { const m = board(); c.transform(...m); const s = g.at === "surge", pair = s ? S.surge < 4.4 ? [0, 1] : [1, 2] : [(g.board + 3) % 4, g.board]; VIEW.wall(c, 1); VIEW.board(c, "left", pair[0], look(pair[0], 1, -1)); VIEW.board(c, "right", pair[1], look(pair[1], 0, s || whole(g.board) ? -1 : g.ring)); if (S.sparks.length) VIEW.sparks(c, S.sparks); VIEW.flash(c, 640 * D, 260 * D, S.flash); if (s && S.surge > SURGE - .8) { c.fillStyle = "#000"; c.globalAlpha = clamp((S.surge - SURGE + .8) / .8); c.fillRect(-900, -900, 3800, 2600); } }
    else if (v === "scan") VIEW.scan(c, { green: S.green, sweep: S.sweep, t: S.t });
    else VIEW.link(c, { p: S.link, who: S.who, t: S.t });
    if (S.cut < 1) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - ease(S.cut); c.fillStyle = "#000"; c.fillRect(0, 0, w, h); } c.globalAlpha = 1; dirty = false; draws++;
  }
  /* Nothing is drawn while nothing moves. A slow machine gets a smaller picture while it moves, and one fine picture at rest. */
  function tick(now) {
    frame = 0; if (held) return; const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; const moves = step(dt);
    if (moves || dirty) { const t = performance.now(); draw(); pen.getImageData(0, 0, 1, 1); const took = performance.now() - t; if (took > 400) quality = .35; else if (took > 70) quality = Math.max(.35, quality * .75); else if (took < 25 && quality < 1) quality = Math.min(1, quality * 1.08); if (!moves && quality < 1 && took / quality / quality < 400) { quality = 1; dirty = true; } }
    if (moves || dirty) wake();
  }
  function wake() { if (!frame && !held) { if (!last || performance.now() - last > 200) last = performance.now(); frame = requestAnimationFrame(tick); } }
  const touch = () => { dirty = true; wake(); };

  /* ---- words and buttons ---- */
  const LABEL = { tray: () => "A dark hall of black glass. Four lit boards hang on a slope at the left. In front, a glass cylinder with a round green tray, and over it a glowing key with a wide ring.", hall: () => g.at === "out" || g.at === "open" ? "The hall with its boards dark. Daylight stands in the narrow door of the back wall and lies on the floor." : "The hall. An empty black chair stands on a cloud of light, under another one. Four boards, white, amber, cyan and red, hang on the slope at the left.", screen: () => "A grey screen on black, with one pale sign: a key with a wide ring and two teeth.", board: () => g.at === "surge" ? "Two boards at full power. Their rings spin, rows of bulbs run upwards, sparks fall." : `The ${R.BOARDS[g.board].name.toLowerCase()} board: bulbs around a round lamp and four rings that carry a drawing. ${whole(g.board) ? "The drawing is whole: " + R.BOARDS[g.board].thing + "." : fits(g.board) + " of 4 rings fit."}`, scan: () => S.green || g.heard ? "A face in green light, red above and blue below." : "A head from the side in red light, behind upright bars.", link: () => g.linked ? "A dark booth in a blue wall. A cloud of coloured threads becomes a person." : "An empty dark booth in a blue wall, beside a lattice of light." };
  const choices = () => S.tab === "link" ? [{ id: "call", label: g.linked ? "Say goodbye" : "Call" }, { id: "caller:1", label: "Next person" }, { id: "caller:-1", label: "Person before" }, { id: "hall", label: "Back to the hall" }] : R.choices(g);
  function words() {
    const view = wanted(), link = S.tab === "link", p = R.CALLERS[g.caller]; $("goal").textContent = link ? "The Linkline brings one person at a time into the booth, to talk. They have all noticed something." : R.goal(g);
    $("who").textContent = link ? p.name : g.at === "tray" || g.at === "left" || g.at === "hall" ? "DOMEWARDEN, the computer of Merrow" : "DOMEWARDEN"; const say = link ? g.linked ? S.link === 1 ? whole(g.caller) ? p.after : p.before : "…" : "Waiting to be called." : [g.say, R.ask(g)].filter(Boolean).join(" ");
    if ($("say").textContent !== say) $("say").textContent = say; if ($("note").textContent !== S.note) $("note").textContent = S.note;
    stage.setAttribute("aria-label", LABEL[view]()); $("tab-hall").setAttribute("aria-selected", !link); $("tab-link").setAttribute("aria-selected", link);
  }
  function buttons(keep) { /* the buttons are made again; the focus goes to the same one if it is still there, else to the way on */
    const box = $("acts"), at = document.activeElement, mine = at === document.body || $("desk").contains(at) && at.id !== "hint", id = at?.dataset?.do;
    box.replaceChildren(...choices().map(({ id, label }) => { const b = document.createElement("button"), k = /^(board|show):(\d)/.exec(id); b.type = "button"; b.dataset.do = id; b.textContent = label; if (k && !/^Next/.test(label)) { b.dataset.ink = k[2]; b.style.setProperty("--ink", INKS[k[2]]); if (whole(+k[2])) b.classList.add("read"); } return b; }));
    if (mine) (keep && [...box.children].find((b) => b.dataset.do === id) || box.firstElementChild).focus({ preventScroll: true });
  }
  function does(id) {
    const [verb, arg] = id.split(":"); S.note = ""; let got;
    if (verb === "link") { tab("link"); return; } if (verb === "hall") { tab("hall"); return; }
    if (verb === "call") { g.linked = !g.linked; if (g.linked) { S.who = g.caller; S.link = 0; } got = g.linked ? "link" : "back"; }
    else if (verb === "caller") { g.linked = false; g.caller = (g.caller + +arg + 4) % 4; got = "ring"; }
    else { got = R.act(g, id); if (verb === "judge") { S.surge = S.spin = S.flash = 0; S.sparks = []; } if (verb === "calm") { S.flash = 0; S.sparks = []; S.level.fill(0); } if (verb === "again") { S.fill = [0, 1, 2, 3].map((k) => fits(k) / 4); S.turn = g.rings.map((b) => b.map((r) => r > 6 ? r - 12 : r)); } if (got === "right") S.busy = 6; }
    tone(got); if (still.matches) step(0); words(); buttons(["turn", "ring", "call", "caller"].includes(verb) && got !== "whole"); touch();
  }
  function tab(name) { if (S.tab === name) return; S.tab = name; S.note = ""; if (name === "link") { g.linked = false; S.link = 0; } if (still.matches) step(0); words(); buttons(false); touch(); }
  $("acts").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) does(b.dataset.do); });
  $("acts").addEventListener("focusin", (e) => { const k = /^board:(\d)/.exec(e.target.dataset.do ?? ""); if (g.at === "boards") { S.over = k ? +k[1] : -1; touch(); } });
  const hint = () => { S.note = S.tab === "link" ? "Call somebody. After you have read a board, call again." : R.hint(g); words(); };
  $("hint").addEventListener("click", hint); $("tab-hall").addEventListener("click", () => tab("hall")); $("tab-link").addEventListener("click", () => tab("link"));

  /* ---- keys ---- */
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; const k = e.key; if (k === "Enter" && e.repeat && $("acts").contains(e.target)) { e.preventDefault(); return; } /* a key held down does not run through the talk */ if (k === "F1" || k === "F2") { e.preventDefault(); tab(k === "F1" ? "hall" : "link"); return; } if (e.target.closest?.(".site-bar")) return;
    const has = (id) => choices().some((c) => c.id === id), list = [...$("acts").children], playing = S.tab === "hall" && g.at === "board" && !whole(g.board);
    if (/^Arrow/.test(k)) { e.preventDefault(); const next = k === "ArrowRight" || k === "ArrowDown";
      if (playing) { if (k === "ArrowRight") does("turn:1"); else if (k === "ArrowLeft") does("turn:-1"); else { const row = g.rings[g.board], by = k === "ArrowUp" ? 1 : 3; let r = g.ring; for (let i = 0; i < 4; i++) { r = (r + by) % 4; if (row[r]) break; } g.ring = r; tone("ring"); words(); touch(); } }
      else if (S.tab === "link") does(next ? "caller:1" : "caller:-1"); else { const i = list.indexOf(document.activeElement); list[i < 0 ? 0 : (i + (next ? 1 : -1) + list.length) % list.length]?.focus(); } }
    else if (/^[1-4]$/.test(k)) { const id = ["board:", "show:"].map((p) => p + (k - 1)).find(has); if (id && S.tab === "hall") does(id); }
    else if (k === "Escape") { if (S.tab === "link") tab("hall"); else if (has("boards")) does("boards"); }
    else if (k === "h" || k === "H" || k === "?") hint();
  });

  /* ---- pointer: the things in the picture ---- */
  const place = (e) => { const r = stage.getBoundingClientRect(), f = fit(); return [(e.clientX - r.left) / f.k + f.x, (e.clientY - r.top) / f.k]; };
  function onBoard([x, y]) { const m = board(), px = (x - m[4]) / m[0] / D, py = (y - m[5]) / m[3] / D, [a, b, c, d, e, f] = VIEW.SLOT.right, det = a * d - b * c, u = (d * (px - e) - c * (py - f)) / det - 250, v = (a * (py - f) - b * (px - e)) / det - 250; return { r: Math.hypot(u, v), t: Math.atan2(v, u) }; }
  function under(p) { /* what a press here would do */
    if (S.tab === "link") return p[0] < VIEW.W * .39 ? "call" : null; if (g.at === "tray") return Math.abs(p[0] - 1209) < 210 && p[1] > 330 ? "take" : null; if (g.at === "hall") return Math.abs(p[0] - 1165) < 200 && p[1] > 320 ? "sit" : null;
    if (g.at === "boards") { const k = VIEW.SPOT.findIndex((q) => VIEW.inside(q, ...p)); return k < 0 ? null : "board:" + k; } if (g.at === "open") return VIEW.inside(VIEW.DOOR, ...p) || p[0] > 1400 && p[0] < 1570 && p[1] > 250 ? "door" : null; return null;
  }
  const ringAt = (p) => { if (S.tab !== "hall" || g.at !== "board" || whole(g.board)) return -1; const q = onBoard(p); if (q.r < VIEW.BAND[0] || q.r > 165) return -1; const r = Math.min(3, VIEW.BAND.findLastIndex((b) => b <= q.r)); return g.rings[g.board][r] ? r : -1; };
  stage.addEventListener("pointerdown", (e) => { if (e.button) return; const p = place(e), r = ringAt(p); if (r < 0) return; g.ring = r; drag = { k: g.board, r, t: onBoard(p).t, from: S.turn[g.board][r], moved: false, id: e.pointerId }; stage.setPointerCapture(e.pointerId); stage.classList.add("drag"); words(); touch(); });
  stage.addEventListener("pointermove", (e) => { const p = place(e);
    if (drag) { let d = onBoard(p).t - drag.t; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .09) drag.moved = true; drag.t += d; drag.from += d * 6 / Math.PI; if (drag.moved) { S.turn[drag.k][drag.r] = drag.from; touch(); } else { drag.t -= d; drag.from -= d * 6 / Math.PI; } return; }
    const id = under(p); stage.classList.toggle("over", !!id); stage.classList.toggle("ring", ringAt(p) >= 0); const k = id?.startsWith("board:") ? +id[6] : -1; if (g.at === "boards" && k >= 0 && k !== S.over) { S.over = k; touch(); } });
  const drop = (e) => { if (!drag) return; const { k, r, moved } = drag; drag = null; stage.classList.remove("drag"); if (g.at !== "board" || g.board !== k) return; if (!moved) { if (e.type === "pointerup") { g.ring = r; does("turn:1"); } return; } g.ring = r; g.rings[k][r] = ((Math.round(S.turn[k][r]) % 12) + 12) % 12; S.note = ""; const got = R.settle(g); tone(got); words(); buttons(got !== "whole"); touch(); };
  stage.addEventListener("pointerup", drop); stage.addEventListener("pointercancel", drop);
  stage.addEventListener("click", (e) => { if (S.tab === "hall" && g.at === "board") return; const id = under(place(e)); if (id) does(id); });

  /* ---- sound: own synthesis, off until asked for ---- */
  let audio = null, on = false, bus;
  function note(f, at, long, loud, type = "sine", to = f) { const t = audio.currentTime + at, o = audio.createOscillator(), a = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(loud, t + .015); a.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(a).connect(bus); o.start(t); o.stop(t + long + .05); }
  function tone(what) { if (!on || held) return; const chord = (l, gap = .09, d = 1.4) => l.forEach((f, i) => note(f, i * gap, d, .10)); switch (what) {
    case "turn": note(196, 0, .12, .10, "triangle"); break; case "ring": note(262, 0, .10, .07); break; case "fits": chord([392, 587], .07, .6); break; case "whole": case "right": chord([294, 440, 587, 880]); break; case "wrong": note(147, 0, .5, .12, "triangle", 131); break;
    case "take": chord([587, 880], .12, 1.8); break; case "sit": case "scan": note(73, 0, 2.4, .16, "sawtooth", 110); break; case "sign": note(440, 0, 1.6, .10); break; case "surge": note(55, 0, 8, .16, "sawtooth", 220); break; case "tick": note(300 + 60 * S.surge, 0, .14, .06, "square"); break; case "calm": note(220, 0, 3, .12, "sine", 55); break; case "door": chord([294, 370, 440, 587, 740], .22, 3); break; case "link": chord([330, 415, 494, 622, 740], .6, 2.2); break; default: note(330, 0, .16, .06); } }
  $("sound").addEventListener("click", () => { on = !on; $("sound").setAttribute("aria-pressed", on); if (on && !audio) { audio = new AudioContext(); bus = audio.createGain(); bus.gain.value = .5; bus.connect(audio.destination); } if (audio) audio[on ? "resume" : "suspend"](); if (on) tone("sign"); });

  /* ---- start ---- */
  for (const n of Object.values(VIEW.NEED).flat()) { const i = VIEW.load(n); if (!i.complete) i.addEventListener("load", touch); }
  new ResizeObserver(touch).observe(stage); still.addEventListener("change", touch);
  window.DOMEWARDEN = { g, S, R, step, draw, does, tab, words, buttons, wake: touch, hold() { held = true; cancelAnimationFrame(frame); frame = 0; }, get draws() { return draws; }, get idle() { return !frame; }, get quality() { return quality; }, ready: () => Object.keys(VIEW.NEED).every(VIEW.ready), run(s, d = .05) { for (let t = 0; t < s; t += d) step(d); draw(); }, place(x, y) { const r = stage.getBoundingClientRect(), f = fit(); return [r.left + (x - f.x) * f.k, r.top + y * f.k]; }, ringPlace(r, turn = 0) { const m = board(), R0 = (VIEW.BAND[r] + VIEW.BAND[r + 1]) / 2, u = 250 + Math.cos(turn) * R0, v = 250 + Math.sin(turn) * R0, [a, b, c, d, e, f] = VIEW.SLOT.right; return this.place(((a * u + c * v + e) * D) * m[0] + m[4], ((b * u + d * v + f) * D) * m[3] + m[5]); } };
  words(); buttons(); touch();
})();
