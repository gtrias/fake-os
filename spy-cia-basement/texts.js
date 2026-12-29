/* HEARSAY — everything that is said. Wilf is 58 and does this because he likes it; he sends his own position from his own telephone. */
"use strict";
(function (root) {
  const ERRANDS = [
    { id: "tuba", title: "The tuba", item: "ONE TUBA, LEFT ON THE FERRY", place: "CONCERT HALL", due: 50, from: "pier", to: "q3", at: 60, goal: "w4", block: ["w3", "w4"], glow: [30, 68], why: "CHEESE FAIR", view: [600, 337.5], sign: "TUBA",
      brief: "Wilf has a lost tuba on his shoulder, and the orchestra wants it. You see the map; he does not. Talk him along the green line to the white diamond. He turns at the next corner, to HIS left or right.",
      quirk: "One of his ears is inside the tuba, so he mishears. Look at what he heard. If it is wrong, say it again.",
      ready: "Hello? Is that the basement? I'm on the ferry steps. I have the tuba, or the tuba has me.",
      stuck: "Free cheese! They want my opinion. I have several.", out: "Eleven cheeses. The fourth one was a candle.",
      good: "Stage door. They took the tuba and left me the hat.", late: "Stage door. They had started, but nobody had noticed there was no tuba.", card: "Left on the 4:10 ferry, seat 12. It had its own ticket." },
    { id: "parrot", title: "The parrot", item: "ONE PARROT, ANSWERS TO “TAXI”", place: "MRS. PELL, FLAT 3", due: 68, from: "e5", to: "e6", goal: "n7", block: ["w6", "w7"], glow: [-20, 20], why: "WILF'S SISTER-IN-LAW", view: [1262, 168], sign: "PARROT",
      brief: "Mrs. Pell wants her parrot back. Same work: the green line, the white diamond, one corner at a time.",
      quirk: "The parrot repeats your last call at every corner, and Wilf obeys. Say something new before each corner, also “straight on”.",
      ready: "I have the parrot. It says good evening. It has said it for an hour.",
      stuck: "It's Doreen. She has photographs of the cruise.", out: "There were two cruises.",
      good: "Flat 3. Mrs. Pell cried, the parrot cried, the parrot was better at it.", late: "Flat 3. The parrot told her everything you said, in your voice.", card: "Found on a bus, giving directions. Two buses are still missing." },
    { id: "clock", title: "The clock", item: "ONE LONG-CASE CLOCK, RUNNING", place: "TOWN HALL", due: 68, from: "n7", to: "n6", goal: "t4", block: ["o5", "o6"], glow: [-20, 20], why: "GEESE", view: [820, -262], sign: "CLOCK",
      brief: "The town hall lost its clock, and has been early for everything since. Last one today: the green line, the white diamond.",
      quirk: "The clock strikes every fourteen seconds. While it strikes, he hears nothing. Talk in between, or tell him to wait.",
      ready: "It's strapped to my back. From behind I am a piece of furniture.",
      stuck: "Geese. They are not letting me through until they have finished.", out: "They have finished. I think I am one of them now.",
      good: "Town hall. They put it in the hall and everybody looked at it, and then went home.", late: "Town hall. The clock says we are on time. I'm not going to argue with it.", card: "Handed in by a gentleman who said that it followed him." },
  ];
  const SAY = {
    left: "Left it is.", right: "Right you are.", on: "Straight on.", back: "Turning round. The whole street is watching.", wait: "I'm standing. I'm good at it.", go: "Off we go.",
    /* what he hears instead: the call, what becomes of it, and what he says */
    wrong: { left: ["right", "‘Bright’? It is, isn't it. Right, then."], right: ["on", "‘Tonight’? Yes, tonight. Straight on."], on: ["left", "‘Straight, son’? I'm 58. Left, was it?"], back: ["on", "‘Sound’? Yes, sound's fine. Straight on."] },
    again: "Oh! Sorry. Tuba.", deaf: "What? It's striking!", parrot: (w) => `${w}! Says the parrot. Or you. ${w}, then.`,
    none: { left: "There's no left here. There's a wall, and it's a good one.", right: "No right here, only a window with a cat in it.", on: "Straight on is somebody's kitchen.", null: "The street stops here and so do I. Which way?" },
    silent: ["You said nothing, so I kept going.", "Quiet down there. Straight on, then.", "Still walking. A dog has said hello."],
    corner: "I'm at a corner. Which way?", goal: "That's the door! I can see it.",
  };
  const WORD = { left: "LEFT", right: "RIGHT", on: "STRAIGHT ON", back: "TURN ROUND", wait: "WAIT" };
  const END = { all: "Three things found, three things home. Wilf is coming down to the basement for tea. He asks the way.", some: "Three things home, and nobody waited long enough to complain. Wilf is coming down to the basement for tea. He asks the way.", none: "Three things home, all of them late. Nobody can say what the hurry was. Wilf is coming down to the basement for tea. He asks the way." };
  const T = { ERRANDS, SAY, WORD, END };
  if (typeof module === "object") module.exports = T; else root.TEXTS = T;
})(typeof window === "object" ? window : globalThis);
