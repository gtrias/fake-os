// CUTAWAY: the evening. Who speaks, what must stay secret, what goes out. No picture here.
"use strict";
const SHOW = (() => {
  const DELAY = 2;            // seconds between a cut and the picture that goes out (source: Wikipedia)
  const COUNT = 11;           // seconds of a tape; the counter of the trailer goes from 11 to 00, one each second
  const HOLD = 7;             // after so long on one face, the light asks for another picture
  const BARS = 49;            // bars of the meter, counted on the frame
  const NAMES = { D: "DILYS", T: "TOBIAS", I: "INES", M: "MAUD", A: "EVERYBODY", _: "" };

  /* d: seconds, w: who, s: words, {…}: what Maud must not hear, best / ok: cameras, cue: a sound that would fit, from second c. */
  const PARTS = {
    one: { beats: [
      { d: 5, w: "D", s: "Good evening, Marram Bay. This is The Evening Lamp.", best: [2], ok: [1] },
      { d: 5, w: "D", s: "Hello to Maud in the lighthouse, who never misses us.", best: [2], ok: [1, 3] },
      { d: 6, w: "T", s: "I baked something tall today. For no reason at all.", best: [3], ok: [1], cue: "ooh", c: 3.5 },
      { d: 5, w: "D", s: "No reason. And how tall is it, Tobias?", best: [2], ok: [1, 3] },
      { d: 6, w: "T", s: "As tall as a good {lighthouse cake} should be, I think.", best: [3], ok: [1] },
      { d: 6, w: "D", s: "As tall as a loaf should be, he says. Music, Ines?", best: [2], ok: [1, 3], cue: "laugh", c: .5 },
      { d: 9, w: "I", s: "", note: "Ines plays The Ferry Is Late Again.", best: [4], ok: [1], cue: "clap", c: 6.5 },
      { d: 6, w: "D", s: "And that is Button. Button is not on my list.", best: [1], ok: [2, 4], cue: "laugh", c: 2 },
      { d: 6, w: "T", s: "She likes ribbons. Please, nobody hold a ribbon.", best: [3], ok: [2] },
      { d: 6, w: "D", s: "Tobias, say something. Slowly. While I look at you.", best: [2], ok: [3] },
      { d: 6, w: "T", s: "We are all so {proud of Maud}. Of mud. Good mud this year.", best: [3], ok: [2], cue: "laugh", c: 3.5 },
      { d: 6, w: "D", s: "The kettle is on. We are back in a moment.", best: [2], ok: [1, 3] },
    ], hide: [{ cams: [4], from: 9, to: 16.5, what: "the banner", why: "Ines is hanging the banner" }, { cams: [1], from: 51, to: 62, what: "the banner", why: "Button pulled the ribbon and the banner came down" }], waves: [[28, .62]] },
    two: { beats: [
      { d: 6, w: "D", s: "Welcome back. Our lamp makes a noise. Maud, you know lamps.", best: [2], ok: [1] },
      { d: 6, w: "D", s: "If you are watching, would you come and look at it?", best: [2], ok: [1, 3] },
      { d: 6, w: "T", s: "Bring a coat. Not for {the party}. For the wind.", best: [3], ok: [2] },
      { d: 5, w: "_", s: "", note: "In the window, the big light nods. She is putting on her coat.", best: [1], ok: [2, 3], cue: "ooh", c: 1.5 },
      { d: 8, w: "I", s: "", note: "Ines plays Wind on the Stairs.", best: [4], ok: [3], cue: "clap", c: 5.5 },
      { d: 6, w: "D", s: "There is a television in every shop window on her way.", best: [2], ok: [3, 4] },
      { d: 5.5, w: "T", s: "Then we all jump up and {shout surprise}. Oh. Did I say that?", best: [3], ok: [2, 1], cue: "laugh", c: 3.5 },
      { d: 4.5, w: "D", s: "What is that smell? Who has plugged in the urn?", best: [2], ok: [1, 3] },
    ], hide: [{ cams: [4], from: 9, to: 17, what: "the banner", why: "Ines is hanging the banner again" }, { cams: [1], from: 24, to: 37, what: "the cake", why: "The cake is rolling in, behind Dilys" }], waves: [[19, -.5], [36.5, .7]] },
    three: { beats: [
      { d: 5, w: "M", s: "Good evening. Somebody said there was a lamp to mend.", best: [4], ok: [1] },
      { d: 5, w: "A", s: "SURPRISE!", best: [1], ok: [4, 3], cue: "clap", c: 0 },
      { d: 6, w: "D", s: "Forty-one years of light, Maud. Tonight, you sit down.", best: [2], ok: [1, 3] },
      { d: 6, w: "M", s: "", best: [3], ok: [1], cue: "laugh", c: 3 },
      { d: 7, w: "I", s: "", note: "The neighbours come in. Somebody has brought another cake.", best: [1], ok: [2, 3, 4], cue: "horn", c: 1 },
      { d: 4, w: "D", s: "Good night, Marram Bay. Leave a light on.", best: [2], ok: [1] },
    ], hide: [], waves: [] },
  };
  const REPLY = ["I had no idea. None. I brought a screwdriver.", "I had a small idea. It smelled of vanilla.", "I knew before the goat did. So I baked one too."];
  const TAPES = [
    { id: "candle", name: "PELL'S CANDLES", line: "FOR WHEN THE LAMP IS OUT", note: "A row of Pell's candles burns on the cake." },
    { id: "umbrella", name: "OTTER UMBRELLAS", line: "TWO CAN STAND UNDER ONE", note: "Somebody opened an Otter umbrella indoors. Nobody minded." },
    { id: "teapot", name: "THE SLOW TEAPOT", line: "IT IS READY WHEN YOU ARE", note: "A Slow Teapot stands on the table. It is still not ready." },
    { id: "boots", name: "HOB & DAUGHTER BOOTS", line: "HOME IS A LONG WALK", note: "Maud got new boots from Hob & Daughter." },
    { id: "kelp", name: "KELP FOR BREAKFAST", line: "THE GOAT LIKES IT", note: "Button ate a full box of Kelp for Breakfast, and the box." },
  ];
  for (const p of Object.values(PARTS)) {
    let t = 0;
    for (const b of p.beats) {
      b.at = t; t += b.d; b.text = b.s.replace(/[{}]/g, "");
      const a = b.s.indexOf("{"); if (a < 0) continue;
      const z = b.s.indexOf("}") - 1, say = b.d - .9, n = b.text.length; b.slip = b.text.slice(a, z); b.bad = [.2 + a / n * say, Math.max(.2 + z / n * say, .2 + a / n * say + 1)];
    }
    p.length = t;
  }

  function start() {
    const G = {
      phase: "ready", t: 0, parts: [], cam: 2, cuts: [{ t: -99, src: 2 }], live: false, tape: null, tapeEnd: 0, ended: 0,
      viewers: 21, trend: 0, leaks: [], saved: 0, hushes: [], hush: false, hushUntil: 0, fx: null, laughs: 0,
      wave: { sig: 0, to: 0, lever: 0, bad: 0, ok: 9, mended: 0 }, slots: [0, 1, 4], shown: null, dead: 0, good: 0, out: 0,
      board: { main: true, fan: false, urn: false, pictures: true, tapes: true, speakers: true, sound: true }, tripped: 0,
    };
    let watch = {}, news = [];
    const powered = (what) => G.board.main && G.board[what];
    const partAt = (t) => { let p = null; for (const x of G.parts) if (x.at <= t) p = x; return p; };
    /** The moment of the studio at second t: which part, which beat, how far. */
    const moment = (t) => {
      const p = partAt(t); if (!p) return { part: null, s: 0, beat: null, b: 0 };
      const s = t - p.at, part = PARTS[p.id]; let beat = null; for (const b of part.beats) if (b.at <= s && s < b.at + b.d) beat = b;
      return { part: p.id, s, beat, b: beat ? s - beat.at : 0, over: s >= part.length };
    };
    const words = (b) => (b.w === "M" && !b.s ? REPLY[Math.min(2, Math.ceil(G.leaks.length / 2))] : b.text);
    const secret = (cam, t, lead = 0) => { const m = moment(t); return (m.part && PARTS[m.part].hide.find((h) => h.cams.includes(cam) && m.s >= h.from - lead && m.s < h.to)) || null; };
    /** How loud the studio is at second t, 0 to 1, and whether Maud must not hear it. */
    const voice = (t) => {
      const m = moment(t), b = m.beat; if (!b) return { v: .03, bad: false };
      if (b.w === "I") return { v: .35 + .3 * Math.abs(Math.sin(t * 5.2)) * Math.abs(Math.sin(t * 1.3 + 1)), bad: false };
      if (b.w === "_" || m.b < .2 || m.b > b.d - .5) return { v: .04, bad: false };
      return { v: .2 + .8 * Math.abs(Math.sin(t * 9.3) * Math.sin(t * 3.1 + b.at) * Math.cos(t * 1.7)) ** .7, bad: !!b.bad && m.b >= b.bad[0] && m.b < b.bad[1] };
    };
    const srcAt = (t) => { let s = G.cuts[0]; for (const c of G.cuts) if (c.t <= t) s = c; return s; };
    /** The light under camera n: green is the picture of the moment, amber will do, red must not go out. */
    const light = (n, t = G.t) => {
      if (!powered("pictures")) return "red";
      const m = moment(t); if (G.phase === "end") return "off";
      if (!m.part || !m.beat) return n === 1 || n === 2 ? "amber" : "red";
      if (secret(n, t, 1.2)) return "red";
      const held = heldFor(t), tired = held.src === n && held.s > HOLD && !m.beat.note, best = m.beat.best.includes(n);
      const rest = breather(t); if (rest) return n === held.src ? "green" : "amber";
      if (best) return tired ? "amber" : "green";
      if (!m.beat.ok.includes(n)) return "amber-"; // it will do, but it earns nothing
      const main = m.beat.best[0]; return held.src === main && held.s > HOLD && !m.beat.note ? "green" : "amber";
    };
    /** After a long face, another picture may stay for some seconds. */
    const breather = (t) => { let i = G.cuts.length - 1; while (i > 0 && G.cuts[i].t > t) i--; const b = moment(t).beat, now = G.cuts[i], was = G.cuts[i - 1]; return !!(was && b && !b.note && typeof was.src === "number" && was.t > 0 && t - now.t < 3.2 && now.t - was.t > HOLD && b.ok.includes(now.src) && b.best.includes(was.src)); };
    const heldFor = (t) => { const s = srcAt(t); return { src: s.src, s: t - s.t }; };

    const tell = (what) => news.push(what);
    const leak = (what) => { G.leaks.push(what); tell("leak"); G.viewers = Math.max(3, G.viewers - 1.5); };
    const begin = (id, at = G.t) => { G.phase = id; G.parts.push({ id, at }); };

    function step(dt) {
      if (G.phase === "ready" || G.phase === "end") return;
      G.t += dt; const t = G.t, out = t - DELAY, src = srcAt(out), m = moment(t), mo = moment(out);
      if (G.phase === "count" && t >= 5) { begin("one", 5); G.live = true; tell("live"); }
      if (G.phase === "one" && m.over) { G.phase = "break"; tell("break"); }
      if (G.phase === "break" && G.tape != null && t >= G.tapeEnd) { G.tape = null; G.cuts.push({ t, src: G.cam }); begin("two"); G.live = true; tell("live"); }
      if (G.phase === "two" && moment(t).over) { G.phase = "dark"; G.board.main = false; G.board.urn = true; G.tripped = t; tell("dark"); }
      if (G.phase === "three" && t >= G.parts.at(-1).at + PARTS.three.length + DELAY) { G.phase = "end"; G.live = false; G.ended = t; tell("end"); return; }

      /* The transmission: the signal slides away, and the lever brings the wave back over it. */
      const W = G.wave, part = partAt(t);
      if (part) for (const [at, to] of PARTS[part.id].waves) if (m.s >= at && m.s - dt < at) { W.to = Math.abs(to - W.lever) < .3 ? -to : to; W.ok = -1; tell("wave"); }
      W.sig += clamp(W.to - W.sig, -dt * .9, dt * .9);
      const near = Math.abs(W.sig - W.lever) < .13;
      if (W.ok < 0) { W.bad += dt; if (near && W.sig === W.to) { W.settle = (W.settle || 0) + dt; if (W.settle > .35) { W.ok = 0; W.settle = 0; W.sig = W.to = W.lever; W.mended++; tell("mended"); } } else W.settle = 0; } else { W.ok += dt; if (!near) { W.ok = -1; } }

      /* Words: the red part of the wave crosses the line when it goes out. */
      const pressed = G.hush || t < G.hushUntil; if (pressed) { const h = G.hushes.at(-1); if (h && h.to >= out - dt * 2) h.to = out; else G.hushes.push({ from: out, to: out }); }
      const vo = voice(out);
      if (vo.bad) { const k = mo.part + mo.beat.at; watch.word ||= { k, all: 0, shut: 0, what: mo.beat.slip }; watch.word.all += dt; if (pressed || !powered("sound") || typeof src.src !== "number") watch.word.shut += dt; } else if (watch.word) { const w = watch.word; watch.word = null; if (w.shut / w.all < .5) leak(`the words “${w.what}”`); else { G.saved++; G.viewers += .6; tell("saved"); } }
      /* Pictures: a second of the secret on the air is too long. */
      const seen = typeof src.src === "number" && powered("pictures") && secret(src.src, out);
      if (seen) { watch.see = watch.seen === seen.what + seen.from ? 0 : (watch.see || 0) + dt; if (watch.see > 1.2) { watch.seen = seen.what + seen.from; watch.see = 0; leak(`${seen.what}, on camera ${src.src}`); } } else watch.see = 0;

      /* The meter: scenery with a small effect. */
      let d = 0;
      if (G.phase !== "count" && mo.part) {
        const l = typeof src.src === "number" ? light(src.src, out) : "tape"; G.out += dt; if (l === "green") G.good += dt;
        d = { green: .42, amber: .06, "amber-": -.16, red: -.7, tape: .02 }[l]; if (G.phase === "dark" || !powered("pictures")) d = -.12; if (G.phase === "break" && G.tape == null) d = -.2;
        if (W.ok < 0 && W.bad > 1) d -= .5; if (!powered("sound")) d -= .3;
        G.viewers = clamp(G.viewers + d * dt * (d > 0 ? 1.5 - G.viewers / BARS : 1), 3, BARS);
      }
      G.trend = d > .1 ? 1 : d < -.1 ? -1 : 0;
      if (G.fx && t > G.fx.t + 2.4) G.fx = null;
      if (W.ok >= 0) W.bad = 0;
    }
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    const onAir = () => ["one", "two", "three", "break"].includes(G.phase);
    const go = () => { if (G.phase === "ready") { G.phase = "count"; G.cuts = [{ t: -99, src: "slate" }, { t: 5, src: G.cam }]; } };
    const cut = (n) => {
      if (!powered("pictures") || G.phase === "end") return false;
      G.cam = n; if (G.tape != null) return true; if (G.phase === "ready") { G.cuts[0].src = n; return true; }
      if (G.phase === "count") { G.cuts[1].src = n; return true; }
      if (srcAt(G.t).src !== n) G.cuts.push({ t: G.t, src: n }); return true;
    };
    const cueNow = (t = G.t) => { const m = moment(t); return m.beat?.cue && m.b >= m.beat.c && m.b < m.beat.c + 3 && !(G.cued === m.part + m.beat.at) ? m.beat.cue : null; };
    const fx = (kind) => { if (!powered("sound") || !(onAir() || G.phase === "ready")) return false; const m = moment(G.t); if (cueNow() === kind) { G.laughs++; G.viewers = Math.min(BARS, G.viewers + 1.6); G.cued = m.part + m.beat.at; } G.fx = { kind, t: G.t }; return true; };
    const hush = (on) => { if (on && !G.hush) G.hushUntil = G.t + 1.1; G.hush = on; };
    const lever = (v) => { G.wave.lever = clamp(v, -1, 1); };
    const canPlay = (i) => G.phase === "break" && G.tape == null && powered("tapes") && G.slots[i] != null;
    const play = (i) => { if (!canPlay(i)) return false; G.tape = G.slots[i]; G.shown = G.tape; G.tapeEnd = G.t + COUNT; G.cuts.push({ t: G.t, src: "tape", tape: G.tape }); G.live = false; return true; };
    const load = (tape) => { const i = G.slots.indexOf(null); if (i < 0 || G.slots.includes(tape) || !powered("tapes")) return false; G.slots[i] = tape; return true; };
    const eject = (i) => { if (G.slots[i] == null || !powered("tapes") || (G.tape != null && G.tape === G.slots[i])) return false; G.slots[i] = null; return true; };
    const flip = (id) => {
      const b = G.board;
      if (id !== "main") { b[id] = !b[id]; return true; }
      if (b.main) return false; // nobody pulls the big handle down in the middle of a programme
      if (b.urn) { G.bounce = (G.bounce || 0) + 1; return false; }
      b.main = true; if (G.phase === "dark") begin("three", G.t + .4); return true;
    };

    /** One sentence: what to do now. */
    const hint = () => {
      const b = G.board, m = moment(G.t), n = (k) => `Camera ${k}`;
      if (G.phase === "ready") return "Tonight everybody has a surprise for Maud, and Maud is watching. Keep it off the air.";
      if (G.phase === "count") return `On the air in ${Math.max(1, Math.ceil(5 - G.t))}. A green light marks the picture to show: keys 1 to 4, or the numbers.`;
      if (G.phase === "end") return "Off the air.";
      if (!b.main) return b.urn ? (G.bounce ? "It fell down again. Too much at once: first switch off the TEA URN." : "The power is out. On the power board: switch off the TEA URN, then push the big handle up.") : "Now push the big handle up.";
      if (!b.pictures || !b.sound) return `${b.pictures ? "SOUND" : "PICTURES"} is switched off at the power board.`;
      if (G.phase === "break") return G.tape != null ? "The tape is on. Drink your tea." : !b.tapes ? "TAPES is switched off at the power board." : G.slots.some((s) => s != null) ? "The studio needs a pause. Play a tape: A, B or C." : "The players are empty. Look at the tapes and load one.";
      const s = srcAt(G.t).src, bad = secret(s, G.t, 1.2); if (bad) return `${bad.why}. Leave camera ${s}, now.`;
      for (let k = -.1; k < DELAY + .3; k += .2) if (voice(G.t - k).bad && G.t - k > G.t - DELAY - .2) return "That was the secret. Hold HUSH (Space) while the red part crosses the line.";
      if (G.wave.ok < 0) return G.wave.sig > G.wave.lever ? "Bad signal. Lever up (↑) until the orange wave lies on the white one." : "Bad signal. Lever down (↓) until the orange wave lies on the white one.";
      if (m.over || !m.beat) return "";
      const l = light(s), g = [1, 2, 3, 4].filter((k) => light(k) === "green"), hid = [1, 2, 3, 4].map((k) => secret(k, G.t, 1.2)).find(Boolean);
      if (l !== "green" && g.length) return heldFor(G.t).s > HOLD ? `Long enough on camera ${s}. Green light: camera ${g.join(" or ")}.` : `Green light: camera ${g.join(" or ")}.`;
      const q = cueNow(); if (q) return { laugh: "A laugh would fit here: W.", clap: "They deserve applause: Q.", ooh: "Say “ooh” for them: E.", horn: "The foghorn, for Maud: R." }[q];
      return hid ? `${n(s)} is good. ${hid.why}: not camera ${hid.cams[0]}.` : `${n(s)} is good.`;
    };
    const said = () => { const m = moment(G.t), b = m.beat; if (!b || !G.parts.length || m.over || (G.phase === "dark")) return null; return b.note ? { who: "", text: b.note } : { who: NAMES[b.w], text: words(b), slip: b.slip }; };
    const neighbours = () => 3 + Math.round(G.viewers / BARS * 9);
    const report = () => {
      const n = G.leaks.length, cams = G.cuts.filter((c) => typeof c.src === "number").length, rows = [];
      rows.push(["MAUD", n === 0 ? "Had no idea at all." : n < 3 ? `Had a small idea, from ${G.leaks.slice(0, 2).join(" and ")}.` : `Knew it all along. ${n} times something slipped out.`]);
      rows.push(["YOU", `${cams} pictures, ${G.saved} ${G.saved === 1 ? "word" : "words"} hushed, the signal mended ${G.wave.mended} ${G.wave.mended === 1 ? "time" : "times"}.`]);
      rows.push(["THE PARTY", `${neighbours()} neighbours came straight from their sofas.${G.shown != null ? " " + TAPES[G.shown].note : ""}`]);
      return rows;
    };
    /** The clock at the top: minutes, seconds, pictures left. */
    const clock = () => {
      const f = (s) => { const v = Math.max(0, s), whole = Math.floor(v); return [Math.floor(whole / 60), whole % 60, Math.floor((v - whole) * 30)].map((x) => String(x).padStart(2, "0")).join(":"); };
      if (G.phase === "ready") return { text: f(PARTS.one.length), cyan: false };
      if (G.phase === "count") return { text: f(5 - G.t), cyan: true };
      if (G.phase === "break") return G.tape != null ? { text: f(G.tapeEnd - G.t), cyan: true } : { text: "00:00:00", cyan: false };
      if (G.phase === "dark" || G.phase === "end") return { text: "00:00:00", cyan: false };
      const p = G.parts.at(-1); return { text: f(p.at + PARTS[p.id].length - Math.max(G.t, p.at)), cyan: false };
    };
    const take = () => { const n = news; news = []; return n; };
    return { G, step, go, cut, fx, hush, lever, play, canPlay, load, eject, flip, hint, said, words, moment, voice, secret, light, srcAt, heldFor, cueNow, powered, neighbours, report, clock, take };
  }
  return { start, PARTS, TAPES, REPLY, NAMES, DELAY, COUNT, BARS, HOLD };
})();
if (typeof module !== "undefined") module.exports = SHOW;
