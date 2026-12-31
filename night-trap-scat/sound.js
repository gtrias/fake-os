"use strict";
/* Small sounds of our own, off until the visitor asks for them: a click, a shutter, two notes when it is time, and Mags. */
(function (root) {
  let ctx = null, out = null, wanted = false; const TUNE = [0, 4, 7, 4, 5, 9, 12, 9, 7, 11, 14, 11, 12, 7, 4, 0]; let beat = -1;
  function note(f, at, len, vol, type = "triangle") { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
  function hiss(at, len, vol, f) { const n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(); q.type = "bandpass"; q.frequency.value = f; g.gain.value = vol; s.buffer = b; s.connect(q).connect(g).connect(out); s.start(ctx.currentTime + at); }
  const PLAY = { room: () => hiss(0, .03, .5, 2400), kept: () => { hiss(0, .05, .8, 3200); hiss(.09, .07, .6, 1800); note(784, .16, .5, .07); note(1175, .26, .7, .06); }, nothing: () => { hiss(0, .05, .8, 3200); hiss(.09, .07, .6, 1800); }, end: () => { hiss(0, .05, .8, 3200); [523, 659, 784, 1047].forEach((f, i) => note(f, .2 + i * .12, .9, .07)); }, now: () => { note(988, 0, .16, .05); note(1319, .1, .22, .05); }, dark: () => note(150, 0, .2, .08, "square"), empty: () => note(150, 0, .12, .05, "square"), filter: () => { hiss(0, .02, .5, 1200); hiss(.05, .02, .5, 1600); }, lamps: () => note(330, 0, .8, .05), lost: () => hiss(0, .7, .25, 900), found: () => [392, 523, 659].forEach((f, i) => note(f, i * .1, .5, .07)), wrong: () => { note(262, 0, .2, .05); note(208, .16, .35, .05); }, ask: () => { note(440, 0, .3, .05); note(554, .2, .5, .05); } };
  root.SOUND = {
    set(v) { wanted = v; if (v && !ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); } if (ctx) v ? ctx.resume() : ctx.suspend(); if (v) PLAY.room(); },
    play(what) { if (wanted) PLAY[what]?.(); },
    /* The accordion, only for who is in the lounge while Mags plays. */
    music(t, here) { const b = Math.floor(t * 4); if (!wanted || !here || b === beat) return; beat = b; const f = 262 * 2 ** (TUNE[b % 16] / 12); note(f, 0, .3, .03, "sawtooth"); if (b % 4 === 0) note(f / 2, 0, .4, .04, "triangle"); },
  };
})(globalThis);
