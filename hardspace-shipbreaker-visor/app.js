"use strict";
/* Page of SLACKWATER: the eye that floats around the ship, keys, mouse, touch, clock, sound. Rules: ship.js. Picture: view.js, visor.js. */
(() => {
const $ = (id) => document.getElementById(id), { sin, cos, PI, hypot, exp, max, min, abs } = Math, RAD = PI / 180, less = matchMedia("(prefers-reduced-motion: reduce)");
const picture = $("picture"), yard = $("yard"), glass = $("glass"), ctx = glass.getContext("2d"), P = SHIP.PARTS;
let g = SHIP.fresh(), tab = null, last = "lines", aim = null, hover = null, panel = null, lamp = true, held = false;

/* ---------- picture: size, and how fine it is ---------- */
const view = VIEW.make(yard); $("plain").hidden = !!view;
let W = 0, H = 0, dpr = 1, wide = true, fine = .5, costs = [], pinned = false, cam = null, drawn = 0;
const finest = () => min(2, dpr * 1.6);                                        // finer than the screen: that smooths the edges
const resize = () => { if (view) { const w = max(2, Math.round(W * fine)), h = max(2, Math.round(H * fine)); if (yard.width !== w || yard.height !== h) { yard.width = w; yard.height = h; } } };
const fit = () => {
  W = picture.clientWidth; H = picture.clientHeight; if (!W) return; dpr = min(2, devicePixelRatio || 1); wide = matchMedia("(min-width: 1000px)").matches;
  const w = Math.round(W * dpr), h = Math.round(H * dpr); if (glass.width !== w || glass.height !== h) { glass.width = w; glass.height = h; }
  stale = true; if (held) render(true); else wake();
};
/* Small at first; finer while pictures are quick, coarser when they are not, and at once after a very slow one. */
const judge = (ms) => {
  if (pinned) return; let to = fine; costs.push(ms); if (costs.length > 8) costs.shift(); const mean = costs.reduce((a, b) => a + b, 0) / costs.length;
  if (ms > 400) to = fine * .5; else if (costs.length > 3 && mean > 70) to = fine * .8; else if (costs.length > 5 && mean < 14) to = fine * 1.25;
  to = min(finest(), max(.3, to)); if (to !== fine) { fine = to; costs = []; }
};

/* ---------- the eye ---------- */
const FAR = { at: [.2, -.5, -.7], yaw: -37, pitch: 31, dist: 11.2, roll: -9 }, HOUSE = [-1.5, 4.6, -9];
const eye = { ...FAR, at: [...FAR.at] }, to = { ...FAR, at: [...FAR.at] };
let place = [0, 0, 9], speed = 0, way = 0, slide = 1.4, time = 0, awake = 0, hurt = 0, hurtBy = "0,0,0", hurtDark = false, wash = 0, blaze = 0, blazeAt = [0, 0, 0], stale = true;
const look = (id) => { if (!id) { Object.assign(to, FAR, { at: [...FAR.at], dist: FAR.dist * (wide ? 1 : 1.42) * (tab ? .8 : 1) }); return; } const [x, y, z, yaw, pitch, dist] = YARD.AIM[id]; Object.assign(to, { at: [x, y, z], pitch, dist, roll: id.length % 2 ? 4 : -4 }); to.yaw = eye.yaw + (((yaw - eye.yaw) % 360) + 540) % 360 - 180; };
const stand = () => {                                                          // never inside the hull, a wall or the floor
  const y = eye.yaw * RAD, p = eye.pitch * RAD, d = eye.dist + (less.matches ? 0 : hurt * 1.6), q = [eye.at[0] + d * sin(y) * cos(p), eye.at[1] + d * sin(p), eye.at[2] + d * cos(y) * cos(p)];
  const z = min(4.2, max(-5.2, q[2])), r = hypot(q[0], q[1], q[2] - z), R = 4.1; if (r < R) { const k = R / (r || 1); q[0] *= k; q[1] *= k; q[2] = z + (q[2] - z) * k; }
  if (!less.matches && awake > 0) { const s = min(1, awake / 3); q[0] += sin(time * .5) * .05 * s; q[1] += sin(time * .37 + 1) * .06 * s; }
  return [min(9.4, max(-9.4, q[0])), min(12, max(-5.2, q[1])), q[2]];
};
const glide = (dt) => {
  const k = less.matches ? 1 : 1 - exp(-dt * 3.4); let d = 0; for (const n of ["yaw", "pitch", "dist", "roll"]) { const by = to[n] - eye[n]; d += abs(by) * (n === "dist" ? 10 : 1); eye[n] = abs(by) < .004 ? to[n] : eye[n] + by * k; }
  for (let i = 0; i < 3; i++) { const by = to.at[i] - eye.at[i]; d += abs(by) * 20; eye.at[i] = abs(by) < .0005 ? to.at[i] : eye.at[i] + by * k; }
  const old = place; place = stand(); const v = less.matches ? 0 : hypot(place[0] - old[0], place[1] - old[1], place[2] - old[2]) / max(.001, dt); speed += (v - speed) * min(1, dt * 8); if (speed < .004) speed = 0; way += speed * dt * .9;
  return d > .12;
};

/* ---------- the torch ---------- */
const cutAt = (id, q) => {
  const [x, y, z] = YARD.AIM[id]; if (id === "port" || id === "starboard") return [x, .16, z + (q - .5) * .8]; if (id === "plate") return [.75, 1.43, z + (.5 - q) * 1.5];
  const a = Math.atan2(y, x) + (.5 - q) * 1.0 * (id === "tail" ? -1 : 1), r = 1.07; return [cos(a) * r, sin(a) * r, z];
};
const px = (p) => { const s = view.project(cam, p); return [s.x * glass.width, s.y * glass.height, s.w]; };

/* ---------- one moment ---------- */
const events = () => { for (const e of g.events.splice(0)) {
  if (e.type === "cut") { tone.torch(false); if (aim === e.id) { aim = null; look(null); } if (e.held.length) { hurt = 1; hurtDark = e.held.includes("power"); hurtBy = { power: "0,0,0", fuel: "255,120,20", cool: "214,236,255", air: "190,214,235", core: "170,70,255" }[e.held.at(-1)]; tone.burst(); } else tone.clunk(); }
  else if (e.type === "torch") tone.torch(true); else if (e.type === "empty") tone.done(); else if (e.type === "open") tone.hiss(); else if (e.type === "switch") tone.clunk();
  else if (e.type === "home") { if (P[e.id].to === "SMELTER") { blaze = 1; blazeAt = [9, -.6, -5]; } tone.thump(); } else if (e.type === "box") { tone.click(); show("board"); } else if (e.type === "given") tone.chime(); else if (e.type === "over") show("end");
} };
const step = (dt) => {
  time += dt; awake = max(0, awake - dt); const was = [g.cutting, SHIP.moving(g)]; SHIP.tick(g, dt); if (was[0] && !g.cutting) tone.torch(false); SHIP.finish(g); events();
  const flies = glide(dt), hand = aim && P[aim].kind !== "joint" ? 1.4 : 0, slid = slide; slide = less.matches ? hand : slide + (hand - slide) * min(1, dt * 5); if (abs(slide - hand) < .005) slide = hand;
  hurt = max(0, hurt - dt / 1.5); wash = max(0, wash - dt / .3); blaze = max(0, blaze - dt / 1.2);
  sync(); return flies || slid !== slide || was[1] || SHIP.moving(g) || hurt > 0 || wash > 0 || blaze > 0 || speed > 0 || (awake > 0 && !less.matches);
};
const render = (whole) => {
  if (!W || panel && !wide) return;
  if (view) {
    cam = view.camera({ eye: place, to: eye.at, roll: eye.roll * RAD, fov: (wide ? 56 : 62) * RAD }, W / H);
    if (whole || stale) {
      resize();
      const cutting = g.cutting && !tab, at = cutting ? cutAt(g.cutting, g.cut[g.cutting] ?? 0) : blazeAt, k = less.matches ? .4 : 1, from = performance.now();
      view.draw(g, { cam, tab, yaw: eye.yaw * RAD, aim, lamp, time, dark: hurtDark ? hurt : 0, torch: tab || slide > 1.3 || !wide ? 0 : max(.001, slide), sway: [sin(time * .8) * .01, sin(time * .6) * .012], flash: cutting ? [3.4, 1.5, .4] : blaze ? [60 * blaze * k, 24 * blaze * k, 6 * blaze * k] : [0, 0, 0], flashAt: at });
      view.settle(); drawn++; stale = false; judge(performance.now() - from);
    }
  }
  const D = dpr, unit = wide ? glass.width / 1920 : D * min(1.35, max(1, W / 360)), v = { tab, aim, hover, wide, unit, mid: .5, time: less.matches ? 0 : time, calm: less.matches, speed, roll: way, done: SHIP.progress(g), lamp, gas: 1 - min(.6, way / 900), hurt: less.matches ? min(.4, hurt) : hurt, hurtBy, dark: hurtDark && !less.matches ? min(1, hurt * 1.6) : 0, wash, near: aim ? hypot(...place.map((p, i) => p - YARD.AIM[aim][i])) : 0, found: g.known.box && g.box === "hidden", showDots: g.sounded && !g.over, spots: view ? spots() : [], home: [960, 1058] };
  if (view) { const h = view.project(cam, HOUSE), ok = h.w > 0; v.home = [min(1500, max(384, ok ? h.x * 1920 : 384)), min(1058, max(tab ? 215 : 150, ok ? h.y * 1080 : 1058))]; }
  if (g.cutting && !tab && view) { const q = g.cut[g.cutting] ?? 0, trail = []; for (let i = 0; i <= 10; i++) trail.push(px(cutAt(g.cutting, q * i / 10)).slice(0, 2)); const [x, y, z] = YARD.TIP; v.cut = { at: trail[10], from: wide ? [(.5 + (x + slide) * cam.fx / -z / 2) * glass.width, (.5 - y * cam.fy / -z / 2) * glass.height] : [glass.width * 1.05, glass.height * .66], trail }; }
  VISOR.draw(ctx, glass.width, glass.height, g, v);
};
const spots = () => cam ? SHIP.list(g, tab).map((id) => { const [x, y, w] = px(YARD.AIM[id].slice(0, 3)); return [id, x, y, w]; }).filter(([, x, y, w]) => w > 0 && x > 0 && y > 0 && x < glass.width && y < glass.height) : [];

/* ---------- time: pictures only while something moves; at rest the clock of the shift, once a second, on the glass alone ---------- */
let raf = 0, before = 0, rest = 0;
const frame = (now) => {
  raf = 0; const dt = min(.25, max(0, (now - before) / 1000)); before = now; const busy = step(dt) || stale; render(busy);
  if (busy) raf = requestAnimationFrame(frame); else settle();
};
const clock = () => { clearTimeout(rest); rest = setTimeout(() => { if (raf || held) return; if (!document.hidden && !g.over) { SHIP.tick(g, 1); render(false); } clock(); }, 1000); };
const settle = () => {                                                         // the last picture stays, so it may be a finer one
  const best = costs.length ? min(finest(), fine * Math.sqrt(300 / costs.at(-1))) : 0; if (view && !pinned && best > fine * 1.15) { const was = [fine, costs]; fine = best; stale = true; render(true); [fine, costs] = was; }
  clock();
};
const wake = (touched) => { if (touched) awake = 9; if (raf || held) return; clearTimeout(rest); before = performance.now(); stale = true; raf = requestAnimationFrame(frame); };

/* ---------- words and buttons ---------- */
const put = (e, text) => { if (e.textContent !== text) e.textContent = text; };
const about = (id) => {
  const p = P[id]; if (p.kind === "valve") return p.text; if (p.kind === "thing") return p.text; const n = SHIP.live(g, id), names = { power: "power", fuel: "fuel", cool: "cooling", air: "air", core: "a hot core" };
  if (!SHIP.known(g, id)) return `${p.name[0]}${p.name.slice(1).toLowerCase().replace(/ \(.*/, "")}. You have not looked inside. The sounder shows what runs through it.`;
  return `${tab ? p.text + " " : ""}${n.length ? `Still inside: ${n.map((l) => names[l]).join(", ")}.` : "Nothing inside pushes back any more. Safe to cut."}`;
};
/* What the big button does now. */
const main = () => {
  if (g.over) return { label: "Read it again", run: () => show("end") }; if (!g.sounded) return { label: "Raise the sounder", run: () => raise(true) };
  if (!aim && g.box === "taken" && !g.owner && SHIP.cuts(g) === SHIP.JOINTS.length) return { label: "Look at the board", run: () => show("board") };
  if (!aim) return { label: "Next part", run: () => next(1) }; const o = SHIP.offer(g, aim);
  if (tab && P[aim].kind === "joint") return { label: "Lower the sounder", run: () => raise(false) };
  return o.can ? { label: o.label, danger: o.danger, run: () => { if (aim === "box") raise(false); SHIP.act(g, aim); if (aim === "box" && g.box === "taken") aim = null; } } : { label: "Next part", run: () => next(1) };
};
const sync = () => {
  const m = main(); put($("do"), m.label); $("do").classList.toggle("live", !!m.danger); put($("goal"), SHIP.goal(g)); put($("note"), g.say);
  for (const [id, on] of [["sounder", !!tab], ["lamp", lamp], ["flame", g.wide]]) if ($(id).getAttribute("aria-pressed") !== String(on)) $(id).setAttribute("aria-pressed", on);
  for (const [id, on] of [["tab-visor", !tab], ["tab-sounder", !!tab], ...VISOR.TABS.map(([t]) => ["see-" + t, tab === t])]) if ($(id).getAttribute("aria-selected") !== String(on)) $(id).setAttribute("aria-selected", on);
  if ($("tabs").hidden === !!tab) { const inside = $("tabs").contains(document.activeElement); $("tabs").hidden = !tab; if (inside && !tab) $("do").focus(); }
};
const target = (id, say) => { if (g.cutting && g.cutting !== id) g.cutting = null; aim = id; hover = null; if (tab) SHIP.look(g, id); if (id === "box" && tab) g.known.box = true; g.say = say ?? (id ? about(id) : ""); look(id); wake(true); sync(); };
const next = (by) => { const l = SHIP.list(g, tab); if (!l.length) return target(null, SHIP.hint(g).say); const i = l.indexOf(aim); target(l[(i < 0 ? (by > 0 ? 0 : l.length - 1) : i + by + l.length) % l.length]); };
/* The nearest part in the direction of an arrow. */
const toward = (dx, dy) => {
  const k = glass.height, [x0, y0] = aim && view ? px(YARD.AIM[aim].slice(0, 3)) : [glass.width / 2, k / 2]; let best = null, least = Infinity;
  for (const [id, x, y] of spots()) if (id !== aim) { const ex = (x - x0) / k, ey = (y - y0) / k, d = hypot(ex, ey), c = (ex * dx + ey * dy) / (d || 1); if (c > .5 && d / c / c < least) { least = d / c / c; best = id; } }
  if (best) target(best); else next(dx + dy);
};
const raise = (on, which = last) => {
  const first = on && !g.sounded; if (on && !tab && aim && !SHIP.list(g, which).includes(aim)) which = "lines"; if (!!tab === on && which === tab) return; if (!less.matches && !!tab !== on) wash = 1; tab = on ? which : null; if (on) { last = which; if (g.cutting) g.cutting = null; SHIP.look(g, aim); tone.click(); }
  if (aim && !SHIP.list(g, tab).includes(aim)) aim = null;
  if (!aim) look(null);
  if (aim === "box" && tab) g.known.box = true;
  g.say = first ? "Filled: it still holds something. A joint can be cut when all that runs through it is hollow. See what each part needs." : aim ? about(aim) : on ? { frame: "Ribs, joints and plates. The five joints are yellow.", lines: "Filled: still holds something. Hollow: safe.", loose: "What the crew left behind." }[which] : "";
  wake(true); sync();
};
const press = () => { main().run(); events(); wake(true); sync(); };
const hint = () => { const h = SHIP.hint(g); if (!g.sounded) { g.say = h.say; wake(true); return sync(); } if (h.id && tab && !SHIP.list(g, tab).includes(h.id)) raise(h.id !== "box" && P[h.id].kind !== "joint", "lines"); target(h.id, h.say); if (!h.id && g.box === "taken" && !g.owner) show("board"); };
const turnLamp = () => { lamp = !lamp; tone.click(); wake(true); sync(); }, turnFlame = () => { g.wide = !g.wide; tone.click(); g.say = g.wide ? "Wide flame: twice as fast, and three times as hot." : "Thin flame: slower, and it stays cool."; wake(true); sync(); };

/* ---------- the board ---------- */
const GAME = "r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R";
const MEN = { p: "35 65 60 75 75 90 25 90 40 75", r: "28 30 38 30 38 38 46 38 46 30 54 30 54 38 62 38 62 30 72 30 72 46 64 50 66 76 76 90 24 90 34 76 36 50 28 46", n: "30 90 34 66 48 52 34 56 26 48 40 30 46 18 54 26 68 38 74 62 72 90", b: "38 74 32 56 50 24 68 56 62 74 74 90 26 90", q: "26 34 38 56 42 26 50 54 58 26 62 56 74 34 66 74 74 90 26 90 34 74", k: "46 14 54 14 54 22 62 22 62 30 54 30 54 38 74 44 66 74 74 90 26 90 34 74 26 44 46 38 46 30 38 30 38 22 46 22" };
const board = (moved) => {
  const c = $("board").getContext("2d"), s = 54, o = 24; c.fillStyle = "#2b4437"; c.fillRect(0, 0, 480, 480); c.strokeStyle = "#8d9a8a"; c.lineWidth = 3; c.strokeRect(6, 6, 468, 468);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? "#4c6e58" : "#d9d2b8"; c.fillRect(o + x * s, o + y * s, s, s); }
  if (moved) for (const [x, y] of [[6, 0], [5, 2]]) { c.fillStyle = "rgba(216,184,24,.55)"; c.fillRect(o + x * s, o + y * s, s, s); }
  GAME.split("/").forEach((row, y) => { let x = 0; for (const ch of row) { if (+ch) { x += +ch; continue; } let [a, b] = [x++, y]; if (moved && ch === "n" && a === 6) [a, b] = [5, 2]; const white = ch < "a", p = MEN[ch.toLowerCase()].split(" ").map(Number); c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(o + (a + p[i] / 100) * s, o + (b + p[i + 1] / 100) * s); c.closePath(); c.lineJoin = "round"; c.lineWidth = 2; c.strokeStyle = white ? "#4a4636" : "#0c0f0c"; c.fillStyle = white ? "#f6f1de" : "#23261f"; c.fill(); c.stroke(); if (/p/i.test(ch)) { c.beginPath(); c.arc(o + (a + .5) * s, o + (b + .46) * s, s * .15, 0, 7); c.fill(); c.stroke(); } } });
  $("board").setAttribute("aria-label", moved ? "The chess board. The black knight has moved to f6." : "A small magnetic chess board with a game on it: four moves by White, three by Black.");
};
const show = (what) => {
  const asked = what === "board" && !g.owner; panel = what; board(what === "end"); $("find").hidden = false; $("who").hidden = !asked; $("find-again").hidden = what !== "end"; $("desk").inert = true; put($("find-say"), ""); g.cutting = null;
  if (what === "end") {
    g.say = "The slip is quiet.";
    const lost = [...new Set(g.lost)], names = { power: "the cable", fuel: "the fuel", cool: "the cooling", air: "the air", core: "the core" };
    put($("find-title"), "A message for the finder"); put($("find-lid"), SHIP.LAST); put($("find-text"), `The Wendletrap is apart. Cold cuts: ${SHIP.JOINTS.length - g.live} of ${SHIP.JOINTS.length}. Skin left on your suit: ${g.skin} of ${SHIP.SKIN}. ${lost.length ? "Lost: " + lost.map((l) => names[l]).join(", ") + "." : "Nothing was lost."}`); put($("find-close"), "Back to the yard");
  } else {
    put($("find-title"), "A travelling chess board"); put($("find-text"), "Magnets have held this game for nineteen years. It is Black's turn. In the lid somebody has scratched:"); put($("find-lid"), SHIP.LID); put($("find-close"), "Keep it for now");
    $("who").replaceChildren(...SHIP.CREW.map((w, i) => { const b = document.createElement("button"), n = document.createElement("b"); b.type = "button"; n.textContent = w.name; b.append(n, `, ${w.what}, watch from ${w.watch}. Now ${w.now}.`); b.className = g.tried.includes(i) ? "asked" : ""; b.onclick = () => ask(i, b); return b; }));
  }
  sync(); (asked ? $("who").firstChild : $("find-title")).focus({ preventScroll: wide }); if (!wide) $("find").scrollIntoView({ block: "start" });
};
const ask = (i, b) => {
  const reply = SHIP.give(g, i); put($("find-say"), `${SHIP.CREW[i].name}: “${reply}”`); tone.click(); events();
  if (g.owner) { $("who").hidden = true; put($("find-close"), "Back to the ship"); $("find-close").focus(); } else { b.className = "asked"; b.nextSibling?.focus(); }
  sync(); wake(true);
};
const hide = () => { const end = panel === "end"; panel = null; $("find").hidden = true; $("desk").inert = false; if (end) g.say = "The slip is empty but for the cabin. It goes to the keep, with three bunks in it."; else if (g.owner) g.say = `The board goes to ${g.owner}, with the game still standing on it.`; else g.say = "You keep the board. Somebody must know whose it is."; $("do").focus({ preventScroll: true }); fit(); wake(true); sync(); };
const restart = () => { hide(); g = SHIP.fresh(); tab = null; last = "lines"; aim = hover = null; g.say = "Another day, the same ship. Raise the sounder."; look(null); wake(true); sync(); };

/* ---------- sound: own synthesis, off until asked for ---------- */
const tone = (() => {
  let audio = null, on = false, burn = null, noise;
  const start = () => { audio ??= new AudioContext(); audio.resume(); if (!noise) { noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } };
  const air = (from, till, long, loud, type = "bandpass") => { if (!on) return; const s = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain(), t = audio.currentTime; s.buffer = noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(loud, t); v.gain.exponentialRampToValueAtTime(.0005, t + long); s.connect(f).connect(v).connect(audio.destination); s.start(); s.stop(t + long); };
  const note = (hz, at, long, loud, type = "sine", till = hz) => { if (!on) return; const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + long); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + long + .02); };
  return {
    get on() { return on; }, toggle() { on = !on; if (on) { start(); note(520, 0, .2, .08); } else this.torch(false); return on; },
    torch(go) { if (burn) { burn.stop(); burn = null; } if (!go || !on) return; const s = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = noise; s.loop = true; f.type = "bandpass"; f.frequency.value = 1900; f.Q.value = .8; v.gain.value = .07; s.connect(f).connect(v).connect(audio.destination); s.start(); burn = s; },
    click() { note(1100, 0, .05, .06, "square"); }, clunk() { note(150, 0, .22, .25, "triangle", 60); air(700, 200, .12, .12); }, thump() { note(70, 0, .7, .3, "sine", 34); air(300, 80, .5, .1, "lowpass"); }, hiss() { air(2600, 900, 2.6, .06); }, burst() { note(90, 0, 1.1, .4, "sine", 28); air(1800, 120, 1.3, .4, "lowpass"); }, done() { note(660, 0, .25, .08); note(880, .12, .35, .07); }, chime() { [523, 659, 784, 1047].forEach((h, i) => note(h, i * .14, .9, .08)); }
  };
})();

