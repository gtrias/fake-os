"use strict";
/* SPROUT: the display on the glass, the people on the salt works, and the input.
   Places and sizes of the display are pixels of a 1920 x 1080 frame. */
(function () {
  const U = window.SUIT, V = window.SCENE, $ = (id) => document.getElementById(id), TAU = Math.PI * 2;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const n1 = (v) => +v.toFixed(1);

  /* ---- shapes of the display: own drawings on measured places ---- */
  /* Figures as open strokes on a 12 x 19 box, then leaned. */
  const GLYPHS = {
    0: "M2 0H12V17L10 19H0V2Z", 1: "M3 3L7 0V19", 2: "M0 0H12V9H0V19H11", 3: "M0 0H12V19H0M3 9H12", 4: "M1 0V11H12M9 5V19",
    5: "M12 0H0V9H12V19H0", 6: "M11 0H0V19H12V9H0", 7: "M0 0H12L5 19", 8: "M0 0H12V19H0ZM0 9H12", 9: "M12 9H0V0H12V19H1",
    m: "M0 19V8H14V19M7 8V19",
  };
  const figures = (text, x, y, k = 1, pitch = 18, width = 2, slant = -22) => `<g transform="translate(${x} ${y}) skewX(${slant}) scale(${k})" fill="none" stroke-width="${width}" stroke-linejoin="round">${[...text].map((c, i) => `<path d="${GLYPHS[c]}" transform="translate(${i * pitch} 0)"/>`).join("")}</g>`;
  const lean = (pts, x, y) => "M" + pts.map(([a, b]) => `${n1(x + a + b * .42)} ${n1(y - b)}`).join("L") + "Z";
  const RIVET = [[.5, 0], [5.3, 0], [5.3, 9.3], [6.1, 9.3], [5.6, 12.6], [4, 14.5], [1.8, 14.5], [.2, 12.6], [-.3, 9.3], [.5, 9.3]];
  const PIN = [[.4, 0], [9.6, 0], [9.6, 3.6], [8.2, 5], [8.2, 18], [5, 23], [1.8, 18], [1.8, 5], [.4, 3.6]];

  /* Rounds are spent from the end of the lowest row. */
  function rounds(tool, from, to) {
    let d = "";
    for (let i = from; i < to; i++) {
      const row = Math.floor(i / 20), col = i % 20;
      d += U.TOOLS[tool].rows === 3 ? lean(RIVET, 67 - row * 7.8 + col * 10.38, 85 + row * 17) : lean(PIN, 63 + i * 17.3, 93);
    }
    return d;
  }
  const BAR = "M1642 36H1806Q1836 36 1849 73H1806Q1793 73 1786 63Q1779 52.3 1766 52.3H1653Z";
  /* Eight lamps; what is left is always at the right. */
  const lamps = (n) => Array.from({ length: 8 }, (_, i) => i).filter((i) => i >= 8 - n)
    .map((i) => { const x = n1(1649 + i * 15.6); return i ? `M${x} 64.2h9.6l10.4 16.3h-9.6Z` : `M${x + 3} 64.2h6.6l10.4 16.3h-9.6l-8.4 -13.2Z`; }).join("");
  const LEAF = "M1616 36Q1628 30 1637 40Q1641 47 1636 53Q1622 52 1616 36Z", VEIN = "M1620 38L1633 50";
  const BLOOM = [[0, -5], [5, 0], [0, 5], [-5, 0]].map(([x, y]) => `<ellipse cx="${1636 + x * .95 + y * .35}" cy="${72.6 + y}" rx="4.4" ry="3.9"/>`).join("");

  function build() {
    $("ammo").innerHTML = `
      <path id="plate1" d="M88 32H215L220 37L208 61.7H76Z"/>
      <g id="spare" stroke="var(--ink)"></g>
      <path d="M163 56.5L176 43.5M167.5 43.5L171.5 56.5" stroke="var(--ink)" stroke-width="3.4"/>
      <path id="icon" fill="var(--ink)" d=""/>
      <g id="jars"><path id="plate2" d="M226 31H284L289 36L277 60.7H221L216 55.5Z"/>
        <path fill="var(--ink)" d="M232 54L237 41H249L250 45L245 56H234ZM240 38.5L241 35.5H251L250 38.5Z"/>
        <g id="count" stroke="var(--ink)"></g></g>
      <path class="tint" id="tint" fill="#0a5cae" fill-opacity=".2" d="M73 68.5H279L257 121H50Z"/>
      <path class="spent" id="spent" fill="var(--round)" fill-opacity=".2"/>
      <path id="left" fill="var(--round)"/>`;
    $("vitals").innerHTML = `
      <defs><clipPath id="cut"><path id="cutShape"/></clipPath></defs>
      <g id="bar"><path id="under" d="${BAR}"/><path id="over" d="${BAR}" clip-path="url(#cut)"/>
        <path class="edge" d="${BAR}" fill="none" stroke="var(--edge)" stroke-width="1.6" stroke-opacity=".85" stroke-linejoin="round"/>
        <path id="leaf" d="${LEAF}"/><path d="${VEIN}" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/></g>
      <g id="health"><g id="bloom">${BLOOM}</g><path id="empty" d="${lamps(8)}" fill="#0a5cae" fill-opacity=".16"/><path id="lamps"/></g>`;
    $("tracker").innerHTML = `
      <defs><radialGradient id="ally"><stop offset="0" stop-color="#fcff60"/><stop offset=".55" stop-color="#fcff60" stop-opacity=".9"/><stop offset="1" stop-color="#fcff60" stop-opacity="0"/></radialGradient>
        <radialGradient id="foe"><stop offset="0" stop-color="#ff4040"/><stop offset=".55" stop-color="#e83636" stop-opacity=".9"/><stop offset="1" stop-color="#e03030" stop-opacity="0"/></radialGradient>
        <radialGradient id="cone" gradientUnits="userSpaceOnUse" cx="154" cy="948.5" r="80"><stop offset="0" stop-color="#8fb6dc" stop-opacity=".5"/><stop offset="1" stop-color="#8fb6dc" stop-opacity=".1"/></radialGradient></defs>
      <circle cx="154" cy="948.5" r="80" fill="#12243c" fill-opacity=".45" stroke="#527396" stroke-width="2.6"/>
      <path d="M154 948.5L124.6 874A80 80 0 0 1 183.4 874Z" fill="url(#cone)"/>
      <path d="M154 868.5V922M154 975V1028.5M74 948.5H128M180 948.5H234" stroke="#54708c" stroke-opacity=".45" stroke-width="1.4"/>
      <circle cx="154" cy="948.5" r="26" fill="#8fb6dc" fill-opacity=".1" stroke="#6f97bf" stroke-width="2.2"/>
      <g id="wave" fill="none" stroke="#78a8e0" opacity="0"><circle id="wave1" cx="154" cy="948.5" r="56" stroke-width="11" stroke-opacity=".3"/><circle id="wave2" cx="154" cy="948.5" r="56" stroke-width="5" stroke-opacity=".6"/></g>
      <g id="blips"></g>
      <g stroke="#7f9fbe">${figures("15m", 72, 1016, .75, 17, 3)}</g>`;
    $("reticle").innerHTML = `<g id="aim" fill="none" stroke="var(--round)">
        ${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 960 540)"><path d="M933.5 503.6A45 45 0 0 1 986.5 503.6" stroke-width="4.6"/><path d="M960 492.5V485" stroke-width="2.4"/></g>`).join("")}</g>
      <path id="dot" d="M957 537L963 543M963 537L957 543" stroke="#7fc4e8" stroke-width="1.8"/>`;
    /* The tool in the hand. Its round dial belongs to the tool, not to the glass. */
    $("gun").innerHTML = `<g class="body">
      <path d="M1110 652L1134 622L1350 700L1310 780Z" fill="#6d6a68"/><path d="M1110 652L1134 622L1140 624L1116 655Z" fill="#c9b48a"/>
      <path d="M1124 640L1345 722L1336 742L1116 655Z" fill="#a19c94"/>
      <path d="M1200 742L1500 880L1760 1080H1420L1180 800Z" fill="#6e5232"/><path d="M1200 742L1500 880L1760 1080H1716L1484 900L1192 764Z" fill="#9a7647"/>
      <path d="M1198 664L1252 600L1398 610L1560 730L1920 960V1080H1500L1330 850L1214 740Z" fill="#8e4a32"/>
      <path d="M1252 600L1398 610L1560 730L1920 960V984L1546 758L1390 632L1240 616Z" fill="#b56a4a"/>
      <path d="M1198 664L1240 616L1262 640L1238 742L1214 740Z" fill="#4a2a22"/>
      <path d="M1420 800L1540 880L1700 1080H1500L1360 890Z" fill="#5e3529"/>
      <path d="M1560 800L1640 852M1590 792L1670 844M1620 786L1700 838" stroke="#4a2a22" stroke-width="10"/>
      <circle cx="1318" cy="726" r="77" fill="#2a2320"/><circle cx="1318" cy="726" r="72" fill="#a98a50"/><circle cx="1318" cy="726" r="62" fill="#07121c"/>
      <g id="needle"><circle cx="1318" cy="692" r="11" fill="none" stroke="#10b0ff" stroke-width="2.4"/><path d="M1318 677L1323 688H1313Z" fill="#10b0ff"/></g>
      <g id="dial" stroke="#10b3ff"></g><path d="M1296 762H1340" stroke="#10b0ff" stroke-width="3" stroke-dasharray="6 3"/>
      <path d="M1040 1080L1110 1010Q1150 960 1230 930L1290 860Q1330 838 1352 870L1366 900Q1420 910 1430 960L1470 1080Z" fill="#6c5a44"/>
      <path d="M1230 930L1290 860Q1330 838 1352 870L1340 884Q1310 880 1290 910L1262 950ZM1262 950L1330 915Q1366 900 1376 930L1300 984ZM1290 1000L1370 956Q1410 950 1414 980L1330 1040Z" fill="#8f785a"/>
      <path d="M1040 1080L1110 1010L1190 1080Z" fill="#c9a24a"/></g>`;
  }

  /* ---- state ---- */
  const S = {
    view: "field", suit: U.create(), wake: U.createWake(), me: { x: 0, z: 0, yaw: 0, pitch: 0 }, world: null,
    has: { tool: true, tracker: true, shield: true }, blips: [], notes: [], prompt: "", ping: 0, clock: 0, sound: false,
    invert: false, idle: 99, moving: false, down: 0, turnTo: null, burst: 0, picked: 0, dry: false, flashed: -1, frozen: false, task: "", away: "",
  };
  const held = new Set();

  function newWorld() {
    const who = (x, z, more) => ({ x, z, gait: 0, pace: 0, t: 0, goal: null, ...more });
    return {
      wind: 0, bolts: [], thrown: [], bursts: [], sparks: [],
      strays: [who(3, 26), who(-16, 24), who(22, 16)].map((o, i) => ({ ...o, life: 12, fallen: 0, glow: 0, struck: 0, next: 2 + i, fired: 9 })),
      wardens: [who(5, 9), who(-6, 6)],
      crates: [["rivets", 9, 14], ["jars", -5, 20], ["mend", -16, -4], ["charge", 15, -8], ["rivets", 0, -18], ["mend", 28, 12]].map(([kind, x, z]) => ({ kind, x, z, gone: 0 })),
    };
  }

  /* ---- words on the glass, and for screen readers ---- */
  const say = (text) => { if ($("status").textContent !== text) $("status").textContent = text; };
  function note(text) { S.notes.unshift({ text, t: 0 }); S.notes.length = Math.min(S.notes.length, 3); drawNotes(); }
  function drawNotes() { $("notes").innerHTML = S.notes.map((o, i) => `<p class="${o.t >= U.TIMES.note ? "gone" : i ? "old" : ""}">${o.text}</p>`).join(""); }

  /* ---- drawing the display ---- */
  const drawn = {};
  function once(key, value, draw) { if (drawn[key] !== value) { drawn[key] = value; draw(); } }
  function display() {
    const s = S.suit, waking = S.view === "wake", w = S.wake, spec = U.TOOLS[s.tool], t = s.tools[s.tool];
    const tool = !waking && S.has.tool;
    once("show", [tool, !waking && S.has.tracker, waking && w.stage === "dark", waking && !U.wakeHasShield(w), waking && w.stage !== "done"].join(), () => {
      for (const id of ["ammo", "gun"]) $(id).style.display = tool ? "" : "none";
      $("tracker").style.display = !waking && S.has.tracker ? "" : "none";
      $("health").style.display = waking && w.stage === "dark" ? "none" : "";
      $("bar").style.display = waking && !U.wakeHasShield(w) ? "none" : "";
      $("aim").style.display = tool ? "" : "none";
      $("dot").style.display = tool || (waking && w.stage === "dark") ? "none" : "";
    });
    if (tool) {
      once("mag", s.tool + "/" + t.mag, () => {
        $("left").setAttribute("d", rounds(s.tool, 0, t.mag)); $("spent").setAttribute("d", rounds(s.tool, t.mag, spec.mag));
        $("tint").style.display = t.mag < spec.mag ? "" : "none";
        $("tint").setAttribute("d", spec.rows === 3 ? "M73 68.5H279L257 121H50Z" : "M73 68.5H279L268 95.5H61Z");
        $("dial").innerHTML = figures(String(t.mag).padStart(2, "0"), 1290, 714, 1.85, 18, 3, 0);
      });
      once("low", U.isLow(s), () => $("ammo").setAttribute("class", U.isLow(s) ? "low" : ""));
      once("spare", s.tool + "/" + t.spare, () => {
        $("spare").innerHTML = figures(String(t.spare).padStart(3, "0"), 105, 35.5);
        $("plate1").setAttribute("fill", t.spare ? "var(--plate)" : "var(--none)");
        $("icon").setAttribute("d", s.tool ? lean(PIN.map(([x, y]) => [x * 1.1, y * .9]), 181, 56.5) : lean(RIVET.map(([x, y]) => [x * 1.9, y * 1.4]), 180, 56.5));
      });
      once("jars", s.jars, () => { $("count").innerHTML = figures(String(s.jars), 265, 36); $("plate2").setAttribute("fill", s.jars ? "var(--plate)" : "var(--none)"); });
      once("away", s.refill > .35, () => $("gun").setAttribute("class", s.refill > .35 ? "away" : ""));
      once("needle", Math.round(S.me.yaw * 40), () => $("needle").setAttribute("transform", `rotate(${n1(-S.me.yaw * 360 / TAU)} 1318 692)`));
    }
    const shield = waking ? w.shield : s.shield, warn = waking ? w.warn : s.warn, health = waking ? U.wakeHealth(w) : s.health;
    once("shield", Math.round(shield * 200), () => {
      const layer = Math.max(0, Math.ceil(shield) - 1), part = shield - layer, x = 1640 + (1 - part) * 209;
      const paint = ["var(--bar)", "var(--red)", "var(--green)"];
      $("cutShape").setAttribute("d", shield ? `M${n1(x - 14)} 30L${n1(x + 14)} 76H1860V30Z` : "M0 0Z");
      $("over").setAttribute("fill", paint[layer]); $("over").setAttribute("fill-opacity", ".86");
      $("under").setAttribute("fill", layer ? paint[layer - 1] : shield ? "#10161e" : "#4a0f10"); $("under").setAttribute("fill-opacity", layer ? ".86" : ".5");
      $("leaf").setAttribute("fill", shield ? paint[layer] : "#8f2320");
    });
    once("warn", warn, () => $("vitals").setAttribute("class", warn ? "warn" : ""));
    once("health", health, () => {
      const tone = U.healthTone(health);
      $("lamps").setAttribute("d", lamps(health)); $("lamps").setAttribute("fill", { red: "var(--lamp-red)", yellow: "var(--lamp-yellow)", blue: "var(--lamp)" }[tone]);
      $("bloom").setAttribute("fill", { red: "#f05a58", yellow: "#f0a04a", blue: "var(--lamp)" }[tone]);
    });
    once("empty", waking && w.stage === "health", () => { $("empty").style.display = waking && w.stage === "health" ? "none" : ""; });
    const away = lampAway();
    once("way", away ? [away.x, away.y, away.turn].join() : "", () => {
      $("way").style.display = away ? "" : "none";
      if (away) Object.assign($("way").style, { left: away.x + "%", top: away.y + "%", rotate: away.turn + "deg" });
    });
    const prompt = waking || !tool ? "" : s.refill > 0 ? "" : !t.mag && !t.spare ? "Nothing left. Change tool: Q" : U.isLow(s) && t.spare ? "Refill: R" : "";
    once("prompt", prompt, () => { $("prompt").textContent = prompt; });
  }

  /* The soft ring of the tracker. It stands at 56 in one frame and is absent in another. */
  function wave(radius, opacity) { $("wave1").setAttribute("r", radius); $("wave2").setAttribute("r", radius); $("wave").setAttribute("opacity", opacity); }

  /* Everyone who moves or fires leaves a mark that fades in 1.4 s. */
  function track(dt) {
    const r = (d) => d / U.TIMES.range * 80, mark = (x, z, tone) => S.blips.push({ x, z, tone, t: 0 });
    for (const b of S.blips) b.t += dt;
    S.blips = S.blips.filter((b) => b.t < U.TIMES.fade);
    S.ping += dt;
    if (S.ping >= .2) {
      S.ping %= .2;
      for (const o of S.world.strays) if (!o.fallen && (o.pace || o.fired < .4)) mark(o.x, o.z, "foe");
      for (const o of S.world.wardens) if (o.pace) mark(o.x, o.z, "ally");
      if (S.moving || S.shot) mark(S.me.x, S.me.z, "ally");
      S.shot = false;
    }
    $("blips").innerHTML = S.blips.map((b) => {
      const p = U.relative(S.me, b.x, b.z);
      return Math.hypot(p.x, p.z) > U.TIMES.range ? "" : `<circle cx="${n1(154 + r(p.x))}" cy="${n1(948.5 - r(p.z))}" r="10" fill="url(#${b.tone})" opacity="${(1 - b.t / U.TIMES.fade).toFixed(2)}"/>`;
    }).join("");
    if (motion.matches) { once("wave", "still", () => wave(56, .4)); return; }
    const k = (S.clock % 2) / 1.2;
    drawn.wave = ""; wave(n1(26 + 50 * Math.min(1, k)), k < 1 ? Math.sin(Math.PI * k).toFixed(2) : 0);
  }

  function paint() {
    const c = $("scene"), g = c.getContext("2d");
    if (S.view === "wake") V.room(g, c.width, c.height, S.me, S.wake); else V.works(g, c.width, c.height, S.me, S.world);
  }
  function resize() {
    const box = $("stage").getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 1600 / Math.max(1, box.width));
    $("scene").width = Math.max(1, Math.round(box.width * k)); $("scene").height = Math.max(1, Math.round(box.height * k));
    paint();
  }
  /* Never more than two flashes a second, however fast the hits come. */
  function flash(kind) { if (S.clock - S.flashed < .5) return; S.flashed = S.clock; const f = $("flash"); f.setAttribute("class", ""); void f.offsetWidth; f.setAttribute("class", kind); }

  /* ---- sound: own synthesis, silent until asked ---- */
  let audio = null;
  function tone(from, to, time, level, type = "sine", after = 0) {
    if (!S.sound || !audio) return;
    const at = audio.currentTime + after, o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + time);
    v.gain.setValueAtTime(level, at); v.gain.exponentialRampToValueAtTime(.0001, at + time);
    o.connect(v); v.connect(audio.destination); o.start(at); o.stop(at + time + .02);
  }
  const noise = {
    shot: () => tone(190, 60, .07, .14, "square"), loaded: () => { tone(320, 300, .05, .1, "square"); tone(480, 460, .06, .1, "square", .09); },
    hit: () => tone(700, 180, .18, .12, "sawtooth"), empty: () => { tone(330, 325, .22, .12, "triangle"); tone(262, 258, .3, .12, "triangle", .24); },
    charging: () => tone(140, 560, U.TIMES.fill, .07, "triangle"), burst: () => tone(110, 30, .6, .3, "triangle"), lamp: () => tone(660, 655, .09, .08), take: () => { tone(520, 520, .07, .08); tone(780, 780, .1, .08, "sine", .08); },
  };

  /* ---- salt works ---- */
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function roam(o, dt, speed, choose) {
    o.t -= dt;
    if (o.t <= 0) { o.goal = o.goal ? null : choose(); o.t = o.goal ? 4 + Math.random() * 3 : 1.5 + Math.random() * 2; }   /* walk, stand, walk */
    o.pace = 0;
    if (!o.goal) return;
    const d = far(o, o.goal);
    if (d < .4) { o.goal = null; o.t = 1.5 + Math.random() * 2; return; }
    o.x += (o.goal.x - o.x) / d * speed * dt; o.z += (o.goal.z - o.z) / d * speed * dt; o.pace = 1; o.gait += dt * speed * 2.6;
    push(o, .6);
  }
  function push(o, r) {
    for (const h of V.HEAPS) { const d = far(o, h), min = h.r + r; if (d < min && d > 0) { o.x = h.x + (o.x - h.x) / d * min; o.z = h.z + (o.z - h.z) / d * min; } }
    const d = Math.hypot(o.x, o.z); if (d > V.EDGE) { o.x *= V.EDGE / d; o.z *= V.EDGE / d; }
  }
  const around = (c, from, to) => { const a = Math.random() * TAU, r = from + Math.random() * (to - from); return { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r }; };

  function strike(power) {
    if (S.down) return;
    const what = U.hit(S.suit, power);
    flash(what === "shield" ? "spark" : "hurt"); noise.hit();
    if (what === "empty") { noise.empty(); say("The shield is gone. Keep clear for four and a half seconds and it grows back."); }
    if (what === "health") say(`${S.suit.health} of 8 lamps of health left. They do not grow back.`);
    if (what === "down") { S.down = 2.5; held.clear(); $("dark").setAttribute("class", "on"); say("The suit is down. It wakes again in a moment."); }
  }
  function fell(o) { o.fallen = .01; o.pace = 0; o.back = 9; say("A stray folds up."); }
  function wound(o, power) { if (o.fallen) return; o.life -= power; o.struck = .12; if (o.life <= 0) fell(o); }

  function shoot() {
    S.shot = true; noise.shot();
    const spec = U.TOOLS[S.suit.tool]; let best = null;
    for (const o of S.world.strays) {
      const p = U.relative(S.me, o.x, o.z);
      if (!o.fallen && p.z > 0 && p.z < 45 && Math.abs(p.x) < .7 + p.z * .012 && (!best || p.z < best.z)) best = { o, z: p.z };
    }
    if (best) wound(best.o, spec.power);
    const d = best ? best.z - .4 : 18 + Math.random() * 10, a = S.me.yaw + (Math.random() - .5) * .03;
    S.world.sparks.push({ x: S.me.x + Math.sin(a) * d, z: S.me.z + Math.cos(a) * d, y: best ? 1.2 + Math.random() * .6 : .1, t: .12 });
  }
  function throwJar() {
    if (S.view !== "field" || !S.has.tool || S.down) return;
    if (!S.suit.jars) return say("No jars left. Look for a crate with a yellow band.");
    S.suit.jars--;
    S.world.thrown.push({ x: S.me.x, z: S.me.z, y: 1.5, vx: Math.sin(S.me.yaw) * 11, vz: Math.cos(S.me.yaw) * 11, vy: 4.6 });
    say(`Jar thrown. ${S.suit.jars} left.`);
  }
  function take(c) {
    const s = S.suit, t = s.tools[0];
    if (c.kind === "rivets") { if (t.spare >= 600) return; t.spare = Math.min(600, t.spare + 120); s.tools[1].spare = Math.min(240, s.tools[1].spare + 24); note("Taken: 120 rivets, 24 pins"); }
    else if (c.kind === "jars") { if (s.jars >= U.JARS) return; s.jars = Math.min(U.JARS, s.jars + 2); note("Taken: 2 jars"); }
    else if (c.kind === "mend") { if (s.health >= U.HEALTH) return; s.health = U.HEALTH; note("Mended: 8 lamps"); }
    else { if (s.shield > 1) return; s.shield = 3; s.warn = false; note("Double charge on the shield"); }
    c.gone = 25; noise.take();
  }

  function field(dt) {
    const me = S.me, w = S.world, on = (k) => held.has(k);
    if (S.down) {
      S.down -= dt;
      if (S.down <= 0) { S.down = 0; const tools = S.suit.tools; S.suit = U.create(); S.suit.tools = tools; Object.assign(me, { x: 0, z: 0, yaw: 0 }); w.bolts = []; S.idle = 99; $("dark").setAttribute("class", ""); say("The suit is awake again. The strays wait until you move."); }
      return;
    }
    S.idle += dt; if (held.size) S.idle = 0;
    const ahead = on("ahead") - on("back"), side = on("stepRight") - on("stepLeft"), k = 4.2 * dt / Math.max(1, Math.hypot(ahead, side));
    S.moving = !!(ahead || side);
    me.x += (Math.sin(me.yaw) * ahead + Math.cos(me.yaw) * side) * k; me.z += (Math.cos(me.yaw) * ahead - Math.sin(me.yaw) * side) * k;
    push(me, .8);

    if (S.has.tool) {
      S.burst = Math.max(0, S.burst - dt);
      const trigger = (on("fire") && !S.dry) || (S.burst > 0 && S.turnTo === null);
      for (const e of U.step(S.suit, dt, trigger)) {
        if (e === "shot") shoot();
        if (e === "refill") say("The tool is empty and refills itself.");
        if (e === "loaded") { noise.loaded(); say(`Loaded. ${S.suit.tools[S.suit.tool].spare} in reserve.`); }
        if (e === "charging") { noise.charging(); say("The shield is growing back."); }
        if (e === "full") say("Shield full.");
        if (e === "dry") { S.dry = true; S.burst = 0; say("Nothing left in this tool. Change tool with Q."); }
      }
      $("gun").classList.toggle("kick", trigger && S.suit.refill <= 0 && !S.dry && Math.floor(S.clock * 12.5) % 2 === 0);
    } else for (const e of U.step(S.suit, dt, false)) if (e === "charging") noise.charging();

    /* strays: walk, stand, and throw sparks at whoever has moved lately */
    const calm = S.idle > 20 || !S.has.tracker;
    for (const o of w.strays) {
      o.struck = Math.max(0, o.struck - dt); o.glow = Math.max(0, o.glow - dt); o.fired += dt;
      if (o.fallen) { o.fallen += dt; o.back -= dt; if (o.back <= 0) Object.assign(o, around(me, 24, 34), { fallen: 0, life: 12, goal: null, t: 0, next: 3 }); continue; }
      const d = far(o, me);
      roam(o, dt, 2.4, () => (calm ? around({ x: 0, z: 18 }, 4, 16) : around(me, 6, 12)));
      o.next -= dt;
      if (!calm && d < 26 && o.next <= .5 && o.next + dt > .5) o.glow = .5;       /* the eye lights before it throws */
      if (o.next <= 0) {
        o.next = 2.6 + Math.random() * 1.8;
        if (!calm && d < 26) { o.fired = 0; w.bolts.push({ x: o.x, y: 1.75, z: o.z, vx: (me.x - o.x) / d * 11, vz: (me.z - o.z) / d * 11, t: 3 }); }
      }
    }
    for (const o of w.wardens) roam(o, dt, 1.7, () => around(me, 3, 11));
    for (const b of w.bolts) {
      b.x += b.vx * dt; b.z += b.vz * dt; b.y += (1.45 - b.y) * dt; b.t -= dt;
      if (far(b, me) < .75) { b.t = 0; strike(.34); if (S.down) return; }
      if (V.HEAPS.some((h) => far(b, h) < h.r * .6)) b.t = 0;
    }
    w.bolts = w.bolts.filter((b) => b.t > 0);
    for (const j of w.thrown) {
      j.x += j.vx * dt; j.z += j.vz * dt; j.y += j.vy * dt; j.vy -= 9.8 * dt;
      if (j.y <= .1) { j.done = true; w.bursts.push({ x: j.x, y: .6, z: j.z, t: 0 }); noise.burst(); for (const o of w.strays) if (far(o, j) < 5.5) wound(o, 12); if (far(me, j) < 3) strike(.5); }
    }
    w.thrown = w.thrown.filter((j) => !j.done);
    for (const b of w.bursts) b.t += dt; w.bursts = w.bursts.filter((b) => b.t < .6);
    for (const p of w.sparks) p.t -= dt; w.sparks = w.sparks.filter((p) => p.t > 0);
    if (!motion.matches) w.wind += dt * .5;
    for (const c of w.crates) {
      c.gone = Math.max(0, c.gone - dt);
      if (c.gone || far(c, me) > 1.3) continue;
      if (S.has.tool) take(c);
      else if (c.first) { c.gone = 25; S.has.tool = true; S.picked = 0; noise.take(); note("Taken: a riveter"); say("The rounds and the reserve appear at the upper left. The tracker comes last."); }
    }
    if (S.has.tool && !S.has.tracker && (S.picked += dt) > 3) { S.has.tracker = true; S.idle = 0; note("Tracker on, 15 metres"); say("The tracker is on. The display is complete."); }
  }

  /* ---- waking ---- */
  const WORDS = {
    health: ["Reading the suit", "The lamps of health light one by one: red, yellow, blue."],
    look: ["Look at the lit lamp", "Look at the lit lamp: arrow keys, drag, or tap it. Four lamps."],
    walk: ["Walk to the brass ring", "Walk to the brass ring on the floor: hold W, or the Walk button."],
    shield: ["Shield growing", "The shield appears and fills from the right."],
    ready: ["Shield full. Press Enter", "Press Enter or Continue for the spark test."],
    done: ["Suit awake. Press Enter", "Shield and health are ready. Press Enter to go outside; the tool and the tracker come there."],
  };
  /* How far to turn, right and up, to face the lit lamp. */
  function toLamp() {
    const [x, y, z] = V.LAMPS[U.LOOKS[S.wake.look]], p = U.relative(S.me, x, z);
    return { right: Math.atan2(p.x, p.z), up: Math.atan2(y - V.EYE, Math.hypot(p.x, p.z)) - S.me.pitch };
  }
  /* Our own help, not in the game: where the lit lamp is when it is out of the
     picture. Place of the arrow in % of the stage, its turn, and the words. */
  function lampAway() {
    if (S.view !== "wake" || S.wake.stage !== "look") return null;
    const { width: w, height: h } = $("scene");
    if (V.inPicture(S.me, w, h, V.LAMPS[U.LOOKS[S.wake.look]])) return null;
    const { right, up } = toLamp();
    const k = Math.min(.44 * w / Math.abs(right), (up > 0 ? .34 : .42) * h / Math.abs(up));      /* below the health lamps */
    const words = [Math.abs(up) > .08 && (up > 0 ? "up" : "down"), Math.abs(right) > .09 && (right > 0 ? "to the right" : "to the left")].filter(Boolean).join(" and ");
    return { x: n1(50 + right * k / w * 100), y: n1(50 - up * k / h * 100), turn: Math.round(Math.atan2(-up, right) * 360 / TAU), words };
  }
  function wake(dt) {
    const me = S.me, w = S.wake, on = (k) => held.has(k);
    if (w.stage !== "dark" && w.stage !== "health") {
      const up = (on("lookUp") - on("lookDown")) * (S.invert ? -1 : 1);
      me.pitch = Math.max(-.6, Math.min(.6, me.pitch + up * dt * .9));
    }
    const free = !["dark", "health", "look"].includes(w.stage), go = free ? on("ahead") - on("back") : 0;
    me.x = Math.max(-2.6, Math.min(2.6, me.x + Math.sin(me.yaw) * go * dt * 2)); me.z = Math.max(-1.5, Math.min(V.MARK + .3, me.z + Math.cos(me.yaw) * go * dt * 2));
    let seen = false;
    if (w.stage === "look") {
      const { right, up } = toLamp();
      seen = Math.abs(right) < .09 && Math.abs(up) < .08;
    }
    for (const e of U.stepWake(w, dt, { seen, there: Math.hypot(me.x, me.z - V.MARK) < .8 })) {
      if (WORDS[e]) { note(WORDS[e][0]); say(WORDS[e][1]); }
      if (e === "lamp" || e === "seen") noise.lamp();
      if (e === "look") { S.task = WORDS.look[1]; S.away = ""; }
      if (e === "seen" && w.stage === "look") { S.task = `Good. Now the lamp ${{ right: "at the right", up: "above", down: "below" }[U.LOOKS[w.look]]}.`; S.away = ""; say(S.task); }
      if (e === "shield" || e === "charging") noise.charging();
      if (e === "struck") { flash("test"); noise.empty(); note("Spark test"); say("One spark takes the whole shield. It grows back by itself."); }
    }
    const away = lampAway()?.words || "";
    if (w.stage === "look" && away !== S.away) { S.away = away; say(away ? `${S.task} The lit lamp is out of the picture: ${away}.` : S.task); }
    once("next", ["ready", "done"].includes(w.stage), () => $("next").setAttribute("aria-disabled", String(!["ready", "done"].includes(w.stage))));
  }

  /* ---- time ---- */
  function tick(dt) {
    S.clock += dt;
    const turn = held.has("turnRight") - held.has("turnLeft");
    if (S.down) S.turnTo = null;
    else if (turn && !(S.view === "wake" && ["dark", "health"].includes(S.wake.stage))) { S.me.yaw = V.wrap(S.me.yaw + turn * dt * (S.view === "wake" ? .9 : 1.8)); S.turnTo = null; }
    if (S.turnTo) {        /* a tap: turn to that point, then fire */
      const dy = V.wrap(S.turnTo.yaw - S.me.yaw), dp = S.turnTo.pitch - S.me.pitch, d = Math.hypot(dy, dp), k = Math.min(1, dt * 5 / Math.max(d, .001));
      S.me.yaw = V.wrap(S.me.yaw + dy * k); S.me.pitch += dp * k;
      if (k === 1) S.turnTo = null;
    }
    const keep = S.view === "wake" && ["look", "walk", "ready", "done"].includes(S.wake.stage);
    let faded = false;
    S.notes.forEach((o, i) => {
      if (keep && !i) return;                    /* an instruction stays until it is done */
      const old = o.t; o.t += dt; faded ||= old < U.TIMES.note && o.t >= U.TIMES.note;
    });
    if (faded) drawNotes();
    if (S.view === "field") { field(dt); track(dt); } else wake(dt);
    display(); paint();
  }

  /* ---- commands ---- */
  function press(what) { S.idle = 0; if (what === "fire") { S.dry = false; S.burst = 0; } held.add(what); }
  function reset() { held.clear(); S.notes = []; drawNotes(); S.blips = []; S.down = 0; S.turnTo = null; S.burst = 0; S.dry = false; $("dark").setAttribute("class", ""); $("flash").setAttribute("class", ""); }
  function openField(staged = false) {
    reset(); S.view = "field"; S.suit = U.create(); S.world = newWorld(); S.me = { x: 0, z: 0, yaw: 0, pitch: 0 }; S.idle = 99;
    S.has = { tool: !staged, tracker: !staged, shield: true };
    if (staged) { S.world.crates.unshift({ kind: "rivets", x: 0, z: 5, gone: 0, first: true }); note("Take the riveter ahead"); say("Outside. Only shield and health are on. Walk ahead to the crate."); }
    else say("Salt works. The strays wait until you move.");
    chrome();
  }
  function openWake() { reset(); S.view = "wake"; S.wake = U.createWake(); S.me = { x: 0, z: 0, yaw: 0, pitch: 0 }; say("The suit wakes up in the pump room."); chrome(); }
  function chrome() {
    $("tab-field").setAttribute("aria-pressed", String(S.view === "field")); $("tab-wake").setAttribute("aria-pressed", String(S.view === "wake"));
    $("deck-field").hidden = S.view !== "field"; $("deck-wake").hidden = S.view !== "wake";
    display(); $("blips").innerHTML = ""; paint();
  }
  const DO = {
    field: () => openField(), wake: openWake, restart: () => (S.view === "wake" ? openWake() : openField()),
    reload() { if (S.view !== "field" || !S.has.tool || S.down) return; S.idle = 0; say(U.reload(S.suit) ? "Refilling." : S.suit.refill > 0 ? "Already refilling." : S.suit.tools[S.suit.tool].spare ? "The tool is full." : "No reserve left."); },
    jar() { S.idle = 0; throwJar(); },
    swap() { if (S.view !== "field" || !S.has.tool || S.down) return; S.idle = 0; S.dry = false; U.swap(S.suit); say(`Now the ${U.TOOLS[S.suit.tool].name}.`); },
    hit() { if (S.view === "field") { say("A spark hits the suit."); strike(.34); } },
    next() { if (S.view !== "wake") return; if (S.wake.stage === "done") openField(true); else if (U.continueWake(S.wake)) say("Spark test."); },
    invert() { S.invert = !S.invert; $("invert").setAttribute("aria-pressed", String(S.invert)); say(S.invert ? "Up looks down." : "Up looks up."); },
    sound() {
      S.sound = !S.sound; $("sound").setAttribute("aria-pressed", String(S.sound));
      if (S.sound) { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.resume) audio.resume(); noise.lamp(); }
    },
  };
  function act(name) { DO[name](); if (!S.frozen) display(); }

  /* ---- input ---- */
  const HOLD = { w: "ahead", s: "back", a: "stepLeft", d: "stepRight", arrowleft: "turnLeft", arrowright: "turnRight", " ": "fire", f: "fire" };
  const TAP = { r: "reload", g: "jar", q: "swap", h: "hit", x: "restart", m: "sound", y: "invert", enter: "next", f1: "field", f2: "wake" };
  const holdFor = (key) => (key === "arrowup" ? (S.view === "wake" ? "lookUp" : "ahead") : key === "arrowdown" ? (S.view === "wake" ? "lookDown" : "back") : HOLD[key]);
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase(), control = e.target && e.target.closest && e.target.closest("button, a, summary");
    if (control && (key === " " || key === "enter")) return;                 /* they belong to the button */
    const h = holdFor(key);
    if (h) { e.preventDefault(); if (!e.repeat) press(h); }
    else if (TAP[key]) { e.preventDefault(); if (!e.repeat) act(TAP[key]); }
  });
  window.addEventListener("keyup", (e) => { const key = e.key.toLowerCase(); if (key === "arrowup" || key === "arrowdown") ["ahead", "back", "lookUp", "lookDown"].forEach((k) => held.delete(k)); else held.delete(holdFor(key)); });
  window.addEventListener("blur", () => held.clear());
  for (const b of document.querySelectorAll("[data-do]")) b.addEventListener("click", () => act(b.getAttribute("data-do")));
  for (const b of document.querySelectorAll("[data-hold]")) {
    const what = b.getAttribute("data-hold"), off = () => { held.delete(what); b.classList.remove("held"); };
    b.addEventListener("pointerdown", (e) => { if (e.button) return; press(what); b.classList.add("held"); if (b.setPointerCapture) b.setPointerCapture(e.pointerId); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, off);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    /* Enter or Space on the button: a short press */
    b.addEventListener("click", (e) => { if (e.detail === 0) { press(what); setTimeout(off, 350); } });
  }
  let drag = null;
  const focal = () => { const b = $("stage").getBoundingClientRect(); return { b, f: .62 * Math.max(b.width, b.height * 1.3) }; };
  $("stage").addEventListener("pointerdown", (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, far: 0 }; if ($("stage").setPointerCapture) $("stage").setPointerCapture(e.pointerId); });
  $("stage").addEventListener("pointermove", (e) => {
    if (!drag || S.down) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, { f } = focal();
    drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    if (drag.far < 8 || (S.view === "wake" && ["dark", "health"].includes(S.wake.stage))) return;
    S.idle = 0; S.turnTo = null; S.me.yaw = V.wrap(S.me.yaw - dx / f);
    if (S.view === "wake") S.me.pitch = Math.max(-.6, Math.min(.6, S.me.pitch + dy / f * (S.invert ? -1 : 1)));
  });
  $("stage").addEventListener("pointerup", (e) => {
    if (!drag) return;
    const tap = drag.far < 8; drag = null;
    if (!tap || S.down || (S.view === "wake" && ["dark", "health"].includes(S.wake.stage))) return;
    const { b, f } = focal(), yaw = S.me.yaw + Math.atan((e.clientX - b.left - b.width / 2) / f);
    S.idle = 0; S.turnTo = { yaw, pitch: S.view === "wake" ? Math.max(-.6, Math.min(.6, S.me.pitch - Math.atan((e.clientY - b.top - b.height / 2) / f))) : 0 };
    if (S.view === "field" && S.has.tool) { S.dry = false; S.burst = .5; }
  });
  $("stage").addEventListener("pointercancel", () => { drag = null; });

  /* ---- start ---- */
  build(); S.world = newWorld(); resize(); openField();
  window.addEventListener("resize", resize);
  let last = 0;
  function frame(now) { const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (!S.frozen) tick(dt); window.requestAnimationFrame(frame); }
  window.requestAnimationFrame(frame);
  window.SPROUT = { S, held, tick, act, press, display, track, paint, note, strike, openField, openWake, wave };
})();
