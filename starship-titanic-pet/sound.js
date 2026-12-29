"use strict";
/* Own synthesis, off until the visitor asks: a murmur for each robot, a clunk, and a waltz for the gramophone. */
const SOUND = (() => {
  let ctx = null, on = false, waltz = 0, next = 0;
  const tone = (type, f, t, len, vol, to = f, cut = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + len);
    if (cut) { const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = cut; f2.Q.value = 2; o.connect(f2); f2.connect(g); } else o.connect(g);
    g.connect(ctx.destination); o.start(t); o.stop(t + len + .02);
  };
  const VOICE = { pomfret: ["sawtooth", 98, 620], tansy: ["triangle", 310, 1100], barnaby: ["square", 66, 380] };
  function say(who, text) {
    if (!on || !VOICE[who]) return; const [type, base, cut] = VOICE[who], t0 = ctx.currentTime + .03; let t = t0;
    for (const w of text.split(/\s+/).slice(0, 26)) { const n = Math.max(1, Math.round(w.length / 3)); for (let i = 0; i < n; i++) { const k = 1 + ((w.charCodeAt(i % w.length) % 9) - 4) * .035; tone(type, base * k, t, .1, .16, base * k * (/[?]/.test(w) ? 1.3 : .92), cut * k); t += .095; } t += /[.,!?]/.test(w) ? .16 : .035; }
  }
  const clunk = () => { if (on) { tone("square", 140, ctx.currentTime, .06, .08, 60); tone("triangle", 900, ctx.currentTime + .05, .03, .05, 500); } };
  const chime = () => { if (on) [523, 659, 784, 1047].forEach((f, i) => tone("sine", f, ctx.currentTime + i * .16, 1.2, .09)); };
  const TUNE = [67, 0, 71, 74, 0, 71, 72, 0, 69, 66, 0, 0, 69, 0, 72, 76, 0, 72, 74, 71, 0, 67, 0, 0], BASS = [43, 47, 50, 38, 43, 45, 38, 43], hz = (n) => 440 * 2 ** ((n - 69) / 12);
  function bars() { // eight bars of three, again and again while the record turns
    for (let i = 0; i < 24; i++) { const t = next + i * .36; if (TUNE[i]) tone("triangle", hz(TUNE[i]), t, .5, .06, hz(TUNE[i]), 1300); if (i % 3 === 0) tone("triangle", hz(BASS[i / 3]), t, .4, .08); else tone("triangle", hz(BASS[Math.floor(i / 3)] + 16), t, .16, .03); }
    next += 24 * .36; waltz = setTimeout(bars, (next - ctx.currentTime - .4) * 1000);
  }
  function record(play) { clearTimeout(waltz); waltz = 0; if (play && on) { next = ctx.currentTime + .1; bars(); } }
  async function toggle(want) {
    on = want; if (!on) { record(false); await ctx?.close(); ctx = null; return; }
    ctx = new AudioContext(); await ctx.resume();
  }
  return { say, clunk, chime, record, toggle, stop: () => { if (on) { record(false); ctx.close(); ctx = new AudioContext(); } }, get on() { return on; } };
})();
