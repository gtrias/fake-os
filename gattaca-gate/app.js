"use strict";
/* STRANDLINE: the camera, the moving parts, the controls, the sound. The rules are in rules.js, the pictures in scenes.js, the card in card.js. */
(() => {
  const R = RULES, el = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)"), clamp = (v) => Math.min(1, Math.max(0, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
  const stage = el("stage"), world = el("world"), PAN = [.6, 2.4], TAKE = .8, RUN = 14; // RUN: the rows of letters go for 14 s, then they rest
  let g = R.fresh(), at = null, canvas = null, layers = {}, ready = false, held = false, raf = 0, last = 0, run = 0, drawn = 0, shown = "", box = [0, 0], narrow = false, audio = null;

  /* ---- pictures ---- */
  function mount() {
    const s = SCENES[g.at], c = s.card; at = g.at; layers = {}; shown = "";
    world.style.width = s.w + "px"; world.style.height = s.h + "px"; world.dataset.at = at;
    world.innerHTML = s.layers.map(({ id, box: [x, y, w, h], art }) => `<svg id="${id}" class="layer" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" viewBox="0 0 ${w} ${h}" aria-hidden="true">${art}</svg>`).join("") + (c ? `<canvas id="${c.id}" role="img"></canvas>` : "");
    for (const l of s.layers) layers[l.id] = el(l.id); canvas = c ? el(c.id) : null; shape(); if (at === "assay") world.insertBefore(canvas, layers["assay-button"]);
    for (const [act, x, y, w, h] of s.hits) { const d = document.createElement("div"); d.className = "hit"; d.dataset.act = act; d.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; world.append(d); }
  }
  /* the big screen is wide, as in the film; in a narrow window its card has the proportions of the others, to be read */
  function shape() {
    const c = SCENES[at].card; if (!c) return; narrow = at === "registry" && box[0] < box[1] * 1.25; const [x, y, w, h] = narrow ? [150, -10, 940, 705] : c.box, [pw, ph] = narrow ? [900, 675] : c.size;
    if (canvas.width !== pw || canvas.height !== ph) Object.assign(canvas, { width: pw, height: ph }); canvas.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${c.radius || 0}px`; shown = "";
  }
  const see = (id, v) => { const s = layers[id].style; s.opacity = v; s.visibility = v > .004 ? "visible" : "hidden"; }, move = (id, x, y, more = "") => { layers[id].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${more}`; };

  function camera() {
    const n = SCENES[at].need, b = g.busy, t = b ? b.t : 0, slim = box[0] < box[1] * 1.25; let r = narrow ? [140, -20, 960, 725] : n.all;
    if (at === "assay") { const v = b && b.what === "analyse" ? ease((t - PAN[0]) / (PAN[1] - PAN[0])) : g.card ? 1 : 0; r = n.deck.map((a, i) => mix(a, (slim ? n.tight : n.screen)[i], v)); }
    if (at === "gate" && b && t >= R.NEEDLE[0] && t < R.NEEDLE[1]) r = n.needle;
    if (at === "desk" && (g.swept || b)) r = n.keys;
    if (at === "wand" && (g.card || t >= TAKE)) r = n.near;
    const s = SCENES[at], k = Math.min(box[0] / r[2], box[1] / r[3]), place = (from, size, all, view) => { const v = view / k, p = from + size / 2 - v / 2; return all <= v ? (all - v) / 2 : Math.min(all - v, Math.max(0, p)); };
    world.style.transform = `scale(${k.toFixed(5)}) translate(${-place(r[0], r[2], s.w, box[0]).toFixed(2)}px,${-place(r[1], r[3], s.h, box[1]).toFixed(2)}px)`;
  }

  const PARTS = {
    gate(t, b) {
      const [n0, n1] = R.NEEDLE, down = b ? ease(t / .9) * (1 - ease((t - 3.45) / .45)) : 0; move("gate-hand", mix(60, 0, down), mix(-900, 0, down)); see("gate-hand", down > 0 ? 1 : 0); see("gate-lamp", 1 - down); el("film").style.opacity = g.sample === "lent" ? .5 : 0;
      see("gate-needle", b && t >= n0 && t < n1 ? 1 : 0); const up = Math.sin(clamp((t - n0 - .15) / .8) * Math.PI) * 88; for (const p of world.querySelectorAll(".blade")) p.setAttribute("transform", `translate(0 ${(20 - up).toFixed(1)})`);
      see("gate-red", g.light === "red" ? 1 : 0); see("gate-green", g.light === "green" ? 1 : 0);
    },
    assay(t, b) {
      const drip = b && b.what === "drip" ? t : -1, press = b && b.what === "analyse" ? t : -1; el("cup-name").textContent = g.sample === "own" ? "W. ADAIR" : "T. LUNDE";
      let x = 55, y = -700; if (drip >= 0) { const over = ease((drip - 1.35) / .75), out = ease((drip - 3.5) / .5); x = mix(55, 753, over); y = mix(-700, 170, ease(drip / .7)); y = mix(y, -190, ease((drip - 1.05) / .45)); y = mix(y, -14, ease((drip - 1.9) / .3)); y = mix(y, -700, out); }
      move("assay-dropper", x, y); see("assay-dropper", drip >= 0 ? 1 : 0); el("dose").style.opacity = drip < .75 || drip > 3.45 ? 0 : .9 * (1 - .75 * clamp((drip - 2.2) / 1.2));
      const fall = drip > 2.2 && drip < 3.45 ? ((drip - 2.2) % .42) / .42 : -1; see("assay-drop", fall >= 0 ? 1 : 0); if (fall >= 0) move("assay-drop", 0, 190 * fall * fall);
      const full = g.ready || g.card || press >= 0 ? 1 - .9 * clamp((press - .3) / 1) * (press >= 0) - (g.card ? .9 : 0) : clamp((drip - 2.4) / 1); el("level").setAttribute("y", mix(400, 246, clamp(full)));
      move("assay-button", 0, press >= 0 && press < .45 ? 6 : 0); el("led").setAttribute("fill", press >= .15 ? "#7dff9a" : g.ready ? "#3fb868" : "#1c5a34");
    },
    desk(t, b) {
      const sweep = b && b.what === "sweep" ? clamp(t / b.all) : -1, leave = b && b.what === "leave" ? ease(t / b.all) : g.ready ? 1 : 0, lent = g.sample === "lent";
      see("desk-brush", sweep >= 0 ? Math.min(1, Math.min(sweep, 1 - sweep) * 9) : 0); if (sweep >= 0) move("desk-brush", mix(-80, 900, ease(sweep)), 40 + 46 * Math.sin(sweep * 24));
      const gone = sweep >= 0 ? ease((sweep - .1) / .8) : g.swept ? 1 : 0, back = g.swept && !lent ? leave : 0; layers["hair-own"].style.clipPath = back ? "inset(0 8% 45% 66%)" : `inset(0 0 0 ${(gone * 100).toFixed(1)}%)`; see("hair-own", back || (gone < 1 ? 1 : 0)); move("hair-own", 0, back ? mix(-120, 0, back) : 0);
      see("hair-lent", lent ? leave : 0); move("hair-lent", 0, mix(-140, 0, leave));
    },
    wand(t, b) { see("wand-light", b || g.card ? 1 : .22); see("wand-hair", b ? 1 - .75 * clamp(t / TAKE) : .0 + (g.card ? 0 : 1)); move("wand-hair", 0, b ? 60 * clamp(t / TAKE) : 0); },
    registry() {}
  };
  /* what the screen shows now; it is only drawn when that changes */
  function screen() {
    if (!canvas || !ready) return; const s = SCENES[at].card, b = g.busy, t = b ? b.t : 0, x = canvas.getContext("2d"), wide = at === "registry" && !narrow; let n = -1, mode = "off", who = null;
    if (b && ["analyse", "read"].includes(b.what)) { n = Math.floor((t - (at === "assay" ? PAN[1] : TAKE)) * R.FPS + 1e-6); who = at === "assay" ? R.who(g.sample) : R.who(g.hair); if (n >= 0) mode = "arrival"; }
    if (b && ["search", "ask"].includes(b.what)) { n = Math.floor((t - (b.what === "ask" ? .5 : 0)) * R.FPS + 1e-6); who = "wren"; if (n >= 0) mode = "search"; }
    if (g.card) { mode = "card"; who = g.card; n = Math.floor(run * R.FPS + 1e-6); }
    const key = [mode, who, n, canvas.width].join(); if (key === shown) return; const was = shown.split(",")[0]; shown = key; drawn++;
    canvas.setAttribute("aria-label", mode === "card" ? CARD.say(who) : mode === "off" ? "The screen is empty" : "The registry looks");
    if (mode === "arrival") { CARD.arrival(x, n, who, s.theme, wide); if (n % 3 === 0) tick(); }
    else if (mode === "search") { CARD.search(x, n, who, wide); if (n % 4 === 0) tick(); }
    else if (mode === "card") { CARD.card(x, who, s.theme, wide, n / R.FPS); if (was !== "card" && was) chime(R.PEOPLE[who].ok); }
    else { x.globalAlpha = 1; x.fillStyle = at === "registry" ? "#0720cc" : at === "wand" ? "#0b1a26" : "#0b0c10"; x.fillRect(0, 0, canvas.width, canvas.height); if (at === "registry") { x.fillStyle = "#b4b2ec"; x.fillRect(0, canvas.height * .764, canvas.width, 2.6); x.font = `${canvas.height * .036}px Strand`; x.letterSpacing = "4px"; x.fillText("CORRIN REACH REGISTRY", canvas.width * .065, canvas.height * .92); x.letterSpacing = "0px"; } }
  }

  /* ---- words and buttons ---- */
  const put = (id, s) => { const e = el(id); if (e.textContent !== s) e.textContent = s; };
  const WORK = { press: "Wait for the light", drip: "Pouring", analyse: "Analysing", sweep: "Sweeping", leave: "Careful now", read: "Reading", search: "The registry looks", ask: "The registry looks" };
  const DAY = { gate: "Gate", assay: "Sample", desk: "Desk", wand: "Reader", registry: "Registry" };
  function words() {
    const o = R.offer(g), e = R.other(g), busy = !!g.busy, use = R.uses(g), samples = ["gate", "assay", "desk"].includes(g.at);
    put("goal", R.goal(g)); put("note", g.note); put("do", busy ? WORK[g.busy.what] : o.label); el("do").setAttribute("aria-disabled", busy); put("says", R.says(g)); el("says").dataset.is = g.says ? (R.PEOPLE[g.says].ok ? "yes" : "no") : "";
    el("samples").hidden = !samples; for (const s of ["lent", "own"]) { el(s).setAttribute("aria-pressed", g.sample === s); el(s).setAttribute("aria-disabled", !use); } el("samples").classList.toggle("off", !use);
    el("other").hidden = !e; if (e) put("other", e.label); put("reading", g.card ? CARD.say(g.card) : "");
    el("day").innerHTML = R.STATIONS.map((s) => `<li${g.done.includes(s) && s !== g.at || g.over ? ' class="past"' : ""}${s === g.at && !g.over ? ' aria-current="step"' : ""}>${DAY[s]}</li>`).join("");
    for (const h of world.querySelectorAll(".hit")) h.classList.toggle("on", !busy && h.dataset.act === o.id);
    const a = document.activeElement; if (!a || a === document.body || a.closest("[hidden]")) el("do").focus({ preventScroll: true });
  }
  function paint() { if (g.at !== at) mount(); world.classList.toggle("moving", !!g.busy); PARTS[at](g.busy ? g.busy.t : 0, g.busy); camera(); screen(); }

  /* ---- time: nothing is drawn while nothing moves ---- */
  const wants = () => !!g.busy || (!!g.card && !still.matches && run < RUN);
  function step(s) {
    if (g.busy) { const lit = g.light, end = R.tick(g, s); if (g.light && g.light !== lit) chime(g.light === "green"); if (end) { run = 0; if (g.busy && still.matches) g.busy.t = g.busy.all - .01; words(); } }
    else if (g.card && !still.matches) run = Math.min(RUN, run + s);
    paint();
  }
  function frame(now) { raf = 0; const s = Math.min(.25, (now - last) / 1000); last = now; if (held) return; step(s); go(); }
  function go() { if (raf || held || !ready || !wants()) return; last = performance.now(); raf = requestAnimationFrame(frame); }

  function press(id) {
    const what = R.act(g, id); if (what === "no") return; run = 0; click();
    if (g.busy && still.matches) g.busy.t = what === "press" ? R.LIGHT - .01 : g.busy.all - .01; // no way to look at: only the result
    words(); paint(); go();
  }
  const choose = (s) => { if (R.pick(g, s)) { click(); words(); paint(); } };
  el("do").addEventListener("click", () => press()); el("other").addEventListener("click", () => press("early")); for (const s of ["lent", "own"]) el(s).addEventListener("click", () => choose(s));
  world.addEventListener("click", (e) => { const h = e.target.closest(".hit.on"); if (h) { press(h.dataset.act); el("do").focus({ preventScroll: true }); } });
  addEventListener("keydown", (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; if (e.key === "1") choose("lent"); if (e.key === "2") choose("own"); if (e.key === "Enter" && document.activeElement === document.body) { e.preventDefault(); press(); } });
  new ResizeObserver(() => { box = [stage.clientWidth, stage.clientHeight]; if (!at) return; shape(); paint(); }).observe(stage);

  /* ---- sound: our own, off at first ---- */
  function tone(f, len, vol, type = "sine", to = f) { if (!audio) return; const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + len); }
  const click = () => tone(190, .05, .12, "triangle", 90), tick = () => tone(1250, .018, .03, "square"), chime = (ok) => ok ? (tone(523, .5, .07), tone(784, .8, .05)) : tone(147, .7, .12, "triangle", 110);
  el("sound").addEventListener("click", () => { if (audio) { audio.close(); audio = null; } else { audio = new AudioContext(); click(); } el("sound").setAttribute("aria-pressed", !!audio); });

  box = [stage.clientWidth, stage.clientHeight]; mount(); words(); paint();
  const loaded = CARD.ready.then(() => { ready = true; shown = ""; paint(); go(); });
  /* for the test and the captures */
  window.STRANDLINE = { get g() { return g; }, ready: () => loaded, hold() { held = true; cancelAnimationFrame(raf); raf = 0; }, go() { held = false; go(); }, step(s, by = 1 / 24) { for (; s > 1e-6; s -= by) step(Math.min(s, by)); }, set(more) { g = Object.assign(R.fresh(), more); run = 0; at = null; words(); paint(); words(); }, press, choose, get wants() { return wants(); }, get drawn() { return drawn; }, get run() { return run; }, set run(v) { run = v; paint(); } };
})();
