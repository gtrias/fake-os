"use strict";
/* GLOWWORM: homage to the end credits of Portal (2007).
   What the screen shows is a function of one number, the second of the
   sequence, so play, pause, restart and page jumps only move that number.
   The orders typed by the visitor are kept apart, as notes placed between
   two lines of the right panel. Seconds come from the dossier (docs). */

(() => {
  const FRAMES_AT = 0.8;
  const CREDITS_AT = 10;
  const CREDIT_STEP = 0.76;
  const CHARS_PER_SECOND = 9.5;
  const END = CREDITS_AT + CREDITS.length * CREDIT_STEP;
  const PAGE_COUNT = PAGES.length - 1; /* the last one is only the wipe */
  const MAX_LINE = 46; /* columns that fit in a panel */

  /* ---- what is on screen at second t ---- */

  /* whole: reduced motion, lines appear complete instead of typed */
  function letterAt(t, whole) {
    if (t < PAGES[0].start) return null;
    const { rows } = PAGES.findLast((p) => p.start <= t);
    const last = rows.findLastIndex((r) => r && r[0] <= t);
    if (last < 0) return [""];
    const lines = rows.slice(0, last + 1).map((r) => (r ? r[1] : ""));
    const [start, text] = rows[last];
    const typed = whole ? text.length : Math.floor((t - start) * CHARS_PER_SECOND);
    if (typed < text.length) lines[last] = text.slice(0, typed);
    else lines.push(""); /* the cursor waits on the next row */
    return lines;
  }

  /* notes: [{ at, lines }], placed after the first `at` credit lines */
  function creditsAt(t, notes, whole) {
    const step = (t - CREDITS_AT) / CREDIT_STEP;
    let shown = Math.min(CREDITS.length, Math.max(0, Math.floor(step) + 1));
    /* reduced motion: the list turns by blocks instead of climbing */
    if (whole) shown = Math.min(CREDITS.length, Math.ceil(shown / 14) * 14);
    const lines = CREDITS.slice(0, shown);
    const noteAt = notes.length ? notes[notes.length - 1].at : 0;
    if (!whole && shown > noteAt && step < shown) {
      const text = lines[shown - 1];
      lines[shown - 1] = text.slice(0, Math.floor((step % 1) * (text.length + 1)));
    }
    for (const note of notes.toReversed()) lines.splice(note.at, 0, ...note.lines);
    if (noteAt === shown && notes.length) lines.push("");
    return { lines, shown };
  }

  const CUES = PAGES.flatMap((p) => p.rows.filter((r) => r && r[2]).map((r) => ({ at: r[0], name: r[2] })));
  const cueAt = (t) => CUES.findLast((c) => c.at <= t);

  /* ---- state ---- */

  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 640px)");
  const S = { t: 0, playing: false, notes: [], held: null, sound: false };
  let lastTick = 0;

  function put(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function render() {
    const rows = narrow.matches ? { letter: 12, credits: 7 } : { letter: 29, credits: 15 };
    const on = S.t >= FRAMES_AT;
    $("screen").classList.toggle("on", on);

    const letter = letterAt(S.t, calm.matches);
    put($("letter"), letter ? letter.slice(-rows.letter).join("\n") : "");
    $("letterCursor").hidden = !letter;

    const draft = $("order").value;
    let { lines, shown } = creditsAt(S.t, S.notes, calm.matches);
    if (draft) {
      /* the order being typed is a note too: the line above it is finished */
      ({ lines } = creditsAt(S.t, [...S.notes, { at: shown, lines: [">" + draft.slice(-(MAX_LINE - 1))] }], calm.matches));
      lines.pop(); /* the cursor stays on the order */
    }
    /* anchored to the bottom row, older lines climb */
    const window_ = lines.slice(-rows.credits);
    put($("credits"), "\n".repeat(rows.credits - Math.max(1, window_.length)) + window_.join("\n"));
    $("creditsCursor").hidden = !lines.length;

    const cue = cueAt(S.t);
    if (S.held && S.held.cue !== cue) S.held = null;
    const name = S.held ? S.held.name : cue ? cue.name : "";
    put($("drawing"), name ? ART[name] : "");
    $("drawing").setAttribute("aria-label", name ? "Drawing in characters: " + name : "No drawing yet");

    const page = S.t < PAGES[PAGE_COUNT].start ? PAGES.findLastIndex((p) => p.start <= S.t) : -1;
    for (let i = 0; i < PAGE_COUNT; i++) $("page" + (i + 1)).setAttribute("aria-pressed", String(i === page));
    put($("playLabel"), S.playing ? "Pause" : S.t >= END ? "Play again" : "Play");
    put($("clock"), clock(S.t) + " / " + clock(END));
  }

  const clock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const say = (text) => put($("status"), text);

  /* ---- time ---- */

  function advance(seconds) {
    const before = S.t;
    S.t = Math.min(END, S.t + seconds);
    if (S.sound) soundBetween(before, S.t);
    if (S.t >= END) {
      S.playing = false;
      say("End of the sequence.");
    }
    render();
  }

  function frame(now) {
    if (!S.playing) return;
    /* a hidden tab stops the frames: never jump more than a quarter second */
    advance(Math.min(0.25, (now - lastTick) / 1000));
    lastTick = now;
    if (S.playing) requestAnimationFrame(frame);
  }

  function play() {
    if (S.playing) return;
    if (S.t >= END) seek(0);
    S.playing = true;
    say("Playing.");
    lastTick = performance.now();
    requestAnimationFrame(frame);
    render();
  }

  function pause() {
    if (!S.playing) return;
    S.playing = false;
    say("Paused at " + clock(S.t) + ".");
    render();
  }

  const toggle = () => (S.playing ? pause() : play());

  function seek(t) {
    S.t = t;
    S.notes = [];
    S.held = null;
    render();
  }

  function restart() {
    seek(0);
    play();
  }

  function goToPage(n) {
    if (calm.matches) {
      /* still view: the finished page, and the visitor decides when to go on */
      pause();
      seek(PAGES[n].start - 0.1);
    } else {
      seek(PAGES[n - 1].start);
      play();
    }
    say("Page " + n + " of " + PAGE_COUNT + ".");
  }

  function turnPage(by) {
    const current = PAGES.findLastIndex((p) => p.start <= S.t) + 1;
    goToPage(Math.min(PAGE_COUNT, Math.max(1, current + by)));
  }

  /* ---- orders ---- */

  const HELP = [
    "PLAY   PAUSE   RESTART",
    "PAGE 1 TO PAGE " + PAGE_COUNT,
    "SHOW KEEPERS",
    "DRAW " + Object.keys(ART).slice(0, 5).join(", ").toUpperCase() + ",",
    "     " + Object.keys(ART).slice(5).join(", ").toUpperCase(),
    "SOUND ON   SOUND OFF",
  ];

  function draw(name) {
    if (!Object.hasOwn(ART, name)) return ["NO DRAWING OF THAT. TRY HELP."];
    S.held = { name, cue: cueAt(S.t) };
    return ["DRAWN FROM MEMORY."];
  }

  /* returns the lines to print, or nothing when the order moves the sequence */
  function obey(line) {
    const [word, ...rest] = line.trim().toLowerCase().split(/\s+/);
    const arg = rest.join(" ");
    switch (word) {
      case "help": return HELP;
      case "play": return void play();
      case "pause": return ["PAUSED. TYPE PLAY TO GO ON."];
      case "restart": return void restart();
      case "page": {
        const n = Number(arg);
        if (!Number.isInteger(n) || n < 1 || n > PAGE_COUNT) return ["THERE ARE " + PAGE_COUNT + " PAGES."];
        return void goToPage(n);
      }
      case "show":
        if (arg !== "keepers") break;
        seek(CREDITS_AT);
        return void play();
      case "draw": return draw(arg);
      case "sound":
        if (arg !== "on" && arg !== "off") break;
        setSound(arg === "on");
        return [arg === "on" ? "SOUND ON." : "SOUND OFF."];
    }
    if (Object.hasOwn(ART, line.trim().toLowerCase())) return draw(line.trim().toLowerCase());
    return ['NOT AN ORDER. FILED UNDER "OTHER".'];
  }

  function submit() {
    const line = $("order").value.trim();
    $("order").value = "";
    if (line) {
      pause();
      const reply = obey(line);
      if (reply) {
        S.notes.push({ at: creditsAt(S.t, S.notes, calm.matches).shown, lines: [">" + line.slice(0, MAX_LINE - 1), ...reply] });
        say(reply.join(" "));
      }
    }
    render();
  }

  /* ---- sound: own synthesis, off until the visitor asks for it ---- */

  let audio = null;
  /* broken chords in A minor, semitones over A3; null is a rest */
  const TUNE = [0, 7, 12, 3, null, 7, -2, 5, 10, 2, null, 5, -4, 3, 8, 0, null, 3, -5, 2, 7, -1, null, 2];
  const BEAT = 0.42;

  function setSound(on) {
    S.sound = on;
    if (on) {
      audio ??= new AudioContext();
      audio.resume();
    }
    $("sound").setAttribute("aria-pressed", String(on));
  }

  function tone(type, frequency, peak, seconds) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }

  const typedSoFar = (t) => (letterAt(t, calm.matches) || [""]).join("").length;

  function soundBetween(from, to) {
    if (typedSoFar(to) > typedSoFar(from)) tone("square", 1900, 0.012, 0.02);
    const beat = Math.floor(to / BEAT);
    if (beat === Math.floor(from / BEAT)) return;
    const step = TUNE[beat % TUNE.length];
    if (step !== null) tone("triangle", 220 * 2 ** (step / 12), 0.07, 1.1);
  }

  /* ---- frames, drawn at the size measured on the captures ---- */

  function drawFrames() {
    const bars = narrow.matches ? { letter: 12, credits: 8 } : { letter: 29, credits: 16 };
    const frameOf = (id, width, count, dashX, barX, foot) => {
      const last = 41.5 + 23 * (count - 1);
      const h = last + foot + 6;
      const dash = (y) => `<path class="dash" d="M${dashX} ${y}h487"/>`;
      const bar = (x) => `<path class="bar" d="M${x} 36V${last + 6.4}"/>`;
      $(id).setAttribute("viewBox", `0 0 ${width} ${h}`);
      $(id).innerHTML = dash(18.6) + dash(last + foot + 0.4) + barX.map(bar).join("");
      $(id).parentNode.style.setProperty("--h", h);
    };
    frameOf("letterFrame", 500, bars.letter, 5.8, [9.5, 494.5], 44.5);
    frameOf("creditsFrame", 512, bars.credits, 12.8, [4.5, 508.5], 5.5);
  }

  /* ---- input ---- */

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const order = $("order");
    const typing = e.target === order && order.value !== "";
    const onControl = e.target !== order && /^(A|BUTTON)$/.test(e.target.tagName || "");
    if (e.key === "Escape" && order.value) {
      order.value = "";
      render();
    } else if (typing) {
      return;
    } else if (e.key === " " && !onControl) {
      e.preventDefault();
      if (!e.repeat) toggle();
    } else if (e.key === "Home") {
      e.preventDefault();
      restart();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      turnPage(e.key === "ArrowLeft" ? -1 : 1);
    } else if (e.key.length === 1 && e.key !== " ") {
      order.focus(); /* the character lands in the field */
    }
  }

  function start() {
    for (let i = 1; i <= PAGE_COUNT; i++) $("page" + i).addEventListener("click", () => goToPage(i));
    $("play").addEventListener("click", toggle);
    $("restart").addEventListener("click", restart);
    $("sound").addEventListener("click", () => setSound(!S.sound));
    $("screen").addEventListener("click", () => { if (String(window.getSelection()) === "") toggle(); });
    $("order").addEventListener("input", () => { pause(); render(); });
    $("orderForm").addEventListener("submit", (e) => { e.preventDefault(); submit(); });
    window.addEventListener("keydown", onKey);
    narrow.addEventListener("change", () => { drawFrames(); render(); });
    calm.addEventListener("change", render);

    drawFrames();
    if (calm.matches) goToPage(1);
    else play();
  }

  start();

  /* fake-os inspection hooks, used by test.js and capture.js */
  window.GLOWWORM = { S, END, letterAt, creditsAt, cueAt, advance, seek, play, pause, goToPage, submit, render };
})();
