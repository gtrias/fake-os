"use strict";
/* Everything that COAX and the page say. People, places and guests are the tribute's own. */
const THINGS = {
  toaster: {
    the: "the toaster", from: "Mrs. Okafor-Lindt, no. 9", tag: "Toast lands on top of the wardrobe. The wardrobe is upstairs.",
    out: "It is out. It is called Crumb, and it says the lever startled it first.",
    homes: [["A bread bin", "Crumb guards the rolls. Nobody has had the heel of the loaf since."], ["A music box", "The waltz now ends in a small jump. Mrs. Okafor-Lindt waits for it."], ["An umbrella stand", "Umbrellas open by themselves, but only when it rains. No complaints."]],
  },
  pot: {
    the: "the coffee pot", from: "Mr. Pell, night baker", tag: "Hums at three in the morning. In tune, but it does not know the second verse.",
    out: "It is out. It is called Simmer. It asks how the second verse goes.",
    homes: [["A hot-water bottle", "Mr. Pell has warm feet, and Simmer has the second verse."], ["An old accordion", "It breathes in its sleep. The bakery opens to a slow C major."], ["A watering can", "Every evening the ferns lean a little towards the can."]],
  },
  clock: {
    the: "the mantel clock", from: "The Harrow sisters, both past seventy", tag: "Stops when one of us cries, and starts when we are done. We do not want it mended. We want to know who to thank.",
    out: "It came by itself. It is called Quarter, and it did not know that anybody had noticed.",
    homes: [["Back in the clock", "On Sunday the clock stopped for eleven minutes. Both sisters sat down with it."], ["A coat pocket", "On the coldest day of the week, both sisters say the same coat was the warm one."], ["The shop window", "People stop at the window now. Most of them do not know why they feel better."]],
  },
};
const SAYS = {
  off: "Three things are on the bench, and somebody small lives in each. They are shy. COAX gets them out, if you are gentle.",
  warm: "Warming up. One moment.",
  find: { toaster: "Somebody is in there. Move the white frame with the arrow keys, or tap the toaster. COAX says when you are near.", pot: "The coffee pot is next. This one hums, and it moves when it is found.", clock: "The last one tonight. Move the frame, and listen." },
  warmer: "Warmer.", colder: "Colder.", same: "No nearer.", close: "Very near.",
  here: "There. Stay with it.", moved: "It moved. It is not far.",
  ball: "Found. Now it has rolled itself up. Knock three times, and slowly.",
  quick: "Too quick, that was one long knock. Start again: three, slowly.",
  knock1: "One.", knock2: "Two. It is listening.", knock3: "Three. It says hello.",
  coax: { toaster: "Raise the power with ↑ or the lever. Keep the green dot in the dotted bracket, and it will come.", pot: "The same again. But this one breathes, and the bracket moves with it. Go along.", clock: "Raise the power, as before." },
  waits: "It is waiting. A little more power.", comes: "It is coming. Keep it like that.", nearly: "Nearly out. No hurry.", stops: "It has stopped. A little less.", loud: "That is loud!",
  stares: "It is not coming. It is looking at the lever.", alone: "Nobody is pulling, and it is coming by itself. Just wait.",
  fright: "Too much power! It is frightened. Let go!", calmed: "Good. It is unrolling again.",
  gone: "It went back inside. No harm done. Give it a moment.", again: "It is looking out again. More gently this time.",
  out: null, home: null,
  end: "A week later, all three are still where you put them. Nothing was broken tonight. Good night.",
};
const HINTS = {
  off: "Switch it on. The rest is patience.", warm: "It takes two seconds. It is an old machine.",
  ball: "Knock, wait a second, knock, wait a second, knock.",
  coax: { toaster: "It likes a power of about 38, and nothing above 60.", pot: "Watch the bracket: slowly up, slowly down. Follow it with small steps.", clock: "It does not like to be pulled. What happens if nobody pulls?" },
  fright: "Let go of the lever, or press Enter.", gone: "Wait. It will look out again.",
  out: "Choose where it will live. No answer is wrong.", home: "Go on when you are ready.", end: "You can have the same evening again.",
};
const KEYS = { off: "Switch it on", warm: "Warming up", find: "Which way?", ball: "Knock", coax: "Let go", fright: "Let go!", gone: "Wait", end: "Same evening again" };
/* Labels on the glass. */
const GLASS = {
  warm: ["WARMING UP ..", "LAMPS A AND B"], fright: "TOO MUCH POWER", gone: "GONE BACK INSIDE",
  find: "LISTENING", coax: "COAXING, WITH NO HURRY", out: "OUT, AND IN ONE PIECE", end: "GOOD NIGHT",
};
const of = (v, id) => v && typeof v === "object" ? v[id] : v;
if (typeof module !== "undefined") module.exports = { THINGS, SAYS, HINTS, KEYS, GLASS, of };
