// TERNLINE: the night, without a picture. Places, ice, two ships, the talks and what they change. Distances in metres, times in seconds.
"use strict";
const PATROL = (() => {
  const PLACES = {
    MANTELPIECE: { p: [0, 0, 0], home: true }, WICK: { p: [-9200, 260, 900] }, TALLOW: { p: [-8000, -200, -19500] }, EMBER: { p: [1000, 120, -14000] },
  };
  const ICE = { p: [-7400, 0, -9800], r: 5600, name: "Old ice" };
  const NAMES = { siskin: "SISKIN", agnes: "CONTROL", oake: "OAKE" };
  const SYSTEMS = { radar: "RADAR", screen: "SCREEN", engine: "ENGINE", helm: "HELM", lamp: "LAMP" };
  const FACE = 2, SNOW = .5, AIR = 270, MEND = 14, TOP = 400;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (v) => Math.hypot(v[0], v[1], v[2]), dist = (a, b) => len(sub(a, b));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const ahead = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const km = (m) => (m / 1000).toFixed(1) + " km", clock = (s) => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, "0")}`;

  const LAST = dist(PLACES.EMBER.p, PLACES.MANTELPIECE.p);

  /* What people say. {n} is filled in. A question has answers, and `none` for silence. */
  const TALK = {
    start: { who: "agnes", say: ["Fulmar, Siskin, good evening. Two lamps to look at.", "Then home. There is soup."] },
    kettle: { who: "siskin", say: ["Fulmar? Did you turn the kettle off?"], ask: ["Yes. I think so.", "That was your job."], then: [["You think so."], ["Then we have a small problem."]], none: ["I will take that as a no."] },
    dark: { who: "siskin", say: ["There is WICK. Dark as a cupboard.", "Give it some light. That wakes them."] },
    log: { who: "agnes", say: ["Fulmar, I need tonight's log. Now, please."], ask: ["WICK was dark. We are on it.", "Not now. Later."], then: [["Thank you. Somebody answers me."], ["Later, then."]], none: ["I will ask again."] },
    lit: { who: "siskin", say: ["Look at that. Good as new.", "TALLOW next. There is ice on the way."] },
    round: { who: "siskin", say: ["I can go round by the left and look."], ask: ["Go. Stay in sight.", "No. Stay on my wing."], then: [["Two minutes. I will be good."], ["On your wing. As ever."]], none: ["Nobody says no. Off I go."] },
    logAgain: { who: "agnes", say: ["It is later, Fulmar. The log, please."], ask: ["One lamp lit. Ice here.", "I am busy!"], then: [["Ice? Mind yourselves."], ["I can hear that."]], none: ["Hm."] },
    hit: { who: "siskin", say: ["Something hit me. Something big."] },
    blind: { who: "siskin", say: ["All my screens are dark.", "Fulmar? Show me a light."] },
    seen: { who: "siskin", say: ["I see your lamp. Only your lamp.", "Do not tell Control. Please."], ask: ["I have to tell her.", "Not unless she asks."], then: [["Then tell it gently. She is my mother."], ["She will ask. She is my mother."]], none: ["She is my mother, you know."] },
    piano: { who: "oake", say: ["Hello? Barge Slow Margaret here.", "I have lost a piano. Has anybody seen it?"], ask: ["I will look out for it.", "Not now. My friend is hurt."], then: [["You are kind. It is brown. An upright."], ["Hurt? Then take my big lamp, all of it."]], none: ["Nobody. Well. I will try later."] },
    pianoAgain: { who: "oake", say: ["Slow Margaret again. About the piano."], ask: ["I will look out for it.", "Not now. My friend is hurt."], then: [["You are kind. It is brown. An upright."], ["Hurt? Then take my big lamp, all of it."]], none: ["A quiet night, this."] },
    found: { who: "oake", say: ["That is her! Not one string gone.", "Here is some light for you two."] },
    engines: { who: "agnes", say: ["I count two ships and one engine. Fulmar?"], ask: ["Siskin is hurt. Get the deck ready.", "A loose wire. Nothing more."], then: [["The deck will be ready. Bring him slowly."], ["I have known that wire for 31 years."]], none: ["Your silence is very loud, Fulmar."] },
    told: { who: "siskin", say: ["You said it kindly. Thank you."] },
    asked: { who: "siskin", say: ["Well. She asked."] },
    betrayed: { who: "siskin", say: ["You could have warned me first."] },
    words: { who: "siskin", say: ["Talk to me. No numbers. Anything."], ask: ["The soup will be hot.", "Sing something."], then: [["Leek. It is always leek. Good."], ["You asked for it. La, la. Mind the ice."]], none: ["Or I talk. I can do that."] },
    deck: { who: "agnes", say: ["I see you both. Who comes in first?"], ask: ["Siskin first. I hold the lamp.", "Together, side by side."], then: [["Stop there and light his way, Fulmar."], ["Together. Slowly, at a hundred."]], none: ["Together, then. Slowly, at a hundred."] },
    down: { who: "siskin", say: ["I am on the deck. I am lying on it.", "Your turn, Fulmar."] },
    lost: { who: "siskin", say: ["Fulmar? I have lost your light."] },
    back: { who: "siskin", say: ["There you are."] },
    hot: { who: "siskin", say: ["My engine is hot. Can we go slower?"] },
    stop: { who: "siskin", say: ["Engine is off. Give it a moment."] },
    again: { who: "siskin", say: ["And running. Slower, please."] },
    knock: { who: "siskin", say: ["That one touched me. I am still here."] },
    thin: { who: "siskin", say: ["The air is getting thin in here."] },
    fast: { who: "agnes", say: ["Too fast. Go round, please."] },
    wide: { who: "agnes", say: ["That is my wall, not my door. Again."] },
    alone: { who: "agnes", say: ["You left him out there. Again, with him."] },
    out: { who: "agnes", say: ["He is quiet. The tug is going out now."] },
    tug: { who: "agnes", say: ["The tug is on its way. Stay where you are."] },
    home: { who: "agnes", say: ["Doors closed. Both of you, inside."] },
    how: { who: "siskin", say: ["{how}"] }, come: { who: "siskin", say: ["Coming to your light."] }, hold: { who: "siskin", say: ["Holding here. Do not be long."] }, slow: { who: "siskin", say: ["Slowly. My engine says thank you."] },
    wing: { who: "siskin", say: ["I am here. All is well."] }, where: { who: "agnes", say: ["{where}"] }, tell: { who: "agnes", say: ["Thank you for telling me. The deck will be ready."] }, idle: { who: "agnes", say: ["I am listening, Fulmar."] },
  };

  function start(seed = 7) {
    let n = seed; const rnd = () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const G = {
      phase: "tube", t: 0, tube: 0, me: { p: [0, 0, 0], yaw: Math.atan2(PLACES.WICK.p[0], PLACES.WICK.p[2]) + .16, pitch: -.05, vy: 0, vp: 0, speed: 0, command: 0 },
      auto: false, charge: 7, fill: 0, flash: -99, shield: [40, 40], armour: [3, 3, 3, 3], out: {}, mend: "", mended: 0, hitLine: "", hitAt: -99, fuel: .97, knocks: 0,
      sis: { p: [0, 0, 0], v: [0, 0, 1], speed: 0, heat: 20, air: AIR, hurt: false, sees: true, lit: 0, order: "come", stopped: false, away: false, landed: false, lost: 0, trust: 0 },
      wick: 0, done: {}, answers: {}, way: "", leg: 0, told: false, lamp: false, look: false, found: false, piano: null, barge: null, first: false, guide: 0, rounds: 0,
      rocks: [], lines: [], talk: null, ask: null, caption: null, snow: 0, target: "", lock: 0, tug: false, end: "", log: [], log2: 0, events: [],
    };
    /* The way of the patrol, and where to point now: to Siskin as long as he is lost. */
    const wayName = () => ({ tube: "WICK", launch: "WICK", wick: "WICK", tallow: "TALLOW" })[G.phase] || (G.phase === "home" && G.way === "long" && !G.leg ? "EMBER" : "MANTELPIECE");
    const goalName = () => G.sis.hurt && !G.sis.landed && G.phase !== "choose" && G.phase !== "end" && (!G.sis.sees || G.phase === "blind" || G.phase === "seen") ? "SISKIN" : wayName();
    const place = (name) => name === "SISKIN" ? G.sis.p : name === "PIANO" ? G.piano : name === "OAKE" ? G.barge : PLACES[name]?.p;
    const to = (name) => { const p = place(name); return { name, p, d: dist(p, G.me.p) }; }, goal = () => to(goalName());
    /* Angle from the sight, and the way round the dial. */
    const off = (p) => { const v = sub(p, G.me.p), l = len(v) || 1, f = ahead(G.me.yaw, G.me.pitch); return Math.acos(clamp((v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / l, -1, 1)); };
    const event = (k, x) => G.events.push([k, x]);

    /* ---- talking ---- */
    const said = new Set();
    const say = (id, fill) => { const t = TALK[id]; if (!t) throw new Error("nobody says " + id); t.say.forEach((text, i) => G.lines.push({ id, who: t.who, text: text.replace(/{(\w+)}/g, (_, k) => fill[k]), ask: i === t.say.length - 1 && t.ask ? id : "" })); said.add(id); };
    const once = (id, fill) => { if (!said.has(id)) say(id, fill); };
    const quiet = () => !G.lines.length && !G.talk && !G.ask && !G.snow;
    const AFTER = {
      kettle: (a) => { G.sis.trust += a < 0 ? -1 : 1; },
      log: (a) => { G.log2 = a === 0 ? 0 : 1; },
      round: (a) => { G.sis.away = a !== 1; G.sis.trust += a === 0 ? 1 : a < 0 ? -1 : 0; },
      seen: (a) => { G.sis.trust += a === 1 ? 1 : 0; G.phase = "choose"; event("chart"); },
      piano: (a) => { if (a === 0) G.look = true; if (a === 1) G.lamp = true; },
      pianoAgain: (a) => { if (a === 0) G.look = true; if (a === 1) G.lamp = true; },
      engines: (a) => { if (a === 0) { G.told = true; const s = G.answers.seen; say(s === 0 ? "told" : s === 1 ? "asked" : "betrayed"); if (s === undefined || s < 0) G.sis.trust--; } },
      words: (a) => { G.sis.trust += a < 0 ? -1 : 2; },
      deck: (a) => { G.first = a === 0; },
      link: (a) => { if (a === 0) { G.ask = { id: "orders", to: "SISKIN", rows: ["Come to my light.", "Wait there.", "Slow. Cool down.", "How do you look?", "Nothing."], left: 20, all: 20 }; } else if (a === 1) G.ask = { id: "control", to: "CONTROL", rows: ["Where are we?", ...(G.sis.hurt && !G.told ? ["Siskin is hurt."] : []), "Nothing."], left: 20, all: 20 }; return true; },
      orders: (a) => order(["come", "hold", "slow", "how"][a]),
      control: (a, rows) => { const r = rows[a] ?? ""; if (r.startsWith("Where")) { const g = goal(); say("where", { where: `${g.name}, ${km(g.d)}, ${Math.abs(off(g.p)) < .3 ? "straight ahead" : "but not where you point"}.` }); } else if (r.startsWith("Siskin")) { G.told = true; say("tell"); } },
    };
    const order = (o) => {
      const s = G.sis; if (!o) return; if (s.landed) return say("idle");
      if (o === "how") { say(s.hurt ? "how" : "wing", { how: `Air ${clock(s.air)}. Engine ${s.heat > 75 ? "very hot" : s.heat > 45 ? "warm" : "cool"}. ${s.trust > 1 ? "I am all right." : s.trust < 0 ? "Not good." : "So so."}` }); if (s.hurt && !G.done.how) { G.done.how = 1; s.trust++; } return; }
      s.order = o; if (o === "come") s.away = false; if (!s.hurt) return say("wing"); say(o);
    };
    const answer = (i) => {
      const a = G.ask; if (!a || i >= a.rows.length) return false;
      const t = TALK[a.id]; G.ask = null;
      if (t) { G.answers[a.id] = i; const back = i < 0 ? t.none : t.then[i]; G.lines.unshift(...back.map((text) => ({ id: a.id, who: t.who, text, ask: "" }))); G.log.push([NAMES[t.who], i < 0 ? "(silence)" : a.rows[i]]); }
      AFTER[a.id]?.(i, a.rows); if (!G.ask) G.snow = SNOW; event("answer", i); return true;
    };
    const link = () => { if (G.ask && !TALK[G.ask.id]) { G.ask = null; G.snow = SNOW; return true; } if (!quiet() || !["wick", "tallow", "blind", "home", "deck"].includes(G.phase)) return false; G.ask = { id: "link", to: "Who?", rows: ["SISKIN", "CONTROL", "Nobody."], left: 20, all: 20 }; return true; };

    /* ---- the ships ---- */
    const most = () => G.out.lamp ? 3 : 7;
    const flash = () => {
      if (!["wick", "tallow", "blind", "home", "deck"].includes(G.phase) || G.charge < 1) { event("empty"); return false; }
      G.charge--; G.flash = G.t; event("flash"); const s = G.sis;
      if (G.phase === "wick" && dist(PLACES.WICK.p, G.me.p) < 1800 && off(PLACES.WICK.p) < .16) { G.wick++; event("hitlamp"); if (G.wick === 1) once("log"); if (G.wick >= 3) { G.phase = "tallow"; G.done.wick = 1; G.at = G.t; once("lit"); } }
      if (s.hurt && !s.landed && ((dist(s.p, G.me.p) < 3600 && off(s.p) < .75) || dist(s.p, G.me.p) < 380)) { const was = s.sees; s.sees = true; s.lit = G.t; if (!was && G.phase !== "blind"  && s.lost && quiet()) say("back"); }
      if (G.look && !G.found && G.piano && dist(G.piano, G.me.p) < 1800 && off(G.piano) < .16) { G.found = true; G.lamp = true; say("found"); }
      if (G.phase === "deck" && G.first && !s.landed && G.me.speed < 25 && off(PLACES.MANTELPIECE.p) < .2) { G.guide++; event("hitlamp"); }
      return true;
    };
    const sight = () => G.sis.hurt ? clamp(12 + G.sis.trust, 9, 16) : 99;
    const wound = (side, hard) => {
      const i = side === 1 ? 1 : 0; G.knocks++; G.hitAt = G.t; let left = hard - G.shield[i]; G.shield[i] = Math.max(0, G.shield[i] - hard); event("hit", hard);
      if (left > 0) { G.armour[side] = Math.max(0, G.armour[side] - 1 - (left > 18)); const whole = Object.keys(SYSTEMS).filter((k) => !G.out[k]); if (whole.length > 1) { const k = whole[rnd() * whole.length | 0]; broke(k); } }
    };
    const broke = (k) => { G.out[k] = true; G.hitLine = SYSTEMS[k] + " OUT"; if (!G.mend) { G.mend = k; G.mended = 0; } G.charge = Math.min(G.charge, most()); event("broke", k); };
    const mendNext = () => { const l = Object.keys(SYSTEMS).filter((k) => G.out[k]); if (!l.length) return ""; G.mend = l[(l.indexOf(G.mend) + 1) % l.length]; G.mended = 0; return G.mend; };

    const thick = () => { const d = dist(G.me.p, ICE.p) / ICE.r; return d >= 1 ? 0 : Math.sqrt(1 - d) * (G.lamp ? .55 : 1); };
    const rocks = (dt) => {
      const m = G.me, f = ahead(m.yaw, m.pitch), want = Math.round(36 * thick());
      for (let i = G.rocks.length - 1; i >= 0; i--) {
        const r = G.rocks[i], v = sub(r.p, m.p), l = len(v), on = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
        for (let k = 0; k < 3; k++) r.p[k] += r.v[k] * dt; r.turn += r.spin * dt;
        if (l > 2700 || on < -260) { G.rocks.splice(i, 1); continue; }
        const aside = Math.sqrt(Math.max(0, l * l - on * on)); r.danger = on > 0 && on < m.speed * 6 + 60 && aside < r.r + 26;
        if (l < r.r + 9) { G.rocks.splice(i, 1); wound(on > l * .3 ? 0 : v[0] * Math.cos(m.yaw) - v[2] * Math.sin(m.yaw) < 0 ? 2 : 3, clamp(14 + m.speed * .1 + r.r * .3, 18, 62)); continue; }
        if (G.sis.hurt && !G.sis.landed && dist(r.p, G.sis.p) < r.r + 6) { G.rocks.splice(i, 1); G.sis.air = Math.max(20, G.sis.air - 12); G.sis.heat += 12; event("knock"); if (quiet()) say("knock"); }
      }
      while (G.rocks.length < want) {
        const line = rnd() < .13, a = rnd() * 6.283, e = line ? rnd() * .025 : .05 + Math.sqrt(rnd()) * .62, d = G.rocks.length < want / 2 && !G.done.rocks ? 700 + rnd() * 1900 : 1900 + rnd() * 700, q = ahead(m.yaw + Math.cos(a) * e, clamp(m.pitch + Math.sin(a) * e * .8, -1.3, 1.3));
        G.rocks.push({ p: [m.p[0] + q[0] * d, m.p[1] + q[1] * d, m.p[2] + q[2] * d], r: 12 + rnd() ** 2 * 62, v: [rnd() * 14 - 7, rnd() * 8 - 4, rnd() * 14 - 7], kind: rnd() * 5 | 0, turn: rnd() * 8, spin: rnd() * 1.4 - .7, danger: false });
      }
      if (want) G.done.rocks = 1;
    };
    const siskin = (dt) => {
      const s = G.sis, m = G.me; if (s.landed) return;
      const c = Math.cos(m.yaw), k = Math.sin(m.yaw), f = ahead(m.yaw, m.pitch); let to = [m.p[0] + f[0] * 240 + c * 66, m.p[1] + f[1] * 240 - 9, m.p[2] + f[2] * 240 - k * 66], cap = 440;
      if (s.away && !s.hurt) to = [to[0] - c * 1500 + f[0] * 700, to[1] + 120, to[2] + k * 1500 + f[2] * 700];
      if (s.hurt) {
        s.air = Math.max(0, s.air - dt); cap = s.order === "slow" ? 150 : 245;
        if (G.phase === "home" || G.phase === "deck") { const seen = s.sees; if (G.t - s.lit > sight() && dist(s.p, m.p) > 150) s.sees = false; if (seen && !s.sees) { s.lost++; s.trust--; event("lost"); if (quiet()) say("lost"); } }
        if (!s.sees || s.stopped || s.order === "hold" || G.phase === "choose") cap = 0;
        s.heat = clamp(s.heat + (s.speed > 185 ? (s.speed - 175) * .055 : -1.5 + (s.speed > 160 ? .8 : 0)) * dt, 0, 100);
        if (s.heat >= 100 && !s.stopped) { s.stopped = true; event("lost"); say("stop"); } if (s.stopped && s.heat < 62) { s.stopped = false; say("again"); }
        if (s.stopped) s.heat -= 1.6 * dt; if (s.heat > 78 && quiet() && !s.stopped) once("hot"); if (s.air < 60 && quiet()) once("thin");
        if (G.phase === "deck" && G.first) { if (G.guide >= 3) { to = PLACES.MANTELPIECE.p; cap = 170; s.lit = G.t; s.sees = true; if (dist(s.p, to) < 110) { s.landed = true; say("down"); return; } } else cap = Math.min(cap, 110); }
      }
      const v = sub(to, s.p), l = len(v) || 1, want = Math.min(cap, G.phase === "deck" && G.first ? cap : l < 700 ? m.speed * Math.min(1, .6 + l / 200) + l * .55 : 1e3); s.speed += clamp(want - s.speed, -130 * dt, 110 * dt); if (s.speed < 1) s.speed = Math.max(0, s.speed);
      const go = Math.min(l, s.speed * dt); for (let i = 0; i < 3; i++) s.p[i] += v[i] / l * go;
      const h = l < 60 ? f : v.map((q) => q / l), b = 1 - Math.exp(-dt * 2.4); if (s.speed > 4) { s.v = s.v.map((q, i) => q + (h[i] - q) * b); const z = len(s.v) || 1; s.v = s.v.map((q) => q / z); }
    };

    const finish = (how) => { if (G.end) return; G.end = how; G.phase = "end"; G.lines.length = 0; G.talk = G.ask = null; G.endAt = G.t; say(how === "deck" ? "home" : how); event("end"); };
    const goRound = (why) => { G.rounds++; const s = Math.hypot(G.from[0], G.from[2]), u = [G.from[0] / s, 0, G.from[2] / s]; G.me.p = [u[0] * 2300, 60, u[2] * 2300]; G.me.yaw = Math.atan2(-u[0], -u[2]); G.me.pitch = -.02; G.me.speed = G.me.command = 100; if (!G.sis.landed) { G.sis.p = [u[0] * 2100, 50, u[2] * 2100]; G.sis.lit = G.t; G.sis.sees = true; } G.snow = SNOW; event("round"); say(why); };

    /* What happens when. */
    const story = () => {
      const m = G.me, g = to(wayName());
      if (G.phase === "wick") { if (G.t > 5 && quiet()) once("kettle"); if (g.d < 3300 && quiet()) once("dark"); }
      if (G.phase === "tallow") {
        const s = G.t - G.at, into = thick();
        if (s > 9 && quiet()) once("round"); if (into > .3 && G.log2 && quiet() && said.has("round")) { G.log2 = 0; say("logAgain"); }
        if ((into > .55 || g.d < 7000) && said.has("round") && quiet() && s > 24) { G.phase = "blind"; G.sis.hurt = true; G.sis.sees = false; G.sis.order = "come"; G.sis.heat = 48; G.sis.speed *= .3; event("bang"); G.shield[0] = 9; wound(G.sis.away ? 2 : 0, 34); if (!G.out.radar) broke("radar"); say("hit"); say("blind"); G.auto = false; }
      }
      if (G.phase === "blind" && G.sis.sees && quiet()) { G.phase = "seen"; say("seen"); }
      if (G.phase === "home") {
        const s = G.t - G.at; if (s > 6 && quiet()) once("piano"); if (s > 32 && quiet() && G.answers.piano === -1) once("pianoAgain");
        const all = G.whole, left = g.d + (G.way === "long" && !G.leg ? LAST : 0); if (left < all * .7 && quiet() && said.has("piano")) once("engines"); if (left < all * .5 && quiet() && said.has("engines")) once("words");
        if (G.way === "long" && !G.leg && g.d < 700) { G.leg = 1; G.done.ember = 1; event("point"); }
        if (wayName() === "MANTELPIECE" && dist(PLACES.MANTELPIECE.p, m.p) < 3400) { G.phase = "deck"; G.from = [...m.p]; }
      }
      if (G.phase === "deck") {
        if (quiet()) once("deck"); const p = m.p, u = Math.hypot(G.from[0], G.from[2]), along = (p[0] * G.from[0] + p[2] * G.from[2]) / u, aside = Math.abs(p[0] * G.from[2] - p[2] * G.from[0]) / u;
        if (along < 95) { const gate = G.told ? 64 : 42; if (m.speed > 145) goRound("fast"); else if (aside > gate || Math.abs(p[1]) > gate * .8) goRound("wide"); else if (!G.sis.landed && (!G.sis.sees || G.first || dist(G.sis.p, p) > 900)) goRound("alone"); else { G.sis.landed = true; finish("deck"); } }
      }
      if (G.sis.hurt && !G.sis.landed && G.sis.air <= 0) finish("out");
    };

    const step = (dt, stick = [0, 0]) => {
      G.t += dt;
      /* Voices go on in every phase. */
      if (G.snow > 0) G.snow = Math.max(0, G.snow - dt);
      else if (G.talk) { G.talk.t += dt; if (G.talk.t >= G.talk.for) { const a = G.talk.ask, more = G.lines.length; G.talk = null; if (a) { G.ask = { id: a, to: NAMES[TALK[a].who], rows: TALK[a].ask, left: 13, all: 13 }; event("ask"); } else if (!more) G.snow = SNOW; } }
      else if (G.lines.length && !(G.ask && TALK[G.ask.id])) { const l = G.lines.shift(); if (G.ask) G.ask = null; G.talk = { ...l, t: 0, for: clamp(.9 + l.text.length * .034, FACE, 3.5) }; G.caption = { who: NAMES[l.who], text: l.text, till: G.t + G.talk.for + 2.6 }; event("say", l); }
      if (G.ask) { G.ask.left -= dt; if (G.ask.left <= 0) answer(TALK[G.ask.id] ? -1 : G.ask.rows.length - 1); if (G.caption && G.ask && TALK[G.ask.id]) G.caption.till = G.t + 1; }
      if (G.caption && G.t > G.caption.till) G.caption = null;
      if (G.phase === "tube" || G.phase === "choose" || G.phase === "end") return;
      if (G.phase === "launch") { G.tube += dt / 1.1; G.me.speed = 200 * G.tube; if (G.tube >= 1) { G.phase = "wick"; G.t = 0; G.me.speed = G.me.command = 200; G.caption = null; G.sis.p = [Math.sin(G.me.yaw) * 200 + Math.cos(G.me.yaw) * 60, 0, Math.cos(G.me.yaw) * 200 - Math.sin(G.me.yaw) * 60]; G.sis.v = ahead(G.me.yaw, 0); G.sis.speed = 200; event("open"); } return; }

      const m = G.me, g = goal(); let [x, y] = stick;
      if (x || y) G.auto = false;
      if (G.auto) { const v = sub(g.p, m.p), a = wrap(Math.atan2(v[0], v[2]) - m.yaw), b = Math.atan2(v[1], Math.hypot(v[0], v[2])) - m.pitch; x = clamp(a * 3.4, -1, 1); y = clamp(b * 3.4, -1, 1); }
      const ease = 1 - Math.exp(-dt * 6); m.vy += (x * .62 - m.vy) * ease; m.vp += (y * .5 - m.vp) * ease;
      m.yaw = wrap(m.yaw + (m.vy - (G.out.helm && !G.auto ? .035 : 0)) * dt); m.pitch = clamp(m.pitch + m.vp * dt, -1.2, 1.2);
      const top = G.out.engine ? 160 : TOP; m.speed += clamp(Math.min(m.command, top) - m.speed, -130 * dt, 110 * dt);
      const f = ahead(m.yaw, m.pitch); for (let i = 0; i < 3; i++) m.p[i] += f[i] * m.speed * dt;
      G.fuel = Math.max(.08, G.fuel - m.speed * dt / 9e4);
      if (G.charge < most()) { G.fill += dt; if (G.fill > 1.7) { G.fill = 0; G.charge++; } }
      if (G.t - G.hitAt > 3) for (const i of [0, 1]) G.shield[i] = Math.min(40, G.shield[i] + dt * 1.6);
      if (G.mend) { G.mended += dt / MEND; if (G.mended >= 1) { delete G.out[G.mend]; event("mended", G.mend); G.mend = ""; G.mended = 0; G.hitLine = mendNext() ? SYSTEMS[G.mend] + " OUT" : ""; } }
      rocks(dt); siskin(dt);
      const near = targets(); if (!near.includes(G.target)) G.target = ""; if (!G.done.piano && near.includes("PIANO")) { G.done.piano = 1; G.target = "PIANO"; } const t = G.target || (g.d < 3000 ? g.name : ""); if (t && place(t) && off(place(t)) < .16 && dist(place(t), m.p) < 3600) G.lock = Math.min(1, G.lock + dt / .8); else G.lock = 0;
      story();
    };
    const targets = () => { const l = []; if (!G.sis.landed) l.push("SISKIN"); if (["wick", "tallow"].includes(G.phase) && dist(PLACES.WICK.p, G.me.p) < 6000) l.push("WICK"); if (G.look && !G.found && dist(G.piano, G.me.p) < 4200) l.push("PIANO"); if (G.lamp && dist(G.barge, G.me.p) < 7000) l.push("OAKE"); if (dist(PLACES.MANTELPIECE.p, G.me.p) < 6000) l.push("MANTELPIECE"); return l; };
    const aim = () => { const l = ["", ...targets()]; G.target = l[(l.indexOf(G.target) + 1) % l.length]; G.lock = 0; return G.target; };
    const choose = (way) => {
      if (G.phase !== "choose") return false;
      const p = way === "long" ? PLACES.EMBER.p : PLACES.MANTELPIECE.p, v = sub(p, G.me.p), l = len(v), u = v.map((q) => q / l), a = [u[2], 0, -u[0]]; G.way = way; G.phase = "home"; G.at = G.t; G.whole = l + (way === "long" ? LAST : 0);
      const on = l * .42; G.piano = [0, 1, 2].map((i) => G.me.p[i] + u[i] * on + a[i] * 620 + (i === 1 ? 70 : 0)); G.barge = [0, 1, 2].map((i) => G.me.p[i] + u[i] * (on + 1500) - a[i] * 900 + (i === 1 ? 160 : 0));
      G.sis.lit = G.t; G.sis.sees = true; G.log.push(["CHART", way === "long" ? "Round by EMBER" : "Through the ice"]); event("way"); return true;
    };
    const launch = () => { if (G.phase !== "tube") return false; G.phase = "launch"; G.lines.length = 0; G.talk = null; G.snow = 0; event("launch"); return true; };
    const speed = (d) => { if (["tube", "launch", "end"].includes(G.phase)) return; G.me.command = clamp(Math.round((G.me.command + d) / 20) * 20, 0, TOP); };
    const tug = () => { if (["tube", "launch", "end", "choose"].includes(G.phase)) return false; if (!G.tug) { G.tug = true; return false; } finish("tug"); return true; };

    /* One sentence: what to do now. k gives the words for a key. */
    const hint = (k = (s) => s) => {
      const s = G.sis, g = goal(), m = G.me, o = off(g.p);
      if (G.phase === "tube") return `You lead tonight. Leave the tube${k(" (Enter)")}.`;
      if (G.phase === "launch") return "Out you go.";
      if (G.phase === "choose") return `Choose the way home${k(" (1 or 2)")}. Time waits while the chart is open.`;
      if (G.phase === "end") return `The patrol is over${k(". Enter: fly again")}.`;
      if (G.tug) return `The tug would end the patrol here. Call it once more${k(" (X)")}, or do nothing.`;
      if (G.ask) return TALK[G.ask.id] ? `${NAMES[TALK[G.ask.id].who]} waits for you${k(` (${G.ask.rows.map((_, i) => i + 1).join(", ")})`)}. Silence is an answer too.` : `The link is open${k(" (1 to " + G.ask.rows.length + ")")}.`;
      const turn = o > .16 && !G.auto ? ` Turn until the white cross is in the sight${k(" (arrows; A turns for you)")}.` : "";
      if (G.phase === "wick") return g.d > 1800 ? `Fly to WICK, a lamp that went dark.${turn}${!turn && m.command < 300 ? ` Faster${k(" (W)")}.` : ""}` : `Slow down${k(" (S)")}, keep WICK in the sight and flash your lamp at it${k(" (F)")}: ${G.wick} of 3.`;
      if (G.phase === "tallow") return `On to TALLOW, through old ice. Steer round what is red on the radar.${turn}`;
      if (G.phase === "blind" || G.phase === "seen") return `Siskin cannot see. Turn to him${k(" (arrows or A)")} and flash your lamp${k(" (F)")}.`;
      if (G.phase === "home" || (G.phase === "deck" && !said.has("deck"))) {
        if (s.stopped) return `His engine is off for a moment. Wait near him${k(" (S)")}.`; if (s.order === "hold") return `Siskin holds. Call him to your light${k(" (C, 1, 1)")}.`;
        if (!s.sees) return `He has lost your light. Slow down${k(" (S)")}, get him in the window and flash${k(" (F)")}.`;
        const n = Math.max(0, Math.ceil(sight() - (G.t - s.lit)));
        if (G.target === "PIANO") return `Siskin needs your lamp${k(" (F)")} within ${n} s. Oake's piano is on the right: put it in the sight and flash, or leave it.`; return `Lead Siskin home. He sees only your lamp: flash it${k(" (F)")} within ${n} s.${turn || (m.command > 190 ? " Over 190 his engine gets hot." : "")}`;
      }
      if (G.first && !s.landed) return G.guide >= 3 ? "He is going in along your light. Hold still." : m.speed > 24 ? `Stop${k(" (S)")} with the door in the sight.` : `Flash along his way to the door${k(" (F)")}: ${G.guide} of 3.${turn}`;
      return `Fly in through the lit door, at 140 or less${m.command > 140 ? k(" (S)") : ""}.${turn}${s.landed ? "" : s.sees ? "" : ` He has lost your light: flash${k(" (F)")}.`}`;
    };
    const report = () => {
      const s = G.sis, a = G.answers, r = [], d = G.end === "deck";
      r.push([d ? "Siskin is home." + (s.air < 60 ? " He had " + clock(s.air) + " of air left." : " With " + clock(s.air) + " of air to spare.") : G.end === "out" ? "Siskin's air ran low. The tug had been listening, and got him in time." : s.hurt ? "The tug towed you both home. Nobody minds." : "The tug towed you home. Nobody minds.", "text"]);
      r.push([G.done.wick ? "WICK burns again." + (G.done.ember ? " You saw EMBER from close by, burning well." : "") + " TALLOW can wait until tomorrow." : "WICK is still dark. Another night."]);
      if (s.hurt) r.push([s.lost ? `He lost your light ${s.lost === 1 ? "once" : s.lost + " times"}. You came back for him.` : "He never lost your light."]);
      if (s.hurt) r.push([G.told ? "His mother heard it from you. The deck was ready." : a.engines === 1 ? "His mother has a wire on her desk, with your name on it." : "His mother knew anyway. She counts engines."]);
      if (a.piano !== undefined) r.push([G.found ? "The piano is back on the Slow Margaret. It needs tuning." : G.look ? "The piano is still out there, somewhere behind you." : G.lamp ? "Oake burned his big lamp for you all the way." : "Somebody lost a piano. Nobody answered him."]);
      if (a.kettle !== undefined) r.push([a.kettle === 0 ? "The kettle was on. You had said it was off." : a.kettle === 1 ? "The kettle was on. It was his job, and he says so." : "The kettle was on. You never answered him about it."]);
      r.push([d ? s.trust > 2 ? "\"Same time tomorrow, Fulmar? I will bring the soup.\"" : s.lost > 2 ? "\"You kept going out, Fulmar. But you always came back.\"" : s.trust < 0 ? "\"You could say more, you know. It is dark out there.\"" : "\"Thank you for the light, Fulmar.\"" : "\"Next time, slower. But thank you.\"", "yellow"]); return r;
    };
    say("start");
    return { G, step, launch, answer, link, flash, speed, mendNext, aim, targets, choose, tug, hint, report, goal, goalName, place, off, most, sight, quiet, thick, take: () => G.events.splice(0), PLACES };
  }
  return { start, PLACES, ICE, TALK, NAMES, SYSTEMS, FACE, SNOW, AIR, ahead, dist, km, clock };
})();
if (typeof module === "object") module.exports = PATROL;
