"use strict";
/* The words. «n» stands for a sign. The machine, the people and the places belong to this tribute. */
const STORY = (() => {
  const F = typeof FLIGHT === "undefined" ? require("./flight.js") : FLIGHT;
  const num = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
  const goal = {
    ground: "The storm has taken the view. Fly by the four spheres.",
    lift: "Nose up, until the left tape stands at «3».",
    turn: "Turn, until «4» is at the top of the compass.",
    mast: "Keep «4» at the top, and the horizon level.",
    turn2: "The mast hums below you. Turn to «8».",
    way: "On to the well. Keep «8» at the top.",
    cage: "Sand in the compass! Bring the white cross of the cage to the middle.",
    call: "Remei hears you: “Come in at one, no faster than two!”",
    land: "Over the cross, slow the wings and sink. Keep level.",
    down: "You are down.",
  };
  const note = {
    ground: "Remei Carrau, who keeps the well at Seven Stones, broke her leg two days ago. She has a lamp lit. You have a small machine with four wings, and dials with signs that nobody explained to you.",
    lift: "The tapes are on the right. The little glass window shows the height on the left tape.",
    turn: "First sphere, the ring of signs. Hold a turn: the ring moves, the machine does not.",
    mast: "The long range finder counts the way to the mast. When its red part is under the wire, you are close.",
    turn2: "Go round on the side you like.",
    way: "From the mast to the well it is «8» on the range finder.",
    cage: "The white cross with the ring is where the well lies: up is ahead. Turn towards it.",
    call: "She only has the numbers. Your notebook has the signs that you have used. Left tape: height. Right tape: speed.",
    land: "The cross in the middle of the cage is the well. Let the wings go slower than «1» and the machine sinks by itself.",
  };
  const dials = [
    ["Compass", "Compass: the sign over the red mark is where the nose points."],
    ["Horizon", "Horizon: the light half is the ground. When it leans, you lean."],
    ["Range finder", "Range finder: the white band counts the way that is left. Red is close."],
    ["Cage", "Cage: the white cross with a ring is the place you look for. Up is ahead."],
    ["Height", "Left tape: height. The glass window is the place to read."],
    ["Speed", "Right tape: speed. The wings make it."],
    ["Wind", "Strip: when the scale slides away from the red line, a gust is coming."],
  ];
  const news = {
    gust: (S) => `A gust from the ${S.gust?.to > 0 ? "left" : "right"}: hold ${S.gust?.to > 0 ? "←" : "→"} until the horizon is level.`,
    scrape: (S) => S.bars > 1 ? "The sand takes a piece of a wing. One lamp goes out. Nose up!" : "The belly runs over the sand. Nose up!",
    away: () => "Sand below, but not the well. Nose up, and look for the cross in the cage.",
    low: () => "You are low. Nose up!",
  };
  /* A hint for who has waited some time without getting on */
  const hint = (S) => {
    const turn = (to) => { const d = F.wrap(to - S.hdg); return Math.abs(d) < 8 ? "That is it: let go, and stay there." : `It is ${Math.abs(d) > 120 ? "far " : ""}to the ${d > 0 ? "right: hold →" : "left: hold ←"}`; }, a = F.ahead(S), side = Math.atan2(a.x, a.y) / F.RAD;
    const cage = Math.abs(side) < 14 ? "The cross is ahead: fly straight." : `The cross is ${Math.abs(side) > 120 ? "behind you, " : ""}on the ${side > 0 ? "right: hold →" : "left: hold ←"}`;
    if (S.step === "lift") return S.h < 2.6 ? "Hold ↑. The numbers of the tape grow from below." : S.h > 3.4 ? "Too high: hold ↓ for a moment." : "That is it: let go, and stay there.";
    if (S.step === "turn") return turn(F.FIRST * 30); if (S.step === "turn2") return turn(F.SECOND * 30);
    if (S.step === "mast" || S.step === "way") return Math.abs(side) > 25 ? turn(Math.round((S.hdg + side) / 30) * 30).replace("It is", "The way is") : "Good. Let the range finder run to the red.";
    if (S.step === "cage") return cage;
    if (S.step === "call") return S.h >= 1.45 ? "One is the sign after the plain roof. Hold ↓ until the left tape shows it." : "Low enough. Now slow the wings, until the right tape shows two.";
    if (S.step === "land") return F.way(S) > .6 ? cage : S.v > 1.2 ? "You are over the well. Slower wings!" : "Let it sink. Keep level.";
    return "";
  };
  /* The dials in words, for who cannot see them or does not trust the signs yet */
  const readings = (S) => {
    const lost = ["cage", "call", "land"].includes(S.step), c = (F.compass(S) / 30 % 12 + 12) % 12, n = Math.round(c) % 12, a = F.ahead(S), side = Math.atan2(a.x, a.y) / F.RAD, half = (v) => { const q = Math.round(v * 2) / 2; return num[Math.floor(q)] + (q % 1 ? " and a half" : ""); };
    const level = Math.abs(S.roll) < 6 ? "level" : S.roll > 0 ? "leaning right" : "leaning left";
    return `Compass ${lost ? "turns on its own" : num[n]}. Horizon ${level}. Cage: the cross is ${Math.abs(side) < 14 ? "ahead" : Math.abs(side) > 150 ? "behind" : side > 0 ? "on the right" : "on the left"}. Way ${half(F.way(S))}. Height ${half(Math.max(0, S.h))}. Speed ${half(Math.max(0, S.v))}.`;
  };
  const ending = (S) => {
    const n = Object.keys(S.seen).length, hurt = 3 - S.bars, wings = hurt ? `${hurt === 1 ? "One wing has" : "Two wings have"} lost a piece to the sand.` : S.scrapes ? "The belly has a new scratch." : "The machine has not one new scratch.";
    return `The storm goes on to the south, and the glass shows a lamp. Remei Carrau leans on a broom and counts your wings: “Four. Good. I only had soup for one.” ${wings} You can read ${n === 12 ? "all twelve signs" : num[n] + " of the twelve signs"} now, and nobody explained them to you.`;
  };
  return { num, dials, goal, note, news, hint, readings, ending };
})();
if (typeof module !== "undefined") module.exports = STORY;
