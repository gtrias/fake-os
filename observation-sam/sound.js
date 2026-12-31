"use strict";
/* Sounds of the tribute, made here: the fans, relays, a voice of tones. Nothing starts until the visitor turns it on. */
const Sound = (() => {
  let c = null, out, fans, air;
  const noise = () => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  function start() {
    c = new AudioContext(); out = c.createGain(); out.gain.value = 0; out.connect(c.destination); fans = c.createGain(); fans.gain.value = .05; fans.connect(out);
    const s = noise(); air = c.createBiquadFilter(); air.type = "lowpass"; air.frequency.value = 320; s.connect(air); air.connect(fans); s.start(); for (const [f, v] of [[58, .5], [87.3, .2], [116.5, .12]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(fans); o.start(); }
  }
  function on(yes) { if (yes && !c) { if (typeof AudioContext === "undefined") return; start(); } if (!c) return; c.resume?.(); out.gain.setTargetAtTime(yes ? .8 : 0, c.currentTime, .08); on.now = yes; }
  const tone = (f, at, l, v = .1, type = "sine", to = f) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + l); o.connect(g); g.connect(out); o.start(t); o.stop(t + l + .02); };
  const hiss = (at, l, f, v = .1, q = 1) => { const s = noise(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + l); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + l + .02); };
  const KINDS = {
    cut() { hiss(0, .09, 2400, .22); tone(1200, 0, .03, .04, "square"); }, link() { tone(660, 0, .09, .07); tone(990, .09, .16, .07); }, no() { tone(170, 0, .16, .09, "square", 150); }, seek() { hiss(0, .5, 700, .04, 6); tone(210, 0, .45, .02, "sawtooth", 260); },
    signal() { hiss(0, 1.1, 1700, .16, .7); for (let i = 0; i < 5; i++) tone([1320, 1320, 880, 1320, 660][i], i * .2, .12, .05, "square"); }, mark() { tone(880, 0, .07, .06); }, pick() { tone(520, 0, .03, .04, "square"); }, hook() { tone(70, 0, .5, .3, "sine", 38); hiss(0, .16, 420, .4); hiss(.12, .3, 1500, .06); }, bump() { tone(90, 0, .2, .2, "sine", 55); hiss(0, .06, 900, .12); }, expired() { for (let i = 0; i < 3; i++) tone(240, i * .22, .16, .09, "square"); },
    say(e) { const n = Math.min(16, Math.ceil(e.text.length / 6)), low = e.who === "CARETAKER"; for (let i = 0; i < n; i++) tone((low ? 190 : 330) * (1 + ((e.text.charCodeAt(i * 5 % e.text.length) % 7) - 3) * .035), i * .085, .07, .03, low ? "triangle" : "sine"); },
  };
  return { on, play(e) { if (c && on.now) KINDS[e.kind]?.(e); } };
})();
