"use strict";
/* The words. The other half is Ines Corbin; the machine, the harbour and everything said are the tribute's own. */
const STORY = (() => {
  const goal = {
    dark: "Two people move one machine. You are its right half.",
    sync: "Bring your ring onto hers.",
    wade: "Wade to the lighthouse. Keep the two sights on the mark, together.",
    grip: "Lower your hands to the fallen tower.",
    raise: "Raise the lighthouse. Slowly, both at once.",
    turn: "It stands. Now turn to the harbour gate.",
    gate: "Push the gate shut. The current pulls at your side.",
    done: "The light is on, and the gate is shut.",
  };
  const note = {
    dark: "TIDEBREAKER is seventy metres tall and slow. The storm took the lighthouse of Averil Sound and left the harbour gate open. High water comes this evening. Ines Corbin has the left half.",
    sync: "Arrow keys, the four buttons, or drag on the visor. Orange is you, red is Ines.",
    wade: "The machine walks only while the halves are close. The mark is where the work is.",
    grip: "Follow the mark down.",
    raise: "The nearer you are to her, the faster it rises. Too far apart, and the tower slips back.",
    turn: "Stay with her, and the machine turns by itself.",
    gate: "Each of you has one leaf of the gate.",
  };
  /* Two people: no Ines, and "you" is both of them. Only what differs. */
  const two = {
    goal: { sync: "Bring your two rings together.", gate: "Push the gate shut. The current pulls at the right half." },
    note: {
      sync: "Left half: W A S D, red. Right half: arrow keys, orange. On a touch screen, each one drags a side of the visor.",
      raise: "The nearer you are to each other, the faster it rises. Too far apart, and the tower slips back.",
      turn: "Stay together, and the machine turns by itself.",
    },
  };
  const title = (S) => S.two && two.goal[S.step] || goal[S.step], text = (S) => S.step === "done" ? ending(S) : S.two && two.note[S.step] || note[S.step];
  const by = (S) => S.two ? "" : "Ines: ";
  const says = {
    sync: (S) => S.two ? "Meet in the middle, and stay there." : "Ines: Evening. Come to me, and hold still when we touch.",
    wade: (S) => by(S) + "Good. Left foot, right foot. Follow the buoys.",
    waveL: (S) => S.two ? "A wave. It pulls you apart." : "Ines: Wave on my side!",
    waveR: (S) => S.two ? "A wave. It pulls you apart." : "Ines: Wave on your side, hold on!",
    lostL: () => "Ines: It took my arm. I can’t get back alone. Come and get me.",
    lostR: () => "Ines: I’m waiting. Come back to me.",
    apart: () => "Find each other again.",
    found: (S) => by(S) + "There you are. Go on.",
    slip: () => "It slips. Come closer, then lift.",
    grip: (S) => by(S) + "There she lies. Hands down, slowly.",
    raise: (S) => S.two ? "One side each. Up." : "Ines: I have my side. Have you got yours? Up.",
    turn: (S) => by(S) + "She stands. Look at that. Now the gate.",
    gate: (S) => S.two ? "One leaf each. Push." : "Ines: You take the right leaf. I take the left.",
    late: (S) => by(S) + "The water is in Fish Street. Nobody is there. We shut it all the same.",
    done: () => "",
  };
  const hint = (S) => {
    if (S.wave) return "";
    if (S.lost === "L") return "Go to the red ring. She comes back with you.";
    const dx = S.L.x - S.R.x, dy = S.L.y - S.R.y, way = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "up" : "down", far = S.gap > .4;
    if (far) return S.two ? "You are too far apart to move." : `Ines waits for you. Go ${way}.`;
    return S.near < .3 ? "You are together. Now go to the mark, both." : "";
  };
  const number = (v, n = 1) => v.toFixed(n);
  const reading = (S) => `Apart ${number(S.gap * 4)} m · load ${100 - Math.round(S.load)} % left, ${Math.round(S.load)} % right · tide ${number(S.tide / 100, 2)} of 5.30 m`;
  const ending = (S) => {
    const share = Math.round(S.one / S.work * 100), time = `${Math.floor(S.work / 60)}:${String(Math.floor(S.work % 60)).padStart(2, "0")}`;
    const tide = S.late ? "The water came first: Fish Street is wet up to the second step." : `The tide stands at ${number(S.tide / 100, 2)} m, outside. Fish Street is dry.`;
    return `${tide} You moved as one for ${share} % of ${time} minutes; the widest gap was ${number(S.widest * 4)} m. ${share > 90 ? (S.two ? "One would think it was one person." : "Ines: Same time tomorrow?") : (S.two ? "Change sides, and try again." : "Ines: Not bad, for two people.")}`;
  };
  return { title, text, says, hint, reading, ending };
})();
if (typeof module !== "undefined") module.exports = STORY;
