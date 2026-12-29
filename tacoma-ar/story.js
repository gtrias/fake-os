"use strict";
/* PETJADA, the recording: four people and a helper in a house with a lamp, two minutes of one evening.
   Data only: who is where at each second, what is said, what is on each desktop. Own people, place and texts.
   Plan in metres: x to the east, y to the north. Angles in degrees, 0 = north, 90 = east. */
const STORY = (() => {
  const END = 120, OUT = 78, NIGHTS = 9;

  /* tint = the light of the figure, edge = the border of the label, veil = the colour of the desktop */
  const PEOPLE = {
    bruna: { name: "Bruna Oller", job: "Head Keeper", tint: "#f7f07c", edge: "#c0c070", veil: "#a0a044", tall: 1.76, wide: 1.04, hair: 1.06 },
    teo: { name: "Teo Marsal", job: "Mechanic", tint: "#ee4a44", edge: "#c07070", veil: "#963038", tall: 1.72, wide: 1.0, hair: .94 },
    ada: { name: "Ada Renn", job: "Radio", tint: "#b04ade", edge: "#a070c0", veil: "#6c3c9c", tall: 1.7, wide: 1.06, hair: 1.12 },
    jon: { name: "Jon Vila", job: "Cook", tint: "#5ee268", edge: "#70c080", veil: "#3c8a4c", tall: 1.8, wide: 1.1, hair: 1.0 },
  };
  const IDS = Object.keys(PEOPLE), HELPER = { name: "Sereno", job: "Voice of the House", edge: "#70c8b8" };

  /* ---- where they are. at(t, x, y, angle, pose) stands; go(t, [x, y] ...) walks, and gives the time of arrival ---- */
  const PACE = 1.35;
  function track(x, y, a, pose) {
    const keys = [{ t: 0, x, y, a, pose }];
    const me = {
      keys, get last() { return keys.at(-1); },
      be(t, a, pose) { const k = me.last; if (t < k.t) throw new Error(`track: ${t} is before ${k.t}`); keys.push({ ...k, t, a, pose, walk: false }); return me; },
      go(t, a, pose, ...way) {
        const k = me.last; if (t < k.t) throw new Error(`track: ${t} is before ${k.t}`);
        keys.push({ ...k, t, walk: false });
        for (const [x, y] of way) { const p = me.last, d = Math.hypot(x - p.x, y - p.y); keys.push({ t: p.t + d / PACE, x, y, a: Math.atan2(x - p.x, y - p.y) * 180 / Math.PI, pose: "rest", walk: true }); }
        Object.assign(me.last, { a, pose }); return me;
      },
    };
    return me;
  }
  const TRACKS = {
    bruna: track(-8.6, 2.4, 78, "hip").be(17, 25, "open").be(21.6, 60, "hip")
      .go(25.6, 95, "read", [-8.9, 1.35], [-3.2, 1.6], [-1.7, 3.3], [-1.6, 4.5]).go(40, 20, "rest", [-1.1, 5.0]).be(50.6, 70, "open").be(54.4, 70, "rest")
      .go(58.1, 100, "rest", [2.7, 3.2], [4.4, 3.2], [5.2, 4.9], [8.3, 5.1]).be(75.6, 90, "reach").be(79, 90, "rest").be(86.8, 300, "open").be(91.2, 250, "rest")
      .go(98.6, 12, "open", [5.2, 4.9], [4.4, 3.2], [2.4, 3.2], [-.83, 4.65]),
    teo: track(-8.95, 5.5, 95, "sit").be(13, 120, "sitopen").be(16.8, 110, "sit")
      .go(26.4, 270, "rest", [-8.9, 4.5], [-5.2, 4.4], [-5.0, 1.8], [-2.8, 1.7], [-.3, 5.2], [-.3, 6.9], [-.7, 8.8], [-2.5, 9.4]).be(45.2, 270, "reach").be(49.6, 240, "hold")
      .be(66.6, 80, "hold").be(83.4, 85, "show").be(87.4, 80, "hold").go(103.6, 176, "cross", [-.7, 8.6], [-.51, 7.55]),
    ada: track(-6.85, 5.4, 268, "sit").be(5, 250, "sitopen").be(8.6, 250, "sit")
      .go(25.8, 90, "read", [-6.5, 4.5], [-5.2, 4.4], [-4.9, 1.8], [-2.8, 1.7], [.3, 5.2], [.3, 6.9], [2.95, 8.6]).go(42.4, 262, "rest", [.4, 6.9], [.1, 5.1])
      .go(58, 90, "read", [.4, 6.9], [2.95, 8.6]).be(62, 95, "reach").be(66.2, 90, "read").be(87.4, 268, "open").be(91.2, 268, "rest").be(97.4, 90, "read").go(103.4, 350, "rest", [.6, 7.4], [.24, 6.55]),
    jon: track(-6.65, 3.75, 235, "both").be(4.8, 240, "rest").be(8.8, 235, "both").be(12.8, 270, "cross").be(25, 260, "rest").be(35, 268, "read")
      .go(60.6, 88, "reach", [-5.2, 4.0], [-5.0, 1.8], [-2.6, 1.7], [2.3, 3.1]).go(70.8, 285, "both", [0, 5.4], [0, 7.4], [.32, 8.55]).be(81.2, 285, "show").be(83.4, 285, "rest").be(103, 25, "cross").be(113.6, 188, "both"),
  };
  /* the helper floats: [time, x, y, height] */
  const FLOAT = [[0, -7.9, 2.0, 2.24], [52, -7.9, 2.0, 2.24], [55.5, -4.6, 1.75, 2.1], [57.5, -2.4, 1.9, 2.1], [60.5, 2.2, 3.2, 2.1], [63, 5.9, 4.5, 2.2], [99, 5.9, 4.5, 2.2], [102, 2.4, 3.2, 2.1], [105, 1.6, 4.4, 2.15], [END, 1.6, 4.4, 2.15]];

  /* ---- what is said: [id, who, room, from, to, text, fact] ---- */
  const LINES = [
    ["k1", "jon", "kitchen", .8, 4.6, "Forty-one thrushes on the balcony this morning. All of them dead.", "birds"],
    ["k2", "ada", "kitchen", 5, 8.4, "It's October. They fly at night, and the lamp pulls them in.", "birds"],
    ["k3", "jon", "kitchen", 8.8, 12.6, "Then turn it off. A quarter of an hour, and they find their way.", "birds"],
    ["k4", "teo", "kitchen", 13, 16.8, "I'd be glad. Its bearing runs hot. I need it still for ten minutes.", "bearing"],
    ["k5", "bruna", "kitchen", 17.2, 21.4, "That lamp hasn't been dark in ninety years. Not for a bird, not for a bearing."],
    ["k6", "teo", "kitchen", 21.8, 23.8, "Then one night it stops by itself.", "bearing"],
    ["k7", "bruna", "kitchen", 24.2, 25.4, "Not tonight. Eat."],
    ["k8", "jon", "kitchen", 35, 37.2, "How many tonight, Sereno?"],
    ["k9", "sereno", "kitchen", 37.6, 42, "Sixty-one have hit the glass since dusk. One every nine seconds.", "birds"],
    ["k10", "jon", "kitchen", 42.4, 44.8, "If she won't do it, I will."],
    ["k11", "sereno", "kitchen", 45.2, 49.4, "The lever is in the lamp room. I would have to write your name."],
    ["k12", "jon", "kitchen", 49.8, 51.2, "Write it, then."],
    ["h1", "bruna", "hall", 40.6, 42.2, "Ada. A word."],
    ["h2", "bruna", "hall", 46, 48, "Who is at sea tonight?"],
    ["h3", "ada", "hall", 48.3, 50.4, "Only the mail boat. Eight miles out.", "boat"],
    ["h4", "bruna", "hall", 50.7, 54.2, "Ask them to stay there for a quarter of an hour. Tell them fog.", "boat"],
    ["h5", "ada", "hall", 54.5, 56, "There is no fog."],
    ["h6", "bruna", "hall", 56.3, 57.9, "Tell them fog.", "boat"],
    ["w1", "teo", "workshop", 41, 44.8, "Ten minutes cold, and that bearing runs ten more years.", "bearing"],
    ["w2", "teo", "workshop", 45.4, 49.4, "One fuse out, and they'd blame the old wires.", "fuse"],
    ["w3", "ada", "workshop", 62, 66.2, "Mail boat, this is the light. Stay where you are till nine. We have fog.", "boat"],
    ["w4", "teo", "workshop", 66.6, 69, "Fog? I can see the harbour from here.", "boat"],
    ["w5", "ada", "workshop", 69.4, 71, "Then don't look."],
    ["h7", "jon", "hall", 69, 70.6, "The key. Where is the key?"],
    ["w6", "jon", "workshop", 75.8, 77.7, "Teo! The key of the lamp room is gone."],
    ["w7", "teo", "workshop", 78.8, 81, "And now the lamp is gone, too.", "others"],
    ["w8", "jon", "workshop", 81.4, 83.2, "You pulled the fuse.", "fuse"],
    ["w9", "teo", "workshop", 83.6, 87, "The fuse is here, in my hand. Look. It wasn't me.", "fuse others"],
    ["w10", "ada", "workshop", 87.4, 91.2, "Sit down, both of you. An old lamp, an old fuse. It happens.", "fuse"],
    ["w11", "jon", "workshop", 92, 94.4, "You don't look surprised, Ada."],
    ["w12", "ada", "workshop", 94.8, 97.2, "I'm on the radio. I'm never surprised."],
    ["l1", "sereno", "lamp", 64.4, 67, "Keeper. The key is in your hand."],
    ["l2", "bruna", "lamp", 67.4, 69.4, "How many are out there now?", "birds"],
    ["l3", "sereno", "lamp", 69.8, 73, "Hundreds. They go round the light and can't leave it.", "birds"],
    ["l4", "bruna", "lamp", 73.4, 76.2, "Ninety years. Forgive me, old thing."],
    ["l5", "sereno", "lamp", 79.4, 81.6, "The lamp is out. What do I write?", "lever"],
    ["l6", "bruna", "lamp", 82, 83.6, "Write: a fuse.", "lever"],
    ["l7", "sereno", "lamp", 84, 86.4, "It was not a fuse. It was you.", "lever"],
    ["l8", "bruna", "lamp", 86.8, 91, "The office reads the log. It doesn't read the birds. A fuse.", "lever"],
    ["l9", "sereno", "lamp", 91.4, 95.4, "A fuse. Nothing has hit the glass for ten seconds. They are leaving.", "birds"],
    ["l10", "bruna", "lamp", 95.8, 98.4, "Eleven minutes. Then we light it again."],
    ["f1", "bruna", "hall", 107, 109, "It's a fuse. Nobody goes up.", "fuse"],
    ["f2", "teo", "workshop", 109.3, 111.3, "I change a fuse in two minutes.", "fuse"],
    ["f3", "bruna", "hall", 111.8, 113.8, "Tonight it takes you eleven."],
    ["f4", "jon", "workshop", 114.2, 115.6, "And the birds?", "birds"],
    ["f5", "bruna", "hall", 115.9, 118.9, "What birds? Finish your supper."],
  ].map(([id, who, room, from, to, text, fact]) => ({ id, who, room, from, to, text, fact }));

  /* conversations: what the round map counts, and where it can take the visitor */
  const TALKS = [["supper", "kitchen", "k1", "k7"], ["count", "kitchen", "k8", "k12"], ["fog", "hall", "h1", "h6"], ["wires", "workshop", "w1", "w2"], ["radio", "workshop", "w3", "w5"], ["key", "hall", "h7", "h7"], ["blame", "workshop", "w6", "w12"], ["lamp", "lamp", "l1", "l10"], ["end", "workshop", "f1", "f5"]]
    .map(([id, room, a, b]) => { const lines = LINES.slice(LINES.findIndex((l) => l.id === a), LINES.findIndex((l) => l.id === b) + 1); return { id, room, lines, from: lines[0].from, to: lines.at(-1).to }; });

  /* ---- desktops. #…# is a damaged piece; the length stays, the letters do not ---- */
  const DESKS = {
    bruna: { from: 33.8, to: 45, files: [
      { icon: "mail", face: "office", from: "FROM: Harbour Office", head: "re: Dark minutes", fact: "office", body: ["Keeper Oller,", "The log of March shows four dark minutes. #We do not discuss the reasons.# The keeper answers for every dark minute with her post.", "Faults of the machine do not count.", "#Yours, the second floor#"] },
      { icon: "broken" },
      { icon: "page", face: "bruna", from: "TO: Harbour Office", head: "NOT SENT", fact: "birds", body: ["For the third October I ask you for one dark quarter of an hour, on the nights when the thrushes pass.", "#Your last answer had nine words.# I can count them from the balcony. You can't.", "#Bruna Oller, keeper#"] },
      { icon: "broken" },
    ] },
    teo: { from: 50, to: 66, files: [
      { icon: "page", face: "teo", from: "WORK SHEET", head: "Bearing of the lens", fact: "bearing", body: ["Heat tonight: 61 degrees. Limit: 55.", "Needs: grease, #two hands# and ten minutes standing still.", "Asked the keeper: Monday, Tuesday, #Wednesday, Wednesday again#, tonight."] },
      { icon: "chat", face: "store", head: "Message with: Stores", fact: "bearing", chat: [["store", "Your bearing goes on the spring boat."], ["teo", "It's October. Can the lamp stop for ten minutes?"], ["store", "#No, and nobody here will# write that down."], ["teo", "Then I'll ask the bearing."]] },
      { icon: "broken" }, { icon: "broken" },
    ] },
    ada: { from: 72, to: 100, files: [
      { icon: "broken" },
      { icon: "page", face: "ada", from: "RADIO LOG", head: "Tonight", fact: "boat", body: ["20:02  Weather: clear, no wind.", "20:29  Mail boat asked to wait till nine. Reason given: fog. Asked by: #Bruna O.#", "20:41  Lamp out. #Nothing to add.#"] },
      { icon: "chat", face: "boat", head: "Message with: Mail boat", fact: "birds", chat: [["boat", "Fog? I can count your windows from here."], ["ada", "You'll see the lamp go, too. #Please# don't call it in."], ["boat", "Birds again?"], ["ada", "Birds again. #Thank you.#"]] },
      { icon: "broken" },
    ] },
    jon: { from: 36, to: 60, files: [
      { icon: "page", face: "jon", from: "THE BALCONY", head: "Birds in the morning", fact: "birds", body: ["Monday 38", "Tuesday 44", "Wednesday 0. #The lamp had a fault# in the night, eleven minutes.", "Thursday 41", "#Eleven minutes!#"] },
      { icon: "mail", face: "jon", from: "TO: Bruna", head: "NOT SENT", body: ["You said no in front of all of us.", "#I have known you for nine winters.# What do you say when nobody is there?"] },
      { icon: "broken" }, { icon: "broken" },
    ] },
  };

  /* ---- the panels of the helper ---- */
  const ALERT = { x: 1.95, y: 5.1, a: 208, h: 1.52, wide: .96, from: 80, fuse: 91 };
  const CHART = { x: 5.0, y: 5.75, a: 168, h: 1.5, wide: 1.05, from: 56, tabs: [
    { name: "LAMP", unit: ["FULL", "HALF", "OUT"], points: [[0, .96], [.67, .96], [.685, .02], [.87, .02], [.885, .96], [1, .96]], say: "The lamp: full all evening, out at 20:41, back at 20:52." },
    { name: "HEAT OF THE BEARING", unit: ["61", "55", "20"], points: [[0, .62], [.3, .72], [.67, .9], [.72, .66], [.87, .4], [1, .56]], say: "Heat of the bearing: 61 degrees, and lower after 20:41." },
    { name: "BIRDS ON THE GLASS", unit: ["9", "4", "0"], points: [[0, .1], [.2, .34], [.45, .55], [.67, .92], [.7, .3], [.73, .01], [1, .01]], say: "Birds on the glass: more and more until 20:41, then none." },
  ] };

  /* ---- the report ---- */
  const WHO = [["bruna", "Bruna"], ["teo", "Teo"], ["ada", "Ada"], ["jon", "Jon"], ["nobody", "Nobody. It failed"]];
  const WHY = [["birds", "To let the birds go"], ["bearing", "To mend the bearing"], ["fuse", "A fuse blew"], ["boat", "Because of the mail boat"]];
  const WRONG = {
    teo: "At 01:18 Teo was in the workshop with the fuse in his hand, and the lamp went out all the same.",
    ada: "At 01:18 Ada was at the radio, in the workshop.",
    jon: "At 01:18 Jon was in the workshop, asking for the key.",
    nobody: "The fuse is whole. A hand did this.",
    reason: "The hand is right. The reason is not: look at what stopped when the lamp stopped.",
    others: "The office will ask where the other three were at 01:18. Go back and find them.",
    witness: "It may be so, but you have not seen it. Be in the lamp room before 01:18.",
  };
  const ENDS = {
    truth: ["THE KEEPER. FOR THE BIRDS.", "The office reads it twice. In spring a new line comes for the book of rules: on the nights when the thrushes pass, the lamp may rest for a quarter of an hour. It has no signature. The keeper has a new post, on a rock without birds."],
    fuse: ["A FUSE.", "The office files it without reading it. Next October the lamp has a fault again, eleven minutes, on a clear night. Nobody on the balcony has anything to count."],
  };
  return { END, OUT, NIGHTS, PEOPLE, IDS, HELPER, TRACKS, FLOAT, LINES, TALKS, DESKS, ALERT, CHART, WHO, WHY, WRONG, ENDS };
})();
if (typeof module !== "undefined") module.exports = STORY; else window.STORY = STORY;
