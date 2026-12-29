"use strict";
/* SAFFRON — tribute to the targeting computer of Star Wars (1977).
   Labels as in the dossier: A- = measured on a frame, I = inference.

   The picture is computed, not traced. The unit of time is the film frame:
   `n` is the number of frames left to zero. Everything on the glass (counter,
   ribs, bars, end wall) is a function of `n`. Lengths are pixels of the
   1920 x 808 picture, relative to the vanishing point. */
(() => {
  const FPS = 24000 / 1001;
  const GLASS = { x: 582, y: 122, w: 894, h: 568 };   /* A- */
  const VP = { x: 1031, y: 362 };                     /* A- */
  const FRAME = { l: -356, r: 358, t: -211, b: 210, radius: 36 };  /* A- */
  const BOX = { l: -209, r: 219, t: 238, radius: 24, digits: 279, first: -151, pitch: 60.6 }; /* A- */
  const YELLOW = "#e8c820", RED = "#f83008";          /* cinema copy (A-) */

  /* Ribs and end wall grow by 1.8 every five frames. The wall is not one of
     the ribs: each has its own phase (A-). */
  const RIB = 1.8, CYCLE = 5, WALL_AT_ZERO = 414, RIB_AT_SIX = 329;
  const TALL = 1.21;                    /* half height of the wall / half width (A-) */
  const BANDS = 5;                      /* bands on each side wall (A-) */

  /* Frames before or after zero in which the shot is good (I). In the
     film the shot goes out about 1.4 s after zero (A-). */
  const EARLY = 6, LATE = Math.round(1.4 * FPS);
  const FLIGHT = 12, BLOOM = 18;        /* the shot, and the hit (I) */
  const STARTS = { far: 47610, middle: 36610, near: 9610 };  /* first values near those of three shots (A-) */

  /* The counter falls 500 in five frames, in these uneven steps; the last
     hundred goes slower (A-). */
  const TAIL = [0, 10, 20, 50, 60, 80], STEPS = [110, 230, 350, 460, 580];
  function count(n) {
    if (n < TAIL.length) return TAIL[Math.max(0, n)];
    const k = n - TAIL.length;
    return 500 * Math.floor(k / CYCLE) + STEPS[k % CYCLE];
  }
  function framesTo(value) { let n = 0; while (count(n) < value) n++; return n; }

  const barAt = (n) => 11 + 0.0072 * count(n);        /* A- */
  const wallAt = (n) => WALL_AT_ZERO * Math.pow(RIB, -n / CYCLE);

  /* Half widths of the ribs in front of the wall that are inside the glass. */
  function ribsAt(n) {
    const out = [], from = Math.max(7, wallAt(n) * 1.04);
    let w = RIB_AT_SIX * Math.pow(RIB, ((6 - n) % CYCLE) / CYCLE);
    while (w / RIB >= from) w /= RIB;
    while (w < from) w *= RIB;
    for (; w < FRAME.r; w *= RIB) out.push(w);
    return out;
  }

  /* ---- painting ---- */
  const $ = (id) => document.getElementById(id);
  const canvas = $("glass");
  const ctx = canvas.getContext("2d");
  const line = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`;

  /* Backlit gels: a faint wide halo, a close one and the line (A-). */
  function stroke(d, color, width) {
    const path = new Path2D(d);
    ctx.strokeStyle = color;
    for (const [extra, alpha] of [[16, .07], [6, .22], [0, 1]]) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width + extra;
      ctx.stroke(path);
    }
    ctx.globalAlpha = 1;
  }

  const roundTop = (l, t, r, b, q) => `M${l} ${b}V${t + q}Q${l} ${t} ${l + q} ${t}H${r - q}Q${r} ${t} ${r} ${t + q}V${b}`;
  const { l, r, t, b, radius: q } = FRAME;
  const FRAME_PATH = `M${l + q} ${t}H${r - q}Q${r} ${t} ${r} ${t + q}V${b - q}Q${r} ${b} ${r - q} ${b}H${l + q}Q${l} ${b} ${l} ${b - q}V${t + q}Q${l} ${t} ${l + q} ${t}Z`;

  /* Own figures, drawn in a box of 56 x 56 around 0,0: round strokes, cut like
     a stencil. The proportions are measured, the shapes are the tribute's. */
  const DIGITS = [
    "M-20 -18A27 27 0 0 1 26 7M20 18A27 27 0 0 1 -26 -7",
    "M-9 -18L2 -27V-3M2 3V27",
    "M-14 -16A14 13 0 0 1 10 -6L3 3M-1 8L-15 26H16",
    "M-13 -20A13.5 12.5 0 1 1 0 -2M3 -1A14 13.5 0 1 1 -15 17",
    "M7 27V14M7 8V-27L-16 11H16",
    "M14 -26H-10L-12 -4M-10 -4A15.5 15.5 0 1 1 -14 20",
    "M8 -27L-13 5M-11 2A15 15 0 0 1 14 8M14 17A15 15 0 0 1 -14 8",
    "M-15 -26H15L3 -1M0 5L-8 27",
    "M-6 -4A12 12 0 1 1 6 -4M10 1A14.5 13 0 1 1 -10 1",
    "M-8 27L13 -5M11 -2A15 15 0 0 1 -14 -8M-14 -17A15 15 0 0 1 14 -8",
  ];
  /* Two figures share each film frame in the tens, and more in the units (A-). */
  const GHOST = { 1: 0, 3: 2, 5: 3, 6: 4, 8: 9 };

  function figures(value, rolling, n) {
    const s = String(value).padStart(6, "0");
    return [...s].map((c, i) => {
      const d = Number(c);
      if (!rolling || i < 4) return [d];
      if (i === 4) return d in GHOST ? [d, GHOST[d]] : [d];
      return n % 2 ? [8, 5, 7, 6] : [0, 3, 2, 7, 4];
    });
  }

  function octagon(radius) {
    const a = radius, c = radius * Math.tan(Math.PI / 8);
    return `M${-c} ${-a}H${c}L${a} ${-c}V${c}L${c} ${a}H${-c}L${-a} ${c}V${-c}Z`;
  }

  /* Everything a frame shows, as data: test.js reads it, paint() draws it. */
  function scene(s) {
    const out = { ribs: [], wall: 0, bars: null, cross: false, mark: false, bloom: [], bolts: [],
      figures: figures(s.value, s.rolling, s.n) };
    if (s.n > 0) {
      out.ribs = ribsAt(s.n);
      out.wall = wallAt(s.n) >= 7 ? wallAt(s.n) : 0;
      out.bars = barAt(s.n);
    } else if (s.result === "hit" && s.sinceShot >= FLIGHT) {
      const u = s.still ? 1 : Math.min(1, (s.sinceShot - FLIGHT) / BLOOM);
      out.mark = true;
      out.bloom = [1, 2, 3].filter((k) => u * 3 >= k).map((k) => 122 + 28 * k);
    } else if (!s.over) {
      /* The film changes between cross and mark on every frame or two. Here it
         changes three times a second (1.5 flashes), for photosensitive viewers. */
      out.mark = s.still || Math.floor(-s.n / 8) % 2 === 1;
      out.cross = !out.mark;
    }
    if (s.sinceShot >= 0 && s.sinceShot < FLIGHT && !s.still) {
      const near = Math.pow(1 - s.sinceShot / FLIGHT, 2), far = Math.pow(1 - (s.sinceShot + 1) / FLIGHT, 2);
      out.bolts = [-1, 1].map((k) => [k * 250 * near, 205 * near, k * 250 * far, 205 * far]);
    }
    return out;
  }

  function paint(s) {
    const scale = canvas.width / GLASS.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#010303";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, (VP.x - GLASS.x) * scale, (VP.y - GLASS.y) * scale);
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";
    if (s.dark) return;

    /* glass: green black, lighter in the middle (A-) */
    const glow = ctx.createRadialGradient(0, -20, 40, 0, 0, 520);
    glow.addColorStop(0, "#1f321b");
    glow.addColorStop(.6, "#182a12");
    glow.addColorStop(1, "#0b1509");
    ctx.fillStyle = glow;
    ctx.fill(new Path2D("M-449 -215Q-447 -233 -430 -233H424Q443 -233 445 -215V300Q443 326 418 326H-424Q-447 326 -449 300Z"));

    const v = scene(s);
    ctx.save();
    ctx.clip(new Path2D(FRAME_PATH));
    if (v.bars) {
      let rays = "";
      for (const side of [-1, 1]) for (let i = 0; i <= BANDS; i++) {
        const slope = TALL * (2 * i / BANDS - 1);
        rays += line(side * v.wall, v.wall * slope, side * 420, 420 * slope);
      }
      stroke(rays, YELLOW, 6.5);
    }
    for (const w of v.ribs) {
      const h = Math.min(w * TALL, 260), thick = Math.min(6, 2.2 + w / 45);
      stroke(line(-w, -h, -w, h) + line(w, -h, w, h) + (h < FRAME.b ? line(-w, h, w, h) : ""), YELLOW, thick);
    }
    ctx.restore();
    /* wide ribs show again over the frame, dimmer (A-) */
    ctx.save();
    ctx.beginPath();
    ctx.rect(-449, -232, 894, 14);
    ctx.clip();
    for (const w of v.ribs) if (w > 160) stroke(line(-w, -232, -w, -216) + line(w, -232, w, -216), "#a8921a", 6);
    ctx.restore();

    /* the red bars reach over the frame, up to the edge of the glass (A-) */
    if (v.bars) stroke(line(-v.bars, -232, -v.bars, FRAME.b - 4) + line(v.bars, -232, v.bars, FRAME.b - 4), RED, 10);

    if (v.wall) {
      const w = v.wall, h = w * TALL, ring = w * .7, thick = Math.min(6, 2.2 + w / 30);
      ctx.save();
      ctx.clip(new Path2D(FRAME_PATH));
      stroke(`M${-w} ${-h}H${w}V${h}H${-w}Z` + octagon(ring)
        + line(-w, 0, -ring * .3, 0) + line(ring * .3, 0, w, 0)
        + line(0, -h, 0, -ring * .3) + line(0, ring * .3, 0, h), YELLOW, thick);
      ctx.restore();
    }
    if (v.cross) stroke(line(FRAME.l, 0, FRAME.r, 0) + line(0, -232, 0, FRAME.b), RED, 7);
    if (v.mark) {
      let d = "";
      for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const at = (along, across) => `${x * along - y * across} ${y * along + x * across}`;
        d += `M${at(74, -34)}L${at(30, 0)}L${at(74, 34)}M${at(110, -34)}L${at(66, 0)}L${at(110, 34)}`;
      }
      stroke(d, RED, 13);
    }
    for (const radius of v.bloom) stroke(octagon(radius), YELLOW, 5);
    if (v.bolts.length) stroke(v.bolts.map((p) => line(...p)).join(""), RED, 12);

    stroke(FRAME_PATH, YELLOW, 7);
    stroke(roundTop(BOX.l, BOX.t, BOX.r, 340, BOX.radius), YELLOW, 7);
    v.figures.forEach((list, i) => {
      ctx.save();
      ctx.translate(BOX.first + i * BOX.pitch, BOX.digits + 3);
      stroke(list.map((d) => DIGITS[d]).join(""), "#e23010", 6);
      ctx.restore();
    });
    /* the lower edge of the monitor hides the feet of the box (A-) */
    ctx.fillStyle = "#010303";
    ctx.fillRect(-449, 319, 894, 12);
  }

  /* ---- the run ---- */
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const G = {
    phase: "idle",        /* idle | run | lock | over */
    start: "far",
    startN: framesTo(STARTS.far),
    elapsed: 0,           /* film frames since the start, fractional */
    held: false,
    dark: false,
    shotAt: null,         /* frames to zero at the shot, fractional; negative after zero */
    result: null,         /* hit | short | late */
  };
  let last = 0, raf = 0;

  const left = () => G.startN - G.elapsed;
  const lockEnd = () => G.result === "hit" ? Math.max(LATE, -G.shotAt + FLIGHT + BLOOM) : LATE;

  function state() {
    let n = Math.ceil(left() - 1e-6);
    /* Reduced motion: two or three changes a second and no travelling lines. */
    if (still.matches && n > 0) n = Math.ceil(n / (2 * CYCLE)) * 2 * CYCLE;
    return {
      n, value: count(n), rolling: G.phase === "run" && !still.matches, over: G.phase === "over",
      sinceShot: G.shotAt === null ? -1 : Math.floor(G.shotAt - left()),
      result: G.result, still: still.matches, dark: G.dark,
    };
  }

  function draw() {
    paint(state());
    const beat = G.phase === "idle" || G.phase === "over" || still.matches ? 0 : Math.floor(G.elapsed / 12) % 2;
    for (const lamp of lamps) lamp.classList.toggle("on", Number(lamp.dataset.lamp) === beat);
  }

  function say(text) { $("status").textContent = text; }

  const seconds = (frames) => (Math.abs(frames) / FPS).toFixed(2) + " s";
  function verdict() {
    if (G.result === "hit") {
      return `On the mark. You fired ${seconds(G.shotAt)} ${G.shotAt > 0 ? "before" : "after"} zero${G.dark ? ", with the display off" : ""}.`;
    }
    if (G.result === "short") return `Short. You fired ${seconds(G.shotAt)} before zero, at range ${String(count(Math.ceil(G.shotAt))).padStart(6, "0")}.`;
    return "Overrun. The mark came and went without a shot.";
  }

  function sync() {
    const live = G.phase === "run" || G.phase === "lock";
    $("fire").setAttribute("aria-disabled", String(!live || G.held || G.shotAt !== null));
    $("hold").setAttribute("aria-disabled", String(!live));
    $("hold").setAttribute("aria-pressed", String(G.held));
    $("display").setAttribute("aria-pressed", String(!G.dark));
    for (const k of Object.keys(STARTS)) $(k).setAttribute("aria-pressed", String(k === G.start));
  }

  function reset(name = G.start) {
    Object.assign(G, { phase: "idle", start: name, startN: framesTo(STARTS[name]), elapsed: 0, held: false, shotAt: null, result: null });
    cancelAnimationFrame(raf); raf = 0;
    sync(); draw();
    say("Start the run. The bars close on the centre as the range falls. Fire when the red mark shows at zero.");
  }

  function run() {
    reset();
    G.phase = "run";
    sync();
    say("Running. Fire at zero.");
    resume();
    if (document.activeElement && document.activeElement.id === "run") $("fire").focus({ preventScroll: true });
  }

  function resume() {
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(tick);
  }

  /* Moves the clock by a number of film frames. */
  function advance(frames) {
    G.elapsed += frames;
    if (G.phase === "run" && left() <= 0) G.phase = "lock";
    if (G.phase === "lock" && -left() >= lockEnd()) {
      G.phase = "over";
      if (!G.result) G.result = "late";
      sync();
      say(verdict() + " Run again?");
    }
  }

  function tick(now) {
    raf = 0;
    if (G.held || G.phase === "idle" || G.phase === "over") return;
    advance(Math.max(0, now - last) * FPS / 1000);
    last = now;
    draw();
    if (G.phase !== "over") raf = requestAnimationFrame(tick);
  }

  function fire() {
    if ((G.phase !== "run" && G.phase !== "lock") || G.held || G.shotAt !== null) return;
    G.shotAt = left();
    G.result = G.shotAt <= EARLY ? "hit" : "short";
    sync(); draw();
    say(verdict());
  }

  function hold() {
    if (G.phase !== "run" && G.phase !== "lock") return;
    G.held = !G.held;
    sync();
    if (G.held) { cancelAnimationFrame(raf); raf = 0; say("Held. Press Hold again to go on."); }
    else { resume(); say(G.shotAt === null ? "Running. Fire at zero." : verdict()); }
  }

  function display() {
    G.dark = !G.dark;
    sync(); draw();
    say(G.dark ? "Display off. The run goes on: count it yourself." : "Display on.");
  }

  const ACTIONS = { run, fire, hold, display, far: () => reset("far"), middle: () => reset("middle"), near: () => reset("near") };

  /* ---- input ---- */
  const lamps = Array.from(document.querySelectorAll("[data-lamp]"));
  for (const box of [$("panel"), $("deck")]) box.addEventListener("click", (ev) => {
    const key = ev.target.closest("[data-do]");
    if (key) ACTIONS[key.dataset.do]();
  });
  canvas.addEventListener("pointerdown", (ev) => {
    if (ev.button) return;
    if (G.phase === "idle" || G.phase === "over") run(); else fire();
  });
  const KEYS = { Enter: run, " ": fire, p: hold, d: display, 1: ACTIONS.far, 2: ACTIONS.middle, 3: ACTIONS.near };
  window.addEventListener("keydown", (ev) => {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    const native = key === "Enter" || key === " ";
    /* A focused button or link keeps its own Enter and Space, but Fire answers
       on the way down: the release of the key is too late for a shot. */
    const onFire = ev.target.id === "fire";
    if (native && !onFire && ev.target.closest && ev.target.closest("a, button")) return;
    if (!KEYS[key]) return;
    if (native) ev.preventDefault();
    if (key === "Enter" && (G.phase === "run" || G.phase === "lock")) { if (onFire) fire(); return; }
    KEYS[key]();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !G.held && (G.phase === "run" || G.phase === "lock")) hold();
  });
  still.addEventListener("change", draw);

  function resize() {
    const box = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(box.width * dpr));
    canvas.height = Math.max(1, Math.round(box.height * dpr));
    draw();
  }

  /* Hooks for tests and captures, not film UI. */
  window.SAFFRON = {
    G, count, framesTo, barAt, wallAt, ribsAt, scene, state, advance, run, fire, hold, display, reset, draw, LATE, EARLY,
    /* Draws one film frame of a run; after = frames since zero. */
    show(n, after = 0) {
      cancelAnimationFrame(raf); raf = 0;
      paint({ n: n || -after, value: count(n), rolling: n > 0, over: false, sinceShot: -1, result: null, still: false, dark: false });
    },
  };

  reset();
  new ResizeObserver(resize).observe(canvas);
})();