/* ---------- hands ---------- */
const spot = (e) => { const r = picture.getBoundingClientRect(), k = glass.width / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; let best = null, least = (e.pointerType === "touch" ? 34 : 26) * k; for (const [id, a, b] of spots()) { const d = hypot(a - x, b - y); if (d < least) { least = d; best = id; } } return best; };
/* The names with a key beside them, written on the glass of the wide layout, can be pressed too: x, y, x, y in 1920 × 1080. */
const LABELS = [[300, 962, 590, 996, false, () => raise(true)], [300, 997, 590, 1026, false, () => turnLamp()], [1385, 928, 1565, 964, false, () => turnFlame()], [280, 28, 450, 72, true, () => raise(false)]];
const label = (e) => { if (!wide) return; const r = picture.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1920, y = (e.clientY - r.top) / r.height * 1080; return LABELS.find(([x0, y0, x1, y1, inSounder]) => x > x0 && x < x1 && y > y0 && y < y1 && inSounder === !!tab); };
let grip = null, since = 0;
picture.addEventListener("mousedown", (e) => { if (!e.target.closest("button")) e.preventDefault(); });   // the focus stays with the buttons
picture.addEventListener("pointerdown", (e) => { if (e.target.closest("button") || panel) return; grip = { x: e.clientX, y: e.clientY, far: 0, id: e.pointerId }; });
picture.addEventListener("pointermove", (e) => {
  if (!grip) { const h = g.sounded && !panel ? spot(e) : null; picture.classList.toggle("over", !!h || !panel && !!label(e)); if (h !== hover) { hover = h; if (!raf) render(false); } return; }
  const dx = e.clientX - grip.x, dy = e.clientY - grip.y; grip.far += abs(dx) + abs(dy); if (grip.far < 7) return; if (!picture.classList.contains("turning")) { picture.classList.add("turning"); picture.setPointerCapture(grip.id); }
  grip.x = e.clientX; grip.y = e.clientY; turn(-dx * .28, dy * .28);
});
picture.addEventListener("pointerup", (e) => { if (grip && grip.far < 7 && label(e)) label(e)[5](); else if (grip && grip.far < 7 && g.sounded) { const id = spot(e); if (id && id !== aim) { target(id); since = performance.now(); } else if (id && performance.now() - since > 350) press(); } grip = null; picture.classList.remove("turning"); });
picture.addEventListener("pointercancel", () => { grip = null; picture.classList.remove("turning"); });
const turn = (yaw, pitch, nearer = 0) => { to.yaw += yaw; to.pitch = min(80, max(-55, to.pitch + pitch)); to.dist = min(wide ? 13 : 17, max(4, to.dist + nearer)); wake(true); };
let rolled = 0;
picture.addEventListener("wheel", (e) => { if (panel || !wide) return; e.preventDefault(); if (!tab) return turn(0, 0, e.deltaY * .006); const now = performance.now(); if (now - rolled < 160 || !e.deltaY) return; rolled = now; const i = VISOR.TABS.findIndex(([t]) => t === tab); raise(true, VISOR.TABS[(i + (e.deltaY > 0 ? 1 : 2)) % 3][0]); }, { passive: false });
for (const [id, f] of Object.entries({ do: press, prev: () => next(-1), next: () => next(1), sounder: () => raise(!tab), hint, back: () => target(null), lamp: turnLamp, flame: turnFlame, "tab-visor": () => raise(false), "tab-sounder": () => raise(true), "find-close": hide, "find-again": restart, sound: () => $("sound").setAttribute("aria-pressed", tone.toggle()) })) $(id).addEventListener("click", () => { if (!panel || /^(find-.*|sound)$/.test(id)) f(); else hide(); });
VISOR.TABS.forEach(([t], i) => { const b = $("see-" + t); b.addEventListener("click", () => raise(true, t)); b.addEventListener("keydown", (e) => { const by = { ArrowRight: 1, ArrowLeft: 2 }[e.key]; if (!by) return; e.preventDefault(); e.stopPropagation(); const n = VISOR.TABS[(i + by) % 3][0]; raise(true, n); $("see-" + n).focus(); }); });
const KEYS = { x: () => raise(!tab), l: turnLamp, c: turnFlame, h: hint, b: () => target(null), n: () => next(1), ArrowLeft: () => toward(-1, 0), ArrowRight: () => toward(1, 0), ArrowUp: () => toward(0, -1), ArrowDown: () => toward(0, 1), a: () => turn(-9, 0), d: () => turn(9, 0), w: () => turn(0, 7), s: () => turn(0, -7), "+": () => turn(0, 0, -.8), "-": () => turn(0, 0, .8), 1: () => raise(true, "frame"), 2: () => raise(true, "lines"), 3: () => raise(true, "loose"), F1: () => raise(false), F2: () => raise(true), Enter: press };
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return; if (panel) { if (e.key === "Escape") hide(); return; }
  if (e.key === "Enter" && e.target !== document.body) return; if (e.target.closest?.(".site-bar") && e.key.startsWith("Arrow")) return;
  const f = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (f) { e.preventDefault(); f(); }
});
new ResizeObserver(fit).observe(picture); document.addEventListener("visibilitychange", () => { if (document.hidden) tone.torch(false); else wake(); });
yard.addEventListener("webglcontextlost", (e) => e.preventDefault()); yard.addEventListener("webglcontextrestored", () => { view.start(); stale = true; wake(); });

g.say = "She looked after beacons for sixty-one years. Before the torch comes near her, find out what she still holds.";
look(null); Object.assign(eye, to, { at: [...to.at] }); place = stand(); awake = 9; fit(); sync(); $("do").focus({ preventScroll: true });

/* For the test and the captures: the clock stands still and is moved by hand. */
window.SLACKWATER = {
  hold() { held = true; cancelAnimationFrame(raf); raf = 0; clearTimeout(rest); }, step(s, by = .1) { for (let t = 0; t < s - 1e-6; t += by) step(min(by, s - t)); render(true); }, sharp(k = 1) { pinned = true; fine = k; stale = true; render(true); },
  get g() { return g; }, get aim() { return aim; }, get tab() { return tab; }, get panel() { return panel; }, get fine() { return fine; }, get drawn() { return drawn; }, get speed() { return speed; }, get eye() { return { ...eye, place }; }, to, target, raise, press, show, spots: () => spots().map(([id, x, y]) => [id, x / glass.width * W, y / glass.height * H]), judge, run(work) { work(g); sync(); stale = true; render(true); }, hurt(k, by) { hurt = k; hurtBy = by; }
};
})();
