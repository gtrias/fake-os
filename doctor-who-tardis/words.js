"use strict";
/* VOLVELLE: the language of the drawings and the evening they are for. No DOM here; test.js reads this file too.
   A drawing says a place and a time with circles: two things, joined (beside) or nested (inside), a bead for the hour, rings for the years. */
const WORDS = (() => {
  const THINGS = ["house", "water", "tree", "hill"], RINGS = 3;
  const SIGN = { house: "a hexagon with a door", water: "three long waves", tree: "a branch with buds", hill: "arches, one over the other" };
  const HOURS = ["midnight", "the small hours", "sunrise", "the morning", "noon", "the afternoon", "sunset", "after dark"];
  const BEAD = ["at the bottom", "low on the left", "on the line at the left", "high on the left", "at the top", "high on the right", "on the line at the right", "low on the right"];
  const AT = ["at midnight", "in the small hours", "at sunrise", "in the morning", "at noon", "in the afternoon", "at sunset", "after dark"];
  const AGO = ["", "fifty years back", "a hundred years back", "a hundred and fifty years back"];

  const draw = (a, rel, b, hour = 4, rings = 0) => ({ a, rel, b, hour, rings });
  const place = (d) => d.rel === "in" ? `${d.a} in ${d.b}` : [d.a, d.b].sort((x, y) => THINGS.indexOf(x) - THINGS.indexOf(y)).join(" by ");
  const PLACES = THINGS.flatMap((a, i) => THINGS.flatMap((b, j) => a === b ? [] : i < j ? [`${a} in ${b}`, `${a} by ${b}`] : [`${a} in ${b}`]));
  const dark = (h) => h === 0 || h === 1 || h === 7;

  /* ---- setting a drawing: every change is one of these ---- */
  const set = {
    hour: (d, by = 1) => { d.hour = (d.hour + by + 8) % 8; },
    rings: (d, by = 1) => { d.rings = (d.rings + by + RINGS + 1) % (RINGS + 1); },
    thing: (d, which, by = 1) => { const other = d[which === "a" ? "b" : "a"]; let i = THINGS.indexOf(d[which]); do i = (i + by + 4) % 4; while (THINGS[i] === other); d[which] = THINGS[i]; },
    knot: (d) => { d.rel = d.rel === "in" ? "by" : "in"; },
    swap: (d) => { [d.a, d.b] = [d.b, d.a]; },
  };

  /* ---- what the visitor can read so far: a word is learnt by going where it leads ---- */
  const learn = (g, d) => { for (const w of [d.a, d.b, d.rel, "hour", ...(d.rings ? ["ring"] : [])]) g.known.add(w); };
  const thing = (g, x, first) => g.known.has(x) ? (x === "water" ? (first ? "Water" : "the water") : `${first ? "A" : "a"} ${x}`) : `${first ? "Something" : "something"} you cannot read yet`;
  const read = (g, d) => {
    if (!g.known.size) return "Signs you cannot read yet.";
    const rel = g.known.has(d.rel) ? (d.rel === "in" ? "inside" : "beside") : "and";
    return `${thing(g, d.a, true)} ${rel} ${thing(g, d.b)}, ${AT[d.hour]}${d.rings ? g.known.has("ring") ? `, ${AGO[d.rings]}` : `, and ${["", "one ring", "two rings", "three rings"][d.rings]}` : ""}.`;
  };
  const describe = (d) => `${SIGN[d.a]} ${d.rel === "in" ? "inside" : "touching"} ${SIGN[d.b]}; ${d.hour === null ? "no bead" : "the bead " + BEAD[d.hour]}; ${["no rings", "one ring", "two rings", "three rings"][d.rings]}`;

  /* ---- the evening ---- */
  const DOOR = draw("house", "by", "water", 6), YARD = draw("house", "by", "tree", null, 1), START = draw("house", "in", "water");
  const STEPS = [
    { goal: "Go where the drawing leads", want: START, slate: START, hours: null,
      ask: "The machine is on, and it still holds the last drawing somebody set. Nobody wrote down what it says." },
    { goal: "Set what the slate shows", want: DOOR, slate: DOOR, hours: [6],
      ask: "The slate has the same two signs, but here the circles touch, and the bead is in another place. Press a circle of the screen to change it, or drag it." },
    { goal: "Find the yard with the pear tree", want: YARD, slate: YARD, hours: [7, 0, 1],
      ask: "One new sign, and one ring. The slate has no bead: “I was only ever home when the lamps were lit.”" },
    { goal: "Take the cutting to Maud", want: DOOR, slate: null, hours: [6, 7],
      ask: "Three buds in a wet cloth. No slate this time: Maud is on the bench beside the house, by the water, now, and the sun is going down." },
    { goal: "The machine is yours", want: null, slate: null, hours: null,
      ask: "Maud has her pear tree. Now it is any two things, touching or one inside the other, at any hour, up to three rings back. Each new place lights a cell of the flower." },
  ];
  /* What happens where the step leads. `then`: the label of the action; `pick`: an answer to give; `give`: the step goes on. */
  const BEATS = [
    [{ say: "Green water, and a house standing in it with its chimney still on. So that is what a small sign inside a large one means: a house, inside the water.", then: "Look at the door" },
     { say: "A slate is screwed to the door. Somebody has scratched a drawing on it, in the signs of this machine.", then: "Take the slate", give: 1 }],
    [{ say: "Circles that touch: a house beside the water. The bead is the sun, and it is going down.", then: "Walk to the bench" },
     { say: "“There you are,” says the woman on the bench. “With you I never know if it is early or late. Maud Pell. I am eighty-one, so do sit down.”", then: "Sit down" },
     { say: "“I was born at Lowmere, in the house you have just been to. They let the water in forty years ago. There was a pear tree in the yard that grew nowhere else. I would like a cutting, while I can still dig.”", then: "Ask her where" },
     { say: "She wipes the slate and draws. “One ring is fifty years, as in a tree. The hour I cannot draw. I was only ever home when the lamps were lit.”", then: "Take the slate", give: 2 }],
    [{ say: "One ring, fifty years. No water here yet: a house beside a pear tree in flower, and a lamp in the window.", then: "Knock" },
     { say: "A woman of thirty-one comes out with the lamp. She does not ask who you are. “A cutting? Who is it for?”", pick: [{ label: "Somebody who misses it", say: "“Then she must have had a good yard,” she says." }, { label: "Somebody you will know", say: "She looks at you for a while. “Then I had better cut it well,” she says." }] },
     { say: "She cuts three buds under a leaf and wraps them in wet cloth. Then she holds out a slate. “And if I ever wanted to thank you? Where would you be?”", pick: [{ draw: START, say: "“Inside the water?” she says. “Nobody has a door there.” She holds out the slate again.", wrong: true }, { draw: DOOR, say: "“Beside the water,” she reads. “There is no water here.” She puts the slate under her arm all the same.", right: true }, { draw: draw("tree", "in", "hill", 4), say: "“A tree in a hill?” she says. “I would never find you.” She holds out the slate again.", wrong: true }] },
     { say: "The cloth is cold and smells of rain. The lamp stays in the yard until you are gone.", then: "Go with the cutting", give: 3 }],
    [{ say: "Maud is on the bench. For her it is still the same evening. She smells the cloth before she opens it.", then: "Wait" },
     { say: "“That slate hung over my stove for ten years,” she says. “When they told us about the water, I screwed it to the door. I thought: they will go there first. They will not know a thing yet.”", then: "Plant it with her" },
     { say: "She has already dug the hole. “It will not bear for seven years, and then I will be eighty-eight,” says Maud. “Come at sunset. You will not need a slate.”", then: "Leave her with her tree", give: 4 }],
  ];

  const OTHER = {
    "house in water": "Water up to the roof. Somebody left the shutters open.",
    "house by water": "A house beside the water, a bench, and nobody on it.",
    "house in tree": "A house deep inside a wood. The path to it is not used much.",
    "house by tree": "A house beside a tree. The door is shut and nobody answers.",
    "house in hill": "A front door and two windows in the side of a hill. The rest of the house is hill.",
    "house by hill": "A house with its back to a hill, out of the wind.",
    "water in house": "A house with water inside: the floor is a pool, and the windows lie on it.",
    "water in tree": "Water inside a wood. Every trunk is there twice.",
    "water by tree": "A tree beside the water, and leaves going round and round.",
    "water in hill": "A lake inside a hill. A drop falls, and you hear it for a long time.",
    "water by hill": "A hill that goes straight down into the water.",
    "tree in house": "A tree inside a house. It was there first, so they built around it.",
    "tree in water": "A tree standing in deep water. Fish sit where the birds sat.",
    "tree in hill": "A tree inside a hill, at the bottom of a hole, and one hour of sun a day.",
    "tree by hill": "One tree beside a hill, bent the way the wind goes.",
    "hill in house": "A hill inside a house: barley up to the beams, and a ladder.",
    "hill in water": "A hill under the water. From above it would be an island that was never finished.",
    "hill in tree": "A low hill inside a wood, with a ring of stones on top. Older than the wood.",
  };
  const BACK = ["", " Fifty years back, and the paint is new.", " A hundred years back. No wires, no engines.", " A hundred and fifty years back. The quiet is different."];

  /* Is this the place and the hour that the step asks for? */
  const same = (d, w) => place(d) === place(w) && d.rings === w.rings;
  const there = (g, d) => { const s = STEPS[g.step]; return !!s.want && same(d, s.want) && (!s.hours || s.hours.includes(d.hour)); };

  const fresh = () => ({ step: 0, beat: -1, reply: "", known: new Set(), found: [], trips: 0, set: { ...START }, at: null, done: false });
  /* Arrive with the drawing that is set. Gives the text of the place. */
  function arrive(g) {
    const d = g.at = { ...g.set }, key = place(d); learn(g, d); g.trips++; g.reply = "";
    const fresh = !g.found.includes(key); if (fresh) g.found.push(key);
    if (there(g, d)) { g.beat = 0; return BEATS[g.step][0].say; }
    g.beat = -1; const near = nearly(g, d); let say = OTHER[key];
    if (g.step === 4 && key === "house by water" && !d.rings) say = dark(d.hour) || d.hour === 6 ? "Maud’s window is lit. By the bench stands a stick with three buds, and a slate tied to it: three leaves, today." : "The bench, the water, and by the wall a stick with three buds. One of them is open.";
    else if (d.rings && key !== "house in water") say += BACK[d.rings];
    if (g.step === 4 && fresh && g.found.length >= 7 && !g.done) { g.done = true; say += " That makes seven places, and seven cells lit."; }
    return near ? near + " " + OTHER[key] : say;
  }
  /* The same place at another hour or age: say what is not right. */
  function nearly(g, d) {
    const s = STEPS[g.step]; if (!s.want || place(d) !== place(s.want)) return "";
    if (d.rings !== s.want.rings) return ["", "The right place, but not now." , "The right place in the wrong year: Maud drew one ring.", "The right place, but Maud is there now, without rings."][g.step];
    return ["", "The right place at the wrong hour: the slate has the bead on the line, at the right.", "The right yard at the wrong hour. Nobody is home, and no lamp is lit.", "The right place at the wrong hour. Maud said sunset."][g.step];
  }
  const beat = (g) => g.beat < 0 ? null : BEATS[g.step][g.beat];
  /* Go on: `n` is the answer when the beat asks for one. Gives what to say, or null when the step has gone on. */
  function next(g, n = 0) {
    const b = beat(g); if (!b) return null;
    if (b.pick) { const p = b.pick[n]; g.reply = p.say; if (p.wrong) return p.say; g.beat++; return p.say + " " + beat(g).say; }
    if (b.give) { g.step = b.give; g.beat = -1; return null; }
    g.beat++; return beat(g).say;
  }
  /* One thing at a time: which circle to change, and why. */
  function hint(g) {
    const s = STEPS[g.step], d = g.set, w = s.want, slate = ["The first drawing", "The slate", "The slate", "Her place"][g.step];
    if (!w) { const left = PLACES.filter((p) => !g.found.includes(p)); return left.length ? { part: "place", say: `You have not been to: ${left[g.trips % left.length].replace(" in ", " inside ").replace(" by ", " beside ")}.` } : { part: "go", say: "You have been to all eighteen places." }; }
    if (there(g, d)) return { part: "go", say: "The drawing is right. Press the flower, or Go." };
    const have = [d.a, d.b], need = [w.a, w.b].filter((x) => !have.includes(x));
    if (need.length) { const out = have[0] !== w.a && have[0] !== w.b ? "a" : "b"; return { part: out === "a" ? "first" : "second", say: `${slate} has a sign that yours has not: ${SIGN[need[0]]}. Press the ${out === "a" ? "left" : "right"} one of the two small circles at the bottom.` }; }
    if (d.rel !== w.rel) return { part: "knot", say: `${slate} has the two circles ${w.rel === "by" ? "side by side, touching" : "one inside the other"}. Press the small circle at the top right, or drag one circle ${w.rel === "by" ? "out of" : "into"} the other.` };
    if (d.rel === "in" && d.a !== w.a) return { part: "place", say: `${slate} has the same circles the other way round. Press the large circle: the one outside goes in.` };
    if (d.rings !== w.rings) return { part: "rings", say: `${slate} has ${["no ring", "one ring"][w.rings]}. Press the oval at the left.` };
    return { part: "hour", say: g.step === 2 ? "“When the lamps were lit”: turn the bead of the top circle under the line." : "The sun goes down at the right: turn the bead of the top circle to the right end of the line." };
  }
  return { THINGS, SIGN, HOURS, BEAD, AT, AGO, RINGS, STEPS, BEATS, OTHER, PLACES, START, DOOR, YARD, draw, place, dark, set, learn, read, describe, fresh, arrive, beat, next, hint, there };
})();
if (typeof module !== "undefined") module.exports = WORDS;
