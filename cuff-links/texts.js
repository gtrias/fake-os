/* FOOTPATH — places, people, errands and things. Everything here is the tribute's own. */
"use strict";

const TEXTS = (() => {
  /* Boxes of a place: [east, south, width, depth, height] in metres, from its middle. */
  const places = [
    { id: "home", name: "Larch House", short: "Larch", x: 1920, y: 1010, turn: .5, yard: 90, boxes: [[-14, -10, 34, 14, 9], [16, 8, 12, 26, 7], [-20, 14, 12, 10, 5]], icon: "house", who: "bram" },
    { id: "school", name: "Wren School", short: "Wren", x: 2320, y: 1500, turn: -.3, yard: 80, boxes: [[0, -8, 44, 12, 8], [-16, 8, 12, 16, 6]], icon: "bell", who: "ona" },
    { id: "orchard", name: "Tallow Orchard", short: "Tallow", x: 1010, y: 420, turn: .2, yard: 100, boxes: [[-24, 0, 20, 14, 7], [10, -14, 14, 10, 5], [14, 14, 26, 8, 4]], icon: "tree", who: "teo" },
    { id: "hut", name: "Notch Hut", short: "Notch", x: 1060, y: 1240, turn: .9, yard: 50, boxes: [[0, 0, 18, 12, 7]], icon: "roof", who: "ines" },
  ];
  const cairns = [{ id: "ford", x: 2120, y: 1330 }, { id: "saddle", x: 1500, y: 800 }, { id: "scree", x: 1420, y: 1110 }];

  const people = {
    bram: { name: "Bram Tollan", job: "Keeps the shelf", hair: "short", beard: true, cap: true, says: "Three things for three houses. None of them can wait for the road." },
    ona: { name: "Ona Pell", job: "Teacher", hair: "bun", glasses: true, thanks: "The lamps are lit. We read until late." },
    teo: { name: "Teo Brandt", job: "Beekeeper", hair: "curly", beard: true, thanks: "They woke up at noon, all of them. Listen." },
    ines: { name: "Ines Corvo", job: "Keeps the notch", hair: "long", thanks: "It strikes again. They hear it on both sides." },
  };

  /* kg; size S, M or L; frail things suffer under weight; level things suffer on a swinging back. */
  const things = {
    glass: { name: "Lamp glass", kg: 3.2, size: "S", frail: true, art: "glass", about: "Six chimneys in straw. Nothing heavy may lie on them." },
    slates: { name: "Slates and chalk", kg: 8.5, size: "M", art: "slates", about: "Twenty slates in a crate. They do not mind a knock." },
    letters: { name: "Letters", kg: .6, size: "S", art: "letters", about: "A winter of post. Nobody asked for it, everybody waits for it." },
    wood: { name: "Dry firewood", kg: 12, size: "L", art: "wood", about: "For the stove of the classroom. Heavy, and welcome." },
    hive: { name: "Hive, asleep", kg: 13.5, size: "L", frail: true, level: true, art: "hive", about: "It must stay level, or they wake. The hands are best." },
    sugar: { name: "Sugar", kg: 5, size: "S", art: "sugar", about: "Their food until the first flowers." },
    wax: { name: "Grafting wax", kg: 1.2, size: "S", art: "wax", about: "Two tins. It was not on the list." },
    screw: { name: "Cider press screw", kg: 9, size: "M", art: "screw", about: "Oak and iron. The old one broke in autumn." },
    clock: { name: "Clock movement", kg: 11, size: "M", frail: true, art: "clock", about: "Brass, 1911. A fall would bend the wheels." },
    weights: { name: "Clock weights", kg: 15, size: "M", art: "weights", about: "Two pieces of iron. Low on the back, they help the balance." },
    oil: { name: "Clock oil", kg: 1, size: "S", art: "oil", about: "One small bottle, enough for ten winters." },
    blankets: { name: "Wool blankets", kg: 4.5, size: "M", art: "blankets", about: "For whoever gets caught up there by the snow." },
    waders: { name: "Waders", kg: 1.8, size: "S", tool: true, art: "waders", about: "Deep streams take less breath and no longer reach the load." },
    ladder: { name: "Folding ladder", kg: 5.5, size: "M", tool: true, art: "ladder", about: "Lies across a stream or up a step. It comes back with you." },
    rope: { name: "Rope", kg: 2.6, size: "S", tool: true, art: "rope", about: "Steep ground, up or down, without a slip." },
  };
  const tools = ["waders", "ladder", "rope"];

  const errands = [
    { id: 1, name: "Glass for the school", to: "school", must: ["glass", "slates"], extra: ["letters", "wood"], tag: "One thing breaks", why: "The lamps of Wren School broke in the storm. There is a river in between." },
    { id: 2, name: "A hive, asleep", to: "orchard", must: ["hive", "sugar"], extra: ["wax", "screw"], tag: "Must stay level", why: "The range stands between here and the orchard. Carry the hive as if it were soup." },
    { id: 3, name: "The clock goes up", to: "hut", must: ["clock", "weights"], extra: ["oil", "blankets"], tag: "Heavy, and one thing breaks", why: "The hut has been without its hour for a year. It is all uphill." },
  ];

  const slots = [
    { id: "back", name: "On the back", icon: "back" },
    { id: "left", name: "Left side", icon: "left" },
    { id: "right", name: "Right side", icon: "right" },
    { id: "hands", name: "In the hands", icon: "hands" },
    { id: "shelf", name: "Stays on the shelf", icon: "shelf" },
  ];

  /* A decision on the way. The rules add the cost of each answer. */
  const events = {
    ford: { title: "Water across the path", text: (e) => `${e.deep.toFixed(1)} m deep, cold, and as wide as a room.` },
    climb: { title: "Steep ground ahead", text: (e) => `${Math.round(Math.atan(e.steep) * 57.3)}° for the next ${Math.round(e.length / 5) * 5} metres${e.fall ? ", downhill" : ""}.` },
    gust: { title: "Wind", text: () => "A gust gets under the load and pulls." },
    cairn: { title: "A cairn", text: () => "Somebody left it for whoever comes next." },
    tired: { title: "Out of breath", text: () => "Your legs ask for a stop." },
  };
  const answers = {
    wade: "Wade straight across", shallows: "Look for the shallows", span: "Lay the ladder across",
    straight: "Straight on", zigzag: "Go in zigzag", rope: "Use the rope", steps: "Set up the ladder",
    grip: "Grip both straps", kneel: "Kneel until it passes", walk: "Keep walking",
    stone: "Add a stone", pass: "Walk past", rest: "Rest ten minutes", on: "Go on",
  };

  /* Best first. Every report ends in a good word; nobody is told off. */
  const seals = [[88, "Feather"], [70, "Steady"], [45, "Whole"], [0, "Here"]];
  const ranks = [[24, "Old legs"], [16, "Knows the wind"], [8, "Reads the ground"], [1, "First steps"], [0, "New here"]];

  return { places, cairns, people, things, tools, errands, slots, events, answers, seals, ranks, region: "Hollow Reach", link: "footpath 0.9  wrist link steady" };
})();
if (typeof module !== "undefined") module.exports = TEXTS;
