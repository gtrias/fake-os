"use strict";
/* The voice: letters → sounds with a length, a shape of the mouth and, for the ear, three resonances.
   The lips and the synthetic voice read the same list, so they always agree. The timbre is invented. */
(function (root) {
  /* sound: [seconds, open, wide, round, F1, F2, F3, voiced, noise in Hz or 0] */
  const V = (s, o, w, r, f1, f2, f3) => [s, o, w, r, f1, f2, f3, 1, 0];
  const SOUNDS = {
    a: V(.105, .85, .2, 0, 740, 1500, 2450), e: V(.085, .5, .45, 0, 540, 1780, 2500), i: V(.075, .3, .6, 0, 390, 2050, 2600), o: V(.105, .62, 0, .75, 560, 900, 2400), u: V(.09, .38, 0, .7, 440, 1050, 2300),
    ee: V(.13, .24, .95, 0, 290, 2280, 3000), oo: V(.13, .24, 0, 1, 310, 880, 2250), ai: V(.15, .62, .5, 0, 560, 1900, 2550), ow: V(.15, .75, 0, .55, 660, 1050, 2400), er: V(.13, .4, .1, .3, 490, 1350, 1700),
    m: V(.075, 0, 0, .1, 260, 1050, 2200), n: V(.06, .14, .2, 0, 280, 1650, 2600), l: V(.055, .28, .2, 0, 360, 1150, 2700), r: V(.06, .22, 0, .5, 380, 1150, 1600), w: V(.06, .1, 0, 1, 300, 700, 2200), y: V(.05, .2, .8, 0, 290, 2200, 3000),
    b: [.055, 0, 0, 0, 250, 900, 2200, 1, 0], d: [.045, .15, .25, 0, 280, 1700, 2600, 1, 0], g: [.055, .22, .1, 0, 270, 1900, 2400, 1, 0], v: [.055, .08, .2, 0, 280, 1200, 2200, 1, 3600], z: [.07, .12, .5, 0, 280, 1700, 2600, 1, 5600], th: [.06, .18, .3, 0, 300, 1400, 2600, 1, 4600],
    p: [.065, 0, 0, 0, 0, 0, 0, 0, 900], t: [.055, .15, .3, 0, 0, 0, 0, 0, 4400], k: [.06, .22, .1, 0, 0, 0, 0, 0, 2000], f: [.075, .06, .2, 0, 0, 0, 0, 0, 5200], s: [.085, .12, .6, 0, 0, 0, 0, 0, 6400], sh: [.095, .16, 0, .7, 0, 0, 0, 0, 2900], ch: [.08, .16, 0, .6, 0, 0, 0, 0, 3300], h: [.045, .4, .2, 0, 0, 0, 0, 0, 1500],
  };
  const PAIRS = { ee: "ee", ea: "ee", oo: "oo", ou: "ow", ow: "ow", ai: "ai", ay: "ai", oa: "o", ew: "oo", er: "er", ir: "er", ur: "er", th: "th", sh: "sh", ch: "ch", ck: "k", ph: "f", qu: "k", wh: "w", ll: "l", ss: "s", tt: "t", mm: "m", nn: "n", pp: "p", rr: "r", ff: "f", dd: "d", gg: "g", gh: null, kn: "n", wr: "r", ey: "ee", ie: "ee" };
  const ONE = { c: "k", j: "ch", q: "k", x: "k" };
  const PAUSE = { ".": .34, "!": .34, "?": .36, ",": .18, ":": .22, ";": .22 }, SPACE = .035, PACE = 1.12;

  /** "Hello." → { sounds: [{ at, long, at character, shape }], end }, times in seconds. */
  function read(text) {
    const s = text.toLowerCase(), sounds = []; let at = 0;
    for (let i = 0; i < s.length;) {
      const c = s[i], two = s.slice(i, i + 2);
      if (c in PAUSE || !/[a-z]/.test(c)) { const long = PAUSE[c] ?? (c === "'" ? 0 : /\d/.test(c) ? .16 : SPACE); if (long) sounds.push({ at, long, char: i, id: /\d/.test(c) ? "e" : null }); at += long; i++; continue; }
      let id, n = 1; if (two in PAIRS) { id = PAIRS[two]; n = 2; } else if (c === "e" && i > 2 && !/[a-z]/.test(s[i + 1] ?? " ") && /[aeiou]/.test(s.slice(Math.max(0, s.lastIndexOf(" ", i)), i))) id = null; else if (c === "y" && i && /[a-z]/.test(s[i - 1])) id = "i"; else id = ONE[c] ?? c;
      if (id) { const long = SOUNDS[id][0] * PACE; sounds.push({ at, long, char: i, id }); at += long; } i += n;
    }
    return { sounds, end: at };
  }
  /** Shape of the mouth at a time: [open, wide, round]. Neighbours blend, as in real speech. */
  function shape(track, t) {
    const out = [0, 0, 0]; let sum = 0;
    for (const s of track.sounds) { const mid = s.at + s.long / 2, near = 1 - Math.abs(t - mid) / (s.long * .5 + .055); if (near <= 0) continue; const k = near * near; sum += k; if (s.id) for (let i = 0; i < 3; i++) out[i] += SOUNDS[s.id][i + 1] * k; }
    return sum ? out.map((v) => v / Math.max(sum, .35)) : out;
  }

  /** The voice for the ear. One buzz and one hiss go through three moving filters. */
  function create(ctx) {
    const master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination);
    const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = hiss.getChannelData(0); let n = 7; for (let i = 0; i < d.length; i++) { n = (n * 16807) % 2147483647; d[i] = n / 1073741823.5 - 1; } }
    let live = [];
    function stop() { for (const n of live) { try { n.stop(); } catch { /* it had ended already */ } n.disconnect(); } live = []; }
    function speak(text, track) {
      stop(); const t0 = ctx.currentTime + .03, buzz = ctx.createOscillator(), loud = ctx.createGain(), out = ctx.createGain(); buzz.type = "sawtooth"; out.gain.value = 1; out.connect(master);
      const asks = /\?\s*$/.test(text), n = track.end || 1; buzz.frequency.setValueAtTime(124, t0); for (let t = 0; t < n; t += .22) buzz.frequency.linearRampToValueAtTime(128 - 22 * t / n + 7 * Math.sin(t * 5.3) + (asks && t > n * .75 ? 34 : 0), t0 + t);
      const bands = [[7, 1], [11, .55], [12, .3]].map(([q, g]) => { const f = ctx.createBiquadFilter(), a = ctx.createGain(); f.type = "bandpass"; f.Q.value = q; a.gain.value = g; loud.connect(f); f.connect(a); a.connect(out); return f; });
      buzz.connect(loud); loud.gain.setValueAtTime(0, t0);
      const air = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), puff = ctx.createGain(); air.buffer = hiss; air.loop = true; tone.type = "bandpass"; tone.Q.value = 1.6; puff.gain.setValueAtTime(0, t0); air.connect(tone); tone.connect(puff); puff.connect(out);
      for (const s of track.sounds) {
        const t = t0 + s.at, p = s.id && SOUNDS[s.id]; loud.gain.setTargetAtTime(p?.[7] ? (p[1] > .2 ? 1.5 : .8) : 0, t, .012); puff.gain.setTargetAtTime(p?.[8] ? (p[7] ? .05 : .16) : 0, t, .008);
        if (p?.[7]) bands.forEach((f, i) => f.frequency.setTargetAtTime(p[4 + i], t, .022)); if (p?.[8]) tone.frequency.setTargetAtTime(p[8], t, .006);
      }
      loud.gain.setTargetAtTime(0, t0 + track.end, .02); puff.gain.setTargetAtTime(0, t0 + track.end, .02); buzz.start(t0); air.start(t0); buzz.stop(t0 + track.end + .2); air.stop(t0 + track.end + .2); live = [buzz, air];
    }
    /** Short sounds of the ship: key, jump, landing, console. */
    function blip(from, to, long, level = .12, type = "triangle") { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g); g.connect(master); o.start(t); o.stop(t + long); }
    return { speak, stop, blip };
  }
  root.VOICE = { read, shape, create, SOUNDS };
})(typeof window === "undefined" ? globalThis : window);
