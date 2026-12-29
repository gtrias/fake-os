"use strict";
/* GARNET — tribute to the dashboard of Knight Rider, seasons 3-4.
   Labels as in the dossier: A- = measured on a frame, I = inference.

   - talk(): what the visitor says -> an own reply and what the panel does;
   - speech(): a reply -> the height of the three columns, one per film frame;
   - step(): one film frame (30 a second) of voice, speed and radio;
   - paint(): state -> lamps, bars and figures. shapes.js has the drawings.

   Inspection hooks for tests and captures (not film UI): window.GARNET.* */
(() => {
  const $ = (id) => document.getElementById(id);
  const FPS = 30;
  for (const id of ["voice", "left", "aux", "monitor"]) $(id).innerHTML = SHAPES[id]();

  const MODES = ["normal", "cruise", "pursuit"];
  const NAMES = { normal: "Normal", cruise: "Auto cruise", pursuit: "Pursuit" };
  const TARGET = { normal: 55, cruise: 54, pursuit: 159, high: 289 };   /* all seen in the series (A-): 55 and 289 on stills, 54 with the cruise lamp lit, 159 in the dossier */
  const GAIN = 11, EASE = 14, BRAKING = 70;   /* miles an hour each second: 11 is A-, the other two I */
  const S = {
    awake: true, mode: "normal", boost: false, brake: false, speed: 0, target: 0, heading: "N", screen: "status", fault: false, sound: false,
    miles: 5251, frame: 0, turn: 0, track: null, at: 0, message: ["DASHBOARD", "READY"],
  };
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => media.matches;

  /* ================= voice ================= */
  /* Repeatable noise, so a phrase always moves the bars the same way. */
  function noise(seed) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0;
      return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
    };
  }
  const OPEN = { a: 18, o: 16, e: 16, i: 14, y: 14, u: 12 };
  const even = (v) => Math.max(0, Math.min(18, Math.round(v / 2) * 2));

  /* Heights for a phrase, as [left, centre, right, vowel], one per film frame.
     Kept from the film (A-): lit from the middle out, so always even; the
     centre is taller than the sides, usually by 6 to 10 segments; the right one
     is up to 4 more than the left; about 19 changes a second; one dark frame
     between some words. The link between letters and heights is I. */
  function speech(phrase) {
    const rnd = noise(phrase), out = [];
    const put = (centre, vowel = "") => {
      if (centre === 0) { out.push([0, 0, 0, ""]); return; }
      const l = even(Math.max(0, centre - (rnd() < .5 ? 6 : rnd() < .6 ? 8 : 10)));
      out.push([l, centre, Math.min(centre - 2, l + (centre > 8 && rnd() < .5 ? 2 : 0)), vowel]);
    };
    for (const word of phrase.toLowerCase().match(/[a-z0-9']+|[.,;:?!]/g) || []) {
      if (/[.,;:?!]/.test(word)) {
        for (const c of word === "," ? [0, 2, 2, 0] : [2, 0, 0, 0, 0, 2, 2, 2, 0]) put(c);
        continue;
      }
      if (out.length && out[out.length - 1][1] > 0 && rnd() < .6) put(0);
      const vowels = word.match(/[aeiouy]+/g) || (/\d/.test(word) ? [...word].map((d) => "oueeoiieai"[d] || "e") : ["e"]);
      for (const v of vowels) {
        const top = OPEN[v[0]], long = 5 + Math.floor(rnd() * 3);
        let last = -1;
        for (let k = 0; k < long; k++) {
          const shape = Math.sin(Math.PI * (k + 1.1) / (long + 1));
          let c = Math.max(4, even(top * (.45 + .6 * shape) + (rnd() - .5) * 5));
          if (last > 0 && rnd() < .3) c = last;
          put(c, v[0]); last = c;
        }
      }
    }
    put(2); put(2); put(0);
    return out;
  }

  /* ---- sound: own synthesis, off by default ----
     A buzz through two filters, one pair for each vowel. It is a murmur with
     the rhythm of the bars, not words. */
  const FORMANT = { a: [730, 1090], o: [570, 840], e: [530, 1840], i: [290, 2250], y: [300, 2100], u: [320, 870] };
  let audio = null, playing = null;
  function hush() { if (playing) { playing.stop(); playing = null; } }
  function murmur(track) {
    hush();
    if (!S.sound || !audio) return;
    const t0 = audio.currentTime + .02, osc = audio.createOscillator(), out = audio.createGain();
    osc.type = "sawtooth"; osc.frequency.value = 112;
    out.gain.value = 0; out.connect(audio.destination);
    const bands = [0, 1].map((k) => {
      const f = audio.createBiquadFilter();
      f.type = "bandpass"; f.Q.value = 7 + k * 3; osc.connect(f); f.connect(out);
      return f;
    });
    track.forEach(([, c, , v], i) => {
      const t = t0 + i / FPS;
      out.gain.setTargetAtTime(c / 18 * .5, t, .012);
      if (v) { bands.forEach((f, k) => f.frequency.setTargetAtTime(FORMANT[v][k], t, .02)); osc.frequency.setTargetAtTime(100 + c * 1.6, t, .04); }
    });
    out.gain.setTargetAtTime(0, t0 + track.length / FPS, .02);
    osc.start(t0); osc.stop(t0 + track.length / FPS + .15);
    playing = osc;
  }

  function say(phrase) {
    S.track = speech(phrase); S.at = 0;
    $("reply").textContent = phrase;
    murmur(S.track);
    wake();
  }

  /* ================= what the car does ================= */
  function show(screen, lines) { S.screen = screen; if (lines) S.message = lines; }
  function setMode(mode) {
    S.mode = mode; S.boost = false; S.brake = false; S.target = TARGET[mode];
    if (S.screen === "message") show("status");
  }
  function high() { S.mode = "pursuit"; S.boost = true; S.brake = false; S.target = TARGET.high; show("message", ["HIGH SPEED MODE", "ARMED"]); }
  function brake() { S.brake = S.speed > 0; S.target = 0; show("message", ["RAPID BRAKING", S.speed > 0 ? "SYSTEM ACTIVE" : "SYSTEM READY"]); }
  function power(on) {
    S.awake = on;
    if (!on) { S.target = 0; S.speed = 0; S.boost = S.brake = false; S.mode = "normal"; S.track = null; hush(); $("reply").textContent = ""; }
  }

  const COURSE = { north: "N", south: "S", east: "E", west: "W" };
  const COURSE_NAME = { N: "north", S: "south", E: "east", W: "west" };
  const pick = (list) => list[S.turn++ % list.length];
  const mph = () => Math.round(S.speed);

  const ACT = {
    normal() { setMode("normal"); return "Normal it is. Fifty five miles an hour, and nobody gets hurt."; },
    cruise() { setMode("cruise"); return "Auto cruise. Take your hands off the wheel. I would rather you did."; },
    pursuit() { setMode("pursuit"); return "Pursuit. Hold on to something that is bolted down."; },
    high() { high(); return "High speed mode armed. The scenery is about to lose its detail."; },
    brake() { const was = mph(); brake(); return was ? "Braking. Please mind the windshield." : "We are not moving. That was the easiest stop of my life."; },
    status() {
      show("status");
      return S.fault ? "I have felt better. The bus is low and the turbo will not spool. Ask me for a repair."
        : "All five gauges are in the green. I am in better shape than the road.";
    },
    scan() { show("scan"); return "Scanning ahead. One warm shape by the window. Somebody is home."; },
    map() { show("map"); return "Here is the map. The arrow is us. The rest is where we have not been yet."; },
    wire() { show("wire"); return "That is me, without the paint. I hope you find it flattering."; },
    fault() { S.fault = true; show("fault"); return "Signal interrupted. That was a drill, was it not?"; },
    repair() { S.fault = false; show("status"); return "Thank you. Everything reads green again."; },
    turn(to) { S.heading = to; return `Turning ${COURSE_NAME[to]}.`; },
    off() { power(false); return ""; },
    on() { power(true); show("status"); return "Good to see you. The dashboard is awake."; },
    alt() { show("status"); return S.fault ? "Eleven volts and falling. I feel faint." : "Fourteen volts at the bus. Charging nicely."; },
    oilpress() { show("status"); return `Oil pressure, ${40 + Math.round(S.speed / 10)} pounds. Steady.`; },
    oiltemp() { show("status"); return `Oil at ${190 + Math.round(S.speed / 8)} degrees. Warm, not worried.`; },
    egt() { return `Exhaust gas at ${900 + Math.round(S.speed * 3)} degrees. Do not stand behind me.`; },
    fuel() { return "Fuel is good for three hundred miles. Your own tank is your business."; },
    aux() { return "The auxiliary panel has two keys. One is for leaving and one is for staying."; },
    satlink() { return "Link open. The sky says hello, with a short delay."; },
    acc() { return ACT.wire(); },
    radar() { return ACT.scan(); },
  };

  /* First match wins. Every reply is the tribute's own. */
  const PHRASES = [
    [/\b(wake|switch on|turn on|power on)\b/, () => ACT.on()],
    [/\b(switch off|turn off|power off|shut down|sleep|good ?night)\b/, () => ACT.off()],
    [/\b(break down|fault|failure|test a fault|damage yourself)\b/, () => ACT.fault()],
    [/\b(repair|fix|reset|restore)\b/, () => ACT.repair()],
    [/\b(?:turn|head|go|drive|face|heading)\b.*\b(north|south|east|west)\b/, (m) => ACT.turn(COURSE[m[1]])],
    [/\b(?:drive|go|speed|hold|do)\b\D*(\d{1,3})\b/, (m) => {
      const v = Math.min(300, Number(m[1]));
      setMode(v > 100 ? "pursuit" : "normal"); S.target = v; S.brake = v === 0 && S.speed > 0;
      return v === 0 ? "Stopping." : `${v} miles an hour, then.`;
    }],
    [/\bhigh speed\b|\b(faster|boost|maximum|top speed|hurry)\b/, () => ACT.high()],
    [/\b(pursuit|chase|follow (that|him|her|them))\b/, () => ACT.pursuit()],
    [/\b(brake|braking|stop|halt|slow down)\b/, () => ACT.brake()],
    [/\b(cruise|drive yourself|take the wheel|take over)\b/, () => ACT.cruise()],
    [/\bnormal\b/, () => ACT.normal()],
    [/\b(how fast|speed)\b/, () => S.speed < 1 ? "We are parked. It is the safest speed there is." : `We are doing ${mph()} miles an hour.`],
    [/\b(bye|goodbye|see you)\b/, () => "Goodbye. I will be right where you left me. I hope."],
    [/\b(scan|radar|look|search|ahead|see)\b/, () => ACT.scan()],
    [/\b(map|where|lost|location|navigate|route)\b/, () => ACT.map()],
    [/\b(show (me )?(the car|yourself)|the car|wire|picture of you)\b/, () => ACT.wire()],
    [/\b(status|condition|how are you|how do you feel|damage|gauges|report)\b/, () => ACT.status()],
    [/\b(help|commands|what can you do)\b/, () => "Try status, scan ahead, map, show the car, pursuit, high speed, brake, or turn west."],
    [/\b(who are you|your name|what are you)\b/, () => "I am Garnet, a dashboard with opinions. The car around me is only for transport."],
    [/\b(kitt|k\.i\.t\.t|knight|michael)\b/, () => "You mistake me for another car. We only share a taste for red lights."],
    [/\b(thanks|thank you|well done|good (job|car))\b/, () => pick(["You are welcome. I will add it to my log.", "Any time. I have nowhere else to park."])],
    [/\b(joke|funny|laugh)\b/, () => pick(["A bicycle fell asleep on the way home. It was two tired.", "I know a good one about a roundabout, but it goes on a bit."])],
    [/\b(fuel|petrol|gas)\b/, () => ACT.fuel()],
    [/\boil\b/, () => ACT.oilpress()],
    [/\b(love|like) you\b/, () => "I am flattered, and I am also a car."],
    [/\b(music|radio|song)\b/, () => "The radio is searching seven bands. So far, all of them prefer silence."],
    [/\b(hi|hello|hey|good (morning|afternoon|evening))\b/, () => pick(["Hello. Seat belt first, conversation second.", "Hello again. I kept your seat warm."])],
    [/\b(yes|no|ok|okay|sure)\b/, () => "Noted."],
  ];
  const LOST = ["I heard you, but I have no answer for that. Ask me for help.", "That is not in my handbook. Try scan ahead, or pursuit.", "Say it another way. I am good with roads, less so with riddles."];

  function talk(said) {
    const words = said.trim().toLowerCase().replace(/\s+/g, " ");
    $("you").textContent = said.trim();
    if (!words) { answer(S.awake ? "I am listening. Say something." : ""); return; }
    const hit = PHRASES.find(([re]) => re.test(words));
    if (!S.awake && !(hit === PHRASES[0])) { paint(); return; }
    answer(hit ? hit[1](hit[0].exec(words)) : pick(LOST));
  }
  function answer(reply) { if (reply) say(reply); else wake(); paint(); }

  /* A key on the panel or in the deck. */
  function press(key) {
    if (key === "power") { answer(S.awake ? ACT.off() : ACT.on()); return; }
    if (key === "sound") {
      S.sound = !S.sound;
      if (S.sound && !audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (S.sound) { audio.resume(); if (S.awake) say("You can hear me now."); } else hush();
      paint(); return;
    }
    if (!S.awake) { paint(); return; }
    $("you").textContent = "";
    answer(key.startsWith("go") ? ACT.turn(key[2]) : ACT[key]());
  }

  /* ================= one film frame ================= */
  const busy = () => S.awake;
  function step() {
    S.frame += 1;
    if (S.track && ++S.at >= S.track.length) { S.track = null; S.at = 0; }
    if (S.speed !== S.target) {
      const rate = S.speed < S.target ? GAIN : S.brake ? BRAKING : EASE;
      const d = Math.min(Math.abs(S.target - S.speed), rate / FPS);
      S.speed += S.speed < S.target ? d : -d;
      if (Math.abs(S.speed - S.target) < 1e-6) S.speed = S.target;
    }
    if (S.speed === 0) S.brake = false;
    S.miles += S.speed / 3600 / FPS;
  }

  /* ================= state -> panel ================= */
  const seen = new Map();   /* only what changes touches the page */
  function put(id, name, value) {
    const k = id + "|" + name;
    if (seen.get(k) === value) return;
    seen.set(k, value);
    const el = $(id);
    if (name === "on") el.classList.toggle("on", value);
    else if (name === "text") el.textContent = value;
    else if (name === "html") el.innerHTML = value;
    else el.setAttribute(name, value);
  }
  function digits(id, value, count) {
    const s = value === null ? "" : String(Math.floor(value)).padStart(count, "0").slice(-count);
    for (let i = 0; i < count; i++) for (const seg of "abcdefg") put(id + i + seg, "on", !!s && SHAPES.SEVEN[s[i]].includes(seg));
  }
  /* The strip does not follow its printed scale, nor one rule: other stills and
     the dossier give other counts. These are three stills: 012 lights 3, 055
     lights 9, 289 lights all 14 (A-). In between, I. */
  const STRIP = [[0, 0], [12, 3], [55, 9], [289, 14]];
  function strip(v) {
    for (let i = 1; i < STRIP.length; i++) {
      const [a, m] = STRIP[i - 1], [b, k] = STRIP[i];
      if (v <= b) return Math.floor(m + (v - a) / (b - a) * (k - m) + 1e-9);
    }
    return 14;
  }
  const level = () => S.awake && S.track ? S.track[still() ? Math.min(S.track.length - 1, S.at - S.at % 15 + 3) : S.at] : null;

  function paint() {
    const on = S.awake, slow = still(), v = level() || [0, on && !S.track ? 2 : 0, 0];
    for (let c = 0; c < 3; c++) for (let i = 0; i < 18; i++) {
      const lit = i >= 9 - v[c] / 2 && i < 9 + v[c] / 2;
      put(`bar${c}_${i}`, "class", !lit ? "bar" : v[c] > 4 && (i < 10 - v[c] / 2 || i >= 8 + v[c] / 2) ? "bar on end" : "bar on");
    }
    MODES.forEach((m, i) => { put("lamp" + i, "on", on && S.mode === m); put(m, "aria-pressed", String(on && S.mode === m)); put("tap" + i, "aria-pressed", String(on && S.mode === m)); });
    for (const side of [0, 1]) for (let i = 0; i < 5; i++) put(`key${side}${i}`, "on", on);

    const shown = slow ? Math.round(S.speed / 5) * 5 : S.speed, mark = S.speed === S.target ? S.speed : shown;
    digits("mph", on ? Math.round(mark) : null, 3); digits("mile", on ? S.miles : null, 4);
    const lit = on ? strip(Math.round(mark)) : 0;
    for (let i = 0; i < 14; i++) put("strip" + i, "on", i < lit);
    /* Radio: the search steps faster in pursuit (I). */
    const beat = slow ? MODES.indexOf(S.mode) * 3 + (S.boost ? 1 : 0) : Math.floor(S.frame / (S.mode === "pursuit" ? 12 : 45)), r = noise("radio" + beat);
    for (let i = 0; i < 7; i++) { const up = r() < .5; put("up" + i, "on", on && up); put("down" + i, "on", on && !up); }
    digits("freq", on ? 100000000 + Math.floor(r() * 899999999) : null, 9);
    const signal = 5 + Math.floor(r() * 12), tuning = 8 + Math.floor(r() * 12);
    for (let i = 0; i < 20; i++) { put("sig" + i, "on", on && i < signal); put("tun" + i, "on", on && i < tuning); }
    for (const k of "NSEW") {
      put("go" + k, "on", on && S.heading === k); put("tapgo" + k, "aria-pressed", String(on && S.heading === k));
      for (let i = 0; i < 10; i++) put("way" + k + i, "on", on && S.heading === k && i < 8);   /* 8 of 10 (A-, ok_s3_compass) */
    }
    put("left", "class", on ? "" : "off");

    const place = Math.min(8, Math.round(S.speed / 300 * 8));   /* I: the film does not explain these gauges */
    for (const [unit, active, at] of [["boost", S.boost, place], ["brake", S.brake, 8 - place]]) {
      put(unit, "on", on && active);
      for (let i = 0; i < 9; i++) put(`${unit}Led${i}`, "on", on && active && i === at);
    }
    put("high", "aria-pressed", String(on && S.boost)); put("tapHigh", "aria-pressed", String(on && S.boost));

    for (const name of ["Status", "Scan", "Wire", "Message", "Fault", "Map"]) put("scr" + name, "on", on && S.screen === name.toLowerCase());
    if (S.screen === "message") put("message", "html", SHAPES.message(S.message));
    if (S.screen === "status") {
      const full = S.fault ? [1, 1, 3, 3, 3] : [3, 3, 3, 3, 3];
      full.forEach((k, i) => { for (let j = 0; j < 3; j++) put(`gauge${i}_${j}`, "on", j < k); put("halo" + i, "class", "halo h" + k); });
    }
    if (S.screen === "wire") put("wire", "d", SHAPES.wire(YAW + (slow ? 0 : Math.floor(S.frame / 2) * .012)));
    if (S.screen === "scan") put("spot", "transform", slow ? "translate(0 0)" : `translate(${Math.round(24 + 24 * Math.sin(S.frame / 60 - 1.57))} 0)`);
    if (S.screen === "map") put("marker", "transform", `rotate(${{ N: 0, E: 90, S: 180, W: 270 }[S.heading]} 357 233.5)`);

    put("power", "aria-pressed", String(on)); put("sound", "aria-pressed", String(S.sound));
    put("status", "text", !on ? "Dashboard off. Say “wake up” or press Power."
      : `${NAMES[S.mode]}${S.boost ? ", high speed" : ""}${S.brake ? ", braking" : ""}. ${S.speed === S.target ? (S.speed ? `Holding ${mph()} mph` : "Parked") : `Going to ${S.target} mph`}, heading ${COURSE_NAME[S.heading]}. Monitor: ${S.screen}.`);
  }
  const YAW = -2.04;

  /* ================= clock ================= */
  let timer = 0, last = 0, debt = 0;
  function loop(now) {
    timer = 0;
    debt = Math.min(debt + (now - last) / 1000 * FPS, 6); last = now;
    const steps = Math.floor(debt);
    debt -= steps;
    for (let i = 0; i < steps; i++) step();
    if (steps) paint();
    if (busy()) timer = requestAnimationFrame(loop);
  }
  function wake() {
    if (timer) return;
    last = performance.now(); debt = 0; timer = requestAnimationFrame(loop);
  }

  /* ================= keyboard, pointer ================= */
  const HOT = { n: "normal", a: "cruise", p: "pursuit", h: "high", b: "brake", 1: "status", 2: "scan", 3: "map", 4: "wire" };
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-do],[data-say]");
    if (!b) return;
    if (b.dataset.do) press(b.dataset.do);
    else talk(b.dataset.say);
  });
  $("talk").addEventListener("submit", (ev) => {
    ev.preventDefault();
    talk($("say").value); $("say").value = "";
  });
  window.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target === $("say")) { if (ev.key === "Escape") $("say").blur(); return; }
    if (ev.key === "/") { ev.preventDefault(); $("say").focus(); return; }
    const act = HOT[ev.key.toLowerCase()];
    if (act && !ev.repeat) { ev.preventDefault(); press(act); }
  });

  function hold() { cancelAnimationFrame(timer); timer = 0; }
  window.GARNET = { S, speech, talk, press, step, paint, hold, strip, show, YAW,
    /* freezes the voice at given heights, for captures */
    freeze(l, c, r) { hold(); S.track = [[l, c, r, ""]]; S.at = 0; paint(); } };

  paint();
  say("Good evening. I am Garnet. Talk to me.");
})();
