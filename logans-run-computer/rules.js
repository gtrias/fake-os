"use strict";
/* DOMEWARDEN without a page: what the computer says, what the visitor can do next, when a drawing is whole. */
const RULES = (() => {
  const STEPS = 12; /* places of a ring in one turn */
  const BOARDS = [
    { name: "White", thing: "the bird", start: [0, 9, 0, 4], says: "Gauge 4, north wall. Every spring for 61 years a wren has sat on it and sung. Wrens breathe." },
    { name: "Amber", thing: "the flower", start: [0, 3, 8, 0], says: "Filter 9. Each June it is full of pollen: poppy, barley, lime tree. I ordered new filters." },
    { name: "Cyan", thing: "the fish", start: [10, 0, 4, 7], says: "Roof gutter, 212 nights of rain last year. There is a stickleback in it. I have been cleaning around him." },
    { name: "Red", thing: "the house", start: [5, 8, 0, 2], says: "Camera 30, the hill. A lamp is lit in a window every dusk and put out at bedtime. By somebody." },
  ];
  const CLAIMS = [
    { board: 2, text: "Outside there is no water." },
    { board: 0, text: "Outside there is no air." },
    { board: 3, text: "Outside there is nobody." },
    { board: 1, text: "Outside, nothing grows." },
  ];
  const CALLERS = [
    { name: "Ansa Quill, 52, roof gardener", before: "The white board? I hear singing up there at five in the morning. The computer says it is a loose pipe.", after: "A wren! I knew it. A pipe does not stop when you sing back." },
    { name: "Ilse Corrow, 67, taught botany", before: "I sneeze every June. In a city with no plants but mine. Ask the amber board about that.", after: "Poppies. Forty years I have taught them from a drawing." },
    { name: "Tobit Marsh, 44, plumber", before: "More water leaves this city than comes in. I have told the cyan board, and it has told nobody.", after: "A stickleback in my gutter. Well. I shall fit a bigger gutter." },
    { name: "Bram Ostler, 58, lamp fitter", before: "I fit every lamp in Merrow, and there is one on the hill I did not fit. Look at the red board.", after: "So somebody else fits lamps. I should like to meet them." },
  ];
  const fresh = () => ({ at: "tray", board: 0, ring: 0, rings: BOARDS.map((b) => [...b.start]), claim: 0, heard: false, say: "Good evening, visitor. This came up the drain at the north wall. It was not made in the city. Please take it out of the glass.", caller: 0, linked: false });
  const whole = (g, k) => g.rings[k].every((r) => r === 0);
  const left = (g) => BOARDS.map((_, k) => k).filter((k) => !whole(g, k));
  const loose = (g) => { for (let i = 0; i < 4; i++) { const r = (g.ring + i) % 4; if (g.rings[g.board][r]) return r; } return g.ring; };

  const GOAL = {
    tray: "A key has come in from outside. The computer of the city wants to know what it opens.",
    hall: "The computer would like to talk to you. You may say no.",
    screen: "Decide whether you will help.",
    left: "You said no. That is allowed.",
    boards: (g) => left(g).length ? `Four boards remember the outside. ${4 - left(g).length} of 4 can be read.` : "All four boards can be read. Tell the computer.",
    board: (g) => whole(g, g.board) ? "The drawing is whole." : "Turn the rings until the drawing is whole. A ring that fits stays.",
    scan: (g) => g.heard ? `${g.claim + 1} of 4 put right.` : "The computer says something wrong. Which board shows it?",
    judge: "It asks you one thing more.",
    surge: "The computer is asking itself.",
    open: "The key is for the door at the back.",
    out: "The door is open. That was all it needed.",
  };
  const goal = (g) => typeof GOAL[g.at] === "string" ? GOAL[g.at] : GOAL[g.at](g);

  /* What the visitor can do now. The first one is the way on. */
  function choices(g) {
    const c = (id, label) => ({ id, label });
    switch (g.at) {
      case "tray": return [c("take", "Take the key")];
      case "hall": return [c("sit", "Sit down"), c("no", "Leave")];
      case "screen": return [c("yes", "I will find out"), c("no", "No")];
      case "left": return [c("return", "Go back in")];
      case "boards": { const l = left(g), open = (k) => c("board:" + k, `${BOARDS[k].name} board${whole(g, k) ? ": " + BOARDS[k].thing : ""}`); return l.length ? [...l.map(open), ...BOARDS.map((_, k) => k).filter((k) => !l.includes(k)).map(open)] : [c("scan", "Tell it what you found"), ...BOARDS.map((_, k) => open(k))]; }
      case "board": return whole(g, g.board) ? [left(g).length ? c("board:" + left(g).sort((a, b) => (a - g.board + 4) % 4 - (b - g.board + 4) % 4)[0], "Next board") : c("scan", "Tell it what you found"), c("boards", "Back to the hall")] : [c("turn:1", "Turn the ring ⟳"), c("turn:-1", "Turn it ⟲"), c("ring", "Other ring"), c("boards", "Back to the hall")];
      case "scan": return g.heard ? [c("next", g.claim < 3 ? "Go on" : "That is all")] : BOARDS.map((b, k) => c("show:" + k, `${b.name}: ${b.thing}`));
      case "judge": return [c("judge:you", "You are"), c("judge:boards", "The boards are"), c("judge:again", "Look again")];
      case "surge": return [c("calm", "Go on")];
      case "open": return [c("door", "Open the door")];
      case "out": return [c("again", "Begin again"), c("link", "Tell somebody")];
    }
  }

  /* Does one of the choices. Gives back what happened, for the picture and the sound. */
  function act(g, id) {
    const [verb, arg] = id.split(":");
    switch (verb) {
      case "take": g.at = "hall"; g.say = "Thank you. Please sit. The door behind you stays open; nobody has to talk to me."; return "take";
      case "sit": g.at = "screen"; g.say = "I am DOMEWARDEN. I keep the air, the light and the doors of Merrow. This is a key. I have no lock that it fits. Will you find out what it opens?"; return "sit";
      case "no": g.at = "left"; g.say = "Then no. Nothing is taken from you for it. Good evening."; return "no";
      case "return": g.at = "hall"; g.say = "You came back. The chair is still warm."; return "take";
      case "yes": g.at = "boards"; g.say = "Good. My four boards remember what came in from outside. They have slipped, and I have never compared them with each other."; return "yes";
      case "boards": g.at = "boards"; g.say = left(g).length ? "Choose a board." : "I can read them now. I would rather hear it from you."; return "back";
      case "board": g.at = "board"; g.board = +arg; g.ring = 0; g.ring = loose(g); g.say = whole(g, g.board) ? BOARDS[g.board].says : `The ${BOARDS[g.board].name.toLowerCase()} board. Its rings have slipped.`; return "open";
      case "ring": { const old = g.ring; g.ring = (g.ring + 1) % 4; g.ring = loose(g); return old === g.ring ? "same" : "ring"; }
      case "turn": return turn(g, +arg);
      case "scan": g.at = "scan"; g.claim = 0; g.heard = false; g.say = "Look into the light, please. It only reads the answer. I will say what I tell the city every morning."; return "scan";
      case "show": {
        const c = CLAIMS[g.claim]; if (+arg !== c.board) { g.say = `The ${BOARDS[arg].name.toLowerCase()} board shows ${BOARDS[arg].thing}. That does not answer it.`; return "wrong"; }
        g.heard = true; g.say = BOARDS[c.board].says; return "right";
      }
      case "next": if (g.claim < 3) { g.claim++; g.heard = false; g.say = ["", "I see. Next.", "I had both of these all the time.", "One more. I am less sure of this one."][g.claim]; return "claim"; } g.at = "judge"; g.say = "My boards say one thing. I say another, every morning, in a clear voice. Which of us is wrong?"; return "judge";
      case "judge": g.at = "surge"; g.say = { you: "I am. I am? I shall check that.", boards: "Then I made four mistakes, and all of them sing, flower, swim and light lamps. I shall check that.", again: "I am looking. I am looking at all of it at once." }[arg]; return "surge";
      case "calm": g.at = "open"; g.say = "The lamps are out and nobody is hurt. I was counting from the wrong side of the glass. There is a door at the back. I had it down as a wall."; return "calm";
      case "door": g.at = "out"; g.say = "It fits. There is weather in it. Go and see; I will keep the air and the light on, and tomorrow I will tell them."; return "door";
      case "again": Object.assign(g, fresh()); return "again";
    }
    throw new Error("no such choice: " + id);
  }
  function turn(g, by) { const row = g.rings[g.board]; if (!row[g.ring]) { g.ring = loose(g); if (!row[g.ring]) return "same"; } row[g.ring] = (row[g.ring] + by + STEPS) % STEPS; return settle(g); }
  function settle(g) { if (g.rings[g.board][g.ring]) return "turn"; if (whole(g, g.board)) { g.say = BOARDS[g.board].says; return "whole"; } g.ring = loose(g); return "fits"; }
  function hint(g) {
    const n = BOARDS[g.board];
    switch (g.at) {
      case "tray": return "The key glows inside the glass. Press “Take the key”, or the key itself.";
      case "hall": return "The chair is for you. Sitting down starts the talk; leaving is just as good an answer.";
      case "boards": return left(g).length ? "The boards hang on the slope at the left. Press one, or a number from 1 to 4." : "Everything can be read. Tell the computer.";
      case "board": { if (whole(g, g.board)) return "Nothing is left to turn here."; const r = g.rings[g.board][g.ring], right = r > 6, k = right ? STEPS - r : r; return `It is ${n.thing}. The marked ring needs ${k} step${k === 1 ? "" : "s"} ${right ? "⟳" : "⟲"}. Arrow keys turn, or drag the ring.`; }
      case "scan": return g.heard ? "Go on when you have read it." : ["Who lives in water?", "Who needs air to sing?", "Who lights a lamp?", "What grows?"][g.claim];
      case "judge": return "There is no wrong answer to this one.";
      case "open": return "The narrow door in the back wall has light in it now.";
      default: return "Take your time. Nothing here runs out.";
    }
  }
  const ask = (g) => g.at === "scan" && !g.heard ? CLAIMS[g.claim].text : "";
  return { STEPS, BOARDS, CLAIMS, CALLERS, fresh, whole, left, goal, choices, act, turn, settle, hint, ask };
})();
if (typeof module !== "undefined") module.exports = RULES;
