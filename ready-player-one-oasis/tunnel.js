"use strict";
/* DRIFTVISOR, the start: a red tunnel of lines, rings and arcs that turns blue, then only streaks of light.
   Measured on TunnelSeq_002 to 010 (1600 x 660). One unit of the tunnel is the distance of an arc from the middle; an arc at depth z is 1000 / z pixels away from it. */
const TUNNEL = (() => {
  const TAU = 2 * Math.PI, { clamp, random, ease } = CORE, mix = (a, b, t) => a + (b - a) * t, LENGTH = 11, SIGN = "LUMENFIELD";
  const col = (a, b, t, o) => `rgba(${a.map((v, i) => mix(v, b[i], t) | 0).join(",")},${o.toFixed(3)})`, part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const RED = [196, 34, 34], TEAL = [34, 160, 180], RUST = [206, 84, 26], ICE = [206, 244, 250], CYAN = [60, 200, 214];
  const HX = 1.62, HY = .432, STEP = 1.35;                                      // half width and height of the opening, distance from arc to arc
  /* the outline of the opening: a flat ceiling and floor with round sides */
  const RIM = (() => { const out = [], n = 13, a = HX - HY; for (let i = 0; i <= n; i++) out.push([mix(-a, a, i / n), HY]); for (let i = 1; i < 12; i++) { const q = Math.PI / 2 - i * Math.PI / 12; out.push([a + Math.cos(q) * HY, Math.sin(q) * HY]); } for (let i = 0; i <= n; i++) out.push([mix(a, -a, i / n), -HY]); for (let i = 1; i < 12; i++) { const q = -Math.PI / 2 - i * Math.PI / 12; out.push([-a + Math.cos(q) * HY, Math.sin(q) * HY]); } return out; })();
  const STREAKS = (() => { const r = random(21), out = []; for (let i = 0; i < 210; i++) { const side = i % 2 ? 0 : Math.PI, a = i % 5 === 4 ? r() * TAU : side + (r() - .5) * 1.5 * (.35 + r()); out.push({ a, w: .0015 + .011 * r() ** 3, at: r(), long: .25 + .6 * r(), tone: r(), bend: (r() - .5) * .16 }); } return out; })();
  const FLOW = (() => { const r = random(5), out = []; for (let i = 0; i < 26; i++) out.push({ a: i / 26 * TAU + (r() - .5) * .2, w: .06 + .17 * r(), tone: r(), bend: (r() - .5) * .5, k: .3 + .7 * r() }); return out; })();

  /* t from 0 to 1. w, h: half sizes of the picture; the middle is 0, 0 */
  function draw(c, w, h, t, calm) {
    const unit = Math.max(w / 800, h / 400), k = 1000 * unit, on = part(t, .06, .16), blue = ease(part(t, .42, .56)), fast = ease(part(t, .6, .74)), flow = ease(part(t, .78, .92)), gone = ease(part(t, .955, 1));
    const run = calm ? 0 : t < .16 ? 0 : (t - .16) * 9 + 26 * Math.max(0, t - .55) ** 2 * 4, slide = run % STEP;
    c.fillStyle = "#080507"; c.fillRect(-w, -h, 2 * w, 2 * h);
    /* 1. the lens before anything is on it: red light, specks, one ring */
    if (on < 1) {
      const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, "#c4060e"); g.addColorStop(.5, "#d80a12"); g.addColorStop(1, "#8e040a"); c.globalAlpha = 1 - on; c.fillStyle = g; c.fillRect(-w, -h, 2 * w, 2 * h); const r = random(4);
      for (let i = 0; i < 120; i++) { c.fillStyle = i % 9 ? "rgba(90,0,6,.35)" : "rgba(255,120,140,.5)"; c.fillRect((r() - .5) * 2 * w, (r() - .3) * h * .8, 2 + 14 * r() ** 3, 1.5); } for (const [x, y, q] of [[-.68, -.62, 60], [-.55, .5, 34], [-.12, .5, 44], [.62, 0, 74]]) { c.fillStyle = "rgba(255,196,236,.85)"; c.fillRect(x * w - q / 2, y * h, q * unit, 4 * unit); c.fillStyle = "rgba(255,120,190,.4)"; c.fillRect(x * w - q / 3, y * h + 7 * unit, q * unit, 3 * unit); }
      c.beginPath(); c.arc(w * .66, h * .02, h * .42, 0, TAU); c.lineWidth = 9 * unit; c.strokeStyle = "rgba(255,40,50,.4)"; c.stroke(); c.globalAlpha = 1; if (!on) return;
    }
    c.save(); c.globalAlpha = on; c.globalCompositeOperation = "source-over"; const line = (o) => col(RED, TEAL, blue, o), edge = (o) => col(RED, RUST, blue, o);
    let g = c.createLinearGradient(0, -h, 0, h); const deep = (o) => col([120, 8, 10], [8, 52, 62], blue, o); g.addColorStop(0, deep(mix(.34, .75, blue))); g.addColorStop(.4, deep(.08)); g.addColorStop(.6, deep(.08)); g.addColorStop(1, deep(mix(.4, .7, blue))); c.fillStyle = g; c.fillRect(-w, -h, 2 * w, 2 * h);
    if (blue < 1) for (const s of [-1, 1]) { g = c.createLinearGradient(0, 0, 0, h * s); g.addColorStop(.12, "rgba(170,6,10,0)"); g.addColorStop(1, `rgba(196,8,12,${.85 * (1 - blue)})`); c.fillStyle = g; for (const [q, o] of [[.25, .22], [.2, .3], [.15, .42], [.1, .42]]) { c.globalAlpha = on * o; c.beginPath(); c.moveTo(-14 * unit, 0); c.lineTo(14 * unit, 0); c.lineTo(q / HY * h, h * s); c.lineTo(-q / HY * h, h * s); c.fill(); } c.globalAlpha = on; }
    if (blue < 1) for (const s of [-1, 1]) for (const [x, y, q, o] of [[.62, -.85, .55, .34], [.55, .8, .5, .3]]) { g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(30,90,116,${o * (1 - blue)})`); g.addColorStop(1, "rgba(20,60,80,0)"); c.save(); c.translate(x * w * s, y * h); c.scale(w * q, h * .5); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
    if (blue > 0) for (const s of [-1, 1]) for (const [x, y, q, r] of [[.72, -.5, .3, .8], [.8, .62, .42, .7]]) { g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(150,52,12,${.42 * blue})`); g.addColorStop(1, "rgba(120,40,10,0)"); c.save(); c.translate(x * w * s, y * h); c.scale(w * q, h * r); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
    if (fast < 1) {
      c.globalAlpha = on * (1 - fast);
      /* lines that run to the middle */
      const far = 13, near = .5; for (const half of [0, 1]) { c.beginPath(); RIM.forEach(([x, y], i) => { const flat = Math.abs(y) > HY * .97; if (+flat !== half) return; for (let q = 0; q < (flat ? 3 : 2); q++) { const n = RIM[(i + 1) % RIM.length], u = q / (flat ? 3 : 2), X = mix(x, n[0], u), Y = mix(y, n[1], u); c.moveTo(X * k / far, -Y * k / far); c.lineTo(X * k / near, -Y * k / near); } }); c.lineWidth = unit; c.strokeStyle = half ? line(.42) : edge(.72); c.stroke(); }
      /* lines across, only at the round sides, closer and closer together */
      c.beginPath(); for (let z = .62 + (.09 - run % .09); z < 7; z += z < 2 ? .09 : .18) for (const s of [-1, 1]) { let first = true; for (let i = 0; i <= 12; i++) { const q = -Math.PI / 2 + i * Math.PI / 12, X = s * (HX - HY * 1.6 * +(i === 0 || i === 12) - HY + Math.cos(q) * HY), Y = Math.sin(q) * HY; c[first ? "moveTo" : "lineTo"](X * k / z, Y * k / z); first = false; } } c.lineWidth = .9 * unit; c.strokeStyle = edge(.62); c.stroke();
      /* what comes again at every step: bars above and below, arcs, small angles, short curves */
      for (let i = 9; i >= 0; i--) {
        const z = 2.35 + i * STEP - slide; if (z < .55) continue; const s = k / z, a = clamp(1.5 - z / 11, .12, 1), lw = Math.max(1, 6 * unit * 1.9 / z); c.lineCap = "butt";
        c.strokeStyle = col(ICE, CYAN, blue, .75 * a); c.lineWidth = lw * mix(.9, 1.4, blue); c.beginPath(); c.moveTo(-.776 * s, -.43 * s); c.quadraticCurveTo(0, -.418 * s, .776 * s, -.433 * s); c.moveTo(-.385 * s, .433 * s); c.quadraticCurveTo(0, .421 * s, .385 * s, .43 * s); c.stroke();
        for (const q of [-1, 1]) {
          c.save(); c.scale(q, 1); const arc = (R, a0, a1, width, o, tint = 0) => { c.beginPath(); c.arc(-s, 0, R * s, Math.PI + a0, Math.PI + a1); c.lineWidth = lw * width; c.strokeStyle = tint ? col(CYAN, ICE, .2, o * a) : col(CYAN, ICE, .75, o * a); c.stroke(); };
          arc(.265, -.82, 1.42, .8, .85, 1); arc(.232, -.62, .82, 1.7, .95); arc(.285, -1.02, -.66, 1.6, .9); arc(.262, .9, 1.36, .7, .9); if (blue > .3) arc(.247, -.6, 1.1, 2.6, .25 * blue, 1);
          c.beginPath(); c.moveTo(-1.03 * s, -.165 * s); c.lineTo(-.89 * s, -.22 * s); c.lineTo(-.775 * s, -.212 * s); for (const e of [0, .014]) { c.moveTo(-1.03 * s, (.15 + e) * s); c.lineTo(-.89 * s, (.205 + e) * s); c.lineTo(-.8 * s, (.205 + e) * s); } c.lineWidth = lw * .55; c.strokeStyle = col(CYAN, ICE, .3, .8 * a); c.stroke(); c.beginPath(); c.arc(-1.04 * s, .022 * s, .042 * s, .2, Math.PI - .2); c.lineWidth = lw * 1.2; c.strokeStyle = col(CYAN, ICE, .5, .75 * a); c.stroke(); c.restore();
          c.beginPath(); for (let j = 0; j < 6; j++) { const x = q * (.55 + .02 * j), y = -.41 + j * .02; c.moveTo(x * s, y * s); c.lineTo((x + q * .13) * s, (y - .035) * s); } c.lineWidth = lw * .5; c.strokeStyle = `rgba(80,200,226,${.55 * a})`; c.stroke();
          if (i < 2) { c.fillStyle = `rgba(66,120,210,${.65 * a})`; const r = random(i + 3); if (q < 0) for (let j = 0; j < 8; j++) c.fillRect((-1.09 + .02 * (j % 3)) * s, (-.07 + j * .024) * s, (.2 + .18 * r()) * s, .009 * s); else for (let j = 0; j < 10; j++) c.fillRect((1.25 + j * .03) * s, -.02 * s, .02 * s, .012 * s); }
        }
      }
      /* three red rings: one in the middle, two that fly past */
      if (blue < 1) { const o = (1 - blue) * on, wide = mix(1, .42, ease(part(t, .22, .4))), rings = [[0, 4 * unit, 112 * unit * wide], ...(t < .3 ? [] : [-1, 1]).map((s) => { const z = Math.max(.5, 5 - (t - .3) * 25.7); return [s * .9 * k / z, k * .078 / z, k * .16 / z]; })]; for (const [x, y, r] of rings) for (const [e, a, lw] of [[0, .95, 5], [0, .22, 20], [-.09, .7, 2]]) { c.beginPath(); c.arc(x, y, r * (1 + e), 0, TAU); c.lineWidth = lw * unit * clamp(r / unit / 90, .35, 1.3); c.strokeStyle = `rgba(255,${lw === 2 ? 110 : 22},${lw === 2 ? 100 : 26},${a * o})`; c.stroke(); } const s = 1.05 * k / 2.6; c.beginPath(); c.roundRect(-s * 1.24, -s * .33, s * 2.48, s * .68, s * .33); c.lineWidth = 2 * unit; c.strokeStyle = `rgba(255,130,110,${.55 * o * part(t, .2, .3)})`; c.stroke(); }
    }
    /* 2. only light: streaks from the middle, a blue road below, arcs torn wide */
    if (fast > 0) {
      c.globalAlpha = fast; const R = Math.hypot(w, h) * 1.05, glow = c.createRadialGradient(0, 0, 0, 0, 0, w); glow.addColorStop(0, "rgba(24,70,140,.6)"); glow.addColorStop(.12, col([40, 14, 8], [10, 70, 96], flow, .9)); glow.addColorStop(1, col([26, 8, 4], [6, 46, 78], flow, .95)); c.fillStyle = glow; c.fillRect(-w, -h, 2 * w, 2 * h); c.globalCompositeOperation = "lighter";
      const wedge = (a, half, r0, r1, bend, fill) => { const q = a + bend; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * .9); const m = (r0 + r1) * .45; c.quadraticCurveTo(Math.cos(q - half * .7) * m, Math.sin(q - half * .7) * m, Math.cos(q - half) * r1, Math.sin(q - half) * r1); c.lineTo(Math.cos(q + half) * r1, Math.sin(q + half) * r1); c.quadraticCurveTo(Math.cos(q + half * .7) * m, Math.sin(q + half * .7) * m, Math.cos(a) * r0, Math.sin(a) * r0 * .9); c.fillStyle = fill; c.fill(); };
      const beam = (rgb, a, r0, r1, dim = 0) => { const s = c.createRadialGradient(0, 0, r0, 0, 0, r1); s.addColorStop(0, `rgba(${rgb},0)`); s.addColorStop(.35, `rgba(${rgb},${a})`); s.addColorStop(1, `rgba(${rgb},${dim * a})`); return s; };
      if (flow > 0) for (const f of FLOW) { const tone = beam(f.tone < .5 ? "8,82,184" : f.tone < .85 ? "16,120,132" : "110,204,190", .21 * flow * f.k, 20 * unit, R, .85), a = f.a + (calm ? 0 : Math.sin(t * 9 + f.a * 3) * .05); for (const q of [1.25, .95, .65, .35]) wedge(a, f.w * q, 20 * unit, R, f.bend, tone); }
      if (flow < 1) { const a = (1 - flow) ** 3; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(-530 * unit, -66 * unit); c.quadraticCurveTo(-560 * unit, 60 * unit, -400 * unit, 150 * unit); c.lineTo(-320 * unit, 116 * unit); c.quadraticCurveTo(-450 * unit, 40 * unit, -446 * unit, -66 * unit); c.fillStyle = `rgba(200,84,56,${.42 * a})`; c.fill(); c.beginPath(); c.moveTo(-380 * unit, 160 * unit); c.lineTo(-272 * unit, 178 * unit); c.lineTo(-300 * unit, 290 * unit); c.lineTo(-372 * unit, 340 * unit); c.lineTo(-340 * unit, 226 * unit); c.closePath(); c.fillStyle = `rgba(220,96,70,${.4 * a})`; c.fill(); c.restore(); }
        for (const [y0, y1, x0, x1] of [[-240, -196, 480, 400], [-138, -90, 268, 190]]) { c.beginPath(); c.moveTo(-x0 * unit, y0 * unit); c.lineTo(x0 * unit, y0 * unit); c.lineTo(x1 * unit, y1 * unit); c.lineTo(-x1 * unit, y1 * unit); c.fillStyle = `rgba(30,104,124,${.42 * a})`; c.fill(); } for (const s of [-1, 1]) { c.beginPath(); c.moveTo(12 * s * unit, -260 * unit); c.lineTo(88 * s * unit, -262 * unit); c.lineTo(34 * s * unit, -100 * unit); c.lineTo(8 * s * unit, -112 * unit); c.fillStyle = `rgba(255,176,146,${.6 * a})`; c.fill(); } c.fillStyle = `rgba(255,206,184,${.62 * a})`; c.fillRect(-18 * unit, -h, 34 * unit, h - 60 * unit); }
      for (let i = 6; i >= 0; i--) { const z = 1.15 + i * .62 - (calm ? 0 : run * .19 % .62), s = k / z, y = .345 * s, b = .3 * s; if (y > h * 1.6) continue; const z2 = z + .34, s2 = k / z2; c.beginPath(); c.moveTo(-.165 * s, y); c.quadraticCurveTo(0, y - b * .2, .165 * s, y); c.lineTo(.165 * s2, .345 * s2); c.quadraticCurveTo(0, .345 * s2 - .06 * s2, -.165 * s2, .345 * s2); c.fillStyle = `rgba(52,150,164,${(.62 - i * .06) * (1 - flow * .8)})`; c.fill(); }
      for (const s of STREAKS) { const at = calm ? s.at : (s.at + run * .32) % 1, r1 = R * clamp(at * at * 1.5 + .16, .1, 1.1), r0 = r1 * (1 - s.long) + 30 * unit, tone = s.tone < .3 ? mix(0, 1, flow) > .5 ? "255,150,140" : "255,110,50" : s.tone < .62 ? "120,214,255" : s.tone < .8 ? "240,240,255" : "60,120,255"; wedge(s.a, s.w * mix(1, 1.5, flow), r0, r1, s.bend * flow, beam(tone, .85 * (1 - .6 * flow), r0, r1)); }
      if (flow > 0) { c.globalAlpha = fast * flow; for (const [a, half, bend] of [[.46, .032, .1], [3.62, .05, -.14], [-1.2, .018, .12], [3.0, .012, .08], [3.26, .016, -.05]]) { const tone = beam("216,248,238", .4, 80 * unit, R, .9); for (const q of [1.5, 1.1, .7, .35]) wedge(a, half * q, 80 * unit, R, bend, tone); } }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    }
    /* the light at the end, and the name of the place in it */
    const wide = mix(180, 330, fast) * unit; g = c.createRadialGradient(0, 0, 0, 0, 0, wide); g.addColorStop(0, `rgba(170,214,255,${.7 * on})`); g.addColorStop(.3, `rgba(60,110,200,${.32 * on})`); g.addColorStop(1, "rgba(30,60,140,0)"); c.save(); c.scale(1, .3); c.fillStyle = g; c.fillRect(-wide, -wide, 2 * wide, 2 * wide); c.restore();
    const H = mix(10, 17, fast) * unit * (1 + 2.5 * flow), o = { w: 1.04, lw: .2, gap: .2 }; if (fast > .3) { c.globalAlpha = part(fast, .3, 1); for (const [x, y, q] of [[3, 3, "rgba(10,40,70,.6)"], [-2.5, 0, "rgba(255,150,120,.45)"], [2.5, 0, "rgba(90,200,255,.5)"]]) HUD.text(c, SIGN, x * unit, -H / 2 + y * unit, H, q, { ...o, lw: .27 }); c.globalAlpha = 1; }
    HUD.text(c, SIGN, 0, -H / 2, H, `rgba(240,252,250,${on})`, { ...o, glow: "rgba(170,226,255,.95)", blur: 12 }); c.restore();
    if (gone) { c.fillStyle = `rgba(7,8,20,${gone})`; c.fillRect(-w, -h, 2 * w, 2 * h); }
  }
  /* the pictures that a visitor without motion sees, one after the other */
  const STOPS = [.04, .3, .54, .7, .9];
  return { draw, LENGTH, STOPS, SIGN };
})();
