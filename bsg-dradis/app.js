"use strict";
/* PATROL — homage to the command-centre screens of Battlestar Galactica, the
   miniseries (2003), per the Researcher dossier (bsg-dradis.md, tags A-/C/I)
   and the frames in refs/bsg-dradis/.

   - S1: contact radar, as a dome (quiet) or a flat fan. The frame around it is
     ochre in quiet times and rosy red on alert (A-).
   - S2: a clock in red segments. No screen takes coordinates: a key with two
     blue rods, and then a button, make the jump (C). The plotter then moves
     closer by itself and a red triangle blinks where the ship is (C, A-).
   - S3: outline of the ship with green and red lamps, and a key that opens a
     section to space to put out a fire (A-, C).
   - S4: walls between the computers and a warning in the middle. Provisional:
     its only image is a small promotional thumbnail.

   The rules of the watch, the ship, the names, the figures and every timing are
   the tribute's: no duration could be measured. */

(() => {
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 46rem)");

  /* ================= the watch: rules without drawing ================= */

  /* Seconds; all provisional. */
  const TIME = { clock: 75, ask: 1.2, guns: 4, doubt: 3, clear: 5, smother: 4, spread: 16, zoom: 2.2, breach: 3, wall: 4, setback: 20, arrivals: [3, 8, 15, 21], every: 10, salvos: [50, 27] };
  const LOST_AT = 7;                      /* burning sections that end the watch */
  const BIRDS = ["HERON", "PLOVER", "OSPREY", "CURLEW", "PETREL"];
  const WALLS = 5, LINKED = 3;           /* linked computers charge three times as fast */
  const MARKS = ["LANTERN", "ANVIL", "PLOUGH"];

  const game = { watch: 0 };
  let random = Math.random;
  const seeded = (n) => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };

  let voice = () => {};                   /* where the officer speaks */
  let noise = () => {};
  let changed = true;

  function contact(kind, more = {}) {
    /* nine lanes, one contact in each, so that the labels stay apart */
    const free = [-36, -27, -18, -9, 0, 9, 18, 27, 36].filter((b) => game.contacts.every((c) => Math.abs(c.bearing - b) > 4));
    const bearing = free[Math.floor(random() * free.length)] ?? 0;
    const c = { id: ++game.serial, name: "TRACK " + (game.serial + 10), kind, mark: null, reply: null, asked: 0, held: 0, range: 0.97, bearing, rise: 12 + Math.round(random() * 40), speed: 200 + Math.round(random() * 16) * 10, big: false, ...more };
    game.contacts.push(c);
    changed = true;
    return c;
  }

  function begin() {
    const watch = game.watch + 1;
    random = seeded(watch * 7919);
    const number = 2 + watch % 7;
    Object.assign(game, {
      watch, phase: "watch", alert: false, mode: "dome", time: 0, clock: TIME.clock, contacts: [], serial: 0, pick: null, next: 0,
      word: BIRDS[watch % BIRDS.length] + " " + number, stale: BIRDS[watch % BIRDS.length] + " " + (number + 1),
      key: "out", sights: 0, zoom: 0, salvo: 0, section: 1, linked: false, breach: TIME.breach, fallen: 0,
      sections: SECTIONS.map((name, i) => ({ name, crew: 6 + (i * 5 + watch) % 13, burning: false, heat: 0, open: false, clearing: 0 })),
      tally: { marked: 0, wrong: 0, hits: 0, lost: 0 },
    });
    contact("ours", { name: "TENDER 4", mark: "ours", reply: game.word, range: 0.42, bearing: -27, rise: 44, speed: 40 });
    contact("ours", { name: "COLLIER 2", mark: "ours", reply: game.word, range: 0.58, bearing: 9, rise: 58, speed: 60 });
    contact("ours", { name: "FERRY 6", mark: "ours", reply: game.word, range: 0.34, bearing: 18, rise: 14, speed: 50 });
    voice(`Watch ${watch}. Three of our ships are on the radar. The word for today is ${game.word}: anyone who answers with another word, or not at all, is not one of ours.`);
  }

  const picked = () => game.contacts.find((c) => c.id === game.pick) ?? null;
  const burning = () => game.sections.filter((s) => s.burning).length;
  const running = () => ["watch", "charge", "ready"].includes(game.phase);
  const held = () => game.sections[1].burning;     /* a fire in the drive room stops the clock */

  function arrive() {
    const script = ["ours", "foe", "ours", "foe"];
    const kind = script[game.next] ?? (random() < 0.62 ? "foe" : "ours");
    game.next++;
    if (game.contacts.length >= 9) return;
    const c = contact(kind);
    if (!picked() || picked().mark) game.pick = c.id;
    voice(`New contact: ${c.name}, range ${far(c)}. Ask it for the word.`);
    noise("contact");
  }
  const far = (c) => Math.round(c.range * 100);

  function hit(from, section = Math.floor(random() * game.sections.length)) {
    for (let i = 0; i < game.sections.length && (game.sections[section].burning || game.sections[section].open); i++) section = (section + 1) % game.sections.length;
    game.tally.hits++;
    ignite(game.sections[section]);
    voice(`${from} Hit in ${game.sections[section].name}: fire. Go to the damage board, screen 3.` + (section === 1 ? " The jump clock holds until that fire is out." : ""));
    noise("hit");
  }
  function ignite(s) {
    if (s.burning || s.open) return;
    Object.assign(s, { burning: true, heat: 0 });
    changed = true;
    if (burning() >= LOST_AT && running()) {
      game.phase = "lost";
      voice("Too many sections are on fire. The ship is lost. Start a new watch.");
    }
  }

  function step(dt) {
    game.time += dt;
    if (running()) {
      const due = TIME.arrivals[game.next] ?? TIME.arrivals.at(-1) + (game.next - TIME.arrivals.length + 1) * TIME.every;
      if (game.time >= due) arrive();
      stepContacts(dt);
      stepSections(dt);
      if (game.phase === "charge" && !held()) {
        if (game.linked) stepLink(dt);
        game.clock = Math.max(0, game.clock - dt * (game.linked ? LINKED : 1));
        if (game.clock <= TIME.salvos[game.salvo]) {
          game.salvo++;
          const big = game.contacts.find((c) => c.big);
          if (big) hit(`${big.name} opens fire.`, game.salvo === 1 ? 1 : undefined);
        }
        if (game.clock === 0) {
          game.phase = "ready";
          game.linked = false;
          changed = true;
          voice("The clock is at zero. Turn the key and jump: screen 2.");
          noise("ready");
        }
      }
    } else if (game.phase === "fix") {
      stepSections(dt);
      const before = game.zoom;
      game.zoom = Math.min(1, game.zoom + dt / TIME.zoom);
      if (before < 1 && game.zoom === 1) {
        changed = true;
        voice(`The plotter has found us. Take a sight on three marks and see whether the lines cross at the ship.`);
      }
    }
  }

  function stepContacts(dt) {
    for (const c of [...game.contacts]) {
      if (c.asked && !c.reply) {
        c.asked -= dt;
        if (c.asked <= 0) {
          c.reply = c.kind === "ours" ? game.word : c.id % 2 ? "NO ANSWER" : game.stale;
          c.asked = 0;
          changed = true;
          voice(`${c.name}: ${c.reply === "NO ANSWER" ? "no answer" : "answers " + c.reply}. Today's word is ${game.word}. Friend or hostile?`);
        }
      }
      if (c.big) continue;
      if (c.kind === "ours") {
        const rest = 0.26 + (c.id * 7 % 5) * 0.08;
        c.range += Math.sign(rest - c.range) * Math.min(Math.abs(rest - c.range), 0.02 * dt);
        if (c.mark === "foe" && (c.held += dt) > TIME.doubt) {
          Object.assign(c, { mark: "ours", held: 0, reply: game.word });
          game.tally.wrong++;
          changed = true;
          voice(`${c.name} is on the telephone: it is one of ours. Marked friend again.`);
        }
        continue;
      }
      c.range -= 0.021 * dt;
      if (c.mark === "foe" && game.alert && c.range < 0.8 && (c.held += dt) > TIME.guns) {
        drop(c);
        voice(`${c.name} is gone from the radar. The guns had it.`);
        noise("gone");
      } else if (c.range < 0.14) {
        drop(c);
        if (c.mark !== "foe") game.tally.wrong++;
        hit(c.mark === "ours" ? `${c.name} was no friend.` : c.mark ? `${c.name} came through${game.alert ? "" : ": the guns wait for the alert"}.` : `Nobody named ${c.name}.`);
      }
    }
  }
  /* Linked computers are quick, and something walks in along the lines. */
  function stepLink(dt) {
    if ((game.breach -= dt) > 0) return;
    game.fallen++;
    game.breach = TIME.wall;
    changed = true;
    noise("gone");
    if (game.fallen < WALLS) return voice(`Wall ${game.fallen} is down. ${WALLS - game.fallen} left. Cut the link before the last one falls.`);
    game.linked = false;
    game.clock = Math.min(TIME.clock, game.clock + TIME.setback);
    voice(`The last wall is down. The computers are cut off, and the clock goes back ${TIME.setback} seconds.`);
  }
  function drop(c) {
    game.contacts = game.contacts.filter((x) => x !== c);
    if (game.pick === c.id) game.pick = (game.contacts.find((x) => !x.mark) ?? game.contacts[0])?.id ?? null;
    changed = true;
  }

  function stepSections(dt) {
    game.sections.forEach((s, i) => {
      if (s.clearing > 0 && (s.clearing -= dt) <= 0) {
        Object.assign(s, { clearing: 0, crew: 0 });
        changed = true;
        voice(`${s.name} is clear. Turn the venting key.`);
      }
      if (!s.burning) return;
      s.heat += dt;
      if (s.open) {
        if (s.heat >= TIME.smother) {
          Object.assign(s, { burning: false, heat: 0 });
          changed = true;
          voice(`The fire in ${s.name} is out. Turn the key back to close it.`);
        }
      } else if (s.heat >= TIME.spread) {
        s.heat = 0;
        const beside = [i - 1, i + 1].map((n) => game.sections[n]).find((n) => n && !n.burning && !n.open);
        if (beside) {
          voice(`The fire in ${s.name} reaches ${beside.name}.`);
          ignite(beside);
        }
      }
    });
  }

  /* ---- what the visitor can do ---- */
  const act = {
    turn(by) {
      if (!game.contacts.length) return;
      const list = [...game.contacts].sort((a, b) => a.bearing - b.bearing);
      const at = list.findIndex((c) => c.id === game.pick);
      act.choose(list[(at + by + list.length) % list.length].id);
    },
    choose(id) {
      game.pick = id;
      const c = picked();
      voice(`${c.name}, range ${far(c)}, speed ${c.speed}. ` + (c.mark ? `Marked ${c.mark === "ours" ? "friend" : "hostile"}.` : c.reply ? `Its answer: ${c.reply}.` : "Not asked yet."));
    },
    ask() {
      const c = picked();
      if (!c || !running()) return;
      if (c.reply) return voice(`${c.name} already said: ${c.reply}. Today's word is ${game.word}.`);
      if (!c.asked) c.asked = TIME.ask;
      voice(`Asking ${c.name} for the word.`);
      noise("ask");
    },
    mark(side) {
      const c = picked();
      if (!c || !running()) return;
      if (c.mark === side) return voice(`${c.name} is already marked ${side === "ours" ? "friend" : "hostile"}.`);
      Object.assign(c, { mark: side, held: 0 });
      game.tally.marked++;
      if (side === "ours") return voice(`${c.name}: friend.`);
      voice(`${c.name}: hostile. ` + (c.big ? "It is too large for our guns. Hold out until the jump." : game.alert ? "The guns take it when it comes near." : "Sound the alert: the guns and the jump clock wait for it."));
    },
    mode() {
      game.mode = game.mode === "dome" ? "fan" : "dome";
      voice(game.mode === "dome" ? "Dome: the contacts with their height." : "Flat view: bearing and range.");
    },
    alert() {
      if (game.phase === "watch") {
        Object.assign(game, { alert: true, phase: "charge", mode: "fan" });
        const big = contact("foe", { big: true, range: 0.88, speed: 30 });
        voice(`Alert. The guns are manned and the jump clock runs. ${big.name} is large and stays far out.`);
        return noise("alert");
      }
      if (game.phase === "done") {
        Object.assign(game, { alert: false, mode: "dome" });
        return voice("The ship stands down. Start a new watch when you are ready.");
      }
      if (running()) voice("Not now: the ship stays on alert until it has jumped.");
    },
    key() {
      if (!running()) return;
      if (game.key === "out") {
        game.key = "in";
        return voice("The key is in. It only goes in one way. " + (game.phase === "ready" ? "Turn it." : "It does not turn until the clock is at zero."));
      }
      if (game.key === "turned") return voice("The key is turned and the button is lit. Press it.");
      if (game.phase !== "ready") return voice("The key does not turn: the clock is not at zero.");
      if (held()) return voice("The key does not turn: the drive room is on fire.");
      game.key = "turned";
      voice("The key is turned. The jump button is lit.");
      noise("key");
    },
    jump() {
      if (!running()) return;
      if (game.key !== "turned") return voice("The button is dark. It needs the key, turned.");
      Object.assign(game, { phase: "fix", contacts: [], pick: null, zoom: calm.matches ? 1 : 0, sights: 0 });
      voice("Jump. The radar is empty. " + (calm.matches ? "Take a sight on three marks." : "The plotter looks for our position."));
      noise("jump");
      leap();
    },
    sight() {
      if (game.phase !== "fix") return;
      if (game.zoom < 1) return voice("Wait: the plotter is still looking.");
      if (game.sights === MARKS.length) return voice("The three lines cross at the ship. Confirm the position.");
      voice(`${MARKS[game.sights]}: the line passes through the ship.` + (game.sights === MARKS.length - 1 ? " Three of three. Confirm the position." : ""));
      game.sights++;
      noise("ask");
    },
    confirm() {
      if (game.phase !== "fix") return;
      if (game.sights < MARKS.length) return voice(`Not yet: ${game.sights} of 3 sights taken.`);
      game.phase = "done";
      const t = game.tally;
      voice(`Position confirmed: we are where we meant to be. ${t.hits} hits, ${burning()} fires still burning, ${t.wrong} contacts misjudged, ${t.lost} people lost. Stand down from the alert, or start a new watch.`);
      noise("ready");
    },
    section(by) { act.zone((game.section + by + game.sections.length) % game.sections.length); },
    zone(i) {
      game.section = i;
      voice(tellSection(game.sections[i]));
    },
    clear() {
      const s = game.sections[game.section];
      if (!s.crew) return voice(`Nobody is in ${s.name}.`);
      if (s.open) return voice(`${s.name} is open to space.`);
      if (!s.clearing) s.clearing = TIME.clear;
      voice(`${s.crew} people leave ${s.name}.`);
    },
    vent() {
      const s = game.sections[game.section];
      if (s.open) {
        s.open = false;
        return voice(s.burning ? `${s.name} is closed too soon: it still burns.` : `${s.name} is closed and sound.`);
      }
      if (!s.burning) return voice(`${s.name} does not burn. The key stays where it is.`);
      const lost = s.crew;
      Object.assign(s, { open: true, heat: 0, clearing: 0, crew: 0 });
      game.tally.lost += lost;
      voice(`${s.name} is open to space.` + (lost ? ` ${lost} people were still inside.` : " The fire has no air."));
      noise("vent");
    },
    link() {
      if (game.linked) {
        game.linked = false;
        return voice(`Link cut. ${WALLS - game.fallen} of ${WALLS} walls still stand. The sums go on at their own pace.`);
      }
      if (game.fallen === WALLS) return voice("No wall is left. The computers stay apart.");
      if (game.phase !== "charge") return voice("There is nothing to work out until the jump clock runs.");
      Object.assign(game, { linked: true, breach: TIME.breach });
      voice("The computers are linked: the clock runs three times as fast. Watch the walls.");
      noise("key");
    },
    again() { begin(); },
  };
  const tellSection = (s) => `${s.name}: ${s.open ? "open to space" : s.burning ? "on fire" : "sound"}, ${s.clearing ? "crew leaving" : s.crew + " people inside"}.`;

  /* ======================== drawing helpers ======================== */

  function mk(parent, tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent.appendChild(el);
    return el;
  }
  /* Writes only what changed: this runs on every frame. */
  const last = new WeakMap();
  function put(el, name, value) {
    let seen = last.get(el);
    if (!seen) last.set(el, seen = {});
    if (seen[name] === value) return;
    seen[name] = value;
    if (name === "text") el.textContent = value;
    else if (name === "hidden" || name === "disabled") el[name] = value;
    else el.setAttribute(name, value);
  }
  function type(parent, text, x, y, h, cls = "", opts = {}) {
    const el = mk(parent, "path", { class: "t " + cls, "stroke-width": opts.bold ? h * 0.2 : h * 0.14, d: words(text, x, y, h, opts) });
    el.place = [x, y, h, opts];
    return el;
  }
  function retype(el, text) {
    const seen = last.get(el);
    if (seen?.words === text) return;
    if (seen) seen.words = text; else last.set(el, { words: text });
    el.setAttribute("d", words(text, ...el.place));
  }
  /* Narrow screens see only the working part of a drawing, in its own shape. */
  function aim(svg, boxes, whole, part) {
    const view = narrow.matches ? part : whole;
    put(svg, "viewBox", view);
    const [, , w, h] = view.split(" ");
    for (const el of boxes) for (const [name, size] of [["--w", w], ["--h", h]]) {
      if (el.style.getPropertyValue(name) !== size) el.style.setProperty(name, size);
    }
  }
  function sheet(host, w, h, title, cls = "") {
    host.style.setProperty("--w", w);
    host.style.setProperty("--h", h);
    const svg = mk(host, "svg", { viewBox: `0 0 ${w} ${h}`, class: cls, role: "img", "aria-label": title });
    return svg;
  }
  const box = (p, x, y, w, h, cls, more = {}) => mk(p, "rect", { x, y, width: w, height: h, class: cls, ...more });
  const path = (p, d, cls, more = {}) => mk(p, "path", { d, class: cls, ...more });
  /* A drawn control: pointer only, because the buttons below do the same by keyboard. */
  function press(parent, fn) {
    const g = mk(parent, "g", { class: "press" });
    g.addEventListener("click", fn);
    return g;
  }
  function pill(parent, x, y, w, h, text, fn) {
    const g = press(parent, fn);
    box(g, x, y, w, h, "pill", { rx: 9 });
    g.text = type(g, text, x + w / 2, y + h / 2 - 7.5, 15, "on", { at: "middle", bold: true });
    return g;
  }
  function gradient(defs, id, stops, more = {}, tag = "linearGradient") {
    const g = mk(defs, tag, { id, ...more });
    for (const [offset, color, alpha = 1] of stops) mk(g, "stop", { offset, "stop-color": color, "stop-opacity": alpha });
  }

  /* ======================== S1 and the clock ======================== */

  const radar = {};
  function buildRadar() {
    const svg = radar.svg = sheet($("radarScreen"), 1200, 930, "Contact radar", "scope");
    const defs = mk(svg, "defs");
    gradient(defs, "limb", [[0, "#0a1c58", 0.15], [0.45, "#1238a0", 0.75], [0.85, "#1f6cf0", 0.95], [1, "#48a8ff"]], { gradientUnits: "userSpaceOnUse", x1: 110, y1: 400, x2: 715, y2: 825 });
    gradient(defs, "sky", [[0, "#1450b4"], [0.5, "#1c72d4"], [0.82, "#38a4ee"], [1, "#7ae4fa"]], { gradientUnits: "userSpaceOnUse", cx: 640, cy: 470, r: 440 }, "radialGradient");
    gradient(defs, "floor", [[0, "#3cb4f4"], [0.6, "#40bcf4"], [1, "#64e4f4"]], {}, "radialGradient");
    gradient(defs, "column", [[0, "var(--lit)"], [0.55, "var(--lit)"], [0.72, "#fff4e8"], [1, "var(--lit)"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
    gradient(defs, "row", [[0, "var(--dark)", 0.2], [0.5, "var(--lit)"], [1, "#eef4ff"]]);
    gradient(defs, "glowbar", [[0, "#1c64e8", 0], [0.18, "#38b4f8"], [0.5, "#7ae8fc"], [0.82, "#38b4f8"], [1, "#1c64e8", 0]]);
    mk(mk(defs, "filter", { id: "soft", x: "-20%", y: "-20%", width: "140%", height: "140%" }), "feGaussianBlur", { stdDeviation: 16 });
    const clip = mk(defs, "clipPath", { id: "bowl" });
    path(clip, "M100 100H1100V500H1037L946 636L782 806L696 862H498L412 806L246 636L157 500H100Z", "");

    box(svg, 0, 0, 1200, 930, "gap");
    buildDome(mk(svg, "g"));
    buildFan(mk(svg, "g"));
    buildClock(mk(svg, "g"));
    buildFrame(svg);
    radar.blips = mk(svg, "g");
    radar.shown = new Map();
  }

  function buildDome(g) {
    radar.dome = g;
    const inside = mk(g, "g", { "clip-path": "url(#bowl)" });
    /* outline of the dome, traced: half axes 440 and 423 around 597, 560 */
    mk(inside, "ellipse", { cx: 597, cy: 560, rx: 438, ry: 421, fill: "url(#sky)" });
    path(inside, "M170 500C230 330 330 190 470 160C390 260 400 360 600 468L560 520H170Z", "", { fill: "#48b8f4", opacity: 0.6, filter: "url(#soft)" });
    path(inside, "M500 412C590 330 780 330 850 470L870 520L600 470C560 455 520 440 500 412Z", "", { fill: "#0c3c9c", opacity: 0.9, filter: "url(#soft)" });
    path(inside, ring(1), "", { fill: "url(#floor)" });
    for (let r = 0.12; r < 1; r += 0.11) path(inside, ring(r), "dome-line", { "stroke-width": 2.4, opacity: 0.62 });
    path(inside, ring(1), "dome-line", { "stroke-width": 4, opacity: 0.7 });
    for (const a of [0, 45, 90, 135]) {
      const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180);
      path(inside, line([discAt(-s, -c), discAt(s, c)]), "dome-line", { "stroke-width": a ? 2 : 4, opacity: a ? 0.3 : 0.6 });
    }
    /* half dome inside, upright axis and the two watched sectors */
    path(inside, "M325 502C350 380 440 305 597 303C750 305 850 390 862 502", "dome-line", { "stroke-width": 5, opacity: 0.62 });
    path(inside, "M597 146V470", "dome-line", { "stroke-width": 5, opacity: 0.55 });
    path(inside, "M684 462L786 268M800 482L942 406L930 380M330 500L378 402M436 482L338 398", "dome-line", { "stroke-width": 5, opacity: 0.55 });
    path(inside, "M786 252C890 300 925 350 942 406", "dome-line", { "stroke-width": 3, opacity: 0.5, "stroke-dasharray": "3 11" });
    mk(g, "ellipse", { cx: 597, cy: 560, rx: 436, ry: 419, class: "dome-line", "stroke-width": 9, opacity: 0.75, "clip-path": "url(#bowl)" });
    let marks = "";
    for (let a = -80; a <= 80; a += 2) {
      const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180);
      if (560 - 423 * c > 500) continue;
      marks += line([[597 + 444 * s, 560 - 427 * c], [597 + 456 * s, 560 - 439 * c]]);
    }
    path(g, marks, "dome-line", { "stroke-width": 3, opacity: 0.8 });
    for (const [a, t] of [[-60, "60"], [-31, "30"], [0, "0"], [31, "30"], [60, "60"]]) {
      type(g, t, 597 + 478 * Math.sin(a * Math.PI / 180), 552 - 458 * Math.cos(a * Math.PI / 180), 13, "white", { at: "middle" });
    }
    type(inside, "FULMAR 12", 597, 628, 15, "white", { at: "middle" });
    path(inside, "M597 578L608 606H586Z", "", { fill: "#eaf4ff" });
  }

  function buildFan(g) {
    radar.fan = g;
    box(g, 84, 166, 1068, 702, "", { fill: "#081828", opacity: 0.55 });
    /* a moon's edge crosses the fan, traced over dradis_image091 */
    path(g, "M92 385C150 392 220 420 290 460C400 532 500 622 598 726L736 800L690 846C640 800 600 770 560 744C470 660 380 590 330 566C240 512 160 470 92 440Z", "", { fill: "url(#limb)" });
    path(g, "M88 380C150 392 220 420 290 460C420 545 540 660 690 842", "none", { stroke: "#58b0ff", "stroke-width": 5 });
    let all = "";
    for (let n = 0; n < 9; n++) all += fanArc(n);
    all += line([fanAt(1, 0), fanAt(0.243, 0)]);
    path(g, all, "arc-halo");
    path(g, all, "arc");
    let marks = "";
    for (let a = -46; a <= 46; a += 2) marks += line([fanAt(a % 30 || !a ? 1 : 0.975, a), fanAt(1.036, a)]);
    path(g, marks, "arc", { "stroke-width": 4 });
    for (let n = 1; n < 9; n++) {
      const range = 1 - n * FAN.step / FAN.outer;
      for (const side of [-1, 1]) {
        if (n === 8 && side > 0) continue;
        const [x, y] = fanAt(range, side * FAN.ends[n]);
        const out = side * (n > 6 ? 6 : 24);
        type(g, String(Math.round(range * 100)), x + out, y - (n > 6 ? 40 : 2), 14, "white", { at: "middle", bold: true });
        if (n < 7) mk(g, "circle", { cx: x + out * 1.2, cy: y + 26, r: 4, fill: "#a8d8f8" });
      }
    }
    path(g, "M601 852L612 880H590Z", "", { fill: "#eaf4ff" });
  }

  /* The clock takes the place of the radar, in the same frame (thumbnail). */
  function buildClock(g) {
    radar.time = g;
    box(g, 84, 166, 1068, 702, "", { fill: "#0a0a30" });
    path(g, "M262 176H938L988 498L728 806H474L212 498Z", "clock-rule");
    const digits = mk(g, "g", { transform: "translate(286 214) scale(.786 .82)" });
    radar.digits = [];
    let x = 0;
    for (let i = 0; i < 6; i++) {
      const at = mk(digits, "g", { transform: `translate(${x} 0)` });
      radar.digits.push(Object.fromEntries(Object.entries(SEGMENTS).map(([name, d]) => [name, path(at, d, "dead")])));
      x += 119;
      if (i % 2 && i < 5) {
        for (const y of [128, 236]) mk(digits, "circle", { cx: x + 9, cy: y, r: 11, class: "side" });
        x += 48;
      }
    }
    for (const [t, px] of [["MINUTES", 366], ["SECONDS", 598], ["HUNDREDTHS", 834]]) type(g, t, px, 494, 13, "off", { at: "middle" });
    /* gauge: an arc on the left, as in the thumbnail */
    radar.gauge = [];
    for (let i = 0; i < 20; i++) {
      const a = (-8 - i * 8.4) * Math.PI / 180, b = a - 0.115;
      const spot = (r, t) => [600 + r * Math.sin(t), 660 - r * Math.cos(t)];
      radar.gauge.push(path(g, line([spot(118, a), spot(142, a), spot(142, b), spot(118, b)], "Z"), "dead"));
    }
    type(g, "CHARGE", 600, 626, 14, "off", { at: "middle" });
    radar.percent = type(g, "0%", 600, 652, 34, "white", { at: "middle" });
    radar.state = type(g, "", 600, 706, 16, "white", { at: "middle" });
    type(g, "NEXT", 748, 580, 13, "off");
    radar.todo = type(g, "", 748, 602, 15, "white");
    radar.todo2 = type(g, "", 748, 626, 15, "white");
  }

  function buildFrame(svg) {
    const g = mk(svg, "g");
    path(g, FRAME.join(""), "frame");
    path(g, BROWN.join(""), "brown");
    box(g, 28, 24, 1146, 31, "gap", { rx: 10 });
    path(g, "M30 128L62 88L74 88L42 128ZM52 128L84 88L92 88L60 128Z", "gap");
    path(g, "M26 170V740", "ladder", { "stroke-width": 28, "stroke-dasharray": "6 6" });
    path(g, "M78 166V528M78 802V745", "rule", { "stroke-width": 3 });

    /* head: name of the system, the two views, and how many contacts of each kind */
    for (const [x, w, t] of [[36, 112, "PATROL"], [156, 118, "FULMAR 12"]]) {
      box(g, x, 28, w, 23, "tab", { rx: 8 });
      type(g, t, x + w / 2, 33, 13, "white", { at: "middle" });
    }
    box(g, 1062, 28, 106, 23, "tab", { rx: 8 });
    radar.mood = type(g, "", 1115, 32.5, 14, "white", { at: "middle" });
    const tab = (x, w, text, fn) => {
      const p = fn ? press(g, fn) : mk(g, "g");
      box(p, x, 82, w, 36, "tab", { rx: 9 });
      return type(p, text, x + w / 2, 93, 14, "off", { at: "middle" });
    };
    const view = (mode) => () => { if (game.mode !== mode) act.mode(); draw(); };
    tab(152, 148, "DOME VIEW", view("dome"));
    tab(312, 108, "FLAT", view("fan"));
    radar.counts = { ours: tab(612, 104, ""), foe: tab(724, 128, ""), none: tab(860, 88, "") };
    radar.total = tab(956, 92, "");
    path(g, "M112 133H252L268 157H128ZM266 133H322L306 157H282ZM870 133H1082L1066 157H886Z", "lit");
    type(g, "WATCH", 138, 138, 14, "on", { bold: true });
    radar.watch = type(g, "", 236, 138, 14, "on", { at: "end", bold: true });
    type(g, "LONG RANGE WATCH", 976, 139, 12, "on", { at: "middle", bold: true });

    /* left: the word of the day */
    path(g, "M168 172H302L280 200H168Z", "lit");
    box(g, 94, 174, 34, 25, "none", { stroke: "var(--lit)", "stroke-width": 3 });
    path(g, "M102 187L108 193L120 180", "none", { stroke: "var(--lit)", "stroke-width": 3 });
    path(g, "M88 170V268", "rule", { "stroke-width": 3 });
    type(g, "WORD TODAY", 176, 180, 12, "on", { bold: true });
    radar.word = type(g, "", 96, 212, 20, "white");
    /* right: time to the jump */
    path(g, "M908 172H1000V200H932Z", "lit");
    path(g, "M932 205H1152", "none", { stroke: "#8898e0", "stroke-width": 3 });
    type(g, "JUMP", 940, 179, 14, "on", { bold: true });
    radar.left = type(g, "", 1140, 177, 17, "white", { at: "end" });
    box(g, 1030, 216, 106, 26, "tab", { rx: 8 });
    radar.guns = type(g, "", 1083, 222, 14, "off", { at: "middle" });

    /* left, below: charge of the drive, state of each step, sound sections */
    box(g, 86, 560, 60, 186, "gap");
    path(g, "M86 632H146M126 560H146M126 745H146", "none", { stroke: "var(--lit)", "stroke-width": 2 });
    type(g, "100", 92, 566, 11, "white");
    type(g, "50", 92, 638, 11, "white");
    box(g, 150, 560, 32, 186, "gap");
    radar.column = box(g, 150, 560, 32, 186, "", { fill: "url(#column)" });
    radar.lamps = ["CLOCK", "KEY", "FIRE"].map((t, i) => {
      type(g, t, 218, 662 + i * 29, 13, "white");
      return box(g, 190, 660 + i * 29, 20, 17, "dark");
    });
    box(g, 106, 768, 252, 28, "gap", { stroke: "#e4eefc", "stroke-width": 2 });
    radar.row = box(g, 110, 772, 244, 20, "", { fill: "url(#row)" });
    radar.sound = type(g, "", 110, 812, 14, "off");

    /* foot */
    path(g, "M176 842H496L520 868H176ZM712 842H1030V868H688Z", "brown");
    path(g, "M306 842H318L338 868H326ZM332 842H344L364 868H352Z", "gap");
    radar.steps = [0, 1, 2].map((i) => mk(g, "circle", { cx: 206 + i * 36, cy: 855, r: 10, class: "lit" }));
    radar.stage = type(g, "", 440, 848, 14, "white", { at: "middle" });
    radar.sector = type(g, "", 868, 848, 14, "white", { at: "middle" });
    box(g, 22, 880, 1156, 42, "gap");
    path(g, "M30 885H1174", "none", { stroke: "#a8d8f8", "stroke-width": 4, "stroke-dasharray": "14 44", opacity: 0.55 });
    box(g, 26, 893, 1148, 24, "", { fill: "#0c2c78" });
    radar.traces = Array.from({ length: 9 }, () => box(g, 0, 892, 0, 26, "", { fill: "url(#glowbar)" }));

    /* right: the chosen contact and what to do with it */
    const r = radar.side = mk(g, "g");
    type(r, "CONTACT", 1150, 470, 15, "white", { at: "end" });
    path(r, "M1050 494H1150V544H1000Z", "lit");
    radar.name = type(r, "", 1140, 511, 15, "on", { at: "end", bold: true });
    path(r, "M1116 574H1146V716L1102 758V730L1116 716Z", "lit");
    type(r, "ANSWER", 1104, 558, 13, "off", { at: "end" });
    radar.reply = type(r, "", 1104, 582, 17, "white", { at: "end" });
    radar.speed = type(r, "", 1104, 618, 13, "white", { at: "end" });
    radar.range = type(r, "", 1034, 692, 13, "white", { at: "end" });
    radar.mark = type(r, "", 962, 768, 13, "white", { at: "end" });
    path(r, "M950 606H1000L992 614H942ZM872 684H912L904 692H864ZM800 758H846L838 766H792Z", "lit");
    pill(r, 930, 642, 82, 36, "ASK", run("ask"));
    radar.pickOurs = pill(r, 1020, 642, 90, 36, "FRIEND", run("ours"));
    radar.pickFoe = pill(r, 856, 714, 112, 36, "HOSTILE", run("foe"));
    pill(r, 1000, 714, 92, 36, "NEXT", run("next"));
    radar.siren = pill(r, 916, 786, 124, 36, "ALERT", run("alert"));
  }

  const MARK = { ours: "M0 -16L14 9H-14Z", foe: "M0 -17L15 0L0 17L-15 0Z", none: "M-12 -12H12V12H-12Z" };
  const NAMES = { ours: "FRIEND", foe: "HOSTILE" };

  function blip(c) {
    const g = press(radar.blips, () => { act.choose(c.id); draw(); });
    g.stem = path(g, "", "stem");
    g.body = mk(g, "g");
    mk(g.body, "circle", { r: 20, class: "arrive" });
    box(g.body, -58, 21, 116, 41, "shade", { rx: 8 });
    g.mark = path(g.body, MARK.none, "mark");
    const label = mk(g.body, "g", { class: "label" });
    type(label, c.name, 0, 27, 15, "", { at: "middle", bold: true });
    g.line = type(label, "", 0, 47, 12, "", { at: "middle" });
    path(g.body, "M-24 -14V-24H-14M14 -24H24V-14M24 14V24H14M-14 24H-24V14", "pick");
    mk(g.body, "circle", { r: 42, class: "hit-area" });
    return g;
  }

  function drawBlips() {
    for (const [id, g] of radar.shown) {
      if (!game.contacts.some((c) => c.id === id)) { g.remove(); radar.shown.delete(id); }
    }
    for (const c of game.contacts) {
      let g = radar.shown.get(c.id);
      if (!g) radar.shown.set(c.id, g = blip(c));
      const dome = game.mode === "dome";
      const [x, y] = dome ? domeAt(c.range, c.bearing, c.rise) : fanAt(c.range, c.bearing);
      put(g.body, "transform", `translate(${round(x)} ${round(y)})` + (c.big ? " scale(1.25)" : ""));
      if (dome) {
        const [fx, fy] = domeAt(c.range * Math.cos(c.rise * Math.PI / 180), c.bearing, 0);
        put(g.stem, "d", c.id === game.pick ? `M${round(x)} ${round(y)}L${round(fx)} ${round(fy)}` : "");
      } else put(g.stem, "d", "");
      put(g, "class", `press blip ${c.mark ?? ""}${c.id === game.pick ? " picked" : ""}`);
      put(g.mark, "d", MARK[c.mark ?? "none"]);
      retype(g.line, c.asked ? "ASKING" : "RANGE " + far(c));
    }
  }

  const pair = (n) => String(Math.floor(n)).padStart(2, "0");
  const short = () => pair(game.clock / 60) + ":" + pair(game.clock % 60);

  function drawRadar() {
    const clock = view === "jump", c = picked();
    put(radar.svg, "class", "scope" + (game.alert ? " alert" : ""));
    aim(radar.svg, [$("radarScreen"), $("monitor")], "0 0 1200 930", clock ? "180 150 840 700" : "84 150 1068 720");
    for (const [el, on] of [[radar.dome, !clock && game.mode === "dome"], [radar.fan, !clock && game.mode === "fan"], [radar.time, clock], [radar.blips, !clock], [radar.side, !(clock && narrow.matches)]]) put(el, "display", on ? "inline" : "none");
    if (clock) drawClock(); else drawBlips();

    retype(radar.mood, game.alert ? "ALERT" : "QUIET");
    const count = (mark) => game.contacts.filter((x) => x.mark === mark).length;
    retype(radar.counts.ours, "OURS " + count("ours"));
    retype(radar.counts.foe, "HOSTILE " + count("foe"));
    retype(radar.counts.none, "NEW " + count(null));
    retype(radar.total, "ALL " + game.contacts.length);
    retype(radar.watch, String(game.watch));
    retype(radar.word, game.word);
    retype(radar.left, game.alert ? short() : "--:--");
    retype(radar.guns, game.alert ? "GUNS ON" : "GUNS OFF");
    const charge = 1 - game.clock / TIME.clock;
    put(radar.column, "y", round(746 - 186 * charge));
    put(radar.column, "height", round(186 * charge));
    [game.phase === "charge" && !held(), game.key !== "out", burning() > 0].forEach((on, i) => put(radar.lamps[i], "class", on ? "lit" : "dark"));
    const sound = game.sections.filter((s) => !s.burning && !s.open).length;
    put(radar.row, "width", 24.4 * sound);
    retype(radar.sound, `HULL ${sound} OF ${game.sections.length}`);
    const stage = game.phase === "watch" ? 0 : game.phase === "charge" ? 1 : 2;
    radar.steps.forEach((el, i) => put(el, "fill-opacity", i <= stage ? 1 : 0.3));
    retype(radar.stage, ["WATCHING", "CHARGING", "READY"][stage]);
    retype(radar.sector, "SECTOR " + (40 + game.watch) + " . GULL ROADS");
    radar.traces.forEach((el, i) => {
      const x = game.contacts[i], w = x ? 90 + 170 * (1 - x.range) : 0;
      put(el, "width", round(w));
      if (x) put(el, "x", round(600 + x.bearing * 11.6 - w / 2));
    });
    retype(radar.name, c ? c.name : "NONE");
    retype(radar.reply, !c ? "" : c.asked ? "..." : c.reply ?? "NOT ASKED");
    retype(radar.speed, c ? "SPEED " + c.speed : "");
    retype(radar.range, c ? "RANGE " + far(c) : "");
    retype(radar.mark, c ? NAMES[c.mark] ?? "UNKNOWN" : "");
    put(radar.pickOurs, "class", "press" + (c?.mark === "ours" ? " picked" : ""));
    put(radar.pickFoe, "class", "press" + (c?.mark === "foe" ? " picked" : ""));
    put(radar.siren, "class", "press" + (game.alert ? " picked" : ""));
  }

  function drawClock() {
    const hundredths = calm.matches ? 0 : game.clock * 100 % 100;
    const text = pair(game.clock / 60) + pair(game.clock % 60) + pair(hundredths);
    radar.digits.forEach((parts, i) => {
      for (const name in parts) put(parts[name], "class", !LIT[text[i]].includes(name) ? "dead" : "adg".includes(name) ? "cap" : "side");
    });
    const charge = 1 - game.clock / TIME.clock;
    radar.gauge.forEach((el, i) => put(el, "class", (i + 1) / 20 <= charge + 1e-6 ? "cap" : "dead"));
    retype(radar.percent, Math.floor(charge * 100) + "%");
    retype(radar.state, game.phase === "lost" ? "LOST" : !game.alert ? "WAITING" : held() ? "HELD: FIRE" : game.phase === "ready" ? "READY" : "RUNNING");
    const todo = game.phase === "lost" ? ["NEW", "WATCH"] : !game.alert ? ["SOUND THE", "ALERT"] : game.phase !== "ready" ? ["HOLD", "OUT"] : game.key === "turned" ? ["PRESS THE", "BUTTON"] : ["TURN THE", "KEY"];
    retype(radar.todo, todo[0]);
    retype(radar.todo2, todo[1]);
  }

  /* ======================== S2: key post ======================== */

  const post = {};
  function buildPost() {
    const svg = sheet($("keyPost"), 520, 900, "Key post: a key with two blue rods and a jump button");
    const defs = mk(svg, "defs");
    gradient(defs, "rod", [[0, "#1c3cc0"], [0.3, "#6aa0ff"], [0.5, "#3c70dc"], [0.8, "#8cc0ff"], [1, "#1c3cc0"]]);
    gradient(defs, "grip", [[0, "#0a0b0e"], [0.35, "#30343c"], [0.6, "#101216"], [1, "#050507"]]);
    gradient(defs, "steel", [[0, "#4c545e"], [0.4, "#9aa4b0"], [1, "#2a3038"]], { x1: 0, y1: 0, x2: 1, y2: 1 });
    path(svg, "M34 0H486L520 34V866L486 900H34L0 866V34Z", "", { fill: "#14171c", stroke: "#343c46", "stroke-width": 4 });
    type(svg, "KEY POST", 40, 40, 18, "", { bold: true }).style.setProperty("color", "#9aa8b8");
    post.beads = Array.from({ length: 6 }, (_, i) => mk(svg, "ellipse", { cx: 310 + i * 32, cy: 50, rx: 13, ry: 16, fill: "#3a1410" }));
    path(svg, "M60 700L120 610H400L460 700Z", "", { fill: "#1e242c", stroke: "#3a4450", "stroke-width": 3 });
    mk(svg, "ellipse", { cx: 260, cy: 652, rx: 92, ry: 30, fill: "#0a0c10", stroke: "url(#steel)", "stroke-width": 12 });
    post.halo = mk(svg, "ellipse", { cx: 260, cy: 652, rx: 60, ry: 17, fill: "#2c58e0" });

    const key = press(svg, run("key"));
    post.body = mk(key, "g", { class: "key-body" });
    box(post.body, 218, 300, 40, 344, "", { fill: "url(#rod)", rx: 16 });
    box(post.body, 262, 300, 36, 270, "", { fill: "url(#rod)", rx: 16 });
    path(post.body, "M250 318V620M288 318V540", "none", { stroke: "#d4e8ff", "stroke-width": 4, opacity: 0.6 });
    path(post.body, "M196 120H320L328 262L304 316H212L188 262Z", "", { fill: "url(#grip)", stroke: "#3c424c", "stroke-width": 3 });
    path(post.body, "M314 126L322 256", "none", { stroke: "#a83020", "stroke-width": 7 });
    path(post.body, "M204 306H312", "none", { stroke: "#98a4b4", "stroke-width": 7 });
    box(post.body, 150, 100, 220, 560, "", { fill: "transparent" });
    path(svg, "M168 652A92 30 0 0 0 352 652L352 690A92 30 0 0 1 168 690Z", "", { fill: "url(#steel)" });

    const button = post.button = press(svg, run("jump"));
    box(button, 130, 762, 260, 92, "", { rx: 14, fill: "#0a0c10", stroke: "#4c545e", "stroke-width": 5 });
    post.face = box(button, 144, 776, 232, 64, "", { rx: 8 });
    post.word = type(button, "JUMP", 260, 793, 30, "", { at: "middle", bold: true });
  }
  function drawPost() {
    put(post.body, "transform", { out: "translate(26 -46) rotate(10 260 640)", in: "rotate(-13 260 640)", turned: "rotate(9 260 640)" }[game.key]);
    put(post.halo, "opacity", game.key === "out" ? 0 : game.key === "in" ? 0.45 : 1);
    const lit = Math.floor(6 * (1 - game.clock / TIME.clock) + 1e-6);
    post.beads.forEach((b, i) => put(b, "fill", i < lit ? (i === 5 ? "#f0c02c" : "#ec3420") : "#3a1410"));
    const armed = game.key === "turned" && game.phase === "ready";
    put(post.face, "fill", armed ? "#d8303c" : "#181014");
    put(post.word, "color", armed ? "#fff0e8" : "#4a3438");
    put(post.button, "class", "press" + (armed ? " blink" : ""));
  }

  /* ======================== S2: position check ======================== */

  const plot = {};
  function buildPlot() {
    /* frame coordinates + (353, 87): the close shots cut the left third, and
       ftl_image08 shows how much */
    const svg = plot.svg = sheet($("plotScreen"), 1290, 840, "Position check after the jump", "plot");
    const defs = mk(svg, "defs");
    box(svg, 0, 0, 1290, 840, "", { fill: "#070708" });
    for (const [id, low, high] of [["ochre", "#7c5f48", "#c49c78"], ["red", "#34101a", "#8c2c3c"]]) {
      const bars = mk(defs, "pattern", { id: "bars-" + id, width: 8, height: 6, patternUnits: "userSpaceOnUse" });
      box(bars, 0, 0, 8, 6, "", { fill: low });
      box(bars, 0, 0, 8, 3.4, "", { fill: high });
    }

    /* head: five tabs, an ochre band, blue slats */
    ["COURSE", "DRIFT", "SPEED", "STARS", "STORES"].forEach((t, i) => {
      path(svg, `M${201 + i * 200} 46V97H${388 + i * 200}V46`, "b", { "stroke-width": 4 });
      type(svg, t, 294 + i * 200, 56, 26, "pale", { at: "middle", bold: true });
    });
    path(svg, "M168 101H1206L1190 124H186Z", "", { fill: "url(#bars-ochre)" });
    plot.shift = type(svg, "", 1166, 105, 15, "pale", { at: "end", bold: true });
    path(svg, "M1222 101H1290M1212 119H1290M0 101H152M0 119H164", "none", { stroke: "#7cc8d8", "stroke-width": 7 });
    path(svg, "M711 124V840", "r", { "stroke-width": 4, opacity: 0.7 });

    /* left: the sum of the jump, three keys, the last hop, sight errors */
    path(svg, "M200 150H372V172H200Z", "", { fill: "url(#bars-ochre)" });
    type(svg, "WATCH SHEET", 286, 154, 13, "", { at: "middle", bold: true }).style.setProperty("color", "#140c08");
    path(svg, "M120 184H402V236H120Z", "none", { stroke: "#78a8b8", "stroke-width": 3 });
    plot.sheet = type(svg, "", 136, 200, 20, "pale");
    [["HULL SOUND", 0], ["CREW LOST", 1], ["HITS TAKEN", 2], ["MISJUDGED", 3]].forEach(([t, i]) => type(svg, t, 440, 163 + i * 19, 13, "pale"));
    plot.sums = [0, 1, 2, 3].map((i) => type(svg, "", 672, 163 + i * 19, 13, "pale", { at: "end" }));
    type(svg, "THE LAST HOP", 440, 242, 12, "pale");
    path(svg, "M0 277H688M0 448H688M0 620H688", "r", { "stroke-width": 1.5, opacity: 0.6 });
    for (const y of [277, 448, 620]) {
      mk(svg, "circle", { cx: 688, cy: y, r: 6, fill: "#6c2430" });
      type(svg, "LINE " + (y - 100), 676, y - 20, 10, "red", { at: "end" });
    }
    [["NEAR", 300, 145], ["FAR", 508, 73], ["ORB/PT", 598, 80]].forEach(([t, x, w]) => {
      box(svg, x, 294, w, 40, "", { rx: 18, fill: "url(#bars-red)", opacity: 0.8 });
      type(svg, t, x + w / 2, 306, 15, "ochre", { at: "middle", bold: true });
    });
    path(svg, "M0 520C140 520 330 490 436 458C460 470 450 510 0 600M436 458C480 440 470 420 330 440", "r", { "stroke-width": 3 });
    path(svg, "M150 390C250 420 350 450 428 482", "b", { "stroke-width": 4, "stroke-dasharray": "9 7" });
    path(svg, "M446 500C520 520 570 560 612 596M684 340C700 348 706 352 710 354M330 244C420 250 500 268 556 286", "o", { "stroke-width": 2.5, "stroke-dasharray": "7 5" });
    for (const [x, y, r] of [[440, 493, 13], [436, 458, 7], [352, 480, 6]]) mk(svg, "circle", { cx: x, cy: y, r, fill: "#a04050" });
    type(svg, "LEFT HERE", 480, 528, 12, "red");
    path(svg, "M100 618H472L496 646H100Z", "", { fill: "url(#bars-red)" });
    type(svg, "NEXT JUMP", 290, 623, 18, "pale", { at: "middle", bold: true });
    plot.words = [["DRIVE", 696], ["CREW", 754], ["FUEL", 812]].map(([t, y]) => { type(svg, t, 100, y - 6, 24, "pale", { bold: true }); return type(svg, "", 262, y - 6, 24, "pale", { bold: true }); });
    type(svg, "SIGHT ERROR CONTROL", 466, 664, 12, "pale");
    path(svg, "M463 840V684H691V840", "none", { stroke: "#78a8b8", "stroke-width": 4 });
    plot.errors = MARKS.map((name, i) => {
      type(svg, name, 474, 704 + i * 42, 12, "red");
      box(svg, 566, 694 + i * 42, 114, 28, "r", { "stroke-width": 3 });
      return type(svg, "", 623, 701 + i * 42, 15, "red", { at: "middle" });
    });

    /* right: the plotter */
    type(svg, "POSITION CHECK", 735, 126, 14, "red");
    path(svg, "M730 640V160L744 146H1290", "o", { "stroke-width": 4 });
    path(svg, "M730 160V640", "none", { stroke: "#070708", "stroke-width": 5, "stroke-dasharray": "3 4" });
    path(svg, "M728 644H1290", "o", { "stroke-width": 5 });
    path(svg, "M878 146V179H1290", "b", { "stroke-width": 3 });
    path(svg, "M914 148H1078V171H914Z", "", { fill: "url(#bars-ochre)" });
    type(svg, "WHERE ARE WE", 996, 153, 12, "", { at: "middle", bold: true }).style.setProperty("color", "#140c08");
    plot.notes = [0, 1, 2].map((i) => type(svg, "", 748, 196 + i * 12, 9, "red"));

    const clip = mk(defs, "clipPath", { id: "field" });
    box(clip, 734, 182, 556, 458, "");
    const field = mk(svg, "g", { "clip-path": "url(#field)" });

    /* wide plot: orbits traced over ftl_image051 */
    const far = mk(field, "g", { class: "far" });
    const orbit = (cx, cy, rx, ry, turn, stroke, w) => mk(far, "ellipse", { cx, cy, rx, ry, transform: `rotate(${turn} ${cx} ${cy})`, fill: "none", stroke, "stroke-width": w });
    path(far, "M730 372C820 336 940 288 1053 252C1120 232 1190 218 1290 206", "r", { "stroke-width": 2.6 });
    orbit(953, 472, 235, 82, -25, "#3c2820", 2);
    orbit(983, 444, 188, 53, -23.4, "#a83c50", 2.6);
    orbit(999, 405, 100, 30, -9, "#a0604a", 2.6);
    path(far, "M1080 262C1060 300 1120 306 1230 294C1280 280 1290 250 1290 230", "none", { stroke: "#3c2820", "stroke-width": 2 });
    path(far, "M973 184L748 332M1143 345L1290 240M1038 485L1290 520", "b", { "stroke-width": 4, "stroke-dasharray": "14 9" });
    path(far, "M729 230L828 302M729 289C830 300 910 330 1016 374", "b", { "stroke-width": 4, "stroke-dasharray": "7 6" });
    for (const [x, y] of [[1089, 242], [821, 487]]) mk(far, "circle", { cx: x, cy: y, r: 11, fill: "#7c4038", stroke: "#70a850", "stroke-width": 4 });
    for (const [x, y] of [[739, 337], [1126, 355], [1023, 485], [838, 533]]) {
      box(far, x - 5, y - 10, 9, 20, "", { fill: "#50a068" });
      path(far, `M${x - 2} ${y - 15}H${x + 9}V${y + 15}H${x - 2}`, "o", { "stroke-width": 3 });
    }
    mk(far, "circle", { cx: 1016, cy: 374, r: 9, fill: "#c06068" });
    path(far, "M1009 344L1023 358M1023 344L1009 358", "o", { "stroke-width": 5 });
    type(far, "RUN 512", 952, 522, 11, "red");

    /* close plot: orbits traced over ftl_image071 */
    const near = mk(field, "g", { class: "near" });
    path(near, "M728 482C860 412 1010 356 1160 344C1238 342 1262 368 1216 421C1160 478 1060 530 940 566C860 594 790 612 728 617", "r", { "stroke-width": 5 });
    path(near, "M1193 416C1100 410 970 414 930 440C900 470 990 508 1190 540", "r", { "stroke-width": 2.5 });
    path(near, "M730 236C850 258 1030 310 1198 411", "o", { "stroke-width": 3, "stroke-dasharray": "13 6" });
    path(near, "M730 184C940 190 1160 200 1290 212", "o", { "stroke-width": 3.5, "stroke-dasharray": "16 8" });
    mk(near, "circle", { cx: 1216, cy: 421, r: 25, fill: "#501824", stroke: "#a84050", "stroke-width": 5 });
    path(near, "M1206 409L1226 433M1226 409L1206 433", "o", { "stroke-width": 7 });
    plot.sights = [[764, 588], [1112, 606], [1132, 288]].map(([x, y], i) => {
      const g = mk(near, "g");
      path(g, `M${x} ${y}L858 418`, "b", { "stroke-width": 4, "stroke-dasharray": "14 9" });
      box(g, x - 6, y - 6, 12, 12, "", { fill: "#50a068" });
      type(g, MARKS[i], x + 16, y - 7, 13, "pale");
      return g;
    });
    path(near, "M782 424H938", "none", { stroke: "#d8e8f4", "stroke-width": 4 });
    plot.ship = path(near, "M858 384L896 452H820ZM858 412L842 440H874Z", "", { fill: "#c4485c", "fill-rule": "evenodd" });
    type(near, "FULMAR 12", 858, 360, 17, "pale", { at: "middle", bold: true });

    mk(svg, "rect", { x: 966, y: 582, width: 24, height: 31, fill: "#a02c34", stroke: "#78a8c8", "stroke-width": 4 });

    /* below: how far off we are, in our own words */
    plot.weight = type(svg, "", 722, 658, 12, "pale", { bold: true });
    [["TIME TO MARK", 683], ["ROAD TO MARK", 712], ["OFF BY", 746]].forEach(([t, y]) => type(svg, t, 724, y, 17, "red"));
    plot.values = [box(svg, 915, 676, 210, 30, "none", { stroke: "#78a8b8", "stroke-width": 3 }), box(svg, 915, 708, 210, 30, "none", { stroke: "#78a8b8", "stroke-width": 3 })] && [683, 714, 746].map((y) => type(svg, "", 1112, y, 16, "red", { at: "end" }));
    box(svg, 724, 786, 214, 26, "", { fill: "#1c3440" });
    plot.gauge = box(svg, 724, 786, 214, 26, "", { fill: "#8cc8dc" });
    plot.verdict = type(svg, "", 1262, 790, 20, "pale", { at: "end", bold: true });
    ["ONE", "TWO", "THREE"].forEach((t, i) => type(svg, t, 1262, 676 + i * 30, 16, "pale", { at: "end" }));
    plot.ticks = [0, 1, 2].map((i) => box(svg, 1160, 676 + i * 30, 18, 16, "", { stroke: "#9cd0ec", "stroke-width": 3 }));
  }
  function drawPlot() {
    const close = game.zoom === 1, done = game.phase === "done", t = game.tally;
    put(plot.svg, "class", "plot" + (close ? " zoomed" : ""));
    aim(plot.svg, [$("plotScreen"), $("plotter")], "0 0 1290 840", "716 118 574 722");
    retype(plot.shift, "WATCH " + game.watch + "  SECTOR " + (41 + game.watch));
    retype(plot.sheet, "FULMAR 12");
    [game.sections.filter((s) => !s.burning && !s.open).length, t.lost, t.hits, t.wrong].forEach((n, i) => retype(plot.sums[i], String(n)));
    ["SPENT", String(game.sections.reduce((n, s) => n + s.crew, 0)), "HALF"].forEach((w, i) => retype(plot.words[i], w));
    MARKS.forEach((_, i) => {
      put(plot.sights[i], "display", i < game.sights ? "inline" : "none");
      retype(plot.errors[i], i < game.sights ? ["0.02", "0.05", "0.01"][i] : "--");
      put(plot.ticks[i], "fill", i < game.sights ? "#9cd0ec" : "none");
    });
    put(plot.ship, "class", done ? "" : "blink");
    [close ? "SHIP FOUND" : "LOOKING FOR THE SHIP", `SIGHTS TAKEN ${game.sights} OF 3`, done ? "CONFIRMED" : "NOT CONFIRMED"].forEach((w, i) => retype(plot.notes[i], w));
    retype(plot.weight, "SHIP WEIGHT HOLDS 0.98");
    [close ? "00:41" : "--", close ? "7.2" : "--", game.sights === 3 ? "0.08" : "--"].forEach((w, i) => retype(plot.values[i], w));
    put(plot.gauge, "width", round(214 * game.zoom));
    retype(plot.verdict, done ? "CONFIRMED" : close ? "CHECK" : "SEARCH");
  }

  /* ======================== S3: damage board ======================== */

  const board = {};
  const BOARD = { w: 1640, h: 1010 };
  function buildBoard() {
    const svg = board.svg = sheet($("boardScreen"), BOARD.w, BOARD.h, "Damage board: outline of the ship in ten sections");
    box(svg, 0, 0, BOARD.w, BOARD.h, "", { fill: "#080903" });
    box(svg, 0, 22, BOARD.w, 24, "", { fill: "#4a3c2a" });
    box(svg, 776, 62, 728, 470, "wire");
    box(svg, 784, 70, 712, 454, "wire faint");
    const pick = seeded(41);
    const { side, long, plan } = HULL;
    const at = (list, i, f) => list[i] + (list[i + 1] - list[i]) * f;
    const edge = (h, list) => list.map((y, i) => [h.x + i * h.w, y]);

    path(svg, line([...edge(side, side.top), ...edge(side, side.low).reverse()], "Z"), "wire");
    path(svg, line([...edge(long, long.top), ...edge(long, long.low).reverse()], "Z"), "wire");
    const upper = plan.half.map((h) => plan.y - h), lower = plan.half.map((h) => plan.y + h);
    path(svg, line([...edge(plan, upper), ...edge(plan, lower).reverse()], "Z"), "wire");
    /* the spine runs through the plan and ends in a round nose */
    path(svg, `M60 ${plan.y - 26}H1440A26 26 0 0 1 1440 ${plan.y + 26}H60M60 ${plan.y - 38}H1380M60 ${plan.y + 38}H1380`, "wire");
    path(svg, line([[side.x, 222], ...[1, 2, 3, 4, 5, 6].map((i) => [side.x + i * side.w, side.top[i] + 34]), [side.x + 6 * side.w, 268], [side.x, 268]], "Z"), "bay");

    /* bulkheads: thin upright cells of uneven depth, as on the board of the film */
    let thin = "", thick = "";
    for (let i = 0; i < 10; i++) {
      for (const h of [side, long]) {
        const x = h.x + i * h.w, floor = h === side ? 276 : 330;
        thick += `M${x} ${h.top[i]}V${h.low[i]}`;
        for (const f of [0.3, 0.52, 0.76]) {
          const top = at(h.top, i, f), low = at(h.low, i, f);
          thin += `M${round(x + h.w * f)} ${round(top)}V${round(pick() < 0.45 ? low : top + (low - top) * (0.5 + pick() * 0.4))}`;
        }
        thin += `M${x} ${floor}H${x + h.w}`;
        /* decks: short floors between two bulkheads */
        for (const [a, b] of [[0, 0.3], [0.3, 0.52], [0.52, 0.76], [0.76, 1]]) {
          const top = Math.max(at(h.top, i, a), at(h.top, i, b)), low = Math.min(at(h.low, i, a), at(h.low, i, b));
          for (const n of [0.24, 0.62, 0.86]) if (pick() < 0.42) thin += `M${round(x + h.w * a)} ${round(top + (low - top) * (n + pick() * 0.1))}H${round(x + h.w * b)}`;
        }
      }
      const x = plan.x + i * plan.w;
      for (const s of [-1, 1]) {
        thick += `M${x} ${plan.y + s * 38}V${plan.y + s * plan.half[i]}`;
        for (const f of [0.2, 0.38, 0.56, 0.72, 0.88]) {
          const reach = at(plan.half, i, f), from = 38 + (pick() < 0.4 ? (reach - 38) * pick() * 0.5 : 0);
          thin += `M${round(x + plan.w * f)} ${round(plan.y + s * from)}V${round(plan.y + s * reach)}`;
        }
        const row = 38 + (Math.min(plan.half[i], plan.half[i + 1]) - 38) * 0.45;
        for (const [a, b] of [[0, 0.2], [0.2, 0.56], [0.56, 0.72], [0.72, 1]]) {
          const reach = Math.min(at(plan.half, i, a), at(plan.half, i, b));
          for (const n of [0.25, 0.62, 0.84]) if (reach > 60 && pick() < 0.5) thin += `M${round(x + plan.w * a)} ${round(plan.y + s * (38 + (reach - 38) * (n + pick() * 0.08)))}H${round(x + plan.w * b)}`;
        }
        if (row > 42) thin += `M${x} ${round(plan.y + s * row)}H${x + plan.w}`;
      }
      if (i % 2) thin += `M${x + 24} ${plan.y - 12}H${x + 100}V${plan.y + 12}H${x + 24}Z`;
    }
    path(svg, thin, "wire faint");
    /* side: portholes with round heads along the lit band; double keel */
    for (let i = 1; i < 6; i++) {
      const x = side.x + i * side.w;
      box(svg, x - 6, 214, 12, 34, "", { fill: "#080903", stroke: "#6a5a34", "stroke-width": 2 });
      mk(svg, "circle", { cx: x, cy: 206, r: 7, fill: "#080903", stroke: "#6a5a34", "stroke-width": 2 });
    }
    path(svg, line(edge(side, side.low.map((y) => y - 10))) + line(edge(long, long.low.map((y) => y - 9))), "wire faint");
    /* plan: two double bulkheads and the collars where they cross the spine */
    for (const i of [3, 7]) {
      const x = plan.x + i * plan.w, reach = plan.half[i] - 6;
      path(svg, `M${x - 13} ${plan.y - reach}V${plan.y + reach}M${x + 13} ${plan.y - reach}V${plan.y + reach}`, "wire", { "stroke-width": 7, opacity: 0.6 });
      box(svg, x - 36, plan.y - 58, 72, 116, "wire", { rx: 22, "stroke-width": 7, style: "fill:#080903" });
      box(svg, x - 22, plan.y - 42, 44, 84, "wire", { rx: 12 });
      path(svg, `M${x - 22} ${plan.y - 14}H${x + 22}M${x - 22} ${plan.y + 14}H${x + 22}`, "wire");
    }
    path(svg, thick, "wire");
    type(svg, "FULMAR 12  FROM THE SIDE", 40, 66, 13, "ochre-ink").style.setProperty("color", "#8a7644");
    type(svg, "KEEL AND DECKS", 804, 90, 13).style.setProperty("color", "#8a7644");
    type(svg, "FROM ABOVE", 40, 556, 13).style.setProperty("color", "#8a7644");
    board.title = type(svg, "", 40, 462, 24, "", { bold: true });
    board.title.style.setProperty("color", "#d8c07c");
    board.line = type(svg, "", 40, 502, 17);
    board.line.style.setProperty("color", "#b09a5c");

    board.zones = SECTIONS.map((name, i) => {
      const g = press(svg, () => { act.zone(i); draw(); });
      const xs = side.x + i * side.w, xl = long.x + i * long.w, xp = plan.x + i * plan.w;
      box(g, xs, 96, side.w, 270, "edge");
      box(g, xl, 120, long.w, 360, "edge");
      box(g, xp, plan.y - 200, plan.w, 400, "edge");
      box(g, 1534, 90 + i * 86, 78, 70, "edge");
      box(g, 1534, 90 + i * 86, 78, 70, "wire");
      const lights = mk(g, "g", { class: "lights" });
      const lamp = (x, y) => {
        mk(lights, "ellipse", { cx: round(x), cy: round(y), rx: 18, ry: 15, class: "glow" });
        mk(lights, "ellipse", { cx: round(x), cy: round(y), rx: 11, ry: 9, class: "lamp" });
      };
      for (const f of [0.26, 0.76]) {
        lamp(xs + side.w * f, at(side.top, i, f) - 24);
        lamp(xs + side.w * f, 288);
        lamp(xl + long.w * f, 286);
        lamp(xp + plan.w * f, plan.y - 54);
        lamp(xp + plan.w * f, plan.y + 54);
      }
      lamp(xs + side.w * 0.5, at(side.low, i, 0.5) + 20);
      lamp(xl + long.w * 0.5, at(long.top, i, 0.5) - 26);
      lamp(xl + long.w * 0.5, 452 - (i % 3 ? 0 : 14));
      lamp(xp + plan.w * 0.5, plan.y);
      for (const s of [-1, 1]) {
        const reach = Math.min(plan.half[i], plan.half[i + 1]);
        if (reach > 112) for (const f of [0.3, 0.64]) lamp(xp + plan.w * f, plan.y + s * (reach * 0.72));
      }
      lamp(1590, 125 + i * 86);
      type(g, String(i + 1), 1558, 116 + i * 86, 18, "", { at: "middle", bold: true }).style.setProperty("color", "#b09a5c");
      return g;
    });
  }
  function drawBoard() {
    const s = game.sections[game.section];
    game.sections.forEach((x, i) => put(board.zones[i], "class", `press zone ${x.open ? "open" : x.burning ? "fire" : "sound"}${i === game.section ? " picked" : ""}`));
    retype(board.title, `${game.section + 1}  ${s.name}`);
    retype(board.line, `${s.open ? "OPEN TO SPACE" : s.burning ? "ON FIRE" : "SOUND"}  -  ${s.clearing ? "CREW LEAVING" : s.crew ? s.crew + " INSIDE" : "NOBODY INSIDE"}`);
    /* narrow screens look at the plan around the chosen section */
    aim(board.svg, [$("boardScreen")], `0 0 ${BOARD.w} ${BOARD.h}`, `${Math.max(0, Math.min(790, HULL.plan.x + (game.section + 0.5) * HULL.plan.w - 360))} 430 720 580`);
    drawPlate(s);
  }

  const plate = {};
  function buildPlate() {
    const svg = sheet($("ventPlate"), 1080, 620, "Venting plate: warning, key and section number");
    const defs = mk(svg, "defs");
    gradient(defs, "brushed", [[0, "#5a5650"], [0.4, "#8c867c"], [0.7, "#66615a"], [1, "#45413c"]], { x1: 0, y1: 0, x2: 1, y2: 1 });
    box(svg, 0, 0, 1080, 620, "", { fill: "url(#brushed)", rx: 8 });
    /* own border: red and steel chevrons that point at the lock */
    let red = "";
    for (let i = 0; i < 9; i++) {
      const lean = i < 4 ? 26 : i > 4 ? -26 : 0, x = 14 + i * 118;
      for (const y of [10, 574]) red += `M${x} ${y}H${x + 92}L${x + (lean ? 92 + lean : 66)} ${y + 36}H${x + (lean || 26)}Z`;
    }
    path(svg, red, "", { fill: "#8c2018" });
    for (const x of [10, 1034]) box(svg, x, 56, 36, 508, "", { fill: "#8c2018" });
    box(svg, 64, 70, 330, 480, "", { fill: "#8a8478", stroke: "#c4beb2", "stroke-width": 6, rx: 22 });
    box(svg, 80, 130, 298, 84, "", { fill: "#7c1410" });
    type(svg, "WARNING", 229, 152, 40, "", { at: "middle", bold: true }).style.setProperty("color", "#d8cfc0");
    ["OPENS THE", "SECTION", "TO SPACE"].forEach((t, i) => type(svg, t, 229, 268 + i * 72, 34, "", { at: "middle", bold: true }).style.setProperty("color", "#141210"));

    box(svg, 424, 70, 320, 480, "", { fill: "#1c1814", stroke: "#c4beb2", "stroke-width": 6, rx: 22 });
    mk(svg, "circle", { cx: 584, cy: 300, r: 108, fill: "#0c0a08", stroke: "#8c867c", "stroke-width": 14 });
    type(svg, "SHUT", 584, 118, 24, "", { at: "middle", bold: true }).style.setProperty("color", "#c4beb2");
    type(svg, "OPEN", 584, 470, 24, "", { at: "middle", bold: true }).style.setProperty("color", "#e07060");
    const turn = press(svg, run("vent"));
    plate.key = mk(turn, "g", { class: "key-body" });
    mk(plate.key, "circle", { cx: 584, cy: 300, r: 78, fill: "#2c1814", stroke: "#50342c", "stroke-width": 8 });
    path(plate.key, "M562 206H606L614 300L606 394H562L554 300Z", "", { fill: "#502018", stroke: "#a0483c", "stroke-width": 5 });
    path(plate.key, "M584 214V262", "none", { stroke: "#f0e4d8", "stroke-width": 9 });
    mk(turn, "circle", { cx: 584, cy: 300, r: 116, fill: "transparent" });

    box(svg, 774, 70, 242, 480, "", { fill: "#24221e", stroke: "#6c665c", "stroke-width": 6, rx: 22 });
    type(svg, "SECTION", 895, 96, 22, "", { at: "middle", bold: true }).style.setProperty("color", "#c4beb2");
    box(svg, 810, 140, 170, 130, "", { fill: "#0a0a08", rx: 8 });
    plate.number = type(svg, "", 895, 164, 82, "", { at: "middle", bold: true });
    [["fore", 300, "M895 322L930 368H860Z"], ["aft", 420, "M895 508L930 462H860Z"]].forEach(([id, y, arrow]) => {
      const g = press(svg, run(id));
      box(g, 810, y, 170, 106, "", { fill: "#0c0c0c", stroke: "#3c3a36", "stroke-width": 6, rx: 10 });
      path(g, arrow, "", { fill: "#d8cfc0", transform: `translate(0 ${id === "fore" ? 8 : -12})` });
    });
  }
  function drawPlate(s) {
    put(plate.key, "transform", s.open ? "rotate(180 584 300)" : "");
    retype(plate.number, String(game.section + 1));
    put(plate.number, "color", s.open ? "#6c665c" : s.burning ? "#f05038" : "#cce078");
  }

  /* ======================== S4: walls between computers ======================== */

  const walls = {};
  function buildWalls() {
    /* thumbnail coordinates + 185: it cuts the first column */
    const svg = walls.svg = sheet($("wallScreen"), 900, 720, "Walls between the computers, with a warning in the middle", "net");
    box(svg, -46, 0, 900, 720, "", { fill: "#03031a" });
    const names = [["DOORS", "LAMPS", "PUMPS", "AIR", "HEAT", "WATER"], ["HELM", "TRIM", "GYROS", "STARS", "CHARTS", "TIDES"], ["GUNS", "SHELLS", "RANGES", "HOISTS", "CREW", "STORES"], ["RADAR", "RADIO", "LAMPS B", "WORDS", "DECKS", "LIFTS"], ["DRIVE", "SUMS", "FUEL", "CLOCK", "KEY", "SPARES"]];
    let wires = "";
    for (const y of [103, 143, 484, 520, 594]) wires += `M-46 ${y}H854`;
    for (let c = 0; c < WALLS; c++) wires += `M${36 + 178 * c} 160V178M${-4 + 178 * c} 198V178H${76 + 178 * c}V198M${36 + 178 * c} 455V468M${10 + 178 * c} 538V555`;
    path(svg, wires, "wire-net");
    walls.columns = names.map((list, c) => {
      const g = mk(svg, "g"), x = 36 + 178 * c, way = 113 + 178 * c;
      path(g, c % 2 ? `M${way} 0V720` : `M${way} 0V162H${way - 92}V240M${way} 440V547H${way + 92}V569H${way}V720`, "way");
      path(g, `M${x - 38} 45H${way}V76H${x - 38}Z`, "way-tab");
      type(g, "WALL", x, 6, 14, "head", { at: "middle", bold: true });
      type(g, String(c + 1), x, 25, 14, "head", { at: "middle", bold: true });
      g.state = type(g, "", x + 18, 54, 12, "head", { at: "middle", bold: true });
      const cells = [[x - 72, 87, 132], [x - 72, 127, 132], [x - 66, 198, 132], [x - 60, 468, 132], [x - 72, 504, 132], [x - 52, 578, 132]];
      if (!c) { cells.push([x - 72, 268, 116], [x - 72, 322, 116], [x - 72, 376, 116]); list.push("VALVES", "TANKS", "BILGE"); }
      cells.forEach(([cx, cy, w], i) => {
        box(g, cx, cy, w, 33, "cell");
        type(g, list[i], cx + 10, cy + 10, 13, "head", { bold: true });
      });
      return g;
    });
    const sign = press(svg, run("link"));
    walls.sign = sign;
    path(sign, "M248 218H772L818 264V414L772 460H248L203 414V264Z", "sign");
    path(sign, "M207 263H814M207 409H814", "sign-rule");
    walls.small = type(sign, "", 510, 298, 13, "red-ink", { at: "middle" });
    walls.big = type(sign, "", 510, 328, 27, "white-ink", { at: "middle", wide: 0.64, gap: 0.27 });
    walls.count = type(sign, "", 780, 424, 11, "white-ink", { at: "end" });
    box(svg, -46, 666, 900, 54, "", { fill: "#081c30" });
    type(svg, "SUMS FOR THE JUMP", 410, 674, 14, "head", { at: "middle", bold: true });
    box(svg, -20, 698, 860, 18, "", { fill: "#04101c", stroke: "#3c6c80", "stroke-width": 2 });
    const defs = mk(svg, "defs");
    const teeth = mk(defs, "pattern", { id: "teeth", width: 7, height: 18, patternUnits: "userSpaceOnUse" });
    box(teeth, 0, 0, 5, 18, "", { fill: "#7cd0dc" });
    walls.bar = box(svg, -18, 700, 0, 14, "", { fill: "url(#teeth)" });
  }
  function drawWalls() {
    const charge = 1 - game.clock / TIME.clock, open = game.linked, over = game.fallen === WALLS;
    put(walls.svg, "class", "net" + (open ? " linked" : ""));
    walls.columns.forEach((g, c) => {
      const state = c < game.fallen ? "down" : open && c === game.fallen && c ? "next" : "";
      put(g, "class", "column " + state);
      retype(g.state, state === "down" ? "DOWN" : "HOLDS");
    });
    put(walls.sign, "class", "press" + (open && game.fallen ? " alarm" : ""));
    retype(walls.small, open ? "LOOK AT THE WALLS" : over ? "NO WALL IS LEFT" : "COMPUTERS APART");
    retype(walls.big, open ? (game.fallen ? "STRANGER IN THE LINES" : "COMPUTERS LINKED") : over ? "LINK CLOSED" : "NO LINK");
    retype(walls.count, `${WALLS - game.fallen} OF ${WALLS} WALLS`);
    put(walls.bar, "width", round(856 * charge));
    aim(walls.svg, [$("wallScreen"), $("wallMonitor")], "-46 0 900 720", "150 0 700 720");
  }

  /* ======================== page ======================== */

  let view = "radar", paused = false, audio = null, loud = false;
  const VIEWS = ["radar", "jump", "damage", "walls"];
  const plotting = () => game.phase === "fix" || game.phase === "done";

  function open(name) {
    view = name;
    if (name === "damage" && !game.sections[game.section].burning && !game.sections[game.section].open) {
      const first = game.sections.findIndex((s) => s.burning);
      if (first >= 0) game.section = first;
    }
    changed = true;
    draw();
  }

  function draw() {
    if (view === "damage") drawBoard();
    else if (view === "walls") drawWalls();
    else if (view === "jump" && plotting()) drawPlot();
    else {
      drawRadar();
      if (view === "jump") drawPost();
    }
    drawPage();
  }

  function drawPage() {
    const plotted = view === "jump" && plotting(), c = picked(), s = game.sections[game.section];
    put($("view-screen"), "hidden", view === "damage" || view === "walls");
    put($("view-damage"), "hidden", view !== "damage");
    put($("view-walls"), "hidden", view !== "walls");
    put($("monitor"), "hidden", plotted);
    put($("plotter"), "hidden", !plotted);
    put($("keyPost"), "hidden", view !== "jump" || plotted);
    for (const v of VIEWS) {
      put($("tab-" + v), "aria-selected", String(v === view));
      put($("keys-" + v), "hidden", v !== view);
    }
    const fresh = game.contacts.filter((x) => !x.mark).length;
    put($("badge-radar"), "text", fresh ? fresh + " new" : "");
    put($("badge-jump"), "text", plotted ? "" : game.phase === "fix" ? "check" : game.phase === "ready" ? "ready" : game.phase === "charge" ? short() + (held() ? " held" : "") : "");
    put($("badge-damage"), "text", burning() ? burning() + (burning() > 1 ? " fires" : " fire") : "");
    put($("badge-walls"), "text", game.linked ? "linked" : "");

    const live = running(), idle = !c || !live;
    for (const [id, off] of [["prev", idle], ["next", idle], ["ask", idle], ["ours", idle], ["foe", idle], ["alert", !(game.phase === "watch" || (game.phase === "done" && game.alert))],
      ["key", !live || game.key === "turned"], ["jump", !live || game.key !== "turned"], ["sight", game.phase !== "fix" || game.sights === 3], ["confirm", game.phase !== "fix" || game.sights < 3],
      ["clear", !s.crew || s.open || s.clearing > 0], ["vent", !s.open && !s.burning], ["link", game.phase !== "charge" || game.fallen === WALLS]]) put($(id), "disabled", off);
    for (const id of ["key", "jump"]) put($(id), "hidden", plotted);
    for (const id of ["sight", "confirm"]) put($(id), "hidden", !plotted);
    put($("mode"), "text", game.mode === "dome" ? "V Flat view" : "V Dome view");
    put($("alert"), "text", game.phase === "done" ? "A Stand down" : "A Sound the alert");
    put($("alert"), "aria-pressed", String(game.alert));
    put($("key"), "text", game.key === "out" ? "K Put the key in" : "K Turn the key");
    put($("vent"), "text", s.open ? "K Turn the key back" : "K Turn the venting key");
    put($("vent"), "aria-pressed", String(s.open));
    put($("link"), "text", game.linked ? "L Cut the link" : "L Link the computers");
    put($("link"), "aria-pressed", String(game.linked));
    put($("pause"), "aria-pressed", String(paused));
    put($("card"), "text", view === "damage" ? tellSection(s)
      : view === "walls" ? `${WALLS - game.fallen} of ${WALLS} walls stand. Computers ${game.linked ? "linked" : "apart"}. Clock ${short()}.`
      : view === "jump" ? (plotted ? `Sights: ${game.sights} of 3.` : `Clock ${short()}. Key ${game.key}.`)
      : c ? `${c.name}: range ${far(c)}, speed ${c.speed}, answer ${c.asked ? "awaited" : c.reply ?? "not asked"}, ${c.mark ? NAMES[c.mark].toLowerCase() : "unknown"}. Today's word: ${game.word}.` : "No contacts.");
  }

  /* One white-out, shorter than a blink of the lamps; none with reduced motion. */
  function leap() {
    if (calm.matches) return;
    document.body.setAttribute("class", "leap");
    setTimeout(() => document.body.setAttribute("class", ""), 1200);
  }

  /* Own synthesis, off by default. */
  const TONES = { contact: [[880, 0, .09], [1180, .1, .09]], ask: [[1400, 0, .06]], alert: [[392, 0, .32], [294, .36, .32], [392, .72, .32], [294, 1.08, .32]], hit: [[62, 0, .5], [47, .08, .7]], gone: [[520, 0, .08], [260, .09, .16]], ready: [[660, 0, .14], [990, .16, .3]], key: [[180, 0, .05], [140, .07, .08]], vent: [[110, 0, .6]], jump: [[70, 0, .9], [140, .2, .8], [560, .5, .6]] };
  noise = (name) => {
    if (!loud) return;
    for (const [hz, wait, long] of TONES[name]) {
      const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + wait;
      osc.type = hz < 200 ? "sawtooth" : "square";
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.05, at);
      gain.gain.exponentialRampToValueAtTime(0.0005, at + long);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + long);
    }
  };
  function sound() {
    loud = !loud;
    if (loud) { audio ??= new window.AudioContext(); audio.resume(); }
    put($("sound"), "aria-pressed", String(loud));
    put($("sound"), "text", loud ? "M Sound on" : "M Sound off");
  }

  const commands = {
    prev: () => act.turn(-1), next: () => act.turn(1), ask: act.ask, ours: () => act.mark("ours"), foe: () => act.mark("foe"), mode: act.mode, alert: act.alert,
    key: act.key, jump: act.jump, sight: act.sight, confirm: act.confirm, again: act.again,
    aft: () => act.section(-1), fore: () => act.section(1), clear: act.clear, vent: act.vent, link: act.link,
    pause: () => { paused = !paused; voice(paused ? "Paused. The clock and the contacts stand still." : "The watch goes on."); }, sound,
  };
  function run(id) { return () => { commands[id](); draw(); }; }

  const EVERYWHERE = { n: "again", a: "alert", p: "pause", m: "sound" };
  const KEYS = {
    radar: { ArrowLeft: "prev", ArrowRight: "next", q: "ask", f: "ours", h: "foe", v: "mode" },
    jump: { k: "key", j: "jump", s: "sight", Enter: "confirm" },
    damage: { ArrowLeft: "aft", ArrowRight: "fore", c: "clear", k: "vent" },
    walls: { l: "link" },
  };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter" && e.target.closest?.("button, a")) return;       /* the control answers by itself */
    const name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (VIEWS[Number(name) - 1]) return open(VIEWS[Number(name) - 1]);
    const id = KEYS[view][name] ?? EVERYWHERE[name];
    if (!id || (e.repeat && !name.startsWith("Arrow"))) return;
    e.preventDefault();
    run(id)();
  });
  for (const id in commands) $(id).addEventListener("click", run(id));
  for (const v of VIEWS) $("tab-" + v).addEventListener("click", () => open(v));
  narrow.addEventListener("change", () => draw());

  voice = (text) => { $("say").textContent = text; };
  buildRadar();
  buildPost();
  buildPlot();
  buildBoard();
  buildPlate();
  buildWalls();
  begin();
  draw();

  /* Contacts move slowly: the radar is drawn ten times a second, the clock on
     every frame. With reduced motion everything is drawn once a second. */
  let before = null, drawn = 0;
  function frame(now) {
    const dt = before === null ? 0 : Math.min(0.25, (now - before) / 1000);
    before = now;
    if (!paused) {
      step(dt);
      const wait = calm.matches ? 1000 : view === "jump" ? 0 : 100;
      if (changed || now - drawn >= wait) { changed = false; drawn = now; draw(); }
    }
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);

  /* fake-os inspection hooks, not from the film */
  window.PATROL = { game, TIME, open, step(seconds) { for (let t = 0; t < seconds; t += 0.05) step(0.05); draw(); }, draw, pause(on) { paused = on; draw(); }, get view() { return view; } };
})();
