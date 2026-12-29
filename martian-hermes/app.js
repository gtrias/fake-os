"use strict";
/* The page: one screen at a time, its controls, the clock and the sound. */
(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const quiet = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 700px)");
  const FONT = { ship: "Rovell Ship", base: "Rovell Ship", diary: "Rovell Diary", habitat: "Rovell Den", rover: "Rovell Rover" };
  const SCREENS = { ...SHIP, ...FIELD };
  const TABS = ["ship", "receiver", "diary", "habitat", "rover", "base"];
  const clean = () => ({
    game: null, slow: 0, still: quiet.matches, feed: 2, valves: Array(8).fill(true), course: 129, levers: [1, 1, 1, 1, 0, 1, 1, 1].map(Boolean), level: [56, 100, 78, 23, 37, 80, 50, 100],
    engine: [false, false, false, true, true, false, false, false, false, false, false, false], fc: [true, false], burnt: 0,
    cam: 0, days: 0, rec: false, entry: "", entries: [], hour: 0, probe: null, turn: 0, band: 1,
    rover: { x: FIELD.START[0], y: FIELD.START[1], goal: 3, gear: 2, driving: false, speed: 0, yaw: 0, air: 0, pump: false }, driving: false, eye: "C1", power: 100,
    when: 30, orbit: 0, dish: [true, false, true, false, false, false], keys: Array.from({ length: 12 }, (_, i) => i % 2 === 0),
  });
  let S, game, tab = "ship", ship = "scheme", page = "weather", photos = false, zoom = null, last = {}, held = false, onlySlow = 0;

  let grainUrl = "";
  const grain = () => {                                /* one tile of noise for the diary cameras */
    if (grainUrl) return grainUrl; const c = document.createElement("canvas"); c.width = c.height = 160; const g = c.getContext("2d"), im = g.createImageData(160, 160), r = DRAW.rnd(3);
    for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = r() * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return grainUrl = c.toDataURL();
  };
  /* Pictures the camera took before the visitor came */
  const start = () => {
    S = clean(); S.grain = grain(); game = CORE.create(); S.game = game.S;
    const G = game.S; [[3, 0], [9, 0], [6.5, 0], [11, 0], [14.5, 0], [1.5, 0], [12.4, 0], [4.6, 0], [8, 0], [2, 0], [5, 0], [13, 0], [10, 0]].forEach(([place], i) => G.photos.push({ place, lines: 100, board: null, n: i + 1 }));
    G.photos.push({ place: CORE.BOARD, lines: 100, board: G.board, n: G.photos.length + 1 });
  };

  const name = () => tab === "ship" ? ship : tab === "habitat" ? page : { diary: "diary", rover: "rover", base: "wall" }[tab];

  /* ---- drawing ---- */
  const hit = ([x, y, w, h, what, label]) => `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" role="button" tabindex="0" data-do="${what}" aria-label="${DRAW.esc(label).replace(/"/g, "&quot;")}"/>`;
  const inside = ([x, y, w, h], [a, b, c, d]) => { const mx = x + w / 2, my = y + h / 2; return mx > a && mx < a + c && my > b && my < b + d; };
  function build() {
    const box = $("#svg"), photo = $("#photo"), s = SCREENS[name()];
    last = {}; $("#stage").dataset.screen = tab === "receiver" ? (photos ? "photos" : "log") : name();
    box.hidden = tab === "receiver"; photo.hidden = tab !== "receiver";
    if (tab === "receiver") { sizePhoto(); box.innerHTML = ""; paint(true); deck(); return; }
    const tall = narrow.matches && s.tall, [w, h] = tall || s.size, font = FONT[tab];
    const inner = `<g>${s.draw(S, tall)}</g><g class="live"></g>`;
    if (narrow.matches && s.crops && !zoom) {
      box.innerHTML = `<svg class="source" width="0" height="0" viewBox="0 0 ${w} ${h}" font-family="${font}" font-weight="500" aria-hidden="true"><g id="whole">${inner}</g></svg>` + s.crops.map(([x, y, a, b]) => `<svg class="crop" viewBox="${x} ${y} ${a} ${b}" font-family="${font}" font-weight="500"><use href="#whole"/>${s.hits.filter((q) => inside(q, [x, y, a, b])).map(hit).join("")}</svg>`).join("");
    } else {
      const v = zoom ? zoom.join(" ") : `0 0 ${w} ${h}`;
      box.innerHTML = `<svg class="whole" viewBox="${v}" style="--ratio:${zoom ? zoom[2] / zoom[3] : w / h}" font-family="${font}" font-weight="500"><g aria-hidden="true">${inner}</g>${s.hits.map(hit).join("")}</svg>`;
    }
    paint(true); deck();
  }
  function sizePhoto() {
    const c = $("#photo"), view = narrow.matches && !photos ? "phone" : photos ? "wall" : "log", [w, h] = GROUND.SLOTS[view].size;
    c.dataset.view = view; c.style.setProperty("--ratio", w / h); const k = Math.min(2, Math.max(1, (c.clientWidth || w) * (devicePixelRatio || 1) / w)); c.width = Math.round(w * k); c.height = Math.round(h * k);
  }
  function paint(force) {
    if (tab === "receiver") {
      const G = game.S, key = [G.photos.length, G.shot && Math.floor(G.shot.lines / (quiet.matches ? 100 : 1)), G.text, G.digits, G.phase, G.log.length, G.queue.length].join();
      if (force || key !== last.photo) { last.photo = key; GROUND.draw($("#photo"), G, $("#photo").dataset.view); }
      ring(); return;
    }
    const live = SCREENS[name()].live(S, narrow.matches && SCREENS[name()].tall);
    if (live !== last.live) { last.live = live; const g = $("#svg .live"); if (g) g.innerHTML = live; }
  }
  let ringMade = false;
  function ring() {
    const at = (i) => (i - 8) * 360 / CORE.PLACES + 180, G = game.S;
    if (!ringMade) {
      ringMade = true; let s = `<circle r="104" fill="none" stroke="#555" stroke-width="1" stroke-dasharray="2 4"/><g id="beam"><path d="M0 0L-15 -84H15Z" fill="#58dcd0" opacity=".3"/><path d="M0 0V-84" stroke="#58dcd0"/></g><circle r="13" fill="#111" stroke="#ddd"/><path d="M-5 -5h10v10h-10z" fill="#ddd"/>`;
      for (let i = 0; i < CORE.PLACES; i++) { const [x, y] = DRAW.P(0, 0, 104, at(i)), b = i === CORE.BOARD; s += `<g class="sign" role="button" tabindex="0" data-do="sign:${i}" aria-label="${b ? "Board: read her answer" : "Sign " + GROUND.HEX[i] + ": turn and take a picture"}" transform="translate(${x} ${y})"><rect x="${b ? -23 : -15}" y="-15" width="${b ? 46 : 30}" height="30" rx="3"/><text y="${b ? 4 : 7}" text-anchor="middle" font-size="${b ? 11 : 20}">${b ? "BOARD" : GROUND.HEX[i]}</text></g>`; }
      $("#ring").innerHTML = s;
    }
    $("#beam").setAttribute("transform", `rotate(${at(G.at).toFixed(1)})`);
    const seen = G.shot ? G.shot.place : -1; if (last.seen !== seen) { last.seen = seen; $$("#ring .sign").forEach((e, i) => e.classList.toggle("seen", i === seen)); }
    const next = G.queue.find((q) => q !== CORE.BOARD), code = G.digits.length % 2 ? `${G.digits.at(-1)} read. One more sign for a letter.` : G.text ? `Read so far: ${G.text}` : next !== undefined ? "On its way." : `By hand: two signs are one letter. G is ${CORE.hex("G").split("").join(" ")}, O is ${CORE.hex("O").split("").join(" ")}.`;
    if (last.code !== code) { last.code = code; $("#code").textContent = code; }
  }

  /* ---- controls and texts around the screen ---- */
  function deck() {
    $$("[role=tab]").forEach((b) => { const on = b.id === "tab-" + tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    $("#stage").setAttribute("aria-labelledby", "tab-" + tab);
    $$("[data-deck]").forEach((d) => { d.hidden = d.dataset.deck !== tab; });
    $$("[data-for]").forEach((d) => { d.hidden = !d.dataset.for.split(" ").includes(name()); });
    const G = game.S, R = S.rover, on = { [`screen:${ship}`]: 1, [`cam:${S.cam}`]: 1, [`page:${page}`]: 1, [`band:${S.band}`]: 1, [`goal:${R.goal}`]: 1, [`gear:${R.gear}`]: 1, "clamp:L": G.clamps.L, "clamp:R": G.clamps.R, cruise: R.driving, pump: R.pump, photos };
    $$(".deck [data-do]").forEach((b) => { const k = b.dataset.do; if (b.hasAttribute("aria-pressed") || /^(screen|cam|page|band|goal|gear):/.test(k)) b.setAttribute("aria-pressed", String(!!on[k])); });
    const state = { valve: (i) => S.valves[i], lever: (i) => S.levers[i], engine: (i) => S.engine[i], fc: (i) => S.fc[i], clamp: (i) => G.clamps[i], feed: (i) => S.feed === +i, dish: (i) => S.dish[i], key: (i) => S.keys[i], orbit: (i) => S.orbit === +i, band: (i) => S.band === +i, goal: (i) => R.goal === +i, gear: (i) => R.gear === +i, eye: (i) => S.eye === i };
    $$("#svg .hit").forEach((e) => { const [k, v] = e.dataset.do.split(":"); if (state[k]) e.setAttribute("aria-pressed", String(!!state[k](v))); });
    $("#hour").value = S.hour; $("#hour-out").textContent = `+${S.hour} h, den ${FIELD.at(S.hour, FIELD.DEN)} kph${S.probe ? `, there ${FIELD.at(S.hour, S.probe)} kph` : ""}`;
    $("#when").value = S.when; const away = Math.round(Math.abs(S.when / 100 - .5) * 6200); $("#when-out").textContent = away < 130 ? "window open" : `${away} km away`;
    $("#unzoom").hidden = !zoom;
    const bad = SHIP.warnings(S).length; $("#flight-note").textContent = `${Math.abs(136 - S.course) < .3 ? "On course 136." : "Turn until the blue mark is in the middle: course 136."} ${bad ? `${bad} warning${bad > 1 ? "s" : ""}: put the levers back or the pumps off.` : "No warnings."}`;
    $("#entries").innerHTML = S.entries.map((e, i) => `<li>${DRAW.esc(`#${String(i + 1).padStart(3, "0")} ${e.place}: ${e.text}`)}</li>`).join("");
    texts();
  }
  function texts() {
    const now = game.task(), stage = game.stage(), G = game.S;
    if (now !== last.task) { last.task = now; $("#task").textContent = now; }
    if (stage !== last.stage) { last.stage = stage; for (let i = 0; i < 3; i++) { const li = $("#step-" + i); li.className = i < stage ? "done" : i === stage ? "now" : ""; if (i === stage) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); } }
    const go = G.phase === "spell" ? (tab === "receiver" ? "" : "Open the receiver") : tab === "ship" && ship !== "flight" ? "" : G.phase === "home" ? "" : "Go to the ship";
    if (go !== last.go) { last.go = go; const b = $("#next"); b.hidden = !go; b.textContent = go; }
    if ($("#again").hidden !== (G.phase !== "home")) $("#again").hidden = G.phase !== "home";
  }
  const open = (to) => {
    zoom = null;
    if (SHIP[to]?.draw) { ship = to; tab = "ship"; } else tab = to;
    build();
  };

  /* ---- what each control does ---- */
  const rove = (i, v, list) => (i + v + list) % list;
  const DO = {
    screen: open, burn: (d) => { if (game.burn(d)) tone(90, .25, "sawtooth", .05); else tone(70, .12, "sawtooth", .03); }, clamp: (s) => { if (game.clamp(s)) tone(game.S.clamps[s] ? 330 : 180, .12, "square", .05); },
    valve: (i) => { S.valves[i] = !S.valves[i]; }, feed: (i) => { S.feed = +i; }, lever: (i) => { S.levers[i] = !S.levers[i]; }, engine: (i) => { S.engine[i] = !S.engine[i]; }, fc: (i) => { S.fc[i] = !S.fc[i]; },
    turn: (d) => { S.course = Math.round((S.course + +d) * 10) / 10; if (S.course >= 360) S.course -= 360; if (S.course < 0) S.course += 360; },
    aim: (d) => { const G = game.S; if (!G.queue.length) game.aim(Math.round(G.goal) + +d); }, shoot: () => game.shoot() && tone(1200, .03, "square", .04), sign: (i) => game.take(+i), board: () => game.take(CORE.BOARD), photos: () => { photos = !photos; build(); },
    cam: (i) => { S.cam = +i; build(); }, page: (p) => { page = p; build(); }, band: (i) => { S.band = +i; },
    probe: (_, e) => { const [x, y] = e?.point ?? [FIELD.DEN[0] - 120, FIELD.DEN[1] + 140]; S.probe = [Math.round(x), Math.round(y)]; },
    goal: (i) => { S.rover.goal = +i; }, gear: (i) => { S.rover.gear = +i; if (i < 2) S.rover.driving = false; }, cruise: () => { const R = S.rover; R.driving = !R.driving; if (R.driving && R.gear < 2) R.gear = 2; }, pump: () => { const R = S.rover; if (R.air >= 1) { R.air = 0; R.pump = false; } else R.pump = !R.pump; }, eye: (c) => { S.eye = c; }, nexteye: () => { S.eye = "C" + (+S.eye[1] % 9 + 1); },
    zoom: (i) => { zoom = zoom ? null : FIELD.wall.panels[i].slice(0, 4); build(); if (zoom && !narrow.matches) $(`#svg [data-do="zoom:${i}"]`)?.focus(); }, unzoom: () => { zoom = null; build(); }, orbit: (i) => { S.orbit = +i; }, dish: (i) => { S.dish[i] = !S.dish[i]; }, key: (i) => { S.keys[i] = !S.keys[i]; },
  };
  function act(what, e) {
    const [k, v] = what.split(":"); DO[k](v, e); if (!/^(burn|clamp|shoot)$/.test(k)) tone(660, .025, "square", .03);
    if (!/^(screen|photos|cam|page|zoom|unzoom)$/.test(k)) { paint(); deck(); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]"), go = e.target.closest("[data-go]"); if (go) return open(go.dataset.go);
    if (!b) return;
    if (b.dataset.do === "probe" && e.detail) { const q = b.ownerSVGElement.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(q); return act("probe", { point: [p.x, p.y] }); }
    act(b.dataset.do);
  });
  $$("[role=tab]").forEach((b) => b.addEventListener("click", () => open(b.id.slice(4))));
  $("#next").addEventListener("click", () => open(game.S.phase === "spell" ? "receiver" : "approach"));
  $("#again").addEventListener("click", () => { start(); open("ship"); ship = "scheme"; build(); });
  $("#spell").addEventListener("submit", (e) => { e.preventDefault(); const f = $("#word"); if (game.spell(f.value || "GO")) { f.value = ""; f.blur(); paint(); texts(); } });
  $("#say").addEventListener("input", (e) => { S.entry = e.target.value; S.rec = !!S.entry; paint(); });
  $("#entry").addEventListener("submit", (e) => { e.preventDefault(); const f = $("#say"); if (f.value.trim()) S.entries.push({ place: FIELD.CAMS[S.cam].a + " " + FIELD.CAMS[S.cam].b, text: f.value.trim() }); f.value = S.entry = ""; S.rec = false; paint(); deck(); });
  $("#hour").addEventListener("input", (e) => { S.hour = +e.target.value; paint(); deck(); });
  $("#when").addEventListener("input", (e) => { S.when = +e.target.value; paint(); deck(); });

  const KEYS = {
    ship: () => ship === "flight" ? { ArrowLeft: "turn:-1", ArrowRight: "turn:1" } : { ArrowLeft: "burn:left", ArrowRight: "burn:right", ArrowUp: "burn:up", ArrowDown: "burn:down", l: "clamp:L", r: "clamp:R" },
    receiver: () => ({ ArrowLeft: "aim:-1", ArrowRight: "aim:1", Enter: "shoot", b: "board", p: "photos" }), diary: () => ({}), habitat: () => ({}), base: () => ({ Escape: "unzoom" }),
    rover: () => ({ c: "cruise", a: "pump", v: "nexteye" }),
  };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, press = k === "Enter" || k === " ";
    if (el.matches?.("[role=tab]") && (k === "ArrowLeft" || k === "ArrowRight")) { e.preventDefault(); open(TABS[rove(TABS.indexOf(tab), k === "ArrowLeft" ? -1 : 1, TABS.length)]); $("#tab-" + tab).focus(); return; }
    if (el.matches?.("input")) return;
    if (press && el.closest?.("svg [data-do]")) { e.preventDefault(); if (!e.repeat) act(el.closest("[data-do]").dataset.do); return; }
    if (press && el.closest?.("button, a")) return;
    if (/^[1-6]$/.test(k)) { open(TABS[k - 1]); return; }
    if (tab === "habitat" && page === "weather" && /^Arrow(Left|Right)$/.test(k)) { e.preventDefault(); S.hour = Math.max(0, Math.min(24, S.hour + (k === "ArrowLeft" ? -2 : 2))); paint(); deck(); return; }
    if (tab === "habitat" && page === "soil" && /^Arrow(Up|Down)$/.test(k)) { e.preventDefault(); act(`band:${Math.max(0, Math.min(2, S.band + (k === "ArrowUp" ? -1 : 1)))}`); return; }
    if (tab === "base" && /^Arrow(Left|Right)$/.test(k)) { e.preventDefault(); S.when = Math.max(0, Math.min(100, S.when + (k === "ArrowLeft" ? -1 : 1))); paint(); deck(); return; }
    const what = KEYS[tab]()[k]; if (what) { e.preventDefault(); act(what); }
  });

  /* ---- sound: own synthesis, off at the start ---- */
  let audio = null;
  function tone(f, len, type, gain) { if (!audio) return; const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); }
  $("#sound").addEventListener("click", (e) => { const on = !audio; if (on) audio = new AudioContext(); else { audio.close(); audio = null; } e.currentTarget.setAttribute("aria-pressed", String(on)); tone(660, .06, "square", .04); });

  /* ---- clock ---- */
  function step(dt) {
    const G = game.S, was = G.phase, photo = G.photos.length, R = S.rover;
    game.step(dt); if (!quiet.matches) S.slow += dt;
    if (G.shot && Math.floor(S.slow * 9) % 2) tone(1500 + (Math.floor(G.shot.lines) * 37) % 500, .03, "sine", .012);
    if (G.photos.length > photo) tone(880, .08, "sine", .05);
    if (G.phase !== was) { tone(G.phase === "home" ? 523 : 440, .4, "triangle", .08); if (G.phase === "home") setTimeout(() => tone(784, .6, "triangle", .08), 180); deck(); }
    if (tab === "habitat" && !quiet.matches) S.turn += dt * .35;
    R.speed += ((R.driving ? (R.gear === 3 ? 26.1 : 14.2) * S.power / 100 : 0) - R.speed) * Math.min(1, dt * 2); S.driving = R.driving;
    if (R.driving) { const [, x, y] = FIELD.POINTS[R.goal], dx = x - R.x, dy = y - R.y, d = Math.hypot(dx, dy), s = R.speed * dt * .55; R.yaw = Math.max(-40, Math.min(40, Math.atan2(dx, -dy) * 12)); if (d <= s) { R.x = x; R.y = y; R.driving = false; R.yaw = 0; if (tab === "rover") deck(); } else { R.x += dx / d * s; R.y += dy / d * s; } }
    if (R.pump) { R.air = Math.min(1, R.air + dt / 9.04); if (R.air >= 1) { R.pump = false; if (tab === "rover") deck(); } }
  }
  let before = 0;
  function tick(t) {
    requestAnimationFrame(tick); const dt = Math.min(.1, (t - before) / 1000); if (dt < (quiet.matches ? .09 : .045)) return; before = t;
    if (held || document.hidden) return; step(dt); paint(); texts();
  }
  narrow.addEventListener("change", () => { zoom = null; build(); });
  quiet.addEventListener("change", () => { S.still = quiet.matches; });
  let wait = 0; addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (tab === "receiver") { sizePhoto(); paint(true); } }, 150); });

  start(); build(); requestAnimationFrame(tick);
  document.fonts?.load('20px "Rovell Hand"').then(() => document.fonts.load('20px "Rovell Log"')).then(() => { GROUND.clear(); if (tab === "receiver") paint(true); });
  /* For tests and captures, not part of the film's interface */
  window.ROVELL = { get S() { return S; }, get game() { return game; }, open, act, step, paint, deck, hold: (v = true) => { held = v; }, get view() { return tab === "receiver" ? (photos ? "photos" : "receiver") : name(); } };
})();
