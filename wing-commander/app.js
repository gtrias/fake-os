// TERNLINE: picture, keys, pointer, sound. The night itself is in patrol.js.
"use strict";
(() => {
  const S = SCREEN, K = COCKPIT, F = FACES, P = PATROL, O = OUTSIDE, { C } = S, $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 700px)"), touch = matchMedia("(pointer: coarse)");
  const view = $("view"), ctx = view.getContext("2d"), image = new ImageData(new Uint8ClampedArray(S.buf.buffer), 320, 200), sides = [["left", 8], ["right", 234]].map(([id, x]) => [$(id).getContext("2d"), x]);
  const DT = 1 / 30;
  let W, G, held = new Set(), stick = null, chart = 0, chartAt = 0, paused = false, screen = "", over = -1, frames = 0, sound = null, timer = 0, raf = 0, last = 0, debt = 0, clock = 0, answered = "";

  const now = () => clock, blink = () => calm.matches || (clock * 2 | 0) % 2 === 0;
  const flying = () => !["tube", "choose", "end"].includes(G.phase);
  const talking = () => G.talk || G.snow || G.lines.length || G.ask || (G.caption && G.phase === "end");
  const moving = () => !paused && !chart && (flying() || talking());

  /* ---- the picture ---- */
  const mouth = (t) => { if (!t) return 0; const ch = t.text[Math.min(t.text.length - 1, t.t / Math.max(1, t.for - .5) * t.text.length | 0)].toLowerCase(); return t.t > t.for - .4 || /[\s.,?!]/.test(ch) ? 0 : "aei".includes(ch) ? 2 : "ouw".includes(ch) ? 3 : 1; };
  const face = () => { const t = G.talk, sick = t.who === "siskin" && G.sis.hurt; return F.draw(t.who, { mouth: mouth(t), blink: t.t % 1.7 > 1.58, hurt: sick, swing: Math.round(Math.sin(G.t * 1.6) * 3), nod: t.t % 2.3 > 1.9 ? 1 : 0, ...(calm.matches ? {} : { roll: t.t < .3 ? 60 - t.t * 220 : sick && t.t % 1.3 < .24 ? 70 - t.t % 1.3 * 300 : undefined, hiss: sick ? .035 : 0, step: G.t * 12 | 0 }) }); };
  const arcs = (x, y, c) => { for (const e of [-1, 1]) for (const r of [27, 30, 33]) for (let a = -.55; a <= .55; a += .05) S.dot(Math.round(x + e * r * Math.cos(a)), Math.round(y + r * .62 * Math.sin(a)), c); };
  const turned = (pts) => pts.map(([a, b]) => [22 - b, a * .4]);
  const PLANS = {
    SISKIN: (x, y) => { const bad = G.sis.hurt; for (const [k, p] of Object.entries(K.PLAN)) K.trail(turned(p), x, y, k === "wingR" && bad ? C.red : C.line); for (const [k, p] of Object.entries(K.PART)) K.trail(turned(p), x, y, bad && ["screen", "helm"].includes(k) ? C.red : k === "engine" ? (G.sis.heat > 75 ? C.red : G.sis.heat > 45 ? C.gold : S.col("#a6ff2e")) : k === "screen" ? C.water : S.col("#a6ff2e")); arcs(x, y, C.soft); },
    WICK: (x, y) => { S.ring(x, y, 8, 7, C.line); S.ring(x, y, 4, 3, G.done.wick ? C.yellow : C.line); S.line(x, y - 8, x, y - 17, C.line); for (const e of [-1, 1]) { S.line(x + e * 8, y, x + e * 14, y, C.line); S.frame(x + e * 19 - 5, y - 4, 11, 8, S.col("#a6ff2e")); } S.box(x - 1, y - 20, 3, 3, G.done.wick ? C.yellow : C.dim); for (let i = 0; i < 3; i++) S.box(x - 6 + i * 5, y + 11, 3, 2, i < G.wick || G.done.wick ? C.yellow : C.dim); },
    MANTELPIECE: (x, y) => { K.trail([[-32, -5], [-28, -7], [22, -7], [33, -3], [33, 4], [22, 7], [-28, 7], [-32, 5], [-32, -5]], x, y, C.water); K.trail([[-15, -7], [-15, -11], [4, -11], [4, -7]], x, y, C.line); S.frame(x - 7, y + 3, 15, 5, C.yellow); S.box(x - 9, y - 16, 2, 5, C.red); for (let i = 0; i < 9; i++) S.box(x - 26 + i * 5, y - 2, 2, 1, S.col("#a6ff2e")); },
    OAKE: (x, y) => { S.frame(x - 30, y - 2, 54, 9, C.line); S.frame(x + 24, y, 7, 5, C.line); S.frame(x - 24, y - 9, 13, 8, S.col("#a6ff2e")); S.frame(x - 8, y - 8, 11, 7, S.col("#a6ff2e")); S.frame(x + 13, y - 12, 6, 11, C.water); S.box(x + 15, y - 15, 2, 2, C.yellow); },
    PIANO: (x, y) => { S.frame(x - 14, y - 12, 29, 22, C.line); S.frame(x - 14, y - 2, 29, 5, S.col("#a6ff2e")); for (let i = 0; i < 9; i++) S.box(x - 11 + i * 3, y - 1, 1, 3, S.col("#a6ff2e")); S.box(x - 13, y + 10, 2, 4, C.line); S.box(x + 12, y + 10, 2, 4, C.line); },
  };
  /* Small print beside a plan, too small to read, as on the frames. */
  const notes = (x, y, c, n = 3) => { for (let j = 0; j < n; j++) for (let i = 0, a = x; i < 3; i++) { const w = 1 + S.grain(x + j, i) * 5 | 0; S.box(a, y + j * 2, w, 1, c); a += w + 1; } };
  const meters = (d) => d > 9999 ? P.km(d) : Math.round(d) + " m";
  const rightNow = () => {
    if (G.out.screen && !G.ask && !calm.matches && G.t % 4.5 < .8) return { mode: "snow", step: G.t * 15 | 0 };
    if (G.talk) return { mode: "face", face: face() };
    if (G.snow > 0) return { mode: "snow", step: calm.matches ? 1 : G.t * 15 | 0 };
    if (G.ask) return { mode: "list", to: (G.ask.id === "link" ? "" : "To: ") + G.ask.to, rows: G.ask.rows, gap: G.ask.rows.length > 3 ? 0 : 3, over, blink: blink(), word: G.ask.id === "link" ? "SELECT" : "CHOOSE", left: G.ask.left / G.ask.all };
    const g = W.goal(), t = G.target || (G.phase !== "tube" && g.d < 3000 ? g.name : "");
    if (t) { const p = W.place(t), sis = t === "SISKIN" && G.sis.hurt; return { mode: "scan", lock: G.lock >= 1, name: t === "OAKE" ? "SLOW MARGARET" : t, range: meters(P.dist(p, G.me.p)), plan: (x, y) => { PLANS[t]?.(x, y); notes(x + 20, y - 17, sis ? C.red : S.col("#a6ff2e"), 2); notes(x - 34, y + 14, C.line, 2); }, foot: sis ? G.sis.stopped ? "ENGINE OFF" : !G.sis.sees ? "NO LIGHT" : "Air " + P.clock(G.sis.air) : "", bad: sis && (G.sis.stopped || !G.sis.sees) }; }
    return { mode: "nav", name: g.name, range: G.phase === "tube" ? P.km(P.dist(P.PLACES.WICK.p, [0, 0, 0])) : P.km(g.d) };
  };
  const radar = () => {
    const m = G.me, dead = G.out.radar && G.t % 2.6 > .7, put = (p, kind) => { const v = S.turn(p[0] - m.p[0], p[1] - m.p[1], p[2] - m.p[2]), l = Math.hypot(...v) || 1; return { kind, at: Math.atan2(v[1], v[0]), off: Math.acos(Math.max(-1, Math.min(1, v[2] / l))) }; }, l = [];
    S.look(m.p, m.yaw, m.pitch); if (dead) return l;
    for (const r of G.rocks) if (P.dist(r.p, m.p) < 1900 || r.danger) l.push(put(r.p, r.danger ? "danger" : "ice"));
    if (!G.sis.landed) l.push(put(G.sis.p, "friend")); l.push(put(W.goal().p, "point")); return l;
  };
  /* The white cross on the place to go to, and the box round what is on the scan. */
  const marks = () => {
    const g = W.goal(), t = G.target || (g.d < 3000 ? g.name : ""), at = S.see(g.p), on = at[2] > 1 ? S.spot(at) : null;
    if (on && on[0] > 2 && on[0] < 317 && on[1] > 11 && on[1] < 112) { const [x, y] = on.map(Math.round); if (g.d > 400) for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { S.line(x + a * 2, y + b * 2, x + a * 5, y + b * 5, C.white); S.line(x + a * 5 - b, y + b * 5 - a, x + a * 5 + b, y + b * 5 + a, C.white); } }
    else { const a = Math.atan2(at[1], at[0]), x = Math.round(160 + Math.cos(a) * 58), y = Math.round(62 - Math.sin(a) * 34); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) S.dot(Math.round(x - Math.cos(a) * i + e * Math.sin(a) * i), Math.round(y + Math.sin(a) * i + e * Math.cos(a) * i), C.white); }
    if (!t || !W.place(t)) return;
    const v = S.see(W.place(t)); if (v[2] < 5) return; const [x, y] = S.spot(v), size = { SISKIN: 27, WICK: 50, MANTELPIECE: 330, OAKE: 150, PIANO: 22 }[t] ?? 40, w = Math.max(5, Math.min(150, size / v[2] * 200)), h = Math.max(5, Math.min(90, (t === "WICK" ? size : size * .42 + 4) / v[2] * 170)), full = G.lock >= 1, c = full ? C.red : S.col("#5358e9"), q = Math.max(3, w * .3) | 0;
    for (const e of [-1, 1]) for (const f of [-1, 1]) { const X = Math.round(x + e * w), Y = Math.round(y + f * h); S.line(X, Y, full ? x : X - e * q, Y, c); S.line(X, Y, X, full ? y : Y - f * Math.min(q, h * .6), c); }
  };
  const scars = () => {
    const at = { radar: [172, 116], engine: [232, 108], helm: [262, 91], lamp: [146, 149], screen: [226, 150] }, age = G.t - G.hitAt;
    for (const k of Object.keys(G.out)) { const [x, y] = at[k]; for (let j = -6; j <= 6; j++) for (let i = -7; i <= 7; i++) if (Math.hypot(i / 7, j / 6) < .45 + S.grain(i + x, j + y) * .55) S.dot(x + i, y + j, S.grain(i, j + x) < .75 ? C.black : S.col("#1a1008")); S.line(x - 5, y + 3, x + 1, y - 2, S.col("#a34a14")); S.line(x + 1, y + 1, x + 5, y + 4, S.col("#5c2508"));
      if (!calm.matches && (age < 1.1 || G.t % 3.1 < .16)) for (let i = 0; i < 9; i++) { const n = G.t * 14 | 0, a = S.grain(i, n) * 6.28, r = 4 + S.grain(i + 9, n) * 9; S.line(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), i % 2 ? C.white : C.sky); } }
  };
  const lamps = () => { const n = calm.matches ? 2741 : (clock * 1.4 | 0) * 977 + 2741; return (n ^ n >> 3) & 4095; };
  const mapNow = () => {
    const at = (p) => [Math.round(150 + p[0] * .0077), Math.round(46 - p[2] * .0055)], L = P.PLACES, me = at(G.me.p), pick = G.phase === "choose", home = [150, 51];
    const ways = pick || G.way ? [{ p: [me, home], on: pick ? over === 0 : G.way === "short" }, { p: [me, at(L.EMBER.p), home], on: pick ? over === 1 : G.way === "long" }] : [{ p: [home, at(L.WICK.p), at(L.TALLOW.p), home], on: false }];
    const c = P.ICE, z = at(c.p), short = P.dist(G.me.p, L.MANTELPIECE.p), long = P.dist(G.me.p, L.EMBER.p) + P.dist(L.EMBER.p, L.MANTELPIECE.p);
    const notes = [["Lead: FULMAR"], ["Wing: SISKIN" + (G.sis.hurt ? ", hurt" : "")], [""], ...(pick ? [[`1 Through the ice, ${P.km(short)}`, over === 0 ? "text" : "", 4], [`2 Round by EMBER, ${P.km(long)}`, over === 1 ? "text" : ""], [""], [`Siskin has air for ${P.clock(G.sis.air)}.`, "yellow", 3], ["At 180 he keeps cool.", "yellow"]] : [["Tonight"], [(G.done.wick ? "WICK: lit" : "WICK: dark")], [G.way ? "TALLOW: tomorrow" : "TALLOW: look at it"], [""], [G.way ? "BRING HIM HOME" : "TWO LAMPS, THEN HOME", "yellow"]])];
    K.map({ empty: now() - chartAt < .25, lamps: lamps(), ice: [{ x: z[0], y: z[1], r: 43, name: P.ICE.name }], ways, points: [{ x: at(L.WICK.p)[0], y: at(L.WICK.p)[1], name: "WICK", lit: G.done.wick }, { x: at(L.TALLOW.p)[0], y: at(L.TALLOW.p)[1], name: "TALLOW" }, { x: at(L.EMBER.p)[0], y: at(L.EMBER.p)[1], name: "EMBER", lit: 1, left: 1 }, { x: 150, y: 46, name: "MANTELPIECE", home: 1 }], friend: G.sis.landed ? null : at(G.sis.p).map((v, i) => v + (i ? 5 : 5)), me: [...me, G.me.yaw], title: "NIGHT CHART", notes, foot: `Ship's time 03:${String(12 + (G.t / 60 | 0)).padStart(2, "0")}    Sector: the Long Shelf`, word: pick ? "CHOOSE" : "", blink: blink() });
  };
  const caption = () => { const c = G.caption; if (!c) return; const rows = S.wrap(c.who + ": " + c.text, 280); rows.forEach((r, i) => { S.text(r, 161, 25 + i * 8, C.space, .5); S.text(r, 160, 24 + i * 8, C.yellow, .5); }); };
  const state = () => ({ tug: G.tug, blink: blink(), talking: !!G.talk, helm: G.auto, charge: G.charge, speed: G.me.speed, command: G.me.command, shield: G.shield, armour: G.armour, closing: G.rocks.some((r) => r.danger), lock: G.lock >= 1, broken: Object.keys(G.out).map((k) => Object.keys(P.SYSTEMS).indexOf(k) * 2 + 1), fuel: G.fuel, radar: radar() });

  const draw = () => {
    frames++;
    const page = G.phase === "end" && !talking(), map = !page && (G.phase === "choose" && !talking() || chart);
    screen = page ? "page" : map ? "chart" : "cockpit";
    if (page) K.page({ title: "PATROL LOG", rows: W.report().slice(0, -1), last: W.report().at(-1)[0], face: F.draw("siskin", G.end === "deck" ? { smile: 1 } : { hurt: G.sis.hurt }), lamps: lamps(), blink: blink(), word: "FLY AGAIN" });
    else if (map) mapNow();
    else {
      if (["tube", "launch"].includes(G.phase) || (G.phase === "end" && G.end === "deck")) { S.look(G.me.p, G.me.yaw, G.me.pitch); O.sky(); const mask = S.buf.slice(0, 320 * 116), door = K.tube(G.phase === "launch" ? G.tube ** 1.6 * .62 : 0); if (G.phase === "end") S.poly(door, (x, y) => (y + (x >> 5)) % 9 ? S.col("#1c1c22") : S.col("#3a3a44")); else S.poly(door, (x, y) => mask[y * 320 + x] ?? C.space); }
      else { const age = G.t - G.hitAt, k = !calm.matches && age < .4 ? .016 * (1 - age / .4) : 0; O.scene(W, { blink: blink(), shake: [Math.sin(age * 90) * k, Math.cos(age * 70) * k] }); marks(); }
      K.sight(G.lock >= 1 ? S.col("#22ce00") : C.line); caption(); K.lay(); K.instruments(state()); scars();
      K.ship({ charge: G.charge, most: W.most(), mending: G.mend ? P.SYSTEMS[G.mend].toLowerCase() : "", mended: G.mended, out: G.out, hit: G.hitLine }); K.right(rightNow());
    }
    ctx.putImageData(image, 0, 0); if (narrow.matches && screen === "cockpit") for (const [c, x] of sides) c.putImageData(image, -x, -131);
    words();
  };

  /* ---- the words and buttons below ---- */
  const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const words = () => {
    $("stage").dataset.phase = screen === "cockpit" ? "cockpit" : "chart"; set($("now"), paused ? "Paused. P goes on." : chart && G.phase !== "choose" ? "Time waits while the chart is open." : W.hint(touch.matches ? () => "" : undefined)); set($("heard"), G.caption ? `${G.caption.who}: ${G.caption.text}` : ""); const el = document.activeElement, mine = $("desk").contains(el);
    $("keys").hidden = !flying() || G.phase === "launch";
    document.querySelector('[data-do="helm"]').setAttribute("aria-pressed", G.auto); document.querySelector('[data-do="mend"]').hidden = Object.keys(G.out).length < 2; $("pause").setAttribute("aria-pressed", paused);
    const rows = G.phase === "tube" ? [["Leave the tube", "Enter", "launch"]] : G.phase === "end" && screen === "page" ? [["Fly again", "Enter", "again"]] : G.phase === "choose" && screen === "chart" ? [["Through the ice", "1", "way0"], ["Round by EMBER", "2", "way1"]] : chart ? [["Close the chart", "M", "chart"]] : G.ask ? G.ask.rows.map((r, i) => [r, String(i + 1), "answer" + i]) : [];
    const key = JSON.stringify(rows), box = $("answers"); if (key !== answered) box.replaceChildren(...rows.map(([t, k, what]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.do = what; b.textContent = t + " "; const q = document.createElement("kbd"); q.textContent = k; b.append(q); return b; }));
    answered = key;
    /* The button in use went away: on to the next one, or to the picture, where every key works. */
    if (mine && (!el.isConnected || el.closest("[hidden]")) || document.activeElement === document.body) (mine && rows.length ? box.firstElementChild : view).focus({ preventScroll: true });
  };

  /* ---- what a visitor can do ---- */
  const start = () => { W = P.start(7 + (start.n = (start.n ?? -1) + 1) * 13); G = W.G; held.clear(); stick = null; chart = 0; paused = false; over = -1; };
  const DO = {
    launch: () => { if (W.launch() && calm.matches) while (G.phase === "launch") W.step(DT); }, again: () => { start(); view.focus({ preventScroll: true }); },
    flash: () => W.flash(), slower: () => W.speed(-20), faster: () => W.speed(20), helm: () => { G.auto = !G.auto; }, link: () => W.link(), scan: () => W.aim(), mend: () => W.mendNext(), tug: () => W.tug(),
    chart: () => { if (G.phase === "choose" || !flying() || G.phase === "launch") return; chart = chart ? 0 : 1; chartAt = now(); }, pause: () => { if (flying() || paused) paused = !paused; },
  };
  const act = (what) => {
    const n = /^(answer|way)(\d)$/.exec(what); if (paused && what !== "pause") paused = false;
    if (what !== "tug" && G.tug) G.tug = false;
    if (!n) DO[what]?.(); else if (n[1] === "way") { if (now() - chartAt > .3) W.choose(+n[2] ? "long" : "short"); } else W.answer(+n[2]);
    over = -1; listen(); wake();
  };
  const KEYS = { f: "flash", " ": "flash", s: "slower", "-": "slower", w: "faster", "+": "faster", "=": "faster", a: "helm", c: "link", m: "chart", t: "scan", d: "mend", x: "tug", p: "pause" }, ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target, bar = el.closest?.(".site-bar"), button = el.closest?.("button, a"), k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((k === "Enter" || k === " ") && button) return;
    if (ARROWS[k]) { if (bar) return; e.preventDefault(); held.add(k); wake(); return; }
    if (k === "Enter") { e.preventDefault(); if (!e.repeat) act(G.phase === "tube" ? "launch" : G.phase === "end" ? (screen === "page" ? "again" : "") : chart ? "chart" : "flash"); return; }
    if (k === "Escape") { if (chart) act("chart"); else if (G.ask && !P.TALK[G.ask.id]) act("link"); return; }
    if (/^[1-9]$/.test(k)) { const i = +k - 1; if (G.phase === "choose") { if (i < 2) act("way" + i); } else if (G.ask && !chart) act("answer" + i); return; }
    if (KEYS[k] && (!e.repeat || /slower|faster/.test(KEYS[k]))) { e.preventDefault(); act(KEYS[k]); }
  });
  addEventListener("keyup", (e) => held.delete(e.key)); addEventListener("blur", () => { held.clear(); stick = null; });
  document.addEventListener("visibilitychange", () => { if (document.hidden && flying()) { paused = true; draw(); } });
  $("desk").addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) act(b.dataset.do); });
  $("pause").addEventListener("click", () => act("pause"));

  const point = (e, c = view, w = 320, h = 200, ox = 0, oy = 0) => { const r = c.getBoundingClientRect(); return [ox + (e.clientX - r.left) / r.width * w, oy + (e.clientY - r.top) / r.height * h]; };
  /* The line of the right display under the pointer. */
  const row = (x, y) => { if (!G.ask || x < 234 || y < 133) return -1; let t = 144 + 11; const gap = G.ask.rows.length > 3 ? 0 : 3; for (let i = 0; i < G.ask.rows.length; i++) { const n = S.wrap(G.ask.rows[i], K.WIDE - 8).length * 7; if (y >= t - 2 && y < t + n + gap - 1) return i; t += n + gap; } return -1; };
  const way = (x, y) => x > 184 && y > 64 && y < 77 ? 0 : x > 184 && y >= 77 && y < 90 ? 1 : -1;
  const steer = (x, y) => { const f = (v) => Math.sign(v) * Math.min(1, Math.max(0, Math.abs(v) - .06) * 1.1); stick = [f((x - 160) / 95), f((62 - y) / 48)]; };
  const press = (x, y) => {
    if (screen === "page") return act("again"); if (screen === "chart") { if (G.phase === "choose") { const i = way(x, y); if (i >= 0) act("way" + i); } else act("chart"); return; }
    if (G.phase === "tube") return act("launch"); if (!flying()) return;
    if (x > 130 && x < 190 && y < 19) return act("tug"); if (y < 100) { G.auto = false; steer(x, y); wake(); return; }
    if (x > 233 && y > 131) { const i = row(x, y); return i >= 0 ? act("answer" + i) : G.ask ? undefined : act("link"); } if (x > 228 && y > 115) return act("helm"); if (x < 91 && y > 128) return act("mend");
    if (y < 114 && x > 96 && x < 134) return act("slower"); if (y < 114 && x > 186 && x < 224) return act("faster"); if (x > 138 && x < 182 && y < 147) return act("scan"); if (x > 138 && x < 182 && y < 162) return act("flash");
  };
  view.addEventListener("pointerdown", (e) => { if (e.button) return; view.focus({ preventScroll: true }); e.preventDefault(); view.setPointerCapture(e.pointerId); press(...point(e)); });
  view.addEventListener("pointermove", (e) => { const [x, y] = point(e); if (stick) return steer(x, y); const i = screen === "chart" && G.phase === "choose" ? way(x, y) : row(x, y); if (i !== over) { over = i; wake(); } });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) view.addEventListener(t, () => { stick = null; });
  $("right").addEventListener("click", (e) => press(...point(e, $("right"), 77, 68, 234, 131))); $("left").addEventListener("click", () => act("mend"));

  /* ---- sound: own synthesis, off until asked for ---- */
  const noise = () => { const a = sound.a, b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  const tone = (f, at, long, vol, type = "square", to = f) => { const a = sound.a, o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + long); o.connect(g).connect(sound.out); o.start(t); o.stop(t + long + .02); };
  const hiss = (long, vol, f = 1800) => { const a = sound.a, s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = sound.n; q.type = "bandpass"; q.frequency.value = f; g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(.0008, a.currentTime + long); s.connect(q).connect(g).connect(sound.out); s.start(0, Math.random() * .5); s.stop(a.currentTime + long); };
  const SOUND = {
    say: (l) => { hiss(.09, .05); const f = { siskin: 150, agnes: 215, oake: 98 }[l.who], n = Math.round(l.text.length / 3.4), span = Math.max(1.4, Math.min(2.9, l.text.length * .034 + .3)); for (let i = 0; i < n; i++) if (l.text[i * 3.4 | 0] !== " ") tone(f * (1 + .22 * Math.sin(i * 2.1) - i / n * .12), .08 + i / n * span, .085, .035, "sawtooth"); },
    ask: () => { tone(880, 0, .07, .04); tone(1175, .09, .09, .04); }, answer: () => tone(620, 0, .05, .04), flash: () => { tone(1900, 0, .22, .05, "triangle", 500); hiss(.12, .05, 4200); }, empty: () => tone(130, 0, .1, .05), hitlamp: () => tone(1320, .05, .35, .05, "sine"),
    hit: () => { hiss(.7, .4, 160); tone(70, 0, .5, .25, "sine", 32); }, bang: () => { hiss(1.2, .5, 120); tone(55, 0, .9, .3, "sine", 26); }, broke: () => { for (let i = 0; i < 3; i++) tone(520, .3 + i * .22, .12, .05); }, mended: () => { tone(523, 0, .1, .04, "triangle"); tone(784, .11, .16, .04, "triangle"); }, lost: () => tone(420, 0, .5, .05, "triangle", 210), launch: () => { hiss(1.4, .3, 420); tone(60, 0, 1.3, .2, "sawtooth", 160); }, end: () => { for (const [i, f] of [392, 494, 587].entries()) tone(f, .2 + i * .16, .5, .045, "triangle"); },
  };
  const listen = () => { const l = W.take(); for (const [k] of l) if (k === "chart") chartAt = now(); if (!sound?.on) return; for (const [k, x] of l) SOUND[k]?.(x); sound.low.frequency.value = 38 + G.me.speed * .09; sound.hum.gain.value = moving() ? .05 : 0; if (G.rocks.some((r) => r.danger) && now() - (sound.beep ?? -9) > .45 && moving()) { sound.beep = now(); tone(990, 0, .06, .03); } };
  $("sound").addEventListener("click", () => {
    if (!sound) { const a = new AudioContext(), out = a.createGain(), low = a.createOscillator(), q = a.createBiquadFilter(), hum = a.createGain(); out.gain.value = .8; out.connect(a.destination); sound = { a, out, low, hum, on: false }; sound.n = noise(); low.type = "sawtooth"; q.type = "lowpass"; q.frequency.value = 170; hum.gain.value = 0; low.connect(q).connect(hum).connect(out); low.start(); }
    sound.on = !sound.on; if (sound.on) sound.a.resume(); else sound.a.suspend(); $("sound").setAttribute("aria-pressed", sound.on);
  });

  /* ---- time: 30 steps a second; pictures only while something moves ---- */
  const tick = (n) => { for (; n > 0; n--) { clock += DT; if (!moving()) continue; const x = (held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0), y = (held.has("ArrowUp") ? 1 : 0) - (held.has("ArrowDown") ? 1 : 0); W.step(DT, x || y ? [x, y] : stick ?? undefined); } };
  const loop = (t) => { raf = 0; const gone = Math.min(.17, (t - last) / 1000); last = t; debt += gone; const n = debt / DT | 0; if (n) { debt -= n * DT; tick(n); listen(); draw(); } plan(); };
  /* Moving: the next picture. Waiting: one picture for each blink. With less motion, waiting is still. */
  const plan = () => { if (frozen) return; clearTimeout(timer); if (moving() || (screen === "chart" && now() - chartAt < .3)) { if (!raf) raf = requestAnimationFrame(loop); } else if (!calm.matches && !paused) timer = setTimeout(() => { clock += .5; draw(); plan(); }, 500); };
  let frozen = false;
  const wake = () => { draw(); if (!raf) { last = performance.now(); debt = 0; } plan(); };
  const size = () => { const r = view.getBoundingClientRect(), dpr = devicePixelRatio || 1, high = innerHeight - r.top - scrollY - 120; if (narrow.matches) return view.style.removeProperty("--w"); const fit = Math.max(320, Math.min(innerWidth - 16, high * 4 / 3)), step = Math.floor(fit * dpr / 320) * 320 / dpr; view.style.setProperty("--w", `${step > fit * .92 ? step : Math.floor(fit)}px`); };
  addEventListener("resize", () => { size(); draw(); }); calm.addEventListener("change", wake); narrow.addEventListener("change", () => { size(); wake(); });

  start(); draw(); size(); view.focus({ preventScroll: true }); wake();
  /* For tests and captures, not part of the ship: the clock can stand still and be moved by hand. */
  window.TERNLINE = {
    get W() { return W; }, get G() { return G; }, get screen() { return screen; }, get frames() { return frames; }, act, draw,
    freeze: () => { frozen = true; cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); }, thaw: () => { frozen = false; wake(); },
    skip: (s) => { tick(Math.round(s / DT)); listen(); draw(); }, until: (f, most = 120) => { let n = 0; while (!f(G) && n++ < most / DT) tick(1); listen(); draw(); return n * DT < most; },
  };
})();
