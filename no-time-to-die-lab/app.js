// TAILORBIRD on the page: fills the screens, draws the discs, and turns keys and pointers into the rules of core.js.
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), SX = Screens, B = Bench;
  const NAMES = ["zoom", "clean", "check", "valves", "thread", "tanks"], TITLE = { zoom: "Zoom", clean: "Cleaning", check: "Check", valves: "Valves", thread: "Thread", tanks: "Tanks" };
  const FRAME = .04;                               // the moving picture of the film changes 25 times a second
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const W = B.start(0), G = W.G;
  const ui = { view: "zoom", hold: false, sound: false, frozen: false, clock: 3.1, q: .5, top: 1, pace: .05, dirty: true, spin: [0, 1, 2].map((i) => -45 * G.valves[i]), last: [...G.valves], tank: { lit: [1, 0, 0, 0], stir: [0, 0, 0, 0] }, drawn: 0 };
  for (const n of NAMES) $(n).innerHTML = SX[n]();
  document.documentElement.style.setProperty("--grain", `url(${Scope.grain()})`);

  const cache = new Map();
  const put = (id, v) => { if (cache.get(id) !== v) { cache.set(id, v); $(id).textContent = v; } };
  const html = (id, v) => { if (cache.get(id) !== v) { cache.set(id, v); $(id).innerHTML = v; } };
  const attr = (id, k, v) => { const c = id + " " + k; if (cache.get(c) !== v) { cache.set(c, v); $(id).setAttribute(k, v); } };
  const flag = (id, cls, on) => $(id).classList.toggle(cls, !!on);
  const still = () => reduced.matches || ui.hold;
  const busy = () => G.washing || !!G.sim || G.writing !== null;

  /* ---- sound: our own, off until asked for ---- */
  const Sound = { ctx: null, beat: 0,
    tone(f, len = .12, vol = .05, type = "sine", to = f) { if (!ui.sound || !this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .02); },
    pass() { if (!ui.sound || ui.hold || ui.view === "tanks") return; const f = ui.view === "clean" ? G.lamp : W.beatAll() / 2, n = Math.floor(ui.clock * f); if (n !== this.beat) { this.beat = n; this.tone(190, .07, .035, "sine", 120); if (ui.view === "check") setTimeout(() => this.tone(340, .06, .025), W.beatOne() === W.beatAll() ? 0 : 160); } } };

  /* ---- the desk: one sentence and the next action ---- */
  const btn = (act, label, cls = "", more = "") => `<button type="button" data-act="${act}" class="${cls}"${more}>${label}</button>`;
  const slider = (id, label, min, max, step) => `<input type="range" id="${id}" aria-label="${label}" min="${min}" max="${max}" step="${step}">`;
  const nextOne = () => { const left = W.left(); return left.find((k) => k > G.p) ?? left[0]; };
  const CONTROLS = {
    focus: () => btn("nearer", "Nearer", "main") + slider("s-focus", "Focus", 0, 100, 1) + btn("farther", "Farther"),
    look: () => `<div class="chips" role="group" aria-label="Blocks">${W.blocks().map((b, i) => btn("show" + i, b, "")).join("")}</div>` + btn("before", "Block before") + btn("after", "Next block") + btn("choose", "It is this one", "main"),
    wash: () => btn("wash", "Wash the picture", "main"),
    lamp: () => btn("slower", "Slower") + slider("s-lamp", "Lamp, flashes a second", 1, 5, .1) + btn("faster", "Faster", "main"),
    pick: () => btn("pick", "Mark what is under the cross", "main"),
    aim: () => btn("one", "The one") + btn("swarm", "The other 312"),
    valve: () => btn("less", "Lower") + slider("s-valve", "Dial, beats a second", .8, 5, .1) + btn("more", "Higher", "main"),
    try: () => btn("try", "Try it", "main"),
    dry: () => btn("route", "Look at the valves", "main"),
    route: () => btn("v0", "First valve") + btn("v1", "Upper valve") + btn("v2", "Lower valve"),
    thread: () => B.PIECES.map((p) => btn(p, `<svg viewBox="-34 -8 68 104" aria-hidden="true">${SX.SHAPE[p](0, 0)}</svg>${p[0].toUpperCase() + p.slice(1)}`)).join(""),
    write: () => btn("write", "Write the new beat", "main"),
    mended: () => btn("home", "Send them home", "main"),
    bank: () => btn("next", `Open ${B.PATIENTS[nextOne()].tank}`, "main"),
    end: () => btn("next", "Begin again", "main"),
  };
  /* Without motion the pictures show a trail instead. */
  const STILL = { look: "In one of these five blocks, one mender swims against the others. Which block?", pick: "Everything in step stands still now. Put the cross on the one that leaves a white trail." };
  const BUSY = { wash: "Washing …", write: "Writing …" };
  let desk = "";
  function renderDesk() {
    const away = ui.view !== W.screen(), key = `${G.p} ${away ? "away" : G.step}`, p = W.patient();
    put("goal", G.step === "end" ? "Tailorbird · nothing left to mend" : `${p.tank} · ${p.name} · ${G.wrote ? "313 tiny menders, all in step" : "one of 313 tiny menders is out of step"}`);
    put("said", away ? `This is the ${TITLE[ui.view].toLowerCase()} screen.` : G.said || "");
    put("now", away ? `The work waits on the ${TITLE[W.screen()].toLowerCase()} screen.` : busy() ? (G.washing ? "The wash runs from left to right." : G.sim ? "The trial runs along the orange line." : "The new beat goes out, line by line.") : still() && STILL[G.step] || W.sentence());
    if (key !== desk) {
      const a = document.activeElement, lost = $("do").contains(a) || a === document.body;
      desk = key; $("do").innerHTML = away ? btn("back", `Back to ${TITLE[W.screen()]}`, "main") : CONTROLS[G.step]();
      if (lost) first().focus({ preventScroll: true });
    }
    for (const [id, v, say] of [["s-focus", G.focus, `${G.focus} of 100, ${W.sharp() > .92 ? "sharp" : W.sharp() > .6 ? "nearly sharp" : "blurred"}`], ["s-lamp", G.lamp, `${G.lamp.toFixed(1)} a second. ${W.slide() === 0 ? "The rings stand still" : W.slide() > 0 ? "Too slow" : "Too fast"}`], ["s-valve", G.valve, `${G.valve.toFixed(1)} a second, wanted ${W.goal().toFixed(1)}`]]) { const e = $(id); if (e) { if (+e.value !== v) e.value = v; if (e.getAttribute("aria-valuetext") !== say) e.setAttribute("aria-valuetext", say); } }
    if (!away && BUSY[G.step]) { const b = $("do").firstElementChild, on = busy(); b.setAttribute("aria-disabled", on); b.textContent = on ? BUSY[G.step] : { wash: "Wash the picture", write: "Write the new beat" }[G.step]; }
    if (!away && G.step === "try") { const b = $("do").firstElementChild; b.setAttribute("aria-disabled", !!G.sim); b.textContent = G.sim ? "Trying …" : "Try it"; }
    if (!away && G.step === "look") W.blocks().forEach((b, i) => { const c = $("do").querySelector(`[data-act="show${i}"]`); c.setAttribute("aria-pressed", i === G.block); c.classList.toggle("no", G.seen.includes(b)); c.textContent = b; });
  }
  const first = () => $("do").querySelector("button.main") ?? $("do").querySelector("button");

  /* ---- what the pieces of each screen show ---- */
  const D = 0.24;
  const RENDER = {
    zoom() {
      const p = W.patient(), y0 = [268, 467, 671], rows = [[297, 333.5, 370, 406.5], [496, 532.5, 569, 605.5], [700]]; let s = "", k = 0;
      p.rows.forEach(([name, list], i) => { s += SX.B(184, y0[i], 14.6, name); list.forEach(([b, on], j) => { const y = rows[i][j], here = on && k === G.block, no = G.seen.includes(b), o = on && !no ? 1 : .34;
        s += SX.box(195.5, y, 40, 17, { "stroke-width": 1.4, opacity: here ? 1 : o, stroke: "#c9eef0", fill: here ? "#c9eef0" : "none" }) + SX.B(215.5, y + 13, 12, b, { "text-anchor": "middle", opacity: here ? 1 : o, fill: here ? "#062024" : "#e4f6f8" });
        if (on) { const e = $("block" + k); e.style.setProperty("--y", y - 4); e.setAttribute("aria-label", `Block ${b}${no ? ", in step" : ""}`); e.setAttribute("aria-pressed", here); k++; } }); });
      html("z-list", s); put("z-bn", W.here()); put("z-tag", p.tag); put("z-fv", String(G.focus).padStart(3, "0"));
      const whole = G.done.includes(G.p) && G.wrote;
      attr("z-touch", "aria-label", whole ? `The mended patient. ${p.mended}` : `The live picture of block ${W.here()}. ${W.sharp() < .92 ? "It is blurred." : W.here() === p.odd ? "One mender swims while the others rest." : "All menders swim and rest together."} Drag sideways or scroll to turn the focus.`);
    },
    clean() {
      const from = Math.floor((reduced.matches ? 0 : ui.clock) / D);
      html("p1-log", SX.log(SX.LOGS.p1, 816.5, 137, 12.35, 11, "#e4f4f4", 22, from)); html("p2-log", SX.log(SX.LOGS.p2, 816.5, 528, 12.35, 11, "#e4f4f4", 22, from + 9));
      flag("clean", "pick", G.step === "pick"); attr("a-cross", "opacity", G.step === "pick" || G.picked ? 1 : 0); attr("a-cross", "transform", `translate(${(378.5 + G.cross.x * 313).toFixed(1)} ${(460 + G.cross.y * 313).toFixed(1)})`);
      attr("a-touch", "aria-disabled", G.step !== "pick"); attr("p1-touch", "aria-label", G.dust ? "Wash the picture" : "The picture is washed"); attr("p2-touch", "aria-label", `Lamp ring, ${G.lamp.toFixed(1)} flashes a second. Right half faster, left half slower.`);
      attr("a-touch", "aria-label", G.step !== "pick" ? "The picture of the block" : `The cleaned picture. Arrows move the cross, Enter marks. ${W.near() < .13 ? "Something moves under the cross." : `Here all stands still. Something moves ${Math.abs(G.cross.x - W.patient().spot.x) < .1 ? "" : W.patient().spot.x < G.cross.x ? "to the left " : "to the right "}${Math.abs(G.cross.y - W.patient().spot.y) < .1 ? "" : W.patient().spot.y < G.cross.y ? "and higher" : "and lower"}.`}`);
    },
    check() {
      put("c-v1", `B ${G.valve.toFixed(1)}`); put("c-v2", `B ${W.goal().toFixed(1)}`); put("c-n", "N." + W.patient().odd.slice(2));
      const from = G.aim === "one" ? W.patient().own : W.patient().swarm, span = Math.abs(W.goal() - from) || 1, off = B.clamp(Math.abs(W.goal() - G.valve) / span, 0, 1.4);
      for (const e of $("c-echo").querySelectorAll(".echo")) e.setAttribute("cx", 188 + e.dataset.d * off); attr("c-bars", "transform", `translate(188 447) rotate(${((G.valve - from) * -90).toFixed(1)})`);
      const s = G.sim ? G.sim.t : null, end = G.aim === "one" ? .8375 : 1; attr("c-pulse", "stroke-dasharray", s === null ? "0 200" : "5 200"); attr("c-pulse", "stroke-dashoffset", s === null ? 0 : (5 - s * end * 100).toFixed(1));
      const lit = s === null ? (G.tried === "good" ? 1 : 0) : s * end; for (const e of $("c-main").querySelectorAll("[data-at]")) e.classList.toggle("on", lit > +e.dataset.at);
      const choose = G.step === "aim", all = G.aim === "swarm"; attr("c-p1", "fill", s !== null && !all && s > .95 ? "#fff" : "var(--orange)"); attr("c-p2", "fill", s !== null && all && s > .95 ? "#fff" : "var(--orange)"); flag("c-l1", "on", choose || !all); flag("c-l2", "on", choose || all);
      const prog = G.step === "write" || G.wrote; attr("c-t1", "fill", prog ? "none" : "var(--tab)"); attr("c-i1", "stroke", prog ? "#dce6f2" : "#2d5c74"); attr("c-x1", "fill", prog ? "#ece4f6" : "#1f4a5e"); attr("c-t2", "fill", prog ? "var(--tab)" : "none"); attr("c-x2", "fill", prog ? "#0c2a38" : "#ece4f6");
      const trace = W.trace(); let t = ""; trace.forEach(([k, v], i) => { const y = 149.5 + i * 17; t += SX.M(1177, y, 13, `${k}=`, { fill: "#a9b23f" }) + SX.M(1177 + (k.length + 1) * 8, y, 13, v, { fill: "#eef2ff" }); });
      html("c-log1", t + SX.log(SX.LOGS.c1, 1177, 263, 11.75, 10.9, "#dfe6f6", 11));
      html("c-log2", G.writing === null ? SX.log(SX.LOGS.c2, 1181, 452, 11.75, 10.9, "#dfe6f6", 23) : SX.log([`WRITE("${all ? "THE OTHER 312" : "THE ONE"}",^${W.goal().toFixed(1)}^)`, ...SX.LOGS.c2.slice(1)], 1181, 452, 11.75, 10.9, "#dfe6f6", Math.min(23, 1 + Math.floor(G.writing * 1.7))));
      attr("c-one", "aria-pressed", !all); attr("c-all", "aria-pressed", all); attr("c-dial-b", "aria-label", `The dial: ${G.valve.toFixed(1)} beats a second, wanted ${W.goal().toFixed(1)}. Drag to turn it.`);
    },
    valves() {
      const at = W.way(), sup = W.other(), o = W.outs(), on = { ab: at.includes("B"), ac: false }, su = { ac: sup.includes("C") }; for (const n of [25, 34, 28, 23]) { on[n] = at.includes(String(n)); su[n] = sup.includes(String(n)); }
      for (const w of ["ab", "ac", "25", "34", "28", "23"]) { const list = [$("w-" + w), $("n-" + w), $("n-" + w + "2"), ...document.querySelectorAll(`#v-main .${/\d/.test(w) ? "out" : "w-"}${w}`)]; for (const e of list) if (e) { e.classList.toggle("on", !!on[w]); e.classList.toggle("sup", !!su[w]); } }
      for (const n of [25, 34, 28, 23]) { put("v-o" + n, "BLOCK " + (o[n] ?? "")); flag("v-o" + n, "want", n === 28); } put("v-in1", "SUGAR"); put("v-in2", "WATER"); put("v-id", W.patient().tank);
      [0, 1, 2].forEach((i) => { if (ui.last[i] !== G.valves[i]) { ui.spin[i] -= 45 * (((G.valves[i] - ui.last[i]) % 4 + 4) % 4); ui.last[i] = G.valves[i]; } const e = $("v-" + i); e.querySelector(".turn").setAttribute("style", `transform: rotate(${ui.spin[i]}deg)`); e.classList.toggle("warm", G.t - G.turned[i] < B.TURN); attr("valve" + i, "aria-label", `${["First", "Upper", "Lower"][i]} valve, ${["lies flat", "rises to the right", "stands up", "falls to the right"][G.valves[i]]}. Turn it.`); });
    },
    thread() {
      const p = W.patient(), torn = p.cause === "piece"; put("t-name", { wing: "BUMBLEBEE WING", seed: "DATE SEED WAX", letter: "LINEN PAPER, 1911", egg: "SWIFT EGG SHELL" }[p.id]); put("t-block-n", `BLOCK ${p.odd.slice(2)}`);
      [0, 1, 2].forEach((i) => { const full = !torn || !!G.gaps[i], e = $(`gap${i}-g`); e.classList.toggle("full", full); e.classList.toggle("now", !full && G.step === "thread" && G.gap === i); attr("gap" + i, "aria-label", `Gap ${i + 1}, ${full ? "whole" : "open"}`); });
    },
    tanks() {
      B.PATIENTS.forEach((q, i) => {
        const done = G.done.includes(i), here = i === G.p && !["bank", "end"].includes(G.step), next = G.step === "bank" && i === nextOne(), dx = [0, 390, 782, 1168][i];
        put("k-n" + i, `${q.name}. ${q.rows[0][0]}, ${q.rows[2][0]}`); put("k-m" + i, `${q.name}. BEAT ${q.swarm.toFixed(1)}`); put("k-c" + i, "313"); put("k-s" + i, done ? "HOME" : here ? "AT WORK" : "READY"); flag("k-" + i, "busy", here || next); attr("k-j" + i, "fill", here || next ? "#9fdedb" : "none"); attr("k-m" + i, "fill", here || next ? "#0c3a3a" : "#dff6f4"); flag("k-" + i, "lit", ui.tank.lit[i]);
        let d = ""; const step = [22, 18, 15, 12][i]; if (!here) for (let y = 250, r = 0; y < 520; y += step * .8, r++) { const h = y < 290 ? 72 : y < 317 ? 72 - (y - 290) : y < 452 ? 45 : y < 470 ? 45 - (y - 452) : 27; for (let x = -Math.floor(h / step) * step + (r % 2 ? step / 2 : 0); x <= h - 2; x += step) if (Math.abs(x) > 3) d += `M${(212 + dx + x).toFixed(1)} ${y.toFixed(1)}h.01`; }
        html("k-dots" + i, `<path d="${d}" stroke="#dff6f4" stroke-width="2" stroke-linecap="round" class="${ui.tank.stir[i] ? "stirring" : ""}"/>`);
        html("k-shelf" + i, here ? [[125, 350, 42], [259, 350, 41], [125, 454, 42], [259, 454, 41]].map(([x, y, w], j) => `<rect x="${x + dx}" y="${y}" width="${w}" height="13" fill="${j > 1 ? "#8ad0cd" : "#2f6f6e"}"/>`).join("") : "");
        const sw = [ui.tank.lit[i], ui.tank.stir[i], here], box = $("k-" + i); sw.forEach((on, j) => { box.querySelector(`.sw${j}`).setAttribute("fill", on ? (here ? "#c98d22" : "#dff6f4") : "none"); const t = box.querySelector(`.swt${j}`); t.textContent = on ? "ON" : "OFF"; t.setAttribute("fill", on ? "#143c3c" : "#dff6f4"); }); [ui.tank.lit[i], ui.tank.stir[i], !ui.tank.stir[i] && !ui.tank.lit[i]].forEach((on, j) => box.querySelector(`.kb${j}`).setAttribute("fill", on ? "#256a69" : "none")); [0, 1, 0].forEach((v, j) => box.querySelector(`.sq${j}`).setAttribute("fill", v ? (here || next ? "#c98d22" : "#dff6f4") : "none"));
        [.78, .42, .15, 1, .97, .13, .06].forEach((v, j) => { const h = 84 * B.clamp(v + (q.swarm - 2.4) * .06 * (j % 2 ? 1 : -1), .05, 1), odd = here && !G.wrote && j === 1; attr(`k-b${i}${j}`, "y", (808 - h).toFixed(1)); attr(`k-b${i}${j}`, "height", h.toFixed(1)); attr(`k-h${i}${j}`, "transform", `translate(0 ${(808 - h - 750 + 3).toFixed(1)})`); attr(`k-f${i}${j}`, "fill", odd ? "#c98d22" : "none"); attr(`k-t${i}${j}`, "fill", odd ? "#2a1a02" : "#dff6f4"); });
        attr("tank" + i, "aria-label", `${q.tank}, ${q.name}: ${done ? "mended, everyone is home" : here ? "at work" : "ready"}`); attr("light" + i, "aria-pressed", !!ui.tank.lit[i]); attr("stir" + i, "aria-pressed", !!ui.tank.stir[i]);
      });
    },
  };

  /* ---- the discs ---- */
  const CANVAS = { zoom: ["c-zoom"], clean: ["c-clean", "d-one", "d-two"], check: ["c-check"], valves: ["c-haze"], thread: [], tanks: [] }, UNITS = { "c-zoom": 1568, "c-clean": 626, "d-one": 286, "d-two": 304, "c-check": 611, "c-haze": 1568 };
  function pen(id) {
    const c = $(id), box = c.clientWidth; if (!box) return null; const w = Math.max(40, Math.round(box * Math.min(devicePixelRatio || 1, 1.5) * (id === "c-haze" ? .35 : ui.q))), h = Math.round(w * c.clientHeight / box);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext("2d"), k = w / UNITS[id]; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); return { g, k, w, h };
  }
  const PICTURE = {
    "c-zoom": ({ g, k }, t, quiet) => { g.scale(k, k); const p = W.patient(); if (G.wrote && G.done.includes(G.p)) Scope.whole(g, { t: quiet ? 9 : t, id: p.id, u: B.clamp((G.t - G.told) / 2.2, 0, 1) }); else Scope.zoom(g, { t: t + G.block * 7, odd: W.here() === p.odd, blur: G.focus - p.focus, beat: p.swarm, still: quiet }); },
    "c-clean": ({ g, w }, t, quiet) => { const p = W.patient(), on = G.step !== "look" && G.step !== "focus"; g.translate(w / 2, w / 2); Scope.swarm(g, w / 2, { t, slip: on ? B.round(W.beatAll() - G.lamp) : 0, slipOne: B.round(W.beatOne() - G.lamp), spot: p.spot, dust: on ? G.dust : 1, washing: G.washing, few: ui.q < .4, still: quiet }); },
    "d-one": ({ g, w }, t, quiet) => { g.translate(w / 2, w / 2); Scope.lights(g, w / 2, { t, n: ui.q < .5 ? 260 : 700, small: .8, even: .8, beat: W.beatAll(), still: quiet }); },
    "d-two": ({ g, w }, t, quiet) => { g.translate(w / 2, w / 2); Scope.rings(g, w / 2, { t, slip: W.slide(), still: quiet }); },
    "c-check": ({ g, w }, t, quiet) => { g.translate(w / 2, w / 2); Scope.lights(g, w / 2, { t, n: ui.q < .5 ? 500 : 1400, beat: W.beatAll(), own: W.beatOne(), one: true, still: quiet, shut: G.writing !== null ? G.writing / B.LINES : G.wrote ? 1 : 0 }); },
    "c-haze": ({ g, w, h }) => Scope.haze(g, w, h),
  };
  let quick = 0, hazed = "";
  function draw() {
    const t0 = performance.now(), quiet = still();
    for (const id of CANVAS[ui.view]) { if (id === "c-haze") { const now = `${$(id).clientWidth}`; if (now === hazed) continue; hazed = now; } if (ui.q < .4 && !quiet && !ui.frozen && id === ["d-one", "d-two", "d-one"][ui.drawn % 3]) continue; const p = pen(id); if (p) PICTURE[id](p, ui.clock, quiet); }
    if (!quiet && ui.view === "check" && ui.q > .4) { const s = $("check").style, r = ui.drawn * 97; s.setProperty("--gx", `${r % 107}px`); s.setProperty("--gy", `${r % 89}px`); }
    ui.drawn++; ui.cost = performance.now() - t0;
    if (ui.cost > 400) lower(.25);
  }
  /* Weak graphics: start small, grow while pictures come in time, never past a scale that was too slow; one very late picture is enough to go down. */
  const lower = (q) => { ui.top = Math.max(.25, ui.q * .85); ui.q = q; ui.pace = .05; quick = -40; };
  function pace(gap) {
    if (gap > .4 && ui.drawn > 3) return lower(.25); ui.pace += (Math.min(gap, .4) - ui.pace) * .15;
    if (ui.pace > .085 && ui.q > .25) lower(Math.max(.25, ui.q * .7)); else if (ui.pace < .062 && ui.cost < 16) { if (++quick > 14 && ui.q < ui.top) { ui.q = Math.min(ui.top, ui.q * 1.25); quick = 0; } else if (quick > 250) { ui.top = Math.min(1, ui.top * 1.3); quick = 0; } } else quick = 0;
  }

  /* ---- one place where the state reaches the page ---- */
  let was = W.screen(), whole = "";
  function show(view) {
    if (view !== ui.view) {
      const a = document.activeElement, lost = $(ui.view).contains(a); ui.view = view; for (const n of NAMES) { $(n).hidden = n !== view; $("tab-" + n).setAttribute("aria-selected", n === view); }
      if (lost) { renderDesk(); first().focus({ preventScroll: true }); } if (matchMedia("(max-width: 700px)").matches) scrollTo(0, 0);
    }
    ui.dirty = true;
  }
  function sync() {
    const s = W.screen(); if (s !== was) { was = s; show(s); } const key = G.p + G.step; if (key !== whole) { whole = key; Sound.tone(520, .16, .05, "triangle", 780); }
    renderDesk(); RENDER[ui.view](); $(ui.view).dataset.step = G.step; ui.dirty = true;
  }
  function tick(dt) {
    const before = G.step, running = busy() || G.settle; ui.clock += ui.hold ? 0 : dt; W.pass(dt); Sound.pass();
    const warm = ui.view === "valves" && G.turned.some((t) => G.t - t < B.TURN + .3), closing = G.step === "mended" && G.t - G.told < 2.6, moves = !still() && CANVAS[ui.view].some((c) => c !== "c-haze");
    if (before !== G.step || running || busy() || warm) sync(); else if (moves && ui.view === "clean") RENDER.clean();
    if (moves || running || closing || ui.dirty) { ui.dirty = false; draw(); }
  }
  let last = 0; const loop = (now) => { requestAnimationFrame(loop); if (ui.frozen) { last = now; return; } const dt = (now - last) / 1000; if (dt < FRAME - .004) return; last = now; if (!still()) pace(dt); tick(Math.min(dt, .25)); };

  /* ---- actions ---- */
  const ACT = {
    nearer: () => W.turnFocus(G.focus + (G.focus < 100 ? 4 : 0)), farther: () => W.turnFocus(G.focus - 4), before: () => W.show(G.block - 1), after: () => W.show(G.block + 1), choose: () => W.choose(),
    wash: () => W.wash(), slower: () => W.setLamp(G.lamp - .1), faster: () => W.setLamp(G.lamp + .1), pick: () => W.pick(), one: () => W.setAim("one"), swarm: () => W.setAim("swarm"),
    less: () => W.setValve(G.valve - .1), more: () => W.setValve(G.valve + .1), try: () => W.try(), route: () => W.lookRoute(), v0: () => W.turnValve(0), v1: () => W.turnValve(1), v2: () => W.turnValve(2),
    ring: () => W.place("ring"), fork: () => W.place("fork"), link: () => W.place("link"), write: () => W.write(), home: () => W.home(), next: () => W.next(), back: () => show(W.screen()),
  };
  [0, 1, 2, 3, 4].forEach((i) => { ACT["show" + i] = () => W.show(i); });
  function act(name) {
    const step = G.step, ok = ACT[name]?.(); if (ok === undefined && name !== "back") { sync(); return; }
    Sound.tone(ok ? 420 : 170, .08, .04, "triangle"); sync(); if (step === "bank" || step === "end") { ui.spin = [0, 1, 2].map((i) => -45 * G.valves[i]); ui.last = [...G.valves]; }
  }
  $("do").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && b.getAttribute("aria-disabled") !== "true") act(b.dataset.act); });
  $("do").addEventListener("input", (e) => { const v = +e.target.value; ({ "s-focus": () => W.turnFocus(v), "s-lamp": () => W.setLamp(v), "s-valve": () => W.setValve(v) })[e.target.id]?.(); sync(); });
  for (const n of NAMES) $("tab-" + n).addEventListener("click", () => { show(n); sync(); });
  const setHold = (on) => { ui.hold = on; $("hold").setAttribute("aria-pressed", on); sync(); };
  $("hold").addEventListener("click", () => setHold(!ui.hold));
  $("sound").addEventListener("click", () => { ui.sound = !ui.sound; $("sound").setAttribute("aria-pressed", ui.sound); if (ui.sound) { Sound.ctx ??= new (window.AudioContext ?? window.webkitAudioContext)(); Sound.ctx.resume?.(); Sound.tone(520, .16, .05, "triangle", 780); } });

  /* ---- the screens themselves can be touched ---- */
  const on = (id, f) => $(id).addEventListener("click", (e) => { f(e); sync(); });
  [0, 1, 2, 3, 4].forEach((i) => on("block" + i, () => W.show(i))); on("z-near", () => act("nearer")); on("z-far", () => act("farther"));
  const side = (e) => { const r = e.currentTarget.getBoundingClientRect(); return e.detail === 0 || e.clientX > r.x + r.width / 2 ? 1 : -1; };
  on("p1-touch", () => act("wash")); on("p2-touch", (e) => act(side(e) > 0 ? "faster" : "slower")); on("c-one", () => act("one")); on("c-all", () => act("swarm")); on("c-sim", () => { if (!W.try()) G.said = G.step === "write" ? "The trial is good already." : "First choose who changes, then turn the dial."; }); on("c-prog", () => { if (!W.write() && G.writing === null && !G.wrote) G.said = "Try it first. Nothing is written without a trial."; });
  [0, 1, 2].forEach((i) => { on("valve" + i, () => act("v" + i)); on("gap" + i, () => W.setGap(i)); });
  [0, 1, 2, 3].forEach((i) => { on("tank" + i, () => { if (W.next(i)) { ui.last = [...G.valves]; ui.spin = G.valves.map((v) => -45 * v); show(W.screen()); } else G.said = G.done.includes(i) ? "They are home already." : "The menders are at work there."; }); on("light" + i, () => { ui.tank.lit[i] ^= 1; }); on("stir" + i, () => { ui.tank.stir[i] ^= 1; }); on("rest" + i, () => { ui.tank.lit[i] = ui.tank.stir[i] = 0; }); });
  const inDisc = (e) => { const r = $("a-touch").getBoundingClientRect(); return { x: (e.clientX - r.x) / r.width * 2 - 1, y: (e.clientY - r.y) / r.height * 2 - 1 }; }, crossTo = (e) => { const p = inDisc(e); W.moveCross(p.x - G.cross.x, p.y - G.cross.y); };
  $("a-touch").addEventListener("pointermove", (e) => { if (G.step === "pick" && e.pointerType === "mouse") { crossTo(e); sync(); } });
  on("a-touch", (e) => { if (G.step !== "pick") return; if (e.detail) crossTo(e); act("pick"); });
  const wheel = (id, f) => $(id).addEventListener("wheel", (e) => { if (e.ctrlKey) return; if (f(e.deltaY < 0 ? 1 : -1) !== false) e.preventDefault(); sync(); }, { passive: false });
  wheel("z-touch", (d) => W.turnFocus(G.focus + d * 3)); wheel("p2-touch", (d) => W.setLamp(G.lamp + d * .1)); wheel("c-dial-b", (d) => (W.setValve(G.valve + d * .1), ["valve", "try", "dry"].includes(G.step)));
  /* Drag: sideways on the picture turns the focus, around the dial turns the dial. */
  const drag = (id, start, move) => { const e = $(id); let from = null; e.addEventListener("pointerdown", (p) => { if (p.button) return; from = start(p); try { e.setPointerCapture(p.pointerId); } catch { /* the pointer is already gone */ } }); e.addEventListener("pointermove", (p) => { if (from) { move(p, from); sync(); } }); for (const n of ["pointerup", "pointercancel"]) e.addEventListener(n, () => { from = null; }); };
  drag("z-touch", (p) => ({ x: p.clientX, f: G.focus, w: $("z-touch").clientWidth }), (p, a) => W.turnFocus(a.f + (p.clientX - a.x) / a.w * 130));
  const turnAt = (p) => { const r = $("c-dial-b").getBoundingClientRect(); return Math.atan2(p.clientY - r.y - r.height / 2, p.clientX - r.x - r.width / 2) * 180 / Math.PI; };
  drag("c-dial-b", (p) => ({ a: turnAt(p), sum: 0, v: G.valve }), (p, s) => { const a = turnAt(p); s.sum += ((a - s.a + 540) % 360) - 180; s.a = a; const v = B.round(s.v + s.sum / 60); if (v !== G.valve) W.setValve(v); });
  $("c-dial-b").addEventListener("click", (e) => { if (e.detail === 0) act("more"); }); $("z-touch").addEventListener("click", (e) => { if (e.detail === 0) act("nearer"); });

  /* ---- keys: arrows turn what the sentence is about, Enter does the main action ---- */
  const ARROW = { focus: (x, y) => W.turnFocus(G.focus + (x || y) * 2), look: (x, y) => W.show(G.block + (x || -y)), lamp: (x, y) => W.setLamp(G.lamp + (x || y) * .1), pick: (x, y, big) => W.moveCross(x * (big ? .15 : .05), -y * (big ? .15 : .05)), valve: (x, y) => W.setValve(G.valve + (x || y) * .1), try: (x, y) => W.setValve(G.valve + (x || y) * .1) };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement, bar = a?.closest?.(".site-bar"), dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (/^[1-6]$/.test(e.key)) { show(NAMES[e.key - 1]); sync(); e.preventDefault(); return; }
    if (e.key === "h" || e.key === "H") { setHold(!ui.hold); return; }
    if (bar) return;
    if (dir && a?.type !== "range" && ui.view === W.screen() && ARROW[G.step]) { ARROW[G.step](...dir, e.shiftKey); sync(); e.preventDefault(); return; }
    if (e.key === "Enter" && !e.repeat && (a === $("stage") || a === document.body || a?.type === "range")) { e.preventDefault(); if (ui.view !== W.screen()) act("back"); else if (a?.type === "range") return; else first().focus(); }
    else if (e.key === "Enter" && e.repeat && G.settle === 0 && ["choose", "try", "write", "home", "next", "wash"].includes(a?.dataset?.act)) e.preventDefault();
  });

  /* The screen is as large as the space over the desk lets it be, always 1568 : 882. */
  const fit = () => { const r = $("glass").getBoundingClientRect(); $("glass").style.setProperty("--fit", `${Math.floor(Math.min(r.width, r.height * 1568 / 882))}px`); hazed = ""; ui.dirty = true; };
  new ResizeObserver(fit).observe($("glass")); fit(); reduced.addEventListener("change", sync);
  sync(); $("stage").focus({ preventScroll: true }); document.fonts.ready.then(() => { ui.dirty = true; }); requestAnimationFrame((t) => { last = t; loop(t); });
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60)), warm = () => { if (Scope.warm()) idle(warm, { timeout: 400 }); }; idle(warm);

  /* For tests and captures, not part of the screens. */
  window.TAILORBIRD = { W, G, ui, act, view: (n) => { show(n); sync(); }, freeze(on = true) { ui.frozen = on; }, skip(s) { for (let i = Math.round(s / FRAME); i > 0; i--) { ui.clock += FRAME; W.pass(FRAME); } sync(); draw(); }, sharp() { ui.q = 1; sync(); draw(); }, until(f, most = 60) { for (let s = 0; s < most; s += FRAME) { if (f(G, W)) { sync(); return true; } ui.clock += FRAME; W.pass(FRAME); } return false; }, sync };
})();
