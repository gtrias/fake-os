"use strict";
/* The camera in the hand of the visitor: input, clock, writing in the viewfinder, sound. The rules are in night.js, the picture in finder.js. */
(() => {
  const N = window.NIGHT, F = window.FINDER, $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = $("stage"), picture = $("picture"), canvas = $("view"), ctx = canvas.getContext("2d"), hud = $("hud"), mix = (a, b, k) => a + (b - a) * k;
  let g = N.fresh(), w = 0, h = 0, fine = 1, lift = 0, held = new Set(), dirty = true, loop = true, last = 0, due = 0, said = "", until = 0, heard = 0, slow = 0, quick = 0, clock = 0, stills = {}, loaded = false, failed = false;
  const INTRO = "Wren Tolliver, 74, has written down for forty years who comes to this meadow at night. Tonight her knee says no. You have her stool, her camera and three batteries.";

  /* ---- writing ---- */
  const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  const pad = (n) => String(n).padStart(2, "0"), stamp = (t) => { const c = Math.floor(t * 100 + 1e-6); return [c / 360000, c / 6000 % 60, c / 100 % 60, c % 100].map((n) => pad(Math.floor(n))).join(":"); };
  function say(s, seconds = 4) { said = s; until = clock + seconds; }

  function layout() {
    const r = picture.offsetWidth, q = picture.offsetHeight; if (!r || !q) return; w = r; h = q; const small = w < 640, s = small ? .62 : w / 1728, pull = small ? 34 : 0;
    g.ratio = h / w; g.wide = Math.min(50, 36 / g.ratio); g.frame = small ? [.3, .24] : [.1207, .1604]; N.fence(g, g.to); N.fence(g, g);
    const points = 256000 * fine; canvas.width = Math.round(Math.sqrt(points * w / h)); canvas.height = Math.round(canvas.width * h / w);
    hud.setAttribute("viewBox", `0 0 ${w} ${h}`); const put = (id, x, y, ox, oy) => $(id).setAttribute("transform", `translate(${x} ${y}) scale(${s}) translate(${-ox} ${-oy})`);
    put("hud-left", -pull, small ? -26 : 0, 0, 0); put("hud-zoom", w / 2, small ? 6 : 0, small ? 856 : 864, 0); put("hud-power", w + pull, small ? -26 : 0, 1728, 0); put("hud-mode", -pull, h + (small ? 20 : 0), 0, 1080);
    dirty = true;
  }
  /* the frame: two brackets with an opening above and below; the openings close while a shot is being made */
  function brackets(k) {
    const a = w * g.frame[0] / 2, b = h * g.frame[1] / 2, cx = w / 2 - .0006 * w, cy = h * .5009, open = a * .465 * (1 - k); let d = ""; for (const s of [-1, 1]) d += `M${cx + s * open} ${cy - b}H${cx + s * a}V${cy + b}H${cx + s * open}`; return d;
  }
  function write() {
    const up = g.up; stage.classList.toggle("up", up); stage.classList.toggle("dark", !g.lamp); text($("time"), stamp(g.rec)); text($("spare"), `${g.spare} / ${N.CELLS}`);
    $("charge").setAttribute("width", (87 * g.cell).toFixed(1)); $("charge").setAttribute("x", (1619 - 87 * g.cell).toFixed(1)); $("thumb").setAttribute("x", (784.8 + 145.5 * g.zoom).toFixed(1)); text($("steady"), g.still > .25 || !up ? "STILL" : "MOVES");
    $("brackets").setAttribute("d", brackets(g.hold)); hud.classList.toggle("filming", g.hold > 0); $("heard").style.display = clock < heard ? "" : "none";
    const o = N.offer(g), b = $("do"); text(b, o.label); b.classList.toggle("on", g.lamp); b.dataset.act = o.act;
    $("tab-camera").setAttribute("aria-selected", !up); $("tab-finder").setAttribute("aria-selected", up); text($("put").firstChild, up ? "Camera down " : "Camera up "); text($("hear").firstChild, g.told && g.told === N.left(g)[0] && !N.inside(g, g.told) ? "Turn there " : "Listen "); $("swap").disabled = !g.spare || g.cell > .97 || !up || g.over; $("put").disabled = g.over; $("wide").disabled = $("tele").disabled = $("hear").disabled = !up || g.over;
    text($("goal"), g.night > 1 && !g.over ? N.goal(g) + `. Night ${g.night}` : N.goal(g));
    text($("note"), failed ? "The pictures of the meadow did not arrive. Reload the page to try again." : clock < until ? said : !up ? g.rec ? "The camera rests on your knee. The tape waits." : INTRO : !loaded && !F.ready ? "The camera is starting." : g.over ? "The sky is getting pale. That was the last line of the book." : N.flat(g) && !g.lamp && ["owl", "hedgehog", "otters"].includes(N.left(g)[0]) && !N.look(g).film ? "All three batteries are empty. What needs the lamp has to wait until tomorrow; what is on the tape stays." : N.look(g).say);
    const v = N.look(g), who = up && v.id && (v.film || g.found[v.id]) ? N.LIVES[v.id].name + " in the frame." : ""; const label = up ? `Viewfinder of a camcorder, recording, night view ${g.lamp ? "on" : "off"}. ${who}` : "A camcorder with its small screen open."; if (canvas.getAttribute("aria-label") !== label) canvas.setAttribute("aria-label", label);
  }
  function book() {
    const list = $("lines"); if (!list.children.length) for (const id of N.ORDER) { const li = document.createElement("li"); li.id = "line-" + id; li.innerHTML = '<canvas width="200" height="125" role="img"></canvas><div><b></b><p></p></div>'; list.append(li); }
    for (const id of N.ORDER) { const li = $("line-" + id), l = N.LIVES[id], f = g.found[id]; li.classList.toggle("done", !!f); li.querySelector("b").textContent = f || id === "otters" ? (f && id === "otters" ? "Otters" : l.name) : "?"; li.querySelector("p").textContent = f ? l.after : "“" + l.clue + "”"; const c = li.querySelector("canvas"); c.setAttribute("aria-label", l.name + ", still from the tape"); if (f && stills[id]) c.getContext("2d").drawImage(stills[id], 0, 0, 200, 125); li.querySelector("b").hidden = !f && id !== "otters"; }
  }
  /* the still of a shot: the same light and the same moment, framed for the page of the book */
  const SHOT = { owl: [8, 1], hedgehog: [8.5, 5], deer: [8.5, 1], glow: [15, 0], otters: [27, 5] };
  function still(id) { const c = document.createElement("canvas"), l = N.LIVES[id], [hf, n] = SHOT[id]; c.width = 320; c.height = 200; F.draw(c.getContext("2d"), 320, 200, { az: l.az, el: l.el, hf, vf: hf * .625, lamp: g.lamp, moon: N.moon(g), blur: 0, poses: { [id === "otters" ? "punt" : id]: [n, n, 1] }, glow: g.lamp ? 0 : g.adapt, glows: N.GLOWS }); stills[id] = c; }

  /* ---- the picture, and the small screen it grows out of ---- */
  const QUAD = [[235.5, 112.6], [1042, 109], [1028, 573], [244, 573]];
  function hold3d(q) {   /* the matrix that lays the rectangle w × h on four corners */
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1, a = (dx3 * dy2 - dx2 * dy3) / det, b = (dx1 * dy3 - dx3 * dy1) / det;
    return `matrix3d(${(x1 - x0 + a * x1) / w},${(y1 - y0 + a * y1) / w},0,${a / w},${(x3 - x0 + b * x3) / h},${(y3 - y0 + b * y3) / h},0,${b / h},0,0,1,0,${x0},${y0},0,1)`;
  }
  function place() {
    const body = $("body"); if (lift >= 1) { picture.style.transform = ""; body.style.display = "none"; return; }
    const sw = stage.clientWidth, sh = stage.clientHeight, k = Math.min(sw / 1240, sh / 720), e = lift * lift * (3 - 2 * lift), size = mix(k, w / 795, e), cx = mix(sw / 2 - 20 * k, sw / 2, e), cy = mix(sh / 2 - 6 * k, sh / 2, e), x = cx - 637 * size, y = cy - 342 * size, ox = picture.offsetLeft, oy = picture.offsetTop;
    body.style.display = ""; body.style.transform = `translate(${x}px,${y}px) scale(${size})`; const full = [[0, 0], [w, 0], [w, h], [0, h]]; picture.style.transform = hold3d(QUAD.map(([a, b], i) => [mix(x + a * size - ox, full[i][0], e), mix(y + b * size - oy, full[i][1], e)]));
  }
  const moths = Array.from({ length: 4 }, (_, i) => ({ p: i * 1.7, s: .6 + i * .23 }));
  function paint() {
    const quiet = calm.matches, t = g.rec, W = N.width(g), sway = quiet || !g.up ? 0 : W * .0022, view = { az: g.az + sway * (Math.sin(t * 1.1) + .6 * Math.sin(t * 2.3 + 1)), el: g.el + sway * (Math.sin(t * .9 + 2) + .5 * Math.sin(t * 2.9)), hf: W, vf: N.height(g), lamp: g.lamp, moon: N.moon(g), blur: g.blur, poses: N.poses(g, quiet), glow: g.lamp ? 0 : Math.max(0, g.adapt * 1.3 - .3) * (quiet ? .9 : .86 + .1 * Math.sin(t * 1.7)), glows: N.GLOWS, still: quiet };
    if (g.lamp && !quiet) view.moths = moths.map(({ p, s }) => { const a = t * s + p, x = .5 + .36 * Math.sin(a * 1.3) + .08 * Math.sin(a * 7), y = .42 + .3 * Math.cos(a * 1.7) + .07 * Math.cos(a * 9); return [x, y, .006 * Math.cos(a * 7), .009 * Math.sin(a * 9), .26 + .2 * Math.sin(a * 11), 1.1 + p * .12]; });
    F.draw(ctx, canvas.width, canvas.height, view);
  }
  function render() { place(); paint(); write(); dirty = false; }

  /* ---- time ---- */
  function step(dt) {
    clock += dt; if (g.up && !g.over) { const v = N.width(g) * .6 * dt; let x = 0, y = 0; if (held.has("ArrowLeft")) x--; if (held.has("ArrowRight")) x++; if (held.has("ArrowUp")) y++; if (held.has("ArrowDown")) y--; if (x || y) N.turn(g, x * v, y * v); const z = (held.has("+") ? 1 : 0) - (held.has("-") ? 1 : 0); if (z) N.zoom(g, z * dt * .55); }
    const to = g.up ? 1 : 0; if (lift !== to) lift = calm.matches ? to : Math.max(0, Math.min(1, lift + (to ? dt : -dt) / .6));   /* the trailer: from the hand to the whole picture in 0.6 s */
    for (let rest = dt; rest > 1e-6; rest -= .05) { N.tick(g, Math.min(.05, rest)); if (g.events.length) happen(); }
  }
  function happen() {
    for (const e of g.events.splice(0)) {
      if (e === "knock") { sound("knock", N.LIVES.otters.az); hear("knock, knock", "otters"); } else if (e === "splash") { sound("splash", 20); say("A splash, then another. The punt is empty again.", 4); } else if (e === "flat") { sound("click"); say(g.spare ? "The battery is empty. Put in a new one." : "The last battery is empty.", 5); focusDo(); }
      else if (e === "on" || e === "off") sound("click"); else if (e === "battery") { sound("click"); say("A new battery.", 2); }
      else if (e.startsWith("found:")) { const id = e.slice(6); still(id); book(); sound("found"); say(`On the tape. ${N.LIVES[id].after}`, 6); if (g.over) held.clear(); }
    }
  }
  function hear(what, id) { const d = N.LIVES[id].az - g.az, el = $("heard"), left = d < 0; if (N.inside(g, id, 1.3)) { el.setAttribute("x", w / 2); el.setAttribute("text-anchor", "middle"); el.textContent = what; el.setAttribute("y", h * .7); } else { el.setAttribute("x", left ? 14 : w - 14); el.setAttribute("text-anchor", left ? "start" : "end"); el.textContent = left ? "‹ " + what : what + " ›"; el.setAttribute("y", h * .52); } heard = clock + 2.6; }

  function frame(now) {
    if (!loop) return; requestAnimationFrame(frame); const dt = Math.min(1, (now - last) / 1000 || 0); if (now < due) return; last = now; due = now + (g.up ? 36 : 14);
    if (!g.up && lift === 0 && !dirty && clock >= until && !held.size) return;                /* nothing moves: nothing is drawn */
    if (g.over && lift === 1 && !$("tape").hidden) return;
    step(dt); const t = performance.now(); render(); const took = performance.now() - t;
    if (F.ready && took > 60 && fine > .3) { slow += took > 400 ? 3 : 1; if (slow > 2) { slow = 0; fine = Math.max(.3, fine * .6); quick = 0; layout(); } } else { if (slow > 0) slow -= .1; quick = took < 14 ? quick + 1 : 0; if (quick > 75 && fine < 1) { quick = 0; fine = Math.min(1, fine / .75); layout(); } }
  }

  /* ---- what the visitor does ---- */
  const focusDo = () => { const a = document.activeElement; if (a.disabled || a === document.body) $("do").focus({ preventScroll: true }); };
  function changed() { dirty = true; write(); focusDo(); }
  function raise(up) { if (g.over) return; N.raise(g, up); until = 0; if (calm.matches) lift = g.up ? 1 : 0; sound("click"); changed(); }
  function act() {
    const o = $("do").dataset.act; if (o === "raise") raise(true); else if (o === "lamp") { N.lamp(g); until = 0; happen(); changed(); } else if (o === "battery") swap(); else if (o === "tomorrow") { N.tomorrow(g); say("The next night. Three full batteries, and the book as you left it.", 5); changed(); } else if (o === "tape") tape();
  }
  function swap() { if (N.battery(g)) { happen(); changed(); } }
  function listen() { const r = N.listen(g); if (!r) return; if (!r.turned && N.inside(g, r.id)) until = 0; else say(r.say, r.turned ? 1.2 : 6); if (!r.turned) { hear("listen", r.id); if (r.id === "otters") sound("knock", N.LIVES.otters.az); } changed(); }
  function tape() {
    const reel = $("reel"); reel.textContent = ""; for (const id of N.ORDER.slice().sort((a, b) => g.found[a].night - g.found[b].night || g.found[a].at - g.found[b].at)) { const li = document.createElement("li"), c = document.createElement("canvas"), t = document.createElement("span"); c.width = 320; c.height = 200; c.setAttribute("role", "img"); c.setAttribute("aria-label", "Still from the tape: " + N.LIVES[id].name); if (stills[id]) c.getContext("2d").drawImage(stills[id], 0, 0); t.textContent = stamp(g.found[id].at); li.append(c, t, id === "otters" ? "Otters" : N.LIVES[id].name); reel.append(li); }
    $("tape-text").textContent = "She says nothing at the owl, and “there you are” to the hedgehog. Then the punt knocks, and a small otter jumps off it, and climbs back, and jumps again. Her tea goes cold. “Eleven years,” says Wren. “I thought it was the rope.” Then she asks you to play it once more.";
    $("tape").hidden = false; $("desk").inert = true; $("picture").inert = true; $("tape-title").focus();
  }
  function again() { const old = g; g = N.fresh(); Object.assign(g, { ratio: old.ratio, wide: old.wide, frame: old.frame }); stills = {}; lift = 0; until = 0; held.clear(); $("tape").hidden = true; $("desk").inert = false; $("picture").inert = false; book(); layout(); render(); $("do").focus(); }

  $("do").onclick = act; $("hear").onclick = listen; $("swap").onclick = swap; $("put").onclick = () => raise(!g.up); $("again").onclick = again; $("tab-camera").onclick = () => raise(false); $("tab-finder").onclick = () => raise(true);
  for (const [id, k, d] of [["wide", "-", -.12], ["tele", "+", .12]]) { const b = $(id); b.onpointerdown = () => { held.add(k); }; b.onpointerup = b.onpointerleave = b.onpointercancel = b.onblur = () => held.delete(k); b.onclick = () => { N.zoom(g, d); changed(); }; }
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "F1" || k === "F2") { e.preventDefault(); return raise(k === "F2"); }
    if (e.target.closest?.(".site-bar") || !$("tape").hidden) return;
    if (ARROWS[k]) { if (!g.up) return; e.preventDefault(); if (!held.has(k)) { const [x, y] = ARROWS[k], v = N.width(g); N.turn(g, x * v * .05, y * v * .04); held.add(k); } return; }
    const z = k === "+" || k === "=" || k === "t" ? "+" : k === "-" || k === "_" || k === "w" ? "-" : ""; if (z) { if (!held.has(z)) { N.zoom(g, z === "+" ? .06 : -.06); held.add(z); } return; }
    if (e.repeat) return; if (k === "n" && $("do").dataset.act !== "raise") { if (g.up && !g.over && g.cell > 0) { N.lamp(g); until = 0; happen(); changed(); } } else if (k === "h") listen(); else if (k === "b") swap(); else if (k === "c") raise(!g.up);
  });
  addEventListener("keyup", (e) => { const k = e.key.toLowerCase(); held.delete(e.key); if ("+=t".includes(k)) held.delete("+"); if ("-_w".includes(k)) held.delete("-"); }); addEventListener("blur", () => held.clear());
  /* drag the meadow, press a place to look at it, turn the wheel to zoom, two fingers to zoom */
  const fingers = new Map(); let from = null;
  picture.addEventListener("pointerdown", (e) => { if (!g.up || e.button) { if (!g.up && !e.button) raise(true); return; } fingers.set(e.pointerId, [e.clientX, e.clientY]); picture.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, far: fingers.size > 1, gap: 0 }; });
  picture.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId); if (!f || !from) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size > 1) { const [a, b] = [...fingers.values()], gap = Math.hypot(a[0] - b[0], a[1] - b[1]); if (from.gap) N.zoom(g, Math.log(gap / from.gap) / Math.log(5)); from.gap = gap; return; }
    if (!from.far && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) return; from.far = true; stage.classList.add("turning"); N.turn(g, -dx / w * N.width(g), dy / h * N.height(g));
  });
  const end = (e) => { if (!fingers.delete(e.pointerId)) return; if (e.type === "pointerup" && from && !from.far) { const r = picture.getBoundingClientRect(); N.turn(g, g.az - g.to.az + ((e.clientX - r.x) / r.width - .5) * N.width(g), g.el - g.to.el + (.5 - (e.clientY - r.y) / r.height) * N.height(g)); } if (!fingers.size) { from = null; stage.classList.remove("turning"); } };
  picture.addEventListener("pointerup", end); picture.addEventListener("pointercancel", end);
  picture.addEventListener("wheel", (e) => { if (!g.up) return; e.preventDefault(); N.zoom(g, -Math.sign(e.deltaY) * Math.min(.09, Math.abs(e.deltaY) / 900)); }, { passive: false });

  /* ---- sound: our own, and off until somebody turns it on ---- */
  let audio = null, on = false;
  function noise(seconds) { const b = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function start() {
    audio = new AudioContext(); const out = audio.createGain(); out.gain.value = .5; out.connect(audio.destination); audio.out = out;
    const river = audio.createBufferSource(), low = audio.createBiquadFilter(), v = audio.createGain(); river.buffer = noise(4); river.loop = true; low.type = "lowpass"; low.frequency.value = 420; v.gain.value = .05; river.connect(low).connect(v).connect(out); river.start();
    const cricket = audio.createOscillator(), pulse = audio.createOscillator(), depth = audio.createGain(), c = audio.createGain(); cricket.frequency.value = 4300; pulse.type = "square"; pulse.frequency.value = 2.6; depth.gain.value = .003; c.gain.value = .003; pulse.connect(depth).connect(c.gain); cricket.connect(c).connect(out); cricket.start(); pulse.start();
  }
  function sound(what, az = g.az) {
    if (!on || !audio) return; const t = audio.currentTime, pan = audio.createStereoPanner(); pan.pan.value = Math.max(-1, Math.min(1, (az - g.az) / 40)); pan.connect(audio.out);
    const tone = (f, at, long, v, type = "sine", to = f) => { const o = audio.createOscillator(), a = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(to, t + at + long); a.gain.setValueAtTime(0, t + at); a.gain.linearRampToValueAtTime(v, t + at + .006); a.gain.exponentialRampToValueAtTime(.0005, t + at + long); o.connect(a).connect(pan); o.start(t + at); o.stop(t + at + long); };
    const hiss = (at, long, f, v) => { const s = audio.createBufferSource(), b = audio.createBiquadFilter(), a = audio.createGain(); s.buffer = noise(long); b.type = "bandpass"; b.frequency.value = f; a.gain.setValueAtTime(v, t + at); a.gain.exponentialRampToValueAtTime(.0005, t + at + long); s.connect(b).connect(a).connect(pan); s.start(t + at); };
    if (what === "knock") for (const at of [0, .34]) { tone(170, at, .16, .5, "sine", 92); hiss(at, .05, 900, .35); } else if (what === "splash") { hiss(0, .5, 1300, .4); hiss(.35, .6, 900, .25); } else if (what === "click") hiss(0, .03, 2600, .3); else if (what === "found") { tone(660, 0, .5, .12); tone(990, .16, .7, .1); }
  }
  $("sound").onclick = () => { on = !on; $("sound").setAttribute("aria-pressed", on); if (on && !audio) start(); if (audio) on ? audio.resume() : audio.suspend(); };

  /* ---- begin ---- */
  new ResizeObserver(() => { layout(); if (!loop || !g.up) render(); }).observe(stage); calm.addEventListener("change", () => { dirty = true; });
  layout(); book(); write(); place(); $("do").focus({ preventScroll: true });
  F.load("layers/").then(() => { loaded = true; dirty = true; }, () => { failed = true; dirty = true; });
  requestAnimationFrame((t) => { last = t; frame(t); });
  /* for tests and captures; not part of the camera */
  window.HUSHWING = { get g() { return g; }, get lift() { return lift; }, get loaded() { return loaded; }, get fine() { return fine; }, get failed() { return failed; }, hold() { loop = false; }, go() { if (!loop) { loop = true; requestAnimationFrame((t) => { last = t; frame(t); }); } }, step(s) { for (let r = s; r > 1e-6; r -= .1) step(Math.min(.1, r)); render(); }, run(f) { f(g); N.fence(g, g.to); Object.assign(g, { az: g.to.az, el: g.to.el, zoom: g.to.zoom }); render(); }, sharp(k) { fine = k; layout(); render(); }, render, act, listen, tape, stamp };
})();
