// CUTAWAY: sounds, all made here from waves and noise. Off until the visitor asks.
"use strict";
const SOUND = (() => {
  let ctx = null, on = false, out, voice, tone, bleep, hiss, bed, last = -1;
  const PITCH = { D: 205, T: 104, M: 176, A: 240 }, SONG = [0, 4, 7, 9, 7, 4, 2, 5, 9, 12, 9, 5, 0, 4, 7, 11, 7, 4, 2, 7];
  function build() {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = .32; out.connect(ctx.destination);
    const loop = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = loop.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; bed = loop;
    const gain = (v, to = out) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    voice = gain(0); const mouth = ctx.createBiquadFilter(); mouth.type = "bandpass"; mouth.frequency.value = 620; mouth.Q.value = 1.6; mouth.connect(voice); tone = ctx.createOscillator(); tone.type = "sawtooth"; tone.connect(mouth); tone.start(); tone.mouth = mouth;
    bleep = gain(0); for (const f of [660, 663]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(bleep); o.start(); }
    hiss = gain(0); const n = ctx.createBufferSource(); n.buffer = loop; n.loop = true; const h = ctx.createBiquadFilter(); h.type = "highpass"; h.frequency.value = 1800; n.connect(h); h.connect(hiss); n.start();
  }
  const set = (p, v, t = .02) => p.setTargetAtTime(v, ctx.currentTime, t);
  const puff = (at, len, freq, power, q = 1) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bed; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(power, at); g.gain.exponentialRampToValueAtTime(.001, at + len); s.connect(f); f.connect(g); g.connect(out); s.start(at, Math.random() * .5, len + .05); };
  const note = (at, freq, len, power, type = "sawtooth", to = freq) => { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); f.frequency.value = 1500; o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.linearRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(power, at + .04); g.gain.setValueAtTime(power, at + len * .7); g.gain.linearRampToValueAtTime(0, at + len); o.connect(f); f.connect(g); g.connect(out); o.start(at); o.stop(at + len + .05); };
  /** Called with every picture: what went out two seconds ago, as the desk hears it. */
  function follow(w, moving) {
    if (!ctx || !on) return; const G = w.G, t = G.t - SHOW.DELAY, live = moving && w.powered("speakers") && w.powered("sound") && typeof w.srcAt(t).src === "number", m = w.moment(t), b = m.beat, v = w.voice(t).v, shut = G.hush || G.t < G.hushUntil;
    const talk = live && b && b.w !== "I" && b.w !== "_"; set(voice.gain, talk && !shut ? v * .5 : 0); if (talk) { set(tone.frequency, PITCH[b.w] * (1 + .16 * Math.sin(t * 4.7) + .08 * Math.sin(t * 11))); set(tone.mouth.frequency, 480 + 620 * Math.abs(Math.sin(t * 7.3))); }
    set(bleep.gain, moving && shut ? .11 : 0, .006); set(hiss.gain, moving && G.wave.ok < 0 && w.powered("speakers") ? .07 : 0);
    if (live && b && b.w === "I") { const n = Math.floor(t * 3.2); if (n !== last) { last = n; const f = 294 * 2 ** (SONG[n % SONG.length] / 12); for (const k of [1, 1.006, .5]) note(ctx.currentTime, f * k, .3, .05); if (n % 3 === 0) note(ctx.currentTime, 147, .22, .06, "triangle"); } }
  }
  const effect = {
    clap: (t) => { for (let i = 0; i < 90; i++) puff(t + Math.random() * 1.9, .05, 900 + Math.random() * 1400, .22); },
    laugh: (t) => { for (let p = 0; p < 5; p++) { const f = 150 + p * 52; for (let i = 0; i < 6; i++) note(t + i * .17 + p * .03, f * (1.2 - i * .04), .11, .05, "sawtooth", f); } },
    ooh: (t) => { for (const f of [220, 262, 330, 392]) note(t, f, 1.2, .05, "triangle", f * .8); },
    horn: (t) => { for (const f of [73, 74, 110]) note(t, f, 2, .16, "sawtooth"); },
    cut: (t) => puff(t, .03, 2400, .4, 3), knock: (t) => { puff(t, .16, 170, 1.4); puff(t, .05, 1500, .5); }, deck: (t) => { puff(t, .08, 700, .7); puff(t + .22, .12, 420, .9); },
  };
  const play = (k) => { if (ctx && on) effect[k]?.(ctx.currentTime + .005); };
  const turn = (v) => { on = v; if (on && !ctx) build(); if (ctx) { if (on) ctx.resume(); else ctx.suspend(); } };
  return { turn, play, follow };
})();
