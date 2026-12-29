"use strict";
/* What the four screens share: tabs, the deck with the task and its buttons,
   the clock, the keyboard and the sound. window.FILAT is for tests and captures. */

const FILAT = (() => {
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const screens = {}, order = ["scan", "taxi", "lab", "ship"];
  let now = "scan", last = 0, frame = 0, frozen = false, fresh = true, audio = null, loud = false;

  /* ---- the deck: one task, one text, a few buttons. The first one gets the focus. ---- */
  function deck(task, text, buttons) {
    const at = document.activeElement, inside = fresh || at === document.body || at === $("stage") || $("stage").contains(at);
    const keep = at?.dataset?.key;
    $("task").textContent = task;
    if ($("text").textContent !== text) $("text").textContent = text;
    $("keys").replaceChildren(...buttons.map(([key, label, act, hint], i) => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.key = key; b.append(label);
      if (i === 0 && !/^[0-9↑]$/.test(hint ?? "")) b.className = "main";   // the usual next step; a real choice has none
      if (hint) { const k = document.createElement("kbd"); k.textContent = hint; b.append(k); }
      b.addEventListener("click", act); return b;
    }));
    if (inside) (focusable(keep) ?? screens[now].first?.() ?? $("keys").children[0] ?? $("stage")).focus({ preventScroll: true });
  }
  const focusable = (key) => key && [...$("keys").children].find((b) => b.dataset.key === key);

  /* ---- clock ---- */
  function step(dt) { const more = screens[now].step(dt); screens[now].draw(); return more; }
  function tick(t) {
    frame = 0; if (frozen) return;
    const dt = Math.max(0, Math.min(.1, (t - last) / 1000)); last = t;   // the first frame can be older than its request
    if (step(dt)) wake();
  }
  function wake() { if (!frame && !frozen) { if (!last || performance.now() - last > 200) last = performance.now(); frame = requestAnimationFrame(tick); } }

  /* Canvas with the units of its screen, sharp on this display. */
  function sheet(id, w, h) {
    const el = $(id), c = el.getContext("2d");
    return () => {
      const wide = Math.max(1, Math.min(2 * w, Math.round((el.clientWidth || w) * (window.devicePixelRatio || 1))));
      if (el.width !== wide) { el.width = wide; el.height = Math.round(wide * h / w); }
      c.setTransform(wide / w, 0, 0, wide / w, 0, 0); return c;
    };
  }

  /* ---- sound: own synthesis, off until asked ---- */
  function beep(freq, time = .06, type = "square", volume = .05, to = freq) {
    if (!loud) return;
    const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0001, t + time); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + time + .02);
  }
  function sound(on) {
    loud = on; if (on) { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); }
    $("sound").setAttribute("aria-pressed", String(on)); if (on) beep(660, .08);
  }

  function open(name, move = true) {
    now = name;
    for (const n of order) { $("view-" + n).hidden = n !== name; $("tab-" + n).setAttribute("aria-selected", String(n === name)); }
    if (move) $("stage").focus({ preventScroll: true });
    screens[name].enter(); screens[name].draw(); wake();
  }

  function keydown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const f = ["F1", "F2", "F3", "F4"].indexOf(e.key);
    if (f >= 0) { e.preventDefault(); open(order[f]); return; }
    const at = document.activeElement, stage = $("stage");
    if (at && at !== document.body && !stage.contains(at)) return;                      // the bar keeps its keys
    if ((e.key === "Enter" || e.key === " ") && at?.tagName !== "BUTTON") { const b = $("keys").children[0]; if (b?.className === "main") { e.preventDefault(); b.click(); } return; }
    if (screens[now].key?.(e.key, e)) { e.preventDefault(); wake(); }
  }

  function start() {
    for (const n of order) $("tab-" + n).addEventListener("click", () => open(n, false));
    $("sound").addEventListener("click", () => sound(!loud));
    document.addEventListener("keydown", keydown);
    window.addEventListener("resize", () => { screens[now].draw(); });
    for (const n of order) screens[n].init?.();
    open("scan"); fresh = false;
    if (document.fonts) Promise.all(["Filat Mono", "Filat Wide"].map((f) => document.fonts.load(`20px '${f}'`))).then(() => screens[now].draw());   // a still canvas does not see a font arrive
  }

  return {
    $, screens, deck, wake, sheet, beep, open, start, keydown, step,
    get now() { return now; }, get calm() { return calm.matches; }, get loud() { return loud; },
    freeze(on = true) { frozen = on; if (on && frame) { cancelAnimationFrame(frame); frame = 0; } else wake(); },
    /* Tests and captures: runs the clock by hand. */
    run(seconds, dt = 1 / 30) { for (let t = 0; t < seconds; t += dt) screens[now].step(dt); screens[now].draw(); },
  };
})();
window.FILAT = FILAT;
