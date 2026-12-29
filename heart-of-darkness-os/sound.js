"use strict";
/* The sounds of the tree house, made here from tones and noise. Nothing plays until the visitor asks for it. */
(function (root) {
  let ctx = null, out = null, noise = null, hum = null, wind = null, level = 0;
  const LEVEL = { off: 0, quiet: .25, loud: .8 };
  function begin() {
    if (ctx) return ctx; const A = root.AudioContext ?? root.webkitAudioContext; if (!A) return null;
    ctx = new A(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return { g: g.gain, f: b.frequency }; };
    wind = loop("bandpass", 420, .8); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = 100; g.gain.value = 0; o.connect(g).connect(out); o.start(); hum = { g: g.gain };
    return ctx;
  }
  function set(name) { level = LEVEL[name] ?? 0; if (level && !begin()) return; if (!ctx) return; if (level) ctx.resume(); out.gain.setTargetAtTime(level, ctx.currentTime, .04); }
  const live = () => level > 0 && ctx?.state === "running";
  function tone(f, len = .08, v = .2, type = "square", to = f, at = 0) { if (!live()) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
  function hiss(f, len = .05, v = .3, q = 1, at = 0) { if (!live()) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len); }
  const play = {
    key: () => { hiss(2600, .03, .35, 2); hiss(700, .05, .25, 3, .012); }, letter: () => tone(1250, .018, .05), line: () => tone(620, .03, .06), yes: () => { tone(660, .07, .12); tone(990, .12, .12, "square", 990, .08); }, no: () => tone(150, .2, .16, "square", 110),
    move: () => tone(880, .03, .07), take: () => tone(420, .22, .12, "square", 1300), put: () => tone(1100, .16, .1, "square", 380), on: () => { tone(60, .4, .3, "triangle", 160); hiss(7000, .35, .12, .6); }, off: () => { tone(900, .5, .12, "sine", 40); hiss(5000, .2, .1); },
    click: () => { hiss(1500, .04, .5, 1.4); tone(120, .06, .25, "sine", 60); }, step: () => { hiss(260, .09, .3, 1.2); hiss(240, .09, .25, 1.2, .42); }, lamp: () => tone(1500, .3, .12, "sine"), slide: () => { hiss(500, .9, .3, .7); tone(70, .8, .16, "sawtooth", 45); }, spark: () => { for (let i = 0; i < 7; i++) hiss(3000 + i * 600, .05, .4, 1, i * .055 + Math.random() * .03); },
    arm: () => tone(210, .3, .06, "sawtooth", 330), goat: () => { for (let i = 0; i < 7; i++) tone(520 - i * 12, .07, .16, "sawtooth", 470 - i * 12, i * .075); }, song: () => [523, 659, 784, 659, 1047].forEach((f, i) => tone(f, .16, .12, "square", f, i * .15)),
  };
  function ambient(h, w) { if (!ctx) return; hum.g.setTargetAtTime(h * .02, ctx.currentTime, .1); wind.g.setTargetAtTime(w * .3, ctx.currentTime, .3); wind.f.setTargetAtTime(300 + w * 500, ctx.currentTime, .4); }
  root.NEST_SOUND = { set, play, ambient, resume: () => { if (level) begin()?.resume(); } };
})(typeof globalThis !== "undefined" ? globalThis : this);
