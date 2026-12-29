"use strict";
/* The night of MAINSPRING, without a page: rooms, times, battery, what can be seen and what is said. Times in seconds of the
   tribute's own clock. None of them is measured on the game: only the red dot is, and it lives in app.js. */
const NIGHT = (() => {
  const ROOMS = [null, "Front Door", "Long Room", "Workshop", "Moon Room", "Store", "West Passage", "Passage End", "Cloakroom", "Tea Room", "East Passage", "By the Office"];
  const HOUR = 40, FIRST = 5, STAY = 12, STEP = 18.5, DOOR = FIRST + 11 * STEP - 1.5, DRAIN = .16, IN = 2;
  const fresh = () => ({ phase: "ready", t: 0, battery: 100, up: true, cam: 1, doorL: false, doorR: false, lampL: false, lampR: false, notes: [], seen: 0, last: 0, inside: 0, dark: 0, end: 0, choice: null, told: {} });

  /* Where the visitor is: in a room, on the way to the next one, or at the right door of the office (12). */
  function where(t) {
    if (t >= DOOR) return { room: 12, there: true };
    if (t < FIRST) return { room: 0, there: false };
    const k = Math.floor((t - FIRST) / STEP) + 1, there = t - FIRST - (k - 1) * STEP < STAY;
    return k > 11 ? { room: 11, there: false } : { room: k, there };
  }
  /* A room: 0 as at midnight, 1 the visitor is there, 2 afterwards. */
  const state = (room, t) => { const w = where(t); return w.room === room && w.there ? 1 : w.room >= room ? 2 : 0; };
  const hour = (g) => g.phase === "end" && g.end >= 5 || g.phase === "over" ? 6 : Math.min(5, Math.floor(g.t / HOUR)) || 12;
  const use = (g) => 1 + g.up + g.doorL + g.doorR + g.lampL + g.lampR;
  /* Who stands at a door of the office: at the left while the clock of room 7 is wound, at the right in room 11 and after. */
  const outside = (g) => { const w = where(g.t); return g.phase !== "night" || !w.there ? "" : w.room === 7 ? "L" : w.room > 10 ? "R" : ""; };

  const FOUND = {
    who: { short: "Somebody in a hood", say: "Somebody in a long raincoat, hood up, back to the camera. A stick in one hand. The other hand is on the clock." },
    clock: { short: "A clock that goes again", say: "The mains went at ten to twelve and every clock in the house stopped. This one goes again." },
    key: { short: "A hook without its key", say: "Twelve hooks over the bench, eleven keys. At midnight there were twelve." },
    prints: { short: "Wet prints, and a stick", say: "Wet prints on the boards: two shoes, and a small round mark beside them. Short steps. Somebody who is in no hurry, or cannot be." },
    chair: { short: "A chair under the clock", say: "At midnight that chair stood further along the wall. Now it is under the clock. Whoever it is cannot reach that high." },
    cups: { short: "Two cups gone", say: "The kettle is on the flame. There were six cups on the counter, and now there are four." },
  };
  const ORDER = Object.keys(FOUND), TRACE = { 3: "key", 6: "prints", 7: "chair", 9: "cups", 11: "cups" };

  /* What the picture of a camera shows that belongs in the night book, the most telling first. */
  function visible(room, t) {
    const s = state(room, t), list = [];
    if (s === 1) list.push("who"); if (s && TRACE[room] && !(room === 7 && s === 1)) list.push(TRACE[room]); if (s === 2) list.push("clock");
    return list;
  }
  function write(g) {
    const list = visible(g.cam, g.t), id = list.find((x) => !g.notes.includes(x)), name = `Camera ${g.cam}, ${ROOMS[g.cam]}`;
    if (id) { g.notes.push(id); g.last = g.t; return { id, say: id === "cups" && g.cam === 11 ? "A flask and two cups, on the stool beside your door. Two." : FOUND[id].say }; }
    if (list.length) return { say: `${name}: ${list[0] === "who" ? "they are still there" : "the clock goes"}. You have that in the book.` };
    return { say: `${name}: nothing has changed since midnight.` };
  }

  const goal = (g) => {
    if (g.phase === "ready") return "Night watch at Thornby House, a museum of clocks. The storm has cut the mains, and the house runs on a battery.";
    if (g.phase === "dark") return "The battery is empty.";
    if (g.phase === "end") return "She has come in.";
    if (g.phase === "over") return "Six o’clock.";
    if (g.t >= DOOR) return "Somebody is standing outside the right door.";
    return !g.notes.length ? "Something is moving in the house. Find it on the cameras, and write down what you see." : g.notes.length < 6 ? "Who is it, and what do they want? Look at the rooms they have left, too. Keep some battery for the end of the night." : "You have it all in the book. Keep some battery: they are coming your way.";
  };
  const START = "Eleven cameras, two doors, two lamps. Everything you switch on takes from the battery, and it has to last until six.";
  function hint(g) {
    const w = where(g.t), left = (g.phase === "night" && ORDER.filter((x) => !g.notes.includes(x))) || [];
    if (g.phase === "ready") return "Begin the night. Nothing runs before that.";
    if (g.phase !== "night") return g.phase === "dark" ? "There is nothing to switch on. Listen." : "Choose what the day shift will read.";
    if (g.t >= DOOR) return g.up ? "Lower the monitor and go to the right door." : g.doorR ? "The right door is shut. Nobody has tried to force it." : !g.lampR ? "There is a step outside the right door. In the dark nobody would see it. Light the right lamp." : "Wait a moment.";
    if (!g.up) return "The cameras show more than the doors. Raise the monitor.";
    if (left.includes("who")) return w.there ? `The picture of camera ${w.room} has somebody in it.` : "They are between two rooms. They stay about twelve seconds in each.";
    const next = w.there ? w.room + 1 : w.room + 1, trace = [[3, "key", "Look closely at the workshop, camera 3: count the keys."], [6, "prints", "Look at the floor of camera 6."], [7, "chair", "Something has moved in camera 7."], [9, "cups", "Count the cups on camera 9."]].find(([r, id]) => left.includes(id) && state(r, g.t) === 2);
    if (left.includes("clock") && w.room > 1) return "Go back to a room they have left, and look at the clock."; if (trace) return trace[2];
    return next < 12 ? `The rooms have numbers, like the hours on a dial, and they are visited in order. Next is ${next}.` : "After eleven comes twelve. That is your desk.";
  }

  /* One step of the night. Returns what happened, for the page: a list of names. */
  function step(g, dt) {
    const out = [], once = (k) => !g.told[k] && (g.told[k] = true); if (g.phase === "ready" || g.phase === "over") return out;
    if (g.phase === "end") { const h = hour(g); g.end += dt; if (hour(g) !== h) out.push("six"); return out; }
    if (g.phase === "dark") { g.dark += dt; if (g.dark >= 4 && once("torch")) out.push("torch"); if (g.dark >= 10) { g.phase = "end"; g.end = 0; g.t = Math.max(g.t, DOOR); out.push("in"); } return out; }
    const was = where(g.t), h = hour(g); g.t += dt; const now = where(g.t); g.battery = Math.max(0, g.battery - DRAIN * use(g) * dt);
    if (was.room !== now.room || was.there !== now.there) out.push(now.there ? "arrive" : "leave"); if (hour(g) !== h) out.push("hour");
    const side = outside(g); if (side && g["door" + side] && once("knock" + side + Math.floor(g.t / 14))) out.push("knock" + side);
    if (g.t >= DOOR) { if (once("door")) out.push("door"); g.inside = !g.up && !g.doorR && g.lampR ? g.inside + dt : 0; if (g.t >= 6 * HOUR && once("stuck")) out.push("stuck"); if (g.inside >= IN) { g.phase = "end"; g.end = 0; out.push("in"); return out; } }
    if (g.battery <= 0) { g.phase = "dark"; g.up = g.doorL = g.doorR = g.lampL = g.lampR = false; out.push("dark"); }
    if (g.t - g.last > 60 && g.phase === "night") { g.last = g.t; out.push("quiet"); }
    return out;
  }

  const SAY = {
    knockL: "Three knocks on the left door. Not hard ones.", knockR: "Three knocks on the right door. Then nothing.",
    door: "The eleventh clock goes. A stick taps along the passage, and stops at your right door.",
    stuck: "It should be six. The hour on your screen comes from the clock behind your desk, and that one has stopped at five.",
    dark: "The screens go out, the lamps go out, and the doors slide open by themselves.", torch: "A small torch comes along the passage. It stops at the clock outside your door. You hear a key turn, eleven times.",
    in: "She puts two cups on your desk, pushes back a wet hood, and winds the clock on your wall before she says good evening.",
    lampL: "The left lamp lights the passage. Nobody.", lampR: "The right lamp lights the passage. Nobody.", figL: "Somebody is out there with their back to you, one hand up at the clock. They do not turn round.", figR: "A hood, a stick, wet sleeves. They are waiting.",
  };
  const END = "Nessa Marl, 74. For forty-one years she wound the clocks of this house. Last spring they were given electric motors, and she was given a card. Tonight the mains went, and she lay awake and thought of twelve clocks standing still in the dark. She never gave back the key of the front door. The second cup is for you.";
  const CHOICES = { quiet: { line: "Quiet night. All clocks going.", say: "In the morning nobody asks why twelve clocks are right to the minute. When the next storm comes, you leave the lamp by the front door on." }, name: { line: "N. Marl wound the clocks. The house needs her.", say: "In January there is a new line in the wage book: clocks, Tuesdays and Fridays, by day. She brings her own cup." } };
  const score = (g) => `You found ${g.notes.length} of ${ORDER.length} before she told you. Battery left: ${Math.ceil(g.battery)}%.`;
  return { ROOMS, HOUR, FIRST, STAY, STEP, DOOR, DRAIN, FOUND, ORDER, START, SAY, END, CHOICES, fresh, where, state, hour, use, outside, visible, write, goal, hint, step, score };
})();
if (typeof module !== "undefined") module.exports = NIGHT;
