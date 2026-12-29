"use strict";
/* The rules of the suit: shield, health, tools, tracker and the order of waking.
   No drawing and no DOM here. Times marked "measured" were read frame by frame
   from two recordings of the original console; docs/halo-mjolnir-hud.md says
   which second. The rest is the tribute's own. */
(function (root) {
  const TIMES = {
    recharge: 4.5,      /* s without a hit before the shield returns: measured */
    fill: 4,            /* s from empty to full: measured */
    warn: 0.45,         /* s, blink of the red outline: measured */
    low: 0.54,          /* s, pulse of the spent rounds: measured */
    fade: 1.4,          /* s until a contact leaves the tracker: measured */
    range: 15,          /* m, printed on the tracker */
    note: 4,            /* s a message stays: measured, about */
  };
  const TOOLS = [
    /* 60 rounds in three rows, 12.5 a second, 2.8 s to refill, low at 10: measured */
    { name: "riveter", one: "rivets", mag: 60, rows: 3, rate: 12.5, reload: 2.8, low: 10, most: 600, power: 1 },
    /* 12 rounds in one row, low at 4: seen in a frame. Rate, refill and power are own */
    { name: "pin driver", one: "pins", mag: 12, rows: 1, rate: 3, reload: 2, low: 4, most: 240, power: 5 },
  ];
  const JARS = 4, HEALTH = 8;

  function create() {
    return {
      shield: 1, health: HEALTH, warn: false, quiet: 99,    /* shield: 1 is full, up to 3 with a double charge */
      tool: 0, tools: [{ mag: 60, spare: 240 }, { mag: 12, spare: 48 }], jars: JARS,
      refill: 0, wait: 0,
    };
  }

  /* One hit. The last of the shield takes the whole blow; health only falls
     when the shield is already empty. Returns what happened. */
  function hit(s, power) {
    s.quiet = 0;
    if (s.shield > 0) {
      s.shield = Math.max(0, s.shield - power);
      if (s.shield < 0.02) { s.shield = 0; s.warn = true; return "empty"; }
      return "shield";
    }
    s.health = Math.max(0, s.health - 1);
    return s.health ? "health" : "down";
  }

  function reload(s) {
    const spec = TOOLS[s.tool], t = s.tools[s.tool];
    if (s.refill > 0 || t.mag === spec.mag || !t.spare) return false;
    s.refill = spec.reload;
    return true;
  }

  function swap(s) { s.tool = 1 - s.tool; s.refill = 0; s.wait = 0; }

  /* Move time on. firing: the trigger is held. Returns a list of events. */
  function step(s, dt, firing) {
    const out = [], spec = TOOLS[s.tool], t = s.tools[s.tool];
    s.quiet += dt;
    if (s.shield < 1 && s.quiet >= TIMES.recharge) {
      if (!s.rising) { s.rising = true; out.push("charging"); }
      s.shield = Math.min(1, s.shield + dt / TIMES.fill);
      if (s.shield === 1) { s.warn = false; out.push("full"); }
    }
    if (s.shield >= 1 || s.quiet < TIMES.recharge) s.rising = false;
    s.wait = Math.max(firing ? -dt : 0, s.wait - dt);
    if (s.refill > 0) {
      s.refill -= dt;
      if (s.refill <= 0) {      /* rounds and reserve change at once, at the end */
        const n = Math.min(spec.mag - t.mag, t.spare);
        s.refill = 0; t.mag += n; t.spare -= n; out.push("loaded");
      }
    } else if (firing) {
      while (s.wait <= 0 && t.mag > 0) { t.mag--; s.wait += 1 / spec.rate; out.push("shot"); }
      if (!t.mag) out.push(reload(s) ? "refill" : "dry");
    }
    return out;
  }

  const isLow = (s) => s.tools[s.tool].mag <= TOOLS[s.tool].low;

  /* 1-2 red, 3-5 yellow, 6-8 blue: read lamp by lamp in the recording. */
  const healthTone = (n) => (n <= 2 ? "red" : n <= 5 ? "yellow" : "blue");

  /* Where something stands on the tracker: metres to the right and ahead. */
  function relative(me, x, z) {
    const dx = x - me.x, dz = z - me.z, c = Math.cos(me.yaw), s = Math.sin(me.yaw);
    return { x: dx * c - dz * s, z: dx * s + dz * c };
  }

  /* ---- waking ---- */
  /* Seconds after the first lamp, and how many lamps: measured. */
  const LAMPS = [[0, 1], [1.5, 2], [2, 3], [2.5, 4], [3, 5], [3.5, 6], [4, 7], [4.5, 8]];
  const LOOKS = ["left", "right", "up", "down"];
  const lampsAt = (t) => LAMPS.reduce((n, [at, k]) => (t >= at ? k : n), 0);

  function createWake() { return { stage: "dark", t: 0, look: 0, shield: 0, warn: false, struck: false }; }

  /* The order follows the original: dark, health, look, walk, shield, wait, spark, done.
     seen: the lit lamp is in view. there: standing on the mark. */
  function stepWake(w, dt, { seen = false, there = false } = {}) {
    const out = [];
    const go = (stage) => { w.stage = stage; w.t = 0; out.push(stage); };
    const before = w.t; w.t += dt;
    if (w.stage === "dark") { if (w.t >= 3) go("health"); }       /* 33 s in the game */
    else if (w.stage === "health") {
      if (lampsAt(w.t) > lampsAt(before) || !before) out.push("lamp");
      if (w.t >= 6) go("look");
    } else if (w.stage === "look") {
      if (seen) { w.look++; out.push("seen"); if (w.look === LOOKS.length) go("walk"); }
    } else if (w.stage === "walk") { if (there) { w.warn = true; go("shield"); } }
    else if (w.stage === "shield") {
      w.shield = Math.min(1, w.shield + dt / TIMES.fill);
      if (w.shield === 1) go("ready");
    } else if (w.stage === "spark") {
      if (!w.struck && w.t >= 1) { w.struck = true; w.shield = 0; out.push("struck"); }
      if (w.struck && w.t >= 1 + TIMES.recharge) {
        if (!w.shield) out.push("charging");
        w.shield = Math.min(1, w.shield + dt / TIMES.fill);
        if (w.shield === 1) { w.warn = false; go("done"); }
      }
    }
    return out;
  }
  function continueWake(w) {
    if (w.stage !== "ready") return false;
    w.stage = "spark"; w.t = 0; w.struck = false;
    return true;
  }
  const wakeHealth = (w) => (w.stage === "dark" ? 0 : w.stage === "health" ? lampsAt(w.t) : HEALTH);
  const wakeHasShield = (w) => ["shield", "ready", "spark", "done"].includes(w.stage);

  root.SUIT = { TIMES, TOOLS, JARS, HEALTH, LOOKS, create, hit, reload, swap, step, isLow, healthTone, relative, createWake, stepWake, continueWake, lampsAt, wakeHealth, wakeHasShield };
})(window);
