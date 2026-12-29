"use strict";
/* BESSONA: two police screens after Blade Runner 2049 (2017), for a force,
   a case and records of our own. Every shape is placed in the pixels of its
   frame (1750 x 729), after correcting its perspective. What each control
   does, the order of the states and all timing are provisional: see
   docs/br2049-lapd.md. */
(() => {
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 46rem)");

  function el(parent, tag, attrs = {}) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    parent.appendChild(n);
    return n;
  }
  const group = (parent, attrs) => el(parent, "g", attrs);
  const path = (parent, d, attrs = {}) => el(parent, "path", { d, fill: "none", ...attrs });
  const box = (parent, x, y, width, height, attrs = {}) => el(parent, "rect", { x, y, width, height, ...attrs });
  /* text: h is the height of the capitals, pitch the step per character */
  const text = (parent, str, x, y, h, pitch, attrs = {}) =>
    path(parent, words(str, x, y, h, pitch), { class: "t", "stroke-width": round(h * 0.15), ...attrs });
  const textRight = (parent, str, x, y, h, pitch, attrs) =>
    text(parent, str, x - str.length * pitch + pitch * 0.3, y, h, pitch, attrs);
  const show = (node, on) => node.setAttribute("display", on ? "inline" : "none");
  const clear = (node) => { node.textContent = ""; };
  const cross = (x, y, r) => `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`;

  function gradient(defs, id, stops, attrs = { x1: 0, y1: 0, x2: 0, y2: 1 }, tag = "linearGradient") {
    const g = el(defs, tag, { id, ...attrs });
    for (const [offset, color, opacity = 1] of stops) el(g, "stop", { offset, "stop-color": color, "stop-opacity": opacity });
    return `url(#${id})`;
  }
  function blur(defs, id, amount) {
    const f = el(defs, "filter", { id, x: "-10%", y: "-10%", width: "120%", height: "120%" });
    el(f, "feGaussianBlur", { stdDeviation: amount });
    return `url(#${id})`;
  }
  /* A control drawn on a screen works with pointer, Enter and Space. */
  function press(node, label, fn) {
    node.setAttribute("class", ((node.getAttribute("class") || "") + " press").trim());
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-label", label);
    node.addEventListener("click", fn);
    node.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      fn(e);
    });
    return node;
  }
  /* A screen: one SVG whose window can move over the drawing. */
  function screen(id, label) {
    const host = $(id);
    const svg = el(host, "svg", { role: "group", "aria-label": label });
    return {
      svg, defs: el(svg, "defs"),
      look(x, y, w, h) {
        svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
        host.style.setProperty("--w", w);
        host.style.setProperty("--h", h);
      },
    };
  }

  /* ---- one clock for everything that moves ---- */
  const jobs = new Set();
  let last = null;
  function start(job) {
    if (!jobs.size) { last = null; window.requestAnimationFrame(tick); }
    jobs.add(job);
  }
  function tick(now) {
    const dt = last === null ? 16 : Math.min(now - last, 100);
    last = now;
    for (const job of [...jobs]) if (!job(dt)) jobs.delete(job);
    if (jobs.size) window.requestAnimationFrame(tick);
  }

  /* ---- sound: synthesised, off until the visitor asks for it ---- */
  let audio = null, sound = false;
  function click(freq = 180, length = 0.05, type = "square") {
    if (!sound) return;
    const osc = audio.createOscillator(), vol = audio.createGain(), t = audio.currentTime;
    osc.type = type;
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(0.05, t);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(vol);
    vol.connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  }
  $("sound").addEventListener("click", () => {
    sound = !sound;
    if (sound) (audio ??= new window.AudioContext()).resume();
    $("sound").textContent = sound ? "Sound on" : "Sound off";
    $("sound").setAttribute("aria-pressed", sound);
    click(320);
  });

  /* dust and scratches of the film, the tribute's own */
  function wear(parent, seed, x, y, w, h, specks, scratches, opacity) {
    const next = dice(seed);
    let dots = "", lines = "";
    for (let i = 0; i < specks; i++) dots += `M${round(x + next() * w)} ${round(y + next() * h)}h.01`;
    for (let i = 0; i < scratches; i++) {
      const a = x + next() * w, b = y + next() * h, l = (next() - 0.35) * w * 0.09;
      lines += `M${round(a)} ${round(b)}l${round(l)} ${round(-l * (0.1 + next() * 0.5))}`;
    }
    path(parent, dots, { stroke: "#9fd6d2", "stroke-width": 1.5, "stroke-linecap": "round", opacity });
    path(parent, lines, { stroke: "#9fd6d2", "stroke-width": 0.8, opacity: opacity * 0.6 });
  }

  /* ==================== S1: the strand archive ==================== */
  const TABS = ["ORIGIN", "READ OUT", "TALLY", "RECORD"];
  const PITCH = 11.1;                    /* rows, Denabase3 */
  const TOP = 151;
  const TEXT_X = [506, 761, 1014.5];     /* first letter of each strip */
  const TEXT_W = 205;
  const arc = { stage: "error", top: 0, goal: 0, running: false, sel: 1, films: [0, 1, 2], a: null, b: null, tab: 1, verdict: null, checking: null, lens: false, side: "a" };
  const A = screen("archiveScreen", "Strand archive");
  const stages = {};

  function buildError() {
    const g = stages.error = group(A.svg);
    const d = A.defs;
    box(g, 0, 0, 1750, 729, { fill: gradient(d, "wall", [[0, "#1c422b"], [0.3, "#153824"], [0.55, "#0e2618"], [0.8, "#050d08"], [1, "#010302"]]) });
    box(g, 0, 0, 1750, 729, { fill: gradient(d, "wallSide", [[0, "#000", 0.35], [0.16, "#000", 0], [0.86, "#000", 0], [1, "#000", 0.4]], { x1: 0, y1: 0, x2: 1, y2: 0 }) });
    /* niche: corners read on Denabase1 */
    const niche = group(g, { filter: blur(d, "soft", 3) });
    path(niche, "M294 52L1402 50Q1420 290 1400 620L1386 640L303 640L292 620Q276 300 294 52Z", { fill: "#010404" });
    path(niche, "M294 52L498 178L503 571L306 612Q276 300 294 52Z", { fill: gradient(d, "jambL", [[0, "#0a2417"], [0.3, "#04130f"], [1, "#010a0c"]], { x1: 0, y1: 0, x2: 1, y2: 0 }) });
    path(niche, "M1402 50L1204 178L1203 571L1394 612Q1420 290 1402 50Z", { fill: gradient(d, "jambR", [[0, "#000809"], [0.6, "#020d0a"], [1, "#0c2719"]], { x1: 0, y1: 0, x2: 1, y2: 0 }) });
    path(niche, "M326 598L503 571L1203 571L1374 598L1398 636L305 640Z", { fill: gradient(d, "ledge", [[0, "#0c2f33"], [0.4, "#123020"], [1, "#153521"]]) });
    /* screen: 708 x 394, almost flat to the camera */
    path(g, "M498 177Q850 175 1204 177L1203 571L500 571Q494 370 498 177Z", { fill: gradient(d, "faultBg", [[0, "#013467"], [0.7, "#012f5c"], [1, "#01264a"]], { cx: 0.5, cy: 0.45, r: 0.75 }, "radialGradient") });
    wear(g, 5, 500, 180, 698, 386, 170, 34, 0.24);
    const f = group(g, { class: "fault" });
    path(f, "M620 249H1074V421H620ZM620 331H1088Q1107 331 1107 312V248H1074", { stroke: "#17a49f", "stroke-width": 2.6 });
    path(f, "M724 276L738 302H710Z", { fill: "currentColor", stroke: "currentColor", "stroke-width": 8, "stroke-linejoin": "round" });
    text(f, "FAULT:207D", 764, 278, 22, 21.5, { "stroke-width": 4 });
    text(f, "207D: INDEX PLATES BURNT", 637, 346, 14.5, 12.1, { "stroke-width": 2.4 });
    text(f, "?READ BY EYE", 637, 368, 14.5, 12.1, { "stroke-width": 2.4 });
    [["V", 257], ["3", 273], [".", 288], ["1", 305]].forEach(([c, y]) => text(f, c, 1085, y, 9, 8, { "stroke-width": 1.9 }));
    text(f, "SALOBRE HARBOUR WATCH", 620, 434, 7, 7.4, { "stroke-width": 1.2 });
    box(f, 803, 433, 83, 9, { fill: "currentColor", opacity: 0.75 });
    text(f, "FOR SWORN READERS ONLY", 904, 434, 7, 7.75, { "stroke-width": 1.2 });
    press(box(g, 498, 177, 706, 394, { fill: "transparent" }), "Read the films by eye", readByEye);
  }

  const strips = [];
  function buildStrips() {
    const g = stages.strips = group(A.svg);
    const d = A.defs;
    /* hood of the eyepiece */
    box(g, 0, 0, 1750, 729, { fill: "#01060a" });
    const hood = group(g, { filter: blur(d, "far", 14) });
    box(hood, 100, -60, 1541, 850, { rx: 30, fill: gradient(d, "hood", [[0, "#02141b"], [0.02, "#0b2a30"], [0.045, "#33503e"], [0.075, "#0b3436"], [0.16, "#04303d"], [0.5, "#010e12"], [0.85, "#04303d"], [0.93, "#0b3a35"], [0.97, "#03222a"], [1, "#010a0c"]], { x1: 0, y1: 0, x2: 1, y2: 0 }) });
    path(hood, "M60 -60L330 60H1400L1690 -60Z", { fill: "#01060a" });
    path(hood, "M200 800L345 664H1392L1540 800Z", { fill: "#030d0a" });
    path(g, "M305 361v8M1425 351v8", { stroke: "#000", "stroke-width": 10, "stroke-linecap": "round" });
    /* mouth: 353-1384 x 76-656, Denabase3 */
    box(g, 353, 76, 1031, 580, { rx: 28, fill: "#000c12", stroke: "#0a3c4c", "stroke-width": 3 });
    const glow = gradient(d, "teal", [[0, "#17806c", 0.95], [0.45, "#0b5a55", 0.6], [1, "#04303a", 0]], {}, "radialGradient");
    for (const x of [739, 994.5]) el(g, "ellipse", { cx: x, cy: 370, rx: 175, ry: 280, fill: glow });
    el(g, "ellipse", { cx: 480, cy: 420, rx: 90, ry: 230, fill: glow, opacity: 0.6 });
    el(g, "ellipse", { cx: 1258, cy: 420, rx: 90, ry: 230, fill: glow, opacity: 0.5 });
    const clip = el(d, "clipPath", { id: "gate" });
    box(clip, 353, TOP - 5, 1031, 476);
    const col = gradient(d, "col", [[0, "#010d10", 0.96], [0.3, "#07281f", 0.8], [0.5, "#2d5a40", 0.45], [0.72, "#0a3026", 0.8], [1, "#010c10", 0.98]]);
    const lamp = gradient(d, "lamp", [[0, "#9db07c", 0.42], [0.55, "#3f7a5e", 0.26], [1, "#0b3f3c", 0]], {}, "radialGradient");
    for (const x of TEXT_X) box(g, x - 9, 118, 224, 520, { fill: col });
    stages.lamps = group(g);
    for (const [x, y, rx, ry] of [[850, 370, 400, 265], [865, 350, 190, 230]]) el(stages.lamps, "ellipse", { cx: x, cy: y, rx, ry, fill: lamp });
    TEXT_X.forEach((x) => {
      const head = group(g);
      const gate = group(g, { "clip-path": "url(#gate)" });
      const roll = group(gate, { color: "#c4cda9" });
      const smear = path(gate, Array.from({ length: GROUPS * 4 - 1 }, (_, k) => {
        const at = x + Math.floor(k / 4) * 20.7 + (k % 4) * 5.6 + 2;
        return k % 4 === 3 ? "" : `M${round(at)} ${TOP}V622`;
      }).join(""), { stroke: "#8fa183", "stroke-width": 2.4, "stroke-dasharray": "17 3 9 2", opacity: 0 });
      strips.push({ x, head, roll, smear });
    });
    box(g, 497, TOP - 6, 736, 500, { fill: gradient(d, "dim", [[0, "#010d10", 0.35], [0.2, "#010d10", 0], [0.68, "#010d10", 0], [0.86, "#010d10", 0.45], [1, "#010d10", 0.88]]) });
    /* light bars and their clips */
    const bar = gradient(d, "bar", [[0, "#036657"], [0.14, "#0b6f5c"], [0.28, "#9db58a"], [0.45, "#d9d4b2"], [0.74, "#d5d2ae"], [0.87, "#8fb088"], [0.92, "#06705a"], [1, "#03584b"]]);
    const lit = group(g, { class: "halo" });
    for (const x of [739, 994.5]) {
      box(lit, x - 11, 153, 22, 408, { fill: bar });
      path(lit, `M${x - 12} 150h24M${x - 12} 563h24`, { stroke: "#ece7c4", "stroke-width": 4.5 });
      path(lit, `M${x - 9} 90v34q0 10 5 13M${x + 9} 90v34q0 10 -5 13M${x - 6} 655v-46q0 -12 -4 -16M${x + 9} 655v-46q0 -12 -4 -16`, { stroke: "#b9c49c", "stroke-width": 3 });
    }
    const rail = gradient(d, "rail", [[0, "#7f9d78"], [0.28, "#6f9470"], [0.29, "#054a45"], [0.53, "#054a45"], [0.54, "#a9bd92"], [1, "#b7c49a"]]);
    box(lit, 480, 150, 9, 410, { fill: rail });
    box(lit, 1250, 150, 10, 410, { fill: rail });
    path(lit, "M485 560V612L469 630V655M499 440V612L514 630V655M1246 88v34M1248 598q6 14 2 58", { stroke: "#86aa92", "stroke-width": 1.8 });
    /* figures printed on the back of the glass, so they read mirrored */
    const ghost = group(g, { transform: "translate(850 0) scale(-1 1)", stroke: "#1b8088", "stroke-width": 1.6, opacity: 0.75 });
    path(ghost, figures("2", 420, 145, 12, 12, 7) + figures("38", 420, 162, 12, 12, 7) + figures("2038", 420, 181, 12, 12, 7));
    path(ghost, figures("5093", 420, 333, 12, 12, 7) + figures("3381", 420, 347, 12, 12, 7) + figures("7316", 420, 361, 12, 12, 7));
    wear(g, 17, 360, 80, 1020, 570, 150, 26, 0.22);
    strips.forEach((s, i) => {
      /* the reading cursor of the design (B) marks the chosen strip */
      s.cursor = path(g, `M${s.x + 214} 124V640M${s.x + 208} 146h12M${s.x + 208} 622h12`, { stroke: "#28f098", "stroke-width": 1.3 });
      s.hit = press(box(g, s.x - 9, 118, 224, 520, { fill: "transparent" }), "", () => choose(i));
    });
  }

  /* one strand as text, in groups of three as in Denabase4 */
  const rowText = (groups, x, y) => groups.map((trio, k) => {
    const at = x + k * 20.7;
    return [...trio].map((c, j) => letter(c, at + j * 5.6, y, 3.75, 5.9)).join("") + (k < GROUPS - 1 ? letter("-", at + 16.3, y, 3.4, 5.9) : "");
  }).join("");
  const rolls = new Map();               /* drawn once per film and strip */
  function rollText(film, x) {
    const key = film + "@" + x;
    if (!rolls.has(key)) {
      const rows = FILMS[film].strand.map((r, i) => rowText(r, x, i * PITCH)).join("");
      let marks = "";
      for (let r = 1; r < ROWS; r += 12) marks += `M${x - 9} ${round(r * PITCH + 3)}h3.4M${x + 211} ${round((r + 5) * PITCH + 1)}h1.6m-1.6 4h1.6`;
      rolls.set(key, { rows, marks });
    }
    return rolls.get(key);
  }

  function drawStrips() {
    strips.forEach((s, i) => {
      const film = FILMS[arc.films[i]];
      if (s.film !== arc.films[i]) {
        s.film = arc.films[i];
        clear(s.roll);
        const { rows, marks } = rollText(s.film, s.x);
        for (const dy of [0, ROWS * PITCH]) {
          const half = group(s.roll, { transform: `translate(0 ${round(dy)})` });
          path(half, rows, { class: "t", "stroke-width": 0.95 });
          path(half, marks, { stroke: "currentColor", "stroke-width": 3.2 });
        }
        clear(s.head);
        path(s.head, `M${s.x - 2} 128H${s.x + 209}M${s.x + 146} 128V146`, { stroke: "#5d7f6c", "stroke-width": 0.7, opacity: 0.6 });
        text(s.head, film.code, s.x, 133, 7.6, 6, { color: "#c2caa4", "stroke-width": 1.1 });
        text(s.head, film.date, s.x + 157, 133, 7.6, 4.9, { color: "#c2caa4", "stroke-width": 1.1 });
      }
      show(s.cursor, i === arc.sel);
      const side = [arc.a === s.film ? "A" : "", arc.b === s.film ? "B" : ""].join("");
      s.hit.setAttribute("aria-label", `Strip ${i + 1}: entry ${film.id}, ${film.date}${side ? ", on side " + side : ""}`);
      s.hit.setAttribute("aria-pressed", i === arc.sel);
      if (s.side !== side) {
        s.side = side;
        if (s.tag) s.tag.remove();
        s.tag = null;
        if (side) {
          s.tag = group(stages.strips, { class: "lit", color: "#28f098" });
          text(s.tag, "SIDE " + side, s.x + 78, 106, 10, 9.4, { "stroke-width": 1.8 });
        }
      }
    });
    placeRolls(0);
  }
  function placeRolls(speed) {
    const at = ((arc.top % ROWS) + ROWS) % ROWS;
    const blur = Math.min(speed / 60, 1);
    for (const s of strips) {
      s.roll.setAttribute("transform", `translate(0 ${round(TOP - at * PITCH)})`);
      s.roll.setAttribute("opacity", round(1 - blur * 0.75));
      s.smear.setAttribute("opacity", round(blur * 0.55));
    }
  }
  function wind(dt) {
    const before = arc.top;
    if (arc.running) { arc.top += dt * 0.034; arc.goal = arc.top; } else {
      arc.top += (arc.goal - arc.top) * (1 - Math.exp(-dt / 130));
      if (Math.abs(arc.goal - arc.top) < 0.02) arc.top = arc.goal;
    }
    placeRolls(Math.abs(arc.top - before) / dt * 1000);
    return arc.running || arc.top !== arc.goal;
  }
  function turn(rows) {
    if (arc.stage !== "strips") return;
    if (arc.running) stop();
    arc.goal = Math.round(arc.goal) + rows;
    if (calm.matches) { arc.top = arc.goal; placeRolls(0); } else start(wind);
    click(140 + Math.random() * 30);
    say(`Row ${rowNow()} of ${ROWS} is at the top.`);
  }
  const rowNow = () => ((Math.round(arc.goal) % ROWS) + ROWS) % ROWS + 1;
  function stop() {
    arc.running = false;
    arc.goal = Math.ceil(arc.top) + 2;
    if (calm.matches) arc.top = arc.goal;
  }
  function run() {
    if (arc.stage !== "strips") return;
    if (calm.matches) return turn(12);   /* no movement: a jump of one mark */
    if (arc.running) stop();
    else { arc.running = true; start(wind); }
    click(90, 0.2, "sawtooth");
    say(arc.running ? "The films are running. Space stops them." : `Stopped. Row ${rowNow()} is at the top.`);
    keys();
  }

  function readByEye() {
    if (arc.stage !== "error") return;
    arc.stage = "strips";
    arc.goal = 0;
    arc.top = calm.matches ? 0 : -140;
    click(70, 0.4, "sawtooth");
    refresh();
    if (!calm.matches) start(wind);
    say("Nine films. One child was entered twice, once LOST and once FOUND, under two numbers. Find the two films with the same strand: change films, wind them, put one on each side and compare.");
  }
  function choose(i) {
    arc.sel = (i + 3) % 3;
    click();
    refresh();
    const f = FILMS[arc.films[arc.sel]];
    say(`Strip ${arc.sel + 1}: film ${arc.films[arc.sel] + 1}, entry ${f.id}.`);
  }
  function setFilm(n) {
    arc.films[arc.sel] = (n + FILMS.length) % FILMS.length;
    choose(arc.sel);
  }
  function put(side) {
    if (arc.stage !== "strips") return;
    const film = arc.films[arc.sel], far = side === "a" ? "b" : "a";
    if (arc[far] === film) return say(`Entry ${FILMS[film].id} is already on side ${far.toUpperCase()}. A film cannot be compared with itself.`);
    arc[side] = film;
    arc.verdict = null;
    click(260);
    refresh();
    say(`Entry ${FILMS[film].id} is on side ${side.toUpperCase()}. ` + (arc.a !== null && arc.b !== null ? "Enter compares the two records." : "Now the other side."));
  }

  /* ---- the two records ---- */
  const cards = { tabs: {} };
  function buildCards() {
    const g = stages.cards = group(A.svg);
    const d = A.defs;
    box(g, -20, -20, 1800, 780, { fill: "#000409" });
    el(g, "ellipse", { cx: 890, cy: 350, rx: 660, ry: 520, fill: gradient(d, "deepBlue", [[0, "#013e60"], [0.5, "#012a48"], [0.8, "#00131f", 0.8], [1, "#000409", 0]], {}, "radialGradient") });
    gradient(d, "photo", [[0, "#025a72"], [1, "#013a55"]]);
    cards.cam = group(g);
    cards.ghost = path(cards.cam, "", { class: "t", color: "#2a9fb8", "stroke-width": 2.6, opacity: 0.16 });
    const rails = (parent, d1, d2) => {
      const n = group(parent, { class: "lit" });
      path(n, d1, { stroke: "#1b6c7c", "stroke-width": 1.8 });
      path(n, d2, { stroke: "#a8d8cc", "stroke-width": 2.8 });
      return n;
    };
    cards.left = rails(cards.cam,
      "M281 200V296L305 318V473L281 498M258 295L235 318V473L258 498M252 390H290",
      "M281 -90V200M281 498V769L294 782M258 498V769L245 782");
    cards.right = rails(cards.cam,
      "M1470 -40V288L1446 310V472L1470 498M1491 -40V288L1515 313V474L1491 498M1495 -40V286L1519 311V476L1494 501",
      "M1515 316V470M1470 498V780M1464 402H1499");
    cards.right.setAttribute("opacity", 0.7);
    const glow = gradient(d, "aqua", [[0, "#1eb6a6", 0.85], [0.35, "#0f7f7c", 0.45], [1, "#044", 0]], {}, "radialGradient");
    el(cards.cam, "ellipse", { cx: 205, cy: 34, rx: 75, ry: 60, fill: glow });
    el(cards.cam, "ellipse", { cx: 1572, cy: 340, rx: 95, ry: 62, fill: glow });
    el(cards.cam, "ellipse", { cx: 190, cy: 612, rx: 100, ry: 60, fill: glow, opacity: 0.4 });
    cards.margin = group(cards.cam, { class: "lit" });
    const right = group(cards.cam);
    box(right, 1560, 321, 47, 16, { fill: "#6fe0cf" });
    box(right, 1618, 321, 9, 16, { fill: "#1c8f88" });
    for (const [x, word] of [[1560, "WIND"], [1621, "HELD"]]) {
      box(right, x, 363, 49, 17, { fill: "none", stroke: "#1c8f88", "stroke-width": 1.6 });
      text(right, word, x + 6, 367, 9, 10, { color: "#1c8f88" });
    }
    cards.body = group(cards.cam);
    cards.a = group(cards.body, { class: "card" });
    cards.b = group(cards.body, { class: "card", transform: "translate(512 2)" });
    cards.scan = path(cards.cam, "M456 0H1278M456 -5V5M1278 -5V5", { stroke: "#28f098", "stroke-width": 2, class: "lit" });
    show(cards.scan, false);
    wear(g, 29, 0, 0, 1750, 729, 330, 46, 0.24);
  }

  function drawCard(g, side) {
    clear(g);
    const film = FILMS[arc[side]];
    if (!film) return;
    const lit = { color: "#bfe0c8" }, soft = { color: "#4fb6bd" }, dim = { color: "#1b7f8e", opacity: 0.8 };
    const same = arc.verdict && arc.verdict.same;
    const base = group(g);               /* fills, under every glowing line */
    /* tabs */
    path(g, "M456 102V39H605Q611 39 611 45V102Z", { stroke: "currentColor", "stroke-width": 1.2, opacity: 0.55, fill: "#0a6c80", "fill-opacity": 0.12 });
    TABS.forEach((name, i) => {
      const x = i % 2 ? 532 : 463, y = i < 2 ? 46 : 74, on = i === arc.tab;
      const t = press(group(g, on ? { class: "lit" } : {}), `Side ${side.toUpperCase()}: ${name.toLowerCase()}`, () => { setTab(i); cards.tabs[side + i].focus(); });
      t.setAttribute("aria-pressed", on);
      cards.tabs[side + i] = t;          /* redrawn each time: keeps the focus */
      box(t, x, y, 69, 15.5, { fill: "transparent", stroke: on ? "#9fdcd0" : "none", "stroke-width": 2 });
      text(t, name, x + 34.5 - name.length * 3.1, y + 3.4, 8.8, 6.3, on ? lit : dim);
    });
    /* header */
    const head = group(g, { class: "lit" });
    path(base, "M456 112H766V195H508Q456 192 456 140Z", { fill: "#00405a", "fill-opacity": 0.6 });
    path(head, "M456 112H766V195H508Q456 192 456 140ZM508 112V195", { stroke: same ? "#9fdcd0" : "#3aa3b4", "stroke-width": 2 });
    text(head, "SIDE", 467, 120, 9, 7.6, soft);
    text(head, side.toUpperCase(), 475, 146, 24, 24, { ...(side === "a" ? soft : lit), "stroke-width": 5 });
    path(head, "M522 132V174", { stroke: "#4fb6bd", "stroke-width": 7 });
    path(head, "M519 124h7M519 181h7", { stroke: "#4fb6bd", "stroke-width": 4, opacity: 0.7 });
    text(head, "ENTRY NO", 535, 121, 10, 7.3, { ...soft, "stroke-width": 1.7 });
    text(head, film.id, 537, 147, 25, 21, { ...lit, "stroke-width": 5 });
    path(head, "M759 123v9M759 181v5", { stroke: "#4fb6bd", "stroke-width": 6 });
    /* fields: a row is [label, value or null for a cross, y, height] */
    const field = (y, h, label, value, strong) => {
      text(g, label, 516, y + 10, 9.6, 7.3, strong ? { ...soft, "stroke-width": 1.7 } : dim);
      if (value) textRight(group(g, { class: "lit" }), value, 746, y + (h > 80 ? 54 : 21), 17.5, 17.4, { ...(strong ? lit : soft), "stroke-width": 3 });
      else path(group(g, { class: "lit" }), cross(h > 60 && h < 80 ? 731 : 741, y + (h > 80 ? 54 : h < 50 ? h / 2 : 31), 7), { stroke: strong ? "#8fd0c8" : "#3ba0ac", "stroke-width": 2.4 });
    };
    const strap = (y) => {
      text(g, "KEPT FILM", 510, y + 3, 9, 8.2, dim);
      box(g, 636, y + 3, 23, 8, { fill: "#2aa3ad" });
      box(g, 681, y + 2, 25, 11, { fill: "none", stroke: "currentColor", opacity: 0.6 });
      box(g, 712, y + 2, 54, 11, { fill: "none", stroke: "currentColor", opacity: 0.6 });
    };
    const foot = (y) => box(group(g, { class: "lit" }), 508, y, 257, 7.5, { fill: "#0c8a92" });
    if (arc.tab === 1) {                 /* Denabase5 */
      const photo = group(g, { class: "lit" });
      box(base, 508, 195, 258, 258, { fill: "url(#photo)", opacity: 0.85 });
      box(photo, 508, 195, 258, 258, { fill: "none", stroke: "#3aa3b4", "stroke-width": 2 });
      path(photo, cross(636, 324, 26), { stroke: "#b4dcc6", "stroke-width": 4 });
      strap(459);
      path(g, "M508 492H766V680H508ZM508 555H766M508 617H766", { stroke: "currentColor", "stroke-width": 1.2, opacity: 0.7, fill: "#013a50", "fill-opacity": 0.4 });
      field(492, 63, "ENTERED AS", film.entry, true);
      field(555, 62, "DATA GROUP", null);
      field(617, 63, "KIN CLASS", null);
      foot(698);
    } else {                             /* Denabase6 and its layout */
      strap(219);
      path(g, "M508 250H766V364H508ZM508 288H766M508 326H766", { stroke: "currentColor", "stroke-width": 1.5, opacity: 0.85, fill: "#026480", "fill-opacity": 0.4 });
      box(base, 508, 364, 258, 29, { fill: "#02708c", opacity: 0.6 });
      const low = group(g, { class: "lit" });
      path(low, "M508 393H766V583H508ZM508 487H766", { stroke: same ? "#bfe0c8" : "#3aa3b4", "stroke-width": 2 });
      box(base, 508, 393, 258, 190, { fill: "#02708c", opacity: 0.55 });
      const flip = arc.tab === 3 ? ["TALLY NO", "PLACE", "PERMIT NO"] : arc.tab === 0 ? ["CAST", "KEEPER", "SEAL"] : ["ROWS " + ROWS, "GROUPS " + ROWS * GROUPS, "LETTERS " + ROWS * GROUPS * 3];
      flip.forEach((label, i) => arc.tab === 2 ? text(g, label, 516, 264 + i * 38, 9.6, 7.3, soft) : field(250 + i * 38, 38, label, null));
      if (arc.tab === 2) {
        const all = film.strand.flat().join("");
        [..."ACGT"].forEach((c, i) => {
          const n = all.split(c).length - 1, y = 402 + i * 21;
          text(low, c, 519, y, 11, 10, lit);
          box(low, 540, y, n / 500 * 160, 11, { fill: "#2aa3ad" });
          textRight(low, String(n), 756, y, 11, 10, soft);
        });
      } else if (arc.tab === 0) {
        field(393, 94, "ENTERED ON", film.date, true);
      } else field(393, 94, "INTAKE HOUSE", film.house, true);
      const v = arc.verdict;
      field(487, 96, "STRAND CHECK", v ? (v.same ? "SAME STRAND" : v.differ + " DIFFER") : null, true);
      foot(631);
    }
  }
  function drawCards() {
    drawCard(cards.a, "a");
    drawCard(cards.b, "b");
    const first = FILMS[arc.a], second = FILMS[arc.b];
    if (!first || !second) return;
    clear(cards.margin);
    const pair = arc.verdict && arc.verdict.same;
    path(cards.margin, figures("02", 154, 14, 18, 19, 13) + figures("2038", 115, 44, 19, 15.5, 11), { stroke: "#6fd8cc", "stroke-width": 2 });
    path(cards.margin, figures(first.id, 109, 299, 15, 18.5, 11) + figures(second.id, 109, 343, 17, 18.5, 11), { stroke: pair ? "#bfe0c8" : "#4aa3a6", "stroke-width": 1.8 });
    path(cards.margin, figures("3381", 109, 321, 16, 18.5, 11), { stroke: "#1d5a62", "stroke-width": 1.4 });
    /* arrows down on the read-out, up on the record, as in the two frames */
    const up = arc.tab !== 1;
    path(cards.margin, [124, 147, 169].map((x) => up
      ? `M${x - 8} 598h16M${x} 591v-16l-3 4m3 -4l3 4` : `M${x - 8} 596h16M${x} 604v16l-3 -4m3 4l3 -4`).join(""), { stroke: "#3ba0a0", "stroke-width": 2 });
    if (!up) TABS.forEach((name, i) => text(cards.margin, name, i % 2 ? 152 : 80, i < 2 ? 671 : 700, 8, 6.3, { color: i === arc.tab ? "#8fd0c8" : "#2a7f84" }));
    if (!up) box(cards.margin, arc.tab % 2 ? 146 : 74, arc.tab < 2 ? 667 : 696, 67, 16, { fill: "none", stroke: "#3ba0a0", "stroke-width": 1.3 });
    /* the record tab slides the rails and pushes the picture closer */
    cards.cam.setAttribute("transform", up ? "translate(-34 -4) scale(1.0463)" : "translate(0 0)");
    cards.body.setAttribute("transform", up ? "translate(0 -22)" : "translate(0 0)");
    cards.left.setAttribute("transform", up ? "translate(-17 -80)" : "translate(0 0)");
    cards.right.setAttribute("transform", up ? "translate(4 9)" : "translate(0 0)");
    show(cards.ghost, up);
    if (up) {
      cards.ghost.setAttribute("d", first.strand.slice(0, 26).map((r, i) =>
        words(r.join(" "), 600, 10 + i * 28, 11, 14)).join(""));
    }
  }
  function openCards() {
    if (arc.stage !== "strips") return;
    if (arc.a === null || arc.b === null) return say("Put one film on side A and another on side B first.");
    arc.running = false;
    arc.goal = Math.round(arc.top);
    arc.stage = "cards";
    arc.tab = 1;
    arc.side = "a";
    click(300, 0.12);
    refresh();
    say(`Entries ${FILMS[arc.a].id} and ${FILMS[arc.b].id}: most of the record is empty. The strands are the only proof. V checks them.`);
  }
  function setTab(i) {
    if (arc.stage !== "cards" || arc.checking) return;
    arc.tab = i;
    click(240);
    refresh();
    say(["Origin: when each entry was made.", "Read out: what is left of each record.", "Tally: how many of each letter the strand holds. Equal tallies are a hint, not proof.", "Record: the house that took each child in."][i]);
  }
  function check() {
    if (arc.stage !== "cards" || arc.checking) return;
    if (arc.tab !== 3) setTab(3);
    arc.verdict = null;
    say("Reading the two strands row by row.");
    if (calm.matches) return settle();
    let t = 0;
    arc.checking = (dt) => {
      if (!arc.checking) return false;
      t += dt;
      cards.scan.setAttribute("transform", `translate(0 ${round(80 + Math.min(t / 1600, 1) * 520)})`);
      if (t < 1600) return true;
      settle();
      return false;
    };
    show(cards.scan, true);
    refresh();
    start(arc.checking);
  }
  function settle() {
    arc.checking = null;
    show(cards.scan, false);
    const a = FILMS[arc.a], b = FILMS[arc.b];
    arc.verdict = compareStrands(a.strand, b.strand);
    refresh();
    click(arc.verdict.same ? 520 : 110, 0.5, "triangle");
    say(arc.verdict.same
      ? `Same strand, all ${ROWS} rows. ${a.id} was entered ${a.entry} and ${b.id} was entered ${b.entry}, the same day, at ${a.house}: one child, two numbers. Case closed.`
      : `Not the same: ${arc.verdict.differ} of ${ROWS * GROUPS} groups differ, the first in row ${arc.verdict.row + 1}. Esc goes back to the films.`);
  }
  function backToFilms() {
    if (arc.stage !== "cards") return;
    arc.checking = null;
    show(cards.scan, false);
    arc.stage = "strips";
    arc.verdict = null;
    click();
    refresh();
    say("Back at the films. Side A and side B keep their film until you change it.");
  }
  function again() {
    Object.assign(arc, { stage: "error", top: 0, goal: 0, running: false, sel: 1, films: [0, 1, 2], a: null, b: null, tab: 1, verdict: null, checking: null, side: "a" });
    show(cards.scan, false);
    refresh();
    say("The index plates of the archive are burnt, so the machine cannot search. The films are still there: read them by eye.");
  }

  const say = (line) => { $("archiveSay").textContent = line; };
  function keys() {
    for (const s of ["error", "strips", "cards"]) $("keys-" + s).hidden = arc.stage !== s;
    $("run").setAttribute("aria-pressed", arc.running);
    $("lens").setAttribute("aria-pressed", arc.lens);
    $("open").disabled = arc.a === null || arc.b === null;
    $("check").disabled = !!arc.checking;
    TABS.forEach((_, i) => $("tab" + i).setAttribute("aria-pressed", i === arc.tab));
  }
  function frameArchive() {
    stages.lamps.setAttribute("opacity", arc.lens ? 0.1 : 1);
    if (arc.stage === "strips" && arc.lens) {
      const x = TEXT_X[arc.sel];
      if (narrow.matches) A.look(x - 16, 98, 236, 290);
      else A.look(x - 121, 262, 443, 184.6);        /* Denabase4: 3.95 times closer */
    } else if (!narrow.matches || arc.stage === "strips") A.look(0, 0, 1750, 729);
    else if (arc.stage === "error") A.look(490, 170, 722, 408);
    else {
      const up = arc.tab !== 1 ? 1.0463 : 1, x = arc.side === "a" ? 446 : 958;
      A.look(round(x * up - (up > 1 ? 34 : 0)), up > 1 ? 2 : 30, 330 * up, up > 1 ? 652 : 686);
    }
  }
  function refresh() {
    for (const s of ["error", "strips", "cards"]) show(stages[s], arc.stage === s);
    A.svg.setAttribute("class", arc.stage);
    if (arc.stage === "strips") drawStrips();
    if (arc.stage === "cards") drawCards();
    frameArchive();
    keys();
  }
  function lens() {
    if (arc.stage !== "strips") return;
    arc.lens = !arc.lens;
    click(200);
    frameArchive();
    keys();
  }
  function otherSide() {
    arc.side = arc.side === "a" ? "b" : "a";
    frameArchive();
  }

  /* ==================== S3: the panel of the patrol craft ==================== */
  const D = screen("dashScreen", "Panel of the patrol craft");
  const dash = { mood: "calm", auto: true, speed: 60, turn: 0, page: "engines", look: null, shift: 0 };
  const panel = {};
  /* four engines, read on the squared frame: steps of the upper line, blocks,
     ochre line, reading */
  const ENGINES = [
    { x: 209, steps: [268, 280, 288, 288], blocks: [490, 502, 605, 583], line: [470, 450, 460, 563, 540, 555], n: 59 },
    { x: 508, steps: [287, 287, 223, 287], blocks: [614, 535, 446, 635], line: [555, 570, 490, 405, 595, 535], n: 68 },
    { x: 807, steps: [265, 276, 253, 286], blocks: [488, 498, 475, 556], line: [480, 445, 455, 433, 515, 505], n: 78 },
    { x: 1106, steps: [285, 249, 285, 285], blocks: [539, 470, 564, 549], line: [505, 490, 430, 460, 520, 505], n: 56 },
  ];
  const LEVELS = [290, 279, 418, 268];   /* flight blocks, squared frame */
  const TICKS = [150, 188, 228, 267, 298, 329, 368, 399, 431, 470, 501, 532, 571, 603, 642, 673, 704, 736];

  function corners(g) {
    path(g, "M103 85H204V129H103ZM125 85V129M140 117L153 102", { class: "rule", "stroke-width": 5 });
    path(g, "M1396 85H1497V129H1396ZM1474 85V129M1434 117L1449 102", { class: "rule", "stroke-width": 5 });
    path(g, "M128 90V124M1468 90V124", { class: "rule", "stroke-width": 12 });
  }
  function buildDash() {
    const g = panel.root = group(D.svg, { class: "dash" });
    const d = D.defs;
    const glass = group(g, { filter: blur(d, "rain", 5) });
    /* windscreen */
    box(glass, -20, 150, 1790, 300, { fill: gradient(d, "sky", [[0, "#4d6164"], [0.35, "#3a4d52"], [1, "#22343a"]]) });
    path(glass, "M330 236Q760 172 1010 146Q1300 140 1500 180T1770 218", { stroke: "#0c1316", "stroke-width": 20, opacity: 0.9 });
    path(glass, "M720 226Q900 172 1160 176Q1500 200 1770 270", { stroke: "#10191d", "stroke-width": 44, opacity: 0.75 });
    path(glass, "M1100 262Q1400 232 1770 300", { stroke: "#0d1518", "stroke-width": 26, opacity: 0.8 });
    /* pod behind the file, then the hood: edges read on Ks_Spinner_02 */
    path(g, "M1180 380L1212 325Q1240 292 1300 288Q1560 282 1760 316V920H1180Z", { fill: gradient(d, "pod", [[0, "#2b383d"], [0.1, "#1a2327"], [0.3, "#0a0e11"], [1, "#040506"]]) });
    path(g, "M0 281Q30 246 84 242Q160 233 300 232H1040Q1090 236 1112 254Q1150 262 1180 300L1272 398V920H0Z", { fill: gradient(d, "hoodTop", [[0, "#36454a"], [0.02, "#1f292d"], [0.05, "#0b0e10"], [0.2, "#050606"], [1, "#030404"]]) });
    path(g, "M0 300Q20 268 60 266H384L436 295H730L804 260H1096Q1126 266 1146 290L1262 402V920H0Z", { fill: "#050607", stroke: "#1a2226", "stroke-width": 2.5 });
    path(g, "M612 331H712Q730 331 742 318L776 290Q790 280 960 281", { stroke: "#123a8c", "stroke-width": 2, opacity: 0.8 });
    path(g, "M0 418H1212M560 418V920M612 418V920M572 445h30v60h-30zM572 512h30v60h-30zM572 577h30v62h-30zM572 646h30v62h-30zM572 715h30v62h-30z", { stroke: "#12181b", "stroke-width": 2 });
    path(g, "M593 583h.01M597 652h.01", { stroke: "#6c7a7e", "stroke-width": 5, "stroke-linecap": "round" });

    /* two liquid crystal strips */
    const lcd = gradient(d, "lcd", [[0, "#1f86b4"], [0.6, "#3a87b8"], [1, "#58aebb"]], { x1: 0, y1: 0, x2: 1, y2: 0 });
    panel.lcd = group(g);
    for (const x of [613, 812]) box(panel.lcd, x, 344, 154.5, 37, { rx: 3, fill: lcd, stroke: "#0b2a5c", "stroke-width": 1.5 });
    const white = { color: "#b9e2ec", "stroke-width": 1.7, "stroke-linecap": "butt" };
    text(panel.lcd, "SALOBRE", 655, 349, 10.5, 8.6, white);
    text(panel.lcd, "HARBOUR WATCH", 634, 364, 10.5, 8.6, white);
    text(panel.lcd, "CRAFT REG.", 843, 349, 10.5, 8.6, white);
    text(panel.lcd, "H30417", 860, 364, 10.5, 8.6, white);
    path(panel.lcd, Array.from({ length: 21 }, (_, i) => `M613 ${345.5 + i * 1.75}h154M812 ${345.5 + i * 1.75}h154`).join(""), { stroke: "#1c6f9c", "stroke-width": 0.35, opacity: 0.6 });

    /* a display: 1600 x 1200 units, as in the clean designs */
    const display = (x, y, sx, sy, id) => {
      const clip = el(d, "clipPath", { id });
      box(clip, 44, 14, 1530, 1168, { rx: 22 });
      const n = group(g, { transform: `translate(${x} ${y}) scale(${sx} ${sy})`, "clip-path": `url(#${id})`, class: "display" });
      box(n, 0, 0, 1600, 1200, { fill: "#02100f" });
      return n;
    };
    const top = (n, id) => {
      const shades = el(n, "defs");
      gradient(shades, id + "Top", [[0, "var(--top)"], [0.05, "var(--low)", 0.85], [0.3, "var(--low)", 0.3], [0.6, "#021", 0], [0.93, "var(--low)", 0.15], [1, "var(--top)", 0.9]]);
      box(n, 0, 0, 1600, 1200, { fill: `url(#${id}Top)` });
      gradient(shades, id + "Block", [[0, "var(--block)", 0.95], [0.5, "var(--block)", 0.6], [1, "var(--block)", 0.05]]);
    };
    buildFlight(display(54, 477, 0.2772, 0.2726, "cutFlight"), top);
    buildEngines(display(680, 480, 0.2745, 0.2655, "cutEngines"), top);
    buildFile(g, d);
    press(box(g, 66, 481, 428, 320, { fill: "transparent" }), "Look closer at the flight display", () => look(1));
    press(box(g, 690, 484, 424, 312, { fill: "transparent" }), "Look closer at the engine display", () => look(2));
    press(box(g, 1337, 463, 324, 432, { fill: "transparent" }), "Look closer at the file", () => look(3));
  }

  const streaks = [];
  function buildFlight(n, top) {
    panel.flight = n;
    top(n, "flight");
    /* bands of the sky scan */
    path(n, [120, 175, 240, 300, 350, 400, 455].map((y, i) => `M0 ${y - 60 + i * 12}Q700 ${y + 60 - i * 8} 1600 ${y + 6}`).join(""), { stroke: "var(--sky)", "stroke-width": 22, opacity: 0.3 });
    path(n, [150, 205, 270, 325, 377, 427].map((y, i) => `M0 ${y - 60 + i * 12}Q700 ${y + 60 - i * 8} 1600 ${y + 6}`).join(""), { stroke: "var(--haze)", "stroke-width": 8, opacity: 0.28 });
    panel.land = group(group(n, { filter: blur(D.defs, "speed", 7) }));
    el(panel.land, "ellipse", { cx: 800, cy: 960, rx: 860, ry: 320, fill: gradient(D.defs, "field", [[0, "#a06f22", 0.85], [0.5, "#6b5219", 0.7], [1, "#1a2a14", 0]], {}, "radialGradient") });
    const next = dice(404);
    for (let k = 0; k < 3; k++) {
      let far = "", near = "";
      for (let i = 0; i < 130; i++) {
        const a = Math.PI * (0.03 + next() * 0.94), r = 120 + next() * 620, l = r * (0.12 + next() * 0.3);
        const at = (q) => `${round(Math.cos(a) * q * 1.25)} ${round(Math.sin(a) * q * 0.72 + 30)}`;
        const line = `M${at(r)}L${at(r + l)}`;
        if (i % 3) near += line; else far += line;
      }
      const s = group(panel.land);
      path(s, near, { stroke: "#b8842c", "stroke-width": 16, opacity: 0.5 });
      path(s, far, { stroke: "#1c2410", "stroke-width": 22, opacity: 0.6 });
      streaks.push(s);
    }
    panel.ladder = path(n, "M480 560H1110M694 519H761V536M828 536V519H894", { stroke: "#cfc985", "stroke-width": 4 });
    corners(n);
    box(n, 219, 90, 122, 30, { fill: "#e2374b" });
    path(n, "M356 86v38", { stroke: "#e2374b", "stroke-width": 4 });
    const wide = (y, i) => [150, 736].includes(y) ? 26 : [188, 704].includes(y) ? 8 : 0;
    path(n, TICKS.map((y) => `M${101 + wide(y)} ${y}H200M1401 ${y}H${1499 - wide(y)}`).join(""), { class: "rule", "stroke-width": 7 });
    for (const x of [215, 347, 1137, 1269]) {
      box(n, x, 681, 44, 46, { rx: 9, fill: "none", class: "rule", "stroke-width": 5 });
      path(n, `M${x + 22} 687L${x + 34} 702H${x + 10}ZM${x + 22} 700L${x + 34} 716H${x + 10}ZM${x + 17} 712h10v10h-10z`, { fill: "currentColor" });
      path(n, `M${x - 2} 736h120M${x - 2} 968h120M${x - 2} 1058h120`, { class: "rule", "stroke-width": 4 });
      text(n, "TRM", x, 753, 14, 13);
      textRight(n, `${[215, 347, 1137, 1269].indexOf(x) + 1}/4`, x + 118, 753, 14, 13);
      text(n, "30417", x, 1034, 13, 12.5);
      textRight(n, "HW", x + 118, 1034, 13, 12.5);
    }
    path(n, "M1546 130V1200", { class: "rule", "stroke-width": 9 });
    panel.levels = group(n);
    panel.sign = group(n);
  }
  /* A block of light under a bright edge, as the engine blocks of the frame */
  function block(parent, x, y, w, h, shade) {
    box(parent, x, y, w, h, { fill: `url(#${shade})` });
    box(parent, x, y, w, 7, { fill: "#f1efc2" });
  }
  const limit = (v, a, b) => Math.max(a, Math.min(b, v));

  function drawFlight() {
    const n = panel.levels;
    clear(n);
    const push = (dash.speed - 60) * 3, lean = dash.turn * 1.6;
    const tilt = [lean, lean, -lean, -lean];
    [215, 347, 1137, 1269].forEach((x, i) => {
      const y = limit(LEVELS[i] - push + tilt[i], 160, 600);
      block(n, x, y, 117, 38, "flightBlock");
      const load = limit(Math.round([61, 64, 87, 58][i] + (dash.speed - 60) / 2 - tilt[i] / 6), 0, 99);
      text(n, String(load), x, 985, 30, 26, { "stroke-width": 6 });
      if (i < 2) {
        box(n, x, 811, 117, 142, { fill: i ? "#14707c" : "#1d5a86", opacity: 0.75 });
        if (i) path(n, Array.from({ length: 9 }, (_, k) => `M${x} ${824 + k * 14}h117`).join(""), { stroke: "#38b8b0", "stroke-width": 4, opacity: 0.6 });
        path(n, `M${x} ${i ? 811 + dash.speed : 815}h117`, { stroke: "#7fe6f0", "stroke-width": 9 });
      } else {
        box(n, x, i === 2 ? 806 : 796, 117, i === 2 ? 70 : 66, { fill: "#7a0f16", opacity: 0.8 });
        path(n, `M${x} ${i === 2 ? 818 : 851}h117`, { stroke: "#f2323a", "stroke-width": 9 });
      }
    });
    panel.land.setAttribute("transform", `translate(${800 + dash.turn * 6} 600) rotate(${dash.turn * 0.5}) translate(-800 -600)`);
    placeStreaks();
    /* the box in the middle: helm, call or order */
    clear(panel.sign);
    const s = panel.sign, sign = dash.auto || dash.mood !== "calm";
    show(panel.ladder, !sign);
    if (!sign) return;
    box(s, 600, 446, 402, 306, { fill: "#010b12", opacity: 0.82 });
    const ticks = Array.from({ length: 10 }, (_, i) => {
      const y = 493 + i * 23.5, in1 = [18, 6, 0, 0, 0, 0, 0, 0, 6, 18][i];
      return `M${558 + in1} ${y}H603M1000 ${y}H${1045 - in1}`;
    }).join("");
    path(s, "M605 446H995M592 469H1010M592 728H1010M605 752H995" + ticks, { class: "rule", "stroke-width": 6 });
    path(s, "M769 488H822M769 711H822M615 568V620M985 568V620", { stroke: "#ee8b62", "stroke-width": 9, "stroke-linecap": "round" });
    const [big, small, right] = dash.mood === "call" ? ["HAIL", "HARBOUR DESK", "C"] : dash.mood === "order" ? ["TO QUAY 9", "ORDER", "HW"] : ["AUTO-HELM", "30417", "HW"];
    const p = Math.min(33.6, 302 / big.length);
    text(s, big, 797 - big.length * p / 2, 582, 31, p, { "stroke-width": 7 });
    text(s, small, 646, 634, 14, 12.6);
    textRight(s, right, 946, 634, 14, 12.6);
  }
  function placeStreaks() {
    streaks.forEach((s, k) => {
      const q = (dash.shift + k / 3) % 1, size = 0.55 + q * 1.05;
      s.setAttribute("transform", `translate(800 610) scale(${round(size)})`);
      s.setAttribute("opacity", round(Math.sin(Math.PI * (0.12 + q * 0.76))));
    });
  }

  function buildEngines(n, top) {
    panel.engines = n;
    top(n, "engine");
    box(n, 0, 60, 260, 1100, { fill: "#071a4a", opacity: 0.28 });
    box(n, 1390, 200, 200, 960, { fill: "#0a1650", opacity: 0.32 });
    panel.charts = group(n);
    panel.maker = group(n);
    path(n, "M52 1200V96Q52 58 90 58H1510Q1548 58 1548 96V1200", { class: "rule", "stroke-width": 11 });
    path(n, "M52 1200V96Q52 58 90 58H1510Q1548 58 1548 96V1200", { stroke: "#c8fbf4", "stroke-width": 3, opacity: 0.6 });
    /* maker page: a windmill of our own where the film shows a car brand */
    const m = panel.maker;
    path(m, Array.from({ length: 24 }, (_, i) => `M${80 + i * 62} 70l-31 54l31 54l31 -54z`).join(""), { stroke: "var(--line)", "stroke-width": 1.5, opacity: 0.25 });
    for (let i = 0; i < 4; i++) path(m, "M800 520L786 350L852 372Z", { fill: "#d6b05a", transform: `rotate(${i * 90 + 20} 800 520)` });
    path(m, "M782 560L764 690H836L818 560", { stroke: "#d6b05a", "stroke-width": 10 });
    text(m, "MOLINET", 800 - 7 * 21, 740, 42, 42, { color: "#d6b05a", "stroke-width": 8 });
    text(m, "LIFT ENGINES SINCE 1961", 800 - 23 * 8, 830, 16, 16, { color: "#d6b05a", opacity: 0.7 });
  }
  function drawEngines() {
    const n = panel.charts, wait = dash.page === "maker";
    show(n, !wait);
    show(panel.maker, wait);
    if (wait) return;
    clear(n);
    corners(n);
    box(n, 1246, 90, 140, 34, { fill: "#d0243c", opacity: 0.9 });
    path(n, "M1232 86v42", { stroke: "#d0243c", "stroke-width": 5, opacity: 0.7 });
    ENGINES.forEach((e, k) => {
      const { x } = e, w = 283, lift = (dash.speed - 60) * 1.8 + (k < 2 ? -dash.turn : dash.turn);
      const at = (y) => round(limit(y - lift, 330, 700));
      box(n, x, 149, w, 604, { rx: 12, fill: "#010b10", "fill-opacity": 0.6, class: "rule", "stroke-width": 5 });
      path(n, Array.from({ length: 16 }, (_, i) => `M${x + 4} ${198 + i * 34.5}h${w - 8}`).join(""), { stroke: "var(--line)", "stroke-width": 2.5, opacity: 0.22 });
      const cut = [0, 53, 123, 195, w];
      path(n, e.steps.map((y, i) => `${i ? "L" : "M"}${x + cut[i]} ${y}H${x + cut[i + 1]}`).join(""), { stroke: "#9fdedb", "stroke-width": 6 });
      const jag = [385, 385, 385, 340, 352, 338, 352, 352, 352, 338, 352].map((y, i) => `${i ? "L" : "M"}${x + 6 + i * 25} ${y + (k * 37 + i * 13) % 17 - (k ? 20 : 0)}`).join("");
      path(n, jag, { stroke: "#2d86b0", "stroke-width": 4, opacity: 0.6 });
      path(n, e.line.map((y, i) => `${i ? "L" : "M"}${x + [0, 30, 100, 170, 242, w][i]} ${at(y)}`).join(""), { stroke: "#a08a58", "stroke-width": 4, opacity: 0.75 });
      e.blocks.forEach((y, i) => block(n, x + 5 + i * 69, at(y), 65, 40, "engineBlock"));
      path(n, `M${x + 220} 350v72M${x + 220} 500v36`, { stroke: "currentColor", "stroke-width": 5, opacity: 0.7 });
      const reading = (y) => ((700 - y) / 25).toFixed(2);
      textRight(n, reading(e.steps[3]), x + w - 14, 222, 11, 11.5);
      textRight(n, reading(at(e.blocks[3])), x + w - 14, 489, 11, 11.5);
      /* tables: frame down to 24556, design KSP_0002 below it */
      text(n, "TRM", x - 1, 771, 15, 14); textRight(n, "1/2", x + 116, 771, 15, 14);
      text(n, "TRM", x + 164, 771, 15, 14); textRight(n, "2/2", x + 281, 771, 15, 14);
      path(n, `M${x} 792h${w}M${x} 858h${w}`, { class: "rule", "stroke-width": 2.5, opacity: 0.6 });
      text(n, String(limit(Math.round(e.n + (dash.speed - 60) / 2), 0, 99)), x, 811, 31, 27, { "stroke-width": 7.5 });
      el(n, "circle", { cx: x + 175, cy: 826, r: 17, fill: "none", class: "rule", "stroke-width": 3, opacity: 0.6 });
      for (const dx of [0, 164]) { text(n, "30417", x + dx, 864, 14, 13); textRight(n, "HW", x + dx + 117, 864, 14, 13); }
      text(n, ["LIFT FORE", "LIFT AFT", "TRIM FORE", "TRIM AFT"][k], x, 903, 14.5, 13.8);
      text(n, ["REV", "OIL%", "ICE%", "SALT%"][k], x + 164, 903, 14.5, 13.8);
      for (let r = 0; r < 4; r++) {
        text(n, "MOTOR " + "ABCDEFGH"[(k % 2) * 4 + r], x, 928 + r * 21, 13, 12);
        text(n, (((k + 2) * 173 + r * 311 + dash.speed * 7) % 997 / 100).toFixed(2), x + 164, 928 + r * 21, 13, 12);
      }
    });
    /* key row of the design */
    path(n, "M89 1027h44v44h-44zM135 1027h44v44h-44zM135 1075h44v44h-44zM181 1075h44v44h-44z", { stroke: "#2c7dff", "stroke-width": 5 });
    path(n, "M123 1037v24l-24 -12zM157 1034l13 22h-26zM157 1112l13 -22h-26zM191 1085v24l24 -12z", { fill: "#54b4ff" });
    path(n, "M733 1073h44v44h-44zM781 1073h44v44h-44zM741 1096h28M791 1084l12 22l12 -22z", { stroke: "#f04438", "stroke-width": 5 });
    box(n, 1029, 1073, 45, 45, { fill: "#d8b83c" });
    path(n, "M1440 806l24 40h-48z", { stroke: "#e08a2c", "stroke-width": 5, opacity: dash.speed > 80 ? 1 : 0.2 });
  }

  function buildFile(g, d) {
    path(g, "M1345 369L1650 372L1720 439L1714 920H1291L1286 436Z", { fill: "#0a0e12", stroke: "#3d484d", "stroke-width": 5, "stroke-linejoin": "round" });
    path(g, "M1484 465L1503 452H1616L1636 467Z", { fill: "#0d5f7c" });
    const n = group(g, { color: "#5fd0cf" });
    box(n, 1339, 464, 322, 430, { fill: gradient(d, "file", [[0, "#033a55"], [0.35, "#012b43"], [0.7, "#011d32"], [1, "#022d45"]]) });
    /* scan lines every 6.4 pixels */
    path(n, Array.from({ length: 65 }, (_, i) => `M1356 ${round(475 + i * 6.4)}H1642`).join(""), { stroke: "#1b87a0", "stroke-width": 1.2, opacity: 0.42 });
    box(n, 1339, 464, 322, 430, { fill: gradient(d, "fileEdge", [[0, "#6fe4e6"], [0.012, "#2e9fb0"], [0.06, "#0a5470", 0], [0.92, "#0a5470", 0], [0.98, "#3aa9b4"], [1, "#a5f2e6"]], { x1: 0, y1: 0, x2: 1, y2: 0 }) });
    path(n, "M1484 466H1636", { stroke: "#8ff0ec", "stroke-width": 4 });
    box(n, 1371, 513, 282, 121, { rx: 6, fill: "#02405c", "fill-opacity": 0.35, stroke: "#176d80", "stroke-width": 1 });
    box(n, 1375, 517, 96, 112, { rx: 6, fill: "none", stroke: "#1f8494", "stroke-width": 1.2 });
    box(n, 1382, 523, 87, 101, { rx: 5, fill: "#033049", stroke: "#8fcfd0", "stroke-width": 1.6 });
    /* a warden of our own: cap, beard and collar */
    path(n, "M1384 622Q1390 602 1412 598L1416 584H1436L1440 598Q1461 602 1467 622Z", { fill: "#527e8c" });
    path(n, "M1410 552Q1408 590 1426 594Q1444 590 1442 552Z", { fill: "#7fa9b0" });
    path(n, "M1410 566Q1410 598 1426 601Q1442 598 1442 566Q1436 576 1426 574Q1416 576 1410 566Z", { fill: "#2a5262" });
    path(n, "M1404 553Q1406 533 1426 531Q1446 533 1448 553Q1426 545 1404 553Z", { fill: "#123c50" });
    path(n, "M1415 560h7M1430 560h7M1426 560v8M1420 580h12", { stroke: "#1d4555", "stroke-width": 1.8 });
    const lit = { color: "#8ee6da", "stroke-width": 1.5 }, dim = { color: "#2a8b9c", "stroke-width": 1.5 };
    text(n, "WARDEN", 1479, 533, 8.6, 7.8, lit);
    text(n, "OR-4417", 1479, 554, 10.5, 9.2, dim);
    path(n, "M1478 577L1587 577M1562 567H1661M1562 639H1661", { stroke: "#4fb6bd", "stroke-width": 1.3 });
    text(n, "STATUS", 1479, 588, 8.6, 7.8, lit);
    panel.status = group(n);
    el(n, "circle", { cx: 1613, cy: 581, r: 18, fill: "none", stroke: "#1f7f90", "stroke-width": 1.2 });
    el(n, "circle", { cx: 1613, cy: 581, r: 4.5, fill: "#3aa9b4" });
    /* a call stains the file too, as in 01_01_05 */
    panel.stain = box(n, 1339, 464, 322, 430, { fill: "#5a3cc0", opacity: 0.32 });
    /* emblem: a harbour lamp between two waves, drawn for the Watch */
    path(n, "M1487 653h18l4 7h-26zM1486 660v14h20v-14M1496 662v9M1464 678q8 -7 16 0t16 0t16 0t16 0", { stroke: "#2fa0ae", "stroke-width": 1.8, "stroke-linejoin": "round" });
    text(n, "HARBOUR WATCH", 1467, 685, 4.2, 4.6, { color: "#2fa0ae", "stroke-width": 0.8 });
    path(g, [[1669, 476], [1669, 484], [1690, 476], [1700, 476], [1690, 487], [1700, 487], [1690, 497], [1700, 497], [1690, 510], [1700, 510], [1690, 520], [1700, 520], [1690, 531], [1700, 531], [1698, 544]].map(([x, y]) => `M${x} ${y}h.01`).join(""), { stroke: "#6a6a62", "stroke-width": 7, "stroke-linecap": "square" });
  }

  function drawDash() {
    /* a call stains every display; an order only the flight one */
    panel.flight.setAttribute("class", "display " + dash.mood);
    panel.engines.setAttribute("class", "display " + (dash.mood === "call" ? "call" : "calm"));
    show(panel.stain, dash.mood === "call");
    drawFlight();
    drawEngines();
    clear(panel.status);
    const word = { calm: "ON PATROL", call: "HAILED", order: "RECALLED" }[dash.mood];
    text(panel.status, word, 1479, 610, 10.5, 9.2, { color: dash.mood === "calm" ? "#2a8b9c" : "#8ee6da", "stroke-width": 1.5 });
    panel.sign.setAttribute("class", dash.mood === "call" ? "ringing" : "");
    $("helm").setAttribute("aria-pressed", dash.auto);
    $("helm").disabled = dash.mood !== "calm";
    $("maker").setAttribute("aria-pressed", dash.page === "maker");
    $("call").textContent = { calm: "C Call", call: "C Answer", order: "C Acknowledge" }[dash.mood];
    const at = whichLook();
    for (let i = 0; i < 4; i++) $("look" + i).setAttribute("aria-pressed", i === at);
  }
  const whichLook = () => dash.look ?? (narrow.matches ? 1 : 0);
  function frameDash() {
    D.look(...[[0, 180, 1750, 730], [60, 476, 440, 330], [682, 478, 440, 324], [1284, 366, 440, 540]][whichLook()]);
  }
  function look(i) {
    dash.look = i;
    click(240);
    frameDash();
    drawDash();
    tell(["The whole panel.", "Flight: levels of the four engines on both sides, the ground scan in the middle.", "Engines: one column each. They follow the speed and the helm.", "File: the warden who flies this craft."][i]);
  }
  const tell = (line) => { $("dashSay").textContent = line; };
  function helm() {
    if (dash.mood !== "calm") return;
    dash.auto = !dash.auto;
    if (dash.auto) { dash.speed = 60; dash.turn = 0; }
    click(dash.auto ? 420 : 200, 0.15, "triangle");
    drawDash();
    tell(dash.auto ? "The auto-helm has the craft: speed 60, straight ahead." : "The helm is yours. Arrows steer and change speed.");
  }
  function fly(turnBy, speedBy) {
    if (dash.auto) { dash.auto = false; }
    dash.turn = limit(dash.turn + turnBy, -30, 30);
    dash.speed = limit(dash.speed + speedBy, 10, 99);
    click(150 + dash.speed);
    drawDash();
    tell(`By hand: speed ${dash.speed}, ${dash.turn === 0 ? "straight ahead" : Math.abs(dash.turn) + " degrees to " + (dash.turn < 0 ? "port" : "starboard")}.${dash.speed > 80 ? " The engines run hot." : ""}`);
  }
  function call() {
    dash.mood = { calm: "call", call: "order", order: "calm" }[dash.mood];
    click({ call: 660, order: 330, calm: 220 }[dash.mood], 0.4, "triangle");
    drawDash();
    tell({
      call: "The harbour desk is calling, and its signal stains every display. C answers.",
      order: "Order: two entries, one strand. Bring both files to quay 9. C acknowledges.",
      calm: "Order taken. The displays go back to normal.",
    }[dash.mood]);
  }
  function maker() {
    dash.page = dash.page === "maker" ? "engines" : "maker";
    click(240);
    drawDash();
    tell(dash.page === "maker" ? "The maker page covers the engine display." : "The engine charts are back.");
  }
  function flight(dt) {
    if (view !== "dash" || calm.matches) return false;
    dash.shift = (dash.shift + dt * dash.speed / 60 / 4200) % 1;
    placeStreaks();
    return true;
  }

  /* ---- navigation ---- */
  let view = "archive";
  function open(name) {
    view = name;
    for (const v of ["archive", "dash"]) {
      $("view-" + v).hidden = v !== name;
      $("tab-" + v).setAttribute("aria-selected", v === name);
      $("tab-" + v).setAttribute("tabindex", v === name ? "0" : "-1");
    }
    if (name === "archive") return;
    if (arc.running) { stop(); keys(); }
    if (!panel.root) {
      buildDash();
      tell("Patrol craft H30417, on auto-helm. Steer it, look closer at a display, or take a call.");
    }
    frameDash();
    drawDash();
    if (!calm.matches) start(flight);
  }
  for (const [here, there] of [["archive", "dash"], ["dash", "archive"]]) {
    $("tab-" + here).addEventListener("click", () => open(here));
    $("tab-" + here).addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      e.stopPropagation();
      open(there);
      $("tab-" + there).focus();
    });
  }

  const onStrips = {
    ArrowLeft: () => choose(arc.sel - 1), ArrowRight: () => choose(arc.sel + 1),
    ArrowUp: () => turn(-1), ArrowDown: () => turn(1), PageUp: () => turn(-12), PageDown: () => turn(12),
    "[": () => setFilm(arc.films[arc.sel] - 1), "]": () => setFilm(arc.films[arc.sel] + 1),
    " ": run, z: lens, a: () => put("a"), b: () => put("b"), Enter: openCards, r: again,
  };
  for (let i = 1; i <= FILMS.length; i++) onStrips[i] = () => setFilm(i - 1);
  const KEYS = {
    error: { Enter: readByEye },
    strips: onStrips,
    cards: { 1: () => setTab(0), 2: () => setTab(1), 3: () => setTab(2), 4: () => setTab(3), v: check, Enter: check, x: otherSide, Escape: backToFilms, r: again },
    dash: {
      0: () => look(0), 1: () => look(1), 2: () => look(2), 3: () => look(3), Escape: () => look(0),
      ArrowLeft: () => fly(-5, 0), ArrowRight: () => fly(5, 0), ArrowUp: () => fly(0, 5), ArrowDown: () => fly(0, -5),
      p: helm, c: call, m: maker,
    },
  };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "F1" || e.key === "F2") { e.preventDefault(); return open(e.key === "F1" ? "archive" : "dash"); }
    /* a focused button keeps its own Enter and Space */
    if ((e.key === "Enter" || e.key === " ") && e.target.closest?.("button, a")) return;
    const map = KEYS[view === "dash" ? "dash" : arc.stage];
    const act = map[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!act) return;
    e.preventDefault();
    act();
  });

  const wire = {
    read: readByEye, stripLeft: () => choose(arc.sel - 1), stripRight: () => choose(arc.sel + 1),
    filmBack: onStrips["["], filmNext: onStrips["]"], windUp: () => turn(-1), windDown: () => turn(1),
    run, lens, putA: () => put("a"), putB: () => put("b"), open: openCards,
    tab0: () => setTab(0), tab1: () => setTab(1), tab2: () => setTab(2), tab3: () => setTab(3),
    check, other: otherSide, back: backToFilms, again,
    look0: () => look(0), look1: () => look(1), look2: () => look(2), look3: () => look(3),
    helm, steerLeft: () => fly(-5, 0), steerRight: () => fly(5, 0), faster: () => fly(0, 5), slower: () => fly(0, -5), call, maker,
  };
  for (const [id, fn] of Object.entries(wire)) $(id).addEventListener("click", fn);

  buildError();
  buildStrips();
  buildCards();

  /* wind the films by dragging them, or with the wheel */
  let drag = null;
  A.svg.addEventListener("pointerdown", (e) => { if (arc.stage === "strips") drag = e.clientY; });
  window.addEventListener("pointermove", (e) => {
    if (drag === null) return;
    const rows = Math.trunc((drag - e.clientY) / 14);
    if (!rows) return;
    drag -= rows * 14;
    turn(rows);
  });
  for (const end of ["pointerup", "pointercancel"]) window.addEventListener(end, () => { drag = null; });
  A.svg.addEventListener("wheel", (e) => {
    if (arc.stage !== "strips") return;
    e.preventDefault();
    turn(Math.sign(e.deltaY));
  }, { passive: false });

  narrow.addEventListener("change", () => {
    arc.lens = narrow.matches;
    refresh();
    if (panel.root) { frameDash(); drawDash(); }
  });
  calm.addEventListener("change", () => {
    if (calm.matches && arc.running) { stop(); placeRolls(0); keys(); }
    if (!calm.matches && view === "dash") start(flight);
  });

  arc.lens = narrow.matches;
  again();
  open("archive");

  /* fake-os inspection hooks, not from the film */
  window.BESSONA = { open, archive: arc, dash, get view() { return view; }, moving: () => jobs.size > 0 };
})();
