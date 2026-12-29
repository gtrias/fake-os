// The rules of TAILORBIRD: four patients, the swarm that mends each of them, and the one mender out of step.
// No page and no clock here: app.js moves the time with pass(). Also loaded by test.js in Node.
"use strict";
const Bench = (() => {
  const LINE = .24;                       // seconds for each new line of a log, as measured on the moving picture
  const WASH = 2.6, SIM = 3.2, LINES = 14; // seconds of a wash and of a trial, and lines written (our own)
  const COUNT = 313;

  /* Beats are per second. cause: why the one is out of step. */
  const PATIENTS = [
    { id: "wing", tank: "T1", name: "BUMBLEBEE WING", tag: "T1 WING", cause: "late", swarm: 2.4, own: 1.9, focus: 62, from: 18, lamp: 1.6, spot: { x: -.36, y: .3 },
      rows: [["D 10", [["N 345", 1], ["N 667", 1], ["N 318", 0], ["N 547", 0]]], ["D 11", [["N 728", 1], ["N 193", 1], ["N 232", 0], ["N 215", 0]]], ["D 12", [["N 264", 1]]]], odd: "N 728",
      note: "A bumblebee tore her wing on a thorn. She sits in a warm box and waits.", holds: "WING FIBRE",
      mended: "The tear is closed. She shivers, warms up, and tries the wing." },
    { id: "seed", tank: "T2", name: "DATE SEED", tag: "T2 SEED", cause: "hungry", swarm: 1.8, own: 1.2, focus: 35, from: 80, lamp: 2.7, spot: { x: .1, y: -.4 },
      rows: [["D 20", [["N 402", 1], ["N 118", 0], ["N 577", 1], ["N 360", 0]]], ["D 21", [["N 291", 0], ["N 635", 1], ["N 844", 1], ["N 107", 0]]], ["D 22", [["N 512", 1]]]], odd: "N 635",
      note: "A date seed lay in a clay jar for nineteen hundred years. It has one crack.", holds: "SEED WAX",
      mended: "The crack is closed. On the third day a white root comes out." },
    { id: "letter", tank: "T3", name: "LETTER, 1911", tag: "T3 LETTER", cause: "piece", swarm: 3.1, own: 2.3, focus: 74, from: 30, lamp: 4.0, spot: { x: -.45, y: -.2 },
      rows: [["D 30", [["N 156", 0], ["N 483", 1], ["N 729", 1], ["N 604", 0]]], ["D 31", [["N 377", 1], ["N 925", 0], ["N 248", 1], ["N 561", 0]]], ["D 32", [["N 870", 1]]]], odd: "N 870",
      note: "A letter from 1911 was read so often that the fold breaks through a word.", holds: "GLASS WOOL",
      mended: "The paper holds. The word in the fold can be read again: pears." },
    { id: "egg", tank: "T4", name: "SWIFT EGG", tag: "T4 EGG", cause: "right", swarm: 2.9, own: 4.1, focus: 48, from: 90, lamp: 2.0, spot: { x: .22, y: .34 },
      rows: [["D 40", [["N 210", 1], ["N 396", 0], ["N 655", 0], ["N 482", 1]]], ["D 41", [["N 733", 1], ["N 128", 0], ["N 569", 1], ["N 904", 0]]], ["D 42", [["N 317", 1]]]], odd: "N 482",
      note: "Somebody found a swift’s egg on a path. It is warm, and has a crack like a hair.", holds: "SHELL CHALK",
      mended: "The shell holds, and all the menders keep the time of the small heart under it." },
  ];
  /* The torn thread of the paper: which piece fits each gap. */
  const PIECES = ["ring", "fork", "link"], GAPS = ["ring", "fork", "link"];
  const SCREEN = { focus: "zoom", look: "zoom", wash: "clean", lamp: "clean", pick: "clean", aim: "check", valve: "check", try: "check", dry: "check", route: "valves", thread: "thread", write: "check", mended: "zoom", bank: "tanks", end: "tanks" };
  /* Valves: 0 lies flat, 1 rises to the right, 2 stands up, 3 falls to the right. */
  const TURN = 1.1;                       // seconds a valve stays orange after a turn, as measured

  const round = (v) => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const blocksOf = (p) => p.rows.flatMap(([, list]) => list.filter((b) => b[1]).map((b) => b[0]));

  function start(first = 0) {
    const G = { done: [], t: 0 };
    const W = { G };
    const P = () => PATIENTS[G.p];
    const say = (text) => { G.said = text; G.told = G.t; };
    const go = (step) => { G.step = step; G.settle = 0; };

    W.open = (p) => {
      const q = PATIENTS[p];
      Object.assign(G, { p, step: "focus", focus: q.from, block: 0, seen: [], found: null, dust: 1, washing: false, lamp: q.lamp, cross: { x: 0, y: 0 }, picked: false, aim: "one", valve: q.own,
        valves: [3, 0, 2], turned: [-9, -9, -9], gaps: [null, null, null], gap: 0, sim: null, tried: null, writing: null, wrote: false, settle: 0, said: q.note, told: G.t });
    };
    W.patient = P;
    W.blocks = () => blocksOf(P());
    W.here = () => W.blocks()[G.block];
    W.sharp = () => clamp(1 - Math.abs(G.focus - P().focus) / 55, 0, 1);
    /* How fast two beats slide past each other under the lamp, in turns per second. */
    W.slide = (beat = P().swarm) => round(beat - G.lamp);
    W.beatOne = () => G.wrote && G.aim === "one" ? P().swarm : P().own;
    W.beatAll = () => G.wrote && G.aim === "swarm" ? P().own : P().swarm;
    /* The beat that the chosen one, or the chosen many, should have. */
    W.goal = () => G.aim === "one" ? P().swarm : P().own;
    W.fits = () => Math.abs(G.valve - W.goal()) < .05;

    /* ---- zoom ---- */
    W.turnFocus = (v) => { if (!["focus", "look"].includes(G.step)) return false; G.focus = clamp(Math.round(v), 0, 100); G.settle = 0; return true; };
    W.show = (n) => { const all = W.blocks(); if (!["focus", "look"].includes(G.step)) return false; G.block = (n + all.length) % all.length; return true; };
    W.choose = () => {
      if (G.step !== "look") return false;
      const b = W.here();
      if (b === P().odd) { G.found = b; say(`Yes. In ${b} one moves when the others rest. ${b.slice(2)} is a crowd, so now we clean the picture.`); go("wash"); return true; }
      if (!G.seen.includes(b)) G.seen.push(b);
      const left = W.blocks().length - G.seen.length;
      say(`No, in ${b} they all move and rest together. ${left} ${left === 1 ? "block" : "blocks"} left.`);
      do G.block = (G.block + 1) % W.blocks().length; while (G.seen.includes(W.here()));
      return false;
    };

    /* ---- cleaning ---- */
    W.wash = () => { if (G.step !== "wash" || G.washing) return false; G.washing = true; return true; };
    W.setLamp = (v) => { if (G.step !== "lamp") return false; G.lamp = round(clamp(v, 1, 5)); G.settle = 0; return true; };
    W.moveCross = (dx, dy) => { let x = G.cross.x + dx, y = G.cross.y + dy; const r = Math.hypot(x, y); if (r > .88) { x *= .88 / r; y *= .88 / r; } G.cross = { x, y }; };
    W.near = () => Math.hypot(G.cross.x - P().spot.x, G.cross.y - P().spot.y);
    W.pick = () => {
      if (G.step !== "pick") return false;
      if (W.near() > .13) { say("That one stands still, so it is in step. Look for the one that still moves."); return false; }
      G.cross = { ...P().spot }; G.picked = true;
      if (G.p === 0) { say(`That is the one. It beats ${P().own} times a second and the others ${P().swarm}. It comes late.`); go("valve"); }
      else { say(`That is the one: ${P().own.toFixed(1)} beats a second. The others: ${P().swarm.toFixed(1)}.`); go("aim"); }
      return true;
    };

    /* ---- step check ---- */
    W.setAim = (aim) => {
      if (!["aim", "valve", "try"].includes(G.step)) return false;
      G.aim = aim; G.valve = aim === "one" ? P().own : P().swarm; G.tried = null; say(""); go("valve"); return true;
    };
    W.setValve = (v) => {
      if (!["valve", "try"].includes(G.step)) return false;
      if (P().cause === "hungry" && G.aim === "one" && !W.fed()) { G.valve = round(clamp(v, P().own - .1, P().own + .1)); if (v > P().own) { say("The dial turns, but the one gets no current. The way to its block is closed."); go("dry"); } return false; }
      G.valve = round(clamp(v, .8, 5)); G.settle = 0; if (G.step === "try" && !W.fits()) { G.tried = null; go("valve"); } return true;
    };
    W.try = () => {
      if (G.sim || !["valve", "try"].includes(G.step)) return false;
      G.sim = { t: 0 }; return true;
    };
    const judge = () => {
      G.sim = null;
      const one = G.aim === "one", c = P().cause;
      if (!W.fits()) { G.tried = "off"; say(`The trial slips: ${G.valve.toFixed(1)} is not ${W.goal().toFixed(1)}. Turn the dial until its shadows close.`); go("valve"); return; }
      if (c === "right" && one) { G.tried = "wrong"; say("The trial fails. Now all of them stumble, and so does something under the shell. The one was not wrong: it follows a heart."); go("aim"); return; }
      if (c !== "right" && !one) { G.tried = "wrong"; say("The trial fails. 312 would leave the good beat for one, and the crack would open again."); go("aim"); return; }
      G.tried = "good";
      if (c === "piece" && G.gaps.includes(null)) { say("The beat is right now, but it still stops at every stitch. It carries glass wool, and this is paper."); go("thread"); return; }
      say("The trial runs to the end. Now it can be written."); go("write");
    };
    W.write = () => { if (G.step !== "write" || G.writing !== null) return false; G.writing = 0; return true; };

    /* ---- valves: current comes in low at the left and must leave at block 28 ---- */
    W.way = (v = G.valves) => {
      const at = ["A"]; if (v[0] === 1) { at.push("B"); if (v[1] === 1) at.push("25"); if (v[1] === 0) at.push("34"); if (v[1] === 3) at.push("28"); }
      return at;
    };
    /* The other supply comes in high and falls through the first valve to the lower one. */
    W.other = (v = G.valves) => { const at = ["A"]; if (v[0] === 3) { at.push("C"); if (v[2] === 0) at.push("23"); } return at; };
    W.fed = () => W.way().includes("28");
    /* The four ways out, with the names of this patient's blocks; the one is always at "28". */
    W.outs = () => { const o = W.blocks().filter((b) => b !== P().odd).map((b) => b.slice(2)); return { 25: o[0], 34: o[1], 28: P().odd.slice(2), 23: o[2] }; };
    W.lookRoute = () => { if (G.step !== "dry") return false; go("route"); return true; };
    W.turnValve = (i) => {
      G.valves[i] = (G.valves[i] + 1) % 4; G.turned[i] = G.t;
      if (G.step === "route") {
        const at = W.way().at(-1);
        if (W.fed()) { say(`Current runs to block ${W.outs()[28]} again.`); go("valve"); G.valve = P().own; }
        else say(at === "A" ? "The current waits at the first valve." : at === "B" ? "The current waits at the upper valve." : `The current runs to block ${W.outs()[at]}. The one is in block ${W.outs()[28]}.`);
      }
      return true;
    };

    /* ---- thread ---- */
    W.place = (piece) => {
      if (G.step !== "thread") return false;
      const want = GAPS[G.gap];
      if (piece !== want) { say({ ring: "The ring is too wide for this gap.", fork: "The fork has one arm too many for this gap.", link: "The link is too short for this gap." }[piece]); return false; }
      G.gaps[G.gap] = piece;
      if (G.gaps.includes(null)) { G.gap = G.gaps.indexOf(null); say("It fits."); } else { say("The thread is whole, and the one has the right piece in its hands."); go("write"); }
      return true;
    };
    W.setGap = (i) => { if (G.step !== "thread" || G.gaps[i]) return false; G.gap = i; return true; };

    /* ---- tanks ---- */
    W.left = () => PATIENTS.map((_, i) => i).filter((i) => !G.done.includes(i));
    W.home = () => { if (G.step !== "mended") return false; const left = W.left(); say(left.length ? `All ${COUNT} menders are back in ${P().tank}, in step.` : ""); go(left.length ? "bank" : "end"); return true; };
    W.next = (i) => {
      if (G.step === "end") { G.done = []; W.open(i ?? 0); return true; }
      const left = W.left(), p = i ?? left.find((k) => k > G.p) ?? left[0];
      if (G.step !== "bank" && p === G.p) return false;
      if (!left.includes(p)) return false;
      W.open(p); return true;
    };

    W.pass = (dt) => {
      G.t += dt;
      if (G.step === "focus" && Math.abs(G.focus - P().focus) <= 4) { if ((G.settle += dt) > .5) { say("Sharp. These are menders. They swim, rest, swim, rest, all at the same time."); go("look"); } }
      if (G.washing) { G.dust = Math.max(0, G.dust - dt / WASH); if (!G.dust) { G.washing = false; say("Clean. Now they shake, because the lamp does not flash at their beat."); go("lamp"); } }
      if (G.step === "lamp" && W.slide() === 0) { if ((G.settle += dt) > .6) { say("The rings stand still, and so do the menders. All but one."); go("pick"); } }
      if (G.step === "valve" && W.fits() && !G.sim && G.tried !== "off") { if ((G.settle += dt) > .4) { say("The shadows are closed: both beats are the same."); go("try"); } }
      if (G.step === "valve" && G.tried === "off" && W.fits()) { G.tried = null; }
      if (G.sim && (G.sim.t += dt / SIM) >= 1) judge();
      if (G.writing !== null) { G.writing += dt / LINE; if (G.writing >= LINES) { G.writing = null; G.wrote = true; G.done.push(G.p); say(P().mended); go("mended"); } }
      return G.step;
    };
    W.screen = () => SCREEN[G.step];

    /* What to do now, in one or two short sentences. */
    W.sentence = () => ({
      focus: "The picture is out of focus. Turn the focus until the shapes are sharp.",
      look: "In one of these five blocks, one mender moves while the others rest. Which block?",
      wash: "There is dust on the picture. Wash it away.",
      lamp: "The lamp flashes. Make it flash at the beat of the swarm: then the rings and the menders stand still.",
      pick: "Everything in step stands still now. Put the cross on the one that still moves.",
      aim: "Read the list of the step check. Who has to change its beat?",
      valve: G.aim === "one" ? "Turn the dial until its shadows close and both beats are the same." : "Turn the dial until the beat of the swarm is the beat of the one.",
      try: "Try it first. Nothing is written yet.",
      dry: "See where the current goes.",
      route: `Turn the valves until the orange line reaches block ${W.outs()[28]}.`,
      thread: "The thread of the paper has three gaps. Give each one the piece that fits.",
      write: "The trial was good. Write the new beat.",
      mended: "Mended. Send the menders home.",
      bank: `Next: ${(PATIENTS[W.left().find((k) => k > G.p) ?? W.left()[0]] ?? P()).name}. Or choose another tank.`,
      end: "A wing, a seed, a letter and an egg: all four can go home.",
    })[G.step];
    /* The trace of the step check: facts a visitor can read before deciding. */
    W.trace = () => [["PATIENT", P().name], ["THE ONE", `${W.beatOne().toFixed(1)}/S`], ["THE OTHER 312", `${W.beatAll().toFixed(1)}/S`],
      ["INSIDE", P().cause === "right" ? `${P().own.toFixed(1)}/S HEART` : "NO BEAT"], ["CURRENT", P().cause === "hungry" && !W.fed() ? "NONE COMES IN" : "GOOD"], ["CARRIES", G.gaps.includes(null) ? P().holds : "PAPER THREAD"]];
    G.p = first; W.open(first);
    return W;
  }
  return { start, PATIENTS, PIECES, GAPS, SCREEN, LINE, WASH, SIM, LINES, COUNT, TURN, blocksOf, clamp, round };
})();
if (typeof module !== "undefined") module.exports = Bench;
