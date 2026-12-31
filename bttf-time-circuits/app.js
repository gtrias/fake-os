"use strict";
/* HOMECOMING — tribute to the time circuits of Back to the Future (1985).
   Labels as in the dossier: A- = measured on a frame, I = inference,
   own = invented for the tribute. Rows are drawn in units of the corrected
   frame (1662 x 363 for each box); the speed box in pixels of its frame. */
(() => {
  const $ = (id) => document.getElementById(id);
  const FRAME = 1001 / 24;                                  /* one film frame, ms */
  const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- segments, traced over the corrected frame (A-) ---------- */
  const SEG = {
    a: "29.5 17 31 13 46 12 80 12.5 82.5 16.5 75 24 60 25 36 24.5",
    b: "86 20 89 25.5 85 62 82.5 68 77 71.5 72 65 77 27",
    c: "77.5 77 81 81 81.5 88 75.5 125.5 70 129 64 121 69 83.5",
    d: "68 132 65 136 18 135.5 14 132 22 124 43 122.5 61.5 123.5",
    e: "20 76 25.5 83 21 120 11 128.5 8.5 126 8 120 14 80.5",
    f: "25 19.5 32.5 28 28 64 20 70.5 16 66 16.5 55 21 24.5",
    g: "73 73 68 80 27.5 80.5 23.5 74.5 30 67.5 67 68",
    /* the month has more strokes: stem and long diagonals seen in the film,
       the others own */
    i: "56 25.5 61.5 30.5 56 68 49 74.5 43 70 43 64.5 48 32.5",
    l: "49.5 77 55.5 82 50 123.5 46 128 42.5 129 37 125.5 36 122 40 85",
    p: "34 27 42 29 70 62 69 70 62 70 33 38",
    q: "68 77 76 79 73 87 33 121 26 122 27 114",
    h: "35 27 42 29 53 59 51 70 45 66 33 38",
    k: "74 27 75 38 58 65 51 70 51 59 67 29",
    n: "50 78 57 81 66 111 64 122 57 119 47 88",
    r: "73 73 68 80 52 80 47 74 53 68 67 68",
    s: "29.5 17 31 13 46 12 60 12.4 61.5 18 56 24.8 36 24.5",
    t: "68 12.5 77 13 88 27 85 62 82.5 68 77 71.5 72 65 75 32 67 24.8 63.5 19",
    u: "77.5 77 81 81 79.5 114 67 135.7 57 136 53.5 130 58 123 66 111 69 83.5",
    v: "47 122.5 51.5 126 50 135.9 18 135.5 14 132 22 124",
  };
  const DIGITS = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "fgecd", "abc", "abcdefg", "abcfg"];
  const LETTERS = {
    A: "abcefg", B: "efgstuv", C: "adef", D: "efstuv", E: "adefg", F: "aefg", G: "acdefr", J: "bcde", L: "def",
    M: "bcefhk", N: "bcefp", O: "abcdef", P: "abefg", R: "abefgn", S: "acdfg", T: "ail", U: "bcdef", V: "befq", Y: "hkl",
  };
  const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* ---------- lettering of the tapes: own strokes on a 28 x 22 grid ---------- */
  const TYPE = {
    A: [30, "M0 22 12 0H18L30 22M6 14.5H24"], D: [28, "M0 0H17Q28 0 28 10V12Q28 22 17 22H0Z"], E: [26, "M26 0H0V22H26M0 11H24"],
    F: [25, "M25 0H0V22M0 11H22"], G: [28, "M28 5Q28 0 20 0H8Q0 0 0 8V14Q0 22 8 22H20Q28 22 28 14V12H16"], H: [28, "M0 0V22M28 0V22M0 11H28"],
    I: [0, "M0 0V22"], L: [24, "M0 0V22H24"], M: [32, "M0 22V0L16 20 32 0V22"], N: [28, "M0 22V0L28 22V0"],
    O: [28, "M8 0H20Q28 0 28 8V14Q28 22 20 22H8Q0 22 0 14V8Q0 0 8 0Z"], P: [27, "M0 22V0H20Q27 0 27 6.5T20 13H0"],
    R: [28, "M0 22V0H20Q27 0 27 6T20 12H0M17 12 28 22"], T: [28, "M0 0H28M14 0V22"], U: [28, "M0 0V14Q0 22 8 22H20Q28 22 28 14V0"],
    W: [38, "M0 0 9 22 19 2 29 22 38 0"], X: [28, "M0 0 28 22M28 0 0 22"], Y: [28, "M0 0 14 12 28 0M14 12V22"],
    8: [26, "M7 0H19Q25 0 25 5.5T19 11H7Q1 11 1 5.5T7 0ZM7 11H19Q26 11 26 16.5T19 22H7Q0 22 0 16.5T7 11Z"],
  };

  /* ---------- drawing helpers ---------- */
  const NS = "http://www.w3.org/2000/svg";
  function add(parent, tag, attrs) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent.appendChild(el);
    return el;
  }
  const poly = (s) => "M" + s + "Z";
  /* A strip of tape with a centred word, a little wider than its grid and
     narrowed when the strip is short. */
  function tape(parent, word, [x, y, w, h], cap, cls) {
    const g = add(parent, "g", { class: "tape " + cls });
    add(g, "rect", { x, y, width: w, height: h });
    const s = cap / 28.6, gap = 12;
    let letters = 0, spaces = -gap;
    for (const ch of word) if (ch === " ") spaces += 22; else { letters += TYPE[ch][0]; spaces += gap; }
    const sx = Math.min(1.12, ((w * .9) / s - spaces) / letters);
    let at = x + (w - (letters * sx + spaces) * s) / 2;
    const top = y + (h - 22 * s) / 2;
    for (const ch of word) {
      if (ch === " ") { at += 22 * s; continue; }
      add(g, "path", { d: TYPE[ch][1], transform: `translate(${at.toFixed(1)} ${top.toFixed(1)}) scale(${(s * sx).toFixed(3)} ${s.toFixed(3)})` });
      at += (TYPE[ch][0] * sx + gap) * s;
    }
  }
  /* One character in its cell; returns the function that lights its strokes. */
  function cell(parent, x, y, names, dot) {
    const g = add(parent, "g", { transform: `translate(${x} ${y})` }), parts = {};
    for (const n of names) parts[n] = add(g, "path", { d: poly(SEG[n]), class: "seg" });
    if (dot) parts["."] = add(g, "circle", { cx: 88, cy: 128, r: 7, class: "seg" });
    return (lit) => { for (const n in parts) parts[n].setAttribute("class", lit.includes(n) ? "seg on" : "seg"); };
  }

  /* ---------- S1: the rows ---------- */
  /* Windows, digits and tapes on the corrected frame (A-). The tapes are stuck
     by hand, so every row has its own. */
  const WINDOWS = {                                         /* left, width, first cell, pitch, cells */
    month: [45, 322, 62, 92, 3], day: [414, 190, 414, 96, 2], year: [673, 392, 672, 98, 4],
    hour: [1166, 188, 1161, 98, 2], min: [1423, 193, 1421, 97, 2],
  };
  const ROWS = {
    next: { id: "rowNext", name: "WHEN TO NEXT", tag: [528, 263, 616, 51], am: [1117, 126, 1077], colon: 1389, tapes: [[60, 26, 264, 48], [432, 26, 153, 46], [774, 27, 184, 47], [1176, 28, 183, 47], [1452, 30, 144, 47]] },
    now: { id: "rowNow", name: "HERE AND NOW", tag: [563, 258, 513, 58], am: [1103, 128, 1066], colon: 1383, tapes: [[71, 29, 265, 49], [424, 30, 166, 41], [762, 28, 204, 45], [1147, 25, 211, 46], [1435, 30, 164, 43]] },
    left: { id: "rowLeft", name: "WHEN YOU LEFT", tag: [469, 257, 730, 58], am: [1115, 130, 1069], colon: 1395, tapes: [[84, 26, 249, 49], [433, 27, 138, 52], [789, 21, 173, 48], [1166, 20, 190, 49], [1453, 28, 147, 46]] },
  };
  function buildRow(key) {
    const R = ROWS[key], svg = $(R.id), top = 93;
    svg.setAttribute("class", "row " + key);
    ["MONTH", "DAY", "YEAR", "HOUR", "MIN"].forEach((w, i) => tape(svg, w, R.tapes[i], 25, "field"));
    const put = {};
    for (const f in WINDOWS) {
      const [x, w, first, pitch, n] = WINDOWS[f];
      add(svg, "rect", { x, y: top, width: w, height: 150, class: "window" });
      /* a nested picture cuts the figures at the edge of the window */
      const hole = add(svg, "svg", { x, y: top, width: w, height: 150, class: f === "month" ? "month" : "digits" });
      put[f] = [];
      for (let i = 0; i < n; i++) put[f].push(cell(hole, first + i * pitch - x, 0, f === "month" ? Object.keys(SEG) : [..."abcdefg"], f !== "month"));
      add(svg, "path", { d: `M${x} ${top}V${top + 150}H${x + w}`, class: "lip" });
    }
    const [ax, ay, tagX] = R.am;
    tape(svg, "AM", [tagX, 77, 92, 34], 25, "field");
    tape(svg, "PM", [tagX, 158, 92, 34], 25, "field");
    const led = (x, y, cls) => { add(svg, "circle", { cx: x, cy: y, r: 16, class: "socket" }); return add(svg, "circle", { cx: x, cy: y, r: 14, class: cls }); };
    const am = led(ax, ay, "led"), pm = led(ax - 2, 211, "led");
    for (const y of [146, 191]) led(R.colon, y, "led colon");
    tape(svg, R.name, R.tag, 32, "name");
    R.svg = svg;
    R.write = (d) => {
      const h = d.h % 12 || 12, two = (n) => String(n).padStart(2, "0");
      const text = { month: MONTHS[d.m - 1], day: two(d.d), year: String(d.y).padStart(4, "0"), hour: two(h), min: two(d.min) };
      for (const f in put) put[f].forEach((set, i) => set(f === "month" ? LETTERS[text[f][i]] : DIGITS[text[f][i]]));
      am.setAttribute("class", d.h < 12 ? "led on" : "led");
      pm.setAttribute("class", d.h < 12 ? "led" : "led on");
    };
  }
  /* 0 dark, 1 dim, 2 full; the month has its own lamps and comes later (A-) */
  function level(key, digits, month) {
    const R = ROWS[key];
    R.level = [digits, month];
    R.svg.setAttribute("data-digits", digits);
    R.svg.setAttribute("data-month", month);
    R.svg.setAttribute("aria-label", R.name + ": " + (digits ? say(S[key]) : "dark"));
  }

  /* ---------- dates ---------- */
  const daysIn = (m, y) => m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
  const say = (d) => `${d.d} ${LONG[d.m - 1]} ${String(d.y).padStart(4, "0")}, ${d.h % 12 || 12}:${String(d.min).padStart(2, "0")} ${d.h < 12 ? "AM" : "PM"}`;
  /* MMDDYYYY, or MMDDYYYYHHMM with a 24-hour clock (own) */
  function read(text, old) {
    if (text.length !== 8 && text.length !== 12) return { error: "Type eight digits, MMDDYYYY. Add HHMM if you want an hour." };
    const n = (a, b) => Number(text.slice(a, b));
    const d = { m: n(0, 2), d: n(2, 4), y: n(4, 8), h: old.h, min: old.min };
    if (text.length === 12) { d.h = n(8, 10); d.min = n(10, 12); }
    if (d.m < 1 || d.m > 12) return { error: `There is no month ${text.slice(0, 2)}. Month first, then day.` };
    if (d.d < 1 || d.d > daysIn(d.m, d.y)) return { error: `${LONG[d.m - 1]} ${text.slice(4, 8)} has no day ${text.slice(2, 4)}.` };
    if (d.h > 23 || d.min > 59) return { error: `There is no hour ${text.slice(8, 10)}:${text.slice(10)}. Use 0000 to 2359.` };
    return d;
  }
  function minuteLater(o) {
    const d = { ...o };
    if (++d.min < 60) return d; d.min = 0;
    if (++d.h < 24) return d; d.h = 0;
    if (++d.d <= daysIn(d.m, d.y)) return d; d.d = 1;
    if (++d.m <= 12) return d; d.m = 1;
    d.y = (d.y + 1) % 10000;
    return d;
  }

  /* ---------- state ---------- */
  const today = new Date();
  const S = {
    power: false, typed: "", speed: 0, drive: "still",      /* still, go, brake, jump, held */
    next: { m: 4, d: 23, y: 1616, h: 17, min: 40 },
    now: { m: today.getMonth() + 1, d: today.getDate(), y: today.getFullYear(), h: today.getHours(), min: today.getMinutes() },
    left: { m: 2, d: 29, y: 1972, h: 11, min: 5 },
    era: 0, spark: 0, burst: 0, glow: 0,
  };
  const KEYS = ["next", "now", "left"];
  const timers = {};                                        /* one queue for each job */
  function stop(job) { (timers[job] || []).forEach(clearTimeout); timers[job] = []; }
  function after(job, ms, fn) { (timers[job] ??= []).push(setTimeout(fn, ms)); }
  const status = (text) => { $("status").textContent = text; };

  /* Measured (A-): the row stays dark for five film frames, all the figures
     come on together, dim and then full, and the month one frame later. */
  function light(key, wait = 5) {
    stop(key);
    level(key, 0, 0);
    [[1, 0], [2, 0], [2, 1], [2, 2]].forEach(([d, m], i) => after(key, (wait + i) * FRAME, () => {
      if (!i) ROWS[key].write(S[key]);
      level(key, d, m);
    }));
  }
  function power() {
    if (S.drive === "jump") return;
    S.power = !S.power;
    $("power").setAttribute("aria-pressed", String(S.power));
    $("pad").setAttribute("class", S.power ? "pad live" : "pad");
    if (S.power) {
      KEYS.forEach((k) => light(k, 6));
      status(S.speed === 88 ? "The panel is on. Brake, and get to 88 again." : "Type a date: month, day, year. Then Enter.");
    } else {
      KEYS.forEach((k) => { stop(k); level(k, 0, 0); });
      S.typed = ""; showTyped();
      status("The panel is off. The car still runs, but it will not jump.");
    }
  }

  /* ---------- keypad ---------- */
  function showTyped() {
    const t = S.typed.padEnd(12, "·");
    $("typed").textContent = [t.slice(0, 2), t.slice(2, 4), t.slice(4, 8), t.slice(8, 10), t.slice(10)].join(" ");
  }
  const awake = () => S.power || (status("The panel is off. Press Power first."), false);
  function digit(n) {
    if (!awake() || S.typed.length === 12) return;
    S.typed += n; showTyped();
  }
  function undo() { S.typed = S.typed.slice(0, -1); showTyped(); }
  function clear() { S.typed = ""; showTyped(); }
  function enter() {
    if (!awake()) return;
    if (S.drive === "jump") { status("Wait until the jump ends."); return; }
    /* the fourth light is on while the finger presses, about 0.4 s (A-) */
    stop("enter");
    $("enterLight").setAttribute("class", "light white on");
    after("enter", 400, () => $("enterLight").setAttribute("class", "light white"));
    const d = read(S.typed, S.next);
    if (d.error) { status(d.error); if (S.typed.length >= 8) clear(); return; }
    clear();
    S.next = d;
    light("next");
    status(`Next: ${say(d)}. Now accelerate to 88.`);
  }

  /* ---------- S2: the speed box ---------- */
  let speedCells;
  function buildSpeed() {
    const svg = $("speedBox");
    /* dashboard, from the outlines of the frame (A-); no lettering */
    add(svg, "path", { d: "M0 398 180 385 390 376 500 404 660 392V560H0Z", class: "dash-base" });
    add(svg, "path", { d: "M823 372V297H1080V384H740Z", class: "slab" });
    add(svg, "path", { d: "M823 297H1080", class: "edge" });
    add(svg, "path", { d: "M660 382 800 374 1080 384V560H660Z", class: "slab" });
    add(svg, "path", { d: "M660 382 740 380 800 366 830 380 1080 384", class: "edge" });
    add(svg, "path", { d: "M823 472V408H1080M845 434H1050M890 472H1010L1022 466H1080", class: "edge thin" });
    add(svg, "circle", { cx: 733, cy: 498, r: 40, class: "slab knob" });
    add(svg, "path", { d: "M0 381 60 384 390 374Q480 392 540 450T650 580V600H480V530Q450 456 360 454L60 460 0 462Z", class: "wheel" });
    add(svg, "path", { d: "M390 374Q480 392 540 450T650 580", class: "edge" });
    /* the box: front, end cap, window with its torn right edge (A-) */
    add(svg, "path", { d: "M21 217 446 214 481 228Q487 232 487 240V360Q487 370 478 370L446 367 21 372Q15 372 15 366V223Q15 217 21 217Z", class: "case" });
    add(svg, "path", { d: "M437 217H452V367H437Z", class: "gap" });
    add(svg, "path", { d: "M452 218 480 230Q485 233 485 240V360Q485 368 477 368L452 366Z", class: "cap" });
    add(svg, "path", { d: "M102 228 366 224 365 252 359 280 355 302 353 326 352 352 358 364 102 366Z", class: "hole" });
    for (const x of [113, 196]) {
      add(svg, "rect", { x, y: 239, width: 66, height: 116, class: "module" });
      add(svg, "path", { d: `M${x + 66} 236V358`, class: "glint" });
    }
    const g = add(svg, "g", { class: "row speed", transform: "translate(113 245) scale(.69)" });
    speedCells = [cell(g, 0, 0, [..."abcdefg"], false), cell(g, 121, 0, [..."abcdefg"], true)];
    /* left strips, own words; the frame cuts the box here, so its left end is provisional */
    tape(svg, "GO", [23, 226, 73, 47], 17, "name");
    tape(svg, "AT", [23, 273, 61, 48], 17, "name");
    tape(svg, "88", [23, 321, 61, 47], 22, "field");
  }
  function showSpeed() {
    const t = String(S.speed).padStart(2, " ");
    speedCells[0](t[0] === " " ? "" : DIGITS[t[0]]);
    speedCells[1](DIGITS[t[1]] + ".");                      /* the second dot is always on (A-) */
    $("speedBox").setAttribute("aria-label", `Speed ${S.speed}`);
  }

  /* How long each number stays (ms). Measured: 86, 87 and the fall from 87 to
     83. The rest is own: the film never shows a whole run. */
  const climb = (v) => v === 87 ? 400 : v === 86 ? 500 : v >= 80 ? 260 : 45 + v * .5;
  const fall = (v) => v >= 83 ? 270 : 45;
  function step() {
    stop("drive");
    if (S.drive === "go") {
      if (S.speed === 88) { S.power ? jump() : hold(); return; }
      after("drive", climb(S.speed), () => { S.speed++; showSpeed(); step(); });
    } else if (S.drive === "brake") {
      if (S.speed === 0) { S.drive = "still"; return; }
      after("drive", fall(S.speed), () => { S.speed--; showSpeed(); step(); });
    }
  }
  function drive(what) {
    S.drive = what;
    $("go").setAttribute("aria-pressed", String(what === "go"));
    step();
    wake();
  }
  function hold() {
    drive("held");
    status("88, and nothing happens: the panel is off.");
  }
  function go() {
    if (S.drive === "jump") return;
    if (S.drive === "go") { brake(); return; }
    if (S.speed === 88) { status("Brake first, then get to 88 again."); return; }
    drive("go");
    status(S.power ? "Accelerating. At 88 you jump." : "Accelerating with the panel off.");
  }
  function brake() {
    if (S.drive === "jump" || S.speed === 0) return;
    drive("brake");
    status("Braking.");
  }

  /* The jump. On the clip (A-): 88 with sparks, the light covers the glass from
     0.45 s to 0.85 s, a cut to a dark field, 88 for 0.33 s more, and the fall. */
  const JUMP = { burst: 450, white: 867, cut: 933, hold: 330 };
  let jumpAt = 0;
  function jump() {
    drive("jump");
    jumpAt = performance.now();
    status("88.");
    after("drive", JUMP.cut, () => {
      /* the present goes to the last row and the destination becomes the present;
         the destination stays. The first trip of the film reads like this (A-). */
      S.left = S.now; S.now = S.next;
      S.era = 1 - S.era; S.spark = S.burst = 0; S.glow = 1;
      KEYS.forEach((k) => light(k));                        /* all three dark at once: own */
      startClock();
      status(`You are in ${say(S.now)}. You left ${say(S.left)}.`);
      after("drive", JUMP.hold, () => { S.speed = 87; showSpeed(); drive("brake"); });
    });
  }

  /* ---------- the view through the glass: own drawing ---------- */
  const canvas = $("glass"), ctx = canvas.getContext("2d");
  let travel = 0, last = 0, frame = 0;
  const spread = (i, n) => ((i * 7919) % 997) / 997 * n;    /* fixed scatter */
  function scene() {
    const w = canvas.width, h = canvas.height, k = w / 1080, horizon = 212;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = "#020203"; ctx.fillRect(0, 0, 1080, 560);
    const ground = ctx.createLinearGradient(0, horizon, 0, 400);
    ground.addColorStop(0, S.era ? "#2b2b27" : "#08090b"); ground.addColorStop(1, S.era ? "#171a17" : "#15171b");
    if (S.era) {                                            /* a field at night */
      ctx.fillStyle = "#0d0c0b";
      ctx.beginPath(); ctx.moveTo(0, horizon);
      for (let x = 0; x <= 1080; x += 12) ctx.lineTo(x, horizon - 90 - 34 * Math.sin(x * .011) - 14 * Math.sin(x * .05) - spread(x + 3, 13));
      ctx.lineTo(1080, horizon); ctx.fill();
    }
    ctx.fillStyle = ground; ctx.fillRect(0, horizon, 1080, 348);
    for (let i = 0; i < 14; i++) {                          /* lamps, or fence posts, that come closer */
      const z = 1 - ((i / 14 + travel) % 1), s = 1 / (z * 9 + .25), side = i % 2 ? 1 : -1;
      const x = 640 + side * (150 + spread(i, 60)) * s * 1.5, y = horizon + 26 * s, tall = (S.era ? 30 : 120) * s;
      if (x < -200 || x > 1280) continue;
      ctx.strokeStyle = S.era ? "#2b2a27" : "#191b20"; ctx.lineWidth = Math.max(1, 3 * s);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - tall); ctx.stroke();
      if (S.era) continue;
      const r = Math.max(1.6, 5 * s), glow = ctx.createRadialGradient(x, y - tall, 0, x, y - tall, r * 5);
      glow.addColorStop(0, "#fff6e0"); glow.addColorStop(.2, "rgba(255,226,190,.8)"); glow.addColorStop(1, "rgba(255,200,150,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - r * 5, y - tall - r * 5, r * 10, r * 10);
      ctx.fillStyle = "rgba(200,205,215,.05)"; ctx.fillRect(x - 5 * s, y, 10 * s, 60 * s);
    }
    if (S.spark && !quiet.matches) {
      const n = Math.floor(S.spark * 5);                    /* three positions, no flicker */
      ctx.strokeStyle = "rgba(150,175,255,.85)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(300 + n * 170, 0); ctx.lineTo(360 + n * 120, 150); ctx.stroke();
    }
    const size = S.spark ? Math.max(120, S.burst * 1500) : 0;
    if (size && !quiet.matches) {
      const x = 170 + 160 * S.spark + 170 * S.burst, y = 205, r = 60 + size, g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "#fff"); g.addColorStop(.5, "#fbffff"); g.addColorStop(.68, "rgba(150,225,225,.65)"); g.addColorStop(1, "rgba(60,120,120,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 560);
    } else if (S.burst) {                                   /* reduced motion: a soft veil, no flash */
      ctx.fillStyle = `rgba(170,190,200,${.3 * S.burst})`; ctx.fillRect(0, 0, 1080, 560);
    }
    /* the light falls on the box, and stays a moment after the cut (A-) */
    $("speedBox").setAttribute("style", `--shine:${quiet.matches ? 0 : Math.max(S.burst, S.glow).toFixed(2)};--night:${S.era}`);
  }
  function tick(t) {
    const dt = Math.min(100, t - last); last = t;
    if (!quiet.matches) travel = (travel + dt / 1000 * S.speed / 260) % 1;
    if (S.drive === "jump") {
      const at = t - jumpAt;
      if (at < JUMP.cut) {
        S.spark = Math.max(.01, Math.min(1, at / JUMP.burst));
        S.burst = Math.max(0, Math.min(1, (at - JUMP.burst) / (JUMP.white - JUMP.burst)));
      }
    }
    S.glow = Math.max(0, S.glow - dt / 1300);
    scene();
    frame = S.speed || S.drive !== "still" ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function fit() {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * d)); canvas.height = Math.max(1, Math.round(r.height * d));
    scene();
  }

  /* ---------- the present runs ---------- */
  /* The first trip arrives at 01:21 and the still reads 01:22, so it moves (I). */
  function startClock(ms = 60000) {
    stop("clock");
    after("clock", ms, () => { S.now = minuteLater(S.now); if (S.power && ROWS.now.level[0] === 2) { ROWS.now.write(S.now); level("now", ...ROWS.now.level); } startClock(); });
  }

  /* ---------- input ---------- */
  const ACTIONS = { enter, undo, clear, go, brake, power };
  function act(name) { ACTIONS[name] ? ACTIONS[name]() : digit(name); }
  for (const id of ["pad", "deck"]) {
    $(id).addEventListener("click", (ev) => { const b = ev.target.closest("[data-do]"); if (b) act(b.dataset.do); });
    /* a mouse press does not take the focus, so Enter still sets the date */
    $(id).addEventListener("mousedown", (ev) => { if (ev.target.closest("[data-do]")) ev.preventDefault(); });
  }
  const BOUND = { Enter: "enter", Backspace: "undo", Escape: "clear", ArrowUp: "go", ArrowDown: "brake", p: "power", P: "power" };
  window.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === "Enter" && ev.target.closest && ev.target.closest("a, button")) return;
    const name = /^\d$/.test(ev.key) ? ev.key : BOUND[ev.key];
    if (!name) return;
    ev.preventDefault();
    if (!ev.repeat || name === "undo") act(name);
  });

  /* ---------- start ---------- */
  KEYS.forEach((k) => { buildRow(k); ROWS[k].write(S[k]); level(k, 0, 0); });
  buildSpeed(); showSpeed(); showTyped(); fit();
  new ResizeObserver(fit).observe(canvas);
  quiet.addEventListener("change", scene);
  power();
  startClock(60000 - today.getSeconds() * 1000);

  /* Hooks for tests and captures, not film UI. */
  window.HOMECOMING = {
    S, ROWS, LETTERS, MONTHS, strokes: Object.keys(SEG), read, minuteLater, climb, fall, FRAME, JUMP, level,
    show(state) {                                           /* a still picture */
      Object.keys(timers).forEach(stop);
      cancelAnimationFrame(frame); frame = 0;
      Object.assign(S, state);
      KEYS.forEach((k) => { ROWS[k].write(S[k]); level(k, 2, 2); });
      showSpeed(); scene();
    },
  };
})();
