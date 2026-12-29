"use strict";
/* The codex and the talks with the pilot. Own texts and people. */
(function () {
  const T = window.TRIP;

  /* picture: a drawing of art.js. `when` hides an entry until it has something to say. */
  const CODEX = [
    { name: "The trip", entries: [
      { id: "orders", name: "Orders", picture: "probe", text: [
        "Sixty-one years ago Port Vesper sent out a probe, the Swallow, to look for a place to live. She landed somewhere, wrote home once, and fell silent.",
        "Find the world where she came down. You have one ship, one pilot and seven cells of fuel.",
        "She left a buoy on the outermost world of three suns: the blue one, the swollen one, and the dead one that ticks. Each buoy kept one more note from her. Every note rules out some worlds. When only one is left, go there and survey it.",
      ] },
      { id: "notes", name: "Her notes", picture: "buoy", text: (t) => T.NOTES.flatMap((n, i) => (t.notes.includes(i) ? [n.from + ": “" + n.text + "”"] : [])).concat(t.notes.length < 4 ? [4 - t.notes.length + (t.notes.length === 3 ? " note is" : " notes are") + " still out there."] : ["That is all she wrote."]) },
      { id: "log", name: "Ship’s log", picture: "ship", text: (t) => [t.spent + " cells used, " + t.jumps + (t.jumps === 1 ? " jump" : " jumps") + (t.tugs ? ", towed home " + (t.tugs === 1 ? "once" : t.tugs + " times") : "") + "."].concat(t.surveyed.length ? t.surveyed.map((id) => T.world(id).name + ": " + T.world(id).find) : ["No world surveyed yet."]) },
    ] },
    { name: "Suns", entries: [
      { id: "colour", name: "Colour is heat", picture: "colours", text: [
        "A sun’s colour is its temperature. Red ones are the coolest, near 3,000 degrees. Yellow ones sit near 5,800, and the blue-white ones pass 8,000.",
        "On the map, stop the cross on a system and you read the colour of its sun from any distance. That costs nothing.",
      ] },
      { id: "dwarfs", name: "Red dwarfs", picture: "locked", text: [
        "The smallest suns, and the most common: about seven of every ten. They are so faint that a warm world has to huddle close, and its year lasts days or weeks.",
        "That close, the pull of the sun brakes the world’s spin until one face looks at it for good. On such a world the sun never moves in the sky.",
      ] },
      { id: "giants", name: "Red giants", picture: "giant", text: [
        "When a sun like ours runs out of hydrogen in its core, it swells to a hundred times its size and turns red. Near worlds are swallowed. Far ones, frozen until then, thaw.",
        "On the map it is the swollen one. There is only one on this chart.",
      ] },
      { id: "dead", name: "Dead suns", picture: "pulsar", text: [
        "A light sun ends as a white dwarf: half a sun packed into a ball the size of Earth, cooling for ever. A heavy one explodes, and its core falls together into something no wider than a city.",
        "If that core spins and points a beam our way, it is a pulsar. It ticks like a clock. Worlds have been found around them; the very first ones known outside our own system, in 1992, circle a pulsar.",
      ] },
    ] },
    { name: "Worlds", entries: [
      { id: "years", name: "Years and orbits", picture: "orbits", text: [
        "The closer to its sun, the shorter the year. Take the distance, multiply it by itself three times, divide by the weight of the sun: the root of that is the year.",
        "Every year on this chart was worked out that way. Two worlds can share a year and nothing else, so do not stop at the first match.",
      ] },
      { id: "shadows", name: "Two shadows", picture: "shadows", text: [
        "Many suns come in pairs. A world can circle one of them safely if the other keeps its distance.",
        "If the near sun never moves in the sky, its shadow never moves. The far sun goes round with the stars, once a year, and its shadow goes round with it.",
      ] },
      { id: "weight", name: "Weight", picture: "weight", text: [
        "Weight on a world depends on its mass and on its size. Twice the mass in the same ball is twice the weight; the same mass in a ball twice as wide is a quarter.",
        "At Port Vesper you weigh one g, on the rim of the wheel, because the wheel turns once a minute.",
      ] },
    ] },
    { name: "The ship", entries: [
      { id: "blackbird", name: "The Blackbird", picture: "ship", text: [
        "A survey ship: a drum to live in, a drive, and two broad black radiators, like folded wings, that gave her the name. The probe, the Swallow, is named for a small bird that flies home.",
        "How she jumps between stars faster than light is not something the chart, or anybody, can explain. All the rest of it obeys the rules.",
      ] },
      { id: "cells", name: "Fuel", picture: "scoop", text: [
        "The tank takes ten cells. A jump inside a cluster uses one, a jump between clusters two to five, a survey one. Looking at the map is free, and so is moving inside a system.",
        "Gas giants are mostly hydrogen. Skimming one gives three cells back, once for each giant. If the tank runs dry, a tug takes you home; you keep what you learned.",
      ] },
      { id: "bruna", name: "Bruna Sallent, pilot", picture: "pilot", text: [
        "Forty-four, born on the rim of Port Vesper, happiest away from it. She has flown the Blackbird for sixteen years and still says good night to it.",
        "Call her at any time. She will not tell you the answer, but she will tell you what she would look at.",
      ] },
    ] },
  ];

  /* A talk is a line and up to six answers: r is the right side from top to bottom
     (kind, plain, blunt), l the left side (questions). An answer is [words, next node or action]. */
  const again = (t) => (t.fuel <= 2 ? "Tank’s low. " + (t.fuel === 1 ? "One cell" : t.fuel === 0 ? "Nothing" : "Two cells") + " left." : t.fuel + " cells in the tank.");
  const giants = (t) => T.SYSTEMS.filter((s) => s.id === t.at).flatMap((s) => s.worlds).filter((w) => w.type === "gas" && !t.skimmed.includes(w.id));
  function hint(t) {
    if (t.found) return "We found her. The rest is sightseeing.";
    const left = [["medlar", 1, "the blue sun, Medlar, in the Red Orchard"], ["penny", 2, "the red giant, Old Penny, in Verdigris"], ["metronome", 3, "the pulsar, Metronome, on the Quiet Ladder"]].filter(([, n]) => !t.notes.includes(n));
    const n = T.agree(t.notes).filter((id) => !t.surveyed.includes(id)).length;
    if (left.length === 3) return "I’d start with the swollen one. A red giant, in Verdigris: it is the nearest of the three. Outermost world.";
    if (n === 1) return "Then only one world fits all her notes. Read the panels again: sun, year, weight.";
    return n + " worlds still fit her notes. For the next one I’d try " + left[0][2] + ".";
  }
  const TALKS = {
    hello: { say: () => "Morning, captain. The tank has seven cells, and the bird has been quiet for sixty-one years. Shall we go and find her?",
      r: [["Let’s bring her news from home.", "go"], ["Open the map.", "go"], ["Less talk. Fly.", "blunt0"]], l: [null, ["Investigate", "ask"], null] },
    blunt0: { say: () => "Flying. You’ll have to say where, though. That is rather the whole job.", r: [null, ["Open the map.", "go"], null], l: [null, ["Investigate", "ask"], null] },
    call: { say: (t) => again(t) + (t.found ? " And no hurry at all." : giants(t).length ? " " + giants(t)[0].name + " is right here, if you want to skim it." : " What do you need?"),
      r: [["How are you holding up?", "kind"], ["Carry on.", "bye"], ["Eyes on the road.", "blunt"]], l: [["What would you do?", "hint"], ["Investigate", "ask"], ["Tow us home.", "tow?"]] },
    kind: { say: () => "Sixteen years with this ship and you are the first to ask. Well, thank you. The coffee is bad and the view isn’t.", r: [null, ["Carry on.", "bye"], null], l: [null, ["Investigate", "ask"], null] },
    blunt: { say: () => "There is no road, captain. That is what I like about it.", r: [null, ["Carry on.", "bye"], null], l: [null, null, null] },
    hint: { say: hint, r: [null, ["Thank you.", "bye"], null], l: [null, ["Investigate", "ask"], null] },
    ask: { say: () => "Ask away.", r: [null, ["That’s all.", "back"], null], l: [["Who is the Swallow?", "bird"], ["Where are her buoys?", "buoys"], ["How does the fuel work?", "fuel"]] },
    bird: { say: () => "A probe. Long wings, small voice. My grandmother packed the parachute. Her first note said the sun was small and red, and that it never moved.", r: [null, ["Go on.", "ask"], null], l: [null, null, null] },
    buoys: { say: () => "On the outermost world of three suns: the blue one, the swollen one, and the dead one that ticks. You can read the suns from the map, for free.", r: [null, ["Go on.", "ask"], null], l: [null, null, null] },
    fuel: { say: () => "Far jumps cost more. A survey costs one. Gas giants give three back, so be polite to gas giants.", r: [null, ["Go on.", "ask"], null], l: [null, null, null] },
    "tow?": { say: () => "Back to Vesper, seven cells, and we keep the notes. Sure?", r: [null, ["Not yet.", "bye"], null], l: [null, ["Yes, tow us.", "tow"], null] },
    dry: { say: () => "That was the last cell, and there is no giant here to skim. I’ve called the tug. It’s embarrassing, not dangerous. We keep the notes.",
      r: [["My mistake. Sorry.", "tow"], ["Take us home.", "tow"], ["Tell nobody.", "tow"]], l: [null, null, null] },
    found: { say: () => "There she is. Standing on her feet, wing out, still listening. Orders say bring her in, captain. I’ll do whatever you say.",
      r: [["Let her go on listening.", "end:stay"], ["Bring her home.", "end:home"], ["Take the memory. Leave the rest.", "end:memory"]], l: [null, ["What did she hear?", "heard"], null] },
    heard: { say: () => "Sixty-one years of wind, mostly. And waves. The last page says: ‘It is warm on this side. Somebody should come.’",
      r: [["Let her go on listening.", "end:stay"], ["Bring her home.", "end:home"], ["Take the memory. Leave the rest.", "end:memory"]], l: [null, null, null] },
  };

  const ENDS = {
    stay: ["You leave her where she is, with a new lamp and a clean lens.", "At Port Vesper they put her voice on the radio. It is mostly wind. Nobody switches it off."],
    home: ["She rides home in the hold with her wing folded.", "They hang her over the bakery on the rim, where children ask what she was looking for, and somebody always knows."],
    memory: ["You take a block of memory the size of a loaf and leave the rest to the tide.", "It holds a map of a warm shore. The first forty people leave Port Vesper nine years later, and land beside her."],
  };

  window.TEXTS = { CODEX, TALKS, ENDS };
})();
