/* The call from Haywain 62, by its rules: seven steps, what each control answers, and the clock. No picture here.
   Nothing can be lost. When time runs short the captain flies one more round. */
"use strict";
const MISSION = (() => {
  const STAGES = ["call", "fuel", "hyd", "power", "ramp", "latch", "ring", "down"];
  const TABS = ["fuel", "hyd", "power", "hatch", "cargo"], TAB_OF = { fuel: "fuel", hyd: "hyd", power: "power", ramp: "hatch", latch: "hatch", ring: "cargo" };
  const NAMES = { fuel: "FUEL PUMPS", hyd: "HYDRAULICS", power: "POWER BUS", hatch: "REAR HATCHES", cargo: "COLD RING" };
  const FLOW_MARK = [2, 3, 15], LINES = [[3, 3, 3], [6, 3, 3]], TOP = 24;
  const CLOSE = [1, 6, 10]; // the breakers the captain reads out: 02, 07 and 11
  const CORNERS = [0, 1, 6, 7], MIDDLES = [2, 3, 4, 5];
  const BUS_SAYS = { 2: "That one is the washroom light. It can stay dark until you land.", 5: "That one is the galley kettle. It is what tripped the bus. The tea can wait.", 7: "That one plays music in the hold. Not now.", 8: "Those are the reading lamps. Nobody is reading.", 9: "That one warms the seats. Everybody is warm enough.", 11: "That one is the spare radio. This one works well." };
  const CAPTAIN = "CAPT. ADDAIR", HOLD = "PELLOW, IN THE HOLD";
  const two = (n) => String(n).padStart(2, "0");

  const start = () => {
    const S = { stage: "call", tab: "fuel", pump3: true, bypass: false, flow: [2, 3, 2], valves: [false, false, false, true], lines: LINES.map((l) => l.slice()), asked: false, bus: Array.from({ length: 12 }, (_, i) => [0, 3, 4].includes(i)), jacks: [0, 0], pins: [2, 0, 0, 2, 0, 0, 0, 0], gates: [], clock: 720, rounds: 0, used: 0, refused: 0, log: [], who: CAPTAIN, said: "Longhand, this is Haywain 62. Our rear ramp has stopped half open, and we cannot land like that. Can you lend us a hand from the ground?", no: false };
    const at = () => STAGES.indexOf(S.stage), done = (stage) => at() > STAGES.indexOf(stage);
    const say = (said, who = CAPTAIN) => { S.said = said; S.who = who; S.no = false; return true; };
    const no = (said, who = "LONGHAND") => { S.said = said; S.who = who; S.no = true; S.refused++; return false; };
    const note = (t) => { S.log.push(`${two(Math.floor(S.clock / 60))}:${two(Math.floor(S.clock % 60))} ${t}`); };
    const go = (stage) => { S.stage = stage; };
    const free = (i) => S.pins[i] !== 2 && (CORNERS.includes(i) || CORNERS.every((c) => S.pins[c] === 2));
    /* 0 far, 1 may be pressed now, 2 home */
    const pin = (i) => S.pins[i] === 2 ? 2 : free(i) ? 1 : 0;
    const across = (g) => (g + 3) % 6;
    const waits = () => S.gates.length % 2 ? across(S.gates.at(-1)) : -1; // the gate that must come now, or -1 when any closed one will do

    const fuelDone = () => { if (!S.pump3 && S.bypass && S.flow.every((v, i) => Math.abs(v - FLOW_MARK[i]) <= 1)) { go("hyd"); note("ENGINE 3 FED BY BYPASS"); say("Engine 3 has stopped coughing. It turns the pump for the ramp, so the pressure is coming back."); } };
    const hydDone = () => { if (S.valves.every(Boolean) && S.lines[0].every((v, i) => v === S.lines[1][i])) { go("power"); note("RAMP LINES LEVEL"); say("Pressure is good, both sides the same. The ramp motor is still dead, and its power bus is locked."); } };
    const busDone = () => { if (CLOSE.every((i) => S.bus[i])) { go("ramp"); note("POWER BUS LIVE"); say("I have the motor humming. I am strapped in by the side door, and nobody is near the ramp. Bring it up when you like.", HOLD); } };

    const ACTS = {
      answer() { if (S.stage !== "call") return false; go("fuel"); S.tab = "fuel"; note("CREW OPENED THE LINE"); return say("Thank you. You have the keys to five systems. It starts in the fuel: pump 3 is jammed, and engine 3 is short."); },
      pump(i) {
        if (S.stage !== "fuel") return no(done("fuel") ? "The fuel is fine now. Leave the pumps as they are." : "Answer the call first.");
        if (i !== 2) return no(`Pump ${i + 1} is healthy. If it stops, its engine goes quiet. The jammed one is red.`);
        if (!S.pump3) return no("Pump 3 is off already.");
        S.pump3 = false; note("PUMP 3 OFF"); return say("Pump 3 is off. Now it needs a way round it.");
      },
      bypass() {
        if (S.stage !== "fuel") return no("The bypass is open, and it should stay so."); if (S.pump3) return no("Pump 3 still pushes against the bypass. Switch pump 3 off first.");
        if (S.bypass) return no("The bypass is open already."); S.bypass = true; note("BYPASS OPEN"); return say("Bypass open. Only a trickle is coming through.");
      },
      flow(i, v) {
        if (S.stage !== "fuel") return no("The flow is right. Leave it there."); if (i === 2 && !S.bypass) return no("Nothing moves in the bypass yet: it is shut."); S.flow[i] = Math.max(0, Math.min(TOP, v)); S.no = false; fuelDone(); return true;
      },
      valve(i) {
        if (S.stage !== "hyd") return no(done("hyd") ? "The pressure is good. Leave the valves open." : "There is no pressure yet. The fuel comes first."); if (i === 3) return no("Valve D feeds the brakes. It is open, and we like brakes.");
        if (S.valves[i]) return no(`Valve ${"ABCD"[i]} is open already.`); S.valves[i] = true; note(`VALVE ${"ABCD"[i]} OPEN`); say(S.valves.every(Boolean) ? "All four are open." : `Valve ${"ABCD"[i]} is open. I can hear it.`, HOLD); hydDone(); return true;
      },
      line(side, i, v) {
        if (S.stage !== "hyd") return no(done("hyd") ? "Both sides pull the same. Leave them." : "There is no pressure yet. The fuel comes first."); S.lines[side][i] = Math.max(0, Math.min(TOP, v)); S.no = false; hydDone(); return true;
      },
      ask() {
        if (S.stage !== "power") return no(done("power") ? "The bus is live. Nothing to ask for." : "Not yet. The ramp needs pressure before it needs power."); S.asked = true; note("CAPTAIN READ THE BREAKERS"); return say("You have my word for three breakers: zero-two, zero-seven and one-one. Close those, and no others.");
      },
      bus(i) {
        if (S.stage !== "power") return no(done("power") ? "The bus is live. Leave it." : "Not yet. The ramp needs pressure before it needs power."); if (!S.asked) return no("The crew has locked this bus. Nobody on the ground may touch it without the captain’s word.");
        if (S.bus[i]) return no(`Breaker ${two(i + 1)} is closed already.`); if (!CLOSE.includes(i)) return no(BUS_SAYS[i], CAPTAIN);
        S.bus[i] = true; note(`BREAKER ${two(i + 1)} CLOSED`); say(`Breaker ${two(i + 1)} is closed.`); busDone(); return true;
      },
      jack(i) {
        if (S.stage !== "ramp") return no(done("ramp") ? "The ramp is up." : "The jacks have no power yet."); const side = i ? "right" : "left"; if (S.jacks[i] === 4) return no(`The ${side} jack is all the way up.`);
        if (S.jacks[i] - S.jacks[1 - i] === 2) return no(`Hold the ${side} one: the ramp is starting to twist. Let the other side catch up.`, HOLD);
        S.jacks[i]++; note(`${side.toUpperCase()} JACK ${S.jacks[i]}/4`); if (S.jacks[0] === 4 && S.jacks[1] === 4) { go("latch"); return say("It is up, tight against the frame. Two of the eight pins went home on their own. Drive the corners first, or the frame bows.", HOLD); }
        return say(["", "It moves. A little at a time.", "Halfway up on this side.", "Less wind in here already.", `The ${side} side is up.`][S.jacks[i]], HOLD);
      },
      pin(i) {
        if (S.stage !== "latch") return no(done("latch") ? "Every pin is home." : "The ramp must be up before the pins can go in."); if (S.pins[i] === 2) return no(`Pin ${i + 1} is home already.`); if (!free(i)) return no("Not that one yet. Corners first, then the middle.", HOLD);
        S.pins[i] = 2; note(`PIN ${i + 1} HOME`); const left = S.pins.filter((p) => p !== 2).length;
        if (!left) { go("ring"); note("RAMP SHUT AND LATCHED"); return say("Eight pins home. Shut, tight and quiet. One more thing: when the power dipped, the valves of our cargo closed."); }
        return say(left === 4 ? "Corners are home. Now the middle ones." : `Pin ${i + 1} is home. I saw it go.`, HOLD);
      },
      gate(i) {
        if (S.stage !== "ring") return no(done("ring") ? "The ring is cold and even. Leave it so." : "The ring holds its cold for now. First the ramp.", CAPTAIN); if (S.gates.includes(i)) return no(`Valve ${i + 1} is open already.`);
        const w = waits(); if (w >= 0 && i !== w) return no(`Not that one: valve ${S.gates.at(-1) + 1} is open, so the next is the one straight across the ring, valve ${w + 1}. Otherwise one side cools faster and the ring bends.`, HOLD);
        S.gates.push(i); note(`RING VALVE ${i + 1} OPEN`); const n = S.gates.length; return say(n === 6 ? "All six are open, and the frost is even all the way round. The magnet will reach its hospital cold." : n % 2 ? `Valve ${i + 1} is open. Now the one straight across.` : "That pair is even. Choose another.", HOLD);
      },
      clear() { if (S.stage !== "ring" || S.gates.length < 6) return false; go("down"); note("WHEELS DOWN"); return say("Wheels on the ground at Saltery Point. You could not have spilled a cup of tea. Thank you, Longhand."); },
    };
    const act = (id, v) => { const [name, a, b] = id.split(":"); if (name === "tab") { if (S.stage === "call" || S.stage === "down" || !TABS.includes(a)) return false; S.tab = a; return true; } const f = ACTS[name]; return f ? b !== undefined ? f(+a, +b, v) : a !== undefined ? f(+a, v) : f() : false; };

    /* The control that comes next. The page brings the focus to it. */
    const next = () => {
      const t = TAB_OF[S.stage]; if (S.stage === "call") return "answer"; if (S.stage === "down") return "again"; if (S.tab !== t) return "tab:" + t;
      switch (S.stage) {
        case "fuel": return S.pump3 ? "pump:2" : !S.bypass ? "bypass" : `flow:${[2, 0, 1].find((i) => Math.abs(S.flow[i] - FLOW_MARK[i]) > 1) ?? 2}`;
        case "hyd": { const v = S.valves.indexOf(false); return v >= 0 ? "valve:" + v : `line:1:${Math.max(0, S.lines[0].findIndex((x, i) => x !== S.lines[1][i]))}`; }
        case "power": return S.asked ? "bus:" + CLOSE.find((i) => !S.bus[i]) : "ask";
        case "ramp": return "jack:" + (S.jacks[0] <= S.jacks[1] && S.jacks[0] < 4 ? 0 : 1);
        case "latch": return "pin:" + S.pins.findIndex((_, i) => pin(i) === 1);
        case "ring": return S.gates.length === 6 ? "clear" : "gate:" + (waits() >= 0 ? waits() : [0, 1, 2, 3, 4, 5].find((i) => !S.gates.includes(i)));
      }
    };
    /* What to do now, in one sentence. */
    const now = () => {
      const t = TAB_OF[S.stage]; if (S.stage === "call") return "Press ANSWER to open the line."; if (S.stage === "down") return "Everybody is down. Press AGAIN for another call.";
      if (S.tab !== t) return `Open ${NAMES[t]}, tab ${TABS.indexOf(t) + 1}.`;
      switch (S.stage) {
        case "fuel": return S.pump3 ? "Switch off pump 3, the red square." : !S.bypass ? "Open BYPASS, so that the fuel goes round the pump." : S.flow.slice(0, 2).some((v, i) => Math.abs(v - FLOW_MARK[i]) > 1) ? "Bring every slider back to its white mark." : "Slide BYPASS FLOW to the white mark.";
        case "hyd": return S.valves.includes(false) ? "Open the red valves of the ramp." : `Make the right side match the left: line ${1 + S.lines[0].findIndex((x, i) => x !== S.lines[1][i])} pulls too ${S.lines[1].some((x, i) => x > S.lines[0][i]) ? "hard" : "little"}.`;
        case "power": return S.asked ? `Close the breakers the captain read out: ${CLOSE.filter((i) => !S.bus[i]).map((i) => two(i + 1)).join(", ")}.` : "The crew has locked this bus. Press ASK THE CAPTAIN.";
        case "ramp": return "Raise the ramp with both jacks. Neither side may lead by more than two steps.";
        case "latch": return CORNERS.every((c) => S.pins[c] === 2) ? "Drive the four pins in the middle." : "Drive the pins in the corners: the grey squares.";
        case "ring": return S.gates.length === 6 ? "Tell the crew that they are clear to land." : waits() >= 0 ? "Open the valve straight across the ring." : S.gates.length ? "Open any other closed valve." : "Open any valve of the ring. Then the one straight across.";
      }
    };
    /* 0 to 1: how much of a system is done. */
    const part = (tab) => {
      const p = { fuel: [!S.pump3, S.bypass, done("fuel")], hyd: [...S.valves.slice(0, 3), done("hyd")], power: [S.asked, ...CLOSE.map((i) => S.bus[i])], hatch: [...[1, 2, 3, 4].flatMap((n) => [S.jacks[0] >= n, S.jacks[1] >= n]), ...S.pins.map((v) => v === 2 && done("ramp"))], cargo: [0, 1, 2, 3, 4, 5].map((i) => S.gates.length > i) }[tab];
      return p.filter(Boolean).length / p.length;
    };
    const ready = (tab) => ({ fuel: done("fuel"), hyd: done("hyd"), power: done("power"), hatch: done("latch"), cargo: S.gates.length === 6 })[tab];
    const tick = (dt) => {
      if (S.stage === "call" || S.stage === "down") return false; const before = Math.ceil(S.clock); S.clock -= dt; S.used += dt;
      if (S.clock < 90) { S.clock += 360; S.rounds++; note("ONE MORE ROUND"); say("We are flying one more round. Plenty of fuel, and no hurry down there."); return true; }
      return Math.ceil(S.clock) !== before;
    };
    return { S, act, next, now, tick, part, ready, done, pin, waits, across };
  };
  return { start, STAGES, TABS, TAB_OF, NAMES, FLOW_MARK, TOP, CLOSE, two };
})();
if (typeof module === "object") module.exports = MISSION;
