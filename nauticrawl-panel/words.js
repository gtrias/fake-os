"use strict";
/* Everything the machine and the page say. log: a line on the big glass (kind 0 usual, 1 warning, 2 rare); say: what the hand feels. */
const WORDS = (() => {
  const WIND = { N: "north", NE: "north-east", SE: "south-east", S: "south", SW: "south-west", NW: "north-west" };
  const NOTE = ["The night ferry finds her way by three lamps on the lake bed, down in the drowned village. Mud has put them out. Mudlark can walk there.", "I drove her for thirty years and never wrote down what does what. Touch things. She forgives.", "Orla"];
  /* What a control looks like, for a hand that does not know it; and its label once it is known. */
  const LOOKS = {
    cell: ["Black switch under a violet lamp", "battery"], spark: ["Rocker in a long slot", "engine"], oil: ["Red handle on the upper dial", "oil"], vent: ["Red handle on the lower dial", "steam out"], stride: ["Tall red lever", "walk"],
    scope: ["Switch at the foot of the round glass", "scope"], knock: ["Small blue button", "knock"], look: ["Large blue button", "look round"], left: ["Wheel, left side", "turn"], right: ["Wheel, right side", "turn"],
    up: ["Upper arrow by the yellow glass", "listen to"], down: ["Lower arrow by the yellow glass", "listen to"], light: ["Switch under the big glass", "work light"], hook: ["Knob on the flap", "lamp line"], mug: ["Mug on the rail", "mug"],
    menuup: ["Upper arrow by the right glass", "menu up"], menuok: ["Blue button by the right glass", "choose"], menudown: ["Lower arrow by the right glass", "menu down"], pageleft: ["Left arrow under the left glass", "page"], pageright: ["Right arrow under the left glass", "page"],
    lever0: ["First thin lever", "first quarter"], lever1: ["Second thin lever", "second quarter"], lever2: ["Third thin lever", "third quarter"], lever3: ["Fourth thin lever", "last quarter"],
  };
  const LABEL = { cell: "BATTERY", scope: "SCOPE", oil: "OIL", spark: "ENGINE", wheel: "TURN", stride: "WALK", vent: "STEAM OUT", look: "LOOK", knock: "KNOCK", listen: "LISTEN", hook: "LINE", light: "LIGHT" };
  const KEYS = { left: "←", right: "→", stride: "↑", vent: "↓", look: "L", knock: "K" };
  const paces = (n) => n === 1 ? "one pace" : `${["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] || n} paces`;
  const far = (n) => { const k = Math.max(1, Math.round(n)); return `${k} pace${k === 1 ? "" : "s"}`; };
  const side = (G, angle) => { const d = ((angle - G.way * 60) % 360 + 540) % 360 - 180, a = Math.abs(d); return a < 25 ? "ahead" : a > 155 ? "behind" : a < 65 ? (d > 0 ? "ahead, right" : "ahead, left") : a > 115 ? (d > 0 ? "behind, right" : "behind, left") : d > 0 ? "to the right" : "to the left"; };
  const SIGNS = { a: "a garden gate. shut.", b: "a well, with its bucket.", c: "a cart without wheels.", d: "a bench. it faces nothing now." };
  const wind = (G) => LAKE.WIND[G.way], Cap = (s) => s[0].toUpperCase() + s.slice(1);

  /* event -> { say, log: [[line, kind] ...] } */
  const SAID = {
    "cell.on": (G) => ({ say: "It drops into place with a thud. Somewhere behind the panel, something wakes up.", log: [["good evening.", 0], ["mudlark, kettlewick pier", 0], [`battery ${Math.round(G.charge)} of 10`, 0], ["engine is cold", 1], ...(G.scope ? [] : [["scope is asleep", 1]])] }),
    "cell.off": () => ({ say: "Everything goes dark at once." }), "cell.flat": () => ({ say: "A thud, and nothing. The battery is empty. Switch it off and let it rest a moment." }),
    rested: () => ({ say: "A small tick behind the panel. The battery has rested; there is a little in it again." }),
    dark: () => ({ say: "The battery is empty, and everything goes dark. Switch it off and let it rest a moment." }), low: (G) => ({ say: "The lights turn amber. The battery is nearly empty, and only the engine fills it.", log: [[`battery ${Math.round(G.charge)} of 10`, 1]] }),
    "scope.on": () => ({ say: "The round glass lights up. The white dot is you. Bright is what she sees; black is rock, or not seen yet.", log: [["scope awake", 0], ["three lamps, all dark", 2]] }), "scope.off": () => ({ say: "The round glass goes dark.", log: [["scope asleep", 0]] }), "scope.dead": () => ({ say: "It clicks. Nothing lights up. The whole panel is dead." }),
    "oil.pour": (G) => ({ say: "Something thick runs down a pipe, and the needle of the upper dial rises.", log: [[`oil ${Math.round(G.oil)}%`, 0]] }), "oil.over": () => ({ say: "It gurgles and runs over into the tray. The tank is full.", log: [["oil tank full", 1]] }), "oil.low": () => ({ log: [["oil is low", 1]] }), "oil.out": () => ({ say: "The engine coughs and stops. The tank is dry.", log: [["oil tank dry", 1], ["engine stopped", 1]] }),
    "spark.dry": () => ({ say: "A dry click. No spark: the panel has no power." }), "spark.cough": () => ({ say: "It turns, coughs and stops. There is nothing in there to burn.", log: [["no oil. no fire.", 1]] }),
    "spark.on": () => ({ say: "A bang below your feet, then a slow, even beat. The floor trembles. The line of light around the scope grows: steam.", log: [["engine started", 0], ["steam rising", 0]] }), "spark.off": () => ({ say: "The beat slows down and stops.", log: [["engine stopped", 0]] }),
    "stride.cold": (G) => ({ say: G.steam > 5 ? "She lifts a leg a little and sets it down. The steam is gone, and the engine is off." : "The lever moves, but no leg does. There is no steam behind it.", log: [["no steam in the legs", 1]] }), "stride.soon": () => ({ say: "Not enough steam yet. A moment." }), "turn.cold": () => ({ say: "The wheel is heavy and does not give. There is no steam behind it.", log: [["no steam in the wheel", 1]] }),
    "stride.hot": () => ({ say: "She will not move: she is far too hot. That steam has to go somewhere.", log: [["too hot to walk", 1]] }), "stride.wait": () => ({ say: "Stand still. She is right above you." }),
    "stride.rock": () => ({ say: "The foot knocks against stone. No way through here.", log: [["stone ahead", 1]] }), "stride.soft": () => ({ say: "The foot meets something soft. It is big, and it is fast asleep.", log: [["something soft. it breathes.", 2]] }),
    step: (G, e) => ({ say: e.sign in SIGNS ? `One pace ${WIND[wind(G)]}. Down there: ${SIGNS[e.sign]}` : `One pace ${WIND[wind(G)]}.`, log: e.sign in SIGNS ? [[SIGNS[e.sign], 0]] : [] }), breath: () => ({ say: "A pace, and a mark on the scope that is no lamp. It does not move.", log: [["something breathes nearby", 2]] }),
    turn: (G, e) => ({ say: `The machine turns ${e.d < 0 ? "left" : "right"}, and the lake turns on the scope. She faces ${WIND[wind(G)]}.` }),
    arrive: (G, e) => ({ say: `The ${e.lamp.name} lamp stands right in front of the window, black with mud. A knob on the flap below the big glass begins to glow.`, log: [[`${e.lamp.name} lamp. dark.`, 2]] }), "arrive.lit": (G, e) => ({ say: `The ${e.lamp.name} lamp burns. The mud shines gold.`, log: [[`${e.lamp.name} lamp. it burns.`, 0]] }),
    vent: (G, e) => ({ say: "White steam roars out into the water, and the lower needle falls.", log: [["steam let out", 0]] }), "vent.none": () => ({ say: "A sigh, and no more. There is nothing to let out." }), warm: () => ({ log: [["she is getting hot", 1]] }), hot: () => ({ say: "Red light everywhere. She is too hot, and stops.", log: [["too hot. legs locked.", 1]] }), cool: () => ({ log: [["cool enough to walk", 0]] }),
    look: (G) => ({ say: G.engine ? "The beam goes all the way round once." : "The beam goes all the way round once. It costs a bar of the battery.", log: [["looked all round", 0]] }), "look.blind": () => ({ say: "It lights up under your finger, and nothing follows. The round glass is dark." }),
    knock: (G, e) => ({ say: e.lamp.lit ? `A hammer strikes the hull. The ${e.lamp.name} lamp hums back.` : `A hammer strikes the hull. The ${e.lamp.name} lamp hums back, ${side(G, e.angle)}.`, log: [[`${e.lamp.name}: ${e.far < .5 ? "right here" : far(e.far) + " off"}`, 0]] }), "knock.dead": () => ({ say: "The button does not light up. No power." }),
    eel: () => ({ say: "An eye opens, as big as a plate. The old eel shakes off the mud, swims once around you, and comes along.", log: [["the old eel wakes", 2], ["she comes along", 2]] }),
    listen: (G, e) => ({ say: `The yellow glass hums: the ${e.lamp.name} lamp. ${e.lamp.lit ? "It burns." : e.far < .5 ? "It is right here." : `The yellow line points to it, ${side(G, e.angle)}.`}` }), "listen.dead": () => ({ say: "The yellow glass stays dark. No power." }),
    "hook.dead": () => ({ say: "The knob turns freely. No power." }), "hook.none": () => ({ say: "The flap is shut, and stays shut. It has something to do with a lamp, and there is none here." }), "hook.lit": () => ({ say: "This lamp burns already." }),
    hook: (G, e) => ({ say: "The flap drops open: four thin levers. The big glass shows the hum of the lamp, and yours. Make yours the same.", log: [[`line on ${e.lamp.name} lamp`, 0]] }), unhook: () => ({ say: "The line comes loose, and the flap shuts.", log: [["line off", 0]] }),
    lever: (G, e) => ({ say: e.right ? "A quarter of the hum falls into step." : "The hum bends." }), "lever.shut": () => ({ say: "The flap is shut. The lever is behind it." }),
    lit: (G, e) => ({ say: `Both hums are one. The mud falls off, and the ${e.lamp.name} lamp burns. ${e.left === 2 ? "Two are still dark." : e.left === 1 ? "One is still dark." : "That was the last one."}`, log: [[`${e.lamp.name} lamp burns`, 2], ...(e.left ? [[`${e.left === 2 ? "two lamps" : "one lamp"} to go`, 0]] : [["three lamps burn", 0]])] }),
    "light.on": () => ({ say: "A lamp behind your shoulder. Now you can see what you are doing." }), "light.off": () => ({ say: "Dark again, and the glasses are brighter for it." }), mug: () => ({ say: "Cold tea. The rim says: ORLA'S. HANDS OFF." }),
    ferry: () => ({ say: "Something large comes slowly over you, all its windows lit. The ferry.", log: [["something large, above", 2], ["it is the ferry", 0]] }), end: () => ({ say: "The ferry is through. A bell rings twice, up there in the air: that is for you.", log: [["the ferry is through", 0], ["good night, mudlark", 0]] }),
    label: () => ({}),
  };
  const said = (G, e) => SAID[e.what] ? SAID[e.what](G, e) : {};

  /* The hint: control and reason. */
  const HINT = {
    cell: "Nothing here has power. There is a black switch at the top left, under a small violet lamp.", rest: "The battery is empty. Switch it off, and give it a moment.", resting: "The battery is resting. A moment.", scope: "The round glass is still dark. It has a switch at its foot, on the left.", oil: "The upper of the two big dials is nearly at zero. There is a red handle on it.", spark: "There is oil now, and nothing burns it. Try the rocker in the long slot, top left.",
    vent: "The lower big dial is far in the red. There is a handle on it.", steam: "The line of light around the scope is steam. Let it grow a little.", ferry: "You are done. Stand still and look up.", eel: "Someone sleeps in the way. A knock is polite: the small blue button.", hook: "You are at the lamp. The knob on the flap glows, below the big glass.", end: "All three lamps burn. You can walk another night.",
  };
  const hint = (G, a) => {
    if (a.why === "lever") return `Look at the ${["first", "second", "third", "last"][a.i]} quarter of the hum. Yours is too ${a.up ? "low" : "high"}: move the ${["first", "second", "third", "fourth"][a.i]} thin lever ${a.up ? "up" : "down"}.`;
    if (a.why === "turn") return `The ${a.lamp.name} lamp is ${paces(a.paces)} away on foot. First turn the wheel to the ${a.id}.`;
    if (a.why === "stride") return `The way to the ${a.lamp.name} lamp goes straight ahead, ${paces(a.paces)} on foot. The tall red lever walks.`;
    return HINT[a.why];
  };
  const MENU = { title: "mudlark", items: [["lamps", "lamps"], ["labels", "labels"], ["the village", "village"], ["orla", "orla"]] };
  const PAGE = {
    lamps: (G) => ["lamps", G.lamps.map((l) => `${l.name}: ${l.lit ? "burns" : "dark"}`)], labels: (G) => ["labels", [`${G.labels.size} of 12 written`, "", ...(G.labels.size < 12 ? ["what you touch and", "understand gets one"] : ["now there is a", "manual"])]],
    village: () => ["the village", ["underhallow. mill,", "chapel, inn, forty", "roofs. under water", "since the dam.", "the ferry still calls", "it a stop."]], orla: () => ["orla", ["orla fenn, thirty", "years at this wheel.", "bad knee now, up on", "the pier with a lantern", "and a radio."]],
  };
  return { NOTE, LOOKS, LABEL, KEYS, said, hint, side, paces, far, Cap, MENU, PAGE, SIGNS, SAID, HINT };
})();
if (typeof module !== "undefined") module.exports = WORDS;
